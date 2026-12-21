// PokéNav. La semana entre partido y partido (Copas y Liga Bebé).
// El partido es el miércoles. Viernes y sábado son libres y en cada uno se elige una actividad.
// - Entrenar. Un jugador sube en sus 2 atributos clave (en la Liga Bebé además le cuesta menos evolucionar).
// - Buscacombates. Amistoso rápido contra un entrenador. Si ganas te llevas un premio.
// - Descanso. El plantel llega más fresco y se cansa menos en el próximo partido.
// Lo elegido queda en eq.semana (por si se recarga) y los días de descanso en eq.descanso.
import { mejorar, OBJETOS, PESOS } from "../base.js?v=202612210008";
import { nombreCorto } from "../draft.js?v=202612210008";
import { simular } from "../partido.js?v=202612210008";
import { pantalla } from "../rutas.js?v=202612210008";
import { $, $$, esc, img, imgEntrenador } from "./comun.js?v=202612210008";
import { asignarObjetos } from "./draft.js?v=202612210008";
import { iconoObjeto } from "./fichas.js?v=202612210008";
import { elegirJugador, RAREZA_OBJ } from "./recompensas.js?v=202612210008";

// Cara de un equipo. Su entrenador o, si no tiene, su mejor jugador.
const cara = (e) => (e.entrenador ? imgEntrenador(e.entrenador) : e.casillas.find((c) => c.jug) ? img(e.casillas.find((c) => c.jug).jug.p) : "");
const DIAS = ["Jue", "Vie", "Sáb", "Dom", "Lun", "Mar", "Mié"];
const LIBRES = [1, 2];   // viernes y sábado
const NOMBRE_DIA = { Vie: "viernes", "Sáb": "sábado" };
export const ENTRENO_SEMANA = 2;
export const RITMO_DESCANSO = 0.85;   // cada día de descanso, 15% menos de cansancio
// Cansancio del próximo partido según los días de descanso
export const frescuraDe = (eq) => (eq.descanso ? Math.pow(RITMO_DESCANSO, eq.descanso) : 1);

const ACTIVIDADES = {
  entreno: { ico: "🏋️", n: "Entrenar", d: (liga) => `Un jugador sube +${ENTRENO_SEMANA} en sus 2 atributos clave.${liga ? " Si es bebé, en su próximo partido le basta nota 6,5 para evolucionar." : ""}` },
  busca: { ico: "📡", n: "Buscacombates", d: (liga) => `Amistoso rápido contra un entrenador. Si ganas te llevas ${liga ? "experiencia. En el próximo partido a todos les basta nota 6,5 para evolucionar" : "un objeto"}.` },
  descanso: { ico: "🛌", n: "Descanso", d: () => "El plantel llega más fresco y se cansa menos en el próximo partido." },
};

// clave identifica la semana (ej. "copa-3"). partido = texto del miércoles. rivalBusca(i) = rival del Buscacombates del día i.
// semillaBusca(i) = azar del amistoso. inventario (Copas) recibe el objeto ganado. guardar() se llama después de cada elección.
export async function semanaPokeNav(eq, { clave, titulo, partido, rivalBusca, semillaBusca, inventario = null, guardar = () => {}, liga = false }) {
  if (eq.semana?.k !== clave) { eq.semana = { k: clave, dias: [] }; eq.descanso = 0; }
  const dias = eq.semana.dias;
  while (true) {
    const hoy = dias.length;   // 0 o 1 = viernes o sábado. 2 = listo para el partido.
    const listo = hoy >= LIBRES.length;
    const celdas = DIAS.map((d, i) => {
      const k = LIBRES.indexOf(i), hecho = k >= 0 ? dias[k] : null;
      if (i === 6) return `<div class="pn-dia partido"><small>${d}</small><span class="pn-ico">⚽</span><b>${esc(partido)}</b></div>`;
      if (k < 0) return `<div class="pn-dia gris"><small>${d}</small><span class="pn-ico">·</span></div>`;
      if (hecho) return `<div class="pn-dia hecho"><small>${d}</small><span class="pn-ico">${ACTIVIDADES[hecho.t].ico}</span><b>${esc(hecho.txt)}</b></div>`;
      return `<div class="pn-dia libre ${k === hoy ? "ahora" : ""}"><small>${d}</small><span class="pn-ico">？</span><b>Libre</b></div>`;
    }).join("");
    const cuerpo = listo
      ? `<p class="sub">Semana lista. ${eq.descanso ? `Llegas descansado (${eq.descanso === 1 ? "un día" : "dos días"}).` : ""}</p>
        <div class="fila"><button class="btn acento" id="pn-ok">Al partido del miércoles</button></div>`
      : `<p class="sub">¿Qué hace tu equipo el ${NOMBRE_DIA[DIAS[LIBRES[hoy]]]}?</p>
        <div class="recompensas pn-acts">${Object.entries(ACTIVIDADES).map(([k, a]) => `<button class="recompensa pn-act" data-act="${k}"><span class="rec-ico">${a.ico}</span><b>${a.n}</b>${a.d(liga)}</button>`).join("")}</div>`;
    const accion = await new Promise((ok) => {
      pantalla(`<div class="pokenav"><div class="pn-cab"><span class="pn-logo">📟 PokéNav</span><span>${esc(titulo)}</span></div>
        <div class="pn-semana">${celdas}</div>${cuerpo}</div>`);
      if (listo) $("#pn-ok").onclick = () => ok(null);
      else $$("[data-act]").forEach((b) => (b.onclick = () => ok(b.dataset.act)));
    });
    if (!accion) return;
    const nombreDia = NOMBRE_DIA[DIAS[LIBRES[hoy]]];
    let txt = null;
    if (accion === "entreno") {
      const sel = await elegirJugador(eq, `Entrenamiento del ${nombreDia}`, { cancelar: "Volver",
        extra: `<p class="sub">+${ENTRENO_SEMANA} en sus 2 atributos clave para su puesto.</p>` });
      if (!sel) continue;
      const [c, j] = sel, claves = Object.entries(PESOS[c.rol]).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([k]) => k);
      j.p = mejorar(j.p, ENTRENO_SEMANA, claves);
      if (liga) j.empujon = true;
      txt = `${nombreCorto(j.p).replace(/\+/g, "")} +${ENTRENO_SEMANA}`;
    } else if (accion === "descanso") {
      eq.descanso = (eq.descanso || 0) + 1;
      txt = "Descanso";
    } else {
      const rival = rivalBusca(hoy);
      const res = simular(eq, rival, semillaBusca(hoy), {});
      const [a, b] = res.goles, gano = a > b;
      let premio = "";
      if (gano && liga) {
        for (const j of [...eq.casillas.map((c) => c.jug).filter(Boolean), ...eq.banca]) j.empujon = true;
        premio = `<div class="aviso">✨ Tus bebés ganaron experiencia. En el próximo partido les basta nota 6,5 para evolucionar.</div>`;
      } else if (gano && inventario) {
        const r = semillaBusca(hoy, "premio");
        const libres = Object.keys(OBJETOS).filter((o) => !inventario.includes(o) && RAREZA_OBJ[o] && RAREZA_OBJ[o] !== "epico");
        const o = libres.length ? r.choice(libres) : null;
        if (o) { inventario.push(o); premio = `<div class="aviso">${iconoObjeto(o)} Te llevas ${esc(OBJETOS[o].n)}.</div>`; }
      }
      await new Promise((ok) => {
        pantalla(`<div class="pokenav"><div class="pn-cab"><span class="pn-logo">📡 Buscacombates</span><span>${esc(nombreDia)}</span></div>
          <div class="pn-busca"><div>${cara(eq)}<b>${esc(eq.nombre)}</b></div><span class="pn-marcador">${a} - ${b}</span><div>${cara(rival)}<b>${esc(rival.nombre)}</b></div></div>
          <div class="aviso">${gano ? "¡Ganaste el amistoso!" : a === b ? "Empate. Nadie se lleva nada." : "Perdiste el amistoso. No pasa nada, era de práctica."}</div>${premio}
          <div class="fila"><button class="btn acento" id="pn-seg">Seguir</button></div></div>`);
        $("#pn-seg").onclick = ok;
      });
      if (gano && !liga && inventario && premio) await asignarObjetos(eq, inventario, "Reparte tus objetos");
      txt = `${a}-${b} ${gano ? "ganado" : a === b ? "empate" : "perdido"}`;
    }
    dias.push({ t: accion, txt });
    guardar();
  }
}
