# Georama : site officiel sur Wix Headless (migration de georama.ca)

Projet Astro géré par Wix (option A du plan « Georama : passage de georama.ca au nouveau site (maquette C) »).
Les pages viennent du générateur du dépôt (branche `main`, dossier `site/_gabarit`, mode OFFICIEL). Ce projet ne fait que :
- servir ces pages aux mêmes adresses que sur l'adresse d'essai (`src/pages/[...chemin].astro`, mises en cache) ;
- brancher Wix : « Commander » de l'outil → panier Wix → paiement hébergé par Wix (`src/scripts/georama-wix.ts`),
  page `/panier/`, page `/merci/`, Éditions de la boutique au panier, compteur Entonnoir (`src/pages/api/compteur.ts`, remplace le Velo).

Pas de carte-cadeau sur le site officiel (décision d'Anne-Marie, 18 déc. 2026) : Wix Headless n'a pas de page d'achat /gift-card.
Pas d'accessoires en vente (pas encore dans Wix Stores) : la case « Ajouter : … » des Éditions est retirée.

## Identifiants (publics, pas des secrets)
- Site migré (le « parent », georama.ca) : `6cc4ffd6-5a4b-4c0b-a31c-da167dc6820a`
- Site d'aperçu (là où va la mise en ligne tant que la migration n'est pas terminée) : `5cbdb11f-6e57-4029-9fcb-7ff4cf8656a6`
- Adresse de l'aperçu : https://headless-kdfragyudmp-cd1749-1406.wix-site-host.com/
- App de l'aperçu (wix.config.json) : `0d34a659-bb6c-4ded-8d80-0478b9db377f` ; client OAuth du parent (WIX_CLIENT_ID) : `b1e0cce3-3f9c-4468-afb4-d0fbd9564ecf`
- Migration Wix : `010d4228-5f11-4ef0-adae-468afb342d6e` (lancée le 18 déc. 2026 par Anne-Marie)

`.env.local` (non versionné) :
```
WIX_CLIENT_ID="b1e0cce3-3f9c-4468-afb4-d0fbd9564ecf"
EDITOR_MIGRATION_STATUS="ACTIVE"
EDITOR_MIGRATION_PARENT_SITE_ID="6cc4ffd6-5a4b-4c0b-a31c-da167dc6820a"
EDITOR_MIGRATION_CHILD_SITE_ID="5cbdb11f-6e57-4029-9fcb-7ff4cf8656a6"
EDITOR_MIGRATION_CHILD_APP_ID="0d34a659-bb6c-4ded-8d80-0478b9db377f"
```

## Construire
```
git clone https://github.com/georama-ca/georama-outil.git            # branche main (le générateur)
git clone -b site-wix-headless https://github.com/georama-ca/georama-outil.git georama-site
cd georama-site && npm ci
CI=1 npx -y skills@latest add wix/skills --skill wix-headless-kit --skill wix-docs --skill wix-manage --yes   # skills Wix, non versionnés
python3 outils/preparer.py ../georama-outil/site                       # pages + images dans src/contenu et public/
WIX_CLIENT_INSTANCE_ID=construction WIX_CLIENT_PUBLIC_KEY=construction WIX_CLIENT_SECRET=construction npx astro build
```
Les trois variables « construction » servent seulement à la construction (`/_wix/pages.json`) : ce sont des secrets lus
au moment de la requête par l'hébergement Wix, jamais écrits dans le build. Ne pas mettre de vraies valeurs ici.

## Adresses sans barre finale (18 déc. 2026)
L'hébergement Wix retire la barre finale (301 `/prix/` → `/prix`). La forme canonique du site officiel est donc SANS barre :
`outils/preparer.py` réécrit les liens internes, les formulaires, les adresses canoniques et les données structurées, et la route
`[...chemin].astro` sert la page sans jamais rediriger vers la forme avec barre (sinon : boucle de redirections, vue au premier aperçu).
Le fichier des redirections Wix (branche main, `site/_gabarit/redirections-wix.csv`) doit viser les adresses sans barre.

Node 24 requis (`.nvmrc`). Dans une session qui n'a que Node 22 : `npm install node@24` dans un dossier à part, puis mettre son `node_modules/.bin` en tête du PATH.

## Mettre en ligne l'aperçu (sans Wix CLI)
Il faut que la session puisse joindre Amazon S3 (`*.amazonaws.com` dans les domaines autorisés de claude.ai, réglage
pris en compte au démarrage d'une session).
1. `zip -qr build.zip .wix dist`
2. Outil Wix `UploadHeadlessWebsiteFiles` : `{ siteId: 5cbdb11f-…, prepare: true, size: <taille du zip> }`, puis les commandes `curl` renvoyées,
   puis le second appel avec `uploadKey`.
   Si le réseau de la session refuse S3 (hôte `s3-buckets-headless-templates-us-east-1.s3.us-east-1.amazonaws.com`) : déposer le zip sur
   l'ordi d'Anne-Marie (Téléchargements) et lui faire lancer `curl.exe -X PUT -H "content-type: application/zip" --data-binary "@$HOME\Downloads\build.zip" "<adresse>"`
   dans PowerShell (fait le 18 déc.), puis le second appel.
3. Tester l'aperçu (liste dans claude/georama-liens-de-test.md du projet, plus : panier, paiement, compteur).

## Le jour J (Phase 4 du plan)
`.agents/skills/wix-headless-kit/guides/migration.md`, section « Completing the migration » : Complete Migration dans Wix
(ou prepare-commit), puis mise en ligne vers le parent (wix.config.json → appId `b1e0cce3-…`, siteId `6cc4ffd6-…`).
Juste après : importer `site/_gabarit/redirections-wix.csv` (branche main, 27 redirections) dans le gestionnaire de redirections de Wix.

## Variantes de la maquette
`src/lib/variantes-maquette.json` : les 300 variantes de « Maquette Georama » (type × couleurs × cadre × format), lues le
18 déc. 2026 dans Wix Stores. À relire si une option du produit change dans Wix (l'ajout au panier refuse une variante inconnue
et propose au client d'écrire à info@georama.ca).
