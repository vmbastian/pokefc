// Retratos de Mundo Misterioso (PMD Sprite Collab, CC BY-NC 4.0). Los datos salen de tools/retratos.py.
// Cada Pokémon tiene su cara con varias emociones. Se usan en el relato, la figura y las notas del partido.
const REPO = "https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/portrait/";
const FORMAS = { 10008: [479, "0001"], 10009: [479, "0002"], 10010: [479, "0003"], 10011: [479, "0004"], 10012: [479, "0005"] };
// Si falta una emoción se prueba la siguiente parecida y al final la normal
const PARECIDA = { Joyous: "Happy", Inspired: "Happy", Happy: "Normal", Determined: "Normal", Crying: "Sad", "Teary-Eyed": "Sad",
  Sad: "Worried", Worried: "Normal", Pain: "Sad", Angry: "Determined", Surprised: "Stunned", Stunned: "Normal", Shouting: "Angry" };
let DATOS = null, activo = true;

export async function cargarRetratos() {
  try { DATOS = await (await fetch("data/retratos.json?v=202612100414")).json(); } catch (e) { DATOS = null; }
}
export const activarRetratos = (si) => { activo = !!si; };
export const hayRetratos = () => !!DATOS && activo;

function emocionDe(info, e) {
  const tiene = (x) => info[1] & (1 << DATOS.e.indexOf(x));
  while (e && !tiene(e)) e = PARECIDA[e];
  return e || "Normal";
}
export function urlRetrato(p, emocion = "Normal") {
  const info = DATOS?.p[p.id];
  if (!info) return null;
  const [esp, sub] = FORMAS[p.id] || [p.id, null];
  const shiny = p.shiny && info[2] ? (sub ? "0001/" : "0000/0001/") : "";
  return `${REPO}${String(esp).padStart(4, "0")}/${sub ? sub + "/" : ""}${shiny}${emocionDe(info, emocion)}.png`;
}
export const autorRetrato = (p) => { const i = DATOS?.p[p.id]; return i ? DATOS.c[i[0]] : null; };
export const emocionesDe = (p) => { const i = DATOS?.p[p.id]; return i ? DATOS.e.filter((_, k) => i[1] & (1 << k)) : []; };

// <img> del retrato, o "" si no hay. Al pasar el mouse dice quién lo dibujó.
export function retrato(p, emocion = "Normal", clase = "", forzar = false) {
  if (!p || (!activo && !forzar)) return "";
  const url = urlRetrato(p, emocion);
  if (!url) return "";
  const normal = urlRetrato({ ...p, shiny: false }, "Normal");
  return `<img class="retrato${clase ? " " + clase : ""}" src="${url}" alt="" loading="lazy" data-by="${autorRetrato(p).replace(/"/g, "&quot;")}"
    onerror="if(this.dataset.r){this.remove()}else{this.dataset.r=1;this.src='${normal}'}">`;
}
// Cara según la nota del partido
export const emocionNota = (n) => (n >= 8 ? "Joyous" : n >= 7 ? "Happy" : n >= 6 ? "Normal" : n >= 5 ? "Worried" : "Sad");
