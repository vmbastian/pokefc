# Poké FC — guía para Claude

Fan game gratuito de fútbol con Pokémon en **pokefc.com**. Lo desarrolla Bastián (vmbastian). Este archivo resume cómo está hecho y cómo trabajamos, para seguir donde quedamos.

## Cómo trabajar con Bastián

- Responder siempre en español (Chile), cercano y corto. **Sin dos puntos en la redacción** (le molestan). Usar oraciones separadas.
- Le importa mucho la estética. Todo centrado (también vertical en pantallas cortas), bien alineado, legible en modo claro y oscuro. Evitar el scroll en PC.
- Manda capturas con bugs y pide varias cosas en un mensaje. Hacerlas todas, subir y resumir qué cambió, en listas cortas.
- Decir siempre qué no se pudo probar (lo online necesita gente real).
- Cuando pide algo grande, proponer y preguntar solo si hay dudas reales. Si está claro, hacerlo.

## Reglas del repo

- Commits de **una sola palabra** (ej. `Liga6`, `Oscuro`). Nunca forzar push. Firma con el usuario vmbastian:
  `git -c user.name="vmbastian" -c user.email="vmbastian@users.noreply.github.com" commit -qm "Palabra"`
- **Antes de cada push correr `python3 tools/version.py`**. Actualiza el `?v=` (cache) y genera las carpetas de cada ruta (`/daycup/index.html`, etc. con su título y tarjeta para compartir) y el `404.html` (sirve los links `/room/CODIGO` y `/live/CODIGO`).
- Cada cambio visible se anota en `js/novedades.js` (primera entrada, más nuevo arriba). Se ve en /news.
- Textos nuevos en español en el código. Si se puede, agregarlos a `js/lang/en-US.js` y `js/lang/pt-BR.js` (TEXTOS y NOMBRES).

## Arquitectura

Vanilla JS con módulos ES, sin build. GitHub Pages con dominio propio.

Todo lo que se publica vive en **`docs/`** (GitHub Pages publica desde esa carpeta). Las rutas de abajo son dentro de `docs/`. En la raíz quedan solo `docs/`, `firebase/`, `worker/`, `tools/` y los README.

- `index.html` · barra superior, script inline del tema (pone `html.oscuro` y `data-tema`).
- `js/app.js` · solo el arranque. `js/rutas.js` · router (`PAGINAS`, `ir()`, `abrirRuta`, `fijarRuta`, `pantalla`). Los modos y páginas se cargan con `modulo("modos/x.js")` al entrar a su ruta.
- `js/ui/` · piezas comunes. `comun.js` (CONFIG, POOL, `ESTADO` con enJuego, modoActual, temaRanked, torneoVigente, guia), `partido.js` (`verPartido`, animación, relato, paneles), `draft.js`, `cancha.js`, `fichas.js`, `llave.js`, `recompensas.js`, `tablas.js`, `sesion.js`, `social.js`, `cabecera.js`, `tema.js`, `guia.js`.
- `js/modos/` · un archivo por modo. `js/paginas/` · inicio, colección, ajustes, cuenta, novedades, stats, créditos.
- `js/torneo.js` · reglas de torneo sin pantallas. `crucesRonda` y `jugarCruce` los usan el LIVE online (`calcularTorneo` en `modos/live.js`) y el de un dispositivo (`modos/vivo.js`). Un modo nuevo con rondas parte de ahí.
- El estado que se cambia desde varios archivos va en `ESTADO` (un import no se puede reasignar). Los imports internos llevan `?v=` y `tools/version.py` los actualiza en todas las subcarpetas.
- `js/partido.js` · motor del partido (`simular`). **Determinista** con `derivar(semilla, ...)`. Duelos y Torneo LIVE dependen de que todos los dispositivos calculen lo mismo. No meter `Math.random` en el motor.
- `js/draft.js` · ofertas, evoluciones (`revisarEvoluciones`, `evolucionarA`, `BONO_CANTERA=4`), lluvia de Eevees.
- `js/nube.js` · Firebase (auth, salas de duelo, cola al azar, Torneo LIVE, copa del día).
- `js/coleccion.js` · Pokédex, shinies e insignias (`INSIGNIAS` = nombre, descripción, sprite del objeto de PokéAPI, nombre del objeto).
- `js/trofeos.js` · 4 trofeos SVG propios (Esfera, Iniciales, Arcoíris, Ocho Medallas). `trofeoDe(semilla)` sortea uno.
- `js/compartir.js` · imagen para compartir en canvas (cancha completa, nota por puesto, media, trofeo).
- `js/i18n.js` + `js/lang/*` · idiomas (es, en, pt). Cambiar idioma recarga la página, por eso el avance de los drafts se guarda.
- `estilo.css` · todo el CSS. Modo oscuro con variables en `html[data-tema="oscuro"]`, media query del sistema y reglas `html.oscuro ...`. `.estadio` (inicio) fuerza colores claros.
- `data/pokemon.json` · datos. Atributos `a` (RIT TIR PAS REG DEF FIS AER POR), `aj` (rating por puesto, se recalcula con `ajuste(a, rol)` y `PESOS` de `js/base.js`), `hab` = [nombre, {ATR: +n}]. Formas de Rotom con `base: 479` (no salen solas en `POOL`).
- `firebase/firestore.rules` · reglas. **Si cambian hay que publicarlas** en console.firebase.google.com, proyecto `pokefc-37e0d`, Firestore → Reglas (se pega el archivo en el editor y "Publicar").
- `worker/` · Cloudflare Worker `pokefc-auth` (login con Discord, token propio).

## Modos de juego (rutas en inglés)

/friendly (amistoso CPU) · /duel y /room/CODIGO (duelo con amigo) · /random (cola al azar, 25 s por pick) · /daycup (Copa del día, misma para todos, una vez por día, ranking con alineaciones) · /cup (Copa roguelike, llave de 5) · /baby (Liga Bebé, 6 equipos ida y vuelta, canteranos que evolucionan) · /live (Torneo LIVE) · /collection · /settings · /account · /ranking · /news · /games · /pokemon · /credits

### Torneo LIVE (lo último que se hizo)
- **Online con salas** (`torneos/{codigo}` en Firestore). Lista de salas abiertas (latido del anfitrión cada 20 s, se ven sin sesión), salas privadas con clave (la clave nunca se guarda en claro; huella en `torneos/{c}/privado/clave`, link con `#clave=`), entrar por código. Crear pide cuenta, entrar basta un nombre de invitado. Fotos de Discord/Google o el entrenador.
- 3 a 8 jugadores. Formato con vidas (10) o llave (solo 4 u 8). Draft simultáneo de 30 s por pick, guardado local.
- Cada ronda todos suben su equipo a `torneos/{c}/equipos/{ronda}_{uid}`. Cada cliente recalcula todo con `calcularTorneo` (determinista). Los partidos parten juntos cuando todos dicen listo, velocidad por votación. El anfitrión puede "seguir sin esperar" (juega su último equipo en automático).
- **En un dispositivo** (`copaVivo`). Draft "de una vez" o alternado, botón "Solo resultados" por ronda.

## Discord (servidor de la comunidad)
- Lo maneja el bot del Worker. `https://auth.pokefc.com/discord/montar?k=ID_SERVIDOR` arma todo según `CANALES`, `IDIOMAS` y `ROLES_EQUIPO` (idempotente, si dice "Falta un poco" se abre otra vez). Los ids de canales quedan en KV `canales`.
- Roles 🛠️ Dev (Bastián, DEV_ID en el Worker), 🟨 Árbitro (moderadores), 🤖 Bots, idiomas 🇪🇸 🇺🇸 🇧🇷 (botones en bienvenida, se puede tener más de uno).
- Categorías ⚽ Poké FC (compartida, foros de sugerencias y bugs), una por idioma con los mismos canales y voces, 🛡️ Staff y 📦 Archivo.
- `/discord/unirse?l=es` mete a la persona al servidor con idioma, jugador y rango (scope guilds.join). En la web se activa con `UNIRSE_LISTO` en `js/nube.js`.

## Probar en local

`python3 tools/servidor.py` (puerto 8765, sirve `404.html` en rutas desconocidas como GitHub Pages) y Playwright. El entorno de nube no llega a gstatic, Showdown, PokéAPI ni Firebase, así que lo online no se puede probar ahí.

## Pendientes conocidos

- Ranking histórico de la Copa del día (más copas ganadas, racha más larga). Necesita stats públicas por usuario.
- Changelog automático a un canal #novedades de Discord (vía el Worker).
- Más avatares de entrenador.
- Traducciones que faltan en en/pt (Torneo LIVE, Mi cuenta, recompensas, ranking, textos nuevos).
- Exploit de la semilla en duelos (ocultar equipos hasta que ambos suban, mezclar la semilla con los dos equipos).
- Ranked con Elo (está como "Pronto" en el inicio).
- Ideas a futuro: duelos por generación y monotipo.
- Monetización. Se habló de anuncios con recompensa y se descartó por riesgo legal (usa marcas de Pokémon y dice "sin fines de lucro"). Si acaso, donación voluntaria sin ventajas.
