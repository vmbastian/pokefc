// Identidad de Poké FC. Balls dibujadas a mano, logo del menú y pantalla de carga.

export const BALLS = {
  poke:    { n: "Poké Ball",   top: "#e3343a", sh: "#b5212a", hi: "#ff8a8a", p: 50 },
  super:   { n: "Super Ball",  top: "#2a6be0", sh: "#1c459e", hi: "#8fb6ff", p: 25 },
  ultra:   { n: "Ultra Ball",  top: "#383838", sh: "#232323", hi: "#7a7a7a", p: 15 },
  premier: { n: "Honor Ball",  top: "#f6f1e4", sh: "#d9d2bf", hi: "#ffffff", p: 8 },
  master:  { n: "Master Ball", top: "#7b3fc4", sh: "#55288f", hi: "#c39bff", p: 2 },
};

let uid = 0;
const LINEAS = `<g stroke-linecap="round"><path d="M10 45 H34 M2 70 H28 M12 95 H36" stroke="#2a2a2a" stroke-width="12"/><path d="M10 45 H34 M2 70 H28 M12 95 H36" stroke="#ffd23f" stroke-width="6"/></g>`;

// Dibujo interno de la ball, centrada en (92, 70) con radio 52
function cuerpo(k) {
  const t = BALLS[k] || BALLS.poke, id = `bc${uid++}`;
  let extra = "";
  let detras = "";
  if (k === "super") extra = `<g clip-path="url(#${id})" fill="#e3343a" stroke="#2a2a2a" stroke-width="4" stroke-linejoin="round"><polygon points="40,54 55,30 71,42 61,60"/><polygon points="144,54 129,30 113,42 123,60"/></g>`;
  if (k === "ultra") extra = `<g clip-path="url(#${id})" stroke="#2a2a2a" stroke-width="4" stroke-linejoin="round"><path d="M56 70 L56 46 Q60 34 68 28 L76 38 Q70 46 70 70Z" fill="#ffcb05"/><path d="M128 70 L128 46 Q124 34 116 28 L108 38 Q114 46 114 70Z" fill="#ffcb05"/></g>`;
  if (k === "master") {
    detras = `<circle cx="50" cy="47" r="14" fill="#e85aa8" stroke="#2a2a2a" stroke-width="6"/><circle cx="134" cy="47" r="14" fill="#e85aa8" stroke="#2a2a2a" stroke-width="6"/>`;
    extra = `<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="M80 52 L84 38 L92 47 L100 38 L104 52" stroke="#2a2a2a" stroke-width="9"/><path d="M80 52 L84 38 L92 47 L100 38 L104 52" stroke="#fff" stroke-width="4"/></g>`;
  }
  const banda = k === "premier" ? "#e3343a" : "#2a2a2a";
  const bajo = k === "master" ? ["#e6dcf3", "#c9b7e2"] : ["#f6f1e4", "#d9d2bf"];
  return `<defs><clipPath id="${id}"><path d="M40 70 A52 52 0 0 1 144 70Z"/></clipPath></defs><g class="ball-g">${detras}
<path d="M40 70 A52 52 0 0 1 144 70Z" fill="${t.top}"/><path d="M40 70 A52 52 0 0 1 76 21 A58 58 0 0 0 54 70Z" fill="${t.sh}"/>${extra}
<ellipse cx="108" cy="34" rx="9" ry="4.5" transform="rotate(30 108 34)" fill="${t.hi}"/>
<path d="M40 70 A52 52 0 0 0 144 70Z" fill="${bajo[0]}"/><path d="M40 70 A52 52 0 0 0 92 122 A48 48 0 0 1 53 70Z" fill="${bajo[1]}"/>
<rect x="40" y="64" width="104" height="12" fill="${banda}"/><circle cx="92" cy="70" r="52" fill="none" stroke="#2a2a2a" stroke-width="8"/>
<circle cx="92" cy="70" r="16" fill="${bajo[0]}" stroke="#2a2a2a" stroke-width="7"/><circle cx="92" cy="70" r="6" fill="none" stroke="#bdb6a3" stroke-width="2.5"/></g>`;
}

// Ball con líneas de velocidad (o sola, recortada a la pelota)
export function ball(k = "poke", { lineas = true, clase = "" } = {}) {
  const vb = lineas ? "0 14 150 112" : "36 14 112 112";
  return `<svg class="ball ${clase}" viewBox="${vb}" aria-hidden="true">${lineas ? LINEAS : ""}${cuerpo(k)}</svg>`;
}

// Ball al azar, con la Master como premio raro
export function ballAlAzar() {
  const total = Object.values(BALLS).reduce((s, b) => s + b.p, 0);
  let r = Math.random() * total;
  for (const [k, b] of Object.entries(BALLS)) { r -= b.p; if (r < 0) return k; }
  return "poke";
}

// Logo del menú, P(ball)KÉFC
export const logoHTML = (k = "poke") => `<div class="logo-pfc" role="img" aria-label="Poké FC">
  <svg class="lineas" viewBox="0 30 40 80" aria-hidden="true">${LINEAS}</svg><span>P</span>${ball(k, { lineas: false, clase: "o" })}<span>KÉFC</span></div>`;

// Pantalla de carga con la ball rodando por el pasto. Se cierra sola o con un clic.
const FRASES = ["Inflando la pelota…", "Marcando la cancha…", "Atando los botines…", "Calentando en la banca…", "Revisando el VAR…", "Cortando el pasto…", "Leyendo la alineación…"];
export function cargando({ ms = 1800, texto = null, k = null } = {}) {
  const el = document.createElement("div");
  el.className = "carga";
  el.innerHTML = `<div class="carga-in"><p>${texto || FRASES[Math.floor(Math.random() * FRASES.length)]}</p>
    <div class="pista"><div class="polvo"></div><div class="polvo p2"></div>
      <div class="rueda"><div class="salto">${ball(k || ballAlAzar())}</div></div><div class="estrellas">✦ ✦ ✦</div>
      <div class="cesped"></div></div></div>`;
  document.body.appendChild(el);
  let listo;
  const fin = new Promise((r) => (listo = r));
  const cerrar = () => { if (!el.isConnected) return; el.classList.add("fuera"); setTimeout(() => el.remove(), 250); listo(); };
  el.onclick = cerrar;
  const t = setTimeout(cerrar, ms);
  return { fin, cerrar: () => { clearTimeout(t); cerrar(); } };
}

// Pantallas de espera, todas con el mismo estilo. La ball se elige una vez por visita para que no cambie al repintar.
let ballEspera = null;
const ballGira = (k) => `<span class="ball-gira">${ball(k || (ballEspera ||= ballAlAzar()), { lineas: false })}</span>`;
// Línea chica para cuando se carga algo dentro de una carta o una lista
export const cargandoHTML = (texto = "Cargando…", { id = "", k = null } = {}) =>
  `<div class="cargando-mini"${id ? ` id="${id}"` : ""}>${ballGira(k)}<span>${texto}</span></div>`;
// Pantalla completa de espera. titulo, texto y sub ya vienen escapados. cuerpo va arriba de la ball (ej. el código de la sala).
export function esperaHTML({ titulo = "", texto = "", sub = "", cuerpo = "", botones = "", clase = "", k = null } = {}) {
  const subs = (Array.isArray(sub) ? sub : [sub]).filter(Boolean).map((x) => (x.startsWith("<") ? x : `<p class="sub">${x}</p>`)).join("");
  return `<div class="centrado espera ${clase}">${titulo ? `<h2>${titulo}</h2>` : ""}<div class="carta espera-c">${cuerpo}
    <div class="espera-ball">${ballGira(k)}<i class="espera-sombra"></i></div>${texto ? `<p class="espera-t">${texto}</p>` : ""}${subs}</div>
    ${botones ? `<div class="fila espera-botones">${botones}</div>` : ""}</div>`;
}

// Ícono de la pestaña, siempre la Poké Ball original
export function favicon() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="36 14 112 112">${cuerpo("poke")}</svg>`;
  let l = document.querySelector("link[rel=icon]");
  if (!l) { l = document.createElement("link"); l.rel = "icon"; document.head.appendChild(l); }
  l.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
