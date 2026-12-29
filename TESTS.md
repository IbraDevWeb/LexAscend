# Vérifications v0.15 — Simulations professionnelles immersives

Base : commit `51ae86e41d1793d0162b7ca898313b11602a6c63` (inclut le dernier rafraîchissement de la veille).

| Vérification | Résultat |
|---|---|
| `npm test` | 86/86 réussis, dont 7 nouveaux tests de simulations |
| Collecteur RSS/Atom Python | 7/7 réussis |
| `npm run prepare:pages` | Réussi ; corpus simulations séparé, 80 ressources locales précachées |
| Serveur HTTP du build | 80/80 ressources servies, octets vérifiés ; identifiants HTML uniques et trois copies de la veille identiques |
| Playwright : `tests/simulation.spec.js` | Deux scénarios ajoutés ; exécution bloquée avant ouverture, binaire Chromium absent (`/usr/lib/chromium/chromium`) |

Le build émet un avertissement non bloquant sur la taille du module JavaScript principal. Le rendu et les interactions sur un navigateur réel, notamment le microphone, n'ont pas pu être vérifiés de bout en bout dans cet environnement. Les nouveaux tests couvrent les 6 dossiers, 24 pièces, 18 décisions et 54 branches, les préconditions de validation, les effets scénarisés, les brouillons, la clôture, la reprise, l'historique, la migration et l'intégration sans score dans le parcours.

---

# Vérifications v0.14 — Laboratoire oral

Base : commit `c99b1e5026fb66f1221a32847e78b25d90145919`.

| Vérification | Résultat |
|---|---|
| `npm test` | 79/79 réussis (6 nouveaux tests du laboratoire) |
| Collecteur RSS/Atom Python | 7/7 réussis |
| `npm run prepare:pages` | Réussi ; 79 ressources locales précachées |
| Serveur HTTP du build | 79/79 ressources servies, octets vérifiés ; identifiants HTML uniques et trois copies de veille identiques |
| Banques audio | 7/7 décodées par FFmpeg ; index des 145 extraits dans les limites des banques, aucun extrait silencieux |
| Playwright : `tests/oral.spec.js` | Deux scénarios ajoutés ; exécution bloquée avant ouverture, le binaire Chromium manque (`/usr/lib/chromium/chromium`) |

Le build émet un avertissement non bloquant sur la taille du module JavaScript principal. Le rendu navigateur, le microphone sur un appareil réel et la qualité subjective des voix synthétiques n’ont pas pu être vérifiés de bout en bout dans cet environnement. Les tests unitaires couvrent le catalogue, les médias, les voix disponibles, la correction, la transcription assistée, les preuves, les bilans et les budgets du coach. Sur un poste équipé : `npm ci`, `npx playwright install chromium`, `npm run build`, `npm run test:e2e -- tests/oral.spec.js`.

---

# Vérifications v0.13 — Parcours unifié

Base : commit `2812eb7ab58a10bc4628c9555a8d49152355b7c5`.

| Vérification | Résultat |
|---|---|
| `npm test` | 73/73 réussis, dont 7 nouveaux tests du parcours unifié |
| Collecteur RSS/Atom Python | 7/7 réussis |
| `npm run prepare:pages` | Réussi (build et préparation des fichiers GitHub Pages) |
| Serveur HTTP du build : cache, interface, copies de veille | 71/71 ressources HTTP 200 ; copies identiques |
| Playwright : `tests/unified.spec.js` | 2 scénarios ajoutés, bloqués au démarrage : exécutable `/usr/lib/chromium/chromium` absent |

Le build émet un avertissement non bloquant sur la taille du module JavaScript principal. Le rendu navigateur et l’interaction de bout en bout ne sont pas vérifiés dans cet environnement. Les nouveaux tests couvrent les identifiants, prérequis, budgets/rotation, reprises, révisions et preuves, la séparation des scores et les périodes de bilan.

---

# Vérifications v0.12 — Veille anglophone

| Contrôle | Résultat |
|---|---|
| Tests unitaires JavaScript | 66/66 réussis |
| Tests du collecteur Python | 7/7 réussis, avec données de test hors réseau |
| Collecte réelle du 29 décembre 2026 à 01 h 57 (Paris) | 13/13 flux, 152 publications |
| Compilation Vite et préparation GitHub Pages | Réussies |
| Vérification HTTP de la distribution | Les 71 ressources précachées répondent en HTTP 200 ; aucun identifiant dupliqué dans le HTML statique ; les trois snapshots sont identiques |
| Playwright | 5 scénarios tentés mais Chromium absent de l’environnement ; installation de Chrome for Testing refusée (HTTP 403). Aucun rendu interactif n'est présenté comme vérifié. |

Les tests couvrent les nouvelles rubriques, la compatibilité du carnet, les filtres cumulables, l'origine des liens, les dates, les archives et erreurs de collecte, le glossaire et la sélection équilibrée des deux domaines. Le workflow planifie deux collectes quotidiennes, sous réserve de GitHub Actions. Sur un poste équipé : `npm ci`, `npx playwright install chromium`, `npm run build`, `npm run test:e2e -- tests/watch.spec.js`.

---

# Vérifications v0.11 — Anglais général A2–C1

| Contrôle | Résultat |
|---|---|
| Tests unitaires anciens et nouveaux | 61/61 réussis, dont 6 nouveaux |
| Compilation Vite et préparation GitHub Pages | Réussies ; corpus et tableaux séparés |
| HTML compilé : identifiants dupliqués | Aucun détecté |
| Ressources précachées | 71 fichiers locaux, tous servis en HTTP 200 sur le serveur de test |
| Playwright | Trois scénarios ajoutés ; exécution bloquée avant ouverture, le binaire Chromium est absent (le lanceur /usr/bin/chromium existe mais /usr/lib/chromium/chromium manque). |

Les tests unitaires couvrent la structure des 40 chapitres, les 200 réponses de référence, les 16 tableaux, les 12 médias, la normalisation orthographique, les corrections successives, la progression, la recherche et la migration. Pour une vérification navigateur complète : `npm ci`, `npx playwright install chromium`, `npm run build`, puis `npm run test:e2e -- tests/english.spec.js`.

---

# Vérifications v0.10 — Académie, Culture & Histoire / MOOCs

| Contrôle | Résultat |
|---|---|
| Tests unitaires anciens et nouveaux | 55/55 réussis (6 nouveaux) |
| Compilation Vite et préparation GitHub Pages | Réussies ; corpus séparé du bundle principal |
| HTML compilé : identifiants dupliqués | Aucun détecté dans le HTML statique |
| Ressources locales précachées | 58, dont 27 illustrations de l'académie |
| Test navigateur | Tentative Playwright bloquée avant ouverture : exécutable Chromium absent de cet environnement. Vérification interactive et responsive à effectuer sur l'appareil cible. |

Les nouveaux tests unitaires valident la structure du corpus, les références HTTPS, les médias, les progressions dérivées des vraies réponses, les ordres valides, la migration et l'idempotence des récompenses. Trois nouveaux scénarios navigateur ont été ajoutés ; ils ne sont pas présentés comme exécutés. Pour les lancer sur un poste équipé : `npm ci`, `npx playwright install chromium`, `npm run build`, `npm run test:e2e -- --grep "Les dossiers du monde|Une erreur|Frise et Commercial"`.

Livraison locale de test, sans publication GitHub pour cette étape.

---

# Vérifications v0.9 — Mouvement éditorial et solde Cr

| Vérification | Résultat |
|---|---|
| Tests unitaires (dont 4 nouveaux) | 49/49 réussis |
| Compilation de production et fichiers GitHub Pages | Réussie |
| Scénarios navigateur | Non exécutés : Chromium indisponible, téléchargement Playwright refusé par le réseau de cet environnement |

Les quatre nouveaux scénarios de `tests/motion.spec.js` couvrent le solde Cr et le coffre, le fil d’Ariane et les groupes latéraux, la lecture et les fiches recto/verso, la frise et la fin de séance, ainsi que l’affichage mobile en mode mouvement réduit. Pour les exécuter : `npx playwright install chromium`, `npm run build`, puis `npm run test:e2e`.

---

# Vérifications de LexAscend 0.8 — édition (28 décembre 2026)

Base : version locale 0.7. Aucun push pendant cette livraison.

| Contrôle | Résultat |
|---|---|
| Compilation de production et fichiers GitHub Pages | Réussie ; 30 assets locaux précachés |
| Tests unitaires | 45/45 réussis |
| Scénarios de régression Playwright sur build final | 42/42 réussis |
| Accueil, mot-symbole typographique, illustration et onboarding | Vérifiés |
| Mouvement décoratif et préférence de mouvement réduit | Vérifiés |
| Largeurs de 320, 390, 1024 et 1366 px | Aucun débordement horizontal du document ni erreur JavaScript observés lors des contrôles de l'accueil |

Illustration architecturale de synthèse générée par IA, intégrée localement. Vérifications dans Chromium headless ; Gemini et Firebase simulés, sans clés API réelles. Le lanceur Windows et les autres navigateurs restent à vérifier sur l'appareil cible.

Commandes : `npm ci`, `npm test`, `npm run prepare:pages`, `npx playwright install chromium`, `npm run test:e2e`.

---

# Vérifications de LexAscend 0.7 — identité, ergonomie et onboarding (28 décembre 2026)

Base : version locale v0.6 (Excellence pédagogique et analytique). Aucun push pendant cette livraison.

| Contrôle | Résultat |
|---|---|
| Compilation de production et fichiers GitHub Pages | Réussie ; 29 assets locaux précachés |
| Tests unitaires anciens et nouveaux | 45/45 réussis (5 nouveaux) |
| Tests Playwright sur build final | 42/42 réussis (35 scénarios précédents + 7 nouveaux) |
| Premier accueil et absence de résultats fictifs | Vérifiés ; les widgets de carrière ont été déplacés |
| Onboarding à deux étapes et entrée directe dans le moteur | Vérifiés avec palier explicite et bilan de départ |
| Passage facultatif, retour et relance | Vérifiés après actualisation |
| Profil ancien avec 0 XP mais observations | Configuration non imposée et résultats antérieurs préservés |
| Statistiques déplacées, minuteur et accès au binôme | Vérifiés |
| Logo local, affichage mobile et animations réduites | Vérifiés ; 320 et 390 px sans débordement horizontal constaté |
| Tests de régression pédagogique, C1, veille, sauvegarde et PWA | Réussis |

Environnement : Node.js 24.24.0, Playwright et Chromium headless. Contrôle visuel sur ordinateur 1366 × 920 et mobile 390 × 844, contrôle de largeur à 320 et 1024 px. Aucune clé API réelle utilisée : Gemini, Firebase et certains usages audio sont simulés. Le lanceur Windows, les moteurs de navigateur autres que Chromium, les services externes et la compatibilité avec tous les périphériques restent à essayer sur l'appareil cible.

Tests nouveaux : `tests/onboarding.test.js`, `tests/design.spec.js`. Commandes de reproduction : `npm ci`, `npm test`, `npm run prepare:pages`, `npx playwright install chromium`, `npm run test:e2e`.

---

# Vérifications de LexAscend 0.6 — excellence pédagogique et analytique (28 décembre 2026)

Base : v0.5 publiée, commit `59d4847491ddda5a99cb30b5192329edc7d5f112`. Aucune écriture GitHub pendant cette livraison.

| Contrôle | Résultat |
|---|---|
| Compilation de production et fichiers GitHub Pages | Réussie ; 29 assets locaux précachés |
| Tests unitaires anciens et nouveaux | 40/40 réussis (13 nouveaux tests) |
| Tests Playwright sur build final | 35/35 réussis (28 scénarios précédents + 7 nouveaux) |
| Contrôle visuel ordinateur et mobile | Contrôlé sur écrans 1366 × 920 et 390 × 844 ; test de non-débordement réussi |
| Tableau de bord vide, périodes, export CSV | Vérifiés sans données fabriquées |
| QCM, choix d’origine et révisions ciblées | Vérifiés ; la première observation de la journée prévaut |
| Lecture, passage justificatif et correction détaillée | Vérifiés |
| Statuts des lacunes, dates et consolidation | Vérifiés ; deux réussites ultérieures distinctes requises |
| Atelier hors ligne | Réécriture réelle exigée, modèle sans note, texte non sauvegardé |
| Atelier avec IA | Réponse valide et invalide simulées ; extrait absent refusé, comparaison des deux jets et métadonnées privées vérifiées |
| Navigation mobile, anciennes fonctionnalités, PWA | Scénarios de régression réussis |

Environnement : Node.js 24.24.0, Playwright et Chromium headless. Les tests visiteurs n'appellent pas réellement Gemini ni Firebase, et utilisent notamment des simulations de synthèse vocale. La qualité de l'évaluation par un vrai modèle Gemini, le microphone physique, l'impression sur les différents navigateurs et le lanceur Windows doivent être vérifiés sur l'appareil utilisateur. Les seuils de suivi sont des conventions d'entraînement et non une calibration psychométrique ou une certification CECRL.

Tests supplémentaires : `tests/pedagogy.test.js`, `tests/pedagogy.spec.js`. Commandes de reproduction : `npm ci`, `npm test`, `npm run prepare:pages`, `npx playwright install chromium`, `npm run test:e2e`.

---

# Vérifications de LexAscend 0.5 — apprentissage adaptatif (28 décembre 2026)

Base : v0.4 publiée, commit `ae63837540013c3508b96c2c7bfa8cca94acf17d`. Aucun push n'a été effectué au cours de cette livraison.

| Contrôle | Résultat |
|---|---|
| Compilation de production et fichiers GitHub Pages | Réussie ; 29 assets locaux précachés |
| Tests unitaires anciens et nouveaux | 27/27 réussis |
| Tests Playwright sur build final | 28/28 réussis (21 anciens scénarios + 7 nouveaux) |
| Interface du parcours sur ordinateur et mobile | Contrôlée à 1366 × 920 et 390 × 844 ; pas de débordement horizontal constaté sur les vues testées |
| Sauvegarde, reprise, activité passée et abandon | Vérifiés en navigateur et par tests unitaires |
| Première erreur conservée, révisions et progression des paliers | Vérifiés par tests unitaires et navigateur |
| Rédaction hors ligne, correction IA valide et invalide | Vérifiées (API simulée) |
| Dictée : lecture requise et mots ajoutés pénalisés | Vérifiée avec une voix simulée |
| Oral : refus du microphone | Vérifié ; aucune activité enregistrée. Capture et écoute réelles à tester sur l'appareil utilisateur |
| Dispositif C1 et veille existants | Scénarios de régression réussis |

Environnement : Node.js 24.24.0, Playwright et Chromium headless. Aucun appel réel à Gemini ou Firebase dans les tests. La présence d'un micro physique, la voix locale disponible, le traitement effectif par Gemini et la compatibilité avec tous les navigateurs n'ont pas été vérifiés. Le résultat pédagogique ne constitue pas une calibration CECRL.

Les tests du moteur se trouvent dans `tests/adaptive.test.js`, les sept scénarios navigateur dans `tests/adaptive.spec.js`. Commandes : `npm ci`, `npm test`, `npm run prepare:pages`, `npx playwright install chromium`, `npm run test:e2e`.

---

# Vérifications de LexAscend 0.4 — expérience utilisateur et veille (27 décembre 2026)

Base locale : version C1 publiée, commit `37436180feeaccc42f24e7cc2b9857d64085c165`. Pas d’écriture GitHub pour cette étape.

| Contrôle | Résultat |
|---|---|
| Compilation finale et préparation GitHub Pages | Réussies ; 29 assets locaux précachés |
| Tests unitaires anciens et nouveaux | 16/16 réussis |
| Tests Playwright sur build de production final | 21/21 réussis |
| Tests Playwright sur serveur de développement | 18 réussis ; 3 tests PWA dépendant du build désactivés |
| Collecte réelle des flux RSS/Atom | 5/5 collectés ; 40 articles |
| Filtres combinés, recherche, favoris, notes, export | Réussis en navigateur |
| Hors connexion et sous-chemin /LexAscend/ | Réussis ; copie de veille et images disponibles, indication hors connexion |
| Contrôle visuel ordinateur 1366 × 920 et mobile 390 × 844 | Réussi sur accueil, veille et fiche mobile ; pas de débordement horizontal constaté sur les vues testées |
| Nouvelle planification GitHub Actions | Code préparé, non déployé ni exécuté sur GitHub |

Les scénarios de la v0.3 sont conservés. Trois tests unitaires supplémentaires figurent dans `tests/watch.test.js`, quatre tests navigateur dans `tests/watch.spec.js`. Les demandes Gemini et Firebase sont simulées, les cinq flux RSS/Atom ont été réellement collectés. Le sous-chemin GitHub Pages a été testé sur un serveur local, non sur la production. Le nouveau fichier batch Windows n’a pas été exécuté sur Windows ; le script Python a réellement collecté les flux dans l’environnement de test.

Relancer : `npm ci`, `npm run prepare:pages`, `npm test`, `npx playwright install chromium`, `npm run test:e2e`. Pour une collecte réelle : `python scripts/update-watch.py`.

---

# Vérifications de LexAscend 0.3 — évaluation C1 (27 décembre 2026)

Base GitHub vérifiée : `a609c52ddd86e93707cf3184995ade10ca412785`. Aucune écriture GitHub pendant la préparation et les tests de cette version.

| Contrôle final 0.3 | Résultat |
|---|---|
| Compilation et publication statique locale (`npm run prepare:pages`) | Réussies ; 26 ressources précachées |
| Tests unitaires anciens et nouveaux | 13/13 réussis |
| Tests navigateur (version compilée) | 17/17 réussis |
| Tests navigateur (serveur de développement) | 15 réussis ; 2 tests PWA volontairement désactivés |
| Simulation 2 sujets complets avec API et fichiers audio | Réussie ; seul C1 indicatif affiché, 0 XP |
| Clé absente, correction malformée, absence de compensation | Réussis ; aucune note artificielle |
| Anciennes productions : erreur Gemini | Réussie ; aucune note de secours ni XP |
| Installation PWA / manifest / sous-chemin /LexAscend/ | Réussis sur serveur local ; évaluation ouverte après rechargement hors ligne |
| Contrôle visuel ordinateur 1366 × 920 et mobile 390 × 844 | Modale lisible et défilante ; test mobile sans débordement horizontal |

Les 10 anciens scénarios de navigateur demeurent dans `tests/app.spec.js`. Les 7 nouveaux scénarios sont dans `tests/assessment.spec.js`, les 8 tests unitaires nouveaux dans `tests/assessment.test.js`. Les tests automatisés simulent Gemini, Firebase, la synthèse vocale de l'évaluation et les notes attribuées ; les fichiers WAV de test sont des signaux synthétiques, pas des échantillons de candidats. L'import et la conversion WAV sont testés ; la captation depuis un véritable microphone et la notation réelle par votre clé Gemini doivent être essayées sur votre appareil. Les tests fonctionnels ne constituent pas une validation psychométrique, pédagogique ni une certification CECRL. Les sources et le plan de validation figurent dans `EVALUATION_C1.md`.

Relancer : `npm ci`, `npm run prepare:pages`, `npm test`, `npx playwright install chromium`, `npm run test:e2e`.

---

## Historique : tests de la version 0.2 (architecture)
Date de validation : 27 décembre 2026.
Source : commit GitHub 2fa4ad0b709f6d57f5c8019633b57239674fea0b.
Les six fichiers d'origine ont été récupérés et leur SHA de blob Git contrôlé.

## Résultats

| Contrôle | Résultat |
|---|---|
| Installation propre (`npm ci`) | Réussie |
| Compilation de production (`npm run build`) | Réussie, 58 modules transformés |
| Tests unitaires (`npm test`) | 5 / 5 réussis |
| Tests navigateur, version compilée | 10 / 10 réussis |
| Tests navigateur, serveur de développement | 8 réussis ; 2 tests PWA volontairement désactivés |
| Sous-chemin GitHub Pages (`/LexAscend/`) | Chargement, raccourci vers les fiches et rechargement hors ligne réussis sur serveur HTTP local |
| Contrôle visuel ordinateur 1366 × 920 | Tableau de bord affiché correctement |
| Contrôle visuel mobile 390 × 844 | Navigation mobile présente ; aucune largeur excédentaire du document observée sur le tableau de bord |
| `npm audit` du lockfile fourni | 0 vulnérabilité signalée par le registre à la date du contrôle |

## Tests automatisés

### Unitaire (5 tests)
- Cardinalité et identifiants des corpus : 40 exercices fondamentaux, 48 QCM, 64 fiches, 10 MOOCs et 30 leçons.
- Format des profils et migration des clés de semaine.
- Intervalles de répétition espacée SM-2.
- Correction LCS des dictées et variantes UK/US.
- Dates ISO, JSON et échappement HTML.

### Navigateur (10 scénarios de production)
1. Navigation sur les 12 écrans, compilation CSS et absence d'erreur JavaScript observée.
2. QCM, carnet d'erreurs, XP, fiches et sauvegarde après actualisation.
3. Validation de MOOC, examen blanc et dictée.
4. Modification du profil, export JSON, import et persistance.
5. Intégration Gemini REST avec réponse **simulée**.
6. Navigation mobile et ouverture de la recherche globale.
7. Service worker et navigation après rechargement hors ligne.
8. Lecture de dictée via flux audio PCM **simulé** (silence de test).
9. Initialisation et synchronisation Firebase **simulées**.
10. Export du service worker réellement compilé.

Les mêmes tests ont été exécutés sur le serveur de développement, sauf les deux scénarios PWA dépendant d'un build.

## Environnement et limites

Node.js 24.24.0, npm 11.21.3 et Chromium headless avec Playwright. Les testeurs peuvent relancer les mêmes scénarios avec un Chromium pris en charge par Playwright.
Aucun appel à un vrai service Gemini ou Firebase n'a été effectué pendant ces tests. Aucun identifiant réel n'a été utilisé.
Les tests ne couvrent pas tous les clics possibles, ni tous les navigateurs et appareils. La simulation des services externes ne prouve pas leur disponibilité, la validité des modèles Gemini, les autorisations Firebase ni la conformité du traitement des données.
Le résultat de `npm audit` concerne les dépendances référencées par le registre ; il ne constitue pas un audit de sécurité applicative.
