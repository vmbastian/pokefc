// Novedades de Poké FC, versión por versión. Se muestra en pokefc.com/news.
//
// Cómo agregar un cambio
// - Va en la PRIMERA entrada (la que no tiene versión todavía). Lo más nuevo arriba.
// - Cada cambio es ["seccion", "texto"]. Secciones según los botones del inicio
//   live (Torneo LIVE), ranked, amistoso (CPU, rival al azar, duelos), dia (Copa del día),
//   copas (Copa roguelike y Liga Bebé), coleccion, pokemon (equilibrio y habilidades), general.
// - Un texto suelto también sirve. Si parte con "Torneo LIVE. ", "Ranked. ", "Liga Bebé. ", etc.
//   cae en su sección sola. Si no, va a general.
//
// La versión, la fecha y la hora (HH:MM:SS de Chile) las pone tools/novedades.py al publicar (9:00, 15:00 y 21:00 de Chile).
export const NOVEDADES = [
  {
    version: "", fecha: "", titulo: "",
    cambios: [
    ],
  },
  {
    version: "1.5.30", fecha: "2027-01-02", hora: "11:51:06", titulo: "Novedades más livianas",
    cambios: [
      ["general", "La página de novedades muestra las 6 versiones más recientes y carga menos. Las anteriores se abren con un botón al final."],
    ],
  },
  {
    version: "1.5.29", fecha: "2027-01-01", hora: "11:51:06", titulo: "Insignias traducidas",
    cambios: [
      ["coleccion", "En tu colección, las 13 insignias difíciles y los objetos de cada insignia ya se leen en inglés y portugués."],
    ],
  },
  {
    version: "1.5.28", fecha: "2026-12-31", hora: "11:51:05", titulo: "Historial completo traducido",
    cambios: [
      ["general", "Todas las novedades, desde la versión 1.0, ya se leen en inglés y portugués."],
    ],
  },
  {
    version: "1.5.27", fecha: "2026-12-30", hora: "11:51:16", titulo: "Todas las novedades traducidas",
    cambios: [
      ["general", "Las novedades de las versiones 1.3 a 1.5.2 también se leen en inglés y portugués."],
    ],
  },
  {
    version: "1.5.26", fecha: "2026-12-29", hora: "11:51:15", titulo: "Novedades antiguas traducidas",
    cambios: [
      ["general", "Las novedades de las versiones 1.5.2.1 a 1.5.4 también se leen en inglés y portugués."],
    ],
  },
  {
    version: "1.5.25.1", fecha: "2026-12-28", hora: "12:15:15", titulo: "Más novedades traducidas",
    cambios: [
      ["general", "Las novedades de las versiones 1.5.5 a 1.5.9 también se leen en inglés y portugués."],
    ],
  },
  {
    version: "1.5.25", fecha: "2026-12-27", hora: "14:45:39", titulo: "Novedades traducidas",
    cambios: [
      ["general", "Las novedades de diciembre (versiones 1.5.10 a 1.5.24) ya se leen en inglés y portugués."],
    ],
  },
  {
    version: "1.5.24", fecha: "2026-12-26", hora: "14:45:37", titulo: "Botones, entrenadores y Copas sin scroll",
    cambios: [
      ["copas", "La pantalla de Copas entra completa en PC sin hacer scroll. Las tarjetas del Centro de entrenamiento son más compactas."],
      ["general", "En Ajustes y Mi cuenta la lista de los 300 entrenadores va plegada. Tema, relato y velocidad ya no quedan escondidos al fondo de la página."],
      ["general", "Los botones secundarios (Volver, Entrar, Salir…) tienen un borde más marcado y ya no se pierden sobre fondo blanco en modo claro. En modo oscuro también resaltan un poco más."],
    ],
  },
  {
    version: "1.5.23", fecha: "2026-12-25", hora: "20:45:40", titulo: "Liga Bebé y entrenamientos",
    cambios: [
      ["copas", "Liga Bebé. Los equipos que pierden también crecen. Un bebé evoluciona con nota 7 o si es la figura, y por cada partido sin evolucionar se le pide 0,1 menos."],
      ["copas", "Lo que un Pokémon gana entrenando ya no se pierde al evolucionar. Vale en la Liga Bebé, las Copas y el Torneo LIVE."],
      ["copas", "Los entrenamientos se ven con un número. Sinistea+++++ ahora es Sinistea+5. También se lee bien el ♂ y el ♀ de los Nidoran en la cancha."],
    ],
  },
  {
    version: "1.5.22", fecha: "2026-12-25", hora: "14:45:43", titulo: "Últimas traducciones",
    cambios: [
      ["live", "Torneo LIVE en un dispositivo. En inglés y portugués los equipos parten con nombre en ese idioma (Team 1, Time 1). También se traducen las evoluciones de otros equipos en la Liga Bebé y el aviso de la Mega en Copas."],
    ],
  },
  {
    version: "1.5.21", fecha: "2026-12-24", hora: "14:45:40", titulo: "Más traducciones",
    cambios: [
      ["general", "Cambios desde la banca, capitán, sorteo de la llave, tablas, nombres de puestos y avisos al salir de una partida ya están en inglés y portugués."],
    ],
  },
  {
    version: "1.5.20", fecha: "2026-12-23", hora: "14:45:34", titulo: "Duelos y Copa del día traducidos",
    cambios: [
      ["amistoso", "Duelos, rival al azar, retos, la Copa del día y la semana del PokéNav traducen los textos que faltaban al inglés y portugués."],
    ],
  },
  {
    version: "1.5.19", fecha: "2026-12-22", hora: "14:45:44", titulo: "Más traducciones",
    cambios: [
      ["general", "Ajustes, créditos, Pokémon del día, estadísticas y novedades traducen los textos que faltaban al inglés y portugués."],
    ],
  },
  {
    version: "1.5.18", fecha: "2026-12-21", hora: "14:45:37", titulo: "Torneo LIVE local traducido",
    cambios: [
      ["live", "El Torneo LIVE en un dispositivo (reglas, draft por turnos, resultados y recompensas) ya está en inglés y portugués."],
    ],
  },
  {
    version: "1.5.17", fecha: "2026-12-21", hora: "08:45:44", titulo: "Llega el PokéNav",
    cambios: [
      ["copas", "Llega el PokéNav. Entre partido y partido de Copas y Liga Bebé tienes una semana con el viernes y el sábado libres. Cada día eliges entrenar a un jugador, un amistoso con el Buscacombates o descansar."],
      ["copas", "Si la copa se acaba (pierdes o juegas la final) o es la última fecha de la Liga Bebé, ya no aparece la pantalla de evolución."],
      ["copas", "El PokéNav tiene calendario de temporada animado. Las casillas entran en cascada, se dan vuelta al elegir y el día avanza solo hasta el partido del miércoles."],
      ["copas", "En Copas, ganar en el Buscacombates te da un objeto. En la Liga Bebé les da experiencia a tus bebés y evolucionan con nota 6,5 en el próximo partido."],
      ["copas", "Descansar hace que tu plantel se canse menos en el partido del miércoles."],
    ],
  },
  {
    version: "1.5.16", fecha: "2026-12-20", hora: "20:45:34", titulo: "Revancha y Pretemporada en Copas",
    cambios: [
      ["copas", "Pretemporada ahora llega hasta +6. Los niveles nuevos se abren al llegar a la Copa de los Andes, la Copa Continental del Sur y las copas de Europa, así tu plantel sube a la par de los rivales."],
      ["copas", "Nueva mejora Revancha en el Centro de entrenamiento. Si pierdes un partido de la copa puedes jugarlo de nuevo, una vez por copa (dos con el nivel 2)."],
      ["copas", "La sede elegida ahora muestra cuánto suma tu Pretemporada al lado de lo que suben los rivales."],
    ],
  },
  {
    version: "1.5.15", fecha: "2026-12-20", hora: "14:45:39", titulo: "Torneo LIVE traducido",
    cambios: [
      ["live", "Las partidas del Torneo LIVE (espera, votación de velocidad, recompensas y final) ya están en inglés y portugués."],
    ],
  },
  {
    version: "1.5.14", fecha: "2026-12-20", hora: "08:45:43", titulo: "Penales, medias y bonos",
    cambios: [
      ["general", "Textos de bonos más cortos en fichas, objetos y recompensas. Ahora dicen solo lo que suman, como \"Capitán · +3 a todo\"."],
      ["copas", "Las medias en la cancha, la previa y los paneles del partido ahora suman el objeto de cada Pokémon, igual que al repartirlos."],
      ["general", "Las tandas de penales se cortan apenas quedan decididas. Si el rival ya no puede alcanzarte, no patea los que le faltan."],
    ],
  },
  {
    version: "1.5.13", fecha: "2026-12-19", hora: "20:46:00", titulo: "Buzón de ideas y Shedinja",
    cambios: [
      ["pokemon", "Shedinja tiene Superguarda. Su ficha es de 9 y juega de DC o MC, pero solo le entra lo súper eficaz. Nadie le quita la pelota ni le gana un mano a mano, salvo con Fuego, Volador, Roca, Fantasma o Siniestro, que lo dejan KO y sale lesionado. Sale muy poco en el draft, salvo que ya tengas a Ninjask, su hermano. Juntos arman el Huracán Fantasma."],
      ["general", "Al entrar con Google la ventana ahora dice pokefc.com en vez de una dirección con números."],
      ["general", "Buzón de ideas. Al terminar un partido sale abajo a la derecha un botón para dejar una idea para mejorar Poké FC. Se leen todas una vez al día."],
      ["copas", "La sinergia Eevee ahora parte con 2 eeveeluciones en cancha. Una sola ya no suma nada."],
    ],
  },
  {
    version: "1.5.12", fecha: "2026-12-19", hora: "14:45:42", titulo: "Torneo LIVE en inglés y portugués",
    cambios: [
      ["live", "Las salas del Torneo LIVE (lista, crear, entrar con código y sala de espera) ya están en inglés y portugués."],
    ],
  },
  {
    version: "1.5.11", fecha: "2026-12-18", hora: "14:45:36", titulo: "Copas en inglés y portugués",
    cambios: [
      ["copas", "La pantalla de Copas, el Centro de entrenamiento y la tienda de Megapiedras ya están en inglés y portugués."],
    ],
  },
  {
    version: "1.5.10", fecha: "2026-12-18", hora: "08:45:34", titulo: "Megas más parejas",
    cambios: [
      ["copas", "La Mega elegida para la copa ya no se puede cambiar con el botón Cambiar del draft. Sale primero y queda en tu equipo."],
      ["pokemon", "Megas más parejas. Todas rinden al menos 92 en su mejor puesto. Las de base floja suben más en su estilo, por ejemplo Mega Mawile pasa de 74 a 92 (TIR 99) y Mega Medicham de 80 a 92."],
    ],
  },
  {
    version: "1.5.9", fecha: "2026-12-17", hora: "14:46:15", titulo: "Salón de la fama y Megas por ratos",
    cambios: [
      ["amistoso", "Cuando alguien está buscando partido online, el inicio lo muestra en la cancha con su nombre y un botón Jugar que te lleva directo a jugar contra esa persona. Los botones de Rival al azar y Ranked también dicen cuántos esperan."],
      ["general", "Estadísticas. La Mega que eliges antes de una copa ya no cuenta como pick en el draft. Inflaba el % elegido (Mewtwo salía con 2430%). Los días anteriores se muestran sin los Pokémon con Mega en esa tabla."],
      ["coleccion", "Salón de la fama en tu colección. Guarda tus equipos campeones (Copas, Copa del día, Liga Bebé y Torneo LIVE) con su once, banca y capitán."],
      ["coleccion", "Cada Pokémon tiene su galardón. Suma un título cada vez que sale campeón contigo, aunque no evolucione. Bronce, Plata (3), Oro (5) y Leyenda (10). Se ve en la Pokédex y al tocarlo."],
      ["copas", "La Mega ya no dura todo el partido. Megaevoluciona al 10' y al 55', con destello en la cancha, Dura según la ronda, 20 minutos en la primera y 40 en la final. En los partidos grandes se cansa más mientras está Mega."],
      ["copas", "Arreglado. Con una Mega en tu equipo nadie evolucionaba en la copa. Ahora tus canteranos vuelven a evolucionar al jugar bien o al sumar tres partidos."],
      ["copas", "Las estadísticas de tu Mega ya se ven antes del partido. En la tienda de Megapiedras (toca una para ver cómo queda antes de comprarla), en el draft y en la previa, donde sale megaevolucionada en la cancha."],
    ],
  },
  {
    version: "1.5.8.2", fecha: "2026-12-17", hora: "13:56:41", titulo: "Sin reproductor en el celular",
    cambios: [
      ["general", "Al salir del navegador ya no queda el reproductor de Poké FC en las notificaciones del celular."],
    ],
  },
  {
    version: "1.5.8.1", fecha: "2026-12-17", hora: "13:20:47", titulo: "Música en segundo plano",
    cambios: [
      ["general", "En el celular la música se detiene al salir del navegador o cambiar de app, y vuelve sola al regresar."],
    ],
  },
  {
    version: "1.5.8", fecha: "2026-12-12", hora: "20:45:39", titulo: "Arreglo de Megas en Copas",
    cambios: [
      ["copas", "Arreglado. Con una Mega en tu equipo, el botón Jugar el partido no hacía nada en el último partido de la copa (al perder o en la final)."],
      ["copas", "La sinergia Eevee ahora dice qué eeveelución la activa cuando hay una sola (por ejemplo Vaporeon +2), y ya no se corta en la previa."],
    ],
  },
  {
    version: "1.5.7", fecha: "2026-12-12", hora: "14:45:47", titulo: "Objetos en la banca y estadísticas de copa",
    cambios: [
      ["copas", "Las estadísticas al final de una copa ahora son de todos los equipos que jugaron, no solo del tuyo. Cada jugador muestra su club. Se quitó la tarjeta de mejores arqueros para que las cuatro queden en una fila."],
      ["copas", "Los objetos ahora también se le pueden dar a alguien de la banca. Sirve sobre todo para el Mineral Evolutivo. El objeto cuenta cuando el suplente entra al partido, y en la banca se ve el ícono del objeto que lleva."],
    ],
  },
  {
    version: "1.5.6", fecha: "2026-12-10", hora: "20:46:42", titulo: "Ventanas de cambio y Pecharunt",
    cambios: [
      ["general", "Ventanas de cambio como en el fútbol real. Cada equipo para el juego hasta 3 veces (el entretiempo no cuenta) y en una misma parada pueden entrar dos o tres. Si un equipo cambia, el otro suele aprovechar ese mismo minuto. Un solo cartel muestra todos los cambios de esa parada."],
      ["general", "En la animación del partido nadie chuta de lejos. El que remata lleva la pelota hasta el último cuarto de la cancha rival y recién ahí patea."],
      ["pokemon", "Pecharunt es el revulsivo del juego. Era el suplente que entraba y hacía goles en las primeras partidas de Poké FC. Ahora desde la banca entra con +8 a todo, va por el gol y el DT lo mete apenas puede."],
      ["copas", "Antes del partido los clubes de la CPU muestran su ciudad junto a la región."],
      ["copas", "Al terminar una copa ya no vuelves al inicio. Con \"Jugar otra copa\" sigues en Copas y con \"Volver al menú\" sales."],
      ["general", "El capitán ya muestra su +3 en la cancha, en su ficha y en la media del equipo."],
      ["copas", "Las fichas de los canteranos muestran su bono de cantera (+4 en todo al evolucionar). En \"Ver evoluciones\" los números ya lo incluyen."],
      ["pokemon", "El rol natural de cada Pokémon ahora son sus dos mejores puestos. Ya no pasa que Exeggutor diga volante y rinda más de central. Si dos puestos empatan, gana el que aprovecha su habilidad (Feraligatr ahora es delantero primero). Feraligatr queda solo de delantero y Rhyperior siempre en defensa. Cambió en 560 Pokémon, y también cambia qué Pokémon te ofrecen para cada puesto en el draft."],
    ],
  },
  {
    version: "1.5.5", fecha: "2026-12-10", hora: "14:45:35", titulo: "Sitio más rápido",
    cambios: [
      ["general", "El sitio abre más rápido. Cada modo se carga recién cuando entras a él."],
    ],
  },
  {
    version: "1.5.4", fecha: "2026-12-10", hora: "08:44:34", titulo: "Copas, Pokémon y más",
    cambios: [
      ["copas", "Liga Bebé con divisiones. Partes en Tercera y los 2 primeros suben, los 2 últimos bajan. En Primera los rivales eligen mejor y vienen más entrenados. Tu división queda guardada de una temporada a otra."],
      ["copas", "La Liga Bebé ahora da Medallas de Copa para el Centro de entrenamiento. Más si ganas partidos, sales campeón o subes, y valen más en las divisiones altas."],
      ["copas", "En la Liga Bebé los bebés ya no evolucionan solo por sumar partidos. Ahora tienen que ganárselo con nota 7 o siendo la figura del partido."],
      ["copas", "Llegan las Megas a las Copas. Desde la segunda sede, cada copa que ganas por primera vez te regala 2 Megapiedras, y también se compran con medallas. Antes de cada copa eliges tu Mega. Te sale primero en el draft (o entre los arqueros si es arquero) y megaevoluciona en el partido. Hay 35 y una por equipo."],
      ["copas", "La Copa roguelike ahora se llama Copas. Hay 10 copas con sede, 5 en Sudamérica y 5 en Europa. Cada una tiene su propio trofeo y se abre al ser campeón de la anterior. Las más lejanas traen rivales más fuertes."],
      ["copas", "Cada copa te da Medallas de Copa. Gástalas en el Centro de entrenamiento en mejoras que duran para siempre. Más cambios en el draft, pretemporada, mochila con objeto, más recompensas y partir cada copa con el Mineral Evolutivo."],
      ["copas", "Liga Bebé. Cuando juegas de visita ya puedes hacer cambios, elegir capitán y cambiar el nombre del equipo."],
      ["general", "El arquero ahora puede ser capitán en todos los modos."],
      ["general", "Todas las pantallas de espera y carga se ven iguales. Una ball que bota y gira, centrada y legible en modo claro y oscuro. Salas de duelo, rival al azar, Ranked, Torneo LIVE, rankings y estadísticas."],
      ["pokemon", "Hatenna, Hattrem y Hatterene quedan como Enganche y suben en pase, regate y tiro. Hatterene ya rinde como un 87 en su puesto."],
      ["pokemon", "Torterra es más defensa central y menos delantero. Sube en defensa y baja en tiro."],
      ["pokemon", "Yveltal juega de volante hacia arriba. Rinde bastante menos atrás y un poco más en ataque."],
      ["pokemon", "Igglybuff, Jigglypuff, Wigglytuff, Happiny, Chansey y Blissey ahora son defensas centrales decentes (y siguen sirviendo de arquero)."],
      ["general", "En el draft ya no te ofrecen la preevolución ni la evolución de un Pokémon que ya tienes. Si tienes a Machamp, no sale Machoke."],
      ["pokemon", "Drampa estaba muy bajo para lo que es. Sube en pase, regate, defensa y ritmo y ya rinde como un 83 de volante."],
      ["copas", "Nuevo objeto en la Copa, el Mineral Evolutivo. Sube +8, +6 y +4 los tres atributos que más le sirven en su puesto (un arquero mejora el arco, un delantero el tiro), pero solo a Pokémon que todavía pueden evolucionar. Ideal para Chansey."],
      ["dia", "El texto para compartir tu Copa del día ya no muestra la fecha de mañana."],
      ["general", "El pie de página deja claro que Poké FC es un juego no oficial que no pide contraseñas ni pagos."],
    ],
  },
  {
    version: "1.5.3", fecha: "2026-12-07", hora: "20:43:42", titulo: "Arreglos y mejoras",
    cambios: [
      ["general", "Los Árbitros del Discord ahora llevan nombre prismático, igual que el creador. Se activa y se quita solo según los roles del servidor."],
    ],
  },
  {
    version: "1.5.2.5", fecha: "2026-12-07", hora: "18:05:14", titulo: "Copa del día",
    cambios: [
      ["dia", "El ranking de la Copa del día muestra hasta dónde llegó cada uno (Campeón, Finalista, Semifinalista...) en vez del número de ronda."],
      ["dia", "En los rankings y el Torneo LIVE todos salen con su entrenador, nunca con la foto de Google o Discord."],
      ["dia", "Los botones Copiar resultado y Retar ya no tapan la tabla del ranking."],
    ],
  },
  {
    version: "1.5.2.4", fecha: "2026-12-07", hora: "17:31:46", titulo: "Copa del día",
    cambios: [
      ["dia", "La Copa del día guarda tu resultado y lo sube al ranking apenas termina la llave, aunque salgas o recargues durante la final."],
      ["dia", "Si tienes una Copa del día a medias, su botón la continúa en vez de ofrecer borrarla."],
    ],
  },
  {
    version: "1.5.2.3", fecha: "2026-12-07", hora: "15:17:57", titulo: "Arreglos y mejoras",
    cambios: [
      ["general", "Los devs pueden elegir su nombre con degradados prismáticos en Mi cuenta."],
    ],
  },
  {
    version: "1.5.2.2", fecha: "2026-12-07", hora: "14:44:07", titulo: "Arreglos y mejoras",
    cambios: [
      ["general", "Al iniciar sesión por primera vez eliges tu nick, en vez de quedar con el nombre de Google, Discord o X."],
      ["general", "Los demás ven siempre a tu entrenador. Ya no se muestra la foto de tu cuenta."],
      ["general", "Recompensa del Discord. Si estás en el servidor puedes pintar tu nombre de un color en Mi cuenta. Se ve en el Torneo LIVE y en los rankings."],
    ],
  },
  {
    version: "1.5.2.1", fecha: "2026-12-06", hora: "21:19:38", titulo: "Pokémon",
    cambios: [
      ["general", "Penales con la cara de Mundo Misterioso de cada pateador, más grande, con borde verde si la mete y rojo si la falla."],
      ["pokemon", "Gastrodon sube harto y queda como defensa central sólido. Shellos ahora también es defensa."],
      ["pokemon", "Crobat y Togekiss suben un poco."],
      ["pokemon", "Slowking sube y queda como volante mixto que reparte el juego."],
      ["pokemon", "Kricketune sube harto y ahora es extremo o volante por banda, rápido y con buen regate y pase."],
      ["general", "Vuelven los Pokémon a los botones de cada modo en el inicio."],
    ],
  },
  {
    version: "1.5.2", fecha: "2026-12-06", hora: "20:45:06", titulo: "Torneo LIVE, Pokémon y más",
    cambios: [
      ["general", "El Torneo LIVE pasa a ser el modo destacado del inicio, junto a la Copa del día. El Amistoso queda en la fila de abajo."],
      ["live", "Una sola sala a la vez. Al entrar a otra sala o ir a otra página, la anterior se apaga entera y ya no pelean por la pantalla."],
      ["live", "Botón Abandonar torneo (también en el draft). Tu equipo sigue en automático y la sala no te vuelve a meter sola."],
      ["live", "Ya no se queda pegado en Esperando que terminen los partidos. Puedes ver los resultados altiro y al minuto y medio salen solos."],
      ["live", "El reloj ya no se queda en 0 eligiendo por ti. Hay plazos separados para mirar los resultados y para elegir la recompensa."],
      ["live", "En el modo con vidas ya no te toca el mismo rival dos rondas seguidas, ni la CPU dos veces seguidas."],
      ["live", "Los que miran un partido salen en la grada como hinchas neutrales, con su entrenador."],
      ["pokemon", "Si el ataque de un Pokémon no le hace nada al rival (como Rayo contra un tipo Tierra), ya no lo usa. Le da un pase a un compañero que sí pueda y ese es el que remata. Pasa igual en el mano a mano si el que marca es inmune."],
      ["pokemon", "Rotom y sus formas suben harto y cada una tiene su puesto. Rotom es un extremo flecha, Frío y Lavado son defensas, Corte y Calor son volantes de contención y Ventilador puede ir al arco."],
      ["pokemon", "Tynamo, Eelektrik y Eelektross ahora son extremos o laterales, y Eelektross quedó de los mejores extremos del juego."],
      ["pokemon", "Suben Primarina (y su línea), Kilowattrel y Scrafty."],
    ],
  },
  {
    version: "1.5.1.3", fecha: "2026-12-06", hora: "19:32:41", titulo: "Pokémon, Copa del día y más",
    cambios: [
      ["general", "La primera vez que entras te guiamos en un amistoso, con flechas en la formación, el draft y la previa. Al terminar te lleva a la Copa del día."],
      ["general", "El inicio muestra cuántos jugadores hay conectados ahora."],
      ["general", "Cada modo del inicio tiene su propio ícono y un texto más corto, para reconocerlo de un vistazo."],
      ["general", "Nuevo botón Jugar con amigos en el inicio. Crea una sala de Torneo LIVE y deja el link copiado para mandarlo al grupo."],
      ["live", "Torneo LIVE. Si en la sala quedan solo dos, el anfitrión puede pasarlos a un duelo con un toque."],
      ["live", "Torneo LIVE. Al terminar, el anfitrión puede armar otro torneo con los mismos y los demás entran con un toque."],
      ["amistoso", "Retos. Al terminar un amistoso o la Copa del día puedes mandar un link con tu equipo. Tu amigo arma su once y juega contra él al tiro, sin estar los dos conectados."],
      ["amistoso", "Duelos. Al terminar ves si tu rival quiere la revancha o si se fue de la sala."],
      ["dia", "Racha de la Copa del día. Cuenta los días seguidos que la juegas, se ve en el inicio y avisa si hoy la puedes perder. Hay insignias a los 7 y a los 30 días."],
      ["dia", "Copiar resultado de la Copa del día, con un cuadrito por partido, tu puntaje y tu racha, listo para pegar en WhatsApp o Discord."],
      ["general", "En Discord el bot anuncia al campeón con un botón para jugar la copa nueva y a las 20:00 recuerda quién va primero."],
      ["ranked", "Ranked. Ahora tiene su propia cara, oscura y dorada."],
      ["ranked", "Ranked. En las ocasiones claras el partido se detiene. El que ataca elige tiro potente (su ataque emblema) o colocado (un segundo ataque de su otro tipo) y el arquero rival elige achicar o esperar. Hay 8 segundos y si no eliges se elige solo."],
      ["ranked", "Ranked. El Elo se cuenta al final del partido. Si sales a mitad, el partido sigue con elecciones automáticas y el resultado se cuenta igual."],
      ["general", "Retratos de Mundo Misterioso. Las caras de los Pokémon salen en el relato (felices al marcar, tristes si la tiran afuera, llorando si fallan el penal), en la figura y en las notas del partido según cómo jugaron. Se apagan en Ajustes. Créditos a PMD Sprite Collab y sus artistas en /credits."],
      ["pokemon", "El Pokémon del día muestra sus caras de Mundo Misterioso con el nombre de quien las dibujó."],
      ["dia", "La Copa del día destaca en el inicio con un brillo dorado hasta que la juegas."],
      ["pokemon", "Stunfisk mejora como defensa (DEF 70→86, FIS 72→84) y estrena habilidad, Elec. Estática (DEF +4, FIS +3)."],
      ["pokemon", "Ludicolo pasa a ser enganche y volante, con más pase, regate y tiro. Estrena habilidad, Ritmo Propio (PAS +4, REG +3)."],
      ["pokemon", "Nueva página de estadísticas de balance en pokefc.com/stats. Los Pokémon más y menos elegidos en el draft, los que más goles hacen y los arqueros que más y menos atajan, por día, semana o mes."],
    ],
  },
  {
    version: "1.5.1.2", fecha: "2026-12-06", hora: "15:22:06", titulo: "Arreglos y mejoras",
    cambios: [
      ["general", "Los jugadores se mueven de forma continua y suave en la cancha, cada línea a su ritmo, sin saltos. Ya no se tapan unos con otros y el 9 espera el contragolpe cerca de la mitad."],
    ],
  },
  {
    version: "1.5.1.1", fecha: "2026-12-06", hora: "15:07:24", titulo: "Torneo LIVE",
    cambios: [
      ["live", "Torneo LIVE en llave. Cuartos y semis ahora son a ida y vuelta (global y, si queda igual, penales en la vuelta). La final sigue a un partido."],
      ["live", "Torneo LIVE en llave. Sorteo animado de los cruces y una llave de verdad, como la de un Mundial, que se va pintando con el color de cada equipo camino a la copa."],
    ],
  },
  {
    version: "1.5.1", fecha: "2026-12-06", hora: "14:44:24", titulo: "Torneo LIVE, Pokémon y más",
    cambios: [
      ["general", "En Mi cuenta puedes elegir la foto de Google, Discord o X que ven los demás, una por cada cuenta enlazada. Por defecto sigue tu entrenador."],
      ["general", "El nombre del creador del juego ahora sale de otro color en los rankings y en el Torneo LIVE."],
      ["live", "El creador del juego ahora puede agregar bots a las salas del Torneo LIVE. Juegan solos y se ven con la etiqueta Bot."],
      ["general", "Partidos más vivos en la cancha. La defensa, el medio y el ataque se mueven cada uno a su ritmo y los dos equipos se juntan alrededor de la pelota, como en un manager. El más cercano sale a presionar."],
      ["general", "Los cambios salen en un cartel del cuarto árbitro con quién entra y quién sale, y en el relato con las fichas de cada uno."],
      ["live", "Los resultados de la ronda se ven recién cuando terminan todos los partidos. Así nadie se entera antes del marcador de otro."],
      ["pokemon", "Runerigus ahora es solo arquero y de los mejores del juego (POR 69→90). Estrena habilidad, Alma Errante (POR +4, DEF +3)."],
    ],
  },
  {
    version: "1.5.0.1", fecha: "2026-12-06", hora: "14:25:44", titulo: "Pokémon",
    cambios: [
      ["pokemon", "El Pokémon del día ahora cambia junto con la Copa del día, a las 12:00 de Chile. Hoy le toca a Chatot."],
    ],
  },
  {
    version: "1.5", fecha: "2026-12-06", hora: "14:14:13", titulo: "Copa del día",
    cambios: [
      ["dia", "La Copa del día ahora cambia a las 12:00 del mediodía, hora de Chile. Salió una copa nueva al tiro. La cuenta regresiva y el ranking siguen ese horario."],
    ],
  },
  {
    version: "1.4", fecha: "2026-12-06", hora: "14:00:15", titulo: "Torneo LIVE, Copas y más",
    cambios: [
      ["general", "El objeto de cada Pokémon sale chico abajo a la derecha, sin mover la formación."],
      ["general", "Ahora los demás ven a tu entrenador en vez de la foto de tu cuenta. Si prefieres la foto de Discord o Google, la eliges en Mi cuenta."],
      ["live", "Torneo LIVE. En la espera del draft se ve el tiempo de todos los entrenadores, no solo el de algunos."],
      ["copas", "Fichajes. Los suplentes muestran su media general y su mejor puesto, y el fichaje se compara con ellos de la misma forma."],
      ["live", "Si quedan impares, el que no tiene rival juega contra el último equipo de un eliminado en vez de un club de la CPU. Su dueño lo puede mirar de espectador."],
    ],
  },
  {
    version: "1.3", fecha: "2026-12-06", hora: "13:46:20", titulo: "Torneo LIVE, Pokémon y más",
    cambios: [
      "Partido. Los paneles de cada equipo muestran la media de cada Pokémon (en su puesto, o en su puesto natural si está en la banca).",
      "Modo oscuro. Cuando sube o baja la nota de un jugador en el panel, el nombre ya no se pierde sobre el verde claro.",
      "Si aprietas el logo de Poké FC con la rueda del mouse, el inicio se abre en otra pestaña. Lo mismo con los modos del inicio y los links de créditos, condiciones y privacidad.",
      "Elige el color de tu equipo al armarlo. Se ve en la cancha y en los partidos, y si los dos equipos tienen el mismo, la visita usa otro.",
      "Torneo LIVE. Al terminar el draft se presentan todos los equipos, con los Pokémon entrando a la cancha uno por uno.",
      "Torneo LIVE. La tabla trae partidos jugados, ganados, empatados y perdidos, penales ganados y perdidos, goles a favor, en contra y diferencia.",
      "Torneo LIVE. Antes de cada ronda ves qué cambió en cada equipo (evoluciones, fichajes, cambios desde la banca, objetos y entrenamientos).",
      "Torneo LIVE. Si quedas eliminado sigues como espectador y puedes mirar en vivo el partido que quieras, o salir del torneo cuando quieras.",
      ["pokemon", "Polteageist mejora (más tiro, pase y regate) y estrena habilidad, Armadura Frágil (RIT +4, REG +3)."],
      ["pokemon", "Meowscarada ahora sale como extremo y delantero en vez de lateral, con un poco más de tiro."],
      "Cambios desde la banca. En la previa de la Copa y la Liga Bebé, y entre rondas de los torneos, puedes subir a alguien de la banca al equipo titular. Al elegir a un suplente ves cuánto rendiría en cada puesto.",
      "Puedes elegir si en el partido el DT hace entrar primero a los canteranos, a los experimentados o al que mejor rinde.",
      "Los canteranos de la banca también evolucionan. Suman medio partido aunque no entren.",
      "El draft ya no ofrece canteranos en un puesto donde su evolución rinde peor (por ejemplo Nosepass al arco).",
      "El capitán se elige tocándolo en la formación, en una ventana, en vez de la lista de antes.",
      "Objetos nuevos. Se arrastran (o se tocan) sobre la formación y la ficha muestra cómo le cambian las stats y el rendimiento en su puesto.",
      "Animación del partido. Los equipos se mueven en bloque, hay pases antes de cada jugada, el arquero saca después de atajar y la pelota ya no queda pegada a un jugador. Los cambios se ven con el que sale y el que entra.",
      ["coleccion", "En tu colección puedes ponerle un mote a cualquier Pokémon con el que ya jugaste (toca uno en la Pokédex o en tus shinies). El mote sale en tus partidos, en el relato y en las notas. Solo lo ves tú y no se aceptan malas palabras."],
      ["general", "Las novedades ahora van por versión y separadas por modo, con botones para ver solo lo que te interesa."],
    ],
  },
  {
    version: "1.2", fecha: "2026-12-06", titulo: "Ranked, rival al azar y duelos sincronizados",
    cambios: [
      ["live", "Mientras esperas ves un panel por entrenador con cuántas elecciones lleva y el tiempo que le queda. Ya no se puede seguir sin esperar a los demás."],
      ["live", "Hay un minuto para elegir la recompensa y 30 segundos para decir listo. Si se acaba el tiempo, se elige solo."],
      ["copas", "Las fichas de los canteranos tienen \"Ver evoluciones\", con cada evolución, su posición natural y dónde rinde más."],
      ["live", "Si te pasaron a automático y vuelves a entrar, retomas el control desde la próxima ronda."],
      ["live", "La clave de las salas privadas sale con puntos y un ojo para verla. Arreglada la tarjeta de sala privada en la lista, que se veía apretada."],
      ["dia", "Modo oscuro. Tu fila en el ranking de la Copa del día ya se lee bien, la formación elegida se marca en amarillo y los botones simples se ven."],
      ["copas", "Arreglado un error que cortaba la liga después del primer partido."],
      ["general", "Páginas de condiciones del servicio y política de privacidad (abajo, junto a los créditos)."],
      ["live", "Si el anfitrión sale de la sala, otro jugador pasa a ser anfitrión, y si se le cae el internet otro toma su lugar en un par de minutos. Si sale y no queda nadie, la sala se cierra."],
      ["live", "La sala de espera va en dos columnas, con los jugadores a la izquierda y el código a la derecha. Con 8 jugadores cabe entera en la pantalla del PC."],
      ["live", "Si alguien se va a mitad del torneo, sigue jugando en automático. Su draft se completa solo y sus evoluciones y recompensas se eligen al azar."],
      ["ranked", "Ranked abierto. Partidas 1 vs 1 contra alguien de tu nivel, con Elo y cuatro divisiones (Poké Ball, Super Ball, Ultra Ball y Master Ball). Se juega con cuenta."],
      ["general", "Discord renovado en tres idiomas (español, inglés y portugués) con foros de sugerencias y bugs. El botón de Discord te une directo con tu idioma, tu rol de jugador y tu rango."],
      ["general", "En el celular la página ya no se achica con zoom out. La barra de arriba ahora cabe completa en pantallas angostas."],
      ["coleccion", "13 insignias nuevas y más difíciles (Duelista, Rey del LIVE, Sol del día, Centenario, Pokédex completa y más). Toca una insignia para ver su detalle."],
      ["live", "Torneo LIVE en un dispositivo más rápido. Draft de una vez y opción de ver solo los resultados de la ronda."],
      ["live", "Pantalla final del Torneo LIVE rediseñada, con el once campeón, la tabla y las estadísticas."],
      ["live", "Torneo LIVE sincronizado. Los partidos de cada ronda parten a la vez y la velocidad se vota entre todos."],
      ["pokemon", "Ampharos mejora y estrena habilidad, Faro (PAS +5, TIR +3)."],
      ["general", "Recargar o cambiar de idioma ya no da otro draft en duelos ni en el Torneo LIVE."],
      ["pokemon", "Marowak mejora y estrena habilidad, Hueso Grueso (TIR +5, FIS +4)."],
      ["live", "Torneo LIVE con lista de salas abiertas, salas privadas con clave y la foto de tu cuenta (Discord o Google) en la sala."],
      ["live", "Torneo LIVE online. Crea una sala, comparte el código y juega con 3 a 8 personas, cada una desde su dispositivo. Todos hacen el draft a la vez y ven los mismos resultados."],
      ["general", "Estilos de sprite con aviso cuando no tienen a todos los Pokémon."],
      ["general", "Imagen para compartir renovada. Cancha completa, lo que rinde cada jugador, la media del equipo y el trofeo si saliste campeón."],
      ["general", "Cuatro trofeos nuevos (Esfera, Iniciales, Arcoíris y Ocho Medallas). Cada copa sortea el suyo."],
      ["general", "Nota promedio de cada equipo junto a su nombre durante el partido."],
      ["pokemon", "Corviknight sube un poco (más ritmo, pase, defensa y físico)."],
      ["general", "Modo oscuro revisado en etiquetas, relato, tablas y fichas flotantes."],
      ["copas", "La Liga Bebé ahora es de 6 equipos. Nadie descansa y juegas todas las fechas."],
      ["live", "Copa en vivo de 3 a 8 jugadores, con la cancha de cada equipo a la derecha."],
      ["coleccion", "Las insignias ahora son objetos de los juegos, como el Amuleto Iris del variocolor."],
      ["general", "El relato va en cascada, con lo último siempre arriba."],
      ["general", "Los jugadores se mueven en la cancha. Corren, saltan al rematar, el arquero se estira y el equipo celebra los goles."],
      ["general", "Un defensa ya no remata desde su campo. Primero llega al borde del área."],
      ["pokemon", "Pokémon del día con su ficha de futbolista, y una sección con juegos que nos gustan (Pokédle y PokéDoku)."],
      ["general", "Inicio reorganizado. Amistoso reúne CPU, rival al azar y duelo con amigo, y abajo van Copas, Copa en vivo y Ranked (pronto). Barra superior nueva y un banner con el Pokémon del día y un dato de su Pokédex."],
      ["dia", "Ranking de la Copa del día con avatares grandes y la alineación de cada uno (toca su fila). Los goles a favor ahora suman puntaje."],
      ["general", "Cancha del partido con todas sus líneas, arcos con malla y pasto con cortes distintos (rayas o cuadros)."],
      ["coleccion", "Pokédex por generación en Mi colección, con los que tienes en color, los que faltan en gris y tus variocolor brillando."],
      ["general", "Modo oscuro que sigue al sistema, con un botón sol/luna junto a tu avatar."],
      ["general", "Al elegir avatar se ve quién dibujó cada sprite."],
      ["amistoso", "Rival al azar. Entra a la cola y juega contra cualquier persona conectada, con 25 segundos por elección en el draft."],
      ["amistoso", "Duelos con botón \"Estoy listo\" y velocidad por votación."],
      ["amistoso", "Rotom puede elegir su forma en el draft (Calor, Lavado, Frío, Ventilador o Corte)."],
      ["general", "El draft se guarda paso a paso. Si recargas, sigues con la misma oferta."],
      ["copas", "Estadísticas de torneo con MVP, goleadores, asistencias, mejores notas y mejores arqueros."],
      ["amistoso", "En los fichajes ves cuánto rendiría el nuevo en cada puesto."],
      ["live", "La Copa en vivo puede jugarse como llave (4 u 8 jugadores) y muestra las vidas en el marcador."],
      ["copas", "Eliges la evolución en todas las bifurcaciones, y cada eeveelución sale una sola vez por equipo."],
      ["dia", "La Copa del día se juega una vez por día."],
      ["general", "Menos lesiones tempranas, y quien entra desde la banca ya no sale cambiado."],
      ["pokemon", "Altaria, Mismagius, Vespiquen y Rotom mejoraron. Chi-Yu sube bastante, y todos los legendarios tienen ahora su habilidad característica."],
    ],
  },
  {
    version: "1.1", fecha: "2026-12-05", titulo: "Portugués, rutas y estadio nuevo",
    cambios: [
      ["general", "Traducción completa al portugués de Brasil."],
      ["general", "Cada menú tiene su dirección (/daycup, /cup, /baby…) y la flecha atrás funciona."],
      ["general", "Estadio nuevo en el inicio, con Cinderace de emblema, torres de luz, valla LED y la cancha pintada."],
      ["amistoso", "Duelos con invitados sin cuenta."],
      ["copas", "Evento raro en la Liga Bebé: la lluvia de Eevees."],
      ["general", "Tarjetas para compartir los links en Discord, WhatsApp o X."],
    ],
  },
  {
    version: "1.0", fecha: "2026-12-04", titulo: "Guardado, idiomas y duelo online",
    cambios: [
      ["copas", "Las copas y la Liga Bebé se guardan y se retoman, incluso desde otro dispositivo."],
      ["general", "Inglés de Estados Unidos y español de Latinoamérica."],
      ["amistoso", "Primer duelo online entre amigos."],
      ["general", "Alineaciones en vivo a los costados del partido."],
    ],
  },
];
