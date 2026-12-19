<div align="center">

# ⚽ Poké FC

### Fútbol Pokémon. Arma tu once, juega la copa y levanta el trofeo.

[![Jugar](https://img.shields.io/badge/Jugar_ahora-pokefc.com-f2b400?style=for-the-badge)](https://pokefc.com)

![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-f7df1e?logo=javascript&logoColor=black)
![Firebase](https://img.shields.io/badge/Firebase-cuentas_y_online-ffca28?logo=firebase&logoColor=black)
![Cloudflare](https://img.shields.io/badge/Cloudflare-DNS_·_Worker_·_R2-f38020?logo=cloudflare&logoColor=white)
![Fan game](https://img.shields.io/badge/fan_game-gratis_y_sin_fines_de_lucro-2e7d32)

</div>

---

## 🎮 Qué es

Poké FC es un juego de draft de fútbol con Pokémon. Eliges formación, drafteas tu plantel entre opciones al azar y los partidos se relatan jugada a jugada, como una transmisión. Cada Pokémon tiene atributos de futbolista calculados a partir de sus stats, su tipo y su forma, así que un Machamp juega distinto a un Jolteon.

## ✨ Modos

| Modo | Ruta | De qué se trata |
| --- | --- | --- |
| ⚽ **Amistoso** | [/friendly](https://pokefc.com/friendly) | Haz tu draft y juega contra un club al azar. |
| 🎲 **Rival al azar** | [/random](https://pokefc.com/random) | Cola online contra cualquier persona conectada, 25 segundos por elección. |
| 🤝 **Duelo con un amigo** | [/duel](https://pokefc.com/duel) | Crea una sala, comparte el código y jueguen online. |
| 📅 **Copa del día** | [/daycup](https://pokefc.com/daycup) | La misma copa para todos, una vez al día, con ranking y alineaciones. |
| 🏆 **Copa roguelike** | [/cup](https://pokefc.com/cup) | Cinco eliminatorias contra clubes de gimnasio, con recompensas entre rondas. |
| 🍼 **Liga Bebé** | [/baby](https://pokefc.com/baby) | Seis equipos, ida y vuelta. Tus bebés evolucionan partido a partido. |
| 📡 **Torneo LIVE** | [/live](https://pokefc.com/live) | De 3 a 8 jugadores, online con salas o en un mismo dispositivo. Con vidas o en llave. |
| 🥇 **Ranked** | [/ranked](https://pokefc.com/ranked) | 1 vs 1 contra alguien de tu nivel. Sube de división con tu Elo. |

Además están Mi colección (Pokédex, variocolor e insignias), Pokémon del día, Ranking, Novedades y Ajustes.

## ⚙️ Lo que trae

- 16 formaciones con variantes (4-3-3 ofensivo, 4-4-2 rombo, falso 9 y más).
- Capitán con bonus, habilidades propias, evoluciones durante el torneo y la lluvia de Eevees.
- Partido animado con relato en cascada, notas por jugador y tanda de penales en vivo.
- Pokédex, variocolor, insignias y cuatro trofeos que se sortean en cada copa.
- Imagen del equipo para compartir, con la cancha, las notas y el trofeo.
- Cuentas con Google, Discord o X, avatares de entrenador y modo oscuro.
- Música de fondo por ciudad con reproductor propio.
- En español (España y Latinoamérica), inglés y portugués.

## 🛠️ Cómo está hecho

Es un sitio estático en JavaScript con módulos, sin frameworks ni paso de compilación. Se publica la carpeta `docs/` con GitHub Pages detrás de Cloudflare. Firebase guarda las cuentas, las salas y los rankings, y la música vive en Cloudflare R2.

```
docs/                       todo lo que se publica en pokefc.com
  index.html                la página (barra superior y tema claro u oscuro)
  estilo.css                todo el diseño
  js/app.js                 arranque (carga datos, abre la ruta y la cuenta)
  js/rutas.js               rutas y pantalla. Cada modo se baja recién al entrar
  js/ui/                    piezas que comparten todos los modos (partido, draft, cancha, fichas, llave, recompensas, tablas)
  js/modos/                 un archivo por modo (amistoso, duelo, ranked, copa, liga, live, vivo, amigos)
  js/paginas/               lo que no es partido (inicio, colección, ajustes, cuenta, novedades, stats, créditos)
  js/torneo.js              reglas de torneo sin pantallas (cruces, vidas, llave, rival CPU)
  js/partido.js             motor del partido, determinista a partir de una semilla
  js/draft.js               ofertas del draft y evoluciones
  js/nube.js                Firebase (cuentas, duelos, cola, Torneo LIVE, Copa del día)
  js/coleccion.js           Pokédex, variocolor e insignias
  js/trofeos.js             los cuatro trofeos
  js/compartir.js           imagen para compartir
  js/novedades.js           lo que sale en /news (lo nuevo va arriba)
  js/i18n.js, js/lang/      idiomas
  js/…                      equipos, relato, música, avatares, guardado y más
  data/pokemon.json         atributos de futbolista de cada Pokémon
  img/                      imágenes de las tarjetas al compartir
  daycup/, cup/, live/, …   copias de index.html para cada ruta (generadas)
  404.html                  copia para los links /room/… y /live/… (generada)
  CNAME                     dominio pokefc.com
firebase/                   reglas de Firestore y guía del proyecto
worker/auth.js              Worker de Cloudflare (login con Discord y X, bot)
worker/login.js             Worker que sirve pokefc.com/__/auth (ventana de Google con pokefc.com)
tools/version.py            prepara cada publicación (ver abajo)
tools/novedades.py          cierra la versión de las novedades al publicar
tools/retratos.py           arma data/retratos.json (caras de Mundo Misterioso y sus artistas)
tools/servidor.py           servidor para probar en tu computador
```

### Antes de publicar

```bash
python3 tools/version.py
```

GitHub Pages no conoce las rutas del juego, así que este script crea dentro de `docs/` una carpeta por ruta con una copia de `index.html`, cada una con su título y su tarjeta al compartir. También regenera `404.html` y pone una versión nueva (`?v=`) a los archivos para que nadie quede con caché vieja. Las carpetas de rutas y el `404.html` no se editan a mano.

### Probar en tu computador

```bash
python3 tools/servidor.py
# y abre http://localhost:8765
```

Sirve el `404.html` en las rutas desconocidas, igual que GitHub Pages, así que los links de sala funcionan. Lo online (cuentas, duelos, Torneo LIVE) necesita conexión a Firebase.

## 🎨 Créditos

La idea, el diseño del juego y cada decisión son de **Bastián**. El código se escribió con ayuda de **Claude**, la IA de Anthropic, y lo decimos abiertamente.

Los sprites de Pokémon y de entrenadores vienen de [Pokémon Showdown](https://play.pokemonshowdown.com) y [PokéAPI](https://pokeapi.co). Algunos entrenadores fueron dibujados por artistas de su comunidad, **Gnomowladny**, **Brumirage**, **kyledove** y **Beliot419**, y aparecen acreditados dentro del juego. Si eres uno de ellos y no quieres que tu trabajo aparezca acá, [abre un aviso](https://github.com/vmbastian/pokefc/issues) y lo quitamos, sin preguntas.

## ⚖️ Aviso

Poké FC es un fan game gratuito, sin fines de lucro y sin relación con Nintendo, Game Freak, Creatures ni The Pokémon Company. Pokémon y sus personajes son marcas de sus respectivos dueños. Si algún titular de derechos lo pide, el contenido se retira.
