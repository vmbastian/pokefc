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
// Activador cron diario "5 0 * * *" (justo después del cambio de día UTC) para publicar el campeón del día anterior.
// Activador cron "17 * * * *" (cada hora) para borrar salas, torneos y cola vencidos de Firestore (usa FIREBASE_SA).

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
const hoyUTC = (d = 0) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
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
    inactivo: "Los rangos no están activos todavía.", desconocido: "No conozco ese comando." },
  en: { nadie: (f) => `Nobody has played the ${f} Daily Cup yet.\n[Be the first!](https://pokefc.com)`, pie: (f) => `Daily Cup ${f} · pokefc.com`,
    ranking: "🏆 Daily Cup leaderboard", copa: (f) => `📅 Daily Cup ${f}`, jugar: "⚽ Build your eleven and play at **https://pokefc.com**",
    resumen: (n, c, l) => `**${n}** trainers played it today and **${c}** won it.\n**${l.nombre}** leads with ${l.equipo} (${l.puntaje} pts).`,
    nadieHoy: "Nobody has played it yet today.", ya: "Play now", fecha: "Use the date as YYYY-MM-DD.", error: "I couldn't read the leaderboard right now. Try again soon.",
    gano: (n, f) => `👑 ${n} won the ${f} Daily Cup`, termino: "The Daily Cup is over! Today's cup is live at https://pokefc.com",
    rango: (r, p, c) => `You are **${r}** 🏅 with ${p} matches and ${c} cups.`, sinRango: "You have no saved matches yet. Log in at https://pokefc.com with Discord, play, and use `/nivel` again.",
    inactivo: "Ranks aren't active yet.", desconocido: "I don't know that command." },
  pt: { nadie: (f) => `Ninguém jogou a Copa do dia ${f} ainda.\n[Seja o primeiro!](https://pokefc.com)`, pie: (f) => `Copa do dia ${f} · pokefc.com`,
    ranking: "🏆 Ranking da Copa do dia", copa: (f) => `📅 Copa do dia ${f}`, jugar: "⚽ Monte seu time e jogue em **https://pokefc.com**",
    resumen: (n, c, l) => `**${n}** treinadores jogaram hoje e **${c}** venceram.\n**${l.nombre}** lidera com ${l.equipo} (${l.puntaje} pts).`,
    nadieHoy: "Ninguém jogou ainda hoje.", ya: "Jogar agora", fecha: "Use a data como AAAA-MM-DD.", error: "Não consegui ler o ranking agora. Tente daqui a pouco.",
    gano: (n, f) => `👑 ${n} venceu a Copa do dia ${f}`, termino: "A Copa do dia acabou! A de hoje já está em https://pokefc.com",
    rango: (r, p, c) => `Você é **${r}** 🏅 com ${p} partidas e ${c} copas.`, sinRango: "Você ainda não tem partidas salvas. Entre em https://pokefc.com com o Discord, jogue e use `/nivel` de novo.",
    inactivo: "Os rankings ainda não estão ativos.", desconocido: "Não conheço esse comando." },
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
      const fecha = i.data.options?.find((o) => o.name === "fecha")?.value || hoyUTC();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return responder({ content: L.fecha, flags: 64 });
      return responder({ embeds: [embedRanking(fecha, await ranking(fecha), L.ranking, L)] });
    }
    if (cmd === "copa") {
      const fecha = hoyUTC(), filas = await ranking(fecha, 50), lider = filas[0];
      const campeones = filas.filter((f) => f.campeon).length;
      const desc = filas.length ? L.resumen(`${filas.length}${filas.length === 50 ? "+" : ""}`, campeones, lider) : L.nadieHoy;
      return responder({ embeds: [{ title: L.copa(fecha), description: `${desc}\n\n[${L.ya}](https://pokefc.com)`, color: AMARILLO }] });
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
// El plan gratis de Firebase no tiene TTL. Cada hora se borran los documentos con "expira" vencido, y los antiguos
// sin "expira" (salas y torneos creados hace más de 2 días, cola sin latido hace una hora).
// Con la cuenta de servicio las reglas no aplican. El plan gratis de Workers permite 50 subpedidos por ejecución,
// por eso cada pasada borra a lo más 30 torneos (cada uno pide listar sus equipos). Lo que falte sale en la siguiente.
async function limpiarVencidos(env) {
  if (!env.FIREBASE_SA) return;
  const H = { Authorization: `Bearer ${await accesoGoogle(env)}`, "Content-Type": "application/json" };
  const BASE = FIRESTORE.replace(/\/documents$/, "");
  const ahora = new Date().toISOString(), hace2d = new Date(Date.now() - 2 * 864e5).toISOString();
  const consultar = async (padre, col, campo, valor, limite) => {
    const r = await fetch(`${padre}:runQuery`, { method: "POST", headers: H, body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId: col }], limit: limite, select: { fields: [{ fieldPath: "__name__" }] },
      ...(campo ? { where: { fieldFilter: { field: { fieldPath: campo }, op: "LESS_THAN", value: valor } } } : {}) } }) });
    if (!r.ok) throw new Error(`consulta ${col} ${r.status} ${(await r.text()).slice(0, 200)}`);
    return (await r.json()).filter((x) => x.document).map((x) => x.document.name);
  };
  const vencidos = (col, limite) => Promise.all([
    consultar(FIRESTORE, col, "expira", { timestampValue: ahora }, limite),
    col === "cola" ? consultar(FIRESTORE, col, "ts", { integerValue: String(Date.now() - 3600e3) }, limite)
      : consultar(FIRESTORE, col, "creada", { timestampValue: hace2d }, limite),
  ]).then(([a, b]) => [...new Set([...a, ...b])]);
  const salas = await vencidos("salas", 200), cola = await vencidos("cola", 200), torneos = (await vencidos("torneos", 30)).slice(0, 30);
  const borrar = [...salas, ...cola];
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
  console.log(`limpieza ${salas.length} salas, ${torneos.length} torneos, ${cola.length} cola`);
}

async function publicarCampeon(env) {
  if (!env.DISCORD_BOT_TOKEN || !env.DISCORD_GUILD_ID) return;
  const fecha = hoyUTC(-1), filas = await ranking(fecha, 10);
  const canales = await (await bot(env, `/guilds/${env.DISCORD_GUILD_ID}/channels`)).json();
  // Cada comunidad lo recibe en su idioma, y #copa-del-dia queda como archivo
  const destinos = [["es", "general"], ["en", "general-en"], ["pt", "geral"]];
  for (const [k, nombre] of destinos) {
    const c = canales.find((x) => x.name === nombre && x.type === 0);
    if (!c) continue;
    const L = TX[k], embed = embedRanking(fecha, filas, filas.length ? L.gano(filas[0].nombre, fecha) : L.copa(fecha), L);
    await bot(env, `/channels/${c.id}/messages`, { method: "POST", body: JSON.stringify({ content: L.termino, embeds: [embed] }) });
  }
  if (env.DISCORD_CANAL_COPA) {
    const embed = embedRanking(fecha, filas, filas.length ? `👑 ${filas[0].nombre} · ${fecha}` : TX.es.copa(fecha), TX.es);
    await bot(env, `/channels/${env.DISCORD_CANAL_COPA}/messages`, { method: "POST", body: JSON.stringify({ embeds: [embed] }) });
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

// ----- Comunidad por idioma -----
const IDIOMAS_ROL = { es: "Español", en: "English" };
const P = { VER: 1n << 10n, ENVIAR: 1n << 11n, CONECTAR: 1n << 20n };
async function rolesIdioma(env, roles) {
  const ids = {};
  for (const [k, n] of Object.entries(IDIOMAS_ROL)) {
    const ya = roles.find((x) => x.name === n);
    ids[k] = ya ? ya.id : (await (await bot(env, `/guilds/${env.DISCORD_GUILD_ID}/roles`, { method: "POST", body: JSON.stringify({ name: n }) })).json()).id;
  }
  return ids;
}
// Arma la estructura del servidor. Idempotente: no duplica lo que ya existe.
async function montar(env) {
  const g = env.DISCORD_GUILD_ID, log = [];
  const roles = await (await bot(env, `/guilds/${g}/roles`)).json();
  const rid = await rolesIdioma(env, roles);
  // Roles por actividad en la comunidad (los entrega Arcane según el nivel de chat)
  for (const [n, viejo, c] of [["Fan", "Hincha", 0x1abc9c], ["Ultra", "Socio del Club", 0xe67e22], ["VIP", "Barra Brava", 0xe74c3c], ["Icon", "Leyenda del Club", 0xf1c40f]]) {
    const v = roles.find((x) => x.name === viejo);
    if (v) { await bot(env, `/guilds/${g}/roles/${v.id}`, { method: "PATCH", body: JSON.stringify({ name: n }) }); log.push(`${viejo} → ${n}`); }
    else if (!roles.some((x) => x.name === n)) { await bot(env, `/guilds/${g}/roles`, { method: "POST", body: JSON.stringify({ name: n, color: c }) }); log.push(`rol ${n}`); }
  }
  const yo = await (await bot(env, "/users/@me")).json();
  let canales = await (await bot(env, `/guilds/${g}/channels`)).json();
  const crear = async (datos) => { const r = await bot(env, `/guilds/${g}/channels`, { method: "POST", body: JSON.stringify(datos) }); const c = await r.json(); if (!r.ok) throw new Error(`${datos.name} ${r.status} ${JSON.stringify(c).slice(0, 160)}`); canales.push(c); log.push(`creado ${datos.name}`); return c; };
  const buscar = (n, tipo, padre) => canales.find((c) => c.name === n && c.type === tipo && (padre === undefined || c.parent_id === padre));
  const mover = async (c, padre, extra = {}) => { await bot(env, `/channels/${c.id}`, { method: "PATCH", body: JSON.stringify({ parent_id: padre, ...extra }) }); log.push(`movido ${c.name}`); };
  const privado = (rol) => [
    { id: g, type: 0, deny: String(P.VER), allow: "0" },
    { id: rol, type: 0, allow: String(P.VER | P.ENVIAR | P.CONECTAR), deny: "0" },
    { id: yo.id, type: 1, allow: String(P.VER | P.ENVIAR), deny: "0" },
  ];
  const soloLeer = [{ id: g, type: 0, deny: String(P.ENVIAR), allow: String(P.VER) }, { id: yo.id, type: 1, allow: String(P.VER | P.ENVIAR), deny: "0" }];

  const catPFC = buscar("Poké FC", 4) || await crear({ name: "Poké FC", type: 4, position: 0 });
  const catES = buscar("Español", 4) || await crear({ name: "Español", type: 4, permission_overwrites: privado(rid.es) });
  const catEN = buscar("English", 4) || await crear({ name: "English", type: 4, permission_overwrites: privado(rid.en) });

  const bienvenida = buscar("bienvenida", 0) || await crear({ name: "bienvenida", type: 0, parent_id: catPFC.id, topic: "Elige tu idioma · Choose your language", permission_overwrites: soloLeer });
  const anuncios = buscar("anuncios", 0) || await crear({ name: "anuncios", type: 0, parent_id: catPFC.id, topic: "Novedades de pokefc.com · News", permission_overwrites: soloLeer });
  const ARCANE = "437808476106784770";
  if (!buscar("logros", 0)) await crear({ name: "logros", type: 0, parent_id: catPFC.id, topic: "Subidas de nivel · Level ups · Subidas de nível",
    permission_overwrites: [...soloLeer, { id: ARCANE, type: 1, allow: String(P.VER | P.ENVIAR | (1n << 14n)), deny: "0" }] });
  const reglas = canales.find((c) => c.name === "rules" || c.name === "reglas");
  if (reglas && reglas.parent_id !== catPFC.id) await mover(reglas, catPFC.id);
  const copa = canales.find((c) => c.id === env.DISCORD_CANAL_COPA);
  if (copa && copa.parent_id !== catPFC.id) await mover(copa, catPFC.id, { topic: "Campeón y ranking de la Copa del día · Daily Cup results", permission_overwrites: soloLeer });

  // Canales existentes en español pasan a su categoría
  for (const n of ["general", "clips-y-destacados", "Sala", "Juegos"]) {
    const c = canales.find((x) => x.name === n && x.parent_id !== catES.id && x.parent_id !== catEN.id);
    if (c) await mover(c, catES.id, { permission_overwrites: privado(rid.es) });
  }
  for (const [n, t] of [["mis-equipos", 0], ["sugerencias", 0]]) if (!buscar(n, t, catES.id)) await crear({ name: n, type: t, parent_id: catES.id });
  for (const [n, t] of [["general-en", 0], ["my-teams", 0], ["clips-and-highlights", 0], ["suggestions", 0], ["Lounge", 2]]) if (!buscar(n, t, catEN.id)) await crear({ name: n, type: t, parent_id: catEN.id });

  // Todo canal dentro de una categoría de idioma queda privado para ese idioma
  for (const [cat, rol] of [[catES, rid.es], [catEN, rid.en]]) {
    for (const c of canales.filter((x) => x.parent_id === cat.id)) {
      if ((c.permission_overwrites || []).some((o) => o.id === g && BigInt(o.deny) & P.VER)) continue;
      await bot(env, `/channels/${c.id}`, { method: "PATCH", body: JSON.stringify({ permission_overwrites: privado(rol) }) });
      log.push(`privado ${c.name}`);
    }
  }
  // Categorías viejas que quedaron vacías
  for (const c of canales.filter((x) => x.type === 4 && ![catPFC.id, catES.id, catEN.id].includes(x.id))) {
    const hijos = (await (await bot(env, `/guilds/${g}/channels`)).json()).filter((x) => x.parent_id === c.id);
    if (!hijos.length) { await bot(env, `/channels/${c.id}`, { method: "DELETE" }); log.push(`borrada categoría vacía ${c.name}`); }
  }

  // Mensaje con los botones de idioma (una sola vez)
  const msgs = await (await bot(env, `/channels/${bienvenida.id}/messages?limit=20`)).json();
  const mio = Array.isArray(msgs) ? msgs.find((m) => m.author?.id === yo.id) : null;
  if (mio && JSON.stringify(mio.components || []).includes("🇬🇧")) {
    await bot(env, `/channels/${bienvenida.id}/messages/${mio.id}`, { method: "PATCH", body: JSON.stringify({ components: [{ type: 1, components: [
      { type: 2, style: 1, label: "Español", emoji: { name: "🇪🇸" }, custom_id: "idioma:es" },
      { type: 2, style: 1, label: "English", emoji: { name: "🇺🇸" }, custom_id: "idioma:en" },
    ] }] }) });
    log.push("botón English con bandera de EE. UU.");
  }
  if (!Array.isArray(msgs) || !msgs.some((m) => m.author?.id === yo.id)) {
    await bot(env, `/channels/${bienvenida.id}/messages`, { method: "POST", body: JSON.stringify({
      embeds: [{ title: "⚽ ¡Bienvenido a Poké FC! · Welcome to Poké FC!", color: AMARILLO,
        description: "Elige tu idioma para ver los canales de tu comunidad.\nChoose your language to see your community channels.\n\nJuega en / Play at **https://pokefc.com**" }],
      components: [{ type: 1, components: [
        { type: 2, style: 1, label: "Español", emoji: { name: "🇪🇸" }, custom_id: "idioma:es" },
        { type: 2, style: 1, label: "English", emoji: { name: "🇺🇸" }, custom_id: "idioma:en" },
      ] }],
    }) });
    log.push("mensaje de bienvenida");
  }
  // Invitación permanente creada por el bot, para que no aparezca una persona invitando
  if (env.ENLACES) {
    let codigo = await env.ENLACES.get("invitacion");
    if (!codigo) {
      const r = await bot(env, `/channels/${bienvenida.id}/invites`, { method: "POST", body: JSON.stringify({ max_age: 0, max_uses: 0, unique: true }) });
      const j = await r.json();
      if (r.ok) { codigo = j.code; await env.ENLACES.put("invitacion", codigo); } else log.push(`invitación ${r.status} ${JSON.stringify(j).slice(0, 120)}`);
    }
    if (codigo) log.push(`invitación https://discord.gg/${codigo}`);
  }
  return new Response(log.join("\n") || "Todo estaba listo", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
async function botonIdioma(env, i) {
  const k = i.data.custom_id.split(":")[1], uid = i.member.user.id;
  const roles = await (await bot(env, `/guilds/${env.DISCORD_GUILD_ID}/roles`)).json();
  const rid = await rolesIdioma(env, roles);
  for (const [x, id] of Object.entries(rid)) await bot(env, `/guilds/${env.DISCORD_GUILD_ID}/members/${uid}/roles/${id}`, { method: x === k ? "PUT" : "DELETE" });
  return json({ type: 4, data: { flags: 64, content: k === "es" ? "¡Listo! Ya ves los canales en español 🇪🇸" : "Done! You can now see the English channels 🇺🇸" } });
}

// Da el rol de jugador a quien enlaza o entra con Discord, si ya está en el servidor
async function darRol(env, discordId) {
  if (!env.DISCORD_BOT_TOKEN || !env.DISCORD_GUILD_ID || !env.DISCORD_ROL_JUGADOR) return;
  try { await bot(env, `/guilds/${env.DISCORD_GUILD_ID}/members/${discordId}/roles/${env.DISCORD_ROL_JUGADOR}`, { method: "PUT", headers: { "X-Audit-Log-Reason": "Enlazó su cuenta en pokefc.com" } }); }
  catch (e) { console.log(String(e)); }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const [, prov, paso] = url.pathname.split("/"); // /x/entrar  /x/vuelta
    if (prov === "discord" && paso === "interacciones" && req.method === "POST") return interaccion(req, env);
    if (prov === "discord" && paso === "registrar") return registrar(env);
    if (prov === "discord" && paso === "montar" && url.searchParams.get("k") === env.DISCORD_GUILD_ID) return montar(env).catch((e) => new Response(`Error ${e.message}`, { status: 500 }));
    const P = PROVEEDORES[prov];
    if (!P) return new Response("Poké FC auth", { status: 404 });
    const id = env[`${prov.toUpperCase()}_CLIENT_ID`], secreto = env[`${prov.toUpperCase()}_CLIENT_SECRET`];
    const vuelta = `${url.origin}/${prov}/vuelta`;

    if (paso === "entrar" || (paso === "enlazar" && req.method === "POST")) {
      let dueño = "";
      if (paso === "enlazar") {
        try { dueño = await verificarSesion(String((await req.formData()).get("token") || ""), JSON.parse(env.FIREBASE_SA).project_id); }
        catch (e) { return volver({ error: "Vuelve a iniciar sesión e inténtalo de nuevo." }); }
      }
      const estado = azar(16), verificador = azar(48);
      const q = new URLSearchParams({ response_type: "code", client_id: id, redirect_uri: vuelta, scope: P.alcance, state: estado });
      if (P.pkce) {
        const reto = b64u(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verificador)));
        q.set("code_challenge", reto); q.set("code_challenge_method", "S256");
      }
      return new Response(null, { status: 302, headers: {
        Location: `${P.autorizar}?${q}`,
        "Set-Cookie": `pfc_${prov}=${estado}.${verificador}.${dueño ? b64uTexto(dueño) : ""}; Path=/${prov}; Max-Age=600; HttpOnly; Secure; SameSite=Lax`,
      } });
    }

    if (paso === "vuelta") {
      try {
        const [estado, verificador, dueñoB64] = (leerCookie(req, `pfc_${prov}`) || "").split(".");
        const dueño = dueñoB64 ? deB64uTexto(dueñoB64) : "";
        if (url.searchParams.get("error")) return volver({ error: "cancelado" });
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
          if (guardado && guardado !== dueño) return volver({ error: "Esa cuenta ya está enlazada a otro perfil de Poké FC." });
          if (env.ENLACES) await env.ENLACES.put(clave, dueño);
          uid = dueño;
        }
        if (prov === "discord") { await darRol(env, perfil.id); try { await actualizarRango(env, perfil.id, uid); } catch (e) { console.log(String(e)); } }
        const t = await tokenFirebase(env, uid);
        return volver({ t, n: String(perfil.nombre || "").slice(0, 40), f: perfil.foto, p: prov, enl: dueño ? 1 : 0 });
      } catch (e) {
        console.log(String(e));
        return volver({ error: String(e.message || e).slice(0, 160) });
      }
    }
    return new Response("Poké FC auth", { status: 404 });
  },
  async scheduled(evento, env, ctx) {
    if (evento.cron === "17 * * * *") ctx.waitUntil(limpiarVencidos(env).catch((e) => console.log(String(e))));
    else ctx.waitUntil(publicarCampeon(env).catch((e) => console.log(String(e))));
  },
};
