// Mi cuenta (/account).
import * as NUBE from "../nube.js?v=202612100322";
import { urlEntrenador } from "../equipos.js?v=202612100322";
import { pantalla } from "../rutas.js?v=202612100322";
import { $, $$, CONFIG, esc, imgEntrenador } from "../ui/comun.js?v=202612100322";
import { activarSelectorAvatar, menuEntrar, nickInvalido, pintarColores, selectorAvatarHTML } from "../ui/sesion.js?v=202612100322";
import { inicio } from "./inicio.js?v=202612100322";

export async function miCuenta() {
  const u = NUBE.usuario();
  if (!u) { menuEntrar(); return; }
  let perfil = {};
  try { perfil = await NUBE.bajarPerfil(); } catch (e) { /* sin conexión */ }
  const enl = perfil.enlaces || {};
  const google = NUBE.conGoogle() || enl.google, x = enl.x || u.uid.startsWith("x:"), discord = enl.discord || u.uid.startsWith("discord:");
  const fila = (clase, nombre, listo, accion, pronto = false) => `<div class="enlace">
    <span class="logo-red ${clase}">${nombre}</span>
    ${listo ? `<span class="chip ok">✓ Enlazada</span>` : pronto ? `<span class="chip">Pronto</span>` : `<button class="btn sec" data-enlazar="${accion}">Enlazar</button>`}</div>`;
  const av = CONFIG.entrenador || "red";
  pantalla(`<h2>Mi cuenta</h2>
    <div class="carta cuenta-carta">
      <div class="cuenta-cabeza">${imgEntrenador(av, 'class="avatar-grande"')}
        <div style="flex:1;min-width:0"><label for="nom-ent">Nombre de entrenador</label>
          <div class="fila" style="flex-wrap:nowrap"><input type="text" id="nom-ent" maxlength="20" value="${esc(u.displayName || "")}">
          <button class="btn acento" id="guardar-nom">Guardar</button></div>
          <p class="sub" id="nom-aviso" style="margin:6px 0 0">Es el nombre que sale en el ranking.</p></div></div>
      <h3 style="margin-top:18px">Tu club</h3><p class="sub">El nombre que viene puesto en cada draft. Igual lo puedes cambiar en cada partida.</p>
    <div class="fila" style="flex-wrap:nowrap;max-width:520px"><input type="text" id="nom-club" maxlength="22" value="${esc(CONFIG.club || "Atlético Paleta")}"><button class="btn acento" id="guardar-club">Guardar</button></div>
    <p class="sub" id="club-ok" style="margin:6px 0 0"></p>
    <h3 style="margin-top:18px">💬 Nombre de color</h3>
    <p class="sub">Recompensa por estar en el Discord de Poké FC. Tu nombre sale de este color en el Torneo LIVE y en los rankings.</p>
    <div class="color-elige" id="color-elige"></div>
    <p class="sub" id="color-msg" style="margin:6px 0 0"></p>
    <h3 style="margin-top:18px">Cuentas enlazadas</h3>
      <p class="sub">Entra con cualquiera de ellas y llegas al mismo perfil, con tu colección.</p>
      ${fila("google", "Google", google, "google")}
      ${fila("x", "X", x, "x")}
      ${fila("discord", "Discord", discord, "discord", !NUBE.PROVEEDORES_LISTOS.discord)}
    </div>
    <h3 style="margin-top:18px">Tu avatar</h3><p class="sub">Sale arriba, en tu banca como DT y en el ranking.</p>
    ${selectorAvatarHTML(av)}
    <div class="fila" style="margin-top:18px"><button class="btn sec" id="salir">Cerrar sesión</button></div>`);
  $("#guardar-nom").onclick = async () => {
    const n = $("#nom-ent").value.trim().replace(/\s+/g, " ").slice(0, 20);
    const malo = nickInvalido(n);
    $("#nom-aviso").textContent = malo || "Es el nombre que sale en el ranking.";
    if (malo) return;
    try { await NUBE.cambiarNombre(n); $("#guardar-nom").textContent = "✓ Guardado"; } catch (e) { alert("No se pudo guardar el nombre."); }
  };
  activarSelectorAvatar(() => { const g = $(".avatar-grande"); if (g) g.src = urlEntrenador(CONFIG.entrenador); });
  $$("[data-enlazar]").forEach((b) => (b.onclick = async () => {
    const p = b.dataset.enlazar;
    if (p === "google") {
      try { await NUBE.enlazarGoogle(); miCuenta(); }
      catch (e) {
        alert(e.code === "auth/credential-already-in-use" ? "Esa cuenta de Google ya tiene su propio perfil en Poké FC." : "No se pudo enlazar Google.");
      }
    } else NUBE.enlazarCon(p);
  }));
  $("#salir").onclick = async () => { await NUBE.salir(); inicio(); };
  pintarColores(u);
}
