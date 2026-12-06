"""Pone una versión nueva en todos los enlaces internos (css, js y data) para que nadie quede con archivos viejos en caché.
Uso: python tools/version.py antes de cada publicación."""
import re, time, pathlib
v = time.strftime("%Y%m%d%H%M")
raiz = pathlib.Path(__file__).resolve().parent.parent
for f in [raiz / "index.html", *sorted((raiz / "js").glob("*.js"))]:
    s = f.read_text(encoding="utf-8")
    s = re.sub(r'((?:from|import)\s*\(?\s*["\']\./[\w-]+\.js)(\?v=\d+)?(["\'])', rf"\1?v={v}\3", s)
    s = re.sub(r'(src="js/app\.js|href="estilo\.css)(\?v=\d+)?"', rf'\1?v={v}"', s)
    s = re.sub(r'(fetch\("data/pokemon\.json)(\?v=\d+)?"', rf'\1?v={v}"', s)
    f.write_text(s, encoding="utf-8")
# GitHub Pages no conoce las rutas (/daycup, /room/CODIGO...): su 404 es una copia de la página principal
(raiz / "404.html").write_text((raiz / "index.html").read_text(encoding="utf-8"), encoding="utf-8")
print("versión", v)
