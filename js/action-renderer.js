// Rendu d'une carte action (format Pokémon 63 × 88 mm => 630 × 880 px, 10 px = 1 mm).
// Le thème, la police et le logo viennent du perso.yml du perso.
window.TT = window.TT || {};

// ART_H = hauteur par défaut de l'illustration ; réglable par carte avec `hauteurImage` (ART_MIN–ART_MAX).
TT.ACTION = { W: 630, H: 880, PX_PER_MM: 10, ART_H: 330, ART_MIN: 200, ART_MAX: 560 };

TT.DEFAULT_ACTION = () => ({
  titre: 'Nouvelle action',
  principale: false,
  exemplaires: 1,
  type: 'attaque',
  fond: { image: null, dx: 0, dy: 0, zoom: 1, rotation: 0 },
  actions: ['{attaque}'],
  texte: '**Attaquez** {attaque}.',
});

TT.normalizeAction = function (raw) {
  const a = Object.assign(TT.DEFAULT_ACTION(), raw || {});
  a.fond = Object.assign({ image: null, dx: 0, dy: 0, zoom: 1, rotation: 0 }, a.fond || {});
  a.actions = Array.isArray(a.actions) ? a.actions.map(String) : a.actions ? [String(a.actions)] : [];
  a.exemplaires = Math.max(1, +a.exemplaires || 1);
  return a;
};

TT.renderAction = function (rawCard, rawPerso, opts = {}) {
  const a = TT.normalizeAction(rawCard);
  const p = TT.normalize(rawPerso || {});
  const t = TT.resolvedTheme(p);
  const resolve = opts.resolve || ((x) => x);
  const ctx = { perso: p, resolve, theme: t };
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const { W, H } = TT.ACTION;
  const ART_H = Math.round(Math.max(TT.ACTION.ART_MIN, Math.min(TT.ACTION.ART_MAX, +a.hauteurImage || TT.ACTION.ART_H)));
  TT._ctxIcons = Object.assign({}, TT.DECK_ICONS, p.icones || {});

  const el = document.createElement('div');
  el.className = 'ta-card' + (a.principale ? ' ta-principale' : '');
  el.style.cssText = `width:${W}px;height:${H}px;--cadre:${a.principale ? '#141414' : t.fond};--cartouche:${t.cartouche};--filet:${t.filet};
    --nom:${t.nom};--contour:${t.contourNom};--encadre:${t.encadre || t.cartouche};--fond:${t.fond};--jeton:${t.jeton};
    --police:"${t.police}";--ui:"${TT.UI_FONT}";--art-h:${ART_H}px`;
  if (opts.square) el.classList.add('tt-square');

  const f = a.fond;
  const artW = W - 2 * 16;
  const art = f.image
    ? `<img class="tt-bg-img" src="${esc(resolve(f.image))}" alt="" draggable="false" data-w="${artW}" data-h="${ART_H}"
        data-x="${+f.dx || 0}" data-y="${+f.dy || 0}" data-zoom="${+f.zoom || 1}" data-rot="${+f.rotation || 0}">`
    : `<div class="ta-art-empty">Illustration<small>glisser une image ici</small></div>`;

  const logo = p.logo ? `<div class="ta-logo">${TT.iconHtml(p.logo, resolve, 'tt-ico')}</div>` : '';
  const lines = a.actions.filter((l) => l.trim());
  // Bonus de duo (optionnel, ligne discrète sous le texte) : s'applique seulement si le Partenaire est ce perso.
  // duo: {avec: Piccolo, persos: [piccolo], texte: "{xp+1} → {partenaire}"}  (texte = une ligne d'icônes, même grammaire que actions)
  // nemesis: true → le bonus s'applique si l'Adversaire actif est ce perso (face-à-face), au lieu du Partenaire.
  const duo = a.duo && a.duo.avec
    ? `<div class="ta-duo"><span class="ta-duo-tag">${a.duo.nemesis ? 'Némésis' : 'Duo'} ${esc(a.duo.avec)} :</span>${TT.renderLine(String(a.duo.texte || ''), ctx)}</div>` : '';

  el.innerHTML = `
    <div class="ta-inner">
      <div class="ta-art">${art}</div>
      <div class="ta-banner"><div class="ta-title"><span>${esc(a.titre)}</span></div></div>
      <div class="ta-body">
        ${lines.length ? `<div class="ta-actions">${lines.map((l) => TT.renderLine(l, ctx)).join('<div class="ta-sep"></div>')}</div>` : '<div class="ta-actions ta-empty"></div>'}
        ${a.texte && a.texte.trim() ? `<div class="ta-text">${TT.renderRichText(a.texte, ctx)}</div>` : ''}
        ${duo}
      </div>
    </div>
    ${logo}
    <div class="ta-corner">
      ${a.principale ? `<div class="ta-star">${TT.iconSvg('etoile')}</div>` : ''}
      <div class="ta-count">x${a.exemplaires}</div>
    </div>`;
  TT.layoutBg(el);
  return el;
};

// Ajuste titre (1–2 lignes) puis texte + icônes pour que tout tienne.
TT.fitAction = function (el) {
  const title = el.querySelector('.ta-title span');
  if (title) {
    const box = el.querySelector('.ta-title');
    let s = 66;
    title.style.fontSize = s + 'px';
    // une seule ligne tant que la police reste lisible (>= 36 px), sinon deux lignes qui tiennent dans le bandeau
    const twoLines = () => title.offsetHeight > s * 1.6 + 8;
    while (s > 26 && (title.offsetHeight > box.clientHeight * 0.85 || title.scrollWidth > box.clientWidth || (s > 36 && twoLines()))) { s -= 2; title.style.fontSize = s + 'px'; }
  }
  const body = el.querySelector('.ta-body');
  const text = el.querySelector('.ta-text');
  let fs = 27, ic = 92;
  const apply = () => {
    if (text) text.style.fontSize = fs + 'px';
    el.style.setProperty('--icon', ic + 'px');
  };
  apply();
  let guard = 60;
  while (guard-- && body.scrollHeight > body.clientHeight + 1) {
    if (ic > 60) ic -= 4; else if (fs > 16) fs -= 1; else break;
    if (fs > 18 && ic <= 76) fs -= 1;
    apply();
  }
  // une ligne trop large (beaucoup d'icônes) réduit seulement ses propres icônes
  el.querySelectorAll('.ta-actions .al-row').forEach((row) => {
    let s = ic;
    row.style.removeProperty('--icon');
    while (s > 36 && row.scrollWidth > row.clientWidth + 1) { s -= 4; row.style.setProperty('--icon', s + 'px'); }
  });
};

TT.finalizeAction = async function (el, perso) {
  const t = TT.resolvedTheme(TT.normalize(perso || {}));
  await Promise.all([TT.loadFont(t.police), TT.loadFont(TT.UI_FONT)]);
  await Promise.all([...el.querySelectorAll('img')].map((im) => im.complete ? 0 : new Promise((r) => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); })));
  if (document.fonts) await document.fonts.ready;   // mesurer avec la vraie police, pas celle de secours
  TT.fitAction(el);
  TT.layoutBg(el);
};
