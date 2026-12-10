"""Pone una versión nueva en todos los enlaces internos (css, js y data) para que nadie quede con archivos viejos en caché.
Uso: python tools/version.py antes de cada publicación."""
import re, time, pathlib
v = time.strftime("%Y%m%d%H%M")
raiz = pathlib.Path(__file__).resolve().parent.parent / "docs"   # el sitio publicado vive en docs/
for f in [raiz / "index.html", *sorted((raiz / "js").rglob("*.js"))]:   # también js/ui, js/modos y js/paginas
    s = f.read_text(encoding="utf-8")
    s = re.sub(r'((?:from|import)\s*\(?\s*["\']\.\.?/[\w/-]+\.js)(\?v=\d+)?(["\'])', rf"\1?v={v}\3", s)
    s = re.sub(r'(src="js/app\.js|href="estilo\.css)(\?v=\d+)?"', rf'\1?v={v}"', s)
    s = re.sub(r'(fetch\("data/[\w-]+\.json)(\?v=\d+)?"', rf'\1?v={v}"', s)
    f.write_text(s, encoding="utf-8")
# GitHub Pages no conoce las rutas de la app, así que cada una tiene su carpeta con una copia de la página.
# Cada copia lleva su propio título y descripción para la tarjeta que aparece al compartir el link.
# Las salas (/room/CODIGO) caen en el 404.html, que también es una copia.
RUTAS = {
    "daycup": ("Copa del día · Poké FC", "La misma copa para todos hoy. Arma tu once Pokémon y entra al ranking."),
    "cup": ("Copas · Poké FC", "Copas por Sudamérica y Europa. Cinco eliminatorias, recompensas y mejoras. ¿Llegas a la final?"),
    "baby": ("Liga Bebé · Poké FC", "5 equipos, ida y vuelta. Tus Pokémon bebés evolucionan partido a partido."),
    "live": ("Torneo LIVE · Poké FC", "De 3 a 8 jugadores, online con sala o en un mismo dispositivo. Con vidas o en llave."),
    "friendly": ("Amistoso · Poké FC", "Haz tu draft y juega un partido contra un club al azar."),
    "duel": ("Duelo con un amigo · Poké FC", "Crea una sala, comparte el código y jueguen online."),
    "collection": ("Mi colección · Poké FC", "Todos los Pokémon que has jugado en Poké FC."),
    "ranking": ("Ranking de hoy · Poké FC", "Los mejores puntajes de la Copa del día."),
    "stats": ("Estadísticas de balance · Poké FC", "Los Pokémon más y menos elegidos, los goleadores y los arqueros que más atajan."),
    "ranked": ("Ranked · Poké FC", "Partidas 1 vs 1 contra alguien de tu nivel. Sube de división con tu Elo."),
    "settings": ("Ajustes · Poké FC", None), "account": ("Mi cuenta · Poké FC", None), "credits": ("Créditos · Poké FC", None), "terms": ("Condiciones del servicio · Poké FC", None), "privacy": ("Política de privacidad · Poké FC", None), "news": ("Novedades · Poké FC", "Lo nuevo en Poké FC, versión por versión."),
    "games": ("Juegos que nos gustan · Poké FC", "Otros juegos de Pokémon que recomendamos."),
    "pokemon": ("Pokémon del día · Poké FC", "Cada día un Pokémon distinto con su ficha de futbolista."),
    "challenge": ("Te retaron en Poké FC", "Un amigo te reta con su equipo. Arma tu once Pokémon y juega contra él al tiro."),
    "friends": ("Jugar con amigos · Poké FC", "Arma una sala, manda el link y jueguen un Torneo LIVE."),
}
pagina = (raiz / "index.html").read_text(encoding="utf-8")
IMAGENES = {"daycup": "compartir-daycup.jpg"}   # imagen propia de la tarjeta (Celebi para la Copa del día)
def con_tarjeta(ruta, titulo, desc):
    s = pagina.replace('content="https://pokefc.com/"', f'content="https://pokefc.com/{ruta}"')
    if ruta in IMAGENES:
        s = s.replace("https://pokefc.com/img/compartir.jpg", f"https://pokefc.com/img/{IMAGENES[ruta]}")
    s = re.sub(r'<title>.*?</title>', f"<title>{titulo}</title>", s)
    s = re.sub(r'(<meta property="og:title" content=")[^"]*', rf"\g<1>{titulo}", s)
    if desc:
        s = re.sub(r'(<meta (?:name="description"|property="og:description") content=")[^"]*', rf"\g<1>{desc}", s)
    return s
for ruta, (titulo, desc) in RUTAS.items():
    (raiz / ruta).mkdir(exist_ok=True)
    (raiz / ruta / "index.html").write_text(con_tarjeta(ruta, titulo, desc), encoding="utf-8")
(raiz / "404.html").write_text(con_tarjeta("", "Duelo en Poké FC", "Te invitaron a un duelo. Arma tu once Pokémon y juega contra tu amigo."), encoding="utf-8")
print("versión", v)
