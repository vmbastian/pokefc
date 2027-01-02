// Novedades (/news).
import { NOVEDADES } from "../novedades.js?v=202701021348";
import { pantalla } from "../rutas.js?v=202701021348";
import { $, $$, CONFIG, esc, guardarConfig, img, POR_ID } from "../ui/comun.js?v=202701021348";
import { inicio } from "./inicio.js?v=202701021348";

// ---------- Novedades (changelog) ----------
// Secciones según los botones del inicio, con el mismo sprite
const SECCIONES_NOV = [
  ["live", "Torneo LIVE", 94], ["ranked", "Ranked", 150], ["amistoso", "Amistoso", 700], ["dia", "Copa del día", 251],
  ["copas", "Copas", 445], ["coleccion", "Mi colección", 143], ["pokemon", "Pokémon", 25], ["general", "General", 441],
];
// Un texto suelto que parte con el nombre de un modo cae en su sección
const PREFIJOS_NOV = [["Torneo LIVE. ", "live"], ["Copa en vivo. ", "live"], ["Ranked. ", "ranked"], ["Amistoso. ", "amistoso"], ["Duelos. ", "amistoso"],
  ["Rival al azar. ", "amistoso"], ["Copa del día. ", "dia"], ["Copa roguelike. ", "copas"], ["Liga Bebé. ", "copas"], ["Copas. ", "copas"], ["Mi colección. ", "coleccion"]];
export const cambioNov = (c) => {
  if (Array.isArray(c)) return { sec: SECCIONES_NOV.some(([k]) => k === c[0]) ? c[0] : "general", txt: c[1] };
  const p = PREFIJOS_NOV.find(([pre]) => c.startsWith(pre));
  return p ? { sec: p[1], txt: c.slice(p[0].length) } : { sec: "general", txt: c };
};
export const versionesNov = () => NOVEDADES.filter((v) => v.cambios?.length);
export const claveNov = () => { const v = versionesNov()[0]; return v ? v.version || v.fecha || "nuevo" : ""; };
export const nombreVersion = (v) => (v.version ? `Versión ${v.version}` : "Lo más nuevo");
let filtroNov = "todo";
const NOV_INICIAL = 6;   // versiones que se ven al entrar, el resto con "Ver versiones anteriores"
export function novedades() {
  CONFIG.novVista = claveNov(); guardarConfig();
  const fmt = (f) => new Intl.DateTimeFormat(document.documentElement.lang || "es", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${f}T12:00:00Z`));
  const vers = versionesNov().map((v) => ({ ...v, items: v.cambios.map(cambioNov) }));
  const hay = new Set(vers.flatMap((v) => v.items.map((i) => i.sec)));
  const secs = SECCIONES_NOV.filter(([k]) => hay.has(k));
  if (filtroNov !== "todo" && !hay.has(filtroNov)) filtroNov = "todo";
  const filtros = `<div class="nov-filtros">${[["todo", "Todo", null], ...secs].map(([k, n, sp]) =>
    `<button class="pildora${filtroNov === k ? " on" : ""}" data-nov="${k}">${sp ? img(POR_ID.get(sp)) : `<span class="nov-todo">★</span>`} ${n}</button>`).join("")}</div>`;
  let todas = false;
  const lista = () => { const html = vers.map((v) => {
    const solo = filtroNov !== "todo";
    const grupos = secs.filter(([k]) => !solo || filtroNov === k)
      .map(([k, n, sp]) => [n, sp, v.items.filter((i) => i.sec === k)]).filter((g) => g[2].length);
    if (!grupos.length) return "";
    return `<div class="carta nov"><div class="nov-cab"><div><span class="nov-ver">${nombreVersion(v)}</span>${v.titulo ? `<b>${esc(v.titulo)}</b>` : ""}</div>${v.fecha ? `<span>${fmt(v.fecha)}${v.hora ? ` · ${v.hora}` : ""}</span>` : ""}</div>
      ${grupos.map(([n, sp, it]) => `<div class="nov-sec">${solo ? "" : `<h4>${img(POR_ID.get(sp))}${n}</h4>`}
        <ul>${it.map((i) => `<li>${esc(i.txt)}</li>`).join("")}</ul></div>`).join("")}</div>`;
  }).filter(Boolean);
    const quedan = todas ? 0 : html.length - NOV_INICIAL;
    return html.slice(0, quedan > 0 ? NOV_INICIAL : html.length).join("")
      + (quedan > 0 ? `<div class="fila" style="justify-content:center"><button class="btn sec" id="nov-mas">Ver versiones anteriores (${quedan})</button></div>` : "");
  };
  const pintar = () => { $("#nov-lista").innerHTML = lista(); const m = $("#nov-mas"); if (m) m.onclick = () => { todas = true; pintar(); }; };
  pantalla(`<div class="nov-pag"><h2>Novedades</h2><p class="sub">Lo que va cambiando en Poké FC, versión por versión. Si encuentras un error o tienes una idea, cuéntanos en Discord.</p>
    ${filtros}<div class="novedades" id="nov-lista"></div>
    <div class="fila" style="margin-top:14px"><button class="btn sec" id="volver">Volver al inicio</button></div></div>`);
  $$("[data-nov]").forEach((b) => (b.onclick = () => {
    filtroNov = b.dataset.nov;
    $$("[data-nov]").forEach((x) => x.classList.toggle("on", x === b));
    pintar();
  }));
  pintar();
  $("#volver").onclick = inicio; scrollTo(0, 0);
}
