// Armar equipo, draft, objetos y evoluciones. Lo comparten todos los modos.
import {
  ajuste, ATRIB_ES, ATRIBUTOS, autoAsignar, baseFormacion, bonoObj, DESC_VARIANTE, FORMACIONES, NOMBRE_ROL, OBJETOS, puedeEvolucionar, VARIANTES
} from "../base.js?v=202612192354";
import * as COL from "../coleccion.js?v=202612192354";
import * as EST from "../estadisticas.js?v=202612192354";
import {
  aBanca, BONO_CANTERA, casillaArquero, colocar, draftCompleto, evolucionarA, libres, nombreCorto, nuevaOferta, nuevoEquipo, ofertasArquero, pie, ratingEn,
  TAM_BANCA
} from "../draft.js?v=202612192354";
import { megaDe } from "../megas.js?v=202612192354";
import * as MUS from "../musica.js?v=202612192354";
import { pantalla } from "../rutas.js?v=202612192354";
import { bancaHTML, canchaHTML, LINEAS_CANCHA } from "./cancha.js?v=202612192354";
import { $, $$, COLORES_EQ, colorValido, CONFIG, esc, ESTADO, guardarConfig, img, POOL, POR_ID } from "./comun.js?v=202612192354";
import { botonAyuda, colorAt, fichaHTML, iconoObjeto } from "./fichas.js?v=202612192354";
import { guia } from "./guia.js?v=202612192354";

// ---------- Armar equipo ----------
// Encabezado de "arma tu equipo": la Copa del día lleva un calendario con la fecha
export function cabezaArmar(titulo) {
  const m = titulo.match(/^Copa del día · (\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return `<h2 class="armar-titulo">${titulo}</h2>`;
  const f = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  const lang = document.documentElement.lang || "es";
  const fmt = (o) => new Intl.DateTimeFormat(lang, { timeZone: "UTC", ...o }).format(f).replace(".", "");
  return `<div class="cabeza-copa"><div class="calendario" aria-hidden="true"><span class="anillas"><i></i><i></i></span>
      <span class="mes">${fmt({ month: "short" })}</span><b>${+m[3]}</b><span class="dsem">${fmt({ weekday: "long" })}</span></div>
    <div><h2>Copa del día</h2><p class="sub">La misma copa para todos hoy.</p></div></div>`;
}
export function armarEquipo(titulo, nombreDefecto = "Atlético Paleta") {
  MUS.tocar(/Bebé/.test(titulo) ? ["liga-bebe", "draft"] : /del día/.test(titulo) ? ["copa-dia", "draft"] : "draft");
  if (CONFIG.club) nombreDefecto = CONFIG.club;   // se recuerda el último nombre de club
  return new Promise((res) => {
    let form = CONFIG.formacion && FORMACIONES[CONFIG.formacion] ? CONFIG.formacion : "4-3-3 Contención";
    let color = colorValido(CONFIG.colorEq) || COLORES_EQ[0][0];
    let pasoGuia = 0;
    const guiaArmar = () => {
      if (pasoGuia === 0) guia(".form-grid", "Primero elige una formación. Dice cuántos defensas, medios y delanteros juegan.", { boton: "Siguiente", alBoton: () => { pasoGuia = 1; guiaArmar(); } });
      else guia("#ok", "Ponle nombre y color si quieres. Cuando estés listo, empieza el draft.", { clave: "empezar" });
    };
    const render = () => {
      pantalla(`<div class="armar"><div class="carta armar-izq">${cabezaArmar(titulo)}
          <label for="nom">Nombre del equipo</label><input type="text" id="nom" maxlength="22" value="${esc(nombreDefecto)}">
          <label style="margin-top:14px">Formación</label>
          <div class="form-grid">${Object.keys(VARIANTES).map((b) => `<button class="form-btn ${b === baseFormacion(form) ? "on" : ""}" data-f="${VARIANTES[b][0]}">${b}</button>`).join("")}</div>
          ${VARIANTES[baseFormacion(form)].length > 1 ? `<div class="variantes">${VARIANTES[baseFormacion(form)].map((v) => `<button class="var-btn ${v === form ? "on" : ""}" data-f="${v}">${v.slice(baseFormacion(v).length + 1)}</button>`).join("")}</div>` : ""}
          <p class="sub" style="margin:8px 0 0">${DESC_VARIANTE[form] || ""}</p>
          <label style="margin-top:14px">Color del equipo</label>
          <div class="colores-eq">${COLORES_EQ.map(([c, n]) => `<button class="color-eq ${c === color ? "on" : ""}" data-c="${c}" style="--c:${c}" title="${n}" aria-label="${n}"></button>`).join("")}</div>
          <div class="fila" style="margin-top:18px"><button class="btn acento" id="ok">Empezar el draft</button></div>
        </div><div class="armar-der">${canchaHTML({ ...nuevoEquipo("", form), color })}</div></div>`);
      $$("[data-f]").forEach((b) => (b.onclick = () => { nombreDefecto = $("#nom").value; form = b.dataset.f; pasoGuia = 1; render(); }));
      $$("[data-c]").forEach((b) => (b.onclick = () => { nombreDefecto = $("#nom").value; color = b.dataset.c; render(); }));
      guiaArmar();
      $("#ok").onclick = () => {
        const nombre = ($("#nom").value.trim() || "Atlético Paleta").slice(0, 22);
        CONFIG.formacion = form; CONFIG.club = nombre; CONFIG.colorEq = color; guardarConfig(); res({ nombre, formacion: form, color });
      };
    };
    render();
  });
}

// Partido de un equipo de una persona. Cuenta para la colección y para las estadísticas de balance.
export function registrarPartido(col, res, lado) {
  try { EST.partido(res, lado); } catch (e) { /* las estadísticas nunca frenan el juego */ }
  return COL.registrarPartido(col, res, lado);
}

// ---------- Draft ----------
// Una elección del draft (arquero, titular o suplente). Devuelve una promesa que se cumple al elegir.
// guardar: se llama cada vez que hay una oferta nueva, para retomar el draft si se recarga (la oferta queda en eq.pend)
export function turnoDraft(eq, usados, rngDe, encabezado = "", guardar = null, limite = 0) {
  return new Promise((resolver0) => {
    // Tiempo por elección (duelos con desconocidos). Al acabarse, se elige solo.
    let reloj = null, auto = null;
    const resolver = () => { clearInterval(reloj); resolver0(); };
    const cronometro = (fn) => {
      if (!limite) return "";
      let t = limite; auto = fn; clearInterval(reloj);
      // Cada reloj conoce su propia pantalla. Si ya no está (se fue a otra página o a otra sala), se apaga sin elegir nada.
      const tok = `${Date.now()}${Math.random()}`.replace(".", "");
      reloj = setInterval(() => {
        const el = document.querySelector(`#crono[data-tok="${tok}"]`);
        if (!el) { clearInterval(reloj); return; }
        t--; el.textContent = `⏱ ${Math.max(0, t)}`; el.classList.toggle("urge", t <= 5);
        if (t <= 0) { clearInterval(reloj); auto(); }
      }, 1000);
      return `<div class="crono" id="crono" data-tok="${tok}">⏱ ${t}</div>`;
    };
    // La Mega elegida para la copa muestra desde el draft cómo queda al megaevolucionar
    const megaVer = (p) => (eq.megaBase != null && (p.base || p.id) === eq.megaBase ? megaDe(p) : null);
    const iArq = casillaArquero(eq);
    if (iArq >= 0 && !eq.casillas[iArq].jug && !eq.megaPrimero) {
      // La Mega elegida antes de la copa (Copas) no cuenta como oferta ni como pick, porque no salió al azar
      const nuevos = !eq.pendArq || eq.arqSinContar;
      const cands = eq.pendArq || ofertasArquero(POOL, eq, usados, rngDe);
      if (nuevos) EST.ofrecidos(cands.filter((p) => p.id !== eq.megaBase));
      delete eq.arqSinContar; eq.pendArq = cands; guardar?.();
      let solo = false;
      const crono = cronometro(() => { solo = true; $$("[data-k]")[0]?.click(); });
      pantalla(`${encabezado}${crono}<h2>Elige tu arquero</h2><p class="sub">Tres candidatos. El número es lo que rinde en el arco.</p>
        <div class="arqueros">${cands.map((p, k) => fichaHTML(p, {
          rinde: ratingEn(p, eq.casillas[iArq], pie(p)), rindeEtq: "POR", bono: eq.canteranos ? BONO_CANTERA : 0, mega: megaVer(p),
          botones: `<button class="btn acento" data-k="${k}">Al arco</button>` })).join("")}</div>`);
      $$("[data-k]").forEach((b) => (b.onclick = () => {
        const p = cands[+b.dataset.k]; delete eq.pendArq; colocar(eq, iArq, p); usados.add(p.id); if (!solo && p.id !== eq.megaBase) EST.elegido(p); resolver();
      }));
      if (ESTADO.guia) {
        const rArq = (p) => ratingEn(p, eq.casillas[iArq], pie(p));
        const mejor = cands.reduce((m, p, k) => (rArq(p) > rArq(cands[m]) ? k : m), 0);
        guia(`.arqueros > :nth-child(${mejor + 1})`, "Así funciona el draft. Te ofrecen Pokémon y tú eliges. Parte por el arquero. Este es el que más rinde en el arco.", { clave: "arquero" });
      }
      return;
    }
    if (!eq.pend) EST.ofrecidos([eq.pend = nuevaOferta(POOL, eq, usados, rngDe)]);
    let oferta = eq.pend;
    guardar?.();
    const listo = (solo = false) => { if (!solo && oferta.id !== eq.megaBase) EST.elegido(oferta); delete eq.pend; delete eq.megaPrimero; usados.add(oferta.id); if (oferta.base) usados.add(oferta.base); resolver(); };
    // La Mega elegida para la copa no se puede cambiar por otro Pokémon (ya la pagaste y la elegiste)
    const fija = () => eq.megaPrimero && (oferta.base || oferta.id) === eq.megaBase;
    const render = () => {
      const titular = libres(eq).length > 0;
      const cambiar = fija() ? "" : `<button class="btn sec" id="cambiar" ${eq.rerolls > 0 ? "" : "disabled"}>Cambiar (${eq.rerolls})</button>`;
      const botones = titular
        ? `${eq.banca.length < TAM_BANCA ? `<button class="btn sec" id="banca">A la banca (${eq.banca.length}/${TAM_BANCA})</button>` : ""}
           ${cambiar}`
        : `<button class="btn acento" id="banca">Agregar a la banca</button>
           ${cambiar}`;
      const instr = titular ? "Toca una casilla de la cancha para ponerlo ahí. El número de cada casilla es lo que rendiría en ese puesto."
        : `Ahora la banca. Suplente ${eq.banca.length + 1} de ${TAM_BANCA}.`;
      // Pokémon con formas (Rotom): se elige la forma antes de ponerlo
      const baseF = POR_ID.get(oferta.base || oferta.id);
      const formas = baseF?.formas ? [baseF.id, ...baseF.formas].map((i) => POR_ID.get(i)).filter(Boolean) : [];
      const elegirForma = formas.length ? `<div class="formas-el"><span>Forma</span>${formas.map((f) =>
        `<button class="forma-btn ${f.id === oferta.id ? "on" : ""}" data-forma="${f.id}" title="${esc(f.n)}">${img(f)}</button>`).join("")}</div>` : "";
      const mejorCasilla = () => libres(eq).reduce((m, i) => (m < 0 || ratingEn(oferta, eq.casillas[i], pie(oferta)) > ratingEn(oferta, eq.casillas[m], pie(oferta)) ? i : m), -1);
      const crono = cronometro(() => { const i = mejorCasilla(); if (i >= 0) colocar(eq, i, oferta); else aBanca(eq, oferta); listo(true); });
      pantalla(`${encabezado}${crono}<div class="draft"><div>${canchaHTML(eq, { oferta, clic: titular })}${bancaHTML(eq)}</div>
        <div><h2>${esc(eq.nombre)} ${botonAyuda()}</h2><p class="sub">${instr}</p>${elegirForma}${fichaHTML(oferta, { botones, bono: eq.canteranos ? BONO_CANTERA : 0, mega: megaVer(oferta) })}</div></div>`);
      $$("[data-forma]").forEach((b) => (b.onclick = () => {
        oferta = eq.pend = evolucionarA(oferta, POR_ID.get(+b.dataset.forma)); guardar?.(); render();
      }));
      $$("[data-slot]").forEach((b) => (b.onclick = () => { colocar(eq, +b.dataset.slot, oferta); listo(); }));
      const bb = $("#banca");
      if (bb) bb.onclick = () => { aBanca(eq, oferta); listo(); };
      const bc = $("#cambiar");
      if (bc) bc.onclick = () => { if (eq.rerolls > 0 && !fija()) { eq.rerolls--; oferta = eq.pend = nuevaOferta(POOL, eq, usados, rngDe); EST.ofrecidos([oferta]); guardar?.(); render(); } };
      if (ESTADO.guia) {
        const puestos = eq.casillas.filter((c) => c.jug).length;
        const mejor = mejorCasilla();
        if (!titular) guia("#banca", "¡Ya tienes a los once! Ahora suma suplentes para hacer cambios en el partido.", { clave: "banca" });
        else if (puestos <= 1 && mejor >= 0) guia(`[data-slot="${mejor}"]`, "Toca una casilla para ponerlo ahí. El número es lo que rinde en ese puesto. Aquí rinde más.", { clave: "casilla" });
        else if (puestos === 2 && bc && !bc.disabled) guia("#cambiar", "¿No te convence? Cámbialo por otro. Tienes pocos cambios, úsalos bien.", { clave: "cambiar", boton: "Entendido" });
      }
    };
    render();
  });
}

export async function draftCompletoUI(eq, usados, rngDe, encabezado, guardar = null, limite = 0, antes = null) {
  while (!draftCompleto(eq)) { antes?.(); await turnoDraft(eq, usados, rngDe, encabezado, guardar, limite); }
}

// ---------- Objetos ----------
// Objetos sobre la formación. Se arrastran (o se tocan) a un jugador y la ficha muestra cómo le cambian las stats.
// Un objeto por jugador y cada objeto una sola vez. Arrastrar de un jugador a otro lo mueve. Soltarlo en la lista lo saca.
export function asignarObjetos(eq, inventario, titulo = "Reparte tus objetos") {
  return new Promise((res) => {
    let selObj = null, vista = null, arrastrando = null;   // vista = [índice, objeto] para la vista previa
    // Titulares primero (0..n-1) y después la banca. En la banca se mira su mejor puesto.
    const nT = eq.casillas.length;
    const casDe = (i) => {
      if (i < nT) return eq.casillas[i];
      const p = eq.banca[i - nT]?.p;
      const rol = p ? Object.entries(p.aj).reduce((m, x) => (x[1] > m[1] ? x : m), [p.r?.[0] ?? "MC", p.aj[p.r?.[0]] ?? 0])[0] : "MC";
      return { rol, etq: "SUP", lado: null };
    };
    const jugDe = (i) => (i < nT ? eq.casillas[i].jug : eq.banca[i - nT]);
    const todos = () => [...eq.casillas.keys(), ...eq.banca.map((_, k) => nT + k)];
    let selJug = todos().find((i) => jugDe(i)?.obj) ?? eq.casillas.findIndex((c) => c.rol !== "POR");
    const dueno = (o) => todos().find((i) => jugDe(i)?.obj === o) ?? -1;
    const poner = (i, o) => {
      const j = jugDe(i), antes = j.obj, de = dueno(o);
      if (de >= 0 && de !== i) jugDe(de).obj = antes || null;   // si venía de otro jugador, intercambian
      j.obj = o; selJug = i; selObj = null;
    };
    const conBono = (p, o, rol) => Object.fromEntries(ATRIBUTOS.map((k) => [k, Math.min(99, p.a[k] + bonoObj(o, k, p, rol))]));
    const rindeCon = (i, o) => { const c = casDe(i), j = jugDe(i); return Math.min(99, ratingEn(j.p, c, j.perfil) + (o ? ajuste(conBono(j.p, o, c.rol), c.rol) - ajuste(j.p.a, c.rol) : 0)); };
    const esIdeal = (i) => { const c = casDe(i), j = jugDe(i); return selObj && OBJETOS[selObj].ideal.includes(c.rol) && (!OBJETOS[selObj].soloEvo || puedeEvolucionar(j?.p)); };
    const fichaJug = () => {
      const i = vista ? vista[0] : selJug, j = jugDe(i), c = casDe(i);
      if (!j) return `<p class="sub">Toca a un jugador para ver sus stats.</p>`;
      const o = vista ? vista[1] : j.obj, p = j.p, a2 = conBono(p, o, c.rol);
      const r0 = ratingEn(p, c, j.perfil), r1 = rindeCon(i, o);
      const donde = i < nT ? `en ${c.etq}` : `de ${NOMBRE_ROL[c.rol]}`;
      const filas = ATRIBUTOS.map((k) => {
        const d = a2[k] - p.a[k];
        return `<div class="at" title="${ATRIB_ES[k]}"><b>${k}</b><div class="barra"><i style="width:${p.a[k]}%;background:${colorAt(p.a[k])}"></i>${d ? `<i class="extra" style="left:${p.a[k]}%;width:${d}%"></i>` : ""}</div><span>${a2[k]}${d ? ` <small class="mejora">+${d}</small>` : ""}</span></div>`;
      }).join("");
      return `<div class="obj-ficha-cab">${img(p)}<div><b>${c.etq} · ${esc(nombreCorto(p))}</b>
        <div class="obj-rinde">Rinde <b>${r0}</b>${r1 !== r0 ? ` → <b class="${r1 > r0 ? "mejora" : "empeora"}">${r1}</b>` : ""} ${donde}</div>
        <div class="nota">${o ? `${iconoObjeto(o)} ${esc(OBJETOS[o].n)} · ${esc(OBJETOS[o].efecto)}` : "Sin objeto"}</div>
        ${i >= nT && o ? `<div class="nota">En la banca. El objeto cuenta solo si entra al partido.</div>` : ""}</div></div>
        <div class="attrs">${filas}</div>`;
    };
    const verFicha = () => { const f = $("#obj-ficha"); if (f) f.innerHTML = fichaJug(); };
    const render = () => {
      const slots = eq.casillas.map((c, i) => {
        const j = c.jug, o = j.obj, r = rindeCon(i, o);
        return `<button class="slot ed obj-slot ${selJug === i ? "sel" : ""} ${esIdeal(i) ? "ideal" : ""}" style="left:${c.x}%;bottom:${(8 + c.y * 0.84).toFixed(1)}%" data-slot="${i}">
          ${img(j.p)}${o ? `<span class="obj-en" draggable="true" data-arr="${o}" title="${esc(OBJETOS[o].n)}">${iconoObjeto(o)}</span>` : ""}<div class="base" style="background:var(--a)"></div>
          <span class="etq">${esc(nombreCorto(j.p))}</span><span class="num ${r >= 80 ? "alto" : ""}">${c.etq} ${r}</span></button>`;
      }).join("");
      const banca = eq.banca.length ? `<div class="obj-banca"><b>Banca</b>${eq.banca.map((b, k) => {
        const i = nT + k, o = b.obj;
        return `<button class="obj-sup ${selJug === i ? "sel" : ""} ${esIdeal(i) ? "ideal" : ""}" data-slot="${i}" title="${esc(b.p.n)}">${img(b.p)}
          ${o ? `<span class="obj-en" draggable="true" data-arr="${o}" title="${esc(OBJETOS[o].n)}">${iconoObjeto(o)}</span>` : ""}<small>${rindeCon(i, o)}</small></button>`;
      }).join("")}</div>` : "";
      const lista = inventario.map((o) => {
        const d = dueno(o);
        return `<button class="obj-chip ${selObj === o ? "sel" : ""} ${d >= 0 ? "usado" : ""}" draggable="true" data-arr="${o}" data-obj="${o}">
          ${iconoObjeto(o)}<span><b>${esc(OBJETOS[o].n)}</b><small>${esc(OBJETOS[o].efecto)}</small></span>
          <em>${d >= 0 ? `en ${esc(nombreCorto(jugDe(d).p))}` : "Libre"}</em></button>`;
      }).join("");
      pantalla(`<h2 class="obj-titulo">${titulo}</h2><p class="sub obj-sub">Arrastra un objeto a un jugador (también de la banca), o tócalo y después toca al jugador. Si lo sueltas en la lista, se lo sacas.</p>
        <div class="obj-editor"><div class="obj-izq"><div class="cancha obj-cancha">${LINEAS_CANCHA}${slots}</div>${banca}</div>
        <div class="obj-lado"><div class="carta obj-lista" id="obj-lista"><h3>Objetos</h3>${lista}</div>
        <div class="carta obj-ficha" id="obj-ficha">${fichaJug()}</div>
        <div class="fila"><button class="btn sec" id="obj-auto">Repartir solo</button><button class="btn acento" id="ok">Listo</button></div></div></div>`);
      // Tocar
      $$("[data-obj]").forEach((b) => (b.onclick = () => { selObj = selObj === b.dataset.obj ? null : b.dataset.obj; render(); }));
      $$("[data-slot]").forEach((b) => {
        const i = +b.dataset.slot;
        b.onclick = () => { if (selObj) poner(i, selObj); else selJug = i; vista = null; render(); };
        b.onmouseenter = () => { if (selObj) { vista = [i, selObj]; verFicha(); } };
        b.onmouseleave = () => { if (vista) { vista = null; verFicha(); } };
        // Soltar sobre un jugador
        b.ondragover = (e) => { e.preventDefault(); b.classList.add("encima"); if (arrastrando && vista?.[0] !== i) { vista = [i, arrastrando]; verFicha(); } };
        b.ondragleave = () => { b.classList.remove("encima"); };
        b.ondrop = (e) => { e.preventDefault(); const o = e.dataTransfer.getData("text/plain") || arrastrando; vista = null; arrastrando = null; if (o) { poner(i, o); render(); } };
      });
      $$("[data-arr]").forEach((x) => {
        x.ondragstart = (e) => { e.stopPropagation(); arrastrando = x.dataset.arr; e.dataTransfer.setData("text/plain", x.dataset.arr); e.dataTransfer.effectAllowed = "move"; };
        x.ondragend = () => { arrastrando = null; if (vista) { vista = null; verFicha(); } };
      });
      const zona = $("#obj-lista");
      zona.ondragover = (e) => e.preventDefault();
      zona.ondrop = (e) => {
        e.preventDefault();
        const d = dueno(e.dataTransfer.getData("text/plain") || arrastrando);
        if (d >= 0) { jugDe(d).obj = null; selJug = d; }
        vista = null; arrastrando = null; render();
      };
      $("#obj-auto").onclick = () => { autoAsignar(eq, inventario, { banca: true }); selObj = null; render(); };
      $("#ok").onclick = () => res();
    };
    render();
  });
}

// Evoluciones del jugador. Si hay varias formas posibles, elige cuál. En la Liga Bebé puede frenarla con la Piedra Eterna.
export async function elegirEvoluciones(evos, eq, { piedra = false } = {}) {
  for (const e of evos) {
    const puedeFrenar = piedra && eq.piedras > 0;
    if (!e.ramas && !puedeFrenar) { e.jug.p = e.despues; continue; }
    // Cada forma una sola vez por equipo (no dos Vaporeon en la lluvia de Eevees), mientras quede alguna libre
    const enEquipo = new Set([...eq.casillas.filter((c) => c.jug).map((c) => c.jug.p.id), ...eq.banca.map((b) => b.p.id)]);
    const libresR = e.ramas?.filter((o) => !enEquipo.has(o.id));
    const formas = e.ramas ? (libresR.length ? libresR : e.ramas).map((o) => evolucionarA(e.antes, o, e.bono)) : [e.despues];
    const cas = eq.casillas.find((c) => c.jug === e.jug);
    const nota = (p) => cas ? `<span class="sub">${ratingEn(p, cas, e.jug.perfil)} en ${cas.etq}</span>` : "";
    const r = await new Promise((ok) => {
      pantalla(`<h2>¡${esc(e.antes.n)} está evolucionando!</h2>
        <p class="sub">${e.ramas ? "Elige en qué evoluciona." : `Toca a ${esc(e.despues.n)} para evolucionar.`}</p>
        ${cas ? `<p class="sub">Hoy rinde ${ratingEn(e.antes, cas, e.jug.perfil)} en ${cas.etq}.</p>` : ""}
        <div class="evo-ramas">${formas.map((p, i) => `<button class="evo-rama" data-i="${i}">${img(p)}<b>${esc(p.n)}</b>${nota(p)}</button>`).join("")}</div>
        ${puedeFrenar ? `<p class="sub" style="margin-top:14px">Te queda ${eq.piedras} Piedra Eterna. Si la usas, ${esc(e.antes.n)} no volverá a evolucionar en esta liga.</p>
          <div class="fila"><button class="btn sec" id="evo-no">Usar Piedra Eterna</button></div>` : ""}`);
      $$(".evo-rama").forEach((b) => (b.onclick = () => ok(+b.dataset.i)));
      if (puedeFrenar) $("#evo-no").onclick = () => ok("piedra");
    });
    if (r === "piedra") { e.jug.p = e.antes; e.jug.eterna = true; eq.piedras--; }
    else { e.jug.p = formas[r]; e.despues = formas[r]; }
  }
}
