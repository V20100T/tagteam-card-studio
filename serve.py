#!/usr/bin/env python3
"""Serveur local de TagTeam Card Generator.

- Sert les fichiers du projet sur http://localhost:8642 (écoute uniquement en local).
- /proxy?url=https://... : télécharge une image du web côté serveur et la renvoie.
  Les sites qui bloquent la copie dans le navigateur (CORS) passent ainsi quand même,
  et l'export PNG peut embarquer l'image.
- Decks : decks/ (fournis, publics) et decks-perso/ (personnels, ignorés par git) sont réunis ;
  les deux sont servis sous /decks/<deck>/. À id égal, decks/ l'emporte.
"""
import http.server
import io
import json
import os
import re
import zipfile
import socketserver
import sys
import urllib.parse
import urllib.request

PORT = int(os.environ.get("PORT", "8642"))
MAX_BYTES = 30 * 1024 * 1024  # 30 Mo
ROOT = os.path.dirname(os.path.abspath(__file__))
DECK_DIRS = [os.path.join(ROOT, "decks"), os.path.join(ROOT, "decks-perso")]
CACHE = {}          # url -> (content-type, octets) : une image n'est téléchargée qu'une fois par session
CACHE_MAX = 40


def deck_dir(deck):
    """Dossier d'un deck, dans decks/ ou decks-perso/ (decks/ par défaut s'il n'existe pas)."""
    for base in DECK_DIRS:
        if os.path.isfile(os.path.join(base, deck, "deck.yml")):
            return os.path.join(base, deck)
    return os.path.join(DECK_DIRS[0], deck)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def translate_path(self, path):
        """/decks/<deck>/… : cherche aussi le deck dans decks-perso/."""
        full = super().translate_path(path)
        parts = os.path.relpath(full, ROOT).split(os.sep)
        if len(parts) > 2 and parts[0] == "decks":
            return os.path.join(deck_dir(parts[1]), *parts[2:])
        return full

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/proxy":
            return self.proxy(urllib.parse.parse_qs(parsed.query).get("url", [""])[0])
        if parsed.path == "/api/decks":
            return self.api_decks()
        if parsed.path == "/api/zip":
            return self.api_zip(urllib.parse.parse_qs(parsed.query))
        return super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/export":
            return self.api_export(urllib.parse.parse_qs(parsed.query))
        if parsed.path == "/api/save":
            return self.api_save(urllib.parse.parse_qs(parsed.query))
        return self.fail(404, "Inconnu")

    @staticmethod
    def safe(name):
        """Un seul composant de chemin, sans .. ni séparateur."""
        return bool(name) and re.fullmatch(r"[A-Za-z0-9_][A-Za-z0-9_.-]*", name) is not None and ".." not in name

    def api_export(self, q):
        """Écrit un PNG dans decks/<deck>/<perso>/export/<name> (écrase s'il existe)."""
        deck, perso, name = (q.get(k, [""])[0] for k in ("deck", "perso", "name"))
        if not (self.safe(deck) and (not perso or self.safe(perso)) and self.safe(name) and name.lower().endswith(".png")):
            return self.fail(400, "Paramètres invalides")
        # sans perso : PNG du deck (dos des cartes) dans decks/<deck>/export/
        pdir = os.path.join(deck_dir(deck), perso) if perso else deck_dir(deck)
        if not os.path.isfile(os.path.join(pdir, "perso.yml" if perso else "deck.yml")):
            return self.fail(404, "Perso introuvable")
        size = int(self.headers.get("Content-Length") or 0)
        if size <= 0 or size > MAX_BYTES:
            return self.fail(413, "Taille invalide")
        data = self.rfile.read(size)
        if not data.startswith(b"\x89PNG"):
            return self.fail(415, "PNG attendu")
        os.makedirs(os.path.join(pdir, "export"), exist_ok=True)
        with open(os.path.join(pdir, "export", name), "wb") as f:
            f.write(data)
        self.fail(200, "ok")

    def api_save(self, q):
        """Enregistre un fichier d'un perso : decks/<deck>/<perso>/<path> (écrase).
        path = perso.yml, actions.yml, une image du dossier, ou actions/<image>. Crée le dossier du perso au besoin."""
        deck, perso, path = (q.get(k, [""])[0] for k in ("deck", "perso", "path"))
        parts = path.split("/")
        ok_path = (len(parts) == 1 or (len(parts) == 2 and parts[0] == "actions")) and all(self.safe(x) for x in parts)
        is_yaml = path in ("perso.yml", "actions.yml")
        is_img = bool(re.search(r"\.(png|jpe?g|webp|gif|svg|avif)$", path, re.I))
        if not (self.safe(deck) and self.safe(perso) and ok_path and (is_yaml or is_img)):
            return self.fail(400, "Paramètres invalides")
        ddir = deck_dir(deck)
        if not os.path.isfile(os.path.join(ddir, "deck.yml")):
            return self.fail(404, "Deck introuvable")
        size = int(self.headers.get("Content-Length") or 0)
        if size < 0 or size > MAX_BYTES:
            return self.fail(413, "Taille invalide")
        data = self.rfile.read(size)
        target = os.path.join(ddir, perso, *parts)
        os.makedirs(os.path.dirname(target), exist_ok=True)
        with open(target, "wb") as f:
            f.write(data)
        self.fail(200, "ok")

    def api_zip(self, q):
        """ZIP des PNG exportés d'un deck (ou d'un seul perso) : <perso>/<fichier>.png."""
        deck, perso = q.get("deck", [""])[0], q.get("perso", [""])[0]
        if not self.safe(deck) or (perso and not self.safe(perso)):
            return self.fail(400, "Paramètres invalides")
        ddir = deck_dir(deck)
        if not os.path.isdir(ddir):
            return self.fail(404, "Deck introuvable")
        buf, n = io.BytesIO(), 0
        with zipfile.ZipFile(buf, "w", zipfile.ZIP_STORED) as z:  # PNG déjà compressés
            if not perso and os.path.isdir(os.path.join(ddir, "export")):   # dos des cartes
                for f in sorted(os.listdir(os.path.join(ddir, "export"))):
                    if f.lower().endswith(".png"):
                        z.write(os.path.join(ddir, "export", f), f)
                        n += 1
            for p in sorted([perso] if perso else os.listdir(ddir)):
                if p == "export":
                    continue
                ex = os.path.join(ddir, p, "export")
                if not os.path.isdir(ex):
                    continue
                for f in sorted(os.listdir(ex)):
                    if f.lower().endswith(".png"):
                        z.write(os.path.join(ex, f), f"{p}/{f}")
                        n += 1
        if not n:
            return self.fail(404, "Aucun PNG exporté : lance d'abord l'export.")
        body = buf.getvalue()
        fname = f"{deck}-{perso}.zip" if perso else f"{deck}.zip"
        self.send_response(200)
        self.send_header("Content-Type", "application/zip")
        self.send_header("Content-Disposition", f'attachment; filename="{fname}"')
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def api_decks(self):
        """Liste les deck.yml de decks/ et decks-perso/ et leurs persos (dossiers avec perso.yml). Le YAML est renvoyé brut."""
        out = []
        ids = {d for base in DECK_DIRS if os.path.isdir(base) for d in os.listdir(base)}
        for d in sorted(ids):
            dp = deck_dir(d)
            if not os.path.isfile(os.path.join(dp, "deck.yml")):
                continue
            read = lambda p: open(p, encoding="utf-8").read() if os.path.isfile(p) else ""
            persos = []
            for p in sorted(os.listdir(dp)):
                pp = os.path.join(dp, p)
                if os.path.isfile(os.path.join(pp, "perso.yml")):
                    files = [f for f in os.listdir(pp) if os.path.isfile(os.path.join(pp, f))]
                    ad = os.path.join(pp, "actions")
                    if os.path.isdir(ad):
                        files += ["actions/" + f for f in os.listdir(ad)]
                    persos.append({"id": p, "perso": read(os.path.join(pp, "perso.yml")),
                                   "actions": read(os.path.join(pp, "actions.yml")), "files": sorted(files)})
            out.append({"id": d, "deck": read(os.path.join(dp, "deck.yml")), "persos": persos})
        body = json.dumps({"decks": out}, ensure_ascii=False).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        """Fichiers du site : le navigateur vérifie toujours s'ils ont changé (sinon il mélange anciens scripts et nouvelles pages)."""
        if not any(h.lower().startswith(b"cache-control") for h in getattr(self, "_headers_buffer", [])):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def fail(self, code, msg):
        body = msg.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def proxy(self, url):
        if not url.lower().startswith(("http://", "https://")):
            return self.fail(400, "URL http(s) attendue")
        if url in CACHE:
            return self.send_image(*CACHE[url])
        try:
            req = urllib.request.Request(url, headers={
                "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) TagTeamCardGenerator/1.0",
                "Accept": "image/*,*/*;q=0.8",
            })
            with urllib.request.urlopen(req, timeout=20) as r:
                ctype = (r.headers.get("Content-Type") or "").split(";")[0].strip().lower()
                data = r.read(MAX_BYTES + 1)
        except Exception as e:  # réseau, 404, 403…
            return self.fail(502, f"Téléchargement impossible : {e}")
        if len(data) > MAX_BYTES:
            return self.fail(413, "Image trop lourde (> 30 Mo)")
        if not ctype.startswith("image/"):
            return self.fail(415, f"Ce lien ne pointe pas vers une image ({ctype or 'type inconnu'})")
        if len(CACHE) >= CACHE_MAX:
            CACHE.pop(next(iter(CACHE)))
        CACHE[url] = (ctype, data)
        self.send_image(ctype, data)

    def send_image(self, ctype, data):
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "max-age=86400")
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, fmt, *args):
        msg = fmt % args
        if "/proxy" in msg or " 5" in msg:
            sys.stderr.write(msg + "\n")


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True
    request_queue_size = 64  # une page demande beaucoup d'images d'un coup


if __name__ == "__main__":
    print(f"→ http://localhost:{PORT}   (Ctrl+C pour arrêter)")
    with Server(("127.0.0.1", PORT), Handler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
