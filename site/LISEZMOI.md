# Nouveau site Georama (en construction)

Adresse d'essai : https://outil.georama.ca/site/ (noindex). Le site Wix reste en ligne et garde la caisse.

- Ne pas modifier les .html à la main : changer `_gabarit/` puis lancer `python3 site/_gabarit/construire.py`.
- `_gabarit/types.json` : les 7 types de maquettes (nom, profil de l'outil, photo, prix).
- `_gabarit/pages.json` : la liste des pages (source, adresse, titre, description).
- `img/` : photos en webp (640 et 1000 px ; 800 et 1600 pour le héros). Sources : dépôt `photos/` et OneDrive 07_Banque_Images (G-2026-006 à 011).
- Le jour de la bascule : BASE = "/" et ESSAI = False dans construire.py.
