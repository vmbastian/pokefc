"""Ideas del buzón (js/ui/ideas.js) de las últimas horas, para la revisión diaria.
Lee Firestore por REST con la llave pública de la web (la colección ideas se puede leer sin sesión).
Uso: python3 tools/ideas.py [horas]   (por defecto 24). Imprime una idea por línea, la más nueva arriba."""
import datetime, json, os, ssl, sys, urllib.request

PROYECTO = "pokefc-37e0d"
LLAVE = "AIzaSyCyk64LefL04t33cWAI2_HuVqhhyLmFxqA"   # la misma de docs/js/firebase-config.js, no es secreta
horas = float(sys.argv[1]) if len(sys.argv) > 1 else 24
desde = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=horas)).strftime("%Y-%m-%dT%H:%M:%SZ")
consulta = {"structuredQuery": {
    "from": [{"collectionId": "ideas"}],
    "where": {"fieldFilter": {"field": {"fieldPath": "ts"}, "op": "GREATER_THAN_OR_EQUAL", "value": {"timestampValue": desde}}},
    "orderBy": [{"field": {"fieldPath": "ts"}, "direction": "DESCENDING"}],
    "limit": 500}}
base = os.environ.get("FIRESTORE_URL", "https://firestore.googleapis.com")   # para probar con el emulador
url = f"{base}/v1/projects/{PROYECTO}/databases/(default)/documents:runQuery?key={LLAVE}"
ca = os.environ.get("SSL_CERT_FILE") or os.path.expanduser("~/.ccr/ca-bundle.crt")
ctx = ssl.create_default_context(cafile=ca) if os.path.exists(ca) else None
req = urllib.request.Request(url, data=json.dumps(consulta).encode(), headers={"Content-Type": "application/json"})
filas = json.load(urllib.request.urlopen(req, context=ctx, timeout=30))
ideas = [x["document"]["fields"] for x in filas if "document" in x]
v = lambda f, k: next(iter(f.get(k, {}).values()), "")
print(f"{len(ideas)} ideas desde {desde}")
for f in ideas:
    print(f"- [{v(f, 'ts')[:16]} · {v(f, 'modo')} · {v(f, 'idioma')} · {v(f, 'version')}] {v(f, 'texto')}")
