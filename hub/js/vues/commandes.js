// Module Commandes et clients.
import { esc, argent, dateCourte, options, ouvrirFenetre, aujourdhui, ajouterJours, joursEntre, uid, toast, initiales, ilYa, prenom } from '../ui.js';
import {
  SEGMENTS, PRODUITS, NOMS_GAMMES, STATUTS, ACTIVES, nomSegment, produit, statut, formatTexte, totalHT,
  prochainNumero, synchroniserPlaques, demandeApprobation, estActive, taxesDe, reglages, plaquesDe, ETAPES, journaliser, icoSegment,
  datePromise, promesseClient, adresseTexte, adresseRemplie, soldeDe, soumissionsProduction, cleSoumission, agent,
} from '../donnees.js';
import { ouvrirFacture } from '../facture.js';
import { ouvrirCourriel, suggestion, nomModele } from '../courriels.js';

// Petite fête quand une maquette part chez son client
export function celebrer(ctx, c) {
  const annee = aujourdhui().slice(0, 4);
  const n = ctx.m.liste('commandes').filter(x => ['expediee', 'livree'].includes(x.statut) && String(x.expedieeLe || x.promise || x.recue).slice(0, 4) === annee).length;
  const phrases = ['Une maquette de plus dans le monde.', 'Un territoire de plus en relief.', 'Encore un client qui va changer de perspective.'];
  toast(phrases[n % phrases.length] + ' ' + n + (n === 1 ? 're' : 'e') + ' livrée en ' + annee + '.');
}

function etatVue(ctx) {
  if (!ctx.etat.commandes) ctx.etat.commandes = { q: '', statut: 'actives', segment: '' };
  return ctx.etat.commandes;
}

export function badgeStatut(id) { const s = statut(id); return `<span class="etiquette ${s.classe}">${esc(s.nom)}</span>`; }

export function promiseTexte(c) {
  if (!c.promise) return '';
  if (!estActive(c)) return esc(dateCourte(c.promise));
  const j = joursEntre(aujourdhui(), c.promise);
  if (j < 0) return `<span class="retard">${esc(dateCourte(c.promise))} · en retard</span>`;
  if (j <= 3) return `<span style="color:var(--balise)">${esc(dateCourte(c.promise))} · dans ${j} j</span>`;
  return esc(dateCourte(c.promise));
}

export function ouvrirCommande(ctx, id, prerempli = {}) {
  const m = ctx.m;
  const R = reglages(m);
  const existante = id ? m.get('commandes', id) : null;
  const recue = aujourdhui();
  const c = existante || Object.assign({
    segment: 'terre', produit: 'signature', gamme: 'Boréal', prix: 250, livraison: 'postes', fraisLivraison: R.livraison,
    recue, promise: datePromise(m, recue), responsable: ctx.moi, payee: true, plaques: 1,
  }, prerempli);
  const plaques = existante ? plaquesDe(m, existante.id) : [];
  const impr = plaques.filter(p => p.statut === 'fini').length;
  const histo = existante ? m.liste('activite').filter(a => (a.lien || '').includes(existante.id)).sort((a, b) => String(b.quand).localeCompare(String(a.quand))).slice(0, 6) : [];
  const corps = `
    ${existante ? `<p class="petit doux" style="margin:0 0 14px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">${icoSegment(c.segment)} ${esc(c.numero)} · ${impr}/${plaques.length || '—'} plaque${plaques.length > 1 ? 's' : ''} imprimée${impr > 1 ? 's' : ''}${c.wixNumero ? ' · <span class="etiquette bleu">Site Wix n° ' + esc(c.wixNumero) + '</span>' : ''}${c.tempsMin ? ' · ' + Math.round(c.tempsMin) + ' min de travail' : ''}</p>` : ''}
    ${!existante && c.soumission ? blocSoumission(c, R) : ''}
    ${existante && estActive(existante) && !existante.carteCadeau ? blocPromesse(m, existante) : ''}
    <div class="champs">
      <div class="champ"><label for="f-client">Client</label><input id="f-client" name="client" type="text" required value="${esc(c.client)}" autocomplete="off"></div>
      <div class="champ"><label for="f-courriel">Courriel</label><input id="f-courriel" name="courriel" type="email" value="${esc(c.courriel)}"></div>
      <div class="champ"><label for="f-tel">Téléphone</label><input id="f-tel" name="telephone" type="tel" value="${esc(c.telephone)}"></div>
      <div class="champ"><label for="f-lieu">Territoire</label><input id="f-lieu" name="lieu" type="text" value="${esc(c.lieu)}" placeholder="Ex. : Lac Aylmer, Terre à bois à Normandin"></div>
      <div class="champ plein"><label for="f-lien">Lien de la zone (outil client)</label><input id="f-lien" name="lien" type="url" value="${esc(c.lien)}" placeholder="https://www.georama.ca/zone?p=…">${c.soumission ? '' : '<span class="aide">Le lien se colle ensuite dans Georama Production pour faire le .3mf.</span>'}</div>
      <div class="champ"><label for="f-segment">Segment</label><select id="f-segment" name="segment">${options(SEGMENTS, c.segment)}</select></div>
      <div class="champ"><label for="f-produit">Produit</label><select id="f-produit" name="produit">${options(PRODUITS.map(p => ({ id: p.id, nom: p.nom + (p.prix ? ' · ' + p.prix + ' $' : '') })), c.produit)}</select></div>
      <div class="champ" id="bloc-plaques"${c.produit === 'mesure' ? '' : ' hidden'}><label for="f-plaques">Nombre de plaques</label><input id="f-plaques" name="plaques" type="number" min="1" max="40" value="${esc(c.plaques || 1)}"></div>
      <div class="champ"><label for="f-gamme">Gamme de couleurs</label><select id="f-gamme" name="gamme">${options(NOMS_GAMMES, c.gamme)}</select></div>
      <div class="champ"><label for="f-prix">Prix avant taxes ($)</label><input id="f-prix" name="prix" type="number" min="0" step="0.01" value="${esc(c.prix)}">${c.soumission ? '' : '<span class="aide">Cadre de bois : ajouter 30 $.</span>'}</div>
      <div class="champ"><label for="f-livraison">Livraison</label><select id="f-livraison" name="livraison">${options([{ id: 'postes', nom: 'Postes Canada (' + (c.fraisLivraison ?? R.livraison) + ' $)' }, { id: 'recuperation', nom: 'Récupération à Saint-Félicien' }], c.livraison)}</select></div>
      ${champsAdresse(c)}
      <div class="champ"><label for="f-recue">Reçue le</label><input id="f-recue" name="recue" type="date" required value="${esc(c.recue)}"></div>
      <div class="champ"><label for="f-promise">Promise le</label><input id="f-promise" name="promise" type="date" value="${esc(c.promise)}"><span class="aide">Par défaut : ${R.delaiJours} jours après la réception, au plus tard le ${esc(dateCourte(R.dernierEnvoi).replace(/\.$/, ''))} pour une commande reçue d’ici le ${esc(dateCourte(R.dateLimiteNoel).replace(/\.$/, ''))} (Noël).</span></div>
      <div class="champ"><label for="f-statut">Statut</label><select id="f-statut" name="statut">${options(STATUTS, c.statut || (demandeApprobation(c) ? 'approbation' : 'nouvelle'))}</select></div>
      <div class="champ"><label for="f-resp">Responsable</label><select id="f-resp" name="responsable">${options(ctx.membres, c.responsable)}</select></div>
      <div class="champ"><label for="f-suivi">Numéro de suivi</label><input id="f-suivi" name="suivi" type="text" value="${esc(c.suivi)}"></div>
      <div class="champ"><label for="f-acompte">Acompte reçu ($)</label><input id="f-acompte" name="acompteRecu" type="number" min="0" step="0.01" value="${esc(c.acompteRecu || '')}"><span class="aide" id="aide-solde"></span></div>
      <div class="champ" style="justify-content:flex-end"><label class="case"><input type="checkbox" name="payee"${c.payee ? ' checked' : ''}> Payée au complet</label></div>
      <div class="champ plein"><label for="f-notes">Notes</label><textarea id="f-notes" name="notes">${esc(c.notes)}</textarea></div>
    </div>
    ${histo.length ? `<div style="margin-top:18px"><p class="surtitre" style="margin-bottom:6px">Historique</p>${histo.map(a => `<div class="fil-item"><span class="initiales">${esc(initiales(a.qui))}</span><span class="grow">${esc(a.texte)}<br><span class="tres-petit doux">${esc(prenom(a.qui))} · ${esc(ilYa(a.quand))}</span></span></div>`).join('')}</div>` : ''}`;
  const pied = existante
    ? `<div class="actions"><button type="button" class="btn-2 btn-danger" data-modal-act="supprimer">Supprimer</button>
       <a class="btn-2" href="#/production/fiche/${esc(existante.id)}" data-modal-act="fiche">Fiche de production</a>
       <button type="button" class="btn-2" data-modal-act="courriel">Courriel au client</button></div>`
    : '';
  const { form } = ouvrirFenetre({
    titre: existante ? 'Commande ' + existante.numero : c.soumission ? 'Soumission acceptée' : 'Nouvelle commande',
    corps, pied, large: true,
    onAction(act) {
      if (act === 'supprimer') {
        if (!confirm('Supprimer la commande ' + existante.numero + ' ? Ses plaques sortent de la file.')) return;
        m.supprimer('commandes', existante.id);
        plaquesDe(m, existante.id).forEach(p => m.supprimer('plaques', p.id));
        toast('Commande supprimée.');
        return 'fermer';
      }
      if (act === 'fiche') return 'fermer';
      if (act === 'copier-adresse') { copierAdresse(lireAdresse(form) || (existante && existante.adresse)); return null; }
      if (act === 'courriel') { setTimeout(() => ouvrirCourriel(ctx, existante.id), 60); return 'fermer'; }
      return null;
    },
    onSubmit(d) {
      const fiche = Object.assign({}, existante || { id: uid('c'), etapes: {}, tempsMin: 0, fraisLivraison: c.fraisLivraison ?? R.livraison }, c.soumission ? { soumission: c.soumission } : {}, {
        client: d.client, courriel: d.courriel, telephone: d.telephone, lieu: d.lieu, lien: d.lien,
        segment: d.segment, produit: d.produit, plaques: d.produit === 'mesure' ? Math.max(1, Number(d.plaques) || 1) : produit(d.produit).plaques,
        gamme: d.gamme, prix: Number(d.prix) || 0, livraison: d.livraison, recue: d.recue,
        promise: d.promise || ajouterJours(d.recue, R.delaiJours), statut: d.statut, responsable: d.responsable,
        suivi: d.suivi, payee: !!d.payee, acompteRecu: Math.max(0, Number(d.acompteRecu) || 0), notes: d.notes,
      });
      // v1.18.0 : adresse d'expédition (venue de Wix ou entrée à la main ; une adresse modifiée ici devient « main »)
      const adr = lireAdresse(form);
      const avant = existante && existante.adresse;
      if (adr) fiche.adresse = avant && adresseTexte(avant) === adresseTexte(adr) ? avant : Object.assign(adr, { source: 'main' });
      else if (avant && !adresseRemplie(adr)) fiche.adresse = null;
      if (!existante) fiche.numero = prochainNumero(m, fiche);
      if (fiche.statut === 'expediee' || fiche.statut === 'livree') {
        if (!fiche.expedieeLe) fiche.expedieeLe = aujourdhui();
        fiche.etapes = Object.assign({}, fiche.etapes);
        if (!fiche.etapes.envoi) fiche.etapes.envoi = { fait: true, par: ctx.moi, le: new Date().toISOString() };
      }
      const sauvee = m.mettre('commandes', fiche, true);
      synchroniserPlaques(m, sauvee);
      if (!existante && sauvee.soumission) {
        demanderReprise(ctx, sauvee);
        if (!sauvee.payee && (agent(m).capacites || {}).facture) setTimeout(() => ouvrirFacture(ctx, sauvee.id), 300);   // v1.33.0 : la facture suit
      }
      const lien = '#/production/fiche/' + sauvee.id;
      if (!existante) journaliser(m, 'Nouvelle commande ' + sauvee.numero + ' : ' + sauvee.client + ' (' + nomSegment(sauvee.segment) + ')', lien, 'commande');
      else if (existante.statut !== sauvee.statut) journaliser(m, sauvee.numero + ' passe à « ' + statut(sauvee.statut).nom + ' »', lien, 'commande');
      m.avertir('local');
      if (existante && existante.statut !== sauvee.statut && ['expediee', 'livree'].includes(sauvee.statut)) { setTimeout(() => celebrer(ctx, sauvee), 400); }
      toast(existante ? 'Commande ' + sauvee.numero + ' enregistrée.' : 'Commande ' + sauvee.numero + ' créée. Ses plaques sont dans la file.');
    },
  });
  const prix = form.querySelector('#f-prix');
  let prixTouche = !!existante;
  prix.addEventListener('input', () => { prixTouche = true; });
  form.querySelector('#f-produit').addEventListener('change', e => {
    const p = produit(e.target.value);
    form.querySelector('#bloc-plaques').hidden = e.target.value !== 'mesure';
    if (!prixTouche && p.prix) prix.value = p.prix;
    majStatutDefaut();
  });
  const majStatutDefaut = () => {
    if (existante || c.soumission) return;   // une soumission acceptée est déjà approuvée
    const besoin = form.querySelector('#f-segment').value === 'entreprise' || form.querySelector('#f-produit').value === 'mesure';
    form.querySelector('#f-statut').value = besoin ? 'approbation' : 'nouvelle';
  };
  form.querySelector('#f-segment').addEventListener('change', majStatutDefaut);
  form.querySelector('#f-recue').addEventListener('change', e => {
    if (!existante && e.target.value) form.querySelector('#f-promise').value = datePromise(m, e.target.value);
  });
  // v1.32.0 : solde à jour pendant la saisie
  const majSolde = () => {
    const v = n => Number(form.querySelector(n).value) || 0;
    const ht = totalHT({ prix: v('#f-prix'), livraison: form.querySelector('#f-livraison').value, fraisLivraison: c.fraisLivraison ?? R.livraison });
    const t = taxesDe(ht, R.taxes), ttc = ht + t.tps + t.tvq;
    form.querySelector('#aide-solde').textContent = form.querySelector('[name=payee]').checked ? 'Payée au complet.' : 'Solde à payer : ' + argent(soldeDe({ acompteRecu: v('#f-acompte') }, ttc), 2) + ' sur ' + argent(ttc, 2) + '.';
  };
  ['#f-prix', '#f-acompte', '#f-livraison', '[name=payee]', '#f-produit'].forEach(q => ['input', 'change'].forEach(ev => form.querySelector(q).addEventListener(ev, () => setTimeout(majSolde, 0))));
  majSolde();
  const blocAdr = form.querySelector('#bloc-adresse');
  form.querySelector('#f-livraison').addEventListener('change', e => { if (blocAdr) blocAdr.hidden = e.target.value !== 'postes'; });
}

/* v1.32.0 : soumissions de Georama Production (agent 1.19, Production 5.56). « Client a accepté » ouvre la commande déjà remplie ;
   à l'enregistrement, l'ordi de la maison copie le projet de Production sous le numéro de la commande (retouches gardées). */
const po = f => (f || []).map(x => Math.round(x / 25.4 * 10) / 10).join(' × ').replace(/\./g, ',') + ' po';
function accepterSoumission(ctx, s) {
  const contact = s.organisation && s.client && s.organisation !== s.client ? 'Contact : ' + s.client : '';
  ouvrirCommande(ctx, null, {
    client: s.organisation || s.client, courriel: s.courriel, telephone: s.telephone, lieu: s.projet, lien: s.lien, segment: s.segment, gamme: s.gamme,
    produit: 'mesure', plaques: s.plaques, prix: s.prix, fraisLivraison: 0, statut: 'nouvelle', payee: false, acompteRecu: 0,
    notes: [contact, 'Soumission ' + s.numero + ' du ' + s.date + (s.formatMm ? ', maquette ' + po(s.formatMm) : '') + '.', s.delai].filter(Boolean).join('\n'),
    soumission: { dossier: s.dossier, numero: s.numero, date: s.date, total: s.total, acompte: s.acompte },
  });
}
function blocSoumission(c, R) {
  const t = taxesDe(c.prix, R.taxes), ttc = c.prix + t.tps + t.tvq, s = c.soumission;
  const manque = [['client', 'le nom du client'], ['courriel', 'le courriel'], ['telephone', 'le téléphone'], ['lieu', 'le territoire']].filter(x => !c[x[0]]).map(x => x[1]);
  return `<div class="bandeau info" style="margin:0 0 14px"><span><strong>Rempli à partir de la soumission ${esc(s.numero)}.</strong> La livraison est déjà dans le prix.${manque.length ? '<br>À compléter : ' + esc(manque.join(', ')) + '.' : ''}${
    s.acompte ? '<br>Acompte demandé : ' + argent(s.acompte, 2) + '. Entre-le plus bas quand il est reçu.' : ''}${
    Math.abs(ttc - s.total) >= 0.01 ? `<br><span class="retard">Total de la soumission : ${argent(s.total, 2)} ; total dans le hub : ${argent(ttc, 2)}. Les taxes ne sont pas réglées pareil des deux côtés.</span>` : ''}</span></div>`;
}
function demanderReprise(ctx, c) {
  ctx.m.mettre('travaux', { id: uid('w'), type: 'reprise', commande: c.id, numero: c.numero, options: { dossier: c.soumission.dossier }, demandePar: ctx.moi, demandeLe: new Date().toISOString() }, true);
}
export function etatReprise(m, c) {
  if (!c || !c.soumission) return null;
  const t = m.liste('travaux').filter(x => x.type === 'reprise' && x.commande === c.id).sort((a, b) => String(b.demandeLe).localeCompare(String(a.demandeLe)))[0];
  const r = t && (m.externes.resultats || []).find(x => x.id === t.id);
  return { statut: r ? r.statut : t ? 'attente' : 'oublie', message: r ? r.message : '' };
}
export function blocReprise(ctx, c) {
  const e = etatReprise(ctx.m, c);
  if (!e || e.statut === 'oublie') return '';                     // travail fait il y a longtemps, effacé depuis
  const txt = e.statut === 'fait' ? esc(e.message) : e.statut === 'erreur' ? `<span class="retard">${esc(e.message)}</span>`
    : 'Le projet de Production se rattache à la commande. Attends la fin avant de produire le .3mf.';
  return `<div class="bandeau${e.statut === 'fait' ? ' info' : ''}" style="margin:0 0 12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center"><span class="grow"><strong>Soumission ${esc(c.soumission.numero)}</strong> · ${txt}</span>${
    e.statut === 'erreur' ? `<button type="button" class="btn-2" data-act="reprise-refaire" data-id="${esc(c.id)}">Réessayer</button>` : ''}</div>`;
}
export function refaireReprise(ctx, id) {
  const c = ctx.m.get('commandes', id);
  if (!c || !c.soumission) return;
  demanderReprise(ctx, c); ctx.m.avertir('local'); ctx.rendre(); toast('Demande renvoyée à l’ordi de la maison.');
}
function carteSoumission(ctx, s) {
  const d = ` data-cle="${esc(cleSoumission(s))}"`, dt = x => esc(dateCourte(x));
  const qui = s.organisation || s.client;
  const etat = s.etat === 'acceptee' ? '<span class="etiquette vert">Acceptée</span>' : s.etat === 'classee' ? '<span class="etiquette gris">Classée</span>'
    : s.expiree ? '<span class="etiquette orange">Date limite passée</span>' : '<span class="etiquette bleu">En attente</span>';
  const boutons = s.etat === 'acceptee' ? `<button type="button" class="btn-2" data-act="ouvrir" data-id="${esc(s.commande.id)}">Ouvrir la commande ${esc(s.commande.numero)}</button>`
    : s.etat === 'classee' ? `<button type="button" class="btn-2" data-act="soum-classer"${d}>Remettre en attente</button>`
      : `<button type="button" class="btn" data-act="soum-accepter"${d}>Client a accepté</button><button type="button" class="btn-lien" data-act="soum-classer"${d}>Classer</button>`;
  return `<section class="carte" style="display:flex;flex-direction:column;gap:8px">
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between"><h2 style="margin:0;font-size:17px">${esc(s.projet || qui || 'Projet sans nom')}</h2>${etat}</div>
    <p class="petit" style="margin:0">${qui ? esc(qui) : '<span class="doux">Client à compléter</span>'} · <strong class="num">${argent(s.total, 2)}</strong>${s.taxes ? ' taxes incluses' : ''} · ${s.plaques} plaque${s.plaques > 1 ? 's' : ''}</p>
    <p class="petit doux" style="margin:0">${esc(s.numero)} · faite le ${dt(s.date)} · valide jusqu’au ${dt(s.valide)}${s.pret3mf ? ' · .3mf prêt' : ''}</p>
    <div class="actions" style="flex-wrap:wrap;gap:8px">${boutons}</div></section>`;
}
function vueSoumissions(ctx) {
  const l = soumissionsProduction(ctx.m), attente = l.filter(s => s.etat === 'attente'), autres = l.filter(s => s.etat !== 'attente');
  const grille = x => `<div style="display:flex;flex-direction:column;gap:16px">${x.map(s => carteSoumission(ctx, s)).join('')}</div>`;
  return `<p class="petit doux" style="margin:0 0 16px;max-width:70ch">Les soumissions faites dans Georama Production arrivent ici toutes seules. Quand le client dit oui, « Client a accepté » ouvre la commande déjà remplie, et ses retouches suivent.</p>
    ${!(agent(ctx.m).capacites || {}).reprise ? '<p class="vide">L’ordi de la maison doit avoir l’agent 1.19 et Georama Production 5.56.</p>'
    : attente.length ? grille(attente) : '<p class="vide">Aucune soumission en attente.</p>'}
    ${autres.length ? `<details class="plus" style="margin-top:20px"><summary>Acceptées et classées (${autres.length})</summary><div style="margin-top:12px">${grille(autres)}</div></details>` : ''}`;
}
const soumissionDe = (ctx, el) => soumissionsProduction(ctx.m).find(s => cleSoumission(s) === el.getAttribute('data-cle'));

/* v1.18.0 : date annoncée au client (calculée à partir de la file) et adresse d'expédition */
function blocPromesse(m, c) {
  const pr = promesseClient(m, c);
  const fin = pr.finPlanifiee ? 'fin d’impression planifiée le ' + dateCourte(pr.finPlanifiee).replace(/\.$/, '') + ', envoi prévu le ' + dateCourte(pr.envoi).replace(/\.$/, '') : 'pas encore dans la file : date promise du hub';
  return `<div class="bandeau${pr.aDecider ? '' : ' info'}" style="margin:0 0 14px"><span><strong>Date annoncée au client :</strong> ${esc(pr.texte)}${pr.noel ? ' <span class="etiquette vert">Noël</span>' : ''}<br>
    <span class="tres-petit">${esc(fin)}.${pr.aDecider ? ' <strong>À décider :</strong> ' + esc(pr.raisons.join(' ; ')) + '.' : ''}</span></span></div>`;
}
function champsAdresse(c) {
  const a = c.adresse || {};
  const ch = (k, lbl, plein, extra = '') => `<div class="champ${plein ? ' plein' : ''}"><label for="adr-${k}">${lbl}</label><input id="adr-${k}" name="adr-${k}" type="text" value="${esc(a[k] || '')}" autocomplete="off"${extra}></div>`;
  return `<fieldset class="champ plein" id="bloc-adresse"${c.livraison === 'recuperation' ? ' hidden' : ''} style="border:1px solid var(--bordure);border-radius:var(--rayon-sm);padding:10px 12px;margin:0">
    <legend class="petit" style="padding:0 6px"><strong>Adresse d’expédition</strong>${a.source === 'wix' ? ' <span class="etiquette bleu">Wix</span>' : ''}</legend>
    <div class="champs">
      ${ch('nom', 'Destinataire', false)}${ch('telephone', 'Téléphone du destinataire', false)}
      ${ch('ligne1', 'Adresse', true, ' placeholder="Ex. : 123, rue Principale"')}${ch('ligne2', 'App., bureau (optionnel)', true)}
      ${ch('ville', 'Ville', false)}${ch('province', 'Province', false, ' placeholder="QC"')}${ch('codePostal', 'Code postal', false, ' placeholder="G8K 1A1"')}
    </div>
    <div class="actions" style="margin-top:8px"><button type="button" class="btn-2" data-modal-act="copier-adresse">Copier l’adresse</button><span class="tres-petit doux">Pour l’étiquette Postes Canada.</span></div>
  </fieldset>`;
}
function lireAdresse(form) {
  if (!form || !form.querySelector('#adr-ligne1')) return null;
  const v = k => String((form.querySelector('#adr-' + k) || {}).value || '').trim();
  const a = { nom: v('nom'), ligne1: v('ligne1'), ligne2: v('ligne2'), ville: v('ville'), province: v('province').toUpperCase(), codePostal: v('codePostal').toUpperCase(), pays: 'CA', telephone: v('telephone') };
  return Object.values(a).some(x => x && x !== 'CA') ? a : null;
}
export function copierAdresse(a) {
  const t = adresseTexte(a);
  if (!t) { toast('Pas d’adresse à copier.', true); return; }
  navigator.clipboard.writeText(t).then(() => toast('Adresse copiée. Colle-la dans l’étiquette Postes Canada.'), () => toast('Copie refusée par le navigateur. Sélectionne l’adresse à la main.', true));
}
export function blocAdresse(c, act = 'copier-adresse') {
  if (!c || c.livraison === 'recuperation') return '';
  if (!adresseRemplie(c.adresse)) return `<p class="tres-petit retard" style="margin:6px 0 0">Adresse d’expédition manquante : <button type="button" class="btn-lien tres-petit" data-act="modifier" data-id="${esc(c.id)}" style="min-height:28px">l’entrer dans la commande</button></p>`;
  return `<div class="adresse-bloc" style="margin-top:6px;display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap">
    <pre class="petit" style="margin:0;font-family:inherit;white-space:pre-wrap;flex:1 1 180px">${esc(adresseTexte(c.adresse))}</pre>
    <button type="button" class="btn-2" data-act="${act}" data-id="${esc(c.id)}" style="min-height:36px">Copier l’adresse</button></div>`;
}

function filtrer(ctx) {
  const e = etatVue(ctx);
  const q = e.q.toLowerCase();
  return ctx.m.liste('commandes')
    .filter(c => e.statut === 'toutes' || (e.statut === 'actives' ? ACTIVES.includes(c.statut) : e.statut === 'courriels' ? !!suggestion(c) : c.statut === e.statut))
    .filter(c => !e.segment || c.segment === e.segment)
    .filter(c => !q || [c.numero, c.client, c.courriel, c.lieu, c.notes].some(v => String(v || '').toLowerCase().includes(q)))
    .sort((a, b) => ACTIVES.includes(a.statut) && ACTIVES.includes(b.statut)
      ? String(a.promise || '').localeCompare(String(b.promise || ''))
      : String(b.recue || '').localeCompare(String(a.recue || '')));
}

function vueCommandes(ctx) {
  const e = etatVue(ctx);
  const liste = filtrer(ctx);
  const R = reglages(ctx.m);
  const lignes = liste.map(c => {
    const ht = totalHT(c);
    const t = taxesDe(ht, R.taxes);
    return `<tr class="cliquable" data-act="ouvrir" data-id="${esc(c.id)}" tabindex="0">
      <td class="c-num" data-label="Numéro"><span style="display:inline-flex;align-items:center;gap:8px">${icoSegment(c.segment)}<strong>${esc(c.numero)}</strong></span>${c.wixNumero ? '<br><span class="tres-petit doux">Site n° ' + esc(c.wixNumero) + '</span>' : ''}</td>
      <td class="c-client" data-label="Client">${esc(c.client)}<br><span class="petit doux">${esc(c.lieu)}</span></td>
      <td class="c-seg" data-label="Segment">${esc(nomSegment(c.segment))}</td>
      <td class="petit c-format" data-label="Format">${esc(formatTexte(c))}<br><span class="doux">${esc(c.gamme)}</span></td>
      <td class="c-statut" data-label="Statut">${badgeStatut(c.statut)}${suggestion(c) ? `<br><button type="button" class="btn-lien tres-petit" data-act="courriel" data-id="${esc(c.id)}" style="min-height:28px;font-size:12px">Courriel : ${esc(nomModele(suggestion(c)))}</button>` : ''}</td>
      <td class="petit num c-recue" data-label="Reçue">${esc(dateCourte(c.recue))}</td>
      <td class="petit num c-promise" data-label="Promise">${promiseTexte(c)}</td>
      <td class="droite num c-total" data-label="Total TTC">${argent(ht + t.tps + t.tvq, 2)}${c.statut === 'approbation' ? '<br><span class="etiquette">Soumission</span>' : c.payee ? '' : `<br><span class="etiquette orange">${Number(c.acompteRecu) > 0 ? 'Solde ' + argent(soldeDe(c, ht + t.tps + t.tvq), 2) : 'À encaisser'}</span>`}</td>
      <td class="c-resp" data-label="Responsable"><span class="initiales" title="${esc(c.responsable)}">${esc(initiales(c.responsable))}</span></td>
    </tr>`;
  }).join('');
  return `
    <div class="filtres">
      <label class="sr" for="cherche-cmd">Chercher une commande</label>
      <input id="cherche-cmd" type="search" placeholder="Client, numéro, lieu" value="${esc(e.q)}" data-input="cherche">
      <label class="sr" for="filtre-statut">Statut</label>
      <select id="filtre-statut" data-chg="statut">${options([{ id: 'actives', nom: 'En cours' }, { id: 'toutes', nom: 'Toutes' }, { id: 'courriels', nom: 'Courriel à envoyer' }].concat(STATUTS), e.statut)}</select>
      <label class="sr" for="filtre-seg">Segment</label>
      <select id="filtre-seg" data-chg="segment">${options(SEGMENTS, e.segment, 'Tous les segments')}</select>
      <span class="petit doux">${liste.length} commande${liste.length > 1 ? 's' : ''}</span>
    </div>
    <div class="carte table-boite" style="padding:6px 8px">
      <table class="liste cartes-mobile"><thead><tr><th>Numéro</th><th>Client</th><th>Segment</th><th>Format</th><th>Statut</th><th>Reçue</th><th>Promise</th><th class="droite">Total TTC</th><th><span class="sr">Responsable</span></th></tr></thead>
      <tbody>${lignes || `<tr><td colspan="9" class="vide">Aucune commande ici. <button type="button" class="btn-lien" data-act="nouvelle">Ajouter une commande</button></td></tr>`}</tbody></table>
    </div>`;
}

function vueClients(ctx) {
  const groupes = new Map();
  ctx.m.liste('commandes').filter(c => c.statut !== 'annulee').forEach(c => {
    const cle = (c.courriel || c.client || '').toLowerCase();
    if (!groupes.has(cle)) groupes.set(cle, { client: c.client, courriel: c.courriel, telephone: c.telephone, n: 0, total: 0, derniere: '', segments: new Set() });
    const g = groupes.get(cle);
    g.n += 1; g.total += totalHT(c); g.segments.add(nomSegment(c.segment));
    if (String(c.recue) > g.derniere) { g.derniere = c.recue; g.client = c.client; }
    if (c.telephone) g.telephone = c.telephone;
  });
  const liste = Array.from(groupes.values()).sort((a, b) => b.derniere.localeCompare(a.derniere));
  return `<div class="carte table-boite" style="padding:6px 8px">
    <table class="liste"><thead><tr><th>Client</th><th>Courriel</th><th>Téléphone</th><th>Segments</th><th class="droite">Commandes</th><th class="droite">Total avant taxes</th><th>Dernière</th></tr></thead>
    <tbody>${liste.map(g => `<tr class="cliquable" data-act="voir-client" data-q="${esc(g.client)}" tabindex="0">
      <td><strong>${esc(g.client)}</strong></td>
      <td class="petit">${g.courriel ? `<a href="mailto:${esc(g.courriel)}">${esc(g.courriel)}</a>` : ''}</td>
      <td class="petit">${esc(g.telephone)}</td>
      <td class="petit">${esc(Array.from(g.segments).join(', '))}</td>
      <td class="droite num">${g.n}</td><td class="droite num">${argent(g.total)}</td>
      <td class="petit num">${esc(dateCourte(g.derniere))}</td></tr>`).join('') || '<tr><td colspan="7" class="vide">Les clients apparaissent ici dès la première commande.</td></tr>'}</tbody></table>
  </div>`;
}

export default {
  titre: 'Commandes',
  render(ctx) {
    const sous = ctx.route.sous;
    if (ctx.route.q && ctx.route.q.has('courriels')) { etatVue(ctx).statut = 'courriels'; history.replaceState(null, '', '#/commandes'); }
    const actives = ctx.m.liste('commandes').filter(estActive).length;
    const enAttente = soumissionsProduction(ctx.m).filter(s => s.etat === 'attente').length;
    return `<header class="entete">
        <div><p class="surtitre">Commandes et clients</p><h1 class="titre-1">${sous === 'clients' ? 'Clients' : sous === 'soumissions' ? 'Soumissions' : 'Commandes'}</h1></div>
        <div class="actions"><span class="petit doux">${actives} en cours</span><button type="button" class="btn" data-act="nouvelle">+ Nouvelle commande</button></div>
      </header>
      <nav class="onglets" aria-label="Sections">
        <a href="#/commandes"${sous !== 'clients' && sous !== 'soumissions' ? ' aria-current="page"' : ''}>Commandes</a>
        <a href="#/commandes/soumissions"${sous === 'soumissions' ? ' aria-current="page"' : ''}>Soumissions${enAttente ? `<span class="etiquette bleu" style="margin-left:8px">${enAttente}</span>` : ''}</a>
        <a href="#/commandes/clients"${sous === 'clients' ? ' aria-current="page"' : ''}>Clients</a>
      </nav>
      ${sous === 'clients' ? vueClients(ctx) : sous === 'soumissions' ? vueSoumissions(ctx) : vueCommandes(ctx)}`;
  },
  actions: {
    nouvelle: ctx => ouvrirCommande(ctx, null),
    'soum-accepter': (ctx, el) => { const s = soumissionDe(ctx, el); if (s && s.etat === 'attente') accepterSoumission(ctx, s); },
    'soum-classer': (ctx, el) => {
      const s = soumissionDe(ctx, el); if (!s) return;
      const R = reglages(ctx.m), k = cleSoumission(s), l = (R.soumissionsClassees || []).filter(x => x !== k);
      ctx.m.mettre('reglages', Object.assign({}, R, { id: 'general', soumissionsClassees: s.etat === 'classee' ? l : l.concat([k]).slice(-300) }));
      ctx.rendre(); toast(s.etat === 'classee' ? 'Soumission remise en attente.' : 'Soumission classée. Elle reste dans la liste du bas.');
    },
    ouvrir: (ctx, el, ev) => { if (ev && ev.target.closest('[data-act="courriel"]')) return; ouvrirCommande(ctx, el.getAttribute('data-id')); },
    courriel: (ctx, el, ev) => { if (ev) ev.stopPropagation(); ouvrirCourriel(ctx, el.getAttribute('data-id')); },
    'voir-client': (ctx, el) => { const e = etatVue(ctx); e.q = el.getAttribute('data-q'); e.statut = 'toutes'; ctx.aller('#/commandes'); },
  },
  changes: {
    cherche: (ctx, el) => { etatVue(ctx).q = el.value; ctx.rendre(); },
    statut: (ctx, el) => { etatVue(ctx).statut = el.value; ctx.rendre(); },
    segment: (ctx, el) => { etatVue(ctx).segment = el.value; ctx.rendre(); },
  },
  apres(ctx, racine) {
    racine.querySelectorAll('tr.cliquable').forEach(tr => tr.addEventListener('keydown', ev => { if (ev.key === 'Enter') tr.click(); }));
  },
};
export { ETAPES };
