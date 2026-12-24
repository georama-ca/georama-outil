"""Pages et images de partage de la boutique : /boutique/<article>, une par objet et par Édition.
Facebook et Messenger ne lisent pas les ancres (#ed-…) : chaque article a donc une petite page avec son titre et sa photo,
qui mène tout de suite le visiteur à l'article dans la boutique.
Usage : python3 site/_gabarit/partage.py   refait les images img/partage/*.jpg (1200 × 630) ; à relancer quand une photo Boréal change.
construire.py appelle pages() à chaque construction."""
import html, json, re
from pathlib import Path
R = Path(__file__).resolve().parent
SITE = R.parent
OBJETS = {
    "cribbage": ("Planche de cribbage « Le pickup est brisé »", "Une planche de cribbage en relief : le pickup est brisé, il faut se rendre au chalet à pied. 30 $.", "boutique-cribbage-boreal-640.webp"),
    "support": ("Support de maquette", "Tient une maquette 10 × 12 po debout sur un comptoir, avec le logo Georama ou votre texte. 25 $.", "boutique-support-boreal-2-640.webp"),
    "diffuseur": ("Diffuseurs d'odeur pour la chasse, paquet de 3", "Bouchon vissé et petits toits sur les trous : la pluie reste dehors. 15 $ le paquet de 3.", "boutique-diffuseur-3-640.webp"),
    "montages": ("Porte-montages de pêche, paquet de 3", "Les montages restent enroulés et démêlés dans le coffre. 15 $ le paquet de 3.", "boutique-montages-3-640.webp"),
    "gabarit": ("Gabarit de sciage à billots", "Un coup de peinture en aérosol trace le plan de coupe sur le bout du billot. Dès 5 $.", "boutique-gabarit-pin-1-640.webp"),
}


def articles():
    from contenu import MASQUES_EDITIONS
    for k, (nom, desc, img) in OBJETS.items():
        yield k, k, nom, desc, SITE / "img" / img
    for e in json.loads((R / "editions.json").read_text(encoding="utf-8")):
        img = SITE / "img" / "editions" / f'{e["slug"]}-boreal-1-1200.webp'
        if e["seg"] in MASQUES_EDITIONS or not (SITE / "img" / "editions" / f'{e["slug"]}-boreal-1-800.webp').exists():
            continue
        yield e["slug"], "ed-" + e["slug"], f'{e["nom"]} en relief', "Maquette topographique 3D de 10 × 12 po, en 4 palettes de couleurs. 275 $, livraison incluse au Québec. Fabriquée au Lac-Saint-Jean.", img


def pages(ecrire, BASE):
    n = 0
    for slug, ancre, titre, desc, _ in articles():
        if not (SITE / "img" / "partage" / f"{slug}.jpg").exists():
            raise SystemExit(f"image de partage absente : {slug} (lancer site/_gabarit/partage.py)")
        t, d, url = html.escape(titre + " | Georama"), html.escape(desc), f"https://www.georama.ca/boutique/{slug}"
        ecrire(f"boutique/{slug}/index.html", f"""<!doctype html>
<html lang="fr-CA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{t}</title>
<meta name="description" content="{d}">
<meta name="robots" content="noindex,follow">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Georama">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:image" content="https://www.georama.ca/img/partage/{slug}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="fr_CA">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{BASE}img/symbole-georama.svg" type="image/svg+xml">
<script>(function(){{var q=new URLSearchParams(location.search);if(!q.get('utm_source')){{q.set('utm_source','partage');q.set('utm_medium','bouton');q.set('utm_campaign','{slug}')}}location.replace('{BASE}boutique/?'+q.toString()+'#{ancre}')}})()</script>
</head>
<body style="font-family:Montserrat,sans-serif;padding:32px">
<h1>{html.escape(titre)}</h1>
<p>{d}</p>
<p><a href="{BASE}boutique/#{ancre}">Voir dans la boutique Georama</a></p>
</body>
</html>
""")
        n += 1
    return n


if __name__ == "__main__":
    from PIL import Image
    (SITE / "img" / "partage").mkdir(exist_ok=True)
    for slug, _, _, _, src in articles():
        im = Image.open(src).convert("RGB")
        w = round(630 * im.width / im.height)
        im = im.resize((w, 630), Image.LANCZOS)
        fond = Image.new("RGB", (1200, 630), im.getpixel((3, 3)))
        fond.paste(im, ((1200 - w) // 2, 0))
        fond.save(SITE / "img" / "partage" / f"{slug}.jpg", quality=82, progressive=True)
        print(slug)
