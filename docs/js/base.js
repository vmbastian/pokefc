// Datos fijos del juego: tipos, formaciones, roles, objetos y utilidades de atributos.

const TABLA = {
  normal: { rock: .5, ghost: 0, steel: .5 },
  fire: { fire: .5, water: .5, grass: 2, ice: 2, bug: 2, rock: .5, dragon: .5, steel: 2 },
  water: { fire: 2, water: .5, grass: .5, ground: 2, rock: 2, dragon: .5 },
  electric: { water: 2, electric: .5, grass: .5, ground: 0, flying: 2, dragon: .5 },
  grass: { fire: .5, water: 2, grass: .5, poison: .5, ground: 2, flying: .5, bug: .5, rock: 2, dragon: .5, steel: .5 },
  ice: { fire: .5, water: .5, grass: 2, ice: .5, ground: 2, flying: 2, dragon: 2, steel: .5 },
  fighting: { normal: 2, ice: 2, poison: .5, flying: .5, psychic: .5, bug: .5, rock: 2, ghost: 0, dark: 2, steel: 2, fairy: .5 },
  poison: { grass: 2, poison: .5, ground: .5, rock: .5, ghost: .5, steel: 0, fairy: 2 },
  ground: { fire: 2, electric: 2, grass: .5, poison: 2, flying: 0, bug: .5, rock: 2, steel: 2 },
  flying: { electric: .5, grass: 2, fighting: 2, bug: 2, rock: .5, steel: .5 },
  psychic: { fighting: 2, poison: 2, psychic: .5, dark: 0, steel: .5 },
  bug: { fire: .5, grass: 2, fighting: .5, poison: .5, flying: .5, psychic: 2, ghost: .5, dark: 2, steel: .5, fairy: .5 },
  rock: { fire: 2, ice: 2, fighting: .5, ground: .5, flying: 2, bug: 2, steel: .5 },
  ghost: { normal: 0, psychic: 2, ghost: 2, dark: .5 },
  dragon: { dragon: 2, steel: .5, fairy: 0 },
  dark: { fighting: .5, psychic: 2, ghost: 2, dark: .5, fairy: .5 },
  steel: { fire: .5, water: .5, electric: .5, ice: 2, rock: 2, steel: .5, fairy: 2 },
  fairy: { fire: .5, fighting: 2, poison: .5, dragon: 2, dark: 2, steel: .5 },
};

export const TIPOS_ES = {
  normal: "Normal", fire: "Fuego", water: "Agua", electric: "Eléctrico", grass: "Planta", ice: "Hielo",
  fighting: "Lucha", poison: "Veneno", ground: "Tierra", flying: "Volador", psychic: "Psíquico", bug: "Bicho",
  rock: "Roca", ghost: "Fantasma", dragon: "Dragón", dark: "Siniestro", steel: "Acero", fairy: "Hada",
};

export function efectividad(tipoAtaque, tiposDef) {
  let m = 1;
  for (const t of tiposDef) { const v = (TABLA[tipoAtaque] || {})[t]; if (v !== undefined) m *= v; }
  return m;
}

// Ranked. Cada Pokémon suma un segundo ataque (tiro colocado) de su otro tipo, o uno Normal si su tipo es el del emblema.
export const ATAQUE_TIPO = {
  normal: "Golpe Cuerpo", fire: "Lanzallamas", water: "Surf", electric: "Chispazo", grass: "Energibola", ice: "Rayo Hielo",
  fighting: "Demolición", poison: "Bomba Lodo", ground: "Tierra Viva", flying: "Golpe Aéreo", psychic: "Psíquico", bug: "Tijera X",
  rock: "Avalancha", ghost: "Bola Sombra", dragon: "Pulso Dragón", dark: "Triturar", steel: "Cabeza de Hierro", fairy: "Fuerza Lunar",
};
export function segundoAtaque(p) {
  const emT = p.em[1], t = p.t.find((x) => x !== emT) || "normal";
  let n = ATAQUE_TIPO[t];
  if (n === p.em[0]) n = "Ataque Rápido";
  return [n, t];
}

export function factorDuelo(tipoAtaque, tiposDef) {
  const m = efectividad(tipoAtaque, tiposDef);
  if (m === 0) return -10;
  return Math.max(-8, Math.min(8, 4 * Math.log2(m)));
}

export const FORMAS_ES = {
  ball: "bola", squiggle: "serpentino", fish: "pez", arms: "con brazos", blob: "amorfo", upright: "erguido",
  legs: "con patas", quadruped: "cuadrúpedo", wings: "alado", tentacles: "tentáculos", heads: "varias cabezas",
  humanoid: "humanoide", "bug-wings": "insecto alado", armor: "acorazado",
};

export const ATRIBUTOS = ["RIT", "TIR", "PAS", "REG", "DEF", "FIS", "AER", "POR"];
export const ATRIB_ES = {
  RIT: "Ritmo", TIR: "Tiro", PAS: "Pase", REG: "Regate", DEF: "Defensa", FIS: "Físico", AER: "Juego aéreo", POR: "Arquero",
};

export const PESOS = {
  POR: { POR: .90, AER: .10 },
  DFC: { DEF: .40, FIS: .22, AER: .18, PAS: .10, RIT: .10 },
  LAT: { DEF: .30, RIT: .35, PAS: .20, FIS: .15 },
  MCD: { DEF: .35, PAS: .30, FIS: .25, RIT: .10 },
  MC: { PAS: .40, REG: .20, DEF: .15, TIR: .10, FIS: .15 },
  MCO: { PAS: .35, REG: .30, TIR: .25, RIT: .10 },
  MB: { RIT: .30, PAS: .30, REG: .25, DEF: .15 },
  EXT: { RIT: .35, REG: .35, TIR: .20, PAS: .10 },
  DC: { TIR: .50, RIT: .20, AER: .15, FIS: .15 },
};
export const NOMBRE_ROL = {
  POR: "Arquero", DFC: "Defensa central", LAT: "Lateral", MCD: "Volante de contención", MC: "Volante mixto",
  MCO: "Enganche", MB: "Volante por banda", EXT: "Extremo", DC: "Delantero",
};
const ESTIRAR = 1.15;
const c99 = (x) => Math.max(1, Math.min(99, Math.round(x)));

export function ajuste(attrs, rol) {
  let m = 0;
  for (const [k, w] of Object.entries(PESOS[rol])) m += attrs[k] * w;
  return c99(50 + (m - 50) * ESTIRAR);
}

export const REGLAS_FORMA = {
  al_atacar: "cuando arma o remata",
  banco_sano: "mientras le quede más de 40% de aguante",
  bajo_50: "cuando se cansa (aguante bajo 60%)",
  desde_banca: "si entra desde la banca",
  al_rematar: "alterna cada vez que remata",
  primer_golpe: "la primera vez que pierde un duelo",
};

export const SHINY_PROB = 1 / 256;
export const SHINY_BONUS = 4;

export function volverShiny(p) {
  const s = { ...p, shiny: true, uid: `${p.id}-${Math.random().toString(36).slice(2, 10)}` };
  s.a = Object.fromEntries(Object.entries(p.a).map(([k, v]) => [k, c99(v + SHINY_BONUS)]));
  s.aj = Object.fromEntries(Object.keys(PESOS).map((r) => [r, ajuste(s.a, r)]));
  if (p.alt) s.alt = { ...p.alt, a: Object.fromEntries(Object.entries(p.alt.a).map(([k, v]) => [k, c99(v + SHINY_BONUS)])) };
  return s;
}

export function mejorar(p, cuanto, attrs) {
  const s = { ...p, a: { ...p.a }, entrenado: (p.entrenado || 0) + 1 };
  for (const k of attrs) s.a[k] = c99(s.a[k] + cuanto);
  s.aj = Object.fromEntries(Object.keys(PESOS).map((r) => [r, ajuste(s.a, r)]));
  if (p.alt) {
    const a2 = { ...p.alt.a };
    for (const k of attrs) a2[k] = c99(a2[k] + cuanto);
    s.alt = { ...p.alt, a: a2 };
  }
  return s;
}

// Entrenamiento del jugador (PokéNav y recompensas). Lo ganado queda anotado en p.ent para que no se pierda al evolucionar.
// uno = entrenó él solo (suma en el +N de su nombre). Los entrenamientos de todo el plantel no suman ahí.
export function entrenar(p, cuanto, attrs, uno = true) {
  const s = mejorar(p, cuanto, attrs), ent = { ...p.ent };
  for (const k of attrs) ent[k] = (ent[k] || 0) + cuanto;
  return { ...s, ent, entrenado: (p.entrenado || 0) + (uno ? 1 : 0) };
}
// La forma nueva recibe lo que entrenó la anterior
export function heredarEntreno(nuevo, p) {
  if (!p.ent) return nuevo;
  let s = nuevo;
  for (const [k, v] of Object.entries(p.ent)) s = mejorar(s, v, [k]);
  return { ...s, ent: { ...p.ent }, entrenado: p.entrenado || 0 };
}

// Formaciones. x e y en porcentaje de la cancha (y = 0 arco propio, 100 arco rival)
const s = (etq, rol, lado, linea, x, y) => ({ etq, rol, lado, linea, x, y });
// Formaciones. Cada base tiene variantes, como en el FIFA. La clave es "base variante".
const POR_ = () => s("POR", "POR", "C", "POR", 50, 5);
const cuatro = () => [s("LI", "LAT", "I", "DEF", 12, 25), s("DFC", "DFC", "I", "DEF", 37, 20), s("DFC", "DFC", "D", "DEF", 63, 20), s("LD", "LAT", "D", "DEF", 88, 25)];
const tres = () => [s("DFC", "DFC", "I", "DEF", 28, 22), s("DFC", "DFC", "C", "DEF", 50, 19), s("DFC", "DFC", "D", "DEF", 72, 22)];
const cinco = () => [s("CAI", "LAT", "I", "DEF", 8, 30), s("DFC", "DFC", "I", "DEF", 30, 21), s("DFC", "DFC", "C", "DEF", 50, 18), s("DFC", "DFC", "D", "DEF", 70, 21), s("CAD", "LAT", "D", "DEF", 92, 30)];
const tridente = (y = 75) => [s("EI", "EXT", "I", "ATA", 15, y), s("DC", "DC", "C", "ATA", 50, 82), s("ED", "EXT", "D", "ATA", 85, y)];
const dupla = () => [s("DC", "DC", "I", "ATA", 38, 80), s("DC", "DC", "D", "ATA", 62, 80)];
export const FORMACIONES = {
  "4-3-3 Contención": [POR_(), ...cuatro(), s("MC", "MC", "I", "MED", 28, 48), s("MCD", "MCD", "C", "MED", 50, 40), s("MC", "MC", "D", "MED", 72, 48), ...tridente()],
  "4-3-3 Ofensivo": [POR_(), ...cuatro(), s("MC", "MC", "I", "MED", 30, 45), s("MCO", "MCO", "C", "MED", 50, 60), s("MC", "MC", "D", "MED", 70, 45), ...tridente(77)],
  "4-3-3 Defensivo": [POR_(), ...cuatro(), s("MCD", "MCD", "I", "MED", 35, 40), s("MC", "MC", "C", "MED", 50, 52), s("MCD", "MCD", "D", "MED", 65, 40), ...tridente(70)],
  "4-3-3 Falso 9": [POR_(), ...cuatro(), s("MC", "MC", "I", "MED", 28, 47), s("MCD", "MCD", "C", "MED", 50, 40), s("MC", "MC", "D", "MED", 72, 47),
    s("EI", "EXT", "I", "ATA", 15, 78), s("F9", "MCO", "C", "ATA", 50, 72), s("ED", "EXT", "D", "ATA", 85, 78)],
  "4-4-2 Plano": [POR_(), ...cuatro(), s("MI", "MB", "I", "MED", 12, 52), s("MC", "MC", "I", "MED", 38, 47), s("MC", "MC", "D", "MED", 62, 47), s("MD", "MB", "D", "MED", 88, 52), ...dupla()],
  "4-4-2 Contención": [POR_(), ...cuatro(), s("MI", "MB", "I", "MED", 12, 52), s("MCD", "MCD", "I", "MED", 38, 42), s("MCD", "MCD", "D", "MED", 62, 42), s("MD", "MB", "D", "MED", 88, 52), ...dupla()],
  "4-4-2 Rombo": [POR_(), ...cuatro(), s("MCD", "MCD", "C", "MED", 50, 38), s("MC", "MC", "I", "MED", 28, 50), s("MC", "MC", "D", "MED", 72, 50), s("MCO", "MCO", "C", "MED", 50, 62), ...dupla()],
  "4-2-3-1 Amplio": [POR_(), ...cuatro(), s("MCD", "MCD", "I", "MED", 38, 40), s("MCD", "MCD", "D", "MED", 62, 40),
    s("EI", "EXT", "I", "ATA", 15, 65), s("MCO", "MCO", "C", "MED", 50, 62), s("ED", "EXT", "D", "ATA", 85, 65), s("DC", "DC", "C", "ATA", 50, 84)],
  "4-2-3-1 Cerrado": [POR_(), ...cuatro(), s("MCD", "MCD", "I", "MED", 38, 40), s("MCD", "MCD", "D", "MED", 62, 40),
    s("MCO", "MCO", "I", "MED", 28, 62), s("MCO", "MCO", "C", "MED", 50, 64), s("MCO", "MCO", "D", "MED", 72, 62), s("DC", "DC", "C", "ATA", 50, 84)],
  "4-1-4-1": [POR_(), ...cuatro(), s("MCD", "MCD", "C", "MED", 50, 38), s("MI", "MB", "I", "MED", 12, 56), s("MC", "MC", "I", "MED", 37, 54),
    s("MC", "MC", "D", "MED", 63, 54), s("MD", "MB", "D", "MED", 88, 56), s("DC", "DC", "C", "ATA", 50, 84)],
  "4-3-2-1": [POR_(), ...cuatro(), s("MC", "MC", "I", "MED", 28, 46), s("MCD", "MCD", "C", "MED", 50, 40), s("MC", "MC", "D", "MED", 72, 46),
    s("SD", "MCO", "I", "ATA", 35, 68), s("SD", "MCO", "D", "ATA", 65, 68), s("DC", "DC", "C", "ATA", 50, 84)],
  "3-5-2 Contención": [POR_(), ...tres(), s("CI", "MB", "I", "MED", 10, 48), s("MC", "MC", "I", "MED", 33, 50), s("MCD", "MCD", "C", "MED", 50, 40),
    s("MC", "MC", "D", "MED", 67, 50), s("CD", "MB", "D", "MED", 90, 48), ...dupla()],
  "3-5-2 Ofensivo": [POR_(), ...tres(), s("CI", "MB", "I", "MED", 10, 52), s("MC", "MC", "I", "MED", 33, 46), s("MCO", "MCO", "C", "MED", 50, 62),
    s("MC", "MC", "D", "MED", 67, 46), s("CD", "MB", "D", "MED", 90, 52), ...dupla()],
  "3-4-3": [POR_(), ...tres(), s("CI", "MB", "I", "MED", 12, 50), s("MC", "MC", "I", "MED", 38, 46), s("MC", "MC", "D", "MED", 62, 46), s("CD", "MB", "D", "MED", 88, 50), ...tridente()],
  "5-3-2": [POR_(), ...cinco(), s("MC", "MC", "I", "MED", 30, 50), s("MCD", "MCD", "C", "MED", 50, 44), s("MC", "MC", "D", "MED", 70, 50), ...dupla()],
  "5-4-1": [POR_(), ...cinco(), s("MI", "MB", "I", "MED", 14, 54), s("MC", "MC", "I", "MED", 38, 48), s("MC", "MC", "D", "MED", 62, 48), s("MD", "MB", "D", "MED", 86, 54), s("DC", "DC", "C", "ATA", 50, 82)],
};
// Nombres de antes (equipos guardados con la versión anterior)
export const ALIAS_FORMACION = { "4-3-3": "4-3-3 Contención", "4-4-2": "4-4-2 Plano", "4-2-3-1": "4-2-3-1 Amplio", "3-5-2": "3-5-2 Contención", "5-3-2": "5-3-2" };
export const formacionValida = (f) => (FORMACIONES[f] ? f : ALIAS_FORMACION[f] || "4-3-3 Contención");
export const baseFormacion = (f) => f.split(" ")[0];
export const VARIANTES = {};
for (const f of Object.keys(FORMACIONES)) (VARIANTES[baseFormacion(f)] ||= []).push(f);
export const DESC_VARIANTE = {
  "4-3-3 Contención": "Un volante de contención cubre a la defensa. Equilibrado.",
  "4-3-3 Ofensivo": "Un enganche detrás del 9. Más llegada, menos marca.",
  "4-3-3 Defensivo": "Dos de contención. Sólido atrás, extremos más retrasados.",
  "4-3-3 Falso 9": "Sin 9 fijo. Un creador baja a armar el juego entre líneas.",
  "4-4-2 Plano": "Dos líneas de cuatro. El clásico.",
  "4-4-2 Contención": "Doble pivote defensivo en el medio.",
  "4-4-2 Rombo": "Medio en rombo, sin volantes por banda. Mucho juego por dentro.",
  "4-2-3-1 Amplio": "Doble pivote, enganche y dos extremos abiertos.",
  "4-2-3-1 Cerrado": "Tres enganches por dentro detrás del 9.",
  "4-1-4-1": "Un ancla y cuatro volantes. Mucho control del medio.",
  "4-3-2-1": "El árbol de Navidad. Dos mediapuntas detrás del 9.",
  "3-5-2 Contención": "Tres centrales, carrileros y un volante de marca.",
  "3-5-2 Ofensivo": "Tres centrales, carrileros y un enganche.",
  "3-4-3": "Tres centrales y tridente arriba. Muy ofensivo.",
  "5-3-2": "Línea de cinco con carrileros. Para cerrar partidos.",
  "5-4-1": "El autobús. Cinco atrás, cuatro al medio y un 9 solo.",
};

// Objetos
export const OBJETOS = {
  restos: { n: "Restos", bono: {}, efecto: "Se cansa un 25% más lento.", ideal: ["MC", "MB", "LAT", "MCD"] },
  cinta_eleccion: { n: "Cinta Elección", bono: { TIR: 5 }, efecto: "+5 tiro. Remata siempre con su emblema.", ideal: ["DC"] },
  gafas_eleccion: { n: "Gafas Elección", bono: { PAS: 8 }, efecto: "+8 pase.", ideal: ["MCO", "MC"] },
  panuelo_eleccion: { n: "Pañuelo Elección", bono: { RIT: 8, REG: 3 }, efecto: "+8 ritmo y +3 regate.", ideal: ["EXT", "LAT"] },
  vidasfera: { n: "Vidasfera", bono: { TIR: 4, REG: 3 }, efecto: "+4 tiro y +3 regate. Se cansa 30% más rápido.", ideal: ["DC", "EXT", "MCO"] },
  chaleco_asalto: { n: "Chaleco Asalto", bono: { DEF: 8, PAS: -3 }, efecto: "+8 defensa y -3 pase.", ideal: ["DFC", "MCD"] },
  banda_focus: { n: "Banda Focus", bono: {}, efecto: "Aguanta su primer crítico.", ideal: ["DFC", "POR"] },
  lupa: { n: "Lupa", bono: {}, efecto: "+50% de crítico con su emblema.", ideal: ["DC", "EXT", "MCO"] },
  polvo_brillo: { n: "Polvo Brillo", bono: {}, efecto: "Más evasión. De arquero, el doble de atajadas imposibles.", ideal: ["POR", "DFC"] },
  casco_dentado: { n: "Casco Dentado", bono: {}, efecto: "Quien lo encara pierde aguante.", ideal: ["DFC", "LAT", "MCD"] },
  garra_rapida: { n: "Garra Rápida", bono: {}, efecto: "A veces gana el duelo al tiro.", ideal: ["EXT", "DC", "MB"] },
  cinturon_experto: { n: "Cinturón Experto", bono: {}, efecto: "Ventaja doble si es súper eficaz.", ideal: ["DC", "EXT", "MCO", "MC"] },
  baya_zidra: { n: "Baya Zidra", bono: {}, efecto: "Bajo 35% de aguante recupera 30%. Una vez.", ideal: ["MC", "MB", "LAT", "EXT"] },
  cinta_fuerte: { n: "Cinta Fuerte", bono: { TIR: 3, FIS: 3, AER: 3 }, efecto: "+3 tiro, físico y juego aéreo.", ideal: ["DC", "DFC"] },
  mineral_evolutivo: { n: "Mineral Evolutivo", bono: {}, efecto: "+8, +6 y +4 en lo clave de su puesto. Solo si puede evolucionar.", ideal: ["POR", "DFC", "LAT", "MCD", "MC", "MCO", "MB", "EXT", "DC"], soloEvo: true },
};
export const GARRA_PROB = 0.10, POLVO_PROB = 0.06, CASCO_DANO = 0.035;
// Mineral Evolutivo solo cuenta si el Pokémon todavía puede evolucionar.
export const puedeEvolucionar = (p) => !!p?.evo?.length;
// Sube lo que le sirve en el puesto donde juega (o en su rol natural si no se sabe).
export const MINERAL = [8, 6, 4];
export function bonoMineral(p, rol) {
  const pesos = PESOS[rol] || PESOS[p?.r?.[0]] || PESOS.MC;
  const top = Object.entries(pesos).sort((a, b) => b[1] - a[1]).slice(0, MINERAL.length);
  return Object.fromEntries(top.map(([k], i) => [k, MINERAL[i]]));
}
export function bonoObj(oid, k, p, rol) {
  if (!oid) return 0;
  const o = OBJETOS[oid];
  if (o.soloEvo && !puedeEvolucionar(p)) return 0;
  if (oid === "mineral_evolutivo") return bonoMineral(p, rol)[k] || 0;
  return o.bono[k] || 0;
}

// Con banca (solo el jugador), lo que no le sirve a ningún titular va a un suplente al que sí le sirva.
// Los rivales de la CPU no la usan, así sus equipos no cambian.
export function autoAsignar(eq, disponibles, { banca = false } = {}) {
  const disp = [...(disponibles || Object.keys(OBJETOS))];
  const jugadores = eq.casillas.filter((c) => c.jug);
  jugadores.forEach((c) => { c.jug.obj = null; });
  for (const b of eq.banca || []) b.obj = null;
  disp.sort((a, b) => OBJETOS[a].ideal.length - OBJETOS[b].ideal.length);
  const sirve = (oid, p) => !OBJETOS[oid].soloEvo || puedeEvolucionar(p);
  for (const oid of disp) {
    const libres = jugadores.filter((c) => !c.jug.obj && OBJETOS[oid].ideal.includes(c.rol) && sirve(oid, c.jug.p));
    if (libres.length) {
      libres.sort((a, b) => b.jug.p.aj[b.rol] - a.jug.p.aj[a.rol]);
      libres[0].jug.obj = oid;
    } else if (banca) {
      const sup = (eq.banca || []).filter((b) => !b.obj && sirve(oid, b.p)).sort((a, b) => Math.max(...Object.values(b.p.aj)) - Math.max(...Object.values(a.p.aj)))[0];
      if (sup) sup.obj = oid;
    }
  }
}

// Familia Eevee (easter egg): se potencian entre ellas y se atraen en el draft
export const EEVEE = new Set([133, 134, 135, 136, 196, 197, 470, 471, 700]);
export const esEevee = (p) => EEVEE.has(p.id);

// Revulsivo (guiño a la historia del juego). Pecharunt era suplente en las primeras partidas por chat
// y entraba a hacer goles todos los partidos. Desde la banca entra con todo y el DT lo mete antes.
export const REVULSIVO = { 1025: { bono: 8, gol: 3 } };
export const revulsivo = (p) => REVULSIVO[p?.id] || null;

// Superguarda (Shedinja). Ficha de 9, pero en un mano a mano solo le entra lo súper eficaz.
// Si el ataque no es súper eficaz lo para siempre. Si lo es, queda KO y sale lesionado.
// En el draft sale muy poco, salvo que ya tengas a Ninjask (su hermano de muda).
export const SUPERGUARDA = 292, HERMANO_SUPERGUARDA = 291;
export const superguarda = (p) => p?.id === SUPERGUARDA;
export const PESO_SUPERGUARDA = 0.25, PESO_SUPERGUARDA_HERMANO = 12;
