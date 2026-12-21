// Rutas y pantalla. Cada menú tiene su dirección y cada modo se baja recién al entrar.
import * as GUARDADO from "./guardado.js?v=202612211508";
import { inicio } from "./paginas/inicio.js?v=202612211508";
import { novedades } from "./paginas/novedades.js?v=202612211508";
import { juegos, pokemonDia } from "./paginas/pokemon.js?v=202612211508";
import { app, confirmar, detenerTorneo, ESTADO, sePierde } from "./ui/comun.js?v=202612211508";
import { quitarGuia } from "./ui/guia.js?v=202612211508";
import { aplicarTema } from "./ui/tema.js?v=202612211508";

// Los modos y las páginas se bajan recién al entrar a su ruta, así el inicio abre más rápido.
// Llevan la misma versión (?v=) que este archivo, para que nadie quede con uno viejo en caché.
const VERSION = new URL(import.meta.url).search;
export function modulo(archivo) {
  return import(`./${archivo}${VERSION}`).catch((e) => {
    pantalla(`<div class="aviso">No se pudo cargar esta parte del juego. Revisa tu conexión y recarga la página.</div>`);
    throw e;
  });
}
// ---------- Rutas: cada menú tiene su dirección (pokefc.com/daycup, /cup, /baby...) ----------
// La flecha atrás del navegador va retrocediendo menú por menú. Dentro de una partida no cambia la dirección.
// "n" es la profundidad en el historial. El inicio es 0 y cada menú suma 1.
export const HASH_INICIAL = location.hash;   // el link de un reto trae el equipo después del #
const PAGINAS = {
  friendly: { m: "cpu", f: () => modulo("modos/amistoso.js").then((m) => m.amistosoCPU()) },
  duel: { m: "online", f: () => modulo("modos/duelo.js").then((m) => m.duelo()) },
  random: { m: "online", f: () => modulo("modos/duelo.js").then((m) => m.colaAleatoria()) },
  ranked: { f: () => modulo("modos/ranked.js").then((m) => m.ranked()) },
  daycup: { m: "dia", f: (nuevo) => reanudar("dia", nuevo, "modos/copa.js", (m, d) => m.copa(true, d)) },
  cup: { m: "copa", f: (nuevo) => reanudar("copa", nuevo, "modos/copa.js", (m, d) => m.copa(false, d)) },
  baby: { m: "liga", f: (nuevo) => reanudar("liga", nuevo, "modos/liga.js", (m, d) => m.ligaBebe(d)) },
  live: { m: "vivo", f: () => modulo("modos/live.js").then((m) => m.torneoLive()) },
  collection: { f: () => modulo("paginas/coleccion.js").then((m) => m.coleccion()) },
  settings: { f: () => modulo("paginas/ajustes.js").then((m) => m.ajustes()) },
  ranking: { f: () => modulo("modos/copa.js").then((m) => m.rankingDia()) },
  account: { f: () => modulo("paginas/cuenta.js").then((m) => m.miCuenta()) },
  credits: { f: () => modulo("paginas/creditos.js").then((m) => { m.creditos(); scrollTo(0, 0); }) },
  terms: { f: () => modulo("paginas/creditos.js").then((m) => m.legal("terms")) },
  privacy: { f: () => modulo("paginas/creditos.js").then((m) => m.legal("privacy")) },
  news: { f: () => novedades() },
  games: { f: () => juegos() },
  pokemon: { f: () => pokemonDia() },
  stats: { f: () => modulo("paginas/stats.js").then((m) => m.estadisticas()) },
  challenge: { m: "reto", f: () => modulo("modos/amigos.js").then((m) => m.reto()) },
  friends: { m: "vivo", f: () => modulo("modos/amigos.js").then((m) => m.salaAmigos()) },
};
// Copas y Liga Bebé: si hay una partida guardada de ese modo, se retoma
async function reanudar(modo, nuevo, archivo, abrir) {
  const [m, g] = await Promise.all([modulo(archivo), nuevo ? null : GUARDADO.cargar().catch(() => null)]);
  abrir(m, g?.modo === modo ? g.datos : null);
}
export let prof = 0, ignorarPop = false;
// Vuelve al primer paso del historial (el inicio) sin disparar la navegación
export function rebobinar() { if (prof > 0) { ignorarPop = true; history.go(-prof); prof = 0; } }
export function abrirRuta(ruta, nuevo = false) {
  detenerTorneo();
  ESTADO.temaRanked = ruta === "ranked";
  document.querySelectorAll(".modal, .modal-fondo, .overlay, .menu-flot").forEach((x) => x.remove());
  const sala = ruta.match(/^room\/([A-Z0-9]{5})$/);
  if (sala) { ESTADO.enJuego = true; ESTADO.modoActual = "online"; return modulo("modos/duelo.js").then((m) => m.duelo(sala[1])); }
  const torneo = ruta.match(/^live\/([A-Z0-9]{5})$/);
  if (torneo) { ESTADO.enJuego = true; ESTADO.modoActual = "vivo"; return modulo("modos/live.js").then((m) => m.torneoOnline(torneo[1])); }
  const R = PAGINAS[ruta];
  if (!R) { history.replaceState({ r: "", n: prof }, "", "/"); return inicio(); }
  ESTADO.enJuego = !!R.m; ESTADO.modoActual = R.m || null;
  R.f(nuevo);
}
export function ir(ruta, { nuevo = false } = {}) {
  prof++;
  history.pushState({ r: ruta, n: prof }, "", "/" + ruta);
  abrirRuta(ruta, nuevo);
}
// Cambia la dirección sin crear otro paso en el historial (la sala, cuando ya tiene código)
export const fijarRuta = (ruta) => history.replaceState({ r: ruta, n: prof }, "", "/" + ruta);
window.addEventListener("popstate", async (e) => {
  if (ignorarPop) { ignorarPop = false; return; }
  const n = e.state?.n ?? 0, r = e.state?.r ?? "";
  if (sePierde() && !(await confirmar("¿Salir de aquí? Se pierde la partida en curso."))) {
    ignorarPop = true; history.go(prof - n); return;   // se queda donde estaba
  }
  prof = n;
  if (r) abrirRuta(r); else inicio();
});
// Ranked tiene su propia cara. Oscuro con dorado en todas sus pantallas, aunque el resto del sitio esté en claro.
export function pantalla(html) {
  quitarGuia();
  document.getElementById("buzon")?.remove();   // el buzón de ideas (ui/ideas.js) es solo para el final del partido
  document.body.classList.toggle("rk-tema", ESTADO.temaRanked);
  if (document.documentElement.classList.contains("rk-forzado") !== ESTADO.temaRanked) aplicarTema();
  app.style.removeProperty("--a"); app.style.removeProperty("--b"); app.innerHTML = html; app.classList.remove("partido-ancho"); app.classList.toggle("ancho", html.includes('class="estadio"')); document.body.classList.toggle("en-inicio", html.includes('class="estadio"')); window.scrollTo({ top: 0 }); }
