"""Contenu du site officiel (maquette C) : pages par type, accessoires, ventes croisées, articles du blogue.
Un seul endroit pour les textes : les pages, les pages d'atterrissage et les données structurées en sont tirées."""

# Adresses officielles (le jour de la bascule, georama.ca/<slug>/). Les anciennes adresses Wix y sont redirigées (REDIRECTIONS).
SLUG = {"terre": "terre-a-bois", "chasse": "territoire-de-chasse", "peche": "peche-bathymetrie", "sommet": "sommet-et-sentier",
        "ville": "ville-et-quartier", "ferme": "ferme-et-terres-agricoles", "entreprise": "organisations"}

# Segments d'Éditions calculés mais pas encore montrés (ski et golf : pistes et parcours absents de l'aperçu rapide ; attraits : à valider)
MASQUES_EDITIONS = {"ski", "golf", "attrait"}

# Accessoires de la boutique (ancre dans /boutique/, prix provisoires de la boutique)
ACC = {
    "support": {"nom": "Support de maquette", "prix": "31 $", "img": "boutique-support-boreal-1-640.webp",
                "pitch": "Tient la maquette debout sur un bureau, un comptoir ou une tablette."},
    "cribbage": {"nom": "Planche de cribbage « Le pickup est brisé »", "prix": "49 $", "img": "boutique-cribbage-boreal-640.webp",
                 "pitch": "Le jeu du chalet, avec un vrai sentier en relief et des pions qui se rangent dedans."},
    "diffuseur": {"nom": "Diffuseur d'odeur pour la chasse", "prix": "26 $ (paquet de 3)", "img": "boutique-diffuseur-3-640.webp",
                  "pitch": "Se visse sur une branche près du poste. Imprimé en PETG, résiste au froid."},
    "montages": {"nom": "Porte-montages de pêche", "prix": "8 $ (paquet de 2)", "img": "boutique-montages-2-640.webp",
                 "pitch": "Range les montages prêts à pêcher, sans nœuds dans le coffre."},
    "gabarit": {"nom": "Gabarit de sciage à billots", "prix": "17 $", "img": "boutique-gabarit-pin-1-640.webp",
                "pitch": "Trace le plan de coupe au bout du billot avant le moulin à scie."},
}

ETAPES = [
    ("Cherchez votre lieu", "Numéro de lot, adresse, lac, sommet ou coordonnées GPS. Le cadre se pose tout seul."),
    ("Voyez-la en 3D", "Ajoutez vos éléments, choisissez les couleurs et le cadre, regardez-la au mur ou sur une table. Dans l'outil, dessinez aussi vos propres chemins et posez vos repères."),
    ("Recevez-la", "Fabriquée au Lac-Saint-Jean, telle que vous l'avez vue, puis livrée en environ 1 mois : 3 semaines de fabrication, 7 jours de livraison."),
]

FAQ_COMMUNE = [
    ("Est-ce que je peux voir ma maquette avant de l'acheter ?",
     "Oui. L'outil 3D est gratuit et sans inscription : vous cherchez votre lieu et vous voyez la maquette en 3D, sur une table et au mur. Elle est fabriquée telle que vous la voyez."),
    ("Combien de temps avant de la recevoir ?",
     "Environ 1 mois : environ 3 semaines de fabrication, puis environ 7 jours de livraison. La livraison est incluse dans le prix, partout au Québec."),
    ("Garantie de qualité Georama",
     "30 jours après l'envoi. Un bris ou une erreur de notre côté : la maquette est réimprimée sans frais. Pour toute autre déception, écrivez à info@georama.ca avec une photo : Georama vous propose une solution (ajustement ou nouvelle impression) et, si elle ne vous convient pas, vous rembourse le prix de la maquette."),
    ("D'où viennent les données ?",
     "Le relief vient des données LiDAR publiques du Québec et du Canada ; les lacs, les rues et les bâtiments, de données ouvertes comme OpenStreetMap ; la forêt, des données forestières du Québec. La maquette est une représentation artistique : elle ne remplace ni le cadastre, ni un certificat de localisation."),
]

TYPES_PAGES = {
    "terre": {
        "titre": "Maquette 3D de terre à bois, d'érablière et de chalet | Georama",
        "description": "Votre terre à bois en maquette 3D : lignes de lot, coteaux, ruisseaux, érablière et chalet, d'après le relief LiDAR du Québec. Aperçu 3D gratuit avec votre numéro de lot, dès 200 $.",
        "h1": "Maquette 3D de votre terre à bois",
        "sous": "Votre terre s'affiche toute seule en écrivant votre numéro de lot, avec ses lignes de lot, ses coteaux, ses ruisseaux et la vraie hauteur de la forêt.",
        "placeholder": "Numéro de lot (ex. 4 019 828) ou adresse",
        "aide": "Le numéro de lot est sur votre compte de taxes municipales. Plusieurs lots : séparez-les par une virgule.",
        "img": "terre", "alt": "Maquette 3D d'une terre à bois avec ses érablières en rouge, dans un cadre de bois",
        "couches": [("Lignes de lot", "Le contour de vos lots, tiré du cadastre allégé du Québec."),
                    ("Relief LiDAR", "Coteaux, vallons et pentes au mètre près, d'après les levés LiDAR publics."),
                    ("Ruisseaux, même intermittents", "Les ruisseaux que le LiDAR révèle sous la forêt, utiles pour planifier un chemin."),
                    ("Forêt à sa vraie hauteur", "Arbres en relief, résineux et feuillus, et les érablières en couleur."),
                    ("Chemins et sentiers", "Vos chemins, ou un tracé GPS importé (fichier GPX)."),
                    ("Repères 3D", "Chalet, cabane à sucre, camp, pont ou quai, posés d'un clic.")],
        "usages": [("Planifier", "Voir d'un coup d'œil où passer un chemin, où défricher, où bâtir le chalet."),
                   ("Parler le même langage", "En famille ou entre associés, tout le monde pointe la même chose."),
                   ("Garder la terre au mur", "Un souvenir de la terre familiale, pour vous ou pour la relève.")],
        "faq": [("Où trouver mon numéro de lot ?", "Sur votre compte de taxes municipales ou sur votre acte de vente. C'est un nombre à 7 chiffres. Vous pouvez aussi chercher par adresse ou cliquer sur la carte."),
                ("Ma terre a plusieurs lots : est-ce possible ?", "Oui. Entrez les numéros séparés par une virgule : l'outil encadre l'ensemble. Pour une très grande terre, le grand format de 20 × 24 ou 24 × 30 po garde les détails lisibles."),
                ("Les lignes de lot sont-elles exactes ?", "Elles viennent du cadastre allégé du Québec, à titre indicatif. La maquette est une représentation artistique : elle ne remplace pas un plan d'arpenteur.")],
        "editions": ["foret"], "acc": ["gabarit", "support", "cribbage"], "blogue": ["notre-aventure-sur-un-lot-forestier", "comment-creer-sa-maquette-en-5-etapes"],
        "lp_titre": "Votre terre à bois, en relief", "lp_accroche": "Sur une carte, votre terre, c'est plat. En relief, vous voyez enfin les coteaux, les ruisseaux et où passer le chemin.",
    },
    "chasse": {
        "titre": "Maquette 3D de territoire de chasse : habitat de l'orignal | Georama",
        "description": "Votre territoire de chasse en maquette 3D : relief, lacs, habitat de l'orignal (nourriture, abri, transition), postes et sentiers. Aperçu 3D gratuit, dès 200 $, fabriquée au Lac-Saint-Jean.",
        "h1": "Maquette 3D de votre territoire de chasse",
        "sous": "Le relief, les lacs, l'habitat de l'orignal et vos postes, sur le mur du camp. Pour lire le territoire avant même d'y mettre les pieds.",
        "placeholder": "Lac, chemin, numéro de lot ou coordonnées GPS",
        "aide": "Exemple : un lac près de votre camp, ou les coordonnées GPS d'un poste.",
        "img": "chasse-mur", "alt": "Maquette 3D d'un territoire de chasse accrochée au mur d'un chalet",
        "couches": [("Habitat de l'orignal", "Nourriture (jeunes feuillus et mixtes), abri (résineux denses et matures) et zones de transition de 50 m, d'après les données forestières du Québec."),
                    ("Relief LiDAR", "Crêtes, vallées et coulées où l'orignal passe."),
                    ("Lacs nommés", "Les lacs avec leur nom officiel, et les rivières."),
                    ("Postes et camp", "Mirador, cache, saline, camp : de petits repères imprimés à leur place."),
                    ("Chemins et sentiers", "Chemins forestiers, sentiers de VTT, ou vos traces GPS (GPX)."),
                    ("Forêt à sa vraie hauteur", "Arbres en relief selon leur hauteur mesurée.")],
        "usages": [("Lire le territoire", "Repérer les coulées, les crêtes et les zones de transition où l'orignal se déplace."),
                   ("Placer les postes", "Discuter en gang de l'emplacement des postes, la maquette au milieu de la table."),
                   ("Le cadeau du chasseur", "Le territoire de la famille, accroché au camp ou au salon.")],
        "faq": [("Mon territoire est dans une zec ou une pourvoirie : est-ce possible ?", "Oui. Cherchez un lac ou un chemin du secteur et placez le cadre sur la partie qui vous intéresse. Les Éditions Zecs de la boutique sont aussi prêtes à commander."),
                ("D'où vient l'habitat de l'orignal ?", "Des cartes écoforestières du Québec : la maquette colore la nourriture, l'abri et les zones de transition. C'est un guide pour lire le territoire, pas une garantie de récolte."),
                ("Puis-je ajouter mes postes ?", "Oui. Dans l'outil, choisissez le type de poste (mirador, cache, saline, camp) et cliquez sur la carte : chacun devient un petit repère imprimé.")],
        "editions": ["chasse"], "acc": ["diffuseur", "support", "cribbage"], "blogue": ["notre-aventure-sur-un-lot-forestier"],
        "lp_titre": "Votre territoire de chasse, en relief", "lp_accroche": "Sur une carte, le territoire, c'est des lignes. En relief, vous voyez où l'orignal passe.",
    },
    "peche": {
        "titre": "Maquette 3D de lac et carte bathymétrique en relief | Georama",
        "description": "Le fond de votre lac en maquette 3D : fosses, hauts-fonds et profondeurs en couleur, d'après les relevés bathymétriques. Aperçu 3D gratuit, dès 200 $, fabriquée au Lac-Saint-Jean.",
        "h1": "Maquette 3D de votre lac, avec le fond en relief",
        "sous": "Les fosses, les hauts-fonds et les pentes du fond de votre lac, en couleur. L'outil vous dit tout de suite si une carte bathymétrique existe pour votre lac.",
        "placeholder": "Nom du lac (ex. lac Kénogami)",
        "aide": "Tapez le nom du lac ; s'il y a plusieurs lacs du même nom, choisissez la région.",
        "img": "peche", "alt": "Maquette 3D d'un lac avec son fond en relief, dans un cadre noir",
        "couches": [("Fond du lac en 3 profondeurs", "Peu profond, moyen et profond, chacun dans sa couleur, d'après les relevés bathymétriques du Québec."),
                    ("Fosses et hauts-fonds", "Les endroits où le poisson se tient, lisibles du bout des doigts."),
                    ("Rives en relief", "Le relief LiDAR autour du lac, les baies et les pointes."),
                    ("Quais et descentes", "Les quais et les descentes de bateau, et vos coins de pêche en repères."),
                    ("Rivières et décharges", "Les entrées et les sorties d'eau."),
                    ("Chalets et chemins", "Les bâtiments et les chemins autour du lac.")],
        "usages": [("Trouver les fosses", "Voir où le fond descend vite et où sont les hauts-fonds, avant de mettre le bateau à l'eau."),
                   ("Le lac du chalet", "Le lac de la famille, accroché au chalet, avec les bons coins de pêche."),
                   ("Un cadeau pour le pêcheur", "Celui qui connaît son lac par cœur va enfin le voir en dessous.")],
        "faq": [("Mon lac a-t-il une carte bathymétrique ?", "L'outil vous le dit dès que vous choisissez le lac. Sans relevé officiel, la maquette montre le lac à plat, avec ses rives en relief."),
                ("Les profondeurs sont-elles exactes ?", "Elles viennent des relevés publics, en 3 classes de profondeur. C'est une représentation artistique, pas une carte de navigation."),
                ("Puis-je marquer mes coins de pêche ?", "Oui, avec des repères posés d'un clic dans l'outil. Vous pouvez aussi importer vos points GPS.")],
        "editions": ["peche"], "acc": ["montages", "support", "cribbage"], "blogue": ["comment-creer-sa-maquette-en-5-etapes"],
        "lp_titre": "Le fond de votre lac, en relief", "lp_accroche": "Sur une carte, votre lac, c'est une tache bleue. En relief, vous voyez enfin les fosses et les hauts-fonds.",
    },
    "sommet": {
        "titre": "Maquette 3D de montagne, sommet et sentier avec tracé GPS | Georama",
        "description": "Le sommet que vous avez gravi, en maquette 3D : relief exact, sentiers et votre tracé GPS (GPX). Aperçu 3D gratuit, dès 200 $, fabriquée au Lac-Saint-Jean.",
        "h1": "Maquette 3D de sommet et de sentier",
        "sous": "La montagne que vous avez gravie, avec les sentiers et votre propre tracé GPS en relief. Un souvenir de randonnée qu'on touche.",
        "placeholder": "Nom du sommet ou du parc (ex. mont Albert)",
        "aide": "Vous pourrez ensuite importer votre tracé GPS (fichier GPX ou KML).",
        "img": "sommet", "alt": "Maquette 3D d'un sommet avec un tracé GPS",
        "couches": [("Relief exact", "Le relief LiDAR, du pied de la montagne au sommet."),
                    ("Sentiers", "Les sentiers balisés et les chemins d'accès."),
                    ("Votre tracé GPS", "Importez le fichier GPX de votre montre ou de votre téléphone."),
                    ("Refuges et belvédères", "Des repères imprimés là où vous vous êtes arrêté."),
                    ("Lacs et rivières", "L'eau vue d'en haut, comme du sommet."),
                    ("Pistes de ski", "Pour les stations : les pistes en relief.")],
        "usages": [("Garder le souvenir", "Le premier 1 000 m, la traversée, le défi de l'été."),
                   ("Offrir la montagne", "À celui qui l'a montée, avec sa trace exacte."),
                   ("Préparer la prochaine", "Voir le dénivelé avant de partir.")],
        "faq": [("Quels fichiers GPS sont acceptés ?", "GPX et KML, exportés de Strava, Garmin, Suunto ou d'une application de randonnée."),
                ("Et si mon sentier est long ?", "Choisissez une largeur de cadre qui le contient ; pour une longue traversée, le grand format garde le tracé lisible."),
                ("Puis-je faire une station de ski ?", "Oui : les pistes s'ajoutent comme couche. Plusieurs stations sont prêtes à commander dans les Éditions de la boutique.")],
        "editions": ["sommets", "ski"], "acc": ["support", "cribbage"], "blogue": ["les-plus-beaux-reliefs-du-quebec"],
        "lp_titre": "Votre sommet, en relief", "lp_accroche": "Sur une carte, la montagne, c'est des lignes de niveau. En relief, vous revoyez chaque montée.",
    },
    "ville": {
        "titre": "Maquette 3D de ville et de quartier : rues et bâtiments | Georama",
        "description": "Votre quartier en maquette 3D : rues, parcs, bâtiments en volume et relief de la ville. Aperçu 3D gratuit avec une adresse, dès 200 $, fabriquée au Lac-Saint-Jean.",
        "h1": "Maquette 3D de votre ville ou de votre quartier",
        "sous": "Les rues, les parcs et les bâtiments en 3D, sur le vrai relief de la ville. Tapez une adresse et voyez votre quartier en quelques secondes.",
        "placeholder": "Adresse, rue ou quartier",
        "aide": "Conseil : 2 km de large ou moins garde les bâtiments bien lisibles.",
        "img": "ville", "alt": "Maquette 3D du Vieux-Québec avec ses bâtiments en volume",
        "couches": [("Bâtiments en 3D", "Chaque bâtiment affiche une hauteur proportionnelle, d'après les données ouvertes."),
                    ("Rues et parcs", "Le réseau de rues, les parcs et les places."),
                    ("Relief de la ville", "La falaise, la colline, la pente de la rue où vous avez grandi."),
                    ("Eau", "Le fleuve, la rivière, le port."),
                    ("Votre maison", "Un repère pour la maison, l'école ou le bureau."),
                    ("Arbres", "Les arbres des parcs et des rues.")],
        "usages": [("La maison familiale", "Le quartier de l'enfance, avec la maison bien marquée."),
                   ("Un déménagement", "Le cadeau de départ pour ceux qui quittent la ville."),
                   ("Le bureau", "Le centre-ville vu d'en haut, pour la salle de réunion.")],
        "faq": [("Tous les bâtiments y sont-ils ?", "La plupart, d'après OpenStreetMap et les données des villes. Si un bâtiment manque, ajoutez un repère ou écrivez-nous avec l'adresse."),
                ("Quelle largeur choisir ?", "Environ 1 à 2 km de large pour un quartier : les bâtiments restent lisibles. Pour toute une ville, le grand format est préférable."),
                ("Puis-je marquer ma maison ?", "Oui : un repère se pose d'un clic sur la carte.")],
        "editions": ["ville", "attrait"], "acc": ["support"], "blogue": [],
        "lp_titre": "Votre quartier, en relief", "lp_accroche": "Sur une carte, votre quartier, c'est des rues. En relief, vous revoyez la côte, les toits et la maison.",
    },
    "ferme": {
        "titre": "Maquette 3D de ferme et de terres agricoles | Georama",
        "description": "Votre ferme en maquette 3D : champs en relief, types de cultures, drainage et bâtiments de ferme. Aperçu 3D gratuit, dès 200 $, fabriquée au Lac-Saint-Jean.",
        "h1": "Maquette 3D de votre ferme",
        "sous": "Les champs et leurs cultures, le drainage et les bâtiments de la ferme, sur le vrai relief de vos terres.",
        "placeholder": "Numéro de lot ou adresse de la ferme",
        "aide": "Le numéro de lot est sur votre compte de taxes.",
        "img": "ferme", "alt": "Maquette 3D de terres agricoles avec champs et boisés",
        "couches": [("Champs en relief", "Les champs et leurs pentes, d'après le LiDAR."),
                    ("Champs drainés", "Les parcelles drainées, quand la donnée existe."),
                    ("Bâtiments de ferme", "Maison, grange, silos, en volume."),
                    ("Types de cultures", "Céréales, fourrage, légumes ou fruits : chaque culture dans sa couleur, lorsque la donnée est à jour."),
                    ("Cours d'eau et fossés", "Les ruisseaux et les fossés."),
                    ("Lignes de lot", "Le contour des lots de la ferme.")],
        "usages": [("Planifier les travaux", "Voir les pentes et l'écoulement de l'eau avant de drainer."),
                   ("La relève", "Montrer la ferme d'un coup d'œil à la génération suivante."),
                   ("Un anniversaire de ferme", "50 ans, 100 ans : la ferme au mur de la cuisine.")],
        "faq": [("La donnée de drainage est-elle disponible partout ?", "Non : elle dépend des données publiques de votre région. Notre outil vous montre ce qui existe pour vos terres."),
                ("Puis-je ajouter mes bâtiments ?", "Oui, avec des repères 3D posés d'un clic."),
                ("Ma ferme est très grande.", "Le grand format de 20 × 24 ou 24 × 30 po garde les détails lisibles.")],
        "editions": [], "acc": ["support", "gabarit"], "blogue": [],
        "lp_titre": "Votre ferme, en relief", "lp_accroche": "Sur une carte, vos champs sont plats. En relief, vous voyez les pentes et où l'eau s'en va.",
    },
}

# Articles du blogue repris de georama.ca (mis à jour : plus de cueillette, PETG, prix et formats actuels)
BLOGUE = [
    {"slug": "comment-creer-sa-maquette-en-5-etapes", "ancien": "comment-créer-sa-maquette-georama-en-5-étapes", "date": "2026-11-21",
     "titre": "Comment créer sa maquette Georama en 5 étapes", "auteur": "Charles Desbiens", "cat": "Guides", "photos": [], "img": "terre",
     "resume": "Le parcours de l'outil, étape par étape, avec l'exemple d'une terre à bois : type, lieu, éléments, couleurs, commande.",
     "corps": """<p>Une maquette Georama se crée en ligne, en quelques minutes. Aucun logiciel à installer, aucune inscription : l'outil montre la maquette en 3D avant la commande. Voici le parcours, avec l'exemple d'une terre à bois.</p>
<figure class="article-video"><video controls preload="none" playsinline poster="{BASE}img/tuto-video-poster.webp" width="1280" height="720"><source src="{BASE}videos/tutoriel-outil-5-etapes.mp4" type="video/mp4">Votre navigateur ne lit pas cette vidéo.</video><figcaption>Le tutoriel en 1 min 30 : les 5 étapes dans l'outil.</figcaption></figure>
<h2>1. Choisir le type de maquette</h2>
<p>L'outil propose sept types : terre à bois, érablière et chalet ; territoire de chasse ; pêche et fond de lac ; ville et quartier ; sommet et sentier ; ferme et terres agricoles ; et les organisations. Chaque type active les bons éléments : le fond du lac pour la pêche, les bâtiments pour la ville, les lignes de lot pour la terre à bois.</p>
<figure class="article-capture"><img src="{BASE}img/tuto-etape-1-1000.webp" srcset="{BASE}img/tuto-etape-1-640.webp 640w, {BASE}img/tuto-etape-1-1000.webp 1000w" sizes="(max-width:760px) 100vw, 720px" alt="Outil Georama, étape 1 : la liste des types de maquettes à côté de la carte" width="1000" height="754" loading="lazy"><figcaption>Étape 1 : le type de maquette.</figcaption></figure>
<h2>2. Trouver son lieu</h2>
<p>Deux façons d'y arriver. La première : se promener sur la carte et cliquer à l'endroit voulu. La deuxième, plus rapide : un numéro de lot, une adresse ou le nom d'un lac. Le numéro de lot se trouve sur le compte de taxes : une fois entré, la terre s'encadre toute seule. Le cadre orange se déplace, s'agrandit et pivote. Ce qui se trouve dans le cadre devient la maquette.</p>
<figure class="article-capture"><img src="{BASE}img/tuto-etape-2-1000.webp" srcset="{BASE}img/tuto-etape-2-640.webp 640w, {BASE}img/tuto-etape-2-1000.webp 1000w" sizes="(max-width:760px) 100vw, 720px" alt="Outil Georama, étape 2 : le numéro de lot entré et la terre encadrée en orange sur la carte" width="1000" height="754" loading="lazy"><figcaption>Étape 2 : le numéro de lot, et la terre s'encadre toute seule.</figcaption></figure>
<h2>3. Ajouter ses éléments</h2>
<p>Lacs, rivières et ruisseaux, chemins, arbres en relief, champs, érablières : chaque option s'active d'un clic. Les repères 3D ajoutent la touche personnelle : un chalet, une cabane à sucre, un quai ou un pont. Il est aussi possible de tracer un sentier ou d'importer un tracé GPS.</p>
<figure class="article-capture"><img src="{BASE}img/tuto-etape-3-1000.webp" srcset="{BASE}img/tuto-etape-3-640.webp 640w, {BASE}img/tuto-etape-3-1000.webp 1000w" sizes="(max-width:760px) 100vw, 720px" alt="Outil Georama, étape 3 : les couches cochées et les repères 3D à poser sur la carte" width="1000" height="754" loading="lazy"><figcaption>Étape 3 : les éléments et les repères 3D.</figcaption></figure>
<h2>4. Choisir la taille, les couleurs et le cadre, puis voir en 3D</h2>
<p>Le format classique mesure 10 × 12 po. Les grands formats de 20 × 24 po et de 24 × 30 po sont assemblés de plusieurs plaques. Quatre gammes de couleurs (Boréal, Sapinière, Arctique et Terre) ou Monochrome, la maquette Essentiel à peindre soi-même. Le cadre de bois vient en bois pâle, en noir ou en blanc. La maquette apparaît ensuite sur une table et au mur, et « Voir en 3D » permet de la tourner sous tous ses angles.</p>
<figure class="article-capture"><img src="{BASE}img/tuto-etape-4-1000.webp" srcset="{BASE}img/tuto-etape-4-640.webp 640w, {BASE}img/tuto-etape-4-1000.webp 1000w" sizes="(max-width:760px) 100vw, 720px" alt="Outil Georama, étape 4 : la maquette en 3D, avec le choix de la taille et des couleurs" width="1000" height="754" loading="lazy"><figcaption>Étape 4 : la taille, les couleurs, et la maquette en 3D.</figcaption></figure>
<h2>5. Commander</h2>
<p>Le résumé affiche le type, le lieu, le format, les ajouts et le total. La maquette est fabriquée telle qu'elle apparaît dans l'outil, au Lac-Saint-Jean, et arrive en environ 1 mois. Un lien peut aussi être partagé pour montrer la maquette à la famille avant de commander.</p>
<figure class="article-capture"><img src="{BASE}img/tuto-etape-5-1000.webp" srcset="{BASE}img/tuto-etape-5-640.webp 640w, {BASE}img/tuto-etape-5-1000.webp 1000w" sizes="(max-width:760px) 100vw, 720px" alt="Outil Georama, étape 5 : le résumé de la commande à côté de la maquette au mur" width="1000" height="754" loading="lazy"><figcaption>Étape 5 : le résumé, puis Commander.</figcaption></figure>
<h2>À votre tour</h2>
<p>L'aperçu 3D est gratuit, sans inscription ni limite. <a href="{BASE}zone/">Créer ma maquette →</a></p>"""},
    {"slug": "notre-aventure-sur-un-lot-forestier", "ancien": "idée-d-articles", "date": "2026-05-29",
     "titre": "Quand la perspective change tout : notre aventure sur un lot forestier", "auteur": "Maryse Perron Chartier", "cat": "Récits", "photos": [('erabliere', 'Une terre à bois en maquette, avec ses érablières en rouge.'), ('chalet', 'Chemins, bâtiments et forêt en relief.')], "img": "blogue-lot-forestier",
     "resume": "Mon frère et moi, des lots forestiers achetés en février sous la neige, et la maquette qui nous a enfin fait parler le même langage.",
     "corps": """<p>Il y a quelques années, mon frère et moi avons décidé d'acheter des lots forestiers sur un coup de tête. C'était en février et l'épaisse couche de neige nous empêchait de voir la réalité du terrain. Certaines personnes choisissent de faire le tour de la terre. Nous, nous avons décidé d'en acheter une parcelle.</p>
<p>La première visite nous a montré son ampleur : des secteurs montagneux, des zones à défricher, des milieux humides, des vallons, et d'anciens chemins que la nature avait tranquillement repris.</p>
<h2>Google Earth ne suffisait pas</h2>
<p>Pendant des années, nous avons planifié nos aménagements avec des images aériennes. Il manquait toujours quelque chose : le relief. Et nous avions souvent de la difficulté à nous comprendre quand venait le temps de discuter de nos projets.</p>
<h2>La maquette a tout changé</h2>
<p>Le jour où j'ai imprimé notre terrain en trois dimensions, j'ai vu d'un seul coup d'œil toutes ses particularités. Les vallons et les ruisseaux intermittents nous ont aidés à placer nos chemins. Le point culminant est devenu l'emplacement du chalet. Les zones à défricher sont devenues évidentes.</p>
<p>J'ai aussi mieux compris la nature autour de nous : les couloirs formés par les vallons et les ruisseaux suivent souvent les déplacements des orignaux.</p>
<p>Le plus grand bénéfice : mon frère et moi parlions enfin le même langage. Nous pouvions toucher le terrain, le pointer du doigt et discuter concrètement de nos idées. Nous avons même parcouru nos lots avec la maquette entre les mains.</p>
<h2>Essayez avec votre terre</h2>
<p>Ce que j'ai fait à la main, l'outil de Georama le fait maintenant en quelques secondes. Tapez votre numéro de lot, cochez « Rivières et ruisseaux » et « Arbres en relief » : les ruisseaux intermittents détectés par le LiDAR apparaissent, avec la vraie hauteur de votre forêt et vos lignes de lot. <a href="{BASE}terre-a-bois/">Voir la maquette de terre à bois →</a></p>"""},
    {"slug": "les-plus-beaux-reliefs-du-quebec", "ancien": "les-plus-beaux-reliefs-du-québec-quand-le-territoire-prend-une-autre-dimension", "date": "2026-08-27",
     "titre": "Les plus beaux reliefs du Québec : quand le territoire prend une autre dimension", "auteur": "Charles Desbiens", "cat": "Territoire", "photos": [('relief', 'Une vallée et sa rivière, en relief.'), ('riviere', "La palette Arctique, avec l'eau en bleu.")], "img": "sommet",
     "resume": "Les Chic-Chocs, le fjord du Saguenay, le mont Tremblant, le mont Jacques-Cartier, les monts Valin et le mont Mégantic, vus en trois dimensions.",
     "corps": """<p>Des rives du Saint-Laurent aux sommets des Laurentides, des falaises du Saguenay aux montagnes de la Gaspésie, le Québec a une diversité de reliefs aussi spectaculaire que fascinante. Vue en trois dimensions, une montagne devient une forme sculptée et une vallée prend de la profondeur.</p>
<h2>Les Chic-Chocs</h2>
<p>Sommets arrondis, vallées profondes et vastes plateaux : le mont Albert et son plateau sommital donnent l'impression d'être bien plus au nord. En relief, chaque différence d'altitude devient perceptible. <a href="{BASE}boutique/#ed-chic-chocs">L'Édition Chic-Chocs →</a></p>
<h2>Le fjord du Saguenay</h2>
<p>Creusé dans la roche, le fjord dresse ses parois de part et d'autre de la rivière. La relation entre le relief et l'eau saute aux yeux, jusqu'à la baie Éternité. <a href="{BASE}boutique/#ed-fjord-baie-eternite">L'Édition Fjord du Saguenay →</a></p>
<h2>Le massif du Mont-Tremblant</h2>
<p>Une succession de collines, de montagnes et de vallées boisées ponctuées de lacs : le relief typique des Laurentides. <a href="{BASE}boutique/#ed-mont-tremblant">L'Édition Mont Tremblant →</a></p>
<h2>Le mont Jacques-Cartier</h2>
<p>À 1 268 mètres, c'est l'un des plus hauts sommets du Québec, au cœur du parc national de la Gaspésie. En maquette, le sommet se lit dans son environnement.</p>
<h2>Les monts Valin</h2>
<p>Le massif domine le paysage du Saguenay–Lac-Saint-Jean. Pour qui connaît la région, la maquette permet de redécouvrir un paysage familier. <a href="{BASE}boutique/#ed-monts-valin">L'Édition Monts Valin →</a></p>
<h2>Le mont Mégantic</h2>
<p>Un relief imposant en Estrie, et l'un des lieux les plus reconnus au Québec pour observer le ciel étoilé. <a href="{BASE}boutique/#ed-mont-megantic">L'Édition Mont Mégantic →</a></p>
<h2>Et vous, quel relief ?</h2>
<p>Dans l'outil, tapez le nom de la montagne et voyez-la en 3D, gratuitement. Vous pouvez même ajouter le tracé GPS de votre randonnée. <a href="{BASE}sommet-et-sentier/">Voir la maquette de sommet et de sentier →</a></p>"""},
    {"slug": "isle-maligne-100-ans-site-industriel-en-relief", "ancien": "isle-maligne-a-100-ans-un-site-industriel-en-relief", "date": "2026-11-08",
     "titre": "Isle-Maligne a 100 ans : un site industriel en relief", "auteur": "Charles Desbiens", "cat": "Organisations", "photos": [('entreprise-site', 'Une autre vue de la maquette de démonstration.')], "img": "entreprise",
     "resume": "La centrale d'Isle-Maligne, à Alma, a 100 ans. Ce que sa maquette montre, et pourquoi une entreprise voudrait celle de son site.",
     "corps": """<p>La centrale Isle-Maligne, à Alma, a été mise en service en 1926. Elle a donc 100 ans cette année, et entre dans un grand chantier de modernisation qui s'étend jusqu'en 2032. Un site comme celui-là mérite d'être vu en relief, d'un seul coup d'œil.</p>
<h2>Un site industriel, c'est d'abord un territoire</h2>
<p>La centrale, le barrage, la rivière, les ponts, les routes d'accès, les quartiers voisins. Sur un plan, tout reste abstrait. Sur une maquette, le dénivelé saute aux yeux : la chute qui fait tourner les turbines, les berges, la place de chaque bâtiment.</p>
<h2>Ce que la maquette montre</h2>
<ul><li>La centrale et le barrage, en volume, au cœur du site.</li><li>Le lit de la rivière en aval, sculpté à partir des données LiDAR.</li><li>Les ponts, les routes et les quartiers d'Alma autour du site.</li><li>La forêt en relief, à sa vraie hauteur.</li></ul>
<h2>Pourquoi une entreprise voudrait la maquette de son site</h2>
<ul><li><strong>Accueillir.</strong> À la réception ou dans la salle du conseil, la maquette explique le site d'un coup d'œil.</li><li><strong>Former.</strong> Un nouvel employé voit les accès, les bâtiments et les zones d'eau avant d'y mettre les pieds.</li><li><strong>Planifier un chantier.</strong> Tout le monde regarde le même portrait.</li><li><strong>Parler avec la communauté.</strong> Une maquette se comprend sans légende ni jargon.</li><li><strong>Souligner un anniversaire.</strong> Un souvenir qui reste au mur, pas dans un tiroir.</li></ul>
<h2>Comment Georama la fabrique</h2>
<p>Le relief vient des données LiDAR publiques. Les bâtiments, les routes, les lignes électriques et les cours d'eau s'ajoutent par couches, chacune dans sa couleur. Pour un grand site, la maquette est assemblée en plusieurs plaques, jusqu'à 24 × 30 po, cadre de bois inclus, ou en taille sur mesure.</p>
<p><a href="{BASE}organisations/">Voir les offres pour les organisations →</a></p>
<p class="note-rendu">Maquette de démonstration réalisée par Georama à partir de données géographiques publiques. Représentation artistique : elle ne remplace pas un plan d'ingénierie.</p>"""},
    {"slug": "maquette-essentiel-a-peindre-soi-meme", "ancien": "pourquoi-acheter-une-maquette-essentiel-et-la-peindre-soi-même", "date": "2026-09-27",
     "titre": "Pourquoi acheter une maquette Essentiel et la peindre soi-même ?", "auteur": "Charles Desbiens", "cat": "Guides", "photos": [('sommet', "Une seule couleur : le relief se lit par l'ombre et la lumière.")], "img": "relief",
     "resume": "Le relief de votre territoire en une seule couleur, prêt pour vos pinceaux : un projet créatif, comme la peinture à numéros.",
     "corps": """<p>Chaque maquette Georama se conçoit en ligne, en couleurs ou en une seule couleur. La maquette Essentiel, monochrome, ouvre un monde de possibilités : plutôt que de recevoir une maquette tout en couleurs, vous lui donnez vous-même vos couleurs.</p>
<h2>Plus accessible, même relief</h2>
<p>Le relief de votre territoire reste le même ; c'est à vous d'y ajouter votre touche personnelle. Une belle occasion de transformer la maquette en projet artistique.</p>
<h2>Regarder son territoire autrement</h2>
<p>En peignant section par section, on découvre les reliefs et les particularités du terrain : faire ressortir les lacs, les cours d'eau, les zones boisées, les bâtiments ou les sentiers. Avec de petits pinceaux et de la peinture acrylique, on avance tranquillement, comme avec une peinture à numéros, et le territoire prend vie.</p>
<h2>Il n'y a pas de mauvaise façon</h2>
<p>Un rendu réaliste ou toute la place à la créativité : votre chalet, votre terre familiale, votre érablière ou votre sentier préféré. Votre territoire existe déjà. Georama lui donne le relief. À vous de lui donner ses couleurs.</p>
<h2>Comment la commander</h2>
<p>Dans l'outil, cherchez votre lieu, puis à l'étape des couleurs, choisissez « Monochrome » : c'est la maquette Essentiel, dès 200 $ en 10 × 12 po. <a href="{BASE}zone/">Créer ma maquette →</a></p>"""},
    {"slug": "maquette-pour-vendre-un-projet-immobilier", "ancien": "comment-innover-dans-la-vente-de-projet-immobilier", "date": "2026-08-09",
     "titre": "Comment innover dans la vente de projet immobilier ?", "auteur": "Charles Desbiens", "cat": "Organisations", "photos": [('ville', 'Un quartier en maquette, photographié devant le vrai.')], "img": "immobilier-maquette",
     "resume": "Un plan montre où est le projet ; une maquette montre pourquoi il est exceptionnel. Dix raisons d'en avoir une au bureau des ventes.",
     "corps": """<p>Un plan montre où se trouve votre projet. Une maquette Georama permet de comprendre pourquoi il est exceptionnel. Lots, routes projetées, bâtiments, cours d'eau et éléments naturels : la maquette devient un outil de vente.</p>
<h2>10 raisons d'avoir une maquette pour vendre un projet</h2>
<ol><li><strong>Elle rend le projet concret.</strong> On voit tout de suite la forme et l'organisation du projet.</li>
<li><strong>Elle fait comprendre le relief.</strong> Pentes et dénivelés sont plus faciles à lire qu'une carte.</li>
<li><strong>Elle aide à se projeter.</strong> L'acheteur imagine son terrain et sa résidence avant la construction.</li>
<li><strong>Elle montre un grand territoire.</strong> Routes, lots, cours d'eau et boisés d'un coup d'œil.</li>
<li><strong>Elle met en valeur la nature.</strong> Un point de vue, un lac, une montagne deviennent des arguments évidents.</li>
<li><strong>Elle se démarque.</strong> Une maquette physique crée un effet « wow » que les rendus numériques n'ont plus.</li>
<li><strong>Elle lance la discussion.</strong> Les gens se rassemblent autour et posent des questions.</li>
<li><strong>Elle attire en salon.</strong> Sur un kiosque, elle amorce la conversation.</li>
<li><strong>Elle renforce la valeur perçue.</strong> Une présentation soignée et tangible fait haut de gamme.</li>
<li><strong>Elle continue de vendre.</strong> Au bureau des ventes, elle travaille tous les jours.</li></ol>
<p>Rien à payer pour essayer : cadrez votre terrain dans l'outil, puis demandez votre aperçu. <a href="{BASE}organisations/">Voir les offres pour les organisations →</a></p>"""},
    {"slug": "les-etapes-de-conception-d-une-maquette", "ancien": "les-étapes-de-conception-d-une-maquette", "date": "2026-06-09",
     "titre": "Les étapes de conception d'une maquette", "auteur": "Équipe Georama", "cat": "Guides", "photos": [('pro-plaques', "De petites plaques d'essai, avant la maquette finale."), ('dos', 'Le dos : accroche murale et description du lieu.')], "img": "chalet",
     "resume": "Du lieu à la livraison : comment une maquette Georama est conçue, avec les prix et les formats.",
     "corps": """<p>Concevoir une maquette Georama se fait en ligne, en quelques minutes. L'aperçu 3D est gratuit et sans inscription : vous voyez votre maquette avant de payer.</p>
<h2>1. Le type de maquette</h2><p>Terre à bois, territoire de chasse, lac, ville, sommet, ferme ou organisation : chaque type met en valeur ses propres données.</p>
<h2>2. Le lieu</h2><p>Numéro de lot, adresse, nom de lac ou coordonnées GPS. Le cadre se place exactement sur le secteur à reproduire.</p>
<h2>3. Les éléments</h2><p>Lacs, rivières et ruisseaux, chemins, arbres en relief, champs, lignes de lot, repères 3D, tracé GPS. Selon le type : le fond du lac en 3 profondeurs, l'habitat de l'orignal ou les bâtiments en volume.</p>
<h2>4. Les couleurs, le cadre et la taille</h2><p>Monochrome (Essentiel) ou l'une des gammes Boréal, Sapinière, Terre ou Arctique. Cadre bois pâle, noir ou blanc, ou sans cadre. 10 × 12 po, ou grand format de 20 × 24 ou 24 × 30 po.</p>
<h2>5. La commande</h2><p>« Commander » place la maquette au panier avec tous vos choix. Ce que vous voyez à l'écran est ce qui est fabriqué. Livraison incluse, partout au Québec.</p>
<h2>Les prix</h2><p>Essentiel 200 $ (10 × 12 po, une couleur), Signature 275 $ en couleurs, cadre +30 $. Grands formats à 1 020 $ et 1 475 $, cadre en option. <a href="{BASE}prix/">Comparer les maquettes →</a></p>"""},
    {"slug": "georama-une-nouvelle-facon-de-decouvrir-son-territoire", "ancien": "georama-une-nouvelle-façon-de-découvrir-et-de-comprendre-son-territoire", "date": "2026-06-17",
     "titre": "Georama : une nouvelle façon de découvrir et de comprendre son territoire", "auteur": "Charles Desbiens", "cat": "Récits", "photos": [('salon', 'Une maquette sur une tablette, à la maison.')], "img": "erabliere",
     "resume": "Le lancement de Georama : la cartographie, la modélisation numérique et l'impression 3D au service des gens qui aiment leur territoire.",
     "corps": """<p>Saint-Félicien, le 17 juin 2026 – Georama annonce le lancement de ses maquettes topographiques personnalisées. En combinant cartographie, modélisation numérique et impression 3D, Georama transforme un territoire réel en une représentation tangible et unique.</p>
<p>Propriété forestière, terre agricole, secteur urbain, site touristique ou parcours de plein air : chaque maquette est conçue sur mesure. Plus qu'un objet décoratif, c'est un outil pour mieux comprendre le relief et l'environnement d'un lieu.</p>
<blockquote>« Nous souhaitons amener les gens à voir leur territoire sous un nouvel angle. En donnant une dimension physique au relief, nous permettons à nos clients de mieux comprendre, planifier et apprécier les espaces qui leur tiennent à cœur. » — Charles Desbiens, cofondateur de Georama</blockquote>
<p>Mise à jour, novembre 2026 : l'outil en ligne permet maintenant de voir gratuitement, sans inscription, son lac, sa terre, son territoire de chasse ou son quartier en 3D avant de commander. <a href="{BASE}zone/">Créer ma maquette →</a></p>"""},
]

# Anciennes adresses Wix -> nouvelles (pages de redirection générées, et liste pour la bascule)
REDIRECTIONS = {
    "terre-érablière-chalet": "terre-a-bois/", "territoire-de-chasse": None, "pêche-bathymétrie": "peche-bathymetrie/",
    "terre-érablière-chalet-1": "sommet-et-sentier/", "villeetquartier": "ville-et-quartier/", "entreprisesetinstitutions": "organisations/",
    "comparer-les-maquettes": "prix/", "blank-1": "prix/", "blank": "organisations/#demande", "blank-2": "realisations/",
    "solutions": "a-propos/", "blog": "blogue/", "privacy-policy": "politique-de-confidentialite/",
    "product-page/maquette-professionnel-couleurs": "zone/",
}


# ---------- Pages par secteur (organisations), depuis la v0.23 (19 déc. 2026) ----------
# Une page par secteur qui gère un territoire. Ordre = ordre du menu Organisations.
# img : rendu de l'aperçu 3D de l'outil (démonstration à partir de données publiques, jamais une commande du lieu montré).
# modele : même maquette en 3D, que le visiteur fait tourner (l'image sert d'affiche pendant le chargement).
# montre et usages : (pictogramme, titre, texte) ; pictogrammes dans officiel.PICTOS.
SECTEURS = {
    "ski": {
        "slug": "stations-de-ski", "menu": "Stations de ski", "menu_sous": "Pistes, remontées et versants",
        "option": "Station de ski ou golf",
        "titre": "Maquette 3D de station de ski : pistes et remontées en relief | Georama",
        "description": "Votre montagne en maquette topographique 3D : pistes, remontées, chalets et forêt en relief, d'après le LiDAR public. Aperçu 3D gratuit, soumission en 24 h ouvrables. Fabriquée au Lac-Saint-Jean.",
        "surtitre": "Organisations · Stations de ski",
        "h1": "Votre montagne, comprise d'un seul coup d'œil.",
        "intro": "Pistes, remontées, chalets et sous-bois : toute la station en relief, à l'échelle. Les skieurs y trouvent leur descente, et votre équipe peut plus facilement l'expliquer.",
        "modele": "ski",   # site/modeles/ski.glb : maillage de la vue 3D de l'outil (rendus/vers_glb_outil.py)
        "img": "secteur-ski", "alt": "Aperçu 3D d'une station de ski en maquette : pistes blanches, remontées et forêt en relief",
        "legende": "Maquette de démonstration, calculée par l'outil Georama à partir de données publiques (relief LiDAR, OpenStreetMap).",
        "montre_titre": "Ce qui apparaît sur la maquette",
        "montre": [
            ("piste", "Les pistes", "Chaque descente tracée d'une couleur distinctive dans la forêt."),
            ("remontee", "Les remontées", "Télésièges, téléskis et leurs pylônes, de la base au sommet."),
            ("relief", "Le relief réel", "Dénivelé, versants et sommets d'après le LiDAR public, à l'échelle."),
            ("foret", "La forêt", "Les arbres en relief entre les pistes : les sous-bois se voient tout de suite."),
            ("batiment", "La base et les accès", "Chalets, stationnements, routes et sentiers d'hiver."),
            ("eau", "Lacs et rivières", "Les plans d'eau du secteur, avec leur nom gravé."),
        ],
        "usages_titre": "Dans quel contexte l'utiliser",
        "usages": [
            ("accueil", "Au chalet d'accueil", "Les skieurs repèrent leur descente et le point de rencontre avant de monter. Un plan des pistes qui se lit sans le déplier."),
            ("ecole", "À l'école de glisse", "Le moniteur montre le parcours de la journée du bout du doigt. Les parents comprennent où sont leurs enfants."),
            ("conseil", "Devant le conseil et les partenaires", "Nouvelle piste, remontée à remplacer, secteur à ouvrir : tout le monde regarde le même versant et la discussion avance."),
            ("securite", "Pour la patrouille et les opérations", "Secteurs, accès et points d'évacuation, lisibles pour une équipe qui change chaque saison."),
        ],
        "offre_note": "Une station tient bien sur un grand format de 20 × 24 po ou de 24 × 30 po. Un domaine plus étendu se fait en plusieurs plaques assemblées.",
        "faq": [
            ("D'où viennent les pistes et les remontées ?", "Des données ouvertes d'OpenStreetMap, posées sur le relief LiDAR public du Québec. Vous validez l'aperçu avant la fabrication : une piste manquante ou renommée se corrige à cette étape."),
            ("Peut-on montrer un projet qui n'existe pas encore ?", "Oui. Une piste à ouvrir, une remontée prévue ou un futur bâtiment s'ajoutent à partir de vos plans. Dites-le dans votre demande : la soumission en tient compte."),
            ("Quelle taille choisir pour une station ?", "Le format de 20 × 24 po (1 020 $) convient à la plupart des stations. Le 24 × 30 po (1 475 $) donne plus de détail aux pistes. Le cadre est en option. Plus grand : plusieurs plaques assemblées, sur soumission."),
            ("Combien de temps faut-il ?", "L'aperçu 3D et la soumission arrivent en 24 h ouvrables. Le délai de fabrication dépend de la taille : il est confirmé dans la soumission."),
            ("La maquette peut-elle aussi aller sur notre site web ?", "Oui, c'est l'offre « Maquette topographique numérique » : la même maquette en version numérique, que vos visiteurs font tourner du bout des doigts."),
            ("Peut-on placer nos éléments ensemble ?", "Oui. Une visioconférence peut être organisée pour placer avec vous les éléments personnalisés : bâtiments, pistes, sentiers et repères."),
        ],
        "lien_test": "p=entreprise&lat=46.93485&lon=-71.29578&l=1.56&f=rect&r=259&c=rlozndsjwyq&g=boreal&cd=aucun",
    },
}

# Questions communes à toutes les pages de secteur (après les questions propres au secteur)
FAQ_SECTEUR = [
    ("Peut-on placer nos éléments ensemble ?", "Oui. Une visioconférence peut être organisée pour placer avec vous les éléments personnalisés : bâtiments, pistes, sentiers et repères."),
    ("Combien de temps faut-il ?", "L'aperçu 3D et la soumission arrivent en 24 h ouvrables. Le délai de fabrication dépend de la taille : il est confirmé dans la soumission."),
    ("La maquette peut-elle aussi aller sur notre site web ?", "Oui, c'est l'offre « Maquette topographique numérique » : la même maquette en version numérique, que vos visiteurs font tourner du bout des doigts."),
]
_ZONE = "f=rect&g=boreal&cd=aucun"
_LEGENDE = "Maquette de démonstration, calculée par l'outil Georama à partir de données publiques (relief LiDAR, OpenStreetMap)."

SECTEURS.update({
    "golf": {
        "slug": "clubs-de-golf", "menu": "Clubs de golf", "menu_sous": "Allées, verts et plans d'eau",
        "option": "Station de ski ou golf",
        "titre": "Maquette 3D de terrain de golf : allées et verts en relief | Georama",
        "description": "Votre parcours en maquette topographique 3D : allées, verts, fosses de sable, boisés et plans d'eau en relief. Aperçu 3D gratuit, soumission en 24 h ouvrables. Fabriquée au Lac-Saint-Jean.",
        "surtitre": "Organisations · Clubs de golf",
        "h1": "Vos dix-huit trous, d'un seul regard.",
        "intro": "Allées, verts, fosses de sable et boisés : le parcours complet en relief, à l'échelle. Les membres y refont leur ronde, les visiteurs comprennent le terrain avant le premier départ.",
        "modele": "golf", "orbite": "-60deg 50deg 68%", "img": "secteur-golf", "alt": "Aperçu 3D d'un terrain de golf en maquette, découpée selon les lots du club : allées, verts, fosses de sable, étang et boisés en relief",
        "legende": _LEGENDE,
        "montre_titre": "Ce qui apparaît sur la maquette",
        "montre": [
            ("golf", "Les allées et les verts", "Chaque trou se lit du départ au drapeau, en vert pâle dans le boisé."),
            ("carte", "Les fosses de sable", "Les obstacles de sable ressortent en clair autour des verts."),
            ("eau", "Les plans d'eau", "Étangs, ruisseaux et rivière, là où ils entrent en jeu."),
            ("relief", "Le relief réel", "Buttes, vallons et dénivelés d'après le LiDAR public, à l'échelle."),
            ("foret", "Les boisés", "Les arbres en relief dessinent les corridors de jeu."),
            ("batiment", "Le pavillon et les accès", "Pavillon, stationnement, chemins de voiturettes et routes."),
        ],
        "usages_titre": "Dans quel contexte l'utiliser",
        "usages": [
            ("accueil", "Au pavillon", "Une pièce qui attire les regards à l'accueil et lance la conversation sur le parcours."),
            ("conseil", "Devant le conseil d'administration", "Réaménagement d'un trou, drainage, nouveau bâtiment : tout le monde regarde le même terrain."),
            ("projet", "Pour un tournoi ou un commanditaire", "Un cadeau de prestige ou une pièce à dévoiler lors d'un événement."),
            ("securite", "Pour l'équipe de terrain", "Les zones d'entretien, les accès et les points d'eau, lisibles sans plan."),
        ],
        "offre_note": "Un parcours de dix-huit trous tient bien sur un grand format de 20 × 24 po ou de 24 × 30 po.",
        "faq": [
            ("D'où vient le tracé des trous ?", "Des données ouvertes d'OpenStreetMap, posées sur le relief LiDAR public du Québec. Vous validez l'aperçu avant la fabrication : une allée ou une fosse manquante se corrige à cette étape."),
            ("Quelle taille choisir pour un parcours ?", "Le format de 20 × 24 po (1 020 $) convient à la plupart des parcours. Le 24 × 30 po (1 475 $) donne plus de détail aux verts. Le cadre est en option."),
        ],
        "lien_test": "p=entreprise&lat=48.44872&lon=-71.17418&l=1.8&r=0&c=rlozndsjwyq&" + _ZONE,
    },
    "pourvoirie": {
        "slug": "pourvoiries", "menu": "Pourvoiries", "menu_sous": "Lacs, chalets et territoire",
        "option": "Pourvoirie ou plein air",
        "titre": "Maquette 3D de pourvoirie : lacs, chalets et territoire en relief | Georama",
        "description": "Votre territoire de pourvoirie en maquette topographique 3D : lacs nommés, chalets, chemins et relief. Au pavillon d'accueil ou en salon. Aperçu 3D gratuit, soumission en 24 h ouvrables.",
        "surtitre": "Organisations · Pourvoiries",
        "h1": "Votre territoire, expliqué avant même d'y entrer.",
        "intro": "Lacs, chalets, chemins et montagnes : tout le territoire en relief sur le comptoir du pavillon. Vos clients repèrent leur lac et leur chalet en arrivant.",
        "modele": "pourvoirie", "img": "secteur-pourvoirie", "alt": "Aperçu 3D d'un territoire de pourvoirie en maquette : lac, pavillon, chalets, quai et collines boisées",
        "legende": _LEGENDE,
        "montre_titre": "Ce qui apparaît sur la maquette",
        "montre": [
            ("eau", "Les lacs et les rivières", "Chaque plan d'eau du territoire, avec son nom gravé."),
            ("batiment", "Le pavillon et les chalets", "Vos bâtiments posés à leur vraie place, en relief."),
            ("sentier", "Les chemins et les sentiers", "Chemins forestiers, portages et sentiers jusqu'aux lacs."),
            ("relief", "Le relief réel", "Collines, vallées et montagnes d'après le LiDAR public, à l'échelle."),
            ("foret", "La forêt", "Les arbres en relief, à leur hauteur réelle, sur les territoires de 5 km et moins."),
            ("quai", "Les quais et les repères", "Quais, mises à l'eau et camps, marqués par de petits repères 3D."),
        ],
        "usages_titre": "Dans quel contexte l'utiliser",
        "usages": [
            ("accueil", "Au pavillon d'accueil", "Le client voit où est son chalet, son lac et le chemin pour s'y rendre. Moins d'explications, moins de clients égarés."),
            ("tente", "En salon", "Sur votre kiosque, le territoire attire les passants et montre d'un coup ce que vous offrez."),
            ("faune", "Pour la chasse et la pêche", "Les secteurs, les lacs ensemencés et les zones de chasse se montrent du doigt."),
            ("securite", "Pour vos guides et votre équipe", "Les accès et les points de rencontre, compris par un employé dès sa première semaine."),
        ],
        "offre_note": "Un territoire de pourvoirie se fait souvent en grand format, ou en plusieurs plaques assemblées s'il est très étendu.",
        "faq": [
            ("Le fond des lacs est-il montré ?", "Quand un relevé officiel du fond existe pour un lac, il est sculpté en relief. Sinon, le lac est montré à plat, à son niveau."),
            ("Peut-on ajouter nos chalets et nos quais ?", "Oui. Les bâtiments connus sont déjà placés ; les chalets, camps et quais qui manquent s'ajoutent à partir de vos indications, avant la fabrication."),
        ],
        "lien_test": "p=entreprise&lat=46.424571&lon=-73.794879&l=2.73&r=132&c=rliozm&" + _ZONE,
    },
    "mine": {
        "slug": "mines-et-carrieres", "menu": "Mines et carrières", "menu_sous": "Fosses, haldes et installations",
        "option": "Industrie, mine ou énergie",
        "titre": "Maquette 3D de mine ou de carrière : fosse et installations en relief | Georama",
        "description": "Votre site minier en maquette topographique 3D : fosse et paliers, haldes, bâtiments, routes et milieu voisin. Pour les visiteurs, les investisseurs et les citoyens. Soumission en 24 h ouvrables.",
        "surtitre": "Organisations · Mines et carrières",
        "h1": "Votre site, compris en un coup d'œil.",
        "intro": "La fosse et ses paliers, les haldes, les installations et la ville voisine : l'ampleur du site se saisit en quelques secondes, sans lire un plan.",
        "modele": "mine", "img": "secteur-mine", "alt": "Aperçu 3D d'une mine à ciel ouvert en maquette : fosse en paliers, haldes, bâtiments et ville voisine",
        "legende": _LEGENDE,
        "montre_titre": "Ce qui apparaît sur la maquette",
        "montre": [
            ("relief", "La fosse et ses paliers", "Chaque gradin se lit, du bord jusqu'au fond, d'après le LiDAR public."),
            ("carte", "Les haldes et les parcs", "Haldes de stériles et aires d'entreposage, à leur volume réel."),
            ("usine", "Les installations", "Usine, réservoirs et bâtiments de service en relief."),
            ("sentier", "Les routes et les accès", "Chemins de halage, routes d'accès et voie ferrée."),
            ("eau", "L'eau", "Lacs, bassins et cours d'eau du secteur."),
            ("citoyens", "Le milieu voisin", "Quartiers, routes et forêt autour du site : la cohabitation se voit."),
        ],
        "usages_titre": "Dans quel contexte l'utiliser",
        "usages": [
            ("citoyens", "En consultation publique", "Les citoyens situent leur maison par rapport au site. Les échanges partent d'une image commune."),
            ("conseil", "Devant les investisseurs et les partenaires", "L'ampleur du gisement et l'avancement de la fosse, expliqués sans jargon."),
            ("accueil", "À l'accueil des visiteurs et des entrepreneurs", "La visite commence par une vue d'ensemble, avant de mettre le casque."),
            ("securite", "Pour l'intégration des équipes", "Circulation, zones et accès, compris dès la première journée."),
        ],
        "offre_note": "Une fosse et ses installations tiennent sur un grand format. Un complexe étendu se fait en plusieurs plaques assemblées.",
        "faq": [
            ("Les données sont-elles à jour ?", "Le relief vient du LiDAR public : il montre le site à la date du relevé. Si la fosse a avancé depuis, vos propres relevés peuvent servir, sur soumission."),
            ("Peut-on montrer une phase future ?", "Oui. Un agrandissement de fosse, une nouvelle halde ou un bâtiment prévu s'ajoutent à partir de vos plans."),
        ],
        "lien_test": "p=entreprise&lat=45.7705&lon=-71.9530&l=3.6&r=0&c=rlozndsjwyq&" + _ZONE,
    },
    "barrage": {
        "slug": "barrages-et-centrales", "menu": "Barrages et centrales", "menu_sous": "Ouvrages, rivière et lignes",
        "option": "Industrie, mine ou énergie",
        "titre": "Maquette 3D de barrage ou de centrale : ouvrage et rivière en relief | Georama",
        "description": "Votre aménagement hydroélectrique en maquette topographique 3D : barrage, centrale, rivière, ponts et lignes électriques en relief. Aperçu 3D gratuit, soumission en 24 h ouvrables.",
        "surtitre": "Organisations · Barrages et centrales",
        "h1": "L'ouvrage et sa rivière, dans la même main.",
        "intro": "Barrage, centrale, évacuateurs, ponts et lignes : l'aménagement complet en relief, avec la rivière qui le traverse. Une histoire d'ingénierie qui se raconte toute seule.",
        "modele": "barrage", "img": "secteur-barrage", "alt": "Aperçu 3D d'un barrage et de sa centrale en maquette : rivière bleue, ouvrages gris, ponts et forêt en relief",
        "legende": _LEGENDE,
        "montre_titre": "Ce qui apparaît sur la maquette",
        "montre": [
            ("energie", "Le barrage et la centrale", "Les ouvrages en relief, à leur place sur la rivière."),
            ("eau", "La rivière et le réservoir", "L'amont, l'aval et les îles, lisibles d'un coup d'œil."),
            ("usine", "Les lignes électriques", "Les pylônes en relief et leur corridor dégagé dans la forêt."),
            ("sentier", "Les ponts et les routes", "Ponts routiers et ferroviaires, routes d'accès."),
            ("relief", "Le relief réel", "Berges, escarpements et vallée d'après le LiDAR public, à l'échelle."),
            ("citoyens", "Le milieu voisin", "Quartiers, bâtiments et forêt autour de l'aménagement."),
        ],
        "usages_titre": "Dans quel contexte l'utiliser",
        "usages": [
            ("accueil", "Au centre d'interprétation", "Les visiteurs comprennent le parcours de l'eau avant d'entrer dans la centrale."),
            ("citoyens", "Auprès de la communauté", "Travaux, niveaux d'eau, sécurité près des ouvrages : les explications partent du terrain réel."),
            ("conseil", "Pour un anniversaire ou un projet", "Un centenaire, une réfection, un nouvel ouvrage : une pièce qui marque l'occasion."),
            ("ecole", "Avec les groupes scolaires", "Une maquette qui se montre du doigt vaut bien des schémas."),
        ],
        "offre_note": "Un barrage et sa centrale tiennent sur un grand format. Un complexe de plusieurs ouvrages se fait en plaques assemblées.",
        "faq": [
            ("Les ouvrages sont-ils fidèles ?", "Les bâtiments et les ouvrages viennent des données ouvertes, posés sur le relief LiDAR. Vous validez l'aperçu avant la fabrication, et un détail à corriger se règle à cette étape."),
            ("Peut-on montrer un état passé ou futur ?", "Oui, à partir de vos plans ou de vos archives : un ouvrage disparu, un chantier à venir ou un niveau d'eau différent, sur soumission."),
        ],
        "lien_test": "p=entreprise&lat=48.58007&lon=-71.64270&l=1.89&r=311&c=rlozndsjwyqc&" + _ZONE,
    },
    "attrait": {
        "slug": "attraits-touristiques", "menu": "Attraits touristiques", "menu_sous": "Sites, sentiers et points de vue",
        "option": "Musée ou attrait",
        "titre": "Maquette 3D d'attrait touristique : votre site en relief | Georama",
        "description": "Votre attrait en maquette topographique 3D : chute, falaise, sentiers, bâtiments et points de vue en relief. À l'accueil, à la billetterie ou en boutique. Soumission en 24 h ouvrables.",
        "surtitre": "Organisations · Attraits touristiques",
        "h1": "Le site au complet, avant la première photo.",
        "intro": "Chute, falaise, sentiers, belvédères et bâtiments : le visiteur voit tout le site en relief et choisit son parcours en arrivant.",
        "modele": "attrait", "img": "secteur-attrait", "alt": "Aperçu 3D d'un site touristique en maquette : gorge et bassin d'une chute, falaise, quartiers et fleuve",
        "legende": _LEGENDE,
        "montre_titre": "Ce qui apparaît sur la maquette",
        "montre": [
            ("relief", "Le relief réel", "Falaises, gorges et escarpements d'après le LiDAR public, à l'échelle."),
            ("eau", "L'eau", "Rivière, chute, bassin et fleuve, là où ils sont."),
            ("sentier", "Les sentiers et les passerelles", "Le réseau de sentiers, les escaliers et les ponts."),
            ("remontee", "Les remontées", "Téléphérique ou funiculaire, avec leurs pylônes."),
            ("batiment", "Les bâtiments", "Accueil, manoir, boutique et services en relief."),
            ("foret", "La forêt et les parcs", "Les arbres en relief encadrent les points de vue."),
        ],
        "usages_titre": "Dans quel contexte l'utiliser",
        "usages": [
            ("accueil", "À l'accueil et à la billetterie", "Le visiteur comprend le site et planifie sa visite en une minute."),
            ("ecole", "En animation", "Le guide raconte l'histoire du lieu en montrant le terrain du doigt."),
            ("projet", "Pour vos partenaires et commanditaires", "Un cadeau à l'image du lieu, impossible à trouver ailleurs."),
            ("conseil", "Pour vos projets d'aménagement", "Nouveau sentier, belvédère ou bâtiment : les partenaires voient le projet dans son vrai terrain."),
        ],
        "offre_note": "Un site d'attrait tient bien sur un grand format de 20 × 24 po ou de 24 × 30 po.",
        "faq": [
            ("Peut-on montrer un aménagement à venir ?", "Oui. Un nouveau sentier, un belvédère ou un bâtiment prévu s'ajoutent à partir de vos plans. Dites-le dans votre demande : la soumission en tient compte."),
            ("Les sentiers sont-ils à jour ?", "Ils viennent des données ouvertes d'OpenStreetMap. Vous validez l'aperçu avant la fabrication : un sentier manquant ou fermé se corrige à cette étape."),
        ],
        "lien_test": "p=entreprise&lat=46.8898&lon=-71.1485&l=1.5&r=0&c=rlozndsjwyq&" + _ZONE,
    },
    "parc": {
        "slug": "parcs", "menu": "Parcs", "menu_sous": "Sommets, vallées et sentiers",
        "option": "Pourvoirie ou plein air",
        "titre": "Maquette 3D de parc : sommets, vallées et sentiers en relief | Georama",
        "description": "Votre parc en maquette topographique 3D : sommets, vallées, rivières et sentiers en relief, d'après le LiDAR public. Au centre de découverte ou au poste d'accueil. Soumission en 24 h ouvrables.",
        "surtitre": "Organisations · Parcs",
        "h1": "Le relief qui fait venir les gens, enfin à portée de main.",
        "intro": "Sommets, parois, vallées et rivières : le visiteur mesure le dénivelé de sa randonnée avant de lacer ses bottes.",
        "modele": "parc", "img": "secteur-parc", "alt": "Aperçu 3D d'un parc de montagne en maquette : vallée profonde, versants boisés et rivière",
        "legende": _LEGENDE,
        "montre_titre": "Ce qui apparaît sur la maquette",
        "montre": [
            ("relief", "Le relief réel", "Sommets, parois et vallées d'après le LiDAR public, à l'échelle."),
            ("sentier", "Les sentiers", "Le réseau de randonnée, du stationnement au sommet."),
            ("eau", "Les rivières et les lacs", "Les cours d'eau qui ont creusé le paysage, et les lacs avec leur nom."),
            ("foret", "La forêt", "Les arbres en relief, à leur hauteur réelle, sur les secteurs de 5 km et moins."),
            ("batiment", "Les services", "Centre de découverte, refuges, campings et stationnements."),
            ("carte", "Les repères", "Belvédères, départs de sentier et points d'intérêt, marqués sur la maquette."),
        ],
        "usages_titre": "Dans quel contexte l'utiliser",
        "usages": [
            ("accueil", "Au centre de découverte", "Le visiteur choisit son sentier en voyant la pente. Les conseils du personnel deviennent concrets."),
            ("securite", "Pour la sécurité", "Dénivelés, secteurs isolés et points d'évacuation, compris avant le départ."),
            ("ecole", "En interprétation", "La formation des vallées, les bassins versants, la forêt : la maquette sert de tableau."),
            ("projet", "Pour vos projets d'aménagement", "Nouveau sentier, refuge ou belvédère : les partenaires voient le projet dans son vrai terrain."),
        ],
        "offre_note": "Un secteur de parc tient sur un grand format. Un parc entier se fait en plusieurs plaques assemblées, ou à plus petite échelle.",
        "faq": [
            ("Peut-on montrer tout le parc ?", "Oui. À grande échelle, le relief et les lacs portent la maquette ; les arbres en relief s'ajoutent sur les secteurs de 5 km et moins."),
            ("D'où viennent les sentiers ?", "Des données ouvertes d'OpenStreetMap, ou de vos propres tracés GPS. Vous validez l'aperçu avant la fabrication."),
        ],
        "lien_test": "p=entreprise&lat=47.915&lon=-70.495&l=5&r=0&c=rlozndsjwyq&" + _ZONE,
    },
    "mrc": {
        "slug": "mrc", "menu": "MRC", "menu_sous": "Tout le territoire, d'un coup d'œil",
        "option": "Municipalité ou MRC",
        "titre": "Maquette 3D de MRC : tout le territoire en relief | Georama",
        "description": "Le territoire de votre MRC en maquette topographique 3D : relief, lacs, rivières et réseau routier. Pour le conseil, la planification et la concertation. Soumission en 24 h ouvrables.",
        "surtitre": "Organisations · MRC",
        "h1": "Tout le territoire sur la table du conseil.",
        "intro": "Montagnes, vallées, lacs, rivières et routes : la géographie qui explique vos enjeux, visible par tous les élus en même temps.",
        "modele": "mrc", "orbite": "0deg 40deg 70%", "img": "secteur-mrc", "alt": "Aperçu 3D d'une MRC en maquette, découpée selon son territoire : relief, lacs, routes, périmètres d'urbanisation, limites et noms des municipalités",
        "legende": _LEGENDE,
        "montre_titre": "Ce qui apparaît sur la maquette",
        "montre": [
            ("relief", "Le relief réel", "Massifs, vallées et plateaux, à l'échelle du territoire entier."),
            ("eau", "Les lacs et les rivières", "Le réseau hydrographique et les bassins versants se lisent tout de suite."),
            ("sentier", "Le réseau routier", "Les routes qui relient les municipalités."),
            ("citoyens", "Les municipalités", "Les noyaux habités se repèrent le long des routes et des cours d'eau."),
            ("carte", "Les repères", "Sommets, lieux d'intérêt et points de service, marqués à votre demande."),
            ("projet", "Vos projets", "Un parc régional, un tracé ou un site à l'étude s'ajoutent à partir de vos plans."),
        ],
        "usages_titre": "Dans quel contexte l'utiliser",
        "usages": [
            ("conseil", "À la table du conseil", "Schéma d'aménagement, voirie, zones inondables : les élus discutent devant le même territoire."),
            ("citoyens", "En consultation publique", "Les citoyens situent leur municipalité et comprennent l'enjeu régional."),
            ("projet", "En développement économique et touristique", "Le territoire présenté aux investisseurs et aux promoteurs, en une image."),
            ("securite", "En sécurité civile", "Bassins versants, accès et secteurs isolés, pour préparer les interventions."),
        ],
        "offre_note": "Un territoire de MRC se fait en grand format. La maquette peut aussi devenir le centre d'un atelier de concertation.",
        "faq": [
            ("Les arbres et les bâtiments apparaissent-ils ?", "À l'échelle d'une MRC, le relief, l'eau et les routes portent la maquette. Les arbres en relief et les bâtiments s'ajoutent sur les secteurs de 5 km et moins, par exemple un noyau villageois en maquette complémentaire."),
            ("Peut-on faire une maquette par municipalité ?", "Oui. Une maquette régionale et des maquettes locales se complètent bien : la soumission peut regrouper plusieurs formats."),
        ],
        "lien_test": "p=pleinair&lat=47.58&lon=-70.42&l=60&r=0&c=rlio&" + _ZONE,
    },
    "municipalite": {
        "slug": "municipalites", "menu": "Municipalités", "menu_sous": "Rues, bâtiments et paysage",
        "option": "Municipalité ou MRC",
        "titre": "Maquette 3D de municipalité : rues, bâtiments et paysage en relief | Georama",
        "description": "Votre municipalité en maquette topographique 3D : rues, bâtiments, parcs, cours d'eau et relief. Pour l'hôtel de ville, l'urbanisme et les consultations. Soumission en 24 h ouvrables.",
        "surtitre": "Organisations · Municipalités",
        "h1": "Votre municipalité, vue comme jamais de l'hôtel de ville.",
        "intro": "Rues, bâtiments, parcs, rivière et relief : les citoyens retrouvent leur maison, les élus voient leurs projets dans le vrai paysage.",
        "modele": "municipalite", "img": "secteur-municipalite", "alt": "Aperçu 3D d'une municipalité en maquette : rivière, centre-ville, quartiers et collines boisées",
        "legende": _LEGENDE,
        "montre_titre": "Ce qui apparaît sur la maquette",
        "montre": [
            ("batiment", "Les bâtiments", "Maisons, commerces et édifices publics en relief, à leur place."),
            ("sentier", "Les rues et les routes", "La trame des rues, les ponts et les accès."),
            ("eau", "L'eau", "Rivière, lac ou fleuve : ce qui a donné sa forme à la municipalité."),
            ("relief", "Le relief réel", "Coteaux, vallée et berges d'après le LiDAR public, à l'échelle."),
            ("foret", "Les parcs et les boisés", "Les arbres en relief et les espaces verts."),
            ("projet", "Vos projets", "Un bâtiment à venir, un quartier ou un parc s'ajoutent à partir de vos plans."),
        ],
        "usages_titre": "Dans quel contexte l'utiliser",
        "usages": [
            ("accueil", "À l'hôtel de ville", "Une pièce de fierté à l'accueil, que les citoyens et les visiteurs viennent regarder."),
            ("citoyens", "En consultation publique", "Un projet expliqué dans son vrai terrain : les questions deviennent précises."),
            ("conseil", "En urbanisme", "Zonage, zones inondables, nouveau quartier : le comité travaille sur une base commune."),
            ("projet", "Pour un anniversaire ou un jumelage", "Un 150e, un cadeau protocolaire : la municipalité en relief, dans son cadre."),
        ],
        "offre_note": "Un noyau municipal tient sur un grand format de 20 × 24 po ou de 24 × 30 po. Un territoire étendu se fait en plusieurs plaques.",
        "faq": [
            ("Peut-on mettre un bâtiment en valeur ?", "Oui. L'hôtel de ville, l'église ou un bâtiment patrimonial peut ressortir dans une couleur distincte."),
            ("Tous les bâtiments y sont-ils ?", "Les bâtiments viennent des données ouvertes : la couverture varie d'une municipalité à l'autre. Vous validez l'aperçu avant la fabrication, et les manques se comblent à cette étape."),
        ],
        "lien_test": "p=entreprise&lat=47.4400&lon=-72.7850&l=5&r=0&c=rliozndsjwyq&" + _ZONE,
    },
    "enseignement": {
        "slug": "enseignement", "menu": "Enseignement", "menu_sous": "Écoles, cégeps et universités",
        "option": "École, cégep, université ou centre de formation",
        "titre": "Maquette 3D pour l'enseignement : bassins versants, forêt et géographie en relief | Georama",
        "description": "Une maquette topographique 3D comme outil d'enseignement : bassins versants, aménagement forestier, géographie et lecture de carte, d'après le relief LiDAR du Québec. Aperçu 3D gratuit, soumission en 24 h ouvrables.",
        "surtitre": "Organisations · Enseignement",
        "h1": "Le territoire s'apprend mieux quand toute la classe le voit en relief.",
        "intro": "Bassin versant, aménagement forestier, lecture de carte : une maquette que les élèves entourent, touchent et commentent, d'après les vraies données du Québec.",
        "modele": "enseignement", "img": "secteur-enseignement", "alt": "Aperçu 3D d'une forêt d'enseignement en maquette : vallée, ruisseaux qui se rejoignent, chemins forestiers et versants boisés",
        "legende": _LEGENDE,
        "montre_titre": "Ce qui apparaît sur la maquette",
        "montre": [
            ("relief", "Le relief réel", "Crêtes, vallées et versants d'après le LiDAR public du Québec, à l'échelle : les lignes de partage des eaux se voient d'un coup d'œil."),
            ("eau", "Le réseau hydrographique", "Lacs, rivières et ruisseaux en bleu, de la tête du bassin jusqu'à l'exutoire."),
            ("foret", "La forêt", "Les arbres en relief, à leur hauteur réelle, sur les territoires de 5 km et moins."),
            ("carte", "Le fond des lacs", "Quand un relevé officiel du fond existe pour un lac, ses profondeurs sont sculptées en relief."),
            ("sentier", "Les chemins et les sentiers", "Chemins forestiers, sentiers et accès, pour situer chaque sortie sur le terrain."),
            ("projet", "Vos repères", "Stations d'échantillonnage, parcelles d'étude ou bâtiments, marqués par de petits repères 3D."),
        ],
        "usages_titre": "Ce qu'elle permet d'enseigner",
        "usages": [
            ("eau", "Les bassins versants", "Les élèves suivent l'eau du sommet jusqu'au lac et tracent du doigt les limites du bassin. La notion se comprend en quelques minutes."),
            ("foret", "L'aménagement forestier", "Pentes, cours d'eau, chemins et forêt sur la même maquette : de quoi discuter d'un tracé de chemin, d'une bande riveraine ou d'un secteur d'intervention."),
            ("carte", "La géographie et la lecture de carte", "La carte topographique posée à côté de la maquette : les courbes de niveau prennent tout leur sens."),
            ("ecole", "Les sorties sur le terrain", "Avant la sortie, chacun repère le trajet et les stations. Au retour, la maquette sert à raconter ce qui a été observé."),
        ],
        "activites_titre": "Six idées d'activités en classe",
        "activites": [
            ("La goutte d'eau", "Où ira une goutte de pluie tombée ici ? Chaque équipe suit son trajet jusqu'à l'exutoire."),
            ("Tracer le bassin", "Repérer les crêtes, puis délimiter le bassin versant d'un lac ou d'une rivière."),
            ("De la carte au relief", "Associer les courbes de niveau d'une carte topographique aux pentes de la maquette."),
            ("Où passer le chemin ?", "Proposer un tracé de chemin forestier qui ménage les pentes fortes et les cours d'eau, puis le défendre devant la classe."),
            ("Le profil du lac", "Lire les profondeurs d'un lac sondé : où sont les fosses, où sont les hauts-fonds, et pourquoi."),
            ("Mon coin de pays", "Chaque élève cherche son quartier, son lac ou son érablière dans l'outil gratuit et le présente en 3D."),
        ],
        "offre_note": "Pour une classe, le grand format se regarde à plusieurs autour d'une table. Le 10 × 12 po, à 275 $, convient au travail en équipe. Dans les deux cas, la maquette se manipule et se nettoie facilement.",
        "faq": [
            ("Peut-on reproduire le territoire de notre établissement ?", "Oui : une forêt d'enseignement, le bassin versant de la rivière voisine, le quartier de l'école ou un parc. L'aperçu 3D de votre lieu est gratuit et arrive avec la soumission."),
            ("Quelle taille choisir pour une classe ?", "Le 20 × 24 po (1 020 $) se regarde à plusieurs autour d'une table ; le 24 × 30 po (1 475 $) montre plus de détails. Le 10 × 12 po (275 $) convient au travail en équipe. Le cadre est en option."),
            ("Supporte-t-elle d'être manipulée par une classe ?", "Oui. La maquette se manipule et se nettoie facilement : elle passe de main en main, d'une table à l'autre et d'un groupe au suivant."),
            ("D'où viennent les données ?", "Le relief vient du LiDAR public du Québec. Les lacs, les rivières, les chemins et les bâtiments viennent d'OpenStreetMap ; les érablières, des données forestières du Québec."),
            ("Peut-on aussi la montrer à l'écran, en classe ?", "Oui, c'est l'offre « Maquette topographique numérique » : la même maquette en version numérique, à faire tourner sur un écran ou un tableau interactif."),
        ],
        "lien_test": "p=entreprise&lat=47.3225&lon=-71.1472&l=5&r=0&c=rliozndsjwyq&" + _ZONE,
    },
})
for _k, _d in SECTEURS.items():
    if _k != "ski":
        _d["faq"] = _d["faq"] + FAQ_SECTEUR


# Auteurs du blogue (21 déc.) : mêmes signatures que sur georama.ca. "photo" : nom d'un fichier img/auteur-<x>.webp quand il existe, sinon initiales.
AUTEURS = {
    "Maryse Perron Chartier": {"role": "Copropriétaire de Georama", "initiales": "MPC", "photo": "",
                         "bio": "Maryse est copropriétaire de Georama. Elle raconte ici le territoire, les projets et les coulisses de l'atelier."},
    "Charles Desbiens": {"role": "Copropriétaire de Georama", "initiales": "CD", "photo": "",
                         "bio": "Charles est copropriétaire de Georama. Il raconte ici le territoire, les projets et les coulisses de l'atelier."},
    "Équipe Georama": {"role": "L'atelier, au Lac-Saint-Jean", "initiales": "G", "photo": "",
                       "bio": "L'équipe de Georama conçoit et fabrique les maquettes au Lac-Saint-Jean."},
}

# Avis de clients, publiés sur la fiche produit Wix (lus le 21 déc. 2026 par l'API Reviews de Wix, namespace stores).
# Texte tel qu'écrit par le client, jamais retouché. Photos : médias Wix du client, servies redimensionnées par static.wixstatic.com.
AVIS = [
    {"nom": "Patrick L.", "date": "2026-12-20", "note": 5, "verifie": True, "titre": "Super",
     "texte": "Très belle maquette, je vais sûrement en commander une plus grande", "photos": []},
    {"nom": "Thieu", "date": "2026-12-15", "note": 5, "verifie": True, "titre": "Maquette Terre a bois",
     "texte": "Reçu rapidement en bonne état.\nLes détails et reliefs tres réaliste, et tres près de la réalité malgré un échelle de 1:3700000 sur une maquette 10po x12po",
     "photos": ["41d4a0_a1b6221f60e64d28816d7a1b8482f883~mv2.jpg", "41d4a0_42bc031f8b994944ac10445fda6e2dda~mv2.jpg"]},
    {"nom": "Théo H.", "date": "2026-08-29", "note": 5, "verifie": False, "titre": "Très réaliste",
     "texte": "La banquette est très réaliste, beau travail", "photos": []},
]

# Où se trouve chaque lieu de démonstration (demande d'Anne-Marie, 21 déc. 2026) : la municipalité ou la région, jamais le nom de l'entreprise
LIEUX_DEMO = {
    "ski": "à Lac-Beauport, au nord de Québec",
    "golf": "à Saguenay, découpée selon les lots du club",
    "pourvoirie": "à la Pourvoirie Auberge La Barrière, dans Lanaudière",
    "mine": "à Val-des-Sources",
    "barrage": "à Alma, au Lac-Saint-Jean",
    "attrait": "à Québec, à la chute Montmorency",
    "parc": "dans Charlevoix",
    "mrc": "la MRC de Memphrémagog, 17 municipalités, au format 24 × 30 po (6 plaques)",
    "municipalite": "à La Tuque",
    "enseignement": "au nord de Québec",
}
for _k, _lieu in LIEUX_DEMO.items():
    if _k in SECTEURS:
        _src = "relief LiDAR, OpenStreetMap" if _k != "mrc" else "relief, limites municipales, OpenStreetMap"
        SECTEURS[_k]["legende"] = f"Maquette de démonstration {_lieu}. Calculée par Georama à partir de données publiques ({_src})." if _k != "mrc" else f"Maquette de démonstration : {_lieu}. Calculée par Georama à partir de données publiques ({_src})."
