// Música de Poké FC. Busca archivos en musica/<nombre>.mp3 y, si no existen, toca una pista original de 8 bits.
// La música vive aparte, en Cloudflare R2, separada del código del juego
const CARPETA = "https://musica.pokefc.com/";
let actual = null, audio = null, sinte = null, vol = 0.5, mudo = false, listo = false, pendiente = null;
let manual = null, sonando = "", alCambiar = () => {};
let aleatorio = false, bucle = false;   // modos del reproductor (para canciones elegidas a mano)
// Lista para el reproductor: [grupo, archivo, título]
export const PISTAS = [["General", "menu", "Menú · Pueblo Paleta"], ["General", "draft", "Draft · Centro Pokémon"], ["General", "previa", "Previa · Liga Pokémon"], ["General", "partido", "Partido · Combate de Entrenador"], ["General", "partido-lider", "Partido · Líder de Gimnasio"], ["General", "final", "Final · Campeón"], ["General", "victoria", "Victoria"], ["General", "campeon", "Hall de la Fama"], ["General", "derrota", "Derrota"], ["General", "liga-bebe", "Liga Bebé"], ["General", "copa-dia", "Copa del día"], ["Kanto", "ciudad-verde", "Ciudad Verde"], ["Kanto", "ciudad-plateada", "Ciudad Plateada"], ["Kanto", "ciudad-celeste", "Ciudad Celeste"], ["Kanto", "ciudad-carmin", "Ciudad Carmín"], ["Kanto", "ciudad-azulona", "Ciudad Azulona"], ["Kanto", "ciudad-fucsia", "Ciudad Fucsia"], ["Kanto", "ciudad-azafran", "Ciudad Azafrán"], ["Kanto", "isla-canela", "Isla Canela"], ["Johto", "ciudad-malva", "Ciudad Malva"], ["Johto", "pueblo-azalea", "Pueblo Azalea"], ["Johto", "ciudad-trigal", "Ciudad Trigal"], ["Johto", "ciudad-iris", "Ciudad Iris"], ["Johto", "ciudad-olivo", "Ciudad Olivo"], ["Johto", "ciudad-orquidea", "Ciudad Orquídea"], ["Johto", "pueblo-caoba", "Pueblo Caoba"], ["Johto", "ciudad-endrino", "Ciudad Endrino"], ["Hoenn", "ciudad-petalia", "Ciudad Petalia"], ["Hoenn", "ciudad-ferrica", "Ciudad Férrica"], ["Hoenn", "pueblo-azuliza", "Pueblo Azuliza"], ["Hoenn", "ciudad-malvalona", "Ciudad Malvalona"], ["Hoenn", "pueblo-lavacalda", "Pueblo Lavacalda"], ["Hoenn", "ciudad-arborada", "Ciudad Arborada"], ["Hoenn", "ciudad-algaria", "Ciudad Algaria"], ["Hoenn", "arrecipolis", "Arrecípolis"], ["Hoenn", "ciudad-colosalia", "Ciudad Colosalia"], ["Sinnoh", "ciudad-pirita", "Ciudad Pirita"], ["Sinnoh", "ciudad-vetusta", "Ciudad Vetusta"], ["Sinnoh", "ciudad-corazon", "Ciudad Corazón"], ["Sinnoh", "ciudad-rocavelo", "Ciudad Rocavelo"], ["Sinnoh", "ciudad-pradera", "Ciudad Pradera"], ["Sinnoh", "pueblo-caelestis", "Pueblo Caelestis"], ["Sinnoh", "ciudad-canal", "Ciudad Canal"], ["Sinnoh", "ciudad-puntaneva", "Ciudad Puntaneva"], ["Sinnoh", "ciudad-marina", "Ciudad Marina"], ["Teselia", "ciudad-gres", "Ciudad Gres"], ["Teselia", "ciudad-esmalte", "Ciudad Esmalte"], ["Teselia", "ciudad-porcelana", "Ciudad Porcelana"], ["Teselia", "ciudad-mayolica", "Ciudad Mayólica"], ["Teselia", "ciudad-fayenza", "Ciudad Fayenza"], ["Teselia", "ciudad-loza", "Ciudad Loza"], ["Teselia", "ciudad-teja", "Ciudad Teja"], ["Teselia", "ciudad-caolin", "Ciudad Caolín"], ["Teselia", "ciudad-engobe", "Ciudad Engobe"], ["Teselia", "ciudad-hormigon", "Ciudad Hormigón"], ["Teselia", "ciudad-marga", "Ciudad Marga"], ["Kalos", "ciudad-novarte", "Ciudad Novarte"], ["Kalos", "ciudad-luminalia", "Ciudad Luminalia"], ["Kalos", "ciudad-relieve", "Ciudad Relieve"], ["Kalos", "ciudad-yantra", "Ciudad Yantra"], ["Kalos", "ciudad-tempera", "Ciudad Témpera"], ["Kalos", "ciudad-romantis", "Ciudad Romantis"], ["Kalos", "ciudad-fluxus", "Ciudad Fluxus"], ["Kalos", "ciudad-fractal", "Ciudad Fractal"], ["Alola", "pueblo-lilii", "Pueblo Lilii"], ["Alola", "ciudad-konikoni", "Ciudad Konikoni"], ["Alola", "pueblo-po", "Pueblo Po"], ["Galar", "ciudad-piston", "Ciudad Pistón"], ["Galar", "pueblo-hoyuelo", "Pueblo Hoyuelo"], ["Galar", "pueblo-amura", "Pueblo Amura"], ["Galar", "ciudad-artejo", "Ciudad Artejo"], ["Galar", "pueblo-ladera", "Pueblo Ladera"], ["Galar", "pueblo-plie", "Pueblo Plié"], ["Galar", "pueblo-auriga", "Pueblo Auriga"], ["Galar", "pueblo-crampon", "Pueblo Crampón"], ["Galar", "ciudad-puntera", "Ciudad Puntera"], ["Paldea", "pueblo-pirotin", "Pueblo Pirotín"], ["Paldea", "pueblo-altamia", "Pueblo Altamía"], ["Paldea", "ciudad-leudal", "Ciudad Leudal"], ["Paldea", "ciudad-cantara", "Ciudad Cántara"], ["Paldea", "pueblo-mestura", "Pueblo Mestura"], ["Paldea", "pueblo-hozkailu", "Pueblo Hozkailu"], ["Paldea", "pueblo-alforno", "Pueblo Alforno"]];
// Volumen medido de cada archivo (dB RMS). El reproductor compensa para que todas suenen parecido.
const NIVEL = {"menu": -19, "draft": -14, "previa": -10, "partido": -11, "partido-lider": -12, "final": -13, "victoria": -12, "campeon": -17, "derrota": -20, "liga-bebe": -21, "copa-dia": -17, "ciudad-verde": -22, "ciudad-plateada": -22, "ciudad-celeste": -23, "ciudad-carmin": -22, "ciudad-azulona": -24, "ciudad-fucsia": -24, "ciudad-azafran": -22, "isla-canela": -23, "ciudad-malva": -23, "pueblo-azalea": -24, "ciudad-trigal": -22, "ciudad-iris": -21, "ciudad-olivo": -23, "ciudad-orquidea": -22, "pueblo-caoba": -23, "ciudad-endrino": -24, "ciudad-petalia": -24, "ciudad-ferrica": -24, "pueblo-azuliza": -24, "ciudad-malvalona": -23, "pueblo-lavacalda": -22, "ciudad-arborada": -23, "ciudad-algaria": -23, "arrecipolis": -23, "ciudad-colosalia": -24, "ciudad-pirita": -23, "ciudad-vetusta": -23, "ciudad-corazon": -23, "ciudad-rocavelo": -22, "ciudad-pradera": -23, "pueblo-caelestis": -22, "ciudad-canal": -22, "ciudad-puntaneva": -24, "ciudad-marina": -24, "ciudad-gres": -22, "ciudad-esmalte": -23, "ciudad-porcelana": -23, "ciudad-mayolica": -23, "ciudad-fayenza": -22, "ciudad-loza": -24, "ciudad-teja": -23, "ciudad-caolin": -24, "ciudad-engobe": -23, "ciudad-hormigon": -20, "ciudad-marga": -14, "ciudad-novarte": -14, "ciudad-luminalia": -25, "ciudad-relieve": -23, "ciudad-yantra": -23, "ciudad-tempera": -23, "ciudad-romantis": -22, "ciudad-fluxus": -16, "ciudad-fractal": -12, "pueblo-lilii": -23, "ciudad-konikoni": -22, "pueblo-po": -23, "ciudad-piston": -24, "pueblo-hoyuelo": -23, "pueblo-amura": -24, "ciudad-artejo": -23, "pueblo-ladera": -19, "pueblo-plie": -22, "pueblo-auriga": -23, "pueblo-crampon": -23, "ciudad-puntera": -22, "pueblo-pirotin": -23, "pueblo-altamia": -19, "ciudad-leudal": -22, "ciudad-cantara": -22, "pueblo-mestura": -23, "pueblo-hozkailu": -23, "pueblo-alforno": -22};
const OBJETIVO = -23;
const ganancia = (n) => (NIVEL[n] == null ? 1 : Math.pow(10, (OBJETIVO - NIVEL[n]) / 20));
const volDe = (n) => Math.min(1, vol * ganancia(n));
// Segundos a saltar al inicio (menu trae la cola de la ruta antes del tema)
const INICIO = { menu: 1.15 };
const TITULO = Object.fromEntries(PISTAS.map(([, n, t]) => [n, t]));
export const modos = () => ({ aleatorio, bucle });
export function modoAleatorio(v) { aleatorio = v; if (v) siguiente(0, true); alCambiar(); }
export function modoBucle(v) { bucle = v; if (audio && manual) { audio.rep = bucle; audio.loop = bucle && !INICIO[sonando]; } alCambiar(); }
const alAzar = () => { let n; do n = PISTAS[Math.floor(Math.random() * PISTAS.length)][1]; while (n === sonando && PISTAS.length > 1); return n; };
export const estado = () => ({ sonando, titulo: !listo ? "Toca cualquier parte para empezar" : TITULO[sonando] || "Música original de respaldo", manual: !!manual, pausado: mudo });
export const enCambio = (f) => { alCambiar = f; };
// Elegir una pista a mano. Queda fija hasta volver al modo automático.
export function elegir(nombre) { manual = nombre; actual = null; tocar(nombre, { forzar: true }); }
export function automatico() { manual = null; const p = pendiente; actual = null; if (p) tocar(p); }
export function siguiente(delta = 1, azar = aleatorio) {
  if (azar) { elegir(alAzar()); return; }
  const i = PISTAS.findIndex(([, n]) => n === sonando);
  elegir(PISTAS[(i + (delta || 1) + PISTAS.length) % PISTAS.length][1]);
}
const existe = new Map();   // nombre -> true/false (para no reintentar)

export function configurar({ volumen = 0.5, silencio = false } = {}) { vol = volumen; mudo = silencio; }
export const silenciado = () => mudo;

export function volumen(v) {
  vol = v;
  if (audio) audio.volume = volDe(sonando);
  if (sinte) sinte.gain.gain.value = vol * 0.18;
}
export function silenciar(s) {
  mudo = s;
  if (mudo) parar(); else { actual = null; if (manual) tocar(manual, { forzar: true }); else if (pendiente) tocar(pendiente); }
  alCambiar();
}

// Los navegadores no dejan sonar nada hasta el primer toque de la persona
document.addEventListener("pointerdown", () => {
  if (listo) return;
  listo = true;
  if (!mudo) { actual = null; if (manual) tocar(manual, { forzar: true }); else if (pendiente) tocar(pendiente); }
}, { once: false });

// Al salir del navegador (o cambiar de pestaña o app) la música se detiene, y vuelve al regresar
const oculto = () => document.visibilityState === "hidden";
function alOcultar() {
  if (oculto()) soltar();
  else if (!mudo) {
    if (audio) retomar(audio);
    if (sinte) sinte.ctx.resume().catch(() => {});
  }
}
// En Android, un audio en pausa deja el reproductor en las notificaciones. Por eso se suelta el archivo y se recuerda dónde iba.
function soltar() {
  if (audio && audio.getAttribute("src")) {
    audio.pos = audio.currentTime; audio.pause();
    audio.removeAttribute("src"); audio.load();
  }
  if (sinte) sinte.ctx.suspend().catch(() => {});
}
function retomar(a) {
  if (a.getAttribute("src")) { a.play().catch(() => {}); return; }
  a.src = a.url;
  a.addEventListener("loadedmetadata", () => { a.currentTime = a.pos || 0; }, { once: true });
  a.play().catch(() => {});
}
document.addEventListener("visibilitychange", alOcultar);
window.addEventListener("pagehide", soltar);

const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const pistaPueblo = (ciudad) => (ciudad ? slug(ciudad) : null);

function parar() {
  if (audio) { audio.pause(); audio.removeAttribute("src"); audio.load(); audio = null; }
  if (sinte) { sinte.parar(); sinte = null; }
}

// tocar("menu") o tocar(["ciudad-celeste", "previa"]) para probar en orden
export async function tocar(nombres, { loop = true, forzar = false } = {}) {
  const lista = [].concat(nombres).filter(Boolean);
  if (!forzar) pendiente = lista;
  if (manual && !forzar) return;   // el jugador eligió una pista a mano
  const clave = lista.join("|");
  if (clave === actual) return;
  if (mudo || !listo) return;
  actual = clave;
  parar();
  for (const n of lista) {
    if (existe.get(n) === false) continue;
    const a = new Audio(`${CARPETA}${n}.mp3`);
    a.url = a.src;
    const repetir = manual ? bucle : loop, t0 = INICIO[n] || 0;
    a.rep = repetir; a.loop = repetir && !t0; a.volume = volDe(n);
    if (t0) a.currentTime = t0;
    a.onended = () => {
      if (a.rep) { a.currentTime = t0; if (!oculto()) a.play().catch(() => {}); }
      else if (manual) siguiente(1);
    };
    const ok = await new Promise((r) => { a.oncanplay = () => r(true); a.onerror = () => r(false); a.load(); });
    existe.set(n, ok);
    if (!ok) continue;
    if (actual !== clave) return;   // cambió mientras cargaba
    audio = a; sonando = n; alCambiar();
    if (oculto()) { a.pos = a.currentTime; a.removeAttribute("src"); a.load(); } else a.play().catch(() => {});
    return;
  }
  if (actual !== clave) return;
  sonando = ""; alCambiar();
  sinte = sintetizar(ANIMO[lista[lista.length - 1]] || "tranquilo", loop);
}

// ---------- Respaldo: música original generada en el navegador ----------
const ANIMO = { menu: "tranquilo", draft: "tranquilo", "liga-bebe": "tranquilo", previa: "previa", partido: "partido",
  "partido-lider": "partido", "copa-dia": "partido", final: "final", victoria: "fanfarria", campeon: "fanfarria", derrota: "triste" };
// Notas en semitonos desde La 220 Hz. null = silencio.
const TEMAS = {
  tranquilo: { bpm: 96, mel: [7, 9, 11, 12, 11, 9, 7, null, 4, 7, 9, 7, 4, 2, 0, null, 7, 9, 11, 12, 14, 12, 11, 9, 7, 4, 2, 4, 7, null, null, null],
    bajo: [0, 0, 7, 7, 5, 5, 7, 7] },
  previa: { bpm: 118, mel: [0, 4, 7, 12, 7, 4, 0, null, 2, 5, 9, 14, 9, 5, 2, null, 4, 7, 11, 16, 11, 7, 4, null, 7, 11, 14, 19, 14, 11, 7, null],
    bajo: [0, 0, 2, 2, 4, 4, 7, 7] },
  partido: { bpm: 148, mel: [12, null, 12, 14, 15, null, 14, 12, 10, null, 10, 12, 14, 12, 10, 7, 12, null, 12, 14, 15, 17, 19, 17, 15, 14, 12, 10, 12, null, null, null],
    bajo: [0, 0, -2, -2, -4, -4, -2, -2] },
  final: { bpm: 156, mel: [12, 12, 15, 12, 17, 15, 12, 10, 12, 12, 15, 19, 17, 15, 14, 12, 8, 8, 12, 8, 14, 12, 8, 7, 8, 10, 12, 14, 15, 14, 12, null],
    bajo: [0, 0, -4, -4, -7, -7, -5, -5] },
  fanfarria: { bpm: 132, mel: [0, 4, 7, 12, null, 7, 12, null, 14, 12, 11, 12, null, null, null, null], bajo: [0, 0, 5, 7], unaVez: true },
  triste: { bpm: 80, mel: [12, 10, 8, 7, null, 5, 7, 8, 7, null, 3, 5, 3, 0, null, null], bajo: [-4, -4, -5, -5, -7, -7, -5, -5] },
};

function sintetizar(animo, loop) {
  const T = TEMAS[animo];
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const gain = ctx.createGain(); gain.gain.value = vol * 0.18; gain.connect(ctx.destination);
  const paso = 60 / T.bpm / 2;   // corcheas
  const hz = (n) => 220 * Math.pow(2, n / 12);
  let vivo = true, t0 = ctx.currentTime + 0.05, i = 0;
  const nota = (tipo, f, ini, dur, v) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo; o.frequency.value = f;
    g.gain.setValueAtTime(v, ini); g.gain.exponentialRampToValueAtTime(0.001, ini + dur);
    o.connect(g); g.connect(gain); o.start(ini); o.stop(ini + dur + 0.02);
  };
  const programar = () => {
    if (!vivo) return;
    while (t0 < ctx.currentTime + 0.6) {
      const m = T.mel[i % T.mel.length];
      if (m !== null) nota("square", hz(m + 12), t0, paso * 0.9, 0.5);
      if (i % 4 === 0) nota("triangle", hz(T.bajo[(i / 4) % T.bajo.length] - 12), t0, paso * 3.6, 0.9);
      if (i % 2 === 0 && animo !== "tranquilo" && animo !== "triste") nota("square", 2000, t0, 0.02, 0.08);
      t0 += paso; i++;
      if (T.unaVez && i >= T.mel.length && !loop) { vivo = false; break; }
      if (T.unaVez && i >= T.mel.length) { vivo = false; break; }
    }
    if (vivo) setTimeout(programar, 200);
  };
  programar();
  if (oculto()) ctx.suspend().catch(() => {});
  return { gain, ctx, parar() { vivo = false; gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05); setTimeout(() => ctx.close(), 400); } };
}
