"""Génère la section « Éditions Georama » de la boutique (site/_gabarit/pages/boutique.html) à partir de editions.json.
Une Édition = une maquette 10 × 12 présélectionnée, même prix que le sur mesure ; 3 rendus isométriques par gamme ;
« Ajouter au panier » et « Personnaliser » (ouvre l'outil sur la zone). Seules les Éditions dont les rendus existent sont affichées."""
import json, html, re
from pathlib import Path
R = Path(__file__).resolve().parent
IMG = R.parent / "img" / "editions"
E = json.loads((R / "editions.json").read_text())
SEG = [("peche", "Pêche"), ("sommets", "Sommets et plein air"), ("ville", "Villes"), ("foret", "Forêts"), ("chasse", "Chasse : zecs"), ("ski", "Stations de ski"), ("golf", "Golfs"), ("attrait", "Attraits touristiques")]
ENTREPRISES = {"ski", "golf", "attrait"}
PAL = [("boreal", "Boréal", ["#009639", "#7F7E83", "#0086D6", "#000000"]), ("sapiniere", "Sapinière", ["#034638", "#7F7E83", "#0086D6", "#4F2C1D"]),
       ("arctique", "Arctique", ["#FFFFFF", "#0086D6", "#7F7E83"]), ("terre", "Terre", ["#DBC8B6", "#4F2C1D", "#688197"])]
PRIX = "275 $"
V = "?v=10"
AJOUTS = {"peche": ("montages", "Porte-montages de pêche (paquet de 3)", 15), "chasse": ("diffuseur", "Diffuseurs d'odeur (paquet de 3)", 15)}
def ajout(seg):
    """Vente croisée : l'accessoire qui va avec le segment, à cocher ; le support de maquette pour les autres."""
    k, nom, prix = AJOUTS.get(seg, ("support", "Support de maquette", 25))
    return f'<label class="ajout-acc"><input type="checkbox" data-acc="{k}" data-prix="{prix}"> <span>Ajouter : <a href="#{k}">{nom}</a></span> <b>+{prix} $</b></label>'


def carte(e):
    # lien_en_attente : les photos montrent encore ce cadre-là. Retirer le champ quand les photos (et le modèle 3D) du nouveau « lien » sont prêtes.
    if e.get("lien_en_attente"): e = {**e, "lien": e["lien_en_attente"], "perso": None}
    s = e["slug"]; nom = html.escape(e["nom"]); q = e["lien"].split("?", 1)[1]; prod = ""
    # Montagnes de ski : Production dessine les pistes seulement en « entreprise ». Le panier envoie ce lien-là ; « Personnaliser » et la variante du panier restent en plein air (l'outil envoie « entreprise » vers une soumission).
    if e.get("perso"):
        prod = f' data-prod="p={e["p"]}&amp;c={e["c"]}"'
        for kv in e["perso"].split("&"): k, v = kv.split("="); q = re.sub(rf"(^|&){k}=[^&]*", rf"\g<1>{k}={v}", q)
    img = lambda g, k: f'{{BASE}}img/editions/{s}-{g}-{k}-800.webp{V}'
    alts = ["vue de trois quarts, côté gauche", "vue de trois quarts, côté droit", "vue de l'arrière"]
    vign = "".join(f'<button type="button" class="gal-v" aria-pressed="{"true" if k == 1 else "false"}" data-src="{img("boreal", k)}" data-alt="{nom}, {alts[k-1]}" aria-label="Image {k} : {alts[k-1]}"><img src="{img("boreal", k)}" alt="" width="800" height="600" loading="lazy"></button>' for k in (1, 2, 3))
    choix = "".join(f'<button type="button" role="radio" aria-checked="{"true" if g == "boreal" else "false"}" class="choix{" actif" if g == "boreal" else ""}" data-g="{g}"><span class="pastilles">{"".join(f"<i style=\"background:{c}\"></i>" for c in cs)}</span><span>{n}<small>même prix</small></span></button>' for g, n, cs in PAL)
    return f'''      <article class="produit edition-p" data-seg="{e["seg"]}" id="ed-{s}"{f' data-modele="{s}"' if e.get("modele3d") else ""}>
        <div class="galerie"><img class="gal-principale" data-grand="1" src="{img("boreal", 1)}" alt="{nom}, {alts[0]}" width="800" height="600" loading="lazy"><div class="gal-vignettes">{vign}</div></div>
        <div class="produit-corps">
          <h3>{nom}</h3>
          <p class="paquet">Signature · 10 × 12 po</p>
          <div class="choix-groupe"><span class="choix-titre">Vos couleurs</span><div class="choix-liste" role="radiogroup" aria-label="Couleurs" data-cible="ed-{s}">{choix}</div></div>
          <p class="produit-bas"><span class="prix-p" data-base="275">{PRIX}</span><span class="note-prix">même prix que le sur mesure</span></p>
          {ajout(e["seg"])}
          <div class="ed-actions"><button type="button" class="btn btn-vert ajouter" data-ed="{s}">Ajouter au panier</button><a class="lien-perso"{prod} data-q="{html.escape(q)}" href="{{BASE}}zone/?{html.escape(q)}">Personnaliser →</a></div>
        </div>
      </article>'''
from contenu import MASQUES_EDITIONS as MASQUES   # segments retenus (rendus faits, pas affichés)
dispo = [e for e in E if e["seg"] not in MASQUES and (IMG / f'{e["slug"]}-boreal-1-800.webp').exists()]
segs = [(k, n) for k, n in SEG if any(e["seg"] == k for e in dispo)]
onglets = "".join(f'<a class="filtre" aria-current="{"true" if i == 0 else "false"}" data-seg="{k}" href="#seg-{k}">{n} <span>{sum(1 for e in dispo if e["seg"] == k)}</span></a>' for i, (k, n) in enumerate(segs))
groupes = "\n".join(f'''    <div class="ed-groupe" id="seg-{k}" data-seg="{k}">
      <h3 class="ed-seg">{n} <span>{sum(1 for e in dispo if e["seg"] == k)}</span></h3>{'<p class="ed-note">Maquettes du relief et des lieux, sans logo. Georama n’est pas affiliée aux entreprises qui exploitent ces sites.</p>' if k in ENTREPRISES else ''}
      <div class="produits editions-grille">
{chr(10).join(carte(e) for e in dispo if e["seg"] == k)}
      </div>
    </div>''' for k, n in segs)
bloc = f'''<!-- EDITIONS DEBUT -->
<section class="section blanc" id="editions">
  <div class="env">
    <div class="tete">
      <p class="surtitre">Rayon 2 · {len(dispo)} lieux du Québec</p>
      <h2>Éditions Georama</h2>
      <p>Des lieux connus du Québec, déjà cadrés en maquette 10 × 12 po, au même prix que le sur mesure. Choisissez vos couleurs et commandez telle quelle, ou personnalisez-la dans l'outil à partir de ce point.</p>
      <p class="note-rendu">Images : rendus 3D des fichiers d'impression.</p>
    </div>
    <nav class="filtres ed-nav" aria-label="Aller à un segment">{onglets}</nav>
{groupes}
    <p class="note-panier" id="notePanier" hidden>Sur cette adresse d'essai, la caisse n'est pas encore branchée : elle le sera au lancement du nouveau site.</p>
  </div>
</section>
<!-- EDITIONS FIN -->'''
p = R / "pages" / "boutique.html"; t = p.read_text()
a = t.index("<!-- EDITIONS DEBUT -->"); b = t.index("<!-- EDITIONS FIN -->") + len("<!-- EDITIONS FIN -->")
p.write_text(t[:a] + bloc + t[b:]); print(len(dispo), "Éditions affichées sur", len(E))
