// Aujourd'hui (v1.18.0) : ce que chaque personne a à faire aujourd'hui, sur une seule page.
// Pensé pour 2 personnes à environ 10 h par semaine : imprimante, courriels, colis, décisions de Noël, tâches du jour.
import { esc, aujourdhui, dateLongue, dateCourte, prenom, options, initiales, heures } from '../ui.js';
import {
  reglages, fileImpression, planifier, avancement, heuresRestantes, etatImprimanteDirect, estActive, aDeciderNoel,
  joursAvantNoel, joursAvantDernierEnvoi, adresseRemplie,
} from '../donnees.js';
import { bilanAccessoires } from '../accessoires.js';
import { suggestion, nomModele, ouvrirCourriel, lieuPropre } from '../courriels.js';
import { ouvrirCommande, blocAdresse, copierAdresse } from './commandes.js';
import { lancer, terminer } from './production.js';
import { tachesDuMoment, cocherTache, colonneDe, ongletsAccueil } from './taches.js';

function etatVue(ctx) {
  if (!ctx.etat.aujourdhui) ctx.etat.aujourdhui = { qui: '' };
  return ctx.etat.aujourdhui;
}
const sansPoint = d => dateCourte(d).replace(/\.$/, '');
const pour = (c, qui) => !qui || qui === 'tous' || !c.responsable || c.responsable === qui;

function carte(titre, n, corps, vide) {
  return `<section class="carte">
    <div class="carte-tete"><h2>${titre}</h2>${n ? `<span class="etiquette">${n}</span>` : ''}</div>
    ${corps || `<p class="vide">${vide}</p>`}
  </section>`;
}

function compteARebours(m) {
  const R = reglages(m);
  const jEnvoi = joursAvantDernierEnvoi(m);
  const jCmd = joursAvantNoel(m);
  const plan = planifier(m);
  if (jEnvoi < 0) return '';
  const bloc = (n, txt) => `<div style="flex:1 1 140px"><p class="chiffre num">${n}</p><p class="petit doux" style="margin:4px 0 0">${txt}</p></div>`;
  return `<section class="carte">
    <div class="carte-tete"><h2>Noël</h2><a href="#/production/planification" class="btn-lien">Planification</a></div>
    <div class="compte-rebours">
      ${bloc(jEnvoi, 'jour' + (jEnvoi > 1 ? 's' : '') + ' avant le dernier envoi (' + esc(sansPoint(R.dernierEnvoi)) + ')')}
      ${jCmd >= 0 ? bloc(jCmd, 'jour' + (jCmd > 1 ? 's' : '') + ' pour commander à temps (jusqu’au ' + esc(sansPoint(R.dateLimiteNoel)) + ' inclus)') : ''}
      ${bloc(plan.tard, 'plaque' + (plan.tard > 1 ? 's' : '') + ' qui finirai' + (plan.tard > 1 ? 'ent' : 't') + ' après le dernier envoi')}
    </div>
  </section>`;
}

function blocDecider(m) {
  const l = aDeciderNoel(m);
  if (!l.length) return '';
  return `<section class="carte" style="border-color:var(--balise)">
    <div class="carte-tete"><h2>À décider · Noël</h2><span class="etiquette orange">${l.length}</span></div>
    <p class="tres-petit doux" style="margin:0 0 6px">La confirmation de ces commandes ne part pas toute seule. Changer l’ordre de la file, écrire au client ou envoyer la confirmation à la main.</p>
    ${l.map(x => `<div class="ligne"><span class="grow"><a href="#/production/fiche/${esc(x.c.id)}"><strong>${esc(x.c.numero)}</strong></a> · ${esc(x.c.client)}<br><span class="tres-petit retard">${esc(x.pr.raisons.join(' ; '))}</span></span>
      ${x.confirmee ? '<span class="tres-petit doux">Confirmation déjà envoyée</span>' : `<button type="button" class="btn-2" data-act="courriel" data-id="${esc(x.c.id)}" data-modele="confirmation">Voir la confirmation</button>`}</div>`).join('')}
  </section>`;
}

function blocImprimante(ctx, qui) {
  const m = ctx.m;
  const R = reglages(m);
  const cmds = new Map(m.liste('commandes').map(c => [c.id, c]));
  const file = fileImpression(m);
  const lignes = [];
  R.imprimantes.filter(i => i.active).forEach(i => {
    const p = file.find(x => x.statut === 'imp' && x.imprimante === i.id);
    const live = etatImprimanteDirect(m, i.id);
    const nom = esc(i.nom.replace('Bambu Lab ', ''));
    if (p) {
      const c = cmds.get(p.commande);
      const fini = (live && live.etat === 'FINISH') || avancement(p) >= 0.99;
      if (fini) lignes.push(`<div class="ligne"><span class="grow"><strong>Retirer la plaque ${p.n}/${p.total}</strong> de ${esc(c.numero)} (${nom})<br><span class="tres-petit doux">${esc(lieuPropre(c) || c.client)}</span></span>
        <button type="button" class="btn" data-act="terminer" data-id="${esc(p.id)}">Plaque retirée</button></div>`);
      else lignes.push(`<div class="ligne"><span class="grow">${nom} imprime ${esc(c.numero)} · plaque ${p.n}/${p.total}<br><span class="tres-petit doux">Reste environ ${heures(live && live.resteMin != null ? live.resteMin / 60 : heuresRestantes(p))}</span></span></div>`);
      return;
    }
    const prete = x => x.statut === 'prete' && !x.accessoires;   // v1.34.0 : les accessoires s'impriment pièce par pièce (fiche)
    const prochaine = file.find(x => prete(x) && pour(cmds.get(x.commande), qui)) || (qui && qui !== 'tous' ? null : file.find(prete));
    if (prochaine) {
      const c = cmds.get(prochaine.commande);
      lignes.push(`<div class="ligne"><span class="grow"><strong>Lancer ${esc(c.numero)}</strong> · plaque ${prochaine.n}/${prochaine.total} sur la ${nom}<br><span class="tres-petit doux">Gamme ${esc(c.gamme || '')} · ${esc(lieuPropre(c) || c.client)}</span></span>
        <button type="button" class="btn" data-act="lancer" data-id="${esc(prochaine.id)}" data-imp="${esc(i.id)}">Lancer</button></div>`);
    } else lignes.push(`<div class="ligne"><span class="grow">${nom} libre : aucune plaque prête.</span></div>`);
  });
  file.filter(p => p.accessoires && p.statut !== 'fini' && pour(cmds.get(p.commande), qui)).forEach(p => {
    const c = cmds.get(p.commande), b = bilanAccessoires(c);
    lignes.push(`<div class="ligne"><span class="grow"><strong>${esc(c.numero)}</strong> · ${b.total - b.faites} accessoire${b.total - b.faites > 1 ? 's' : ''} à imprimer<br><span class="tres-petit doux">${esc(c.client)}</span></span><a class="btn-2" href="#/production/fiche/${esc(c.id)}">Voir les pièces</a></div>`);
  });
  const a3mf = file.filter(p => p.statut === 'a3mf' && pour(cmds.get(p.commande), qui));
  const nCmd = new Set(a3mf.map(p => p.commande)).size;
  if (a3mf.length) lignes.push(`<div class="ligne"><span class="grow">${a3mf.length} plaque${a3mf.length > 1 ? 's' : ''} attend${a3mf.length > 1 ? 'ent' : ''} son .3mf (${nCmd} commande${nCmd > 1 ? 's' : ''})</span><a class="btn-lien" href="#/production">File d’impression</a></div>`);
  return carte('Imprimante', '', lignes.join(''), 'Rien à faire sur l’imprimante.');
}

function blocCourriels(m, qui) {
  const l = m.liste('commandes').filter(c => pour(c, qui) && suggestion(c));
  return carte('Courriels à envoyer', l.length, l.slice(0, 8).map(c => `<div class="ligne"><span class="grow"><strong>${esc(nomModele(suggestion(c)))}</strong> à ${esc(c.client)}<br><span class="tres-petit doux">${esc(c.numero)}</span></span>
    <button type="button" class="btn-2" data-act="courriel" data-id="${esc(c.id)}" data-modele="${esc(suggestion(c))}">Préparer</button></div>`).join('')
    + (l.length > 8 ? `<p class="tres-petit doux"><a href="#/commandes?courriels">Et ${l.length - 8} autres</a></p>` : ''), 'Aucun courriel client à envoyer.');
}

function blocColis(m, qui) {
  const l = m.liste('commandes').filter(c => estActive(c) && c.statut === 'finition' && !(c.etapes || {}).envoi && pour(c, qui))
    .sort((a, b) => String(a.promise || '9').localeCompare(String(b.promise || '9')));
  const html = l.map(c => c.livraison === 'recuperation'
    ? `<div class="ligne"><span class="grow"><strong>${esc(c.numero)}</strong> · ${esc(c.client)} <span class="etiquette">Récupération</span><br><span class="tres-petit doux">Aviser le client qu’elle est prête, puis la remettre à Saint-Félicien.</span></span><a class="btn-2" href="#/production/fiche/${esc(c.id)}">Fiche</a></div>`
    : `<div class="ligne" style="align-items:flex-start"><span class="grow"><strong>${esc(c.numero)}</strong> · ${esc(c.client)} <span class="tres-petit doux">promise ${esc(sansPoint(c.promise))}</span>${blocAdresse(c)}</span><a class="btn-2" href="#/production/fiche/${esc(c.id)}">Fiche</a></div>`).join('');
  const sansAdr = l.filter(c => c.livraison !== 'recuperation' && !adresseRemplie(c.adresse)).length;
  return carte('Colis à expédier', l.length, html + (sansAdr ? `<p class="tres-petit retard" style="margin:8px 0 0">${sansAdr} sans adresse.</p>` : ''), 'Aucun colis à préparer.');
}

function blocTaches(ctx, qui) {
  const auj = aujourdhui();
  const l = tachesDuMoment(ctx.m).filter(t => (!qui || qui === 'tous' || !t.qui || t.qui === qui || t.qui === 'Les deux')
    && (colonneDe(t) === 'decisions' || (t.echeance && t.echeance <= auj)));
  return carte('Tâches du jour', l.length, l.map(t => `<div class="ligne">
      <input type="checkbox" id="aj-${esc(t.id)}" data-chg="tache" data-id="${esc(t.id)}" aria-label="Marquer comme faite">
      <a href="#/taches/carte/${esc(t.id)}" class="grow" style="color:inherit;text-decoration:none">${colonneDe(t) === 'decisions' ? '<span class="etiquette orange" style="font-size:11px;padding:0 8px;margin-right:6px">Décision</span>' : ''}${esc(t.titre)}${t.echeance && t.echeance < auj ? ' <span class="tres-petit retard">en retard</span>' : ''}</a>
      ${t.qui ? `<span class="initiales" title="${esc(t.qui)}">${esc(t.qui === 'Les deux' ? '2' : initiales(t.qui))}</span>` : ''}</div>`).join(''), 'Aucune tâche pour aujourd’hui.');
}

export default {
  titre: 'Aujourd’hui',
  render(ctx) {
    const e = etatVue(ctx);
    const qui = e.qui || ctx.moi;
    const opts = ctx.membres.map(n => ({ id: n, nom: prenom(n) })).concat([{ id: 'tous', nom: 'Les deux' }]);
    return `${ongletsAccueil('aujourdhui')}
      <header class="entete">
        <div><p class="surtitre">${esc(dateLongue(aujourdhui()))}</p><h1 class="titre-1">Aujourd’hui${qui === 'tous' ? '' : ' pour ' + esc(prenom(qui))}</h1>
          <p class="petit doux" style="margin:6px 0 0">Ce qui compte aujourd’hui, dans l’ordre : décisions, imprimante, colis, courriels, tâches.</p></div>
        <div class="actions"><label class="sr" for="aj-qui">Pour qui</label><select id="aj-qui" data-chg="aj-qui">${options(opts, qui)}</select></div>
      </header>
      ${blocDecider(ctx.m)}
      <div class="g2">
        ${blocImprimante(ctx, qui)}
        ${blocColis(ctx.m, qui)}
        ${blocCourriels(ctx.m, qui)}
        ${blocTaches(ctx, qui)}
      </div>
      ${compteARebours(ctx.m)}`;
  },
  actions: {
    lancer: (ctx, el) => lancer(ctx, el.getAttribute('data-id'), el.getAttribute('data-imp')),
    terminer: (ctx, el) => terminer(ctx, el.getAttribute('data-id')),
    courriel: (ctx, el) => ouvrirCourriel(ctx, el.getAttribute('data-id'), el.getAttribute('data-modele') || undefined),
    modifier: (ctx, el) => ouvrirCommande(ctx, el.getAttribute('data-id')),
    'copier-adresse': (ctx, el) => { const c = ctx.m.get('commandes', el.getAttribute('data-id')); if (c) copierAdresse(c.adresse); },
  },
  changes: {
    'aj-qui': (ctx, el) => { etatVue(ctx).qui = el.value; ctx.rendre(); },
    tache: (ctx, el) => cocherTache(ctx, el.getAttribute('data-id'), el.checked),
  },
};
