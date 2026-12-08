// Notes d'un deck ou d'un perso (notes.md, facultatif) : sources, vrais faits, épisodes, liens…
// Markdown simple : # titres, - et 1. listes, > citations, **gras**, *italique*, `code`, [texte](https://…), adresses https://…
// Tout le HTML est échappé et seuls les liens http(s) sont créés : un deck importé ne peut pas injecter de script.
window.TT = window.TT || {};
TT.notesHtml = (md) => {
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const style = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*([^*\s][^*]*)\*/g, '<em>$1</em>');
  const link = (url, html) => `<a href="${esc(url)}" target="_blank" rel="noopener">${html}</a>`;
  // Code et liens sont mis de côté pendant la mise en forme (une adresse peut contenir des *).
  const inline = (raw) => {
    const kept = [];
    const keep = (h) => `\u0001${kept.push(h) - 1}\u0002`;
    const text = raw.replace(/[\u0001\u0002]/g, '')
      .replace(/`([^`]+)`/g, (_, c) => keep(`<code>${esc(c)}</code>`))
      .replace(/\[([^\]\u0001]+)\]\((https?:\/\/(?:[^\s()\u0001]|\([^\s()\u0001]*\))+)\)/g, (_, t, u) => keep(link(u, style(t))))
      .replace(/https?:\/\/[^\s<>\u0001]+[^\s<>\u0001.,;:!?)»"*]/g, (u) => keep(link(u, esc(u))));
    return style(text).replace(/\u0001(\d+)\u0002/g, (_, i) => kept[i]);
  };
  const out = [];
  let para = [], list = '';
  const flush = () => { if (para.length) out.push(`<p>${para.map(inline).join('<br>')}</p>`); para = []; };
  const close = () => { flush(); if (list) out.push(`</${list}>`); list = ''; };
  String(md || '').replace(/<!--[\s\S]*?-->/g, '').split(/\r?\n/).forEach((l) => {
    let m;
    if (!l.trim()) close();
    else if ((m = l.match(/^(#{1,4})\s+(.+)/))) { close(); const n = Math.min(m[1].length + 2, 5); out.push(`<h${n}>${inline(m[2])}</h${n}>`); }
    else if ((m = l.match(/^\s*(?:([-*•])|\d+[.)])\s+(.+)/))) {
      const kind = m[1] ? 'ul' : 'ol';
      if (list !== kind) { close(); out.push(`<${kind}>`); list = kind; }
      out.push(`<li>${inline(m[2])}</li>`);
    } else if ((m = l.match(/^>\s?(.*)/))) { close(); out.push(`<blockquote>${inline(m[1])}</blockquote>`); }
    else { if (list) close(); para.push(l.trim()); }
  });
  close();
  return out.join('\n');
};
