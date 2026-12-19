"""Rol natural = los dos puestos donde mejor rinde cada Pokémon (su aj más alto).

Si dos puestos empatan, gana el que más aprovecha su habilidad (Feraligatr con TIR +5 es
delantero antes que central). Si sigue el empate, queda el que ya era rol natural. Correrlo después de tocar
atributos o PESOS, así la ficha nunca dice un rol y rinde más en otro.
"""
import json, pathlib, re

RUTA = pathlib.Path(__file__).resolve().parent.parent / "docs" / "data" / "pokemon.json"
BASE = (RUTA.parent.parent / "js" / "base.js").read_text(encoding="utf-8")
PESOS = {rol: {k: float(v) for k, v in re.findall(r"(\w+): (\.?\d+)", cuerpo)}
         for rol, cuerpo in re.findall(r"^  (\w+): \{([^}]*)\},$", BASE.split("export const PESOS = {")[1].split("};")[0], re.M)}
# Roles fijados a mano. Le ganan al cálculo.
FIJOS = {
    160: ["DC"],          # Feraligatr, delantero y nunca central
    464: ["DFC", "MCD"],  # Rhyperior, siempre defensa
    292: ["DC", "MC"],    # Shedinja, arriba como los hermanos Korioto (con Ninjask)
}
datos = json.loads(RUTA.read_text(encoding="utf-8"))
cambios = 0
for p in datos["pokemon"]:
    if not p.get("aj") or not p.get("r"):
        continue
    antes = p["r"]
    hab = p["hab"][1] if p.get("hab") else {}
    usa = lambda rol: sum(v * PESOS.get(rol, {}).get(k, 0) for k, v in hab.items())
    orden = sorted(p["aj"], key=lambda k: (-p["aj"][k], -usa(k), antes.index(k) if k in antes else 9))
    nuevo = FIJOS.get(p["id"], orden[:2])
    if nuevo != antes:
        p["r"] = nuevo
        cambios += 1
RUTA.write_text(json.dumps(datos, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(f"{cambios} Pokémon cambiaron de rol natural")
