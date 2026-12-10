// Estadísticas de balance. Cuántas veces sale y se elige cada Pokémon en el draft, sus goles y cómo ataja en el arco.
// Se juntan en el navegador y se mandan de a varios partidos al Worker de Cloudflare, que los revisa y los suma en Firestore.
// En la nube quedan por día en estadisticas/{AAAA-MM-DD}_{0..3}. Cuatro documentos por día para que no choquen.
// Campos (mapas por id de Pokémon) o ofrecido · e elegido · p partidos · g goles · q partidos en el arco · a atajadas · r goles recibidos.
// n = partidos contados. Se ven en pokefc.com/stats.
import * as NUBE from "./nube.js?v=202612102020";

const CLAVE = "pokefc-estadisticas";
export const CAMPOS = ["o", "e", "p", "g", "q", "a", "r"];
const SUBIR_CADA = 3, ESPERA_MAX = 15 * 60000;   // sube al juntar 3 partidos, o si lo guardado tiene más de 15 minutos

const vacio = () => ({ ...Object.fromEntries(CAMPOS.map((k) => [k, {}])), n: 0, desde: 0 });
function cargar() {
  try { const b = JSON.parse(localStorage.getItem(CLAVE)); if (b && b.o) return b; } catch (e) { /* nada */ }
  return vacio();
}
const guardar = (b) => { try { localStorage.setItem(CLAVE, JSON.stringify(b)); } catch (e) { /* sin espacio */ } };
const idDe = (p) => p.base || p.id;   // las formas (Rotom) cuentan como su especie
function sumar(b, campo, p, x = 1) {
  if (!p || !x) return;
  const id = idDe(p);
  b[campo][id] = (b[campo][id] || 0) + x;
  if (!b.desde) b.desde = Date.now();
}

// Draft. ofrecidos se llama una vez por oferta nueva y elegido cuando la persona lo pone (no cuando se acaba el tiempo).
export function ofrecidos(ps) { const b = cargar(); for (const p of ps) sumar(b, "o", p); guardar(b); }
export function elegido(p) { const b = cargar(); sumar(b, "e", p); guardar(b); }

// Un partido de un equipo de una persona. Solo su lado, así un duelo o un torneo online no se cuenta dos veces.
export function partido(res, lado) {
  const b = cargar();
  for (const [l, j] of res.jugadores || []) {
    if (l !== lado) continue;
    sumar(b, "p", j.p); sumar(b, "g", j.p, j.goles);
    if (j.rol === "POR") { sumar(b, "q", j.p); sumar(b, "a", j.p, j.atajadas || 0); sumar(b, "r", j.p, j.recibidos || 0); }
  }
  b.n++; if (!b.desde) b.desde = Date.now();
  guardar(b);
  subir();
}

let subiendo = false;
export async function subir(forzar = false) {
  const b = cargar();
  if (subiendo || !b.n && !CAMPOS.some((k) => Object.keys(b[k]).length)) return;
  if (!forzar && b.n < SUBIR_CADA && Date.now() - b.desde < ESPERA_MAX) return;
  if (!NUBE.nubeActiva()) return;
  if (b.n > 20) { guardar(vacio()); return; }   // más de lo que acepta el Worker de una vez, se descarta
  subiendo = true; guardar(vacio());
  try { await NUBE.subirEstadisticas(b); }
  catch (e) {   // se devuelve lo que no se pudo subir
    const ahora = cargar();
    for (const k of CAMPOS) for (const [id, x] of Object.entries(b[k])) ahora[k][id] = (ahora[k][id] || 0) + x;
    ahora.n += b.n; ahora.desde = Math.min(ahora.desde || b.desde, b.desde) || Date.now();
    guardar(ahora);
  } finally { subiendo = false; }
}

// Junta los documentos de varios días en una tabla por Pokémon
export function juntar(docs) {
  const tot = { n: 0, filas: new Map() };
  for (const d of docs) {
    tot.n += d.n || 0;
    for (const k of CAMPOS) for (const [id, x] of Object.entries(d[k] || {})) {
      if (!tot.filas.has(+id)) tot.filas.set(+id, Object.fromEntries(CAMPOS.map((c) => [c, 0])));
      tot.filas.get(+id)[k] += x;
    }
  }
  return tot;
}
