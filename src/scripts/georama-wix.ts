export {};
// Branchement du site Georama sur Wix (panier, paiement), chargé sur toutes les pages.
// Remplace le code Velo de l'ancien site (public/commande.js et backend/georama.web.js), qui ne tourne plus en headless.
//
// 1. /zone/ : l'outil (outil.georama.ca) envoie « georama-commander » ; la page le relaie en événement
//    « georama-commander » (voir outils/preparer.py). Ici : la bonne variante de « Maquette Georama »,
//    la texture et le lien de la maquette vont au panier Wix, puis le client arrive sur /panier/.
// 2. /panier/ : lit le panier Wix (quantité, retirer, total) et ouvre le paiement hébergé par Wix.
// 3. Toutes les pages : petit compteur sur l'icône du panier, sans charger le SDK de Wix (mémorisé localement).
//
// Le SDK de Wix (lourd) n'est chargé qu'au moment d'en avoir besoin (import dynamique).

const CLE_NB = "georama-panier-nb";
// Version anglaise (/en/…) : mêmes produits et mêmes variantes Wix (en français), textes et adresses en anglais.
const EN = document.documentElement.lang.startsWith("en");
const T = (fr: string, en: string) => (EN ? en : fr);
const URL_PANIER = EN ? "/en/cart" : "/panier";
const URL_MERCI = EN ? "/en/thank-you" : "/merci";
// Noms et détails venus de Wix (catalogue en français), affichés en anglais sur /en/cart.
const WIX_EN: [RegExp, string][] = [
  [/^Maquette Georama$/, "Georama model"],
  [/Planche de cribbage/, "Cribbage board"], [/Support de maquette/, "Model stand"],
  [/Diffuseurs? d'odeur( pour la chasse)?/, "Hunting scent diffusers"], [/Porte-montages( de pêche)?/, "Fishing rig holders"],
  [/Gabarit de sciage( à billots)?/, "Log sawing template"], [/paquet de (\d)/i, "pack of $1"], [/Ensemble de 5/, "Set of 5"],
  [/^Format\s*:/, "Format:"], [/^Couleurs?\s*:/, "Colours:"], [/^Cadre\s*:/, "Frame:"], [/^Type de maquette\s*:/, "Type:"],
  [/^Texture d'arbre\s*:/, "Tree texture:"], [/^Palette( de couleurs)?\s*:/, "Palette:"], [/^Texte de la plaque\s*:/, "Plaque text:"],
  [/^Diamètre( du billot)?\s*:/, "Log diameter:"], [/^Plan( de coupe)?\s*:/, "Plan:"], [/^Lieu à géolocaliser[^:]*:/, "Your model:"],
  [/ po\b/g, " in"], [/Sans cadre/, "No frame"], [/Cadre bois pâle/, "Light wood frame"], [/Cadre noir/, "Black frame"], [/Cadre blanc/, "White frame"],
  [/Avec texture d'arbre/, "With tree texture"], [/Sans texture d'arbre/, "Without tree texture"], [/Une couleur - Essentiel/, "Single colour - Essentiel"],
  [/Boréal/, "Boreal"], [/Sapinière/, "Fir Forest"], [/Arctique/, "Arctic"], [/^Terre \(/, "Earth ("],
  [/Terre, érablière et chalet/, "Woodlot, sugar bush and cabin"], [/Territoire de chasse/, "Hunting territory"], [/Pêche et fond de lac/, "Fishing and lake depth"],
  [/Ville et quartier/, "City and neighbourhood"], [/Sommet et sentier/, "Mountain and trail"],
];
const enAnglais = (x: string) => (EN ? WIX_EN.reduce((t, [r, v]) => t.replace(r, v), x) : x);
const FORMAT_DEFAUT = "10 × 12 po (25 × 30 cm)";
const TYPES: Record<string, string> = {
  ville: "Ville et quartier",
  chasse: "Territoire de chasse",
  proprio: "Terre, érablière et chalet",
  ferme: "Terre, érablière et chalet",
  peche: "Pêche et fond de lac",
  pleinair: "Sommet et sentier",
};
const GAMMES: Record<string, string> = {
  boreal: "Boréal (vert forêt, bleu profond, noir minéral)",
  sapiniere: "Sapinière (vert pin, brun foncé, bleu marine)",
  arctique: "Arctique (blanc, gris, bleu foncé, bleu pâle)",
  terre: "Terre (beige, brun foncé, blanc, bleu brume)",
  unie: "Une couleur - Essentiel",
};
const CADRES: Record<string, string> = {
  sans: "Sans cadre",
  aucun: "Sans cadre", // Éditions de la boutique (cd=aucun)
  bois: "Cadre bois pâle",
  noir: "Cadre noir",
  blanc: "Cadre blanc",
};

declare global {
  interface Window { georamaSuivi?: (nom: string, d?: Record<string, unknown>) => void }
}

const suivi = (nom: string, d?: Record<string, unknown>) => {
  try { window.georamaSuivi?.(nom, d); } catch { /* la mesure ne bloque jamais la commande */ }
};
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);

// ---------- compteur Entonnoir (collection CMS lue par le hub ; voir src/pages/api/compteur.ts) ----------
// Mêmes champs et mêmes noms de pages que l'ancien compteur Velo, pour que le hub continue de lire l'entonnoir :
// visite de cart-page (panier), checkout (paiement ouvert), thank-you-page (merci), carte-cadeau ; étapes de l'outil.
function session(): string {
  try {
    let s = sessionStorage.getItem("georama-session");
    if (!s) { s = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); sessionStorage.setItem("georama-session", s); }
    return s;
  } catch { return Date.now().toString(36) + "x0000000"; }
}
function provenance(): { source: string; support: string; campagne: string; contenu: string } {
  let p: Record<string, string> = {};
  try { p = JSON.parse(sessionStorage.getItem("georama-utm") || "{}"); } catch { /* rien */ }
  let ref = "";
  try {
    ref = sessionStorage.getItem("georama-ref") ?? "";
    if (!sessionStorage.getItem("georama-ref-lu")) {
      const h = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : "";
      ref = h && !/(^|\.)georama\.ca$|wix-site-host\.com$/.test(h) ? h : "";
      sessionStorage.setItem("georama-ref", ref);
      sessionStorage.setItem("georama-ref-lu", "1");
    }
  } catch { /* rien */ }
  const parRef = /google\./.test(ref) ? "google" : /facebook\.|fb\.|instagram\./.test(ref) ? "facebook" : /bing\./.test(ref) ? "bing" : ref;
  return {
    source: (p.utm_source || (p.fbclid ? "facebook" : p.gclid ? "google" : parRef) || "direct").slice(0, 80),
    support: (p.utm_medium || "").slice(0, 80),
    campagne: (p.utm_campaign || "").slice(0, 120),
    contenu: (p.utm_content || "").slice(0, 120),
  };
}
const appareil = () => (/iPad|Tablet/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) >= 700) ? "Tablet" : /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "Mobile" : "Desktop");
const nettoyer = (s: unknown, max: number) => String(s ?? "").replace(/[^\p{L}\p{N} ._\-/:=&,;+%|()]/gu, "").slice(0, max);

function compter(etape: string, extra: { segment?: string; page?: string; zone?: string } = {}) {
  try {
    const corps = JSON.stringify({
      session: session(), etape, appareil: appareil(), ...provenance(),
      segment: nettoyer(extra.segment, 40),
      page: nettoyer(extra.page ?? (location.pathname.replace(/^\/|\/$/g, "") || "accueil"), 120),
      zone: nettoyer(extra.zone, 600),
    });
    if (!navigator.sendBeacon?.("/api/compteur", new Blob([corps], { type: "application/json" }))) {
      fetch("/api/compteur", { method: "POST", body: corps, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
    }
  } catch { /* le compteur ne bloque jamais la page */ }
}

const PAGES_VISITE: Record<string, string> = { "/panier/": "cart-page", "/merci/": "thank-you-page", "/carte-cadeau/": "carte-cadeau", "/lp/cadeau/": "carte-cadeau",
  "/en/cart/": "cart-page", "/en/thank-you/": "thank-you-page" };
// Les adresses du site n'ont pas de barre finale (hébergement Wix) ; CHEMIN la remet pour comparer.
const CHEMIN = location.pathname.replace(/\/*$/, "/");
if (PAGES_VISITE[CHEMIN]) compter("visite", { page: PAGES_VISITE[CHEMIN] });
window.addEventListener("georama-pret", (e) => compter("outil", { segment: (e as CustomEvent).detail?.segment }));
window.addEventListener("georama-etape", (e) => {
  const d = (e as CustomEvent).detail || {};
  if (d.premiere === false || typeof d.etape !== "string") return; // une entrée par étape et par visite, comme l'ancien compteur
  compter(d.etape, { segment: d.segment, zone: d.zone });
});
document.addEventListener("click", (e) => {
  if ((e.target as HTMLElement).closest('[data-suivi="carte-cadeau-acheter"]')) compter("carte-offrir", { page: "carte-cadeau" });
});

// ---------- compteur de l'icône du panier ----------
function afficherNombre(n: number) {
  try { localStorage.setItem(CLE_NB, String(n)); } catch { /* stockage indisponible */ }
  document.querySelectorAll<HTMLAnchorElement>('a[href="/panier"],a[href="/panier/"],a[href="/en/cart"],a[href="/en/cart/"],a[href="https://www.georama.ca/en/cart"]').forEach((a) => {
    let b = a.querySelector<HTMLElement>(".compteur-panier");
    if (n > 0) {
      if (!b) { b = document.createElement("span"); b.className = "compteur-panier"; a.appendChild(b); }
      b.textContent = String(n);
      a.setAttribute("aria-label", EN ? `Cart, ${n} item${n > 1 ? "s" : ""}` : `Panier, ${n} article${n > 1 ? "s" : ""}`);
    } else if (b) {
      b.remove();
      a.setAttribute("aria-label", T("Panier", "Cart"));
    }
  });
}
try { const n = Number(localStorage.getItem(CLE_NB) || 0); if (n > 0) afficherNombre(n); } catch { /* rien */ }

// ---------- Commander (page /zone/) ----------
interface Commande {
  segment?: string; link?: string; gamme?: string; cadre?: string; texture?: boolean; plaques?: number; accessoire?: string;
}

function voile(): HTMLElement {
  let v = document.getElementById("commandeAttente");
  if (!v) {
    v = document.createElement("div");
    v.id = "commandeAttente";
    v.className = "commande-attente";
    v.setAttribute("role", "alertdialog");
    v.setAttribute("aria-live", "assertive");
    document.body.appendChild(v);
  }
  return v;
}

function message(html: string) {
  const v = voile();
  v.innerHTML = `<div>${html}</div>`;
  v.hidden = false;
  v.querySelector<HTMLButtonElement>("[data-fermer]")?.addEventListener("click", () => { v.hidden = true; });
}

function echec(d: Commande, raison: string) {
  console.error("Commande Georama :", raison, d);
  suivi("commande-echec", { raison: raison.slice(0, 80) });
  const lien = d.link ? `<p style="overflow-wrap:anywhere;font-size:14px">${T("Votre lien de maquette (déjà copié) :", "Your model link (already copied):")}<br><a href="${esc(d.link)}">${esc(d.link)}</a></p>` : "";
  const courriel = `<a href="mailto:info@georama.ca?subject=${T("Commande%20Georama", "Georama%20order")}&body=${encodeURIComponent(d.link || "")}">info@georama.ca</a>`;
  message(EN
    ? `<p><strong>The cart couldn't open.</strong></p><p>Try again in a moment, or email ${courriel} with your link: we'll take your order by hand.</p>${lien}<button class="btn btn-vert" type="button" data-fermer>Close</button>`
    : `<p><strong>Le panier n'a pas pu s'ouvrir.</strong></p><p>Réessayez dans un instant, ou écrivez à ${courriel} avec votre lien : la commande sera prise à la main.</p>${lien}<button class="btn btn-vert" type="button" data-fermer>Fermer</button>`);
}

let commandeEnCours = false;
async function commander(d: Commande) {
  if (commandeEnCours) return;
  if (d.segment === "entreprise") { location.href = T("/organisations/#demande", "/en/organizations#demande"); return; }
  const V = (await import("../lib/variantes-maquette.json")).default;
  const type = TYPES[d.segment || ""];
  const couleurs = GAMMES[d.gamme || "boreal"];
  const cadre = CADRES[d.cadre || "sans"];
  // Grand format : 4 plaques = 20 × 24 po, 6 plaques = 24 × 30 po (sans ça, un grand format partait au panier au prix du 10 × 12).
  const format = d.plaques === 4 ? "20 × 24 po (51 × 61 cm)" : d.plaques === 6 ? "24 × 30 po (61 × 76 cm)" : !d.plaques || d.plaques === 1 ? FORMAT_DEFAUT : "";
  if (!format) { echec(d, `format sans variante : ${d.plaques} plaques`); return; }
  const variante = type && couleurs && cadre ? (V.variantes as Record<string, string>)[[type, couleurs, cadre, format].join("|")] : undefined;
  if (!variante) { echec(d, `combinaison inconnue : ${d.segment}/${d.gamme}/${d.cadre}`); return; }
  if (!d.link) { echec(d, "lien de maquette absent"); return; }
  commandeEnCours = true;
  message(T("<p><strong>Votre maquette s'en va au panier…</strong></p>", "<p><strong>Your model is on its way to the cart…</strong></p>"));
  try {
    const { addToCart } = await import("../wix/storefront/cart");
    const panier = await addToCart(V.produit, variante, 1, {
      modifierChoices: { [V.modificateurs.texture]: d.texture ? "Avec texture d'arbre" : "Sans texture d'arbre" },
      customTextFields: { [V.modificateurs.lien]: d.link.slice(0, 500) },
    });
    afficherNombre(panier.itemCount);
    // Édition avec la case « Ajouter : … » : l'accessoire suit, dans la même palette. S'il échoue, la maquette reste au panier.
    if (d.accessoire) { try { await ajouterAccessoire({ acc: d.accessoire, gamme: d.gamme }); } catch (e) { console.error("Accessoire Georama :", e); } }
    suivi("ajout-panier", { segment: d.segment, gamme: d.gamme, cadre: d.cadre, texture: !!d.texture });
    compter("ajout-panier", { segment: d.segment });
    try { (window as any).fbq?.("track", "AddToCart", { content_type: "product", currency: "CAD" }); } catch { /* rien */ }
    location.href = URL_PANIER;
  } catch (e) {
    commandeEnCours = false;
    echec(d, e instanceof Error ? e.message : String(e));
  }
}
window.addEventListener("georama-commander", (e) => commander((e as CustomEvent<Commande>).detail || {}));

// ---------- Accessoires de la boutique ----------
interface Accessoire { acc?: string; gamme?: string; texte?: string; taille?: string; plan?: string }
async function ajouterAccessoire(d: Accessoire) {
  const A = (await import("../lib/variantes-accessoires.json")).default as Record<string, { produit: string; texte?: string; variantes: Record<string, { id: string; options: Record<string, string> }> }>;
  const p = A[d.acc || ""];
  const v = p && (p.variantes["-"] ?? p.variantes[d.taille ? `${d.taille}|${d.plan}` : d.gamme || "boreal"]);
  if (!v) throw new Error(`accessoire inconnu : ${JSON.stringify(d)}`);
  const { addToCart } = await import("../wix/storefront/cart");
  const texte = (d.texte || "").trim().slice(0, 25);
  const panier = await addToCart(p.produit, v.id, 1, {
    optionChoices: v.options,
    ...(p.texte && texte ? { customTextFields: { [p.texte]: texte } } : {}),
  });
  afficherNombre(panier.itemCount);
  compter("ajout-panier", { segment: "boutique" });
  try { (window as any).fbq?.("track", "AddToCart", { content_type: "product", currency: "CAD" }); } catch { /* rien */ }
}
let ajouts: Promise<unknown> = Promise.resolve(); // un ajout à la fois
window.addEventListener("georama-accessoire", (e) => {
  const d = (e as CustomEvent<Accessoire>).detail || {};
  const fait = (ok: boolean) => window.dispatchEvent(new CustomEvent("georama-accessoire-fait", { detail: { acc: d.acc, ok } }));
  ajouts = ajouts.then(() => ajouterAccessoire(d)).then(() => fait(true), (err) => { console.error("Accessoire Georama :", err); suivi("accessoire-echec", { accessoire: d.acc }); fait(false); });
});
// La boutique (Éditions) envoie le même événement ; ce drapeau lui dit que la caisse Wix est branchée.
(window as any).georamaCaisse = true;

// ---------- Page /panier/ ----------
function vignetteDe(lien?: string): string {
  if (!lien) return "";
  try {
    const u = new URL(lien);
    const q = new URLSearchParams(u.search);
    if (!q.get("lat") || !q.get("lon")) return "";
    [...q.keys()].filter((k) => /^(utm_|fbclid|gclid|x$|apercu$|vue$)/.test(k)).forEach((k) => q.delete(k));
    q.set("apercu", "vignette");
    return "https://outil.georama.ca/index.html?" + q.toString();
  } catch { return ""; }
}
async function pagePanier(boite: HTMLElement) {
  const cartMod = await import("../wix/storefront/cart");
  let occupe = false;

  const afficher = (c: Awaited<ReturnType<typeof cartMod.fetchCart>>, erreur = "") => {
    afficherNombre(c.itemCount);
    const err = erreur ? `<p class="panier-erreur" role="alert">${esc(erreur)}</p>` : "";
    if (!c.lines.length) {
      boite.innerHTML = EN
        ? `${err}<p class="panier-vide">Your cart is empty.</p><p><a class="btn btn-vert" href="/en/create">Create my model</a></p><p><a href="/en/shop">Visit the shop</a></p>`
        : `${err}<p class="panier-vide">Votre panier est vide.</p><p><a class="btn btn-vert" href="/zone">Créer ma maquette</a></p><p><a href="/boutique">Voir la boutique</a></p>`;
      return;
    }
    const lignes = c.lines.map((l) => {
      // Image de la maquette créée dans l'outil : l'outil (v4.44) affiche la vue « Au mur » seule avec apercu=vignette.
      const lienMaquette = l.descriptionLines.map((x) => x.match(/https:\/\/\S+/)?.[0]).find(Boolean);
      const vignette = vignetteDe(lienMaquette);
      const details = l.descriptionLines.map((x) => {
        const lien = x.match(/https:\/\/\S+/);
        return `<li>${lien ? esc(enAnglais(x.replace(lien[0], ""))) + `<a href="${esc(lien[0])}">${T("voir la maquette", "view the model")}</a>` : esc(enAnglais(x))}</li>`;
      }).join("");
      const opts = Array.from({ length: Math.max(5, l.quantity) }, (_, i) => `<option${i + 1 === l.quantity ? " selected" : ""}>${i + 1}</option>`).join("");
      const statut = l.status && l.status !== "IN_STOCK" ? `<li><strong>${T("Cet article n'est plus disponible : retirez-le pour payer.", "This item is no longer available: remove it to check out.")}</strong></li>` : "";
      const image = vignette ? `<a class="panier-vignette" href="${esc(lienMaquette!)}" aria-label="${T("Revoir ma maquette", "View my model again")}"><iframe src="${esc(vignette)}" loading="lazy" tabindex="-1" title="${T("Aperçu de votre maquette", "Preview of your model")}" aria-hidden="true"></iframe></a>`
        : l.imageUrl ? `<span class="panier-vignette panier-photo"><img src="${esc(l.imageUrl)}" alt="" width="300" height="300" loading="lazy"></span>` : "";
      return `<div class="panier-ligne${image ? " avec-vignette" : ""}" data-ligne="${esc(l.lineItemId)}">${image}
        <span class="panier-nom">${esc(enAnglais(l.productName))}</span><span class="panier-prix">${esc(l.linePrice)}</span>
        <ul class="panier-details">${details}${statut}</ul>
        <div class="panier-actions"><label>${T("Quantité", "Quantity")} <select data-qte>${opts}</select></label><button type="button" class="panier-retirer" data-retirer>${T("Retirer", "Remove")}</button></div>
      </div>`;
    }).join("");
    // Georama ne perçoit aucune taxe (pas inscrite) : une ligne de taxes ne s'affiche que si Wix en calcule une un jour.
    const taxes = c.taxes.length ? c.taxes.map((t) => `${esc(t.name)} ${esc(t.amount)}`).join(" · ") + ". " : "";
    // Même règle que dans Wix (Livraison) : incluse avec une maquette ou dès 200 $ d'achat ; sinon 25 $.
    const avecMaquette = c.lines.some((l) => l.descriptionLines.some((x) => /georama\.ca\/(zone|en\/create)/.test(x)));
    const montant = Number((c.subtotal || c.total).replace(/[^\d.,]/g, "").replace(/[.,](?=\d{3})/g, "").replace(",", "."));
    const livraison = avecMaquette || montant >= 200 ? T("Livraison incluse partout au Canada.", "Free shipping anywhere in Canada.") : T("Livraison : 25 $, ajoutée au paiement. Gratuite dès 200 $ d'achat, ou avec une maquette.", "Shipping: $25, added at checkout. Free on orders of $200 or more, or with a model.");
    boite.innerHTML = `${err}${lignes}
      <p class="panier-total"><span>${T("Sous-total", "Subtotal")}</span><span>${esc(c.subtotal || c.total)}</span></p>
      <p class="panier-taxes">${taxes}${livraison}</p>
      <button class="btn btn-vert btn-grand" type="button" data-payer>${T("Passer au paiement", "Proceed to checkout")}</button>`;
  };

  const action = async (f: () => Promise<Awaited<ReturnType<typeof cartMod.fetchCart>>>) => {
    if (occupe) return;
    occupe = true;
    boite.setAttribute("aria-busy", "true");
    try { afficher(await f()); }
    catch (e) {
      let c; try { c = await cartMod.fetchCart(); } catch { /* rien */ }
      if (c) afficher(c, T("La modification n'a pas fonctionné. Réessayez.", "The change didn't go through. Try again.")); else boite.innerHTML = `<p class="panier-erreur" role="alert">${T("Le panier ne répond pas. Rechargez la page.", "The cart isn't responding. Reload the page.")}</p>`;
      console.error(e);
    } finally { occupe = false; boite.removeAttribute("aria-busy"); }
  };

  boite.addEventListener("change", (e) => {
    const s = (e.target as HTMLElement).closest<HTMLSelectElement>("[data-qte]");
    const id = s?.closest<HTMLElement>("[data-ligne]")?.dataset.ligne;
    if (s && id) action(() => cartMod.updateQuantity(id, Number(s.value)));
  });
  boite.addEventListener("click", async (e) => {
    const t = e.target as HTMLElement;
    const id = t.closest<HTMLElement>("[data-ligne]")?.dataset.ligne;
    if (t.closest("[data-retirer]") && id) { action(() => cartMod.removeLine(id)); return; }
    if (t.closest("[data-payer]")) {
      if (occupe) return;
      occupe = true;
      const b = t.closest<HTMLButtonElement>("[data-payer]")!;
      b.disabled = true; b.textContent = T("Ouverture du paiement…", "Opening checkout…");
      suivi("paiement-ouvert");
      compter("visite", { page: "checkout" });
      try { (window as any).fbq?.("track", "InitiateCheckout", { currency: "CAD" }); } catch { /* rien */ }
      try {
        location.href = await paiement(cartMod);
      } catch (err) {
        occupe = false;
        b.disabled = false; b.textContent = T("Passer au paiement", "Proceed to checkout");
        console.error(err);
        let c; try { c = await cartMod.fetchCart(); } catch { /* rien */ }
        if (c) afficher(c, T("Le paiement n'a pas pu s'ouvrir. Réessayez, ou écrivez à info@georama.ca.", "Checkout couldn't open. Try again, or email info@georama.ca."));
      }
    }
  });

  try { afficher(await cartMod.fetchCart()); }
  catch (e) { console.error(e); boite.innerHTML = `<p class="panier-erreur" role="alert">${T("Le panier ne répond pas. Rechargez la page, ou écrivez à", "The cart isn't responding. Reload the page, or email")} <a href="mailto:info@georama.ca">info@georama.ca</a>.</p>`; }
}

// Paiement hébergé par Wix : retour sur /merci/ après l'achat, sur /panier/ si la personne revient en arrière.
async function paiement(cartMod: typeof import("../wix/storefront/cart")): Promise<string> {
  const [{ currentCartV2 }, { redirects }, { wixModule }] = await Promise.all([import("@wix/ecom"), import("@wix/redirects"), import("../wix/sdk")]);
  const { cart } = await wixModule(currentCartV2).getCurrentCart();
  const id = (cart as any)?._id ?? (cart as any)?.id;
  if (!id || !(cart as any)?.lineItems?.length) throw new Error("panier vide");
  void cartMod;
  const o = location.origin;
  const s = await wixModule(redirects).createRedirectSession({
    ecomCheckout: { checkoutId: id },
    callbacks: { postFlowUrl: `${o}${URL_PANIER}`, thankYouPageUrl: `${o}${URL_MERCI}` },
  });
  const url = s?.redirectSession?.fullUrl;
  if (!url) throw new Error("aucune adresse de paiement");
  return url;
}

const boite = document.getElementById("panier");
if (boite) pagePanier(boite);
if (CHEMIN === "/merci/" || CHEMIN === "/en/thank-you/") afficherNombre(0);
