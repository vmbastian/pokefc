// La cancha con el equipo, la banca y la pantalla de cambios.
import { OBJETOS } from "../base.js?v=202612210025";
import { nombreCorto, pEnCasilla, pie, ratingEn, TAM_BANCA } from "../draft.js?v=202612210025";
import { artistaDe } from "../equipos.js?v=202612210025";
import { pantalla } from "../rutas.js?v=202612210025";
import { $, colorValido, esc, img, imgEntrenador } from "./comun.js?v=202612210025";
import { iconoObjeto, ITEM_SPRITE, regFicha, SIGLAS } from "./fichas.js?v=202612210025";

export const LINEAS_CANCHA = `<div class="l" style="left:-2px;right:-2px;top:50%;height:0"></div>
    <div class="l" style="left:calc(50% - 15%);width:30%;aspect-ratio:1;top:50%;transform:translateY(-50%);border-radius:50%"></div>
    <div class="l" style="left:22%;right:22%;bottom:-2px;height:15%"></div><div class="l" style="left:22%;right:22%;top:-2px;height:15%"></div>`;
export function canchaHTML(eq, { oferta = null, clic = false, colorBase = colorValido(eq.color) || "var(--a)" } = {}) {
  const lineas = `<div class="l" style="left:-2px;right:-2px;top:50%;height:0"></div>
    <div class="l" style="left:calc(50% - 15%);width:30%;aspect-ratio:1;top:50%;transform:translateY(-50%);border-radius:50%"></div>
    <div class="l" style="left:22%;right:22%;bottom:-2px;height:15%"></div><div class="l" style="left:22%;right:22%;top:-2px;height:15%"></div>`;
  const slots = eq.casillas.map((c, i) => {
    const pos = `left:${c.x}%;bottom:${(8 + c.y * 0.84).toFixed(1)}%`;
    if (c.jug) {
      const pc = pEnCasilla(eq, i), r = ratingEn(pc, c, c.jug.perfil);
      const obj = c.jug.obj ? ` · ${OBJETOS[c.jug.obj].n}` : "";
      return `<div class="slot" style="${pos}" data-ficha="${regFicha(pc !== c.jug.p ? { ...c.jug, p: pc, capitan: eq.capitan === i } : c.jug, c)}">${img(c.jug.p)}${eq.capitan === i ? `<span class="cap" title="Capitán">C</span>` : ""}${c.jug.obj && ITEM_SPRITE[c.jug.obj] ? iconoObjeto(c.jug.obj, "item-slot") : ""}<div class="base" style="background:${colorBase}"></div>
        <span class="etq">${esc(nombreCorto(c.jug.p))}</span><span class="num" title="${SIGLAS[c.etq] || c.etq}">${c.etq} ${r}</span></div>`;
    }
    const puede = clic && oferta && c.rol !== "POR";
    const r = oferta ? ratingEn(oferta, c, pie(oferta)) : null;
    return `<button class="slot ${puede ? "puede" : ""}" style="${pos}" data-slot="${i}" ${puede ? "" : "disabled"}>
      <div class="hueco" title="${SIGLAS[c.etq] || c.etq}"${colorValido(eq.color) ? ` style="background:color-mix(in srgb,${eq.color} 55%,transparent)"` : ""}>${c.etq}</div>${r !== null && c.rol !== "POR" ? `<span class="num ${r >= 80 ? "alto" : ""}">${r}</span>` : ""}</button>`;
  }).join("");
  return `<div class="cancha">${lineas}${slots}</div>`;
}
export const bancaHTML = (eq) => `<div class="banca">${eq.entrenador ? `<div class="dt" title="${esc(eq.dt || "")}">${imgEntrenador(eq.entrenador)}<span>DT ${esc(eq.dt || "")}</span>${artistaDe(eq.entrenador) ? `<small class="by">by ${esc(artistaDe(eq.entrenador))}</small>` : ""}</div>` : ""}
  <b style="font-size:14px">Banca</b>${Array.from({ length: TAM_BANCA }, (_, i) => {
  const b = eq.banca[i];
  return `<div class="s" ${b ? `data-ficha="${regFicha(b, null)}"` : `title="Libre"`}>${b ? img(b.p) : ""}${b?.obj && ITEM_SPRITE[b.obj] ? iconoObjeto(b.obj, "item-sup") : ""}</div>`;
}).join("")}</div>`;

// Ventana con la formación para elegir capitán o hacer cambios (banca ↔ titulares).
// modo "capitan" toca a un jugador y listo. modo "cambios" toca a uno de la banca y después su puesto, o al revés.
export function editarEquipo(eq, modo = "cambios", color = "var(--a)") {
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
        const j = c.jug, r = ratingEn(pEnCasilla(eq, i), c, j.perfil);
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
        return `<button class="s ${sel?.banca === i ? "sel" : ""}" data-banca="${i}" title="${esc(b.p.n)}">${img(b.p)}${b.obj && ITEM_SPRITE[b.obj] ? iconoObjeto(b.obj, "item-sup") : ""}${extra}</button>`;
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
export function pantallaCambios(eq, titulo = "Tu equipo para la próxima ronda") {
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
