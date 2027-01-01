# Consolidation technique — v0.33.0

Le septième chantier stabilise la plateforme existante, sans supprimer les cours, images, audios, sections ou animations. Le build GitHub Pages et le fonctionnement local restent compatibles.

## Démarrage et navigation

- Un registre unique ouvre le module demandé et exécute son cycle de sortie ; les modules masqués ne construisent plus leurs listes au démarrage.
- Les liens directs, l'historique et les documents de la bibliothèque utilisent une lecture de route commune et une liste de routes autorisées.
- La veille d'accueil conserve son aperçu ; sa page complète n'est construite qu'à l'ouverture. Les statistiques de carrière sont rendues à la demande.
- Les écritures DOM identiques sont évitées et le mouvement de gravure est regroupé sur les frames d'animation.

### Mesure reproductible locale

Exécuter npm run build, puis npm run benchmark:startup (Chromium installé ; exécutable configurable avec PLAYWRIGHT_CHROMIUM_EXECUTABLE). Comparaison avec v0.32.0, commit 8abe24e8249d9bc5fab2f22aad986b425afc5437 : cinq démarrages à froid par version dans Chromium, viewport 390 × 844, CPU ralenti 4×, service worker désactivé, requêtes externes bloquées. Médianes après apparition des deux liens de veille sur l'accueil.

| Indicateur | v0.32.0 | v0.33.0 | Variation |
|---|---:|---:|---:|
| Éléments DOM | 3 743 | 1 665 | −55,5 % |
| Éléments internes des modules masqués | 3 022 | 940 | −68,9 % |
| DOMContentLoaded (fin) | 3 554 ms | 2 430 ms | −31,6 % |
| Temps d'exécution des scripts | 1 215 ms | 585 ms | −51,9 % |
| Images demandées | 2 | 1 | −50 % |

Ces chiffres sont une mesure ponctuelle simulée, pas une garantie de temps de chargement sur un téléphone réel. Le corpus statique est toujours inclus dans le bundle principal : Vite signale encore un chunk supérieur à 500 kB. La réduction constatée porte surtout sur le travail initial de rendu, non sur la taille du téléchargement.

## Sauvegarde et récupération

Les exports portent maintenant schemaVersion: 1 ; les sauvegardes antérieures sans version restent lisibles. Un import valide structure, types et enregistrements personnels avant le remplacement. Une copie de la progression précédente est conservée à chaque import ou remise à zéro réussie. En cas de manque d'espace, l'import est refusé avant le remplacement du profil actif. Les anciennes données endommagées sont placées à part quand c'est possible ; à défaut, les écritures sont bloquées pour ne pas effacer l'original. Les copies sont exportables depuis Profil & Sauvegarde. Conserver un export indépendant reste recommandé : le stockage du navigateur peut être effacé. La limite du fichier importé est de 12 Mio ; le quota réel du navigateur peut être inférieur.

Les brouillons BLUF restent locaux ; ils ne sont plus envoyés dans la synchronisation Firebase. Le mode de lecture est inclus dans la sauvegarde. Les clés API, réglages Firebase et blobs audio ne font pas partie de l'export normal. Les fonctions de validation s'appliquent aussi aux nouveaux contenus générés ; des entrées incompatibles sont refusées au lieu de casser un écran.

## Audio

Le cache mémoire conserve au plus 36 extraits et 24 Mio de blobs, selon leur récence d'utilisation ; les URL temporaires sont libérées quand la lecture se termine ou est interrompue. Le cache IndexedDB et les bibliothèques Kokoro téléchargées restent distincts et ne sont pas supprimés par ce plafond.

## Publication

npm run prepare:pages compile puis vérifie la publication : 588 fichiers de distribution comparés octet par octet à la racine GitHub Pages, 158 ressources du précache vérifiées avec leurs empreintes SHA-256 (14 010 656 octets de shell, sans les gros packs Kokoro séparés). Le script est aussi exécutable seul : npm run verify:release.

Un workflow de qualité séparé vérifie les changements de code : tests unitaires, build et cohérence de la distribution, tests de navigateur de production et tests audio en développement. Il ne modifie pas la configuration du déploiement Pages et ne constitue pas, à lui seul, une règle de protection de branche. Les tests distants Gemini/Firebase avec de vraies clés et le rendu sur téléphone physique restent à vérifier.

## Résultats locaux

- JavaScript : 165/165 tests unitaires réussis.
- Collecteur Python : 7/7 tests réussis.
- Chromium en production : 103 réussis, 3 ignorés car réservés au développement, aucun échec (6,8 min).
- Chromium en développement : 3 tests audio réussis, 1 ignoré car réservé au service worker de production ; aucun échec.
- Compilation, synchronisation des fichiers Pages et contrôle d'intégrité : réussis.

Les tests de navigateur incluent les 18 modules, les dimensions mobiles de 320 à 430 px, les révisions, la navigation, la récupération après refus de stockage, les contenus en cache et le téléchargement réel d'un pack audio avec rechargement hors ligne.
