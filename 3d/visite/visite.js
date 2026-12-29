/* Georama : visite 3D pour le site d'un client (premier cas : une pourvoirie). Moteur : ../vue.js.
   Trois façons d'ouvrir : lien privé (#code.cle), fichier autonome (VISITE_FICHIER), essai sur l'ordi (?essai=barriere, 3d/essai/). */
(function () {
  "use strict";
  const G = window.Georama3D, $ = i => document.getElementById(i);
  const TX = {
    fr: { gens: "Nous sommes", tous: "Peu importe", pers: n => n + (n > 1 ? " personnes" : " personne"), ete: "Été", hiver: "Hiver", langue: "English",
      visiter: "Visite guidée", arreter: "Arrêter la visite", ensemble: "Vue d’ensemble", dessus: "Vue de dessus", plus: "Rapprocher", moins: "Éloigner",
      chalet: "Chalets", lac: "Lacs", quai: "Quais", service: "Services", jusqua: n => "jusqu’à " + n, retour: "Tous les lieux",
      trouve: n => n ? n + (n > 1 ? " chalets assez grands" : " chalet assez grand") : "Aucun chalet assez grand. Appelez pour un groupe.",
      explorer: "Choisissez un lieu", groupe: n => n + " chalets", quaiPres: (d, l) => `Quai le plus proche : ${d} à vol d’oiseau${l ? ", " + l : ""}.`,
      regarder: "Voir la vue du chalet", reserver: "Demander ce chalet", appeler: "Appeler", photos: "Photos", avenir: "Photo à venir", 
      vues: ["Extérieur", "Cuisine", "Chambres", "Vue sur le lac"], plein: "Plein écran", quitter: "Quitter le plein écran", fermer: "Fermer", prec: "Photo précédente", suiv: "Photo suivante",
      mesure: "Fond du lac d’après une bathymétrie mesurée.", simule: "Fond du lac illustré : les profondeurs ne sont pas mesurées.",
      glace: "La maquette ne montre pas l’épaisseur de la glace. Informez-vous à l’accueil avant de vous y aventurer.",
      peche: "À pêcher ici", taille: "Taille : ", exPeche: "Exemple : espèces et tailles à confirmer avec l’Auberge.", pres: "Autour de ce lac", essai: "Essai : l’emplacement des chalets, les poissons et les photos sont des exemples, à confirmer avec l’Auberge.",
      pied: "Visite 3D illustrative, à ne pas utiliser pour la navigation. Par", aideT: "Un doigt pour tourner, deux pour zoomer. Touchez un lieu.", aideS: "Glissez pour tourner, molette pour zoomer. Cliquez sur un lieu." },
    en: { gens: "We are", tous: "Any size", pers: n => n + (n > 1 ? " people" : " person"), ete: "Summer", hiver: "Winter", langue: "Français",
      visiter: "Guided tour", arreter: "Stop the tour", ensemble: "Overview", dessus: "Top view", plus: "Zoom in", moins: "Zoom out",
      chalet: "Cabins", lac: "Lakes", quai: "Docks", service: "Services", jusqua: n => "up to " + n, retour: "All places",
      trouve: n => n ? n + (n > 1 ? " cabins large enough" : " cabin large enough") : "No cabin is large enough. Call us for a group.",
      explorer: "Choose a place", groupe: n => n + " cabins", quaiPres: (d, l) => `Nearest dock: ${d} in a straight line${l ? ", " + l : ""}.`,
      regarder: "See the view from the cabin", reserver: "Request this cabin", appeler: "Call", photos: "Photos", avenir: "Photo coming soon",
      vues: ["Outside", "Kitchen", "Bedrooms", "Lake view"], plein: "Full screen", quitter: "Exit full screen", fermer: "Close", prec: "Previous photo", suiv: "Next photo",
      mesure: "Lake bed based on measured depths.", simule: "Illustrated lake bed: depths are not measured.",
      glace: "The model does not show ice thickness. Ask at the front desk before going out.",
      peche: "Fish in this lake", taille: "Size: ", exPeche: "Example: species and sizes to be confirmed with the lodge.", pres: "Around this lake", essai: "Trial: cabin locations, fish and photos are examples, to be confirmed with the lodge.",
      pied: "Illustrative 3D tour, not for navigation. By", aideT: "One finger to turn, two to zoom. Tap a place.", aideS: "Drag to turn, scroll to zoom. Click a place." }
  };
  let lg = /^en/i.test(navigator.language) ? "en" : "fr", T = TX[lg], V, vue, cam, choisi = null, hiver = false, gens = 0, tour = 0;
  const el = (n, p, ...e) => { const x = Object.assign(document.createElement(n), p); x.append(...e.filter(q => q !== null)); return x; };
  const especes = q => (q.poissons || []).map(f => lg === "en" && f.nom_en || f.nom);
  const nom = p => lg === "en" && p.nom_en || p.nom, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const metres = mm => { const m = mm * V.m_par_mm; return m < 1000 ? Math.max(10, Math.round(m / 10) * 10) + " m" : (m / 1000).toFixed(1).replace(".", lg === "fr" ? "," : ".") + " km"; };
  const present = p => !(p.saison === "ete" && hiver) && !(p.saison === "hiver" && !hiver);
  const convient = p => p.type !== "chalet" || !gens || p.places >= gens;
  const proche = (p, type) => V.points.filter(q => q.type === type && q !== p).sort((a, b) => dist(p, a) - dist(p, b))[0];

  // ------------------------------------------------------------ hiver : lacs gelés à plat, sol blanc
  function preparerSaisons() {
    const d = vue.d, t = d.terrain, { nx, ny, z, c } = t, eau = new Set(V.eau), n = nx * ny, zh = z.slice(), vu = new Uint8Array(n), pile = new Int32Array(n), plan = new Int32Array(n);
    let no = 0;
    for (let s = 0; s < n; s++) {
      if (vu[s] || !eau.has(c[s])) continue;
      let a = 0, b = 0; pile[b++] = s; vu[s] = 1;
      while (a < b) { const k = pile[a++], i = k % nx; for (const v of [i ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, k - nx, k + nx]) if (v >= 0 && v < n && !vu[v] && eau.has(c[v])) { vu[v] = 1; pile[b++] = v; } }
      const h = Array.from(pile.subarray(0, b), k => z[k]).sort((x, y) => x - y), niveau = h[Math.floor((b - 1) * 0.9)];
      for (let k = 0; k < b; k++) { zh[pile[k]] = Math.max(z[pile[k]], niveau); plan[pile[k]] = no + 1; }
      no++;
    }
    // plan d'eau le plus proche d'un point, et la direction de cette eau (autour, dans 70 mm)
    const eauPres = (p, r) => { const i0 = Math.round((p.x + vue.demi[0]) / t.px), j0 = Math.round((p.y + vue.demi[1]) / t.py), m = Math.ceil(r / t.px); let best = null, sx = 0, sy = 0;
      for (let j = Math.max(0, j0 - m); j <= Math.min(ny - 1, j0 + m); j++) for (let i = Math.max(0, i0 - m); i <= Math.min(nx - 1, i0 + m); i++) { const q = plan[j * nx + i]; if (!q) continue; const e = Math.hypot(i - i0, j - j0); if (!best || e < best.e) best = { q, e }; }
      if (!best) return null; const R = Math.ceil(70 / t.px);
      for (let j = Math.max(0, j0 - R); j <= Math.min(ny - 1, j0 + R); j++) for (let i = Math.max(0, i0 - R); i <= Math.min(nx - 1, i0 + R); i++) if (plan[j * nx + i] === best.q) { const e = Math.hypot(i - i0, j - j0) || 1; sx += (i - i0) / (e * e); sy += (j - j0) / (e * e); }
      return { q: best.q, dir: [sx, sy] }; };
    for (const p of V.points) if (p.type === "lac") p.eau = (eauPres(p, 20) || {}).q;
    for (const p of V.points) if (p.type !== "lac") { const e = eauPres(p, p.type === "quai" ? 10 : 45); p.dir = e && e.dir; p.lac = e && V.points.filter(l => l.type === "lac" && l.eau === e.q).sort((a, b) => dist(p, a) - dist(p, b))[0] || null; }
    const blanc = d.palette.map((p, i) => eau.has(i) ? [196, 219, 233] : V.rivieres.includes(i) ? [176, 206, 226] : V.chemins.includes(i) ? [140, 156, 172] : i === d.socle ? p : p[1] > p[0] + 20 ? [240, 243, 246] : p);
    const garde = {};
    garde.false = { z, ter: vue.ter, mur: vue.mur };
    vue.saison = h => {
      if (!garde[h]) { t.z = zh; vue.teintes = blanc; const m = vue.zmax; vue._terrain(); vue.zmax = m; vue.mur.c = garde.false.mur.c; garde[h] = { z: zh, ter: vue.ter, mur: vue.mur }; }
      t.z = garde[h].z; vue.ter = garde[h].ter; vue.mur = garde[h].mur; vue.hiver = h;
      for (const p of V.points) p.z = (vue.sol(p.x, p.y) || 0) + (p.type === "lac" ? 2 : 9);
    };
  }

  // ------------------------------------------------------------ repères cliquables par-dessus la 3D
  const boutons = new Map();
  function bouton(cle) { let b = boutons.get(cle); if (!b) { b = el("button", { type: "button" }); boutons.set(cle, b); $("reperes").append(b); } return b; }
  function placer(c) {
    const w = vue.cv.clientWidth, h = vue.cv.clientHeight, b = vue.repere(c), tn = Math.tan(G.FOV / 2), e = [0, 1, 2].map(i => c.cible[i] + c.dist * b.z[i]);
    const ecran = p => { const v = [p.x - e[0], p.y - e[1], p.z - e[2]], q = a => v[0] * a[0] + v[1] * a[1] + v[2] * a[2], f = -q(b.z); return f < 1 ? null : { x: w / 2 + q(b.x) / (f * tn) * h / 2, y: h / 2 - q(b.y) / (f * tn) * h / 2, f }; };
    const cache = p => { const v = [e[0] - p.x, e[1] - p.y, e[2] - p.z], l = Math.hypot(...v); for (let s = 6; s < l; s += 4) { const z = p.z + v[2] * s / l; if (z > vue.zmax) return false; const q = vue.sol(p.x + v[0] * s / l, p.y + v[1] * s / l); if (q !== null && q > z + 1) return true; } return false; };
    const rang = { service: 1, lac: 2, chalet: 3, quai: 4 }, pris = [], vus = new Set();
    const libre = (x, y, l, h) => !pris.some(r => Math.abs(r.x - x) < (r.l + l) / 2 + 4 && Math.abs(r.y - y) < (r.h + h) / 2 + 4);
    const poser = (cle, s, texte, cls, clic, force) => {
      const lignes = texte.split("\n"), l = Math.max(...lignes.map(m => m.length)) * 7.6 + 28, ht = 12 + 18 * lignes.length; if (s.x < -l || s.x > w + l || s.y < -20 || s.y > h + 20 || !force && !libre(s.x, s.y, l, ht)) return false;
      const k = bouton(cle); if (k.textContent !== texte) k.textContent = texte; if (k.className !== cls) k.className = cls; k.onclick = clic; k.hidden = false;
      k.style.transform = `translate(${Math.round(s.x)}px,${Math.round(s.y)}px) translate(-50%,-50%)`; pris.push({ x: s.x, y: s.y, l, h: ht }); vus.add(cle); return true;
    };
    const pts = V.points.filter(p => present(p) && convient(p)).map(p => ({ p, s: ecran(p) })).filter(q => q.s);
    const ch = pts.find(q => q.p === choisi); if (ch) poser(ch.p.id, ch.s, nom(ch.p), "rep choisi", () => ouvrir(ch.p), true);
    // chalets trop serrés à l'écran : un seul bouton « 12 chalets » qui rapproche
    const reste = [], grappes = [];
    for (const q of pts) { if (q === ch) continue; if (q.p.type !== "chalet") { reste.push(q); continue; }
      const g = grappes.find(g => Math.abs(g.s.x - q.s.x) < 84 && Math.abs(g.s.y - q.s.y) < 32); if (g) g.l.push(q); else grappes.push({ s: q.s, l: [q] }); }
    for (const g of grappes.filter(g => g.l.length > 1)) { const m = g.l.map(q => q.p), n = m.length, x = m.reduce((a, p) => a + p.x, 0) / n, y = m.reduce((a, p) => a + p.y, 0) / n;
      poser("g" + m[0].id, { x: g.l.reduce((a, q) => a + q.s.x, 0) / n, y: g.l.reduce((a, q) => a + q.s.y, 0) / n }, T.groupe(n), "rep", () => { finTour(); aller(x, y, Math.max(45, Math.min(c.dist * 0.4, 320)), 0.95); }); }
    for (const g of grappes.filter(g => g.l.length === 1)) reste.push(g.l[0]);
    reste.sort((a, b) => rang[a.p.type] - rang[b.p.type] || a.s.f - b.s.f);
    for (const q of reste) { if (q.p.type === "quai" && c.dist > 700) continue; const cls = "rep " + q.p.type + (cache(q.p) ? " loin" : ""), clic = () => { finTour(); ouvrir(q.p); }, e = especes(q.p);
      // le nom et les poissons si la place le permet, sinon le nom seul
      if (!(e.length && (w > 600 || c.dist < 900) && poser(q.p.id, q.s, nom(q.p) + "\n" + e.join("\n"), cls, clic))) poser(q.p.id, q.s, nom(q.p), cls, clic); }
    for (const [k, b2] of boutons) if (!vus.has(k)) b2.hidden = true;
  }

  // ------------------------------------------------------------ déplacements
  function aller(x, y, d, pitch, yaw) { cam.fige(); cam.aller({ yaw: yaw === undefined ? cam.cam().yaw : yaw, pitch, dist: d, cible: [x, y, vue.sol(x, y) || 0] }); }
  function vueDe(p) {                                             // derrière le chalet, tourné vers le lac le plus proche
    const yaw = Math.atan2(-p.dir[0], p.dir[1]), z0 = vue.sol(p.x, p.y) || 0; let pitch = 0.2; const d = 48;
    for (; pitch < 0.9; pitch += 0.05) { let ok = true; for (let s = 8; s <= d; s += 4) { const q = Math.cos(pitch) * s, z = vue.sol(p.x + q * Math.sin(yaw), p.y - q * Math.cos(yaw)); if (z !== null && z + 7 > z0 + 4 + Math.sin(pitch) * s) { ok = false; break; } } if (ok) break; }
    cam.fige(); cam.aller({ yaw, pitch, dist: d, cible: [p.x, p.y, z0 + 4] });
  }
  function visite() {
    if (tour) return finTour();
    const l = V.points.filter(p => present(p) && (p.type === "lac" || p.type === "service")); l.sort((a, b) => b.y - a.y); let i = 0;
    const pas = () => { if (i >= l.length) { finTour(); fermer(); $("ensemble").click(); return; } ouvrir(l[i++], true); tour = setTimeout(pas, 5500); };
    $("visiter").textContent = T.arreter; pas();
  }
  function finTour() { clearTimeout(tour); tour = 0; $("visiter").textContent = T.visiter; }

  // ------------------------------------------------------------ panneau : liste ou fiche
  const image = (p, i) => { const f = (p.photos || [])[i]; if (f) return f;
    const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="#DDE1D6"/><path d="M0 490L190 330 330 440 480 290 800 510V600H0Z" fill="#C3CAB8"/><g font-family="Segoe UI,sans-serif" text-anchor="middle" fill="#3A4036"><text x="400" y="165" font-size="52" font-weight="600">${T.vues[i]}</text><text x="400" y="215" font-size="34">${T.avenir}</text></g></svg>`;
    return { src: "data:image/svg+xml," + encodeURIComponent(s), alt: T.vues[i] + " · " + T.avenir }; };
  function liste() {
    const p = $("panneau"); p.replaceChildren(el("h2", { textContent: gens ? T.trouve(V.points.filter(q => q.type === "chalet" && convient(q)).length) : T.explorer }));
    for (const type of ["chalet", "lac", "service"]) {
      const l = V.points.filter(q => q.type === type && present(q) && convient(q)); if (!l.length || gens && type !== "chalet") continue;
      p.append(el("h3", { textContent: T[type] }), el("ul", {}, ...l.map(q => el("li", {}, el("button", { type: "button", className: "choix", onclick: () => { finTour(); ouvrir(q); } }, nom(q), q.places || q.poissons ? el("span", { textContent: q.places ? T.jusqua(q.places) : especes(q).join(", ") }) : null)))));
    }
    p.hidden = false; p.scrollTop = 0;
  }
  function fermer() { choisi = null; liste(); cam.peindre(); }
  function fiche(q) {
    const p = $("panneau"), k = [el("button", { type: "button", className: "retour", textContent: "‹ " + T.retour, onclick: () => { finTour(); fermer(); } }), el("h2", { textContent: nom(q) })];
    if (q.places) k.push(el("p", { textContent: T.jusqua(q.places).replace(/^./, m => m.toUpperCase()) + T.pers(q.places).replace(/^\d+/, "") }));
    const tx = lg === "en" && q.texte_en || q.texte; if (tx) k.push(el("p", { textContent: tx }));
    if (q.type === "lac") {
      if (q.poissons && q.poissons.length) k.push(el("h3", { textContent: T.peche }), el("ul", { className: "poissons" }, ...q.poissons.map(f => el("li", {}, el("strong", { textContent: lg === "en" && f.nom_en || f.nom }), el("span", { textContent: T.taille + (lg === "en" && f.taille_en || f.taille) })))), V.essai ? el("p", { className: "note", textContent: T.exPeche }) : "");
      k.push(el("p", { className: "note", textContent: hiver ? T.glace : q.mesure ? T.mesure : T.simule }));
      const l = V.points.filter(o => (o.type === "chalet" || o.type === "quai") && present(o) && o.lac === q);
      if (l.length) k.push(el("h3", { textContent: T.pres }), el("ul", {}, ...l.map(o => el("li", {}, el("button", { type: "button", className: "choix", onclick: () => { finTour(); ouvrir(o); } }, nom(o), o.places ? el("span", { textContent: T.jusqua(o.places) }) : null)))));
    } else {
      const n = Math.max(q.photos.length, q.type === "chalet" ? 4 : 1);
      k.push(el("div", { className: "photos" }, ...Array.from({ length: n }, (_, i) => { const f = image(q, i); return el("button", { type: "button", onclick: () => montrer(q, i, n) }, el("img", { src: f.src, alt: f.alt || "" })); })));
      const d = q.type === "chalet" && !hiver && proche(q, "quai"); if (d) k.push(el("p", { textContent: T.quaiPres(metres(dist(q, d)), d.lac && nom(d.lac)) }));
      const a = el("div", { className: "actions" });
      if (q.type === "chalet") a.append(el("a", { className: "fort", href: V.reserver, target: "_blank", rel: "noopener", textContent: T.reserver }), q.dir ? el("button", { type: "button", textContent: T.regarder, onclick: () => { finTour(); vueDe(q); } }) : "");
      if (q.type !== "quai") a.append(el("a", { href: "tel:+1" + V.telephone.replace(/\D/g, ""), textContent: T.appeler + " " + V.telephone }));
      k.push(a);
    }
    p.replaceChildren(...k); p.hidden = false; p.scrollTop = 0;
  }
  function ouvrir(q, douce) {
    choisi = q; fiche(q); if (!douce) $("panneau").focus({ preventScroll: true });
    if (q.type === "lac") aller(q.x, q.y, 430, 0.7); else aller(q.x, q.y, q.type === "chalet" ? 75 : 130, 0.75);
  }
  let ph = null;
  function montrer(q, i, n) { ph = { q, i, n }; const f = image(q, i); $("ph-img").src = f.src; $("ph-img").alt = f.alt || ""; $("ph-leg").textContent = `${nom(q)} · ${i + 1} / ${n}`; if (!$("photo").open) $("photo").showModal(); }
  const tourner = s => ph && montrer(ph.q, (ph.i + s + ph.n) % ph.n, ph.n);
  $("ph-av").onclick = () => tourner(-1); $("ph-ap").onclick = () => tourner(1); $("ph-fermer").onclick = () => $("photo").close();
  $("photo").addEventListener("keydown", e => { if (e.key === "ArrowLeft") tourner(-1); if (e.key === "ArrowRight") tourner(1); });

  function ecrire() {
    T = TX[lg]; document.documentElement.lang = lg === "en" ? "en-CA" : "fr-CA";
    $("t-gens").textContent = T.gens; $("langue").textContent = T.langue; $("langue").lang = lg === "en" ? "fr" : "en";
    for (const i of ["ete", "hiver", "ensemble", "dessus"]) $(i).textContent = T[i];
    $("visiter").textContent = tour ? T.arreter : T.visiter; $("plus").ariaLabel = T.plus; $("moins").ariaLabel = T.moins; $("ph-fermer").ariaLabel = T.fermer; $("ph-av").ariaLabel = T.prec; $("ph-ap").ariaLabel = T.suiv;
    const m = Math.max(...V.points.map(p => p.places || 0));
    $("gens").replaceChildren(new Option(T.tous, 0), ...Array.from({ length: m }, (_, i) => new Option(T.pers(i + 1), i + 1))); $("gens").value = gens;
    $("pied").textContent = T.pied; $("plein").textContent = document.fullscreenElement ? T.quitter : T.plein; $("essai").textContent = T.essai; $("essai").hidden = !V.essai; $("aide").textContent = G.mobile ? T.aideT : T.aideS;
    if (choisi) fiche(choisi); else liste();
  }
  function saison(h) { hiver = h; vue.saison(h); $("ete").ariaPressed = String(!h); $("hiver").ariaPressed = String(h); if (choisi && !present(choisi)) choisi = null; if (choisi) fiche(choisi); else liste(); cam.peindre(); }

  async function demarrer() {
    const m = /^[a-z0-9-]+$/.exec(new URLSearchParams(location.search).get("essai") || "");
    const lien = /^#([0-9a-f]{16})\.([\w-]{43})$/.exec(location.hash);
    // un seul fichier (tout est dans la page), ou lien privé : points et maquette chiffrés, la clé n'est que dans le lien
    const seul = window.VISITE_FICHIER || (lien ? JSON.parse(new TextDecoder().decode(await G.ouvrir(lien[1], lien[2]))) : null);
    if (!seul && (!m || !G.LOCAL)) throw new G.Souci("Le lien semble incomplet. Copiez-le au complet, ou écrivez-nous à info@georama.ca.");
    V = seul ? seul.V : await (await fetch("/3d/essai/" + m[0] + ".json", { cache: "no-store" })).json();
    $("titre").textContent = V.titre; document.title = V.titre + " · Visite 3D";
    let brut;
    if (seul) { const o = Uint8Array.from(atob(seul.bin), c => c.charCodeAt(0)); brut = new Uint8Array(await new Response(new Blob([o]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()); seul.bin = null; }
    else brut = await G.ouvrir(...V.maquette.split("."));
    const d = G.lire(brut);
    vue = new G.Vue($("vue"), d); preparerSaisons(); vue.saison(false);
    ecrire(); vue.apres = placer; cam = G.brancher(vue, d.infos.sens || 0);
    $("gens").onchange = e => { gens = +e.target.value; finTour(); choisi = null; liste(); cam.peindre(); };
    document.addEventListener("fullscreenchange", () => { $("plein").textContent = document.fullscreenElement ? T.quitter : T.plein; });
    $("ete").onclick = () => saison(false); $("hiver").onclick = () => saison(true);
    $("langue").onclick = () => { lg = lg === "fr" ? "en" : "fr"; ecrire(); cam.peindre(); };
    $("visiter").onclick = visite; $("vue").addEventListener("pointerdown", finTour); $("ensemble").addEventListener("click", finTour); $("dessus").addEventListener("click", finTour);
    $("attente").hidden = true; $("outils").hidden = false; $("aide").hidden = false; setTimeout(() => $("aide").classList.add("parti"), 9000);
    if (G.LOCAL) window.visiteEssai = { V, vue, cam };
  }
  window.addEventListener("hashchange", () => location.reload());
  demarrer().catch(e => { console.error(e); G.arreter(e instanceof G.Souci ? e.message : "La visite n’a pas pu s’ouvrir. Rechargez la page."); });
})();
