// v1.20.0 : section « Encadrement » de la fiche de production. Le cadre se fait avant la maquette :
// on mesure le cadre qu'on a en main, puis on adapte l'export .3mf (taille de la plaque, bordure de cadre).
// Les mesures sont gardées dans la commande (champ « encadrement »), donc partagées entre les ordis.
import { esc } from './ui.js';

export const CADRES = { bois: 'Bois pâle', blanc: 'Blanc', noir: 'Noir' };
const nb = (x, d = 1) => (x === null || x === undefined || !isFinite(x)) ? '—' : (Math.round(x * 10 ** d) / 10 ** d).toFixed(d).replace('.', ',');
const lireNb = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) && n > 0 ? n : null; };

function params(c) {
  try { return new URL(c.lien).searchParams; } catch (e) { return new URLSearchParams(); }
}
// Cadre écrit dans la commande (article Wix « … · Cadre de bois », notes, lieu) ; « sans cadre » ne compte pas.
function cadreTexte(c) {
  const t = [c.article, c.notes, c.lieu, c.options].filter(Boolean).join(' ').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/(sans|pas de|aucun)\s+cadre/g, '');
  if (/cadre[^.,;·]{0,20}blanc/.test(t)) return 'blanc';
  if (/cadre[^.,;·]{0,20}noir/.test(t)) return 'noir';
  if (/\bcadre\b/.test(t)) return 'bois';
  return '';
}
// Cadre de la commande : celui du lien (cd = bois, blanc, noir), celui écrit dans la commande Wix,
// inclus en grand format, ou ajouté à la main. « Retirer » (actif = false) l'emporte sur le texte.
export function cadreDe(c) {
  const cd = params(c).get('cd');
  if (CADRES[cd]) return { cle: cd, nom: 'Cadre ' + CADRES[cd].toLowerCase(), source: 'lien' };
  const ct = cadreTexte(c);
  if (ct && !(c.encadrement && c.encadrement.actif === false)) return { cle: ct, nom: 'Cadre ' + CADRES[ct].toLowerCase(), source: 'commande' };
  if (c.produit === 'gf4' || c.produit === 'gf6' || /^gf[46]$|^\d/.test(params(c).get('fm') || '')) return { cle: 'inclus', nom: 'Cadre inclus (grand format)', source: 'format' };
  if (c.encadrement && c.encadrement.actif) return { cle: 'main', nom: 'Cadre ajouté à la main', source: 'main' };
  return null;
}

// Taille de la maquette (relief) en mm, sans bordure : 10 × 12 po par défaut, sinon celle du lien.
function maquetteMm(c) {
  const fm = params(c).get('fm') || (c.produit === 'gf4' ? 'gf4' : c.produit === 'gf6' ? 'gf6' : '');
  if (fm === 'gf4') return [508, 609.6];
  if (fm === 'gf6') return [609.6, 762];
  const m = /^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)$/.exec(fm);
  return m ? [Number(m[1]), Number(m[2])] : [254, 304.8];
}

export const CHAMPS = [
  ['lBas', 'Largeur en bas'], ['lHaut', 'Largeur en haut'],
  ['hGauche', 'Hauteur à gauche'], ['hDroite', 'Hauteur à droite'],
];

// Tous les calculs, en mm. v1.20.2 : les mesures sont TOUJOURS prises vue de face, à l'ouverture (ce qu'on voit
// entre les lèvres du cadre, à la règle) ; le hub ajoute la largeur de la feuillure tout le tour (2 × feuillure).
export function calculer(c) {
  const e = c.encadrement || {};
  const ori = e.orientation === 'paysage' ? 'paysage' : 'portrait';
  let [mL, mH] = maquetteMm(c);
  if ((ori === 'paysage') !== (mL > mH)) [mL, mH] = [mH, mL];
  const f = lireNb(e.feuillure) ?? 5, prof = lireNb(e.profondeur) ?? 5, jeu = lireNb(e.jeu) ?? 1;
  const v = Object.fromEntries(CHAMPS.map(([k]) => [k, lireNb(e[k])]));
  const r = { ori, mL, mH, f, prof, jeu, mesures: 'ouverture', v, complet: CHAMPS.every(([k]) => v[k]) };
  if (!r.complet) return r;
  const ajout = r.mesures === 'ouverture' ? 2 * f : 0;
  r.ouvL = Math.min(v.lBas, v.lHaut) - (r.mesures === 'feuillure' ? 2 * f : 0);
  r.ouvH = Math.min(v.hGauche, v.hDroite) - (r.mesures === 'feuillure' ? 2 * f : 0);
  r.feuL = Math.min(v.lBas, v.lHaut) + ajout;
  r.feuH = Math.min(v.hGauche, v.hDroite) + ajout;
  r.ecartL = Math.abs(v.lBas - v.lHaut);
  r.ecartH = Math.abs(v.hGauche - v.hDroite);
  // Plaque la plus grande qui entre dans la feuillure, avec le jeu (total, réparti sur les deux côtés)
  r.plaqueL = r.feuL - jeu;
  r.plaqueH = r.feuH - jeu;
  const bas = x => Math.floor(x * 10 + 1e-6) / 10;
  // v1.22.0 : on garde la bande plate standard de 5 mm partout (un seul réglage dans Production) et, si le cadre est
  // trop petit, la maquette est plus petite. v1.30.3 (Production 5.23) : TOUT le territoire du client reste dessus, l'échelle
  // s'ajuste (rien n'est coupé ; l'autre sens reçoit un peu plus de terrain). Plaque d'une seule pièce seulement.
  const B = 5;
  const unePiece = Math.max(mL, mH) <= 320;
  // v1.23.0 : la carte s'ajuste dans les DEUX sens (moins de terrain si le cadre est court, jusqu'à 4 mm de plus s'il est
  // un peu large), pour que la bande de 5 mm remplisse la feuillure partout. Écart de moins de 0,3 mm : taille normale.
  const ajusteAxe = (m, pl) => { const t = bas(pl - 2 * B); return Math.abs(t - m) < 0.3 ? m : Math.min(t, m + 4); };
  r.relL = unePiece ? ajusteAxe(mL, Math.min(r.plaqueL, 320)) : mL;
  r.relH = unePiece ? ajusteAxe(mH, Math.min(r.plaqueH, 320)) : mH;
  r.rogneL = Math.round((mL - r.relL) * 10) / 10;   // mm de terrain en moins (au total) sur la largeur
  r.rogneH = Math.round((mH - r.relH) * 10) / 10;
  r.ajuste = r.rogneL > 0.05 || r.rogneH > 0.05;
  r.echelle = Math.min(r.relL / mL, r.relH / mH);   // v1.30.3 : facteur d'échelle (tout le territoire gardé)
  // Une seule bande, la même partout (la plus petite des deux possibles) ; la plaque a du jeu sur l'autre axe si le cadre est plus grand.
  r.bordL = bas((r.plaqueL - r.relL) / 2);
  r.bordH = bas((r.plaqueH - r.relH) / 2);
  r.bord = Math.min(r.bordL, r.bordH);
  // Plateau de la H2C : 330 × 320 mm ; une plaque d'une seule pièce reste sous 320 mm des deux côtés.
  if (unePiece) r.bord = Math.max(0, Math.min(r.bord, bas((320 - Math.max(r.relL, r.relH)) / 2)));
  r.finalL = r.relL + 2 * r.bord;
  r.finalH = r.relH + 2 * r.bord;
  r.uniL = r.finalL; r.uniH = r.finalH;
  r.flotte = Math.max(r.plaqueL - r.finalL, r.plaqueH - r.finalH) / 2;
  // Ce que la lèvre cache ou laisse voir
  r.lèvreL = (r.finalL - r.ouvL) / 2;   // appui de la plaque sous la lèvre, de chaque côté
  r.lèvreH = (r.finalH - r.ouvH) / 2;
  r.cacheL = Math.max(0, (r.relL - r.ouvL) / 2);  // relief caché sous la lèvre, de chaque côté
  r.cacheH = Math.max(0, (r.relH - r.ouvH) / 2);
  r.defaut = { L: mL + 10, H: mH + 10 };      // plaque avec la bordure par défaut de 5 mm
  r.defautEntre = r.defaut.L <= r.feuL - 0.2 && r.defaut.H <= r.feuH - 0.2;
  // v1.20.3 : le cadre idéal pour cette maquette (bordure de 5 mm tout le tour, même jeu) : ouverture visée de face
  r.cibleL = mL + 10 + jeu - 2 * f;
  r.cibleH = mH + 10 + jeu - 2 * f;
  r.manqueL = Math.round((r.cibleL - r.ouvL) * 10) / 10;   // > 0 : ouverture trop petite (côtés à rallonger)
  r.manqueH = Math.round((r.cibleH - r.ouvH) * 10) / 10;
  // Alertes
  r.alertes = [];
  if (Math.max(r.rogneL, r.rogneH) > 12) r.alertes.push('Le cadre est petit : la maquette fait ' + nb(Math.max(r.rogneL, r.rogneH)) + ' mm de moins ' + (r.rogneH >= r.rogneL ? 'en hauteur' : 'en largeur') + ' (plus de 12 mm) ; tout le territoire reste dessus, mais à une échelle plus petite (× ' + nb(r.echelle, 3) + '). Mieux vaut recouper le cadre : voir « Pour refaire le cadre ».');
  if (r.flotte > 3) r.alertes.push('Le cadre est plus grand que la plaque : ' + nb(r.flotte) + ' mm de vide de chaque côté ' + (r.plaqueL - r.finalL > r.plaqueH - r.finalH ? 'à gauche et à droite' : 'en haut et en bas') + ' (à caler).');
  if (Math.min(r.bordL, r.bordH) < 0) r.alertes.push('La maquette (' + nb(mL) + ' × ' + nb(mH) + ' mm) est plus grande que la feuillure : elle n’entre pas dans ce cadre.');
  else if (Math.min(r.bordL, r.bordH) < 2) r.alertes.push('Bordure de ' + nb(Math.min(r.bordL, r.bordH)) + ' mm seulement : la 1re couche risque de décoller (remettre un brim de 2,5 mm ?).');
  if (Math.min(r.lèvreL, r.lèvreH) < 2) r.alertes.push('La lèvre ne recouvre que ' + nb(Math.min(r.lèvreL, r.lèvreH)) + ' mm de la plaque : la maquette risque de passer à travers par devant.');
  if (Math.max(r.cacheL, r.cacheH) > 1.5) r.alertes.push('L’ouverture est plus petite que la maquette : la lèvre cache ' + (r.cacheH > 1.5 ? nb(r.cacheH) + ' mm du relief en haut et en bas' : '') + (r.cacheH > 1.5 && r.cacheL > 1.5 ? ' et ' : '') + (r.cacheL > 1.5 ? nb(r.cacheL) + ' mm à gauche et à droite' : '') + '. Le cadre est trop ' + (r.cacheH > 1.5 ? 'court en hauteur' : 'étroit') + ' : voir « Pour refaire le cadre ».');
  if (Math.max(r.ecartL, r.ecartH) > 1.5) r.alertes.push('Cadre pas d’équerre (écart de ' + nb(Math.max(r.ecartL, r.ecartH)) + ' mm) : calcul fait sur la plus petite mesure.');
  if (jeu > 1.5) r.alertes.push('Jeu de ' + nb(jeu) + ' mm : de face, la bande plate peut paraître d’un seul côté si la plaque glisse. 1 à 1,5 mm suffit (le PETG rapetisse déjà un peu en refroidissant).');
  if (prof < 5) r.alertes.push('Feuillure de ' + nb(prof) + ' mm de profond : la base de 5 mm dépassera à l’arrière.');
  return r;
}

// v1.30.3 : « tout le territoire choisi par le client, échelle × 0,972, un peu plus de terrain à gauche et à droite »
const ajusteTxt = r => {
  const plusL = r.relL - r.mL * r.echelle, plusH = r.relH - r.mH * r.echelle;
  const ech = Math.abs(r.echelle - 1) < 0.0005 ? 'même échelle' : 'échelle × ' + nb(r.echelle, 3);
  const plus = plusH > 0.1 ? ', ' + nb(plusH / 2) + ' mm de terrain de plus en haut et en bas' : plusL > 0.1 ? ', ' + nb(plusL / 2) + ' mm de terrain de plus à gauche et à droite' : '';
  return 'tout le territoire choisi par le client, rien de coupé (' + ech + plus + ')';
};
const champNb = (id, cle, label, val, aide = '') => `<div class="champ"><label for="${id}">${esc(label)}</label>
  <input id="${id}" type="text" inputmode="decimal" data-chg="cadre-mesure" data-cle="${cle}" value="${esc(val ?? '')}" placeholder="mm" style="max-width:130px">${aide ? `<span class="aide">${esc(aide)}</span>` : ''}</div>`;

// Croquis vue de face : ouverture, feuillure (pointillé), plaque et maquette, avec les 4 mesures
function croquis(r) {
  const W = 220, s = W / Math.max(r.feuL || r.mL + 12, (r.feuH || r.mH + 12) * 0.9);
  const fL = (r.feuL || r.mL + 12) * s, fH = (r.feuH || r.mH + 12) * s, o = 46, mur = 16;
  const ouvL = (r.ouvL || r.mL) * s, ouvH = (r.ouvH || r.mH) * s;
  const pL = (r.finalL || r.mL + 10) * s, pH = (r.finalH || r.mH + 10) * s;
  const cx = o + fL / 2, cy = o + fH / 2;
  const m = (k) => r.v[k] ? nb(r.v[k]) : '?';
  return `<svg viewBox="0 0 ${fL + 2 * o} ${fH + 2 * o}" role="img" aria-label="Cadre vu de face avec ses quatre mesures" style="width:100%;max-width:300px;height:auto;display:block;font-family:inherit">
    <rect x="${o - mur}" y="${o - mur}" width="${fL + 2 * mur}" height="${fH + 2 * mur}" rx="2" fill="#8a6a45"/>
    <rect x="${o}" y="${o}" width="${fL}" height="${fH}" fill="none" stroke="#c9a77c" stroke-dasharray="3 2"/>
    <rect x="${cx - pL / 2}" y="${cy - pH / 2}" width="${pL}" height="${pH}" fill="var(--accent)" opacity=".55"/>
    <rect x="${cx - ouvL / 2}" y="${cy - ouvH / 2}" width="${ouvL}" height="${ouvH}" fill="rgba(147,170,95,.35)" stroke="var(--fond)"/>
    <text x="${cx}" y="${cy - 4}" font-size="11" font-weight="700" fill="var(--texte)" text-anchor="middle">vue de face</text>
    <text x="${cx}" y="${cy + 10}" font-size="10" fill="var(--texte-doux)" text-anchor="middle">${r.ori}</text>
    <text x="${cx}" y="${o - mur - 6}" font-size="11" fill="var(--texte)" text-anchor="middle">haut ${m('lHaut')}</text>
    <text x="${cx}" y="${o + fH + mur + 15}" font-size="11" fill="var(--texte)" text-anchor="middle">bas ${m('lBas')}</text>
    <text x="${o - mur - 6}" y="${cy}" font-size="11" fill="var(--texte)" text-anchor="middle" transform="rotate(-90 ${o - mur - 6} ${cy})">gauche ${m('hGauche')}</text>
    <text x="${o + fL + mur + 13}" y="${cy}" font-size="11" fill="var(--texte)" text-anchor="middle" transform="rotate(90 ${o + fL + mur + 13} ${cy})">droite ${m('hDroite')}</text>
  </svg>`;
}

export function carteEncadrement(c) {
  const cadre = cadreDe(c);
  if (!cadre) {
    return `<section class="carte" style="padding-top:12px;padding-bottom:12px"><div class="actions" style="justify-content:space-between;align-items:center">
      <span class="petit doux">Sans cadre : bordure de 5 mm par défaut, rien à mesurer.</span>
      <button type="button" class="btn-lien" data-act="cadre-ajouter">Ajouter un encadrement</button></div></section>`;
  }
  const e = c.encadrement || {};
  const r = calculer(c);
  const sel = (cle, opts, val) => `<select id="cad-${cle}" data-chg="cadre-mesure" data-cle="${cle}">${opts.map(([k, t]) => `<option value="${k}"${k === val ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const ligne = (t, val, fort) => `<div class="ligne"><span class="petit">${esc(t)}</span><span class="petit${fort ? ' vert-t' : ''}" style="${fort ? 'font-weight:700;' : ''}text-align:right">${val}</span></div>`;
  const resultat = !r.complet
    ? '<p class="petit doux" style="margin:0">Entre les 4 mesures du cadre pour voir la plaque et la bordure à mettre dans le .3mf.</p>'
    : `${r.alertes.map(a => `<div class="bandeau" style="margin:0 0 8px"><span class="petit">${esc(a)}</span></div>`).join('')}
      <p class="surtitre" style="margin:0 0 4px">Ce que le .3mf utilisera (tout seul)</p>
      ${ligne('Maquette (relief)', nb(r.relL) + ' × ' + nb(r.relH) + ' mm', true)}
      ${r.ajuste ? `<p class="tres-petit doux" style="margin:0 0 6px">Ajustée au cadre : ${esc(ajusteTxt(r))}.</p>` : ''}
      ${ligne('Bande plate autour', nb(r.bord) + ' mm tout le tour', true)}
      ${ligne('Plaque imprimée', nb(r.finalL) + ' × ' + nb(r.finalH) + ' mm', true)}
      <details class="plus"><summary>Détails du calcul</summary>
      ${r.ajuste ? `<p class="tres-petit doux" style="margin:0 0 6px">Ajustée au cadre (taille normale ${nb(r.mL)} × ${nb(r.mH)} mm) : ${esc(ajusteTxt(r))}. Ce n’est pas un espace vide : le jeu reste de ${nb(r.jeu)} mm et, de face, la bande visible est d’environ ${nb(r.jeu / 2)} mm. Si le client pose la question : la maquette est ajustée à son cadre inclus.</p>` : ''}
      ${ligne('Brim', r.bord >= 2 ? 'aucun' : '2,5 mm (bande trop mince)', false)}
      <p class="surtitre" style="margin:12px 0 4px">Le cadre</p>
      ${ligne('Ouverture vue de face', nb(r.ouvL) + ' × ' + nb(r.ouvH) + ' mm')}
      ${ligne('Fond de la feuillure', nb(r.feuL) + ' × ' + nb(r.feuH) + ' mm')}
      ${ligne('Plaque max (jeu de ' + nb(r.jeu) + ' mm)', nb(r.plaqueL) + ' × ' + nb(r.plaqueH) + ' mm')}
      ${ligne('Appui sous la lèvre', nb(Math.min(r.lèvreL, r.lèvreH)) + ' mm de chaque côté')}
      ${ligne('Relief caché sous la lèvre', r.cacheL || r.cacheH ? 'côtés ' + nb(r.cacheL) + ' · haut-bas ' + nb(r.cacheH) + ' mm' : 'aucun')}
      ${Math.max(r.rogneL, r.rogneH) > 12 || r.flotte > 3 ? ('<p class="petit" style="margin:6px 0"><strong>Pour refaire le cadre :</strong> ' + 'ouverture visée ' + nb(r.cibleL) + ' × ' + nb(r.cibleH) + ' mm (± 0,5)' + (Math.abs(r.manqueH) > 4 ? ' · montants gauche et droit ' + nb(Math.abs(r.manqueH)) + ' mm plus ' + (r.manqueH > 0 ? 'longs' : 'courts') : '') + (Math.abs(r.manqueL) > 4 ? ' · traverses haut et bas ' + nb(Math.abs(r.manqueL)) + ' mm plus ' + (r.manqueL > 0 ? 'longues' : 'courtes') : '') + '.</p>') : ligne('Taille du cadre', (r.ajuste ? 'correcte, maquette ajustée' : 'correcte') + ' (idéal ' + nb(r.cibleL) + ' × ' + nb(r.cibleH) + ' mm)')}
      ${ligne('Écart d’équerre', 'largeur ' + nb(r.ecartL) + ' · hauteur ' + nb(r.ecartH) + ' mm')}
      <div class="actions" style="margin-top:10px"><button type="button" class="btn-2" data-act="cadre-copier">Copier le résumé</button></div>
      </details>`;
  return `<section class="carte" id="encadrement">
    <div class="carte-tete"><h2>Encadrement</h2><span class="petit doux">${esc(cadre.nom)}${e.pret ? ' · <span class="etiquette vert">cadre prêt</span>' : ''}</span></div>
    <details class="plus" style="margin:0 0 10px">
      <summary>Instructions</summary>
      <p class="petit doux" style="margin:6px 0 0">Le cadre se fait avant : mesure-le, puis produis le .3mf avec la bordure calculée ici. Mesures en mm, cadre vu de face (le devant), d’un bord de l’ouverture à l’autre : le hub ajoute la feuillure tout le tour.</p>
      <ol class="petit" style="margin:8px 0 4px;padding-left:20px;line-height:1.5">
        <li><strong>Cadre à l’endroit</strong>, le devant vers toi. Mesure au <strong>pied à coulisse</strong> (plus précis), avec les becs intérieurs bien à plat contre le bois. Règle ou ruban en millimètres seulement s’il ne va pas assez loin.</li>
        <li>Mesure <strong>l’ouverture</strong>, d’un bord intérieur du bois à l’autre (ce qu’on voit de face, pas la feuillure derrière) : largeur en bas, largeur en haut, hauteur à gauche, hauteur à droite.</li>
        <li>Prends chaque mesure <strong>à environ 5 cm des coins</strong>, pas dans le coin même. Mesure deux fois et entre la <strong>moyenne</strong>.</li>
        <li>Les coins sont d’équerre : en haut et en bas devraient donner presque la même chose, comme à gauche et à droite. Un petit écart (moins de 1,5 mm) vient de la mesure : le hub prend la plus petite valeur, la plaque entre à coup sûr. Plus de 1,5 mm : vérifie les coins avec l’équerre.</li>
        <li>Feuillure : laisse <strong>5 × 5 mm</strong>, sauf si le cadre a été fait autrement. Jeu : laisse <strong>1 mm</strong>.</li>
        <li>Coche <strong>« Cadre fait et mesuré »</strong> : le .3mf se refait tout seul, avec la carte ajustée au cadre (tout le territoire du client, bande de 5 mm partout).</li>
        <li>Au montage : <strong>centre la plaque</strong> dans le cadre avant de serrer les 4 languettes au dos.</li>
        <li>Si le client remarque que sa carte est un peu plus petite ou plus grande que 10 × 12 po : elle est ajustée à son cadre inclus.</li>
      </ol>
    </details>
    <div class="g2" style="align-items:start">
      <div>
        <div class="champs">
          <div class="champ"><label for="cad-orientation">Orientation</label>${sel('orientation', [['portrait', 'Portrait'], ['paysage', 'Paysage']], r.ori)}</div>
        </div>
        <div class="champs">${CHAMPS.map(([k, t]) => champNb('cad-' + k, k, t, e[k])).join('')}</div>
        <div class="champs">
          ${champNb('cad-feuillure', 'feuillure', 'Feuillure, largeur', e.feuillure ?? 5, 'Ajoutée tout le tour à l’ouverture (5 mm par défaut)')}
          ${champNb('cad-profondeur', 'profondeur', 'Feuillure, profondeur', e.profondeur ?? 5)}
          ${champNb('cad-jeu', 'jeu', 'Jeu total', e.jeu ?? 1, '1 mm par défaut (1 à 1,5 mm) ; le PETG rapetisse déjà un peu')}
        </div>
        <div class="champ"><label for="cad-note">Note</label><input id="cad-note" type="text" data-chg="cadre-mesure" data-cle="note" value="${esc(e.note || '')}" placeholder="Ex. coin haut droit un peu ouvert"></div>
        <label class="petit" style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" data-chg="cadre-mesure" data-cle="pret"${e.pret ? ' checked' : ''} style="width:20px;height:20px"> Cadre fait et mesuré</label>
        ${cadre.source === 'main' || cadre.source === 'commande' ? '<button type="button" class="btn-lien" data-act="cadre-retirer" style="margin-top:6px">Retirer l’encadrement</button>' : ''}
      </div>
      <div>${croquis(r)}<div style="margin-top:10px">${resultat}</div></div>
    </div>
  </section>`;
}

export function resumeTexte(c) {
  const r = calculer(c), e = c.encadrement || {}, cadre = cadreDe(c);
  if (!r.complet) return '';
  return [
    `Encadrement ${c.numero || ''} · ${cadre ? cadre.nom : ''} · ${r.ori}`,
    `Mesures (ouverture vue de face) : largeur bas ${nb(r.v.lBas)}, haut ${nb(r.v.lHaut)} ; hauteur gauche ${nb(r.v.hGauche)}, droite ${nb(r.v.hDroite)} mm`,
    `Feuillure ${nb(r.f)} × ${nb(r.prof)} mm, jeu ${nb(r.jeu)} mm`,
    `Fond de la feuillure : ${nb(r.feuL)} × ${nb(r.feuH)} mm`,
    `Maquette : ${nb(r.relL)} × ${nb(r.relH)} mm${r.ajuste ? ' (ajustée au cadre, taille normale ' + nb(r.mL) + ' × ' + nb(r.mH) + ' mm : ' + ajusteTxt(r) + ')' : ''}`,
    `Bande plate : ${nb(r.bord)} mm tout le tour → plaque ${nb(r.finalL)} × ${nb(r.finalH)} mm${r.bord < 2 ? ', brim de 2,5 mm' : ''}`,
    ...r.alertes.map(a => 'Attention : ' + a),
    e.note ? 'Note : ' + e.note : '',
  ].filter(Boolean).join('\n');
}

// Valeur à enregistrer pour un champ du formulaire
export function valeurChamp(el) {
  const cle = el.getAttribute('data-cle');
  if (cle === 'pret') return [cle, el.checked];
  if (['orientation', 'mesures', 'note'].includes(cle)) return [cle, el.value.trim()];
  const v = el.value.trim().replace(',', '.');
  return [cle, v === '' ? '' : v];
}

// v1.21.0 : ce que le .3mf doit utiliser pour cette commande (envoyé à l'ordi de la maison avec la demande).
// null : commande sans cadre (Production garde ses réglages). mesure: false : cadre pas encore mesuré.
export function optionsCadre(c) {
  const cadre = cadreDe(c);
  if (!cadre) return null;
  const r = calculer(c);
  if (!r.complet || r.bord < 0) return { mesure: false };
  const brim = r.bord < 2 ? 2.5 : 0;
  // Format de la maquette pour le lien (fm=LxH en mm, dans le sens du lien : largeur d'abord comme dans maquetteMm)
  let formatMm = '';
  if (r.ajuste) {
    const [l0, h0] = maquetteMm(c);
    const tourne = (r.mL !== l0);
    const [a, b] = tourne ? [r.relH, r.relL] : [r.relL, r.relH];
    formatMm = String(Math.round(a * 10) / 10) + 'x' + String(Math.round(b * 10) / 10);
  }
  return {
    mesure: true,
    bordure: r.bord, bordureCotes: r.bord, bordureHautBas: r.bord,
    brim, formatMm,
    plaque: [Math.round(r.finalL * 10) / 10, Math.round(r.finalH * 10) / 10],
    cle: [r.bord, brim, formatMm].join('|'),
  };
}
