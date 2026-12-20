"""Pages du site officiel (maquette C) : pages par type, pages d'atterrissage, prix, carte-cadeau, réalisations,
à propos, contact, FAQ, livraison et retours, confidentialité, blogue, redirections des anciennes adresses Wix,
sitemap, robots et llms.txt. Appelé par construire.py ; les textes sont dans contenu.py."""
import html, json, datetime
from contenu import SLUG, ACC, ETAPES, FAQ_COMMUNE, TYPES_PAGES, BLOGUE, REDIRECTIONS, MASQUES_EDITIONS, SECTEURS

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
      <li>Dès 175 $, prix final</li>
      <li>Satisfait ou remboursé 30 jours</li>
      <li>Fabriquée au Lac-Saint-Jean</li>
    </ul>"""


def bloc_prix(titre="Le prix affiché est le prix final"):
    return f"""<section class="section blanc" id="prix">
  <div class="env">
    <div class="tete"><p class="surtitre">Prix</p><h2>{titre}</h2><p>Livraison par Postes Canada : 25 $ par commande, partout au Canada.</p></div>
    <table class="grille-prix">
      <thead><tr><th>Maquette</th><th>Ce qu'elle comprend</th><th>Prix</th></tr></thead>
      <tbody>
        <tr><td><strong>Essentiel</strong> · 10 × 12 po</td><td>Une couleur : le relief se lit par l'ombre et la lumière. À garder telle quelle ou à peindre.<small>Cadre de bois, noir ou blanc : +30 $</small></td><td class="montant">175 $</td></tr>
        <tr><td><strong>Signature</strong> · 10 × 12 po</td><td>Jusqu'à 7 couleurs : forêt, eau et chemins chacun dans sa couleur.<small>4 palettes : Boréal, Sapinière, Arctique, Terre. Cadre : +30 $</small></td><td class="montant">250 $</td></tr>
        <tr><td><strong>Grand format</strong> · 20 × 24 po</td><td>4 plaques assemblées, palette de couleurs.<small>Cadre inclus</small></td><td class="montant">995 $</td></tr>
        <tr><td><strong>Grand format</strong> · 24 × 30 po</td><td>6 plaques assemblées, palette de couleurs.<small>Cadre inclus</small></td><td class="montant">1 450 $</td></tr>
      </tbody>
    </table>
    <div class="garanties">
      <div><strong>Aperçu gratuit</strong>Vous voyez votre maquette en 3D avant de payer.</div>
      <div><strong>Satisfait ou remboursé</strong>30 jours après l'envoi.</div>
      <div><strong>Environ 3 semaines</strong>2 semaines de fabrication, 7 jours de livraison.</div>
      <div><strong>Fabriquée ici</strong>Au Lac-Saint-Jean, en PETG robuste.</div>
    </div>
  </div>
</section>"""


def etapes_html():
    li = "".join(f'<li><span class="num">{i + 1}</span><strong>{e(t)}</strong><p>{e(p)}</p></li>' for i, (t, p) in enumerate(ETAPES))
    return f'<ol class="etapes3">{li}</ol>'


def acc_cartes(cles, titre="Complétez votre maquette", sous="Fabriqués ici, comme votre maquette. Ajoutez-les à la même commande : une seule livraison."):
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
        <strong>{e(x['nom'])}</strong><span>Signature 10 × 12 po · 250 $</span>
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
               "offers": {"@type": "AggregateOffer", "priceCurrency": "CAD", "lowPrice": "175", "highPrice": "1450", "offerCount": "4",
                          "availability": "https://schema.org/InStock", "url": url,
                          "shippingDetails": {"@type": "OfferShippingDetails", "shippingRate": {"@type": "MonetaryAmount", "value": "25", "currency": "CAD"},
                                              "shippingDestination": {"@type": "DefinedRegion", "addressCountry": "CA"},
                                              "deliveryTime": {"@type": "ShippingDeliveryTime", "handlingTime": {"@type": "QuantitativeValue", "minValue": 10, "maxValue": 14, "unitCode": "DAY"},
                                                               "transitTime": {"@type": "QuantitativeValue", "minValue": 3, "maxValue": 7, "unitCode": "DAY"}}},
                          "hasMerchantReturnPolicy": {"@type": "MerchantReturnPolicy", "applicableCountry": "CA", "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow", "merchantReturnDays": 30}}})


def page_type(k, editions, img_ok):
    d = TYPES_PAGES[k]
    url = DOMAINE + SLUG[k] + "/"
    couches = "".join(f"<li><strong>{e(t)}</strong><span>{e(p)}</span></li>" for t, p in d["couches"])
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
  <div class="env deux-col">
    <div>
      <p class="surtitre">Sur votre maquette</p>
      <h2>Ce qui apparaît en relief</h2>
      <ul class="couches-liste">{couches}</ul>
    </div>
    <div class="usages">{usages}</div>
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
    {chercheur(PROFIL[k], d['placeholder'], "Aperçu gratuit · Satisfait ou remboursé 30 jours", idq="q2", suivi="recherche-bas")}
  </div>
</section>
</main>
<div class="barre-cta" aria-hidden="true"><a class="btn btn-vert" tabindex="-1" href="{{BASE}}zone/?p={PROFIL[k]}" data-suivi="barre-cta-{k}">Voir mon lieu en 3D · gratuit</a></div>
{produit_ld("Maquette 3D " + NOMS[k].lower() + " Georama", d['description'], url, d['img'])}
{faq_ld(qr)}"""
    return {"chemin": SLUG[k] + "/index.html", "titre": d["titre"], "description": d["description"], "corps": corps, "image": f"img/{d['img']}-1000.webp"}


def page_secteur(k):
    """Page d'un secteur d'organisations (v0.23) : même tunnel que /organisations/, avec les mots du secteur."""
    d = SECTEURS[k]
    chemin = f"organisations/{d['slug']}/"
    demande = f"{{BASE}}organisations/?secteur={k}#demande"
    montre = "".join(f"<li><strong>{e(t)}</strong><span>{e(p)}</span></li>" for t, p in d["montre"])
    usages = "".join(f"<li><strong>{e(t)}</strong><span>{e(p)}</span></li>" for t, p in d["usages"])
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
        <li>Soumission détaillée en 24 h</li>
        <li>Fabriquée au Lac-Saint-Jean</li>
      </ul>
    </div>
    <figure class="secteur-fig">
      <img src="{{BASE}}img/{d['img']}-1000.webp" srcset="{{BASE}}img/{d['img']}-640.webp 640w, {{BASE}}img/{d['img']}-1000.webp 1000w" sizes="(max-width:900px) 100vw, 560px" alt="{e(d['alt'])}" width="1000" height="750" fetchpriority="high">
      <figcaption>{e(d['legende'])} <a href="{{BASE}}zone/?{d['lien_test']}" data-suivi="secteur-{k}-demo">La faire tourner en 3D →</a></figcaption>
    </figure>
  </div>
</section>

<section class="section">
  <div class="env">
    <div class="tete"><p class="surtitre">Sur votre maquette</p><h2>{e(d['montre_titre'])}</h2></div>
    <ul class="secteurs secteurs-clair">{montre}</ul>
  </div>
</section>

<section class="section blanc">
  <div class="env">
    <div class="tete"><p class="surtitre">À quoi elle sert</p><h2>{e(d['usages_titre'])}</h2></div>
    <ul class="roles roles-grille">{usages}</ul>
  </div>
</section>

<section class="section">
  <div class="env">
    <div class="tete"><p class="surtitre">Trois offres</p><h2>De la maquette au projet qui avance</h2><p>{e(d['offre_note'])}</p></div>
    <div class="offres3">
      <article class="offre3">
        <p class="surtitre">Offre 1</p><h3>Maquette grand format</h3><p class="prix3">Dès 549 $</p>
        <ul><li>20 × 24 po : 995 $ · 24 × 30 po : 1 450 $, cadre inclus</li><li>Plus grand : plusieurs plaques assemblées, sur soumission</li></ul>
        <div class="deux-vitesses"><a class="btn btn-vert" href="{{BASE}}organisations/?secteur={k}&besoin=1#demande">Demander une soumission</a></div>
      </article>
      <article class="offre3">
        <p class="surtitre">Offre 2</p><h3>Maquette et modèle 3D interactif</h3><p class="prix3">Sur soumission</p>
        <ul><li>La maquette grand format</li><li>Sa version numérique, pour votre site web et vos écrans</li></ul>
        <div class="deux-vitesses"><a class="btn btn-charbon" href="{{BASE}}organisations/?secteur={k}&besoin=2#demande">Demander une soumission</a></div>
      </article>
      <article class="offre3 vedette3">
        <p class="surtitre">Offre 3 · avec Synoptique Développement</p><h3>Chantier en relief</h3><p class="prix3">Sur soumission</p>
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
      <li><strong>Vous recevez l'aperçu 3D et la soumission en 24 h</strong><span>Gratuit, sans engagement. Vous voyez la maquette avant de décider.</span></li>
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
    <h2>Votre site en relief, aperçu gratuit en 24 h</h2>
    <p class="actions" style="justify-content:center"><a class="btn btn-vert" href="{demande}" data-suivi="secteur-{k}-demande-bas">Recevoir l'aperçu de mon site</a> <a class="btn btn-ligne" href="{{BASE}}zone/?p=entreprise">Le tester moi-même en 3D</a></p>
  </div>
</section>
</main>
{ld({"@type": "Service", "name": "Maquette topographique 3D : " + d["menu"].lower(), "serviceType": "Maquette topographique 3D sur mesure", "provider": {"@id": DOMAINE + "#organisation"}, "areaServed": {"@type": "Country", "name": "Canada"}, "url": DOMAINE + chemin, "description": d["description"], "image": DOMAINE + "img/" + d["img"] + "-1000.webp", "offers": {"@type": "Offer", "priceCurrency": "CAD", "price": "549", "priceSpecification": {"@type": "PriceSpecification", "minPrice": "549", "priceCurrency": "CAD"}}})}
{faq_ld(d['faq'])}"""
    return {"chemin": chemin + "index.html", "titre": d["titre"], "description": d["description"], "corps": corps, "image": f"img/{d['img']}-1000.webp"}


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
{bloc_prix("Dès 175 $, livraison 25 $ partout au Canada")}
<section class="section"><div class="env"><div class="tete"><h2>Questions fréquentes</h2></div>{faq_html(qr)}</div></section>
<section class="section nuit fin-c"><div class="env"><h2>Voyez-la en 3D, gratuitement</h2>
  {chercheur(PROFIL[k], d['placeholder'], "Aperçu gratuit · Satisfait ou remboursé 30 jours", idq="q2", suivi="lp-recherche-bas")}</div></section>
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
<li><span class="num">3</span><strong>Elle la reçoit chez elle</strong><p>Fabriquée au Lac-Saint-Jean et livrée par Postes Canada, sans frais de livraison.</p></li></ol></div></section>
</main>"""
    return {"chemin": "lp/cadeau/index.html", "titre": "Carte-cadeau Georama : offrez son coin de pays en relief", "description": "Carte-cadeau numérique de 275 $ : une maquette Georama Signature 10 × 12 po, livrée. La personne choisit son lieu.",
            "corps": corps, "body": "lp-page", "noindex": True, "image": "img/cadre-face-1000.webp"}


def blogue_index():
    cartes = "\n".join(f"""<a class="article-carte" href="{{BASE}}blogue/{b['slug']}/">
  <img src="{{BASE}}img/{b['img']}-640.webp" alt="" width="640" height="480" loading="lazy">
  <span class="article-corps"><time datetime="{b['date']}">{date_fr(b['date'])}</time><strong>{e(b['titre'])}</strong><span>{e(b['resume'])}</span></span>
</a>""" for b in sorted(BLOGUE, key=lambda x: x["date"], reverse=True))
    corps = f"""<main id="contenu">
{fil(("Blogue", "blogue/"))}
<section class="section"><div class="env"><div class="tete"><p class="surtitre">Blogue</p><h1>Le territoire, vu autrement</h1><p>Des terres à bois, des lacs, des sommets et des sites, racontés en relief.</p></div>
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


def page_article(b):
    url = DOMAINE + "blogue/" + b["slug"] + "/"
    autres = [x for x in BLOGUE if x["slug"] != b["slug"]][:3]
    li = "".join(f'<li><a href="{{BASE}}blogue/{x["slug"]}/">{e(x["titre"])}</a></li>' for x in autres)
    corps = f"""<main id="contenu">
{fil(("Blogue", "blogue/"), (b['titre'], "blogue/" + b['slug'] + "/"))}
<article class="section article">
  <div class="env etroit">
    <p class="surtitre"><time datetime="{b['date']}">{date_fr(b['date'])}</time> · {e(b['auteur'])}</p>
    <h1>{e(b['titre'])}</h1>
    <img class="article-img" src="{{BASE}}img/{grand(b['img'])}" alt="" width="1000" height="750">
    <div class="article-texte">
{b['corps']}
    </div>
    <aside class="article-cta"><strong>Votre lieu, en relief</strong><p>Voyez-le en 3D gratuitement, sans inscription.</p><a class="btn btn-vert" href="{{BASE}}zone/" data-suivi="blogue-cta">Créer ma maquette</a></aside>
    <h2 class="h-autres">À lire aussi</h2><ul class="liste-articles">{li}</ul>
  </div>
</article>
</main>
{ld({"@type": "BlogPosting", "headline": b['titre'], "datePublished": b['date'], "author": {"@type": "Person" if b['auteur'] != 'Georama' else "Organization", "name": b['auteur']}, "publisher": {"@id": DOMAINE + "#organisation"}, "image": DOMAINE + "img/" + grand(b['img']), "mainEntityOfPage": url, "inLanguage": "fr-CA"})}"""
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
    lignes = ["# Georama", "", "> Maquettes topographiques 3D de vrais lieux du Québec (terres à bois, lacs avec bathymétrie, territoires de chasse, sommets, quartiers, fermes, sites d'organisations), imprimées en PETG d'après le relief LiDAR public et fabriquées au Lac-Saint-Jean. Aperçu 3D gratuit en ligne. Essentiel 175 $, Signature 250 $ (10 × 12 po), grands formats 995 $ et 1 450 $, livraison 25 $ au Canada, satisfait ou remboursé 30 jours.", "",
              "## Maquettes"]
    lignes += [f"- [{NOMS[k]}]({DOMAINE}{SLUG[k]}/): {TYPES_PAGES[k]['description']}" for k in NOMS]
    lignes += ["", "## Acheter", f"- [Créer ma maquette (outil 3D gratuit)]({DOMAINE}zone/)", f"- [Prix et comparaison]({DOMAINE}prix/)",
               f"- [Boutique : accessoires et Éditions]({DOMAINE}boutique/)", f"- [Organisations (grand format, sur soumission)]({DOMAINE}organisations/)",
               "", "## Georama", f"- [À propos]({DOMAINE}a-propos/)", f"- [Réalisations]({DOMAINE}realisations/)", f"- [FAQ]({DOMAINE}faq/)", f"- [Livraison, garantie et retours]({DOMAINE}livraison-et-retours/)", f"- [Blogue]({DOMAINE}blogue/)", f"- [Contact]({DOMAINE}contact/)"]
    return "\n".join(lignes) + "\n"
