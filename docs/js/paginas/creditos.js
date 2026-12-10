// Créditos, términos y privacidad (/credits, /terms, /privacy).
import { ARTISTAS, CLUB_INFO, ENTRENADORES } from "../equipos.js?v=202612102025";
import { autorRetrato, retrato } from "../retratos.js?v=202612102025";
import { ir, pantalla } from "../rutas.js?v=202612102025";
import { $, esc, ESTADO, imgEntrenador, POR_ID } from "../ui/comun.js?v=202612102025";
import { inicio } from "./inicio.js?v=202612102025";

// ---------- Créditos ----------
// Artistas de los retratos de Mundo Misterioso, con una cara de muestra y cuántos hizo
function creditosRetratos() {
  const por = new Map();
  for (const p of POR_ID.values()) { const a = autorRetrato(p); if (!a) continue; if (!por.has(a)) por.set(a, []); por.get(a).push(p); }
  if (!por.size) return "";
  return `<h3 style="margin-top:18px">Retratos de Mundo Misterioso</h3>
    <p class="sub">Las caras de los Pokémon en el partido son de <a href="https://sprites.pmdcollab.org" target="_blank" rel="noopener">PMD Sprite Collab</a>, bajo licencia <a href="https://creativecommons.org/licenses/by-nc/4.0/deed.es" target="_blank" rel="noopener">CC BY-NC 4.0</a>. Las originales son de Spike Chunsoft y el resto de artistas de la comunidad. Pasa el mouse sobre una cara para ver quién la dibujó.</p>
    <div class="cred-ret">${[...por].sort((a, b) => b[1].length - a[1].length).map(([a, l]) =>
      `<span class="chip-ret">${retrato(l[0], "Happy", "", true)}<b>${esc(a)}</b><small>${l.length}</small></span>`).join("")}</div>`;
}
export function creditos() {
  ESTADO.enJuego = false;
  const lider = (k) => { for (const [c, i] of Object.entries(CLUB_INFO)) if (i.l && i.l.s === k) return `${i.l.n} (${c})`; const e = ENTRENADORES.find(([x]) => x === k); return e ? `${e[1]} (avatar)` : k; };
  pantalla(`<h2>Créditos</h2>
    <div class="carta" style="max-width:760px">
      <h3>Hecho con IA, contado con transparencia</h3>
      <p>Poké FC es un fan game gratuito y sin fines de lucro. La idea, el diseño del juego y cada decisión son de Bastián. El código se escribió con la ayuda de Claude, la IA de Anthropic.</p>
      <p><b>Si eres artista</b> de alguno de los sprites de esta página y no quieres que tu trabajo aparezca en un juego hecho con IA, avísanos y lo quitamos, sin preguntas. Puedes escribirnos abriendo un aviso en <a href="https://github.com/vmbastian/pokefc/issues" target="_blank" rel="noopener">github.com/vmbastian/pokefc/issues</a>.</p>
      <h3 style="margin-top:18px">Artistas de sprites de entrenador</h3>
      <p class="sub">Dibujos hechos por artistas de la comunidad de <a href="https://play.pokemonshowdown.com/sprites/trainers/?filter=credited" target="_blank" rel="noopener">Pokémon Showdown</a>. Aparecen como DT de los clubes de gimnasio de Kalos, Alola, Galar y Paldea, y algunos como avatar.</p>
      ${Object.entries(ARTISTAS).map(([a, l]) => `<div class="credito"><b>${esc(a)}</b><div class="cred-sprites">${l.map((k) => `<figure>${imgEntrenador(k, 'loading="lazy"')}<figcaption>${esc(lider(k))}</figcaption></figure>`).join("")}</div></div>`).join("")}
      ${creditosRetratos()}
      <h3 style="margin-top:18px">Además</h3>
      <ul>
        <li>Los demás sprites de entrenador vienen de los juegos de Pokémon, recopilados por <a href="https://play.pokemonshowdown.com/sprites/trainers/" target="_blank" rel="noopener">Pokémon Showdown</a>.</li>
        <li>Datos y sprites de Pokémon de <a href="https://pokeapi.co" target="_blank" rel="noopener">PokéAPI</a>.</li>
        <li>Íconos de objetos de PokéAPI.</li>
        <li>Pokémon y sus nombres, imágenes, sprites y música pertenecen a Nintendo, Game Freak y The Pokémon Company. Este proyecto no está afiliado a ellos.</li>
      </ul>
    </div>
    <div class="fila" style="margin-top:14px"><button class="btn acento" id="ok">Volver al inicio</button></div>`);
  $("#ok").onclick = inicio;
}

// ---------- Términos y privacidad (/terms y /privacy). Los pide Discord para verificar el bot ----------
const LEGAL = {
  es: {
    terms: ["Condiciones del servicio", [
      ["Qué es Poké FC", "Poké FC (pokefc.com) es un fan game gratuito y sin fines de lucro, hecho por Bastián. No está afiliado a Nintendo, Game Freak ni The Pokémon Company, dueños de Pokémon y sus marcas."],
      ["Uso", "Puedes jugar gratis, con o sin cuenta. Úsalo de buena fe. No intentes romper el juego, hacer trampa en el ranking ni molestar a otras personas en duelos, salas o en el Discord."],
      ["Cuentas", "Puedes entrar con Google, X o Discord. Tu cuenta es tuya y eres responsable de lo que hagas con ella. Podemos borrar puntajes o cuentas que hagan trampa o abusen del servicio."],
      ["Bot de Discord", "El bot de Poké FC da roles, rangos y bienvenidas en el servidor de la comunidad y responde comandos como /ranking. Solo funciona en ese servidor."],
      ["Sin garantías", "El juego se ofrece tal cual. Puede cambiar, fallar o dejar de existir, y el avance o los puntajes se pueden perder."],
      ["Cambios", "Estas condiciones pueden cambiar. La versión vigente siempre está en esta página."],
    ]],
    privacy: ["Política de privacidad", [
      ["Qué guardamos", "Si entras con una cuenta guardamos tu id de usuario, el nombre y la foto que te entrega Google, X o Discord, tu avatar de entrenador, las cuentas que enlazaste y tu colección (partidos, copas, Pokémon usados). Si juegas la Copa del día guardamos tu nombre, foto, equipo y puntaje para el ranking público."],
      ["Partidas online", "Los duelos, la cola al azar y el Torneo LIVE guardan por un tiempo corto el nombre, la foto y el equipo de cada jugador. Se borran solos al vencer."],
      ["Discord", "Si enlazas tu Discord o entras al servidor desde la web, guardamos tu id de Discord unido a tu perfil de Poké FC para darte roles y tu rango. El bot ve tu nombre, foto y roles en el servidor, y no lee tus mensajes."],
      ["En tu dispositivo", "El juego guarda en tu navegador tus ajustes, idioma y la partida en curso."],
      ["Con quién", "No vendemos ni compartimos tus datos. No hay anuncios ni rastreadores. Usamos Firebase (Google) para la base de datos y el inicio de sesión, Cloudflare para el inicio con X y Discord y el bot, y GitHub Pages para la web."],
      ["Borrar tus datos", "Pídelo en el Discord de Poké FC o abriendo un aviso en github.com/vmbastian/pokefc/issues y borramos tu cuenta y lo asociado."],
    ]],
    volver: "Volver al inicio", fecha: "Última actualización",
  },
  en: {
    terms: ["Terms of Service", [
      ["What Poké FC is", "Poké FC (pokefc.com) is a free, non-profit fan game made by Bastián. It is not affiliated with Nintendo, Game Freak or The Pokémon Company, who own Pokémon and its trademarks."],
      ["Use", "You can play for free, with or without an account. Play in good faith. Don't try to break the game, cheat on the leaderboard or harass other people in duels, rooms or on the Discord."],
      ["Accounts", "You can sign in with Google, X or Discord. Your account is yours and you are responsible for what you do with it. We may remove scores or accounts that cheat or abuse the service."],
      ["Discord bot", "The Poké FC bot gives roles, ranks and welcomes in the community server and answers commands like /ranking. It only works in that server."],
      ["No warranty", "The game is provided as is. It may change, break or stop existing, and progress or scores may be lost."],
      ["Changes", "These terms may change. The current version is always on this page."],
    ]],
    privacy: ["Privacy Policy", [
      ["What we store", "If you sign in we store your user id, the name and picture Google, X or Discord give us, your trainer avatar, your linked accounts and your collection (matches, cups, Pokémon used). If you play the Daily Cup we store your name, picture, team and score for the public leaderboard."],
      ["Online matches", "Duels, the random queue and LIVE Tournaments store each player's name, picture and team for a short time. They are deleted automatically when they expire."],
      ["Discord", "If you link your Discord or join the server from the website, we store your Discord id linked to your Poké FC profile to give you roles and your rank. The bot sees your name, picture and roles in the server, and does not read your messages."],
      ["On your device", "The game stores your settings, language and current match in your browser."],
      ["Sharing", "We don't sell or share your data. There are no ads or trackers. We use Firebase (Google) for the database and sign-in, Cloudflare for X and Discord sign-in and the bot, and GitHub Pages for the website."],
      ["Deleting your data", "Ask on the Poké FC Discord or open an issue at github.com/vmbastian/pokefc/issues and we will delete your account and everything linked to it."],
    ]],
    volver: "Back to home", fecha: "Last updated",
  },
  pt: {
    terms: ["Termos de Serviço", [
      ["O que é o Poké FC", "Poké FC (pokefc.com) é um fan game gratuito e sem fins lucrativos, feito pelo Bastián. Não é afiliado à Nintendo, Game Freak nem The Pokémon Company, donas de Pokémon e suas marcas."],
      ["Uso", "Você pode jogar de graça, com ou sem conta. Jogue de boa-fé. Não tente quebrar o jogo, trapacear no ranking nem incomodar outras pessoas em duelos, salas ou no Discord."],
      ["Contas", "Você pode entrar com Google, X ou Discord. Sua conta é sua e você é responsável pelo que faz com ela. Podemos apagar pontuações ou contas que trapaceiem ou abusem do serviço."],
      ["Bot do Discord", "O bot do Poké FC dá cargos, ranks e boas-vindas no servidor da comunidade e responde comandos como /ranking. Só funciona nesse servidor."],
      ["Sem garantias", "O jogo é oferecido como está. Pode mudar, falhar ou deixar de existir, e o progresso ou as pontuações podem se perder."],
      ["Mudanças", "Estes termos podem mudar. A versão atual está sempre nesta página."],
    ]],
    privacy: ["Política de Privacidade", [
      ["O que guardamos", "Se você entrar com uma conta, guardamos seu id de usuário, o nome e a foto que o Google, X ou Discord nos dão, seu avatar de treinador, as contas vinculadas e sua coleção (partidas, copas, Pokémon usados). Se você jogar a Copa do dia, guardamos seu nome, foto, time e pontuação para o ranking público."],
      ["Partidas online", "Duelos, a fila aleatória e o Torneio LIVE guardam por pouco tempo o nome, a foto e o time de cada jogador. São apagados sozinhos ao vencer."],
      ["Discord", "Se você vincular seu Discord ou entrar no servidor pelo site, guardamos seu id do Discord ligado ao seu perfil do Poké FC para dar cargos e seu rank. O bot vê seu nome, foto e cargos no servidor, e não lê suas mensagens."],
      ["No seu dispositivo", "O jogo guarda no seu navegador suas configurações, idioma e a partida em andamento."],
      ["Compartilhamento", "Não vendemos nem compartilhamos seus dados. Não há anúncios nem rastreadores. Usamos Firebase (Google) para o banco de dados e o login, Cloudflare para o login com X e Discord e o bot, e GitHub Pages para o site."],
      ["Apagar seus dados", "Peça no Discord do Poké FC ou abra um aviso em github.com/vmbastian/pokefc/issues e apagamos sua conta e tudo ligado a ela."],
    ]],
    volver: "Voltar ao início", fecha: "Última atualização",
  },
};
export function legal(tipo) {
  ESTADO.enJuego = false;
  const L = LEGAL[(document.documentElement.lang || "es").slice(0, 2)] || LEGAL.es;
  const [titulo, secciones] = L[tipo];
  const otro = tipo === "terms" ? ["privacy", L.privacy[0]] : ["terms", L.terms[0]];
  pantalla(`<div style="max-width:760px;margin:0 auto"><h2 style="text-align:center">${titulo}</h2>
    <div class="carta legal">
      ${secciones.map(([h, p]) => `<h3>${h}</h3><p>${p}</p>`).join("")}
      <p class="sub">${L.fecha} 2026-12-06 · <a href="/${otro[0]}" id="legal-otro">${otro[1]}</a></p>
    </div>
    <div class="fila" style="margin-top:14px;justify-content:center"><button class="btn acento" id="ok">${L.volver}</button></div></div>`);
  $("#legal-otro").onclick = (e) => { e.preventDefault(); ir(otro[0]); };
  $("#ok").onclick = inicio;
  scrollTo(0, 0);
}
