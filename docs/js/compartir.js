import { cargandoHTML } from "./balls.js?v=202612100407";
// Tarjeta para compartir: el once en la cancha del juego, con lo que rinde cada uno, la media del equipo y el trofeo si salió campeón.
const SPR = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/";

const cargar = (url) => new Promise((ok) => {
  const im = new Image(); im.crossOrigin = "anonymous";
  im.onload = () => ok(im); im.onerror = () => ok(null); im.src = url;
});

const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

// rating(jug, casilla): lo que rinde en ese puesto. trofeo: SVG del trofeo si salió campeón.
export async function tarjetaEquipo(eq, { titulo, lineas = [], rating = null, trofeo = "" }) {
  const W = 1080, H = 1350, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const X0 = 70, X1 = W - 70, Y0 = 290, Y1 = H - 150, yM = (Y0 + Y1) / 2, cx = W / 2;
  // Pasto con uno de los tres cortes del juego (rayas, rayas cruzadas o cuadros)
  const corte = eq.nombre.length % 3;
  g.fillStyle = "#37a84d"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#2f9a44";
  const paso = 74;
  for (let i = 0; i * paso < H; i++) for (let j = 0; j * paso < W; j++) {
    const oscuro = corte === 0 ? i % 2 : corte === 1 ? j % 2 : (i + j) % 2;
    if (oscuro) g.fillRect(j * paso, i * paso, paso + 1, paso + 1);
  }
  // Líneas completas
  g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 6; g.fillStyle = "rgba(255,255,255,.85)";
  g.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
  g.beginPath(); g.moveTo(X0, yM); g.lineTo(X1, yM); g.stroke();
  g.beginPath(); g.arc(cx, yM, 120, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(cx, yM, 9, 0, Math.PI * 2); g.fill();
  for (const [yA, s] of [[Y0, 1], [Y1, -1]]) {
    g.strokeRect(cx - 230, s > 0 ? yA : yA - 175, 460, 175);   // área grande
    g.strokeRect(cx - 110, s > 0 ? yA : yA - 70, 220, 70);     // área chica
    g.beginPath(); g.arc(cx, yA + s * 128, 8, 0, Math.PI * 2); g.fill();   // punto penal
    g.beginPath(); g.arc(cx, yA + s * 128, 92, s > 0 ? 0.25 * Math.PI : 1.25 * Math.PI, s > 0 ? 0.75 * Math.PI : 1.75 * Math.PI); g.stroke();
    // Arco con malla
    const ya = s > 0 ? yA - 34 : yA;
    g.save(); g.strokeStyle = "rgba(255,255,255,.45)"; g.lineWidth = 2;
    for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(cx - 80 + k * 20, ya); g.lineTo(cx - 80 + k * 20, ya + 34); g.stroke(); }
    for (let k = 0; k <= 3; k++) { g.beginPath(); g.moveTo(cx - 80, ya + k * 11.3); g.lineTo(cx + 80, ya + k * 11.3); g.stroke(); }
    g.restore(); g.strokeRect(cx - 80, ya, 160, 34);
  }
  for (const [x, y, a0] of [[X0, Y0, 0], [X1, Y0, 0.5], [X1, Y1, 1], [X0, Y1, 1.5]]) { g.beginPath(); g.arc(x, y, 18, a0 * Math.PI, (a0 + 0.5) * Math.PI); g.stroke(); }
  // Jugadores
  const imgs = await Promise.all(eq.casillas.map((s) => (s.jug ? cargar(`${SPR}${s.jug.p.shiny ? "shiny/" : ""}${s.jug.p.id}.png`) : null)));
  const notas = [];
  g.textAlign = "center";
  eq.casillas.forEach((s, i) => {
    if (!s.jug) return;
    const x = X0 + 50 + (s.x / 100) * (X1 - X0 - 100), y = Y1 - 70 - (s.y / 90) * (Y1 - Y0 - 170);
    g.fillStyle = "rgba(108,79,210,.75)"; g.beginPath(); g.ellipse(x, y + 46, 50, 13, 0, 0, Math.PI * 2); g.fill();
    if (imgs[i]) g.drawImage(imgs[i], x - 66, y - 82, 132, 132);
    g.font = "700 24px system-ui, sans-serif";
    const nombre = s.jug.p.n, wn = g.measureText(nombre).width + 18;
    g.fillStyle = "rgba(0,0,0,.55)"; rr(g, x - wn / 2, y + 58, wn, 32, 8); g.fill();
    g.fillStyle = "#fff"; g.fillText(nombre, x, y + 82);
    const r = rating ? rating(s.jug, s) : null;
    if (r != null) {
      notas.push(r);
      g.font = "800 26px system-ui, sans-serif";
      const t = `${s.etq} ${r}`, wt = g.measureText(t).width + 20;
      g.fillStyle = r >= 80 ? "#f2b705" : "#ffffff"; rr(g, x - wt / 2, y + 94, wt, 34, 9); g.fill();
      g.fillStyle = r >= 80 ? "#231a00" : "#14261b"; g.fillText(t, x, y + 120);
    }
    if (eq.capitan === i) { g.fillStyle = "#f2b400"; g.beginPath(); g.arc(x + 50, y - 66, 20, 0, Math.PI * 2); g.fill(); g.fillStyle = "#231a00"; g.font = "800 24px system-ui"; g.fillText("C", x + 50, y - 58); }
  });
  // Cabecera
  g.fillStyle = "#16307a"; g.fillRect(0, 0, W, 232);
  const grad = g.createLinearGradient(0, 0, W, 0); grad.addColorStop(0, "#1b3aa0"); grad.addColorStop(1, "#2a4fc4");
  g.fillStyle = grad; g.fillRect(0, 0, W, 232);
  g.fillStyle = "#f2b705"; g.fillRect(0, 232, W, 8);
  let xT = 60;
  if (trofeo) {
    const im = await cargar(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(trofeo)}`);
    if (im) { g.drawImage(im, 48, 22, 128, 190); xT = 190; }
  }
  g.textAlign = "left";
  g.fillStyle = "#f2b705"; g.font = "800 30px system-ui"; g.fillText("POKÉ FC", xT, 66);
  const media = notas.length ? Math.round(notas.reduce((a, b) => a + b, 0) / notas.length) : null;
  const wMax = W - xT - (media ? 230 : 60);
  g.fillStyle = "#fff"; g.font = "800 62px system-ui"; g.fillText(eq.nombre, xT, 140, wMax);
  g.font = "600 32px system-ui"; g.fillStyle = "#d6e0ff"; g.fillText(`${titulo}${eq.formacion ? ` · ${eq.formacion}` : ""}`, xT, 194, wMax);
  if (media) {
    g.fillStyle = "#f2b705"; rr(g, W - 210, 56, 150, 120, 20); g.fill();
    g.fillStyle = "#231a00"; g.textAlign = "center"; g.font = "800 72px system-ui"; g.fillText(media, W - 135, 138);
    g.font = "700 22px system-ui"; g.fillText("MEDIA", W - 135, 166);
  }
  // Pie con el resumen
  g.fillStyle = "rgba(14,22,40,.92)"; g.fillRect(0, H - 104, W, 104);
  g.fillStyle = "#fff"; g.font = "600 28px system-ui"; g.textAlign = "left";
  g.fillText(lineas.join("  ·  "), 60, H - 42, W - 360);
  g.textAlign = "right"; g.fillStyle = "#f2b705"; g.font = "800 34px system-ui"; g.fillText("pokefc.com", W - 60, H - 40);
  return new Promise((ok) => c.toBlob(ok, "image/png"));
}

// Abre una ventana con la imagen y las opciones de compartir
export async function compartir(eq, { titulo, lineas, texto, rating = null, trofeo = "" }) {
  const o = document.createElement("div");
  o.className = "modal";
  o.innerHTML = `<div class="carta comp-caja"><h3>Compartir</h3>${cargandoHTML("Preparando la imagen…")}</div>`;
  document.body.appendChild(o);
  o.onclick = (e) => { if (e.target === o) o.remove(); };
  const blob = await tarjetaEquipo(eq, { titulo, lineas, rating, trofeo });
  const url = URL.createObjectURL(blob);
  const archivo = new File([blob], "pokefc.png", { type: "image/png" });
  const nativo = navigator.canShare && navigator.canShare({ files: [archivo] });
  o.querySelector(".comp-caja").innerHTML = `<h3>Compartir</h3><img src="${url}" alt="Tarjeta de tu equipo" class="comp-img">
    <div class="fila">${nativo ? `<button class="btn acento" id="c-nat">Compartir imagen</button>` : ""}
    <a class="btn sec" href="${url}" download="pokefc-${Date.now()}.png">Descargar imagen</a>
    <a class="btn-red x" target="_blank" rel="noopener" href="https://x.com/intent/post?text=${encodeURIComponent(texto)}&url=${encodeURIComponent("https://pokefc.com")}">Publicar en X</a></div>
    <p class="sub" style="margin:0">En X, descarga primero la imagen y adjúntala al post.</p>
    <button class="btn sec" id="c-cerrar">Cerrar</button>`;
  o.querySelector("#c-cerrar").onclick = () => o.remove();
  if (nativo) o.querySelector("#c-nat").onclick = () => navigator.share({ files: [archivo], text: texto + " https://pokefc.com" }).catch(() => {});
}
