// Lecture de tous les decks (fournis + « Mes decks ») pour l'accueil et la visionneuse.
window.TT = window.TT || {};
TT.deckData = (() => {
  let blobUrls = [];
  function safeYaml(t) { try { return jsyaml.load(t || '') || {}; } catch (e) { return { _err: e.message }; } }
  const toUrls = (files) => {
    const urls = {};
    files.forEach((b, n) => { urls[n] = URL.createObjectURL(b); blobUrls.push(urls[n]); });
    return urls;
  };
  // Renvoie [{ id, source, info, urls?, persos: [{ id, perso, cartes, files, urls? }] }], trié par id.
  async function load() {
    blobUrls.forEach((u) => URL.revokeObjectURL(u)); blobUrls = [];
    const site = await TT.store.siteDecks(true);
    const mine = await TT.store.refreshNav();
    const decks = site.filter((d) => !mine.includes(d.id)).map((d) => ({
      id: d.id, source: TT.LOCAL ? 'serveur' : 'site',
      info: safeYaml(d.deck),
      persos: d.persos.map((p) => ({ id: p.id, perso: safeYaml(p.perso), cartes: (safeYaml(p.actions).cartes || []), files: p.files || [] })),
    }));
    for (const id of mine) {
      const nd = await TT.store.loadNavDeck(id);
      decks.push({
        id, source: 'navigateur', info: safeYaml(nd.yaml), urls: toUrls(nd.files),
        persos: nd.persos.map((p) => ({ id: p.id, perso: safeYaml(p.perso), cartes: (safeYaml(p.actions).cartes || []), files: [...p.files.keys()], urls: toUrls(p.files) })),
      });
    }
    return decks.sort((a, b) => a.id.localeCompare(b.id));
  }
  const persoResolver = (d, p) => (name) => TT.resolveRef(name, (n) => (p?.urls ? p.urls[n] || n : `decks/${d.id}/${p?.id}/${n}`));
  const deckResolver = (d) => (name) => TT.resolveRef(name, (n) => (d.urls ? d.urls[n] || n : `decks/${d.id}/${n}`));

  // Monte une carte réduite dans un conteneur à la bonne taille (jamais plus large que l'écran).
  function mountCard(el, w, h, scale, fin) {
    scale = Math.min(scale, (document.documentElement.clientWidth - 32) / w);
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

  // « ＋ Deck » et « 📥 Importer » : renvoient l'id du deck, ou null si annulé.
  async function create() {
    const nom = prompt('Nom du nouveau deck (gardé dans ce navigateur) :');
    if (!nom) return null;
    try { return await TT.store.createNavDeck(nom); } catch (er) { alert(er.message); return null; }
  }
  async function importZip(file) {
    if (!file) return null;
    try { return await TT.store.importNavDeck(await TT.zip.read(file), file.name.replace(/\.zip$/i, '')); }
    catch (er) { alert('Import impossible : ' + er.message); return null; }
  }
  return { load, persoResolver, deckResolver, mountCard, create, importZip };
})();
