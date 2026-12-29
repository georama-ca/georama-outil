// Module Production : file d'impression, fiche de production, planification, filament.
import { blocValider, actionsVerif, changerVerif, etatVerif, lienEtapeVerif } from '../verifier.js';
import { activerAlertes, couperSonnerie, sonnerieActive, notificationsPermises } from '../alertes-tranchage.js';
import { esc, dateCourte, dateHeure, heures, nombre, aujourdhui, joursEntre, initiales, prenom, toast, ico, versDate, isoJour, ilYa, uid, ouvrirFenetre } from '../ui.js';
import {
  reglages, fileImpression, plaquesDe, avancement, heuresRestantes, planifier, nomSegment, formatTexte,
  STATUTS_PLAQUE, ETAPES, noteEtape, GAMMES, COULEURS, NOMS_GAMMES, estActive, ACTIVES, demandeApprobation,
  journaliser, agent, etatImprimanteDirect, travauxDe, dossierCommande, icoSegment,
  COULEURS_BASIC, amsDirect, controleAms, promesseClient,
  nbPlaques, heuresPlaque, etapesDe, nomPlaque, synchroniserPlaques,
} from '../donnees.js';
import { ouvrirCommande, badgeStatut, promiseTexte, celebrer, blocAdresse, copierAdresse, blocReprise, refaireReprise } from './commandes.js';
import { carteCourriels, ouvrirCourriel, lieuPropre } from '../courriels.js';
import { blocFacture, ouvrirFacture, noterPaiement } from '../facture.js';
import { vueRegles, chargerRegles } from '../regles-impression.js';
import { estAccessoires, accessoiresDe, piecesDe, piecesCommande, bilanAccessoires, avecFaits, DOSSIER_GABARITS, PROJET_GABARITS } from '../accessoires.js';
import { carteEncadrement, cadreDe, calculer as calculerCadre, resumeTexte as resumeCadre, valeurChamp as valeurCadre, optionsCadre } from '../encadrement.js';

const UNITES = { A: 'AMS 2 Pro · A', B: 'AMS 2 Pro · B', HT: 'AMS HT' };

function etatVue(ctx) {
  if (!ctx.etat.prod) ctx.etat.prod = { filtre: 'afaire', simH3C: false, hpj: null, extra: 0, gamme: '', fente: '' };
  return ctx.etat.prod;
}
function pastilles(gamme, taille = 14) {
  return `<span class="pastilles" title="Gamme ${esc(gamme)}">${(GAMMES[gamme] || []).map(c => `<span class="pastille" style="width:${taille}px;height:${taille}px;background:${COULEURS[c].hex}"></span>`).join('')}</span>`;
}
function commandesMap(m) { return new Map(m.liste('commandes').map(c => [c.id, c])); }
/* 1.13 : AMS en direct (agent 1.7) */
function nomCoul(cle, hex) { return cle && COULEURS[cle] ? COULEURS[cle].nom : (hex || 'inconnue'); }
function bandeAms(ams) {
  return `<div class="ams-direct">${ams.map(f => `<span class="ams-fente" title="${esc(f.fente)} : ${esc(f.vide ? 'vide' : nomCoul(f.cleCouleur, f.couleur) + (f.type ? ' · ' + f.type : ''))}">
    <span class="bobine" style="width:22px;height:22px;background:${f.vide ? 'transparent' : esc(f.couleur || '#ccc')};${f.vide ? 'border-style:dashed' : ''}"></span>
    <span class="tres-petit doux">${esc(f.fente.replace('AMS ', ''))}</span></span>`).join('')}</div>`;
}
function avisAms(k, numero) {
  if (!k || !k.connu) return '';
  if (k.ok) return `<p class="tres-petit vert-t" style="margin:6px 0 0;font-weight:600">AMS prêt : les ${k.voulues.length} couleurs de ${esc(numero)} sont chargées.</p>`;
  const manque = k.manque.map(v => `<strong>${esc(nomCoul(v.cle, v.hex))}</strong>${v.pieces.length ? ' (' + esc(v.pieces.join(', ')) + ')' : ''}`).join(', ');
  const place = k.vides.length ? 'Fente libre : ' + esc(k.vides.map(f => f.fente).join(', ')) + '.'
    : k.inutiles.length ? 'Pas utilisées par cette commande : ' + k.inutiles.map(f => esc(nomCoul(f.cleCouleur, f.couleur)) + ' (' + esc(f.fente) + ')').join(', ') + '.' : '';
  return `<div class="bandeau" style="margin-top:8px"><strong class="o">Avant de lancer ${esc(numero)}.</strong><span>Il manque dans l\u2019AMS : ${manque}. ${place}</span></div>`;
}
function imprimantesActives(R) { return R.imprimantes.filter(i => i.active); }
// v1.28.0 : imprimante pour laquelle Production prépare et tranche le .3mf (H2C ou H3C). Gardée sur la commande,
// pour que le .3mf relancé après la mesure du cadre parte vers la même imprimante.
function imprimanteDe(R, c) {
  const actives = imprimantesActives(R);
  return (actives.find(i => i.id === (c && c.imprimante)) || actives[0] || { id: 'h2c' }).id;
}
function plaqueSur(m, idImp) { return fileImpression(m).find(p => p.statut === 'imp' && p.imprimante === idImp); }

/* ---------- Actions communes ---------- */
function marquerEtape(m, c, id, fait, qui) {
  const etapes = Object.assign({}, c.etapes || {});
  if (fait) etapes[id] = { fait: true, par: qui, le: new Date().toISOString() };
  else delete etapes[id];
  return m.modifier('commandes', c.id, { etapes }, true);
}
function apresChangementPlaques(ctx, idCommande) {
  const m = ctx.m;
  let c = m.get('commandes', idCommande);
  if (!c) return;
  const pl = plaquesDe(m, c.id);
  if (pl.some(p => !p.accessoires) && pl.every(p => p.statut !== 'a3mf') && !(c.etapes || {})['3mf']) {
    c = marquerEtape(m, c, '3mf', true, ctx.moi);
    journaliser(m, c.numero + ' : .3mf prêt, les plaques peuvent partir', '#/production/fiche/' + c.id, 'production');
  }
  const toutes = pl.length && pl.every(p => p.statut === 'fini');
  if (toutes && !(c.etapes || {}).impression) {
    c = marquerEtape(m, c, 'impression', true, ctx.moi);
    if (c.statut === 'production' || c.statut === 'nouvelle') c = m.modifier('commandes', c.id, { statut: 'finition' }, true);
    journaliser(m, c.numero + (estAccessoires(c) ? ' : toutes les pièces sont imprimées' : ' : toutes les plaques sont imprimées'), '#/production/fiche/' + c.id, 'production');
    toast(c.numero + (estAccessoires(c) ? ' : toutes les pièces sont imprimées' : ' : toutes les plaques sont imprimées') + '. Place à la finition.');
  } else if (!toutes && (c.etapes || {}).impression) {
    c = marquerEtape(m, c, 'impression', false, ctx.moi);
  }
  if (pl.some(p => p.statut === 'imp' || p.statut === 'fini') && c.statut === 'nouvelle') m.modifier('commandes', c.id, { statut: 'production' }, true);
}
// v1.34.0 : accessoires. La ligne de la file suit le compte des pièces cochées dans la fiche.
function majAccessoires(ctx, c, accessoires) {
  const m = ctx.m;
  c = m.modifier('commandes', c.id, { accessoires }, true);
  const b = bilanAccessoires(c), p = plaquesDe(m, c.id).find(x => x.accessoires);
  if (p) {
    const fini = b.total > 0 && b.faites >= b.total;
    if (fini && p.statut !== 'fini') m.modifier('plaques', p.id, { statut: 'fini', finLe: new Date().toISOString() }, true);
    else if (!fini && p.statut === 'fini') m.modifier('plaques', p.id, { statut: 'prete', finLe: null }, true);
  }
  synchroniserPlaques(m, c);
  if (b.faites && c.statut === 'nouvelle') m.modifier('commandes', c.id, { statut: 'production' }, true);
  apresChangementPlaques(ctx, c.id);
  c = m.get('commandes', c.id);
  if (b.faites < b.total && c.statut === 'finition') m.modifier('commandes', c.id, { statut: 'production' }, true);
  m.avertir('local');
  ctx.rendre();
}
function carteAccessoires(c) {
  if (!accessoiresDe(c).length) return estAccessoires(c) ? '<div class="bandeau" style="margin:0"><span>Aucun accessoire dans la liste : écris les pièces à imprimer dans les notes de la commande.</span></div>' : '';
  const b = bilanAccessoires(c), pct = b.total ? Math.round(b.faites / b.total * 100) : 0;
  const gab = piecesCommande(c).some(p => p.fichier);
  const lignes = accessoiresDe(c).map(a => {
    const q = a.quantite || 1;
    return `<div class="etape" style="display:block">
      <strong>${q > 1 ? q + ' × ' : ''}${esc(a.options.join(' · ') || a.nom)}</strong> <span class="petit doux">${esc(a.options.length ? a.nom : '')}${a.texte ? ' · texte : « ' + esc(a.texte) + ' »' : ''}</span>
      ${a.quantite ? '' : '<span class="etiquette orange">Quantité à venir de Wix</span>'}
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">${piecesDe(a).map(p => {
        const n = Math.min(q, Number((a.faits || {})[p.cle]) || 0);
        const d = ` data-article="${esc(a.id)}" data-cle="${esc(p.cle)}"`;
        return `<span class="etiquette ${n >= q ? 'vert' : 'gris'}" style="display:inline-flex;align-items:center;gap:6px;padding:4px 6px 4px 10px" title="${esc(p.fichier)}">
          <span>${esc(p.nom)}${p.plateau ? ' <span class="doux">· plateau ' + p.plateau + '</span>' : ''}</span>
          ${q === 1 ? `<input type="checkbox" data-chg="piece"${d} aria-label="${esc(p.nom)} imprimée"${n ? ' checked' : ''} style="width:22px;height:22px;margin:0">`
            : `<button type="button" class="btn-ico" data-act="piece-moins"${d} aria-label="Une de moins"${n ? '' : ' disabled'}>−</button><strong class="num">${n}/${q}</strong><button type="button" class="btn-ico" data-act="piece-plus"${d} aria-label="Une de plus"${n < q ? '' : ' disabled'}>+</button>`}
        </span>`;
      }).join('')}</div></div>`;
  }).join('');
  return `<section class="carte" id="accessoires">
    <div class="carte-tete"><h2>Accessoires à imprimer</h2><span class="petit"><strong class="num">${b.faites}/${b.total}</strong> pièces${b.faites < b.total ? ' · reste environ ' + heures(b.heures) : ''}</span></div>
    <div class="barre" style="margin-bottom:8px"><span style="width:${pct}%"></span></div>
    ${gab ? `<p class="petit doux" style="margin:0 0 8px">Dans Bambu Studio, ouvre le projet des 28 gabarits (H2C, un par plateau) et imprime les plateaux indiqués.
      <button type="button" class="btn-lien" data-act="chemin-gabarits">Copier le chemin du projet</button></p>` : ''}
    ${lignes}
    ${b.faites < b.total ? '<div class="actions" style="margin-top:10px"><button type="button" class="btn-2" data-act="pieces-toutes">Tout est imprimé</button></div>' : ''}
  </section>`;
}
export function lancer(ctx, idPlaque, idImp) {
  const m = ctx.m;
  const R = reglages(m);
  const p = m.get('plaques', idPlaque);
  const c = m.get('commandes', p.commande);
  // v1.28.0 : le .3mf est tranché pour une imprimante précise : on lance sur celle-là
  const prevue = c && c.imprimante && imprimantesActives(R).length > 1 ? imprimanteDe(R, c) : null;
  if (!idImp && prevue && plaqueSur(m, prevue)) {
    toast('Le .3mf de ' + c.numero + ' est tranché pour la ' + (R.imprimantes.find(i => i.id === prevue) || { nom: prevue }).nom.replace('Bambu Lab ', '') + ', qui est occupée.', true);
    return;
  }
  const imp = idImp || prevue || (imprimantesActives(R).find(i => !plaqueSur(m, i.id)) || {}).id;
  if (!imp) { toast('Toutes les imprimantes sont occupées.', true); return; }
  if (c && c.statut === 'approbation') { if (!confirm(c.numero + ' attend encore l’approbation du client. Lancer quand même ?')) return; }
  m.modifier('plaques', p.id, { statut: 'imp', imprimante: imp, debut: new Date().toISOString(), par: ctx.moi }, true);
  apresChangementPlaques(ctx, p.commande);
  const nomImp = (R.imprimantes.find(i => i.id === imp) || { nom: imp }).nom.replace('Bambu Lab ', '');
  if (c) journaliser(m, c.numero + ' : plaque ' + p.n + '/' + p.total + ' lancée sur la ' + nomImp, '#/production/fiche/' + c.id, 'production');
  m.avertir('local');
  toast('Plaque ' + p.n + '/' + p.total + ' lancée sur la ' + (R.imprimantes.find(i => i.id === imp) || {}).nom.replace('Bambu Lab ', '') + '.');
}
export function terminer(ctx, idPlaque) {
  const m = ctx.m;
  const p = m.get('plaques', idPlaque);
  if (p.accessoires) { const c = m.get('commandes', p.commande); majAccessoires(ctx, c, avecFaits(c, null, null, Infinity)); return; }
  const h = p.debut ? Math.max(0.5, (Date.now() - new Date(p.debut).getTime()) / 3600000) : null;
  m.modifier('plaques', p.id, { statut: 'fini', finLe: new Date().toISOString(), heuresReelles: h ? Math.round(h * 10) / 10 : null }, true);
  const c = m.get('commandes', p.commande);
  if (c && p.total > 1) journaliser(m, c.numero + ' : plaque ' + p.n + '/' + p.total + ' imprimée' + (h ? ' en ' + heures(h) : ''), '#/production/fiche/' + c.id, 'production');
  apresChangementPlaques(ctx, p.commande);
  m.avertir('local');
}
function changerStatutPlaque(ctx, idPlaque, statut) {
  const m = ctx.m;
  const p = m.get('plaques', idPlaque);
  const patch = { statut };
  if (statut !== 'imp') { patch.debut = null; patch.imprimante = null; }
  m.modifier('plaques', p.id, patch, true);
  apresChangementPlaques(ctx, p.commande);
  m.avertir('local');
}

/* ---------- Ordi de la maison ---------- */
export function carteAgent(ctx) {
  const a = agent(ctx.m);
  if (!a.installe) {
    return `<section class="carte agent-carte"><span class="ico-maison">${ico('maison')}</span>
      <div style="flex:1 1 300px"><strong>Ordi de la maison</strong> <span class="etiquette gris">Pas encore installé</span>
      <p class="petit doux" style="margin:4px 0 0">Un PC toujours allumé peut faire les rendus 3D, lancer Georama Production, lire l'imprimante en direct et importer les commandes du site.</p></div>
      <a class="btn-2" href="#/parametres">Comment l'installer</a></section>`;
  }
  const cap = a.capacites || {};
  const puce = (ok, nom) => `<span class="etiquette ${ok ? 'vert' : 'gris'}">${ok ? '' : 'À brancher · '}${nom}</span>`;
  // v1.13.2 : un autre ordi que celui de la maison fait tourner un agent (ex. vieux raccourci de démarrage)
  const officiel = String((ctx.m.liste('reglages')[0] || {}).ordiMaison || '');
  // Vieil agent (avant 1.7.3) encore actif sur un autre ordi : il écrit agent.json
  const vieux = (ctx.m.externes.agentAncien || [])[0];
  const autre = [vieux, a].find(x => x && x.machine && officiel && x.machine.toLowerCase() !== officiel.toLowerCase() && (Date.now() - new Date(x.vu).getTime()) < 15 * 60000);
  const alerte = autre ? `<div class="bandeau" style="flex-basis:100%;margin-top:10px"><span><strong>${esc(autre.machine)} fait encore tourner un vieil agent (sans effet sur le hub), mais l'ordi de la maison est ${esc(officiel)}.</strong> Pour l'arrêter pour de bon, sur ${esc(autre.machine)} : double-clic sur « Arreter agent.bat » (Téléchargements › Agent-Georama), puis Windows + R, « shell:startup », et supprimer le raccourci de l'agent.</span></div>` : '';
  return `<section class="carte agent-carte" style="flex-wrap:wrap">${alerte}<span class="ico-maison">${ico('maison')}</span>
    <div style="flex:1 1 300px"><strong>${esc(a.nom || 'Ordi de la maison')}</strong> ${a.enLigne ? '<span class="etiquette vert">En ligne</span>' : a.occupe ? '<span class="etiquette">Occupé</span>' : '<span class="etiquette orange">Hors ligne</span>'}
      <p class="petit doux" style="margin:4px 0 0">${esc(a.machine || '')} · vu ${esc(ilYa(a.vu))}${a.travail ? ' · <span class="vert-t">' + esc(a.travail) + '</span>' : ' · en attente de travail'}</p></div>
    <div class="actions">${puce(cap.rendu, 'Rendus 3D')}${puce(cap['3mf'], 'Georama Production')}${puce(cap.imprimantes, 'Imprimante en direct')}${puce(cap.wix, 'Commandes du site')}</div>
    <div class="actions" style="flex-basis:100%;margin-top:8px;align-items:center">
      <span class="petit doux">Fin d’un tranchage : ${sonnerieActive() ? 'son' : 'son coupé'}${notificationsPermises() ? ' + notification Windows' : ''} + message.${(String(a.version || '0').split('.').map(Number)[0] === 1 && (String(a.version || '0').split('.').map(Number)[1] || 0) < 10) ? ' (demande l’agent 1.10 : à mettre à jour)' : ''}</span>
      ${sonnerieActive() && notificationsPermises() ? '<button type="button" class="btn-lien" data-act="alertes-tester">Tester le son</button><button type="button" class="btn-lien" data-act="alertes-couper">Couper le son</button>' : '<button type="button" class="btn-2" data-act="alertes-activer">Me prévenir quand un tranchage finit</button>'}
    </div>
  </section>`;
}

/* ---------- File d'impression ---------- */
function vueFile(ctx) {
  const m = ctx.m;
  const R = reglages(m);
  const e = etatVue(ctx);
  const cmds = commandesMap(m);
  const toutes = fileImpression(m);
  const aFaire = toutes.filter(p => p.statut !== 'fini');
  const plan = planifier(m);
  const nb3mf = aFaire.filter(p => p.statut === 'a3mf').length;
  const libres = imprimantesActives(R).filter(i => !plaqueSur(m, i.id));

  const cartesImp = imprimantesActives(R).map(i => {
    const p = plaqueSur(m, i.id);
    const live = etatImprimanteDirect(m, i.id);
    if (!p) {
      if (live && live.etat === 'RUNNING') {
        return `<section class="carte" style="flex:1 1 340px">
          <div class="carte-tete"><h2 style="display:flex;align-items:center;gap:10px"><span class="pastille-etat"></span>${esc(i.nom)}</h2><span class="etiquette vert">Imprime · ${live.pct || 0} %</span></div>
          <p class="petit" style="margin:0 0 6px">L'imprimante imprime <strong>${esc(live.fichier || 'un fichier')}</strong>, lancé hors du hub.</p>
          <p class="tres-petit doux" style="margin:0">En direct de l'imprimante · reste ${heures((live.resteMin || 0) / 60)}</p>
        </section>`;
      }
      const prochaine = aFaire.find(x => x.statut === 'prete' && !x.accessoires);
      const accessoires = aFaire.find(x => x.accessoires), ac = accessoires && cmds.get(accessoires.commande);
      const pc = prochaine && cmds.get(prochaine.commande);
      const amsL = amsDirect(m, i.id);
      return `<section class="carte" style="flex:1 1 340px">
        <div class="carte-tete"><h2 style="display:flex;align-items:center;gap:10px"><span class="pastille-etat attente"></span>${esc(i.nom)}</h2><span class="etiquette bleu">Libre</span></div>
        <p class="doux petit" style="margin:0 0 12px">Plateau vide.</p>
        ${amsL ? bandeAms(amsL) : ''}
        ${prochaine ? `<button type="button" class="btn" data-act="lancer" data-id="${esc(prochaine.id)}" data-imp="${esc(i.id)}">Lancer ${esc(pc.numero)} · ${nomPlaque(prochaine)}</button>
          ${avisAms(controleAms(m, pc, i.id), pc.numero)}`
          : `<p class="petit doux" style="margin:0">Aucune plaque prête. ${nb3mf ? nb3mf + ' .3mf à produire.' : ''}</p>`}
        ${ac ? `<p class="petit" style="margin:10px 0 0"><a href="#/production/fiche/${esc(ac.id)}">Accessoires de ${esc(ac.numero)}</a> : ${bilanAccessoires(ac).total - bilanAccessoires(ac).faites} pièces à imprimer</p>` : ''}
      </section>`;
    }
    const c = cmds.get(p.commande);
    const direct = live && ['RUNNING', 'PAUSE', 'FINISH', 'FAILED', 'PREPARE'].includes(live.etat);
    const a = direct ? Math.round(Number(live.pct) || 0) : Math.round(avancement(p) * 100);
    const fin = direct && live.resteMin != null ? new Date(Date.now() + live.resteMin * 60000) : new Date(new Date(p.debut).getTime() + heuresPlaque(p, R) * 3600000);
    const reste = direct && live.resteMin != null ? live.resteMin / 60 : heuresRestantes(p);
    const alerte = direct && live.etat === 'FINISH' ? '<div class="bandeau vert" style="margin-top:12px"><strong class="o">Terminé.</strong><span>L\u2019imprimante a fini cette plaque. Retire-la et clique « Plaque terminée ».</span></div>'
      : direct && live.etat === 'FAILED' ? '<div class="bandeau" style="margin-top:12px"><strong class="o">Échec signalé.</strong><span>L\u2019imprimante signale un problème. Va voir sur place.</span></div>'
        : direct && live.etat === 'PAUSE' ? '<div class="bandeau" style="margin-top:12px"><strong class="o">En pause.</strong><span>L\u2019impression attend (changement de filament ou pause manuelle).</span></div>' : '';
    return `<section class="carte" style="flex:1 1 340px">
      <div class="carte-tete"><h2 style="display:flex;align-items:center;gap:10px"><span class="pastille-etat"></span>${esc(i.nom)}</h2><span class="etiquette vert">Imprime</span></div>
      <div class="imprimante">
        <div class="anneau" style="background:conic-gradient(var(--accent) 0 ${a}%, var(--bordure) ${a}% 100%)"><div><strong class="num" style="font-size:26px;line-height:30px">${a}&nbsp;%</strong><span class="tres-petit doux">plaque ${p.n}/${p.total}</span></div></div>
        <div style="flex:1 1 180px;display:flex;flex-direction:column;gap:4px">
          <strong style="font-size:17px">${esc(c.numero)}</strong>
          <span class="petit doux">${esc(c.lieu || c.client)}</span>
          <span class="petit">Reste ${direct ? '' : 'environ '}${heures(reste)} · fin ${esc(dateHeure(fin.toISOString()))}</span>
          ${direct && live.couches ? `<span class="tres-petit doux">Couche ${nombre(live.couche)} sur ${nombre(live.couches)}${live.buse ? ' · buse ' + Math.round(live.buse) + ' °C' : ''}</span>` : ''}
          <span>${pastilles(c.gamme)} <span class="tres-petit doux">${esc(c.gamme)}</span></span>
        </div>
      </div>
      <div class="actions" style="margin-top:14px">
        <button type="button" class="btn" data-act="terminer" data-id="${esc(p.id)}">Plaque terminée</button>
        <button type="button" class="btn-2" data-act="statut-plaque" data-statut="prete" data-id="${esc(p.id)}">Annuler l'impression</button>
      </div>
      ${alerte}
      ${(() => { const a2 = amsDirect(m, i.id); return a2 ? '<div style="margin-top:12px">' + bandeAms(a2) + '</div>' : ''; })()}
      <p class="tres-petit doux" style="margin:10px 0 0">${direct ? '<span class="vert-t">En direct de l\u2019imprimante</span> (par l\u2019ordi de la maison).' : 'Avancement estimé à partir de l\u2019heure de départ (' + esc(dateHeure(p.debut)) + ').'}</p>
    </section>`;
  }).join('');

  const visibles = toutes.filter(p => e.filtre === 'toutes' || (e.filtre === 'afaire' ? p.statut !== 'fini' : p.statut === 'fini'));
  const lignes = visibles.map(p => {
    const c = cmds.get(p.commande);
    const idx = toutes.indexOf(p);
    const st = STATUTS_PLAQUE[p.statut];
    let bouton = '';
    if (p.accessoires && p.statut !== 'fini') bouton = `<a class="btn-2" href="#/production/fiche/${esc(c.id)}">Voir les pièces</a>`;
    else if (p.accessoires) bouton = '';
    else if (p.statut === 'a3mf') bouton = `<button type="button" class="btn-2" data-act="statut-plaque" data-statut="prete" data-id="${esc(p.id)}">Le .3mf est fait</button>`;
    else if (p.statut === 'prete') {
      bouton = libres.length ? `<button type="button" class="btn" data-act="lancer" data-id="${esc(p.id)}">Lancer</button>` : '<span class="tres-petit doux">Imprimante occupée</span>';
      const k = controleAms(m, c, (libres[0] || {}).id || 'h2c');
      if (k.connu && !k.ok) bouton += `<span class="etiquette orange" style="margin-left:6px" title="Il manque : ${esc(k.manque.map(v => nomCoul(v.cle, v.hex)).join(', '))}">AMS : ${k.manque.length} couleur${k.manque.length > 1 ? 's' : ''} à charger</span>`;
      else if (k.connu) bouton += '<span class="etiquette vert" style="margin-left:6px">AMS prêt</span>';
    }
    else if (p.statut === 'imp') bouton = `<button type="button" class="btn" data-act="terminer" data-id="${esc(p.id)}">Terminée</button>`;
    else bouton = `<button type="button" class="btn-lien" data-act="statut-plaque" data-statut="prete" data-id="${esc(p.id)}">Remettre dans la file</button>`;
    const fin = plan.blocs.find(b => b.p.id === p.id);
    return `<tr>
      <td><div class="rang">
        <button type="button" class="btn-ico" data-act="monter" data-id="${esc(p.id)}" aria-label="Monter"${idx === 0 ? ' disabled' : ''}>${ico('haut')}</button>
        <button type="button" class="btn-ico" data-act="descendre" data-id="${esc(p.id)}" aria-label="Descendre"${idx === toutes.length - 1 ? ' disabled' : ''}>${ico('bas')}</button>
      </div></td>
      <td><a href="#/production/fiche/${esc(c.id)}"><strong>${esc(c.numero)}</strong></a> · ${nomPlaque(p)}<br><span class="petit doux">${esc(p.accessoires ? c.client + ', ' + bilanAccessoires(c).faites + '/' + bilanAccessoires(c).total + ' pièces imprimées' : nomSegment(c.segment) + ', ' + (c.lieu || c.client))}</span></td>
      <td>${p.accessoires ? '<span class="tres-petit doux">Boutique</span>' : pastilles(c.gamme) + '<br><span class="tres-petit doux">' + esc(c.gamme) + '</span>'}</td>
      <td class="num">${heures(p.statut === 'fini' ? (p.heuresReelles || p.heures) : heuresRestantes(p))}</td>
      <td class="petit num">${fin ? `<span class="${fin.enRetard ? 'retard' : ''}">${esc(dateCourte(isoJour(fin.finDate)))}</span>` : (p.finLe ? esc(dateCourte(p.finLe.slice(0, 10))) : '')}</td>
      <td><span class="etiquette ${st.classe}">${esc(st.nom)}</span></td>
      <td class="droite">${bouton}</td>
    </tr>`;
  }).join('');

  const puce = (id, nom) => `<button type="button" class="puce" data-act="filtre" data-filtre="${id}" aria-pressed="${e.filtre === id}">${nom}</button>`;
  return `
    <section class="g4" aria-label="Indicateurs">
      <div class="carte kpi"><p class="surtitre">Plaques à faire</p><p class="valeur">${aFaire.length}</p><p class="detail">${aFaire.filter(p => p.statut === 'prete').length} prêtes à lancer</p></div>
      <div class="carte kpi"><p class="surtitre">Heures restantes</p><p class="valeur">${nombre(Math.round(plan.heuresTotal))}&nbsp;h</p><p class="detail">${R.heuresParJour} h d'impression par jour</p></div>
      <div class="carte kpi"><p class="surtitre">Fin estimée</p><p class="valeur" style="font-size:22px">${aFaire.length ? esc(plan.fin.toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'short' })) : '—'}</p><p class="detail">${plan.tard ? `<span class="retard">${plan.tard} après le ${esc(dateCourte(R.dernierEnvoi).replace(/\.$/, ''))}</span>` : 'Avant le dernier envoi de Noël'}</p></div>
      <div class="carte kpi"><p class="surtitre">.3mf à produire</p><p class="valeur">${nb3mf}</p><p class="detail">Dans Georama Production</p></div>
    </section>
    ${carteAgent(ctx)}
    <div class="cote">${cartesImp}</div>
    <section class="carte">
      <div class="carte-tete"><h2>Ordre d'impression</h2><div class="filtres">${puce('afaire', 'À faire')}${puce('finies', 'Imprimées')}${puce('toutes', 'Toutes')}</div></div>
      <div class="table-boite"><table class="liste">
        <thead><tr><th><span class="sr">Ordre</span></th><th>Commande</th><th>Gamme</th><th>Durée</th><th>Fin prévue</th><th>Statut</th><th><span class="sr">Action</span></th></tr></thead>
        <tbody>${lignes || '<tr><td colspan="7" class="vide">La file est vide. Les plaques arrivent ici dès qu’une commande est créée.</td></tr>'}</tbody>
      </table></div>
      <p class="tres-petit doux" style="margin:10px 0 0">Les flèches changent l'ordre. La fin prévue se recalcule toute seule (en orange : après la date promise au client).</p>
    </section>`;
}

/* ---------- Fiche de production ---------- */
const CLE_CHRONO = 'georama-hub-chrono';
function lireChrono() { try { return JSON.parse(localStorage.getItem(CLE_CHRONO) || '{}'); } catch (e) { return {}; } }
function ecrireChrono(o) { try { localStorage.setItem(CLE_CHRONO, JSON.stringify(o)); } catch (e) { /* rien */ } }

/* v1.35.0 : liste des commandes à gauche (reste à l'écran), groupée par date promise ou par prochaine étape */
const CLE_TRI = 'georama-hub-fiches-tri';
function triFiches() { try { return localStorage.getItem(CLE_TRI) === 'etape' ? 'etape' : 'date'; } catch (e) { return 'date'; } }
const etapesFaites = c => etapesDe(c).filter(s => (c.etapes || {})[s.id]).length;
const prochaineEtape = c => etapesDe(c).find(s => !(c.etapes || {})[s.id]);
const sansAccents = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function groupesFiches(toutes) {
  const g = new Map(), auj = aujourdhui();
  const mettre = (rang, nom, c, classe = '') => { if (!g.has(nom)) g.set(nom, { rang, nom, classe, l: [] }); g.get(nom).l.push(c); };
  toutes.forEach(c => {
    if (!estActive(c)) return mettre(-1, 'Ouverte (terminée)', c);
    if (c.statut === 'approbation') return mettre(99, 'En attente du client', c);
    if (triFiches() === 'etape') { const p = prochaineEtape(c); return mettre(p ? ETAPES.findIndex(s => s.id === p.id) : 50, p ? p.titre : 'Toutes les étapes faites', c); }
    if (!c.promise) return mettre(4, 'Sans date promise', c);
    const j = joursEntre(auj, c.promise);
    return j < 0 ? mettre(0, 'En retard', c, 'orange') : j <= 7 ? mettre(1, 'D’ici 7 jours', c) : j <= 21 ? mettre(2, 'D’ici 3 semaines', c) : mettre(3, 'Plus tard', c);
  });
  return [...g.values()].sort((a, b) => a.rang - b.rang);
}
// Ce que font les machines en ce moment pour cette commande
function etatMachine(m, a, c) {
  if (plaquesDe(m, c.id).some(p => p.statut === 'imp')) return '<span class="etiquette vert">S’imprime</span>';
  const v = etatVerif(a, c);
  if (v && v.etat === 'en_cours') return '<span class="etiquette bleu">Se tranche</span>';
  if (v && v.etat === 'erreur') return '<span class="etiquette orange">Tranchage à refaire</span>';
  return '';
}
function listeCommandes(ctx, toutes, c) {
  const m = ctx.m, a = agent(m), e = etatVue(ctx), q = sansAccents(e.cherche), tri = triFiches();
  const avant = document.getElementById('fl-defile');      // position lue juste avant de redessiner
  if (avant) listeY = avant.scrollTop;
  const ligne = x => {
    const n = etapesFaites(x), t = etapesDe(x).length, p = prochaineEtape(x), j = x.promise ? joursEntre(aujourdhui(), x.promise) : null;
    const texte = sansAccents([x.numero, x.client, x.lieu, nomSegment(x.segment)].join(' '));
    const date = !x.promise ? '' : j < 0 && estActive(x) ? `<span class="retard">${-j} j de retard</span>` : `<span${j <= 3 ? ' class="retard"' : ''}>${esc(dateCourte(x.promise))}</span>`;
    return `<a class="fl-ligne" href="#/production/fiche/${esc(x.id)}" data-cherche="${esc(texte)}"${x.id === c.id ? ' aria-current="true"' : ''}${q && !texte.includes(q) ? ' hidden' : ''} title="${esc((x.client || '') + (x.lieu ? ' · ' + x.lieu : ''))}">
      <span class="fl-haut"><strong class="fl-client">${esc(x.client || 'Client à préciser')}</strong>${date}</span>
      <span class="fl-bas"><span class="fl-num">${esc(x.numero)}</span><span class="fl-lieu">${esc(lieuPropre(x) || x.lieu || '')}</span></span>
      <span class="fl-bas"><span class="fl-suite">${p ? '→ ' + esc(p.titre) : 'Tout est fait'}</span>${etatMachine(m, a, x)}<span class="num">${n}/${t}</span></span>
      <span class="barre"><span style="width:${Math.round(n / t * 100)}%"></span></span>
    </a>`;
  };
  const bouton = (id, nom) => `<button type="button" class="puce" data-act="fl-tri" data-tri="${id}" aria-pressed="${tri === id}">${nom}</button>`;
  return `<nav class="fiche-liste${e.listeOuverte ? ' ouverte' : ''}" aria-label="Commandes en cours">
    <button type="button" class="btn-2 fl-ouvrir" data-act="fl-ouvrir" aria-expanded="${!!e.listeOuverte}">${e.listeOuverte ? 'Fermer la liste' : 'Changer de commande (' + toutes.length + ')'}</button>
    <div class="fl-corps">
      <div class="fl-outils">
        <input type="search" id="fl-cherche" data-input="fl-cherche" value="${esc(e.cherche || '')}" placeholder="Nom, numéro ou lieu" aria-label="Chercher une commande" autocomplete="off">
        <div class="fl-tris" role="group" aria-label="Grouper les commandes">${bouton('date', 'Par date')}${bouton('etape', 'Par étape')}</div>
      </div>
      <div class="fl-defile" id="fl-defile">
        ${groupesFiches(toutes).map(g => `<section class="fl-groupe"${q && !g.l.some(x => sansAccents([x.numero, x.client, x.lieu, nomSegment(x.segment)].join(' ')).includes(q)) ? ' hidden' : ''}><h3 class="fl-titre ${g.classe}">${esc(g.nom)} <span>${g.l.length}</span></h3>${g.l.map(ligne).join('')}</section>`).join('')}
        <p class="petit doux fl-rien" hidden>Aucune commande en cours avec ce texte.</p>
      </div>
    </div>
  </nav>`;
}
// La liste garde sa position quand la page se redessine ; en changeant de commande, la fiche repart du haut
let listeY = 0, ficheVue = null;
function placerListe(ctx, c) {
  const b = document.getElementById('fl-defile'), change = ficheVue !== null && ficheVue !== c.id, e = etatVue(ctx);
  if (!b) return;
  if (change && e.listeOuverte) { e.listeOuverte = false; ctx.rendre(); return; }     // cellulaire : la liste se referme
  b.scrollTop = listeY;
  const act = b.querySelector('[aria-current="true"]');
  if (act && ficheVue !== c.id) {
    const r = act.getBoundingClientRect(), R = b.getBoundingClientRect(), z = b.offsetHeight ? R.height / b.offsetHeight : 1;
    if (r.top < R.top) b.scrollTop -= (R.top - r.top) / z + 40; else if (r.bottom > R.bottom) b.scrollTop += (r.bottom - R.bottom) / z + 12;
    const t = document.getElementById('fiche-tete');
    if (change && t && t.getBoundingClientRect().top < 0) t.scrollIntoView({ block: 'start' });
  }
  ficheVue = c.id;
}
function filtrerListe(ctx) {
  const q = sansAccents(etatVue(ctx).cherche), boite = document.getElementById('fl-defile');
  if (!boite) return;
  let n = 0;
  boite.querySelectorAll('.fl-groupe').forEach(g => {
    let k = 0;
    g.querySelectorAll('.fl-ligne').forEach(l => { l.hidden = !!q && !l.getAttribute('data-cherche').includes(q); if (!l.hidden) k++; });
    g.hidden = !k; n += k;
  });
  boite.querySelector('.fl-rien').hidden = n > 0;
}
function enteteFiche(ctx, toutes, c) {
  const ordre = groupesFiches(toutes).flatMap(g => g.l), i = ordre.findIndex(x => x.id === c.id), av = ordre[i - 1], ap = ordre[i + 1];
  const n = etapesFaites(c), t = etapesDe(c).length, p = prochaineEtape(c), pct = Math.round(n / t * 100);
  const aller = (x, nom) => (x ? `<a class="btn-2" href="#/production/fiche/${esc(x.id)}" title="${esc(x.numero + ' · ' + (x.client || ''))}">${nom}</a>` : `<button type="button" class="btn-2" disabled>${nom}</button>`);
  return `<header class="carte fiche-tete" id="fiche-tete">
    <div class="ft-haut">
      <div class="ft-nom"><h2>${icoSegment(c.segment, 24)}<span>${esc(c.client || 'Client à préciser')}</span></h2>
        <p class="petit doux">${esc([c.numero, lieuPropre(c) || c.lieu, formatTexte(c)].filter(Boolean).join(' · '))}</p></div>
      <div class="actions ft-aller">${aller(av, 'Précédente')}${aller(ap, 'Suivante')}</div>
    </div>
    <div class="ft-bas">${badgeStatut(c.statut)}${etatMachine(ctx.m, agent(ctx.m), c)}<span class="petit">Promise ${promiseTexte(c) || 'sans date'}</span>
      <span class="petit ft-suite">${p ? 'Prochaine étape : <button type="button" class="btn-lien" data-act="fl-etape" data-etape="' + p.id + '">' + esc(p.titre) + '</button>' : '<strong class="vert-t">Toutes les étapes sont faites. Bravo.</strong>'}</span></div>
    <div class="ft-barre"><div class="barre"><span style="width:${pct}%"></span></div><span class="petit num">${n}/${t}</span></div>
  </header>`;
}

function vueFiche(ctx) {
  const m = ctx.m;
  const enCours = m.liste('commandes').filter(c => ACTIVES.includes(c.statut))
    .sort((a, b) => String(a.promise || '9').localeCompare(String(b.promise || '9')));
  let c = ctx.route.id ? m.get('commandes', ctx.route.id) : null;
  if (!c) c = enCours[0];
  if (!c) return '<p class="vide">Aucune commande en cours. Les fiches apparaissent ici dès qu’une commande est créée.</p>';
  const toutes = enCours.includes(c) ? enCours : [c].concat(enCours);
  const pl = plaquesDe(m, c.id);
  const impr = pl.filter(p => p.statut === 'fini').length;
  const ETAPES = etapesDe(c), seuls = estAccessoires(c);   // v1.34.0
  const nFait = ETAPES.filter(s => (c.etapes || {})[s.id]).length;
  const prochaine = ETAPES.find(s => !(c.etapes || {})[s.id]);
  const etapes = ETAPES.map((s, i) => {
    const f = (c.etapes || {})[s.id];
    const auto = s.id === 'impression';
    const extra = auto && seuls ? `<div style="margin-top:4px"><span class="etiquette ${bilanAccessoires(c).faites >= bilanAccessoires(c).total ? 'vert' : ''}">${bilanAccessoires(c).faites}/${bilanAccessoires(c).total} pièces imprimées</span></div>`
      : s.id === 'filament' ? `<div style="margin-top:4px">${pastilles(c.gamme, 18)}</div>`
      : auto ? `<div class="actions" style="margin-top:6px"><span class="etiquette ${impr === pl.length && pl.length ? 'vert' : ''}">${impr}/${pl.length} plaque${pl.length > 1 ? 's' : ''} imprimée${impr > 1 ? 's' : ''}</span>${pl.filter(p => p.statut !== 'fini').map(p => `<span class="etiquette ${STATUTS_PLAQUE[p.statut].classe}">${p.accessoires ? 'Accessoires' : p.n} · ${esc(STATUTS_PLAQUE[p.statut].nom)}</span>`).join('')}<a href="#/production" class="btn-lien">File d'impression</a></div>`
        : s.id === '3mf' && c.lien ? `<div style="margin-top:4px"><a href="${esc(c.lien)}" target="_blank" rel="noopener">Ouvrir la zone du client</a></div>${noteCadre3mf(c)}`
          : s.id === 'tranche' ? lienEtapeVerif(c, agent(ctx.m))
          : s.id === 'envoi' ? (seuls ? '' : blocFiche(ctx, c, true)) + blocSuivi(ctx, c) : '';
    const avant = s.id === '3mf' ? etapeCadre(c) : '';
    return `${avant}<div class="etape${f ? ' faite' : ''}">
      <input type="checkbox" id="et-${s.id}" data-chg="etape" data-etape="${s.id}"${f ? ' checked' : ''} style="width:24px;height:24px;margin-top:2px">
      <div style="flex:1 1 auto;min-width:0">
        <label for="et-${s.id}" class="etape-titre">${i + 1}. ${esc(s.id === 'filament' ? 'Charger la gamme ' + (c.gamme || '') : s.titre)}</label>
        <div class="petit doux">${esc(noteEtape(s.id, c))}</div>
        ${f ? `<div class="tres-petit vert-t" style="margin-top:2px">Fait par ${esc(prenom(f.par))} · ${esc(dateHeure(f.le))}</div>` : ''}
        ${extra}
      </div>
    </div>`;
  }).join('');
  const ch = lireChrono()[c.id];
  const minutes = (Number(c.tempsMin) || 0) + (ch ? Math.floor((Date.now() - ch) / 60000) : 0);
  return `
    <div class="fiche-vue">
    ${listeCommandes(ctx, toutes, c)}
    <div class="fiche-corps">
    ${enteteFiche(ctx, toutes, c)}
    <div class="cote">
      <div class="principal" style="display:flex;flex-direction:column;gap:16px">
      ${carteAccessoires(c)}
      ${seuls ? blocFacture(ctx, c) : `${blocPdfClient(ctx, c)}
      ${blocReprise(ctx, c)}
      ${blocFacture(ctx, c)}
      ${blocFiche(ctx, c, false)}
      ${blocLien3d(ctx, c)}
      ${carteFichiers(ctx, c)}
      ${carteEncadrement(c)}`}
      <section class="carte">
        <div class="carte-tete"><h2 style="display:flex;align-items:center;gap:10px">${icoSegment(c.segment, 22)}${esc(c.numero)} · ${esc(c.lieu || c.client)}</h2><span class="petit doux">${esc(formatTexte(c))}${seuls ? '' : ' · gamme ' + esc(c.gamme)}</span></div>
        ${demandeApprobation(c) && c.statut === 'approbation' ? '<div class="bandeau" style="margin-bottom:8px"><span>Cette commande attend l’approbation écrite du client (info@georama.ca) avant l’impression.</span></div>' : ''}
        ${etapes}
      </section>
      </div>
      <aside class="lateral" style="display:flex;flex-direction:column;gap:16px">
        ${carteCourriels(ctx, c)}
        <section class="carte">
          <p class="surtitre">Temps de travail</p>
          <p class="num" style="margin:6px 0;font-size:28px;font-weight:700" id="chrono-val">${heures(minutes / 60)}</p>
          <p class="tres-petit doux" style="margin:0 0 10px">Repère : environ 1 h par maquette, hors impression.</p>
          <div class="actions">
            <button type="button" class="btn" data-act="chrono">${ch ? 'Arrêter le chrono' : 'Démarrer le chrono'}</button>
            <button type="button" class="btn-2" data-act="ajout-temps">+15 min</button>
          </div>
        </section>
        <section class="carte petit" style="display:flex;flex-direction:column;gap:6px">
          <p class="surtitre">Commande</p>
          <span><strong>${esc(c.client)}</strong>${c.courriel ? ` · <a href="mailto:${esc(c.courriel)}">${esc(c.courriel)}</a>` : ''}</span>
          <span>${esc(nomSegment(c.segment))} · promise ${promiseTexte(c)}</span>
          ${estActive(c) && !c.carteCadeau ? (() => { const pr = promesseClient(m, c); return `<span>Annoncé au client : <strong>${esc(pr.texte)}</strong>${pr.noel ? ' <span class="etiquette vert">Noël</span>' : ''}${pr.aDecider ? '<br><span class="retard tres-petit">À décider : ' + esc(pr.raisons.join(' ; ')) + '</span>' : ''}</span>`; })() : ''}
          <span>${c.livraison === 'recuperation' ? 'Récupération à Saint-Félicien' : 'Postes Canada'}</span>
          ${c.livraison !== 'recuperation' ? blocAdresse(c) : ''}
          ${c.notes ? `<span class="doux">${esc(c.notes)}</span>` : ''}
          <span>Responsable : ${esc(c.responsable)}</span>
          <button type="button" class="btn-2" data-act="modifier" data-id="${esc(c.id)}" style="margin-top:6px">Modifier la commande</button>
        </section>
      </aside>
    </div>
    </div>
    </div>`;
}
// v1.20.0 : rappel de l'encadrement à l'étape « Produire le .3mf »
function noteCadre3mf(c) {
  if (!cadreDe(c)) return '';
  const r = calculerCadre(c);
  return r.complet
    ? `<div class="tres-petit${r.alertes.length ? ' retard' : ' vert-t'}" style="margin-top:4px">Cadre mesuré : ${r.ajuste ? 'maquette ajustée au cadre ' + esc(String(Math.round((r.relL) * 10) / 10).replace('.', ',')) + ' × ' + esc(String(Math.round((r.relH) * 10) / 10).replace('.', ',')) + ' mm, ' : ''}bande ${esc(String(Math.round((r.bord) * 10) / 10).replace('.', ','))} mm tout le tour, plaque ${esc(String(Math.round(r.finalL * 10) / 10).replace('.', ','))} × ${esc(String(Math.round(r.finalH * 10) / 10).replace('.', ','))} mm (section Encadrement).</div>`
    : '<div class="tres-petit retard" style="margin-top:4px">Commande avec cadre : faire et mesurer le cadre d’abord (section Encadrement).</div>';
}
// v1.20.1 : le cadre dans la liste des étapes (il se fait avant le .3mf)
function etapeCadre(c) {
  const cadre = cadreDe(c);
  if (!cadre) return '';
  const e = c.encadrement || {}, r = calculerCadre(c);
  const note = r.complet
    ? 'Mesuré : ' + (r.ajuste ? 'maquette ajustée au cadre (' + String(Math.round((r.relL) * 10) / 10).replace('.', ',') + ' × ' + String(Math.round((r.relH) * 10) / 10).replace('.', ',') + ' mm), ' : '') + 'bande de ' + String(Math.round((r.bord) * 10) / 10).replace('.', ',') + ' mm tout le tour. Le .3mf suit tout seul.'
    : 'Faire le cadre, puis entrer ses 4 mesures vue de face avant de produire le .3mf.';
  return `<div class="etape${e.pret ? ' faite' : ''}">
    <input type="checkbox" id="et-cadre" data-chg="cadre-mesure" data-cle="pret"${e.pret ? ' checked' : ''} style="width:24px;height:24px;margin-top:2px">
    <div style="flex:1 1 auto;min-width:0">
      <label for="et-cadre" class="etape-titre">Encadrement : ${esc(cadre.nom.toLowerCase())}</label>
      <div class="petit doux">${esc(note)}</div>
      <div style="margin-top:4px"><button type="button" class="btn-lien" data-act="cadre-voir">Mesures du cadre</button></div>
    </div>
  </div>`;
}
function relancer3mfCadre(ctx, c) {
  if (!c || !c.lien) return;
  const oc = optionsCadre(c);
  if (!oc || !oc.mesure) { toast('Cadre noté. Entre les 4 mesures pour que le .3mf se refasse tout seul.', true); return; }
  const id = 'cadre-' + c.id + '-' + oc.cle.replace(/[^0-9|.]/g, '').replace(/[|.]/g, '_');
  if (ctx.m.get('travaux', id)) { toast('Le .3mf avec ces mesures est déjà demandé.'); return; }
  const choix = Object.assign({}, (etatVue(ctx).choixProd || {})[c.id], { imprimante: imprimanteDe(reglages(ctx.m), c) });
  const quand = Date.now();
  ctx.m.mettre('travaux', { id, type: '3mf', commande: c.id, numero: c.numero, lien: c.lien, options: Object.assign({}, choix, { cadre: oc }), demandePar: ctx.moi + ' (cadre mesuré)', demandeLe: new Date(quand).toISOString() }, true);
  // v1.26.0 : PDF client refait juste après, avec la page « Votre maquette dans son cadre » (agent 1.11)
  ctx.m.mettre('travaux', { id: id + '-pdf', type: 'pdf', commande: c.id, numero: c.numero, lien: c.lien, options: Object.assign({}, choix, { cadre: oc }), demandePar: ctx.moi + ' (cadre mesuré)', demandeLe: new Date(quand + 1000).toISOString() }, true);
  journaliser(ctx.m, 'Cadre mesuré pour ' + c.numero + ' : .3mf relancé (' + (oc.formatMm ? 'maquette ajustée au cadre ' + oc.formatMm.replace('x', ' × ') + ' mm, ' : '') + 'bande de ' + String(oc.bordure).replace('.', ',') + ' mm' + (oc.brim ? ', brim de 2,5 mm' : '') + ')', '#/production/fiche/' + c.id, 'travail');
  ctx.m.avertir('local');
  toast('Cadre mesuré : le .3mf est relancé avec la bonne bordure, puis le PDF client avec la vue du cadre.');
}
function majEncadrement(ctx, patch) {
  const c = ficheCourante(ctx);
  if (!c) return;
  ctx.m.modifier('commandes', c.id, { encadrement: Object.assign({}, c.encadrement, patch) }, true);
  ctx.m.avertir('local');
  ctx.rendre();
}
// v1.14.8 : PDF client de la commande (le plus récent) bien en vue dans la fiche
const MOTIF_PDF_CLIENT = /^(Maquette|Confirmation|Previsualisation|Soumission)_Georama_.*\.pdf$/i;
function pdfClient(ctx, c) {
  const cache = (ctx.etat.fichiers || {})[c.id];
  if (!cache || !cache.liste) return { charge: false, pdf: null };
  const rang = n => /^Maquette_/i.test(n) ? 0 : /^Confirmation_/i.test(n) ? 1 : /^Previsualisation_/i.test(n) ? 2 : 3;
  const pdfs = cache.liste.filter(f => MOTIF_PDF_CLIENT.test(f.nom))
    .sort((x, y) => rang(x.nom) - rang(y.nom) || String(y.maj).localeCompare(String(x.maj)));
  return { charge: true, pdf: pdfs[0] || null };
}
function blocPdfClient(ctx, c) {
  const { charge, pdf } = pdfClient(ctx, c);
  const ic = ico('fichier').replace('<svg', '<svg width="18" height="18" style="vertical-align:-4px"');
  if (!charge) return `<div class="bandeau" style="margin:0"><span>${ic} PDF client : lecture du dossier…</span></div>`;
  if (!pdf) return `<div class="bandeau" style="margin:0"><span>${ic} Pas encore de PDF client pour cette commande.</span><button type="button" class="btn-2" data-act="travail" data-type="pdf"${c.lien ? '' : ' disabled title="Ajoute le lien de la zone dans la commande"'}>Faire le PDF client</button></div>`;
  const ouvrir = pdf.webUrl || pdf.url;
  return `<div class="bandeau" style="margin:0;display:flex;flex-wrap:wrap;gap:8px;align-items:center">
    <span class="grow">${ic} <strong>PDF client</strong> · ${esc(pdf.nom)} <span class="tres-petit doux">(${pdf.taille ? nombre(pdf.taille / 1048576, 1) + ' Mo · ' : ''}${esc(ilYa(pdf.maj))})</span></span>
    <a class="btn" href="${esc(ouvrir)}" target="_blank" rel="noopener">Ouvrir le PDF</a>
    ${pdf.url ? `<a class="btn-2" href="${esc(pdf.url)}" download="${esc(pdf.nom)}">Télécharger</a>` : ''}
    <button type="button" class="btn-lien" data-act="travail" data-type="pdf"${c.lien ? '' : ' disabled'}>Refaire</button>
  </div>`;
}

// v1.30.0 : fiche de réception (Production 5.06, agent 1.16) : une page lettre glissée dans la boîte du client
const MOTIF_FICHE = /^Fiche_reception_.*\.pdf$/i;
function ficheReception(ctx, c) {
  const cache = (ctx.etat.fichiers || {})[c.id];
  if (!cache || !cache.liste) return { charge: false, fiche: null };
  const l = cache.liste.filter(f => MOTIF_FICHE.test(f.nom)).sort((x, y) => String(y.maj).localeCompare(String(x.maj)));
  return { charge: true, fiche: l[0] || null };
}
function blocFiche(ctx, c, compact) {
  const { charge, fiche } = ficheReception(ctx, c);
  const cap = agent(ctx.m).capacites || {};
  const ic = ico('fichier').replace('<svg', '<svg width="18" height="18" style="vertical-align:-4px"');
  const t = travauxDe(ctx.m, c.id).find(x => x.type === 'fiche' && (!x.resultat || x.resultat.statut === 'en_cours'));
  const enCours = t ? ' disabled title="Fiche en préparation sur l’ordi de la maison"' : '';
  const off = cap.fiche ? '' : ' disabled title="L’ordi de la maison doit avoir l’agent 1.16 et Georama Production 5.06"';
  const style = compact ? 'margin-top:6px' : 'margin:0';
  if (!charge) return `<div class="bandeau" style="${style}"><span>${ic} Fiche de réception : lecture du dossier…</span></div>`;
  if (!fiche) return `<div class="bandeau" style="${style};display:flex;flex-wrap:wrap;gap:8px;align-items:center"><span class="grow">${ic} ${t ? 'Fiche de réception en préparation (2 à 3 min la première fois)…' : 'Pas encore de fiche de réception pour cette commande.'}</span><button type="button" class="btn-2" data-act="travail" data-type="fiche"${off || enCours}>Faire la fiche de réception</button></div>`;
  return `<div class="bandeau" style="${style};display:flex;flex-wrap:wrap;gap:8px;align-items:center">
    <span class="grow">${ic} <strong>Fiche de réception</strong> · ${esc(fiche.nom)} <span class="tres-petit doux">(${esc(ilYa(fiche.maj))})</span></span>
    <a class="btn" href="${esc(fiche.webUrl || fiche.url)}" target="_blank" rel="noopener">Ouvrir</a>
    ${fiche.url ? `<a class="btn-2" href="${esc(fiche.url)}" download="${esc(fiche.nom)}">Télécharger</a>
    <button type="button" class="btn-2" data-act="fiche-imprimer" data-url="${esc(fiche.url)}">Imprimer</button>` : ''}
    <button type="button" class="btn-lien" data-act="travail" data-type="fiche"${off || enCours}>Refaire</button>
  </div>`;
}
// v1.31.0 : lien 3D pour le client (Production 5.55, agent 1.18). La page est https://outil.georama.ca/3d/ ; la maquette y est
// chiffrée, seul le lien l'ouvre. Un projet est désigné par son dossier de Production, jamais par un numéro S-… (pas les mêmes).
function travail3d(m, dossier) {
  const res = new Map((m.externes.resultats || []).map(r => [r.id, r]));
  const t = m.liste('travaux').filter(x => x.type === 'lien3d' && (x.options || {}).dossier === dossier)
    .sort((a, b) => String(b.demandeLe).localeCompare(String(a.demandeLe)))[0];
  return t ? Object.assign({}, t, { resultat: res.get(t.id) || null }) : null;
}
function ligne3d(ctx, p) {
  const cap = agent(ctx.m).capacites || {};
  const t = travail3d(ctx.m, p.dossier), r = t && t.resultat;
  const enCours = t && (!r || r.statut === 'en_cours');
  const off = !cap.lien3d ? ' disabled title="L’ordi de la maison doit avoir l’agent 1.18 et Georama Production 5.55"' : enCours ? ' disabled title="Travail en cours sur l’ordi de la maison"' : '';
  const saisi = (etatVue(ctx).titres3d || {})[p.dossier];
  const id = 'l3d-' + p.dossier, d = ` data-dossier="${esc(p.dossier)}"`;
  const etat = enCours ? 'En cours sur l’ordi de la maison…'
    : r && r.statut === 'erreur' ? `<span class="retard">${esc(r.message || 'Erreur')}</span>`
      : p.url ? (p.a_jour ? 'En ligne et à jour' : '<strong>La maquette a changé depuis : mets le lien à jour</strong>') + ' · publié ' + esc(ilYa(p.publie))
        : 'Pas en ligne · calculé ' + esc(ilYa(p.calcul));
  return `<div style="display:flex;flex-direction:column;gap:8px">
    <div class="champ"><label for="${esc(id)}">Titre affiché au client <span class="tres-petit doux">(${esc(p.dossier.replace('georama_', ''))})</span></label>
      <input type="text" id="${esc(id)}" maxlength="120" value="${esc(saisi !== undefined ? saisi : p.titre || '')}" data-chg="l3d-titre"${d}></div>
    <p class="petit doux" style="margin:0">${etat}</p>
    <div class="actions" style="flex-wrap:wrap;gap:8px">
      ${p.url ? `<button type="button" class="btn" data-act="l3d-copier" data-url="${esc(p.url)}">Copier le lien</button>
      <a class="btn-2" href="${esc(p.url)}" target="_blank" rel="noopener">Ouvrir</a>
      <button type="button" class="btn-2" data-act="l3d-faire"${d}${off}>Mettre à jour</button>
      <button type="button" class="btn-lien" data-act="l3d-retirer"${d}${off}>Retirer</button>`
    : `<button type="button" class="btn-2" data-act="l3d-faire"${d}${off}>Créer le lien 3D</button>`}
    </div></div>`;
}
function vueLiens3d(ctx) {
  const a = agent(ctx.m), l = a.projets3d || [], tous = etatVue(ctx).liens3dTous;
  const vus = tous ? l : l.filter((p, i) => p.url || i < 10);
  const intro = '<p class="petit doux" style="margin:0 0 16px;max-width:70ch">Le client explore sa maquette dans son navigateur, sur ordinateur ou cellulaire, pour valider le rendu en plus du PDF. Seules les personnes qui ont le lien peuvent la voir. Le lien reste le même quand tu le mets à jour.</p>';
  if (!l.length) return intro + `<p class="vide">${(a.capacites || {}).lien3d ? 'Aucune maquette calculée dans Georama Production.' : 'L’ordi de la maison doit avoir l’agent 1.18 et Georama Production 5.55.'}</p>`;
  return intro + `<div style="display:flex;flex-direction:column;gap:16px">${vus.map(p => `<section class="carte">${ligne3d(ctx, p)}</section>`).join('')}</div>`
    + (vus.length < l.length ? '<div class="actions" style="margin-top:16px"><button type="button" class="btn-2" data-act="l3d-tous">Voir les plus anciennes</button></div>' : '');
}
function blocLien3d(ctx, c) {
  const p = (agent(ctx.m).projets3d || []).find(x => c.numero && x.dossier === 'georama_' + c.numero.replace(/[^A-Za-z0-9_-]/g, '_'));
  return p ? `<details class="plus"${p.url ? ' open' : ''}><summary><strong>Lien 3D client</strong> <span class="tres-petit doux">la maquette à explorer en ligne</span></summary><div style="margin-top:8px">${ligne3d(ctx, p)}</div></details>` : '';
}
function demanderLien3d(ctx, dossier, retirer) {
  const p = (agent(ctx.m).projets3d || []).find(x => x.dossier === dossier); if (!p) return;
  const saisi = (etatVue(ctx).titres3d || {})[dossier], titre = String(saisi !== undefined ? saisi : p.titre || '').trim();
  if (!retirer && !titre) { toast('Écris d’abord le titre que le client verra.', true); return; }
  const c = ctx.m.liste('commandes').find(x => x.numero && 'georama_' + x.numero.replace(/[^A-Za-z0-9_-]/g, '_') === dossier);
  ctx.m.mettre('travaux', { id: uid('w'), type: 'lien3d', commande: c ? c.id : null, numero: c ? c.numero : dossier.replace('georama_', ''), options: { dossier, titre, retirer }, demandePar: ctx.moi, demandeLe: new Date().toISOString() }, true);
  journaliser(ctx.m, (retirer ? 'Lien 3D à retirer : ' : 'Lien 3D demandé : ') + (titre || p.titre || dossier), '#/production/liens3d', 'travail');
  ctx.m.avertir('local');
  ctx.rendre();
  const a = agent(ctx.m);
  toast(a.enLigne ? 'Demande envoyée à l’ordi de la maison (environ 1 min).' : 'Demande enregistrée. L’ordi de la maison s’en occupera dès qu’il sera en ligne.', !a.enLigne);
}
async function imprimerPdf(url) {
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const lien = URL.createObjectURL(await r.blob());
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    f.src = lien;
    f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { window.open(lien, '_blank'); } setTimeout(() => { f.remove(); URL.revokeObjectURL(lien); }, 60000); };
    document.body.append(f);
  } catch (e) {
    window.open(url, '_blank');
    toast('Impression directe impossible : le PDF s’ouvre dans un onglet, imprime-le de là.', true);
  }
}

// v1.25.0 : avancement estimé d'un travail en cours (durée typique des derniers travaux du même type) et du tranchage.
const DUREES_DEFAUT = { '3mf': 45, apercu: 5, pdf: 2, rendu: 2, tranchage: 15, fiche: 3 };   // minutes (tranchage : par plaque, d'après Production)
function mediane(l) { const t = l.filter(x => x > 0 && isFinite(x)).sort((a, b) => a - b); return t.length ? t[Math.floor(t.length / 2)] : 0; }
function dureeTypique(m, type) {
  const l = (m.externes.resultats || []).filter(r => r.type === type && r.statut === 'fait' && r.debut && r.fin)
    .sort((a, b) => String(b.fin).localeCompare(String(a.fin))).slice(0, 7)
    .map(r => (new Date(r.fin) - new Date(r.debut)) / 60000);
  return mediane(l) || DUREES_DEFAUT[type] || 10;
}
// Tranchage : après le dernier .3mf fait, tant qu'aucun .gcode.3mf plus récent n'est signalé par l'agent (1.10).
function tranchageDe(m, c, a) {
  const res = new Map((m.externes.resultats || []).map(r => [r.id, r]));
  const dernier = m.liste('travaux').filter(t => t.commande === c.id && t.type === '3mf').map(t => res.get(t.id))
    .filter(r => r && r.statut === 'fait' && r.fin).sort((x, y) => String(y.fin).localeCompare(String(x.fin)))[0];
  if (!dernier) return null;
  const tr = ((a && a.tranches) || []).filter(t => t.num === c.numero);
  const fini = tr.find(t => String(t.le) >= String(dernier.fin).slice(0, 19));
  // v1.30.2 : durée typique PAR PLAQUE. D'abord les vraies durées écrites par Production (« Tranché en 18 min »).
  // Sinon l'écart entre la fin d'un .3mf et son .gcode.3mf, mais seulement s'il est plausible (3 min à 3 h) :
  // un tranchage lancé des jours après le .3mf faisait monter l'estimation à 1955 min (G-2026-014, 15 déc.).
  const parPlaque = Object.values((a && a.verif) || {}).filter(x => x && x.etat === 'fini')
    .map(x => { const k = /en (\d+(?:[.,]\d+)?) ?min/.exec(x.message || ''); return k ? Number(k[1].replace(',', '.')) / Math.max(1, (x.sorties || []).length) : 0; });
  const ecarts = [];
  m.liste('travaux').filter(t => t.type === '3mf').forEach(t => { const r = res.get(t.id); const cm = m.get('commandes', t.commande);
    const g = r && r.fin && cm && ((a && a.tranches) || []).find(x => x.num === cm.numero && String(x.le) >= String(r.fin).slice(0, 19));
    const ec = g ? (new Date(g.le) - new Date(r.fin)) / 60000 : 0;
    if (ec >= 3 && ec <= 180) ecarts.push(ec / nbPlaques(cm)); });
  const typique = mediane(parPlaque) || mediane(ecarts) || DUREES_DEFAUT.tranchage;
  // v1.27.0 : état lu dans tranchage.json par l'agent 1.13 (fini seulement si tous les fichiers sont là et à jour)
  const v = etatVerif(a, c);
  const finiProd = v && v.etat === 'fini' && v.sorties.length && v.sorties.every(s => s.existe && !s.perime)
    ? { fichier: v.sorties.map(s => s.fichier).join(', '), le: v.sorties.map(s => s.le).sort().pop() } : null;
  return { debut: dernier.fin, fini: finiProd || fini || null, duree: Math.round(typique * nbPlaques(c)), suivi: !!(a && (a.tranches || a.verif)), message: v && v.etat === 'en_cours' ? v.message : '' };
}
function barreAvancement(debut, dureeMin, libelle) {
  return `<div class="prog-estime" data-debut="${esc(debut)}" data-duree="${dureeMin}" style="margin-top:6px">
    <div class="barre" style="height:10px"><span style="width:0%"></span></div>
    <div class="tres-petit doux" style="margin-top:3px"><span class="prog-texte">${esc(libelle)}</span></div></div>`;
}
// Met à jour les barres chaque 5 s sans redessiner la page (estimation plafonnée à 95 % tant que ce n'est pas fini).
function majBarres() {
  document.querySelectorAll('.prog-estime').forEach(el => {
    const debut = new Date(el.getAttribute('data-debut')).getTime(), duree = Number(el.getAttribute('data-duree')) || 10;
    if (!isFinite(debut)) return;
    const ecoule = Math.max(0, (Date.now() - debut) / 60000);
    const pct = Math.min(95, Math.round(ecoule / duree * 100));
    const reste = Math.max(0, Math.round(duree - ecoule));
    const b = el.querySelector('.barre > span'); if (b) b.style.width = pct + '%';
    const t = el.querySelector('.prog-texte');
    if (t) t.textContent = '≈ ' + pct + ' % · ' + Math.round(ecoule) + ' min écoulées' + (pct >= 95 ? ' · presque fini (plus long que d’habitude)' : ' · environ ' + reste + ' min restantes') + ' (estimé d’après les dernières fois : ' + Math.round(duree) + ' min)';
  });
}
setInterval(majBarres, 5000);

function carteFichiers(ctx, c) {
  const m = ctx.m;
  const a = agent(m);
  const cache = (ctx.etat.fichiers || {})[c.id];
  const fichiers = cache ? cache.liste : null;
  const images = (fichiers || []).filter(f => f.image).sort((x, y) => String(y.maj).localeCompare(String(x.maj)));
  const modeles = (fichiers || []).filter(f => /\.3mf$/i.test(f.nom));
  const autres = (fichiers || []).filter(f => !f.image && !/\.3mf$/i.test(f.nom));
  const tr = travauxDe(m, c.id).slice(0, 4);
  const enCours = tr.some(t => !t.resultat || t.resultat.statut === 'en_cours');
  const etiquette = t => {
    const r = t.resultat;
    if (!r) return '<span class="etiquette bleu">En attente</span>';
    if (r.statut === 'en_cours') return '<span class="etiquette vert">En cours…</span>';
    if (r.statut === 'fait') return '<span class="etiquette plein">Fait</span>';
    return '<span class="etiquette orange">À voir</span>';
  };
  const petiteIco = (n, extra = '') => ico(n).replace('<svg', '<svg width="16" height="16"' + extra);
  const galerie = images.length
    ? `<div class="galerie">${images.map(f => `<figure><img src="${esc(f.url)}" alt="Rendu 3D ${esc(f.nom)}" loading="lazy" data-act="voir-image" data-url="${esc(f.url)}" data-nom="${esc(f.nom)}"><figcaption><span>${esc(f.nom.replace(/-rendu\.png$/i, ''))}</span><span>${esc(ilYa(f.maj))}</span></figcaption></figure>`).join('')}</div>`
    : fichiers === null ? '<p class="petit doux">Lecture des fichiers…</p>'
      : `<div class="vide" style="border:1px dashed var(--bordure);border-radius:8px">${ico('image').replace('<svg', '<svg width="28" height="28"')}<br>Pas encore de rendu 3D.<br><span class="tres-petit">Dépose le .3mf dans OneDrive › Hub-Georama › ${esc(dossierCommande(c))}, ou demande-le à l'ordi de la maison.</span></div>`;
  // v1.26.1 : fichier tranché signalé par l'ordi de la maison (il reste dans Georama Production : copie sur clé USB là-bas)
  const tr1 = ((a && a.tranches) || []).filter(t => t.num === c.numero).sort((x, y) => String(y.le).localeCompare(String(x.le)))[0];
  const etatProd = a && a.tranchageProd ? JSON.stringify(a.tranchageProd) : '';
  const prodParle = etatProd && c.numero && etatProd.includes(c.numero);
  const blocTranche = tr1
    ? `<div class="bandeau info" style="margin:10px 0;flex-wrap:wrap;gap:8px"><span style="flex:1 1 260px"><strong>Fichier tranché prêt :</strong> ${esc(tr1.fichier)} <span class="tres-petit doux">(${tr1.mo ? tr1.mo + ' Mo · ' : ''}${esc(ilYa(tr1.le))})</span><br><span class="tres-petit">Dans Georama Production, sur l’ordi où il est ouvert : « Copier sur la clé USB et imprimer », puis sur l’écran de la H2C : Fichiers › clé USB › Georama › ${esc(tr1.fichier)}.</span></span><a class="btn" href="#/production/georama/${esc(c.id)}">Copier sur la clé USB</a></div>`
    : prodParle ? `<div class="bandeau" style="margin:10px 0"><span><strong>Tranchage selon Georama Production :</strong> <span class="tres-petit">${esc(etatProd.slice(0, 300))}</span></span></div>` : '';
  const listeFichiers = modeles.concat(autres).map(f => `<div class="ligne"><span style="display:flex;gap:8px;align-items:center" class="grow">${petiteIco('fichier')}${f.webUrl ? `<a href="${esc(f.webUrl)}" target="_blank" rel="noopener">${esc(f.nom)}</a>` : esc(f.nom)}</span><span class="tres-petit doux">${f.taille ? nombre(f.taille / 1048576, 1) + ' Mo · ' : ''}${esc(ilYa(f.maj))}</span></div>`).join('');
  const etatAgent = a.installe
    ? (a.enLigne ? '<span class="tres-petit vert-t">Ordi de la maison en ligne</span>' : a.occupe ? '<span class="tres-petit">Ordi de la maison occupé (' + esc(a.travail) + ') : les demandes suivent</span>' : '<span class="tres-petit doux">Ordi de la maison hors ligne : le travail attendra</span>')
    : '<a class="tres-petit" href="#/parametres">Installer l’ordi de la maison</a>';
  return `<section class="carte">
    <div class="carte-tete"><h2>Rendus 3D et fichiers</h2>
      <div class="actions">${cache && cache.url ? `<a class="btn-lien" href="${esc(cache.url)}" target="_blank" rel="noopener">${petiteIco('dossier', ' style="vertical-align:-3px"')} Dossier OneDrive</a>` : ''}
      <button type="button" class="btn-lien" data-act="rafraichir-fichiers">Actualiser</button></div></div>
    ${galerie}
    ${blocValider(ctx, c, a) || blocTranche}
    ${listeFichiers ? `<details class="plus" style="margin-top:8px"><summary>Fichiers (${modeles.length + autres.length})</summary><div style="margin-top:4px">${listeFichiers}</div></details>` : ''}
    ${blocProduction(ctx, c, a, petiteIco)}
    <div class="actions" style="margin-top:10px">
      <button type="button" class="btn-2" data-act="travail" data-type="rendu"${modeles.length ? '' : ' disabled title="Il faut d’abord un .3mf"'}>Refaire le rendu 3D</button>
      ${etatAgent}
    </div>
    ${c.lien ? '' : '<p class="tres-petit doux" style="margin:6px 0 0">Pour produire le .3mf ici, ajoute le lien de la zone dans la commande.</p>'}
    ${(() => { const actifs = tr.filter(t => !t.resultat || t.resultat.statut !== 'fait'), finis = tr.filter(t => t.resultat && t.resultat.statut === 'fait'); const rang = t => `<div class="ligne"><span class="grow petit"><strong>${esc(NOMS_TRAVAUX[t.type] || t.type)}</strong>${t.options && (t.options.gamme || t.options.format) ? ' <span class="tres-petit doux">(' + esc([t.options.format && FORMATS_PROD[t.options.format], t.options.gamme && GAMMES_PROD[t.options.gamme]].filter(Boolean).join(', ')) + ')</span>' : ''} · demandé par ${esc(prenom(t.demandePar))} ${esc(ilYa(t.demandeLe))}${t.resultat && t.resultat.message ? '<br><span class="doux">' + esc(t.resultat.message) + '</span>' : ''}${t.resultat && t.resultat.statut === 'en_cours' && t.resultat.debut ? barreAvancement(t.resultat.debut, dureeTypique(m, t.type), 'Calcul de l’avancement…') : ''}</span>${!t.resultat ? `<button type="button" class="btn-lien tres-petit" data-act="travail-annuler" data-id="${esc(t.id)}">Annuler</button>` : ''}${etiquette(t)}</div>`; return (actifs.length ? `<div style="margin-top:12px">${actifs.map(rang).join('')}</div>` : '') + (finis.length ? `<details class="plus" style="margin-top:8px"><summary>Historique des fichiers (${finis.length})</summary>${finis.map(rang).join('')}</details>` : ''); })()}
    ${(() => { const g = tranchageDe(m, c, a); if (!g || !g.suivi) return '';
      if (g.fini) return '';   // v1.27.1 : le fichier prêt est dans « Valider et imprimer »
      if ((Date.now() - new Date(g.debut).getTime()) / 60000 > g.duree * 4) return '';
      return `<div class="ligne"><span class="grow petit"><strong>Tranchage</strong> (Georama Production, en arrière-plan, environ 15 min par plaque)${g.message ? '<br><span class="doux">' + esc(g.message) + '</span>' : ''}${barreAvancement(g.debut, g.duree, 'Calcul de l’avancement…')}</span><span class="etiquette vert">En cours…</span></div>`; })()}
    ${enCours ? '<p class="tres-petit doux" style="margin:8px 0 0">La page se met à jour toute seule. Avancement estimé d’après la durée des derniers travaux ; « Fait » arrive quand le fichier est prêt.</p>' : ''}
  </section>`;
}
async function chargerFichiers(ctx, c, force = false) {
  ctx.etat.fichiers = ctx.etat.fichiers || {};
  const sig = JSON.stringify((ctx.m.externes.resultats || []).filter(r => r.commande === c.id || String(r.id).includes(c.numero)).map(r => r.statut + r.maj));
  const ex = ctx.etat.fichiers[c.id];
  if (!force && ex && (ex.chargement || (ex.sig === sig && Date.now() - ex.t < 60000))) return;
  ctx.etat.fichiers[c.id] = Object.assign({}, ex || { liste: null }, { chargement: true });
  try {
    const liste = await ctx.m.a.lister(dossierCommande(c));
    let url = ex && ex.url;
    if (!url && ctx.m.a.urlDossier) url = await ctx.m.a.urlDossier(dossierCommande(c)).catch(() => null);
    ctx.etat.fichiers[c.id] = { liste, url, t: Date.now(), sig };
  } catch (e) {
    ctx.etat.fichiers[c.id] = { liste: [], url: null, t: Date.now(), sig, erreur: e.message };
  }
  if (ctx.route.vue === 'production' && ctx.route.sous === 'fiche') ctx.rendre();
}

function ficheCourante(ctx) {
  const m = ctx.m;
  let c = ctx.route.id ? m.get('commandes', ctx.route.id) : null;
  if (!c) c = m.liste('commandes').filter(x => ACTIVES.includes(x.statut)).sort((a, b) => String(a.promise || '9').localeCompare(String(b.promise || '9')))[0];
  return c;
}

/* ---------- Planification ---------- */
function vuePlanif(ctx) {
  const m = ctx.m;
  const R = reglages(m);
  const e = etatVue(ctx);
  const hpj = e.hpj || R.heuresParJour;
  const actives = imprimantesActives(R);
  const h3c = R.imprimantes.find(i => !i.active);
  const imps = actives.concat(e.simH3C && h3c ? [h3c] : []);
  const plan = planifier(m, { imprimantes: imps, heuresParJour: hpj, extra: e.extra });
  const jours = Math.max(Math.ceil(plan.limiteH / 24) + 7, Math.ceil(plan.finH / 24) + 3, 21);
  const pctH = h => (Math.max(0, Math.min(h, jours * 24)) / (jours * 24) * 100).toFixed(2);
  const ticks = [];
  for (let k = 0; k < jours; k += 7) { const d = new Date(); d.setDate(d.getDate() + k); ticks.push({ g: (k / jours * 100).toFixed(2), t: d.toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' }) }); }
  const pistes = imps.map(i => {
    const barres = plan.blocs.filter(b => b.imp === i.id).map(b => {
      const nom = b.p.simule ? 'Noël' : (b.c ? b.c.numero.replace(/^([GS])-\d{4}-/, '$1-') + (b.p.total > 1 ? ' ' + b.p.n + '/' + b.p.total : '') : '');
      const fond = b.tard ? 'var(--balise)' : b.p.simule ? 'var(--eau)' : b.p.statut === 'imp' ? '#A3B972' : 'var(--accent)';
      return `<span class="gantt-barre" title="${esc(nom)} · fin ${esc(dateHeure(b.finDate.toISOString()))}" style="left:${pctH(b.debut)}%;width:${Math.max(0.4, pctH(b.fin) - pctH(b.debut))}%;background:${fond}">${esc(nom)}</span>`;
    }).join('');
    return `<div class="gantt-ligne"><span class="gantt-nom">${esc(i.nom.replace('Bambu Lab ', ''))}${i.active ? '' : '<br><span class="tres-petit doux">simulée</span>'}</span>
      <div class="gantt-piste">${ticks.map(t => `<span class="gantt-trait" style="left:${t.g}%"></span>`).join('')}<span class="gantt-limite" style="left:${pctH(plan.limiteH)}%"></span>${barres}</div></div>`;
  }).join('');
  const ok = plan.tard === 0;
  return `
    <div class="bandeau${ok ? ' vert' : ''}" style="font-size:16px">
      <strong class="o">${ok ? 'Tout part à temps.' : plan.tard + ' plaque' + (plan.tard > 1 ? 's' : '') + ' après le ' + esc(dateCourte(R.dernierEnvoi).replace(/\.$/, '')) + '.'}</strong>
      <span>${ok ? (plan.margeJours >= 0 ? 'Il reste ' + plan.margeJours + ' jour' + (plan.margeJours > 1 ? 's' : '') + ' de marge avant le dernier envoi pour Noël.' : '') : 'Ajoute une imprimante, imprime plus d’heures par jour ou ferme les commandes plus tôt.'}</span>
    </div>
    <section class="carte g3" style="display:grid" aria-label="Réglages de la simulation">
      <div style="display:flex;flex-direction:column;gap:8px">
        <span class="surtitre">Imprimantes</span>
        <div class="filtres">
          <button type="button" class="puce" data-act="sim-h3c" aria-pressed="${!e.simH3C}">${esc(actives.map(i => i.nom.replace('Bambu Lab ', '')).join(' + ') || 'Aucune')}</button>
          ${h3c ? `<button type="button" class="puce" data-act="sim-h3c" aria-pressed="${e.simH3C}">+ ${esc(h3c.nom.replace('Bambu Lab ', ''))} (simulation)</button>` : ''}
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">
        <label class="surtitre" for="sim-hpj">Impression par jour : ${hpj} h</label>
        <input id="sim-hpj" type="range" min="6" max="24" step="1" value="${hpj}" data-input="sim-hpj">
        <span class="tres-petit doux">Retraits de plaques et nuits sans surveillance réduisent ce nombre.</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">
        <label class="surtitre" for="sim-extra">Commandes de Noël à venir : ${e.extra} plaque${e.extra > 1 ? 's' : ''}</label>
        <input id="sim-extra" type="range" min="0" max="60" step="1" value="${e.extra}" data-input="sim-extra">
        <span class="tres-petit doux">Environ ${R.heuresParPlaque} h chacune (10 × 12 po).</span>
      </div>
    </section>
    <section class="g4" aria-label="Résultat">
      <div class="carte kpi"><p class="surtitre">Plaques</p><p class="valeur">${plan.nbPlaques}</p></div>
      <div class="carte kpi"><p class="surtitre">Heures d'impression</p><p class="valeur">${nombre(Math.round(plan.heuresTotal))}&nbsp;h</p></div>
      <div class="carte kpi"><p class="surtitre">Fin de production</p><p class="valeur" style="font-size:22px">${plan.nbPlaques ? esc(plan.fin.toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'short' })) : '—'}</p></div>
      <div class="carte kpi"><p class="surtitre">Capacité par semaine</p><p class="valeur">${plan.capaciteSemaine}</p><p class="detail">plaques de ${R.heuresParPlaque} h</p></div>
    </section>
    <section class="carte table-boite">
      <div style="min-width:760px">
        <div class="filtres tres-petit" style="margin-bottom:8px">
          <span style="display:inline-flex;align-items:center;gap:6px"><span class="pastille" style="border-radius:3px;background:var(--accent)"></span>Commandes reçues</span>
          <span style="display:inline-flex;align-items:center;gap:6px"><span class="pastille" style="border-radius:3px;background:var(--eau)"></span>Noël à venir (simulation)</span>
          <span style="display:inline-flex;align-items:center;gap:6px"><span class="pastille" style="border-radius:3px;background:var(--balise)"></span>Après le ${esc(dateCourte(R.dernierEnvoi))}</span>
        </div>
        <div style="position:relative;height:22px;margin-left:90px">${ticks.map(t => `<span class="tres-petit doux" style="position:absolute;left:${t.g}%;font-weight:600">${esc(t.t)}</span>`).join('')}</div>
        ${pistes}
        <p class="tres-petit doux" style="margin:8px 0 0 90px">Trait orange : ${esc(dateCourte(R.dernierEnvoi))}, dernier envoi pour une livraison avant Noël. Simulation seulement : rien n'est modifié.</p>
      </div>
    </section>`;
}

/* ---------- Filament ---------- */
function stock(m, couleur) { const b = m.get('filament', 'b-' + couleur); return b ? Number(b.stock) || 0 : 0; }
function vueFilament(ctx) {
  const m = ctx.m;
  const e = etatVue(ctx);
  const fentes = m.liste('filament').filter(f => f.type === 'ams').sort((a, b) => (a.unite + a.n).localeCompare(b.unite + b.n));
  if (!e.fente && fentes[0]) e.fente = fentes[0].id;
  const sel = fentes.find(f => f.id === e.fente);
  const prochaine = fileImpression(m).find(p => p.statut !== 'fini');
  const cmdP = prochaine && m.get('commandes', prochaine.commande);
  const gamme = e.gamme || (cmdP && cmdP.gamme) || 'Boréal';
  const unites = ['A', 'B', 'HT'].map(u => {
    const fs = fentes.filter(f => f.unite === u);
    if (!fs.length) return '';
    return `<section class="carte"><h2 style="font-size:16px">${esc(UNITES[u])}</h2><div class="ams">${fs.map(f => {
      const coul = COULEURS[f.couleur];
      const kg = Number(f.kg) || 0;
      const bas = coul && kg < 0.15;
      return `<button type="button" class="fente" data-act="fente" data-id="${esc(f.id)}" aria-pressed="${f.id === e.fente}" aria-label="${esc(UNITES[u])} emplacement ${f.n} : ${esc(coul ? coul.nom : 'vide')}">
        <span class="tres-petit doux" style="align-self:flex-start;font-weight:700">${f.n}</span>
        <span class="bobine" style="background:${coul ? coul.hex : 'transparent'};${coul ? '' : 'border-style:dashed'}"></span>
        <strong class="petit">${esc(coul ? coul.nom : 'Vide')}</strong>
        <span class="petit num" style="color:${bas ? 'var(--balise)' : 'var(--accent-texte)'}">${coul ? nombre(kg, 1) + ' kg' : '—'}</span>
        <span class="barre${bas ? ' orange' : ''}" style="width:100%;height:6px"><span style="width:${Math.round(Math.min(1, kg) * 100)}%"></span></span>
      </button>`;
    }).join('')}</div></section>`;
  }).join('');
  const amsV = amsDirect(m, (imprimantesActives(reglages(m))[0] || {}).id || 'h2c');
  const besoins = (GAMMES[gamme] || []).map(c => {
    if (amsV) {                 // 1.13 : l'AMS lu en direct a priorité sur le suivi manuel
      const fl = amsV.find(x => x.cleCouleur === c);
      if (!fl) return { c, etat: 'Pas dans l\u2019AMS' + (stock(m, c) ? ' · ' + stock(m, c) + ' sur l\u2019étagère' : ' · aucune bobine'), cls: 'retard' };
      const bas = fl.reste != null && fl.reste >= 0 && fl.reste < 15;
      return { c, etat: fl.fente + (fl.reste != null && fl.reste >= 0 ? ' · ' + Math.round(fl.reste) + ' %' : ''), cls: bas ? 'retard' : 'vert-t' };
    }
    const f = fentes.find(x => x.couleur === c);
    let etat, cls;
    if (!f) { etat = 'Pas chargé' + (stock(m, c) ? ' · ' + stock(m, c) + ' sur l’étagère' : ' · aucune bobine'); cls = 'retard'; }
    else if ((Number(f.kg) || 0) < 0.15) { etat = 'Presque vide · ' + nombre(f.kg, 1) + ' kg'; cls = 'retard'; }
    else { etat = (f.unite === 'HT' ? 'HT' : 'AMS ' + f.unite) + '-' + f.n + ' · ' + nombre(f.kg, 1) + ' kg'; cls = 'vert-t'; }
    return { c, etat, cls };
  });
  const manque = besoins.filter(b => b.cls === 'retard').length;
  const etagere = COULEURS_BASIC.map(k => {
    const s = stock(m, k);
    return `<div class="ligne" style="padding:4px 0">
      <span class="pastille" style="width:18px;height:18px;background:${COULEURS[k].hex}"></span>
      <span class="grow petit">${esc(COULEURS[k].nom)}</span>
      <button type="button" class="btn-ico" data-act="stock" data-c="${k}" data-d="-1" aria-label="Retirer une bobine ${esc(COULEURS[k].nom)}">−</button>
      <strong class="num" style="width:24px;text-align:center;${s ? '' : 'color:var(--balise)'}">${s}</strong>
      <button type="button" class="btn-ico" data-act="stock" data-c="${k}" data-d="1" aria-label="Ajouter une bobine ${esc(COULEURS[k].nom)}">+</button>
    </div>`;
  }).join('');
  const achats = COULEURS_BASIC.filter(k => stock(m, k) === 0).map(k => {
    const b = m.get('filament', 'b-' + k);
    return `<div class="ligne"><span class="pastille" style="width:18px;height:18px;background:${COULEURS[k].hex}"></span><span class="grow petit">${esc(COULEURS[k].nom)}</span>
      <button type="button" class="${b && b.commandee ? 'etiquette vert' : 'btn-2'}" style="${b && b.commandee ? 'cursor:pointer;background:none' : 'min-height:36px;font-size:12px'}" data-act="commandee" data-c="${k}">${b && b.commandee ? 'Commandée' : 'Marquer commandée'}</button></div>`;
  }).join('');
  const coulSel = sel && COULEURS[sel.couleur];
  // 1.13 : contenu réel des 9 fentes (lu par l'agent 1.7) et contrôle de la prochaine plaque
  const R2 = reglages(m);
  const idImp = (imprimantesActives(R2)[0] || {}).id || 'h2c';
  const amsL = amsDirect(m, idImp);
  const kP = cmdP ? controleAms(m, cmdP, idImp) : null;
  const direct = amsL ? `<section class="carte">
      <div class="carte-tete"><h2>AMS en direct de l\u2019imprimante</h2><span class="tres-petit doux">lu par l\u2019ordi de la maison</span></div>
      <div class="ams-liste">${amsL.map(f => `<div class="ligne" style="padding:3px 0">
        <span class="tres-petit doux" style="width:70px">${esc(f.fente)}</span>
        <span class="pastille" style="width:20px;height:20px;background:${f.vide ? 'transparent' : esc(f.couleur || '#ccc')};${f.vide ? 'border:1px dashed var(--bordure)' : ''}"></span>
        <span class="grow petit">${f.vide ? 'Vide' : esc(nomCoul(f.cleCouleur, f.couleur))}${f.type ? ' <span class="tres-petit doux">' + esc(f.type) + '</span>' : ''}${!f.vide && !f.cleCouleur ? ' <span class="tres-petit retard">(pas une couleur PETG Basic connue)</span>' : ''}</span>
        ${f.reste != null && f.reste >= 0 ? `<span class="tres-petit num">${Math.round(f.reste)} %</span>` : ''}
      </div>`).join('')}</div>
      ${cmdP ? (kP && kP.connu ? avisAms(kP, cmdP.numero) : `<p class="tres-petit doux" style="margin:8px 0 0">Couleurs de ${esc(cmdP.numero)} : connues après la production de son .3mf.</p>`) : ''}
    </section>` : `<p class="tres-petit doux" style="margin:0">AMS en direct : l\u2019agent 1.7 sur l\u2019ordi de la maison lit les 9 fentes (imprimante branchée dans Configurer).</p>`;
  return `
    <div class="cote">
      <div class="principal" style="display:flex;flex-direction:column;gap:16px">
        ${direct}
        ${unites || '<p class="vide">Aucun AMS configuré.</p>'}
        ${sel ? `<section class="carte">
          <div class="carte-tete"><h2>${esc(UNITES[sel.unite])} · emplacement ${sel.n} : ${esc(coulSel ? coulSel.nom : 'vide')}</h2>
            <div class="actions">
              <button type="button" class="btn-2" data-act="conso"${coulSel ? '' : ' disabled'}>−100 g</button>
              <button type="button" class="btn" data-act="neuve"${coulSel ? '' : ' disabled'}>Bobine neuve</button>
              <button type="button" class="btn-lien" data-act="vider"${coulSel ? '' : ' disabled'}>Vider</button>
            </div></div>
          <p class="petit doux" style="margin:0 0 8px">Charger une autre couleur (prend une bobine sur l'étagère) :</p>
          <div class="palette">${COULEURS_BASIC.map(k => `<button type="button" data-act="charger" data-c="${k}" aria-pressed="${sel.couleur === k}" style="background:${COULEURS[k].hex}" title="${esc(COULEURS[k].nom)} (${stock(m, k)} en stock)" aria-label="${esc(COULEURS[k].nom)}, ${stock(m, k)} en stock"></button>`).join('')}</div>
        </section>` : ''}
      </div>
      <aside class="lateral" style="display:flex;flex-direction:column;gap:16px">
        <section class="carte">
          <h2>Prêt pour quelle gamme ?</h2>
          <div class="filtres" style="margin-bottom:8px">${NOMS_GAMMES.map(g => `<button type="button" class="puce" data-act="gamme" data-g="${esc(g)}" aria-pressed="${g === gamme}">${esc(g)}</button>`).join('')}</div>
          ${cmdP && !e.gamme ? `<p class="tres-petit doux" style="margin:0 0 6px">Gamme de la prochaine plaque : ${esc(cmdP.numero)}.</p>` : ''}
          <p style="margin:4px 0 6px;font-weight:700" class="${manque ? 'retard' : 'vert-t'}">${manque ? manque + ' couleur' + (manque > 1 ? 's' : '') + ' à régler.' : 'Prêt à imprimer en ' + esc(gamme) + '.'}</p>
          ${besoins.map(b => `<div class="ligne"><span class="pastille" style="width:20px;height:20px;background:${COULEURS[b.c].hex}"></span><span class="grow petit">${esc(COULEURS[b.c].nom)}</span><span class="tres-petit ${b.cls}" style="font-weight:600">${esc(b.etat)}</span></div>`).join('')}
        </section>
        <section class="carte"><h2>Étagère (bobines de 1 kg)</h2>${etagere}</section>
        <section class="carte"><h2>Liste d'achats</h2>${achats || '<p class="vide">Rien à commander.</p>'}</section>
      </aside>
    </div>`;
}
function majFente(ctx, patch) {
  const e = etatVue(ctx);
  ctx.m.modifier('filament', e.fente, patch);
}
function changerStock(m, couleur, delta) {
  const id = 'b-' + couleur;
  const b = m.get('filament', id);
  const n = Math.max(0, (b ? Number(b.stock) || 0 : 0) + delta);
  m.mettre('filament', Object.assign({ id, type: 'bobine', couleur }, b || {}, { stock: n, commandee: delta > 0 ? false : (b ? b.commandee : false) }));
}

/* ---------- Vue ---------- */
// Georama Production depuis le hub (v1.4) : aperçu rapide, .3mf et PDF client, gamme et format au choix.

// 1.12 : numéro de suivi envoyé à Wix (expédition) ; Wix envoie le courriel au client avec le lien de suivi.
function demanderSuiviWix(ctx, c) {
  if (!c.wixId || !c.suivi) { toast('Il faut le numéro de suivi et une commande venue du site.', true); return; }
  ctx.m.mettre('travaux', { id: uid('w'), type: 'suivi-wix', commande: c.id, numero: c.numero, lien: '', options: { suivi: c.suivi, transporteur: 'canadaPost', wixId: c.wixId }, demandePar: ctx.moi, demandeLe: new Date().toISOString() }, true);
  journaliser(ctx.m, 'Suivi ' + c.suivi + ' envoyé à Wix pour ' + c.numero, '#/production/fiche/' + c.id, 'envoi');
  ctx.m.avertir('local');
  const a = agent(ctx.m);
  toast(a.enLigne ? 'Le suivi part vers Wix par l\u2019ordi de la maison.' : 'Suivi enregistré ; il partira vers Wix dès que l\u2019ordi de la maison sera en ligne.', !a.enLigne);
}

function blocSuivi(ctx, c) {
  if (c.livraison === 'recuperation') return '';
  const t = travauxDe(ctx.m, c.id).find(x => x.type === 'suivi-wix');
  const r = t && t.resultat;
  const etat = !t ? '' : !r || r.statut === 'en_cours' ? '<span class="etiquette">Envoi à Wix en cours…</span>'
    : r.statut === 'fait' ? `<span class="etiquette vert">Suivi envoyé à Wix</span>${r.lienSuivi ? ` <a href="${esc(r.lienSuivi)}" target="_blank" rel="noopener" class="tres-petit">Suivre le colis</a>` : ''}`
      : `<span class="etiquette retard" title="${esc(r.message || '')}">Wix : ${esc((r.message || 'erreur').slice(0, 90))}</span>`;
  return `${blocAdresse(c)}<div class="actions" style="margin-top:6px;align-items:center;gap:8px">
    <input type="text" id="suivi-colis" value="${esc(c.suivi || '')}" placeholder="N° de suivi Postes Canada" data-chg="suivi" style="max-width:220px">
    ${c.wixId ? `<button type="button" class="btn-2" data-act="suivi-wix"${c.suivi ? '' : ' disabled title="Entre d’abord le numéro de suivi"'}>Envoyer le suivi à Wix</button>` : '<span class="tres-petit doux">Commande hors site : suivi à envoyer par courriel.</span>'}
    ${etat}
  </div>`;
}

const NOMS_TRAVAUX = { apercu: 'Aperçu rapide', '3mf': 'Production du .3mf', pdf: 'PDF client', rendu: 'Rendu 3D', 'suivi-wix': 'Suivi envoyé à Wix', gabarit: 'Gabarit d’expédition', fiche: 'Fiche de réception', lien3d: 'Lien 3D client', reprise: 'Projet de la soumission', facture: 'Facture' };
// v1.29.0 : gabarit d'expédition (4 coins imprimés qui tiennent la maquette dans sa boîte ; Production 5.03, agent 1.15).
// Mesures en mm gardées sur la commande (c.gabarit) ; par défaut, celles du dernier gabarit fait (souvent la même boîte).
const GABARIT_DEFAUT = { boite: [320, 400, 77], objet: [315, 360, 18], rebord: 30 };
function gabaritDe(m, c) {
  if (c.gabarit) return c.gabarit;
  const der = m.liste('commandes').filter(x => x.gabarit && x.gabarit.le).sort((x, y) => String(y.gabarit.le).localeCompare(String(x.gabarit.le)))[0];
  const g = der ? der.gabarit : GABARIT_DEFAUT;
  return { boite: g.boite.slice(), objet: g.objet.slice(), rebord: g.rebord };
}
function blocGabarit(ctx, c, cap) {
  const g = gabaritDe(ctx.m, c);
  const sansCadre = g.rebord === null;
  const champ = (cle, i, label, val) => `<div class="champ" style="max-width:110px"><label for="gab-${cle}-${i}">${label}</label><input type="number" inputmode="decimal" min="1" step="0.5" id="gab-${cle}-${i}" value="${esc(val)}" data-chg="gabarit" data-cle="${cle}" data-i="${i}"></div>`;
  const pret = cap.gabarit ? '' : ' disabled title="L’ordi de la maison doit avoir l’agent 1.15 et Georama Production 5.03"';
  return `<details class="plus" style="margin-top:12px"${c.gabarit ? ' open' : ''}><summary><strong>Gabarit d’expédition</strong> <span class="tres-petit doux">4 coins imprimés qui tiennent la maquette dans sa boîte</span></summary>
    <p class="tres-petit doux" style="margin:6px 0">Mesures en mm, au pied à coulisse. Boîte : l’intérieur. ${sansCadre ? 'Maquette : sa largeur, sa longueur et sa hauteur la plus haute.' : 'Cadre : l’extérieur, et la largeur du bois autour de la carte (rebord).'}</p>
    <div class="champs">
      ${champ('boite', 0, 'Boîte largeur', g.boite[0])}${champ('boite', 1, 'Boîte longueur', g.boite[1])}${champ('boite', 2, 'Boîte hauteur', g.boite[2])}
    </div>
    <div class="champs">
      ${champ('objet', 0, sansCadre ? 'Maquette largeur' : 'Cadre largeur', g.objet[0])}${champ('objet', 1, sansCadre ? 'Maquette longueur' : 'Cadre longueur', g.objet[1])}${champ('objet', 2, sansCadre ? 'Maquette hauteur' : 'Cadre épaisseur', g.objet[2])}
      ${sansCadre ? '' : champ('rebord', 0, 'Rebord du bois', g.rebord)}
    </div>
    <label class="petit" style="display:flex;gap:6px;align-items:center;margin:6px 0"><input type="checkbox" data-chg="gabarit-sans-cadre"${sansCadre ? ' checked' : ''}> Maquette sans cadre</label>
    ${sansCadre ? '<p class="tres-petit doux" style="margin:0 0 6px">Sans cadre, les coins appuient sur le bord de la maquette : regarder qu’il n’y a pas de relief ou de repère dans les 8 mm du bord, aux coins. Une version moulée sur le relief est à venir.</p>' : ''}
    <div class="actions"><button type="button" class="btn-2" data-act="travail" data-type="gabarit"${pret}>Produire le gabarit</button></div>
    <p class="tres-petit doux" style="margin:6px 0 0">Les fichiers (gabarit_…_4_coins.3mf, coin d’essai, vue d’en haut, coupe) arrivent dans le dossier de la commande. Logo gravé, remplissage 3 %. Pour une nouvelle boîte, imprimer le coin d’essai d’abord.</p>
  </details>`;
}
const FORMATS_PROD = { base: '10 × 12 po', gf4: '20 × 24 po', gf6: '24 × 30 po' };
const GAMMES_PROD = { boreal: 'Boréal', sapiniere: 'Sapinière', arctique: 'Arctique', terre: 'Terre', unie: 'Monochrome' };
function blocProduction(ctx, c, a, petiteIco) {
  const cap = a.capacites || {};
  const choix = ((etatVue(ctx).choixProd || {})[c.id]) || {};
  const sansLien = c.lien ? '' : ' disabled title="Ajoute le lien de la zone dans la commande"';
  const opt = (liste, val) => Object.entries(liste).map(([k, v]) => `<option value="${k}"${k === val ? ' selected' : ''}>${esc(v)}</option>`).join('');
  const R = reglages(ctx.m);
  const actives = imprimantesActives(R);
  const impChoisie = imprimanteDe(R, c);
  const champImp = actives.length > 1
    ? `<div class="champ"><label for="gp-imprimante">Imprimante</label><select id="gp-imprimante" data-chg="imprimante-cmd">${actives.map(i => `<option value="${esc(i.id)}"${i.id === impChoisie ? ' selected' : ''}>${esc(i.nom.replace('Bambu Lab ', ''))}</option>`).join('')}</select></div>`
    : '';
  const vieux = a.installe && cap['3mf'] && !cap.apercu
    ? '<p class="tres-petit doux" style="margin:6px 0 0">L’ordi de la maison a une ancienne version de l’agent : seul « Produire le .3mf » marche (réglages du lien). Mets l’agent à jour pour l’aperçu, le PDF, la gamme et le format.</p>' : '';
  return `<div class="bloc-prod" style="margin-top:14px;padding-top:12px;border-top:1px solid var(--bordure)">
    <h3 class="petit" style="margin:0 0 8px">Georama Production</h3>
    <div class="champs">
      <div class="champ"><label for="gp-format">Format</label><select id="gp-format" data-chg="choix-prod" data-cle="format"><option value="">Celui du lien</option>${opt(FORMATS_PROD, choix.format)}</select></div>
      <div class="champ"><label for="gp-gamme">Gamme de couleurs</label><select id="gp-gamme" data-chg="choix-prod" data-cle="gamme"><option value="">Celle du lien</option>${opt(GAMMES_PROD, choix.gamme)}</select></div>
      ${champImp}
    </div>
    <div class="actions" style="margin-top:10px">
      <button type="button" class="btn-2" data-act="travail" data-type="apercu"${sansLien}>Aperçu rapide</button>
      <button type="button" class="btn" data-act="travail" data-type="3mf"${sansLien}>${petiteIco('eclair')} Produire le .3mf</button>
      <button type="button" class="btn-2" data-act="travail" data-type="pdf"${sansLien}>PDF client</button>
      <a class="btn-lien seulement-ordi" href="#/production/georama/${esc(c.id)}">Ouvrir dans Georama Production (cet ordi)</a>
    </div>
    <details class="plus"><summary>Aide</summary><p class="tres-petit doux" style="margin:4px 0 0">Fait sur l’ordi de la maison. Aperçu : quelques minutes. .3mf : jusqu’à quelques heures, puis tranchage tout seul (environ 15 min par plaque). Le PDF reprend le dernier calcul (et le rendu 3D s’il y en a un). Pour la carte, les repères et les couleurs une à une : Georama Production sur l’ordi.</p></details>
    ${blocGabarit(ctx, c, cap)}
    ${vieux}
  </div>`;
}

// Georama Production intégré au hub (v1.6, ordinateur seulement) : l'interface du programme local
// (http://127.0.0.1:8765, sur l'ordi où l'on se trouve) dans un cadre qui reste ouvert pendant qu'on
// navigue dans le hub. Le programme démarre avec le bouton « Démarrer » (lien georama-production:).
const PROD_URL = 'http://127.0.0.1:8765/';
let cadre = null, cadreSrc = '';
function cadreProduction() {
  if (!cadre) {
    cadre = document.createElement('iframe');
    cadre.id = 'cadre-production';
    cadre.title = 'Georama Production';
    cadre.setAttribute('allow', 'clipboard-read; clipboard-write; fullscreen; local-network-access; local-network; loopback-network');
    cadre.style.cssText = 'position:fixed;border:1px solid var(--bordure);z-index:15;display:none;background:#2A2F2B;border-radius:8px';
    document.body.appendChild(cadre);
    window.addEventListener('resize', placerCadre);
    window.addEventListener('scroll', placerCadre, true);
    // Une fenêtre du hub (ex. choisir une commande) cache le cadre ; il revient quand elle se ferme.
    const modal = document.getElementById('modal');
    if (modal) modal.addEventListener('close', () => setTimeout(placerCadre, 0));
  }
  return cadre;
}
// v1.8.2 : les outils de Georama Production vont dans la colonne d'icônes du hub (rien en haut de la page).
export function outilsProd(ctx) {
  const c = ctx.route.id ? ctx.m.get('commandes', ctx.route.id) : null;
  const max = modeProdMax();
  return `<div class="outils-prod" role="group" aria-label="Georama Production">
      <button type="button" class="icone-barre${c ? ' actif' : ''}" data-act="gp-choisir" title="${c ? 'Commande ' + esc(c.numero) + ' · ' + esc(c.client) + ' (changer)' : 'Choisir une commande'}" aria-label="Choisir une commande">${ico('dossier')}</button>
      <button type="button" class="icone-barre" data-act="gp-recharger" title="Recharger Georama Production" aria-label="Recharger Georama Production">${ico('recharger')}</button>
      <button type="button" class="icone-barre" data-act="gp-agrandir" aria-pressed="${max}" title="${max ? 'Réduire : revoir le menu du hub' : 'Agrandir : cacher le menu du hub'}" aria-label="${max ? 'Réduire' : 'Agrandir'}">${ico(max ? 'reduire' : 'agrandir')}</button>
    </div>`;
}
function choisirCommande(ctx) {
  const actuelle = ctx.route.id || '';
  const cmds = ctx.m.liste('commandes').filter(x => ACTIVES.includes(x.statut) && x.lien).sort((a, b) => String(a.promise || '9').localeCompare(String(b.promise || '9')));
  const ligne = (id, titre, sous) => `<button type="button" class="ligne ligne-btn" data-gp-cmd="${esc(id)}" style="border-radius:6px;padding:10px 12px${id === actuelle ? ';background:var(--fond)' : ''}">
      <span class="grow"><strong>${esc(titre)}</strong>${sous ? `<br><span class="petit doux">${esc(sous)}</span>` : ''}</span>${id === actuelle ? '<span class="etiquette vert">Ouverte</span>' : ''}</button>`;
  const { form } = ouvrirFenetre({
    titre: 'Ouvrir une commande dans Georama Production', pied: false,
    corps: `<p class="petit doux" style="margin:0 0 10px">Son lien et son numéro se chargent tout seuls. Ce qui est produit arrive dans sa fiche.</p>
      <div style="display:flex;flex-direction:column;gap:2px;max-height:60vh;overflow:auto">
        ${ligne('', 'Aucune commande', 'Nouvelle zone, ou coller un lien à la main')}
        ${cmds.map(c => ligne(c.id, c.numero + ' · ' + c.client, [c.lieu, promiseTexte(c).replace(/<[^>]+>/g, '')].filter(Boolean).join(' · '))).join('')}
      </div>
      ${cmds.length ? '' : '<p class="petit doux" style="margin:10px 0 0">Aucune commande en cours n’a de lien de visualisation.</p>'}`,
  });
  form.addEventListener('click', ev => {
    const b = ev.target.closest('[data-gp-cmd]');
    if (!b) return;
    document.getElementById('modal').close();
    location.hash = '#/production/georama' + (b.dataset.gpCmd ? '/' + b.dataset.gpCmd : '');
  });
}
// « Agrandir » : cache aussi le menu et les onglets du hub (retenu sur cet ordi).
const CLE_MAX = 'georama-hub-prod-max';
export function modeProdMax() { try { return localStorage.getItem(CLE_MAX) === '1'; } catch (e) { return false; } }
function basculerMax() {
  const v = !modeProdMax();
  try { localStorage.setItem(CLE_MAX, v ? '1' : '0'); } catch (e) { /* navigation privée */ }
  document.body.classList.toggle('mode-prod-max', v);
  document.querySelectorAll('[data-act="gp-agrandir"]').forEach(b => {
    b.innerHTML = ico(v ? 'reduire' : 'agrandir');
    b.title = v ? 'Réduire : revoir le menu du hub' : 'Agrandir : cacher le menu du hub';
    b.setAttribute('aria-label', v ? 'Réduire' : 'Agrandir');
    b.setAttribute('aria-pressed', String(v));
  });
  placerCadre();
}
export function placerCadre() {
  if (!cadre) return;
  const z = document.getElementById('zone-production');
  const visible = z && z.dataset.pret && !document.getElementById('modal').open ? cadre : null;
  if (!visible) { cadre.style.display = 'none'; return; }
  const r = z.getBoundingClientRect();
  // v1.14.7 : avec la taille de l'interface (zoom de 70 à 110 %), getBoundingClientRect donne des pixels à l'écran
  // alors que le style du cadre est de nouveau multiplié par le zoom : on divise par le rapport écran / mise en page.
  const k = z.offsetWidth ? (r.width / z.offsetWidth) || 1 : 1;
  Object.assign(visible.style, { display: 'block', left: r.left / k + 'px', top: r.top / k + 'px', width: r.width / k + 'px', height: r.height / k + 'px' });
}
async function serveurPret() {
  try { await fetch(PROD_URL + 'api/infos', { mode: 'no-cors', cache: 'no-store' }); return true; } catch (e) { return false; }
}
function vueGeorama(ctx) {
  const c = ctx.route.id ? ctx.m.get('commandes', ctx.route.id) : null;
  const cmds = ctx.m.liste('commandes').filter(x => ACTIVES.includes(x.statut) && x.lien).sort((a, b) => String(a.promise || '9').localeCompare(String(b.promise || '9')));
  const max = modeProdMax();
  return `<div class="barre-prod seulement-ordi">
      <label for="gp-commande" class="sr">Commande</label>
      <select id="gp-commande" data-chg="gp-commande" title="Ce qui est produit ici arrive tout seul dans la fiche de la commande (même numéro)."><option value="">Aucune commande</option>${cmds.map(x => `<option value="${esc(x.id)}"${c && c.id === x.id ? ' selected' : ''}>${esc(x.numero)} · ${esc(x.client)}</option>`).join('')}</select>
      ${c ? `<a class="btn-lien petit" href="#/production/fiche/${esc(c.id)}">Fiche de ${esc(c.numero)}</a>` : ''}
      <button type="button" class="btn-ico" data-act="gp-recharger" title="Recharger Georama Production" aria-label="Recharger Georama Production">${ico('recharger')}</button>
      <button type="button" class="btn-ico" data-act="gp-agrandir" aria-pressed="${max}" title="${max ? 'Réduire : revoir le menu du hub' : 'Agrandir : cacher le menu du hub'}" aria-label="${max ? 'Réduire' : 'Agrandir'}">${ico(max ? 'reduire' : 'agrandir')}</button>
    </div>
    <div id="zone-production" class="zone-production">
      <div id="gp-etat" class="petit doux">Recherche de Georama Production sur cet ordi…</div>
    </div>
    <p class="tres-petit doux seulement-mobile" style="margin:0">Georama Production s’utilise sur un ordinateur. Sur le cellulaire : boutons « Aperçu rapide », « Produire le .3mf » et « PDF client » dans la fiche de la commande.</p>`;
}
async function monterGeorama(ctx) {
  const z = document.getElementById('zone-production');
  if (!z) return;
  const sousVue = ctx.route.sous;
  const etat = document.getElementById('gp-etat');
  const c = ctx.route.id ? ctx.m.get('commandes', ctx.route.id) : null;
  const src = PROD_URL + (c && c.lien ? '?lien=' + encodeURIComponent(c.lien) + '&numero=' + encodeURIComponent(c.numero || '') : '');
  const e0 = etatVue(ctx);
  const ok = e0.forcerCadre || await serveurPret();
  if (!z.isConnected) return;
  if (ok) {
    const f = cadreProduction();
    if (cadreSrc !== src) { f.src = src; cadreSrc = src; }
    z.dataset.pret = '1';
    if (etat) etat.textContent = '';
    placerCadre();
    return;
  }
  const e = etatVue(ctx);
  const attend = e.demarrage && Date.now() - e.demarrage < 90000;
  etat.innerHTML = attend
    ? 'Démarrage de Georama Production… (jusqu’à une minute la première fois)'
    : `<p style="margin:0 0 12px"><strong>Georama Production n’est pas ouvert sur cet ordi</strong><br><span class="petit doux">(ou Chrome n’a pas encore permis au hub de le voir).</span></p>
       <div class="actions" style="justify-content:center">
         <button type="button" class="btn" data-act="gp-demarrer">Démarrer Georama Production</button>
         <button type="button" class="btn-2" data-act="gp-forcer">Afficher ici quand même</button>
         <a class="btn-2" href="${esc(src)}" target="_blank" rel="noopener">Ouvrir dans un onglet</a>
       </div>
       <p class="tres-petit doux" style="margin:12px 0 0">Si Chrome demande d’autoriser l’accès aux « applis et services de cet appareil » ou au « réseau local » : clique <strong>Autoriser</strong>.<br>
       La première fois sur un ordi : double-clique sur « Installer le bouton du hub.cmd »<br>dans OneDrive › 04_Operations… › 05_Georama-production › georama-production.</p>`;
  if (attend) { clearTimeout(e.minuterieGp); e.minuterieGp = setTimeout(() => { if (ctx.route.sous === sousVue) monterGeorama(ctx); }, 3000); }
}

export default {
  titre: 'Production',
  render(ctx) {
    const sous = ctx.route.sous;
    const ong = (id, nom) => `<a href="#/production${id ? '/' + id : ''}"${sous === id ? ' aria-current="page"' : ''}>${nom}</a>`;
    const titres = { '': 'File d’impression', fiche: 'Fiche de production', planification: 'Planification', filament: 'Filament et AMS', regles: 'Règles d’impression', liens3d: 'Liens 3D clients', georama: 'Georama Production' };
    const corps = sous === 'fiche' ? vueFiche(ctx) : sous === 'planification' ? vuePlanif(ctx) : sous === 'filament' ? vueFilament(ctx) : sous === 'regles' ? vueRegles(ctx) : sous === 'liens3d' ? vueLiens3d(ctx) : sous === 'georama' ? vueGeorama(ctx) : vueFile(ctx);
    return `<header class="entete">
        <div><p class="surtitre">Production</p><h1 class="titre-1">${titres[sous] || titres['']}</h1></div>
        <div class="actions">${sous !== 'georama' ? '<a class="btn-2 seulement-ordi" href="#/production/georama">Georama Production</a>' : ''}</div>
      </header>
      <nav class="onglets" aria-label="Sections de la production">${ong('', 'File d’impression')}${ong('fiche', 'Fiche de production')}${ong('planification', 'Planification')}${ong('filament', 'Filament et AMS')}${ong('regles', 'Règles d’impression')}${ong('liens3d', 'Liens 3D')}<a class="seulement-ordi" href="#/production/georama"${sous === 'georama' ? ' aria-current="page"' : ''}>Georama Production</a></nav>
      ${corps}`;
  },
  actions: {
    ...actionsVerif,
    'fl-tri': (ctx, el) => { try { localStorage.setItem(CLE_TRI, el.getAttribute('data-tri')); } catch (e) { /* rien */ } ctx.rendre(); },
    'fl-ouvrir': ctx => { const e = etatVue(ctx); e.listeOuverte = !e.listeOuverte; ctx.rendre(); },
    'fl-etape': (ctx, el) => {
      const x = document.getElementById('et-' + el.getAttribute('data-etape'));
      if (x) { x.closest('.etape').scrollIntoView({ block: 'center', behavior: 'smooth' }); x.focus({ preventScroll: true }); }
    },
    filtre: (ctx, el) => { etatVue(ctx).filtre = el.getAttribute('data-filtre'); ctx.rendre(); },
    lancer: (ctx, el) => lancer(ctx, el.getAttribute('data-id'), el.getAttribute('data-imp')),
    terminer: (ctx, el) => terminer(ctx, el.getAttribute('data-id')),
    'statut-plaque': (ctx, el) => changerStatutPlaque(ctx, el.getAttribute('data-id'), el.getAttribute('data-statut')),
    monter: (ctx, el) => deplacer(ctx, el.getAttribute('data-id'), -1),
    descendre: (ctx, el) => deplacer(ctx, el.getAttribute('data-id'), 1),
    modifier: (ctx, el) => ouvrirCommande(ctx, el.getAttribute('data-id')),
    courriel: (ctx, el) => ouvrirCourriel(ctx, el.getAttribute('data-id'), el.getAttribute('data-modele') || undefined),
    chrono: ctx => {
      const c = ficheCourante(ctx);
      const ch = lireChrono();
      if (ch[c.id]) {
        const min = Math.max(1, Math.round((Date.now() - ch[c.id]) / 60000));
        delete ch[c.id];
        ecrireChrono(ch);
        ctx.m.modifier('commandes', c.id, { tempsMin: (Number(c.tempsMin) || 0) + min });
        toast(min + ' min ajoutées à ' + c.numero + '.');
      } else { ch[c.id] = Date.now(); ecrireChrono(ch); ctx.rendre(); }
    },
    'piece-plus': (ctx, el) => compterPiece(ctx, el, 1),
    'piece-moins': (ctx, el) => compterPiece(ctx, el, -1),
    'pieces-toutes': ctx => {
      const c = ficheCourante(ctx), b = bilanAccessoires(c);
      if (confirm('Marquer les ' + (b.total - b.faites) + ' pièces qui restent comme imprimées ?')) majAccessoires(ctx, c, avecFaits(c, null, null, Infinity));
    },
    'chemin-gabarits': async () => {
      try { await navigator.clipboard.writeText('%USERPROFILE%\\OneDrive - Georama\\' + DOSSIER_GABARITS + '\\' + PROJET_GABARITS); toast('Chemin copié. Colle-le dans la barre d’adresse de l’Explorateur Windows.'); }
      catch (e) { toast('Copie impossible. Dossier : ' + DOSSIER_GABARITS, true); }
    },
    'ajout-temps': ctx => {
      const c = ficheCourante(ctx);
      ctx.m.mettre('temps', { id: uid('h'), qui: ctx.moi, date: aujourdhui(), minutes: 15, categorie: 'Production', commande: c.id, note: c.numero }, true);
      ctx.m.modifier('commandes', c.id, { tempsMin: (Number(c.tempsMin) || 0) + 15 });
    },
    'gp-agrandir': () => basculerMax(),
    'gp-choisir': ctx => choisirCommande(ctx),
    'gp-recharger': ctx => {
      if (cadre && cadreSrc) { const src = cadreSrc; cadre.src = 'about:blank'; setTimeout(() => { cadre.src = src; }, 50); }
      else monterGeorama(ctx);
    },
    'regles-relire': ctx => chargerRegles(ctx, true),
    'gp-forcer': ctx => { etatVue(ctx).forcerCadre = true; monterGeorama(ctx); },
    'gp-demarrer': ctx => {
      etatVue(ctx).demarrage = Date.now();
      location.href = 'georama-production:ouvrir';
      setTimeout(() => monterGeorama(ctx), 1500);
    },
    travail: (ctx, el) => {
      const c = ficheCourante(ctx);
      const type = el.getAttribute('data-type');
      const options = {};
      if (type === 'gabarit') {                           // v1.29.0 : mesures de la boîte et du cadre
        const g = gabaritDe(ctx.m, c);
        if ([...g.boite, ...g.objet].some(v => !(Number(v) > 0)) || (g.rebord !== null && !(Number(g.rebord) > 0))) { toast('Entre toutes les mesures du gabarit (en mm).', true); return; }
        options.gabarit = { boite: g.boite.map(Number), objet: g.objet.map(Number), rebord: g.rebord === null ? null : Number(g.rebord) };
        ctx.m.modifier('commandes', c.id, { gabarit: Object.assign({}, options.gabarit, { le: new Date().toISOString() }) }, true);
      } else if (type !== 'rendu' && type !== 'fiche') {
        const f = document.getElementById('gp-format'), g = document.getElementById('gp-gamme');
        if (f && f.value) options.format = f.value;
        if (g && g.value) options.gamme = g.value;
        etatVue(ctx).choixProd = Object.assign({}, etatVue(ctx).choixProd, { [c.id]: options });
      }
      // v1.21.0 : les mesures du cadre partent avec la demande ; Production les applique toute seule.
      if (type === '3mf' || type === 'apercu') {
        options.imprimante = imprimanteDe(reglages(ctx.m), c);   // v1.28.0 (agent 1.14 : --imprimante)
        const oc = optionsCadre(c);
        if (oc && oc.mesure) options.cadre = oc;
        else if (oc && type === '3mf' && !confirm('Le cadre de ' + c.numero + ' n’est pas encore mesuré (section Encadrement).\n\nProduire quand même le .3mf avec la bordure par défaut de 5 mm ?')) return;
      }
      ctx.m.mettre('travaux', { id: uid('w'), type, commande: c.id, numero: c.numero, lien: c.lien || '', options, demandePar: ctx.moi, demandeLe: new Date().toISOString() }, true);
      journaliser(ctx.m, ({ apercu: 'Aperçu rapide demandé pour ', '3mf': 'Production du .3mf demandée pour ', pdf: 'PDF client demandé pour ', gabarit: 'Gabarit d’expédition demandé pour ', fiche: 'Fiche de réception demandée pour ' }[type] || 'Rendu 3D demandé pour ') + c.numero, '#/production/fiche/' + c.id, 'travail');
      ctx.m.avertir('local');
      const a = agent(ctx.m);
      toast(a.enLigne ? 'Demande envoyée à l\u2019ordi de la maison.' : 'Demande enregistrée. L\u2019ordi de la maison s\u2019en occupera dès qu\u2019il sera en ligne.', !a.enLigne);
    },
    facture: (ctx, el) => ouvrirFacture(ctx, el.getAttribute('data-id')),
    'facture-recu': (ctx, el) => noterPaiement(ctx, el.getAttribute('data-id')),
    'reprise-refaire': (ctx, el) => refaireReprise(ctx, el.getAttribute('data-id')),
    'l3d-faire': (ctx, el) => demanderLien3d(ctx, el.getAttribute('data-dossier'), false),
    'l3d-retirer': (ctx, el) => {
      if (confirm('Retirer ce lien 3D ? Le client ne pourra plus ouvrir la maquette. Un nouveau lien serait différent.')) demanderLien3d(ctx, el.getAttribute('data-dossier'), true);
    },
    'l3d-copier': (ctx, el) => navigator.clipboard.writeText(el.getAttribute('data-url')).then(() => toast('Lien copié. Colle-le dans ton courriel au client.'), () => toast('Copie refusée par le navigateur. Ouvre le lien et copie son adresse.', true)),
    'l3d-tous': ctx => { etatVue(ctx).liens3dTous = true; ctx.rendre(); },
    'fiche-imprimer': (ctx, el) => imprimerPdf(el.dataset.url),
    'cadre-voir': (ctx, el, ev) => { if (ev) ev.preventDefault(); const z = document.getElementById('encadrement'); if (z) z.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
    'alertes-activer': ctx => activerAlertes().then(() => ctx.rendre()),
    'alertes-couper': ctx => { couperSonnerie(); ctx.rendre(); },
    'alertes-tester': () => import('../alertes-tranchage.js').then(x => x.sonner()),
    'travail-annuler': (ctx, el) => {
      const id = el.getAttribute('data-id'); const t = ctx.m.get('travaux', id);
      if (!t || !confirm('Annuler ce travail en attente (' + (NOMS_TRAVAUX[t.type] || t.type) + ') ?')) return;
      ctx.m.supprimer('travaux', id);
      journaliser(ctx.m, (NOMS_TRAVAUX[t.type] || t.type) + ' annulé pour ' + (t.numero || ''), '#/production/fiche/' + t.commande, 'travail');
      ctx.m.avertir('local');
      toast('Travail annulé : l’ordi de la maison ne le fera pas.');
    },
    'cadre-ajouter': ctx => majEncadrement(ctx, { actif: true }),
    'cadre-retirer': ctx => majEncadrement(ctx, { actif: false }),
    'cadre-copier': ctx => {
      const c = ficheCourante(ctx), t = c ? resumeCadre(c) : '';
      if (!t) return;
      navigator.clipboard.writeText(t).then(() => toast('Résumé de l’encadrement copié.'), () => toast('Copie refusée par le navigateur.', true));
    },
    'copier-adresse': (ctx, el) => { const c = ctx.m.get('commandes', el.getAttribute('data-id')); if (c) copierAdresse(c.adresse); },
    'suivi-wix': (ctx) => { const c = ficheCourante(ctx); if (c) { demanderSuiviWix(ctx, c); ctx.rendre(); } },
    'rafraichir-fichiers': ctx => { const c = ficheCourante(ctx); if (c) chargerFichiers(ctx, c, true); },
    'voir-image': (ctx, el) => ouvrirFenetre({ titre: el.getAttribute('data-nom'), pied: false, large: true, corps: `<div class="visionneuse"><img src="${esc(el.getAttribute('data-url'))}" alt="Rendu 3D"></div><p class="tres-petit doux" style="margin:10px 0 0">Rendu d'aperçu fait par l'ordi de la maison à partir du .3mf. Les couleurs suivent les filaments du fichier.</p>` }),
    'sim-h3c': ctx => { const e = etatVue(ctx); e.simH3C = !e.simH3C; ctx.rendre(); },
    fente: (ctx, el) => { etatVue(ctx).fente = el.getAttribute('data-id'); ctx.rendre(); },
    gamme: (ctx, el) => { etatVue(ctx).gamme = el.getAttribute('data-g'); ctx.rendre(); },
    stock: (ctx, el) => changerStock(ctx.m, el.getAttribute('data-c'), Number(el.getAttribute('data-d'))),
    commandee: (ctx, el) => {
      const k = el.getAttribute('data-c');
      const b = ctx.m.get('filament', 'b-' + k);
      ctx.m.mettre('filament', Object.assign({ id: 'b-' + k, type: 'bobine', couleur: k, stock: 0 }, b || {}, { commandee: !(b && b.commandee) }));
    },
    conso: ctx => { const f = ctx.m.get('filament', etatVue(ctx).fente); majFente(ctx, { kg: Math.max(0, Math.round(((Number(f.kg) || 0) - 0.1) * 10) / 10) }); },
    vider: ctx => majFente(ctx, { couleur: '', kg: 0 }),
    neuve: ctx => chargerCouleur(ctx, ctx.m.get('filament', etatVue(ctx).fente).couleur),
    charger: (ctx, el) => chargerCouleur(ctx, el.getAttribute('data-c')),
  },
  changes: {
    'fl-cherche': (ctx, el) => { etatVue(ctx).cherche = el.value; filtrerListe(ctx); },
    'verif-cocher': (ctx, el) => { const c = ficheCourante(ctx); if (c) changerVerif(ctx, c, agent(ctx.m), el.checked); },
    'gp-commande': (ctx, el) => { location.hash = '#/production/georama' + (el.value ? '/' + el.value : ''); },
    'l3d-titre': (ctx, el) => { const e = etatVue(ctx); e.titres3d = Object.assign({}, e.titres3d, { [el.getAttribute('data-dossier')]: el.value }); },
    suivi: (ctx, el) => { const c = ficheCourante(ctx); if (c) { ctx.m.modifier('commandes', c.id, { suivi: el.value.trim() }, true); ctx.m.avertir('local'); ctx.rendre(); } },
    'cadre-mesure': (ctx, el) => {
      const [k, v] = valeurCadre(el);
      majEncadrement(ctx, { [k]: v });
      // v1.21.0 : « Cadre fait et mesuré » coché : le .3mf est refait tout seul avec la bonne bordure.
      if (k === 'pret' && v) relancer3mfCadre(ctx, ficheCourante(ctx));
    },
    'imprimante-cmd': (ctx, el) => {
      const c = ficheCourante(ctx);
      if (!c) return;
      ctx.m.modifier('commandes', c.id, { imprimante: el.value }, true);
      ctx.m.avertir('local');
      const nom = ((reglages(ctx.m).imprimantes.find(i => i.id === el.value) || {}).nom || el.value).replace('Bambu Lab ', '');
      toast(c.numero + ' : le prochain .3mf sera préparé et tranché pour la ' + nom + '.');
    },
    gabarit: (ctx, el) => {                                // v1.29.0
      const c = ficheCourante(ctx);
      if (!c) return;
      const g = gabaritDe(ctx.m, c);
      const cle = el.getAttribute('data-cle'), i = Number(el.getAttribute('data-i')) || 0;
      const v = Number(String(el.value).replace(',', '.'));
      const n = { boite: g.boite.slice(), objet: g.objet.slice(), rebord: g.rebord, le: g.le };
      if (cle === 'rebord') n.rebord = v; else n[cle][i] = v;
      ctx.m.modifier('commandes', c.id, { gabarit: n }, true);
      ctx.m.avertir('local');
    },
    'gabarit-sans-cadre': (ctx, el) => {
      const c = ficheCourante(ctx);
      if (!c) return;
      const g = gabaritDe(ctx.m, c);
      ctx.m.modifier('commandes', c.id, { gabarit: Object.assign({}, g, { rebord: el.checked ? null : (GABARIT_DEFAUT.rebord) }) }, true);
      ctx.m.avertir('local');
      ctx.rendre();
    },
    'choix-prod': (ctx, el) => {
      const c = ficheCourante(ctx);
      if (!c) return;
      const e = etatVue(ctx);
      e.choixProd = Object.assign({}, e.choixProd, { [c.id]: Object.assign({}, (e.choixProd || {})[c.id], { [el.getAttribute('data-cle')]: el.value }) });
    },
    piece: (ctx, el) => { const c = ficheCourante(ctx); majAccessoires(ctx, c, avecFaits(c, el.getAttribute('data-article'), el.getAttribute('data-cle'), el.checked ? 1 : 0)); },
    etape: (ctx, el) => {
      const c = ficheCourante(ctx);
      const id = el.getAttribute('data-etape');
      let n = marquerEtape(ctx.m, c, id, el.checked, ctx.moi);
      if (id === '3mf' && el.checked) plaquesDe(ctx.m, c.id).filter(p => p.statut === 'a3mf').forEach(p => ctx.m.modifier('plaques', p.id, { statut: 'prete' }, true));
      // v1.30.1 : « Imprimer les plaques » se coche aussi à la main (plaques marquées imprimées) ; décocher remet celles-là en « Prête ».
      if (id === 'impression') {
        const pl = plaquesDe(ctx.m, c.id);
        if (el.checked) {
          const reste = pl.filter(p => p.statut !== 'fini');
          if (reste.length && !confirm('Marquer ' + (estAccessoires(c) ? 'toutes les pièces' : reste.length > 1 ? 'les ' + reste.length + ' plaques' : 'la plaque') + ' de ' + c.numero + ' comme imprimée' + (reste.length > 1 || estAccessoires(c) ? 's' : '') + ' ?')) { el.checked = false; n = marquerEtape(ctx.m, n, 'impression', false, ctx.moi); ctx.rendre(); return; }
          if (accessoiresDe(c).length) n = ctx.m.modifier('commandes', c.id, { accessoires: avecFaits(c, null, null, Infinity) }, true);
          reste.forEach(p => ctx.m.modifier('plaques', p.id, { statut: 'fini', finLe: new Date().toISOString(), finManuelle: true, statutAvant: p.statut }, true));
          if (n.statut === 'production' || n.statut === 'nouvelle') n = ctx.m.modifier('commandes', c.id, { statut: 'finition' }, true);
          journaliser(ctx.m, n.numero + ' : plaques marquées imprimées à la main par ' + ctx.moi, '#/production/fiche/' + c.id, 'production');
        } else {
          const remises = pl.filter(p => p.statut === 'fini' && p.finManuelle);
          remises.forEach(p => ctx.m.modifier('plaques', p.id, { statut: p.statutAvant || 'prete', finLe: null, finManuelle: false, statutAvant: null }, true));
          if (remises.length && n.statut === 'finition') n = ctx.m.modifier('commandes', c.id, { statut: 'production' }, true);
        }
      }
      if (id === 'envoi') {
        if (el.checked) {
          n = ctx.m.modifier('commandes', c.id, { statut: c.livraison === 'recuperation' ? 'livree' : 'expediee', expedieeLe: aujourdhui() }, true);
          journaliser(ctx.m, n.numero + (n.statut === 'livree' ? ' récupérée par ' : ' expédiée à ') + n.client, '#/production/fiche/' + n.id, 'envoi');
          if (n.statut === 'expediee' && n.wixId && n.suivi && !travauxDe(ctx.m, c.id).some(x => x.type === 'suivi-wix')) demanderSuiviWix(ctx, n);
          setTimeout(() => celebrer(ctx, n), 500);
        }
        else if (['expediee', 'livree'].includes(c.statut)) n = ctx.m.modifier('commandes', c.id, { statut: 'finition' }, true);
      }
      if (id === 'commande' && el.checked && c.statut === 'approbation') ctx.m.modifier('commandes', c.id, { statut: 'production' }, true);
      ctx.m.avertir('local');
    },
    'sim-hpj': (ctx, el) => { etatVue(ctx).hpj = Number(el.value); ctx.rendre(); },
    'sim-extra': (ctx, el) => { etatVue(ctx).extra = Number(el.value); ctx.rendre(); },
  },
  apres(ctx) {
    majBarres();
    if (ctx.route.sous === 'fiche') { const c = ficheCourante(ctx); if (c) { placerListe(ctx, c); chargerFichiers(ctx, c); } }
    if (ctx.route.sous === 'georama') monterGeorama(ctx);
    if (ctx.route.sous === 'regles') chargerRegles(ctx);
    clearInterval(ctx.etat.minuterieProd);
    if (ctx.route.vue === 'production' && (ctx.route.sous === '' || ctx.route.sous === 'fiche')) {
      ctx.etat.minuterieProd = setInterval(() => {
        if (document.getElementById('modal').open) return;
        if (ctx.route.vue === 'production') ctx.rendre(); else clearInterval(ctx.etat.minuterieProd);
      }, 60000);
    }
  },
};

function compterPiece(ctx, el, delta) {
  const c = ficheCourante(ctx), id = el.getAttribute('data-article'), cle = el.getAttribute('data-cle');
  const p = piecesCommande(c).find(x => x.a.id === id && x.cle === cle);
  if (p) majAccessoires(ctx, c, avecFaits(c, id, cle, p.fait + delta));
}
function chargerCouleur(ctx, couleur) {
  const m = ctx.m;
  if (!couleur) return;
  if (stock(m, couleur) < 1) { toast('Aucune bobine ' + COULEURS[couleur].nom.toLowerCase() + ' sur l’étagère. Elle est dans la liste d’achats.', true); return; }
  changerStock(m, couleur, -1);
  majFente(ctx, { couleur, kg: 1 });
  toast('Bobine ' + COULEURS[couleur].nom.toLowerCase() + ' chargée (1 kg).');
}
function deplacer(ctx, id, sens) {
  const m = ctx.m;
  const file = fileImpression(m);
  const i = file.findIndex(p => p.id === id);
  const j = i + sens;
  if (i < 0 || j < 0 || j >= file.length) return;
  // Renuméroter toute la file pour éviter les rangs égaux.
  const ordre = file.map(p => p.id);
  [ordre[i], ordre[j]] = [ordre[j], ordre[i]];
  ordre.forEach((pid, k) => { const p = m.get('plaques', pid); if (p.rang !== k + 1) m.modifier('plaques', pid, { rang: k + 1 }, true); });
  m.avertir('local');
}
export { estActive, initiales, versDate };
