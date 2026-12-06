// Trofeos de Poké FC. Cuatro diseños propios con guiños a Pokémon. Cada copa sortea uno con su semilla.
const ORO = "#d9a520", ORO2 = "#c48f19", LUZ = "#f3cf5a", SOMBRA = "#a8761a", MADERA = "#5a3d10";

// Pie común. Nudo, pedestal y placa.
const pie = (y = 196) => `
  <rect x="70" y="${y}" width="20" height="10" rx="3" fill="${ORO2}"/>
  <ellipse cx="80" cy="${y + 14}" rx="15" ry="6" fill="${ORO}"/>
  <rect x="73" y="${y + 14}" width="14" height="14" fill="${ORO2}"/>
  <path d="M48 ${y + 28} H112 L118 ${y + 44} H42 Z" fill="${ORO}"/>
  <rect x="36" y="${y + 44}" width="88" height="18" rx="4" fill="${MADERA}"/>
  <rect x="62" y="${y + 48}" width="36" height="10" rx="2" fill="${LUZ}"/>`;

// Cuenco dorado con brillo a la izquierda
const cuenco = (y0 = 70, y1 = 190) => `
  <path d="M30 ${y0} H130 C130 ${y0 + 80} 112 ${y1 - 8} 80 ${y1} C48 ${y1 - 8} 30 ${y0 + 80} 30 ${y0} Z" fill="${ORO}"/>
  <path d="M38 ${y0 + 6} H56 C54 ${y0 + 60} 62 ${y1 - 30} 76 ${y1 - 4} C50 ${y1 - 14} 38 ${y0 + 66} 38 ${y0 + 6} Z" fill="${LUZ}" opacity=".85"/>
  <rect x="27" y="${y0 - 8}" width="106" height="11" rx="4" fill="${ORO2}"/>`;

const asas = `
  <path d="M31 84 C4 84 2 132 38 140" fill="none" stroke="${ORO2}" stroke-width="8" stroke-linecap="round"/>
  <path d="M129 84 C156 84 158 132 122 140" fill="none" stroke="${ORO2}" stroke-width="8" stroke-linecap="round"/>`;

export const TROFEOS = {
  // Una esfera de captura sobre una corona dorada
  esfera: {
    n: "Copa Esfera",
    svg: `
      <path d="M44 150 C20 140 18 112 30 100" fill="none" stroke="${ORO2}" stroke-width="7" stroke-linecap="round"/>
      <path d="M116 150 C140 140 142 112 130 100" fill="none" stroke="${ORO2}" stroke-width="7" stroke-linecap="round"/>
      <path d="M46 160 L56 146 L68 156 L80 142 L92 156 L104 146 L114 160 L110 182 C96 192 64 192 50 182 Z" fill="${ORO}"/>
      <path d="M52 170 H108" stroke="${SOMBRA}" stroke-width="3"/>
      <circle cx="80" cy="100" r="52" fill="#2a2a2a"/>
      <path d="M31 98 A49 49 0 0 1 129 98 Z" fill="#e3350d"/>
      <path d="M31 104 A49 49 0 0 0 129 104 Z" fill="#f6f2ea"/>
      <path d="M44 76 Q52 58 70 52" fill="none" stroke="#ff9a80" stroke-width="6" stroke-linecap="round"/>
      <circle cx="80" cy="101" r="15" fill="#2a2a2a"/><circle cx="80" cy="101" r="9" fill="#f6f2ea"/><circle cx="80" cy="101" r="4" fill="#dcd6cb"/>
      ${pie(186)}`,
  },
  // Llama, gota y hoja grabadas en el cuenco
  iniciales: {
    n: "Copa Iniciales",
    svg: `${asas}${cuenco()}
      <rect x="31" y="104" width="98" height="40" fill="${SOMBRA}" opacity=".55"/>
      <path d="M52 140 C40 136 40 120 48 112 C48 120 52 122 54 118 C52 110 56 102 62 98 C60 108 70 114 68 126 C67 136 60 141 52 140 Z" fill="#e8742c" stroke="#7a3a0c" stroke-width="2"/>
      <path d="M55 136 C50 132 51 124 55 120 C56 126 60 126 60 130 C60 134 58 137 55 136 Z" fill="#ffd166"/>
      <path d="M80 98 C86 110 94 118 94 128 C94 136 88 142 80 142 C72 142 66 136 66 128 C66 118 74 110 80 98 Z" fill="#4a86e0" stroke="#1f4a8a" stroke-width="2"/>
      <path d="M74 126 C74 122 76 119 78 117" fill="none" stroke="#cfe2ff" stroke-width="3" stroke-linecap="round"/>
      <path d="M96 140 C94 120 104 104 122 100 C124 118 116 136 96 140 Z" fill="#4aa43c" stroke="#25621c" stroke-width="2"/>
      <path d="M98 138 C104 126 110 116 118 106" fill="none" stroke="#25621c" stroke-width="2"/>
      ${pie()}`,
  },
  // Alas arcoíris como asas y una estrella al centro
  arcoiris: {
    n: "Copa Arcoíris",
    svg: `
      <g id="ala">
        <path d="M34 86 Q12 66 -2 36 Q6 92 34 116 Z" fill="#e3350d"/>
        <path d="M34 98 Q8 86 -6 66 Q8 114 34 128 Z" fill="#f28c28"/>
        <path d="M34 110 Q8 106 -4 94 Q12 134 36 140 Z" fill="#f2c200"/>
        <path d="M36 122 Q14 126 2 120 Q18 150 40 150 Z" fill="#3fae4a"/>
        <path d="M40 134 Q24 142 12 142 Q28 162 46 158 Z" fill="#4a86e0"/>
      </g>
      <use href="#ala" transform="translate(160 0) scale(-1 1)"/>
      ${cuenco()}
      <path d="M80 96 L88 114 L108 116 L93 129 L97 149 L80 139 L63 149 L67 129 L52 116 L72 114 Z" fill="#fff4c2" stroke="${SOMBRA}" stroke-width="2.5"/>
      ${pie()}`,
  },
  // Las ocho medallas de gimnasio, cada una con su forma
  medallas: {
    n: "Copa Ocho Medallas",
    svg: `
      <path d="M80 12 L86 26 L101 27 L89 37 L93 52 L80 44 L67 52 L71 37 L59 27 L74 26 Z" fill="#f2c200" stroke="${SOMBRA}" stroke-width="2"/>
      <path d="M50 54 H110 L116 64 H44 Z" fill="${ORO2}"/>
      ${asas}${cuenco()}
      <rect x="33" y="96" width="94" height="52" rx="6" fill="${MADERA}" opacity=".9"/>
      <polygon points="45,104 50,109 50,116 45,121 40,116 40,109" fill="#9aa3a8"/>
      <path d="M67 103 C71 109 74 113 74 116 C74 120 71 122 67 122 C63 122 60 120 60 116 C60 113 63 109 67 103 Z" fill="#4a86e0"/>
      <path d="M85 104 L87 110 L93 110 L88 114 L90 120 L85 116 L80 120 L82 114 L77 110 L83 110 Z" fill="#f2c200"/>
      <rect x="102" y="106" width="12" height="12" rx="2" transform="rotate(45 108 112)" fill="#3fae4a"/>
      <path d="M45 140 C38 134 38 128 42 126 C44 125 45 127 45 128 C45 127 46 125 48 126 C52 128 52 134 45 140 Z" fill="#d77fb3"/>
      <circle cx="67" cy="133" r="7" fill="#9a44a0"/><circle cx="67" cy="133" r="3" fill="${MADERA}"/>
      <path d="M85 126 L93 140 H77 Z" fill="#e8742c"/>
      <path d="M112 126 A8 8 0 1 0 112 141 A6 6 0 1 1 112 126 Z" fill="#5cbfc0"/>
      ${pie()}`,
  },
};

const CLAVES = Object.keys(TROFEOS);

// Elige un trofeo a partir de un texto (la semilla de la copa), así cada copa tiene siempre el mismo
export function trofeoDe(semilla = "") {
  let h = 0;
  for (const c of String(semilla)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return CLAVES[h % CLAVES.length];
}

let n = 0;
export function trofeoSVG(clave, { alto = 60, clase = "" } = {}) {
  const t = TROFEOS[clave] || TROFEOS.esfera;
  const id = `ala${++n}`;   // id propio por si hay varias en pantalla
  return `<svg class="trofeo ${clase}" viewBox="-8 0 176 262" height="${alto}" role="img" aria-label="${t.n}">${t.svg.replaceAll('id="ala"', `id="${id}"`).replaceAll('href="#ala"', `href="#${id}"`)}</svg>`;
}
