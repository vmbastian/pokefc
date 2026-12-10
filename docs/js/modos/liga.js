// Liga Bebé (/baby).
import * as GUARDADO from "../guardado.js?v=202612100322";
import { Azar, derivar } from "../azar.js?v=202612100322";
import * as COL from "../coleccion.js?v=202612100322";
import { nuevoEquipo, revisarEvoluciones } from "../draft.js?v=202612100322";
import { simular } from "../partido.js?v=202612100322";
import { REGIONES, sortearClubes } from "../equipos.js?v=202612100322";
import { inicio } from "../paginas/inicio.js?v=202612100322";
import { pantalla } from "../rutas.js?v=202612100322";
import { sumarEst } from "../torneo.js?v=202612100322";
import { bancaHTML, canchaHTML } from "../ui/cancha.js?v=202612100322";
import { $, BUSQUEDA, equipoClub, esc, ESTADO, img, miEntrenador, overlay, POR_ID } from "../ui/comun.js?v=202612100322";
import { armarEquipo, draftCompletoUI, elegirEvoluciones, registrarPartido } from "../ui/draft.js?v=202612100322";
import { insigniasHTML, prePartido, verPartido } from "../ui/partido.js?v=202612100322";
import { estadisticasHTML } from "../ui/tablas.js?v=202612100322";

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

function tablaLigaHTML(equipos, tabla) {
  const orden = equipos.map((e, i) => i).sort((x, y) => tabla[y].pts - tabla[x].pts
    || (tabla[y].gf - tabla[y].gc) - (tabla[x].gf - tabla[x].gc) || tabla[y].gf - tabla[x].gf);
  return `<table class="notas tabla-liga"><tr><td>#</td><td>Equipo</td><td>PJ</td><td>G</td><td>E</td><td>P</td><td>DG</td><td><b>Pts</b></td></tr>
    ${orden.map((i, k) => { const t = tabla[i], dg = t.gf - t.gc;
      return `<tr class="${i === 0 ? "mio" : ""}"><td>${k + 1}</td><td>${esc(equipos[i].nombre)}${equipos[i].ciudad ? `<br><small style="color:var(--suave)">${equipos[i].ciudad}</small>` : ""}</td><td>${t.pj}</td><td>${t.g}</td><td>${t.e}</td><td>${t.p}</td><td>${dg > 0 ? "+" : ""}${dg}</td><td class="nota-n">${t.pts}</td></tr>`; }).join("")}</table>`;
}

export async function ligaBebe(rean = null) {
  const semilla = rean ? rean.semilla : `liga-${Math.random().toString(36).slice(2, 10)}`;
  const col = COL.cargar();
  let equipos, tabla, region, f0 = 0, est = {};
  const enDraft = rean?.etapa === "draft";
  if (rean && !enDraft) ({ equipos, tabla, region, f: f0, est = {} } = rean);
  else {
    const rng = new Azar();
    let eq0, usados;
    if (enDraft) { eq0 = rean.eq; usados = new Set(rean.usados); }
    else {
      const { nombre, formacion } = await armarEquipo("Liga Bebé");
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
      `<div class="aviso">${eq0.lluviaEevee ? "🌧️ Lluvia de Eevees. " : ""}Liga Bebé. Solo salen Pokémon en su primera etapa. Evolucionan durante la liga si sacan nota 7 o cuando suman 3 partidos. Tienes 1 Piedra Eterna para frenar una evolución que no te convenga.</div>`,
      () => GUARDADO.guardar("liga", { semilla, eq: eq0, usados: [...usados], etapa: "draft", f: 0 }));
    region = rng.choice(REGIONES);
    eq0.ligaRegion = region;
    equipos = [eq0, ...sortearClubes(rng, 5, region).map((c) => equipoClub(c, rng, usados, 1, { soloBebes: true }))];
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
    // Guardado al inicio de cada fecha. Si ya se contó mi partido de esta fecha, no se vuelve a contar.
    const inicioFecha = { semilla, region, f, equipos: GUARDADO.clonar(equipos), tabla: GUARDADO.clonar(tabla), est: GUARDADO.clonar(est) };
    const contado = rean && f === f0 && rean.contado === f;
    GUARDADO.guardar("liga", { ...inicioFecha, contado: contado ? f : null });
    const mio = partidos.find(([a, b]) => a === 0 || b === 0);
    await new Promise((ok) => {
      pantalla(`<h2>Liga Bebé de ${region} · fecha ${f + 1} de ${fechas.length}</h2>
        <div class="vs"><div class="carta">${tablaLigaHTML(equipos, tabla)}</div>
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
      const res = simular(equipos[a], equipos[b], derivar(semilla, "partido", f, a, b));
      anotar(a, res.goles[0], res.goles[1]); anotar(b, res.goles[1], res.goles[0]);
      sumarEst(est, res, equipos[a], equipos[b]);   // goleadores, asistentes y notas de la liga
      // Evoluciones. Las de la CPU se aplican al tiro, las mías se eligen después del partido
      const evos = [a, b].flatMap((i) => revisarEvoluciones(POR_ID, equipos[i], res, derivar(semilla, "evo", f, i), i === 0).map((e) => ({ ...e, eq: equipos[i] })));
      resultados.push({ a, b, res, evos });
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
        <div class="carta">${tablaLigaHTML(equipos, tabla)}</div></div>
        <div class="fila" style="margin-top:14px"><button class="btn acento" id="ok">${f + 1 < fechas.length ? "Siguiente fecha" : "Ver la tabla final"}</button></div>`);
      $("#ok").onclick = ok;
    });
  }
  const orden = equipos.map((e, i) => i).sort((x, y) => tabla[y].pts - tabla[x].pts
    || (tabla[y].gf - tabla[y].gc) - (tabla[x].gf - tabla[x].gc) || tabla[y].gf - tabla[x].gf);
  const campeon = equipos[orden[0]];
  const nuevas = [];
  if (orden[0] === 0) COL.dar(col, "liga_bebe", nuevas);
  COL.guardar(col);
  GUARDADO.borrar();
  ESTADO.enJuego = false;
  pantalla(`<div class="hero"><div><h1>🏆 ${esc(campeon.nombre)}</h1><p>${orden[0] === 0 ? "¡Campeón de la Liga Bebé!" : `Campeón de la Liga Bebé. Terminaste en el puesto ${orden.indexOf(0) + 1}.`}</p></div></div>
    ${insigniasHTML(nuevas)}
    <div class="vs"><div><h3>Así terminó tu equipo</h3>${canchaHTML(eq)}${bancaHTML(eq)}</div><div class="carta">${tablaLigaHTML(equipos, tabla)}</div></div>
    ${estadisticasHTML(est)}
    <div class="fila" style="margin-top:14px"><button class="btn acento" id="ok">Volver al inicio</button></div>`);
  $("#ok").onclick = inicio;
}
