// Música de Poké FC. Busca archivos en musica/<nombre>.mp3 y, si no existen, toca una pista original de 8 bits.
// La música vive aparte, en Cloudflare R2, separada del código del juego
const CARPETA = "https://musica.pokefc.com/";
let actual = null, audio = null, sinte = null, vol = 0.5, mudo = false, listo = false, pendiente = null;
const existe = new Map();   // nombre -> true/false (para no reintentar)

export function configurar({ volumen = 0.5, silencio = false } = {}) { vol = volumen; mudo = silencio; }
export const silenciado = () => mudo;

export function volumen(v) {
  vol = v;
  if (audio) audio.volume = vol;
  if (sinte) sinte.gain.gain.value = vol * 0.18;
}
export function silenciar(s) {
  mudo = s;
  if (mudo) parar(); else if (pendiente || actual) { const n = pendiente || actual; actual = null; tocar(n); }
}

// Los navegadores no dejan sonar nada hasta el primer toque de la persona
document.addEventListener("pointerdown", () => {
  if (listo) return;
  listo = true;
  if (pendiente && !mudo) { const n = pendiente; actual = null; tocar(n); }
}, { once: false });

const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const pistaPueblo = (ciudad) => (ciudad ? slug(ciudad) : null);

function parar() {
  if (audio) { audio.pause(); audio = null; }
  if (sinte) { sinte.parar(); sinte = null; }
}

// tocar("menu") o tocar(["ciudad-celeste", "previa"]) para probar en orden
export async function tocar(nombres, { loop = true } = {}) {
  const lista = [].concat(nombres).filter(Boolean);
  const clave = lista.join("|");
  if (clave === actual) return;
  pendiente = lista;
  if (mudo || !listo) return;
  actual = clave;
  parar();
  for (const n of lista) {
    if (existe.get(n) === false) continue;
    const a = new Audio(`${CARPETA}${n}.mp3`);
    a.loop = loop; a.volume = vol;
    const ok = await new Promise((r) => { a.oncanplay = () => r(true); a.onerror = () => r(false); a.load(); });
    existe.set(n, ok);
    if (!ok) continue;
    if (actual !== clave) return;   // cambió mientras cargaba
    audio = a;
    a.play().catch(() => {});
    return;
  }
  if (actual !== clave) return;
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
  return { gain, parar() { vivo = false; gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05); setTimeout(() => ctx.close(), 400); } };
}
