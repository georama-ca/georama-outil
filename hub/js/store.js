// Stockage des données du hub.
// - Mode démo : dans ce navigateur (localStorage).
// - Mode Microsoft 365 : un fichier JSON par collection dans un dossier OneDrive Georama,
//   partagé entre les membres. Deux personnes peuvent travailler en même temps :
//   avant d'écrire, le hub relit OneDrive et n'applique que les champs changés ici (fusion champ par champ) ;
//   un même champ changé des deux côtés : le changement le plus récent gagne.
import { jeton } from './auth.js';
import { CONFIG } from '../config.js';

export const COLLECTIONS = ['commandes', 'plaques', 'taches', 'prospects', 'campagnes', 'depenses', 'filament', 'reglages', 'travaux', 'activite', 'temps', 'contenus', 'courriels'];
// Fichiers écrits par l'agent de l'ordi de la maison (lecture seule pour le hub)
// v1.13.3 : le signal de l'ordi de la maison est dans agent-maison.json (un seul auteur). agent.json reste lu
// seulement pour repérer un vieil agent qui tourne encore sur un autre ordi.
export const EXTERNES = { agent: 'agent-maison', agentAncien: 'agent', resultats: 'travaux-resultats', wix: 'boite-wix', statsWix: 'stats-wix', statsMeta: 'stats-meta', cartes: 'cartes-cadeaux' };
const GRAPH = 'https://graph.microsoft.com/v1.0';

/* ---------- Mode démo ---------- */
export class AdaptateurLocal {
  constructor(prefixe = 'georama-hub-demo:') { this.prefixe = prefixe; this.type = 'demo'; }
  async preparer() { return true; }
  async lire(coll) {
    try { const t = localStorage.getItem(this.prefixe + coll); return { items: t ? JSON.parse(t).items || [] : null, etag: null }; }
    catch (e) { return { items: null, etag: null }; }
  }
  async ecrire(coll, items) {
    try { localStorage.setItem(this.prefixe + coll, JSON.stringify({ items, maj: new Date().toISOString() })); } catch (e) { throw new Error('Le navigateur refuse d’enregistrer.'); }
    return { etag: null };
  }
  // Fichiers d'une commande : en démo, simulés par l'agent de démonstration
  async lister(sousChemin) {
    try { const t = JSON.parse(localStorage.getItem(this.prefixe + 'fichiers') || '{}'); return t[sousChemin] || []; }
    catch (e) { return []; }
  }
  async urlDossier() { return null; }
  // Fichier joint (ex. photo de facture) : en démo, gardé dans ce navigateur (petite image seulement).
  async televerser(chemin, blob) {
    const url = await new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(blob); });
    try { localStorage.setItem(this.prefixe + 'piece:' + chemin, url); } catch (e) { throw new Error('Image trop grosse pour le mode démo.'); }
    return { chemin, webUrl: '' };
  }
  async lienFichier(chemin) { try { return localStorage.getItem(this.prefixe + 'piece:' + chemin) || ''; } catch (e) { return ''; } }
  vider() { COLLECTIONS.concat(Object.values(EXTERNES), ['fichiers']).forEach(c => { try { localStorage.removeItem(this.prefixe + c); } catch (e) { /* rien */ } }); }
}

/* ---------- Mode Microsoft 365 (OneDrive) ---------- */
const CLE_LIEU = 'georama-hub-lieu';
export function lireLieu() { try { return JSON.parse(localStorage.getItem(CLE_LIEU) || 'null'); } catch (e) { return null; } }
export function ecrireLieu(l) { try { if (l) localStorage.setItem(CLE_LIEU, JSON.stringify(l)); else localStorage.removeItem(CLE_LIEU); } catch (e) { /* rien */ } }

async function graph(chemin, opts = {}) {
  const t = await jeton();
  const r = await fetch(chemin.startsWith('http') ? chemin : GRAPH + chemin, Object.assign({}, opts, {
    headers: Object.assign({ Authorization: 'Bearer ' + t }, opts.headers || {}),
  }));
  return r;
}
// Copie de conflit OneDrive : « nom-NOMDEL'ORDI.ext » (ex. Confirmation_Georama_G-2026-005-DESKTOP-9RP64TG.pdf)
// quand le fichier d'origine « nom.ext » est aussi dans le dossier. Le suffixe est en majuscules et chiffres
// avec au moins une lettre (« -005 » ou « -rendu » ne comptent pas).
export function estCopieConflit(nom, noms) {
  const i = nom.lastIndexOf('.');
  const tige = i > 0 ? nom.slice(0, i) : nom, ext = i > 0 ? nom.slice(i) : '';
  for (let k = tige.indexOf('-'); k > 0; k = tige.indexOf('-', k + 1)) {
    const suffixe = tige.slice(k + 1);
    if (suffixe.length >= 4 && /^[A-Z0-9-]+$/.test(suffixe) && /[A-Z]/.test(suffixe) && noms.has(tige.slice(0, k) + ext)) return true;
  }
  return false;
}
function cheminEncode(p) { return p.split('/').filter(Boolean).map(encodeURIComponent).join('/'); }
function encoderPartage(url) {
  const b = btoa(unescape(encodeURIComponent(url.trim()))).replace(/=+$/, '').replace(/\//g, '_').replace(/\+/g, '-');
  return 'u!' + b;
}

export class AdaptateurOneDrive {
  constructor() { this.type = 'onedrive'; this.lieu = lireLieu(); this.etags = {}; }

  // Trouve (ou crée) le dossier des données dans le OneDrive de la personne connectée.
  async creerDansMonOneDrive(dossier = CONFIG.dossier) {
    const p = cheminEncode(dossier);
    let r = await graph('/me/drive/root:/' + p);
    if (r.status === 404) {
      const lis = 'Dossier des données du Hub Georama.\r\nNe pas renommer ni déplacer les fichiers .json.\r\nPour donner accès à une autre personne : partager ce dossier (modification), puis coller le lien dans Paramètres du hub.\r\n';
      const c = await graph('/me/drive/root:/' + p + '/LISEZMOI.txt:/content', { method: 'PUT', headers: { 'Content-Type': 'text/plain' }, body: lis });
      if (!c.ok) throw new Error('Impossible de créer le dossier (' + c.status + ').');
      r = await graph('/me/drive/root:/' + p);
    }
    if (!r.ok) throw new Error('Dossier introuvable (' + r.status + ').');
    const it = await r.json();
    this.lieu = { driveId: it.parentReference.driveId, itemId: it.id, nom: dossier, webUrl: it.webUrl };
    ecrireLieu(this.lieu);
    return this.lieu;
  }

  // Utilise un dossier partagé par une autre personne (lien de partage OneDrive).
  async utiliserLienPartage(url) {
    const r = await graph('/shares/' + encoderPartage(url) + '/driveItem', { headers: { Prefer: 'redeemSharingLink' } });
    if (!r.ok) throw new Error(r.status === 403 || r.status === 404 ? 'Ce lien ne donne pas accès au dossier. Demande un lien « modification » pour les personnes de Georama.' : 'Lien refusé (' + r.status + ').');
    const it = await r.json();
    if (!it.folder) throw new Error('Ce lien mène à un fichier, pas à un dossier.');
    this.lieu = { driveId: it.parentReference.driveId, itemId: it.id, nom: it.name, webUrl: it.webUrl, partage: true };
    ecrireLieu(this.lieu);
    return this.lieu;
  }

  async preparer() {
    if (this.lieu && this.lieu.driveId) return true;
    await this.creerDansMonOneDrive();
    return true;
  }

  base(coll) { return '/drives/' + encodeURIComponent(this.lieu.driveId) + '/items/' + encodeURIComponent(this.lieu.itemId) + ':/' + coll + '.json:'; }

  async lire(coll, etagConnu) {
    const r = await graph(this.base(coll));
    if (r.status === 404) { this.etags[coll] = null; return { items: null, etag: null }; }
    if (!r.ok) throw new Error('Lecture de ' + coll + ' refusée (' + r.status + ').');
    const meta = await r.json();
    if (etagConnu && meta.eTag === etagConnu) return { inchange: true, etag: meta.eTag };
    const url = meta['@microsoft.graph.downloadUrl'];
    let contenu;
    if (url) {
      const f = await fetch(url, { cache: 'no-store' });
      contenu = await f.json();
    } else {
      const f = await graph(this.base(coll) + '/content');
      contenu = await f.json();
    }
    this.etags[coll] = meta.eTag;
    return { items: (contenu && contenu.items) || [], etag: meta.eTag };
  }

  // Contenu d'un sous-dossier (ex. commandes/G-2026-041) : images de rendu, .3mf…
  async lister(sousChemin) {
    const r = await graph('/drives/' + encodeURIComponent(this.lieu.driveId) + '/items/' + encodeURIComponent(this.lieu.itemId) + ':/' + cheminEncode(sousChemin) + ':/children?$top=200');
    if (r.status === 404) return [];
    if (!r.ok) throw new Error('Liste des fichiers refusée (' + r.status + ').');
    const j = await r.json();
    const fichiers = (j.value || []).filter(x => x.file);
    const noms = new Set(fichiers.map(x => x.name));
    // v1.14.1 : un seul fichier par nom. Les copies de conflit OneDrive sont mises à la corbeille (récupérables).
    const doublons = fichiers.filter(x => estCopieConflit(x.name, noms));
    doublons.forEach(x => graph('/drives/' + encodeURIComponent(this.lieu.driveId) + '/items/' + encodeURIComponent(x.id), { method: 'DELETE' }).catch(() => {}));
    return fichiers.filter(x => !doublons.includes(x)).map(x => ({
      nom: x.name, taille: x.size, maj: x.lastModifiedDateTime, webUrl: x.webUrl,
      url: x['@microsoft.graph.downloadUrl'] || '', image: /\.(png|jpe?g|webp)$/i.test(x.name),
    }));
  }
  // v1.16.0 : fichiers d'un dossier du même OneDrive, hors du dossier du hub (ex. 05_Finances_et_Comptabilite/05_Reçus_2026),
  // avec les sous-dossiers jusqu'à « profondeur » niveaux.
  // v1.16.1 : ref = { driveId, itemId } du dossier (noté par la session qui l'a déjà trouvé) : marche aussi pour un compte
  // à qui le dossier est partagé ; le nom est aussi cherché sans tenir compte des accents (Reçus / Recus, NFC / NFD).
  async trouverDossier(chemin) {
    const d = encodeURIComponent(this.lieu.driveId);
    let r = await graph('/drives/' + d + '/root:/' + cheminEncode(chemin));
    if (r.ok) { const it = await r.json(); return { driveId: it.parentReference ? it.parentReference.driveId : this.lieu.driveId, itemId: it.id }; }
    const norm = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    // Recherche pas à pas, nom par nom
    let url = '/drives/' + d + '/root/children?$top=500';
    let item = null;
    for (const part of chemin.split('/').filter(Boolean)) {
      r = await graph(url);
      if (r.status === 401 || r.status === 403 || r.status === 404) { const e = new Error('Ce compte n’a pas accès au dossier ' + chemin); e.code = 'acces'; throw e; }
      if (!r.ok) throw new Error('Liste du dossier refusée (' + r.status + ').');
      const j = await r.json();
      item = (j.value || []).find(x => x.folder && norm(x.name) === norm(part));
      if (!item) { const e = new Error('Dossier introuvable : ' + chemin); e.code = 'introuvable'; throw e; }
      url = '/drives/' + d + '/items/' + encodeURIComponent(item.id) + '/children?$top=500';
    }
    return { driveId: this.lieu.driveId, itemId: item.id };
  }
  async listerDrive(chemin, profondeur = 1, ref = null) {
    const sortie = [];
    if (!ref || !ref.itemId) ref = await this.trouverDossier(chemin);
    const parcourir = async (driveId, itemId, p, niv) => {
      let url = '/drives/' + encodeURIComponent(driveId) + '/items/' + encodeURIComponent(itemId) + '/children?$top=200';
      while (url) {
        const r = await graph(url);
        if (r.status === 404) { const e = new Error('Dossier introuvable : ' + p); e.code = 'introuvable'; throw e; }
        if (r.status === 401 || r.status === 403) { const e = new Error('Ce compte n’a pas accès au dossier ' + p); e.code = 'acces'; throw e; }
        if (!r.ok) throw new Error('Liste du dossier refusée (' + r.status + ').');
        const j = await r.json();
        for (const x of (j.value || [])) {
          if (x.folder && niv > 0) await parcourir(driveId, x.id, p + '/' + x.name, niv - 1);
          else if (x.file) sortie.push({ id: x.id, etag: x.eTag || x.cTag || '', nom: x.name, dossier: p, taille: x.size, maj: x.lastModifiedDateTime,
            webUrl: x.webUrl, url: x['@microsoft.graph.downloadUrl'] || '', type: (x.file && x.file.mimeType) || '' });
        }
        url = j['@odata.nextLink'] || '';
      }
    };
    await parcourir(ref.driveId || this.lieu.driveId, ref.itemId, chemin, profondeur);
    sortie.ref = ref;
    return sortie;
  }
  // Dépose un fichier (≤ 4 Mo) dans le dossier du hub, ex. factures/2026-11/….jpg
  async televerser(chemin, blob) {
    const r = await graph('/drives/' + encodeURIComponent(this.lieu.driveId) + '/items/' + encodeURIComponent(this.lieu.itemId) + ':/' + cheminEncode(chemin) + ':/content?@microsoft.graph.conflictBehavior=rename', {
      method: 'PUT', headers: { 'Content-Type': blob.type || 'application/octet-stream' }, body: blob,
    });
    if (!r.ok) throw new Error('Envoi du fichier refusé (' + r.status + ').');
    const it = await r.json();
    return { chemin: chemin.replace(/[^/]+$/, it.name), webUrl: it.webUrl || '' };
  }
  // Lien de téléchargement frais (valide environ 1 h) pour afficher une image.
  async lienFichier(chemin) {
    const r = await graph('/drives/' + encodeURIComponent(this.lieu.driveId) + '/items/' + encodeURIComponent(this.lieu.itemId) + ':/' + cheminEncode(chemin));
    if (!r.ok) return '';
    const it = await r.json();
    return it['@microsoft.graph.downloadUrl'] || it.webUrl || '';
  }
  async urlDossier(sousChemin) {
    const r = await graph('/drives/' + encodeURIComponent(this.lieu.driveId) + '/items/' + encodeURIComponent(this.lieu.itemId) + (sousChemin ? ':/' + cheminEncode(sousChemin) + ':' : '') + '?$select=webUrl');
    if (!r.ok) return null;
    return (await r.json()).webUrl || null;
  }

  async ecrire(coll, items, etag) {
    const h = { 'Content-Type': 'application/json' };
    if (etag) h['If-Match'] = etag; else h['If-None-Match'] = '*';
    const r = await graph(this.base(coll) + '/content', {
      method: 'PUT', headers: h,
      body: JSON.stringify({ items, maj: new Date().toISOString(), version: CONFIG.version }, null, 1),
    });
    if (r.status === 412 || r.status === 409) { const e = new Error('conflit'); e.conflit = true; throw e; }
    if (!r.ok) throw new Error('Enregistrement de ' + coll + ' refusé (' + r.status + ').');
    const it = await r.json();
    this.etags[coll] = it.eTag;
    return { etag: it.eTag };
  }
}

/* ---------- Magasin ---------- */
// Fusionne deux listes de fiches par identifiant : la fiche la plus récente (champ maj) gagne.
// (Pour l'import d'une sauvegarde. L'envoi et la relecture fusionnent champ par champ : voir fusionCollection.)
export function fusionner(a, b) {
  const m = new Map();
  (a || []).forEach(x => m.set(x.id, x));
  (b || []).forEach(x => {
    const y = m.get(x.id);
    if (!y || String(x.maj || '') >= String(y.maj || '')) m.set(x.id, x);
  });
  return Array.from(m.values());
}

// Égalité profonde (l'ordre des clés d'un objet ne compte pas).
export function egal(a, b) {
  if (a === b) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => egal(x, b[i]));
  const ka = Object.keys(a).filter(k => a[k] !== undefined), kb = Object.keys(b).filter(k => b[k] !== undefined);
  return ka.length === kb.length && ka.every(k => egal(a[k], b[k]));
}
const HORS_CHAMPS = new Set(['id', 'maj', 'par']);
const CLE_EN_ATTENTE = 'georama-hub-en-attente';
// Genre d'erreur à afficher : session vraiment expirée, coupure réseau (nouvel essai) ou autre.
function genreErreur(e) {
  if (e && e.code === 'non_connecte') return 'expiree';
  if (e && (e.code === 'hors_ligne' || e instanceof TypeError)) return 'hors_ligne';
  return 'erreur';
}

export class Magasin {
  constructor(adaptateur, utilisateur) {
    this.a = adaptateur;
    this.qui = utilisateur;
    this.donnees = {};
    this.etags = {};
    this.sales = {};
    // v1.17.4 : fusion champ par champ.
    // base[c] : les fiches telles qu'elles sont dans OneDrive à la dernière lecture ou écriture.
    // champs[c] : id -> Map(champ -> { t: date du changement, n: numéro }) des champs changés ici depuis ;
    //   le champ « * » veut dire la fiche entière (nouvelle fiche, suppression, import).
    this.base = {};
    this.champs = {};
    this.envoiEnCours = {};
    this.seq = 0;
    // Valeurs par défaut d'une collection (ex. REGLAGES_DEFAUT) : passer d'« absent » à la valeur par défaut n'est pas un changement.
    this.defauts = {};
    // Réparations après une fusion avec OneDrive (ex. numéros de commande en double), par collection.
    this.apresFusion = {};
    this.minuteries = {};
    this.ecouteurs = new Set();
    this.etat = 'pret';
    this.erreur = '';
    this.genreErreur = '';
    this.derniere = null;
    this.externes = { agent: [], resultats: [], wix: [] };
    COLLECTIONS.forEach(c => { this.donnees[c] = []; this.sales[c] = new Set(); this.base[c] = new Map(); this.champs[c] = new Map(); });
  }

  // Lit les fichiers de l'agent (aucune erreur bloquante : l'agent est optionnel).
  async lireExternes() {
    let change = false;
    await Promise.all(Object.entries(EXTERNES).map(async ([cle, fichier]) => {
      try {
        const r = await this.a.lire(fichier, (this.etagsExt || {})[cle]);
        if (r.inchange) return;
        this.etagsExt = Object.assign(this.etagsExt || {}, { [cle]: r.etag });
        const nv = r.items || [];
        if (JSON.stringify(nv) !== JSON.stringify(this.externes[cle])) { this.externes[cle] = nv; change = true; }
      } catch (e) { /* agent absent ou fichier en cours d'écriture */ }
    }));
    return change;
  }
  abonner(fn) { this.ecouteurs.add(fn); return () => this.ecouteurs.delete(fn); }
  avertir(source) { this.ecouteurs.forEach(fn => { try { fn(source); } catch (e) { console.error(e); } }); }
  changerEtat(etat, erreur = '', genre = '') { this.etat = etat; this.erreur = erreur; this.genreErreur = genre; if (etat === 'pret') this.derniere = new Date(); this.avertir('etat'); }
  signalerErreur(e) {
    const g = genreErreur(e);
    if (g === 'expiree') this.changerEtat('expiree', 'Session expirée', g);
    else if (g === 'hors_ligne') this.changerEtat('erreur', 'Hors ligne, nouvel essai…', g);
    else this.changerEtat('erreur', e.message, g);
  }

  async charger() {
    this.enChargement = true;
    this.changerEtat('attente');
    try {
      await this.a.preparer();
      const vides = [];
      await Promise.all(COLLECTIONS.map(async c => {
        const { items, etag } = await this.a.lire(c);
        if (items === null) vides.push(c);
        this.donnees[c] = items || [];
        this.base[c] = new Map(this.donnees[c].map(x => [x.id, x]));
        this.etags[c] = etag;
      }));
      await this.lireExternes();
      this.changerEtat('pret');
      return { vides };
    } finally { this.enChargement = false; }
  }

  /* ----- Fusion champ par champ ----- */
  // Note les champs changés ici entre « avant » et « apres » (même fiche).
  marquer(c, id, avant, apres) {
    const t = apres.maj || new Date().toISOString();
    const ch = this.champs[c].get(id) || new Map();
    if (!avant || avant.supprime || apres.supprime || ch.has('*')) ch.set('*', { t, n: ++this.seq });
    else {
      const def = this.defauts[c] || {};
      new Set(Object.keys(avant).concat(Object.keys(apres))).forEach(k => {
        if (HORS_CHAMPS.has(k) || egal(avant[k], apres[k])) return;
        if (avant[k] === undefined && k in def && egal(def[k], apres[k])) return;   // valeur par défaut recopiée : pas un changement
        ch.set(k, { t, n: ++this.seq });
      });
    }
    if (ch.size) { this.champs[c].set(id, ch); this.sales[c].add(id); }
  }
  oublier(c, id) { this.champs[c].delete(id); this.sales[c].delete(id); }
  // Fusionne une fiche locale avec sa version dans OneDrive. Rend la fiche fusionnée.
  fusionFiche(c, loc, dist) {
    if (!dist) return loc;
    if (!loc) return dist;
    const ch = this.champs[c].get(loc.id);
    if (!ch || !ch.size) return dist;   // rien de changé ici : OneDrive fait foi
    const base = this.base[c].get(loc.id);
    const majD = String(dist.maj || '');
    if (ch.has('*') || !base || loc.supprime || dist.supprime) {
      // Fiche entière : la plus récente gagne (la nôtre en cas d'égalité)
      if (String(loc.maj || '') >= majD) return loc;
      this.oublier(c, loc.id);
      return dist;
    }
    const r = Object.assign({}, dist);
    let gagne = false;
    Array.from(ch.keys()).forEach(k => {
      const changeAilleurs = !egal(dist[k], base[k]);
      if (!changeAilleurs || String(ch.get(k).t) >= majD) {
        if (loc[k] === undefined) delete r[k]; else r[k] = loc[k];
        gagne = true;
      } else ch.delete(k);   // changé des deux côtés, l'autre changement est plus récent : il gagne
    });
    if (!ch.size) this.oublier(c, loc.id);
    if (gagne && String(loc.maj || '') > majD) { r.maj = loc.maj; r.par = loc.par; }
    return r;
  }
  // Fusionne toute une collection avec la liste lue dans OneDrive ; la base devient cette liste.
  fusionCollection(c, distants) {
    const loc = new Map(this.donnees[c].map(x => [x.id, x]));
    const vus = new Set();
    const sortie = [];
    (distants || []).forEach(d => { vus.add(d.id); sortie.push(this.fusionFiche(c, loc.get(d.id), d)); });
    this.donnees[c].forEach(x => { if (!vus.has(x.id)) sortie.push(x); });
    this.donnees[c] = sortie;
    this.base[c] = new Map((distants || []).map(x => [x.id, x]));
    if (this.apresFusion[c]) { try { this.apresFusion[c](this, c); } catch (e) { console.error(e); } }
  }

  // Relit des collections dans OneDrive et les fusionne, sans perdre ce qui n'est pas encore envoyé.
  async relire(colls = COLLECTIONS) {
    if (this.a.type === 'demo' || this.enChargement) return false;
    let change = false;
    for (const c of colls) {
      if (this.envoiEnCours[c]) continue;
      const { items, etag, inchange } = await this.a.lire(c, this.etags[c]);
      if (inchange || this.envoiEnCours[c]) continue;
      const avant = JSON.stringify(this.donnees[c]);
      this.fusionCollection(c, items || []);
      this.etags[c] = etag;
      if (JSON.stringify(this.donnees[c]) !== avant) change = true;
    }
    return change;
  }

  // Relit le stockage (changements de l'autre personne) sans écraser ce qui n'est pas encore envoyé.
  async rafraichir() {
    if (this.enChargement || this.enRafraichissement) return false;
    this.enRafraichissement = true;
    try {
      let change = await this.lireExternes();
      if (this.a.type === 'demo') { if (change) this.avertir('distant'); return change; }
      try {
        if (await this.relire()) change = true;
        if (this.etat !== 'attente' && !this.enAttente()) this.changerEtat('pret');
      } catch (e) {
        this.signalerErreur(e);
      }
      if (change) this.avertir('distant');
      return change;
    } finally { this.enRafraichissement = false; }
  }

  liste(c, avecSupprimes = false) { return this.donnees[c].filter(x => avecSupprimes || !x.supprime); }
  get(c, id) { return this.donnees[c].find(x => x.id === id && !x.supprime) || null; }

  mettre(c, item, silencieux = false) {
    const fiche = Object.assign({}, item, { maj: new Date().toISOString(), par: this.qui });
    const i = this.donnees[c].findIndex(x => x.id === fiche.id);
    const avant = i >= 0 ? this.donnees[c][i] : null;
    if (i >= 0) this.donnees[c][i] = Object.assign({}, this.donnees[c][i], fiche);
    else { if (c === 'commandes' && !fiche.creeLe) fiche.creeLe = fiche.maj; this.donnees[c].push(fiche); }
    this.marquer(c, fiche.id, avant, i >= 0 ? this.donnees[c][i] : fiche);
    this.planifier(c);
    if (!silencieux) this.avertir('local');
    return this.get(c, fiche.id);
  }
  modifier(c, id, patch, silencieux = false) {
    const x = this.get(c, id);
    if (!x) return null;
    return this.mettre(c, Object.assign({}, x, patch), silencieux);
  }
  supprimer(c, id) {
    const i = this.donnees[c].findIndex(x => x.id === id);
    if (i < 0) return;
    this.donnees[c][i] = { id, supprime: true, maj: new Date().toISOString(), par: this.qui };
    this.marquer(c, id, null, this.donnees[c][i]);
    this.planifier(c);
    this.avertir('local');
  }
  remplacerTout(c, items) {
    this.donnees[c] = items.map(x => Object.assign({}, x, { maj: x.maj || new Date().toISOString() }));
    this.donnees[c].forEach(x => this.marquer(c, x.id, null, x));
    this.planifier(c);
  }

  planifier(c) {
    clearTimeout(this.minuteries[c]);
    this.minuteries[c] = setTimeout(() => this.envoyer(c), this.a.type === 'demo' ? 50 : 800);
  }

  async envoyer(c, essai = 0) {
    if (!this.sales[c].size) return;
    if (this.envoiEnCours[c]) { this.planifier(c); return; }
    this.envoiEnCours[c] = true;
    this.changerEtat('attente');
    let reessayer = false;
    try {
      let etag = this.etags[c];
      if (this.a.type !== 'demo') {
        // Relire juste avant d'écrire : seuls les champs changés ici sont appliqués sur la version de OneDrive.
        const distant = await this.a.lire(c);
        etag = distant.etag;
        this.fusionCollection(c, distant.items || []);
      }
      let liste = this.donnees[c];
      // Les fiches supprimées depuis plus de 60 jours sont oubliées.
      const limite = new Date(Date.now() - 60 * 86400000).toISOString();
      liste = liste.filter(x => !(x.supprime && String(x.maj) < limite));
      // Le fil d'activité garde les 400 entrées les plus récentes.
      if (c === 'activite' && liste.length > 400) {
        liste = liste.slice().sort((a, b) => String(b.quand || b.maj).localeCompare(String(a.quand || a.maj))).slice(0, 400);
        this.donnees[c] = liste.slice();
      }
      // Ce qui part dans cet envoi. Un champ changé de nouveau pendant l'écriture reste à envoyer.
      const envoyes = new Map();
      this.champs[c].forEach((ch, id) => envoyes.set(id, new Map(Array.from(ch, ([k, v]) => [k, v.n]))));
      const r = await this.a.ecrire(c, liste, etag);
      this.etags[c] = r.etag;
      this.base[c] = new Map(liste.map(x => [x.id, x]));
      envoyes.forEach((ns, id) => {
        const ch = this.champs[c].get(id);
        if (!ch) return;
        ns.forEach((n, k) => { if (ch.get(k) && ch.get(k).n === n) ch.delete(k); });
        if (!ch.size) this.oublier(c, id);
      });
      this.changerEtat(COLLECTIONS.some(k => this.sales[k].size) ? 'attente' : 'pret');
    } catch (e) {
      if (e.conflit && essai < 3) reessayer = true;
      else {
        if (genreErreur(e) === 'erreur') console.error(e);
        this.signalerErreur(e);
        clearTimeout(this.minuteries[c]);
        this.minuteries[c] = setTimeout(() => this.envoyer(c), 15000);
      }
    } finally { this.envoiEnCours[c] = false; }
    if (reessayer) return this.envoyer(c, essai + 1);
    if (this.sales[c].size && this.etat !== 'erreur' && this.etat !== 'expiree') this.planifier(c);
  }

  enAttente() { return COLLECTIONS.some(c => this.sales[c].size); }
  nbEnAttente() { return COLLECTIONS.reduce((s, c) => s + this.sales[c].size, 0); }

  // v1.17.4 : ce qui n'est pas encore enregistré est gardé dans ce navigateur (avant une reconnexion,
  // ou quand l'onglet se ferme), puis réappliqué au démarrage suivant et envoyé.
  sauverEnAttente() {
    if (this.a.type === 'demo') return 0;
    const colls = {};
    let n = 0;
    COLLECTIONS.forEach(c => {
      const l = [];
      this.champs[c].forEach((ch, id) => {
        const fiche = this.donnees[c].find(x => x.id === id);
        if (!fiche) return;
        const t = {};
        ch.forEach((v, k) => { t[k] = v.t; });
        l.push({ fiche, champs: t, base: this.base[c].get(id) || null });
      });
      if (l.length) { colls[c] = l; n += l.length; }
    });
    try {
      if (n) localStorage.setItem(CLE_EN_ATTENTE, JSON.stringify({ lieu: (this.a.lieu || {}).itemId || '', qui: this.qui, quand: new Date().toISOString(), colls }));
      else localStorage.removeItem(CLE_EN_ATTENTE);
    } catch (e) { return 0; }
    return n;
  }
  reappliquerEnAttente() {
    if (this.a.type === 'demo') return 0;
    let s = null;
    try { s = JSON.parse(localStorage.getItem(CLE_EN_ATTENTE) || 'null'); } catch (e) { s = null; }
    if (!s || !s.colls) return 0;
    try { localStorage.removeItem(CLE_EN_ATTENTE); } catch (e) { /* rien */ }
    if (s.lieu && this.a.lieu && s.lieu !== this.a.lieu.itemId) return 0;
    let n = 0;
    Object.entries(s.colls).forEach(([c, l]) => {
      if (!this.donnees[c] || !Array.isArray(l)) return;
      l.forEach(({ fiche, champs, base }) => {
        if (!fiche || !fiche.id || !champs || !Object.keys(champs).length) return;
        const i = this.donnees[c].findIndex(x => x.id === fiche.id);
        if (i >= 0) this.donnees[c][i] = fiche; else this.donnees[c].push(fiche);
        // La base d'alors : un champ changé ailleurs depuis, et plus récemment, garde la valeur de OneDrive.
        if (base) this.base[c].set(fiche.id, base); else this.base[c].delete(fiche.id);
        const ch = this.champs[c].get(fiche.id) || new Map();
        Object.entries(champs).forEach(([k, t]) => ch.set(k, { t, n: ++this.seq }));
        this.champs[c].set(fiche.id, ch);
        this.sales[c].add(fiche.id);
        n++;
      });
      this.planifier(c);
    });
    return n;
  }

  exporter() {
    const o = { hub: 'Georama', version: CONFIG.version, exporte: new Date().toISOString(), donnees: {} };
    COLLECTIONS.forEach(c => { o.donnees[c] = this.liste(c); });
    return o;
  }
  importer(obj) {
    if (!obj || !obj.donnees) throw new Error('Fichier de sauvegarde non reconnu.');
    COLLECTIONS.forEach(c => {
      const items = obj.donnees[c];
      if (!Array.isArray(items)) return;
      this.donnees[c] = fusionner(this.donnees[c], items);
      items.forEach(x => this.marquer(c, x.id, null, x));
      this.planifier(c);
    });
    this.avertir('local');
  }
}
