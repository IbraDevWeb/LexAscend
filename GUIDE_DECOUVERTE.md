# LexAscend v0.26 — guide de découverte

Le nouvel accueil invite à suivre le guide, sans afficher une fenêtre bloquante à la connexion. Il permet aussi de configurer directement le parcours ou d'ignorer la visite. La visite est accessible de nouveau depuis l'accueil, la barre latérale, le menu mobile ou le profil.

## Neuf étapes pour un nouvel apprenant

1. Choisir un palier ou réaliser un repérage écrit facultatif : 3 à 12 questions originales de grammaire, lexique et compréhension écrite. Trois questions par bloc ; deux bonnes réponses permettent de passer au bloc suivant. La recommandation est le plus haut bloc franchi, avec A2 comme premier palier disponible. Ce repérage éditorial n'est pas un test CECRL calibré, ne mesure ni écoute ni expression et n'attribue ni XP, ni crédits, ni résultat C1. L'apprenant confirme ou modifie le palier.
2. Choisir la durée, la compétence prioritaire et l'objectif de travail.
3. Accueil : accueil et parcours (2).
4. Apprendre : anglais général et socle (2).
5. Pratiquer : entraînement, oral, dictées et dossiers (4).
6. Réviser : vocabulaire, erreurs et mémento (3).
7. Académie : MOOCs, culture, veille et bibliothèque (4).
8. Progression : bilan, carrière et duo (3), avec accès à l’évaluation C1.
9. Confirmer et lancer une séance réelle via le moteur adaptatif, ou enregistrer les réglages sans séance.

Chaque chapitre présente une situation à résoudre. Les fiches de section donnent leur rôle, et un exemple concret apparaît au toucher. Aucun chapitre ni quiz n'est imposé. Un profil déjà actif ouvre seulement la visite, sans modification de ses réglages ou de ses séances.

## Persistance et intégration

Le brouillon est local, dans `profile.onboarding.guide` (déjà exclu du profil cloud public) ; « Plus tard » et Échap permettent de reprendre. Les réponses et le résultat sont normalisés ; les données importées ne créent aucune note dans les historiques d'évaluation. Le résultat de repérage éventuellement confirmé reste sous `profile.onboarding.placement`, séparé de l'évaluation C1. La sélection des réglages ne prend effet qu'à la confirmation finale. Une séance active ou une progression restaurée ne sont jamais remplacées par le guide.

La fenêtre utilise le dialogue modal natif, avec focus, progression visuelle, défilement interne, commandes tactiles et palette jour/nuit. Les photographies existantes et pictogrammes pixel sont réutilisés ; aucun contenu pédagogique n'est retiré.

Depuis v0.26, un brouillon de visite de l’ancienne architecture reprend au début des six espaces, avec les réponses, le palier, les préférences et les choix de modules conservés. Une visite terminée ne se relance pas automatiquement.
