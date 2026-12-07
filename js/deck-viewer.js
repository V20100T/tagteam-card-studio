// Visionneuse de decks : decks fournis (local : /api/decks de serve.py ; en ligne : decks/index.json)
// + « Mes decks » gardés dans le navigateur (TT.store, IndexedDB).
// Export PNG : en local, écrit dans decks/<deck>/<perso>/export/ via serve.py ; sinon, un ZIP téléchargé.
// Navigation par hash : #deck=<id>  ou  #deck=<id>&perso=<id>
(() => {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const enc = encodeURIComponent;
  let decks = [];
  let types = [];
  let zoom = +(localStorage.getItem('tt-deck-zoom') || 1);

  let blobUrls = [];
  async function load() {
    blobUrls.forEach((u) => URL.revokeObjectURL(u)); blobUrls = [];
    const site = await TT.store.siteDecks(true);
    const mine = await TT.store.refreshNav();
    decks = site.filter((d) => !mine.includes(d.id)).map((d) => ({
      id: d.id, source: TT.LOCAL ? 'serveur' : 'site',
      info: safeYaml(d.deck),
      persos: d.persos.map((p) => ({ id: p.id, perso: safeYaml(p.perso), cartes: (safeYaml(p.actions).cartes || []), files: p.files || [] })),
    }));
    for (const id of mine) {
      const nd = await TT.store.loadNavDeck(id);
      const durls = {};
      nd.files.forEach((b, n) => { durls[n] = URL.createObjectURL(b); blobUrls.push(durls[n]); });
      decks.push({
        id, source: 'navigateur', info: safeYaml(nd.yaml), urls: durls,
        persos: nd.persos.map((p) => {
          const urls = {};
          p.files.forEach((b, n) => { urls[n] = URL.createObjectURL(b); blobUrls.push(urls[n]); });
          return { id: p.id, perso: safeYaml(p.perso), cartes: (safeYaml(p.actions).cartes || []), files: [...p.files.keys()], urls };
        }),
      });
    }
    decks.sort((a, b) => a.id.localeCompare(b.id));
    if (!decks.length && !site.length && TT.LOCAL) throw new Error('Aucun deck : lance le serveur avec python3 serve.py, ou crée un deck (＋ Deck).');
    try { const t = await fetch('config/types.yml'); if (t.ok) types = (jsyaml.load(await t.text()) || {}).types || []; } catch { /* */ }
  }
  function safeYaml(t) { try { return jsyaml.load(t || '') || {}; } catch (e) { return { _err: e.message }; } }

  const params = () => Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
  const resolverFor = (deck, pid) => {
    const p = decks.find((d) => d.id === deck)?.persos.find((x) => x.id === pid);
    return (name) => TT.resolveRef(name, (n) => (p?.urls ? p.urls[n] || n : `decks/${deck}/${pid}/${n}`));
  };
  const deckResolver = (d) => (name) => TT.resolveRef(name, (n) => (d.urls ? d.urls[n] || n : `decks/${d.id}/${n}`));
  // Écriture des PNG sur le disque seulement avec serve.py et pour un deck fourni ; sinon ZIP téléchargé.
  const toDisk = (d) => d.source === 'serveur';
  const editable = (d) => d.source !== 'site';

  // Monte une carte réduite dans un conteneur à la bonne taille.
  function mountCard(el, w, h, scale, fin) {
    const holder = document.createElement('div');
    holder.className = 'holder';
    holder.style.width = w * scale + 'px';
    holder.style.height = h * scale + 'px';
    const sc = document.createElement('div');
    sc.style.transform = `scale(${scale})`;
    sc.appendChild(el);
    holder.appendChild(sc);
    queueMicrotask(() => fin(el));
    return holder;
  }

  // ---------- export PNG (écrit dans decks/<deck>/<perso>/export/ via serve.py, écrase) ----------
  const slug = (x) => String(x || 'carte').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'carte';
  const opts = () => JSON.parse(localStorage.getItem('tt-deck-export') || '{"dpi":300,"round":true,"copies":false}');
  let busy = false;

  function exportCtl(label, zipLabel, d) {
    const o = opts();
    return `<div class="exp" id="exp">
      <select id="exp-dpi" title="Résolution"><option value="300"${o.dpi == 300 ? ' selected' : ''}>300 dpi</option><option value="600"${o.dpi == 600 ? ' selected' : ''}>600 dpi</option></select>
      <label title="Coins arrondis transparents"><input type="checkbox" id="exp-round"${o.round ? ' checked' : ''}> coins arrondis</label>
      <label title="x3 → 3 fichiers PNG identiques"><input type="checkbox" id="exp-copies"${o.copies ? ' checked' : ''}> 1 fichier par exemplaire</label>
      ${toDisk(d) ? `<button id="btn-exp" title="Écrit les PNG dans le dossier export/ de chaque perso (écrase les fichiers existants)">🖼 ${label}</button>
      <button id="btn-zip" title="Télécharge en ZIP les PNG déjà exportés">⬇️ ${zipLabel}</button>`
      : `<button id="btn-exp" title="Fabrique les PNG et les télécharge dans un ZIP">🖼 ${label} (ZIP)</button>`}
      <span id="exp-status"></span></div>`;
  }
  function bindExport(d, persos) {
    const save = () => localStorage.setItem('tt-deck-export', JSON.stringify({ dpi: +$('#exp-dpi').value, round: $('#exp-round').checked, copies: $('#exp-copies').checked }));
    ['#exp-dpi', '#exp-round', '#exp-copies'].forEach((k) => $(k).addEventListener('change', save));
    $('#btn-exp').addEventListener('click', () => exportPersos(d, persos, persos === d.persos));
    $('#btn-zip')?.addEventListener('click', () => downloadZip(d, persos.length === 1 ? persos[0] : null));
  }
  const expStatus = (msg, bad) => { const el = $('#exp-status'); if (el) { el.textContent = msg; el.className = bad ? 'bad' : ''; } };

  // attend aussi les images qui basculent du proxy vers l'URL directe
  async function waitImages(el, ms = 10000) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms && [...el.querySelectorAll('img')].some((im) => !im.complete)) await new Promise((r) => setTimeout(r, 100));
  }
  async function writePng(deck, perso, name, blob) {   // perso vide = PNG du deck (dos)
    const r = await fetch(`api/export?deck=${enc(deck)}&perso=${enc(perso)}&name=${enc(name)}`, { method: 'POST', body: blob });
    if (!r.ok) throw new Error(`${perso}/${name} : ${await r.text()}`);
  }
  async function renderPng(el, perso, size, o, fin) {
    const off = $('#offscreen');
    off.replaceChildren(el);
    try {
      await fin(el);
      await waitImages(el);
      return await TT.exportPng(el, perso, { dpi: o.dpi, round: o.round, width: size.W, height: size.H });
    } finally { off.replaceChildren(); }
  }

  // withBacks : ajoute les dos des cartes (export du deck entier)
  async function exportPersos(d, persos, withBacks = false) {
    if (busy) return;
    busy = true;
    const o = opts();
    const jobs = [];
    if (withBacks) ['perso', 'action'].forEach((kind) => jobs.push({ p: { id: '', perso: { nom: 'Dos ' + kind } }, kind: 'dos', side: kind }));
    persos.forEach((p) => {
      jobs.push({ p, kind: 'perso' });
      if (!p.perso.formeDe) {
        jobs.push({ p, kind: 'selection' });
        if (TT.tokenList(p.perso).length) jobs.push({ p, kind: 'jetons' });
        p.cartes.forEach((c, i) => jobs.push({ p, kind: 'action', c, i }));
      }
    });
    let files = 0;
    const fails = [];
    const disk = toDisk(d);
    const zipped = [];   // sans serveur : { path, data } pour le ZIP
    const put = async (pid, name, blob) => { if (disk) await writePng(d.id, pid, name, blob); else zipped.push({ path: persos.length === 1 || !pid ? name : `${pid}/${name}`, data: blob }); };
    $('#btn-exp').disabled = true;
    try {
      for (let k = 0; k < jobs.length; k++) {
        const j = jobs[k];
        expStatus(`Export ${k + 1}/${jobs.length} : ${j.p.perso.nom || j.p.id}${j.c ? ' — ' + (j.c.titre || '') : ''}…`);
        const resolve = resolverFor(d.id, j.p.id);
        try {
          if (j.kind === 'dos') {
            const el = TT.renderBack(d.info, j.side, { resolve: deckResolver(d) });
            const th = { theme: d.info.dos?.theme || d.info.theme };
            const blob = await renderPng(el, th, j.side === 'perso' ? TT.CARD : TT.ACTION, o, (e) => TT.finalizeBack(e, d.info));
            await put('', `dos-${j.side}.png`, blob); files++;
          } else if (j.kind === 'selection') {
            const blob = await renderPng(TT.renderSelection(j.p.perso, { resolve }), j.p.perso, TT.SELECTION, o, (el) => TT.finalizeSelection(el, j.p.perso));
            await put(j.p.id, 'selection.png', blob); files++;
          } else if (j.kind === 'jetons') {
            const blob = await renderPng(TT.renderTokens(j.p.perso, { resolve }), j.p.perso, TT.tokenSize(j.p.perso), { ...o, round: false }, (el) => TT.finalizeTokens(el, j.p.perso));
            await put(j.p.id, 'jetons.png', blob); files++;
          } else if (j.kind === 'perso') {
            const blob = await renderPng(TT.renderCard(j.p.perso, { resolve }), j.p.perso, TT.CARD, o, (el) => TT.finalize(el, j.p.perso));
            await put(j.p.id, 'carte-perso.png', blob); files++;
          } else {
            const blob = await renderPng(TT.renderAction(j.c, j.p.perso, { resolve }), j.p.perso, TT.ACTION, o, (el) => TT.finalizeAction(el, j.p.perso));
            const base = `action-${String(j.i + 1).padStart(2, '0')}-${slug(j.c.titre)}`;
            const n = o.copies ? Math.max(1, +j.c.exemplaires || 1) : 1;
            const names = n === 1 ? [`${base}.png`] : Array.from({ length: n }, (_, x) => `${base}-${x + 1}.png`);
            for (const name of names) { await put(j.p.id, name, blob); files++; }
          }
        } catch (e) { console.error(e); fails.push(`${j.p.id}${j.c ? ' / ' + j.c.titre : ''} : ${e.message || e}`); }
      }
      const fin = fails.length ? ` · ${fails.length} échec(s), voir la console` : '';
      if (disk) expStatus(`${files} PNG écrits dans ${persos.length === 1 ? persos[0].id + '/export/' : 'les dossiers export/ des persos'}${fin}.`, fails.length > 0);
      else if (zipped.length) {
        expStatus('Fabrication du ZIP…');
        TT.store.download(persos.length === 1 ? `${d.id}-${persos[0].id}.zip` : `${d.id}.zip`, await TT.zip.create(zipped));
        expStatus(`${files} PNG téléchargés dans un ZIP${fin}.`, fails.length > 0);
      } else expStatus(`Aucun PNG${fin}.`, true);
      if (fails.length) console.warn('Échecs d\'export :\n' + fails.join('\n'));
    } finally { busy = false; const b = $('#btn-exp'); if (b) b.disabled = false; }
  }

  async function downloadZip(d, p) {
    expStatus('Préparation du ZIP…');
    const r = await fetch(`api/zip?deck=${enc(d.id)}${p ? `&perso=${enc(p.id)}` : ''}`, { cache: 'no-store' });
    if (!r.ok) { expStatus(await r.text(), true); return; }
    const url = URL.createObjectURL(await r.blob());
    const a = Object.assign(document.createElement('a'), { href: url, download: p ? `${d.id}-${p.id}.zip` : `${d.id}.zip` });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    expStatus('ZIP téléchargé.');
  }

  function renderTabs(cur) {
    $('#tabs').innerHTML = decks.map((d) => `<a href="#deck=${enc(d.id)}" class="${d.id === cur ? 'on' : ''}${d.source === 'navigateur' ? ' mine' : ''}" title="${d.source === 'navigateur' ? 'Mes decks : gardé dans ce navigateur' : 'Deck fourni (lecture seule)'}">${d.source === 'navigateur' ? '★ ' : ''}${esc(d.info.nom || d.id)}<small>${d.persos.length}</small></a>`).join('');
  }

  function zoomCtl() {
    return `<label class="zoom">Taille <input type="range" id="rng-zoom" min="0.6" max="1.8" step="0.05" value="${zoom}"></label>`;
  }
  function bindZoom() {
    $('#rng-zoom')?.addEventListener('change', (e) => { zoom = +e.target.value; localStorage.setItem('tt-deck-zoom', zoom); route(); });
  }

  function deckView(d) {
    TT.setDeckIcons(d.info);
    const view = $('#view');
    const nCartes = d.persos.reduce((s, p) => s + p.cartes.reduce((a, c) => a + (+c.exemplaires || 1), 0), 0);
    view.innerHTML = `<div class="deck-head"><h2>${esc(d.info.nom || d.id)}</h2><p>${esc(d.info.description || '')}</p>
      <p>${d.persos.length} perso(s) · ${nCartes} carte(s) action</p>${zoomCtl()}</div>
      ${deckActions(d)}
      ${exportCtl('Exporter tout le deck', 'ZIP du deck', d)}
      <div class="extras" id="backs"></div><div class="grid" id="grid"></div>`;
    bindZoom();
    bindDeckActions(d);
    bindExport(d, d.persos);
    const grid = $('#grid');
    const s = 0.28 * zoom;
    // dos des cartes (deck.yml → dos:), générés si aucune image
    ['perso', 'action'].forEach((kind) => {
      const size = kind === 'perso' ? TT.CARD : TT.ACTION;
      const fig = document.createElement('figure');
      fig.appendChild(mountCard(TT.renderBack(d.info, kind, { resolve: deckResolver(d) }), size.W, size.H, kind === 'perso' ? s * 0.6 : s * 0.75, (el) => TT.finalizeBack(el, d.info)));
      fig.insertAdjacentHTML('beforeend', `<figcaption>Dos ${kind === 'perso' ? 'carte perso' : 'cartes action'}</figcaption>`);
      $('#backs').appendChild(fig);
    });
    // les formes (formeDe) suivent leur perso de base
    const ordered = [];
    d.persos.filter((p) => !p.perso.formeDe).forEach((p) => { ordered.push(p); d.persos.filter((f) => f.perso.formeDe === p.id).forEach((f) => ordered.push(f)); });
    d.persos.filter((p) => p.perso.formeDe && !ordered.includes(p)).forEach((p) => ordered.push(p));
    ordered.forEach((p) => {
      const tile = document.createElement('div');
      tile.className = 'tile';
      const card = TT.renderCard(p.perso, { resolve: resolverFor(d.id, p.id) });
      const h = mountCard(card, TT.CARD.W, TT.CARD.H, s, (el) => TT.finalize(el, p.perso));
      h.title = 'Voir les cartes action';
      h.onclick = () => { location.hash = `deck=${enc(d.id)}&perso=${enc(p.id)}`; };
      tile.appendChild(h);
      const qs = `deck=${enc(d.id)}&perso=${enc(p.id)}`;
      const chk = TT.checkPerso(p.perso, p.cartes, { files: p.files, types });
      const sum = TT.checkSummary(chk);
      tile.insertAdjacentHTML('beforeend', `<span class="chk ${sum.cls}" title="${esc(chk.map((c) => (c.niveau === 'erreur' ? '⛔ ' : '🛠 ') + c.msg).join('\n'))}">${sum.txt}</span>`);
      const base = p.perso.formeDe && d.persos.find((x) => x.id === p.perso.formeDe);
      tile.insertAdjacentHTML('beforeend', `<div class="meta"><b>${esc(p.perso.nom || p.id)}</b>${base ? `forme de ${esc(base.perso.nom)} · utilise ses cartes` : `${esc(p.perso.type1 || '')}${p.perso.type2 ? ' / ' + esc(p.perso.type2) : ''} · ${p.cartes.length} action(s)`}</div>
        <div class="btns"><a class="btn" href="#${qs}">🃏 Actions</a><a class="btn" href="index.html?${qs}">✏️ Perso</a><a class="btn" href="actions.html?${qs}">✏️ Actions</a><button class="btn-exp1" title="Exporter les PNG de ce perso">🖼 Export</button>${editable(d) ? '<button class="btn-copy1" title="Copier ce perso avec ses cartes action et ses images, sous un autre nom">⧉ Copier</button>' : ''}</div>`);
      tile.querySelector('.btn-exp1').addEventListener('click', () => exportPersos(d, [p]));
      tile.querySelector('.btn-copy1')?.addEventListener('click', () => copyPerso(d, p));
      grid.appendChild(tile);
    });
    grid.insertAdjacentHTML('beforeend', `<a class="new-tile" href="index.html?deck=${enc(d.id)}&nouveau=1"
      style="width:${TT.CARD.W * s}px;height:${TT.CARD.H * s}px">＋<br>Nouveau perso</a>`);
    $('#lnk-editor').href = `index.html?deck=${enc(d.id)}`;
  }

  function persoView(d, p) {
    TT.setDeckIcons(d.info);
    const view = $('#view');
    const qs = `deck=${enc(d.id)}&perso=${enc(p.id)}`;
    const counts = {};
    p.cartes.forEach((c) => { counts[c.type] = (counts[c.type] || 0) + (+c.exemplaires || 1); });
    const ctx = { perso: TT.normalize(p.perso), theme: TT.resolvedTheme(TT.normalize(p.perso)) };
    const chips = Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([id, n]) => {
      const ty = types.find((t) => t.id === id) || { label: id, icone: 'etoile' };
      return `<span>${TT.gameIcon(ty.icone, ctx)} ${esc(ty.label)} × ${n}</span>`;
    }).join('');
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    view.innerHTML = `<a class="back" href="#deck=${enc(d.id)}">← ${esc(d.info.nom || d.id)}</a>
      <div class="perso-view"><div class="side" id="side"></div>
      <div><div class="deck-head"><h2>${esc(p.perso.nom || p.id)}</h2><p>${p.cartes.length} carte(s) différentes · ${total} au total</p>${zoomCtl()}</div>
        ${exportCtl('Exporter tout le perso', 'ZIP du perso', d)}
        <div class="profile-chips">${chips}</div>
        ${(() => { const chk = TT.checkPerso(p.perso, p.cartes, { files: p.files, types }); const sum = TT.checkSummary(chk);
          return `<div class="checks"><span class="chk ${sum.cls}">${sum.txt}</span>${chk.length ? `<ul>${chk.map((c) => `<li class="${c.niveau}">${c.niveau === 'erreur' ? '⛔' : '🛠'} ${esc(c.msg)}</li>`).join('')}</ul>` : ''}</div>`; })()}
        <div class="grid" id="grid"></div></div></div>`;
    bindZoom();
    bindExport(d, [p]);
    const resolve = resolverFor(d.id, p.id);
    const side = $('#side');
    side.appendChild(mountCard(TT.renderCard(p.perso, { resolve }), TT.CARD.W, TT.CARD.H, 0.4 * zoom, (el) => TT.finalize(el, p.perso)));
    if (!p.perso.formeDe) {
      const ex = document.createElement('div');
      ex.className = 'extras';
      const fig1 = document.createElement('figure');
      fig1.appendChild(mountCard(TT.renderSelection(p.perso, { resolve }), TT.SELECTION.W, TT.SELECTION.H, 0.3 * zoom, (el) => TT.finalizeSelection(el, p.perso)));
      fig1.insertAdjacentHTML('beforeend', '<figcaption>Carte de Sélection</figcaption>');
      ex.appendChild(fig1);
      if (TT.tokenList(p.perso).length) {
        const ts = TT.tokenSize(p.perso);
        const fig2 = document.createElement('figure');
        fig2.appendChild(mountCard(TT.renderTokens(p.perso, { resolve }), ts.W, ts.H, 0.3 * zoom, (el) => TT.finalizeTokens(el, p.perso)));
        fig2.insertAdjacentHTML('beforeend', '<figcaption>Jetons</figcaption>');
        ex.appendChild(fig2);
      }
      side.appendChild(ex);
    }
    side.insertAdjacentHTML('beforeend', `<div class="btns tile"><div class="btns"><a class="btn" href="index.html?${qs}">✏️ Carte perso</a><a class="btn" href="actions.html?${qs}">✏️ Actions</a><a class="btn" target="_blank" rel="noopener" title="Chercher une image sur Pinterest" href="${TT.imageSearchUrl([d.info.nom, p.perso.nom])}">🔎 Pinterest</a></div></div>`);
    const grid = $('#grid');
    if (!p.cartes.length) grid.innerHTML = `<div class="empty">Pas encore de carte action. <a href="actions.html?${qs}">Les créer →</a></div>`;
    p.cartes.forEach((c, i) => {
      const tile = document.createElement('div');
      tile.className = 'tile';
      const h = mountCard(TT.renderAction(c, p.perso, { resolve }), TT.ACTION.W, TT.ACTION.H, 0.4 * zoom, (el) => TT.finalizeAction(el, p.perso));
      h.title = 'Modifier cette carte';
      h.onclick = () => { location.href = `actions.html?${qs}&carte=${i}`; };
      tile.appendChild(h);
      tile.insertAdjacentHTML('beforeend', `<div class="btns"><a class="btn" href="actions.html?${qs}&carte=${i}">✏️ Modifier</a><a class="btn" target="_blank" rel="noopener" title="Chercher une image sur Pinterest" href="${TT.imageSearchUrl([d.info.nom, p.perso.nom, c.titre])}">🔎 Pinterest</a></div>`);
      grid.appendChild(tile);
    });
    $('#lnk-editor').href = `index.html?${qs}`;
  }

  // ---------- Mes decks ----------
  function deckActions(d) {
    if (d.source === 'navigateur') return `<div class="deck-actions">
      <button id="btn-backup" title="Télécharge tout le deck (YAML + images) en ZIP : pour le sauvegarder ou le partager">💾 Sauvegarder en ZIP</button>
      <button id="btn-deldeck" class="del" title="Supprimer ce deck de ce navigateur">🗑 Supprimer</button>
      <span class="note">★ Mes decks : gardé dans ce navigateur. Pense à le sauvegarder en ZIP de temps en temps.</span></div>`;
    return `<div class="deck-actions">
      <button id="btn-copydeck" title="Copier ce deck dans Mes decks (gardé dans ce navigateur)">📋 Copier dans Mes decks</button>
      <span class="note">${d.source === 'serveur' ? 'Fichiers du projet (decks/), modifiables en local.' : 'Deck fourni : lecture seule.'}</span></div>`;
  }
  function bindDeckActions(d) {
    $('#btn-copydeck')?.addEventListener('click', async (e) => {
      const nom = prompt('Nom du deck dans Mes decks :', `${d.info.nom || d.id} — ma version`);
      if (!nom) return;
      e.target.disabled = true;
      try {
        const id = await TT.store.copySiteDeck(d.id, nom, (n, t, pid) => { e.target.textContent = `📋 Copie ${n}/${t} : ${pid}…`; });
        await load(); location.hash = `deck=${enc(id)}`; route();
      } catch (er) { alert(er.message); e.target.disabled = false; e.target.textContent = '📋 Copier dans Mes decks'; }
    });
    $('#btn-backup')?.addEventListener('click', async () => {
      TT.store.download(`${d.id}.zip`, await TT.zip.create(await TT.store.navDeckFiles(d.id)));
    });
    $('#btn-deldeck')?.addEventListener('click', async () => {
      if (!confirm(`Supprimer « ${d.info.nom || d.id} » de ce navigateur ? (pense à le sauvegarder en ZIP avant)`)) return;
      await TT.store.deleteNavDeck(d.id);
      await load(); location.hash = ''; route();
    });
  }
  async function copyPerso(d, p) {
    const nom = prompt('Nom du nouveau perso (cartes action et images comprises) :', `${p.perso.nom || p.id} (copie)`);
    if (!nom) return;
    try {
      TT.store.deck = d.id;
      const to = TT.store.slug(nom);
      await TT.store.copyPerso(p.id, to, nom);
      await load(); route();
    } catch (er) { alert(er.message); }
  }
  $('#btn-newdeck').addEventListener('click', async () => {
    const nom = prompt('Nom du nouveau deck (gardé dans ce navigateur) :');
    if (!nom) return;
    try { const id = await TT.store.createNavDeck(nom); await load(); location.hash = `deck=${enc(id)}`; route(); } catch (er) { alert(er.message); }
  });
  $('#btn-import').addEventListener('click', () => $('#inp-import').click());
  $('#inp-import').addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    try {
      const id = await TT.store.importNavDeck(await TT.zip.read(f), f.name.replace(/\.zip$/i, ''));
      if (id) { await load(); location.hash = `deck=${enc(id)}`; route(); }
    } catch (er) { alert('Import impossible : ' + er.message); }
  });

  function route() {
    const q = params();
    const d = decks.find((x) => x.id === q.deck) || decks.find((x) => x.id === localStorage.getItem('tt-deck')) || decks[0];
    if (!d) { $('#view').innerHTML = '<div class="empty">Aucun deck pour le moment : crée-en un avec ＋ Deck, ou importe un ZIP.</div>'; return; }
    localStorage.setItem('tt-deck', d.id);
    renderTabs(d.id);
    const p = q.perso && d.persos.find((x) => x.id === q.perso);
    if (p) persoView(d, p); else deckView(d);
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', route);
  $('#btn-reload').addEventListener('click', async () => { await load(); route(); });
  (async () => {
    TT.loadFont(TT.UI_FONT);
    try { await load(); route(); } catch (e) { $('#view').innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
  })();
})();
