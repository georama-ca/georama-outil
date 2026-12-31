#!/usr/bin/env python3
"""Construit les pages du nouveau site Georama à partir des gabarits.

Usage : python3 site/_gabarit/construire.py
- BASE : chemin du site. Adresse d'essai : /site/ (outil.georama.ca/site/). Le jour de la bascule : /
- Chaque page = un fichier de contenu dans _gabarit/pages/ ; l'en-tête et le pied sont ajoutés ici,
  donc ils sont identiques partout et dessinés une seule fois (pas de menu qui saute).
"""
import json, pathlib, re, html, os

ICI = pathlib.Path(__file__).resolve().parent
SITE = ICI.parent
VERSION = "0.94"
# OFFICIEL = False : adresse d'essai (outil.georama.ca/site/, noindex, maquettes A, B et C).
# OFFICIEL = True : le jour de la bascule. La maquette C devient le site (accueil C à la racine), A et B ne sont plus produites,
# BASE = "/" et les pages sont indexables. Voir site/_gabarit/BASCULE.md.
OFFICIEL = os.environ.get("GEORAMA_OFFICIEL") == "1"  # 1 = construction du site officiel (projet Wix Headless)
BASE = "/" if OFFICIEL else "/site/"
ESSAI = not OFFICIEL  # adresse d'essai : noindex partout
ACCUEIL_C = "" if OFFICIEL else "c/"
# Carte-cadeau : retirée du site officiel (décision d'Anne-Marie, 18 déc. 2026) tant qu'il n'y a pas de vente automatique
# en Wix Headless (pas de page /gift-card). <!--CC-->…<!--/CC--> : seulement avec la carte ; <!--SANS-CC-->…<!--/SANS-CC--> : seulement sans.
CARTE_CADEAU = False  # vague 1 (21 déc., 16 h 41) : retirée partout
# Accessoires de la boutique : en vente dans Wix Stores depuis le 22 déc. 2026 (site-wix-headless : src/lib/variantes-accessoires.json).
# False retirerait la case « Ajouter : … » des Éditions du site officiel.
ACCESSOIRES_EN_VENTE = True
# « Voir en 3D » des Éditions (essai du 22 déc. 2026, Lac Saint-Jean) : sur l'adresse d'essai seulement, tant qu'Anne-Marie n'a pas validé.
EDITIONS_3D = True   # approuvé par Anne-Marie le 22 déc. 2026
# Les modèles (60 Mo) ne tiennent pas dans le zip de Wix (100 Mo) : georama.ca les lit sur outil.georama.ca.
EDITIONS_GLB = "https://outil.georama.ca/site/modeles/editions/" if OFFICIEL else "/site/modeles/editions/"
# Synoptique Développement (décision d'Anne-Marie, 21 déc.) : visible sur la maquette C de l'adresse d'essai, cachée sur le site officiel
# jusqu'à nouvel ordre. <!--SYN-->…<!--/SYN--> : seulement avec Synoptique ; <!--SANS-SYN-->…<!--/SANS-SYN--> : seulement sans. Pour l'afficher : SYNOPTIQUE = True.
SYNOPTIQUE = False  # vague 1 (21 déc., 16 h 41) : plus de mention de Synoptique, même sur la maquette C


def filtre_cc(texte):
    garde, retire = ("CC", "SANS-CC") if CARTE_CADEAU else ("SANS-CC", "CC")
    texte = re.sub(r"<!--" + retire + r"-->.*?<!--/" + retire + r"-->", "", texte, flags=re.S)
    texte = texte.replace("<!--" + garde + "-->", "").replace("<!--/" + garde + "-->", "")
    garde, retire = ("SYN", "SANS-SYN") if SYNOPTIQUE else ("SANS-SYN", "SYN")
    texte = re.sub(r"<!--" + retire + r"-->.*?<!--/" + retire + r"-->", "", texte, flags=re.S)
    texte = texte.replace("<!--" + garde + "-->", "").replace("<!--/" + garde + "-->", "")
    texte = texte.replace("{EDITIONS_GLB}", EDITIONS_GLB)
    if not EDITIONS_3D:
        texte = re.sub(r' data-modele="[a-z0-9-]+"', "", texte)
    if not ACCESSOIRES_EN_VENTE:
        texte = re.sub(r'\s*<label class="ajout-acc">.*?</label>', "", texte, flags=re.S)
    return texte

WIX = "https://www.georama.ca"  # pages pas encore refaites : on pointe vers le site actuel

TYPES = json.loads((ICI / "types.json").read_text(encoding="utf-8"))


def lien_type(t):
    # Tant que les pages types ne sont pas refaites, la carte mène à l'outil avec le bon profil.
    return f"{BASE}zone/?p={t['profil']}"


def menu_types():
    return "\n".join(
        f'<li><a href="{lien_type(t)}">{t["nom"]}<small>{t["court"]}</small></a></li>' for t in TYPES
    )


ENTETE = """<a class="sauter" href="#contenu">Aller au contenu</a>
<header class="entete" id="entete">
  <div class="entete-in">
    <a class="logo" href="{BASE}" aria-label="Georama, accueil"><img src="{BASE}img/logo-georama-compact-fonce.svg?v=0.8" alt="Georama, maquette topographique" width="218" height="44"></a>
    <ul class="menu" id="menu">
      <li><button type="button" aria-haspopup="true" aria-expanded="false" id="btnTypes">Maquettes <svg class="fleche" viewBox="0 0 10 10" aria-hidden="true"><path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button>
        <ul class="sous" aria-label="Types de maquettes">
{MENU_TYPES}
        </ul></li>
      <li><a href="{WIX}/comparer-les-maquettes">Comparer</a></li>
      <li><a href="{WIX}/carte-cadeau">Carte-cadeau</a></li>
      <li class="optionnel"><a href="{WIX}/blank-2">Réalisations</a></li>
      <li class="optionnel"><a href="{WIX}/solutions">À propos</a></li>
      <li class="optionnel"><a href="{WIX}/blog">Blogue</a></li>
      <li class="optionnel"><a href="{WIX}/contact">Contact</a></li>
      <li class="seul-menu"><a href="{WIX}/cart-page">Panier</a></li>
    </ul>
    <div class="droite">
      <a class="btn btn-plein btn-petit" href="{BASE}zone/"><span class="cta-long">Créer ma maquette</span><span class="cta-court">Ma maquette</span></a>
      <a class="panier icone-panier" href="{WIX}/cart-page" aria-label="Panier"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.7a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2"/><circle cx="9.5" cy="20" r="1.3"/><circle cx="17.5" cy="20" r="1.3"/></svg></a>
      <button class="hamburger" type="button" aria-controls="menu" aria-expanded="false" aria-label="Ouvrir le menu" id="btnMenu"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
    </div>
  </div>
</header>"""

PIED = """<footer class="pied">
  <div class="enveloppe">
    <div class="pied-in">
      <div>
        <a class="logo" href="{BASE}"><img src="{BASE}img/logo-georama-compact.svg?v=0.8" alt="Georama, maquette topographique" width="188" height="38" loading="lazy"></a>
        <p>Maquettes topographiques 3D de vrais lieux du Québec, fabriquées au Lac-Saint-Jean.</p>
        <p style="margin-top:10px"><a href="mailto:info@georama.ca">info@georama.ca</a></p>
      </div>
      <div><h3>Maquettes</h3><ul>
{PIED_TYPES}
      </ul></div>
      <div><h3>Acheter</h3><ul>
        <li><a href="{BASE}zone/">Créer ma maquette</a></li>
        <li><a href="{WIX}/comparer-les-maquettes">Comparer les maquettes</a></li>
        <li><a href="{WIX}/carte-cadeau">Carte-cadeau</a></li>
        <li><a href="{WIX}/cart-page">Panier</a></li>
      </ul></div>
      <div><h3>Georama</h3><ul>
        <li><a href="{WIX}/solutions">À propos</a></li>
        <li><a href="{WIX}/blank-2">Réalisations</a></li>
        <li><a href="{WIX}/blog">Blogue</a></li>
        <li><a href="{WIX}/privacy-policy">Politique de confidentialité</a></li>
      </ul></div>
    </div>
    <div class="pied-bas"><span>© 2026 Georama</span><span>Relief : données LiDAR publiques du Québec et du Canada. Données © contributeurs OpenStreetMap, <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">openstreetmap.org/copyright</a>.</span></div>
  </div>
</footer>"""


ENTETE_B = """<a class="sauter" href="#contenu">Aller au contenu</a>
<header class="entete" id="entete">
  <div class="entete-in">
    <a class="logo" href="{BASE}b/" aria-label="Georama, accueil"><img src="{BASE}img/logo-georama-compact-fonce.svg?v=0.8" alt="Georama, maquette topographique" width="218" height="44"></a>
    <ul class="menu" id="menu">
      <li><button type="button" aria-haspopup="true" aria-expanded="false" id="btnTypes">Pour vous <svg class="fleche" viewBox="0 0 10 10" aria-hidden="true"><path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button>
        <ul class="sous" aria-label="Maquettes pour les particuliers">
{MENU_TYPES_B2C}
          <li><a href="{WIX}/carte-cadeau">Carte-cadeau<small>Pour offrir son territoire</small></a></li>
        </ul></li>
      <li><a class="porte-pro" href="{BASE}b/#organisations">Organisations</a></li>
      <li><a href="{BASE}b/#prix">Prix</a></li>
      <li class="optionnel"><a href="{WIX}/blank-2">Réalisations</a></li>
      <li class="optionnel"><a href="{WIX}/solutions">À propos</a></li>
      <li class="optionnel"><a href="{WIX}/blog">Blogue</a></li>
      <li class="seul-menu"><a href="{WIX}/cart-page">Panier</a></li>
    </ul>
    <div class="droite">
      <a class="btn btn-vert" href="{BASE}zone/"><span class="cta-long">Créer ma maquette</span><span class="cta-court">Ma maquette</span></a>
      <a class="icone icone-panier" href="{WIX}/cart-page" aria-label="Panier"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.7a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2"/><circle cx="9.5" cy="20" r="1.3"/><circle cx="17.5" cy="20" r="1.3"/></svg></a>
      <button class="icone hamburger" type="button" aria-controls="menu" aria-expanded="false" aria-label="Ouvrir le menu" id="btnMenu"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
    </div>
  </div>
</header>"""

PIED_B = """<footer class="pied">
  <div class="env">
    <div class="pied-in">
      <div>
        <a class="logo" href="{BASE}b/"><img src="{BASE}img/logo-georama-compact.svg?v=0.8" alt="Georama, maquette topographique" width="188" height="38" loading="lazy"></a>
        <p>Maquettes topographiques 3D de vrais lieux du Québec, fabriquées au Lac-Saint-Jean. Pour les particuliers et les organisations.</p>
        <p style="margin-top:10px"><a href="mailto:info@georama.ca">info@georama.ca</a></p>
      </div>
      <div><h3>Pour vous</h3><ul>
{PIED_TYPES_B2C}
        <li><a href="{WIX}/carte-cadeau">Carte-cadeau</a></li>
      </ul></div>
      <div><h3>Organisations</h3><ul>
        <li><a href="{BASE}b/#organisations">Projets sur mesure</a></li>
        <li><a href="{BASE}zone/?p=entreprise">Tester mon site en 3D</a></li>
        <li><a href="mailto:info@georama.ca?subject=Soumission%20Georama">Demander une soumission</a></li>
      </ul></div>
      <div><h3>Georama</h3><ul>
        <li><a href="{WIX}/solutions">À propos</a></li>
        <li><a href="{WIX}/blank-2">Réalisations</a></li>
        <li><a href="{WIX}/blog">Blogue</a></li>
        <li><a href="{WIX}/privacy-policy">Politique de confidentialité</a></li>
      </ul></div>
    </div>
    <div class="pied-bas"><span>© 2026 Georama</span><span>Relief : données LiDAR publiques du Québec et du Canada. Données © contributeurs OpenStreetMap, <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">openstreetmap.org/copyright</a>.</span></div>
  </div>
</footer>"""


# Maquette C (17 déc.) : B + recommandation Synoptique ; depuis le 18 déc., C est la maquette officielle (pages complètes)
ENTETE_C = """<a class="sauter" href="#contenu">Aller au contenu</a>
<header class="entete" id="entete">
  <div class="entete-in">
    <a class="logo" href="{BASE}{ACCUEIL_C}" aria-label="Georama, accueil"><img src="{BASE}img/logo-georama-compact-fonce.svg?v=0.8" alt="Georama, maquette topographique" width="218" height="44"></a>
    <ul class="menu" id="menu">
      <li><button type="button" aria-haspopup="true" aria-expanded="false" id="btnTypes">Particuliers <svg class="fleche" viewBox="0 0 10 10" aria-hidden="true"><path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button>
        <ul class="sous" aria-label="Maquettes pour les particuliers">
{MENU_TYPES_C}
<!--CC-->          <li><a href="{BASE}carte-cadeau/">Carte-cadeau<small>Pour offrir son coin de pays</small></a></li>
<!--/CC-->        </ul></li>
      <li><button type="button" class="porte-pro" aria-haspopup="true" aria-expanded="false" id="btnOrg">Organisations <svg class="fleche" viewBox="0 0 10 10" aria-hidden="true"><path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button>
        <ul class="sous" aria-label="Maquettes pour les organisations">
          <li><a href="{BASE}organisations/">Maquettes pour organisations<small>Les trois offres, de la maquette au projet</small></a></li>
{MENU_SECTEURS_C}
<!--SYN-->          <li class="sous-synoptique"><a href="{BASE}synoptique/" data-suivi="menu-synoptique">Synoptique Développement<small>Services-conseils : portrait, concertation et plan d'action</small></a></li><!--/SYN-->
        </ul></li>
      <li><a href="{BASE}boutique/">Boutique</a></li>
      <li><a href="{BASE}prix/">Prix</a></li>
      <li class="optionnel"><a href="{BASE}realisations/">Réalisations</a></li>
      <li class="optionnel"><a href="{BASE}blogue/">Blogue</a></li>
      <li class="seul-menu"><a href="{BASE}a-propos/">À propos</a></li>
      <li class="seul-menu"><a href="{BASE}contact/">Nous joindre</a></li>
      <li class="seul-menu"><a href="{WIX}/cart-page">Panier</a></li>
    </ul>
    <div class="droite">
      <a class="btn btn-vert" href="{BASE}zone/" data-suivi="entete-cta"><span class="cta-long">Créer ma maquette</span><span class="cta-court">Ma maquette</span><small class="cta-promo" data-promo-debut="2026-12-26T05:00:00Z" data-promo-fin="2027-01-01T05:00:00Z" hidden><b>−75 $</b> Boxing Day<i data-promo-dates> · 26 au 31 déc.</i></small></a>
      <a class="icone icone-panier" href="{WIX}/cart-page" aria-label="Panier"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.7a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2"/><circle cx="9.5" cy="20" r="1.3"/><circle cx="17.5" cy="20" r="1.3"/></svg></a>
      <button class="icone hamburger" type="button" aria-controls="menu" aria-expanded="false" aria-label="Ouvrir le menu" id="btnMenu"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
    </div>
  </div>
</header>"""

PIED_C = """<footer class="pied">
  <div class="env">
    <div class="pied-in">
      <div>
        <a class="logo" href="{BASE}{ACCUEIL_C}"><img src="{BASE}img/logo-georama-compact.svg?v=0.8" alt="Georama, maquette topographique" width="188" height="38" loading="lazy"></a>
        <p>Maquettes topographiques 3D de vrais lieux du Québec, fabriquées au Lac-Saint-Jean. Pour les particuliers et les organisations.</p>
        <p style="margin-top:10px"><a href="mailto:info@georama.ca">info@georama.ca</a> · <a href="tel:+15816838358">581 683-8358</a></p>
      </div>
      <div><h3>Particuliers</h3><ul>
{PIED_TYPES_C}
<!--CC-->        <li><a href="{BASE}carte-cadeau/">Carte-cadeau</a></li>
<!--/CC-->      </ul></div>
      <div><h3>Acheter</h3><ul>
        <li><a href="{BASE}zone/">Créer ma maquette</a></li>
        <li><a href="{BASE}prix/">Prix et comparaison</a></li>
        <li><a href="{BASE}boutique/">Boutique</a></li>
        <li><a href="{BASE}boutique/#editions">Éditions Georama</a></li>
        <li><a href="{BASE}boutique/#parrainage">Parrainage</a></li>
        <li><a href="{BASE}livraison-et-retours/">Livraison et retours</a></li>
      </ul></div>
      <div><h3>Organisations</h3><ul>
        <li><a href="{BASE}organisations/">Les 3 offres</a></li>
{PIED_SECTEURS_C}
        <li><a href="{BASE}zone/?p=entreprise">Tester mon site en 3D</a></li>
        <li><a href="{BASE}organisations/#demande">Demander une soumission</a></li>
<!--SYN-->        <li><a href="{BASE}synoptique/">Synoptique Développement</a></li><!--/SYN-->
      </ul></div>
      <div><h3>Georama</h3><ul>
        <li><a href="{BASE}a-propos/">À propos</a></li>
        <li><a href="{BASE}realisations/">Réalisations</a></li>
        <li><a href="{BASE}blogue/">Blogue</a></li>
        <li><a href="{BASE}faq/">Questions fréquentes</a></li>
        <li><a href="{BASE}contact/">Nous joindre</a></li>
        <li><a href="{BASE}politique-de-confidentialite/">Politique de confidentialité</a></li>
      </ul></div>
    </div>
    <form class="pied-infolettre form-infolettre" id="infolettre" novalidate>
      <div class="pied-infolettre-texte"><h3>Recevez les nouvelles Georama</h3><p>Nouveautés, Éditions et offres, quelques fois par année.</p></div>
      <div class="pied-infolettre-champs">
        <label class="visuellement-cache" for="infolettre-courriel">Courriel</label>
        <input id="infolettre-courriel" name="courriel" type="email" autocomplete="email" placeholder="Votre courriel" required>
        <button class="btn btn-vert" type="submit">Je m'inscris</button>
      </div>
      <label class="pied-infolettre-accord"><input type="checkbox" name="accord" required> Oui, je veux recevoir les nouvelles et les offres de Georama par courriel. Désabonnement en un clic, en tout temps.</label>
      <p class="pied-infolettre-msg" role="status" aria-live="polite"></p>
    </form>
    <div class="pied-bas"><span class="pied-mere">© 2026 Georama<!--SYN--> · Georama est une société <a href="{BASE}synoptique/">Synoptique Développement</a><!--/SYN--></span><span>Relief : données LiDAR publiques du Québec et du Canada. Données © contributeurs OpenStreetMap, <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">openstreetmap.org/copyright</a>.</span></div>
  </div>
</footer>"""

# Pages d'atterrissage de campagne : aucun menu, une seule action
ENTETE_LP = """<header class="entete entete-lp" id="entete">
  <div class="entete-in">
    <a class="logo" href="{BASE}{ACCUEIL_C}" aria-label="Georama, accueil"><img src="{BASE}img/logo-georama-compact-fonce.svg?v=0.8" alt="Georama, maquette topographique" width="218" height="44"></a>
    <div class="droite"><a class="btn btn-vert" href="{BASE}zone/" data-suivi="lp-entete-cta"><span class="cta-long">Créer ma maquette</span><span class="cta-court">Ma maquette</span></a></div>
  </div>
</header>"""
PIED_LP = """<footer class="pied pied-lp"><div class="env"><div class="pied-bas"><span>© 2026 Georama · Fabriquée au Lac-Saint-Jean · <a href="mailto:info@georama.ca">info@georama.ca</a></span><span><a href="{BASE}livraison-et-retours/">Livraison et retours</a> · <a href="{BASE}politique-de-confidentialite/">Confidentialité</a></span></div></div></footer>"""

SCRIPT = """<script>
/* Menu cellulaire et menus déroulants (Particuliers, Organisations) au clavier ou au toucher. L'en-tête s'affiche sans ce script. */
(function(){
  var e=document.getElementById('entete'),b=document.getElementById('btnMenu');if(!e||!b)return;
  var ts=[].slice.call(e.querySelectorAll('.menu>li>button[aria-haspopup]'));
  function fermer(sauf){ts.forEach(function(t){if(t!==sauf){t.parentNode.classList.remove('ouvert');t.setAttribute('aria-expanded','false')}})}
  b.addEventListener('click',function(){var o=e.classList.toggle('menu-ouvert');b.setAttribute('aria-expanded',o);b.setAttribute('aria-label',o?'Fermer le menu':'Ouvrir le menu');document.body.classList.toggle('sans-defil',o)});
  ts.forEach(function(t){t.addEventListener('click',function(){fermer(t);var o=t.parentNode.classList.toggle('ouvert');t.setAttribute('aria-expanded',o)})});
  document.addEventListener('click',function(ev){ts.forEach(function(t){if(!t.parentNode.contains(ev.target)){t.parentNode.classList.remove('ouvert');t.setAttribute('aria-expanded','false')}})});
  document.addEventListener('keydown',function(ev){if(ev.key==='Escape'){fermer();if(document.activeElement&&e.contains(document.activeElement))document.activeElement.blur();if(e.classList.contains('menu-ouvert'))b.click()}});
})();
</script>"""


def lien_type_c(t):
    from contenu import SLUG
    return f"{BASE}{SLUG[t['id']]}/"


def page(titre, description, corps, chemin, classe_body="", scripts="", image_partage="img/heros-1600.webp", variante="a", tete_extra="", noindex=False):
    robots = '<meta name="robots" content="noindex,nofollow">' if ESSAI else ('<meta name="robots" content="noindex,follow">' if noindex else "")
    url_publique = "" if chemin == "c/index.html" else chemin.replace("index.html", "")
    canon = "https://www.georama.ca/" + url_publique
    c = variante == "c"
    tete = f"""<!doctype html>
<html lang="fr-CA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(titre)}</title>
<meta name="description" content="{html.escape(description)}">
{robots}
<link rel="canonical" href="{canon}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Georama">
<meta property="og:url" content="{canon}">
<meta property="og:title" content="{html.escape(titre)}">
<meta property="og:description" content="{html.escape(description)}">
<meta property="og:image" content="https://www.georama.ca/{image_partage}">
<meta property="og:locale" content="fr_CA">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="{"#F3F3EF" if variante in ("b", "c") else "#0D1110"}">
<link rel="icon" href="{BASE}img/symbole-georama.svg" type="image/svg+xml">
<link rel="preload" href="{BASE}polices/montserrat-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{BASE}polices/montserrat-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{BASE}css/{"b" if variante in ("b", "c") else "site"}.css?v={VERSION}">{tete_extra}
<!-- Nouveau site Georama v{VERSION}, construit par site/_gabarit/construire.py : ne pas modifier ce fichier à la main -->
</head>
<body class="{classe_body}">
"""
    import officiel
    remp = {
        "{BASE}": BASE,
        "{WIX}": WIX,
        "{ACCUEIL_C}": ACCUEIL_C,
        "{MENU_TYPES}": menu_types(),
        "{PIED_TYPES}": "\n".join(f'        <li><a href="{lien_type(t)}">{t["nom"]}</a></li>' for t in TYPES),
        "{MENU_TYPES_B2C}": "\n".join(f'          <li><a href="{lien_type(t)}">{t["nom"]}<small>{t["court"]}</small></a></li>' for t in TYPES if t["id"] != "entreprise"),
        "{PIED_TYPES_B2C}": "\n".join(f'        <li><a href="{lien_type(t)}">{t["nom"]}</a></li>' for t in TYPES if t["id"] != "entreprise"),
        "{MENU_TYPES_C}": "\n".join(f'          <li><a href="{lien_type_c(t)}">{t["nom"]}<small>{t["court"]}</small></a></li>' for t in TYPES if t["id"] != "entreprise"),
        "{PIED_TYPES_C}": "\n".join(f'        <li><a href="{lien_type_c(t)}">{t["nom"]}</a></li>' for t in TYPES if t["id"] != "entreprise"),        "{MENU_SECTEURS_C}": officiel.menu_secteurs().replace("{BASE}", BASE),
        "{PIED_SECTEURS_C}": officiel.pied_secteurs().replace("{BASE}", BASE),
    }
    def r(s):
        for k, v in remp.items():
            s = s.replace(k, v)
        return s
    if "lp-page" in classe_body:
        entete, pied_modele = ENTETE_LP, PIED_LP
    else:
        entete, pied_modele = {"b": (ENTETE_B, PIED_B), "c": (ENTETE_C, PIED_C)}.get(variante, (ENTETE, PIED))
    pied = "" if "page-outil" in classe_body else r(pied_modele)
    bascule = ""
    if ESSAI and chemin in ("index.html", "b/index.html", "c/index.html"):
        # Adresse d'essai seulement : petit sélecteur pour comparer les maquettes
        def bout(lettre, href, actif):
            st = "background:#93AA5F;color:#2A2F2B" if actif else "color:#F3F3EF"
            return f'<a href="{BASE}{href}" style="padding:7px 12px;border-radius:999px;text-decoration:none;{st}">Maquette {lettre}</a>'
        bascule = ('<nav aria-label="Comparer les maquettes" style="position:fixed;left:12px;bottom:12px;z-index:90;display:flex;gap:4px;padding:4px;'
                   'background:#0D1110;border:1px solid #4A524B;border-radius:999px;font:600 13px Montserrat,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3)">'
                   + bout("A", "", variante == "a") + bout("B", "b/", variante == "b") + bout("C", "c/", variante == "c") + '</nav>')
    ent = r(entete)
    # Tunnel B2B (v0.6) : sur les pages pour organisations, le bouton vert de l'en-tête mène à la demande, pas à l'outil des particuliers
    cta = re.compile(r'href="' + re.escape(BASE) + r'zone/"( data-suivi="entete-cta")?><span class="cta-long">Créer ma maquette</span><span class="cta-court">Ma maquette</span>')
    if chemin == "organisations/index.html":
        ent = cta.sub('href="#demande" data-suivi="entete-demande"><span class="cta-long">Demander un aperçu</span><span class="cta-court">Soumission</span>', ent)
    elif chemin.startswith("organisations/"):
        # Page d'un secteur : la demande est sur la page Organisations, avec le secteur déjà choisi
        cle = next((k for k, d in officiel.SECTEURS.items() if chemin == f"organisations/{d['slug']}/index.html"), "")
        ent = cta.sub(f'href="{BASE}organisations/?secteur={cle}#demande" data-suivi="entete-demande"><span class="cta-long">Demander un aperçu</span><span class="cta-court">Soumission</span>', ent)
    elif chemin.startswith("synoptique/"):
        ent = cta.sub('href="#contact"><span class="cta-long">Jaser d\'un projet</span><span class="cta-court">Contact</span>', ent)
    commun = f'\n<script src="{BASE}js/commun.js?v={VERSION}" defer></script>\n<script src="{BASE}js/suggestions.js?v={VERSION}" defer></script>' if c else ""
    return filtre_cc(tete + ent + "\n" + r(corps) + "\n" + pied + "\n" + bascule + SCRIPT + scripts + commun + "\n</body>\n</html>\n")


def chemin_sortie(chemin):
    """Jour de la bascule : l'accueil C devient la racine."""
    if OFFICIEL and chemin == "c/index.html":
        return "index.html"
    return chemin


def construire():
    pages = json.loads((ICI / "pages.json").read_text(encoding="utf-8"))
    for p in pages:
        if OFFICIEL and p.get("variante", "a") != "c" and p["chemin"] != "zone/index.html":
            continue
        if OFFICIEL and not SYNOPTIQUE and p["chemin"].startswith("synoptique/"):
            continue
        corps = filtre_cc((ICI / "pages" / p["source"]).read_text(encoding="utf-8"))   # avant les données structurées, tirées du texte
        if "{TYPES_ORG}" in corps:
            import officiel as O
            corps = corps.replace("{TYPES_ORG}", O.types_org())
        if "{SECTEURS_OPTIONS}" in corps:
            import contenu
            corps = corps.replace("{SECTEURS_OPTIONS}", json.dumps({k: d["option"] for k, d in contenu.SECTEURS.items()}, ensure_ascii=False))
        tete_extra = ""
        if p.get("brut"):
            corps, tete_extra = page_brute(corps)
        scripts = ""
        corps = corps.replace("{CARTES_TYPES}", cartes_types())
        corps = corps.replace("{TYPES_B2C}", types_b2c(c=p.get("variante") == "c"))
        if "{PHOTO_ANNOTEE}" in corps:
            corps = corps.replace("{PHOTO_ANNOTEE}", (ICI / "pages" / "_photo-annotee.html").read_text(encoding="utf-8"))
            scripts += "\n<script>\n" + (ICI / "pages" / "_photo-annotee.js").read_text(encoding="utf-8") + "</script>"
        if "{EDITIONS_ACCUEIL}" in corps:
            import officiel as O
            eds = json.loads((ICI / "editions.json").read_text(encoding="utf-8"))
            choix = ["lac-saint-jean", "vieux-quebec", "fjord-baie-eternite", "zec-des-martres"]
            eds = sorted([x for x in eds if x["slug"] in choix], key=lambda x: choix.index(x["slug"]))
            ok = lambda s: (SITE / "img" / "editions" / f"{s}-boreal-1-800.webp").exists()
            corps = corps.replace("{EDITIONS_ACCUEIL}", O.editions_cartes({x["seg"] for x in eds}, eds, ok).replace("Prêtes à commander", "Pas d'idée de lieu ? Pour offrir ?"))
        if "{AVIS}" in corps:
            import officiel as O
            corps = corps.replace("{AVIS}", O.avis_section())
        corps = corps.replace("{DONNEES}", donnees_structurees(p, corps))
        if p.get("script"):
            scripts += "\n<script>\n" + (ICI / "pages" / p["script"]).read_text(encoding="utf-8") + "</script>"
        ecrire(chemin_sortie(p["chemin"]), page(p["titre"], p["description"], corps, p["chemin"], p.get("body", ""), scripts, variante=p.get("variante", "a"), tete_extra=tete_extra))
    import officiel_construire
    officiel_construire.tout(page, ecrire, BASE, WIX, ESSAI, CARTE_CADEAU, SYNOPTIQUE)
    # Version anglaise (/en/) tirée des pages françaises, et bouton FR/EN
    import anglais
    vus = {}
    for c, t in PAGES_FR:
        vus[c] = t  # une page écrite deux fois : la dernière version compte
    anglais.construire(list(vus.items()), lambda c, t: ecrire(c, t, enregistrer=False), BASE, OFFICIEL)


PAGES_FR = []  # pages françaises du site (maquette C) à traduire : (chemin d'écriture, html)


def a_traduire(chemin, texte):
    if not chemin.endswith(".html") or chemin.startswith("en/") or 'http-equiv="refresh"' in texte:
        return False
    if OFFICIEL:
        return True
    return 'id="btnOrg"' in texte or "entete entete-lp" in texte or (chemin.startswith("boutique/") and chemin.count("/") == 2 and "og:url" in texte)


def ecrire(chemin, texte, enregistrer=True):
    if enregistrer and a_traduire(chemin, texte):
        PAGES_FR.append((chemin, texte))
    sortie = SITE / chemin
    sortie.parent.mkdir(parents=True, exist_ok=True)
    sortie.write_text(texte, encoding="utf-8")
    print("écrit", sortie.relative_to(SITE.parent), round(sortie.stat().st_size / 1024, 1), "Ko")


def page_brute(source):
    """Page autonome (Synoptique) mise sous le gabarit commun : on garde son style et son corps,
    on retire sa police Google (Montserrat est déjà dans le site) et on limite ses règles globales à son contenu."""
    style = re.search(r"<style>(.*?)</style>", source, re.S).group(1)
    style = style.replace("body{margin:0;background:#F3F3EF}", "")
    style = style.replace("a{color:#5E7335}a:hover{color:#2A2F2B}", ".syn a{color:#5E7335}.syn a:hover{color:#2A2F2B}")
    style = style.replace("html{scroll-behavior:smooth}", "html{scroll-behavior:smooth}\n.syn h2{scroll-margin-top:80px}")
    icone = re.search(r'<link rel="icon"[^>]*>', source)
    corps = source[source.index(">", source.index("<body")) + 1:source.rindex("</body>")]
    corps = corps.replace('href="https://outil.georama.ca/"', 'href="{BASE}zone/?p=entreprise"')
    corps = '<main id="contenu" class="syn">' + corps + "</main>"
    return corps, "\n<style>" + style + "</style>"


def donnees_structurees(p, corps):
    """Données structurées (schema.org) lues par Google et par les moteurs de réponse (ChatGPT, Perplexity, Gemini).
    La FAQ est tirée du texte même de la page : une seule source, jamais de décalage."""
    if not p.get("donnees"):
        return ""
    org = {
        "@type": "Organization", "@id": "https://www.georama.ca/#organisation", "name": "Georama",
        "url": "https://www.georama.ca/", "logo": "https://www.georama.ca/img/logo-georama-mt.svg",
        "email": "info@georama.ca",
        "description": "Maquettes topographiques 3D de vrais lieux du Québec (terres à bois, lacs, territoires de chasse, sommets, quartiers, fermes, sites d'entreprise), imprimées d'après le relief LiDAR public et fabriquées au Lac-Saint-Jean.",
        "areaServed": [{"@type": "AdministrativeArea", "name": "Québec"}, {"@type": "Country", "name": "Canada"}],
        "address": {"@type": "PostalAddress", "addressRegion": "QC", "addressCountry": "CA"},
    }
    produit = {
        "@type": "Product", "@id": "https://www.georama.ca/#maquette", "name": "Maquette topographique 3D Georama",
        "brand": {"@id": "https://www.georama.ca/#organisation"},
        "description": "Maquette imprimée en 3D (PETG) d'un lieu choisi par le client : relief, eau, forêt, chemins, bâtiments, fond des lacs ou lignes de lot. Aperçu 3D gratuit avant l'achat. Garantie de qualité 30 jours.",
        "material": "PETG",
        "offers": {"@type": "AggregateOffer", "priceCurrency": "CAD", "lowPrice": "200", "highPrice": "1475", "offerCount": "4",
                   "availability": "https://schema.org/InStock",
                   "shippingDetails": {"@type": "OfferShippingDetails", "shippingRate": {"@type": "MonetaryAmount", "value": "0", "currency": "CAD"},
                                       "shippingDestination": {"@type": "DefinedRegion", "addressCountry": "CA"}}},
    }
    if 'id="avis-clients"' in corps:
        import officiel as O
        produit.update(O.avis_ld())
    if p.get("variante") == "c" and SYNOPTIQUE:
        org["parentOrganization"] = {"@type": "Organization", "name": "Synoptique Développement", "url": "https://www.georama.ca/synoptique/",
                                     "areaServed": {"@type": "AdministrativeArea", "name": "Saguenay–Lac-Saint-Jean"}}
    if p.get("donnees") == "organisations":
        services = [
            {"@type": "Service", "name": "Maquette topographique grand format", "provider": {"@id": "https://www.georama.ca/#organisation"},
             "description": "Maquette 3D sur mesure du site d'une organisation : relief LiDAR, bâtiments, pistes, sentiers et installations. Aperçu 3D gratuit, soumission en 24 h ouvrables.",
             "offers": {"@type": "Offer", "priceCurrency": "CAD", "price": "549", "priceSpecification": {"@type": "PriceSpecification", "minPrice": "549", "priceCurrency": "CAD"}}},
            {"@type": "Service", "name": "Maquette topographique numérique", "provider": {"@id": "https://www.georama.ca/#organisation"},
             "description": "La maquette grand format et sa version numérique interactive, pour le site web ou les écrans d'accueil de l'organisation."},
            {"@type": "Service", "name": "Chantier en relief", "provider": [{"@id": "https://www.georama.ca/#organisation"}] + ([{"@type": "Organization", "name": "Synoptique Développement"}] if SYNOPTIQUE else []),
             "description": "Maquette du territoire et accompagnement" + (" Synoptique Développement" if SYNOPTIQUE else "") + " : portrait, atelier de concertation autour de la maquette, plan d'action priorisé, mise en œuvre."},
        ]
        graphe = [org] + services
        qr = re.findall(r"<details><summary>(.*?)</summary><p>(.*?)</p></details>", corps, re.S)
        if qr:
            graphe.append({"@type": "FAQPage", "mainEntity": [
                {"@type": "Question", "name": html.unescape(q), "acceptedAnswer": {"@type": "Answer", "text": html.unescape(re.sub("<[^>]+>", "", r))}} for q, r in qr]})
        return '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@graph": graphe}, ensure_ascii=False) + "</script>"
    graphe = [org, produit, {"@type": "WebSite", "@id": "https://www.georama.ca/#site", "url": "https://www.georama.ca/", "name": "Georama", "inLanguage": "fr-CA", "publisher": {"@id": "https://www.georama.ca/#organisation"}}]
    qr = re.findall(r"<details><summary>(.*?)</summary><p>(.*?)</p></details>", corps, re.S)
    if qr:
        graphe.append({"@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": html.unescape(q), "acceptedAnswer": {"@type": "Answer", "text": html.unescape(re.sub("<[^>]+>", "", r))}} for q, r in qr]})
    return '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@graph": graphe}, ensure_ascii=False) + "</script>"


def types_b2c(c=False):
    out = []
    for t in TYPES:
        if t["id"] == "entreprise":
            continue
        out.append(f"""      <a class="type" href="{lien_type_c(t) if c else lien_type(t)}">
        <img src="{BASE}img/{t['image']}-640.webp" alt="{html.escape(t['alt'])}" width="640" height="480" loading="lazy">
        <strong>{t['nom']}</strong><span>{t['court']} · {t['prix']}</span>
      </a>""")
    return "\n".join(out)


def cartes_types():
    out = []
    for t in TYPES:
        large = " large" if t.get("large") else ""
        img = t["image"]
        out.append(f"""<a class="type{large}" href="{lien_type(t)}">
  <img src="{BASE}img/{img}-640.webp" srcset="{BASE}img/{img}-640.webp 640w, {BASE}img/{img}-1000.webp 1000w" sizes="(max-width:700px) 50vw, (max-width:1200px) 33vw, 400px" alt="{html.escape(t['alt'])}" width="640" height="480" loading="lazy">
  <div class="type-corps">
    <h3>{t['nom']}</h3>
    <p>{t['promesse']}</p>
    <div class="bas"><span>{t['prix']}</span><span>Voir en 3D →</span></div>
  </div>
</a>""")
    return "\n".join(out)


if __name__ == "__main__":
    construire()
