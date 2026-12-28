# LexAscend 0.7 — identité « Ascend » et expérience d’apprentissage

Base : le ZIP local de la v0.6, Excellence pédagogique et analytique. Les 15 vues, corpus, mécanismes de correction, évaluation C1, veille, sauvegardes et outils de carrière sont conservés. Aucun push n'a été effectué.

## Direction artistique

LexAscend adopte un signe pixel ascendant : une flèche construite en marches et un trait d'assise. Il évoque une progression progressive et le socle des connaissances, sans dépendre de l'imagerie juridique de balance ou de tribunal. Ce signe a été dessiné pour ce projet ; aucune recherche de disponibilité de marque n'a été réalisée.

| Elément | Traitement |
|---|---|
| Vert encre | #17332E — identité, surfaces éditoriales et icône |
| Ivoire | #F3F3EB — toile de fond calme |
| Citron doux | #D9F58F — action principale et pixels lumineux |
| Typographie | Newsreader pour les titres éditoriaux, Inter pour l'interface et IBM Plex Mono pour les informations compactes |
| Mouvement | Révélation brève des vues, trajet pixel animé dans le panneau d'accueil, arrêt après deux cycles |
| Accessibilité | Contraste, focus clavier visible, vrais contrôles radio, étiquettes explicites, réduction des animations selon la préférence système |

La signature est reprise dans la marque de navigation, la barre du haut, l’accueil, le système de cartes et les icônes PWA. L’illustration principale est un motif CSS/HTML de 17 × 13 pixels ; aucun lecteur vidéo, requête CDN ni modèle externe ne sont nécessaires. Les photographies éditoriales existantes restent disponibles dans les contenus. Les thèmes déjà acquis restent utilisables grâce à leurs identifiants historiques, et le thème gratuit par défaut (identifiant technique historique oxford) porte désormais le nom Ascend Ivoire.

Le signe est livré en PNG 192 × 192 et 512 × 512 ainsi qu'en SVG pour préserver le kit PWA existant. Régénération des trois formats, sans dépendances supplémentaires : `node scripts/generate-brand-icon.mjs` depuis la racine.

## Accueil priorisé et divulgation progressive

L'ancienne vue d’ensemble est remplacée par une page focalisée sur les questions : **comment commencer ou reprendre ? quelle activité choisir ? où observer mes progrès ?**

- Le panneau principal propose l’onboarding, la reprise d’une séance existante ou la préparation d’une prochaine séance.
- Quatre raccourcis donnent accès à la formation, à l’entraînement, aux fiches et à l’oral.
- « Mon apprentissage » affiche uniquement les observations des 30 derniers jours. Sans observation, il présente un état vide explicite. Le score objectif apparaît sur l’accueil uniquement à partir de trois items objectifs distincts. Les résultats détaillés restent consultables dans Bilan & progrès, sans modification de leur méthode.
- L’évaluation C1 reste indépendante de l’activité et de l’XP. Une entrée dédiée ouvre les sujets, et les détails sont accessibles lorsqu’un historique existe.
- Les deux dernières publications juridique et économique apparaissent dans la veille, en dessous des activités.
- La carrière est accessible depuis le menu et un lien secondaire, mais les XP, quêtes, minuteur, binôme, sceaux, courbes, feuille de route et autres indicateurs de carrière ne saturent plus l’accueil. Les anciens modules sont réutilisés sous « Carrière & récompenses → Statistiques et outils de carrière ». Les coffres, jetons et boutique sont également conservés dans l’espace Carrière.
- Les badges de crédits, grade, série et C1 ne saturent plus la barre globale. Le minuteur n’y apparaît que lorsqu'il tourne. Les compteurs de fiches et d'erreurs sont masqués pour les profils sans activité.
- La navigation mobile donne un accès direct à Accueil, Parcours, MOOCs, Fiches et Veille ; les autres vues restent accessibles via Plus.

## Onboarding en deux étapes

1. Choisir un palier d'exercices A2, B1, B2, C1, ou « Je ne sais pas ». Aucun niveau n’est déduit de ce choix.
2. Choisir un rythme de 10, 20, 30 ou 45 minutes et, facultativement, une compétence prioritaire. La sélection par défaut est 10 minutes, toutes compétences.

Un palier explicite lance une séance personnalisée avec les réglages choisis. « Je ne sais pas » lance le **bilan de départ** existant, limité à 12 minutes estimées et jusqu'à quatre activités objectives ; le palier B1 est le point de départ du moteur, pas le niveau attribué au candidat. Le rythme et la priorité choisis servent aux séances suivantes. Un bilan ne constitue ni une évaluation C1 complète ni une décision CECRL.

Passer la configuration ouvre immédiatement le parcours habituel, sans créer de séance. Un profil sans activité peut rouvrir la configuration depuis l'accueil. Les profils ayant déjà des réponses, des activités historiques ou une séance enregistrée ne sont pas contraints à recommencer. En cas de retour durant les deux étapes, les choix temporaires sont conservés sur la page ; ils ne sont enregistrés définitivement qu'à la validation.

## Données, compatibilité et limites

- Le format de stockage et les clés API locales historiques demeurent compatibles. Les nouveaux états d’onboarding (pending, skipped, completed) sont normalisés ; le profil stocke le palier, le rythme et la priorité dans ses réglages adaptatifs existants.
- La configuration ne crée pas de points, de score ni de niveau. Le vrai moteur de séance décide des tâches, de la disponibilité et de résultats réels.
- Le statut d'onboarding et les réglages adaptatifs sont locaux et inclus dans les sauvegardes JSON, pas dans la collection publique du binôme Firebase. L’évaluation C1 et l’historique de rédaction restent séparés.
- Les fichiers du signe et le CSS sont précachés par la PWA. Les images du site et la veille locale restent disponibles comme auparavant.
- Tests avec des requêtes Gemini/Firebase simulées ; le comportement réel de ces services, les voix disponibles et le lanceur batch Windows restent à essayer sur l’appareil cible.

## Essai recommandé

Extraire le ZIP intégralement, double-cliquer sur `Lancer-LexAscend.bat`. Si une sauvegarde de la v0.6 est disponible, l’importer depuis le profil. Pour observer le parcours de départ sans écraser sa progression, utiliser un navigateur ou profil navigateur distinct. Tester ensuite la configuration avec et sans palier choisi, reprendre une séance après actualisation, ouvrir Bilan & progrès et les outils avancés de Carrière, puis essayer la navigation sur mobile. Activer la réduction des animations dans les paramètres système pour vérifier la variante statique.

Voir TESTS.md pour les vérifications et commandes de reproduction.
