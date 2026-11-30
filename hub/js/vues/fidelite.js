// v1.19.0 : Marketing › Fidélité. Après la vente : avis, sondage (amélioration continue), programme de référence,
// carte des clients et rachats. Les réponses sont gardées dans la commande (avis, sondage, referePar, nePlusEcrire).
import { esc, argent, nombre, dateCourte, aujourdhui, joursEntre, ajouterJours, uid, toast, prenom, ouvrirFenetre, options } from '../ui.js';
import { reglages, nomSegment, totalHT, estVendue, journaliser, cleClient, codeReference, dateLivraison, scoreNPS, SEGMENTS } from '../donnees.js';
import { ouvrirCourriel, lieuPropre, nomModele } from '../courriels.js';
import { parseZone, couleurSeg, chargerLeaflet, OUTIL } from './suivi.js';

export const AMELIORATIONS = [
  { id: 'outil', nom: 'Outil en ligne', cat: 'site' },
  { id: 'delai', nom: 'Délai', cat: 'production' },
  { id: 'qualite', nom: 'Qualité de la maquette', cat: 'production' },
  { id: 'emballage', nom: 'Emballage et livraison', cat: 'production' },
  { id: 'prix', nom: 'Prix', cat: 'ventes' },
  { id: 'communication', nom: 'Communication', cat: 'ventes' },
  { id: 'autre', nom: 'Autre', cat: 'ventes' },
];
const SOURCES_AVIS = ['Google', 'Facebook', 'Courriel', 'En personne', 'Autre'];
const LIVREES = ['expediee', 'livree'];

function etatVue(ctx) {
  if (!ctx.etat.fid) ctx.etat.fid = { carte: 'ventes', vue: null };
  return ctx.etat.fid;
}

const envoye = (c, mod) => (c.courriels || []).find(x => x.modele === mod);
const jourEnvoi = (c, mod) => { const x = envoye(c, mod); return x ? String(x.le).slice(0, 10) : ''; };
const zoneDe = c => parseZone(String(c.lien || '').split('?')[1] || '');

// Toutes les commandes vendues (pas les cartes-cadeaux), groupées par client.
function clients(m) {
  const map = new Map();
  m.liste('commandes').filter(c => estVendue(c) && c.carteCadeau !== true).forEach(c => {
    const k = cleClient(c);
    if (!k) return;
    if (!map.has(k)) map.set(k, { cle: k, client: c.client, courriel: c.courriel, commandes: [], code: codeReference(c) });
    map.get(k).commandes.push(c);
  });
  map.forEach(g => g.commandes.sort((a, b) => String(a.recue).localeCompare(String(b.recue))));
  return map;
}

// Références : saisies à la main (referePar) ou code ami utilisé dans Wix (coupon).
function references(m, grp) {
  const parCode = new Map(Array.from(grp.values()).map(g => [g.code, g]));
  const l = [];
  m.liste('commandes').filter(c => estVendue(c)).forEach(c => {
    const code = (c.referePar && c.referePar.code) || (String(c.coupon || '').toUpperCase().startsWith('AMI-') ? String(c.coupon).toUpperCase() : '');
    const g = code && parCode.get(code);
    if (g && g.cle !== cleClient(c)) l.push({ c, ambassadeur: g, auto: !(c.referePar && c.referePar.code) });
  });
  return l;
}

// Prochaine étape après la vente, pour une commande livrée. null = rien à faire.
function prochaine(m, c, R) {
  if (!c.courriel || c.nePlusEcrire || !LIVREES.includes(c.statut) || c.carteCadeau === true) return null;
  const liv = dateLivraison(c);
  const auj = aujourdhui();
  const merci = jourEnvoi(c, 'merci'), sondage = jourEnvoi(c, 'sondage'), ref = jourEnvoi(c, 'reference');
  if (!merci) {
    const due = ajouterJours(liv, c.livraison === 'recuperation' ? 3 : 7);
    return { modele: 'merci', due, pourquoi: 'Remercier, demander une photo et un avis' };
  }
  if (!sondage && !c.sondage) return { modele: 'sondage', due: ajouterJours(merci, 14), pourquoi: 'Sondage d’amélioration (2 minutes)' };
  const content = (c.sondage && c.sondage.nps >= 9) || (c.avis && c.avis.note >= 4);
  if (!ref && R.avantageReference && (content || !c.sondage)) {
    const base = sondage || merci;
    return { modele: 'reference', due: ajouterJours(base, content ? 7 : 21), pourquoi: content ? 'Client heureux : lui donner son code ami' : 'Programme de référence' };
  }
  return null;
}

function kpis(m, grp, refs) {
  const vendues = m.liste('commandes').filter(c => estVendue(c) && c.carteCadeau !== true);
  const livres = new Set(vendues.filter(c => LIVREES.includes(c.statut)).map(cleClient));
  const avis = vendues.filter(c => c.avis && c.avis.note);
  const moy = avis.length ? avis.reduce((s, c) => s + Number(c.avis.note), 0) / avis.length : 0;
  const nps = scoreNPS(vendues.filter(c => c.sondage && c.sondage.nps !== '' && c.sondage.nps != null).map(c => Number(c.sondage.nps)));
  const rachat = Array.from(grp.values()).filter(g => g.commandes.length > 1).length;
  const ventesRef = refs.reduce((s, r) => s + totalHT(r.c), 0);
  return `<section class="g4" aria-label="Fidélité en chiffres">
    <div class="carte kpi"><p class="surtitre">Clients livrés</p><p class="valeur">${nombre(livres.size)}</p><p class="detail">${rachat ? nombre(rachat) + ' ont racheté' : 'aucun rachat encore'}</p></div>
    <div class="carte kpi"><p class="surtitre">Avis reçus</p><p class="valeur">${nombre(avis.length)}</p><p class="detail">${avis.length ? 'moyenne ' + moy.toFixed(1).replace('.', ',') + ' / 5' : 'à aller chercher'}</p></div>
    <div class="carte kpi"><p class="surtitre">Recommandation (NPS)</p><p class="valeur">${nps ? (nps.score > 0 ? '+' : '') + nps.score : '—'}</p><p class="detail">${nps ? nps.n + ' réponse' + (nps.n > 1 ? 's' : '') + ' au sondage' : 'aucune réponse au sondage'}</p></div>
    <div class="carte kpi"><p class="surtitre">Références</p><p class="valeur">${nombre(refs.length)}</p><p class="detail">${refs.length ? argent(ventesRef) + ' de ventes' : 'commandes venues d’un client'}</p></div>
  </section>`;
}

function blocAFaire(m, R) {
  const auj = aujourdhui();
  const l = m.liste('commandes').map(c => ({ c, p: prochaine(m, c, R) })).filter(x => x.p).sort((a, b) => a.p.due.localeCompare(b.p.due));
  const dus = l.filter(x => x.p.due <= auj), bientot = l.filter(x => x.p.due > auj && x.p.due <= ajouterJours(auj, 14));
  const ligne = ({ c, p }) => `<div class="ligne" style="flex-wrap:wrap;gap:8px">
      <span class="grow"><strong>${esc(c.client)}</strong> · ${esc(lieuPropre(c) || nomSegment(c.segment))}<br>
        <span class="tres-petit doux">${esc(c.numero || '')} · livrée le ${esc(dateCourte(dateLivraison(c)))} · ${esc(p.pourquoi)}${p.due > auj ? ' · à partir du ' + esc(dateCourte(p.due)) : ''}</span></span>
      <button type="button" class="btn${p.due > auj ? '-2' : ''}" data-act="fi-ecrire" data-id="${esc(c.id)}" data-mod="${esc(p.modele)}">${esc(nomModele(p.modele))}</button>
      <button type="button" class="btn-2" data-act="fi-noter" data-id="${esc(c.id)}">Noter une réponse</button>
    </div>`;
  return `<section class="carte">
    <div class="carte-tete"><h2>À faire après la vente</h2>${dus.length ? `<span class="etiquette orange">${dus.length}</span>` : ''}</div>
    <p class="tres-petit doux" style="margin:0 0 8px">Une commande livrée suit trois étapes : merci et avis (7 jours après la livraison), sondage d’amélioration (14 jours plus tard), puis code ami${R.avantageReference ? '' : ' (une fois l’avantage choisi plus bas)'}. Un client qui ne veut plus de courriels : « Noter une réponse » › Ne plus écrire.</p>
    ${dus.map(ligne).join('') || '<p class="petit doux">Rien à envoyer aujourd’hui.</p>'}
    ${bientot.length ? `<details style="margin-top:8px"><summary class="petit" style="cursor:pointer">Dans les 14 prochains jours (${bientot.length})</summary>${bientot.map(ligne).join('')}</details>` : ''}
  </section>`;
}

function blocCarte(ctx, m, grp, refs) {
  const e = etatVue(ctx);
  const ambass = new Set(refs.map(r => r.ambassadeur.cle));
  const vendues = m.liste('commandes').filter(c => estVendue(c) && c.carteCadeau !== true && c.lien);
  const filtre = {
    ventes: () => true,
    livrees: c => LIVREES.includes(c.statut),
    avis: c => !!(c.avis && c.avis.note),
    ambassadeurs: c => ambass.has(cleClient(c)) || (c.sondage && c.sondage.nps >= 9),
  }[e.carte] || (() => true);
  const pts = vendues.filter(filtre).map(c => ({ c, z: zoneDe(c) })).filter(x => x.z.ok);
  const parSeg = {};
  pts.forEach(({ c }) => { const n = nomSegment(c.segment); parSeg[n] = (parSeg[n] || 0) + 1; });
  const donnees = pts.map(({ c, z }) => [z.lat, z.lon, couleurSeg(c.segment), prenom(c.client), lieuPropre(c) || '', nomSegment(c.segment), c.numero || '', c.avis && c.avis.note ? Number(c.avis.note) : 0, String(c.lien).split('?')[1] || '']);
  const sansLien = m.liste('commandes').filter(c => estVendue(c) && c.carteCadeau !== true && !c.lien).length;
  return `<section class="carte">
    <div class="carte-tete" style="flex-wrap:wrap;gap:8px"><h2>Carte des clients</h2>
      <select data-chg="fi-carte" aria-label="Quels clients">${options([{ id: 'ventes', nom: 'Toutes les ventes' }, { id: 'livrees', nom: 'Livrées' }, { id: 'avis', nom: 'Avec un avis' }, { id: 'ambassadeurs', nom: 'Ambassadeurs' }], e.carte)}</select></div>
    <div id="carte-clients" style="height:340px;border-radius:8px;overflow:hidden;background:var(--surface-2)" data-pts="${esc(JSON.stringify(donnees))}"></div>
    <p class="tres-petit doux" style="margin:8px 0 0">${pts.length} maquette${pts.length > 1 ? 's' : ''} sur la carte${Object.keys(parSeg).length ? ' · ' + Object.entries(parSeg).sort((a, b) => b[1] - a[1]).map(([k, v]) => esc(k) + ' ' + v).join(' · ') : ''}${sansLien ? ' · ' + sansLien + ' vente' + (sansLien > 1 ? 's' : '') + ' sans lien de zone (non placée' + (sansLien > 1 ? 's' : '') + ')' : ''}. Idée : les régions où il y a déjà des clients sont de bons ciblages pour les pubs et les groupes Facebook locaux.</p>
  </section>`;
}

function etoiles(n) { n = Math.round(Number(n) || 0); return '★'.repeat(n) + '☆'.repeat(Math.max(0, 5 - n)); }

function blocAvis(m) {
  const l = m.liste('commandes').filter(c => c.avis && (c.avis.note || c.avis.texte)).sort((a, b) => String(b.avis.le || '').localeCompare(String(a.avis.le || '')));
  return `<section class="carte">
    <div class="carte-tete"><h2>Avis et témoignages</h2><span class="tres-petit doux">${l.filter(c => c.avis.publier).length} publiable${l.filter(c => c.avis.publier).length > 1 ? 's' : ''}</span></div>
    ${l.slice(0, 12).map(c => `<div class="ligne" style="align-items:flex-start;flex-wrap:wrap;gap:8px">
      <span class="grow"><span style="color:var(--accent,#93AA5F);letter-spacing:1px">${etoiles(c.avis.note)}</span> <strong>${esc(c.client)}</strong> <span class="tres-petit doux">· ${esc(lieuPropre(c) || nomSegment(c.segment))} · ${esc(c.avis.source || '')} ${c.avis.photo ? '· photo reçue' : ''}</span>
        ${c.avis.texte ? `<br><span class="petit">« ${esc(c.avis.texte)} »</span>` : ''}</span>
      ${c.avis.publier ? (c.avis.contenu ? '<span class="etiquette vert">Dans le calendrier</span>' : `<button type="button" class="btn-2" data-act="fi-publier" data-id="${esc(c.id)}">Créer une publication</button>`) : '<span class="etiquette gris">Privé</span>'}
    </div>`).join('') || '<p class="petit doux">Aucun avis noté pour l’instant. Quand un client répond (courriel, Facebook, Google), « Noter une réponse » le garde ici.</p>'}
  </section>`;
}

function blocAmelioration(m) {
  const l = m.liste('commandes').filter(c => c.sondage && (c.sondage.nps !== '' && c.sondage.nps != null || c.sondage.ameliorer));
  const nps = scoreNPS(l.filter(c => c.sondage.nps !== '' && c.sondage.nps != null).map(c => Number(c.sondage.nps)));
  const cats = {};
  l.forEach(c => (c.sondage.categories || []).forEach(k => { cats[k] = (cats[k] || 0) + 1; }));
  const max = Math.max(1, ...Object.values(cats));
  const barres = AMELIORATIONS.filter(a => cats[a.id]).sort((a, b) => cats[b.id] - cats[a.id]).map(a => `<div class="ligne petit" style="gap:8px"><span style="min-width:170px">${esc(a.nom)}</span>
      <span class="grow"><span class="barre" style="height:8px;display:block"><span style="width:${cats[a.id] / max * 100}%"></span></span></span><span class="num">${cats[a.id]}</span></div>`).join('');
  const comm = l.filter(c => c.sondage.ameliorer).sort((a, b) => String(b.sondage.le || '').localeCompare(String(a.sondage.le || ''))).slice(0, 8);
  return `<section class="carte">
    <div class="carte-tete"><h2>Amélioration continue</h2>${nps ? `<span class="etiquette ${nps.score >= 30 ? 'vert' : nps.score >= 0 ? '' : 'orange'}">NPS ${nps.score > 0 ? '+' : ''}${nps.score}</span>` : ''}</div>
    ${nps ? `<p class="petit" style="margin:0 0 10px">${nps.pro} promoteur${nps.pro > 1 ? 's' : ''} (9-10) · ${nps.pas} neutre${nps.pas > 1 ? 's' : ''} (7-8) · ${nps.det} critique${nps.det > 1 ? 's' : ''} (0-6)</p>` : ''}
    ${barres ? `<p class="tres-petit doux" style="margin:0 0 4px">Ce que les clients voudraient voir améliorer</p>${barres}` : ''}
    ${comm.map(c => `<div class="ligne" style="align-items:flex-start;flex-wrap:wrap;gap:8px"><span class="grow petit">« ${esc(c.sondage.ameliorer)} »<br><span class="tres-petit doux">${esc(c.client)} · ${c.sondage.nps !== '' && c.sondage.nps != null ? esc(c.sondage.nps) + '/10 · ' : ''}${esc((c.sondage.categories || []).map(k => (AMELIORATIONS.find(a => a.id === k) || { nom: k }).nom).join(', '))}</span></span>
      ${c.sondage.tache ? '<span class="etiquette vert">Tâche créée</span>' : `<button type="button" class="btn-2" data-act="fi-tache" data-id="${esc(c.id)}">Créer une tâche</button>`}</div>`).join('')}
    ${!l.length ? '<p class="petit doux">Aucune réponse au sondage pour l’instant. Le courriel « Sondage (amélioration) » part 14 jours après le merci ; un lien Microsoft Forms (réglage plus bas) rend la réponse plus facile.</p>' : ''}
  </section>`;
}

function blocAmbassadeurs(m, grp, refs, R) {
  const parAmb = new Map();
  refs.forEach(r => { const k = r.ambassadeur.cle; if (!parAmb.has(k)) parAmb.set(k, []); parAmb.get(k).push(r); });
  const candidats = Array.from(grp.values()).filter(g => parAmb.has(g.cle) || g.commandes.some(c => (c.sondage && c.sondage.nps >= 9) || (c.avis && c.avis.note >= 5) || envoye(c, 'reference')));
  candidats.sort((a, b) => (parAmb.get(b.cle) || []).length - (parAmb.get(a.cle) || []).length);
  const lignes = candidats.slice(0, 15).map(g => {
    const r = parAmb.get(g.cle) || [];
    const recu = g.commandes.some(c => envoye(c, 'reference'));
    return `<tr><td><strong>${esc(g.client)}</strong></td><td><code>${esc(g.code)}</code> <button type="button" class="btn-lien tres-petit" data-act="fi-copier" data-code="${esc(g.code)}">Copier</button></td>
      <td class="petit">${recu ? 'Code envoyé' : '<span class="doux">pas encore envoyé</span>'}</td><td class="droite num">${r.length}</td><td class="droite num">${r.length ? argent(r.reduce((s, x) => s + totalHT(x.c), 0)) : ''}</td></tr>`;
  }).join('');
  return `<section class="carte table-boite" style="padding:6px 8px">
    <div class="carte-tete" style="padding:10px 10px 0;flex-wrap:wrap;gap:8px"><h2>Programme de référence</h2><button type="button" class="btn-2" data-act="fi-ref">Noter une référence</button></div>
    ${R.avantageReference ? '' : `<div class="bandeau" style="margin:8px 10px"><span><strong>À décider :</strong> l’avantage offert (ex. 10 % pour la personne référée et une carte-cadeau de 25 $ pour le client qui réfère). Ensuite, créer les codes AMI-… dans Wix (Marketing › Coupons) : le hub reconnaît le code à l’achat et attribue la référence tout seul.</span></div>`}
    <p class="tres-petit doux" style="margin:6px 10px">Chaque client a un code personnel stable (AMI-PRÉNOM + 2 chiffres). Les ambassadeurs : clients qui ont référé quelqu’un, donné 9-10 au sondage ou 5 étoiles.</p>
    <table class="liste"><thead><tr><th>Client</th><th>Code ami</th><th>Courriel</th><th class="droite">Références</th><th class="droite">Ventes</th></tr></thead>
    <tbody>${lignes || '<tr><td colspan="5" class="vide">Pas encore d’ambassadeur. Ils apparaissent avec les réponses au sondage, les avis 5 étoiles et les références.</td></tr>'}</tbody></table>
  </section>`;
}

function blocRachats(m, grp) {
  const auj = aujourdhui();
  const fideles = Array.from(grp.values()).filter(g => g.commandes.length > 1).sort((a, b) => b.commandes.length - a.commandes.length);
  const anniv = m.liste('commandes').filter(c => estVendue(c) && c.carteCadeau !== true && LIVREES.includes(c.statut) && c.courriel && !c.nePlusEcrire)
    .filter(c => { const d = joursEntre(dateLivraison(c), auj); return d >= 330 && d <= 400; });
  return `<section class="carte">
    <div class="carte-tete"><h2>Rachats et idées</h2></div>
    ${fideles.length ? fideles.slice(0, 8).map(g => `<div class="ligne petit"><span class="grow"><strong>${esc(g.client)}</strong> · ${g.commandes.length} commandes · ${esc([...new Set(g.commandes.map(c => nomSegment(c.segment)))].join(', '))}</span><span class="num">${argent(g.commandes.reduce((s, c) => s + totalHT(c), 0))}</span></div>`).join('') : '<p class="petit doux">Aucun client n’a encore racheté.</p>'}
    ${anniv.length ? `<p class="petit" style="margin:12px 0 4px"><strong>Un an déjà</strong> (bon moment pour proposer une 2e maquette : le chalet, le lac voisin, un cadeau) :</p>${anniv.slice(0, 8).map(c => `<div class="ligne petit"><span class="grow">${esc(c.client)} · ${esc(lieuPropre(c))} · livrée le ${esc(dateCourte(dateLivraison(c)))}</span><button type="button" class="btn-lien" data-act="fi-ecrire" data-id="${esc(c.id)}" data-mod="merci">Écrire</button></div>`).join('')}` : ''}
    <p class="tres-petit doux" style="margin:12px 0 0">Autres idées : demander l’autorisation de publier la photo de la maquette chez le client ; offrir la carte-cadeau aux clients de Noël pour leurs proches ; inviter les ambassadeurs à commenter les publications locales.</p>
  </section>`;
}

function blocReglages(R) {
  return `<section class="carte">
    <details${R.lienAvis || R.lienSondage || R.avantageReference ? '' : ' open'}><summary style="cursor:pointer;font-weight:600;min-height:32px;display:flex;align-items:center">Réglages de la fidélité</summary>
    <div class="champs" style="margin-top:10px">
      <div class="champ plein"><label for="fi-avis">Lien pour laisser un avis (fiche Google ou page Facebook)</label><input id="fi-avis" type="url" value="${esc(R.lienAvis || '')}" placeholder="https://g.page/r/…/review"><span class="aide">Ajouté au courriel « Merci et avis ». Vide : le courriel parle de la page Facebook sans lien.</span></div>
      <div class="champ plein"><label for="fi-sondage">Lien du sondage (Microsoft Forms)</label><input id="fi-sondage" type="url" value="${esc(R.lienSondage || '')}" placeholder="https://forms.office.com/…"><span class="aide">Questions suggérées : recommandation sur 10, ce qui a plu, ce qu’on devrait améliorer (outil, délai, qualité, emballage, prix, communication). Vide : le client répond directement au courriel.</span></div>
      <div class="champ plein"><label for="fi-avantage">Avantage du programme de référence (texte du courriel)</label><textarea id="fi-avantage" rows="2" placeholder="Ex. : Votre proche obtient 10 % de rabais, et vous recevez une carte-cadeau de 25 $ à sa commande.">${esc(R.avantageReference || '')}</textarea><span class="aide">Une promesse de prix : à décider à deux. Vide : le courriel « Référence » n’est pas proposé.</span></div>
    </div>
    <div class="actions" style="margin-top:10px"><button type="button" class="btn" data-act="fi-reglages">Enregistrer</button></div>
    </details>
  </section>`;
}

export function vueFidelite(ctx) {
  const m = ctx.m;
  const R = reglages(m);
  const grp = clients(m);
  const refs = references(m, grp);
  return `${kpis(m, grp, refs)}
    ${blocAFaire(m, R)}
    ${blocCarte(ctx, m, grp, refs)}
    <div class="g2">${blocAvis(m)}${blocAmelioration(m)}</div>
    ${blocAmbassadeurs(m, grp, refs, R)}
    ${blocRachats(m, grp)}
    ${blocReglages(R)}`;
}

export function monterCarteClients(ctx, racine) {
  const el = racine.querySelector('#carte-clients');
  if (!el) return;
  let pts = [];
  try { pts = JSON.parse(el.getAttribute('data-pts') || '[]'); } catch (e) { pts = []; }
  chargerLeaflet().then(() => {
    if (!el.isConnected) return;
    const e = etatVue(ctx);
    const carte = window.L.map(el, { scrollWheelZoom: false, attributionControl: true });
    window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(carte);
    const groupe = [];
    pts.forEach(([la, lo, coul, pre, lieu, seg, num, note, zone]) => {
      const mk = window.L.circleMarker([la, lo], { radius: note ? 9 : 7, color: '#0D1110', weight: note ? 2 : 1, fillColor: coul, fillOpacity: 0.9 }).addTo(carte);
      mk.bindPopup(`<strong>${esc(pre)}</strong> · ${esc(seg)}<br>${esc(lieu)}<br><span style="font-size:12px">${esc(num)}${note ? ' · ' + '★'.repeat(note) : ''}</span><br><a href="${esc(OUTIL + zone)}" target="_blank" rel="noopener">Voir la zone</a>`);
      groupe.push([la, lo]);
    });
    if (e.vue) carte.setView(e.vue.c, e.vue.z);
    else if (groupe.length) carte.fitBounds(groupe, { padding: [20, 20], maxZoom: 9 });
    else carte.setView([48, -72], 6);
    carte.on('moveend', () => { e.vue = { c: carte.getCenter(), z: carte.getZoom() }; });
  }).catch(() => { el.innerHTML = '<p class="petit doux" style="padding:16px">Carte indisponible (pas de connexion).</p>'; });
}

function noterReponse(ctx, id) {
  const m = ctx.m;
  const c = m.get('commandes', id);
  if (!c) return;
  const a = c.avis || {}, s = c.sondage || {};
  const corps = `<p class="petit doux" style="margin:0 0 12px">${esc(c.client)} · ${esc(lieuPropre(c) || nomSegment(c.segment))} · ${esc(c.numero || '')}</p>
    <fieldset style="border:0;padding:0;margin:0 0 14px"><legend class="titre-3" style="font-size:15px;margin-bottom:6px">Avis</legend>
    <div class="champs">
      <div class="champ"><label for="fa-note">Note</label><select id="fa-note" name="note">${options([{ id: '', nom: '—' }, 5, 4, 3, 2, 1].map(x => typeof x === 'object' ? x : { id: String(x), nom: '★'.repeat(x) + ' (' + x + ')' }), String(a.note || ''))}</select></div>
      <div class="champ"><label for="fa-source">Où</label><select id="fa-source" name="source">${options(SOURCES_AVIS, a.source || 'Courriel')}</select></div>
      <div class="champ plein"><label for="fa-texte">Ce que le client a écrit</label><textarea id="fa-texte" name="texte" rows="3">${esc(a.texte || '')}</textarea></div>
      <label class="ligne petit" style="gap:8px"><input type="checkbox" name="publier"${a.publier ? ' checked' : ''}> Le client accepte qu’on publie son commentaire</label>
      <label class="ligne petit" style="gap:8px"><input type="checkbox" name="photo"${a.photo ? ' checked' : ''}> Photo de la maquette reçue</label>
    </div></fieldset>
    <fieldset style="border:0;padding:0;margin:0 0 14px"><legend class="titre-3" style="font-size:15px;margin-bottom:6px">Sondage</legend>
    <div class="champs">
      <div class="champ"><label for="fs-nps">Recommanderait Georama (0 à 10)</label><input id="fs-nps" name="nps" type="number" min="0" max="10" step="1" value="${esc(s.nps ?? '')}"></div>
      <div class="champ plein"><label for="fs-plu">Ce qui a plu</label><textarea id="fs-plu" name="plu" rows="2">${esc(s.plu || '')}</textarea></div>
      <div class="champ plein"><label for="fs-amel">À améliorer</label><textarea id="fs-amel" name="ameliorer" rows="2">${esc(s.ameliorer || '')}</textarea></div>
      <div class="champ plein"><span class="petit">Sujets</span><div class="filtres" style="margin-top:4px">${AMELIORATIONS.map(x => `<label class="puce" style="cursor:pointer"><input type="checkbox" name="cat-${x.id}"${(s.categories || []).includes(x.id) ? ' checked' : ''}> ${esc(x.nom)}</label>`).join('')}</div></div>
    </div></fieldset>
    <label class="ligne petit" style="gap:8px"><input type="checkbox" name="nePlusEcrire"${c.nePlusEcrire ? ' checked' : ''}> Ne plus écrire à ce client (il l’a demandé)</label>`;
  ouvrirFenetre({
    titre: 'Réponse de ' + (prenom(c.client) || 'client'), corps,
    onSubmit(d) {
      const le = new Date().toISOString();
      const ch = { nePlusEcrire: !!d.nePlusEcrire };
      if (d.note || d.texte || d.publier || d.photo) ch.avis = Object.assign({}, a, { note: d.note ? Number(d.note) : '', texte: d.texte || '', source: d.source || '', publier: !!d.publier, photo: !!d.photo, le: a.le || le });
      const cats = AMELIORATIONS.filter(x => d['cat-' + x.id]).map(x => x.id);
      if (d.nps !== '' || d.plu || d.ameliorer || cats.length) {
        const nps = d.nps === '' ? '' : Math.max(0, Math.min(10, Math.round(Number(d.nps))));
        ch.sondage = Object.assign({}, s, { nps, plu: d.plu || '', ameliorer: d.ameliorer || '', categories: cats, le: s.le || le });
      }
      m.modifier('commandes', id, ch, true);
      if (ch.avis && !c.avis) journaliser(m, 'Avis noté pour ' + c.client + (ch.avis.note ? ' (' + ch.avis.note + '/5)' : ''), '#/marketing/fidelite', 'fidelite');
      if (ch.sondage && !c.sondage) journaliser(m, 'Réponse au sondage de ' + c.client + (ch.sondage.nps !== '' ? ' (' + ch.sondage.nps + '/10)' : ''), '#/marketing/fidelite', 'fidelite');
      m.avertir('local');
      toast('Réponse enregistrée.');
    },
  });
}

function noterReference(ctx) {
  const m = ctx.m;
  const grp = clients(m);
  const amb = Array.from(grp.values()).sort((a, b) => String(a.client).localeCompare(String(b.client)));
  const cmds = m.liste('commandes').filter(c => estVendue(c) && c.carteCadeau !== true && !(c.referePar && c.referePar.code)).sort((a, b) => String(b.recue).localeCompare(String(a.recue))).slice(0, 60);
  const corps = `<div class="champs">
    <div class="champ plein"><label for="fr-c">Nouvelle commande (la personne référée)</label><select id="fr-c" name="commande" required>${options(cmds.map(c => ({ id: c.id, nom: (c.numero || '') + ' · ' + c.client + ' · ' + dateCourte(c.recue) })), '', 'Choisir')}</select></div>
    <div class="champ plein"><label for="fr-a">Référée par</label><select id="fr-a" name="amb" required>${options(amb.map(g => ({ id: g.code, nom: g.client + ' (' + g.code + ')' })), '', 'Choisir')}</select></div>
  </div><p class="tres-petit doux">Un code AMI-… utilisé dans Wix est reconnu tout seul (ordi de la maison v1.8.1 et plus) : pas besoin de le noter.</p>`;
  ouvrirFenetre({
    titre: 'Noter une référence', corps,
    onSubmit(d) {
      const c = m.get('commandes', d.commande);
      const g = amb.find(x => x.code === d.amb);
      if (!c || !g) return false;
      if (g.cle === cleClient(c)) { toast('Un client ne peut pas se référer lui-même.', true); return false; }
      m.modifier('commandes', c.id, { referePar: { code: g.code, client: g.client, le: new Date().toISOString(), par: ctx.moi } }, true);
      journaliser(m, c.client + ' a été référé par ' + g.client + '. Merci à l’ambassadeur !', '#/marketing/fidelite', 'fidelite');
      m.avertir('local');
      toast('Référence notée. Pense à remettre l’avantage promis à ' + prenom(g.client) + '.');
    },
  });
}

export const actionsFidelite = {
  'fi-ecrire': (ctx, el) => ouvrirCourriel(ctx, el.getAttribute('data-id'), el.getAttribute('data-mod')),
  'fi-noter': (ctx, el) => noterReponse(ctx, el.getAttribute('data-id')),
  'fi-ref': ctx => noterReference(ctx),
  'fi-copier': (ctx, el) => { const t = el.getAttribute('data-code'); navigator.clipboard.writeText(t).then(() => toast('Code ' + t + ' copié.'), () => toast(t)); },
  'fi-publier': (ctx, el) => {
    const m = ctx.m; const c = m.get('commandes', el.getAttribute('data-id'));
    if (!c || !c.avis) return;
    const id = uid('ct');
    m.mettre('contenus', { id, titre: 'Témoignage : ' + (lieuPropre(c) || nomSegment(c.segment)), date: '', canal: 'facebook', statut: 'idee', segment: c.segment || '', qui: ctx.moi, lien: '',
      texte: (c.avis.texte ? '« ' + c.avis.texte + ' »\n— ' + prenom(c.client) + ', ' + (lieuPropre(c) || '') : 'Merci ' + prenom(c.client) + ' pour la belle note !') + '\n\nCréez l’aperçu 3D gratuit de votre coin de pays : georama.ca', creePar: ctx.moi }, true);
    m.modifier('commandes', c.id, { avis: Object.assign({}, c.avis, { contenu: id }) }, true);
    m.avertir('local');
    toast('Publication ajoutée au calendrier de contenu (à planifier).');
  },
  'fi-tache': (ctx, el) => {
    const m = ctx.m; const c = m.get('commandes', el.getAttribute('data-id'));
    if (!c || !c.sondage) return;
    const k = (c.sondage.categories || [])[0] || 'autre';
    const a = AMELIORATIONS.find(x => x.id === k) || AMELIORATIONS[AMELIORATIONS.length - 1];
    const id = uid('t');
    m.mettre('taches', { id, titre: 'Amélioration (' + a.nom.toLowerCase() + ') : ' + String(c.sondage.ameliorer || '').slice(0, 70), colonne: 'bientot', cat: a.cat, qui: 'Les deux', echeance: '',
      desc: 'Commentaire de ' + c.client + ' (' + (c.numero || '') + (c.sondage.nps !== '' ? ', ' + c.sondage.nps + '/10' : '') + ') : « ' + (c.sondage.ameliorer || '') + ' »', lien: '#/marketing/fidelite', fait: false, creePar: ctx.moi, creeLe: new Date().toISOString(), sous: [] }, true);
    m.modifier('commandes', c.id, { sondage: Object.assign({}, c.sondage, { tache: id }) }, true);
    m.avertir('local');
    toast('Tâche ajoutée dans « Prochainement ».');
  },
  'fi-reglages': (ctx) => {
    const R = reglages(ctx.m);
    const v = idv => (document.getElementById(idv) || {}).value || '';
    ctx.m.mettre('reglages', Object.assign({}, R, { id: 'general', lienAvis: v('fi-avis').trim(), lienSondage: v('fi-sondage').trim(), avantageReference: v('fi-avantage').trim() }));
    toast('Réglages de la fidélité enregistrés.');
  },
};
export const changesFidelite = {
  'fi-carte': (ctx, el) => { const e = etatVue(ctx); e.carte = el.value; e.vue = null; ctx.rendre(); },
};
