# LexAscend — Académie · v0.10

## Corpus

- 10 MOOCs juridiques initiaux réécrits (30 chapitres).
- 17 dossiers Culture & Histoire dont les 8 sujets d'origine et 9 nouveaux dossiers de civilisations (51 chapitres).
- 6 études Commercial Awareness (12 chapitres).
- 93 chapitres de lecture, 186 questions à réponses expliquées, 309 entrées de vocabulaire bilingue, 93 encadrés de repères et détails.
- 33 activités de mise en ordre et 33 ateliers de rédaction avec réponse modèle.
- 24 applications complémentaires et 9 enquêtes historiques à partir de documents institutionnels.
- 67 références utilisées dans les chapitres ; les références supplémentaires de la frise sont aussi accessibles.
- 27 illustrations éditoriales générées, stockées en WebP et nettoyées des bordures de la planche d'origine. Une illustration générée est explicitement distinguée des documents authentiques accessibles chez les institutions sources.
- Temps estimé : 577 minutes (environ 9 h 37), à titre indicatif. Le calcul associe la longueur du texte (125 mots/min) à un budget d'exercices et d'atelier ; il ne s'agit pas d'une durée mesurée.

## Parcours d'utilisation

1. Choisir Culture & Histoire ou MOOCs depuis le menu.
2. Filtrer par thème (la recherche examine aussi le texte et les termes du cours), région/juridiction, ou statut si disponible.
3. Ouvrir un cours. Le sommaire affiche les chapitres acquis, les chapitres restent libres d'accès.
4. Lire le chapitre en anglais, ouvrir le lexique bilingue, écouter le texte ou un terme via le mécanisme audio existant. Ajouter un terme aux fiches de répétition espacée.
5. Les références (auteur/institution, titre, date si documentée, lien et date de consultation) se trouvent directement sous le contenu. Les enquêtes historiques disposent d'un lien vers la notice ou le document et proposent une question d'analyse, suivie d'une réponse à révéler.
6. Répondre aux deux questions de compréhension de chaque chapitre : choix incorrect expliqué, nouvel essai possible. Une fois la bonne réponse acquise, elle est conservée.
7. Dans la synthèse, ouvrir les repères chronologiques ou étapes, mettre les événements/étapes dans l'ordre avec les flèches, vérifier et rédiger une réponse personnelle à l'atelier. Le modèle permet l'autoévaluation sans note inventée.
8. Le cours est marqué terminé lorsque tous les chapitres ont leurs deux réponses correctes et que l'activité de mise en ordre est exacte. L'atelier libre ne constitue pas un examen.
9. Le carnet, le brouillon, les premières réponses, l'acquisition et la position sont persistants. Reprendre le cours depuis le catalogue. Le bouton Exporter produit le cours et ses notes en Markdown.

## Continuité

Le format local `lexascend_state_v3` reste inchangé ; le champ `profile.academy` est ajouté et normalisé. Les anciens états `moocDone`, `moocLessons`, `artRead`, `commDone` et les récompenses ne sont pas effacés. Une ancienne fiche validée ne valide pas automatiquement les nouveaux chapitres et ne distribue pas deux fois les anciennes récompenses. Les neuf nouveaux dossiers ont une progression de cours distincte des anciens huit indicateurs culturels : ils ne modifient pas les seuils historiques ni l'évaluation C1. Ils ne distribuent pas de nouveaux XP/Cr dans cette livraison. Les anciens mini-cours personnalisés sont présents sous « Mini-cours personnalisés » ; les anciennes lectures sont sous « Fiches d'origine et lectures personnalisées ». Ceux générés par Gemini sont identifiés comme non vérifiés.

La progression détaillée de l'académie, les notes et les brouillons restent locaux et sont inclus dans le JSON d'export. Ils ne sont jamais envoyés dans la collection publique du binôme Firebase. Les anciens identifiants de récompense restent synchronisés par le mécanisme historique. Les cours, médias et sources bibliographiques sont embarqués et consultables hors connexion après chargement/cache PWA ; l'ouverture des documents institutionnels, les voix réseau et la génération personnalisée exigent une connexion. La lecture et les quiz des cours éditoriaux n'exigent aucune clé API.

## Architecture éditoriale

- `src/data/academy-schema.js` : format d'un cours.
- `src/data/academy-moocs.js`, `academy-culture.js`, `academy-world.js`, `academy-commercial.js` : contenus.
- `src/data/academy-enquiries.js` : enquêtes et cas d'application.
- `src/data/academy-sources.js` : bibliographie avec date de consultation.
- `src/data/academy.js` : catalogue, recherche, durée, repères corrigés de la frise.
- `src/services/academy-progress.js` : validation, normalisation et récompenses idempotentes.
- `src/components/academy-reader.js` : lecteur et activités, commun aux trois sections.
- `public/media/academy/` : médias locaux ; les fichiers de publication et le service worker dérivent de la compilation.
- `tests/academy.test.js`, `tests/academy.spec.js` : tests unitaires et scénarios d'intégration.

## Périmètre et limites éditoriales

Le corpus est une introduction approfondie, originale et destinée à l'entraînement en anglais, non une formation universitaire certifiante ou un conseil juridique applicable à un dossier réel. Les cas hypothétiques sont identifiés comme illustrations. Les notions juridiques dépendent de la juridiction et de la date ; les textes et notices officiels liés sont à consulter pour une utilisation professionnelle. Les documents historiques cités peuvent comporter des incertitudes ; les illustrations générées ne servent jamais de preuves. Une relecture par spécialistes des différentes disciplines et civilisations serait utile avant une diffusion académique institutionnelle.
