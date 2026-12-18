// Inicio (el estadio con los modos).
import * as GUARDADO from "../guardado.js?v=202612180008";
import { Azar } from "../azar.js?v=202612180008";
import * as COL from "../coleccion.js?v=202612180008";
import * as NUBE from "../nube.js?v=202612180008";
import * as MUS from "../musica.js?v=202612180008";
import { ir, pantalla, rebobinar } from "../rutas.js?v=202612180008";
import { DISCORD, TRADUCIDO_CON_IA } from "../ui/cabecera.js?v=202612180008";
import { $, $$, BASE, CONFIG, confirmar, detenerTorneo, esc, ESTADO, fechaCopaDia, guardarConfig, img, POR_ID, RONDAS } from "../ui/comun.js?v=202612180008";
import { rachaDia, soloEntrenador } from "../ui/social.js?v=202612180008";
import { claveNov } from "./novedades.js?v=202612180008";
import { bannerPokemonDia } from "./pokemon.js?v=202612180008";

// ---------- Inicio ----------
const BALON_SVG = `<svg viewBox="0 0 100 100" class="balon-esc" aria-hidden="true"><ellipse cx="50" cy="90" rx="40" ry="7" fill="#0b3d16" opacity=".55"/><circle cx="50" cy="46" r="44" fill="#fff"/><polygon points="89.1,61.7 78.1,74.6 69.8,84.8 72.4,82.2 83.4,69.3 91.7,59.1" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="46.5,3.9 30.2,7.2 27.6,9.8 41.3,9.2 57.6,5.9 60.2,3.2" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="91.4,33.4 88.9,45.9 89.1,61.7 91.7,59.1 93.1,41.6" fill="#111" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="6.9,50.4 8.6,58.6 17.3,74.0 24.3,81.3 22.5,73.1 13.8,57.7" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="57.6,5.9 71.5,15.0 82.7,18.0 75.7,10.7 60.2,3.2" fill="#111" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="36.2,72.5 22.5,73.1 24.3,81.3 39.8,88.8 53.5,88.1 51.7,80.0" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="51.7,80.0 53.5,88.1 69.8,84.8 78.1,74.6 66.9,71.6" fill="#111" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="23.5,30.0 16.6,22.7 8.3,32.9 6.9,50.4 13.8,57.7 22.1,47.5" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="91.4,33.4 82.7,18.0 71.5,15.0 69.0,27.4 77.7,42.9 88.9,45.9" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="38.8,21.6 41.3,9.2 27.6,9.8 16.6,22.7 23.5,30.0" fill="#111" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="88.9,45.9 77.7,42.9 66.7,55.7 66.9,71.6 78.1,74.6 89.1,61.7" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="57.6,5.9 41.3,9.2 38.8,21.6 52.6,30.8 69.0,27.4 71.5,15.0" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="22.5,73.1 36.2,72.5 36.0,56.6 22.1,47.5 13.8,57.7" fill="#111" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="36.0,56.6 36.2,72.5 51.7,80.0 66.9,71.6 66.7,55.7 51.2,48.3" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="52.6,30.8 38.8,21.6 23.5,30.0 22.1,47.5 36.0,56.6 51.2,48.3" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><polygon points="66.7,55.7 77.7,42.9 69.0,27.4 52.6,30.8 51.2,48.3" fill="#111" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><circle cx="50" cy="46" r="44" fill="none" stroke="#111" stroke-width="2.2"/></svg>`;
// Pokémon que salen en la portada. Se sortean en cada visita.
// Decorado del estadio: torres de luz, la cancha pintada con sus arcos y banderas en la galería
const FOCO = (lado) => `<svg class="foco ${lado}" viewBox="0 0 60 200" aria-hidden="true">
  <defs><radialGradient id="brillo-${lado}"><stop offset="0" stop-color="#fffbe0" stop-opacity=".95"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></radialGradient></defs>
  <circle cx="30" cy="22" r="30" fill="url(#brillo-${lado})"/>
  <path d="M27 40 L24 200 M33 40 L36 200 M24 80 L36 110 M36 80 L24 110 M24 140 L36 170 M36 140 L24 170" stroke="#5d6a73" stroke-width="2.4" fill="none"/>
  <rect x="8" y="8" width="44" height="30" rx="3" fill="#39434a"/>
  ${[0, 1, 2].map((f) => [0, 1, 2, 3].map((c) => `<circle cx="${15 + c * 10}" cy="${15 + f * 9}" r="3.4" fill="#fffde8"/>`).join("")).join("")}</svg>`;
const FOCOS_SVG = FOCO("izq") + FOCO("der");
const CANCHA_SVG = `<svg class="cancha-lineas" viewBox="0 -40 1600 740" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><defs><pattern id="red-i" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 0H7M0 0V7" stroke="#fff" stroke-width="1" opacity=".55"/></pattern><pattern id="red-d" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 0H7M0 0V7" stroke="#fff" stroke-width="1" opacity=".55"/></pattern></defs><g fill="#4fae50" opacity=".55"><path d="M160.0 16 L240.0 16 L11.5 760 L-101.1 760Z"/><path d="M320.0 16 L400.0 16 L236.8 760 L124.1 760Z"/><path d="M480.0 16 L560.0 16 L462.1 760 L349.4 760Z"/><path d="M640.0 16 L720.0 16 L687.4 760 L574.7 760Z"/><path d="M800.0 16 L880.0 16 L912.6 760 L800.0 760Z"/><path d="M960.0 16 L1040.0 16 L1137.9 760 L1025.3 760Z"/><path d="M1120.0 16 L1200.0 16 L1363.2 760 L1250.6 760Z"/><path d="M1280.0 16 L1360.0 16 L1588.5 760 L1475.9 760Z"/></g><g fill="none" stroke="rgba(255,255,255,.8)" stroke-width="4" stroke-linejoin="round"><path d="M160 16 H1440 M160.0 16 L-80.1 700 M1440.0 16 L1680.1 700 M800 16 V700"/><ellipse cx="800" cy="215" rx="190" ry="78"/><ellipse cx="800" cy="215" rx="5" ry="2.5" fill="#fff"/><path d="M139.3 75.0 L369.3 75.0 L267.5 365.0 L37.5 365.0"/><path d="M108.4 163.0 L198.4 163.0 L156.3 283.0 L66.3 283.0"/><ellipse cx="246.6" cy="225" rx="5" ry="2.5" fill="#fff"/><path d="M1460.7 75.0 L1230.7 75.0 L1332.5 365.0 L1562.5 365.0"/><path d="M1491.6 163.0 L1401.6 163.0 L1443.7 283.0 L1533.7 283.0"/><ellipse cx="1353.4" cy="225" rx="5" ry="2.5" fill="#fff"/></g><path d="M92.3 155.0 L71.2 207.0 L27.2 215.0 L48.3 161.0 Z" fill="url(#red-i)" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/><path d="M92.3 209.0 L92.3 155.0 L48.3 161.0 L48.3 203.0 Z" fill="url(#red-i)" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/><path d="M71.2 269.0 L71.2 207.0 L27.2 215.0 L27.2 263.0 Z" fill="url(#red-i)" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/><path d="M48.3 203.0 L48.3 161.0 L27.2 215.0 L27.2 263.0 Z" fill="url(#red-i)" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/><path d="M92.3 209.0 L92.3 155.0 L71.2 207.0 L71.2 269.0" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><path d="M1507.7 155.0 L1528.8 207.0 L1572.8 215.0 L1551.7 161.0 Z" fill="url(#red-d)" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/><path d="M1507.7 209.0 L1507.7 155.0 L1551.7 161.0 L1551.7 203.0 Z" fill="url(#red-d)" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/><path d="M1528.8 269.0 L1528.8 207.0 L1572.8 215.0 L1572.8 263.0 Z" fill="url(#red-d)" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/><path d="M1551.7 203.0 L1551.7 161.0 L1572.8 215.0 L1572.8 263.0 Z" fill="url(#red-d)" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/><path d="M1507.7 209.0 L1507.7 155.0 L1528.8 207.0 L1528.8 269.0" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><g class="banderin-sv"><path d="M160 18 V-34" stroke="#fff" stroke-width="3"/><path class="tela" d="M160 -34 l18 7 l-18 7Z" fill="#ffcb05"/></g><g class="banderin-sv"><path d="M1440 18 V-34" stroke="#fff" stroke-width="3"/><path class="tela" d="M1440 -34 l-18 7 l18 7Z" fill="#ffcb05"/></g></svg>`;
const BANDERAS = [[9, "#e3350d"], [23, "#ffcb05"], [37, "#2a75bb"], [63, "#ffffff"], [77, "#e3350d"], [91, "#3d7dca"]]
  .map(([x, c], i) => `<i class="bandera-gal" style="left:${x}%;--c:${c};animation-delay:-${i * 0.37}s"></i>`).join("");
// Cinderace es el emblema (va al centro), el resto se sortea.
const EMBLEMA = 815;
const PORTADA = [25, 445, 448, 6, 658, 94, 143, 150, 384, 257, 812, 818, 133, 700, 778, 887, 1007, 249, 448, 9, 3, 196, 197, 130, 376, 609];
const arte = (p) => `<img src="${BASE}other/official-artwork/${p.id}.png" alt="${esc(p.n)}" loading="lazy">`;

// Íconos propios de cada modo (sin emojis ni sprites), para reconocerlos sin leer. Trazo blanco sobre un degradado.
const ICONOS_MODO = {
  amistoso: ["#3ccf6e", "#128a42", `<path d="M8.5 3.5 3.5 6.3l1.8 3.9 2.2-1v11.3h9V9.2l2.2 1 1.8-3.9-5-2.8a3.6 3.6 0 0 1-7 0z"/>`],
  dia: ["#ffbf1f", "#e8590c", `<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.8h17M8 3v4M16 3v4"/><path d="m12 11.6 1.3 2.6 2.8.4-2 2 .5 2.8-2.6-1.4-2.6 1.4.5-2.8-2-2 2.8-.4z" fill="currentColor" stroke-width="1"/>`],
  "g-copas": ["#9f7bff", "#5f3dc4", `<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4.2v1.3A3.7 3.7 0 0 0 7.6 11M17 6h2.8v1.3a3.7 3.7 0 0 1-3.4 3.7"/><path d="M12 14v3M8.5 20.5h7M9.6 20.5l.6-3.5h3.6l.6 3.5"/>`],
  vivo: ["#ff6b6b", "#d62828", `<circle cx="12" cy="12" r="2.3" fill="currentColor"/><path d="M8.3 8.3a5.2 5.2 0 0 0 0 7.4M15.7 8.3a5.2 5.2 0 0 1 0 7.4M5.3 5.3a9.5 9.5 0 0 0 0 13.4M18.7 5.3a9.5 9.5 0 0 1 0 13.4"/>`],
  ranked: ["#4dabf7", "#1a56c4", `<path d="M12 3 19.5 6v5.5c0 4.6-3.2 8-7.5 9.5-4.3-1.5-7.5-4.9-7.5-9.5V6z"/><path d="M8.6 13.4 12 10l3.4 3.4M8.6 17 12 13.6l3.4 3.4"/>`],
  cpu: ["#8d99a6", "#3f4a56", `<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V5.2M9.5 16h5M3 12.3v3M21 12.3v3"/><circle cx="12" cy="4.2" r="1.2" fill="currentColor"/><circle cx="9.3" cy="12.6" r="1.4" fill="currentColor"/><circle cx="14.7" cy="12.6" r="1.4" fill="currentColor"/>`],
  azar: ["#ffa94d", "#e8590c", `<rect x="4" y="4" width="16" height="16" rx="3.5"/>${[[8.6, 8.6], [15.4, 8.6], [12, 12], [8.6, 15.4], [15.4, 15.4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.35" fill="currentColor" stroke="none"/>`).join("")}`],
  online: ["#f783ac", "#c2255c", `<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19.5c.4-3.3 2.6-5.3 5.5-5.3s5.1 2 5.5 5.3"/><circle cx="16.6" cy="9.3" r="2.5"/><path d="M15.8 14.3c2.6-.1 4.4 1.7 4.8 4.7"/>`],
  copa: ["#b197fc", "#6741d9", `<path d="M4.5 20.5c1-3.5 4.5-3.6 7-5s3-3.8 1.5-5.5" stroke-dasharray="2.2 2.4"/><circle cx="4.5" cy="20.5" r="1.4" fill="currentColor"/><path d="M13.5 11V3.5l6 2.4-6 2.4"/>`],
  liga: ["#4fd8b0", "#0b8a6b", `<path d="M12 3c3.6 0 6.5 5.2 6.5 9.6a6.5 6.5 0 0 1-13 0C5.5 8.2 8.4 3 12 3z"/><path d="m7.1 12.6 2.4 1.6 2.4-2 2.4 2 2.5-1.6"/>`],
};
export const iconoModo = (id) => { const [c1, c2, d] = ICONOS_MODO[id] || ICONOS_MODO[id.replace("g-", "")];
  return `<span class="ico-modo" style="--i1:${c1};--i2:${c2}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg></span>`; };

// Contador de conectados en el inicio. Se pide al abrir el inicio y cada minuto mientras sigue a la vista.
let relojConectados = null;
export async function pintarConectados() {
  clearTimeout(relojConectados);
  const caja = document.getElementById("en-linea");
  if (!caja) return;
  if (document.visibilityState === "visible") {
    const n = await NUBE.contarConectados().catch(() => null);
    if (n) { caja.querySelector("b").textContent = n.toLocaleString(document.documentElement.lang || "es"); caja.querySelector("span").textContent = n === 1 ? "conectado ahora" : "conectados ahora"; caja.hidden = false; }
  }
  relojConectados = setTimeout(pintarConectados, 60e3);
}

// Quién busca partido ahora. Se destaca con una píldora en la cancha que lleva directo a la cola, y con un aviso en los
// botones de Rival al azar y Ranked. Se revisa cada 20 s mientras el inicio sigue a la vista.
let relojBuscando = null;
export async function pintarBuscando() {
  clearTimeout(relojBuscando);
  const caja = document.getElementById("buscando");
  if (!caja || !NUBE.nubeActiva()) return;
  if (document.visibilityState === "visible" && NUBE.nubeLista()) {
    const r = await NUBE.buscandoAhora().catch(() => null);
    if (!document.body.contains(caja)) return;
    if (r) {
      const n = r.azar.length + r.ranked.length;
      // La píldora muestra a quien lleva más rato esperando. Primero Rival al azar, que no pide cuenta.
      const p = r.azar[0] || r.ranked[0], esRanked = !r.azar.length;
      if (p) {
        const foto = p.foto ? `<img src="${esc(soloEntrenador(p.foto))}" alt="" referrerpolicy="no-referrer">` : "<i></i>";
        caja.innerHTML = `${foto}<span class="bp-txt"><b class="bp-nom">${esc(p.nombre)}</b>${n > 1 ? ` <span class="bp-mas">+${n - 1}</span>` : ""}
          <span>${esRanked ? "busca Ranked" : "busca partido"}</span></span><span class="bp-ir">Jugar</span>`;
        caja.dataset.ruta = esRanked ? "ranked" : "random";
        caja.title = esRanked ? "Entra a Ranked y busca partido para jugar contra quien espera" : "Entra a Rival al azar y juega contra quien espera";
      }
      caja.hidden = !p;
      const marcar = (sel, k) => $$(sel).forEach((b) => {
        b.querySelector(".busca-chip")?.remove();
        if (k) b.insertAdjacentHTML("beforeend", `<em class="busca-chip" title="Personas buscando partido ahora">${k} <span>esperando</span></em>`);
      });
      marcar('[data-m="azar"]', r.azar.length);
      marcar('[data-m="ranked"]', r.ranked.length);
      marcar('[data-m="g-amistoso"]', r.azar.length);
    }
  }
  relojBuscando = setTimeout(pintarBuscando, 20e3);
}

const canchaMini = (eq) => `<div class="continuar-sp">${eq.casillas.filter((c) => c.jug).slice(-5).map((c) => img(c.jug.p)).join("")}</div>`;
// La Copa del día destaca en el inicio mientras no se juegue. Se marca con un brillo dorado.
function copaDiaBoton(html) {
  const jugada = COL.cargar().copasDia?.[fechaCopaDia()];
  return html.replace('class="modo"', `class="modo dia-destacada${jugada ? " hecha" : ""}"`);
}
export function inicio() {
  detenerTorneo();
  rebobinar();
  document.title = "Poké FC · Fútbol Pokémon";   // si se entró por una ruta, su título queda atrás
  document.querySelectorAll(".modal, .modal-fondo, .overlay").forEach((x) => x.remove());
  MUS.tocar("menu");
  ESTADO.enJuego = false; ESTADO.temaRanked = false;
  ESTADO.guia = null;
  const r = new Azar();
  const ids = r.sample([...new Set(PORTADA)].filter((i) => POR_ID.has(i) && i !== EMBLEMA), 4);
  const [p1, p2, p3, p4] = ids.map((i) => POR_ID.get(i));
  const pika = POR_ID.get(EMBLEMA) || POR_ID.get(25);
  const nubes = [[6, 18, 160, 46], [38, 8, 220, 60], [70, 26, 180, 48], [88, 6, 140, 40], [22, 52, 120, 30]]
    .map(([x, y, w, h]) => `<div class="nube" style="left:${x}%;top:${y}px;width:${w}px;height:${h}px"></div>`).join("");
  // Cada modo con su Pokémon (Bastián los prefiere a los íconos)
  const SPRITE_MODO = { "g-amistoso": 700, amistoso: 700, dia: 251, cpu: 25, azar: 132, online: 133, "g-copas": 445, vivo: 94, ranked: 150, copa: 445, liga: 172 };
  const modo = (id, titulo, texto) => `<button class="modo" data-m="${id}">${img(POR_ID.get(SPRITE_MODO[id]))}<div><b>${titulo}</b><span>${texto}</span></div></button>`;
  pantalla(`<section class="estadio">
      <div class="capa" style="top:0;height:150px">${nubes}</div>
      ${FOCOS_SVG}
      <div class="capa techo"></div><div class="capa gradas">${BANDERAS}</div>
      <div class="capa vallas"><div class="vallas-txt">${"POKÉ FC ⚽ FÚTBOL POKÉMON ⚽ ".repeat(8)}</div></div>
      <div class="capa pasto">${CANCHA_SVG}</div>
      <div class="titulo"></div>
      <div class="escena">
        <div class="pk fondo" style="left:14%">${arte(p3)}</div><div class="pk fondo" style="left:86%">${arte(p4)}</div>
        <div class="pk lado" style="left:28%">${arte(p1)}</div><div class="pk lado" style="left:72%">${arte(p2)}</div>
        <div class="pk centro" style="left:50%">${arte(pika)}</div>
        <div style="position:absolute;left:calc(50% + 48px);bottom:0">${BALON_SVG}</div>
        <div class="en-linea" id="en-linea" hidden><i></i><b></b><span></span></div>
        <button class="busca-partido" id="buscando" hidden></button>
      </div>
      <div class="vidrio"><div id="continuar"></div>
        <div class="sec">${modo("vivo", "Torneo LIVE", "De 3 a 8 jugadores")}
          ${copaDiaBoton(modo("dia", "Copa del día", "La misma para todos"))}</div>
        <div class="sec tres">${modo("g-copas", "Copas", "Roguelike y Liga Bebé")}
          ${modo("g-amistoso", "Amistoso", "CPU, al azar o amigos")}
          ${modo("ranked", "Ranked", "1 vs 1 por Elo")}
          <div class="sub-modos tres" id="sub-g-amistoso" hidden>${modo("cpu", "Contra la CPU", "Un club al azar")}
            ${modo("azar", "Rival al azar", "Alguien conectado ahora")}
            ${modo("online", "Duelo con un amigo", "Sala con código")}</div>
          <div class="sub-modos" id="sub-g-copas" hidden>${modo("copa", "Copas", "Sudamérica y Europa")}
            ${modo("liga", "Liga Bebé", "Tus bebés evolucionan")}</div></div>
        <div class="pildoras">${NUBE.nubeActiva() ? `<button class="pildora amigos" data-m="amigos">${img(POR_ID.get(39))} Jugar con amigos</button>` : ""}<button class="pildora" data-m="coleccion">${img(POR_ID.get(143))} Mi colección</button>
          <button class="pildora" data-m="ajustes">${img(POR_ID.get(707))} Ajustes</button>
          ${NUBE.nubeActiva() ? `<button class="pildora" data-m="ranking">${img(POR_ID.get(35))} Ranking de hoy</button>` : ""}
          <button class="pildora" data-m="novedades">${img(POR_ID.get(441))} Novedades${CONFIG.novVista !== claveNov() ? `<i class="punto-nuevo" title="Hay novedades"></i>` : ""}</button>
          <button class="pildora" data-m="juegos">${img(POR_ID.get(201))} Más juegos</button></div>
        ${TRADUCIDO_CON_IA.includes(CONFIG.idioma) && !CONFIG.avisoTrad ? `<div class="aviso-trad"><span>🌐</span><div><b>¿Nos ayudas a traducir?</b>
          <p>Esta traducción la hizo una IA. Buscamos personas que la revisen o la rehagan. Escríbenos en Discord.</p></div>
          <a class="btn acento" href="${DISCORD}" target="_blank" rel="noopener">Quiero ayudar</a><button class="btn sec" id="trad-no">Ahora no</button></div>` : ""}
      </div>
    </section>`);
  // Racha de la Copa del día en su botón. Si hoy no se juega todavía, avisa que se puede perder.
  const rch = rachaDia(), bDia = $('[data-m="dia"]');
  if (rch.n && bDia) bDia.insertAdjacentHTML("beforeend", `<em class="racha-chip ${rch.hoyJugada ? "" : "peligro"}" title="${rch.hoyJugada ? "Días seguidos jugando la Copa del día" : "Juega hoy para no perder tu racha"}">🔥 ${rch.n}</em>`);
  const rutaDe = { amigos: "friends", azar: "random", cpu: "friendly", online: "duel", dia: "daycup", copa: "cup", liga: "baby", vivo: "live", coleccion: "collection", ajustes: "settings", ranking: "ranking", ranked: "ranked", novedades: "news", juegos: "games", pokedia: "pokemon" };
  let guardada = null;
  $$("[data-m]").forEach((b) => (b.onclick = async () => {
    const m = b.dataset.m;
    if (m.startsWith("g-")) { // grupos: abren sus opciones justo debajo, sin cambiar de pantalla
      const sub = $(`#sub-${m}`), abrir = sub.hidden;
      // en la fila de tres, solo un grupo abierto a la vez
      if (m.startsWith("g-")) $$(".sec.tres .sub-modos").forEach((s) => { s.hidden = true; }), $$(".sec.tres .modo").forEach((x) => x.classList.remove("abierto"));
      sub.hidden = !abrir; b.classList.toggle("abierto", abrir); return;
    }
    // La Copa del día es una sola por día. Si hay una guardada, su botón la continúa (no se puede empezar otra).
    if (guardada?.modo === "dia" && m === "dia" && guardada.datos?.fecha === fechaCopaDia()) return ir("daycup");
    if (guardada && ["copa", "dia", "liga"].includes(m)
      && !(await confirmar(`Tienes una ${GUARDADO.NOMBRE_MODO[guardada.modo]} guardada. Si empiezas otra, se pierde. ¿Seguir?`))) return;
    if (guardada && ["copa", "dia", "liga"].includes(m)) GUARDADO.borrar();
    ir(rutaDe[m], { nuevo: true });
  }));
  // Clic con rueda en un modo o una píldora: se abre en otra pestaña
  $$("[data-m]").forEach((b) => {
    const r = rutaDe[b.dataset.m];
    if (!r) return;
    b.onmousedown = (e) => { if (e.button === 1) e.preventDefault(); };   // sin el autoscroll de Windows
    b.onauxclick = (e) => { if (e.button === 1) window.open("/" + r, "_blank", "noopener"); };
  });
  bannerPokemonDia();
  pintarConectados();
  pintarBuscando();
  const busca = document.getElementById("buscando");
  if (busca) busca.onclick = () => ir(busca.dataset.ruta || "random", { nuevo: true });
  const tradNo = document.getElementById("trad-no");
  if (tradNo) tradNo.onclick = () => { CONFIG.avisoTrad = 1; guardarConfig(); tradNo.closest(".aviso-trad").remove(); };
  // Partida guardada: continuar o abandonar
  GUARDADO.cargar().then((p) => {
    const caja = document.getElementById("continuar");
    if (!p || !caja) return;
    guardada = p;
    const d = p.datos, eqG = d.eq || d.equipos?.[0];
    const donde = d.etapa === "draft" ? "Draft" : p.modo === "liga" ? `Fecha ${d.f + 1}` : `${RONDAS[d.n - 1]?.[0] || ""}`;
    caja.innerHTML = `<div class="continuar">${eqG && d.etapa !== "draft" ? canchaMini(eqG) : ""}<div class="continuar-txt"><b>Continuar ${GUARDADO.NOMBRE_MODO[p.modo]}</b>
      <span>${esc(eqG?.nombre || "")} · ${donde} · guardada ${GUARDADO.hace(p.ts)}</span></div>
      <button class="btn acento" id="continuar-btn">Continuar</button><button class="btn sec" id="abandonar">Abandonar</button></div>`;
    $("#continuar-btn").onclick = () => ir({ liga: "baby", dia: "daycup", copa: "cup" }[p.modo]);
    $("#abandonar").onclick = async () => {
      if (!(await confirmar("¿Abandonar la partida guardada? No se puede deshacer."))) return;
      GUARDADO.borrar(); guardada = null; caja.innerHTML = "";
    };
  });
}
