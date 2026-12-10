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

// Trofeos de las copas con sede (Sudamérica y Europa). Inspirados en los clásicos, con diseño y nombre propios.
const PLATA = { c: "#c9d1d8", c2: "#a3adb6", luz: "#f4f7fa", sombra: "#7d8790" };
const DORADO = { c: ORO, c2: ORO2, luz: LUZ, sombra: SOMBRA };
const pieM = (m, y = 196, alto = 18) => `
  <rect x="70" y="${y}" width="20" height="10" rx="3" fill="${m.c2}"/>
  <ellipse cx="80" cy="${y + 14}" rx="15" ry="6" fill="${m.c}"/>
  <rect x="73" y="${y + 14}" width="14" height="14" fill="${m.c2}"/>
  <path d="M48 ${y + 28} H112 L118 ${y + 44} H42 Z" fill="${m.c}"/>
  <rect x="36" y="${y + 44}" width="88" height="${alto}" rx="4" fill="${MADERA}"/>
  <rect x="62" y="${y + 48}" width="36" height="10" rx="2" fill="${LUZ}"/>`;
const cuencoM = (m, y0 = 70, y1 = 190, x0 = 30, x1 = 130) => `
  <path d="M${x0} ${y0} H${x1} C${x1} ${y0 + 80} ${x1 - 18} ${y1 - 8} 80 ${y1} C${x0 + 18} ${y1 - 8} ${x0} ${y0 + 80} ${x0} ${y0} Z" fill="${m.c}"/>
  <path d="M${x0 + 8} ${y0 + 6} H${x0 + 24} C${x0 + 22} ${y0 + 60} ${x0 + 32} ${y1 - 30} 76 ${y1 - 4} C${x0 + 20} ${y1 - 14} ${x0 + 8} ${y0 + 66} ${x0 + 8} ${y0 + 6} Z" fill="${m.luz}" opacity=".8"/>
  <rect x="${x0 - 3}" y="${y0 - 8}" width="${x1 - x0 + 6}" height="11" rx="4" fill="${m.c2}"/>`;
const tapa = (m, y = 62) => `
  <path d="M38 ${y} Q80 ${y - 34} 122 ${y} Z" fill="${m.c2}"/>
  <path d="M50 ${y - 4} Q80 ${y - 26} 104 ${y - 8}" fill="none" stroke="${m.luz}" stroke-width="3" opacity=".8"/>
  <rect x="74" y="${y - 40}" width="12" height="16" rx="3" fill="${m.c}"/>
  <circle cx="80" cy="${y - 44}" r="9" fill="${m.c}"/><circle cx="77" cy="${y - 47}" r="3" fill="${m.luz}"/>`;
const asasM = (m, ancho = 8) => `
  <path d="M31 84 C4 84 2 132 38 140" fill="none" stroke="${m.c2}" stroke-width="${ancho}" stroke-linecap="round"/>
  <path d="M129 84 C156 84 158 132 122 140" fill="none" stroke="${m.c2}" stroke-width="${ancho}" stroke-linecap="round"/>`;
// Rama de laurel: hojas a lo largo de una curva
const laurel = (lado) => Array.from({ length: 7 }, (_, i) => {
  const t = i / 6, y = 178 - t * 120, x = 80 + lado * (52 + Math.sin(t * Math.PI) * 26);
  return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5" ry="11" transform="rotate(${lado * (30 - t * 20)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="#4aa43c" stroke="#25621c" stroke-width="1.5"/>`;
}).join("");

Object.assign(TROFEOS, {
  // Copa de plata con tapa y asas chicas
  pacifico: { n: "Copa del Pacífico", svg: `${asasM(PLATA, 6)}${cuencoM(PLATA)}${tapa(PLATA)}
      <path d="M44 120 Q62 110 80 120 T116 120" fill="none" stroke="#4a86e0" stroke-width="4"/>
      <path d="M48 132 Q64 124 80 132 T112 132" fill="none" stroke="#4a86e0" stroke-width="3" opacity=".7"/>${pieM(PLATA)}` },
  // Copa alta y delgada rodeada de laurel
  plata: { n: "Copa del Río de la Plata", svg: `${laurel(-1)}${laurel(1)}
      <path d="M46 58 H114 C114 128 100 168 80 176 C60 168 46 128 46 58 Z" fill="${PLATA.c}"/>
      <path d="M54 64 H64 C62 112 68 150 78 170 C62 160 54 120 54 64 Z" fill="${PLATA.luz}" opacity=".8"/>
      <rect x="43" y="50" width="74" height="10" rx="4" fill="${PLATA.c2}"/>
      <circle cx="80" cy="112" r="14" fill="#7fb4e6" stroke="${PLATA.sombra}" stroke-width="3"/>
      <path d="M80 100 L83 109 L92 110 L85 116 L87 125 L80 120 L73 125 L75 116 L68 110 L77 109 Z" fill="#f2c200"/>${pieM(PLATA, 186)}` },
  // Cuenco ancho sobre una columna con hojas de selva
  amazonia: { n: "Copa Amazonia", svg: `
      <path d="M14 78 H146 C146 118 116 136 80 136 C44 136 14 118 14 78 Z" fill="${ORO}"/>
      <path d="M22 84 H40 C40 110 56 124 74 130 C46 128 22 112 22 84 Z" fill="${LUZ}" opacity=".85"/>
      <rect x="10" y="70" width="140" height="11" rx="5" fill="${ORO2}"/>
      <rect x="68" y="134" width="24" height="64" fill="${ORO2}"/>
      <path d="M68 150 C44 148 36 132 40 122 C52 126 62 136 68 150 Z" fill="#3fae4a" stroke="#25621c" stroke-width="2"/>
      <path d="M92 166 C116 164 124 148 120 138 C108 142 98 152 92 166 Z" fill="#3fae4a" stroke="#25621c" stroke-width="2"/>
      <path d="M68 180 C50 182 40 172 42 164 C52 164 62 170 68 180 Z" fill="#2f8f3a" stroke="#25621c" stroke-width="2"/>
      <circle cx="80" cy="102" r="8" fill="#e3350d"/><circle cx="62" cy="104" r="5" fill="#f2c200"/><circle cx="98" cy="104" r="5" fill="#4a86e0"/>${pieM(DORADO)}` },
  // Tres cumbres nevadas de plata frente a un sol dorado
  andes: { n: "Copa de los Andes", svg: `
      <circle cx="80" cy="84" r="46" fill="${ORO}"/><circle cx="80" cy="84" r="36" fill="${LUZ}" opacity=".6"/>
      <path d="M14 190 L52 96 L72 134 L92 70 L118 128 L130 108 L150 190 Z" fill="${PLATA.c}"/>
      <path d="M14 190 L52 96 L60 112 L34 190 Z" fill="${PLATA.luz}" opacity=".7"/>
      <path d="M44 116 L52 96 L60 112 L54 108 L50 116 Z M84 96 L92 70 L102 92 L96 88 L92 96 L88 92 Z M126 116 L130 108 L136 120 Z" fill="#fff"/>
      <rect x="12" y="186" width="140" height="12" rx="4" fill="${PLATA.c2}"/>${pieM(PLATA, 196)}` },
  // Copa de plata con un balón arriba y pedestal de madera con placas de campeones
  continental: { n: "Copa Continental del Sur", svg: `
      <circle cx="80" cy="28" r="18" fill="#f6f2ea" stroke="#2a2a2a" stroke-width="2"/>
      <path d="M80 18 L89 24 L86 34 L74 34 L71 24 Z" fill="#2a2a2a"/>
      <rect x="74" y="44" width="12" height="18" fill="${PLATA.c2}"/>
      ${asasM(PLATA, 7)}${cuencoM(PLATA, 70, 168)}
      <rect x="70" y="166" width="20" height="14" fill="${PLATA.c2}"/>
      <path d="M38 180 H122 V250 H38 Z" fill="${MADERA}"/>
      ${[0, 1, 2, 3, 4].map((f) => [0, 1, 2].map((c) => `<rect x="${44 + c * 26}" y="${186 + f * 12}" width="20" height="7" rx="1.5" fill="${PLATA.c}"/>`).join("")).join("")}
      <rect x="34" y="248" width="92" height="10" rx="3" fill="#3f2a0a"/>` },
  // Copa dorada con tapa en punta y asas de anillo
  iberica: { n: "Copa Ibérica", svg: `
      <circle cx="26" cy="110" r="14" fill="none" stroke="${ORO2}" stroke-width="7"/>
      <circle cx="134" cy="110" r="14" fill="none" stroke="${ORO2}" stroke-width="7"/>
      ${cuencoM(DORADO, 76, 186, 36, 124)}
      <path d="M40 68 Q80 30 120 68 Z" fill="${ORO2}"/>
      <path d="M80 6 L88 40 L80 48 L72 40 Z" fill="${ORO}"/>
      <path d="M50 120 H110 M50 132 H110" stroke="#c0392b" stroke-width="5"/>
      ${pieM(DORADO)}` },
  // Copa de plata con tapa, asas grandes y cintas
  canal: { n: "Copa del Canal", svg: `
      <path d="M32 80 C-2 76 -4 140 40 146" fill="none" stroke="${PLATA.c2}" stroke-width="9" stroke-linecap="round"/>
      <path d="M128 80 C162 76 164 140 120 146" fill="none" stroke="${PLATA.c2}" stroke-width="9" stroke-linecap="round"/>
      <path d="M6 112 L-2 176 L8 168 L14 178 Z" fill="#d64545"/><path d="M154 112 L162 176 L152 168 L146 178 Z" fill="#2c6fd6"/>
      ${cuencoM(PLATA)}${tapa(PLATA)}${pieM(PLATA)}` },
  // Gran plato de plata con anillos de placas
  alpina: { n: "Plato Alpino", svg: `
      <circle cx="80" cy="118" r="78" fill="${PLATA.c2}"/>
      <circle cx="80" cy="118" r="70" fill="${PLATA.c}"/>
      ${Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2; return `<rect x="${(80 + Math.cos(a) * 56 - 6).toFixed(1)}" y="${(118 + Math.sin(a) * 56 - 3).toFixed(1)}" width="12" height="6" rx="1" fill="${PLATA.luz}" transform="rotate(${(a * 180 / Math.PI + 90).toFixed(0)} ${(80 + Math.cos(a) * 56).toFixed(1)} ${(118 + Math.sin(a) * 56).toFixed(1)})"/>`; }).join("")}
      <circle cx="80" cy="118" r="40" fill="${PLATA.c2}"/>
      <circle cx="80" cy="118" r="32" fill="${PLATA.luz}"/>
      <path d="M58 132 L72 108 L80 120 L90 102 L104 132 Z" fill="${PLATA.c2}"/>
      <path d="M86 110 L90 102 L95 112 Z" fill="#fff"/>
      <path d="M34 72 A60 60 0 0 1 80 52" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>
      <path d="M60 204 H100 L110 222 H50 Z" fill="${PLATA.c2}"/><rect x="40" y="220" width="80" height="16" rx="4" fill="${MADERA}"/>` },
  // Ánfora dorada con olas azules
  mediterraneo: { n: "Copa del Mediterráneo", svg: `
      <path d="M58 40 H102 V60 C130 74 136 120 122 150 C112 172 96 184 80 186 C64 184 48 172 38 150 C24 120 30 74 58 60 Z" fill="${ORO}"/>
      <path d="M44 84 C40 110 44 140 60 166 C46 150 38 120 44 84 Z" fill="${LUZ}" opacity=".85"/>
      <rect x="54" y="32" width="52" height="10" rx="4" fill="${ORO2}"/>
      <path d="M58 48 C30 46 24 84 40 96" fill="none" stroke="${ORO2}" stroke-width="7" stroke-linecap="round"/>
      <path d="M102 48 C130 46 136 84 120 96" fill="none" stroke="${ORO2}" stroke-width="7" stroke-linecap="round"/>
      <rect x="32" y="112" width="96" height="26" fill="#2c6fd6"/>
      <path d="M34 128 q8 -10 16 0 t16 0 t16 0 t16 0 t16 0 t12 0" fill="none" stroke="#cfe2ff" stroke-width="3"/>
      ${pieM(DORADO, 184)}` },
  // La más grande. Copa de plata con orejas enormes de arriba abajo.
  campeones: { n: "Gran Copa de Campeones", svg: `
      <path d="M34 66 C-14 50 -12 170 62 176" fill="none" stroke="${PLATA.c2}" stroke-width="11" stroke-linecap="round"/>
      <path d="M126 66 C174 50 172 170 98 176" fill="none" stroke="${PLATA.c2}" stroke-width="11" stroke-linecap="round"/>
      <path d="M34 66 C-6 56 -6 160 60 172" fill="none" stroke="${PLATA.luz}" stroke-width="3" opacity=".7"/>
      ${cuencoM(PLATA, 60, 186, 34, 126)}
      <path d="M40 92 H120" stroke="${PLATA.sombra}" stroke-width="3"/>
      <circle cx="80" cy="126" r="16" fill="none" stroke="${PLATA.sombra}" stroke-width="3"/>
      <path d="M80 112 L84 122 L94 122 L86 128 L89 138 L80 132 L71 138 L74 128 L66 122 L76 122 Z" fill="${PLATA.sombra}"/>
      ${pieM(PLATA)}` },
});

// El sorteo de trofeos de siempre (Copa del día y Torneo LIVE) usa solo los cuatro primeros
const CLAVES = ["esfera", "iniciales", "arcoiris", "medallas"];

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
