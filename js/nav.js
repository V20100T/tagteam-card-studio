// Menu du site et pied de page, communs à toutes les pages (une seule source, sans build).
// Chaque page : <body data-page="…"> puis ce script en premier, pour que le menu s'affiche tout de suite.
// Les pages mettent à jour #lnk-deck, #lnk-perso et #lnk-actions pour garder le deck et le perso en cours.
window.TT = window.TT || {};
TT.REPO = 'https://github.com/V20100T/tagteam-card-studio';
(() => {
  const page = document.body.dataset.page;
  const items = [
    ['accueil', '', 'index.html', '🏠', 'Accueil'],
    ['decks', 'lnk-deck', 'deck.html', '🗂', 'Decks'],
    ['perso', 'lnk-perso', 'perso.html', '✏️', 'Carte perso'],
    ['actions', 'lnk-actions', 'actions.html', '🃏', 'Cartes action'],
    ['ia', '', 'index.html#ia', '🤖', 'Avec une IA'],
    ['aide', '', 'aide.html', '❓', 'Aide'],
  ];
  document.currentScript.insertAdjacentHTML('afterend', `<nav class="site-nav" aria-label="Menu principal">
    <a class="brand" href="index.html">TagTeam <span>Card Generator</span></a>
    ${items.map(([key, id, href, ico, label]) => `<a class="item"${id ? ` id="${id}"` : ''} href="${href}"${key === page ? ' aria-current="page"' : ''}><i aria-hidden="true">${ico}</i><span>${label}</span></a>`).join('')}
    <a class="item repo" href="${TT.REPO}" target="_blank" rel="noopener"><span>GitHub ↗</span></a>
  </nav>`);
  // pas de pied de page dans les éditeurs : ils occupent tout l'écran
  if (page === 'perso' || page === 'actions') return;
  document.addEventListener('DOMContentLoaded', () => document.body.insertAdjacentHTML('beforeend', `<footer class="site-foot">
    <p>Projet de fan, gratuit et non officiel, 100 % vibe codé. Tag Team est un jeu de Gricha German et Corentin Lebrat,
      illustré par Naïade et édité par <a href="https://www.scorpionmasque.com/fr/tag-team" target="_blank" rel="noopener">Le Scorpion Masqué</a>.</p>
    <p><a href="aide.html">Aide</a> <a href="aide.html#jeu">Règles en bref</a> <a href="aide.html#faq">FAQ</a> <a href="${TT.REPO}" target="_blank" rel="noopener">Code sur GitHub</a></p>
  </footer>`));
})();
