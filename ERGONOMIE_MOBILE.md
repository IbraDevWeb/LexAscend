# LexAscend v0.19 — espace d’étude mobile

## Ce qui change

- Jusqu’à 899 px, la barre latérale disparaît. La navigation inférieure présente cinq destinations : accueil, parcours, anglais, révision, menu. Le menu regroupe les 18 vues, y compris les espaces de culture, veille, oral, bibliothèque et carrière.
- Les navigateurs qui imposent un grand viewport de bureau à un écran tactile étroit disposent d’une correction de mise à l’échelle. Le navigateur conserve la possibilité de zoomer manuellement. Sans cette situation exceptionnelle, les règles responsive habituelles sont conservées.
- Titres et textes adaptés à la lecture ; formulaires rédigés à 16 px minimum, boutons de 44 px minimum et marges de sécurité pour les barres système. Les tableaux peuvent défiler à l’intérieur de leur zone.
- Sommaires des cours, listes d’ateliers oraux et carnet documentaire repliables sur mobile. Sur ordinateur, ils restent ouverts. Choisir un atelier oral ramène directement à son contenu. Les illustrations, animations pixel, données pédagogiques, corrections, progression et voix restent inchangées.
- L’ancien mode lecture reste disponible. Le lecteur podcast est placé au-dessus de la navigation. Les fenêtres de recherche, profil et diagnostic tiennent compte de la hauteur disponible.
- Le Service Worker sollicite une revalidation pour la page et charge les nouveaux fichiers au moment d’une installation, sans effacer la progression ni forcer un rechargement au milieu d’un exercice.

## Correctif v0.19.1
- Le marqueur pixel des onglets utilise les coordonnées CSS locales, sans cumuler la correction de zoom. Sa géométrie est bornée à la barre d’onglets.
- Culture & Histoire : onglet actif contrasté, barre sans débordement, filtres empilés sur les petits écrans. Les contenus et illustrations sont inchangés.

## Architecture
`src/services/mobile-layout.js` : politique pure de largeur et breakpoints. `src/app/mobile-runtime.js` : détection, accessibilité du menu et sommaires. `scripts/viewport-media.mjs` : miroir des media queries de largeur uniquement pour le cas du viewport forcé, avec conservation de la cascade et des règles d’impression/mouvement réduit. `src/styles/main.css` : édition compacte, navigation et ergonomie de lecture.

## Vérification
`npm test` : logique de sélection du viewport, génération CSS, présence de toutes les sections. `npm run test:e2e -- tests/mobile-layout.spec.js` : scénarios Chromium prévus en 320, 390, 430 px, rotation, menu et faux viewport de bureau à 980 px. La vérification visuelle sur un véritable téléphone reste nécessaire ; un test de politique de viewport n’est pas une preuve de rendu sur chaque version de Safari, Chrome ou Opera.
