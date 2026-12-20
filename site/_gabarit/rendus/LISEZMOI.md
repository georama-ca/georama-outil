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
