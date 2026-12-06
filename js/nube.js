// Conexión con Firebase. Inicio de sesión con Google, colección en la nube y ranking de la Copa del día.
// Si no hay configuración, todo esto queda apagado y el juego sigue funcionando sin cuentas.
import { firebaseConfig } from "./firebase-config.js?v=202612052114";

const V = "13.4.0";
let fb = null;

export const nubeActiva = () => !!firebaseConfig;
export const usuario = () => (fb ? fb.auth.currentUser : null);

export async function iniciarNube(alCambiarUsuario) {
  if (!firebaseConfig) return false;
  const base = `https://www.gstatic.com/firebasejs/${V}`;
  const [A0, A, F] = await Promise.all([import(`${base}/firebase-app.js`), import(`${base}/firebase-auth.js`), import(`${base}/firebase-firestore.js`)]);
  const app = A0.initializeApp(firebaseConfig);
  fb = { auth: A.getAuth(app), db: F.getFirestore(app), A, F };
  A.onAuthStateChanged(fb.auth, (u) => alCambiarUsuario(u));
  return true;
}

export async function entrar() {
  const proveedor = new fb.A.GoogleAuthProvider();
  await fb.A.signInWithPopup(fb.auth, proveedor);
}
// X y Discord. El Worker hace el intercambio OAuth y devuelve un token de Firebase.
export const AUTH = "https://auth.pokefc.com";
export const PROVEEDORES_LISTOS = { x: true, discord: true };
export function entrarCon(prov) { location.href = `${AUTH}/${prov}/entrar`; }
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
export async function enviarCopaDia(fecha, { equipo, puntaje, ronda, dif, campeon, foto }) {
  const u = usuario(); if (!u) return false;
  const ref = fb.F.doc(fb.db, "copaDia", fecha, "resultados", u.uid);
  if ((await fb.F.getDoc(ref)).exists()) return false;
  await fb.F.setDoc(ref, { nombre: (u.displayName || "Entrenador").slice(0, 40), foto: String(foto || u.photoURL || "").slice(0, 500),
    equipo: String(equipo).slice(0, 30), puntaje, ronda, dif, campeon: !!campeon, ts: fb.F.serverTimestamp() });
  return true;
}
export async function rankingCopaDia(fecha, n = 25) {
  const F = fb.F;
  const q = F.query(F.collection(fb.db, "copaDia", fecha, "resultados"), F.orderBy("puntaje", "desc"), F.limit(n));
  return (await F.getDocs(q)).docs.map((d) => ({ uid: d.id, ...d.data() }));
}
