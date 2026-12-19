// Compteur Entonnoir du site officiel : remplace backend/compteur.web.js (Velo), qui ne tourne plus en headless.
// Le navigateur envoie une étape du parcours ; le serveur valide chaque champ puis l'ajoute à la collection CMS
// « Entonnoir » (lue par le hub). La collection est réservée à l'administrateur : seule cette insertion est élevée,
// avec une liste fermée de champs et des longueurs bornées.
// docs: https://dev.wix.com/docs/api-reference/business-solutions/cms/data-items/insert-data-item?apiView=SDK
import type { APIRoute } from "astro";
import { auth } from "@wix/essentials";
import { items } from "@wix/data";

export const prerender = false;

const insertion = auth.elevate(items.insert);
const COLLECTION = "Entonnoir";

const ETAPE = /^(visite|outil|recherche|recherche-echec|etape1-type|etape2-ouverte|etape2-lieu|zone|3d|mur|table|etape3-ajouts|etape4-couleurs|etape5-commande|commander|lien|ajout-panier|carte-offrir|service-panne)$/;
const TEXTE = /^[\p{L}\p{N} ._\-/:=&,;+%|()]*$/u;
const CHAMPS: Record<string, number> = { session: 40, etape: 40, segment: 40, page: 120, source: 80, support: 80, campagne: 120, contenu: 120, appareil: 20, zone: 600 };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export const POST: APIRoute = async ({ request }) => {
  let d: Record<string, unknown>;
  try {
    const brut = await request.text();
    if (brut.length > 4000) return json({ ok: false }, 413);
    d = JSON.parse(brut);
  } catch {
    return json({ ok: false }, 400);
  }
  if (!d || typeof d !== "object") return json({ ok: false }, 400);
  const entree: Record<string, string> = {};
  for (const [k, max] of Object.entries(CHAMPS)) {
    const v = d[k];
    if (v == null || v === "") { entree[k] = ""; continue; }
    if (typeof v !== "string" || v.length > max || !TEXTE.test(v)) return json({ ok: false, champ: k }, 400);
    entree[k] = v;
  }
  if (!ETAPE.test(entree.etape) || !/^[a-z0-9]{8,40}$/.test(entree.session)) return json({ ok: false }, 400);
  try {
    await insertion(COLLECTION, entree);
    return json({ ok: true });
  } catch (e) {
    console.error("compteur", e);
    return json({ ok: false }, 502);
  }
};
