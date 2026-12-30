// Iniciar sesión, nick, avatar y nombres de jugadores.
import { esGrosero } from "../filtro.js?v=202612301451";
import * as NUBE from "../nube.js?v=202612301451";
import { AVATARES } from "../avatares.js?v=202612301451";
import { artistaDe, encuadre, ENTRENADORES } from "../equipos.js?v=202612301451";
import { inicio } from "../paginas/inicio.js?v=202612301451";
import { ir } from "../rutas.js?v=202612301451";
import { cerrarMenus, DISCORD } from "./cabecera.js?v=202612301451";
import { $, $$, CONFIG, confirmar, esc, guardarConfig, imgEntrenador, nombreAvatar, sePierde } from "./comun.js?v=202612301451";
import { soloEntrenador } from "./social.js?v=202612301451";

// Foto de un jugador en la sala. Su entrenador, o la foto de su cuenta si la eligió en Mi cuenta
// Nombre de una persona. El del creador del juego sale de otro color.
// Nombre de un jugador. El creador lleva su degradado y quien está en el Discord puede llevar un color plano.
// Los devs pueden elegir otro degradado o un color plano. Sin elección llevan el degradado aurora.
// El equipo del Discord (🛠️ Dev y 🟨 Árbitro) también lleva el degradado, según sus roles.
export const nomJ = (nombre, uid) => {
  const c = NUBE.colorDe(uid), rol = NUBE.rolEquipo(uid);
  if (rol) {
    const t = rol === "dev" ? "Creador de Poké FC" : "Árbitro de Poké FC";
    return NUBE.COLORES_NOMBRE.includes(c) ? `<span class="nombre-color nc-${c}" title="${t}">${esc(nombre)}</span>`
      : `<span class="nombre-dev ${c ? `nd-${c}` : ""}" title="${t}">${esc(nombre)}</span>`;
  }
  return NUBE.COLORES_NOMBRE.includes(c) ? `<span class="nombre-color nc-${c}" title="Miembro del Discord">${esc(nombre)}</span>` : esc(nombre);
};
export const fotoJugador = (j) => j.foto ? `<img src="${esc(soloEntrenador(j.foto))}" alt="${esc(j.nombre)}" title="${esc(j.nombre)}" referrerpolicy="no-referrer" class="tl-foto">`
  : j.dt ? `<img src="${esc(j.dt)}" alt="${esc(j.nombre)}" title="${esc(j.nombre)}" class="tl-foto dt">` : `<span class="tl-ini" title="${esc(j.nombre)}">${esc((j.nombre || "?")[0])}</span>`;

// ---------- Iniciar sesión ----------
export function menuEntrar() {
  const o = document.createElement("div");
  o.className = "modal";
  o.innerHTML = `<div class="carta entrar-caja" role="dialog" aria-label="Iniciar sesión"><h3>Iniciar sesión</h3>
    <p class="sub">Guarda tu colección en la nube y entra al ranking de la Copa del día.</p>
    <button class="btn-red google" id="e-google">Continuar con Google</button>
    <button class="btn-red x" data-prov="x" ${NUBE.PROVEEDORES_LISTOS.x ? "" : "disabled"}>Continuar con X${NUBE.PROVEEDORES_LISTOS.x ? "" : " <small>pronto</small>"}</button>
    <button class="btn-red discord" data-prov="discord" ${NUBE.PROVEEDORES_LISTOS.discord ? "" : "disabled"}>Continuar con Discord${NUBE.PROVEEDORES_LISTOS.discord ? "" : " <small>pronto</small>"}</button>
    <button class="btn sec" id="e-cerrar" style="margin-top:6px">Cancelar</button></div>`;
  document.body.appendChild(o);
  const cerrar = () => o.remove();
  o.onclick = (e) => { if (e.target === o) cerrar(); };
  o.querySelector("#e-cerrar").onclick = cerrar;
  o.querySelectorAll("[data-prov]").forEach((b) => (b.onclick = () => NUBE.entrarCon(b.dataset.prov)));
  o.querySelector("#e-google").onclick = () => { cerrar(); NUBE.entrar().catch(() => alert("No se pudo iniciar sesión.")); };
}

// Nick. Al entrar por primera vez se pide, en vez de dejar el nombre de Google, Discord o X.
// perfil.nick marca que ya lo eligió (lo pone NUBE.cambiarNombre, también desde Mi cuenta).
export function nickInvalido(n) {
  if (n.length < 2) return "Tu nick necesita al menos 2 letras.";
  if (esGrosero(n)) return "Ese nick no se puede usar. Prueba con otro.";
  return "";
}
export function pedirNick() {
  if (document.getElementById("pide-nick")) return;
  const o = document.createElement("div");
  o.className = "modal"; o.id = "pide-nick";
  o.innerHTML = `<form class="carta entrar-caja nick-caja" role="dialog" aria-label="Elige tu nick">
    ${imgEntrenador(CONFIG.entrenador || "red", 'class="avatar-medio"')}
    <h3>Elige tu nick</h3>
    <p class="sub">Es el nombre que ven los demás en el Torneo LIVE, los duelos y el ranking. Lo puedes cambiar después en Mi cuenta.</p>
    <input type="text" id="nick-ent" maxlength="20" autocomplete="nickname" placeholder="Tu nick" value="${esc(CONFIG.nombreInvitado || "")}">
    <p class="sub nick-aviso" id="nick-aviso"></p>
    <button class="btn acento" type="submit">Listo</button></form>`;
  document.body.appendChild(o);
  const ent = o.querySelector("#nick-ent"), aviso = o.querySelector("#nick-aviso"), boton = o.querySelector("button");
  setTimeout(() => ent.focus(), 50);
  o.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const n = ent.value.trim().replace(/\s+/g, " ").slice(0, 20), malo = nickInvalido(n);
    aviso.textContent = malo;
    if (malo) return;
    boton.disabled = true;
    try {
      await NUBE.cambiarNombre(n);
      o.remove();
      if ($("#nom-ent")) $("#nom-ent").value = n;
    } catch (err) { boton.disabled = false; aviso.textContent = "No se pudo guardar. Intenta de nuevo."; }
  };
}
export function selectorAvatarHTML(av) {
  // Al pasar el mouse sale quién lo dibujó (o que es un sprite oficial de los juegos)
  const caja = (k) => { const ar = artistaDe(k);
    return `<button class="estilo ${av === k ? "on" : ""}" data-t="${k}" title="${ar ? `by ${esc(ar)}` : "Sprite de los juegos de Pokémon"}"><div class="muestras">${imgEntrenador(k, 'loading="lazy"')}</div><span>${esc(nombreAvatar(k))}</span>${ar ? `<small class="by-av">by ${esc(ar)}</small>` : ""}</button>`; };
  // La lista completa va plegada para que lo de abajo (tema, relato) no quede a miles de píxeles. Se abre sola si tu avatar está ahí.
  const abierta = !ENTRENADORES.some(([k]) => k === av);
  return `<div class="estilos">${ENTRENADORES.map(([k]) => caja(k)).join("")}</div>
    <details class="todos-det" ${abierta ? "open" : ""}><summary><h3>Todos los entrenadores <small class="sub">(${AVATARES.length})</small></h3></summary>
    <input type="search" id="buscar-av" placeholder="Buscar, por ejemplo cynthia, misty o scientist" style="margin-bottom:10px">
    <div class="estilos todos-av">${AVATARES.map((k) => caja(k)).join("")}</div></details>`;
}
export function activarSelectorAvatar(alElegir) {
  $$("[data-t]").forEach((b) => (b.onclick = () => {
    CONFIG.entrenador = b.dataset.t; guardarConfig(); pintarAvatar();
    if (NUBE.usuario()) NUBE.guardarPerfil({ avatar: b.dataset.t }).catch(() => {});
    $$("[data-t]").forEach((x) => x.classList.toggle("on", x.dataset.t === b.dataset.t));
    if (alElegir) alElegir();
  }));
  const q = $("#buscar-av");
  if (q) q.oninput = () => { const t = q.value.trim().toLowerCase(); $$(".todos-av [data-t]").forEach((b) => (b.style.display = !t || b.dataset.t.includes(t) ? "" : "none")); };
}

// ---------- Mi cuenta ----------
export function pintarAvatar() {
  const c = document.getElementById("cuenta"), u = NUBE.usuario();
  if (!u) return;
  c.innerHTML = `<button class="avatar-btn" id="mi-cuenta" title="Mi cuenta" aria-label="Mi cuenta">${imgEntrenador(CONFIG.entrenador || "red", `style="${encuadre(CONFIG.entrenador || "red")}"`)}</button>`;
  c.querySelector("#mi-cuenta").onclick = (ev) => { ev.stopPropagation(); menuPerfil(); };
}

// Desplegable del perfil: nombre, cuentas enlazadas y salir
async function menuPerfil() {
  const viejo = document.getElementById("menu-perfil");
  if (viejo) { viejo.remove(); return; }
  cerrarMenus();
  const u = NUBE.usuario(); if (!u) return;
  const m = document.createElement("div");
  m.id = "menu-perfil"; m.className = "menu-flot perfil";
  m.onclick = (e) => e.stopPropagation();
  document.body.appendChild(m);
  let enl = {};
  const pintar = () => {
    const google = NUBE.conGoogle() || enl.google, x = enl.x || u.uid.startsWith("x:"), discord = enl.discord || u.uid.startsWith("discord:");
    const fila = (clase, nombre, listo, k, pronto = false) => `<div class="enlace"><span class="logo-red ${clase}">${nombre}</span>
      ${listo ? `<span class="chip ok">✓</span>` : pronto ? `<span class="chip">Pronto</span>` : `<button class="btn sec" data-enlazar="${k}">Enlazar</button>`}</div>`;
    m.innerHTML = `<div class="perfil-cabeza">${imgEntrenador(CONFIG.entrenador || "red", 'class="avatar-medio"')}<div><b>${nomJ(u.displayName || "Entrenador", u.uid)}</b><small>Tu perfil</small></div></div>
      ${fila("google", "Google", google, "google")}${fila("x", "X", x, "x")}${fila("discord", "Discord", discord, "discord", !NUBE.PROVEEDORES_LISTOS.discord)}
      <button class="btn sec" id="p-editar">Editar nombre y avatar</button>
      <button class="btn sec" id="p-salir">Cerrar sesión</button>`;
    m.querySelectorAll("[data-enlazar]").forEach((b) => (b.onclick = async () => {
      if (b.dataset.enlazar === "google") {
        try { await NUBE.enlazarGoogle(); enl.google = true; pintar(); }
        catch (e) { alert(e.code === "auth/credential-already-in-use" ? "Esa cuenta de Google ya tiene su propio perfil en Poké FC." : "No se pudo enlazar Google."); }
      } else NUBE.enlazarCon(b.dataset.enlazar);
    }));
    m.querySelector("#p-editar").onclick = async () => {
      if (sePierde() && !(await confirmar("¿Ir a tu perfil? Se pierde la partida en curso."))) return;
      m.remove(); ir("account");
    };
    m.querySelector("#p-salir").onclick = async () => { m.remove(); await NUBE.salir(); inicio(); };
  };
  pintar();
  try { enl = (await NUBE.bajarPerfil()).enlaces || {}; if (document.body.contains(m)) pintar(); } catch (e) { /* sin conexión */ }
}
// Elegir el nombre de color. El Worker revisa que la persona esté en el Discord antes de guardarlo.
export async function pintarColores(u) {
  const caja = $("#color-elige"), msg = $("#color-msg");
  if (!caja) return;
  await Promise.all([NUBE.cargarColores(), NUBE.revisarDevs([u.uid])]);
  const dev = !!NUBE.rolEquipo(u.uid);   // dev o árbitro, puede elegir degradados
  const punto = (c, actual) => `<button class="color-punto ${!c ? "sin" : NUBE.DEGRADADOS_DEV.includes(c) ? `dg nd-${c}` : `nc-${c}`} ${c === actual ? "on" : ""}" data-color="${c}" title="${c ? c[0].toUpperCase() + c.slice(1) : "Sin color"}" aria-label="${c || "Sin color"}"></button>`;
  const pintar = () => {
    const actual = NUBE.colorDe(u.uid);
    caja.innerHTML = `<span class="color-vista">${nomJ(u.displayName || "Entrenador", u.uid)}</span>
      <div class="color-puntos">${["", ...NUBE.COLORES_NOMBRE].map((c) => punto(c, actual)).join("")}${dev ? `<span class="color-sep"></span>${NUBE.DEGRADADOS_DEV.map((c) => punto(c, actual)).join("")}` : ""}</div>`;
    caja.querySelectorAll("[data-color]").forEach((b) => (b.onclick = async () => {
      const c = b.dataset.color;
      if (c === NUBE.colorDe(u.uid)) return;
      msg.textContent = "Revisando…";
      try {
        const r = await NUBE.elegirColor(c);
        if (r.ok) { msg.textContent = c ? "✓ Listo. Así te ven los demás." : "Volviste al color normal."; pintar(); return; }
        msg.innerHTML = `${r.falta === "unirse" ? "Primero entra al Discord de Poké FC." : "Entra al Discord desde aquí para que reconozcamos tu cuenta."} <a href="${DISCORD}" target="_blank" rel="noopener">Entrar al Discord</a>. Después vuelve y elige tu color.`;
      } catch (e) { msg.textContent = "No se pudo guardar el color. Inténtalo de nuevo."; }
    }));
  };
  pintar();
}
