# Vérifications de la version modulaire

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
