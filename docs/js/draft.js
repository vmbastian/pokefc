// Draft por casillas. Arquero aparte entre 3, ofertas según casillas libres, pie hábil, canteranos.
import { ajuste, bonoObj, FORMACIONES, HERMANO_SUPERGUARDA, PESO_SUPERGUARDA, PESO_SUPERGUARDA_HERMANO, SHINY_PROB, esEevee, formacionValida, heredarEntreno, mejorar, superguarda, volverShiny } from "./base.js?v=202612261507";

export const TAM_BANCA = 3;
export const REROLLS = 2;
export const ARQUEROS_OFRECIDOS = 3;
export const PROB_CANTERANO = 1 / 12;
export const PROB_ZURDO = 0.25;
export const PROB_AMBIDIESTRO = 0.04;
export const PCT_ARQUERO = 0.65;
export const PESO_LEGENDARIO = 0.3;
export const NOTA_EVOLUCION = 7.0;
export const PARTIDOS_EVOLUCION = 3;
export const ALIVIO_EVOLUCION = 0.1;   // Liga Bebé. Lo que baja la nota pedida por cada partido sin evolucionar
export const PIES = { Z: "zurdo", D: "diestro", A: "ambidiestro" };

export const esFinal = (p) => !p.evo;
export const pie = (p) => p.pie || "D";

// Nombre con sus entrenamientos. Sinistea+5 entrenó cinco veces.
export function nombreCorto(p) {
  return (p.shiny ? "✦" : "") + p.n + (p.entrenado ? `+${p.entrenado}` : "");
}

export function nuevoEquipo(nombre, formacion) {
  formacion = formacionValida(formacion);
  return { nombre, formacion, casillas: FORMACIONES[formacion].map((c) => ({ ...c, jug: null })), banca: [],
    rerolls: REROLLS, nOferta: 0 };
}

export const libres = (eq) => eq.casillas.map((c, i) => (c.jug ? -1 : i)).filter((i) => i >= 0);
export const casillaArquero = (eq) => eq.casillas.findIndex((c) => c.rol === "POR");
export const draftCompleto = (eq) => libres(eq).length === 0 && eq.banca.length >= TAM_BANCA;

// El capitán suma +3 a todo en el partido (el atributo de arquero solo si juega al arco, igual que en partido.js).
// conCapitan da el Pokémon con ese bono, para mostrarlo en la cancha, la ficha y la media.
export const BONO_CAPITAN = 3;
export function conCapitan(p, casilla) {
  const attrs = Object.keys(p.a).filter((k) => k !== "POR" || casilla?.rol === "POR");
  return { ...mejorar(p, BONO_CAPITAN, attrs), entrenado: p.entrenado || 0 };
}
// El Pokémon con el bono de su objeto en ese puesto (igual que lo suma partido.js y el editor de objetos).
export function conObjeto(p, oid, casilla) {
  if (!oid || !p) return p;
  const rol = casilla?.rol;
  const a = Object.fromEntries(Object.entries(p.a).map(([k, v]) => [k, Math.min(99, v + bonoObj(oid, k, p, rol))]));
  if (Object.keys(a).every((k) => a[k] === p.a[k])) return p;
  const aj = Object.fromEntries(Object.entries(p.aj).map(([r, v]) => [r, Math.min(99, v + ajuste(a, r) - ajuste(p.a, r))]));
  return { ...p, a, aj };
}
// El Pokémon de la casilla i tal como juega (con la jineta si es el capitán y con su objeto)
export const pEnCasilla = (eq, i) => {
  const c = eq.casillas[i], p = eq.capitan === i ? conCapitan(c.jug.p, c) : c.jug.p;
  return conObjeto(p, c.jug.obj, c);
};

export function ratingEn(p, casilla, perfil) {
  let r = p.aj[casilla.rol];
  const natural = perfil === "A" || (casilla.lado === "I" && perfil === "Z") || (casilla.lado === "D" && perfil === "D");
  if (["LAT", "MB", "DFC"].includes(casilla.rol) && natural) r += 2;
  return Math.min(99, r);
}

// Preevoluciones y evoluciones de los Pokémon dados (Machamp en el equipo saca a Machop y Machoke de las ofertas).
// Solo la línea directa. La familia Eevee queda fuera (su easter egg es justamente juntarlas).
const LINEAS = new WeakMap();
export function parientes(pool, ps) {
  let l = LINEAS.get(pool);
  if (!l) {
    const pre = new Map();
    for (const x of pool) for (const e of x.evo || []) (pre.get(e) || pre.set(e, []).get(e)).push(x.id);
    const evo = new Map(pool.map((x) => [x.id, x.evo || []]));
    l = { pre, evo }; LINEAS.set(pool, l);
  }
  const out = new Set();
  const subir = (id) => { for (const a of l.pre.get(id) || []) if (!out.has(a)) { out.add(a); subir(a); } };
  const bajar = (id) => { for (const d of l.evo.get(id) || []) if (!out.has(d)) { out.add(d); bajar(d); } };
  for (const p of ps) { if (esEevee(p)) continue; const id = p.base || p.id; subir(id); bajar(id); }
  return [...out];
}
export const pokesDe = (eq) => [...eq.casillas.filter((c) => c.jug).map((c) => c.jug.p), ...eq.banca.map((b) => b.p)];

export function ofrecer(pool, eq, usados, rng, { rol = null, excluir = [], canteranoOk = true } = {}) {
  const fuera = new Set([...usados, ...excluir, ...parientes(pool, pokesDe(eq))]);
  const abiertas = libres(eq).filter((i) => eq.casillas[i].rol !== "POR");
  if (!rol && abiertas.length) rol = eq.casillas[rng.choice(abiertas)].rol;
  let base, cand;
  if (eq.soloBebes) {
    // Liga Bebé. Solo Pokémon en su primera etapa evolutiva.
    base = pool.filter((p) => p.bebe && !fuera.has(p.id));
    if (rol === "POR") {
      const orden = [...base].sort((a, b) => b.aj.POR - a.aj.POR);
      cand = orden.slice(0, Math.max(12, Math.floor(orden.length * 0.3)));
    } else cand = rol ? base.filter((p) => p.r.includes(rol)) : base;
  } else {
    const canterano = Boolean(canteranoOk && eq.canteranos && rng.random() < PROB_CANTERANO);
    base = pool.filter((p) => !fuera.has(p.id) && esFinal(p) !== canterano);
    if (!base.length) base = pool.filter((p) => !fuera.has(p.id) && esFinal(p));
    if (rol === "POR") {
      // Solo los que tienen el arco entre sus dos roles naturales (nada de Garchomp o Hydreigon al arco)
      cand = base.filter((p) => p.pp >= PCT_ARQUERO && p.r.includes("POR"));
      if (!cand.length) cand = base.filter((p) => p.r.includes("POR"));
    } else if (rol) cand = base.filter((p) => p.r.includes(rol));
    else cand = base;
  }
  if (!cand.length) cand = base;
  // Un canterano no se ofrece en un puesto donde su evolución rinde peor (Nosepass al arco y después Probopass de volante)
  if (rol) {
    const porId = new Map(pool.map((x) => [x.id, x]));
    const sirve = (x) => esFinal(x) || (x.evo || []).some((i) => { const e = porId.get(i); return !e || e.aj[rol] >= x.aj[rol]; });
    const ok = cand.filter(sirve);
    if (ok.length) cand = ok;
  }
  // tope de un legendario por equipo
  const yaLegendario = [...eq.casillas.filter((c) => c.jug).map((c) => c.jug.p), ...eq.banca.map((b) => b.p)].some((p) => p.leg);
  if (yaLegendario) { const sin = cand.filter((p) => !p.leg); if (sin.length) cand = sin; }
  // los clubes con líder prefieren Pokémon de su tipo
  // Si ya tienes una eeveelución, las demás salen mucho más seguido (easter egg)
  const tieneEevee = [...eq.casillas.filter((c) => c.jug).map((c) => c.jug.p), ...eq.banca.map((b) => b.p)].some(esEevee);
  // Shedinja sale muy poco (es un momento especial). Con Ninjask en el plantel llega mucho más seguido.
  const tieneNinjask = pokesDe(eq).some((p) => p.id === HERMANO_SUPERGUARDA);
  const peso = (x) => (x.leg ? PESO_LEGENDARIO : 1) * (eq.tipoPref && x.t.includes(eq.tipoPref) ? 5 : 1) * (tieneEevee && esEevee(x) ? 12 : 1)
    * (superguarda(x) ? (tieneNinjask ? PESO_SUPERGUARDA_HERMANO : PESO_SUPERGUARDA) : 1);
  let p = { ...rng.choices(cand, cand.map(peso)) };
  if (rng.random() < SHINY_PROB) p = volverShiny(p);
  const x = rng.random();
  p.pie = x < PROB_AMBIDIESTRO ? "A" : x < PROB_AMBIDIESTRO + PROB_ZURDO ? "Z" : "D";
  return p;
}

export function colocar(eq, idx, p) { eq.casillas[idx].jug = { p, perfil: pie(p), obj: null }; }
export function aBanca(eq, p) { eq.banca.push({ p, perfil: pie(p), obj: null }); }

// Ofertas de arquero (3 candidatos, máximo un canterano)
export function ofertasArquero(pool, eq, usados, rngDe) {
  const cands = [];
  for (let i = 0; i < ARQUEROS_OFRECIDOS; i++) {
    eq.nOferta++;
    const yaHay = cands.some((c) => !esFinal(c));
    cands.push(ofrecer(pool, eq, usados, rngDe(eq), { rol: "POR", excluir: cands.map((c) => c.id), canteranoOk: !yaHay }));
  }
  return cands;
}
export function nuevaOferta(pool, eq, usados, rngDe) {
  eq.nOferta++;
  const rng = rngDe(eq);
  // Lluvia de Eevees (Liga Bebé, muy rara): llegan Eevees hasta completar 7 en el plantel
  if (eq.lluviaEevee) {
    const plantel = [...eq.casillas.filter((c) => c.jug).map((c) => c.jug.p), ...eq.banca.map((b) => b.p)];
    const faltan = eq.lluviaEevee - plantel.filter((p) => p.id === 133).length;
    const cupos = libres(eq).filter((i) => eq.casillas[i].rol !== "POR").length + Math.max(0, TAM_BANCA - eq.banca.length);
    const eevee = pool.find((p) => p.id === 133);
    if (eevee && faltan > 0 && (cupos <= faltan || rng.random() < 0.6)) {
      let p = { ...eevee, uid: `eevee-${eq.nOferta}` };
      if (rng.random() < SHINY_PROB) p = volverShiny(p);
      const x = rng.random();
      p.pie = x < PROB_AMBIDIESTRO ? "A" : x < PROB_AMBIDIESTRO + PROB_ZURDO ? "Z" : "D";
      return p;
    }
  }
  return ofrecer(pool, eq, usados, rng);
}

export function autoDraft(pool, nombre, formacion, rng, usados, calidad = 1, { soloBebes = false, emblemas = [], tipoPref = null } = {}) {
  const eq = nuevoEquipo(nombre, formacion);
  eq.soloBebes = soloBebes;
  eq.tipoPref = tipoPref;
  const mejorCasilla = (p) => libres(eq).reduce((b, i) => (ratingEn(p, eq.casillas[i], pie(p)) > ratingEn(p, eq.casillas[b], pie(p)) ? i : b), libres(eq)[0]);
  const cands = [];
  for (let i = 0; i < ARQUEROS_OFRECIDOS + calidad - 1; i++) cands.push(ofrecer(pool, eq, usados, rng, { rol: "POR", excluir: cands.map((c) => c.id) }));
  const arq = cands.reduce((b, p) => (p.aj.POR > b.aj.POR ? p : b));
  usados.add(arq.id);
  colocar(eq, casillaArquero(eq), arq);
  // Pokémon emblema del club, cada uno en la casilla donde más rinde
  for (const base of emblemas) {
    if (!base || usados.has(base.id) || !libres(eq).length) continue;
    const x = rng.random();
    const p = { ...base, pie: x < PROB_AMBIDIESTRO ? "A" : x < PROB_AMBIDIESTRO + PROB_ZURDO ? "Z" : "D", emblema: true };
    usados.add(p.id);
    colocar(eq, mejorCasilla(p), p);
  }
  while (libres(eq).length) {
    const ofertas = Array.from({ length: calidad }, () => ofrecer(pool, eq, usados, rng));
    const p = ofertas.reduce((b, o) => (ratingEn(o, eq.casillas[mejorCasilla(o)], "D") > ratingEn(b, eq.casillas[mejorCasilla(b)], "D") ? o : b));
    usados.add(p.id);
    colocar(eq, mejorCasilla(p), p);
  }
  while (eq.banca.length < TAM_BANCA) {
    const p = ofrecer(pool, eq, usados, rng);
    usados.add(p.id);
    aBanca(eq, p);
  }
  return eq;
}

export function valoracion(eq) {
  const lineas = { POR: [], DEF: [], MED: [], ATA: [] };
  eq.casillas.forEach((c, i) => { if (c.jug) lineas[c.linea].push(ratingEn(pEnCasilla(eq, i), c, c.jug.perfil)); });
  const prom = (v) => (v.length ? Math.round((v.reduce((s, x) => s + x, 0) / v.length) * 10) / 10 : 0);
  const out = Object.fromEntries(Object.entries(lineas).map(([k, v]) => [k, prom(v)]));
  out.TOTAL = prom(Object.values(lineas).flat());
  return out;
}

// La forma evolucionada conserva el pie hábil y el shiny del original
// bono: los canteranos de la Copa crecen más que la versión base al evolucionar
export const BONO_CANTERA = 4;
export function evolucionarA(p, destino, bono = 0) {
  let nuevo = { ...destino, pie: pie(p) };
  if (p.shiny) { nuevo = volverShiny(nuevo); nuevo.uid = p.uid || nuevo.uid; }
  if (bono) { nuevo = mejorar(nuevo, bono, Object.keys(nuevo.a)); nuevo.entrenado = p.entrenado || 0; nuevo.cantera = true; }
  return heredarEntreno(nuevo, p);
}
export const opcionesEvo = (porId, p) => (p.evo || []).map((i) => porId.get(i)).filter(Boolean);
export function evolucionar(porId, p, rng, bono = 0) {
  const opciones = opcionesEvo(porId, p);
  if (!opciones.length) return p;
  return evolucionarA(p, rng.choice(opciones), bono);
}

// Después de un partido, los canteranos que jugaron bien (o que ya suman partidos) evolucionan
// diferir: el equipo del jugador no cambia todavía. Se aplica después del partido, cuando elige (elegirEvoluciones).
// soloExcelente (Liga Bebé): no cuentan los partidos jugados. Evoluciona el que saca nota 7 o es la figura,
// y la nota pedida baja 0,1 por cada partido sin evolucionar, para que un equipo que pierde también crezca.
export function revisarEvoluciones(porId, eq, res, rng, diferir = false, { soloExcelente = false } = {}) {
  const jugaron = new Map(res.jugadores.map(([, j]) => [j.p, j]));
  const msgs = [];
  for (const jug of [...eq.casillas.filter((c) => c.jug).map((c) => c.jug), ...eq.banca]) {
    const p = jug.p;
    if (esFinal(p) || jug.eterna) continue;
    const alivio = soloExcelente ? ALIVIO_EVOLUCION * (jug.pj || 0) : 0;
    // Los de la banca que no entraron también crecen, pero a la mitad (entrenan aunque no jueguen)
    jug.pj = (jug.pj || 0) + (jugaron.has(p) ? 1 : 0.5);
    const nota = jugaron.has(p) ? jugaron.get(p).nota : 0;
    const figura = jugaron.has(p) && res.figura?.[1] === jugaron.get(p);
    // Entrenado en la semana (PokéNav, Liga Bebé). Se le pide 0,5 menos.
    const pide = Math.round((NOTA_EVOLUCION - alivio - (jug.empujon ? 0.5 : 0)) * 100) / 100;
    if (nota >= pide || figura || (!soloExcelente && jug.pj >= PARTIDOS_EVOLUCION)) {
      const bono = eq.canteranos ? BONO_CANTERA : 0;
      const nuevo = evolucionar(porId, p, rng, bono);
      if (nuevo !== p) {
        if (!diferir) jug.p = nuevo;
        jug.pj = 0; delete jug.empujon;
        // Con varias formas posibles (Eevee, Scyther...) el jugador elige después. La CPU se queda con la sorteada.
        const ramas = opcionesEvo(porId, p);
        msgs.push({ jug, antes: p, despues: nuevo, bono, ramas: ramas.length > 1 ? ramas : null,
          texto: ramas.length > 1 || diferir ? `¿¡Qué!? ¡${p.n} está evolucionando!` : `¿¡Qué!? ¡${p.n} está evolucionando! ... ¡Ahora es ${nuevo.n}!` });
      }
    }
  }
  return msgs;
}
