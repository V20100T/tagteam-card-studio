// 20 thèmes prêts à l'emploi. Chaque champ peut être surchargé dans le YAML (bloc `couleurs:` / `police:`).
// fond        : couleur de la carte derrière l'illustration
// cartouche   : bandeau du nom          filet : liserés haut/bas du bandeau
// nom         : couleur du nom          contourNom : contour du nom
// footer      : fond du pied de carte   footerTexte : texte du pied
// jeton       : jetons de la jauge de pouvoir   jetonBord : leur bord
// encadre     : fond de l'encadré de texte des cartes action
window.TT = window.TT || {};

TT.THEMES = [
  { id: 'braise',   label: 'Braise (guerrier)',     police: 'Pirata One',          fond: '#b3271d', cartouche: '#3b1b14', filet: '#e0a94a', nom: '#f6dca3', contourNom: '#24100b', footer: '#b3271d', footerTexte: '#fff3e0', jeton: '#8e1c15', jetonBord: '#f1c27a', encadre: '#e0752b' },
  { id: 'azur',     label: 'Azur (paladin)',        police: 'Cinzel Decorative',   fond: '#3d8fd9', cartouche: '#e3b43c', filet: '#fff4d0', nom: '#ffffff', contourNom: '#8a5c12', footer: '#2f74c0', footerTexte: '#ffffff', jeton: '#f3d27a', jetonBord: '#ffffff', encadre: '#c8372d' },
  { id: 'jade',     label: 'Jade (corsaire)',       police: 'Kaushan Script',      fond: '#1f7a4a', cartouche: '#b3261e', filet: '#f2c94c', nom: '#ffd84a', contourNom: '#5a0f0b', footer: '#17603a', footerTexte: '#eafff2', jeton: '#9e1f1a', jetonBord: '#f2c94c', encadre: '#9e1f1a' },
  { id: 'nuit',     label: 'Nuit (chevalier noir)', police: 'UnifrakturMaguntia',  fond: '#7b6fb0', cartouche: '#1e2140', filet: '#9aa0d8', nom: '#e23b2e', contourNom: '#14060a', footer: '#5d528f', footerTexte: '#f1edff', jeton: '#2b2550', jetonBord: '#c7c1ee', encadre: '#1e2140' },
  { id: 'orchidee', label: 'Orchidée (vaudou)',     police: 'Henny Penny',         fond: '#b23b7a', cartouche: '#4a2a6b', filet: '#f08bbf', nom: '#ffe3f1', contourNom: '#2a1240', footer: '#8a2c63', footerTexte: '#ffe9f4', jeton: '#4a2a6b', jetonBord: '#ffb3d6', encadre: '#4a2a6b' },
  { id: 'sylve',    label: 'Sylve (fée)',           police: 'Uncial Antiqua',      fond: '#5f9a4a', cartouche: '#2e6a2a', filet: '#e8d27a', nom: '#f5d66b', contourNom: '#1d3d18', footer: '#3f7d34', footerTexte: '#f4ffe9', jeton: '#2f6c6c', jetonBord: '#d8f4f0', encadre: '#2e6a2a' },
  { id: 'ocean',    label: 'Océan (pirate)',        police: 'IM Fell English SC',  fond: '#1d5f7a', cartouche: '#e9dcb8', filet: '#8a6a3a', nom: '#173a4d', contourNom: '#e9dcb8', footer: '#164a60', footerTexte: '#e6f6ff', jeton: '#0f3a4c', jetonBord: '#e9dcb8', encadre: '#164a60' },
  { id: 'sable',    label: 'Sable (nomade)',        police: 'New Rocker',    fond: '#d39a4a', cartouche: '#6b3a1a', filet: '#f6e0a8', nom: '#ffe7b0', contourNom: '#3a1d0a', footer: '#b67c34', footerTexte: '#fff6e4', jeton: '#7a4520', jetonBord: '#ffe0a0', encadre: '#6b3a1a' },
  { id: 'acier',    label: 'Acier (mécano)',        police: 'Black Ops One',       fond: '#6b7480', cartouche: '#2a2f36', filet: '#f2b33d', nom: '#f2b33d', contourNom: '#121417', footer: '#505862', footerTexte: '#f4f6f8', jeton: '#2a2f36', jetonBord: '#f2b33d', encadre: '#2a2f36' },
  { id: 'ambre',    label: 'Ambre (golem)',         police: 'Bungee',              fond: '#5f8a3a', cartouche: '#c4521e', filet: '#f3d08a', nom: '#fff1d6', contourNom: '#5a200a', footer: '#4a7230', footerTexte: '#f4ffe6', jeton: '#c4521e', jetonBord: '#ffe0a8', encadre: '#5d6168' },
  { id: 'givre',    label: 'Givre (glace)',         police: 'Cinzel',              fond: '#9cc9e6', cartouche: '#1f4e79', filet: '#e8f6ff', nom: '#ffffff', contourNom: '#0d2742', footer: '#6fa9d2', footerTexte: '#0d2742', jeton: '#1f4e79', jetonBord: '#e8f6ff', encadre: '#1f4e79' },
  { id: 'neon',     label: 'Néon (cyber)',          police: 'Monoton',             fond: '#1b1740', cartouche: '#ff2fa0', filet: '#33f0ff', nom: '#ffffff', contourNom: '#5a0040', footer: '#120f2e', footerTexte: '#33f0ff', jeton: '#2a2370', jetonBord: '#33f0ff', encadre: '#2a2370' },
  { id: 'poison',   label: 'Poison (alchimiste)',   police: 'Creepster',           fond: '#3f5e2a', cartouche: '#1d1a26', filet: '#a6e22e', nom: '#a6e22e', contourNom: '#0b0a10', footer: '#2f4720', footerTexte: '#eaffcf', jeton: '#1d1a26', jetonBord: '#a6e22e', encadre: '#1d1a26' },
  { id: 'aube',     label: 'Aube (moine)',          police: 'Marcellus SC',        fond: '#f2ede2', cartouche: '#2c4fa3', filet: '#f6f1e6', nom: '#ffffff', contourNom: '#142a5c', footer: '#e8e1d0', footerTexte: '#1e2a44', jeton: '#2c4fa3', jetonBord: '#f6f1e6', encadre: '#2c4fa3' },
  { id: 'cendre',   label: 'Cendre (nécromancien)', police: 'Grenze Gotisch',      fond: '#3a3a42', cartouche: '#121216', filet: '#8de0c8', nom: '#c9f5e8', contourNom: '#000000', footer: '#2a2a30', footerTexte: '#d6f7ee', jeton: '#121216', jetonBord: '#8de0c8', encadre: '#121216' },
  { id: 'corail',   label: 'Corail (barde)',        police: 'Lobster',             fond: '#f07a5a', cartouche: '#2f2a6b', filet: '#ffd27a', nom: '#ffd27a', contourNom: '#1a1640', footer: '#d9603f', footerTexte: '#fff4ea', jeton: '#2f2a6b', jetonBord: '#ffd27a', encadre: '#2f2a6b' },
  { id: 'tonnerre', label: 'Tonnerre (titan)',      police: 'Alfa Slab One',       fond: '#2c3e8f', cartouche: '#f2c230', filet: '#ffffff', nom: '#1b2560', contourNom: '#fff3c0', footer: '#22306e', footerTexte: '#fff3c0', jeton: '#f2c230', jetonBord: '#1b2560', encadre: '#22306e' },
  { id: 'western',  label: 'Western (pistolero)',   police: 'Rye',                 fond: '#a86a3a', cartouche: '#3b2414', filet: '#e8c48a', nom: '#f3dcae', contourNom: '#1e1008', footer: '#8a5430', footerTexte: '#fff0d8', jeton: '#3b2414', jetonBord: '#e8c48a', encadre: '#3b2414' },
  { id: 'royal',    label: 'Royal (souverain)',     police: 'Playfair Display SC', fond: '#5a1f5e', cartouche: '#d6a93a', filet: '#fff0c0', nom: '#3a0f3d', contourNom: '#fff0c0', footer: '#461848', footerTexte: '#ffe9a8', jeton: '#d6a93a', jetonBord: '#fff0c0', encadre: '#461848' },
  { id: 'arcane',   label: 'Arcane (mage)',         police: 'Metamorphous',        fond: '#3a2a7a', cartouche: '#14b8a6', filet: '#e0d4ff', nom: '#ffffff', contourNom: '#0b3a36', footer: '#2d2060', footerTexte: '#e8e0ff', jeton: '#14b8a6', jetonBord: '#e0d4ff', encadre: '#2d2060' },
];

// Polices proposées dans la liste déroulante (thèmes + extras).
TT.FONTS = Array.from(new Set([
  ...TT.THEMES.map((t) => t.police),
  'Bangers', 'Luckiest Guy', 'MedievalSharp', 'New Rocker', 'Macondo', 'Spectral SC',
  'Sancreek', 'Fascinate', 'Abril Fatface', 'Righteous', 'Cinzel', 'Eagle Lake', 'Berkshire Swash',
])).sort();

TT.UI_FONT = 'Barlow Condensed';

TT.theme = (id) => TT.THEMES.find((t) => t.id === id) || TT.THEMES[0];

// Chargement à la demande d'une Google Font.
TT._loadedFonts = new Set();
TT.fontUrl = (family) =>
  `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, '+')}:wght@400;600;700&display=block`;
TT.fontUrlSimple = (family) =>
  `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, '+')}&display=block`;

TT.loadFont = function (family) {
  if (!family || TT._loadedFonts.has(family)) return document.fonts.load(`40px "${family}"`);
  TT._loadedFonts.add(family);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.crossOrigin = 'anonymous';
  // Barlow Condensed a plusieurs graisses ; les polices déco n'en ont souvent qu'une.
  link.href = family === TT.UI_FONT ? TT.fontUrl(family) : TT.fontUrlSimple(family);
  link.dataset.ttFont = family;
  document.head.appendChild(link);
  return new Promise((res) => {
    link.onload = () => document.fonts.load(`40px "${family}"`).then(res, res);
    link.onerror = res;
  });
};
