// Compartir, resultado de la Copa del día y links de reto.
import { trofeoSVG } from "../trofeos.js?v=202612100322";
import { FORMACIONES, volverShiny } from "../base.js?v=202612100322";
import * as COL from "../coleccion.js?v=202612100322";
import { aBanca, colocar, nuevoEquipo, ratingEn } from "../draft.js?v=202612100322";
import * as NUBE from "../nube.js?v=202612100322";
import { compartir } from "../compartir.js?v=202612100322";
import { urlEntrenador } from "../equipos.js?v=202612100322";
import { HASH_INICIAL, prof } from "../rutas.js?v=202612100322";
import { colorValido, CONFIG, fechaCopaDia, nombreAvatar, POR_ID, RONDAS } from "./comun.js?v=202612100322";

// Alineación en texto corto para el ranking: "formación|id,id,...|banca" (los shiny van en negativo)
export const alineacionCorta = (eq) => `${eq.formacion}|${eq.casillas.map((c) => (c.jug ? (c.jug.p.shiny ? -c.jug.p.id : c.jug.p.id) : 0)).join(",")}|${eq.banca.map((b) => b.p.id).join(",")}`;
export function equipoDesdeCorta(txt, nombre) {
  try {
    const [form, tit, ban] = txt.split("|");
    if (!FORMACIONES[form]) return null;
    const eq = nuevoEquipo(nombre, form);
    tit.split(",").map(Number).forEach((id, i) => {
      const base = POR_ID.get(Math.abs(id));
      if (base && eq.casillas[i]) colocar(eq, i, id < 0 ? volverShiny(base) : base);
    });
    (ban || "").split(",").map(Number).forEach((id) => { const p = POR_ID.get(id); if (p) aBanca(eq, p); });
    return eq;
  } catch (e) { return null; }
}

// Compartir en X. Abre la ventana de publicar con el texto listo, la persona decide si lo publica.
// Botón de compartir. Guarda el equipo y el resumen, y al tocarlo arma la imagen.
const PARA_COMPARTIR = new Map();
export const enlaceX = (texto, eq = null, titulo = "", lineas = []) => {
  const id = `c${PARA_COMPARTIR.size}`;
  PARA_COMPARTIR.set(id, { eq: eq && JSON.parse(JSON.stringify(eq)), texto, titulo, lineas });
  return `<button class="btn acento compartir" data-compartir="${id}">📸 Compartir</button>`;
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-compartir]");
  if (!b) return;
  const d = PARA_COMPARTIR.get(b.dataset.compartir);
  if (d.eq) compartir(d.eq, { ...d, rating: (j, c) => ratingEn(j.p, c, j.perfil),
    trofeo: /campe/i.test(`${d.titulo} ${d.texto}`) && d.eq.trofeo ? trofeoSVG(d.eq.trofeo, { alto: 190 }).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="128" ') : "" });
  else window.open(`https://x.com/intent/post?text=${encodeURIComponent(d.texto)}&url=${encodeURIComponent("https://pokefc.com")}`, "_blank", "noopener");
});

// ---------- Social ----------
// Copiar o compartir un texto. En el celular abre el menú de compartir, en el PC lo copia.
export async function compartirTexto(texto, boton, listo = "¡Copiado!") {
  const movil = matchMedia("(pointer:coarse)").matches;
  try {
    if (movil && navigator.share) { await navigator.share({ text: texto }); return; }
    await navigator.clipboard.writeText(texto);
  } catch (e) { if (e?.name === "AbortError") return; }
  if (boton) { const antes = boton.innerHTML; boton.textContent = listo; setTimeout(() => { if (boton.isConnected) boton.innerHTML = antes; }, 2200); }
}
// Racha de la Copa del día
export const rachaDia = () => COL.racha(COL.cargar(), fechaCopaDia());
// Resultado de la Copa del día para pegar en un grupo. Un cuadrito por partido de la llave.
function textoCopaDia(fecha, h) {
  const r = h.r || "", { n } = rachaDia();
  const cuadros = r ? RONDAS.map((_, i) => ({ G: "🟩", P: "🟨", L: "🟥" })[r[i]] || "⬛").join("") : "";
  const hasta = h.ronda > RONDAS.length ? "🏆 Campeón" : h.ronda ? `Hasta ${RONDAS[h.ronda - 1][0].toLowerCase()}` : "";
  return [`Poké FC ⚽ Copa del día ${fecha}`, [hasta, `${h.puntaje} pts`].filter(Boolean).join(" · "), cuadros, n > 1 ? `🔥 ${n} días seguidos` : "", "pokefc.com/daycup"]
    .filter(Boolean).join("\n");
}
// Los demás siempre se ven con su entrenador. Resultados antiguos con foto de Google o Discord salen con el entrenador por defecto.
export const soloEntrenador = (u) => (!u || String(u).includes("/sprites/trainers/") ? u : urlEntrenador("red"));
// Hasta dónde llegó en la llave (ronda 6 = ganó la final)
export const ETAPA_COPA = ["", "Primera ronda", "Octavos de final", "Cuartos de final", "Semifinalista", "Finalista", "🏆 Campeón"];
export const botonResultadoDia = (fecha) => `<button class="btn acento" data-res-dia="${fecha}">📋 Copiar resultado</button>`;
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-res-dia]");
  if (!b) return;
  const h = COL.cargar().copasDia?.[b.dataset.resDia];
  if (h) compartirTexto(textoCopaDia(b.dataset.resDia, h), b);
});

// Reto. Un link con tu equipo para que un amigo juegue contra él cuando quiera, sin estar los dos conectados.
const aB64 = (t) => btoa(unescape(encodeURIComponent(t))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const deB64 = (t) => decodeURIComponent(escape(atob(t.replace(/-/g, "+").replace(/_/g, "/"))));
function linkReto(eq) {
  const d = { n: eq.nombre, j: (NUBE.usuario()?.displayName || CONFIG.nombreInvitado || "").slice(0, 20), a: alineacionCorta(eq),
    e: eq.entrenador || CONFIG.entrenador || "red", c: eq.color || "", k: eq.capitan ?? -1, s: Math.random().toString(36).slice(2, 8) };
  return `${location.origin}/challenge#r=${aB64(JSON.stringify(d))}`;
}
const PARA_RETO = new Map();
export const botonReto = (eq, texto = "⚔️ Retar a un amigo") => {
  const id = `r${PARA_RETO.size}`;
  PARA_RETO.set(id, JSON.parse(JSON.stringify(eq)));
  return `<button class="btn sec" data-reto="${id}">${texto}</button>`;
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-reto]");
  if (!b) return;
  const eq = PARA_RETO.get(b.dataset.reto);
  if (eq) compartirTexto(`⚔️ Te reto en Poké FC. Arma tu once y juega contra ${eq.nombre}.\n${linkReto(eq)}`, b, "¡Link copiado!");
});
export function leerReto() {
  try {
    const h = (`${location.hash}&${HASH_INICIAL}`.match(/[#&]r=([^&]+)/) || [])[1] || "";
    history.replaceState({ r: "challenge", n: prof }, "", `/challenge#r=${h}`);   // al recargar sigue el mismo reto
    const d = JSON.parse(deB64(h));
    const eq = equipoDesdeCorta(d.a, String(d.n || "Rival").slice(0, 30));
    if (!eq || eq.casillas.some((c) => !c.jug)) return null;
    eq.entrenador = String(d.e || "red"); eq.dt = nombreAvatar(eq.entrenador);
    if (colorValido(d.c)) eq.color = d.c;
    if (eq.casillas[d.k]?.jug && eq.casillas[d.k].rol !== "POR") eq.capitan = d.k;
    return { eq, jugador: String(d.j || "").slice(0, 20), semilla: `reto-${d.s}-${d.a}` };
  } catch (e) { return null; }
}
