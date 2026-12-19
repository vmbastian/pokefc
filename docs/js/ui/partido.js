// El partido. Previa, animación, relato, paneles con notas y pantalla final. Todos los modos lo usan.
import { cargando } from "../balls.js?v=202612192125";
import { esEevee, TIPOS_ES } from "../base.js?v=202612192125";
import * as COL from "../coleccion.js?v=202612192125";
import { conCapitan, nombreCorto, ratingEn, valoracion } from "../draft.js?v=202612192125";
import { filtrar } from "../partido.js?v=202612192125";
import * as MUS from "../musica.js?v=202612192125";
import { procedencia } from "../equipos.js?v=202612192125";
import { emocionNota, retrato } from "../retratos.js?v=202612192125";
import { inicio } from "../paginas/inicio.js?v=202612192125";
import { cambioNov, nombreVersion, versionesNov } from "../paginas/novedades.js?v=202612192125";
import { pokemonDelDia } from "../paginas/pokemon.js?v=202612192125";
import { ir, pantalla } from "../rutas.js?v=202612192125";
import { bancaHTML, canchaHTML, editarEquipo } from "./cancha.js?v=202612192125";
import { $, $$, app, coloresPartido, CONFIG, dormir, esc, ESTADO, fechaCopaDia, guardarConfig, img, POR_ID, urlSprite } from "./comun.js?v=202612192125";
import { botonAyuda, regFicha } from "./fichas.js?v=202612192125";
import { guia } from "./guia.js?v=202612192125";
import { mostrarBuzon } from "./ideas.js?v=202612192125";
import { nomJ } from "./sesion.js?v=202612192125";
import { soloEntrenador } from "./social.js?v=202612192125";

// ---------- Previa y partido ----------
// Capitán por defecto: el que mejor rinde en su puesto (sin contar al arquero)
function capitanPorDefecto(eq) {
  if (eq.capitan != null && eq.casillas[eq.capitan]?.jug) return;
  let mejor = -1, r = -1;
  eq.casillas.forEach((c, i) => { if (c.jug && c.rol !== "POR") { const v = ratingEn(c.jug.p, c, c.jug.perfil); if (v > r) { r = v; mejor = i; } } });
  eq.capitan = mejor;
}
// Sinergia Eevee. Cuenta las eeveeluciones titulares (Vaporeon, Jolteon, Sylveon...). Con una sola se nombra, así se entiende de dónde sale.
const sinergiaEevee = (eq) => {
  const ev = eq.casillas.filter((c) => c.jug && esEevee(c.jug.p)).map((c) => nombreCorto(c.jug.p)), n = ev.length;
  if (!n) return "";
  const txt = n === 1 ? `✨ Sinergia Eevee · ${ev[0]} +2` : `✨ Sinergia Eevee ×${n} · +${Math.min(8, 2 * n)} a cada una`;
  return `<span class="chip eevee" title="${esc(ev.join(", "))}">${esc(txt)}</span>`;
};

// vista: cómo sale tu equipo a la cancha (en las Copas, con su Mega). Solo cambia lo que se muestra.
// extra puede ser una función, así se recalcula después de hacer cambios.
export function prePartido(A, B, { titulo = "Previa del partido", boton = "Jugar el partido", extra = "", onObjetos = null, fijo = false, cambios = false, vista = null } = {}) {
  capitanPorDefecto(A); capitanPorDefecto(B);
  MUS.tocar([MUS.pistaPueblo(B.ciudad || A.ciudad), "previa"]);
  return new Promise((res) => {
    // Tu equipo es el que no es un club de la CPU. Puede jugar de local (A) o de visita (B, en la Liga Bebé).
    const yo = fijo ? null : !A.ciudad ? A : !B.ciudad ? B : null;
    const otraVez = () => res(prePartido(A, B, { titulo, boton, extra, onObjetos, fijo, cambios, vista }));
    const lado = (E0, esA) => {
      const mio = E0 === yo, E = mio && vista ? vista(E0) : E0, v = valoracion(E);
      const cap = E.casillas[E.capitan]?.jug;
      const botones = mio ? `<div class="fila pre-botones"><button class="btn sec" id="cap">${cap ? img(cap.p) : ""}<span>Capitán <b>${cap ? esc(nombreCorto(cap.p)) : "—"}</b> <small>+3 a todo</small></span></button>
        ${cambios && E.banca.length ? `<button class="btn sec" id="hacer-c">🔁 Cambios</button>` : ""}</div>` : "";
      const sub = E.ciudad ? procedencia(E) : fijo ? (esA ? "Local" : "Visita") : mio ? (esA ? "Tu club" : "Tu club · de visita") : "Rival";
      const nombre = mio ? `<span id="nom-eq">${esc(E.nombre)}</span><button class="lapiz" id="ren-eq" title="Cambiar el nombre del equipo" aria-label="Cambiar el nombre del equipo">✏️</button>` : esc(E.nombre);
      return `<div><h3 class="marca-a"${esA ? "" : ` style="border-color:var(--b)"`}>${nombre} · ${E.formacion} · rating ${v.TOTAL}${(yo ? mio : esA) ? ` ${botonAyuda()}` : ""}</h3>
        <p class="sub pre-sub">${sub}${E.lider ? ` · <span class="chip leg">Club de gimnasio · DT ${esc(E.lider.n)}, tipo ${TIPOS_ES[E.lider.t]}</span>` : ""} ${sinergiaEevee(E)}</p>
        ${canchaHTML(E, esA ? {} : { colorBase: "var(--b)" })}${bancaHTML(E)}${botones}</div>`;
    };
    pantalla(`<h2>${titulo}</h2>${typeof extra === "function" ? extra() : extra}
      <div class="vs">${lado(A, true)}${lado(B, false)}</div>
      <div class="fila" style="margin-top:16px">${onObjetos ? `<button class="btn sec" id="obj">Ordenar objetos</button>` : ""}<button class="btn acento" id="ok">${boton}</button></div>`);
    coloresPartido(A, B);
    // Si la línea de un equipo baja a dos filas (gimnasio + sinergia), la otra queda igual de alta y las canchas siguen alineadas
    const subs = $$(".vs .pre-sub"), alto = Math.max(...subs.map((x) => x.offsetHeight));
    subs.forEach((x) => (x.style.minHeight = `${alto}px`));
    $("#ok").onclick = () => res();
    if (yo) $("#ren-eq").onclick = () => {
      const h = $("#nom-eq");
      h.innerHTML = `<input id="in-eq" maxlength="30" value="${esc(yo.nombre)}" aria-label="Nombre del equipo">`;
      $("#ren-eq").style.display = "none";
      const inp = $("#in-eq"); inp.focus(); inp.select();
      let hecho = false;
      const fin = () => { if (hecho) return; hecho = true; const v = inp.value.trim().slice(0, 30); if (v) yo.nombre = v; otraVez(); };
      inp.onkeydown = (e) => { if (e.key === "Enter") fin(); if (e.key === "Escape") { inp.value = yo.nombre; fin(); } };
      inp.onblur = fin;
    };
    const color = yo === B ? "var(--b)" : "var(--a)";
    if (yo) $("#cap").onclick = async () => { await editarEquipo(yo, "capitan", color); otraVez(); };
    if ($("#hacer-c")) $("#hacer-c").onclick = async () => { await editarEquipo(yo, "cambios", color); otraVez(); };
    if (onObjetos) $("#obj").onclick = async () => { await onObjetos(); otraVez(); };
    if (yo && ESTADO.guia) {
      if (!ESTADO.guia.vistos.has("capitan")) guia("#cap", "Elige a tu capitán. Juega con +3 en todo.", { clave: "capitan", boton: "Siguiente", alBoton: () => guia("#ok", "Todo listo. ¡A jugar!", { clave: "jugar" }) });
      else guia("#ok", "Todo listo. ¡A jugar!", { clave: "jugar" });
    }
  });
}

const minutoNum = (m) => (m ? m.split("+").reduce((s, x) => s + +x, 0) : null);

// Posición en la mini cancha. A ataca hacia la derecha y B hacia la izquierda.
const posMini = (lado, c) => (lado === "A" ? [4 + c.y * 0.72, 9 + c.x * 0.82] : [96 - c.y * 0.72, 91 - c.x * 0.82]);

// Líneas de la mini cancha (viewBox 240×100, igual que su proporción): áreas, medialunas, córners y arcos con malla
const LINEAS_MINI = (() => {
  const d = [];
  d.push(`<rect x="6" y="5" width="228" height="90"/><path d="M120 5V95"/><circle cx="120" cy="50" r="13"/>`);
  for (const [s, x0] of [[1, 6], [-1, 234]]) {
    const X = (dx) => x0 + s * dx;
    d.push(`<path d="M${X(0)} 25H${X(27)}V75H${X(0)}"/><path d="M${X(0)} 38H${X(9)}V62H${X(0)}"/>`);
    d.push(`<path d="M${X(27)} 40.6A13 13 0 0 ${s > 0 ? 1 : 0} ${X(27)} 59.4"/>`);
    d.push(`<path d="M${X(0)} 7.5A2.5 2.5 0 0 ${s > 0 ? 0 : 1} ${X(2.5)} 5M${X(0)} 92.5A2.5 2.5 0 0 ${s > 0 ? 1 : 0} ${X(2.5)} 95"/>`);
  }
  const punto = (x, y) => `<circle cx="${x}" cy="${y}" r="0.9" fill="#fff" stroke="none"/>`;
  const arco = (x) => `<rect x="${x}" y="43" width="4.5" height="14" fill="url(#malla)" stroke="#fff" stroke-width=".7"/>`;
  return `<svg class="lineas-mini" viewBox="0 0 240 100" aria-hidden="true">
    <defs><pattern id="malla" width="1.4" height="1.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H1.4M0 0V1.4" stroke="#fff" stroke-width=".25" opacity=".85"/></pattern></defs>
    <g fill="none" stroke="rgba(255,255,255,.85)" stroke-width=".6">${d.join("")}</g>
    ${punto(120, 50)}${punto(24, 50)}${punto(216, 50)}${arco(1.5)}${arco(234)}</svg>`;
})();

function miniCancha(A, B) {
  const jug = (eq, lado) => eq.casillas.map((c, i) => {
    const [x, y] = posMini(lado, c);
    const ln = c.rol === "POR" ? "POR" : c.linea || (c.y < 33 ? "DEF" : c.y < 66 ? "MED" : "ATA");
    return `<div class="mj ${lado}${c.rol === "POR" ? " por" : ""}" data-l="${lado}" data-i="${i}" data-ln="${ln}" data-u="${c.y}" data-rl="${c.rol}" style="left:${x}%;top:${y}%" data-x="${x}" data-y="${y}">
      ${img(c.jug.p)}${eq.capitan === i ? `<span class="cap">C</span>` : ""}<div class="sb" style="background:var(--${lado.toLowerCase()})"></div></div>`;
  }).join("");
  // Pasto con distintos cortes (rayas verticales, horizontales o a cuadros) y la cancha pintada completa
  const pasto = ["pasto-v", "pasto-h", "pasto-c"][Math.floor(Math.random() * 3)];
  return `<div class="mini ${pasto}" id="mini">${LINEAS_MINI}
    ${jug(A, "A")}${jug(B, "B")}<div class="bal" id="bal" style="left:50%;top:50%"></div></div>`;
}

// Mueve la mini cancha según la línea del relato que se está leyendo.
// lineas son las que se van a mostrar. Lo que el relato no cuenta (jugadas sin peligro, cambios con "Solo goles")
// igual se anima cuando el reloj pasa por ese minuto, para que la pelota no quede pegada a un jugador.
function animador(res, A, B, lineas = res.lineas) {
  const mini = $("#mini"), bal = $("#bal");
  // Un mapa por equipo, así dos Pokémon iguales en equipos distintos no se confunden
  const mapa = { A: new Map(), B: new Map() };
  for (const [eq, lado] of [[A, "A"], [B, "B"]]) {
    eq.casillas.forEach((c, i) => mapa[lado].set(c.jug.p, mini.querySelector(`.mj[data-l="${lado}"][data-i="${i}"]`)));
  }
  const todos = () => [...mapa.A.values(), ...mapa.B.values()];
  let evActual = null;
  const vel = () => Math.max(1, CONFIG.velocidad || 1);
  let tiene = null;   // { el, lado } quien lleva la pelota
  // Cada línea (defensa, medio y ataque) tiene su propio movimiento, como en un manager 2D.
  // Los dos equipos se juntan alrededor de la pelota. El que ataca se abre y sube, el que defiende se cierra
  // y queda entre la pelota y su arco. El más cercano presiona. El arquero casi no se mueve. Los que están en la jugada (.on) no.
  // Movimiento continuo. Cada jugador tiene un destino (_tx, _ty) y un bucle por cuadro lo acerca de a poco,
  // con velocidad propia de su línea y un tope de rapidez, así nadie salta de un lado a otro.
  let bx = 50, by = 50;
  todos().forEach((el) => { el._x = el._tx = +el.dataset.x; el._y = el._ty = +el.dataset.y; });
  const cur = (el) => [el._x ?? +el.dataset.x, el._y ?? +el.dataset.y];
  const dest = (el) => [el._tx ?? +el.dataset.x, el._ty ?? +el.dataset.y];
  const meta = (el, x, y) => { el._tx = Math.max(3, Math.min(97, x)); el._ty = Math.max(7, Math.min(93, y)); };
  const aMini = (L, u) => (L === "A" ? 4 + u * .92 : 96 - u * .92);
  // w = cuánto sigue la línea a la pelota a lo largo, wy = a lo ancho, tope = hasta dónde sube atacando y defendiendo
  const LINEAS = {
    DEF: { w: .8, wy: .55, ata: 58, def: 42 },
    MED: { w: .92, wy: .7, ata: 84, def: 64 },
    ATA: { w: .75, wy: .5, ata: 93, def: 74 },
  };
  const bloque = () => {
    const conPelota = tiene?.lado || null;
    for (const L of ["A", "B"]) {
      const ataca = conPelota === L, defiende = conPelota && !ataca;
      const bu = L === "A" ? (bx - 4) / .92 : (96 - bx) / .92;   // la pelota medida desde el arco propio (0 a 100)
      const s = ataca ? .6 : .48, sy = ataca ? .85 : .62;
      // Los dos que presionan: el más cercano va a la pelota y el segundo cierra
      const libres = [...mapa[L].values()].filter((el) => !el.classList.contains("por") && !el.classList.contains("on"));
      const presion = defiende ? libres.map((el) => [el, Math.hypot(cur(el)[0] - bx, cur(el)[1] - by)]).sort((a, b) => a[1] - b[1]).slice(0, 2).map((x) => x[0]) : [];
      mapa[L].forEach((el, id) => {
        if (el.classList.contains("on") || tiene?.el === el) return;   // el que lleva la pelota la maneja él
        const ln = el.dataset.ln, u0 = +el.dataset.u, y0 = +el.dataset.y;
        let u, y;
        if (ln === "POR") {
          u = Math.max(2, Math.min(9, 4 + (bu - 50) * .06));
          y = 50 + (by - 50) * .25;
        } else {
          const P = LINEAS[ln] || LINEAS.MED;
          const meta = bu + (u0 - 50) * s + (ataca ? 4 : -6);
          u = u0 + (meta - u0) * P.w;
          if (ln === "DEF" && !ataca) u = Math.min(u, Math.max(4, bu - 3));   // la defensa queda entre la pelota y su arco
          if (ataca && el.dataset.rl === "LAT" && bu > 55) u += 6;          // los laterales pasan al ataque
          // Los de arriba no bajan hasta el área propia. El 9 se queda cerca de la mitad esperando el contragolpe.
          u = Math.max(ln === "ATA" ? (el.dataset.rl === "DC" ? 44 : 30) : 4, Math.min(ataca ? P.ata : P.def, u));
          const metaY = by + (y0 - 50) * sy;
          y = y0 + (metaY - y0) * P.wy;
        }
        let x = aMini(L, u);
        const i = presion.indexOf(el);
        if (i >= 0) { const k = i === 0 ? .65 : .3; x += (bx - x) * k; y += (by - y) * k; }
        meta(el, x, y);
      });
    }
    separar();
  };
  // Los sprites son grandes. Si dos destinos quedan muy encima se empujan un poco, así no se tapan.
  const separar = () => {
    const ls = todos().filter((el) => !el.classList.contains("on") && tiene?.el !== el);
    for (let vuelta = 0; vuelta < 2; vuelta++) for (let a = 0; a < ls.length; a++) for (let b = a + 1; b < ls.length; b++) {
      const p = ls[a], q = ls[b];
      const dx = (q._tx - p._tx) / 5.5, dy = (q._ty - p._ty) / 12, d = Math.hypot(dx, dy);
      if (d >= 1) continue;
      const f = (1 - d) / 2, ux = d ? dx / d : 1, uy = d ? dy / d : 0;
      meta(p, p._tx - ux * f * 5.5, p._ty - uy * f * 12); meta(q, q._tx + ux * f * 5.5, q._ty + uy * f * 12);
    }
  };
  // Bucle por cuadro. Cada línea con su ritmo: la defensa reacciona más lenta, los de arriba pican rápido.
  const RITMO = { POR: [1.6, 9], DEF: [2, 13], MED: [2.6, 15], ATA: [3.2, 17] };   // [suavidad, tope en % por segundo]
  let bdx = 50, bdy = 50, antes = performance.now();
  const cuadro = (ahora) => {
    if (!mini.isConnected) return;
    const dt = Math.min(.1, (ahora - antes) / 1000) * vel(); antes = ahora;
    const t = ahora / 1000 * vel();
    for (const el of todos()) {
      const on = el.classList.contains("on");
      const [r, tope] = on ? [5, 30] : RITMO[el.dataset.ln] || RITMO.MED;
      // Un poco de vida propia, suave y distinta para cada uno
      const fase = +el.dataset.i * 1.9 + (el.dataset.l === "A" ? 0 : 4.1);
      const nx = on ? 0 : Math.sin(t * .7 + fase) * .9, ny = on ? 0 : Math.cos(t * .55 + fase * 1.3) * 1.4;
      let dx = (el._tx + nx - el._x) * (1 - Math.exp(-r * dt)), dy = (el._ty + ny - el._y) * (1 - Math.exp(-r * dt));
      const v = Math.hypot(dx, dy * .42), max = tope * dt;
      if (v > max) { dx *= max / v; dy *= max / v; }
      el._x += dx; el._y += dy;
      el.style.left = `${el._x}%`; el.style.top = `${el._y}%`;
      el.classList.toggle("trota", !on && v / Math.max(dt, .001) > 6);
    }
    // La pelota va a los pies del que la lleva, o hacia donde la mandaron
    const [tx, ty] = tiene?.el ? [tiene.el._x + (tiene.lado === "A" ? 1.2 : -1.2), tiene.el._y + 3] : [bx, by];
    const kb = 1 - Math.exp(-(tiene ? 14 : 6) * dt);
    bdx += (tx - bdx) * kb; bdy += (ty - bdy) * kb;
    bal.style.left = `${bdx}%`; bal.style.top = `${bdy}%`;
    requestAnimationFrame(cuadro);
  };
  requestAnimationFrame(cuadro);
  const pelota = (x, y) => { bx = x; by = y; bloque(); };
  const reset = () => { todos().forEach((el) => el.classList.remove("on", "corre")); bloque(); };
  const avanzar = (el, dx) => { if (!el) return; el.classList.add("on"); meta(el, dest(el)[0] + dx, dest(el)[1]); };
  // Lleva al jugador a una zona de la cancha. Un defensa que va a rematar primero sube hasta el borde del área.
  const ir = (el, xMin, dir, y = null) => {
    if (!el) return;
    el.classList.add("on", "corre");
    const x = dest(el)[0], mx = dir > 0 ? Math.max(x + 6, xMin) : Math.min(x - 6, 100 - xMin);
    meta(el, mx, y ?? dest(el)[1]);
  };
  // Remate. Nadie chuta de lejos. El que remata conduce la pelota hasta el último cuarto de la cancha rival y recién ahí patea.
  // Si el gol o la atajada llegan antes, cambian hacia dónde va el tiro y lo que pasa después.
  let tiro = null, pateado = null;
  const enZona = (el, lado) => (lado === "A" ? el._x >= aMini("A", 75) : el._x <= aMini("B", 75));
  const patear = (el, lado, y, destino, luego) => {
    const ev = evActual, t0 = performance.now();
    el.classList.add("on", "corre");
    meta(el, lado === "A" ? Math.max(dest(el)[0], aMini("A", 80)) : Math.min(dest(el)[0], aMini("B", 80)), y);
    tiene = { el, lado };
    tiro = { el, destino, luego };
    const mirar = () => {
      if (tiro?.el !== el || evActual !== ev || !mini.isConnected) { if (tiro?.el === el) tiro = null; return; }
      if (!enZona(el, lado) && (performance.now() - t0) * vel() < 2600) return requestAnimationFrame(mirar);
      const { destino: d, luego: f } = tiro;
      tiro = null; pateado = ev; tiene = null;
      anima(el, "remata"); pelota(...d); f?.();
    };
    requestAnimationFrame(mirar);
  };
  const anima = (el, cls, ms = 700) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); };
  const otro = (L) => (L === "A" ? "B" : "A");

  // Cambios. Se aplican una sola vez, se vean o no en el relato.
  const claveCambio = (l) => `${l.lado}|${l.m}|${l.sale?.id}|${l.entra?.id}`;
  const hechos = new Set();
  const cambiar = (l, suave = true) => {
    // Una ventana de cambios es una sola parada. Entran todos los del mismo minuto (de los dos equipos) con un solo cartel.
    const grupo = res.lineas.filter((x) => x.sale && x.entra && x.m === l.m && !hechos.has(claveCambio(x)));
    if (!grupo.some((x) => claveCambio(x) === claveCambio(l))) return;
    const hechosAhora = [];
    for (const x of grupo) {
      hechos.add(claveCambio(x));
      const m = mapa[x.lado] || mapa.A, el = m.get(x.sale);
      if (!el) continue;
      m.delete(x.sale); m.set(x.entra, el);
      if (!suave) el.querySelector("img").src = urlSprite(x.entra);
      else hechosAhora.push([x, el]);
    }
    if (!hechosAhora.length) return;
    // Juego detenido. Todos vuelven a su puesto, la pelota al medio y los que salen dan paso a los que entran.
    reset(); evActual = null; tiene = null; pelota(50, 50);
    // Cartel del cuarto árbitro con quién entra y quién sale, por equipo
    mini.querySelector(".cartel-c")?.remove();
    const c = document.createElement("div");
    const lados = ["A", "B"].filter((L) => hechosAhora.some(([x]) => (x.lado || "A") === L));
    c.className = `cartel-c${hechosAhora.length > 2 ? " chico" : ""}`; c.style.setProperty("--c", `var(--${lados[0].toLowerCase()})`);
    c.innerHTML = lados.map((L, k) => {
      const pares = hechosAhora.filter(([x]) => (x.lado || "A") === L);
      return `<div class="cc-top${k ? " otro" : ""}" style="--c:var(--${L.toLowerCase()})"><span><em>${pares.length > 1 ? "Cambios" : "Cambio"}</em>${pares.length > 1 ? ` ×${pares.length}` : ""} · ${esc(L === "B" ? B.nombre : A.nombre)}</span>${k ? "" : `<b>${l.m ?? ""}'</b>`}</div>` +
        pares.map(([x]) => `<div class="cc-par"><div class="cc-f in"><i></i>${img(x.entra)}<span>${esc(nomPartido(x.entra))}</span></div>
      <div class="cc-f out"><i></i>${img(x.sale)}<span>${esc(nomPartido(x.sale))}</span></div></div>`).join("");
    }).join("");
    mini.appendChild(c);
    setTimeout(() => { c.classList.add("fuera"); setTimeout(() => c.remove(), 320); }, (2300 + 700 * (hechosAhora.length - 1)) / vel());
    for (const [x, el] of hechosAhora) {
      el.classList.remove("cambio", "sale-c", "entra-c"); void el.offsetWidth; el.classList.add("sale-c");
      setTimeout(() => {
        el.querySelector("img").src = urlSprite(x.entra);
        el.classList.remove("sale-c"); void el.offsetWidth; el.classList.add("entra-c");
        setTimeout(() => el.classList.remove("entra-c"), 900);
        el.querySelector(".marca-c")?.remove();
        el.insertAdjacentHTML("beforeend", `<span class="marca-c" title="Entró"></span>`);
        setTimeout(() => el.querySelector(".marca-c")?.remove(), 9000 / vel());
      }, 420);
    }
  };
  // Cambios y jugadas que no salen en el relato. Se rearman si el partido cambia (Ranked, después de cada ocasión).
  let cambiosOcultos = [], ocultosPorMin = new Map();
  const preparar = (lineas) => {
    const mostrados = new Set(lineas.filter((l) => l.sale && l.entra).flatMap((l) => [l, ...(l.mas || []).map((x) => ({ ...l, ...x }))]).map(claveCambio));
    cambiosOcultos = res.lineas.filter((l) => l.sale && l.entra && !mostrados.has(claveCambio(l)))
      .map((l) => [l.m === "ET" ? 45 : minutoNum(l.m), l]);
    const evVistos = new Set(lineas.map((l) => l.ev).filter((x) => x !== null && x !== undefined));
    ocultosPorMin = new Map();
    res.eventos.forEach((ev, i) => {
      if (evVistos.has(i)) return;
      const m = minutoNum(ev.min);
      if (!ocultosPorMin.has(m)) ocultosPorMin.set(m, []);
      ocultosPorMin.get(m).push(ev);
    });
  };
  preparar(lineas);

  // Pases. Solo es dibujo, no toca el motor. Usa su propio sorteo, igual en todos los dispositivos.
  let h = (res.eventos.length * 7919 + res.goles[0] * 31 + res.goles[1]) >>> 0;
  const azar = () => ((h = (Math.imul(h, 1103515245) + 12345) >>> 0) / 4294967296);
  let turno = 0;
  // La pelota llega a los pies del jugador, después de que el bloque se acomoda
  const dar = (el, lado) => {
    if (!el) return;
    tiene = { el, lado };
    pelota(...dest(el));
  };
  const arquero = (L) => [...mapa[L].values()].find((e) => e.classList.contains("por"));
  // Compañero para el pase. Prefiere a alguien cerca y más adelante, casi nunca al arquero.
  const companero = (el, lado, haciaArco = true) => {
    const dir = lado === "A" ? 1 : -1, [x0, y0] = cur(el);
    const cands = [...mapa[lado].values()].filter((o) => o !== el && !o.classList.contains("por"));
    if (!cands.length) return null;
    const peso = cands.map((o) => {
      const [ox, oy] = cur(o), dx = (ox - x0) * dir, d = Math.hypot(ox - x0, oy - y0);
      return Math.max(.05, (haciaArco ? 1 + Math.max(-.5, Math.min(1.5, dx / 15)) : 1) * Math.max(.1, 1 - d / 55));
    });
    let r = azar() * peso.reduce((x, y) => x + y, 0);
    for (let i = 0; i < cands.length; i++) if ((r -= peso[i]) <= 0) return cands[i];
    return cands[cands.length - 1];
  };
  const pase = () => {
    if (!tiene) return;
    const o = companero(tiene.el, tiene.lado);
    if (o) dar(o, tiene.lado);
  };
  // Cadena de pases que termina en "final". Cada pase se corta si empieza otra jugada.
  const cadena = (lado, final, n, alTerminar = null) => {
    const t = turno;
    let el = tiene?.lado === lado ? tiene.el : null;
    if (!el) {   // la recupera el que esté más cerca de la pelota
      el = [...mapa[lado].values()].filter((o) => !o.classList.contains("por"))
        .reduce((m, o) => (!m || Math.hypot(cur(o)[0] - bx, cur(o)[1] - by) < Math.hypot(cur(m)[0] - bx, cur(m)[1] - by) ? o : m), null);
    }
    const pasos = [];
    for (let i = 0; i < n && el; i++) { pasos.push(el); el = companero(el, lado); }
    pasos.push(final);
    const paso = 260 / vel();
    pasos.forEach((p, i) => setTimeout(() => {
      if (t !== turno || !p) return;
      if (i === pasos.length - 1) { alTerminar ? alTerminar() : dar(p, lado); }
      else dar(p, lado);
    }, i * paso));
  };

  // Jugada que no sale en el relato. Un par de pases y la recupera el rival.
  const jugadaRapida = (ev) => {
    const crea = mapa[ev.equipo].get(ev.crea), def = mapa[otro(ev.equipo)].get(ev.defiende);
    turno++; reset(); evActual = null;
    const t = turno;
    cadena(ev.equipo, crea, 1, () => {
      if (crea) dar(crea, ev.equipo);
      setTimeout(() => { if (t === turno && def) { dar(def, otro(ev.equipo)); anima(def, "salta", 450); } }, 260 / vel());
    });
  };

  const linea = (l) => {
    turno++;
    if (l.sale && l.entra) return cambiar(l);
    if (l.tipo === "inicio" || l.tipo === "entretiempo") { reset(); pelota(50, 50); tiene = null; evActual = null; return; }
    if (l.ev === null || l.ev === undefined) return;
    const ev = res.eventos[l.ev];
    const dir = ev.equipo === "A" ? 1 : -1;
    if (evActual !== l.ev) { reset(); evActual = l.ev; }
    const at = mapa[ev.equipo], de = mapa[otro(ev.equipo)];
    const crea = at.get(ev.crea), fin = at.get(ev.finaliza), def = de.get(ev.defiende), arq = de.get(ev.arquero);
    const t = turno;
    // Antes de la jugada, dos o tres toques desde atrás hasta el que la crea
    if (l.f === "crea" && crea) cadena(ev.equipo, crea, 1 + Math.floor(azar() * 2), () => { avanzar(crea, 4 * dir); dar(crea, ev.equipo); });
    else if (l.f === "duelo" && fin) {
      ir(fin, 60, dir);   // el duelo ya es en campo rival
      if (def) { def.classList.add("on"); anima(def, "marca"); }
      tiene = { el: fin, lado: ev.equipo };
      pelota(dest(fin)[0] + 3 * dir, dest(fin)[1]);
    }
    else if (l.f === "recupera" && def) {
      def.classList.add("on"); anima(def, "salta"); dar(def, otro(ev.equipo));
      setTimeout(() => { if (t === turno) { def.classList.remove("on"); pase(); } }, 900 / vel());   // sale jugando
    }
    else if (l.f === "pase" && fin) {
      // Su ataque no le hace nada al arquero. Se la toca a un compañero que llega al área.
      const rem = ev.remata ? at.get(ev.remata) : null;
      if (rem) { ir(rem, 70, dir); setTimeout(() => { if (t === turno) dar(rem, ev.equipo); }, 260 / vel()); }
    }
    else if (l.f === "remate" && (ev.remata ? at.get(ev.remata) : fin)) {
      const fin = ev.remata ? at.get(ev.remata) : at.get(ev.finaliza);
      const y = (+fin.dataset.y + 50) / 2;
      // Si se fue afuera, saque de arco del rival
      patear(fin, ev.equipo, y, [dir > 0 ? 90 : 10, (y + 50) / 2],
        () => setTimeout(() => { if (t === turno && arq) { reset(); dar(arq, otro(ev.equipo)); } }, 1240 / vel()));
    }
    else if (l.f === "gol") {
      const festejo = () => {
        if (l.tipo !== "gol") return;
        const f = document.createElement("div"); f.className = "flash"; f.textContent = "¡GOL!"; mini.appendChild(f); setTimeout(() => f.remove(), 1700);
        mapa[ev.equipo].forEach((el) => anima(el, "festeja", 1600));
        setTimeout(() => { if (t === turno) { reset(); pelota(50, 50); } }, 1800);   // al medio para sacar
      };
      const red = [dir > 0 ? 99 : 1, 50];
      if (tiro) { tiro.destino = red; tiro.luego = festejo; }   // todavía va llegando: el gol entra cuando patea
      else if (pateado !== l.ev && (ev.remata ? at.get(ev.remata) : fin)) {
        const rem = ev.remata ? at.get(ev.remata) : fin;
        patear(rem, ev.equipo, (+rem.dataset.y + 50) / 2, red, festejo);
      }
      else { tiene = null; pelota(...red); festejo(); }
    } else if (l.f === "atajada" && arq) {
      const ataja = () => {
        arq.classList.add("on"); anima(arq, "ataja"); dar(arq, otro(ev.equipo));
        // El arquero no se queda con la pelota. Saca a un compañero.
        setTimeout(() => { if (t === turno) { arq.classList.remove("on"); reset(); pase(); } }, 1100 / vel());
      };
      if (tiro) { tiro.destino = dest(arq); tiro.luego = ataja; } else ataja();
    }
  };
  // Cada minuto que avanza el reloj. animar=false cuando se saltó al final (solo se ponen los sprites al día).
  linea.minuto = (min, animar = true) => {
    for (const [m, l] of cambiosOcultos) if (m <= min) cambiar(l, animar);
    if (!animar) return;
    const ocultos = ocultosPorMin.get(min);
    if (ocultos) return ocultos.forEach(jugadaRapida);
    // Minutos sin nada: la pelota circula. Si nadie la tiene, saca el arquero del lado donde quedó.
    if (min % 3) return;
    turno++;
    if (!tiene) { const L = bx > 50 ? "B" : "A"; reset(); return dar(arquero(L), L); }
    if (azar() < .12) {   // a veces el rival la corta
      const L = otro(tiene.lado), cerca = [...mapa[L].values()].filter((o) => !o.classList.contains("por"))
        .reduce((m, o) => (!m || Math.hypot(cur(o)[0] - bx, cur(o)[1] - by) < Math.hypot(cur(m)[0] - bx, cur(m)[1] - by) ? o : m), null);
      if (cerca) { dar(cerca, L); anima(cerca, "salta", 450); return; }
    }
    pase();
  };
  linea.actualizar = preparar;
  return linea;
}

// Megaevolución en vivo. Cambia el sprite en la mini cancha y en el panel, con un destello.
function megaCambio({ on, pi, ci, p }, lado, animar = true) {
  const els = [document.querySelector(`#mini .mj[data-l="${lado}"][data-i="${ci}"]`), document.querySelector(`.pj[data-i="${pi}"]`)];
  for (const el of els) {
    const im = el?.querySelector("img");
    if (!im) continue;
    im.outerHTML = img(p);
    el.classList.toggle("mega-on", on);
    if (animar) { el.classList.remove("mega-flash"); void el.offsetWidth; el.classList.add("mega-flash"); }
  }
}

// Paneles laterales con las alineaciones y las notas cambiando en vivo (solo en pantallas anchas)
// Media de cada Pokémon. Los titulares en su puesto y los de la banca en su puesto natural.
const mediaPanel = (j) => (j.c ? ratingEn(j.capitan ? conCapitan(j.p, j.c) : j.p, j.c, j.perfil) : j.p.aj?.[j.p.r?.[0]] ?? "");
function panelesEnVivo(res, A, B) {
  const pl = res.plantel || [];
  if (!pl.length) return () => {};
  const filas = (L) => pl.map((j, i) => [j, i]).filter(([j]) => j.lado === L);
  for (const [L, eq] of [["A", A], ["B", B]]) {
    const el = document.getElementById(`panel-${L}`);
    if (!el) continue;
    const fila = ([j, i]) => `<div class="pj" data-i="${i}" data-ficha="${regFicha({ p: j.capitan && j.c ? conCapitan(j.p, j.c) : j.p, perfil: j.perfil, capitan: j.capitan }, j.c)}">${img(j.p)}<span class="pj-n"><span class="pj-nom">${j.etq ? `<small>${j.etq}</small> ` : ""}${esc(nomPartido(j.p))}</span><span class="pj-g"></span></span><span class="pj-media" title="Media${j.c ? ` en ${j.etq}` : " en su puesto natural"}">${mediaPanel(j)}</span><i class="pj-f"></i><b class="pj-nota">6.0</b></div>`;
    el.innerHTML = `<h4 style="border-color:var(--${L.toLowerCase()})"><span class="pj-club">${esc(eq.nombre)}</span><span class="pj-prom" id="prom-${L}" title="Nota promedio del equipo">6.0</span></h4>
      <div class="pj-lista">${filas(L).filter(([j]) => j.titular).map(fila).join("")}</div>
      <div class="pj-sub">Banca</div><div class="pj-lista banca-v">${filas(L).filter(([j]) => !j.titular).map(fila).join("")}</div>`;
  }
  const previo = [];
  return (s, l) => {
    // Tanda de penales: debajo de cada alineación, quién patea y si la metió
    if (l?.tipo === "penal" && l.pj) {
      const el = document.getElementById(`panel-${l.lado}`);
      let lista = el?.querySelector(".pj-penales");
      if (el && !lista) { el.insertAdjacentHTML("beforeend", `<div class="pj-sub">Penales</div><div class="pj-penales"></div>`); lista = el.querySelector(".pj-penales"); }
      const cara = retrato(l.pj, l.ok ? "Joyous" : "Crying") || img(l.pj);
      lista?.insertAdjacentHTML("beforeend", `<div class="pen ${l.ok ? "ok" : "no"}"><span class="pen-cara">${cara}</span><span>${esc(nomPartido(l.pj))}</span><b>${l.ok ? "✅" : "❌"}</b></div>`);
    }
    s.forEach((v, i) => {
      if (previo[i] === v) return;
      const el = document.querySelector(`.pj[data-i="${i}"]`);
      if (!el) return;
      const nota = Math.floor(v / 64) / 10, goles = Math.floor(v / 16) % 4, asist = Math.floor(v / 4) % 4, estado = v % 4, antes = previo[i];
      el.querySelector(".pj-g").innerHTML = `${"⚽".repeat(goles)}${"🅰️".repeat(asist)}`;
      const notaEl = el.querySelector(".pj-nota");
      notaEl.textContent = nota.toFixed(1);
      notaEl.className = `pj-nota ${nota >= 7 ? "alta" : nota < 5.5 ? "baja" : ""}`;
      if (antes !== undefined && Math.floor(antes / 64) !== Math.floor(v / 64)) {
        el.classList.remove("sube", "baja-n"); void el.offsetWidth;
        el.classList.add(Math.floor(v / 64) > Math.floor(antes / 64) ? "sube" : "baja-n");
      }
      const est = estado === 1 ? "en" : estado === 2 ? "salio" : "en-banca";
      if (!el.classList.contains(est)) {
        el.classList.remove("en", "salio", "en-banca"); el.classList.add(est);
        const f = el.querySelector(".pj-f");
        const titular = pl[i].titular;
        f.textContent = est === "salio" ? "▼" : est === "en" && !titular ? "▲" : "";
      }
      previo[i] = v;
    });
    // Nota promedio de cada equipo (los que han jugado algo)
    for (const L of ["A", "B"]) {
      const notas = [];
      s.forEach((v, i) => { if (pl[i]?.lado === L && (v % 4 === 1 || v % 4 === 2)) notas.push(Math.floor(v / 64) / 10); });
      const pe = document.getElementById(`prom-${L}`);
      if (pe && notas.length) {
        const m = notas.reduce((a, b) => a + b, 0) / notas.length;
        pe.textContent = m.toFixed(1);
        pe.className = `pj-prom ${m >= 7 ? "alta" : m < 5.8 ? "baja" : ""}`;
      }
    }
  };
}

// etiquetas: texto junto al nombre de cada equipo (por ejemplo las vidas en la Copa en vivo)
// Motes en los partidos. Solo se ven en tu pantalla y solo en tu equipo (el rival no los ve).
// Si la misma especie juega en los dos equipos no se usa el mote, para no confundir.
let MOTES_PARTIDO = null;
function prepararMotes(A, B, mio) {
  MOTES_PARTIDO = null;
  if (mio !== "A" && mio !== "B") return;
  const c = COL.cargar(); if (!c.motes) return;
  const pks = (eq) => [...eq.casillas.filter((x) => x.jug).map((x) => x.jug.p), ...eq.banca.map((b) => b.p)];
  const mios = pks(mio === "A" ? A : B), otros = new Set(pks(mio === "A" ? B : A).map((p) => p.n));
  const mapa = new Map();
  for (const p of mios) { const t = COL.moteDe(c, p.id); if (t && !otros.has(p.n)) mapa.set(p.n, t); }
  if (!mapa.size) return;
  const nombres = [...mapa.keys()].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  // Los nombres de los equipos se protegen para no cambiarles nada
  const clubes = [A.nombre, B.nombre].filter(Boolean).sort((a, b) => b.length - a.length);
  MOTES_PARTIDO = { mapa, clubes, re: new RegExp(`(?<![\\p{L}])(${nombres.join("|")})(?![\\p{L}])`, "gu") };
}
function conMotes(texto) {
  if (!MOTES_PARTIDO || !texto) return texto;
  const { mapa, clubes, re } = MOTES_PARTIDO, guardados = [];
  let t = texto;
  clubes.forEach((cl, i) => { t = t.split(cl).join(`\u0000${i}\u0000`); guardados[i] = cl; });
  t = t.replace(re, (m) => mapa.get(m) ?? m);
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => guardados[+i]);
}
export const nomPartido = (p) => conMotes(nombreCorto(p));

// ocasion (Ranked): se llama en cada ocasión clara. Devuelve el partido recalculado con las elecciones, o null.
export async function verPartido(res, A, B, { titulo = "", lado = "A", mio = lado, extraFinal = "", etiquetas = null, sync = null, alTerminar = null, ocasion = null, grada = null, textoSeguir = "Continuar", botonMenu = "" } = {}) {
  if (sync) CONFIG.velocidad = 1;   // en un duelo los dos parten en x1
  prepararMotes(A, B, mio);
  const esFinal = /^Final/.test(titulo);
  MUS.tocar(esFinal ? ["final", "partido"] : B.lider ? ["partido-lider", "partido"] : "partido");
  const lineas = filtrar(res.lineas, CONFIG.detalle);
  await cargando({ ms: 1700, texto: B.lider ? `Entrando al gimnasio de ${B.ciudad || "la ciudad"}…` : null }).fin;
  pantalla(`<div class="partido-grid"><aside class="panel-eq" id="panel-A"></aside><div class="partido-centro">${titulo ? `<h3>${titulo}</h3>` : ""}
    <div class="tablero"><div class="marcador"><div class="eq marca-a">${esc(A.nombre)}${etiquetas?.A ? ` <span class="etq-eq">${etiquetas.A}</span>` : ""}</div>
      <div><div class="res" id="res">0 - 0</div><div class="reloj" id="reloj">0'</div></div>
      <div class="eq b marca-b">${etiquetas?.B ? `<span class="etq-eq">${etiquetas.B}</span> ` : ""}${esc(B.nombre)}</div></div>${grada ? `<div class="grada" id="grada" hidden></div>` : ""}${miniCancha(A, B)}
    <div class="controles">${[1, 2, 4].map((v) => `<button class="btn sec ${CONFIG.velocidad === v ? "on" : ""}" data-v="${v}">x${v}</button>`).join("")}
      <button class="btn sec" id="saltar" title="Saltar al final">Saltar ⏭</button>
      <button class="btn sec ver-cancha" id="vercancha">${CONFIG.sinCancha ? "Ver cancha" : "Sin cancha"}</button></div></div>
    <div id="fin"></div><div class="relato" id="relato"></div></div><aside class="panel-eq" id="panel-B"></aside></div>`);
  app.classList.add("partido-ancho");
  coloresPartido(A, B);
  const panel = panelesEnVivo(res, A, B);
  if (CONFIG.sinCancha) $("#mini").classList.add("oculta");
  $("#vercancha").onclick = () => {
    CONFIG.sinCancha = !CONFIG.sinCancha; guardarConfig();
    $("#mini").classList.toggle("oculta", CONFIG.sinCancha);
    $("#vercancha").textContent = CONFIG.sinCancha ? "Ver cancha" : "Sin cancha";
  };
  const animar = animador(res, A, B, lineas);
  const ctl = { saltar: false };
  // Grada con los hinchas neutrales que están mirando (Torneo LIVE). Cada uno con su entrenador.
  if (grada) {
    const g = $("#grada");
    grada.escuchar((hinchas) => {
      if (!g.isConnected) return;
      g.hidden = !hinchas.length;
      g.innerHTML = `<span class="grada-tit">${hinchas.length === 1 ? "1 hincha mirando" : `${hinchas.length} hinchas mirando`}</span><div class="grada-gente">${hinchas.map((h) =>
        `<span class="hincha" title="${esc(h.nombre || "")}">${h.dt ? `<img src="${esc(h.dt)}" alt="">` : h.foto ? `<img class="foto" src="${esc(soloEntrenador(h.foto))}" alt="" referrerpolicy="no-referrer">` : `<i>${esc((h.nombre || "?")[0])}</i>`}<small>${nomJ(h.nombre || "", h.uid)}</small></span>`).join("")}</div>`;
    });
  }
  if (sync) {
    // Duelo: cada botón es un voto. Se aplica cuando los dos votan lo mismo.
    $(".controles").insertAdjacentHTML("beforeend", `<span class="voto-info" id="voto-info">La velocidad cambia cuando los dos eligen la misma.</span>`);
    $$("[data-v]").forEach((b) => (b.onclick = () => sync.votar(b.dataset.v)));
    $("#saltar").onclick = () => sync.votar("saltar");
    if (sync.info) $("#voto-info").textContent = sync.info;
    sync.escuchar((mio, suyo, info = null) => {
      $$("[data-v], #saltar").forEach((x) => {
        const v = x.dataset.v || "saltar";
        x.classList.toggle("voto", mio === v); x.classList.toggle("voto-rival", suyo === v);
      });
      $("#voto-info").textContent = info || (suyo && suyo !== mio ? `Tu rival quiere ${suyo === "saltar" ? "saltar al final" : `x${suyo}`}.` : "La velocidad cambia cuando los dos eligen la misma.");
      if (mio && mio === suyo) {
        if (mio === "saltar") ctl.saltar = true;
        else { CONFIG.velocidad = +mio; $$("[data-v]").forEach((x) => x.classList.toggle("on", x.dataset.v === mio)); }
      }
    });
  } else {
    $$("[data-v]").forEach((b) => (b.onclick = () => { CONFIG.velocidad = +b.dataset.v; guardarConfig(); $$("[data-v]").forEach((x) => x.classList.toggle("on", x === b)); }));
    $("#saltar").onclick = () => { ctl.saltar = true; };
  }
  const cont = $("#relato"), resEl = $("#res"), reloj = $("#reloj");
  const goles = { A: 0, B: 0 };
  let relojMin = 0;
  // Panel de la tanda de penales: un punto verde por gol y uno rojo por fallo
  const penal = (lado, ok, pj) => {
    let p = $("#tanda");
    if (!p) {
      p = document.createElement("div"); p.id = "tanda"; p.className = "tanda";
      p.innerHTML = `<div class="fila-p"><b>${esc(A.nombre)}</b><span data-l="A"></span></div><div class="fila-p"><b>${esc(B.nombre)}</b><span data-l="B"></span></div>`;
      $(".tablero .marcador").after(p);
    }
    const punto = document.createElement("i"); punto.className = ok ? "si" : "no";
    const cara = pj && (retrato(pj, ok ? "Joyous" : "Crying") || img(pj));
    if (cara) { punto.className += " cara"; punto.innerHTML = cara; punto.title = nomPartido(pj); }
    p.querySelector(`[data-l="${lado}"]`).appendChild(punto);
  };
  const esperar = async (seg) => {
    let t = seg * 1000;
    while (t > 0 && !ctl.saltar) { await dormir(Math.min(60, t)); t -= 60 * CONFIG.velocidad; }
  };
  for (let i = 0; i < lineas.length; i++) {
    const l = lineas[i];
    if (!cont.isConnected) return new Promise(() => {});   // se fue a otra pantalla: el partido se apaga aquí
    let destino = minutoNum(l.m);
    if (l.tipo === "entretiempo") destino = 45;
    if (l.tipo === "final") destino = 90;
    if (destino !== null) while (relojMin < destino) { relojMin++; reloj.textContent = `${relojMin}'`; animar.minuto(relojMin, !ctl.saltar); await esperar(0.15); }
    if (l.tipo === "gol") { await esperar(1.2); goles[l.lado]++; resEl.textContent = `${goles.A} - ${goles.B}`; }
    const d = document.createElement("div");
    const clase = l.tipo === "marcador" ? "marcador-l" : l.tipo;
    d.className = `lin ${l.lado || ""} ${clase}`;
    const deco = l.tipo === "atajada" ? "🧤✨ " : "";
    const fichaC = l.sale && l.entra ? [l, ...(l.mas || [])].map((x) => `<span class="lin-c"><span class="in"><i></i>${img(x.entra)}${esc(nomPartido(x.entra))}</span><span class="out"><i></i>${img(x.sale)}${esc(nomPartido(x.sale))}</span></span>`).join("") : "";
    const cara = l.r ? retrato(l.r[0], l.r[1], "ret-lin") : "";
    d.innerHTML = `${l.m !== null && l.tipo !== "marcador" ? `<span class="m">${l.m}'</span>` : ""}${cara}<span>${deco}${esc(conMotes(l.t))}${fichaC}</span>`;
    cont.prepend(d);   // en cascada: lo último siempre arriba
    if (l.s) panel(l.s, l);
    if (l.mega) megaCambio(l.mega, l.lado, !ctl.saltar);
    if (l.megaFin) megaCambio({ ...l.megaFin, on: false, ci: -1 }, l.lado, false);
    if (l.tipo === "penal" && l.ok !== undefined) penal(l.lado, l.ok, l.pj);
    if (!ctl.saltar) animar(l);
    if (l.tipo === "ocasion" && ocasion) {
      // El partido se detiene. Lo que pasó antes no cambia, así que se sigue desde esta misma línea.
      const nuevo = await ocasion(l);
      if (nuevo) {
        Object.assign(res, nuevo);
        lineas.splice(0, lineas.length, ...filtrar(res.lineas, CONFIG.detalle));
        animar.actualizar(lineas);
      }
      continue;
    }
    await esperar(0.5 + l.t.length / 40);
  }
  if (!cont.isConnected) return new Promise(() => {});
  resEl.textContent = `${res.goles[0]} - ${res.goles[1]}` + (res.penales ? ` (${res.penales[0]}-${res.penales[1]} p)` : "");
  if (res.global) resEl.insertAdjacentHTML("beforeend", `<small class="res-global">Global ${res.global[0]}-${res.global[1]}</small>`);
  reloj.textContent = "Final";
  alTerminar?.();
  const gano = res.ganador === lado;
  MUS.tocar(gano ? (esFinal ? ["campeon", "victoria"] : "victoria") : res.ganador ? "derrota" : "menu", { loop: !gano });
  $$(".controles [data-v], #saltar").forEach((b) => b.remove());
  const [ladoFig, fig] = res.figura;
  const tabla = (L) => `<table class="notas">${res.jugadores.filter(([x]) => x === L).map(([, j]) =>
    `<tr><td>${retrato(j.p, emocionNota(j.nota), "ret-nota") || img(j.p)}</td><td>${j.c.etq} ${esc(nomPartido(j.p))}${j.titular ? "" : " <small>(entró)</small>"}</td>
    <td>${"⚽".repeat(j.goles)}${j.asist ? ` <small>${j.asist} asist.</small>` : ""}</td><td class="nota-n">${Math.max(1, Math.min(10, j.nota)).toFixed(1)}</td></tr>`).join("")}</table>`;
  return new Promise((ok) => {
    $("#fin").innerHTML = `<div class="carta" style="margin-top:14px">
      <div class="fila">${retrato(fig.p, "Inspired", "ret-figura") || img(fig.p, 'style="width:90px;height:90px;object-fit:contain;image-rendering:pixelated"')}
      <div><h3 style="margin:0">Figura del partido</h3><b>${esc(conMotes(fig.n))}</b> (${esc(ladoFig === "A" ? A.nombre : B.nombre)}) · nota ${Math.min(10, fig.nota).toFixed(1)}</div></div>
      ${extraFinal}
      <div class="vs fin-tablas" style="margin-top:12px"><div><h3 class="marca-a">${esc(A.nombre)}</h3>${tabla("A")}</div>
      <div><h3 class="marca-a" style="border-color:var(--b)">${esc(B.nombre)}</h3>${tabla("B")}</div></div>
      <div class="fila" style="margin-top:14px">${botonMenu ? `<button class="btn sec" id="menu-fin">${botonMenu}</button>` : ""}<button class="btn acento" id="seguir">${textoSeguir}</button></div></div>`;
    const filaFin = $("#seguir").parentElement;
    $$("#fin .compartir").forEach((b) => filaFin.prepend(b));   // Compartir y Continuar en la misma fila
    $("#fin").scrollIntoView({ behavior: "smooth", block: "nearest" });
    mostrarBuzon().catch(() => {});
    $("#seguir").onclick = () => ok("seguir");
    if (botonMenu) $("#menu-fin").onclick = () => ok("menu");
  });
}

// Las insignias nuevas salen como aviso emergente abajo a la derecha cuando su marcador aparece en pantalla
export const insigniasHTML = (nuevas) => nuevas.map((k) => `<i class="logro-x" hidden data-k="${k}" data-t="${esc(COL.INSIGNIAS[k][0])}" data-d="${esc(COL.INSIGNIAS[k][1])}"></i>`).join("");
let colaLogros = Promise.resolve();
function popLogro(t, d, k) {
  colaLogros = colaLogros.then(() => new Promise((ok) => {
    const el = document.createElement("div");
    el.className = "logro-pop"; el.setAttribute("role", "status");
    el.innerHTML = `<img class="estrella" src="${COL.iconoInsignia(k)}" alt=""><div><b>Nueva insignia</b><span>${esc(t)}</span><small>${esc(d)}</small></div>`;
    document.body.appendChild(el);
    setTimeout(() => el.classList.add("fuera"), 3600);
    setTimeout(() => { el.remove(); ok(); }, 4100);
  }));
}
new MutationObserver(() => document.querySelectorAll("#app .logro-x").forEach((x) => { popLogro(x.dataset.t, x.dataset.d, x.dataset.k); x.remove(); }))
  .observe(document.getElementById("app"), { childList: true, subtree: true });

// Sugerencias para llenar pantallas cortas: la Copa del día si no se ha jugado, un rival al azar y lo último de Novedades
export function sugerenciasHTML() {
  const fecha = fechaCopaDia(), col = COL.cargar();
  const cards = [];
  const { n: dias } = COL.racha(col, fecha);
  if (!col.copasDia?.[fecha]) cards.push(`<button class="sug" data-sug="daycup">${img(POR_ID.get(251))}<b>${dias ? `🔥 No pierdas tu racha de ${dias}` : "La Copa del día te espera"}</b><span>${dias ? "Juega la Copa del día hoy para seguir sumando días." : "Todavía no la juegas hoy. Una sola oportunidad, la misma para todos."}</span></button>`);
  cards.push(`<button class="sug" data-sug="random">${img(POR_ID.get(132))}<b>Rival al azar</b><span>Entra a la cola y juega contra cualquier persona conectada.</span></button>`);
  cards.push(`<button class="sug" data-sug="pokemon">${img(pokemonDelDia("vitrina"))}<b>Pokémon del día</b><span>${esc(pokemonDelDia("vitrina").n)} y su ficha de futbolista.</span></button>`);
  const nv = versionesNov()[0];
  if (nv) cards.push(`<button class="sug" data-sug="news">${img(POR_ID.get(441))}<b>Novedades · ${nombreVersion(nv)}</b><span>${esc(nv.titulo || cambioNov(nv.cambios[0]).txt)}</span></button>`);
  return `<div class="sugerencias">${cards.join("")}</div>`;
}
const activarSugerencias = () => $$("[data-sug]").forEach((b) => (b.onclick = () => { abrirRutaDesdeSug(b.dataset.sug); }));
export const abrirRutaDesdeSug = (r) => { inicio(); setTimeout(() => ir(r, { nuevo: true }), 300); };
