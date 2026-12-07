// Poké FC · Worker de Cloudflare para entrar con X y Discord, y bot de Discord.
// Hace el intercambio OAuth (que necesita el secreto de cada app) y devuelve a pokefc.com
// un token personalizado de Firebase. El navegador entra con ese token.
//
// Secretos que se configuran en Cloudflare (nunca en el código):
//   X_CLIENT_ID, X_CLIENT_SECRET, DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET, FIREBASE_SA (el JSON de la cuenta de servicio)
// Enlace KV llamado ENLACES: recuerda a qué perfil de Poké FC pertenece cada cuenta de X o Discord enlazada.
//
// Bot de Discord (opcional, se activa solo si están las variables):
//   DISCORD_PUBLIC_KEY   clave pública de la app (para verificar los comandos)
//   DISCORD_BOT_TOKEN    token del bot (secreto)
//   DISCORD_GUILD_ID     id del servidor
//   DISCORD_CANAL_COPA   id del canal donde se publica el campeón de cada día
//   DISCORD_ROL_JUGADOR  id del rol que reciben quienes enlazan su Discord en la web
// Comandos con  /discord/interacciones  (Interactions Endpoint URL en el portal de Discord)
// Registrar comandos una vez abriendo  /discord/registrar
// Armar o corregir el servidor abriendo  /discord/montar?k=ID_DEL_SERVIDOR  (roles, canales, foros, voz, bienvenida)
// Unirse desde la web  /discord/unirse?l=es  (permiso guilds.join). Entra con idioma, rol de jugador y rango.
// El campeón de la Copa del día se publica en la pasada de las 12:00 a 12:09 de Chile del cron de limpieza (la copa cambia a mediodía).
// A las 20:00 de Chile, en la misma pasada, se recuerda la copa de hoy con quién va primero.
// Activador cron "* * * * *" (cada minuto) para dar la bienvenida en el canal y el rol 🧢 Entrenador a quien entra.
// Activador cron "*/10 * * * *" (cada 10 minutos) para borrar salas, torneos y cola vencidos de Firestore (usa FIREBASE_SA).

const VOLVER = "https://pokefc.com/";

const PROVEEDORES = {
  x: {
    autorizar: "https://x.com/i/oauth2/authorize",
    token: "https://api.x.com/2/oauth2/token",
    alcance: "users.read tweet.read",
    pkce: true,
    async perfil(acceso) {
      const r = await fetch("https://api.x.com/2/users/me?user.fields=profile_image_url", { headers: { Authorization: `Bearer ${acceso}` } });
      if (!r.ok) throw new Error(`perfil X ${r.status} ${(await r.text()).slice(0, 200)}`);
      const { data } = await r.json();
      return { id: data.id, nombre: data.name || data.username, foto: (data.profile_image_url || "").replace("_normal", "_200x200") };
    },
  },
  discord: {
    autorizar: "https://discord.com/oauth2/authorize",
    token: "https://discord.com/api/oauth2/token",
    alcance: "identify",
    pkce: false,
    async perfil(acceso) {
      const r = await fetch("https://discord.com/api/users/@me", { headers: { Authorization: `Bearer ${acceso}` } });
      if (!r.ok) throw new Error(`perfil Discord ${r.status}`);
      const u = await r.json();
      return { id: u.id, nombre: u.global_name || u.username, foto: u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=128` : "" };
    },
  },
};

const b64u = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64uTexto = (s) => b64u(new TextEncoder().encode(s));
const azar = (n = 32) => b64u(crypto.getRandomValues(new Uint8Array(n)));
const deB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const deB64uTexto = (s) => new TextDecoder().decode(deB64u(s));
const leerCookie = (req, k) => (req.headers.get("Cookie") || "").split(/;\s*/).map((c) => c.split("=")).find(([a]) => a === k)?.[1];

function volver(datos) {
  return Response.redirect(VOLVER + "#login=" + encodeURIComponent(JSON.stringify(datos)), 302);
}

// Verifica el token de sesión de Firebase (para enlazar una cuenta nueva a un perfil que ya existe).
async function verificarSesion(token, proyecto) {
  const [h, p, f] = token.split(".");
  const cab = JSON.parse(deB64uTexto(h)), dat = JSON.parse(deB64uTexto(p));
  const ahora = Date.now() / 1000;
  if (dat.aud !== proyecto || dat.iss !== `https://securetoken.google.com/${proyecto}` || !(dat.exp > ahora) || !dat.sub) throw new Error("sesión inválida");
  const { keys } = await (await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com")).json();
  const jwk = keys.find((k) => k.kid === cab.kid);
  if (!jwk) throw new Error("sesión inválida");
  const llave = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", llave, deB64u(f), new TextEncoder().encode(`${h}.${p}`)))) throw new Error("sesión inválida");
  return dat.sub;
}

// Token personalizado de Firebase, firmado con la cuenta de servicio (RS256).
async function tokenFirebase(env, uid) {
  const sa = JSON.parse(env.FIREBASE_SA);
  const ahora = Math.floor(Date.now() / 1000);
  const cabeza = b64uTexto(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const cuerpo = b64uTexto(JSON.stringify({
    iss: sa.client_email, sub: sa.client_email, uid, iat: ahora, exp: ahora + 3600,
    aud: "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit",
  }));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const llave = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const firma = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", llave, new TextEncoder().encode(`${cabeza}.${cuerpo}`));
  return `${cabeza}.${cuerpo}.${b64u(firma)}`;
}


// ---------- Bot de Discord ----------
const API = "https://discord.com/api/v10";
const FIRESTORE = "https://firestore.googleapis.com/v1/projects/pokefc-37e0d/databases/(default)/documents";
const AMARILLO = 0xffcb05;
// La Copa del día cambia a las 12:00 de Chile. Su fecha es el día de Chile en 12 horas más (igual que en la web).
const fechaChile = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);
const fechaCopa = (ms = Date.now()) => fechaChile(ms + 12 * 36e5);
const horaChile = (ms = Date.now()) => Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Santiago", hourCycle: "h23", hour: "numeric", minute: "numeric" })
  .formatToParts(ms).filter((x) => x.type !== "literal").map((x) => [x.type, +x.value]));
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });

const COMANDOS = [
  { name: "nivel", description: "Actualiza tu rango de jugador según tus partidos en pokefc.com" },
  { name: "ranking", description: "Top 10 de la Copa del día", options: [{ type: 3, name: "fecha", description: "AAAA-MM-DD (por defecto hoy)", required: false }] },
  { name: "copa", description: "Cómo va la Copa del día de hoy" },
  { name: "jugar", description: "Link para jugar Poké FC" },
];

async function ranking(fecha, n = 10) {
  const r = await fetch(`${FIRESTORE}/copaDia/${fecha}:runQuery`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "resultados" }], orderBy: [{ field: { fieldPath: "puntaje" }, direction: "DESCENDING" }], limit: n } }),
  });
  if (!r.ok) throw new Error(`firestore ${r.status}`);
  return (await r.json()).filter((x) => x.document).map(({ document: { fields: f } }) => ({
    nombre: f.nombre?.stringValue || "Entrenador", equipo: f.equipo?.stringValue || "", puntaje: +(f.puntaje?.integerValue || 0),
    ronda: +(f.ronda?.integerValue || 0), campeon: !!f.campeon?.booleanValue, foto: f.foto?.stringValue || "",
  }));
}

const MEDALLA = ["🥇", "🥈", "🥉"];
// Textos del bot según el idioma de Discord de cada persona (es, en, pt)
const TX = {
  es: { nadie: (f) => `Nadie ha jugado la Copa del ${f} todavía.\n[¡Sé el primero!](https://pokefc.com)`, pie: (f) => `Copa del día ${f} · pokefc.com`,
    ranking: "🏆 Ranking de la Copa del día", copa: (f) => `📅 Copa del día ${f}`, jugar: "⚽ Arma tu once y juega en **https://pokefc.com**",
    resumen: (n, c, l) => `**${n}** entrenadores la han jugado hoy y **${c}** la ganaron.\nVa primero **${l.nombre}** con ${l.equipo} (${l.puntaje} pts).`,
    nadieHoy: "Nadie la ha jugado todavía hoy.", ya: "Jugar ahora", fecha: "Usa la fecha como AAAA-MM-DD.", error: "No pude leer el ranking ahora. Inténtalo en un rato.",
    gano: (n, f) => `👑 ${n} ganó la Copa del ${f}`, termino: "¡Terminó la Copa del día! Ya está la de hoy en https://pokefc.com",
    rango: (r, p, c) => `Eres **${r}** 🏅 con ${p} partidos y ${c} copas.`, sinRango: "Todavía no tienes partidos guardados. Entra a https://pokefc.com con Discord, juega y vuelve a usar `/nivel`.",
    inactivo: "Los rangos no están activos todavía.", desconocido: "No conozco ese comando.",
    boton: "Jugar la copa de hoy", recordar: "⏰ ¿Ya jugaste la Copa del día? Quedan pocas horas.",
    vaPrimero: (l, n) => `Va primero **${l.nombre}** con ${l.equipo} (${l.puntaje} pts). La han jugado **${n}** entrenadores.`, nadieAun: "Nadie la ha jugado todavía. ¡Puedes ser el primero!" },
  en: { nadie: (f) => `Nobody has played the ${f} Daily Cup yet.\n[Be the first!](https://pokefc.com)`, pie: (f) => `Daily Cup ${f} · pokefc.com`,
    ranking: "🏆 Daily Cup leaderboard", copa: (f) => `📅 Daily Cup ${f}`, jugar: "⚽ Build your eleven and play at **https://pokefc.com**",
    resumen: (n, c, l) => `**${n}** trainers played it today and **${c}** won it.\n**${l.nombre}** leads with ${l.equipo} (${l.puntaje} pts).`,
    nadieHoy: "Nobody has played it yet today.", ya: "Play now", fecha: "Use the date as YYYY-MM-DD.", error: "I couldn't read the leaderboard right now. Try again soon.",
    gano: (n, f) => `👑 ${n} won the ${f} Daily Cup`, termino: "The Daily Cup is over! Today's cup is live at https://pokefc.com",
    rango: (r, p, c) => `You are **${r}** 🏅 with ${p} matches and ${c} cups.`, sinRango: "You have no saved matches yet. Log in at https://pokefc.com with Discord, play, and use `/nivel` again.",
    inactivo: "Ranks aren't active yet.", desconocido: "I don't know that command.",
    boton: "Play today's cup", recordar: "⏰ Have you played the Daily Cup yet? Only a few hours left.",
    vaPrimero: (l, n) => `**${l.nombre}** leads with ${l.equipo} (${l.puntaje} pts). **${n}** trainers have played it.`, nadieAun: "Nobody has played it yet. You can be the first!" },
  pt: { nadie: (f) => `Ninguém jogou a Copa do dia ${f} ainda.\n[Seja o primeiro!](https://pokefc.com)`, pie: (f) => `Copa do dia ${f} · pokefc.com`,
    ranking: "🏆 Ranking da Copa do dia", copa: (f) => `📅 Copa do dia ${f}`, jugar: "⚽ Monte seu time e jogue em **https://pokefc.com**",
    resumen: (n, c, l) => `**${n}** treinadores jogaram hoje e **${c}** venceram.\n**${l.nombre}** lidera com ${l.equipo} (${l.puntaje} pts).`,
    nadieHoy: "Ninguém jogou ainda hoje.", ya: "Jogar agora", fecha: "Use a data como AAAA-MM-DD.", error: "Não consegui ler o ranking agora. Tente daqui a pouco.",
    gano: (n, f) => `👑 ${n} venceu a Copa do dia ${f}`, termino: "A Copa do dia acabou! A de hoje já está em https://pokefc.com",
    rango: (r, p, c) => `Você é **${r}** 🏅 com ${p} partidas e ${c} copas.`, sinRango: "Você ainda não tem partidas salvas. Entre em https://pokefc.com com o Discord, jogue e use `/nivel` de novo.",
    inactivo: "Os rankings ainda não estão ativos.", desconocido: "Não conheço esse comando.",
    boton: "Jogar a copa de hoje", recordar: "⏰ Já jogou a Copa do dia? Faltam poucas horas.",
    vaPrimero: (l, n) => `**${l.nombre}** lidera com ${l.equipo} (${l.puntaje} pts). **${n}** treinadores já jogaram.`, nadieAun: "Ninguém jogou ainda. Você pode ser o primeiro!" },
};
const idiomaDe = (loc = "") => (loc.startsWith("pt") ? "pt" : loc.startsWith("es") ? "es" : "en");
function embedRanking(fecha, filas, titulo, L = TX.es) {
  if (!filas.length) return { title: titulo, description: L.nadie(fecha), color: AMARILLO };
  const lineas = filas.map((f, i) => `${MEDALLA[i] || `**${i + 1}.**`} **${f.nombre}** · ${f.equipo} · ${f.puntaje} pts${f.campeon ? " 🏆" : ""}`);
  return { title: titulo, description: lineas.join("\n"), color: AMARILLO, thumbnail: filas[0].foto ? { url: filas[0].foto } : undefined,
    footer: { text: L.pie(fecha) } };
}

const hexABytes = (h) => Uint8Array.from(h.match(/../g).map((b) => parseInt(b, 16)));
async function firmaValida(req, cuerpo, env) {
  const firma = req.headers.get("X-Signature-Ed25519"), ts = req.headers.get("X-Signature-Timestamp");
  if (!firma || !ts || !env.DISCORD_PUBLIC_KEY) return false;
  const clave = await crypto.subtle.importKey("raw", hexABytes(env.DISCORD_PUBLIC_KEY), { name: "Ed25519" }, false, ["verify"]);
  return crypto.subtle.verify("Ed25519", clave, hexABytes(firma), new TextEncoder().encode(ts + cuerpo));
}

async function interaccion(req, env) {
  const cuerpo = await req.text();
  if (!(await firmaValida(req, cuerpo, env))) return new Response("firma inválida", { status: 401 });
  const i = JSON.parse(cuerpo);
  if (i.type === 1) return json({ type: 1 });
  if (i.type === 3 && i.data?.custom_id?.startsWith("idioma:")) return botonIdioma(env, i);
  const responder = (data) => json({ type: 4, data });
  const cmd = i.data?.name, L = TX[idiomaDe(i.locale)];
  try {
    if (cmd === "nivel") {
      const id = i.member?.user?.id || i.user?.id;
      const r = await actualizarRango(env, id, await uidDe(env, id));
      if (!r) return responder({ content: L.inactivo, flags: 64 });
      const txt = r.rango ? L.rango(r.rango, r.partidos, r.copas) : L.sinRango;
      return responder({ content: txt, flags: 64 });
    }
    if (cmd === "jugar") return responder({ content: L.jugar });
    if (cmd === "ranking") {
      const fecha = i.data.options?.find((o) => o.name === "fecha")?.value || fechaCopa();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return responder({ content: L.fecha, flags: 64 });
      return responder({ embeds: [embedRanking(fecha, await ranking(fecha), L.ranking, L)] });
    }
    if (cmd === "copa") {
      const fecha = fechaCopa(), filas = await ranking(fecha, 50), lider = filas[0];
      const campeones = filas.filter((f) => f.campeon).length;
      const desc = filas.length ? L.resumen(`${filas.length}${filas.length === 50 ? "+" : ""}`, campeones, lider) : L.nadieHoy;
      return responder({ embeds: [{ title: L.copa(fecha), description: `${desc}\n\n[${L.ya}](https://pokefc.com/daycup)`, color: AMARILLO }] });
    }
  } catch (e) {
    console.log(String(e));
    return responder({ content: L.error, flags: 64 });
  }
  return responder({ content: L.desconocido, flags: 64 });
}

const bot = (env, ruta, init = {}) => fetch(`${API}${ruta}`, { ...init, headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, "Content-Type": "application/json", ...(init.headers || {}) } });

async function registrar(env) {
  const r = await bot(env, `/applications/${env.DISCORD_CLIENT_ID}/commands`, { method: "PUT", body: JSON.stringify(COMANDOS) });
  return new Response(r.ok ? "Comandos registrados ✔" : `Error ${r.status} ${await r.text()}`, { status: r.ok ? 200 : 500, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

// ----- Limpieza de Firestore -----
// El plan gratis de Firebase no tiene TTL. Cada 10 minutos se borran los documentos con "expira" vencido, y los antiguos
// sin "expira" (salas y torneos creados hace más de 6 horas, cola sin latido hace una hora).
// Con la cuenta de servicio las reglas no aplican. El plan gratis de Workers permite 50 subpedidos por ejecución.
// Son 8 consultas (salas, cola, colaRanked y torneos) más una por torneo para listar sus equipos, por eso cada pasada
// borra a lo más 30 torneos. Lo que falte sale en la siguiente.
async function limpiarVencidos(env) {
  if (!env.FIREBASE_SA) return;
  const H = { Authorization: `Bearer ${await accesoGoogle(env)}`, "Content-Type": "application/json" };
  const BASE = FIRESTORE.replace(/\/documents$/, "");
  const ahora = new Date().toISOString(), antiguo = new Date(Date.now() - 6 * 3600e3).toISOString();
  const consultar = async (padre, col, campo, valor, limite) => {
    const r = await fetch(`${padre}:runQuery`, { method: "POST", headers: H, body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId: col }], limit: limite, select: { fields: [{ fieldPath: "__name__" }, { fieldPath: "expira" }] },
      ...(campo ? { where: { fieldFilter: { field: { fieldPath: campo }, op: "LESS_THAN", value: valor } } } : {}) } }) });
    if (!r.ok) throw new Error(`consulta ${col} ${r.status} ${(await r.text()).slice(0, 200)}`);
    // Lo que se encontró por antigüedad pero todavía tiene "expira" vigente (se sigue usando) no se toca
    return (await r.json()).filter((x) => x.document && !(x.document.fields?.expira?.timestampValue > ahora)).map((x) => x.document.name);
  };
  const vencidos = (col, limite) => Promise.all([
    consultar(FIRESTORE, col, "expira", { timestampValue: ahora }, limite),
    col.startsWith("cola") ? consultar(FIRESTORE, col, "ts", { integerValue: String(Date.now() - 3600e3) }, limite)
      : consultar(FIRESTORE, col, "creada", { timestampValue: antiguo }, limite),
  ]).then(([a, b]) => [...new Set([...a, ...b])]);
  const salas = await vencidos("salas", 200), cola = [...await vencidos("cola", 200), ...await vencidos("colaRanked", 200)], torneos = (await vencidos("torneos", 30)).slice(0, 30);
  const conectados = await consultar(FIRESTORE, "conectados", "expira", { timestampValue: ahora }, 400);   // marcas del contador del inicio
  const borrar = [...salas, ...cola, ...conectados];
  for (const t of torneos) {
    // Firestore no borra subcolecciones solo, así que van primero los equipos y la clave
    borrar.push(...await consultar(`${BASE}/documents/${t.slice(t.indexOf("/documents/") + 11)}`, "equipos", null, null, 100));
    borrar.push(`${t}/privado/clave`, t);
  }
  for (let i = 0; i < borrar.length; i += 500) {
    const r = await fetch(`${BASE}/documents:batchWrite`, { method: "POST", headers: H,
      body: JSON.stringify({ writes: borrar.slice(i, i + 500).map((n) => ({ delete: n })) }) });
    if (!r.ok) throw new Error(`borrar ${r.status} ${(await r.text()).slice(0, 200)}`);
  }
  console.log(`limpieza ${salas.length} salas, ${torneos.length} torneos, ${cola.length} cola, ${conectados.length} conectados`);
}

// Botón con link directo a la copa de hoy
const botonCopa = (L) => [{ type: 1, components: [{ type: 2, style: 5, label: L.boton, emoji: { name: "⚽" }, url: "https://pokefc.com/daycup" }] }];
// El canal general de cada idioma (es, en, pt)
async function generales(env) {
  const canales = await (await bot(env, `/guilds/${env.DISCORD_GUILD_ID}/channels`)).json();
  const ids = (env.ENLACES && (await env.ENLACES.get("canales", "json"))) || {};
  return [["es", "general"], ["en", "general-en"], ["pt", "geral"]].map(([k, nombre]) =>
    [k, canales.find((x) => x.id === ids[`general_${k}`]) || canales.find((x) => x.type === 0 && (x.name === nombre || x.name === `💬・${nombre}`))]).filter(([, c]) => c);
}
async function publicarCampeon(env) {
  if (!env.DISCORD_BOT_TOKEN || !env.DISCORD_GUILD_ID) return;
  const fecha = fechaCopa(Date.now() - 36e5), filas = await ranking(fecha, 10);   // la copa que terminó hace un rato
  // Cada comunidad lo recibe en su idioma, con el botón para jugar la nueva, y #copa-del-dia queda como archivo
  for (const [k, c] of await generales(env)) {
    const L = TX[k], embed = embedRanking(fecha, filas, filas.length ? L.gano(filas[0].nombre, fecha) : L.copa(fecha), L);
    await bot(env, `/channels/${c.id}/messages`, { method: "POST", body: JSON.stringify({ content: L.termino, embeds: [embed], components: botonCopa(L) }) });
  }
  if (env.DISCORD_CANAL_COPA) {
    const embed = embedRanking(fecha, filas, filas.length ? `👑 ${filas[0].nombre} · ${fecha}` : TX.es.copa(fecha), TX.es);
    await bot(env, `/channels/${env.DISCORD_CANAL_COPA}/messages`, { method: "POST", body: JSON.stringify({ embeds: [embed] }) });
  }
}

// Recordatorio de la tarde (20:00 de Chile). Cuenta cómo va la copa de hoy y deja el botón para jugarla.
async function recordarCopa(env) {
  if (!env.DISCORD_BOT_TOKEN || !env.DISCORD_GUILD_ID) return;
  const fecha = fechaCopa(), filas = await ranking(fecha, 50), lider = filas[0];
  const n = `${filas.length}${filas.length === 50 ? "+" : ""}`;
  for (const [k, c] of await generales(env)) {
    const L = TX[k];
    await bot(env, `/channels/${c.id}/messages`, { method: "POST", body: JSON.stringify({ content: `${L.recordar}\n${lider ? L.vaPrimero(lider, n) : L.nadieAun}`, components: botonCopa(L) }) });
  }
}

// ----- Rangos por jugar (según la colección guardada en Firestore) -----
const RANGOS = [
  { n: "Legend", c: 0xffcb05, ok: (x) => x.copas >= 10 },
  { n: "MVP", c: 0x9b59b6, ok: (x) => x.copas >= 3 },
  { n: "Crack", c: 0x3498db, ok: (x) => x.partidos >= 30 || x.copas >= 1 },
  { n: "Pro", c: 0x2ecc71, ok: (x) => x.partidos >= 10 },
  { n: "Rookie", c: 0x95a5a6, ok: (x) => x.partidos >= 1 },
];

async function firmarJWT(sa, carga) {
  const cabeza = b64uTexto(JSON.stringify({ alg: "RS256", typ: "JWT" })), cuerpo = b64uTexto(JSON.stringify(carga));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const llave = await crypto.subtle.importKey("pkcs8", Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  return `${cabeza}.${cuerpo}.${b64u(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", llave, new TextEncoder().encode(`${cabeza}.${cuerpo}`)))}`;
}
async function accesoGoogle(env) {
  const sa = JSON.parse(env.FIREBASE_SA), ahora = Math.floor(Date.now() / 1000);
  const jwt = await firmarJWT(sa, { iss: sa.client_email, scope: "https://www.googleapis.com/auth/datastore", aud: "https://oauth2.googleapis.com/token", iat: ahora, exp: ahora + 3600 });
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }) });
  if (!r.ok) throw new Error(`google ${r.status}`);
  return (await r.json()).access_token;
}
async function estadisticas(env, uid) {
  const r = await fetch(`${FIRESTORE}/usuarios/${encodeURIComponent(uid)}`, { headers: { Authorization: `Bearer ${await accesoGoogle(env)}` } });
  if (r.status === 404) return { partidos: 0, copas: 0 };
  if (!r.ok) throw new Error(`usuario ${r.status}`);
  const c = (await r.json()).fields?.coleccion?.mapValue?.fields || {};
  const n = (k) => +(c[k]?.integerValue || c[k]?.doubleValue || 0);
  return { partidos: n("partidos"), copas: n("copas"), victorias: n("victorias") };
}
// Crea los roles de rango si faltan y guarda sus ids en KV
async function rolesRango(env) {
  const guardado = env.ENLACES ? await env.ENLACES.get("roles-rango", "json") : null;
  if (guardado && RANGOS.every((r) => guardado[r.n])) return guardado;
  const existentes = await (await bot(env, `/guilds/${env.DISCORD_GUILD_ID}/roles`)).json();
  const ids = {};
  for (const r of [...RANGOS].reverse()) {
    const ya = existentes.find((x) => x.name === r.n);
    ids[r.n] = ya ? ya.id : (await (await bot(env, `/guilds/${env.DISCORD_GUILD_ID}/roles`, { method: "POST", body: JSON.stringify({ name: r.n, color: r.c, hoist: true }) })).json()).id;
  }
  if (env.ENLACES) await env.ENLACES.put("roles-rango", JSON.stringify(ids));
  return ids;
}
async function actualizarRango(env, discordId, uid) {
  if (!env.DISCORD_BOT_TOKEN || !env.DISCORD_GUILD_ID || !env.FIREBASE_SA) return null;
  const st = await estadisticas(env, uid), rango = RANGOS.find((r) => r.ok(st)) || null;
  const ids = await rolesRango(env);
  for (const r of RANGOS) {
    const metodo = rango && r.n === rango.n ? "PUT" : "DELETE";
    await bot(env, `/guilds/${env.DISCORD_GUILD_ID}/members/${discordId}/roles/${ids[r.n]}`, { method: metodo });
  }
  return { rango: rango?.n || null, ...st };
}
const uidDe = async (env, discordId) => (env.ENLACES ? await env.ENLACES.get(`discord:${discordId}`) : null) || `discord:${discordId}`;

// ----- Estructura del servidor de Discord -----
// Abre  /discord/montar?k=ID_DEL_SERVIDOR  para armar o corregir todo. Es idempotente.
// Si queda algo pendiente (límite de llamadas del Worker), dilo en la respuesta y se vuelve a abrir.
const P = {
  VER: 1n << 10n, ENVIAR: 1n << 11n, CONECTAR: 1n << 20n, HABLAR: 1n << 21n, VIDEO: 1n << 9n, REACCIONAR: 1n << 6n,
  LINKS: 1n << 14n, ARCHIVOS: 1n << 15n, HISTORIAL: 1n << 16n, HILOS: 1n << 38n,
};
// Expulsar, banear, registro, borrar mensajes, silenciar, ensordecer, mover, apodos, hilos y aislar
const PERM_ARBITRO = (1n << 1n) | (1n << 2n) | (1n << 7n) | (1n << 13n) | (1n << 22n) | (1n << 23n) | (1n << 24n) | (1n << 27n) | (1n << 34n) | (1n << 40n);
const ARCANE = "437808476106784770";
const DEV_ID = "319634258635522048"; // Bastián

// Roles. "antes" son nombres viejos que se renombran al nuevo.
const IDIOMAS = [
  { k: "es", n: "🇪🇸 Español", antes: ["Español"], c: 0xc60b1e },
  { k: "en", n: "🇺🇸 English", antes: ["English"], c: 0x3c3b6e },
  { k: "pt", n: "🇧🇷 Português", antes: ["Português", "Portugues"], c: 0x009c3b },
];
const ROLES_EQUIPO = [
  { k: "dev", n: "🛠️ Dev", antes: ["Dev", "Creador"], c: 0xee1515, hoist: true, permisos: PERM_ARBITRO },
  { k: "arbitro", n: "🟨 Árbitro", antes: ["Árbitro", "Mod", "Moderador"], c: 0xf5b700, hoist: true, permisos: PERM_ARBITRO },
  { k: "entrenador", n: "🧢 Entrenador", antes: ["Entrenador"], c: 0x9aa5b1, hoist: true }, // todas las personas, así los bots quedan al final de la lista
  { k: "bots", n: "🤖 Bots", antes: ["Bots", "Bot"], c: 0x5865f2, hoist: true },
];
const ROLES_ACTIVIDAD = [["Fan", "Hincha", 0x1abc9c], ["Ultra", "Socio del Club", 0xe67e22], ["VIP", "Barra Brava", 0xe74c3c], ["Icon", "Leyenda del Club", 0xf1c40f]];

const TRI = (es, en, pt) => `🇪🇸 ${es}\n🇺🇸 ${en}\n🇧🇷 ${pt}`;
// Canales. tipo 0 texto, 2 voz, 4 categoría, 15 foro. perm decide quién ve y escribe.
const CANALES = [
  { k: "cat_pfc", tipo: 4, n: "⚽ Poké FC", antes: ["Poké FC"], perm: "abierto" },
  { k: "bienvenida", tipo: 0, padre: "cat_pfc", n: "👋・bienvenida", antes: ["bienvenida"], perm: "leer",
    tema: "Elige tu idioma · Choose your language · Escolha seu idioma · pokefc.com" },
  { k: "reglas", tipo: 0, padre: "cat_pfc", n: "📜・reglas", antes: ["reglas", "rules"], perm: "leer", tema: "Reglas · Rules · Regras" },
  { k: "anuncios", tipo: 0, padre: "cat_pfc", n: "📢・anuncios", antes: ["anuncios"], perm: "leer", tema: "Novedades de pokefc.com · News · Novidades" },
  { k: "copa", tipo: 0, padre: "cat_pfc", n: "🏆・copa-del-dia", antes: ["copa-del-dia", "copa-del-día"], perm: "leer", envId: "DISCORD_CANAL_COPA",
    tema: "Campeón y ranking de la Copa del día · Daily Cup results · Resultados da Copa do dia" },
  { k: "logros", tipo: 0, padre: "cat_pfc", n: "⭐・logros", antes: ["logros"], perm: "logros", tema: "Subidas de nivel · Level ups · Subidas de nível" },
  { k: "sugerencias", tipo: 15, padre: "cat_pfc", n: "💡・sugerencias", antes: [], perm: "abierto", reaccion: "👍",
    tema: TRI("Una idea por publicación. Vota con 👍 las que te gusten.", "One idea per post. Upvote the ones you like with 👍.", "Uma ideia por post. Vote com 👍 nas que você curtir."),
    etiquetas: [["Modo de juego", "⚽"], ["Pokémon", "🐾"], ["Diseño", "🎨"], ["Idiomas", "🌐"], ["Discord", "💬"], ["Pensando", "🤔", true], ["Hecha", "✅", true]] },
  { k: "bugs", tipo: 15, padre: "cat_pfc", n: "🐛・bugs", antes: ["bugs", "errores"], perm: "abierto",
    tema: TRI("Un error por publicación. Cuenta qué pasó, en qué modo y si es PC o móvil. Una captura ayuda mucho.",
      "One bug per post. Tell us what happened, in which mode, and whether on PC or mobile. A screenshot helps a lot.",
      "Um bug por post. Conte o que aconteceu, em qual modo e se foi no PC ou celular. Um print ajuda muito."),
    etiquetas: [["PC", "💻"], ["Móvil", "📱"], ["Online", "🌐"], ["Draft", "🃏"], ["Partido", "⚽"], ["Revisando", "🔍", true], ["Arreglado", "✅", true]] },
  { k: "internacional", tipo: 2, padre: "cat_pfc", n: "🌎 Internacional", perm: "abierto" },
  { k: "afk", tipo: 2, padre: "cat_pfc", n: "💤 AFK", perm: "abierto" },

  { k: "cat_es", tipo: 4, n: "🇪🇸 Español", antes: ["Español"], perm: "es" },
  { k: "general_es", tipo: 0, padre: "cat_es", n: "💬・general", antes: ["general"], perm: "es", tema: "Charla de Poké FC en español" },
  { k: "equipos_es", tipo: 0, padre: "cat_es", n: "⚽・mis-equipos", antes: ["mis-equipos"], perm: "es", tema: "Comparte tus onces, copas y capturas" },
  { k: "clips_es", tipo: 0, padre: "cat_es", n: "🎬・clips", antes: ["clips-y-destacados"], perm: "es", tema: "Goles, remontadas y jugadas raras" },
  { k: "charla_es", tipo: 2, padre: "cat_es", n: "🎙️ Charla", antes: ["Sala"], perm: "es" },
  { k: "jugando_es", tipo: 2, padre: "cat_es", n: "🎮 Jugando", antes: ["Juegos"], perm: "es" },
  { k: "duelo_es", tipo: 2, padre: "cat_es", n: "⚔️ Duelo 1v1", perm: "es", limite: 2 },
  { k: "live_es", tipo: 2, padre: "cat_es", n: "🏟️ Torneo LIVE", perm: "es", limite: 8 },

  { k: "cat_en", tipo: 4, n: "🇺🇸 English", antes: ["English"], perm: "en" },
  { k: "general_en", tipo: 0, padre: "cat_en", n: "💬・general-en", antes: ["general-en"], perm: "en", tema: "Poké FC chat in English" },
  { k: "equipos_en", tipo: 0, padre: "cat_en", n: "⚽・my-teams", antes: ["my-teams"], perm: "en", tema: "Share your elevens, cups and screenshots" },
  { k: "clips_en", tipo: 0, padre: "cat_en", n: "🎬・clips-en", antes: ["clips-and-highlights"], perm: "en", tema: "Goals, comebacks and weird plays" },
  { k: "charla_en", tipo: 2, padre: "cat_en", n: "🎙️ Hangout", antes: ["Lounge"], perm: "en" },
  { k: "jugando_en", tipo: 2, padre: "cat_en", n: "🎮 Playing", perm: "en" },
  { k: "duelo_en", tipo: 2, padre: "cat_en", n: "⚔️ 1v1 Duel", perm: "en", limite: 2 },
  { k: "live_en", tipo: 2, padre: "cat_en", n: "🏟️ LIVE Tournament", perm: "en", limite: 8 },

  { k: "cat_pt", tipo: 4, n: "🇧🇷 Português", antes: ["Português"], perm: "pt" },
  { k: "general_pt", tipo: 0, padre: "cat_pt", n: "💬・geral", antes: ["geral"], perm: "pt", tema: "Papo sobre Poké FC em português" },
  { k: "equipos_pt", tipo: 0, padre: "cat_pt", n: "⚽・meus-times", antes: ["meus-times"], perm: "pt", tema: "Compartilhe seus times, copas e prints" },
  { k: "clips_pt", tipo: 0, padre: "cat_pt", n: "🎬・clipes", antes: ["clipes"], perm: "pt", tema: "Gols, viradas e jogadas estranhas" },
  { k: "charla_pt", tipo: 2, padre: "cat_pt", n: "🎙️ Papo", perm: "pt" },
  { k: "jugando_pt", tipo: 2, padre: "cat_pt", n: "🎮 Jogando", perm: "pt" },
  { k: "duelo_pt", tipo: 2, padre: "cat_pt", n: "⚔️ Duelo 1x1", perm: "pt", limite: 2 },
  { k: "live_pt", tipo: 2, padre: "cat_pt", n: "🏟️ Torneio LIVE", perm: "pt", limite: 8 },

  { k: "cat_staff", tipo: 4, n: "🛡️ Staff", perm: "staff" },
  { k: "staff", tipo: 0, padre: "cat_staff", n: "🛡️・staff", perm: "staff", tema: "Solo Dev y Árbitros" },
  { k: "staff_voz", tipo: 2, padre: "cat_staff", n: "🔒 Staff", perm: "staff" },

  // Las sugerencias por idioma quedan guardadas (no se borran), visibles solo para el staff
  { k: "cat_archivo", tipo: 4, n: "📦 Archivo", perm: "archivo", siHay: ["viejo_sug_es", "viejo_sug_en"] },
  { k: "viejo_sug_es", tipo: 0, padre: "cat_archivo", n: "sugerencias-antiguas", antes: ["sugerencias"], perm: "archivo", soloSiExiste: true },
  { k: "viejo_sug_en", tipo: 0, padre: "cat_archivo", n: "suggestions-old", antes: ["suggestions"], perm: "archivo", soloSiExiste: true },
];

const REGLAS = {
  title: "📜 Reglas · Rules · Regras", color: AMARILLO,
  description: [
    "🇪🇸 **Español**", "1. Respeto ante todo. Nada de insultos, odio ni acoso.", "2. Sin spam ni publicidad.", "3. Cada tema en su canal. Ideas en 💡・sugerencias y errores en 🐛・bugs.", "4. Nada de contenido NSFW.", "5. Los 🟨 Árbitros tienen la última palabra.",
    "", "🇺🇸 **English**", "1. Be respectful. No insults, hate or harassment.", "2. No spam or ads.", "3. Keep each topic in its channel. Ideas go to 💡・sugerencias and bugs to 🐛・bugs.", "4. No NSFW content.", "5. 🟨 Referees have the final say.",
    "", "🇧🇷 **Português**", "1. Respeito acima de tudo. Sem insultos, ódio ou assédio.", "2. Sem spam nem propaganda.", "3. Cada assunto no seu canal. Ideias em 💡・sugerencias e bugs em 🐛・bugs.", "4. Nada de conteúdo NSFW.", "5. Os 🟨 Árbitros têm a palavra final.",
  ].join("\n"),
};
const BOTONES_IDIOMA = [{ type: 1, components: [
  { type: 2, style: 1, label: "Español", emoji: { name: "🇪🇸" }, custom_id: "idioma:es" },
  { type: 2, style: 1, label: "English", emoji: { name: "🇺🇸" }, custom_id: "idioma:en" },
  { type: 2, style: 1, label: "Português", emoji: { name: "🇧🇷" }, custom_id: "idioma:pt" },
  { type: 2, style: 5, label: "Jugar · Play · Jogar", emoji: { name: "⚽" }, url: "https://pokefc.com" },
] }];
// Tarjeta para cada persona que entra (va en el canal de bienvenida, con los botones de idioma)
const TARJETA = (m) => {
  const u = m.user, nombre = u.global_name || u.username;
  const avatar = u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=256` : `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(u.id) >> 22n) % 6}.png`;
  return {
    content: `<@${u.id}>`, allowed_mentions: { users: [u.id] },
    embeds: [{
      title: `⚽ ¡${nombre} llegó a Poké FC!`, color: AMARILLO, thumbnail: { url: avatar },
      description: [
        "🇪🇸 ¡Bienvenido al club! Elige tu idioma abajo para ver tus canales.",
        "🇺🇸 Welcome to the club! Pick your language below to see your channels.",
        "🇧🇷 Bem-vindo ao clube! Escolha seu idioma abaixo para ver seus canais.",
      ].join("\n"),
      image: { url: "https://pokefc.com/img/bienvenida.jpg" },
    }],
    components: BOTONES_IDIOMA,
  };
};
// Revisa quién entró desde la última pasada (activador "* * * * *"). Necesita "Server Members Intent" en el portal.
async function bienvenidas(env) {
  if (!env.DISCORD_BOT_TOKEN || !env.DISCORD_GUILD_ID || !env.ENLACES) return;
  const g = env.DISCORD_GUILD_ID, kv = env.ENLACES;
  const ids = (await kv.get("canales", "json")) || {}, desde = await kv.get("ultima-bienvenida");
  const roles = await (await bot(env, `/guilds/${g}/roles`)).json();
  const entrenador = rolPorNombre(roles, "🧢 Entrenador", ["Entrenador"])?.id;
  let miembros = [], ultimo = "0";
  for (let i = 0; i < 5; i++) { // hasta 5000 miembros
    const r = await bot(env, `/guilds/${g}/members?limit=1000&after=${ultimo}`);
    if (!r.ok) throw new Error(`miembros ${r.status} ${(await r.text()).slice(0, 120)}`);
    const pag = await r.json(); miembros.push(...pag);
    if (pag.length < 1000) break; ultimo = pag[pag.length - 1].user.id;
  }
  const personas = miembros.filter((m) => !m.user.bot);
  const ahora = new Date().toISOString();
  if (!desde) { await kv.put("ultima-bienvenida", ahora); return; } // primera vez, no saluda a los que ya estaban
  const nuevos = personas.filter((m) => m.joined_at > desde).sort((a, b) => (a.joined_at < b.joined_at ? -1 : 1)).slice(0, 10);
  for (const m of nuevos) if (ids.bienvenida) await bot(env, `/channels/${ids.bienvenida}/messages`, { method: "POST", body: JSON.stringify(TARJETA(m)) });
  if (nuevos.length) await kv.put("ultima-bienvenida", nuevos[nuevos.length - 1].joined_at);
  // Todas las personas con el rol de entrenador (de a 20 por pasada)
  if (entrenador) for (const m of personas.filter((x) => !x.roles.includes(entrenador)).slice(0, 20))
    await bot(env, `/guilds/${g}/members/${m.user.id}/roles/${entrenador}`, { method: "PUT", headers: { "X-Audit-Log-Reason": "Miembro de Poké FC" } });
  await sincronizarEquipo(env, roles, personas);
}
// Nombre prismático para el equipo. Quien tenga 🛠️ Dev o 🟨 Árbitro en el Discord queda en colores/equipo ({uid: "dev" | "arbitro"}).
// Se rehace entero cuando cambia, así al quitar el rol se le quita también el degradado.
async function sincronizarEquipo(env, roles, personas) {
  const rid = { dev: rolPorNombre(roles, "🛠️ Dev", ["Dev", "Creador"])?.id, arbitro: rolPorNombre(roles, "🟨 Árbitro", ["Árbitro", "Mod", "Moderador"])?.id };
  const equipo = {};
  for (const m of personas) {
    const k = m.roles.includes(rid.dev) ? "dev" : m.roles.includes(rid.arbitro) ? "arbitro" : "";
    if (k) equipo[await uidDe(env, m.user.id)] = k;
  }
  const texto = JSON.stringify(Object.keys(equipo).sort().map((u) => [u, equipo[u]]));
  if (texto === (await env.ENLACES.get("equipo"))) return;
  const r = await fetch(`${FIRESTORE}/colores/equipo`, { method: "PATCH",
    headers: { Authorization: `Bearer ${await accesoGoogle(env)}`, "Content-Type": "application/json" },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(equipo).map(([u, k]) => [u, { stringValue: k }])) }) });
  if (!r.ok) throw new Error(`equipo ${r.status} ${(await r.text()).slice(0, 160)}`);
  await env.ENLACES.put("equipo", texto);
}
// ¿La persona tiene un rol del equipo en el Discord? (el miembro que devuelve la API de Discord)
async function rolEquipo(env, miembro) {
  const roles = await (await bot(env, `/guilds/${env.DISCORD_GUILD_ID}/roles`)).json();
  const ids = [rolPorNombre(roles, "🛠️ Dev", ["Dev", "Creador"])?.id, rolPorNombre(roles, "🟨 Árbitro", ["Árbitro", "Mod", "Moderador"])?.id].filter(Boolean);
  return (miembro.roles || []).some((x) => ids.includes(x));
}
const BIENVENIDA = (rolJugador) => ({
  embeds: [{
    title: "⚽ ¡Bienvenido a Poké FC! · Welcome! · Bem-vindo!", color: AMARILLO,
    description: [
      "🇪🇸 Elige tu idioma para ver los canales de tu comunidad. Puedes elegir más de uno.",
      "🇺🇸 Choose your language to see your community channels. You can pick more than one.",
      "🇧🇷 Escolha seu idioma para ver os canais da sua comunidade. Pode escolher mais de um.",
      "",
      `🔗 Enlaza tu Discord en **pokefc.com** (Mi cuenta) para recibir ${rolJugador ? `<@&${rolJugador}>` : "el rol de jugador"} y tu rango 🏅 automáticamente. Después usa \`/nivel\` para actualizarlo.`,
      "",
      "💡 Ideas → sugerencias · 🐛 Errores → bugs",
    ].join("\n"),
  }],
  components: BOTONES_IDIOMA,
});

// Busca un rol por su nombre nuevo o uno viejo
const rolPorNombre = (roles, n, antes = []) => roles.find((x) => x.name === n) || roles.find((x) => antes.includes(x.name));
async function rolesIdioma(env, roles) {
  const ids = {};
  for (const r of IDIOMAS) {
    const ya = rolPorNombre(roles, r.n, r.antes);
    ids[r.k] = ya ? ya.id : (await (await bot(env, `/guilds/${env.DISCORD_GUILD_ID}/roles`, { method: "POST", body: JSON.stringify({ name: r.n, color: r.c }) })).json()).id;
  }
  return ids;
}

async function montar(env) {
  const g = env.DISCORD_GUILD_ID, log = [];
  let llamadas = 0;
  const LIMITE = Number(env.LIMITE_LLAMADAS || 46); // el plan gratis de Workers permite 50 por visita
  class Pausa extends Error {}
  const api = async (ruta, init = {}) => {
    if (++llamadas > LIMITE) throw new Pausa();
    let r = await bot(env, ruta, init);
    if (r.status === 429) {
      const espera = Math.min(5, (await r.json().catch(() => ({}))).retry_after || 1);
      await new Promise((ok) => setTimeout(ok, espera * 1000));
      if (++llamadas > LIMITE) throw new Pausa();
      r = await bot(env, ruta, init);
    }
    return r;
  };
  const leer = async (ruta) => (await api(ruta)).json();
  const kv = env.ENLACES;
  const ids = (kv && (await kv.get("canales", "json"))) || {};
  try {
    const [guild, yo] = [await leer(`/guilds/${g}`), await leer("/users/@me")];
    if (!guild.id || !yo.id) throw new Error("el bot no entra al servidor (revisa DISCORD_BOT_TOKEN y DISCORD_GUILD_ID)");
    let roles = await leer(`/guilds/${g}/roles`);

    // --- Roles ---
    const rol = {};
    const asegurarRol = async (r) => {
      const ya = rolPorNombre(roles, r.n, r.antes);
      const datos = { name: r.n, ...(r.libre && ya ? {} : { color: r.c, hoist: !!r.hoist }), ...(r.permisos !== undefined ? { permissions: String(r.permisos) } : {}) };
      if (!ya) {
        const res = await api(`/guilds/${g}/roles`, { method: "POST", body: JSON.stringify(datos) });
        const nuevo = await res.json();
        if (!res.ok) { log.push(`⚠️ rol ${r.n} ${res.status}`); return null; }
        roles.push(nuevo); log.push(`rol nuevo ${r.n}`); return nuevo.id;
      }
      const cambia = ya.name !== r.n || (!r.libre && (ya.color !== r.c || !!ya.hoist !== !!r.hoist)) || (r.permisos !== undefined && BigInt(ya.permissions) !== r.permisos);
      if (cambia) {
        const res = await api(`/guilds/${g}/roles/${ya.id}`, { method: "PATCH", body: JSON.stringify(datos) });
        log.push(res.ok ? `rol ${ya.name} → ${r.n}` : `⚠️ no pude cambiar ${ya.name} (${res.status}). Sube el rol del bot arriba de todo.`);
      }
      return ya.id;
    };
    for (const r of ROLES_EQUIPO) rol[r.k] = await asegurarRol(r);
    for (const r of IDIOMAS) rol[r.k] = await asegurarRol(r);
    for (const [n, viejo, c] of ROLES_ACTIVIDAD) rol[n] = await asegurarRol({ n, antes: [viejo], c, libre: true });

    // Tú como Dev y cada bot con su rol de bots
    const poner = async (usuario, rolId, motivo) => {
      const res = await api(`/guilds/${g}/members/${usuario}/roles/${rolId}`, { method: "PUT", headers: { "X-Audit-Log-Reason": motivo } });
      if (!res.ok) log.push(`⚠️ rol a ${usuario} ${res.status}`);
    };
    if (rol.dev && kv && (await kv.get("dev-ok")) !== DEV_ID) { await poner(DEV_ID, rol.dev, "Creador de Poké FC"); await kv.put("dev-ok", DEV_ID); log.push("🛠️ Dev para ti"); }
    const botsHechos = new Set((kv && (await kv.get("bots-ok", "json"))) || []);
    for (const b of roles.filter((x) => x.tags?.bot_id && !botsHechos.has(x.tags.bot_id))) {
      await poner(b.tags.bot_id, rol.bots, "Es un bot"); botsHechos.add(b.tags.bot_id); log.push(`🤖 ${b.name}`);
      if (kv) await kv.put("bots-ok", JSON.stringify([...botsHechos]));
    }

    // Orden de nuestros roles entre ellos (solo se reparten los puestos que ya ocupan, no se toca a los demás)
    // Los roles de jugador van sobre los bots
    const orden = [rol.dev, rol.arbitro, ...["Legend", "MVP", "Crack", "Pro", "Rookie"].map((n) => roles.find((x) => x.name === n)?.id),
      ...["Icon", "VIP", "Ultra", "Fan"].map((n) => rol[n]), env.DISCORD_ROL_JUGADOR, rol.entrenador, rol.bots, rol.es, rol.en, rol.pt].filter(Boolean);
    const nuestros = orden.map((id) => roles.find((x) => x.id === id)).filter(Boolean);
    // Se rehace la lista completa: nuestros roles van en bloque donde estaba el más alto de ellos, y se numera todo de nuevo.
    // Solo se mandan los que cambian y quedan bajo el rol más alto del bot (los de arriba no los puede mover).
    const porPuesto = (a, b) => b.position - a.position || (BigInt(a.id) < BigInt(b.id) ? 1 : -1);
    const todos = roles.filter((x) => x.id !== g).sort(porPuesto);
    const techo = Math.max(...roles.filter((x) => x.tags?.bot_id === yo.id).map((x) => x.position), 0);
    const mios = new Set(nuestros.map((x) => x.id));
    const inicio = todos.findIndex((x) => mios.has(x.id));
    const resto = todos.filter((x) => !mios.has(x.id));
    const nueva = [...resto.slice(0, inicio), ...nuestros, ...resto.slice(inicio)];
    const cambios = nueva.map((x, i) => ({ id: x.id, position: nueva.length - i, antes: x.position, managed: x.managed }))
      .filter((x) => x.position !== x.antes && x.antes < techo && x.position < techo);
    const fueraDeOrden = nuestros.some((x, i) => i && porPuesto(nuestros[i - 1], x) > 0);
    if (inicio >= 0 && (fueraDeOrden || cambios.length) && cambios.length) {
      const res = await api(`/guilds/${g}/roles`, { method: "PATCH", body: JSON.stringify(cambios.map(({ id, position }) => ({ id, position }))) });
      log.push(res.ok ? "roles ordenados" : `⚠️ no pude ordenar los roles (${res.status} ${(await res.text()).slice(0, 160)})`);
    }

    // --- Canales ---
    let canales = await leer(`/guilds/${g}/channels`);
    const LEER = P.VER | P.HISTORIAL | P.REACCIONAR;
    const TODO = P.VER | P.ENVIAR | P.CONECTAR | P.HABLAR | P.HISTORIAL;
    const ow = (id, type, allow, deny = 0n) => ({ id, type, allow: String(allow), deny: String(deny) });
    const equipo = [rol.dev && ow(rol.dev, 0, TODO), rol.arbitro && ow(rol.arbitro, 0, TODO)].filter(Boolean);
    const elBot = ow(yo.id, 1, TODO | P.LINKS);
    const permisos = (p) => {
      if (p === "abierto") return [];
      if (p === "leer") return [ow(g, 0, LEER, P.ENVIAR | P.HILOS), ...equipo, elBot];
      if (p === "logros") return [ow(g, 0, LEER, P.ENVIAR | P.HILOS), ...equipo, elBot, ow(ARCANE, 1, TODO | P.LINKS)];
      if (p === "staff") return [ow(g, 0, 0n, P.VER), ...equipo, elBot];
      if (p === "archivo") return [ow(g, 0, 0n, P.VER), ...equipo.map((o) => ({ ...o, allow: String(LEER), deny: String(P.ENVIAR) })), elBot];
      return [ow(g, 0, 0n, P.VER), ow(rol[p], 0, TODO | P.VIDEO), ...equipo, elBot]; // idioma
    };
    const mismo = (a, b) => JSON.stringify(a.map((o) => `${o.id}:${o.allow}:${o.deny}`).sort()) === JSON.stringify(b.map((o) => `${o.id}:${o.allow}:${o.deny}`).sort());
    const normal = (n, tipo) => (tipo === 0 || tipo === 15 ? n.toLowerCase().replace(/\s+/g, "-") : n);
    const usados = new Set();
    const buscar = (c) => {
      const porId = canales.find((x) => x.id === (env[c.envId] || ids[c.k]));
      if (porId) return porId;
      for (const n of [c.n, ...(c.antes || [])]) {
        const hit = canales.find((x) => !usados.has(x.id) && x.type === c.tipo && (x.name === n || x.name === normal(n, c.tipo)));
        if (hit) return hit;
      }
      return null;
    };
    const hechos = {};
    for (const c of CANALES) {
      if (c.siHay && !c.siHay.some((k) => buscar(CANALES.find((x) => x.k === k)))) continue;
      const actual = buscar(c);
      if (!actual && c.soloSiExiste) continue;
      const padre = c.padre ? hechos[c.padre] : null;
      if (c.padre && !padre) continue;
      const quiero = permisos(c.perm);
      const datos = { name: c.n };
      if (c.tipo !== 4) datos.parent_id = padre;
      if (c.tema !== undefined) datos.topic = c.tema;
      if (c.tipo === 2) { datos.user_limit = c.limite || 0; datos.bitrate = 96000; }
      if (!actual) {
        const nuevo = { ...datos, type: c.tipo, permission_overwrites: quiero };
        if (c.etiquetas) nuevo.available_tags = c.etiquetas.map(([name, emoji_name, moderated]) => ({ name, emoji_name, moderated: !!moderated }));
        if (c.reaccion) nuevo.default_reaction_emoji = { emoji_name: c.reaccion };
        let res = await api(`/guilds/${g}/channels`, { method: "POST", body: JSON.stringify(nuevo) });
        // Los foros solo existen en servidores con Comunidad activada. Si no, queda como canal de texto.
        if (!res.ok && c.tipo === 15) {
          log.push("⚠️ foros no disponibles (activa Comunidad en Ajustes del servidor). Quedó como texto.");
          const { available_tags, default_reaction_emoji, ...resto } = nuevo;
          res = await api(`/guilds/${g}/channels`, { method: "POST", body: JSON.stringify({ ...resto, type: 0, topic: (c.tema || "").slice(0, 1024) }) });
        }
        const creado = await res.json();
        if (!res.ok) { log.push(`⚠️ ${c.n} ${res.status} ${JSON.stringify(creado).slice(0, 120)}`); continue; }
        canales.push(creado); usados.add(creado.id); hechos[c.k] = creado.id; ids[c.k] = creado.id;
        log.push(`creado ${c.n}`);
        continue;
      }
      usados.add(actual.id); hechos[c.k] = actual.id; ids[c.k] = actual.id;
      // Se conservan los permisos de otros (por ejemplo bots) y se ponen los nuestros
      const nuestrosIds = new Set(quiero.map((o) => o.id));
      const juntos = [...(actual.permission_overwrites || []).filter((o) => !nuestrosIds.has(o.id)), ...quiero];
      const cambio = {};
      if (actual.name !== c.n && actual.name !== normal(c.n, actual.type)) cambio.name = c.n;
      if (c.tipo !== 4 && actual.parent_id !== padre) cambio.parent_id = padre;
      if (c.tema !== undefined && actual.type !== 2 && (actual.topic || "") !== (actual.type === 0 ? c.tema.slice(0, 1024) : c.tema)) cambio.topic = actual.type === 0 ? c.tema.slice(0, 1024) : c.tema;
      if (actual.type === 2 && (actual.user_limit || 0) !== (c.limite || 0)) cambio.user_limit = c.limite || 0;
      if (!mismo(actual.permission_overwrites || [], juntos)) cambio.permission_overwrites = juntos;
      if (Object.keys(cambio).length) {
        const res = await api(`/channels/${actual.id}`, { method: "PATCH", body: JSON.stringify(cambio) });
        log.push(res.ok ? `ajustado ${c.n} (${Object.keys(cambio).join(", ")})` : `⚠️ ${c.n} ${res.status}`);
        if (res.ok) Object.assign(actual, await res.json());
      }
    }
    if (kv) await kv.put("canales", JSON.stringify(ids));

    // Orden de categorías y de canales dentro de cada una
    const posiciones = [];
    const cats = CANALES.filter((c) => c.tipo === 4 && hechos[c.k]);
    cats.forEach((c, i) => posiciones.push({ id: hechos[c.k], position: i }));
    for (const cat of cats) CANALES.filter((c) => c.padre === cat.k && hechos[c.k]).forEach((c, i) => posiciones.push({ id: hechos[c.k], position: i }));
    const desordenado = posiciones.some((p) => canales.find((x) => x.id === p.id)?.position !== p.position);
    if (desordenado) { const res = await api(`/guilds/${g}/channels`, { method: "PATCH", body: JSON.stringify(posiciones) }); log.push(res.ok ? "canales ordenados" : `⚠️ orden ${res.status}`); }

    // Canal AFK del servidor y notificaciones solo con menciones
    // Los avisos de Discord al entrar se apagan, porque el bot da la bienvenida en su canal
    const flags = (guild.system_channel_flags || 0) | 1 | 8;
    if (hechos.afk && (guild.afk_channel_id !== hechos.afk || guild.default_message_notifications !== 1 || guild.system_channel_flags !== flags)) {
      const res = await api(`/guilds/${g}`, { method: "PATCH", body: JSON.stringify({ afk_channel_id: hechos.afk, afk_timeout: 900, default_message_notifications: 1, system_channel_flags: flags }) });
      log.push(res.ok ? "AFK a los 15 min y notificaciones solo con menciones" : `⚠️ ajustes ${res.status}`);
    }

    // Canales que quedaron fuera de la estructura (no se borran, se avisan)
    const sueltos = canales.filter((x) => !usados.has(x.id) && x.type !== 4 && !Object.values(hechos).includes(x.parent_id));
    const vacias = canales.filter((x) => x.type === 4 && !usados.has(x.id) && !canales.some((y) => y.parent_id === x.id));
    for (const c of vacias) { const res = await api(`/channels/${c.id}`, { method: "DELETE" }); if (res.ok) log.push(`borrada categoría vacía ${c.name}`); }
    if (sueltos.length) log.push(`ℹ️ sin tocar: ${sueltos.map((x) => x.name).join(", ")}`);

    // Mensaje de bienvenida (se crea o se pone al día)
    if (!hechos.bienvenida) throw new Error("no pude crear el canal de bienvenida");
    const msgBienvenida = BIENVENIDA(env.DISCORD_ROL_JUGADOR);
    const msgs = await leer(`/channels/${hechos.bienvenida}/messages?limit=20`);
    const mio = Array.isArray(msgs) ? msgs.find((m) => m.author?.id === yo.id && m.components?.length) : null;
    if (!mio) { await api(`/channels/${hechos.bienvenida}/messages`, { method: "POST", body: JSON.stringify(msgBienvenida) }); log.push("mensaje de bienvenida"); }
    else if (!JSON.stringify(mio.components).includes("idioma:pt") || mio.embeds?.[0]?.title !== msgBienvenida.embeds[0].title) {
      await api(`/channels/${hechos.bienvenida}/messages/${mio.id}`, { method: "PATCH", body: JSON.stringify(msgBienvenida) }); log.push("bienvenida al día");
    }
    // Reglas en los tres idiomas, solo si el canal está vacío
    if (hechos.reglas) {
      const ms = await leer(`/channels/${hechos.reglas}/messages?limit=5`);
      if (Array.isArray(ms) && !ms.length) { await api(`/channels/${hechos.reglas}/messages`, { method: "POST", body: JSON.stringify({ embeds: [REGLAS] }) }); log.push("reglas publicadas"); }
    }
    // Invitación permanente creada por el bot, para que no aparezca una persona invitando
    if (kv) {
      let codigo = await kv.get("invitacion");
      if (!codigo) {
        const r = await api(`/channels/${hechos.bienvenida}/invites`, { method: "POST", body: JSON.stringify({ max_age: 0, max_uses: 0, unique: true }) });
        const j = await r.json();
        if (r.ok) { codigo = j.code; await kv.put("invitacion", codigo); } else log.push(`invitación ${r.status}`);
      }
      if (codigo) log.push(`invitación https://discord.gg/${codigo}`);
    }
    log.push("✅ Todo listo");
  } catch (e) {
    if (kv) await kv.put("canales", JSON.stringify(ids));
    if (!(e instanceof Pausa)) throw e;
    log.push("⏸️ Falta un poco (límite de llamadas por visita). Vuelve a abrir este mismo link.");
  }
  return new Response(log.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
const IDIOMA_OK = {
  es: ["¡Listo! Ya ves los canales en español 🇪🇸", "Listo. Ya no ves los canales en español."],
  en: ["Done! You can now see the English channels 🇺🇸", "Done. English channels hidden."],
  pt: ["Pronto! Agora você vê os canais em português 🇧🇷", "Pronto. Canais em português ocultos."],
};
// Cada botón agrega o quita su idioma (se puede tener más de uno)
async function botonIdioma(env, i) {
  const k = i.data.custom_id.split(":")[1], uid = i.member.user.id;
  if (!IDIOMA_OK[k]) return json({ type: 4, data: { flags: 64, content: "?" } });
  const roles = await (await bot(env, `/guilds/${env.DISCORD_GUILD_ID}/roles`)).json();
  const rid = await rolesIdioma(env, roles);
  const tiene = (i.member.roles || []).includes(rid[k]);
  await bot(env, `/guilds/${env.DISCORD_GUILD_ID}/members/${uid}/roles/${rid[k]}`, { method: tiene ? "DELETE" : "PUT" });
  return json({ type: 4, data: { flags: 64, content: IDIOMA_OK[k][tiene ? 1 : 0] } });
}

// ----- Unirse al Discord desde la web -----
// El botón de Discord en pokefc.com pasa por aquí. Con el permiso "guilds.join" el bot mete a la persona
// al servidor con su idioma, el rol de jugador y su rango. Si venía con sesión, además enlaza su cuenta.
async function unirAlServidor(env, perfil, acceso, uid, idioma) {
  const g = env.DISCORD_GUILD_ID;
  const roles = await (await bot(env, `/guilds/${g}/roles`)).json();
  const rid = await rolesIdioma(env, roles);
  const iniciales = [rid[idioma] || rid.es, env.DISCORD_ROL_JUGADOR].filter(Boolean);
  const r = await bot(env, `/guilds/${g}/members/${perfil.id}`, { method: "PUT", body: JSON.stringify({ access_token: acceso, roles: iniciales }) });
  if (r.status === 204) for (const id of iniciales) await bot(env, `/guilds/${g}/members/${perfil.id}/roles/${id}`, { method: "PUT" }); // ya estaba
  else if (!r.ok) throw new Error(`unirse ${r.status} ${(await r.text()).slice(0, 160)}`);
  try { await actualizarRango(env, perfil.id, uid); } catch (e) { console.log(String(e)); }
}
const destinoDiscord = async (env) => {
  const ids = env.ENLACES ? await env.ENLACES.get("canales", "json") : null;
  return `https://discord.com/channels/${env.DISCORD_GUILD_ID}${ids?.bienvenida ? `/${ids.bienvenida}` : ""}`;
};
const invitacion = async (env) => `https://discord.gg/${(env.ENLACES && (await env.ENLACES.get("invitacion"))) || "qGCtRj6CcD"}`;

// Da el rol de jugador a quien enlaza o entra con Discord, si ya está en el servidor
async function darRol(env, discordId) {
  if (!env.DISCORD_BOT_TOKEN || !env.DISCORD_GUILD_ID || !env.DISCORD_ROL_JUGADOR) return;
  try { await bot(env, `/guilds/${env.DISCORD_GUILD_ID}/members/${discordId}/roles/${env.DISCORD_ROL_JUGADOR}`, { method: "PUT", headers: { "X-Audit-Log-Reason": "Enlazó su cuenta en pokefc.com" } }); }
  catch (e) { console.log(String(e)); }
}

// ---------- Nombre de color (recompensa del Discord) ----------
// Quien está en el servidor puede pintar su nombre de un color plano en pokefc.com. La web manda la sesión y el color,
// el bot revisa que la persona siga en el servidor y lo guarda en colores/todos ({uid: color}). Las reglas no dejan escribir ahí.
const COLORES_NOMBRE = ["rojo", "naranjo", "amarillo", "verde", "turquesa", "celeste", "azul", "morado", "rosado"];
// Los devs además pueden elegir degradados prismáticos y no necesitan pasar por el Discord.
// Los árbitros (y quien tenga 🛠️ Dev en el Discord) también, el bot revisa su rol al guardar.
// Misma huella que docs/js/nube.js (sha-256 de "pokefc-dev:" + uid).
const DEGRADADOS_DEV = ["aurora", "prisma", "fuego", "oceano", "galaxia"];
const HUELLAS_DEV = ["884cd97bc7bf8c261df26a6acf04ec2f24d09d0d210386ae5021268e167ac6ca", "d728f3a8805ab04c92e7885b9a0a2c584245959b3586a5b62755128525e7f00a"];
const esDev = async (uid) => HUELLAS_DEV.includes([...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`pokefc-dev:${uid}`)))].map((b) => b.toString(16).padStart(2, "0")).join(""));
// La cuenta de Discord de un perfil. Si entró con Discord está en el uid. Si la enlazó, en KV (uid:UID, se guarda al enlazar).
const discordDe = async (env, uid) => uid.startsWith("discord:") ? uid.slice(8) : (env.ENLACES ? await env.ENLACES.get(`uid:${uid}`) : null);
async function colorNombre(req, env) {
  const cors = corsEst(req);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const res = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
  if (req.method !== "POST") return res({ error: "POST" }, 405);
  let b; try { b = JSON.parse(await req.text()); } catch (e) { return res({ error: "json" }, 400); }
  const c = String(b?.c || "");
  if (c && !COLORES_NOMBRE.includes(c) && !DEGRADADOS_DEV.includes(c)) return res({ error: "color" }, 400);
  let uid; try { uid = await verificarSesion(String(b?.token || ""), JSON.parse(env.FIREBASE_SA).project_id); } catch (e) { return res({ error: "sesion" }, 401); }
  const dev = await esDev(uid);
  if (c && !dev) {
    const id = await discordDe(env, uid);
    if (!id) return res({ falta: "enlazar" });
    const m = await bot(env, `/guilds/${env.DISCORD_GUILD_ID}/members/${id}`);
    if (m.status === 404) return res({ falta: "unirse" });
    if (!m.ok) return res({ error: `discord ${m.status}` }, 502);
    // Los degradados son para el equipo (🛠️ Dev y 🟨 Árbitro en el Discord)
    if (DEGRADADOS_DEV.includes(c) && !(await rolEquipo(env, await m.json()))) return res({ error: "color" }, 400);
  }
  // Sin color se borra el campo (va en la máscara y no en el cuerpo)
  const campo = "`" + uid.replace(/[`\\]/g, "") + "`";
  const r = await fetch(`${FIRESTORE}/colores/todos?updateMask.fieldPaths=${encodeURIComponent(campo)}`, { method: "PATCH",
    headers: { Authorization: `Bearer ${await accesoGoogle(env)}`, "Content-Type": "application/json" },
    body: JSON.stringify({ fields: c ? { [uid]: { stringValue: c } } : {} }) });
  if (!r.ok) { console.log("color", r.status, (await r.text()).slice(0, 300)); return res({ error: "firestore" }, 502); }
  return res({ ok: true, c });
}

// ---------- Estadísticas de balance ----------
// La web manda lo que juntó (js/estadisticas.js) y el Worker lo suma en Firestore con la cuenta de servicio.
// Las reglas no dejan escribir estadisticas desde el navegador. Aquí se bota lo imposible y se limita por IP.
const EST_CAMPOS = ["o", "e", "p", "g", "q", "a", "r"];
const EST_ORIGENES = ["https://pokefc.com", "https://www.pokefc.com", "http://localhost:8765", "http://127.0.0.1:8765"];
const EST_MAX_HORA = 30;   // envíos por IP por hora (la web manda uno cada 3 partidos)
const corsEst = (req) => {
  const o = req.headers.get("Origin") || "";
  return { "Access-Control-Allow-Origin": EST_ORIGENES.includes(o) ? o : "https://pokefc.com", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", Vary: "Origin" };
};
// Revisa que los datos sean creíbles para n partidos. Devuelve el texto del problema o "".
function revisarEst(b) {
  const n = b?.n;
  if (!Number.isInteger(n) || n < 0 || n > 20) return "n";
  const suma = {};
  for (const k of EST_CAMPOS) {
    const m = b[k] ?? {};
    if (typeof m !== "object" || Array.isArray(m) || Object.keys(m).length > 400) return k;
    suma[k] = 0;
    for (const [id, x] of Object.entries(m)) {
      if (!/^[1-9][0-9]{0,4}$/.test(id) || !Number.isInteger(x) || x < 0 || x > 200) return `${k}.${id}`;
      suma[k] += x;
    }
  }
  const tope = { p: 14 * n, g: 12 * n, q: 2 * n, a: 40 * n, r: 15 * n, e: 15 * (n + 2), o: 40 * (n + 2) };
  for (const k of EST_CAMPOS) if (suma[k] > tope[k]) return `${k} pasado`;
  if (suma.e > suma.o) return "e mayor que o";
  for (const [id, x] of Object.entries(b.g ?? {})) if (x > 8 * ((b.p ?? {})[id] || 0)) return `g.${id}`;
  if (!n && (suma.p || suma.g || suma.q)) return "sin partidos";
  return "";
}
async function recibirEstadisticas(req, env) {
  const cors = corsEst(req);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const no = (m, s = 400) => new Response(m, { status: s, headers: cors });
  if (req.method !== "POST") return no("POST", 405);
  const texto = await req.text();
  if (texto.length > 30000) return no("grande", 413);
  let b; try { b = JSON.parse(texto); } catch (e) { return no("json"); }
  const malo = revisarEst(b);
  if (malo) return no(`dato raro (${malo})`);
  // Límite por IP y hora en la caché de Cloudflare (gratis, por centro de datos)
  const ip = req.headers.get("CF-Connecting-IP") || "x";
  const clave = new Request(`https://limite.pokefc.com/est/${encodeURIComponent(ip)}/${Math.floor(Date.now() / 36e5)}`);
  const cache = caches.default, previo = await cache.match(clave);
  const usados = previo ? +(await previo.text()) || 0 : 0;
  if (usados >= EST_MAX_HORA) return no("muchos envíos", 429);
  await cache.put(clave, new Response(String(usados + 1), { headers: { "Cache-Control": "max-age=3600" } }));
  // Suma con increment en estadisticas/{día UTC}_{0..3}
  const BASE = FIRESTORE.replace(/\/documents$/, "");
  const id = `${new Date().toISOString().slice(0, 10)}_${Math.floor(Math.random() * 4)}`;
  const fieldTransforms = [{ fieldPath: "n", increment: { integerValue: String(b.n) } }, { fieldPath: "ts", setToServerValue: "REQUEST_TIME" }];
  for (const k of EST_CAMPOS) for (const [pk, x] of Object.entries(b[k] ?? {})) if (x) fieldTransforms.push({ fieldPath: `${k}.\`${pk}\``, increment: { integerValue: String(x) } });
  const r = await fetch(`${BASE}/documents:commit`, { method: "POST",
    headers: { Authorization: `Bearer ${await accesoGoogle(env)}`, "Content-Type": "application/json" },
    body: JSON.stringify({ writes: [{ transform: { document: `projects/pokefc-37e0d/databases/(default)/documents/estadisticas/${id}`, fieldTransforms } }] }) });
  if (!r.ok) { console.log("estadisticas", r.status, (await r.text()).slice(0, 300)); return no("firestore", 502); }
  return new Response("ok", { headers: cors });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const [, prov, paso] = url.pathname.split("/"); // /x/entrar  /x/vuelta
    if (prov === "estadisticas") return recibirEstadisticas(req, env).catch((e) => new Response("error", { status: 500, headers: corsEst(req) }));
    if (prov === "discord" && paso === "color") return colorNombre(req, env).catch((e) => new Response(JSON.stringify({ error: "error" }), { status: 500, headers: corsEst(req) }));
    if (prov === "discord" && paso === "interacciones" && req.method === "POST") return interaccion(req, env);
    if (prov === "discord" && paso === "registrar") return registrar(env);
    if (prov === "discord" && paso === "montar" && url.searchParams.get("k") === env.DISCORD_GUILD_ID) return montar(env).catch((e) => new Response(`Error ${e.message}`, { status: 500 }));
    const P = PROVEEDORES[prov];
    if (!P) return new Response("Poké FC auth", { status: 404 });
    const id = env[`${prov.toUpperCase()}_CLIENT_ID`], secreto = env[`${prov.toUpperCase()}_CLIENT_SECRET`];
    const vuelta = `${url.origin}/${prov}/vuelta`;

    // /discord/unirse?l=es  entra al servidor con roles. Por POST con token, además enlaza la cuenta.
    const unirse = prov === "discord" && paso === "unirse" && env.DISCORD_BOT_TOKEN && env.DISCORD_GUILD_ID;
    if (paso === "entrar" || (paso === "enlazar" && req.method === "POST") || unirse) {
      let dueño = "";
      if (paso === "enlazar" || (unirse && req.method === "POST")) {
        try { dueño = await verificarSesion(String((await req.formData()).get("token") || ""), JSON.parse(env.FIREBASE_SA).project_id); }
        catch (e) { if (!unirse) return volver({ error: "Vuelve a iniciar sesión e inténtalo de nuevo." }); }
      }
      const l = url.searchParams.get("l"), modo = unirse ? `u${["es", "en", "pt"].includes(l) ? l : "es"}` : "";
      const estado = azar(16), verificador = azar(48);
      const q = new URLSearchParams({ response_type: "code", client_id: id, redirect_uri: vuelta, scope: unirse ? "identify guilds.join" : P.alcance, state: estado });
      if (P.pkce) {
        const reto = b64u(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verificador)));
        q.set("code_challenge", reto); q.set("code_challenge_method", "S256");
      }
      return new Response(null, { status: 302, headers: {
        Location: `${P.autorizar}?${q}`,
        "Set-Cookie": `pfc_${prov}=${estado}.${verificador}.${dueño ? b64uTexto(dueño) : ""}.${modo}; Path=/${prov}; Max-Age=600; HttpOnly; Secure; SameSite=Lax`,
      } });
    }

    if (paso === "vuelta") {
      try {
        const [estado, verificador, dueñoB64, modo = ""] = (leerCookie(req, `pfc_${prov}`) || "").split(".");
        const dueño = dueñoB64 ? deB64uTexto(dueñoB64) : "";
        var uniendo = prov === "discord" && modo.startsWith("u");
        if (url.searchParams.get("error")) return uniendo ? Response.redirect(await invitacion(env), 302) : volver({ error: "cancelado" });
        if (!estado || estado !== url.searchParams.get("state")) return volver({ error: "estado" });
        const cuerpo = new URLSearchParams({ grant_type: "authorization_code", code: url.searchParams.get("code"), redirect_uri: vuelta });
        const cab = { "Content-Type": "application/x-www-form-urlencoded" };
        if (P.pkce) { cuerpo.set("code_verifier", verificador); cab.Authorization = "Basic " + btoa(`${id}:${secreto}`); }
        else { cuerpo.set("client_id", id); cuerpo.set("client_secret", secreto); }
        const r = await fetch(P.token, { method: "POST", headers: cab, body: cuerpo });
        if (!r.ok) throw new Error(`token ${r.status} ${(await r.text()).slice(0, 200)}`);
        const { access_token } = await r.json();
        const perfil = await P.perfil(access_token);
        const clave = `${prov}:${perfil.id}`;
        const guardado = env.ENLACES ? await env.ENLACES.get(clave) : null;
        let uid = guardado || clave;
        if (dueño) {
          if (guardado && guardado !== dueño) { if (!uniendo) return volver({ error: "Esa cuenta ya está enlazada a otro perfil de Poké FC." }); }
          else { if (env.ENLACES) await env.ENLACES.put(clave, dueño); uid = dueño; }
        }
        // Para la recompensa del nombre de color hay que saber qué Discord tiene cada perfil
        if (prov === "discord" && env.ENLACES && uid !== clave) await env.ENLACES.put(`uid:${uid}`, perfil.id);
        if (uniendo) {
          await unirAlServidor(env, perfil, access_token, uid, modo.slice(1));
          return Response.redirect(await destinoDiscord(env), 302);
        }
        if (prov === "discord") { await darRol(env, perfil.id); try { await actualizarRango(env, perfil.id, uid); } catch (e) { console.log(String(e)); } }
        const t = await tokenFirebase(env, uid);
        return volver({ t, n: String(perfil.nombre || "").slice(0, 40), f: perfil.foto, p: prov, enl: dueño ? 1 : 0 });
      } catch (e) {
        console.log(String(e));
        if (uniendo) return Response.redirect(await invitacion(env), 302);
        return volver({ error: String(e.message || e).slice(0, 160) });
      }
    }
    return new Response("Poké FC auth", { status: 404 });
  },
  async scheduled(evento, env, ctx) {
    // "* * * * *" da la bienvenida y cualquier otro (hoy "*/10 * * * *") limpia Firestore.
    // El de cada 10 minutos además publica el campeón en la primera pasada desde las 12:00 de Chile, cuando cambia la copa.
    const h = horaChile(evento.scheduledTime);
    if (evento.cron !== "* * * * *" && h.hour === 12 && h.minute < 10) ctx.waitUntil(publicarCampeon(env).catch((e) => console.log(String(e))));
    if (evento.cron !== "* * * * *" && h.hour === 20 && h.minute < 10) ctx.waitUntil(recordarCopa(env).catch((e) => console.log(String(e))));
    if (evento.cron === "* * * * *") ctx.waitUntil(bienvenidas(env).catch((e) => console.log(String(e))));
    else ctx.waitUntil(limpiarVencidos(env).catch((e) => console.log(String(e))));
  },
};
