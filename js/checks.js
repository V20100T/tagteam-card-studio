// Vérification de cohérence d'un perso et de ses cartes action.
// TT.checkPerso(perso, cartes, { files, types }) -> [{ niveau: 'erreur' | 'manque', msg }]
//   files : liste des fichiers du dossier du perso (chemins relatifs), si connue
//   types : liste des types de config/types.yml
window.TT = window.TT || {};

(() => {
  const STATIC = ['attaque', 'defense', 'ok', 'rate', 'partenaire', 'adversaire', 'retourner', 'perso'];

  // Une référence d'icône est-elle valable pour ce perso ?
  TT.isKnownIcon = function (code, perso) {
    if (!code) return true;
    code = String(code).trim();
    if (STATIC.includes(code) || /^(xp|pv)\s*([+-]\s*(\d+|x|X))?$/.test(code) || /^deg\s*(\+\s*(\d+|x|X))?$/.test(code)) return true;
    if (TT.ICONS[code]) return true;
    if ((perso.icones && perso.icones[code]) || (TT.DECK_ICONS && TT.DECK_ICONS[code])) return true;
    return TT.isImageRef(code);
  };

  TT.checkPerso = function (perso, cartes = [], { files = null, types = [] } = {}) {
    const out = [];
    const err = (msg) => out.push({ niveau: 'erreur', msg });
    const manque = (msg) => out.push({ niveau: 'manque', msg });
    const p = perso || {};
    // fichier image local introuvable ? (les URL ne sont pas vérifiées)
    const missing = (ref) => files && TT.isImageRef(ref) && !TT.isUrl(ref) && !files.includes(ref);
    const icon = (ref, where) => {
      if (!ref) return;
      if (!TT.isKnownIcon(ref, p)) err(`Icône inconnue « ${ref} » (${where})`);
      else if (missing(ref)) err(`Fichier introuvable « ${ref} » (${where})`);
    };

    // ---- carte perso
    if (!p.nom) err('Pas de nom');
    if (!p.fond || !p.fond.image) manque("Carte perso : pas d'illustration");
    else if (missing(p.fond.image)) err(`Carte perso : fichier introuvable « ${p.fond.image} »`);
    if (!p.logo) manque('Pas de logo');
    icon(p.logo, 'logo');
    if (p.objet) icon(p.objet.icone, 'objet');
    if (!p.type1 || !p.type2) manque('Type 1 / type 2 incomplets');
    (p.pistes || []).forEach((t, i) => {
      icon(t.portrait, `portrait piste ${i + 1}`);
      (t.speciales || []).forEach((s) => { if (s.type === 'icone') icon(s.icone, `case spéciale PV ${s.pv}`); });
      (t.speciales || []).forEach((s) => { if (+s.pv > +t.pv) err(`Case spéciale PV ${s.pv} au-delà du max (${t.pv})`); });
    });
    if (p.pouvoir) {
      icon(p.pouvoir.icone, 'pouvoir');
      (p.pouvoir.icones || []).forEach((c, i) => icon(c, `pouvoir case ${i + 1}`));
      if (p.pouvoir.centre) icon(p.pouvoir.centre, 'pouvoir centre');
    }
    if (p.jetons != null && !Array.isArray(p.jetons)) err('jetons : une liste est attendue');
    (Array.isArray(p.jetons) ? p.jetons : []).forEach((j, i) => {
      const faces = typeof j === 'string' ? [j] : Array.isArray(j?.faces) ? j.faces : [j?.faces || j?.icone];
      if (faces.length > 2) err(`Jeton ${i + 1} : 2 faces maximum`);
      faces.forEach((f) => icon(f, `jeton ${i + 1}`));
    });
    Object.entries(p.icones || {}).forEach(([n, ic]) => {
      const ref = typeof ic === 'string' ? ic : ic && (ic.image || ic.icone);
      if (missing(ref)) err(`Icône du perso « ${n} » : fichier introuvable « ${ref} »`);
    });

    // ---- cartes action (une forme, ex. Ōzaru, utilise les cartes du perso de base)
    if (p.formeDe) return out;
    if (!cartes.length) { manque('Aucune carte action'); return out; }
    const nbPrinc = cartes.filter((c) => c.principale).length;
    if (nbPrinc === 0) manque('Pas de carte principale (★)');
    if (nbPrinc > 1) err(`${nbPrinc} cartes principales (★) : une seule attendue`);
    const sansImage = cartes.filter((c) => !c.fond || !c.fond.image).map((c) => c.titre);
    if (sansImage.length) manque(`${sansImage.length} carte(s) action sans illustration : ${sansImage.join(', ')}`);
    cartes.forEach((c) => {
      const t = `« ${c.titre || 'sans titre'} »`;
      if (!c.titre) err('Carte action sans titre');
      if (c.fond && c.fond.image && missing(c.fond.image)) err(`${t} : fichier introuvable « ${c.fond.image} »`);
      if (types.length && c.type && !types.some((x) => x.id === c.type)) manque(`${t} : type inconnu « ${c.type} »`);
      const lines = Array.isArray(c.actions) ? c.actions : c.actions ? [c.actions] : [];
      if (!lines.join('').trim() && !(c.texte || '').trim()) err(`${t} : ni ligne d'action ni texte`);
      const codes = [];
      if (c.duo != null) {
        if (!c.duo || !c.duo.avec) err(`${t} : duo sans « avec » (nom du Partenaire)`);
        else if (!(c.duo.texte || '').trim()) err(`${t} : duo sans texte`);
        String(c.duo?.texte || '').replace(/\{([^}]+)\}/g, (_, k) => { codes.push(k); return ''; });
      }
      lines.forEach((l) => TT.tokenizeLine(l).forEach((k) => { if (k.t === 'icon') codes.push(k.v); }));
      String(c.texte || '').replace(/\{([^}]+)\}/g, (_, k) => { codes.push(k); return ''; });
      [...new Set(codes)].filter((k) => !TT.isKnownIcon(k, p)).forEach((k) => err(`${t} : icône inconnue {${k}}`));
    });
    return out;
  };

  // Résumé court pour un badge.
  TT.checkSummary = (list) => {
    const e = list.filter((x) => x.niveau === 'erreur').length;
    const m = list.length - e;
    if (!list.length) return { cls: 'ok', txt: '✅ Complet' };
    if (e) return { cls: 'err', txt: `⛔ ${e} erreur(s)${m ? ` · ${m} à faire` : ''}` };
    return { cls: 'todo', txt: `🛠 ${m} à faire` };
  };
})();
