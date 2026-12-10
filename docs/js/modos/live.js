// Torneo LIVE online con salas (/live, /live/CODIGO).
import { trofeoDe, TROFEOS, trofeoSVG } from "../trofeos.js?v=1";
import { derivar } from "../azar.js?v=1";
import { ATRIBUTOS, autoAsignar, mejorar, OBJETOS, PESOS } from "../base.js?v=1";
import * as COL from "../coleccion.js?v=1";
import {
  aBanca, casillaArquero, colocar, draftCompleto, evolucionarA, libres, nombreCorto, nuevaOferta, nuevoEquipo, ofertasArquero, ofrecer, pie,
  ratingEn, revisarEvoluciones, TAM_BANCA, valoracion
} from "../draft.js?v=1";
import { simular } from "../partido.js?v=1";
import * as NUBE from "../nube.js?v=1";
import { AVATARES } from "../avatares.js?v=1";
import { sortearClubes, urlEntrenador } from "../equipos.js?v=1";
import { inicio } from "../paginas/inicio.js?v=1";
import { fijarRuta, pantalla } from "../rutas.js?v=1";
import {
  anotarLlave, anotarStats, copiaEq, crucesLlave, dano, emparejar, fotoLlave, nuevaLlave, ordenTorneo, sumarEst, VIDAS
} from "../torneo.js?v=1";
import { bancaHTML, canchaHTML, pantallaCambios } from "../ui/cancha.js?v=1";
import {
  $, $$, colorValido, CONFIG, confirmar, detenerTorneo, equipoClub, esc, ESTADO, guardarConfig, img, miEntrenador, POOL, POR_ID
} from "../ui/comun.js?v=1";
import { armarEquipo, draftCompletoUI, elegirEvoluciones, registrarPartido } from "../ui/draft.js?v=1";
import { llaveVivoHTML, marcadorRes, sorteoLlave } from "../ui/llave.js?v=1";
import { verPartido } from "../ui/partido.js?v=1";
import { aplicarRecompensa, ENTRENO_RZ, FICHAJE_RZ, GLOBAL_RZ, opcionesRecompensa, tarjetaRec } from "../ui/recompensas.js?v=1";
import { fotoJugador, menuEntrar, nomJ } from "../ui/sesion.js?v=1";
import { compartirTexto } from "../ui/social.js?v=1";
import { estadisticasHTML, tablaStats } from "../ui/tablas.js?v=1";
import { duelo } from "./duelo.js?v=1";
import { copaVivo } from "./vivo.js?v=1";

// ---------- Torneo LIVE ----------
// Salas abiertas a la vista, crear una (pública o con clave), entrar con código, o jugar en un mismo dispositivo
// Campo de clave con puntos y un ojo para verla
const OJO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5C6.5 5 2.7 9.2 1.5 12c1.2 2.8 5 7 10.5 7s9.3-4.2 10.5-7C21.3 9.2 17.5 5 12 5zm0 11.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm0-2.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" fill="currentColor"/></svg>`;
const campoClave = (attrs, extra = "") => `<span class="clave-ojo" ${extra}><input type="text" ${attrs} maxlength="20" placeholder="Clave" autocomplete="off" spellcheck="false"><button type="button" class="ojo" aria-label="Mostrar la clave" title="Mostrar la clave">${OJO}</button></span>`;
document.addEventListener("click", (e) => {
  const b = e.target.closest?.(".clave-ojo .ojo");
  if (!b) return;
  const inp = b.parentElement.querySelector("input"), ver = !inp.classList.contains("ver");
  inp.classList.toggle("ver", ver); b.classList.toggle("on", ver);
  b.title = b.ariaLabel = ver ? "Ocultar la clave" : "Mostrar la clave";
  inp.focus();
});

export function torneoLive() {
  detenerTorneo();
  let dejar = null;
  const salir = () => { dejar?.(); dejar = null; };
  const nube = NUBE.nubeActiva();
  pantalla(`<div class="tl-lobby"><div class="tl-cab"><h2>Torneo LIVE</h2><p class="sub">De 3 a 8 jugadores, cada uno desde su dispositivo. Con vidas o en llave.</p></div>
    <div class="tl-cols">
      <div class="carta tl-abiertas"><h3>Salas abiertas</h3><div id="tl-lista" class="tl-salas"><p class="sub">${nube ? "Buscando salas…" : "El juego online no está disponible ahora."}</p></div></div>
      <div class="tl-acciones">
        <div class="carta"><h3>Crear sala</h3>
          <input type="text" id="tl-nombre" maxlength="40" placeholder="Nombre de la sala (opcional)">
          <label class="tl-priv"><input type="checkbox" id="tl-priv"> Privada, con clave</label>
          ${campoClave('id="tl-clave"', 'id="tl-clave-c" hidden')}
          <button class="btn acento" id="tl-crear" ${nube ? "" : "disabled"}>Crear sala</button><p class="sub tl-err" id="tl-err-c"></p></div>
        <div class="carta"><h3>Entrar con código</h3>
          <div class="fila" style="flex-wrap:nowrap"><input type="text" id="tl-cod" maxlength="5" placeholder="ABCDE" class="tl-cod"><button class="btn sec" id="tl-unir">Entrar</button></div>
          <p class="sub tl-err" id="tl-err-u"></p></div>
        <button class="carta live-op chico" id="tl-local">${img(POR_ID.get(94))}<div><b>En este dispositivo</b><span>Se pasan el celular o el computador y cada uno hace su draft por turnos.</span></div></button>
      </div></div></div>`);
  $("#tl-priv").onchange = () => { $("#tl-clave-c").hidden = !$("#tl-priv").checked; if ($("#tl-priv").checked) $("#tl-clave").focus(); };
  $("#tl-local").onclick = () => { salir(); copaVivo(); };
  const entrar = (codigo, clave = "") => { salir(); torneoOnline(codigo, { clave }); };
  const unir = () => { const c = $("#tl-cod").value.trim().toUpperCase(); if (c.length === 5) entrar(c); else $("#tl-err-u").textContent = "El código tiene 5 letras."; };
  $("#tl-unir").onclick = unir; $("#tl-cod").onkeydown = (e) => { if (e.key === "Enter") unir(); };
  $("#tl-crear").onclick = async () => {
    const priv = $("#tl-priv").checked, clave = $("#tl-clave").value.trim();
    if (priv && clave.length < 3) { $("#tl-err-c").textContent = "La clave necesita al menos 3 caracteres."; return; }
    if (!NUBE.usuario()) { $("#tl-err-c").innerHTML = `Para crear una sala tienes que <a href="#" id="tl-login">iniciar sesión</a>. Para entrar a una basta un nombre.`; $("#tl-login").onclick = (e) => { e.preventDefault(); menuEntrar(); }; return; }
    $("#tl-crear").disabled = true;
    try {
      const codigo = await NUBE.crearTorneo("vidas", { nombre: $("#tl-nombre").value.trim(), clave: priv ? clave : "", foto2: urlEntrenador(CONFIG.entrenador || "red") });
      entrar(codigo, priv ? clave : "");
    } catch (e) { $("#tl-crear").disabled = false; $("#tl-err-c").textContent = "No se pudo crear la sala. Prueba de nuevo."; }
  };
  if (!nube) return;
  const pintar = (salas) => {
    const el = document.getElementById("tl-lista");
    if (!el) return salir();
    if (salas === null) { el.innerHTML = `<p class="sub">No se pudieron cargar las salas.</p>`; return; }
    if (!salas.length) { el.innerHTML = `<p class="sub">No hay salas abiertas ahora. ¡Crea la primera!</p>`; return; }
    el.innerHTML = salas.map((t) => {
      const js = Object.values(t.jugadores || {}).sort((a, b) => a.orden - b.orden), n = js.length;
      return `<div class="tl-sala-it ${t.privada ? "priv" : ""}"><div class="tl-sala-info"><b>${t.privada ? "🔒 " : ""}${esc(t.nombreSala || `Sala de ${t.anfitrion.nombre}`)}</b>
        <small>${t.modo === "llave" ? "Llave" : "Con vidas"} · ${n}/8 jugadores</small>
        <div class="tl-caras">${js.slice(0, 8).map((j) => fotoJugador(j)).join("")}</div></div>
        ${t.privada ? campoClave(`class="tl-clave-in" data-cl="${t.codigo}"`, 'class="clave-ojo tl-clave-caja"') : ""}
        <button class="btn acento" data-entrar="${t.codigo}" ${n >= 8 ? "disabled" : ""}>${n >= 8 ? "Llena" : "Entrar"}</button></div>`;
    }).join("");
    $$("[data-entrar]").forEach((b) => (b.onclick = () => {
      const c = b.dataset.entrar, inp = $(`[data-cl="${c}"]`);
      if (inp && !inp.value.trim()) { inp.focus(); inp.classList.add("falta"); return; }
      entrar(c, inp ? inp.value.trim() : "");
    }));
    $$(".tl-clave-in").forEach((i) => (i.onkeydown = (e) => { if (e.key === "Enter") $(`[data-entrar="${i.dataset.cl}"]`).click(); }));
  };
  // Espera a que la nube esté lista para escuchar las salas
  let intentos = 0;
  const empezar = () => { try { dejar = NUBE.escucharSalasAbiertas(pintar); } catch (e) { if (++intentos < 20) setTimeout(empezar, 300); } };
  empezar();
}

// Pide sesión. Crear una sala pide cuenta; para entrar basta un nombre de invitado.
export async function sesionParaSala(titulo, crear) {
  if (NUBE.sesion() && !(crear && NUBE.esInvitado())) return true;
  if (crear) {
    pantalla(`<div class="centrado"><h2>${titulo}</h2><div class="aviso" id="d-pide-cuenta">Para crear una sala tienes que iniciar sesión. Así los demás saben quién organiza.</div>
      <div class="fila"><button class="btn acento" id="d-entrar">Iniciar sesión</button><button class="btn sec" id="d-unir2">Tengo un código</button><button class="btn sec" id="d-volver">Volver</button></div></div>`);
    $("#d-entrar").onclick = () => menuEntrar(); $("#d-volver").onclick = inicio;
    return new Promise((ok) => { $("#d-unir2").onclick = () => ok("codigo"); });
  }
  const nombre = await new Promise((ok) => {
    pantalla(`<h2>${titulo}</h2><div class="vs" id="d-pide-cuenta">
      <div class="carta"><h3>Con tu cuenta <small class="recomendado">Recomendado</small></h3>
        <p class="sub">Guardas tu colección y los demás ven tu avatar.</p>
        <button class="btn acento" id="d-entrar">Iniciar sesión</button></div>
      <div class="carta"><h3>Como invitado</h3><p class="sub">Juegas sin cuenta, solo con un nombre. No se guarda nada.</p>
        <div class="fila"><input id="d-nom" maxlength="20" placeholder="Tu nombre" value="${esc(CONFIG.nombreInvitado || "")}"><button class="btn sec" id="d-inv">Jugar</button></div></div></div>`);
    $("#d-entrar").onclick = () => menuEntrar();
    const jugar = () => { const n = $("#d-nom").value.trim(); if (n) ok(n.slice(0, 20)); else $("#d-nom").focus(); };
    $("#d-inv").onclick = jugar; $("#d-nom").onkeydown = (e) => { if (e.key === "Enter") jugar(); };
  });
  CONFIG.nombreInvitado = nombre; guardarConfig();
  try { await NUBE.entrarInvitado(nombre); return true; } catch (e) {
    pantalla(`<div class="aviso">No se pudo entrar como invitado. Prueba iniciando sesión.</div>`);
    return false;
  }
}
const idsEquipo = (eq) => new Set([...eq.casillas.filter((c) => c.jug).map((c) => c.jug.p), ...eq.banca.map((b) => b.p)].flatMap((p) => [p.id, p.base].filter(Boolean)));
// Termina el draft eligiendo como lo haría el reloj (la mejor casilla libre, después la banca). prog es el avance que alcanzó a subir.
function draftAutomatico(t, uid, prog) {
  let eq = prog ? JSON.parse(prog) : null;
  if (!eq) { eq = nuevoEquipo(`${t.jugadores[uid]?.nombre || "Entrenador"} FC`.slice(0, 22), "4-3-3 Contención"); eq.canteranos = true; }
  const usados = idsEquipo(eq);
  const rngDe = (e) => derivar(t.semilla, "oferta", uid, e.nOferta, e.banca.length, libres(e).map((i) => e.casillas[i].rol).join());
  for (let vuelta = 0; !draftCompleto(eq) && vuelta < 60; vuelta++) {
    const iArq = casillaArquero(eq);
    if (iArq >= 0 && !eq.casillas[iArq].jug) {
      const p = (eq.pendArq || ofertasArquero(POOL, eq, usados, rngDe))[0];
      delete eq.pendArq; colocar(eq, iArq, p); usados.add(p.id); continue;
    }
    const o = eq.pend || nuevaOferta(POOL, eq, usados, rngDe);
    delete eq.pend;
    const i = libres(eq).reduce((m, k) => (m < 0 || ratingEn(o, eq.casillas[k], pie(o)) > ratingEn(o, eq.casillas[m], pie(o)) ? k : m), -1);
    if (i >= 0) colocar(eq, i, o); else aBanca(eq, o);
    usados.add(o.id); if (o.base) usados.add(o.base);
  }
  return eq;
}
// Después de su partido evoluciona y recibe una recompensa al azar, igual que si eligiera
function avanzarAutomatico(t, uid, r, eq0, res, lado) {
  const eq = copiaEq(eq0), porId = new Map();
  for (const j of [...eq.casillas.filter((c) => c.jug).map((c) => c.jug), ...eq.banca]) porId.set(j.p.id, j.p);
  const jugaron = res.jugadores.filter(([l, j]) => l === lado && porId.has(j.p.id)).map(([l, j]) => [l, { ...j, p: porId.get(j.p.id) }]);
  const rAuto = derivar(t.semilla, "auto", r, uid);
  for (const e of revisarEvoluciones(POR_ID, eq, { jugadores: jugaron }, derivar(t.semilla, "evo", r, uid), true))
    e.jug.p = e.ramas ? evolucionarA(e.antes, rAuto.choice(e.ramas), e.bono) : e.despues;
  const inv = [...new Set(eq.casillas.map((c) => c.jug?.obj).filter(Boolean))];
  const rr = derivar(t.semilla, "recompensa", r, uid);
  const ops = opcionesRecompensa(rr, inv);
  if (!ops.length) return eq;
  const [tipo, o, rz = "comun"] = rAuto.choice(ops);
  const titulares = eq.casillas.filter((c) => c.jug);
  if (tipo === "objeto") { inv.push(o); autoAsignar(eq, inv); }
  else if (tipo === "entreno") {
    const c = rAuto.choice(titulares.filter((x) => x.rol !== "POR"));
    const claves = Object.entries(PESOS[c.rol]).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([k]) => k);
    c.jug.p = mejorar(c.jug.p, ENTRENO_RZ[rz], claves);
  } else if (tipo === "global") {
    const sube = (p) => ({ ...mejorar(p, GLOBAL_RZ[rz], ATRIBUTOS), entrenado: p.entrenado || 0 });
    for (const c of titulares) c.jug.p = sube(c.jug.p);
    for (const b of eq.banca) b.p = sube(b.p);
  } else {
    const usados = idsEquipo(eq);
    const cands = Array.from({ length: FICHAJE_RZ[rz][0] }, () => ofrecer(POOL, { casillas: [], banca: [] }, usados, rr));
    const p = cands.reduce((m, x) => (Math.max(...Object.values(x.aj)) > Math.max(...Object.values(m.aj)) ? x : m));
    // Reemplaza a quien más mejora con el fichaje. Si no mejora a nadie, no ficha.
    let mejor = null, gana = 0;
    for (const c of titulares) { const d = ratingEn(p, c, pie(p)) - ratingEn(c.jug.p, c, c.jug.perfil); if (d > gana) { gana = d; mejor = c; } }
    if (mejor) { mejor.jug.p = p; mejor.jug.perfil = pie(p); }
  }
  return eq;
}

// Automático por tramos. Antes se guardaba un número (desde esa ronda en adelante), ahora una lista que se puede cerrar al volver.
const tramosAuto = (t, uid) => { const a = t?.auto?.[uid]; return Array.isArray(a) ? a : a ? [a] : []; };
const autoEnRonda = (t, uid, r) => tramosAuto(t, uid).filter((x) => x <= r).length % 2 === 1;
const autoAhora = (t, uid) => tramosAuto(t, uid).length % 2 === 1;
function calcularTorneo(t, docs, hasta) {
  const llave = t.modo === "llave";
  const enAuto = (uid, r) => autoEnRonda(t, uid, r);
  // El equipo que subió para esa ronda (la ronda 0 es el avance del draft, no cuenta como equipo)
  const subido = (uid, r) => { const d = docs.find((x) => x.uid === uid && x.ronda === r); return d ? JSON.parse(d.eq) : null; };
  const equipoDe = (j, r) => {
    if (!enAuto(j.uid, r)) { j.auto = null; return subido(j.uid, r); }
    if (!j.auto) {
      if (r === 1) j.auto = draftAutomatico(t, j.uid, docs.find((x) => x.uid === j.uid && x.ronda === 0)?.eq);
      else j.auto = subido(j.uid, r - 1) || j.ultimo;   // por si acaso, aunque normalmente ya viene de la ronda anterior
    }
    return j.auto;
  };
  let jug = t.lista.map((uid) => ({ uid, nombre: t.jugadores[uid]?.nombre || "?", vidas: llave ? 1 : VIDAS, dif: 0, eq: null }));
  if (llave) derivar(t.semilla, "llave").shuffle(jug);
  const ll = llave ? nuevaLlave(jug) : null;
  const rondas = [], est = {};
  const ultimo = new Map();
  let sinRival = null;   // quien jugó contra la CPU (o un eliminado) la ronda pasada
  for (let r = 1; r <= Math.min(hasta, 15); r++) {
    for (const j of jug) if (j.vidas > 0) { j.eq = equipoDe(j, r); if (j.eq) j.ultimo = j.eq; }
    let vivos = jug.filter((j) => j.vidas > 0);
    if (vivos.length <= 1) break;
    if (vivos.some((j) => !j.eq)) return { jug, rondas, est, ll, falta: vivos.filter((j) => !j.eq).map((j) => j.uid), r };
    const rng = derivar(t.semilla, "ronda", r);
    if (!llave) { rng.shuffle(vivos); vivos = emparejar(vivos, ultimo, sinRival); }
    const cruces = [], cl = llave ? crucesLlave(ll, vivos) : null;
    if (cl) cl.cruces.forEach((c) => cruces.push([c.a, c.b, c]));
    else for (let i = 0; i + 1 < vivos.length; i += 2) cruces.push([vivos[i], vivos[i + 1]]);
    if (!llave && vivos.length % 2) {
      // Si hay eliminados, el que queda sin rival juega contra el último equipo de uno de ellos. Si no, contra un club de la CPU.
      const rc = derivar(t.semilla, "cpu", r);
      const fuera = jug.filter((j) => j.vidas <= 0 && j.ultimo);
      if (fuera.length) {
        const e = rc.choice(fuera), f = copiaEq(e.ultimo);
        f.nombre += " (eliminado)";
        cruces.push([vivos[vivos.length - 1], { uid: null, cpu: true, fantasma: e.uid, nombre: e.nombre, eq: f, vidas: 1 }]);
      } else {
        const f = equipoClub(sortearClubes(rc, 1)[0], rc, new Set(), 1 + Math.min(2, Math.floor(r / 3)));
        f.nombre += " (CPU)";
        autoAsignar(f, rc.sample(Object.keys(OBJETOS), Math.min(14, r)));
        cruces.push([vivos[vivos.length - 1], { uid: null, cpu: true, nombre: f.nombre, eq: f, vidas: 1 }]);
      }
      sinRival = vivos[vivos.length - 1].uid;
    } else sinRival = null;
    const antes = new Map(jug.map((j) => [j.uid, { vidas: j.vidas, dif: j.dif, s: j.s && { ...j.s } }]));   // la tabla como estaba al empezar la ronda
    const llAntes = ll && fotoLlave(ll);
    const partidos = cruces.map(([a, b, c], i) => {
      ultimo.set(a.uid, b.uid); ultimo.set(b.uid, a.uid);
      const antes = { A: a.vidas, B: b.vidas };
      const res = simular(a.eq, b.eq, derivar(t.semilla, "partido", r, i), c ? c.opts : { eliminatoria: true });
      const [ga, gb] = res.goles;
      const pierde = c ? anotarLlave(ll, c, res) : res.ganador === "A" ? b : a;
      const d = llave ? 1 : dano(Math.abs(ga - gb), r, !!res.penales);
      if (!a.cpu) a.dif += ga - gb;
      if (!b.cpu) b.dif += gb - ga;
      if (pierde && !pierde.cpu) pierde.vidas -= d;
      anotarStats(a, b, res);
      for (const x of [a, b]) if (!x.cpu) sumarEst(est, res, a.eq, b.eq, x.eq);
      return { a, b, A: a.eq, B: b.eq, res, d, pierde, antes };
    });
    // Quien sigue en automático evoluciona y elige su recompensa al azar para la ronda siguiente
    for (const p of partidos) for (const [x, lado] of [[p.a, "A"], [p.b, "B"]])
      if (!x.cpu && x.vidas > 0 && enAuto(x.uid, r + 1)) x.auto = avanzarAutomatico(t, x.uid, r, x.eq, p.res, lado);
    rondas.push({ r, partidos, antes, equipos: new Map(vivos.map((j) => [j.uid, j.eq])), nombre: cl ? cl.nombre : `Ronda ${r}`, ida: !!cl?.ida, llAntes, llDespues: ll && fotoLlave(ll), etapa: ll ? ll.etapas.length - 1 : -1 });
  }
  return { jug, rondas, est, ll, falta: [], fin: jug.filter((j) => j.vidas > 0).length <= 1 || rondas.length >= 15 };
}
// Qué cambió en un equipo de una ronda a otra (evoluciones, cambios desde la banca, fichajes, objetos y entrenamientos)
function cambiosEquipo(e0, e1) {
  if (!e0 || !e1) return [];
  const out = [], suma = (p) => Object.values(p.a || {}).reduce((x, y) => x + y, 0);
  const n = (p) => `<b>${esc(nombreCorto(p))}</b>`;
  const antes = [...e0.casillas.map((c) => c.jug), ...e0.banca], ahora = [...e1.casillas.map((c) => c.jug), ...e1.banca];
  const idsAntes = new Set(antes.map((j) => j?.p.id)), idsTit = new Set(e0.casillas.map((c) => c.jug?.p.id));
  if (e0.formacion !== e1.formacion) out.push(`Cambia a la formación <b>${esc(e1.formacion)}</b>`);
  // Mejora general (recompensa para todo el plantel)
  const pares = [];
  const mismaForm = e0.formacion === e1.formacion && e0.casillas.length === e1.casillas.length;
  if (mismaForm) ahora.forEach((j, i) => pares.push([antes[i], j, i >= e1.casillas.length]));
  else ahora.forEach((j) => pares.push([antes.find((x) => x?.p.id === j?.p.id) || null, j, false]));
  const subidas = pares.filter(([a, b]) => a && b && a.p.id === b.p.id).map(([a, b]) => suma(b.p) - suma(a.p));
  const base = subidas.length === ahora.length && subidas.every((d) => d > 0) ? Math.min(...subidas) : 0;
  if (base) out.push(`Todo el plantel mejora`);
  for (const [a, b, enBanca] of pares) {
    if (!b) continue;
    if (!a) { if (!idsAntes.has(b.p.id)) out.push(`Llega ${n(b.p)}`); continue; }
    if (a.p.id !== b.p.id) {
      const evo = POR_ID.get(a.p.id)?.evo || a.p.evo || [];
      if (evo.includes(b.p.id)) out.push(`${n(a.p)} evolucionó a ${n(b.p)}`);
      else if (!idsAntes.has(b.p.id)) out.push(`Ficha a ${n(b.p)}${enBanca ? " para la banca" : ""} y sale ${n(a.p)}`);
      else if (!enBanca && !idsTit.has(b.p.id)) out.push(`Entra ${n(b.p)} por ${n(a.p)}`);
      continue;
    }
    if ((b.obj || null) !== (a.obj || null)) out.push(b.obj ? `${n(b.p)} lleva ${esc(OBJETOS[b.obj]?.n || b.obj)}` : `${n(b.p)} deja ${esc(OBJETOS[a.obj]?.n || a.obj)}`);
    if (suma(b.p) - suma(a.p) > base) out.push(`${n(b.p)} entrenó`);
  }
  if (e0.capitan !== e1.capitan && e1.capitan != null && e1.casillas[e1.capitan]?.jug) out.push(`Nuevo capitán ${n(e1.casillas[e1.capitan].jug.p)}`);
  return out;
}
const cambiosRondaHTML = (calc, idx, yoUid) => {
  const r0 = calc.rondas[idx - 1], r1 = calc.rondas[idx];
  if (!r0 || !r1) return "";
  const filas = [...r1.equipos].map(([uid, eq]) => ({ uid, eq, c: cambiosEquipo(r0.equipos.get(uid), eq) })).filter((x) => x.c.length);
  if (!filas.length) return "";
  return `<h3 style="margin-top:14px">Cambios desde la ronda anterior</h3><div class="tl-cambios">${filas.map((x) =>
    `<div class="tl-cambio ${x.uid === yoUid ? "mio" : ""}" style="--c:${colorValido(x.eq.color) || "var(--linea)"}"><b>${esc(x.eq.nombre)}</b> <small class="tl-dueno">${nomJ(calc.jug.find((j) => j.uid === x.uid)?.nombre || "", x.uid)}</small><ul>${x.c.map((t) => `<li>${t}</li>`).join("")}</ul></div>`).join("")}</div>`;
};
const tablaTorneo = (jug, llave, yoUid) => tablaStats(jug, llave, ordenTorneo, { yoUid, nombre: (j) => j.eq?.nombre || j.ultimo?.nombre || j.nombre, dueno: (j) => j.nombre });

const pantallaBase = (h) => pantalla(h), $base = (s) => $(s), $$base = (s) => $$(s);
// Un torneo apagado (se fue a otra sala o página) corta su propio hilo con este error, sin tocar la pantalla nueva
export function torneoOnline(codigo = null, opts = {}) {
  return torneoOnline0(codigo, opts).catch((e) => { if (e?.message !== "torneo-apagado") throw e; });
}
async function torneoOnline0(codigo = null, { clave = "", rapida = false } = {}) {
  detenerTorneo();
  const inst = { apagado: false, limpiar: [] };
  inst.parar = () => { inst.apagado = true; for (const f of inst.limpiar.splice(0)) try { f(); } catch (e) { /* nada */ } };
  ESTADO.torneoVigente = inst;
  const corte = () => { if (inst.apagado) throw new Error("torneo-apagado"); };
  // Mientras siga vigente pinta y busca en la pantalla. Apagado, corta.
  const pantalla = (h) => { corte(); pantallaBase(h); };
  const $ = (s) => { corte(); return $base(s); };
  const $$ = (s) => { corte(); return $$base(s); };
  if (!NUBE.nubeActiva()) return pantalla(`<div class="aviso">El juego online no está disponible ahora.</div>`);
  if (!codigo) return torneoLive();
  // Link de una sala privada con la clave incluida (/live/CODIGO#clave=...)
  const enLink = (location.hash.match(/clave=([^&]+)/) || [])[1];
  if (!clave && enLink) clave = decodeURIComponent(enLink);
  if (!NUBE.sesion() && !(await sesionParaSala("Te invitaron a un Torneo LIVE", false))) return;
  corte();
  // Si abandonó este torneo, no se vuelve a meter solo. Tiene que pedirlo.
  const local0 = JSON.parse(localStorage.getItem(`pfc_torneo_${codigo}`) || "{}");
  if (local0.abandonado) {
    const volver = await new Promise((ok) => {
      pantalla(`<div class="centrado"><h2>Torneo LIVE · sala ${codigo}</h2><div class="aviso">Abandonaste este torneo. Tu equipo sigue jugando en automático.</div>
        <div class="fila"><button class="btn acento" id="tl-volver-a">Volver a entrar</button><button class="btn sec" id="tl-otras">Ver salas</button></div></div>`);
      $("#tl-volver-a").onclick = () => ok(true); $("#tl-otras").onclick = () => ok(false);
    });
    if (!volver) { fijarRuta("live"); return torneoLive(); }
    delete local0.abandonado;
    try { localStorage.setItem(`pfc_torneo_${codigo}`, JSON.stringify(local0)); } catch (e) { /* sin espacio */ }
  }
  let r0 = await NUBE.unirseTorneo(codigo, { clave, foto2: urlEntrenador(CONFIG.entrenador || "red") }).catch(() => "error");
  while (r0 === "clave" || r0 === "clave-mala") {
    const k = await new Promise((ok) => {
      pantalla(`<div class="centrado"><h2>🔒 Sala privada</h2><p class="sub">${r0 === "clave-mala" ? "Esa clave no es. Prueba otra vez." : "Esta sala tiene clave."}</p>
        <div class="fila" style="flex-wrap:nowrap">${campoClave('id="tl-k"')}<button class="btn acento" id="tl-ok">Entrar</button></div>
        <div class="fila"><button class="btn sec" id="tl-volver">Volver</button></div></div>`);
      $("#tl-k").focus();
      const ir2 = () => { const v = $("#tl-k").value.trim(); if (v) ok(v); };
      $("#tl-ok").onclick = ir2; $("#tl-k").onkeydown = (e) => { if (e.key === "Enter") ir2(); };
      $("#tl-volver").onclick = () => ok(null);
    });
    if (k === null) return torneoLive();
    clave = k;
    r0 = await NUBE.unirseTorneo(codigo, { clave, foto2: urlEntrenador(CONFIG.entrenador || "red") }).catch(() => "error");
  }
  corte();
  if (r0 !== "ok") {
    pantalla(`<div class="centrado"><div class="aviso">${r0 === "llena" ? "Esa sala ya tiene 8 jugadores." : r0 === "empezado" ? "Ese torneo ya empezó." : r0 === "no-existe" ? "No existe una sala con ese código." : "No se pudo entrar a la sala."}</div>
      <div class="fila"><button class="btn" id="d-volver">Volver</button></div></div>`);
    $("#d-volver").onclick = torneoLive; return;
  }
  fijarRuta(`live/${codigo}`);
  const yoUid = NUBE.sesion().uid;
  const dev = await NUBE.esDev().catch(() => false);   // el desarrollador puede llenar la sala con bots
  corte();
  let t = null, docs = [], avisar = null, alTorneo = null;
  // desfase: diferencia entre la hora del servidor y la de este dispositivo (sale de mi propio latido)
  let desfase = 0, ultVivo = 0;
  const dejar1 = NUBE.escucharTorneo(codigo, (d) => {
    t = d;
    NUBE.revisarDevs(Object.keys(d?.jugadores || {})).then((n) => n && avisar?.());
    const v = d?.vivo?.[yoUid]?.toMillis?.();
    if (v && v !== ultVivo) { ultVivo = v; desfase = v - Date.now(); }
    alTorneo?.();
    avisar?.();
  });
  let docsOk = false;
  const dejar2 = NUBE.escucharEquiposTorneo(codigo, (l) => { docs = l; docsOk = true; avisar?.(); });
  const cerrar = () => { dejar1(); dejar2(); avisar = null; alTorneo = null; };
  inst.limpiar.push(cerrar);
  // Espera hasta que se cumpla la condición; mientras, vuelve a pintar con cada cambio
  const esperar = (cond, pintar = null) => new Promise((ok) => {
    corte();
    const ver = () => { if (!t || inst.apagado) return; if (cond()) { avisar = null; ok(); } else pintar?.(); };
    avisar = ver; ver();
  }).then((v) => { corte(); return v; });
  const link = `${location.origin}/live/${codigo}${clave ? `#clave=${encodeURIComponent(clave)}` : ""}`;
  // El anfitrión avisa cada 20 s que sigue ahí (en la sala así aparece en la lista de salas abiertas).
  // Si se cae, el jugador que llegó primero toma su lugar. Los demás esperan un poco más por si ese también se fue.
  const latido = setInterval(() => {
    if (!t || t.estado === "cerrada") return;
    if (t.anfitrion.uid === yoUid) return NUBE.latidoTorneo(codigo);
    const fila = Object.values(t.jugadores || {}).filter((j) => j.uid !== t.anfitrion.uid && !j.bot).sort((a, b) => a.orden - b.orden).findIndex((j) => j.uid === yoUid);
    if (fila >= 0 && Date.now() - (t.ts || 0) > NUBE.SIN_ANFITRION + fila * 20000) NUBE.tomarAnfitrion(codigo, t).catch(() => {});
  }, 20000);
  inst.limpiar.push(() => clearInterval(latido));
  // Sala rápida (Jugar con amigos): el link queda copiado (o se abre el menú de compartir en el celular)
  let avisoLink = "";
  if (rapida) { compartirTexto(`🏟️ Juguemos Poké FC. Entra a mi sala.\n${link}`); avisoLink = matchMedia("(pointer:coarse)").matches ? "" : "✅ Link copiado. Pégalo en tu grupo y espera a que entren."; }
  // ----- Sala de espera -----
  await esperar(() => t && t.estado !== "sala", () => {
    const soyAnf = t.anfitrion.uid === yoUid;
    const js = Object.entries(t.jugadores || {}).sort((a, b) => a[1].orden - b[1].orden);
    const n = js.length, llaveOk = n === 4 || n === 8, puede = n >= 3 && (t.modo !== "llave" || llaveOk);
    pantalla(`<div class="centrado tl-sala"><h2>${t.privada ? "🔒 " : ""}${esc(t.nombreSala || "Torneo LIVE")}</h2>
      <div class="tl-sala-cols"><div class="carta tl-jug"><h3>Jugadores (${n}/8)</h3>
        <div class="tl-lista">${js.map(([uid, j]) => `<div class="tl-j">${fotoJugador(j)}<b>${nomJ(j.nombre, uid)}</b>${uid === t.anfitrion.uid ? `<small>Anfitrión</small>` : ""}${uid === yoUid ? `<small class="tu">Tú</small>` : ""}${j.bot ? `<small class="bot">Bot</small>` : ""}${j.bot && soyAnf && dev ? `<button class="tl-quitar" data-quitar="${esc(uid)}" title="Quitar bot">✕</button>` : ""}</div>`).join("")}</div>
        ${soyAnf && dev ? `<div class="fila tl-bots"><button class="btn sec" id="tl-bot" ${n >= 8 ? "disabled" : ""}>🤖 Agregar bot</button>${n < 8 ? `<button class="btn sec" id="tl-llenar">Llenar sala</button>` : ""}</div>` : ""}</div>
      <div class="tl-sala-der"><div class="carta sala-espera"><p class="sub" style="margin:0">${t.privada ? "Sala privada. El link ya lleva la clave." : "Sala pública. Aparece en la lista de salas abiertas."}</p><div class="codigo-sala">${codigo}</div>
        <div class="fila" style="justify-content:center"><button class="btn sec" id="d-copiar">Copiar link</button></div>${avisoLink ? `<p class="sub tl-copiado">${avisoLink}</p>` : ""}</div>
      <div class="carta tl-formato"><label>Formato</label>
        <div class="variantes" style="justify-content:center"><button class="var-btn ${t.modo === "vidas" ? "on" : ""}" data-modo="vidas" ${soyAnf ? "" : "disabled"}>Con vidas</button>
          <button class="var-btn ${t.modo === "llave" ? "on" : ""}" data-modo="llave" ${soyAnf && llaveOk ? "" : "disabled"}>Llave (4 u 8 jugadores)</button></div>
        <p class="sub" style="margin:8px 0 0">${t.modo === "llave" ? "Eliminación directa. Cuartos y semis a ida y vuelta, la final a un partido." : `Todos parten con ${VIDAS} vidas. Perder quita vidas según la diferencia. Si quedan impares, uno juega contra la CPU.`}</p></div></div></div>
      ${soyAnf ? `<div class="fila tl-botones"><button class="btn acento" id="tl-empezar" ${puede ? "" : "disabled"}>Empezar el torneo</button>${n === 2 ? `<button class="btn acento" id="tl-duelo">Son dos. Jugar un duelo</button>` : ""}<button class="btn sec" id="tl-salir">Salir</button></div>
        <p class="sub">${n < 3 ? "Faltan jugadores. Se necesitan al menos 3." : t.modo === "llave" && !llaveOk ? "La llave necesita 4 u 8 jugadores." : "Cuando estén todos, empieza. Cada elección del draft tiene 30 segundos."}</p>`
        : `<p class="sub">Esperando a que ${esc(t.anfitrion.nombre)} empiece el torneo…</p><div class="fila tl-botones"><button class="btn sec" id="tl-salir">Salir</button></div>`}</div>`);
    $("#d-copiar").onclick = () => { navigator.clipboard?.writeText(link); $("#d-copiar").textContent = "¡Copiado!"; };
    // Con dos personas no alcanza para un torneo: se pasan los dos a un duelo
    if ($("#tl-duelo")) $("#tl-duelo").onclick = async () => {
      $("#tl-duelo").disabled = true;
      try { const sala = await NUBE.crearSala("normal"); await NUBE.marcarTorneo(codigo, { duelo: sala, estado: "cerrada" }); }
      catch (e) { $("#tl-duelo").disabled = false; }
    };
    $("#tl-salir").onclick = () => { clearInterval(latido); (soyAnf ? NUBE.salirAnfitrion(codigo, t) : NUBE.salirTorneo(codigo)).catch(() => {}); cerrar(); torneoLive(); };
    if (soyAnf && dev) {
      // Cada bot recibe un Pokémon de nombre y un entrenador al azar. Juega solo con la semilla del torneo.
      const usados = new Set(js.map(([, j]) => j.nombre));
      const nuevoBot = () => {
        let p = null;
        for (let k = 0; k < 20 && (!p || usados.has(`Bot ${p.n}`)); k++) p = POOL[Math.floor(Math.random() * POOL.length)];
        usados.add(`Bot ${p.n}`);
        return { uid: `bot-${Math.random().toString(36).slice(2, 10)}`, nombre: `Bot ${p.n}`.slice(0, 20), foto: "",
          dt: urlEntrenador(AVATARES[Math.floor(Math.random() * AVATARES.length)]) };
      };
      $("#tl-bot").onclick = () => { $("#tl-bot").disabled = true; NUBE.agregarBotTorneo(codigo, nuevoBot()).catch(() => {}); };
      if ($("#tl-llenar")) $("#tl-llenar").onclick = () => { $("#tl-llenar").disabled = true; for (let k = n; k < 8; k++) NUBE.agregarBotTorneo(codigo, nuevoBot()).catch(() => {}); };
      $$("[data-quitar]").forEach((b) => (b.onclick = () => { b.disabled = true; NUBE.quitarBotTorneo(codigo, b.dataset.quitar).catch(() => {}); }));
    }
    if (soyAnf) {
      $$("[data-modo]").forEach((b) => (b.onclick = () => NUBE.marcarTorneo(codigo, { modo: b.dataset.modo })));
      if (t.modo === "llave" && !llaveOk) NUBE.marcarTorneo(codigo, { modo: "vidas" });   // la llave solo con 4 u 8
      $("#tl-empezar").onclick = () => {
        if (n < 3 || (t.modo === "llave" && !llaveOk)) return;
        $("#tl-empezar").disabled = true; NUBE.empezarTorneo(codigo, js.map(([u]) => u));
      };
    }
  });
  // El anfitrión cerró la sala antes de empezar
  if (t.estado === "cerrada" || !t.lista) {
    clearInterval(latido); cerrar();
    if (t.duelo) { ESTADO.modoActual = "online"; return duelo(t.duelo); }
    pantalla(`<div class="centrado"><div class="aviso">${esc(t.anfitrion.nombre)} cerró la sala.</div><div class="fila"><button class="btn" id="d-volver">Ver salas abiertas</button></div></div>`);
    $("#d-volver").onclick = torneoLive; return;
  }
  if (!t.lista.includes(yoUid)) {
    cerrar();
    pantalla(`<div class="centrado"><div class="aviso">Este torneo ya empezó sin ti.</div><div class="fila"><button class="btn" id="d-volver">Volver al inicio</button></div></div>`);
    $("#d-volver").onclick = inicio; return;
  }
  const llave = t.modo === "llave", soyAnf = () => t.anfitrion.uid === yoUid;   // puede cambiar si el anfitrión se cae
  const trofeoT = trofeoDe(t.semilla);
  const infoLl = (j) => ({ nombre: j.eq?.nombre || j.ultimo?.nombre || j.nombre, dueno: j.nombre, color: colorValido((j.eq || j.ultimo)?.color), mio: j.uid === yoUid });
  const verLlave = (l, anim = -1) => llaveVivoHTML(l, infoLl, { trofeo: trofeoT, anim });
  // Presencia. Cada uno late cada 20 s con la hora del servidor. Si alguien lleva más de 100 s sin latir,
  // el primero de la lista que sigue presente lo pasa a automático (desde la ronda que le falta).
  const ms = (x) => x?.toMillis?.() || 0;
  const revisarAusentes = () => {
    const ahora = ms(t?.vivo?.[yoUid]);
    if (!ahora) return;
    const presente = (u) => { const ref = ms(t.vivo?.[u]) || ms(t.empezo); return !ref || ahora - ref < 100000; };
    const atentos = t.lista.filter((u) => !autoAhora(t, u) && presente(u));
    if (atentos[0] !== yoUid) return;
    const calc = calcularTorneo(t, docs, 15);
    if (calc.fin) return;
    for (const j of calc.jug) if (j.uid !== yoUid && j.vidas > 0 && !autoAhora(t, j.uid) && !presente(j.uid)) {
      const r = Math.max(calc.rondas.length + 1, ...docs.filter((d) => d.uid === j.uid && d.ronda >= 1).map((d) => d.ronda + 1));
      NUBE.cambiarAuto(codigo, j.uid, (d) => (autoAhora(d, j.uid) ? null : [...tramosAuto(d, j.uid), r])).catch(() => {});
    }
  };
  NUBE.vivoTorneo(codigo);
  const vigia = setInterval(() => { NUBE.vivoTorneo(codigo); revisarAusentes(); }, 20000);
  inst.limpiar.push(() => clearInterval(vigia));
  const local = JSON.parse(localStorage.getItem(`pfc_torneo_${codigo}`) || "{}");   // objetos ganados y Pokémon ya usados
  const inv = local.inv || [], usados = new Set(local.usados || []);
  const guardarLocal = () => { try { localStorage.setItem(`pfc_torneo_${codigo}`, JSON.stringify({ ...local, inv, usados: [...usados] })); } catch (e) { /* sin espacio */ } };
  const miDoc = (r) => docs.find((d) => d.uid === yoUid && d.ronda === r);
  // ----- Draft (todos a la vez) -----
  // Si me habían pasado a automático y vuelvo, retomo el control desde la próxima ronda que nadie ha subido todavía
  // También sirve si me pasaron a automático por no elegir a tiempo
  const retomar = async () => {
    if (!autoAhora(t, yoUid)) return;
    const calc0 = calcularTorneo(t, docs, 15), yo0 = calc0.jug.find((j) => j.uid === yoUid);
    if (calc0.fin || !(yo0?.vidas > 0)) return;
    const v = Math.max(calc0.rondas.length + 1, ...docs.filter((d) => d.ronda >= 1).map((d) => d.ronda + 1));
    await NUBE.cambiarAuto(codigo, yoUid, (d) => (autoAhora(d, yoUid) ? [...tramosAuto(d, yoUid), v] : null)).catch(() => {});
  };
  await esperar(() => docsOk);
  await retomar();
  if (!miDoc(1) && !autoEnRonda(t, yoUid, 1)) {
    // Las ofertas salen de la semilla del torneo y el avance se guarda: recargar (o cambiar de idioma) no da otro draft
    let eq = local.draft;
    if (!eq) {
      const { nombre, formacion } = await armarEquipo(`Torneo LIVE · sala ${codigo}`);
      corte();
      eq = miEntrenador(nuevoEquipo(nombre, formacion)); eq.canteranos = true;
    }
    const rngDe = (e) => derivar(t.semilla, "oferta", yoUid, e.nOferta, e.banca.length, libres(e).map((i) => e.casillas[i].rol).join());
    corte();
    await draftCompletoUI(eq, usados, rngDe, `<p class="sub tl-draft-cab">Torneo LIVE · sala ${codigo} <button class="btn-link" data-abandonar>Abandonar</button></p>`, () => { local.draft = eq; guardarLocal(); NUBE.subirEquipoTorneo(codigo, 0, JSON.stringify(eq)).catch(() => {}); }, 30);
    corte();
    delete local.draft; guardarLocal();
    await NUBE.subirEquipoTorneo(codigo, 1, JSON.stringify(eq));
  }
  // Paneles de la espera: uno por entrenador, con su avance y el tiempo que le queda
  const totalPicks = (eq) => (eq?.casillas?.length || 11) + TAM_BANCA;
  const picksDe = (eq) => (eq ? eq.casillas.filter((c) => c.jug).length + eq.banca.length : 0);
  const vistoPick = new Map();
  const panelesEspera = (calc) => t.lista.map((u) => {
    const j = t.jugadores[u] || { nombre: "?" }, jc = calc.jug.find((x) => x.uid === u);
    const listo = docs.some((d) => d.uid === u && d.ronda === visto + 1);
    let estado = "", barra = 0, reloj = "";
    if (jc && jc.vidas <= 0) estado = `<span class="tl-p-est fuera">Eliminado</span>`;
    else if (j.bot) { estado = `<span class="tl-p-est auto">🤖 Bot</span>`; barra = 100; }
    else if (autoAhora(t, u)) { estado = `<span class="tl-p-est auto">Automático</span>`; barra = 100; }
    else if (listo) { estado = `<span class="tl-p-est ok">Listo ✓</span>`; barra = 100; }
    else if (!visto) {
      const prog = docs.find((d) => d.uid === u && d.ronda === 0), eq = prog ? JSON.parse(prog.eq) : null, n = picksDe(eq), tot = totalPicks(eq);
      barra = Math.round((n / tot) * 100);
      estado = eq ? `<span class="tl-p-est">${n} de ${tot}</span>` : `<span class="tl-p-est">Armando su equipo</span>`;
      // La hora del último pick viene de la nube. Si no viene (otro con una versión antigua del sitio), se usa cuándo se vio cambiar aquí.
      const v = vistoPick.get(u);
      if (!v || v.n !== n) vistoPick.set(u, { n, t: Date.now() + desfase });
      const desde = prog?.ts?.toMillis ? prog.ts.toMillis() : vistoPick.get(u).t;
      if (eq) reloj = `<span class="tl-p-reloj" data-hasta="${desde + 30000}"></span>`;
    } else estado = `<span class="tl-p-est">Eligiendo recompensa</span>`;
    return `<div class="tl-panel ${u === yoUid ? "yo" : ""} ${listo ? "listo" : ""}">${fotoJugador(j)}<b>${nomJ(j.nombre, u)}</b>${estado}
      <div class="tl-p-barra"><i style="width:${barra}%"></i></div>${reloj}</div>`;
  }).join("");
  let tictac = null;
  const relojesEspera = () => {
    clearInterval(tictac);
    const pintar = () => $$("[data-hasta]").forEach((el) => {
      const s = Math.min(30, Math.max(0, Math.ceil((+el.dataset.hasta - (Date.now() + desfase)) / 1000)));
      el.textContent = `⏱ ${s}`; el.classList.toggle("urge", s <= 5);
    });
    pintar(); tictac = setInterval(pintar, 1000);
  };
  inst.limpiar.push(() => clearInterval(tictac));
  // Tiempo para decidir. Al acabarse se elige solo lo primero que haya en pantalla (como el reloj del draft).
  // Cada plazo es de una sola etapa y se apaga con ella (o con el torneo), así nunca queda un reloj en 0 eligiendo por uno.
  const plazo = (seg) => {
    const chip = document.createElement("div");
    chip.className = "crono crono-fijo"; document.body.appendChild(chip);
    let s = seg, tic = null;
    const fin = () => { clearInterval(tic); chip.parentNode?.removeChild(chip); const k = inst.limpiar.indexOf(fin); if (k >= 0) inst.limpiar.splice(k, 1); };
    tic = setInterval(() => {
      if (inst.apagado) return fin();
      s--; chip.textContent = `⏱ ${Math.max(0, s)}`; chip.classList.toggle("urge", s <= 10);
      if (s <= 0) for (const sel of [".recompensa[data-i]", ".evo-rama", "#ok", "#seguir", ".lista-j button[data-i]", "#cancelar"]) {
        const b = document.querySelector(`#app ${sel}`);
        if (b) { b.click(); break; }
      }
    }, 1000);
    chip.textContent = `⏱ ${s}`;
    inst.limpiar.push(fin);
    return fin;
  };
  // Al terminar el draft se presentan los equipos uno por uno, con los Pokémon entrando a la cancha
  const presentarEquipos = (ronda) => new Promise((ok) => {
    const lista = t.lista.filter((u) => ronda.equipos.has(u));
    if (!lista.length) return ok();
    let i = Math.max(0, lista.indexOf(yoUid)), auto = null;
    const fin = plazo(45);
    const salir = () => { clearTimeout(auto); fin(); ok(); };
    const ver = (k) => {
      if (inst.apagado) return clearTimeout(auto);
      i = (k + lista.length) % lista.length;
      const u = lista[i], eq = ronda.equipos.get(u), j = t.jugadores[u] || { nombre: "?" };
      pantalla(`<div class="centrado tl-presenta"><h2>Los equipos</h2>
        <div class="tl-squad" style="--c:${colorValido(eq.color) || "var(--a)"}">
          <div class="tl-squad-cab">${fotoJugador(j)}<div><b>${esc(eq.nombre)}</b><small>${esc(j.nombre)} · ${esc(eq.formacion)} · rating ${valoracion(eq).TOTAL}</small></div></div>
          <div class="tl-squad-cuerpo revela">${canchaHTML(eq)}${bancaHTML(eq)}</div></div>
        <div class="tl-puntos">${lista.map((x, k) => `<button class="${k === i ? "on" : ""}" data-k="${k}" aria-label="${esc(t.jugadores[x]?.nombre || "")}"></button>`).join("")}</div>
        <div class="fila" style="margin-top:10px">${lista.length > 1 ? `<button class="btn sec" id="ant">‹</button><button class="btn sec" id="sig">›</button>` : ""}<button class="btn acento" id="ok">A jugar</button></div></div>`);
      $$(".revela .slot").forEach((el, k) => el.style.setProperty("--d", `${0.15 + k * 0.09}s`));
      $$(".revela .banca .s").forEach((el, k) => el.style.setProperty("--d", `${1.2 + k * 0.12}s`));
      $$("[data-k]").forEach((b) => (b.onclick = () => ver(+b.dataset.k)));
      if ($("#ant")) { $("#ant").onclick = () => ver(i - 1); $("#sig").onclick = () => ver(i + 1); }
      $("#ok").onclick = salir;
      clearTimeout(auto);
      if (lista.length > 1) auto = setTimeout(() => ver(i + 1), 6000);
    };
    ver(i);
  });
  // Quien queda eliminado sigue mirando el torneo, pero puede irse cuando quiera
  const eliminado = (calc) => (calc?.jug.find((j) => j.uid === yoUid)?.vidas ?? 1) <= 0;
  // Quien sigue vivo puede abandonar. Su equipo sigue en automático para que nadie lo espere, y no vuelve a entrar solo.
  const botonSalir = (calc) => (eliminado(calc) ? `<button class="btn sec" data-salir-t>Salir del torneo</button>` : `<button class="btn sec" data-abandonar>Abandonar torneo</button>`);
  const abandonar = async () => {
    const calc0 = calcularTorneo(t, docs, 15), vivo = (calc0.jug.find((j) => j.uid === yoUid)?.vidas ?? 0) > 0 && !calc0.fin;
    if (vivo) {
      if (!(await confirmar("¿Abandonar el torneo? Tu equipo sigue jugando solo, en automático.", { si: "Abandonar", no: "Seguir jugando" }))) return;
      const r = Math.max(calc0.rondas.length + 1, ...docs.filter((d) => d.uid === yoUid && d.ronda >= 1).map((d) => d.ronda + 1));
      await NUBE.cambiarAuto(codigo, yoUid, (d) => (autoAhora(d, yoUid) ? null : [...tramosAuto(d, yoUid), r])).catch(() => {});
      local.abandonado = true; guardarLocal();
    }
    if (inst.apagado) return;
    detenerTorneo(); fijarRuta("live"); torneoLive();
  };
  const alClic = (e) => {
    if (inst.apagado) return;
    if (e.target.closest("#app [data-abandonar]")) abandonar();
    else if (e.target.closest("#app [data-salir-t]")) { detenerTorneo(); inicio(); }
  };
  document.addEventListener("click", alClic);
  inst.limpiar.push(() => document.removeEventListener("click", alClic));
  const col = COL.cargar();
  let visto = 0;
  // ----- Rondas -----
  for (;;) {
    let calc = null;
    await retomar();
    // Espera a que todos los que siguen tengan su equipo para la ronda siguiente
    await esperar(() => {
      calc = calcularTorneo(t, docs, visto + 1);
      return calc.fin || calc.rondas.length > visto;
    }, () => {
      pantalla(`<div class="centrado tl-espera"><h2>${visto ? `Ronda ${visto + 1}` : "Draft"} · esperando</h2>
        <p class="sub">${miDoc(visto + 1) ? "Tu equipo está listo." : "Esperando…"} ${visto ? "Cada uno elige su recompensa." : "Cada elección tiene 30 segundos."} Si alguien se va, sigue en automático.</p>
        <div class="tl-paneles">${panelesEspera(calc)}</div>
        ${calc.jug.some((j) => j.eq) && visto ? (llave ? verLlave(calc.ll) : `<div class="carta" style="margin-top:14px">${tablaTorneo(calc.jug, llave, yoUid)}</div>`) : ""}
        <div class="fila" style="margin-top:14px">${botonSalir(calc)}</div></div>`);
      relojesEspera();
    });
    clearInterval(tictac);
    if (calc.rondas.length <= visto) break;   // terminó
    const ronda = calc.rondas[visto];
    if (!visto) await presentarEquipos(ronda);
    corte();
    if (!visto && llave) await sorteoLlave(calc.ll, infoLl, { trofeo: trofeoT, plazo: () => plazo(40) });
    corte();
    visto++;
    const mio = ronda.partidos.find((p) => p.a.uid === yoUid || p.b.uid === yoUid);
    // Antes del partido: la ronda completa. Quien no juega elige qué partido mirar.
    let mirar = null;
    await new Promise((ok) => {
      pantalla(`<div class="centrado"><h2>${ronda.nombre}</h2>${llave ? verLlave(ronda.llAntes) : `<div class="carta">${tablaTorneo(calc.jug.map((j) => ({ ...j, ...ronda.antes.get(j.uid) })), llave, yoUid)}</div>`}
        <h3 style="margin-top:14px">Partidos</h3>
        ${mio ? "" : `<p class="sub" style="margin:0 0 8px">Eres espectador. Toca un partido para mirarlo en vivo.</p>`}
        <div class="lista-j" style="width:100%">${ronda.partidos.map((p, i) => `<${mio ? "div" : `button data-mirar="${i}"`} class="it ${p === mio || p.b.fantasma === yoUid ? "mio" : ""} ${mio ? "" : "tl-mirar"}" style="grid-template-columns:1fr auto 1fr"><b>${esc(p.A.nombre)}<small class="tl-dueno"> ${nomJ(p.a.nombre, p.a.uid)}</small></b><span>${mio ? "vs" : "👁 Mirar"}</span><b style="text-align:right">${esc(p.B.nombre)}<small class="tl-dueno"> ${nomJ(p.b.nombre, p.b.uid)}</small></b></${mio ? "div" : "button"}>`).join("")}</div>
        ${cambiosRondaHTML(calc, visto - 1, yoUid)}
        <div class="fila" style="margin-top:14px"><button class="btn acento" id="${mio ? "ok" : "solo-res"}">${mio ? "Estoy listo" : "Solo resultados"}</button>${botonSalir(calc)}</div></div>`);
      const fin = mio ? plazo(30) : () => {};
      $(mio ? "#ok" : "#solo-res").onclick = () => { fin(); ok(); };
      $$("[data-mirar]").forEach((b) => (b.onclick = () => {
        mirar = ronda.partidos[+b.dataset.mirar];
        // Se anota como hincha de ese partido (sale en la grada de los que lo están viendo)
        NUBE.marcarTorneo(codigo, { [`listos.m${ronda.r}.${yoUid}`]: +b.dataset.mirar }).catch(() => {});
        ok();
      }));
    });
    // Los partidos de la ronda parten a la vez, cuando todos los que juegan dicen listo
    const rk = `r${ronda.r}`;
    const jugando = ronda.partidos.flatMap((p) => [p.a, p.b]).filter((x) => !x.cpu && !autoEnRonda(t, x.uid, ronda.r)).map((x) => x.uid);
    // Si alguien no dice listo (se le cortó o quedó en otra pantalla), a los 40 segundos parten igual
    let topeListo = false;
    const relojListo = setTimeout(() => { topeListo = true; avisar?.(); }, 40000);
    inst.limpiar.push(() => clearTimeout(relojListo));
    const todosListos = () => topeListo || jugando.every((u) => t.listos?.[rk]?.[u] || autoAhora(t, u));
    if (mio) {
      await NUBE.marcarTorneo(codigo, { [`listos.${rk}.${yoUid}`]: true }).catch(() => {});
      await esperar(todosListos, () => {
        const faltan = jugando.filter((u) => !t.listos?.[rk]?.[u] && !autoAhora(t, u));
        pantalla(`<div class="centrado"><h2>${ronda.nombre}</h2><div class="carta sala-espera"><p>¡Listo!</p>
          <p class="sub">Los partidos parten todos juntos. Falta${faltan.length > 1 ? "n" : ""} ${faltan.map((u) => `<b>${esc(t.jugadores[u]?.nombre || "?")}</b>`).join(", ")}.</p>
          <p class="sub" style="font-size:13px">Quien no diga listo en 30 segundos entra igual.</p></div>
          <div class="fila" style="margin-top:14px">${botonSalir(calc)}</div></div>`);
      });
    }
    // Los que miran un partido salen en la grada como hinchas neutrales, con su entrenador
    const grada = (p) => ({ escuchar: (cb) => {
      const iP = ronda.partidos.indexOf(p);
      alTorneo = () => {
        const m = t?.listos?.[`m${ronda.r}`] || {};
        cb(Object.keys(m).filter((u) => m[u] === iP && t.jugadores[u]).sort().map((u) => ({ uid: u, ...t.jugadores[u] })));
      };
      alTorneo();
    } });
    if (!mio && mirar) {
      await esperar(todosListos, () => {
        pantalla(`<div class="centrado"><h2>${ronda.nombre}</h2><div class="carta sala-espera"><p>Mirando ${esc(mirar.A.nombre)} vs ${esc(mirar.B.nombre)}</p>
          <p class="sub">Los partidos parten cuando todos digan listo.</p></div></div>`);
      });
      corte();
      const velAntes = CONFIG.velocidad;
      await verPartido(mirar.res, mirar.A, mirar.B, { titulo: `${ronda.nombre} · espectador`, lado: mirar.res.ganador, grada: grada(mirar),
        etiquetas: llave ? null : { A: mirar.a.cpu ? "" : `♥ ${mirar.antes.A}`, B: mirar.b.cpu ? "" : `♥ ${mirar.antes.B}` } });
      alTorneo = null; CONFIG.velocidad = velAntes;
      corte();
    }
    // Cada uno avisa cuando su partido terminó. Los resultados de la ronda no se ven hasta que terminan todos los que juegan.
    const fk = `f${ronda.r}`;
    const avisarFin = () => NUBE.marcarTorneo(codigo, { [`listos.${fk}.${yoUid}`]: true }).catch(() => {});
    let evos = [];
    if (mio) {
      const lado = mio.a.uid === yoUid ? "A" : "B", yo = lado === "A" ? mio.a : mio.b;
      registrarPartido(col, mio.res, lado); COL.registrarEquipo(col, yo.eq); COL.guardar(col);
      const vid = (x, l) => (x.cpu || llave ? "" : `♥ ${mio.antes[l]}`);
      const perdio = mio.pierde === yo;
      const extra = `<div class="aviso">${llave && !mio.pierde ? "Partido de ida. Todo se define en la vuelta." : perdio ? (llave ? `${mio.res.global ? `Global ${mio.res.global[0]}-${mio.res.global[1]}. ` : ""}Quedas eliminado.` : `Pierdes ${mio.d} vida${mio.d > 1 ? "s" : ""}.`) : llave ? `${mio.res.global ? `Global ${mio.res.global[0]}-${mio.res.global[1]}. ` : ""}¡Pasas de ronda!` : "¡Ganaste!"}</div>`;
      // Velocidad por votación: cambia cuando todos los que están jugando eligen la misma
      let alVoto = null;
      const dejarV = NUBE.escucharTorneo(codigo, (x) => {
        const v = x?.votos?.[rk] || {}, otros = jugando.filter((u) => u !== yoUid && !autoAhora(x, u));
        const vals = otros.map((u) => v[u]);
        const todos = vals.length && vals.every((y) => y && y === vals[0]) ? vals[0] : null;
        const conMio = otros.filter((u) => v[u] && v[u] === v[yoUid]).length;
        alVoto?.(v[yoUid], todos ?? (otros.length ? null : v[yoUid]),
          v[yoUid] && !(todos && todos === v[yoUid]) ? `Votaron igual que tú ${conMio} de ${otros.length}. Cambia cuando todos elijan lo mismo.` : null);
      });
      inst.limpiar.push(dejarV);
      const velAntes = CONFIG.velocidad; CONFIG.velocidad = 1;
      const sync = { votar: (v) => NUBE.marcarTorneo(codigo, { [`votos.${rk}.${yoUid}`]: v }), escuchar: (cb) => { alVoto = cb; },
        info: "Todos juegan a la vez. La velocidad cambia cuando todos eligen la misma." };
      await verPartido(mio.res, mio.A, mio.B, { titulo: `${ronda.nombre} · Torneo LIVE`, lado, sync, extraFinal: extra, etiquetas: { A: vid(mio.a, "A"), B: vid(mio.b, "B") },
        alTerminar: avisarFin, grada: grada(mio) });
      alTorneo = null; dejarV(); CONFIG.velocidad = velAntes;
      corte();
      evos = revisarEvoluciones(POR_ID, yo.eq, mio.res, derivar(t.semilla, "evo", ronda.r, yoUid), true);
    }
    if (mio) avisarFin();   // por si salió del partido antes del final
    {
      // Si alguien quedó pegado (pestaña en segundo plano o se fue), al minuto y medio se muestran igual.
      // También se pueden ver altiro con el botón (solo cambia tu pantalla).
      let tope = false;
      const reloj = setTimeout(() => { tope = true; avisar?.(); }, 90000);
      inst.limpiar.push(() => clearTimeout(reloj));
      await esperar(() => tope || jugando.every((u) => t.listos?.[fk]?.[u] || autoAhora(t, u)), () => {
        const faltan = jugando.filter((u) => !t.listos?.[fk]?.[u] && !autoAhora(t, u));
        pantalla(`<div class="centrado"><h2>${ronda.nombre}</h2><div class="carta sala-espera"><p>Esperando que terminen los partidos</p>
          <p class="sub">Los resultados se ven cuando todos terminen de jugar.</p>
          <p class="sub tl-faltan">Siguen jugando<br>${faltan.map((u) => `<b>${esc(t.jugadores[u]?.nombre || "?")}</b>`).join(" · ")}</p></div>
          <div class="fila" style="margin-top:14px"><button class="btn acento" id="tl-ver-ya">Ver resultados ya</button>${botonSalir(calc)}</div></div>`);
        $("#tl-ver-ya").onclick = () => { tope = true; avisar?.(); };
      });
      clearTimeout(reloj);
    }
    const yoJ = calc.jug.find((j) => j.uid === yoUid);
    const sigue = yoJ.vidas > 0 && calc.jug.filter((j) => j.vidas > 0).length > 1 && visto < 15 && !autoEnRonda(t, yoUid, visto + 1);
    // 30 segundos para mirar los resultados, y después otro plazo propio para elegir la recompensa
    const finRes = sigue && !miDoc(visto + 1) ? plazo(30) : () => {};
    // Resultados de todos
    await new Promise((ok) => {
      pantalla(`<div class="centrado ${llave ? "lv-pant" : ""}"><h2>${ronda.nombre} · resultados</h2>
        <div class="lista-j" style="width:100%">${ronda.partidos.map((p) => `<div class="it ${p === mio ? "mio" : ""}" style="grid-template-columns:1fr auto 1fr"><b>${esc(p.A.nombre)}</b><span class="tl-res">${marcadorRes(p.res)}</span><b style="text-align:right">${esc(p.B.nombre)}</b></div>`).join("")}</div>
        ${llave ? verLlave(ronda.llDespues, ronda.ida ? -1 : ronda.etapa) : `<div class="carta" style="margin-top:14px">${tablaTorneo(calc.jug, llave, yoUid)}</div>`}
        <div class="fila" style="margin-top:14px"><button class="btn acento" id="ok">Seguir</button>${eliminado(calc) ? botonSalir(calc) : ""}</div></div>`);
      $("#ok").onclick = ok;
    });
    finRes();
    if (sigue && !miDoc(visto + 1)) {
      const finPlazo = plazo(45);
      const eq = yoJ.eq;
      if (evos.length) await elegirEvoluciones(evos, eq);
      corte();
      const rr = derivar(t.semilla, "recompensa", visto, yoUid);
      const ops = opcionesRecompensa(rr, inv);
      const elegida = local.rec?.[visto];
      const el = elegida != null ? ops[elegida] : await new Promise((ok) => {
        pantalla(`<div class="pant-rec"><h2>Tu recompensa</h2><p class="sub">${llave ? (ronda.ida ? "Se viene la vuelta." : "Pasaste de ronda.") : `Te quedan ${yoJ.vidas} vidas.`} Elige una antes de la próxima ronda.</p>
          <div class="recompensas">${ops.map((o, i) => tarjetaRec(o, i)).join("")}</div></div>`);
        $$("[data-i]").forEach((b) => (b.onclick = () => { local.rec = { ...(local.rec || {}), [visto]: +b.dataset.i }; guardarLocal(); ok(ops[+b.dataset.i]); }));
      });
      corte();
      await aplicarRecompensa(el, eq, inv, usados, rr);
      corte();
      await pantallaCambios(eq);
      corte();
      guardarLocal();
      finPlazo();
      await NUBE.subirEquipoTorneo(codigo, visto + 1, JSON.stringify(eq));
    }
  }
  // ----- Final -----
  const calc = calcularTorneo(t, docs, 15);
  cerrar(); clearInterval(vigia); clearInterval(tictac);
  const campeon = [...calc.jug].sort(ordenTorneo)[0];
  const gane = campeon.uid === yoUid;
  if (gane) { col.copas = (col.copas || 0) + 1; COL.dar(col, "rey_live", []); COL.guardar(col); }
  const trofeo = trofeoT;
  const eqC = campeon.eq || campeon.ultimo;
  // Gran bloque horizontal: el trofeo arriba, y al lado el once campeón, la tabla y las estadísticas
  pantalla(`<div class="tl-final">
    <div class="aviso campeon tl-campeon">${trofeoSVG(trofeo, { alto: 120 })}<div><small>${TROFEOS[trofeo].n} · Torneo LIVE</small>
      <span class="tl-c-nom">${gane ? "¡Eres el campeón!" : `¡${esc(eqC?.nombre || campeon.nombre)} es campeón!`}</span><span class="sub">${esc(campeon.nombre)}${eqC?.formacion ? ` · ${esc(eqC.formacion)}` : ""}</span></div></div>
    <div class="tl-fila ${llave ? "lv-fin" : ""}">
      <div class="tl-col-cancha">${eqC ? canchaHTML(eqC) : ""}</div>
      <div class="carta tl-col-tabla"><h3>${llave ? "La llave" : "Tabla final"}</h3>${llave ? verLlave(calc.ll) : tablaTorneo(calc.jug, llave, yoUid)}
        <div class="fila" style="margin-top:14px;justify-content:center"><button class="btn acento" id="tl-rev" ${soyAnf() ? "" : "hidden"}>Otro torneo con los mismos</button><button class="btn ${soyAnf() ? "sec" : "acento"}" id="ok">Volver al inicio</button></div>
        <p class="sub" id="tl-rev-msg" style="text-align:center">${soyAnf() ? "" : `Si ${esc(t.anfitrion.nombre)} arma otro, aparece aquí para entrar.`}</p></div>
    </div>
    ${estadisticasHTML(calc.est)}</div>`);
  // Revancha. El anfitrión arma otra sala igual y deja el código en esta. Los demás lo ven y entran con un toque.
  let dejarRev = null;
  $("#ok").onclick = () => { dejarRev?.(); inicio(); };
  $("#tl-rev").onclick = async () => {
    $("#tl-rev").disabled = true;
    try {
      const nuevo = await NUBE.crearTorneo(t.modo, { nombre: t.nombreSala || "", clave, foto2: urlEntrenador(CONFIG.entrenador || "red") });
      await NUBE.marcarTorneo(codigo, { siguiente: nuevo });
      dejarRev?.(); torneoOnline(nuevo, { clave });
    } catch (e) { $("#tl-rev").disabled = false; $("#tl-rev-msg").textContent = "No se pudo crear la sala. Prueba de nuevo."; }
  };
  if (!soyAnf()) dejarRev = NUBE.escucharTorneo(codigo, (d) => {
    const b = document.getElementById("tl-rev");
    if (!b) { dejarRev?.(); dejarRev = null; return; }
    if (!d?.siguiente) return;
    b.hidden = false; b.textContent = "Entrar a la revancha"; b.classList.add("latido");
    $("#tl-rev-msg").innerHTML = `🔥 <b>${esc(d.anfitrion.nombre)}</b> armó otro torneo.`;
    b.onclick = () => { dejarRev?.(); dejarRev = null; torneoOnline(d.siguiente, { clave }); };
  });
  clearInterval(latido);
  if (t.anfitrion.uid === yoUid) NUBE.terminarTorneo(codigo);
  try { localStorage.removeItem(`pfc_torneo_${codigo}`); } catch (e) { /* nada */ }
}
