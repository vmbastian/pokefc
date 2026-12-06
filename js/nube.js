// Conexión con Firebase. Inicio de sesión con Google, colección en la nube y ranking de la Copa del día.
// Si no hay configuración, todo esto queda apagado y el juego sigue funcionando sin cuentas.
import { firebaseConfig } from "./firebase-config.js?v=202612061347";

const V = "13.4.0";
let fb = null;

export const nubeActiva = () => !!firebaseConfig;
// usuario(): cuenta de verdad. Los invitados anónimos (solo para entrar a un duelo) no cuentan como sesión.
export const usuario = () => (fb && fb.auth.currentUser && !fb.auth.currentUser.isAnonymous ? fb.auth.currentUser : null);
export const sesion = () => (fb ? fb.auth.currentUser : null);
export const esInvitado = () => !!sesion()?.isAnonymous;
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
export async function enlazarGoogle() {
  await fb.A.linkWithPopup(fb.auth.currentUser, new fb.A.GoogleAuthProvider());
  await guardarPerfil({ enlaces: { google: true } });
}
export async function entrarConToken({ t, n, f, p, enl }) {
  const r = await fb.A.signInWithCustomToken(fb.auth, t);
  // Solo se rellena lo que falta. Si ya tenía nombre o foto (por ejemplo de Google), se respetan.
  if (!enl && ((n && !r.user.displayName) || (f && !r.user.photoURL)))
    await fb.A.updateProfile(r.user, { displayName: r.user.displayName || n || null, photoURL: r.user.photoURL || f || null });
  if (p) await guardarPerfil({ enlaces: { [p]: true } });
  return r.user;
}
export const conGoogle = () => !!usuario()?.providerData.some((d) => d.providerId === "google.com");
export async function cambiarNombre(nombre) {
  await fb.A.updateProfile(fb.auth.currentUser, { displayName: nombre });
  await guardarPerfil({ nombre });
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
  await fb.F.setDoc(ref, { nombre: (u.displayName || "Entrenador").slice(0, 40), foto: String(foto || u.photoURL || "").slice(0, 500),
    equipo: String(equipo).slice(0, 30), puntaje, ronda, dif, gf, campeon: !!campeon, alineacion: String(alineacion).slice(0, 400), ts: fb.F.serverTimestamp() });
  return true;
}
export async function rankingCopaDia(fecha, n = 25) {
  const F = fb.F;
  const q = F.query(F.collection(fb.db, "copaDia", fecha, "resultados"), F.orderBy("puntaje", "desc"), F.limit(n));
  return (await F.getDocs(q)).docs.map((d) => ({ uid: d.id, ...d.data() }));
}

// ----- Salas online (duelos entre amigos) -----
// salas/{codigo}: anfitrión, invitado, semilla y el equipo de cada uno cuando termina su draft.
// Limpieza. Cada documento online lleva "expira". El plan gratis no tiene TTL, así que los mismos jugadores
// barren lo vencido (las reglas solo dejan borrar lo que ya venció). Ver firebase/README.md.
const MIN = 60000, HORA = 60 * MIN, DIA = 24 * HORA;
const expira = (ms) => fb.F.Timestamp.fromMillis(Date.now() + ms);
let barrido = false;
// Una vez por sesión, al abrir la cola o la lista de salas, borra unos pocos documentos vencidos
function barrer() {
  if (barrido || !sesion()) return;
  barrido = true;
  setTimeout(async () => {
    const F = fb.F, ahora = F.Timestamp.now(), hace2d = F.Timestamp.fromMillis(Date.now() - 2 * DIA);
    const buscar = (col, campo, limite) => F.getDocs(F.query(F.collection(fb.db, col), F.where(campo, "<", limite), F.limit(10)))
      .then((s) => s.docs).catch(() => []);
    const borrar = (ref) => F.deleteDoc(ref).catch(() => {});
    try {
      // Salas y torneos vencidos, más los antiguos que todavía no tienen "expira" (se usa "creada")
      const salas = [...await buscar("salas", "expira", ahora), ...await buscar("salas", "creada", hace2d)];
      await Promise.all(salas.map((d) => borrar(d.ref)));
      const torneos = [...await buscar("torneos", "expira", ahora), ...await buscar("torneos", "creada", hace2d)];
      for (const t of torneos) {
        // Primero lo de adentro (el TTL ni el borrado de Firestore borran subcolecciones)
        const eqs = await F.getDocs(F.collection(fb.db, "torneos", t.id, "equipos")).then((s) => s.docs).catch(() => []);
        await Promise.all([...eqs.map((d) => borrar(d.ref)), borrar(F.doc(fb.db, "torneos", t.id, "privado", "clave"))]);
        await borrar(t.ref);
      }
      const cola = [...await buscar("cola", "expira", ahora), ...await buscar("cola", "ts", Date.now() - HORA)];
      await Promise.all(cola.map((d) => borrar(d.ref)));
    } catch (e) { /* la limpieza nunca molesta al juego */ }
  }, 3000);
}
const yo = () => { const u = sesion(); return { uid: u.uid, nombre: (u.displayName || "Entrenador").slice(0, 40), foto: u.photoURL || "" }; };
export async function crearSala(modo = "normal") {
  const letras = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let i = 0; i < 5; i++) {
    const codigo = Array.from({ length: 5 }, () => letras[Math.floor(Math.random() * letras.length)]).join("");
    const ref = fb.F.doc(fb.db, "salas", codigo);
    try {
      await fb.F.runTransaction(fb.db, async (tx) => {
        if ((await tx.get(ref)).exists()) throw new Error("ocupado");
        tx.set(ref, { codigo, modo, anfitrion: yo(), invitado: null, semilla: `duelo-${codigo}-${Date.now()}`,
          equipos: {}, revancha: 0, creada: fb.F.serverTimestamp(), expira: expira(DIA) });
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
export const subirEquipoSala = (codigo, eqJSON) => fb.F.updateDoc(fb.F.doc(fb.db, "salas", codigo), { [`equipos.${sesion().uid}`]: eqJSON });
// Marca un campo de la sala (listos para empezar, votos de velocidad)
export const marcarSala = (codigo, ruta, valor) => fb.F.updateDoc(fb.F.doc(fb.db, "salas", codigo), { [ruta]: valor });
export const revanchaSala = (codigo, n) => fb.F.updateDoc(fb.F.doc(fb.db, "salas", codigo), { equipos: {}, revancha: n, semilla: `duelo-${codigo}-${Date.now()}`, expira: expira(DIA) });

// ----- Cola para jugar contra alguien al azar -----
// cola/{uid}: quien espera rival. El que encuentra a otro esperando crea la sala (como anfitrión) y le avisa en su documento.
const VIGENCIA_COLA = 45000;   // una entrada sin latido por 45 s se ignora
export function buscarRival(alEsperar = () => {}) {
  const me = yo(), refYo = fb.F.doc(fb.db, "cola", me.uid);
  barrer();
  let cancelado = false, latido = null, reintento = null, dejar = null;
  const limpiar = () => { clearInterval(latido); clearInterval(reintento); dejar?.(); };
  const promesa = new Promise(async (ok, mal) => {
    try {
      await fb.F.setDoc(refYo, { u: me, ts: Date.now(), sala: null, expira: expira(10 * MIN) });
      latido = setInterval(() => fb.F.updateDoc(refYo, { ts: Date.now(), expira: expira(10 * MIN) }).catch(() => {}), 15000);
      // Si otro me encontró, en mi documento aparece la sala
      dejar = fb.F.onSnapshot(refYo, (s) => {
        const sala = s.exists() && s.data().sala;
        if (sala && !cancelado) { limpiar(); fb.F.deleteDoc(refYo).catch(() => {}); ok(sala); }
      });
      const intentar = async () => {
        if (cancelado) return;
        const q = fb.F.query(fb.F.collection(fb.db, "cola"), fb.F.where("sala", "==", null), fb.F.limit(25));
        const lista = (await fb.F.getDocs(q)).docs.map((d) => d.data())
          .filter((d) => d.u.uid !== me.uid && Date.now() - d.ts < VIGENCIA_COLA).sort((a, b) => a.ts - b.ts);
        for (const otro of lista) {
          const codigo = await emparejar(me, otro.u).catch(() => null);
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
// Crea la sala para los dos, solo si ninguno de los dos fue emparejado ya por otro
async function emparejar(me, otro) {
  const letras = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const codigo = Array.from({ length: 5 }, () => letras[Math.floor(Math.random() * letras.length)]).join("");
  const refSala = fb.F.doc(fb.db, "salas", codigo), refOtro = fb.F.doc(fb.db, "cola", otro.uid), refYo = fb.F.doc(fb.db, "cola", me.uid);
  return fb.F.runTransaction(fb.db, async (tx) => {
    const [o, y, s] = [await tx.get(refOtro), await tx.get(refYo), await tx.get(refSala)];
    if (!o.exists() || o.data().sala || (y.exists() && y.data().sala) || s.exists()) return null;
    tx.set(refSala, { codigo, modo: "aleatorio", anfitrion: me, invitado: otro, semilla: `duelo-${codigo}-${Date.now()}`,
      equipos: {}, revancha: 0, creada: fb.F.serverTimestamp(), expira: expira(DIA) });
    tx.update(refOtro, { sala: codigo });
    if (y.exists()) tx.update(refYo, { sala: codigo });
    return codigo;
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
          semilla: `torneo-${codigo}-${Date.now()}`, auto: {}, creada: fb.F.serverTimestamp(), expira: expira(DIA) });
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
  barrer();
  const q = fb.F.query(fb.F.collection(fb.db, "torneos"), fb.F.where("estado", "==", "sala"), fb.F.limit(40));
  return fb.F.onSnapshot(q, (s) => cb(s.docs.map((d) => d.data()).filter((d) => Date.now() - (d.ts || 0) < 70000)
    .sort((a, b) => (a.privada - b.privada) || (b.ts - a.ts))), () => cb(null));
}
export const escucharTorneo = (codigo, cb) => fb.F.onSnapshot(refTorneo(codigo), (s) => cb(s.exists() ? s.data() : null));
export const marcarTorneo = (codigo, campos) => fb.F.updateDoc(refTorneo(codigo), campos);
export const latidoTorneo = (codigo) => fb.F.updateDoc(refTorneo(codigo), { ts: Date.now(), expira: expira(DIA) }).catch(() => {});
export const salirTorneo = (codigo) => fb.F.updateDoc(refTorneo(codigo), { [`jugadores.${sesion().uid}`]: fb.F.deleteField() });
export const subirEquipoTorneo = (codigo, ronda, eqJSON) =>
  fb.F.setDoc(fb.F.doc(fb.db, "torneos", codigo, "equipos", `${ronda}_${sesion().uid}`), { uid: sesion().uid, ronda, eq: eqJSON, expira: expira(3 * DIA) });
export const escucharEquiposTorneo = (codigo, cb) =>
  fb.F.onSnapshot(fb.F.collection(fb.db, "torneos", codigo, "equipos"), (s) => cb(s.docs.map((d) => d.data())));
