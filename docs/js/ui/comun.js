// Lo que usa todo el juego. Configuración, datos de Pokémon, estado de la partida, sprites y utilidades.
import { VARIANTES } from "../base.js?v=202612201508";
import * as COL from "../coleccion.js?v=202612201508";
import { autoDraft } from "../draft.js?v=202612201508";
import { artistaDe, ENTRENADORES, infoClub, urlEntrenador } from "../equipos.js?v=202612201508";

export const app = document.getElementById("app");

// Arma un equipo de la CPU para un club de ciudad
// Los clubes con líder de gimnasio eligen mejor (más calidad) y prefieren Pokémon de su tipo.
export function equipoClub(club, rng, usados, calidad = 1, opts = {}) {
  const info = infoClub(club.c);
  const emblemas = (info.e || []).map((id) => POR_ID.get(opts.soloBebes ? baseDe(id) : id)).filter(Boolean);
  const cal = info.l ? Math.max(2, calidad + 1) : calidad;
  const eq = autoDraft(POOL, club.n, rng.choice(VARIANTES[rng.choice(Object.keys(VARIANTES))]), rng, usados, cal,
    { ...opts, emblemas, tipoPref: info.l ? info.l.t : null });
  eq.ciudad = club.c; eq.region = club.r;
  if (info.l) { eq.entrenador = info.l.s; eq.dt = info.l.n; eq.lider = info.l; }
  return eq;
}
// Primera etapa evolutiva de un Pokémon (para la Liga Bebé)
let PREVIA = new Map();
function baseDe(id) { let x = id; while (PREVIA.has(x)) x = PREVIA.get(x); return x; }
// Tu entrenador
export function miEntrenador(eq) {
  const s = CONFIG.entrenador || "red";
  eq.entrenador = s; eq.dt = nombreAvatar(s);
  if (CONFIG.colorEq) eq.color = CONFIG.colorEq;
  return eq;
}
// Colores de equipo. El primero y el segundo son los de siempre (local y visita).
export const COLORES_EQ = [["#6d5bd0", "Morado"], ["#e0623a", "Naranjo"], ["#2c6fd6", "Azul"], ["#d64545", "Rojo"], ["#2f9e4f", "Verde"],
  ["#f2b705", "Amarillo"], ["#e05fa8", "Rosado"], ["#16a3b8", "Celeste"], ["#8a5a2b", "Café"], ["#2b2b2b", "Negro"], ["#f4f4f4", "Blanco"]];
export const colorValido = (c) => (COLORES_EQ.some(([x]) => x === c) ? c : null);
// Si los dos equipos eligieron el mismo color, la visita usa otro
export function coloresPartido(A, B) {
  const a = colorValido(A?.color) || COLORES_EQ[0][0];
  let b = colorValido(B?.color) || COLORES_EQ[1][0];
  if (b === a) b = [COLORES_EQ[1][0], COLORES_EQ[0][0], COLORES_EQ[2][0]].find((c) => c !== a);
  app.style.setProperty("--a", a); app.style.setProperty("--b", b);
}
const SILUETA = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'><circle cx='40' cy='24' r='14' fill='%23889'/><path d='M14 76c2-22 14-32 26-32s24 10 26 32z' fill='%23889'/></svg>`).replace(/%2523/g, "%23").replace(/'/g, "%27");
export const imgEntrenador = (s, extra = "") => { const a = artistaDe(s); return `<img src="${urlEntrenador(s)}" alt="" ${a ? `data-by="${esc(a)}"` : ""} ${extra} onerror="this.onerror=null;this.src='${SILUETA}'">`; };
// Al pasar el mouse sobre un sprite hecho por un artista aparece "by Artista" al instante
{
  let tip = null;
  document.addEventListener("mouseover", (e) => {
    const img = e.target.closest && e.target.closest("img[data-by]");
    if (!img) { if (tip) { tip.remove(); tip = null; } return; }
    if (!tip) { tip = document.createElement("div"); tip.className = "tip-by"; document.body.appendChild(tip); }
    tip.textContent = `by ${img.dataset.by}`;
    const r = img.getBoundingClientRect();
    tip.style.left = `${Math.max(4, r.left + r.width / 2 - tip.offsetWidth / 2)}px`;
    tip.style.top = `${r.top - tip.offsetHeight - 6 < 0 ? r.bottom + 6 : r.top - tip.offsetHeight - 6}px`;
  });
  document.addEventListener("scroll", () => { if (tip) { tip.remove(); tip = null; } }, true);
}
export let POOL = [], POR_ID = new Map(), ESTILOS = [];
// Estado de la partida que se lee y se cambia desde varios módulos
export const ESTADO = {
  enJuego: false,      // para avisar antes de abandonar una partida
  modoActual: null,    // las copas y la Liga Bebé se guardan solas, así que no hace falta avisar
  temaRanked: false,   // Ranked tiene su propia cara (oscuro con dorado)
  torneoVigente: null, // un solo Torneo LIVE a la vez
  rutaInicial: "",
  guia: null,          // no es null solo durante el amistoso guiado. "vistos" evita repetir un consejo.
};
// Datos de los Pokémon, al arrancar
export function cargarDatos(datos) {
  ESTILOS = datos.estilos;
  POR_ID = new Map(datos.pokemon.map((p) => [p.id, p]));
  POOL = datos.pokemon.filter((p) => !p.base); COL.fijarTotalDex(POOL.length);   // las formas (Rotom Calor...) no salen solas: se eligen desde su Pokémon base
  const destinos = new Set(POOL.flatMap((p) => p.evo || []));
  PREVIA = new Map(POOL.flatMap((p) => (p.evo || []).map((h) => [h, p.id])));
  for (const p of POOL) p.bebe = !!p.evo && !destinos.has(p.id);   // primera etapa evolutiva
}
export const BUSQUEDA = location.search;   // la dirección se limpia al arrancar, así que se guarda antes
export const sePierde = () => ESTADO.enJuego && !["copa", "dia", "liga"].includes(ESTADO.modoActual);

// ---------- Configuración ----------
// Idioma por defecto según el navegador: España → es-ES, resto de Latinoamérica → es-MX, portugués → pt-BR, lo demás → en-US
function idiomaNavegador() {
  for (const l of navigator.languages?.length ? navigator.languages : [navigator.language || ""]) {
    const [a, b] = l.toLowerCase().split("-");
    if (a === "es") return !b || b === "es" ? "es-ES" : "es-MX";
    if (a === "en") return "en-US";
    if (a === "pt") return "pt-BR";
  }
  return "en-US";
}
// Primera visita: sin configuración ni colección guardadas. Se calcula antes de que algo guarde la configuración.
export const PRIMERA_VEZ = (() => { try { return !localStorage.getItem("p11_config") && !localStorage.getItem("p11_coleccion"); } catch (e) { return false; } })();
export const CONFIG = Object.assign({ estilo: "showdown", velocidad: 1, detalle: "resumen", idioma: idiomaNavegador() },
  (() => { try { return JSON.parse(localStorage.getItem("p11_config")) || {}; } catch (e) { return {}; } })());
if (!CONFIG.v2) { CONFIG.detalle = "resumen"; CONFIG.v2 = 1; }  // el resumen pasa a ser el relato por defecto
if (!CONFIG.v3) { CONFIG.vol = 0.3; CONFIG.mudo = false; CONFIG.v3 = 1; }  // volumen moderado por defecto
if (CONFIG.retratos === undefined) CONFIG.retratos = true;   // caras de Mundo Misterioso en el partido
export const guardarConfig = () => { try { localStorage.setItem("p11_config", JSON.stringify(CONFIG)); } catch (e) { /* nada */ } };

// ---------- Sprites ----------
export const BASE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";
export const RUTAS = {
  showdown: ["other/showdown", "gif", true, "Animado Showdown"],
  home: ["other/home", "png", true, "3D Pokémon HOME"],
  arte: ["other/official-artwork", "png", true, "Arte oficial"],
  animado_bw: ["versions/generation-v/black-white/animated", "gif", true, "Animado Negro/Blanco"],
  pixel_bw: ["versions/generation-v/black-white", "png", true, "Pixel Negro/Blanco"],
  "3d_usum": ["versions/generation-vii/ultra-sun-ultra-moon", "gif", true, "3DS Ultrasol/Ultraluna"],
  "3d_xy": ["versions/generation-vi/x-y", "png", true, "3DS X/Y"],
  pixel_platino: ["versions/generation-iv/platinum", "png", true, "DS Platino"],
  pixel_hgss: ["versions/generation-iv/heartgold-soulsilver", "png", true, "DS HeartGold/SoulSilver"],
  pixel_esmeralda: ["versions/generation-iii/emerald", "png", true, "GBA Esmeralda"],
  pixel_rojofuego: ["versions/generation-iii/firered-leafgreen", "png", true, "GBA Rojo Fuego"],
  pixel_cristal: ["versions/generation-ii/crystal", "png", true, "GBC Cristal"],
  pixel_amarillo: ["versions/generation-i/yellow", "png", false, "GBC Amarillo"],
  pixel_gb: ["versions/generation-i/red-blue", "png", false, "Game Boy Rojo/Azul"],
  dream_world: ["other/dream-world", "svg", false, "Dream World"],
};
export function urlSprite(p, estilo = CONFIG.estilo) {
  const tiene = (e) => (p.sp || []).includes(ESTILOS.indexOf(e));   // sin sp (ej. una Mega guardada solo con id) usa el arte oficial
  let e = estilo;
  if (!tiene(e)) e = ["showdown", "home", "arte"].find(tiene) || "arte";
  const [dir, ext, shiny] = RUTAS[e];
  return `${BASE}${dir}/${p.shiny && shiny ? "shiny/" : ""}${p.id}.${ext}`;
}
const respaldo = (p) => `${BASE}other/official-artwork/${p.shiny ? "shiny/" : ""}${p.id}.png`;
export function img(p, extra = "", estilo) {
  return `<img src="${urlSprite(p, estilo)}" alt="${esc(p.n)}" loading="lazy" ${extra}
    onerror="if(!this.dataset.r){this.dataset.r=1;this.src='${respaldo(p)}'}">`;
}

// ---------- Utilidades ----------
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
export const $ = (sel, raiz = app) => raiz.querySelector(sel);
export const $$ = (sel, raiz = app) => [...raiz.querySelectorAll(sel)];
// Un solo Torneo LIVE a la vez. Al entrar a otra sala o ir a otra página, el anterior se apaga entero
// (deja de escuchar, de latir y de pintar), así dos salas no pelean por la pantalla.
export const detenerTorneo = () => { const v = ESTADO.torneoVigente; ESTADO.torneoVigente = null; v?.parar(); };
// Confirmación dentro de la propia web (en vez del cuadro del navegador)
export function confirmar(texto, { si = "Aceptar", no = "Cancelar" } = {}) {
  return new Promise((ok) => {
    const fondo = document.createElement("div");
    fondo.className = "modal-fondo";
    fondo.innerHTML = `<div class="caja-confirmar" role="dialog" aria-modal="true"><p>${esc(texto)}</p>
      <div class="fila"><button class="btn sec" data-r="0">${no}</button><button class="btn acento" data-r="1">${si}</button></div></div>`;
    const cerrar = (r) => { fondo.remove(); document.removeEventListener("keydown", tecla); ok(r); };
    const tecla = (e) => { if (e.key === "Escape") cerrar(false); if (e.key === "Enter") cerrar(true); };
    fondo.onclick = (e) => { if (e.target === fondo) cerrar(false); };
    fondo.querySelectorAll("[data-r]").forEach((b) => (b.onclick = () => cerrar(b.dataset.r === "1")));
    document.addEventListener("keydown", tecla);
    document.body.appendChild(fondo);
    fondo.querySelector('[data-r="1"]').focus();
  });
}

export function overlay(titulo, texto, boton = "Estoy listo") {
  return new Promise((res) => {
    const o = document.createElement("div");
    o.className = "overlay";
    o.innerHTML = `<h2>${titulo}</h2><p style="max-width:420px;opacity:.85">${texto}</p><button class="btn acento">${boton}</button>`;
    document.body.appendChild(o);
    o.querySelector("button").onclick = () => { o.remove(); res(); };
  });
}

// La Copa del día cambia a las 12:00 de Chile (con su horario de verano). Su fecha es el día de Chile en 12 horas más,
// o sea la copa del día X sale el día anterior a mediodía y dura hasta las 12:00 del día X.
const fechaChile = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);
export const fechaCopaDia = () => fechaChile(Date.now() + 12 * 36e5);

// ---------- Copa roguelike ----------
export const RONDAS = [["Primera ronda", 1, 0], ["Octavos de final", 1, 2], ["Cuartos de final", 2, 4], ["Semifinal", 2, 6], ["Final", 3, 9]];

// Pokédex por generación: en color los que tienes, en gris los que faltan, y los variocolor en su versión shiny
export const GENERACIONES = [[1, 151, "Kanto"], [152, 251, "Johto"], [252, 386, "Hoenn"], [387, 493, "Sinnoh"], [494, 649, "Teselia"], [650, 721, "Kalos"], [722, 809, "Alola"], [810, 905, "Galar"], [906, 1025, "Paldea"]];

// Selector de avatar: los destacados y, abajo, todos los de Showdown con buscador
export const nombreAvatar = (k) => (ENTRENADORES.find(([x]) => x === k) || [, k.split("-")[0].replace(/^./, (c) => c.toUpperCase())])[1];
