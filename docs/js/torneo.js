// Reglas de los torneos con varios equipos, sin pantallas. Cruces, vidas, llave, rival CPU y estadísticas.
// Lo usan el Torneo LIVE online (todos los dispositivos calculan lo mismo) y el de un dispositivo.
// Para un modo nuevo con rondas basta armar la lista de jugadores y llamar a crucesRonda y jugarCruce en cada ronda.
import { autoAsignar, OBJETOS } from "./base.js?v=202612171539";
import { simular } from "./partido.js?v=202612171539";
import { sortearClubes } from "./equipos.js?v=202612171539";
import { equipoClub } from "./ui/comun.js?v=202612171539";

// Estadísticas de torneos con más de un partido: goleadores, asistentes y mejores promedios (mínimo 2 partidos para el promedio)
export function sumarEst(est, res, A, B, solo = null) {
  for (const [lado, j] of res.jugadores) {
    const eq = lado === "A" ? A : B;
    if (solo && eq !== solo) continue;
    const k = `${eq.nombre}:${j.p.uid || j.p.id}`;
    const s = est[k] || (est[k] = { eqn: eq.nombre, n: j.p.n, id: j.p.id, g: 0, as: 0, nt: 0, pj: 0, mvp: 0 });
    s.n = j.p.n; s.id = j.p.id; if (j.p.mega) s.sp = j.p.sp; s.g += j.goles; s.as += j.asist; s.nt += j.nota; s.pj++;
    if (res.figura?.[1] === j) s.mvp = (s.mvp || 0) + 1;
    if (j.rol === "POR") s.por = true;
  }
}

// ---------- Llave del Torneo LIVE ----------
// Cuartos y semis a ida y vuelta. Se define por el global y, si queda igual, a penales en la vuelta. La final es a un partido.
export const ETAPAS_LLAVE = { 2: "Final", 4: "Semifinal", 8: "Cuartos de final" };
export const nuevaLlave = (orden) => ({ orden: [...orden], etapas: [], serie: null });
export const fotoLlave = (ll) => ({ orden: ll.orden, etapas: ll.etapas.map((e) => e.map((x) => ({ ...x, g: [...x.g] }))) });
// Los partidos de la ronda. vivos va en el orden de la llave.
export function crucesLlave(ll, vivos) {
  if (!ll.serie) {
    ll.serie = [];
    for (let i = 0; i + 1 < vivos.length; i += 2) ll.serie.push({ x: vivos[i], y: vivos[i + 1], g: [0, 0], ida: null, pen: null, gan: null, jugados: 0, dos: vivos.length >= 4 });
    ll.etapas.push(ll.serie);
  }
  const s0 = ll.serie[0];
  const nombre = (ETAPAS_LLAVE[vivos.length] || "Ronda") + (!s0.dos ? "" : s0.jugados ? " · vuelta" : " · ida");
  return { nombre, ida: s0.dos && !s0.jugados, cruces: ll.serie.map((s) => (s.jugados
    ? { a: s.y, b: s.x, s, opts: { eliminatoria: true, ida: [s.g[1], s.g[0]] } }
    : { a: s.x, b: s.y, s, opts: { eliminatoria: !s.dos } })) };
}
// Anota el resultado y devuelve quien queda fuera (null si fue la ida)
export function anotarLlave(ll, c, res) {
  const s = c.s, [ga, gb] = res.goles;
  if (s.jugados) { s.g = [s.g[0] + gb, s.g[1] + ga]; s.pen = res.penales && [res.penales[1], res.penales[0]]; }
  else { s.g = [ga, gb]; s.pen = res.penales; if (s.dos) s.ida = [ga, gb]; }
  s.jugados++;
  if (s.dos && s.jugados < 2) return null;
  s.gan = res.ganador === "A" ? c.a : c.b;
  if (ll.serie.every((x) => x.gan)) ll.serie = null;
  return s.gan === s.x ? s.y : s.x;
}

// ---------- Copa en vivo ----------
export const VIDAS = 10;
export const dano = (dif, ronda, penales) => (penales ? 1 : 1 + Math.min(3, dif)) + (ronda >= 5 ? 1 : 0) + (ronda >= 9 ? 1 : 0);

// Simula el torneo hasta la ronda r con los equipos que subió cada uno. Todos los dispositivos llegan al mismo resultado.
// ----- Juego automático de quien se fue -----
// Todo sale de la semilla del torneo, así cada dispositivo llega al mismo equipo sin que nadie lo suba.
export const copiaEq = (eq) => JSON.parse(JSON.stringify(eq));

// Estadísticas de cada equipo en el torneo. PE son los empates que se definieron a penales.
export const anotarStats = (a, b, res) => {
  const [ga, gb] = res.goles;
  for (const [x, f, c, l] of [[a, ga, gb, "A"], [b, gb, ga, "B"]]) {
    if (x.cpu) continue;
    const s = x.s || (x.s = { pj: 0, pg: 0, pe: 0, pp: 0, png: 0, pnp: 0, gf: 0, gc: 0 });
    s.pj++; s.gf += f; s.gc += c;
    if (f > c) s.pg++; else if (f < c) s.pp++;
    else { s.pe++; if (res.penales) { if (res.ganador === l) s.png++; else s.pnp++; } }
  }
};

// Ordena a los vivos en parejas (0-1, 2-3, ...) sin repetir el rival de la ronda pasada, partiendo del orden sorteado.
// Si son impares, el último juega contra la CPU, y se evita que sea el mismo de la ronda pasada.
// Busca en orden (siempre igual en todos los dispositivos). Si no hay forma (por ejemplo quedan dos), deja el sorteo.
export function emparejar(vivos, ultimo, sinRival) {
  const choca = (a, b) => ultimo.get(a.uid) === b.uid;
  const armar = (resto) => {
    if (!resto.length) return [];
    const [a, ...otros] = resto;
    for (let k = 0; k < otros.length; k++) {
      if (choca(a, otros[k])) continue;
      const sub = armar(otros.filter((_, i) => i !== k));
      if (sub) return [a, otros[k], ...sub];
    }
    return null;
  };
  const libres = vivos.length % 2 ? [...vivos].reverse().filter((j) => j.uid !== sinRival).concat(vivos.filter((j) => j.uid === sinRival)) : [null];
  for (const bye of libres) {
    const sub = armar(vivos.filter((j) => j !== bye));
    if (sub) return bye ? [...sub, bye] : sub;
  }
  return vivos;
}
export const ordenTorneo = (x, y) => (y.vidas > 0) - (x.vidas > 0) || (x.vidas > 0 && y.vidas > 0 ? y.vidas - x.vidas : 0) || y.dif - x.dif;

// Cruces de una ronda. Cada jugador es { uid, nombre, eq, vidas, dif, ultimo }.
// Con vidas se sortea el orden y se empareja sin repetir el rival de la ronda pasada. En llave salen de la llave.
// Si quedan impares, el último juega contra el último equipo de un eliminado. Si no hay eliminados, contra un club de la CPU.
// ultimo es un Map uid -> rival de la ronda pasada y sinRival el uid que jugó contra la CPU (lo devuelve la ronda anterior).
// rng sortea los cruces y rngCpu el rival de relleno. El Torneo LIVE online los saca de la semilla, así todos ven lo mismo.
export function crucesRonda({ jug, ll = null, r, ultimo, sinRival = null, rng, rngCpu = rng }) {
  let vivos = jug.filter((j) => j.vidas > 0);
  if (!ll) { rng.shuffle(vivos); vivos = emparejar(vivos, ultimo, sinRival); }
  const cruces = [], cl = ll ? crucesLlave(ll, vivos) : null;
  if (cl) cl.cruces.forEach((c) => cruces.push([c.a, c.b, c]));
  else for (let i = 0; i + 1 < vivos.length; i += 2) cruces.push([vivos[i], vivos[i + 1]]);
  if (ll || vivos.length % 2 === 0) return { vivos, cruces, cl, sinRival: null };
  const fuera = jug.filter((j) => j.vidas <= 0 && j.ultimo);
  if (fuera.length) {
    const e = rngCpu.choice(fuera), f = copiaEq(e.ultimo);
    f.nombre += " (eliminado)";
    cruces.push([vivos[vivos.length - 1], { uid: null, cpu: true, fantasma: e.uid, nombre: e.nombre, eq: f, vidas: 1 }]);
  } else {
    const f = equipoClub(sortearClubes(rngCpu, 1)[0], rngCpu, new Set(), 1 + Math.min(2, Math.floor(r / 3)));
    f.nombre += " (CPU)";
    autoAsignar(f, rngCpu.sample(Object.keys(OBJETOS), Math.min(14, r)));
    cruces.push([vivos[vivos.length - 1], { uid: null, cpu: true, nombre: f.nombre, eq: f, vidas: 1 }]);
  }
  return { vivos, cruces, cl, sinRival: vivos[vivos.length - 1].uid };
}
// Juega un cruce y anota todo. Resultado, llave, vidas, diferencia de gol, tabla y goleadores.
// Devuelve el resultado, quién pierde (null en una ida de la llave) y cuántas vidas pierde.
export function jugarCruce([a, b, c], { ll = null, r, rng, ultimo, est }) {
  ultimo.set(a.uid, b.uid); ultimo.set(b.uid, a.uid);
  const res = simular(a.eq, b.eq, rng, c ? c.opts : { eliminatoria: true });
  const [ga, gb] = res.goles;
  const pierde = c ? anotarLlave(ll, c, res) : res.ganador === "A" ? b : a;
  const d = ll ? 1 : dano(Math.abs(ga - gb), r, !!res.penales);
  if (!a.cpu) a.dif += ga - gb;
  if (!b.cpu) b.dif += gb - ga;
  if (pierde && !pierde.cpu) pierde.vidas -= d;
  anotarStats(a, b, res);
  for (const x of [a, b]) if (!x.cpu) sumarEst(est, res, a.eq, b.eq, x.eq);
  return { res, pierde, d };
}
