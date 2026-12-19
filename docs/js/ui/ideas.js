// Buzón de ideas. Al terminar un partido sale un botón abajo a la derecha para dejar una idea para mejorar Poké FC.
// Se guarda en Firestore (ideas/{día}_{uid}_{n}) sin nombre ni cuenta. Una revisión diaria las junta y elige qué mejorar.
// Hasta 3 por día. Se va solo al cambiar de pantalla (pantalla() en rutas.js lo quita).
import { NOVEDADES } from "../novedades.js?v=202612192356";
import { idioma } from "../i18n.js?v=202612192356";
import { esc, ESTADO } from "./comun.js?v=202612192356";

const MAX_DIA = 3, CLAVE = "pfc_ideas";
const hoy = () => Math.floor(Date.now() / 86400000);
const enviadas = () => {
  try { const d = JSON.parse(localStorage.getItem(CLAVE) || "{}"); return d.dia === hoy() ? d.n : 0; } catch (e) { return 0; }
};
const anotar = (n) => { try { localStorage.setItem(CLAVE, JSON.stringify({ dia: hoy(), n })); } catch (e) {} };
let cerradoHoy = false;   // con la × no vuelve a salir en esta visita

export const quitarBuzon = () => document.getElementById("buzon")?.remove();

export async function mostrarBuzon() {
  if (cerradoHoy || enviadas() >= MAX_DIA || document.getElementById("buzon")) return;
  const NUBE = await import("../nube.js?v=202612192356");
  if (!NUBE.nubeLista()) return;
  const el = document.createElement("div");
  el.id = "buzon"; el.className = "buzon";
  el.innerHTML = `<button class="buzon-chip" type="button" aria-expanded="false">💡 <span>¿Una idea para mejorar?</span></button>
    <button class="buzon-x" type="button" aria-label="Cerrar">×</button>
    <form class="buzon-caja" hidden>
      <b>¿Qué mejorarías de Poké FC?</b>
      <textarea maxlength="400" rows="4" placeholder="Un modo, un Pokémon, algo que molesta…" required></textarea>
      <small class="buzon-nota">Las leemos todas una vez al día. No pongas datos personales.</small>
      <div class="buzon-fila"><span class="buzon-cuenta">0/400</span><button class="btn acento" type="submit">Enviar</button></div>
    </form>`;
  document.body.appendChild(el);
  const chip = el.querySelector(".buzon-chip"), caja = el.querySelector(".buzon-caja"), ta = el.querySelector("textarea");
  const abrir = (si) => { caja.hidden = !si; chip.hidden = si; chip.setAttribute("aria-expanded", si); if (si) ta.focus(); };
  chip.onclick = () => abrir(true);
  el.querySelector(".buzon-x").onclick = () => { if (!caja.hidden && ta.value.trim()) abrir(false); else { cerradoHoy = true; quitarBuzon(); } };
  ta.oninput = () => { el.querySelector(".buzon-cuenta").textContent = `${ta.value.length}/400`; };
  ta.onkeydown = (e) => { if (e.key === "Escape") abrir(false); };
  caja.onsubmit = async (e) => {
    e.preventDefault();
    const texto = ta.value.trim().replace(/\s+/g, " ");
    if (texto.length < 4) return;
    const btn = caja.querySelector("[type=submit]");
    btn.disabled = true;
    try {
      const n = enviadas();
      await NUBE.enviarIdea(texto, {
        n, modo: String(ESTADO.modoActual || location.pathname.split("/")[1] || "inicio").slice(0, 20),
        idioma: idioma(), version: NOVEDADES.find((v) => v.version)?.version || "",
      });
      anotar(n + 1);
      caja.innerHTML = `<b>¡Gracias! 💚</b><small class="buzon-nota">Tu idea entra en la revisión de mañana.</small>`;
      setTimeout(quitarBuzon, 3500);
    } catch (err) {
      console.log("idea", err);
      btn.disabled = false;
      caja.querySelector(".buzon-nota").innerHTML = `${esc("No se pudo enviar. Prueba de nuevo en un rato.")}`;
    }
  };
}
