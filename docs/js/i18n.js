// Idiomas de Poké FC (es-ES, es-MX, en-US y pt-BR). El juego está escrito en español y cada idioma tiene su archivo en js/lang/.
// Solo se descarga el archivo del idioma elegido. Lo que no esté traducido se queda en español.
import { usarRelato } from "./relato.js?v=202612062345";

export const IDIOMAS_DISPONIBLES = { "es-ES": null, "es-MX": "es-MX", "en-US": "en-US", "pt-BR": "pt-BR" };
let L = null;          // módulo del idioma activo
let exactos = null, patrones = [], tokens = null, cod = "es-ES";

export const idioma = () => cod;

export async function cargarIdioma(k) {
  cod = { es: "es-ES", "es-419": "es-MX", en: "en-US", pt: "pt-BR" }[k] || (k in IDIOMAS_DISPONIBLES ? k : "es-ES");
  const archivo = IDIOMAS_DISPONIBLES[cod];
  L = archivo ? await import(`./lang/${archivo}.js${new URL(import.meta.url).search}`) : null;
  exactos = L?.TEXTOS ? new Map(Object.entries(L.TEXTOS)) : null;
  patrones = L?.PATRONES || [];
  // Palabras sueltas que se reemplazan dentro de cualquier texto (puestos, tipos, ataques, objetos, ciudades)
  const lista = L ? Object.entries({ ...(L.NOMBRES || {}) }).sort((a, b) => b[0].length - a[0].length) : [];
  tokens = lista.length ? { mapa: new Map(lista), re: new RegExp(`(?<![\\p{L}])(${lista.map(([k]) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![\\p{L}])`, "gu") } : null;
  usarRelato(L?.R || null);
  document.documentElement.lang = L?.HTML_LANG || "es";
}

// Traduce un texto suelto (también sirve para confirm() y títulos)
export function t(s) {
  if (!L || !s) return s;
  const limpio = s.trim().replace(/\s+/g, " ");
  if (!limpio) return s;
  let r = exactos.get(limpio);
  if (r === undefined) {
    for (const [re, rep] of patrones) { if (re.test(limpio)) { r = limpio.replace(re, rep); break; } }
  }
  if (r === undefined) r = limpio;
  if (tokens) r = r.replace(tokens.re, (m) => tokens.mapa.get(m) ?? m);
  if (r === limpio) return s;
  // conserva los espacios de los bordes del texto original
  return s.match(/^\s*/)[0] + r + s.match(/\s*$/)[0];
}

const ATRS = ["title", "placeholder", "aria-label"];
const hecho = new WeakMap();   // texto original de cada nodo, para no traducir dos veces
function traducirNodo(n) {
  if (n.nodeType === 3) {
    const p = n.parentElement;
    if (!p || p.closest("script,style,[data-no-traducir]")) return;
    const actual = n.textContent;
    if (hecho.get(n) === actual) return;
    const nuevo = t(actual);
    if (nuevo !== actual) n.textContent = nuevo;
    hecho.set(n, n.textContent);
    return;
  }
  if (n.nodeType !== 1) return;
  for (const a of ATRS) if (n.hasAttribute?.(a)) { const v = n.getAttribute(a), nv = t(v); if (nv !== v) n.setAttribute(a, nv); }
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let x;
  while ((x = w.nextNode())) {
    if (x.nodeType === 3) traducirNodo(x);
    else for (const a of ATRS) if (x.hasAttribute(a)) { const v = x.getAttribute(a), nv = t(v); if (nv !== v) x.setAttribute(a, nv); }
  }
}

let obs = null;
const confirmar = window.confirm.bind(window);
export function vigilar() {
  if (obs) obs.disconnect();
  if (!L) return;
  window.confirm = (m) => confirmar(t(m));
  traducirNodo(document.body);
  document.title = t(document.title);
  obs = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === "characterData") traducirNodo(m.target);
      else if (m.type === "attributes") traducirNodo(m.target);
      else m.addedNodes.forEach(traducirNodo);
    }
  });
  obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATRS });
}
