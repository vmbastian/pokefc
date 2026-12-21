// Colección y Pokédex (/collection).
import * as COL from "../coleccion.js?v=202612211745";
import { pantalla } from "../rutas.js?v=202612211745";
import { $, $$, esc, GENERACIONES, img, POOL, POR_ID } from "../ui/comun.js?v=202612211745";
import { verMote } from "../ui/fichas.js?v=202612211745";

// ---------- Colección ----------
export function coleccion() {
  const c = COL.cargar();
  const finales = POOL.length;
  const shinies = new Set(c.shinies.map((s) => s.id));
  const motes = Object.entries(c.motes || {}).filter(([id, t]) => t && POR_ID.get(+id)).sort((a, b) => a[1].localeCompare(b[1]));
  pantalla(`<h2>Mi colección</h2><p class="sub">Se guarda en este navegador. No da ventaja en la cancha.</p>
    <div class="grid modos"><div class="carta"><b>Pokédex</b><h1>${c.pokedex.length}<small style="font-size:18px">/${finales}</small></h1></div>
    <div class="carta"><b>Partidos</b><h1>${c.partidos}</h1><span class="nota">${c.victorias} victorias · ${c.goles} goles</span></div>
    <div class="carta"><b>Copas</b><h1>${c.copas}</h1><span class="nota">Mejor ronda alcanzada ${c.mejorCopa}</span></div></div>
    <div class="fila" style="margin-top:14px;justify-content:center"><button class="btn acento" id="ver-dex">📕 Ver Pokédex</button><button class="btn sec" id="ver-fama">🏆 Salón de la fama</button></div>
    <h3 style="margin-top:18px">Shinies (${c.shinies.length})</h3>
    <div class="banca">${c.shinies.length ? c.shinies.map((s) => `<button class="s mote-btn" data-mote="${s.id}" title="${esc(COL.moteDe(c, s.id) || s.n)} · ${s.fecha}">${img({ ...POR_ID.get(s.id), shiny: true })}</button>`).join("") : "<span class='nota'>Todavía ninguno.</span>"}</div>
    <h3 style="margin-top:18px">Motes (${motes.length})</h3>
    <p class="sub">Toca un Pokémon de tu Pokédex para ponerle mote.</p>
    ${motes.length ? `<div class="motes">${motes.map(([id, t]) => `<button class="mote-chip" data-mote="${id}">${img(shinies.has(+id) ? { ...POR_ID.get(+id), shiny: true } : POR_ID.get(+id))}<span><b>${esc(t)}</b><small>${esc(POR_ID.get(+id).n)}</small></span></button>`).join("")}</div>` : ""}
    <h3 style="margin-top:18px">Insignias (${Object.keys(c.insignias).length}/${Object.keys(COL.INSIGNIAS).length})</h3>
    <div class="insignias">${Object.entries(COL.INSIGNIAS).map(([k, [n, d]]) => `<button class="insignia ${c.insignias[k] ? "" : "no"}" data-ins="${k}"><img class="ins-ico" src="${COL.iconoInsignia(k)}" alt="" loading="lazy"><div><b>${n}</b><span class="nota">${d}</span>${c.insignias[k] ? `<span class="ins-fecha">✓ ${c.insignias[k]}</span>` : ""}</div></button>`).join("")}</div>`);
  $("#ver-dex").onclick = () => pokedex(1);
  $("#ver-fama").onclick = salonFama;
  $$("[data-mote]").forEach((b) => (b.onclick = () => verMote(+b.dataset.mote, coleccion)));
}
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
      const sh = shinies.has(i), si = tengo.has(i), mote = si ? COL.moteDe(c, i) : "", gal = COL.galardonDe(c, i);
      const tag = si ? "button" : "div";
      return `<${tag} class="dex-p ${si ? "mote-btn" : "falta"} ${sh ? "sh" : ""}" ${si ? `data-mote="${i}"` : ""} title="#${String(i).padStart(4, "0")} ${esc(p.n)}${mote ? ` · ${esc(mote)}` : ""}${sh ? " · Variocolor obtenido" : ""}${gal ? ` · ${gal.nombre} (${gal.n} ${gal.n === 1 ? "título" : "títulos"})` : ""}">
        ${img(sh ? { ...p, shiny: true } : p)}<small>${String(i).padStart(4, "0")}</small>${mote ? `<em class="dex-mote">${esc(mote)}</em>` : ""}${sh ? `<i>✦</i>` : ""}${gal ? galardonHTML(gal) : ""}</${tag}>`;
    }).join("")}</div>
    <p class="sub" style="margin-top:10px">Toca un Pokémon que tengas para ponerle mote.</p>
    <div class="fila" style="margin-top:14px"><button class="btn sec" id="volver">Volver a mi colección</button></div>`);
  $$("[data-gen]").forEach((b) => (b.onclick = () => pokedex(+b.dataset.gen)));
  $$("[data-mote]").forEach((b) => (b.onclick = () => verMote(+b.dataset.mote, () => pokedex(gen))));
  $("#volver").onclick = coleccion;
}

// ---------- Salón de la fama ----------
// Galardón de cada especie. El color sube con los títulos (bronce 1, plata 3, oro 5, leyenda 10).
export const galardonHTML = (gal) => `<span class="gal ${gal.clase}" title="${gal.nombre}">🏆${gal.n}</span>`;
const fechaCorta = (ms) => new Date(ms).toLocaleDateString(document.documentElement.lang || "es", { day: "numeric", month: "short", year: "numeric" });
function salonFama() {
  const c = COL.cargar(), equipos = c.campeones || [];
  const top = Object.entries(c.titulos || {}).filter(([id]) => POR_ID.get(+id)).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 12);
  const spr = (id, sh, cls = "") => { const p = POR_ID.get(id); return p ? `<button class="fama-p mote-btn ${cls}" data-mote="${id}" title="${esc(COL.moteDe(c, id) || p.n)}${cls ? " · Capitán" : ""}">${img(sh ? { ...p, shiny: true } : p)}</button>` : ""; };
  pantalla(`<div class="fama"><h2>🏆 Salón de la fama</h2>
    <p class="sub">Cada Pokémon que sale campeón contigo gana su galardón, aunque no haya evolucionado.</p>
    ${top.length ? `<h3>Galardones</h3><div class="fama-top">${top.map(([id]) => { const gal = COL.galardonDe(c, +id), p = POR_ID.get(+id);
      return `<button class="fama-gal mote-btn" data-mote="${id}">${img(c.shinies.some((s) => s.id === +id) ? { ...p, shiny: true } : p)}<b>${esc(COL.moteDe(c, +id) || p.n)}</b>${galardonHTML(gal)}</button>`; }).join("")}</div>` : ""}
    <h3>Equipos campeones (${equipos.length})</h3>
    ${equipos.length ? `<div class="fama-equipos">${equipos.map((e) => { const sh = new Set(e.s || []), nx = (e.x || []).length;
      return `<div class="carta fama-eq"><div class="fama-cab"><b>${esc(e.n)}</b><span>${esc(e.t)} · ${fechaCorta(e.f)}</span></div>
        <div class="fama-once">${(e.x || []).map((id, i) => spr(id, sh.has(i), i === e.c ? "cap" : "")).join("")}</div>
        ${(e.b || []).length ? `<div class="fama-banca">${e.b.map((id, i) => spr(id, sh.has(nx + i))).join("")}</div>` : ""}</div>`; }).join("")}</div>`
      : `<p class="nota">Todavía no hay campeones. Gana una Copa, la Copa del día, la Liga Bebé o un Torneo LIVE y tu equipo queda aquí.</p>`}
    <div class="fila" style="margin-top:14px;justify-content:center"><button class="btn sec" id="volver">Volver a mi colección</button></div></div>`);
  $$("[data-mote]").forEach((b) => (b.onclick = () => verMote(+b.dataset.mote, salonFama)));
  $("#volver").onclick = coleccion;
}
