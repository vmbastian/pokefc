#!/usr/bin/env python3
"""Arma docs/data/retratos.json con los retratos de Mundo Misterioso (PMD SpriteCollab).

Los retratos son de la comunidad PMD Sprite Collab (licencia CC BY-NC 4.0) y los
originales de Spike Chunsoft. Por cada Pokémon del juego guarda qué emociones
existen, si hay versión shiny y quién lo dibujó, para dar el crédito en el sitio.

Uso  python3 tools/retratos.py   (descarga tracker.json y credit_names.txt)
"""
import json
import os
import urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = "https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/"
# Mismo orden que EMOCIONES en docs/js/retratos.js (un bit por emoción)
EMOCIONES = ["Normal", "Happy", "Joyous", "Determined", "Sad", "Pain", "Angry", "Surprised",
             "Inspired", "Crying", "Worried", "Teary-Eyed", "Shouting", "Sigh", "Stunned", "Dizzy"]
# Formas del juego que no son la especie base. id del juego -> (especie, subcarpeta)
FORMAS = {10008: (479, "0001"), 10009: (479, "0002"), 10010: (479, "0003"), 10011: (479, "0004"), 10012: (479, "0005")}


def bajar(ruta):
    with urllib.request.urlopen(REPO + ruta) as r:
        return r.read().decode("utf-8")


def main():
    tracker = json.loads(bajar("tracker.json"))
    nombres = {}
    for fila in bajar("credit_names.txt").splitlines()[1:]:
        c = fila.split("\t")
        if len(c) >= 2 and c[1]:
            nombres[c[1]] = c[0].strip() or "Anónimo"
    nombres["CHUNSOFT"] = "Spike Chunsoft"
    datos = json.load(open(os.path.join(RAIZ, "docs/data/pokemon.json"), encoding="utf-8"))
    creditos, idx, salida = [], {}, {}
    for p in datos["pokemon"]:
        especie, sub = FORMAS.get(p["id"], (p["id"], None))
        nodo = tracker.get(f"{especie:04d}")
        if nodo and sub:
            nodo = nodo["subgroups"].get(sub)
        if not nodo or "Normal" not in nodo["portrait_files"]:
            continue
        mascara = sum(1 << i for i, e in enumerate(EMOCIONES) if e in nodo["portrait_files"])
        autor = nombres.get(nodo["portrait_credit"]["primary"], "Anónimo")
        if autor not in idx:
            idx[autor] = len(creditos)
            creditos.append(autor)
        # Shiny  en la especie base cuelga de 0000/0001, en una forma de {forma}/0001
        if not sub:
            sh = nodo["subgroups"].get("0000", {}).get("subgroups", {}).get("0001")
        else:
            sh = nodo["subgroups"].get("0001")
        shiny = 1 if sh and "Normal" in sh.get("portrait_files", {}) else 0
        salida[p["id"]] = [idx[autor], mascara, shiny]
    out = os.path.join(RAIZ, "docs/data/retratos.json")
    with open(out, "w", encoding="utf-8") as f:
        json.dump({"e": EMOCIONES, "c": creditos, "p": salida}, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(salida)} retratos, {len(creditos)} artistas -> {out}")


if __name__ == "__main__":
    main()
