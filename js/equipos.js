// Un equipo por cada ciudad y pueblo de los juegos. Nombres al estilo de clubes de fútbol,
// con un guiño a lo que caracteriza a cada lugar.
const E = (n, c, r) => ({ n, c, r });

export const EQUIPOS = [
  // Kanto
  E("Paleta United", "Pueblo Paleta", "Kanto"),
  E("Deportivo Verde", "Ciudad Verde", "Kanto"),
  E("Unión Plateada", "Ciudad Plateada", "Kanto"),
  E("Sporting Celeste", "Ciudad Celeste", "Kanto"),
  E("Racing Carmín", "Ciudad Carmín", "Kanto"),
  E("Lavanda Fantasmas", "Pueblo Lavanda", "Kanto"),
  E("Inter Azulona", "Ciudad Azulona", "Kanto"),
  E("Olímpico Fucsia", "Ciudad Fucsia", "Kanto"),
  E("Real Azafrán", "Ciudad Azafrán", "Kanto"),
  E("Volcán Canela", "Isla Canela", "Kanto"),
  // Johto
  E("Primavera FC", "Pueblo Primavera", "Johto"),
  E("Cerezo Athletic", "Ciudad Cerezo", "Johto"),
  E("Malva Juniors", "Ciudad Malva", "Johto"),
  E("Azalea Rovers", "Pueblo Azalea", "Johto"),
  E("Trigal City", "Ciudad Trigal", "Johto"),
  E("Deportivo Iris", "Ciudad Iris", "Johto"),
  E("Marítimo Olivo", "Ciudad Olivo", "Johto"),
  E("Orquídea Sport", "Ciudad Orquídea", "Johto"),
  E("Caoba Rangers", "Pueblo Caoba", "Johto"),
  E("Dragones de Endrino", "Ciudad Endrino", "Johto"),
  // Hoenn
  E("Raíz FC", "Villa Raíz", "Hoenn"),
  E("Escaso United", "Pueblo Escaso", "Hoenn"),
  E("Atlético Petalia", "Ciudad Petalia", "Hoenn"),
  E("Minera Férrica", "Ciudad Férrica", "Hoenn"),
  E("Azuliza Surf Club", "Pueblo Azuliza", "Hoenn"),
  E("Club Portual", "Ciudad Portual", "Hoenn"),
  E("Dínamo Malvalona", "Ciudad Malvalona", "Hoenn"),
  E("Verdegal Wanderers", "Pueblo Verdegal", "Hoenn"),
  E("Termal Lavacalda", "Pueblo Lavacalda", "Hoenn"),
  E("Ceniza Pardal", "Pueblo Pardal", "Hoenn"),
  E("Arborada Atlético", "Ciudad Arborada", "Hoenn"),
  E("Calagua United", "Ciudad Calagua", "Hoenn"),
  E("Cósmicos de Algaria", "Ciudad Algaria", "Hoenn"),
  E("Real Arrecípolis", "Arrecípolis", "Hoenn"),
  E("Oromar FC", "Pueblo Oromar", "Hoenn"),
  E("Colosalia Imperial", "Ciudad Colosalia", "Hoenn"),
  // Sinnoh
  E("Hojaverde FC", "Pueblo Hojaverde", "Sinnoh"),
  E("Sporting Arena", "Pueblo Arena", "Sinnoh"),
  E("Jubileo Metropolitano", "Ciudad Jubileo", "Sinnoh"),
  E("Carboneros de Pirita", "Ciudad Pirita", "Sinnoh"),
  E("Aromaflor FC", "Pueblo Aromaflor", "Sinnoh"),
  E("Vetusta Histórico", "Ciudad Vetusta", "Sinnoh"),
  E("Club Sosiego", "Pueblo Sosiego", "Sinnoh"),
  E("Corazón United", "Ciudad Corazón", "Sinnoh"),
  E("Galaxia Rocavelo", "Ciudad Rocavelo", "Sinnoh"),
  E("Ciénaga Pradera", "Ciudad Pradera", "Sinnoh"),
  E("Antiguos de Caelestis", "Pueblo Caelestis", "Sinnoh"),
  E("Canal Athletic", "Ciudad Canal", "Sinnoh"),
  E("Glacial Puntaneva", "Ciudad Puntaneva", "Sinnoh"),
  E("Faro Marina", "Ciudad Marina", "Sinnoh"),
  // Teselia
  E("Arcilla FC", "Pueblo Arcilla", "Teselia"),
  E("Terracota United", "Pueblo Terracota", "Teselia"),
  E("Trío Gres", "Ciudad Gres", "Teselia"),
  E("Museo Esmalte", "Ciudad Esmalte", "Teselia"),
  E("Porcelana Metropolitan", "Ciudad Porcelana", "Teselia"),
  E("Atracciones Mayólica", "Ciudad Mayólica", "Teselia"),
  E("Portuario Fayenza", "Ciudad Fayenza", "Teselia"),
  E("Aeroclub Loza", "Ciudad Loza", "Teselia"),
  E("Nevados de Teja", "Ciudad Teja", "Teselia"),
  E("Dragones de Caolín", "Ciudad Caolín", "Teselia"),
  E("Meteoro Ladrillo", "Pueblo Ladrillo", "Teselia"),
  E("Arenisca Playa", "Pueblo Arenisca", "Teselia"),
  E("Negra City", "Ciudad Negra", "Teselia"),
  E("Engobe FC", "Ciudad Engobe", "Teselia"),
  E("Hormigón Rock", "Ciudad Hormigón", "Teselia"),
  E("Ocre Rangers", "Pueblo Ocre", "Teselia"),
  E("Chamota United", "Pueblo Chamota", "Teselia"),
  E("Olas de Marga", "Ciudad Marga", "Teselia"),
  // Kalos
  E("Boceto FC", "Pueblo Boceto", "Kalos"),
  E("Acuarela United", "Pueblo Acuarela", "Kalos"),
  E("Novarte Bicho Club", "Ciudad Novarte", "Kalos"),
  E("Luminalia Prisma", "Ciudad Luminalia", "Kalos"),
  E("Vánitas FC", "Pueblo Vánitas", "Kalos"),
  E("Fósiles de Petroglifo", "Pueblo Petroglifo", "Kalos"),
  E("Relieve Atlético", "Ciudad Relieve", "Kalos"),
  E("Megas de Yantra", "Ciudad Yantra", "Kalos"),
  E("Témpera FC", "Ciudad Témpera", "Kalos"),
  E("Hadas de Romantis", "Ciudad Romantis", "Kalos"),
  E("Reloj Fluxus", "Ciudad Fluxus", "Kalos"),
  E("Fractal Nieve", "Ciudad Fractal", "Kalos"),
  E("Crómlech United", "Pueblo Crómlech", "Kalos"),
  E("Fresco FC", "Pueblo Fresco", "Kalos"),
  E("Mosaico Rovers", "Pueblo Mosaico", "Kalos"),
  E("Batik City", "Ciudad Batik", "Kalos"),
  // Alola
  E("Lilii FC", "Pueblo Lilii", "Alola"),
  E("Hauoli City", "Ciudad Hauoli", "Alola"),
  E("Kantai United", "Ciudad Kantai", "Alola"),
  E("Rancho Ohana", "Pueblo Ohana", "Alola"),
  E("Konikoni Mercado", "Ciudad Konikoni", "Alola"),
  E("Jardín Malíe", "Ciudad Malíe", "Alola"),
  E("Calaveras de Po", "Pueblo Po", "Alola"),
  E("Aldea Marina FC", "Aldea Marina", "Alola"),
  // Galar
  E("Yarda FC", "Pueblo Yarda", "Galar"),
  E("Par United", "Pueblo Par", "Galar"),
  E("Pistón United", "Ciudad Pistón", "Galar"),
  E("Hoyuelo Rovers", "Pueblo Hoyuelo", "Galar"),
  E("Amura Pescadores", "Pueblo Amura", "Galar"),
  E("Artejo Castle", "Ciudad Artejo", "Galar"),
  E("Ladera Wanderers", "Pueblo Ladera", "Galar"),
  E("Plié Hadas", "Pueblo Plié", "Galar"),
  E("Auriga Athletic", "Pueblo Auriga", "Galar"),
  E("Crampón Punk", "Pueblo Crampón", "Galar"),
  E("Puntera Royal", "Ciudad Puntera", "Galar"),
  E("Villa Helada FC", "Villa Helada", "Galar"),
  // Paldea
  E("Cahíz FC", "Pueblo Cahíz", "Paldea"),
  E("Ataifor United", "Pueblo Ataifor", "Paldea"),
  E("Pirotín Atlético", "Pueblo Pirotín", "Paldea"),
  E("Altamía Rovers", "Pueblo Altamía", "Paldea"),
  E("Leudal Eléctrico", "Ciudad Leudal", "Paldea"),
  E("Cántara Desierto", "Ciudad Cántara", "Paldea"),
  E("Mineros de Veta", "Pueblo Veta", "Paldea"),
  E("Academia Meseta", "Ciudad Meseta", "Paldea"),
  E("Mestura Gourmet", "Pueblo Mestura", "Paldea"),
  E("Porto Marinada", "Pueblo Marinada", "Paldea"),
  E("Hozkailu Montaña", "Pueblo Hozkailu", "Paldea"),
  E("Alforno FC", "Pueblo Alforno", "Paldea"),
];

export const REGIONES = [...new Set(EQUIPOS.map((e) => e.r))];

// Elige k clubes distintos. Si se pide una región, salen de ahí (y se completa con otras si faltan).
export function sortearClubes(rng, k, region = null) {
  let lista = region ? EQUIPOS.filter((e) => e.r === region) : EQUIPOS;
  if (lista.length < k) lista = EQUIPOS;
  return rng.sample(lista, k);
}

export const procedencia = (eq) => (eq.ciudad ? `${eq.ciudad} · ${eq.region}` : "");

// Pokémon emblema y entrenador de cada club. Los clubes con líder de gimnasio (o figura de la región)
// son más difíciles. El equipo se arma alrededor del tipo del líder.
// s = nombre del sprite de entrenador en Pokémon Showdown
const L = (n, s, t) => ({ n, s, t });
export const CLUB_INFO = {
  // Kanto
  "Pueblo Paleta": { e: [6, 9, 3] },
  "Ciudad Verde": { e: [112, 34], l: L("Giovanni", "giovanni", "ground") },
  "Ciudad Plateada": { e: [95, 76], l: L("Brock", "brock", "rock") },
  "Ciudad Celeste": { e: [121], l: L("Misty", "misty", "water") },
  "Ciudad Carmín": { e: [26, 101], l: L("Teniente Surge", "ltsurge", "electric") },
  "Pueblo Lavanda": { e: [94] },
  "Ciudad Azulona": { e: [45, 71], l: L("Erika", "erika", "grass") },
  "Ciudad Fucsia": { e: [110, 89], l: L("Koga", "koga", "poison") },
  "Ciudad Azafrán": { e: [65, 122], l: L("Sabrina", "sabrina", "psychic") },
  "Isla Canela": { e: [59, 467], l: L("Blaine", "blaine", "fire") },
  // Johto
  "Pueblo Primavera": { e: [157] },
  "Ciudad Cerezo": { e: [164] },
  "Ciudad Malva": { e: [18], l: L("Pegaso", "falkner", "flying") },
  "Pueblo Azalea": { e: [212], l: L("Antón", "bugsy", "bug") },
  "Ciudad Trigal": { e: [241], l: L("Blanca", "whitney", "normal") },
  "Ciudad Iris": { e: [94, 250], l: L("Morti", "morty", "ghost") },
  "Ciudad Olivo": { e: [208, 181], l: L("Yasmina", "jasmine", "steel") },
  "Ciudad Orquídea": { e: [62], l: L("Aníbal", "chuck", "fighting") },
  "Pueblo Caoba": { e: [473], l: L("Fredo", "pryce", "ice") },
  "Ciudad Endrino": { e: [230, 149], l: L("Débora", "clair", "dragon") },
  // Hoenn
  "Villa Raíz": { e: [257] },
  "Pueblo Escaso": { e: [264] },
  "Ciudad Petalia": { e: [289], l: L("Norman", "norman", "normal") },
  "Ciudad Férrica": { e: [476], l: L("Petra", "roxanne", "rock") },
  "Pueblo Azuliza": { e: [297], l: L("Marcial", "brawly", "fighting") },
  "Ciudad Portual": { e: [319] },
  "Ciudad Malvalona": { e: [462, 310], l: L("Erico", "wattson", "electric") },
  "Pueblo Verdegal": { e: [301] },
  "Pueblo Lavacalda": { e: [324], l: L("Candela", "flannery", "fire") },
  "Pueblo Pardal": { e: [330] },
  "Ciudad Arborada": { e: [334, 227], l: L("Alana", "winona", "flying") },
  "Ciudad Calagua": { e: [321] },
  "Ciudad Algaria": { e: [337, 338], l: L("Vito y Leti", "tate", "psychic") },
  "Arrecípolis": { e: [350], l: L("Plubio", "wallace", "water") },
  "Pueblo Oromar": { e: [369] },
  "Ciudad Colosalia": { e: [376], l: L("Máximo", "steven", "steel") },
  // Sinnoh
  "Pueblo Hojaverde": { e: [392] },
  "Pueblo Arena": { e: [398] },
  "Ciudad Jubileo": { e: [424] },
  "Ciudad Pirita": { e: [409], l: L("Roco", "roark", "rock") },
  "Pueblo Aromaflor": { e: [421] },
  "Ciudad Vetusta": { e: [407], l: L("Gardenia", "gardenia", "grass") },
  "Pueblo Sosiego": { e: [201] },
  "Ciudad Corazón": { e: [429], l: L("Fantina", "fantina", "ghost") },
  "Ciudad Rocavelo": { e: [448], l: L("Brega", "maylene", "fighting") },
  "Ciudad Pradera": { e: [419], l: L("Mananti", "crasherwake", "water") },
  "Pueblo Caelestis": { e: [445], l: L("Cintia", "cynthia", "dragon") },
  "Ciudad Canal": { e: [411], l: L("Acerón", "byron", "steel") },
  "Ciudad Puntaneva": { e: [478], l: L("Inverna", "candice", "ice") },
  "Ciudad Marina": { e: [405], l: L("Lectro", "volkner", "electric") },
  // Teselia
  "Pueblo Arcilla": { e: [503] },
  "Pueblo Terracota": { e: [571] },
  "Ciudad Gres": { e: [512, 514, 516], l: L("Millo, Zeo y Maíz", "cilan", "grass") },
  "Ciudad Esmalte": { e: [505], l: L("Aloe", "lenora", "normal") },
  "Ciudad Porcelana": { e: [542], l: L("Camus", "burgh", "bug") },
  "Ciudad Mayólica": { e: [523, 587], l: L("Camila", "elesa", "electric") },
  "Ciudad Fayenza": { e: [530], l: L("Yakón", "clay", "ground") },
  "Ciudad Loza": { e: [581], l: L("Gerania", "skyla", "flying") },
  "Ciudad Teja": { e: [614], l: L("Junco", "brycen", "ice") },
  "Ciudad Caolín": { e: [612], l: L("Lirio", "drayden", "dragon") },
  "Pueblo Ladrillo": { e: [646] },
  "Pueblo Arenisca": { e: [594] },
  "Ciudad Negra": { e: [644] },
  "Ciudad Engobe": { e: [508], l: L("Cheren", "cheren", "normal") },
  "Ciudad Hormigón": { e: [545], l: L("Hiedra", "roxie", "poison") },
  "Pueblo Ocre": { e: [586] },
  "Pueblo Chamota": { e: [621] },
  "Ciudad Marga": { e: [565, 593], l: L("Ciprián", "marlon", "water") },
  // Kalos
  "Pueblo Boceto": { e: [658] },
  "Pueblo Acuarela": { e: [663] },
  "Ciudad Novarte": { e: [666], l: L("Violeta", "viola", "bug") },
  "Ciudad Luminalia": { e: [695], l: L("Lem", "clemont", "electric") },
  "Pueblo Petroglifo": { e: [699] },
  "Ciudad Relieve": { e: [697], l: L("Lino", "grant", "rock") },
  "Ciudad Yantra": { e: [448], l: L("Corelia", "korrina", "fighting") },
  "Ciudad Témpera": { e: [673], l: L("Amaro", "ramos", "grass") },
  "Ciudad Romantis": { e: [700], l: L("Valeria", "valerie", "fairy") },
  "Ciudad Fluxus": { e: [678], l: L("Ástrid", "olympia", "psychic") },
  "Ciudad Fractal": { e: [713], l: L("Édel", "wulfric", "ice") },
  "Pueblo Crómlech": { e: [681] },
  // Alola
  "Pueblo Lilii": { e: [740], l: L("Kaudan", "hala", "fighting") },
  "Ciudad Hauoli": { e: [727] },
  "Pueblo Ohana": { e: [750] },
  "Ciudad Konikoni": { e: [745], l: L("Mayla", "olivia", "rock") },
  "Pueblo Po": { e: [768], l: L("Guzmán", "guzma", "bug") },
  // Galar
  "Pueblo Yarda": { e: [815] },
  "Ciudad Pistón": { e: [851], l: L("Naboru", "kabu", "fire") },
  "Pueblo Hoyuelo": { e: [830], l: L("Percy", "milo", "grass") },
  "Pueblo Amura": { e: [834], l: L("Cathy", "nessa", "water") },
  "Ciudad Artejo": { e: [884], l: L("Roy", "raihan", "dragon") },
  "Pueblo Ladera": { e: [68], l: L("Judith", "bea", "fighting") },
  "Pueblo Plié": { e: [869], l: L("Sally", "opal", "fairy") },
  "Pueblo Auriga": { e: [839], l: L("Morris", "gordie", "rock") },
  "Pueblo Crampón": { e: [862], l: L("Nerio", "piers", "dark") },
  "Ciudad Puntera": { e: [6], l: L("Lionel", "leon", "fire") },
  // Paldea
  "Pueblo Cahíz": { e: [908] },
  "Pueblo Pirotín": { e: [918], l: L("Araceli", "katy", "bug") },
  "Pueblo Altamía": { e: [185], l: L("Brais", "brassius", "grass") },
  "Ciudad Leudal": { e: [939], l: L("e-Nigma", "iono", "electric") },
  "Ciudad Cántara": { e: [976], l: L("Fuco", "kofu", "water") },
  "Pueblo Veta": { e: [934] },
  "Pueblo Mestura": { e: [982], l: L("Laureano", "larry", "normal") },
  "Pueblo Hozkailu": { e: [849], l: L("Lima", "ryme", "ghost") },
  "Pueblo Alforno": { e: [671], l: L("Tuli", "tulip", "psychic") },
};

export const infoClub = (ciudad) => CLUB_INFO[ciudad] || {};

// Protagonistas de los juegos para elegir como entrenador propio (sprites de Showdown).
// Solo los que vienen de los juegos. Los de Kalos en adelante son dibujos de artistas de la comunidad y no se usan sin permiso.
export const ENTRENADORES = [
  ["red", "Rojo"], ["leaf-gen3", "Hoja"], ["ethan", "Eco"], ["lyra", "Lira"], ["kris-gen2", "Kris"], ["brendan-gen3", "Bruno"], ["may-gen3", "Aura"],
  ["lucas", "León"], ["dawn", "Maya"], ["hilbert", "Lucho"], ["hilda", "Liza"], ["nate", "Rizzo"], ["rosa", "Nanci"], ["serena", "Serena"],
  ["blue", "Azul"], ["silver", "Plata"], ["barry", "Benito"], ["cheren", "Cheren"], ["n", "N"],
  ["acetrainer", "Entrenador Guay"], ["acetrainerf", "Entrenadora Guay"], ["youngster", "Joven"], ["lass", "Chica"],
  ["hiker", "Montañero"], ["scientist", "Científico"], ["blackbelt", "Karateka"], ["swimmer", "Nadador"],
];
export const urlEntrenador = (s) => `https://play.pokemonshowdown.com/sprites/trainers/${s}.png`;

// Sprites dibujados por artistas de la comunidad de Pokémon Showdown que usamos (líderes de Kalos en adelante)
export const ARTISTAS = {
  Gnomowladny: ["viola", "korrina", "ramos", "valerie", "olympia", "wulfric", "hala", "guzma"],
  Brumirage: ["kabu", "milo", "nessa", "raihan", "bea", "opal", "gordie", "piers", "leon"],
  kyledove: ["serena", "grant", "katy", "brassius", "iono", "kofu", "larry", "ryme", "tulip"],
  Beliot419: ["olivia"],
};
export const artistaDe = (k) => Object.keys(ARTISTAS).find((a) => ARTISTAS[a].includes(k)) || null;

// Dónde está la cabeza de cada sprite (fila superior y centro horizontal, en píxeles de 80×80).
// Sirve para encuadrar el avatar redondo del encabezado.
export const CABEZA = {"aaron":[0,41],"acetrainer":[2,36],"acetrainercouple":[1,46],"acetrainerf":[8,41],"acetrainersnow":[7,37],"acetrainersnowf":[9,38],"agatha-gen1":[12,40],"alder":[14,36],"anabel-gen3":[11,42],"archer":[1,36],"archie-gen3":[8,42],"argenta":[0,34],"ariana":[1,44],"aromalady":[7,40],"artist":[6,37],"ash":[13,41],"backers":[2,31],"backersf":[1,46],"backpacker":[4,35],"backpackerf":[5,45],"baker":[7,45],"barry":[11,44],"battlegirl":[14,44],"beauty":[4,38],"bellelba":[0,48],"bellepa":[3,37],"benga":[7,37],"bertha":[14,41],"bianca":[8,45],"biker":[1,45],"bill-gen3":[11,41],"birch-gen3":[9,40],"birdkeeper":[8,38],"blackbelt":[9,40],"blaine":[0,44],"blue":[2,37],"boarder":[7,29],"brandon-gen3":[10,35],"brawly":[1,42],"brendan-gen3":[13,32],"brock":[14,35],"bruno":[7,31],"brycen":[3,48],"brycenman":[6,38],"buck":[4,34],"bugcatcher":[4,28],"bugmaniac-gen3":[11,43],"bugsy":[11,47],"burgh":[20,41],"burglar":[6,40],"byron":[1,41],"caitlin":[4,43],"cameraman":[8,39],"camper":[23,40],"candice":[1,37],"channeler-gen1":[15,34],"cheren":[3,40],"cheryl":[0,40],"chili":[13,45],"chuck":[5,41],"cilan":[7,34],"clair":[3,30],"clay":[6,36],"clemont":[0,35],"clerk":[5,43],"clerkf":[26,44],"clown":[2,37],"collector":[28,39],"colress":[1,39],"courtney-gen3":[9,41],"cowgirl":[13,37],"crasherwake":[1,42],"cress":[7,38],"crushgirl-gen3":[12,37],"crushkin-gen3":[8,35],"cueball-gen1":[17,40],"cyclist":[5,36],"cyclistf":[4,52],"cynthia":[1,45],"cyrus":[0,42],"dahlia":[1,40],"daisy-gen3":[10,40],"dancer":[24,61],"darach":[0,42],"dawn":[14,39],"depotagent":[2,25],"doctor":[23,38],"doubleteam":[4,41],"dragontamer":[1,50],"drake-gen3":[8,34],"drayden":[1,41],"elesa":[29,19],"emmet":[3,37],"engineer-gen1":[19,40],"erika":[6,40],"ethan":[12,39],"eusine":[1,43],"expert-gen3":[13,40],"expertf-gen3":[19,38],"falkner":[7,37],"fantina":[0,38],"firebreather":[7,38],"fisherman":[14,64],"flannery":[16,33],"flint":[3,43],"galacticgrunt":[6,38],"galacticgruntf":[11,34],"gambler":[4,42],"gamer-gen3":[10,44],"gardenia":[6,41],"gentleman":[6,35],"ghetsis":[1,34],"giovanni":[0,39],"glacia-gen3":[10,30],"greta-gen3":[13,37],"grimsley":[1,39],"guitarist":[4,40],"harlequin":[6,42],"hexmaniac-gen3":[10,41],"hiker":[4,40],"hilbert":[8,36],"hilda":[5,38],"hooligans":[1,40],"hoopster":[10,43],"hugh":[7,37],"idol":[11,44],"infielder":[10,28],"ingo":[3,42],"interviewers":[8,46],"iris":[17,42],"janine":[6,44],"janitor":[11,47],"jasmine":[1,38],"jessiejames-gen1":[13,37],"jogger":[6,42],"jrtrainer-gen1":[17,45],"jrtrainerf-gen1":[15,37],"juan":[2,36],"juggler":[5,34],"juniper":[6,39],"jupiter":[1,46],"karen":[1,39],"kimonogirl":[5,42],"kindler-gen3":[11,37],"koga":[6,39],"kris-gen2":[13,40],"lady":[8,49],"lance":[4,40],"lass":[8,32],"leaf-gen3":[13,41],"lenora":[1,49],"li":[4,40],"linebacker":[29,35],"liza":[9,43],"lorelei-gen1":[15,40],"ltsurge":[0,37],"lucas":[13,37],"lucian":[2,47],"lucy-gen3":[9,42],"lyra":[10,41],"madame":[11,38],"maid":[7,30],"marley":[0,34],"marlon":[9,38],"mars":[1,43],"marshal":[8,42],"matt-gen3":[9,40],"maxie-gen3":[9,40],"may-gen3":[13,34],"maylene":[19,45],"medium":[6,40],"mira":[13,39],"misty":[5,35],"morty":[0,40],"mrfuji-gen3":[13,42],"musician":[4,29],"n":[0,42],"nate":[6,37],"ninjaboy":[35,36],"noland-gen3":[8,35],"norman":[4,39],"nurse":[8,34],"nurseryaide":[18,28],"oak-gen1":[12,38],"officer-gen2":[13,40],"oldcouple-gen3":[9,31],"painter-gen3":[12,39],"palmer":[0,38],"parasollady":[1,38],"petrel":[2,37],"phoebe-gen3":[13,40],"picnicker":[25,35],"pilot":[1,36],"plasmagrunt":[9,40],"plasmagruntf":[15,46],"pokefan":[1,38],"pokefanf":[12,43],"pokekid":[30,44],"pokemaniac":[7,33],"pokemonbreeder":[3,29],"pokemonbreederf":[8,44],"pokemonranger":[6,39],"pokemonrangerf":[10,44],"policeman":[2,51],"preschooler":[38,39],"preschoolerf":[39,38],"proton":[3,39],"pryce":[4,35],"psychic":[6,40],"psychicf":[8,37],"psychicfjp-gen3":[13,40],"rancher":[3,40],"red":[8,37],"reporter":[11,44],"richboy":[5,32],"riley":[0,37],"roark":[5,41],"rocker-gen1":[15,40],"rocket-gen1":[13,42],"rocketexecutive-gen2":[12,38],"rocketexecutivef-gen2":[11,33],"rocketgrunt":[9,45],"rocketgruntf":[9,34],"rood":[1,41],"rosa":[10,35],"roughneck":[27,39],"roxanne":[10,41],"roxie":[3,39],"ruinmaniac":[25,39],"sabrina":[3,40],"sage":[1,37],"sailor":[6,42],"saturn":[1,42],"schoolboy-gen2":[17,40],"schoolkid":[22,38],"schoolkidf":[27,43],"scientist":[5,41],"scientistf":[6,36],"shadowtriad":[31,35],"shauntal":[23,42],"shelly-gen3":[8,39],"sidney-gen3":[17,40],"silver":[7,38],"sisandbro":[17,20],"skier":[12,33],"skierf":[7,39],"skyla":[5,38],"smasher":[6,30],"spenser-gen3":[12,45],"srandjr-gen3":[13,39],"steven":[1,40],"striker":[3,37],"supernerd":[17,51],"swimmer":[34,40],"swimmerf":[3,35],"swimmerfjp-gen2":[16,40],"swimmerm-gen2":[17,49],"tabitha-gen3":[8,47],"tamer-gen1":[12,40],"tate":[9,40],"tateandliza-gen3":[14,40],"teacher":[5,37],"teamaquabeta-gen3":[14,40],"teamaquagruntf-gen3":[11,39],"teamaquagruntm-gen3":[12,38],"teammagmagruntf-gen3":[10,38],"teammagmagruntm-gen3":[11,42],"teamrocket":[0,40],"teamrocketgruntf-gen3":[9,40],"teamrocketgruntm-gen3":[11,32],"thorton":[8,40],"triathletebikerf-gen3":[8,36],"triathletebikerm-gen3":[10,36],"triathleterunnerf-gen3":[11,39],"triathleterunnerm-gen3":[11,40],"triathleteswimmerf-gen3":[11,37],"triathleteswimmerm-gen3":[11,33],"tuber":[24,43],"tuberf":[38,40],"tucker-gen3":[11,41],"twins":[34,40],"unknown":[8,38],"unknownf":[8,41],"veteran":[2,43],"veteranf":[6,37],"volkner":[1,35],"waiter":[3,47],"waitress":[10,37],"wallace":[19,49],"wally-gen3":[15,41],"wattson":[5,42],"whitney":[5,32],"will":[2,42],"winona":[2,42],"worker":[14,34],"workerice":[20,41],"yellow":[6,36],"youngcouple":[5,35],"youngster":[23,40],"zinzolin":[1,43],"serena":[8,35],"viola":[6,42],"korrina":[4,34],"ramos":[13,37],"valerie":[2,47],"olympia":[0,43],"wulfric":[0,36],"hala":[1,44],"guzma":[20,37],"kabu":[1,40],"milo":[3,41],"nessa":[1,39],"raihan":[0,39],"bea":[3,38],"opal":[4,40],"gordie":[0,40],"piers":[1,37],"leon":[0,33],"grant":[1,42],"katy":[1,39],"brassius":[4,37],"iono":[3,35],"kofu":[1,34],"larry":[0,38],"ryme":[3,43],"tulip":[1,44],"olivia":[3,41]};
export function encuadre(k, lado = 52) {
  const [t, cx] = CABEZA[k] || [8, 40];
  const x = Math.max(lado - 80, Math.min(0, Math.round(lado / 2 - cx)));
  const y = Math.max(lado - 80, Math.min(0, 3 - t));
  return `object-position:${x}px ${y}px`;
}
