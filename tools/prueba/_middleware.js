// Puerta con clave del sitio de prueba (prueba.pokefc.com, Cloudflare Pages).
// tools/prueba.sh la copia a functions/ solo en la rama "prueba". El sitio real no la usa.
// En Cloudflare (proyecto pokefc-prueba) se guarda solo la huella de la clave, en la variable CLAVE_HUELLA.
// Para cambiar la clave: python3 -c "import hashlib;print(hashlib.sha256(b'pokefc-prueba:CLAVE').hexdigest())"
const GALLETA = "pokefc_prueba";
const DIAS = 30;

async function huella(texto) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("pokefc-prueba:" + texto));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const volverSeguro = (v) => (typeof v === "string" && v.startsWith("/") && !v.startsWith("//") ? v : "/");

const ESTILO = `*{box-sizing:border-box}html,body{height:100%;margin:0}
body{display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;background:#eef3ee;color:#1d2a1f;padding:16px}
.caja{background:#fff;border-radius:18px;box-shadow:0 10px 30px #0002;padding:28px 26px;width:100%;max-width:360px;text-align:center}
h1{font-size:22px;margin:0 0 6px}p{margin:0 0 18px;color:#5a6b5d;font-size:14px;line-height:1.45}
input{width:100%;font-size:17px;padding:12px 14px;border-radius:12px;border:2px solid #cfd9d0;background:#f7faf7;color:inherit;text-align:center}
input:focus{outline:none;border-color:#2e9e4f}
button{margin-top:12px;width:100%;font-size:16px;font-weight:700;padding:12px;border:0;border-radius:12px;background:#2e9e4f;color:#fff;cursor:pointer}
.mal{color:#c0392b;font-weight:600;margin:-6px 0 14px}ul{list-style:none;padding:0;margin:0 0 14px;text-align:left}li{padding:7px 0;border-bottom:1px solid #0001;font-size:14px}
a{color:#2e9e4f}.chico{font-size:12px;color:#7b8a7e;margin:0}
@media (prefers-color-scheme:dark){body{background:#121815;color:#e6efe8}.caja{background:#1c2520;box-shadow:0 10px 30px #0006}p{color:#a9b8ad}input{background:#141b17;border-color:#33433a}li{border-color:#ffffff14}a{color:#5fd283}.chico{color:#86978a}}`;

const html = (cuerpo, estado = 200) => new Response(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Poké FC · Prueba</title><style>${ESTILO}</style></head><body><div class="caja">${cuerpo}</div></body></html>`,
  { status: estado, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } });

const entrada = (volver, mal) => html(`<h1>🧪 Poké FC de prueba</h1><p>Aquí se ve lo que viene en la próxima actualización. Escribe la clave para entrar.</p>
${mal ? '<p class="mal">Esa clave no es.</p>' : ""}<form method="post" action="/__entrar"><input type="hidden" name="volver" value="${esc(volver)}">
<input type="password" name="clave" placeholder="Clave" autocomplete="current-password" autofocus required><button>Entrar</button></form>`, mal ? 401 : 200);

async function datos(env, url) {
  try { const r = await env.ASSETS.fetch(new URL("/prueba.json", url)); return r.ok ? await r.json() : null; } catch { return null; }
}

function lista(info) {
  const enlace = (p) => `<li><a href="https://github.com/vmbastian/pokefc/pull/${p.n}" target="_blank" rel="noopener">#${p.n}</a> ${esc(p.titulo)}</li>`;
  const dentro = info.incluidos.length ? info.incluidos.map(enlace).join("") : "<li>Ninguno, es igual al sitio real.</li>";
  const fuera = info.saltados.length ? `<p class="chico">No entraron porque chocan con otros cambios.</p><ul>${info.saltados.map(enlace).join("")}</ul>` : "";
  return html(`<h1>🧪 Qué hay en la prueba</h1><p>El sitio real más estos PRs listos.</p><ul>${dentro}</ul>${fuera}
<p class="chico">Armado ${esc(info.fecha)}</p><p style="margin-top:14px"><a href="/">Volver al juego</a></p>`);
}

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  const buena = (env.CLAVE_HUELLA || "").trim().toLowerCase();
  if (!buena) return html("<h1>Falta la clave</h1><p>Hay que poner la variable CLAVE_HUELLA en Cloudflare.</p>", 500);
  const pase = await huella("galleta:" + buena);   // lo que guarda la galleta, distinto de la huella

  if (url.pathname === "/__entrar" && request.method === "POST") {
    const f = await request.formData();
    const volver = volverSeguro(f.get("volver"));
    if ((await huella(f.get("clave") || "")) !== buena) return entrada(volver, true);
    return new Response(null, { status: 303, headers: { Location: volver, "Cache-Control": "no-store",
      "Set-Cookie": `${GALLETA}=${pase}; Path=/; Max-Age=${DIAS * 86400}; HttpOnly; Secure; SameSite=Lax` } });
  }

  const galleta = (request.headers.get("Cookie") || "").split(/;\s*/).find((c) => c.startsWith(GALLETA + "="));
  if (!galleta || galleta.slice(GALLETA.length + 1) !== pase) return entrada(url.pathname + url.search, false);

  if (url.pathname === "/__prueba") {
    const info = await datos(env, url);
    return info ? lista(info) : html("<h1>Sin datos</h1><p>No encontré prueba.json.</p>");
  }

  const res = await next();
  const nueva = new Response(res.body, res);
  nueva.headers.set("X-Robots-Tag", "noindex, nofollow");
  nueva.headers.set("Cache-Control", "no-store");
  if (!(nueva.headers.get("Content-Type") || "").includes("text/html")) return nueva;
  const info = await datos(env, url);
  const prs = info && info.incluidos.length ? "PR " + info.incluidos.map((p) => p.n).join(" · ") : "Igual al real";
  const cinta = `<a id="cinta-prueba" href="/__prueba" title="Qué hay en la prueba" style="position:fixed;left:10px;bottom:10px;z-index:99999;background:#e67e22;color:#fff;font:700 12px/1 system-ui,sans-serif;padding:7px 11px;border-radius:999px;text-decoration:none;box-shadow:0 3px 10px #0004;opacity:.92">🧪 Prueba · ${esc(prs)}</a>`;
  return new HTMLRewriter().on("body", { element(e) { e.append(cinta, { html: true }); } }).transform(nueva);
}
