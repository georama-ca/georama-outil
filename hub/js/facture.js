// Facture au client (v1.33.0, agent 1.20, Production 5.84). Après « Client a accepté », le hub propose la facture : paiement
// complet avant l'impression, par carte (lien Wix créé par l'ordi de la maison, une seule utilisation), virement Interac ou virement
// bancaire (spécimen de chèque ajouté à la fin du PDF). Une commande garde le même numéro de facture.
import { esc, ico, ouvrirFenetre, fermerFenetre, toast, uid, aujourdhui, ajouterJours, argent, dateCourte, options } from './ui.js';
import { reglages, totalHT, taxesDe, travauxDe, agent, journaliser, factureWix, jourPaiement, adresseTexte } from './donnees.js';

const cents = x => Math.round(x * 100) / 100;
export function montantsFacture(m, c) {
  const ht = totalHT(c), t = taxesDe(ht, reglages(m).taxes), total = cents(ht + t.tps + t.tvq);
  const wix = factureWix(m, c).reduce((s, p) => s + Math.max(0, Number(p.montant) - (Number(p.rembourse) || 0)), 0);
  const recu = c.payee ? total : Math.min(total, cents(Math.max(Number(c.acompteRecu) || 0, wix)));
  return { total, wix: cents(wix), recu, solde: cents(total - recu) };
}
function numeroFacture(m, c) {
  if (c.facture && c.facture.numero) return c.facture.numero;
  const an = aujourdhui().slice(0, 4);
  const n = m.liste('commandes').reduce((x, y) => { const r = new RegExp('^F-' + an + '-(\\d+)$').exec((y.facture || {}).numero || ''); return r ? Math.max(x, Number(r[1])) : x; }, 0);
  return 'F-' + an + '-' + String(n + 1).padStart(3, '0');
}
export function travailFacture(m, c) { return travauxDe(m, c.id).find(t => t.type === 'facture') || null; }

export function ouvrirFacture(ctx, id) {
  const m = ctx.m, c = m.get('commandes', id);
  if (!c) return;
  const M = montantsFacture(m, c), R = reglages(m), f = c.facture || {};
  if (M.solde <= 0) { toast('Cette commande est payée au complet.'); return; }
  const aSpecimen = !!(R.specimenCheque || (agent(m).capacites || {}).specimen);
  const coche = x => (f.modes ? f.modes.includes(x) : x !== 'virement' || aSpecimen) ? ' checked' : '';
  const { form } = ouvrirFenetre({
    titre: 'Facture · ' + (c.client || c.numero), large: true,
    corps: `<p class="petit" style="margin:0 0 14px"><strong>${esc(numeroFacture(m, c))}</strong> · total ${argent(M.total, 2)}${R.taxes ? ' taxes incluses' : ', sans taxes'}${M.recu ? ' · déjà reçu ' + argent(M.recu, 2) : ''}</p>
      <div class="champs">
        <fieldset class="champ plein" style="border:0;padding:0;margin:0"><legend class="petit" style="margin-bottom:6px"><strong>Façons de payer offertes au client</strong></legend>
          <label class="case"><input type="checkbox" name="carte"${coche('carte')}> Carte, par un lien Wix</label>
          <label class="case"><input type="checkbox" name="interac"${coche('interac')}> Virement Interac à info@georama.ca</label>
          <label class="case"><input type="checkbox" name="virement" id="fa-vir"${coche('virement')}> Virement bancaire, avec le spécimen de chèque</label></fieldset>
        <div class="champ"><label for="fa-ech">Payable</label><select id="fa-ech" name="delai">${options([{ id: '0', nom: 'À la réception' }, { id: '15', nom: 'Dans 15 jours' }, { id: '30', nom: 'Dans 30 jours' }], String(f.delai || 0))}</select></div>
        <div class="champ"><label for="fa-client">Facturé à</label><input id="fa-client" name="client" type="text" required value="${esc(c.client)}"></div>
        <div class="champ plein"><label for="fa-adr">Adresse de facturation (optionnel)</label><textarea id="fa-adr" name="adresse" rows="3">${esc(f.adresse ?? lignesAdresse(c))}</textarea></div>
        <div class="champ"><label for="fa-bon">Bon de commande du client (optionnel)</label><input id="fa-bon" name="bon" type="text" value="${esc(f.bon || '')}"></div>
        <div class="champ plein" id="fa-z-specimen" style="display:none"><label for="fa-spec">Spécimen de chèque (PDF ou photo)</label><input id="fa-spec" name="specimen" type="file" accept="application/pdf,image/jpeg,image/png">
          <span class="aide">${aSpecimen ? 'Déjà en place. Choisis un fichier seulement pour le remplacer.' : 'À choisir une seule fois. Il reste dans ton OneDrive (Hub-Georama › factures) et s’ajoute à la fin de la facture.'}</span></div>
      </div>
      <p class="petit doux" id="fa-note" style="margin:12px 0 0"></p>`,
    onSubmit(d) {
      const fichier = d.specimen && d.specimen.size ? d.specimen : null;
      d.modes = ['carte', 'interac', 'virement'].filter(x => d[x]);
      if (!d.modes.length) { toast('Coche au moins une façon de payer.', true); return false; }
      if (d.virement && !fichier && !aSpecimen) { toast('Choisis d’abord ton spécimen de chèque.', true); return false; }
      const bouton = form.querySelector('button[type=submit]');
      bouton.disabled = true;
      (async () => {
        try {
          if (d.virement && fichier) await deposerSpecimen(m, fichier);
          demander(ctx, id, d);
          fermerFenetre();
          location.hash = '#/production/fiche/' + id;                 // la facture arrive dans la fiche
        } catch (e) { bouton.disabled = false; toast('Spécimen non enregistré : ' + (e.message || 'réessaie.'), true); }
      })();
      return false;
    },
  });
  form.querySelector('button[type=submit]').textContent = 'Préparer la facture';
  const maj = () => {
    form.querySelector('#fa-z-specimen').style.display = form.querySelector('#fa-vir').checked ? '' : 'none';
  };
  form.querySelector('#fa-note').textContent = 'À payer : ' + argent(M.solde, 2) + ', en entier avant l’impression. Rien n’est envoyé au client : tu regardes le PDF, puis tu l’envoies.';
  form.querySelector('#fa-vir').addEventListener('change', maj); maj();
}
function lignesAdresse(c) { return c.adresse && c.adresse.ligne1 ? adresseTexte(Object.assign({}, c.adresse, { nom: '', telephone: '' })).trim() : ''; }
async function deposerSpecimen(m, f) {
  const ext = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' }[f.type];
  if (!ext) throw new Error('il faut un PDF, un JPG ou un PNG.');
  if (f.size > 2 * 1048576) throw new Error('fichier de plus de 2 Mo.');
  const r = await m.a.televerser('factures/specimen-cheque.' + ext, f);
  m.modifier('reglages', 'general', { specimenCheque: r.chemin }, true);
}
function demander(ctx, id, d) {
  const m = ctx.m, c = m.get('commandes', id), R = reglages(m), M = montantsFacture(m, c), s = c.soumission || {};
  const delai = Number(d.delai) || 0, date = aujourdhui(), montant = M.solde;
  const facture = { numero: numeroFacture(m, c), date, modes: d.modes, delai, adresse: d.adresse, bon: d.bon, recu: M.recu, montant, le: new Date().toISOString() };
  m.modifier('commandes', id, { facture }, true);
  m.mettre('travaux', { id: uid('w'), type: 'facture', commande: id, numero: c.numero, demandePar: ctx.moi, demandeLe: new Date().toISOString(), options: {
    dossier: s.dossier || '', specimen: d.virement ? reglages(m).specimenCheque || '' : '',
    champs: { facture: facture.numero, numero: c.numero, date, echeance: delai ? ajouterJours(date, delai) : '', modes: d.modes, recu: M.recu,
      prix: Number(c.prix) || 0, livraison: cents(totalHT(c) - (Number(c.prix) || 0)), taxes: !!R.taxes,
      client: d.client, adresse: d.adresse, courriel: c.courriel || '', telephone: c.telephone || '', projet: c.lieu || '', bon: d.bon },
  } }, true);
  journaliser(m, 'Facture ' + facture.numero + ' demandée pour ' + c.client + ' (' + argent(montant, 2) + ')', '#/production/fiche/' + id, 'commande');
  m.avertir('local'); ctx.rendre();
  const a = agent(m);
  toast(a.enLigne ? 'Facture demandée à l’ordi de la maison (environ 1 min).' : 'Demande enregistrée. L’ordi de la maison s’en occupera dès qu’il sera en ligne.', !a.enLigne);
}

// Bandeau de la fiche de commande
export function blocFacture(ctx, c) {
  if (c.carteCadeau || c.wixId || c.statut === 'annulee' || !(c.soumission || c.facture)) return '';
  const m = ctx.m, M = montantsFacture(m, c), cap = agent(m).capacites || {}, f = c.facture, id = ` data-id="${esc(c.id)}"`;
  const ic = ico('fichier').replace('<svg', '<svg width="18" height="18" style="vertical-align:-4px"');
  const off = cap.facture ? '' : ' disabled title="L’ordi de la maison doit avoir l’agent 1.20 et Georama Production 5.84"';
  const cadre = (txt, boutons) => `<div class="bandeau" style="margin:0;display:flex;flex-wrap:wrap;gap:8px;align-items:center"><span class="grow">${ic} ${txt}</span>${boutons}</div>`;
  if (!f) return M.solde > 0 ? cadre(`<strong>Facture à préparer</strong> · ${argent(M.solde, 2)} à recevoir`, `<button type="button" class="btn" data-act="facture"${id}${off}>Préparer la facture</button>`) : '';
  const t = travailFacture(m, c), r = t && t.resultat;
  if (t && (!r || r.statut === 'en_cours')) return cadre(`<strong>Facture ${esc(f.numero)}</strong> · en préparation…`, '');
  if (r && r.statut === 'erreur') return cadre(`<strong>Facture ${esc(f.numero)}</strong> · <span class="retard">${esc(r.message)}</span>`, `<button type="button" class="btn-2" data-act="facture"${id}${off}>Réessayer</button>`);
  const pdf = (((ctx.etat.fichiers || {})[c.id] || {}).liste || []).find(x => x.nom === 'Facture_Georama_' + f.numero + '.pdf');
  const ouvrir = pdf && (pdf.webUrl || pdf.url);
  const payes = factureWix(m, c).map(p => `${argent(Number(p.montant), 2)} par carte le ${esc(dateCourte(jourPaiement(p)))}`).join(', ');
  const etat = M.solde <= 0 ? '<span class="vert-t">payée au complet</span>' : `${argent(M.recu > f.recu ? M.solde : f.montant, 2)} à recevoir`;
  const aNoter = M.wix > (Number(c.acompteRecu) || 0) + 0.009 && !c.payee;
  return cadre(`<strong>Facture ${esc(f.numero)}</strong> · ${etat}${!pdf && M.solde > 0 ? '<br><span class="petit doux">Le PDF arrive dans OneDrive…</span>' : ''}${payes ? '<br><span class="petit vert-t">Reçu : ' + payes + '</span>' : ''}`,
    `${ouvrir ? `<a class="btn-2" href="${esc(ouvrir)}" target="_blank" rel="noopener">Voir la facture</a>` : ''}
    ${pdf && M.solde > 0 && M.recu <= f.recu ? `<button type="button" class="btn" data-act="courriel" data-modele="facture"${id}>Envoyer au client</button>` : ''}
    ${aNoter ? `<button type="button" class="btn" data-act="facture-recu"${id}>Noter le paiement</button>` : ''}
    ${M.solde > 0 ? `<button type="button" class="${M.recu > f.recu ? 'btn' : 'btn-lien'}" data-act="facture"${id}${off}>${M.recu > f.recu ? 'Facturer le solde' : 'Refaire'}</button>` : ''}`);
}
export function noterPaiement(ctx, id) {
  const m = ctx.m, c = m.get('commandes', id);
  if (!c) return;
  const M = montantsFacture(m, c);
  m.modifier('commandes', id, { acompteRecu: M.recu, payee: M.solde <= 0 }, true);
  journaliser(m, 'Paiement de ' + argent(M.recu, 2) + ' noté pour ' + c.client + ' (' + c.numero + ')', '#/production/fiche/' + id, 'commande');
  m.avertir('local'); ctx.rendre(); toast('Paiement noté dans la commande.');
}
