# Chantier 1 — Apprentissage adaptatif (v0.5)

## Utilisation

Ouvrir **Ma séance du jour** depuis la vue d'ensemble ou **Parcours personnalisé** dans le menu (sur mobile : Plus).
- Le bilan de départ propose jusqu'à quatre tâches objectives : grammaire, vocabulaire, lecture et dictée. Il sert à prendre des repères, pas à certifier un niveau.
- Sélectionner 10, 20, 30 ou 45 minutes, une compétence ou toutes les compétences, et le palier initial A2/B1/B2/C1.
- Démarrer. Les corrections s'affichent après les réponses. L'étape suivante est accessible après une réponse effectivement corrigée, une auto-évaluation de fiche, une production écrite ou un enregistrement réécouté.
- Une réponse incorrecte compte comme exercice effectué, mais pas comme réussite. Passer une activité nécessite confirmation, ne compte pas comme réalisée. On peut abandonner la séance sans perdre les résultats déjà recueillis.
- Une séance en cours reste en mémoire après changement d'écran ou rechargement. Les réglages sont conservés. Une séance commencée la veille peut être reprise ; les dates de réponse utilisent la date locale réelle.
- Une fois terminée, une nouvelle séance peut être demandée. Les tâches ayant déjà fourni une observation aujourd'hui et celles dont la révision n'est pas encore due ne sont pas resélectionnées. Si la compétence choisie n'a plus de tâches disponibles, patienter ou changer de compétence.

## Corpus et modalités

212 activités : 40 exercices de socle, 48 QCM existants, 64 flashcards, 8 lectures, 22 dictées existantes, 12 reformulations, 6 nouveaux briefs oraux et 12 nouveaux exercices débutants (8 vocabulaire, 4 dictées). Les contenus C1 d'évaluation ne sont jamais réemployés comme exercices d'entraînement.

| Activité | Trace enregistrée | Modalité |
|---|---|---|
| QCM, socle, question de lecture | 0 ou 100 | Comparaison au corrigé préexistant |
| Dictée | 0 à 100 | LCS (mots en ordre), divisé par le plus grand nombre de mots (corrigé ou transcription) ; tolérance US/UK |
| Fiche | À revoir, Difficile, Mémorisé | Auto-évaluation, calendrier SM-2 partagé |
| Reformulation | Effectuée sans note, ou note IA (distincte) | Modèle de comparaison ou correction Gemini demandée par l'utilisateur |
| Oral | Effectué sans note | Enregistrement temporaire d'au moins cinq secondes et réécoute jusqu'à la fin |

Le parcours utilise aussi les résultats observés dans les anciens écrans QCM, socle, lecture, fiches retournées, dictée écoutée et non révélée, et corrections Upgrade valides. Les contenus personnalisés générés par l'utilisateur ou l'IA sont volontairement exclus du moteur de sélection de la v0.5. Les anciennes statistiques n'étant pas des historiques de premières réponses, aucune note historique n'est reconstruite. Les erreurs QCM existantes et le calendrier SM-2 sont utilisés comme signaux de sélection.

## Règles transparentes du moteur

- Le budget est une estimation de temps par activité : 1 min fiche, 2 min QCM, 3 min lecture et brief oral, 3 min dictée A2, 4 min dictée standard, 5 min reformulation. La séance peut durer moins si le corpus disponible est épuisé.
- Les révisions arrivées à échéance et les erreurs sont privilégiées ; la priorité de compétence tient compte des résultats récents, des domaines non observés et des éventuels résultats C1 en dessous des seuils ou à revoir (sans les convertir en note du parcours).
- En mode équilibré, le moteur recherche la diversité des compétences, puis remplit le budget restant. En mode ciblé, seules les tâches de la compétence choisie sont planifiées.
- Une seule première observation par item et par date locale influence le bilan. Les répétitions successives le même jour ne masquent donc pas la première erreur. Une nouvelle réussite un autre jour peut modifier le bilan.
- Le bilan objectif est la moyenne des résultats les plus récents pour au plus 12 items distincts par compétence. Une note de 0 est une observation réelle ; l'absence de note s'affiche « — ». Les auto-évaluations, corrections Gemini et productions sans note sont présentées séparément.
- Les résultats objectifs inférieurs à 70 % reviennent dès J+1 ; 70–89 % à J+2 ; 90–100 % à J+3, J+7, J+14 puis J+30 selon la succession de réussites. Les fiches utilisent le SM-2 existant, non deux calendriers. Les productions non notées reviennent après trois jours.
- Le palier de départ est une préférence, pas un niveau mesuré. Par compétence et palier, trois items objectifs distincts au minimum sont requis. Une moyenne des cinq derniers items distincts d'au moins 80 % autorise le palier suivant, en l'absence de résultats faibles à ce palier ; au plus 50 % au palier choisi ramène au palier précédent. Le moteur peut progresser jusqu'à C1 et choisit les tâches disponibles les plus proches du palier ciblé. Les exercices sans étiquette de niveau (lecture, oral, reformulation, fiches) ne se voient pas attribuer un niveau officiel.
- Ces règles sont des choix de conception locaux et modifiables, non des seuils scientifiquement étalonnés. La v0.3 d'évaluation C1 reste indépendante.

## Sauvegarde, confidentialité et récompenses

Structure locale `profile.adaptive` : réglages, observations minimales (identifiant d'item, date, catégorie de résultat, score ou auto-évaluation), séance active et historique (au plus 30 séances, 2 000 observations). Aucune phrase rédigée, transcription ou prise de parole n'est conservée dans ce champ. L'import/export JSON du profil inclut les observations ; les anciens exports restent compatibles. La réinitialisation du profil efface le parcours. Le champ `adaptive` est exclu du profil public Firebase. Le parcours seul n'entraîne pas d'écriture cloud immédiate. Les indicateurs d'achèvement des anciens modules restent compatibles avec leur partage historique.

La correction Gemini est facultative ; le texte saisi est envoyé à Google uniquement si l'utilisateur sélectionne cette option. Une réponse invalide ne donne pas de note. Ne jamais saisir de données client confidentielles. Les dictées utilisent une voix anglaise du navigateur si disponible, sinon Gemini si une clé est présente. Le microphone nécessite un navigateur compatible et une autorisation ; si la lecture ou la capture est indisponible, l'activité peut être passée sans fausse validation. L'audio oral ne quitte pas le navigateur.

Ce moteur ne crée pas de récompense automatique à la fin d'une séance, ni d'XP/crédits à répétition. Les indicateurs d'achèvement des tâches existantes sont mis à jour en cas de réussite, les mécaniques de récompense des anciens écrans restent inchangées. Ce choix privilégie les preuves pédagogiques et évite les bonus manuels ; il pourra être revu si une nouvelle règle de récompense est souhaitée.

## Architecture technique

- `src/services/adaptive-engine.js` : catalogue, schéma, résultats, priorités, calendrier, sélection, reprise et historique ; fonctions testables sans DOM.
- `src/services/adaptive-tracking.js` : remontée des observations depuis les modules classiques.
- `src/pages/coach.html`, `src/pages/coach.js`, `src/styles/main.css` : interface et activités.
- `src/data/adaptive.js` : nouveaux exercices A2 originaux.
- `src/state/profile.js`, `src/services/storage.js`, `src/services/firebase.js` : migration, persistance locale et exclusion du profil public.
- `tests/adaptive.test.js`, `tests/adaptive.spec.js` : tests du moteur et du navigateur.

## Limites à vérifier en utilisation réelle

Les notes objectives mesurent uniquement les tâches affichées ; une dictée n'évalue pas toute la compréhension orale, et un QCM ne mesure pas toute une compétence. Le passage par un palier ne valide pas le CECRL. Les notes IA ne sont pas des notes certifiées. Le bouton oral valide l'existence d'une capture réécoutée, pas la qualité du discours ni l'identité de son auteur. Les protections sont locales, ce n'est pas un examen anti-triche. Le moteur n'est pas synchronisé entre appareils via Firebase ; utiliser l'export/import pour transférer le parcours.
