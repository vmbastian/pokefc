// Tema claro y oscuro.
import { BASE, CONFIG, ESTADO, guardarConfig } from "./comun.js?v=202612102346";

// ---------- Tema claro / oscuro ----------
// Por defecto sigue al sistema. El botón sol/luna fija uno; en Ajustes se puede volver a "Sistema".
const oscuroSistema = matchMedia("(prefers-color-scheme: dark)");
const temaEfectivo = () => CONFIG.tema === "claro" || CONFIG.tema === "oscuro" ? CONFIG.tema : oscuroSistema.matches ? "oscuro" : "claro";
export function aplicarTema() {
  if (ESTADO.temaRanked) document.documentElement.dataset.tema = "oscuro";
  else if (CONFIG.tema === "claro" || CONFIG.tema === "oscuro") document.documentElement.dataset.tema = CONFIG.tema;
  else delete document.documentElement.dataset.tema;
  document.documentElement.classList.toggle("rk-forzado", ESTADO.temaRanked);
  const b = document.getElementById("ir-tema");
  // Guiño: el botón muestra el modo actual. Lunatone de noche, Solrock de día.
  const oscuro = ESTADO.temaRanked || temaEfectivo() === "oscuro";
  document.documentElement.classList.toggle("oscuro", oscuro);
  if (b) b.innerHTML = `<img src="${BASE}${oscuro ? 337 : 338}.png" alt="${oscuro ? "Lunatone" : "Solrock"}">`;
  if (b) b.title = oscuro ? "Modo oscuro (Lunatone). Toca para pasar a claro" : "Modo claro (Solrock). Toca para pasar a oscuro";
}
oscuroSistema.addEventListener?.("change", aplicarTema);
document.getElementById("ir-tema").onclick = () => { CONFIG.tema = temaEfectivo() === "oscuro" ? "claro" : "oscuro"; guardarConfig(); aplicarTema(); };
aplicarTema();
