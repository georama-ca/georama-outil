#!/usr/bin/env python3
"""Prépare le contenu du site officiel Georama pour le projet Wix Headless (Astro).

Usage :
  python3 outils/preparer.py <dossier site/ du dépôt georama-outil>

1. Construit le site en mode OFFICIEL (GEORAMA_OFFICIEL=1) dans une copie temporaire, sans toucher au dépôt.
2. Copie les pages officielles dans src/contenu/ (une page = un fichier HTML complet) :
   pas les pages de redirection des anciennes adresses Wix (le gestionnaire de redirections de Wix les fait en 301),
   pas robots.txt ni sitemap.xml (Wix les sert lui-même).
3. Copie dans public/ les feuilles de style, scripts, polices et seulement les images utilisées.
4. Adapte ce qui change sur Wix Headless : panier (/panier/), outil (outil.georama.ca dans le cadre de /zone/).
"""
import json, os, pathlib, re, shutil, subprocess, sys, tempfile

PROJET = pathlib.Path(__file__).resolve().parent.parent
CONTENU = PROJET / "src" / "contenu"
PUBLIC = PROJET / "public"
OUTIL = "https://outil.georama.ca"


def construire(site_depot: pathlib.Path) -> pathlib.Path:
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="georama-officiel-"))
    shutil.copytree(site_depot, tmp / "site", ignore=shutil.ignore_patterns("b", "c"))
    (tmp / "site" / "index.html").unlink(missing_ok=True)
    env = dict(os.environ, GEORAMA_OFFICIEL="1")
    ecrits = set()
    for script in ("editions.py", "construire.py"):
        r = subprocess.run([sys.executable, str(tmp / "site" / "_gabarit" / script)], env=env, capture_output=True, text=True)
        if r.returncode:
            sys.exit(f"{script} a échoué :\n{r.stdout[-2000:]}\n{r.stderr[-2000:]}")
        # Seules les pages écrites par CETTE construction comptent (la copie contient aussi les pages de l'adresse d'essai).
        ecrits |= {m.group(1) for m in re.finditer(r"écrit site/(\S+\.html)", r.stdout)}
    # Version anglaise : aucun texte français ne doit rester dans les pages /en/ (site/_gabarit/anglais.py)
    manquants = json.loads((tmp / "site" / "_gabarit" / "traduction-en-manquants.json").read_text(encoding="utf-8"))
    if manquants:
        sys.exit(f"{len(manquants)} textes sans traduction anglaise (traduction-en-manquants.json), par exemple : {list(manquants)[:3]}")
    return tmp / "site", ecrits


def pages_officielles(site: pathlib.Path, ecrits: set):
    sys.path.insert(0, str(site / "_gabarit"))
    from contenu import REDIRECTIONS, BLOGUE  # noqa
    exclus = {a for a, n in REDIRECTIONS.items() if n} | {"post", "b", "c", "_gabarit"}
    for f in sorted(site.rglob("index.html")):
        rel = f.relative_to(site)
        if rel.as_posix() not in ecrits:
            continue
        if rel.parts[0] in exclus or "/".join(rel.parts[:-1]) in exclus:
            continue
        yield rel, f
    yield pathlib.Path("404.html"), site / "404.html"
    if (site / "en" / "404.html").exists():
        yield pathlib.Path("en/404.html"), site / "en" / "404.html"


def adapter(html: str, rel: pathlib.Path) -> str:
    # Panier : la page panier de Wix n'existe plus en headless ; /panier/ lit le panier Wix et ouvre le paiement Wix.
    anglais = rel.parts[0] == "en"
    html = html.replace('href="https://www.georama.ca/cart-page"', 'href="/en/cart/"' if anglais else 'href="/panier/"')
    if str(rel) in ("zone/index.html", "en/create/index.html"):
        # L'outil reste sur outil.georama.ca ; il parle à la page par postMessage.
        html = html.replace("f.src='/index.html'+location.search;", "f.src='" + OUTIL + "/index.html'+location.search;")
        html = html.replace("if(e.origin!==location.origin||", "if(e.origin!=='" + OUTIL + "'||")
        avant = re.search(r"if\(e\.data\.type==='georama-commander'\)\{.*?\n    \}\n", html, re.S)
        if not avant:
            sys.exit(f"{rel} : bloc georama-commander introuvable")
        html = html.replace(avant.group(0),
            "if(e.data.type==='georama-commander'){\n"
            "      try{f.contentWindow.postMessage({type:'georama-commande-recue'},'" + OUTIL + "')}catch(x){}\n"
            "    }\n"
            "    // Relais vers le script Wix du site (panier, compteur Entonnoir) : georama-commander, georama-etape, georama-pret…\n"
            "    if(typeof e.data.type==='string'&&/^georama-[a-z-]+$/.test(e.data.type))window.dispatchEvent(new CustomEvent(e.data.type,{detail:e.data}));\n")
    # /merci : le texte du courriel de confirmation est maintenant dans le gabarit (georama-outil, pages/officiel/merci.html).
    # L'hébergement Wix retire la barre finale des adresses (301 /prix/ → /prix) : liens internes, formulaires,
    # adresses canoniques et données structurées prennent la même forme, sans quoi chaque clic fait un détour.
    html = re.sub(r'((?:href|action)=")(/[^"?#]*[^"?#/])/(?=["?#])', r"\1\2", html)
    html = re.sub(r"(https://www\.georama\.ca/[A-Za-z0-9_/-]*[A-Za-z0-9_-])/(?=[\"?#<\\])", r"\1", html)
    return html


def copier_ressources(site: pathlib.Path, corpus: str):
    for d in ("css", "js", "polices", "modeles", "videos"):   # modeles : maquettes 3D (pages par secteur) ; videos : tutoriel du blogue
        if (site / d).exists():
            shutil.copytree(site / d, PUBLIC / d, dirs_exist_ok=True,
                            ignore=shutil.ignore_patterns("editions", "accessoires") if d == "modeles" else shutil.ignore_patterns("acc-*") if d == "videos" else None)   # 3D des Éditions, 3D et vidéos des accessoires : lus sur outil.georama.ca
    # commun.js reconnaît déjà les liens vers l'outil sans barre finale (/zone?…, /en/create?…) : rien à adapter.
    if r"(?:zone|en\/create)(\/|\?|#|$)" not in (PUBLIC / "js" / "commun.js").read_text(encoding="utf-8"):
        sys.exit("commun.js : motif des liens vers l'outil introuvable")
    for d in ("css", "js"):
        for f in (site / d).glob("*"):
            corpus += f.read_text(encoding="utf-8", errors="ignore")

    def cle(nom):
        n = re.sub(r"-(boreal|sapiniere|terre|arctique)-", "-G-", nom)
        n = re.sub(r"-(\d)-(640|800|1000|1200|1600)\.", "-A-S.", n)
        return re.sub(r"-(640|800|1000|1200|1600)\.", "-S.", n)

    utilises = set(re.findall(r"img/([A-Za-z0-9_./-]+\.(?:webp|jpg|jpeg|png|svg|avif|gif))", corpus))
    # Plans de coupe du gabarit : leur nom est composé par le script de la boutique (diamètre × plan), jamais écrit au long dans la page.
    utilises |= {f.relative_to(site / "img").as_posix() for f in (site / "img" / "gabarit").glob("*.webp")}
    cles = {cle(u) for u in utilises}
    n = taille = 0
    for f in (site / "img").rglob("*"):
        if not f.is_file():
            continue
        rel = f.relative_to(site / "img").as_posix()
        if rel in utilises or cle(rel) in cles:
            dest = PUBLIC / "img" / rel
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(f, dest)
            n += 1
            taille += f.stat().st_size
    manquantes = sorted(u for u in utilises if not (site / "img" / u).exists())
    return n, taille, manquantes


MARQUE = "// ROUTE ÉCRITE PAR outils/preparer.py : ne pas modifier à la main."


def ecrire_routes(pages):
    """Une route Astro par page indexable : /_wix/pages.json les liste, donc le plan du site de Wix aussi.
    Les pages en noindex (/lp/, /panier, /merci) et la 404 restent à la route attrape-tout."""
    racine = PROJET / "src" / "pages"
    for f in racine.rglob("*.astro"):
        if MARQUE in f.read_text(encoding="utf-8"):
            f.unlink()
    for d in sorted((d for d in racine.rglob("*") if d.is_dir()), reverse=True):
        if not any(d.iterdir()):
            d.rmdir()
    chemins = []
    for rel, html in pages:
        if rel in ("404.html", "en/404.html") or 'content="noindex' in html:
            continue
        chemin = rel[: -len("index.html")].strip("/")          # "" (accueil), "prix", "blogue/xyz"
        dest = racine / ((chemin or "index") + ".astro")
        haut = "../" * (len(dest.relative_to(racine).parts))
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(
            "---\n" + MARQUE + "\n"
            f'import PageGeorama from "{haut}layouts/PageGeorama.astro";\n'
            f'import html from "{haut}contenu/{rel}?raw";\n'
            "export const prerender = false;\n---\n<PageGeorama html={html} />\n", encoding="utf-8")
        chemins.append("/" + chemin)
    (PROJET / "src" / "routes-pages.json").write_text(json.dumps(sorted(chemins), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return chemins


def ecrire_redirections(site: pathlib.Path):
    """Fichier à importer dans le gestionnaire de redirections de Wix au jour J : mêmes lignes que
    site/_gabarit/redirections-wix.csv (branche main), mais vers les adresses SANS barre finale."""
    lignes = (site / "_gabarit" / "redirections-wix.csv").read_text(encoding="utf-8").splitlines()
    sortie = [lignes[0]]
    for l in lignes[1:]:
        if not l.strip():
            continue
        ancienne, nouvelle = l.rsplit(",", 1)
        if not nouvelle.rstrip("/").endswith("georama.ca"):
            nouvelle = nouvelle.rstrip("/")
        sortie.append(ancienne + "," + nouvelle)
    (PROJET / "redirections-wix.csv").write_text("\n".join(sortie) + "\n", encoding="utf-8")
    return len(sortie) - 1


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    site, ecrits = construire(pathlib.Path(sys.argv[1]).resolve())
    for d in (CONTENU, PUBLIC / "img", PUBLIC / "css", PUBLIC / "js", PUBLIC / "polices", PUBLIC / "modeles", PUBLIC / "videos"):
        shutil.rmtree(d, ignore_errors=True)
    CONTENU.mkdir(parents=True)
    corpus = ""
    pages = []
    htmls = []
    for rel, f in pages_officielles(site, ecrits):
        html = adapter(f.read_text(encoding="utf-8"), rel)
        if 'content="noindex' in html and not str(rel).startswith(("lp/", "404", "panier/", "merci/", "boutique/", "en/lp/", "en/404", "en/cart/", "en/thank-you/", "en/shop/")):
            sys.exit(f"{rel} est en noindex : le mode OFFICIEL n'a pas été appliqué")
        dest = CONTENU / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(html, encoding="utf-8")
        corpus += html
        pages.append(str(rel))
        htmls.append((rel.as_posix(), html))
    n, taille, manquantes = copier_ressources(site, corpus)
    shutil.copy2(site / "llms.txt", PUBLIC / "llms.txt")
    routes = ecrire_routes(htmls)
    redirections = ecrire_redirections(site)
    print(json.dumps({"routes_au_plan_du_site": len(routes), "redirections": redirections}))
    print(json.dumps({"pages": len(pages), "images": n, "Mo_images": round(taille / 1e6, 1), "images_manquantes": manquantes[:20], "liste": pages}, ensure_ascii=False, indent=1))
    shutil.rmtree(site.parent, ignore_errors=True)


if __name__ == "__main__":
    main()
