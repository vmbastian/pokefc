<div align="center">

# ⚽ Poké FC

### Fútbol Pokémon. Arma tu once, juega la copa y levanta el trofeo.

[![Jugar](https://img.shields.io/badge/Jugar_ahora-pokefc.com-f2b400?style=for-the-badge)](https://pokefc.com)

![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-f7df1e?logo=javascript&logoColor=black)
![Firebase](https://img.shields.io/badge/Firebase-cuentas_y_ranking-ffca28?logo=firebase&logoColor=black)
![Cloudflare](https://img.shields.io/badge/Cloudflare-DNS_·_Worker_·_R2-f38020?logo=cloudflare&logoColor=white)
![Fan game](https://img.shields.io/badge/fan_game-gratis_y_sin_fines_de_lucro-2e7d32)

</div>

---

## 🎮 Qué es

Poké FC es un juego de draft de fútbol con Pokémon. Eliges formación, drafteas tu plantel entre opciones al azar y los partidos se relatan jugada a jugada, como una transmisión. Cada Pokémon tiene atributos de futbolista calculados a partir de sus stats, su tipo y su forma, así que un Machamp juega distinto a un Jolteon.

## ✨ Modos

| Modo | De qué se trata |
| --- | --- |
| 🏆 **Copa roguelike** | Eliminación directa contra clubes de gimnasio de todas las regiones. Entre rondas eliges recompensas comunes, raras o épicas. |
| 📅 **Copa del día** | El mismo draft para todos durante el día, con ranking global. |
| 🍼 **Liga Bebé** | Partes con Pokémon bebé que evolucionan mientras juegas. |
| 🤝 **Copa en vivo** | De 2 a 8 jugadores en el mismo dispositivo, con vidas. Gana el último que sigue en pie. |

## ⚙️ Lo que trae

- 16 formaciones con variantes (4-3-3 ofensivo, 4-4-2 rombo, falso 9 y más).
- Capitán con bonus, sinergia secreta entre las Eeveelutions y pie hábil de cada jugador.
- Relato completo o resumen, con velocidad ajustable y tanda de penales en vivo.
- Logros, evoluciones y atajadas imposibles destacadas.
- Música de fondo por ciudad con reproductor propio.
- Cuentas con Google o X, avatares de entrenador y tarjeta del equipo para compartir.

## 🛠️ Cómo está hecho

Es un sitio estático, sin frameworks ni paso de compilación.

```
index.html          la página
404.html            copia de la página para los links de sala (/room/…)
daycup/, cup/, …    copias de la página para cada ruta, con su tarjeta al compartir (las genera js/novedades.js    novedades (changelog) que salen en /news. Agrega lo nuevo arriba
tools/version.py)
img/compartir.jpg   imagen de la tarjeta al compartir el link
estilo.css          todo el diseño
js/                 lógica del juego (draft, motor de partido, música, cuentas)
data/pokemon.json   atributos de cada Pokémon
worker/auth.js      Worker de Cloudflare para entrar con X y Discord
firebase/           reglas de Firestore y guía del proyecto
tools/version.py    actualiza la versión de los archivos y genera las copias de cada ruta antes de publicar
```

Se publica con GitHub Pages detrás de Cloudflare, y la música vive en Cloudflare R2.

Para probarlo en tu computador

```bash
python3 -m http.server 8000
# y abre http://localhost:8000
```

## 🎨 Créditos

La idea, el diseño del juego y cada decisión son de **Bastián**. El código se escribió con ayuda de **Claude**, la IA de Anthropic, y lo decimos abiertamente.

Los sprites de Pokémon y de entrenadores vienen de [Pokémon Showdown](https://play.pokemonshowdown.com). Algunos entrenadores fueron dibujados por artistas de su comunidad, **Gnomowladny**, **Brumirage**, **kyledove** y **Beliot419**, y aparecen acreditados dentro del juego. Si eres uno de ellos y no quieres que tu trabajo aparezca acá, [abre un aviso](https://github.com/vmbastian/pokefc/issues) y lo quitamos, sin preguntas.

## ⚖️ Aviso

Poké FC es un fan game gratuito, sin fines de lucro y sin relación con Nintendo, Game Freak, Creatures ni The Pokémon Company. Pokémon y sus personajes son marcas de sus respectivos dueños. Si algún titular de derechos lo pide, el contenido se retira.
