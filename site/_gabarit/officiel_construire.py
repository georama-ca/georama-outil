"""Construit les pages officielles (maquette C) : appelé à la fin de construire.py."""
import json, re, pathlib
import officiel as O
from contenu import SLUG, TYPES_PAGES, BLOGUE, REDIRECTIONS, SECTEURS

ICI = pathlib.Path(__file__).resolve().parent
SITE = ICI.parent

STATIQUES = [
    # source, chemin, titre, description, script
    ("prix.html", "prix/index.html", "Prix des maquettes 3D : Essentiel, Signature et grand format | Georama",
     "Combien coûte une maquette topographique 3D ? Essentiel 200 $, Signature 275 $ en couleurs, grands formats 1 020 $ et 1 475 $. Livraison incluse au Québec, aperçu 3D gratuit.", None),
    ("carte-cadeau.html", "carte-cadeau/index.html", "Carte-cadeau Georama : offrez son coin de pays en relief",
     "Carte-cadeau numérique de 275 $ : une maquette Georama Signature 10 × 12 po, livrée. La personne choisit son lac, sa terre ou sa montagne. Envoyée par courriel.", None),
    ("realisations.html", "realisations/index.html", "Réalisations : maquettes topographiques 3D au Québec | Georama",
     "Photos de vraies maquettes Georama : terres à bois, érablières, lacs et bathymétrie, sommets, quartiers et sites d'organisations, fabriquées au Lac-Saint-Jean.", None),
    ("a-propos.html", "a-propos/index.html", "À propos : entreprise familiale du Lac-Saint-Jean | Georama",
     "Georama, entreprise familiale du Lac-Saint-Jean, transforme les données géographiques du Québec en maquettes 3D qu'on peut voir, toucher et accrocher au mur.", None),
    ("contact.html", "contact/index.html", "Nous joindre | Georama, Saint-Félicien",
     "Une question sur votre maquette 3D ou un projet d'organisation ? Écrivez à info@georama.ca ou appelez au 581 683-8358.", "officiel/contact.js"),
    ("faq.html", "faq/index.html", "Questions fréquentes sur les maquettes 3D | Georama",
     "Aperçu gratuit, données LiDAR, Essentiel ou Signature, cadre, livraison, garantie de qualité : les réponses aux questions sur les maquettes Georama.", None),
    ("livraison-et-retours.html", "livraison-et-retours/index.html", "Livraison, garantie et retours | Georama",
     "Livraison incluse partout au Québec, environ 1 mois, garantie de qualité 30 jours après l'envoi.", None),
    ("politique-de-confidentialite.html", "politique-de-confidentialite/index.html", "Politique de confidentialité | Georama",
     "Comment Georama recueille, utilise et protège vos renseignements personnels, conformément à la Loi 25.", None),
]

FIN = """<section class="section nuit fin-c">
  <div class="env">
    <p class="surtitre">Prêt ?</p>
    <h2>Votre lieu, en relief, en quelques secondes</h2>
    <form class="ligne-recherche fin-recherche" action="{BASE}zone/" method="get" role="search" data-suivi="recherche-bas">
      <label for="qfin" class="cache">Lieu à chercher</label>
      <input id="qfin" name="q" type="search" autocomplete="off" placeholder="Numéro de lot, lac, adresse ou sommet" required>
      <button class="btn btn-vert" type="submit">Voir en 3D</button>
    </form>
    <p class="fin-sous">Aperçu gratuit · Garantie de qualité 30 jours · Une organisation ? <a href="{BASE}organisations/#demande">Demandez un aperçu</a></p>
  </div>
</section>"""


def remplir(corps):
    corps = re.sub(r"\{FIL:([^|}]+)\|([^}]*)\}", lambda m: O.fil((m.group(1), m.group(2))), corps)
    corps = corps.replace("{FIN}", FIN)
    corps = re.sub(r"\{ACCESSOIRES:([a-z,]+)\}", lambda m: O.acc_cartes(m.group(1).split(","), titre="Les accessoires de la boutique", sous="Imprimés au Lac-Saint-Jean, comme les maquettes. Ils voyagent dans la même boîte que votre maquette."), corps)
    return corps


def tout(page, ecrire, BASE, WIX, ESSAI, CARTE_CADEAU=True, SYNOPTIQUE=True):
    chemins_publics = ["c/index.html", "zone/index.html", "organisations/index.html"] + (["synoptique/index.html"] if SYNOPTIQUE else []) + ["boutique/index.html"]
    editions = json.loads((ICI / "editions.json").read_text(encoding="utf-8"))
    img_ok = lambda slug: (SITE / "img" / "editions" / f"{slug}-boreal-1-800.webp").exists()

    # Pages simples
    for src, chemin, titre, desc, script in STATIQUES:
        if chemin.startswith("carte-cadeau/") and not CARTE_CADEAU:
            continue  # carte-cadeau retirée du site officiel (18 déc. 2026)
        corps = remplir((ICI / "pages" / "officiel" / src).read_text(encoding="utf-8"))
        if chemin.startswith("contact/"):
            corps += O.ld({"@type": "LocalBusiness", "@id": O.DOMAINE + "#organisation", "name": "Georama", "url": O.DOMAINE, "email": "info@georama.ca",
                           "telephone": "+1-581-683-8358", "image": O.DOMAINE + "img/terre-1000.webp",
                           "address": {"@type": "PostalAddress", "addressLocality": "Saint-Félicien", "addressRegion": "QC", "postalCode": "G8K 2S2", "addressCountry": "CA"},
                           "areaServed": {"@type": "Country", "name": "Canada"}})
        scripts = "\n<script>\n" + (ICI / "pages" / script).read_text(encoding="utf-8") + "</script>" if script else ""
        ecrire(chemin, page(titre, desc, corps, chemin, "", scripts, variante="c"))
        chemins_publics.append(chemin)

    # Panier (site officiel sur Wix Headless) : rempli par le script du projet Wix, non indexé, hors sitemap ; seulement en mode OFFICIEL
    if not ESSAI:
        corps = remplir((ICI / "pages" / "officiel" / "panier.html").read_text(encoding="utf-8"))
        ecrire("panier/index.html", page("Panier | Georama", "Votre panier Georama.", corps, "panier/index.html", "page-panier", "", variante="c", noindex=True))
        corps = remplir((ICI / "pages" / "officiel" / "merci.html").read_text(encoding="utf-8"))
        ecrire("merci/index.html", page("Merci pour votre commande | Georama", "Votre commande Georama est reçue.", corps, "merci/index.html", "", "", variante="c", noindex=True))

    # Pages par type
    for k in TYPES_PAGES:
        d = O.page_type(k, editions, img_ok)
        ecrire(d["chemin"], page(d["titre"], d["description"], d["corps"], d["chemin"], "page-type", "", image_partage=d["image"], variante="c"))
        chemins_publics.append(d["chemin"])

    # Pages par secteur (organisations)
    for k in SECTEURS:
        d = O.page_secteur(k)
        ecrire(d["chemin"], page(d["titre"], d["description"], d["corps"], d["chemin"], "page-secteur", d["scripts"].replace("{BASE}", BASE), image_partage=d["image"], variante="c"))
        chemins_publics.append(d["chemin"])

    # Pages d'atterrissage (campagnes) : noindex, sans menu
    for d in [O.page_atterrissage(k) for k in TYPES_PAGES] + ([O.page_lp_cadeau()] if CARTE_CADEAU else []):
        ecrire(d["chemin"], page(d["titre"], d["description"], d["corps"], d["chemin"], d["body"], "", image_partage=d["image"], variante="c", noindex=True))

    # Blogue
    d = O.blogue_index()
    ecrire(d["chemin"], page(d["titre"], d["description"], d["corps"], d["chemin"], "", variante="c"))
    chemins_publics.append(d["chemin"])
    for b in BLOGUE:
        d = O.page_article(b)
        ecrire(d["chemin"], page(d["titre"], d["description"], d["corps"], d["chemin"], "", image_partage=d["image"], variante="c"))
        chemins_publics.append(d["chemin"])

    # Pages de partage de la boutique (une par article) : noindex, hors sitemap
    import partage
    print(partage.pages(ecrire, BASE), "pages de partage")

    # Page 404 (GitHub Pages sert /404.html à la racine du site publié)
    corps = (ICI / "pages" / "officiel" / "404.html").read_text(encoding="utf-8")
    ecrire("404.html", page("Page introuvable | Georama", "Cette page n'existe plus.", corps, "404.html", "", variante="c", noindex=True))

    # Redirections des anciennes adresses Wix (pages légères ; le jour de la bascule, elles vivent à la racine)
    for ancien, nouveau in REDIRECTIONS.items():
        if nouveau:
            ecrire(f"{ancien}/index.html", O.redirection(nouveau, BASE))
    for b in BLOGUE:
        ecrire(f"post/{b['ancien']}/index.html", O.redirection(f"blogue/{b['slug']}/", BASE))

    # Fichiers pour les moteurs (servis à la racine le jour de la bascule)
    publics = [("" if c == "c/index.html" else c) for c in chemins_publics]
    (SITE / "sitemap.xml").write_text(O.sitemap(publics), encoding="utf-8")
    (SITE / "robots-officiel.txt").write_text(O.ROBOTS, encoding="utf-8")
    (SITE / "llms.txt").write_text(O.llms(), encoding="utf-8")
    print("écrit sitemap.xml (", len(publics), "adresses ), robots-officiel.txt, llms.txt")
