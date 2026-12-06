"""Servidor local para probar Poké FC como en GitHub Pages.
Sirve la carpeta docs y responde con 404.html las rutas que no existen (por ejemplo /room/CODIGO o /live/CODIGO).
Uso: python3 tools/servidor.py [puerto]   (por defecto 8765)"""
import http.server, pathlib, sys
raiz = pathlib.Path(__file__).resolve().parent.parent / "docs"   # el sitio publicado vive en docs/
puerto = int(sys.argv[1]) if len(sys.argv) > 1 else 8765

class Manejador(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(raiz), **k)
    def send_error(self, code, message=None, explain=None):
        if code == 404:
            cuerpo = (raiz / "404.html").read_bytes()
            self.send_response(404)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(cuerpo)))
            self.end_headers()
            self.wfile.write(cuerpo)
        else:
            super().send_error(code, message, explain)

print(f"Poké FC en http://localhost:{puerto}")
http.server.ThreadingHTTPServer(("", puerto), Manejador).serve_forever()
