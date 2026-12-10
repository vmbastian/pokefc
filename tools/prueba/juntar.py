"""Driver de merge para armar la rama prueba (tools/prueba.sh lo registra en .git/info/attributes).
Uso de git: juntar.py %O %A %B %P. Deja el resultado en %A y sale con 0 si quedó limpio.
- Quita los ?v= de caché antes de juntar (version.py los pone de nuevo después).
- Las copias por ruta (docs/*/index.html y docs/404.html) se quedan como están, version.py las regenera.
- js/novedades.js, si choca, se queda con las líneas de los dos lados."""
import re, subprocess, sys, pathlib
base, ours, theirs, ruta = sys.argv[1:5]
if ruta == "docs/404.html" or re.fullmatch(r"docs/[\w-]+/index\.html", ruta):
    sys.exit(0)
V = re.compile(r"\?v=\d+")
for f in (base, ours, theirs):
    p = pathlib.Path(f)
    try: p.write_text(V.sub("", p.read_text(encoding="utf-8")), encoding="utf-8")
    except UnicodeDecodeError: pass
r = subprocess.run(["git", "merge-file", "-L", "main", "-L", "base", "-L", "pr", ours, base, theirs])
if r.returncode != 0 and ruta.endswith("novedades.js"):
    s = pathlib.Path(ours).read_text(encoding="utf-8")  # se rehace con --union desde los originales no es posible, así que se unen los bloques
    s = re.sub(r"<<<<<<< main\n(.*?)=======\n(.*?)>>>>>>> pr\n", lambda m: m.group(1) + m.group(2), s, flags=re.S)
    pathlib.Path(ours).write_text(s, encoding="utf-8"); sys.exit(0)
sys.exit(1 if r.returncode != 0 else 0)
