// Motor del partido. Minuto a minuto, con duelos, tipos, críticos, evasión, cansancio, objetos, formas y cambios.
import { CASCO_DANO, GARRA_PROB, POLVO_PROB, TIPOS_ES, bonoObj, efectividad, esEevee, factorDuelo, HERMANO_SUPERGUARDA, revulsivo, segundoAtaque, superguarda } from "./base.js?v=202612241745";
import { nombreCorto, ratingEn } from "./draft.js?v=202612241745";
import { R, formato } from "./relato.js?v=202612241745";
import { megaDe } from "./megas.js?v=202612241745";

export const PROB_ATAQUE = 0.28;
const EXP_POSESION = 4, ESCALA_DUELO = 9, ESCALA_REMATE = 9, BASE_GOL = 0.49;
const PROB_CRITICO = 1 / 16, PROB_EVASION = 0.04, DESGASTE = 0.0072, CAMBIOS_MAX = 3;
// Ranked. En las ocasiones claras el que ataca elige tiro potente (emblema) o colocado (segundo ataque)
// y el arquero elige achicar o esperar. Achicar le gana al potente y esperar al colocado.
// El potente pega más y puede ser crítico. El colocado arriesga menos si el arquero adivina.
export const OC = { UMBRAL: 3, MAX: 6, COLOCADO: 2, P_ACIERTA: -9, P_FALLA: 5, C_ACIERTA: -6, C_FALLA: 4 };
const UMBRAL_FORMA_CANSANCIO = 0.6, UMBRAL_BANCO = 0.4;
// Cambios del 55' al 85'. Después del 85' solo por lesión. En el entretiempo solo sale quien juega muy mal.
// Como en el fútbol real los cambios van en ventanas. Cada equipo tiene 3 paradas (el entretiempo no cuenta)
// y en una misma parada pueden salir varios. Si un equipo para el juego, el otro aprovecha más seguido.
const BONO_HERMANOS = 8;   // remate del Huracán Fantasma (Shedinja y Ninjask juntos)
const CAMBIOS_DESDE = 55, CAMBIOS_HASTA = 85, AGUANTE_CAMBIO = 0.55, NOTA_CAMBIO = 5.8, NOTA_ENTRETIEMPO = 5.4;
const VENTANAS_MAX = 3, AGUANTE_JUNTO = 0.62, NOTA_JUNTO = 5.95;   // en una parada también salen los que vienen justos

const PESO_FINALIZA = { DC: 5, EXT: 3, MCO: 3, MB: 1.5, MC: 1.5, MCD: .5, LAT: .7, DFC: .4, POR: 0 };
const PESO_CREA = { MC: 3, MCO: 3, MB: 2.5, LAT: 2, EXT: 2, MCD: 1.5, DC: 1, DFC: .6, POR: .1 };
const PESO_DEFIENDE = { DFC: 3, LAT: 2, MCD: 2, MC: 1, MB: .8, MCO: .3, EXT: .3, DC: .2, POR: 0 };
const GASTO_ROL = { POR: .3, DFC: .85, LAT: 1.15, MB: 1.2, MC: 1.1, MCD: 1.0, MCO: 1.0, EXT: 1.15, DC: 1.0 };
const log = (x) => 1 / (1 + Math.exp(-x));

class Jug {
  constructor(p, casilla, perfil, titular = true, obj = null) {
    Object.assign(this, { p, c: casilla, perfil, obj, titular });
    this.aguante = 1; this.nota = 6; this.tocado = false;
    this.focusUsada = false; this.bayaUsada = false;
    this.forma = false; this.regla = p.alt ? p.alt.r : null;
    this.goles = 0; this.asist = 0; this.golesCriticos = 0; this.minEntrada = 0;
    this.atajadas = 0; this.recibidos = 0;   // solo para las estadísticas de balance (no tocan el azar)
    this.bono = 0;  // capitán y sinergia Eevee
    this.mp = null; this.megaOn = false;   // forma Mega (si trae la marca mega) y si está megaevolucionado ahora
  }
  get n() { return nombreCorto(this.p); }
  get rol() { return this.c.rol; }
  get tipos() { return this.megaOn ? this.mp.t : this.forma && this.p.alt ? this.p.alt.t : this.p.t; }
  get nombreForma() { return this.p.alt ? this.p.alt.n : ""; }
  at(k) {
    const base = this.megaOn ? this.mp.a : this.forma && this.p.alt ? this.p.alt.a : this.p.a;
    const v = (base[k] + bonoObj(this.obj, k, this.p, this.c?.rol) + (k === "POR" && this.c?.rol !== "POR" ? 0 : this.bono)) * (0.8 + 0.2 * this.aguante);
    return this.tocado ? v * 0.88 : v;
  }
  gastar() {
    let tasa = DESGASTE * GASTO_ROL[this.rol] * (1.2 - this.p.a.FIS / 200);
    if (this.p.shiny) tasa *= 0.9;
    if (this.megaOn) tasa *= this.cansa;
    if (this.ritmo) tasa *= this.ritmo;   // descanso de la semana (PokéNav)
    if (this.obj === "restos") tasa *= 0.75; else if (this.obj === "vidasfera") tasa *= 1.3;
    this.aguante = Math.max(0, this.aguante - tasa);
  }
  tiene(oid) { return this.obj === oid; }
  golpeCritico() {
    if (this.tiene("banda_focus") && !this.focusUsada) { this.focusUsada = true; return false; }
    this.tocado = true; return true;
  }
}

class Equipo {
  constructor(eq, lado) {
    this.nombre = eq.nombre; this.lado = lado; this.casillas0 = eq.casillas;
    this.cancha = eq.casillas.map((c) => new Jug(c.jug.p, c, c.jug.perfil, true, c.jug.obj || null));
    // Mega. El jugador trae la marca (c.jug.mega) y se transforma solo un rato en cada tiempo (revisarMega). Una por equipo.
    const iMega = eq.casillas.findIndex((c) => c.jug.mega && megaDe(c.jug.p));
    if (iMega >= 0) this.cancha[iMega].mp = megaDe(eq.casillas[iMega].jug.p);
    this.iMega = iMega;
    this.banca = eq.banca.map((b) => new Jug(b.p, null, b.perfil, false, b.obj || null));
    this.salieron = []; this.cambios = 0; this.ventanas = 0; this.goles = 0; this.peorDiferencia = 0; this.penales = null;
    this.pref = eq.prefCambios || null;   // "cantera" o "experiencia": a quién prefiere el DT al hacer cambios
    // Capitán: +3 a todo. Si no eligieron, lo es el que mejor rinde en su puesto.
    if (eq.capitan == null || !this.cancha[eq.capitan]) {
      let mejor = -1, r = -1;
      this.cancha.forEach((j, i) => { if (j.rol !== "POR" && j.p.aj[j.rol] > r) { r = j.p.aj[j.rol]; mejor = i; } });
      eq.capitan = mejor;
    }
    if (eq.capitan != null && this.cancha[eq.capitan]) { this.cancha[eq.capitan].bono += 3; this.cancha[eq.capitan].capitan = true; }
    // Sinergia Eevee: con 2 o más eeveeluciones en cancha, cada una suma +2 a todas (tope +8). Una sola no activa nada.
    // La de la banca cuenta como si ya hubiera entrado (se suma a las de la cancha).
    const nEevee = this.cancha.filter((j) => esEevee(j.p)).length;
    for (const j of [...this.cancha, ...this.banca]) if (esEevee(j.p)) { const n = nEevee + (j.titular ? 0 : 1); if (n >= 2) j.bono += Math.min(8, 2 * n); }
  }
  portero() { return this.cancha.find((j) => j.rol === "POR"); }
  medio() {
    const m = this.cancha.filter((j) => j.c.linea === "MED").map((j) => (j.at("PAS") + j.at("REG") + j.at("DEF")) / 3);
    const d = this.cancha.filter((j) => j.c.linea === "DEF").map((j) => j.at("PAS"));
    const prom = (v) => v.reduce((s, x) => s + x, 0) / Math.max(1, v.length);
    return prom(m) * 0.8 + prom(d) * 0.2;
  }
}

// La Mega. Minutos en que megaevoluciona y cuánto dura según la inspiración del partido (0 a 1).
// Primera ronda 20 minutos, final 40. Mientras está Mega se cansa más, y más en los partidos grandes.
export const MEGA_INICIOS = [10, 55];
export const duracionMega = (insp = 0.5) => Math.round(20 + 20 * insp);
export const cansancioMega = (insp = 0.5) => 1.15 + 0.35 * insp;

export class Partido {
  // ida = goles del partido de ida [A, B] cuando este es la vuelta. Se define por el global.
  // ocasiones = Ranked con elecciones. elecciones[n] = [ataque "P"|"C"|null, arquero "A"|"E"|null], null = la elige el motor.
  constructor(eqA, eqB, rng, { eliminatoria = false, ida = null, ocasiones = false, elecciones = [], inspiracion = 0.5, frescura = null } = {}) {
    this.inspiracion = inspiracion;   // 0 a 1, cuánto pesa el partido (en las Copas, la ronda). Alarga la Mega y la cansa más.
    this.ocasiones = ocasiones; this.elecciones = elecciones || []; this.nOc = 0;
    this.A = new Equipo(eqA, "A"); this.B = new Equipo(eqB, "B");
    for (const e of [this.A, this.B]) if (e.iMega >= 0) e.cancha[e.iMega].cansa = cansancioMega(inspiracion);
    // frescura = [A, B]. Multiplica el cansancio de cada equipo (menos de 1 = llega descansado). Sin frescura todo queda igual.
    if (frescura) [this.A, this.B].forEach((e, i) => { if (frescura[i] && frescura[i] !== 1) for (const j of [...e.cancha, ...e.banca]) j.ritmo = frescura[i]; });
    // Plantel completo en orden fijo, para mostrar las notas en vivo durante el relato
    this.plantel = [this.A, this.B].flatMap((eq) => [...eq.cancha, ...eq.banca].map((j) => [eq, j]));
    this.rng = rng; this.eliminatoria = eliminatoria; this.ida = ida;
    this.lineas = []; this.eventos = []; this._jugada = null; this._nivel = 0; this._previa = true;
    this.stats = { criticos: 0, golesCriticos: 0, evasiones: 0, remates: 0, cambios: 0, golesSuplentes: 0, golesShiny: 0, objetos: 0, pasesInmune: 0 };
  }

  decir(m, plantilla, kw = {}, { nivel = 2, tipo = "normal", lado = null, extra = null } = {}) {
    const texto = formato(Array.isArray(plantilla) ? this.rng.choice(plantilla) : plantilla, kw);
    // ev y f conectan la línea con la jugada y su fase, para animar la cancha
    const linea = { m, t: texto, tipo, lado, s: this.foto(), ev: this._jugada ? this._evIdx : null, f: this._jugada ? this._fase : null, ...(extra || {}) };
    if (this._jugada) this._jugada.push({ ...linea, prev: this._previa });
    else this.lineas.push({ ...linea, n: nivel, prev: false });
  }
  // Estado de cada jugador en este momento: nota×10, goles, asistencias y si está en cancha (1), en la banca (0) o ya salió (2)
  foto() {
    return this.plantel.map(([eq, j]) => Math.round(Math.max(1, Math.min(10, j.nota)) * 10) * 64 + Math.min(3, j.goles) * 16 + Math.min(3, j.asist) * 4 + (eq.cancha.includes(j) ? 1 : eq.salieron.includes(j) ? 2 : 0));
  }
  subir(n) { this._nivel = Math.max(this._nivel, n); }
  elegir(js, pesos, excluir = null) {
    const c = js.filter((j) => j !== excluir && (pesos[j.rol] || 0) > 0);
    // el revulsivo que entró desde la banca busca el gol (solo al rematar)
    const peso = (j) => (pesos === PESO_FINALIZA && j.revulsivo ? Math.max(pesos[j.rol], PESO_FINALIZA.DC) * j.revulsivo.gol : pesos[j.rol]);
    return this.rng.choices(c, c.map(peso));
  }
  // Compañero para descargar cuando el rival es inmune al tipo del que tiene la pelota. Null si nadie le hace nada.
  companeroUtil(at, a, rival) {
    const pesos = at.cancha.map((j) => (j === a || j.rol === "POR" || efectividad(j.p.em[1], rival.tipos) === 0 ? 0 : (PESO_FINALIZA[j.rol] || 0) + .3));
    return pesos.some((x) => x > 0) ? this.rng.choices(at.cancha, pesos) : null;
  }
  marcador() { return [this.A.goles, this.B.goles]; }

  llegada(m, at, de) {
    this._jugada = []; this._nivel = 0; this._previa = true; this._rematador = null;
    this._evIdx = this.eventos.length; this._fase = "crea";
    this._ev = { min: m, equipo: at.lado };
    const golesAntes = at.goles;
    this._llegada(m, at, de);
    for (const j of at.cancha) if (j.regla === "al_atacar") j.forma = false;
    const r = this._rematador;
    if (r && r.regla === "al_rematar") {
      r.forma = !r.forma;
      this.decir(m, r.forma ? R.FORMA_ON.al_rematar : R.FORMA_OFF.al_rematar, { a: r.n, f: r.nombreForma }, { lado: at.lado });
    }
    this._ev.resultado = at.goles > golesAntes ? "gol" : this._nivel >= 1 ? "remate" : "recupera";
    this.eventos.push(this._ev);
    for (const l of this._jugada) this.lineas.push({ ...l, n: this._nivel });
    this._jugada = null;
  }

  _llegada(m, at, de) {
    const rng = this.rng, L = { lado: at.lado };
    let a = this.elegir(at.cancha, PESO_FINALIZA);
    let c = this.elegir(at.cancha, PESO_CREA, a);
    const d = this.elegir(de.cancha, PESO_DEFIENDE);
    const g = de.portero();
    const xy = (j, propio) => (propio ? [j.c.x, j.c.y] : [100 - j.c.x, 100 - j.c.y]);
    Object.assign(this._ev, { crea: c.p, creaXY: xy(c, true), defiende: d.p, defiendeXY: xy(d, false), arquero: g.p });

    for (const j of [c, a]) {
      if (j.regla === "al_atacar" && !j.forma) {
        j.forma = true;
        this.decir(m, R.FORMA_ON.al_atacar, { a: j.n, f: j.nombreForma }, L);
      }
    }
    const banda = ["LAT", "MB", "EXT"].includes(c.rol) && ["I", "D"].includes(c.c.lado);
    const natural = banda && (c.perfil === "A" || (c.c.lado === "I") === (c.perfil === "Z"));
    let bonusTiro = 0, tipo, vAt, vDe;
    if (banda && natural && rng.random() < 0.6) {
      tipo = "centro"; this.decir(m, R.CENTRO, { c: c.n, a: a.n }, L);
      vAt = a.at("AER") * .7 + c.at("PAS") * .3; vDe = d.at("AER");
    } else if (banda && c.rol === "EXT" && (!natural || c.perfil === "A") && rng.random() < 0.5) {
      tipo = "cierra"; a = c; this.decir(m, R.CIERRA, { c: c.n }, L);
      vAt = a.at("REG"); vDe = d.at("DEF"); bonusTiro = 3;
    } else if (c.at("PAS") > 70 && rng.random() < 0.4) {
      tipo = "filtrado"; this.decir(m, R.FILTRADO, { c: c.n, a: a.n }, L);
      vAt = a.at("RIT") * .5 + c.at("PAS") * .5; vDe = d.at("DEF") * .6 + d.at("RIT") * .4;
    } else {
      tipo = "jugada"; this.decir(m, R.JUGADA, { a: a.n, d: d.n }, L);
      vAt = a.at("REG"); vDe = d.at("DEF");
    }
    // Si el rival que lo marca es inmune a su tipo, no se mete al mano a mano. Descarga con un compañero que sí le haga algo.
    if (efectividad(a.p.em[1], d.tipos) === 0) {
      const b = this.companeroUtil(at, a, d);
      if (b) {
        this.stats.pasesInmune++;
        this.decir(m, R.PASE_DUELO_INMUNE, { a: a.n, b: b.n, d: d.n }, L);
        c = a; a = b; tipo = "jugada"; bonusTiro = 0;
        vAt = a.at("REG"); vDe = d.at("DEF");
      }
    }
    // Superguarda con la pelota. Si el ataque del que lo marca no es súper eficaz, no se la pueden quitar.
    // Se saca la marca y descarga (con Ninjask en cancha, siempre a su hermano). Si es súper eficaz, queda KO.
    let sgAt = false;
    if (superguarda(a.p) && !a.ko) {
      const tD = d.p.em[1];
      if (efectividad(tD, a.tipos) >= 2) {
        Object.assign(this._ev, { tipo, finaliza: a.p, finalizaXY: xy(a, true) });
        this._fase = "recupera"; this.subir(1);
        a.ko = true; a.tocado = true; a.nota -= .5; d.nota += .2;
        this.decir(m, R.SUPERGUARDA_KO, { a: d.n, d: a.n, t: TIPOS_ES[tD] || tD }, { ...L, extra: { r: [a.p, "Pain"] } });
        return;
      }
      sgAt = true; this.stats.superguarda = (this.stats.superguarda || 0) + 1;
      this.decir(m, R.SUPERGUARDA_ATAQUE, { a: a.n, d: d.n }, L);
      const h = at.cancha.find((j) => j.p.id === HERMANO_SUPERGUARDA);
      const b = h || this.companeroUtil(at, a, g);
      if (b) {
        if (!h) this.decir(m, R.SUPERGUARDA_PASE, { a: a.n, b: b.n }, L);
        c = a; a = b; tipo = "jugada"; bonusTiro = h ? 0 : -4;   // con 14 de PAS el pase le llega incómodo (a su hermano no)
      }
    }
    // Los hermanos de muda. Si Shedinja y Ninjask arman la jugada juntos, sale el Huracán Fantasma.
    if (c !== a && [c, a].some((j) => superguarda(j.p)) && [c, a].some((j) => j.p.id === HERMANO_SUPERGUARDA)) {
      bonusTiro += BONO_HERMANOS; this.subir(1);
      this.decir(m, R.HURACAN_FANTASMA, { a: a.n, c: c.n }, L);
    }
    Object.assign(this._ev, { tipo, finaliza: a.p, finalizaXY: xy(a, true) });
    this._fase = "duelo";

    const tAt = a.p.em[1];
    let ft = factorDuelo(tAt, d.tipos);
    const ef = efectividad(tAt, d.tipos);
    if (a.tiene("cinturon_experto") && ef >= 2) ft *= 2;
    vAt += ft;
    const tEs = TIPOS_ES[tAt] || tAt;

    if (d.tiene("casco_dentado")) {
      a.aguante = Math.max(0, a.aguante - CASCO_DANO);
      if (rng.random() < .25) this.objeto(m, R.OBJ_CASCO, { a: a.n, d: d.n }, L);
    }
    let gana;
    if (d.tiene("polvo_brillo") && rng.random() < POLVO_PROB) {
      this._fase = "recupera";
      this.objeto(m, R.OBJ_POLVO, { a: a.n, d: d.n }, L); d.nota += .15; return;
    }
    // Superguarda. Lo que no es súper eficaz no le hace nada. Lo súper eficaz lo deja KO (sale lesionado).
    const sg = !sgAt && superguarda(d.p) && !d.ko;
    if (sg && ef < 2) {
      this._fase = "recupera"; this.stats.superguarda = (this.stats.superguarda || 0) + 1;
      this.decir(m, R.SUPERGUARDA, { a: a.n, d: d.n, t: tEs }, L);
      d.nota += .3; a.nota -= .05; return;
    }
    if (sgAt) gana = true;
    else if (sg) {
      d.ko = true; d.tocado = true; d.nota -= .5; gana = true; this.subir(1);
      this.decir(m, R.SUPERGUARDA_KO, { a: a.n, d: d.n, t: tEs }, { ...L, extra: { r: [d.p, "Pain"] } });
    } else if (a.tiene("garra_rapida") && rng.random() < GARRA_PROB) {
      this.objeto(m, R.OBJ_GARRA, { a: a.n, d: d.n }, L); gana = true;
    } else if (rng.random() < PROB_EVASION) {
      this.stats.evasiones++; this.decir(m, R.EVASION, { a: a.n, d: d.n }, L); gana = true;
    } else {
      gana = rng.random() < log((vAt - vDe) / ESCALA_DUELO);
      if (gana) {
        this.decir(m, tipo === "centro" ? R.DUELO_AEREO_GANA : R.DUELO_GANA, { a: a.n, d: d.n }, L);
        if (ef >= 2 && rng.random() < .5) this.decir(m, R.EFICAZ, { d: d.n, a: a.n, t: tEs }, L);
      } else {
        this._fase = "recupera";
        if (ef === 0) this.decir(m, R.INMUNE, { a: a.n, d: d.n }, L);
        else {
          this.decir(m, R.DUELO_PIERDE, { d: d.n }, L);
          if (ef <= .5 && rng.random() < .5) this.decir(m, R.POCO_EFICAZ, { d: d.n, t: tEs }, L);
        }
        d.nota += .15; a.nota -= .05; return;
      }
    }
    d.nota -= .1; a.nota += .1;
    if (d.regla === "primer_golpe" && !d.forma) {
      d.forma = true; this.decir(m, R.FORMA_ON.primer_golpe, { a: d.n, f: d.nombreForma }, L);
    }
    // Las lesiones tempranas son raras: antes del 20' un cuarto de la probabilidad, antes del 45' un 60%
    if (rng.random() < PROB_CRITICO / 2 * (m < 20 ? .25 : m < 45 ? .6 : 1) && !d.tocado) {
      if (d.golpeCritico()) { this.decir(m, R.CRITICO_DUELO, { d: d.n }, { ...L, extra: { r: [d.p, "Pain"] } }); this.subir(1); }
      else this.objeto(m, R.OBJ_FOCUS, { d: d.n }, L);
    }

    // Remate
    this.stats.remates++; this.subir(1); this._previa = false;
    let usaEmblema = a.tiene("cinta_eleccion") || rng.random() < 0.35;
    // Si su ataque no le hace nada al arquero (Rayo contra un tipo Tierra), no lo usa. Se la toca a un compañero que sí pueda.
    if (usaEmblema && efectividad(a.p.em[1], g.tipos) === 0) {
      const b = this.companeroUtil(at, a, g);
      this._fase = "pase";
      if (b) {
        this.stats.pasesInmune++;
        this.decir(m, R.PASE_INMUNE, { a: a.n, b: b.n, g: g.n, m: a.p.em[0] }, L);
        c = a; a = b; bonusTiro = 0; tipo = "pase";
        this._ev.remata = a.p; this._ev.remataXY = xy(a, true);
        usaEmblema = a.tiene("cinta_eleccion") || rng.random() < 0.35;
      } else {
        this.decir(m, R.SIN_PASE_INMUNE, { a: a.n, g: g.n, m: a.p.em[0] }, L);
        usaEmblema = false;
      }
    }
    this._rematador = a; this._fase = "remate";
    const [emN, emT, emP] = a.p.em;
    let q, ajuste = 0;
    if (this.ocasiones && this.nOc < OC.MAX && a.at("TIR") + bonusTiro - g.at("POR") >= OC.UMBRAL) {
      // Ocasión clara. Los dos sorteos se hacen siempre, así el relato previo no cambia al elegir.
      const n = this.nOc++, rA = rng.random(), rG = rng.random();
      const [n2, t2] = segundoAtaque(a.p), cinta = a.tiene("cinta_eleccion");
      const el = this.elecciones[n] || [];
      const atq = cinta ? "P" : el[0] || (rA < .5 ? "P" : "C"), arq = el[1] || (rG < .5 ? "A" : "E");
      this.subir(2);
      this.decir(m, R.OCASION, { a: a.n, g: g.n }, { ...L, tipo: "ocasion", extra: { oc: n, a: a.p, g: g.p, cinta,
        ataques: [[emN, emT, efectividad(emT, g.tipos)], [n2, t2, efectividad(t2, g.tipos)]] } });
      usaEmblema = atq === "P";
      this.decir(m, usaEmblema ? R.EMBLEMA : R.COLOCADO, { a: a.n, m: usaEmblema ? emN : n2 }, L);
      const acierta = usaEmblema === (arq === "A");
      this.decir(m, arq === "A" ? R.ACHICA : R.ESPERA, { g: g.n }, { ...L, extra: { oc: n, atq, arq } });
      q = a.at("TIR") + bonusTiro + factorDuelo(usaEmblema ? emT : t2, g.tipos) * .5;
      if (usaEmblema) q += (emP - 80) / 8; else q += OC.COLOCADO;
      ajuste = usaEmblema ? (acierta ? OC.P_ACIERTA : OC.P_FALLA) : (acierta ? OC.C_ACIERTA : OC.C_FALLA);
    } else {
      if (usaEmblema) this.decir(m, R.EMBLEMA, { a: a.n, m: emN }, L);
      else this.decir(m, R.REMATE, { a: a.n }, L);
      q = a.at("TIR") + bonusTiro + factorDuelo(emT, g.tipos) * .5;
      if (usaEmblema) q += (emP - 80) / 8;
    }
    if (tipo === "centro") q = q * .6 + a.at("AER") * .4;
    q += ajuste;
    const critico = usaEmblema && rng.random() < PROB_CRITICO * (a.tiene("lupa") ? 1.5 : 1);
    let gol;
    if (critico) {
      this.stats.criticos++;
      if (a.tiene("lupa")) this.objeto(m, R.OBJ_LUPA, { a: a.n }, L);
      gol = true;
    } else if (rng.random() < PROB_EVASION * .75 * (g.tiene("polvo_brillo") ? 2 : 1)) {
      this.stats.evasiones++; this._fase = "atajada"; this.decir(m, R.ATAJADA_IMPOSIBLE, { g: g.n }, { ...L, tipo: "atajada", extra: { r: [g.p, "Inspired"] } });
      this.subir(2); g.nota += .6; g.atajadas++; return;
    } else gol = rng.random() < BASE_GOL * log((q - g.at("POR")) / ESCALA_REMATE);

    if (gol) {
      this.subir(2); this._fase = "gol"; at.goles++; a.goles++; a.nota += 1.2; g.recibidos++;
      if (c !== a) { c.asist++; c.nota += .5; }
      g.nota -= .4; d.nota -= .2;
      if (critico) {
        this.stats.golesCriticos++; a.golesCriticos++;
        this.decir(m, R.GOL_CRITICO, { a: a.n, m: emN }, { ...L, tipo: "gol", extra: { r: [a.p, "Joyous"] } });
      } else this.decir(m, R.GOL, { a: a.n, g: g.n }, { ...L, tipo: "gol", extra: { r: [a.p, "Joyous"] } });
      if (a.p.shiny) { this.stats.golesShiny++; this.decir(m, R.GOL_SHINY, { a: a.p.n }, L); }
      if (!a.titular) { this.stats.golesSuplentes++; this.decir(m, a.revulsivo ? R.GOL_REVULSIVO : R.ENTRA_HEROE, { a: a.n }, L); }
      this.decir(m, `${this.A.nombre} ${this.A.goles} - ${this.B.goles} ${this.B.nombre}`, {}, { tipo: "marcador" });
      de.peorDiferencia = Math.min(de.peorDiferencia, de.goles - at.goles);
    } else {
      this._fase = "atajada"; this.decir(m, R.ATAJADA, { g: g.n }, { ...L, extra: { r: [a.p, "Sad"] } }); g.nota += .3; g.atajadas++;   // atajada o afuera, el que remató queda triste
    }
  }

  // Devuelve cuántos cambios hizo el equipo en esta parada. parada=true si el rival ya detuvo el juego en este minuto.
  revisarCambios(min, eq, et, entretiempo = false, parada = false) {
    if (eq.cambios >= CAMBIOS_MAX || !eq.banca.length) return 0;
    const enVentana = entretiempo || (min >= CAMBIOS_DESDE && min <= CAMBIOS_HASTA);
    const quedan = entretiempo || eq.ventanas < VENTANAS_MAX;   // sin ventanas libres solo se cambia por lesión
    const cands = [];
    for (const j of eq.cancha) {
      if (j.tocado) cands.push([100, "lesion", j]);
      else if (!quedan) continue;
      else if (entretiempo && j.rol !== "POR" && !(j.minEntrada > 0)) {
        if (j.nota < NOTA_ENTRETIEMPO) cands.push([100 - j.nota, "rendimiento", j]);
      } else if (enVentana && j.rol !== "POR" && !(j.minEntrada > 0)) {   // al que entró desde la banca no se le saca, salvo lesión
        let urg = 0;
        if (j.aguante < AGUANTE_CAMBIO) urg += (AGUANTE_CAMBIO - j.aguante) * 150;
        if (j.nota < NOTA_CAMBIO) urg += (NOTA_CAMBIO - j.nota) * 25;
        if (urg > 0) cands.push([urg, j.aguante < AGUANTE_CAMBIO ? "cansancio" : "rendimiento", j]);
        else if (j.aguante < AGUANTE_JUNTO || j.nota < NOTA_JUNTO) cands.push([0, j.aguante < AGUANTE_JUNTO ? "cansancio" : "rendimiento", j]);
      }
    }
    // Con el revulsivo en la banca el DT no espera. Desde el 58' saca al que peor juega para meterlo.
    if (!cands.length && quedan && min >= 58 && min <= CAMBIOS_HASTA && eq.banca.some((x) => revulsivo(x.p))) {
      const libres = eq.cancha.filter((j) => j.rol !== "POR" && !(j.minEntrada > 0));
      if (libres.length) cands.push([12, "revulsivo", libres.reduce((b, x) => (x.nota < b.nota ? x : b))]);
    }
    if (!cands.length || (!parada && cands.every((c) => c[0] <= 0))) return 0;
    cands.sort((x, y) => y[0] - x[0]);   // orden estable, así todos los dispositivos sacan al mismo
    const [urg, motivo] = cands[0];
    if (motivo !== "lesion" && !entretiempo && this.rng.random() > (parada ? Math.max(.3, Math.min(.85, urg / 25)) : Math.min(.6, urg / 40))) return 0;
    // Ya se detuvo el juego. Salen juntos los que tienen apuro (las lesiones siempre).
    // Los que vienen justos (sin apuro) completan una parada de a dos como mucho.
    const salen = [];
    for (const c of cands) {
      if (salen.length >= Math.min(CAMBIOS_MAX - eq.cambios, eq.banca.length)) break;
      if (!salen.length || c[1] === "lesion" || (quedan && (c[0] > 0 || salen.length < 2))) salen.push(c);
    }
    const n = salen.length;
    if (!entretiempo && salen.some((c) => c[1] !== "lesion")) eq.ventanas++;
    const o = { nivel: 1, tipo: "cambio", lado: eq.lado };
    salen.forEach(([, mot, sale], i) => {
      // El DT elige al que mejor rinde en ese puesto. Con preferencia, los canteranos (o los ya evolucionados) suman 8.
      const valor = (x) => ratingEn(x.p, sale.c, x.perfil) + (eq.pref === "cantera" ? (x.p.evo ? 8 : 0) : eq.pref === "experiencia" ? (x.p.evo ? 0 : 8) : 0) + (revulsivo(x.p) ? 20 : 0);
      const entra = eq.banca.reduce((b, x) => (valor(x) > valor(b) ? x : b));
      eq.banca.splice(eq.banca.indexOf(entra), 1);
      entra.c = sale.c; entra.minEntrada = min;
      if (entra.regla === "desde_banca" || entra.regla === "banco_sano") entra.forma = true;
      const rev = revulsivo(entra.p);
      if (rev) { entra.revulsivo = rev; entra.bono += rev.bono; }
      eq.cancha[eq.cancha.indexOf(sale)] = entra;
      eq.salieron.push(sale); eq.cambios++; this.stats.cambios++;
      if (mot === "lesion") this.decir(et, sale.ko ? R.LESION_SUPERGUARDA : R.LESION, { d: sale.n }, o);
      const plantilla = n === 1 ? R.CAMBIO : i === 0 ? R.CAMBIO_VARIOS[n === 2 ? 0 : 1] : R.CAMBIO_OTRO;
      // Si sale megaevolucionado, vuelve a su forma (en el panel también)
      const megaFin = sale.megaOn ? { pi: this.plantel.findIndex(([, x]) => x === sale), p: sale.p } : null;
      if (megaFin) sale.megaOn = false;
      this.decir(et, plantilla, { eq: eq.nombre, sale: sale.n, entra: entra.n }, { ...o, extra: { sale: sale.p, entra: entra.p, ...(megaFin ? { megaFin } : {}) } });
      if ((n === 1 || mot === "lesion") && !sale.ko) this.decir(et, R.MOTIVO[mot], { sale: sale.n }, o);   // en una ventana el motivo se cuenta solo si es lesión
      if (rev) this.decir(et, R.REVULSIVO, { a: entra.n }, o);
      if (entra.forma) this.decir(et, R.FORMA_ENTRA[entra.regla], { a: entra.n, f: entra.nombreForma }, o);
    });
    return n;
  }

  // Megaevoluciona al 10' y al 55'. Dura más en los partidos grandes (inspiración), pero se cansa más mientras está Mega.
  revisarMega(m, et, eq, j) {
    const pi = this.plantel.findIndex(([, x]) => x === j), ci = eq.casillas0.indexOf(j.c);
    if (!j.megaOn && MEGA_INICIOS.includes(m)) {
      const dur = duracionMega(this.inspiracion);
      j.megaOn = true; j.megaHasta = m + dur;
      const plant = this.inspiracion >= 0.75 ? R.MEGA_ON_INSPIRADO : this.inspiracion <= 0.25 ? R.MEGA_ON_APAGADO : R.MEGA_ON;
      this.decir(et, plant, { a: j.n, f: nombreCorto(j.mp), d: dur }, { lado: eq.lado, tipo: "mega", extra: { mega: { on: true, pi, ci, p: j.mp } } });
    } else if (j.megaOn && m === j.megaHasta) {
      j.megaOn = false;
      this.decir(et, R.MEGA_OFF, { a: j.n, f: nombreCorto(j.mp) }, { lado: eq.lado, tipo: "mega", extra: { mega: { on: false, pi, ci, p: j.p } } });
    }
  }

  objeto(m, plantilla, kw, opts = {}) { this.stats.objetos++; this.decir(m, plantilla, kw, opts); }

  jugar() {
    const rng = this.rng;
    this.decir("0", R.INICIO, { eq: this.A.nombre, rival: this.B.nombre }, { tipo: "inicio" });
    // Shedinja en cancha se anuncia. Si juega con Ninjask, los hermanos de muda.
    for (const eq of [this.A, this.B]) {
      const s = eq.cancha.find((j) => superguarda(j.p));
      if (!s) continue;
      const h = eq.cancha.find((j) => j.p.id === HERMANO_SUPERGUARDA);
      this.decir("0", h ? R.SUPERGUARDA_HERMANOS : R.SUPERGUARDA_INICIO, { a: s.n, b: h ? h.n : "" }, { nivel: 1, lado: eq.lado });
    }
    for (const j of [...this.A.cancha, ...this.B.cancha]) {
      if (j.regla === "banco_sano") {
        j.forma = true;
        this.decir("0", R.FORMA_ENTRA.banco_sano, { a: j.n, f: j.nombreForma }, { nivel: 1 });
      }
    }
    const add1 = rng.randint(1, 3), add2 = rng.randint(2, 6);
    const minutos = [];
    for (let m = 1; m < 46 + add1; m++) minutos.push(m);
    for (let m = 46; m < 91 + add2; m++) minutos.push(m);
    minutos.forEach((m, i) => {
      const et = i < 45 + add1 && m > 45 ? `45+${m - 45}` : m > 90 ? `90+${m - 90}` : String(m);
      if (i === 45 + add1) {
        this.decir(null, `${R.ENTRETIEMPO[0]} ${this.A.nombre} ${this.A.goles} - ${this.B.goles} ${this.B.nombre}.`, {}, { tipo: "entretiempo" });
        for (const j of [...this.A.cancha, ...this.B.cancha]) j.aguante = Math.min(1, j.aguante + .08);
        // en el entretiempo solo se cambia a quien está jugando muy mal
        for (const eq of [this.A, this.B]) this.revisarCambios(45, eq, "ET", true);
      }
      const hizo = new Map();
      for (const eq of [this.A, this.B]) {
        for (const j of eq.cancha) {
          j.gastar();
          if (j.mp) this.revisarMega(m, et, eq, j);
          if (j.regla === "bajo_50" && !j.forma && j.aguante < UMBRAL_FORMA_CANSANCIO) {
            j.forma = true; this.decir(et, R.FORMA_ON.bajo_50, { a: j.n, f: j.nombreForma }, { nivel: 1, lado: eq.lado });
          } else if (j.regla === "banco_sano" && j.forma && j.aguante < UMBRAL_BANCO) {
            j.forma = false; this.decir(et, R.FORMA_OFF.banco_sano, { a: j.n }, { nivel: 1, lado: eq.lado });
          }
          if (j.tiene("baya_zidra") && !j.bayaUsada && j.aguante < .35) {
            j.bayaUsada = true; j.aguante = Math.min(1, j.aguante + .3);
            this.objeto(et, R.OBJ_BAYA, { a: j.n }, { nivel: 0, lado: eq.lado });
          }
        }
        hizo.set(eq, this.revisarCambios(m, eq, et));
      }
      // Si un equipo paró el juego para cambiar, el otro tiene otra opción en el mismo minuto
      if (hizo.get(this.A) || hizo.get(this.B)) {
        for (const eq of [this.A, this.B]) if (!hizo.get(eq)) this.revisarCambios(m, eq, et, false, true);
      }
      if (rng.random() < PROB_ATAQUE) {
        const mA = this.A.medio() ** EXP_POSESION, mB = this.B.medio() ** EXP_POSESION;
        const [at, de] = rng.random() < mA / (mA + mB) ? [this.A, this.B] : [this.B, this.A];
        this.llegada(et, at, de);
      } else if (rng.random() < .03) {
        const eq = rng.choice([this.A, this.B]);
        this.decir(et, R.POSESION, { eq: eq.nombre, c: this.elegir(eq.cancha, PESO_CREA).n }, { nivel: 0, lado: eq.lado });
      }
    });
    this.decir(null, `${R.FINAL[0]} ${this.A.nombre} ${this.A.goles} - ${this.B.goles} ${this.B.nombre}.`, {}, { tipo: "final" });
    const [ia, ib] = this.ida || [0, 0];
    if (this.ida) this.decir(null, `Global ${this.A.nombre} ${this.A.goles + ia} - ${this.B.goles + ib} ${this.B.nombre}.`, {}, { tipo: "final" });
    if (this.eliminatoria && this.A.goles + ia === this.B.goles + ib) this.tandaPenales();
    return this.resumen();
  }

  tandaPenales() {
    const rng = this.rng;
    this.decir(null, R.PENALES_INICIO, {}, { tipo: "penal" });
    const pat = { A: [...this.A.cancha].filter((j) => j.rol !== "POR").sort((x, y) => y.at("TIR") - x.at("TIR")),
      B: [...this.B.cancha].filter((j) => j.rol !== "POR").sort((x, y) => y.at("TIR") - x.at("TIR")) };
    const marc = { A: 0, B: 0 }, tiros = { A: 0, B: 0 };
    // En los 5 primeros se corta apenas uno ya no puede alcanzar al otro con lo que le queda.
    const decidida = () => marc.A > marc.B + Math.max(0, 5 - tiros.B) || marc.B > marc.A + Math.max(0, 5 - tiros.A);
    let ronda = 0;
    tanda: for (;;) {
      for (const [eq, riv] of [[this.A, this.B], [this.B, this.A]]) {
        if (ronda < 5 && decidida()) break tanda;
        tiros[eq.lado]++;
        const j = pat[eq.lado][ronda % pat[eq.lado].length], g = riv.portero();
        const p = Math.max(.55, Math.min(.92, .76 + (j.at("TIR") - g.at("POR")) / 150));
        if (rng.random() < p) { marc[eq.lado]++; this.decir(null, R.PENAL_GOL, { a: j.n, g: g.n }, { tipo: "penal", lado: eq.lado, extra: { ok: 1, pj: j.p, r: [j.p, "Joyous"] } }); }
        else this.decir(null, R.PENAL_FALLA, { a: j.n, g: g.n }, { tipo: "penal", lado: eq.lado, extra: { ok: 0, pj: j.p, r: [j.p, "Crying"] } });
      }
      ronda++;
      if (ronda < 5 ? decidida() : marc.A !== marc.B) break;
    }
    this.A.penales = marc.A; this.B.penales = marc.B;
    const gan = marc.A > marc.B ? this.A.nombre : this.B.nombre;
    this.decir(null, R.PENALES_FIN, { eq: gan, pa: marc.A, pb: marc.B }, { tipo: "final" });
  }

  ganador() {
    let a = this.A.goles + (this.ida?.[0] || 0), b = this.B.goles + (this.ida?.[1] || 0);
    if (a === b && this.A.penales !== null) { a = this.A.penales; b = this.B.penales; }
    return a > b ? "A" : b > a ? "B" : null;
  }

  resumen() {
    const todos = [];
    for (const eq of [this.A, this.B]) for (const j of [...eq.cancha, ...eq.salieron]) todos.push([eq.lado, j]);
    const fig = todos.reduce((b, x) => (x[1].nota > b[1].nota ? x : b));
    return {
      goles: [this.A.goles, this.B.goles],
      penales: this.A.penales !== null ? [this.A.penales, this.B.penales] : null,
      global: this.ida ? [this.A.goles + this.ida[0], this.B.goles + this.ida[1]] : null,
      ganador: this.ganador(),
      remontada: { A: this.A.peorDiferencia <= -1, B: this.B.peorDiferencia <= -1 },
      figura: fig, jugadores: todos, stats: this.stats,
      lineas: this.lineas, eventos: this.eventos,
      plantel: this.plantel.map(([eq, j]) => ({ lado: eq.lado, p: j.p, etq: j.titular ? j.c.etq : "", titular: j.titular, c: j.titular ? j.c : null, perfil: j.perfil, capitan: Boolean(j.capitan), obj: j.obj || null })),
    };
  }
}

export function simular(eqA, eqB, rng, opts) { return new Partido(eqA, eqB, rng, opts).jugar(); }

// Filtra el relato según el detalle elegido
export function filtrar(lineas, detalle) {
  if (detalle === "completo") return lineas;
  if (detalle === "goles") return lineas.filter((l) => l.n >= 2 && !l.prev);
  const out = [];
  let ultimo = null;
  for (const l of lineas) {
    if (l.n >= 2) { out.push(l); ultimo = null; }
    else if (l.n === 1 && !l.prev) {
      const juntar = ultimo && ultimo.m === l.m && l.m !== null &&
        ((l.tipo === "normal" && ultimo.tipo === "normal") || (l.tipo === "cambio" && ultimo.tipo === "cambio" && ultimo.lado === l.lado));   // una ventana de cambios va en una sola línea
      if (juntar) {
        ultimo.t += " " + l.t; if (l.r) ultimo.r = l.r;   // la cara es la del que cierra la jugada
        if (l.tipo === "cambio") {
          if (l.s) ultimo.s = l.s;
          if (l.sale && ultimo.sale) ultimo.mas = [...(ultimo.mas || []), { sale: l.sale, entra: l.entra }];
          else if (l.sale) Object.assign(ultimo, { sale: l.sale, entra: l.entra });
        }
      } else { const c = { ...l }; out.push(c); ultimo = c; }
    }
  }
  return out;
}
