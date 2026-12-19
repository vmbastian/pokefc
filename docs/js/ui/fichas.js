// Fichas de Pokémon, ficha flotante, siglas de puestos, insignias y motes.
import { ATRIB_ES, ATRIBUTOS, FORMAS_ES, mejorar, NOMBRE_ROL, OBJETOS, REGLAS_FORMA, revulsivo, superguarda, TIPOS_ES } from "../base.js?v=202612192245";
import * as COL from "../coleccion.js?v=202612192245";
import { esFinal, pie, PIES, ratingEn } from "../draft.js?v=202612192245";
import { $, CONFIG, esc, guardarConfig, img, POR_ID } from "./comun.js?v=202612192245";

export const COLOR_TIPO = { normal: "#9a9a7c", fire: "#e8742c", water: "#4a86e0", electric: "#e3b20c", grass: "#4aa43c",
  ice: "#5cbfc0", fighting: "#b83a2e", poison: "#9a44a0", ground: "#c49a4a", flying: "#8a8ee8", psychic: "#e8507a",
  bug: "#93a81e", rock: "#a8923a", ghost: "#6a52a0", dragon: "#6236e8", dark: "#5c4a3e", steel: "#8f8fb0", fairy: "#d77fb3" };
export const tipoHTML = (t) => `<span class="tipo" style="background:${COLOR_TIPO[t] || "#888"}">${TIPOS_ES[t] || t}</span>`;
export const colorAt = (v) => (v >= 85 ? "#1e9e4a" : v >= 70 ? "#7cb342" : v >= 55 ? "#e0a800" : "#d9534f");

// Dos huellas. Se pinta de amarillo el pie hábil (o los dos si es ambidiestro).
const HUELLA = `<path d="M9.5 10.5c3.6-1 7.6.6 8.4 5 .8 4.2-.6 6.8-1.6 9.6-.9 2.6-.2 4.6-2.6 5.6-2.6 1-5-.6-5.4-3.6-.4-2.6.8-4.4.2-7-.6-2.8-2.6-8.4 1-9.6z"/><ellipse cx="8.6" cy="6.4" rx="2.6" ry="3.2"/><ellipse cx="12.8" cy="4.6" rx="1.9" ry="2.3"/><ellipse cx="16.2" cy="5.4" rx="1.6" ry="2"/><ellipse cx="18.8" cy="7.6" rx="1.4" ry="1.7"/><ellipse cx="20.4" cy="10.6" rx="1.2" ry="1.5"/>`;
function piesHTML(perfil) {
  const izq = perfil === "Z" || perfil === "A", der = perfil === "D" || perfil === "A";
  const pieSVG = (on, espejo) => `<svg viewBox="0 0 24 32" class="huella ${on ? "on" : ""}"${espejo ? ' style="transform:scaleX(-1)"' : ""} aria-hidden="true">${HUELLA}</svg>`;
  const t = PIES[perfil][0].toUpperCase() + PIES[perfil].slice(1);
  return `<span class="pies" title="${t}" role="img" aria-label="${t}">${pieSVG(izq, true)}${pieSVG(der, false)}</span>`;
}

// Evoluciones de un canterano, etapa por etapa, con su posición natural y dónde rinde más
// bono: lo que suma en todo al evolucionar en este modo (BONO_CANTERA). Los números ya lo incluyen.
function evolucionesHTML(p, bono = 0) {
  const etapas = [];
  let actual = [p];
  for (let i = 0; i < 3; i++) {
    const sig = [...new Map(actual.flatMap((x) => (x.evo || []).map((id) => POR_ID.get(id)).filter(Boolean)).map((e) => [e.id, e])).values()];
    if (!sig.length) break;
    etapas.push(sig); actual = sig;
  }
  if (!etapas.length) return "";
  const fila = (e) => {
    const con = bono ? mejorar(e, bono, Object.keys(e.a)) : e;
    const mejores = Object.entries(con.aj || {}).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([r, v]) => {
      const extra = v - (e.aj?.[r] ?? v);
      return `<span class="evo-aj">${r} ${v}${extra > 0 ? `<em>+${extra}</em>` : ""}</span>`;
    }).join("");
    return `<div class="evo-it">${img(e)}<div class="evo-txt"><b>${esc(e.n)}</b><div class="tipos">${e.t.map(tipoHTML).join("")}</div>
      <small>Rol natural <strong>${NOMBRE_ROL[e.r[0]]}</strong>${e.r[1] ? ` / ${NOMBRE_ROL[e.r[1]]}` : ""}</small></div><div class="evo-mejor">${mejores}</div></div>`;
  };
  const aviso = bono ? `<p class="evo-bono">Por ser canterano suma <b>+${bono}</b> en todos sus atributos cada vez que evoluciona. Los números ya lo incluyen.</p>` : "";
  return `<details class="evos"><summary>Ver evoluciones</summary>${aviso}${etapas.map((et, i) =>
    `${etapas.length > 1 ? `<div class="evo-etapa">Etapa ${i + 2}</div>` : ""}${et.map(fila).join("")}`).join("")}</details>`;
}

// tinte: la ficha toma el color del tipo principal del Pokémon, para que se distinga del fondo
// bono: en los modos con canteranos (Copas, LIVE), lo que suman en todo al evolucionar
// Cómo queda un Pokémon al megaevolucionar. Atributos de la Mega con lo que sube y sus dos mejores puestos.
export function megaHTML(p, m, sub = "Megaevoluciona al 10' y al 55'. Dura más mientras más cerca de la final, pero se cansa más") {
  const ats = ATRIBUTOS.map((k) => { const d = m.a[k] - p.a[k];
    return `<span class="mg-at" title="${ATRIB_ES[k]}"><b>${k}</b> <i style="color:${colorAt(m.a[k])}">${m.a[k]}</i>${d > 0 ? `<em>+${d}</em>` : ""}</span>`; }).join("");
  const mejores = Object.entries(m.aj || {}).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([r, v]) => {
    const d = v - (p.aj?.[r] ?? v);
    return `<span class="evo-aj">${r} ${v}${d > 0 ? `<em>+${d}</em>` : ""}</span>`;
  }).join("");
  return `<div class="mega-ficha"><div class="mega-cab">${img(m)}<div class="mega-txt"><b>💎 ${esc(m.n)}</b><small>${esc(sub)}</small>
    <div class="tipos">${m.t.map(tipoHTML).join("")}</div></div><div class="evo-mejor">${mejores}</div></div><div class="mg-ats">${ats}</div></div>`;
}

// mega: la forma Mega de este Pokémon, si megaevoluciona en el partido (Copas)
export function fichaHTML(p, { botones = "", nota = "", rinde = null, rindeEtq = "", tinte = false, bono = 0, mega = null } = {}) {
  const chips = [];
  if (p.shiny) chips.push(`<span class="chip shiny">✦ Shiny</span>`);
  if (p.leg) chips.push(`<span class="chip leg">Legendario</span>`);
  if (!esFinal(p)) chips.push(`<span class="chip cant">Canterano · evoluciona a ${(p.evo || []).map((i) => esc(POR_ID.get(i)?.n || "?")).join(" o ")}</span>`);
  if (!esFinal(p) && bono) chips.push(`<span class="chip bono">Bono cantera +${bono} al evolucionar</span>`);
  if (p.cantera) chips.push(`<span class="chip bono">Bono cantera incluido</span>`);
  const rev = revulsivo(p);
  if (rev) chips.push(`<span class="chip rev">⚡ Revulsivo</span>`);
  const sg = superguarda(p);
  if (sg) chips.push(`<span class="chip sg">👻 Superguarda</span>`);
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
      ${esFinal(p) ? "" : evolucionesHTML(p, bono)}
      <div class="attrs">${attrs}</div>
      ${mega ? megaHTML(p, mega) : ""}
      ${p.hab ? `<p class="nota">Habilidad <strong>${esc(p.hab[0])}</strong> (${Object.entries(p.hab[1]).map(([k, v]) => `${k} ${v > 0 ? "+" : ""}${v}`).join(", ")})</p>` : ""}
      <p class="nota">Emblema <strong>${esc(p.em[0])}</strong> · ${TIPOS_ES[p.em[1]] || p.em[1]} · potencia ${p.em[2]}</p>
      ${sg ? `<p class="nota">${esc("Solo le entra lo súper eficaz. Nadie le quita la pelota ni le gana un mano a mano, salvo con Fuego, Volador, Roca, Fantasma o Siniestro, que lo dejan KO. Con Ninjask arma el Huracán Fantasma.")}</p>` : ""}
      ${rev ? `<p class="nota">${esc(`Sale desde la banca con +${rev.bono} a todo y va por el gol.`)}</p>` : ""}
      ${forma}${nota}
      ${botones ? `<div class="fila" style="margin-top:10px">${botones}</div>` : ""}
    </div></div>`;
}

// Ficha flotante con las estadísticas de cada Pokémon al pasar el mouse
let FICHAS = [];
export const regFicha = (jug, casilla) => FICHAS.push({ jug, casilla }) - 1;
function fichaFlotante({ jug, casilla }) {
  const p = jug.p, a = p.a || {};
  const barras = Object.entries(ATRIB_ES).map(([k, n]) => {
    const v = Math.round(a[k] || 0), col = v >= 80 ? "#1f8a3a" : v >= 65 ? "#e0a800" : "#c33";
    return `<div class="tf-a"><span>${n}</span><i><b style="width:${Math.min(100, v)}%;background:${col}"></b></i><em>${v}</em></div>`;
  }).join("");
  const mejores = Object.entries(p.aj || {}).sort((x, y) => y[1] - x[1]).slice(0, 3)
    .map(([r, v]) => `<span class="tf-p">${r} ${v}</span>`).join("");
  const aqui = casilla ? `<div class="tf-aqui">En ${casilla.etq}: <b>${ratingEn(p, casilla, jug.perfil)}</b></div>` : "";
  const cap = jug.capitan ? `<div class="tf-cap">Capitán · +3 a todo, ya incluido</div>` : "";
  const obj = jug.obj ? `<div class="tf-obj">${iconoObjeto(jug.obj)} ${esc(OBJETOS[jug.obj].n)}</div>` : "";
  return `<div class="tf-cab">${img(p)}<div><b>${esc(p.n)}</b><small>${(p.t || []).map((t) => TIPOS_ES[t] || t).join(" · ")}</small></div></div>
    ${aqui}${cap}${barras}<div class="tf-mej">Mejores puestos ${mejores}</div>${obj}`;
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
export const SIGLAS = { POR: "Portero (arquero)", DFC: "Defensa central", LI: "Lateral izquierdo", LD: "Lateral derecho", LAT: "Lateral",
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
// Galardón de la especie (cuántas veces salió campeona contigo y dónde)
function galardonCaja(c, id) {
  const gal = COL.galardonDe(c, id); if (!gal) return "";
  const donde = [...new Set((c.campeones || []).filter((e) => (e.x || []).includes(id) || (e.b || []).includes(id)).map((e) => e.t))].slice(0, 4);
  return `<div class="gal-caja ${gal.clase}"><b>🏆 ${gal.nombre}</b><span>Campeón ${gal.n === 1 ? "1 vez" : `${gal.n} veces`}${donde.length ? `. ${donde.map(esc).join(", ")}` : ""}.</span></div>`;
}
export function verMote(id, alCerrar) {
  const p = POR_ID.get(id); if (!p) return;
  const c = COL.cargar(), sh = c.shinies.some((s) => s.id === id), mote = COL.moteDe(c, id);
  const m = document.createElement("div"); m.className = "modal-fondo";
  m.innerHTML = `<div class="caja-confirmar mote-caja">${img(sh ? { ...p, shiny: true } : p)}
    <h3>${esc(mote || p.n)}</h3>${mote ? `<p class="sub">${esc(p.n)}</p>` : ""}${galardonCaja(c, id)}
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
export const botonAyuda = () => `<button class="btn-ayuda" data-ayuda title="¿Qué significa cada sigla?" aria-label="¿Qué significa cada sigla?">?</button>`;
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-ayuda]")) ayudaPuestos();
  const ins = e.target.closest("[data-ins]");
  if (ins) verInsignia(ins.dataset.ins);
  if (e.target.closest("#guardar-club")) {
    const v = $("#nom-club").value.trim().slice(0, 22);
    if (v) { CONFIG.club = v; guardarConfig(); $("#club-ok").textContent = `Listo. Tus próximos equipos se llamarán ${v}.`; }
  }
});
// Íconos de objetos (sprites de PokéAPI)
export const ITEM_SPRITE = { restos: "leftovers", cinta_eleccion: "choice-band", gafas_eleccion: "choice-specs", panuelo_eleccion: "choice-scarf",
  vidasfera: "life-orb", chaleco_asalto: "assault-vest", banda_focus: "focus-sash", lupa: "wide-lens", polvo_brillo: "bright-powder",
  casco_dentado: "rocky-helmet", garra_rapida: "quick-claw", cinturon_experto: "expert-belt", baya_zidra: "sitrus-berry", cinta_fuerte: "muscle-band", mineral_evolutivo: "eviolite" };
export const iconoObjeto = (o, clase = "") => `<img class="item-ico${clase ? " " + clase : ""}" src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${ITEM_SPRITE[o]}.png" alt="">`;
