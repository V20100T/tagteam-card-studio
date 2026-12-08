# TagTeam Card Generator

Crée tes propres persos et cartes action pour le jeu **Tag Team**, puis imprime-les.
Gratuit, dans le navigateur, sans compte ni installation.

**👉 https://v20100t.github.io/tagteam-card-studio/**

Projet de fan, non officiel, **100 % vibe codé** : le code a été écrit par une IA, à coups de demandes en français.

## Ce qu'on peut faire

- Parcourir les decks fournis et les copier pour en faire sa version.
- Créer des cartes perso (80 × 154 mm) et leurs cartes action (63 × 88 mm), avec 20 thèmes.
- Exporter en PNG, 300 ou 600 dpi : cartes, dos, cartes de sélection et jetons.
- Ajouter des notes et des sources à un deck ou à un perso (`notes.md`).
- Partager un deck en ZIP. Pour en importer un : **📥 Importer un ZIP** sur l'accueil, sans le décompresser. Il reste dans ton navigateur et n'est envoyé nulle part.

## Forke et fais écrire ton deck par ton IA

1. [Forke le projet](https://github.com/V20100T/tagteam-card-studio/fork), puis clone ton fork.
2. Ouvre le dossier avec ton IA (Claude Code, Codex, Cursor…) et demande par exemple :
   > Lis GUIDE-IA.md, puis crée dans decks-perso/ un deck « Brigade de cuisine » de 6 persos, avec une mécanique propre à chacun et des cartes drôles.
3. Lance le site chez toi (ci-dessous), retouche les cartes et exporte-les.

`decks-perso/` est ignoré par git : tes decks restent chez toi. Pour publier un deck original avec ton fork, mets-le dans `decks/`.

Pour mettre ton fork en ligne : **Settings → Pages → Source : GitHub Actions**, active les workflows dans l'onglet **Actions**, puis pousse sur `main`.

## En local

Il faut seulement Python 3, sans dépendance ni build :

```sh
python3 serve.py
```

Puis ouvre http://localhost:8642, de préférence avec Chromium, Chrome ou Edge.

## Documentation

- [Aide](https://v20100t.github.io/tagteam-card-studio/aide.html) : règles en bref, éditeurs, icônes, thèmes, FAQ
- [GUIDE-IA.md](GUIDE-IA.md) : le mode d'emploi à donner à une IA
- [SPECS.md](SPECS.md) : formats des fichiers et décisions
- [CLAUDE.md](CLAUDE.md) : consignes pour faire évoluer le code avec une IA

## Merci

Bravo et merci à **Gricha German** et **Corentin Lebrat**, les auteurs de Tag Team, à **Xavier « Naïade » Gueniffey Durin** pour ses illustrations et au **Scorpion Masqué** pour l'édition.
Il faut le vrai jeu pour jouer : [site officiel](https://www.scorpionmasque.com/fr/tag-team).

Ce projet n'a aucun lien avec eux et ne reprend ni les persos, ni les textes, ni les illustrations du jeu.
Outils embarqués : [Pico CSS](https://picocss.com), [js-yaml](https://github.com/nodeca/js-yaml), [html-to-image](https://github.com/bubkoo/html-to-image).
