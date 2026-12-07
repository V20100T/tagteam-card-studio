// Bibliothèque d'icônes SVG intégrées (viewBox 0 0 100 100, couleur = currentColor).
// Utilisables partout où le YAML attend une icône : logo, objet, cases spéciales, pouvoir, portraits.
// Dans le YAML : un nom de cette liste (ex. "patte") ou un fichier image (ex. "logo.png").
window.TT = window.TT || {};

// Mode : « local » avec serve.py (proxy d'images, API, écriture des exports), « statique » en ligne (aucun serveur).
// Forcer pour tester : ?mode=statique ou ?mode=local (mémorisé pour l'onglet).
TT.MODE = (() => {
  const q = new URLSearchParams(location.search).get('mode');
  if (q) sessionStorage.setItem('tt-mode', q === 'local' ? 'local' : 'statique');
  const forced = sessionStorage.getItem('tt-mode');
  if (forced) return forced;
  return ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) ? 'local' : 'statique';
})();
TT.LOCAL = TT.MODE === 'local';

TT.ICONS = {
  main: `<g>
    <rect x="27" y="22" width="11" height="38" rx="5.5"/>
    <rect x="39.5" y="12" width="11" height="44" rx="5.5"/>
    <rect x="52" y="14" width="11" height="42" rx="5.5"/>
    <rect x="64.5" y="24" width="10.5" height="34" rx="5.2"/>
    <path d="M27 50 h48 v14 c0 16-11 26-25 26 c-11 0-17-5-22-13 l-12-19 c-3-5 4-10 8-6 l3 4z"/>
  </g>`,
  patte: `<g>
    <ellipse cx="50" cy="66" rx="21" ry="18"/>
    <ellipse cx="23" cy="44" rx="9" ry="12" transform="rotate(-20 23 44)"/>
    <ellipse cx="40" cy="27" rx="9" ry="13"/>
    <ellipse cx="60" cy="27" rx="9" ry="13"/>
    <ellipse cx="77" cy="44" rx="9" ry="12" transform="rotate(20 77 44)"/>
  </g>`,
  bouclier: `<path d="M50 8 L84 20 C84 52 72 78 50 92 C28 78 16 52 16 20 Z M50 20 L28 28 C29 52 37 68 50 78 Z" fill-rule="evenodd"/>`,
  epee: `<g>
    <path d="M47 8 h6 l3 54 h-12 z"/>
    <rect x="30" y="62" width="40" height="7" rx="3"/>
    <rect x="46" y="69" width="8" height="15"/>
    <circle cx="50" cy="89" r="6"/>
  </g>`,
  coeur: `<path d="M50 86 C20 64 10 48 10 34 C10 20 21 12 32 12 C41 12 47 18 50 24 C53 18 59 12 68 12 C79 12 90 20 90 34 C90 48 80 64 50 86 Z"/>`,
  crane: `<path fill-rule="evenodd" d="M50 10 C28 10 14 25 14 45 C14 57 20 65 28 69 V82 C28 86 31 89 35 89 H65 C69 89 72 86 72 82 V69 C80 65 86 57 86 45 C86 25 72 10 50 10 Z
    M36 40 a9 10 0 1 0 0.1 0 Z M64 40 a9 10 0 1 0 0.1 0 Z M50 56 l-6 11 h12 z
    M40 76 h4 v10 h-4 z M48 76 h4 v10 h-4 z M56 76 h4 v10 h-4 z"/>`,
  feuille: `<path d="M84 14 C40 12 14 36 16 72 L8 88 L14 92 L24 78 C58 82 86 58 84 14 Z M28 72 C40 54 54 42 70 30 C56 44 44 56 28 72 Z" fill-rule="evenodd"/>`,
  flamme: `<path d="M50 6 C56 26 76 34 76 60 C76 78 64 92 50 92 C36 92 24 80 24 62 C24 48 32 40 36 32 C38 42 42 48 48 50 C44 36 46 18 50 6 Z M50 88 C58 88 63 80 63 72 C63 62 55 58 52 48 C46 56 38 62 38 72 C38 82 44 88 50 88 Z" fill-rule="evenodd"/>`,
  fantome: `<path fill-rule="evenodd" d="M50 8 C30 8 18 24 18 44 V90 L29 80 L39 90 L50 80 L61 90 L71 80 L82 90 V44 C82 24 70 8 50 8 Z M38 36 a6 8 0 1 0 0.1 0 Z M62 36 a6 8 0 1 0 0.1 0 Z"/>`,
  eclair: `<path d="M58 4 L20 56 H46 L38 96 L80 40 H54 Z"/>`,
  etoile: `<path d="M50 6 L62 37 L95 38 L69 58 L79 91 L50 72 L21 91 L31 58 L5 38 L38 37 Z"/>`,
  soleil: `<g><circle cx="50" cy="50" r="18"/>
    <path d="M50 4 L56 24 H44 Z M50 96 L44 76 H56 Z M4 50 L24 44 V56 Z M96 50 L76 56 V44 Z
      M17 17 L35 27 L27 35 Z M83 83 L65 73 L73 65 Z M83 17 L73 35 L65 27 Z M17 83 L27 65 L35 73 Z"/></g>`,
  lune: `<path d="M62 8 C40 12 24 30 24 52 C24 76 42 92 64 92 C74 92 82 89 88 84 C60 84 44 66 44 46 C44 30 52 16 62 8 Z"/>`,
  oeil: `<path fill-rule="evenodd" d="M50 22 C28 22 12 38 4 50 C12 62 28 78 50 78 C72 78 88 62 96 50 C88 38 72 22 50 22 Z M50 32 a18 18 0 1 0 0.1 0 Z M50 41 a9 9 0 1 0 0.1 0 Z"/>`,
  couronne: `<path d="M10 30 L28 52 L50 18 L72 52 L90 30 L84 78 H16 Z M16 84 H84 V92 H16 Z"/>`,
  goutte: `<path d="M50 6 C62 30 80 46 80 64 C80 82 66 94 50 94 C34 94 20 82 20 64 C20 46 38 30 50 6 Z"/>`,
  poing: `<g>
    <rect x="22" y="28" width="56" height="26" rx="10"/>
    <path d="M22 44 h56 v16 c0 18-12 30-28 30 c-16 0-28-12-28-30z"/>
    <path d="M22 40 c-8 2-12 10-8 18 l8 4z"/>
  </g>`,
  rune: `<path fill-rule="evenodd" d="M30 8 H40 V92 H30 Z M40 14 L66 32 L40 48 Z M40 46 L70 66 L40 86 Z M46 26 V38 L54 32 Z M46 58 V74 L58 66 Z"/>`,
  lotus: `<path d="M50 16 C60 30 62 46 50 66 C38 46 40 30 50 16 Z M50 70 C42 54 28 44 12 42 C16 58 30 70 50 72 C70 70 84 58 88 42 C72 44 58 54 50 70 Z M8 76 H92 V82 H8 Z"/>`,
  croc: `<path d="M10 14 H90 C88 30 78 40 66 44 L58 88 L50 48 L42 88 L34 44 C22 40 12 30 10 14 Z"/>`,
  tourbillon: `<path fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" d="M50 50 m0 -6 a6 6 0 1 1 -6 6 a14 14 0 0 1 14 -14 a22 22 0 0 1 22 22 a30 30 0 0 1 -30 30 a38 38 0 0 1 -38 -38"/>`,
  'lune-nouvelle': `<circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" stroke-width="7"/><circle cx="50" cy="50" r="30" fill="currentColor" opacity=".18"/>`,
  'lune-croissant': `<circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" stroke-width="7"/><path d="M50 10 A40 40 0 0 1 50 90 A22 40 0 0 0 50 10 Z"/>`,
  'lune-demi': `<circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" stroke-width="7"/><path d="M50 10 A40 40 0 0 1 50 90 Z"/>`,
  'lune-gibbeuse': `<circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" stroke-width="7"/><path d="M50 10 A40 40 0 0 1 50 90 A22 40 0 0 1 50 10 Z"/>`,
  'lune-pleine': `<g><circle cx="50" cy="50" r="44"/><g fill="#000" opacity=".18"><circle cx="36" cy="38" r="9"/><circle cx="62" cy="60" r="12"/><circle cx="60" cy="30" r="5"/><circle cx="34" cy="66" r="6"/></g></g>`,
  haricot: `<g><path d="M30 20 C48 6 78 18 80 42 C82 62 66 70 60 82 C52 96 24 92 18 72 C12 52 24 46 26 38 C28 30 24 26 30 20 Z"/><path d="M46 30 C56 34 60 46 54 58" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/></g>`,
  boule: `<g><circle cx="50" cy="50" r="44"/><path fill="#fff" opacity=".9" d="M50 30 L55 44 L70 44 L58 53 L62 67 L50 58 L38 67 L42 53 L30 44 L45 44 Z"/></g>`,
  nuage: `<path d="M22 72 C8 72 6 54 20 50 C18 36 36 30 44 40 C50 24 74 26 76 44 C92 44 96 66 80 72 Z"/><path d="M80 72 C88 74 92 82 86 88" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>`,
  baton: `<g><rect x="45" y="6" width="10" height="88" rx="3" transform="rotate(35 50 50)"/><rect x="43" y="6" width="14" height="12" rx="3" transform="rotate(35 50 50)" opacity=".6"/><rect x="43" y="82" width="14" height="12" rx="3" transform="rotate(35 50 50)" opacity=".6"/></g>`,
  robot: `<g><rect x="24" y="30" width="52" height="40" rx="8"/><rect x="47" y="14" width="6" height="16"/><circle cx="50" cy="12" r="6"/><rect x="30" y="74" width="12" height="16" rx="3"/><rect x="58" y="74" width="12" height="16" rx="3"/><g fill="#fff"><circle cx="39" cy="46" r="7"/><circle cx="61" cy="46" r="7"/><rect x="36" y="58" width="28" height="5" rx="2"/></g></g>`,
  bonbon: `<g><circle cx="50" cy="50" r="22"/><path d="M30 42 L8 30 L12 50 L8 70 L30 58 Z"/><path d="M70 42 L92 30 L88 50 L92 70 L70 58 Z"/><path d="M40 38 L60 62 M50 32 L66 52" stroke="#fff" stroke-opacity=".5" stroke-width="5"/></g>`,
  plus: `<path d="M40 12 H60 V40 H88 V60 H60 V88 H40 V60 H12 V40 H40 Z"/>`,
  fleche: `<path d="M50 10 L84 50 H62 V90 H38 V50 H16 Z"/>`,
};

TT.ICON_NAMES = Object.keys(TT.ICONS);

TT.iconSvg = function (name, attrs = '') {
  const body = TT.ICONS[name];
  if (!body) return '';
  return `<svg viewBox="0 0 100 100" fill="currentColor" ${attrs}>${body}</svg>`;
};

// Lien de recherche d'images sur Pinterest (deck + perso + carte…).
TT.imageSearchUrl = (terms) => 'https://fr.pinterest.com/search/pins/?q=' + encodeURIComponent(terms.filter(Boolean).join(' '));

TT.isUrl = (v) => typeof v === 'string' && /^https?:\/\//i.test(v);
TT.isImageRef = (v) => typeof v === 'string' && (TT.isUrl(v) || /\.(png|jpe?g|webp|gif|svg|avif)$/i.test(v));

// Images du web : en local, passent par le proxy de serve.py (pas de blocage CORS, export PNG possible) ;
// en ligne (aucun serveur), on les affiche en direct : l'export PNG peut alors les omettre si le site
// interdit la copie (importer l'image en fichier, ou utiliser l'app en local).
TT.proxyUrl = (url) => 'proxy?url=' + encodeURIComponent(url);
TT.resolveRef = (name, local) => (TT.isUrl(name) ? (TT.LOCAL ? TT.proxyUrl(name) : name) : local(name));

// Certains sites refusent le proxy mais acceptent le navigateur : si une image via proxy
// échoue, on l'affiche en direct (l'export PNG peut alors l'omettre : la télécharger avec 🌐).
if (typeof window !== 'undefined') window.addEventListener('error', (e) => {
  const el = e.target;
  if (!el || !(el.tagName === 'IMG' || el.tagName === 'image')) return;
  const src = el.getAttribute('src') || el.getAttribute('href') || '';
  const m = src.match(/(?:^|\/)proxy\?url=([^&]+)/);
  if (!m || el.dataset.direct) return;
  el.dataset.direct = '1';
  const url = decodeURIComponent(m[1]);
  if (el.tagName === 'IMG') el.src = url; else el.setAttribute('href', url);
}, true);

// Télécharge une image du web -> Blob (via le proxy, sinon en direct).
TT.fetchImageUrl = async function (url) {
  url = String(url || '').trim();
  if (!TT.isUrl(url)) throw new Error('Il faut un lien qui commence par http:// ou https://');
  let lastErr = '';
  for (const u of TT.LOCAL ? [TT.proxyUrl(url), url] : [url]) {
    try {
      const r = await fetch(u);
      if (!r.ok) { lastErr = (await r.text()).slice(0, 200) || `erreur ${r.status}`; continue; }
      const b = await r.blob();
      if (b.type.startsWith('image/')) return b;
      lastErr = "ce lien ne pointe pas vers une image (copie l'adresse de l'image, pas de la page)";
    } catch (e) { lastErr = lastErr || 'bloqué par le site'; }
  }
  throw new Error(lastErr);
};
