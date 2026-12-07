// Moteur de rendu : objet perso (issu du YAML) -> élément DOM de la carte.
// Unité de conception : 10 px = 1 mm. Carte perso 80 × 154 mm => 800 × 1540 px.
window.TT = window.TT || {};

TT.CARD = { W: 800, H: 1540, PX_PER_MM: 10, FOOTER_H: 125, CART_H: 150 };
TT.CARD.CART_TOP = TT.CARD.H - TT.CARD.FOOTER_H - TT.CARD.CART_H;

TT.DEFAULT_PERSO = () => ({
  nom: 'Nouveau perso',
  theme: 'braise',
  police: null,
  couleurs: {},
  ornement: '',
  logo: 'etoile',
  logoCadre: false,
  puissance: 1,
  objet: null,
  fond: { image: null, dx: 0, dy: 0, zoom: 1, rotation: 0 },
  complexite: 2,
  type1: 'Soutien',
  type2: 'Polyvalence',
  ancrage: 'auto',
  pistes: [{ pv: 12, fin: ['ko'], speciales: [] }],
  pouvoir: null,
});

// Complète un objet partiel avec les valeurs par défaut.
TT.normalize = function (raw) {
  const d = TT.DEFAULT_PERSO();
  const p = Object.assign(d, raw || {});
  p.couleurs = p.couleurs || {};
  p.fond = Object.assign({ image: null, dx: 0, dy: 0, zoom: 1, rotation: 0 }, p.fond || {});
  if (!Array.isArray(p.pistes) || !p.pistes.length) p.pistes = [{ pv: 12 }];
  p.pistes = p.pistes.map((t) => {
    const fin = t.fin == null ? ['ko'] : Array.isArray(t.fin) ? t.fin : [t.fin];
    return Object.assign({ pv: 10, speciales: [], boucle: null, portrait: null }, t, {
      pv: Math.max(1, Math.min(25, +t.pv || 1)),
      fin: fin.map(String),
      speciales: Array.isArray(t.speciales) ? t.speciales : [],
    });
  });
  p.puissance = p.puissance == null || p.puissance === '' ? null : p.puissance;
  p.complexite = Math.max(0, Math.min(5, +p.complexite || 0));
  return p;
};

TT.resolvedTheme = function (p) {
  const t = Object.assign({}, TT.theme(p.theme), p.couleurs || {});
  t.police = p.police || TT.theme(p.theme).police;
  return t;
};

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Rendu d'une icône (intégrée ou image) dans un élément HTML.
// Icônes propres au perso (bloc `icones:` du perso.yml) : nom -> image ou {icone, couleur}.
TT._ctxIcons = {};
// Icônes communes au deck (bloc `icones:` de deck.yml), héritées par tous les persos du deck.
TT.DECK_ICONS = {};
TT.setDeckIcons = (deckInfo) => { TT.DECK_ICONS = (deckInfo && deckInfo.icones) || {}; };
TT.mapIcon = function (ref) {
  const c = ref && TT._ctxIcons && TT._ctxIcons[ref];
  if (!c) return { ref, color: null };
  if (typeof c === 'string') return { ref: c, color: null };
  return { ref: c.image || c.icone, color: c.couleur || null };
};

TT.iconHtml = function (ref, resolve, cls = '') {
  if (!ref) return '';
  const mp = TT.mapIcon(ref);
  ref = mp.ref;
  if (mp.color && !TT.isImageRef(ref)) return TT.iconSvg(ref, `class="${cls}" style="color:${mp.color}"`);
  if (TT.isImageRef(ref)) return `<img class="${cls}" src="${esc(resolve(ref))}" alt="">`;
  return TT.iconSvg(ref, `class="${cls}"`);
};

// Icône dans un SVG : <image> ou <svg> imbriqué, centrée en (cx, cy), taille s.
function svgIcon(ref, cx, cy, s, color, resolve) {
  if (!ref) return '';
  const mp = TT.mapIcon(ref);
  ref = mp.ref; color = mp.color || color;
  const x = cx - s / 2, y = cy - s / 2;
  if (TT.isImageRef(ref)) {
    return `<image href="${esc(resolve(ref))}" x="${x}" y="${y}" width="${s}" height="${s}" preserveAspectRatio="xMidYMid meet"/>`;
  }
  const body = TT.ICONS[ref];
  if (!body) return '';
  return `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 100 100" fill="${color}" style="color:${color}">${body}</svg>`;
}

// ---------- Tuiles losanges 3D ----------
const TILE = {
  normal: { a: '#86ea69', b: '#3fbf35', l: '#2e9a2b', r: '#207a20', st: '#17601a', tx: '#ffffff', ts: '#1a6a1c' },
  max:    { a: '#ffffff', b: '#d7f6cd', l: '#9bd88d', r: '#77bb6b', st: '#3f9a37', tx: '#2f9b2c', ts: 'none' },
  ko:     { a: '#484856', b: '#22222a', l: '#141419', r: '#0b0b0e', st: '#ffffff', tx: '#ffffff', ts: 'none' },
  bonus:  { a: '#3b7380', b: '#1f4650', l: '#163840', r: '#0f2a31', st: '#cfeff5', tx: '#ffffff', ts: 'none' },
};

function tileDefs() {
  return Object.entries(TILE).map(([k, c]) =>
    `<linearGradient id="tt-g-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.a}"/><stop offset="1" stop-color="${c.b}"/></linearGradient>`
  ).join('');
}

function tileSvg(cx, cy, w, kind, label, content) {
  const c = TILE[kind];
  const s = 0.9, ww = w * s, hh = w * s, d = w * 0.3;
  const top = `${cx},${cy - hh} ${cx + ww},${cy} ${cx},${cy + hh} ${cx - ww},${cy}`;
  const left = `${cx - ww},${cy} ${cx},${cy + hh} ${cx},${cy + hh + d} ${cx - ww},${cy + d}`;
  const right = `${cx},${cy + hh} ${cx + ww},${cy} ${cx + ww},${cy + d} ${cx},${cy + hh + d}`;
  const sw = kind === 'ko' || kind === 'bonus' ? w * 0.07 : w * 0.035;
  let inner = content || '';
  if (!content && label != null && label !== '') {
    const isText = !/^\d+$/.test(String(label));
    const fs = isText ? w * 0.52 : (String(label).length > 1 ? w * 0.66 : w * 0.72);
    inner = `<text x="${cx}" y="${cy + fs * 0.05}" font-size="${fs}" fill="${c.tx}"
      ${c.ts !== 'none' ? `stroke="${c.ts}" stroke-width="${w * 0.05}" paint-order="stroke"` : ''}
      text-anchor="middle" dominant-baseline="central" font-family="${TT.UI_FONT}" font-weight="700">${esc(label)}</text>`;
  }
  return `<g class="tt-tile">
    <polygon points="${left}" fill="${c.l}" stroke="${c.st}" stroke-width="${sw}" stroke-linejoin="round"/>
    <polygon points="${right}" fill="${c.r}" stroke="${c.st}" stroke-width="${sw}" stroke-linejoin="round"/>
    <polygon points="${top}" fill="url(#tt-g-${kind})" stroke="${c.st}" stroke-width="${sw}" stroke-linejoin="round"/>
    <polygon points="${cx},${cy - hh * 0.78} ${cx + ww * 0.78},${cy} ${cx},${cy + hh * 0.78} ${cx - ww * 0.78},${cy}" fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="${w * 0.03}"/>
    ${inner}
  </g>`;
}

// Petit badge violet "+N" (même style que la puissance).
function xpBadge(cx, cy, s, text) {
  return `<g><rect x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}" rx="${s * 0.22}" fill="#5b4cc4" stroke="#ffffff" stroke-width="${s * 0.08}"/>
    <text x="${cx}" y="${cy + s * 0.03}" font-size="${s * 0.58}" fill="#fff" text-anchor="middle" dominant-baseline="central" font-family="${TT.UI_FONT}" font-weight="700">${esc(text)}</text></g>`;
}

function roundBadge(cx, cy, r, fill, stroke, icon, iconColor, resolve) {
  return `<g><circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${r * 0.14}"/>
    ${svgIcon(icon, cx, cy, r * 1.25, iconColor, resolve)}</g>`;
}

function specialSvg(sp, cx, cy, w, resolve, rightCol) {
  // côté auto : vers l'extérieur du zigzag
  const side = sp.cote === 'droite' ? 1 : sp.cote === 'gauche' ? -1 : (rightCol ? 1 : -1);
  const bx = cx + side * w * (sp.type === 'xp' ? 0.95 : 1.1), by = cy - w * 0.35, s = w * 0.78;
  switch (sp.type) {
    case 'xp': return xpBadge(bx, by, s, `+${sp.valeur ?? 1}`);
    case 'stop': return roundBadge(bx, by, s * 0.55, '#ffffff', '#b3261e', 'main', '#b3261e', resolve);
    case 'icone':
    default:
      return roundBadge(bx, by, s * 0.55, sp.fond || '#ffffff', sp.bord || '#5b4cc4', sp.icone || 'etoile', sp.couleur || '#5b4cc4', resolve);
  }
}

// ---------- Pistes de vie ----------
function tracksSvg(p, theme, resolve) {
  const { W, CART_TOP } = TT.CARD;
  const tracks = p.pistes;
  const n = tracks.length;
  const multi = n > 1;
  const anyPortrait = tracks.some((t) => t.portrait);
  const yTop = 165, yBottom = CART_TOP - 22;
  const availH = yBottom - yTop;
  const maxLen = Math.max(...tracks.map((t) => t.pv + t.fin.length));
  const portraitRows = anyPortrait ? 2.6 : 0;
  const wByH = availH / (maxLen + 1.3 + portraitRows);
  const regionLeft = p.pouvoir ? 250 : 40;
  const regionW = (W - 30) - regionLeft;
  const wByW = multi ? regionW / (n * 3 + (n - 1) * 0.7 + 0.8) : 60;
  const w = Math.min(multi ? 46 : 50, wByH, wByW);
  const trackW = 3 * w, gap = 0.7 * w;
  const anchor = p.ancrage === 'auto' ? (multi ? 'bas' : 'haut') : p.ancrage;

  let out = '';
  const rightEdge = W - 36;
  tracks.forEach((t, i) => {
    const len = t.pv + t.fin.length;
    const off = t.decalage || {};
    // colonne gauche du zigzag
    const x0 = rightEdge - (n - i) * trackW - (n - 1 - i) * gap + w + (off.dx || 0);
    const trackH = (len + 1) * w + w * 0.3;
    let y0 = anchor === 'bas' ? yBottom - trackH + w : yTop + w + (anyPortrait ? 2.6 * w : 0);
    y0 += off.dy || 0;
    const pos = (k) => ({ cx: x0 + (k % 2 ? w : 0), cy: y0 + k * w });

    // tuiles du bas vers le haut pour que les tuiles hautes recouvrent proprement
    let tiles = '';
    const spByK = {};
    t.speciales.forEach((sp) => {
      const k = t.pv - (+sp.pv);
      if (k >= 0 && k < t.pv) (spByK[k] = spByK[k] || []).push(sp);
    });
    for (let k = len - 1; k >= 0; k--) {
      const { cx, cy } = pos(k);
      let kind = 'normal', label = t.pv - k, content = '';
      if (k === 0) kind = 'max';
      if (k >= t.pv) {
        const f = t.fin[k - t.pv];
        if (f.toLowerCase() === 'ko') { kind = 'ko'; label = 'KO'; }
        else { kind = 'bonus'; label = f; }
      }
      const rep = (spByK[k] || []).find((sp) => sp.remplace);
      if (rep) {
        content = rep.type === 'xp'
          ? xpBadge(cx, cy, w * 0.85, `+${rep.valeur ?? 1}`)
          : svgIcon(rep.type === 'stop' ? 'main' : rep.icone || 'etoile', cx, cy, w * 0.9, rep.couleur || '#ffffff', resolve);
      }
      tiles += tileSvg(cx, cy, w, kind, label, content);
    }
    let badges = '';
    Object.entries(spByK).forEach(([k, list]) => {
      const { cx, cy } = pos(+k);
      list.filter((sp) => !sp.remplace).forEach((sp) => { badges += specialSvg(sp, cx, cy, w, resolve, +k % 2 === 1); });
    });

    // flèche de boucle : du bas de la piste vers la tuile visée
    let loop = '';
    if (t.boucle) {
      const kt = t.pv - (+t.boucle);
      if (kt >= 0 && kt < len) {
        const a = pos(len - 1), b = pos(kt);
        const xr = Math.max(a.cx, b.cx) + w * 0.9;
        const sx = a.cx + w * 0.95, sy = a.cy + w * 0.2;
        const ex = b.cx + w * 0.95, ey = b.cy + w * 0.15;
        const path = `M${sx},${sy} C${xr + w},${sy} ${xr + w},${ey} ${ex + w * 0.25},${ey}`;
        const ah = w * 0.42;
        loop = `<path d="${path}" fill="none" stroke="#1a1a20" stroke-width="${w * 0.2}" stroke-linecap="round"/>
          <path d="${path}" fill="none" stroke="#ffffff" stroke-width="${w * 0.1}" stroke-linecap="round"/>
          <polygon points="${ex},${ey} ${ex + ah},${ey - ah * 0.6} ${ex + ah},${ey + ah * 0.6}" fill="#ffffff" stroke="#1a1a20" stroke-width="${w * 0.05}"/>`;
      }
    }

    // portrait (cartes multi-persos)
    let portrait = '';
    if (t.portrait) {
      const { cx, cy } = pos(0);
      const py = cy - 2.3 * w, ps = w * 1.15, id = `tt-pc-${i}`;
      const dia = `${cx},${py - ps} ${cx + ps},${py} ${cx},${py + ps} ${cx - ps},${py}`;
      const img = TT.isImageRef(t.portrait)
        ? `<image href="${esc(resolve(t.portrait))}" x="${cx - ps}" y="${py - ps}" width="${ps * 2}" height="${ps * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>`
        : svgIcon(t.portrait, cx, py, ps * 1.05, theme.jeton, resolve);
      portrait = `<clipPath id="${id}"><polygon points="${dia}"/></clipPath>
        <polygon points="${dia}" fill="#fff8ec"/>${img}
        <polygon points="${dia}" fill="none" stroke="${theme.jetonBord}" stroke-width="${w * 0.12}" stroke-linejoin="round"/>
        <polygon points="${dia}" fill="none" stroke="${theme.jeton}" stroke-width="${w * 0.05}" stroke-linejoin="round"/>`;
    }
    out += `<g class="tt-track">${loop}${tiles}${badges}${portrait}</g>`;
  });
  return out;
}

// ---------- Jauge de pouvoir (côté gauche, optionnelle) ----------
function token(cx, cy, r, theme, icon, label, resolve) {
  const inner = label != null
    ? `<text x="${cx}" y="${cy + r * 0.04}" font-size="${r * 0.95}" fill="${theme.jetonBord}" text-anchor="middle" dominant-baseline="central" font-family="${TT.UI_FONT}" font-weight="700">${esc(label)}</text>`
    : svgIcon(icon, cx, cy, r * 1.2, theme.jetonBord, resolve);
  return `<g><circle cx="${cx}" cy="${cy + r * 0.12}" r="${r}" fill="#000" opacity="0.3"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="${theme.jeton}" stroke="${theme.jetonBord}" stroke-width="${r * 0.13}"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.78}" fill="none" stroke="${theme.jetonBord}" stroke-opacity="0.35" stroke-width="${r * 0.05}"/>
    ${inner}</g>`;
}

function arrowHead(x, y, angle, s, color) {
  const a = angle, c = Math.cos(a), si = Math.sin(a);
  const pt = (dx, dy) => `${x + dx * c - dy * si},${y + dx * si + dy * c}`;
  return `<polygon points="${pt(s * 0.6, 0)} ${pt(-s * 0.4, -s * 0.55)} ${pt(-s * 0.4, s * 0.55)}" fill="${color}" stroke="#1a1a20" stroke-width="${s * 0.12}" stroke-linejoin="round"/>`;
}

function powerSvg(pw, theme, resolve) {
  if (!pw || !pw.modele) return '';
  const perCase = Array.isArray(pw.icones) ? pw.icones : null;   // une icône par case (case 1 = départ)
  const n = Math.max(1, Math.min(30, +pw.cases || (perCase ? perCase.length : 6)));
  const icon = pw.icone || 'etoile';
  const iconAt = (num) => (perCase && perCase[num - 1]) || icon;
  const bonus = pw.bonus || {};
  let out = '';
  const bonusAt = (i, cx, cy, r) => bonus[i] != null ? xpBadge(cx + r * 0.85, cy - r * 0.85, r * 0.9, String(bonus[i])) : '';

  if (pw.modele === 'chaine') {
    const top = pw.posY ?? 230, bottom = TT.CARD.CART_TOP - 70;
    const x = pw.posX ?? 105;
    const step = Math.min(118, (bottom - top) / Math.max(1, n - 1 + (pw.sommet ? 0.6 : 0)));
    const r = Math.min(40, step * 0.36);
    const y0 = top + (pw.sommet ? step * 0.6 : 0);
    // flèches entre jetons (vers le haut par défaut = chargement)
    for (let i = 0; i < n - 1; i++) {
      const ya = y0 + i * step, yb = ya + step;
      const mid = (ya + yb) / 2;
      out += `<line x1="${x}" y1="${ya}" x2="${x}" y2="${yb}" stroke="${theme.jetonBord}" stroke-width="${r * 0.18}"/>`;
      out += arrowHead(x, mid, pw.sens === 'bas' ? Math.PI / 2 : -Math.PI / 2, r * 0.55, theme.jetonBord);
    }
    for (let i = 0; i < n; i++) {
      const cy = y0 + i * step;
      const num = n - i; // case 1 en bas
      out += token(x, cy, r, theme, iconAt(num), pw.numeros ? num : null, resolve);
      out += bonusAt(num, x, cy, r);
    }
    if (pw.sommet) out += xpBadge(x, top - step * 0.05, r * 1.1, pw.sommet);
  } else if (pw.modele === 'roue') {
    const cx = pw.posX ?? 220, cy = pw.posY ?? 820, R = pw.rayon ?? 135;
    const r = Math.min(42, (Math.PI * R) / n * 0.62);
    out += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${theme.jetonBord}" stroke-width="${r * 0.2}"/>`;
    for (let i = 0; i < n; i++) {
      const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / n, a1 = a0 + Math.PI / n;
      out += arrowHead(cx + R * Math.cos(a1), cy + R * Math.sin(a1), a1 + Math.PI / 2, r * 0.6, theme.jetonBord);
    }
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      const x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
      out += token(x, y, r, theme, iconAt(i + 1), pw.numeros ? i + 1 : null, resolve);
      out += bonusAt(i + 1, x, y, r);
    }
    out += token(cx, cy, r * 1.35, theme, pw.centre || icon, null, resolve);
  } else if (pw.modele === 'grille') {
    const cols = Math.max(2, +pw.colonnes || 5);
    const rows = Math.ceil(n / cols);
    const x0 = pw.posX ?? 75, yB = pw.posY ?? (TT.CARD.CART_TOP - 70);
    const step = pw.pas ?? 88, r = step * 0.36;
    const P = [];
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / cols), c = i % cols;
      const col = row % 2 ? cols - 1 - c : c;
      P.push({ x: x0 + col * step, y: yB - row * step });
    }
    for (let i = 0; i < n - 1; i++) {
      out += `<line x1="${P[i].x}" y1="${P[i].y}" x2="${P[i + 1].x}" y2="${P[i + 1].y}" stroke="${theme.jetonBord}" stroke-width="${r * 0.3}"/>`;
    }
    P.forEach((q, i) => { out += token(q.x, q.y, r, theme, icon, i + 1, resolve); out += bonusAt(i + 1, q.x, q.y, r); });
    void rows;
  }
  return `<g class="tt-power">${out}</g>`;
}

// ---------- Carte complète ----------
TT.renderCard = function (raw, opts = {}) {
  const p = TT.normalize(raw);
  const resolve = opts.resolve || ((x) => x);
  const t = TT.resolvedTheme(p);
  const { W, H, CART_TOP, CART_H, FOOTER_H } = TT.CARD;
  TT._ctxIcons = Object.assign({}, TT.DECK_ICONS, p.icones || {});

  const el = document.createElement('div');
  el.className = 'tt-card';
  el.style.cssText = `--fond:${t.fond};--cartouche:${t.cartouche};--filet:${t.filet};--nom:${t.nom};--contour:${t.contourNom};
    --footer:${t.footer};--footer-tx:${t.footerTexte};--jeton:${t.jeton};--jeton-bord:${t.jetonBord};
    --police:"${t.police}";--ui:"${TT.UI_FONT}";width:${W}px;height:${H}px;--cart-top:${CART_TOP}px;--cart-h:${CART_H}px;--footer-h:${FOOTER_H}px`;
  if (opts.square) el.classList.add('tt-square');

  const f = p.fond;
  const bg = f.image
    ? `<img class="tt-bg-img" src="${esc(resolve(f.image))}" alt="" draggable="false"
        data-x="${+f.dx || 0}" data-y="${+f.dy || 0}" data-zoom="${+f.zoom || 1}" data-rot="${+f.rotation || 0}">`
    : `<div class="tt-bg-empty">Illustration<br><small>glisser une image ici</small></div>`;

  const logo = p.logo
    ? `<div class="tt-logo ${p.logoCadre ? 'tt-logo-cadre' : ''}">${TT.iconHtml(p.logo, resolve, 'tt-ico')}</div>` : '';
  const power = p.puissance != null
    ? `<div class="tt-power-hex"><svg viewBox="0 0 100 100"><polygon points="50,3 91,26.5 91,73.5 50,97 9,73.5 9,26.5" fill="#5b4cc4" stroke="#a79cf5" stroke-width="6" stroke-linejoin="round"/></svg><span>${esc(p.puissance)}</span></div>` : '';
  const o = p.objet;
  const item = o && (o.icone || o.valeur != null)
    ? `<div class="tt-item" style="--item:${o.couleur || '#2f74c0'}">${TT.iconHtml(o.icone, resolve, 'tt-ico')}${o.valeur != null && o.valeur !== '' ? `<span>${esc(o.valeur)}</span>` : ''}</div>` : '';

  const dots = Array.from({ length: 5 }, (_, i) => `<i class="${i < p.complexite ? 'on' : ''}"></i>`).join('');
  const orn = p.ornement ? `<span class="tt-orn">${esc(p.ornement)}</span>` : '';

  el.innerHTML = `
    <div class="tt-bg">${bg}</div>
    <svg class="tt-layer" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
      <defs>${tileDefs()}</defs>
      ${powerSvg(p.pouvoir, t, resolve)}
      ${tracksSvg(p, t, resolve)}
    </svg>
    ${logo}
    <div class="tt-top-right">${item}${power}</div>
    <div class="tt-cartouche">${orn}<div class="tt-name"><span>${esc(p.nom)}</span></div>${orn}</div>
    <div class="tt-footer">
      <div class="tt-col tt-cx"><div class="tt-dots">${dots}</div><div class="tt-cx-l">Complexité</div></div>
      <div class="tt-col tt-t1">${esc(p.type1)}</div>
      <div class="tt-col tt-t2">${esc(p.type2)}</div>
    </div>`;
  TT.layoutBg(el);
  return el;
};

// Positionne l'illustration : base "cover", puis décalage / zoom / rotation.
TT.layoutBg = function (cardEl) {
  const img = cardEl.querySelector('.tt-bg-img');
  if (!img) return;
  const apply = () => {
    const W = +img.dataset.w || TT.CARD.W, H = +img.dataset.h || TT.CARD.H;
    const nw = img.naturalWidth || W, nh = img.naturalHeight || H;
    const cover = Math.max(W / nw, H / nh);
    const bw = nw * cover, bh = nh * cover;
    img.style.width = bw + 'px';
    img.style.height = bh + 'px';
    img.style.left = (W - bw) / 2 + 'px';
    img.style.top = (img.dataset.top ? 0 : (H - bh) / 2) + 'px';
    img.style.transform = `translate(${img.dataset.x}px, ${img.dataset.y}px) rotate(${img.dataset.rot}deg) scale(${img.dataset.zoom})`;
  };
  if (img.complete && img.naturalWidth) apply(); else img.addEventListener('load', apply, { once: true });
};

// Ajuste la taille du nom pour qu'il tienne dans le cartouche. À appeler une fois la carte dans le DOM.
TT.fitName = function (cardEl) {
  const box = cardEl.querySelector('.tt-name');
  const span = box && box.querySelector('span');
  if (!span) return;
  let size = 112;
  span.style.fontSize = size + 'px';
  const maxW = box.clientWidth - 10, maxH = TT.CARD.CART_H - 26;
  while (size > 30 && (span.scrollWidth > maxW || span.offsetHeight > maxH)) {
    size -= 2;
    span.style.fontSize = size + 'px';
  }
};

// Attend polices + images, puis ajuste le nom.
TT.finalize = async function (cardEl, perso) {
  const t = TT.resolvedTheme(TT.normalize(perso));
  await Promise.all([TT.loadFont(t.police), TT.loadFont(TT.UI_FONT)]);
  const imgs = [...cardEl.querySelectorAll('img')].map((im) => im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; }));
  await Promise.all(imgs);
  if (document.fonts) await document.fonts.ready;   // mesurer avec la vraie police
  TT.fitName(cardEl);
  TT.layoutBg(cardEl);
};
