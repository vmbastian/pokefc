// Duelo online con sala (/duel, /room/CODIGO) y rival al azar (/random).
import { derivar } from "../azar.js?v=202612100322";
import * as COL from "../coleccion.js?v=202612100322";
import { libres, nuevoEquipo } from "../draft.js?v=202612100322";
import { simular } from "../partido.js?v=202612100322";
import * as NUBE from "../nube.js?v=202612100322";
import { BALON_SVG, inicio } from "../paginas/inicio.js?v=202612100322";
import { fijarRuta, ir, pantalla } from "../rutas.js?v=202612100322";
import { $, $$, CONFIG, esc, ESTADO, guardarConfig, miEntrenador } from "../ui/comun.js?v=202612100322";
import { armarEquipo, draftCompletoUI, registrarPartido } from "../ui/draft.js?v=202612100322";
import { prePartido, sugerenciasHTML, verPartido } from "../ui/partido.js?v=202612100322";
import { menuEntrar } from "../ui/sesion.js?v=202612100322";
import { enlaceX } from "../ui/social.js?v=202612100322";
import { aplicarTema } from "../ui/tema.js?v=202612100322";
import { cartelOcasion, eleccionesDe, finRanked, guardarPendienteRanked, huella, SEG_OCASION } from "./ranked.js?v=202612100322";

// ---------- Duelo online ----------
export async function duelo(codigoInicial = null) {
  if (!NUBE.nubeActiva()) return pantalla(`<div class="aviso">El juego online no está disponible ahora.</div>`);
  if (!NUBE.sesion() || (NUBE.esInvitado() && !codigoInicial)) {
    // Crear una sala pide cuenta. Para entrar a la sala de un amigo basta con un nombre, aunque se recomienda la cuenta.
    if (!codigoInicial) {
      pantalla(`<h2>Duelo online</h2><div class="aviso" id="d-pide-cuenta">Para crear una sala tienes que iniciar sesión. Así tu amigo sabe contra quién juega.</div>
        <div class="fila"><button class="btn acento" id="d-entrar">Iniciar sesión</button><button class="btn sec" id="d-volver">Volver</button></div>`);
      $("#d-entrar").onclick = () => menuEntrar(); $("#d-volver").onclick = inicio;
      return;
    }
    const nombre = await new Promise((ok) => {
      pantalla(`<h2>Te invitaron a un duelo</h2><div class="vs" id="d-pide-cuenta">
        <div class="carta"><h3>Con tu cuenta <small class="recomendado">Recomendado</small></h3>
          <p class="sub">Guardas tu colección, sales en el ranking y tu amigo ve tu avatar.</p>
          <button class="btn acento" id="d-entrar">Iniciar sesión</button></div>
        <div class="carta"><h3>Como invitado</h3><p class="sub">Juegas sin cuenta, solo con un nombre. No se guarda nada.</p>
          <div class="fila"><input id="d-nom" maxlength="20" placeholder="Tu nombre" value="${esc(CONFIG.nombreInvitado || "")}"><button class="btn sec" id="d-inv">Jugar</button></div></div></div>`);
      $("#d-entrar").onclick = () => menuEntrar();
      const jugar = () => { const n = $("#d-nom").value.trim(); if (n) ok(n.slice(0, 20)); else $("#d-nom").focus(); };
      $("#d-inv").onclick = jugar; $("#d-nom").onkeydown = (e) => { if (e.key === "Enter") jugar(); };
    });
    CONFIG.nombreInvitado = nombre; guardarConfig();
    try { await NUBE.entrarInvitado(nombre); } catch (e) {
      return pantalla(`<div class="aviso">No se pudo entrar como invitado. Prueba iniciando sesión.</div>`);
    }
  }
  let codigo = codigoInicial;
  if (!codigo) {
    codigo = await new Promise((ok) => {
      pantalla(`<h2>Duelo con un amigo</h2>
        <div class="vs"><div class="carta"><h3>Crear sala</h3><p class="sub">Te damos un código para compartir. Cada uno arma su equipo y juegan.</p>
          <button class="btn acento" id="d-crear">Crear sala</button></div>
        <div class="carta"><h3>Unirme con código</h3><p class="sub">Escribe el código que te mandó tu amigo.</p>
          <div class="fila"><input id="d-cod" maxlength="5" placeholder="ABCDE" style="text-transform:uppercase;font-size:20px;letter-spacing:4px;width:9em"><button class="btn acento" id="d-unir">Entrar</button></div>
          <p class="sub" id="d-err" style="color:#c33"></p></div></div>`);
      $("#d-crear").onclick = async () => { $("#d-crear").disabled = true; try { ok(await NUBE.crearSala("normal")); } catch (e) { $("#d-crear").disabled = false; } };
      const unir = async () => {
        const c = $("#d-cod").value.trim().toUpperCase();
        if (c.length !== 5) return;
        const r = await NUBE.unirseSala(c).catch(() => "error");
        if (r === "ok") ok(c);
        else $("#d-err").textContent = r === "llena" ? "Esa sala ya está llena." : r === "no-existe" ? "No existe una sala con ese código." : "No se pudo entrar.";
      };
      $("#d-unir").onclick = unir; $("#d-cod").onkeydown = (e) => { if (e.key === "Enter") unir(); };
    });
  } else {
    const r = await NUBE.unirseSala(codigo).catch(() => "error");
    if (r !== "ok") return pantalla(`<div class="aviso">${r === "llena" ? "Esa sala ya está llena." : "No existe una sala con ese código."}</div><div class="fila"><button class="btn" id="d-volver">Volver al inicio</button></div>`), ($("#d-volver").onclick = inicio);
  }
  fijarRuta(`room/${codigo}`);
  const yoUid = NUBE.sesion().uid;
  let sala = null, esperando = null, irDespues = null;
  const vigias = new Set();   // esperas con tiempo límite (ocasiones de Ranked)
  const quitar = NUBE.escucharSala(codigo, (d) => { sala = d; if (esperando) esperando(d); vigias.forEach((f) => f(d)); });
  const cuandoT = (cond, ms) => new Promise((ok) => {
    if (sala && cond(sala)) return ok(sala);
    const f = (d) => { if (d && cond(d)) { fin(); ok(d); } };
    const t = setTimeout(() => { fin(); ok(null); }, ms);
    const fin = () => { clearTimeout(t); vigias.delete(f); };
    vigias.add(f);
  });
  const cuando = (cond) => new Promise((ok) => { if (sala && cond(sala)) return ok(sala); esperando = (d) => { if (d && cond(d)) { esperando = null; ok(d); } }; });
  const link = `${location.origin}/room/${codigo}`;
  // Sala de espera hasta que entre el amigo
  if (!(sala && sala.invitado)) {
    pantalla(`<h2>Sala ${codigo}</h2><div class="carta sala-espera"><p>Comparte este código o el link con tu amigo.</p>
      <div class="codigo-sala">${codigo}</div><div class="fila" style="justify-content:center"><button class="btn sec" id="d-copiar">Copiar link</button></div>
      <p class="sub">Esperando a que entre tu rival…</p></div><div class="fila"><button class="btn sec" id="d-salir">Salir</button></div>`);
    $("#d-copiar").onclick = () => { navigator.clipboard?.writeText(link); $("#d-copiar").textContent = "¡Copiado!"; };
    $("#d-salir").onclick = () => { quitar(); inicio(); };
    await cuando((d) => !!d.invitado);
  }
  const rival = () => (sala.anfitrion.uid === yoUid ? sala.invitado : sala.anfitrion);
  const soyAnfitrion = sala.anfitrion.uid === yoUid;
  if (sala.modo === "ranked") { ESTADO.temaRanked = true; document.body.classList.add("rk-tema"); aplicarTema(); }
  let eq = null;
  for (;;) {
    // Draft propio (cada uno arma su equipo por separado)
    if (!sala.equipos?.[yoUid]) {
      // Ofertas sacadas de la semilla de la sala y avance guardado: recargar o cambiar de idioma no da otro draft
      const clave = `pfc_duelo_${codigo}_${sala.revancha || 0}`;
      let guardado = null; try { guardado = JSON.parse(localStorage.getItem(clave) || "null"); } catch (e) { /* nada */ }
      if (guardado) eq = guardado;
      else {
        const { nombre, formacion } = await armarEquipo(`Duelo contra ${rival().nombre}`);
        eq = miEntrenador(nuevoEquipo(nombre, formacion));
      }
      const usadosD = new Set(eq.casillas.filter((c) => c.jug).map((c) => c.jug.p.id).concat(eq.banca.map((b) => b.p.id)));
      const rngDe = (e) => derivar(sala.semilla, "oferta", yoUid, e.nOferta, e.banca.length, libres(e).map((i) => e.casillas[i].rol).join());
      await draftCompletoUI(eq, usadosD, rngDe, "", () => { try { localStorage.setItem(clave, JSON.stringify(eq)); } catch (e) { /* sin espacio */ } }, ["aleatorio", "ranked"].includes(sala.modo) ? 25 : 0);
      await NUBE.subirEquipoSala(codigo, JSON.stringify(eq));
      try { localStorage.removeItem(clave); } catch (e) { /* nada */ }
    }
    pantalla(`<h2>Duelo · sala ${codigo}</h2><div class="carta sala-espera"><p>Tu equipo está listo.</p><p class="sub" id="d-esp">Esperando a que ${esc(rival().nombre)} termine su draft…</p></div>
      <div class="fila"><button class="btn sec" id="d-salir2">Salir</button></div>`);
    $("#d-salir2").onclick = () => { quitar(); dejarEsp(); inicio(); };
    // Si el rival dijo que no a la revancha, se avisa en vez de esperar para siempre
    const dejarEsp = NUBE.escucharSala(codigo, (x) => {
      const el = document.getElementById("d-esp");
      if (el && x?.pide?.[`r${(x.revancha || 0) - 1}`]?.[rival().uid] === false) el.textContent = `${rival().nombre} se fue de la sala.`;
    });
    const d = await cuando((x) => x.invitado && x.equipos?.[x.anfitrion.uid] && x.equipos?.[x.invitado.uid]);
    dejarEsp();
    // Los dos usan exactamente los mismos datos y la misma semilla, así ven el mismo partido
    const A = JSON.parse(d.equipos[d.anfitrion.uid]), B = JSON.parse(d.equipos[d.invitado.uid]);
    const lado = soyAnfitrion ? "A" : "B";
    const nRev = d.revancha || 0, r = `r${nRev}`;
    await prePartido(A, B, { titulo: `Duelo · ${d.anfitrion.nombre} vs ${d.invitado.nombre}`, boton: "Estoy listo", fijo: true });
    // El partido parte cuando los dos dicen listo
    await NUBE.marcarSala(codigo, `listos.${r}.${yoUid}`, true);
    pantalla(`<h2>Duelo · sala ${codigo}</h2><div class="carta sala-espera"><p>¡Listo!</p><p class="sub">Esperando a que ${esc(rival().nombre)} diga listo…</p></div>`);
    await cuando((x) => x.listos?.[r]?.[x.anfitrion.uid] && x.listos?.[r]?.[x.invitado.uid]);
    const esRanked = d.modo === "ranked";
    // Ranked: en cada ocasión clara los dos eligen (ataque y arquero) y el partido se recalcula con esas elecciones
    const elecciones = [];
    let res = esRanked ? simular(A, B, derivar(d.semilla, "partido"), { ocasiones: true, elecciones }) : simular(A, B, derivar(d.semilla, "partido"));
    let rk = null, rkPromesa = null, completo = true;
    const eloYo = (soyAnfitrion ? d.anfitrion : d.invitado).elo ?? NUBE.ELO_INICIAL, eloRival = (soyAnfitrion ? d.invitado : d.anfitrion).elo ?? NUBE.ELO_INICIAL;
    const registrarCol = () => {
      const col = COL.cargar();
      registrarPartido(col, res, lado);
      if (res.ganador === lado && d.modo !== "cpu") COL.dar(col, "duelista", []);
      COL.guardar(col);
    };
    let ocasion = null;
    if (esRanked) {
      // Si se sale a mitad, el resultado se cuenta igual la próxima vez que entre a Ranked (con elecciones automáticas)
      guardarPendienteRanked({ codigo, r, lado, eloYo, eloRival, ts: Date.now() });
      const rivalUid = rival().uid;
      let ausente = false;
      ocasion = async (l) => {
        if (!document.body.contains($("#res"))) { completo = false; return null; }   // ya no está mirando el partido
        const n = l.oc, base = `oc.${r}.${n}`, ataco = l.lado === lado;
        const cartel = cartelOcasion(l, ataco);
        const mia = await cartel.elegir(SEG_OCASION);
        cartel.esperando();
        const v = mia || "-", sal = Math.random().toString(36).slice(2, 12);
        try {
          await NUBE.ponerSiFalta(codigo, `${base}.h.${yoUid}`, await huella(`${codigo}|${r}|${n}|${v}|${sal}`));
          const oc = (x) => x.oc?.[r]?.[n] || {};
          // Se espera la huella del rival. Si no llega, juega en automático (y la próxima vez se le espera menos).
          let x = await cuandoT((y) => oc(y).h?.[rivalUid], ausente ? 4000 : 14000);
          if (!x) await NUBE.ponerSiFalta(codigo, `${base}.h.${rivalUid}`, "-");
          ausente = !x;
          await NUBE.ponerSiFalta(codigo, `${base}.r.${yoUid}`, `${v}:${sal}`);
          x = await cuandoT((y) => oc(y).h?.[rivalUid] === "-" || oc(y).r?.[rivalUid], 10000);
          if (!x) await NUBE.ponerSiFalta(codigo, `${base}.r.${rivalUid}`, "-");
          const fin = await cuandoT((y) => [yoUid, rivalUid].every((u) => oc(y).h?.[u] === "-" || oc(y).r?.[u]), 8000) || sala;
          const [eA, eG] = await eleccionesDe(oc(fin), codigo, r, n, l.lado === "A" ? fin.anfitrion.uid : fin.invitado.uid, l.lado === "A" ? fin.invitado.uid : fin.anfitrion.uid);
          elecciones[n] = [eA, eG];
        } catch (e) { elecciones[n] = [null, null]; }
        cartel.cerrar(elecciones[n], ataco);
        return simular(A, B, derivar(d.semilla, "partido"), { ocasiones: true, elecciones });
      };
    } else registrarCol();
    // Velocidad por votación: cambia cuando los dos eligen lo mismo
    let alVoto = null;
    const rivalUid = rival().uid;
    const dejar = NUBE.escucharSala(codigo, (x) => { const v = x?.votos?.[r] || {}; alVoto?.(v[yoUid], v[rivalUid]); });
    const sync = { votar: (v) => NUBE.marcarSala(codigo, `votos.${r}.${yoUid}`, v), escuchar: (cb) => { alVoto = cb; } };
    const [g1, g2] = res.goles, mio = lado === "A" ? A : B;
    const velAntes = CONFIG.velocidad;
    // Ranked: el Elo se registra apenas termina el relato, con el resultado ya final
    const alTerminar = esRanked ? () => {
      if (!completo) return;
      const sR = res.ganador === lado ? 1 : res.ganador ? 0 : 0.5;
      rkPromesa = NUBE.registrarRanked(codigo, NUBE.deltaElo(eloYo, eloRival, sR), sR).catch(() => null)
        .then((x) => { guardarPendienteRanked(null); return x; });
      registrarCol();
    } : null;
    await verPartido(res, A, B, { titulo: esRanked ? "Ranked" : "Duelo online", lado, sync, ocasion, alTerminar,
      extraFinal: esRanked ? "" : enlaceX(`Duelo en Poké FC · ${A.nombre} ${g1} - ${g2} ${B.nombre} ⚽`, mio, "Duelo online", [`${A.nombre} ${g1} - ${g2} ${B.nombre}`]) });
    dejar(); CONFIG.velocidad = velAntes;
    if (esRanked) {
      quitar(); rk = await rkPromesa;
      const [f1, f2] = res.goles;
      return finRanked(rk, `${A.nombre} ${f1} - ${f2} ${B.nombre}`, res.ganador === lado ? "Ganaste" : res.ganador ? "Perdiste" : "Empate");
    }
    let dejarPide = null;
    const otra = await new Promise((ok) => {
      pantalla(`<div class="centrado"><h2>¿Otro partido?</h2>
        <p class="sub">${esc(A.nombre)} ${g1} - ${g2} ${esc(B.nombre)}</p>
        <div class="fila"><button class="btn acento" id="d-rev">Revancha con nuevo draft</button><button class="btn sec" id="d-fin">Salir</button></div>
        <p class="sub" id="d-msg"></p></div>${sugerenciasHTML()}`);
      $$("[data-sug]").forEach((b) => (b.onclick = () => { irDespues = b.dataset.sug; ok(false); }));
      $("#d-rev").onclick = () => ok(true); $("#d-fin").onclick = () => ok(false);
      // Qué quiere el rival: revancha o se fue
      dejarPide = NUBE.escucharSala(codigo, (x) => {
        const el = document.getElementById("d-msg"), v = x?.pide?.[r]?.[rivalUid];
        if (!el) return;
        if ((x?.revancha || 0) > nRev || v === true) { el.innerHTML = `🔥 <b>${esc(rival().nombre)}</b> quiere la revancha.`; $("#d-rev")?.classList.add("latido"); }
        else if (v === false) el.textContent = `${rival().nombre} se fue de la sala.`;
      });
    });
    dejarPide?.();
    NUBE.marcarSala(codigo, `pide.${r}.${yoUid}`, otra).catch(() => {});
    if (!otra) break;
    // El primero que pide revancha reinicia la sala; el otro solo sigue
    if ((sala.revancha || 0) === nRev) await NUBE.revanchaSala(codigo, nRev + 1);
    await cuando((x) => (x.revancha || 0) > nRev);
  }
  quitar(); inicio();
}

// Cola: busca a cualquier persona que esté esperando. Con desconocidos el draft tiene tiempo por elección.
export async function colaAleatoria({ ranked = false, elo = 1000 } = {}) {
  if (!NUBE.nubeActiva()) return pantalla(`<div class="aviso">El juego online no está disponible ahora.</div>`);
  if (ranked && !NUBE.usuario()) return ir("ranked");
  if (!NUBE.sesion()) {
    // Sin cuenta también se puede: basta un nombre (se recomienda la cuenta)
    const nombre = await new Promise((ok) => {
      pantalla(`<h2>Rival al azar</h2><div class="vs" id="d-pide-cuenta">
        <div class="carta"><h3>Con tu cuenta <small class="recomendado">Recomendado</small></h3>
          <p class="sub">Guardas tu colección, sales en el ranking y tu rival ve tu avatar.</p>
          <button class="btn acento" id="d-entrar">Iniciar sesión</button></div>
        <div class="carta"><h3>Como invitado</h3><p class="sub">Juegas sin cuenta, solo con un nombre. No se guarda nada.</p>
          <div class="fila"><input id="d-nom" maxlength="20" placeholder="Tu nombre" value="${esc(CONFIG.nombreInvitado || "")}"><button class="btn sec" id="d-inv">Jugar</button></div></div></div>`);
      $("#d-entrar").onclick = () => menuEntrar();
      const jugar = () => { const n = $("#d-nom").value.trim(); if (n) ok(n.slice(0, 20)); else $("#d-nom").focus(); };
      $("#d-inv").onclick = jugar; $("#d-nom").onkeydown = (e) => { if (e.key === "Enter") jugar(); };
    });
    CONFIG.nombreInvitado = nombre; guardarConfig();
    try { await NUBE.entrarInvitado(nombre); } catch (e) {
      return pantalla(`<div class="aviso">No se pudo entrar como invitado. Prueba iniciando sesión.</div>`);
    }
  }
  const t0 = Date.now();
  ESTADO.temaRanked = ranked;
  pantalla(`<h2>${ranked ? "Ranked" : "Rival al azar"}</h2><div class="carta sala-espera cola">${BALON_SVG.replace(`class="balon-esc"`, `class="balon-cola"`).replace(/(<\/ellipse>|<ellipse[^>]*\/>)/, "$1<g class=\"gira\">").replace("</svg>", "</g></svg>")}
    <p><b>${ranked ? "Buscando rival de tu nivel…" : "Buscando rival…"}</b> <span id="cola-t">0:00</span></p>
    <p class="sub">En cuanto aparezca alguien, empieza el draft. Cada elección tiene 25 segundos.</p>
    <div class="fila" style="justify-content:center"><button class="btn sec" id="cola-salir">Salir de la cola</button></div></div>`);
  const tic = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000), el = $("#cola-t"); if (el) el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; else clearInterval(tic); }, 1000);
  const b = NUBE.buscarRival(undefined, { ranked, elo });
  $("#cola-salir").onclick = () => { b.cancelar(); clearInterval(tic); inicio(); };
  let codigo;
  try { codigo = await b.promesa; } catch (e) {
    clearInterval(tic);
    return pantalla(`<div class="aviso">No se pudo entrar a la cola. Prueba de nuevo en un rato.</div><div class="fila"><button class="btn" id="d-volver">Volver al inicio</button></div>`), ($("#d-volver").onclick = inicio);
  }
  clearInterval(tic);
  return duelo(codigo);
}
