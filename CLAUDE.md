# TagTeam Card Generator — guide pour l'IA

Générateur de cartes à jouer (cartes **Personnage** et **Action**) en HTML/CSS/JS pur, sans build ni Node.
Référence complète des formats et des décisions : **[SPECS.md](SPECS.md)**. Lis-le avant toute modification.
Aide pour les humains : [aide.html](aide.html) (dont les règles du jeu Tag Team, § « Le jeu »).
Guide autonome pour n'importe quelle IA qui crée un deck : **[GUIDE-IA.md](GUIDE-IA.md)**. Le tenir à jour avec ce fichier.

## Rôle de l'IA
1. **Produire des cartes à la chaîne** en écrivant des fichiers YAML. L'utilisateur les ouvre dans l'éditeur, les valide et exporte les PNG lui-même. Il n'y a **pas** de rendu en ligne de commande, c'est voulu.
2. **Faire évoluer l'outil** (moteur, éditeurs) en gardant un seul moteur de rendu pour l'aperçu et l'export.

## Arborescence
```
serve.py                serveur local (port 8642) + /proxy?url= pour les images du web
index.html              accueil (decks, présentation, IA, remerciements) → js/home.js, css/home.css, Pico CSS (vendor/)
perso.html              éditeur carte perso      → js/editor.js
actions.html            éditeur cartes action    → js/action-editor.js
aide.html               aide humaine
js/nav.js               menu et pied de page communs (à modifier ici, pas dans les pages)
css/site.css            style du menu + adaptation tablette / mobile
js/deck-data.js         lecture de tous les decks, création et import (accueil + visionneuse)
js/notes.js             notes.md → HTML (Markdown simple, HTML échappé)
js/renderer.js          rendu carte perso (TT.renderCard, TT.CARD = 800×1540 px = 80×154 mm)
js/action-renderer.js   rendu carte action (TT.renderAction, TT.ACTION = 630×880 px = 63×88 mm)
js/game-icons.js        icônes de jeu + grammaire des lignes + texte enrichi
js/icons.js             icônes SVG intégrées (TT.ICONS)
js/themes.js            20 thèmes + polices Google (TT.THEMES)
js/export.js            export PNG (html-to-image, polices embarquées)
js/storage.js           stockage : dossier du disque (File System Access API), « Mes decks » (IndexedDB), decks fournis (lecture seule)
js/extras.js            Carte de Sélection (TT.renderSelection), dos (TT.renderBack, deck.yml dos:), planche de jetons (TT.renderTokens, perso.yml jetons:)
js/zip.js               ZIP dans le navigateur (export PNG sans serveur, sauvegarde / import de « Mes decks »)
tools/build-index.py    génère decks/index.json pour la version en ligne (non versionné)
config/types.yml        types de cartes action (outil uniquement, pas affichés sur la carte)
deck.html               visionneuse des decks (via /api/decks) + export PNG en masse (/api/export, écrase) et ZIP (/api/zip)
decks-perso/                        decks personnels, même structure (ignoré par git, dépôt privé séparé)
decks/<deck>/deck.yml               un deck = un univers (nom, description, thème proposé)
decks/<deck>/<id>/perso.yml         un perso
decks/<deck>/<id>/actions.yml       ses cartes action
decks/<deck>/notes.md, <id>/notes.md   notes et sources, facultatif (épisodes, vrais faits, liens), voir GUIDE-IA.md § 6
decks/<deck>/<id>/*.png             images du perso (fond, logo, icônes) ; actions/*.png = illustrations des actions
decks/<deck>/<id>/export/           PNG exportés par l'utilisateur (ne pas écrire dedans ; versionnés dans git)
```

## Deux modes, un seul code (TT.MODE, défini dans js/icons.js)
- **local** (localhost, avec `serve.py`) : proxy d'images, `/api/decks`, export PNG écrit dans `export/`, et les decks de `decks/` sont **modifiables** directement (`POST /api/save`), sans connecter de dossier.
- **statique** (en ligne, **aucun serveur**, choix de l'utilisateur pour la sécurité) : decks fournis lus dans `decks/index.json`, images du web affichées en direct (sans proxy : l'export peut les perdre si le site l'interdit), export PNG = ZIP téléchargé, « Mes decks » dans le navigateur avec sauvegarde / import ZIP.
- Forcer un mode pour tester : `?mode=statique` ou `?mode=local`. Test sans écran : Chromium `--headless=new` (l'ancien headless bloque IndexedDB).
- Copier : un perso (⧉ dans l'éditeur ou la visionneuse, avec cartes action et images), une carte (⧉ dans l'éditeur d'actions), un deck fourni → « Mes decks ».

## Règles
- **Pico CSS seulement sur l'accueil**, dans des blocs `.pico` ; jamais de carte dans un bloc `.pico` (il restylerait ses images et textes). Le menu reste visible en entier, sans rien à déplier, et le bouton retour `#lnk-back` est toujours le premier à gauche.
- **Jamais d'image dans un YAML**, ni en base64 : seulement des chemins relatifs au dossier du perso, **ou une URL `https://…`** (affichée et exportée via le proxy `/proxy` de `serve.py`). Une URL peut disparaître : dans l'éditeur, le bouton 🌐 télécharge l'image dans le dossier et garde l'adresse d'origine dans `fond.source`.
- `<id>` du dossier = nom du perso en minuscules, sans accents, mots séparés par des tirets (`soeur-ombrelune`).
- **Jamais de reprise du jeu Tag Team** : ni ses persos, ni ses noms, logos, textes ou illustrations. Les images d'exemple servent seulement de référence de mise en page.
- Decks **fan-made** (DBZ, Naruto…) : usage personnel. On peut reprendre les noms et l'univers des persos, mais les mécaniques et les textes de cartes sont à inventer. Les illustrations sont fournies par l'utilisateur.
- Textes en **français**, ton de jeu de société. Vocabulaire : « Attaquez », « Bloquez », « Partenaire », « Adversaire », « Points de vie », « Cube de Puissance ».
- Ne pas modifier `perso.yml` depuis l'éditeur d'actions (il le lit seulement).
- Vérifier le rendu après une modification du moteur. Lancer `python3 serve.py` à la racine (port 8642), puis :
  `chromium --headless --disable-gpu --hide-scrollbars --window-size=1700,1100 --virtual-time-budget=8000 --screenshot=$HOME/snap/chromium/common/tt/x.png "http://127.0.0.1:8642/actions.html?deck=<deck>&perso=<id>&carte=0"`
  (Chromium est un snap : écrire les captures sous `$HOME/snap/chromium/common/`. Arrêter le serveur ensuite par son PID, pas avec `pkill -f`, qui tue aussi le shell courant. Si le port est pris, chercher le PID avec `ss -ltnp | grep 8642`.)

## Créer un deck : `decks/<deck>/deck.yml`
```yaml
nom: Naruto
description: Deck fan-made, usage personnel.
theme: sable        # thème proposé aux nouveaux persos du deck
```
Option `icones:` : icônes communes à tout le deck, héritées par ses persos (ex. DBZ : `ki`, `senzu`, `boule`).
Decks fournis (publics, dans `decks/`) : `exemple` (démo) et `famille-apero` (6 persos, exemple complet avec duos, némésis et jetons ; crédits des images dans son CREDITS.md).
**Decks personnels : dans `decks-perso/`**, même format. Ce dossier est ignoré par ce dépôt public et a son propre dépôt git privé. Tout nouveau deck va là, sauf demande explicite ; ne jamais l'ajouter au dépôt public (pas de `git add -f`). Lire `decks-perso/CLAUDE.md` s'il existe.
`serve.py` réunit les deux dossiers : `decks-perso/<deck>/` est servi sous `/decks/<deck>/`.
Après avoir écrit des fichiers, vérifier `deck.html` : le badge de cohérence doit être ⛔-free (seules les illustrations manquantes sont attendues).

## Créer un perso : `decks/<deck>/<id>/perso.yml`
```yaml
nom: Brakka
theme: braise                 # id de js/themes.js
logo: rune                    # icône intégrée, icône du perso ou fichier (logo.png)
puissance: 3                  # hexagone violet en haut à droite
complexite: 2                 # 0–5
type1: Dégâts élevés          # style
type2: Métamorphose           # précision
pistes:
  - pv: 12                    # 1–25
    fin: ko                   # ou [ko, ko, "+1"]
    speciales:
      - {pv: 6, type: xp, valeur: 1}
      - {pv: 3, type: stop}
pouvoir: {modele: chaine, cases: 9, icone: rage, sommet: "+3"}   # optionnel : chaine | roue | grille
# une icône par case : pouvoir: {modele: chaine, icones: [lune-nouvelle, lune-croissant, lune-demi, lune-gibbeuse, lune-pleine], sommet: "+5"}
icones:                       # icônes propres au perso, utilisables partout
  rage: {icone: patte, couleur: "#b3261e"}
```
**Forme** (transformation, ex. Ōzaru) : un perso à part avec `formeDe: <id du perso de base>`. Il utilise les cartes action du perso de base, sans `actions.yml`.

**Images du web** : `fond: {image: "https://…"}` directement. Pour un wiki fandom, l'API (`/api.php?action=query&prop=pageimages&piprop=original&titles=…` ou `generator=search`) donne l'image d'une page. Le CDN du wiki refuse les téléchargements par script (403) : ne pas forcer, mettre l'URL, le navigateur l'affiche en direct (repli automatique quand le proxy échoue). L'utilisateur la télécharge avec 🌐 si besoin. Éviter les `.gif` (animés, trop lourds). Carte perso : si l'image est plus haute que la carte (hauteur × 800 / largeur > 1540), mettre `dy: (hauteur_calée − 1540) / 2 − 20` pour montrer la tête plutôt que le milieu.

Champs optionnels : `police`, `couleurs` (surcharge du thème : fond, cartouche, filet, nom, contourNom, footer, footerTexte, jeton, jetonBord, encadre), `ornement`, `logoCadre`, `objet`, `fond`, `ancrage`, `boucle`, `portrait`. Le détail est dans SPECS.md, § 7.

**Thèmes** : braise, azur, jade, nuit, orchidee, sylve, ocean, sable, acier, ambre, givre, neon, poison, aube, cendre, corail, tonnerre, western, royal, arcane.
**Icônes intégrées** : main, patte, bouclier, epee, coeur, crane, feuille, flamme, fantome, eclair, etoile, soleil, lune, oeil, couronne, goutte, poing, rune, lotus, croc, tourbillon, lune-nouvelle, lune-croissant, lune-demi, lune-gibbeuse, lune-pleine, haricot, boule, plus, fleche.

## Créer des cartes action : `decks/<deck>/<id>/actions.yml`
```yaml
cartes:
  - titre: Peau de pierre
    principale: true          # 1 carte principale par perso (cadre noir + étoile)
    exemplaires: 2            # badge x2
    type: defense             # id de config/types.yml
    hauteurImage: 330         # optionnel, 200–560 : agrandit l'illustration et baisse le bandeau (cartes à peu de texte)
    actions: ["{defense}", "{ok} : {pv+x}"]   # 0 à 2 lignes, séparées par un pointillé
    texte: |
      • **Bloquez** {defense} les **Attaques** de vos **Adversaires**.
      • **Blocage réussi** {ok} : récupérez autant de **Points de vie** {pv} que la **Puissance** {xp} des Attaques bloquées.
```
**Grammaire d'une ligne** : `{code}` = icône · `:` = alors · `→` (ou `->`) = vers une cible · `|` = deux colonnes · un mot en capitales = libellé (`ENSUITE`).
**Codes d'icônes** : `attaque defense ok rate partenaire adversaire retourner perso`, `xp+N` / `xp+x` (hexagone violet), `pv+N` / `pv+x` (losange vert), `deg+N` (goutte rouge, dégâts directs), `xp`, `pv` et `deg` sans valeur pour les petites icônes dans le texte, plus les icônes du perso (`icones:`) et les icônes intégrées.
**Texte** : `**gras**`, `{code}` pour une icône dans la phrase, lignes qui commencent par `• ` = puces. Rester court : l'encadré réduit sa police s'il déborde, au détriment de la lisibilité. Viser 3 lignes de puces maximum.

## Règles du jeu à respecter dans les cartes (détail : GUIDE-IA.md § 2)
- Combat simultané : chaque joueur retourne la carte du dessus de son Fight deck ; le perso de la carte est **actif**, l'autre est son **Partenaire**. Les 2 persos partagent un seul deck, programmé par le joueur (il insère 1 carte par round, sans changer l'ordre).
- Attaque = la **Puissance au début du tour** de l'attaquant. `{attaque} {xp+N}` = Attaquez **puis** gagnez N Cubes (N = 1 ou 2). Gros coup : `{attaque} {deg+N}` = dégâts directs, non bloquables.
- Blocage = annule toutes les Attaques adverses du tour. `{rate}` après `{adversaire}` = carte adverse **annulée ce tour**.
- **Interdit** : « passe son prochain tour », « au tour suivant », « jusqu'à votre prochain tour », « sa prochaine Attaque échoue ». Un effet durable passe par une jauge, un jeton ou une forme.
- Un KO = la partie est perdue pour ce joueur.
- **Partenaire / duo** : pas d'obligation de cartes coop. Bonus de **duo** seulement pour les couples célèbres (1 ou 2 cartes, ajout sans toucher au reste) : `duo: {avec: Piccolo, persos: [piccolo], texte: "{xp+1} → {partenaire}"}`, petite ligne sous le texte de la carte. `nemesis: true` = bonus si l'**Adversaire** actif est ce perso (« Némésis X »).

## Équilibrage (repères pour générer un deck)
- Un deck de départ fait environ 10 cartes physiques : 1 principale plus des cartes en x1, x2, x3. On peut en créer davantage.
- Adapter la répartition des types au profil du perso (`type1` / `type2`) :
  - un perso **Soutien** a beaucoup de `soin`, `soutien` et `defense` ciblant `{partenaire}` ;
  - un perso **Dégâts élevés** a beaucoup d'`attaque` et de `puissance` ;
  - un perso **Contrôle** a des cartes `controle` qui ciblent `{adversaire}`.
- La carte principale porte la mécanique signature du perso (souvent liée à son `pouvoir` ou à ses `icones`).
- L'éditeur d'actions affiche le **profil du deck** : vérifier qu'il colle au type du perso.
