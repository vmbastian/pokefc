// Guía de la primera partida (burbujas con flecha).
import { iconoModo } from "../paginas/inicio.js?v=202612101745";
import { ir, pantalla } from "../rutas.js?v=202612101745";
import { $, CONFIG, ESTADO, guardarConfig } from "./comun.js?v=202612101745";

// ---------- Guía de la primera partida ----------
// guia() pone una burbuja con flecha junto a un elemento y lo marca con un brillo. Se quita sola al cambiar de pantalla.
let quitarGuiaFn = null;
export function quitarGuia() { quitarGuiaFn?.(); quitarGuiaFn = null; }
export function guia(sel, texto, { clave = sel, boton = "", alBoton = null, siempre = false } = {}) {
  if (!ESTADO.guia || (!siempre && ESTADO.guia.vistos.has(clave))) return;
  const el = typeof sel === "string" ? document.querySelector(sel) : sel;
  if (!el) return;
  quitarGuia();
  ESTADO.guia.vistos.add(clave);
  const b = document.createElement("div");
  b.className = "guia-burbuja";
  b.setAttribute("role", "status");
  b.innerHTML = `<i class="guia-flecha" aria-hidden="true"></i><p>${texto}</p>${boton ? `<button class="btn acento">${boton}</button>` : ""}`;
  document.body.appendChild(b);
  el.classList.add("guia-foco");
  const ubicar = () => {
    if (!el.isConnected) return quitarGuia();
    const r = el.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight;
    const abajo = r.bottom + h + 22 < innerHeight || r.top - h - 22 < 0;
    const cx = Math.min(innerWidth - w / 2 - 10, Math.max(w / 2 + 10, r.left + r.width / 2));
    b.style.left = `${cx - w / 2 + scrollX}px`;
    b.style.top = `${(abajo ? r.bottom + 16 : r.top - h - 16) + scrollY}px`;
    b.classList.toggle("arriba", !abajo);
    b.style.setProperty("--fx", `${Math.min(w - 22, Math.max(22, r.left + r.width / 2 - (cx - w / 2)))}px`);
  };
  ubicar();
  requestAnimationFrame(ubicar);
  const r0 = el.getBoundingClientRect();
  if (r0.top < 60 || r0.bottom > innerHeight - 20) el.scrollIntoView({ block: "center", behavior: "smooth" });
  addEventListener("resize", ubicar); addEventListener("scroll", ubicar, true);
  quitarGuiaFn = () => { b.remove(); el.classList.remove("guia-foco"); removeEventListener("resize", ubicar); removeEventListener("scroll", ubicar, true); };
  if (boton) b.querySelector("button").onclick = () => { quitarGuia(); alBoton?.(); };
}
// Bienvenida de la primera visita. Ofrece el amistoso guiado y, al terminar, la Copa del día.
export function bienvenida() {
  CONFIG.guia = 1; guardarConfig();
  const fondo = document.createElement("div");
  fondo.className = "modal-fondo";
  fondo.innerHTML = `<div class="caja-confirmar bienvenida" role="dialog" aria-modal="true" aria-labelledby="bv-t">
      <div class="bv-iconos">${iconoModo("amistoso")}${iconoModo("dia")}</div>
      <h2 id="bv-t">¡Bienvenido a Poké FC!</h2>
      <p>Arma un equipo de Pokémon y juega tu primer partido. Te mostramos cómo, paso a paso.</p>
      <div class="fila"><button class="btn sec" data-r="0">Ver todos los modos</button><button class="btn acento" data-r="1">Jugar mi primer partido</button></div></div>`;
  document.body.appendChild(fondo);
  fondo.querySelector('[data-r="1"]').focus();
  fondo.querySelectorAll("[data-r]").forEach((b) => (b.onclick = () => {
    fondo.remove();
    if (b.dataset.r === "1") { ESTADO.guia = { vistos: new Set() }; ir("friendly", { nuevo: true }); }
  }));
}
// Fin del amistoso guiado: lleva a la Copa del día
export function finGuia() {
  ESTADO.guia = null;
  return new Promise((res) => {
    pantalla(`<div class="centrado fin-guia">${iconoModo("dia")}<h2>¡Jugaste tu primer partido!</h2>
      <p class="sub">Ahora viene la Copa del día. Es la misma copa para todos, se juega una vez al día y quedas en el ranking.</p>
      <div class="fila"><button class="btn sec" id="g-ini">Ver todos los modos</button><button class="btn acento" id="g-dia">Jugar la Copa del día</button></div></div>`);
    $("#g-dia").onclick = () => res("dia");
    $("#g-ini").onclick = () => res("inicio");
  });
}
