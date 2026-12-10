// Pokémon del día y más juegos (/pokemon, /games).
import { NOMBRE_ROL } from "../base.js?v=202612101146";
import { autorRetrato, emocionesDe, retrato } from "../retratos.js?v=202612101146";
import { ir, pantalla } from "../rutas.js?v=202612101146";
import { $, CONFIG, esc, fechaCopaDia, GENERACIONES, img, POOL, POR_ID } from "../ui/comun.js?v=202612101146";
import { COLOR_TIPO, fichaHTML } from "../ui/fichas.js?v=202612101146";
import { inicio } from "./inicio.js?v=202612101146";

// ---------- Pokémon del día y otros juegos ----------
const hashDia = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const genDe = (id) => GENERACIONES.findIndex(([d, h]) => id >= d && id <= h) + 1;
const LINEA = { POR: "Arco", DFC: "Defensa", LAT: "Defensa", MCD: "Medio", MC: "Medio", MCO: "Medio", MB: "Medio", EXT: "Ataque", DC: "Ataque" };
const mediaDe = (p) => Math.max(...Object.values(p.aj));
// Cambia junto con la Copa del día, a las 12:00 de Chile. POKE_FIJO elige a mano el de una fecha (fecha de la copa).
const POKE_FIJO = { "2026-12-07": 441 };   // Chatot
export function pokemonDelDia(sal = "dia") {
  const fecha = fechaCopaDia(), L = POOL.filter((p) => p.id <= 1025);
  if (sal === "vitrina" && POR_ID.get(POKE_FIJO[fecha])) return POR_ID.get(POKE_FIJO[fecha]);
  return L[hashDia(`${sal}-${fecha}`) % L.length];
}
// Otros juegos de Pokémon que nos gustan (enlaces externos)
const JUEGOS_AMIGOS = [
  ["https://pokedle.net/", 201, "Pokédle", "Adivina el Pokémon del día a partir de pistas como tipo, generación o hábitat."],
  ["https://pokedoku.com/", 132, "PokéDoku", "Un sudoku de Pokémon: completa la cuadrícula con los que cumplan cada fila y columna."],
];
export function juegos() {
  pantalla(`<div class="centrado"><h2>Juegos que nos gustan</h2><p class="sub">No son parte de Poké FC, pero si te gusta esto, te van a gustar.</p></div>
    <div class="sugerencias">${JUEGOS_AMIGOS.map(([u, id, n, d]) => `<a class="sug" href="${u}" target="_blank" rel="noopener">${img(POR_ID.get(id))}<b>${n} ↗</b><span>${d}</span></a>`).join("")}</div>
    <div class="fila" style="justify-content:center;margin-top:18px"><button class="btn sec" id="volver">Volver al inicio</button></div>`);
  $("#volver").onclick = inicio;
}
// Banner del Pokémon del día al final del inicio, con un dato de su Pokédex (de PokéAPI, en el idioma elegido)
export async function bannerPokemonDia() {
  const v = $(".vidrio"); if (!v || $("#banner-dia")) return;
  const p = pokemonDelDia("vitrina"), [rol, media] = Object.entries(p.aj).sort((x, y) => y[1] - x[1])[0];
  const col = COLOR_TIPO[p.t[0]] || "#888";
  v.insertAdjacentHTML("beforeend", `<button class="banner-dia" id="banner-dia" style="--t1:${col}">${img(p)}<div>
    <small>Pokémon del día</small><b>${esc(p.n)} <span>${media} ${rol}</span></b><p id="dato-dia">${esc(p.n)} mide ${p.h} m y pesa ${p.w} kg.</p></div></button>`);
  $("#banner-dia").onclick = () => ir("pokemon");
  const dato = await datoPokedex(p.id);
  if (dato && $("#dato-dia")) $("#dato-dia").textContent = dato;
}
const DATOS = new Map();
async function datoPokedex(id) {
  const lang = (CONFIG.idioma || "es").slice(0, 2), k = `${id}-${lang}`;
  if (DATOS.has(k)) return DATOS.get(k);
  try {
    const d = await (await fetch(`https://pokeapi.co/api/v2/pokemon-species/${id}/`)).json();
    const entradas = d.flavor_text_entries.filter((e) => e.language.name === lang);
    const t = entradas.length ? entradas[entradas.length - 1].flavor_text.replace(/[\f\n\u00ad]+/g, " ").replace(/\s+/g, " ").trim() : null;
    DATOS.set(k, t); return t;
  } catch (e) { return null; }
}
// Pokémon del día: uno al azar (distinto al del Pokédle), con su ficha y en qué puesto rinde más
export function pokemonDia() {
  const p = pokemonDelDia("vitrina"), [rol, v] = Object.entries(p.aj).sort((a, b) => b[1] - a[1])[0];
  pantalla(`<div class="centrado"><h2>Pokémon del día</h2><p class="sub">Hoy le toca a ${esc(p.n)}. En la cancha rinde ${v} como ${NOMBRE_ROL[rol] || rol}.</p></div>
    <div class="pd-dia">${fichaHTML(p, { rinde: v, rindeEtq: NOMBRE_ROL[rol] || rol, tinte: true })}</div>
    ${caritasHTML(p)}
    <div class="fila" style="justify-content:center;margin-top:14px"><button class="btn acento" id="ir-pd">Más juegos</button><button class="btn sec" id="volver">Volver al inicio</button></div>`);
  $("#volver").onclick = inicio; $("#ir-pd").onclick = () => ir("games");
  datoPokedex(p.id).then((t) => { if (t && $(".pd-dia")) $(".pd-dia").insertAdjacentHTML("afterbegin", `<p class="dato-pkdx">“${esc(t)}”</p>`); });
}


// Tira con las caras de Mundo Misterioso de un Pokémon y quién las dibujó
const NOMBRE_EMO = { Normal: "Normal", Happy: "Feliz", Joyous: "¡Gol!", Determined: "Decidido", Inspired: "Inspirado", Surprised: "Sorpresa",
  Angry: "Enojado", Sad: "Triste", Crying: "Llorando", Pain: "Dolor" };
function caritasHTML(p) {
  const hay = emocionesDe(p).filter((e) => NOMBRE_EMO[e]);
  if (!hay.length) return "";
  return `<div class="caritas"><div class="caritas-fila">${hay.map((e) => `<figure>${retrato(p, e, "", true)}<figcaption>${NOMBRE_EMO[e]}</figcaption></figure>`).join("")}</div>
    <p class="sub">Retratos de <a href="https://sprites.pmdcollab.org/#/${String(p.base || p.id).padStart(4, "0")}" target="_blank" rel="noopener">PMD Sprite Collab</a> por ${esc(autorRetrato(p))}.</p></div>`;
}
