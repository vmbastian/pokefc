// Tarjeta para compartir: el once en una cancha con el círculo central rojo y azul, más un resumen.
const SPR = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/";

const cargar = (url) => new Promise((ok) => {
  const im = new Image(); im.crossOrigin = "anonymous";
  im.onload = () => ok(im); im.onerror = () => ok(null); im.src = url;
});

export async function tarjetaEquipo(eq, { titulo, lineas = [] }) {
  const W = 1080, H = 1350, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  // Pasto a franjas
  for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? "#2f9a44" : "#37a84d"; g.fillRect(0, i * (H / 14), W, H / 14 + 1); }
  // Líneas
  const X0 = 70, X1 = W - 70, Y0 = 250, Y1 = H - 120;
  g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 6;
  g.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
  const yM = (Y0 + Y1) / 2;
  g.beginPath(); g.moveTo(X0, yM); g.lineTo(X1, yM); g.stroke();
  g.strokeRect(W / 2 - 220, Y1 - 170, 440, 170); g.strokeRect(W / 2 - 220, Y0, 440, 170);
  // Círculo central rojo y azul
  const R = 130;
  g.save(); g.translate(W / 2, yM); g.rotate(-0.45);
  g.fillStyle = "#e0524f"; g.beginPath(); g.arc(0, 0, R, 0, Math.PI); g.fill();
  g.fillStyle = "#3b6fd8"; g.beginPath(); g.arc(0, 0, R, Math.PI, Math.PI * 2); g.fill();
  g.strokeStyle = "#fff"; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(-R, 0); g.lineTo(R, 0); g.stroke();
  g.fillStyle = "#2b2622"; g.beginPath(); g.arc(0, 0, 44, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = "#eee"; g.beginPath(); g.arc(0, 0, 13, 0, Math.PI * 2); g.fill();
  g.restore();
  // Jugadores
  const imgs = await Promise.all(eq.casillas.map((s) => (s.jug ? cargar(`${SPR}${s.jug.p.shiny ? "shiny/" : ""}${s.jug.p.id}.png`) : null)));
  g.textAlign = "center"; g.font = "700 26px system-ui, sans-serif";
  eq.casillas.forEach((s, i) => {
    if (!s.jug) return;
    const x = X0 + 40 + (s.x / 100) * (X1 - X0 - 80), y = Y1 - 60 - (s.y / 90) * (Y1 - Y0 - 150);
    g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.ellipse(x, y + 52, 52, 14, 0, 0, Math.PI * 2); g.fill();
    if (imgs[i]) g.drawImage(imgs[i], x - 70, y - 90, 140, 140);
    const nombre = s.jug.p.n;
    g.lineWidth = 6; g.strokeStyle = "rgba(0,0,0,.6)"; g.strokeText(nombre, x, y + 84);
    g.fillStyle = "#fff"; g.fillText(nombre, x, y + 84);
    if (eq.capitan === i) { g.fillStyle = "#f2b400"; g.beginPath(); g.arc(x + 52, y - 70, 20, 0, Math.PI * 2); g.fill(); g.fillStyle = "#231a00"; g.font = "800 24px system-ui"; g.fillText("C", x + 52, y - 62); g.font = "700 26px system-ui, sans-serif"; }
  });
  // Cabecera
  const grad = g.createLinearGradient(0, 0, 0, 240); grad.addColorStop(0, "rgba(10,30,18,.96)"); grad.addColorStop(1, "rgba(10,30,18,.75)");
  g.fillStyle = grad; g.fillRect(0, 0, W, 240);
  g.fillStyle = "#f2b400"; g.font = "800 30px system-ui"; g.textAlign = "left"; g.fillText("POKÉ FC", 60, 64);
  g.fillStyle = "#fff"; g.font = "800 64px system-ui"; g.fillText(eq.nombre, 60, 140, W - 120);
  g.font = "600 34px system-ui"; g.fillStyle = "#cfe8d4"; g.fillText(titulo, 60, 196, W - 120);
  // Pie con el resumen
  g.fillStyle = "rgba(10,30,18,.88)"; g.fillRect(0, H - 110, W, 110);
  g.fillStyle = "#fff"; g.font = "600 28px system-ui"; g.textAlign = "left";
  g.fillText(lineas.join("  ·  "), 60, H - 62, W - 340);
  g.textAlign = "right"; g.fillStyle = "#f2b400"; g.font = "800 32px system-ui"; g.fillText("pokefc.com", W - 60, H - 58);
  return new Promise((ok) => c.toBlob(ok, "image/png"));
}

// Abre una ventana con la imagen y las opciones de compartir
export async function compartir(eq, { titulo, lineas, texto }) {
  const o = document.createElement("div");
  o.className = "modal";
  o.innerHTML = `<div class="carta comp-caja"><h3>Compartir</h3><p class="sub">Preparando la imagen...</p></div>`;
  document.body.appendChild(o);
  o.onclick = (e) => { if (e.target === o) o.remove(); };
  const blob = await tarjetaEquipo(eq, { titulo, lineas });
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
