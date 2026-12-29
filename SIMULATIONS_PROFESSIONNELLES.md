# LexAscend v0.15 — Simulations professionnelles immersives

Nouvelle section **Dossiers immersifs**, accessible par le menu, la recherche globale et l'itinéraire du coach.

| Affaire fictive | Domaine | Palier | Livrable |
|---|---|---|---|
| Project Northglass | Fusions-acquisitions | C1 | Mémo de comité d'investissement |
| The Harbour turbines dispute | Arbitrage international | C1 | Note des questions au tribunal |
| Alder & Reed — the first client call | Cabinet d'affaires | B1 | Courriel de suivi client |
| Meridian v. Bronze — the missing delivery | Contentieux commercial | B2 | Note précontentieuse et argumentation |
| Silkline — the cloud services agreement | Négociation contractuelle | B2 | Propositions de clauses et courriel |
| The Bridge Street interview | Entretien de recrutement | B1 | Présentation et réponse technique |

## Une affaire à instruire, et non une série de QCM

Chaque dossier possède un mandat, des interlocuteurs, une illustration éditoriale locale, quatre pièces rédigées en anglais, trois décisions associées à des preuves, une production finale et six expressions professionnelles. Au total : six dossiers, vingt-quatre pièces, dix-huit situations, cinquante-quatre événements conditionnels, six livrables et trente-six expressions.

Le choix d'une action ne suffit pas : une pièce doit avoir été réellement ouverte et citée, et une justification personnelle en anglais doit être rédigée (minimum 8 mots, dont 5 distincts). Après validation, l'événement et les commentaires associés au choix apparaissent. La suite reprend les trois étapes communes du dossier et conserve les conséquences du chemin choisi dans le journal ; il ne s'agit pas d'une conversation générative ou d'un moteur juridique probabiliste.

La production finale demande au minimum 45 mots et 15 termes distincts (les consignes indiquent une longueur cible propre à chaque dossier). Le modèle de comparaison et la checklist d'auto-relecture sont dévoilés après clôture. Les modèles illustrent une approche raisonnée issue du dossier initial et ne corrigent pas automatiquement toutes les branches ni le texte de l'apprenant.

La revue finale distingue la qualité de l'action sélectionnée selon les pièces fictives, les références attendues réellement citées et les mots rédigés. Une justification ou une rédaction suffisante en longueur n'est pas une preuve de compétence linguistique ou juridique. Les appréciations scénarisées ne constituent ni un niveau CECRL, ni une note C1, ni une prédiction d'issue juridique ou de recrutement.

Dans les trois affaires d'arbitrage, contentieux et recrutement, une répétition orale facultative est proposée : enregistrement de 45 secondes maximum puis réécoute, sur un navigateur compatible avec HTTPS ou localhost. Les prises audio sont transitoires, ne sont ni stockées ni envoyées, et sont libérées quand l'activité est quittée ou redessinée.

## Reprise, confidentialité et intégration

- Le dossier actif, les preuves consultées, les décisions et brouillons sont conservés dans le profil local ; la sauvegarde JSON habituelle peut les exporter/importer. Les brouillons et raisons ne sont pas transmis à Gemini ni à la collection Firebase publique.
- Les cinq dernières versions clôturées d'une affaire sont conservées lors des reprises. Le journal de décision et la production sont exportables en dossier texte. Recommencer une affaire non terminée nécessite une confirmation.
- Les six dossiers sont répertoriés dans le moteur de parcours (741 activités au total). Chaque clôture enregistre une production non notée, une seule observation par affaire et par jour. Ni XP, ni crédits, ni score linguistique ne sont ajoutés automatiquement.
- Les affaires longues sont proposées séparément dans l'itinéraire plutôt qu'imposées dans un budget de 10 ou 20 minutes ; elles ne génèrent pas d'échéance automatique de révision. Recherche et filtre de palier sont disponibles.
- Les illustrations sont des images locales déjà présentes dans le corpus LexAscend, choisies par sujet. Le design reprend la composition éditoriale, les pixels animés discrets et la réduction des mouvements selon les préférences système.

## Références méthodologiques

Les noms, dates de scénario, entreprises, courriels, clauses, montants, documents, procédures et conséquences sont entièrement fictifs. L'objectif est la pratique de l'anglais juridique et de l'analyse documentaire ; aucun dossier ne fournit de conseil juridique applicable à une affaire réelle.

Sources institutionnelles consultées le 29 décembre 2026, également accessibles depuis les dossiers :

- Solicitors Regulation Authority, [Statement of solicitor competence](https://www.sra.org.uk/solicitors/resources/continuing-competence/competence-statement/), notamment les compétences d'analyse, rédaction, prise de parole, négociation et communication.
- ICC Commission on Arbitration and ADR, [Controlling Time and Costs in Arbitration](https://iccwbo.org/wp-content/uploads/sites/3/2018/03/861-2-ENG-Controlling-Time-and-Costs-in-Arbitration.pdf), pour la préparation ciblée des questions et la proportionnalité.
- Ministry of Justice, England and Wales, [Practice Direction – Pre-Action Conduct and Protocols](https://www.justice.gov.uk/courts/procedure-rules/civil/rules/pd_pre-action_conduct), pour l'échange d'information et le traitement proportionné du différend. Les règles exactes restent propres aux juridictions et ne sont pas reproduites comme règles des cas fictifs.

## Architecture technique

`src/data/simulations.js` contient le corpus et les identifiants ; `src/services/simulation-engine.js` valide les transitions, la persistance et les rapports ; `src/pages/simulations.js` affiche le catalogue, les pièces, la rédaction et la revue. Les données privées sont normalisées dans le profil et exclues de la synchronisation publique. Le corpus possède un chunk de compilation dédié. Le module réutilise le service d'enregistrement local du laboratoire oral.

Tests : `npm test` ; scénarios UI : `npm run test:e2e -- tests/simulation.spec.js`.
