# Excellence pédagogique et analytique — LexAscend v0.6

## Objectif et périmètre

Transformer les résultats réellement observés en indications de travail utiles, sans confondre quantité d’activité, performance objective, auto-évaluation, appréciation formative de l’IA et niveau CECRL. Les fonctionnalités et l’évaluation C1 de la v0.5 restent indépendantes.

La nouvelle section **Bilan & progrès** accessible depuis le tableau de bord et le menu contient quatre onglets :

- Bilan de progression : périodes 7, 30 ou 90 jours, compétences, notions, difficulté des activités, tendance, couverture et priorités ; export CSV et impression/PDF via le navigateur.
- Lacunes & révisions : réponses objectives incorrectes, notion associée, dernier échec, récurrence, consolidation, lien vers une séance ciblée.
- Mini-leçons : 15 notions, avec règle, exemple en anglais adapté au contexte juridique/professionnel, piège fréquent et action de révision.
- Atelier rédaction : 12 reformulations Upgrade et 6 sujets BLUF, premier jet, retour de correction, révision, comparaison sur la même grille.

Le catalogue suivi comporte 236 activités contre 212 auparavant, dont 24 nouveaux QCM de transfert. Les difficultés A2–C1 attribuées aux activités sont des repères locaux d'entraînement, non des niveaux certifiés. Les cas de rédaction réutilisent les consignes et les modèles existants. Les nouvelles mini-leçons et exercices sont des exemples pédagogiques originaux, non des conseils juridiques.

## 1. Corrections et transfert

Dans les QCM classiques, exercices fondamentaux et parcours adaptatif, le retour distingue le choix de l’apprenant, la réponse correcte, la justification et la mini-leçon associée. Pour les lectures intégrées au parcours, des passages justificatifs du texte sont affichés lorsqu'ils sont disponibles et vérifiés. Pour les dictées, les différences de mots et les ajouts ne sont pas assimilés à des réponses correctes.

La révision par notion propose une séance de 10 minutes ciblée : elle privilégie les lacunes dues, puis les activités de transfert non vues, et utilise les activités déjà disponibles sur le même thème. Les nouveaux exercices de transfert non vus n'alourdissent pas les séances journalières habituelles ; après observation, ils peuvent être planifiés en révision. La première observation enregistrée de chaque activité par jour est conservée afin de ne pas effacer un échec avec une répétition immédiate.

## 2. Indicateurs et interprétation

| Indicateur | Méthode |
|---|---|
| Score objectif | Moyenne des dernières observations objectives distinctes de chaque item dans la période, tous les items ayant le même poids ; arrondi à l’entier |
| Couverture | Nombre d’items distincts observés (quel que soit le type de résultat) sur les 236 disponibles |
| Jours actifs | Nombre de dates distinctes avec au moins une observation enregistrée |
| Tendance | Score objectif descriptif par bloc de sept jours, avec nombre d’items distincts ; les compositions des tâches peuvent différer |
| Variation comparable | Écart moyen en points sur les mêmes items objectifs observés dans la période et celle qui précède, avec au moins trois items communs |
| Score IA | Moyenne séparée des dernières appréciations formatives IA par item, lorsque disponibles |
| Lacune active | Dernière observation objective inférieure à 70/100 |
| Erreur récurrente | Au moins deux dates distinctes d’échec pour l’item |
| En consolidation | Une réussite ultérieure (>= 70/100) après le dernier échec |
| Consolidée | Deux réussites ou plus à des dates distinctes après le dernier échec ; un nouvel échec rouvre la lacune |

Les statuts des lacunes utilisent l’ensemble de l’historique conservé, indépendamment de la période du tableau de bord. Les anciennes observations restent utilisables même si leur choix initial n’avait pas été sauvegardé. Une absence de données n’est jamais présentée comme zéro. Lorsque moins de trois items sont disponibles, le score descriptif est signalé comme reposant sur un échantillon limité. Les priorités favorisent les lacunes récurrentes, les autres lacunes actives et les notions à consolider. Les seuils 70/80 utilisés pour organiser le travail ne sont pas des seuils CECRL.

Les données issues des XP, des badges, du temps passé et des activités non notées ne sont pas transformées en scores objectifs. Le bilan ne modifie pas les décisions de l'évaluation C1. Il exploite l’historique adaptatif existant (borné à 2 000 observations) et ne reconstitue pas les données anciennes absentes.

## 3. Atelier de rédaction

Quatre critères entiers de 0 à 5, de même poids :

1. Fidélité au sens : faits, obligations, conditions et incertitudes.
2. Grammaire & syntaxe.
3. Anglais juridique & registre professionnel.
4. Clarté & efficacité.

Le total sur 100 vaut cinq fois la somme des quatre scores. Le modèle reçoit la consigne, les faits, le modèle de référence et le texte du jet soumis. Le retour doit justifier chaque critère avec un extrait réellement présent dans le texte, ou signaler explicitement une omission (score maximal de 3 sur ce critère). Si le format, la cohérence du total ou les extraits ne sont pas valides, aucune note n’est attribuée. Les extraits sont contrôlés après normalisation des espaces ; ce contrôle n'est pas une vérification sémantique indépendante.

L’apprenant rédige, demande une comparaison sans note ou une correction IA, puis soumet une révision réellement modifiée et compare ses deux jets. Sans clé API, l’intégralité de la boucle reste utilisable avec la grille, le modèle de référence et l’auto-révision, sans résultat chiffré fictif. La note IA, lorsqu'elle existe, reste formative ; elle ne constitue pas un examen officiel et peut varier entre deux appels.

### Confidentialité

Les brouillons et les retours complets restent temporaires sur la page, et sont effacés en quittant l’atelier. L’historique local conserve uniquement l’identifiant, la date, la consigne et les quatre scores de chaque jet noté (100 entrées maximum). Ces métadonnées figurent dans les sauvegardes JSON locales et les exports CSV concernés. Le nouvel historique détaillé de rédaction n'est pas diffusé par Firebase ; les observations adaptatives restent soumises au comportement de synchronisation existant. Une réinitialisation du profil efface l’historique local. Lorsqu’une correction IA est explicitement demandée, le jet est transmis à Gemini avec le contexte ; ne pas saisir de documents confidentiels ni de données clients.

## 4. Parcours de test manuel recommandé

1. Extraire entièrement le ZIP et lancer `Lancer-LexAscend.bat`. Aucun build n'est nécessaire.
2. Facultatif : importer une sauvegarde JSON de la v0.5 pour retrouver les observations adaptatives. Les comportements antérieurs au suivi adaptatif ne peuvent pas être reconstruits.
3. Ouvrir Bilan & progrès avec le profil actuel ou un profil vide. Explorer les périodes et exporter le CSV.
4. Répondre incorrectement à un QCM classique. Lire les explications, ouvrir la mini-leçon et vérifier l’apparition du thème dans Lacunes & révisions. Démarrer une séance ciblée.
5. Ouvrir une nouvelle lecture et vérifier le passage justificatif ; essayer une dictée et observer les mots ajoutés/manquants.
6. Ouvrir l’atelier de rédaction, choisir une reformulation ou un BLUF, écrire un premier jet, comparer au modèle et modifier le texte. Sans clé, aucune note ne doit apparaître.
7. Facultatif : renseigner une clé Gemini locale personnelle, retourner à l’atelier, demander explicitement la correction des deux jets et consulter leur écart formatif dans le bilan. N'utiliser que du texte fictif.
8. Recharger la page : les scores validés restent dans le profil, pas le texte des brouillons. Retester sur mobile.

Le rapport de vérification est dans [TESTS.md](TESTS.md). La version est livrée localement et n’a pas été publiée sur GitHub.
