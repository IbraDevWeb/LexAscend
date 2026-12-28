# LexAscend Édition — v0.8

## Intention

Le problème de la v0.7 était une identité superposée à une interface de type dashboard : logo dupliqué en grand, motif dans le panneau, fond sombre, tuiles et boutons multiples. Cette version ne cherche pas à multiplier les signes mais à construire une composition reconnaissable.

- Mot-symbole composé avec Newsreader, « Lex » romain et « Ascend » en italique outremer. Un seul mot-symbole visible dans la navigation sur chaque taille d’écran. L’icône PWA reste indépendante de la mise en page : remplacer ses fichiers ne modifie plus le visuel principal.
- Papier ivoire #F6F5F0, carbone #1A1C1B, outremer #273D99. Couleur d’accent sur les actions et les repères de navigation ; pas de dégradé ni de fond sombre derrière l’accueil.
- Composition en colonnes, espaces assumés et filets. Les activités sont devenues un index de liens, pas des tuiles. Les onglets du bilan sont des onglets soulignés et les indicateurs des colonnes de lecture.
- Visuel architectural monochrome généré spécifiquement pour le projet : escalier dans une bibliothèque, dont l’ascension représente l’apprentissage. Il s’agit d’une illustration générée, pas de la photographie documentaire d'un lieu identifié. Aucun logo ne figure dans l’image. Le WebP est local et précaché.
- Cinq petits carrés en mouvement ascendant dans la marge du visuel, animation finie en moins de trois secondes environ, respect de la préférence de réduction des animations. Sans vidéo, sans mouvement permanent.
- La navigation des 15 vues est conservée. Le thème gratuit garde l'identifiant historique oxford pour assurer la compatibilité des profils ; il s'appelle LexAscend Édition. Les autres thèmes acquis restent utilisables.
- Le logo actuel est une composition typographique utilisant les polices existantes, pas une police propriétaire dessinée sur mesure. Aucune vérification de disponibilité de marque n'a été effectuée.

## Références (consultées le 28/12/2026)

Ces références ont servi à choisir des principes, non à reproduire une interface ou des éléments graphiques :

- Pentagram, County Highway, https://www.pentagram.com/work/county-highway — composition modulaire et continuité entre expérience imprimée et numérique.
- Pentagram, Citizen, https://www.pentagram.com/work/citizen — typographie utilisée comme langage éditorial et vecteur de progression.
- Studio Dumbar/DEPT, DEMO 2019, https://studiodumbar.com/work/demo — mouvement construit comme partie du système d'identité.

## Implémentation

- `src/styles/main.css` bloc v0.8 : remplace la couche v0.7, conservant les styles fonctionnels des pages.
- `src/pages/dashboard.html` : composition éditoriale, onboarding et séances.
- `src/pages/home.js` : mêmes fonctions de configuration, lancement et reprise ; suppression du générateur de grille décorative.
- `src/components/sidebar.html`, `src/components/header.html` : logotype typographique. Les pictogrammes de navigation mobile sont conservés pour l'ergonomie tactile.
- `public/media/lexascend-architecture.webp` : illustration originale de 1200 × 900.
- `public/icon.svg`, `public/icon-192.png`, `public/icon-512.png` : icônes de l'installation, régénérables via `node scripts/generate-brand-icon.mjs`.

Le fonctionnement pédagogique de la v0.6 et l'onboarding de la v0.7 sont préservés. Le code est livré localement pour validation avant publication. Aucune modification du dépôt GitHub n'a été effectuée.
