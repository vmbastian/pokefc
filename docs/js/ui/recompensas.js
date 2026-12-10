// Recompensas entre rondas (entrenamiento, objetos, fichajes). Copa roguelike y Torneo LIVE.
import { ATRIBUTOS, mejorar, NOMBRE_ROL, OBJETOS, PESOS } from "../base.js?v=202612102011";
import { BONO_CANTERA, nombreCorto, ofrecer, parientes, pie, pokesDe, ratingEn } from "../draft.js?v=202612102011";
import { pantalla } from "../rutas.js?v=202612102011";
import { $, $$, esc, img, POOL } from "./comun.js?v=202612102011";
import { asignarObjetos } from "./draft.js?v=202612102011";
import { fichaHTML, iconoObjeto } from "./fichas.js?v=202612102011";

const ENTRENO = 3;

// Recompensas con rareza: común 50, rara 30, épica 10 (en peso)
const RAREZA = { comun: ["Común", "#8a948c"], raro: ["Rara", "#2f7de1"], epico: ["Épica", "#9b4dde"] };
export const RAREZA_OBJ = { restos: "comun", chaleco_asalto: "comun", cinta_fuerte: "comun", baya_zidra: "comun", panuelo_eleccion: "comun", gafas_eleccion: "comun",
  cinta_eleccion: "raro", vidasfera: "raro", lupa: "raro", garra_rapida: "raro", casco_dentado: "raro", mineral_evolutivo: "raro",
  banda_focus: "epico", polvo_brillo: "epico", cinturon_experto: "epico" };
const ICONO = {
  entreno: `<span class="rec-ico">🏋️</span>`,
  global: `<span class="rec-ico">📣</span>`,
  fichaje: `<svg class="rec-ico" viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="9" width="30" height="22" rx="4" fill="#fff" stroke="#1d3a26" stroke-width="2.5"/><circle cx="15" cy="18" r="4" fill="#1d3a26"/><path d="M8 28c1-4 4-6 7-6s6 2 7 6" fill="#1d3a26"/><path d="M24 16h8M24 21h8M24 26h5" stroke="#1d3a26" stroke-width="2.5" stroke-linecap="round"/></svg>`,
};

export function opcionesRecompensa(rng, inventario, cuantas = 3) {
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
export const ENTRENO_RZ = { comun: ENTRENO, raro: ENTRENO + 2, epico: ENTRENO + 4 };
export const GLOBAL_RZ = { raro: 1, epico: 2 };
export const FICHAJE_RZ = { comun: [1, "Te ofrecen un Pokémon para reemplazar a alguien."], raro: [4, "Un buen fichaje. Elige a quién reemplaza."], epico: [10, "¡Fichaje estrella! Elige a quién reemplaza."] };
const textoRec = ([t, o, rz = "comun"]) => t === "objeto" ? [OBJETOS[o].n, OBJETOS[o].efecto]
  : t === "entreno" ? ["Entrenamiento", `+${ENTRENO_RZ[rz]} en los dos atributos clave del puesto de un jugador.`]
    : t === "global" ? ["Entrenamiento global", `+${GLOBAL_RZ[rz]} a todos los atributos de todo el plantel.`]
      : ["Agente libre", FICHAJE_RZ[rz][1]];
export const tarjetaRec = (rec, i) => {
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

export async function aplicarRecompensa(rec, eq, inventario, usados, rng) {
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
      extra: `<p class="sub">Llega este Pokémon al club. Elige a quién reemplaza.</p><div style="max-width:520px;margin-bottom:12px">${fichaHTML(p, { bono: eq.canteranos ? BONO_CANTERA : 0 })}</div>` });
    if (sel) { usados.add(p.id); sel[1].p = p; sel[1].perfil = pie(p); }
  }
}
