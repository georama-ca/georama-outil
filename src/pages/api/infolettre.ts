// Inscription à l'infolettre depuis le pied de page du site officiel.
// Envoie une soumission au formulaire Wix « Infolettre Georama » (le même que l'ancien site), qui crée le contact
// et son abonnement comme avant. Champs du formulaire lus le 21 déc. 2026 (Get Form) :
//   email_443e (CONTACTS_EMAIL, obligatoire) et form_field_de1e (CONTACTS_SUBSCRIBE, case de consentement obligatoire).
// docs: https://dev.wix.com/docs/api-reference/crm/forms/form-submissions/create-submission?apiView=SDK
import type { APIRoute } from "astro";
import { auth } from "@wix/essentials";
import { submissions } from "@wix/forms";

export const prerender = false;

const FORMULAIRE = "747dadee-70da-4bdb-9e53-995919f4dc96";
const creer = auth.elevate(submissions.createSubmission);
const COURRIEL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export const POST: APIRoute = async ({ request }) => {
  let d: Record<string, unknown>;
  try {
    const brut = await request.text();
    if (brut.length > 1000) return json({ ok: false }, 413);
    d = JSON.parse(brut);
  } catch {
    return json({ ok: false }, 400);
  }
  const courriel = typeof d?.courriel === "string" ? d.courriel.trim() : "";
  if (!COURRIEL.test(courriel) || d?.accord !== true) return json({ ok: false }, 400);
  try {
    await creer({ formId: FORMULAIRE, submissions: { email_443e: courriel, form_field_de1e: true } });
    return json({ ok: true });
  } catch (e) {
    console.error("infolettre", e);
    return json({ ok: false }, 502);
  }
};
