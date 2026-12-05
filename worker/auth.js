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
function embedRanking(fecha, filas, titulo) {
  if (!filas.length) return { title: titulo, description: `Nadie ha jugado la Copa del ${fecha} todavía.\n[¡Sé el primero!](https://pokefc.com)`, color: AMARILLO };
  const lineas = filas.map((f, i) => `${MEDALLA[i] || `**${i + 1}.**`} **${f.nombre}** · ${f.equipo} · ${f.puntaje} pts${f.campeon ? " 🏆" : ""}`);
  return { title: titulo, description: lineas.join("\n"), color: AMARILLO, thumbnail: filas[0].foto ? { url: filas[0].foto } : undefined,
    footer: { text: `Copa del día ${fecha} · pokefc.com` } };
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
  const responder = (data) => json({ type: 4, data });
  const cmd = i.data?.name;
  try {
    if (cmd === "jugar") return responder({ content: "⚽ Arma tu once y juega en **https://pokefc.com**" });
    if (cmd === "ranking") {
      const fecha = i.data.options?.find((o) => o.name === "fecha")?.value || hoyUTC();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return responder({ content: "Usa la fecha como AAAA-MM-DD.", flags: 64 });
      return responder({ embeds: [embedRanking(fecha, await ranking(fecha), `🏆 Ranking de la Copa del día`)] });
    }
    if (cmd === "copa") {
      const fecha = hoyUTC(), filas = await ranking(fecha, 50), lider = filas[0];
      const campeones = filas.filter((f) => f.campeon).length;
      const desc = filas.length
        ? `**${filas.length}${filas.length === 50 ? "+" : ""}** entrenadores la han jugado hoy y **${campeones}** la ganaron.\nVa primero **${lider.nombre}** con ${lider.equipo} (${lider.puntaje} pts).`
        : "Nadie la ha jugado todavía hoy.";
      return responder({ embeds: [{ title: `📅 Copa del día ${fecha}`, description: `${desc}\n\n[Jugar ahora](https://pokefc.com)`, color: AMARILLO }] });
    }
  } catch (e) {
    console.log(String(e));
    return responder({ content: "No pude leer el ranking ahora. Inténtalo en un rato.", flags: 64 });
  }
  return responder({ content: "No conozco ese comando.", flags: 64 });
}

const bot = (env, ruta, init = {}) => fetch(`${API}${ruta}`, { ...init, headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, "Content-Type": "application/json", ...(init.headers || {}) } });

async function registrar(env) {
  const r = await bot(env, `/applications/${env.DISCORD_CLIENT_ID}/commands`, { method: "PUT", body: JSON.stringify(COMANDOS) });
  return new Response(r.ok ? "Comandos registrados ✔" : `Error ${r.status} ${await r.text()}`, { status: r.ok ? 200 : 500, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

async function publicarCampeon(env) {
  if (!env.DISCORD_BOT_TOKEN || !env.DISCORD_CANAL_COPA) return;
  const fecha = hoyUTC(-1), filas = await ranking(fecha, 10);
  const embed = embedRanking(fecha, filas, filas.length ? `👑 ${filas[0].nombre} ganó la Copa del ${fecha}` : `Copa del ${fecha}`);
  await bot(env, `/channels/${env.DISCORD_CANAL_COPA}/messages`, { method: "POST", body: JSON.stringify({ content: "¡Terminó la Copa del día! Ya está la de hoy en https://pokefc.com", embeds: [embed] }) });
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
        if (prov === "discord") await darRol(env, perfil.id);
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
    ctx.waitUntil(publicarCampeon(env).catch((e) => console.log(String(e))));
  },
};
