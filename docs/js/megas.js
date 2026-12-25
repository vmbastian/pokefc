// Megaevoluciones del modo Copas. Se compran como Megapiedras con Medallas de Copa.
// Cada Mega sale de su Pokémon base y lo mejora según su estilo (no hay Megas en los demás modos).
import { ajuste, PESOS } from "./base.js?v=202612251508";

// [id del Pokémon base, id de la Mega en PokéAPI (para el sprite), nombre, tipos (null = los mismos), estilo, precio]
// Desde la segunda sede, cada copa ganada por primera vez regala 2 Megapiedras.
export const MEGAS = [
  [3, 10033, "Mega Venusaur", null, "tan"], [6, 10034, "Mega Charizard X", ["fire", "dragon"], "fis"],
  [9, 10036, "Mega Blastoise", null, "tan"], [18, 10073, "Mega Pidgeot", null, "vel"],
  [65, 10037, "Mega Alakazam", null, "esp"], [80, 10071, "Mega Slowbro", null, "tan"],
  [94, 10038, "Mega Gengar", null, "esp"], [115, 10039, "Mega Kangaskhan", null, "fis"],
  [127, 10040, "Mega Pinsir", ["bug", "flying"], "fis"], [130, 10041, "Mega Gyarados", ["water", "dark"], "fis"],
  [142, 10042, "Mega Aerodactyl", null, "vel"], [150, 10044, "Mega Mewtwo Y", null, "esp", 8],
  [181, 10045, "Mega Ampharos", ["electric", "dragon"], "esp"], [208, 10072, "Mega Steelix", null, "tan"],
  [212, 10046, "Mega Scizor", null, "fis"], [214, 10047, "Mega Heracross", null, "fis"],
  [229, 10048, "Mega Houndoom", null, "esp"], [248, 10049, "Mega Tyranitar", null, "tan"],
  [254, 10065, "Mega Sceptile", ["grass", "dragon"], "vel"], [257, 10050, "Mega Blaziken", null, "vel"],
  [260, 10064, "Mega Swampert", null, "tan"], [282, 10051, "Mega Gardevoir", null, "esp"],
  [303, 10052, "Mega Mawile", null, "fis"], [306, 10053, "Mega Aggron", ["steel"], "tan"],
  [308, 10054, "Mega Medicham", null, "fis"], [310, 10055, "Mega Manectric", null, "vel"],
  [334, 10067, "Mega Altaria", ["dragon", "fairy"], "tan"], [359, 10057, "Mega Absol", null, "vel"],
  [373, 10089, "Mega Salamence", null, "vel"], [376, 10076, "Mega Metagross", null, "fis"],
  [384, 10079, "Mega Rayquaza", null, "fis", 8], [428, 10088, "Mega Lopunny", ["normal", "fighting"], "vel"],
  [445, 10058, "Mega Garchomp", null, "fis"], [448, 10059, "Mega Lucario", null, "esp"],
  [475, 10068, "Mega Gallade", null, "fis"],
];
export const PRECIO_MEGA = 4;   // las legendarias cuestan 8
export const MEGA_DE = new Map(MEGAS.map((m) => [m[0], m]));
export const precioMega = (base) => MEGA_DE.get(base)?.[5] || PRECIO_MEGA;

// Cuánto sube cada estilo. Todas suman además +2 a todo.
const ESTILO = {
  fis: { TIR: 7, FIS: 7, REG: 3, RIT: 3, DEF: 2 },
  esp: { TIR: 7, PAS: 6, REG: 4, RIT: 3 },
  tan: { DEF: 7, FIS: 6, AER: 4, POR: 3, PAS: 2 },
  vel: { RIT: 8, REG: 6, TIR: 4, PAS: 2 },
};

// Toda Mega rinde al menos PISO_MEGA en su mejor puesto. Las de base floja (Mawile, Medicham) suben más en su estilo,
// así ninguna Megapiedra queda de adorno al lado de Mewtwo o Rayquaza.
export const PISO_MEGA = 92;
const megaA = (a, estilo, f) => Object.fromEntries(Object.entries(a).map(([k, v]) => [k, Math.min(99, v + 2 + Math.round((ESTILO[estilo][k] || 0) * f))]));
const mejorRol = (a) => Math.max(...Object.keys(PESOS).map((r) => ajuste(a, r)));
const CACHE = new Map();

// La forma Mega de un Pokémon (o null si no tiene). Conserva pie, shiny y uid.
export function megaDe(p) {
  const m = MEGA_DE.get(p.base || p.id);
  if (!m || p.mega) return null;
  const [base, id, n, tipos, estilo] = m;
  let a = CACHE.get(p.id);
  if (!a) {
    for (let f = 1; f <= 8; f += 0.25) { a = megaA(p.a, estilo, f); if (mejorRol(a) >= PISO_MEGA) break; }
    CACHE.set(p.id, a);
  }
  return { ...p, id, n, t: tipos || p.t, a: { ...a }, aj: Object.fromEntries(Object.keys(PESOS).map((r) => [r, ajuste(a, r)])),
    sp: [0, 1, 2], base, mega: true, evo: undefined, alt: undefined };
}
