// Frases del relato. Cada lista se elige al azar para que los partidos no suenen iguales.
const R_ES = {
  INICIO: ["¡Rueda la pelota! Arranca el partido entre {eq} y {rival}.", "¡Pitazo inicial! {eq} y {rival} ya están en cancha."],
  POSESION: ["{eq} mueve la pelota con paciencia en el medio.", "Toque y toque de {eq}, buscando el espacio.",
    "Partido trabado en la mitad de la cancha.", "{c} se la pide, la protege y abre el juego."],
  CENTRO: ["{c} llega al fondo y tira el centro...", "Centro de {c} con el pie natural, buscando la cabeza de {a}..."],
  CIERRA: ["{c} se cierra hacia el medio con la pierna cambiada..."],
  FILTRADO: ["¡Pase filtrado de {c} para {a}!", "{c} levanta la cabeza y mete un pase entre líneas para {a}..."],
  JUGADA: ["{a} recibe y encara a {d}...", "{a} pide la pelota, la acomoda y va de frente contra {d}..."],
  DUELO_GANA: ["¡Se lo pasó! {a} deja a {d} en el camino.", "¡Qué jugada de {a}! {d} queda mirando.", "{a} gana el mano a mano con {d}."],
  DUELO_AEREO_GANA: ["¡{a} se eleva más que {d}!", "{a} le gana arriba a {d}..."],
  DUELO_PIERDE: ["Pero {d} lo lee perfecto y se la quita limpiamente.", "¡Cierra bien {d}! Recupera para su equipo.", "{d} pone el cuerpo y despeja. Bien ahí."],
  EVASION: ["¡EVASIÓN! {d} se tira al piso y {a} simplemente ya no estaba ahí.", "¡Lo esquivó como si fuera Doble Equipo! {a} se escapa de {d}."],
  EFICAZ: ["Y se nota la tabla de tipos, a {d} no le gusta nada marcar a un tipo {t}.", "Es súper eficaz. {d} sufre con el tipo {t} de {a}."],
  POCO_EFICAZ: ["Y eso que el tipo {t} le hace poco a {d}."],
  INMUNE: ["{d} es inmune al tipo de {a} y le quita la pelota sin despeinarse."],
  PASE_DUELO_INMUNE: ["{a} ve que {d} es inmune a su tipo y no se complica. ¡Descarga con {b}!", "Contra {d} su tipo no sirve, así que {a} abre para {b}.", "{a} amaga, pero {d} es inmune a su tipo. Mejor tocarla para {b}."],
  PASE_INMUNE: ["{a} iba a usar {m}, pero {g} es inmune. ¡Levanta la cabeza y se la toca a {b}!", "{a} sabe que {m} no le hace nada a {g}. ¡Pase atrás para {b}!", "Nada de {m} contra {g}. {a} la cede a {b}, que llega sin marca."],
  SIN_PASE_INMUNE: ["{a} sabe que {m} no le hace nada a {g} y le pega a la antigua, con el empeine."],
  REMATE: ["¡Remata {a}!", "{a} saca el remate...", "¡{a} le pega!"],
  EMBLEMA: ["¡{a} usa {m}!", "¡Atención que {a} prepara {m}!"],
  // Ranked, ocasiones con elección
  OCASION: ["¡Ocasión clara para {a}! Solo tiene a {g} por delante.", "¡Atención! {a} queda mano a mano con {g}."],
  COLOCADO: ["{a} la acomoda y prueba con {m}.", "{a} busca el rincón con {m}."],
  ACHICA: ["{g} sale a achicar.", "{g} se lanza a tapar el ángulo."],
  ESPERA: ["{g} se queda en la línea.", "{g} aguanta parado bajo el arco."],
  GOL: ["¡GOOOOOL! ¡GOL DE {a}! ¡Imposible para {g}!", "¡GOLAZO! ¡{a} la manda a guardar!", "¡GOOOL! ¡Adentro! ¡{a} grita el gol en la cara de {g}!"],
  GOL_CRITICO: ["¡GOLPE CRÍTICO! ¡GOOOOLAZO DE {a}! ¡La reventó con {m}!", "¡CRÍTICO! ¡Qué disparo de {a}! ¡Ni el mejor arquero del mundo saca esa!"],
  GOL_SHINY: ["¡Y es el shiny, señoras y señores! ¡{a} brilla como nunca!", "¡El {a} de otro color! ¡Esto es de álbum!"],
  ATAJADA: ["¡Pero ataja {g}! Bien parado.", "¡Tapadón de {g}!", "Se la queda {g}, sin dar rebote.", "¡Afuera! Se fue por el costado.", "¡Por arriba del travesaño!"],
  ATAJADA_IMPOSIBLE: ["¡NOOO! ¡ATAJADA IMPOSIBLE DE {g}! ¡Cómo la sacó!", "¡EVASIÓN DE {g}! ¡Se estiró como Elástico!"],
  CRITICO_DUELO: ["¡Golpe crítico en el choque! {d} queda tocado en el suelo."],
  LESION: ["{d} no puede seguir. Hacen señas al banco."],
  CAMBIO: ["Cambio en {eq}. Sale {sale} y entra {entra}.", "Mueve el banco {eq}. Se va {sale}, entra {entra}."],
  CAMBIO_VARIOS: ["Doble cambio en {eq}. Sale {sale} y entra {entra}.", "Triple cambio en {eq}. Sale {sale} y entra {entra}."],
  CAMBIO_OTRO: ["También sale {sale} por {entra}.", "Y {entra} reemplaza a {sale}."],
  MOTIVO: { lesion: ["{sale} se va lesionado."], cansancio: ["{sale} ya no da más, terminó con el estanque vacío."],
    rendimiento: ["{sale} no estaba en su noche."], revulsivo: ["{sale} deja su lugar. El DT tiene un as bajo la manga."] },
  REVULSIVO: ["¡Se levanta la banca! Entra {a} y todos saben lo que viene.", "Entra {a}, el revulsivo de siempre. Ojo con este."],
  GOL_REVULSIVO: ["¡Lo hizo otra vez! ¡{a} sale de la banca y la mete, como siempre!", "¡{a}! ¡Entra y marca, la historia de siempre!"],
  ENTRA_HEROE: ["¡Y el que entró desde la banca! ¡{a} cambió el partido!"],
  ENTRETIEMPO: ["Se termina el primer tiempo."],
  FINAL: ["¡Final del partido!"],
  OBJ_CASCO: ["{a} choca contra el Casco Dentado de {d} y lo siente."],
  OBJ_POLVO: ["¡{a} no encuentra a {d}! El Polvo Brillo lo confunde y {d} se queda con la pelota."],
  OBJ_GARRA: ["¡Garra Rápida! {a} sale antes de que {d} alcance a reaccionar."],
  OBJ_FOCUS: ["¡{d} aguanta el golpe crítico gracias a su Banda Focus!"],
  OBJ_LUPA: ["¡La Lupa de {a} encontró el punto débil!"],
  OBJ_BAYA: ["{a} se come su Baya Zidra y recupera el aire."],
  PENALES_INICIO: ["¡Se va a penales! Nervios en todo el estadio."],
  PENAL_GOL: ["{a} ... ¡GOL! Engañó a {g}.", "{a} ... ¡adentro, al ángulo!", "{a} ... ¡gol! Fuerte y al medio."],
  PENAL_FALLA: ["{a} ... ¡LO ATAJA {g}!", "{a} ... ¡afuera! Se le fue.", "{a} ... ¡al palo!"],
  PENALES_FIN: ["¡{eq} gana en los penales! ({pa} - {pb})"],
  FORMA_ON: {
    al_atacar: ["¡{a} cambia a {f} y sale jugando!", "¡Cambio Táctico! {a} deja el escudo y se lanza al ataque."],
    bajo_50: ["¡{a} está al límite y despierta su {f}!", "¡Atención! ¡{a} cambia a {f}! Esto es otro partido."],
    al_rematar: ["¡{a} gira en el aire y pasa a {f}!"],
    primer_golpe: ["¡Se le rompió el hielo a {a}! Ahora juega en {f}, más liviano y rápido."],
  },
  FORMA_OFF: {
    al_rematar: ["{a} vuelve a su forma normal, a esperar la próxima."],
    banco_sano: ["¡El banco se dispersa! {a} queda solito, ya sin fuerzas."],
  },
  MEGA_ON: ["¡{a} brilla entero y megaevoluciona en {f}!", "¡La Megapiedra reacciona! ¡{a} ahora es {f}!"],
  MEGA_OFF: ["{f} pierde el brillo. {a} vuelve a su forma normal."],
  FORMA_ENTRA: {
    banco_sano: ["¡{a} llama a sus compañeros y se arma en {f}!"],
    desde_banca: ["¡Y entra {a} en {f}! ¡Viene desde la banca convertido en héroe!"],
  },
};

// Relato activo. Lo cambia el idioma elegido (js/lang/*.js trae su propio R).
export let R = R_ES;
export function usarRelato(otro) { R = otro || R_ES; }

export function formato(plantilla, kw) {
  return plantilla.replace(/\{(\w+)\}/g, (_, k) => (kw[k] !== undefined ? kw[k] : `{${k}}`));
}
