// Accessoires de la boutique (v1.34.0) : gabarits de sciage, cribbage, supports, porte-montages, diffuseur…
// Une commande du site = une seule fiche et une seule ligne dans la file, avec la liste des pièces à imprimer.
// S'il y a aussi une maquette dans la commande, les accessoires s'ajoutent à sa fiche.
// c.accessoires = [{ id (article Wix), nom, options: [], texte, quantite (null = pas encore lue), prix, faits: { cle: n } }]

export const estAccessoires = c => !!c && c.produit === 'accessoires';
export const accessoiresDe = c => (c && Array.isArray(c.accessoires) ? c.accessoires : []);

// Un article sans lien de zone, qui n'est ni une carte-cadeau ni une maquette (une maquette sans lien reste une maquette).
export function estAccessoireWix(w) {
  const t = String((w && w.article) || '');
  return !!w && !w.lien && w.carteCadeau !== true && !!t && !/maquette|g(e)?orama signature|[ée]dition|carte[- ]cadeau|gift ?card/i.test(t);
}
export function articleDepuisWix(w) {
  const [nom, ...reste] = String(w.article || '').split(' · ');
  const options = Array.isArray(w.options) ? w.options : reste.join(' · ').split(/\s{2,}/);
  return {
    id: w.id, nom: (w.nomArticle || nom).trim(), options: options.map(x => String(x).trim()).filter(Boolean), texte: w.texte || '',
    quantite: Number(w.quantite) > 0 ? Number(w.quantite) : null, prix: Number(w.prix) || 0, faits: {},
  };
}

/* ---------- Gabarits de sciage : fichiers et temps ---------- */
export const DOSSIER_GABARITS = '08_Banque_modèles_3D\\Boutique\\01-gabarit-sciage\\stencil billot\\inverse-v3';
export const PROJET_GABARITS = 'makerworld\\gabarit-sciage-georama-28-plateaux-v3-H2C.3mf';
const PLANS = { '2x4': 'P2x4', '2x6': 'P2x6', '4x4': 'P4x4' };
const planDe = t => { const k = String(t).toLowerCase().replace(/\s/g, '').replace(/×/g, 'x'); return /rendement|max/.test(k) ? 'MAX' : PLANS[k] || ''; };
// Heures mesurées : projet des 28 gabarits tranché pour la H2C (29 déc. 2026)
const HEURES_GABARIT = { 'MAX-6': 3.7, 'MAX-7': 4.0, 'MAX-8': 4.1, 'MAX-9': 4.7, 'MAX-10': 5.3, 'MAX-11': 5.6, 'MAX-12': 5.4, 'P2x4-6': 3.7, 'P2x4-7': 4.0, 'P2x4-8': 4.2, 'P2x4-9': 4.7, 'P2x4-10': 5.2, 'P2x4-11': 5.8, 'P2x4-12': 6.1, 'P2x6-6': 3.7, 'P2x6-7': 3.8, 'P2x6-8': 4.3, 'P2x6-9': 4.6, 'P2x6-10': 5.0, 'P2x6-11': 5.3, 'P2x6-12': 5.5, 'P4x4-6': 3.4, 'P4x4-7': 3.8, 'P4x4-8': 4.1, 'P4x4-9': 4.3, 'P4x4-10': 5.3, 'P4x4-11': 5.2, 'P4x4-12': 5.4 };
const PLATEAU_GABARIT = { 'MAX-6': 1, 'MAX-7': 2, 'MAX-8': 3, 'MAX-9': 4, 'MAX-10': 5, 'MAX-11': 6, 'MAX-12': 7, 'P2x4-6': 8, 'P2x4-7': 9, 'P2x4-8': 10, 'P2x4-9': 11, 'P2x4-10': 12, 'P2x4-11': 13, 'P2x4-12': 14, 'P2x6-6': 15, 'P2x6-7': 16, 'P2x6-8': 17, 'P2x6-9': 18, 'P2x6-10': 19, 'P2x6-11': 20, 'P2x6-12': 21, 'P4x4-6': 22, 'P4x4-7': 23, 'P4x4-8': 24, 'P4x4-9': 25, 'P4x4-10': 26, 'P4x4-11': 27, 'P4x4-12': 28 };
const HEURES_AUTRE = 4;   // accessoire sans temps mesuré : estimation

// Pièces à imprimer pour UN exemplaire de l'article.
export function piecesDe(a) {
  if (/gabarit/i.test(a.nom) && /billot|sciage/i.test(a.nom)) {
    const plan = a.options.map(planDe).find(Boolean) || '';
    const taille = a.options.find(o => /\d\s*po/i.test(o)) || '';
    const serie = /\((\d+)\s*(?:à|-|to)\s*(\d+)/i.exec(taille);
    const seul = /(\d+)\s*po/i.exec(taille);
    const po = serie ? Array.from({ length: serie[2] - serie[1] + 1 }, (_, i) => Number(serie[1]) + i) : seul ? [Number(seul[1])] : [];
    if (plan && po.length) {
      return po.map(n => ({
        cle: plan + '-' + n, nom: n + ' po · ' + (plan === 'MAX' ? 'rendement maximal' : plan.slice(1).replace('x', ' × ')),
        fichier: 'gabarit_INVERSE_' + plan + '_' + n + 'po_v3.3mf', plateau: PLATEAU_GABARIT[plan + '-' + n] || null, heures: HEURES_GABARIT[plan + '-' + n] || HEURES_AUTRE,
      }));
    }
  }
  return [{ cle: 'piece', nom: a.options.join(' · ') || a.nom, fichier: '', plateau: null, heures: HEURES_AUTRE }];
}
const qte = a => a.quantite || 1;
// Toutes les pièces de la commande : [{ a, cle, nom, fichier, heures, voulu, fait }]
export function piecesCommande(c) {
  return accessoiresDe(c).flatMap(a => piecesDe(a).map(p => Object.assign({ a, voulu: qte(a), fait: Math.min(qte(a), Number((a.faits || {})[p.cle]) || 0) }, p)));
}
export function bilanAccessoires(c) {
  const l = piecesCommande(c);
  const total = l.reduce((s, p) => s + p.voulu, 0), faites = l.reduce((s, p) => s + p.fait, 0);
  return { total, faites, heures: Math.round(l.reduce((s, p) => s + (p.voulu - p.fait) * p.heures, 0) * 10) / 10, quantiteInconnue: accessoiresDe(c).some(a => !a.quantite) };
}
// « 33 pièces : Gabarit de sciage à billots »
export function resumeAccessoires(c) {
  const noms = [...new Set(accessoiresDe(c).map(a => a.nom))];
  const n = bilanAccessoires(c).total;
  return noms.join(', ') + (n ? ' (' + n + ' pièce' + (n > 1 ? 's' : '') + ')' : '');
}
export function listeTexte(c) {
  return accessoiresDe(c).map(a => '- ' + (a.quantite > 1 ? a.quantite + ' × ' : '') + a.nom + (a.options.length ? ', ' + a.options.join(', ') : '') + (a.texte ? ' (« ' + a.texte + ' »)' : '')).join('\n');
}
// Change le nombre de pièces faites. cle = null : toutes (n = Infinity) ou aucune (n = 0).
export function avecFaits(c, idArticle, cle, n) {
  return accessoiresDe(c).map(a => {
    if (idArticle && a.id !== idArticle) return a;
    const faits = Object.assign({}, a.faits);
    piecesDe(a).forEach(p => { if (!cle || p.cle === cle) faits[p.cle] = Math.max(0, Math.min(qte(a), n)); });
    return Object.assign({}, a, { faits });
  });
}

/* ---------- Courriels d'une commande d'accessoires seulement ---------- */
const FIN = '\n\n{signature}';
export const COURRIELS_ACCESSOIRES = {
  confirmation: { objet: 'Confirmation de votre commande Georama ({numero})', corps: 'Bonjour {prenom},\n\nMerci pour votre commande ! Elle est confirmée et sera imprimée à Saint-Félicien.\n\nVotre commande {numero} :\n{liste_articles}\n\n- {ligne_livraison}\n\nNous vous écrirons quand elle sera prête à partir.' + FIN },
  recue: { objet: 'Votre commande Georama est reçue ({numero})', corps: 'Bonjour {prenom},\n\nMerci pour votre commande {numero} :\n{liste_articles}\n\nLivraison prévue : vers le {date_livraison}\n\nPour toute question, répondez simplement à ce courriel.' + FIN },
  production: { objet: 'Votre commande est en production ({numero})', corps: 'Bonjour {prenom},\n\nBonne nouvelle : votre commande {numero} est en cours d\'impression à Saint-Félicien.\n\n{liste_articles}\n\nLivraison toujours prévue vers le {date_livraison}.' + FIN },
  prete: { objet: 'Votre commande est prête ({numero})', corps: 'Bonjour {prenom},\n\nVotre commande {numero} est terminée et vous attend à Saint-Félicien. Répondez à ce courriel pour convenir d\'un moment pour passer la chercher.' + FIN },
  expediee: { objet: 'Votre commande est en route ({numero})', corps: 'Bonjour {prenom},\n\nVotre commande {numero} est partie par Postes Canada.\n\n{liste_articles}\n\nNuméro de suivi : {suivi}\nSuivre le colis : {lien_suivi}' + FIN },
  merci: { objet: 'Votre commande Georama est-elle à votre goût ?', corps: 'Bonjour {prenom},\n\nVotre commande {numero} est maintenant chez vous. Une photo en action nous ferait très plaisir : répondez simplement à ce courriel.\n{paragraphe_avis}\nMerci de votre confiance.' + FIN },
  sondage: { objet: 'Deux minutes pour nous aider à faire mieux ?', corps: 'Bonjour {prenom},\n\nVous avez reçu votre commande Georama il y a quelques semaines. Chaque commentaire nous aide à nous améliorer.\n\n{paragraphe_sondage}\n\nMerci beaucoup.' + FIN },
};
export function modelePour(mod, c) { return estAccessoires(c) && COURRIELS_ACCESSOIRES[mod.id] ? Object.assign({}, mod, COURRIELS_ACCESSOIRES[mod.id]) : mod; }
