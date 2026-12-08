// Éditeur : formulaire <-> état <-> YAML <-> aperçu.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const state = {
    id: 'nouveau-perso',
    perso: TT.DEFAULT_PERSO(),
    assets: new Map(),   // nom de fichier -> { blob, url, dirty }
    baseUrl: '',         // pour ?perso=chemin (chargement par URL)
    view: 0.55,
  };

  // ---------- utilitaires ----------
  const slug = (s) => String(s || 'perso').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'perso';
  const status = (msg, err) => { const s = $('#status'); s.textContent = msg; s.classList.toggle('err', !!err); };
  const getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
  const setPath = (obj, path, val) => {
    const ks = path.split('.'); let o = obj;
    ks.slice(0, -1).forEach((k, i) => { if (o[k] == null) o[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; o = o[k]; });
    const last = ks[ks.length - 1];
    if (val === undefined) delete o[last]; else o[last] = val;
  };
  const resolve = (name) => TT.resolveRef(name, (n) => state.assets.get(n)?.url || (state.baseUrl + n));

  function addAsset(name, blob) {
    const old = state.assets.get(name);
    if (old) URL.revokeObjectURL(old.url);
    state.assets.set(name, { blob, url: URL.createObjectURL(blob), dirty: true });
  }
  const extOf = (file) => (file.type.split('/')[1] || 'png').replace('jpeg', 'jpg').replace('svg+xml', 'svg');

  // ---------- YAML ----------
  function clean(v) {
    if (Array.isArray(v)) return v.map(clean);
    if (v && typeof v === 'object') {
      const o = {};
      for (const [k, x] of Object.entries(v)) {
        const c = clean(x);
        if (c === null || c === undefined || c === '') continue;
        if (typeof c === 'object' && !Array.isArray(c) && !Object.keys(c).length) continue;
        if (Array.isArray(c) && !c.length && k !== 'speciales') continue;
        o[k] = c;
      }
      return o;
    }
    return v;
  }
  function toYaml(p) {
    const c = clean(JSON.parse(JSON.stringify(p)));
    (c.pistes || []).forEach((t) => { if (Array.isArray(t.fin) && t.fin.length === 1) t.fin = t.fin[0]; });
    return '# Carte perso — TagTeam Card Generator (voir SPECS.md pour le détail des champs)\n' +
      jsyaml.dump(c, { lineWidth: 120, noRefs: true, flowLevel: 3, quotingType: '"' });
  }

  // ---------- rendu ----------
  let renderToken = 0;
  async function render({ yaml = true, form = false } = {}) {
    const tok = ++renderToken;
    const card = TT.renderCard(state.perso, { resolve });
    const scaler = document.createElement('div');
    scaler.className = 'card-scaler';
    scaler.appendChild(card);
    $('#holder').replaceChildren(scaler);
    applyView();
    if (yaml) { $('#yaml').value = toYaml(state.perso); $('#yaml-state').textContent = ''; }
    const qs = `deck=${encodeURIComponent(TT.store.deck)}&perso=${encodeURIComponent(state.id)}`;
    $('#lnk-actions').href = `actions.html?${qs}`;
    $('#lnk-perso').href = `perso.html?${qs}`;
    $('#lnk-deck').href = `deck.html#deck=${encodeURIComponent(TT.store.deck)}`;
    $('#lnk-back').href = `deck.html#${qs}`;
    $('#lnk-back').textContent = `← ${state.perso.nom || state.id}`;
    if (form) buildForm();
    await TT.finalize(card, state.perso);
    if (tok !== renderToken) return;
  }
  function applyView() {
    const h = $('#holder');
    const sc = h.querySelector('.card-scaler');
    if (sc) sc.style.transform = `scale(${state.view})`;
    h.style.width = TT.CARD.W * state.view + 'px';
    h.style.height = TT.CARD.H * state.view + 'px';
  }
  let deb;
  const rerender = () => { clearTimeout(deb); deb = setTimeout(() => render(), 60); };

  // Travail non enregistré : le navigateur demande confirmation avant de quitter la page.
  let saved = null;
  const markSaved = () => { saved = $('#yaml').value; };
  window.addEventListener('beforeunload', (e) => {
    if (saved !== null && ($('#yaml').value !== saved || [...state.assets.values()].some((a) => a.dirty))) { e.preventDefault(); e.returnValue = ''; }
  });

  // ---------- formulaire ----------
  const ICON_OPTS = (cur, allowNone = true, opts = {}) => {
    let h = allowNone ? `<option value="">— aucun —</option>` : '';
    if (TT.isImageRef(cur)) h += `<option value="${cur}" selected>🖼 ${cur}</option>`;
    const own = Object.keys(state.perso.icones || {});
    const deckOwn = Object.keys(TT.DECK_ICONS || {}).filter((n) => !own.includes(n));
    const grp = (label, list) => list.length ? `<optgroup label="${label}">${list.map((n) => `<option ${n === cur ? 'selected' : ''}>${n}</option>`).join('')}</optgroup>` : '';
    if ((own.length || deckOwn.length) && !opts.noOwn) h += grp('Icônes du perso', own) + grp('Icônes du deck', deckOwn) + `<optgroup label="Icônes intégrées">`;
    h += TT.ICON_NAMES.map((n) => `<option ${n === cur ? 'selected' : ''}>${n}</option>`).join('');
    if ((own.length || deckOwn.length) && !opts.noOwn) h += '</optgroup>';
    return h;
  };
  const field = (label, html, cls = '') => `<label class="f ${cls}"><span>${label}</span>${html}</label>`;
  const num = (path, min, max, step = 1) => `<input type="number" data-path="${path}" data-type="num" min="${min}" max="${max}" step="${step}" value="${getPath(state.perso, path) ?? ''}">`;
  const txt = (path, ph = '', list = '') => `<input type="text" data-path="${path}" value="${String(getPath(state.perso, path) ?? '').replace(/"/g, '&quot;')}" placeholder="${ph}" ${list ? `list="${list}"` : ''}>`;
  const chk = (path) => `<input type="checkbox" data-path="${path}" data-type="bool" ${getPath(state.perso, path) ? 'checked' : ''}>`;
  const iconField = (path, assetBase, allowNone = true, opts = {}) =>
    `<span class="icon-field"><select data-path="${path}">${ICON_OPTS(getPath(state.perso, path), allowNone, opts)}</select>
     <button type="button" class="mini" data-upload="${path}" data-asset="${assetBase}" title="Importer une image">📁</button><button type="button" class="mini" data-url="${path}" data-asset="${assetBase}" title="Image depuis une URL du web">🌐</button></span>`;
  const range = (path, min, max, step) => `<span class="rng"><input type="range" data-path="${path}" data-type="num" min="${min}" max="${max}" step="${step}" value="${getPath(state.perso, path) ?? 0}"><output>${getPath(state.perso, path) ?? 0}</output></span>`;

  const TYPE1 = ['Soutien', 'Contrôle', 'Dégâts élevés', 'Protection', 'Tension', 'Montée en puissance', 'Manipulation de la puissance', 'Attaque', 'Défense', 'Magie'];
  const TYPE2 = ['Polyvalence', 'Riposte', 'Immortalité', 'Métamorphose', 'Persistance', 'Résistance', 'Contrôle', 'Protection', 'Soin', 'Invocation'];

  function buildForm() {
    const p = state.perso;
    const t = TT.resolvedTheme(TT.normalize(p));
    const colorKeys = [['fond', 'Fond carte'], ['cartouche', 'Cartouche'], ['filet', 'Filets'], ['nom', 'Nom'], ['contourNom', 'Contour nom'],
      ['footer', 'Pied'], ['footerTexte', 'Texte pied'], ['jeton', 'Jetons pouvoir'], ['jetonBord', 'Bord jetons'], ['encadre', 'Encadré actions']];

    const tracks = TT.normalize(p).pistes.map((tr, i) => {
      const sp = (p.pistes[i].speciales || []).map((s, j) => {
        const b = `pistes.${i}.speciales.${j}`;
        return `<div class="sp-row">
          ${num(b + '.pv', 1, 25)}
          <select data-path="${b}.type">${['xp', 'stop', 'icone'].map((o) => `<option ${o === s.type ? 'selected' : ''}>${o}</option>`).join('')}</select>
          ${s.type === 'xp' ? num(b + '.valeur', 1, 9) : s.type === 'icone' ? iconField(b + '.icone', `special-${i + 1}-${j + 1}`, false) : '<span></span>'}
          <select data-path="${b}.cote" title="Côté du badge (auto = vers l'extérieur)"><option value="">auto</option><option value="gauche" ${s.cote === 'gauche' ? 'selected' : ''}>◀</option><option value="droite" ${s.cote === 'droite' ? 'selected' : ''}>▶</option></select>
          <label title="Sur la tuile au lieu du chiffre"><input type="checkbox" data-path="${b}.remplace" data-type="bool" ${s.remplace ? 'checked' : ''}>sur</label>
          <button type="button" class="mini del" data-del="${b}">✕</button></div>`;
      }).join('');
      const fin = Array.isArray(p.pistes[i].fin) ? p.pistes[i].fin.join(', ') : (p.pistes[i].fin ?? 'ko');
      return `<fieldset class="track"><legend>Piste ${i + 1} ${p.pistes.length > 1 ? `<button type="button" class="mini del" data-del="pistes.${i}">✕</button>` : ''}</legend>
        <div class="row">${field('PV max', num(`pistes.${i}.pv`, 1, 25))}
          ${field('Fin (ex. ko, ko, +1)', `<input type="text" data-path="pistes.${i}.fin" data-type="list" value="${fin}">`)}
          ${field('Boucle vers PV', num(`pistes.${i}.boucle`, 1, 25))}</div>
        ${p.pistes.length > 1 || tr.portrait ? field('Portrait', iconField(`pistes.${i}.portrait`, `portrait-${i + 1}`)) : ''}
        <div class="sp-head">Cases spéciales <button type="button" class="mini" data-add-sp="${i}">＋</button></div>
        <div class="sp-legend"><span>PV</span><span>type</span><span>valeur / icône</span><span>côté</span></div>
        ${sp}
      </fieldset>`;
    }).join('');

    const pw = p.pouvoir;
    const pwHtml = !pw ? '' : `
      <div class="row">${field('Cases', num('pouvoir.cases', 1, 30))}${field('Icône jetons', iconField('pouvoir.icone', 'pouvoir', false))}</div>
      ${field('Icône par case (optionnel, case 1 d\'abord, ex. lune-nouvelle, lune-croissant…)', `<input type="text" data-path="pouvoir.icones" data-type="list" value="${(pw.icones || []).join(', ')}" placeholder="lune-nouvelle, lune-croissant, lune-demi, lune-gibbeuse, lune-pleine">`)}
      <div class="row">
        ${pw.modele === 'chaine' ? field('Badge sommet', txt('pouvoir.sommet', '+3')) + field('Sens', `<select data-path="pouvoir.sens"><option value="haut">▲ haut</option><option value="bas" ${pw.sens === 'bas' ? 'selected' : ''}>▼ bas</option></select>`) : ''}
        ${pw.modele === 'roue' ? field('Icône centre', iconField('pouvoir.centre', 'pouvoir-centre')) + field('Rayon', num('pouvoir.rayon', 60, 260)) : ''}
        ${pw.modele === 'grille' ? field('Colonnes', num('pouvoir.colonnes', 2, 6)) + field('Pas', num('pouvoir.pas', 50, 120)) : ''}
      </div>
      <div class="row">${pw.modele !== 'grille' ? field('Numéros', chk('pouvoir.numeros'), 'inline') : ''}
        ${field('Bonus (case:texte)', `<input type="text" data-path="pouvoir.bonus" data-type="map" value="${Object.entries(pw.bonus || {}).map(([k, v]) => `${k}:${v}`).join(', ')}" placeholder="3:+1, 6:+1">`)}</div>
      <div class="row">${field('Position X', num('pouvoir.posX', 0, 800))}${field('Position Y', num('pouvoir.posY', 0, 1540))}</div>`;

    $('#form').innerHTML = `
      <datalist id="dl-t1">${TYPE1.map((x) => `<option>${x}</option>`).join('')}</datalist>
      <datalist id="dl-t2">${TYPE2.map((x) => `<option>${x}</option>`).join('')}</datalist>

      <details open><summary>Identité &amp; thème</summary>
        ${field('Nom', txt('nom'))}
        <div class="row">
          ${field('Thème', `<select data-path="theme" data-rebuild>${TT.THEMES.map((th) => `<option value="${th.id}" ${th.id === p.theme ? 'selected' : ''}>${th.label}</option>`).join('')}</select>`)}
          ${field('Police du nom', `<select data-path="police"><option value="">(celle du thème : ${TT.theme(p.theme).police})</option>${TT.FONTS.map((f) => `<option ${f === p.police ? 'selected' : ''}>${f}</option>`).join('')}</select>`)}
        </div>
        ${field('Ornements autour du nom', txt('ornement', '✦'))}
        <div class="colors">${colorKeys.map(([k, l]) => `<label class="col ${p.couleurs?.[k] ? 'set' : ''}" title="${l}">
          <input type="color" data-path="couleurs.${k}" value="${t[k]}"><span>${l}</span>
          ${p.couleurs?.[k] ? `<button type="button" class="mini" data-del="couleurs.${k}" title="Revenir au thème">↺</button>` : ''}</label>`).join('')}</div>
      </details>

      <details open><summary>En-tête</summary>
        <div class="row">${field('Logo', iconField('logo', 'logo'))}${field('Cadre', chk('logoCadre'), 'inline')}</div>
        <div class="row">${field('Puissance (XP départ)', num('puissance', 0, 9))}
          ${field('Objet', `<input type="checkbox" data-toggle="objet" ${p.objet ? 'checked' : ''}>`, 'inline')}</div>
        ${p.objet ? `<div class="row">${field('Icône objet', iconField('objet.icone', 'objet'))}${field('Valeur', num('objet.valeur', 0, 9))}
          ${field('Couleur', `<input type="color" data-path="objet.couleur" value="${p.objet.couleur || '#2f74c0'}">`)}</div>` : ''}
      </details>

      <details ${Object.keys(p.icones || {}).length ? 'open' : ''}><summary>Icônes du perso <small>(jetons, transformations… utilisables sur la carte perso et les cartes action)</small></summary>
        ${Object.entries(p.icones || {}).map(([n, ic]) => `<div class="own-row">
          <input type="text" value="${n}" data-rename="${n}" title="Nom de code : {${n}} dans les cartes action">
          ${iconField(`icones.${n}.icone`, `icone-${n}`, false, { noOwn: true })}
          <input type="color" data-path="icones.${n}.couleur" value="${(ic && ic.couleur) || '#333333'}" title="Couleur (icônes intégrées)">
          <button type="button" class="mini del" data-del="icones.${n}">✕</button></div>`).join('')}
        <button type="button" data-add-icon>＋ Ajouter une icône</button>
      </details>

      <details open><summary>Illustration</summary>
        <div class="row"><button type="button" data-upload="fond.image" data-asset="fond">📁 Importer une image</button><button type="button" data-url="fond.image" data-asset="fond">🌐 Depuis une URL</button><a class="btn" target="_blank" rel="noopener" href="${TT.imageSearchUrl([state.deckInfo?.nom, p.nom])}" title="Chercher une image sur Pinterest (nom du deck + nom du perso)">🔎 Pinterest</a>
          ${p.fond?.image ? `<button type="button" data-reset-bg>Recentrer</button><button type="button" class="del" data-del="fond.image">Retirer</button>` : ''}</div>
        ${p.fond?.image ? `<div class="hint">${p.fond.image}</div>
          ${field('Décalage X', range('fond.dx', -1200, 1200, 1))}${field('Décalage Y', range('fond.dy', -2000, 2000, 1))}
          ${field('Zoom', range('fond.zoom', 0.2, 5, 0.01))}${field('Rotation', range('fond.rotation', -180, 180, 0.5))}` : '<div class="hint">Ou Ctrl+V / glisser une image sur la carte.</div>'}
      </details>

      <details open><summary>Pistes de vie</summary>
        <div class="row">${field('Ancrage', `<select data-path="ancrage">${['auto', 'haut', 'bas'].map((o) => `<option ${o === p.ancrage ? 'selected' : ''}>${o}</option>`).join('')}</select>`)}
          <button type="button" data-add-track>＋ Ajouter une piste (sous-perso)</button></div>
        ${tracks}
      </details>

      <details open><summary>Pouvoir (jauge à gauche)</summary>
        ${field('Modèle', `<select data-pouvoir>${[['', '— aucun —'], ['chaine', 'Chaîne verticale'], ['roue', 'Roue'], ['grille', 'Grille serpentin']].map(([v, l]) => `<option value="${v}" ${(pw?.modele || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}
        ${pwHtml}
      </details>

      <details open><summary>Pied de carte</summary>
        ${field('Complexité (0-5)', range('complexite', 0, 5, 1))}
        <div class="row">${field('Type 1 (style)', txt('type1', '', 'dl-t1'))}${field('Type 2 (précision)', txt('type2', '', 'dl-t2'))}</div>
      </details>`;
  }

  // Lecture d'un champ du formulaire
  function readInput(el) {
    const ty = el.dataset.type;
    if (ty === 'bool') return el.checked || undefined;
    if (ty === 'num') return el.value === '' ? undefined : +el.value;
    if (ty === 'list') return el.value.split(',').map((s) => s.trim()).filter(Boolean);
    if (ty === 'map') {
      const o = {};
      el.value.split(',').forEach((pair) => { const [k, v] = pair.split(':').map((s) => s && s.trim()); if (k && v) o[k] = v; });
      return Object.keys(o).length ? o : undefined;
    }
    return el.value === '' ? undefined : el.value;
  }

  const STRUCTURAL = /^(icones\.|theme|logo|objet\.icone|pouvoir\.icone|pouvoir\.centre|pistes\.\d+\.speciales\.\d+\.type|pistes\.\d+\.portrait|couleurs\.)/;

  $('#form').addEventListener('input', (e) => {
    const el = e.target;
    if (!el.dataset.path) return;
    setPath(state.perso, el.dataset.path, readInput(el));
    const out = el.parentElement.querySelector('output');
    if (out) out.textContent = el.value;
    if (el.dataset.path.startsWith('couleurs.')) el.closest('.col')?.classList.add('set');
    rerender();
  });
  // Copier le perso : YAML, cartes action, images (et donc ses jetons) sous un nouveau nom, dans le même deck.
  $('#btn-copy').addEventListener('click', async () => {
    if (!state.perso || !$('#sel-perso').value) return status("Ouvre d'abord un perso enregistré.", true);
    if (!TT.store.connected) return status('Deck en lecture seule : copie le deck dans « Mes decks » (page Decks) ou connecte un dossier.', true);
    const nom = prompt('Nom du nouveau perso :', `${state.perso.nom || state.id} (copie)`);
    if (!nom) return;
    const to = slug(nom);
    try {
      await TT.store.copyPerso(state.id, to, nom);
      await refreshList(to);
      await openPerso(to);
      $('#sel-perso').value = to;
      status(`Perso copié : ${TT.store.where(to)} (cartes action et images comprises).`);
    } catch (e) { status(e.message, true); }
  });
  $('#form').addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.rename != null) {
      const old = el.dataset.rename, nw = slug(el.value);
      if (nw && nw !== old && !state.perso.icones[nw]) {
        state.perso.icones = Object.fromEntries(Object.entries(state.perso.icones).map(([k, v]) => [k === old ? nw : k, v]));
      }
      return render({ form: true });
    }
    if (el.dataset.toggle === 'objet') { state.perso.objet = el.checked ? { icone: 'tourbillon', valeur: 2, couleur: '#2f74c0' } : null; return render({ form: true }); }
    if (el.matches('[data-pouvoir]')) {
      const m = el.value;
      const prev = state.perso.pouvoir || {};
      state.perso.pouvoir = m ? { modele: m, cases: prev.cases || (m === 'grille' ? 20 : 8), icone: prev.icone || 'patte' } : null;
      return render({ form: true });
    }
    if (el.dataset.path && STRUCTURAL.test(el.dataset.path)) render({ form: true });
  });
  $('#form').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const p = state.perso;
    if (b.dataset.del) {
      const path = b.dataset.del, ks = path.split('.'), last = ks.pop();
      const parent = ks.length ? getPath(p, ks.join('.')) : p;
      if (Array.isArray(parent)) parent.splice(+last, 1); else delete parent[last];
      return render({ form: true });
    }
    if (b.dataset.addSp != null) {
      const tr = p.pistes[+b.dataset.addSp];
      tr.speciales = tr.speciales || [];
      tr.speciales.push({ pv: Math.max(1, Math.round((tr.pv || 10) / 2)), type: 'xp', valeur: 1 });
      return render({ form: true });
    }
    if (b.matches('[data-add-track]')) {
      p.pistes.push({ pv: 5, fin: ['ko'], speciales: [], portrait: 'etoile' });
      if (p.pistes.length === 2 && !p.pistes[0].portrait) p.pistes[0].portrait = 'etoile';
      return render({ form: true });
    }
    if (b.matches('[data-add-icon]')) {
      p.icones = p.icones || {};
      let i = 1; while (p.icones['icone' + i]) i++;
      p.icones['icone' + i] = { icone: 'etoile', couleur: '#333333' };
      return render({ form: true });
    }
    if (b.matches('[data-reset-bg]')) { Object.assign(p.fond, { dx: 0, dy: 0, zoom: 1, rotation: 0 }); return render({ form: true }); }
    if (b.dataset.url) { importFromUrl(b.dataset.url, b.dataset.asset); return; }
    if (b.dataset.upload) {
      pendingUpload = { path: b.dataset.upload, asset: b.dataset.asset };
      $('#file-any').click();
    }
  });

  // Import d'image (bouton, collage, dépôt)
  let pendingUpload = null;
  async function importFromUrl(path, assetBase, url) {
    url = url || prompt("Adresse de l'image (clic droit sur l'image → « Copier l'adresse de l'image ») :");
    if (!url) return;
    status('Téléchargement…');
    try {
      const blob = await TT.fetchImageUrl(url);
      setImage(path, assetBase, blob);
      if (path === 'fond.image') { state.perso.fond.source = url.trim(); render({ form: true }); }
    } catch (e) { status('Image impossible à récupérer : ' + e.message, true); }
  }
  function setImage(path, assetBase, blob) {
    const name = `${assetBase}.${extOf(blob)}`;
    addAsset(name, blob);
    setPath(state.perso, path, name);
    if (path === 'fond.image') Object.assign(state.perso.fond, { dx: 0, dy: 0, zoom: 1, rotation: 0 });
    render({ form: true });
    status(`Image « ${name} » importée (sera écrite à l'enregistrement).`);
  }
  $('#file-any').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (f && pendingUpload) setImage(pendingUpload.path, pendingUpload.asset, f);
    e.target.value = '';
  });
  document.addEventListener('paste', (e) => {
    if (e.target.matches('textarea, input[type=text]')) return;
    const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
    if (item) { e.preventDefault(); setImage('fond.image', 'fond', item.getAsFile()); }
  });
  const stage = $('#stage');
  stage.addEventListener('dragover', (e) => { e.preventDefault(); stage.classList.add('drop'); });
  stage.addEventListener('dragleave', () => stage.classList.remove('drop'));
  stage.addEventListener('drop', async (e) => {
    e.preventDefault(); stage.classList.remove('drop');
    const f = [...e.dataTransfer.files].find((x) => x.type.startsWith('image/'));
    if (f) return setImage('fond.image', 'fond', f);
    const url = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
    if (url) {
      await importFromUrl('fond.image', 'fond', url.split('\n')[0]);
    }
  });

  // Déplacement / zoom / rotation de l'illustration à la souris
  let drag = null;
  $('#holder').addEventListener('pointerdown', (e) => {
    if (!state.perso.fond?.image) return;
    drag = { sx: e.clientX, sy: e.clientY, x: +state.perso.fond.dx || 0, y: +state.perso.fond.dy || 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  });
  $('#holder').addEventListener('pointermove', (e) => {
    if (!drag) return;
    const f = state.perso.fond;
    f.dx = Math.round(drag.x + (e.clientX - drag.sx) / state.view);
    f.dy = Math.round(drag.y + (e.clientY - drag.sy) / state.view);
    const img = $('#holder .tt-bg-img');
    if (img) { img.dataset.x = f.dx; img.dataset.y = f.dy; TT.layoutBg($('#holder .tt-card')); }
  });
  $('#holder').addEventListener('pointerup', () => { if (drag) { drag = null; render({ form: true }); } });
  $('#holder').addEventListener('wheel', (e) => {
    const f = state.perso.fond;
    if (!f?.image) return;
    e.preventDefault();
    if (e.shiftKey) f.rotation = Math.round(((+f.rotation || 0) + Math.sign(e.deltaY || e.deltaX) * 1) * 2) / 2;
    else f.zoom = Math.round(Math.max(0.2, Math.min(5, (+f.zoom || 1) * (e.deltaY < 0 ? 1.04 : 1 / 1.04))) * 1000) / 1000;
    const img = $('#holder .tt-bg-img');
    if (img) { img.dataset.zoom = f.zoom; img.dataset.rot = f.rotation; TT.layoutBg($('#holder .tt-card')); }
    clearTimeout(deb); deb = setTimeout(() => render({ form: true }), 300);
  }, { passive: false });

  // YAML édité à la main
  $('#yaml').addEventListener('input', () => {
    clearTimeout(deb);
    deb = setTimeout(() => {
      try {
        const obj = jsyaml.load($('#yaml').value) || {};
        state.perso = Object.assign(TT.DEFAULT_PERSO(), obj);
        $('#yaml-state').textContent = '✓';
        render({ yaml: false, form: true });
      } catch (err) {
        $('#yaml-state').textContent = '⚠ ' + err.reason;
      }
    }, 400);
  });

  $('#rng-view').addEventListener('input', (e) => { state.view = e.target.value / 100; applyView(); });

  // ---------- fichiers ----------
  async function refreshList(select) {
    state.decks = await TT.store.listDecks();
    if (state.decks.length && !state.decks.some((d) => d.id === TT.store.deck)) TT.store.deck = state.decks[0].id;
    const dk = state.decks.find((d) => d.id === TT.store.deck);
    state.deckInfo = dk ? (jsyaml.load(dk.yaml) || {}) : {};
    TT.setDeckIcons(state.deckInfo);
    $('#sel-deck').innerHTML = state.decks.map((d) => `<option value="${d.id}" ${d.id === TT.store.deck ? 'selected' : ''}>${(jsyaml.load(d.yaml) || {}).nom || d.id}${d.source === 'navigateur' ? ' ★ mes decks' : ''}</option>`).join('');
    const sel = $('#sel-perso');
    const ids = await TT.store.list();
    sel.innerHTML = `<option value="">— ${ids.length} perso(s) —</option>` + ids.map((i) => `<option ${i === select ? 'selected' : ''}>${i}</option>`).join('');
  }
  function resetAssets() { state.assets.forEach((a) => URL.revokeObjectURL(a.url)); state.assets.clear(); }

  async function openPerso(id) {
    const { yaml, files } = await TT.store.load(id);
    resetAssets();
    files.forEach((blob, name) => state.assets.set(name, { blob, url: URL.createObjectURL(blob), dirty: false }));
    state.id = id; state.baseUrl = '';
    state.perso = Object.assign(TT.DEFAULT_PERSO(), jsyaml.load(yaml) || {});
    $('#inp-id').value = id;
    const done = render({ form: true });
    markSaved();
    await done;
    status(`« ${id} » ouvert.`);
  }

  $('#btn-root').addEventListener('click', async () => {
    if (!TT.store.supported) return status("Ce navigateur ne permet pas d'écrire dans un dossier : utilise Chromium.", true);
    try {
      if (TT.store.root && $('#btn-root').dataset.reconnect) {
        if (await TT.store.reconnect()) { delete $('#btn-root').dataset.reconnect; $('#btn-root').textContent = '📁 Dossier decks'; }
      } else await TT.store.pick();
      await refreshList();
      status(`Dossier « ${TT.store.root.name} » connecté.`);
    } catch (e) { if (e.name !== 'AbortError') status(e.message, true); }
  });
  $('#sel-deck').addEventListener('change', async (e) => {
    TT.store.deck = e.target.value;
    if (!TT.store.connected) { location.href = `?deck=${encodeURIComponent(e.target.value)}&nouveau=1`; return; }
    await refreshList();
    $('#btn-new').click();
    status(`Deck « ${e.target.selectedOptions[0].textContent} ».`);
  });
  $('#sel-perso').addEventListener('change', (e) => {
    if (e.target.value && !TT.store.connected) { location.href = `?deck=${encodeURIComponent(TT.store.deck)}&perso=${encodeURIComponent(e.target.value)}`; return; }
    if (e.target.value) openPerso(e.target.value).catch((er) => status(er.message, true)); });
  $('#btn-new').addEventListener('click', () => {
    resetAssets();
    state.perso = TT.DEFAULT_PERSO();
    const dk = (state.decks || []).find((d) => d.id === TT.store.deck);
    const dTheme = dk && (jsyaml.load(dk.yaml) || {}).theme;
    if (dTheme) state.perso.theme = dTheme;
    state.id = 'nouveau-perso'; state.baseUrl = '';
    $('#inp-id').value = state.id; $('#sel-perso').value = '';
    render({ form: true });
    markSaved();
  });
  $('#form').addEventListener('change', (e) => {
    // nom -> dossier proposé, tant que le dossier n'a pas été choisi à la main
    if (e.target.dataset.path === 'nom' && !$('#inp-id').dataset.manual) { state.id = slug(state.perso.nom); $('#inp-id').value = state.id; }
  });
  $('#inp-id').addEventListener('input', (e) => { e.target.dataset.manual = '1'; state.id = slug(e.target.value); });

  $('#btn-save').addEventListener('click', async () => {
    const text = $('#yaml').value;
    try {
      if (TT.store.connected) {
        await TT.store.save(state.id, text, state.assets);
        saved = text;
        await refreshList(state.id);
        status(`Enregistré dans ${TT.store.where(state.id)}/perso.yml`);
      } else {
        TT.store.download('perso.yml', text);
        state.assets.forEach((a, n) => { if (a.dirty) { TT.store.download(n, a.blob); a.dirty = false; } });
        saved = text;
        status('Deck en lecture seule : fichiers téléchargés. Pour enregistrer, copie le deck dans « Mes decks » (page Decks) ou connecte un dossier.');
      }
    } catch (e) { status(e.message, true); }
  });

  // ---------- export PNG ----------
  $('#btn-png').addEventListener('click', async () => {
    status('Export en cours…');
    try {
      const card = $('#holder .tt-card');
      const blob = await TT.exportPng(card, state.perso, { dpi: +$('#sel-dpi').value, round: $('#chk-round').checked });
      const name = 'carte-perso.png';
      if (TT.store.connected) {
        await TT.store.saveExport(state.id, name, blob);
        status(`PNG écrit : ${TT.store.deck}/${state.id}/export/${name}`);
      } else { TT.store.download(`${state.id}-${name}`, blob); status('PNG téléchargé.'); }
    } catch (e) { console.error(e); status('Export impossible : ' + (e.message || e), true); }
  });

  // ---------- démarrage ----------
  // petit écran : la carte tient en largeur
  if (innerWidth <= 1000) { state.view = Math.max(0.25, Math.min(0.55, (innerWidth - 32) / TT.CARD.W)); $('#rng-view').value = state.view * 100; }
  (async () => {
    TT.loadFont(TT.UI_FONT);
    $('#inp-id').value = state.id;
    const q = new URLSearchParams(location.search);
    if (q.get('deck')) TT.store.deck = q.get('deck');
    if (q.get('vue')) { state.view = +q.get('vue'); $('#rng-view').value = state.view * 100; }
    const r = await TT.store.restore().catch(() => null);
    await refreshList();
    if (r === 'ok') status(`Dossier « ${TT.store.root.name} » reconnecté.`);
    else if (r === 'prompt') { $('#btn-root').dataset.reconnect = '1'; $('#btn-root').textContent = `🔓 Reconnecter « ${TT.store.root.name} »`; }
    const want = q.get('perso');
    if (want) {
      // ?deck=<deck>&perso=<id> : depuis le dossier connecté, sinon via le serveur local (decks/<deck>/<id>/)
      const id = want.replace(/\/$/, '').split('/').pop();
      let done = false;
      if (TT.store.connected) {
        try { await openPerso(id); $('#sel-perso').value = id; done = true; } catch { /* pas dans ce dossier */ }
      }
      if (!done) {
        const base = want.includes('/') ? want.replace(/\/?$/, '/') : `decks/${TT.store.deck}/${id}/`;
        try {
          const res = await fetch(base + 'perso.yml'); if (!res.ok) throw new Error(res.status);
          state.perso = Object.assign(TT.DEFAULT_PERSO(), jsyaml.load(await res.text()) || {});
          state.baseUrl = base; state.id = id;
          $('#inp-id').value = state.id; $('#sel-perso').value = id;
        } catch (e) { status('Chargement impossible : ' + e.message, true); }
      }
    }
    const first = render({ form: true });
    markSaved();
    await first;
    if (q.get('nouveau')) $('#btn-new').click();
    document.body.classList.add('ready');
  })();
})();
