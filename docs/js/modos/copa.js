// Copa roguelike (/cup), Copa del día (/daycup) y su ranking (/ranking).
import { trofeoDe, TROFEOS, trofeoSVG } from "../trofeos.js?v=202612211508";
import * as GUARDADO from "../guardado.js?v=202612211508";
import { cargandoHTML } from "../balls.js?v=202612211508";
import { Azar, derivar } from "../azar.js?v=202612211508";
import { ATRIBUTOS, autoAsignar, mejorar, OBJETOS } from "../base.js?v=202612211508";
import * as COL from "../coleccion.js?v=202612211508";
import { casillaArquero, libres, nombreCorto, nuevoEquipo, ofertasArquero, ratingEn, revisarEvoluciones } from "../draft.js?v=202612211508";
import { duracionMega, simular } from "../partido.js?v=202612211508";
import * as NUBE from "../nube.js?v=202612211508";
import * as MUS from "../musica.js?v=202612211508";
import { infoClub, sortearClubes, urlEntrenador } from "../equipos.js?v=202612211508";
import { megaDe, MEGAS, precioMega } from "../megas.js?v=202612211508";
import { inicio } from "../paginas/inicio.js?v=202612211508";
import { abrirRuta, ir, pantalla } from "../rutas.js?v=202612211508";
import { sumarEst } from "../torneo.js?v=202612211508";
import { canchaHTML } from "../ui/cancha.js?v=202612211508";
import { $, $$, CONFIG, equipoClub, esc, ESTADO, fechaCopaDia, img, miEntrenador, POOL, POR_ID, RONDAS } from "../ui/comun.js?v=202612211508";
import { armarEquipo, asignarObjetos, cabezaArmar, draftCompletoUI, elegirEvoluciones, registrarPartido } from "../ui/draft.js?v=202612211508";
import { iconoObjeto, megaHTML } from "../ui/fichas.js?v=202612211508";
import { frescuraDe, semanaPokeNav } from "../ui/pokenav.js?v=202612211508";
import { abrirRutaDesdeSug, insigniasHTML, prePartido, sugerenciasHTML, verPartido } from "../ui/partido.js?v=202612211508";
import { aplicarRecompensa, opcionesRecompensa, RAREZA_OBJ, tarjetaRec } from "../ui/recompensas.js?v=202612211508";
import { nomJ } from "../ui/sesion.js?v=202612211508";
import { alineacionCorta, botonResultadoDia, botonReto, enlaceX, equipoDesdeCorta, ETAPA_COPA, soloEntrenador } from "../ui/social.js?v=202612211508";
import { estadisticasHTML } from "../ui/tablas.js?v=202612211508";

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
// ---------- Progresión de la Copa roguelike ----------
// Cada copa da Medallas de Copa. Se gastan en el Centro de entrenamiento en mejoras que duran para siempre.
// Al salir campeón se abre el nivel siguiente (rivales más entrenados y más medallas). La Copa del día no usa nada de esto.
// Las medallas guardadas son las ganadas en total. Las libres se calculan restando lo que cuestan las mejoras (así la nube junta sin perder nada).
const MEJORAS_COPA = {
  cambios: { n: "Ojo de ojeador", ico: "🔄", costos: [3, 5, 8], d: (k) => `+${k} Cambiar en el draft.` },
  // Los niveles 3 en adelante se abren con las sedes (req = sede que tiene que estar abierta). Así tu plantel sube a la par de los rivales.
  pretemporada: { n: "Pretemporada", ico: "💪", costos: [6, 10, 14, 18, 24, 30], req: [1, 1, 4, 5, 7, 9], d: (k) => `+${k} a todo el plantel al terminar el draft.` },
  mochila: { n: "Mochila", ico: "🎒", costos: [4, 8], d: (k) => (k === 1 ? "Partes la copa con un objeto común." : "Partes la copa con un objeto raro.") },
  opciones: { n: "Más recompensas", ico: "🎁", costos: [6], d: () => "Después de cada victoria eliges entre 4 recompensas, no 3." },
  eviolita: { n: "Mineral Evolutivo", obj: "mineral_evolutivo", costos: [5], d: () => "Partes cada copa con este objeto." },
  revancha: { n: "Revancha", ico: "🔁", costos: [12, 24], req: [3, 6], d: (k) => (k === 1 ? "Una vez por copa puedes repetir un partido que perdiste." : "Dos veces por copa puedes repetir un partido que perdiste.") },
};
// Copas con sede. Cada una es un nivel. Se abren en orden al salir campeón de la anterior.
const SEDES = [
  ["pacifico", "Sudamérica", "Chile"], ["plata", "Sudamérica", "Argentina y Uruguay"], ["amazonia", "Sudamérica", "Brasil"],
  ["andes", "Sudamérica", "Perú, Bolivia y Ecuador"], ["continental", "Sudamérica", "La gran final del sur"],
  ["iberica", "Europa", "España y Portugal"], ["canal", "Europa", "Inglaterra"], ["alpina", "Europa", "Alemania, Suiza y Austria"],
  ["mediterraneo", "Europa", "Italia y Grecia"], ["campeones", "Europa", "La copa más grande"],
];
const NIVEL_MAX = SEDES.length;
const sedeDe = (nivel) => SEDES[Math.max(0, Math.min(NIVEL_MAX, nivel || 1) - 1)];
const nombreSede = (nivel) => TROFEOS[sedeDe(nivel)[0]].n;
const nivelesCopa = (col) => Math.min(NIVEL_MAX, col.nivelCopa || 1);
const gastadas = (col) => Object.entries(col.mejorasCopa || {}).reduce((s, [k, nv]) => s + (MEJORAS_COPA[k]?.costos.slice(0, nv).reduce((a, b) => a + b, 0) || 0), 0);
// Las piedras compradas valen 1 y las regaladas "r" (no gastan medallas)
const gastoMegas = (col) => Object.entries(col.megas || {}).reduce((s, [id, v]) => s + (v === 1 ? precioMega(+id) : 0), 0);
export const medallasLibres = (col) => Math.max(0, (col.medallasCopa || 0) - gastadas(col) - gastoMegas(col));
// Megapiedras. Se compran una por especie. Con la piedra, ese Pokémon megaevoluciona en los partidos de las Copas.
function tiendaMegas(col) {
  return new Promise((ok) => {
    const fondo = document.createElement("div");
    fondo.className = "modal-fondo";
    const cerrar = () => { fondo.remove(); document.removeEventListener("keydown", tecla); ok(); };
    const tecla = (e) => { if (e.key === "Escape") cerrar(); };
    let ver = megaElegida(col);   // la Mega cuyas estadísticas se ven abajo
    // Detalle de una Mega. Cómo queda y, si no la tienes, el botón para comprarla.
    const detalle = (base) => {
      const p = POR_ID.get(base); if (!p) return `<p class="sub">Toca una Mega para ver cómo queda.</p>`;
      const tengo = !!(col.megas || {})[base], precio = precioMega(base), libres = medallasLibres(col);
      const accion = tengo ? (megaElegida(col) === base ? `<span class="mg-estado">⭐ Es la Mega de tu próxima copa</span>` : `<button class="btn acento" data-elegir="${base}">Elegir para la próxima copa</button>`)
        : libres >= precio ? `<button class="btn acento" data-comprar="${base}">Comprar por ${precio} 🏅</button>`
        : `<span class="mg-estado">Te faltan ${precio - libres} ${precio - libres === 1 ? "medalla" : "medallas"}</span>`;
      return `${megaHTML(p, megaDe(p), `Sale de ${p.n}`)}<div class="fila mg-accion">${accion}</div>`;
    };
    const render = () => {
      const libres = medallasLibres(col), mias = col.megas || {};
      fondo.innerHTML = `<div class="caja-confirmar caja-megas" role="dialog" aria-modal="true">
        <h3>💎 Megapiedras</h3><p class="sub">Elige la Mega de tu próxima copa. Ese Pokémon te sale primero en el draft y megaevoluciona un rato en cada tiempo del partido. Desde la segunda sede, cada copa que ganas por primera vez te regala 2 piedras.</p>
        <div class="medallas-c"><span>🏅 <b>${libres}</b> ${libres === 1 ? "medalla" : "medallas"}</span></div>
        <div class="megas-grid">${MEGAS.map(([base, , n]) => {
          const p = POR_ID.get(base); if (!p) return "";
          const mp = megaDe(p), tengo = !!mias[base], precio = precioMega(base), alcanza = !tengo && libres >= precio, elegida = tengo && megaElegida(col) === base;
          return `<button class="mega-c ${tengo ? "tengo" : ""} ${elegida ? "elegida" : ""} ${alcanza || tengo ? "" : "lejos"} ${ver === base ? "viendo" : ""}" data-mega="${base}" title="${esc(n)}">${img(mp)}<b>${esc(n.replace("Mega ", ""))}</b><span>${elegida ? "⭐ Elegida" : tengo ? "Elegir" : `${precio} 🏅`}</span></button>`;
        }).join("")}</div>
        <div class="mg-detalle" id="mg-det">${detalle(ver)}</div>
        <div class="fila"><button class="btn acento" id="mg-ok">Listo</button></div></div>`;
      const elegir = (base) => { col.megaElegida = base; ver = base; COL.guardar(col); render(); };
      // Tocar una Mega muestra sus estadísticas. Si ya la tienes, además queda elegida.
      fondo.querySelectorAll("[data-mega]").forEach((b) => {
        const base = +b.dataset.mega;
        b.onclick = () => { if ((col.megas || {})[base]) elegir(base); else { ver = base; render(); } };
        b.onmouseenter = () => { fondo.querySelector("#mg-det").innerHTML = detalle(base); enlazar(); };
      });
      fondo.querySelector(".megas-grid").onmouseleave = () => { fondo.querySelector("#mg-det").innerHTML = detalle(ver); enlazar(); };
      const enlazar = () => {
        fondo.querySelectorAll("[data-elegir]").forEach((b) => (b.onclick = () => elegir(+b.dataset.elegir)));
        fondo.querySelectorAll("[data-comprar]").forEach((b) => (b.onclick = () => {
          const base = +b.dataset.comprar;
          if (medallasLibres(col) < precioMega(base)) return;
          col.megas = { ...(col.megas || {}), [base]: 1 };
          elegir(base);
        }));
      };
      enlazar();
      fondo.querySelector("#mg-ok").onclick = cerrar;
    };
    render();
    document.addEventListener("keydown", tecla);
    document.body.appendChild(fondo);
  });
}
// La Mega elegida para la próxima copa (si no hay, la primera piedra que tengas)
const megaElegida = (col) => { const mias = Object.keys(col.megas || {}).map(Number); return mias.includes(col.megaElegida) ? col.megaElegida : mias[0] ?? null; };
// Regala 2 piedras que no tengas. Devuelve sus ids.
function regalarMegas(col, n = 2) {
  const faltan = MEGAS.map((m) => m[0]).filter((id) => !(col.megas || {})[id] && POR_ID.get(id));
  const dadas = [];
  while (dadas.length < n && faltan.length) dadas.push(faltan.splice(Math.floor(Math.random() * faltan.length), 1)[0]);
  if (dadas.length) col.megas = { ...(col.megas || {}), ...Object.fromEntries(dadas.map((id) => [id, "r"])) };
  return dadas;
}
// Marca quién megaevoluciona en el partido (c.jug.mega). El titular que mejor rinde entre los que tienen su Megapiedra.
// No se copia el equipo. El motor lo transforma solo en sus ratos (MEGA_RATOS en partido.js). Devuelve ese Pokémon o null.
export function marcarMega(eq, col) {
  const mias = col?.megas || {};
  let mejor = -1, r = -1;
  eq.casillas.forEach((c, i) => {
    if (c.jug) delete c.jug.mega;
    const p = c.jug?.p; if (!col || !p || !mias[p.base || p.id] || !megaDe(p)) return;
    const v = ratingEn(p, c, c.jug.perfil) + ((p.base || p.id) === eq.megaBase ? 1000 : 0); if (v > r) { r = v; mejor = i; }
  });
  for (const b of eq.banca) delete b.mega;
  if (mejor < 0) return null;
  eq.casillas[mejor].jug.mega = true;
  return eq.casillas[mejor].jug.p;
}
// Solo para mostrar (la previa). Una copia del equipo con la Mega ya puesta. El partido usa la marca, no esta copia.
export function conMega(eq, col) {
  const antes = marcarMega(eq, col); if (!antes) return eq;
  return { ...eq, casillas: eq.casillas.map((c) => (c.jug?.mega ? { ...c, jug: { ...c.jug, p: megaDe(antes) } } : c)) };
}
export const subirPlantel = (eq, k) => {
  const sube = (p) => ({ ...mejorar(p, k, ATRIBUTOS), entrenado: p.entrenado || 0 });
  for (const c of eq.casillas) if (c.jug) c.jug.p = sube(c.jug.p);
  for (const b of eq.banca) b.p = sube(b.p);
};

// Pantalla antes de la copa. Muestra las medallas, deja comprar mejoras y elegir el nivel. Devuelve el nivel elegido.
function centroCopa(col) {
  return new Promise((res) => {
    let nivel = nivelesCopa(col);
    const render = () => {
      const libres = medallasLibres(col), mej = col.mejorasCopa || {}, tope = nivelesCopa(col);
      const tarjetas = Object.entries(MEJORAS_COPA).map(([k, m]) => {
        const nv = mej[k] || 0, max = m.costos.length, costo = m.costos[nv];
        const lleno = nv >= max, req = m.req?.[nv] || 1, cerrada = !lleno && req > tope, alcanza = !lleno && !cerrada && libres >= costo;
        const ico = m.obj ? iconoObjeto(m.obj) : `<span class="rec-ico">${m.ico}</span>`;
        const estado = lleno ? "Completa" : cerrada ? "🔒" : `${costo} 🏅`;
        return `<button class="recompensa mejora-c ${lleno ? "llena" : alcanza ? "alcanza" : ""} ${cerrada ? "cerrada" : ""}" data-m="${k}" ${alcanza ? "" : "disabled"}>
          <span class="rz">${estado}</span>${ico}<b>${m.n}</b>${m.d(Math.max(1, lleno ? nv : nv + 1))}${cerrada ? `<small class="req-c">Se abre con la ${nombreSede(req)}</small>` : ""}
          <span class="nv-c">${Array.from({ length: max }, (_, i) => `<i class="${i < nv ? "on" : ""}"></i>`).join("")}</span></button>`;
      }).join("");
      pantalla(`<div class="centro-copa"><div class="centro-cab"><h2>Copas</h2><div class="medallas-c"><span>🏅 <b>${libres}</b> ${libres === 1 ? "medalla" : "medallas"}</span></div></div>
        <p class="sub">Elige a qué copa ir. Al ser campeón se abre la siguiente.</p>
        <div class="sedes">
          <div class="sede-elegida"><div class="sede-trofeo">${trofeoSVG(sedeDe(nivel)[0], { alto: 150 })}</div><b>${nombreSede(nivel)}</b><span>${sedeDe(nivel)[2]}</span>
            <small>${nivel === 1 ? "Rivales normales" : `Rivales con +${nivel - 1} en todo y más objetos`}. ${mej.pretemporada ? `Tu plantel +${mej.pretemporada}. ` : ""}Medallas ×${(1 + (nivel - 1) * 0.5).toString().replace(".", ",")}.</small></div>
          <div class="rutas">${["Sudamérica", "Europa"].map((cont) => `<div class="ruta"><h4>${cont === "Europa" ? "🌍" : "🌎"} ${cont}</h4><div class="paradas">${SEDES.map((sd, i) => [sd, i + 1]).filter(([sd]) => sd[1] === cont).map(([sd, v]) => {
            const abierta = v <= tope;
            return `<button class="parada ${v === nivel ? "on" : ""} ${abierta ? "" : "cerrada"} ${(col.copasSede || {})[sd[0]] ? "ganada" : ""}" data-nv="${v}" ${abierta ? "" : "disabled"} title="${abierta ? TROFEOS[sd[0]].n : "Gana la copa anterior para abrirla"}">
              ${trofeoSVG(sd[0], { alto: 46 })}<span>${abierta ? TROFEOS[sd[0]].n : "🔒"}</span></button>`;
          }).join("")}</div></div>`).join("")}</div>
        </div>
        <h3>Centro de entrenamiento</h3><p class="sub">Cada copa te da Medallas de Copa. Gástalas en mejoras que duran para siempre.</p>
        <div class="recompensas">${tarjetas}</div>
        <div class="fila"><button class="btn sec boton-mega" id="megas">${megaElegida(col) != null && POR_ID.get(megaElegida(col)) ? `${img(megaDe(POR_ID.get(megaElegida(col))))}<span>Mega de esta copa <b>${esc(megaDe(POR_ID.get(megaElegida(col))).n)}</b></span>` : "💎 Megapiedras"} <small>${Object.keys(col.megas || {}).length}/${MEGAS.length}</small></button>
          <button class="btn acento" id="ok">Ir a la ${nombreSede(nivel)}</button><button class="btn sec" id="volver">Volver</button></div></div>`);
      $$("[data-m]").forEach((b) => (b.onclick = () => {
        const k = b.dataset.m, nv = (col.mejorasCopa || {})[k] || 0, costo = MEJORAS_COPA[k].costos[nv];
        if (costo == null || medallasLibres(col) < costo || (MEJORAS_COPA[k].req?.[nv] || 1) > nivelesCopa(col)) return;
        col.mejorasCopa = { ...(col.mejorasCopa || {}), [k]: nv + 1 };
        COL.guardar(col); render();
      }));
      $$("[data-nv]").forEach((b) => (b.onclick = () => { nivel = +b.dataset.nv; render(); }));
      $("#ok").onclick = () => res(nivel);
      $("#megas").onclick = async () => { await tiendaMegas(col); render(); };
      $("#volver").onclick = inicio;
    };
    render();
  });
}

// Al terminar el draft se aplican las mejoras compradas. Devuelve el inventario inicial de objetos.
async function empezarConMejoras(eq, rng) {
  const m = eq.mejoras || {}, inv = [];
  if (m.pretemporada) subirPlantel(eq, m.pretemporada);
  if (m.mochila) inv.push(rng.choice(Object.keys(OBJETOS).filter((o) => o !== "mineral_evolutivo" && RAREZA_OBJ[o] === (m.mochila >= 2 ? "raro" : "comun"))));
  if (m.eviolita) inv.push("mineral_evolutivo");
  if (inv.length) await asignarObjetos(eq, inv, "Tus objetos de partida");
  return inv;
}

// Medallas de la copa que terminó. Una por jugarla, una por ronda ganada y 3 más por salir campeón, multiplicado por el nivel.
function medallasAlTerminar(col, eq, resultados, campeon, yaJugado) {
  const nivel = eq.nivel || 1, ganadas = resultados.filter((r) => r.gano).length;
  const m = Math.round((1 + ganadas + (campeon ? 3 : 0)) * (1 + (nivel - 1) * 0.5));
  let abre = false, regalo = [];
  if (!yaJugado) {
    col.medallasCopa = (col.medallasCopa || 0) + m;
    if (campeon) col.copasSede = { ...(col.copasSede || {}), [sedeDe(nivel)[0]]: ((col.copasSede || {})[sedeDe(nivel)[0]] || 0) + 1 };
    if (campeon && nivel >= 2 && !(col.megasSede || {})[sedeDe(nivel)[0]]) {
      regalo = regalarMegas(col);
      col.megasSede = { ...(col.megasSede || {}), [sedeDe(nivel)[0]]: 1 };
    }
    if (campeon && nivel >= nivelesCopa(col) && nivel < NIVEL_MAX) { col.nivelCopa = nivel + 1; abre = true; }
  } else abre = campeon && nivelesCopa(col) === nivel + 1;
  if (!m && !abre && !regalo.length) return "";
  return `<div class="aviso medallas-fin">🏅 ${m ? `Ganaste ${m} ${m === 1 ? "Medalla" : "Medallas"} de Copa.` : ""}${abre ? ` ¡Se abrió la ${nombreSede(nivel + 1)}!` : ""} Gástalas en el Centro de entrenamiento antes de la próxima copa.</div>`
    + (regalo.length ? `<div class="aviso mega-aviso regalo-megas">💎 Te regalaron ${regalo.length === 1 ? "una Megapiedra" : `${regalo.length} Megapiedras`}. ${regalo.map((id) => { const mp = megaDe(POR_ID.get(id)); return `${img(mp, 'style="width:44px;height:44px;vertical-align:middle"')} <b>${esc(mp.n)}</b>`; }).join(" · ")}</div>` : "");
}

export async function copa(delDia = false, rean = null) {
  const fecha = rean ? rean.fecha : fechaCopaDia();
  const semilla = rean ? rean.semilla : delDia ? `copa-del-dia-${fecha}` : `copa-${Math.random().toString(36).slice(2, 10)}`;
  const modo = delDia ? "dia" : "copa";
  const col = COL.cargar();
  let eq, inventario, usados, rivales, huboPenales = false, rondaFinal = 0, difTotal = 0, resultadosLlave = [], n0 = 1, etapa = "previa", est = {};
  let cierreDia = null, alMenu = false;   // registro de la Copa del día (puntaje, oficial y el aviso del ranking)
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
        <div class="carta"><h3 style="margin-top:0">🏆 Top de hoy</h3><div id="top-hoy">${cargandoHTML()}</div></div></div>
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
      const nivel = delDia ? 1 : await centroCopa(col);
      const { nombre, formacion } = await armarEquipo(delDia ? `Copa del día · ${fecha}` : nombreSede(nivel));
      if (delDia) { col.copasDia = col.copasDia || {}; col.copasDia[fecha] = { puntaje: 0, equipo: nombre, enCurso: true }; COL.guardar(col); }
      eq = miEntrenador(nuevoEquipo(nombre, formacion));
      eq.canteranos = true;
      if (!delDia) {
        eq.nivel = nivel; eq.mejoras = { ...(col.mejorasCopa || {}) }; eq.trofeo = sedeDe(nivel)[0];
        eq.rerolls += eq.mejoras.cambios || 0;
        // Con Megapiedras, uno de esos Pokémon sale siempre en el draft
        const mg = megaElegida(col);
        if (mg != null && POR_ID.get(mg)) eq.megaOferta = eq.megaBase = mg;
      }
      usados = new Set();
    }
    const rngDe = delDia ? (e) => derivar(semilla, "oferta", e.nOferta, e.banca.length, libres(e).map((i) => e.casillas[i].rol).join()) : () => rng;
    await draftCompletoUI(eq, usados, rngDe, "", () => GUARDADO.guardar(modo, { fecha, semilla, delDia, eq, usados: [...usados], n: 1, etapa: "draft" }), 0, () => {
      // La Mega elegida sale primero, antes del arquero. Si es arquero, sale entre los candidatos al arco.
      if (!eq.megaOferta || eq.pend || eq.pendArq) return;
      const p = POR_ID.get(eq.megaOferta); delete eq.megaOferta;
      if (!p || usados.has(p.id)) return;
      const iArq = casillaArquero(eq);
      if (p.r?.[0] === "POR" && iArq >= 0 && !eq.casillas[iArq].jug)
        eq.pendArq = [p, ...ofertasArquero(POOL, eq, usados, rngDe).filter((x) => x.id !== p.id)].slice(0, 3), eq.arqSinContar = true;
      else { eq.pend = p; eq.megaPrimero = true; }
    });
    inventario = delDia ? [] : await empezarConMejoras(eq, rng);
    rivales = sortearClubes(delDia ? derivar(semilla, "nombres") : rng, RONDAS.length);
  }
  // Punto de guardado: todo lo necesario para seguir desde aquí
  if (!eq.trofeo) eq.trofeo = trofeoDe(semilla);   // cada copa sortea su trofeo
  const punto = (n, et, d = {}) => GUARDADO.guardar(modo, { fecha, semilla, delDia, eq, inventario, usados: [...usados], rivales,
    huboPenales, rondaFinal, difTotal, resultadosLlave, est, n, etapa: et, ...d });
  if (!rean || enDraft) {
    punto(1, "previa");
    await new Promise((ok) => {
      pantalla(`<div class="centrado ll-pant"><h2>${delDia ? "Copa del día" : nombreSede(eq.nivel)} · la llave</h2><p class="sub">Cinco partidos hasta el trofeo. Si pierdes una vez, quedas fuera.</p>
        ${llaveHTML(eq, rivales, resultadosLlave, 1, true)}
        <div class="fila" style="margin-top:14px"><button class="btn acento" id="ok">Al primer partido</button></div></div>`);
      $("#ok").onclick = ok;
    });
  }
  for (let n = n0; n <= RONDAS.length; n++) {
    // Si se recargó con el partido ya jugado, se repite igual (misma semilla) y no se vuelve a contar
    const yaJugado = rean && n === n0 && etapa === "partido";
    const [ronda, calidad, nObj] = RONDAS[n - 1];
    const insp = (n - 1) / (RONDAS.length - 1);   // inspiración. Más alta mientras más cerca de la final.
    const nuevas = yaJugado ? [] : COL.registrarEquipo(col, eq);
    const rr = derivar(semilla, "rival", n);
    const rival = equipoClub(rivales[n - 1], rr, delDia ? new Set() : new Set(usados), calidad);
    const nivel = delDia ? 1 : eq.nivel || 1;
    if (nivel > 1) subirPlantel(rival, nivel - 1);   // en niveles altos los rivales vienen más entrenados
    autoAsignar(rival, rr.sample(Object.keys(OBJETOS), Math.min(Object.keys(OBJETOS).length, nObj + nivel - 1)));
    // Aviso de la Mega con lo que sube y cuándo megaevoluciona (en la cancha de la previa ya sale megaevolucionado)
    const megaAviso = () => {
      const antes = marcarMega(eq, delDia ? null : col); if (!antes) return "";
      const m = megaDe(antes), sube = ATRIBUTOS.map((k) => [k, m.a[k] - antes.a[k]]).filter(([, d]) => d > 0).sort((x, y) => y[1] - x[1]).slice(0, 4);
      return `<div class="aviso mega-aviso">💎 ${esc(nombreCorto(antes))} megaevoluciona al 10' y al 55' por ${duracionMega(insp)} minutos cada vez.${insp >= 0.75 ? " Partido grande, dura más pero se cansa más." : ""} <b>${esc(m.n)}</b> ${sube.map(([k, d]) => `${k} +${d}`).join(" · ")}</div>`;
    };
    // PokéNav. Entre ronda y ronda hay una semana con viernes y sábado libres (no en la Copa del día)
    if (!delDia && n > 1 && !yaJugado) await semanaPokeNav(eq, { clave: `copa-${n}`, titulo: `${nombreSede(eq.nivel)} · semana de ${ronda.toLowerCase()}`,
      partido: `${ronda} vs ${rivales[n - 1].n}`, num: n - 1, rival, inventario, guardar: () => punto(n, "previa"),
      semillaBusca: (i, x = "partido") => derivar(semilla, "busca", n, i, x),
      rivalBusca: (i) => {
        const r = derivar(semilla, "busca", n, i, "rival"), e = equipoClub(sortearClubes(r, 1)[0], r, new Set(), calidad);
        if (nivel > 1) subirPlantel(e, nivel - 1);
        return e;
      } });
    if (!yaJugado) await prePartido(eq, rival, { titulo: `${ronda} · Copa${delDia ? " del día" : ""}`, extra: () => megaAviso() + insigniasHTML(nuevas),
      vista: delDia ? null : (E) => conMega(E, col),
      onObjetos: inventario.length ? () => asignarObjetos(eq, inventario) : null, cambios: true });
    const previo = { eq: GUARDADO.clonar(eq), huboPenales, rondaFinal, difTotal, resultadosLlave: GUARDADO.clonar(resultadosLlave), est: GUARDADO.clonar(est) };
    marcarMega(eq, delDia ? null : col);   // por si cambió la alineación en la previa
    // Con Revancha el partido repetido usa otra semilla (sin Revancha la semilla queda igual que siempre)
    const veces = (eq.revanchas || []).filter((x) => x === n).length;
    const res = simular(eq, rival, derivar(semilla, "partido", n, ...(veces ? ["revancha", veces] : [])), { eliminatoria: true, inspiracion: insp, ...(delDia ? {} : { frescura: [frescuraDe(eq), 1] }) });
    if (res.penales) huboPenales = true;
    rondaFinal = n + (res.ganador === "A" && n === RONDAS.length ? 1 : 0);
    difTotal += res.goles[0] - res.goles[1];
    sumarEst(est, res, eq, rival);   // cuentan los dos equipos, así la tabla es de toda la copa
    // Si la copa termina aquí (perdiste o era la final) ya no se ofrecen evoluciones
    const evos = res.ganador !== "A" || n === RONDAS.length ? [] : revisarEvoluciones(POR_ID, eq, res, derivar(semilla, "evo", n), true);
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
        COL.registrarCampeon(col, eq, delDia ? "Copa del día" : nombreSede(eq.nivel));
        if (!huboPenales) COL.dar(col, "copa_perfecta", nv);
        if (resultadosLlave.every((x) => x.gc === 0)) COL.dar(col, "muralla", nv);
        if (delDia) COL.dar(col, "sol_del_dia", nv);
      }
      extra += `<div class="aviso campeon">${trofeoSVG(eq.trofeo, { alto: 96 })}<div><small>${TROFEOS[eq.trofeo || "esfera"].n}</small>¡${esc(eq.nombre)} es campeón de la ${delDia ? "Copa" : nombreSede(eq.nivel)}!</div></div>` + insigniasHTML(nv)
        + enlaceX(`🏆 ¡${eq.nombre} es campeón de la ${delDia ? "Copa del día" : nombreSede(eq.nivel)} en Poké FC! ⚽`, eq,
          `🏆 Campeón de la ${delDia ? "Copa del día" : nombreSede(eq.nivel)}`, resumenCopa(resultadosLlave)) + estadisticasHTML(est);
    }
    // Revancha (Centro de entrenamiento). Si perdiste y te queda, puedes repetir el partido. Las medallas se cuentan al aceptar la derrota.
    const revQuedan = !delDia && !gane ? (eq.mejoras?.revancha || 0) - (eq.revanchas || []).length : 0;
    const eliminado = (conStats = true) => `<div class="aviso">Eliminados en ${ronda.toLowerCase()}. Se acabó la copa.</div>`
      + enlaceX(`${eq.nombre} llegó hasta ${ronda.toLowerCase()} en la ${delDia ? "Copa del día" : nombreSede(eq.nivel)} de Poké FC ⚽`, eq,
        `Llegó hasta ${ronda.toLowerCase()}`, resumenCopa(resultadosLlave)) + (conStats && n > 1 ? estadisticasHTML(est) : "");
    if (revQuedan > 0) extra += `<div class="aviso revancha-aviso">🔁 ${revQuedan === 1 ? "Te queda una Revancha" : `Te quedan ${revQuedan} Revanchas`}. Puedes jugar este partido otra vez con el equipo que tenías antes.</div>`;
    else if (!gane) extra += eliminado();
    if (!delDia && revQuedan <= 0 && (!gane || n === RONDAS.length)) extra += medallasAlTerminar(col, eq, resultadosLlave, gane, yaJugado);
    COL.guardar(col);
    punto(n, "partido", previo);
    // La Copa del día queda registrada apenas se sabe el resultado, antes de ver el partido.
    // Así no se pierde si alguien sale o recarga a mitad de la animación de la final.
    if (delDia && (!gane || n === RONDAS.length)) cierreDia = registrarCopaDia(col, fecha, eq, rondaFinal, difTotal, resultadosLlave);
    // Al terminar una copa (no la del día) se puede jugar otra al tiro o volver al menú
    const ultimo = !gane || n === RONDAS.length;
    const salida = await verPartido(res, eq, rival, { titulo: ronda, extraFinal: extra,
      ...(revQuedan > 0 ? { textoSeguir: "🔁 Usar la Revancha", botonMenu: "Aceptar la derrota" }
        : !delDia && ultimo ? { textoSeguir: "🏆 Jugar otra copa", botonMenu: "Volver al menú" } : {}) });
    if (revQuedan > 0) {
      if (salida !== "menu") {
        // Vuelve todo a como estaba antes del partido y se juega de nuevo
        ({ eq, huboPenales, rondaFinal, difTotal, resultadosLlave, est } = previo);
        eq.revanchas = [...(eq.revanchas || []), n];
        punto(n, "previa");
        n--; continue;
      }
      const aviso = medallasAlTerminar(col, eq, resultadosLlave, false, false);
      COL.guardar(col);
      alMenu = await new Promise((ok) => {
        pantalla(`<div class="centrado fin-revancha"><h2>${esc(eq.nombre)}</h2>${eliminado(false)}${aviso}
          <div class="fila" style="margin-top:14px"><button class="btn sec" id="menu-fin">Volver al menú</button><button class="btn acento" id="otra">🏆 Jugar otra copa</button></div></div>`);
        $("#menu-fin").onclick = () => ok(true); $("#otra").onclick = () => ok(false);
      });
      break;
    }
    await elegirEvoluciones(evos, eq);
    if (ultimo) { alMenu = salida === "menu"; break; }
    const r2 = derivar(semilla, "recompensa", n);
    const ops = opcionesRecompensa(r2, inventario, !delDia && eq.mejoras?.opciones ? 4 : 3);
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
  if (alMenu) inicio();
  else abrirRuta("cup", true);   // vuelve a Copas (sedes y Centro de entrenamiento) para la siguiente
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
  pantalla(`<h2>Ranking de la Copa del día · ${fecha}</h2>${extra}<div class="carta" id="rk">${cargandoHTML()}</div>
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
