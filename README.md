<div align="center">

# ⚽ Poké FC

### Fútbol Pokémon

[![Jugar](https://img.shields.io/badge/Jugar_ahora-pokefc.com-f2b400?style=for-the-badge)](https://pokefc.com)

</div>

---

Arma tu once de Pokémon con un draft, elige formación y mira el partido relatado jugada a jugada.

| Modo | |
| --- | --- |
| 🏆 Copa roguelike | Eliminación directa contra clubes de gimnasio, con recompensas entre rondas |
| 📅 Copa del día | El mismo draft para todos, con ranking |
| 🍼 Liga Bebé | Pokémon bebé que evolucionan |
| 🤝 Copa en vivo | De 2 a 8 jugadores con vidas |

## Código

Sitio estático en JavaScript, sin frameworks.

```
js/                 juego
data/pokemon.json   atributos
worker/auth.js      login con X y Discord
firebase/           reglas de Firestore
tools/version.py    versión de los archivos al publicar
```

Para probarlo, `python3 -m http.server` y abre `localhost:8000`.

## Créditos

Idea y diseño de **Bastián**, código escrito con ayuda de **Claude** (Anthropic).

Sprites de [Pokémon Showdown](https://play.pokemonshowdown.com). Algunos entrenadores son de **Gnomowladny**, **Brumirage**, **kyledove** y **Beliot419**. Si eres artista y prefieres no estar, [avísanos](https://github.com/vmbastian/pokefc/issues) y lo quitamos.

Fan game gratuito y sin relación con Nintendo, Game Freak ni The Pokémon Company.
