// Estadísticas de balance (/stats).
import { cargandoHTML } from "../balls.js?v=202612221745";
import * as EST from "../estadisticas.js?v=202612221745";
import * as NUBE from "../nube.js?v=202612221745";
import { pantalla } from "../rutas.js?v=202612221745";
import { $, $$, esc, img, POR_ID } from "../ui/comun.js?v=202612221745";
import { inicio } from "./inicio.js?v=202612221745";
import { MEGA_DE } from "../megas.js?v=202612221745";

// ---------- Estadísticas de balance (/stats) ----------
// Lo que suben los navegadores (js/estadisticas.js). Picks, goles y arqueros por Pokémon, en el rango de días que elijas.
// Las tasas solo se calculan con muestra suficiente. Si no, salen con guion y quedan al final al ordenar.
const EST_INICIO = "2026-12-06";
// Hasta el 2026-12-17 la Mega elegida en Copas se contaba como pick sin contarse como oferta (Mewtwo salía con 2430%).
// En esos días se ignoran ofertas y picks de los Pokémon con Mega. Lo demás (goles, arqueros) sí sirve.
const EST_MEGA_LIMPIO = "2026-12-18";
const sinMegasViejas = (docs) => docs.map((d) => {
  if ((d.id || "") >= EST_MEGA_LIMPIO) return d;
  const quitar = (m) => Object.fromEntries(Object.entries(m || {}).filter(([id]) => !MEGA_DE.has(+id)));
  return { ...d, o: quitar(d.o), e: quitar(d.e) };
});
const EST_TOTALES = ["o", "e", "p", "g", "q", "a", "r"];
const EST_VISTAS = {
  draft: { n: "Draft", orden: "pe", min: ["o", 10], cols: [["o", "Ofrecido"], ["e", "Elegido"], ["pe", "% elegido", "Veces elegido sobre veces ofrecido en el draft"]] },
  goles: { n: "Goles", orden: "g", min: ["p", 5], cols: [["p", "Partidos"], ["g", "Goles"], ["gp", "Goles/PJ", "Goles por partido jugado"]] },
  arco: { n: "Arqueros", orden: "pa", min: ["q", 3], cols: [["q", "Partidos"], ["a", "Atajadas"], ["r", "Recibidos"], ["pa", "% atajadas", "Atajadas sobre remates al arco (atajadas más goles recibidos)"], ["rp", "Recibidos/PJ", "Goles recibidos por partido en el arco"]] },
};
let estVista = "draft", estRango = 7, estOrden = null, estAsc = false;
export async function estadisticas() {
  const dia = (d) => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
  pantalla(`<div class="est-pag"><h2>Estadísticas de balance</h2>
    <p class="sub">Picks, goles y arqueros de los partidos jugados. Toca una columna para ordenar, y otra vez para verla al revés.</p>
    <div class="est-ctrl"><div class="seg" id="est-rango">${[[1, "Hoy"], [7, "7 días"], [30, "30 días"], [0, "Todo"]].map(([d, n]) =>
      `<button data-r="${d}" class="${d === estRango ? "on" : ""}">${n}</button>`).join("")}</div>
      <div class="seg" id="est-vista">${Object.entries(EST_VISTAS).map(([k, v]) => `<button data-v="${k}" class="${k === estVista ? "on" : ""}">${v.n}</button>`).join("")}</div>
      <input id="est-buscar" class="est-buscar" placeholder="Buscar Pokémon" autocomplete="off"></div>
    <div class="carta est-carta"><div class="sub est-resumen" id="est-resumen">${cargandoHTML()}</div><div class="est-tabla" id="est-tabla"></div></div>
    <div class="fila" style="margin-top:14px"><button class="btn sec" id="volver">Volver al inicio</button></div></div>`);
  $("#volver").onclick = inicio;
  if (!NUBE.nubeActiva()) { $("#est-resumen").textContent = "Las estadísticas necesitan la nube."; return; }
  let tot = null;
  const valor = (f, k) => ({ pe: f.o ? f.e / f.o : 0, gp: f.p ? f.g / f.p : 0, pa: f.a + f.r ? f.a / (f.a + f.r) : 0, rp: f.q ? f.r / f.q : 0 })[k] ?? f[k];
  const fmt = (k, x) => (k === "pe" || k === "pa" ? `${Math.round(x * 100)}%` : k === "gp" || k === "rp" ? x.toFixed(2) : x);
  const tabla = () => {
    if (!tot) return;
    const v = EST_VISTAS[estVista], orden = estOrden && v.cols.some(([k]) => k === estOrden) ? estOrden : v.orden;
    const [kMin, nMin] = v.min, q = $("#est-buscar").value.trim().toLowerCase();
    const filas = [...tot.filas].map(([id, f]) => [POR_ID.get(id), f]).filter(([p, f]) => p && f[kMin] > 0 && (!q || p.n.toLowerCase().includes(q)));
    const esTasa = !EST_TOTALES.includes(orden);
    filas.sort(([, x], [, y]) => {
      const fx = esTasa && x[kMin] < nMin, fy = esTasa && y[kMin] < nMin;
      if (fx !== fy) return fx ? 1 : -1;
      const d = valor(x, orden) - valor(y, orden);
      return (estAsc ? d : -d) || y[kMin] - x[kMin];
    });
    $("#est-tabla").innerHTML = filas.length ? `<table class="est"><thead><tr><th>#</th><th class="izq">Pokémon</th>${v.cols.map(([k, n, ayuda]) =>
      `<th data-o="${k}" class="${k === orden ? "on" : ""}" ${ayuda ? `title="${ayuda}"` : ""}>${n}${k === orden ? (estAsc ? " ▲" : " ▼") : ""}</th>`).join("")}</tr></thead><tbody>${filas.map(([p, f], i) => {
      const poca = f[kMin] < nMin;
      return `<tr><td>${i + 1}</td><td class="izq"><span class="est-pk">${img(p)}<span>${esc(p.n)}</span></span></td>${v.cols.map(([k]) =>
        `<td class="${k === orden ? "on" : ""}">${!EST_TOTALES.includes(k) && poca ? "—" : fmt(k, valor(f, k))}</td>`).join("")}</tr>`;
    }).join("")}</tbody></table>` : `<p class="sub">Todavía no hay datos${q ? " con ese nombre" : ""}.</p>`;
    $$("[data-o]").forEach((th) => (th.onclick = () => {
      if (th.dataset.o === orden) estAsc = !estAsc; else { estOrden = th.dataset.o; estAsc = false; }
      tabla();
    }));
  };
  const cargar = async () => {
    tot = null; $("#est-resumen").innerHTML = cargandoHTML(); $("#est-tabla").innerHTML = "";
    const hasta = dia(0), desde = estRango ? dia(estRango - 1) : EST_INICIO;
    for (let i = 0; i < 40 && !NUBE.nubeLista(); i++) await new Promise((ok) => setTimeout(ok, 200));   // al entrar directo a /stats
    try {
      tot = EST.juntar(sinMegasViejas(await NUBE.bajarEstadisticas(desde, hasta)));
      $("#est-resumen").textContent = `${tot.n} ${tot.n === 1 ? "partido" : "partidos"} · ${desde === hasta ? hasta : `${desde} a ${hasta}`}. Las tasas piden un mínimo de ${EST_VISTAS.draft.min[1]} ofertas, ${EST_VISTAS.goles.min[1]} partidos o ${EST_VISTAS.arco.min[1]} en el arco.`;
      tabla();
    } catch (e) { $("#est-resumen").textContent = "No se pudieron cargar las estadísticas."; }
  };
  $$("#est-rango [data-r]").forEach((b) => (b.onclick = () => { estRango = +b.dataset.r; $$("#est-rango button").forEach((x) => x.classList.toggle("on", x === b)); cargar(); }));
  $$("#est-vista [data-v]").forEach((b) => (b.onclick = () => { estVista = b.dataset.v; estOrden = null; estAsc = false; $$("#est-vista button").forEach((x) => x.classList.toggle("on", x === b)); tabla(); }));
  $("#est-buscar").oninput = tabla;
  cargar();
}
