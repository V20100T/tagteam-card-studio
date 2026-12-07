// Icônes de jeu (cartes action) + mini-grammaire des lignes d'action + texte enrichi.
//
// Codes : {attaque} {defense} {ok} {rate} {partenaire} {adversaire} {retourner} {perso}
//         {xp+1} {xp-2} {xp+x} {xp}   -> hexagone violet (puissance)
//         {pv+2} {pv+x} {pv}           -> losange vert (points de vie)
//         {deg+3} {deg+x} {deg}        -> goutte rouge (dégâts directs : ne se bloquent pas)
//         {<nom>}  icône déclarée dans perso.yml (bloc `icones:`), sinon icône intégrée (TT.ICONS)
// Ligne d'action : "{ok} : {pv+x}"   ":" alors   "->" ou "→" flèche   "|" deux colonnes   MOTS = libellé
window.TT = window.TT || {};

(() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const FONT = () => TT.UI_FONT;

  const silhouette = (fill, dark) => `<svg viewBox="0 0 100 100">
    <rect x="20" y="6" width="60" height="88" rx="11" fill="${fill}" stroke="${dark}" stroke-width="5"/>
    <rect x="27" y="13" width="46" height="74" rx="7" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3"/>
    <circle cx="50" cy="38" r="12" fill="#fff"/>
    <path d="M29 76 C29 56 71 56 71 76 Z" fill="#fff"/></svg>`;

  const STATIC = {
    attaque: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#d7262e" stroke="#fff" stroke-width="7"/>
      <polygon fill="#fff" points="${Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12 - Math.PI / 2; const r = i % 2 ? 11 : (i % 4 ? 26 : 32); return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`; }).join(' ')}"/></svg>`,
    defense: `<svg viewBox="0 0 100 100"><path d="M50 5 L88 17 C88 52 75 79 50 95 C25 79 12 52 12 17 Z" fill="#3f74b8" stroke="#1d3f6e" stroke-width="5" stroke-linejoin="round"/>
      <path d="M50 13 L50 86 C31 72 21 50 20 23 Z" fill="#6c9fe0"/></svg>`,
    ok: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#3dbb3d" stroke="#fff" stroke-width="7"/>
      <polyline points="28,52 44,67 73,36" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    rate: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#d7262e" stroke="#fff" stroke-width="7"/>
      <path d="M33 33 L67 67 M67 33 L33 67" stroke="#fff" stroke-width="12" stroke-linecap="round"/></svg>`,
    partenaire: silhouette('#2a8be0', '#0e4f8f'),
    adversaire: silhouette('#f08a24', '#9a4a08'),
    retourner: `<svg viewBox="0 0 100 100">
      <ellipse cx="50" cy="66" rx="38" ry="20" fill="#202024"/><ellipse cx="50" cy="60" rx="38" ry="20" fill="#4a4a54" stroke="#202024" stroke-width="4"/>
      <ellipse cx="50" cy="59" rx="26" ry="12" fill="none" stroke="#7a7a86" stroke-width="3"/>
      <path d="M18 40 C20 14 72 6 84 34" fill="none" stroke="#202024" stroke-width="13" stroke-linecap="round"/>
      <path d="M18 40 C20 14 72 6 84 34" fill="none" stroke="#c9c9d2" stroke-width="6" stroke-linecap="round"/>
      <polygon points="92,24 88,48 70,34" fill="#c9c9d2" stroke="#202024" stroke-width="4" stroke-linejoin="round"/></svg>`,
    fleche: `<svg viewBox="0 0 100 60"><path d="M6 20 H58 V6 L94 30 L58 54 V40 H6 Z" fill="#fff" stroke="#8a8a96" stroke-width="5" stroke-linejoin="round"/></svg>`,
  };

  const hexa = (txt, small) => `<svg viewBox="0 0 100 100"><polygon points="50,4 90,27 90,73 50,96 10,73 10,27" fill="#5b4cc4" stroke="#a79cf5" stroke-width="${small ? 9 : 6}" stroke-linejoin="round"/>
    ${txt ? `<text x="50" y="53" font-size="${txt.length > 2 ? 36 : 44}" fill="#fff" text-anchor="middle" dominant-baseline="central" font-family="${FONT()}" font-weight="700">${esc(txt)}</text>` : ''}</svg>`;
  const diamond = (txt) => `<svg viewBox="0 0 100 112">
    <polygon points="6,50 50,94 50,108 6,64" fill="#2e9a2b" stroke="#17601a" stroke-width="3" stroke-linejoin="round"/>
    <polygon points="50,94 94,50 94,64 50,108" fill="#207a20" stroke="#17601a" stroke-width="3" stroke-linejoin="round"/>
    <polygon points="50,6 94,50 50,94 6,50" fill="#4fcb40" stroke="#17601a" stroke-width="3" stroke-linejoin="round"/>
    <polygon points="50,16 84,50 50,84 16,50" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="3"/>
    ${txt ? `<text x="50" y="52" font-size="${txt.length > 2 ? 34 : 40}" fill="#fff" stroke="#1a6a1c" stroke-width="5" paint-order="stroke" text-anchor="middle" dominant-baseline="central" font-family="${FONT()}" font-weight="700">${esc(txt)}</text>` : ''}</svg>`;

  const drop = (txt) => `<svg viewBox="0 0 100 112">
    <path d="M50 6 C66 32 88 52 88 74 A38 34 0 0 1 12 74 C12 52 34 32 50 6 Z" fill="#c62828" stroke="#6d0f0f" stroke-width="5" stroke-linejoin="round"/>
    <path d="M34 58 C30 66 30 76 38 84" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="6" stroke-linecap="round"/>
    ${txt ? `<text x="50" y="76" font-size="${txt.length > 2 ? 32 : 38}" fill="#fff" stroke="#6d0f0f" stroke-width="5" paint-order="stroke" text-anchor="middle" dominant-baseline="central" font-family="${FONT()}" font-weight="700">${esc(txt)}</text>` : ''}</svg>`;

  // Liste pour les palettes des éditeurs.
  TT.GAME_CODES = ['attaque', 'defense', 'ok', 'rate', 'partenaire', 'adversaire', 'retourner', 'perso', 'xp+1', 'xp+2', 'xp+x', 'pv+1', 'pv+2', 'pv+x', 'deg+2', 'deg+3', 'deg+x'];

  // ctx : { perso, resolve, theme }
  // Renvoie le SVG/HTML d'une icône de jeu (sans enveloppe).
  TT.gameIconInner = function (code, ctx = {}) {
    code = String(code).trim();
    let m;
    if ((m = code.match(/^xp\s*([+-]\s*(?:\d+|x|X))?$/))) return hexa(m[1] ? m[1].replace(/\s/g, '') : '', !m[1]);
    if ((m = code.match(/^pv\s*([+-]\s*(?:\d+|x|X))?$/))) return diamond(m[1] ? m[1].replace(/\s/g, '') : '');
    if ((m = code.match(/^deg\s*(?:\+\s*(\d+|x|X))?$/))) return drop(m[1] || '');
    if (STATIC[code]) return STATIC[code];
    const p = ctx.perso || {};
    const resolve = ctx.resolve || ((x) => x);
    const th = ctx.theme || {};
    if (code === 'perso') {
      const inner = TT.isImageRef(p.logo) ? `<image href="${esc(resolve(p.logo))}" x="18" y="18" width="64" height="64"/>`
        : TT.ICONS[p.logo] ? `<svg x="20" y="20" width="60" height="60" viewBox="0 0 100 100" fill="${th.cartouche || '#333'}">${TT.ICONS[p.logo]}</svg>` : '';
      return `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="#fff" stroke="${th.cartouche || '#333'}" stroke-width="6"/>${inner}</svg>`;
    }
    const custom = (p.icones && p.icones[code]) || (TT.DECK_ICONS && TT.DECK_ICONS[code]);
    if (custom) {
      const ref = typeof custom === 'string' ? custom : custom.image || custom.icone;
      const color = (typeof custom === 'object' && custom.couleur) || th.jeton || '#333';
      if (TT.isImageRef(ref)) return `<img src="${esc(resolve(ref))}" alt="${esc(code)}">`;
      if (TT.ICONS[ref]) return `<svg viewBox="0 0 100 100" fill="${color}" style="color:${color}">${TT.ICONS[ref]}</svg>`;
    }
    if (TT.ICONS[code]) return `<svg viewBox="0 0 100 100" data-tc fill="${th.jeton || '#333'}" style="color:${th.jeton || '#333'}">${TT.ICONS[code]}</svg>`;
    return `<svg viewBox="0 0 100 100"><rect x="5" y="5" width="90" height="90" rx="14" fill="#eee" stroke="#c33" stroke-width="5" stroke-dasharray="10 6"/>
      <text x="50" y="52" font-size="26" fill="#c33" text-anchor="middle" dominant-baseline="central" font-family="${FONT()}">?${esc(code.slice(0, 6))}</text></svg>`;
  };

  TT.gameIcon = (code, ctx, cls = 'gi') => `<span class="${cls}" data-code="${esc(code)}">${TT.gameIconInner(code, ctx)}</span>`;

  // ---------- grammaire des lignes ----------
  TT.tokenizeLine = function (line) {
    const out = [];
    const re = /\{([^}]+)\}|->|→|\||:|[^\s{}|:→]+(?:\s+[^\s{}|:→-][^\s{}|:→]*)*/g;
    let m;
    while ((m = re.exec(String(line || '')))) {
      const s = m[0];
      if (m[1] != null) out.push({ t: 'icon', v: m[1].trim() });
      else if (s === '->' || s === '→') out.push({ t: 'arrow' });
      else if (s === '|') out.push({ t: 'bar' });
      else if (s === ':') out.push({ t: 'colon' });
      else out.push({ t: 'label', v: s.trim() });
    }
    return out;
  };
  TT.lineFromTokens = (toks) => toks.map((k) => k.t === 'icon' ? `{${k.v}}` : k.t === 'arrow' ? '→' : k.t === 'bar' ? '|' : k.t === 'colon' ? ':' : k.v).join(' ');

  TT.renderLine = function (line, ctx) {
    const cols = [[]];
    TT.tokenizeLine(line).forEach((k) => { if (k.t === 'bar') cols.push([]); else cols[cols.length - 1].push(k); });
    const col = (toks) => `<div class="al-col">${toks.map((k) => {
      if (k.t === 'icon') return TT.gameIcon(k.v, ctx, 'gi gi-big');
      if (k.t === 'arrow') return `<span class="gi gi-arrow">${STATIC.fleche}</span>`;
      if (k.t === 'colon') return '<span class="al-colon">:</span>';
      return `<span class="al-label">${esc(k.v)}</span>`;
    }).join('')}</div>`;
    return `<div class="al-row">${cols.map(col).join('<span class="al-bar"></span>')}</div>`;
  };

  // ---------- texte enrichi ----------
  // **gras**, {icône}, lignes commençant par • ou - = puces.
  TT.renderRichText = function (text, ctx) {
    const inline = (s) => esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/\{([^}]+)\}/g, (_, c) => TT.gameIcon(c.replace(/&amp;/g, '&'), ctx, 'gi gi-inline'));
    return String(text || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      const b = l.match(/^[•\-*]\s+(.*)$/);
      return b ? `<p class="rt-li">${inline(b[1])}</p>` : `<p>${inline(l)}</p>`;
    }).join('');
  };
})();
