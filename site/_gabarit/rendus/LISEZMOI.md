# Rendus 3D uniformes de la boutique (17 déc. 2026)

Même fond (#F3F3EF), même lumière, même angle pour tous les objets et les Éditions.

- `vers_glb.py` : assemble les modèles de OneDrive › 08_Banque_modèles_3D › Boutique en GLB colorés (vert pin #2F4A3A, logo misty blue #688197 ; cribbage en 7 couleurs). Arguments : montages gabarit support diffuseur cribbage.
- `prod2glb.py` : convertit l'apercu3d.json d'une zone de Georama Production en GLB (terrain, socle, arbres, bâtiments, repères). `--profondeurs` colore le lac en 3 profondeurs, `--sans-textes` retire les noms.
- `rendu.html` (three.js, `npm install three@0.170.0` dans le même dossier) + `rendre.py` (Playwright) : rendu 1200 × 900 (objets) ou 1000 × 1200 (Éditions). Paramètres : m, elev, azim, marge, w, h.
- Zones des Éditions dans Production : commandes\georama_EDITION-lac-saint-jean, -vieux-quebec, -trois-rivieres, -montreal (aperçu rapide, 5 × 6 po, gamme Boréal, sans cadre).
