// Poké FC · Worker "pokefc-login" de Cloudflare.
// Sirve en pokefc.com/__/* la página de inicio de sesión de Firebase (la que abre el botón de Google).
// Así la ventana dice pokefc.com y no pokefc-37e0d.firebaseapp.com. Es lo que Firebase llama
// "proxy auth requests to firebaseapp.com" y se usa con authDomain: "pokefc.com" en docs/js/firebase-config.js.
//
// En Cloudflare va con la ruta  pokefc.com/__/*  (zona pokefc.com). No necesita secretos.
// En Google Cloud (proyecto pokefc-37e0d, Credenciales, cliente web de OAuth) debe estar la URI de
// redirección  https://pokefc.com/__/auth/handler
const ORIGEN = "https://pokefc-37e0d.firebaseapp.com";

export default {
  async fetch(req) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/__/auth/") && !url.pathname.startsWith("/__/firebase/")) return fetch(req);
    const destino = ORIGEN + url.pathname + url.search;
    const r = await fetch(destino, {
      method: req.method,
      headers: req.headers,
      body: ["GET", "HEAD"].includes(req.method) ? undefined : req.body,
      redirect: "manual",
    });
    return new Response(r.body, r);
  },
};
