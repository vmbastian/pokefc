"""Cierra la versión de las novedades al publicar (9:00, 15:00 y 21:00 de Chile).

Uso: python3 tools/novedades.py [--temporada | --mayor | --mano]   (después de mezclar los PRs, antes de tools/version.py)

Versión T.M.A.H (los ceros del final no se muestran, 1.5.0.0 se ve 1.5).
- T temporada. Con --temporada (1.5.2.1 -> 2.0).
- M cambios mayores, cuando Bastián lo pide. Con --mayor (1.5.2.1 -> 1.6).
- A publicación automática de horario (9:00, 15:00, 21:00). Sin opción (1.5 -> 1.5.1 -> 1.5.2).
- H publicación manual o hotfix. Con --mano (1.5.2 -> 1.5.2.1, 1.5 -> 1.5.0.1).
Subir un número deja en cero los de su derecha.

- Si la primera entrada de docs/js/novedades.js no tiene versión y trae cambios, le pone el número
  siguiente (1.2 -> 1.3) y la fecha y hora (HH:MM:SS) de Chile. Si no tiene título, arma uno con sus secciones.
- Luego deja arriba una entrada vacía nueva, donde los hilos agregan lo próximo.
- Si la primera entrada está vacía no hace nada (no hubo cambios visibles en la tanda)."""
import re, pathlib, datetime, sys
from zoneinfo import ZoneInfo

archivo = pathlib.Path(__file__).resolve().parent.parent / "docs" / "js" / "novedades.js"
s = archivo.read_text(encoding="utf-8")
NOMBRES = {"live": "Torneo LIVE", "ranked": "Ranked", "amistoso": "Amistoso", "dia": "Copa del día", "copas": "Copas",
           "coleccion": "Mi colección", "pokemon": "Pokémon", "general": "General"}
PREFIJOS = {"Torneo LIVE. ": "live", "Copa en vivo. ": "live", "Ranked. ": "ranked", "Amistoso. ": "amistoso", "Duelos. ": "amistoso",
            "Rival al azar. ": "amistoso", "Copa del día. ": "dia", "Copa roguelike. ": "copas", "Liga Bebé. ": "copas", "Copas. ": "copas",
            "Mi colección. ": "coleccion"}

entradas = list(re.finditer(r'\{\s*version: "([^"]*)", fecha: "([^"]*)",(?: hora: "[^"]*",)? titulo: "((?:[^"\\]|\\.)*)",\s*cambios: \[(.*?)\n    \],\s*\},', s, re.S))
if not entradas:
    raise SystemExit("No encontré entradas en docs/js/novedades.js")
primera = entradas[0]
version, _, titulo, cuerpo = primera.groups()
cambios = [l for l in cuerpo.splitlines() if l.strip() and not l.strip().startswith("//")]
if version:
    raise SystemExit(f"La primera entrada ya es la versión {version}. Los cambios nuevos van en una entrada sin versión arriba.")
if not cambios:
    print("Sin cambios nuevos, no hay versión que cerrar.")
    raise SystemExit(0)

anterior = next((e.group(1) for e in entradas[1:] if e.group(1)), "1.0")
partes = [int(x) for x in (anterior.split(".") + ["0"] * 4)[:4]]
opciones = sys.argv[1:]
nivel = 0 if "--temporada" in opciones else 1 if "--mayor" in opciones else 3 if "--mano" in opciones else 2
partes = partes[:nivel] + [partes[nivel] + 1] + [0] * (3 - nivel)
while len(partes) > 2 and partes[-1] == 0:
    partes.pop()
nueva = ".".join(map(str, partes))
ahora = datetime.datetime.now(ZoneInfo("America/Santiago"))
hoy, hora = ahora.strftime("%Y-%m-%d"), ahora.strftime("%H:%M:%S")

if not titulo:
    cuenta = {}
    for l in cambios:
        m = re.match(r'\s*\["(\w+)"', l)
        if m:
            k = m.group(1)
        else:
            t = re.match(r'\s*"(.*)', l)
            k = next((v for p, v in PREFIJOS.items() if t and t.group(1).startswith(p)), "general")
        cuenta[k] = cuenta.get(k, 0) + 1
    orden = [k for k, _ in sorted(cuenta.items(), key=lambda x: (x[0] == "general", -x[1]))]
    noms = [NOMBRES.get(k, k) for k in orden if k != "general"][:2] or ["Arreglos y mejoras"]
    titulo = " y ".join(noms) if len(orden) <= 2 else ", ".join(noms) + " y más"

cerrada = primera.group(0).replace(f'version: "", fecha: "", titulo: "{primera.group(3)}"',
                                   f'version: "{nueva}", fecha: "{hoy}", hora: "{hora}", titulo: "{titulo}"', 1)
vacia = '{\n    version: "", fecha: "", titulo: "",\n    cambios: [\n    ],\n  },\n  '
s = s[:primera.start()] + vacia + cerrada + s[primera.end():]
archivo.write_text(s, encoding="utf-8")
print(f"Versión {nueva} ({hoy} {hora}) · {titulo} · {len(cambios)} cambios")
