// Amistoso contra la CPU (/friendly).
import { Azar } from "../azar.js?v=202612102030";
import * as COL from "../coleccion.js?v=202612102030";
import { nuevoEquipo } from "../draft.js?v=202612102030";
import { simular } from "../partido.js?v=202612102030";
import { sortearClubes } from "../equipos.js?v=202612102030";
import { inicio } from "../paginas/inicio.js?v=202612102030";
import { pantalla } from "../rutas.js?v=202612102030";
import { $$, equipoClub, ESTADO, img, miEntrenador, POR_ID } from "../ui/comun.js?v=202612102030";
import { armarEquipo, draftCompletoUI, registrarPartido } from "../ui/draft.js?v=202612102030";
import { finGuia } from "../ui/guia.js?v=202612102030";
import { abrirRutaDesdeSug, insigniasHTML, prePartido, verPartido } from "../ui/partido.js?v=202612102030";
import { botonReto, enlaceX } from "../ui/social.js?v=202612102030";
import { duelo } from "./duelo.js?v=202612102030";

// ---------- Amistoso ----------
// Amistoso: contra la CPU o un duelo online con un amigo
async function amistoso() {
  const elegido = await new Promise((ok) => {
    pantalla(`<h2>Amistoso</h2><div class="grid modos" style="margin-top:12px">
      <button class="modo" data-a="cpu">${img(POR_ID.get(25))}<div><b>Contra la CPU</b><span>Draft y partido contra un club al azar.</span></div></button>
      <button class="modo" data-a="online">${img(POR_ID.get(133))}<div><b>Duelo con un amigo</b><span>Crea una sala, comparte el código y jueguen online.</span></div></button></div>`);
    $$("[data-a]").forEach((b) => (b.onclick = () => ok(b.dataset.a)));
  });
  if (elegido === "online") return duelo();
  return amistosoCPU();
}

export async function amistosoCPU() {
  const guiado = !!ESTADO.guia;
  const rng = new Azar();
  const { nombre, formacion } = await armarEquipo("Amistoso contra la CPU");
  const eq = miEntrenador(nuevoEquipo(nombre, formacion));
  const usados = new Set();
  await draftCompletoUI(eq, usados, () => rng);
  const cpu = equipoClub(sortearClubes(rng, 1)[0], rng, usados);
  await prePartido(eq, cpu);
  const res = simular(eq, cpu, rng);
  const col = COL.cargar();
  const nuevas = [...COL.registrarEquipo(col, eq), ...registrarPartido(col, res, "A")];
  COL.guardar(col);
  const [ga, gb] = res.goles;
  await verPartido(res, eq, cpu, { extraFinal: insigniasHTML(nuevas)
    + `<div class="fila reto-fin">${enlaceX(`${eq.nombre} ${ga} - ${gb} ${cpu.nombre} · amistoso en Poké FC ⚽`, eq, ga > gb ? "Victoria en el amistoso" : ga < gb ? "Amistoso" : "Empate en el amistoso", [`${eq.nombre} ${ga} - ${gb} ${cpu.nombre}`])}${botonReto(eq)}</div>` });
  if (guiado && ESTADO.guia && (await finGuia()) === "dia") return abrirRutaDesdeSug("daycup");
  ESTADO.guia = null;
  inicio();
}
