// v1.24.0 : le hub sonne quand un tranchage finit (fichier .gcode.3mf signalé par l'ordi de la maison, agent 1.10).
// Son (Web Audio), notification Windows si elle est permise, et message dans le hub. Chaque navigateur retient
// ce qu'il a déjà annoncé (localStorage) ; au premier passage, les fichiers déjà là sont notés sans sonner.
import { toast } from './ui.js';
import { agent } from './donnees.js';

const CLE_VUS = 'georama-hub-tranches-vus';
const CLE_SON = 'georama-hub-sonnerie';     // 'non' : coupée ; sinon active
let audio = null;

const lire = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* navigateur privé : rien */ } };

export function sonnerieActive() { return lire(CLE_SON, 'oui') !== 'non'; }
export function notificationsPermises() { return typeof Notification !== 'undefined' && Notification.permission === 'granted'; }

// Trois notes montantes, courtes et douces (environ 1 s).
export function sonner() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const t0 = audio.currentTime + 0.05;
    [[659.25, 0], [830.61, 0.18], [987.77, 0.36]].forEach(([f, d]) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + d);
      g.gain.exponentialRampToValueAtTime(0.35, t0 + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.55);
      o.connect(g).connect(audio.destination);
      o.start(t0 + d); o.stop(t0 + d + 0.6);
    });
  } catch (e) { /* pas de son possible : le message suffit */ }
}

// Bouton « Me prévenir » : débloque le son (geste de l'utilisateur) et demande la permission des notifications Windows.
export async function activerAlertes() {
  ecrire(CLE_SON, 'oui');
  sonner();
  if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
    try { await Notification.requestPermission(); } catch (e) { /* refusé */ }
  }
  toast(notificationsPermises() ? 'Alertes de tranchage activées : son et notification.' : 'Son activé. Notifications Windows refusées par le navigateur : seul le son et le message préviendront.');
}
export function couperSonnerie() { ecrire(CLE_SON, 'non'); toast('Son des tranchages coupé (le message reste).'); }

function cle(t) { return t.num + '|' + t.fichier + '|' + t.le; }

// À appeler après chaque relecture : annonce les nouveaux fichiers tranchés.
export function verifierTranchages(ctx) {
  const a = agent(ctx.m);
  const liste = (a && a.tranches) || [];
  let vus;
  try { vus = JSON.parse(lire(CLE_VUS, 'null')); } catch (e) { vus = null; }
  const premier = !Array.isArray(vus);
  const deja = new Set(premier ? [] : vus);
  const nouveaux = premier ? [] : liste.filter(t => !deja.has(cle(t)));
  ecrire(CLE_VUS, JSON.stringify(liste.map(cle).concat(premier ? [] : vus).slice(0, 200)));
  if (!nouveaux.length) return;
  if (sonnerieActive()) sonner();
  nouveaux.slice(0, 3).forEach(t => {
    const c = ctx.m.liste('commandes').find(x => x.numero === t.num);
    const qui = c ? t.num + ' (' + (c.client || '') + ')' : t.num;
    toast('Tranchage fini : ' + qui + ' est prêt à imprimer.');
    if (notificationsPermises()) {
      try {
        const n = new Notification('Georama : tranchage fini', { body: qui + ' : ' + t.fichier + ' est prêt. Sur le DESKTOP : fiche de la commande › « Valider et imprimer ».', tag: 'tranche-' + cle(t) });
        n.onclick = () => { window.focus(); if (c) location.hash = '#/production/fiche/' + c.id; n.close(); };
      } catch (e) { /* rien */ }
    }
  });
}
