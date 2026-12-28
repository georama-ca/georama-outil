"""Version anglaise du site (adresses /en/…), produite à partir des pages françaises déjà construites.

Principe : chaque page française du site (maquette C) est relue ; chaque texte visible (paragraphe, titre, bouton, lien…),
chaque attribut lisible (alt, title, placeholder, aria-label, descriptions) et chaque texte des scripts de la page
est cherché dans traduction-en.json (texte français exact → texte anglais). Les liens internes prennent les adresses
anglaises (SLUGS). Le français reste la source : on change le texte français, puis on ajoute sa traduction.

Un texte français sans traduction reste en français dans la page anglaise et est listé dans
_gabarit/traduction-en-manquants.json (avec la page où il paraît). Le site officiel refuse de se construire
tant que ce fichier n'est pas vide (outils/preparer.py du projet Wix).

Appelé par construire.py à la fin de la construction. Rien à lancer à la main.
"""
import html as H
import json
import pathlib
import re

ICI = pathlib.Path(__file__).resolve().parent
FICHIER = ICI / "traduction-en.json"
MANQUANTS = ICI / "traduction-en-manquants.json"
DOMAINE = "https://www.georama.ca/"

# Adresse française (relative à la racine du site, sans index.html) → adresse anglaise.
# Une adresse absente garde son chemin français sous /en/ (ex. boutique/cribbage/ → en/shop/cribbage/ par le préfixe).
SLUGS = {
    "": "en/",
    "c/": "en/",
    "zone/": "en/create/",
    "prix/": "en/pricing/",
    "boutique/": "en/shop/",
    "realisations/": "en/gallery/",
    "a-propos/": "en/about/",
    "contact/": "en/contact/",
    "faq/": "en/faq/",
    "livraison-et-retours/": "en/shipping-and-returns/",
    "politique-de-confidentialite/": "en/privacy-policy/",
    "panier/": "en/cart/",
    "merci/": "en/thank-you/",
    "carte-cadeau/": "en/gift-card/",
    "terre-a-bois/": "en/woodlot/",
    "territoire-de-chasse/": "en/hunting-territory/",
    "peche-bathymetrie/": "en/fishing-and-lake-depth/",
    "sommet-et-sentier/": "en/mountain-and-trail/",
    "ville-et-quartier/": "en/city-and-neighbourhood/",
    "ferme-et-terres-agricoles/": "en/farm-and-farmland/",
    "organisations/": "en/organizations/",
    "organisations/stations-de-ski/": "en/organizations/ski-resorts/",
    "organisations/clubs-de-golf/": "en/organizations/golf-courses/",
    "organisations/pourvoiries/": "en/organizations/outfitters/",
    "organisations/mines-et-carrieres/": "en/organizations/mines-and-quarries/",
    "organisations/barrages-et-centrales/": "en/organizations/dams-and-power-plants/",
    "organisations/attraits-touristiques/": "en/organizations/tourist-attractions/",
    "organisations/parcs/": "en/organizations/parks/",
    "organisations/mrc/": "en/organizations/regional-county-municipalities/",
    "organisations/municipalites/": "en/organizations/municipalities/",
    "organisations/enseignement/": "en/organizations/education/",
    "lp/": "en/lp/",
    "lp/terre/": "en/lp/woodlot/",
    "lp/chasse/": "en/lp/hunting/",
    "lp/peche/": "en/lp/fishing/",
    "lp/sommet/": "en/lp/mountain/",
    "lp/ville/": "en/lp/city/",
    "lp/ferme/": "en/lp/farm/",
    "lp/cadeau/": "en/lp/gift/",
    "blogue/": "en/blog/",
    "blogue/comment-creer-sa-maquette-en-5-etapes/": "en/blog/how-to-create-your-model-in-5-steps/",
    "blogue/notre-aventure-sur-un-lot-forestier/": "en/blog/our-woodlot-adventure/",
    "blogue/les-plus-beaux-reliefs-du-quebec/": "en/blog/quebecs-most-beautiful-landscapes-in-relief/",
    "blogue/isle-maligne-100-ans-site-industriel-en-relief/": "en/blog/isle-maligne-100-years-an-industrial-site-in-relief/",
    "blogue/maquette-essentiel-a-peindre-soi-meme/": "en/blog/paint-your-own-essentiel-model/",
    "blogue/maquette-pour-vendre-un-projet-immobilier/": "en/blog/using-a-model-to-sell-a-real-estate-project/",
    "blogue/les-etapes-de-conception-d-une-maquette/": "en/blog/how-a-georama-model-is-made/",
    "blogue/georama-une-nouvelle-facon-de-decouvrir-son-territoire/": "en/blog/georama-a-new-way-to-discover-your-land/",
    "synoptique/": "en/synoptique/",
    "404.html": "en/404.html",
}

INLINE = {"a", "abbr", "b", "br", "code", "em", "i", "mark", "q", "s", "small", "span", "strong", "sub", "sup", "time", "u", "wbr", "bdi"}
ATTRS = ("alt", "title", "placeholder", "aria-label", "data-alt", "data-video", "data-legende", "data-titre", "data-texte", "data-nom", "data-label")
META_TRAD = {("name", "description"), ("property", "og:title"), ("property", "og:description"), ("property", "og:image:alt"),
             ("name", "twitter:title"), ("name", "twitter:description")}
# Champs des données structurées qui ne sont jamais du texte à traduire
LD_FIXES = {"@type", "@id", "@context", "url", "image", "logo", "sameAs", "email", "telephone", "priceCurrency", "availability",
            "itemCondition", "datePublished", "dateModified", "addressCountry", "addressRegion", "postalCode", "item", "contentUrl",
            "thumbnailUrl", "embedUrl", "uploadDate", "inLanguage", "unitCode", "returnPolicyCategory", "returnFees", "returnMethod",
            "applicableCountry", "businessDays", "dayOfWeek", "price", "lowPrice", "highPrice", "minValue", "maxValue", "value",
            "ratingValue", "bestRating", "worstRating", "reviewCount", "ratingCount", "merchantReturnDays", "duration",
            "target", "query-input", "urlTemplate", "streetAddress", "addressLocality", "priceValidUntil", "validFrom", "validThrough",
            "encodingFormat", "width", "height", "gtin", "sku", "mpn", "productID", "position", "identifier", "currency"}

LETTRE = re.compile(r"[A-Za-zÀ-ÿ]")
TOKEN = re.compile(r"<!--.*?-->|<![^>]*>|<script\b[^>]*>.*?</script\s*>|<style\b[^>]*>.*?</style\s*>|</?[a-zA-Z][^>]*>|[^<]+|<", re.S)
JS_TOKEN = re.compile(r"/\*.*?\*/|'(?:[^'\\\n]|\\.)*'|\"(?:[^\"\\\n]|\\.)*\"|`(?:[^`\\]|\\.)*`|//[^\n]*", re.S)


def norm(s):
    return re.sub(r"\s+", " ", s).strip()


def a_traduire(s):
    return bool(LETTRE.search(s)) or "$" in s


class Traducteur:
    def __init__(self, base):
        self.base = base
        self.dico = json.loads(FICHIER.read_text(encoding="utf-8")) if FICHIER.exists() else {}
        self.manquants = {}  # texte → [pages]
        self.ou = ""
        self.erreurs = []
        self.slugs = sorted(SLUGS.items(), key=lambda kv: -len(kv[0]))

    # ---------- textes ----------
    def t(self, s, genre="texte"):
        cle = norm(s)
        if not cle or not a_traduire(cle):
            return s
        if cle in self.dico:
            return self.dico[cle]
        self.manquants.setdefault(cle, {"genre": genre, "pages": []})
        if self.ou not in self.manquants[cle]["pages"]:
            self.manquants[cle]["pages"].append(self.ou)
        return s

    # ---------- adresses ----------
    def chemin_en(self, chemin):
        """chemin relatif à la racine (ex. 'prix/', 'boutique/cribbage/', '') → chemin anglais, ou None si ce n'est pas une page."""
        if chemin.startswith("en/"):
            return chemin
        for fr, en in self.slugs:
            if fr == "":
                continue
            if chemin == fr or (fr.endswith("/") and chemin.startswith(fr)):
                return en + chemin[len(fr):]
        if chemin == "":
            return "en/"
        return None

    def url_en(self, url):
        """Adresse interne d'une page → son adresse anglaise ; le reste (images, styles, sites externes) ne change pas."""
        for prefixe in (DOMAINE, self.base):
            if url.startswith(prefixe):
                reste = url[len(prefixe):]
                m = re.match(r"([^?#]*)(.*)", reste, re.S)
                chemin, suite = m.group(1), m.group(2)
                if chemin and not chemin.endswith("/") and "." not in chemin.rsplit("/", 1)[-1]:
                    chemin2 = chemin + "/"
                else:
                    chemin2 = chemin
                en = self.chemin_en(chemin2)
                if en is None or (chemin and "." in chemin.rsplit("/", 1)[-1] and chemin != "404.html"):
                    return url
                if chemin2 != chemin and en.endswith("/"):
                    en = en[:-1]
                return prefixe + en + suite
        return url

    # ---------- attributs ----------
    def balise(self, tag):
        nom = re.match(r"</?([a-zA-Z0-9-]+)", tag).group(1).lower()

        def attr(m):
            a, v = m.group(1), m.group(2)
            al = a.lower()
            if al in ATTRS:
                return f'{a}="{H.escape(self.t(H.unescape(v), "attribut"), quote=True)}"' if a_traduire(v) else m.group(0)
            if al in ("href", "action", "formaction") or (al == "src" and nom == "iframe"):
                if v.startswith("mailto:") and "?" in v:
                    return f'{a}="{self.mailto(v)}"'
                return f'{a}="{self.url_en(v)}"'
            if al == "content" and nom == "meta":
                cle = re.search(r'\b(name|property)="([^"]+)"', tag)
                if cle and (cle.group(1), cle.group(2)) in META_TRAD:
                    return f'{a}="{H.escape(self.t(H.unescape(v), "meta"), quote=True)}"'
                if cle and cle.group(2) == "og:url":
                    return f'{a}="{self.url_en(v)}"'
                if cle and cle.group(2) == "og:locale":
                    return f'{a}="en_CA"'
            if al == "value" and nom in ("input", "button", "option") and re.search(r'type="(submit|button)"', tag) and a_traduire(v):
                return f'{a}="{H.escape(self.t(H.unescape(v), "attribut"), quote=True)}"'
            return m.group(0)
        return re.sub(r'([a-zA-Z_:][-a-zA-Z0-9_:.]*)="([^"]*)"', attr, tag)

    def mailto(self, v):
        adresse, q = v.split("?", 1)
        parts = []
        for p in q.split("&amp;") if "&amp;" in q else q.split("&"):
            k, _, val = p.partition("=")
            from urllib.parse import unquote, quote
            txt = unquote(val)
            parts.append(k + "=" + quote(self.t(txt, "courriel"), safe=""))
        return adresse + "?" + ("&amp;" if "&amp;" in q else "&").join(parts)

    # ---------- scripts ----------
    def json_ld(self, data, cle=None):
        if isinstance(data, dict):
            return {k: self.json_ld(v, k) for k, v in data.items()}
        if isinstance(data, list):
            return [self.json_ld(v, cle) for v in data]
        if isinstance(data, str):
            if cle in ("url", "@id", "item") or data.startswith(DOMAINE):
                return self.url_en(data)
            if cle == "inLanguage":
                return "en-CA"
            if cle in LD_FIXES or not a_traduire(data) or re.match(r"^https?://", data):
                return data
            return H.unescape(self.t(data, "donnees"))
        return data

    def js(self, code):
        def lit(m):
            s = m.group(0)
            if s.startswith(("/*", "//")):
                return s
            q, contenu = s[0], s[1:-1]
            if contenu.startswith(self.base) and self.base != "/" or contenu.startswith("/") and self.base == "/":
                nouv = self.url_en(contenu)
                if nouv != contenu:
                    return q + nouv + q
            if LETTRE.search(contenu) and (" " in contenu or re.search(r"[À-ÿ]", contenu)):
                trad = self.t(contenu, "script")
                if trad is not contenu:  # espaces de début et de fin gardés (morceaux de phrase collés dans le script)
                    trad = re.match(r"\s*", contenu).group(0) + trad.strip() + re.search(r"\s*$", contenu).group(0)
                if q != "`":
                    trad = re.sub(r"(?<!\\)" + re.escape(q), "\\" + q, trad)  # guillemet de la traduction échappé
                return q + trad + q
            return s
        return JS_TOKEN.sub(lit, code)

    # ---------- page ----------
    def page(self, fr, chemin_fr):
        self.ou = chemin_fr
        toks = [m.group(0) for m in TOKEN.finditer(fr)]
        out = []
        seg = []

        def nom_de(t):
            m = re.match(r"</?([a-zA-Z0-9-]+)", t)
            return m.group(1).lower() if m else ""

        def vider():
            if not seg:
                return
            # bords : espaces et balises en ligne non appariées restent hors du texte
            debut, fin = 0, len(seg)

            def apparie(i):
                t = seg[i]
                n = nom_de(t)
                if n in ("br", "wbr"):
                    return True
                if t.startswith("</"):
                    return any(nom_de(seg[j]) == n and not seg[j].startswith("</") for j in range(debut, i))
                return any(nom_de(seg[j]) == n and seg[j].startswith("</") for j in range(i + 1, fin))
            change = True
            while change and debut < fin:
                change = False
                if not seg[debut].startswith("<") and not seg[debut].strip():
                    debut += 1; change = True; continue
                if seg[debut].startswith("<!--") or (seg[debut].startswith("<") and not apparie(debut)):
                    debut += 1; change = True; continue
                if not seg[fin - 1].startswith("<") and not seg[fin - 1].strip():
                    fin -= 1; change = True; continue
                if seg[fin - 1].startswith("<!--") or (seg[fin - 1].startswith("<") and not apparie(fin - 1)):
                    fin -= 1; change = True; continue
            # une paire de balises qui enveloppe tout le texte reste dehors (<a href…>Prix</a> → « Prix »)
            while fin - debut >= 2 and seg[debut].startswith("<") and not seg[debut].startswith(("</", "<!--")) and seg[fin - 1].startswith("</"):
                n0, prof, ok = nom_de(seg[debut]), 0, False
                for j in range(debut, fin):
                    tj = seg[j]
                    if tj.startswith("<") and not tj.startswith("<!--") and nom_de(tj) == n0 and n0 not in ("br", "wbr"):
                        prof += -1 if tj.startswith("</") else 1
                        if prof == 0:
                            ok = j == fin - 1
                            break
                if not ok:
                    break
                debut += 1
                fin -= 1
                while debut < fin and not seg[debut].startswith("<") and not seg[debut].strip():
                    debut += 1
                while debut < fin and not seg[fin - 1].startswith("<") and not seg[fin - 1].strip():
                    fin -= 1
            avant, apres = "".join(seg[:debut]), "".join(seg[fin:])
            coeur_t = seg[debut:fin]
            texte = H.unescape(re.sub(r"<[^>]+>", "", "".join(coeur_t)))
            if coeur_t and a_traduire(texte):
                # balises intérieures → repères numérotés <1>…</1>, <2/>
                cle, reperes, pile, num = [], {}, [], 0
                for tk in coeur_t:
                    if tk.startswith("<!--"):
                        cle.append(tk)
                    elif tk.startswith("</"):
                        n = nom_de(tk)
                        k = next((i for i in range(len(pile) - 1, -1, -1) if pile[i][0] == n), None)
                        if k is None:
                            num += 1; reperes[f"</{num}>"] = tk; cle.append(f"</{num}>")
                        else:
                            _, idn = pile.pop(k); reperes[f"</{idn}>"] = tk; cle.append(f"</{idn}>")
                    elif tk.startswith("<"):
                        num += 1
                        if nom_de(tk) in ("br", "wbr") or tk.endswith("/>"):
                            reperes[f"<{num}/>"] = tk; cle.append(f"<{num}/>")
                        else:
                            pile.append((nom_de(tk), num)); reperes[f"<{num}>"] = tk; cle.append(f"<{num}>")
                    else:
                        cle.append(tk)
                brut = "".join(cle)
                g = re.match(r"\s*", brut).group(0)
                d = re.search(r"\s*$", brut).group(0)
                trad = self.t(brut, "texte")
                if trad is not brut:
                    for rp, tg in reperes.items():
                        if rp not in trad:
                            self.erreurs.append(f"{self.ou} : repère {rp} absent de la traduction de « {norm(brut)[:60]} »")
                        trad = trad.replace(rp, tg)
                    coeur = g + trad.strip() + d
                else:
                    coeur = "".join(coeur_t)
            else:
                coeur = "".join(coeur_t)
            out.append(avant + coeur + apres)
            seg.clear()

        for t in toks:
            if t.startswith("<script"):
                vider()
                ouv = t[:t.index(">") + 1]
                corps = t[len(ouv):t.rindex("</script")]
                if "application/ld+json" in ouv:
                    try:
                        d = json.loads(corps)
                        corps = json.dumps(self.json_ld(d), ensure_ascii=False).replace("</", "<\\/")
                    except ValueError:
                        pass
                elif corps.strip():
                    corps = self.js(corps)
                out.append(self.balise(ouv) + corps + "</script>")
            elif t.startswith("<!") and not t.startswith("<!--"):
                vider(); out.append(t)
            elif t.startswith("<style") or t.startswith("<!--"):
                if seg and t.startswith("<!--"):
                    seg.append(t)
                else:
                    vider(); out.append(t)
            elif t.startswith("<") and len(t) > 1:
                t2 = self.balise(t)
                if nom_de(t) in INLINE:
                    if seg or not t.startswith("</"):
                        seg.append(t2)
                    else:
                        out.append(t2)
                else:
                    vider(); out.append(t2)
            else:
                if seg or t.strip():
                    seg.append(t)
                else:
                    out.append(t)
        vider()
        en = "".join(out)
        en = en.replace('<html lang="fr-CA">', '<html lang="en-CA">', 1)
        # logo : « TOPOGRAPHIC MODEL » au lieu de « MAQUETTE TOPOGRAPHIQUE » (logo_compact.py)
        en = re.sub(r"img/logo-georama-compact(-fonce)?\.svg", lambda m: f"img/logo-georama-compact{m.group(1) or ''}-en.svg", en)
        return en


def chemin_page(sortie, base, officiel):
    """Chemin d'écriture (ex. 'c/index.html', 'prix/index.html') → chemin de page relatif ('c/', 'prix/', '404.html')."""
    if sortie.endswith("index.html"):
        return sortie[:-len("index.html")]
    return sortie


def alternates(fr_url, en_url):
    return (f'<link rel="alternate" hreflang="fr-CA" href="{fr_url}">\n'
            f'<link rel="alternate" hreflang="en-CA" href="{en_url}">\n'
            f'<link rel="alternate" hreflang="x-default" href="{fr_url}">\n')


BOUTON = '<a class="langue" href="{href}" hreflang="{hl}" lang="{hl}" title="{titre}" data-suivi="langue-{hl}">{txt}</a>'


def construire(pages, ecrire, base, officiel):
    """pages : liste de (chemin d'écriture, html français). Écrit les pages anglaises et remet dans les pages françaises
    les liens hreflang et le bouton EN."""
    tr = Traducteur(base)
    n = 0
    for sortie, fr in pages:
        cp = chemin_page(sortie, base, officiel)
        en_cp = "en/404.html" if cp == "404.html" else tr.chemin_en(cp)
        if en_cp is None:
            print("ANGLAIS : aucune adresse anglaise pour", cp)
            continue
        en_sortie = en_cp + "index.html" if en_cp.endswith("/") else en_cp
        public_fr = "" if cp in ("c/", "") else cp
        fr_url = DOMAINE + public_fr
        en_url = DOMAINE + en_cp
        en = tr.page(fr, cp)
        # canonique et hreflang
        en = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{en_url}">', en, count=1)
        noindex = 'name="robots"' in fr
        if not noindex:
            en = en.replace("</head>", alternates(fr_url, en_url) + "</head>", 1)
            fr = fr.replace("</head>", alternates(fr_url, en_url) + "</head>", 1)
        # bouton de langue (dans l'en-tête, juste avant le panier ou le bouton vert)
        lien_fr = base + public_fr
        lien_en = base + en_cp
        b_en = BOUTON.format(href=lien_en, hl="en", titre="English", txt="EN")
        b_fr = BOUTON.format(href=lien_fr, hl="fr", titre="Français", txt="FR")
        if '<div class="droite">' in fr:
            fr = fr.replace('<div class="droite">', '<div class="droite">\n      ' + b_en, 1)
            en = en.replace('<div class="droite">', '<div class="droite">\n      ' + b_fr, 1)
        # Très petits écrans : le bouton quitte l'en-tête et devient une ligne du menu (comme le panier)
        m_en = f'<li class="seul-menu menu-langue"><a href="{lien_en}" hreflang="en" lang="en">English</a></li>'
        m_fr = f'<li class="seul-menu menu-langue"><a href="{lien_fr}" hreflang="fr" lang="fr">Français</a></li>'
        fr = re.sub(r'(</ul>\s*<div class="droite">)', lambda m: m_en + "\n    " + m.group(1), fr, count=1)
        en = re.sub(r'(</ul>\s*<div class="droite">)', lambda m: m_fr + "\n    " + m.group(1), en, count=1)
        ecrire(sortie, fr)
        ecrire(en_sortie, en)
        n += 1
    manq = {k: v for k, v in sorted(tr.manquants.items(), key=lambda kv: (kv[1]["pages"][0], kv[0]))}
    MANQUANTS.write_text(json.dumps(manq, ensure_ascii=False, indent=1), encoding="utf-8")
    for e in tr.erreurs:
        print("ANGLAIS, ERREUR :", e)
    print(f"ANGLAIS : {n} pages anglaises, {len(manq)} textes non traduits (traduction-en-manquants.json)")
    return n, len(manq)
