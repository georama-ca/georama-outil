# Hub Georama

Le logiciel de gestion de Georama, accessible de partout : https://outil.georama.ca/hub/

Commandes et clients, production (file d'impression, fiche de production, planification de Noël, filament et AMS), marketing et prospection, finances. Pensé pour deux personnes qui travaillent chacune environ 10 heures par semaine dans Georama.

## Comment ça marche

- **Le hub** est une page web hébergée sur GitHub Pages. Il ne contient aucune donnée.
- **Les données** sont des fichiers JSON dans le OneDrive Georama (`01_Direction_et_Administration/Hub-Georama`). Chaque personne se connecte avec son compte Microsoft 365 Georama. Si vous travaillez en même temps, le hub relit OneDrive avant d'écrire et n'applique que les champs que vous avez changés : deux personnes qui changent deux champs différents de la même fiche (ou des réglages) gardent les deux changements. Un même champ changé des deux côtés : le changement le plus récent gagne.
- **L'ordi de la maison** (optionnel) : un PC toujours allumé qui fait le travail lourd (rendus 3D des .3mf, Georama Production, état de l'imprimante, commandes du site Wix). Il ne parle au hub que par le dossier OneDrive. Voir `agent/LISEZMOI.txt`.
- **Microsoft 365 est actif** (depuis la v1.1) : chaque personne se connecte avec son compte Georama. Le hub demande aussi, une seule fois par compte, `Mail.Send` (envoyer les courriels aux clients depuis le hub) et `Mail.ReadBasic` (lire seulement les en-têtes des courriels de prospection, jamais le contenu).
- **Mode démo** : bouton « Essayer en mode démo » de l'écran de connexion (ou Paramètres). Données d'exemple gardées dans ce navigateur seulement, ordi de la maison simulé. Rien n'est partagé.

## Au quotidien

- **Aujourd'hui** (Tableau de bord › onglet « Aujourd'hui ») : pour chaque personne, ce qui compte aujourd'hui : décisions de Noël, plaques à lancer ou à retirer de l'imprimante, colis à expédier (avec l'adresse et « Copier l'adresse »), courriels à envoyer, tâches du jour, compte à rebours jusqu'au dernier envoi de Noël. Le menu « Pour » choisit la personne (ou « Les deux »).
- **Noël** : réglages Paramètres › Ventes et finances : date limite des commandes (1er déc., incluse) et dernier envoi (18 déc.). Promesse : commandée au plus tard le 1er décembre = reçue pour Noël. La date annoncée au client est calculée à partir de la file d'impression (fin planifiée des plaques de la commande + 2 jours de finition) :
  - commande de Noël : « expédiée au plus tard le 18 décembre, vous la recevrez pour Noël » (récupération : « prête au plus tard le 18 décembre ») ;
  - commande reçue après le 1er déc. : date honnête « (après Noël) » et proposition d'une carte-cadeau à glisser sous le sapin ;
  - **garde-fou** : si la fin planifiée d'une commande de Noël (reçue au plus tard le 1er déc.) dépasse le dernier envoi, la confirmation ne part pas toute seule : carte « Noël : décider pour … » dans « J'ai besoin de toi », bandeau « À décider · Noël » au tableau de bord et dans Aujourd'hui. On change l'ordre de la file (ou on écrit au client), puis on envoie la confirmation à la main.
  - La date annoncée est affichée dans la fiche de commande et dans la fiche de production.
- **Adresse d'expédition** : les commandes du site arrivent avec l'adresse du client (agent 1.8). Elle est modifiable dans la commande (une adresse changée à la main n'est jamais remplacée par celle de Wix), visible à l'étape « Emballer et expédier » avec « Copier l'adresse » (format étiquette Postes Canada), et à entrer à la main pour une commande hors site.
- **Ventes Wix** : le hub compare le paiement Wix au total réellement payé de la commande (livraison une seule fois, rabais et codes promo compris). Un écart de promo n'est plus compté comme une vente « hors Wix ». Les soumissions pas encore approuvées (« À approuver ») ne comptent ni dans les ventes, ni dans le bénéfice, ni dans « À encaisser » : elles sont listées à part (Finances › « Soumissions en attente »).

## Activer Microsoft 365 (10 minutes, une seule fois ; déjà fait pour Georama)

Avec le compte administrateur de Georama :

1. Ouvrir https://entra.microsoft.com
2. **Applications › Inscriptions d'applications › Nouvelle inscription**
   - Nom : `Hub Georama`
   - Types de comptes : **Comptes dans cet annuaire d'organisation uniquement** (Georama seulement)
   - URI de redirection : plateforme **Application monopage (SPA)**, adresse `https://outil.georama.ca/hub/`
   - Cliquer **Inscrire**
3. Sur la page **Vue d'ensemble**, copier :
   - **ID d'application (client)**
   - **ID de l'annuaire (locataire)**
4. **Autorisations d'API › Ajouter une autorisation › Microsoft Graph › Autorisations déléguées** : cocher `Files.ReadWrite.All`, `Mail.Send` et `Mail.ReadBasic`, puis **Ajouter**. (User.Read y est déjà.) Mail.Send et Mail.ReadBasic sont aussi demandées par le hub la première fois qu'on envoie un courriel ou qu'on active le suivi de la prospection. Si le bouton est offert : **Accorder un consentement d'administrateur pour Georama**.
5. Optionnel, pour limiter l'accès à vous deux : **Applications d'entreprise › Hub Georama › Propriétés › Affectation requise = Oui**, puis **Utilisateurs et groupes › Ajouter** les deux comptes.
6. Envoyer les deux identifiants à Claude (il les met dans `config.js` : ils marcheront sur tous les appareils). En attendant, ils peuvent être collés dans **Paramètres** du hub, sur chaque appareil.

Les identifiants ne sont pas des secrets. Aucun mot de passe ne passe par le hub : la connexion se fait sur la page de Microsoft.

### Première connexion

- **La personne qui crée le hub** choisit « Utiliser mon OneDrive » : le dossier `Hub-Georama` est créé.
- Dans OneDrive, **partager** ce dossier avec l'autre personne (peut modifier) et lui envoyer le lien.
- **L'autre personne** choisit « On m'a partagé le dossier » et colle le lien.

## Raccourcis

| Touche | Action |
|---|---|
| `Ctrl K` ou `/` | Rechercher n'importe quoi (commande, client, prospect, page) |
| `N` | Nouvelle commande |
| `T` | Démarrer ou arrêter mon chrono Georama |
| `1` à `5` | Tableau de bord, Commandes, Production, Marketing, Finances |
| `?` | Aide |
- **Fidélité** (Marketing › onglet « Fidélité ») : l'après-vente.
  - **À faire après la vente** : chaque commande livrée suit trois courriels, proposés au bon moment : « Merci et avis » (photo + avis, 7 jours après la livraison, 3 jours pour une récupération), « Sondage (amélioration) » (14 jours plus tard), « Référence (code ami) » (une fois l'avantage choisi ; plus tôt pour un client qui a donné 9-10 ou 4-5 étoiles). « Noter une réponse » garde l'avis (note, texte, source, accord de publier, photo reçue), la réponse au sondage (recommandation sur 10, ce qui a plu, à améliorer, sujets) et « Ne plus écrire ».
  - **Carte des clients** : les ventes avec un lien de zone, par segment (toutes, livrées, avec un avis, ambassadeurs).
  - **Avis et témoignages** : un avis publiable devient une publication du calendrier de contenu en un clic.
  - **Amélioration continue** : score de recommandation (NPS = % de 9-10 moins % de 0-6), sujets qui reviennent, commentaires ; « Créer une tâche » met l'amélioration dans « Prochainement ».
  - **Programme de référence** : chaque client a un code personnel stable AMI-PRÉNOM + 2 chiffres. Si ce code est créé comme coupon dans Wix (Marketing › Coupons), l'agent 1.8.1 le lit à l'achat et la référence est attribuée toute seule ; sinon « Noter une référence ». L'avantage (texte du courriel) est à décider à deux.
  - **Rachats et idées** : clients qui ont racheté, livraisons d'il y a un an (bon moment pour proposer une 2e maquette).
  - Réglages en bas de l'onglet : lien pour laisser un avis (Google ou Facebook), lien du sondage Microsoft Forms, texte de l'avantage.

## Journal des versions

### v1.35.1 (29 décembre 2026) : connexion Microsoft expirée au moment d'envoyer un courriel
- La connexion dure 24 h. La fenêtre du courriel affiche maintenant « Ta connexion Microsoft est expirée » avec un bouton « Se reconnecter »
  (avant : message AADSTS700084 en anglais). Le texte modifié est gardé et revient quand le courriel est rouvert.
- Envois automatiques : une session expirée ne compte plus comme un essai raté.

### v1.35.0 (29 décembre 2026) : fiche de production, liste des commandes à gauche
- Les commandes en cours sont dans une liste verticale à gauche, qui reste à l'écran pendant que la fiche défile (avant : cartes à faire défiler de côté).
  Chaque ligne montre le client, le numéro, le lieu, la date (ou les jours de retard), la prochaine étape, l'avancement, et « S'imprime » ou « Se tranche ».
- Groupes « Par date » (en retard, 7 jours, 3 semaines, plus tard) ou « Par étape » ; le choix est gardé sur l'appareil. Recherche par nom, numéro ou lieu.
- En-tête de fiche : client, numéro, promesse, prochaine étape (un clic y mène), avancement (remplace la carte « Avancement »), Précédente et Suivante.
- Cellulaire : la liste s'ouvre avec « Changer de commande » et se referme après le choix.

### v1.34.1 (29 décembre 2026), agent 1.21.1 : cadre à ses vraies mesures

- La vue « maquette dans son cadre » a une moulure de 30 mm de face et 18 mm d'épais (20 mm avant). Gabarit d'expédition : mêmes mesures par défaut (rebord 30, épaisseur 18).

### v1.34.0 (29 décembre 2026) : accessoires de la boutique, une seule fiche par commande
- Une commande du site avec plusieurs accessoires (gabarits de sciage, cribbage, supports…) = une seule fiche et une seule ligne dans la file.
  Avant : une fiche et une plaque de 48 h par article.
- Maquette et accessoires dans la même commande : les accessoires s'ajoutent à la fiche de la maquette, avec leur ligne dans la file.
- La fiche a une liste de pièces à cocher (un ensemble de 5 = 5 pièces). La dernière pièce cochée fait passer la commande en finition.
  Pour les gabarits : numéro du plateau dans le projet Bambu des 28 gabarits (H2C) et temps d'impression réels.
- Courriels adaptés (liste des articles au lieu de « votre maquette »), 4 étapes au lieu de 9.
- Les fiches déjà créées une par article sont réunies toutes seules dans la première, si aucun travail n'y est commencé.
- Agent 1.21.0 : lit la quantité, les options séparées et le texte personnalisé de chaque article. Le hub marche aussi avec l'agent d'avant
  (« Quantité à venir de Wix »).
- Code : `js/accessoires.js`.

### v1.33.0 (28 décembre 2026) : facture après une soumission acceptée
- « Client a accepté », puis Enregistrer : la fenêtre « Facture » s'ouvre. Paiement complet avant l'impression (pas d'acompte, décision du 28 déc.), par carte (lien Wix), virement Interac à info@georama.ca ou virement bancaire (spécimen de chèque) : les trois peuvent être offerts sur la même facture. Le PDF (Production 5.84) montre les lignes de la soumission et les modalités et conditions.
- Lien Wix : créé par l'agent 1.20, une seule utilisation, réutilisé si le montant ne change pas, fermé s'il change (`factures/liens-wix.json`). La clé API doit avoir la permission des liens de paiement (Paylinks).
- Spécimen de chèque : choisi une fois dans la fenêtre, gardé dans OneDrive (`factures/specimen-cheque.*`), ajouté en dernière page. Jamais dans ce dépôt.
- Fiche de commande : bandeau Facture (voir, envoyer, noter le paiement, facturer un solde s'il en reste un). Un seul numéro F-AAAA-NNN par commande. Nouveau modèle de courriel « Facture », PDF coché d'office.
- Un paiement par ce lien n'est pas importé comme nouvelle commande et n'est compté qu'une fois dans Finances.

### v1.32.2 (27 décembre 2026) : délais annoncés comme sur le site
- Courriel « Confirmation (site) » : expédition 3 semaines après la commande (réglage « Délai de production »), livraison 1 mois après la commande. Si la file d'impression est plus longue, les dates reculent (fin planifiée + 2 jours de finition, puis transit). Avant : la date venait de la file seulement, trop tôt quand elle est courte. Récupération : prête 3 semaines après la commande.
- « Commande reçue » et « En production » : `{date_livraison}` (même date) au lieu de la date promise du hub, qui est la date d'expédition. Commandes de Noël : rien ne change.

### v1.32.1 (26 décembre 2026) : Navy Blue au lieu du bleu pâle
- Le bleu pâle #8CC8EC n'existe pas en PETG Basic : c'est le Navy Blue 30604 (#0086D6). Gamme Boréal : eau en Navy Blue. Noms Bambu ajoutés (Navy Blue, Reflex Blue). Avec Production 5.72 et l'outil 4.53.

### v1.32.0 et agent 1.19.0 (22 décembre 2026) : soumission acceptée = commande
- Commandes › Soumissions : liste des soumissions faites dans Georama Production (agent-maison.json › `soumissions`). « Client a accepté » ouvre la commande remplie ; à l'enregistrement, travail `reprise` : Production (5.56) copie le projet sous le numéro de la commande. « Classer » : `reglages.soumissionsClassees`.
- Commande : `soumission` {dossier, numero, date, total, acompte} et `acompteRecu` (taxes incluses). Solde calculé par `soldeDe` partout (liste, finances, rapport comptable).

### v1.31.0 et agent 1.18.0 (22 décembre 2026) : lien 3D pour le client
- Production › Liens 3D : les maquettes calculées dans Georama Production, avec « Créer le lien 3D », « Copier », « Mettre à jour » (le lien reste le même) et « Retirer ». Le même bloc est dans la fiche d'une commande si Production a un projet à ce numéro.
- Page du client : `3d/` (index.html, vue.js), https://outil.georama.ca/3d/#code.clé. Le fichier est chiffré (AES-256-GCM) et la clé est seulement dans le lien, après le « # ».
- Fichiers dans la branche `maquettes-3d` (un seul commit, refait à chaque publication par Production) : ne pas la fusionner ni la modifier à la main.
- L'agent relaie les projets (`agent-maison.json` › `projets3d`) et lance `produire_hub.py --mode lien3d`. Un projet est désigné par son dossier : les numéros S-… du hub et de Production ne correspondent pas.

### Agent 1.17.0 (22 décembre 2026) : codes ami créés tout seuls
- L'agent crée dans Wix le code ami (AMI-…) de chaque nouveau client : 10 % sur une seule « Maquette Georama », une fois par personne, sans date de fin. Sans courriel, il attend la finition. Commandes payées avec un code de test : ignorées.
- `codes-ami.json` (écrit par l'agent seulement) garde les codes traités : un code supprimé dans Wix n'est pas recréé. Interrupteur : `"codes_ami_auto": false` dans config.json. En cas d'échec : message dans le hub, nouvel essai après 1 h.
- La formule du code existe à trois endroits, à changer ensemble : `codeReference` (hub/js/donnees.js), `code_ami` (agent_georama.py) et `code_ami` (Production, fiche_reception.py).
- Les coupons Wix sont lus par pages de 100. Le programme de parrainage de Wix n'est pas utilisé : il exige un compte membre et un lien.

### v1.30.3 (16 décembre 2026)
- Encadrement : avec Georama Production 5.23, une maquette ajustée à un cadre mesuré garde TOUT le territoire choisi par le client (l'échelle s'ajuste un peu, l'autre sens reçoit un peu plus de terrain). Avant, la carte était raccourcie à la même échelle et les deux bouts étaient coupés (G-2026-007 : bouts du lot manquants). Les textes de la section Encadrement le disent maintenant (« tout le territoire choisi par le client, rien de coupé (échelle × 0,972…) »).

### v1.30.2 (15 décembre 2026)
- Fiche de production : l'estimation du tranchage se base sur les vraies durées écrites par Georama Production (« Tranché en 18 min »), par plaque. Avant, l'écart entre le .3mf et le fichier tranché comptait aussi les tranchages lancés des jours plus tard : la barre annonçait 1955 min pour G-2026-014 (tranché en 18 min). Les écarts de moins de 3 min ou de plus de 3 h sont ignorés.

### Agent 1.16.1 (21 décembre 2026)
- Un travail demandé il y a plus de 45 jours n'est plus exécuté. Les résultats sont oubliés après 60 jours : un vieux travail repassait alors pour nouveau et la commande était recalculée (premiers cas possibles le 7 janvier 2027). Le hub ne change pas.

### v1.30.1 (9 décembre 2026)
- Fiche de production : l'étape « Imprimer les plaques » se coche aussi à la main. Les plaques pas encore imprimées passent à « Imprimée » (après confirmation) et la commande passe en Finition ; décocher remet les plaques marquées ainsi dans leur état d'avant et la commande en production.

### v1.30.0 (8 décembre 2026) : fiche de réception, agent 1.16.0
- Fiche de production : bandeau « Fiche de réception » sous le PDF client (Ouvrir, Télécharger, Imprimer, Refaire), et le même bandeau dans la dernière étape « Emballer et expédier », avec le rappel « Glisser la fiche de réception dans la boîte ».
- Nouveau travail `fiche` : l'agent 1.16 lance `produire_hub.py --mode fiche` (Georama Production 5.06) et recopie `Fiche_reception_<numéro>.pdf` dans le dossier de la commande. Capacité `fiche` (vraie si produire_hub.py contient `def faire_fiche`). 2 à 3 min la première fois (vue 3D depuis le .3mf), 1 s ensuite.
- Pas de fiche faite toute seule avec le .3mf : la vue 3D lit tout le .3mf pendant que Bambu tranche, ce qui a déjà fait planter le tranchage (6 déc.). Elle se fait à l'étape d'expédition.
- « Imprimer » : le PDF est chargé dans la page et la fenêtre d'impression s'ouvre ; sinon il s'ouvre dans un onglet.

### v1.29.0 (6 décembre 2026) : gabarit d'expédition, agent 1.15.0
- Fiche de production, section Georama Production : « Gabarit d'expédition » (repliée). Mesures de la boîte (intérieur) et du cadre (extérieur, épaisseur, rebord du bois) ou de la maquette sans cadre, gardées sur la commande (`gabarit`) ; par défaut, celles du dernier gabarit fait. Bouton « Produire le gabarit ».
- Agent 1.15.0 : travail `gabarit` -> `produire_hub.py --mode gabarit --gabarit-json '{"boite": [...], "objet": [...], "rebord": 28}'` (Georama Production 5.03 ; sinon message clair). Les fichiers `gabarit_<numéro>_…` arrivent dans le dossier de la commande ; ils ne sont ni rendus en 3D ni pris pour une plaque. Capacité `gabarit` dans le signal.
- Étape « Emballer et expédier » : rappel du gabarit.

### v1.28.0 (3 décembre 2026) : choix de l'imprimante (H3C), agent 1.14.0
- Fiche de production : quand plus d'une imprimante est en service (Paramètres › Imprimantes), un choix « Imprimante » apparaît à côté du format et de la gamme. Il est gardé sur la commande (`imprimante`), part avec « Aperçu rapide » et « Produire le .3mf », et avec le .3mf relancé après la mesure du cadre.
- Lancer une plaque : elle part sur l'imprimante pour laquelle son .3mf a été tranché ; si celle-ci est occupée, le hub le dit au lieu de prendre l'autre.
- Agent 1.14.0 : passe `--imprimante h2c|h3c` à `produire_hub.py`, seulement si celui-ci connaît l'option (Georama Production 4.94). Voir `CONTRAT-HUB-PRODUCTION.md` dans georama-production.
- Développement : depuis le 3 déc., le hub, l'agent et Production sont codés par une seule session Claude Code, sur le DESKTOP.

### v1.27.3 (1er décembre 2026)
- Fiche de production : la liste des fichiers de la commande (.3mf, .gcode.3mf, PDF) est repliée derrière « + Fichiers (N) ».

### v1.27.2 (1er décembre 2026)
- Temps d'impression par plaque 10 × 12 : **55 h** (50 à 60 h mesurés sur la H2C) au lieu de 37 h. L'ancienne valeur de 37 h, dans les réglages comme sur les plaques déjà créées, est remplacée automatiquement ; une plaque avec une autre durée la garde. Touche le planning, la capacité par semaine, les dates promises et le garde-fou de Noël.

### v1.27.1 (1er décembre 2026)
- Fiche de production allégée : « + Instructions » (mesure du cadre, valider et imprimer), « + Détails du calcul » (encadrement), « + Aide » (Georama Production) et « + Historique des fichiers ». On ne voit d'office que ce qui est en cours, en attente ou en erreur ; la ligne « Tranchage fait » est remplacée par « Valider et imprimer ».
- Étape 3 renommée « Trancher dans Georama Production » (se fait tout seul après le .3mf) avec le lien « Vérifier avant d'imprimer » (un par plaque en grand format, sur le DESKTOP) ; règles d'impression à jour (clé USB, plus de « Print plate » dans Bambu Studio).

### v1.27.0 (1er décembre 2026), agent 1.13.0
- **Valider et imprimer**, dans la fiche de production : ouvre dans un nouvel onglet la page « Vérifier avant d'imprimer » de Georama Production (http://127.0.0.1:8765/verifier?fichier=commandes\georama_<numéro>\georama_<numéro>.gcode.3mf ; grand format : un bouton par plaque, d'après « sorties » de tranchage.json). Contrôles, filaments, couches et « Copier sur la clé USB » sont dans cette page ; le hub ne la refait pas et n'envoie rien à l'imprimante.
- État lu par l'agent 1.13 dans commandes\georama_<numéro>\tranchage.json (lecture seule) : absent → « Pas encore tranché » ; en_cours → « Tranchage en cours » + message ; erreur / obsolete → grisé + message ; fini → actif, seulement si le .gcode.3mf existe et est plus récent que le .3mf du même nom (sinon « Périmé, à retrancher »).
- Le bouton ne s'ouvre que sur l'ordi noté « DESKTOP » (lien « Cet ordi est le DESKTOP », gardé par navigateur) ; ailleurs : « À ouvrir sur le DESKTOP ». « Ouvrir Georama Production » reste à côté.
- Case **« Vérifié, prêt à imprimer »** : date, heure, nom et fichier(s) gardés dans la commande ; elle se décoche d'elle-même si un .gcode.3mf change ensuite.
- Tranchage estimé à environ 15 min par plaque ; message de Production affiché pendant le tranchage.
- Agent 1.13 : ne copie plus rien dans Georama Production (ni à l'installation, ni à la mise à jour automatique) ; produire_hub.py et les deux fichiers du bouton de Production ne sont plus dans le zip (la copie de hub/agent/produire_hub.py reste dans le dépôt pour mémoire, non publiée) ; envoie --cadre-json seulement si le produire_hub.py de Production le connaît.

### v1.26.2 (1er décembre 2026), agent 1.12.0
- **L'agent se met à jour tout seul** (à partir de la 1.12 ; la 1.12 elle-même s'installe une dernière fois à la main). Toutes les 30 minutes, quand il ne travaille pas et qu'aucun travail n'attend, il lit hub/agent/version.json sur outil.georama.ca ; si la version est plus récente, il télécharge le zip, vérifie le SHA-256 et le code Python, remplace ses fichiers (config.json gardé, ancienne version dans version-precedente), copie le pont dans Georama Production, ajoute les modules Python de version.json et redémarre. Désactiver : « mise_a_jour_auto »: false dans config.json.
- **Publier une nouvelle version de l'agent** : monter VERSION dans agent_georama.py, puis `python hub/agent/preparer_publication.py` (zip et version.json), puis pousser sur main. Attention : tout ce qui est poussé dans hub/agent avec version.json arrive sur l'ordi de la maison dans la demi-heure.

### v1.26.1 (1er décembre 2026), agent 1.11.1
- Fichier tranché : Georama Production tranche tout seul et le copie sur la clé USB depuis sa propre page. L'agent ne copie plus le .gcode.3mf (~200 Mo) dans OneDrive ni n'en fait de rendu : il le signale seulement (dossiers de Production, sous-dossiers compris, et dossiers du hub). La fiche affiche « Fichier tranché prêt » (nom, taille, quand) avec le bouton « Copier sur la clé USB », qui ouvre Georama Production sur la commande. La notification de fin de tranchage y mène aussi.

### v1.26.0 (1er décembre 2026), agent 1.11.0
- **Vue « maquette dans son cadre » pour les clients avec cadre.** Après le rendu 3D habituel d'un .3mf, l'agent fait une 2e image : la maquette dans un cadre à onglets (moulure de 30 × 20 mm, feuillure 5 × 5, jeu de la fiche), dans la couleur de la commande (bois pâle à l'huile d'abrasin, blanc, noir ; cd= du lien ou texte de la commande ; grand format : bois). Fichier <nom>-cadre.png dans le dossier de la commande (galerie de la fiche).
- **Page ajoutée au PDF client** : « Votre maquette dans son cadre » avec cette image (une seule fois par PDF). Cocher « Cadre fait et mesuré » relance le .3mf puis le PDF. Demande pypdf et Pillow (installés par Installer.bat).
- **Fichier tranché dans la fiche** : l'agent copie aussi les .gcode.3mf rangés dans les sous-dossiers de la commande dans Georama Production. La fiche affiche « Fichier tranché prêt » (voir v1.26.1) ; sinon, l'état du tranchage donné par Georama Production (/api/tranchage) quand il parle de la commande.

### v1.25.1 (1er décembre 2026), agent 1.10.1
- Ordi de la maison « Occupé » (et non « Hors ligne ») quand il se tait pendant un travail (long rendu 3D, .3mf), jusqu'à 3 h. L'agent 1.10.1 envoie son signal à part pendant les longs travaux.

### v1.25.0 (1er décembre 2026)
- Fiche de production : **barre d'avancement** pour un travail en cours (production du .3mf, aperçu, PDF, rendu) et pour le **tranchage** qui suit le .3mf. Estimation d'après la durée des derniers travaux du même type (et, pour le tranchage, l'écart entre la fin du .3mf et le .gcode.3mf ; 25 min par défaut), mise à jour toutes les 5 s, plafonnée à 95 % tant que le fichier n'est pas prêt. Le tranchage passe à « Fait » quand l'agent 1.10 signale le .gcode.3mf.
- **Annuler** un travail en attente (ex. un .3mf demandé deux fois) : l'ordi de la maison ne le fera pas.

### v1.24.0 (1er décembre 2026), agent 1.10.0
- **Le hub sonne quand un tranchage finit.** L'agent 1.10 signale les fichiers tranchés (.gcode.3mf) des dossiers des commandes. Chaque hub ouvert joue trois notes, affiche « Tranchage fini : G-2026-0XX (client) est prêt à imprimer » et, si c'est permis, une notification Windows ; un clic ouvre la fiche. Un onglet caché vérifie chaque minute.
- Production › carte « Ordi de la maison » : « Me prévenir quand un tranchage finit » (débloque le son et demande la permission des notifications), « Tester le son », « Couper le son ». Réglage gardé par navigateur.
- Au premier passage, les fichiers déjà tranchés sont notés sans sonner.

### v1.23.2 (1er décembre 2026)
- « Comment mesurer le cadre » : au pied à coulisse (plus précis) ; règle ou ruban seulement s'il ne va pas assez loin.

### v1.23.1 (1er décembre 2026)
- Encadrement : encadré « Comment mesurer le cadre » dans la fiche (ouvert tant que les mesures manquent) : ouverture vue de face, à 5 cm des coins, moyenne de deux mesures, coins d'équerre (écart de plus de 1,5 mm : vérifier), feuillure 5 × 5 et jeu 1 mm par défaut, cocher « Cadre fait et mesuré », centrer la plaque au montage, réponse au client.

### v1.23.0 (1er décembre 2026)
- Encadrement : la carte s'ajuste au cadre dans les deux sens, à la même échelle. Cadre court : moins de terrain (jusqu'à 12 mm, alerte au-delà). Cadre un peu large : jusqu'à 4 mm de terrain de plus. La bande de 5 mm remplit alors la feuillure partout et, de face, on ne voit qu'environ la moitié du jeu (0,5 mm). Écart de moins de 0,3 mm : taille normale.

### v1.22.2 (1er décembre 2026)
- Encadrement : texte plus clair pour la maquette raccourcie (« la carte montre X mm de terrain de moins », pas un espace vide ; rappel du jeu et de la bande visible de face).

### v1.22.1 (1er décembre 2026)
- Encadrement : jeu par défaut de 1 mm confirmé ; alerte au-dessus de 1,5 mm (la bande plate peut paraître d'un seul côté si la plaque glisse ; le PETG rapetisse déjà un peu).

### v1.22.0 (1er décembre 2026), agent 1.9.1
- **Cadre plus petit que la norme : la maquette s'ajuste au cadre.** Seulement pour une commande avec cadre. La bande plate reste de 5 mm partout (un seul réglage dans Georama Production) et la maquette est raccourcie à la même échelle, le terrain rogné également des deux côtés (ex. cadre G-2026-006 : 254 × 296,6 mm au lieu de 254 × 304,8, soit 4,1 mm en moins en haut et en bas). Si le client pose la question : la maquette est ajustée à son cadre inclus. Cadre à la norme ou sans cadre : rien ne change.
- Plus de 12 mm en moins : alerte et « Pour refaire le cadre ». Cadre plus grand : la bande s'élargit (plaque limitée à 320 mm, plateau de la H2C) ; plus de 3 mm de vide : alerte.
- produire_hub.py v4 : met fm=LxH (mm) dans le lien pour ce calcul ; le message du travail dit « maquette ajustée au cadre … ». Plaques d'une seule pièce seulement (pas les grands formats).

### v1.21.0 (1er décembre 2026), agent 1.9.0
- **Le .3mf suit les mesures du cadre, tout seul.** Les mesures de la section Encadrement partent avec la demande de .3mf (et d'aperçu) : bordure côtés, bordure haut-bas, brim de 2,5 mm si la bordure est sous 2 mm. L'agent 1.9.0 les passe à produire_hub.py (v3), qui les applique à Georama Production pour ce calcul seulement (CADRE_BORDURE_MM, CADRE_SANS_BRIM, BORDURE_MM ; CADRE_BORDURE_COTES_MM et CADRE_BORDURE_HAUT_BAS_MM si Production les connaît). Le message du travail dit ce qui a été appliqué.
- Cocher « Cadre fait et mesuré » relance le .3mf avec ces mesures (une seule fois par jeu de mesures).
- Commande du site avec cadre : à l'import, aperçu et PDF seulement ; le .3mf attend les mesures du cadre.
- « Production du .3mf » sur une commande avec cadre pas mesuré : confirmation avant de produire avec la bordure par défaut.

### v1.20.4 (30 novembre 2026)
- Encadrement : tolérance. Un cadre jusqu'à 4 mm plus petit que l'ouverture visée est correct (bordure d'au moins 3 mm, au plus 1,5 mm de relief caché sous la lèvre). Au-delà : alerte et « Pour refaire le cadre ».

### v1.20.3 (30 novembre 2026)
- Encadrement : alerte quand l'ouverture est plus petite que la maquette (relief caché sous la lèvre) et ligne « Pour refaire le cadre » : ouverture visée pour une bordure de 5 mm (maquette + 1 mm de jeu, ex. 255 × 305,8 mm pour un 10 × 12 po) et de combien rallonger ou raccourcir les montants ou les traverses.

### v1.20.2 (30 novembre 2026)
- Encadrement : une seule façon de mesurer, le cadre vu de face (l'ouverture, à la règle). Option « Au fond de la feuillure » retirée ; le hub ajoute la largeur de la feuillure (5 mm par défaut) tout le tour.

### v1.20.1 (30 novembre 2026)
- Encadrement dans la liste des étapes de la fiche (« Encadrement : cadre bois pâle », entre 1 et 2, case = cadre fait et mesuré ; le compte des 9 étapes ne change pas).
- Cadre reconnu aussi quand il est écrit dans la commande Wix (article ou notes : « Cadre de bois », « Cadre blanc », « Cadre noir » ; « Sans cadre » ignoré), pas seulement par cd= dans le lien. « Retirer l'encadrement » possible si c'est une erreur.

### v1.20.0 (30 novembre 2026)
- Fiche de production : nouvelle section **Encadrement** pour les commandes avec cadre (cd = bois, blanc ou noir dans le lien, ou grand format ; « Ajouter un encadrement » pour les autres). Le cadre se fait avant : on entre ses 4 mesures vue de face (largeur en bas et en haut, hauteur à gauche et à droite), la feuillure (5 × 5 mm par défaut) et le jeu (1 mm). Le hub calcule la bordure à mettre dans Georama Production (côtés et haut-bas séparément, ou une seule valeur), la taille de la plaque, l'appui sous la lèvre, le relief caché et l'écart d'équerre, et avertit si la bordure par défaut de 5 mm n'entre pas. Mesures gardées dans la commande ; rappel à l'étape « Produire le .3mf » ; bouton « Copier le résumé ».

### v1.19.1 (30 novembre 2026)
- Lien d'avis Google de Georama réglé par défaut (https://g.page/r/CecIJPL2lHnrECE/review) : il part dans « Merci et avis ». Google est la plateforme d'avis prioritaire.

### v1.19.0 (30 novembre 2026), agent 1.8.1
- **Nouvel onglet Marketing › Fidélité** : courriels après la vente (merci et avis, sondage d'amélioration, code ami), réponses notées dans la commande, carte des clients, avis et témoignages vers le calendrier de contenu, amélioration continue (NPS, sujets, tâches), programme de référence (codes AMI-…), rachats et anniversaires.
- Nouveaux modèles de courriel « Sondage (amélioration) » et « Référence (code ami) » ; « Merci et avis » utilise le lien d'avis s'il est réglé. Variables : {lien_avis}, {lien_sondage}, {code_reference}, {paragraphe_avis}, {paragraphe_sondage}, {paragraphe_reference}.
- Agent 1.8.1 : transmet le code promo utilisé dans Wix (appliedDiscounts › coupon.code), gardé dans la commande (coupon).

### v1.18.0 (28 novembre 2026), agent 1.8.0
- **Courriel de confirmation et Noël** : la date annoncée n'est plus « reçue + 21 j + 7 j ». Elle vient de la file (fin planifiée de la commande). Commande reçue au plus tard le 1er déc. : « expédiée au plus tard le 18 décembre, vous la recevrez pour Noël ». Après le 1er déc. : date honnête « (après Noël) » et suggestion d'une carte-cadeau. Nouvelle variable {paragraphe_noel}. Date promise par défaut d'une commande de Noël : au plus tard le dernier envoi.
- **Garde-fou de Noël** : fin planifiée après le dernier envoi pour une commande de Noël : la confirmation automatique est retenue, carte « à décider » (tâches, tableau de bord, Aujourd'hui), bandeau dans la fiche et dans la fenêtre du courriel. Une commande reçue après le 1er déc. part toute seule avec une date honnête « après Noël » et la suggestion de la carte-cadeau. Date annoncée affichée dans la fiche de commande et la fiche de production.
- **Nouvel écran « Aujourd'hui »** (onglet du tableau de bord, #/aujourdhui) : par personne, imprimante (lancer, retirer), colis à expédier avec l'adresse, courriels, décisions de Noël, tâches du jour, compte à rebours jusqu'au 18 déc.
- **Adresse d'expédition** : lue dans Wix par l'agent 1.8 (shippingDestination, sinon destinataire ou facturation), enregistrée dans la commande, et ajoutée aux commandes Wix déjà importées qui n'en ont pas (jamais par-dessus une adresse entrée à la main). Champs d'adresse dans la commande (aussi pour une commande manuelle), bouton « Copier l'adresse », adresse à l'étape « Emballer et expédier ».
- **Ventes Wix** : total réellement payé de la commande (priceSummary : total, livraison, rabais, taxes) transmis par l'agent ; livraison comptée une seule fois par commande Wix ; paiement comparé à la commande entière (plus soustrait de chaque article) ; un écart de promo n'est plus une vente « hors Wix ».
- **Soumissions** : une soumission « À approuver » n'est plus une vente (ventes, bénéfice, À encaisser) ; carte « Soumissions en attente » dans Finances, mention au tableau de bord.
- « Prête à récupérer » proposé dès Finition pour une commande en récupération.
- Taxes : alerte aussi quand un seul trimestre dépasse 30 000 $ (fin du statut de petit fournisseur dès cette vente), ligne « Trimestre en cours ».
- Cellulaire : la liste des commandes devient des cartes sous 700 px (statut, total et date promise visibles) ; bouton « Donner l'autorisation d'envoyer » sur plusieurs lignes.
- Correctifs : objectif annuel au dollar près (step 1) ; « après le 18 déc.. » ; lieuPropre coupe « · Signature 10 × 12 po » ; « 9 commandes » devient « 9 ventes » (paiements Wix compris). Démo : AMS et stock en couleurs PETG Basic actuelles, liens georama.ca/zone et adresses sur les commandes d'exemple, paiement Wix avec promo.
- **Agent 1.8.0 à installer sur l'ordi de la maison** : « Arreter agent.bat », puis télécharger l'agent (Paramètres), décompresser, Installer.bat. Sans cette mise à jour, le hub marche comme avant (pas d'adresse ni de total payé ; la livraison reste comptée une seule fois).

### v1.17.3 (25 novembre 2026)
- Règles d'impression › Encadrement : deux diagrammes du cadre. Vue de dessus de la plaque (264 × 314,8 mm, bordure de 5 mm lue en direct, maquette 254 × 304,8 mm) et coupe du montage agrandie avec 7 repères numérotés (cadre, lèvre, feuillure, bordure, base et relief, languette tournante, mur).

### v1.17.2 (25 novembre 2026)
- Production › Règles d'impression : nouvelle carte « Encadrement » (réglages de cadre du 15 nov., Production 4.44) : quand la bordure s'applique, bordure de 5 mm (largeur lue en direct), aucun brim, plaque de 264 × 314,8 mm, montage option A (feuillure de 5 mm, lèvre, 4 languettes tournantes), dos sans marche, offre (sans cadre par défaut, cadre de bois +30 $), solution si les coins décollent. « À ne jamais faire » : marche imprimée au dos.

### v1.17.1 (25 novembre 2026)
- Production › Règles d'impression refait avec le style du hub (retour d'Anne-Marie : le cadre ne ressemblait pas aux autres écrans et donnait 2 barres de défilement). Plus de cadre : cartes, chiffres clés, tableaux et étiquettes du hub, une seule barre de défilement. Nouveau module js/regles-impression.js.
- Valeurs lues en direct à http://127.0.0.1:8765/api/regles. Il faut Georama Production 4.72 (il permet maintenant cette lecture depuis outil.georama.ca). Sans Production ou avec une version plus ancienne : les règles s'affichent quand même, un bandeau le dit (Démarrer, Relire).
- Onglet visible aussi au cellulaire (règles sans valeurs en direct).

### v1.17.0 (25 novembre 2026)
- Production : nouvel onglet « Règles d'impression » (après « Filament et AMS », ordinateur seulement). Il affiche la page http://127.0.0.1:8765/regles de Georama Production (4.71 et plus), qui lit ses valeurs en direct à GET /api/regles. Même zone, même calcul de taille et même message que l'onglet « Georama Production » quand Production n'est pas démarré (Démarrer, Afficher ici quand même, Ouvrir dans un onglet).
- Cadre séparé de celui de Georama Production : passer d'un onglet à l'autre ne recharge pas l'interface de Production. Bouton de rechargement des règles.

### v1.16.2 (24 novembre 2026)
- Production › Fiche de production : les cartes des commandes montrent le nom du client (une ligne, coupé avec « … » si trop long) et le lieu nettoyé (2 lignes au plus) au lieu de toute la description de l'article Wix. Cartes plus basses qu'avant.
- lieuPropre() coupe aussi la gamme et le cadre séparés par de simples espaces (« … et chalet Boréal (vert forêt, …) Sans cadre … »). Touche aussi {lieu} dans les courriels.

### v1.16.1 (23 novembre 2026)
- Reçus : « Dossier introuvable » dans une session charles@ (seul Hub-Georama lui est partagé, pas le reste du OneDrive d'info@). Le hub n'affiche plus une erreur : « Ce compte n'a pas accès au dossier des reçus : ils sont lus par le hub ouvert avec info@ », avec la dernière lecture faite par info@ (reglages.recusEtat).
- Le dossier est retrouvé par son identifiant (reglages.recusRef, noté par la session qui l'a trouvé) : si le dossier 05_Reçus_2026 est partagé avec un compte, ce compte peut aussi le lire. Recherche du chemin nom par nom sans tenir compte des accents en dernier recours.

### v1.16.0 (23 novembre 2026)
- Reçus consignés tout seuls : le hub lit le dossier `05_Finances_et_Comptabilite/05_Reçus_2026` du OneDrive Georama (sous-dossiers compris) toutes les 10 minutes. Chaque PDF devient une dépense « À vérifier » : fournisseur (Wix, Meta, Microsoft 365, Bambu Lab, Anthropic, Meshy, Postes Canada…), date, catégorie, avant taxes, TPS, TVQ, reçu joint. Le texte du PDF est lu dans le navigateur avec pdf.js 6.2.108 (vendor/pdfjs-6.2.108, licence Apache 2.0).
- Deux copies du même reçu (« … (1).pdf ») comptent une fois (clé fournisseur + numéro de facture). Un reçu déjà entré à la main (même fournisseur, même total à 1 $ près, moins de 4 mois d'écart) est relié à sa dépense au lieu d'en créer une deuxième. Une dépense supprimée n'est plus recréée (reglages.recusIgnores). Photos : ajoutées à 0 $, montant à entrer.
- Pubs Meta : les reçus Meta font foi jusqu'à la fin de la période qu'ils couvrent ; l'estimation automatique ne compte plus que les pubs dépensées après (« pas encore facturées »).
- Finances › Dépenses : étiquettes « Reçu » et « À vérifier », carte « Reçus » (bouton « Lire les reçus maintenant », réglages : dossier, lecture automatique). « Enregistrer » une dépense retire « À vérifier ».
- Module pur `js/recus-lecture.js` (testé avec node sur 29 vrais reçus : montants exacts au cent), `js/recus-auto.js`, `listerDrive()` dans store.js.

### v1.15.0 (23 novembre 2026)
- Finances : bouton « Rapport pour le comptable » (js/rapport-comptable.js). Choix de la période (depuis le début, année, mois en cours, ou du mois X au mois Y) ; ouvre une page à imprimer ou à enregistrer en PDF (format lettre) : sommaire (revenus, dépenses, bénéfice avant impôts, à encaisser), statut des taxes et seuil de 30 000 $, par mois, dépenses par catégorie, achats d'équipement, dépenses estimées ou sans facture, questions pour le comptable, détail des ventes et des dépenses (facture jointe, estimée ou à trouver).
- Questions pour le comptable proposées (forme juridique, inscription aux taxes, amortissement de l'imprimante, subvention de la MRC, cartes-cadeaux, pièces justificatives, bureau à la maison), modifiables et gardées dans reglages.json (questionsComptable).
- « Exporter tout en CSV » : ventes et dépenses de la période dans un seul fichier.

### v1.14.10 (18 novembre 2026)
- La confirmation des commandes régulières du site n'est plus envoyée toute seule : elle part après validation, avec le bouton « Confirmation (site) » de la fiche. La fiche affiche « Confirmation pas encore envoyée. Vérifie la maquette et le PDF client, puis envoie « Confirmation (site) » ci-dessous. »
- Nouveau réglage envoiConfirmationAuto (faux par défaut), case « Envoyer la confirmation toute seule » dans Paramètres › Courriels aux clients. L'ancienne clé confirmationAuto n'est plus lue. Les cartes-cadeaux ne changent pas.

### v1.14.9 (17 novembre 2026)
- **Carte-cadeau** : une carte-cadeau achetée sur le site n'entre plus dans la file d'impression. Elle devient une fiche « C-2026-001 » (statut Livrée, aucune plaque). Le hub ouvert avec info@ remplit le modèle PDF (`carte-cadeau/pdf/carte-cadeau-georama-modele.pdf`, cases Pour, De la part de, Message) et l'envoie à la personne qui a acheté : « Votre carte-cadeau Georama à imprimer ». Bouton « Envoyer la carte en PDF maintenant » ou « Renvoyer » dans la fiche. Réglage `carteCadeauAuto` (false pour arrêter l'envoi automatique).
- Le code de la carte n'est pas dans le PDF : Wix le masque toujours dans son API. Il arrive dans le courriel de carte-cadeau de Wix ; la case « Code de la carte » reste à remplir par la personne qui achète.
- **Agent 1.7.5** (à mettre à jour sur l'ordi de la maison) : marque les cartes-cadeaux dans les commandes et lit leur détail dans Wix (destinataire, expéditeur, message, 4 derniers caractères du code) dans `cartes-cadeaux.json`. Sans cette mise à jour, le PDF part quand même, avec seulement « De la part de » rempli. La clé API Wix a peut-être besoin de la permission des cartes-cadeaux.
- Remplissage du PDF dans le navigateur avec pdf-lib 1.17.1 (licence MIT, `vendor/`).

### v1.14.8 (16 novembre 2026)
- Fiche de production : bandeau « PDF client » tout en haut, avec le PDF le plus récent de la commande (Maquette_, sinon Confirmation_, Previsualisation_ ou Soumission_), sa taille et son âge, et les boutons « Ouvrir le PDF » (visionneuse OneDrive), « Télécharger » et « Refaire ». Sans PDF : « Faire le PDF client ».

### v1.14.7 (16 novembre 2026)
Georama Production dans le hub suit la taille de l'interface (70 à 110 %) : le cadre remplit toute la zone au lieu d'être réduit une 2e fois par le zoom.

### v1.14.6 (15 novembre 2026)
- Courriels aux clients : le nom de la maquette est nettoyé (lieuPropre) : plus de « Maquette Georama · », gamme, cadre, format « (25 × 30 cm) » ni lien de la description de l'article Wix. Ex. « Terre, érablière et chalet ».
- Confirmation (site) : « Votre maquette « Terre, érablière et chalet » est confirmée et sa place est réservée dans notre calendrier d'impression. » (sans « à Saint-Félicien ») ; durée d'impression sans « couche par couche » ; récupération sans « à Saint-Félicien ». Nouvelle variable {votre_maquette}.

### v1.14.5 (15 novembre 2026)
- Prospection : un courriel envoyé depuis le compte connecté (ex. charles@) vers une adresse qui n'est ni un prospect ni un client, et dont l'objet parle de maquette, 3D, relief, proposition ou Georama, crée le prospect tout seul (statut « Contacté », relance à J+7, notes « créé automatiquement »). Avant, seuls les prospects déjà dans le hub avec la bonne adresse étaient suivis : Yamachiche et Hydro-Québec passaient dans le vide. Mots-clés réglables (réglage `motsProspection`, un par ligne).
- Suivi des courriels : l'activation est gardée dans les réglages partagés, par compte. Activé une fois, il vaut sur tous les appareils de la personne (avant : par navigateur).
- Bouton « Relire 90 jours » dans Prospection, pour rattraper les envois faits avant l'activation ou avant la création du prospect.
- Les courriels sont lus du plus ancien au plus récent : la réponse d'un prospect créé par un envoi est reconnue dans la même lecture.

### v1.14.4 (13 novembre 2026)
- Taxes : Georama n'est pas inscrite à la TPS ni à la TVQ (décision du 13 nov., inscription à 30 000 $ de ventes taxables). Réglage par défaut « taxes » à faux ; libellé dans Paramètres : « Georama est inscrite à la TPS et à la TVQ ».
- Dépenses : les taxes des dépenses automatiques (Meta, abonnements) sont toujours estimées. Pas inscrite : elles ne se récupèrent pas et comptent dans le coût (Finances : « Dépenses · taxes incluses », bénéfice = ventes − dépenses taxes incluses).
- Finances › Taxes, pas inscrite : taxes payées sur les dépenses, ventes des 4 derniers trimestres civils sur 30 000 $, avertissement dès 25 000 $.

### v1.14.3 (13 novembre 2026)
- Interface réduite de 20 % : zoom de 80 % par défaut sur ordinateur (100 % au cellulaire). Paramètres › « Taille de l'interface » (70 à 110 %), réglé par appareil (localStorage georama-hub-taille). Les hauteurs plein écran (menu, Georama Production, connexion) restent pleines (variables --vh100 et --vw100).
- Agent 1.7.4 installé sur DESKTOP-9RP64TG ; il ignore aussi les copies de conflit OneDrive dans le dossier de Production et retire les anciens noms du PDF (Confirmation_Georama_<numéro>.pdf et ses copies). Georama Production 4.43 : PDF de l'interface aussi nommé Maquette_Georama_<numéro>.pdf.

### v1.14.2 (13 novembre 2026), agent 1.7.4
- Le PDF client s'appelle maintenant « Maquette_Georama_<numéro>.pdf » (le mot « Confirmation » portait à confusion). Le hub l'envoie déjà sous ce nom en pièce jointe, même si le fichier d'origine porte l'ancien nom.
- Agent 1.7.4 et pont produire_hub.py : le PDF est produit et copié dans le hub sous le nouveau nom ; l'ancien « Confirmation_Georama_<numéro>.pdf » est retiré du dossier de la commande pour qu'il n'en reste qu'un.
- Confirmation automatique : accepte les deux noms (nouveau d'abord).

### v1.14.1 (13 novembre 2026)
- Un seul PDF par commande : les copies de conflit OneDrive (ex. Confirmation_Georama_G-2026-005-DESKTOP-9RP64TG.pdf, quand Confirmation_Georama_G-2026-005.pdf existe) ne sont plus montrées ni proposées en pièce jointe, et le hub les met à la corbeille OneDrive (récupérables) dès qu'il liste le dossier de la commande.
- Courriel « Confirmation (site) » : « montre ce qui sera imprimé » (sans « exactement ») ; la date de livraison ou de récupération annoncée = date promise + 7 jours (réglage « Jours ajoutés à la date de livraison annoncée », Paramètres › Courriels aux clients). La date promise du hub ne change pas.

### v1.14.0 (13 novembre 2026)
- Confirmation automatique des commandes régulières du site (G-…, js/confirmation-auto.js) : dès que le PDF client « Confirmation_Georama_<numéro>.pdf » est dans le dossier de la commande, le hub envoie le courriel « Confirmation (site) » avec le PDF joint, par Microsoft Graph, depuis le compte d'envoi (info@georama.ca par défaut). Il faut qu'un hub soit ouvert avec ce compte (vérification toutes les 3 min). Une seule fois par commande ; commandes reçues depuis le 13 nov. seulement (réglable).
- Le courriel donne le délai avant l'entrée en production (d'après la file d'impression du hub) et la durée d'impression (heures des plaques, 37 h par plaque 10 × 12 par défaut), plus la date de livraison ou de récupération. Aucune invitation à valider, à changer ni à répondre.
- Paramètres › Courriels aux clients : case « Confirmation automatique », compte qui envoie, date de départ, bouton « Donner l'autorisation d'envoyer ». Variables {entree_production} {duree_impression} {ligne_livraison}.
- Fiche de commande : l'état de la confirmation automatique (en attente du PDF, envoyée, ou raison de l'échec). Le modèle « Confirmation (site) » est suggéré pour les commandes du site.
- Fonction partagée envoyerGraph() dans courriels.js (envoi manuel et automatique).
- Georama Production 4.42 : le PDF de confirmation dit précisément ce qui sera imprimé (relief, forêt, eau, chemins, arbres 3D, terrain, repères, tracé, plaques, cadre, accroche), sans lien « Une question ? » ni bouton « Nous écrire ».

### v1.13.4 (12 novembre 2026)
- Chrono automatique : il démarre tout seul à la première vraie activité dans le hub (souris qui bouge, clic, clavier, molette, toucher, travail dans Georama Production) et s'arrête après 10 min sans activité (avant : 20 min). Le temps est enregistré jusqu'à la dernière activité. Au retour après une absence, l'ancien chrono est fermé puis un nouveau démarre.
- L'ouverture du hub ou un rechargement automatique (nouvelle version) ne compte pas comme une activité. Les mouvements de souris créés par un rafraîchissement de la page sont ignorés ; le défilement seul ne compte plus.
- « Arrêter » à la main : pas de redémarrage automatique avant la prochaine séance (après 10 min d'absence).
- Paramètres › Production : case « Chrono automatique » (réglage chronoAuto, coché par défaut). Rien en mode démo.

### v1.13.3 (11 novembre 2026)
- Signal de l'ordi de la maison déplacé dans agent-maison.json (agent 1.7.3 ; seul DESKTOP-9RP64TG l'écrit). agent.json n'est plus lu que pour repérer un vieil agent (ex. Asus TUF 1.1 relancé par son raccourci de démarrage) : il ne remplace plus l'ordi de la maison dans le hub et ne crée plus de copies de conflit. Le ménage de l'agent supprime aussi agent-<ordi>.json sans numéro.

### v1.13.2 (10 novembre 2026)
- Agent 1.7.2 : supprime une fois par heure les copies de conflit OneDrive de agent.json (agent-<ordi>-<n>.json contenant un signal d'agent, rien d'autre).
- Production › carte « Ordi de la maison » : bandeau d'alerte si l'agent qui écrit n'est pas l'ordi de la maison choisi (reglages › ordiMaison), avec la marche à suivre pour l'arrêter.

### v1.13.1 (10 novembre 2026)
- Agent 1.7.1 : un seul ordi de la maison. Le hub retient son nom (reglages.json › ordiMaison = DESKTOP-9RP64TG). Un agent démarré sur un autre ordi reste en veille et n'écrit plus rien (avant : l'agent 1.1 de l'Asus TUF, relancé par son raccourci de démarrage, écrivait agent.json en même temps que DESKTOP-9RP64TG ; OneDrive a créé plus de 850 copies de conflit agent-ASUSTUF-N.json / agent-DESKTOP-9RP64TG-N.json et le hub affichait l'Asus).

### v1.13.0 (10 novembre 2026)
- AMS en direct : l'agent 1.7 lit les 9 fentes de l'imprimante (2 AMS 2 Pro + AMS HT, bobines Bambu lues par leur puce) : couleur, type, reste en %. Production › File d'impression : pastilles des 9 fentes sous chaque imprimante. Filament et AMS : liste « AMS en direct » ; « Prêt pour quelle gamme ? » se base sur l'AMS réel quand il est connu.
- Avant de lancer : l'agent relaie les couleurs du dernier .3mf de chaque commande (rapport de Georama Production). Le hub compare avec l'AMS : « AMS prêt » ou « AMS : n couleur(s) à charger », avec la couleur manquante, les pièces qui l'utilisent et la fente à libérer (vide, ou couleur dont la commande n'a pas besoin).
- Couleurs : PETG Basic de Bambu Lab seulement (13 couleurs, ajout du jaune). Bleu pâle, crème et noir doux ne sont plus proposés (gardés « (ancien) » pour les fiches existantes). Gamme Boréal : eau en bleu brumeux.

### v1.12.3 (9 novembre 2026)
- Correctif : le bouton « Donner l'autorisation » de la fenêtre du courriel ne faisait rien (bouton ajouté après l'ouverture de la fenêtre, jamais branché). Il ouvre maintenant la page d'autorisation Microsoft.

### v1.12.2 (9 novembre 2026)
- Courriels aux clients envoyés directement depuis le hub (bouton « Envoyer » dans la fenêtre du courriel) : Microsoft Graph /me/sendMail, au nom de la personne connectée, copie dans ses Éléments envoyés. Autorisation « Mail.Send » demandée une seule fois (bouton « Donner l'autorisation » dans la fenêtre). Pièces jointes à cocher parmi les fichiers de la commande (images réduites en JPEG 1800 px, 3 Mo au total) : rendu coché d'office pour « Aperçu à approuver », PDF de confirmation pour « Commande reçue ». « Ouvrir dans ma messagerie » reste offert.

### v1.12.1 (9 novembre 2026)
- Agent 1.6.1 : les commandes du site n'entraient plus parce que la date « importer depuis » de config.json contenait autre chose qu'une date (une clé collée au mauvais endroit dans Configurer) : toutes les commandes étaient écartées. Une valeur qui n'est pas une date est maintenant ignorée (2026-11-01 par défaut) et n'est plus recopiée dans agent.json. Configurer redemande la date tant qu'elle n'est pas au format AAAA-MM-JJ.
- index.html : numéros de version des fichiers remis à jour (ils étaient restés à 1.11.4 en v1.12.0).

### v1.12.0 (9 novembre 2026)
- Fiche de production › étape « Envoi » : champ du numéro de suivi et bouton « Envoyer le suivi à Wix » (commande venue du site, livraison par la poste). Cocher « Envoi » avec un numéro de suivi l'envoie aussi tout seul. Wix crée l'expédition (Postes Canada) et envoie au client son courriel avec le lien de suivi. Travail `suivi-wix`, traité par l'agent ; résultat (lien de suivi, erreur) affiché dans la fiche.
- Agent 1.6 : travail `suivi-wix` (GET /ecom/v1/orders/{id} puis POST create-fulfillment, transporteur canadaPost). Demande la permission « Gérer les commandes » de la clé API (message clair si Wix répond 403). Mise à jour : télécharger l'agent (Paramètres) ou ouvrir `05_Georama-production\agent-1.6\` et double-cliquer sur Installer.bat.
- Pont produire_hub.py : le message du travail « 3mf » inclut le contrôle qualité de Georama Production 4.21 (filaments, étanchéité, triangles, hauteur, fichiers, purges).

### v1.11.4 (9 novembre 2026)
- Commande du site importée : le hub lance tout de suite la première version de Georama Production (aperçu rapide, .3mf, PDF client) pour l'ordi de la maison (réglage `productionAuto`, activé par défaut).
- Une commande en cours sans plaques (ex. entrée par import) reçoit ses plaques dans la file automatiquement.
- Agent 1.5 : diagnostic Wix dans agent.json (`wix_diag` : commandes lues, numéros, écartées et pourquoi) et message clair si la recherche de commandes ne renvoie rien (permission « Commandes » de la clé API).

### v1.11.3 (8 novembre 2026)
- Tâches fusionnées dans le Tableau de bord, sur ordi comme au cellulaire : onglets « Aperçu · Tâches » en haut de la page, plus d'entrée Tâches séparée dans le menu (#/taches marche toujours). Raccourcis 1 à 5 de nouveau alignés sur le menu.

### v1.11.2 (8 novembre 2026)
- Ventes : une commande reliée à des paiements Wix compte seulement la partie NON payée par Wix (ex. contrat de 1 250 $ dont 500 $ inscrits dans Wix et le reste par virement Interac). Avant, elle disparaissait au complet dès qu'un paiement Wix y était relié.
- 8 commandes passées entrées dans commandes.json (Clients), champ `importe: true`.

### v1.11.1 (8 novembre 2026)
- Chrono : arrêt automatique après 20 minutes sans activité dans le hub (souris, clavier, toucher, ou travail dans le cadre Georama Production). Le temps est enregistré jusqu'à la dernière activité, avec une note ; un message l'explique au retour. Vérifié aussi à l'ouverture du hub (ordi en veille, onglet fermé).
- Nouvelle version publiée : le hub la détecte (toutes les 3 minutes et au retour sur l'onglet). Il se recharge tout seul si rien n'est en attente d'envoi et que personne ne s'en sert ; sinon un bandeau « Recharger » s'affiche.

### v1.11 (8 novembre 2026)
- Suivi automatique des courriels de prospection (js/suivi-courriels.js). Le hub lit seulement les en-têtes des courriels de la personne connectée (autorisation Microsoft « Mail.ReadBasic », demandée une fois par le bouton « Activer » de Prospection ; jamais le contenu), toutes les 15 minutes au plus.
- Les échanges sont reliés aux prospects par adresse, ou par domaine quand un seul prospect l'utilise (jamais Gmail, Hotmail, Sogetel, regionmekinac.com partagé, etc.). Historique dans la nouvelle collection « courriels » et sur la fiche du prospect.
- Premier envoi : le prospect passe à « Contacté », prochaine action « Relancer si pas de réponse » dans 7 jours. Réponse reçue : « Répondre », aujourd'hui.
- Une seule carte « Relancer N prospects » dans « J'ai besoin de toi » (Tâches), tenue à jour ; filtre « À relancer » dans Prospection.
- Fiche prospect : boutons « Écrire / Relancer dans Outlook » (Outlook Web) ou autre logiciel (mailto), avec un modèle prérempli.
- 97 prospects ajoutés à partir des brouillons de prospection de info@ (27 et 26 octobre), étalés à 10 par jour ouvrable du 9 au 20 novembre.

### v1.10 (8 novembre 2026)
- **Campagnes › Conversions Meta et zones choisies** : par jour, les conversions comptées par Meta à côté des zones vraiment choisies dans l'outil par les visiteurs des pubs (avec le degré de lien entre les deux). Par campagne : dépensé, clics, conversions Meta, zones choisies, jusqu'à l'étape 5, coût par zone. Par publicité (utm_content) : zones et visiteurs allés jusqu'à l'étape 5. Les groupes Facebook (gratuits) à part. Les jours où le compteur du site était plein ne comptent pas.
- **Marketing › Contenu** : calendrier de contenu (mois), publications prévues à la main (page Facebook, groupes, Instagram, Reel, blogue, infolettre, presse ; statut idée / à préparer / prêt / publié ; segment ; texte prêt à copier) + automatique : articles du blogue Wix, infolettres envoyées, publications de la page Facebook (si le jeton le permet), début et fin des pubs Meta, tâches marketing avec échéance. Rythme du mois par canal, 3 prochaines semaines, idées sans date. Au cellulaire : liste du mois. Plan proposé par Claude jusqu'à la mi-décembre (à adapter).
- **Dépenses automatiques** (Finances › Dépenses) : les pubs Meta du mois (lues dans Meta) et les abonnements (Wix, Microsoft 365, Meshy… montant et fréquence entrés une fois). Une dépense « Auto » s'efface dès que la vraie facture du même fournisseur est entrée pour ce mois-là.
- Agent : stats.py lit aussi les articles du blogue Wix, les dépenses Meta par mois (13 mois) et, si le jeton le permet, les publications de la page Facebook.

### v1.9.2 (8 novembre 2026)
- **Marketing › Campagnes** montre maintenant les campagnes Meta lues automatiquement (dépensé, vues, clics, visites, conversions, 30 jours), et les totaux en haut les incluent. Les campagnes hors Meta restent dans « Autres campagnes (suivies à la main) ».

### v1.9.1 (8 novembre 2026)
- **Pubs Meta branchées** : l'ordi de la maison lit les campagnes et les dépenses Meta (API v27.0). Jeton collé avec « Brancher Meta.bat » (une seule question, jeton invisible).

### v1.9 (8 novembre 2026)
- **Finances lues dans Wix** : les ventes viennent maintenant des paiements reçus par Wix (Finances > Paiements du site : factures Wix, boutique, paiement en personne). Chaque paiement apparaît dans la liste des ventes avec l'étiquette « Wix », sa méthode (carte, Apple Pay, en personne…) et un lien vers le paiement dans Wix. Les commandes du hub payées autrement (comptant) restent comptées ; celles déjà payées par la boutique Wix ne sont pas comptées deux fois. Agent 1.4 : stats.py lit les transactions chaque heure (permission « Wix Paiements » de la clé API).

### v1.8.2 (8 novembre 2026)
- **Georama Production prend toute la page** (ordinateur) : plus rien en haut. Les 3 outils (choisir une commande, recharger, agrandir) sont dans la colonne d'icônes à gauche ; « Agrandir » ne garde qu'une colonne mince avec ces 3 boutons. Choisir une commande ouvre une petite liste. Va de pair avec Georama Production v4.14 (en-tête compact quand il est dans le hub).

### v1.8.1 (8 novembre 2026)
- **Cellulaire** : Tâches est maintenant dans Accueil (onglets « Aperçu » et « Tâches » en haut de l'accueil). La barre du bas revient à 5 boutons. À l'ordinateur, rien ne change (Tâches reste dans le menu).

### v1.8 (8 novembre 2026)
- **Tâches** (nouveau menu, aussi en bas sur le cellulaire) : tableau Kanban qui remplace le tableau Trello « Georama · Pilotage ». Mêmes colonnes (J'ai besoin de toi, Cette semaine, Prochainement, Plus tard, En attente de quelqu'un, En cours (Claude), Terminé) et mêmes couleurs d'étiquettes. Glisser-déposer à l'ordinateur ; dans la carte : colonne, étiquette, pour qui, échéance, description, sous-tâches. « + Ajouter une carte » au bas de chaque colonne. Filtres par étiquette et par personne, recherche (aussi dans Ctrl K). Les 52 cartes de Trello sont importées (taches.json).
- **Tableau de bord** : « À faire » montre les décisions, la semaine et ce qui arrive dans 7 jours ; lien vers toutes les tâches.
- **Georama Production** : une seule ligne en haut (onglets, commande, boutons Recharger et Agrandir en icônes).

### v1.7 (8 novembre 2026)
- **Mode Georama Production** (ordinateur) : dans Production › Georama Production, le menu du hub devient une colonne d'icônes (chrono, recherche et compte restent au bas), le grand titre disparaît et le programme prend toute la hauteur de l'écran. Bouton **« Agrandir »** : cache aussi le menu et les onglets du hub (retenu sur cet ordi) ; « Réduire » pour les revoir. Bouton **« Recharger »** : relance l'affichage du programme.
- **Plus d'onglet en trop** : le bouton « Démarrer Georama Production » lance le programme sans ouvrir de nouvel onglet ; le hub l'affiche dans sa page (« Lancer depuis le hub.vbs » mis à jour dans le dossier georama-production, rien à réinstaller).
- suivi.js ajouté à la liste des fichiers versionnés (évite un mélange de versions en cache).

### v1.6 (8 novembre 2026)
- **Georama Production dans le hub** (ordinateur) : Production › Georama Production. L'interface du programme s'affiche dans le hub et reste ouverte pendant qu'on navigue ailleurs. Choisir une commande charge son lien et son numéro tout seuls (Georama Production v4.13). Bouton « Démarrer » s'il n'est pas ouvert (une fois par ordi : « Installer le bouton du hub.cmd »). Ce qui est produit dans Georama Production arrive tout seul dans la fiche de la commande (agent 1.4).
- **Demandes reçues par le site** (Prospection) : les formulaires Wix (Prévisualisation gratuite, Évaluation Premium, Contact) arrivent dans le hub ; « Ajouter aux prospects » en un clic, ou « Ignorer ».
- **Site et pubs** : recherche Google (clics, apparitions, ce que les gens cherchent), infolettres (reçus, ouverts, clics), nouveaux abonnés, codes promo et leurs utilisations.
- **Compteur Entonnoir** : tout l'historique est copié chaque heure dans OneDrive › Hub-Georama › entonnoir (un fichier par mois). Bouton « Vider le compteur (archive gardée) » : retire du site les entrées de plus de 7 jours, après vérification de la copie. Les zones des visiteurs restent visibles (historique complet).
- **Agent 1.4** : synchro Georama Production → fiche, archive Entonnoir, formulaires, infolettres, codes promo, Search Console.

### v1.5 (8 novembre 2026)
- **Marketing › Site et pubs** : achalandage du site Wix (visites et visiteurs par jour), zones choisies par les visiteurs sur une carte (segment, provenance, appareil, étape la plus loin, lien pour revoir la zone), pubs Meta par campagne (dépensé, vues, clics, visites, conversions), paniers abandonnés. Alerte quand le compteur « Entonnoir » du site est plein. Le tableau de bord prend les visites (Wix) et le dépensé (Meta) automatiquement quand ils sont branchés.
- **Dépenses** : photo ou PDF de la facture (appareil photo du cellulaire), réduite et gardée dans OneDrive › Hub-Georama › factures › AAAA-MM. Étiquette « Facture » dans la liste.
- **Ouvrir Georama Production sur cet ordi** (sur ordinateur seulement) : lance Georama Production sur l'ordi où l'on se trouve et copie le lien de la commande. Une fois par ordi : « Installer le bouton du hub.cmd » dans le dossier georama-production.
- **Agent 1.3** : lit chaque heure l'achalandage (Wix Analytics), les paniers abandonnés, les zones de la collection Entonnoir et les pubs Meta (jeton ads_read collé dans Configurer.bat) ; écrit stats-wix.json et stats-meta.json. Permissions de la clé Wix : Wix Data et Wix Données analytiques en plus de la boutique.

### v1.4 (8 novembre 2026)
- **Georama Production depuis le hub**, sur n'importe quel appareil : dans la fiche de production d'une commande, choisir le format (celui du lien, 10 × 12, 20 × 24 ou 24 × 30 po) et la gamme, puis « Aperçu rapide », « Produire le .3mf » ou « PDF client ». L'ordi de la maison fait le calcul ; les images, le .3mf et le PDF arrivent dans le dossier de la commande.
- **Interface cellulaire** : barre du haut simple (chrono, recherche, mon compte) et 5 onglets en bas (Accueil, Commandes, Production, Marketing, Finances). Les sous-onglets glissent de côté.
- **Agent 1.2** : nouveaux travaux (aperçu, PDF), gamme et format transmis à Georama Production par le pont `produire_hub.py` (inclus dans le zip et copié par Installer.bat). Les anciens agents 1.1 gardent « Produire le .3mf ».

### v1.3 (8 novembre 2026)
- **Appli sur le cellulaire** : le hub s'installe comme une appli (icône Georama, plein écran) sur Android, iPhone et ordinateur. Paramètres > « Appli sur le cellulaire » : bouton Installer (Android, Chrome) ou marche à suivre (iPhone, Safari). Rien n'est gardé en cache : l'appli charge toujours la dernière version du hub.

### v1.2 (8 novembre 2026)
- **Qui est connecté** : Paramètres > Équipe > « Comptes Microsoft » associe chaque compte à une personne (ex. info@georama.ca = Maryse Perron Chartier). Le nom sert partout : « Bonjour », chrono, tâches, historique et signature des courriels. Gardé dans OneDrive (reglages.json), rien dans le code public.

### v1.1.2 (8 novembre 2026)
- Correctif : le tableau de bord plantait (« Cannot read properties of undefined (reading 'find') ») dès qu'une commande expédiée ou livrée n'avait encore aucun courriel dans son historique.

### v1.1 (7 novembre 2026)
- **Courriels aux clients en un clic** : 6 modèles (commande reçue, aperçu à approuver, en production, prête à récupérer, expédiée avec suivi Postes Canada, merci et avis). Le hub suggère le bon courriel au bon moment (fiche de production, liste des commandes, « Les 7 prochains jours »), l'ouvre prérempli dans la messagerie ou le copie, et garde l'historique. Modèles et signature modifiables dans Paramètres.
- Filtre « Courriel à envoyer » dans les commandes.
- **Microsoft 365 activé** : application « Hub Georama » inscrite dans Entra (locataire Georama seulement, Files.ReadWrite.All déléguée). Fin du mode démo par défaut.
- **Ordi de la maison v1.1** : assistant `Configurer.bat` pour brancher Wix (clé tapée sur le PC seulement, ID du site Georama déjà rempli, test de connexion) et l'imprimante Bambu.

### v1.0 (6 novembre 2026)
- **Ordi de la maison** : agent Windows (`agent/agent-georama.zip`). Rendu 3D automatique de tout .3mf déposé dans le dossier d'une commande, travaux demandés depuis le hub (« Produire le .3mf », « Refaire le rendu 3D »), état en direct de l'imprimante Bambu (optionnel), commandes du site Wix importées toutes seules (optionnel).
- **Fiche de production** : galerie des rendus 3D, fichiers de la commande, lien vers le dossier OneDrive, suivi des travaux demandés.
- **File d'impression** : carte de l'ordi de la maison, avancement réel de l'imprimante quand il est branché, alertes « terminé », « en pause », « échec ».
- **Tableau de bord** : les 7 prochains jours (promesses, tâches, relances, Noël), fil de l'équipe avec les nouveautés depuis ta dernière visite, la semaine Georama (heures de chacun sur 10 h, maquettes livrées), premiers pas.
- **Chrono Georama** dans le menu : démarrer, arrêter, classer le temps (production, prospection…).
- **Recherche rapide** (`Ctrl K`) et raccourcis clavier.
- Historique de chaque commande, icônes de segments, petite fête à chaque maquette livrée.
- Commandes du site : numéro Wix gardé, lien de la zone récupéré, segment, format et gamme lus dans le lien.

### v0.9 (6 novembre 2026)
- Première version : tableau de bord Cockpit, commandes et clients, production (file, fiche, planification, filament), marketing (prospection, campagnes), finances (ventes, dépenses, taxes, objectif), paramètres, mode démo, connexion Microsoft 365 et stockage OneDrive.
