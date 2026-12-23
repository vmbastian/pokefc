// Conexión con Firebase. Inicio de sesión con Google, colección en la nube y ranking de la Copa del día.
// Si no hay configuración, todo esto queda apagado y el juego sigue funcionando sin cuentas.
import { firebaseConfig } from "./firebase-config.js?v=202612231518";

const V = "13.4.0";
let fb = null;

export const nubeActiva = () => !!firebaseConfig;
export const nubeLista = () => !!fb;
// usuario(): cuenta de verdad. Los invitados anónimos (solo para entrar a un duelo) no cuentan como sesión.
export const usuario = () => (fb && fb.auth.currentUser && !fb.auth.currentUser.isAnonymous ? fb.auth.currentUser : null);
export const sesion = () => (fb ? fb.auth.currentUser : null);
export const esInvitado = () => !!sesion()?.isAnonymous;
// Cuentas de desarrollador (Bastián). Se guarda solo la huella sha-256 de "pokefc-dev:" + uid, no el uid.
// La primera es su cuenta de Google en Poké FC y la segunda su Discord, por si entra con Discord sin enlazar.
const HUELLAS_DEV = ["884cd97bc7bf8c261df26a6acf04ec2f24d09d0d210386ae5021268e167ac6ca", "d728f3a8805ab04c92e7885b9a0a2c584245959b3586a5b62755128525e7f00a"];
export async function esDev() {
  const u = usuario();
  return !!u && (await revisarDevs([u.uid]), uidDev(u.uid));
}
// Para pintar su nombre de otro color donde salga. revisarDevs calcula las huellas que falten y dice si apareció uno nuevo.
const DEVS = new Map();
export const uidDev = (uid) => DEVS.get(uid) === true;
export async function revisarDevs(uids) {
  let nuevo = false;
  for (const u of new Set(uids)) if (u && !DEVS.has(u)) {
    const es = HUELLAS_DEV.includes(await sha(`pokefc-dev:${u}`));
    DEVS.set(u, es); if (es) nuevo = true;
  }
  return nuevo;
}
// Nombre de color, la recompensa por estar en el Discord. Todos los colores viven en un solo documento (colores/todos,
// {uid: color}) que se lee una vez por visita. Solo el Worker lo escribe, después de revisar que la persona está en el servidor.
export const COLORES_NOMBRE = ["rojo", "naranjo", "amarillo", "verde", "turquesa", "celeste", "azul", "morado", "rosado"];
// Degradados prismáticos, solo para las cuentas dev (el Worker lo revisa)
export const DEGRADADOS_DEV = ["aurora", "prisma", "fuego", "oceano", "galaxia"];
const COLORES = new Map();
export const colorDe = (uid) => (uid && COLORES.get(uid)) || "";
let colores = null;
// El equipo (🛠️ Dev y 🟨 Árbitro en el Discord) también lleva nombre prismático. El bot del Worker mantiene colores/equipo
// ({uid: "dev" | "arbitro"}) al día con los roles del servidor, así al dar o quitar el rol cambia solo.
const EQUIPO = new Map();
export const rolEquipo = (uid) => (uid && EQUIPO.get(uid)) || (uidDev(uid) ? "dev" : "");
export function cargarColores() {
  const leer = (d) => fb.F.getDoc(fb.F.doc(fb.db, "colores", d)).then((s) => Object.entries(s.exists() ? s.data() : {}));
  colores ||= Promise.all([leer("todos"), leer("equipo").catch(() => [])]).then(([todos, equipo]) => {
    for (const [u, c] of todos) if (COLORES_NOMBRE.includes(c) || DEGRADADOS_DEV.includes(c)) COLORES.set(u, c);
    for (const [u, r] of equipo) if (r === "dev" || r === "arbitro") EQUIPO.set(u, r);
    return true;
  }).catch(() => { colores = null; return false; });
  return colores;
}
// Devuelve { ok } o { falta: "enlazar" | "unirse" } si todavía no se puede
export async function elegirColor(c) {
  const u = usuario(); if (!u) return { falta: "cuenta" };
  const r = await fetch(`${AUTH}/discord/color`, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ token: await u.getIdToken(), c }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || r.status);
  if (d.ok) { if (c) COLORES.set(u.uid, c); else COLORES.delete(u.uid); }
  return d;
}
// Invitado: entra a una sala sin cuenta, solo con un nombre
export async function entrarInvitado(nombre) {
  const u = sesion()?.isAnonymous ? sesion() : (await fb.A.signInAnonymously(fb.auth)).user;
  await fb.A.updateProfile(u, { displayName: nombre });
  return u;
}

export async function iniciarNube(alCambiarUsuario) {
  if (!firebaseConfig) return false;
  const base = `https://www.gstatic.com/firebasejs/${V}`;
  const [A0, A, F] = await Promise.all([import(`${base}/firebase-app.js`), import(`${base}/firebase-auth.js`), import(`${base}/firebase-firestore.js`)]);
  const app = A0.initializeApp(firebaseConfig);
  fb = { auth: A.getAuth(app), db: F.getFirestore(app), A, F };
  cargarColores();
  A.onAuthStateChanged(fb.auth, (u) => alCambiarUsuario(u && !u.isAnonymous ? u : null));
  return true;
}

export async function entrar() {
  const proveedor = new fb.A.GoogleAuthProvider();
  await fb.A.signInWithPopup(fb.auth, proveedor);
}
// X y Discord. El Worker hace el intercambio OAuth y devuelve un token de Firebase.
export const AUTH = "https://auth.pokefc.com";
export const PROVEEDORES_LISTOS = { x: true, discord: true };
// Se recuerda dónde estaba (por ejemplo /room/ABCDE) para volver ahí después de entrar
export function entrarCon(prov) {
  try { sessionStorage.setItem("pfc_volver", location.pathname); } catch (e) { /* nada */ }
  location.href = `${AUTH}/${prov}/entrar`;
}
// Enlazar X o Discord al perfil actual. El token de sesión va por POST, no en la dirección.
export async function enlazarCon(prov) {
  const token = await fb.auth.currentUser.getIdToken(true);
  const f = document.createElement("form");
  f.method = "POST"; f.action = `${AUTH}/${prov}/enlazar`;
  const i = document.createElement("input");
  i.type = "hidden"; i.name = "token"; i.value = token;
  f.appendChild(i); document.body.appendChild(f); f.submit();
}
// Botón de Discord. Entra al servidor con el idioma de la web y, si hay sesión, enlaza la cuenta para dar los roles solo.
// Se abre en otra pestaña. Si algo falla, el Worker manda a la invitación normal.
export const UNIRSE_LISTO = true; // el Worker ya tiene la ruta /discord/unirse
export async function unirseDiscord(idioma) {
  window.open("about:blank", "pfc_discord"); // se abre al tiro para que el navegador no la bloquee
  const f = document.createElement("form");
  f.method = "POST"; f.target = "pfc_discord"; f.action = `${AUTH}/discord/unirse?l=${encodeURIComponent(idioma)}`;
  const u = usuario();
  if (u) {
    const i = document.createElement("input");
    i.type = "hidden"; i.name = "token"; i.value = await u.getIdToken();
    f.appendChild(i);
  }
  document.body.appendChild(f); f.submit(); f.remove();
}
export async function enlazarGoogle() {
  await fb.A.linkWithPopup(fb.auth.currentUser, new fb.A.GoogleAuthProvider());
  await guardarPerfil({ enlaces: { google: true } });
}
export async function entrarConToken({ t, n, f, p, enl }) {
  const r = await fb.A.signInWithCustomToken(fb.auth, t);
  // Solo se rellena lo que falta. Si ya tenía nombre o foto (por ejemplo de Google), se respetan.
  if (!enl && ((n && !r.user.displayName) || (f && !r.user.photoURL)))
    await fb.A.updateProfile(r.user, { displayName: r.user.displayName || n || null, photoURL: r.user.photoURL || f || null });
  // Se guarda la foto de cada cuenta enlazada para poder elegirla en Mi cuenta
  if (p) await guardarPerfil({ enlaces: { [p]: true }, ...(f ? { fotos: { [p]: String(f).slice(0, 500) } } : {}) });
  return r.user;
}
export const conGoogle = () => !!usuario()?.providerData.some((d) => d.providerId === "google.com");
export async function cambiarNombre(nombre) {
  await fb.A.updateProfile(fb.auth.currentUser, { displayName: nombre });
  await guardarPerfil({ nombre, nick: true });
}

// ----- Perfil (avatar, nombre y cuentas enlazadas) -----
export async function bajarPerfil() {
  const u = usuario(); if (!u) return {};
  const s = await fb.F.getDoc(fb.F.doc(fb.db, "usuarios", u.uid));
  return s.exists() ? s.data() : {};
}
export async function guardarPerfil(datos) {
  const u = usuario(); if (!u) return;
  await fb.F.setDoc(fb.F.doc(fb.db, "usuarios", u.uid), datos, { merge: true });
}

export async function salir() { await fb.A.signOut(fb.auth); }

// ----- Colección -----
export async function bajarColeccion() {
  const u = usuario(); if (!u) return null;
  const s = await fb.F.getDoc(fb.F.doc(fb.db, "usuarios", u.uid));
  return s.exists() ? s.data().coleccion || null : null;
}
export async function subirColeccion(col) {
  const u = usuario(); if (!u) return;
  await fb.F.setDoc(fb.F.doc(fb.db, "usuarios", u.uid),
    { nombre: (u.displayName || "Entrenador").slice(0, 40), coleccion: col, actualizado: fb.F.serverTimestamp() }, { merge: true });
}

// ----- Partida en curso (para seguir en otro dispositivo) -----
export async function guardarPartida(p) {
  const u = usuario(); if (!u) return;
  await fb.F.setDoc(fb.F.doc(fb.db, "usuarios", u.uid), { partida: p ? JSON.stringify(p) : "" }, { merge: true });
}
export async function bajarPartida() {
  const u = usuario(); if (!u) return null;
  const s = await fb.F.getDoc(fb.F.doc(fb.db, "usuarios", u.uid));
  const j = s.exists() ? s.data().partida : "";
  return j ? JSON.parse(j) : null;
}

// ----- Copa del día -----
// Cada cuenta puede registrar un solo resultado por día (las reglas no permiten editarlo después).
export async function enviarCopaDia(fecha, { equipo, puntaje, ronda, dif, gf = 0, campeon, foto, alineacion = "" }) {
  const u = usuario(); if (!u) return false;
  const ref = fb.F.doc(fb.db, "copaDia", fecha, "resultados", u.uid);
  if ((await fb.F.getDoc(ref)).exists()) return false;
  await fb.F.setDoc(ref, { nombre: (u.displayName || "Entrenador").slice(0, 40), foto: String(fotoCuenta(u) || foto || fotoVisible(u)).slice(0, 500),
    equipo: String(equipo).slice(0, 30), puntaje, ronda, dif, gf, campeon: !!campeon, alineacion: String(alineacion).slice(0, 400), ts: fb.F.serverTimestamp() });
  return true;
}
export async function rankingCopaDia(fecha, n = 25) {
  const F = fb.F;
  const q = F.query(F.collection(fb.db, "copaDia", fecha, "resultados"), F.orderBy("puntaje", "desc"), F.limit(n));
  const filas = (await F.getDocs(q)).docs.map((d) => ({ uid: d.id, ...d.data() }));
  await revisarDevs(filas.map((f) => f.uid));
  return filas;
}

// ----- Salas online (duelos entre amigos) -----
// salas/{codigo}: anfitrión, invitado, semilla y el equipo de cada uno cuando termina su draft.
// Limpieza. Cada documento online lleva "expira". El Worker de Cloudflare borra lo vencido cada 10 minutos
// (worker/auth.js, limpiarVencidos). Ver firebase/README.md.
const MIN = 60000, HORA = 60 * MIN, DIA = 24 * HORA;
const expira = (ms) => fb.F.Timestamp.fromMillis(Date.now() + ms);
// Vida de cada cosa. La sala de duelo se renueva con cada equipo y revancha. El torneo en espera se renueva con el latido
// del anfitrión, al empezar tiene 3 horas, al terminar quedan 20 minutos para ver la tabla y si el anfitrión lo cierra vence ya.
const VIDA = { sala: 2 * HORA, torneoEspera: 30 * MIN, torneoJugando: 3 * HORA, torneoFinal: 20 * MIN, cola: 10 * MIN };
// Foto que ven los demás (Torneo LIVE, rankings). Por defecto el entrenador. La de una cuenta enlazada (Google, Discord o X)
// solo si la persona la elige en Mi cuenta. app.js registra de dónde sale esa elección.
let prefFoto = () => ({ foto: "", dt: "" });
export const fijarFoto = (fn) => { prefFoto = fn; };
const fotoCuenta = () => prefFoto().foto || "";
const fotoVisible = (u) => fotoCuenta(u) || prefFoto().dt || "";
const yo = () => { const u = sesion(); return { uid: u.uid, nombre: (u.displayName || "Entrenador").slice(0, 40), foto: fotoCuenta(u) }; };
export async function crearSala(modo = "normal") {
  const letras = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let i = 0; i < 5; i++) {
    const codigo = Array.from({ length: 5 }, () => letras[Math.floor(Math.random() * letras.length)]).join("");
    const ref = fb.F.doc(fb.db, "salas", codigo);
    try {
      await fb.F.runTransaction(fb.db, async (tx) => {
        if ((await tx.get(ref)).exists()) throw new Error("ocupado");
        tx.set(ref, { codigo, modo, anfitrion: yo(), invitado: null, semilla: `duelo-${codigo}-${Date.now()}`,
          equipos: {}, revancha: 0, creada: fb.F.serverTimestamp(), expira: expira(VIDA.sala) });
      });
      return codigo;
    } catch (e) { if (e.message !== "ocupado") throw e; }
  }
  throw new Error("No se pudo crear la sala");
}
export async function unirseSala(codigo) {
  const ref = fb.F.doc(fb.db, "salas", codigo);
  return fb.F.runTransaction(fb.db, async (tx) => {
    const s = await tx.get(ref);
    if (!s.exists()) return "no-existe";
    const d = s.data(), u = yo();
    if (d.anfitrion.uid === u.uid || d.invitado?.uid === u.uid) return "ok";
    if (d.invitado) return "llena";
    tx.update(ref, { invitado: u });
    return "ok";
  });
}
export const escucharSala = (codigo, cb) => fb.F.onSnapshot(fb.F.doc(fb.db, "salas", codigo), (s) => cb(s.exists() ? s.data() : null));
export const subirEquipoSala = (codigo, eqJSON) => fb.F.updateDoc(fb.F.doc(fb.db, "salas", codigo), { [`equipos.${sesion().uid}`]: eqJSON, expira: expira(VIDA.sala) });
// Marca un campo de la sala (listos para empezar, votos de velocidad)
export const marcarSala = (codigo, ruta, valor) => fb.F.updateDoc(fb.F.doc(fb.db, "salas", codigo), { [ruta]: valor });
export const leerSala = async (codigo) => { const s = await fb.F.getDoc(fb.F.doc(fb.db, "salas", codigo)); return s.exists() ? s.data() : null; };
// Ranked. Escribe un campo de la sala solo si nadie lo escribió antes. Así, si los dos escriben a la vez,
// gana el primero y los dos ven lo mismo (sirve para las elecciones y para marcar al rival como ausente).
export function ponerSiFalta(codigo, ruta, valor) {
  const ref = fb.F.doc(fb.db, "salas", codigo);
  return fb.F.runTransaction(fb.db, async (tx) => {
    const s = await tx.get(ref);
    const actual = ruta.split(".").reduce((o, k) => (o == null ? undefined : o[k]), s.data());
    if (actual !== undefined) return actual;
    tx.update(ref, { [ruta]: valor });
    return valor;
  });
}
export const revanchaSala = (codigo, n) => fb.F.updateDoc(fb.F.doc(fb.db, "salas", codigo), { equipos: {}, revancha: n, semilla: `duelo-${codigo}-${Date.now()}`, expira: expira(VIDA.sala) });

// ----- Cola para jugar contra alguien al azar -----
// cola/{uid}: quien espera rival. El que encuentra a otro esperando crea la sala (como anfitrión) y le avisa en su documento.
// Ranked usa su propia cola (colaRanked, solo con cuenta) y prefiere al rival con el Elo más cercano.
const VIGENCIA_COLA = 45000;   // una entrada sin latido por 45 s se ignora
export function buscarRival(alEsperar = () => {}, { ranked = false, elo = ELO_INICIAL } = {}) {
  const coleccion = ranked ? "colaRanked" : "cola", modo = ranked ? "ranked" : "aleatorio";
  const me = ranked ? { ...yo(), elo } : yo(), refYo = fb.F.doc(fb.db, coleccion, me.uid);
  let cancelado = false, latido = null, reintento = null, dejar = null;
  const limpiar = () => { clearInterval(latido); clearInterval(reintento); dejar?.(); };
  const promesa = new Promise(async (ok, mal) => {
    try {
      await fb.F.setDoc(refYo, { u: me, ts: Date.now(), sala: null, expira: expira(VIDA.cola) });
      latido = setInterval(() => fb.F.updateDoc(refYo, { ts: Date.now(), expira: expira(VIDA.cola) }).catch(() => {}), 15000);
      // Si otro me encontró, en mi documento aparece la sala
      dejar = fb.F.onSnapshot(refYo, (s) => {
        const sala = s.exists() && s.data().sala;
        if (sala && !cancelado) { limpiar(); fb.F.deleteDoc(refYo).catch(() => {}); ok(sala); }
      });
      const intentar = async () => {
        if (cancelado) return;
        const q = fb.F.query(fb.F.collection(fb.db, coleccion), fb.F.where("sala", "==", null), fb.F.limit(25));
        const lista = (await fb.F.getDocs(q)).docs.map((d) => d.data())
          .filter((d) => d.u.uid !== me.uid && Date.now() - d.ts < VIGENCIA_COLA)
          .sort((a, b) => (ranked ? Math.abs((a.u.elo ?? ELO_INICIAL) - elo) - Math.abs((b.u.elo ?? ELO_INICIAL) - elo) : 0) || a.ts - b.ts);
        for (const otro of lista) {
          const codigo = await emparejar(me, otro.u, coleccion, modo).catch(() => null);
          if (codigo) { limpiar(); fb.F.deleteDoc(refYo).catch(() => {}); return ok(codigo); }
        }
        alEsperar();
      };
      await intentar();
      reintento = setInterval(() => intentar().catch(() => {}), 5000);
    } catch (e) { limpiar(); mal(e); }
  });
  const cancelar = () => { cancelado = true; limpiar(); fb.F.deleteDoc(refYo).catch(() => {}); };
  return { promesa, cancelar };
}
// Quién está buscando partido ahora, para destacarlo en el inicio y que otro se meta. Lee las dos colas (las reglas
// dejan leerlas sin sesión) y se queda con las entradas con latido reciente que no sean tuyas. Caché de 15 s.
let buscando = { r: null, ts: 0 };
export async function buscandoAhora() {
  if (!fb) return null;
  if (buscando.r && Date.now() - buscando.ts < 15e3) return buscando.r;
  const mio = sesion()?.uid;
  const leer = async (coleccion) => {
    const q = fb.F.query(fb.F.collection(fb.db, coleccion), fb.F.where("sala", "==", null), fb.F.limit(10));
    return (await fb.F.getDocs(q)).docs.map((d) => d.data())
      .filter((d) => d.u?.uid && d.u.uid !== mio && Date.now() - d.ts < VIGENCIA_COLA)
      .sort((a, b) => a.ts - b.ts)
      .map((d) => ({ nombre: String(d.u.nombre || "Entrenador").slice(0, 40), foto: d.u.foto || "", uid: d.u.uid }));
  };
  const [azar, ranked] = await Promise.all([leer("cola").catch(() => []), leer("colaRanked").catch(() => [])]);
  buscando = { r: { azar, ranked }, ts: Date.now() };
  return buscando.r;
}
// Crea la sala para los dos, solo si ninguno de los dos fue emparejado ya por otro
async function emparejar(me, otro, coleccion = "cola", modo = "aleatorio") {
  const letras = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const codigo = Array.from({ length: 5 }, () => letras[Math.floor(Math.random() * letras.length)]).join("");
  const refSala = fb.F.doc(fb.db, "salas", codigo), refOtro = fb.F.doc(fb.db, coleccion, otro.uid), refYo = fb.F.doc(fb.db, coleccion, me.uid);
  return fb.F.runTransaction(fb.db, async (tx) => {
    const [o, y, s] = [await tx.get(refOtro), await tx.get(refYo), await tx.get(refSala)];
    if (!o.exists() || o.data().sala || (y.exists() && y.data().sala) || s.exists()) return null;
    tx.set(refSala, { codigo, modo, anfitrion: me, invitado: otro, semilla: `duelo-${codigo}-${Date.now()}`,
      equipos: {}, revancha: 0, creada: fb.F.serverTimestamp(), expira: expira(VIDA.sala) });
    tx.update(refOtro, { sala: codigo });
    if (y.exists()) tx.update(refYo, { sala: codigo });
    return codigo;
  });
}

// ----- Ranked 1 vs 1 -----
// ranked/{uid}: Elo, partidas jugadas, ganadas, empatadas y perdidas, y la última sala registrada (una vez por sala).
// Todos lo leen para la tabla. Cada cuenta escribe solo el suyo y las reglas limitan cuánto puede cambiar.
export const ELO_INICIAL = 1000, K_ELO = 32;
const RANKED_VACIO = { elo: ELO_INICIAL, pj: 0, pg: 0, pe: 0, pp: 0 };
export async function miRanked() {
  const u = usuario(); if (!u) return null;
  const s = await fb.F.getDoc(fb.F.doc(fb.db, "ranked", u.uid));
  return s.exists() ? { ...RANKED_VACIO, ...s.data() } : { ...RANKED_VACIO };
}
export async function tablaRanked(n = 10) {
  const F = fb.F;
  const q = F.query(F.collection(fb.db, "ranked"), F.orderBy("elo", "desc"), F.limit(n));
  const filas = (await F.getDocs(q)).docs.map((d) => ({ uid: d.id, ...d.data() }));
  await revisarDevs(filas.map((f) => f.uid));
  return filas;
}
// Cambio de Elo. s es 1 si gana, 0.5 si empata y 0 si pierde.
export const deltaElo = (mio, rival, s) => Math.round(K_ELO * (s - 1 / (1 + 10 ** ((rival - mio) / 400))));
// Registra el resultado de una sala ranked. Devuelve { antes, despues } o null si esa sala ya se contó.
export async function registrarRanked(codigo, delta, s) {
  const u = usuario(); if (!u) return null;
  const ref = fb.F.doc(fb.db, "ranked", u.uid);
  return fb.F.runTransaction(fb.db, async (tx) => {
    const snap = await tx.get(ref), d = snap.exists() ? { ...RANKED_VACIO, ...snap.data() } : { ...RANKED_VACIO };
    if (d.ultima === codigo) return null;
    const elo = Math.max(0, d.elo + delta);
    tx.set(ref, { nombre: (u.displayName || "Entrenador").slice(0, 40), foto: String(fotoVisible(u)).slice(0, 500),
      elo, pj: d.pj + 1, pg: d.pg + (s === 1 ? 1 : 0), pe: d.pe + (s === 0.5 ? 1 : 0), pp: d.pp + (s === 0 ? 1 : 0),
      ultima: codigo, ts: fb.F.serverTimestamp() });
    return { antes: d.elo, despues: elo };
  });
}

// ----- Torneo LIVE online -----
// torneos/{codigo}: anfitrión, jugadores (hasta 8), modo (vidas o llave), estado (sala, jugando), semilla y quiénes siguen en automático.
// torneos/{codigo}/equipos/{ronda}_{uid}: el equipo de cada uno para cada ronda (la ronda 1 es el draft).
const refTorneo = (c) => fb.F.doc(fb.db, "torneos", c);
// La clave de una sala privada nunca se guarda en claro. El pase es sha-256("CODIGO:clave") y la sala guarda,
// en un documento que nadie puede leer, la huella del pase. Quien entra muestra el pase una vez y luego se borra.
const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((x) => x.toString(16).padStart(2, "0")).join("");
const paseDe = (codigo, clave) => sha(`${codigo}:${clave.trim().toLowerCase()}`);
export async function crearTorneo(modo = "vidas", { nombre = "", clave = "", foto2 = "" } = {}) {
  const letras = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", me = { ...yo(), dt: foto2 };
  for (let i = 0; i < 5; i++) {
    const codigo = Array.from({ length: 5 }, () => letras[Math.floor(Math.random() * letras.length)]).join("");
    const ref = refTorneo(codigo);
    try {
      await fb.F.runTransaction(fb.db, async (tx) => {
        if ((await tx.get(ref)).exists()) throw new Error("ocupado");
        tx.set(ref, { codigo, modo, estado: "sala", anfitrion: me, jugadores: { [me.uid]: { ...me, orden: Date.now() } },
          nombreSala: (nombre || `Sala de ${me.nombre}`).slice(0, 40), privada: !!clave, ts: Date.now(),
          semilla: `torneo-${codigo}-${Date.now()}`, auto: {}, creada: fb.F.serverTimestamp(), expira: expira(VIDA.torneoEspera) });
      });
      if (clave) await fb.F.setDoc(fb.F.doc(fb.db, "torneos", codigo, "privado", "clave"), { h: await sha(await paseDe(codigo, clave)), expira: expira(3 * DIA) });
      return codigo;
    } catch (e) { if (e.message !== "ocupado") throw e; }
  }
  throw new Error("No se pudo crear la sala");
}
export async function unirseTorneo(codigo, { clave = "", foto2 = "" } = {}) {
  const ref = refTorneo(codigo), me = { ...yo(), dt: foto2 };
  const s0 = await fb.F.getDoc(ref);
  if (!s0.exists()) return "no-existe";
  const d0 = s0.data();
  if (d0.privada && !d0.jugadores?.[me.uid] && !clave) return "clave";
  const pase = d0.privada ? await paseDe(codigo, clave) : null;
  let r;
  try {
    r = await fb.F.runTransaction(fb.db, async (tx) => {
      const s = await tx.get(ref);
      if (!s.exists()) return "no-existe";
      const d = s.data();
      if (d.jugadores?.[me.uid]) return "ok";
      if (d.estado !== "sala") return "empezado";
      if (Object.keys(d.jugadores || {}).length >= 8) return "llena";
      tx.update(ref, { [`jugadores.${me.uid}`]: { ...me, orden: Date.now(), ...(pase ? { pase } : {}) } });
      return "ok";
    });
  } catch (e) { return d0.privada ? "clave-mala" : "error"; }   // con clave equivocada las reglas rechazan la entrada
  // El pase ya cumplió: se quita para que nadie lo copie
  if (r === "ok" && pase) await fb.F.updateDoc(ref, { [`jugadores.${me.uid}.pase`]: fb.F.deleteField() }).catch(() => {});
  return r;
}
// Salas abiertas: en espera y con el anfitrión presente (latido de los últimos 70 segundos)
export function escucharSalasAbiertas(cb) {
  const q = fb.F.query(fb.F.collection(fb.db, "torneos"), fb.F.where("estado", "==", "sala"), fb.F.limit(40));
  return fb.F.onSnapshot(q, (s) => cb(s.docs.map((d) => d.data()).filter((d) => Date.now() - (d.ts || 0) < 70000)
    .sort((a, b) => (a.privada - b.privada) || (b.ts - a.ts))), () => cb(null));
}
export const escucharTorneo = (codigo, cb) => fb.F.onSnapshot(refTorneo(codigo), (s) => cb(s.exists() ? s.data() : null));
// Al empezar o cerrar (solo el anfitrión cambia el estado) se ajusta cuánto vive el torneo
export const marcarTorneo = (codigo, campos) => fb.F.updateDoc(refTorneo(codigo), {
  ...campos,
  ...(campos.estado === "jugando" ? { expira: expira(VIDA.torneoJugando) } : campos.estado === "cerrada" ? { expira: expira(0) } : {}),
});
// El anfitrión avisa cada 20 s que sigue conectado (en la sala y durante el torneo). Mientras lo haga, el torneo no vence.
export const latidoTorneo = (codigo) => fb.F.updateDoc(refTorneo(codigo), { ts: Date.now(), expira: expira(VIDA.torneoEspera) }).catch(() => {});
// Datos del jugador para ponerlo de anfitrión (sin el orden ni el pase)
const comoAnfitrion = (j) => ({ uid: j.uid, nombre: j.nombre || "Entrenador", foto: j.foto || "", dt: j.dt || "" });
// Sin latido por un minuto y medio el anfitrión se dio por caído (una pestaña de fondo puede latir solo una vez por minuto)
export const SIN_ANFITRION = 90000;
// El anfitrión sale de la sala. Si queda alguien, el que llegó primero pasa a ser el anfitrión. Si no, la sala se cierra.
export async function salirAnfitrion(codigo, t) {
  const yoUid = sesion().uid;
  const otros = Object.values(t.jugadores || {}).filter((j) => j.uid !== yoUid && !j.bot).sort((a, b) => a.orden - b.orden);
  if (!otros.length) return marcarTorneo(codigo, { estado: "cerrada" });
  return fb.F.updateDoc(refTorneo(codigo), { anfitrion: comoAnfitrion(otros[0]), [`jugadores.${yoUid}`]: fb.F.deleteField(), ts: Date.now() });
}
// Si el anfitrión se cayó (sin latido), un jugador toma su lugar. Las reglas solo lo dejan si de verdad no hay latido.
export const tomarAnfitrion = (codigo, t) =>
  fb.F.updateDoc(refTorneo(codigo), { anfitrion: comoAnfitrion(t.jugadores[sesion().uid]), ts: Date.now(), expira: expira(VIDA.torneoEspera) });
// El anfitrión llegó a la tabla final. Quedan unos minutos para que todos la vean y el Worker lo borra.
export const terminarTorneo = (codigo) => fb.F.updateDoc(refTorneo(codigo), { expira: expira(VIDA.torneoFinal) }).catch(() => {});
// Presencia de cada jugador durante el torneo (hora del servidor). Si alguien deja de latir, sigue en automático.
export const vivoTorneo = (codigo) => fb.F.updateDoc(refTorneo(codigo), { [`vivo.${sesion().uid}`]: fb.F.serverTimestamp() }).catch(() => {});
// Tramos en automático de un jugador: [desde, hasta, desde, ...]. Si el largo es impar, sigue en automático.
// Se cambia con una transacción para que dos dispositivos no se pisen. fn recibe el torneo y devuelve los tramos nuevos (o null).
export const cambiarAuto = (codigo, uid, fn) => fb.F.runTransaction(fb.db, async (tx) => {
  const s = await tx.get(refTorneo(codigo));
  const nuevo = s.exists() ? fn(s.data()) : null;
  if (nuevo) tx.update(refTorneo(codigo), { [`auto.${uid}`]: nuevo });
  return !!nuevo;
});
export const empezarTorneo = (codigo, lista) => marcarTorneo(codigo, { estado: "jugando", lista, empezo: fb.F.serverTimestamp() });
// Bots (solo el desarrollador los agrega desde la sala). Juegan en automático desde la ronda 1, así cada
// dispositivo calcula su draft y sus partidos con la semilla del torneo y nadie tiene que subir nada por ellos.
export const agregarBotTorneo = (codigo, bot) =>
  fb.F.updateDoc(refTorneo(codigo), { [`jugadores.${bot.uid}`]: { ...bot, bot: true, orden: Date.now() }, [`auto.${bot.uid}`]: [1] });
export const quitarBotTorneo = (codigo, uid) =>
  fb.F.updateDoc(refTorneo(codigo), { [`jugadores.${uid}`]: fb.F.deleteField(), [`auto.${uid}`]: fb.F.deleteField() });
export const salirTorneo = (codigo) => fb.F.updateDoc(refTorneo(codigo), { [`jugadores.${sesion().uid}`]: fb.F.deleteField() });
export const subirEquipoTorneo = (codigo, ronda, eqJSON) =>
  fb.F.setDoc(fb.F.doc(fb.db, "torneos", codigo, "equipos", `${ronda}_${sesion().uid}`), { uid: sesion().uid, ronda, eq: eqJSON, expira: expira(3 * DIA), ...(ronda === 0 ? { ts: fb.F.serverTimestamp() } : {}) });
export const escucharEquiposTorneo = (codigo, cb) =>
  fb.F.onSnapshot(fb.F.collection(fb.db, "torneos", codigo, "equipos"), (s) => cb(s.docs.map((d) => d.data())));

// ----- Estadísticas de balance (js/estadisticas.js) -----
// Se manda al Worker (worker/auth.js, recibirEstadisticas), que revisa los datos y los suma en Firestore.
export async function subirEstadisticas(b) {
  const datos = { n: b.n, ...Object.fromEntries(["o", "e", "p", "g", "q", "a", "r"].map((k) => [k, b[k]])) };
  const r = await fetch(`${AUTH}/estadisticas`, { method: "POST", body: JSON.stringify(datos), keepalive: true, headers: { "Content-Type": "text/plain" } });
  if (!r.ok && r.status >= 500) throw new Error(`estadisticas ${r.status}`);   // un 4xx no se reintenta (datos raros o muchos envíos)
}
// Los documentos entre dos fechas (AAAA-MM-DD), ambas incluidas
export async function bajarEstadisticas(desde, hasta) {
  const F = fb.F;
  const q = F.query(F.collection(fb.db, "estadisticas"), F.where(F.documentId(), ">=", `${desde}_0`), F.where(F.documentId(), "<=", `${hasta}_9`));
  return (await F.getDocs(q)).docs.map((d) => ({ id: d.id, ...d.data() }));
}

// ----- Buzón de ideas (js/ui/ideas.js) -----
// Sin nombre ni cuenta. Si no hay sesión se entra como invitado anónimo (las reglas piden una sesión para limitar a 3 por día).
export async function enviarIdea(texto, { n, modo, idioma, version }) {
  const u = sesion() || (await fb.A.signInAnonymously(fb.auth)).user;
  const dia = Math.floor(Date.now() / 86400000);
  await fb.F.setDoc(fb.F.doc(fb.db, "ideas", `${dia}_${u.uid}_${n}`), { texto, modo, idioma, version, dia, ts: fb.F.serverTimestamp() });
}

// ----- Conectados ahora (contador del inicio) -----
// Cada navegador deja una marca en conectados/{id} que vence en 4 minutos y la renueva cada 2,5 mientras la pestaña
// esté a la vista. Contar usa una consulta de conteo, que cuesta 1 lectura por cada 1000 marcas, y queda en caché 45 s.
// Lo vencido lo borra el Worker con el resto (limpiarVencidos). Las pestañas del mismo navegador comparten el id.
const PRES = { cada: 150e3, vida: 4 * MIN };
let presUltima = 0, presLista = false, conteo = { n: null, ts: 0 };
const idPresencia = () => {
  try {
    let id = localStorage.getItem("pfc_pres");
    if (!/^[a-z0-9]{16}$/.test(id || "")) { id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join(""); localStorage.setItem("pfc_pres", id); }
    return id;
  } catch (e) { return null; }
};
const marcarPresencia = () => {
  const id = idPresencia();
  if (!fb || !id || document.visibilityState !== "visible" || Date.now() - presUltima < PRES.cada - 5000) return;
  presUltima = Date.now();
  fb.F.setDoc(fb.F.doc(fb.db, "conectados", id), { expira: expira(PRES.vida) }).catch(() => {});
};
export function presencia() {
  if (presLista || !fb) return;
  presLista = true;
  marcarPresencia();
  setInterval(marcarPresencia, 30e3);   // revisa seguido, pero escribe solo cada 2,5 minutos
  document.addEventListener("visibilitychange", marcarPresencia);
}
export async function contarConectados() {
  if (!fb) return null;
  if (conteo.n !== null && Date.now() - conteo.ts < 45e3) return conteo.n;
  const q = fb.F.query(fb.F.collection(fb.db, "conectados"), fb.F.where("expira", ">", fb.F.Timestamp.now()));
  const n = (await fb.F.getCountFromServer(q)).data().count;
  conteo = { n: Math.max(1, n), ts: Date.now() };   // al menos tú
  return conteo.n;
}
