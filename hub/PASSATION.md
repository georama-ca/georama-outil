# Passation du hub Georama (3 déc. 2026)

À lire par la session qui reprend le hub (session Georama Production, sur le DESKTOP). La session cloud qui l'a développé du 28 nov. au 3 déc. s'arrête ici.

## Document légal : la référence du projet
https://claude.ai/artifact/NB8oYQnCX8tnAdLKDKEbtj fait foi pour l'outil client, le site, le hub, la boutique et les pubs (décision d'Anne-Marie, 30 déc. 2026). Le lire avant d'ajouter une couche, une image, une promesse de vente ou de changer un crédit, et le mettre à jour ensuite. Les phrases de crédit de l'outil sont celles des licences : ne pas les traduire ni les raccourcir.

## État en ligne
- Hub **1.27.3** (`hub/config.js`), https://outil.georama.ca/hub/
- Agent **1.13.0** (`hub/agent/agent_georama.py`, `hub/agent/version.json`). Sur le DESKTOP, l'agent était encore en 1.11.x au dernier contrôle : la 1.13 s'installe **une fois à la main** (Paramètres › Télécharger l'agent › `Installer.bat`). Ensuite, il se met à jour tout seul.
- Outil client **v4.28** (`index.html`), essai **v4.29** (`essai/index.html`).
- Journal détaillé de chaque version : `hub/LISEZMOI.md`, section « Journal des versions ».

## Règles de publication (à garder)
1. `git pull` avant de modifier. D'autres sessions publient aussi dans ce dépôt.
2. Hub : monter la version dans `hub/config.js` (version et versionDate), `hub/sw.js` (VERSION) et **tous** les `?v=` de `hub/index.html` (importmap et app.css). Tout nouveau fichier JS va dans l'importmap.
3. Tester en mode démo : localStorage `georama-hub-mode` = `demo` ; `window.__hubDemo` est alors disponible. Bureau 1366 px et cellulaire 390 px, aucune erreur console, pas de défilement horizontal. Attention : l'agent de démo (`hub/js/demo-agent.js`) réécrit son état toutes les quelques secondes.
4. Agent : monter `VERSION` dans `agent_georama.py`, puis `python hub/agent/preparer_publication.py` (régénère le zip et `version.json`), puis pousser. **Tout ce qui est poussé avec un nouveau `version.json` s'installe tout seul sur le DESKTOP en moins de 30 minutes** : le tester avant. Pour couper la mise à jour automatique : `"mise_a_jour_auto": false` dans `config.json`.
5. Les `.bat` sont en fins de ligne Windows (CRLF) : les modifier en binaire, sans convertir le fichier.

## Ce qui touche Georama Production
- **`produire_hub.py`** : la v3/v4 sur le disque a été écrite par la session cloud à partir de la v2 du 8 nov. (copie dans `hub/agent/produire_hub.py`, gardée pour mémoire, plus publiée). La fusion avec la v4.83 est de votre côté. L'agent 1.13 ne copie plus rien dans `georama-production`.
- **Options passées par l'agent** (`lancer_production`) : `--mode apercu|3mf|pdf`, `--lien`, `--numero`, `--sortie` (dossier de la commande dans OneDrive Hub-Georama), `--client`, `--gamme`, `--format base|gf4|gf6`. S'y ajoute `--cadre-json '{"mesure":true,"bordure":5,"bordureCotes":5,"bordureHautBas":5,"brim":0,"formatMm":"255.4x300.5","plaque":[265.4,310.5],"cle":"…"}'`, seulement si le cadre est mesuré **et** si `produire_hub.py` contient la chaîne « --cadre-json ». L'agent lit la dernière ligne `##RESULTAT {statut, fichiers, message, controle}`.
- **Encadrement** (`hub/js/encadrement.js`) : une seule mesure, l'ouverture vue de face (4 côtés, au pied à coulisse) ; feuillure 5 × 5 et jeu de 1 mm par défaut. La carte s'ajuste au cadre dans les deux sens, même échelle : jusqu'à 12 mm de terrain en moins, jusqu'à 4 mm en plus. La bande reste de 5 mm et la plaque ne dépasse pas 320 mm. Ne s'applique qu'aux commandes avec cadre.
- **À vérifier de votre côté** : avec `fm=LxH` sur une 10 × 12, Production doit garder la même échelle (terrain rogné ou ajouté, pas étiré). G-2026-006 (Samuel) : plaque attendue d'environ 265,4 × 310,5 mm.
- **Tranchage et vérification** (`hub/js/verifier.js`) : l'agent lit en lecture seule `commandes\georama_<numéro>\tranchage.json` (clés etat, message, sorties) et la date des `.gcode.3mf` (périmé si plus vieux que le `.3mf` du même nom). Il les relaie au hub dans `agent-maison.json` › `verif`. Le bouton « Valider et imprimer » ouvre `http://127.0.0.1:8765/verifier?fichier=<chemin encodé>`, un par plaque, seulement sur l'ordi noté « DESKTOP » (localStorage `georama-hub-desktop`). Le format de « sorties » a été deviné (texte ou objet avec fichier, chemin, gcode ou nom) : à confirmer.
- **Les `.gcode.3mf` ne sont plus copiés dans OneDrive** (environ 200 Mo chacun). Ils sont seulement signalés au hub (`tranches`), et le hub sonne quand un tranchage finit.
- **Vue « maquette dans son cadre »** : `hub/agent/rendu3mf.py` › `rendre_fichier_cadre`, moulure de 30 × 18 mm en bois pâle, blanc ou noir. L'image `<nom>-cadre.png` se fait après le rendu 3D, et la page est ajoutée au PDF client par l'agent avec pypdf et Pillow. Cocher « Cadre fait et mesuré » relance le .3mf puis le PDF.

## Laissé en suspens
- **Wix** : recopier les textes de `wix/A-FAIRE-2026-11-28.md` ; ajouter `etape2-ouverte` à ETAPES de `backend/compteur.web.js` ; partout, « Dès 549 $ » ; la phrase de Noël est périmée depuis le 2 déc.
- **Programme de référence** (Marketing › Fidélité) : l'avantage n'est pas encore choisi ; les codes AMI-… restent à créer comme coupons Wix.
- **Lien du sondage** Microsoft Forms à mettre dans les réglages de Fidélité. Le lien d'avis Google est déjà réglé.
- **H3C** : la cocher « En service » dans Paramètres › Imprimantes à son arrivée ; `Configurer.bat` pour l'état en direct.
- Le temps d'impression est réglé à **55 h par plaque** : à ajuster dans Paramètres si les mesures changent.
- **Fusion du hub avec la session « Tests client tous segments »** (branche `claude/nifty-bardeen-30e3ol`), qui attend une décision sur le grand format « Sans cadre » et Monochrome.

Bonne suite.
