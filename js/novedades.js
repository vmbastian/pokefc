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
