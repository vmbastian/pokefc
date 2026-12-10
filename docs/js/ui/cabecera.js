// Barra de arriba. Ajustes rápidos, idioma, música y links del pie.
import * as MUS from "../musica.js?v=202612102029";
import { inicio } from "../paginas/inicio.js?v=202612102029";
import { ir } from "../rutas.js?v=202612102029";
import { $$, CONFIG, confirmar, esc, guardarConfig, sePierde } from "./comun.js?v=202612102029";

// ---------- Arranque ----------
// Ajustes rápidos en un desplegable bajo la ruedita. Lo demás (sprites, avatar) sigue en la página de Ajustes.
document.getElementById("ir-ajustes").onclick = (ev) => {
  ev.stopPropagation();
  const viejo = document.getElementById("menu-ajustes");
  if (viejo) { viejo.remove(); return; }
  cerrarMenus();
  const m = document.createElement("div");
  m.id = "menu-ajustes"; m.className = "menu-flot";
  const opc = (id, valor, ops) => `<select id="${id}">${ops.map(([k, t]) => `<option value="${k}" ${String(valor) === String(k) ? "selected" : ""}>${t}</option>`).join("")}</select>`;
  m.innerHTML = `<label>Relato</label>${opc("m-detalle", CONFIG.detalle, [["resumen", "Resumen"], ["completo", "Completo, minuto a minuto"], ["goles", "Solo goles"]])}
    <label>Velocidad</label>${opc("m-vel", CONFIG.velocidad, [[1, "Normal"], [2, "Rápida"], [4, "Muy rápida"]])}
    <button class="btn sec" id="m-mas">Más ajustes</button>`;
  document.body.appendChild(m);
  m.onclick = (e) => e.stopPropagation();
  m.querySelector("#m-detalle").onchange = (e) => { CONFIG.detalle = e.target.value; guardarConfig(); };
  m.querySelector("#m-vel").onchange = (e) => { CONFIG.velocidad = +e.target.value; guardarConfig(); $$("[data-v]").forEach((x) => x.classList.toggle("on", +x.dataset.v === CONFIG.velocidad)); };
  m.querySelector("#m-mas").onclick = async () => {
    if (sePierde() && !(await confirmar("¿Ir a ajustes? Se pierde la partida en curso."))) return;
    m.remove(); ir("settings");
  };
};
// Idioma. Por ahora solo español. El inglés llega cuando estén las traducciones.
// Banderas en SVG, porque Windows no dibuja los emojis de bandera.
const BANDERA = {
  es: `<svg viewBox="0 0 30 20" class="flag"><rect width="30" height="20" fill="#c60b1e"/><rect y="5" width="30" height="10" fill="#ffc400"/></svg>`,
  br: `<svg viewBox="0 0 30 20" class="flag"><rect width="30" height="20" fill="#009c3b"/><polygon points="15,2.5 27.5,10 15,17.5 2.5,10" fill="#ffdf00"/><circle cx="15" cy="10" r="4.4" fill="#002776"/></svg>`,
  mx: `<svg viewBox="0 0 30 20" class="flag"><rect width="10" height="20" fill="#006847"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#ce1126"/><circle cx="15" cy="10" r="2.6" fill="#8c5a2b"/></svg>`,
  en: `<svg viewBox="0 0 30 20" class="flag"><rect width="30" height="20" fill="#fff"/><rect y="0.00" width="30" height="1.54" fill="#b22234"/><rect y="3.08" width="30" height="1.54" fill="#b22234"/><rect y="6.15" width="30" height="1.54" fill="#b22234"/><rect y="9.23" width="30" height="1.54" fill="#b22234"/><rect y="12.31" width="30" height="1.54" fill="#b22234"/><rect y="15.38" width="30" height="1.54" fill="#b22234"/><rect y="18.46" width="30" height="1.54" fill="#b22234"/><rect width="12" height="10.77" fill="#3c3b6e"/></svg>`,
};
// Idiomas traducidos con IA: muestran un aviso pidiendo revisores
export const DISCORD = "https://discord.gg/qGCtRj6CcD";
export const TRADUCIDO_CON_IA = ["en-US", "pt-BR"];
const IDIOMAS = [["es-ES", BANDERA.es, "Español (España)"], ["es-MX", BANDERA.mx, "Español (Latinoamérica)"], ["en-US", BANDERA.en, "English (US)"], ["pt-BR", BANDERA.br, "Português (Brasil)"]];
if (!IDIOMAS.some(([k]) => k === CONFIG.idioma)) CONFIG.idioma = { es: "es-ES", "es-419": "es-MX", en: "en-US" }[CONFIG.idioma] || "es-ES";
function pintarBandera() {
  const b = document.getElementById("ir-idioma");
  b.innerHTML = (IDIOMAS.find(([k]) => k === CONFIG.idioma) || IDIOMAS[0])[1];
}
document.getElementById("ir-idioma").onclick = (ev) => {
  ev.stopPropagation();
  const viejo = document.getElementById("menu-idioma");
  if (viejo) { viejo.remove(); return; }
  cerrarMenus();
  const m = document.createElement("div");
  m.id = "menu-idioma"; m.className = "menu-flot";
  m.innerHTML = IDIOMAS.map(([k, f, n, pronto]) => `<button class="idioma ${CONFIG.idioma === k ? "on" : ""}" data-l="${k}" ${pronto ? "disabled" : ""}>${f} ${n}${pronto ? " <small>pronto</small>" : ""}</button>`).join("")
    + `<a class="idioma-ayuda" href="${DISCORD}" target="_blank" rel="noopener">🌐 ¿Nos ayudas a traducir?</a>`;
  document.body.appendChild(m);
  m.onclick = (e) => e.stopPropagation();
  m.querySelectorAll("[data-l]").forEach((b) => (b.onclick = () => {
    if (CONFIG.idioma === b.dataset.l) { m.remove(); return; }
    CONFIG.idioma = b.dataset.l; guardarConfig(); location.reload();
  }));
};
// Botón de música en el encabezado
const ICONO_SON = (on) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#fff"/>${on
  ? `<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>`
  : `<path d="M16 9l5 6M21 9l-5 6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`}</svg>`;
// Barra de volumen siempre visible al lado del parlante
const volHead = document.getElementById("vol-head");
volHead.value = CONFIG.vol;
// Mover la barra a 0 cuenta como silencio, subirla de nuevo vuelve a sonar
function ponerVolumen(v) {
  CONFIG.vol = v; MUS.volumen(v);
  if (CONFIG.mudo && v > 0) { CONFIG.mudo = false; MUS.silenciar(false); }
  guardarConfig(); volHead.value = v;
  const r = document.getElementById("r-vol"); if (r) { r.value = v; document.getElementById("r-pct").textContent = `${Math.round(v * 100)}%`; }
  pintarSonido();
}
volHead.oninput = () => ponerVolumen(+volHead.value);
function pintarSonido() {
  const b = document.getElementById("ir-sonido");
  const on = !CONFIG.mudo && CONFIG.vol > 0;
  b.innerHTML = ICO.son(on);
  b.title = on ? "Silenciar música" : "Activar música";
  const r = document.getElementById("r-mute");
  if (r) { r.innerHTML = ICO.son(on); r.classList.toggle("off", !on); }
}
// Íconos del reproductor (dibujados a mano en SVG, todos del mismo estilo)
const ICO = {
  ant: `<svg viewBox="0 0 24 24"><rect x="5" y="6" width="2.6" height="12" rx="1"/><path d="M19 6.8v10.4a1 1 0 0 1-1.5.86L9.2 13a1.2 1.2 0 0 1 0-2l8.3-5.06A1 1 0 0 1 19 6.8z"/></svg>`,
  sig: `<svg viewBox="0 0 24 24"><rect x="16.4" y="6" width="2.6" height="12" rx="1"/><path d="M5 6.8v10.4a1 1 0 0 0 1.5.86L14.8 13a1.2 1.2 0 0 0 0-2L6.5 5.94A1 1 0 0 0 5 6.8z"/></svg>`,
  play: `<svg viewBox="0 0 24 24"><path d="M8 5.6v12.8a1.2 1.2 0 0 0 1.8 1l10-6.4a1.2 1.2 0 0 0 0-2l-10-6.4A1.2 1.2 0 0 0 8 5.6z"/></svg>`,
  pausa: `<svg viewBox="0 0 24 24"><rect x="6.5" y="5" width="4" height="14" rx="1.3"/><rect x="13.5" y="5" width="4" height="14" rx="1.3"/></svg>`,
  azar: `<svg viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h3.5c2.5 0 3.8 1.2 5.5 5s3 5 5.5 5H20"/><path d="M3 17h3.5c1.5 0 2.5-.5 3.4-1.6M14.1 8.6C15 7.5 16 7 17.5 7H20"/><path d="M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5"/></svg>`,
  bucle: `<svg viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12V10a3 3 0 0 1 3-3h12"/><path d="m16 4 3 3-3 3"/><path d="M20 12v2a3 3 0 0 1-3 3H5"/><path d="m8 20-3-3 3-3"/></svg>`,
  son: (on) => `<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/>${on ? `<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" fill="none" stroke-width="2" stroke-linecap="round"/>` : `<path d="m15.5 9.5 5 5m0-5-5 5" fill="none" stroke-width="2" stroke-linecap="round"/>`}</svg>`,
};

// Reproductor en un desplegable bajo el parlante
document.getElementById("ir-sonido").onclick = (ev) => {
  ev.stopPropagation();
  const viejo = document.getElementById("menu-musica");
  if (viejo) { viejo.remove(); return; }
  cerrarMenus();
  const m = document.createElement("div");
  m.id = "menu-musica"; m.className = "menu-flot reproductor";
  const grupos = [...new Set(MUS.PISTAS.map(([g]) => g))];
  const pintar = () => {
    const e = MUS.estado();
    m.innerHTML = `<div class="vol-fila"><button id="r-mute" class="ico-btn chico ${CONFIG.mudo || !CONFIG.vol ? "off" : ""}" aria-label="Silenciar">${ICO.son(!CONFIG.mudo && CONFIG.vol > 0)}</button><input type="range" id="r-vol" min="0" max="1" step="0.05" value="${CONFIG.vol}" aria-label="Volumen"><span id="r-pct">${Math.round(CONFIG.vol * 100)}%</span></div>
      <div class="rep-ahora"><small>${CONFIG.mudo ? "En pausa · " : ""}${e.manual ? "Elegida por ti" : "Automática según el juego"}</small><b>${esc(e.titulo)}</b></div>
      <div class="rep-botones"><button id="r-azar" class="ico-btn ${MUS.modos().aleatorio ? "on" : ""}" aria-label="Aleatorio" title="Aleatorio">${ICO.azar}</button>
        <button id="r-ant" class="ico-btn" aria-label="Anterior">${ICO.ant}</button>
        <button id="r-play" class="ico-btn grande" aria-label="${CONFIG.mudo ? "Reproducir" : "Pausar"}">${CONFIG.mudo ? ICO.play : ICO.pausa}</button>
        <button id="r-sig" class="ico-btn" aria-label="Siguiente">${ICO.sig}</button>
        <button id="r-bucle" class="ico-btn ${MUS.modos().bucle ? "on" : ""}" aria-label="Repetir canción" title="Repetir canción">${ICO.bucle}</button></div>
      <select id="r-lista" aria-label="Elegir canción"><option value="">Automática según el juego</option>
        ${grupos.map((g) => `<optgroup label="${g}">${MUS.PISTAS.filter(([x]) => x === g).map(([, n, t]) => `<option value="${n}" ${e.manual && e.sonando === n ? "selected" : ""}>${esc(t)}</option>`).join("")}</optgroup>`).join("")}</select>`;
    m.querySelector("#r-vol").oninput = (e2) => ponerVolumen(+e2.target.value);
    m.querySelector("#r-sig").onclick = () => MUS.siguiente(1);
    const alternar = () => {
      CONFIG.mudo = !CONFIG.mudo;
      if (!CONFIG.mudo && CONFIG.vol === 0) { CONFIG.vol = 0.3; MUS.volumen(0.3); volHead.value = 0.3; const r = document.getElementById("r-vol"); if (r) { r.value = 0.3; document.getElementById("r-pct").textContent = "30%"; } }
      guardarConfig(); MUS.silenciar(CONFIG.mudo); pintarSonido(); pintar();
    };
    m.querySelector("#r-play").onclick = alternar;
    m.querySelector("#r-mute").onclick = alternar;
    m.querySelector("#r-azar").onclick = () => MUS.modoAleatorio(!MUS.modos().aleatorio);
    m.querySelector("#r-bucle").onclick = () => MUS.modoBucle(!MUS.modos().bucle);
    m.querySelector("#r-ant").onclick = () => MUS.siguiente(-1);
    m.querySelector("#r-lista").onchange = (e2) => { if (e2.target.value) MUS.elegir(e2.target.value); else MUS.automatico(); };
  };
  pintar();
  MUS.enCambio(() => { if (document.body.contains(m)) pintar(); });
  document.body.appendChild(m);
  m.onclick = (e) => e.stopPropagation();
};
MUS.configurar({ volumen: CONFIG.vol, silencio: !!CONFIG.mudo });
pintarSonido();
export function cerrarMenus() { document.querySelectorAll(".menu-flot").forEach((x) => x.remove()); }
document.addEventListener("click", cerrarMenus);
pintarBandera();
// Clic con rueda, Ctrl o Shift en links internos: el navegador los abre en otra pestaña
const clicNormal = (e) => !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button);
document.getElementById("ver-creditos").onclick = async (e) => {
  if (!clicNormal(e)) return;
  e.preventDefault();
  if (sePierde() && !(await confirmar("¿Ver los créditos? Se pierde la partida en curso."))) return;
  ir("credits");
};
for (const [id, r] of [["ver-terminos", "terms"], ["ver-privacidad", "privacy"]]) document.getElementById(id).onclick = async (e) => {
  if (!clicNormal(e)) return;
  e.preventDefault();
  if (sePierde() && !(await confirmar("¿Salir? Se pierde la partida en curso."))) return;
  ir(r);
};
document.getElementById("ir-inicio").onclick = async (e) => {
  if (!clicNormal(e)) return;
  e.preventDefault();
  if (sePierde() && !(await confirmar("¿Salir al inicio? Se pierde la partida en curso."))) return;
  inicio();
};
