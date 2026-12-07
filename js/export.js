// Export PNG d'une carte (polices Google embarquées pour un rendu fidèle).
window.TT = window.TT || {};
(() => {
  const cache = new Map();
  async function fontEmbedCss(families) {
    const key = families.join('|');
    if (cache.has(key)) return cache.get(key);
    let css = '';
    for (const fam of families) {
      const url = fam === TT.UI_FONT ? TT.fontUrl(fam) : TT.fontUrlSimple(fam);
      let txt = await (await fetch(url)).text();
      // garder seulement les sous-ensembles latin / latin-ext (accents français)
      const blocks = txt.split(/(?=\/\* )/).filter((b) => /^\/\* latin(-ext)? \*\//.test(b) || !b.startsWith('/*'));
      if (blocks.some((b) => b.includes('@font-face'))) txt = blocks.join('');
      const urls = [...new Set([...txt.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]))];
      const datas = await Promise.all(urls.map(async (u) => {
        const b = await (await fetch(u)).blob();
        return new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
      }));
      urls.forEach((u, i) => { txt = txt.split(u).join(datas[i]); });
      css += txt;
    }
    cache.set(key, css);
    return css;
  }
  TT.exportPng = async function (cardEl, perso, { dpi = 300, round = true, width = TT.CARD.W, height = TT.CARD.H } = {}) {
    const t = TT.resolvedTheme(TT.normalize(perso));
    const fontCss = await fontEmbedCss([t.police, TT.UI_FONT]);
    cardEl.classList.toggle('tt-square', !round);
    try {
      return await htmlToImage.toBlob(cardEl, {
        pixelRatio: dpi / 25.4 / TT.CARD.PX_PER_MM,
        width, height,
        fontEmbedCSS: fontCss,
      });
    } finally { cardEl.classList.remove('tt-square'); }
  };
})();
