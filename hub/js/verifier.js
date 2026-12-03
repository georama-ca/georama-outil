// v1.27.0 : « Valider et imprimer » dans la fiche de production. Ouvre la page « Vérifier avant d'imprimer » de
// Georama Production (http://127.0.0.1:8765/verifier) sur le fichier tranché de la commande. L'état vient de l'agent
// (1.13+, lecture de commandes\georama_<numéro>\tranchage.json) : jamais de fetch vers 127.0.0.1 (pas de CORS).
// La validation est gardée par le hub (case « Vérifié, prêt à imprimer »), pas par Production.
import { esc, toast, ilYa, dateHeure } from './ui.js';

const URL_VERIF = 'http://127.0.0.1:8765/verifier?fichier=';
const CLE_DESKTOP = 'georama-hub-desktop';
export const estDesktop = () => { try { return localStorage.getItem(CLE_DESKTOP) === 'oui'; } catch (e) { return false; } };

// État des fichiers tranchés d'une commande : { etat, message, sorties: [{ fichier, rel, plaque, existe, perime, le, mo }] }
export function etatVerif(a, c) {
  const v = a && a.verif ? a.verif[c.numero] : undefined;
  if (!a || !a.verif) return null;                         // agent trop ancien : rien à dire
  return v || { etat: 'absent', message: '', sorties: [] };
}
// Raison pour laquelle une sortie ne peut pas être ouverte ('' = prête)
function raison(v, s) {
  if (v.etat === 'absent') return 'Pas encore tranché';
  if (v.etat === 'en_cours') return 'Tranchage en cours';
  if (v.etat === 'erreur' || v.etat === 'obsolete') return v.etat === 'erreur' ? 'Erreur de tranchage' : 'Tranchage périmé';
  if (v.etat !== 'fini') return 'État : ' + v.etat;
  if (!s || !s.existe) return 'Pas encore tranché';
  if (s.perime) return 'Périmé, à retrancher';
  return '';
}
export function verifiable(v) { return !!v && v.etat === 'fini' && v.sorties.length > 0 && v.sorties.every(s => !raison(v, s)); }
// La case « Vérifié » ne vaut que pour les fichiers tels qu'ils étaient quand on l'a cochée.
export function verificationValide(c, v) {
  const x = c.verification;
  if (!x || !x.fichiers || !v || !verifiable(v)) return false;
  return v.sorties.every(s => x.fichiers[s.fichier] === s.le);
}

export function blocValider(ctx, c, a) {
  const v = etatVerif(a, c);
  if (!v) return '';
  const desktop = estDesktop();
  const sorties = v.sorties.length ? v.sorties : [{ fichier: 'georama_' + c.numero + '.gcode.3mf', existe: false }];
  const boutons = sorties.map(s => {
    const r = raison(v, s);
    const nom = 'Valider et imprimer' + (s.plaque ? ' ' + s.plaque : '');
    if (r) return `<button type="button" class="btn-2" disabled title="${esc(r)}">${esc(s.plaque ? s.plaque + ' : ' : '')}${esc(r)}</button>`;
    if (!desktop) return `<button type="button" class="btn-2" disabled title="À ouvrir sur le DESKTOP">${esc(nom)}</button>`;
    return `<a class="btn" href="${esc(URL_VERIF + encodeURIComponent(s.rel))}" target="_blank" rel="noopener">${esc(nom)}</a>`;
  }).join('');
  const pret = verifiable(v);
  const ok = verificationValide(c, v);
  const x = c.verification;
  const perimee = x && !ok && pret;
  const detail = v.etat === 'fini' && sorties.some(s => s.existe)
    ? sorties.filter(s => s.existe).map(s => `${esc(s.fichier)}${s.mo ? ' · ' + s.mo + ' Mo' : ''} · ${esc(ilYa(s.le))}`).join('<br>')
    : '';
  return `<div class="bandeau${pret ? ' info' : ''}" style="margin:10px 0;display:block">
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between">
      <strong>Valider et imprimer</strong>
      <div class="actions" style="flex-wrap:wrap;gap:6px">${boutons}<a class="btn-lien" href="#/production/georama/${esc(c.id)}">Ouvrir Georama Production</a></div>
    </div>
    ${v.message && v.etat !== 'fini' ? `<p class="tres-petit" style="margin:6px 0 0">${esc(v.message)}</p>` : ''}
    ${detail ? `<p class="tres-petit doux" style="margin:6px 0 0">${detail}</p>` : ''}
    ${pret && !desktop ? `<p class="tres-petit" style="margin:6px 0 0">À ouvrir sur le DESKTOP${a.machine ? ' (' + esc(a.machine) + ')' : ''}, où roulent Georama Production et la clé USB. <button type="button" class="btn-lien tres-petit" data-act="verif-desktop">Cet ordi est le DESKTOP</button></p>` : ''}
    <details class="plus" style="margin-top:4px"><summary>Instructions</summary>
      <p class="tres-petit doux" style="margin:4px 0 0">Après le tranchage : vérifier dans Georama Production, « Copier sur la clé USB », éjecter, puis imprimer à l’écran de l’imprimante choisie dans la fiche (Fichiers › clé USB › Georama). Le hub n’envoie rien à l’imprimante.</p>
      ${desktop ? '<p class="tres-petit doux" style="margin:4px 0 0">Cet ordi est noté comme le DESKTOP. <button type="button" class="btn-lien tres-petit" data-act="verif-pas-desktop">Ce n’est pas le DESKTOP</button></p>' : ''}
    </details>
    <label class="petit" style="display:flex;gap:8px;align-items:center;margin-top:8px">
      <input type="checkbox" data-chg="verif-cocher" style="width:20px;height:20px"${ok ? ' checked' : ''}${pret ? '' : ' disabled'}>
      Vérifié, prêt à imprimer${ok ? ` <span class="tres-petit doux">· ${esc(dateHeure(x.le))} par ${esc(x.par || '')}</span>` : ''}
    </label>
    ${perimee ? `<p class="tres-petit retard" style="margin:4px 0 0">Le fichier tranché a changé depuis la vérification du ${esc(dateHeure(x.le))} : à revérifier.</p>` : ''}
  </div>`;
}

export const actionsVerif = {
  'verif-desktop': ctx => { try { localStorage.setItem(CLE_DESKTOP, 'oui'); } catch (e) { /* rien */ } toast('Cet ordi est noté comme le DESKTOP.'); ctx.rendre(); },
  'verif-pas-desktop': ctx => { try { localStorage.removeItem(CLE_DESKTOP); } catch (e) { /* rien */ } ctx.rendre(); },
};
export function changerVerif(ctx, c, a, coche) {
  const v = etatVerif(a, c);
  if (coche) {
    if (!verifiable(v)) { toast('Rien à valider : le fichier tranché n’est pas prêt.', true); ctx.rendre(); return; }
    const fichiers = Object.fromEntries(v.sorties.map(s => [s.fichier, s.le]));
    ctx.m.modifier('commandes', c.id, { verification: { le: new Date().toISOString(), par: ctx.moi, fichiers } }, true);
    toast('Vérifié, prêt à imprimer.');
  } else {
    ctx.m.modifier('commandes', c.id, { verification: null }, true);
  }
  ctx.m.avertir('local');
}

// v1.27.1 : lien compact « Vérifier avant d'imprimer » pour l'étape « Trancher » de la fiche
export function lienEtapeVerif(c, a) {
  const v = etatVerif(a, c);
  if (!v) return '';
  const sorties = v.sorties.length ? v.sorties : [{ existe: false }];
  const r0 = raison(v, sorties[0]);
  if (!verifiable(v)) return `<div class="tres-petit doux" style="margin-top:4px">${esc(r0 || 'Pas encore prêt')}${v.message && v.etat !== 'fini' ? ' · ' + esc(v.message) : ''}</div>`;
  if (!estDesktop()) return '<div class="tres-petit" style="margin-top:4px">Tranché. Vérifier avant d’imprimer : à ouvrir sur le DESKTOP.</div>';
  return `<div style="margin-top:4px;display:flex;flex-wrap:wrap;gap:10px">${sorties.map(s => `<a href="${esc(URL_VERIF + encodeURIComponent(s.rel))}" target="_blank" rel="noopener">Vérifier avant d’imprimer${s.plaque ? ' ' + esc(s.plaque) : ''}</a>`).join('')}</div>`;
}
