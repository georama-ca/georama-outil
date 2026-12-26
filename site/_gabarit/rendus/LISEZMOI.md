# Rendus 3D uniformes de la boutique (17 déc. 2026)

Même fond (#F3F3EF), même lumière, même angle pour tous les objets et les Éditions.

- `vers_glb.py` : assemble les modèles de OneDrive › 08_Banque_modèles_3D › Boutique en GLB colorés (vert pin #2F4A3A, logo misty blue #688197 ; cribbage en 7 couleurs). Arguments : montages gabarit support diffuseur cribbage.
- `prod2glb.py` : convertit l'apercu3d.json d'une zone de Georama Production en GLB (terrain, socle, arbres, bâtiments, repères). `--profondeurs` colore le lac en 3 profondeurs, `--sans-textes` retire les noms.
- `rendu.html` (three.js, `npm install three@0.170.0` dans le même dossier) + `rendre.py` (Playwright) : rendu 1200 × 900 (objets) ou 1000 × 1200 (Éditions). Paramètres : m, elev, azim, marge, w, h.
- Zones des Éditions dans Production : commandes\georama_EDITION-lac-saint-jean, -vieux-quebec, -trois-rivieres, -montreal (aperçu rapide, 5 × 6 po, gamme Boréal, sans cadre).

## Maquette 3D à faire tourner dans une page (v0.24, 19 déc. 2026)
Le modèle vient de la vue « Voir en 3D » de l'outil client (pas de Production) : pistes, arbres et cadre compris.
1. Ouvrir le lien de la zone dans outil.georama.ca, puis dans la console (avant de cliquer « Voir en 3D ») :
   envelopper `v3Maillage` (garder `{r, d}` dans `window.__maille`) et `window.georamaPeindreFin` (garder `o.g.canvas` dans `window.__tex`).
2. Cliquer « Voir en 3D », attendre que les arbres soient arrivés (environ 30 s).
3. Télécharger un .bin (1 024 octets d'en-tête JSON `{n, w, hh, uK}` puis P, N, C en Float32) et le PNG de la texture.
4. `python3 rendus/vers_glb_outil.py modele.bin texture.png brut.glb`, puis `npx @gltf-transform/cli meshopt brut.glb site/modeles/<clé>.glb` (17 Mo → 2,6 Mo pour la station de ski).
5. Dans SECTEURS (contenu.py) : `"modele": "<clé>"`. L'image du secteur reste l'affiche pendant le chargement.
Afficheur : js/model-viewer.min.js (4.4.0, Apache 2.0) et js/meshopt_decoder.js (meshoptimizer, MIT), copiés dans le dépôt.

### Lot de plusieurs lieux en une seule capture (19 déc. 2026, v0.27)
Dans une seule page de l'outil : `window.postMessage({type:'georama-ouvrir', p, lat, lon, l, r, c, f:'rect', g:'boreal', cd:'aucun', vue:'3d'}, '*')` ouvre chaque lieu directement en 3D, sans recharger.
Après environ 45 s par lieu, quantifier le maillage (positions Int16 sur ± 0,8, normales Int8, couleurs Uint8 + drapeau « dessus ») et le garder en mémoire ;
à la fin, un seul téléchargement (en-tête JSON de 4 096 octets, puis les blocs), converti par `vers_glb_lot.py lot.bin dossier`, puis `gltf-transform meshopt` sur chaque fichier.
Lieux du 19 déc. (non nommés sur le site) : golf lat 48.44872 lon -71.17418 l 1.8 ; pourvoirie 47.5321, -73.5752, l 5 ; mine 45.7705, -71.9530, l 3.6 ; barrage 48.58007, -71.64270, l 1.89, r 311 ;
attrait 46.8898, -71.1485, l 1.5 ; parc 47.915, -70.495, l 5 ; MRC 47.58, -70.42, l 60 (p=pleinair, c=rlio) ; municipalité 47.4405, -70.5000, l 4.
Écartés après essai : golf du Manoir Richelieu (allées noyées dans les arbres, relief de précision réduite) ; baie Éternité (le fjord n'est pas peint en eau).


21 déc. : pourvoirie = zone de Georama Production `zone-e4d7d64a-v2` (apercu3d.json converti par `prod_vers_glb_web.py --socle "#009639" --arbres 4`, puis gltf-transform meshopt ; 609,6 × 980 mm, repères compris) ; municipalité = La Tuque, 47.4400, -72.7850, l 5, c rliozndsjwyq, capturée dans l'outil v4.38 sans cadre.
- enseignement (21 déc.) : 47.3225, -71.1472, l 5, c rliozndsjwyq, outil v4.38 sans cadre.

21 déc. (v0.53) : porte-montages de pêche v2, une seule couleur, logo gravé en creux (0,6 mm). `montages_v2.py` assemble les trois scènes depuis `porte-montages-peche-v2-1couleur.stl`, rendues avec `elev=46&marge=0.98`.

21 déc. (v0.61) : **golf découpé selon le cadastre** (lots 6304586, 2861170, 2861169, 2288995, fusionnés en une seule forme). Outil essai v4.40, profil Entreprise, `lots=…&dl=1`, cadre resserré à la main sur les lots (lat 48.44869, lon -71.17303, l 1.37, r 326), c=rlozndsjwyq, Boréal, sans cadre. Capture : v3Maillage et georamaPeindreFin enveloppés dans la console ; les sommets du dessus sont les premiers jusqu'à la première normale horizontale (88 230 ici), rouge + 2 ; uK = 1/1,2. Fichiers golf-lots.bin et golf-lots-texture.png (téléchargés depuis le navigateur de l'appli : la fenêtre « Enregistrer » demande un clic d'Anne-Marie), puis vers_glb_outil.py et gltf-transform meshopt (4,8 Mo → 0,84 Mo). Affiche prise avec model-viewer lui-même (même caméra que la page) dans Chrome sans écran.

21 déc. (v0.62) : **MRC = MRC de Charlevoix sans son TNO** (Lac-Pikauba retiré), découpée selon son territoire, faite dans **Georama Production v5.42** sur le DESKTOP (zone `TEST-SITE-MRC-CHARLEVOIX`, lien outil p=entreprise, mrc=Charlevoix, tno=0, pu=1, couches relief, lacs, rivières, routes, noms, légende + « Limites municipales et MRC » cochée ; Production cale tout seul : 55 km, nord en haut, relief jusqu'à 49 mm). Conversion : `prod_vers_glb_web.py apercu3d.json brut.glb --socle "#009639" --pas 1 --textes --texte-z 2.5 --sans-legende --couleur limites=#141614 --couleur texte=#141614`, puis meshopt (2,25 Mo). Nouveau dans le convertisseur : territoire découpé (cases 255 = hors territoire : murs et dessous suivent le contour), `--textes` (noms des municipalités), `--texte-z`, `--sans-legende`. Caméra propre à un secteur : champ `orbite` dans SECTEURS (golf, MRC).

21 déc. (v0.64) : la MRC de Charlevoix ne sortait pas bien (relief de secours à 216 m/mm, très pointu) : remplacée par la **MRC de Memphrémagog** (17 municipalités, pas de TNO), format **24 × 30 po (6 plaques)**, ruisseaux intermittents décochés (onglet Eau), zone `TEST-SITE-MRC-MEMPHREMAGOG` de Production 5.42 (50 km, 1 mm = 82 m). Conversion : `--pas 2 --textes --texte-z 1.5 --sans-legende --couleur limites=#141614 --couleur texte=#141614` (4,2 Mo).

## 22 déc. 2026 : studio local sur le DESKTOP (Chrome sans fenêtre, rien à installer)
1. `calculer_editions.py <dossier Production> [slugs]` : recalcule les commandes EDITION-… (aperçu rapide, grille fine).
2. `studio_local.py <dossier Production> <sortie> boreal,sapiniere,arctique,terre [slugs]` : 3 vues par gamme, webp 1200 et 800 (600 images en 5 min). Lumière rasante pour faire ressortir le relief.
3. `captures_outil.py <sortie> 45 [slugs]` : la vue 3D de l'outil client pour les mêmes liens, même angle, pour comparer.
Liens corrigés : b = profondeurs (pêche), d = bâtiments (ski, golf, attraits) ; plus de points de repère orange en ville, plus d'érablières rouges en forêt ; tout en 254x304.8 (l'outil ne connaît pas le format couché) ; Percé recadré (7,2 km : montagne, rocher et île Bonaventure). Percé et Vieux-Québec : images 1 et 2 inversées (meilleur angle d'abord).

## 22 déc. 2026 (v0.80) : « Voir en 3D » d'une Édition (essai, Lac Saint-Jean)
1. Prendre `commandes\georama_EDITION-<slug>\apercu3d.json` de Production (6,8 Mo ; se lit aussi dans OneDrive).
2. `python3 rendus/edition_vers_glb.py apercu3d.json brut.glb <slug>`, puis `npx @gltf-transform/cli@4.5.1 meshopt brut.glb site/modeles/editions/<slug>.glb` (environ 2 Mo).
3. `"modele3d": true` dans editions.json, puis editions.py et construire.py. Un seul modèle avec les quatre palettes (KHR_materials_variants) : la page choisit avec `variant-name`. Les textures en fichiers .png séparés (v0.80) ne se chargeaient pas en ligne dans un navigateur testé : abandonnées.
Villes : ajouter `--ville` (couleurs de MUR_VILLE_GAMMES ; bâtiments, ponts et parcs compris). v0.84 : 30 Éditions sur 38. Restent 8 fichiers de plus de 10 Mo, trop gros pour le connecteur Microsoft 365 (à prendre par le pont de l'ordi) : lac-memphremagog, lac-megantic, lac-massawippi, montreal, trois-rivieres, sherbrooke, gatineau, rimouski.
georama.ca lit les modèles sur outil.georama.ca (EDITIONS_GLB dans construire.py) : preparer.py ne les copie pas dans le zip de Wix.

22 déc. (v0.86) : **montagnes de ski** (Mont Tremblant, Mont Sainte-Anne, Le Massif, Mont Orford). Production dessine les pistes seulement en `p=entreprise` avec `s` et `d` dans c (vu sur Stoneham, Production 5.46) : leur `lien` dans editions.json est donc en entreprise, recadré sur le domaine skiable ; `perso` donne le profil de « Personnaliser » (plein air, achetable). edition_vers_glb.py connaît les pistes (blanches ; bleu vif en Arctique) et les sentiers.

23 déc. (v0.87) : **« Partager » sur les 43 articles**. `partage.py` crée les pages `/boutique/<slug>/` (aperçu Facebook et Messenger, puis renvoi vers l'article) ; le lancer directement (`python3 site/_gabarit/partage.py`) refait `img/partage/*.jpg`, à faire quand une photo Boréal change.
**Montagnes de ski** : champ `lien_en_attente` dans editions.json (4 montagnes) = l'ancien lien reste sur la page tant que les nouvelles photos et le 3D ne sont pas faits. Le retirer quand elles sont prêtes, puis editions.py, partage.py, construire.py.
**3D et vidéos des accessoires** (`rendus/accessoires/`) : pièces tirées des artefacts 3D d'Anne-Marie, `pieces.py` fait les .glb (p- = vidéo, v- = page, palettes en variantes), `film.html` + `film.py <objet>` filment la démonstration (960 × 720, 24 i/s ; `film.py <objet> ap` = planche d'aperçu). Sorties : `site/modeles/accessoires/<id>.glb` (après gltf-transform meshopt) et `site/videos/acc-<id>.mp4`, lues sur outil.georama.ca, pas dans le zip de Wix. Sur la page : `data-modele`, `data-orbite`, `data-video` de l'article. Hausser `?v=` si un fichier change.

## 23 déc. 2026 (v0.88) : les 10 villes refaites avec toutes leurs rues (Production 5.57)
`calculer_editions.py`, puis `studio_local.py` (240 photos ; Vieux-Québec : images 1 et 2 inversées après coup), `?v=9` dans editions.py.
Modèles « Voir en 3D » refaits : vieux-quebec, levis, chicoutimi, alma, rouyn-noranda (`?v=3` dans pages/boutique.html). Sans Node :
`python meshopt.py brut.glb sortie.glb` fait la même compression que `gltf-transform meshopt`, dans Chrome sans fenêtre.
**georama.ca** : les photos sont dans le site Wix ; elles y arrivent seulement à la prochaine reconstruction du site (projet site-wix-headless).
23 déc. (v0.89) : porte-montages = **un montage (harnais à doré) par paire de fentes**, jamais un seul fil qui passe partout (Anne-Marie). `film.html` refait ; `PHOTO()` dans la page donne aussi `boutique-montages-ligne-640.webp`.

## 26 déc. 2026 (v0.90) : le bleu pâle devient le Navy Blue 30604 (#0086D6)
Le filament #8CC8EC n'existe pas. `studio_local.py` remplace cette couleur dans les anciens aperçus de Production. Refaits : 132 photos Boréal (Percé et Vieux-Québec : images 1 et 2 inversées après coup), images de partage, planche de cribbage, affiches et modèles 3D des secteurs, 30 modèles 3D des Éditions (seule la palette de la texture Boréal change). Les vraies photos ne bougent pas.
