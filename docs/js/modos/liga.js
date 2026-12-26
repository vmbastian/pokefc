// Liga Bebé (/baby).
import * as GUARDADO from "../guardado.js?v=202612261507";
import { Azar, derivar } from "../azar.js?v=202612261507";
import * as COL from "../coleccion.js?v=202612261507";
import { nuevoEquipo, revisarEvoluciones } from "../draft.js?v=202612261507";
import { simular } from "../partido.js?v=202612261507";
import * as MUS from "../musica.js?v=202612261507";
import { REGIONES, sortearClubes } from "../equipos.js?v=202612261507";
import { inicio } from "../paginas/inicio.js?v=202612261507";
import { ir, pantalla } from "../rutas.js?v=202612261507";
import { sumarEst } from "../torneo.js?v=202612261507";
import { bancaHTML, canchaHTML } from "../ui/cancha.js?v=202612261507";
import { $, BUSQUEDA, equipoClub, esc, ESTADO, img, miEntrenador, overlay, POR_ID } from "../ui/comun.js?v=202612261507";
import { armarEquipo, draftCompletoUI, elegirEvoluciones, registrarPartido } from "../ui/draft.js?v=202612261507";
import { insigniasHTML, prePartido, verPartido } from "../ui/partido.js?v=202612261507";
import { estadisticasHTML } from "../ui/tablas.js?v=202612261507";
import { frescuraDe, semanaPokeNav } from "../ui/pokenav.js?v=202612261507";
import { medallasLibres, subirPlantel } from "./copa.js?v=202612261507";

// ---------- Liga Bebé ----------
// Todos contra todos, ida y vuelta. Con un número impar de equipos, uno descansa cada fecha.
function fixtureIdaVuelta(n) {
  const ids = [...Array(n).keys()];
  if (n % 2) ids.push(-1);
  const m = ids.length, rondas = [];
  let arr = [...ids];
  for (let r = 0; r < m - 1; r++) {
    const ps = [];
    for (let i = 0; i < m / 2; i++) {
      const a = arr[i], b = arr[m - 1 - i];
      if (a !== -1 && b !== -1) ps.push(r % 2 ? [b, a] : [a, b]);
    }
    rondas.push(ps);
    arr = [arr[0], arr[m - 1], ...arr.slice(1, m - 1)];
  }
  return [...rondas, ...rondas.map((ps) => ps.map(([a, b]) => [b, a]))];
}

// Divisiones de la Liga Bebé. La 3 es la más baja. Los 2 primeros suben y los 2 últimos bajan.
// [nombre, ícono, calidad de los rivales (ofertas entre las que eligen), entrenamiento extra, multiplicador de medallas]
const DIV_LIGA = { 1: ["Primera División", "🥇", 3, 1, 2], 2: ["Segunda División", "🥈", 2, 0, 1.5], 3: ["Tercera División", "🥉", 1, 0, 1] };
const DIV_SUBEN = 2, DIV_BAJAN = 2;
const divLiga = (col) => Math.min(3, Math.max(1, col.liga?.div || 3));
const ordenLiga = (equipos, tabla) => equipos.map((e, i) => i).sort((x, y) => tabla[y].pts - tabla[x].pts
  || (tabla[y].gf - tabla[y].gc) - (tabla[x].gf - tabla[x].gc) || tabla[y].gf - tabla[x].gf);
function tablaLigaHTML(equipos, tabla, div = 0) {
  const orden = ordenLiga(equipos, tabla), n = equipos.length;
  const zona = (k) => (div > 1 && k < DIV_SUBEN ? "sube" : div && div < 3 && k >= n - DIV_BAJAN ? "baja" : div === 1 && k === 0 ? "corona" : "");
  return `<table class="notas tabla-liga"><tr><td>#</td><td>Equipo</td><td>PJ</td><td>G</td><td>E</td><td>P</td><td>DG</td><td><b>Pts</b></td></tr>
    ${orden.map((i, k) => { const t = tabla[i], dg = t.gf - t.gc;
      return `<tr class="${i === 0 ? "mio" : ""} ${zona(k)}"><td>${k + 1}</td><td>${esc(equipos[i].nombre)}${equipos[i].ciudad ? `<br><small style="color:var(--suave)">${equipos[i].ciudad}</small>` : ""}</td><td>${t.pj}</td><td>${t.g}</td><td>${t.e}</td><td>${t.p}</td><td>${dg > 0 ? "+" : ""}${dg}</td><td class="nota-n">${t.pts}</td></tr>`; }).join("")}</table>
    ${div ? `<p class="ley-liga">${div > 1 ? `<span class="sube">Suben ${DIV_SUBEN}</span>` : `<span class="corona">El primero es campeón de la Liga Bebé</span>`}${div < 3 ? `<span class="baja">Bajan ${DIV_BAJAN}</span>` : ""}</p>` : ""}`;
}

// Antes de la temporada. Muestra en qué división estás, las reglas y tus medallas.
function previaLiga(col) {
  const div = divLiga(col), temp = (col.liga?.temp || 0) + 1, tit = col.liga?.titulos || {};
  MUS.tocar(["liga-bebe", "menu"]);
  return new Promise((ok) => {
    pantalla(`<div class="centro-copa previa-liga"><div class="centro-cab"><h2>Liga Bebé</h2><div class="medallas-c"><span>🏅 <b>${medallasLibres(col)}</b> ${medallasLibres(col) === 1 ? "medalla" : "medallas"}</span></div></div>
      <p class="sub">Temporada ${temp}. Arma un equipo de bebés y pelea el ascenso.</p>
      <div class="divisiones">${[1, 2, 3].map((d) => { const [n, ico, , extra, mult] = DIV_LIGA[d];
        return `<div class="div-liga ${d === div ? "on" : ""}">${d === div ? `<span class="aqui">Estás aquí</span>` : ""}<span class="div-ico">${ico}</span><b>${n}</b>
          <small>${d === 3 ? "Rivales normales" : d === 2 ? "Rivales más fuertes" : `Rivales más fuertes y +${extra} en todo`}</small>
          <small>Medallas ×${String(mult).replace(".", ",")}</small>${tit[d] ? `<span class="titulos">🏆 ×${tit[d]}</span>` : ""}</div>`; }).join("")}</div>
      <div class="reglas-liga">
        <div><span>⬆️</span>Los ${DIV_SUBEN} primeros suben de división y los ${DIV_BAJAN} últimos bajan.</div>
        <div><span>🐣</span>Tus bebés evolucionan en plena temporada con nota 7 o si son la figura. Por cada partido sin evolucionar se les pide 0,1 menos.</div>
        <div><span>🏅</span>Cada temporada da Medallas de Copa para el Centro de entrenamiento. Más en las divisiones altas.</div></div>
      <div class="fila"><button class="btn acento" id="ok">Jugar la temporada</button><button class="btn sec" id="volver">Volver</button></div></div>`);
    $("#ok").onclick = ok; $("#volver").onclick = inicio;
  });
}

// Fin de temporada. Sube o baja de división y da medallas. Devuelve el aviso.
function cierreTemporada(col, div, puesto, ganados) {
  const sube = div > 1 && puesto <= DIV_SUBEN, baja = div < 3 && puesto > 6 - DIV_BAJAN;
  const nueva = sube ? div - 1 : baja ? div + 1 : div;
  const m = Math.round((1 + Math.ceil(ganados / 2) + (puesto === 1 ? 3 : 0) + (sube ? 2 : 0)) * DIV_LIGA[div][4]);
  const tit = { ...(col.liga?.titulos || {}) };
  if (puesto === 1) tit[div] = (tit[div] || 0) + 1;
  col.liga = { div: nueva, t: Date.now(), temp: (col.liga?.temp || 0) + 1, titulos: tit };
  col.medallasCopa = (col.medallasCopa || 0) + m;
  const [nn, ico] = DIV_LIGA[nueva];
  const txt = div === 1 && puesto === 1 ? `👑 ¡Campeón de la Primera División! Eres el mejor de la Liga Bebé.`
    : sube ? `⬆️ ¡Ascenso! La próxima temporada juegas en ${ico} ${nn}.`
    : baja ? `⬇️ Descenso. La próxima temporada juegas en ${ico} ${nn}.`
    : `Te mantienes en ${ico} ${nn}.`;
  return `<div class="aviso div-fin ${sube || (div === 1 && puesto === 1) ? "sube" : baja ? "baja" : ""}">${txt}</div>
    <div class="aviso medallas-fin">🏅 Ganaste ${m} ${m === 1 ? "Medalla" : "Medallas"} de Copa. Gástalas en el Centro de entrenamiento de las Copas.</div>`;
}

export async function ligaBebe(rean = null) {
  const semilla = rean ? rean.semilla : `liga-${Math.random().toString(36).slice(2, 10)}`;
  const col = COL.cargar();
  let equipos, tabla, region, f0 = 0, est = {};
  const enDraft = rean?.etapa === "draft";
  const div = rean?.div || divLiga(col);
  const [nomDiv, icoDiv, calDiv, extraDiv] = DIV_LIGA[div];
  if (rean && !enDraft) ({ equipos, tabla, region, f: f0, est = {} } = rean);
  else {
    const rng = new Azar();
    let eq0, usados;
    if (enDraft) { eq0 = rean.eq; usados = new Set(rean.usados); }
    else {
      await previaLiga(col);
      const { nombre, formacion } = await armarEquipo(`Liga Bebé · ${nomDiv}`);
      eq0 = miEntrenador(nuevoEquipo(nombre, formacion));
      eq0.soloBebes = true; eq0.piedras = 1;
      // Evento muy raro: 7 Eevees quieren jugar en tu equipo (con ?eevee en la dirección sale siempre)
      if (/[?&]eevee\b/.test(BUSQUEDA) || rng.random() < 1 / 150) {
        eq0.lluviaEevee = 7;
        await overlay("¡Lluvia de Eevees!", "Siete Eevees se colaron en tu draft. Cuando evolucionen, tú eliges en qué eeveelución se convierte cada uno.", "¡Vamos!");
      }
      usados = new Set();
    }
    await draftCompletoUI(eq0, usados, () => rng,
      `<div class="aviso">${eq0.lluviaEevee ? "🌧️ Lluvia de Eevees. " : ""}Liga Bebé, ${nomDiv}. Solo salen Pokémon en su primera etapa. Evolucionan durante la liga con nota 7 o si son la figura, y cada partido sin evolucionar se les pide 0,1 menos. Tienes 1 Piedra Eterna para frenar una evolución que no te convenga.</div>`,
      () => GUARDADO.guardar("liga", { semilla, div, eq: eq0, usados: [...usados], etapa: "draft", f: 0 }));
    region = rng.choice(REGIONES);
    eq0.ligaRegion = region;
    equipos = [eq0, ...sortearClubes(rng, 5, region).map((c) => {
      const r = equipoClub(c, rng, usados, calDiv, { soloBebes: true });
      if (extraDiv) subirPlantel(r, extraDiv);   // en Primera vienen más entrenados
      return r;
    })];
    tabla = equipos.map(() => ({ pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, pts: 0 }));
    COL.registrarEquipo(col, equipos[0]); COL.guardar(col);
  }
  const eq = equipos[0];
  const fechas = fixtureIdaVuelta(equipos.length);
  const anotar = (i, gf, gc) => {
    const t = tabla[i]; t.pj++; t.gf += gf; t.gc += gc;
    if (gf > gc) { t.g++; t.pts += 3; } else if (gf === gc) { t.e++; t.pts += 1; } else t.p++;
  };
  for (let f = f0; f < fechas.length; f++) {
    const partidos = fechas[f];
    // PokéNav. Antes de cada fecha (menos la primera) hay una semana con viernes y sábado libres
    if (f > 0 && !(rean && f === f0 && rean.contado === f)) await semanaPokeNav(eq, { clave: `liga-${f}`, titulo: `${nomDiv} · semana de la fecha ${f + 1}`, liga: true, num: f,
      rival: (() => { const m = partidos.find(([a, b]) => a === 0 || b === 0); return m ? equipos[m[0] === 0 ? m[1] : m[0]] : null; })(),
      partido: (() => { const m = partidos.find(([a, b]) => a === 0 || b === 0); return m ? `Fecha ${f + 1} vs ${equipos[m[0] === 0 ? m[1] : m[0]].nombre}` : `Fecha ${f + 1}`; })(),
      guardar: () => GUARDADO.guardar("liga", { semilla, div, region, f, equipos: GUARDADO.clonar(equipos), tabla: GUARDADO.clonar(tabla), est: GUARDADO.clonar(est), contado: null }),
      semillaBusca: (i, x = "partido") => derivar(semilla, "busca", f, i, x),
      rivalBusca: (i) => {
        const r = derivar(semilla, "busca", f, i, "rival"), e = equipoClub(sortearClubes(r, 1, region)[0], r, new Set(), calDiv, { soloBebes: true });
        if (extraDiv) subirPlantel(e, extraDiv);
        return e;
      } });
    // Guardado al inicio de cada fecha. Si ya se contó mi partido de esta fecha, no se vuelve a contar.
    const inicioFecha = { semilla, div, region, f, equipos: GUARDADO.clonar(equipos), tabla: GUARDADO.clonar(tabla), est: GUARDADO.clonar(est) };
    const contado = rean && f === f0 && rean.contado === f;
    GUARDADO.guardar("liga", { ...inicioFecha, contado: contado ? f : null });
    const mio = partidos.find(([a, b]) => a === 0 || b === 0);
    await new Promise((ok) => {
      pantalla(`<h2>${icoDiv} ${nomDiv} de ${region} · fecha ${f + 1} de ${fechas.length}</h2>
        <div class="vs"><div class="carta">${tablaLigaHTML(equipos, tabla, div)}</div>
        <div><h3>Partidos de la fecha</h3><div class="lista-j">${partidos.map(([a, b]) => `<div class="it" style="grid-template-columns:1fr auto 1fr">
          <b>${esc(equipos[a].nombre)}</b><span>vs</span><b style="text-align:right">${esc(equipos[b].nombre)}</b></div>`).join("")}</div>
          ${mio ? "" : `<div class="aviso">Te toca fecha libre. Tus jugadores descansan.</div>`}
          <div class="fila" style="margin-top:14px"><button class="btn acento" id="ok">${mio ? "Ir a mi partido" : "Ver los resultados"}</button></div></div></div>`);
      $("#ok").onclick = ok;
    });
    const resultados = [];
    for (const [a, b] of partidos) {
      const esMio = a === 0 || b === 0;
      if (esMio) await prePartido(equipos[a], equipos[b], { titulo: `Fecha ${f + 1} · Liga Bebé`, cambios: true });
      const res = simular(equipos[a], equipos[b], derivar(semilla, "partido", f, a, b), esMio ? { frescura: a === 0 ? [frescuraDe(eq), 1] : [1, frescuraDe(eq)] } : {});
      anotar(a, res.goles[0], res.goles[1]); anotar(b, res.goles[1], res.goles[0]);
      sumarEst(est, res, equipos[a], equipos[b]);   // goleadores, asistentes y notas de la liga
      // Evoluciones. Las de la CPU se aplican al tiro, las mías se eligen después del partido
      // En la última fecha ya no hay evoluciones (la liga se acabó)
      const evos = f === fechas.length - 1 ? [] : [a, b].flatMap((i) => revisarEvoluciones(POR_ID, equipos[i], res, derivar(semilla, "evo", f, i), i === 0, { soloExcelente: true }).map((e) => ({ ...e, eq: equipos[i] })));
      resultados.push({ a, b, res, evos });
      // El empujón del PokéNav (0,5 menos de nota para evolucionar) dura un partido
      if (esMio) for (const j of [...eq.casillas.map((c) => c.jug).filter(Boolean), ...eq.banca]) delete j.empujon;
      if (esMio) {
        const lado = a === 0 ? "A" : "B";
        const nuevas = contado ? [] : registrarPartido(col, res, lado);
        const propias = evos.filter((e) => e.eq === eq);
        if (propias.length && !contado) COL.dar(col, "evolucion", nuevas);
        COL.guardar(col);
        GUARDADO.guardar("liga", { ...inicioFecha, contado: f });
        const extra = propias.map((e) => `<div class="aviso evo">${img(e.antes, 'style="width:48px;height:48px;vertical-align:middle"')} ${esc(e.texto)}</div>`).join("") + insigniasHTML(nuevas);
        await verPartido(res, equipos[a], equipos[b], { titulo: `Fecha ${f + 1}`, lado, extraFinal: extra });
        // Elige la forma si hay varias, o frena la evolución con la Piedra Eterna
        await elegirEvoluciones(propias, eq, { piedra: true });
      }
    }
    COL.registrarEquipo(col, eq); COL.guardar(col);
    await new Promise((ok) => {
      const evosOtros = resultados.flatMap((r) => r.evos.filter((e) => e.eq !== eq));
      pantalla(`<h2>Resultados · fecha ${f + 1}</h2>
        <div class="vs"><div><div class="lista-j">${resultados.map(({ a, b, res }) => `<div class="it" style="grid-template-columns:1fr auto 1fr">
          <b>${esc(equipos[a].nombre)}</b><span class="nota-n">${res.goles[0]} - ${res.goles[1]}</span><b style="text-align:right">${esc(equipos[b].nombre)}</b></div>`).join("")}</div>
          ${evosOtros.length ? `<h3 style="margin-top:14px">Evoluciones en otros equipos</h3>${evosOtros.map((e) => `<div class="nota">${img(e.despues, 'style="width:36px;height:36px;vertical-align:middle"')} ${esc(e.eq.nombre)}. ${esc(e.antes.n)} evolucionó a ${esc(e.despues.n)}.</div>`).join("")}` : ""}</div>
        <div class="carta">${tablaLigaHTML(equipos, tabla, div)}</div></div>
        <div class="fila" style="margin-top:14px"><button class="btn acento" id="ok">${f + 1 < fechas.length ? "Siguiente fecha" : "Ver la tabla final"}</button></div>`);
      $("#ok").onclick = ok;
    });
  }
  const orden = ordenLiga(equipos, tabla);
  const campeon = equipos[orden[0]], puesto = orden.indexOf(0) + 1;
  const nuevas = [];
  if (puesto === 1) { COL.dar(col, "liga_bebe", nuevas); COL.registrarCampeon(col, eq, `Liga Bebé · ${nomDiv}`); }
  const aviso = cierreTemporada(col, div, puesto, tabla[0].g);
  COL.guardar(col);
  GUARDADO.borrar();
  ESTADO.enJuego = false;
  pantalla(`<div class="hero"><div><h1>🏆 ${esc(campeon.nombre)}</h1><p>${puesto === 1 ? `¡Campeón de la ${nomDiv}!` : `Campeón de la ${nomDiv}. Terminaste en el puesto ${puesto}.`}</p></div></div>
    ${aviso}${insigniasHTML(nuevas)}
    <div class="vs"><div><h3>Así terminó tu equipo</h3>${canchaHTML(eq)}${bancaHTML(eq)}</div><div class="carta">${tablaLigaHTML(equipos, tabla, div)}</div></div>
    ${estadisticasHTML(est)}
    <div class="fila" style="margin-top:14px;justify-content:center"><button class="btn acento" id="otra">Siguiente temporada</button><button class="btn sec" id="centro">Centro de entrenamiento</button><button class="btn sec" id="ok">Volver al inicio</button></div>`);
  $("#ok").onclick = inicio;
  $("#otra").onclick = () => ir("baby");
  $("#centro").onclick = () => ir("cup");
}
