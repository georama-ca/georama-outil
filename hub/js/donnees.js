// Règles d'affaires de Georama : segments, produits, gammes, statuts, étapes, calculs.
import { aujourdhui, ajouterJours, joursEntre, versDate, isoJour, uid } from './ui.js';
import { cadreDe } from './encadrement.js';
import { estAccessoires, accessoiresDe, estAccessoireWix, articleDepuisWix, bilanAccessoires, resumeAccessoires } from './accessoires.js';

export const SEGMENTS = [
  { id: 'terre', nom: 'Terre à bois' },
  { id: 'chasse', nom: 'Chasse' },
  { id: 'peche', nom: 'Pêche' },
  { id: 'sommet', nom: 'Sommet' },
  { id: 'ville', nom: 'Ville' },
  { id: 'entreprise', nom: 'Entreprise' },
  { id: 'agricole', nom: 'Agricole' },
  { id: 'boutique', nom: 'Boutique' },
];
export const nomSegment = id => (SEGMENTS.find(s => s.id === id) || { nom: id || '—' }).nom;

export const PRODUITS = [
  { id: 'essentiel', nom: 'Essentiel · 10 × 12 po', prix: 175, plaques: 1 },
  { id: 'signature', nom: 'Signature · 10 × 12 po', prix: 250, plaques: 1 },
  { id: 'gf4', nom: 'Grand format · 20 × 24 po', prix: 995, plaques: 4 },
  { id: 'gf6', nom: 'Grand format · 24 × 30 po', prix: 1450, plaques: 6 },
  { id: 'mesure', nom: 'Sur mesure (soumission)', prix: 0, plaques: 1 },
  { id: 'accessoires', nom: 'Boutique · Accessoires', prix: 0, plaques: 1 },   // v1.34.0
];
export const produit = id => PRODUITS.find(p => p.id === id) || PRODUITS[0];

// 1.13 : PETG Basic de Bambu Lab seulement (décision d'Anne-Marie, 10 nov. 2026). Les anciennes couleurs
// (noir doux, crème, bleu pâle) restent connues pour les fiches déjà enregistrées, mais ne sont plus proposées.
export const COULEURS = {
  noir: { nom: 'Noir', hex: '#000000' },
  blanc: { nom: 'Blanc', hex: '#FFFFFF' },
  gris: { nom: 'Gris', hex: '#7F7E83' },
  beige: { nom: 'Beige foncé', hex: '#DBC8B6' },
  brun: { nom: 'Brun foncé', hex: '#4F2C1D' },
  vert: { nom: 'Vert', hex: '#009639' },
  vertpin: { nom: 'Vert pin', hex: '#034638' },
  bleugris: { nom: 'Bleu brumeux', hex: '#688197' },
  bleu: { nom: 'Bleu (Navy Blue)', hex: '#0086D6' },
  bleufonce: { nom: 'Bleu foncé (Reflex Blue)', hex: '#001489' },
  orange: { nom: 'Orange', hex: '#FF671F' },
  rouge: { nom: 'Rouge', hex: '#D6001C' },
  jaune: { nom: 'Jaune', hex: '#FCE300' },
  noirdoux: { nom: 'Noir doux (ancien)', hex: '#2B2B2B', ancien: true },
  creme: { nom: 'Crème (ancien)', hex: '#F1DFCF', ancien: true },
  bleupale: { nom: 'Navy Blue (ancien bleu pâle)', hex: '#0086D6', ancien: true },
};
export const COULEURS_BASIC = Object.keys(COULEURS).filter(k => !COULEURS[k].ancien);
// Gammes : socle, terrain, forêt, eau, lot et tracés
export const GAMMES = {
  'Boréal': ['noir', 'beige', 'vert', 'bleu', 'orange'],
  'Sapinière': ['brun', 'beige', 'vertpin', 'bleu', 'orange'],
  'Arctique': ['gris', 'blanc', 'bleu', 'bleufonce'],
  'Terre': ['brun', 'beige', 'bleugris', 'orange'],
  'Monochrome': ['blanc'],
};
/* 1.13 : AMS lu en direct par l'agent (1.7). Une couleur de bobine -> clé PETG Basic la plus proche. */
function rgb(h) { const x = String(h || '').replace('#', ''); return [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16) || 0); }
function lab(h) {   // CIE Lab : distance proche de ce que voit l'œil
  const c = rgb(h).map(v => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; });
  const x = (0.4124 * c[0] + 0.3576 * c[1] + 0.1805 * c[2]) / 0.9505, y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2],
    z = (0.0193 * c[0] + 0.1192 * c[1] + 0.9505 * c[2]) / 1.089;
  const f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}
export function couleurProche(hex, max = 30) {
  if (!hex) return null;
  const a = lab(hex);
  let best = null, d = 1e9;
  COULEURS_BASIC.forEach(k => {
    const b = lab(COULEURS[k].hex);
    const e = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    if (e < d) { d = e; best = k; }
  });
  return d <= max ? best : null;
}
export const NOMS_GAMMES = Object.keys(GAMMES);

export const STATUTS = [
  { id: 'nouvelle', nom: 'Nouvelle', classe: 'bleu' },
  { id: 'approbation', nom: 'À approuver', classe: 'vert' },
  { id: 'production', nom: 'En production', classe: '' },
  { id: 'finition', nom: 'Finition', classe: '' },
  { id: 'expediee', nom: 'Expédiée', classe: 'gris' },
  { id: 'livree', nom: 'Livrée', classe: 'gris' },
  { id: 'annulee', nom: 'Annulée', classe: 'gris' },
];
export const statut = id => STATUTS.find(s => s.id === id) || STATUTS[0];
export const ACTIVES = ['nouvelle', 'approbation', 'production', 'finition'];
export const estActive = c => ACTIVES.includes(c.statut);
// v1.18.0 : une soumission pas encore approuvée (statut « À approuver ») n'est pas une vente : elle est montrée à part.
export const estVendue = c => c.statut !== 'annulee' && c.statut !== 'approbation';
export const estSoumissionEnAttente = c => !!c && c.statut === 'approbation';
export function soumissionsEnAttente(m) {
  const l = m.liste('commandes').filter(estSoumissionEnAttente);
  return { liste: l, n: l.length, total: l.reduce((t, c) => t + totalHT(c), 0) };
}
export const demandeApprobation = c => c.segment === 'entreprise' || c.produit === 'mesure';

export const STATUTS_PLAQUE = {
  a3mf: { nom: '.3mf à produire', classe: 'orange' },
  prete: { nom: 'Prête', classe: '' },
  imp: { nom: 'En impression', classe: 'vert' },
  fini: { nom: 'Imprimée', classe: 'gris' },
};

export const ETAPES = [
  { id: 'commande', titre: 'Vérifier la commande' },
  { id: '3mf', titre: 'Produire le .3mf' },
  { id: 'tranche', titre: 'Trancher dans Georama Production' },
  { id: 'filament', titre: 'Charger la gamme de couleurs' },
  { id: 'impression', titre: 'Imprimer les plaques' },
  { id: 'mentions', titre: 'Vérifier les mentions au dos' },
  { id: 'qualite', titre: 'Contrôle qualité' },
  { id: 'photo', titre: 'Photographier' },
  { id: 'envoi', titre: 'Emballer et expédier' },
];
// v1.34.0 : une commande d'accessoires seulement a 4 étapes (pas de .3mf à produire, ni de mentions, ni de photo)
export function etapesDe(c) { return estAccessoires(c) ? ETAPES.filter(s => ['commande', 'impression', 'qualite', 'envoi'].includes(s.id)).map(s => s.id === 'impression' ? { id: s.id, titre: 'Imprimer les pièces' } : s) : ETAPES; }
export const nomPlaque = p => (p.accessoires ? 'accessoires' : 'plaque ' + p.n + '/' + p.total);
export function noteEtape(id, c) {
  if (estAccessoires(c)) {
    if (id === 'commande') return 'Articles, options et quantités.';
    if (id === 'impression') return 'Coche chaque pièce dans la liste des accessoires, en haut. L’étape se coche toute seule à la dernière.';
    if (id === 'qualite') return 'Compte des pièces, propreté, aucune pièce fendue.';
  }
  switch (id) {
    case 'commande': return demandeApprobation(c)
      ? 'Approbation écrite du client reçue à info@georama.ca. Segment, format, couches et repères.'
      : 'Segment, format, couches et repères. Pas d’approbation à attendre.';
    case '3mf': return 'Dans Georama Production, à partir du lien de la commande.';
    case 'tranche': return 'Se fait tout seul après le .3mf (environ 15 min par plaque). Ensuite : vérifier avant d’imprimer, copier sur la clé USB, imprimer à l’écran de l’imprimante (H2C ou H3C, celle choisie dans la fiche).';
    case 'filament': return 'Gamme ' + (c.gamme || '—') + ' : vérifier les bobines dans les AMS.';
    case 'impression': return 'Se coche toute seule quand toutes les plaques sont imprimées, ou à la main (les plaques passent alors à « Imprimée »).';
    case 'mentions': return 'Filigrane, sources des données, « représentation artistique ».';
    case 'qualite': return (c.segment === 'peche' ? 'Lac creusé d’au moins 25 mm. ' : '') + 'Couleurs, relief et surface sans défaut.' + (nbPlaques(c) > 1 ? ' Jonctions des plaques alignées.' : '');
    case 'photo': return 'Lumière naturelle, sur bois pâle, légère plongée.';
    case 'envoi': return 'Glisser la fiche de réception dans la boîte. ' + (c.livraison === 'recuperation' ? 'Récupération gratuite à Saint-Félicien : aviser le client.'
      : adresseRemplie(c.adresse) ? 'Gabarit d’expédition : section Georama Production. Postes Canada : copier l’adresse ci-dessous pour l’étiquette, puis ajouter le numéro de suivi.'
        : 'Postes Canada : l’adresse d’expédition manque (à entrer dans la commande), puis ajouter le numéro de suivi.');
    default: return '';
  }
}

export const STATUTS_PROSPECT = [
  { id: 'a_contacter', nom: 'À contacter', classe: 'bleu' },
  { id: 'contacte', nom: 'Contacté', classe: '' },
  { id: 'rencontre', nom: 'Rencontre', classe: '' },
  { id: 'soumission', nom: 'Soumission', classe: 'vert' },
  { id: 'gagne', nom: 'Gagné', classe: 'plein' },
  { id: 'perdu', nom: 'Perdu', classe: 'gris' },
];
export const statutProspect = id => STATUTS_PROSPECT.find(s => s.id === id) || STATUTS_PROSPECT[0];
export const TYPES_PROSPECT = ['Municipalité / MRC', 'Parc / plein air', 'Station de ski', 'Golf', 'Tourisme', 'Éducation', 'Industrie', 'Foresterie', 'Agricole', 'Immobilier', 'Autre'];
export const CANAUX = ['Meta (Facebook, Instagram)', 'Google', 'Salon / événement', 'Courriel', 'Bouche-à-oreille', 'Autre'];
export const CATEGORIES_DEPENSE = ['Filament', 'Publicité', 'Expédition', 'Cadres et emballage', 'Équipement', 'Logiciels et abonnements', 'Salons', 'Autre'];

export const TPS = 0.05;
export const TVQ = 0.09975;

export const REGLAGES_DEFAUT = {
  id: 'general',
  // v1.19.1 : fiche Google de Georama (avis demandés dans « Merci et avis »)
  lienAvis: 'https://g.page/r/CecIJPL2lHnrECE/review',
  objectif: 90000,
  heuresParPlaque: 55,   // v1.27.2 : 50 à 60 h par plaque 10 × 12 sur la H2C (mesuré, déc. 2026)
  heuresParJour: 20,
  heuresSemaine: 10,
  delaiJours: 21,
  livraison: 25,
  // taxes = Georama est inscrite à la TPS et à la TVQ. Décision du 13 nov. 2026 : pas d'inscription avant 30 000 $ de ventes taxables.
  taxes: false,
  dateLimiteNoel: '2026-12-01',
  dernierEnvoi: '2026-12-18',
  membres: ['Charles Desbiens', 'Maryse Perron Chartier'],
  comptes: {},   // courriel Microsoft -> personne (rempli dans Paramètres, gardé dans OneDrive)
  imprimantes: [
    { id: 'h2c', nom: 'Bambu Lab H2C', active: true },
    { id: 'h3c', nom: 'Bambu Lab H3C', active: false },
  ],
};
// Personne associée à un compte Microsoft (Paramètres > Équipe), sinon le nom du compte.
export function nomDuCompte(R, courriel, nomCompte) {
  const c = String(courriel || '').trim().toLowerCase();
  const table = (R && R.comptes) || {};
  const k = Object.keys(table).find(x => x.trim().toLowerCase() === c);
  return (k && table[k]) || nomCompte;
}

export function reglages(m) {
  const r = m.get('reglages', 'general');
  const R = Object.assign({}, REGLAGES_DEFAUT, r || {});
  // v1.27.2 : l'ancienne estimation de 37 h (jamais mesurée) est remplacée par la durée réelle sur la H2C
  if (Number(R.heuresParPlaque) === 37) R.heuresParPlaque = REGLAGES_DEFAUT.heuresParPlaque;
  return R;
}
// Durée d'impression d'une plaque : la sienne, sauf l'ancienne estimation de 37 h, remplacée par le réglage actuel.
export function heuresPlaque(p, R) {
  const h = Number(p && p.heures);
  return h && h !== 37 ? h : (Number(R && R.heuresParPlaque) || REGLAGES_DEFAUT.heuresParPlaque);
}

export function nbPlaques(c) {
  if (c.produit === 'mesure') return Math.max(1, Number(c.plaques) || 1);
  return produit(c.produit).plaques;
}
export function formatTexte(c) {
  const p = produit(c.produit);
  if (estAccessoires(c)) { const b = bilanAccessoires(c); return b.total + ' pièce' + (b.total > 1 ? 's' : ''); }
  const plus = accessoiresDe(c).length ? ' + accessoires' : '';
  if (c.produit === 'mesure') return 'Sur mesure · ' + nbPlaques(c) + ' plaque' + (nbPlaques(c) > 1 ? 's' : '') + plus;
  return p.nom.split(' · ')[1] + (p.plaques > 1 ? ' · ' + p.plaques + ' plaques' : '') + plus;
}
export function totalHT(c) { return (Number(c.prix) || 0) + (c.livraison === 'postes' ? Number(c.fraisLivraison ?? 25) : 0); }
// v1.32.0 : reste à payer d'une commande, taxes incluses (l'acompte reçu est taxes incluses lui aussi)
export function soldeDe(c, totalTTC) { return c.payee ? 0 : Math.max(0, Math.round((totalTTC - (Number(c.acompteRecu) || 0)) * 100) / 100); }
export function taxesDe(montant, actif = true) {
  if (!actif) return { tps: 0, tvq: 0 };
  return { tps: Math.round(montant * TPS * 100) / 100, tvq: Math.round(montant * TVQ * 100) / 100 };
}

export function prochainNumero(m, c) {
  const annee = (c.recue || aujourdhui()).slice(0, 4);
  const pref = demandeApprobation(c) ? 'S' : 'G';
  let max = 0;
  m.liste('commandes').forEach(x => {
    const r = new RegExp('^' + pref + '-' + annee + '-(\\d+)$').exec(x.numero || '');
    if (r) max = Math.max(max, Number(r[1]));
  });
  return pref + '-' + annee + '-' + String(max + 1).padStart(3, '0');
}

// v1.17.4 : deux sessions peuvent prendre le même numéro (calculé dans chaque navigateur). Appelé après chaque
// fusion avec OneDrive (juste avant d'écrire une nouvelle commande, et à chaque relecture) : la commande la plus
// récente d'un doublon reçoit le prochain numéro libre, et c'est noté dans le fil d'activité.
export function dedoublonnerNumeros(m) {
  const cmds = m.liste('commandes').filter(x => x.numero);
  const groupes = new Map();
  cmds.forEach(x => { if (!groupes.has(x.numero)) groupes.set(x.numero, []); groupes.get(x.numero).push(x); });
  const surOneDrive = id => m.base && m.base.commandes && m.base.commandes.has(id) && m.base.commandes.get(id).numero;
  let n = 0;
  groupes.forEach((l, numero) => {
    if (l.length < 2) return;
    const forme = /^([A-Z])-(\d{4})-(\d+)$/.exec(numero);
    if (!forme) return;
    // On garde la première : déjà dans OneDrive avec ce numéro, puis la plus ancienne.
    l.sort((a, b) => (surOneDrive(b.id) === numero) - (surOneDrive(a.id) === numero)
      || String(a.creeLe || a.importeeLe || a.maj || '').localeCompare(String(b.creeLe || b.importeeLe || b.maj || '')) || String(a.id).localeCompare(String(b.id)));
    // Seulement les commandes créées depuis la v1.17.4 (creeLe) : un vieux doublon déjà classé n'est pas touché.
    l.slice(1).filter(x => x.creeLe).forEach(x => {
      const r = new RegExp('^' + forme[1] + '-' + forme[2] + '-(\\d+)$');
      const max = m.liste('commandes').reduce((s, y) => { const k = r.exec(y.numero || ''); return k ? Math.max(s, Number(k[1])) : s; }, 0);
      const nouveau = forme[1] + '-' + forme[2] + '-' + String(max + 1).padStart(3, '0');
      m.modifier('commandes', x.id, { numero: nouveau, numeroAvant: numero }, true);
      m.liste('travaux').filter(t => t.commande === x.id && t.numero === numero).forEach(t => m.modifier('travaux', t.id, { numero: nouveau }, true));
      journaliser(m, 'Numéro en double : la commande ' + numero + ' de ' + (x.client || '?') + ' devient ' + nouveau + ' (' + numero + ' était déjà pris par ' + (l[0].client || 'une autre commande') + ')', '#/production/fiche/' + x.id, 'commande');
      n++;
    });
  });
  return n;
}

// Crée ou ajuste les plaques d'une commande dans la file d'impression.
export function synchroniserPlaques(m, c) {
  const R = reglages(m);
  const toutes = m.liste('plaques').filter(p => p.commande === c.id);
  if (!estActive(c)) {
    toutes.filter(p => p.statut === 'a3mf' || p.statut === 'prete').forEach(p => m.supprimer('plaques', p.id));
    return;
  }
  const n = estAccessoires(c) ? 0 : nbPlaques(c);
  let rangMax = m.liste('plaques').reduce((s, p) => Math.max(s, Number(p.rang) || 0), 0);
  for (let i = 1; i <= n; i++) {
    if (!toutes.find(p => p.n === i && !p.accessoires)) {
      rangMax += 1;
      m.mettre('plaques', { id: uid('p'), commande: c.id, n: i, total: n, statut: 'a3mf', rang: rangMax, heures: R.heuresParPlaque }, true);
    }
  }
  // v1.34.0 : une seule ligne « accessoires » dans la file, prête tout de suite (les fichiers existent déjà)
  const acc = toutes.find(p => p.accessoires), b = bilanAccessoires(c);
  if (estAccessoires(c) || accessoiresDe(c).length) {
    const h = Math.max(0.5, b.heures);
    if (!acc) m.mettre('plaques', { id: uid('p'), commande: c.id, n: n + 1, total: n + 1, accessoires: true, statut: 'prete', rang: rangMax + 1, heures: h }, true);
    else if (acc.statut !== 'fini' && acc.heures !== h) m.modifier('plaques', acc.id, { heures: h }, true);
  } else if (acc && acc.statut !== 'fini') m.supprimer('plaques', acc.id);
  toutes.filter(p => !p.accessoires).forEach(p => {
    if (p.n > n && (p.statut === 'a3mf' || p.statut === 'prete')) m.supprimer('plaques', p.id);
    else if (p.total !== n) m.modifier('plaques', p.id, { total: n }, true);
  });
}

export function plaquesDe(m, idCommande) {
  return m.liste('plaques').filter(p => p.commande === idCommande).sort((a, b) => a.n - b.n);
}
export function fileImpression(m) {
  const cmds = new Map(m.liste('commandes').map(c => [c.id, c]));
  return m.liste('plaques')
    .filter(p => { const c = cmds.get(p.commande); return c && estActive(c); })
    .sort((a, b) => (a.rang || 0) - (b.rang || 0));
}

// Avancement d'une plaque en impression (estimé à partir de l'heure de départ)
export function avancement(p, maintenant = Date.now()) {
  if (p.statut === 'fini') return 1;
  if (p.statut !== 'imp' || !p.debut) return 0;
  const ecoule = (maintenant - new Date(p.debut).getTime()) / 3600000;
  return Math.max(0, Math.min(0.99, ecoule / heuresPlaque(p, REGLAGES_DEFAUT)));
}
export function heuresRestantes(p, maintenant = Date.now()) {
  if (p.statut === 'fini') return 0;
  const h = heuresPlaque(p, REGLAGES_DEFAUT);
  return h * (1 - avancement(p, maintenant));
}

// Planification : répartit les plaques non imprimées sur les imprimantes actives.
export function planifier(m, opts = {}) {
  const R = reglages(m);
  const imprimantes = (opts.imprimantes || R.imprimantes.filter(i => i.active)).map(i => i.id);
  if (!imprimantes.length) imprimantes.push('h2c');
  const hpj = Number(opts.heuresParJour || R.heuresParJour) || 20;
  const debut = Date.now();
  const libre = {};
  imprimantes.forEach(i => { libre[i] = 0; });
  const cmds = new Map(m.liste('commandes').map(c => [c.id, c]));
  const file = fileImpression(m).filter(p => p.statut !== 'fini');
  const blocs = [];
  // Les plaques déjà en impression restent sur leur imprimante.
  file.filter(p => p.statut === 'imp').forEach(p => {
    const imp = imprimantes.includes(p.imprimante) ? p.imprimante : imprimantes[0];
    const dur = heuresRestantes(p) / hpj * 24;
    blocs.push({ p, imp, debut: libre[imp], fin: libre[imp] + dur, c: cmds.get(p.commande) });
    libre[imp] += dur;
  });
  const restantes = file.filter(p => p.statut !== 'imp');
  const extra = Number(opts.extra) || 0;
  for (let k = 0; k < extra; k++) restantes.push({ id: 'x' + k, n: 1, total: 1, statut: 'prevue', heures: R.heuresParPlaque, simule: true });
  restantes.forEach(p => {
    let imp = imprimantes[0];
    imprimantes.forEach(i => { if (libre[i] < libre[imp]) imp = i; });
    const dur = heuresPlaque(p, R) / hpj * 24;
    blocs.push({ p, imp, debut: libre[imp], fin: libre[imp] + dur, c: cmds.get(p.commande) });
    libre[imp] += dur;
  });
  const finH = Math.max(0, ...Object.values(libre));
  const fin = new Date(debut + finH * 3600000);
  const limite = versDate(R.dernierEnvoi);
  limite.setHours(23, 59);
  const limiteH = (limite.getTime() - debut) / 3600000;
  blocs.forEach(b => {
    b.finDate = new Date(debut + b.fin * 3600000);
    b.tard = b.fin > limiteH;
    if (b.c && b.c.promise) { const pr = versDate(b.c.promise); pr.setHours(23, 59); b.enRetard = b.finDate > pr; }
  });
  const heuresTotal = file.reduce((s, p) => s + heuresRestantes(p), 0) + extra * R.heuresParPlaque;
  return {
    blocs, imprimantes, fin, finH, limiteH, heuresTotal,
    nbPlaques: file.length + extra,
    tard: blocs.filter(b => b.tard).length,
    margeJours: Math.floor((limiteH - finH) / 24),
    capaciteSemaine: Math.floor(imprimantes.length * hpj * 7 / (R.heuresParPlaque || REGLAGES_DEFAUT.heuresParPlaque)),
  };
}

export function joursAvantNoel(m) { return joursEntre(aujourdhui(), reglages(m).dateLimiteNoel); }
export function joursAvantDernierEnvoi(m) { return joursEntre(aujourdhui(), reglages(m).dernierEnvoi); }
// v1.18.0 : commande de Noël = reçue au plus tard à la date limite (1er déc., incluse), la même saison.
export function estCommandeNoel(m, c) {
  const R = reglages(m);
  const recue = String((c && c.recue) || aujourdhui());
  const lim = String(R.dateLimiteNoel || '');
  return !!lim && recue <= lim && recue.slice(0, 4) === lim.slice(0, 4);
}
// Date promise par défaut (expédition) : délai de production réglé (21 j), mais jamais après le dernier envoi pour une commande de Noël.
export function datePromise(m, recue) {
  const R = reglages(m);
  const d = ajouterJours(recue || aujourdhui(), R.delaiJours);
  return estCommandeNoel(m, { recue: recue || aujourdhui() }) && R.dernierEnvoi && d > R.dernierEnvoi ? R.dernierEnvoi : d;
}
export const NOEL_JOUR = d => String(d || '').slice(0, 4) + '-12-24';
// v1.32.2 (27 déc. 2026, Anne-Marie) : délais annoncés comme sur le site : 3 semaines de production (delaiJours) avant
// l'expédition, 1 mois après la commande avant la livraison. Un mois de calendrier (31 janv. -> 28 févr.).
export function unMoisApres(iso) {
  const d = versDate(iso), f = new Date(d.getFullYear(), d.getMonth() + 2, 0);
  return isoJour(new Date(d.getFullYear(), d.getMonth() + 1, Math.min(d.getDate(), f.getDate())));
}
export const JOURS_FINITION = 2;   // contrôle, photo, emballage après la dernière plaque

/* v1.18.0 : date annoncée au client, calculée à partir de la file (fin planifiée des plaques de la commande).
   - commande de Noël (reçue au plus tard le 1er déc.) : envoi (ou récupération) au plus tard le dernier envoi (18 déc.) ;
   - après : expédition 3 semaines après la commande et livraison 1 mois après (v1.32.2) ; plus tard si la file est plus longue
     (fin planifiée + finition, puis transit).
   Garde-fou : bloque l'envoi automatique de la confirmation et crée une carte « à décider ». */
export function promesseClient(m, c, plan) {
  const R = reglages(m);
  const auj = aujourdhui();
  let p = plan;
  if (!p) { try { p = planifier(m); } catch (e) { p = null; } }
  let finH = null, debutH = null;
  ((p && p.blocs) || []).forEach(b => { if (b.c && b.c.id === c.id) { finH = finH === null ? b.fin : Math.max(finH, b.fin); debutH = debutH === null ? b.debut : Math.min(debutH, b.debut); } });
  const pl = plaquesDe(m, c.id);
  const toutesFinies = pl.length > 0 && pl.every(x => x.statut === 'fini');
  const finPlanifiee = finH !== null ? isoJour(new Date(Date.now() + finH * 3600000)) : (toutesFinies ? auj : '');
  const sourceFile = finPlanifiee !== '';
  // Envoi (ou « prête ») : fin planifiée + finition ; sans plan : la date promise du hub.
  let envoi = sourceFile ? ajouterJours(finPlanifiee, JOURS_FINITION) : (c.promise || datePromise(m, c.recue));
  if (envoi < auj) envoi = auj;
  const marge = Number.isFinite(Number(R.margeLivraisonJours)) ? Number(R.margeLivraisonJours) : 7;
  const recup = c.livraison === 'recuperation';
  const noel = estCommandeNoel(m, c);
  const dernier = R.dernierEnvoi || '';
  const recue = String(c.recue || auj).slice(0, 10);
  if (!(noel && dernier)) {
    const auPlusTot = ajouterJours(recue, R.delaiJours);
    if (envoi < auPlusTot) envoi = auPlusTot;
  }
  let annonce, texte;
  if (noel && dernier) {
    // Promesse de Noël (décision de la propriétaire) : toujours au plus tard le dernier envoi. Si la file ne le permet
    // pas, le garde-fou retient la confirmation (carte « à décider ») : on change l'ordre de la file plutôt que la promesse.
    annonce = dernier;
    texte = recup ? 'prête à récupérer au plus tard le ' + jourMois(annonce) + ', à temps pour Noël'
      : 'expédiée au plus tard le ' + jourMois(annonce) + ', vous la recevrez pour Noël';
  } else {
    annonce = recup ? envoi : ajouterJours(envoi, marge);
    if (!recup && annonce < unMoisApres(recue)) annonce = unMoisApres(recue);
    texte = (recup ? 'prête à récupérer vers le ' : 'livraison prévue vers le ') + jourMois(annonce);
  }
  const noelJour = NOEL_JOUR(c.recue || auj);
  const apresNoel = (c.recue || auj) <= noelJour && annonce > noelJour;
  const raisons = [];
  if (noel && dernier && envoi > dernier) raisons.push('la fin planifiée (' + jourMois(finPlanifiee || envoi) + ', envoi vers le ' + jourMois(envoi) + ') dépasse le dernier envoi du ' + jourMois(dernier));
  // Commande hors Noël (après le 1er déc.) : le courriel annonce honnêtement « après Noël » et part tout seul.
  if (apresNoel && noel) raisons.push('la date annoncée (' + jourMois(annonce) + ') est après le 24 décembre');
  return {
    noel, recup, finPlanifiee, sourceFile, envoi, annonce, texte, apresNoel, dernierEnvoi: dernier,
    debutJours: debutH === null ? null : Math.ceil(debutH / 24),
    aDecider: raisons.length > 0, raisons,
  };
}
function jourMois(iso) {
  if (!iso) return '';
  const d = versDate(iso);
  return d.toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' }).replace(/^1 /, '1er ');
}
// Cartes « à décider » du garde-fou de Noël : commandes en cours dont la promesse ne tient pas.
// - commande de Noël dont la fin planifiée dépasse le dernier envoi (même si la confirmation est partie) ;
// - confirmation pas encore envoyée et date annoncée après le 24 déc.
export function aDeciderNoel(m) {
  let plan = null;
  try { plan = planifier(m); } catch (e) { plan = null; }
  return m.liste('commandes').filter(c => estActive(c) && c.carteCadeau !== true).map(c => {
    const pr = promesseClient(m, c, plan);
    const confirmee = (c.courriels || []).some(e => e.modele === 'confirmation' || e.modele === 'recue');
    const risqueNoel = pr.noel && pr.dernierEnvoi && pr.envoi > pr.dernierEnvoi;
    if (!risqueNoel && !(pr.apresNoel && !confirmee)) return null;
    return { c, pr, confirmee, risqueNoel };
  }).filter(Boolean).sort((a, b) => String(a.c.recue).localeCompare(String(b.c.recue)));
}

// Valeur d'une commande Wix (toutes ses fiches) : total réellement payé lu par l'agent 1.8 (priceSummary, taxes
// retirées), sinon prix des articles + une seule livraison.
export function valeurCommandeWix(liste, R) {
  const avecTotal = liste.find(c => Number.isFinite(Number(c.wixTotal)) && c.wixTotal !== null && c.wixTotal !== '');
  if (avecTotal) return Math.max(0, Number(avecTotal.wixTotal) - (Number(avecTotal.wixTaxes) || 0));
  const prix = liste.reduce((t, c) => t + (Number(c.prix) || 0), 0);
  const liv = liste.some(c => c.livraison === 'postes') ? Math.max(...liste.map(c => (c.livraison === 'postes' ? Number(c.fraisLivraison ?? (R && R.livraison) ?? 25) : 0))) : 0;
  return prix + liv;
}
export function moisDe(iso) { return (iso || '').slice(0, 7); }
export function dansPeriode(iso, periode) {
  if (!iso) return false;
  if (periode.length === 4) return iso.slice(0, 4) === periode;
  return iso.slice(0, 7) === periode;
}
/* ---------- Paiements reçus par Wix (lus par l'ordi de la maison, stats-wix.json) ---------- */
// Factures Wix, boutique, paiement en personne : c'est là que l'argent arrive.
export function paiementsWix(m) {
  const s = ((m.externes.statsWix || [])[0]) || null;
  return ((s && s.paiements) || []).filter(p => p.statut === 'APPROVED' && (p.type || 'SALE') === 'SALE' && Number(p.montant) > 0);
}
// v1.33.0 : le lien de paiement d'une facture du hub s'appelle « Facture F-2026-001 · Paiement complet »
const payeFacture = (p, c) => !!(c.facture && c.facture.numero) && String(p.libelle || '').startsWith('Facture ' + c.facture.numero + ' ');
export function factureWix(m, c) { return paiementsWix(m).filter(p => payeFacture(p, c)); }
export function jourPaiement(p) { const d = new Date(p.date); return isNaN(d) ? String(p.date || '').slice(0, 10) : isoJour(d); }
// Ventes = paiements reçus par Wix + commandes du hub qui n'ont pas été payées par Wix (ex. comptant).
export function ventes(m, periode) {
  const R = reglages(m);
  const wix = paiementsWix(m);
  // Une commande payée par Wix (boutique : wixId ; facture Wix : paiementsWix = ids des paiements) n'est comptée qu'une fois :
  // la partie payée par Wix vient des paiements, seul le reste (ex. virement Interac, comptant) vient de la commande.
  const recuWix = c => wix.filter(p => (c.wixId && p.commandeWix === c.wixId) || (Array.isArray(c.paiementsWix) && c.paiementsWix.includes(p.id)) || payeFacture(p, c))
    .reduce((t, p) => t + Math.max(0, Number(p.montant) - (Number(p.rembourse) || 0)), 0);
  // v1.18.0 : une commande Wix à plusieurs articles = plusieurs fiches du hub (une par article). Le paiement Wix
  // couvre toute la commande : il est comparé au total de la commande Wix (livraison comptée une seule fois),
  // puis le reste éventuel (ex. virement Interac) est réparti entre les articles au prorata.
  const toutes = m.liste('commandes').filter(estVendue);
  const groupes = new Map();
  toutes.filter(c => c.wixId).forEach(c => { if (!groupes.has(c.wixId)) groupes.set(c.wixId, []); groupes.get(c.wixId).push(c); });
  const resteWix = new Map();   // id de fiche -> montant hors Wix (avant taxes)
  groupes.forEach((liste, wixId) => {
    const recu = wix.filter(p => p.commandeWix === wixId).reduce((t, p) => t + Math.max(0, Number(p.montant) - (Number(p.rembourse) || 0)), 0);
    const parts = liste.map(c => Number(c.prix) || 0);
    const somme = parts.reduce((a, b) => a + b, 0);
    const attendu = valeurCommandeWix(liste, R);
    let reste;
    if (!recu) reste = attendu;                        // paiements pas encore lus : la commande fait foi
    else if (liste.every(c => c.payee)) reste = 0;     // payée dans Wix : un écart (promo, rabais) n'est pas une vente hors Wix
    else reste = Math.max(0, attendu - recu);
    liste.forEach((c, i) => resteWix.set(c.id, { reste: somme ? reste * parts[i] / somme : reste / liste.length, recu }));
  });
  const cmds = toutes.filter(c => dansPeriode(c.recue, periode)).map(c => {
    const g = resteWix.get(c.id);
    const dejaWix = g ? g.recu : recuWix(c);
    const ht = Math.round((g ? g.reste : totalHT(c) - dejaWix) * 100) / 100;
    return ht > 0.5 ? Object.assign({ ht }, taxesDe(ht, R.taxes), { c: dejaWix ? Object.assign({}, c, { horsWix: true, acompteRecu: Math.max(0, (Number(c.acompteRecu) || 0) - dejaWix) }) : c }) : null;
  }).filter(Boolean);
  const recus = wix.filter(p => dansPeriode(jourPaiement(p), periode)).map(p => {
    const net = Math.max(0, Number(p.montant) - (Number(p.rembourse) || 0));
    const taxe = Math.min(Number(p.taxes) || 0, net);
    const tps = Math.round(taxe * TPS / (TPS + TVQ) * 100) / 100;
    return {
      ht: Math.round((net - taxe) * 100) / 100, tps, tvq: Math.round((taxe - tps) * 100) / 100,
      c: { id: 'wixpay-' + p.id, wixPaiement: p, recue: jourPaiement(p), numero: p.libelle || 'Paiement Wix', client: p.client || p.courriel || '—',
           courriel: p.courriel || '', segment: '', produit: p.source === 'facture' ? 'Facture Wix' : p.source === 'boutique' ? 'Boutique Wix' : 'Wix', payee: true },
    };
  });
  return recus.concat(cmds);
}
// Dépenses = celles entrées à la main + les automatiques (pubs Meta par mois, abonnements).
// Une dépense automatique disparaît dès qu'une vraie dépense du même fournisseur existe ce mois-là.
export function depenses(m, periode) {
  const manuelles = m.liste('depenses').filter(d => dansPeriode(d.date, periode)).map(d => ({
    ht: Number(d.montant) || 0, tps: Number(d.tps) || 0, tvq: Number(d.tvq) || 0, d,
  }));
  return manuelles.concat(depensesAuto(m, periode));
}
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function dejaEntree(m, fournisseur, mois) {
  const f = norm(fournisseur).split(/[\s(]/)[0];
  return m.liste('depenses').some(d => (d.date || '').slice(0, 7) === mois && f && norm(d.fournisseur).includes(f));
}
export const estPerso = nom => /^\s*\[.*\].*(marketplace listing boosted|annonce marketplace boost)/i.test(String(nom || ''));
export function abonnements(m) { return (reglages(m).abonnements || []).filter(a => a && a.fournisseur && Number(a.montant) > 0); }
// Dates des paiements d'un abonnement (mensuel ou annuel) depuis sa date de début, jusqu'à aujourd'hui.
function occurrences(a, jusqua) {
  const l = [];
  if (!a.depuis) return l;
  let [y, mo, j] = a.depuis.split('-').map(Number);
  for (let i = 0; i < 400; i++) {
    const dernier = new Date(y, mo, 0).getDate();
    const d = y + '-' + String(mo).padStart(2, '0') + '-' + String(Math.min(j, dernier)).padStart(2, '0');
    if (d > jusqua || (a.jusqua && d > a.jusqua)) break;
    l.push(d);
    if (a.frequence === 'annuel') y += 1; else { mo += 1; if (mo > 12) { mo = 1; y += 1; } }
  }
  return l;
}
export function depensesAuto(m, periode) {
  const R = reglages(m);
  const l = [];
  const meta = ((m.externes.statsMeta || [])[0]) || null;
  // Total par mois des campagnes de Georama (les annonces Marketplace personnelles « [Objet] Marketplace listing boosted » sont exclues).
  const parMois = {};
  ((meta && meta.mois) || []).filter(x => !estPerso(x.nom)).forEach(x => { parMois[x.mois] = (parMois[x.mois] || 0) + (x.depense || 0); });
  // v1.16.0 : les reçus Meta (dossier des reçus ou dépense entrée à la main) font foi jusqu'à la fin de la période
  // qu'ils couvrent ; seules les pubs dépensées après sont estimées ici (« pas encore facturées »).
  const recusMeta = m.liste('depenses').filter(d => !d.auto && /\bmeta\b|facebook/.test(norm(d.fournisseur)));
  const finMeta = recusMeta.reduce((f, d) => { const x = d.periodeFin || d.date || ''; return x > f ? x : f; }, '');
  const jours = ((meta && meta.jours) || []).filter(j => !estPerso(j.nom));
  const premierJour = jours.reduce((p, j) => (!p || j.date < p) ? j.date : p, '');
  Object.entries(parMois).forEach(([mois, depense]) => {
    let montant = depense;
    let note = 'Dépensé en pubs ce mois-là (lu dans Meta). Taxes estimées : à confirmer avec le reçu Meta.';
    if (finMeta) {
      const finMois = finMeta.slice(0, 7);
      if (mois < finMois) return;
      if (mois === finMois) {
        if (premierJour && premierJour <= finMeta) montant = jours.filter(j => j.date.slice(0, 7) === mois && j.date > finMeta).reduce((t, j) => t + (j.depense || 0), 0);
        else montant = depense - recusMeta.filter(d => (d.date || '').slice(0, 7) === mois).reduce((t, d) => t + (Number(d.montant) || 0), 0);
      }
      note = 'Pubs Meta après le dernier reçu (couvert jusqu’au ' + finMeta + ') : lu dans Meta, pas encore facturé. Taxes estimées.';
    }
    const date = mois + '-01';
    if (!(montant > 0.009) || !dansPeriode(date, periode)) return;
    const ht = Math.round(montant * 100) / 100;
    // v1.14.4 : taxes des dépenses toujours estimées (elles sont payées, inscrite ou non).
    l.push(Object.assign({ ht }, taxesDe(ht, true), { d: { id: 'auto-meta-' + mois, date, fournisseur: 'Meta (pubs Facebook et Instagram)', categorie: 'Publicité', montant: ht,
      note, auto: 'meta' } }));
  });
  abonnements(m).forEach(a => occurrences(a, aujourdhui()).forEach(date => {
    if (!dansPeriode(date, periode) || dejaEntree(m, a.fournisseur, date.slice(0, 7))) return;
    const ht = Number(a.montant) || 0;
    l.push(Object.assign({ ht }, taxesDe(ht, a.taxes !== false), { d: { id: 'auto-ab-' + a.id + '-' + date, date, fournisseur: a.fournisseur,
      categorie: a.categorie || 'Logiciels et abonnements', montant: ht, note: 'Abonnement ' + (a.frequence === 'annuel' ? 'annuel' : 'mensuel') + ' (automatique)', auto: 'abonnement', abonnement: a.id } }));
  }));
  return l;
}
export function resume(m, periode) {
  const inscrite = !!reglages(m).taxes;
  const v = ventes(m, periode), d = depenses(m, periode);
  const s = (l, k) => l.reduce((t, x) => t + x[k], 0);
  // v1.14.4 : pas inscrite = les taxes payées sur les dépenses ne se récupèrent pas (pas de CTI/RTI) : elles font partie du coût.
  const depensesCout = s(d, 'ht') + (inscrite ? 0 : s(d, 'tps') + s(d, 'tvq'));
  return {
    inscrite,
    ventesHT: s(v, 'ht'), tpsPercue: s(v, 'tps'), tvqPercue: s(v, 'tvq'),
    depensesHT: s(d, 'ht'), tpsPayee: s(d, 'tps'), tvqPayee: s(d, 'tvq'), depensesCout,
    nbVentes: v.length, nbDepenses: d.length,
    benefice: s(v, 'ht') - depensesCout,
    aEncaisser: v.reduce((t, x) => t + soldeDe(x.c, x.ht + x.tps + x.tvq), 0),
  };
}

// Seuil du petit fournisseur (30 000 $) : ventes du trimestre civil en cours et des 4 derniers trimestres civils
// (le trimestre en cours et les 3 précédents). Avertissement à 25 000 $. Estimation : ventes du hub avant taxes.
export const SEUIL_TAXES = 30000, AVERTIR_TAXES = 25000;
export function ventesTaxables(m, jour) {
  const d = versDate(jour || aujourdhui());
  const y = d.getFullYear(), q = Math.floor(d.getMonth() / 3);
  const mois = [];
  for (let k = 11; k >= 0; k--) { const t = new Date(y, q * 3 + 2 - k, 1); mois.push(t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0')); }
  const parMois = mois.map(id => ventes(m, id).reduce((t, x) => t + x.ht, 0));
  // v1.18.0 : aussi chaque trimestre seul. Plus de 30 000 $ en UN trimestre : on cesse d'être petit fournisseur tout de suite
  // (la vente qui fait dépasser est déjà taxable) ; sur 4 trimestres : inscription à la fin du mois qui suit.
  const trimestres = [0, 1, 2, 3].map(k => ({ debut: mois[k * 3], total: parMois.slice(k * 3, k * 3 + 3).reduce((a, b) => a + b, 0) }));
  const quatre = parMois.reduce((a, b) => a + b, 0);
  const unSeul = trimestres.find(t => t.total > SEUIL_TAXES) || null;
  return {
    quatreTrimestres: quatre, trimestre: trimestres[3].total, trimestres, depuis: mois[0], seuil: SEUIL_TAXES, avertir: AVERTIR_TAXES,
    depasseTrimestre: unSeul, depasseQuatre: quatre > SEUIL_TAXES,
    alerte: quatre >= AVERTIR_TAXES || trimestres.some(t => t.total >= AVERTIR_TAXES),
  };
}

export function commandeTexte(c) { return (c.numero || '') + ' · ' + (c.lieu || c.client || ''); }

export function moisCourant() { return isoJour(new Date()).slice(0, 7); }

/* ---------- Fil d'activité ---------- */
export function journaliser(m, texte, lien = '', type = '') {
  m.mettre('activite', { id: uid('a'), quand: new Date().toISOString(), qui: m.qui, texte, lien, type }, true);
}
export function activiteRecente(m, n = 12) {
  return m.liste('activite').slice().sort((a, b) => String(b.quand).localeCompare(String(a.quand))).slice(0, n);
}

/* ---------- Soumissions de Georama Production (v1.32.0, agent 1.19) ---------- */
export const cleSoumission = s => s.dossier + '|' + (s.numero || '');
// Une soumission est « acceptée » quand une commande la nomme (ou quand son projet porte déjà un numéro du hub),
// « classée » si quelqu'un l'a mise de côté, sinon « en attente » (expirée après sa date limite : elle reste acceptable).
export function soumissionsProduction(m) {
  const cmds = m.liste('commandes'), classees = reglages(m).soumissionsClassees || [];
  return (agent(m).soumissions || []).map(s => {
    const commande = cmds.find(c => (c.soumission && c.soumission.dossier === s.dossier && c.statut !== 'annulee')
      || (c.numero && 'georama_' + c.numero.replace(/[^A-Za-z0-9_-]/g, '_') === s.dossier)) || null;
    const etat = commande ? 'acceptee' : classees.includes(cleSoumission(s)) ? 'classee' : 'attente';
    return Object.assign({}, s, { commande, etat, expiree: etat === 'attente' && !!s.valide && s.valide < aujourdhui() });
  });
}

/* ---------- Temps de travail ---------- */
export const CATEGORIES_TEMPS = ['Production', 'Commandes et clients', 'Marketing', 'Prospection', 'Finances', 'Développement (outils)', 'Autre'];
export function debutSemaine(d = new Date()) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const j = (x.getDay() + 6) % 7; // lundi = 0
  x.setDate(x.getDate() - j);
  return isoJour(x);
}
export function minutesSemaine(m, qui) {
  const deb = debutSemaine();
  return m.liste('temps').filter(t => t.qui === qui && (t.date || '') >= deb).reduce((s, t) => s + (Number(t.minutes) || 0), 0);
}

/* ---------- Ordi de la maison (agent) ---------- */
export function agent(m) {
  const a = (m.externes.agent || [])[0] || (m.externes.agentAncien || [])[0];
  if (!a) return { installe: false, enLigne: false };
  const age = (Date.now() - new Date(a.vu).getTime()) / 1000;
  // v1.25.1 : un agent qui travaille (long rendu, .3mf) peut se taire un moment : « occupé », pas « hors ligne » (3 h au plus)
  const occupe = age >= 150 && !!a.travail && age < 3 * 3600;
  return Object.assign({}, a, { installe: true, enLigne: age < 150, occupe, age });
}
export function etatImprimanteDirect(m, idImp) {
  const a = agent(m);
  if (!a.enLigne) return null;
  const e = (a.imprimantes || []).find(i => i.id === idImp);
  if (!e || !e.vu || (Date.now() - new Date(e.vu).getTime()) > 10 * 60000) return null;
  return e;
}
// AMS en direct (agent 1.7) : [{fente, couleur, cle PETG Basic, type, reste}] ou null si inconnu
export function amsDirect(m, idImp) {
  const a = agent(m);
  if (!a.enLigne) return null;
  const e = (a.imprimantes || []).find(i => i.id === idImp) || (a.imprimantes || [])[0];
  if (!e || !Array.isArray(e.ams) || !e.ams.length) return null;
  return e.ams.map(f => Object.assign({}, f, { cleCouleur: f.vide ? null : couleurProche(f.couleur) }));
}
// Couleurs du dernier .3mf de la commande (rapport de Georama Production, relayé par l'agent 1.7)
export function besoinsCommande(m, c) {
  const a = agent(m);
  const b = c && a.besoins && a.besoins[String(c.numero || '').trim()];
  if (!b || !Array.isArray(b.couleurs)) return null;
  return b;
}
// Avant de lancer : couleurs du .3mf absentes de l'AMS, et fentes dont la commande n'a pas besoin
export function controleAms(m, c, idImp) {
  const ams = amsDirect(m, idImp);
  const b = besoinsCommande(m, c);
  if (!ams || !b) return { connu: false, ams, besoins: b };
  const charge = new Set(ams.map(f => f.cleCouleur).filter(Boolean));
  const voulues = b.couleurs.map(h => ({ hex: h, cle: couleurProche(h), pieces: (b.pieces || {})[h] || [] }));
  const manque = voulues.filter(v => !v.cle || !charge.has(v.cle));
  const utiles = new Set(voulues.map(v => v.cle));
  const inutiles = ams.filter(f => !f.vide && !utiles.has(f.cleCouleur));
  const vides = ams.filter(f => f.vide);
  return { connu: true, ams, besoins: b, voulues, manque, inutiles, vides, ok: !manque.length };
}
export function travauxDe(m, idCommande) {
  const res = new Map((m.externes.resultats || []).map(r => [r.id, r]));
  return m.liste('travaux').filter(t => t.commande === idCommande)
    .sort((a, b) => String(b.demandeLe).localeCompare(String(a.demandeLe)))
    .map(t => Object.assign({}, t, { resultat: res.get(t.id) || null }));
}
export function dossierCommande(c) { return 'commandes/' + String(c.numero || 'sans-numero').replace(/[^A-Za-z0-9_-]/g, ''); }

/* ---------- Commandes du site Wix (déposées par l'agent) ---------- */
// Une commande en cours sans plaques (ex. entrée par import) reçoit ses plaques dans la file.
export function reparerPlaques(m) {
  const avec = new Set(m.liste('plaques').map(p => p.commande));
  m.liste('commandes').filter(c => estActive(c) && !avec.has(c.id)).forEach(c => synchroniserPlaques(m, c));
}

// v1.14.9 : une carte-cadeau achetée sur le site. Pas de plaque ni de production : seulement le PDF à envoyer.
export function estCarteCadeauWix(w) { return !!w && (w.carteCadeau === true || (!w.lien && /carte[- ]cadeau|gift ?card/i.test(String(w.article || '')))); }
export function estCarteCadeau(c) { return !!c && c.carteCadeau === true; }
function prochainNumeroCarte(m, recue) {
  const annee = (recue || aujourdhui()).slice(0, 4);
  let max = 0;
  m.liste('commandes').forEach(x => { const r = new RegExp('^C-' + annee + '-(\\d+)$').exec(x.numero || ''); if (r) max = Math.max(max, Number(r[1])); });
  return 'C-' + annee + '-' + String(max + 1).padStart(3, '0');
}

export function importerWix(m) {
  const R = reglages(m);
  const ignores = new Set(R.wixIgnores || []);
  const ajoutees = [];
  const connus = new Set(m.liste('commandes').flatMap(c => accessoiresDe(c).map(a => a.id)));
  const accessoires = [];                       // v1.34.0 : regroupés par commande Wix après la boucle
  (m.externes.wix || []).forEach(w => {
    if (connus.has(w.id)) return;
    const id = 'wix-' + w.id;
    if (ignores.has(w.id) || m.donnees.commandes.some(c => c.id === id)) return;
    const recue = String(w.date || '').slice(0, 10) || aujourdhui();
    if (estAccessoireWix(w)) { accessoires.push(w); return; }
    if (estCarteCadeauWix(w)) {
      const carte = m.mettre('commandes', {
        id, wixId: w.wixId, wixNumero: w.wixNumero, carteCadeau: true, client: w.client || 'Client du site', courriel: w.courriel, telephone: w.telephone,
        lien: '', lieu: 'Carte-cadeau Georama', segment: w.segment || 'terre', produit: 'signature', gamme: w.gamme || 'Boréal',
        prix: Number(w.prix) || 0, livraison: 'postes', fraisLivraison: 0, payee: !!w.payee, recue, promise: recue,
        responsable: (R.membres || [])[0] || m.qui, etapes: {}, tempsMin: 0, statut: 'livree', importeeLe: new Date().toISOString(),
        numero: prochainNumeroCarte(m, recue),
        notes: 'Carte-cadeau achetée sur le site, commande Wix n° ' + (w.wixNumero || '?') + '. Rien à imprimer : la carte en PDF part par courriel à la personne qui a acheté.',
      }, true);
      journaliser(m, 'Carte-cadeau ' + carte.numero + ' achetée sur le site (' + carte.client + ') ; la carte en PDF part par courriel', '#/production/fiche/' + carte.id, 'wix');
      ajoutees.push(carte);
      return;
    }
    const c = {
      id, wixId: w.wixId, wixNumero: w.wixNumero, client: w.client || 'Client du site', courriel: w.courriel, telephone: w.telephone,
      lien: w.lien, lieu: w.article || '', segment: w.segment || 'terre', produit: w.produit || 'signature', gamme: w.gamme || 'Boréal',
      prix: Number(w.prix) || 0, livraison: w.livraison || 'postes', fraisLivraison: fraisLivraisonWix(m, w, R), payee: !!w.payee,
      recue, promise: datePromise(m, recue), responsable: (R.membres || [])[0] || m.qui, etapes: {}, tempsMin: 0,
      notes: 'Commande du site Wix n° ' + (w.wixNumero || '?') + (w.article ? ' · ' + w.article : ''),
    };
    Object.assign(c, champsTotalWix(w));
    const adr = adresseDepuisWix(w.adresse);
    if (adr) c.adresse = adr;
    c.statut = demandeApprobation(c) ? 'approbation' : 'nouvelle';
    c.numero = prochainNumero(m, c);
    const sauvee = m.mettre('commandes', c, true);
    synchroniserPlaques(m, sauvee);
    // Première version de Georama Production lancée tout de suite (aperçu, .3mf, PDF client) : l'ordi de la maison s'en occupe.
    if (sauvee.lien && R.productionAuto !== false) {
      const quand = new Date().toISOString();
      // v1.21.0 : commande avec cadre : pas de .3mf tout de suite, il se fait quand le cadre est mesuré (bonne bordure).
      const types = cadreDe(sauvee) ? ['apercu', 'pdf'] : ['apercu', '3mf', 'pdf'];
      types.forEach(type => m.mettre('travaux', { id: uid('w'), type, commande: sauvee.id, numero: sauvee.numero, lien: sauvee.lien, options: {}, demandePar: 'Hub (automatique)', demandeLe: quand }, true));
    }
    journaliser(m, 'Commande du site ' + sauvee.numero + ' ajoutée automatiquement (' + sauvee.client + ')' + (sauvee.lien ? (cadreDe(sauvee) ? ' ; aperçu et PDF lancés, le .3mf attend les mesures du cadre' : ' ; Georama Production lancé (aperçu, .3mf, PDF)') : ''), '#/production/fiche/' + sauvee.id, 'wix');
    ajoutees.push(sauvee);
  });
  [...new Set(accessoires.map(w => w.wixId))].forEach(wixId => {
    const ws = accessoires.filter(w => w.wixId === wixId);
    const cible = cibleAccessoires(m, wixId);
    // commande déjà supprimée à la main dans le hub : ses autres articles ne reviennent pas
    if (!cible && (m.externes.wix || []).some(w => w.wixId === wixId && m.donnees.commandes.some(c => c.id === 'wix-' + w.id && c.supprime))) return;
    const c = cible || nouvelleCommandeAccessoires(m, ws[0], R);
    const sauvee = ajouterAccessoires(m, c, ws.map(articleDepuisWix));
    journaliser(m, cible ? 'Accessoires du site ajoutés à ' + sauvee.numero + ' (' + sauvee.client + ')' : 'Commande du site ' + sauvee.numero + ' ajoutée automatiquement (' + sauvee.client + ') : ' + resumeAccessoires(sauvee), '#/production/fiche/' + sauvee.id, 'wix');
    if (!cible) ajoutees.push(sauvee);
  });
  const completees = regrouperAccessoires(m) + completerWix(m);
  if (ajoutees.length || completees) m.avertir('local');
  return ajoutees;
}

/* ---------- v1.34.0 : accessoires de la boutique, une seule fiche par commande du site ---------- */
// La fiche qui reçoit les accessoires d'une commande Wix : celle de la maquette, sinon la fiche d'accessoires.
function cibleAccessoires(m, wixId) {
  const l = m.liste('commandes').filter(c => wixId && c.wixId === wixId && !c.carteCadeau && c.statut !== 'annulee');
  return l.find(c => c.lien) || l.find(estAccessoires) || null;
}
function nouvelleCommandeAccessoires(m, w, R) {
  const recue = String(w.date || '').slice(0, 10) || aujourdhui();
  const c = {
    id: 'wix-' + w.id, wixId: w.wixId, wixNumero: w.wixNumero, client: w.client || 'Client du site', courriel: w.courriel, telephone: w.telephone,
    lien: '', lieu: '', segment: 'boutique', produit: 'accessoires', gamme: '', prix: 0, accessoires: [], livraison: w.livraison || 'postes',
    fraisLivraison: (w.livraison || 'postes') !== 'postes' ? 0 : Number(w.livraisonPayee ?? R.livraison) || 0, payee: !!w.payee,
    recue, promise: datePromise(m, recue), responsable: (R.membres || [])[0] || m.qui, etapes: {}, tempsMin: 0, statut: 'nouvelle',
    notes: 'Commande du site Wix n° ' + (w.wixNumero || '?'),
  };
  Object.assign(c, champsTotalWix(w));
  const adr = adresseDepuisWix(w.adresse);
  if (adr) c.adresse = adr;
  c.numero = prochainNumero(m, c);
  return m.mettre('commandes', c, true);
}
function ajouterAccessoires(m, c, articles) {
  const deja = new Set(accessoiresDe(c).map(a => a.id));
  const neufs = articles.filter(a => !deja.has(a.id));
  const patch = { accessoires: accessoiresDe(c).concat(neufs), prix: Math.round(((Number(c.prix) || 0) + neufs.reduce((s, a) => s + a.prix, 0)) * 100) / 100 };
  if (estAccessoires(c)) patch.lieu = resumeAccessoires(patch);
  const s = m.modifier('commandes', c.id, patch, true);
  synchroniserPlaques(m, s);
  return s;
}
// Réunit les fiches déjà créées une par article (avant la v1.34.0). Seulement si aucun travail n'y est commencé.
export function regrouperAccessoires(m) {
  const articles = new Map((m.externes.wix || []).filter(estAccessoireWix).map(w => ['wix-' + w.id, w]));
  const vieilles = m.liste('commandes').filter(c => articles.has(c.id) && !estAccessoires(c) && !c.lien && c.wixId && c.statut !== 'annulee');
  let n = 0;
  [...new Set(vieilles.map(c => c.wixId))].forEach(wixId => {
    const l = vieilles.filter(c => c.wixId === wixId).sort((a, b) => String(a.numero).localeCompare(String(b.numero), 'fr', { numeric: true }));
    const plaques = l.flatMap(c => plaquesDe(m, c.id));
    if (l.some(c => c.statut !== 'nouvelle' || Object.keys(c.etapes || {}).length || Number(c.tempsMin) || c.suivi) || plaques.some(p => p.statut === 'imp' || p.statut === 'fini')) return;
    let c = cibleAccessoires(m, wixId);
    const neuve = !c;
    if (neuve) c = l[0];
    const rang = Math.min(...plaques.map(p => Number(p.rang) || 9999));
    const vus = new Set();
    const courriels = [c].concat(l).flatMap(x => x.courriels || []).filter(e => { const k = e.modele + e.le; return vus.has(k) ? false : vus.add(k); });
    const frais = l.filter(x => x.id !== c.id).reduce((s, x) => s + (Number(x.fraisLivraison) || 0), 0);
    const patch = { courriels, fraisLivraison: (Number(c.fraisLivraison) || 0) + frais };
    if (neuve) Object.assign(patch, { segment: 'boutique', produit: 'accessoires', gamme: '', prix: 0, accessoires: [], notes: 'Commande du site Wix n° ' + (c.wixNumero || '?') });
    c = m.modifier('commandes', c.id, patch, true);
    plaques.filter(p => neuve || p.commande !== c.id).forEach(p => m.supprimer('plaques', p.id));
    l.filter(x => x.id !== c.id).forEach(x => m.supprimer('commandes', x.id));
    c = ajouterAccessoires(m, c, l.map(x => articleDepuisWix(articles.get(x.id))));
    const acc = plaquesDe(m, c.id).find(p => p.accessoires);
    if (acc && rang < 9999) m.modifier('plaques', acc.id, { rang }, true);
    journaliser(m, l.length + ' fiches de ' + c.client + ' réunies dans ' + c.numero + ' (' + l.map(x => x.numero).join(', ') + ')', '#/production/fiche/' + c.id, 'wix');
    n += 1;
  });
  return n;
}
// Quantités et options lues plus tard par l'agent (1.21)
function completerAccessoires(m) {
  const w = new Map((m.externes.wix || []).map(x => [x.id, x]));
  let n = 0;
  m.liste('commandes').filter(c => accessoiresDe(c).some(a => !a.quantite && w.has(a.id) && Number(w.get(a.id).quantite) > 0)).forEach(c => {
    const accessoires = accessoiresDe(c).map(a => { const x = !a.quantite && w.get(a.id); return x && Number(x.quantite) > 0 ? Object.assign(articleDepuisWix(x), { faits: a.faits || {} }) : a; });
    const patch = { accessoires };
    if (estAccessoires(c)) patch.lieu = resumeAccessoires({ accessoires });
    synchroniserPlaques(m, m.modifier('commandes', c.id, patch, true));
    n += 1;
  });
  return n;
}

/* v1.18.0 : total payé de la commande Wix (agent 1.8 : priceSummary) et adresse d'expédition. */
function champsTotalWix(w) {
  const o = {};
  if (w && w.totalPaye !== undefined && w.totalPaye !== null && w.totalPaye !== '') {
    o.wixTotal = Number(w.totalPaye) || 0;
    o.wixTaxes = Number(w.taxesPayees) || 0;
    o.wixRabais = Number(w.rabais) || 0;
    o.wixLivraison = Number(w.livraisonPayee) || 0;
  }
  // v1.19.0 (agent 1.8.1) : code promo utilisé (ex. AMI-JULIE35 du programme de référence)
  if (w && w.coupon) o.coupon = String(w.coupon).toUpperCase();
  return o;
}
// Livraison comptée une seule fois par commande Wix : sur le premier article, au montant facturé par Wix s'il est connu.
function fraisLivraisonWix(m, w, R) {
  if ((w.livraison || 'postes') !== 'postes') return 0;
  const rang = Number(String(w.id || '').split('-').pop());
  const premier = Number.isFinite(rang) ? rang === 1 : !(m.externes.wix || []).some(x => x.wixId === w.wixId && String(x.id) < String(w.id));
  if (!premier) return 0;
  return w.livraisonPayee !== undefined && w.livraisonPayee !== null && w.livraisonPayee !== '' ? Number(w.livraisonPayee) || 0 : Number(R.livraison) || 0;
}
// Adresse propre : { nom, entreprise, ligne1, ligne2, ville, province, codePostal, pays, telephone }
export function adresseDepuisWix(a) {
  if (!a || typeof a !== 'object') return null;
  const t = k => String(a[k] || '').trim();
  const adr = { nom: t('nom'), entreprise: t('entreprise'), ligne1: t('ligne1'), ligne2: t('ligne2'), ville: t('ville'), province: t('province'), codePostal: t('codePostal').toUpperCase(), pays: t('pays') || 'CA', telephone: t('telephone'), source: 'wix' };
  return adresseRemplie(adr) ? adr : null;
}
export function adresseRemplie(a) { return !!a && !!(String(a.ligne1 || '').trim() && (String(a.ville || '').trim() || String(a.codePostal || '').trim())); }
// Adresse en lignes, comme sur une étiquette Postes Canada.
export function adresseTexte(a) {
  if (!a) return '';
  const cp = String(a.codePostal || '').toUpperCase().replace(/^([A-Z]\d[A-Z])\s*(\d[A-Z]\d)$/, '$1 $2');
  const l = [a.nom, a.entreprise, a.ligne1, a.ligne2, [a.ville, a.province].filter(Boolean).join(' ') + (cp ? '  ' + cp : ''),
    a.pays && !/^(ca|canada)$/i.test(a.pays) ? a.pays : ''];
  return l.map(x => String(x || '').trim()).filter(Boolean).join('\n');
}
// Complète les commandes Wix déjà importées : adresse (jamais par-dessus une adresse entrée à la main)
// et total payé de la commande (livraison une seule fois). Renvoie le nombre de fiches changées.
export function completerWix(m) {
  const R = reglages(m);
  let n = completerAccessoires(m);
  (m.externes.wix || []).forEach(w => {
    const c = m.get('commandes', 'wix-' + w.id);
    if (!c || c.carteCadeau) return;
    const patch = {};
    const adr = adresseDepuisWix(w.adresse);
    if (adr && !adresseRemplie(c.adresse)) patch.adresse = adr;
    const tot = champsTotalWix(w);
    if (tot.wixTotal !== undefined && c.wixTotal === undefined) {
      Object.assign(patch, tot);
      // frais de livraison encore à la valeur automatique : corrigés (une seule livraison par commande Wix)
      if (c.livraison === 'postes' && Number(c.fraisLivraison) === Number(R.livraison)) {
        const f = fraisLivraisonWix(m, w, R);
        if (f !== Number(c.fraisLivraison)) patch.fraisLivraison = f;
      }
    }
    if (tot.coupon && !c.coupon) patch.coupon = tot.coupon;
    if (Object.keys(patch).length) { m.modifier('commandes', c.id, patch, true); n += 1; }
  });
  return n;
}

/* ---------- Icônes de segments (trait, style Georama) ---------- */
const ICONES_SEG = {
  terre: '<path d="M12 3 7 11h3l-4 6h12l-4-6h3z"/><path d="M12 17v4"/>',
  chasse: '<path d="M8 21V9h8v12M7 9l5-5 5 5M10 13h4"/><path d="M8 21l-3 0M16 21h3"/>',
  peche: '<path d="M3 12c3-4 8-5 12-2l4-3v10l-4-3c-4 3-9 2-12-2z"/><circle cx="8" cy="11" r="0.8" fill="currentColor"/>',
  sommet: '<path d="M3 20 10 8l3 5 2-3 6 10z"/><path d="M8.5 11 10 8l1.5 2.5"/>',
  ville: '<path d="M4 21V9l5-3v15M9 21V4h6v17M15 21v-9h5v9M3 21h18"/>',
  entreprise: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 13h18"/>',
  boutique: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  agricole: '<path d="M4 21V11l8-6 8 6v10z"/><path d="M9 21v-6h6v6M4 11h16"/>',
};
export function icoSegment(id, taille = 18) {
  return `<svg width="${taille}" height="${taille}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;color:var(--accent-texte)">${ICONES_SEG[id] || ICONES_SEG.terre}</svg>`;
}

// ---------- v1.19.0 : fidélité (Marketing › Fidélité) ----------
// Clé d'un client : son courriel, sinon son nom.
export const cleClient = c => String((c && (c.courriel || c.client)) || '').trim().toLowerCase();
// Code de référence personnel, stable : AMI-PRENOM + 2 chiffres tirés du courriel (ex. AMI-JULIE35).
export function codeReference(c) {
  const p = String((c && c.client) || '').trim().split(/\s+/)[0] || 'AMI';
  const nom = p.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 10) || 'GEORAMA';
  let h = 0;
  for (const ch of cleClient(c)) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return 'AMI-' + nom + String(h % 100).padStart(2, '0');
}
// Date de livraison (ou de remise) d'une commande, pour le suivi après-vente.
export function dateLivraison(c) {
  const l = c.courriels || [];
  const prete = (l.find(x => x.modele === 'prete') || {}).le;
  const exp = (l.find(x => x.modele === 'expediee') || {}).le;
  return String(c.expedieeLe || exp || prete || c.promise || c.recue || '').slice(0, 10);
}
// Score de recommandation (NPS) : % de 9-10 moins % de 0-6.
export function scoreNPS(notes) {
  const n = notes.filter(x => Number.isFinite(x));
  if (!n.length) return null;
  const pro = n.filter(x => x >= 9).length, det = n.filter(x => x <= 6).length;
  return { score: Math.round((pro - det) / n.length * 100), n: n.length, pro, pas: n.length - pro - det, det };
}
