# TagTeam Card Generator — Spécifications (v0.1, brouillon)

Moteur de génération de cartes en **HTML / CSS / JS pur** (sans Node ni build) :
- **en UX** dans le navigateur (formulaire + aperçu live + export PNG) ;
- **production en série** : l'IA écrit les fichiers YAML (`perso.yml`, `actions.yml`), l'utilisateur les ouvre, valide et exporte.

Le **même moteur de rendu** sert à l'aperçu et à l'export : une carte = un objet YAML → un DOM HTML/CSS → une image.

> Aide : [aide.html](aide.html) pour les humains · [CLAUDE.md](CLAUDE.md) pour l'IA (règles et recettes pour générer des cartes).

Deux familles de cartes : **Personnage** (phase 1) et **Action** (phase 2).

---

## 1. Architecture des données

Le personnage est une entité **réutilisée** : ses cartes Action reprennent son thème couleur, sa typo et son logo (cf. exemples « Poing Massif » / « Riposte Vicieuse »).

```
personnage (thème)          carte perso            cartes action (phase 2)
├─ id, nom                  ├─ réf. personnage      ├─ réf. personnage
├─ couleurs                 ├─ illustration         ├─ titre, illustration
├─ police du nom            ├─ puissance            ├─ quantité (x2, x3)
└─ logo                     ├─ objet (optionnel)    └─ effets / texte
                            ├─ pistes de vie [1..n]
                            ├─ piste secondaire (opt.)
                            └─ footer
```

### Thème du personnage
| Champ | Exemple | Rôle |
|---|---|---|
| `primary` | rouge Bödvar | fond de carte, cartouche |
| `secondary` | brun foncé | bord du cartouche, footer |
| `nameColor` / `nameStroke` | beige / contour sombre | texte du nom |
| `nameFont` | police déco (gothique Mordred, serif Wong…) | nom (carte perso + cartes action) |
| `logo` | SVG/PNG | emblème haut gauche |

---

## 2. Anatomie de la carte Personnage

Format **vertical allongé** (ratio ≈ 1 : 1,9, coins arrondis). Illustration **plein cadre** derrière tous les éléments.

```
┌──────────────────────────┐
│[logo]        [objet][⬢ 3]│  ← en-tête
│                     ◇19  │
│  (piste           ◇18    │
│   secondaire        ◇17  │
│   optionnelle)    ◇16    │  ← piste de vie en zigzag
│        ILLUSTRATION ◇..  │
│                   ◇1     │
│                     ◆KO  │
├──────────────────────────┤
│        NOM DU PERSO       │  ← cartouche (thème + typo)
├────────┬────────┬────────┤
│ ●●○○○  │ Type 1 │ Type 2 │  ← footer 3 colonnes
│COMPLEX.│ (gras) │        │
└──────────────────────────┘
```

### 2.1 En-tête
- **Haut gauche — logo** : emblème du personnage, nu ou dans un petit badge carré.
- **Haut droite — puissance** : **hexagone** violet/indigo avec chiffre blanc (0 à 3 dans les exemples). Variable `power`.
- **À gauche de la puissance — objet (optionnel)** : jeton rond avec icône + éventuel chiffre (ex. Wong Fei-Hung : rond bleu « 2 »). Variable `item` (null si absent).

### 2.2 Piste de vie (côté droit)
- Tuiles **losanges 3D isométriques vertes**, numérotées, disposées en **zigzag sur 2 colonnes** (une colonne décalée par rapport à l'autre).
- Ordre **décroissant** : PV max en haut → 1 → **KO**.
- La tuile **PV max** est **plus claire** (blanc/vert pâle à bord vert) : elle marque la valeur de départ.
- Tuile **KO** : losange **noir/gris foncé**, texte blanc.
- La couleur verte est **commune à tous les persos** (ne suit pas le thème).
- Le nombre de tuiles est généré depuis `hpMax` ; la hauteur de la piste s'adapte (ou la taille des tuiles réduit) pour tenir dans la carte.

**Cases spéciales** (posées *sur* une tuile ou *en remplacement*) :
| Type | Visuel | Exemple |
|---|---|---|
| `xp` (+1, +3…) | petit badge violet « +1 » accroché à la tuile | Bödvar PV 6, Mordred… |
| `stop` | main | (à dessiner) |
| `ko` multiples | plusieurs tuiles KO | Maman Brijit : 2 KO |
| `loop` | flèche courbe qui renvoie vers une tuile plus haute | Maman Brijit : +1 puis retour à 5 (immortalité) |
| `custom` | icône propre au perso | à définir par perso |
| fin de piste ≠ KO | tuile sombre « +1 » à la place du KO | Le Petit Peuple |

### 2.3 Pistes multiples (cartes multi-personnages)
Ex. **Le Petit Peuple** : 3 pistes courtes côte à côte (5, 4, 5 PV).
- Chaque piste a en tête un **mini-portrait** dans un badge losange.
- Chaque piste a ses propres cases spéciales et sa propre fin (KO ou +1).
- Des badges « +1 » peuvent être **reliés** à une tuile par un petit connecteur.

### 2.4 Piste secondaire (optionnelle, côté gauche) — mécanique propre au perso
Constatée sur plusieurs cartes, toujours différente :
- **Bödvar** : chaîne verticale de jetons ronds rouges (pattes) reliés par flèches, « +3 » en haut (rage).
- **Jeanne** : roue circulaire de jetons avec flèches et badges +1.
- **Ching Shih** : grille de ronds rouges numérotés.
- **Le Petit Peuple** : piste fantômes 1 → 4 avec flèches.
- **Mordred, Wong, Maman Brijit** : aucune.

### 2.5 Cartouche du nom
- Bandeau **pleine largeur** couleur `primary`, filets haut/bas couleur `secondary`.
- Nom en **grand**, police dédiée, couleur + contour du thème ; peut avoir des **ornements** (✦ de chaque côté sur Le Petit Peuple).
- Taille auto-ajustée pour les noms longs (« Wong Fei-Hung », « Maman Brijit »).

### 2.6 Footer (3 colonnes séparées par des filets verticaux)
1. **Complexité** : 5 pastilles, *n* pleines, libellé « COMPLEXITÉ » en petites capitales.
2. **Type 1** (gras) : style — Soutien, Contrôle, Dégâts élevés, Montée en puissance, Protection, Tension…
3. **Type 2** (normal) : précision — Polyvalence, Riposte, Immortalité, Métamorphose, Persistance, Résistance…

Texte sur 1 ou 2 lignes. Fond plus sombre/clair que le thème.

---

## 3. Exemple de JSON (cible)

```json
{
  "character": "bodvar",
  "illustration": "img/bodvar.png",
  "power": 3,
  "item": null,
  "tracks": [
    {
      "hpMax": 11,
      "end": "ko",
      "specials": [{ "at": 6, "type": "xp", "value": 1 }]
    }
  ],
  "sideTrack": { "type": "chain", "tokens": 9, "icon": "paw", "topBadge": "+3" },
  "complexity": 2,
  "type1": "Dégâts élevés",
  "type2": "Métamorphose"
}
```

## 4. Ligne de commande (cible)

```
node cli/render.js cards/bodvar.json --out out/bodvar.png --dpi 300
node cli/render.js cards/*.json --out out/ --sheet A4   # planche d'impression
```
Rendu via navigateur headless (Puppeteer/Playwright) sur la **même page HTML** que l'UX.

---

## 5. Décisions (05/12/2026)
- **Formats** : carte Action = format Pokémon (63 × 88 mm). Carte Perso = plus grande (dimensions à fixer).
- **Impression** : planche A4 = la carte perso + ses cartes action. Dans l'éditeur, une seule carte affichée.
- **Pas de Puppeteer** : la carte se crée dans l'éditeur ; la config du perso est sauvegardée en **YAML** (un fichier par perso, lisible et éditable à la main ou par Claude).
- **Contenu du YAML perso** : XP/puissance de départ, PV, image de fond (+ cadrage), thème couleur, logo, wording type 1 / type 2, icône objet, pouvoir (piste de gauche, optionnelle).
- **Icônes** : dessinées en SVG par Claude, inspirées des exemples ; icônes spécifiques à un perso générées plus tard au besoin.
- **Polices** : liste de Google Fonts au choix dans l'éditeur, chargées à la demande.
- **Losanges 3D** refaits en CSS/SVG.
- **Pouvoir** (piste gauche) = jauge de chargement du pouvoir, modèles paramétrables, absent sur certains persos.
- **PV max** : 25.
- **Illustration** : déplacement, zoom, recadrage dans l'éditeur.
- **Univers** : créer ses propres persos (pas de reprise des persos/logos du jeu original).

- **Taille carte perso** : estimée d'après la photo (cartes action posées à côté) → **80 × 154 mm** (rapport 1:1,92). Réglable dans `TT.CARD` (js/renderer.js).

---

## 6. Utilisation (v1)

```
./serve.sh            # puis ouvrir http://localhost:8642 dans Chromium
```
1. **📁 Dossier decks** → choisir le dossier `decks/` (mémorisé ensuite), puis le deck dans la liste.
2. Choisir un perso dans la liste, ou **＋ Nouveau**.
3. Régler dans le formulaire (ou directement dans le YAML à droite).
4. Illustration : bouton, **Ctrl+V** ou glisser-déposer ; glisser = déplacer, molette = zoom, Maj+molette = rotation.
5. **💾 Enregistrer** → `decks/<deck>/<id>/perso.yml` + images. **🖼 Exporter PNG** → `decks/<deck>/<id>/export/carte-perso.png` (300 ou 600 dpi).

Aperçu d'un perso par URL : `http://localhost:8642/?deck=exemple&perso=brakka`

## 7. Référence YAML (carte perso)

```yaml
nom: Brakka                 # texte du cartouche
theme: braise               # un des 20 thèmes (js/themes.js)
police: Pirata One          # optionnel : Google Font, sinon celle du thème
couleurs: {cartouche: "#222"}  # optionnel : surcharge des couleurs du thème
ornement: ✦                 # optionnel : symbole de part et d'autre du nom
logo: rune                  # icône intégrée ou fichier (logo.png)
logoCadre: true             # logo dans un badge carré
puissance: 3                # hexagone violet (XP de départ)
objet: {icone: tourbillon, valeur: 2, couleur: "#2f74c0"}   # optionnel
fond: {image: fond.png, dx: 0, dy: 0, zoom: 1, rotation: 0}
complexite: 2               # 0 à 5 pastilles
type1: Dégâts élevés
type2: Métamorphose
ancrage: auto               # auto | haut | bas (auto : haut si 1 piste, bas si plusieurs)
pistes:                     # 1 piste = perso simple ; plusieurs = sous-persos
  - pv: 12                  # 1 à 25
    fin: ko                 # ou liste : [ko, ko, "+1"]
    boucle: 5               # optionnel : flèche de la dernière case vers le PV 5
    portrait: etoile        # optionnel : losange en tête de piste (icône ou image)
    decalage: {dx: 0, dy: 0}   # optionnel : ajustement fin
    speciales:
      - {pv: 6, type: xp, valeur: 1}           # badge +1
      - {pv: 3, type: stop}                    # main
      - {pv: 9, type: icone, icone: bouclier, remplace: true}   # icône sur la tuile
      # cote: gauche | droite (défaut : vers l'extérieur)
pouvoir:                    # optionnel : jauge de chargement à gauche
  modele: chaine            # chaine | roue | grille
  cases: 9
  icone: patte
  sommet: "+3"              # chaine : badge au-dessus
  sens: haut                # chaine : sens des flèches
  numeros: true             # chaine/roue : numéros au lieu de l'icône
  centre: soleil            # roue : icône centrale ;  rayon: 135
  colonnes: 5               # grille ; pas: 88
  bonus: {3: "+1"}          # badges sur certaines cases
  posX: 105                 # position (px, 10 px = 1 mm)
  posY: 230
```

Icônes intégrées : main, patte, bouclier, epee, coeur, crane, feuille, flamme, fantome, eclair, etoile, soleil, lune, oeil, couronne, goutte, poing, rune, lotus, croc, tourbillon, plus, fleche.

---

# PHASE 2 — Cartes Action (brouillon v0.1)

## A. Organisation
- **Page et script séparés** : `actions.html` + `js/action-editor.js`. Les modules communs restent partagés : `themes.js`, `icons.js`, `export.js`, `storage.js`. On ajoute `action-renderer.js`.
- **Même dossier que le perso** :
  ```
  decks/<deck>/<id>/
  ├─ perso.yml          ← thème, police, logo (lu par les 2 éditeurs)
  ├─ actions.yml        ← les cartes action du perso
  ├─ actions/*.png      ← illustrations des actions
  └─ export/
     ├─ carte-perso.png
     └─ action-01-<slug>.png …
  ```
- **Lien entre les 2 apps** :
  - bouton « Cartes action → » dans l'éditeur perso, qui ouvre `actions.html?perso=<id>` ;
  - bouton « ← Carte perso » dans l'éditeur action ;
  - l'éditeur action **lit** `perso.yml` (couleurs, police, logo, icônes du perso) sans le modifier. Si le perso change de thème, ses actions suivent automatiquement.
- **Bibliothèque d'icônes de jeu** partagée par tous les persos : `config/icones.yml`. On peut y ajouter des types et des icônes. Un perso peut aussi avoir ses propres icônes (jeton serpent, ours, rage…), déclarées dans son `perso.yml`.

## B. Anatomie (format Pokémon 63 × 88 mm → 630 × 880 px)

```
┌─────────────────────────┐  ← cadre couleur du thème (NOIR si carte principale)
│(logo)            (★)    │
│                  [x3]   │
│    ILLUSTRATION ~40 %   │
│                         │
├═════════════════════════┤
│     TITRE DE L'ACTION    │  ← bandeau (couleur cartouche, police du perso, 1–2 lignes)
├═════════════════════════┤
│   [ligne d'action 1]    │  ← zone claire : grosses icônes
│ ·  ·  ·  ·  ·  ·  ·  ·  │  ← séparateur pointillé
│   [ligne d'action 2]    │
│ ┌─────────────────────┐ │
│ │ • texte explicatif   │ │  ← encadré arrondi (couleur foncée du thème), texte blanc,
│ │   avec icônes 🛡 ⬢   │ │     mots en gras, puces, icônes dans le texte
│ └─────────────────────┘ │
└─────────────────────────┘
```

1. **Logo du perso** en haut à gauche, dans une pastille ronde claire.
2. **En haut à droite** :
   - une **étoile** (rond noir, étoile blanche) si c'est la carte **principale** ;
   - en dessous, un **badge « xN »** (petit carré sombre) qui donne le nombre d'exemplaires dans le deck.
3. **Illustration** sur toute la largeur, environ 40 % de la hauteur, avec les mêmes outils de cadrage que la carte perso.
4. **Bandeau du titre** : couleur `cartouche` du thème et police du nom. Il passe automatiquement sur 2 lignes si le titre est long (« Protection des innocents »).
5. **Zone d'actions** : 0, 1 ou 2 lignes, séparées par un **pointillé**.
   - Une ligne peut être coupée en **2 colonnes** par une barre verticale. Ça sert aux alternatives : « si serpent noir : attaque | si serpent blanc : +1 ».
   - Une carte sans ligne d'action est possible (« Bienvenue en Enfer ! » : texte seul).
6. **Encadré de texte** : arrondi, fond foncé du thème, texte blanc centré, **puces**, **gras** et **icônes dans le texte**.

**Carte principale** : 1 par deck, cadre **noir** et étoile. **Cartes normales** (9) : cadre de la couleur du thème.

## C. Icônes de jeu (dynamiques)

| Code | Visuel | Sens |
|---|---|---|
| `{xp+N}` | **hexagone violet** « +N » (même que la puissance de la carte perso) | gain de puissance / XP |
| `{pv+N}` | **losange vert 3D** « +N » (même que les tuiles de vie) | soin / gain de PV |
| `{attaque}` | rond rouge, éclat blanc | attaquer |
| `{defense}` | bouclier bleu | bloquer |
| `{ok}` | rond vert, coche | si l'action a réussi |
| `{rate}` | rond rouge, croix | si l'action a échoué |
| `{partenaire}` | silhouette **bleue** (+ flèche) | cible : mon partenaire |
| `{adversaire}` | silhouette **orange** (+ flèche) | cible : adversaire / partenaire adverse |
| `{retourner}` | jeton + flèche circulaire | retourner le jeton du perso |
| `{perso}` | logo du perso | référence au perso lui-même |
| `{xxx}` | icône déclarée par le perso (jeton serpent, ours, rage…) | propre au perso |

`N` peut valoir un nombre ou `x` (`{pv+x}`).

**Grammaire d'une ligne d'action**, en mots-clés composables plutôt qu'en liste fermée de cas :
- `{icône}` : grosse icône ;
- `:` : « alors » (condition : effet) ;
- `→` : flèche vers une cible ;
- `|` : sépare deux colonnes ;
- `ENSUITE` (ou tout autre texte en capitales) : petit libellé.

Exemples tirés des photos :
```yaml
- "{defense}"
- "{ok} : {pv+x}"                     # si blocage réussi → gagner x PV
- "{pv+2}   {pv+2} → {partenaire}"    # soigner soi + partenaire
- "{serpent-noir} : {attaque} | {serpent-blanc} : {xp+1}"
- "ENSUITE {retourner}"
```

## D. Types de carte (filtre et repère visuel)
`type:` au choix dans une liste configurable (`config/types.yml`) : attaque, défense, soin, puissance, contrôle, spécial… Chaque type a une icône et une couleur, qu'on peut modifier.

## E. YAML visé (`actions.yml`)

```yaml
cartes:
  - titre: Serpents jumeaux
    principale: true
    exemplaires: 3
    type: attaque
    fond: {image: actions/serpents.png, dx: 0, dy: 0, zoom: 1, rotation: 0}
    hauteurImage: 330          # optionnel, 200–560 px (10 px = 1 mm) : plus grand = bandeau du titre plus bas
    actions:
      - "{serpent-noir} : {attaque} | {serpent-blanc} : {xp+1}"
      - "ENSUITE {retourner}"
    texte: |
      • Si le **Serpent noir** {serpent-noir} est visible : **Attaquez** {attaque}.
      • Si le **Serpent blanc** {serpent-blanc} est visible : gagnez 1 **Cube de Puissance** {xp}.
      • **ENSUITE**, retournez le jeton Serpent {retourner}.
  - titre: Voleur d'âme
    exemplaires: 1
    type: defense
    actions: ["{defense}", "{ok} : {pv+x}"]
    texte: |
      • **Bloquez** {defense} les **Attaques** de vos **Adversaires**.
      • **Blocage réussi** {ok} : récupérez un nombre de **Points de vie** {pv} égal à la **Puissance** {xp} des Attaques bloquées.
```
Pas de contrôle sur le nombre de cartes : on peut en créer plus de 10 et composer son deck parmi ses préférées.

## F. Décisions (05/12/2026)
- **Types** : pas affichés sur la carte (seule la grosse icône compte). Ils servent à l'outil : profil du deck (répartition pondérée par les exemplaires, comparée au type 1 / type 2 du perso). Liste dans `config/types.yml`, modifiable.
- **Export** : case à cocher « 1 fichier par exemplaire ». Cochée, une carte x3 donne 3 PNG. Décochée, un seul PNG par carte. Fichiers dans `decks/<deck>/<id>/export/action-NN-<titre>.png`.
- **Encadré de texte** : sa couleur suit le thème (nouveau champ `encadre` dans les 20 thèmes, modifiable dans l'éditeur perso).
- **Icônes propres au perso** : déclarées dans `perso.yml` et gérées dans l'éditeur perso (section « Icônes du perso »). Utilisables partout : cases spéciales, pouvoir, portraits, lignes d'action, texte.
  ```yaml
  icones:
    rage: {icone: patte, couleur: "#b3261e"}       # icône intégrée + couleur
    serpent-noir: {icone: icone-serpent-noir.png}  # image du dossier du perso
  ```
- **Partenaire / adversaire** : carte bleue / orange avec silhouette générique, comme sur « Vision Divine ».
- **Images du web** : partout où on attend une image (fond, logo, icônes, portraits, illustrations d'action), on peut mettre une **URL `https://…`** dans le YAML. Elle passe par le proxy local de `serve.py` (`/proxy?url=`), ce qui évite le blocage CORS et permet l'export PNG. Dans les éditeurs, le bouton **🌐** télécharge l'image **dans le dossier du perso** (recommandé : une URL peut disparaître) et garde l'adresse d'origine dans `fond.source`. Le serveur garde en cache les 40 dernières images téléchargées (30 Mo max par image).
- **Lignes d'action** : éditeur à éléments déplaçables par glisser-déposer, avec une palette. Double-clic sur un élément pour changer sa valeur. Le texte brut de la ligne reste modifiable.

## G. Utilisation
- Depuis l'éditeur perso : **🃏 Cartes action →**, ou `http://localhost:8642/actions.html?perso=<id>`.
- **Enregistre le perso avant** de passer aux actions : l'éditeur action relit `perso.yml` sur le disque.
- Liste des cartes à gauche (＋, dupliquer, ↑↓, supprimer) et profil du deck. Carte au centre. Formulaire et `actions.yml` brut à droite.

---

# DECKS (05/12/2026)

Un **deck** regroupe les persos d'un même univers. Un « thème » au sens univers, à ne pas confondre avec le thème couleur d'une carte.

```
decks/
├─ exemple/                 persos originaux de démonstration
│  ├─ deck.yml
│  └─ brakka/  perso.yml · actions.yml · *.png · actions/ · export/
├─ dbz/ · jujutsu-kaisen/ · naruto/ · one-piece/ · shangri-la-frontier/   (decks fan-made, vides)
```

`deck.yml` :
```yaml
nom: Naruto
description: Deck fan-made, usage personnel.
theme: sable        # thème couleur proposé aux nouveaux persos du deck
```

- **Éditeurs** : liste des decks et liste des persos dans la barre du haut. On connecte le dossier `decks/` (et non plus `persos/`). Sans dossier connecté, la lecture passe par le serveur.
- **URL** : `perso.html?deck=<deck>&perso=<id>`, `actions.html?deck=<deck>&perso=<id>&carte=<n>`, `perso.html?deck=<deck>&nouveau=1` (les anciens liens `index.html?…` sont redirigés).
- **Visionneuse `deck.html`** (lecture seule, données via `GET /api/decks` de `serve.py`) :
  - un onglet par deck, avec la grille des cartes perso et une tuile « ＋ Nouveau perso » ;
  - clic sur un perso → sa carte et toutes ses cartes action, avec la répartition des types ;
  - boutons ✏️ vers l'éditeur perso, l'éditeur d'actions ou une carte précise ;
  - curseur de taille, bouton ↻ pour relire les fichiers ;
  - **export en masse** : 🖼 tout le deck, un perso (tuile ou page du perso). Rendu hors écran puis `POST /api/export?deck=&perso=&name=` (corps = PNG), qui écrit `decks/<deck>/<perso>/export/<name>` et **écrase** le fichier existant. Mêmes noms que les éditeurs (`carte-perso.png`, `action-NN-<titre>[-k].png`). Une forme n'exporte que sa carte perso. Un échec n'arrête pas le lot (détail dans la console) ;
  - **Lignes d'action trop larges** (beaucoup d'icônes) : `TT.fitAction` réduit les icônes de cette ligne seulement (jusqu'à 36 px) au lieu de la couper.
  - **⬇️ ZIP** : `GET /api/zip?deck=[&perso=]` renvoie les PNG déjà présents dans les `export/`, rangés `<perso>/<fichier>.png`.

## Ajouts (05/12/2026, suite)
- **Icônes du deck** : bloc `icones:` dans `deck.yml` (icônes intégrées + couleur, ou URL). Tous les persos du deck en héritent, et un perso peut en redéfinir une sous le même nom. Exemple DBZ : `{ki}`, `{senzu}`, `{boule}`.
- **Pouvoir : une icône par case** : `pouvoir.icones: [lune-nouvelle, lune-croissant, lune-demi, lune-gibbeuse, lune-pleine]` (case 1 = départ, en bas de la chaîne). Le nombre de cases suit la liste si `cases` est absent.
- **Nouvelles icônes intégrées** : lune-nouvelle, lune-croissant, lune-demi, lune-gibbeuse, lune-pleine, haricot, boule.
- **Vérification de cohérence** (`js/checks.js`, affichée dans `deck.html`) :
  - **⛔ erreurs** : icône inconnue, fichier image introuvable, plusieurs cartes principales, carte sans titre ou sans contenu, case spéciale au-delà des PV max ;
  - **🛠 à faire** : illustrations manquantes, pas de logo, pas de carte principale, aucune carte action, types 1/2 incomplets, type de carte inconnu ;
  - badge **✅ Complet** quand tout est bon.
- **🔎 Pinterest** (remplace Google Images) : `TT.imageSearchUrl(terms)`, lien de recherche pré-rempli (deck + perso + carte) dans les deux éditeurs, et sur chaque carte dans `deck.html`.
- **Formes** : `formeDe: <id>` dans `perso.yml` (ex. `vegeta-ozaru`) : carte perso d'une transformation, sans cartes action propres. La vérification ne réclame pas d'actions, et la visionneuse la place après le perso de base.
- **Images web refusées par le proxy** : si `/proxy` échoue, la carte affiche l'image en direct. L'export PNG peut alors l'omettre : télécharger l'image avec 🌐 dans l'éditeur.
- Nouvelles icônes intégrées : nuage, baton, robot, bonbon.

## Règles du jeu et cartes (05/12/2026, suite)
- Règles Tag Team résumées dans `aide.html#jeu`, règles d'écriture dans `aide.html#conception` et `GUIDE-IA.md`.
- **Nouvelle icône `{deg+N}`** (goutte rouge) : dégâts directs, ajoutés à l'Attaque, non bloquables. `{deg}` = petite icône.
- Toutes les cartes des decks ont été relues : « Attaquez avec +N Cubes » devient « Attaquez, puis gagnez N Cubes » (N ≤ 2) ou « et infligez N dégâts directs » (N ≥ 3) ; les effets sur plusieurs tours deviennent des annulations ou des pertes de Cubes dans le tour.
- Titre de carte action : une seule ligne jusqu'à 36 px, deux lignes ensuite. Les mesures attendent `document.fonts.ready`.

## Version en ligne et « Mes decks » (06/12/2026)
- **Un seul code, deux modes** (`TT.MODE`, `js/icons.js`) : `local` sur localhost avec `serve.py` (inchangé : proxy, `/api/decks`, export dans `export/`) ; `statique` partout ailleurs, **sans aucun serveur** (décision : rien à maintenir côté serveur, sécurité). Forçable par `?mode=statique|local`.
- **Decks du projet** : en local, **modifiables** sans connecter de dossier : `serve.py` écrit les fichiers (`POST /api/save?deck=&perso=&path=`, seulement `perso.yml`, `actions.yml` et les images du perso, serveur limité à 127.0.0.1). En ligne, lecture seule (hébergement statique : personne ne peut modifier les fichiers du site). Liste : `/api/decks` en local, sinon `decks/index.json` généré par `python3 tools/build-index.py` (commande de build de l'hébergeur ; fichier non versionné). Lecture seule.
- **Mes decks** : fichiers gardés dans le navigateur (IndexedDB, base `tt-card-generator`, magasin `files`, clé = `deck/perso/fichier`, valeur = Blob). Les images restent des fichiers à côté du YAML, jamais dans le YAML. À id égal, Mes decks l'emporte sur le dossier et les decks fournis.
  - `deck.html` : ＋ Deck, 📥 Importer (ZIP), 📋 Copier dans Mes decks (deck fourni, sous un nouveau nom), 💾 Sauvegarder en ZIP, 🗑 Supprimer. Onglets ★ en pointillés.
  - ZIP lu et écrit dans le navigateur (`js/zip.js`, sans dépendance ; lecture des ZIP compressés via `DecompressionStream`).
- **Dossier du disque** (Chromium) : toujours possible, en local comme en ligne.
- **Images du web en ligne** : affichées en direct, sans proxy. L'export PNG peut les perdre si le site interdit la copie : importer l'image en fichier (🌐 marche si le site l'autorise) ou utiliser l'outil en local.
- **Export PNG** : sur le disque seulement en local pour un deck fourni ; sinon un ZIP téléchargé.
- **Copier** : ⧉ Copier un perso (éditeur perso, ou tuile d'un deck de Mes decks) copie `perso.yml` (nouveau nom), `actions.yml` et toutes les images ; ⧉ Copier une carte dans l'éditeur d'actions (ajoutée juste après). Usage : garder un perso et en faire une variante, ou le même perso avec deux thèmes.

## Sélection, dos, jetons, duo (06/12/2026)
- **Carte de Sélection** (630 × 880, `js/extras.js`, `css/extras.css`) : générée depuis la carte perso (illustration calée en haut, logo, Puissance, total des PV, nom, complexité, types). Cadrage propre optionnel : `selection: {dx, dy, zoom}`. Pas pour les formes.
- **Dos** : par deck, `dos: {perso, action, icone, theme}` dans deck.yml (images du dossier du deck ou URL) ; sinon dos généré (dégradé du thème, motif et médaillon de l'icône du deck, nom, « Combattant » / « Action »).
- **Jetons** : `jetons: [{nom, faces: [a, b], nombre}]` dans perso.yml ; planche de jetons de 25 mm, recto et verso côte à côte. Ajoutés aux persos qui retournent un jeton (Double-Face, Joker, Hulk, Majin Bu, Brakka, Yuji, Link Ocarina).
- **Export** : « Exporter tout le deck » ajoute `dos-perso.png`, `dos-action.png` (dans `decks/<deck>/export/`, `POST /api/export` sans perso) ; chaque perso ajoute `selection.png` et `jetons.png`.
- **Duo** (carte action) : `duo: {avec, persos, texte}`, bandeau sur le bas de l'illustration ; `texte` = une ligne d'icônes. 28 bonus sur les couples évidents ; aucune autre partie des cartes modifiée.
- **Coop** : décision du 06/12 : beaucoup moins d'insistance, pas de quota de cartes coop, RELAIS abandonné.
- **Retouches (06/12)** : le bonus de duo est une ligne discrète **sous le texte** (plus de bandeau sur l'illustration). L'`objet` de la carte perso ajoute ses jetons à la planche (nombre = `valeur` si c'est un nombre, sinon 1 ; icône blanche sur la couleur de l'objet). Jetons simples : 2 par ligne.
- **Némésis** : `duo: {…, nemesis: true}` affiche « Némésis X : » ; le bonus vaut si l'Adversaire actif est ce perso (face-à-face).

## Site, menu et notes (08/12/2026)
- **Accueil** `index.html` : decks disponibles, explication, demandes à copier pour une IA, liens d'aide, remerciements. L'éditeur de carte perso est passé dans `perso.html`.
- **Menu commun** (`js/nav.js`, `css/site.css`) : mêmes entrées au même endroit sur toutes les pages, rien à déplier, y compris sur mobile. Decks, Carte perso et Cartes action gardent le deck et le perso en cours.
- **Retour** (`#lnk-back`) : premier bouton à gauche sous le menu. Éditeur → fiche du perso → deck → accueil.
- **Mobile et tablette** (≤ 1000 px) : éditeurs empilés, aperçu en haut.
- **Éditeur perso** : confirmation avant de quitter avec des modifications non enregistrées.
- **Notes** : `notes.md` facultatif par deck et par perso, affiché sous les cartes dans `deck.html`. Copié avec le deck, inclus dans le ZIP de sauvegarde. Pas d'édition dans l'outil. ⧉ Copier un perso ne copie pas ses notes.
