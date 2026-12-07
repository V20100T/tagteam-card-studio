#!/bin/sh
# Lance l'éditeur sur http://localhost:8642 (lecture/écriture du dossier persos/ + images du web via /proxy)
cd "$(dirname "$0")" && exec python3 serve.py
