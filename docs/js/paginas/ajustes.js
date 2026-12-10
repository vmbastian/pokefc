// Ajustes (/settings).
import { activarRetratos, retrato } from "../retratos.js?v=202612102016";
import { pantalla } from "../rutas.js?v=202612102016";
import { $$, CONFIG, esc, ESTILOS, guardarConfig, img, POOL, POR_ID, RUTAS } from "../ui/comun.js?v=202612102016";
import { activarSelectorAvatar, selectorAvatarHTML } from "../ui/sesion.js?v=202612102016";
import { aplicarTema } from "../ui/tema.js?v=202612102016";

// ---------- Ajustes ----------
export function ajustes() {
  const muestra = [25, 6, 94].map((i) => POR_ID.get(i)).filter(Boolean);
  pantalla(`<h2>Ajustes</h2>
    <h3>Estilo de sprite</h3><p class="sub">Los estilos con ⚠ no tienen a todos los Pokémon. Los que falten se ven con un estilo de respaldo.</p>
    <div class="estilos">${Object.entries(RUTAS).map(([k, r]) => {
      // Cuántos Pokémon del juego tiene este estilo. Si faltan, una advertencia chica.
      const i = ESTILOS.indexOf(k), faltan = POOL.filter((p) => !p.sp.includes(i)).length;
      const aviso = faltan ? `<em class="falta-estilo" title="A ${faltan} Pokémon les falta este sprite y se ven con un estilo de respaldo">⚠ Faltan ${faltan}</em>` : `<em class="completo-estilo" title="Tiene a todos los Pokémon">✓ Todos</em>`;
      return `<button class="estilo ${CONFIG.estilo === k ? "on" : ""} ${faltan ? "incompleto" : ""}" data-e="${k}">
      <div class="muestras">${muestra.map((p) => img(p, "", k)).join("")}</div><span>${r[3]}</span>${aviso}</button>`;
    }).join("")}</div>
    <h3 style="margin-top:18px">Retratos de Mundo Misterioso</h3><p class="sub">Las caras de los Pokémon en el relato, la figura y las notas del partido. Cambian según lo que pase.</p>
    <div class="fila ret-ajuste"><span class="ret-muestra">${muestra.map((p, i) => retrato(p, ["Joyous", "Determined", "Sad"][i], "", true)).join("")}</span>
      ${[[true, "Sí"], [false, "No"]].map(([k, t]) => `<button class="btn ${CONFIG.retratos === k ? "acento" : "sec"}" data-ret="${k}">${t}</button>`).join("")}</div>
    <h3 style="margin-top:18px">Tu club</h3><p class="sub">El nombre que viene puesto en cada draft. Igual lo puedes cambiar en cada partida.</p>
    <div class="fila" style="flex-wrap:nowrap;max-width:520px"><input type="text" id="nom-club" maxlength="22" value="${esc(CONFIG.club || "Atlético Paleta")}"><button class="btn acento" id="guardar-club">Guardar</button></div>
    <p class="sub" id="club-ok" style="margin:6px 0 0"></p>
    <h3 style="margin-top:18px">Tu entrenador</h3><p class="sub">Aparece en tu banca como director técnico.</p>
    ${selectorAvatarHTML(CONFIG.entrenador || "red")}
    <h3 style="margin-top:18px">Tema</h3>
    <div class="fila">${[["auto", "Sistema"], ["claro", "☀️ Claro"], ["oscuro", "🌙 Oscuro"]].map(([k, t]) => `<button class="btn ${(CONFIG.tema || "auto") === k ? "acento" : "sec"}" data-tema="${k}">${t}</button>`).join("")}</div>
    <h3 style="margin-top:18px">Relato</h3>
    <div class="fila">${[["completo", "Completo, minuto a minuto"], ["resumen", "Resumen"], ["goles", "Solo goles"]].map(([k, t]) => `<button class="btn ${CONFIG.detalle === k ? "acento" : "sec"}" data-d="${k}">${t}</button>`).join("")}</div>
    <h3 style="margin-top:18px">Velocidad del relato</h3>
    <div class="fila">${[[1, "Normal"], [2, "Rápida"], [4, "Muy rápida"]].map(([k, t]) => `<button class="btn ${CONFIG.velocidad === k ? "acento" : "sec"}" data-v="${k}">${t}</button>`).join("")}</div>`);
  $$("[data-e]").forEach((b) => (b.onclick = () => { CONFIG.estilo = b.dataset.e; guardarConfig(); ajustes(); }));
  $$("[data-ret]").forEach((b) => (b.onclick = () => { CONFIG.retratos = b.dataset.ret === "true"; activarRetratos(CONFIG.retratos); guardarConfig(); ajustes(); }));
  activarSelectorAvatar();
  $$("[data-d]").forEach((b) => (b.onclick = () => { CONFIG.detalle = b.dataset.d; guardarConfig(); ajustes(); }));
  $$("[data-tema]").forEach((b) => (b.onclick = () => { CONFIG.tema = b.dataset.tema; guardarConfig(); aplicarTema(); ajustes(); }));
  $$("[data-v]").forEach((b) => (b.onclick = () => { CONFIG.velocidad = +b.dataset.v; guardarConfig(); ajustes(); }));
}
