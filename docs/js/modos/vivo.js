// Torneo LIVE en un dispositivo.
import { trofeoDe, TROFEOS, trofeoSVG } from "../trofeos.js?v=1";
import { Azar } from "../azar.js?v=1";
import { autoAsignar, FORMACIONES, OBJETOS } from "../base.js?v=1";
import * as COL from "../coleccion.js?v=1";
import { draftCompleto, nuevoEquipo, revisarEvoluciones, TAM_BANCA } from "../draft.js?v=1";
import { simular } from "../partido.js?v=1";
import { ENTRENADORES, sortearClubes } from "../equipos.js?v=1";
import { inicio } from "../paginas/inicio.js?v=1";
import { pantalla } from "../rutas.js?v=1";
import { anotarLlave, anotarStats, copiaEq, crucesLlave, dano, nuevaLlave, sumarEst, VIDAS } from "../torneo.js?v=1";
import { canchaHTML, pantallaCambios } from "../ui/cancha.js?v=1";
import { $, $$, colorValido, CONFIG, equipoClub, esc, ESTADO, guardarConfig, miEntrenador, overlay, POR_ID } from "../ui/comun.js?v=1";
import { draftCompletoUI, elegirEvoluciones, registrarPartido, turnoDraft } from "../ui/draft.js?v=1";
import { avisoLlave, llaveVivoHTML, marcadorRes, sorteoLlave } from "../ui/llave.js?v=1";
import { verPartido } from "../ui/partido.js?v=1";
import { aplicarRecompensa, opcionesRecompensa, tarjetaRec } from "../ui/recompensas.js?v=1";
import { estadisticasHTML, tablaStats } from "../ui/tablas.js?v=1";

export async function copaVivo() {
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
  ESTADO.enJuego = false;
  pantalla(`<div class="tl-final">
    <div class="aviso campeon tl-campeon">${trofeoSVG(trofeo, { alto: 120 })}<div><small>${TROFEOS[trofeo].n} · Torneo LIVE</small>
      <span class="tl-c-nom">¡${esc(campeon.eq.nombre)} es campeón!</span><span class="sub">${esc(campeon.eq.formacion)}</span></div></div>
    <div class="tl-fila ${ll ? "lv-fin" : ""}"><div class="tl-col-cancha">${canchaHTML(campeon.eq)}</div>
      <div class="carta tl-col-tabla"><h3>${ll ? "La llave" : "Tabla final"}</h3>${ll ? llaveVivoHTML(ll, infoLl, { trofeo }) : tabla()}
        <div class="fila" style="margin-top:14px;justify-content:center"><button class="btn acento" id="ok">Volver al inicio</button></div></div></div>
    ${estadisticasHTML(est)}</div>`);
  $("#ok").onclick = inicio;
}
