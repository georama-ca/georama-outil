/* Outil Georama en anglais (anglais canadien, lexique : site/_gabarit/LEXIQUE-EN.md).
   Chargé seulement si l'adresse contient lang=en. Le français reste la source : chaque texte affiché est cherché ici
   au moment où il apparaît. Une ligne = texte français | texte anglais. « ~ » au début : morceau de phrase, remplacé
   même au milieu d'un texte. Pour voir ce qui manque : georamaManquants() dans la console. */
(function () {
  "use strict";
  const LISTE = `
Georama – Choisir le territoire | Georama – Choose your place
Type d’aperçu | Preview type
Me repérer | Use my location
Recherche de votre position… | Finding your location…
Vous êtes ici. Glissez le repère orange pour ajuster le cadre au besoin. | You are here. Drag the orange marker to adjust the frame if needed.
Position approximative. Glissez le repère orange au bon endroit, ou cherchez votre adresse. | Approximate location. Drag the orange marker to the right spot, or search for your address.
Votre position est hors du Canada. Cherchez une adresse ou cliquez sur la carte. | You appear to be outside Canada. Search for an address or click on the map.
La localisation est bloquée. Autorisez-la dans votre navigateur, ou cherchez une adresse. | Location access is blocked. Allow it in your browser, or search for an address.
Votre position n’est pas disponible pour le moment. Cherchez une adresse ou cliquez sur la carte. | Your location isn’t available right now. Search for an address or click on the map.
Ces coordonnées GPS sont hors du Canada. Vérifiez les deux nombres (ex. 48.859, -66.916). | These GPS coordinates are outside Canada. Check both numbers (e.g. 48.859, -66.916).
Adresse introuvable. Essayez le nom de la municipalité, votre numéro de lot (7 chiffres, sur votre compte de taxes) ou vos coordonnées GPS. | Address not found. Try the name of the municipality or your GPS coordinates.
~Voici le secteur du code postal | Here is the area for postal code
~Adresse exacte non répertoriée : voici | Exact address not listed: here is
~. Glissez le repère orange jusqu’à votre terrain, ou inscrivez votre numéro de lot (7 chiffres, sur votre compte de taxes). | . Drag the orange marker to your property, or enter your GPS coordinates.
~. Glissez le repère orange jusqu’à votre terrain. | . Drag the orange marker to your property.
Carte | Map
Les étapes de votre maquette | The steps to your model
Type de maquette | Model type
Adresse, ville, numéro de lot (ex. 4 019 828) ou GPS | Address, town, lake or GPS coordinates
Adresse, ville, numéro de lot ou coordonnées GPS | Address, town, lake or GPS coordinates
Lieux suggérés | Suggested places
Rotation du cadre en degrés | Frame rotation in degrees
Remettre le cadre droit | Straighten the frame
peu profond, profond, fosse | shallow, deep, deep hole
Emplacement de la légende | Legend position
Légende des rivières et ruisseaux | Rivers and streams legend
Légende des champs agricoles | Farm fields legend
Légende de l’habitat de l’orignal | Moose habitat legend
Lien de visualisation à coller dans le champ Lieu à géolocaliser | Preview link
Fermer | Close
✕ Fermer | ✕ Close
Votre maquette au mur | Your model on the wall
Couleurs et cadre de votre maquette | Your model’s colours and frame
Couleurs | Colours
Cadre | Frame
Mur avec un cadre | Wall with a frame
Aperçu 3D de votre maquette | 3D preview of your model
Sur la table | On a table
Au mur | On the wall
Voir en 3D | View in 3D
Cliquez sur la carte ou cherchez une adresse, puis déplacez le repère pour centrer votre territoire. | Click on the map or search for an address, then move the marker to centre your area.
Reprendre ma maquette ? | Pick up where you left off?
Reprendre | Resume
Non merci | No thanks
Modifier | Edit
Aperçu 3D gratuit, sans inscription | Free 3D preview, no sign-up
Votre maquette | Your model
Ville et quartier | City and neighbourhood
Territoire de chasse | Hunting territory
Terre à bois, érablière et chalet | Woodlot, sugar bush and cabin
Pêche et fond de lac | Fishing and lake depth
Sommet et sentier | Mountain and trail
Ferme et terres agricoles | Farm and farmland
Georama Entreprise | Georama for organizations
Mon lieu | My place
Chercher | Search
🎣 Choisir mon lac | 🎣 Choose my lake
— cliquez ensuite sur votre lac : le cadre s’ajuste | — then click on your lake: the frame adjusts to it
Votre maquette est un rectangle de 10 × 12 po. Sur la carte, glissez le repère orange pour déplacer le cadre, tirez la poignée ⤡ pour l’agrandir ou le réduire, et la poignée ⟳ pour le faire pivoter. | Your model is a 10 × 12 in rectangle. On the map, drag the orange marker to move the frame, pull the ⤡ handle to make it larger or smaller, and the ⟳ handle to rotate it.
Forme | Shape
Rond | Round
Carré | Square
Hexagone | Hexagon
Rectangle 10 × 12 | 10 × 12 rectangle
Largeur couverte | Width covered
J’ajoute mes éléments | I add my features
Toutes les couches Georama sont offertes aux organisations : cochez ce qui sert votre clientèle (relief, eau, forêt, faune, site). | Every Georama layer is available to organizations: check what serves your visitors (relief, water, forest, wildlife, site).
Relief ombragé | Shaded relief
Limites de lots (cadastre du Québec) | Lot lines (Quebec cadastre)
Lacs | Lakes
Noms des lacs (gravés) | Lake names (engraved)
Profondeurs en couleurs | Depths in colour
Aperçu simulé (bleu, bleu foncé, noir). La maquette imprimée suivra la bathymétrie officielle du lac, ou un fond simulé si le lac n’a pas de relevé. | Simulated preview (blue, dark blue, black). The printed model will follow the lake’s official bathymetry, or a simulated bottom if the lake has no survey.
Fosses gravées (point le plus profond et sa profondeur) | Engraved deep holes (deepest point and its depth)
Descentes de bateau et quais | Boat launches and docks
Légende sur la maquette | Legend on the model
coin haut droit | top right corner
coin haut gauche | top left corner
coin bas droit | bottom right corner
coin bas gauche | bottom left corner
Rivières et ruisseaux | Rivers and streams
Rivières (écoulement permanent) | Rivers (permanent flow)
Ruisseaux (écoulement intermittent) | Streams (intermittent flow)
Rivières | Rivers
Ruisseaux | Streams
Réseau routier | Road network
Sentiers et chemins (OpenStreetMap) | Trails and paths (OpenStreetMap)
Arbres en relief (hauteur réelle de la forêt) | Trees in relief (actual forest height)
Champs agricoles en relief (parcelles déclarées, FADQ) | Farm fields in relief (declared parcels, Quebec)
Champs agricoles en relief (inventaire des cultures, Canada) | Farm fields in relief (Canadian crop inventory)
Champs agricoles en relief | Farm fields in relief
Céréales, maïs et soya | Grain, corn and soybeans
Foin et pâturages | Hay and pasture
Légumes et pommes de terre | Vegetables and potatoes
Fruits et bleuets | Fruit and blueberries
Autres parcelles cultivables | Other cropland
Champs drainés (drains souterrains déclarés) | Drained fields (declared underground drains)
Mon site en 3D | My site in 3D
(relevé automatique OpenStreetMap et Overture Maps) | (automatic survey from OpenStreetMap and Overture Maps)
Bâtiments et installations en 3D (usines, pavillons, réservoirs, cheminées) | Buildings and facilities in 3D (plants, lodges, tanks, chimneys)
Pistes de ski, remontées et pylônes | Ski runs, lifts and towers
Terrain de golf (allées, verts, départs, fosses de sable) | Golf course (fairways, greens, tees, bunkers)
Zones industrielles, carrières et stationnements | Industrial areas, quarries and parking lots
Voies ferrées et lignes électriques | Railways and power lines
Lignes électriques (pylônes en 3D) | Power lines (3D towers)
Parcs, sentiers, arbres et terrains de sport | Parks, trails, trees and sports fields
Forêt, faune et plans d’eau | Forest, wildlife and water
(sociétés sylvicoles, coupe forestière, pourvoiries, ZEC, clubs de chasse et pêche) | (forestry companies, outfitters, hunting and fishing clubs)
Habitat de l’orignal | Moose habitat
Nourriture (jeunes feuillus et mélangés) | Food (young hardwood and mixed stands)
Abri (résineux denses et matures) | Shelter (dense, mature softwood)
Transition (nourriture et abri à moins de 50 m) | Transition (food and shelter within 50 m)
Nourriture | Food
Abri | Shelter
Mon lot en vedette (extérieur atténué, contour en relief) | Highlight my lot (surroundings toned down, outline in relief)
Érablières (peuplements d’érables) | Sugar bushes (maple stands)
Érablières | Sugar bushes
Peuplements forestiers (essences) | Forest stands (species)
Grosseur des arbres | Tree size
Naturels | Natural
Gros | Large
Très gros | Extra large
Plus les arbres sont gros et serrés, plus la forêt ressort sur la maquette. | The larger and denser the trees, the more the forest stands out on the model.
Terrain sans arbres d’une autre couleur | Treeless land in another colour
champs, coupes et clairières en | fields, clear-cuts and clearings in
beige | beige
blanc (couleurs Monochrome : tout reste blanc) | white (Monochrome colours: everything stays white)
Volume de bois (échelle de couleurs) | Timber volume (colour scale)
Échelle de couleur sur la maquette (légende du volume de bois) | Colour scale on the model (timber volume legend)
Volume de bois | Timber volume
Milieux humides | Wetlands
Mes postes de chasse | My hunting stands
choisissez un symbole, puis cliquez sur la carte | choose a symbol, then click on the map
✏ Tracer un sentier ou un chemin | ✏ Draw a trail or a road
🏠 Choisir mon bâtiment | 🏠 Choose my building
Parcs et arbres | Parks and trees
Points de repère (églises, monuments…) | Landmarks (churches, monuments…)
Noms des quartiers gravés | Engraved neighbourhood names
Pistes cyclables | Bike paths
Limites de quartiers | Neighbourhood boundaries
Bâtiments | Buildings
Rues | Streets
Plus d’options | More options
Limites de l’Ontario | Ontario boundaries
Cantons (nom et contour) | Townships (name and outline)
Unités de gestion de la faune (UGF, « WMU ») | Wildlife Management Units (WMU)
Terres de la Couronne | Crown land
Parcs provinciaux et réserves | Provincial parks and reserves
Townships (nom et contour) | Townships (name and outline)
Paroisses (nom et contour) | Parishes (name and outline)
Lots historiques, 1 à 67 (nom et contour) | Historic lots, 1 to 67 (name and outline)
Zones de gestion de l’orignal | Moose management areas
Zones de gestion du cerf | Deer management zones
Zones de gestion de la faune | Wildlife management zones
Zone verte (terres surtout publiques) | Green Area (mostly public land)
Forêts provinciales | Provincial forests
Parcs et aires protégées | Parks and protected areas
Quarts de section (arpentage de l’Alberta) | Quarter sections (Alberta Township Survey)
Quarts de section et lots de rivière (arpentage du Manitoba) | Quarter sections and river lots (Manitoba survey)
Limites de lots (Service Nouveau-Brunswick, à titre indicatif) | Lot lines (Service New Brunswick, for reference only)
Limites de lots (ParcelMap BC, à titre indicatif) | Lot lines (ParcelMap BC, for reference only)
Limites de lots (pas offertes dans cette province) | Lot lines (not available in this province)
Lots et concessions (découpage d’origine des cantons) | Lots and concessions (original township survey)
Limites de lots (cadastre au Québec, lots et concessions en Ontario) | Lot lines (cadastre in Quebec, lots and concessions in Ontario)
(sur la carte et la maquette imprimée ; pas dans l’aperçu 3D) | (on the map and the printed model; not in the 3D preview)
⛰ Importer le tracé de votre randonnée ou course (fichier GPX) | ⛰ Import the track of your hike or race (GPX file)
Taille, couleurs et cadre | Size, colours and frame
Votre maquette en 3D s’affiche à côté : tournez-la pour tout voir. L’onglet « Au mur » la montre accrochée. Le cadre, artisanal et fait à la main (bois de 30 mm vu de face, 18 mm d’épais), ajoute 30 $. | Your model appears alongside in 3D: turn it to see every side. The “On the wall” tab shows it hanging. The handcrafted frame (30 mm wide seen from the front, 18 mm thick) adds $30.
Je commande | I order
Commander | Order
Partager | Share
Sources : © | Sources: ©
Parcs | Parks
Socle | Base
· ville | · city
Ce que vous voyez est ce que vous recevez : votre maquette est fabriquée exactement comme cet aperçu. | What you see is what you get: your model is made just like this preview.
Partager un lien de visualisation | Share a preview link
Voir ma maquette au mur | See my model on the wall
Commander cette maquette | Order this model
Sources et avertissement | Sources and disclaimer
Sources des données et avertissement | Data sources and disclaimer
contributeurs OpenStreetMap | OpenStreetMap contributors
(fond de carte, plan des villes, noms des lacs, descentes et quais ; licence ODbL) · Bâtiments : | (base map, city plans, lake names, boat launches and docks; ODbL licence) · Buildings:
(OpenStreetMap, Microsoft, Google, Esri ; licence ODbL) · Tuiles | (OpenStreetMap, Microsoft, Google, Esri; ODbL licence) · Tiles
· Gouvernement du Québec, licence | · Government of Quebec, licence
Avertissement : | Disclaimer:
la maquette Georama est une représentation artistique de données géographiques réelles. Elle est fournie à titre illustratif seulement et ne peut servir à des fins officielles, légales ou de navigation (arpentage, délimitation de propriété, transaction, chasse ou pêche en territoire réglementé, navigation sur l’eau, etc.). Les profondeurs, l’habitat et les autres couches sont des interprétations simplifiées de données publiques qui peuvent être incomplètes, imprécises ou dépassées. Georama n’est pas affiliée aux organismes cités, qui n’approuvent ni ce site ni ses produits. Pour toute information officielle, consultez les sources gouvernementales ou un arpenteur-géomètre. | a Georama model is an artistic representation of real geographic data. It is provided for illustration only and must not be used for official, legal or navigation purposes (surveying, property boundaries, transactions, hunting or fishing in regulated areas, navigation on water, etc.). Depths, habitat and the other layers are simplified interpretations of public data that may be incomplete, inaccurate or out of date. Georama is not affiliated with the organizations cited, which endorse neither this site nor its products. For any official information, consult government sources or a land surveyor.
Suivant | Next
Suivant : couleurs | Next: colours
Garantie de qualité 30 jours · Chez vous en environ 1 mois · Livraison incluse partout au Canada | 30-day quality guarantee · At your door in about 1 month · Free shipping anywhere in Canada
Commandée d’ici le 1er décembre : reçue pour Noël | Ordered by December 1: delivered in time for Christmas
Sans cadre | No frame
sans cadre | no frame
Cadre noir (+30 $) | Black frame (+$30)
Cadre blanc (+30 $) | White frame (+$30)
Cadre bois pâle (+30 $) | Light wood frame (+$30)
Cadre bois pâle | Light wood frame
Cadre noir | Black frame
Cadre blanc | White frame
Bois pâle | Light wood
bois pâle | light wood
Noir | Black
noir | black
Blanc | White
blanc | white
Boréal | Boreal
Sapinière | Fir Forest
Arctique | Arctic
Terre | Earth
Monochrome | Single colour
prix de base | base price
1. Vos couleurs | 1. Your colours
2. Votre cadre artisanal, fait à la main | 2. Your handcrafted frame
Préparation des couleurs… | Preparing the colours…
Auto (recommandé) | Auto (recommended)
×1 (réel) | ×1 (actual)
Aperçu indicatif : votre maquette finale est produite à partir de données LiDAR plus détaillées. Glissez pour tourner, molette ou pincement pour zoomer. | Indicative preview: your final model is made from more detailed LiDAR data. Drag to rotate, scroll or pinch to zoom.
moins de 50 | under 50
150 et plus | 150 and over
résineux denses | dense softwood
jeunes feuillus | young hardwood
inclus | included
~✓ Fond du lac disponible : | ✓ Lake bottom available:
~· Sur soumission | · By quote
les deux à moins de 50 m | both within 50 m
(zoomez pour l’afficher) | (zoom in to show)
Tirez pour agrandir ou réduire le cadre (proportions conservées) | Pull to resize the frame (proportions kept)
Tirez pour faire pivoter le cadre | Pull to rotate the frame
Territoire sélectionné. Déplacez le repère pour ajuster, tirez la poignée ⤡ pour agrandir ou réduire. | Area selected. Move the marker to adjust it, pull the ⤡ handle to resize it.
Territoire sélectionné. Déplacez le repère pour ajuster, tirez la poignée ⤡ pour agrandir ou réduire, la poignée ⟳ pour faire pivoter. | Area selected. Move the marker to adjust it, pull the ⤡ handle to resize it and the ⟳ handle to rotate it.
Adresse, rue, quartier ou ville | Address, street, neighbourhood or city
Cherchez votre ville ou votre quartier, puis placez le cadre sur le secteur à reproduire. Conseil : 2 km de large ou moins garde les bâtiments bien lisibles. | Search for your city or neighbourhood, then place the frame on the area to reproduce. Tip: 2 km wide or less keeps buildings easy to read.
⛰ Importer vos pistes GPS (sentiers, VTT, trappe) – fichier GPX | ⛰ Import your GPS tracks (trails, ATV, trapline) – GPX file
Ville, lac, numéro de lot (ex. 4 019 828) ou coordonnées GPS | Town, lake or GPS coordinates
Cherchez votre territoire (lac, chemin, numéro de lot ou GPS), puis placez le cadre sur votre secteur de chasse. | Search for your territory (lake, road or GPS coordinates), then place the frame on your hunting area.
Mes repères en 3D | My 3D markers
chaque repère sera un petit objet 3D imprimé et posé sur votre maquette (ex. cabane à sucre miniature) — choisissez-le, puis cliquez sur la carte | each marker becomes a small 3D object printed and placed on your model (e.g. a miniature sugar shack) — choose one, then click on the map
⛰ Importer vos sentiers (fichier GPX) | ⛰ Import your trails (GPX file)
Numéro de lot (plusieurs lots : séparez par une virgule), adresse ou lac | Address, lake, GPS or Quebec lot number
Entrez votre numéro de lot (sur votre compte de taxes) : votre terre sera encadrée automatiquement. Plusieurs lots ? Séparez les numéros par une virgule (ex. 4 019 828, 4 019 829). Vous pouvez aussi chercher une adresse ou un lac. | Search for your address, a nearby lake or GPS coordinates, then place the frame on your land. In Quebec, you can also enter your lot number (on your tax bill): your land is framed automatically. Several lots? Separate the numbers with commas (e.g. 4 019 828, 4 019 829).
chaque repère sera un petit objet 3D imprimé et posé sur votre maquette (ex. grange ou silo miniature) — choisissez-le, puis cliquez sur la carte | each marker becomes a small 3D object printed and placed on your model (e.g. a miniature barn or silo) — choose one, then click on the map
⛰ Importer un tracé (fichier GPX) | ⛰ Import a track (GPX file)
Numéro de lot (plusieurs lots : séparez par une virgule), adresse ou rang | Address, road, GPS or Quebec lot number
Entrez le numéro de lot de votre ferme (sur votre compte de taxes) : vos terres seront encadrées automatiquement. Plusieurs lots ? Séparez les numéros par une virgule (ex. 4 019 828, 4 019 829). Vous pouvez aussi chercher une adresse ou un rang. | Search for your farm’s address, road or GPS coordinates, then place the frame on your fields. In Quebec, you can also enter your lot number (on your tax bill): your land is framed automatically. Several lots? Separate the numbers with commas (e.g. 4 019 828, 4 019 829).
Mes coins de pêche | My fishing spots
choisissez un symbole (ex. votre record), puis cliquez sur la carte : les symboles choisis seront ajoutés sur votre maquette en 3D | choose a symbol (e.g. your record catch), then click on the map: the symbols you choose will be added to your model in 3D
choisissez un symbole, puis cliquez sur la carte : les symboles choisis seront ajoutés sur votre maquette en 3D | choose a symbol, then click on the map: the symbols you choose will be added to your model in 3D
🎣 Importer les points de votre sondeur ou GPS (Garmin, Lowrance, Humminbird…) – fichier GPX | 🎣 Import the points from your fish finder or GPS (Garmin, Lowrance, Humminbird…) – GPX file
Nom du lac ou de la rivière, ville ou coordonnées GPS | Lake or river name, town or GPS coordinates
Cherchez votre lac, puis cliquez sur « Choisir mon lac » : le cadre s’ajuste sur votre lac. Le fond est sculpté en relief lorsque le relevé officiel existe. | Search for your lake, then click “Choose my lake”: the frame adjusts to it. The bottom is sculpted in relief when an official survey exists.
Sommet, parc, sentier ou ville | Mountain, park, trail or town
Importez le tracé GPX de votre randonnée ou de votre course, ou cherchez un sommet, un parc ou un sentier. | Import the GPX track of your hike or race, or search for a mountain, a park or a trail.
les bâtiments et installations du site sont déjà en 3D (OpenStreetMap) ; ajoutez ici ce qui manque ou ce que vous voulez mettre en valeur : chaque repère devient un petit objet 3D. Georama peut aussi modéliser vos vrais bâtiments, précisez-le dans votre demande | the site’s buildings and facilities are already in 3D (OpenStreetMap); add here what is missing or what you want to feature: each marker becomes a small 3D object. Georama can also model your actual buildings, mention it in your request
Importer vos pistes, sentiers ou parcours (fichier GPX) | Import your runs, trails or courses (GPX file)
Adresse, nom du site, parc, station, golf ou numéro de lot | Address, site name, park, resort or golf course
Cherchez votre site (adresse, parc, station de ski, golf, projet immobilier…), placez le cadre, puis ajoutez vos bâtiments, pistes et sentiers. Georama vous envoie une soumission détaillée en 24 h ouvrables. | Search for your site (address, park, ski resort, golf course, real estate project…), place the frame, then add your buildings, runs and trails. Georama sends you a detailed quote within 24 business hours.
Cherchez votre site (adresse, parc, station de ski, golf, projet immobilier…), placez le cadre, puis ajoutez vos bâtiments, pistes et sentiers. Georama vous envoie une soumission détaillée en 24 h. | Search for your site (address, park, ski resort, golf course, real estate project…), place the frame, then add your buildings, runs and trails. Georama sends you a detailed quote within 24 hours.
Plan d’eau détecté | Water body detected
✓ Fond du lac disponible : | ✓ Lake bottom available:
Le relevé officiel du fond existe : il sera sculpté en relief sur votre maquette. | An official survey of the bottom exists: it will be sculpted in relief on your model.
~: carte du fond disponible | : bottom map available
Une carte du fond existe (version papier). Notre équipe la valide et vous reviendra par courriel. | A map of the bottom exists (paper version). Our team will check it and get back to you by email.
Remboursement garanti en cas de non-disponibilité. | Refund guaranteed if it is not available.
Ce lac n’a pas de relevé officiel du fond. Votre maquette aura un fond simulé, plus profond au centre et en pente douce vers les rives (représentation artistique). | This lake has no official survey of its bottom. Your model will have a simulated one, deeper in the centre and sloping gently toward the shores (artistic representation).
Recherche en cours… | Searching…
~Autres lieux du même nom : voyez la liste sous la recherche. | Other places with the same name: see the list under the search box.
Adresse introuvable. Essayez une ville proche ou cliquez directement sur la carte. | Address not found. Try a nearby town or click directly on the map.
La recherche est indisponible. Cliquez directement sur la carte. | Search is unavailable. Click directly on the map.
Sommet | Mountain
Colline | Hill
Falaise | Cliff
Vallée | Valley
Lac | Lake
Réservoir | Reservoir
Rivière | River
Baie | Bay
Île | Island
Chute | Falls
Péninsule | Peninsula
Forêt | Forest
Ville | City
Village | Village
Municipalité | Municipality
Localité | Locality
Quartier | Neighbourhood
Hameau | Hamlet
Adresse | Address
Rue | Street
Lieu | Place
Lieu-dit | Locality
Cap | Cape
Chenal | Channel
Col | Pass
Plage | Beach
Rapides | Rapids
Ruisseau | Stream
Mont | Mount
ABRIS | SHELTER
Abris | Shelter
Sol | Ground
Points de repère | Landmarks
Moins de 50 | Under 50
Parc | Park
Réserve autochtone | First Nations reserve
Crête | Ridge
Plan d’eau | Water body
Réserve | Reserve
Aire protégée | Protected area
Belvédère | Lookout
Lac – fond sondé | Lake – surveyed bottom
Résultats pour une orthographe proche : | Results for a similar spelling:
~). Ajustez le cadre au besoin | ). Adjust the frame as needed
~, puis cliquez sur « Choisir mon lac » pour l’encadrer exactement. | , then click “Choose my lake” to frame it exactly.
Aucun lieu trouvé. Essayez un autre nom, une ville proche, ou cliquez sur la carte. | No place found. Try another name, a nearby town, or click on the map.
Choisissez d’abord un territoire sur la carte. | First choose an area on the map.
Lien copié | Link copied
Placez d’abord votre zone sur la carte, puis choisissez votre bâtiment. | First place your area on the map, then choose your building.
Cliquez sur votre bâtiment dans la carte (rapprochez-vous au besoin pour bien le voir). | Click on your building on the map (zoom in if needed to see it clearly).
Cliquez sur votre bâtiment dans la carte (contour orange). | Click on your building on the map (orange outline).
Recherche du bâtiment… | Looking for the building…
Aucun bâtiment à cet endroit. Rapprochez-vous et cliquez au centre du bâtiment. | No building here. Zoom in and click on the centre of the building.
Aucun bâtiment à cet endroit. Cliquez au centre de votre bâtiment (le mode choix reste actif). | No building here. Click on the centre of your building (selection mode stays on).
Votre bâtiment est sélectionné : il ressortira en orange sur la maquette. | Your building is selected: it will stand out in orange on the model.
Le service des bâtiments ne répond pas. Réessayez dans un instant. | The building service is not responding. Try again in a moment.
Le service des bâtiments est lent en ce moment. Cliquez de nouveau sur votre bâtiment dans quelques secondes. | The building service is slow right now. Click on your building again in a few seconds.
Choix du bâtiment annulé. | Building selection cancelled.
✕ Annuler le choix | ✕ Cancel selection
🏠 Mon bâtiment | 🏠 My building
Mon bâtiment | My building
(en orange sur la maquette) | (in orange on the model)
Mirador | Tree stand
Cache | Blind
Caméra | Trail camera
Saline | Salt lick
Camp | Camp
Chalet | Cabin
Chalet / camp | Cabin / camp
Puits | Well
Stationnement | Parking
~Adresse, ville, lac ou coordonnées GPS | Address, town, lake or GPS coordinates
~Cadastre : © Gouvernement du Québec, à titre indicatif | Cadastre: © Government of Quebec, for reference only
~Routes AQréseau+ MRNF | AQréseau+ roads MRNF
~, Relief LiDAR MRNF | , LiDAR relief MRNF
Maison | House
Grange | Barn
Étable | Livestock barn
Silo | Silo
Garage | Garage
Quai | Dock
Pont | Bridge
Cabane à sucre | Sugar shack
Moulin à scie | Sawmill
Barrière | Gate
Pavillon d’accueil / bâtiment principal | Visitor centre / main building
Usine / entrepôt | Plant / warehouse
Réservoir / silo | Tank / silo
Tour / cheminée / antenne | Tower / chimney / antenna
Remontée mécanique | Ski lift
Belvédère / point de vue | Lookout / viewpoint
Enseigne / entrée du site | Sign / site entrance
Mon record : doré | My record: walleye
Record – doré | Record – walleye
Mon record : truite | My record: trout
Mon record : brochet | My record: pike
Mon record : achigan | My record: bass
Record – truite | Record – trout
Record – brochet | Record – pike
Record – achigan | Record – bass
Coin de pêche | Fishing spot
Descente de bateau | Boat launch
Repère | Marker
~(glisser pour déplacer) | (drag to move)
~ajouté(e) : ce sera un objet 3D miniature sur votre maquette. | added: it will be a miniature 3D object on your model.
~Glissez le symbole pour l’ajuster. | Drag the symbol to adjust it.
Placez d’abord votre zone sur la carte, puis ajoutez vos postes. | First place your area on the map, then add your stands.
~Cliquez sur la carte à l’endroit exact : | Click on the map at the exact spot:
Mes postes | My stands
Lac sans nom | Unnamed lake
lac sans nom | unnamed lake
Cliquez au milieu de votre lac sur la carte (rapprochez-vous au besoin). | Click in the middle of your lake on the map (zoom in if needed).
Recherche du lac… | Looking for the lake…
Aucun lac trouvé à cet endroit. Rapprochez-vous et cliquez bien à l’intérieur du lac. | No lake found here. Zoom in and click well inside the lake.
Le service des lacs ne répond pas. Réessayez dans un instant. | The lake service is not responding. Try again in a moment.
~🎣 Mon lac : | 🎣 My lake:
~Votre lac est encadré. Ajustez au besoin (déplacer, agrandir ⤡, pivoter ⟳), puis ajoutez vos coins de pêche. | Your lake is framed. Adjust as needed (move, resize ⤡, rotate ⟳), then add your fishing spots.
Tracé affiché | Track shown
Tracé GPX | GPX track
~Votre tracé est encadré. Ajustez au besoin (déplacer, agrandir ⤡, pivoter ⟳). | Your track is framed. Adjust as needed (move, resize ⤡, rotate ⟳).
Ce fichier est trop volumineux (20 Mo maximum). | This file is too large (20 MB maximum).
Aucun tracé trouvé dans ce fichier. Exportez votre activité en GPX (Strava, Garmin, AllTrails…) et réessayez. | No track found in this file. Export your activity as GPX (Strava, Garmin, AllTrails…) and try again.
Impossible de lire ce fichier : vérifiez qu’il s’agit bien d’un fichier .gpx. | This file can’t be read: check that it is a .gpx file.
Sentiers et tracés : | Trails and tracks:
Placez d’abord votre zone (adresse ou numéro de lot), puis tracez vos sentiers. | First place your area, then draw your trails.
✔ Terminer le sentier | ✔ Finish the trail
Cliquez point par point le long du sentier, puis « Terminer » (Échap pour annuler). | Click point by point along the trail, then “Finish” (Esc to cancel).
Sentier ajouté. Vous pouvez en tracer un autre. | Trail added. You can draw another one.
Zone commandée affichée. Activez les couches pour l’examiner. | Ordered area shown. Turn on the layers to examine it.
Choisissez d’abord votre territoire sur la carte, puis cliquez sur « Commander cette maquette ». | First choose your area on the map, then click “Order this model”.
Redirection vers la commande… Votre lien de visualisation est aussi copié : au besoin, collez-le dans le champ « Lieu à géolocaliser ». | Taking you to your order… Your preview link has also been copied.
Quitter le plein écran | Exit full screen
Quitter le plein écran (Échap) | Exit full screen (Esc)
Plein écran | Full screen
Afficher la carte en plein écran | Show the map in full screen
Afficher l'aperçu 3D en plein écran | Show the 3D preview in full screen
Le service du cadastre ne répond pas. Réessayez dans un instant, ou cherchez une adresse. | The lot service is not responding. Try again in a moment, or search for an address.
Lot introuvable. Vérifiez le numéro (7 chiffres, ex. 4 019 828). | Lot not found. Lot number search works in Quebec only (7 digits, e.g. 4 019 828). Elsewhere, search for an address.
Lot introuvable. Vérifiez le numéro. | Lot not found. Lot number search works in Quebec only. Elsewhere, search for an address.
~Votre lot est encadré. Ajustez au besoin (déplacer, pivoter, largeur). | Your lot is framed. Adjust as needed (move, rotate, width).
~km (ajusté au lot) | km (fitted to the lot)
LiDAR, Ressources naturelles Canada (MNEHR, Licence du gouvernement ouvert – Canada) | LiDAR, Natural Resources Canada (HRDEM, Open Government Licence – Canada)
Terrain Tiles (Mapzen, AWS Open Data ; MNEC © Ressources naturelles Canada, SRTM, GMTED, ETOPO1), précision réduite | Terrain Tiles (Mapzen, AWS Open Data; CDEM © Natural Resources Canada, SRTM, GMTED, ETOPO1), reduced accuracy
~· Lacs et rivières : © contributeurs OpenStreetMap | · Lakes and rivers: © OpenStreetMap contributors
Choisissez d’abord un territoire sur la carte, puis cliquez sur « Voir ma maquette en 3D ». | First choose an area on the map, then click “View in 3D”.
Choisissez d’abord un territoire sur la carte, puis cliquez sur « Voir au mur ». | First choose an area on the map, then click “On the wall”.
Préparation de votre maquette en 3D… | Preparing your model in 3D…
Votre navigateur ne permet pas l’affichage 3D. | Your browser doesn’t support 3D display.
Les données d’altitude n’ont pas pu être chargées. Vérifiez votre connexion et réessayez. | The elevation data couldn’t be loaded. Check your connection and try again.
~LiDAR RNCan (Licence du gouvernement ouvert – Canada) | NRCan LiDAR (Open Government Licence – Canada)
~· Ombrage, lacs et rivières : LiDAR MRNF (CC-BY 4.0) | · Shading, lakes and rivers: LiDAR MRNF (CC-BY 4.0)
Plan de repérage · vous choisirez les couleurs de votre maquette à l’achat | Reference plan · you’ll choose your model’s colours at checkout
Roc et sommets | Rock and summits
~Aperçu indicatif des couleurs · relief sculpté en 3D sur la maquette | Indicative colour preview · relief sculpted in 3D on the model
~Profondeurs simulées : la maquette suivra la bathymétrie réelle | Simulated depths: the model will follow the actual bathymetry
~Pas de relevé officiel pour ce lac : fond simulé sur la maquette | No official survey for this lake: simulated bottom on the model
Chargement du plan de la ville… | Loading the city plan…
~Plan : © contributeurs OpenStreetMap · Relief et plans d’eau : LiDAR MRNF (CC-BY 4.0). | Plan: © OpenStreetMap contributors · Relief and water: LiDAR MRNF (CC-BY 4.0).
Bâtiments, rues et parcs sculptés en 3D sur la maquette | Buildings, streets and parks sculpted in 3D on the model
~Fond : © contributeurs OpenStreetMap · Relief, lacs et rivières : LiDAR MRNF (CC-BY 4.0) | Base map: © OpenStreetMap contributors · Relief, lakes and rivers: LiDAR MRNF (CC-BY 4.0)
Retour à la carte | Back to the map
Afficher le plan | Show the map
Afficher la vue satellite | Show the satellite view
Votre maquette en centre de table | Your model as a centrepiece
Table de chalet | Cabin table
Votre maquette en 3D | Your model in 3D
Illustration : votre maquette Georama posée sur une table de chalet. Représentation artistique. | Illustration: your Georama model on a cabin table. Artistic representation.
Comptoir d’accueil d’un attrait touristique | Welcome desk of a tourist attraction
Votre maquette au comptoir d’accueil | Your model at the welcome desk
Votre maquette en salle de conférence | Your model in a conference room
Illustration : votre maquette Georama posée sur le comptoir d’accueil d’un attrait touristique. Représentation artistique. | Illustration: your Georama model on the welcome desk of a tourist attraction. Artistic representation.
Choisissez d’abord votre lieu sur la carte. | First choose your place on the map.
La 3D n’a pas pu être préparée. Vérifiez votre connexion et réessayez. | The 3D view couldn’t be prepared. Check your connection and try again.
Lot, coteaux, ruisseaux, cabane | Lot, hillsides, streams, sugar shack
Habitat, postes, sentiers | Habitat, stands, trails
Profondeurs, fosses, quais | Depths, deep holes, docks
Rues, bâtiments, parcs | Streets, buildings, parks
Randonnée, course, tracé GPS | Hiking, running, GPS track
Champs, drainage, bâtiments | Fields, drainage, buildings
Parcs, ski, golf, immobilier, municipalités | Parks, ski, golf, real estate, municipalities
Ma terre | My land
Mon territoire | My territory
Mon lac | My lake
Mon quartier | My neighbourhood
Mon sommet ou sentier | My mountain or trail
Mon site | My site
Ma ferme | My farm
Lieu choisi sur la carte | Place chosen on the map
Sur mesure | Custom
de 20 à 200 cm de côté | 20 to 200 cm per side
sur soumission | by quote
Sur soumission | By quote
Taille de la maquette | Model size
Taille | Size
Format | Format
Ajouts | Features
Maquette | Model
Lots | Lots
Largeur (cm) | Width (cm)
Hauteur (cm) | Height (cm)
Le rendu à l'écran garde le format 10 × 12 ; votre soumission montrera le vrai format et ses plaques. | The on-screen preview keeps the 10 × 12 format; your quote will show the actual size and its plates.
Le format classique, sur un mur ou une table. Les grands formats sont assemblés de plusieurs plaques ; le cadre est en option. | The classic size, on a wall or a table. Large formats are assembled from several plates; the frame is optional.
Le format classique, sur un mur ou une table. Les grands formats sont assemblés de plusieurs plaques, cadre inclus. | The classic size, on a wall or a table. Large formats are assembled from several plates.
~Le prix est établi dans la soumission. | The price is set in the quote.
~Sur soumission, dès 549 $ | By quote, from $549
Choisissez d’abord votre lieu : cherchez-le ou cliquez sur la carte. | First choose your place: search for it or click on the map.
Cherchez votre lieu ou cliquez sur la carte pour placer votre maquette. | Search for your place or click on the map to position your model.
Choisissez d’abord votre site sur la carte. | First choose your site on the map.
Demander ma soumission | Request my quote
À choisir | To choose
~plaques assemblées | plates, assembled
Rien à payer maintenant : Georama vous envoie une soumission PDF détaillée en 24 h ouvrables, avec une première vue 3D. Vous pourrez y ajouter vos plans, vos bâtiments et votre logo. | Nothing to pay now: Georama sends you a detailed PDF quote within 24 business hours, with a first 3D view. You can then add your plans, your buildings and your logo.
Rien à payer maintenant : Georama vous envoie une soumission PDF détaillée en 24 h, avec une première vue 3D. Vous pourrez y ajouter vos plans, vos bâtiments et votre logo. | Nothing to pay now: Georama sends you a detailed PDF quote within 24 hours, with a first 3D view. You can then add your plans, your buildings and your logo.
Taille sur mesure : rien à payer maintenant. Georama vous envoie une soumission en 24 h ouvrables, avec une première vue 3D de votre maquette. | Custom size: nothing to pay now. Georama sends you a quote within 24 business hours, with a first 3D view of your model.
Taille sur mesure : rien à payer maintenant. Georama vous envoie une soumission en 24 h, avec une première vue 3D de votre maquette. | Custom size: nothing to pay now. Georama sends you a quote within 24 hours, with a first 3D view of your model.
~Aperçu 3D gratuit, sans inscription · maquette imprimée dès | Free 3D preview, no sign-up · printed model from
Calcul de votre maquette en 3D… | Building your model in 3D…
Lecture du relief… | Reading the relief…
Lacs, rivières et routes… | Lakes, rivers and roads…
Couleurs et détails… | Colours and details…
Dernières retouches… | Final touches…
Ajout des arbres en relief… | Adding trees in relief…
Ajout des arbres… | Adding trees…
Bâtiments et détails… | Buildings and details…
Couleurs et rendu 3D… | Colours and 3D rendering…
Glissez pour tourner, pincez ou utilisez la molette pour zoomer. | Drag to rotate, pinch or scroll to zoom.
Aperçu à titre indicatif. | Indicative preview.
Fond du lac simulé : votre maquette aura le vrai fond du lac. | Simulated lake bottom: your model will have the real one.
Pas de relevé officiel pour ce lac : fond simulé sur la maquette. | No official survey for this lake: simulated bottom on the model.
Votre maquette finale sera plus précise. | Your final model will be more precise.
Le fond du lac est simulé ici : votre maquette reproduira le vrai fond du lac, beaucoup plus précis. | The lake bottom is simulated here: your model will reproduce the real one, in much finer detail.
Ce lac n’a pas de relevé officiel du fond : votre maquette aura un fond simulé (représentation artistique). | This lake has no official survey of its bottom: your model will have a simulated one (artistic representation).
Votre maquette finale sera plus précise, avec le relief LiDAR détaillé. | Your final model will be more precise, with detailed LiDAR relief.
aucune forêt | no forest
Bâtiments de ferme en 3D (maison, granges, étables, silos) | Farm buildings in 3D (house, barns, stables, silos)
Bâtiments en 3D (maisons, chalets, granges) | Buildings in 3D (houses, cottages, barns)
Ma maquette Georama | My Georama model
~Voici l'aperçu de ma maquette 3D Georama : | Here’s the preview of my 3D Georama model:
Cadastre : © Gouvernement du Québec, à titre indicatif | Cadastre: © Government of Quebec, for reference only
~Chemins et routes (MRNF, AQréseau+) | Roads (MRNF, AQréseau+)
~Parcelles agricoles : La Financière agricole du Québec (BDPPAD, CC-BY 4.0) | Farm parcels: La Financière agricole du Québec (BDPPAD, CC-BY 4.0)
~Licence du gouvernement ouvert | Open Government Licence
~Provinces : licences de données ouvertes de chaque gouvernement (phrases exactes sous « Sources ») | Provinces: each government’s open data licence (exact statements under “Sources”)
Phrases exigées par les licences : | Statements required by the licences:
Contient de l’information visée par la Licence du gouvernement ouvert – Canada. Contient de l’information visée par la Licence du gouvernement ouvert – Ontario. Contient de l’information visée par la Licence du gouvernement ouvert – Nouveau-Brunswick. | Contains information licensed under the Open Government Licence – Canada. Contains information licensed under the Open Government Licence – Ontario. Contains information licensed under the Open Government Licence – New Brunswick.
Fond du lac Saint-Jean : Ce produit a été conçu par Georama à partir de données dont la propriété intellectuelle appartient au Service hydrographique du Canada (SHC), ministère des Pêches et des Océans. Le présent produit ne satisfait pas aux exigences du Règlement de 2020 sur la sécurité de la navigation, sous la Loi de 2001 sur la marine marchande du Canada. Les cartes marines et publications émises par ou sous l’autorité du SHC doivent être utilisées afin de se conformer aux exigences de cette règlementation. Les droits d’auteur sur les données sont et demeurent la propriété de Sa Majesté le Roi du chef du Canada et ne doivent pas être vendus, concédés sous licence, loués, cédés ou donnés à un tiers. L’incorporation des données du SHC dans ce produit ne constitue aucunement une approbation du produit par le Service hydrographique du Canada, le ministère des Pêches et des Océans ou Sa Majesté le Roi du chef du Canada. | Lac Saint-Jean depths: This product was made by Georama and contains intellectual property of the Canadian Hydrographic Service (CHS) of the Department of Fisheries and Oceans. This product does not meet the requirements of the Navigation Safety Regulations, 2020 under the Canada Shipping Act, 2001. Charts and publications issued by or on the authority of CHS must be used to meet the requirements of those regulations. The copyright in the data are and remain the property of His Majesty the King in Right of Canada and shall not be sold, licensed, leased, assigned or given to a third party. The incorporation of CHS data in this product does not constitute an endorsement or an approval of this product by the Canadian Hydrographic Service, the Department of Fisheries and Oceans or His Majesty the King in Right of Canada.
~Contient de l’information du gouvernement : | Contains government information:
~contributeurs OpenStreetMap | OpenStreetMap contributors
~Ressources naturelles Canada | Natural Resources Canada
~Statistique Canada | Statistics Canada
~Service canadien des forêts | Canadian Forest Service
~Environnement et Changement climatique Canada | Environment and Climate Change Canada
~Agriculture et Agroalimentaire Canada | Agriculture and Agri-Food Canada
~Altitudes : | Elevations:
~(MNEHR, | (HRDEM,
~Canards Illimités Canada | Ducks Unlimited Canada
~Gouvernement du Québec | Government of Quebec
~Cultures 2025 : | 2025 crops:
~RNCan et provinces | NRCan and provinces
~RNCan et Ontario GeoHub | NRCan and Ontario GeoHub
~Hauteur de canopée LiDAR | LiDAR canopy height
~Limites de lots (cadastre au Québec) / | Lot lines (cadastre in Quebec) /
~Lots et concessions de l’Ontario | Ontario lots and concessions
~Townships | Townships
~Terres de la Couronne | Crown land
~Zones de gestion de la faune | Wildlife management zones
~Unités de gestion de la faune | Wildlife Management Units
~Zones de gestion de l’orignal | Moose management areas
~Zones de gestion du cerf | Deer management zones
~Limites de lots | Lot lines
~Quarts de section | Quarter sections
~Forêts provinciales | Provincial forests
~Parcs et aires protégées | Parks and protected areas
~Parcs provinciaux et réserves | Provincial parks and reserves
~Colombie-Britannique | British Columbia
~Nouveau-Brunswick | New Brunswick
~Nouvelle-Écosse | Nova Scotia
~Île-du-Prince-Édouard | Prince Edward Island
~Terre-Neuve-et-Labrador | Newfoundland and Labrador
~Territoires du Nord-Ouest | Northwest Territories
~Québec | Quebec
Bonjour, | Hello,
Je souhaite recevoir une soumission Georama Entreprise. | I would like a quote from Georama for organizations.
Organisation : | Organization:
Nom : | Name:
Téléphone : | Phone:
Type de projet (accueil, vente immobilière, consultation, cadeau d’affaires, boutique, autre) : | Project type (welcome desk, real estate sales, consultation, business gift, shop, other):
Échéance : | Deadline:
Budget approximatif : | Approximate budget:
Précisions (bâtiments, pistes, logo, plans à fournir) : | Details (buildings, runs, logo, plans to provide):
Échéance (cadeau, événement) : | Deadline (gift, event):
Précisions : | Details:
~Taille souhaitée : | Desired size:
~Ma zone : | My area:
Demande de soumission Georama Entreprise | Quote request – Georama for organizations
~Votre demande de soumission s’ouvre dans votre courriel. Si rien ne s’ouvre, écrivez à | Your quote request opens in your email app. If nothing opens, write to
~: le lien de votre zone est déjà copié, collez-le dans votre message. | : the link to your area is already copied, paste it into your message.
~Adresse, ville, lac, canton ou coordonnées GPS | Address, town, lake, township or GPS coordinates
Satisfait ou remboursé 30 jours · Chez vous en environ 3 semaines · Livraison 25 $ ou récupération gratuite | Satisfaction guaranteed or your money back for 30 days · At your door in about 3 weeks · Shipping $25 or free pickup
Démo : trouver son coin sur la carte | Demo: finding your spot on the map
Activer le son | Turn sound on
Couper le son | Turn sound off
Organisation : maquette découpée selon un territoire | Organizations: model cut to a territory (Quebec)
MRC ou comté | RCM or county
Lots du cadastre | Cadastre lots
Inclure les territoires non organisés (TNO) | Include unorganized territories
Périmètres d’urbanisation (automatiques) | Urban boundaries (automatic)
votre@courriel.ca | you@email.ca
Votre courriel | Your email
Pas prêt à commander ? Recevez votre maquette par courriel. | Not ready to order? Get your model by email.
M’envoyer ma maquette | Email me my model
Je veux aussi recevoir un rappel et les nouvelles de Georama par courriel. Désabonnement en un clic. | I’d also like a reminder and Georama news by email. Unsubscribe in one click.
C’est parti. Regardez votre boîte de courriel (et les indésirables). | It’s on its way. Check your inbox (and your junk folder).
L’envoi n’a pas fonctionné. Utilisez « Partager un lien de visualisation », juste en dessous. | It couldn’t be sent. Use “Share a preview link” just below.
Vérifiez votre adresse de courriel. | Check your email address.
Choisissez d’abord votre territoire sur la carte. | First choose your area on the map.
Envoi en cours… | Sending…
Besoin d’un coup de main ? | Need a hand?
Voir comment (18 s) | Show me how (18 s)
Comment trouver mon coin ? Voir la démo (18 s) | How do I find my spot? Watch the demo (18 s)
PEU PROFOND | SHALLOW
MI-PROFOND | MID-DEPTH
PROFOND | DEEP
FOSSE | DEEP HOLE
HAUT-FOND | SHOAL
Peu profond | Shallow
Mi-profond | Mid-depth
Profond | Deep
Fosse | Deep hole
Haut-fond | Shoal
NOURRITURE | FOOD
ABRI | SHELTER
FORÊT | FOREST
FORET | FOREST
EAU | WATER
LACS | LAKES
RIVIÈRES | RIVERS
RIVIERES | RIVERS
CHEMINS | ROADS
ROUTES | ROADS
SENTIERS | TRAILS
CÉRÉALES | GRAIN
CEREALES | GRAIN
FOIN | HAY
LÉGUMES | VEGETABLES
LEGUMES | VEGETABLES
FRUITS | FRUIT
ÉRABLIÈRES | SUGAR BUSHES
ERABLIERES | SUGAR BUSHES
MILIEUX HUMIDES | WETLANDS
Eau | Water
Chemins | Roads
Routes | Roads
Sentiers | Trails
Champs | Fields
Lignes de lot | Lot lines
Limites | Boundaries
: relief ombragé, lacs, rivières, ruisseaux et hauteur de canopée issus du LiDAR, carte écoforestière (habitat, érablières, volume de bois) et milieux humides d’intérêt, ministère des Ressources naturelles et des Forêts, via Forêt ouverte ; réseau routier AQréseau+ ; milieux humides potentiels et Géobase des bathymétries de lacs du Québec (fond des lacs), ministère de l’Environnement (MELCCFP) · Milieux humides détaillés : Canards Illimités Canada, via Données Québec (CC-BY 4.0) · Altitudes de l’aperçu 3D et noms officiels : Ressources naturelles Canada, Licence du gouvernement ouvert – Canada ; Terrain Tiles (Mapzen, AWS Open Data) · Recherche d’adresses : Photon (komoot) et Nominatim, données OpenStreetMap · Cadastre : © Gouvernement du Québec, affiché à titre indicatif seulement · En Ontario : contient de l’information visée par la Licence du gouvernement ouvert – Ontario (Ontario GeoHub : eau, fond des lacs, milieux humides, type de forêt, chemins, sentiers, drainage, lots et concessions, limites) et par la Licence du gouvernement ouvert – Canada (Service canadien des forêts : essence, âge et volume ; Agriculture et Agroalimentaire Canada : cultures ; RNCan : relief). Lots et concessions à titre indicatif seulement. | : in Quebec, shaded relief, lakes, rivers, streams and canopy height from LiDAR, ecoforest map (habitat, sugar bushes, timber volume) and wetlands of interest, ministère des Ressources naturelles et des Forêts, via Forêt ouverte; AQréseau+ road network; potential wetlands and Quebec lake bathymetry geodatabase (lake bottoms), ministère de l’Environnement (MELCCFP) · Detailed wetlands: Ducks Unlimited Canada, via Données Québec (CC-BY 4.0) · Elevations of the 3D preview and official names: Natural Resources Canada, Open Government Licence – Canada; Terrain Tiles (Mapzen, AWS Open Data) · Address search: Photon (komoot) and Nominatim, OpenStreetMap data · Cadastre: © Government of Quebec, shown for reference only · In Ontario: contains information licensed under the Open Government Licence – Ontario (Ontario GeoHub: water, lake bottoms, wetlands, forest type, roads, trails, drainage, lots and concessions, boundaries) and under the Open Government Licence – Canada (Canadian Forest Service: species, age and volume; Agriculture and Agri-Food Canada: crops; NRCan: relief). Lots and concessions for reference only.
~Relief, lacs et rivières : LiDAR MRNF (CC-BY 4.0) | Relief, lakes and rivers: LiDAR MRNF (CC-BY 4.0)
~sur la Signature jusqu’au 1er décembre inclus. Commandée d’ici là : reçue pour Noël. | on Signature models through December 1. Order by then: delivered in time for Christmas.
~Contient de l’information visée par la | Contains information licensed under the
`;
  // phrases à trous : motif français -> anglais
  const T1 = (s) => T(s);
  const REGLES = [
    [/^Étape (\d) sur (\d)$/, "Step $1 of $2"],
    [/^Suivant : (.+)$/, (m, a) => "Next: " + ({ lieu: "place", territoire: "territory", couleurs: "colours", taille: "size", ajouts: "features", commande: "order", commander: "order", "mes éléments": "my features", éléments: "features", "mon lieu": "my place", "mon territoire": "my territory", "ma terre": "my land", "mon lac": "my lake", "mon quartier": "my neighbourhood", "ma ferme": "my farm", "mon site": "my site", "mon sommet ou sentier": "my mountain or trail" }[a] || T1(a))],
    [/^Lots? (\d[\d\s, ]*)$/, (m, a) => (/,/.test(a) ? "Lots " : "Lot ") + a],
    [/^Recherche du lot (.+)…$/, "Looking for lot $1…"],
    [/^Trouvé : ([\s\S]+)$/, (m, a) => "Found: " + T1(a)],
    [/^Je souhaite recevoir une soumission pour une maquette sur mesure \((.+)\)\.$/, (m, a) => "I would like a quote for a custom model (" + T1(a) + ")."],
    [/^Demande de soumission : maquette sur mesure \((.+)\)$/, (m, a) => "Quote request: custom model (" + T1(a) + ")"],
    [/^Couleurs : (.+) · Cadre : (.+)$/, (m, a, b) => "Colours: " + T1(a) + " · Frame: " + T1(b)],
    [/^Lieu : (.+)$/, "Place: $1"],
    [/\((Sommet|Colline|Falaise|Vallée|Lac|Réservoir|Rivière|Baie|Île|Chute|Péninsule|Forêt|Ville|Village|Municipalité|Localité|Quartier|Hameau|Adresse|Rue|Lieu|Parc|Réserve|Réserve autochtone|Crête|Plan d’eau|Aire protégée|Belvédère|Lac – fond sondé)(?=[,)])/g, (m, a) => "(" + D.get(a)],
    [/^(.+?) ajouté\(e\) : /, (m, a) => T1(a) + " ajouté(e) : "],
    [/ : Sur mesure \(/, " : Custom ("],
    [/\((\d+) plaques?\)/, (m, n) => "(" + n + " plate" + (n > 1 ? "s" : "") + ")"],
    [/^(.+?) ajouté\. ?/, (m, a) => T1(a) + " added. "],
    [/^Maximum de (\d+) postes atteint\.$/, "Maximum of $1 markers reached."],
    [/^(\d+) points? de votre sondeur ajoutés? comme coins de pêche/, "$1 point(s) from your fish finder added as fishing spots"],
    [/ \(maximum de (\d+) : les (\d+) autres sont ignorés\)/, " (maximum of $1: the other $2 are ignored)"],
    [/\. Glissez-les pour ajuster, ou changez-les dans la liste\./, ". Drag them to adjust, or change them in the list."],
    [/^(.+), commencée le /, (m, a) => T1(a) + ", commencée le "],
    [/commencée le (\d+) (\S+)/, (m, j, mo) => "started " + ({ janvier: "January", février: "February", mars: "March", avril: "April", mai: "May", juin: "June", juillet: "July", août: "August", septembre: "September", octobre: "October", novembre: "November", décembre: "December" }[mo] || mo) + " " + j],
    [/^Format libre : environ (\d+) plaques? assemblées?, ([^.]*)\./, (m, n, c) => "Custom size: about " + n + " assembled plate" + (n > 1 ? "s" : "") + ", " + cadre(c) + "."],
    [/^Assemblée de (\d+) plaques, ([^.]*)\. Même territoire \(([^)]*)\), ([\d.,]+) fois plus grand : plus de détails\. Pour couvrir plus de terrain, agrandissez le cadre à l['’]étape 2\./, (m, n, c, z, k) => "Assembled from " + n + " plates, " + cadre(c) + ". Same area (" + z + "), " + k + " times larger: more detail. To cover more ground, enlarge the frame in step 2."],
    [/^(\d+) (élément|repère|tracé)s?$/, (m, n, q) => n + " " + { élément: "feature", repère: "marker", tracé: "track" }[q] + (n > 1 ? "s" : "")],
    [/(\d+) (élément|repère|tracé)s?(?![\p{L}])/gu, (m, n, q) => n + " " + { élément: "feature", repère: "marker", tracé: "track" }[q] + (n > 1 ? "s" : "")],
    [/^dès (.+)$/, "from $1"],
    [/(\d) plaques$/, "$1 plates"],
    [/^(🎣 .+) et (\d+) autres?$/u, "$1 and $2 more"],
    [/, au lieu de /g, ", instead of "],
    [/ · (\d+) plaques assemblées/, " · $1 plates, assembled"],
    [/\(zone de plus de ([\d,.]+) km : les arbres seraient trop petits, texture non imprimée\)/, "(area over $1 km: trees would be too small, texture not printed)"],
    [/^Limites offertes ici \((.+)\)$/, (m, a) => "Boundaries available here (" + T1(a) + ")"],
    [/^Orignal (.+)$/, "Moose $1"], [/^Zone cerf (.+)$/, "Deer zone $1"],
    [/^Fosse du (.+)$/, "Deep hole, $1"],
    [/^Outil Georama v/, "Georama tool v"],
    [/^Fond : /, "Base map: "],
    [/^Bois : (.+)$/, (m, a) => "Timber: " + a.replace("moins de", "under").replace(" à ", " to ").replace("150 et plus", "150 and over")],
  ];
  const cadre = (c) => c.replace(/^sans cadre.*/, "no frame").replace(/^cadre (.*?) (inclus|en option \(([^)]*)\))$/, (m, q, o, p) => (D.get(q.trim()) || q) + " frame " + (p ? "optional (" + p + ")" : "included"));

  const D = new Map(), MORCEAUX = [];
  const propre = (s) => s.replace(/[\s\u00a0\u202f]+/g, " ").replace(/'/g, "’").trim();
  LISTE.split("\n").forEach((l) => {
    const i = l.indexOf(" | "); if (i < 0) return;
    let fr = l.slice(0, i), en = l.slice(i + 3); const bout = fr[0] === "~"; if (bout) fr = fr.slice(1);
    fr = propre(fr); if (!D.has(fr)) D.set(fr, en); if (bout) MORCEAUX.push([fr, en]);
  });
  D.set("Suivant : couleurs", "Next: colours");
  MORCEAUX.sort((a, b) => b[0].length - a[0].length);
  const nombres = (s) => s
    .replace(/(\d{1,3}(?:[\s\u00a0\u202f]\d{3})*)(?:,(\d{2}))?[\s\u00a0\u202f]?\$/g, (m, a, c) => "$" + a.replace(/[\s\u00a0\u202f]/g, ",") + (c ? "." + c : ""))
    .replace(/(\d),(\d{1,2})(?=[\s\u00a0\u202f]?(?:km|m|cm|mm|×|x|po|%)|\s×)/g, "$1.$2")
    .replace(/(\d)([\s\u00a0\u202f]?)po\b(?!\p{L})/gu, "$1 in").replace(/« ?/g, "“").replace(/ ?»/g, "”");
  const memo = new Map(), manque = new Set(), brut = new Set();
  const FR = /[éèêàâîôûùçœÉÈÀÊÎÔÇ]|(?<!\p{L})(le|la|les|des|du|une|votre|vos|pour|dans|sur|avec|sans|cliquez|choisissez)(?!\p{L})/iu;
  function T(s) {
    if (!s || !/\p{L}|\$|\d,\d/u.test(s)) return s;
    if (memo.has(s)) return memo.get(s);
    const c = propre(s), av = s.match(/^\s*/)[0], ap = s.slice(av.length).match(/\s*$/)[0];
    let r = D.get(c);
    if (r === undefined) { const e = c.match(/^([^\p{L}\d«(~+$−-]+)(.+)$/u); if (e && D.has(e[2])) r = e[1] + D.get(e[2]); }   // symbole devant le texte
    if (r === undefined) {
      r = c;
      REGLES.forEach(([m, v]) => { r = r.replace(m, v); });
      MORCEAUX.forEach(([f, e]) => { if (r.includes(f)) r = r.split(f).join(e); });
      if (r !== c) r = r.replace(/ ([:;!?])(?=\s|$)/g, "$1");   // pas d'espace avant : ; ! ? en anglais
      if (r === c) { r = s.trim(); brut.add(r); }
      if (FR.test(r)) manque.add(r);
    }
    r = av + nombres(r) + ap;
    if (memo.size > 5000) memo.clear();
    memo.set(s, r); return r;
  }
  window.georamaT = T; window.georamaManquants = (tout) => [...(tout ? brut : manque)];

  // ---- la page : textes et attributs, au moment où ils apparaissent
  const ATTR = ["title", "placeholder", "aria-label", "alt"], fait = new WeakMap();
  const exclu = (e) => !e || !!(e.closest && e.closest("script,style,textarea,#prod,[translate=no]"));
  const texte = (n) => { if (fait.get(n) === n.data || exclu(n.parentElement)) return; const r = T(n.data); fait.set(n, r); if (r !== n.data) n.data = r; };
  const attrs = (e) => { if (!exclu(e)) ATTR.forEach((a) => { const v = e.getAttribute(a); if (v) { const r = T(v); if (r !== v) e.setAttribute(a, r); } }); };
  function passer(r) {
    if (r.nodeType === 3) return texte(r);
    if (r.nodeType !== 1 || exclu(r)) return;
    attrs(r); r.querySelectorAll("[title],[placeholder],[aria-label],[alt]").forEach(attrs);
    const w = document.createTreeWalker(r, 4); const l = []; while (w.nextNode()) l.push(w.currentNode); l.forEach(texte);
  }
  document.documentElement.lang = "en-CA";
  new MutationObserver((l) => l.forEach((m) => {
    if (m.type === "characterData") texte(m.target); else if (m.type === "attributes") attrs(m.target); else m.addedNodes.forEach(passer);
  })).observe(document.documentElement, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ATTR });
  passer(document.documentElement);

  // ---- légendes dessinées sur la maquette
  const P = CanvasRenderingContext2D.prototype;
  ["fillText", "strokeText", "measureText"].forEach((f) => { const o = P[f]; P[f] = function (t, ...a) { return o.call(this, typeof t === "string" ? T(t) : t, ...a); }; });

  // ---- recherche de lieux : noms officiels et adresses en anglais
  const lire = window.fetch;
  window.fetch = function (u, o) {
    if (typeof u === "string") {
      if (u.includes("geogratis.gc.ca/services/geoname/fr/")) u = u.replace("/geoname/fr/", "/geoname/en/");
      else if (u.includes("photon.komoot.io")) u = u.replace("lang=fr", "lang=en");
      else if (u.includes("nominatim.openstreetmap.org")) u = u.replace("accept-language=fr", "accept-language=en");
    }
    return lire.call(this, u, o);
  };
})();
