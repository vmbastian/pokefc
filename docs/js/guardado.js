// Partida guardada. Se guarda en el navegador y, con la cuenta iniciada, también en la nube,
// para poder recargar o seguir en otro dispositivo. Dura 48 horas.
import * as NUBE from "./nube.js?v=202612061701";

const CLAVE = "pfc_partida";
const DURACION = 48 * 3600 * 1000;
let subida = null;

export const clonar = (x) => JSON.parse(JSON.stringify(x));

export function guardar(modo, datos) {
  const p = { v: 1, modo, ts: Date.now(), datos: clonar(datos) };
  try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch (e) { /* sin espacio */ }
  clearTimeout(subida);
  subida = setTimeout(() => NUBE.guardarPartida(p).catch(() => {}), 800);
}

export function borrar() {
  try { localStorage.removeItem(CLAVE); } catch (e) { /* nada */ }
  clearTimeout(subida);
  NUBE.guardarPartida(null).catch(() => {});
}

const vigente = (p) => p && p.v === 1 && Date.now() - p.ts < DURACION ? p : null;

// La partida más reciente entre la del navegador y la de la nube
export async function cargar() {
  let local = null;
  try { local = vigente(JSON.parse(localStorage.getItem(CLAVE))); } catch (e) { /* nada */ }
  let nube = null;
  try { nube = vigente(await NUBE.bajarPartida()); } catch (e) { /* sin conexión */ }
  const p = [local, nube].filter(Boolean).sort((a, b) => b.ts - a.ts)[0] || null;
  if (!p) return null;
  if (p !== local) try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch (e) { /* nada */ }
  return p;
}

export const NOMBRE_MODO = { copa: "Copa roguelike", dia: "Copa del día", liga: "Liga Bebé" };
export function hace(ts) {
  const min = Math.round((Date.now() - ts) / 60000);
  if (min < 1) return "recién";
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  return `hace ${h} ${h === 1 ? "hora" : "horas"}`;
}
