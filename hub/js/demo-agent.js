// Agent de démonstration : imite l'ordi de la maison en mode démo
// (signal « en ligne », état de l'imprimante, travaux .3mf et rendu, une commande du site).
const DEBUT_DEMO = Date.now();
import { avancement, heuresRestantes, fileImpression } from './donnees.js';

const P = 'georama-hub-demo:';
const lire = k => { try { return JSON.parse(localStorage.getItem(P + k) || 'null'); } catch (e) { return null; } };
const ecrire = (k, items) => { try { localStorage.setItem(P + k, JSON.stringify({ items, maj: new Date().toISOString() })); } catch (e) { /* rien */ } };
const lireFichiers = () => { try { return JSON.parse(localStorage.getItem(P + 'fichiers') || '{}'); } catch (e) { return {}; } };
const ecrireFichiers = f => { try { localStorage.setItem(P + 'fichiers', JSON.stringify(f)); } catch (e) { /* rien */ } };
const IMG = 'demo/rendu-exemple.png';

function ajouterFichier(dossier, nom, image) {
  const f = lireFichiers();
  f[dossier] = (f[dossier] || []).filter(x => x.nom !== nom).concat([{ nom, image, url: image ? IMG : '', taille: image ? 195174 : 4800000, maj: new Date().toISOString(), demo: true }]);
  ecrireFichiers(f);
}

let derniereSignature = '', derniereEcriture = 0;
function signal(m) {
  const imp = fileImpression(m).find(p => p.statut === 'imp' && p.imprimante === 'h2c');
  const resultats = (lire('travaux-resultats') || {}).items || [];
  const enCours = resultats.find(r => r.statut === 'en_cours');
  // N'écrire que si quelque chose change, ou une fois par minute (évite de tout redessiner sans cesse)
  const sig = JSON.stringify([imp && imp.id, imp && Math.round(avancement(imp) * 100), enCours && enCours.id, Date.now() - DEBUT_DEMO > 25000, resultats.length, resultats.filter(r => r.statut === 'fait').length]);
  if (sig === derniereSignature && Date.now() - derniereEcriture < 60000) return;
  derniereSignature = sig;
  derniereEcriture = Date.now();
  ecrire('agent-maison', [{
    id: 'maison', nom: 'Ordi de la maison (démo)', machine: 'PC-GEORAMA', version: '1.0', vu: new Date().toISOString(),
    demarre: new Date(Date.now() - 3 * 86400000).toISOString(),
    capacites: { rendu: true, '3mf': true, apercu: true, pdf: true, gabarit: true, fiche: true, lien3d: true, reprise: true, facture: true, imprimantes: true, wix: true },
    travail: enCours ? enCours.message : null,
    projets3d: projetsDemo(m),
    soumissions: SOUMISSIONS_DEMO,
    imprimantes: [imp ? {
      id: 'h2c', connecte: true, etat: 'RUNNING', pct: Math.round(avancement(imp) * 100), resteMin: Math.round(heuresRestantes(imp) * 60),
      couche: Math.round(avancement(imp) * 312), couches: 312, fichier: 'plaque-' + imp.n + '.3mf', buse: 250, plateau: 70, vu: new Date().toISOString(),
    } : { id: 'h2c', connecte: true, etat: 'IDLE', pct: 0, vu: new Date().toISOString() }].map(x => Object.assign(x, { ams: AMS_DEMO })),
    // 1.13 : couleurs du .3mf de chaque commande (agent 1.7) ; la démo ajoute du jaune (champs) pour montrer l'avis
    // 1.24 : démo du tranchage fini (sonne une fois, environ 25 s après l'ouverture du hub)
    tranches: Date.now() - DEBUT_DEMO > 25000 ? m.liste('commandes').filter(c => c.numero && c.statut === 'production').slice(0, 1).map(c => ({ num: c.numero, fichier: 'georama_' + c.numero + '.gcode.3mf', le: new Date().toISOString().slice(0, 10) + 'T08:00:00Z' })) : [],
    besoins: Object.fromEntries(m.liste('commandes').filter(c => c.numero).map((c, i) => [c.numero, {
      couleurs: ['#000000', '#DBC8B6', '#009639', '#688197', '#FF671F'].concat(i % 2 ? ['#FCE300'] : []),
      pieces: { '#FCE300': ['Cereales'], '#688197': ['Eau', 'Peu profond'] }, fait: new Date().toISOString(),
    }])),
  }]);
}

// 1.32 : soumissions de Production (démo : une complète avec acompte, une sans client, une dont la date limite est passée)
const jourDemo = n => new Date(DEBUT_DEMO + n * 86400000).toISOString().slice(0, 10);
const SOUMISSIONS_DEMO = [
  { dossier: 'georama_zone-demo1', numero: 'S-2026-008', date: jourDemo(-8), valide: jourDemo(22), client: 'Direction générale', organisation: 'Pourvoirie du Lac (exemple)', courriel: 'info@exemple.ca', telephone: '418 555-0101', projet: 'Territoire de la pourvoirie', prix: 1360, taxes: false, total: 1360, rabais: 1360, acomptePct: 50, acompte: 680, delai: 'Production et livraison : environ 21 jours ouvrables après l’approbation.', plaques: 8, formatMm: [609.6, 980], segment: 'entreprise', gamme: 'Boréal', pret3mf: true },
  { dossier: 'georama_zone-demo2', numero: 'S-2026-007', date: jourDemo(-3), valide: jourDemo(27), client: '', organisation: '', courriel: '', telephone: '', projet: '', prix: 425, taxes: false, total: 425, rabais: 0, acomptePct: 0, acompte: 0, delai: '', plaques: 1, formatMm: [254, 304.8], segment: 'terre', gamme: 'Sapinière', pret3mf: false },
  { dossier: 'georama_zone-demo3', numero: 'S-2026-001', date: jourDemo(-45), valide: jourDemo(-15), client: 'Famille Tremblay (exemple)', organisation: '', courriel: 'famille@exemple.ca', telephone: '', projet: 'Terre à bois', prix: 275, taxes: true, total: 316.18, rabais: 0, acomptePct: 25, acompte: 79.05, delai: '', plaques: 1, formatMm: [254, 304.8], segment: 'chasse', gamme: 'Boréal', pret3mf: false },
].map(s => Object.assign({ lien: 'https://www.georama.ca/zone?p=proprio&g=boreal' }, s));
// 1.31 : projets de Production avec leur lien 3D (démo : un déjà en ligne mais périmé, les autres selon les travaux faits)
function projetsDemo(m) {
  const res = new Map(((lire('travaux-resultats') || {}).items || []).map(r => [r.id, r]));
  return [['georama_zone-demo1', 'Pourvoirie du Lac (démo)', true], ['georama_G-2026-041', 'Commande G-2026-041 (démo)', false], ['georama_zone-demo2', '', false]].map(([dossier, titre, deja]) => {
    const p = { dossier, titre, calcul: new Date(DEBUT_DEMO - 3600000).toISOString() };
    if (deja) Object.assign(p, { url: 'https://outil.georama.ca/3d/#demo', publie: new Date(DEBUT_DEMO - 86400000).toISOString(), a_jour: false });
    m.liste('travaux').filter(t => t.type === 'lien3d' && t.options.dossier === dossier && (res.get(t.id) || {}).statut === 'fait')
      .sort((a, b) => String(a.demandeLe).localeCompare(String(b.demandeLe))).forEach(t => {
        if (t.options.retirer) { delete p.url; } else Object.assign(p, { titre: t.options.titre, url: 'https://outil.georama.ca/3d/#demo', publie: res.get(t.id).fin, a_jour: true });
      });
    return p;
  });
}

const AMS_DEMO = [['0-0', 'AMS 1 A', '#000000'], ['0-1', 'AMS 1 B', '#DBC8B6'], ['0-2', 'AMS 1 C', '#009639'], ['0-3', 'AMS 1 D', '#034638'],
  ['1-0', 'AMS 2 A', '#688197'], ['1-1', 'AMS 2 B', '#0086D6'], ['1-2', 'AMS 2 C', '#001489'], ['1-3', 'AMS 2 D', null],
  ['128-0', 'AMS HT 1', '#FF671F']].map(([cle, fente, couleur]) => ({ cle, fente, couleur, vide: !couleur, type: couleur ? 'PETG' : '', marque: couleur ? 'PETG Basic' : '', reste: couleur ? 70 : undefined }));

function travailler(m) {
  const res = (lire('travaux-resultats') || {}).items || [];
  const parId = new Map(res.map(r => [r.id, r]));
  let change = false;
  m.liste('travaux').forEach(t => {
    const c = m.get('commandes', t.commande) || {};
    const dossier = 'commandes/' + String(c.numero || t.numero || '').replace(/[^A-Za-z0-9_-]/g, '');
    const r = parId.get(t.id);
    if (!r) {
      parId.set(t.id, { id: t.id, type: t.type, commande: t.commande, statut: 'en_cours', debut: new Date().toISOString(), message: t.type === 'rendu' ? 'Rendu 3D en cours… (démo)' : 'Georama Production travaille… (démo)' });
      change = true;
    } else if (r.statut === 'en_cours' && Date.now() - new Date(r.debut).getTime() > 4000) {
      if (t.type === '3mf') {
        ajouterFichier(dossier, 'plaque-1.3mf', false);
        ajouterFichier(dossier, 'plaque-1-rendu.png', true);
        Object.assign(r, { statut: 'fait', fin: new Date().toISOString(), fichiers: ['plaque-1.3mf'], message: '1 fichier .3mf produit (démo). Le rendu a suivi.' });
      } else if (t.type === 'apercu') {
        ajouterFichier(dossier, 'apercu-rapide.png', true);
        Object.assign(r, { statut: 'fait', fin: new Date().toISOString(), fichiers: ['apercu-rapide.png'], message: 'Aperçu rapide prêt (démo).' });
      } else if (t.type === 'gabarit') {
        const n = 'gabarit_' + (c.numero || 'demo');
        ajouterFichier(dossier, n + '_4_coins.3mf', false);
        ajouterFichier(dossier, n + '_vue_dessus.png', true);
        Object.assign(r, { statut: 'fait', fin: new Date().toISOString(), fichiers: [n + '_4_coins.3mf', n + '_vue_dessus.png'], message: 'Gabarit prêt : 4 coins de 76,5 mm de haut (démo).' });
      } else if (t.type === 'fiche') {
        const n = 'Fiche_reception_' + (c.numero || 'demo') + '.pdf';
        ajouterFichier(dossier, n, false);
        Object.assign(r, { statut: 'fait', fin: new Date().toISOString(), fichiers: [n], message: 'Fiche de réception prête : ' + n + ' (démo).' });
      } else if (t.type === 'reprise') {
        Object.assign(r, { statut: 'fait', fin: new Date().toISOString(), message: 'Projet rattaché : retouches, couleurs et images reprises. Le .3mf reste à produire. (démo)' });
      } else if (t.type === 'facture') {
        const n = 'Facture_Georama_' + t.options.champs.facture + '.pdf';
        ajouterFichier(dossier, n, false);
        Object.assign(r, { statut: 'fait', fin: new Date().toISOString(), fichiers: [n], message: 'Facture prête (démo).' });
      } else if (t.type === 'lien3d') {
        Object.assign(r, { statut: 'fait', fin: new Date().toISOString(), message: t.options.retirer ? 'Lien 3D retiré (démo).' : 'Lien 3D prêt (démo).' });
      } else if (t.type === 'pdf') {
        ajouterFichier(dossier, 'Maquette_Georama_' + (c.numero || 'demo') + '.pdf', false);
        Object.assign(r, { statut: 'fait', fin: new Date().toISOString(), fichiers: ['Maquette_Georama.pdf'], message: 'PDF client prêt (démo).' });
      } else {
        ajouterFichier(dossier, 'plaque-1-rendu.png', true);
        Object.assign(r, { statut: 'fait', fin: new Date().toISOString(), fichiers: ['plaque-1-rendu.png'], message: 'plaque-1.3mf : 5 pièces, 114 412 triangles, 7 s (démo)' });
      }
      change = true;
    }
  });
  if (change) ecrire('travaux-resultats', Array.from(parId.values()));
}

export function demarrerAgentDemo(m) {
  if (!lire('fichiers-init')) {
    ajouterFichier('commandes/G-2026-041', 'plaque-A1.3mf', false);
    ajouterFichier('commandes/G-2026-041', 'plaque-A1-rendu.png', true);
    ecrire('travaux-resultats', [{ id: 'auto-G-2026-041-plaque-A1', type: 'rendu', commande: 'c41', statut: 'fait', debut: new Date(Date.now() - 86400000).toISOString(), fin: new Date(Date.now() - 86390000).toISOString(), fichiers: ['plaque-A1-rendu.png'], message: 'Rendu automatique : plaque-A1.3mf (démo)' }]);
    ecrire('boite-wix', [{
      id: 'demo-10031-1', wixId: 'demo-10031', wixNumero: '10031', date: new Date().toISOString(), client: 'Gabriel Roy', courriel: 'gabriel@exemple.ca',
      lien: 'https://www.georama.ca/zone?p=peche&g=sapiniere', segment: 'peche', gamme: 'Sapinière', produit: 'signature', prix: 250, livraison: 'postes', payee: true,
      article: 'Lac Kénogami · Signature 10 × 12 po',
      // agent 1.8 : adresse d'expédition et total réellement payé (promo -25 % : 250 - 62,50 + 25 de livraison)
      adresse: { nom: 'Gabriel Roy', entreprise: '', ligne1: '2450, chemin du Lac-Kénogami', ligne2: 'Chalet 3', ville: 'Saguenay', province: 'QC', codePostal: 'G7H 5B4', pays: 'CA', telephone: '418-555-0101' },
      articles: 1, totalPaye: 212.5, sousTotal: 250, livraisonPayee: 25, rabais: 62.5, taxesPayees: 0,
    }].concat([   // v1.34.0 : une commande de quatre accessoires = une seule fiche
      ['Gabarit de sciage à billots', ['12 po', '4 × 4'], 1, 10], ['Gabarit de sciage à billots', ['Ensemble de 5 (6 à 10 po)', '2 × 6'], 2, 56],
      ['Gabarit de sciage à billots', ['11 po', 'Rendement maximal'], 1, 9], ['Planche de cribbage', ['Boréal'], 1, 60],
    ].map(([nom, options, quantite, prix], i) => ({
      id: 'demo-10032-' + (i + 1), wixId: 'demo-10032', wixNumero: '10032', date: new Date().toISOString(), client: 'Rémi Exemple', courriel: 'remi@exemple.ca',
      lien: '', segment: '', gamme: '', produit: 'signature', prix, livraison: 'postes', payee: true, article: nom + ' · ' + options.join('  '), nomArticle: nom, options, quantite,
      adresse: { nom: 'Rémi Exemple', entreprise: '', ligne1: '12, rue de l’Exemple', ligne2: '', ville: 'Roberval', province: 'QC', codePostal: 'G8H 1A1', pays: 'CA', telephone: '' },
      articles: 4, totalPaye: 135, sousTotal: 135, livraisonPayee: 0, rabais: 0, taxesPayees: 0,
    }))));
    // Paiement Wix correspondant (lu par stats.py sur l'ordi de la maison) : 212,50 $, pas 275 $.
    ecrire('stats-wix', [{ id: 'wix', lu: new Date().toISOString(), paiements: [{ id: 'demo-pay-10031', date: new Date().toISOString(), statut: 'APPROVED', type: 'SALE',
      montant: 212.5, devise: 'CAD', taxes: 0, livraison: 25, rembourse: 0, source: 'boutique', libelle: 'Maquette Georama', client: 'Gabriel Roy',
      courriel: 'gabriel@exemple.ca', methode: 'Carte', commandeWix: 'demo-10031', lienWix: '' }] }]);
    try { localStorage.setItem(P + 'fichiers-init', '"1"'); } catch (e) { /* rien */ }
  }
  const tour = async () => { signal(m); travailler(m); await m.rafraichir(); };
  tour();
  setInterval(tour, 2000);
}
