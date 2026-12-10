// Copa roguelike (/cup), Copa del día (/daycup) y su ranking (/ranking).
import { trofeoDe, TROFEOS, trofeoSVG } from "../trofeos.js?v=202612100322";
import * as GUARDADO from "../guardado.js?v=202612100322";
import { Azar, derivar } from "../azar.js?v=202612100322";
import { autoAsignar, OBJETOS } from "../base.js?v=202612100322";
import * as COL from "../coleccion.js?v=202612100322";
import { libres, nuevoEquipo, revisarEvoluciones } from "../draft.js?v=202612100322";
import { simular } from "../partido.js?v=202612100322";
import * as NUBE from "../nube.js?v=202612100322";
import * as MUS from "../musica.js?v=202612100322";
import { infoClub, sortearClubes, urlEntrenador } from "../equipos.js?v=202612100322";
import { inicio } from "../paginas/inicio.js?v=202612100322";
import { ir, pantalla } from "../rutas.js?v=202612100322";
import { sumarEst } from "../torneo.js?v=202612100322";
import { canchaHTML } from "../ui/cancha.js?v=202612100322";
import { $, $$, CONFIG, equipoClub, esc, ESTADO, fechaCopaDia, img, miEntrenador, POR_ID, RONDAS } from "../ui/comun.js?v=202612100322";
import { armarEquipo, asignarObjetos, cabezaArmar, draftCompletoUI, elegirEvoluciones, registrarPartido } from "../ui/draft.js?v=202612100322";
import { abrirRutaDesdeSug, insigniasHTML, prePartido, sugerenciasHTML, verPartido } from "../ui/partido.js?v=202612100322";
import { aplicarRecompensa, opcionesRecompensa, tarjetaRec } from "../ui/recompensas.js?v=202612100322";
import { nomJ } from "../ui/sesion.js?v=202612100322";
import { alineacionCorta, botonResultadoDia, botonReto, enlaceX, equipoDesdeCorta, ETAPA_COPA, soloEntrenador } from "../ui/social.js?v=202612100322";
import { estadisticasHTML } from "../ui/tablas.js?v=202612100322";

// Momento exacto en que termina la copa de esta fecha y sale la siguiente (mediodía de Chile de ese día)
function finCopaDia(fecha) {
  const [y, m, d] = fecha.split("-").map(Number), t = Date.UTC(y, m - 1, d, 12);
  const pz = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Santiago", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" })
    .formatToParts(t).map((x) => [x.type, +x.value]));
  return t - (Date.UTC(pz.year, pz.month - 1, pz.day, pz.hour, pz.minute) - t);
}

const resumenCopa = (rs) => {
  const g = rs.filter((r) => r.gano).length, gf = rs.reduce((a, r) => a + r.gf, 0), gc = rs.reduce((a, r) => a + r.gc, 0);
  return [`${g} ${g === 1 ? "victoria" : "victorias"}`, `${gf} goles a favor`, `${gc} en contra`];
};
// Llave de la copa: tu camino ronda por ronda, con el rival de cada una y los resultados ya jugados
function llaveHTML(eq, rivales, resultados, actual, avanza = false) {
  const filas = RONDAS.map(([ronda], i) => {
    const club = rivales[i], info = infoClub(club.c), em = (info.e || []).map((id) => POR_ID.get(id)).find(Boolean);
    const r = resultados[i];
    const estado = r ? (r.gano ? "gano" : "perdio") : i + 1 === actual ? "actual" : "futuro";
    const marcador = r ? `<span class="ll-res">${r.gf}-${r.gc}${r.pen ? " (p)" : ""}</span>` : i + 1 === actual ? `<span class="ll-res">Ahora</span>` : "";
    return `<div class="ll-fila ${estado} ${avanza && i + 1 === actual ? "llega" : ""}" style="--d:${i * 0.12}s">
      <span class="ll-ronda">${ronda}</span>
      <div class="ll-caja"><span class="vs-mini">vs</span>
        <span class="ll-rival">${em ? img(em) : ""}<b>${esc(club.n)}</b></span>${marcador}</div></div>`;
  }).reverse().join("");
  return `<div class="llave"><div class="ll-copa" title="${TROFEOS[eq.trofeo || "esfera"].n}">${trofeoSVG(eq.trofeo, { alto: 64 })}</div>${filas}</div>`;
}
export async function copa(delDia = false, rean = null) {
  const fecha = rean ? rean.fecha : fechaCopaDia();
  const semilla = rean ? rean.semilla : delDia ? `copa-del-dia-${fecha}` : `copa-${Math.random().toString(36).slice(2, 10)}`;
  const modo = delDia ? "dia" : "copa";
  const col = COL.cargar();
  let eq, inventario, usados, rivales, huboPenales = false, rondaFinal = 0, difTotal = 0, resultadosLlave = [], n0 = 1, etapa = "previa", est = {};
  let cierreDia = null;   // registro de la Copa del día (puntaje, oficial y el aviso del ranking)
  const enDraft = rean?.etapa === "draft";   // se recargó a mitad del draft
  if (rean && !enDraft) {
    ({ eq, inventario, rivales, huboPenales, rondaFinal, difTotal, resultadosLlave, est = {} } = rean);
    usados = new Set(rean.usados); n0 = rean.n; etapa = rean.etapa;
  } else {
    // La Copa del día se juega una sola vez por día (aunque se abandone a la mitad)
    const hecha = !enDraft && delDia && col.copasDia?.[fecha];
    if (hecha) {
      // Ya jugada: cuenta regresiva, tu equipo de hoy, el top del ranking y otras cosas para hacer
      const fin = finCopaDia(fecha);
      const eqHoy = hecha.alin ? equipoDesdeCorta(hecha.alin, hecha.equipo) : null;
      if (eqHoy) miEntrenador(eqHoy);
      const racha = COL.racha(col, fecha);
      MUS.tocar(["copa-dia", "menu"]);
      pantalla(`<div class="ya-jugada"><div class="carta">${cabezaArmar(`Copa del día · ${fecha}`)}
          <div class="ya-res"><div><small>Tu resultado</small><b>${hecha.enCurso ? "—" : hecha.puntaje}</b><span>${hecha.enCurso ? "La dejaste a medias" : "puntos"}</span></div>
            <div><small>La próxima copa sale en</small><b id="cuenta">--:--:--</b><span>Una por día, la misma para todos</span></div>
            ${racha.n ? `<div><small>Tu racha</small><b>🔥 ${racha.n}</b><span>${racha.n === 1 ? "día" : "días seguidos"}</span></div>` : ""}</div>
          ${hecha.enCurso ? "" : `<div class="fila res-dia">${botonResultadoDia(fecha)}${eqHoy ? botonReto(eqHoy, "⚔️ Retar con mi equipo de hoy") : ""}</div>`}
          ${eqHoy ? `<h3 style="margin:14px 0 6px">Tu equipo de hoy · ${esc(hecha.equipo)}</h3><div class="alin-rk">${canchaHTML(eqHoy)}</div>` : ""}
          <div class="fila" style="margin-top:14px"><button class="btn acento" id="ver-rank">Ranking completo</button><button class="btn sec" id="volver">Volver</button></div></div>
        <div class="carta"><h3 style="margin-top:0">🏆 Top de hoy</h3><div id="top-hoy"><p class="sub">Cargando...</p></div></div></div>
        ${sugerenciasHTML()}`);
      $("#ver-rank").onclick = () => ir("ranking"); $("#volver").onclick = inicio;
      $$("[data-sug]").forEach((b) => (b.onclick = () => abrirRutaDesdeSug(b.dataset.sug)));
      const tic = () => {
        const el = $("#cuenta"); if (!el) return clearInterval(t);
        const s = Math.max(0, Math.floor((fin - Date.now()) / 1000));
        el.textContent = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((x) => String(x).padStart(2, "0")).join(":");
      };
      const t = setInterval(tic, 1000); tic();
      // La sesión puede tardar en estar lista si se entró directo a /daycup: se reintenta una vez
      const top = () => NUBE.rankingCopaDia(fecha, 5).catch(() => new Promise((r) => setTimeout(r, 1500)).then(() => NUBE.rankingCopaDia(fecha, 5)));
      if (NUBE.nubeActiva()) top().then((f) => {
        const el = $("#top-hoy"); if (!el) return;
        el.innerHTML = f.length ? f.map((r, i) => `<div class="top-f"><span>${["🥇", "🥈", "🥉"][i] || i + 1}</span>${r.foto ? `<img src="${esc(soloEntrenador(r.foto))}" alt="" referrerpolicy="no-referrer">` : "<i></i>"}<div><b>${nomJ(r.nombre, r.uid)}</b><small>${esc(r.equipo)}</small></div><b class="v">${r.puntaje}</b></div>`).join("") : `<p class="sub">Todavía nadie juega la copa de hoy.</p>`;
      }).catch(() => { const el = $("#top-hoy"); if (el) el.innerHTML = `<p class="sub">No se pudo cargar el ranking.</p>`; });
      else $("#top-hoy").innerHTML = `<p class="sub">El ranking estará disponible cuando conectemos las cuentas.</p>`;
      return;
    }
    const rng = new Azar();
    if (enDraft) { eq = rean.eq; usados = new Set(rean.usados); }
    else {
      const { nombre, formacion } = await armarEquipo(delDia ? `Copa del día · ${fecha}` : "Copa roguelike");
      if (delDia) { col.copasDia = col.copasDia || {}; col.copasDia[fecha] = { puntaje: 0, equipo: nombre, enCurso: true }; COL.guardar(col); }
      eq = miEntrenador(nuevoEquipo(nombre, formacion));
      eq.canteranos = true;
      usados = new Set();
    }
    const rngDe = delDia ? (e) => derivar(semilla, "oferta", e.nOferta, e.banca.length, libres(e).map((i) => e.casillas[i].rol).join()) : () => rng;
    await draftCompletoUI(eq, usados, rngDe, "", () => GUARDADO.guardar(modo, { fecha, semilla, delDia, eq, usados: [...usados], n: 1, etapa: "draft" }));
    inventario = [];
    rivales = sortearClubes(delDia ? derivar(semilla, "nombres") : rng, RONDAS.length);
  }
  // Punto de guardado: todo lo necesario para seguir desde aquí
  if (!eq.trofeo) eq.trofeo = trofeoDe(semilla);   // cada copa sortea su trofeo
  const punto = (n, et, d = {}) => GUARDADO.guardar(modo, { fecha, semilla, delDia, eq, inventario, usados: [...usados], rivales,
    huboPenales, rondaFinal, difTotal, resultadosLlave, est, n, etapa: et, ...d });
  if (!rean || enDraft) {
    punto(1, "previa");
    await new Promise((ok) => {
      pantalla(`<div class="centrado ll-pant"><h2>${delDia ? "Copa del día" : "Copa roguelike"} · la llave</h2><p class="sub">Cinco partidos hasta el trofeo. Si pierdes una vez, quedas fuera.</p>
        ${llaveHTML(eq, rivales, resultadosLlave, 1, true)}
        <div class="fila" style="margin-top:14px"><button class="btn acento" id="ok">Al primer partido</button></div></div>`);
      $("#ok").onclick = ok;
    });
  }
  for (let n = n0; n <= RONDAS.length; n++) {
    // Si se recargó con el partido ya jugado, se repite igual (misma semilla) y no se vuelve a contar
    const yaJugado = rean && n === n0 && etapa === "partido";
    const [ronda, calidad, nObj] = RONDAS[n - 1];
    const nuevas = yaJugado ? [] : COL.registrarEquipo(col, eq);
    const rr = derivar(semilla, "rival", n);
    const rival = equipoClub(rivales[n - 1], rr, delDia ? new Set() : new Set(usados), calidad);
    autoAsignar(rival, rr.sample(Object.keys(OBJETOS), nObj));
    if (!yaJugado) await prePartido(eq, rival, { titulo: `${ronda} · Copa${delDia ? " del día" : ""}`, extra: insigniasHTML(nuevas),
      onObjetos: inventario.length ? () => asignarObjetos(eq, inventario) : null, cambios: true });
    const previo = { eq: GUARDADO.clonar(eq), huboPenales, rondaFinal, difTotal, resultadosLlave: GUARDADO.clonar(resultadosLlave) };
    const res = simular(eq, rival, derivar(semilla, "partido", n), { eliminatoria: true });
    if (res.penales) huboPenales = true;
    rondaFinal = n + (res.ganador === "A" && n === RONDAS.length ? 1 : 0);
    difTotal += res.goles[0] - res.goles[1];
    sumarEst(est, res, eq, rival, eq);
    const evos = revisarEvoluciones(POR_ID, eq, res, derivar(semilla, "evo", n), true);
    const nuevas2 = yaJugado ? [] : registrarPartido(col, res, "A");
    if (evos.length && !yaJugado) COL.dar(col, "evolucion", nuevas2);
    col.mejorCopa = Math.max(col.mejorCopa, n);
    const gane = res.ganador === "A";
    resultadosLlave.push({ gano: gane, gf: res.goles[0], gc: res.goles[1], pen: !!res.penales });
    let extra = evos.map((e) => `<div class="aviso evo">${img(e.antes, 'style="width:48px;height:48px;vertical-align:middle"')} ${esc(e.texto)}</div>`).join("") + insigniasHTML(nuevas2);
    if (gane && n === RONDAS.length) {
      const nv = [];
      if (!yaJugado) {
        col.copas++;
        COL.dar(col, "campeon", nv);
        if (!huboPenales) COL.dar(col, "copa_perfecta", nv);
        if (resultadosLlave.every((x) => x.gc === 0)) COL.dar(col, "muralla", nv);
        if (delDia) COL.dar(col, "sol_del_dia", nv);
      }
      extra += `<div class="aviso campeon">${trofeoSVG(eq.trofeo, { alto: 96 })}<div><small>${TROFEOS[eq.trofeo || "esfera"].n}</small>¡${esc(eq.nombre)} es campeón de la Copa!</div></div>` + insigniasHTML(nv)
        + enlaceX(`🏆 ¡${eq.nombre} es campeón de la ${delDia ? `Copa del día (${fecha})` : "Copa"} en Poké FC! ⚽`, eq,
          `🏆 Campeón de la ${delDia ? "Copa del día" : "Copa"}`, resumenCopa(resultadosLlave)) + estadisticasHTML(est, { conEquipo: false });
    } else if (!gane) extra += `<div class="aviso">Eliminados en ${ronda.toLowerCase()}. Se acabó la copa.</div>`
      + enlaceX(`${eq.nombre} llegó hasta ${ronda.toLowerCase()} en la ${delDia ? `Copa del día (${fecha})` : "Copa"} de Poké FC ⚽`, eq,
        `Llegó hasta ${ronda.toLowerCase()}`, resumenCopa(resultadosLlave)) + (n > 1 ? estadisticasHTML(est, { conEquipo: false }) : "");
    COL.guardar(col);
    punto(n, "partido", previo);
    // La Copa del día queda registrada apenas se sabe el resultado, antes de ver el partido.
    // Así no se pierde si alguien sale o recarga a mitad de la animación de la final.
    if (delDia && (!gane || n === RONDAS.length)) cierreDia = registrarCopaDia(col, fecha, eq, rondaFinal, difTotal, resultadosLlave);
    await verPartido(res, eq, rival, { titulo: ronda, extraFinal: extra });
    await elegirEvoluciones(evos, eq);
    if (!gane || n === RONDAS.length) break;
    const r2 = derivar(semilla, "recompensa", n);
    const ops = opcionesRecompensa(r2, inventario);
    const elegida = await new Promise((ok) => {
      pantalla(`<div class="pant-rec"><h2>¡Pasaste de ronda!</h2>${llaveHTML(eq, rivales, resultadosLlave, n + 1, true)}<p class="sub" style="margin-top:14px">Elige tu recompensa.</p><div class="recompensas">${ops.map((o, i) => {
        return tarjetaRec(o, i);
      }).join("")}</div></div>`);
      $$("[data-i]").forEach((b) => (b.onclick = () => ok(ops[+b.dataset.i])));
    });
    await aplicarRecompensa(elegida, eq, inventario, usados, r2);
    punto(n + 1, "previa");
  }
  GUARDADO.borrar();
  ESTADO.enJuego = false;
  COL.guardar(col);
  if (delDia) {
    const { puntaje, oficial, aviso, rachaAviso } = await (cierreDia || registrarCopaDia(col, fecha, eq, rondaFinal, difTotal, resultadosLlave));
    await rankingDia(`<div class="aviso">Puntaje ${puntaje}. ${aviso}${rachaAviso}</div>
      ${oficial ? `<div class="fila res-dia">${botonResultadoDia(fecha)}${botonReto(eq, "⚔️ Retar a un amigo con este equipo")}</div>` : ""}`);
    return;
  }
  inicio();
}

// Guarda el resultado oficial de la Copa del día (en el navegador y en el ranking). Se llama apenas termina la llave.
// Si se recargó y se repite la final, reconoce el mismo resultado como oficial y reintenta el envío si había fallado.
async function registrarCopaDia(col, fecha, eq, rondaFinal, difTotal, resultadosLlave) {
  col.copasDia = col.copasDia || {};
  // Puntaje: rondas superadas, más la diferencia de gol, más los goles a favor
  const gf = resultadosLlave.reduce((s, x) => s + x.gf, 0);
  const puntaje = Math.max(0, rondaFinal * 100 + 50 + difTotal + gf);
  const previo = col.copasDia[fecha];
  const mismo = previo && !previo.enCurso && previo.puntaje === puntaje && previo.equipo === eq.nombre;
  const oficial = !previo || previo.enCurso || mismo;
  if (!oficial) return { puntaje, oficial, aviso: "Este intento fue de práctica. El oficial de hoy ya estaba registrado.", rachaAviso: "" };
  let aviso = "", rachaAviso = "";
  col.copasDia[fecha] = { puntaje, equipo: eq.nombre, alin: alineacionCorta(eq), ronda: rondaFinal,
    r: resultadosLlave.map((x) => (x.gano ? (x.pen ? "P" : "G") : "L")).join("") };
  // Racha de días seguidos. A los 7 y a los 30 hay insignia.
  const { n: dias } = COL.racha(col, fecha), nvR = [];
  if (dias >= 7) COL.dar(col, "racha_7", nvR);
  if (dias >= 30) COL.dar(col, "racha_30", nvR);
  COL.guardar(col);
  rachaAviso = (dias > 1 ? ` 🔥 Llevas ${dias} días seguidos.` : "") + insigniasHTML(nvR);
  if (NUBE.usuario()) {
    try {
      const ok = await NUBE.enviarCopaDia(fecha, { equipo: eq.nombre, puntaje, ronda: Math.min(6, rondaFinal),
        dif: Math.max(-60, Math.min(60, difTotal)), gf: Math.min(60, gf), campeon: rondaFinal > RONDAS.length, foto: urlEntrenador(CONFIG.entrenador || "red"),
        alineacion: alineacionCorta(eq) });
      aviso = ok || mismo ? "Tu resultado quedó en el ranking de hoy." : "Ya tenías un resultado registrado hoy en tu cuenta.";
    } catch (e) { aviso = "No se pudo enviar el resultado al ranking."; }
  } else if (NUBE.nubeActiva()) aviso = "Entra con Google para que tus copas del día cuenten en el ranking.";
  return { puntaje, oficial, aviso, rachaAviso };
}

export async function rankingDia(extra = "") {
  const fecha = fechaCopaDia();
  pantalla(`<h2>Ranking de la Copa del día · ${fecha}</h2>${extra}<div class="carta" id="rk"><p class="sub">Cargando...</p></div>
    <div class="fila" style="margin-top:14px"><button class="btn acento" id="volver">Volver al inicio</button></div>`);
  $("#volver").onclick = inicio;
  if (!NUBE.nubeActiva()) { $("#rk").innerHTML = `<p class="sub">El ranking estará disponible cuando conectemos las cuentas.</p>`; return; }
  try {
    const filas = await NUBE.rankingCopaDia(fecha);
    const yo = NUBE.usuario()?.uid;
    $("#rk").innerHTML = filas.length ? `<table class="ranking" style="width:100%;border-collapse:collapse">${filas.map((r, i) =>
      `<tr class="${r.alineacion ? "con-alin" : ""} ${r.uid === yo ? "mio" : ""}" data-alin="${i}"><td>${i + 1}</td><td>${r.foto ? `<img src="${esc(soloEntrenador(r.foto))}" alt="" referrerpolicy="no-referrer">` : ""}</td>
       <td>${nomJ(r.nombre, r.uid)}<br><small style="color:var(--suave)">${esc(r.equipo)}</small></td>
       <td>${r.campeon ? ETAPA_COPA[6] : ETAPA_COPA[r.ronda] || `Ronda ${r.ronda}`}</td><td>${r.dif > 0 ? "+" : ""}${r.dif}${r.gf != null ? ` <small style="color:var(--suave)">· ${r.gf} GF</small>` : ""}</td><td class="nota-n">${r.puntaje}</td></tr>`).join("")}</table>
      <p class="sub" style="margin-top:8px">Toca a un jugador para ver su alineación.</p>`
      : `<p class="sub">Todavía nadie juega la copa de hoy. ¡Sé el primero!</p>`;
    // Ver la alineación de cada uno debajo de su fila
    $$("tr.con-alin").forEach((tr) => (tr.onclick = () => {
      const sig = tr.nextElementSibling;
      if (sig?.classList.contains("fila-alin")) return sig.remove();
      const r = filas[+tr.dataset.alin], eq = equipoDesdeCorta(r.alineacion, r.equipo);
      if (eq) tr.insertAdjacentHTML("afterend", `<tr class="fila-alin"><td colspan="6"><div class="alin-rk">${canchaHTML(eq)}</div></td></tr>`);
    }));
  } catch (e) { $("#rk").innerHTML = `<p class="sub">No se pudo cargar el ranking.</p>`; }
}
