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


def adapter(html: str, rel: pathlib.Path) -> str:
    # Panier : la page panier de Wix n'existe plus en headless ; /panier/ lit le panier Wix et ouvre le paiement Wix.
    html = html.replace('href="https://www.georama.ca/cart-page"', 'href="/panier/"')
    if str(rel) == "zone/index.html":
        # L'outil reste sur outil.georama.ca ; il parle à la page par postMessage.
        html = html.replace("f.src='/index.html'+location.search;", "f.src='" + OUTIL + "/index.html'+location.search;")
        html = html.replace("if(e.origin!==location.origin||", "if(e.origin!=='" + OUTIL + "'||")
        avant = re.search(r"if\(e\.data\.type==='georama-commander'\)\{.*?\n    \}\n", html, re.S)
        if not avant:
            sys.exit("zone/index.html : bloc georama-commander introuvable")
        html = html.replace(avant.group(0),
            "if(e.data.type==='georama-commander'){\n"
            "      try{f.contentWindow.postMessage({type:'georama-commande-recue'},'" + OUTIL + "')}catch(x){}\n"
            "    }\n"
            "    // Relais vers le script Wix du site (panier, compteur Entonnoir) : georama-commander, georama-etape, georama-pret…\n"
            "    if(typeof e.data.type==='string'&&/^georama-[a-z-]+$/.test(e.data.type))window.dispatchEvent(new CustomEvent(e.data.type,{detail:e.data}));\n")
    # L'hébergement Wix retire la barre finale des adresses (301 /prix/ → /prix) : liens internes, formulaires,
    # adresses canoniques et données structurées prennent la même forme, sans quoi chaque clic fait un détour.
    html = re.sub(r'((?:href|action)=")(/[^"?#]*[^"?#/])/(?=["?#])', r"\1\2", html)
    html = re.sub(r"(https://www\.georama\.ca/[A-Za-z0-9_/-]*[A-Za-z0-9_-])/(?=[\"?#<\\])", r"\1", html)
    return html


def copier_ressources(site: pathlib.Path, corpus: str):
    for d in ("css", "js", "polices"):
        shutil.copytree(site / d, PUBLIC / d, dirs_exist_ok=True)
    commun = PUBLIC / "js" / "commun.js"
    js = commun.read_text(encoding="utf-8")
    if r"/\/zone\/|" not in js:
        sys.exit("commun.js : motif des liens vers l'outil introuvable")
    commun.write_text(js.replace(r"/\/zone\/|", r"/\/zone(\/|\?|#|$)|"), encoding="utf-8")
    for d in ("css", "js"):
        for f in (site / d).glob("*"):
            corpus += f.read_text(encoding="utf-8", errors="ignore")

    def cle(nom):
        n = re.sub(r"-(boreal|sapiniere|terre|arctique)-", "-G-", nom)
        n = re.sub(r"-(\d)-(640|800|1000|1200|1600)\.", "-A-S.", n)
        return re.sub(r"-(640|800|1000|1200|1600)\.", "-S.", n)

    utilises = set(re.findall(r"img/([A-Za-z0-9_./-]+\.(?:webp|jpg|jpeg|png|svg|avif|gif))", corpus))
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


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    site, ecrits = construire(pathlib.Path(sys.argv[1]).resolve())
    for d in (CONTENU, PUBLIC / "img", PUBLIC / "css", PUBLIC / "js", PUBLIC / "polices"):
        shutil.rmtree(d, ignore_errors=True)
    CONTENU.mkdir(parents=True)
    corpus = ""
    pages = []
    for rel, f in pages_officielles(site, ecrits):
        html = adapter(f.read_text(encoding="utf-8"), rel)
        if 'content="noindex' in html and not str(rel).startswith(("lp/", "404", "panier/", "merci/")):
            sys.exit(f"{rel} est en noindex : le mode OFFICIEL n'a pas été appliqué")
        dest = CONTENU / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(html, encoding="utf-8")
        corpus += html
        pages.append(str(rel))
    n, taille, manquantes = copier_ressources(site, corpus)
    shutil.copy2(site / "llms.txt", PUBLIC / "llms.txt")
    print(json.dumps({"pages": len(pages), "images": n, "Mo_images": round(taille / 1e6, 1), "images_manquantes": manquantes[:20], "liste": pages}, ensure_ascii=False, indent=1))
    shutil.rmtree(site.parent, ignore_errors=True)


if __name__ == "__main__":
    main()
