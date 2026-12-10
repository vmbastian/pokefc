// Interfaz de Poké FC. Pantallas, draft, partidos, copas, cuenta y música.
import { TROFEOS, trofeoDe, trofeoSVG } from "./trofeos.js?v=202612100512";
import { MEGAS, megaDe, precioMega } from "./megas.js?v=202612100512";
import { cargarIdioma, t as T, vigilar as vigilarIdioma } from "./i18n.js?v=202612100512";
import * as GUARDADO from "./guardado.js?v=202612100512";
import { esGrosero } from "./filtro.js?v=202612100512";
import { NOVEDADES } from "./novedades.js?v=202612100512";
import { ball, ballAlAzar, cargando, favicon, logoHTML } from "./balls.js?v=202612100512";
import { Azar, derivar } from "./azar.js?v=202612100512";
import { ATRIBUTOS, ATRIB_ES, DESC_VARIANTE, esEevee, FORMACIONES, VARIANTES, baseFormacion, FORMAS_ES, NOMBRE_ROL, OBJETOS, PESOS, REGLAS_FORMA, TIPOS_ES,
  ajuste, autoAsignar, bonoObj, mejorar, puedeEvolucionar, volverShiny } from "./base.js?v=202612100512";
import * as COL from "./coleccion.js?v=202612100512";
import * as EST from "./estadisticas.js?v=202612100512";
import { PIES, TAM_BANCA, aBanca, autoDraft, casillaArquero, colocar, draftCompleto, esFinal, libres, nombreCorto,
  evolucionarA, nuevaOferta, nuevoEquipo, ofertasArquero, ofrecer, parientes, pie, pokesDe, ratingEn, revisarEvoluciones, valoracion } from "./draft.js?v=202612100512";
import { OC, filtrar, simular } from "./partido.js?v=202612100512";
import * as NUBE from "./nube.js?v=202612100512";
import { compartir } from "./compartir.js?v=202612100512";
import { AVATARES } from "./avatares.js?v=202612100512";
import * as MUS from "./musica.js?v=202612100512";
import { ARTISTAS, CLUB_INFO, ENTRENADORES, REGIONES, artistaDe, encuadre, infoClub, procedencia, sortearClubes, urlEntrenador } from "./equipos.js?v=202612100512";
import { activarRetratos, autorRetrato, cargarRetratos, emocionNota, emocionesDe, retrato } from "./retratos.js?v=202612100512";

const app = document.getElementById("app");

// Arma un equipo de la CPU para un club de ciudad
// Los clubes con líder de gimnasio eligen mejor (más calidad) y prefieren Pokémon de su tipo.
function equipoClub(club, rng, usados, calidad = 1, opts = {}) {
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
function miEntrenador(eq) {
  const s = CONFIG.entrenador || "red";
  eq.entrenador = s; eq.dt = nombreAvatar(s);
  if (CONFIG.colorEq) eq.color = CONFIG.colorEq;
  return eq;
}
// Colores de equipo. El primero y el segundo son los de siempre (local y visita).
const COLORES_EQ = [["#6d5bd0", "Morado"], ["#e0623a", "Naranjo"], ["#2c6fd6", "Azul"], ["#d64545", "Rojo"], ["#2f9e4f", "Verde"],
  ["#f2b705", "Amarillo"], ["#e05fa8", "Rosado"], ["#16a3b8", "Celeste"], ["#8a5a2b", "Café"], ["#2b2b2b", "Negro"], ["#f4f4f4", "Blanco"]];
const colorValido = (c) => (COLORES_EQ.some(([x]) => x === c) ? c : null);
// Si los dos equipos eligieron el mismo color, la visita usa otro
function coloresPartido(A, B) {
  const a = colorValido(A?.color) || COLORES_EQ[0][0];
  let b = colorValido(B?.color) || COLORES_EQ[1][0];
  if (b === a) b = [COLORES_EQ[1][0], COLORES_EQ[0][0], COLORES_EQ[2][0]].find((c) => c !== a);
  app.style.setProperty("--a", a); app.style.setProperty("--b", b);
}
const SILUETA = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'><circle cx='40' cy='24' r='14' fill='%23889'/><path d='M14 76c2-22 14-32 26-32s24 10 26 32z' fill='%23889'/></svg>`).replace(/%2523/g, "%23").replace(/'/g, "%27");
const imgEntrenador = (s, extra = "") => { const a = artistaDe(s); return `<img src="${urlEntrenador(s)}" alt="" ${a ? `data-by="${esc(a)}"` : ""} ${extra} onerror="this.onerror=null;this.src='${SILUETA}'">`; };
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
let POOL = [], POR_ID = new Map(), ESTILOS = [];
let enJuego = false;   // para avisar antes de abandonar una partida
let rutaInicial = "";
const BUSQUEDA = location.search;   // la dirección se limpia al arrancar, así que se guarda antes
let modoActual = null; // las copas y la Liga Bebé se guardan solas, así que no hace falta avisar
const sePierde = () => enJuego && !["copa", "dia", "liga"].includes(modoActual);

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
const PRIMERA_VEZ = (() => { try { return !localStorage.getItem("p11_config") && !localStorage.getItem("p11_coleccion"); } catch (e) { return false; } })();
const CONFIG = Object.assign({ estilo: "showdown", velocidad: 1, detalle: "resumen", idioma: idiomaNavegador() },
  (() => { try { return JSON.parse(localStorage.getItem("p11_config")) || {}; } catch (e) { return {}; } })());
if (!CONFIG.v2) { CONFIG.detalle = "resumen"; CONFIG.v2 = 1; }  // el resumen pasa a ser el relato por defecto
if (!CONFIG.v3) { CONFIG.vol = 0.3; CONFIG.mudo = false; CONFIG.v3 = 1; }  // volumen moderado por defecto
if (CONFIG.retratos === undefined) CONFIG.retratos = true;   // caras de Mundo Misterioso en el partido
const guardarConfig = () => { try { localStorage.setItem("p11_config", JSON.stringify(CONFIG)); } catch (e) { /* nada */ } };

// ---------- Sprites ----------
const BASE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";
const RUTAS = {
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
function urlSprite(p, estilo = CONFIG.estilo) {
  const tiene = (e) => p.sp.includes(ESTILOS.indexOf(e));
  let e = estilo;
  if (!tiene(e)) e = ["showdown", "home", "arte"].find(tiene) || "arte";
  const [dir, ext, shiny] = RUTAS[e];
  return `${BASE}${dir}/${p.shiny && shiny ? "shiny/" : ""}${p.id}.${ext}`;
}
const respaldo = (p) => `${BASE}other/official-artwork/${p.shiny ? "shiny/" : ""}${p.id}.png`;
function img(p, extra = "", estilo) {
  return `<img src="${urlSprite(p, estilo)}" alt="${esc(p.n)}" loading="lazy" ${extra}
    onerror="if(!this.dataset.r){this.dataset.r=1;this.src='${respaldo(p)}'}">`;
}

// ---------- Utilidades ----------
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const $ = (sel, raiz = app) => raiz.querySelector(sel);
const $$ = (sel, raiz = app) => [...raiz.querySelectorAll(sel)];
// Un solo Torneo LIVE a la vez. Al entrar a otra sala o ir a otra página, el anterior se apaga entero
// (deja de escuchar, de latir y de pintar), así dos salas no pelean por la pantalla.
let torneoVigente = null;
const detenerTorneo = () => { const v = torneoVigente; torneoVigente = null; v?.parar(); };
// Confirmación dentro de la propia web (en vez del cuadro del navegador)
function confirmar(texto, { si = "Aceptar", no = "Cancelar" } = {}) {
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

// ---------- Rutas: cada menú tiene su dirección (pokefc.com/daycup, /cup, /baby...) ----------
// La flecha atrás del navegador va retrocediendo menú por menú. Dentro de una partida no cambia la dirección.
// "n" es la profundidad en el historial. El inicio es 0 y cada menú suma 1.
const HASH_INICIAL = location.hash;   // el link de un reto trae el equipo después del #
const PAGINAS = {
  friendly: { m: "cpu", f: () => amistosoCPU() },
  duel: { m: "online", f: () => duelo() },
  random: { m: "online", f: () => colaAleatoria() },
  ranked: { f: () => ranked() },
  daycup: { m: "dia", f: (nuevo) => reanudar("dia", nuevo, (d) => copa(true, d)) },
  cup: { m: "copa", f: (nuevo) => reanudar("copa", nuevo, (d) => copa(false, d)) },
  baby: { m: "liga", f: (nuevo) => reanudar("liga", nuevo, (d) => ligaBebe(d)) },
  live: { m: "vivo", f: () => torneoLive() },
  collection: { f: () => coleccion() },
  settings: { f: () => ajustes() },
  ranking: { f: () => rankingDia() },
  account: { f: () => miCuenta() },
  credits: { f: () => { creditos(); scrollTo(0, 0); } },
  terms: { f: () => legal("terms") },
  privacy: { f: () => legal("privacy") },
  news: { f: () => novedades() },
  games: { f: () => juegos() },
  pokemon: { f: () => pokemonDia() },
  stats: { f: () => estadisticas() },
  challenge: { m: "reto", f: () => reto() },
  friends: { m: "vivo", f: () => salaAmigos() },
};
// Copas y Liga Bebé: si hay una partida guardada de ese modo, se retoma
async function reanudar(modo, nuevo, abrir) {
  const g = nuevo ? null : await GUARDADO.cargar().catch(() => null);
  abrir(g?.modo === modo ? g.datos : null);
}
let prof = 0, ignorarPop = false;
function abrirRuta(ruta, nuevo = false) {
  detenerTorneo();
  temaRanked = ruta === "ranked";
  document.querySelectorAll(".modal, .modal-fondo, .overlay, .menu-flot").forEach((x) => x.remove());
  const sala = ruta.match(/^room\/([A-Z0-9]{5})$/);
  if (sala) { enJuego = true; modoActual = "online"; return duelo(sala[1]); }
  const torneo = ruta.match(/^live\/([A-Z0-9]{5})$/);
  if (torneo) { enJuego = true; modoActual = "vivo"; return torneoOnline(torneo[1]); }
  const R = PAGINAS[ruta];
  if (!R) { history.replaceState({ r: "", n: prof }, "", "/"); return inicio(); }
  enJuego = !!R.m; modoActual = R.m || null;
  R.f(nuevo);
}
function ir(ruta, { nuevo = false } = {}) {
  prof++;
  history.pushState({ r: ruta, n: prof }, "", "/" + ruta);
  abrirRuta(ruta, nuevo);
}
// Cambia la dirección sin crear otro paso en el historial (la sala, cuando ya tiene código)
const fijarRuta = (ruta) => history.replaceState({ r: ruta, n: prof }, "", "/" + ruta);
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
let temaRanked = false;
function pantalla(html) {
  quitarGuia();
  document.body.classList.toggle("rk-tema", temaRanked);
  if (document.documentElement.classList.contains("rk-forzado") !== temaRanked) aplicarTema();
  app.style.removeProperty("--a"); app.style.removeProperty("--b"); app.innerHTML = html; app.classList.remove("partido-ancho"); app.classList.toggle("ancho", html.includes('class="estadio"')); document.body.classList.toggle("en-inicio", html.includes('class="estadio"')); window.scrollTo({ top: 0 }); }

const COLOR_TIPO = { normal: "#9a9a7c", fire: "#e8742c", water: "#4a86e0", electric: "#e3b20c", grass: "#4aa43c",
  ice: "#5cbfc0", fighting: "#b83a2e", poison: "#9a44a0", ground: "#c49a4a", flying: "#8a8ee8", psychic: "#e8507a",
  bug: "#93a81e", rock: "#a8923a", ghost: "#6a52a0", dragon: "#6236e8", dark: "#5c4a3e", steel: "#8f8fb0", fairy: "#d77fb3" };
const tipoHTML = (t) => `<span class="tipo" style="background:${COLOR_TIPO[t] || "#888"}">${TIPOS_ES[t] || t}</span>`;
const colorAt = (v) => (v >= 85 ? "#1e9e4a" : v >= 70 ? "#7cb342" : v >= 55 ? "#e0a800" : "#d9534f");

// Dos huellas. Se pinta de amarillo el pie hábil (o los dos si es ambidiestro).
const HUELLA = `<path d="M9.5 10.5c3.6-1 7.6.6 8.4 5 .8 4.2-.6 6.8-1.6 9.6-.9 2.6-.2 4.6-2.6 5.6-2.6 1-5-.6-5.4-3.6-.4-2.6.8-4.4.2-7-.6-2.8-2.6-8.4 1-9.6z"/><ellipse cx="8.6" cy="6.4" rx="2.6" ry="3.2"/><ellipse cx="12.8" cy="4.6" rx="1.9" ry="2.3"/><ellipse cx="16.2" cy="5.4" rx="1.6" ry="2"/><ellipse cx="18.8" cy="7.6" rx="1.4" ry="1.7"/><ellipse cx="20.4" cy="10.6" rx="1.2" ry="1.5"/>`;
function piesHTML(perfil) {
  const izq = perfil === "Z" || perfil === "A", der = perfil === "D" || perfil === "A";
  const pieSVG = (on, espejo) => `<svg viewBox="0 0 24 32" class="huella ${on ? "on" : ""}"${espejo ? ' style="transform:scaleX(-1)"' : ""} aria-hidden="true">${HUELLA}</svg>`;
  const t = PIES[perfil][0].toUpperCase() + PIES[perfil].slice(1);
  return `<span class="pies" title="${t}" role="img" aria-label="${t}">${pieSVG(izq, true)}${pieSVG(der, false)}</span>`;
}

// Evoluciones de un canterano, etapa por etapa, con su posición natural y dónde rinde más
function evolucionesHTML(p) {
  const etapas = [];
  let actual = [p];
  for (let i = 0; i < 3; i++) {
    const sig = [...new Map(actual.flatMap((x) => (x.evo || []).map((id) => POR_ID.get(id)).filter(Boolean)).map((e) => [e.id, e])).values()];
    if (!sig.length) break;
    etapas.push(sig); actual = sig;
  }
  if (!etapas.length) return "";
  const fila = (e) => {
    const mejores = Object.entries(e.aj || {}).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([r, v]) => `<span class="evo-aj">${r} ${v}</span>`).join("");
    return `<div class="evo-it">${img(e)}<div class="evo-txt"><b>${esc(e.n)}</b><div class="tipos">${e.t.map(tipoHTML).join("")}</div>
      <small>Rol natural <strong>${NOMBRE_ROL[e.r[0]]}</strong>${e.r[1] ? ` / ${NOMBRE_ROL[e.r[1]]}` : ""}</small></div><div class="evo-mejor">${mejores}</div></div>`;
  };
  return `<details class="evos"><summary>Ver evoluciones</summary>${etapas.map((et, i) =>
    `${etapas.length > 1 ? `<div class="evo-etapa">Etapa ${i + 2}</div>` : ""}${et.map(fila).join("")}`).join("")}</details>`;
}

// tinte: la ficha toma el color del tipo principal del Pokémon, para que se distinga del fondo
function fichaHTML(p, { botones = "", nota = "", rinde = null, rindeEtq = "", tinte = false } = {}) {
  const chips = [];
  if (p.shiny) chips.push(`<span class="chip shiny">✦ Shiny</span>`);
  if (p.leg) chips.push(`<span class="chip leg">Legendario</span>`);
  if (!esFinal(p)) chips.push(`<span class="chip cant">Canterano · evoluciona a ${(p.evo || []).map((i) => esc(POR_ID.get(i)?.n || "?")).join(" o ")}</span>`);
  if (p.entrenado) chips.push(`<span class="chip">Entrenado ${"+".repeat(p.entrenado)}</span>`);
  const attrs = ATRIBUTOS.map((k) => `<div class="at" title="${ATRIB_ES[k]}"><b>${k}</b><div class="barra"><i style="width:${p.a[k]}%;background:${colorAt(p.a[k])}"></i></div><span>${p.a[k]}</span></div>`).join("");
  let forma = "";
  if (p.alt) {
    const cambios = ["RIT", "TIR", "PAS", "REG", "DEF", "FIS"].filter((k) => Math.abs(p.alt.a[k] - p.a[k]) >= 5)
      .map((k) => `${k} ${p.a[k]}→${p.alt.a[k]}`).slice(0, 4).join(" · ");
    forma = `<p class="nota"><strong>${esc(p.alt.n)}</strong> ${REGLAS_FORMA[p.alt.r]}. ${cambios}</p>`;
  }
  const col = COLOR_TIPO[p.t[0]] || "#888", col2 = COLOR_TIPO[p.t[1]] || col;
  return `<div class="ficha ${tinte ? "tinte" : ""}" ${tinte ? `style="--t1:${col};--t2:${col2}"` : ""}>
    <div class="cab">${rinde != null ? `<div class="rinde" title="Lo que rinde en ese puesto${rindeEtq ? `: ${rindeEtq}` : ""}"><b>${rinde}</b><small>${rindeEtq}</small></div>` : ""}${img(p)}<div><div class="nom">${esc(p.n)}${piesHTML(pie(p))}</div>
      <div class="tipos">${p.t.map(tipoHTML).join("")}</div>
      <div class="meta">${FORMAS_ES[p.f] || p.f} · ${p.h} m · ${p.w} kg</div></div></div>
    <div class="cuerpo">
      <div>${chips.join("")}</div>
      <p class="nota">Rol natural <strong>${NOMBRE_ROL[p.r[0]]}</strong>${p.r[1] ? ` / ${NOMBRE_ROL[p.r[1]]}` : ""}</p>
      ${esFinal(p) ? "" : evolucionesHTML(p)}
      <div class="attrs">${attrs}</div>
      ${p.hab ? `<p class="nota">Habilidad <strong>${esc(p.hab[0])}</strong> (${Object.entries(p.hab[1]).map(([k, v]) => `${k} ${v > 0 ? "+" : ""}${v}`).join(", ")})</p>` : ""}
      <p class="nota">Emblema <strong>${esc(p.em[0])}</strong> · ${TIPOS_ES[p.em[1]] || p.em[1]} · potencia ${p.em[2]}</p>
      ${forma}${nota}
      ${botones ? `<div class="fila" style="margin-top:10px">${botones}</div>` : ""}
    </div></div>`;
}

// Ficha flotante con las estadísticas de cada Pokémon al pasar el mouse
let FICHAS = [];
const regFicha = (jug, casilla) => FICHAS.push({ jug, casilla }) - 1;
function fichaFlotante({ jug, casilla }) {
  const p = jug.p, a = p.a || {};
  const barras = Object.entries(ATRIB_ES).map(([k, n]) => {
    const v = Math.round(a[k] || 0), col = v >= 80 ? "#1f8a3a" : v >= 65 ? "#e0a800" : "#c33";
    return `<div class="tf-a"><span>${n}</span><i><b style="width:${Math.min(100, v)}%;background:${col}"></b></i><em>${v}</em></div>`;
  }).join("");
  const mejores = Object.entries(p.aj || {}).sort((x, y) => y[1] - x[1]).slice(0, 3)
    .map(([r, v]) => `<span class="tf-p">${r} ${v}</span>`).join("");
  const aqui = casilla ? `<div class="tf-aqui">En ${casilla.etq}: <b>${ratingEn(p, casilla, jug.perfil)}</b></div>` : "";
  const obj = jug.obj ? `<div class="tf-obj">${iconoObjeto(jug.obj)} ${esc(OBJETOS[jug.obj].n)}</div>` : "";
  return `<div class="tf-cab">${img(p)}<div><b>${esc(p.n)}</b><small>${(p.t || []).map((t) => TIPOS_ES[t] || t).join(" · ")}</small></div></div>
    ${aqui}${barras}<div class="tf-mej">Mejores puestos ${mejores}</div>${obj}`;
}
{
  let tip = null;
  document.addEventListener("mouseover", (e) => {
    const el = e.target.closest && e.target.closest("[data-ficha]");
    if (!el) { if (tip) { tip.remove(); tip = null; } return; }
    const f = FICHAS[+el.dataset.ficha];
    if (!f) return;
    if (tip && tip.dataset.de === el.dataset.ficha) return;   // mismo jugador: no se redibuja (cortaba la animación)
    if (!tip) { tip = document.createElement("div"); tip.className = "tip-ficha"; document.body.appendChild(tip); }
    tip.dataset.de = el.dataset.ficha;
    tip.innerHTML = fichaFlotante(f);
    const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    let x = r.right + 10; if (x + w > innerWidth - 8) x = r.left - w - 10;
    let y = r.top + r.height / 2 - h / 2; y = Math.max(8, Math.min(innerHeight - h - 8, y));
    tip.style.left = `${Math.max(8, x)}px`; tip.style.top = `${y}px`;
  });
  document.addEventListener("scroll", () => { if (tip) { tip.remove(); tip = null; } }, true);
}

// Siglas de los puestos con su nombre completo (al pasar el mouse y en el botón "?")
const SIGLAS = { POR: "Portero (arquero)", DFC: "Defensa central", LI: "Lateral izquierdo", LD: "Lateral derecho", LAT: "Lateral",
  CI: "Carrilero izquierdo", CD: "Carrilero derecho", MCD: "Mediocampista defensivo (volante de contención)", MC: "Mediocampista central (volante mixto)",
  MCO: "Mediocampista ofensivo (enganche)", MI: "Medio izquierdo", MD: "Medio derecho", MB: "Mediocampista por banda", EI: "Extremo izquierdo",
  ED: "Extremo derecho", EXT: "Extremo", DC: "Delantero centro", SD: "Segundo delantero", F9: "Falso 9" };
// Detalle de una insignia: el objeto en grande, cómo se consigue y cuándo la ganaste
function verInsignia(k) {
  const [n, d, , obj] = COL.INSIGNIAS[k] || [], f = COL.cargar().insignias[k];
  const m = document.createElement("div"); m.className = "modal-fondo";
  m.innerHTML = `<div class="caja-confirmar ins-detalle"><img src="${COL.iconoInsignia(k)}" alt="" class="${f ? "" : "gris"}">
    <h3>${esc(n)}</h3><p>${esc(d)}</p><p class="sub">Objeto: ${esc(obj || "")}</p>
    <p class="${f ? "ins-ok" : "sub"}">${f ? `Conseguida el ${f}` : "Todavía no la tienes."}</p>
    <div class="fila" style="justify-content:center"><button class="btn acento">Cerrar</button></div></div>`;
  document.body.appendChild(m);
  m.onclick = (e) => { if (e.target === m || e.target.tagName === "BUTTON") m.remove(); };
}
// Ponerle mote a un Pokémon con el que ya jugaste. Se abre desde la Pokédex, los shinies o la lista de motes.
function verMote(id, alCerrar) {
  const p = POR_ID.get(id); if (!p) return;
  const c = COL.cargar(), sh = c.shinies.some((s) => s.id === id), mote = COL.moteDe(c, id);
  const m = document.createElement("div"); m.className = "modal-fondo";
  m.innerHTML = `<div class="caja-confirmar mote-caja">${img(sh ? { ...p, shiny: true } : p)}
    <h3>${esc(mote || p.n)}</h3>${mote ? `<p class="sub">${esc(p.n)}</p>` : ""}
    <p class="sub">Ponle un mote. Se ve en tu colección y en tus partidos.</p>
    <input type="text" id="mote-txt" maxlength="${COL.LARGO_MOTE}" value="${esc(mote)}" placeholder="${esc(p.n)}" autocomplete="off">
    <p class="mote-error" id="mote-error" hidden>Ese mote no se puede. Prueba con otro.</p>
    <div class="fila" style="justify-content:center">${mote ? `<button class="btn sec" data-a="quitar">Quitar mote</button>` : ""}<button class="btn sec" data-a="cerrar">Cancelar</button><button class="btn acento" data-a="guardar">Guardar</button></div></div>`;
  document.body.appendChild(m);
  const inp = m.querySelector("#mote-txt"); inp.focus(); inp.select();
  const cerrar = (cambio) => { m.remove(); if (cambio && alCerrar) alCerrar(); };
  const guardar = (txt) => {
    const c2 = COL.cargar();
    if (COL.ponerMote(c2, id, txt) === null) { m.querySelector("#mote-error").hidden = false; inp.focus(); return; }
    COL.guardar(c2); cerrar(true);
  };
  inp.oninput = () => { m.querySelector("#mote-error").hidden = true; };
  inp.onkeydown = (e) => { if (e.key === "Enter") guardar(inp.value); if (e.key === "Escape") cerrar(false); };
  m.onclick = (e) => {
    if (e.target === m) return cerrar(false);
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (a === "cerrar") cerrar(false);
    if (a === "quitar") guardar("");
    if (a === "guardar") guardar(inp.value);
  };
}
function ayudaPuestos() {
  const m = document.createElement("div"); m.className = "modal-fondo";
  m.innerHTML = `<div class="caja-confirmar ayuda-puestos"><h3 style="margin-top:0">Puestos</h3>
    <table>${Object.entries(SIGLAS).map(([k, v]) => `<tr><td><b>${k}</b></td><td>${v}</td></tr>`).join("")}</table>
    <div class="fila" style="justify-content:center;margin-top:12px"><button class="btn acento">Entendido</button></div></div>`;
  document.body.appendChild(m);
  m.onclick = (e) => { if (e.target === m || e.target.tagName === "BUTTON") m.remove(); };
}
const botonAyuda = () => `<button class="btn-ayuda" data-ayuda title="¿Qué significa cada sigla?" aria-label="¿Qué significa cada sigla?">?</button>`;
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-ayuda]")) ayudaPuestos();
  const ins = e.target.closest("[data-ins]");
  if (ins) verInsignia(ins.dataset.ins);
  if (e.target.closest("#guardar-club")) {
    const v = $("#nom-club").value.trim().slice(0, 22);
    if (v) { CONFIG.club = v; guardarConfig(); $("#club-ok").textContent = `Listo. Tus próximos equipos se llamarán ${v}.`; }
  }
});

const LINEAS_CANCHA = `<div class="l" style="left:-2px;right:-2px;top:50%;height:0"></div>
    <div class="l" style="left:calc(50% - 15%);width:30%;aspect-ratio:1;top:50%;transform:translateY(-50%);border-radius:50%"></div>
    <div class="l" style="left:22%;right:22%;bottom:-2px;height:15%"></div><div class="l" style="left:22%;right:22%;top:-2px;height:15%"></div>`;
function canchaHTML(eq, { oferta = null, clic = false, colorBase = colorValido(eq.color) || "var(--a)" } = {}) {
  const lineas = `<div class="l" style="left:-2px;right:-2px;top:50%;height:0"></div>
    <div class="l" style="left:calc(50% - 15%);width:30%;aspect-ratio:1;top:50%;transform:translateY(-50%);border-radius:50%"></div>
    <div class="l" style="left:22%;right:22%;bottom:-2px;height:15%"></div><div class="l" style="left:22%;right:22%;top:-2px;height:15%"></div>`;
  const slots = eq.casillas.map((c, i) => {
    const pos = `left:${c.x}%;bottom:${(8 + c.y * 0.84).toFixed(1)}%`;
    if (c.jug) {
      const r = ratingEn(c.jug.p, c, c.jug.perfil);
      const obj = c.jug.obj ? ` · ${OBJETOS[c.jug.obj].n}` : "";
      return `<div class="slot" style="${pos}" data-ficha="${regFicha(c.jug, c)}">${img(c.jug.p)}${eq.capitan === i ? `<span class="cap" title="Capitán">C</span>` : ""}${c.jug.obj && ITEM_SPRITE[c.jug.obj] ? iconoObjeto(c.jug.obj, "item-slot") : ""}<div class="base" style="background:${colorBase}"></div>
        <span class="etq">${esc(nombreCorto(c.jug.p))}</span><span class="num" title="${SIGLAS[c.etq] || c.etq}">${c.etq} ${r}</span></div>`;
    }
    const puede = clic && oferta && c.rol !== "POR";
    const r = oferta ? ratingEn(oferta, c, pie(oferta)) : null;
    return `<button class="slot ${puede ? "puede" : ""}" style="${pos}" data-slot="${i}" ${puede ? "" : "disabled"}>
      <div class="hueco" title="${SIGLAS[c.etq] || c.etq}"${colorValido(eq.color) ? ` style="background:color-mix(in srgb,${eq.color} 55%,transparent)"` : ""}>${c.etq}</div>${r !== null && c.rol !== "POR" ? `<span class="num ${r >= 80 ? "alto" : ""}">${r}</span>` : ""}</button>`;
  }).join("");
  return `<div class="cancha">${lineas}${slots}</div>`;
}
const bancaHTML = (eq) => `<div class="banca">${eq.entrenador ? `<div class="dt" title="${esc(eq.dt || "")}">${imgEntrenador(eq.entrenador)}<span>DT ${esc(eq.dt || "")}</span>${artistaDe(eq.entrenador) ? `<small class="by">by ${esc(artistaDe(eq.entrenador))}</small>` : ""}</div>` : ""}
  <b style="font-size:14px">Banca</b>${Array.from({ length: TAM_BANCA }, (_, i) => {
  const b = eq.banca[i];
  return `<div class="s" ${b ? `data-ficha="${regFicha(b, null)}"` : `title="Libre"`}>${b ? img(b.p) : ""}</div>`;
}).join("")}</div>`;

// Ventana con la formación para elegir capitán o hacer cambios (banca ↔ titulares).
// modo "capitan" toca a un jugador y listo. modo "cambios" toca a uno de la banca y después su puesto, o al revés.
function editarEquipo(eq, modo = "cambios", color = "var(--a)") {
  return new Promise((ok) => {
    const fondo = document.createElement("div");
    fondo.className = "modal-fondo";
    let sel = null;   // { banca: i } o { slot: i }
    const cerrar = () => { fondo.remove(); document.removeEventListener("keydown", tecla); ok(); };
    const tecla = (e) => { if (e.key === "Escape") cerrar(); };
    const elegido = () => (sel?.banca != null ? eq.banca[sel.banca] : sel?.slot != null ? eq.casillas[sel.slot].jug : null);
    const dif = (r, antes) => `<small class="${r > antes ? "mejora" : r < antes ? "empeora" : ""}">${r > antes ? "+" : ""}${r - antes}</small>`;
    const render = () => {
      const otro = elegido();
      const slots = eq.casillas.map((c, i) => {
        const j = c.jug, r = ratingEn(j.p, c, j.perfil);
        const puede = modo === "capitan" || sel?.slot == null || sel.slot === i;
        // Con alguien de la banca elegido, cada puesto muestra cuánto rendiría ahí
        const num = modo === "cambios" && sel?.banca != null
          ? (() => { const r2 = ratingEn(otro.p, c, otro.perfil); return `<span class="num ${r2 >= 80 ? "alto" : ""}">${r2} ${dif(r2, r)}</span>`; })()
          : `<span class="num ${r >= 80 ? "alto" : ""}">${c.etq} ${r}</span>`;
        return `<button class="slot ed ${sel?.slot === i ? "sel" : ""} ${eq.capitan === i && modo === "capitan" ? "sel" : ""}" style="left:${c.x}%;bottom:${(8 + c.y * 0.84).toFixed(1)}%" data-slot="${i}" ${puede ? "" : "disabled"}>
          ${img(j.p)}${eq.capitan === i ? `<span class="cap" title="Capitán">C</span>` : ""}<div class="base" style="background:${color}"></div>
          <span class="etq">${esc(nombreCorto(j.p))}</span>${num}</button>`;
      }).join("");
      const banca = modo === "cambios" ? `<div class="banca ed-banca">${eq.banca.map((b, i) => {
        const c = sel?.slot != null ? eq.casillas[sel.slot] : null;
        const extra = c ? (() => { const r2 = ratingEn(b.p, c, b.perfil); return `<span class="num-b">${r2} ${dif(r2, ratingEn(otro.p, c, otro.perfil))}</span>`; })() : "";
        return `<button class="s ${sel?.banca === i ? "sel" : ""}" data-banca="${i}" title="${esc(b.p.n)}">${img(b.p)}${extra}</button>`;
      }).join("")}</div>` : "";
      const ayuda = modo === "capitan" ? "Toca al jugador que llevará la jineta. Suma +3 a todo."
        : sel?.banca != null ? `Ahora toca el puesto donde entra ${esc(nombreCorto(otro.p))}.`
        : sel?.slot != null ? `Elige quién de la banca entra por ${esc(nombreCorto(otro.p))}.`
        : "Toca a alguien de la banca y después su puesto en la cancha.";
      fondo.innerHTML = `<div class="caja-confirmar caja-equipo" role="dialog" aria-modal="true">
        <h3>${modo === "capitan" ? "Elige al capitán" : "Cambios"}</h3><p class="sub">${ayuda}</p>
        <div class="cancha mod">${LINEAS_CANCHA}${slots}</div>${banca}
        ${modo === "cambios" ? `<div class="pref-c"><span>En el partido, el DT hace entrar primero a</span><div class="seg">${[["", "El que mejor rinde"], ["cantera", "Canteranos"], ["experiencia", "Experimentados"]]
          .map(([k, t]) => `<button class="${(eq.prefCambios || "") === k ? "on" : ""}" data-pref="${k}">${t}</button>`).join("")}</div></div>` : ""}
        <div class="fila"><button class="btn acento" id="ed-ok">Listo</button></div></div>`;
      fondo.querySelectorAll("[data-pref]").forEach((b) => (b.onclick = () => { eq.prefCambios = b.dataset.pref || null; render(); }));
      fondo.querySelectorAll("[data-slot]").forEach((b) => (b.onclick = () => {
        const i = +b.dataset.slot;
        if (modo === "capitan") { eq.capitan = i; return cerrar(); }
        if (sel?.banca != null) {
          const k = sel.banca, c = eq.casillas[i];
          [c.jug, eq.banca[k]] = [eq.banca[k], c.jug];
          sel = null;
        } else sel = sel?.slot === i ? null : { slot: i };
        render();
      }));
      fondo.querySelectorAll("[data-banca]").forEach((b) => (b.onclick = () => {
        const k = +b.dataset.banca;
        if (sel?.slot != null) {
          const c = eq.casillas[sel.slot];
          [c.jug, eq.banca[k]] = [eq.banca[k], c.jug];
          sel = null;
        } else sel = sel?.banca === k ? null : { banca: k };
        render();
      }));
      fondo.querySelector("#ed-ok").onclick = cerrar;
    };
    fondo.onclick = (e) => { if (e.target === fondo) cerrar(); };
    document.addEventListener("keydown", tecla);
    render();
    document.body.appendChild(fondo);
  });
}

// Entre rondas de un torneo. Muestra el equipo y deja pasar a alguien de la banca al once.
function pantallaCambios(eq, titulo = "Tu equipo para la próxima ronda") {
  if (!eq.banca.length) return Promise.resolve();
  return new Promise((ok) => {
    let hecho = false;
    const render = () => {
      pantalla(`<div class="centrado"><h2>${titulo}</h2><p class="sub">${esc(eq.nombre)} · si quieres, sube a alguien de la banca al equipo titular.</p>
        <div class="pre-cambios">${canchaHTML(eq)}${bancaHTML(eq)}</div>
        <div class="fila" style="margin-top:14px"><button class="btn sec" id="hacer-c">🔁 Hacer cambios</button><button class="btn acento" id="ok">Listo</button></div></div>`);
      $("#hacer-c").onclick = async () => { await editarEquipo(eq, "cambios"); if (!hecho) render(); };
      // En el Torneo LIVE el plazo puede apretar Listo con la ventana abierta. Se cierra igual.
      $("#ok").onclick = () => { hecho = true; document.querySelectorAll(".modal-fondo .caja-equipo").forEach((c) => c.parentNode.remove()); ok(); };
    };
    render();
  });
}

function overlay(titulo, texto, boton = "Estoy listo") {
  return new Promise((res) => {
    const o = document.createElement("div");
    o.className = "overlay";
    o.innerHTML = `<h2>${titulo}</h2><p style="max-width:420px;opacity:.85">${texto}</p><button class="btn acento">${boton}</button>`;
    document.body.appendChild(o);
    o.querySelector("button").onclick = () => { o.remove(); res(); };
  });
}

// ---------- Guía de la primera partida ----------
// GUIA no es null solo durante el amistoso guiado. "vistos" evita repetir un consejo.
// guia() pone una burbuja con flecha junto a un elemento y lo marca con un brillo. Se quita sola al cambiar de pantalla.
let GUIA = null;
let quitarGuiaFn = null;
function quitarGuia() { quitarGuiaFn?.(); quitarGuiaFn = null; }
function guia(sel, texto, { clave = sel, boton = "", alBoton = null, siempre = false } = {}) {
  if (!GUIA || (!siempre && GUIA.vistos.has(clave))) return;
  const el = typeof sel === "string" ? document.querySelector(sel) : sel;
  if (!el) return;
  quitarGuia();
  GUIA.vistos.add(clave);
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
function bienvenida() {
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
    if (b.dataset.r === "1") { GUIA = { vistos: new Set() }; ir("friendly", { nuevo: true }); }
  }));
}
// Fin del amistoso guiado: lleva a la Copa del día
function finGuia() {
  GUIA = null;
  return new Promise((res) => {
    pantalla(`<div class="centrado fin-guia">${iconoModo("dia")}<h2>¡Jugaste tu primer partido!</h2>
      <p class="sub">Ahora viene la Copa del día. Es la misma copa para todos, se juega una vez al día y quedas en el ranking.</p>
      <div class="fila"><button class="btn sec" id="g-ini">Ver todos los modos</button><button class="btn acento" id="g-dia">Jugar la Copa del día</button></div></div>`);
    $("#g-dia").onclick = () => res("dia");
    $("#g-ini").onclick = () => res("inicio");
  });
}

// ---------- Armar equipo ----------
// Encabezado de "arma tu equipo": la Copa del día lleva un calendario con la fecha
function cabezaArmar(titulo) {
  const m = titulo.match(/^Copa del día · (\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return `<h2 class="armar-titulo">${titulo}</h2>`;
  const f = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  const lang = document.documentElement.lang || "es";
  const fmt = (o) => new Intl.DateTimeFormat(lang, { timeZone: "UTC", ...o }).format(f).replace(".", "");
  return `<div class="cabeza-copa"><div class="calendario" aria-hidden="true"><span class="anillas"><i></i><i></i></span>
      <span class="mes">${fmt({ month: "short" })}</span><b>${+m[3]}</b><span class="dsem">${fmt({ weekday: "long" })}</span></div>
    <div><h2>Copa del día</h2><p class="sub">La misma copa para todos hoy.</p></div></div>`;
}
function armarEquipo(titulo, nombreDefecto = "Atlético Paleta") {
  MUS.tocar(/Bebé/.test(titulo) ? ["liga-bebe", "draft"] : /del día/.test(titulo) ? ["copa-dia", "draft"] : "draft");
  if (CONFIG.club) nombreDefecto = CONFIG.club;   // se recuerda el último nombre de club
  return new Promise((res) => {
    let form = CONFIG.formacion && FORMACIONES[CONFIG.formacion] ? CONFIG.formacion : "4-3-3 Contención";
    let color = colorValido(CONFIG.colorEq) || COLORES_EQ[0][0];
    let pasoGuia = 0;
    const guiaArmar = () => {
      if (pasoGuia === 0) guia(".form-grid", "Primero elige una formación. Dice cuántos defensas, medios y delanteros juegan.", { boton: "Siguiente", alBoton: () => { pasoGuia = 1; guiaArmar(); } });
      else guia("#ok", "Ponle nombre y color si quieres. Cuando estés listo, empieza el draft.", { clave: "empezar" });
    };
    const render = () => {
      pantalla(`<div class="armar"><div class="carta armar-izq">${cabezaArmar(titulo)}
          <label for="nom">Nombre del equipo</label><input type="text" id="nom" maxlength="22" value="${esc(nombreDefecto)}">
          <label style="margin-top:14px">Formación</label>
          <div class="form-grid">${Object.keys(VARIANTES).map((b) => `<button class="form-btn ${b === baseFormacion(form) ? "on" : ""}" data-f="${VARIANTES[b][0]}">${b}</button>`).join("")}</div>
          ${VARIANTES[baseFormacion(form)].length > 1 ? `<div class="variantes">${VARIANTES[baseFormacion(form)].map((v) => `<button class="var-btn ${v === form ? "on" : ""}" data-f="${v}">${v.slice(baseFormacion(v).length + 1)}</button>`).join("")}</div>` : ""}
          <p class="sub" style="margin:8px 0 0">${DESC_VARIANTE[form] || ""}</p>
          <label style="margin-top:14px">Color del equipo</label>
          <div class="colores-eq">${COLORES_EQ.map(([c, n]) => `<button class="color-eq ${c === color ? "on" : ""}" data-c="${c}" style="--c:${c}" title="${n}" aria-label="${n}"></button>`).join("")}</div>
          <div class="fila" style="margin-top:18px"><button class="btn acento" id="ok">Empezar el draft</button></div>
        </div><div class="armar-der">${canchaHTML({ ...nuevoEquipo("", form), color })}</div></div>`);
      $$("[data-f]").forEach((b) => (b.onclick = () => { nombreDefecto = $("#nom").value; form = b.dataset.f; pasoGuia = 1; render(); }));
      $$("[data-c]").forEach((b) => (b.onclick = () => { nombreDefecto = $("#nom").value; color = b.dataset.c; render(); }));
      guiaArmar();
      $("#ok").onclick = () => {
        const nombre = ($("#nom").value.trim() || "Atlético Paleta").slice(0, 22);
        CONFIG.formacion = form; CONFIG.club = nombre; CONFIG.colorEq = color; guardarConfig(); res({ nombre, formacion: form, color });
      };
    };
    render();
  });
}

// Partido de un equipo de una persona. Cuenta para la colección y para las estadísticas de balance.
function registrarPartido(col, res, lado) {
  try { EST.partido(res, lado); } catch (e) { /* las estadísticas nunca frenan el juego */ }
  return COL.registrarPartido(col, res, lado);
}

// ---------- Draft ----------
// Una elección del draft (arquero, titular o suplente). Devuelve una promesa que se cumple al elegir.
// guardar: se llama cada vez que hay una oferta nueva, para retomar el draft si se recarga (la oferta queda en eq.pend)
function turnoDraft(eq, usados, rngDe, encabezado = "", guardar = null, limite = 0) {
  return new Promise((resolver0) => {
    // Tiempo por elección (duelos con desconocidos). Al acabarse, se elige solo.
    let reloj = null, auto = null;
    const resolver = () => { clearInterval(reloj); resolver0(); };
    const cronometro = (fn) => {
      if (!limite) return "";
      let t = limite; auto = fn; clearInterval(reloj);
      // Cada reloj conoce su propia pantalla. Si ya no está (se fue a otra página o a otra sala), se apaga sin elegir nada.
      const tok = `${Date.now()}${Math.random()}`.replace(".", "");
      reloj = setInterval(() => {
        const el = document.querySelector(`#crono[data-tok="${tok}"]`);
        if (!el) { clearInterval(reloj); return; }
        t--; el.textContent = `⏱ ${Math.max(0, t)}`; el.classList.toggle("urge", t <= 5);
        if (t <= 0) { clearInterval(reloj); auto(); }
      }, 1000);
      return `<div class="crono" id="crono" data-tok="${tok}">⏱ ${t}</div>`;
    };
    const iArq = casillaArquero(eq);
    if (iArq >= 0 && !eq.casillas[iArq].jug && !eq.megaPrimero) {
      const nuevos = !eq.pendArq;
      const cands = eq.pendArq || ofertasArquero(POOL, eq, usados, rngDe);
      eq.pendArq = cands; guardar?.();
      if (nuevos) EST.ofrecidos(cands);
      let solo = false;
      const crono = cronometro(() => { solo = true; $$("[data-k]")[0]?.click(); });
      pantalla(`${encabezado}${crono}<h2>Elige tu arquero</h2><p class="sub">Tres candidatos. El número es lo que rinde en el arco.</p>
        <div class="arqueros">${cands.map((p, k) => fichaHTML(p, {
          rinde: ratingEn(p, eq.casillas[iArq], pie(p)), rindeEtq: "POR",
          botones: `<button class="btn acento" data-k="${k}">Al arco</button>` })).join("")}</div>`);
      $$("[data-k]").forEach((b) => (b.onclick = () => {
        const p = cands[+b.dataset.k]; delete eq.pendArq; colocar(eq, iArq, p); usados.add(p.id); if (!solo) EST.elegido(p); resolver();
      }));
      if (GUIA) {
        const rArq = (p) => ratingEn(p, eq.casillas[iArq], pie(p));
        const mejor = cands.reduce((m, p, k) => (rArq(p) > rArq(cands[m]) ? k : m), 0);
        guia(`.arqueros > :nth-child(${mejor + 1})`, "Así funciona el draft. Te ofrecen Pokémon y tú eliges. Parte por el arquero. Este es el que más rinde en el arco.", { clave: "arquero" });
      }
      return;
    }
    if (!eq.pend) EST.ofrecidos([eq.pend = nuevaOferta(POOL, eq, usados, rngDe)]);
    let oferta = eq.pend;
    guardar?.();
    const listo = (solo = false) => { if (!solo) EST.elegido(oferta); delete eq.pend; delete eq.megaPrimero; usados.add(oferta.id); if (oferta.base) usados.add(oferta.base); resolver(); };
    const render = () => {
      const titular = libres(eq).length > 0;
      const botones = titular
        ? `${eq.banca.length < TAM_BANCA ? `<button class="btn sec" id="banca">A la banca (${eq.banca.length}/${TAM_BANCA})</button>` : ""}
           <button class="btn sec" id="cambiar" ${eq.rerolls > 0 ? "" : "disabled"}>Cambiar (${eq.rerolls})</button>`
        : `<button class="btn acento" id="banca">Agregar a la banca</button>
           <button class="btn sec" id="cambiar" ${eq.rerolls > 0 ? "" : "disabled"}>Cambiar (${eq.rerolls})</button>`;
      const instr = titular ? "Toca una casilla de la cancha para ponerlo ahí. El número de cada casilla es lo que rendiría en ese puesto."
        : `Ahora la banca. Suplente ${eq.banca.length + 1} de ${TAM_BANCA}.`;
      // Pokémon con formas (Rotom): se elige la forma antes de ponerlo
      const baseF = POR_ID.get(oferta.base || oferta.id);
      const formas = baseF?.formas ? [baseF.id, ...baseF.formas].map((i) => POR_ID.get(i)).filter(Boolean) : [];
      const elegirForma = formas.length ? `<div class="formas-el"><span>Forma</span>${formas.map((f) =>
        `<button class="forma-btn ${f.id === oferta.id ? "on" : ""}" data-forma="${f.id}" title="${esc(f.n)}">${img(f)}</button>`).join("")}</div>` : "";
      const mejorCasilla = () => libres(eq).reduce((m, i) => (m < 0 || ratingEn(oferta, eq.casillas[i], pie(oferta)) > ratingEn(oferta, eq.casillas[m], pie(oferta)) ? i : m), -1);
      const crono = cronometro(() => { const i = mejorCasilla(); if (i >= 0) colocar(eq, i, oferta); else aBanca(eq, oferta); listo(true); });
      pantalla(`${encabezado}${crono}<div class="draft"><div>${canchaHTML(eq, { oferta, clic: titular })}${bancaHTML(eq)}</div>
        <div><h2>${esc(eq.nombre)} ${botonAyuda()}</h2><p class="sub">${instr}</p>${elegirForma}${fichaHTML(oferta, { botones })}</div></div>`);
      $$("[data-forma]").forEach((b) => (b.onclick = () => {
        oferta = eq.pend = evolucionarA(oferta, POR_ID.get(+b.dataset.forma)); guardar?.(); render();
      }));
      $$("[data-slot]").forEach((b) => (b.onclick = () => { colocar(eq, +b.dataset.slot, oferta); listo(); }));
      const bb = $("#banca");
      if (bb) bb.onclick = () => { aBanca(eq, oferta); listo(); };
      const bc = $("#cambiar");
      if (bc) bc.onclick = () => { if (eq.rerolls > 0) { eq.rerolls--; oferta = eq.pend = nuevaOferta(POOL, eq, usados, rngDe); EST.ofrecidos([oferta]); guardar?.(); render(); } };
      if (GUIA) {
        const puestos = eq.casillas.filter((c) => c.jug).length;
        const mejor = mejorCasilla();
        if (!titular) guia("#banca", "¡Ya tienes a los once! Ahora suma suplentes para hacer cambios en el partido.", { clave: "banca" });
        else if (puestos <= 1 && mejor >= 0) guia(`[data-slot="${mejor}"]`, "Toca una casilla para ponerlo ahí. El número es lo que rinde en ese puesto. Aquí rinde más.", { clave: "casilla" });
        else if (puestos === 2 && bc && !bc.disabled) guia("#cambiar", "¿No te convence? Cámbialo por otro. Tienes pocos cambios, úsalos bien.", { clave: "cambiar", boton: "Entendido" });
      }
    };
    render();
  });
}

async function draftCompletoUI(eq, usados, rngDe, encabezado, guardar = null, limite = 0, antes = null) {
  while (!draftCompleto(eq)) { antes?.(); await turnoDraft(eq, usados, rngDe, encabezado, guardar, limite); }
}

// ---------- Objetos ----------
// Objetos sobre la formación. Se arrastran (o se tocan) a un jugador y la ficha muestra cómo le cambian las stats.
// Un objeto por jugador y cada objeto una sola vez. Arrastrar de un jugador a otro lo mueve. Soltarlo en la lista lo saca.
function asignarObjetos(eq, inventario, titulo = "Reparte tus objetos") {
  return new Promise((res) => {
    let selObj = null, vista = null, arrastrando = null;   // vista = [casilla, objeto] para la vista previa
    let selJug = eq.casillas.findIndex((c) => c.jug?.obj);
    if (selJug < 0) selJug = eq.casillas.findIndex((c) => c.rol !== "POR");
    const dueno = (o) => eq.casillas.findIndex((c) => c.jug?.obj === o);
    const poner = (i, o) => {
      const c = eq.casillas[i], antes = c.jug.obj, de = dueno(o);
      if (de >= 0 && de !== i) eq.casillas[de].jug.obj = antes || null;   // si venía de otro jugador, intercambian
      c.jug.obj = o; selJug = i; selObj = null;
    };
    const conBono = (p, o, rol) => Object.fromEntries(ATRIBUTOS.map((k) => [k, Math.min(99, p.a[k] + bonoObj(o, k, p, rol))]));
    const rindeCon = (c, o) => Math.min(99, ratingEn(c.jug.p, c, c.jug.perfil) + (o ? ajuste(conBono(c.jug.p, o, c.rol), c.rol) - ajuste(c.jug.p.a, c.rol) : 0));
    const fichaJug = () => {
      const i = vista ? vista[0] : selJug, c = eq.casillas[i];
      if (!c?.jug) return `<p class="sub">Toca a un jugador para ver sus stats.</p>`;
      const o = vista ? vista[1] : c.jug.obj, p = c.jug.p, a2 = conBono(p, o, c.rol);
      const r0 = ratingEn(p, c, c.jug.perfil), r1 = rindeCon(c, o);
      const filas = ATRIBUTOS.map((k) => {
        const d = a2[k] - p.a[k];
        return `<div class="at" title="${ATRIB_ES[k]}"><b>${k}</b><div class="barra"><i style="width:${p.a[k]}%;background:${colorAt(p.a[k])}"></i>${d ? `<i class="extra" style="left:${p.a[k]}%;width:${d}%"></i>` : ""}</div><span>${a2[k]}${d ? ` <small class="mejora">+${d}</small>` : ""}</span></div>`;
      }).join("");
      return `<div class="obj-ficha-cab">${img(p)}<div><b>${c.etq} · ${esc(nombreCorto(p))}</b>
        <div class="obj-rinde">Rinde <b>${r0}</b>${r1 !== r0 ? ` → <b class="${r1 > r0 ? "mejora" : "empeora"}">${r1}</b>` : ""} en ${c.etq}</div>
        <div class="nota">${o ? `${iconoObjeto(o)} ${esc(OBJETOS[o].n)} · ${esc(OBJETOS[o].efecto)}` : "Sin objeto"}</div></div></div>
        <div class="attrs">${filas}</div>`;
    };
    const verFicha = () => { const f = $("#obj-ficha"); if (f) f.innerHTML = fichaJug(); };
    const render = () => {
      const slots = eq.casillas.map((c, i) => {
        const j = c.jug, o = j.obj, r = rindeCon(c, o);
        const ideal = selObj && OBJETOS[selObj].ideal.includes(c.rol) && (!OBJETOS[selObj].soloEvo || puedeEvolucionar(c.jug?.p));
        return `<button class="slot ed obj-slot ${selJug === i ? "sel" : ""} ${ideal ? "ideal" : ""}" style="left:${c.x}%;bottom:${(8 + c.y * 0.84).toFixed(1)}%" data-slot="${i}">
          ${img(j.p)}${o ? `<span class="obj-en" draggable="true" data-arr="${o}" title="${esc(OBJETOS[o].n)}">${iconoObjeto(o)}</span>` : ""}<div class="base" style="background:var(--a)"></div>
          <span class="etq">${esc(nombreCorto(j.p))}</span><span class="num ${r >= 80 ? "alto" : ""}">${c.etq} ${r}</span></button>`;
      }).join("");
      const lista = inventario.map((o) => {
        const d = dueno(o);
        return `<button class="obj-chip ${selObj === o ? "sel" : ""} ${d >= 0 ? "usado" : ""}" draggable="true" data-arr="${o}" data-obj="${o}">
          ${iconoObjeto(o)}<span><b>${esc(OBJETOS[o].n)}</b><small>${esc(OBJETOS[o].efecto)}</small></span>
          <em>${d >= 0 ? `en ${esc(nombreCorto(eq.casillas[d].jug.p))}` : "Libre"}</em></button>`;
      }).join("");
      pantalla(`<h2 class="obj-titulo">${titulo}</h2><p class="sub obj-sub">Arrastra un objeto a un jugador, o tócalo y después toca al jugador. Si lo sueltas en la lista, se lo sacas.</p>
        <div class="obj-editor"><div class="cancha obj-cancha">${LINEAS_CANCHA}${slots}</div>
        <div class="obj-lado"><div class="carta obj-lista" id="obj-lista"><h3>Objetos</h3>${lista}</div>
        <div class="carta obj-ficha" id="obj-ficha">${fichaJug()}</div>
        <div class="fila"><button class="btn sec" id="obj-auto">Repartir solo</button><button class="btn acento" id="ok">Listo</button></div></div></div>`);
      // Tocar
      $$("[data-obj]").forEach((b) => (b.onclick = () => { selObj = selObj === b.dataset.obj ? null : b.dataset.obj; render(); }));
      $$("[data-slot]").forEach((b) => {
        const i = +b.dataset.slot;
        b.onclick = () => { if (selObj) poner(i, selObj); else selJug = i; vista = null; render(); };
        b.onmouseenter = () => { if (selObj) { vista = [i, selObj]; verFicha(); } };
        b.onmouseleave = () => { if (vista) { vista = null; verFicha(); } };
        // Soltar sobre un jugador
        b.ondragover = (e) => { e.preventDefault(); b.classList.add("encima"); if (arrastrando && vista?.[0] !== i) { vista = [i, arrastrando]; verFicha(); } };
        b.ondragleave = () => { b.classList.remove("encima"); };
        b.ondrop = (e) => { e.preventDefault(); const o = e.dataTransfer.getData("text/plain") || arrastrando; vista = null; arrastrando = null; if (o) { poner(i, o); render(); } };
      });
      $$("[data-arr]").forEach((x) => {
        x.ondragstart = (e) => { e.stopPropagation(); arrastrando = x.dataset.arr; e.dataTransfer.setData("text/plain", x.dataset.arr); e.dataTransfer.effectAllowed = "move"; };
        x.ondragend = () => { arrastrando = null; if (vista) { vista = null; verFicha(); } };
      });
      const zona = $("#obj-lista");
      zona.ondragover = (e) => e.preventDefault();
      zona.ondrop = (e) => {
        e.preventDefault();
        const d = dueno(e.dataTransfer.getData("text/plain") || arrastrando);
        if (d >= 0) { eq.casillas[d].jug.obj = null; selJug = d; }
        vista = null; arrastrando = null; render();
      };
      $("#obj-auto").onclick = () => { autoAsignar(eq, inventario); selObj = null; render(); };
      $("#ok").onclick = () => res();
    };
    render();
  });
}

// ---------- Previa y partido ----------
// Capitán por defecto: el que mejor rinde en su puesto (sin contar al arquero)
function capitanPorDefecto(eq) {
  if (eq.capitan != null && eq.casillas[eq.capitan]?.jug) return;
  let mejor = -1, r = -1;
  eq.casillas.forEach((c, i) => { if (c.jug && c.rol !== "POR") { const v = ratingEn(c.jug.p, c, c.jug.perfil); if (v > r) { r = v; mejor = i; } } });
  eq.capitan = mejor;
}
const sinergiaEevee = (eq) => { const n = eq.casillas.filter((c) => c.jug && esEevee(c.jug.p)).length; return n ? `<span class="chip eevee">✨ Sinergia Eevee ×${n} · +${Math.min(8, 2 * n)} a cada una</span>` : ""; };

function prePartido(A, B, { titulo = "Previa del partido", boton = "Jugar el partido", extra = "", onObjetos = null, fijo = false, cambios = false } = {}) {
  capitanPorDefecto(A); capitanPorDefecto(B);
  MUS.tocar([MUS.pistaPueblo(B.ciudad || A.ciudad), "previa"]);
  return new Promise((res) => {
    // Tu equipo es el que no es un club de la CPU. Puede jugar de local (A) o de visita (B, en la Liga Bebé).
    const yo = fijo ? null : !A.ciudad ? A : !B.ciudad ? B : null;
    const otraVez = () => res(prePartido(A, B, { titulo, boton, extra, onObjetos, fijo, cambios }));
    const lado = (E, esA) => {
      const mio = E === yo, v = valoracion(E);
      const cap = E.casillas[E.capitan]?.jug;
      const botones = mio ? `<div class="fila pre-botones"><button class="btn sec" id="cap">${cap ? img(cap.p) : ""}<span>Capitán <b>${cap ? esc(nombreCorto(cap.p)) : "—"}</b> <small>+3 a todo</small></span></button>
        ${cambios && E.banca.length ? `<button class="btn sec" id="hacer-c">🔁 Cambios</button>` : ""}</div>` : "";
      const sub = E.ciudad ? procedencia(E) : fijo ? (esA ? "Local" : "Visita") : mio ? (esA ? "Tu club" : "Tu club · de visita") : "Rival";
      const nombre = mio ? `<span id="nom-eq">${esc(E.nombre)}</span><button class="lapiz" id="ren-eq" title="Cambiar el nombre del equipo" aria-label="Cambiar el nombre del equipo">✏️</button>` : esc(E.nombre);
      return `<div><h3 class="marca-a"${esA ? "" : ` style="border-color:var(--b)"`}>${nombre} · ${E.formacion} · rating ${v.TOTAL}${(yo ? mio : esA) ? ` ${botonAyuda()}` : ""}</h3>
        <p class="sub pre-sub">${sub}${E.lider ? ` · <span class="chip leg">Club de gimnasio · DT ${esc(E.lider.n)}, tipo ${TIPOS_ES[E.lider.t]}</span>` : ""} ${sinergiaEevee(E)}</p>
        ${canchaHTML(E, esA ? {} : { colorBase: "var(--b)" })}${bancaHTML(E)}${botones}</div>`;
    };
    pantalla(`<h2>${titulo}</h2>${extra}
      <div class="vs">${lado(A, true)}${lado(B, false)}</div>
      <div class="fila" style="margin-top:16px">${onObjetos ? `<button class="btn sec" id="obj">Ordenar objetos</button>` : ""}<button class="btn acento" id="ok">${boton}</button></div>`);
    coloresPartido(A, B);
    $("#ok").onclick = () => res();
    if (yo) $("#ren-eq").onclick = () => {
      const h = $("#nom-eq");
      h.innerHTML = `<input id="in-eq" maxlength="30" value="${esc(yo.nombre)}" aria-label="Nombre del equipo">`;
      $("#ren-eq").style.display = "none";
      const inp = $("#in-eq"); inp.focus(); inp.select();
      let hecho = false;
      const fin = () => { if (hecho) return; hecho = true; const v = inp.value.trim().slice(0, 30); if (v) yo.nombre = v; otraVez(); };
      inp.onkeydown = (e) => { if (e.key === "Enter") fin(); if (e.key === "Escape") { inp.value = yo.nombre; fin(); } };
      inp.onblur = fin;
    };
    const color = yo === B ? "var(--b)" : "var(--a)";
    if (yo) $("#cap").onclick = async () => { await editarEquipo(yo, "capitan", color); otraVez(); };
    if ($("#hacer-c")) $("#hacer-c").onclick = async () => { await editarEquipo(yo, "cambios", color); otraVez(); };
    if (onObjetos) $("#obj").onclick = async () => { await onObjetos(); otraVez(); };
    if (yo && GUIA) {
      if (!GUIA.vistos.has("capitan")) guia("#cap", "Elige a tu capitán. Juega con +3 en todo.", { clave: "capitan", boton: "Siguiente", alBoton: () => guia("#ok", "Todo listo. ¡A jugar!", { clave: "jugar" }) });
      else guia("#ok", "Todo listo. ¡A jugar!", { clave: "jugar" });
    }
  });
}

const minutoNum = (m) => (m ? m.split("+").reduce((s, x) => s + +x, 0) : null);

// Posición en la mini cancha. A ataca hacia la derecha y B hacia la izquierda.
const posMini = (lado, c) => (lado === "A" ? [4 + c.y * 0.72, 9 + c.x * 0.82] : [96 - c.y * 0.72, 91 - c.x * 0.82]);

// Líneas de la mini cancha (viewBox 240×100, igual que su proporción): áreas, medialunas, córners y arcos con malla
const LINEAS_MINI = (() => {
  const d = [];
  d.push(`<rect x="6" y="5" width="228" height="90"/><path d="M120 5V95"/><circle cx="120" cy="50" r="13"/>`);
  for (const [s, x0] of [[1, 6], [-1, 234]]) {
    const X = (dx) => x0 + s * dx;
    d.push(`<path d="M${X(0)} 25H${X(27)}V75H${X(0)}"/><path d="M${X(0)} 38H${X(9)}V62H${X(0)}"/>`);
    d.push(`<path d="M${X(27)} 40.6A13 13 0 0 ${s > 0 ? 1 : 0} ${X(27)} 59.4"/>`);
    d.push(`<path d="M${X(0)} 7.5A2.5 2.5 0 0 ${s > 0 ? 0 : 1} ${X(2.5)} 5M${X(0)} 92.5A2.5 2.5 0 0 ${s > 0 ? 1 : 0} ${X(2.5)} 95"/>`);
  }
  const punto = (x, y) => `<circle cx="${x}" cy="${y}" r="0.9" fill="#fff" stroke="none"/>`;
  const arco = (x) => `<rect x="${x}" y="43" width="4.5" height="14" fill="url(#malla)" stroke="#fff" stroke-width=".7"/>`;
  return `<svg class="lineas-mini" viewBox="0 0 240 100" aria-hidden="true">
    <defs><pattern id="malla" width="1.4" height="1.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H1.4M0 0V1.4" stroke="#fff" stroke-width=".25" opacity=".85"/></pattern></defs>
    <g fill="none" stroke="rgba(255,255,255,.85)" stroke-width=".6">${d.join("")}</g>
    ${punto(120, 50)}${punto(24, 50)}${punto(216, 50)}${arco(1.5)}${arco(234)}</svg>`;
})();

function miniCancha(A, B) {
  const jug = (eq, lado) => eq.casillas.map((c, i) => {
    const [x, y] = posMini(lado, c);
    const ln = c.rol === "POR" ? "POR" : c.linea || (c.y < 33 ? "DEF" : c.y < 66 ? "MED" : "ATA");
    return `<div class="mj ${lado}${c.rol === "POR" ? " por" : ""}" data-l="${lado}" data-i="${i}" data-ln="${ln}" data-u="${c.y}" data-rl="${c.rol}" style="left:${x}%;top:${y}%" data-x="${x}" data-y="${y}">
      ${img(c.jug.p)}${eq.capitan === i ? `<span class="cap">C</span>` : ""}<div class="sb" style="background:var(--${lado.toLowerCase()})"></div></div>`;
  }).join("");
  // Pasto con distintos cortes (rayas verticales, horizontales o a cuadros) y la cancha pintada completa
  const pasto = ["pasto-v", "pasto-h", "pasto-c"][Math.floor(Math.random() * 3)];
  return `<div class="mini ${pasto}" id="mini">${LINEAS_MINI}
    ${jug(A, "A")}${jug(B, "B")}<div class="bal" id="bal" style="left:50%;top:50%"></div></div>`;
}

// Mueve la mini cancha según la línea del relato que se está leyendo.
// lineas son las que se van a mostrar. Lo que el relato no cuenta (jugadas sin peligro, cambios con "Solo goles")
// igual se anima cuando el reloj pasa por ese minuto, para que la pelota no quede pegada a un jugador.
function animador(res, A, B, lineas = res.lineas) {
  const mini = $("#mini"), bal = $("#bal");
  // Un mapa por equipo, así dos Pokémon iguales en equipos distintos no se confunden
  const mapa = { A: new Map(), B: new Map() };
  for (const [eq, lado] of [[A, "A"], [B, "B"]]) {
    eq.casillas.forEach((c, i) => mapa[lado].set(c.jug.p, mini.querySelector(`.mj[data-l="${lado}"][data-i="${i}"]`)));
  }
  const todos = () => [...mapa.A.values(), ...mapa.B.values()];
  let evActual = null;
  const vel = () => Math.max(1, CONFIG.velocidad || 1);
  let tiene = null;   // { el, lado } quien lleva la pelota
  // Cada línea (defensa, medio y ataque) tiene su propio movimiento, como en un manager 2D.
  // Los dos equipos se juntan alrededor de la pelota. El que ataca se abre y sube, el que defiende se cierra
  // y queda entre la pelota y su arco. El más cercano presiona. El arquero casi no se mueve. Los que están en la jugada (.on) no.
  // Movimiento continuo. Cada jugador tiene un destino (_tx, _ty) y un bucle por cuadro lo acerca de a poco,
  // con velocidad propia de su línea y un tope de rapidez, así nadie salta de un lado a otro.
  let bx = 50, by = 50;
  todos().forEach((el) => { el._x = el._tx = +el.dataset.x; el._y = el._ty = +el.dataset.y; });
  const cur = (el) => [el._x ?? +el.dataset.x, el._y ?? +el.dataset.y];
  const dest = (el) => [el._tx ?? +el.dataset.x, el._ty ?? +el.dataset.y];
  const meta = (el, x, y) => { el._tx = Math.max(3, Math.min(97, x)); el._ty = Math.max(7, Math.min(93, y)); };
  const aMini = (L, u) => (L === "A" ? 4 + u * .92 : 96 - u * .92);
  // w = cuánto sigue la línea a la pelota a lo largo, wy = a lo ancho, tope = hasta dónde sube atacando y defendiendo
  const LINEAS = {
    DEF: { w: .8, wy: .55, ata: 58, def: 42 },
    MED: { w: .92, wy: .7, ata: 84, def: 64 },
    ATA: { w: .75, wy: .5, ata: 93, def: 74 },
  };
  const bloque = () => {
    const conPelota = tiene?.lado || null;
    for (const L of ["A", "B"]) {
      const ataca = conPelota === L, defiende = conPelota && !ataca;
      const bu = L === "A" ? (bx - 4) / .92 : (96 - bx) / .92;   // la pelota medida desde el arco propio (0 a 100)
      const s = ataca ? .6 : .48, sy = ataca ? .85 : .62;
      // Los dos que presionan: el más cercano va a la pelota y el segundo cierra
      const libres = [...mapa[L].values()].filter((el) => !el.classList.contains("por") && !el.classList.contains("on"));
      const presion = defiende ? libres.map((el) => [el, Math.hypot(cur(el)[0] - bx, cur(el)[1] - by)]).sort((a, b) => a[1] - b[1]).slice(0, 2).map((x) => x[0]) : [];
      mapa[L].forEach((el, id) => {
        if (el.classList.contains("on") || tiene?.el === el) return;   // el que lleva la pelota la maneja él
        const ln = el.dataset.ln, u0 = +el.dataset.u, y0 = +el.dataset.y;
        let u, y;
        if (ln === "POR") {
          u = Math.max(2, Math.min(9, 4 + (bu - 50) * .06));
          y = 50 + (by - 50) * .25;
        } else {
          const P = LINEAS[ln] || LINEAS.MED;
          const meta = bu + (u0 - 50) * s + (ataca ? 4 : -6);
          u = u0 + (meta - u0) * P.w;
          if (ln === "DEF" && !ataca) u = Math.min(u, Math.max(4, bu - 3));   // la defensa queda entre la pelota y su arco
          if (ataca && el.dataset.rl === "LAT" && bu > 55) u += 6;          // los laterales pasan al ataque
          // Los de arriba no bajan hasta el área propia. El 9 se queda cerca de la mitad esperando el contragolpe.
          u = Math.max(ln === "ATA" ? (el.dataset.rl === "DC" ? 44 : 30) : 4, Math.min(ataca ? P.ata : P.def, u));
          const metaY = by + (y0 - 50) * sy;
          y = y0 + (metaY - y0) * P.wy;
        }
        let x = aMini(L, u);
        const i = presion.indexOf(el);
        if (i >= 0) { const k = i === 0 ? .65 : .3; x += (bx - x) * k; y += (by - y) * k; }
        meta(el, x, y);
      });
    }
    separar();
  };
  // Los sprites son grandes. Si dos destinos quedan muy encima se empujan un poco, así no se tapan.
  const separar = () => {
    const ls = todos().filter((el) => !el.classList.contains("on") && tiene?.el !== el);
    for (let vuelta = 0; vuelta < 2; vuelta++) for (let a = 0; a < ls.length; a++) for (let b = a + 1; b < ls.length; b++) {
      const p = ls[a], q = ls[b];
      const dx = (q._tx - p._tx) / 5.5, dy = (q._ty - p._ty) / 12, d = Math.hypot(dx, dy);
      if (d >= 1) continue;
      const f = (1 - d) / 2, ux = d ? dx / d : 1, uy = d ? dy / d : 0;
      meta(p, p._tx - ux * f * 5.5, p._ty - uy * f * 12); meta(q, q._tx + ux * f * 5.5, q._ty + uy * f * 12);
    }
  };
  // Bucle por cuadro. Cada línea con su ritmo: la defensa reacciona más lenta, los de arriba pican rápido.
  const RITMO = { POR: [1.6, 9], DEF: [2, 13], MED: [2.6, 15], ATA: [3.2, 17] };   // [suavidad, tope en % por segundo]
  let bdx = 50, bdy = 50, antes = performance.now();
  const cuadro = (ahora) => {
    if (!mini.isConnected) return;
    const dt = Math.min(.1, (ahora - antes) / 1000) * vel(); antes = ahora;
    const t = ahora / 1000 * vel();
    for (const el of todos()) {
      const on = el.classList.contains("on");
      const [r, tope] = on ? [5, 30] : RITMO[el.dataset.ln] || RITMO.MED;
      // Un poco de vida propia, suave y distinta para cada uno
      const fase = +el.dataset.i * 1.9 + (el.dataset.l === "A" ? 0 : 4.1);
      const nx = on ? 0 : Math.sin(t * .7 + fase) * .9, ny = on ? 0 : Math.cos(t * .55 + fase * 1.3) * 1.4;
      let dx = (el._tx + nx - el._x) * (1 - Math.exp(-r * dt)), dy = (el._ty + ny - el._y) * (1 - Math.exp(-r * dt));
      const v = Math.hypot(dx, dy * .42), max = tope * dt;
      if (v > max) { dx *= max / v; dy *= max / v; }
      el._x += dx; el._y += dy;
      el.style.left = `${el._x}%`; el.style.top = `${el._y}%`;
      el.classList.toggle("trota", !on && v / Math.max(dt, .001) > 6);
    }
    // La pelota va a los pies del que la lleva, o hacia donde la mandaron
    const [tx, ty] = tiene?.el ? [tiene.el._x + (tiene.lado === "A" ? 1.2 : -1.2), tiene.el._y + 3] : [bx, by];
    const kb = 1 - Math.exp(-(tiene ? 14 : 6) * dt);
    bdx += (tx - bdx) * kb; bdy += (ty - bdy) * kb;
    bal.style.left = `${bdx}%`; bal.style.top = `${bdy}%`;
    requestAnimationFrame(cuadro);
  };
  requestAnimationFrame(cuadro);
  const pelota = (x, y) => { bx = x; by = y; bloque(); };
  const reset = () => { todos().forEach((el) => el.classList.remove("on", "corre")); bloque(); };
  const avanzar = (el, dx) => { if (!el) return; el.classList.add("on"); meta(el, dest(el)[0] + dx, dest(el)[1]); };
  // Lleva al jugador a una zona de la cancha. Un defensa que va a rematar primero sube hasta el borde del área.
  const ir = (el, xMin, dir, y = null) => {
    if (!el) return;
    el.classList.add("on", "corre");
    const x = dest(el)[0], mx = dir > 0 ? Math.max(x + 6, xMin) : Math.min(x - 6, 100 - xMin);
    meta(el, mx, y ?? dest(el)[1]);
  };
  const anima = (el, cls, ms = 700) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); };
  const otro = (L) => (L === "A" ? "B" : "A");

  // Cambios. Se aplican una sola vez, se vean o no en el relato.
  const claveCambio = (l) => `${l.lado}|${l.m}|${l.sale?.id}|${l.entra?.id}`;
  const hechos = new Set();
  const cambiar = (l, suave = true) => {
    const k = claveCambio(l);
    if (hechos.has(k)) return;
    hechos.add(k);
    const m = mapa[l.lado] || mapa.A, el = m.get(l.sale);
    if (!el) return;
    m.delete(l.sale); m.set(l.entra, el);
    if (!suave) { el.querySelector("img").src = urlSprite(l.entra); return; }
    // Juego detenido. Todos vuelven a su puesto, la pelota al medio y el que sale da paso al que entra.
    reset(); evActual = null; tiene = null; pelota(50, 50);
    // Cartel del cuarto árbitro con quién entra y quién sale
    mini.querySelector(".cartel-c")?.remove();
    const c = document.createElement("div");
    c.className = "cartel-c"; c.style.setProperty("--c", `var(--${(l.lado || "A").toLowerCase()})`);
    c.innerHTML = `<div class="cc-top"><span><em>Cambio</em> · ${esc(l.lado === "B" ? B.nombre : A.nombre)}</span><b>${l.m ?? ""}'</b></div>
      <div class="cc-f in"><i></i>${img(l.entra)}<span>${esc(nomPartido(l.entra))}</span></div>
      <div class="cc-f out"><i></i>${img(l.sale)}<span>${esc(nomPartido(l.sale))}</span></div>`;
    mini.appendChild(c);
    setTimeout(() => { c.classList.add("fuera"); setTimeout(() => c.remove(), 320); }, 2300 / vel());
    el.classList.remove("cambio", "sale-c", "entra-c"); void el.offsetWidth; el.classList.add("sale-c");
    setTimeout(() => {
      el.querySelector("img").src = urlSprite(l.entra);
      el.classList.remove("sale-c"); void el.offsetWidth; el.classList.add("entra-c");
      setTimeout(() => el.classList.remove("entra-c"), 900);
      el.querySelector(".marca-c")?.remove();
      el.insertAdjacentHTML("beforeend", `<span class="marca-c" title="Entró"></span>`);
      setTimeout(() => el.querySelector(".marca-c")?.remove(), 9000 / vel());
    }, 420);
  };
  // Cambios y jugadas que no salen en el relato. Se rearman si el partido cambia (Ranked, después de cada ocasión).
  let cambiosOcultos = [], ocultosPorMin = new Map();
  const preparar = (lineas) => {
    const mostrados = new Set(lineas.filter((l) => l.sale && l.entra).map(claveCambio));
    cambiosOcultos = res.lineas.filter((l) => l.sale && l.entra && !mostrados.has(claveCambio(l)))
      .map((l) => [l.m === "ET" ? 45 : minutoNum(l.m), l]);
    const evVistos = new Set(lineas.map((l) => l.ev).filter((x) => x !== null && x !== undefined));
    ocultosPorMin = new Map();
    res.eventos.forEach((ev, i) => {
      if (evVistos.has(i)) return;
      const m = minutoNum(ev.min);
      if (!ocultosPorMin.has(m)) ocultosPorMin.set(m, []);
      ocultosPorMin.get(m).push(ev);
    });
  };
  preparar(lineas);

  // Pases. Solo es dibujo, no toca el motor. Usa su propio sorteo, igual en todos los dispositivos.
  let h = (res.eventos.length * 7919 + res.goles[0] * 31 + res.goles[1]) >>> 0;
  const azar = () => ((h = (Math.imul(h, 1103515245) + 12345) >>> 0) / 4294967296);
  let turno = 0;
  // La pelota llega a los pies del jugador, después de que el bloque se acomoda
  const dar = (el, lado) => {
    if (!el) return;
    tiene = { el, lado };
    pelota(...dest(el));
  };
  const arquero = (L) => [...mapa[L].values()].find((e) => e.classList.contains("por"));
  // Compañero para el pase. Prefiere a alguien cerca y más adelante, casi nunca al arquero.
  const companero = (el, lado, haciaArco = true) => {
    const dir = lado === "A" ? 1 : -1, [x0, y0] = cur(el);
    const cands = [...mapa[lado].values()].filter((o) => o !== el && !o.classList.contains("por"));
    if (!cands.length) return null;
    const peso = cands.map((o) => {
      const [ox, oy] = cur(o), dx = (ox - x0) * dir, d = Math.hypot(ox - x0, oy - y0);
      return Math.max(.05, (haciaArco ? 1 + Math.max(-.5, Math.min(1.5, dx / 15)) : 1) * Math.max(.1, 1 - d / 55));
    });
    let r = azar() * peso.reduce((x, y) => x + y, 0);
    for (let i = 0; i < cands.length; i++) if ((r -= peso[i]) <= 0) return cands[i];
    return cands[cands.length - 1];
  };
  const pase = () => {
    if (!tiene) return;
    const o = companero(tiene.el, tiene.lado);
    if (o) dar(o, tiene.lado);
  };
  // Cadena de pases que termina en "final". Cada pase se corta si empieza otra jugada.
  const cadena = (lado, final, n, alTerminar = null) => {
    const t = turno;
    let el = tiene?.lado === lado ? tiene.el : null;
    if (!el) {   // la recupera el que esté más cerca de la pelota
      el = [...mapa[lado].values()].filter((o) => !o.classList.contains("por"))
        .reduce((m, o) => (!m || Math.hypot(cur(o)[0] - bx, cur(o)[1] - by) < Math.hypot(cur(m)[0] - bx, cur(m)[1] - by) ? o : m), null);
    }
    const pasos = [];
    for (let i = 0; i < n && el; i++) { pasos.push(el); el = companero(el, lado); }
    pasos.push(final);
    const paso = 260 / vel();
    pasos.forEach((p, i) => setTimeout(() => {
      if (t !== turno || !p) return;
      if (i === pasos.length - 1) { alTerminar ? alTerminar() : dar(p, lado); }
      else dar(p, lado);
    }, i * paso));
  };

  // Jugada que no sale en el relato. Un par de pases y la recupera el rival.
  const jugadaRapida = (ev) => {
    const crea = mapa[ev.equipo].get(ev.crea), def = mapa[otro(ev.equipo)].get(ev.defiende);
    turno++; reset(); evActual = null;
    const t = turno;
    cadena(ev.equipo, crea, 1, () => {
      if (crea) dar(crea, ev.equipo);
      setTimeout(() => { if (t === turno && def) { dar(def, otro(ev.equipo)); anima(def, "salta", 450); } }, 260 / vel());
    });
  };

  const linea = (l) => {
    turno++;
    if (l.sale && l.entra) return cambiar(l);
    if (l.tipo === "inicio" || l.tipo === "entretiempo") { reset(); pelota(50, 50); tiene = null; evActual = null; return; }
    if (l.ev === null || l.ev === undefined) return;
    const ev = res.eventos[l.ev];
    const dir = ev.equipo === "A" ? 1 : -1;
    if (evActual !== l.ev) { reset(); evActual = l.ev; }
    const at = mapa[ev.equipo], de = mapa[otro(ev.equipo)];
    const crea = at.get(ev.crea), fin = at.get(ev.finaliza), def = de.get(ev.defiende), arq = de.get(ev.arquero);
    const t = turno;
    // Antes de la jugada, dos o tres toques desde atrás hasta el que la crea
    if (l.f === "crea" && crea) cadena(ev.equipo, crea, 1 + Math.floor(azar() * 2), () => { avanzar(crea, 4 * dir); dar(crea, ev.equipo); });
    else if (l.f === "duelo" && fin) {
      ir(fin, 60, dir);   // el duelo ya es en campo rival
      if (def) { def.classList.add("on"); anima(def, "marca"); }
      tiene = { el: fin, lado: ev.equipo };
      pelota(dest(fin)[0] + 3 * dir, dest(fin)[1]);
    }
    else if (l.f === "recupera" && def) {
      def.classList.add("on"); anima(def, "salta"); dar(def, otro(ev.equipo));
      setTimeout(() => { if (t === turno) { def.classList.remove("on"); pase(); } }, 900 / vel());   // sale jugando
    }
    else if (l.f === "pase" && fin) {
      // Su ataque no le hace nada al arquero. Se la toca a un compañero que llega al área.
      const rem = ev.remata ? at.get(ev.remata) : null;
      if (rem) { ir(rem, 70, dir); setTimeout(() => { if (t === turno) dar(rem, ev.equipo); }, 260 / vel()); }
    }
    else if (l.f === "remate" && (ev.remata ? at.get(ev.remata) : fin)) {
      const fin = ev.remata ? at.get(ev.remata) : at.get(ev.finaliza);
      const y = (+fin.dataset.y + 50) / 2;
      ir(fin, 74, dir, y);   // nadie remata desde su campo: primero llega al borde del área
      tiene = null;
      setTimeout(() => { anima(fin, "remata"); pelota(dir > 0 ? 90 : 10, (y + 50) / 2); }, 260);
      // Si se fue afuera, saque de arco del rival
      setTimeout(() => { if (t === turno && arq) { reset(); dar(arq, otro(ev.equipo)); } }, 1500 / vel());
    }
    else if (l.f === "gol") {
      tiene = null;
      pelota(dir > 0 ? 99 : 1, 50);
      if (l.tipo === "gol") {
        const f = document.createElement("div"); f.className = "flash"; f.textContent = "¡GOL!"; mini.appendChild(f); setTimeout(() => f.remove(), 1700);
        mapa[ev.equipo].forEach((el) => anima(el, "festeja", 1600));
        setTimeout(() => { if (t === turno) { reset(); pelota(50, 50); } }, 1800);   // al medio para sacar
      }
    } else if (l.f === "atajada" && arq) {
      arq.classList.add("on"); anima(arq, "ataja"); dar(arq, otro(ev.equipo));
      // El arquero no se queda con la pelota. Saca a un compañero.
      setTimeout(() => { if (t === turno) { arq.classList.remove("on"); reset(); pase(); } }, 1100 / vel());
    }
  };
  // Cada minuto que avanza el reloj. animar=false cuando se saltó al final (solo se ponen los sprites al día).
  linea.minuto = (min, animar = true) => {
    for (const [m, l] of cambiosOcultos) if (m <= min) cambiar(l, animar);
    if (!animar) return;
    const ocultos = ocultosPorMin.get(min);
    if (ocultos) return ocultos.forEach(jugadaRapida);
    // Minutos sin nada: la pelota circula. Si nadie la tiene, saca el arquero del lado donde quedó.
    if (min % 3) return;
    turno++;
    if (!tiene) { const L = bx > 50 ? "B" : "A"; reset(); return dar(arquero(L), L); }
    if (azar() < .12) {   // a veces el rival la corta
      const L = otro(tiene.lado), cerca = [...mapa[L].values()].filter((o) => !o.classList.contains("por"))
        .reduce((m, o) => (!m || Math.hypot(cur(o)[0] - bx, cur(o)[1] - by) < Math.hypot(cur(m)[0] - bx, cur(m)[1] - by) ? o : m), null);
      if (cerca) { dar(cerca, L); anima(cerca, "salta", 450); return; }
    }
    pase();
  };
  linea.actualizar = preparar;
  return linea;
}

// Paneles laterales con las alineaciones y las notas cambiando en vivo (solo en pantallas anchas)
// Media de cada Pokémon. Los titulares en su puesto y los de la banca en su puesto natural.
const mediaPanel = (j) => (j.c ? ratingEn(j.p, j.c, j.perfil) : j.p.aj?.[j.p.r?.[0]] ?? "");
function panelesEnVivo(res, A, B) {
  const pl = res.plantel || [];
  if (!pl.length) return () => {};
  const filas = (L) => pl.map((j, i) => [j, i]).filter(([j]) => j.lado === L);
  for (const [L, eq] of [["A", A], ["B", B]]) {
    const el = document.getElementById(`panel-${L}`);
    if (!el) continue;
    const fila = ([j, i]) => `<div class="pj" data-i="${i}" data-ficha="${regFicha({ p: j.p, perfil: j.perfil }, j.c)}">${img(j.p)}<span class="pj-n"><span class="pj-nom">${j.etq ? `<small>${j.etq}</small> ` : ""}${esc(nomPartido(j.p))}</span><span class="pj-g"></span></span><span class="pj-media" title="Media${j.c ? ` en ${j.etq}` : " en su puesto natural"}">${mediaPanel(j)}</span><i class="pj-f"></i><b class="pj-nota">6.0</b></div>`;
    el.innerHTML = `<h4 style="border-color:var(--${L.toLowerCase()})"><span class="pj-club">${esc(eq.nombre)}</span><span class="pj-prom" id="prom-${L}" title="Nota promedio del equipo">6.0</span></h4>
      <div class="pj-lista">${filas(L).filter(([j]) => j.titular).map(fila).join("")}</div>
      <div class="pj-sub">Banca</div><div class="pj-lista banca-v">${filas(L).filter(([j]) => !j.titular).map(fila).join("")}</div>`;
  }
  const previo = [];
  return (s, l) => {
    // Tanda de penales: debajo de cada alineación, quién patea y si la metió
    if (l?.tipo === "penal" && l.pj) {
      const el = document.getElementById(`panel-${l.lado}`);
      let lista = el?.querySelector(".pj-penales");
      if (el && !lista) { el.insertAdjacentHTML("beforeend", `<div class="pj-sub">Penales</div><div class="pj-penales"></div>`); lista = el.querySelector(".pj-penales"); }
      const cara = retrato(l.pj, l.ok ? "Joyous" : "Crying") || img(l.pj);
      lista?.insertAdjacentHTML("beforeend", `<div class="pen ${l.ok ? "ok" : "no"}"><span class="pen-cara">${cara}</span><span>${esc(nomPartido(l.pj))}</span><b>${l.ok ? "✅" : "❌"}</b></div>`);
    }
    s.forEach((v, i) => {
      if (previo[i] === v) return;
      const el = document.querySelector(`.pj[data-i="${i}"]`);
      if (!el) return;
      const nota = Math.floor(v / 64) / 10, goles = Math.floor(v / 16) % 4, asist = Math.floor(v / 4) % 4, estado = v % 4, antes = previo[i];
      el.querySelector(".pj-g").innerHTML = `${"⚽".repeat(goles)}${"🅰️".repeat(asist)}`;
      const notaEl = el.querySelector(".pj-nota");
      notaEl.textContent = nota.toFixed(1);
      notaEl.className = `pj-nota ${nota >= 7 ? "alta" : nota < 5.5 ? "baja" : ""}`;
      if (antes !== undefined && Math.floor(antes / 64) !== Math.floor(v / 64)) {
        el.classList.remove("sube", "baja-n"); void el.offsetWidth;
        el.classList.add(Math.floor(v / 64) > Math.floor(antes / 64) ? "sube" : "baja-n");
      }
      const est = estado === 1 ? "en" : estado === 2 ? "salio" : "en-banca";
      if (!el.classList.contains(est)) {
        el.classList.remove("en", "salio", "en-banca"); el.classList.add(est);
        const f = el.querySelector(".pj-f");
        const titular = pl[i].titular;
        f.textContent = est === "salio" ? "▼" : est === "en" && !titular ? "▲" : "";
      }
      previo[i] = v;
    });
    // Nota promedio de cada equipo (los que han jugado algo)
    for (const L of ["A", "B"]) {
      const notas = [];
      s.forEach((v, i) => { if (pl[i]?.lado === L && (v % 4 === 1 || v % 4 === 2)) notas.push(Math.floor(v / 64) / 10); });
      const pe = document.getElementById(`prom-${L}`);
      if (pe && notas.length) {
        const m = notas.reduce((a, b) => a + b, 0) / notas.length;
        pe.textContent = m.toFixed(1);
        pe.className = `pj-prom ${m >= 7 ? "alta" : m < 5.8 ? "baja" : ""}`;
      }
    }
  };
}

// etiquetas: texto junto al nombre de cada equipo (por ejemplo las vidas en la Copa en vivo)
// Motes en los partidos. Solo se ven en tu pantalla y solo en tu equipo (el rival no los ve).
// Si la misma especie juega en los dos equipos no se usa el mote, para no confundir.
let MOTES_PARTIDO = null;
function prepararMotes(A, B, mio) {
  MOTES_PARTIDO = null;
  if (mio !== "A" && mio !== "B") return;
  const c = COL.cargar(); if (!c.motes) return;
  const pks = (eq) => [...eq.casillas.filter((x) => x.jug).map((x) => x.jug.p), ...eq.banca.map((b) => b.p)];
  const mios = pks(mio === "A" ? A : B), otros = new Set(pks(mio === "A" ? B : A).map((p) => p.n));
  const mapa = new Map();
  for (const p of mios) { const t = COL.moteDe(c, p.id); if (t && !otros.has(p.n)) mapa.set(p.n, t); }
  if (!mapa.size) return;
  const nombres = [...mapa.keys()].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  // Los nombres de los equipos se protegen para no cambiarles nada
  const clubes = [A.nombre, B.nombre].filter(Boolean).sort((a, b) => b.length - a.length);
  MOTES_PARTIDO = { mapa, clubes, re: new RegExp(`(?<![\\p{L}])(${nombres.join("|")})(?![\\p{L}])`, "gu") };
}
function conMotes(texto) {
  if (!MOTES_PARTIDO || !texto) return texto;
  const { mapa, clubes, re } = MOTES_PARTIDO, guardados = [];
  let t = texto;
  clubes.forEach((cl, i) => { t = t.split(cl).join(`\u0000${i}\u0000`); guardados[i] = cl; });
  t = t.replace(re, (m) => mapa.get(m) ?? m);
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => guardados[+i]);
}
const nomPartido = (p) => conMotes(nombreCorto(p));

// ocasion (Ranked): se llama en cada ocasión clara. Devuelve el partido recalculado con las elecciones, o null.
async function verPartido(res, A, B, { titulo = "", lado = "A", mio = lado, extraFinal = "", etiquetas = null, sync = null, alTerminar = null, ocasion = null, grada = null } = {}) {
  if (sync) CONFIG.velocidad = 1;   // en un duelo los dos parten en x1
  prepararMotes(A, B, mio);
  const esFinal = /^Final/.test(titulo);
  MUS.tocar(esFinal ? ["final", "partido"] : B.lider ? ["partido-lider", "partido"] : "partido");
  const lineas = filtrar(res.lineas, CONFIG.detalle);
  await cargando({ ms: 1700, texto: B.lider ? `Entrando al gimnasio de ${B.ciudad || "la ciudad"}…` : null }).fin;
  pantalla(`<div class="partido-grid"><aside class="panel-eq" id="panel-A"></aside><div class="partido-centro">${titulo ? `<h3>${titulo}</h3>` : ""}
    <div class="tablero"><div class="marcador"><div class="eq marca-a">${esc(A.nombre)}${etiquetas?.A ? ` <span class="etq-eq">${etiquetas.A}</span>` : ""}</div>
      <div><div class="res" id="res">0 - 0</div><div class="reloj" id="reloj">0'</div></div>
      <div class="eq b marca-b">${etiquetas?.B ? `<span class="etq-eq">${etiquetas.B}</span> ` : ""}${esc(B.nombre)}</div></div>${grada ? `<div class="grada" id="grada" hidden></div>` : ""}${miniCancha(A, B)}
    <div class="controles">${[1, 2, 4].map((v) => `<button class="btn sec ${CONFIG.velocidad === v ? "on" : ""}" data-v="${v}">x${v}</button>`).join("")}
      <button class="btn sec" id="saltar" title="Saltar al final">Saltar ⏭</button>
      <button class="btn sec ver-cancha" id="vercancha">${CONFIG.sinCancha ? "Ver cancha" : "Sin cancha"}</button></div></div>
    <div id="fin"></div><div class="relato" id="relato"></div></div><aside class="panel-eq" id="panel-B"></aside></div>`);
  app.classList.add("partido-ancho");
  coloresPartido(A, B);
  const panel = panelesEnVivo(res, A, B);
  if (CONFIG.sinCancha) $("#mini").classList.add("oculta");
  $("#vercancha").onclick = () => {
    CONFIG.sinCancha = !CONFIG.sinCancha; guardarConfig();
    $("#mini").classList.toggle("oculta", CONFIG.sinCancha);
    $("#vercancha").textContent = CONFIG.sinCancha ? "Ver cancha" : "Sin cancha";
  };
  const animar = animador(res, A, B, lineas);
  const ctl = { saltar: false };
  // Grada con los hinchas neutrales que están mirando (Torneo LIVE). Cada uno con su entrenador.
  if (grada) {
    const g = $("#grada");
    grada.escuchar((hinchas) => {
      if (!g.isConnected) return;
      g.hidden = !hinchas.length;
      g.innerHTML = `<span class="grada-tit">${hinchas.length === 1 ? "1 hincha mirando" : `${hinchas.length} hinchas mirando`}</span><div class="grada-gente">${hinchas.map((h) =>
        `<span class="hincha" title="${esc(h.nombre || "")}">${h.dt ? `<img src="${esc(h.dt)}" alt="">` : h.foto ? `<img class="foto" src="${esc(soloEntrenador(h.foto))}" alt="" referrerpolicy="no-referrer">` : `<i>${esc((h.nombre || "?")[0])}</i>`}<small>${nomJ(h.nombre || "", h.uid)}</small></span>`).join("")}</div>`;
    });
  }
  if (sync) {
    // Duelo: cada botón es un voto. Se aplica cuando los dos votan lo mismo.
    $(".controles").insertAdjacentHTML("beforeend", `<span class="voto-info" id="voto-info">La velocidad cambia cuando los dos eligen la misma.</span>`);
    $$("[data-v]").forEach((b) => (b.onclick = () => sync.votar(b.dataset.v)));
    $("#saltar").onclick = () => sync.votar("saltar");
    if (sync.info) $("#voto-info").textContent = sync.info;
    sync.escuchar((mio, suyo, info = null) => {
      $$("[data-v], #saltar").forEach((x) => {
        const v = x.dataset.v || "saltar";
        x.classList.toggle("voto", mio === v); x.classList.toggle("voto-rival", suyo === v);
      });
      $("#voto-info").textContent = info || (suyo && suyo !== mio ? `Tu rival quiere ${suyo === "saltar" ? "saltar al final" : `x${suyo}`}.` : "La velocidad cambia cuando los dos eligen la misma.");
      if (mio && mio === suyo) {
        if (mio === "saltar") ctl.saltar = true;
        else { CONFIG.velocidad = +mio; $$("[data-v]").forEach((x) => x.classList.toggle("on", x.dataset.v === mio)); }
      }
    });
  } else {
    $$("[data-v]").forEach((b) => (b.onclick = () => { CONFIG.velocidad = +b.dataset.v; guardarConfig(); $$("[data-v]").forEach((x) => x.classList.toggle("on", x === b)); }));
    $("#saltar").onclick = () => { ctl.saltar = true; };
  }
  const cont = $("#relato"), resEl = $("#res"), reloj = $("#reloj");
  const goles = { A: 0, B: 0 };
  let relojMin = 0;
  // Panel de la tanda de penales: un punto verde por gol y uno rojo por fallo
  const penal = (lado, ok, pj) => {
    let p = $("#tanda");
    if (!p) {
      p = document.createElement("div"); p.id = "tanda"; p.className = "tanda";
      p.innerHTML = `<div class="fila-p"><b>${esc(A.nombre)}</b><span data-l="A"></span></div><div class="fila-p"><b>${esc(B.nombre)}</b><span data-l="B"></span></div>`;
      $(".tablero .marcador").after(p);
    }
    const punto = document.createElement("i"); punto.className = ok ? "si" : "no";
    const cara = pj && (retrato(pj, ok ? "Joyous" : "Crying") || img(pj));
    if (cara) { punto.className += " cara"; punto.innerHTML = cara; punto.title = nomPartido(pj); }
    p.querySelector(`[data-l="${lado}"]`).appendChild(punto);
  };
  const esperar = async (seg) => {
    let t = seg * 1000;
    while (t > 0 && !ctl.saltar) { await dormir(Math.min(60, t)); t -= 60 * CONFIG.velocidad; }
  };
  for (let i = 0; i < lineas.length; i++) {
    const l = lineas[i];
    if (!cont.isConnected) return new Promise(() => {});   // se fue a otra pantalla: el partido se apaga aquí
    let destino = minutoNum(l.m);
    if (l.tipo === "entretiempo") destino = 45;
    if (l.tipo === "final") destino = 90;
    if (destino !== null) while (relojMin < destino) { relojMin++; reloj.textContent = `${relojMin}'`; animar.minuto(relojMin, !ctl.saltar); await esperar(0.15); }
    if (l.tipo === "gol") { await esperar(1.2); goles[l.lado]++; resEl.textContent = `${goles.A} - ${goles.B}`; }
    const d = document.createElement("div");
    const clase = l.tipo === "marcador" ? "marcador-l" : l.tipo;
    d.className = `lin ${l.lado || ""} ${clase}`;
    const deco = l.tipo === "atajada" ? "🧤✨ " : "";
    const fichaC = l.sale && l.entra ? `<span class="lin-c"><span class="in"><i></i>${img(l.entra)}${esc(nomPartido(l.entra))}</span><span class="out"><i></i>${img(l.sale)}${esc(nomPartido(l.sale))}</span></span>` : "";
    const cara = l.r ? retrato(l.r[0], l.r[1], "ret-lin") : "";
    d.innerHTML = `${l.m !== null && l.tipo !== "marcador" ? `<span class="m">${l.m}'</span>` : ""}${cara}<span>${deco}${esc(conMotes(l.t))}${fichaC}</span>`;
    cont.prepend(d);   // en cascada: lo último siempre arriba
    if (l.s) panel(l.s, l);
    if (l.tipo === "penal" && l.ok !== undefined) penal(l.lado, l.ok, l.pj);
    if (!ctl.saltar) animar(l);
    if (l.tipo === "ocasion" && ocasion) {
      // El partido se detiene. Lo que pasó antes no cambia, así que se sigue desde esta misma línea.
      const nuevo = await ocasion(l);
      if (nuevo) {
        Object.assign(res, nuevo);
        lineas.splice(0, lineas.length, ...filtrar(res.lineas, CONFIG.detalle));
        animar.actualizar(lineas);
      }
      continue;
    }
    await esperar(0.5 + l.t.length / 40);
  }
  if (!cont.isConnected) return new Promise(() => {});
  resEl.textContent = `${res.goles[0]} - ${res.goles[1]}` + (res.penales ? ` (${res.penales[0]}-${res.penales[1]} p)` : "");
  if (res.global) resEl.insertAdjacentHTML("beforeend", `<small class="res-global">Global ${res.global[0]}-${res.global[1]}</small>`);
  reloj.textContent = "Final";
  alTerminar?.();
  const gano = res.ganador === lado;
  MUS.tocar(gano ? (esFinal ? ["campeon", "victoria"] : "victoria") : res.ganador ? "derrota" : "menu", { loop: !gano });
  $$(".controles [data-v], #saltar").forEach((b) => b.remove());
  const [ladoFig, fig] = res.figura;
  const tabla = (L) => `<table class="notas">${res.jugadores.filter(([x]) => x === L).map(([, j]) =>
    `<tr><td>${retrato(j.p, emocionNota(j.nota), "ret-nota") || img(j.p)}</td><td>${j.c.etq} ${esc(nomPartido(j.p))}${j.titular ? "" : " <small>(entró)</small>"}</td>
    <td>${"⚽".repeat(j.goles)}${j.asist ? ` <small>${j.asist} asist.</small>` : ""}</td><td class="nota-n">${Math.max(1, Math.min(10, j.nota)).toFixed(1)}</td></tr>`).join("")}</table>`;
  return new Promise((ok) => {
    $("#fin").innerHTML = `<div class="carta" style="margin-top:14px">
      <div class="fila">${retrato(fig.p, "Inspired", "ret-figura") || img(fig.p, 'style="width:90px;height:90px;object-fit:contain;image-rendering:pixelated"')}
      <div><h3 style="margin:0">Figura del partido</h3><b>${esc(conMotes(fig.n))}</b> (${esc(ladoFig === "A" ? A.nombre : B.nombre)}) · nota ${Math.min(10, fig.nota).toFixed(1)}</div></div>
      ${extraFinal}
      <div class="vs fin-tablas" style="margin-top:12px"><div><h3 class="marca-a">${esc(A.nombre)}</h3>${tabla("A")}</div>
      <div><h3 class="marca-a" style="border-color:var(--b)">${esc(B.nombre)}</h3>${tabla("B")}</div></div>
      <div class="fila" style="margin-top:14px"><button class="btn acento" id="seguir">Continuar</button></div></div>`;
    const filaFin = $("#seguir").parentElement;
    $$("#fin .compartir").forEach((b) => filaFin.prepend(b));   // Compartir y Continuar en la misma fila
    $("#fin").scrollIntoView({ behavior: "smooth", block: "nearest" });
    $("#seguir").onclick = () => ok();
  });
}

// Las insignias nuevas salen como aviso emergente abajo a la derecha cuando su marcador aparece en pantalla
const insigniasHTML = (nuevas) => nuevas.map((k) => `<i class="logro-x" hidden data-k="${k}" data-t="${esc(COL.INSIGNIAS[k][0])}" data-d="${esc(COL.INSIGNIAS[k][1])}"></i>`).join("");
let colaLogros = Promise.resolve();
function popLogro(t, d, k) {
  colaLogros = colaLogros.then(() => new Promise((ok) => {
    const el = document.createElement("div");
    el.className = "logro-pop"; el.setAttribute("role", "status");
    el.innerHTML = `<img class="estrella" src="${COL.iconoInsignia(k)}" alt=""><div><b>Nueva insignia</b><span>${esc(t)}</span><small>${esc(d)}</small></div>`;
    document.body.appendChild(el);
    setTimeout(() => el.classList.add("fuera"), 3600);
    setTimeout(() => { el.remove(); ok(); }, 4100);
  }));
}
new MutationObserver(() => document.querySelectorAll("#app .logro-x").forEach((x) => { popLogro(x.dataset.t, x.dataset.d, x.dataset.k); x.remove(); }))
  .observe(document.getElementById("app"), { childList: true, subtree: true });

// ---------- Amistoso ----------
// Amistoso: contra la CPU o un duelo online con un amigo
async function amistoso() {
  const elegido = await new Promise((ok) => {
    pantalla(`<h2>Amistoso</h2><div class="grid modos" style="margin-top:12px">
      <button class="modo" data-a="cpu">${img(POR_ID.get(25))}<div><b>Contra la CPU</b><span>Draft y partido contra un club al azar.</span></div></button>
      <button class="modo" data-a="online">${img(POR_ID.get(133))}<div><b>Duelo con un amigo</b><span>Crea una sala, comparte el código y jueguen online.</span></div></button></div>`);
    $$("[data-a]").forEach((b) => (b.onclick = () => ok(b.dataset.a)));
  });
  if (elegido === "online") return duelo();
  return amistosoCPU();
}

// ---------- Duelo online ----------
async function duelo(codigoInicial = null) {
  if (!NUBE.nubeActiva()) return pantalla(`<div class="aviso">El juego online no está disponible ahora.</div>`);
  if (!NUBE.sesion() || (NUBE.esInvitado() && !codigoInicial)) {
    // Crear una sala pide cuenta. Para entrar a la sala de un amigo basta con un nombre, aunque se recomienda la cuenta.
    if (!codigoInicial) {
      pantalla(`<h2>Duelo online</h2><div class="aviso" id="d-pide-cuenta">Para crear una sala tienes que iniciar sesión. Así tu amigo sabe contra quién juega.</div>
        <div class="fila"><button class="btn acento" id="d-entrar">Iniciar sesión</button><button class="btn sec" id="d-volver">Volver</button></div>`);
      $("#d-entrar").onclick = () => menuEntrar(); $("#d-volver").onclick = inicio;
      return;
    }
    const nombre = await new Promise((ok) => {
      pantalla(`<h2>Te invitaron a un duelo</h2><div class="vs" id="d-pide-cuenta">
        <div class="carta"><h3>Con tu cuenta <small class="recomendado">Recomendado</small></h3>
          <p class="sub">Guardas tu colección, sales en el ranking y tu amigo ve tu avatar.</p>
          <button class="btn acento" id="d-entrar">Iniciar sesión</button></div>
        <div class="carta"><h3>Como invitado</h3><p class="sub">Juegas sin cuenta, solo con un nombre. No se guarda nada.</p>
          <div class="fila"><input id="d-nom" maxlength="20" placeholder="Tu nombre" value="${esc(CONFIG.nombreInvitado || "")}"><button class="btn sec" id="d-inv">Jugar</button></div></div></div>`);
      $("#d-entrar").onclick = () => menuEntrar();
      const jugar = () => { const n = $("#d-nom").value.trim(); if (n) ok(n.slice(0, 20)); else $("#d-nom").focus(); };
      $("#d-inv").onclick = jugar; $("#d-nom").onkeydown = (e) => { if (e.key === "Enter") jugar(); };
    });
    CONFIG.nombreInvitado = nombre; guardarConfig();
    try { await NUBE.entrarInvitado(nombre); } catch (e) {
      return pantalla(`<div class="aviso">No se pudo entrar como invitado. Prueba iniciando sesión.</div>`);
    }
  }
  let codigo = codigoInicial;
  if (!codigo) {
    codigo = await new Promise((ok) => {
      pantalla(`<h2>Duelo con un amigo</h2>
        <div class="vs"><div class="carta"><h3>Crear sala</h3><p class="sub">Te damos un código para compartir. Cada uno arma su equipo y juegan.</p>
          <button class="btn acento" id="d-crear">Crear sala</button></div>
        <div class="carta"><h3>Unirme con código</h3><p class="sub">Escribe el código que te mandó tu amigo.</p>
          <div class="fila"><input id="d-cod" maxlength="5" placeholder="ABCDE" style="text-transform:uppercase;font-size:20px;letter-spacing:4px;width:9em"><button class="btn acento" id="d-unir">Entrar</button></div>
          <p class="sub" id="d-err" style="color:#c33"></p></div></div>`);
      $("#d-crear").onclick = async () => { $("#d-crear").disabled = true; try { ok(await NUBE.crearSala("normal")); } catch (e) { $("#d-crear").disabled = false; } };
      const unir = async () => {
        const c = $("#d-cod").value.trim().toUpperCase();
        if (c.length !== 5) return;
        const r = await NUBE.unirseSala(c).catch(() => "error");
        if (r === "ok") ok(c);
        else $("#d-err").textContent = r === "llena" ? "Esa sala ya está llena." : r === "no-existe" ? "No existe una sala con ese código." : "No se pudo entrar.";
      };
      $("#d-unir").onclick = unir; $("#d-cod").onkeydown = (e) => { if (e.key === "Enter") unir(); };
    });
  } else {
    const r = await NUBE.unirseSala(codigo).catch(() => "error");
    if (r !== "ok") return pantalla(`<div class="aviso">${r === "llena" ? "Esa sala ya está llena." : "No existe una sala con ese código."}</div><div class="fila"><button class="btn" id="d-volver">Volver al inicio</button></div>`), ($("#d-volver").onclick = inicio);
  }
  fijarRuta(`room/${codigo}`);
  const yoUid = NUBE.sesion().uid;
  let sala = null, esperando = null, irDespues = null;
  const vigias = new Set();   // esperas con tiempo límite (ocasiones de Ranked)
  const quitar = NUBE.escucharSala(codigo, (d) => { sala = d; if (esperando) esperando(d); vigias.forEach((f) => f(d)); });
  const cuandoT = (cond, ms) => new Promise((ok) => {
    if (sala && cond(sala)) return ok(sala);
    const f = (d) => { if (d && cond(d)) { fin(); ok(d); } };
    const t = setTimeout(() => { fin(); ok(null); }, ms);
    const fin = () => { clearTimeout(t); vigias.delete(f); };
    vigias.add(f);
  });
  const cuando = (cond) => new Promise((ok) => { if (sala && cond(sala)) return ok(sala); esperando = (d) => { if (d && cond(d)) { esperando = null; ok(d); } }; });
  const link = `${location.origin}/room/${codigo}`;
  // Sala de espera hasta que entre el amigo
  if (!(sala && sala.invitado)) {
    pantalla(`<h2>Sala ${codigo}</h2><div class="carta sala-espera"><p>Comparte este código o el link con tu amigo.</p>
      <div class="codigo-sala">${codigo}</div><div class="fila" style="justify-content:center"><button class="btn sec" id="d-copiar">Copiar link</button></div>
      <p class="sub">Esperando a que entre tu rival…</p></div><div class="fila"><button class="btn sec" id="d-salir">Salir</button></div>`);
    $("#d-copiar").onclick = () => { navigator.clipboard?.writeText(link); $("#d-copiar").textContent = "¡Copiado!"; };
    $("#d-salir").onclick = () => { quitar(); inicio(); };
    await cuando((d) => !!d.invitado);
  }
  const rival = () => (sala.anfitrion.uid === yoUid ? sala.invitado : sala.anfitrion);
  const soyAnfitrion = sala.anfitrion.uid === yoUid;
  if (sala.modo === "ranked") { temaRanked = true; document.body.classList.add("rk-tema"); aplicarTema(); }
  let eq = null;
  for (;;) {
    // Draft propio (cada uno arma su equipo por separado)
    if (!sala.equipos?.[yoUid]) {
      // Ofertas sacadas de la semilla de la sala y avance guardado: recargar o cambiar de idioma no da otro draft
      const clave = `pfc_duelo_${codigo}_${sala.revancha || 0}`;
      let guardado = null; try { guardado = JSON.parse(localStorage.getItem(clave) || "null"); } catch (e) { /* nada */ }
      if (guardado) eq = guardado;
      else {
        const { nombre, formacion } = await armarEquipo(`Duelo contra ${rival().nombre}`);
        eq = miEntrenador(nuevoEquipo(nombre, formacion));
      }
      const usadosD = new Set(eq.casillas.filter((c) => c.jug).map((c) => c.jug.p.id).concat(eq.banca.map((b) => b.p.id)));
      const rngDe = (e) => derivar(sala.semilla, "oferta", yoUid, e.nOferta, e.banca.length, libres(e).map((i) => e.casillas[i].rol).join());
      await draftCompletoUI(eq, usadosD, rngDe, "", () => { try { localStorage.setItem(clave, JSON.stringify(eq)); } catch (e) { /* sin espacio */ } }, ["aleatorio", "ranked"].includes(sala.modo) ? 25 : 0);
      await NUBE.subirEquipoSala(codigo, JSON.stringify(eq));
      try { localStorage.removeItem(clave); } catch (e) { /* nada */ }
    }
    pantalla(`<h2>Duelo · sala ${codigo}</h2><div class="carta sala-espera"><p>Tu equipo está listo.</p><p class="sub" id="d-esp">Esperando a que ${esc(rival().nombre)} termine su draft…</p></div>
      <div class="fila"><button class="btn sec" id="d-salir2">Salir</button></div>`);
    $("#d-salir2").onclick = () => { quitar(); dejarEsp(); inicio(); };
    // Si el rival dijo que no a la revancha, se avisa en vez de esperar para siempre
    const dejarEsp = NUBE.escucharSala(codigo, (x) => {
      const el = document.getElementById("d-esp");
      if (el && x?.pide?.[`r${(x.revancha || 0) - 1}`]?.[rival().uid] === false) el.textContent = `${rival().nombre} se fue de la sala.`;
    });
    const d = await cuando((x) => x.invitado && x.equipos?.[x.anfitrion.uid] && x.equipos?.[x.invitado.uid]);
    dejarEsp();
    // Los dos usan exactamente los mismos datos y la misma semilla, así ven el mismo partido
    const A = JSON.parse(d.equipos[d.anfitrion.uid]), B = JSON.parse(d.equipos[d.invitado.uid]);
    const lado = soyAnfitrion ? "A" : "B";
    const nRev = d.revancha || 0, r = `r${nRev}`;
    await prePartido(A, B, { titulo: `Duelo · ${d.anfitrion.nombre} vs ${d.invitado.nombre}`, boton: "Estoy listo", fijo: true });
    // El partido parte cuando los dos dicen listo
    await NUBE.marcarSala(codigo, `listos.${r}.${yoUid}`, true);
    pantalla(`<h2>Duelo · sala ${codigo}</h2><div class="carta sala-espera"><p>¡Listo!</p><p class="sub">Esperando a que ${esc(rival().nombre)} diga listo…</p></div>`);
    await cuando((x) => x.listos?.[r]?.[x.anfitrion.uid] && x.listos?.[r]?.[x.invitado.uid]);
    const esRanked = d.modo === "ranked";
    // Ranked: en cada ocasión clara los dos eligen (ataque y arquero) y el partido se recalcula con esas elecciones
    const elecciones = [];
    let res = esRanked ? simular(A, B, derivar(d.semilla, "partido"), { ocasiones: true, elecciones }) : simular(A, B, derivar(d.semilla, "partido"));
    let rk = null, rkPromesa = null, completo = true;
    const eloYo = (soyAnfitrion ? d.anfitrion : d.invitado).elo ?? NUBE.ELO_INICIAL, eloRival = (soyAnfitrion ? d.invitado : d.anfitrion).elo ?? NUBE.ELO_INICIAL;
    const registrarCol = () => {
      const col = COL.cargar();
      registrarPartido(col, res, lado);
      if (res.ganador === lado && d.modo !== "cpu") COL.dar(col, "duelista", []);
      COL.guardar(col);
    };
    let ocasion = null;
    if (esRanked) {
      // Si se sale a mitad, el resultado se cuenta igual la próxima vez que entre a Ranked (con elecciones automáticas)
      guardarPendienteRanked({ codigo, r, lado, eloYo, eloRival, ts: Date.now() });
      const rivalUid = rival().uid;
      let ausente = false;
      ocasion = async (l) => {
        if (!document.body.contains($("#res"))) { completo = false; return null; }   // ya no está mirando el partido
        const n = l.oc, base = `oc.${r}.${n}`, ataco = l.lado === lado;
        const cartel = cartelOcasion(l, ataco);
        const mia = await cartel.elegir(SEG_OCASION);
        cartel.esperando();
        const v = mia || "-", sal = Math.random().toString(36).slice(2, 12);
        try {
          await NUBE.ponerSiFalta(codigo, `${base}.h.${yoUid}`, await huella(`${codigo}|${r}|${n}|${v}|${sal}`));
          const oc = (x) => x.oc?.[r]?.[n] || {};
          // Se espera la huella del rival. Si no llega, juega en automático (y la próxima vez se le espera menos).
          let x = await cuandoT((y) => oc(y).h?.[rivalUid], ausente ? 4000 : 14000);
          if (!x) await NUBE.ponerSiFalta(codigo, `${base}.h.${rivalUid}`, "-");
          ausente = !x;
          await NUBE.ponerSiFalta(codigo, `${base}.r.${yoUid}`, `${v}:${sal}`);
          x = await cuandoT((y) => oc(y).h?.[rivalUid] === "-" || oc(y).r?.[rivalUid], 10000);
          if (!x) await NUBE.ponerSiFalta(codigo, `${base}.r.${rivalUid}`, "-");
          const fin = await cuandoT((y) => [yoUid, rivalUid].every((u) => oc(y).h?.[u] === "-" || oc(y).r?.[u]), 8000) || sala;
          const [eA, eG] = await eleccionesDe(oc(fin), codigo, r, n, l.lado === "A" ? fin.anfitrion.uid : fin.invitado.uid, l.lado === "A" ? fin.invitado.uid : fin.anfitrion.uid);
          elecciones[n] = [eA, eG];
        } catch (e) { elecciones[n] = [null, null]; }
        cartel.cerrar(elecciones[n], ataco);
        return simular(A, B, derivar(d.semilla, "partido"), { ocasiones: true, elecciones });
      };
    } else registrarCol();
    // Velocidad por votación: cambia cuando los dos eligen lo mismo
    let alVoto = null;
    const rivalUid = rival().uid;
    const dejar = NUBE.escucharSala(codigo, (x) => { const v = x?.votos?.[r] || {}; alVoto?.(v[yoUid], v[rivalUid]); });
    const sync = { votar: (v) => NUBE.marcarSala(codigo, `votos.${r}.${yoUid}`, v), escuchar: (cb) => { alVoto = cb; } };
    const [g1, g2] = res.goles, mio = lado === "A" ? A : B;
    const velAntes = CONFIG.velocidad;
    // Ranked: el Elo se registra apenas termina el relato, con el resultado ya final
    const alTerminar = esRanked ? () => {
      if (!completo) return;
      const sR = res.ganador === lado ? 1 : res.ganador ? 0 : 0.5;
      rkPromesa = NUBE.registrarRanked(codigo, NUBE.deltaElo(eloYo, eloRival, sR), sR).catch(() => null)
        .then((x) => { guardarPendienteRanked(null); return x; });
      registrarCol();
    } : null;
    await verPartido(res, A, B, { titulo: esRanked ? "Ranked" : "Duelo online", lado, sync, ocasion, alTerminar,
      extraFinal: esRanked ? "" : enlaceX(`Duelo en Poké FC · ${A.nombre} ${g1} - ${g2} ${B.nombre} ⚽`, mio, "Duelo online", [`${A.nombre} ${g1} - ${g2} ${B.nombre}`]) });
    dejar(); CONFIG.velocidad = velAntes;
    if (esRanked) {
      quitar(); rk = await rkPromesa;
      const [f1, f2] = res.goles;
      return finRanked(rk, `${A.nombre} ${f1} - ${f2} ${B.nombre}`, res.ganador === lado ? "Ganaste" : res.ganador ? "Perdiste" : "Empate");
    }
    let dejarPide = null;
    const otra = await new Promise((ok) => {
      pantalla(`<div class="centrado"><h2>¿Otro partido?</h2>
        <p class="sub">${esc(A.nombre)} ${g1} - ${g2} ${esc(B.nombre)}</p>
        <div class="fila"><button class="btn acento" id="d-rev">Revancha con nuevo draft</button><button class="btn sec" id="d-fin">Salir</button></div>
        <p class="sub" id="d-msg"></p></div>${sugerenciasHTML()}`);
      $$("[data-sug]").forEach((b) => (b.onclick = () => { irDespues = b.dataset.sug; ok(false); }));
      $("#d-rev").onclick = () => ok(true); $("#d-fin").onclick = () => ok(false);
      // Qué quiere el rival: revancha o se fue
      dejarPide = NUBE.escucharSala(codigo, (x) => {
        const el = document.getElementById("d-msg"), v = x?.pide?.[r]?.[rivalUid];
        if (!el) return;
        if ((x?.revancha || 0) > nRev || v === true) { el.innerHTML = `🔥 <b>${esc(rival().nombre)}</b> quiere la revancha.`; $("#d-rev")?.classList.add("latido"); }
        else if (v === false) el.textContent = `${rival().nombre} se fue de la sala.`;
      });
    });
    dejarPide?.();
    NUBE.marcarSala(codigo, `pide.${r}.${yoUid}`, otra).catch(() => {});
    if (!otra) break;
    // El primero que pide revancha reinicia la sala; el otro solo sigue
    if ((sala.revancha || 0) === nRev) await NUBE.revanchaSala(codigo, nRev + 1);
    await cuando((x) => (x.revancha || 0) > nRev);
  }
  quitar(); inicio();
}

// Cola: busca a cualquier persona que esté esperando. Con desconocidos el draft tiene tiempo por elección.
async function colaAleatoria({ ranked = false, elo = 1000 } = {}) {
  if (!NUBE.nubeActiva()) return pantalla(`<div class="aviso">El juego online no está disponible ahora.</div>`);
  if (ranked && !NUBE.usuario()) return ir("ranked");
  if (!NUBE.sesion()) {
    // Sin cuenta también se puede: basta un nombre (se recomienda la cuenta)
    const nombre = await new Promise((ok) => {
      pantalla(`<h2>Rival al azar</h2><div class="vs" id="d-pide-cuenta">
        <div class="carta"><h3>Con tu cuenta <small class="recomendado">Recomendado</small></h3>
          <p class="sub">Guardas tu colección, sales en el ranking y tu rival ve tu avatar.</p>
          <button class="btn acento" id="d-entrar">Iniciar sesión</button></div>
        <div class="carta"><h3>Como invitado</h3><p class="sub">Juegas sin cuenta, solo con un nombre. No se guarda nada.</p>
          <div class="fila"><input id="d-nom" maxlength="20" placeholder="Tu nombre" value="${esc(CONFIG.nombreInvitado || "")}"><button class="btn sec" id="d-inv">Jugar</button></div></div></div>`);
      $("#d-entrar").onclick = () => menuEntrar();
      const jugar = () => { const n = $("#d-nom").value.trim(); if (n) ok(n.slice(0, 20)); else $("#d-nom").focus(); };
      $("#d-inv").onclick = jugar; $("#d-nom").onkeydown = (e) => { if (e.key === "Enter") jugar(); };
    });
    CONFIG.nombreInvitado = nombre; guardarConfig();
    try { await NUBE.entrarInvitado(nombre); } catch (e) {
      return pantalla(`<div class="aviso">No se pudo entrar como invitado. Prueba iniciando sesión.</div>`);
    }
  }
  const t0 = Date.now();
  temaRanked = ranked;
  pantalla(`<h2>${ranked ? "Ranked" : "Rival al azar"}</h2><div class="carta sala-espera cola">${BALON_SVG.replace(`class="balon-esc"`, `class="balon-cola"`).replace(/(<\/ellipse>|<ellipse[^>]*\/>)/, "$1<g class=\"gira\">").replace("</svg>", "</g></svg>")}
    <p><b>${ranked ? "Buscando rival de tu nivel…" : "Buscando rival…"}</b> <span id="cola-t">0:00</span></p>
    <p class="sub">En cuanto aparezca alguien, empieza el draft. Cada elección tiene 25 segundos.</p>
    <div class="fila" style="justify-content:center"><button class="btn sec" id="cola-salir">Salir de la cola</button></div></div>`);
  const tic = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000), el = $("#cola-t"); if (el) el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; else clearInterval(tic); }, 1000);
  const b = NUBE.buscarRival(undefined, { ranked, elo });
  $("#cola-salir").onclick = () => { b.cancelar(); clearInterval(tic); inicio(); };
  let codigo;
  try { codigo = await b.promesa; } catch (e) {
    clearInterval(tic);
    return pantalla(`<div class="aviso">No se pudo entrar a la cola. Prueba de nuevo en un rato.</div><div class="fila"><button class="btn" id="d-volver">Volver al inicio</button></div>`), ($("#d-volver").onclick = inicio);
  }
  clearInterval(tic);
  return duelo(codigo);
}

// ---------- Ranked ----------
// Divisiones por Elo, con la ball de cada una. Todos parten en Poké Ball con 1000.
const DIVISIONES = [[1400, "master", "Master Ball"], [1250, "ultra", "Ultra Ball"], [1100, "super", "Super Ball"], [0, "poke", "Poké Ball"]];
const division = (elo) => DIVISIONES.find(([m]) => elo >= m);
const divisionHTML = (elo, clase = "") => { const [, k, n] = division(elo); return `<span class="division ${clase}">${ball(k, { lineas: false })}<b>${n}</b></span>`; };
// Barra hacia la siguiente división
function progresoDiv(elo) {
  const i = DIVISIONES.findIndex(([m]) => elo >= m);
  if (i === 0) return `<p class="sub">Estás en la división más alta.</p>`;
  const [desde] = DIVISIONES[i], [hasta, , sig] = DIVISIONES[i - 1];
  const pct = Math.max(0, Math.min(100, ((elo - desde) / (hasta - desde)) * 100));
  return `<div class="rk-prog"><i style="width:${pct}%"></i></div><p class="sub">${hasta - elo} puntos para ${sig}</p>`;
}
async function ranked() {
  // Al entrar directo a /ranked, Firebase puede tardar un poco en estar listo
  for (let i = 0; i < 25 && NUBE.nubeActiva() && !NUBE.nubeLista(); i++) await new Promise((ok) => setTimeout(ok, 200));
  if (history.state?.r !== "ranked") return;   // se fue a otra pantalla mientras tanto
  const sesion = NUBE.nubeActiva() && NUBE.usuario();
  pantalla(`<h2 style="text-align:center">Ranked</h2><div class="vs ranked">
      <div class="carta rk-yo" id="rk-yo"><p class="sub">Cargando...</p></div>
      <div class="carta"><h3>Mejores 10</h3><div id="rk-tabla"><p class="sub">Cargando...</p></div></div></div>
    <div class="fila" style="margin-top:14px;justify-content:center"><button class="btn sec" id="volver">Volver al inicio</button></div>`);
  $("#volver").onclick = inicio;
  if (!NUBE.nubeActiva()) { $("#rk-yo").innerHTML = $("#rk-tabla").innerHTML = `<p class="sub">El juego online no está disponible ahora.</p>`; return; }
  const yoUid = NUBE.usuario()?.uid;
  if (!sesion) {
    $("#rk-yo").innerHTML = `${divisionHTML(1000, "grande")}<h3>Inicia sesión para jugar</h3>
      <p class="sub" id="d-pide-cuenta">Ranked es 1 vs 1 contra alguien de tu nivel. Ganar suma puntos y perder resta. Tu Elo queda en tu cuenta.</p>
      <div class="fila" style="justify-content:center"><button class="btn acento" id="rk-entrar">Iniciar sesión</button></div>`;
    $("#rk-entrar").onclick = () => menuEntrar();
  } else {
    await resolverPendienteRanked().catch(() => {});
    NUBE.miRanked().then((r) => {
      $("#rk-yo").innerHTML = `${divisionHTML(r.elo, "grande")}<div class="rk-elo">${r.elo}<small> Elo</small></div>${progresoDiv(r.elo)}
        <p class="sub">${r.pj ? `${r.pj} ${r.pj === 1 ? "partida" : "partidas"} · ${r.pg} G · ${r.pe} E · ${r.pp} P` : "Todavía no juegas Ranked. Partes con 1000."}</p>
        <div class="fila" style="justify-content:center"><button class="btn acento" id="rk-buscar">Buscar partida</button></div>
        <p class="sub">Draft con 25 segundos por elección y un solo partido. En las ocasiones claras eliges el tiro o lo que hace tu arquero.</p>`;
      $("#rk-buscar").onclick = () => { enJuego = true; modoActual = "online"; colaAleatoria({ ranked: true, elo: r.elo }); };
    }).catch(() => { $("#rk-yo").innerHTML = `<p class="sub">No se pudo cargar tu Elo. Prueba de nuevo en un rato.</p>`; });
  }
  NUBE.tablaRanked(10).then((filas) => {
    $("#rk-tabla").innerHTML = filas.length ? `<table class="ranking rk-tabla">${filas.map((r, i) =>
      `<tr class="${r.uid === yoUid ? "mio" : ""}"><td>${i + 1}</td><td>${r.foto ? `<img src="${esc(soloEntrenador(r.foto))}" alt="" referrerpolicy="no-referrer">` : ""}</td>
        <td>${nomJ(r.nombre, r.uid)}</td><td class="rk-rec">${r.pg} G · ${r.pe} E · ${r.pp} P</td><td>${divisionHTML(r.elo)}</td><td class="nota-n">${r.elo}</td></tr>`).join("")}</table>`
      : `<p class="sub">Todavía nadie juega Ranked. ¡Sé el primero!</p>`;
  }).catch(() => { $("#rk-tabla").innerHTML = `<p class="sub">No se pudo cargar la tabla.</p>`; });
}
// ----- Ocasiones de Ranked -----
// En cada ocasión clara el que ataca elige tiro potente o colocado y el arquero rival elige achicar o esperar.
// Cada uno sube primero una huella de su elección y después la revela, así nadie ve lo que eligió el otro antes de elegir.
const SEG_OCASION = 8;
const huella = async (texto) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto)))].map((b) => b.toString(16).padStart(2, "0")).join("");
// Elección de cada uno a partir de lo que quedó en la sala. Si falta o no calza con su huella, la elige el motor (null).
async function eleccionesDe(oc, codigo, r, n, uidAt, uidArq) {
  const una = async (uid, validas) => {
    const h = oc.h?.[uid], rv = oc.r?.[uid];
    if (!h || h === "-" || !rv || rv === "-") return null;
    const [v, sal] = rv.split(":");
    if (!validas.includes(v)) return null;
    return (await huella(`${codigo}|${r}|${n}|${v}|${sal}`)) === h ? v : null;
  };
  return [await una(uidAt, ["P", "C"]), await una(uidArq, ["A", "E"])];
}
const EFECTO = (x) => (x === 0 ? "No le afecta" : x >= 2 ? "Súper eficaz" : x < 1 ? "Poco eficaz" : "Eficacia normal");
function cartelOcasion(l, ataco) {
  document.querySelector(".ocasion")?.remove();
  const [[n1, t1, e1], [n2, t2, e2]] = l.ataques;
  const op = (k, titulo, mov, extra, desc, off = false) => `<button class="oc-op" data-e="${k}"${off ? " disabled" : ""}><b>${titulo}</b><span class="oc-mov">${mov}</span>${extra}<small>${desc}</small></button>`;
  const ef = (t, e) => `<span class="oc-info">${tipoHTML(t)}<small class="oc-ef ${e >= 2 ? "bien" : e < 1 ? "mal" : ""}">${EFECTO(e)}</small></span>`;
  const opciones = ataco
    ? op("P", "Potente", esc(n1), ef(t1, e1), "Pega fuerte y puede ser crítico. Le gana al arquero que espera.")
      + op("C", "Colocado", esc(n2), ef(t2, e2), l.cinta ? "Bloqueado por la Cinta Elección." : "Más seguro si el arquero adivina. Le gana al que achica.", l.cinta)
    : op("A", "Achicar", "Salir a tapar", "", "Le gana al tiro potente.") + op("E", "Esperar", "Quedarse en la línea", "", "Le gana al tiro colocado.");
  const el = document.createElement("div");
  el.className = "ocasion"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Ocasión de gol");
  el.innerHTML = `<div class="oc-caja"><div class="oc-tit">¡Ocasión!</div>
    <div class="oc-duelo"><div>${img(l.a)}<small>${esc(nomPartido(l.a))}</small></div><span>vs</span><div>${img(l.g)}<small>${esc(nomPartido(l.g))}</small></div></div>
    <p class="oc-sub">${ataco ? "Elige tu tiro" : "Tu arquero decide"}</p>
    ${ataco ? "" : `<p class="oc-pista">Puede tirar ${esc(n1)} (potente) o ${esc(n2)} (colocado)</p>`}
    <div class="oc-ops">${opciones}</div>
    <div class="oc-barra"><i style="animation-duration:${SEG_OCASION}s"></i></div><p class="oc-esp">Si no eliges, se elige solo.</p></div>`;
  document.body.appendChild(el);
  return {
    elegir: (seg) => new Promise((ok) => {
      const t = setTimeout(() => ok(null), seg * 1000);
      el.querySelectorAll(".oc-op:not([disabled])").forEach((b) => (b.onclick = () => {
        clearTimeout(t); b.classList.add("on"); ok(b.dataset.e);
      }));
    }),
    esperando: () => {
      el.querySelectorAll(".oc-op").forEach((b) => (b.disabled = true));
      el.classList.add("listo");
      el.querySelector(".oc-esp").textContent = el.querySelector(".oc-op.on") ? "Esperando a tu rival…" : "Se eligió solo. Esperando a tu rival…";
    },
    cerrar: () => { el.classList.add("fuera"); setTimeout(() => el.remove(), 250); },
  };
}
// Si alguien sale a mitad de un partido ranked, el resultado se cuenta la próxima vez que entra a Ranked.
const CLAVE_PEND = "pfc_ranked_pend";
function guardarPendienteRanked(x) { try { if (x) localStorage.setItem(CLAVE_PEND, JSON.stringify(x)); else localStorage.removeItem(CLAVE_PEND); } catch (e) { /* nada */ } }
async function resolverPendienteRanked() {
  let p = null; try { p = JSON.parse(localStorage.getItem(CLAVE_PEND) || "null"); } catch (e) { /* nada */ }
  if (!p || Date.now() - p.ts < 8 * 60000) return;   // el partido todavía puede estar en curso
  const d = await NUBE.leerSala(p.codigo).catch(() => null);
  if (!d || d.modo !== "ranked" || !d.invitado || !d.equipos?.[d.anfitrion.uid] || !d.equipos?.[d.invitado.uid]) return guardarPendienteRanked(null);
  const A = JSON.parse(d.equipos[d.anfitrion.uid]), B = JSON.parse(d.equipos[d.invitado.uid]);
  const elecciones = [];
  let res = simular(A, B, derivar(d.semilla, "partido"), { ocasiones: true, elecciones });
  for (let n = 0; n < OC.MAX; n++) {
    const l = res.lineas.find((x) => x.tipo === "ocasion" && x.oc === n);
    if (!l) break;
    const oc = d.oc?.[p.r]?.[n] || {};
    elecciones[n] = await eleccionesDe(oc, p.codigo, p.r, n, l.lado === "A" ? d.anfitrion.uid : d.invitado.uid, l.lado === "A" ? d.invitado.uid : d.anfitrion.uid);
    res = simular(A, B, derivar(d.semilla, "partido"), { ocasiones: true, elecciones });
  }
  const sR = res.ganador === p.lado ? 1 : res.ganador ? 0 : 0.5;
  await NUBE.registrarRanked(p.codigo, NUBE.deltaElo(p.eloYo, p.eloRival, sR), sR);
  guardarPendienteRanked(null);
}

// Pantalla final de una partida ranked, con el cambio de Elo
async function finRanked(rk, marcador, titulo) {
  enJuego = false;
  const dif = rk ? rk.despues - rk.antes : 0;
  const subio = rk && division(rk.despues)[0] > division(rk.antes)[0], bajo = rk && division(rk.despues)[0] < division(rk.antes)[0];
  const r = await new Promise((ok) => {
    pantalla(`<div class="centrado"><h2>${titulo}</h2><p class="sub">${esc(marcador)}</p>
      <div class="carta rk-yo rk-fin">${rk ? `${divisionHTML(rk.despues, "grande")}
        ${subio ? `<p class="rk-sube">¡Subiste a ${division(rk.despues)[2]}!</p>` : bajo ? `<p class="sub">Bajaste a ${division(rk.despues)[2]}.</p>` : ""}
        <div class="rk-elo">${rk.despues}<small> Elo</small> <span class="rk-dif ${dif > 0 ? "mas" : dif < 0 ? "menos" : ""}">${dif > 0 ? "+" : ""}${dif}</span></div>${progresoDiv(rk.despues)}`
        : `<p class="sub">No se pudo registrar este resultado.</p>`}</div>
      <div class="fila" style="justify-content:center"><button class="btn acento" id="rk-otra">Buscar otra partida</button><button class="btn sec" id="rk-salir">Salir</button></div></div>`);
    $("#rk-otra").onclick = () => ok(true); $("#rk-salir").onclick = () => ok(false);
  });
  if (!r) return inicio();
  enJuego = true; modoActual = "online";
  return colaAleatoria({ ranked: true, elo: rk ? rk.despues : (await NUBE.miRanked().catch(() => null))?.elo ?? 1000 });
}

// La Copa del día cambia a las 12:00 de Chile (con su horario de verano). Su fecha es el día de Chile en 12 horas más,
// o sea la copa del día X sale el día anterior a mediodía y dura hasta las 12:00 del día X.
const fechaChile = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);
const fechaCopaDia = () => fechaChile(Date.now() + 12 * 36e5);
// Momento exacto en que termina la copa de esta fecha y sale la siguiente (mediodía de Chile de ese día)
function finCopaDia(fecha) {
  const [y, m, d] = fecha.split("-").map(Number), t = Date.UTC(y, m - 1, d, 12);
  const pz = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Santiago", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" })
    .formatToParts(t).map((x) => [x.type, +x.value]));
  return t - (Date.UTC(pz.year, pz.month - 1, pz.day, pz.hour, pz.minute) - t);
}

// Sugerencias para llenar pantallas cortas: la Copa del día si no se ha jugado, un rival al azar y lo último de Novedades
function sugerenciasHTML() {
  const fecha = fechaCopaDia(), col = COL.cargar();
  const cards = [];
  const { n: dias } = COL.racha(col, fecha);
  if (!col.copasDia?.[fecha]) cards.push(`<button class="sug" data-sug="daycup">${img(POR_ID.get(251))}<b>${dias ? `🔥 No pierdas tu racha de ${dias}` : "La Copa del día te espera"}</b><span>${dias ? "Juega la Copa del día hoy para seguir sumando días." : "Todavía no la juegas hoy. Una sola oportunidad, la misma para todos."}</span></button>`);
  cards.push(`<button class="sug" data-sug="random">${img(POR_ID.get(132))}<b>Rival al azar</b><span>Entra a la cola y juega contra cualquier persona conectada.</span></button>`);
  cards.push(`<button class="sug" data-sug="pokemon">${img(pokemonDelDia("vitrina"))}<b>Pokémon del día</b><span>${esc(pokemonDelDia("vitrina").n)} y su ficha de futbolista.</span></button>`);
  const nv = versionesNov()[0];
  if (nv) cards.push(`<button class="sug" data-sug="news">${img(POR_ID.get(441))}<b>Novedades · ${nombreVersion(nv)}</b><span>${esc(nv.titulo || cambioNov(nv.cambios[0]).txt)}</span></button>`);
  return `<div class="sugerencias">${cards.join("")}</div>`;
}
const activarSugerencias = () => $$("[data-sug]").forEach((b) => (b.onclick = () => { abrirRutaDesdeSug(b.dataset.sug); }));
const abrirRutaDesdeSug = (r) => { inicio(); setTimeout(() => ir(r, { nuevo: true }), 300); };

async function amistosoCPU() {
  const guiado = !!GUIA;
  const rng = new Azar();
  const { nombre, formacion } = await armarEquipo("Amistoso contra la CPU");
  const eq = miEntrenador(nuevoEquipo(nombre, formacion));
  const usados = new Set();
  await draftCompletoUI(eq, usados, () => rng);
  const cpu = equipoClub(sortearClubes(rng, 1)[0], rng, usados);
  await prePartido(eq, cpu);
  const res = simular(eq, cpu, rng);
  const col = COL.cargar();
  const nuevas = [...COL.registrarEquipo(col, eq), ...registrarPartido(col, res, "A")];
  COL.guardar(col);
  const [ga, gb] = res.goles;
  await verPartido(res, eq, cpu, { extraFinal: insigniasHTML(nuevas)
    + `<div class="fila reto-fin">${enlaceX(`${eq.nombre} ${ga} - ${gb} ${cpu.nombre} · amistoso en Poké FC ⚽`, eq, ga > gb ? "Victoria en el amistoso" : ga < gb ? "Amistoso" : "Empate en el amistoso", [`${eq.nombre} ${ga} - ${gb} ${cpu.nombre}`])}${botonReto(eq)}</div>` });
  if (guiado && GUIA && (await finGuia()) === "dia") return abrirRutaDesdeSug("daycup");
  GUIA = null;
  inicio();
}

// ---------- Copa roguelike ----------
const RONDAS = [["Primera ronda", 1, 0], ["Octavos de final", 1, 2], ["Cuartos de final", 2, 4], ["Semifinal", 2, 6], ["Final", 3, 9]];
const ENTRENO = 3;

// Recompensas con rareza: común 50, rara 30, épica 10 (en peso)
const RAREZA = { comun: ["Común", "#8a948c"], raro: ["Rara", "#2f7de1"], epico: ["Épica", "#9b4dde"] };
const RAREZA_OBJ = { restos: "comun", chaleco_asalto: "comun", cinta_fuerte: "comun", baya_zidra: "comun", panuelo_eleccion: "comun", gafas_eleccion: "comun",
  cinta_eleccion: "raro", vidasfera: "raro", lupa: "raro", garra_rapida: "raro", casco_dentado: "raro", mineral_evolutivo: "raro",
  banda_focus: "epico", polvo_brillo: "epico", cinturon_experto: "epico" };
// Íconos de objetos (sprites de PokéAPI)
const ITEM_SPRITE = { restos: "leftovers", cinta_eleccion: "choice-band", gafas_eleccion: "choice-specs", panuelo_eleccion: "choice-scarf",
  vidasfera: "life-orb", chaleco_asalto: "assault-vest", banda_focus: "focus-sash", lupa: "wide-lens", polvo_brillo: "bright-powder",
  casco_dentado: "rocky-helmet", garra_rapida: "quick-claw", cinturon_experto: "expert-belt", baya_zidra: "sitrus-berry", cinta_fuerte: "muscle-band", mineral_evolutivo: "eviolite" };
const iconoObjeto = (o, clase = "") => `<img class="item-ico${clase ? " " + clase : ""}" src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${ITEM_SPRITE[o]}.png" alt="">`;
const ICONO = {
  entreno: `<span class="rec-ico">🏋️</span>`,
  global: `<span class="rec-ico">📣</span>`,
  fichaje: `<svg class="rec-ico" viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="9" width="30" height="22" rx="4" fill="#fff" stroke="#1d3a26" stroke-width="2.5"/><circle cx="15" cy="18" r="4" fill="#1d3a26"/><path d="M8 28c1-4 4-6 7-6s6 2 7 6" fill="#1d3a26"/><path d="M24 16h8M24 21h8M24 26h5" stroke="#1d3a26" stroke-width="2.5" stroke-linecap="round"/></svg>`,
};

function opcionesRecompensa(rng, inventario, cuantas = 3) {
  const sinUsar = Object.keys(OBJETOS).filter((o) => !inventario.includes(o));
  const ops = [];
  for (let intento = 0; ops.length < cuantas && intento < 40; intento++) {
    const rz = rng.choices(["comun", "raro", "epico"], [50, 30, 10]);
    const tipos = { comun: ["entreno", "fichaje", "objeto"], raro: ["entreno", "global", "fichaje", "objeto"], epico: ["global", "fichaje", "objeto"] }[rz];
    const t = rng.choice(tipos);
    let o = null;
    if (t === "objeto") {
      const deRareza = sinUsar.filter((x) => RAREZA_OBJ[x] === rz);
      if (!deRareza.length) continue;
      o = rng.choice(deRareza); sinUsar.splice(sinUsar.indexOf(o), 1);
    }
    if (t !== "objeto" && ops.some(([t2, , r2]) => t2 === t && r2 === rz)) continue;
    ops.push([t, o, rz]);
  }
  return ops;
}
const ENTRENO_RZ = { comun: ENTRENO, raro: ENTRENO + 2, epico: ENTRENO + 4 };
const GLOBAL_RZ = { raro: 1, epico: 2 };
const FICHAJE_RZ = { comun: [1, "Te ofrecen un Pokémon para reemplazar a alguien."], raro: [4, "Un buen fichaje. Elige a quién reemplaza."], epico: [10, "¡Fichaje estrella! Elige a quién reemplaza."] };
const textoRec = ([t, o, rz = "comun"]) => t === "objeto" ? [OBJETOS[o].n, OBJETOS[o].efecto]
  : t === "entreno" ? ["Entrenamiento", `+${ENTRENO_RZ[rz]} en los dos atributos clave del puesto de un jugador.`]
    : t === "global" ? ["Entrenamiento global", `+${GLOBAL_RZ[rz]} a todos los atributos de todo el plantel.`]
      : ["Agente libre", FICHAJE_RZ[rz][1]];
const tarjetaRec = (rec, i) => {
  const [t, o, rz = "comun"] = rec, [titulo, desc] = textoRec(rec), [nRz, color] = RAREZA[rz];
  const ico = t === "objeto" ? iconoObjeto(o) : ICONO[t];
  return `<button class="recompensa rz-${rz}" data-i="${i}" style="--rz:${color}"><span class="rz">${nRz}</span>${ico}<b>${titulo}</b>${desc}</button>`;
};

// Mejor puesto de un Pokémon y su media ahí. Si empata, gana su rol natural.
const mejorPuesto = (p) => Object.entries(p.aj).reduce((m, x) => (x[1] > m[1] ? x : m), [p.r?.[0] ?? "MC", p.aj[p.r?.[0]] ?? 0]);
// nuevo: Pokémon que llegaría. A la izquierda de cada jugador se ve cuánto rendiría el nuevo en ese puesto (verde si mejora, rojo si empeora).
function elegirJugador(eq, titulo, { banca = false, extra = "", cancelar = "", nuevo = null } = {}) {
  return new Promise((res) => {
    const lista = [...eq.casillas.map((c) => [c, c.jug]), ...(banca ? eq.banca.map((b) => [null, b]) : [])];
    // En la banca se compara la media general (en su mejor puesto) del nuevo con la del suplente
    const comp = (c, j) => {
      if (!nuevo) return "";
      const [rolN, r] = c ? [null, ratingEn(nuevo, c, pie(nuevo))] : mejorPuesto(nuevo);
      const d = r - (c ? ratingEn(j.p, c, j.perfil) : mejorPuesto(j.p)[1]);
      const tit = c ? `${esc(nuevo.n)} rendiría ${r} aquí` : `${esc(nuevo.n)} tiene ${r} de media en su mejor puesto (${NOMBRE_ROL[rolN]})`;
      return `<span class="nuevo-r ${d > 0 ? "mejora" : d < 0 ? "empeora" : ""}" title="${tit}">${r}<small>${d > 0 ? "+" : ""}${d}</small></span>`;
    };
    const fila = (c, j) => {
      if (c) return `<span><b>${c.etq}</b> ${esc(nombreCorto(j.p))}</span><span class="nota-n">${ratingEn(j.p, c, j.perfil)}</span>`;
      const [rol, m] = mejorPuesto(j.p);
      return `<span><b>SUP</b> ${esc(nombreCorto(j.p))}<small class="sup-mejor" title="Su mejor puesto">${NOMBRE_ROL[rol]}</small></span><span class="nota-n" title="Media en su mejor puesto">${m}</span>`;
    };
    pantalla(`<h2>${titulo}</h2>${extra}<div class="lista-j ${nuevo ? "con-nuevo" : ""}">${lista.map(([c, j], i) =>
      `<button class="it" data-i="${i}">${comp(c, j)}${img(j.p)}${fila(c, j)}</button>`).join("")}</div>
      ${cancelar ? `<div class="fila" style="margin-top:12px"><button class="btn sec" id="cancelar">${cancelar}</button></div>` : ""}`);
    $$("[data-i]").forEach((b) => (b.onclick = () => res(lista[+b.dataset.i])));
    if (cancelar) $("#cancelar").onclick = () => res(null);
  });
}

async function aplicarRecompensa(rec, eq, inventario, usados, rng) {
  const [t, o] = rec;
  const rz = rec[2] || "comun";
  if (t === "objeto") { inventario.push(o); await asignarObjetos(eq, inventario, `Ganaste ${OBJETOS[o].n}. Reparte tus objetos`); }
  else if (t === "entreno") {
    const [c, j] = await elegirJugador(eq, "Entrenamiento", { extra: `<p class="sub">El jugador que elijas suma +${ENTRENO_RZ[rz]} en los dos atributos clave de su puesto.</p>` });
    const claves = Object.entries(PESOS[c.rol]).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([k]) => k);
    j.p = mejorar(j.p, ENTRENO_RZ[rz], claves);
  } else if (t === "global") {
    const sube = (p) => ({ ...mejorar(p, GLOBAL_RZ[rz], ATRIBUTOS), entrenado: p.entrenado || 0 });
    for (const c of eq.casillas) c.jug.p = sube(c.jug.p);
    for (const b of eq.banca) b.p = sube(b.p);
  } else {
    // Mejor de N ofertas según la rareza
    const cands = Array.from({ length: FICHAJE_RZ[rz][0] }, () => ofrecer(POOL, { casillas: [], banca: [] }, usados, rng, { excluir: parientes(POOL, pokesDe(eq)) }));
    const p = cands.reduce((m, x) => (Math.max(...Object.values(x.aj)) > Math.max(...Object.values(m.aj)) ? x : m));
    const sel = await elegirJugador(eq, "Fichaje", { banca: true, cancelar: "No fichar", nuevo: p,
      extra: `<p class="sub">Llega este Pokémon al club. Elige a quién reemplaza.</p><div style="max-width:520px;margin-bottom:12px">${fichaHTML(p)}</div>` });
    if (sel) { usados.add(p.id); sel[1].p = p; sel[1].perfil = pie(p); }
  }
}

const resumenCopa = (rs) => {
  const g = rs.filter((r) => r.gano).length, gf = rs.reduce((a, r) => a + r.gf, 0), gc = rs.reduce((a, r) => a + r.gc, 0);
  return [`${g} ${g === 1 ? "victoria" : "victorias"}`, `${gf} goles a favor`, `${gc} en contra`];
};
// Llave de la copa: tu camino ronda por ronda, con el rival de cada una y los resultados ya jugados
function llaveHTML(eq, rivales, resultados, actual, avanza = false) {
  const filas = RONDAS.map(([ronda], i) => {
    const club = rivales[i], info = infoClub(club.c), em = (info.e || []).map((id) => POR_ID.get(id)).find(Boolean);
    const r = resultados[i];
    const estado = r ? (r.gano ? "gano" : "perdio") : i + 1 === actual ? "actual" : "futuro";
    const marcador = r ? `<span class="ll-res">${r.gf}-${r.gc}${r.pen ? " (p)" : ""}</span>` : i + 1 === actual ? `<span class="ll-res">Ahora</span>` : "";
    return `<div class="ll-fila ${estado} ${avanza && i + 1 === actual ? "llega" : ""}" style="--d:${i * 0.12}s">
      <span class="ll-ronda">${ronda}</span>
      <div class="ll-caja"><span class="vs-mini">vs</span>
        <span class="ll-rival">${em ? img(em) : ""}<b>${esc(club.n)}</b></span>${marcador}</div></div>`;
  }).reverse().join("");
  return `<div class="llave"><div class="ll-copa" title="${TROFEOS[eq.trofeo || "esfera"].n}">${trofeoSVG(eq.trofeo, { alto: 64 })}</div>${filas}</div>`;
}

// Evoluciones del jugador. Si hay varias formas posibles, elige cuál. En la Liga Bebé puede frenarla con la Piedra Eterna.
async function elegirEvoluciones(evos, eq, { piedra = false } = {}) {
  for (const e of evos) {
    const puedeFrenar = piedra && eq.piedras > 0;
    if (!e.ramas && !puedeFrenar) { e.jug.p = e.despues; continue; }
    // Cada forma una sola vez por equipo (no dos Vaporeon en la lluvia de Eevees), mientras quede alguna libre
    const enEquipo = new Set([...eq.casillas.filter((c) => c.jug).map((c) => c.jug.p.id), ...eq.banca.map((b) => b.p.id)]);
    const libresR = e.ramas?.filter((o) => !enEquipo.has(o.id));
    const formas = e.ramas ? (libresR.length ? libresR : e.ramas).map((o) => evolucionarA(e.antes, o, e.bono)) : [e.despues];
    const cas = eq.casillas.find((c) => c.jug === e.jug);
    const nota = (p) => cas ? `<span class="sub">${ratingEn(p, cas, e.jug.perfil)} en ${cas.etq}</span>` : "";
    const r = await new Promise((ok) => {
      pantalla(`<h2>¡${esc(e.antes.n)} está evolucionando!</h2>
        <p class="sub">${e.ramas ? "Elige en qué evoluciona." : `Toca a ${esc(e.despues.n)} para evolucionar.`}</p>
        ${cas ? `<p class="sub">Hoy rinde ${ratingEn(e.antes, cas, e.jug.perfil)} en ${cas.etq}.</p>` : ""}
        <div class="evo-ramas">${formas.map((p, i) => `<button class="evo-rama" data-i="${i}">${img(p)}<b>${esc(p.n)}</b>${nota(p)}</button>`).join("")}</div>
        ${puedeFrenar ? `<p class="sub" style="margin-top:14px">Te queda ${eq.piedras} Piedra Eterna. Si la usas, ${esc(e.antes.n)} no volverá a evolucionar en esta liga.</p>
          <div class="fila"><button class="btn sec" id="evo-no">Usar Piedra Eterna</button></div>` : ""}`);
      $$(".evo-rama").forEach((b) => (b.onclick = () => ok(+b.dataset.i)));
      if (puedeFrenar) $("#evo-no").onclick = () => ok("piedra");
    });
    if (r === "piedra") { e.jug.p = e.antes; e.jug.eterna = true; eq.piedras--; }
    else { e.jug.p = formas[r]; e.despues = formas[r]; }
  }
}
// ---------- Progresión de la Copa roguelike ----------
// Cada copa da Medallas de Copa. Se gastan en el Centro de entrenamiento en mejoras que duran para siempre.
// Al salir campeón se abre el nivel siguiente (rivales más entrenados y más medallas). La Copa del día no usa nada de esto.
// Las medallas guardadas son las ganadas en total. Las libres se calculan restando lo que cuestan las mejoras (así la nube junta sin perder nada).
const MEJORAS_COPA = {
  cambios: { n: "Ojo de ojeador", ico: "🔄", costos: [3, 5, 8], d: (k) => `+${k} Cambiar en el draft.` },
  pretemporada: { n: "Pretemporada", ico: "💪", costos: [6, 10], d: (k) => `+${k} a todos los atributos del plantel al terminar el draft.` },
  mochila: { n: "Mochila", ico: "🎒", costos: [4, 8], d: (k) => (k === 1 ? "Partes la copa con un objeto común." : "Partes la copa con un objeto raro.") },
  opciones: { n: "Más recompensas", ico: "🎁", costos: [6], d: () => "Después de cada victoria eliges entre 4 recompensas, no 3." },
  eviolita: { n: "Mineral Evolutivo", obj: "mineral_evolutivo", costos: [5], d: () => "Partes cada copa con este objeto. Sube lo que más le sirve en su puesto a quien todavía puede evolucionar." },
};
// Copas con sede. Cada una es un nivel. Se abren en orden al salir campeón de la anterior.
const SEDES = [
  ["pacifico", "Sudamérica", "Chile"], ["plata", "Sudamérica", "Argentina y Uruguay"], ["amazonia", "Sudamérica", "Brasil"],
  ["andes", "Sudamérica", "Perú, Bolivia y Ecuador"], ["continental", "Sudamérica", "La gran final del sur"],
  ["iberica", "Europa", "España y Portugal"], ["canal", "Europa", "Inglaterra"], ["alpina", "Europa", "Alemania, Suiza y Austria"],
  ["mediterraneo", "Europa", "Italia y Grecia"], ["campeones", "Europa", "La copa más grande"],
];
const NIVEL_MAX = SEDES.length;
const sedeDe = (nivel) => SEDES[Math.max(0, Math.min(NIVEL_MAX, nivel || 1) - 1)];
const nombreSede = (nivel) => TROFEOS[sedeDe(nivel)[0]].n;
const nivelesCopa = (col) => Math.min(NIVEL_MAX, col.nivelCopa || 1);
const gastadas = (col) => Object.entries(col.mejorasCopa || {}).reduce((s, [k, nv]) => s + (MEJORAS_COPA[k]?.costos.slice(0, nv).reduce((a, b) => a + b, 0) || 0), 0);
// Las piedras compradas valen 1 y las regaladas "r" (no gastan medallas)
const gastoMegas = (col) => Object.entries(col.megas || {}).reduce((s, [id, v]) => s + (v === 1 ? precioMega(+id) : 0), 0);
const medallasLibres = (col) => Math.max(0, (col.medallasCopa || 0) - gastadas(col) - gastoMegas(col));
// Megapiedras. Se compran una por especie. Con la piedra, ese Pokémon megaevoluciona en los partidos de las Copas.
function tiendaMegas(col) {
  return new Promise((ok) => {
    const fondo = document.createElement("div");
    fondo.className = "modal-fondo";
    const cerrar = () => { fondo.remove(); document.removeEventListener("keydown", tecla); ok(); };
    const tecla = (e) => { if (e.key === "Escape") cerrar(); };
    const render = () => {
      const libres = medallasLibres(col), mias = col.megas || {};
      fondo.innerHTML = `<div class="caja-confirmar caja-megas" role="dialog" aria-modal="true">
        <h3>💎 Megapiedras</h3><p class="sub">Elige la Mega de tu próxima copa. Ese Pokémon te sale primero en el draft y megaevoluciona en el partido. Desde la segunda sede, cada copa que ganas por primera vez te regala 2 piedras.</p>
        <div class="medallas-c"><span>🏅 <b>${libres}</b> ${libres === 1 ? "medalla" : "medallas"}</span></div>
        <div class="megas-grid">${MEGAS.map(([base, , n]) => {
          const p = POR_ID.get(base); if (!p) return "";
          const mp = megaDe(p), tengo = !!mias[base], precio = precioMega(base), alcanza = !tengo && libres >= precio, elegida = tengo && megaElegida(col) === base;
          return `<button class="mega-c ${tengo ? "tengo" : ""} ${elegida ? "elegida" : ""}" data-mega="${base}" ${alcanza || tengo ? "" : "disabled"} title="${esc(n)}">${img(mp)}<b>${esc(n.replace("Mega ", ""))}</b><span>${elegida ? "⭐ Elegida" : tengo ? "Elegir" : `${precio} 🏅`}</span></button>`;
        }).join("")}</div>
        <div class="fila"><button class="btn acento" id="mg-ok">Listo</button></div></div>`;
      fondo.querySelectorAll("[data-mega]").forEach((b) => (b.onclick = () => {
        const base = +b.dataset.mega;
        if (!(col.megas || {})[base]) {
          if (medallasLibres(col) < precioMega(base)) return;
          col.megas = { ...(col.megas || {}), [base]: 1 };
        }
        col.megaElegida = base; COL.guardar(col); render();
      }));
      fondo.querySelector("#mg-ok").onclick = cerrar;
    };
    render();
    document.addEventListener("keydown", tecla);
    document.body.appendChild(fondo);
  });
}
// La Mega elegida para la próxima copa (si no hay, la primera piedra que tengas)
const megaElegida = (col) => { const mias = Object.keys(col.megas || {}).map(Number); return mias.includes(col.megaElegida) ? col.megaElegida : mias[0] ?? null; };
// Regala 2 piedras que no tengas. Devuelve sus ids.
function regalarMegas(col, n = 2) {
  const faltan = MEGAS.map((m) => m[0]).filter((id) => !(col.megas || {})[id] && POR_ID.get(id));
  const dadas = [];
  while (dadas.length < n && faltan.length) dadas.push(faltan.splice(Math.floor(Math.random() * faltan.length), 1)[0]);
  if (dadas.length) col.megas = { ...(col.megas || {}), ...Object.fromEntries(dadas.map((id) => [id, "r"])) };
  return dadas;
}
// Tu equipo para el partido con su Mega. Megaevoluciona el titular que mejor rinde entre los que tienen su Megapiedra.
function conMega(eq, col) {
  const mias = col.megas || {};
  let mejor = -1, r = -1;
  eq.casillas.forEach((c, i) => {
    const p = c.jug?.p; if (!p || !mias[p.base || p.id] || !megaDe(p)) return;
    const v = ratingEn(p, c, c.jug.perfil) + ((p.base || p.id) === eq.megaBase ? 1000 : 0); if (v > r) { r = v; mejor = i; }
  });
  if (mejor < 0) return [eq, null];
  const e2 = GUARDADO.clonar(eq), c = e2.casillas[mejor];
  const antes = c.jug.p;
  c.jug.p = megaDe(antes);
  return [e2, antes];
}
const subirPlantel = (eq, k) => {
  const sube = (p) => ({ ...mejorar(p, k, ATRIBUTOS), entrenado: p.entrenado || 0 });
  for (const c of eq.casillas) if (c.jug) c.jug.p = sube(c.jug.p);
  for (const b of eq.banca) b.p = sube(b.p);
};

// Pantalla antes de la copa. Muestra las medallas, deja comprar mejoras y elegir el nivel. Devuelve el nivel elegido.
function centroCopa(col) {
  return new Promise((res) => {
    let nivel = nivelesCopa(col);
    const render = () => {
      const libres = medallasLibres(col), mej = col.mejorasCopa || {};
      const tarjetas = Object.entries(MEJORAS_COPA).map(([k, m]) => {
        const nv = mej[k] || 0, max = m.costos.length, costo = m.costos[nv];
        const lleno = nv >= max, alcanza = !lleno && libres >= costo;
        const ico = m.obj ? iconoObjeto(m.obj) : `<span class="rec-ico">${m.ico}</span>`;
        const estado = lleno ? "Completa" : `${costo} 🏅`;
        return `<button class="recompensa mejora-c ${lleno ? "llena" : alcanza ? "alcanza" : ""}" data-m="${k}" ${alcanza ? "" : "disabled"}>
          <span class="rz">${estado}</span>${ico}<b>${m.n}</b>${m.d(Math.max(1, lleno ? nv : nv + 1))}
          <span class="nv-c">${Array.from({ length: max }, (_, i) => `<i class="${i < nv ? "on" : ""}"></i>`).join("")}</span></button>`;
      }).join("");
      const tope = nivelesCopa(col);
      pantalla(`<div class="centro-copa"><div class="centro-cab"><h2>Copas</h2><div class="medallas-c"><span>🏅 <b>${libres}</b> ${libres === 1 ? "medalla" : "medallas"}</span></div></div>
        <p class="sub">Elige a qué copa ir. Al ser campeón se abre la siguiente.</p>
        <div class="sedes">
          <div class="sede-elegida"><div class="sede-trofeo">${trofeoSVG(sedeDe(nivel)[0], { alto: 150 })}</div><b>${nombreSede(nivel)}</b><span>${sedeDe(nivel)[2]}</span>
            <small>${nivel === 1 ? "Rivales normales" : `Rivales con +${nivel - 1} en todo y más objetos`}. Medallas ×${(1 + (nivel - 1) * 0.5).toString().replace(".", ",")}.</small></div>
          <div class="rutas">${["Sudamérica", "Europa"].map((cont) => `<div class="ruta"><h4>${cont === "Europa" ? "🌍" : "🌎"} ${cont}</h4><div class="paradas">${SEDES.map((sd, i) => [sd, i + 1]).filter(([sd]) => sd[1] === cont).map(([sd, v]) => {
            const abierta = v <= tope;
            return `<button class="parada ${v === nivel ? "on" : ""} ${abierta ? "" : "cerrada"} ${(col.copasSede || {})[sd[0]] ? "ganada" : ""}" data-nv="${v}" ${abierta ? "" : "disabled"} title="${abierta ? TROFEOS[sd[0]].n : "Gana la copa anterior para abrirla"}">
              ${trofeoSVG(sd[0], { alto: 46 })}<span>${abierta ? TROFEOS[sd[0]].n : "🔒"}</span></button>`;
          }).join("")}</div></div>`).join("")}</div>
        </div>
        <h3>Centro de entrenamiento</h3><p class="sub">Cada copa te da Medallas de Copa. Gástalas en mejoras que duran para siempre.</p>
        <div class="recompensas">${tarjetas}</div>
        <div class="fila"><button class="btn sec boton-mega" id="megas">${megaElegida(col) != null && POR_ID.get(megaElegida(col)) ? `${img(megaDe(POR_ID.get(megaElegida(col))))}<span>Mega de esta copa <b>${esc(megaDe(POR_ID.get(megaElegida(col))).n)}</b></span>` : "💎 Megapiedras"} <small>${Object.keys(col.megas || {}).length}/${MEGAS.length}</small></button></div>
        <div class="fila"><button class="btn acento" id="ok">Ir a la ${nombreSede(nivel)}</button><button class="btn sec" id="volver">Volver</button></div></div>`);
      $$("[data-m]").forEach((b) => (b.onclick = () => {
        const k = b.dataset.m, nv = (col.mejorasCopa || {})[k] || 0, costo = MEJORAS_COPA[k].costos[nv];
        if (costo == null || medallasLibres(col) < costo) return;
        col.mejorasCopa = { ...(col.mejorasCopa || {}), [k]: nv + 1 };
        COL.guardar(col); render();
      }));
      $$("[data-nv]").forEach((b) => (b.onclick = () => { nivel = +b.dataset.nv; render(); }));
      $("#ok").onclick = () => res(nivel);
      $("#megas").onclick = async () => { await tiendaMegas(col); render(); };
      $("#volver").onclick = inicio;
    };
    render();
  });
}

// Al terminar el draft se aplican las mejoras compradas. Devuelve el inventario inicial de objetos.
async function empezarConMejoras(eq, rng) {
  const m = eq.mejoras || {}, inv = [];
  if (m.pretemporada) subirPlantel(eq, m.pretemporada);
  if (m.mochila) inv.push(rng.choice(Object.keys(OBJETOS).filter((o) => o !== "mineral_evolutivo" && RAREZA_OBJ[o] === (m.mochila >= 2 ? "raro" : "comun"))));
  if (m.eviolita) inv.push("mineral_evolutivo");
  if (inv.length) await asignarObjetos(eq, inv, "Tus objetos de partida");
  return inv;
}

// Medallas de la copa que terminó. Una por jugarla, una por ronda ganada y 3 más por salir campeón, multiplicado por el nivel.
function medallasAlTerminar(col, eq, resultados, campeon, yaJugado) {
  const nivel = eq.nivel || 1, ganadas = resultados.filter((r) => r.gano).length;
  const m = Math.round((1 + ganadas + (campeon ? 3 : 0)) * (1 + (nivel - 1) * 0.5));
  let abre = false, regalo = [];
  if (!yaJugado) {
    col.medallasCopa = (col.medallasCopa || 0) + m;
    if (campeon) col.copasSede = { ...(col.copasSede || {}), [sedeDe(nivel)[0]]: ((col.copasSede || {})[sedeDe(nivel)[0]] || 0) + 1 };
    if (campeon && nivel >= 2 && !(col.megasSede || {})[sedeDe(nivel)[0]]) {
      regalo = regalarMegas(col);
      col.megasSede = { ...(col.megasSede || {}), [sedeDe(nivel)[0]]: 1 };
    }
    if (campeon && nivel >= nivelesCopa(col) && nivel < NIVEL_MAX) { col.nivelCopa = nivel + 1; abre = true; }
  } else abre = campeon && nivelesCopa(col) === nivel + 1;
  if (!m && !abre && !regalo.length) return "";
  return `<div class="aviso medallas-fin">🏅 ${m ? `Ganaste ${m} ${m === 1 ? "Medalla" : "Medallas"} de Copa.` : ""}${abre ? ` ¡Se abrió la ${nombreSede(nivel + 1)}!` : ""} Gástalas en el Centro de entrenamiento antes de la próxima copa.</div>`
    + (regalo.length ? `<div class="aviso mega-aviso regalo-megas">💎 Te regalaron ${regalo.length === 1 ? "una Megapiedra" : `${regalo.length} Megapiedras`}. ${regalo.map((id) => { const mp = megaDe(POR_ID.get(id)); return `${img(mp, 'style="width:44px;height:44px;vertical-align:middle"')} <b>${esc(mp.n)}</b>`; }).join(" · ")}</div>` : "");
}

async function copa(delDia = false, rean = null) {
  const fecha = rean ? rean.fecha : fechaCopaDia();
  const semilla = rean ? rean.semilla : delDia ? `copa-del-dia-${fecha}` : `copa-${Math.random().toString(36).slice(2, 10)}`;
  const modo = delDia ? "dia" : "copa";
  const col = COL.cargar();
  let eq, inventario, usados, rivales, huboPenales = false, rondaFinal = 0, difTotal = 0, resultadosLlave = [], n0 = 1, etapa = "previa", est = {};
  let cierreDia = null;   // registro de la Copa del día (puntaje, oficial y el aviso del ranking)
  const enDraft = rean?.etapa === "draft";   // se recargó a mitad del draft
  if (rean && !enDraft) {
    ({ eq, inventario, rivales, huboPenales, rondaFinal, difTotal, resultadosLlave, est = {} } = rean);
    usados = new Set(rean.usados); n0 = rean.n; etapa = rean.etapa;
  } else {
    // La Copa del día se juega una sola vez por día (aunque se abandone a la mitad)
    const hecha = !enDraft && delDia && col.copasDia?.[fecha];
    if (hecha) {
      // Ya jugada: cuenta regresiva, tu equipo de hoy, el top del ranking y otras cosas para hacer
      const fin = finCopaDia(fecha);
      const eqHoy = hecha.alin ? equipoDesdeCorta(hecha.alin, hecha.equipo) : null;
      if (eqHoy) miEntrenador(eqHoy);
      const racha = COL.racha(col, fecha);
      MUS.tocar(["copa-dia", "menu"]);
      pantalla(`<div class="ya-jugada"><div class="carta">${cabezaArmar(`Copa del día · ${fecha}`)}
          <div class="ya-res"><div><small>Tu resultado</small><b>${hecha.enCurso ? "—" : hecha.puntaje}</b><span>${hecha.enCurso ? "La dejaste a medias" : "puntos"}</span></div>
            <div><small>La próxima copa sale en</small><b id="cuenta">--:--:--</b><span>Una por día, la misma para todos</span></div>
            ${racha.n ? `<div><small>Tu racha</small><b>🔥 ${racha.n}</b><span>${racha.n === 1 ? "día" : "días seguidos"}</span></div>` : ""}</div>
          ${hecha.enCurso ? "" : `<div class="fila res-dia">${botonResultadoDia(fecha)}${eqHoy ? botonReto(eqHoy, "⚔️ Retar con mi equipo de hoy") : ""}</div>`}
          ${eqHoy ? `<h3 style="margin:14px 0 6px">Tu equipo de hoy · ${esc(hecha.equipo)}</h3><div class="alin-rk">${canchaHTML(eqHoy)}</div>` : ""}
          <div class="fila" style="margin-top:14px"><button class="btn acento" id="ver-rank">Ranking completo</button><button class="btn sec" id="volver">Volver</button></div></div>
        <div class="carta"><h3 style="margin-top:0">🏆 Top de hoy</h3><div id="top-hoy"><p class="sub">Cargando...</p></div></div></div>
        ${sugerenciasHTML()}`);
      $("#ver-rank").onclick = () => ir("ranking"); $("#volver").onclick = inicio;
      $$("[data-sug]").forEach((b) => (b.onclick = () => abrirRutaDesdeSug(b.dataset.sug)));
      const tic = () => {
        const el = $("#cuenta"); if (!el) return clearInterval(t);
        const s = Math.max(0, Math.floor((fin - Date.now()) / 1000));
        el.textContent = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((x) => String(x).padStart(2, "0")).join(":");
      };
      const t = setInterval(tic, 1000); tic();
      // La sesión puede tardar en estar lista si se entró directo a /daycup: se reintenta una vez
      const top = () => NUBE.rankingCopaDia(fecha, 5).catch(() => new Promise((r) => setTimeout(r, 1500)).then(() => NUBE.rankingCopaDia(fecha, 5)));
      if (NUBE.nubeActiva()) top().then((f) => {
        const el = $("#top-hoy"); if (!el) return;
        el.innerHTML = f.length ? f.map((r, i) => `<div class="top-f"><span>${["🥇", "🥈", "🥉"][i] || i + 1}</span>${r.foto ? `<img src="${esc(soloEntrenador(r.foto))}" alt="" referrerpolicy="no-referrer">` : "<i></i>"}<div><b>${nomJ(r.nombre, r.uid)}</b><small>${esc(r.equipo)}</small></div><b class="v">${r.puntaje}</b></div>`).join("") : `<p class="sub">Todavía nadie juega la copa de hoy.</p>`;
      }).catch(() => { const el = $("#top-hoy"); if (el) el.innerHTML = `<p class="sub">No se pudo cargar el ranking.</p>`; });
      else $("#top-hoy").innerHTML = `<p class="sub">El ranking estará disponible cuando conectemos las cuentas.</p>`;
      return;
    }
    const rng = new Azar();
    if (enDraft) { eq = rean.eq; usados = new Set(rean.usados); }
    else {
      const nivel = delDia ? 1 : await centroCopa(col);
      const { nombre, formacion } = await armarEquipo(delDia ? `Copa del día · ${fecha}` : nombreSede(nivel));
      if (delDia) { col.copasDia = col.copasDia || {}; col.copasDia[fecha] = { puntaje: 0, equipo: nombre, enCurso: true }; COL.guardar(col); }
      eq = miEntrenador(nuevoEquipo(nombre, formacion));
      eq.canteranos = true;
      if (!delDia) {
        eq.nivel = nivel; eq.mejoras = { ...(col.mejorasCopa || {}) }; eq.trofeo = sedeDe(nivel)[0];
        eq.rerolls += eq.mejoras.cambios || 0;
        // Con Megapiedras, uno de esos Pokémon sale siempre en el draft
        const mg = megaElegida(col);
        if (mg != null && POR_ID.get(mg)) eq.megaOferta = eq.megaBase = mg;
      }
      usados = new Set();
    }
    const rngDe = delDia ? (e) => derivar(semilla, "oferta", e.nOferta, e.banca.length, libres(e).map((i) => e.casillas[i].rol).join()) : () => rng;
    await draftCompletoUI(eq, usados, rngDe, "", () => GUARDADO.guardar(modo, { fecha, semilla, delDia, eq, usados: [...usados], n: 1, etapa: "draft" }), 0, () => {
      // La Mega elegida sale primero, antes del arquero. Si es arquero, sale entre los candidatos al arco.
      if (!eq.megaOferta || eq.pend || eq.pendArq) return;
      const p = POR_ID.get(eq.megaOferta); delete eq.megaOferta;
      if (!p || usados.has(p.id)) return;
      const iArq = casillaArquero(eq);
      if (p.r?.[0] === "POR" && iArq >= 0 && !eq.casillas[iArq].jug)
        eq.pendArq = [p, ...ofertasArquero(POOL, eq, usados, rngDe).filter((x) => x.id !== p.id)].slice(0, 3);
      else { eq.pend = p; eq.megaPrimero = true; }
    });
    inventario = delDia ? [] : await empezarConMejoras(eq, rng);
    rivales = sortearClubes(delDia ? derivar(semilla, "nombres") : rng, RONDAS.length);
  }
  // Punto de guardado: todo lo necesario para seguir desde aquí
  if (!eq.trofeo) eq.trofeo = trofeoDe(semilla);   // cada copa sortea su trofeo
  const punto = (n, et, d = {}) => GUARDADO.guardar(modo, { fecha, semilla, delDia, eq, inventario, usados: [...usados], rivales,
    huboPenales, rondaFinal, difTotal, resultadosLlave, est, n, etapa: et, ...d });
  if (!rean || enDraft) {
    punto(1, "previa");
    await new Promise((ok) => {
      pantalla(`<div class="centrado ll-pant"><h2>${delDia ? "Copa del día" : nombreSede(eq.nivel)} · la llave</h2><p class="sub">Cinco partidos hasta el trofeo. Si pierdes una vez, quedas fuera.</p>
        ${llaveHTML(eq, rivales, resultadosLlave, 1, true)}
        <div class="fila" style="margin-top:14px"><button class="btn acento" id="ok">Al primer partido</button></div></div>`);
      $("#ok").onclick = ok;
    });
  }
  for (let n = n0; n <= RONDAS.length; n++) {
    // Si se recargó con el partido ya jugado, se repite igual (misma semilla) y no se vuelve a contar
    const yaJugado = rean && n === n0 && etapa === "partido";
    const [ronda, calidad, nObj] = RONDAS[n - 1];
    const nuevas = yaJugado ? [] : COL.registrarEquipo(col, eq);
    const rr = derivar(semilla, "rival", n);
    const rival = equipoClub(rivales[n - 1], rr, delDia ? new Set() : new Set(usados), calidad);
    const nivel = delDia ? 1 : eq.nivel || 1;
    if (nivel > 1) subirPlantel(rival, nivel - 1);   // en niveles altos los rivales vienen más entrenados
    autoAsignar(rival, rr.sample(Object.keys(OBJETOS), Math.min(Object.keys(OBJETOS).length, nObj + nivel - 1)));
    const megaAviso = () => { const [, antes] = delDia ? [eq, null] : conMega(eq, col); return antes ? `<div class="aviso mega-aviso">💎 ${esc(nombreCorto(antes))} megaevoluciona en este partido.</div>` : ""; };
    if (!yaJugado) await prePartido(eq, rival, { titulo: `${ronda} · Copa${delDia ? " del día" : ""}`, extra: megaAviso() + insigniasHTML(nuevas),
      onObjetos: inventario.length ? () => asignarObjetos(eq, inventario) : null, cambios: true });
    const previo = { eq: GUARDADO.clonar(eq), huboPenales, rondaFinal, difTotal, resultadosLlave: GUARDADO.clonar(resultadosLlave) };
    const [eqP] = delDia ? [eq] : conMega(eq, col);   // tu equipo en la cancha, con su Mega
    const res = simular(eqP, rival, derivar(semilla, "partido", n), { eliminatoria: true });
    if (res.penales) huboPenales = true;
    rondaFinal = n + (res.ganador === "A" && n === RONDAS.length ? 1 : 0);
    difTotal += res.goles[0] - res.goles[1];
    sumarEst(est, res, eqP, rival, eqP);
    const evos = revisarEvoluciones(POR_ID, eq, res, derivar(semilla, "evo", n), true);
    const nuevas2 = yaJugado ? [] : registrarPartido(col, res, "A");
    if (evos.length && !yaJugado) COL.dar(col, "evolucion", nuevas2);
    col.mejorCopa = Math.max(col.mejorCopa, n);
    const gane = res.ganador === "A";
    resultadosLlave.push({ gano: gane, gf: res.goles[0], gc: res.goles[1], pen: !!res.penales });
    let extra = evos.map((e) => `<div class="aviso evo">${img(e.antes, 'style="width:48px;height:48px;vertical-align:middle"')} ${esc(e.texto)}</div>`).join("") + insigniasHTML(nuevas2);
    if (gane && n === RONDAS.length) {
      const nv = [];
      if (!yaJugado) {
        col.copas++;
        COL.dar(col, "campeon", nv);
        if (!huboPenales) COL.dar(col, "copa_perfecta", nv);
        if (resultadosLlave.every((x) => x.gc === 0)) COL.dar(col, "muralla", nv);
        if (delDia) COL.dar(col, "sol_del_dia", nv);
      }
      extra += `<div class="aviso campeon">${trofeoSVG(eq.trofeo, { alto: 96 })}<div><small>${TROFEOS[eq.trofeo || "esfera"].n}</small>¡${esc(eq.nombre)} es campeón de la ${delDia ? "Copa" : nombreSede(eq.nivel)}!</div></div>` + insigniasHTML(nv)
        + enlaceX(`🏆 ¡${eq.nombre} es campeón de la ${delDia ? "Copa del día" : nombreSede(eq.nivel)} en Poké FC! ⚽`, eq,
          `🏆 Campeón de la ${delDia ? "Copa del día" : nombreSede(eq.nivel)}`, resumenCopa(resultadosLlave)) + estadisticasHTML(est, { conEquipo: false });
    } else if (!gane) extra += `<div class="aviso">Eliminados en ${ronda.toLowerCase()}. Se acabó la copa.</div>`
      + enlaceX(`${eq.nombre} llegó hasta ${ronda.toLowerCase()} en la ${delDia ? "Copa del día" : nombreSede(eq.nivel)} de Poké FC ⚽`, eq,
        `Llegó hasta ${ronda.toLowerCase()}`, resumenCopa(resultadosLlave)) + (n > 1 ? estadisticasHTML(est, { conEquipo: false }) : "");
    if (!delDia && (!gane || n === RONDAS.length)) extra += medallasAlTerminar(col, eq, resultadosLlave, gane, yaJugado);
    COL.guardar(col);
    punto(n, "partido", previo);
    // La Copa del día queda registrada apenas se sabe el resultado, antes de ver el partido.
    // Así no se pierde si alguien sale o recarga a mitad de la animación de la final.
    if (delDia && (!gane || n === RONDAS.length)) cierreDia = registrarCopaDia(col, fecha, eq, rondaFinal, difTotal, resultadosLlave);
    await verPartido(res, eqP, rival, { titulo: ronda, extraFinal: extra });
    await elegirEvoluciones(evos, eq);
    if (!gane || n === RONDAS.length) break;
    const r2 = derivar(semilla, "recompensa", n);
    const ops = opcionesRecompensa(r2, inventario, !delDia && eq.mejoras?.opciones ? 4 : 3);
    const elegida = await new Promise((ok) => {
      pantalla(`<div class="pant-rec"><h2>¡Pasaste de ronda!</h2>${llaveHTML(eq, rivales, resultadosLlave, n + 1, true)}<p class="sub" style="margin-top:14px">Elige tu recompensa.</p><div class="recompensas">${ops.map((o, i) => {
        return tarjetaRec(o, i);
      }).join("")}</div></div>`);
      $$("[data-i]").forEach((b) => (b.onclick = () => ok(ops[+b.dataset.i])));
    });
    await aplicarRecompensa(elegida, eq, inventario, usados, r2);
    punto(n + 1, "previa");
  }
  GUARDADO.borrar();
  enJuego = false;
  COL.guardar(col);
  if (delDia) {
    const { puntaje, oficial, aviso, rachaAviso } = await (cierreDia || registrarCopaDia(col, fecha, eq, rondaFinal, difTotal, resultadosLlave));
    await rankingDia(`<div class="aviso">Puntaje ${puntaje}. ${aviso}${rachaAviso}</div>
      ${oficial ? `<div class="fila res-dia">${botonResultadoDia(fecha)}${botonReto(eq, "⚔️ Retar a un amigo con este equipo")}</div>` : ""}`);
    return;
  }
  inicio();
}

// Guarda el resultado oficial de la Copa del día (en el navegador y en el ranking). Se llama apenas termina la llave.
// Si se recargó y se repite la final, reconoce el mismo resultado como oficial y reintenta el envío si había fallado.
async function registrarCopaDia(col, fecha, eq, rondaFinal, difTotal, resultadosLlave) {
  col.copasDia = col.copasDia || {};
  // Puntaje: rondas superadas, más la diferencia de gol, más los goles a favor
  const gf = resultadosLlave.reduce((s, x) => s + x.gf, 0);
  const puntaje = Math.max(0, rondaFinal * 100 + 50 + difTotal + gf);
  const previo = col.copasDia[fecha];
  const mismo = previo && !previo.enCurso && previo.puntaje === puntaje && previo.equipo === eq.nombre;
  const oficial = !previo || previo.enCurso || mismo;
  if (!oficial) return { puntaje, oficial, aviso: "Este intento fue de práctica. El oficial de hoy ya estaba registrado.", rachaAviso: "" };
  let aviso = "", rachaAviso = "";
  col.copasDia[fecha] = { puntaje, equipo: eq.nombre, alin: alineacionCorta(eq), ronda: rondaFinal,
    r: resultadosLlave.map((x) => (x.gano ? (x.pen ? "P" : "G") : "L")).join("") };
  // Racha de días seguidos. A los 7 y a los 30 hay insignia.
  const { n: dias } = COL.racha(col, fecha), nvR = [];
  if (dias >= 7) COL.dar(col, "racha_7", nvR);
  if (dias >= 30) COL.dar(col, "racha_30", nvR);
  COL.guardar(col);
  rachaAviso = (dias > 1 ? ` 🔥 Llevas ${dias} días seguidos.` : "") + insigniasHTML(nvR);
  if (NUBE.usuario()) {
    try {
      const ok = await NUBE.enviarCopaDia(fecha, { equipo: eq.nombre, puntaje, ronda: Math.min(6, rondaFinal),
        dif: Math.max(-60, Math.min(60, difTotal)), gf: Math.min(60, gf), campeon: rondaFinal > RONDAS.length, foto: urlEntrenador(CONFIG.entrenador || "red"),
        alineacion: alineacionCorta(eq) });
      aviso = ok || mismo ? "Tu resultado quedó en el ranking de hoy." : "Ya tenías un resultado registrado hoy en tu cuenta.";
    } catch (e) { aviso = "No se pudo enviar el resultado al ranking."; }
  } else if (NUBE.nubeActiva()) aviso = "Entra con Google para que tus copas del día cuenten en el ranking.";
  return { puntaje, oficial, aviso, rachaAviso };
}

// Alineación en texto corto para el ranking: "formación|id,id,...|banca" (los shiny van en negativo)
const alineacionCorta = (eq) => `${eq.formacion}|${eq.casillas.map((c) => (c.jug ? (c.jug.p.shiny ? -c.jug.p.id : c.jug.p.id) : 0)).join(",")}|${eq.banca.map((b) => b.p.id).join(",")}`;
function equipoDesdeCorta(txt, nombre) {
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

async function rankingDia(extra = "") {
  const fecha = fechaCopaDia();
  pantalla(`<h2>Ranking de la Copa del día · ${fecha}</h2>${extra}<div class="carta" id="rk"><p class="sub">Cargando...</p></div>
    <div class="fila" style="margin-top:14px"><button class="btn acento" id="volver">Volver al inicio</button></div>`);
  $("#volver").onclick = inicio;
  if (!NUBE.nubeActiva()) { $("#rk").innerHTML = `<p class="sub">El ranking estará disponible cuando conectemos las cuentas.</p>`; return; }
  try {
    const filas = await NUBE.rankingCopaDia(fecha);
    const yo = NUBE.usuario()?.uid;
    $("#rk").innerHTML = filas.length ? `<table class="ranking" style="width:100%;border-collapse:collapse">${filas.map((r, i) =>
      `<tr class="${r.alineacion ? "con-alin" : ""} ${r.uid === yo ? "mio" : ""}" data-alin="${i}"><td>${i + 1}</td><td>${r.foto ? `<img src="${esc(soloEntrenador(r.foto))}" alt="" referrerpolicy="no-referrer">` : ""}</td>
       <td>${nomJ(r.nombre, r.uid)}<br><small style="color:var(--suave)">${esc(r.equipo)}</small></td>
       <td>${r.campeon ? ETAPA_COPA[6] : ETAPA_COPA[r.ronda] || `Ronda ${r.ronda}`}</td><td>${r.dif > 0 ? "+" : ""}${r.dif}${r.gf != null ? ` <small style="color:var(--suave)">· ${r.gf} GF</small>` : ""}</td><td class="nota-n">${r.puntaje}</td></tr>`).join("")}</table>
      <p class="sub" style="margin-top:8px">Toca a un jugador para ver su alineación.</p>`
      : `<p class="sub">Todavía nadie juega la copa de hoy. ¡Sé el primero!</p>`;
    // Ver la alineación de cada uno debajo de su fila
    $$("tr.con-alin").forEach((tr) => (tr.onclick = () => {
      const sig = tr.nextElementSibling;
      if (sig?.classList.contains("fila-alin")) return sig.remove();
      const r = filas[+tr.dataset.alin], eq = equipoDesdeCorta(r.alineacion, r.equipo);
      if (eq) tr.insertAdjacentHTML("afterend", `<tr class="fila-alin"><td colspan="6"><div class="alin-rk">${canchaHTML(eq)}</div></td></tr>`);
    }));
  } catch (e) { $("#rk").innerHTML = `<p class="sub">No se pudo cargar el ranking.</p>`; }
}

// ---------- Liga Bebé ----------
// Todos contra todos, ida y vuelta. Con un número impar de equipos, uno descansa cada fecha.
function fixtureIdaVuelta(n) {
  const ids = [...Array(n).keys()];
  if (n % 2) ids.push(-1);
  const m = ids.length, rondas = [];
  let arr = [...ids];
  for (let r = 0; r < m - 1; r++) {
    const ps = [];
    for (let i = 0; i < m / 2; i++) {
      const a = arr[i], b = arr[m - 1 - i];
      if (a !== -1 && b !== -1) ps.push(r % 2 ? [b, a] : [a, b]);
    }
    rondas.push(ps);
    arr = [arr[0], arr[m - 1], ...arr.slice(1, m - 1)];
  }
  return [...rondas, ...rondas.map((ps) => ps.map(([a, b]) => [b, a]))];
}

// Divisiones de la Liga Bebé. La 3 es la más baja. Los 2 primeros suben y los 2 últimos bajan.
// [nombre, ícono, calidad de los rivales (ofertas entre las que eligen), entrenamiento extra, multiplicador de medallas]
const DIV_LIGA = { 1: ["Primera División", "🥇", 3, 1, 2], 2: ["Segunda División", "🥈", 2, 0, 1.5], 3: ["Tercera División", "🥉", 1, 0, 1] };
const DIV_SUBEN = 2, DIV_BAJAN = 2;
const divLiga = (col) => Math.min(3, Math.max(1, col.liga?.div || 3));
const ordenLiga = (equipos, tabla) => equipos.map((e, i) => i).sort((x, y) => tabla[y].pts - tabla[x].pts
  || (tabla[y].gf - tabla[y].gc) - (tabla[x].gf - tabla[x].gc) || tabla[y].gf - tabla[x].gf);
function tablaLigaHTML(equipos, tabla, div = 0) {
  const orden = ordenLiga(equipos, tabla), n = equipos.length;
  const zona = (k) => (div > 1 && k < DIV_SUBEN ? "sube" : div && div < 3 && k >= n - DIV_BAJAN ? "baja" : div === 1 && k === 0 ? "corona" : "");
  return `<table class="notas tabla-liga"><tr><td>#</td><td>Equipo</td><td>PJ</td><td>G</td><td>E</td><td>P</td><td>DG</td><td><b>Pts</b></td></tr>
    ${orden.map((i, k) => { const t = tabla[i], dg = t.gf - t.gc;
      return `<tr class="${i === 0 ? "mio" : ""} ${zona(k)}"><td>${k + 1}</td><td>${esc(equipos[i].nombre)}${equipos[i].ciudad ? `<br><small style="color:var(--suave)">${equipos[i].ciudad}</small>` : ""}</td><td>${t.pj}</td><td>${t.g}</td><td>${t.e}</td><td>${t.p}</td><td>${dg > 0 ? "+" : ""}${dg}</td><td class="nota-n">${t.pts}</td></tr>`; }).join("")}</table>
    ${div ? `<p class="ley-liga">${div > 1 ? `<span class="sube">Suben ${DIV_SUBEN}</span>` : `<span class="corona">El primero es campeón de la Liga Bebé</span>`}${div < 3 ? `<span class="baja">Bajan ${DIV_BAJAN}</span>` : ""}</p>` : ""}`;
}

// Antes de la temporada. Muestra en qué división estás, las reglas y tus medallas.
function previaLiga(col) {
  const div = divLiga(col), temp = (col.liga?.temp || 0) + 1, tit = col.liga?.titulos || {};
  MUS.tocar(["liga-bebe", "menu"]);
  return new Promise((ok) => {
    pantalla(`<div class="centro-copa previa-liga"><div class="centro-cab"><h2>Liga Bebé</h2><div class="medallas-c"><span>🏅 <b>${medallasLibres(col)}</b> ${medallasLibres(col) === 1 ? "medalla" : "medallas"}</span></div></div>
      <p class="sub">Temporada ${temp}. Arma un equipo de bebés y pelea el ascenso.</p>
      <div class="divisiones">${[1, 2, 3].map((d) => { const [n, ico, , extra, mult] = DIV_LIGA[d];
        return `<div class="div-liga ${d === div ? "on" : ""}">${d === div ? `<span class="aqui">Estás aquí</span>` : ""}<span class="div-ico">${ico}</span><b>${n}</b>
          <small>${d === 3 ? "Rivales normales" : d === 2 ? "Rivales más fuertes" : `Rivales más fuertes y +${extra} en todo`}</small>
          <small>Medallas ×${String(mult).replace(".", ",")}</small>${tit[d] ? `<span class="titulos">🏆 ×${tit[d]}</span>` : ""}</div>`; }).join("")}</div>
      <div class="reglas-liga">
        <div><span>⬆️</span>Los ${DIV_SUBEN} primeros suben de división y los ${DIV_BAJAN} últimos bajan.</div>
        <div><span>🐣</span>Tus bebés evolucionan en plena temporada solo si sacan nota 7 o son la figura del partido.</div>
        <div><span>🏅</span>Cada temporada da Medallas de Copa para el Centro de entrenamiento. Más en las divisiones altas.</div></div>
      <div class="fila"><button class="btn acento" id="ok">Jugar la temporada</button><button class="btn sec" id="volver">Volver</button></div></div>`);
    $("#ok").onclick = ok; $("#volver").onclick = inicio;
  });
}

// Fin de temporada. Sube o baja de división y da medallas. Devuelve el aviso.
function cierreTemporada(col, div, puesto, ganados) {
  const sube = div > 1 && puesto <= DIV_SUBEN, baja = div < 3 && puesto > 6 - DIV_BAJAN;
  const nueva = sube ? div - 1 : baja ? div + 1 : div;
  const m = Math.round((1 + Math.ceil(ganados / 2) + (puesto === 1 ? 3 : 0) + (sube ? 2 : 0)) * DIV_LIGA[div][4]);
  const tit = { ...(col.liga?.titulos || {}) };
  if (puesto === 1) tit[div] = (tit[div] || 0) + 1;
  col.liga = { div: nueva, t: Date.now(), temp: (col.liga?.temp || 0) + 1, titulos: tit };
  col.medallasCopa = (col.medallasCopa || 0) + m;
  const [nn, ico] = DIV_LIGA[nueva];
  const txt = div === 1 && puesto === 1 ? `👑 ¡Campeón de la Primera División! Eres el mejor de la Liga Bebé.`
    : sube ? `⬆️ ¡Ascenso! La próxima temporada juegas en ${ico} ${nn}.`
    : baja ? `⬇️ Descenso. La próxima temporada juegas en ${ico} ${nn}.`
    : `Te mantienes en ${ico} ${nn}.`;
  return `<div class="aviso div-fin ${sube || (div === 1 && puesto === 1) ? "sube" : baja ? "baja" : ""}">${txt}</div>
    <div class="aviso medallas-fin">🏅 Ganaste ${m} ${m === 1 ? "Medalla" : "Medallas"} de Copa. Gástalas en el Centro de entrenamiento de las Copas.</div>`;
}

async function ligaBebe(rean = null) {
  const semilla = rean ? rean.semilla : `liga-${Math.random().toString(36).slice(2, 10)}`;
  const col = COL.cargar();
  let equipos, tabla, region, f0 = 0, est = {};
  const enDraft = rean?.etapa === "draft";
  const div = rean?.div || divLiga(col);
  const [nomDiv, icoDiv, calDiv, extraDiv] = DIV_LIGA[div];
  if (rean && !enDraft) ({ equipos, tabla, region, f: f0, est = {} } = rean);
  else {
    const rng = new Azar();
    let eq0, usados;
    if (enDraft) { eq0 = rean.eq; usados = new Set(rean.usados); }
    else {
      await previaLiga(col);
      const { nombre, formacion } = await armarEquipo(`Liga Bebé · ${nomDiv}`);
      eq0 = miEntrenador(nuevoEquipo(nombre, formacion));
      eq0.soloBebes = true; eq0.piedras = 1;
      // Evento muy raro: 7 Eevees quieren jugar en tu equipo (con ?eevee en la dirección sale siempre)
      if (/[?&]eevee\b/.test(BUSQUEDA) || rng.random() < 1 / 150) {
        eq0.lluviaEevee = 7;
        await overlay("¡Lluvia de Eevees!", "Siete Eevees se colaron en tu draft. Cuando evolucionen, tú eliges en qué eeveelución se convierte cada uno.", "¡Vamos!");
      }
      usados = new Set();
    }
    await draftCompletoUI(eq0, usados, () => rng,
      `<div class="aviso">${eq0.lluviaEevee ? "🌧️ Lluvia de Eevees. " : ""}Liga Bebé, ${nomDiv}. Solo salen Pokémon en su primera etapa. Evolucionan durante la liga si sacan nota 7 o son la figura del partido. Tienes 1 Piedra Eterna para frenar una evolución que no te convenga.</div>`,
      () => GUARDADO.guardar("liga", { semilla, div, eq: eq0, usados: [...usados], etapa: "draft", f: 0 }));
    region = rng.choice(REGIONES);
    eq0.ligaRegion = region;
    equipos = [eq0, ...sortearClubes(rng, 5, region).map((c) => {
      const r = equipoClub(c, rng, usados, calDiv, { soloBebes: true });
      if (extraDiv) subirPlantel(r, extraDiv);   // en Primera vienen más entrenados
      return r;
    })];
    tabla = equipos.map(() => ({ pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, pts: 0 }));
    COL.registrarEquipo(col, equipos[0]); COL.guardar(col);
  }
  const eq = equipos[0];
  const fechas = fixtureIdaVuelta(equipos.length);
  const anotar = (i, gf, gc) => {
    const t = tabla[i]; t.pj++; t.gf += gf; t.gc += gc;
    if (gf > gc) { t.g++; t.pts += 3; } else if (gf === gc) { t.e++; t.pts += 1; } else t.p++;
  };
  for (let f = f0; f < fechas.length; f++) {
    const partidos = fechas[f];
    // Guardado al inicio de cada fecha. Si ya se contó mi partido de esta fecha, no se vuelve a contar.
    const inicioFecha = { semilla, div, region, f, equipos: GUARDADO.clonar(equipos), tabla: GUARDADO.clonar(tabla), est: GUARDADO.clonar(est) };
    const contado = rean && f === f0 && rean.contado === f;
    GUARDADO.guardar("liga", { ...inicioFecha, contado: contado ? f : null });
    const mio = partidos.find(([a, b]) => a === 0 || b === 0);
    await new Promise((ok) => {
      pantalla(`<h2>${icoDiv} ${nomDiv} de ${region} · fecha ${f + 1} de ${fechas.length}</h2>
        <div class="vs"><div class="carta">${tablaLigaHTML(equipos, tabla, div)}</div>
        <div><h3>Partidos de la fecha</h3><div class="lista-j">${partidos.map(([a, b]) => `<div class="it" style="grid-template-columns:1fr auto 1fr">
          <b>${esc(equipos[a].nombre)}</b><span>vs</span><b style="text-align:right">${esc(equipos[b].nombre)}</b></div>`).join("")}</div>
          ${mio ? "" : `<div class="aviso">Te toca fecha libre. Tus jugadores descansan.</div>`}
          <div class="fila" style="margin-top:14px"><button class="btn acento" id="ok">${mio ? "Ir a mi partido" : "Ver los resultados"}</button></div></div></div>`);
      $("#ok").onclick = ok;
    });
    const resultados = [];
    for (const [a, b] of partidos) {
      const esMio = a === 0 || b === 0;
      if (esMio) await prePartido(equipos[a], equipos[b], { titulo: `Fecha ${f + 1} · Liga Bebé`, cambios: true });
      const res = simular(equipos[a], equipos[b], derivar(semilla, "partido", f, a, b));
      anotar(a, res.goles[0], res.goles[1]); anotar(b, res.goles[1], res.goles[0]);
      sumarEst(est, res, equipos[a], equipos[b]);   // goleadores, asistentes y notas de la liga
      // Evoluciones. Las de la CPU se aplican al tiro, las mías se eligen después del partido
      const evos = [a, b].flatMap((i) => revisarEvoluciones(POR_ID, equipos[i], res, derivar(semilla, "evo", f, i), i === 0, { soloExcelente: true }).map((e) => ({ ...e, eq: equipos[i] })));
      resultados.push({ a, b, res, evos });
      if (esMio) {
        const lado = a === 0 ? "A" : "B";
        const nuevas = contado ? [] : registrarPartido(col, res, lado);
        const propias = evos.filter((e) => e.eq === eq);
        if (propias.length && !contado) COL.dar(col, "evolucion", nuevas);
        COL.guardar(col);
        GUARDADO.guardar("liga", { ...inicioFecha, contado: f });
        const extra = propias.map((e) => `<div class="aviso evo">${img(e.antes, 'style="width:48px;height:48px;vertical-align:middle"')} ${esc(e.texto)}</div>`).join("") + insigniasHTML(nuevas);
        await verPartido(res, equipos[a], equipos[b], { titulo: `Fecha ${f + 1}`, lado, extraFinal: extra });
        // Elige la forma si hay varias, o frena la evolución con la Piedra Eterna
        await elegirEvoluciones(propias, eq, { piedra: true });
      }
    }
    COL.registrarEquipo(col, eq); COL.guardar(col);
    await new Promise((ok) => {
      const evosOtros = resultados.flatMap((r) => r.evos.filter((e) => e.eq !== eq));
      pantalla(`<h2>Resultados · fecha ${f + 1}</h2>
        <div class="vs"><div><div class="lista-j">${resultados.map(({ a, b, res }) => `<div class="it" style="grid-template-columns:1fr auto 1fr">
          <b>${esc(equipos[a].nombre)}</b><span class="nota-n">${res.goles[0]} - ${res.goles[1]}</span><b style="text-align:right">${esc(equipos[b].nombre)}</b></div>`).join("")}</div>
          ${evosOtros.length ? `<h3 style="margin-top:14px">Evoluciones en otros equipos</h3>${evosOtros.map((e) => `<div class="nota">${img(e.despues, 'style="width:36px;height:36px;vertical-align:middle"')} ${esc(e.eq.nombre)}. ${esc(e.antes.n)} evolucionó a ${esc(e.despues.n)}.</div>`).join("")}` : ""}</div>
        <div class="carta">${tablaLigaHTML(equipos, tabla, div)}</div></div>
        <div class="fila" style="margin-top:14px"><button class="btn acento" id="ok">${f + 1 < fechas.length ? "Siguiente fecha" : "Ver la tabla final"}</button></div>`);
      $("#ok").onclick = ok;
    });
  }
  const orden = ordenLiga(equipos, tabla);
  const campeon = equipos[orden[0]], puesto = orden.indexOf(0) + 1;
  const nuevas = [];
  if (puesto === 1) COL.dar(col, "liga_bebe", nuevas);
  const aviso = cierreTemporada(col, div, puesto, tabla[0].g);
  COL.guardar(col);
  GUARDADO.borrar();
  enJuego = false;
  pantalla(`<div class="hero"><div><h1>🏆 ${esc(campeon.nombre)}</h1><p>${puesto === 1 ? `¡Campeón de la ${nomDiv}!` : `Campeón de la ${nomDiv}. Terminaste en el puesto ${puesto}.`}</p></div></div>
    ${aviso}${insigniasHTML(nuevas)}
    <div class="vs"><div><h3>Así terminó tu equipo</h3>${canchaHTML(eq)}${bancaHTML(eq)}</div><div class="carta">${tablaLigaHTML(equipos, tabla, div)}</div></div>
    ${estadisticasHTML(est)}
    <div class="fila" style="margin-top:14px;justify-content:center"><button class="btn acento" id="otra">Siguiente temporada</button><button class="btn sec" id="centro">Centro de entrenamiento</button><button class="btn sec" id="ok">Volver al inicio</button></div>`);
  $("#ok").onclick = inicio;
  $("#otra").onclick = () => ir("baby");
  $("#centro").onclick = () => ir("cup");
}

// Estadísticas de torneos con más de un partido: goleadores, asistentes y mejores promedios (mínimo 2 partidos para el promedio)
function sumarEst(est, res, A, B, solo = null) {
  for (const [lado, j] of res.jugadores) {
    const eq = lado === "A" ? A : B;
    if (solo && eq !== solo) continue;
    const k = `${eq.nombre}:${j.p.uid || j.p.id}`;
    const s = est[k] || (est[k] = { eqn: eq.nombre, n: j.p.n, id: j.p.id, g: 0, as: 0, nt: 0, pj: 0, mvp: 0 });
    s.n = j.p.n; s.id = j.p.id; s.g += j.goles; s.as += j.asist; s.nt += j.nota; s.pj++;
    if (res.figura?.[1] === j) s.mvp = (s.mvp || 0) + 1;
    if (j.rol === "POR") s.por = true;
  }
}
function estadisticasHTML(est, { conEquipo = true } = {}) {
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


// ---------- Pokémon del día y otros juegos ----------
const hashDia = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const genDe = (id) => GENERACIONES.findIndex(([d, h]) => id >= d && id <= h) + 1;
const LINEA = { POR: "Arco", DFC: "Defensa", LAT: "Defensa", MCD: "Medio", MC: "Medio", MCO: "Medio", MB: "Medio", EXT: "Ataque", DC: "Ataque" };
const mediaDe = (p) => Math.max(...Object.values(p.aj));
// Cambia junto con la Copa del día, a las 12:00 de Chile. POKE_FIJO elige a mano el de una fecha (fecha de la copa).
const POKE_FIJO = { "2026-12-07": 441 };   // Chatot
function pokemonDelDia(sal = "dia") {
  const fecha = fechaCopaDia(), L = POOL.filter((p) => p.id <= 1025);
  if (sal === "vitrina" && POR_ID.get(POKE_FIJO[fecha])) return POR_ID.get(POKE_FIJO[fecha]);
  return L[hashDia(`${sal}-${fecha}`) % L.length];
}
// Otros juegos de Pokémon que nos gustan (enlaces externos)
const JUEGOS_AMIGOS = [
  ["https://pokedle.net/", 201, "Pokédle", "Adivina el Pokémon del día a partir de pistas como tipo, generación o hábitat."],
  ["https://pokedoku.com/", 132, "PokéDoku", "Un sudoku de Pokémon: completa la cuadrícula con los que cumplan cada fila y columna."],
];
function juegos() {
  pantalla(`<div class="centrado"><h2>Juegos que nos gustan</h2><p class="sub">No son parte de Poké FC, pero si te gusta esto, te van a gustar.</p></div>
    <div class="sugerencias">${JUEGOS_AMIGOS.map(([u, id, n, d]) => `<a class="sug" href="${u}" target="_blank" rel="noopener">${img(POR_ID.get(id))}<b>${n} ↗</b><span>${d}</span></a>`).join("")}</div>
    <div class="fila" style="justify-content:center;margin-top:18px"><button class="btn sec" id="volver">Volver al inicio</button></div>`);
  $("#volver").onclick = inicio;
}
// Banner del Pokémon del día al final del inicio, con un dato de su Pokédex (de PokéAPI, en el idioma elegido)
async function bannerPokemonDia() {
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
function pokemonDia() {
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

// ---------- Tema claro / oscuro ----------
// Por defecto sigue al sistema. El botón sol/luna fija uno; en Ajustes se puede volver a "Sistema".
const oscuroSistema = matchMedia("(prefers-color-scheme: dark)");
const temaEfectivo = () => CONFIG.tema === "claro" || CONFIG.tema === "oscuro" ? CONFIG.tema : oscuroSistema.matches ? "oscuro" : "claro";
function aplicarTema() {
  if (temaRanked) document.documentElement.dataset.tema = "oscuro";
  else if (CONFIG.tema === "claro" || CONFIG.tema === "oscuro") document.documentElement.dataset.tema = CONFIG.tema;
  else delete document.documentElement.dataset.tema;
  document.documentElement.classList.toggle("rk-forzado", temaRanked);
  const b = document.getElementById("ir-tema");
  // Guiño: el botón muestra el modo actual. Lunatone de noche, Solrock de día.
  const oscuro = temaRanked || temaEfectivo() === "oscuro";
  document.documentElement.classList.toggle("oscuro", oscuro);
  if (b) b.innerHTML = `<img src="${BASE}${oscuro ? 337 : 338}.png" alt="${oscuro ? "Lunatone" : "Solrock"}">`;
  if (b) b.title = oscuro ? "Modo oscuro (Lunatone). Toca para pasar a claro" : "Modo claro (Solrock). Toca para pasar a oscuro";
}
oscuroSistema.addEventListener?.("change", aplicarTema);
document.getElementById("ir-tema").onclick = () => { CONFIG.tema = temaEfectivo() === "oscuro" ? "claro" : "oscuro"; guardarConfig(); aplicarTema(); };
aplicarTema();

// ---------- Novedades (changelog) ----------
// Secciones según los botones del inicio, con el mismo sprite
const SECCIONES_NOV = [
  ["live", "Torneo LIVE", 94], ["ranked", "Ranked", 150], ["amistoso", "Amistoso", 700], ["dia", "Copa del día", 251],
  ["copas", "Copas", 445], ["coleccion", "Mi colección", 143], ["pokemon", "Pokémon", 25], ["general", "General", 441],
];
// Un texto suelto que parte con el nombre de un modo cae en su sección
const PREFIJOS_NOV = [["Torneo LIVE. ", "live"], ["Copa en vivo. ", "live"], ["Ranked. ", "ranked"], ["Amistoso. ", "amistoso"], ["Duelos. ", "amistoso"],
  ["Rival al azar. ", "amistoso"], ["Copa del día. ", "dia"], ["Copa roguelike. ", "copas"], ["Liga Bebé. ", "copas"], ["Copas. ", "copas"], ["Mi colección. ", "coleccion"]];
const cambioNov = (c) => {
  if (Array.isArray(c)) return { sec: SECCIONES_NOV.some(([k]) => k === c[0]) ? c[0] : "general", txt: c[1] };
  const p = PREFIJOS_NOV.find(([pre]) => c.startsWith(pre));
  return p ? { sec: p[1], txt: c.slice(p[0].length) } : { sec: "general", txt: c };
};
const versionesNov = () => NOVEDADES.filter((v) => v.cambios?.length);
const claveNov = () => { const v = versionesNov()[0]; return v ? v.version || v.fecha || "nuevo" : ""; };
const nombreVersion = (v) => (v.version ? `Versión ${v.version}` : "Lo más nuevo");
let filtroNov = "todo";
function novedades() {
  CONFIG.novVista = claveNov(); guardarConfig();
  const fmt = (f) => new Intl.DateTimeFormat(document.documentElement.lang || "es", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${f}T12:00:00Z`));
  const vers = versionesNov().map((v) => ({ ...v, items: v.cambios.map(cambioNov) }));
  const hay = new Set(vers.flatMap((v) => v.items.map((i) => i.sec)));
  const secs = SECCIONES_NOV.filter(([k]) => hay.has(k));
  if (filtroNov !== "todo" && !hay.has(filtroNov)) filtroNov = "todo";
  const filtros = `<div class="nov-filtros">${[["todo", "Todo", null], ...secs].map(([k, n, sp]) =>
    `<button class="pildora${filtroNov === k ? " on" : ""}" data-nov="${k}">${sp ? img(POR_ID.get(sp)) : `<span class="nov-todo">★</span>`} ${n}</button>`).join("")}</div>`;
  const lista = () => vers.map((v) => {
    const solo = filtroNov !== "todo";
    const grupos = secs.filter(([k]) => !solo || filtroNov === k)
      .map(([k, n, sp]) => [n, sp, v.items.filter((i) => i.sec === k)]).filter((g) => g[2].length);
    if (!grupos.length) return "";
    return `<div class="carta nov"><div class="nov-cab"><div><span class="nov-ver">${nombreVersion(v)}</span>${v.titulo ? `<b>${esc(v.titulo)}</b>` : ""}</div>${v.fecha ? `<span>${fmt(v.fecha)}${v.hora ? ` · ${v.hora}` : ""}</span>` : ""}</div>
      ${grupos.map(([n, sp, it]) => `<div class="nov-sec">${solo ? "" : `<h4>${img(POR_ID.get(sp))}${n}</h4>`}
        <ul>${it.map((i) => `<li>${esc(i.txt)}</li>`).join("")}</ul></div>`).join("")}</div>`;
  }).join("");
  pantalla(`<div class="nov-pag"><h2>Novedades</h2><p class="sub">Lo que va cambiando en Poké FC, versión por versión. Si encuentras un error o tienes una idea, cuéntanos en Discord.</p>
    ${filtros}<div class="novedades" id="nov-lista">${lista()}</div>
    <div class="fila" style="margin-top:14px"><button class="btn sec" id="volver">Volver al inicio</button></div></div>`);
  $$("[data-nov]").forEach((b) => (b.onclick = () => {
    filtroNov = b.dataset.nov;
    $$("[data-nov]").forEach((x) => x.classList.toggle("on", x === b));
    $("#nov-lista").innerHTML = lista();
  }));
  $("#volver").onclick = inicio; scrollTo(0, 0);
}

// ---------- Llave del Torneo LIVE ----------
// Cuartos y semis a ida y vuelta. Se define por el global y, si queda igual, a penales en la vuelta. La final es a un partido.
const ETAPAS_LLAVE = { 2: "Final", 4: "Semifinal", 8: "Cuartos de final" };
const nuevaLlave = (orden) => ({ orden: [...orden], etapas: [], serie: null });
const fotoLlave = (ll) => ({ orden: ll.orden, etapas: ll.etapas.map((e) => e.map((x) => ({ ...x, g: [...x.g] }))) });
// Los partidos de la ronda. vivos va en el orden de la llave.
function crucesLlave(ll, vivos) {
  if (!ll.serie) {
    ll.serie = [];
    for (let i = 0; i + 1 < vivos.length; i += 2) ll.serie.push({ x: vivos[i], y: vivos[i + 1], g: [0, 0], ida: null, pen: null, gan: null, jugados: 0, dos: vivos.length >= 4 });
    ll.etapas.push(ll.serie);
  }
  const s0 = ll.serie[0];
  const nombre = (ETAPAS_LLAVE[vivos.length] || "Ronda") + (!s0.dos ? "" : s0.jugados ? " · vuelta" : " · ida");
  return { nombre, ida: s0.dos && !s0.jugados, cruces: ll.serie.map((s) => (s.jugados
    ? { a: s.y, b: s.x, s, opts: { eliminatoria: true, ida: [s.g[1], s.g[0]] } }
    : { a: s.x, b: s.y, s, opts: { eliminatoria: !s.dos } })) };
}
// Anota el resultado y devuelve quien queda fuera (null si fue la ida)
function anotarLlave(ll, c, res) {
  const s = c.s, [ga, gb] = res.goles;
  if (s.jugados) { s.g = [s.g[0] + gb, s.g[1] + ga]; s.pen = res.penales && [res.penales[1], res.penales[0]]; }
  else { s.g = [ga, gb]; s.pen = res.penales; if (s.dos) s.ida = [ga, gb]; }
  s.jugados++;
  if (s.dos && s.jugados < 2) return null;
  s.gan = res.ganador === "A" ? c.a : c.b;
  if (ll.serie.every((x) => x.gan)) ll.serie = null;
  return s.gan === s.x ? s.y : s.x;
}
const marcadorRes = (res) => `${res.goles[0]} - ${res.goles[1]}${res.penales ? ` <small>(pen. ${res.penales[0]}-${res.penales[1]})</small>` : ""}${res.global ? ` <small>· global ${res.global[0]}-${res.global[1]}</small>` : ""}`;
// Texto bajo el partido para quien jugó (o para los dos en un mismo dispositivo)
const avisoLlave = (res, pierde, nom) => (!res.global && !pierde ? "Partido de ida. Todo se define en la vuelta." : `${res.global ? `Global ${res.global[0]}-${res.global[1]}. ` : ""}${nom} queda eliminado.`);
const COLOR_LLAVE = ["#6d5bd0", "#e0623a", "#2c6fd6", "#d64545", "#2f9e4f", "#f2b705", "#e05fa8", "#16a3b8"];
// La llave dibujada, como un cuadro de Mundial. Mitad a cada lado y la copa al medio.
// info(x) da { nombre, dueno, color, mio }. anim = etapa recién definida, para pintar el camino del ganador.
function llaveVivoHTML(ll, info, { trofeo = "esfera", anim = -1, oculto = false } = {}) {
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
function sorteoLlave(ll, info, { trofeo, titulo = "Sorteo de la llave", plazo = null } = {}) {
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

// ---------- Estadísticas de balance (/stats) ----------
// Lo que suben los navegadores (js/estadisticas.js). Picks, goles y arqueros por Pokémon, en el rango de días que elijas.
// Las tasas solo se calculan con muestra suficiente. Si no, salen con guion y quedan al final al ordenar.
const EST_INICIO = "2026-12-06";
const EST_TOTALES = ["o", "e", "p", "g", "q", "a", "r"];
const EST_VISTAS = {
  draft: { n: "Draft", orden: "pe", min: ["o", 10], cols: [["o", "Ofrecido"], ["e", "Elegido"], ["pe", "% elegido", "Veces elegido sobre veces ofrecido en el draft"]] },
  goles: { n: "Goles", orden: "g", min: ["p", 5], cols: [["p", "Partidos"], ["g", "Goles"], ["gp", "Goles/PJ", "Goles por partido jugado"]] },
  arco: { n: "Arqueros", orden: "pa", min: ["q", 3], cols: [["q", "Partidos"], ["a", "Atajadas"], ["r", "Recibidos"], ["pa", "% atajadas", "Atajadas sobre remates al arco (atajadas más goles recibidos)"], ["rp", "Recibidos/PJ", "Goles recibidos por partido en el arco"]] },
};
let estVista = "draft", estRango = 7, estOrden = null, estAsc = false;
async function estadisticas() {
  const dia = (d) => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
  pantalla(`<div class="est-pag"><h2>Estadísticas de balance</h2>
    <p class="sub">Picks, goles y arqueros de los partidos jugados. Toca una columna para ordenar, y otra vez para verla al revés.</p>
    <div class="est-ctrl"><div class="seg" id="est-rango">${[[1, "Hoy"], [7, "7 días"], [30, "30 días"], [0, "Todo"]].map(([d, n]) =>
      `<button data-r="${d}" class="${d === estRango ? "on" : ""}">${n}</button>`).join("")}</div>
      <div class="seg" id="est-vista">${Object.entries(EST_VISTAS).map(([k, v]) => `<button data-v="${k}" class="${k === estVista ? "on" : ""}">${v.n}</button>`).join("")}</div>
      <input id="est-buscar" class="est-buscar" placeholder="Buscar Pokémon" autocomplete="off"></div>
    <div class="carta est-carta"><p class="sub est-resumen" id="est-resumen">Cargando...</p><div class="est-tabla" id="est-tabla"></div></div>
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
    tot = null; $("#est-resumen").textContent = "Cargando..."; $("#est-tabla").innerHTML = "";
    const hasta = dia(0), desde = estRango ? dia(estRango - 1) : EST_INICIO;
    for (let i = 0; i < 40 && !NUBE.nubeLista(); i++) await new Promise((ok) => setTimeout(ok, 200));   // al entrar directo a /stats
    try {
      tot = EST.juntar(await NUBE.bajarEstadisticas(desde, hasta));
      $("#est-resumen").textContent = `${tot.n} ${tot.n === 1 ? "partido" : "partidos"} · ${desde === hasta ? hasta : `${desde} a ${hasta}`}. Las tasas piden un mínimo de ${EST_VISTAS.draft.min[1]} ofertas, ${EST_VISTAS.goles.min[1]} partidos o ${EST_VISTAS.arco.min[1]} en el arco.`;
      tabla();
    } catch (e) { $("#est-resumen").textContent = "No se pudieron cargar las estadísticas."; }
  };
  $$("#est-rango [data-r]").forEach((b) => (b.onclick = () => { estRango = +b.dataset.r; $$("#est-rango button").forEach((x) => x.classList.toggle("on", x === b)); cargar(); }));
  $$("#est-vista [data-v]").forEach((b) => (b.onclick = () => { estVista = b.dataset.v; estOrden = null; estAsc = false; $$("#est-vista button").forEach((x) => x.classList.toggle("on", x === b)); tabla(); }));
  $("#est-buscar").oninput = tabla;
  cargar();
}

// ---------- Copa en vivo ----------
const VIDAS = 10;
const dano = (dif, ronda, penales) => (penales ? 1 : 1 + Math.min(3, dif)) + (ronda >= 5 ? 1 : 0) + (ronda >= 9 ? 1 : 0);

async function copaVivo() {
  const rng = new Azar();
  const conf = await new Promise((ok) => {
    let n = 3, modo = "vidas", act = 0, rapido = CONFIG.vivoRapido !== false;
    const noms = [], forms = [];
    const leer = () => { for (let i = 0; i < 8; i++) { const x = $(`#n${i}`), f = $(`#f${i}`); if (x) noms[i] = x.value; if (f) forms[i] = f.value; } };
    const render = () => {
      if (modo === "llave" && n !== 4 && n !== 8) modo = "vidas";
      act = Math.min(act, n - 1);
      pantalla(`<div class="armar vivo-conf"><div class="carta armar-izq">
        <h2 class="armar-titulo">Torneo LIVE · en este dispositivo</h2><p class="sub" style="margin:-8px 0 12px">De 3 a 8 jugadores en este dispositivo. Cada uno arma su equipo y después se juega ronda a ronda. Puedes ver los partidos o pedir solo los resultados.</p>
        <div class="vivo-ops"><div><label>Jugadores</label>
          <div class="vivo-n">${[3, 4, 5, 6, 7, 8].map((k) => `<button class="form-btn ${k === n ? "on" : ""}" data-n="${k}">${k}</button>`).join("")}</div></div>
          <div><label>Formato</label>
          <div class="variantes" style="margin-top:0"><button class="var-btn ${modo === "vidas" ? "on" : ""}" data-modo="vidas">Con vidas</button>
            <button class="var-btn ${modo === "llave" ? "on" : ""}" data-modo="llave" ${n === 4 || n === 8 ? "" : "disabled"}>Llave (4 u 8 jugadores)</button></div></div></div>
        <div class="reglas">${modo === "vidas" ? `<b>Con vidas.</b> Todos parten con ${VIDAS} vidas y juegan todas las rondas, con cruces sorteados.
          El que pierde un partido baja 1 vida más 1 por cada gol de diferencia (máximo 4). Si se define a penales, baja solo 1.
          Desde la ronda 5 cada derrota quita 1 vida extra, y desde la ronda 9 otra más. Si quedan impares, uno juega contra un club de la CPU.
          Gana el último que queda con vidas.` : `<b>Llave.</b> Eliminación directa, como un torneo. Los cruces se sortean al inicio y quien gana avanza.
          Cuartos y semis son a ida y vuelta. Si el global queda igual, penales en la vuelta. La final es a un partido.`}</div>
        <div class="vivo-ops" style="margin-top:10px"><div><label>Draft</label>
          <div class="variantes" style="margin-top:0"><button class="var-btn ${rapido ? "on" : ""}" data-rap="1" title="Cada uno arma su equipo completo y pasa el dispositivo una sola vez">De una vez (rápido)</button>
            <button class="var-btn ${rapido ? "" : "on"}" data-rap="0" title="Una elección por turno, alternando el orden">Alternado</button></div></div></div>
        <label>Equipos</label>
        <div class="vivo-equipos ${n > 4 ? "dos" : ""}">${Array.from({ length: n }, (_, i) => `<div class="vivo-eq ${i === act ? "on" : ""}" data-i="${i}"><span class="num">${i + 1}</span>
          <input type="text" id="n${i}" maxlength="22" value="${esc(noms[i] ?? `Equipo ${i + 1}`)}" aria-label="Nombre del equipo ${i + 1}">
          <select id="f${i}" aria-label="Formación del equipo ${i + 1}">${Object.keys(FORMACIONES).map((f) => `<option ${f === (forms[i] || "4-3-3 Contención") ? "selected" : ""}>${f}</option>`).join("")}</select></div>`).join("")}</div>
        <div class="fila" style="margin-top:12px"><button class="btn acento" id="ok">Empezar el draft</button></div>
        </div><div class="armar-der"><p class="vivo-ver" id="vivo-ver"></p><div id="vivo-cancha"></div></div></div>`);
      const verCancha = () => {
        const nom = $(`#n${act}`).value.trim() || `Equipo ${act + 1}`, f = $(`#f${act}`).value;
        $("#vivo-ver").innerHTML = `<b>${esc(nom)}</b> · ${esc(f)}`;
        $("#vivo-cancha").innerHTML = canchaHTML(nuevoEquipo(nom, f));
        $$(".vivo-eq").forEach((x) => x.classList.toggle("on", +x.dataset.i === act));
      };
      $$(".vivo-eq").forEach((x) => {
        const i = +x.dataset.i, elegir = () => { if (act !== i) { act = i; verCancha(); } };
        x.addEventListener("focusin", elegir); x.addEventListener("click", elegir);
        $(`#f${i}`).onchange = () => { act = i; verCancha(); };
        $(`#n${i}`).oninput = () => { if (act === i) $("#vivo-ver b").textContent = $(`#n${i}`).value.trim() || `Equipo ${i + 1}`; };
      });
      verCancha();
      $$("[data-n]").forEach((b) => (b.onclick = () => { leer(); n = +b.dataset.n; render(); }));
      $$("[data-modo]").forEach((b) => (b.onclick = () => { leer(); modo = b.dataset.modo; render(); }));
      $$("[data-rap]").forEach((b) => (b.onclick = () => { leer(); rapido = b.dataset.rap === "1"; CONFIG.vivoRapido = rapido; guardarConfig(); render(); }));
      $("#ok").onclick = () => ok({ modo, rapido, equipos: Array.from({ length: n }, (_, i) => ({ nombre: ($(`#n${i}`).value.trim() || `Equipo ${i + 1}`).slice(0, 22), formacion: $(`#f${i}`).value })) });
    };
    render();
  });
  const llave = conf.modo === "llave";
  const jug = conf.equipos.map((c, i) => {
    const eq = nuevoEquipo(c.nombre, c.formacion); eq.canteranos = true;
    if (i === 0) miEntrenador(eq); else { const [s, n] = rng.choice(ENTRENADORES.slice(0, 20)); eq.entrenador = s; eq.dt = n; }
    return { eq, vidas: llave ? 1 : VIDAS, inv: [], dif: 0 };
  });
  if (llave) rng.shuffle(jug);   // la llave se sortea una vez y queda fija
  const ll = llave ? nuevaLlave(jug) : null, trofeo = trofeoDe(jug.map((j) => j.eq.nombre).join() + rng.random());
  const infoLl = (j) => ({ nombre: j.eq.nombre, color: colorValido(j.eq.color) });
  const usados = new Set();
  let vuelta = 0;
  // Draft rápido: cada uno arma su equipo completo de una vez y pasa el dispositivo una sola vez
  if (conf.rapido) for (const j of jug) {
    await overlay(`Turno de ${esc(j.eq.nombre)}`, "Arma tu equipo completo. Después pásale el dispositivo al siguiente, y que nadie más mire.");
    await draftCompletoUI(j.eq, usados, () => rng, `<p class="sub">Draft de <b>${esc(j.eq.nombre)}</b></p>`);
  }
  while (!jug.every((j) => draftCompleto(j.eq))) {
    vuelta++;
    const orden = vuelta % 2 ? jug : [...jug].reverse();
    for (const j of orden) {
      if (draftCompleto(j.eq)) continue;
      await overlay(`Turno de ${esc(j.eq.nombre)}`, `Draft · vuelta ${vuelta} de ${11 + TAM_BANCA}. Pásale el dispositivo y que nadie más mire.`);
      await turnoDraft(j.eq, usados, () => rng, `<p class="sub">Vuelta ${vuelta} de ${11 + TAM_BANCA} · turno de <b>${esc(j.eq.nombre)}</b></p>`);
    }
  }
  const col = COL.cargar();
  jug.forEach((j) => COL.registrarEquipo(col, j.eq));
  COL.guardar(col);
  if (llave) await sorteoLlave(ll, infoLl, { trofeo });
  const orden = (x, y) => (y.vidas > 0) - (x.vidas > 0) || (x.vidas > 0 && y.vidas > 0 ? y.vidas - x.vidas : 0) || y.dif - x.dif;   // vivos por vidas, el resto por diferencia de goles
  const tabla = () => tablaStats(jug, llave, orden);
  let ultimo = new Map();
  const est = {};
  for (let ronda = 1; ronda <= 15; ronda++) {
    let vivos = jug.filter((j) => j.vidas > 0);
    if (vivos.length <= 1) break;
    if (!llave) rng.shuffle(vivos);
    for (let i = 0; !llave && i + 1 < vivos.length; i += 2) {
      if (ultimo.get(vivos[i]) === vivos[i + 1] && i + 2 < vivos.length) [vivos[i + 1], vivos[i + 2]] = [vivos[i + 2], vivos[i + 1]];
    }
    const cruces = [], cl = llave ? crucesLlave(ll, vivos) : null;
    if (cl) cl.cruces.forEach((c) => cruces.push([c.a, c.b, c]));
    else for (let i = 0; i + 1 < vivos.length; i += 2) cruces.push([vivos[i], vivos[i + 1]]);
    if (!llave && vivos.length % 2) {
      const fuera = jug.filter((j) => j.vidas <= 0);
      if (fuera.length) {
        const f = copiaEq(rng.choice(fuera).eq);
        f.nombre += " (eliminado)";
        cruces.push([vivos[vivos.length - 1], { eq: f, cpu: true }]);
      } else {
        const f = equipoClub(sortearClubes(rng, 1)[0], rng, new Set(), 1 + Math.min(2, Math.floor(ronda / 3)));
        f.nombre += " (CPU)";
        autoAsignar(f, rng.sample(Object.keys(OBJETOS), Math.min(14, ronda)));
        cruces.push([vivos[vivos.length - 1], { eq: f, cpu: true }]);
      }
    }
    let verRapido = false;
    const nombreRonda = cl ? cl.nombre : `Ronda ${ronda}`, etapa = ll ? ll.etapas.length - 1 : -1;
    await new Promise((ok) => {
      pantalla(`<h2>${nombreRonda}</h2>${ll ? llaveVivoHTML(ll, infoLl, { trofeo }) : `<div class="carta">${tabla()}</div>`}<h3 style="margin-top:16px">Partidos</h3>
        <div class="lista-j">${cruces.map(([a, b]) => `<div class="it" style="grid-template-columns:1fr auto 1fr"><b>${esc(a.eq.nombre)}</b><span>vs</span><b style="text-align:right">${esc(b.eq.nombre)}</b></div>`).join("")}</div>
        <div class="fila" style="margin-top:14px"><button class="btn acento" id="ok">Ver los partidos</button><button class="btn sec" id="rap" title="Se juegan todos al tiro y ves solo los marcadores">Solo resultados</button></div>`);
      $("#ok").onclick = () => ok(false); $("#rap").onclick = () => { verRapido = true; ok(); };
    });
    const resumen = [];
    for (const [a, b, c] of cruces) {
      ultimo.set(a, b); ultimo.set(b, a);
      const res = simular(a.eq, b.eq, rng, c ? c.opts : { eliminatoria: true });
      const [ga, gb] = res.goles;
      for (const x of [a, b]) if (!x.cpu) sumarEst(est, res, a.eq, b.eq, x.eq);
      const pierde = c ? anotarLlave(ll, c, res) : res.ganador === "A" ? b : a;
      const d = llave ? 1 : dano(Math.abs(ga - gb), ronda, !!res.penales);
      if (!a.cpu) a.dif += ga - gb;
      if (!b.cpu) b.dif += gb - ga;
      anotarStats(a, b, res);
      let extra = "";
      for (const [x, l] of [[a, "A"], [b, "B"]]) {
        if (x.cpu) continue;
        registrarPartido(col, res, l);
        const ev = revisarEvoluciones(POR_ID, x.eq, res, rng, true);
        ev.forEach((e) => { extra += `<div class="aviso">${esc(x.eq.nombre)} · ${esc(e.texto)}</div>`; });
        x.evos = ev;
      }
      if (llave) { if (pierde) pierde.vidas -= d; if (pierde || !verRapido) extra += `<div class="aviso">${avisoLlave(res, pierde, esc(pierde?.eq.nombre || ""))}</div>`; }
      else if (!pierde.cpu) { pierde.vidas -= d; extra += `<div class="aviso">${esc(pierde.eq.nombre)} pierde ${d} vida${d > 1 ? "s" : ""}.</div>`; }
      COL.guardar(col);
      const vid = (x) => (x.cpu || llave ? "" : `♥ ${x.vidas + (x === pierde ? d : 0)}`);   // vidas con que entraron al partido
      if (verRapido) resumen.push({ a, b, res, extra });
      else await verPartido(res, a.eq, b.eq, { titulo: nombreRonda, mio: null, extraFinal: extra, etiquetas: { A: vid(a), B: vid(b) } });
      if (!verRapido) for (const x of [a, b]) if (!x.cpu && x.evos?.length) { await elegirEvoluciones(x.evos, x.eq); x.evos = null; }
    }
    if (verRapido || llave) {
      await new Promise((ok) => {
        pantalla(`<div class="centrado ${llave ? "lv-pant" : ""}"><h2>${nombreRonda} · resultados</h2>
          ${verRapido ? `<div class="lista-j" style="width:100%">${resumen.map(({ a, b, res }) => `<div class="it" style="grid-template-columns:1fr auto 1fr"><b>${esc(a.eq.nombre)}</b><span class="tl-res">${marcadorRes(res)}</span><b style="text-align:right">${esc(b.eq.nombre)}</b></div>`).join("")}</div>
          <div style="width:100%;margin-top:10px">${cl?.ida ? `<div class="aviso">Partidos de ida. Todo se define en la vuelta.</div>` : ""}${resumen.map((x) => x.extra).join("")}</div>` : ""}
          ${ll ? llaveVivoHTML(ll, infoLl, { trofeo, anim: ll.etapas[etapa].every((x) => x.gan) ? etapa : -1 }) : `<div class="carta" style="margin-top:12px;width:100%">${tabla()}</div>`}
          <div class="fila" style="margin-top:14px"><button class="btn acento" id="ok">Seguir</button></div></div>`);
        $("#ok").onclick = ok;
      });
      for (const { a, b } of resumen) for (const x of [a, b]) if (!x.cpu && x.evos?.length) { await elegirEvoluciones(x.evos, x.eq); x.evos = null; }
    }
    vivos = jug.filter((j) => j.vidas > 0);
    if (vivos.length <= 1) break;
    for (const j of [...vivos].sort((x, y) => x.vidas - y.vidas || x.dif - y.dif)) {
      await overlay(`Recompensa de ${esc(j.eq.nombre)}`, llave ? (cl.ida ? "Se viene la vuelta. Elige tu recompensa." : "Pasaste de ronda. Elige tu recompensa.") : `Tienes ${j.vidas} vidas. Elige primero el que va peor.`);
      const ops = opcionesRecompensa(rng, j.inv);
      const el = await new Promise((ok) => {
        pantalla(`<div class="pant-rec"><h2>${esc(j.eq.nombre)} · recompensa</h2><div class="recompensas">${ops.map((o, i) => {
          return tarjetaRec(o, i);
        }).join("")}</div></div>`);
        $$("[data-i]").forEach((b) => (b.onclick = () => ok(ops[+b.dataset.i])));
      });
      await aplicarRecompensa(el, j.eq, j.inv, usados, rng);
      await pantallaCambios(j.eq, `${esc(j.eq.nombre)} · cambios`);
    }
  }
  const campeon = [...jug].sort(orden)[0];
  enJuego = false;
  pantalla(`<div class="tl-final">
    <div class="aviso campeon tl-campeon">${trofeoSVG(trofeo, { alto: 120 })}<div><small>${TROFEOS[trofeo].n} · Torneo LIVE</small>
      <span class="tl-c-nom">¡${esc(campeon.eq.nombre)} es campeón!</span><span class="sub">${esc(campeon.eq.formacion)}</span></div></div>
    <div class="tl-fila ${ll ? "lv-fin" : ""}"><div class="tl-col-cancha">${canchaHTML(campeon.eq)}</div>
      <div class="carta tl-col-tabla"><h3>${ll ? "La llave" : "Tabla final"}</h3>${ll ? llaveVivoHTML(ll, infoLl, { trofeo }) : tabla()}
        <div class="fila" style="margin-top:14px;justify-content:center"><button class="btn acento" id="ok">Volver al inicio</button></div></div></div>
    ${estadisticasHTML(est)}</div>`);
  $("#ok").onclick = inicio;
}

// ---------- Torneo LIVE ----------
// Salas abiertas a la vista, crear una (pública o con clave), entrar con código, o jugar en un mismo dispositivo
// Campo de clave con puntos y un ojo para verla
const OJO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5C6.5 5 2.7 9.2 1.5 12c1.2 2.8 5 7 10.5 7s9.3-4.2 10.5-7C21.3 9.2 17.5 5 12 5zm0 11.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm0-2.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" fill="currentColor"/></svg>`;
const campoClave = (attrs, extra = "") => `<span class="clave-ojo" ${extra}><input type="text" ${attrs} maxlength="20" placeholder="Clave" autocomplete="off" spellcheck="false"><button type="button" class="ojo" aria-label="Mostrar la clave" title="Mostrar la clave">${OJO}</button></span>`;
document.addEventListener("click", (e) => {
  const b = e.target.closest?.(".clave-ojo .ojo");
  if (!b) return;
  const inp = b.parentElement.querySelector("input"), ver = !inp.classList.contains("ver");
  inp.classList.toggle("ver", ver); b.classList.toggle("on", ver);
  b.title = b.ariaLabel = ver ? "Ocultar la clave" : "Mostrar la clave";
  inp.focus();
});

function torneoLive() {
  detenerTorneo();
  let dejar = null;
  const salir = () => { dejar?.(); dejar = null; };
  const nube = NUBE.nubeActiva();
  pantalla(`<div class="tl-lobby"><div class="tl-cab"><h2>Torneo LIVE</h2><p class="sub">De 3 a 8 jugadores, cada uno desde su dispositivo. Con vidas o en llave.</p></div>
    <div class="tl-cols">
      <div class="carta tl-abiertas"><h3>Salas abiertas</h3><div id="tl-lista" class="tl-salas"><p class="sub">${nube ? "Buscando salas…" : "El juego online no está disponible ahora."}</p></div></div>
      <div class="tl-acciones">
        <div class="carta"><h3>Crear sala</h3>
          <input type="text" id="tl-nombre" maxlength="40" placeholder="Nombre de la sala (opcional)">
          <label class="tl-priv"><input type="checkbox" id="tl-priv"> Privada, con clave</label>
          ${campoClave('id="tl-clave"', 'id="tl-clave-c" hidden')}
          <button class="btn acento" id="tl-crear" ${nube ? "" : "disabled"}>Crear sala</button><p class="sub tl-err" id="tl-err-c"></p></div>
        <div class="carta"><h3>Entrar con código</h3>
          <div class="fila" style="flex-wrap:nowrap"><input type="text" id="tl-cod" maxlength="5" placeholder="ABCDE" class="tl-cod"><button class="btn sec" id="tl-unir">Entrar</button></div>
          <p class="sub tl-err" id="tl-err-u"></p></div>
        <button class="carta live-op chico" id="tl-local">${img(POR_ID.get(94))}<div><b>En este dispositivo</b><span>Se pasan el celular o el computador y cada uno hace su draft por turnos.</span></div></button>
      </div></div></div>`);
  $("#tl-priv").onchange = () => { $("#tl-clave-c").hidden = !$("#tl-priv").checked; if ($("#tl-priv").checked) $("#tl-clave").focus(); };
  $("#tl-local").onclick = () => { salir(); copaVivo(); };
  const entrar = (codigo, clave = "") => { salir(); torneoOnline(codigo, { clave }); };
  const unir = () => { const c = $("#tl-cod").value.trim().toUpperCase(); if (c.length === 5) entrar(c); else $("#tl-err-u").textContent = "El código tiene 5 letras."; };
  $("#tl-unir").onclick = unir; $("#tl-cod").onkeydown = (e) => { if (e.key === "Enter") unir(); };
  $("#tl-crear").onclick = async () => {
    const priv = $("#tl-priv").checked, clave = $("#tl-clave").value.trim();
    if (priv && clave.length < 3) { $("#tl-err-c").textContent = "La clave necesita al menos 3 caracteres."; return; }
    if (!NUBE.usuario()) { $("#tl-err-c").innerHTML = `Para crear una sala tienes que <a href="#" id="tl-login">iniciar sesión</a>. Para entrar a una basta un nombre.`; $("#tl-login").onclick = (e) => { e.preventDefault(); menuEntrar(); }; return; }
    $("#tl-crear").disabled = true;
    try {
      const codigo = await NUBE.crearTorneo("vidas", { nombre: $("#tl-nombre").value.trim(), clave: priv ? clave : "", foto2: urlEntrenador(CONFIG.entrenador || "red") });
      entrar(codigo, priv ? clave : "");
    } catch (e) { $("#tl-crear").disabled = false; $("#tl-err-c").textContent = "No se pudo crear la sala. Prueba de nuevo."; }
  };
  if (!nube) return;
  const pintar = (salas) => {
    const el = document.getElementById("tl-lista");
    if (!el) return salir();
    if (salas === null) { el.innerHTML = `<p class="sub">No se pudieron cargar las salas.</p>`; return; }
    if (!salas.length) { el.innerHTML = `<p class="sub">No hay salas abiertas ahora. ¡Crea la primera!</p>`; return; }
    el.innerHTML = salas.map((t) => {
      const js = Object.values(t.jugadores || {}).sort((a, b) => a.orden - b.orden), n = js.length;
      return `<div class="tl-sala-it ${t.privada ? "priv" : ""}"><div class="tl-sala-info"><b>${t.privada ? "🔒 " : ""}${esc(t.nombreSala || `Sala de ${t.anfitrion.nombre}`)}</b>
        <small>${t.modo === "llave" ? "Llave" : "Con vidas"} · ${n}/8 jugadores</small>
        <div class="tl-caras">${js.slice(0, 8).map((j) => fotoJugador(j)).join("")}</div></div>
        ${t.privada ? campoClave(`class="tl-clave-in" data-cl="${t.codigo}"`, 'class="clave-ojo tl-clave-caja"') : ""}
        <button class="btn acento" data-entrar="${t.codigo}" ${n >= 8 ? "disabled" : ""}>${n >= 8 ? "Llena" : "Entrar"}</button></div>`;
    }).join("");
    $$("[data-entrar]").forEach((b) => (b.onclick = () => {
      const c = b.dataset.entrar, inp = $(`[data-cl="${c}"]`);
      if (inp && !inp.value.trim()) { inp.focus(); inp.classList.add("falta"); return; }
      entrar(c, inp ? inp.value.trim() : "");
    }));
    $$(".tl-clave-in").forEach((i) => (i.onkeydown = (e) => { if (e.key === "Enter") $(`[data-entrar="${i.dataset.cl}"]`).click(); }));
  };
  // Espera a que la nube esté lista para escuchar las salas
  let intentos = 0;
  const empezar = () => { try { dejar = NUBE.escucharSalasAbiertas(pintar); } catch (e) { if (++intentos < 20) setTimeout(empezar, 300); } };
  empezar();
}
// Foto de un jugador en la sala. Su entrenador, o la foto de su cuenta si la eligió en Mi cuenta
// Nombre de una persona. El del creador del juego sale de otro color.
// Nombre de un jugador. El creador lleva su degradado y quien está en el Discord puede llevar un color plano.
// Los devs pueden elegir otro degradado o un color plano. Sin elección llevan el degradado aurora.
// El equipo del Discord (🛠️ Dev y 🟨 Árbitro) también lleva el degradado, según sus roles.
const nomJ = (nombre, uid) => {
  const c = NUBE.colorDe(uid), rol = NUBE.rolEquipo(uid);
  if (rol) {
    const t = rol === "dev" ? "Creador de Poké FC" : "Árbitro de Poké FC";
    return NUBE.COLORES_NOMBRE.includes(c) ? `<span class="nombre-color nc-${c}" title="${t}">${esc(nombre)}</span>`
      : `<span class="nombre-dev ${c ? `nd-${c}` : ""}" title="${t}">${esc(nombre)}</span>`;
  }
  return NUBE.COLORES_NOMBRE.includes(c) ? `<span class="nombre-color nc-${c}" title="Miembro del Discord">${esc(nombre)}</span>` : esc(nombre);
};
const fotoJugador = (j) => j.foto ? `<img src="${esc(soloEntrenador(j.foto))}" alt="${esc(j.nombre)}" title="${esc(j.nombre)}" referrerpolicy="no-referrer" class="tl-foto">`
  : j.dt ? `<img src="${esc(j.dt)}" alt="${esc(j.nombre)}" title="${esc(j.nombre)}" class="tl-foto dt">` : `<span class="tl-ini" title="${esc(j.nombre)}">${esc((j.nombre || "?")[0])}</span>`;

// Pide sesión. Crear una sala pide cuenta; para entrar basta un nombre de invitado.
async function sesionParaSala(titulo, crear) {
  if (NUBE.sesion() && !(crear && NUBE.esInvitado())) return true;
  if (crear) {
    pantalla(`<div class="centrado"><h2>${titulo}</h2><div class="aviso" id="d-pide-cuenta">Para crear una sala tienes que iniciar sesión. Así los demás saben quién organiza.</div>
      <div class="fila"><button class="btn acento" id="d-entrar">Iniciar sesión</button><button class="btn sec" id="d-unir2">Tengo un código</button><button class="btn sec" id="d-volver">Volver</button></div></div>`);
    $("#d-entrar").onclick = () => menuEntrar(); $("#d-volver").onclick = inicio;
    return new Promise((ok) => { $("#d-unir2").onclick = () => ok("codigo"); });
  }
  const nombre = await new Promise((ok) => {
    pantalla(`<h2>${titulo}</h2><div class="vs" id="d-pide-cuenta">
      <div class="carta"><h3>Con tu cuenta <small class="recomendado">Recomendado</small></h3>
        <p class="sub">Guardas tu colección y los demás ven tu avatar.</p>
        <button class="btn acento" id="d-entrar">Iniciar sesión</button></div>
      <div class="carta"><h3>Como invitado</h3><p class="sub">Juegas sin cuenta, solo con un nombre. No se guarda nada.</p>
        <div class="fila"><input id="d-nom" maxlength="20" placeholder="Tu nombre" value="${esc(CONFIG.nombreInvitado || "")}"><button class="btn sec" id="d-inv">Jugar</button></div></div></div>`);
    $("#d-entrar").onclick = () => menuEntrar();
    const jugar = () => { const n = $("#d-nom").value.trim(); if (n) ok(n.slice(0, 20)); else $("#d-nom").focus(); };
    $("#d-inv").onclick = jugar; $("#d-nom").onkeydown = (e) => { if (e.key === "Enter") jugar(); };
  });
  CONFIG.nombreInvitado = nombre; guardarConfig();
  try { await NUBE.entrarInvitado(nombre); return true; } catch (e) {
    pantalla(`<div class="aviso">No se pudo entrar como invitado. Prueba iniciando sesión.</div>`);
    return false;
  }
}

// Simula el torneo hasta la ronda r con los equipos que subió cada uno. Todos los dispositivos llegan al mismo resultado.
// ----- Juego automático de quien se fue -----
// Todo sale de la semilla del torneo, así cada dispositivo llega al mismo equipo sin que nadie lo suba.
const copiaEq = (eq) => JSON.parse(JSON.stringify(eq));
const idsEquipo = (eq) => new Set([...eq.casillas.filter((c) => c.jug).map((c) => c.jug.p), ...eq.banca.map((b) => b.p)].flatMap((p) => [p.id, p.base].filter(Boolean)));
// Termina el draft eligiendo como lo haría el reloj (la mejor casilla libre, después la banca). prog es el avance que alcanzó a subir.
function draftAutomatico(t, uid, prog) {
  let eq = prog ? JSON.parse(prog) : null;
  if (!eq) { eq = nuevoEquipo(`${t.jugadores[uid]?.nombre || "Entrenador"} FC`.slice(0, 22), "4-3-3 Contención"); eq.canteranos = true; }
  const usados = idsEquipo(eq);
  const rngDe = (e) => derivar(t.semilla, "oferta", uid, e.nOferta, e.banca.length, libres(e).map((i) => e.casillas[i].rol).join());
  for (let vuelta = 0; !draftCompleto(eq) && vuelta < 60; vuelta++) {
    const iArq = casillaArquero(eq);
    if (iArq >= 0 && !eq.casillas[iArq].jug) {
      const p = (eq.pendArq || ofertasArquero(POOL, eq, usados, rngDe))[0];
      delete eq.pendArq; colocar(eq, iArq, p); usados.add(p.id); continue;
    }
    const o = eq.pend || nuevaOferta(POOL, eq, usados, rngDe);
    delete eq.pend;
    const i = libres(eq).reduce((m, k) => (m < 0 || ratingEn(o, eq.casillas[k], pie(o)) > ratingEn(o, eq.casillas[m], pie(o)) ? k : m), -1);
    if (i >= 0) colocar(eq, i, o); else aBanca(eq, o);
    usados.add(o.id); if (o.base) usados.add(o.base);
  }
  return eq;
}
// Después de su partido evoluciona y recibe una recompensa al azar, igual que si eligiera
function avanzarAutomatico(t, uid, r, eq0, res, lado) {
  const eq = copiaEq(eq0), porId = new Map();
  for (const j of [...eq.casillas.filter((c) => c.jug).map((c) => c.jug), ...eq.banca]) porId.set(j.p.id, j.p);
  const jugaron = res.jugadores.filter(([l, j]) => l === lado && porId.has(j.p.id)).map(([l, j]) => [l, { ...j, p: porId.get(j.p.id) }]);
  const rAuto = derivar(t.semilla, "auto", r, uid);
  for (const e of revisarEvoluciones(POR_ID, eq, { jugadores: jugaron }, derivar(t.semilla, "evo", r, uid), true))
    e.jug.p = e.ramas ? evolucionarA(e.antes, rAuto.choice(e.ramas), e.bono) : e.despues;
  const inv = [...new Set(eq.casillas.map((c) => c.jug?.obj).filter(Boolean))];
  const rr = derivar(t.semilla, "recompensa", r, uid);
  const ops = opcionesRecompensa(rr, inv);
  if (!ops.length) return eq;
  const [tipo, o, rz = "comun"] = rAuto.choice(ops);
  const titulares = eq.casillas.filter((c) => c.jug);
  if (tipo === "objeto") { inv.push(o); autoAsignar(eq, inv); }
  else if (tipo === "entreno") {
    const c = rAuto.choice(titulares.filter((x) => x.rol !== "POR"));
    const claves = Object.entries(PESOS[c.rol]).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([k]) => k);
    c.jug.p = mejorar(c.jug.p, ENTRENO_RZ[rz], claves);
  } else if (tipo === "global") {
    const sube = (p) => ({ ...mejorar(p, GLOBAL_RZ[rz], ATRIBUTOS), entrenado: p.entrenado || 0 });
    for (const c of titulares) c.jug.p = sube(c.jug.p);
    for (const b of eq.banca) b.p = sube(b.p);
  } else {
    const usados = idsEquipo(eq);
    const cands = Array.from({ length: FICHAJE_RZ[rz][0] }, () => ofrecer(POOL, { casillas: [], banca: [] }, usados, rr, { excluir: parientes(POOL, pokesDe(eq)) }));
    const p = cands.reduce((m, x) => (Math.max(...Object.values(x.aj)) > Math.max(...Object.values(m.aj)) ? x : m));
    // Reemplaza a quien más mejora con el fichaje. Si no mejora a nadie, no ficha.
    let mejor = null, gana = 0;
    for (const c of titulares) { const d = ratingEn(p, c, pie(p)) - ratingEn(c.jug.p, c, c.jug.perfil); if (d > gana) { gana = d; mejor = c; } }
    if (mejor) { mejor.jug.p = p; mejor.jug.perfil = pie(p); }
  }
  return eq;
}

// Automático por tramos. Antes se guardaba un número (desde esa ronda en adelante), ahora una lista que se puede cerrar al volver.
const tramosAuto = (t, uid) => { const a = t?.auto?.[uid]; return Array.isArray(a) ? a : a ? [a] : []; };
const autoEnRonda = (t, uid, r) => tramosAuto(t, uid).filter((x) => x <= r).length % 2 === 1;
const autoAhora = (t, uid) => tramosAuto(t, uid).length % 2 === 1;

// Estadísticas de cada equipo en el torneo. PE son los empates que se definieron a penales.
const anotarStats = (a, b, res) => {
  const [ga, gb] = res.goles;
  for (const [x, f, c, l] of [[a, ga, gb, "A"], [b, gb, ga, "B"]]) {
    if (x.cpu) continue;
    const s = x.s || (x.s = { pj: 0, pg: 0, pe: 0, pp: 0, png: 0, pnp: 0, gf: 0, gc: 0 });
    s.pj++; s.gf += f; s.gc += c;
    if (f > c) s.pg++; else if (f < c) s.pp++;
    else { s.pe++; if (res.penales) { if (res.ganador === l) s.png++; else s.pnp++; } }
  }
};
const COLS_TABLA = [["pj", "PJ", "Partidos jugados"], ["pg", "PG", "Partidos ganados"], ["pe", "PE", "Empates (se definen a penales)"], ["pp", "PP", "Partidos perdidos"],
  ["png", "PnG", "Penales ganados"], ["pnp", "PnP", "Penales perdidos"], ["gf", "GF", "Goles a favor"], ["gc", "GC", "Goles en contra"]];
const tablaStats = (jug, llave, orden, { yoUid = null, nombre = (j) => j.eq.nombre, dueno = null } = {}) =>
  `<div class="tabla-scroll"><table class="tabla-vidas tabla-stats"><thead><tr><th class="izq">Equipo</th><th>${llave ? "Estado" : "Vidas"}</th>${COLS_TABLA.map(([k, c, t]) => `<th class="st st-${k}" title="${t}">${c}</th>`).join("")}<th title="Diferencia de goles">DG</th></tr></thead><tbody>${[...jug].sort(orden).map((j) =>
    `<tr class="${yoUid && j.uid === yoUid ? "mio" : ""}"><td class="izq"><b>${esc(nombre(j))}</b>${dueno ? `<small class="tl-dueno"> ${nomJ(dueno(j), j.uid)}</small>` : ""}</td><td>${llave ? (j.vidas > 0 ? "Sigue" : "Eliminado") : j.vidas > 0 ? `<span class="corazones">♥</span> ${j.vidas}` : "Eliminado"}</td>${COLS_TABLA.map(([k]) => `<td class="st st-${k}">${j.s?.[k] || 0}</td>`).join("")}<td><b>${j.dif > 0 ? "+" : ""}${j.dif}</b></td></tr>`).join("")}</tbody></table></div>`;

// Ordena a los vivos en parejas (0-1, 2-3, ...) sin repetir el rival de la ronda pasada, partiendo del orden sorteado.
// Si son impares, el último juega contra la CPU, y se evita que sea el mismo de la ronda pasada.
// Busca en orden (siempre igual en todos los dispositivos). Si no hay forma (por ejemplo quedan dos), deja el sorteo.
function emparejar(vivos, ultimo, sinRival) {
  const choca = (a, b) => ultimo.get(a.uid) === b.uid;
  const armar = (resto) => {
    if (!resto.length) return [];
    const [a, ...otros] = resto;
    for (let k = 0; k < otros.length; k++) {
      if (choca(a, otros[k])) continue;
      const sub = armar(otros.filter((_, i) => i !== k));
      if (sub) return [a, otros[k], ...sub];
    }
    return null;
  };
  const libres = vivos.length % 2 ? [...vivos].reverse().filter((j) => j.uid !== sinRival).concat(vivos.filter((j) => j.uid === sinRival)) : [null];
  for (const bye of libres) {
    const sub = armar(vivos.filter((j) => j !== bye));
    if (sub) return bye ? [...sub, bye] : sub;
  }
  return vivos;
}
function calcularTorneo(t, docs, hasta) {
  const llave = t.modo === "llave";
  const enAuto = (uid, r) => autoEnRonda(t, uid, r);
  // El equipo que subió para esa ronda (la ronda 0 es el avance del draft, no cuenta como equipo)
  const subido = (uid, r) => { const d = docs.find((x) => x.uid === uid && x.ronda === r); return d ? JSON.parse(d.eq) : null; };
  const equipoDe = (j, r) => {
    if (!enAuto(j.uid, r)) { j.auto = null; return subido(j.uid, r); }
    if (!j.auto) {
      if (r === 1) j.auto = draftAutomatico(t, j.uid, docs.find((x) => x.uid === j.uid && x.ronda === 0)?.eq);
      else j.auto = subido(j.uid, r - 1) || j.ultimo;   // por si acaso, aunque normalmente ya viene de la ronda anterior
    }
    return j.auto;
  };
  let jug = t.lista.map((uid) => ({ uid, nombre: t.jugadores[uid]?.nombre || "?", vidas: llave ? 1 : VIDAS, dif: 0, eq: null }));
  if (llave) derivar(t.semilla, "llave").shuffle(jug);
  const ll = llave ? nuevaLlave(jug) : null;
  const rondas = [], est = {};
  const ultimo = new Map();
  let sinRival = null;   // quien jugó contra la CPU (o un eliminado) la ronda pasada
  for (let r = 1; r <= Math.min(hasta, 15); r++) {
    for (const j of jug) if (j.vidas > 0) { j.eq = equipoDe(j, r); if (j.eq) j.ultimo = j.eq; }
    let vivos = jug.filter((j) => j.vidas > 0);
    if (vivos.length <= 1) break;
    if (vivos.some((j) => !j.eq)) return { jug, rondas, est, ll, falta: vivos.filter((j) => !j.eq).map((j) => j.uid), r };
    const rng = derivar(t.semilla, "ronda", r);
    if (!llave) { rng.shuffle(vivos); vivos = emparejar(vivos, ultimo, sinRival); }
    const cruces = [], cl = llave ? crucesLlave(ll, vivos) : null;
    if (cl) cl.cruces.forEach((c) => cruces.push([c.a, c.b, c]));
    else for (let i = 0; i + 1 < vivos.length; i += 2) cruces.push([vivos[i], vivos[i + 1]]);
    if (!llave && vivos.length % 2) {
      // Si hay eliminados, el que queda sin rival juega contra el último equipo de uno de ellos. Si no, contra un club de la CPU.
      const rc = derivar(t.semilla, "cpu", r);
      const fuera = jug.filter((j) => j.vidas <= 0 && j.ultimo);
      if (fuera.length) {
        const e = rc.choice(fuera), f = copiaEq(e.ultimo);
        f.nombre += " (eliminado)";
        cruces.push([vivos[vivos.length - 1], { uid: null, cpu: true, fantasma: e.uid, nombre: e.nombre, eq: f, vidas: 1 }]);
      } else {
        const f = equipoClub(sortearClubes(rc, 1)[0], rc, new Set(), 1 + Math.min(2, Math.floor(r / 3)));
        f.nombre += " (CPU)";
        autoAsignar(f, rc.sample(Object.keys(OBJETOS), Math.min(14, r)));
        cruces.push([vivos[vivos.length - 1], { uid: null, cpu: true, nombre: f.nombre, eq: f, vidas: 1 }]);
      }
      sinRival = vivos[vivos.length - 1].uid;
    } else sinRival = null;
    const antes = new Map(jug.map((j) => [j.uid, { vidas: j.vidas, dif: j.dif, s: j.s && { ...j.s } }]));   // la tabla como estaba al empezar la ronda
    const llAntes = ll && fotoLlave(ll);
    const partidos = cruces.map(([a, b, c], i) => {
      ultimo.set(a.uid, b.uid); ultimo.set(b.uid, a.uid);
      const antes = { A: a.vidas, B: b.vidas };
      const res = simular(a.eq, b.eq, derivar(t.semilla, "partido", r, i), c ? c.opts : { eliminatoria: true });
      const [ga, gb] = res.goles;
      const pierde = c ? anotarLlave(ll, c, res) : res.ganador === "A" ? b : a;
      const d = llave ? 1 : dano(Math.abs(ga - gb), r, !!res.penales);
      if (!a.cpu) a.dif += ga - gb;
      if (!b.cpu) b.dif += gb - ga;
      if (pierde && !pierde.cpu) pierde.vidas -= d;
      anotarStats(a, b, res);
      for (const x of [a, b]) if (!x.cpu) sumarEst(est, res, a.eq, b.eq, x.eq);
      return { a, b, A: a.eq, B: b.eq, res, d, pierde, antes };
    });
    // Quien sigue en automático evoluciona y elige su recompensa al azar para la ronda siguiente
    for (const p of partidos) for (const [x, lado] of [[p.a, "A"], [p.b, "B"]])
      if (!x.cpu && x.vidas > 0 && enAuto(x.uid, r + 1)) x.auto = avanzarAutomatico(t, x.uid, r, x.eq, p.res, lado);
    rondas.push({ r, partidos, antes, equipos: new Map(vivos.map((j) => [j.uid, j.eq])), nombre: cl ? cl.nombre : `Ronda ${r}`, ida: !!cl?.ida, llAntes, llDespues: ll && fotoLlave(ll), etapa: ll ? ll.etapas.length - 1 : -1 });
  }
  return { jug, rondas, est, ll, falta: [], fin: jug.filter((j) => j.vidas > 0).length <= 1 || rondas.length >= 15 };
}
// Qué cambió en un equipo de una ronda a otra (evoluciones, cambios desde la banca, fichajes, objetos y entrenamientos)
function cambiosEquipo(e0, e1) {
  if (!e0 || !e1) return [];
  const out = [], suma = (p) => Object.values(p.a || {}).reduce((x, y) => x + y, 0);
  const n = (p) => `<b>${esc(nombreCorto(p))}</b>`;
  const antes = [...e0.casillas.map((c) => c.jug), ...e0.banca], ahora = [...e1.casillas.map((c) => c.jug), ...e1.banca];
  const idsAntes = new Set(antes.map((j) => j?.p.id)), idsTit = new Set(e0.casillas.map((c) => c.jug?.p.id));
  if (e0.formacion !== e1.formacion) out.push(`Cambia a la formación <b>${esc(e1.formacion)}</b>`);
  // Mejora general (recompensa para todo el plantel)
  const pares = [];
  const mismaForm = e0.formacion === e1.formacion && e0.casillas.length === e1.casillas.length;
  if (mismaForm) ahora.forEach((j, i) => pares.push([antes[i], j, i >= e1.casillas.length]));
  else ahora.forEach((j) => pares.push([antes.find((x) => x?.p.id === j?.p.id) || null, j, false]));
  const subidas = pares.filter(([a, b]) => a && b && a.p.id === b.p.id).map(([a, b]) => suma(b.p) - suma(a.p));
  const base = subidas.length === ahora.length && subidas.every((d) => d > 0) ? Math.min(...subidas) : 0;
  if (base) out.push(`Todo el plantel mejora`);
  for (const [a, b, enBanca] of pares) {
    if (!b) continue;
    if (!a) { if (!idsAntes.has(b.p.id)) out.push(`Llega ${n(b.p)}`); continue; }
    if (a.p.id !== b.p.id) {
      const evo = POR_ID.get(a.p.id)?.evo || a.p.evo || [];
      if (evo.includes(b.p.id)) out.push(`${n(a.p)} evolucionó a ${n(b.p)}`);
      else if (!idsAntes.has(b.p.id)) out.push(`Ficha a ${n(b.p)}${enBanca ? " para la banca" : ""} y sale ${n(a.p)}`);
      else if (!enBanca && !idsTit.has(b.p.id)) out.push(`Entra ${n(b.p)} por ${n(a.p)}`);
      continue;
    }
    if ((b.obj || null) !== (a.obj || null)) out.push(b.obj ? `${n(b.p)} lleva ${esc(OBJETOS[b.obj]?.n || b.obj)}` : `${n(b.p)} deja ${esc(OBJETOS[a.obj]?.n || a.obj)}`);
    if (suma(b.p) - suma(a.p) > base) out.push(`${n(b.p)} entrenó`);
  }
  if (e0.capitan !== e1.capitan && e1.capitan != null && e1.casillas[e1.capitan]?.jug) out.push(`Nuevo capitán ${n(e1.casillas[e1.capitan].jug.p)}`);
  return out;
}
const cambiosRondaHTML = (calc, idx, yoUid) => {
  const r0 = calc.rondas[idx - 1], r1 = calc.rondas[idx];
  if (!r0 || !r1) return "";
  const filas = [...r1.equipos].map(([uid, eq]) => ({ uid, eq, c: cambiosEquipo(r0.equipos.get(uid), eq) })).filter((x) => x.c.length);
  if (!filas.length) return "";
  return `<h3 style="margin-top:14px">Cambios desde la ronda anterior</h3><div class="tl-cambios">${filas.map((x) =>
    `<div class="tl-cambio ${x.uid === yoUid ? "mio" : ""}" style="--c:${colorValido(x.eq.color) || "var(--linea)"}"><b>${esc(x.eq.nombre)}</b> <small class="tl-dueno">${nomJ(calc.jug.find((j) => j.uid === x.uid)?.nombre || "", x.uid)}</small><ul>${x.c.map((t) => `<li>${t}</li>`).join("")}</ul></div>`).join("")}</div>`;
};
const ordenTorneo = (x, y) => (y.vidas > 0) - (x.vidas > 0) || (x.vidas > 0 && y.vidas > 0 ? y.vidas - x.vidas : 0) || y.dif - x.dif;
const tablaTorneo = (jug, llave, yoUid) => tablaStats(jug, llave, ordenTorneo, { yoUid, nombre: (j) => j.eq?.nombre || j.ultimo?.nombre || j.nombre, dueno: (j) => j.nombre });

const pantallaBase = (h) => pantalla(h), $base = (s) => $(s), $$base = (s) => $$(s);
// Un torneo apagado (se fue a otra sala o página) corta su propio hilo con este error, sin tocar la pantalla nueva
function torneoOnline(codigo = null, opts = {}) {
  return torneoOnline0(codigo, opts).catch((e) => { if (e?.message !== "torneo-apagado") throw e; });
}
async function torneoOnline0(codigo = null, { clave = "", rapida = false } = {}) {
  detenerTorneo();
  const inst = { apagado: false, limpiar: [] };
  inst.parar = () => { inst.apagado = true; for (const f of inst.limpiar.splice(0)) try { f(); } catch (e) { /* nada */ } };
  torneoVigente = inst;
  const corte = () => { if (inst.apagado) throw new Error("torneo-apagado"); };
  // Mientras siga vigente pinta y busca en la pantalla. Apagado, corta.
  const pantalla = (h) => { corte(); pantallaBase(h); };
  const $ = (s) => { corte(); return $base(s); };
  const $$ = (s) => { corte(); return $$base(s); };
  if (!NUBE.nubeActiva()) return pantalla(`<div class="aviso">El juego online no está disponible ahora.</div>`);
  if (!codigo) return torneoLive();
  // Link de una sala privada con la clave incluida (/live/CODIGO#clave=...)
  const enLink = (location.hash.match(/clave=([^&]+)/) || [])[1];
  if (!clave && enLink) clave = decodeURIComponent(enLink);
  if (!NUBE.sesion() && !(await sesionParaSala("Te invitaron a un Torneo LIVE", false))) return;
  corte();
  // Si abandonó este torneo, no se vuelve a meter solo. Tiene que pedirlo.
  const local0 = JSON.parse(localStorage.getItem(`pfc_torneo_${codigo}`) || "{}");
  if (local0.abandonado) {
    const volver = await new Promise((ok) => {
      pantalla(`<div class="centrado"><h2>Torneo LIVE · sala ${codigo}</h2><div class="aviso">Abandonaste este torneo. Tu equipo sigue jugando en automático.</div>
        <div class="fila"><button class="btn acento" id="tl-volver-a">Volver a entrar</button><button class="btn sec" id="tl-otras">Ver salas</button></div></div>`);
      $("#tl-volver-a").onclick = () => ok(true); $("#tl-otras").onclick = () => ok(false);
    });
    if (!volver) { fijarRuta("live"); return torneoLive(); }
    delete local0.abandonado;
    try { localStorage.setItem(`pfc_torneo_${codigo}`, JSON.stringify(local0)); } catch (e) { /* sin espacio */ }
  }
  let r0 = await NUBE.unirseTorneo(codigo, { clave, foto2: urlEntrenador(CONFIG.entrenador || "red") }).catch(() => "error");
  while (r0 === "clave" || r0 === "clave-mala") {
    const k = await new Promise((ok) => {
      pantalla(`<div class="centrado"><h2>🔒 Sala privada</h2><p class="sub">${r0 === "clave-mala" ? "Esa clave no es. Prueba otra vez." : "Esta sala tiene clave."}</p>
        <div class="fila" style="flex-wrap:nowrap">${campoClave('id="tl-k"')}<button class="btn acento" id="tl-ok">Entrar</button></div>
        <div class="fila"><button class="btn sec" id="tl-volver">Volver</button></div></div>`);
      $("#tl-k").focus();
      const ir2 = () => { const v = $("#tl-k").value.trim(); if (v) ok(v); };
      $("#tl-ok").onclick = ir2; $("#tl-k").onkeydown = (e) => { if (e.key === "Enter") ir2(); };
      $("#tl-volver").onclick = () => ok(null);
    });
    if (k === null) return torneoLive();
    clave = k;
    r0 = await NUBE.unirseTorneo(codigo, { clave, foto2: urlEntrenador(CONFIG.entrenador || "red") }).catch(() => "error");
  }
  corte();
  if (r0 !== "ok") {
    pantalla(`<div class="centrado"><div class="aviso">${r0 === "llena" ? "Esa sala ya tiene 8 jugadores." : r0 === "empezado" ? "Ese torneo ya empezó." : r0 === "no-existe" ? "No existe una sala con ese código." : "No se pudo entrar a la sala."}</div>
      <div class="fila"><button class="btn" id="d-volver">Volver</button></div></div>`);
    $("#d-volver").onclick = torneoLive; return;
  }
  fijarRuta(`live/${codigo}`);
  const yoUid = NUBE.sesion().uid;
  const dev = await NUBE.esDev().catch(() => false);   // el desarrollador puede llenar la sala con bots
  corte();
  let t = null, docs = [], avisar = null, alTorneo = null;
  // desfase: diferencia entre la hora del servidor y la de este dispositivo (sale de mi propio latido)
  let desfase = 0, ultVivo = 0;
  const dejar1 = NUBE.escucharTorneo(codigo, (d) => {
    t = d;
    NUBE.revisarDevs(Object.keys(d?.jugadores || {})).then((n) => n && avisar?.());
    const v = d?.vivo?.[yoUid]?.toMillis?.();
    if (v && v !== ultVivo) { ultVivo = v; desfase = v - Date.now(); }
    alTorneo?.();
    avisar?.();
  });
  let docsOk = false;
  const dejar2 = NUBE.escucharEquiposTorneo(codigo, (l) => { docs = l; docsOk = true; avisar?.(); });
  const cerrar = () => { dejar1(); dejar2(); avisar = null; alTorneo = null; };
  inst.limpiar.push(cerrar);
  // Espera hasta que se cumpla la condición; mientras, vuelve a pintar con cada cambio
  const esperar = (cond, pintar = null) => new Promise((ok) => {
    corte();
    const ver = () => { if (!t || inst.apagado) return; if (cond()) { avisar = null; ok(); } else pintar?.(); };
    avisar = ver; ver();
  }).then((v) => { corte(); return v; });
  const link = `${location.origin}/live/${codigo}${clave ? `#clave=${encodeURIComponent(clave)}` : ""}`;
  // El anfitrión avisa cada 20 s que sigue ahí (en la sala así aparece en la lista de salas abiertas).
  // Si se cae, el jugador que llegó primero toma su lugar. Los demás esperan un poco más por si ese también se fue.
  const latido = setInterval(() => {
    if (!t || t.estado === "cerrada") return;
    if (t.anfitrion.uid === yoUid) return NUBE.latidoTorneo(codigo);
    const fila = Object.values(t.jugadores || {}).filter((j) => j.uid !== t.anfitrion.uid && !j.bot).sort((a, b) => a.orden - b.orden).findIndex((j) => j.uid === yoUid);
    if (fila >= 0 && Date.now() - (t.ts || 0) > NUBE.SIN_ANFITRION + fila * 20000) NUBE.tomarAnfitrion(codigo, t).catch(() => {});
  }, 20000);
  inst.limpiar.push(() => clearInterval(latido));
  // Sala rápida (Jugar con amigos): el link queda copiado (o se abre el menú de compartir en el celular)
  let avisoLink = "";
  if (rapida) { compartirTexto(`🏟️ Juguemos Poké FC. Entra a mi sala.\n${link}`); avisoLink = matchMedia("(pointer:coarse)").matches ? "" : "✅ Link copiado. Pégalo en tu grupo y espera a que entren."; }
  // ----- Sala de espera -----
  await esperar(() => t && t.estado !== "sala", () => {
    const soyAnf = t.anfitrion.uid === yoUid;
    const js = Object.entries(t.jugadores || {}).sort((a, b) => a[1].orden - b[1].orden);
    const n = js.length, llaveOk = n === 4 || n === 8, puede = n >= 3 && (t.modo !== "llave" || llaveOk);
    pantalla(`<div class="centrado tl-sala"><h2>${t.privada ? "🔒 " : ""}${esc(t.nombreSala || "Torneo LIVE")}</h2>
      <div class="tl-sala-cols"><div class="carta tl-jug"><h3>Jugadores (${n}/8)</h3>
        <div class="tl-lista">${js.map(([uid, j]) => `<div class="tl-j">${fotoJugador(j)}<b>${nomJ(j.nombre, uid)}</b>${uid === t.anfitrion.uid ? `<small>Anfitrión</small>` : ""}${uid === yoUid ? `<small class="tu">Tú</small>` : ""}${j.bot ? `<small class="bot">Bot</small>` : ""}${j.bot && soyAnf && dev ? `<button class="tl-quitar" data-quitar="${esc(uid)}" title="Quitar bot">✕</button>` : ""}</div>`).join("")}</div>
        ${soyAnf && dev ? `<div class="fila tl-bots"><button class="btn sec" id="tl-bot" ${n >= 8 ? "disabled" : ""}>🤖 Agregar bot</button>${n < 8 ? `<button class="btn sec" id="tl-llenar">Llenar sala</button>` : ""}</div>` : ""}</div>
      <div class="tl-sala-der"><div class="carta sala-espera"><p class="sub" style="margin:0">${t.privada ? "Sala privada. El link ya lleva la clave." : "Sala pública. Aparece en la lista de salas abiertas."}</p><div class="codigo-sala">${codigo}</div>
        <div class="fila" style="justify-content:center"><button class="btn sec" id="d-copiar">Copiar link</button></div>${avisoLink ? `<p class="sub tl-copiado">${avisoLink}</p>` : ""}</div>
      <div class="carta tl-formato"><label>Formato</label>
        <div class="variantes" style="justify-content:center"><button class="var-btn ${t.modo === "vidas" ? "on" : ""}" data-modo="vidas" ${soyAnf ? "" : "disabled"}>Con vidas</button>
          <button class="var-btn ${t.modo === "llave" ? "on" : ""}" data-modo="llave" ${soyAnf && llaveOk ? "" : "disabled"}>Llave (4 u 8 jugadores)</button></div>
        <p class="sub" style="margin:8px 0 0">${t.modo === "llave" ? "Eliminación directa. Cuartos y semis a ida y vuelta, la final a un partido." : `Todos parten con ${VIDAS} vidas. Perder quita vidas según la diferencia. Si quedan impares, uno juega contra la CPU.`}</p></div></div></div>
      ${soyAnf ? `<div class="fila tl-botones"><button class="btn acento" id="tl-empezar" ${puede ? "" : "disabled"}>Empezar el torneo</button>${n === 2 ? `<button class="btn acento" id="tl-duelo">Son dos. Jugar un duelo</button>` : ""}<button class="btn sec" id="tl-salir">Salir</button></div>
        <p class="sub">${n < 3 ? "Faltan jugadores. Se necesitan al menos 3." : t.modo === "llave" && !llaveOk ? "La llave necesita 4 u 8 jugadores." : "Cuando estén todos, empieza. Cada elección del draft tiene 30 segundos."}</p>`
        : `<p class="sub">Esperando a que ${esc(t.anfitrion.nombre)} empiece el torneo…</p><div class="fila tl-botones"><button class="btn sec" id="tl-salir">Salir</button></div>`}</div>`);
    $("#d-copiar").onclick = () => { navigator.clipboard?.writeText(link); $("#d-copiar").textContent = "¡Copiado!"; };
    // Con dos personas no alcanza para un torneo: se pasan los dos a un duelo
    if ($("#tl-duelo")) $("#tl-duelo").onclick = async () => {
      $("#tl-duelo").disabled = true;
      try { const sala = await NUBE.crearSala("normal"); await NUBE.marcarTorneo(codigo, { duelo: sala, estado: "cerrada" }); }
      catch (e) { $("#tl-duelo").disabled = false; }
    };
    $("#tl-salir").onclick = () => { clearInterval(latido); (soyAnf ? NUBE.salirAnfitrion(codigo, t) : NUBE.salirTorneo(codigo)).catch(() => {}); cerrar(); torneoLive(); };
    if (soyAnf && dev) {
      // Cada bot recibe un Pokémon de nombre y un entrenador al azar. Juega solo con la semilla del torneo.
      const usados = new Set(js.map(([, j]) => j.nombre));
      const nuevoBot = () => {
        let p = null;
        for (let k = 0; k < 20 && (!p || usados.has(`Bot ${p.n}`)); k++) p = POOL[Math.floor(Math.random() * POOL.length)];
        usados.add(`Bot ${p.n}`);
        return { uid: `bot-${Math.random().toString(36).slice(2, 10)}`, nombre: `Bot ${p.n}`.slice(0, 20), foto: "",
          dt: urlEntrenador(AVATARES[Math.floor(Math.random() * AVATARES.length)]) };
      };
      $("#tl-bot").onclick = () => { $("#tl-bot").disabled = true; NUBE.agregarBotTorneo(codigo, nuevoBot()).catch(() => {}); };
      if ($("#tl-llenar")) $("#tl-llenar").onclick = () => { $("#tl-llenar").disabled = true; for (let k = n; k < 8; k++) NUBE.agregarBotTorneo(codigo, nuevoBot()).catch(() => {}); };
      $$("[data-quitar]").forEach((b) => (b.onclick = () => { b.disabled = true; NUBE.quitarBotTorneo(codigo, b.dataset.quitar).catch(() => {}); }));
    }
    if (soyAnf) {
      $$("[data-modo]").forEach((b) => (b.onclick = () => NUBE.marcarTorneo(codigo, { modo: b.dataset.modo })));
      if (t.modo === "llave" && !llaveOk) NUBE.marcarTorneo(codigo, { modo: "vidas" });   // la llave solo con 4 u 8
      $("#tl-empezar").onclick = () => {
        if (n < 3 || (t.modo === "llave" && !llaveOk)) return;
        $("#tl-empezar").disabled = true; NUBE.empezarTorneo(codigo, js.map(([u]) => u));
      };
    }
  });
  // El anfitrión cerró la sala antes de empezar
  if (t.estado === "cerrada" || !t.lista) {
    clearInterval(latido); cerrar();
    if (t.duelo) { modoActual = "online"; return duelo(t.duelo); }
    pantalla(`<div class="centrado"><div class="aviso">${esc(t.anfitrion.nombre)} cerró la sala.</div><div class="fila"><button class="btn" id="d-volver">Ver salas abiertas</button></div></div>`);
    $("#d-volver").onclick = torneoLive; return;
  }
  if (!t.lista.includes(yoUid)) {
    cerrar();
    pantalla(`<div class="centrado"><div class="aviso">Este torneo ya empezó sin ti.</div><div class="fila"><button class="btn" id="d-volver">Volver al inicio</button></div></div>`);
    $("#d-volver").onclick = inicio; return;
  }
  const llave = t.modo === "llave", soyAnf = () => t.anfitrion.uid === yoUid;   // puede cambiar si el anfitrión se cae
  const trofeoT = trofeoDe(t.semilla);
  const infoLl = (j) => ({ nombre: j.eq?.nombre || j.ultimo?.nombre || j.nombre, dueno: j.nombre, color: colorValido((j.eq || j.ultimo)?.color), mio: j.uid === yoUid });
  const verLlave = (l, anim = -1) => llaveVivoHTML(l, infoLl, { trofeo: trofeoT, anim });
  // Presencia. Cada uno late cada 20 s con la hora del servidor. Si alguien lleva más de 100 s sin latir,
  // el primero de la lista que sigue presente lo pasa a automático (desde la ronda que le falta).
  const ms = (x) => x?.toMillis?.() || 0;
  const revisarAusentes = () => {
    const ahora = ms(t?.vivo?.[yoUid]);
    if (!ahora) return;
    const presente = (u) => { const ref = ms(t.vivo?.[u]) || ms(t.empezo); return !ref || ahora - ref < 100000; };
    const atentos = t.lista.filter((u) => !autoAhora(t, u) && presente(u));
    if (atentos[0] !== yoUid) return;
    const calc = calcularTorneo(t, docs, 15);
    if (calc.fin) return;
    for (const j of calc.jug) if (j.uid !== yoUid && j.vidas > 0 && !autoAhora(t, j.uid) && !presente(j.uid)) {
      const r = Math.max(calc.rondas.length + 1, ...docs.filter((d) => d.uid === j.uid && d.ronda >= 1).map((d) => d.ronda + 1));
      NUBE.cambiarAuto(codigo, j.uid, (d) => (autoAhora(d, j.uid) ? null : [...tramosAuto(d, j.uid), r])).catch(() => {});
    }
  };
  NUBE.vivoTorneo(codigo);
  const vigia = setInterval(() => { NUBE.vivoTorneo(codigo); revisarAusentes(); }, 20000);
  inst.limpiar.push(() => clearInterval(vigia));
  const local = JSON.parse(localStorage.getItem(`pfc_torneo_${codigo}`) || "{}");   // objetos ganados y Pokémon ya usados
  const inv = local.inv || [], usados = new Set(local.usados || []);
  const guardarLocal = () => { try { localStorage.setItem(`pfc_torneo_${codigo}`, JSON.stringify({ ...local, inv, usados: [...usados] })); } catch (e) { /* sin espacio */ } };
  const miDoc = (r) => docs.find((d) => d.uid === yoUid && d.ronda === r);
  // ----- Draft (todos a la vez) -----
  // Si me habían pasado a automático y vuelvo, retomo el control desde la próxima ronda que nadie ha subido todavía
  // También sirve si me pasaron a automático por no elegir a tiempo
  const retomar = async () => {
    if (!autoAhora(t, yoUid)) return;
    const calc0 = calcularTorneo(t, docs, 15), yo0 = calc0.jug.find((j) => j.uid === yoUid);
    if (calc0.fin || !(yo0?.vidas > 0)) return;
    const v = Math.max(calc0.rondas.length + 1, ...docs.filter((d) => d.ronda >= 1).map((d) => d.ronda + 1));
    await NUBE.cambiarAuto(codigo, yoUid, (d) => (autoAhora(d, yoUid) ? [...tramosAuto(d, yoUid), v] : null)).catch(() => {});
  };
  await esperar(() => docsOk);
  await retomar();
  if (!miDoc(1) && !autoEnRonda(t, yoUid, 1)) {
    // Las ofertas salen de la semilla del torneo y el avance se guarda: recargar (o cambiar de idioma) no da otro draft
    let eq = local.draft;
    if (!eq) {
      const { nombre, formacion } = await armarEquipo(`Torneo LIVE · sala ${codigo}`);
      corte();
      eq = miEntrenador(nuevoEquipo(nombre, formacion)); eq.canteranos = true;
    }
    const rngDe = (e) => derivar(t.semilla, "oferta", yoUid, e.nOferta, e.banca.length, libres(e).map((i) => e.casillas[i].rol).join());
    corte();
    await draftCompletoUI(eq, usados, rngDe, `<p class="sub tl-draft-cab">Torneo LIVE · sala ${codigo} <button class="btn-link" data-abandonar>Abandonar</button></p>`, () => { local.draft = eq; guardarLocal(); NUBE.subirEquipoTorneo(codigo, 0, JSON.stringify(eq)).catch(() => {}); }, 30);
    corte();
    delete local.draft; guardarLocal();
    await NUBE.subirEquipoTorneo(codigo, 1, JSON.stringify(eq));
  }
  // Paneles de la espera: uno por entrenador, con su avance y el tiempo que le queda
  const totalPicks = (eq) => (eq?.casillas?.length || 11) + TAM_BANCA;
  const picksDe = (eq) => (eq ? eq.casillas.filter((c) => c.jug).length + eq.banca.length : 0);
  const vistoPick = new Map();
  const panelesEspera = (calc) => t.lista.map((u) => {
    const j = t.jugadores[u] || { nombre: "?" }, jc = calc.jug.find((x) => x.uid === u);
    const listo = docs.some((d) => d.uid === u && d.ronda === visto + 1);
    let estado = "", barra = 0, reloj = "";
    if (jc && jc.vidas <= 0) estado = `<span class="tl-p-est fuera">Eliminado</span>`;
    else if (j.bot) { estado = `<span class="tl-p-est auto">🤖 Bot</span>`; barra = 100; }
    else if (autoAhora(t, u)) { estado = `<span class="tl-p-est auto">Automático</span>`; barra = 100; }
    else if (listo) { estado = `<span class="tl-p-est ok">Listo ✓</span>`; barra = 100; }
    else if (!visto) {
      const prog = docs.find((d) => d.uid === u && d.ronda === 0), eq = prog ? JSON.parse(prog.eq) : null, n = picksDe(eq), tot = totalPicks(eq);
      barra = Math.round((n / tot) * 100);
      estado = eq ? `<span class="tl-p-est">${n} de ${tot}</span>` : `<span class="tl-p-est">Armando su equipo</span>`;
      // La hora del último pick viene de la nube. Si no viene (otro con una versión antigua del sitio), se usa cuándo se vio cambiar aquí.
      const v = vistoPick.get(u);
      if (!v || v.n !== n) vistoPick.set(u, { n, t: Date.now() + desfase });
      const desde = prog?.ts?.toMillis ? prog.ts.toMillis() : vistoPick.get(u).t;
      if (eq) reloj = `<span class="tl-p-reloj" data-hasta="${desde + 30000}"></span>`;
    } else estado = `<span class="tl-p-est">Eligiendo recompensa</span>`;
    return `<div class="tl-panel ${u === yoUid ? "yo" : ""} ${listo ? "listo" : ""}">${fotoJugador(j)}<b>${nomJ(j.nombre, u)}</b>${estado}
      <div class="tl-p-barra"><i style="width:${barra}%"></i></div>${reloj}</div>`;
  }).join("");
  let tictac = null;
  const relojesEspera = () => {
    clearInterval(tictac);
    const pintar = () => $$("[data-hasta]").forEach((el) => {
      const s = Math.min(30, Math.max(0, Math.ceil((+el.dataset.hasta - (Date.now() + desfase)) / 1000)));
      el.textContent = `⏱ ${s}`; el.classList.toggle("urge", s <= 5);
    });
    pintar(); tictac = setInterval(pintar, 1000);
  };
  inst.limpiar.push(() => clearInterval(tictac));
  // Tiempo para decidir. Al acabarse se elige solo lo primero que haya en pantalla (como el reloj del draft).
  // Cada plazo es de una sola etapa y se apaga con ella (o con el torneo), así nunca queda un reloj en 0 eligiendo por uno.
  const plazo = (seg) => {
    const chip = document.createElement("div");
    chip.className = "crono crono-fijo"; document.body.appendChild(chip);
    let s = seg, tic = null;
    const fin = () => { clearInterval(tic); chip.parentNode?.removeChild(chip); const k = inst.limpiar.indexOf(fin); if (k >= 0) inst.limpiar.splice(k, 1); };
    tic = setInterval(() => {
      if (inst.apagado) return fin();
      s--; chip.textContent = `⏱ ${Math.max(0, s)}`; chip.classList.toggle("urge", s <= 10);
      if (s <= 0) for (const sel of [".recompensa[data-i]", ".evo-rama", "#ok", "#seguir", ".lista-j button[data-i]", "#cancelar"]) {
        const b = document.querySelector(`#app ${sel}`);
        if (b) { b.click(); break; }
      }
    }, 1000);
    chip.textContent = `⏱ ${s}`;
    inst.limpiar.push(fin);
    return fin;
  };
  // Al terminar el draft se presentan los equipos uno por uno, con los Pokémon entrando a la cancha
  const presentarEquipos = (ronda) => new Promise((ok) => {
    const lista = t.lista.filter((u) => ronda.equipos.has(u));
    if (!lista.length) return ok();
    let i = Math.max(0, lista.indexOf(yoUid)), auto = null;
    const fin = plazo(45);
    const salir = () => { clearTimeout(auto); fin(); ok(); };
    const ver = (k) => {
      if (inst.apagado) return clearTimeout(auto);
      i = (k + lista.length) % lista.length;
      const u = lista[i], eq = ronda.equipos.get(u), j = t.jugadores[u] || { nombre: "?" };
      pantalla(`<div class="centrado tl-presenta"><h2>Los equipos</h2>
        <div class="tl-squad" style="--c:${colorValido(eq.color) || "var(--a)"}">
          <div class="tl-squad-cab">${fotoJugador(j)}<div><b>${esc(eq.nombre)}</b><small>${esc(j.nombre)} · ${esc(eq.formacion)} · rating ${valoracion(eq).TOTAL}</small></div></div>
          <div class="tl-squad-cuerpo revela">${canchaHTML(eq)}${bancaHTML(eq)}</div></div>
        <div class="tl-puntos">${lista.map((x, k) => `<button class="${k === i ? "on" : ""}" data-k="${k}" aria-label="${esc(t.jugadores[x]?.nombre || "")}"></button>`).join("")}</div>
        <div class="fila" style="margin-top:10px">${lista.length > 1 ? `<button class="btn sec" id="ant">‹</button><button class="btn sec" id="sig">›</button>` : ""}<button class="btn acento" id="ok">A jugar</button></div></div>`);
      $$(".revela .slot").forEach((el, k) => el.style.setProperty("--d", `${0.15 + k * 0.09}s`));
      $$(".revela .banca .s").forEach((el, k) => el.style.setProperty("--d", `${1.2 + k * 0.12}s`));
      $$("[data-k]").forEach((b) => (b.onclick = () => ver(+b.dataset.k)));
      if ($("#ant")) { $("#ant").onclick = () => ver(i - 1); $("#sig").onclick = () => ver(i + 1); }
      $("#ok").onclick = salir;
      clearTimeout(auto);
      if (lista.length > 1) auto = setTimeout(() => ver(i + 1), 6000);
    };
    ver(i);
  });
  // Quien queda eliminado sigue mirando el torneo, pero puede irse cuando quiera
  const eliminado = (calc) => (calc?.jug.find((j) => j.uid === yoUid)?.vidas ?? 1) <= 0;
  // Quien sigue vivo puede abandonar. Su equipo sigue en automático para que nadie lo espere, y no vuelve a entrar solo.
  const botonSalir = (calc) => (eliminado(calc) ? `<button class="btn sec" data-salir-t>Salir del torneo</button>` : `<button class="btn sec" data-abandonar>Abandonar torneo</button>`);
  const abandonar = async () => {
    const calc0 = calcularTorneo(t, docs, 15), vivo = (calc0.jug.find((j) => j.uid === yoUid)?.vidas ?? 0) > 0 && !calc0.fin;
    if (vivo) {
      if (!(await confirmar("¿Abandonar el torneo? Tu equipo sigue jugando solo, en automático.", { si: "Abandonar", no: "Seguir jugando" }))) return;
      const r = Math.max(calc0.rondas.length + 1, ...docs.filter((d) => d.uid === yoUid && d.ronda >= 1).map((d) => d.ronda + 1));
      await NUBE.cambiarAuto(codigo, yoUid, (d) => (autoAhora(d, yoUid) ? null : [...tramosAuto(d, yoUid), r])).catch(() => {});
      local.abandonado = true; guardarLocal();
    }
    if (inst.apagado) return;
    detenerTorneo(); fijarRuta("live"); torneoLive();
  };
  const alClic = (e) => {
    if (inst.apagado) return;
    if (e.target.closest("#app [data-abandonar]")) abandonar();
    else if (e.target.closest("#app [data-salir-t]")) { detenerTorneo(); inicio(); }
  };
  document.addEventListener("click", alClic);
  inst.limpiar.push(() => document.removeEventListener("click", alClic));
  const col = COL.cargar();
  let visto = 0;
  // ----- Rondas -----
  for (;;) {
    let calc = null;
    await retomar();
    // Espera a que todos los que siguen tengan su equipo para la ronda siguiente
    await esperar(() => {
      calc = calcularTorneo(t, docs, visto + 1);
      return calc.fin || calc.rondas.length > visto;
    }, () => {
      pantalla(`<div class="centrado tl-espera"><h2>${visto ? `Ronda ${visto + 1}` : "Draft"} · esperando</h2>
        <p class="sub">${miDoc(visto + 1) ? "Tu equipo está listo." : "Esperando…"} ${visto ? "Cada uno elige su recompensa." : "Cada elección tiene 30 segundos."} Si alguien se va, sigue en automático.</p>
        <div class="tl-paneles">${panelesEspera(calc)}</div>
        ${calc.jug.some((j) => j.eq) && visto ? (llave ? verLlave(calc.ll) : `<div class="carta" style="margin-top:14px">${tablaTorneo(calc.jug, llave, yoUid)}</div>`) : ""}
        <div class="fila" style="margin-top:14px">${botonSalir(calc)}</div></div>`);
      relojesEspera();
    });
    clearInterval(tictac);
    if (calc.rondas.length <= visto) break;   // terminó
    const ronda = calc.rondas[visto];
    if (!visto) await presentarEquipos(ronda);
    corte();
    if (!visto && llave) await sorteoLlave(calc.ll, infoLl, { trofeo: trofeoT, plazo: () => plazo(40) });
    corte();
    visto++;
    const mio = ronda.partidos.find((p) => p.a.uid === yoUid || p.b.uid === yoUid);
    // Antes del partido: la ronda completa. Quien no juega elige qué partido mirar.
    let mirar = null;
    await new Promise((ok) => {
      pantalla(`<div class="centrado"><h2>${ronda.nombre}</h2>${llave ? verLlave(ronda.llAntes) : `<div class="carta">${tablaTorneo(calc.jug.map((j) => ({ ...j, ...ronda.antes.get(j.uid) })), llave, yoUid)}</div>`}
        <h3 style="margin-top:14px">Partidos</h3>
        ${mio ? "" : `<p class="sub" style="margin:0 0 8px">Eres espectador. Toca un partido para mirarlo en vivo.</p>`}
        <div class="lista-j" style="width:100%">${ronda.partidos.map((p, i) => `<${mio ? "div" : `button data-mirar="${i}"`} class="it ${p === mio || p.b.fantasma === yoUid ? "mio" : ""} ${mio ? "" : "tl-mirar"}" style="grid-template-columns:1fr auto 1fr"><b>${esc(p.A.nombre)}<small class="tl-dueno"> ${nomJ(p.a.nombre, p.a.uid)}</small></b><span>${mio ? "vs" : "👁 Mirar"}</span><b style="text-align:right">${esc(p.B.nombre)}<small class="tl-dueno"> ${nomJ(p.b.nombre, p.b.uid)}</small></b></${mio ? "div" : "button"}>`).join("")}</div>
        ${cambiosRondaHTML(calc, visto - 1, yoUid)}
        <div class="fila" style="margin-top:14px"><button class="btn acento" id="${mio ? "ok" : "solo-res"}">${mio ? "Estoy listo" : "Solo resultados"}</button>${botonSalir(calc)}</div></div>`);
      const fin = mio ? plazo(30) : () => {};
      $(mio ? "#ok" : "#solo-res").onclick = () => { fin(); ok(); };
      $$("[data-mirar]").forEach((b) => (b.onclick = () => {
        mirar = ronda.partidos[+b.dataset.mirar];
        // Se anota como hincha de ese partido (sale en la grada de los que lo están viendo)
        NUBE.marcarTorneo(codigo, { [`listos.m${ronda.r}.${yoUid}`]: +b.dataset.mirar }).catch(() => {});
        ok();
      }));
    });
    // Los partidos de la ronda parten a la vez, cuando todos los que juegan dicen listo
    const rk = `r${ronda.r}`;
    const jugando = ronda.partidos.flatMap((p) => [p.a, p.b]).filter((x) => !x.cpu && !autoEnRonda(t, x.uid, ronda.r)).map((x) => x.uid);
    // Si alguien no dice listo (se le cortó o quedó en otra pantalla), a los 40 segundos parten igual
    let topeListo = false;
    const relojListo = setTimeout(() => { topeListo = true; avisar?.(); }, 40000);
    inst.limpiar.push(() => clearTimeout(relojListo));
    const todosListos = () => topeListo || jugando.every((u) => t.listos?.[rk]?.[u] || autoAhora(t, u));
    if (mio) {
      await NUBE.marcarTorneo(codigo, { [`listos.${rk}.${yoUid}`]: true }).catch(() => {});
      await esperar(todosListos, () => {
        const faltan = jugando.filter((u) => !t.listos?.[rk]?.[u] && !autoAhora(t, u));
        pantalla(`<div class="centrado"><h2>${ronda.nombre}</h2><div class="carta sala-espera"><p>¡Listo!</p>
          <p class="sub">Los partidos parten todos juntos. Falta${faltan.length > 1 ? "n" : ""} ${faltan.map((u) => `<b>${esc(t.jugadores[u]?.nombre || "?")}</b>`).join(", ")}.</p>
          <p class="sub" style="font-size:13px">Quien no diga listo en 30 segundos entra igual.</p></div>
          <div class="fila" style="margin-top:14px">${botonSalir(calc)}</div></div>`);
      });
    }
    // Los que miran un partido salen en la grada como hinchas neutrales, con su entrenador
    const grada = (p) => ({ escuchar: (cb) => {
      const iP = ronda.partidos.indexOf(p);
      alTorneo = () => {
        const m = t?.listos?.[`m${ronda.r}`] || {};
        cb(Object.keys(m).filter((u) => m[u] === iP && t.jugadores[u]).sort().map((u) => ({ uid: u, ...t.jugadores[u] })));
      };
      alTorneo();
    } });
    if (!mio && mirar) {
      await esperar(todosListos, () => {
        pantalla(`<div class="centrado"><h2>${ronda.nombre}</h2><div class="carta sala-espera"><p>Mirando ${esc(mirar.A.nombre)} vs ${esc(mirar.B.nombre)}</p>
          <p class="sub">Los partidos parten cuando todos digan listo.</p></div></div>`);
      });
      corte();
      const velAntes = CONFIG.velocidad;
      await verPartido(mirar.res, mirar.A, mirar.B, { titulo: `${ronda.nombre} · espectador`, lado: mirar.res.ganador, grada: grada(mirar),
        etiquetas: llave ? null : { A: mirar.a.cpu ? "" : `♥ ${mirar.antes.A}`, B: mirar.b.cpu ? "" : `♥ ${mirar.antes.B}` } });
      alTorneo = null; CONFIG.velocidad = velAntes;
      corte();
    }
    // Cada uno avisa cuando su partido terminó. Los resultados de la ronda no se ven hasta que terminan todos los que juegan.
    const fk = `f${ronda.r}`;
    const avisarFin = () => NUBE.marcarTorneo(codigo, { [`listos.${fk}.${yoUid}`]: true }).catch(() => {});
    let evos = [];
    if (mio) {
      const lado = mio.a.uid === yoUid ? "A" : "B", yo = lado === "A" ? mio.a : mio.b;
      registrarPartido(col, mio.res, lado); COL.registrarEquipo(col, yo.eq); COL.guardar(col);
      const vid = (x, l) => (x.cpu || llave ? "" : `♥ ${mio.antes[l]}`);
      const perdio = mio.pierde === yo;
      const extra = `<div class="aviso">${llave && !mio.pierde ? "Partido de ida. Todo se define en la vuelta." : perdio ? (llave ? `${mio.res.global ? `Global ${mio.res.global[0]}-${mio.res.global[1]}. ` : ""}Quedas eliminado.` : `Pierdes ${mio.d} vida${mio.d > 1 ? "s" : ""}.`) : llave ? `${mio.res.global ? `Global ${mio.res.global[0]}-${mio.res.global[1]}. ` : ""}¡Pasas de ronda!` : "¡Ganaste!"}</div>`;
      // Velocidad por votación: cambia cuando todos los que están jugando eligen la misma
      let alVoto = null;
      const dejarV = NUBE.escucharTorneo(codigo, (x) => {
        const v = x?.votos?.[rk] || {}, otros = jugando.filter((u) => u !== yoUid && !autoAhora(x, u));
        const vals = otros.map((u) => v[u]);
        const todos = vals.length && vals.every((y) => y && y === vals[0]) ? vals[0] : null;
        const conMio = otros.filter((u) => v[u] && v[u] === v[yoUid]).length;
        alVoto?.(v[yoUid], todos ?? (otros.length ? null : v[yoUid]),
          v[yoUid] && !(todos && todos === v[yoUid]) ? `Votaron igual que tú ${conMio} de ${otros.length}. Cambia cuando todos elijan lo mismo.` : null);
      });
      inst.limpiar.push(dejarV);
      const velAntes = CONFIG.velocidad; CONFIG.velocidad = 1;
      const sync = { votar: (v) => NUBE.marcarTorneo(codigo, { [`votos.${rk}.${yoUid}`]: v }), escuchar: (cb) => { alVoto = cb; },
        info: "Todos juegan a la vez. La velocidad cambia cuando todos eligen la misma." };
      await verPartido(mio.res, mio.A, mio.B, { titulo: `${ronda.nombre} · Torneo LIVE`, lado, sync, extraFinal: extra, etiquetas: { A: vid(mio.a, "A"), B: vid(mio.b, "B") },
        alTerminar: avisarFin, grada: grada(mio) });
      alTorneo = null; dejarV(); CONFIG.velocidad = velAntes;
      corte();
      evos = revisarEvoluciones(POR_ID, yo.eq, mio.res, derivar(t.semilla, "evo", ronda.r, yoUid), true);
    }
    if (mio) avisarFin();   // por si salió del partido antes del final
    {
      // Si alguien quedó pegado (pestaña en segundo plano o se fue), al minuto y medio se muestran igual.
      // También se pueden ver altiro con el botón (solo cambia tu pantalla).
      let tope = false;
      const reloj = setTimeout(() => { tope = true; avisar?.(); }, 90000);
      inst.limpiar.push(() => clearTimeout(reloj));
      await esperar(() => tope || jugando.every((u) => t.listos?.[fk]?.[u] || autoAhora(t, u)), () => {
        const faltan = jugando.filter((u) => !t.listos?.[fk]?.[u] && !autoAhora(t, u));
        pantalla(`<div class="centrado"><h2>${ronda.nombre}</h2><div class="carta sala-espera"><p>Esperando que terminen los partidos</p>
          <p class="sub">Los resultados se ven cuando todos terminen de jugar.</p>
          <p class="sub tl-faltan">Siguen jugando<br>${faltan.map((u) => `<b>${esc(t.jugadores[u]?.nombre || "?")}</b>`).join(" · ")}</p></div>
          <div class="fila" style="margin-top:14px"><button class="btn acento" id="tl-ver-ya">Ver resultados ya</button>${botonSalir(calc)}</div></div>`);
        $("#tl-ver-ya").onclick = () => { tope = true; avisar?.(); };
      });
      clearTimeout(reloj);
    }
    const yoJ = calc.jug.find((j) => j.uid === yoUid);
    const sigue = yoJ.vidas > 0 && calc.jug.filter((j) => j.vidas > 0).length > 1 && visto < 15 && !autoEnRonda(t, yoUid, visto + 1);
    // 30 segundos para mirar los resultados, y después otro plazo propio para elegir la recompensa
    const finRes = sigue && !miDoc(visto + 1) ? plazo(30) : () => {};
    // Resultados de todos
    await new Promise((ok) => {
      pantalla(`<div class="centrado ${llave ? "lv-pant" : ""}"><h2>${ronda.nombre} · resultados</h2>
        <div class="lista-j" style="width:100%">${ronda.partidos.map((p) => `<div class="it ${p === mio ? "mio" : ""}" style="grid-template-columns:1fr auto 1fr"><b>${esc(p.A.nombre)}</b><span class="tl-res">${marcadorRes(p.res)}</span><b style="text-align:right">${esc(p.B.nombre)}</b></div>`).join("")}</div>
        ${llave ? verLlave(ronda.llDespues, ronda.ida ? -1 : ronda.etapa) : `<div class="carta" style="margin-top:14px">${tablaTorneo(calc.jug, llave, yoUid)}</div>`}
        <div class="fila" style="margin-top:14px"><button class="btn acento" id="ok">Seguir</button>${eliminado(calc) ? botonSalir(calc) : ""}</div></div>`);
      $("#ok").onclick = ok;
    });
    finRes();
    if (sigue && !miDoc(visto + 1)) {
      const finPlazo = plazo(45);
      const eq = yoJ.eq;
      if (evos.length) await elegirEvoluciones(evos, eq);
      corte();
      const rr = derivar(t.semilla, "recompensa", visto, yoUid);
      const ops = opcionesRecompensa(rr, inv);
      const elegida = local.rec?.[visto];
      const el = elegida != null ? ops[elegida] : await new Promise((ok) => {
        pantalla(`<div class="pant-rec"><h2>Tu recompensa</h2><p class="sub">${llave ? (ronda.ida ? "Se viene la vuelta." : "Pasaste de ronda.") : `Te quedan ${yoJ.vidas} vidas.`} Elige una antes de la próxima ronda.</p>
          <div class="recompensas">${ops.map((o, i) => tarjetaRec(o, i)).join("")}</div></div>`);
        $$("[data-i]").forEach((b) => (b.onclick = () => { local.rec = { ...(local.rec || {}), [visto]: +b.dataset.i }; guardarLocal(); ok(ops[+b.dataset.i]); }));
      });
      corte();
      await aplicarRecompensa(el, eq, inv, usados, rr);
      corte();
      await pantallaCambios(eq);
      corte();
      guardarLocal();
      finPlazo();
      await NUBE.subirEquipoTorneo(codigo, visto + 1, JSON.stringify(eq));
    }
  }
  // ----- Final -----
  const calc = calcularTorneo(t, docs, 15);
  cerrar(); clearInterval(vigia); clearInterval(tictac);
  const campeon = [...calc.jug].sort(ordenTorneo)[0];
  const gane = campeon.uid === yoUid;
  if (gane) { col.copas = (col.copas || 0) + 1; COL.dar(col, "rey_live", []); COL.guardar(col); }
  const trofeo = trofeoT;
  const eqC = campeon.eq || campeon.ultimo;
  // Gran bloque horizontal: el trofeo arriba, y al lado el once campeón, la tabla y las estadísticas
  pantalla(`<div class="tl-final">
    <div class="aviso campeon tl-campeon">${trofeoSVG(trofeo, { alto: 120 })}<div><small>${TROFEOS[trofeo].n} · Torneo LIVE</small>
      <span class="tl-c-nom">${gane ? "¡Eres el campeón!" : `¡${esc(eqC?.nombre || campeon.nombre)} es campeón!`}</span><span class="sub">${esc(campeon.nombre)}${eqC?.formacion ? ` · ${esc(eqC.formacion)}` : ""}</span></div></div>
    <div class="tl-fila ${llave ? "lv-fin" : ""}">
      <div class="tl-col-cancha">${eqC ? canchaHTML(eqC) : ""}</div>
      <div class="carta tl-col-tabla"><h3>${llave ? "La llave" : "Tabla final"}</h3>${llave ? verLlave(calc.ll) : tablaTorneo(calc.jug, llave, yoUid)}
        <div class="fila" style="margin-top:14px;justify-content:center"><button class="btn acento" id="tl-rev" ${soyAnf() ? "" : "hidden"}>Otro torneo con los mismos</button><button class="btn ${soyAnf() ? "sec" : "acento"}" id="ok">Volver al inicio</button></div>
        <p class="sub" id="tl-rev-msg" style="text-align:center">${soyAnf() ? "" : `Si ${esc(t.anfitrion.nombre)} arma otro, aparece aquí para entrar.`}</p></div>
    </div>
    ${estadisticasHTML(calc.est)}</div>`);
  // Revancha. El anfitrión arma otra sala igual y deja el código en esta. Los demás lo ven y entran con un toque.
  let dejarRev = null;
  $("#ok").onclick = () => { dejarRev?.(); inicio(); };
  $("#tl-rev").onclick = async () => {
    $("#tl-rev").disabled = true;
    try {
      const nuevo = await NUBE.crearTorneo(t.modo, { nombre: t.nombreSala || "", clave, foto2: urlEntrenador(CONFIG.entrenador || "red") });
      await NUBE.marcarTorneo(codigo, { siguiente: nuevo });
      dejarRev?.(); torneoOnline(nuevo, { clave });
    } catch (e) { $("#tl-rev").disabled = false; $("#tl-rev-msg").textContent = "No se pudo crear la sala. Prueba de nuevo."; }
  };
  if (!soyAnf()) dejarRev = NUBE.escucharTorneo(codigo, (d) => {
    const b = document.getElementById("tl-rev");
    if (!b) { dejarRev?.(); dejarRev = null; return; }
    if (!d?.siguiente) return;
    b.hidden = false; b.textContent = "Entrar a la revancha"; b.classList.add("latido");
    $("#tl-rev-msg").innerHTML = `🔥 <b>${esc(d.anfitrion.nombre)}</b> armó otro torneo.`;
    b.onclick = () => { dejarRev?.(); dejarRev = null; torneoOnline(d.siguiente, { clave }); };
  });
  clearInterval(latido);
  if (t.anfitrion.uid === yoUid) NUBE.terminarTorneo(codigo);
  try { localStorage.removeItem(`pfc_torneo_${codigo}`); } catch (e) { /* nada */ }
}

// ---------- Colección ----------
function coleccion() {
  const c = COL.cargar();
  const finales = POOL.length;
  const shinies = new Set(c.shinies.map((s) => s.id));
  const motes = Object.entries(c.motes || {}).filter(([id, t]) => t && POR_ID.get(+id)).sort((a, b) => a[1].localeCompare(b[1]));
  pantalla(`<h2>Mi colección</h2><p class="sub">Se guarda en este navegador. No da ventaja en la cancha.</p>
    <div class="grid modos"><div class="carta"><b>Pokédex</b><h1>${c.pokedex.length}<small style="font-size:18px">/${finales}</small></h1></div>
    <div class="carta"><b>Partidos</b><h1>${c.partidos}</h1><span class="nota">${c.victorias} victorias · ${c.goles} goles</span></div>
    <div class="carta"><b>Copas</b><h1>${c.copas}</h1><span class="nota">Mejor ronda alcanzada ${c.mejorCopa}</span></div></div>
    <div class="fila" style="margin-top:14px"><button class="btn acento" id="ver-dex">📕 Ver Pokédex</button></div>
    <h3 style="margin-top:18px">Shinies (${c.shinies.length})</h3>
    <div class="banca">${c.shinies.length ? c.shinies.map((s) => `<button class="s mote-btn" data-mote="${s.id}" title="${esc(COL.moteDe(c, s.id) || s.n)} · ${s.fecha}">${img({ ...POR_ID.get(s.id), shiny: true })}</button>`).join("") : "<span class='nota'>Todavía ninguno.</span>"}</div>
    <h3 style="margin-top:18px">Motes (${motes.length})</h3>
    <p class="sub">Toca un Pokémon de tu Pokédex para ponerle mote.</p>
    ${motes.length ? `<div class="motes">${motes.map(([id, t]) => `<button class="mote-chip" data-mote="${id}">${img(shinies.has(+id) ? { ...POR_ID.get(+id), shiny: true } : POR_ID.get(+id))}<span><b>${esc(t)}</b><small>${esc(POR_ID.get(+id).n)}</small></span></button>`).join("")}</div>` : ""}
    <h3 style="margin-top:18px">Insignias (${Object.keys(c.insignias).length}/${Object.keys(COL.INSIGNIAS).length})</h3>
    <div class="insignias">${Object.entries(COL.INSIGNIAS).map(([k, [n, d]]) => `<button class="insignia ${c.insignias[k] ? "" : "no"}" data-ins="${k}"><img class="ins-ico" src="${COL.iconoInsignia(k)}" alt="" loading="lazy"><div><b>${n}</b><span class="nota">${d}</span>${c.insignias[k] ? `<span class="ins-fecha">✓ ${c.insignias[k]}</span>` : ""}</div></button>`).join("")}</div>`);
  $("#ver-dex").onclick = () => pokedex(1);
  $$("[data-mote]").forEach((b) => (b.onclick = () => verMote(+b.dataset.mote, coleccion)));
}

// Pokédex por generación: en color los que tienes, en gris los que faltan, y los variocolor en su versión shiny
const GENERACIONES = [[1, 151, "Kanto"], [152, 251, "Johto"], [252, 386, "Hoenn"], [387, 493, "Sinnoh"], [494, 649, "Teselia"], [650, 721, "Kalos"], [722, 809, "Alola"], [810, 905, "Galar"], [906, 1025, "Paldea"]];
function pokedex(gen) {
  const c = COL.cargar(), tengo = new Set(c.pokedex), shinies = new Set(c.shinies.map((s) => s.id));
  const [desde, hasta, region] = GENERACIONES[gen - 1];
  const ids = Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i);
  const cuenta = ids.filter((i) => tengo.has(i)).length;
  pantalla(`<h2>Pokédex</h2>
    <div class="gen-tabs">${GENERACIONES.map(([d, h, r], i) => {
      const n = c.pokedex.filter((x) => x >= d && x <= h).length;
      return `<button class="gen-tab ${i + 1 === gen ? "on" : ""}" data-gen="${i + 1}"><b>${i + 1}</b><span>${r}</span><small>${n}/${h - d + 1}</small></button>`;
    }).join("")}</div>
    <p class="sub">Generación ${gen} · ${region} · Tienes ${cuenta} de ${ids.length}</p>
    <div class="dex">${ids.map((i) => {
      const p = POR_ID.get(i); if (!p) return "";
      const sh = shinies.has(i), si = tengo.has(i), mote = si ? COL.moteDe(c, i) : "";
      const tag = si ? "button" : "div";
      return `<${tag} class="dex-p ${si ? "mote-btn" : "falta"} ${sh ? "sh" : ""}" ${si ? `data-mote="${i}"` : ""} title="#${String(i).padStart(4, "0")} ${esc(p.n)}${mote ? ` · ${esc(mote)}` : ""}${sh ? " · Variocolor obtenido" : ""}">
        ${img(sh ? { ...p, shiny: true } : p)}<small>${String(i).padStart(4, "0")}</small>${mote ? `<em class="dex-mote">${esc(mote)}</em>` : ""}${sh ? `<i>✦</i>` : ""}</${tag}>`;
    }).join("")}</div>
    <p class="sub" style="margin-top:10px">Toca un Pokémon que tengas para ponerle mote.</p>
    <div class="fila" style="margin-top:14px"><button class="btn sec" id="volver">Volver a mi colección</button></div>`);
  $$("[data-gen]").forEach((b) => (b.onclick = () => pokedex(+b.dataset.gen)));
  $$("[data-mote]").forEach((b) => (b.onclick = () => verMote(+b.dataset.mote, () => pokedex(gen))));
  $("#volver").onclick = coleccion;
}

// ---------- Ajustes ----------
function ajustes() {
  const muestra = [25, 6, 94].map((i) => POR_ID.get(i)).filter(Boolean);
  pantalla(`<h2>Ajustes</h2>
    <h3>Estilo de sprite</h3><p class="sub">Los estilos con ⚠ no tienen a todos los Pokémon. Los que falten se ven con un estilo de respaldo.</p>
    <div class="estilos">${Object.entries(RUTAS).map(([k, r]) => {
      // Cuántos Pokémon del juego tiene este estilo. Si faltan, una advertencia chica.
      const i = ESTILOS.indexOf(k), faltan = POOL.filter((p) => !p.sp.includes(i)).length;
      const aviso = faltan ? `<em class="falta-estilo" title="A ${faltan} Pokémon les falta este sprite y se ven con un estilo de respaldo">⚠ Faltan ${faltan}</em>` : `<em class="completo-estilo" title="Tiene a todos los Pokémon">✓ Todos</em>`;
      return `<button class="estilo ${CONFIG.estilo === k ? "on" : ""} ${faltan ? "incompleto" : ""}" data-e="${k}">
      <div class="muestras">${muestra.map((p) => img(p, "", k)).join("")}</div><span>${r[3]}</span>${aviso}</button>`;
    }).join("")}</div>
    <h3 style="margin-top:18px">Retratos de Mundo Misterioso</h3><p class="sub">Las caras de los Pokémon en el relato, la figura y las notas del partido. Cambian según lo que pase.</p>
    <div class="fila ret-ajuste"><span class="ret-muestra">${muestra.map((p, i) => retrato(p, ["Joyous", "Determined", "Sad"][i], "", true)).join("")}</span>
      ${[[true, "Sí"], [false, "No"]].map(([k, t]) => `<button class="btn ${CONFIG.retratos === k ? "acento" : "sec"}" data-ret="${k}">${t}</button>`).join("")}</div>
    <h3 style="margin-top:18px">Tu club</h3><p class="sub">El nombre que viene puesto en cada draft. Igual lo puedes cambiar en cada partida.</p>
    <div class="fila" style="flex-wrap:nowrap;max-width:520px"><input type="text" id="nom-club" maxlength="22" value="${esc(CONFIG.club || "Atlético Paleta")}"><button class="btn acento" id="guardar-club">Guardar</button></div>
    <p class="sub" id="club-ok" style="margin:6px 0 0"></p>
    <h3 style="margin-top:18px">Tu entrenador</h3><p class="sub">Aparece en tu banca como director técnico.</p>
    ${selectorAvatarHTML(CONFIG.entrenador || "red")}
    <h3 style="margin-top:18px">Tema</h3>
    <div class="fila">${[["auto", "Sistema"], ["claro", "☀️ Claro"], ["oscuro", "🌙 Oscuro"]].map(([k, t]) => `<button class="btn ${(CONFIG.tema || "auto") === k ? "acento" : "sec"}" data-tema="${k}">${t}</button>`).join("")}</div>
    <h3 style="margin-top:18px">Relato</h3>
    <div class="fila">${[["completo", "Completo, minuto a minuto"], ["resumen", "Resumen"], ["goles", "Solo goles"]].map(([k, t]) => `<button class="btn ${CONFIG.detalle === k ? "acento" : "sec"}" data-d="${k}">${t}</button>`).join("")}</div>
    <h3 style="margin-top:18px">Velocidad del relato</h3>
    <div class="fila">${[[1, "Normal"], [2, "Rápida"], [4, "Muy rápida"]].map(([k, t]) => `<button class="btn ${CONFIG.velocidad === k ? "acento" : "sec"}" data-v="${k}">${t}</button>`).join("")}</div>`);
  $$("[data-e]").forEach((b) => (b.onclick = () => { CONFIG.estilo = b.dataset.e; guardarConfig(); ajustes(); }));
  $$("[data-ret]").forEach((b) => (b.onclick = () => { CONFIG.retratos = b.dataset.ret === "true"; activarRetratos(CONFIG.retratos); guardarConfig(); ajustes(); }));
  activarSelectorAvatar();
  $$("[data-d]").forEach((b) => (b.onclick = () => { CONFIG.detalle = b.dataset.d; guardarConfig(); ajustes(); }));
  $$("[data-tema]").forEach((b) => (b.onclick = () => { CONFIG.tema = b.dataset.tema; guardarConfig(); aplicarTema(); ajustes(); }));
  $$("[data-v]").forEach((b) => (b.onclick = () => { CONFIG.velocidad = +b.dataset.v; guardarConfig(); ajustes(); }));
}

// ---------- Inicio ----------
const BALON_SVG = `<svg viewBox="0 0 100 100" class="balon-esc" aria-hidden="true"><ellipse cx="50" cy="90" rx="40" ry="7" fill="#0b3d16" opacity=".55"/><circle cx="50" cy="46" r="44" fill="#fff"/><polygon points="89.1,61.7 78.1,74.6 69.8,84.8 72.4,82.2 83.4,69.3 91.7,59.1" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="46.5,3.9 30.2,7.2 27.6,9.8 41.3,9.2 57.6,5.9 60.2,3.2" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="91.4,33.4 88.9,45.9 89.1,61.7 91.7,59.1 93.1,41.6" fill="#111" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="6.9,50.4 8.6,58.6 17.3,74.0 24.3,81.3 22.5,73.1 13.8,57.7" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="57.6,5.9 71.5,15.0 82.7,18.0 75.7,10.7 60.2,3.2" fill="#111" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="36.2,72.5 22.5,73.1 24.3,81.3 39.8,88.8 53.5,88.1 51.7,80.0" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="51.7,80.0 53.5,88.1 69.8,84.8 78.1,74.6 66.9,71.6" fill="#111" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="23.5,30.0 16.6,22.7 8.3,32.9 6.9,50.4 13.8,57.7 22.1,47.5" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="91.4,33.4 82.7,18.0 71.5,15.0 69.0,27.4 77.7,42.9 88.9,45.9" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="38.8,21.6 41.3,9.2 27.6,9.8 16.6,22.7 23.5,30.0" fill="#111" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="88.9,45.9 77.7,42.9 66.7,55.7 66.9,71.6 78.1,74.6 89.1,61.7" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="57.6,5.9 41.3,9.2 38.8,21.6 52.6,30.8 69.0,27.4 71.5,15.0" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="22.5,73.1 36.2,72.5 36.0,56.6 22.1,47.5 13.8,57.7" fill="#111" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="36.0,56.6 36.2,72.5 51.7,80.0 66.9,71.6 66.7,55.7 51.2,48.3" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="52.6,30.8 38.8,21.6 23.5,30.0 22.1,47.5 36.0,56.6 51.2,48.3" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="66.7,55.7 77.7,42.9 69.0,27.4 52.6,30.8 51.2,48.3" fill="#111" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><circle cx="50" cy="46" r="44" fill="none" stroke="#111" stroke-width="2.2"/></svg>`;
// Pokémon que salen en la portada. Se sortean en cada visita.
// Decorado del estadio: torres de luz, la cancha pintada con sus arcos y banderas en la galería
const FOCO = (lado) => `<svg class="foco ${lado}" viewBox="0 0 60 200" aria-hidden="true">
  <defs><radialGradient id="brillo-${lado}"><stop offset="0" stop-color="#fffbe0" stop-opacity=".95"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></radialGradient></defs>
  <circle cx="30" cy="22" r="30" fill="url(#brillo-${lado})"/>
  <path d="M27 40 L24 200 M33 40 L36 200 M24 80 L36 110 M36 80 L24 110 M24 140 L36 170 M36 140 L24 170" stroke="#5d6a73" stroke-width="2.4" fill="none"/>
  <rect x="8" y="8" width="44" height="30" rx="3" fill="#39434a"/>
  ${[0, 1, 2].map((f) => [0, 1, 2, 3].map((c) => `<circle cx="${15 + c * 10}" cy="${15 + f * 9}" r="3.4" fill="#fffde8"/>`).join("")).join("")}</svg>`;
const FOCOS_SVG = FOCO("izq") + FOCO("der");
const CANCHA_SVG = `<svg class="cancha-lineas" viewBox="0 -40 1600 740" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><defs><pattern id="red-i" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 0H7M0 0V7" stroke="#fff" stroke-width="1" opacity=".55"/></pattern><pattern id="red-d" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 0H7M0 0V7" stroke="#fff" stroke-width="1" opacity=".55"/></pattern></defs><g fill="#4fae50" opacity=".55"><path d="M160.0 16 L240.0 16 L11.5 760 L-101.1 760Z"/><path d="M320.0 16 L400.0 16 L236.8 760 L124.1 760Z"/><path d="M480.0 16 L560.0 16 L462.1 760 L349.4 760Z"/><path d="M640.0 16 L720.0 16 L687.4 760 L574.7 760Z"/><path d="M800.0 16 L880.0 16 L912.6 760 L800.0 760Z"/><path d="M960.0 16 L1040.0 16 L1137.9 760 L1025.3 760Z"/><path d="M1120.0 16 L1200.0 16 L1363.2 760 L1250.6 760Z"/><path d="M1280.0 16 L1360.0 16 L1588.5 760 L1475.9 760Z"/></g><g fill="none" stroke="rgba(255,255,255,.8)" stroke-width="4" stroke-linejoin="round"><path d="M160 16 H1440 M160.0 16 L-80.1 700 M1440.0 16 L1680.1 700 M800 16 V700"/><ellipse cx="800" cy="215" rx="190" ry="78"/><ellipse cx="800" cy="215" rx="5" ry="2.5" fill="#fff"/><path d="M139.3 75.0 L369.3 75.0 L267.5 365.0 L37.5 365.0"/><path d="M108.4 163.0 L198.4 163.0 L156.3 283.0 L66.3 283.0"/><ellipse cx="246.6" cy="225" rx="5" ry="2.5" fill="#fff"/><path d="M1460.7 75.0 L1230.7 75.0 L1332.5 365.0 L1562.5 365.0"/><path d="M1491.6 163.0 L1401.6 163.0 L1443.7 283.0 L1533.7 283.0"/><ellipse cx="1353.4" cy="225" rx="5" ry="2.5" fill="#fff"/></g><path d="M92.3 155.0 L71.2 207.0 L27.2 215.0 L48.3 161.0 Z" fill="url(#red-i)" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/><path d="M92.3 209.0 L92.3 155.0 L48.3 161.0 L48.3 203.0 Z" fill="url(#red-i)" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/><path d="M71.2 269.0 L71.2 207.0 L27.2 215.0 L27.2 263.0 Z" fill="url(#red-i)" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/><path d="M48.3 203.0 L48.3 161.0 L27.2 215.0 L27.2 263.0 Z" fill="url(#red-i)" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/><path d="M92.3 209.0 L92.3 155.0 L71.2 207.0 L71.2 269.0" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><path d="M1507.7 155.0 L1528.8 207.0 L1572.8 215.0 L1551.7 161.0 Z" fill="url(#red-d)" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/><path d="M1507.7 209.0 L1507.7 155.0 L1551.7 161.0 L1551.7 203.0 Z" fill="url(#red-d)" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/><path d="M1528.8 269.0 L1528.8 207.0 L1572.8 215.0 L1572.8 263.0 Z" fill="url(#red-d)" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/><path d="M1551.7 203.0 L1551.7 161.0 L1572.8 215.0 L1572.8 263.0 Z" fill="url(#red-d)" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/><path d="M1507.7 209.0 L1507.7 155.0 L1528.8 207.0 L1528.8 269.0" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><g class="banderin-sv"><path d="M160 18 V-34" stroke="#fff" stroke-width="3"/><path class="tela" d="M160 -34 l18 7 l-18 7Z" fill="#ffcb05"/></g><g class="banderin-sv"><path d="M1440 18 V-34" stroke="#fff" stroke-width="3"/><path class="tela" d="M1440 -34 l-18 7 l18 7Z" fill="#ffcb05"/></g></svg>`;
const BANDERAS = [[9, "#e3350d"], [23, "#ffcb05"], [37, "#2a75bb"], [63, "#ffffff"], [77, "#e3350d"], [91, "#3d7dca"]]
  .map(([x, c], i) => `<i class="bandera-gal" style="left:${x}%;--c:${c};animation-delay:-${i * 0.37}s"></i>`).join("");
// Cinderace es el emblema (va al centro), el resto se sortea.
const EMBLEMA = 815;
const PORTADA = [25, 445, 448, 6, 658, 94, 143, 150, 384, 257, 812, 818, 133, 700, 778, 887, 1007, 249, 448, 9, 3, 196, 197, 130, 376, 609];
const arte = (p) => `<img src="${BASE}other/official-artwork/${p.id}.png" alt="${esc(p.n)}" loading="lazy">`;

// Íconos propios de cada modo (sin emojis ni sprites), para reconocerlos sin leer. Trazo blanco sobre un degradado.
const ICONOS_MODO = {
  amistoso: ["#3ccf6e", "#128a42", `<path d="M8.5 3.5 3.5 6.3l1.8 3.9 2.2-1v11.3h9V9.2l2.2 1 1.8-3.9-5-2.8a3.6 3.6 0 0 1-7 0z"/>`],
  dia: ["#ffbf1f", "#e8590c", `<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.8h17M8 3v4M16 3v4"/><path d="m12 11.6 1.3 2.6 2.8.4-2 2 .5 2.8-2.6-1.4-2.6 1.4.5-2.8-2-2 2.8-.4z" fill="currentColor" stroke-width="1"/>`],
  "g-copas": ["#9f7bff", "#5f3dc4", `<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4.2v1.3A3.7 3.7 0 0 0 7.6 11M17 6h2.8v1.3a3.7 3.7 0 0 1-3.4 3.7"/><path d="M12 14v3M8.5 20.5h7M9.6 20.5l.6-3.5h3.6l.6 3.5"/>`],
  vivo: ["#ff6b6b", "#d62828", `<circle cx="12" cy="12" r="2.3" fill="currentColor"/><path d="M8.3 8.3a5.2 5.2 0 0 0 0 7.4M15.7 8.3a5.2 5.2 0 0 1 0 7.4M5.3 5.3a9.5 9.5 0 0 0 0 13.4M18.7 5.3a9.5 9.5 0 0 1 0 13.4"/>`],
  ranked: ["#4dabf7", "#1a56c4", `<path d="M12 3 19.5 6v5.5c0 4.6-3.2 8-7.5 9.5-4.3-1.5-7.5-4.9-7.5-9.5V6z"/><path d="M8.6 13.4 12 10l3.4 3.4M8.6 17 12 13.6l3.4 3.4"/>`],
  cpu: ["#8d99a6", "#3f4a56", `<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V5.2M9.5 16h5M3 12.3v3M21 12.3v3"/><circle cx="12" cy="4.2" r="1.2" fill="currentColor"/><circle cx="9.3" cy="12.6" r="1.4" fill="currentColor"/><circle cx="14.7" cy="12.6" r="1.4" fill="currentColor"/>`],
  azar: ["#ffa94d", "#e8590c", `<rect x="4" y="4" width="16" height="16" rx="3.5"/>${[[8.6, 8.6], [15.4, 8.6], [12, 12], [8.6, 15.4], [15.4, 15.4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.35" fill="currentColor" stroke="none"/>`).join("")}`],
  online: ["#f783ac", "#c2255c", `<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19.5c.4-3.3 2.6-5.3 5.5-5.3s5.1 2 5.5 5.3"/><circle cx="16.6" cy="9.3" r="2.5"/><path d="M15.8 14.3c2.6-.1 4.4 1.7 4.8 4.7"/>`],
  copa: ["#b197fc", "#6741d9", `<path d="M4.5 20.5c1-3.5 4.5-3.6 7-5s3-3.8 1.5-5.5" stroke-dasharray="2.2 2.4"/><circle cx="4.5" cy="20.5" r="1.4" fill="currentColor"/><path d="M13.5 11V3.5l6 2.4-6 2.4"/>`],
  liga: ["#4fd8b0", "#0b8a6b", `<path d="M12 3c3.6 0 6.5 5.2 6.5 9.6a6.5 6.5 0 0 1-13 0C5.5 8.2 8.4 3 12 3z"/><path d="m7.1 12.6 2.4 1.6 2.4-2 2.4 2 2.5-1.6"/>`],
};
const iconoModo = (id) => { const [c1, c2, d] = ICONOS_MODO[id] || ICONOS_MODO[id.replace("g-", "")];
  return `<span class="ico-modo" style="--i1:${c1};--i2:${c2}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg></span>`; };

// Contador de conectados en el inicio. Se pide al abrir el inicio y cada minuto mientras sigue a la vista.
let relojConectados = null;
async function pintarConectados() {
  clearTimeout(relojConectados);
  const caja = document.getElementById("en-linea");
  if (!caja) return;
  if (document.visibilityState === "visible") {
    const n = await NUBE.contarConectados().catch(() => null);
    if (n) { caja.querySelector("b").textContent = n.toLocaleString(document.documentElement.lang || "es"); caja.querySelector("span").textContent = n === 1 ? "conectado ahora" : "conectados ahora"; caja.hidden = false; }
  }
  relojConectados = setTimeout(pintarConectados, 60e3);
}

const canchaMini = (eq) => `<div class="continuar-sp">${eq.casillas.filter((c) => c.jug).slice(-5).map((c) => img(c.jug.p)).join("")}</div>`;
// La Copa del día destaca en el inicio mientras no se juegue. Se marca con un brillo dorado.
function copaDiaBoton(html) {
  const jugada = COL.cargar().copasDia?.[fechaCopaDia()];
  return html.replace('class="modo"', `class="modo dia-destacada${jugada ? " hecha" : ""}"`);
}
function inicio() {
  detenerTorneo();
  if (prof > 0) { ignorarPop = true; history.go(-prof); prof = 0; }
  document.title = "Poké FC · Fútbol Pokémon";   // si se entró por una ruta, su título queda atrás
  document.querySelectorAll(".modal, .modal-fondo, .overlay").forEach((x) => x.remove());
  MUS.tocar("menu");
  enJuego = false; temaRanked = false;
  GUIA = null;
  const r = new Azar();
  const ids = r.sample([...new Set(PORTADA)].filter((i) => POR_ID.has(i) && i !== EMBLEMA), 4);
  const [p1, p2, p3, p4] = ids.map((i) => POR_ID.get(i));
  const pika = POR_ID.get(EMBLEMA) || POR_ID.get(25);
  const nubes = [[6, 18, 160, 46], [38, 8, 220, 60], [70, 26, 180, 48], [88, 6, 140, 40], [22, 52, 120, 30]]
    .map(([x, y, w, h]) => `<div class="nube" style="left:${x}%;top:${y}px;width:${w}px;height:${h}px"></div>`).join("");
  // Cada modo con su Pokémon (Bastián los prefiere a los íconos)
  const SPRITE_MODO = { "g-amistoso": 700, amistoso: 700, dia: 251, cpu: 25, azar: 132, online: 133, "g-copas": 445, vivo: 94, ranked: 150, copa: 445, liga: 172 };
  const modo = (id, titulo, texto) => `<button class="modo" data-m="${id}">${img(POR_ID.get(SPRITE_MODO[id]))}<div><b>${titulo}</b><span>${texto}</span></div></button>`;
  pantalla(`<section class="estadio">
      <div class="capa" style="top:0;height:150px">${nubes}</div>
      ${FOCOS_SVG}
      <div class="capa techo"></div><div class="capa gradas">${BANDERAS}</div>
      <div class="capa vallas"><div class="vallas-txt">${"POKÉ FC ⚽ FÚTBOL POKÉMON ⚽ ".repeat(8)}</div></div>
      <div class="capa pasto">${CANCHA_SVG}</div>
      <div class="titulo"></div>
      <div class="escena">
        <div class="pk fondo" style="left:14%">${arte(p3)}</div><div class="pk fondo" style="left:86%">${arte(p4)}</div>
        <div class="pk lado" style="left:28%">${arte(p1)}</div><div class="pk lado" style="left:72%">${arte(p2)}</div>
        <div class="pk centro" style="left:50%">${arte(pika)}</div>
        <div style="position:absolute;left:calc(50% + 48px);bottom:0">${BALON_SVG}</div>
        <div class="en-linea" id="en-linea" hidden><i></i><b></b><span></span></div>
      </div>
      <div class="vidrio"><div id="continuar"></div>
        <div class="sec">${modo("vivo", "Torneo LIVE", "De 3 a 8 jugadores")}
          ${copaDiaBoton(modo("dia", "Copa del día", "La misma para todos"))}</div>
        <div class="sec tres">${modo("g-copas", "Copas", "Roguelike y Liga Bebé")}
          ${modo("g-amistoso", "Amistoso", "CPU, al azar o amigos")}
          ${modo("ranked", "Ranked", "1 vs 1 por Elo")}
          <div class="sub-modos tres" id="sub-g-amistoso" hidden>${modo("cpu", "Contra la CPU", "Un club al azar")}
            ${modo("azar", "Rival al azar", "Alguien conectado ahora")}
            ${modo("online", "Duelo con un amigo", "Sala con código")}</div>
          <div class="sub-modos" id="sub-g-copas" hidden>${modo("copa", "Copas", "Sudamérica y Europa")}
            ${modo("liga", "Liga Bebé", "Tus bebés evolucionan")}</div></div>
        <div class="pildoras">${NUBE.nubeActiva() ? `<button class="pildora amigos" data-m="amigos">${img(POR_ID.get(39))} Jugar con amigos</button>` : ""}<button class="pildora" data-m="coleccion">${img(POR_ID.get(143))} Mi colección</button>
          <button class="pildora" data-m="ajustes">${img(POR_ID.get(707))} Ajustes</button>
          ${NUBE.nubeActiva() ? `<button class="pildora" data-m="ranking">${img(POR_ID.get(35))} Ranking de hoy</button>` : ""}
          <button class="pildora" data-m="novedades">${img(POR_ID.get(441))} Novedades${CONFIG.novVista !== claveNov() ? `<i class="punto-nuevo" title="Hay novedades"></i>` : ""}</button>
          <button class="pildora" data-m="juegos">${img(POR_ID.get(201))} Más juegos</button></div>
        ${TRADUCIDO_CON_IA.includes(CONFIG.idioma) && !CONFIG.avisoTrad ? `<div class="aviso-trad"><span>🌐</span><div><b>¿Nos ayudas a traducir?</b>
          <p>Esta traducción la hizo una IA. Buscamos personas que la revisen o la rehagan. Escríbenos en Discord.</p></div>
          <a class="btn acento" href="${DISCORD}" target="_blank" rel="noopener">Quiero ayudar</a><button class="btn sec" id="trad-no">Ahora no</button></div>` : ""}
      </div>
    </section>`);
  // Racha de la Copa del día en su botón. Si hoy no se juega todavía, avisa que se puede perder.
  const rch = rachaDia(), bDia = $('[data-m="dia"]');
  if (rch.n && bDia) bDia.insertAdjacentHTML("beforeend", `<em class="racha-chip ${rch.hoyJugada ? "" : "peligro"}" title="${rch.hoyJugada ? "Días seguidos jugando la Copa del día" : "Juega hoy para no perder tu racha"}">🔥 ${rch.n}</em>`);
  const rutaDe = { amigos: "friends", azar: "random", cpu: "friendly", online: "duel", dia: "daycup", copa: "cup", liga: "baby", vivo: "live", coleccion: "collection", ajustes: "settings", ranking: "ranking", ranked: "ranked", novedades: "news", juegos: "games", pokedia: "pokemon" };
  let guardada = null;
  $$("[data-m]").forEach((b) => (b.onclick = async () => {
    const m = b.dataset.m;
    if (m.startsWith("g-")) { // grupos: abren sus opciones justo debajo, sin cambiar de pantalla
      const sub = $(`#sub-${m}`), abrir = sub.hidden;
      // en la fila de tres, solo un grupo abierto a la vez
      if (m.startsWith("g-")) $$(".sec.tres .sub-modos").forEach((s) => { s.hidden = true; }), $$(".sec.tres .modo").forEach((x) => x.classList.remove("abierto"));
      sub.hidden = !abrir; b.classList.toggle("abierto", abrir); return;
    }
    // La Copa del día es una sola por día. Si hay una guardada, su botón la continúa (no se puede empezar otra).
    if (guardada?.modo === "dia" && m === "dia" && guardada.datos?.fecha === fechaCopaDia()) return ir("daycup");
    if (guardada && ["copa", "dia", "liga"].includes(m)
      && !(await confirmar(`Tienes una ${GUARDADO.NOMBRE_MODO[guardada.modo]} guardada. Si empiezas otra, se pierde. ¿Seguir?`))) return;
    if (guardada && ["copa", "dia", "liga"].includes(m)) GUARDADO.borrar();
    ir(rutaDe[m], { nuevo: true });
  }));
  // Clic con rueda en un modo o una píldora: se abre en otra pestaña
  $$("[data-m]").forEach((b) => {
    const r = rutaDe[b.dataset.m];
    if (!r) return;
    b.onmousedown = (e) => { if (e.button === 1) e.preventDefault(); };   // sin el autoscroll de Windows
    b.onauxclick = (e) => { if (e.button === 1) window.open("/" + r, "_blank", "noopener"); };
  });
  bannerPokemonDia();
  pintarConectados();
  const tradNo = document.getElementById("trad-no");
  if (tradNo) tradNo.onclick = () => { CONFIG.avisoTrad = 1; guardarConfig(); tradNo.closest(".aviso-trad").remove(); };
  // Partida guardada: continuar o abandonar
  GUARDADO.cargar().then((p) => {
    const caja = document.getElementById("continuar");
    if (!p || !caja) return;
    guardada = p;
    const d = p.datos, eqG = d.eq || d.equipos?.[0];
    const donde = d.etapa === "draft" ? "Draft" : p.modo === "liga" ? `Fecha ${d.f + 1}` : `${RONDAS[d.n - 1]?.[0] || ""}`;
    caja.innerHTML = `<div class="continuar">${eqG && d.etapa !== "draft" ? canchaMini(eqG) : ""}<div class="continuar-txt"><b>Continuar ${GUARDADO.NOMBRE_MODO[p.modo]}</b>
      <span>${esc(eqG?.nombre || "")} · ${donde} · guardada ${GUARDADO.hace(p.ts)}</span></div>
      <button class="btn acento" id="continuar-btn">Continuar</button><button class="btn sec" id="abandonar">Abandonar</button></div>`;
    $("#continuar-btn").onclick = () => ir({ liga: "baby", dia: "daycup", copa: "cup" }[p.modo]);
    $("#abandonar").onclick = async () => {
      if (!(await confirmar("¿Abandonar la partida guardada? No se puede deshacer."))) return;
      GUARDADO.borrar(); guardada = null; caja.innerHTML = "";
    };
  });
}

// ---------- Iniciar sesión ----------
function menuEntrar() {
  const o = document.createElement("div");
  o.className = "modal";
  o.innerHTML = `<div class="carta entrar-caja" role="dialog" aria-label="Iniciar sesión"><h3>Iniciar sesión</h3>
    <p class="sub">Guarda tu colección en la nube y entra al ranking de la Copa del día.</p>
    <button class="btn-red google" id="e-google">Continuar con Google</button>
    <button class="btn-red x" data-prov="x" ${NUBE.PROVEEDORES_LISTOS.x ? "" : "disabled"}>Continuar con X${NUBE.PROVEEDORES_LISTOS.x ? "" : " <small>pronto</small>"}</button>
    <button class="btn-red discord" data-prov="discord" ${NUBE.PROVEEDORES_LISTOS.discord ? "" : "disabled"}>Continuar con Discord${NUBE.PROVEEDORES_LISTOS.discord ? "" : " <small>pronto</small>"}</button>
    <button class="btn sec" id="e-cerrar" style="margin-top:6px">Cancelar</button></div>`;
  document.body.appendChild(o);
  const cerrar = () => o.remove();
  o.onclick = (e) => { if (e.target === o) cerrar(); };
  o.querySelector("#e-cerrar").onclick = cerrar;
  o.querySelectorAll("[data-prov]").forEach((b) => (b.onclick = () => NUBE.entrarCon(b.dataset.prov)));
  o.querySelector("#e-google").onclick = () => { cerrar(); NUBE.entrar().catch(() => alert("No se pudo iniciar sesión.")); };
}

// Nick. Al entrar por primera vez se pide, en vez de dejar el nombre de Google, Discord o X.
// perfil.nick marca que ya lo eligió (lo pone NUBE.cambiarNombre, también desde Mi cuenta).
function nickInvalido(n) {
  if (n.length < 2) return "Tu nick necesita al menos 2 letras.";
  if (esGrosero(n)) return "Ese nick no se puede usar. Prueba con otro.";
  return "";
}
function pedirNick() {
  if (document.getElementById("pide-nick")) return;
  const o = document.createElement("div");
  o.className = "modal"; o.id = "pide-nick";
  o.innerHTML = `<form class="carta entrar-caja nick-caja" role="dialog" aria-label="Elige tu nick">
    ${imgEntrenador(CONFIG.entrenador || "red", 'class="avatar-medio"')}
    <h3>Elige tu nick</h3>
    <p class="sub">Es el nombre que ven los demás en el Torneo LIVE, los duelos y el ranking. Lo puedes cambiar después en Mi cuenta.</p>
    <input type="text" id="nick-ent" maxlength="20" autocomplete="nickname" placeholder="Tu nick" value="${esc(CONFIG.nombreInvitado || "")}">
    <p class="sub nick-aviso" id="nick-aviso"></p>
    <button class="btn acento" type="submit">Listo</button></form>`;
  document.body.appendChild(o);
  const ent = o.querySelector("#nick-ent"), aviso = o.querySelector("#nick-aviso"), boton = o.querySelector("button");
  setTimeout(() => ent.focus(), 50);
  o.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const n = ent.value.trim().replace(/\s+/g, " ").slice(0, 20), malo = nickInvalido(n);
    aviso.textContent = malo;
    if (malo) return;
    boton.disabled = true;
    try {
      await NUBE.cambiarNombre(n);
      o.remove();
      if ($("#nom-ent")) $("#nom-ent").value = n;
    } catch (err) { boton.disabled = false; aviso.textContent = "No se pudo guardar. Intenta de nuevo."; }
  };
}

// Selector de avatar: los destacados y, abajo, todos los de Showdown con buscador
const nombreAvatar = (k) => (ENTRENADORES.find(([x]) => x === k) || [, k.split("-")[0].replace(/^./, (c) => c.toUpperCase())])[1];
function selectorAvatarHTML(av) {
  // Al pasar el mouse sale quién lo dibujó (o que es un sprite oficial de los juegos)
  const caja = (k) => { const ar = artistaDe(k);
    return `<button class="estilo ${av === k ? "on" : ""}" data-t="${k}" title="${ar ? `by ${esc(ar)}` : "Sprite de los juegos de Pokémon"}"><div class="muestras">${imgEntrenador(k, 'loading="lazy"')}</div><span>${esc(nombreAvatar(k))}</span>${ar ? `<small class="by-av">by ${esc(ar)}</small>` : ""}</button>`; };
  return `<div class="estilos">${ENTRENADORES.map(([k]) => caja(k)).join("")}</div>
    <h3 style="margin-top:18px">Todos los entrenadores <small class="sub">(${AVATARES.length})</small></h3>
    <input type="search" id="buscar-av" placeholder="Buscar, por ejemplo cynthia, misty o scientist" style="margin-bottom:10px">
    <div class="estilos todos-av">${AVATARES.map((k) => caja(k)).join("")}</div>`;
}
function activarSelectorAvatar(alElegir) {
  $$("[data-t]").forEach((b) => (b.onclick = () => {
    CONFIG.entrenador = b.dataset.t; guardarConfig(); pintarAvatar();
    if (NUBE.usuario()) NUBE.guardarPerfil({ avatar: b.dataset.t }).catch(() => {});
    $$("[data-t]").forEach((x) => x.classList.toggle("on", x.dataset.t === b.dataset.t));
    if (alElegir) alElegir();
  }));
  const q = $("#buscar-av");
  if (q) q.oninput = () => { const t = q.value.trim().toLowerCase(); $$(".todos-av [data-t]").forEach((b) => (b.style.display = !t || b.dataset.t.includes(t) ? "" : "none")); };
}

// ---------- Créditos ----------
// Artistas de los retratos de Mundo Misterioso, con una cara de muestra y cuántos hizo
function creditosRetratos() {
  const por = new Map();
  for (const p of POR_ID.values()) { const a = autorRetrato(p); if (!a) continue; if (!por.has(a)) por.set(a, []); por.get(a).push(p); }
  if (!por.size) return "";
  return `<h3 style="margin-top:18px">Retratos de Mundo Misterioso</h3>
    <p class="sub">Las caras de los Pokémon en el partido son de <a href="https://sprites.pmdcollab.org" target="_blank" rel="noopener">PMD Sprite Collab</a>, bajo licencia <a href="https://creativecommons.org/licenses/by-nc/4.0/deed.es" target="_blank" rel="noopener">CC BY-NC 4.0</a>. Las originales son de Spike Chunsoft y el resto de artistas de la comunidad. Pasa el mouse sobre una cara para ver quién la dibujó.</p>
    <div class="cred-ret">${[...por].sort((a, b) => b[1].length - a[1].length).map(([a, l]) =>
      `<span class="chip-ret">${retrato(l[0], "Happy", "", true)}<b>${esc(a)}</b><small>${l.length}</small></span>`).join("")}</div>`;
}
function creditos() {
  enJuego = false;
  const lider = (k) => { for (const [c, i] of Object.entries(CLUB_INFO)) if (i.l && i.l.s === k) return `${i.l.n} (${c})`; const e = ENTRENADORES.find(([x]) => x === k); return e ? `${e[1]} (avatar)` : k; };
  pantalla(`<h2>Créditos</h2>
    <div class="carta" style="max-width:760px">
      <h3>Hecho con IA, contado con transparencia</h3>
      <p>Poké FC es un fan game gratuito y sin fines de lucro. La idea, el diseño del juego y cada decisión son de Bastián. El código se escribió con la ayuda de Claude, la IA de Anthropic.</p>
      <p><b>Si eres artista</b> de alguno de los sprites de esta página y no quieres que tu trabajo aparezca en un juego hecho con IA, avísanos y lo quitamos, sin preguntas. Puedes escribirnos abriendo un aviso en <a href="https://github.com/vmbastian/pokefc/issues" target="_blank" rel="noopener">github.com/vmbastian/pokefc/issues</a>.</p>
      <h3 style="margin-top:18px">Artistas de sprites de entrenador</h3>
      <p class="sub">Dibujos hechos por artistas de la comunidad de <a href="https://play.pokemonshowdown.com/sprites/trainers/?filter=credited" target="_blank" rel="noopener">Pokémon Showdown</a>. Aparecen como DT de los clubes de gimnasio de Kalos, Alola, Galar y Paldea, y algunos como avatar.</p>
      ${Object.entries(ARTISTAS).map(([a, l]) => `<div class="credito"><b>${esc(a)}</b><div class="cred-sprites">${l.map((k) => `<figure>${imgEntrenador(k, 'loading="lazy"')}<figcaption>${esc(lider(k))}</figcaption></figure>`).join("")}</div></div>`).join("")}
      ${creditosRetratos()}
      <h3 style="margin-top:18px">Además</h3>
      <ul>
        <li>Los demás sprites de entrenador vienen de los juegos de Pokémon, recopilados por <a href="https://play.pokemonshowdown.com/sprites/trainers/" target="_blank" rel="noopener">Pokémon Showdown</a>.</li>
        <li>Datos y sprites de Pokémon de <a href="https://pokeapi.co" target="_blank" rel="noopener">PokéAPI</a>.</li>
        <li>Íconos de objetos de PokéAPI.</li>
        <li>Pokémon y sus nombres, imágenes, sprites y música pertenecen a Nintendo, Game Freak y The Pokémon Company. Este proyecto no está afiliado a ellos.</li>
      </ul>
    </div>
    <div class="fila" style="margin-top:14px"><button class="btn acento" id="ok">Volver al inicio</button></div>`);
  $("#ok").onclick = inicio;
}

// ---------- Términos y privacidad (/terms y /privacy). Los pide Discord para verificar el bot ----------
const LEGAL = {
  es: {
    terms: ["Condiciones del servicio", [
      ["Qué es Poké FC", "Poké FC (pokefc.com) es un fan game gratuito y sin fines de lucro, hecho por Bastián. No está afiliado a Nintendo, Game Freak ni The Pokémon Company, dueños de Pokémon y sus marcas."],
      ["Uso", "Puedes jugar gratis, con o sin cuenta. Úsalo de buena fe. No intentes romper el juego, hacer trampa en el ranking ni molestar a otras personas en duelos, salas o en el Discord."],
      ["Cuentas", "Puedes entrar con Google, X o Discord. Tu cuenta es tuya y eres responsable de lo que hagas con ella. Podemos borrar puntajes o cuentas que hagan trampa o abusen del servicio."],
      ["Bot de Discord", "El bot de Poké FC da roles, rangos y bienvenidas en el servidor de la comunidad y responde comandos como /ranking. Solo funciona en ese servidor."],
      ["Sin garantías", "El juego se ofrece tal cual. Puede cambiar, fallar o dejar de existir, y el avance o los puntajes se pueden perder."],
      ["Cambios", "Estas condiciones pueden cambiar. La versión vigente siempre está en esta página."],
    ]],
    privacy: ["Política de privacidad", [
      ["Qué guardamos", "Si entras con una cuenta guardamos tu id de usuario, el nombre y la foto que te entrega Google, X o Discord, tu avatar de entrenador, las cuentas que enlazaste y tu colección (partidos, copas, Pokémon usados). Si juegas la Copa del día guardamos tu nombre, foto, equipo y puntaje para el ranking público."],
      ["Partidas online", "Los duelos, la cola al azar y el Torneo LIVE guardan por un tiempo corto el nombre, la foto y el equipo de cada jugador. Se borran solos al vencer."],
      ["Discord", "Si enlazas tu Discord o entras al servidor desde la web, guardamos tu id de Discord unido a tu perfil de Poké FC para darte roles y tu rango. El bot ve tu nombre, foto y roles en el servidor, y no lee tus mensajes."],
      ["En tu dispositivo", "El juego guarda en tu navegador tus ajustes, idioma y la partida en curso."],
      ["Con quién", "No vendemos ni compartimos tus datos. No hay anuncios ni rastreadores. Usamos Firebase (Google) para la base de datos y el inicio de sesión, Cloudflare para el inicio con X y Discord y el bot, y GitHub Pages para la web."],
      ["Borrar tus datos", "Pídelo en el Discord de Poké FC o abriendo un aviso en github.com/vmbastian/pokefc/issues y borramos tu cuenta y lo asociado."],
    ]],
    volver: "Volver al inicio", fecha: "Última actualización",
  },
  en: {
    terms: ["Terms of Service", [
      ["What Poké FC is", "Poké FC (pokefc.com) is a free, non-profit fan game made by Bastián. It is not affiliated with Nintendo, Game Freak or The Pokémon Company, who own Pokémon and its trademarks."],
      ["Use", "You can play for free, with or without an account. Play in good faith. Don't try to break the game, cheat on the leaderboard or harass other people in duels, rooms or on the Discord."],
      ["Accounts", "You can sign in with Google, X or Discord. Your account is yours and you are responsible for what you do with it. We may remove scores or accounts that cheat or abuse the service."],
      ["Discord bot", "The Poké FC bot gives roles, ranks and welcomes in the community server and answers commands like /ranking. It only works in that server."],
      ["No warranty", "The game is provided as is. It may change, break or stop existing, and progress or scores may be lost."],
      ["Changes", "These terms may change. The current version is always on this page."],
    ]],
    privacy: ["Privacy Policy", [
      ["What we store", "If you sign in we store your user id, the name and picture Google, X or Discord give us, your trainer avatar, your linked accounts and your collection (matches, cups, Pokémon used). If you play the Daily Cup we store your name, picture, team and score for the public leaderboard."],
      ["Online matches", "Duels, the random queue and LIVE Tournaments store each player's name, picture and team for a short time. They are deleted automatically when they expire."],
      ["Discord", "If you link your Discord or join the server from the website, we store your Discord id linked to your Poké FC profile to give you roles and your rank. The bot sees your name, picture and roles in the server, and does not read your messages."],
      ["On your device", "The game stores your settings, language and current match in your browser."],
      ["Sharing", "We don't sell or share your data. There are no ads or trackers. We use Firebase (Google) for the database and sign-in, Cloudflare for X and Discord sign-in and the bot, and GitHub Pages for the website."],
      ["Deleting your data", "Ask on the Poké FC Discord or open an issue at github.com/vmbastian/pokefc/issues and we will delete your account and everything linked to it."],
    ]],
    volver: "Back to home", fecha: "Last updated",
  },
  pt: {
    terms: ["Termos de Serviço", [
      ["O que é o Poké FC", "Poké FC (pokefc.com) é um fan game gratuito e sem fins lucrativos, feito pelo Bastián. Não é afiliado à Nintendo, Game Freak nem The Pokémon Company, donas de Pokémon e suas marcas."],
      ["Uso", "Você pode jogar de graça, com ou sem conta. Jogue de boa-fé. Não tente quebrar o jogo, trapacear no ranking nem incomodar outras pessoas em duelos, salas ou no Discord."],
      ["Contas", "Você pode entrar com Google, X ou Discord. Sua conta é sua e você é responsável pelo que faz com ela. Podemos apagar pontuações ou contas que trapaceiem ou abusem do serviço."],
      ["Bot do Discord", "O bot do Poké FC dá cargos, ranks e boas-vindas no servidor da comunidade e responde comandos como /ranking. Só funciona nesse servidor."],
      ["Sem garantias", "O jogo é oferecido como está. Pode mudar, falhar ou deixar de existir, e o progresso ou as pontuações podem se perder."],
      ["Mudanças", "Estes termos podem mudar. A versão atual está sempre nesta página."],
    ]],
    privacy: ["Política de Privacidade", [
      ["O que guardamos", "Se você entrar com uma conta, guardamos seu id de usuário, o nome e a foto que o Google, X ou Discord nos dão, seu avatar de treinador, as contas vinculadas e sua coleção (partidas, copas, Pokémon usados). Se você jogar a Copa do dia, guardamos seu nome, foto, time e pontuação para o ranking público."],
      ["Partidas online", "Duelos, a fila aleatória e o Torneio LIVE guardam por pouco tempo o nome, a foto e o time de cada jogador. São apagados sozinhos ao vencer."],
      ["Discord", "Se você vincular seu Discord ou entrar no servidor pelo site, guardamos seu id do Discord ligado ao seu perfil do Poké FC para dar cargos e seu rank. O bot vê seu nome, foto e cargos no servidor, e não lê suas mensagens."],
      ["No seu dispositivo", "O jogo guarda no seu navegador suas configurações, idioma e a partida em andamento."],
      ["Compartilhamento", "Não vendemos nem compartilhamos seus dados. Não há anúncios nem rastreadores. Usamos Firebase (Google) para o banco de dados e o login, Cloudflare para o login com X e Discord e o bot, e GitHub Pages para o site."],
      ["Apagar seus dados", "Peça no Discord do Poké FC ou abra um aviso em github.com/vmbastian/pokefc/issues e apagamos sua conta e tudo ligado a ela."],
    ]],
    volver: "Voltar ao início", fecha: "Última atualização",
  },
};
function legal(tipo) {
  enJuego = false;
  const L = LEGAL[(document.documentElement.lang || "es").slice(0, 2)] || LEGAL.es;
  const [titulo, secciones] = L[tipo];
  const otro = tipo === "terms" ? ["privacy", L.privacy[0]] : ["terms", L.terms[0]];
  pantalla(`<div style="max-width:760px;margin:0 auto"><h2 style="text-align:center">${titulo}</h2>
    <div class="carta legal">
      ${secciones.map(([h, p]) => `<h3>${h}</h3><p>${p}</p>`).join("")}
      <p class="sub">${L.fecha} 2026-12-06 · <a href="/${otro[0]}" id="legal-otro">${otro[1]}</a></p>
    </div>
    <div class="fila" style="margin-top:14px;justify-content:center"><button class="btn acento" id="ok">${L.volver}</button></div></div>`);
  $("#legal-otro").onclick = (e) => { e.preventDefault(); ir(otro[0]); };
  $("#ok").onclick = inicio;
  scrollTo(0, 0);
}

// ---------- Mi cuenta ----------
function pintarAvatar() {
  const c = document.getElementById("cuenta"), u = NUBE.usuario();
  if (!u) return;
  c.innerHTML = `<button class="avatar-btn" id="mi-cuenta" title="Mi cuenta" aria-label="Mi cuenta">${imgEntrenador(CONFIG.entrenador || "red", `style="${encuadre(CONFIG.entrenador || "red")}"`)}</button>`;
  c.querySelector("#mi-cuenta").onclick = (ev) => { ev.stopPropagation(); menuPerfil(); };
}

// Desplegable del perfil: nombre, cuentas enlazadas y salir
async function menuPerfil() {
  const viejo = document.getElementById("menu-perfil");
  if (viejo) { viejo.remove(); return; }
  cerrarMenus();
  const u = NUBE.usuario(); if (!u) return;
  const m = document.createElement("div");
  m.id = "menu-perfil"; m.className = "menu-flot perfil";
  m.onclick = (e) => e.stopPropagation();
  document.body.appendChild(m);
  let enl = {};
  const pintar = () => {
    const google = NUBE.conGoogle() || enl.google, x = enl.x || u.uid.startsWith("x:"), discord = enl.discord || u.uid.startsWith("discord:");
    const fila = (clase, nombre, listo, k, pronto = false) => `<div class="enlace"><span class="logo-red ${clase}">${nombre}</span>
      ${listo ? `<span class="chip ok">✓</span>` : pronto ? `<span class="chip">Pronto</span>` : `<button class="btn sec" data-enlazar="${k}">Enlazar</button>`}</div>`;
    m.innerHTML = `<div class="perfil-cabeza">${imgEntrenador(CONFIG.entrenador || "red", 'class="avatar-medio"')}<div><b>${nomJ(u.displayName || "Entrenador", u.uid)}</b><small>Tu perfil</small></div></div>
      ${fila("google", "Google", google, "google")}${fila("x", "X", x, "x")}${fila("discord", "Discord", discord, "discord", !NUBE.PROVEEDORES_LISTOS.discord)}
      <button class="btn sec" id="p-editar">Editar nombre y avatar</button>
      <button class="btn sec" id="p-salir">Cerrar sesión</button>`;
    m.querySelectorAll("[data-enlazar]").forEach((b) => (b.onclick = async () => {
      if (b.dataset.enlazar === "google") {
        try { await NUBE.enlazarGoogle(); enl.google = true; pintar(); }
        catch (e) { alert(e.code === "auth/credential-already-in-use" ? "Esa cuenta de Google ya tiene su propio perfil en Poké FC." : "No se pudo enlazar Google."); }
      } else NUBE.enlazarCon(b.dataset.enlazar);
    }));
    m.querySelector("#p-editar").onclick = async () => {
      if (sePierde() && !(await confirmar("¿Ir a tu perfil? Se pierde la partida en curso."))) return;
      m.remove(); ir("account");
    };
    m.querySelector("#p-salir").onclick = async () => { m.remove(); await NUBE.salir(); inicio(); };
  };
  pintar();
  try { enl = (await NUBE.bajarPerfil()).enlaces || {}; if (document.body.contains(m)) pintar(); } catch (e) { /* sin conexión */ }
}

async function miCuenta() {
  const u = NUBE.usuario();
  if (!u) { menuEntrar(); return; }
  let perfil = {};
  try { perfil = await NUBE.bajarPerfil(); } catch (e) { /* sin conexión */ }
  const enl = perfil.enlaces || {};
  const google = NUBE.conGoogle() || enl.google, x = enl.x || u.uid.startsWith("x:"), discord = enl.discord || u.uid.startsWith("discord:");
  const fila = (clase, nombre, listo, accion, pronto = false) => `<div class="enlace">
    <span class="logo-red ${clase}">${nombre}</span>
    ${listo ? `<span class="chip ok">✓ Enlazada</span>` : pronto ? `<span class="chip">Pronto</span>` : `<button class="btn sec" data-enlazar="${accion}">Enlazar</button>`}</div>`;
  const av = CONFIG.entrenador || "red";
  pantalla(`<h2>Mi cuenta</h2>
    <div class="carta cuenta-carta">
      <div class="cuenta-cabeza">${imgEntrenador(av, 'class="avatar-grande"')}
        <div style="flex:1;min-width:0"><label for="nom-ent">Nombre de entrenador</label>
          <div class="fila" style="flex-wrap:nowrap"><input type="text" id="nom-ent" maxlength="20" value="${esc(u.displayName || "")}">
          <button class="btn acento" id="guardar-nom">Guardar</button></div>
          <p class="sub" id="nom-aviso" style="margin:6px 0 0">Es el nombre que sale en el ranking.</p></div></div>
      <h3 style="margin-top:18px">Tu club</h3><p class="sub">El nombre que viene puesto en cada draft. Igual lo puedes cambiar en cada partida.</p>
    <div class="fila" style="flex-wrap:nowrap;max-width:520px"><input type="text" id="nom-club" maxlength="22" value="${esc(CONFIG.club || "Atlético Paleta")}"><button class="btn acento" id="guardar-club">Guardar</button></div>
    <p class="sub" id="club-ok" style="margin:6px 0 0"></p>
    <h3 style="margin-top:18px">💬 Nombre de color</h3>
    <p class="sub">Recompensa por estar en el Discord de Poké FC. Tu nombre sale de este color en el Torneo LIVE y en los rankings.</p>
    <div class="color-elige" id="color-elige"></div>
    <p class="sub" id="color-msg" style="margin:6px 0 0"></p>
    <h3 style="margin-top:18px">Cuentas enlazadas</h3>
      <p class="sub">Entra con cualquiera de ellas y llegas al mismo perfil, con tu colección.</p>
      ${fila("google", "Google", google, "google")}
      ${fila("x", "X", x, "x")}
      ${fila("discord", "Discord", discord, "discord", !NUBE.PROVEEDORES_LISTOS.discord)}
    </div>
    <h3 style="margin-top:18px">Tu avatar</h3><p class="sub">Sale arriba, en tu banca como DT y en el ranking.</p>
    ${selectorAvatarHTML(av)}
    <div class="fila" style="margin-top:18px"><button class="btn sec" id="salir">Cerrar sesión</button></div>`);
  $("#guardar-nom").onclick = async () => {
    const n = $("#nom-ent").value.trim().replace(/\s+/g, " ").slice(0, 20);
    const malo = nickInvalido(n);
    $("#nom-aviso").textContent = malo || "Es el nombre que sale en el ranking.";
    if (malo) return;
    try { await NUBE.cambiarNombre(n); $("#guardar-nom").textContent = "✓ Guardado"; } catch (e) { alert("No se pudo guardar el nombre."); }
  };
  activarSelectorAvatar(() => { const g = $(".avatar-grande"); if (g) g.src = urlEntrenador(CONFIG.entrenador); });
  $$("[data-enlazar]").forEach((b) => (b.onclick = async () => {
    const p = b.dataset.enlazar;
    if (p === "google") {
      try { await NUBE.enlazarGoogle(); miCuenta(); }
      catch (e) {
        alert(e.code === "auth/credential-already-in-use" ? "Esa cuenta de Google ya tiene su propio perfil en Poké FC." : "No se pudo enlazar Google.");
      }
    } else NUBE.enlazarCon(p);
  }));
  $("#salir").onclick = async () => { await NUBE.salir(); inicio(); };
  pintarColores(u);
}
// Elegir el nombre de color. El Worker revisa que la persona esté en el Discord antes de guardarlo.
async function pintarColores(u) {
  const caja = $("#color-elige"), msg = $("#color-msg");
  if (!caja) return;
  await Promise.all([NUBE.cargarColores(), NUBE.revisarDevs([u.uid])]);
  const dev = !!NUBE.rolEquipo(u.uid);   // dev o árbitro, puede elegir degradados
  const punto = (c, actual) => `<button class="color-punto ${!c ? "sin" : NUBE.DEGRADADOS_DEV.includes(c) ? `dg nd-${c}` : `nc-${c}`} ${c === actual ? "on" : ""}" data-color="${c}" title="${c ? c[0].toUpperCase() + c.slice(1) : "Sin color"}" aria-label="${c || "Sin color"}"></button>`;
  const pintar = () => {
    const actual = NUBE.colorDe(u.uid);
    caja.innerHTML = `<span class="color-vista">${nomJ(u.displayName || "Entrenador", u.uid)}</span>
      <div class="color-puntos">${["", ...NUBE.COLORES_NOMBRE].map((c) => punto(c, actual)).join("")}${dev ? `<span class="color-sep"></span>${NUBE.DEGRADADOS_DEV.map((c) => punto(c, actual)).join("")}` : ""}</div>`;
    caja.querySelectorAll("[data-color]").forEach((b) => (b.onclick = async () => {
      const c = b.dataset.color;
      if (c === NUBE.colorDe(u.uid)) return;
      msg.textContent = "Revisando…";
      try {
        const r = await NUBE.elegirColor(c);
        if (r.ok) { msg.textContent = c ? "✓ Listo. Así te ven los demás." : "Volviste al color normal."; pintar(); return; }
        msg.innerHTML = `${r.falta === "unirse" ? "Primero entra al Discord de Poké FC." : "Entra al Discord desde aquí para que reconozcamos tu cuenta."} <a href="${DISCORD}" target="_blank" rel="noopener">Entrar al Discord</a>. Después vuelve y elige tu color.`;
      } catch (e) { msg.textContent = "No se pudo guardar el color. Inténtalo de nuevo."; }
    }));
  };
  pintar();
}

// Compartir en X. Abre la ventana de publicar con el texto listo, la persona decide si lo publica.
// Botón de compartir. Guarda el equipo y el resumen, y al tocarlo arma la imagen.
const PARA_COMPARTIR = new Map();
const enlaceX = (texto, eq = null, titulo = "", lineas = []) => {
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
async function compartirTexto(texto, boton, listo = "¡Copiado!") {
  const movil = matchMedia("(pointer:coarse)").matches;
  try {
    if (movil && navigator.share) { await navigator.share({ text: texto }); return; }
    await navigator.clipboard.writeText(texto);
  } catch (e) { if (e?.name === "AbortError") return; }
  if (boton) { const antes = boton.innerHTML; boton.textContent = listo; setTimeout(() => { if (boton.isConnected) boton.innerHTML = antes; }, 2200); }
}
// Racha de la Copa del día
const rachaDia = () => COL.racha(COL.cargar(), fechaCopaDia());
// Resultado de la Copa del día para pegar en un grupo. Un cuadrito por partido de la llave.
function textoCopaDia(fecha, h) {
  const r = h.r || "", { n } = rachaDia();
  const cuadros = r ? RONDAS.map((_, i) => ({ G: "🟩", P: "🟨", L: "🟥" })[r[i]] || "⬛").join("") : "";
  const hasta = h.ronda > RONDAS.length ? "🏆 Campeón" : h.ronda ? `Hasta ${RONDAS[h.ronda - 1][0].toLowerCase()}` : "";
  return [`Poké FC ⚽ Copa del día ${fecha}`, [hasta, `${h.puntaje} pts`].filter(Boolean).join(" · "), cuadros, n > 1 ? `🔥 ${n} días seguidos` : "", "pokefc.com/daycup"]
    .filter(Boolean).join("\n");
}
// Los demás siempre se ven con su entrenador. Resultados antiguos con foto de Google o Discord salen con el entrenador por defecto.
const soloEntrenador = (u) => (!u || String(u).includes("/sprites/trainers/") ? u : urlEntrenador("red"));
// Hasta dónde llegó en la llave (ronda 6 = ganó la final)
const ETAPA_COPA = ["", "Primera ronda", "Octavos de final", "Cuartos de final", "Semifinalista", "Finalista", "🏆 Campeón"];
const botonResultadoDia = (fecha) => `<button class="btn acento" data-res-dia="${fecha}">📋 Copiar resultado</button>`;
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
const botonReto = (eq, texto = "⚔️ Retar a un amigo") => {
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
function leerReto() {
  try {
    const h = (`${location.hash}&${HASH_INICIAL}`.match(/[#&]r=([^&]+)/) || [])[1] || "";
    history.replaceState({ r: "challenge", n: prof }, "", `/challenge#r=${h}`);   // al recargar sigue el mismo reto
    const d = JSON.parse(deB64(h));
    const eq = equipoDesdeCorta(d.a, String(d.n || "Rival").slice(0, 30));
    if (!eq || eq.casillas.some((c) => !c.jug)) return null;
    eq.entrenador = String(d.e || "red"); eq.dt = nombreAvatar(eq.entrenador);
    if (colorValido(d.c)) eq.color = d.c;
    if (eq.casillas[d.k]?.jug) eq.capitan = d.k;
    return { eq, jugador: String(d.j || "").slice(0, 20), semilla: `reto-${d.s}-${d.a}` };
  } catch (e) { return null; }
}
async function reto() {
  const r = leerReto();
  if (!r) {
    pantalla(`<div class="centrado"><div class="aviso">Este link de reto no funciona. Pide que te lo manden de nuevo.</div><div class="fila"><button class="btn" id="volver">Volver al inicio</button></div></div>`);
    $("#volver").onclick = inicio; return;
  }
  const quien = r.jugador ? esc(r.jugador) : "Un amigo";
  const acepta = await new Promise((ok) => {
    pantalla(`<div class="centrado reto"><h2>⚔️ ${quien} te reta</h2>
      <p class="sub">Arma tu once y juega contra <b>${esc(r.eq.nombre)}</b>. Es al tiro, no hace falta que esté conectado.</p>
      <div class="alin-rk reto-cancha">${canchaHTML(r.eq)}</div>
      <div class="fila"><button class="btn acento" id="si">Aceptar el reto</button><button class="btn sec" id="no">Volver</button></div></div>`);
    $("#si").onclick = () => ok(true); $("#no").onclick = () => ok(false);
  });
  if (!acepta) return inicio();
  const rng = new Azar();
  const { nombre, formacion } = await armarEquipo(`Reto contra ${r.eq.nombre}`);
  const eq = miEntrenador(nuevoEquipo(nombre, formacion));
  await draftCompletoUI(eq, new Set(), () => rng);
  await prePartido(eq, r.eq, { titulo: `Reto de ${quien}` });
  // La semilla sale del link y de tu equipo: el mismo once contra el mismo reto da el mismo partido
  const res = simular(eq, r.eq, derivar(r.semilla, alineacionCorta(eq)));
  const col = COL.cargar();
  const nuevas = [...COL.registrarEquipo(col, eq), ...COL.registrarPartido(col, res, "A")];
  COL.guardar(col);
  const [ga, gb] = res.goles;
  await verPartido(res, eq, r.eq, { titulo: "Reto", extraFinal: insigniasHTML(nuevas)
    + `<div class="fila reto-fin">${botonReto(eq, "⚔️ Retar de vuelta")}${enlaceX(`${eq.nombre} ${ga} - ${gb} ${r.eq.nombre} · reto en Poké FC ⚽`, eq, "Reto", [`${eq.nombre} ${ga} - ${gb} ${r.eq.nombre}`])}</div>` });
  inicio();
}

// Jugar con amigos. Crea una sala de Torneo LIVE con todo por defecto y deja el link listo para mandar.
async function salaAmigos() {
  if (!NUBE.nubeActiva()) return pantalla(`<div class="aviso">El juego online no está disponible ahora.</div>`);
  const ok = await sesionParaSala("Jugar con amigos", true);
  if (ok === "codigo") return torneoLive();
  if (!ok) return;
  pantalla(`<div class="centrado"><h2>Jugar con amigos</h2><p class="sub">Armando tu sala…</p></div>`);
  try {
    const codigo = await NUBE.crearTorneo("vidas", { foto2: urlEntrenador(CONFIG.entrenador || "red") });
    torneoOnline(codigo, { rapida: true });
  } catch (e) {
    pantalla(`<div class="centrado"><div class="aviso">No se pudo crear la sala. Prueba de nuevo.</div><div class="fila"><button class="btn" id="volver">Volver</button></div></div>`);
    $("#volver").onclick = inicio;
  }
}

// ---------- Arranque ----------
// Ajustes rápidos en un desplegable bajo la ruedita. Lo demás (sprites, avatar) sigue en la página de Ajustes.
document.getElementById("ir-ajustes").onclick = (ev) => {
  ev.stopPropagation();
  const viejo = document.getElementById("menu-ajustes");
  if (viejo) { viejo.remove(); return; }
  cerrarMenus();
  const m = document.createElement("div");
  m.id = "menu-ajustes"; m.className = "menu-flot";
  const opc = (id, valor, ops) => `<select id="${id}">${ops.map(([k, t]) => `<option value="${k}" ${String(valor) === String(k) ? "selected" : ""}>${t}</option>`).join("")}</select>`;
  m.innerHTML = `<label>Relato</label>${opc("m-detalle", CONFIG.detalle, [["resumen", "Resumen"], ["completo", "Completo, minuto a minuto"], ["goles", "Solo goles"]])}
    <label>Velocidad</label>${opc("m-vel", CONFIG.velocidad, [[1, "Normal"], [2, "Rápida"], [4, "Muy rápida"]])}
    <button class="btn sec" id="m-mas">Más ajustes</button>`;
  document.body.appendChild(m);
  m.onclick = (e) => e.stopPropagation();
  m.querySelector("#m-detalle").onchange = (e) => { CONFIG.detalle = e.target.value; guardarConfig(); };
  m.querySelector("#m-vel").onchange = (e) => { CONFIG.velocidad = +e.target.value; guardarConfig(); $$("[data-v]").forEach((x) => x.classList.toggle("on", +x.dataset.v === CONFIG.velocidad)); };
  m.querySelector("#m-mas").onclick = async () => {
    if (sePierde() && !(await confirmar("¿Ir a ajustes? Se pierde la partida en curso."))) return;
    m.remove(); ir("settings");
  };
};
// Idioma. Por ahora solo español. El inglés llega cuando estén las traducciones.
// Banderas en SVG, porque Windows no dibuja los emojis de bandera.
const BANDERA = {
  es: `<svg viewBox="0 0 30 20" class="flag"><rect width="30" height="20" fill="#c60b1e"/><rect y="5" width="30" height="10" fill="#ffc400"/></svg>`,
  br: `<svg viewBox="0 0 30 20" class="flag"><rect width="30" height="20" fill="#009c3b"/><polygon points="15,2.5 27.5,10 15,17.5 2.5,10" fill="#ffdf00"/><circle cx="15" cy="10" r="4.4" fill="#002776"/></svg>`,
  mx: `<svg viewBox="0 0 30 20" class="flag"><rect width="10" height="20" fill="#006847"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#ce1126"/><circle cx="15" cy="10" r="2.6" fill="#8c5a2b"/></svg>`,
  en: `<svg viewBox="0 0 30 20" class="flag"><rect width="30" height="20" fill="#fff"/><rect y="0.00" width="30" height="1.54" fill="#b22234"/><rect y="3.08" width="30" height="1.54" fill="#b22234"/><rect y="6.15" width="30" height="1.54" fill="#b22234"/><rect y="9.23" width="30" height="1.54" fill="#b22234"/><rect y="12.31" width="30" height="1.54" fill="#b22234"/><rect y="15.38" width="30" height="1.54" fill="#b22234"/><rect y="18.46" width="30" height="1.54" fill="#b22234"/><rect width="12" height="10.77" fill="#3c3b6e"/></svg>`,
};
// Idiomas traducidos con IA: muestran un aviso pidiendo revisores
const DISCORD = "https://discord.gg/qGCtRj6CcD";
const TRADUCIDO_CON_IA = ["en-US", "pt-BR"];
const IDIOMAS = [["es-ES", BANDERA.es, "Español (España)"], ["es-MX", BANDERA.mx, "Español (Latinoamérica)"], ["en-US", BANDERA.en, "English (US)"], ["pt-BR", BANDERA.br, "Português (Brasil)"]];
if (!IDIOMAS.some(([k]) => k === CONFIG.idioma)) CONFIG.idioma = { es: "es-ES", "es-419": "es-MX", en: "en-US" }[CONFIG.idioma] || "es-ES";
function pintarBandera() {
  const b = document.getElementById("ir-idioma");
  b.innerHTML = (IDIOMAS.find(([k]) => k === CONFIG.idioma) || IDIOMAS[0])[1];
}
document.getElementById("ir-idioma").onclick = (ev) => {
  ev.stopPropagation();
  const viejo = document.getElementById("menu-idioma");
  if (viejo) { viejo.remove(); return; }
  cerrarMenus();
  const m = document.createElement("div");
  m.id = "menu-idioma"; m.className = "menu-flot";
  m.innerHTML = IDIOMAS.map(([k, f, n, pronto]) => `<button class="idioma ${CONFIG.idioma === k ? "on" : ""}" data-l="${k}" ${pronto ? "disabled" : ""}>${f} ${n}${pronto ? " <small>pronto</small>" : ""}</button>`).join("")
    + `<a class="idioma-ayuda" href="${DISCORD}" target="_blank" rel="noopener">🌐 ¿Nos ayudas a traducir?</a>`;
  document.body.appendChild(m);
  m.onclick = (e) => e.stopPropagation();
  m.querySelectorAll("[data-l]").forEach((b) => (b.onclick = () => {
    if (CONFIG.idioma === b.dataset.l) { m.remove(); return; }
    CONFIG.idioma = b.dataset.l; guardarConfig(); location.reload();
  }));
};
// Botón de música en el encabezado
const ICONO_SON = (on) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#fff"/>${on
  ? `<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>`
  : `<path d="M16 9l5 6M21 9l-5 6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`}</svg>`;
// Barra de volumen siempre visible al lado del parlante
const volHead = document.getElementById("vol-head");
volHead.value = CONFIG.vol;
// Mover la barra a 0 cuenta como silencio, subirla de nuevo vuelve a sonar
function ponerVolumen(v) {
  CONFIG.vol = v; MUS.volumen(v);
  if (CONFIG.mudo && v > 0) { CONFIG.mudo = false; MUS.silenciar(false); }
  guardarConfig(); volHead.value = v;
  const r = document.getElementById("r-vol"); if (r) { r.value = v; document.getElementById("r-pct").textContent = `${Math.round(v * 100)}%`; }
  pintarSonido();
}
volHead.oninput = () => ponerVolumen(+volHead.value);
function pintarSonido() {
  const b = document.getElementById("ir-sonido");
  const on = !CONFIG.mudo && CONFIG.vol > 0;
  b.innerHTML = ICO.son(on);
  b.title = on ? "Silenciar música" : "Activar música";
  const r = document.getElementById("r-mute");
  if (r) { r.innerHTML = ICO.son(on); r.classList.toggle("off", !on); }
}
// Íconos del reproductor (dibujados a mano en SVG, todos del mismo estilo)
const ICO = {
  ant: `<svg viewBox="0 0 24 24"><rect x="5" y="6" width="2.6" height="12" rx="1"/><path d="M19 6.8v10.4a1 1 0 0 1-1.5.86L9.2 13a1.2 1.2 0 0 1 0-2l8.3-5.06A1 1 0 0 1 19 6.8z"/></svg>`,
  sig: `<svg viewBox="0 0 24 24"><rect x="16.4" y="6" width="2.6" height="12" rx="1"/><path d="M5 6.8v10.4a1 1 0 0 0 1.5.86L14.8 13a1.2 1.2 0 0 0 0-2L6.5 5.94A1 1 0 0 0 5 6.8z"/></svg>`,
  play: `<svg viewBox="0 0 24 24"><path d="M8 5.6v12.8a1.2 1.2 0 0 0 1.8 1l10-6.4a1.2 1.2 0 0 0 0-2l-10-6.4A1.2 1.2 0 0 0 8 5.6z"/></svg>`,
  pausa: `<svg viewBox="0 0 24 24"><rect x="6.5" y="5" width="4" height="14" rx="1.3"/><rect x="13.5" y="5" width="4" height="14" rx="1.3"/></svg>`,
  azar: `<svg viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h3.5c2.5 0 3.8 1.2 5.5 5s3 5 5.5 5H20"/><path d="M3 17h3.5c1.5 0 2.5-.5 3.4-1.6M14.1 8.6C15 7.5 16 7 17.5 7H20"/><path d="M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5"/></svg>`,
  bucle: `<svg viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12V10a3 3 0 0 1 3-3h12"/><path d="m16 4 3 3-3 3"/><path d="M20 12v2a3 3 0 0 1-3 3H5"/><path d="m8 20-3-3 3-3"/></svg>`,
  son: (on) => `<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/>${on ? `<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" fill="none" stroke-width="2" stroke-linecap="round"/>` : `<path d="m15.5 9.5 5 5m0-5-5 5" fill="none" stroke-width="2" stroke-linecap="round"/>`}</svg>`,
};

// Reproductor en un desplegable bajo el parlante
document.getElementById("ir-sonido").onclick = (ev) => {
  ev.stopPropagation();
  const viejo = document.getElementById("menu-musica");
  if (viejo) { viejo.remove(); return; }
  cerrarMenus();
  const m = document.createElement("div");
  m.id = "menu-musica"; m.className = "menu-flot reproductor";
  const grupos = [...new Set(MUS.PISTAS.map(([g]) => g))];
  const pintar = () => {
    const e = MUS.estado();
    m.innerHTML = `<div class="vol-fila"><button id="r-mute" class="ico-btn chico ${CONFIG.mudo || !CONFIG.vol ? "off" : ""}" aria-label="Silenciar">${ICO.son(!CONFIG.mudo && CONFIG.vol > 0)}</button><input type="range" id="r-vol" min="0" max="1" step="0.05" value="${CONFIG.vol}" aria-label="Volumen"><span id="r-pct">${Math.round(CONFIG.vol * 100)}%</span></div>
      <div class="rep-ahora"><small>${CONFIG.mudo ? "En pausa · " : ""}${e.manual ? "Elegida por ti" : "Automática según el juego"}</small><b>${esc(e.titulo)}</b></div>
      <div class="rep-botones"><button id="r-azar" class="ico-btn ${MUS.modos().aleatorio ? "on" : ""}" aria-label="Aleatorio" title="Aleatorio">${ICO.azar}</button>
        <button id="r-ant" class="ico-btn" aria-label="Anterior">${ICO.ant}</button>
        <button id="r-play" class="ico-btn grande" aria-label="${CONFIG.mudo ? "Reproducir" : "Pausar"}">${CONFIG.mudo ? ICO.play : ICO.pausa}</button>
        <button id="r-sig" class="ico-btn" aria-label="Siguiente">${ICO.sig}</button>
        <button id="r-bucle" class="ico-btn ${MUS.modos().bucle ? "on" : ""}" aria-label="Repetir canción" title="Repetir canción">${ICO.bucle}</button></div>
      <select id="r-lista" aria-label="Elegir canción"><option value="">Automática según el juego</option>
        ${grupos.map((g) => `<optgroup label="${g}">${MUS.PISTAS.filter(([x]) => x === g).map(([, n, t]) => `<option value="${n}" ${e.manual && e.sonando === n ? "selected" : ""}>${esc(t)}</option>`).join("")}</optgroup>`).join("")}</select>`;
    m.querySelector("#r-vol").oninput = (e2) => ponerVolumen(+e2.target.value);
    m.querySelector("#r-sig").onclick = () => MUS.siguiente(1);
    const alternar = () => {
      CONFIG.mudo = !CONFIG.mudo;
      if (!CONFIG.mudo && CONFIG.vol === 0) { CONFIG.vol = 0.3; MUS.volumen(0.3); volHead.value = 0.3; const r = document.getElementById("r-vol"); if (r) { r.value = 0.3; document.getElementById("r-pct").textContent = "30%"; } }
      guardarConfig(); MUS.silenciar(CONFIG.mudo); pintarSonido(); pintar();
    };
    m.querySelector("#r-play").onclick = alternar;
    m.querySelector("#r-mute").onclick = alternar;
    m.querySelector("#r-azar").onclick = () => MUS.modoAleatorio(!MUS.modos().aleatorio);
    m.querySelector("#r-bucle").onclick = () => MUS.modoBucle(!MUS.modos().bucle);
    m.querySelector("#r-ant").onclick = () => MUS.siguiente(-1);
    m.querySelector("#r-lista").onchange = (e2) => { if (e2.target.value) MUS.elegir(e2.target.value); else MUS.automatico(); };
  };
  pintar();
  MUS.enCambio(() => { if (document.body.contains(m)) pintar(); });
  document.body.appendChild(m);
  m.onclick = (e) => e.stopPropagation();
};
MUS.configurar({ volumen: CONFIG.vol, silencio: !!CONFIG.mudo });
pintarSonido();
function cerrarMenus() { document.querySelectorAll(".menu-flot").forEach((x) => x.remove()); }
document.addEventListener("click", cerrarMenus);
pintarBandera();
// Clic con rueda, Ctrl o Shift en links internos: el navegador los abre en otra pestaña
const clicNormal = (e) => !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button);
document.getElementById("ver-creditos").onclick = async (e) => {
  if (!clicNormal(e)) return;
  e.preventDefault();
  if (sePierde() && !(await confirmar("¿Ver los créditos? Se pierde la partida en curso."))) return;
  ir("credits");
};
for (const [id, r] of [["ver-terminos", "terms"], ["ver-privacidad", "privacy"]]) document.getElementById(id).onclick = async (e) => {
  if (!clicNormal(e)) return;
  e.preventDefault();
  if (sePierde() && !(await confirmar("¿Salir? Se pierde la partida en curso."))) return;
  ir(r);
};
document.getElementById("ir-inicio").onclick = async (e) => {
  if (!clicNormal(e)) return;
  e.preventDefault();
  if (sePierde() && !(await confirmar("¿Salir al inicio? Se pierde la partida en curso."))) return;
  inicio();
};
(async () => {
  try { await cargarIdioma(CONFIG.idioma); vigilarIdioma(); } catch (e) { console.log("idioma", e); }
  favicon();
  document.getElementById("logo-head").innerHTML = logoHTML(ballAlAzar());
  pantalla("");
  const pantallaCarga = cargando({ ms: 60000, k: "poke" });
  const minimo = new Promise((r) => setTimeout(r, 1500));
  try {
    activarRetratos(CONFIG.retratos);
    const [datos] = await Promise.all([fetch("data/pokemon.json?v=202612100512").then((r) => r.json()), cargarRetratos()]);
    await minimo; pantallaCarga.cerrar();
    ESTILOS = datos.estilos;
    POR_ID = new Map(datos.pokemon.map((p) => [p.id, p]));
    POOL = datos.pokemon.filter((p) => !p.base); COL.fijarTotalDex(POOL.length);   // las formas (Rotom Calor...) no salen solas: se eligen desde su Pokémon base
    const destinos = new Set(POOL.flatMap((p) => p.evo || []));
    PREVIA = new Map(POOL.flatMap((p) => (p.evo || []).map((h) => [h, p.id])));
    for (const p of POOL) p.bebe = !!p.evo && !destinos.has(p.id);   // primera etapa evolutiva
    // El inicio queda siempre como primer paso del historial, aunque se entre directo a /daycup
    const viejaSala = (location.hash.match(/^#sala=([A-Z0-9]{5})$/) || [])[1];
    rutaInicial = viejaSala ? `room/${viejaSala}` : decodeURIComponent(location.pathname).replace(/^\/+|\/+$/g, "");
    history.replaceState({ r: "", n: 0 }, "", "/" + (viejaSala ? "" : location.hash));
    inicio();
    if (rutaInicial && !/^(room\/|live\/[A-Z0-9]{5}$|account$|friends$)/.test(rutaInicial)) ir(rutaInicial);
    else if (!rutaInicial && PRIMERA_VEZ && !CONFIG.guia && !location.hash) bienvenida();
  } catch (e) {
    pantallaCarga.cerrar();
    pantalla(`<div class="aviso">No se pudieron cargar los datos. Recarga la página.</div>`);
    return;
  }
  // Cuentas (solo si Firebase está configurado)
  const cuenta = document.getElementById("cuenta");
  let subida = null;
  COL.enGuardar((c) => {
    if (!NUBE.usuario()) return;
    clearTimeout(subida);
    subida = setTimeout(() => NUBE.subirColeccion(c).catch(() => {}), 1500);
  });
  // Sala (/room/CODIGO) y cuenta: se abren cuando la sesión esté lista
  if (/^(room\/|live\/[A-Z0-9]{5}$|account$|friends$)/.test(rutaInicial)) {
    let intentos = 0;
    const abrir = () => { if (NUBE.sesion() || ++intentos >= 20) ir(rutaInicial); else setTimeout(abrir, 300); };
    setTimeout(abrir, 600);
  }
  // Los links a Discord pasan por el Worker para entrar al servidor con roles (idioma, jugador y rango)
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.('a[href^="https://discord.gg/"]');
    if (!a || !NUBE.UNIRSE_LISTO || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault();
    const l = (document.documentElement.lang || "es").slice(0, 2);
    NUBE.unirseDiscord(["es", "en", "pt"].includes(l) ? l : "es").catch(() => window.open(a.href, "pfc_discord"));
  });
  // Vuelta del inicio de sesión con X o Discord (el token viene en el # y no sale del navegador)
  let vueltaLogin = null;
  if (location.hash.startsWith("#login=")) {
    try { vueltaLogin = JSON.parse(decodeURIComponent(location.hash.slice(7))); } catch (e) { /* nada */ }
    history.replaceState(null, "", location.pathname + location.search);
  }
  try {
    // Los demás ven siempre tu entrenador. Ya no se elige la foto de Google, Discord o X (2026-12-07).
    NUBE.fijarFoto(() => ({ foto: "", dt: urlEntrenador(CONFIG.entrenador || "red") }));
    await NUBE.iniciarNube(async (u) => {
      if (u && document.getElementById("d-pide-cuenta")) abrirRuta(history.state?.r || "duel");
      if (!u) {
        cuenta.innerHTML = `<button class="btn acento" id="entrar">Iniciar sesión</button>`;
        cuenta.querySelector("#entrar").onclick = menuEntrar;
        return;
      }
      pintarAvatar();
      try {
        const perfil = await NUBE.bajarPerfil();
        if (perfil.avatar && perfil.avatar !== CONFIG.entrenador) { CONFIG.entrenador = perfil.avatar; guardarConfig(); pintarAvatar(); }
        else if (!perfil.avatar) NUBE.guardarPerfil({ avatar: CONFIG.entrenador || "red" }).catch(() => {});
        if (!perfil.nick) pedirNick();
        if (NUBE.conGoogle() && !perfil.enlaces?.google) NUBE.guardarPerfil({ enlaces: { google: true } }).catch(() => {});
      } catch (e) { /* nada */ }
      try {
        const nube = await NUBE.bajarColeccion();
        const junta = COL.fusionar(COL.cargar(), nube);
        COL.guardar(junta);
      } catch (e) { /* sin conexión: se sincroniza la próxima vez */ }
    });
    NUBE.presencia(); pintarConectados();   // contador de conectados del inicio
    if (vueltaLogin?.t) {
      await NUBE.entrarConToken(vueltaLogin).catch((e) => alert("No se pudo iniciar sesión. " + (e.code || "")));
      if (vueltaLogin.enl) miCuenta();
      let volver = null;
      try { volver = sessionStorage.getItem("pfc_volver"); sessionStorage.removeItem("pfc_volver"); } catch (e) { /* nada */ }
      if (!vueltaLogin.enl && volver && volver !== "/") ir(volver.replace(/^\/+/, ""));
    }
    else if (vueltaLogin?.error && vueltaLogin.error !== "cancelado") alert("No se pudo iniciar sesión. " + vueltaLogin.error);
  } catch (e) { /* Firebase no disponible: el juego sigue sin cuentas */ }
})();
