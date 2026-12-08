// Stockage des decks. Trois sources :
//   - « dossier »    : un dossier du disque via File System Access API (Chromium/Chrome/Edge), lecture + écriture ;
//   - « navigateur » : « Mes decks », gardés dans le navigateur (IndexedDB), lecture + écriture, sur tous les navigateurs ;
//   - « site »       : les decks fournis avec l'outil, en lecture seule
//                      (local : /api/decks de serve.py ; en ligne : decks/index.json généré par tools/build-index.py).
// Arborescence d'un deck : <deck>/deck.yml + <deck>/<perso>/perso.yml, actions.yml, images, actions/, export/.
// Les méthodes perso travaillent dans le deck courant (TT.store.deck).
window.TT = window.TT || {};


TT.store = (() => {
  // ---------- IndexedDB : poignée du dossier + fichiers de « Mes decks » ----------
  const DB = 'tt-card-generator', HANDLES = 'handles', FILES = 'files';
  let dbp = null;
  const idb = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, 2);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains(HANDLES)) r.result.createObjectStore(HANDLES);
      if (!r.result.objectStoreNames.contains(FILES)) r.result.createObjectStore(FILES);
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  const tx = async (store, mode, fn) => {
    const db = await idb();
    return new Promise((res, rej) => {
      const t = db.transaction(store, mode);
      const out = fn(t.objectStore(store));
      t.oncomplete = () => res(out && 'result' in out ? out.result : undefined);
      t.onerror = () => rej(t.error);
    });
  };
  const idbGet = (k) => tx(HANDLES, 'readonly', (s) => s.get(k)).catch(() => null);
  const idbSet = (k, v) => tx(HANDLES, 'readwrite', (s) => s.put(v, k)).catch(() => null);

  // Système de fichiers virtuel de « Mes decks » : clé = chemin « deck/perso/fichier », valeur = Blob.
  const range = (prefix) => IDBKeyRange.bound(prefix, prefix + '￿');
  const nav = {
    get: (path) => tx(FILES, 'readonly', (s) => s.get(path)),
    put: (path, data) => tx(FILES, 'readwrite', (s) => s.put(data instanceof Blob ? data : new Blob([data], { type: 'text/plain' }), path)),
    keys: (prefix = '') => tx(FILES, 'readonly', (s) => (prefix ? s.getAllKeys(range(prefix)) : s.getAllKeys())),
    remove: (prefix) => tx(FILES, 'readwrite', (s) => s.delete(range(prefix))),
    async text(path) { const b = await this.get(path); return b ? b.text() : null; },
    async decks() { return [...new Set((await this.keys()).filter((k) => /^[^/]+\/deck\.yml$/.test(k)).map((k) => k.split('/')[0]))].sort(); },
  };

  // ---------- decks fournis (lecture seule) ----------
  let siteCache = null;
  async function siteDecks(fresh = false) {
    if (siteCache && !fresh) return siteCache;
    const tryJson = async (url) => { try { const r = await fetch(url, { cache: 'no-store' }); return r.ok ? (await r.json()).decks : null; } catch { return null; } };
    siteCache = (TT.LOCAL ? await tryJson('api/decks') : null) || (await tryJson('decks/index.json')) || [];
    return siteCache;
  }

  let root = null;
  let folderOk = false;
  let deck = localStorage.getItem('tt-deck') || 'exemple';
  let navDeckIds = [];
  const IMG = /\.(png|jpe?g|webp|gif|svg|avif)$/i;
  const slug = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const store = {
    supported: 'showDirectoryPicker' in window,
    nav,
    slug,
    get root() { return root; },
    get deck() { return deck; },
    set deck(v) { deck = v; localStorage.setItem('tt-deck', v); },

    // Source du deck courant (ou d'un deck donné).
    // « Mes decks » l'emporte à id égal ; sinon dossier connecté ; sinon les decks du projet :
    // « serveur » en local (modifiables : serve.py écrit les fichiers), « site » en ligne (lecture seule).
    source(id = deck) {
      if (navDeckIds.includes(id)) return 'navigateur';
      if (root && folderOk) return 'dossier';
      return TT.LOCAL ? 'serveur' : 'site';
    },
    // true quand on peut enregistrer dans le deck courant
    get connected() { return this.source() !== 'site'; },
    // Où l'on enregistre, pour les messages : « dossier/deck/perso » ou « Mes decks/deck/perso ».
    where(id) { const s = this.source(); return `${s === 'dossier' ? root.name : s === 'serveur' ? 'decks' : 'Mes decks (navigateur)'}/${deck}${id ? '/' + id : ''}`; },

    siteDecks,
    async apiDecks() { return siteDecks(); },
    async refreshNav() { navDeckIds = await nav.decks().catch(() => []); return navDeckIds; },

    async deckDir(create = false) { return root.getDirectoryHandle(deck, { create }); },

    // Decks visibles : ceux du dossier connecté (sinon ceux fournis) + « Mes decks » (qui l'emportent à id égal).
    // Renvoie [{ id, yaml, source }].
    async listDecks() {
      await this.refreshNav();
      const out = [];
      if (root && folderOk) {
        for await (const [name, h] of root.entries()) {
          if (h.kind !== 'directory' || navDeckIds.includes(name)) continue;
          try { out.push({ id: name, yaml: await (await (await h.getFileHandle('deck.yml')).getFile()).text(), source: 'dossier' }); } catch { /* pas un deck */ }
        }
      } else {
        (await siteDecks(true)).filter((d) => !navDeckIds.includes(d.id)).forEach((d) => out.push({ id: d.id, yaml: d.deck, source: TT.LOCAL ? 'serveur' : 'site' }));
      }
      for (const id of navDeckIds) out.push({ id, yaml: await nav.text(`${id}/deck.yml`), source: 'navigateur' });
      return out.sort((a, b) => a.id.localeCompare(b.id));
    },

    async pick() {
      root = await window.showDirectoryPicker({ id: 'tt-decks', mode: 'readwrite' });
      await idbSet('root', root);
      folderOk = true;
      return root;
    },

    // Récupère le dossier mémorisé. Renvoie 'ok', 'prompt' (clic requis) ou null.
    async restore() {
      await this.refreshNav();
      if (!this.supported) return null;
      const h = await idbGet('root');
      if (!h) return null;
      root = h;
      const perm = await h.queryPermission({ mode: 'readwrite' });
      folderOk = perm === 'granted';
      return folderOk ? 'ok' : 'prompt';
    },
    async reconnect() {
      if (!root) return false;
      folderOk = (await root.requestPermission({ mode: 'readwrite' })) === 'granted';
      return folderOk;
    },

    async list() {
      const src = this.source();
      if (src === 'site' || src === 'serveur') return ((await siteDecks(src === 'serveur')).find((d) => d.id === deck)?.persos || []).map((p) => p.id);
      if (src === 'navigateur') return [...new Set((await nav.keys(`${deck}/`)).filter((k) => /^[^/]+\/[^/]+\/perso\.yml$/.test(k)).map((k) => k.split('/')[1]))].sort();
      const out = [];
      let dir;
      try { dir = await this.deckDir(); } catch { return []; }
      for await (const [name, h] of dir.entries()) {
        if (h.kind !== 'directory') continue;
        try { await h.getFileHandle('perso.yml'); out.push(name); } catch { /* pas un perso */ }
      }
      return out.sort();
    },

    // Charge perso.yml (+ actions.yml s'il existe) et les images du dossier et de actions/.
    // Renvoie { yaml, actionsYaml, files: Map(chemin relatif -> Blob) }.
    async load(id) {
      const src = this.source();
      if (src === 'navigateur') {
        const base = `${deck}/${id}/`;
        const yaml = await nav.text(base + 'perso.yml');
        if (yaml == null) throw new Error(`${id} introuvable dans Mes decks`);
        const files = new Map();
        for (const k of await nav.keys(base)) {
          const rel = k.slice(base.length);
          if (IMG.test(rel) && (!rel.includes('/') || rel.startsWith('actions/'))) files.set(rel, await nav.get(k));
        }
        return { yaml, actionsYaml: await nav.text(base + 'actions.yml'), files };
      }
      if (src === 'serveur') {   // local : fichiers de decks/ lus via serve.py, images comprises
        const base = `decks/${deck}/${id}/`;
        const r = await fetch(base + 'perso.yml', { cache: 'no-store' }); if (!r.ok) throw new Error(`${base}perso.yml introuvable`);
        const ra = await fetch(base + 'actions.yml', { cache: 'no-store' });
        const p = (await siteDecks(true)).find((d) => d.id === deck)?.persos.find((x) => x.id === id);
        const files = new Map();
        for (const f of p?.files || []) {
          if (!IMG.test(f)) continue;
          try { const ri = await fetch(base + f, { cache: 'no-store' }); if (ri.ok) files.set(f, await ri.blob()); } catch { /* */ }
        }
        return { yaml: await r.text(), actionsYaml: ra.ok ? await ra.text() : null, files };
      }
      if (src === 'site') {   // lecture seule : on lit les fichiers publiés
        const base = `decks/${deck}/${id}/`;
        const r = await fetch(base + 'perso.yml'); if (!r.ok) throw new Error(`${base}perso.yml introuvable`);
        const ra = await fetch(base + 'actions.yml');
        return { yaml: await r.text(), actionsYaml: ra.ok ? await ra.text() : null, files: new Map(), baseUrl: base };
      }
      const dir = await (await this.deckDir()).getDirectoryHandle(id);
      const readText = async (name) => { try { return await (await (await dir.getFileHandle(name)).getFile()).text(); } catch { return null; } };
      const yaml = await readText('perso.yml');
      const actionsYaml = await readText('actions.yml');
      const files = new Map();
      const scan = async (d, prefix) => {
        for await (const [name, h] of d.entries()) {
          if (h.kind === 'file' && IMG.test(name)) files.set(prefix + name, await h.getFile());
          else if (h.kind === 'directory' && name === 'actions' && !prefix) await scan(h, 'actions/');
        }
      };
      await scan(dir, '');
      return { yaml, actionsYaml, files };
    },

    // Écrit un fichier (chemin relatif, sous-dossiers créés au besoin) dans un dossier du disque.
    async writeFile(dir, path, data) {
      const parts = path.split('/');
      for (const sub of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(sub, { create: true });
      const fh = await dir.getFileHandle(parts[parts.length - 1], { create: true });
      const w = await fh.createWritable();
      await w.write(data);
      await w.close();
    },

    // Écrit un fichier du perso (chemin relatif au dossier du perso), quelle que soit la source.
    async writePersoFile(id, path, data) {
      const src = this.source();
      if (src === 'navigateur') return nav.put(`${deck}/${id}/${path}`, data);
      if (src === 'dossier') return this.writeFile(await (await this.deckDir(true)).getDirectoryHandle(id, { create: true }), path, data);
      if (src === 'serveur') {
        const r = await fetch(`api/save?deck=${encodeURIComponent(deck)}&perso=${encodeURIComponent(id)}&path=${encodeURIComponent(path)}`, { method: 'POST', body: data });
        if (!r.ok) throw new Error(`Enregistrement refusé : ${await r.text()}`);
        siteCache = null;
        return;
      }
      throw new Error('Deck en lecture seule : copie-le dans « Mes decks » pour le modifier.');
    },

    // Notes facultatives (notes.md) d'un deck, ou d'un perso si pid est donné. Renvoie le texte, ou '' s'il n'y en a pas.
    async notes(id, pid = '') {
      const path = `${id}/${pid ? pid + '/' : ''}notes.md`;
      try {
        if (navDeckIds.includes(id)) return (await nav.text(path)) || '';
        const r = await fetch(`decks/${path}`, { cache: 'no-store' });
        return r.ok ? await r.text() : '';
      } catch { return ''; }
    },

    // Écrit un fichier texte (perso.yml / actions.yml) + les images modifiées.
    async save(id, yamlText, assets, filename = 'perso.yml') {
      await this.writePersoFile(id, filename, yamlText);
      for (const [name, a] of assets) {
        if (a.dirty) { await this.writePersoFile(id, name, a.blob); a.dirty = false; }
      }
    },

    // Export PNG : dans le dossier export/ du perso (dossier connecté), sinon téléchargé.
    async saveExport(id, filename, blob) {
      if (this.source() === 'serveur') {
        const r = await fetch(`api/export?deck=${encodeURIComponent(deck)}&perso=${encodeURIComponent(id)}&name=${encodeURIComponent(filename)}`, { method: 'POST', body: blob });
        if (!r.ok) throw new Error(await r.text());
        return;
      }
      if (this.source() !== 'dossier') return this.download(`${id}-${filename}`, blob);
      const dir = await (await this.deckDir(true)).getDirectoryHandle(id, { create: true });
      const ex = await dir.getDirectoryHandle('export', { create: true });
      await this.writeFile(ex, filename, blob);
    },

    // ---------- « Mes decks » : créer, copier, sauvegarder, importer, supprimer ----------
    async createNavDeck(nom) {
      const id = slug(nom) || 'deck';
      await this.refreshNav();
      if (navDeckIds.includes(id)) throw new Error(`Le deck « ${id} » existe déjà dans Mes decks`);
      await nav.put(`${id}/deck.yml`, `# Deck = un univers / thème qui regroupe des persos\nnom: ${JSON.stringify(nom)}\ndescription: ""\ntheme: braise\n`);
      await this.refreshNav();
      return id;
    },
    // Copie un deck du site dans Mes decks (fichiers YAML + images publiées ; pas les exports).
    // Copie un deck fourni dans Mes decks sous le nom donné (YAML + images publiées ; pas les exports). Renvoie le nouvel id.
    async copySiteDeck(id, nom, onProgress = () => {}) {
      const d = (await siteDecks()).find((x) => x.id === id);
      if (!d) throw new Error('Deck introuvable');
      const to = slug(nom) || id;
      await this.refreshNav();
      if (navDeckIds.includes(to)) throw new Error(`Le deck « ${to} » existe déjà dans Mes decks`);
      let yml = d.deck || '';
      yml = /^nom:.*$/m.test(yml) ? yml.replace(/^nom:.*$/m, `nom: ${JSON.stringify(nom)}`) : `nom: ${JSON.stringify(nom)}\n` + yml;
      let n = 0;
      for (const p of d.persos) {
        onProgress(++n, d.persos.length, p.id);
        await nav.put(`${to}/${p.id}/perso.yml`, p.perso || '');
        if (p.actions) await nav.put(`${to}/${p.id}/actions.yml`, p.actions);
        for (const f of p.files || []) {
          if (!IMG.test(f) && f !== 'notes.md') continue;
          try { const r = await fetch(`decks/${id}/${p.id}/${f}`); if (r.ok) await nav.put(`${to}/${p.id}/${f}`, await r.blob()); } catch { /* image absente */ }
        }
      }
      const notes = await this.notes(id);
      if (notes) await nav.put(`${to}/notes.md`, notes);
      await nav.put(`${to}/deck.yml`, yml);   // en dernier : le deck n'apparaît qu'une fois complet
      await this.refreshNav();
      return to;
    },
    // Charge un deck de Mes decks : { yaml, persos: [{ id, perso, actions, files: Map(chemin -> Blob) }] }.
    async loadNavDeck(id) {
      const keys = await nav.keys(`${id}/`);
      const ids = [...new Set(keys.filter((k) => /^[^/]+\/[^/]+\/perso\.yml$/.test(k)).map((k) => k.split('/')[1]))].sort();
      const persos = [];
      for (const pid of ids) {
        const base = `${id}/${pid}/`;
        const files = new Map();
        for (const k of keys) {
          if (!k.startsWith(base)) continue;
          const rel = k.slice(base.length);
          if (IMG.test(rel) && (!rel.includes('/') || rel.startsWith('actions/'))) files.set(rel, await nav.get(k));
        }
        persos.push({ id: pid, perso: await nav.text(base + 'perso.yml'), actions: await nav.text(base + 'actions.yml'), files });
      }
      const files = new Map();   // images du deck (dos des cartes)
      for (const k of keys) { const rel = k.slice(id.length + 1); if (!rel.includes('/') && IMG.test(rel)) files.set(rel, await nav.get(k)); }
      return { yaml: await nav.text(`${id}/deck.yml`), persos, files };
    },
    // Tous les fichiers d'un deck de Mes decks (sauf exports), pour le ZIP de sauvegarde.
    async navDeckFiles(id) {
      const out = [];
      for (const k of await nav.keys(`${id}/`)) if (!/\/export\//.test(k)) out.push({ path: k, data: await nav.get(k) });
      return out;
    },
    // Importe un ZIP de deck (« <deck>/deck.yml … » ou « deck.yml … » à la racine). Renvoie l'id du deck.
    async importNavDeck(files, fallbackId) {
      const paths = [...files.keys()];
      let prefix = '';
      if (!files.has('deck.yml')) {
        const top = paths.find((p) => /^[^/]+\/deck\.yml$/.test(p));
        if (!top) throw new Error('Pas de deck.yml dans ce ZIP');
        prefix = top.split('/')[0] + '/';
      }
      const id = slug(prefix ? prefix.slice(0, -1) : fallbackId) || 'deck';
      await this.refreshNav();
      if (navDeckIds.includes(id) && !confirm(`Le deck « ${id} » existe déjà dans Mes decks : le remplacer ?`)) return null;
      if (navDeckIds.includes(id)) await nav.remove(`${id}/`);
      for (const [p, blob] of files) if (p.startsWith(prefix) && !p.endsWith('/')) await nav.put(id + '/' + p.slice(prefix.length), blob);
      await this.refreshNav();
      return id;
    },
    async deleteNavDeck(id) { await nav.remove(`${id}/`); await this.refreshNav(); },

    // Copie un perso (YAML, cartes action, images donc jetons compris) sous un nouvel id dans le deck courant.
    async copyPerso(fromId, toId, nom) {
      if (!this.connected) throw new Error('Deck en lecture seule : copie-le dans « Mes decks » pour le modifier.');
      const { yaml, actionsYaml, files } = await this.load(fromId);
      const existing = await this.list();
      if (existing.includes(toId)) throw new Error(`Le perso « ${toId} » existe déjà dans ce deck`);
      let text = yaml;
      if (nom) text = /^nom:.*$/m.test(text) ? text.replace(/^nom:.*$/m, `nom: ${JSON.stringify(nom)}`) : `nom: ${JSON.stringify(nom)}\n` + text;
      await this.writePersoFile(toId, 'perso.yml', text);
      if (actionsYaml) await this.writePersoFile(toId, 'actions.yml', actionsYaml);
      for (const [name, blob] of files) await this.writePersoFile(toId, name, blob);
      return toId;
    },

    download(filename, data) {
      const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
      const a = Object.assign(document.createElement('a'), { href: url, download: filename });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    },
  };
  return store;
})();
