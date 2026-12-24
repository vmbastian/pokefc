// Arranque de Poké FC. Carga los datos, abre la ruta pedida y conecta la cuenta.
// El resto vive en js/ui (piezas comunes), js/modos (cada modo de juego) y js/paginas (lo que no es partido).
import { cargarIdioma, vigilar as vigilarIdioma } from "./i18n.js?v=202612241745";
import { ballAlAzar, cargando, favicon, logoHTML } from "./balls.js?v=202612241745";
import * as COL from "./coleccion.js?v=202612241745";
import * as NUBE from "./nube.js?v=202612241745";
import { urlEntrenador } from "./equipos.js?v=202612241745";
import { activarRetratos, cargarRetratos } from "./retratos.js?v=202612241745";
import { inicio, pintarBuscando, pintarConectados } from "./paginas/inicio.js?v=202612241745";
import { abrirRuta, ir, modulo, pantalla } from "./rutas.js?v=202612241745";
import { cargarDatos, CONFIG, ESTADO, guardarConfig, PRIMERA_VEZ } from "./ui/comun.js?v=202612241745";
import { bienvenida } from "./ui/guia.js?v=202612241745";
import { menuEntrar, pedirNick, pintarAvatar } from "./ui/sesion.js?v=202612241745";
// Estos módulos se activan solos al cargar (tema, barra de arriba, fichas flotantes, insignias y botones de compartir)
import "./ui/tema.js?v=202612241745";
import "./ui/cabecera.js?v=202612241745";
import "./ui/fichas.js?v=202612241745";
import "./ui/partido.js?v=202612241745";
import "./ui/social.js?v=202612241745";

(async () => {
  try { await cargarIdioma(CONFIG.idioma); vigilarIdioma(); } catch (e) { console.log("idioma", e); }
  favicon();
  document.getElementById("logo-head").innerHTML = logoHTML(ballAlAzar());
  pantalla("");
  const pantallaCarga = cargando({ ms: 60000, k: "poke" });
  const minimo = new Promise((r) => setTimeout(r, 1500));
  try {
    activarRetratos(CONFIG.retratos);
    const [datos] = await Promise.all([fetch("data/pokemon.json?v=202612241745").then((r) => r.json()), cargarRetratos()]);
    await minimo; pantallaCarga.cerrar();
    cargarDatos(datos);
    // El inicio queda siempre como primer paso del historial, aunque se entre directo a /daycup
    const viejaSala = (location.hash.match(/^#sala=([A-Z0-9]{5})$/) || [])[1];
    ESTADO.rutaInicial = viejaSala ? `room/${viejaSala}` : decodeURIComponent(location.pathname).replace(/^\/+|\/+$/g, "");
    history.replaceState({ r: "", n: 0 }, "", "/" + (viejaSala ? "" : location.hash));
    inicio();
    if (ESTADO.rutaInicial && !/^(room\/|live\/[A-Z0-9]{5}$|account$|friends$)/.test(ESTADO.rutaInicial)) ir(ESTADO.rutaInicial);
    else if (!ESTADO.rutaInicial && PRIMERA_VEZ && !CONFIG.guia && !location.hash) bienvenida();
  } catch (e) {
    pantallaCarga.cerrar();
    pantalla(`<div class="aviso">No se pudieron cargar los datos. Recarga la página.</div>`);
    return;
  }
  // Cuentas (solo si Firebase está configurado)
  const cuenta = document.getElementById("cuenta");
  let subida = null;
  COL.enGuardar((c) => {
    if (!NUBE.usuario()) return;
    clearTimeout(subida);
    subida = setTimeout(() => NUBE.subirColeccion(c).catch(() => {}), 1500);
  });
  // Sala (/room/CODIGO) y cuenta: se abren cuando la sesión esté lista
  if (/^(room\/|live\/[A-Z0-9]{5}$|account$|friends$)/.test(ESTADO.rutaInicial)) {
    let intentos = 0;
    const abrir = () => { if (NUBE.sesion() || ++intentos >= 20) ir(ESTADO.rutaInicial); else setTimeout(abrir, 300); };
    setTimeout(abrir, 600);
  }
  // Los links a Discord pasan por el Worker para entrar al servidor con roles (idioma, jugador y rango)
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.('a[href^="https://discord.gg/"]');
    if (!a || !NUBE.UNIRSE_LISTO || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault();
    const l = (document.documentElement.lang || "es").slice(0, 2);
    NUBE.unirseDiscord(["es", "en", "pt"].includes(l) ? l : "es").catch(() => window.open(a.href, "pfc_discord"));
  });
  // Vuelta del inicio de sesión con X o Discord (el token viene en el # y no sale del navegador)
  let vueltaLogin = null;
  if (location.hash.startsWith("#login=")) {
    try { vueltaLogin = JSON.parse(decodeURIComponent(location.hash.slice(7))); } catch (e) { /* nada */ }
    history.replaceState(null, "", location.pathname + location.search);
  }
  try {
    // Los demás ven siempre tu entrenador. Ya no se elige la foto de Google, Discord o X (2026-12-07).
    NUBE.fijarFoto(() => ({ foto: "", dt: urlEntrenador(CONFIG.entrenador || "red") }));
    await NUBE.iniciarNube(async (u) => {
      if (u && document.getElementById("d-pide-cuenta")) abrirRuta(history.state?.r || "duel");
      if (!u) {
        cuenta.innerHTML = `<button class="btn acento" id="entrar">Iniciar sesión</button>`;
        cuenta.querySelector("#entrar").onclick = menuEntrar;
        return;
      }
      pintarAvatar();
      try {
        const perfil = await NUBE.bajarPerfil();
        if (perfil.avatar && perfil.avatar !== CONFIG.entrenador) { CONFIG.entrenador = perfil.avatar; guardarConfig(); pintarAvatar(); }
        else if (!perfil.avatar) NUBE.guardarPerfil({ avatar: CONFIG.entrenador || "red" }).catch(() => {});
        if (!perfil.nick) pedirNick();
        if (NUBE.conGoogle() && !perfil.enlaces?.google) NUBE.guardarPerfil({ enlaces: { google: true } }).catch(() => {});
      } catch (e) { /* nada */ }
      try {
        const nube = await NUBE.bajarColeccion();
        const junta = COL.fusionar(COL.cargar(), nube);
        COL.guardar(junta);
      } catch (e) { /* sin conexión: se sincroniza la próxima vez */ }
    });
    NUBE.presencia(); pintarConectados(); pintarBuscando();   // conectados y quién busca partido, en el inicio
    if (vueltaLogin?.t) {
      await NUBE.entrarConToken(vueltaLogin).catch((e) => alert("No se pudo iniciar sesión. " + (e.code || "")));
      if (vueltaLogin.enl) modulo("paginas/cuenta.js").then((m) => m.miCuenta());
      let volver = null;
      try { volver = sessionStorage.getItem("pfc_volver"); sessionStorage.removeItem("pfc_volver"); } catch (e) { /* nada */ }
      if (!vueltaLogin.enl && volver && volver !== "/") ir(volver.replace(/^\/+/, ""));
    }
    else if (vueltaLogin?.error && vueltaLogin.error !== "cancelado") alert("No se pudo iniciar sesión. " + vueltaLogin.error);
  } catch (e) { /* Firebase no disponible: el juego sigue sin cuentas */ }
})();
