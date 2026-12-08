# Guide pour une IA : créer un deck TagTeam Card Generator

Ce guide se suffit à lui-même : donne-le à n'importe quelle IA (Claude, ChatGPT, Mistral…) avec ta demande,
par exemple « Crée un deck Pokémon de 8 persos ». L'IA écrit des fichiers YAML ; l'humain les ouvre dans
`deck.html` / l'éditeur (`perso.html`, `actions.html`), les valide, ajoute ou change les images et exporte les PNG.

Référence complète des champs : `SPECS.md`. Règles du jeu détaillées : `aide.html#jeu`.

---

## 1. Le jeu en 30 secondes (Tag Team, Le Scorpion Masqué)

- 2 joueurs. Chacun choisit **2 persos** (une équipe). Chaque perso a **10 cartes action** dont **1 carte de départ** (★).
- Le **Fight deck** de chaque joueur commence avec ses 2 cartes ★ (il choisit leur ordre). Les 18 autres cartes
  des deux persos sont **mélangées ensemble** en une pioche (Build deck).
- **Round** : 1) **Combat** : les deux joueurs retournent **en même temps** la carte du dessus de leur Fight deck et
  appliquent ses actions, carte après carte, jusqu'à la fin du deck. 2) **Construction** : chacun pioche 3 cartes,
  en garde **1** et l'insère **où il veut** dans son Fight deck, **sans changer l'ordre** des autres. Les 2 autres
  retournent sous la pioche.
- Le perso dont la carte est retournée est le **perso actif** ; l'autre est son **Partenaire** pour ce tour.
- **Attaque** = la cible perd autant de PV que la **Puissance** (cubes violets) de l'attaquant **au début du tour**.
- **Blocage** = annule **toutes** les Attaques adverses de ce tour (pas les dégâts directs).
- **Fin** : dès qu'un perso tombe **KO**, son joueur a perdu (double KO = égalité).
- Le joueur ne joue **aucune carte en main** : tout se joue à la **programmation** (quelle carte, à quelle place).

## 2. Ce que ça implique pour écrire des cartes

| À faire | À éviter |
|---|---|
| Effets **immédiats**, résolus pendant le tour de la carte | « passe son prochain tour », « au tour suivant », « jusqu'à votre prochain tour » |
| `{attaque}` seule : les dégâts viennent de la Puissance du perso | « Attaquez avec +3 Cubes » (les cubes gagnés ne comptent qu'au tour suivant) |
| `{attaque} {xp+2}` = Attaquez, **puis** gagnez 2 Cubes (permanent) | Des gains de Puissance énormes (+4, +5) : la Puissance s'accumule |
| `{attaque} {deg+3}` = Attaquez **et** 3 **dégâts directs** (ne se bloquent pas) | — |
| `{adversaire} {rate}` = **annulez** la carte adverse **de ce tour** | Annuler plusieurs tours |
| « Si l'Adversaire Attaque ce tour-ci, son Attaque est annulée » | « Sa prochaine Attaque échoue » |
| `{ok}` (réussi) après Attaque : non bloquée ; après Blocage : a bloqué au moins une Attaque | — |
| Effets persistants seulement via une **jauge** (pouvoir), un **jeton** ou une **forme** | Mémoire implicite (« depuis votre dernier tour ») |

**Partenaire** : une ou deux cartes peuvent servir le Partenaire (`{xp+1} → {partenaire}`, `{pv+2} → {partenaire}`),
sans obligation. **Bonus de duo**, seulement pour les couples célèbres de l'histoire (Gohan et Piccolo, Batman et Robin…),
sur 1 ou 2 cartes existantes, sans changer le reste de la carte :
`duo: {avec: Piccolo, persos: [piccolo], texte: "{xp+1} → {partenaire}"}` (le bonus s'ajoute si le Partenaire est ce perso).

## 3. Fichiers à écrire

```
decks/<deck>/deck.yml                 nom, description, thème proposé, icônes communes
decks/<deck>/PLAN.md                  liste des persos et de leurs cartes (mémoire du deck)
decks/<deck>/<id>/perso.yml           la carte perso
decks/<deck>/<id>/actions.yml         ses 10 cartes action
decks/<deck>/notes.md                 facultatif : notes et sources du deck
decks/<deck>/<id>/notes.md            facultatif : notes et sources du perso
```
`<id>` = nom en minuscules, sans accents, mots séparés par des tirets. **Jamais d'image dans un YAML** (ni base64) :
un chemin relatif (`fond.jpg`, `actions/x.png`) ou une URL `https://…`.

### deck.yml
```yaml
nom: Naruto
description: Deck fan-made, usage personnel.
theme: sable
icones:                      # optionnel : icônes communes à tous les persos du deck
  chakra: {icone: tourbillon, couleur: "#2a8be0"}
```

Option `dos: {perso: image, action: image, icone: nom, theme: id}` : dos des cartes (généré si absent).

### perso.yml
```yaml
nom: Brakka
theme: braise                # braise azur jade nuit orchidee sylve ocean sable acier ambre givre neon poison aube cendre corail tonnerre western royal arcane
logo: rune                   # icône intégrée, icône du perso, ou fichier
puissance: 2                 # Puissance (Cubes) de départ : 1 à 3 en général
complexite: 2                # 0 à 5
type1: Dégâts élevés         # style
type2: Métamorphose          # précision
pistes:
  - pv: 14                   # 10 à 22 ; plusieurs pistes possibles (trio : 3 petites pistes)
    fin: ko
    speciales:
      - {pv: 7, type: xp, valeur: 1}   # case qui donne 1 Cube quand le marqueur l'atteint
      - {pv: 3, type: stop}            # case qui arrête le marqueur
pouvoir: {modele: chaine, cases: 5, icone: rage, sommet: "+3"}   # jauge : chaine | roue | grille
icones:
  rage: {icone: flamme, couleur: "#b3261e"}
fond: {image: "https://…", dx: 0, dy: 0, zoom: 1, rotation: 0}
```
**Jetons** (planche à imprimer) : `jetons: [{nom: Pièce, faces: [face, pile], nombre: 1}]` pour un perso qui retourne un jeton.
Optionnel : `selection: {dx, dy, zoom}` (cadrage de la Carte de Sélection, générée automatiquement).
**Forme** (transformation définitive, ex. Ōzaru, Nightwing) : un perso à part avec `formeDe: <id de base>`,
sans `actions.yml` ; une carte du perso de base dit quand on la remplace.

### actions.yml
```yaml
cartes:
  - titre: Peau de pierre
    principale: true          # la carte de départ ★ : exactement 1 par perso, porte la mécanique signature
    exemplaires: 1            # x1 x2 x3 ; total = 10 par perso
    type: defense             # attaque defense soin puissance soutien controle special
    fond: {image: "https://…", dx: 0, dy: 0, zoom: 1, rotation: 0}
    actions: ["{defense}", "{ok} : {pv+x}"]   # 0 à 2 lignes d'icônes
    texte: |
      • **Bloquez** {defense} les **Attaques** de ce tour.
      • **Blocage réussi** {ok} : récupérez autant de **Points de vie** {pv} que la Puissance bloquée.
```
**Grammaire d'une ligne** : `{code}` icône · `:` alors · `→` vers une cible · `|` deux colonnes · MOT EN CAPITALES = libellé (`ENSUITE`, `RELAIS`, `MAX`).

**Codes** : `attaque defense ok rate partenaire adversaire retourner perso`, `xp+N` / `xp-N` / `xp+x` (Cubes),
`pv+N` / `pv-N` (PV), `deg+N` (dégâts directs), plus les icônes du perso et du deck.
Petites icônes dans le texte : `{xp}`, `{pv}`, `{deg}`.

**Texte** : `**gras**`, puces `• `, 3 puces maximum, vocabulaire : Attaquez, Bloquez, Partenaire, Adversaire,
Points de vie, Cubes de Puissance, annulée, dégâts directs. Une ligne d'icônes de plus de 6 icônes est réduite
automatiquement, mais reste plus lisible courte.

## 4. Équilibrage d'un perso (10 cartes)

- 1 carte ★ (mécanique signature), puis des x1, x2, x3. Viser environ : 4 attaques, 2 défenses, 2 soutien/soin,
  1–2 puissance/contrôle, à adapter au `type1` (Soutien = plus de soin/soutien ; Dégâts = plus d'attaque).
- Une **jauge** (pouvoir) se remplit avec des cartes faibles et se **dépense** sur une carte forte (souvent la ★).
- Gains de Cubes : +1 ou +2 ; dégâts directs : 2 à 5, réservés aux cartes chères (jauge pleine, x1).
- Un jeton à 2 faces (`{retourner}`) donne un perso à deux modes (Bu gentil / Majin Bu, enfant / adulte).

## 5. Images

- Mettre une URL `https://…` dans `fond.image` ; pour un wiki fandom, l'API
  `https://<wiki>.fandom.com/api.php?action=query&prop=pageimages&piprop=original&titles=<Page>` donne l'image d'une page.
  Ajouter `/scale-to-width-down/1000` après `/revision/latest`. Éviter les `.gif`.
- Carte perso (800 × 1540) : si l'image est plus haute que la carte, régler `dy` pour garder la tête visible.
- L'utilisateur remplace ou télécharge les images depuis l'éditeur (🔎 recherche Pinterest, 🌐 téléchargement).

## 6. Notes et sources (`notes.md`, facultatif)

Pour tout ce qui ne tient pas sur une carte : d'où vient le coup ou la transformation (épisode, chapitre, album),
vrais faits derrière une carte satirique, liens, anecdotes. Affiché dans `deck.html`, sous les cartes ; jamais imprimé.
Markdown simple : titres `#`, listes, `> citation`, `**gras**`, `*italique*`, `[texte](https://…)`. Pas de HTML, de tableau ni d'image.

```markdown
L'origine du perso, en deux phrases.

## Titre exact de la carte
- Première utilisation : épisode 95, chapitre 317.
- Source : [nom de la page](https://…)
```
Vérifier chaque numéro d'épisode et chaque fait, et ne mettre que des liens réellement ouverts. Dans le doute, écrire « à vérifier »
plutôt qu'inventer. Dans un deck satirique, dire clairement ce qui est vrai (avec sa source) et ce qui est une blague.

## 7. Vérifier

Ouvrir `deck.html` (serveur local `python3 serve.py`, puis http://localhost:8642/deck.html) : chaque perso doit
afficher **✅ Complet**. Le badge liste sinon les icônes inconnues, fichiers manquants, carte ★ absente, etc.

## 8. Règles d'or

- Decks **fan-made** : usage personnel ; on reprend les noms et l'univers, mais les mécaniques et textes sont inventés.
- On ne recopie **jamais** les persos, textes ou illustrations du jeu Tag Team lui-même.
- Textes en **français**, ton de jeu de société, courts.
