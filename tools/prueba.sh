#!/usr/bin/env bash
# Arma la rama "prueba" = main + todos los PRs abiertos que no son draft, y la sube.
# Cloudflare Pages (proyecto pokefc-prueba) publica esa rama en prueba.pokefc.com, con clave.
# Lo corre .github/workflows/prueba.yml. También se puede correr a mano (necesita gh con acceso al repo).
# Nunca fuerza el push. Cada armado es un commit nuevo encima del anterior de la rama prueba.
set -euo pipefail
REPO="${REPO:-vmbastian/pokefc}"
cd "$(git rev-parse --show-toplevel)"
cp tools/prueba/_middleware.js /tmp/_middleware_prueba.js   # antes de cambiar de rama
cp tools/prueba/juntar.py /tmp/juntar_prueba.py
# Driver propio para que los ?v= y las copias por ruta no cuenten como choque (solo en este clon)
git config merge.prueba.driver "python3 -I /tmp/juntar_prueba.py %O %A %B %P"
mkdir -p "$(dirname "$(git rev-parse --git-path info/attributes)")"
printf '*.js merge=prueba\n*.html merge=prueba\n' > "$(git rev-parse --git-path info/attributes)"
git fetch -q origin main
git checkout -q --detach origin/main

incluidos=(); saltados=()
prs=$(gh api "repos/$REPO/pulls?state=open&base=main&per_page=100" --jq '.[] | select(.draft|not) | "\(.number)\t\(.title)"' | sort -n)
while IFS=$'\t' read -r n titulo; do
  [ -z "$n" ] && continue
  git fetch -q origin "pull/$n/head"
  if git merge -q --no-edit -m "Prueba $n" FETCH_HEAD >/dev/null 2>&1; then incluidos+=("$n	$titulo"); echo "entra #$n $titulo"
  else git merge --abort || true; saltados+=("$n	$titulo"); echo "choca #$n $titulo"; fi
done <<< "$prs"

python3 tools/version.py
mkdir -p functions && cp /tmp/_middleware_prueba.js functions/_middleware.js
python3 - "$(printf '%s\n' "${incluidos[@]+"${incluidos[@]}"}")" "$(printf '%s\n' "${saltados[@]+"${saltados[@]}"}")" <<'PY'
import json, sys, datetime, zoneinfo
def lista(s): return [{"n": int(l.split("\t")[0]), "titulo": l.split("\t", 1)[1]} for l in s.splitlines() if l.strip()]
fecha = datetime.datetime.now(zoneinfo.ZoneInfo("America/Santiago")).strftime("%d-%m-%Y %H:%M")
json.dump({"fecha": fecha, "incluidos": lista(sys.argv[1]), "saltados": lista(sys.argv[2])}, open("docs/prueba.json", "w"), ensure_ascii=False)
PY
git add -A && git commit -qm "Prueba" --allow-empty
arbol=$(git rev-parse 'HEAD^{tree}')
if git fetch -q origin prueba 2>/dev/null; then
  padre=$(git rev-parse FETCH_HEAD)
  # Si solo cambió la fecha y el ?v=, igual se sube. Cloudflare tarda segundos.
  commit=$(git commit-tree "$arbol" -p "$padre" -m "Prueba")
else
  commit=$(git commit-tree "$arbol" -m "Prueba")
fi
git push -q origin "$commit:refs/heads/prueba"
rm -f "$(git rev-parse --git-path info/attributes)"
echo "prueba subida $commit con ${#incluidos[@]} PRs"
