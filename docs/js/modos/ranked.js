// Ranked con Elo (/ranked).
import { ball, cargandoHTML, esperaHTML } from "../balls.js?v=202612102030";
import { derivar } from "../azar.js?v=202612102030";
import { OC, simular } from "../partido.js?v=202612102030";
import * as NUBE from "../nube.js?v=202612102030";
import { inicio } from "../paginas/inicio.js?v=202612102030";
import { pantalla } from "../rutas.js?v=202612102030";
import { $, esc, ESTADO, img } from "../ui/comun.js?v=202612102030";
import { tipoHTML } from "../ui/fichas.js?v=202612102030";
import { nomPartido } from "../ui/partido.js?v=202612102030";
import { menuEntrar, nomJ } from "../ui/sesion.js?v=202612102030";
import { soloEntrenador } from "../ui/social.js?v=202612102030";
import { colaAleatoria } from "./duelo.js?v=202612102030";

// ---------- Ranked ----------
// Divisiones por Elo, con la ball de cada una. Todos parten en Poké Ball con 1000.
const DIVISIONES = [[1400, "master", "Master Ball"], [1250, "ultra", "Ultra Ball"], [1100, "super", "Super Ball"], [0, "poke", "Poké Ball"]];
const division = (elo) => DIVISIONES.find(([m]) => elo >= m);
const divisionHTML = (elo, clase = "") => { const [, k, n] = division(elo); return `<span class="division ${clase}">${ball(k, { lineas: false })}<b>${n}</b></span>`; };
// Barra hacia la siguiente división
function progresoDiv(elo) {
  const i = DIVISIONES.findIndex(([m]) => elo >= m);
  if (i === 0) return `<p class="sub">Estás en la división más alta.</p>`;
  const [desde] = DIVISIONES[i], [hasta, , sig] = DIVISIONES[i - 1];
  const pct = Math.max(0, Math.min(100, ((elo - desde) / (hasta - desde)) * 100));
  return `<div class="rk-prog"><i style="width:${pct}%"></i></div><p class="sub">${hasta - elo} puntos para ${sig}</p>`;
}
export async function ranked() {
  // Al entrar directo a /ranked, Firebase puede tardar un poco en estar listo
  if (NUBE.nubeActiva() && !NUBE.nubeLista()) pantalla(esperaHTML({ titulo: "Ranked", texto: "Conectando…" }));
  for (let i = 0; i < 25 && NUBE.nubeActiva() && !NUBE.nubeLista(); i++) await new Promise((ok) => setTimeout(ok, 200));
  if (history.state?.r !== "ranked") return;   // se fue a otra pantalla mientras tanto
  const sesion = NUBE.nubeActiva() && NUBE.usuario();
  pantalla(`<h2 style="text-align:center">Ranked</h2><div class="vs ranked">
      <div class="carta rk-yo" id="rk-yo">${cargandoHTML()}</div>
      <div class="carta"><h3>Mejores 10</h3><div id="rk-tabla">${cargandoHTML()}</div></div></div>
    <div class="fila" style="margin-top:14px;justify-content:center"><button class="btn sec" id="volver">Volver al inicio</button></div>`);
  $("#volver").onclick = inicio;
  if (!NUBE.nubeActiva()) { $("#rk-yo").innerHTML = $("#rk-tabla").innerHTML = `<p class="sub">El juego online no está disponible ahora.</p>`; return; }
  const yoUid = NUBE.usuario()?.uid;
  if (!sesion) {
    $("#rk-yo").innerHTML = `${divisionHTML(1000, "grande")}<h3>Inicia sesión para jugar</h3>
      <p class="sub" id="d-pide-cuenta">Ranked es 1 vs 1 contra alguien de tu nivel. Ganar suma puntos y perder resta. Tu Elo queda en tu cuenta.</p>
      <div class="fila" style="justify-content:center"><button class="btn acento" id="rk-entrar">Iniciar sesión</button></div>`;
    $("#rk-entrar").onclick = () => menuEntrar();
  } else {
    await resolverPendienteRanked().catch(() => {});
    NUBE.miRanked().then((r) => {
      $("#rk-yo").innerHTML = `${divisionHTML(r.elo, "grande")}<div class="rk-elo">${r.elo}<small> Elo</small></div>${progresoDiv(r.elo)}
        <p class="sub">${r.pj ? `${r.pj} ${r.pj === 1 ? "partida" : "partidas"} · ${r.pg} G · ${r.pe} E · ${r.pp} P` : "Todavía no juegas Ranked. Partes con 1000."}</p>
        <div class="fila" style="justify-content:center"><button class="btn acento" id="rk-buscar">Buscar partida</button></div>
        <p class="sub">Draft con 25 segundos por elección y un solo partido. En las ocasiones claras eliges el tiro o lo que hace tu arquero.</p>`;
      $("#rk-buscar").onclick = () => { ESTADO.enJuego = true; ESTADO.modoActual = "online"; colaAleatoria({ ranked: true, elo: r.elo }); };
    }).catch(() => { $("#rk-yo").innerHTML = `<p class="sub">No se pudo cargar tu Elo. Prueba de nuevo en un rato.</p>`; });
  }
  NUBE.tablaRanked(10).then((filas) => {
    $("#rk-tabla").innerHTML = filas.length ? `<table class="ranking rk-tabla">${filas.map((r, i) =>
      `<tr class="${r.uid === yoUid ? "mio" : ""}"><td>${i + 1}</td><td>${r.foto ? `<img src="${esc(soloEntrenador(r.foto))}" alt="" referrerpolicy="no-referrer">` : ""}</td>
        <td>${nomJ(r.nombre, r.uid)}</td><td class="rk-rec">${r.pg} G · ${r.pe} E · ${r.pp} P</td><td>${divisionHTML(r.elo)}</td><td class="nota-n">${r.elo}</td></tr>`).join("")}</table>`
      : `<p class="sub">Todavía nadie juega Ranked. ¡Sé el primero!</p>`;
  }).catch(() => { $("#rk-tabla").innerHTML = `<p class="sub">No se pudo cargar la tabla.</p>`; });
}
// ----- Ocasiones de Ranked -----
// En cada ocasión clara el que ataca elige tiro potente o colocado y el arquero rival elige achicar o esperar.
// Cada uno sube primero una huella de su elección y después la revela, así nadie ve lo que eligió el otro antes de elegir.
export const SEG_OCASION = 8;
export const huella = async (texto) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto)))].map((b) => b.toString(16).padStart(2, "0")).join("");
// Elección de cada uno a partir de lo que quedó en la sala. Si falta o no calza con su huella, la elige el motor (null).
export async function eleccionesDe(oc, codigo, r, n, uidAt, uidArq) {
  const una = async (uid, validas) => {
    const h = oc.h?.[uid], rv = oc.r?.[uid];
    if (!h || h === "-" || !rv || rv === "-") return null;
    const [v, sal] = rv.split(":");
    if (!validas.includes(v)) return null;
    return (await huella(`${codigo}|${r}|${n}|${v}|${sal}`)) === h ? v : null;
  };
  return [await una(uidAt, ["P", "C"]), await una(uidArq, ["A", "E"])];
}
const EFECTO = (x) => (x === 0 ? "No le afecta" : x >= 2 ? "Súper eficaz" : x < 1 ? "Poco eficaz" : "Eficacia normal");
export function cartelOcasion(l, ataco) {
  document.querySelector(".ocasion")?.remove();
  const [[n1, t1, e1], [n2, t2, e2]] = l.ataques;
  const op = (k, titulo, mov, extra, desc, off = false) => `<button class="oc-op" data-e="${k}"${off ? " disabled" : ""}><b>${titulo}</b><span class="oc-mov">${mov}</span>${extra}<small>${desc}</small></button>`;
  const ef = (t, e) => `<span class="oc-info">${tipoHTML(t)}<small class="oc-ef ${e >= 2 ? "bien" : e < 1 ? "mal" : ""}">${EFECTO(e)}</small></span>`;
  const opciones = ataco
    ? op("P", "Potente", esc(n1), ef(t1, e1), "Pega fuerte y puede ser crítico. Le gana al arquero que espera.")
      + op("C", "Colocado", esc(n2), ef(t2, e2), l.cinta ? "Bloqueado por la Cinta Elección." : "Más seguro si el arquero adivina. Le gana al que achica.", l.cinta)
    : op("A", "Achicar", "Salir a tapar", "", "Le gana al tiro potente.") + op("E", "Esperar", "Quedarse en la línea", "", "Le gana al tiro colocado.");
  const el = document.createElement("div");
  el.className = "ocasion"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Ocasión de gol");
  el.innerHTML = `<div class="oc-caja"><div class="oc-tit">¡Ocasión!</div>
    <div class="oc-duelo"><div>${img(l.a)}<small>${esc(nomPartido(l.a))}</small></div><span>vs</span><div>${img(l.g)}<small>${esc(nomPartido(l.g))}</small></div></div>
    <p class="oc-sub">${ataco ? "Elige tu tiro" : "Tu arquero decide"}</p>
    ${ataco ? "" : `<p class="oc-pista">Puede tirar ${esc(n1)} (potente) o ${esc(n2)} (colocado)</p>`}
    <div class="oc-ops">${opciones}</div>
    <div class="oc-barra"><i style="animation-duration:${SEG_OCASION}s"></i></div><p class="oc-esp">Si no eliges, se elige solo.</p></div>`;
  document.body.appendChild(el);
  return {
    elegir: (seg) => new Promise((ok) => {
      const t = setTimeout(() => ok(null), seg * 1000);
      el.querySelectorAll(".oc-op:not([disabled])").forEach((b) => (b.onclick = () => {
        clearTimeout(t); b.classList.add("on"); ok(b.dataset.e);
      }));
    }),
    esperando: () => {
      el.querySelectorAll(".oc-op").forEach((b) => (b.disabled = true));
      el.classList.add("listo");
      el.querySelector(".oc-esp").innerHTML = cargandoHTML(el.querySelector(".oc-op.on") ? "Esperando a tu rival…" : "Se eligió solo. Esperando a tu rival…");
    },
    cerrar: () => { el.classList.add("fuera"); setTimeout(() => el.remove(), 250); },
  };
}
// Si alguien sale a mitad de un partido ranked, el resultado se cuenta la próxima vez que entra a Ranked.
const CLAVE_PEND = "pfc_ranked_pend";
export function guardarPendienteRanked(x) { try { if (x) localStorage.setItem(CLAVE_PEND, JSON.stringify(x)); else localStorage.removeItem(CLAVE_PEND); } catch (e) { /* nada */ } }
async function resolverPendienteRanked() {
  let p = null; try { p = JSON.parse(localStorage.getItem(CLAVE_PEND) || "null"); } catch (e) { /* nada */ }
  if (!p || Date.now() - p.ts < 8 * 60000) return;   // el partido todavía puede estar en curso
  const d = await NUBE.leerSala(p.codigo).catch(() => null);
  if (!d || d.modo !== "ranked" || !d.invitado || !d.equipos?.[d.anfitrion.uid] || !d.equipos?.[d.invitado.uid]) return guardarPendienteRanked(null);
  const A = JSON.parse(d.equipos[d.anfitrion.uid]), B = JSON.parse(d.equipos[d.invitado.uid]);
  const elecciones = [];
  let res = simular(A, B, derivar(d.semilla, "partido"), { ocasiones: true, elecciones });
  for (let n = 0; n < OC.MAX; n++) {
    const l = res.lineas.find((x) => x.tipo === "ocasion" && x.oc === n);
    if (!l) break;
    const oc = d.oc?.[p.r]?.[n] || {};
    elecciones[n] = await eleccionesDe(oc, p.codigo, p.r, n, l.lado === "A" ? d.anfitrion.uid : d.invitado.uid, l.lado === "A" ? d.invitado.uid : d.anfitrion.uid);
    res = simular(A, B, derivar(d.semilla, "partido"), { ocasiones: true, elecciones });
  }
  const sR = res.ganador === p.lado ? 1 : res.ganador ? 0 : 0.5;
  await NUBE.registrarRanked(p.codigo, NUBE.deltaElo(p.eloYo, p.eloRival, sR), sR);
  guardarPendienteRanked(null);
}

// Pantalla final de una partida ranked, con el cambio de Elo
export async function finRanked(rk, marcador, titulo) {
  ESTADO.enJuego = false;
  const dif = rk ? rk.despues - rk.antes : 0;
  const subio = rk && division(rk.despues)[0] > division(rk.antes)[0], bajo = rk && division(rk.despues)[0] < division(rk.antes)[0];
  const r = await new Promise((ok) => {
    pantalla(`<div class="centrado"><h2>${titulo}</h2><p class="sub">${esc(marcador)}</p>
      <div class="carta rk-yo rk-fin">${rk ? `${divisionHTML(rk.despues, "grande")}
        ${subio ? `<p class="rk-sube">¡Subiste a ${division(rk.despues)[2]}!</p>` : bajo ? `<p class="sub">Bajaste a ${division(rk.despues)[2]}.</p>` : ""}
        <div class="rk-elo">${rk.despues}<small> Elo</small> <span class="rk-dif ${dif > 0 ? "mas" : dif < 0 ? "menos" : ""}">${dif > 0 ? "+" : ""}${dif}</span></div>${progresoDiv(rk.despues)}`
        : `<p class="sub">No se pudo registrar este resultado.</p>`}</div>
      <div class="fila" style="justify-content:center"><button class="btn acento" id="rk-otra">Buscar otra partida</button><button class="btn sec" id="rk-salir">Salir</button></div></div>`);
    $("#rk-otra").onclick = () => ok(true); $("#rk-salir").onclick = () => ok(false);
  });
  if (!r) return inicio();
  ESTADO.enJuego = true; ESTADO.modoActual = "online";
  return colaAleatoria({ ranked: true, elo: rk ? rk.despues : (await NUBE.miRanked().catch(() => null))?.elo ?? 1000 });
}
