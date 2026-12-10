// Llave del Torneo LIVE dibujada y su sorteo animado.
import { trofeoSVG } from "../trofeos.js?v=202612102029";
import { pantalla } from "../rutas.js?v=202612102029";
import { ETAPAS_LLAVE, nuevaLlave } from "../torneo.js?v=202612102029";
import { $, $$, esc } from "./comun.js?v=202612102029";

export const marcadorRes = (res) => `${res.goles[0]} - ${res.goles[1]}${res.penales ? ` <small>(pen. ${res.penales[0]}-${res.penales[1]})</small>` : ""}${res.global ? ` <small>· global ${res.global[0]}-${res.global[1]}</small>` : ""}`;
// Texto bajo el partido para quien jugó (o para los dos en un mismo dispositivo)
export const avisoLlave = (res, pierde, nom) => (!res.global && !pierde ? "Partido de ida. Todo se define en la vuelta." : `${res.global ? `Global ${res.global[0]}-${res.global[1]}. ` : ""}${nom} queda eliminado.`);
const COLOR_LLAVE = ["#6d5bd0", "#e0623a", "#2c6fd6", "#d64545", "#2f9e4f", "#f2b705", "#e05fa8", "#16a3b8"];
// La llave dibujada, como un cuadro de Mundial. Mitad a cada lado y la copa al medio.
// info(x) da { nombre, dueno, color, mio }. anim = etapa recién definida, para pintar el camino del ganador.
export function llaveVivoHTML(ll, info, { trofeo = "esfera", anim = -1, oculto = false } = {}) {
  const N = ll.orden.length, L = Math.log2(N), half = N / 2;
  const cw = N === 8 ? 15 : 20, bw = cw - 3.2, H = N === 8 ? 450 : 300, bh = 56;
  // Cada equipo con su color. Si dos eligieron el mismo, el segundo toma uno libre.
  const col = new Map(), usados = new Set();
  ll.orden.forEach((x, i) => {
    let c = info(x).color;
    if (!c || usados.has(c)) c = COLOR_LLAVE.find((k) => !usados.has(k)) || COLOR_LLAVE[i % COLOR_LLAVE.length];
    usados.add(c); col.set(x, c);
  });
  const slot = (k, i) => (k === 0 ? ll.orden[i] : ll.etapas[k - 1]?.[i]?.gan || null);
  const pos = (k, i) => {
    const n = N >> k, izq = i < n / 2, j = izq ? i : i - n / 2;
    return { izq, x: izq ? k * cw : 100 - k * cw - bw, y: ((j + 0.5) * 2 ** k / half) * H };
  };
  let cajas = "", lineas = "";
  for (let k = 0; k < L; k++) for (let i = 0; i < N >> k; i++) {
    const t = slot(k, i), p = pos(k, i), s = ll.etapas[k]?.[i >> 1], lado = i & 1;
    const nuevo = anim >= 0 && k === anim + 1;
    // Línea hacia la siguiente casilla (o hacia la copa desde la final)
    const ini = p.izq ? p.x + bw : p.x, med = p.izq ? ini + (cw - bw) / 2 : ini - (cw - bw) / 2;
    const yP = k < L - 1 ? pos(k + 1, i >> 1).y : H / 2, fin = k < L - 1 ? (p.izq ? (k + 1) * cw : 100 - (k + 1) * cw) : (p.izq ? L * cw + 1.5 : 100 - L * cw - 1.5);
    const paso = t && s?.gan === t;
    const d = k < L - 1 ? `M${ini * 10} ${p.y}H${med * 10}V${yP}H${fin * 10}` : `M${ini * 10} ${p.y}H${fin * 10}`;
    lineas += `<path d="${d}" class="lv-base"/>${paso ? `<path d="${d}" pathLength="1" class="lv-paso ${k === anim ? "lv-anim" : ""}" style="stroke:${col.get(t)}"/>` : ""}`;
    if (!t) { cajas += `<div class="lv-caja vacia" style="left:${p.x}%;top:${(p.y - bh / 2) / H * 100}%;width:${bw}%;height:${bh / H * 100}%"></div>`; continue; }
    const f = info(t), g = s?.jugados ? s.g[lado] : null;
    const est = s?.gan ? (s.gan === t ? "gano" : "fuera") : "";
    cajas += `<div class="lv-caja ${est} ${f.mio ? "mio" : ""} ${nuevo ? "lv-anim" : ""} ${oculto && k === 0 ? "lv-oculta" : ""} ${p.izq ? "" : "der"}" data-lv="${k === 0 ? i : ""}"
      style="left:${p.x}%;top:${(p.y - bh / 2) / H * 100}%;width:${bw}%;height:${bh / H * 100}%;--c:${col.get(t)}">
      <span class="lv-txt"><b>${esc(f.nombre)}</b>${f.dueno ? `<small>${esc(f.dueno)}</small>` : ""}</span>${g !== null ? `<span class="lv-g ${s.gan ? "" : "parcial"}" title="${s.dos && !s.gan ? "Ida" : "Global"}">${g}${s.pen ? `<small>(${s.pen[lado]})</small>` : ""}</span>` : ""}</div>`;
  }
  const fin = ll.etapas[L - 1]?.[0], camp = fin?.gan;
  const centro = `<div class="lv-centro ${camp ? "listo" : ""} ${camp && anim === L - 1 ? "lv-anim" : ""}" style="left:${L * cw}%;width:${100 - 2 * L * cw}%;${camp ? `--c:${col.get(camp)}` : ""}">
    <span class="lv-etq">Final</span>${trofeoSVG(trofeo, { alto: N === 8 ? 96 : 78 })}
    ${camp ? `<span class="lv-campeon"><b>${esc(info(camp).nombre)}</b><small>Campeón</small></span>` : ""}</div>`;
  const etapas = Array.from({ length: L }, (_, k) => ETAPAS_LLAVE[N >> k]);
  const cab = `<div class="lv-cab">${[...etapas, "", ...[...etapas].reverse()].map((e, i) => `<span style="left:${i < L ? i * cw : i === L ? L * cw : 100 - (2 * L - i) * cw - bw}%;width:${i === L ? 100 - 2 * L * cw : bw}%">${e ? esc(e.replace(" de final", "")) : ""}</span>`).join("")}</div>`;
  return `<div class="lv-marco"><div class="lv lv-${N}" style="aspect-ratio:1000/${H}">${cab}
    <svg class="lv-svg" viewBox="0 0 1000 ${H}" aria-hidden="true">${lineas}</svg>${cajas}${centro}</div></div>`;
}
// Sorteo animado. Los equipos van cayendo uno a uno en su casilla.
export function sorteoLlave(ll, info, { trofeo, titulo = "Sorteo de la llave", plazo = null } = {}) {
  return new Promise((ok) => {
    pantalla(`<div class="centrado lv-pant"><h2>${titulo}</h2><p class="sub">Cuartos y semis a ida y vuelta. La final, a un partido.</p>
      ${llaveVivoHTML(nuevaLlave(ll.orden), info, { trofeo, oculto: true })}
      <div class="fila" style="margin-top:12px"><button class="btn sec" id="lv-saltar">Saltar</button></div></div>`);
    const fin = plazo ? plazo() : () => {};
    const nombres = ll.orden.map((x) => info(x).nombre);
    let i = 0, corto = false, tic = null;
    const listo = () => {
      clearInterval(tic);
      $$("[data-lv]").forEach((el) => { if (el.dataset.lv !== "") { el.querySelector("b").textContent = nombres[+el.dataset.lv]; el.classList.remove("lv-oculta", "rueda"); } });
      $(".lv-pant .fila").innerHTML = `<button class="btn acento" id="ok">Ver la llave</button>`;
      $("#ok").onclick = () => { fin(); ok(); };
    };
    const caer = () => {
      if (!$(".lv-pant")) return clearInterval(tic);
      if (corto || i >= ll.orden.length) return listo();
      const el = $(`[data-lv="${i}"]`), b = el.querySelector("b"), real = b.textContent;
      el.classList.remove("lv-oculta"); el.classList.add("rueda");
      let n = 0;
      clearInterval(tic);
      tic = setInterval(() => {
        if (++n < 9) { b.textContent = nombres[Math.floor(Math.random() * nombres.length)]; return; }
        clearInterval(tic); b.textContent = real; el.classList.remove("rueda"); el.classList.add("cae");
        i++; setTimeout(caer, 260);
      }, 70);
    };
    $("#lv-saltar").onclick = () => { corto = true; listo(); };
    setTimeout(caer, 500);
  });
}
