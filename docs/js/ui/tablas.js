// Tablas de torneo y estadísticas de goleadores.
import { esc, img, POR_ID } from "./comun.js?v=202612102020";
import { nomJ } from "./sesion.js?v=202612102020";

export function estadisticasHTML(est, { conEquipo = true } = {}) {
  const L = Object.values(est || {});
  if (!L.length) return "";
  const fila = (s, v) => `<div class="it-est">${img(POR_ID.get(s.id) || { id: s.id, n: s.n })}<span><b>${esc(s.n)}</b>${conEquipo ? `<small>${esc(s.eqn || "")}</small>` : ""}</span><b class="v">${v}</b></div>`;
  const top = (arr, f, v) => arr.filter(f).slice(0, 5).map((s) => fila(s, v(s))).join("") || `<p class="sub">Nadie todavía.</p>`;
  return `<div class="est-liga">
    <div class="carta"><h3>🏅 MVP de los partidos</h3>${top([...L].sort((x, y) => (y.mvp || 0) - (x.mvp || 0) || y.nt / y.pj - x.nt / x.pj), (s) => s.mvp > 0, (s) => `${s.mvp}×`)}</div>
    <div class="carta"><h3>⚽ Goleadores</h3>${top([...L].sort((x, y) => y.g - x.g || y.as - x.as), (s) => s.g > 0, (s) => s.g)}</div>
    <div class="carta"><h3>🅰️ Asistencias</h3>${top([...L].sort((x, y) => y.as - x.as || y.g - x.g), (s) => s.as > 0, (s) => s.as)}</div>
    <div class="carta"><h3>⭐ Mejores notas</h3>${top([...L].sort((x, y) => y.nt / y.pj - x.nt / x.pj), (s) => s.pj >= 2 && !s.por, (s) => (s.nt / s.pj).toFixed(1))}</div>
    <div class="carta"><h3>🧤 Mejores arqueros</h3>${top([...L].sort((x, y) => y.nt / y.pj - x.nt / x.pj), (s) => s.por, (s) => (s.nt / s.pj).toFixed(1))}</div></div>`;
}
const COLS_TABLA = [["pj", "PJ", "Partidos jugados"], ["pg", "PG", "Partidos ganados"], ["pe", "PE", "Empates (se definen a penales)"], ["pp", "PP", "Partidos perdidos"],
  ["png", "PnG", "Penales ganados"], ["pnp", "PnP", "Penales perdidos"], ["gf", "GF", "Goles a favor"], ["gc", "GC", "Goles en contra"]];
export const tablaStats = (jug, llave, orden, { yoUid = null, nombre = (j) => j.eq.nombre, dueno = null } = {}) =>
  `<div class="tabla-scroll"><table class="tabla-vidas tabla-stats"><thead><tr><th class="izq">Equipo</th><th>${llave ? "Estado" : "Vidas"}</th>${COLS_TABLA.map(([k, c, t]) => `<th class="st st-${k}" title="${t}">${c}</th>`).join("")}<th title="Diferencia de goles">DG</th></tr></thead><tbody>${[...jug].sort(orden).map((j) =>
    `<tr class="${yoUid && j.uid === yoUid ? "mio" : ""}"><td class="izq"><b>${esc(nombre(j))}</b>${dueno ? `<small class="tl-dueno"> ${nomJ(dueno(j), j.uid)}</small>` : ""}</td><td>${llave ? (j.vidas > 0 ? "Sigue" : "Eliminado") : j.vidas > 0 ? `<span class="corazones">♥</span> ${j.vidas}` : "Eliminado"}</td>${COLS_TABLA.map(([k]) => `<td class="st st-${k}">${j.s?.[k] || 0}</td>`).join("")}<td><b>${j.dif > 0 ? "+" : ""}${j.dif}</b></td></tr>`).join("")}</tbody></table></div>`;
