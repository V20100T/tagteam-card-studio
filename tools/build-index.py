#!/usr/bin/env python3
"""Génère decks/index.json pour la version en ligne (hébergement statique, sans serveur).

Même contenu que /api/decks de serve.py : la liste des decks, leurs persos, le YAML brut et la liste des fichiers.
À lancer avant chaque mise en ligne (commande de build de l'hébergeur) :  python3 tools/build-index.py
En local, inutile : serve.py répond directement à /api/decks.
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = os.path.join(ROOT, "decks")


def read(p):
    return open(p, encoding="utf-8").read() if os.path.isfile(p) else ""


def main():
    out = []
    for d in sorted(os.listdir(BASE)) if os.path.isdir(BASE) else []:
        dp = os.path.join(BASE, d)
        if not os.path.isfile(os.path.join(dp, "deck.yml")):
            continue
        persos = []
        for p in sorted(os.listdir(dp)):
            pp = os.path.join(dp, p)
            if not os.path.isfile(os.path.join(pp, "perso.yml")):
                continue
            files = [f for f in os.listdir(pp) if os.path.isfile(os.path.join(pp, f))]
            ad = os.path.join(pp, "actions")
            if os.path.isdir(ad):
                files += ["actions/" + f for f in os.listdir(ad)]
            persos.append({"id": p, "perso": read(os.path.join(pp, "perso.yml")),
                           "actions": read(os.path.join(pp, "actions.yml")), "files": sorted(files)})
        out.append({"id": d, "deck": read(os.path.join(dp, "deck.yml")), "persos": persos})
    path = os.path.join(BASE, "index.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump({"decks": out}, f, ensure_ascii=False)
    print(f"{path} : {len(out)} deck(s), {sum(len(d['persos']) for d in out)} perso(s)")


if __name__ == "__main__":
    main()
