# LexAscend — Iconographie pixel, édition 0.16

Le système complète la direction artistique éditoriale sans remplacer les grandes illustrations ni répéter le logo. Les 58 pictogrammes d'action et de navigation sont dessinés sur une grille de 16 × 16 pixels ; les six vignettes sur une grille de 112 × 52 pixels. Encre, bleu outremer, laiton, pierre et bordeaux forment le vocabulaire commun. Une palette dédiée au thème nuit est incluse.

## Utilisation
- Navigation principale, mobile et en-tête : `<span class="px-icon" data-pixel="book" aria-hidden="true"></span>` avec un libellé visible ou accessible dans le bouton.
- Action existante : `data-pixel="notes"` sur une commande portant un libellé.
- Vignette : `<span class="px-vignette" data-pixel-scene="legal" aria-hidden="true"></span>`.
- Boutons favoris et lecture : l'illustration suit `aria-pressed`. Les états de données existants ne sont pas modifiés.
- Mouvement discret sur survol et pression ; les effets sont désactivés sous `prefers-reduced-motion: reduce`.

Les dessins sont des rectangles originaux à coordonnées entières dans `src/data/pixel-art.js`. Le script `npm run build:pixel` produit le CSS de manière déterministe, également lors de `npm run build`. Les SVG sont encodés dans le CSS ; aucune dépendance réseau, police d'icônes ou requête additionnelle. Les ressources d'illustration restent dans `public/media`.

## Contrôles
`node --test tests/pixel.test.js` vérifie les grilles, palettes, correspondances des rubriques, vignettes, états accessibles et génération. Le build normal met à jour les ressources de GitHub Pages et le cache hors connexion.
