// Retos por link (/challenge) y Jugar con amigos (/friends).
import { Azar, derivar } from "../azar.js?v=202612102025";
import * as COL from "../coleccion.js?v=202612102025";
import { nuevoEquipo } from "../draft.js?v=202612102025";
import { simular } from "../partido.js?v=202612102025";
import * as NUBE from "../nube.js?v=202612102025";
import { urlEntrenador } from "../equipos.js?v=202612102025";
import { inicio } from "../paginas/inicio.js?v=202612102025";
import { pantalla } from "../rutas.js?v=202612102025";
import { canchaHTML } from "../ui/cancha.js?v=202612102025";
import { $, CONFIG, esc, miEntrenador } from "../ui/comun.js?v=202612102025";
import { armarEquipo, draftCompletoUI } from "../ui/draft.js?v=202612102025";
import { insigniasHTML, prePartido, verPartido } from "../ui/partido.js?v=202612102025";
import { alineacionCorta, botonReto, enlaceX, leerReto } from "../ui/social.js?v=202612102025";
import { sesionParaSala, torneoLive, torneoOnline } from "./live.js?v=202612102025";

export async function reto() {
  const r = leerReto();
  if (!r) {
    pantalla(`<div class="centrado"><div class="aviso">Este link de reto no funciona. Pide que te lo manden de nuevo.</div><div class="fila"><button class="btn" id="volver">Volver al inicio</button></div></div>`);
    $("#volver").onclick = inicio; return;
  }
  const quien = r.jugador ? esc(r.jugador) : "Un amigo";
  const acepta = await new Promise((ok) => {
    pantalla(`<div class="centrado reto"><h2>⚔️ ${quien} te reta</h2>
      <p class="sub">Arma tu once y juega contra <b>${esc(r.eq.nombre)}</b>. Es al tiro, no hace falta que esté conectado.</p>
      <div class="alin-rk reto-cancha">${canchaHTML(r.eq)}</div>
      <div class="fila"><button class="btn acento" id="si">Aceptar el reto</button><button class="btn sec" id="no">Volver</button></div></div>`);
    $("#si").onclick = () => ok(true); $("#no").onclick = () => ok(false);
  });
  if (!acepta) return inicio();
  const rng = new Azar();
  const { nombre, formacion } = await armarEquipo(`Reto contra ${r.eq.nombre}`);
  const eq = miEntrenador(nuevoEquipo(nombre, formacion));
  await draftCompletoUI(eq, new Set(), () => rng);
  await prePartido(eq, r.eq, { titulo: `Reto de ${quien}` });
  // La semilla sale del link y de tu equipo: el mismo once contra el mismo reto da el mismo partido
  const res = simular(eq, r.eq, derivar(r.semilla, alineacionCorta(eq)));
  const col = COL.cargar();
  const nuevas = [...COL.registrarEquipo(col, eq), ...COL.registrarPartido(col, res, "A")];
  COL.guardar(col);
  const [ga, gb] = res.goles;
  await verPartido(res, eq, r.eq, { titulo: "Reto", extraFinal: insigniasHTML(nuevas)
    + `<div class="fila reto-fin">${botonReto(eq, "⚔️ Retar de vuelta")}${enlaceX(`${eq.nombre} ${ga} - ${gb} ${r.eq.nombre} · reto en Poké FC ⚽`, eq, "Reto", [`${eq.nombre} ${ga} - ${gb} ${r.eq.nombre}`])}</div>` });
  inicio();
}

// Jugar con amigos. Crea una sala de Torneo LIVE con todo por defecto y deja el link listo para mandar.
export async function salaAmigos() {
  if (!NUBE.nubeActiva()) return pantalla(`<div class="aviso">El juego online no está disponible ahora.</div>`);
  const ok = await sesionParaSala("Jugar con amigos", true);
  if (ok === "codigo") return torneoLive();
  if (!ok) return;
  pantalla(`<div class="centrado"><h2>Jugar con amigos</h2><p class="sub">Armando tu sala…</p></div>`);
  try {
    const codigo = await NUBE.crearTorneo("vidas", { foto2: urlEntrenador(CONFIG.entrenador || "red") });
    torneoOnline(codigo, { rapida: true });
  } catch (e) {
    pantalla(`<div class="centrado"><div class="aviso">No se pudo crear la sala. Prueba de nuevo.</div><div class="fila"><button class="btn" id="volver">Volver</button></div></div>`);
    $("#volver").onclick = inicio;
  }
}
