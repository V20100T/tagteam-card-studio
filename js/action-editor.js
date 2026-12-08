// Éditeur de cartes action : lit perso.yml (thème, police, logo, icônes), édite actions.yml.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const slug = (s) => String(s || 'carte').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'carte';

  const DEFAULT_TYPES = [
    { id: 'attaque', label: 'Attaque', icone: 'attaque', couleur: '#d7262e' },
    { id: 'defense', label: 'Défense', icone: 'defense', couleur: '#3f74b8' },
    { id: 'soin', label: 'Soin / PV', icone: 'pv+1', couleur: '#3dbb3d' },
    { id: 'puissance', label: 'Puissance', icone: 'xp+1', couleur: '#5b4cc4' },
    { id: 'soutien', label: 'Soutien', icone: 'partenaire', couleur: '#2a8be0' },
    { id: 'controle', label: 'Contrôle', icone: 'adversaire', couleur: '#f08a24' },
    { id: 'special', label: 'Spécial', icone: 'etoile', couleur: '#8a8a96' },
  ];

  const state = {
    id: null, perso: null, cartes: [], sel: 0,
    assets: new Map(), baseUrl: '', types: DEFAULT_TYPES,
    view: 0.8, activeLine: 0, dirty: false,
  };
  const cur = () => state.cartes[state.sel];
  const ctx = () => ({ perso: TT.normalize(state.perso || {}), resolve, theme: TT.resolvedTheme(TT.normalize(state.perso || {})) });
  const resolve = (name) => TT.resolveRef(name, (n) => state.assets.get(n)?.url || (state.baseUrl + n));
  const status = (msg, err) => { const s = $('#status'); s.textContent = msg; s.classList.toggle('err', !!err); };
  const markDirty = () => { state.dirty = true; document.title = '● TagTeam — Cartes action'; };
  const markClean = () => { state.dirty = false; document.title = 'TagTeam — Cartes action'; };
  window.addEventListener('beforeunload', (e) => { if (state.dirty) { e.preventDefault(); e.returnValue = ''; } });

  // ---------- YAML ----------
  function clean(v) {
    if (Array.isArray(v)) return v.map(clean);
    if (v && typeof v === 'object') {
      const o = {};
      for (const [k, x] of Object.entries(v)) {
        const c = clean(x);
        if (c === null || c === undefined || c === '' || c === false) continue;
        if (typeof c === 'object' && !Array.isArray(c) && !Object.keys(c).length) continue;
        o[k] = c;
      }
      return o;
    }
    return v;
  }
  const toYaml = () => '# Cartes action — TagTeam Card Generator (voir SPECS.md, phase 2)\n' +
    jsyaml.dump({ cartes: clean(JSON.parse(JSON.stringify(state.cartes))) }, { lineWidth: 140, noRefs: true, flowLevel: 3, quotingType: '"' });
  const fromYaml = (txt) => {
    const o = jsyaml.load(txt || '') || {};
    return (Array.isArray(o) ? o : o.cartes || []).map((c) => Object.assign(TT.DEFAULT_ACTION(), c));
  };

  // ---------- rendu ----------
  function applyView() {
    const h = $('#holder');
    h.style.width = TT.ACTION.W * state.view + 'px';
    h.style.height = TT.ACTION.H * state.view + 'px';
    const sc = h.querySelector('.card-scaler');
    if (sc) sc.style.transform = `scale(${state.view})`;
  }
  async function renderPreview() {
    const h = $('#holder');
    if (!state.perso) { h.innerHTML = ''; return; }
    if (!cur()) { h.innerHTML = '<div class="empty-msg">Aucune carte.<br>Clique « ＋ Carte ».</div>'; return; }
    const el = TT.renderAction(cur(), state.perso, { resolve });
    const sc = document.createElement('div');
    sc.className = 'card-scaler';
    sc.appendChild(el);
    h.replaceChildren(sc);
    applyView();
    await TT.finalizeAction(el, state.perso);
  }
  function renderYaml() { $('#yaml').value = toYaml(); $('#yaml-state').textContent = ''; }
  let deb;
  const refresh = ({ form = false, list = true, yaml = true } = {}) => {
    markDirty();
    if (list) renderList();
    if (form) renderForm();
    if (yaml) renderYaml();
    clearTimeout(deb); deb = setTimeout(renderPreview, 50);
  };
  const typeOf = (id) => state.types.find((t) => t.id === id) || { id, label: id || '—', icone: 'etoile', couleur: '#777' };

  function renderPersoInfo() {
    const p = state.perso;
    if (!p) { $('#perso-info').innerHTML = 'Choisis un perso dans la liste du haut, ou depuis la page <a class="btn" href="deck.html">🗂 Decks</a>'; return; }
    const t = TT.resolvedTheme(TT.normalize(p));
    $('#perso-info').innerHTML = `<b>${esc(p.nom)}</b><br>
      <span class="sw" style="background:${t.fond}"></span><span class="sw" style="background:${t.cartouche}"></span><span class="sw" style="background:${t.encadre}"></span>
      ${esc(t.police)} · ${esc(p.type1 || '')}${p.type2 ? ' / ' + esc(p.type2) : ''}`;
    const qs = `deck=${encodeURIComponent(TT.store.deck)}&perso=${encodeURIComponent(state.id)}`;
    $('#lnk-perso').href = `perso.html?${qs}`;
    $('#lnk-actions').href = `actions.html?${qs}`;
    $('#lnk-deck').href = `deck.html#deck=${encodeURIComponent(TT.store.deck)}`;
    $('#lnk-back').href = `deck.html#${qs}`;
    $('#lnk-back').textContent = `← ${p.nom || state.id}`;
  }

  function renderList() {
    $('#card-list').innerHTML = state.cartes.map((c, i) => {
      const ty = typeOf(c.type);
      return `<li data-i="${i}" class="${i === state.sel ? 'sel' : ''}">${TT.gameIcon(ty.icone, ctx())}
        <span class="ttl">${esc(c.titre)}</span>${c.principale ? '<span class="star">★</span>' : '<span></span>'}<span class="n">x${c.exemplaires || 1}</span></li>`;
    }).join('');
    renderProfile();
  }

  // Profil : répartition des types (pondérée par les exemplaires).
  function renderProfile() {
    const counts = {};
    let total = 0;
    state.cartes.forEach((c) => { const n = Math.max(1, +c.exemplaires || 1); counts[c.type] = (counts[c.type] || 0) + n; total += n; });
    const rows = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const max = Math.max(1, ...rows.map((r) => r[1]));
    const top = rows.slice(0, 2).map(([id]) => typeOf(id).label);
    $('#profile').innerHTML = `<h3>Profil du deck — ${total} carte(s)</h3>
      ${rows.map(([id, n]) => { const ty = typeOf(id); return `<div class="pr-row">${TT.gameIcon(ty.icone, ctx())}<span>${esc(ty.label)}</span>
        <span class="pr-bar"><i style="width:${(n / max) * 100}%;background:${ty.couleur}"></i></span><span>${n}</span></div>`; }).join('')}
      ${rows.length ? `<div class="pr-hint">Dominante : <b>${esc(top.join(' + '))}</b><br>Perso : ${esc(state.perso?.type1 || '?')} / ${esc(state.perso?.type2 || '?')}</div>` : ''}`;
  }

  // ---------- formulaire ----------
  const fld = (label, html) => `<label class="f"><span>${label}</span>${html}</label>`;
  const ownIcons = () => [...new Set([...Object.keys(state.perso?.icones || {}), ...Object.keys(TT.DECK_ICONS || {})])];
  function paletteHtml() {
    const c = ctx();
    const own = ownIcons();
    const btn = (code) => `<button type="button" data-tok="{${code}}" title="{${code}}">${TT.gameIcon(code, c)}</button>`;
    return `<div class="palette" id="palette">
      ${['attaque', 'defense', 'ok', 'rate', 'partenaire', 'adversaire', 'retourner', 'perso'].map(btn).join('')}
      <span class="sep"></span>
      ${['xp+1', 'xp+2', 'xp+x', 'pv+1', 'pv+2', 'pv+x'].map(btn).join('')}
      <input id="pal-val" placeholder="+3" title="Valeur libre"><button type="button" data-tok-xp>⬢</button><button type="button" data-tok-pv>◆</button>
      ${own.length ? `<span class="sep"></span>${own.map(btn).join('')}` : ''}
      <span class="sep"></span>
      <button type="button" data-tok=":">:</button><button type="button" data-tok="→"><span class="gi gi-arrow">${TT.gameIconInner('fleche')}</span></button>
      <button type="button" data-tok="|" title="Deux colonnes">|</button><button type="button" data-tok="ENSUITE">ENSUITE</button>
      <button type="button" data-tok-label title="Libellé libre">Aa</button>
    </div>`;
  }
  function chipsHtml(line, li) {
    const c = ctx();
    return TT.tokenizeLine(line).map((k, j) => {
      let inner, cls = 'chip';
      if (k.t === 'icon') inner = TT.gameIcon(k.v, c);
      else if (k.t === 'arrow') inner = `<span class="gi gi-arrow">${TT.gameIconInner('fleche')}</span>`;
      else if (k.t === 'colon') { inner = ':'; cls += ' sym'; }
      else if (k.t === 'bar') { inner = '|'; cls += ' sym'; }
      else inner = esc(k.v);
      return `<span class="${cls}" draggable="true" data-line="${li}" data-idx="${j}" title="${k.t === 'icon' ? `{${esc(k.v)}} — double-clic pour modifier` : ''}">${inner}<button type="button" class="x" data-x="${li}:${j}">✕</button></span>`;
    }).join('');
  }
  function renderForm() {
    const a = cur();
    if (!a) { $('#form').innerHTML = ''; return; }
    const f = a.fond || {};
    const c = ctx();
    const own = ownIcons();
    const lines = Array.isArray(a.actions) ? a.actions : [];
    $('#form').innerHTML = `
      <details open><summary>Carte</summary>
        ${fld('Titre', `<input type="text" data-k="titre" value="${esc(a.titre)}">`)}
        <div class="row">
          ${fld('Type', `<select data-k="type">${state.types.map((t) => `<option value="${t.id}" ${t.id === a.type ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}</select>`)}
          ${fld('Exemplaires', `<input type="number" min="1" max="9" data-k="exemplaires" data-num value="${a.exemplaires || 1}">`)}
          <label class="f inline"><span>★ Principale</span><input type="checkbox" data-k="principale" ${a.principale ? 'checked' : ''}></label>
        </div>
      </details>
      <details open><summary>Illustration</summary>
        <div class="row">${fld(`Hauteur de l'image (baisse le bandeau du titre)`, `<span class="rng"><input type="range" data-k="hauteurImage" data-num min="${TT.ACTION.ART_MIN}" max="${TT.ACTION.ART_MAX}" step="5" value="${a.hauteurImage || TT.ACTION.ART_H}"><output>${a.hauteurImage || TT.ACTION.ART_H}</output></span>`)}
          ${a.hauteurImage ? `<button type="button" class="mini" data-reset-h title="Hauteur par défaut">↺</button>` : ''}</div>
        <div class="row"><button type="button" data-upload>📁 Importer</button><button type="button" data-url-img>🌐 Depuis une URL</button><a class="btn" target="_blank" rel="noopener" href="${TT.imageSearchUrl([state.deckInfo?.nom, state.perso?.nom, a.titre])}" title="Chercher une image sur Pinterest (deck + perso + carte)">🔎 Pinterest</a>
          ${f.image ? `<button type="button" data-reset-bg>Recentrer</button><button type="button" class="del" data-rm-bg>Retirer</button>` : ''}</div>
        ${f.image ? `<div class="hint">${esc(f.image)}</div>
          <div class="row">${fld('Zoom', `<span class="rng"><input type="range" data-bg="zoom" min="0.2" max="5" step="0.01" value="${f.zoom ?? 1}"><output>${f.zoom ?? 1}</output></span>`)}</div>
          <div class="row">${fld('Rotation', `<span class="rng"><input type="range" data-bg="rotation" min="-180" max="180" step="0.5" value="${f.rotation ?? 0}"><output>${f.rotation ?? 0}</output></span>`)}</div>`
          : '<div class="hint">Ou Ctrl+V / glisser une image sur la carte.</div>'}
      </details>
      <details open><summary>Lignes d'action <small>(glisser les éléments pour réordonner)</small></summary>
        ${lines.map((l, i) => `<div class="line-ed ${i === state.activeLine ? 'active' : ''}" data-line="${i}">
          <div class="chips" data-line="${i}">${chipsHtml(l, i)}</div>
          <div class="line-raw-row"><input type="text" data-raw="${i}" value="${esc(l)}" spellcheck="false">
          <button type="button" class="mini del" data-del-line="${i}">✕</button></div></div>`).join('')}
        <button type="button" data-add-line>＋ Ligne d'action</button>
        ${paletteHtml()}
      </details>
      <details open><summary>Texte explicatif</summary>
        <div class="text-tools">
          <button type="button" data-wrap="**" title="Gras"><b>G</b></button>
          <button type="button" data-ins="• " title="Puce">•</button>
          ${[...['attaque', 'defense', 'ok', 'rate', 'partenaire', 'adversaire', 'retourner', 'perso', 'xp', 'pv'], ...own]
            .map((k) => `<button type="button" data-ins="{${k}}" title="{${k}}">${TT.gameIcon(k, c)}</button>`).join('')}
        </div>
        <textarea id="f-texte" data-k="texte" spellcheck="true">${esc(a.texte || '')}</textarea>
      </details>`;
  }

  // ---------- événements formulaire ----------
  const form = $('#form');
  form.addEventListener('input', (e) => {
    const el = e.target, a = cur();
    if (!a) return;
    if (el.dataset.k) {
      a[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.dataset.num != null ? Math.max(1, +el.value || 1) : el.value;
      const out = el.parentElement.querySelector('output'); if (out) out.textContent = el.value;
      return refresh({ list: true });
    }
    if (el.dataset.bg) {
      a.fond[el.dataset.bg] = +el.value;
      el.parentElement.querySelector('output').textContent = el.value;
      return refresh({ list: false });
    }
    if (el.dataset.raw != null) {
      a.actions[+el.dataset.raw] = el.value;
      el.closest('.line-ed').querySelector('.chips').innerHTML = chipsHtml(el.value, +el.dataset.raw);
      return refresh({ list: false });
    }
  });
  form.addEventListener('change', (e) => { if (e.target.dataset.k === 'type' || e.target.dataset.k === 'principale') renderList(); });
  form.addEventListener('focusin', (e) => {
    const le = e.target.closest('.line-ed');
    if (le) setActiveLine(+le.dataset.line);
  });
  function setActiveLine(i) {
    state.activeLine = i;
    form.querySelectorAll('.line-ed').forEach((x) => x.classList.toggle('active', +x.dataset.line === i));
  }
  function updateLine(i, toks) {
    cur().actions[i] = TT.lineFromTokens(toks);
    refresh({ form: true, list: false });
  }
  function insertToken(tok) {
    const a = cur();
    if (!a) return;
    if (!a.actions.length) a.actions.push('');
    const i = Math.min(state.activeLine, a.actions.length - 1);
    a.actions[i] = (a.actions[i] + ' ' + tok).trim();
    refresh({ form: true, list: false });
  }
  form.addEventListener('click', (e) => {
    const le = e.target.closest('.line-ed');
    if (le) setActiveLine(+le.dataset.line);
    const b = e.target.closest('button');
    if (!b) return;
    const a = cur();
    if (b.dataset.x) {
      const [li, j] = b.dataset.x.split(':').map(Number);
      const toks = TT.tokenizeLine(a.actions[li]); toks.splice(j, 1);
      return updateLine(li, toks);
    }
    if (b.dataset.tok) return insertToken(b.dataset.tok);
    if (b.matches('[data-tok-xp],[data-tok-pv]')) {
      let v = ($('#pal-val').value || '+1').trim(); if (!/^[+-]/.test(v)) v = '+' + v;
      return insertToken(`{${b.matches('[data-tok-xp]') ? 'xp' : 'pv'}${v}}`);
    }
    if (b.matches('[data-tok-label]')) { const v = prompt('Libellé (affiché en capitales) :', 'ENSUITE'); if (v) insertToken(v.replace(/[{}|:]/g, '')); return; }
    if (b.matches('[data-add-line]')) { a.actions.push(''); state.activeLine = a.actions.length - 1; return refresh({ form: true, list: false }); }
    if (b.dataset.delLine != null) { a.actions.splice(+b.dataset.delLine, 1); state.activeLine = 0; return refresh({ form: true, list: false }); }
    if (b.dataset.wrap || b.dataset.ins) {
      const ta = $('#f-texte'), s0 = ta.selectionStart, s1 = ta.selectionEnd, v = ta.value;
      const ins = b.dataset.wrap ? b.dataset.wrap + v.slice(s0, s1) + b.dataset.wrap : b.dataset.ins;
      ta.value = v.slice(0, s0) + ins + v.slice(s1);
      ta.focus(); ta.selectionStart = ta.selectionEnd = s0 + ins.length;
      a.texte = ta.value;
      return refresh({ list: false });
    }
    if (b.matches('[data-upload]')) return $('#file-any').click();
    if (b.matches('[data-url-img]')) return importFromUrl();
    if (b.matches('[data-reset-h]')) { delete a.hauteurImage; return refresh({ form: true, list: false }); }
    if (b.matches('[data-reset-bg]')) { Object.assign(a.fond, { dx: 0, dy: 0, zoom: 1, rotation: 0 }); return refresh({ form: true, list: false }); }
    if (b.matches('[data-rm-bg]')) { a.fond.image = null; return refresh({ form: true, list: false }); }
  });
  form.addEventListener('dblclick', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    const li = +chip.dataset.line, j = +chip.dataset.idx;
    const toks = TT.tokenizeLine(cur().actions[li]);
    const k = toks[j];
    if (k.t !== 'icon' && k.t !== 'label') return;
    const v = prompt(k.t === 'icon' ? 'Code de l\'icône (ex. pv+3, xp+x, defense) :' : 'Libellé :', k.v);
    if (v) { k.v = v.replace(/[{}]/g, ''); updateLine(li, toks); }
  });

  // glisser-déposer des éléments (dans une ligne ou d'une ligne à l'autre)
  let dragSrc = null;
  form.addEventListener('dragstart', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    dragSrc = { li: +chip.dataset.line, j: +chip.dataset.idx };
    chip.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', 'chip');
  });
  form.addEventListener('dragend', () => { dragSrc = null; form.querySelectorAll('.dragging,.drop-before,.over').forEach((x) => x.classList.remove('dragging', 'drop-before', 'over')); });
  form.addEventListener('dragover', (e) => {
    if (!dragSrc) return;
    const zone = e.target.closest('.chips');
    if (!zone) return;
    e.preventDefault(); e.stopPropagation();
    form.querySelectorAll('.drop-before,.over').forEach((x) => x.classList.remove('drop-before', 'over'));
    const chip = e.target.closest('.chip');
    if (chip) chip.classList.add('drop-before'); else zone.classList.add('over');
  });
  form.addEventListener('drop', (e) => {
    if (!dragSrc) return;
    const zone = e.target.closest('.chips');
    if (!zone) return;
    e.preventDefault(); e.stopPropagation();
    const a = cur();
    const li = +zone.dataset.line;
    const chip = e.target.closest('.chip');
    const src = TT.tokenizeLine(a.actions[dragSrc.li]);
    const [tok] = src.splice(dragSrc.j, 1);
    if (li === dragSrc.li) {
      let to = chip ? +chip.dataset.idx : src.length;
      if (chip && to > dragSrc.j) to -= 1;
      src.splice(to, 0, tok);
      a.actions[li] = TT.lineFromTokens(src);
    } else {
      const dst = TT.tokenizeLine(a.actions[li]);
      dst.splice(chip ? +chip.dataset.idx : dst.length, 0, tok);
      a.actions[dragSrc.li] = TT.lineFromTokens(src);
      a.actions[li] = TT.lineFromTokens(dst);
    }
    dragSrc = null;
    refresh({ form: true, list: false });
  });

  // ---------- liste ----------
  $('#card-list').addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (!li) return;
    state.sel = +li.dataset.i; state.activeLine = 0;
    renderList(); renderForm(); renderPreview();
  });
  $('#btn-add').addEventListener('click', () => {
    state.cartes.splice(state.sel + 1, 0, TT.DEFAULT_ACTION());
    state.sel = Math.min(state.sel + 1, state.cartes.length - 1);
    refresh({ form: true });
  });
  $('#btn-dup').addEventListener('click', () => {
    if (!cur()) return;
    const c = JSON.parse(JSON.stringify(cur())); c.titre += ' (copie)'; c.principale = false;
    state.cartes.splice(state.sel + 1, 0, c); state.sel++;
    refresh({ form: true });
  });
  const move = (d) => {
    const j = state.sel + d;
    if (!cur() || j < 0 || j >= state.cartes.length) return;
    [state.cartes[state.sel], state.cartes[j]] = [state.cartes[j], state.cartes[state.sel]];
    state.sel = j; refresh();
  };
  $('#btn-up').addEventListener('click', () => move(-1));
  $('#btn-down').addEventListener('click', () => move(1));
  $('#btn-del').addEventListener('click', () => {
    if (!cur() || !confirm(`Supprimer « ${cur().titre} » ?`)) return;
    state.cartes.splice(state.sel, 1); state.sel = Math.max(0, state.sel - 1);
    refresh({ form: true });
  });

  // ---------- images ----------
  async function importFromUrl(url) {
    url = url || prompt("Adresse de l'image (clic droit sur l'image → « Copier l'adresse de l'image ») :");
    if (!url || !cur()) return;
    status('Téléchargement…');
    try { const blob = await TT.fetchImageUrl(url); setImage(blob); cur().fond.source = url.trim(); refresh({ list: false }); }
    catch (e) { status('Image impossible à récupérer : ' + e.message, true); }
  }
  function setImage(blob) {
    const a = cur();
    if (!a) return;
    const ext = (blob.type.split('/')[1] || 'png').replace('jpeg', 'jpg').replace('svg+xml', 'svg');
    let base = `actions/${slug(a.titre)}`, name = `${base}.${ext}`, n = 2;
    while (state.cartes.some((c) => c !== a && c.fond?.image === name)) name = `${base}-${n++}.${ext}`;
    const old = state.assets.get(name); if (old) URL.revokeObjectURL(old.url);
    state.assets.set(name, { blob, url: URL.createObjectURL(blob), dirty: true });
    a.fond = { image: name, dx: 0, dy: 0, zoom: 1, rotation: 0 };
    refresh({ form: true, list: false });
    status(`Image « ${name} » importée (écrite à l'enregistrement).`);
  }
  $('#file-any').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) setImage(f); e.target.value = ''; });
  document.addEventListener('paste', (e) => {
    if (e.target.matches('textarea, input[type=text]')) return;
    const it = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
    if (it) { e.preventDefault(); setImage(it.getAsFile()); }
  });
  const stage = $('#stage');
  stage.addEventListener('dragover', (e) => { if (dragSrc) return; e.preventDefault(); stage.classList.add('drop'); });
  stage.addEventListener('dragleave', () => stage.classList.remove('drop'));
  stage.addEventListener('drop', async (e) => {
    e.preventDefault(); stage.classList.remove('drop');
    const f = [...e.dataTransfer.files].find((x) => x.type.startsWith('image/'));
    if (f) return setImage(f);
    const url = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
    if (url) {
      await importFromUrl(url.split('\n')[0]);
    }
  });
  let drag = null;
  const holder = $('#holder');
  holder.addEventListener('pointerdown', (e) => {
    const a = cur();
    if (!a?.fond?.image || !e.target.closest('.ta-art')) return;
    drag = { sx: e.clientX, sy: e.clientY, x: +a.fond.dx || 0, y: +a.fond.dy || 0 };
    holder.setPointerCapture(e.pointerId);
  });
  holder.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const f = cur().fond;
    f.dx = Math.round(drag.x + (e.clientX - drag.sx) / state.view);
    f.dy = Math.round(drag.y + (e.clientY - drag.sy) / state.view);
    const img = holder.querySelector('.tt-bg-img');
    if (img) { img.dataset.x = f.dx; img.dataset.y = f.dy; TT.layoutBg(holder.querySelector('.ta-card')); }
  });
  holder.addEventListener('pointerup', () => { if (drag) { drag = null; refresh({ form: true, list: false }); } });
  holder.addEventListener('wheel', (e) => {
    const f = cur()?.fond;
    if (!f?.image || !e.target.closest('.ta-art')) return;
    e.preventDefault();
    if (e.shiftKey) f.rotation = Math.round(((+f.rotation || 0) + Math.sign(e.deltaY || e.deltaX)) * 2) / 2;
    else f.zoom = Math.round(Math.max(0.2, Math.min(5, (+f.zoom || 1) * (e.deltaY < 0 ? 1.04 : 1 / 1.04))) * 1000) / 1000;
    const img = holder.querySelector('.tt-bg-img');
    if (img) { img.dataset.zoom = f.zoom; img.dataset.rot = f.rotation; TT.layoutBg(holder.querySelector('.ta-card')); }
    clearTimeout(deb); deb = setTimeout(() => refresh({ form: true, list: false }), 300);
  }, { passive: false });

  // ---------- YAML à la main ----------
  let ydeb;
  $('#yaml').addEventListener('input', () => {
    clearTimeout(ydeb);
    ydeb = setTimeout(() => {
      try {
        state.cartes = fromYaml($('#yaml').value);
        state.sel = Math.min(state.sel, Math.max(0, state.cartes.length - 1));
        $('#yaml-state').textContent = '✓';
        refresh({ form: true, yaml: false });
      } catch (err) { $('#yaml-state').textContent = '⚠ ' + err.reason; }
    }, 400);
  });
  $('#rng-view').addEventListener('input', (e) => { state.view = e.target.value / 100; applyView(); });

  // ---------- chargement / enregistrement ----------
  const connected = () => TT.store.connected;
  function resetAssets() { state.assets.forEach((a) => URL.revokeObjectURL(a.url)); state.assets.clear(); }
  async function loadTypes() {
    try {
      const r = await fetch('config/types.yml');
      if (r.ok) { const o = jsyaml.load(await r.text()); if (o?.types?.length) state.types = o.types; }
    } catch { /* types par défaut */ }
  }
  async function openFromFolder(id) {
    const { yaml, actionsYaml, files } = await TT.store.load(id);
    resetAssets();
    files.forEach((blob, name) => state.assets.set(name, { blob, url: URL.createObjectURL(blob), dirty: false }));
    state.id = id; state.baseUrl = '';
    state.perso = jsyaml.load(yaml) || {};
    state.cartes = fromYaml(actionsYaml);
    afterOpen();
    status(`Actions de « ${id} » ouvertes${actionsYaml ? '' : ' (nouveau fichier actions.yml)'}.`);
  }
  async function openFromServer(id) {
    const base = `decks/${TT.store.deck}/${id}/`;
    const r = await fetch(base + 'perso.yml');
    if (!r.ok) throw new Error(`${base}perso.yml introuvable`);
    resetAssets();
    state.perso = jsyaml.load(await r.text()) || {};
    const ra = await fetch(base + 'actions.yml');
    state.cartes = ra.ok ? fromYaml(await ra.text()) : [];
    state.id = id; state.baseUrl = base;
    afterOpen();
    status(`Deck fourni, en lecture seule : copie-le dans « Mes decks » (page Decks)${TT.LOCAL ? ' ou connecte le dossier' : ''} pour enregistrer.`);
  }
  function afterOpen() {
    state.sel = 0; state.activeLine = 0;
    renderPersoInfo(); renderList(); renderForm(); renderYaml(); renderPreview();
    markClean();
    history.replaceState(null, '', `?deck=${encodeURIComponent(TT.store.deck)}&perso=${encodeURIComponent(state.id)}`);
  }
  async function refreshPersoList(select) {
    const decks = await TT.store.listDecks();
    if (decks.length && !decks.some((d) => d.id === TT.store.deck)) TT.store.deck = decks[0].id;
    const dk = decks.find((d) => d.id === TT.store.deck);
    state.deckInfo = dk ? (jsyaml.load(dk.yaml) || {}) : {};
    TT.setDeckIcons(state.deckInfo);
    $('#sel-deck').innerHTML = decks.map((d) => `<option value="${d.id}" ${d.id === TT.store.deck ? 'selected' : ''}>${(jsyaml.load(d.yaml) || {}).nom || d.id}${d.source === 'navigateur' ? ' ★ mes decks' : ''}</option>`).join('');
    const ids = await TT.store.list();
    $('#sel-perso').innerHTML = `<option value="">— ${ids.length} perso(s) —</option>` + ids.map((i) => `<option ${i === select ? 'selected' : ''}>${i}</option>`).join('');
  }
  $('#sel-deck').addEventListener('change', async (e) => {
    if (state.dirty && !confirm('Modifications non enregistrées : changer de deck quand même ?')) { e.target.value = TT.store.deck; return; }
    TT.store.deck = e.target.value;
    if (!TT.store.connected) { location.href = `?deck=${encodeURIComponent(e.target.value)}`; return; }
    await refreshPersoList();
    state.perso = null; state.cartes = []; state.id = null;
    renderPersoInfo(); renderList(); renderForm(); renderPreview(); markClean();
  });
  $('#sel-perso').addEventListener('change', async (e) => {
    if (!e.target.value) return;
    if (state.dirty && !confirm('Modifications non enregistrées : changer de perso quand même ?')) { e.target.value = state.id || ''; return; }
    if (!TT.store.connected) { location.href = `?deck=${encodeURIComponent(TT.store.deck)}&perso=${encodeURIComponent(e.target.value)}`; return; }
    openFromFolder(e.target.value).catch((er) => status(er.message, true));
  });
  $('#btn-root').addEventListener('click', async () => {
    if (!TT.store.supported) return status("Ce navigateur ne permet pas d'écrire dans un dossier : utilise Chromium.", true);
    try {
      if (TT.store.root && $('#btn-root').dataset.reconnect) {
        if (await TT.store.reconnect()) { delete $('#btn-root').dataset.reconnect; $('#btn-root').textContent = '📁 Dossier decks'; }
      } else await TT.store.pick();
      await refreshPersoList(state.id);
      status(`Dossier « ${TT.store.root.name} » connecté.`);
      if (state.id && !state.dirty) await openFromFolder(state.id).catch(() => {});
    } catch (e) { if (e.name !== 'AbortError') status(e.message, true); }
  });
  $('#btn-save').addEventListener('click', async () => {
    if (!state.id) return status('Aucun perso ouvert.', true);
    const text = toYaml();
    try {
      if (connected()) {
        await TT.store.save(state.id, text, state.assets, 'actions.yml');
        markClean();
        status(`Enregistré : ${TT.store.where(state.id)}/actions.yml`);
      } else {
        TT.store.download('actions.yml', text);
        status('Deck en lecture seule : actions.yml téléchargé. Pour enregistrer, copie le deck dans « Mes decks » (page Decks).');
      }
    } catch (e) { status(e.message, true); }
  });

  // ---------- export ----------
  async function exportCard(a, index) {
    const off = $('#offscreen');
    const el = TT.renderAction(a, state.perso, { resolve });
    off.replaceChildren(el);
    await TT.finalizeAction(el, state.perso);
    const blob = await TT.exportPng(el, state.perso, {
      dpi: +$('#sel-dpi').value, round: $('#chk-round').checked, width: TT.ACTION.W, height: TT.ACTION.H,
    });
    off.replaceChildren();
    const base = `action-${String(index + 1).padStart(2, '0')}-${slug(a.titre)}`;
    const n = $('#chk-copies').checked ? Math.max(1, +a.exemplaires || 1) : 1;
    const names = n === 1 ? [`${base}.png`] : Array.from({ length: n }, (_, k) => `${base}-${k + 1}.png`);
    for (const name of names) {
      if (connected()) await TT.store.saveExport(state.id, name, blob);
      else TT.store.download(`${state.id}-${name}`, blob);
    }
    return names.length;
  }
  $('#btn-png').addEventListener('click', async () => {
    if (!cur()) return;
    status('Export en cours…');
    try { const n = await exportCard(cur(), state.sel); status(`${n} PNG ${connected() ? `écrit(s) dans ${state.id}/export/` : 'téléchargé(s)'}.`); }
    catch (e) { console.error(e); status('Export impossible : ' + (e.message || e), true); }
  });
  $('#btn-png-all').addEventListener('click', async () => {
    let total = 0;
    try {
      for (let i = 0; i < state.cartes.length; i++) {
        status(`Export ${i + 1}/${state.cartes.length}…`);
        total += await exportCard(state.cartes[i], i);
      }
      status(`${total} PNG ${connected() ? `écrits dans ${state.id}/export/` : 'téléchargés'}.`);
    } catch (e) { console.error(e); status('Export impossible : ' + (e.message || e), true); }
  });

  // ---------- démarrage ----------
  // petit écran : la carte tient en largeur
  if (innerWidth <= 1000) { state.view = Math.max(0.3, Math.min(0.8, (innerWidth - 32) / TT.ACTION.W)); $('#rng-view').value = state.view * 100; }
  (async () => {
    TT.loadFont(TT.UI_FONT);
    await loadTypes();
    const q = new URLSearchParams(location.search);
    if (q.get('deck')) TT.store.deck = q.get('deck');
    if (q.get('vue')) { state.view = +q.get('vue'); $('#rng-view').value = state.view * 100; }
    const r = await TT.store.restore().catch(() => null);
    await refreshPersoList(q.get('perso'));
    if (r === 'prompt') { $('#btn-root').dataset.reconnect = '1'; $('#btn-root').textContent = `🔓 Reconnecter « ${TT.store.root.name} »`; }
    const id = q.get('perso');
    renderPersoInfo();
    if (id) {
      try {
        if (TT.store.connected) { await openFromFolder(id); $('#sel-perso').value = id; }
        else await openFromServer(id);
      } catch (e) {
        try { await openFromServer(id); } catch (e2) { status(e2.message, true); }
      }
    }
    if (q.get('carte')) { state.sel = Math.min(+q.get('carte'), state.cartes.length - 1); renderList(); renderForm(); renderPreview(); }
  })();
})();
