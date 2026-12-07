// Éléments générés automatiquement à partir des YAML existants (rien à écrire en plus) :
//   - TT.renderSelection(perso)        Carte de Sélection, format carte action (630 × 880) ;
//   - TT.renderBack(deckInfo, kind)    dos des cartes ('perso' 800 × 1540 ou 'action' 630 × 880) ;
//   - TT.renderTokens(perso)           planche de jetons à imprimer (jetons: du perso.yml), 25 mm de diamètre.
window.TT = window.TT || {};

(() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const HEX = (v) => `<div class="tt-power-hex"><svg viewBox="0 0 100 100"><polygon points="50,3 91,26.5 91,73.5 50,97 9,73.5 9,26.5" fill="#5b4cc4" stroke="#a79cf5" stroke-width="6" stroke-linejoin="round"/></svg><span>${esc(v)}</span></div>`;
  const vars = (t) => `--fond:${t.fond};--cartouche:${t.cartouche};--filet:${t.filet};--nom:${t.nom};--contour:${t.contourNom};
    --footer:${t.footer};--footer-tx:${t.footerTexte};--jeton:${t.jeton};--jeton-bord:${t.jetonBord};--police:"${t.police}";--ui:"${TT.UI_FONT}"`;

  // ---------- Carte de Sélection ----------
  TT.SELECTION = { W: 630, H: 880 };
  TT.renderSelection = function (raw, opts = {}) {
    const p = TT.normalize(raw);
    const t = TT.resolvedTheme(p);
    const resolve = opts.resolve || ((x) => x);
    TT._ctxIcons = Object.assign({}, TT.DECK_ICONS, p.icones || {});
    const { W, H } = TT.SELECTION;
    const el = document.createElement('div');
    el.className = 'ts-card';
    el.style.cssText = `${vars(t)};width:${W}px;height:${H}px`;
    if (opts.square) el.classList.add('tt-square');
    // cadrage : `selection: {dx, dy, zoom}` si présent, sinon celui de la carte perso à l'échelle
    const f = p.fond, s = Object.assign({}, raw?.selection || {});
    const k = W / TT.CARD.W;
    const dx = s.dx != null ? +s.dx : (+f.dx || 0) * k;
    const dy = s.dy != null ? +s.dy : 0;   // image calée en haut (la tête), décalage optionnel
    const zoom = s.zoom != null ? +s.zoom : (+f.zoom || 1);
    const art = f.image
      ? `<img class="tt-bg-img" src="${esc(resolve(f.image))}" alt="" draggable="false" data-w="${W}" data-h="${H}" data-top="1"
          data-x="${dx}" data-y="${dy}" data-zoom="${zoom}" data-rot="${+f.rotation || 0}">`
      : '<div class="tt-bg-empty">Illustration</div>';
    const pv = p.pistes.reduce((a, x) => a + x.pv, 0);
    const dots = Array.from({ length: 5 }, (_, i) => `<i class="${i < p.complexite ? 'on' : ''}"></i>`).join('');
    el.innerHTML = `
      <div class="ts-art">${art}</div>
      ${p.logo ? `<div class="ts-logo">${TT.iconHtml(p.logo, resolve, 'tt-ico')}</div>` : ''}
      <div class="ts-top-right">${p.puissance != null ? HEX(p.puissance) : ''}
        <div class="ts-pv" title="Points de vie"><svg viewBox="0 0 100 100"><polygon points="50,4 96,50 50,96 4,50" fill="#3c9d3a" stroke="#c8f0b0" stroke-width="6" stroke-linejoin="round"/></svg><span>${pv}</span></div></div>
      <div class="ts-cartouche"><div class="ts-name"><span>${esc(p.nom)}</span></div></div>
      <div class="ts-footer">
        <div class="ts-col"><div class="tt-dots">${dots}</div><small>Complexité</small></div>
        <div class="ts-col ts-t1">${esc(p.type1)}</div>
        <div class="ts-col ts-t2">${esc(p.type2)}</div>
      </div>`;
    TT.layoutBg(el);
    return el;
  };
  TT.finalizeSelection = async function (el, perso) {
    const t = TT.resolvedTheme(TT.normalize(perso || {}));
    await Promise.all([TT.loadFont(t.police), TT.loadFont(TT.UI_FONT)]);
    await Promise.all([...el.querySelectorAll('img')].map((im) => im.complete ? 0 : new Promise((r) => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); })));
    if (document.fonts) await document.fonts.ready;
    const box = el.querySelector('.ts-name'), span = box?.querySelector('span');
    if (span) {
      let size = 80; span.style.fontSize = size + 'px';
      while (size > 28 && (span.scrollWidth > box.clientWidth - 8 || span.offsetHeight > box.clientHeight)) { size -= 2; span.style.fontSize = size + 'px'; }
    }
    TT.layoutBg(el);
  };

  // ---------- Dos des cartes ----------
  // deck.yml : dos: {perso: image, action: image, icone: nom d'icône, theme: id}  (tout est optionnel)
  TT.renderBack = function (deckInfo, kind = 'action', opts = {}) {
    const d = deckInfo || {};
    const dos = d.dos || {};
    const t = TT.resolvedTheme(TT.normalize({ theme: dos.theme || d.theme || 'braise' }));
    const resolve = opts.resolve || ((x) => x);
    const size = kind === 'perso' ? TT.CARD : TT.ACTION;
    const { W, H } = size;
    TT._ctxIcons = Object.assign({}, TT.DECK_ICONS);
    const el = document.createElement('div');
    el.className = `tb-card tb-${kind}`;
    el.style.cssText = `${vars(t)};width:${W}px;height:${H}px`;
    if (opts.square) el.classList.add('tt-square');
    const img = dos[kind];
    if (img) {
      el.innerHTML = `<div class="tb-art"><img class="tt-bg-img" src="${esc(resolve(img))}" alt="" draggable="false" data-w="${W}" data-h="${H}" data-x="0" data-y="0" data-zoom="1" data-rot="0"></div>`;
      TT.layoutBg(el);
      return el;
    }
    const icon = dos.icone || Object.keys(d.icones || {})[0] || 'etoile';
    const ico = TT.iconHtml(icon, resolve, 'tt-ico');
    // motif : petites icônes en quinconce
    const step = 150, cols = Math.ceil(W / step) + 1, rows = Math.ceil(H / step) + 1;
    let motif = '';
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) motif += `<i style="left:${c * step + (r % 2 ? step / 2 : 0) - 40}px;top:${r * step - 30}px">${ico}</i>`;
    el.innerHTML = `
      <div class="tb-motif">${motif}</div>
      <div class="tb-frame"></div>
      <div class="tb-center">
        <div class="tb-medal">${ico}</div>
        <div class="tb-name"><span>${esc(d.nom || 'Deck')}</span></div>
        <div class="tb-kind">${kind === 'perso' ? 'Combattant' : 'Action'}</div>
      </div>`;
    return el;
  };
  TT.finalizeBack = async function (el, deckInfo) {
    const t = TT.resolvedTheme(TT.normalize({ theme: deckInfo?.dos?.theme || deckInfo?.theme || 'braise' }));
    await Promise.all([TT.loadFont(t.police), TT.loadFont(TT.UI_FONT)]);
    await Promise.all([...el.querySelectorAll('img')].map((im) => im.complete ? 0 : new Promise((r) => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); })));
    if (document.fonts) await document.fonts.ready;
    const box = el.querySelector('.tb-name'), span = box?.querySelector('span');
    if (span) {
      let size = el.classList.contains('tb-perso') ? 120 : 86; span.style.fontSize = size + 'px';
      while (size > 26 && span.scrollWidth > box.clientWidth - 10) { size -= 2; span.style.fontSize = size + 'px'; }
    }
    TT.layoutBg(el);
  };

  // ---------- Jetons ----------
  // perso.yml : jetons: [{nom: Pièce, faces: [face, pile], nombre: 1}]  (faces = icônes ; 1 seule = jeton simple)
  // + l'objet de la carte perso (objet: {icone, valeur, couleur}) : « valeur » jetons simples de cette icône (1 si pas un nombre).
  TT.TOKEN = { D: 250, GAP: 40, PAD: 40, LABEL: 220 };
  TT.tokenList = (raw) => {
    const list = (Array.isArray(raw?.jetons) ? raw.jetons : []).map((j) => (typeof j === 'string' ? { nom: j, faces: [j] } : j || {}))
      .map((j) => ({ nom: j.nom || '', faces: (Array.isArray(j.faces) ? j.faces : [j.faces || j.icone || 'etoile']).slice(0, 2), nombre: Math.max(1, Math.min(12, +j.nombre || 1)), couleur: j.couleur || null }));
    const o = raw?.objet;
    if (o && o.icone) {
      const n = /^\d+$/.test(String(o.valeur ?? '').trim()) ? +o.valeur : 1;
      list.unshift({ nom: o.nom || 'Objet', faces: [o.icone], nombre: Math.max(1, Math.min(12, n)), couleur: o.couleur || '#2f74c0', objet: true });
    }
    return list;
  };
  // Lignes de la planche : recto + verso pour un jeton à 2 faces, sinon 2 jetons simples par ligne.
  TT.tokenRows = (raw) => {
    const rows = [];
    TT.tokenList(raw).forEach((j) => {
      if (j.faces.length > 1) for (let i = 0; i < j.nombre; i++) rows.push({ j, faces: j.faces, sub: 'recto / verso', first: i === 0 });
      else for (let i = 0; i < j.nombre; i += 2) rows.push({ j, faces: j.nombre - i > 1 ? [j.faces[0], j.faces[0]] : [j.faces[0]], sub: `jeton simple × ${j.nombre}`, first: i === 0 });
    });
    return rows;
  };
  TT.tokenSize = (raw) => {
    const n = TT.tokenRows(raw).length;
    const { D, GAP, PAD, LABEL } = TT.TOKEN;
    return { W: PAD * 2 + D * 2 + GAP * 2 + LABEL, H: PAD * 2 + 70 + Math.max(1, n) * (D + GAP) - GAP };
  };
  TT.renderTokens = function (raw, opts = {}) {
    const p = TT.normalize(raw);
    const t = TT.resolvedTheme(p);
    const resolve = opts.resolve || ((x) => x);
    TT._ctxIcons = Object.assign({}, TT.DECK_ICONS, p.icones || {});
    const { W, H } = TT.tokenSize(raw);
    const el = document.createElement('div');
    el.className = 'tk-sheet';
    el.style.cssText = `${vars(t)};width:${W}px;height:${H}px;--d:${TT.TOKEN.D}px;--gap:${TT.TOKEN.GAP}px;--pad:${TT.TOKEN.PAD}px`;
    const face = (ic, j) => j.objet
      // objet : comme sur la carte perso, icône blanche sur la couleur de l'objet
      ? `<div class="tk-token tk-objet" style="--jeton:${esc(j.couleur)}">${TT.iconHtml(ic, resolve, 'tt-ico')}</div>`
      : `<div class="tk-token"${j.couleur ? ` style="--jeton:${esc(j.couleur)}"` : ''}>${TT.gameIcon(ic, { perso: p, resolve, theme: t }, 'gi tk-ico')}</div>`;
    const rows = TT.tokenRows(raw).map((r) => `<div class="tk-row">${face(r.faces[0], r.j)}${r.faces[1] ? face(r.faces[1], r.j) : '<div class="tk-none"></div>'}
      <div class="tk-label">${r.first ? `<b>${esc(r.j.nom)}</b><small>${r.sub}</small>` : ''}</div></div>`);
    el.innerHTML = `<div class="tk-head">${esc(p.nom)} · jetons (25 mm)</div>${rows.join('') || '<div class="tk-label">Aucun jeton : ajouter <code>jetons:</code> ou <code>objet:</code> au perso.yml</div>'}`;
    return el;
  };
  TT.finalizeTokens = async function (el, perso) {
    const t = TT.resolvedTheme(TT.normalize(perso || {}));
    await Promise.all([TT.loadFont(t.police), TT.loadFont(TT.UI_FONT)]);
    await Promise.all([...el.querySelectorAll('img')].map((im) => im.complete ? 0 : new Promise((r) => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); })));
  };
})();
