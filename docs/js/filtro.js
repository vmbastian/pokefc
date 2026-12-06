// Filtro de malas palabras para lo que escribe la gente (motes). Español (con chilenismos), inglés y portugués.
// Normaliza (minúsculas, sin tildes, números por letras, sin letras repetidas ni signos) y busca raíces.

// Raíces que se buscan dentro de cualquier palabra (son lo bastante largas para no pillar palabras inocentes)
const DENTRO = [
  // español
  "puta", "mierd", "verga", "pendej", "culia", "culea", "conchetumar", "conchasumar", "chuchetumar", "csm", "ctm",
  "maricon", "marica", "weon", "huevon", "gueon", "aweonao", "ahueonao", "cabron", "chingad", "pajer", "chupal", "chupame",
  "follar", "coño", "cojud", "concha", "zorra", "perra", "pico", "raja", "tula", "penca", "puto", "malparid", "gonorrea", "hijueput",
  "violad", "nazi", "hitler", "negrata", "sudaca", "retrasad", "mongolic", "subnormal", "joto", "puñet", "teta", "nalga",
  // inglés
  "fuck", "shit", "bitch", "cunt", "dick", "pussy", "cock", "whore", "slut", "nigg", "fag", "retard", "rape", "porn",
  "penis", "vagin", "boob", "bastard", "asshole", "motherf", "wank", "jerkoff", "dildo", "cum", "sex",
  // portugués
  "caralh", "porra", "buceta", "foder", "fode", "merda", "viad", "arrombad", "punheta", "piroca", "rola", "bosta", "otario",
  "vagabund", "safad", "corno", "xoxota", "fdp", "vsf", "pqp", "tnc",
];
// Palabras cortas que solo cuentan si van solas (dentro de otras palabras serían inocentes)
const SOLAS = ["culo", "ano", "pene", "pija", "poto", "orto", "ass", "tits", "cu", "pau", "cuzao", "cuzão", "kk", "sexo", "gay", "wn", "qlo", "ql", "hdp", "mrd"];

// Palabras inocentes que contienen alguna raíz (Pokémon, palabras comunes)
const PERMITIDAS = ["disputa", "computa", "imputa", "diputa", "amputa", "reputa", "viaduct", "picos", "pikachu", "rapidash", "therian", "scrafty", "cocodrilo", "cockatrice", "dickens", "fagot", "tetera", "tetra", "cumbre",
  "cumple", "documen", "acumul", "sexto", "rolando", "rolan", "perrito", "perrin", "pericles", "raja", "rajah", "tulip", "concha", "bosta", "penca", "pico",
  "porrada", "teta", "fode", "rola", "rape", "cum", "sex", "dick", "fag", "nalga", "tula", "puto"];

const LEET = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", 8: "b", "@": "a", $: "s", "!": "i", "|": "i", "+": "t" };

function normalizar(t) {
  return String(t).toLowerCase()
    .replace(/ñ/g, "ny").normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[0134578@$!|+]/g, (c) => LEET[c] || c);
}
const sinRepetir = (s) => s.replace(/(.)\1+/g, "$1");
const raiz = (r) => sinRepetir(normalizar(r).replace(/[^a-z]/g, ""));

const R_DENTRO = [...new Set(DENTRO.map(raiz))];
const R_SOLAS = new Set(SOLAS.map(raiz));
// Las PERMITIDAS que coinciden con raíces de DENTRO se sacan de esa lista (se revisan solo como palabra sola)
const SOLO_SOLAS = new Set(PERMITIDAS.map(raiz).filter((p) => R_DENTRO.includes(p)));
const R_DENTRO_FINAL = R_DENTRO.filter((r) => !SOLO_SOLAS.has(r));
const R_PERMITIDAS = PERMITIDAS.map(raiz);

// true si el texto tiene una mala palabra
export function esGrosero(texto) {
  const norm = normalizar(texto);
  const palabras = norm.split(/[^a-z]+/).filter(Boolean).map(sinRepetir);
  for (const w of palabras) {
    if (R_SOLAS.has(w) || SOLO_SOLAS.has(w)) return true;
    // Quita las partes inocentes antes de buscar raíces dentro
    let limpia = w;
    for (const p of R_PERMITIDAS) if (!SOLO_SOLAS.has(p)) limpia = limpia.split(p).join("_");
    if (R_DENTRO_FINAL.some((r) => limpia.includes(r))) return true;
  }
  // Todo junto, por si separan las letras con espacios o signos (p u t a)
  const junto = sinRepetir(norm.replace(/[^a-z]/g, ""));
  let limpio = junto;
  for (const p of R_PERMITIDAS) if (!SOLO_SOLAS.has(p)) limpio = limpio.split(p).join("_");
  return R_DENTRO_FINAL.some((r) => r.length >= 4 && limpio.includes(r));
}
