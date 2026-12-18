# Bascule de georama.ca vers le nouveau site (maquette C)

> **18 déc. 2026 : voie recommandée = migration Wix Headless (option A)**, plan complet et risques SEO dans le doc https://claude.ai/artifact/GWALWjGoWD5q2KJ6EbyoN9. Wix héberge le nouveau site sur le même compte et le même domaine : pas de DNS à changer, SEO et statistiques suivent, 301 dans le gestionnaire de redirections Wix (pas les pages de redirection générées ici), bouton « Switch back ». Le code Velo (panier avec signature, compteur Entonnoir) est à refaire en points d'accès du projet Wix. Ce qui suit décrit l'option B (hébergement hors Wix), gardée en réserve.

Préparé le 18 déc. 2026. La maquette C est le site officiel. Rien ici ne se fait sans le go d'Anne-Marie.

## Ce qui est prêt (adresse d'essai https://outil.georama.ca/site/c/)
- Toutes les pages du site Wix ont leur équivalent : accueil, 6 pages par type, organisations, Synoptique, boutique (accessoires + Éditions), prix, carte-cadeau, réalisations, à propos, contact, FAQ, livraison et retours, confidentialité, blogue (8 articles mis à jour), 404.
- Pages d'atterrissage de campagne (sans menu, noindex) : /lp/terre/, /lp/chasse/, /lp/peche/, /lp/sommet/, /lp/ville/, /lp/ferme/, /lp/cadeau/.
- Redirections des anciennes adresses Wix (pages légères avec canonique + redirection immédiate) : voir REDIRECTIONS dans contenu.py et post/<ancien-titre>/.
- sitemap.xml, robots-officiel.txt (à renommer robots.txt), llms.txt.
- js/commun.js : garde la provenance (utm, fbclid, gclid) et la recopie jusqu'à l'outil et au panier ; georamaSuivi(nom) pour les événements (data-suivi="...").

## Ce qui manque avant la bascule
1. **Caisse** : le panier, le paiement et la carte-cadeau restent chez Wix. Wix doit avoir sa propre adresse, par exemple boutique.georama.ca (domaine du site Wix ; forfait Premium déjà payé). Dans construire.py, WIX = "https://boutique.georama.ca".
2. **Bouton « Commander » de l'outil** hors de Wix : aujourd'hui, commande.js (code de la page Wix /zone) ajoute la maquette au panier. Sur le nouveau site, l'outil doit envoyer vers https://boutique.georama.ca/zone?<lien>&commander=1, et le code de cette page Wix ajoute au panier puis ouvre le panier. Petit changement dans l'outil et dans masterPage.js ou la page Zone de Wix ; tester avec les liens de georama-liens-de-test.md.
3. **Accessoires et Éditions dans Wix Stores** : créer les produits (cribbage, support, diffuseur paquet de 3, porte-montages paquet de 2, gabarit) pour que « Ajouter au panier » et la case « Ajouter : … » de la boutique fonctionnent. Les Éditions = le produit « Maquette Georama » avec le lien de l'Édition (rien de nouveau à créer).
4. **Consentement et mesure** : bannière de témoins (Usercentrics ou équivalent léger) et pixel Meta 4243861132542626 chargé seulement après consentement ; georamaSuivi l'utilise déjà s'il est là.
5. **Hébergement** : nouveau dépôt GitHub Pages (ex. georama-ca/georama-site) avec CNAME www.georama.ca, contenu de site/ construit avec OFFICIEL = True.
6. **DNS** (chez le registraire) : www → georama-ca.github.io ; racine → les 4 adresses IP de GitHub Pages ; boutique → Wix. **Ne pas toucher** aux enregistrements MX, SPF, DKIM et autodiscover de Microsoft 365.
7. **Google Search Console** : valider le domaine, soumettre sitemap.xml, surveiller les erreurs 404 la première semaine.

## Ordre le jour J (une semaine creuse de février)
1. OFFICIEL = True dans construire.py, construire, vérifier le crawl (aucun lien cassé, aucune erreur).
2. Publier le nouveau dépôt ; tester sur georama-ca.github.io.
3. Brancher boutique.georama.ca sur Wix ; achat test réel (maquette, carte-cadeau), puis remboursement.
4. Changer les DNS de www et de la racine. Attendre la propagation (quelques heures).
5. Renommer robots-officiel.txt en robots.txt ; soumettre le sitemap.
6. Changer les liens des pubs Meta vers les pages /lp/ ; repointer le code QR du salon (/organisations/).
7. Garder le site Wix (arrière-boutique) : catalogue, commandes, agent du hub, compteur Entonnoir, infolettre.

## Mesurer après
- Compteur Entonnoir (même étapes qu'avant) : outil → zone → commander → panier → paiement, par provenance.
- Avant/après sur 2 à 4 semaines : sessions → zone choisie, zone → commander, ajout d'accessoires.
