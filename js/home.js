// Accueil : liste des decks avec un éventail de vraies cartes, création et import d'un deck.
(() => {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const { load, persoResolver, mountCard, create, importZip } = TT.deckData;
  // Images du web en direct, sans le proxy local : rien n'est exporté ici, et le proxy ralentirait l'ouverture des decks.
  const direct = (d, p) => { const r = persoResolver(d, p); return (n) => (TT.isUrl(n) ? n : r(n)); };
  const open = (id) => { if (id) location.href = `deck.html#deck=${encodeURIComponent(id)}`; };

  $('#btn-newdeck').addEventListener('click', async () => open(await create()));
  $('#btn-import').addEventListener('click', () => $('#inp-import').click());
  $('#inp-import').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; open(await importZip(f)); });

  document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const quote = b.parentElement.querySelector('blockquote');
    try { await navigator.clipboard.writeText(quote.textContent); b.textContent = 'Copié ✓'; setTimeout(() => { b.textContent = 'Copier la demande'; }, 2000); }
    catch { getSelection().selectAllChildren(quote); }   // presse-papiers refusé : on sélectionne le texte
  }));

  function heroCards(decks) {
    const d = decks.find((x) => x.id === 'famille-apero') || decks.find((x) => x.persos.some((p) => p.cartes.length));
    const p = d?.persos.find((x) => x.id === 'mamie-marie-chantal') || d?.persos.find((x) => x.cartes.length);
    if (!p) return;
    TT.setDeckIcons(d.info);
    const resolve = direct(d, p);
    const s = innerWidth < 500 ? 0.19 : 0.28;
    const action = (c) => c && mountCard(TT.renderAction(c, p.perso, { resolve }), TT.ACTION.W, TT.ACTION.H, s * 1.05, (el) => TT.finalizeAction(el, p.perso));
    const withArt = p.cartes.filter((c) => c.fond?.image);
    $('#hero-cards').append(...[action(withArt[0]), mountCard(TT.renderCard(p.perso, { resolve }), TT.CARD.W, TT.CARD.H, s, (el) => TT.finalize(el, p.perso)), action(withArt[1])].filter(Boolean));
  }

  function fan(el, d) {
    TT.setDeckIcons(d.info);
    d.persos.filter((p) => !p.perso.formeDe).slice(0, 3).forEach((p) => {
      el.appendChild(mountCard(TT.renderSelection(p.perso, { resolve: direct(d, p) }), TT.SELECTION.W, TT.SELECTION.H, 0.2, (c) => TT.finalizeSelection(c, p.perso)));
    });
  }

  (async () => {
    TT.loadFont(TT.UI_FONT);
    const list = $('#deck-list');
    let decks = [];
    try { decks = await load(); } catch (e) { console.error(e); }
    if (!decks.length) { list.innerHTML = '<p>Aucun deck pour le moment : crée-en un ou importe un ZIP avec les boutons en haut de la page.</p>'; return; }
    list.innerHTML = decks.map((d) => `<a class="deck" href="deck.html#deck=${encodeURIComponent(d.id)}"><span class="fan" aria-hidden="true"></span>
      <span class="txt"><b>${d.source === 'navigateur' ? '★ ' : ''}${esc(d.info.nom || d.id)}</b><small>${d.persos.length} perso${d.persos.length > 1 ? 's' : ''}</small><p>${esc(d.info.description || '')}</p></span></a>`).join('');
    try { heroCards(decks); } catch (e) { console.error(e); }
    // les cartes (images lourdes) ne sont dessinées qu'à l'approche de l'écran
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      try { fan(e.target.querySelector('.fan'), decks[[...list.children].indexOf(e.target)]); } catch (er) { console.error(er); }
    }), { rootMargin: '300px' });
    [...list.children].forEach((el) => io.observe(el));
  })();
})();
