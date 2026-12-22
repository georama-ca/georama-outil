"""Pages du site officiel (maquette C) : pages par type, pages d'atterrissage, prix, carte-cadeau, réalisations,
à propos, contact, FAQ, livraison et retours, confidentialité, blogue, redirections des anciennes adresses Wix,
sitemap, robots et llms.txt. Appelé par construire.py ; les textes sont dans contenu.py."""
import html, json, datetime
from contenu import SLUG, ACC, ETAPES, FAQ_COMMUNE, TYPES_PAGES, BLOGUE, REDIRECTIONS, MASQUES_EDITIONS, SECTEURS, AUTEURS, AVIS

DOMAINE = "https://www.georama.ca/"
PROFIL = {"terre": "proprio", "chasse": "chasse", "peche": "peche", "sommet": "pleinair", "ville": "ville", "ferme": "ferme"}
NOMS = {"terre": "Terre à bois", "chasse": "Territoire de chasse", "peche": "Pêche et fond de lac", "sommet": "Sommet et sentier",
        "ville": "Ville et quartier", "ferme": "Ferme et terres agricoles"}
SEG_NOMS = {"peche": "Pêche", "sommets": "Sommets et plein air", "ville": "Villes", "foret": "Forêts", "chasse": "Zecs",
            "ski": "Stations de ski", "golf": "Golfs", "attrait": "Attraits touristiques"}

e = html.escape


def ld(obj):
    return '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", **obj}, ensure_ascii=False) + "</script>"


def fil(*morceaux):
    """Fil d'Ariane visible + BreadcrumbList."""
    items = [("Accueil", "")] + list(morceaux)
    vis = " <span aria-hidden=\"true\">›</span> ".join(
        (f'<a href="{{BASE}}{u}">{e(n)}</a>' if i < len(items) - 1 else f'<span aria-current="page">{e(n)}</span>') for i, (n, u) in enumerate(items))
    donnees = ld({"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": DOMAINE + u} for i, (n, u) in enumerate(items)]})
    return f'<nav class="fil" aria-label="Fil d\'Ariane"><div class="env">{vis}</div></nav>\n{donnees}'


def faq_html(qr, titre="Questions fréquentes"):
    det = "\n".join(f"<details><summary>{e(q)}</summary><p>{r}</p></details>" for q, r in qr)
    return f'<div class="faq-simple">{det}</div>'


def faq_ld(qr):
    import re
    return ld({"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": re.sub("<[^>]+>", "", r)}} for q, r in qr]})


def chercheur(profil, placeholder, aide, idq="q", sombre=True, bouton="Voir en 3D", suivi="recherche"):
    return f"""<form class="ligne-recherche chercheur-type" action="{{BASE}}zone/" method="get" role="search" data-suivi="{suivi}">
      <input type="hidden" name="p" value="{profil}">
      <label for="{idq}" class="cache">Lieu à chercher</label>
      <input id="{idq}" name="q" type="search" autocomplete="off" placeholder="{e(placeholder)}" required>
      <button class="btn btn-vert" type="submit">{bouton}</button>
    </form>
    <p class="aide">{e(aide)}</p>"""


CONFIANCE = """<ul class="confiance">
      <li>Aperçu 3D gratuit</li>
      <li>Dès 200 $, livraison incluse</li>
      <li>Garantie de qualité 30 jours</li>
      <li>Fabriquée au Lac-Saint-Jean</li>
    </ul>"""


def bloc_prix(titre="Des prix clairs, livraison incluse"):
    return f"""<section class="section blanc" id="prix">
  <div class="env">
    <div class="tete"><p class="surtitre">Prix</p><h2>{titre}</h2><p>Livraison incluse partout au Québec.</p></div>
    <table class="grille-prix">
      <thead><tr><th>Maquette</th><th>Ce qu'elle comprend</th><th>Prix</th></tr></thead>
      <tbody>
        <tr><td><strong>Essentiel</strong> · 10 × 12 po</td><td>Une couleur : le relief se lit par l'ombre et la lumière. À garder telle quelle ou à peindre.<small>Cadre de bois, noir ou blanc : +30 $</small></td><td class="montant">200 $<small>livraison incluse</small></td></tr>
        <tr><td><strong>Signature</strong> · 10 × 12 po</td><td>Jusqu'à 7 couleurs : forêt, eau et chemins chacun dans sa couleur.<small>4 palettes : Boréal, Sapinière, Arctique, Terre. Cadre : +30 $</small></td><td class="montant">275 $<small>livraison incluse</small></td></tr>
        <tr><td><strong>Grand format</strong> · 20 × 24 po</td><td>4 plaques assemblées, jusqu'à 7 couleurs.<small>Cadre en option : +120 $</small></td><td class="montant">1 020 $<small>livraison incluse</small></td></tr>
        <tr><td><strong>Grand format</strong> · 24 × 30 po</td><td>6 plaques assemblées, jusqu'à 7 couleurs.<small>Cadre en option : +180 $</small></td><td class="montant">1 475 $<small>livraison incluse</small></td></tr>
      </tbody>
    </table>
    <div class="garanties">
      <div><strong>Aperçu gratuit</strong>Vous voyez votre maquette en 3D avant de payer.</div>
      <div><strong>Garantie de qualité Georama</strong>30 jours après l'envoi : bris ou erreur de notre part, réimpression sans frais.</div>
      <div><strong>Environ 1 mois</strong>3 semaines de fabrication, 7 jours de livraison.</div>
      <div><strong>Fabriquée au Québec</strong>Par une entreprise familiale du Lac-Saint-Jean, en PETG robuste.</div>
    </div>
  </div>
</section>"""


def etapes_html():
    li = "".join(f'<li><span class="num">{i + 1}</span><strong>{e(t)}</strong><p>{e(p)}</p></li>' for i, (t, p) in enumerate(ETAPES))
    return f'<ol class="etapes3">{li}</ol>'


def acc_cartes(cles, titre="Complétez votre maquette", sous="Aussi fabriqués dans nos locaux, comme votre maquette. Ajoutez-les à la même commande : une seule livraison."):
    cartes = "\n".join(f"""      <a class="acc-carte" href="{{BASE}}boutique/#{k}" data-suivi="vente-croisee-{k}">
        <img src="{{BASE}}img/{ACC[k]['img']}" alt="{e(ACC[k]['nom'])}" width="640" height="480" loading="lazy">
        <span class="acc-corps"><strong>{e(ACC[k]['nom'])}</strong><span>{e(ACC[k]['pitch'])}</span><span class="acc-prix">{e(ACC[k]['prix'])}</span></span>
      </a>""" for k in cles)
    return f"""<section class="section" id="accessoires">
  <div class="env">
    <div class="tete"><p class="surtitre">Souvent ajoutés</p><h2>{titre}</h2><p>{sous}</p></div>
    <div class="acc-grille">
{cartes}
    </div>
  </div>
</section>"""


def editions_cartes(segs, editions, img_ok):
    ed = [x for x in editions if x["seg"] in segs and x["seg"] not in MASQUES_EDITIONS and img_ok(x["slug"])][:8]
    if not ed:
        return ""
    cartes = "\n".join(f"""      <a class="ed-mini" href="{{BASE}}boutique/#ed-{x['slug']}" data-suivi="edition-{x['slug']}">
        <img src="{{BASE}}img/editions/{x['slug']}-boreal-1-800.webp" alt="Maquette Édition {e(x['nom'])}, rendu 3D" width="800" height="600" loading="lazy">
        <strong>{e(x['nom'])}</strong><span>Signature 10 × 12 po · 275 $</span>
      </a>""" for x in ed)
    return f"""<section class="section blanc" id="editions">
  <div class="env">
    <div class="tete"><p class="surtitre">Prêtes à commander</p><h2>Les Éditions Georama</h2><p>Des lieux connus déjà cadrés, au même prix que le sur mesure. Choisissez vos couleurs et commandez, ou personnalisez-les dans l'outil.</p></div>
    <div class="ed-minis">
{cartes}
    </div>
    <p class="actions"><a class="btn btn-ligne" href="{{BASE}}boutique/#editions">Voir toutes les Éditions</a></p>
  </div>
</section>"""


def blogue_liens(slugs):
    arts = [b for b in BLOGUE if b["slug"] in slugs]
    if not arts:
        return ""
    li = "".join(f'<li><a href="{{BASE}}blogue/{b["slug"]}/">{e(b["titre"])}</a><span>{e(b["resume"])}</span></li>' for b in arts)
    return f'<section class="section"><div class="env"><div class="tete"><p class="surtitre">À lire</p><h2>Sur le blogue</h2></div><ul class="liste-articles">{li}</ul></div></section>'


def produit_ld(nom, description, url, img):
    return ld({"@type": "Product", "name": nom, "description": description, "image": DOMAINE + "img/" + img + "-1000.webp", "url": url,
               "brand": {"@type": "Brand", "name": "Georama"}, "material": "PETG",
               "offers": {"@type": "AggregateOffer", "priceCurrency": "CAD", "lowPrice": "200", "highPrice": "1475", "offerCount": "4",
                          "availability": "https://schema.org/InStock", "url": url,
                          "shippingDetails": {"@type": "OfferShippingDetails", "shippingRate": {"@type": "MonetaryAmount", "value": "0", "currency": "CAD"},
                                              "shippingDestination": {"@type": "DefinedRegion", "addressCountry": "CA", "addressRegion": "QC"},
                                              "deliveryTime": {"@type": "ShippingDeliveryTime", "handlingTime": {"@type": "QuantitativeValue", "minValue": 15, "maxValue": 21, "unitCode": "DAY"},
                                                               "transitTime": {"@type": "QuantitativeValue", "minValue": 3, "maxValue": 7, "unitCode": "DAY"}}},
                          "hasMerchantReturnPolicy": {"@type": "MerchantReturnPolicy", "applicableCountry": "CA", "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow", "merchantReturnDays": 30}}})


def page_type(k, editions, img_ok):
    d = TYPES_PAGES[k]
    url = DOMAINE + SLUG[k] + "/"
    couches = "".join(f"<li>{picto(picto_couche(t))}<div><strong>{e(t)}</strong><span>{e(p)}</span></div></li>" for t, p in d["couches"])
    usages = "".join(f'<div class="usage"><h3>{e(t)}</h3><p>{e(p)}</p></div>' for t, p in d["usages"])
    qr = d["faq"] + FAQ_COMMUNE
    autres = "".join(f'<li><a href="{{BASE}}{SLUG[x]}/">{NOMS[x]}</a></li>' for x in NOMS if x != k)
    corps = f"""<main id="contenu">
{fil((NOMS[k], SLUG[k] + "/"))}
<section class="heros heros-type">
  <img src="{{BASE}}img/{d['img']}-1000.webp" srcset="{{BASE}}img/{d['img']}-640.webp 640w, {{BASE}}img/{d['img']}-1000.webp 1000w" sizes="100vw" alt="{e(d['alt'])}" width="1000" height="750" fetchpriority="high">
  <div class="env">
    <p class="surtitre" style="color:#C9D8A3">{NOMS[k]} · Maquette topographique 3D</p>
    <h1>{e(d['h1'])}</h1>
    <p class="intro">{e(d['sous'])}</p>
    {chercheur(PROFIL[k], d['placeholder'], d['aide'])}
    {CONFIANCE}
  </div>
</section>

<section class="section">
  <div class="env deux-col couches-usages">
    <div>
      <p class="surtitre">Sur votre maquette</p>
      <h2>Ce qui apparaît en relief</h2>
      <ul class="secteurs secteurs-clair avec-pictos couches-pictos">{couches}</ul>
      <p class="dessiner">Dans l'outil, dessinez aussi vos propres chemins et posez vos repères : ils sortent en relief sur la maquette.</p>
    </div>
    <div>
      <p class="surtitre">Chez vous</p>
      <h2>À quoi elle sert</h2>
      <div class="usages">{usages}</div>
    </div>
  </div>
</section>

<section class="section blanc">
  <div class="env">
    <div class="tete"><p class="surtitre">Comment ça marche</p><h2>Trois étapes, et votre lieu prend du relief</h2></div>
    {etapes_html()}
    <p class="actions"><a class="btn btn-vert" href="{{BASE}}zone/?p={PROFIL[k]}" data-suivi="type-{k}-cta">Créer ma maquette</a></p>
  </div>
</section>

{editions_cartes(d['editions'], editions, img_ok)}

{bloc_prix()}

{acc_cartes(d['acc'])}

<section class="section blanc">
  <div class="env">
    <div class="tete"><p class="surtitre">Questions fréquentes</p><h2>Avant de commander</h2></div>
    {faq_html(qr)}
  </div>
</section>

{blogue_liens(d['blogue'])}

<section class="section cadeau-bande">
  <div class="env">
    <p><strong>Pour offrir ?</strong> <!--CC-->La personne n'a pas besoin de vous dire où est son coin de pays : la <a href="{{BASE}}carte-cadeau/">carte-cadeau de 275 $</a> lui laisse choisir son lieu.<!--/CC--><!--SANS-CC-->Pas d'idée de lieu&nbsp;? Les <a href="{{BASE}}boutique/#editions">Éditions</a> sont des lieux connus du Québec, prêts à commander.<!--/SANS-CC--> Une organisation ? <a href="{{BASE}}organisations/">Voir les offres →</a></p>
    <ul class="autres-types">{autres}</ul>
  </div>
</section>

<section class="section nuit fin-c">
  <div class="env">
    <p class="surtitre">Prêt ?</p>
    <h2>{e(d['lp_titre'])}, en quelques secondes</h2>
    {chercheur(PROFIL[k], d['placeholder'], "Aperçu gratuit · Garantie de qualité 30 jours", idq="q2", suivi="recherche-bas")}
  </div>
</section>
</main>
<div class="barre-cta" aria-hidden="true"><a class="btn btn-vert" tabindex="-1" href="{{BASE}}zone/?p={PROFIL[k]}" data-suivi="barre-cta-{k}">Voir mon lieu en 3D · gratuit</a></div>
{produit_ld("Maquette 3D " + NOMS[k].lower() + " Georama", d['description'], url, d['img'])}
{faq_ld(qr)}"""
    return {"chemin": SLUG[k] + "/index.html", "titre": d["titre"], "description": d["description"], "corps": corps, "image": f"img/{d['img']}-1000.webp"}


# Pictogrammes au trait (24 × 24, couleur du texte courant). Clés utilisées par SECTEURS (contenu.py).
PICTOS = {
    "piste": '<path d="M5 3c5 2 9 3 9 6s-8 3-8 6 5 4 13 6"/><path d="M17 4v5M15 6l2-2 2 2"/>',
    "remontee": '<path d="M2 7l20-4"/><path d="M12 5v4"/><rect x="8" y="9" width="8" height="7" rx="2"/><path d="M8 13h8"/><path d="M4 21h16"/>',
    "relief": '<path d="M2 20l7-12 4 6 2-3 7 9z"/><path d="M9 8l-1.5 3.5 2 .5 1.5-1.5"/>',
    "foret": '<path d="M8 3l-4 7h2l-3 5h10l-3-5h2z"/><path d="M8 15v6"/><path d="M17 8l-3 5h1.500l-2 3.500h7l-2-3.500H20z"/><path d="M17 16.500V21"/>',
    "batiment": '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    "eau": '<path d="M2 8c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
    "accueil": '<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.500"/>',
    "ecole": '<circle cx="8" cy="5" r="2"/><path d="M8 8v6l-3 6M8 14l3 6M5 10l3-1 4 2"/><path d="M17 4v16M17 5l4 2-4 2"/>',
    "conseil": '<circle cx="6" cy="8" r="2.200"/><circle cx="18" cy="8" r="2.200"/><circle cx="12" cy="6" r="2.200"/><path d="M2 19c0-3 2-5 4-5s2.500 1 3 2M22 19c0-3-2-5-4-5s-2.500 1-3 2M8 20c0-3.500 2-6 4-6s4 2.500 4 6"/>',
    "securite": '<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/><path d="M12 8.500v7M8.500 12h7"/>',
    "sentier": '<path d="M6 21c0-4 6-4 6-8s-6-4-6-8"/><circle cx="6" cy="4" r="1.500"/><path d="M15 21l3-6 3 6"/>',
    "quai": '<path d="M3 9h18M6 9v9M12 9v9M18 9v9"/><path d="M2 20c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0"/>',
    "golf": '<path d="M8 21V3l9 3.500-9 3.500"/><path d="M4 21c2-1.500 6-2 10-2s6 .500 8 2"/>',
    "usine": '<path d="M3 21V10l6 4v-4l6 4V5h4v16z"/><path d="M7 17h2M12 17h2M17 17h1"/>',
    "energie": '<path d="M13 2L5 13h6l-1 9 8-11h-6z"/>',
    "carte": '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
    "citoyens": '<circle cx="9" cy="7" r="3"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6"/><path d="M17 4.500a3 3 0 0 1 0 5.500M18 14.500c2 .500 3 2.500 3 5.500"/>',
    "projet": '<path d="M4 20h16"/><path d="M6 20V9l6-5 6 5v11"/><path d="M9 20v-5h6v5"/><path d="M16 3h4v4"/>',
    "faune": '<path d="M5 4v5c0 2 1.500 3 3 3M5 6H3M5 8H3.500M19 4v5c0 2-1.500 3-3 3M19 6h2M19 8h1.500"/><path d="M8 12c0-1.500 2-2.500 4-2.500s4 1 4 2.500-1 4-1.500 6-1.500 3-2.500 3-2-1-2.500-3S8 13.500 8 12z"/>',
    "lot": '<path d="M4 4h16v16H4z" stroke-dasharray="3 2.5"/><path d="M9 9h6v6H9z"/>',
    "gps": '<path d="M4 19c3-1 3-6 7-6s3-6 9-8"/><circle cx="4" cy="19" r="1.600"/><circle cx="20" cy="5" r="1.600"/>',
    "champ": '<path d="M3 20l4-14M9 20l2-14M15 20l-2-14M21 20l-4-14"/><path d="M2 20h20"/>',
    "drain": '<path d="M3 6h18M3 12h18M3 18h18"/><path d="M8 6v12M16 6v12" stroke-dasharray="2 2"/>',
    "maison": '<path d="M3 11l9-7 9 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-5h4v5"/>',
    "rue": '<path d="M7 3l-3 18M17 3l3 18"/><path d="M12 4v3M12 10v3M12 16v3"/>',
    "tente": '<path d="M12 4L2 20h20z"/><path d="M12 4v16M12 13l-3 7M12 13l3 7"/>',
}


def picto_couche(titre):
    """Picto d'une couche des pages Particuliers, d'après son titre."""
    t = titre.lower()
    for mots, cle in [(("lot",), "lot"), (("gps",), "gps"), (("repère",), "accueil"), (("culture", "champs en"), "champ"),
                      (("drain",), "drain"), (("maison",), "maison"), (("rues",), "rue"), (("orignal",), "faune"),
                      (("sentier", "chemin", "tracé"), "sentier"), (("quai",), "quai"), (("ski",), "piste"),
                      (("forêt", "arbre"), "foret"), (("bâtiment", "camp", "refuge", "postes"), "batiment"),
                      (("relief", "rives", "fosses"), "relief"), (("lac", "eau", "ruisseau", "rivière", "fossé", "fond"), "eau")]:
        if any(m in t for m in mots):
            return cle
    return "relief"


def types_org():
    """Les types de maquettes pour organisations, avec un lien vers chaque page de secteur."""
    ic = {"ski": "piste", "golf": "golf", "pourvoirie": "faune", "mine": "usine", "barrage": "energie", "attrait": "accueil",
          "parc": "sentier", "mrc": "carte", "municipalite": "citoyens", "enseignement": "ecole"}
    return "\n".join(f'      <li><a href="{{BASE}}organisations/{d["slug"]}/" data-suivi="org-type-{k}">'
                     f'<img src="{{BASE}}img/{d["img"]}-640.webp" alt="" width="640" height="480" loading="lazy">'
                     f'<span class="type-org-txt">{picto(ic.get(k, "relief"))}<span><strong>{e(d["menu"])}</strong><small>{e(d.get("menu_sous", ""))}</small></span></span></a></li>' for k, d in SECTEURS.items())


def picto(cle):
    d = PICTOS.get(cle)
    return f'<svg class="picto" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{d}</svg>' if d else ""


def page_secteur(k):
    """Page d'un secteur d'organisations (v0.23) : même tunnel que /organisations/, avec les mots du secteur."""
    d = SECTEURS[k]
    chemin = f"organisations/{d['slug']}/"
    import pathlib as _pl
    modele_pret = bool(d.get("modele")) and (_pl.Path(__file__).resolve().parent.parent / "modeles" / f"{d['modele']}.glb").exists()   # sans fichier .glb, la page garde l'image
    demande = f"{{BASE}}organisations/?secteur={k}#demande"
    montre = "".join(f"<li>{picto(i)}<strong>{e(t)}</strong><span>{e(p)}</span></li>" for i, t, p in d["montre"])
    usages = "".join(f"<li>{picto(i)}<div><strong>{e(t)}</strong><span>{e(p)}</span></div></li>" for i, t, p in d["usages"])
    image = f"""<img {{SLOT}}src="{{BASE}}img/{d['img']}-1000.webp" srcset="{{BASE}}img/{d['img']}-640.webp 640w, {{BASE}}img/{d['img']}-1000.webp 1000w" sizes="(max-width:900px) 100vw, 560px" alt="{e(d['alt'])}" width="1000" height="750" fetchpriority="high">"""
    if modele_pret:
        # L'image reste l'affiche : elle s'affiche tout de suite, le modèle 3D la remplace quand il est chargé.
        visuel = f"""<div class="m3d-cadre"><model-viewer class="maquette3d" src="{{BASE}}modeles/{d['modele']}.glb?v={{VERSION_MODELE}}" alt="{e(d['alt'])}" camera-controls touch-action="pan-y" auto-rotate auto-rotate-delay="600" rotation-per-second="10deg" interaction-prompt="none" camera-orbit="{d.get('orbite', '-35deg 58deg 76%')}" min-camera-orbit="auto 15deg auto" max-camera-orbit="auto 86deg auto" shadow-intensity="0.7" shadow-softness="0.9" exposure="1.05" tone-mapping="neutral" loading="eager" reveal="auto">
        {image.replace("{SLOT}", 'slot="poster" ')}
      </model-viewer>
      <button type="button" class="m3d-plein" aria-pressed="false" data-suivi="secteur-{k}-plein-ecran"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="m3d-ouvre" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><path class="m3d-ferme" d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg><span>Plein écran</span></button></div>
      <p class="maquette3d-aide" aria-hidden="true">Glissez pour tourner · molette ou pincement pour zoomer</p>"""
    else:
        visuel = image.replace("{SLOT}", "")
    activites = ""
    if d.get("activites"):
        cartes_act = "".join(f'<li><b>{i}</b><div><strong>{e(ti)}</strong><span>{e(tx)}</span></div></li>' for i, (ti, tx) in enumerate(d["activites"], 1))
        activites = f"""
<section class="section">
  <div class="env">
    <div class="tete"><p class="surtitre">En classe</p><h2>{e(d['activites_titre'])}</h2></div>
    <ol class="activites">{cartes_act}</ol>
  </div>
</section>
"""
    autres = "".join(f'<li><a href="{{BASE}}organisations/{x["slug"]}/">{e(x["menu"])}</a></li>' for c, x in SECTEURS.items() if c != k)
    autres_bloc = f'<ul class="autres-types">{autres}</ul>' if autres else ""
    corps = f"""<main id="contenu">
{fil(("Organisations", "organisations/"), (d["menu"], chemin))}
<section class="section nuit org-heros">
  <div class="env org-heros-in">
    <div>
      <p class="surtitre">{e(d['surtitre'])}</p>
      <h1>{e(d['h1'])}</h1>
      <p class="intro">{e(d['intro'])}</p>
      <div class="actions">
        <a class="btn btn-vert" href="{demande}" data-suivi="secteur-{k}-demande">Recevoir l'aperçu de mon site</a>
        <a class="btn btn-ligne" href="{{BASE}}zone/?p=entreprise" data-suivi="secteur-{k}-outil">Le tester moi-même en 3D</a>
      </div>
      <ul class="confiance-org">
        <li>Aperçu 3D gratuit, sans engagement</li>
        <li>Soumission détaillée en 24 h ouvrables</li>
        <li>Fabriquée au Lac-Saint-Jean</li>
      </ul>
    </div>
    <figure class="secteur-fig">
      {visuel}
      <figcaption>{e(d['legende'])} <a href="{{BASE}}zone/?{d['lien_test']}" data-suivi="secteur-{k}-demo">L'ouvrir dans l'outil →</a></figcaption>
    </figure>
  </div>
</section>

<section class="section">
  <div class="env">
    <div class="tete"><p class="surtitre">Sur votre maquette</p><h2>{e(d['montre_titre'])}</h2></div>
    <ul class="secteurs secteurs-clair avec-pictos">{montre}</ul>
  </div>
</section>

<section class="section blanc">
  <div class="env">
    <div class="tete"><p class="surtitre">À quoi elle sert</p><h2>{e(d['usages_titre'])}</h2></div>
    <ul class="roles roles-grille avec-pictos">{usages}</ul>
  </div>
</section>

{activites}
<section class="section{' blanc' if activites else ''}">
  <div class="env">
    <div class="tete"><p class="surtitre">Trois offres</p><h2>De la maquette au projet qui avance</h2><p>{e(d['offre_note'])}</p></div>
    <div class="offres3">
      <article class="offre3">
        <p class="surtitre">Offre 1</p><h3>Maquette topographique physique</h3><p class="prix3">Dès 549 $</p>
        <ul><li>20 × 24 po : 1 020 $ · 24 × 30 po : 1 475 $, cadre en option</li><li>Plus grand : plusieurs plaques assemblées, sur soumission</li></ul>
        <div class="deux-vitesses"><a class="btn btn-vert" href="{{BASE}}organisations/?secteur={k}&besoin=1#demande">Demander une soumission</a></div>
      </article>
      <article class="offre3">
        <p class="surtitre">Offre 2</p><h3>Maquette topographique numérique</h3><p class="prix3">Sur soumission</p>
        <ul><li>La maquette grand format</li><li>Sa version numérique, pour votre site web et vos écrans</li></ul>
        <div class="deux-vitesses"><a class="btn btn-charbon" href="{{BASE}}organisations/?secteur={k}&besoin=2#demande">Demander une soumission</a></div>
      </article>
      <article class="offre3 vedette3">
        <p class="surtitre">Offre 3<!--SYN--> · avec Synoptique Développement<!--/SYN--></p><h3>Chantier en relief</h3><p class="prix3">Sur soumission</p>
        <ul><li>La maquette comme outil de concertation avec vos partenaires</li><li>Portrait, atelier, plan d'action, mise en œuvre</li></ul>
        <div class="deux-vitesses"><a class="btn btn-vert" href="{{BASE}}organisations/?secteur={k}&besoin=3#demande">Jaser d'un projet</a></div>
      </article>
    </div>
    <p class="actions"><a href="{{BASE}}organisations/#offres">Le détail des trois offres →</a></p>
  </div>
</section>

<section class="section blanc">
  <div class="env">
    <div class="tete"><p class="surtitre">Comment ça marche</p><h2>De votre demande à la maquette</h2></div>
    <ol class="etapes-clair">
      <li><strong>Vous indiquez où est votre site</strong><span>Une adresse ou un nom de lieu suffit.</span></li>
      <li><strong>Vous recevez l'aperçu 3D et la soumission en 24 h ouvrables</strong><span>Gratuit, sans engagement. Vous voyez la maquette avant de décider.</span></li>
      <li><strong>Vous approuvez, Georama fabrique</strong><span>La fabrication commence après votre approbation écrite de l'aperçu. Fabriquée au Lac-Saint-Jean, livrée chez vous.</span></li>
    </ol>
  </div>
</section>

<section class="section">
  <div class="env">
    <div class="tete"><p class="surtitre">Questions fréquentes</p><h2>Avant de demander un aperçu</h2></div>
    {faq_html(d['faq'])}
    {autres_bloc}
  </div>
</section>

<section class="section nuit fin-c">
  <div class="env">
    <p class="surtitre">Prêt ?</p>
    <h2>Votre site en relief, aperçu gratuit en 24 h ouvrables</h2>
    <p class="actions" style="justify-content:center"><a class="btn btn-vert" href="{demande}" data-suivi="secteur-{k}-demande-bas">Recevoir l'aperçu de mon site</a> <a class="btn btn-ligne" href="{{BASE}}zone/?p=entreprise">Le tester moi-même en 3D</a></p>
  </div>
</section>
</main>
{ld({"@type": "Service", "name": "Maquette topographique 3D : " + d["menu"].lower(), "serviceType": "Maquette topographique 3D sur mesure", "provider": {"@id": DOMAINE + "#organisation"}, "areaServed": {"@type": "Country", "name": "Canada"}, "url": DOMAINE + chemin, "description": d["description"], "image": DOMAINE + "img/" + d["img"] + "-1000.webp", "offers": {"@type": "Offer", "priceCurrency": "CAD", "price": "549", "priceSpecification": {"@type": "PriceSpecification", "minPrice": "549", "priceCurrency": "CAD"}}})}
{faq_ld(d['faq'])}"""
    scripts = ""
    if modele_pret:
        # Afficheur 3D copié dans le dépôt (model-viewer 4.4.0, Apache 2.0 ; décodeur meshoptimizer, MIT) : aucun appel à un serveur tiers.
        scripts = """
<script>self.ModelViewerElement=self.ModelViewerElement||{};self.ModelViewerElement.meshoptDecoderLocation="{BASE}js/meshopt_decoder.js";</script>
<script type="module" src="{BASE}js/model-viewer.min.js?v=4.4.0"></script>
<script>
/* Maquette 3D en plein écran. Sans l'API du navigateur (iPhone), le cadre couvre toute la fenêtre. */
(function(){var c=document.querySelector('.m3d-cadre');if(!c)return;var b=c.querySelector('.m3d-plein'),m=c.querySelector('model-viewer'),t=b.querySelector('span'),api=!!c.requestFullscreen,orbite=m.getAttribute('camera-orbit');
  function etat(o){c.classList.toggle('plein',o);document.documentElement.classList.toggle('m3d-ouvert',o);b.setAttribute('aria-pressed',o);t.textContent=o?'Fermer':'Plein écran';m.setAttribute('touch-action',o?'none':'pan-y');m.setAttribute('camera-orbit',o&&screen.height>screen.width?orbite.replace(/[0-9.]+%$/,'115%'):orbite)}
  function repli(){etat(true)}
  b.addEventListener('click',function(){
    if(document.fullscreenElement===c){document.exitFullscreen();return}
    if(c.classList.contains('plein')){etat(false);return}
    if(api)c.requestFullscreen().catch(repli);else repli()});
  document.addEventListener('fullscreenchange',function(){etat(document.fullscreenElement===c)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&c.classList.contains('plein')&&!document.fullscreenElement)etat(false)})})();
</script>"""
    return {"chemin": chemin + "index.html", "titre": d["titre"], "description": d["description"], "corps": corps.replace("{VERSION_MODELE}", "8"), "image": f"img/{d['img']}-1000.webp", "scripts": scripts}


def menu_secteurs():
    """Lignes du menu déroulant Organisations (en-tête de la maquette C)."""
    return "\n".join(f'          <li><a href="{{BASE}}organisations/{d["slug"]}/">{e(d["menu"])}<small>{e(d["menu_sous"])}</small></a></li>' for d in SECTEURS.values())


def pied_secteurs():
    return "\n".join(f'        <li><a href="{{BASE}}organisations/{d["slug"]}/">{e(d["menu"])}</a></li>' for d in SECTEURS.values())


def page_atterrissage(k):
    """Page d'atterrissage de campagne : pas de menu, une seule action, les UTM suivent jusqu'à l'outil. noindex."""
    d = TYPES_PAGES[k]
    qr = d["faq"][:2] + FAQ_COMMUNE[:3]
    couches = "".join(f"<li><strong>{e(t)}</strong> {e(p)}</li>" for t, p in d["couches"][:4])
    corps = f"""<main id="contenu" class="lp">
<section class="heros heros-type heros-lp">
  <img src="{{BASE}}img/{d['img']}-1000.webp" srcset="{{BASE}}img/{d['img']}-640.webp 640w, {{BASE}}img/{d['img']}-1000.webp 1000w" sizes="100vw" alt="{e(d['alt'])}" width="1000" height="750" fetchpriority="high">
  <div class="env">
    <p class="surtitre" style="color:#C9D8A3">Aperçu 3D gratuit · Sans inscription</p>
    <h1>{e(d['lp_titre'])}</h1>
    <p class="intro">{e(d['lp_accroche'])}</p>
    {chercheur(PROFIL[k], d['placeholder'], d['aide'], suivi="lp-recherche")}
    {CONFIANCE}
  </div>
</section>
<section class="section">
  <div class="env deux-col">
    <div><p class="surtitre">Sur votre maquette</p><h2>Ce qui apparaît en relief</h2><ul class="couches-liste lp-couches">{couches}</ul></div>
    <div>{etapes_html()}</div>
  </div>
</section>
{bloc_prix("Dès 200 $, livraison incluse partout au Québec")}
<section class="section"><div class="env"><div class="tete"><h2>Questions fréquentes</h2></div>{faq_html(qr)}</div></section>
<section class="section nuit fin-c"><div class="env"><h2>Voyez-la en 3D, gratuitement</h2>
  {chercheur(PROFIL[k], d['placeholder'], "Aperçu gratuit · Garantie de qualité 30 jours", idq="q2", suivi="lp-recherche-bas")}</div></section>
</main>
<div class="barre-cta" aria-hidden="true"><a class="btn btn-vert" tabindex="-1" href="{{BASE}}zone/?p={PROFIL[k]}" data-suivi="barre-cta-{k}">Voir mon lieu en 3D · gratuit</a></div>"""
    return {"chemin": f"lp/{k}/index.html", "titre": d["lp_titre"] + " | Georama", "description": d["description"], "corps": corps,
            "body": "lp-page", "noindex": True, "image": f"img/{d['img']}-1000.webp"}


def page_lp_cadeau():
    corps = """<main id="contenu" class="lp">
<section class="heros heros-type heros-lp">
  <img src="{BASE}img/cadre-face-1000.webp" alt="Maquette Georama encadrée, accrochée au mur" width="1000" height="750" fetchpriority="high">
  <div class="env">
    <p class="surtitre" style="color:#C9D8A3">Carte-cadeau numérique · Envoyée par courriel</p>
    <h1>Offrez son coin de pays, en relief</h1>
    <p class="intro">Pas besoin de savoir où est son lac ou sa terre : la carte-cadeau de 275 $ lui laisse choisir son lieu dans l'outil. Une maquette Signature 10 × 12 po, livrée.</p>
    <p><a class="btn btn-vert btn-grand" href="{WIX}/gift-card" data-suivi="lp-cadeau-acheter">Offrir la carte-cadeau · 275 $</a></p>
    <ul class="confiance"><li>Reçue par courriel en quelques minutes</li><li>Livraison incluse</li><li>N'expire pas</li></ul>
  </div>
</section>
<section class="section"><div class="env"><div class="tete"><h2>Comment ça marche</h2></div>
<ol class="etapes3"><li><span class="num">1</span><strong>Vous l'offrez</strong><p>Paiement en ligne ; la carte arrive par courriel, prête à imprimer ou à transférer.</p></li>
<li><span class="num">2</span><strong>La personne choisit son lieu</strong><p>Sa terre, son lac, son territoire de chasse ou son quartier, et ses couleurs, dans l'outil 3D.</p></li>
<li><span class="num">3</span><strong>Elle la reçoit chez elle</strong><p>Fabriquée au Lac-Saint-Jean et livrée chez elle, sans frais de livraison.</p></li></ol></div></section>
</main>"""
    return {"chemin": "lp/cadeau/index.html", "titre": "Carte-cadeau Georama : offrez son coin de pays en relief", "description": "Carte-cadeau numérique de 275 $ : une maquette Georama Signature 10 × 12 po, livrée. La personne choisit son lieu.",
            "corps": corps, "body": "lp-page", "noindex": True, "image": "img/cadre-face-1000.webp"}


def lecture(b):
    """Temps de lecture en minutes (200 mots par minute, balises retirées)."""
    import re as _re
    return max(1, round(len(_re.sub(r"<[^>]+>", " ", b["corps"]).split()) / 200))


def avatar(nom, grand_format=False):
    a = AUTEURS.get(nom, {"initiales": nom[:1], "photo": ""})
    cl = "avatar avatar-grand" if grand_format else "avatar"
    if a.get("photo"):
        return f'<img class="{cl}" src="{{BASE}}img/{a["photo"]}" alt="" width="96" height="96" loading="lazy">'
    return f'<span class="{cl}" aria-hidden="true">{e(a["initiales"])}</span>'


def signature(b):
    return f'<span class="signature">{avatar(b["auteur"])}<span><b>{e(b["auteur"])}</b><small><time datetime="{b["date"]}">{date_fr(b["date"])}</time> · {lecture(b)} min de lecture</small></span></span>'


def carte_article(b, vedette=False):
    return f"""<a class="article-carte{' article-vedette' if vedette else ''}" href="{{BASE}}blogue/{b['slug']}/">
  <span class="article-photo"><img src="{{BASE}}img/{grand(b['img']) if vedette else b['img'] + '-640.webp'}" alt="" width="640" height="480" loading="{'eager' if vedette else 'lazy'}"><em class="puce-cat">{e(b['cat'])}</em></span>
  <span class="article-corps"><strong>{e(b['titre'])}</strong><span>{e(b['resume'])}</span>{signature(b)}</span>
</a>"""


def blogue_index():
    arts = sorted(BLOGUE, key=lambda x: x["date"], reverse=True)
    cartes = "\n".join(carte_article(b) for b in arts[1:])
    corps = f"""<main id="contenu">
{fil(("Blogue", "blogue/"))}
<section class="section"><div class="env"><div class="tete"><p class="surtitre">Blogue</p><h1>Le territoire, vu autrement</h1><p>Des terres à bois, des lacs, des sommets et des sites, racontés en relief par l'équipe de Georama.</p></div>
{carte_article(arts[0], vedette=True)}
<div class="articles">{cartes}</div></div></section>
</main>
{ld({"@type": "Blog", "name": "Blogue Georama", "url": DOMAINE + "blogue/", "inLanguage": "fr-CA", "publisher": {"@id": DOMAINE + "#organisation"}})}"""
    return {"chemin": "blogue/index.html", "titre": "Blogue Georama : maquettes 3D et territoire du Québec", "description": "Articles sur les maquettes topographiques 3D, les terres à bois, les lacs, les sommets et les sites du Québec vus en relief.", "corps": corps}


MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]


def date_fr(iso):
    a, m, j = iso.split("-")
    return f"{int(j)} {MOIS[int(m) - 1]} {a}"


def grand(nom):
    """Image 1000 px si elle existe, sinon 640 px."""
    import pathlib
    racine = pathlib.Path(__file__).resolve().parent.parent / "img"
    return f"{nom}-1000.webp" if (racine / f"{nom}-1000.webp").exists() else f"{nom}-640.webp"


def corps_illustre(b):
    """Insère les photos de l'article dans le texte : la 1re avant le 2e sous-titre, la 2e avant le dernier."""
    def fig(nom, legende):
        return f'<figure class="article-fig"><img src="{{BASE}}img/{grand(nom)}" alt="{e(legende)}" width="1000" height="750" loading="lazy"><figcaption>{e(legende)}</figcaption></figure>\n'
    c, ph = b["corps"], list(b.get("photos") or [])
    pos = [i for i in range(len(c)) if c.startswith("<h2", i)]
    if ph and len(pos) >= 2:
        k = pos[1]; c = c[:k] + fig(*ph[0]) + c[k:]; ph = ph[1:]
        pos = [i for i in range(len(c)) if c.startswith("<h2", i)]
        if ph and len(pos) >= 4:
            k = pos[-1]; c = c[:k] + fig(*ph[0]) + c[k:]; ph = ph[1:]
    return c + "".join(fig(*x) for x in ph[:1])


def page_article(b):
    import urllib.parse
    url = DOMAINE + "blogue/" + b["slug"] + "/"
    meme = [x for x in BLOGUE if x["slug"] != b["slug"] and x["cat"] == b["cat"]]
    autres = (meme + [x for x in sorted(BLOGUE, key=lambda x: x["date"], reverse=True) if x["slug"] != b["slug"] and x not in meme])[:3]
    a = AUTEURS.get(b["auteur"], {"role": "", "bio": ""})
    sujet = urllib.parse.quote("Commentaire : " + b["titre"])
    corps = f"""<main id="contenu">
{fil(("Blogue", "blogue/"), (b['titre'], "blogue/" + b['slug'] + "/"))}
<article class="section article">
  <div class="env etroit">
    <p class="surtitre"><a class="lien-cat" href="{{BASE}}blogue/">Blogue</a> · {e(b['cat'])}</p>
    <h1>{e(b['titre'])}</h1>
    <p class="article-chapo">{e(b['resume'])}</p>
    {signature(b)}
    <img class="article-img" src="{{BASE}}img/{grand(b['img'])}" alt="" width="1000" height="750">
    <div class="article-texte">
{corps_illustre(b)}
    </div>
    <aside class="article-cta"><strong>Votre lieu, en relief</strong><p>Voyez-le en 3D gratuitement, sans inscription.</p><a class="btn btn-vert" href="{{BASE}}zone/" data-suivi="blogue-cta">Créer ma maquette</a></aside>
    <section class="auteur-boite" aria-label="À propos de l'auteur">{avatar(b['auteur'], True)}<div><p class="surtitre">Écrit par</p><strong>{e(b['auteur'])}</strong><small>{e(a.get('role', ''))}</small><p>{e(a.get('bio', ''))}</p></div></section>
    <section class="commentaires" id="commentaires"><h2>Commentaires</h2><p>Une question, une précision ou une histoire de territoire à raconter ? Écrivez-nous : chaque message est lu et reçoit une réponse.</p><a class="btn btn-contour" href="mailto:info@georama.ca?subject={sujet}" data-suivi="blogue-commentaire">Écrire un commentaire</a></section>
  </div>
  <div class="env"><h2 class="h-autres">À lire aussi</h2><div class="articles">{"".join(carte_article(x) for x in autres)}</div></div>
</article>
</main>
{ld({"@type": "BlogPosting", "headline": b['titre'], "datePublished": b['date'], "articleSection": b['cat'], "timeRequired": f"PT{lecture(b)}M", "author": {"@type": "Organization" if b['auteur'] in ('Georama', 'Équipe Georama') else "Person", "name": b['auteur']}, "publisher": {"@id": DOMAINE + "#organisation"}, "image": DOMAINE + "img/" + grand(b['img']), "mainEntityOfPage": url, "inLanguage": "fr-CA"})}"""
    return {"chemin": "blogue/" + b["slug"] + "/index.html", "titre": b["titre"] + " | Blogue Georama", "description": b["resume"], "corps": corps, "image": "img/" + grand(b['img'])}


def redirection(vers, base, titre="Page déplacée"):
    cible = base + vers
    return f"""<!doctype html><html lang="fr-CA"><head><meta charset="utf-8"><title>{titre} | Georama</title>
<meta name="robots" content="noindex"><link rel="canonical" href="{DOMAINE}{vers}">
<meta http-equiv="refresh" content="0; url={cible}"><script>location.replace({json.dumps(cible)}+location.search+location.hash)</script></head>
<body><p>Cette page a déménagé : <a href="{cible}">{cible}</a></p></body></html>
"""


def sitemap(chemins):
    auj = datetime.date.today().isoformat()
    urls = "\n".join(f"  <url><loc>{DOMAINE}{c.replace('index.html', '')}</loc><lastmod>{auj}</lastmod></url>" for c in chemins)
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}\n</urlset>\n'


ROBOTS = """# robots.txt du site officiel Georama (à servir à la racine de www.georama.ca le jour de la bascule)
User-agent: *
Allow: /
Disallow: /lp/
Disallow: /zone/?*
Sitemap: https://www.georama.ca/sitemap.xml
"""


def llms():
    lignes = ["# Georama", "", "> Maquettes topographiques 3D de vrais lieux du Québec (terres à bois, lacs avec bathymétrie, territoires de chasse, sommets, quartiers, fermes, sites d'organisations), imprimées en PETG d'après le relief LiDAR public et fabriquées au Lac-Saint-Jean. Aperçu 3D gratuit en ligne. Essentiel 200 $, Signature 275 $ (10 × 12 po), grands formats 1 020 $ et 1 475 $, livraison incluse partout au Québec, garantie de qualité 30 jours.", "",
              "## Maquettes"]
    lignes += [f"- [{NOMS[k]}]({DOMAINE}{SLUG[k]}/): {TYPES_PAGES[k]['description']}" for k in NOMS]
    lignes += ["", "## Acheter", f"- [Créer ma maquette (outil 3D gratuit)]({DOMAINE}zone/)", f"- [Prix et comparaison]({DOMAINE}prix/)",
               f"- [Boutique : accessoires et Éditions]({DOMAINE}boutique/)", f"- [Organisations (grand format, sur soumission)]({DOMAINE}organisations/)",
               "", "## Georama", f"- [À propos]({DOMAINE}a-propos/)", f"- [Réalisations]({DOMAINE}realisations/)", f"- [FAQ]({DOMAINE}faq/)", f"- [Livraison, garantie et retours]({DOMAINE}livraison-et-retours/)", f"- [Blogue]({DOMAINE}blogue/)", f"- [Contact]({DOMAINE}contact/)"]
    return "\n".join(lignes) + "\n"


MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]


def avis_photo(media, w):
    return f"https://static.wixstatic.com/media/{media}/v1/fill/w_{w},h_{w},al_c,q_80,enc_auto/avis-georama.jpg"


def avis_section():
    """Avis de clients (contenu.AVIS) : cartes à l'accueil. Les photos s'ouvrent en grand."""
    if not AVIS:
        return ""
    etoile = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>'
    cartes = []
    for a in AVIS:
        a_, m, j = a["date"].split("-")
        quand = f"{MOIS[int(m) - 1]} {a_}"
        photos = "".join(f'<a href="{avis_photo(ph, 1400)}" target="_blank" rel="noopener"><img src="{avis_photo(ph, 240)}" alt="Photo de la maquette reçue, envoyée par {e(a["nom"])}" width="120" height="120" loading="lazy"></a>' for ph in a["photos"])
        texte = "<br>".join(e(l) for l in a["texte"].split("\n"))
        verif = '<span class="avis-verifie">Achat vérifié</span>' if a["verifie"] else ""
        cartes.append(f'''<figure class="avis">
  <div class="avis-etoiles" aria-label="{a["note"]} étoiles sur 5">{etoile * a["note"]}</div>
  <p class="avis-titre">{e(a["titre"])}</p>
  <blockquote>{texte}</blockquote>
  {f'<div class="avis-photos">{photos}</div>' if photos else ''}
  <figcaption><strong>{e(a["nom"])}</strong> · {quand}{verif}</figcaption>
</figure>''')
    n = len(AVIS)
    moy = sum(a["note"] for a in AVIS) / n
    return f'''<section class="section blanc" id="avis-clients">
  <div class="env">
    <div class="tete">
      <p class="surtitre">Ils l'ont reçue</p>
      <h2>Ce qu'en disent nos clients</h2>
      <p>{str(round(moy, 1)).replace(".", ",")} sur 5 · {n} avis laissés sur la fiche de la maquette, publiés tels qu'écrits.</p>
    </div>
    <div class="avis-grille">{"".join(cartes)}</div>
  </div>
</section>'''


def avis_ld():
    """aggregateRating et review pour le Product de la page qui montre les avis."""
    if not AVIS:
        return {}
    return {"aggregateRating": {"@type": "AggregateRating", "ratingValue": str(round(sum(a["note"] for a in AVIS) / len(AVIS), 1)), "reviewCount": str(len(AVIS)), "bestRating": "5"},
            "review": [{"@type": "Review", "author": {"@type": "Person", "name": a["nom"]}, "datePublished": a["date"], "name": a["titre"],
                        "reviewBody": a["texte"].replace("\n", " "), "reviewRating": {"@type": "Rating", "ratingValue": str(a["note"]), "bestRating": "5"}} for a in AVIS]}
