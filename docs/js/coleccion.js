// Colección. Lo único que se acumula entre partidas; se guarda en este navegador y no da ventaja en la cancha.
import { esGrosero } from "./filtro.js?v=202612202342";
const CLAVE = "p11_coleccion";

// Cada insignia es un guiño a un objeto de los juegos (el tercer valor es su sprite de PokéAPI)
export const INSIGNIAS = {
  primer_triunfo: ["Primer triunfo", "Gana tu primer partido.", "poke-ball", "Poké Ball"],
  goleada: ["Goleada", "Gana por 4 goles o más.", "choice-band", "Cinta Elección"],
  valla_invicta: ["Valla invicta", "Gana sin recibir goles.", "rocky-helmet", "Casco Dentado"],
  hat_trick: ["Hat-trick", "Un jugador tuyo hace 3 goles en un partido.", "kings-rock", "Roca del Rey"],
  remontada: ["Remontada", "Gana un partido que ibas perdiendo.", "focus-sash", "Banda Focus"],
  critico: ["Golpe crítico", "Marca un gol de crítico.", "scope-lens", "Periscopio"],
  brillo: ["Variocolor", "Ten un Pokémon variocolor en tu equipo.", "shiny-charm", "Amuleto Iris"],
  gol_shiny: ["Gol de otro color", "Que un shiny tuyo haga un gol.", "star-piece", "Trozo Estrella"],
  heroe_banca: ["Héroe de la banca", "Que un suplente tuyo haga un gol.", "quick-claw", "Garra Rápida"],
  nervios_acero: ["Nervios de acero", "Gana una tanda de penales.", "metal-coat", "Revestimiento Metálico"],
  leyenda: ["Leyenda", "Ten un legendario en tu equipo.", "rainbow-wing", "Ala Arcoíris"],
  evolucion: ["Cantera", "Haz evolucionar a un canterano.", "rare-candy", "Caramelo Raro"],
  campeon: ["Campeón", "Gana una Copa.", "relic-crown", "Corona Reliquia"],
  liga_bebe: ["Guardería campeona", "Gana la Liga Bebé.", "oval-charm", "Amuleto Oval"],
  copa_perfecta: ["Copa perfecta", "Gana una Copa sin llegar nunca a penales.", "expert-belt", "Cinta Experto"],
  coleccionista: ["Coleccionista", "Registra 100 Pokémon en tu Pokédex.", "ultra-ball", "Ultra Ball"],
  maestro: ["Maestro Pokémon", "Registra 500 Pokémon en tu Pokédex.", "master-ball", "Master Ball"],
  // Las difíciles
  duelista: ["Duelista", "Gana tu primer duelo online contra otra persona.", "linking-cord", "Cordón Unión"],
  rey_live: ["Rey del LIVE", "Gana un Torneo LIVE.", "gold-bottle-cap", "Chapa Dorada"],
  sol_del_dia: ["Sol del día", "Gana la Copa del día.", "sun-stone", "Piedra Solar"],
  racha_7: ["Semana de copas", "Juega la Copa del día 7 días seguidos.", "soothe-bell", "Cascabel Alivio"],
  racha_30: ["Mes de copas", "Juega la Copa del día 30 días seguidos.", "shell-bell", "Campana Concha"],
  poker: ["Póker", "Un jugador tuyo hace 4 goles en un partido.", "life-orb", "Vidasfera"],
  paliza: ["Paliza", "Gana por 7 goles o más.", "razor-claw", "Garra Afilada"],
  centenario: ["Centenario", "Gana 100 partidos.", "lucky-egg", "Huevo Suerte"],
  veterano: ["Veterano", "Juega 500 partidos.", "exp-share", "Repartir Experiencia"],
  artillero: ["Artillero", "Marca 500 goles en total.", "power-anklet", "Franja Recia"],
  muralla: ["Muralla", "Gana una Copa sin recibir ni un gol.", "assault-vest", "Chaleco Asalto"],
  cazador_brillos: ["Cazador de brillos", "Consigue 10 Pokémon variocolor.", "comet-shard", "Fragmento Cometa"],
  panteon: ["Panteón", "Ten 5 legendarios en un mismo equipo.", "adamant-orb", "Diamansfera"],
  pokedex_completa: ["Pokédex completa", "Registra a todos los Pokémon.", "sacred-ash", "Ceniza Sagrada"],
};

export let TOTAL_DEX = 1025;   // la app lo ajusta a los Pokémon que hay en el juego
export const fijarTotalDex = (n) => { TOTAL_DEX = n; };
const hoy = () => new Date().toISOString().slice(0, 10);

export function cargar() {
  try {
    const c = JSON.parse(localStorage.getItem(CLAVE));
    if (c) return c;
  } catch (e) { /* sin almacenamiento disponible */ }
  return { pokedex: [], shinies: [], insignias: {}, partidos: 0, victorias: 0, goles: 0, copas: 0, mejorCopa: 0 };
}
// La app puede engancharse aquí para subir la colección a la nube
let alGuardar = null;
export const enGuardar = (fn) => { alGuardar = fn; };
export function guardar(c) {
  try { localStorage.setItem(CLAVE, JSON.stringify(c)); } catch (e) { /* nada */ }
  if (alGuardar) alGuardar(c);
}

// Junta la colección de este navegador con la de la nube, sin perder nada de ninguna
export function fusionar(a, b) {
  if (!b) return a;
  const c = { ...a };
  c.pokedex = [...new Set([...(a.pokedex || []), ...(b.pokedex || [])])].sort((x, y) => x - y);
  const uids = new Set((a.shinies || []).map((s) => s.uid));
  c.shinies = [...(a.shinies || []), ...(b.shinies || []).filter((s) => !uids.has(s.uid))];
  c.insignias = { ...(b.insignias || {}) };
  for (const [k, v] of Object.entries(a.insignias || {})) if (!c.insignias[k] || v < c.insignias[k]) c.insignias[k] = v;
  for (const k of ["partidos", "victorias", "goles", "copas", "mejorCopa", "medallasCopa", "nivelCopa"]) c[k] = Math.max(a[k] || 0, b[k] || 0);
  // Mejoras de la Copa roguelike. Se queda el nivel más alto de cada una.
  c.mejorasCopa = { ...(b.mejorasCopa || {}) };
  for (const [k, v] of Object.entries(a.mejorasCopa || {})) c.mejorasCopa[k] = Math.max(v, c.mejorasCopa[k] || 0);
  c.megas = { ...(b.megas || {}), ...(a.megas || {}) };
  c.megasSede = { ...(b.megasSede || {}), ...(a.megasSede || {}) };
  c.copasSede = { ...(b.copasSede || {}) };
  for (const [k, v] of Object.entries(a.copasSede || {})) c.copasSede[k] = Math.max(v, c.copasSede[k] || 0);
  c.copasDia = { ...(b.copasDia || {}), ...(a.copasDia || {}) };
  // División de la Liga Bebé. Puede bajar, así que gana la temporada más reciente (no el máximo).
  if (a.liga || b.liga) c.liga = (b.liga?.t || 0) > (a.liga?.t || 0) ? b.liga : a.liga;
  c.motes = { ...(b.motes || {}), ...(a.motes || {}) };
  // Galardones por especie (se queda el mayor) y equipos campeones (se juntan sin repetir)
  c.titulos = { ...(b.titulos || {}) };
  for (const [k, v] of Object.entries(a.titulos || {})) c.titulos[k] = Math.max(v, c.titulos[k] || 0);
  const vistos = new Set();
  c.campeones = [...(a.campeones || []), ...(b.campeones || [])].filter((x) => { const k = x.f + "|" + x.n + "|" + x.t; if (vistos.has(k)) return false; vistos.add(k); return true; })
    .sort((x, y) => y.f - x.f).slice(0, MAX_CAMPEONES);
  return c;
}

// Racha de la Copa del día. Días seguidos jugándola, hasta hoy o hasta ayer (si hoy todavía no se juega).
const diaAntes = (f) => { const [y, m, d] = f.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d) - 864e5).toISOString().slice(0, 10); };
export function racha(c, fechaHoy) {
  const dias = c.copasDia || {}, hoyJugada = !!dias[fechaHoy];
  let f = hoyJugada ? fechaHoy : diaAntes(fechaHoy), n = 0;
  while (dias[f]) { n++; f = diaAntes(f); }
  return { n, hoyJugada };
}

// Motes. Solo para Pokémon con los que ya jugaste (los que están en tu Pokédex). Un mote por especie.
export const LARGO_MOTE = 12;
export const moteDe = (c, id) => { const t = (c.motes || {})[id] || ""; return t && !esGrosero(t) ? t : ""; };
// Devuelve el mote guardado, o null si tiene malas palabras (y no guarda nada)
export function ponerMote(c, id, texto) {
  const t = String(texto || "").replace(/\s+/g, " ").trim().slice(0, LARGO_MOTE).trim();
  if (t && esGrosero(t)) return null;
  c.motes = { ...(c.motes || {}) };
  c.motes[id] = t;   // vacío borra (se guarda vacío para que la nube no lo devuelva al fusionar)
  return t;
}

// Salón de la fama. Cada especie que sale campeona suma un título a su galardón, haya jugado o no, haya evolucionado o no.
// c.titulos = {id: n}. c.campeones guarda los últimos equipos campeones (s son las posiciones shiny en once + banca) (sin arreglos anidados, Firestore no los acepta).
export const MAX_CAMPEONES = 40;
export const GALARDONES = [[10, "leyenda", "Galardón Leyenda"], [5, "oro", "Galardón de Oro"], [3, "plata", "Galardón de Plata"], [1, "bronce", "Galardón de Bronce"]];
export const galardonDe = (c, id) => { const n = (c.titulos || {})[id] || 0; const g = GALARDONES.find(([m]) => n >= m); return g ? { n, clase: g[1], nombre: g[2] } : null; };
export function registrarCampeon(c, eq, torneo) {
  if (!eq) return;
  const tit = eq.casillas.map((x) => x.jug?.p).filter(Boolean), banca = (eq.banca || []).map((b) => b.p).filter(Boolean);
  const todos = [...tit, ...banca];
  c.titulos = { ...(c.titulos || {}) };
  for (const id of new Set(todos.map((p) => p.id))) c.titulos[id] = (c.titulos[id] || 0) + 1;
  const cap = eq.capitan != null ? tit.indexOf(eq.casillas[eq.capitan]?.jug?.p) : -1;   // posición del capitán en el once
  c.campeones = [{ f: Date.now(), t: String(torneo).slice(0, 60), n: String(eq.nombre || "Mi equipo").slice(0, 40),
    x: tit.map((p) => p.id), b: banca.map((p) => p.id), s: todos.map((p, i) => (p.shiny ? i : -1)).filter((i) => i >= 0), ...(cap >= 0 ? { c: cap } : {}) },
  ...(c.campeones || [])].slice(0, MAX_CAMPEONES);
}

export function dar(c, k, nuevas) { if (!c.insignias[k]) { c.insignias[k] = hoy(); nuevas.push(k); } }

export function registrarEquipo(c, eq) {
  const nuevas = [];
  const js = [...eq.casillas.filter((x) => x.jug).map((x) => x.jug.p), ...eq.banca.map((b) => b.p)];
  const dex = new Set(c.pokedex);
  for (const p of js) {
    dex.add(p.id);
    if (p.shiny && !c.shinies.some((s) => s.uid === p.uid)) {
      c.shinies.push({ id: p.id, n: p.n, fecha: hoy(), uid: p.uid });
      dar(c, "brillo", nuevas);
    }
    if (p.leg) dar(c, "leyenda", nuevas);
  }
  if (js.filter((p) => p.leg).length >= 5) dar(c, "panteon", nuevas);
  if (c.shinies.length >= 10) dar(c, "cazador_brillos", nuevas);
  c.pokedex = [...dex].sort((a, b) => a - b);
  if (dex.size >= 100) dar(c, "coleccionista", nuevas);
  if (dex.size >= 500) dar(c, "maestro", nuevas);
  if (dex.size >= TOTAL_DEX) dar(c, "pokedex_completa", nuevas);
  return nuevas;
}

export function registrarPartido(c, res, lado) {
  const nuevas = [];
  const [ga, gb] = res.goles;
  const [mios, rivales] = lado === "A" ? [ga, gb] : [gb, ga];
  c.partidos++; c.goles += mios;
  if (res.ganador === lado) {
    c.victorias++;
    dar(c, "primer_triunfo", nuevas);
    if (mios - rivales >= 4) dar(c, "goleada", nuevas);
    if (rivales === 0) dar(c, "valla_invicta", nuevas);
    if (res.remontada[lado]) dar(c, "remontada", nuevas);
    if (res.penales) dar(c, "nervios_acero", nuevas);
    if (mios - rivales >= 7) dar(c, "paliza", nuevas);
    if (c.victorias >= 100) dar(c, "centenario", nuevas);
  }
  if (c.partidos >= 500) dar(c, "veterano", nuevas);
  if (c.goles >= 500) dar(c, "artillero", nuevas);
  for (const [l, j] of res.jugadores) {
    if (l !== lado) continue;
    if (j.goles >= 3) dar(c, "hat_trick", nuevas);
    if (j.goles >= 4) dar(c, "poker", nuevas);
    if (j.golesCriticos) dar(c, "critico", nuevas);
    if (j.goles && j.p.shiny) dar(c, "gol_shiny", nuevas);
    if (j.goles && !j.titular) dar(c, "heroe_banca", nuevas);
  }
  return nuevas;
}

export const iconoInsignia = (k) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${INSIGNIAS[k]?.[2] || "poke-ball"}.png`;
