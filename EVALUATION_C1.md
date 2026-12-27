# LexAscend 0.3 — Évaluation C1 formative (pilote)

## 1. Pourquoi changer le diagnostic ?

Dans la version 0.2, le diagnostic contenait 6 QCM (2 grammaire, 2 vocabulaire, 1 écoute d'une phrase, 1 choix d'ouverture d'e-mail), tous avec la bonne réponse en première position. Il ne recueillait pas de production écrite ou orale. Le tableau de bord affichait par ailleurs une classification CECRL calculée à partir des XP, de l'activité et d'autres indicateurs d'entraînement. Ces mesures renseignaient l'engagement et certains acquis mais ne suffisaient pas à démontrer C1.

La version 0.3 maintient les XP, la carrière, les succès, les contenus et l'ancien diagnostic en archive. Les anciens paliers d'activité sont renommés **étapes d'entraînement**. Ils ne produisent plus un niveau linguistique. Le quiz blanc, les emails BLUF, les upgrades et les entretiens écrits restent des exercices d'entraînement. Une erreur Gemini ou une réponse invalide ne donne plus une note inventée ni des XP sur ces trois évaluations de production.

## 2. Schéma de mesure

Deux sujets A et B, de conception originale. Les contextes alternent entre anglais professionnel/juridique et général ; toutes les informations indispensables figurent dans les documents ou consignes. Aucune question n'est générée à la volée. L'objectif est la compréhension de nuances, l'inférence, le point de vue, la cohérence des arguments et la communication, et non la connaissance préalable du droit.

| Compétence | Sujet A | Sujet B | Décision par sujet |
|---|---|---|---|
| Compréhension écrite | 2 documents, 10 QCM | 2 documents, 10 QCM | ≥ 8/10 et ≥ 3/5 pour chacun des documents |
| Compréhension orale | 2 extraits, 10 QCM | 2 extraits, 10 QCM | même seuil ; au moins une écoute complète par document |
| Expression écrite | 1 e-mail de conseil, 220–300 mots | 1 briefing de politique, 220–300 mots | chacun des 5 critères ≥ 3/4 aux deux corrections, sans désaccord éliminatoire |
| Expression orale | 1 prise de position puis 1 objection révélée ensuite | même structure avec un autre contexte | chacun des 6 critères ≥ 3/4 aux deux corrections, sans désaccord éliminatoire |

45–60 minutes sont conseillées par sujet, sans traducteur, notes, IA ni aide externe. Cette durée reste indicative : pas de surveillance ni de chronomètre éliminatoire. Chaque section validée est verrouillée ; pas de corrigé avant la fin. Les options sont mélangées à chaque ouverture et les scores sont calculés localement à partir des réponses exactes. Deux écoutes terminées par extrait au maximum. Un échec audio n'est pas compté comme une écoute terminée. Les textes audio ne sont pas affichés avant le corrigé.

Les seuils **8/10 et 3/4 sont des règles locales provisoires**, pas des seuils CECRL officiels. Les deux sujets n'ont pas encore été étalonnés ni établis comme équivalents psychométriquement. Ils ne permettent pas de déduire un niveau inférieur précis (A2, B1, B2…).

## 3. Grilles analytiques des productions

Les notes de chaque critère suivent ces ancrages opérationnels :
- 0 : aucune preuve, hors tâche sur le critère.
- 1 : performance limitée, environ B1 ou inférieure.
- 2 : performance substantielle mais inconstante, environ B2.
- 3 : prestation compatible avec le descripteur opérationnel C1.
- 4 : prestation solide et soutenue au regard de ce descripteur C1.

### Écrit
1. Consigne, argumentation et précision factuelle : répond au but, analyse les alternatives, distingue faits et hypothèses et n'invente pas de faits.
2. Organisation et cohésion : progression contrôlée et articulations appropriées.
3. Étendue et précision lexicale : formulation flexible, précise, adaptée aux questions complexes.
4. Maîtrise grammaticale : contrôle de structures variées ; erreurs rares.
5. Registre : choix de forme et ton adaptés au destinataire et à la situation.

### Oral
1. Développement et réponse à l'objection : argumentation, adaptation et réponse effective au contre-argument.
2. Cohérence : progression claire, exemples pertinents, liens entre les idées.
3. Étendue et précision lexicale : variété, précision, reformulation.
4. Maîtrise grammaticale : contrôle du discours complexe.
5. Aisance : discours soutenu, absence de recherche de mots continuellement perturbatrice.
6. Intelligibilité et maîtrise phonologique : articulation, accentuation, phrasé qui facilitent la compréhension ; l'accent étranger n'est pas pénalisé en lui-même.

Le navigateur vérifie la durée et rejette les fichiers vides, manifestement silencieux ou trop faibles. La prise de parole initiale doit durer idéalement 60–120 s (35–150 s acceptées) et la réponse à l'objection 30–75 s (15–100 s acceptées). Une réponse rédigée ne peut pas tenir lieu de production orale. Un enregistrement est converti en WAV mono 16 kHz avant envoi. Le contrôle de signal n'est pas une détection parfaite de parole : le modèle doit déclarer le contenu insuffisant/non évaluable si nécessaire.

## 4. Double correction et décision

Pour une production, deux requêtes séparées sont envoyées à Gemini avec la même consigne et les mêmes descripteurs, uniquement après consentement. Les deux évaluations proviennent du même service automatisé, pas de deux évaluateurs humains. Le niveau d'accord est un garde-fou, pas une preuve de fiabilité psychométrique.

Le programme exige exactement les clés de critères prévues, des entiers 0–4, des preuves et des commentaires. Une preuve citée à l'écrit doit être une sous-chaîne du texte fourni (casse et espaces normalisés). Les preuves orales sont appréciées par le modèle à partir des fichiers audio ; elles ne sont pas vérifiables automatiquement avec la même garantie. Une réponse invalide, non évaluable, une erreur réseau ou un quota épuisé donne **non évalué**, jamais une note calculée à partir du nombre de mots. La note retenue est le minimum des deux notes pour chaque critère. Un écart > 1 point, ou un désaccord sur le seuil 3/4, entraîne « à revoir », même si la moyenne serait favorable.

La décision n'est pas une moyenne : les quatre compétences doivent satisfaire les critères dans chacun des deux sujets inédits. La dernière tentative de chaque sujet est affichée. Un sujet ouvert auparavant est identifié comme déjà vu ; même avec de bons résultats après répétition, l'indication est « à confirmer ». En cas de partie manquante, le bilan reste incomplet. Les scores ne donnent ni XP ni crédits. Aucun résultat n'est affiché comme « certifié C1 ». Un succès sur deux sujets inédits affiche **indices C1 convergents** / **C1 indicatif**. 

Les corrigés, descriptifs, seuils et sources JavaScript sont publics ; stockage, horodatage et compteurs locaux peuvent être modifiés par l'utilisateur. Ce dispositif n'est donc pas conçu pour des décisions à fort enjeu ou la délivrance d'une attestation.

## 5. Données et fonctionnement

- Depuis le tableau de bord, ouvrir **Évaluation C1**, choisir le sujet et répondre aux parties.
- Compréhension écrite : aucune API nécessaire.
- Compréhension orale : voix anglaise disponible dans le navigateur ou génération Gemini TTS avec la clé enregistrée dans Profil & Sauvegarde. La voix et la qualité peuvent varier entre navigateurs, appareils et services ; il s'agit de synthèse vocale, pas d'un corpus d'oral authentique étalonné.
- Production : clé Gemini personnelle et connexion requises. Les deux corrections par production consomment du quota. Les échanges utilisent l'intégration Gemini déjà existante. Les évaluations réelles dépendent du modèle configuré, du service et de sa capacité à traiter l'audio. Aucune note de secours.
- Micro : serveur local (localhost/127.0.0.1) ou HTTPS, autorisation requise. Import audio possible si le micro ne fonctionne pas. Les brouillons et les enregistrements restent dans la mémoire de la session ; après accord, le texte/audio est transmis à Google. N'utiliser que des situations fictives, aucune donnée confidentielle. Les conditions de traitement côté Gemini dépendent du compte et du service.
- Le bilan numérique et les compteurs d'exposition au sujet sont conservés dans le profil local et dans les exports JSON. Ils sont exclus des nouvelles écritures dans la collection publique du classement Firebase. Une fermeture en cours de sujet demande confirmation ; les brouillons et audios de ce sujet ne sont pas sauvegardés.
- Les scores des évaluations 0.2 et les XP existants restent conservés ; l'ancien diagnostic ne peut pas passer en nouveau bilan.

## 6. Sources de référence et limites

- Conseil de l'Europe, *CEFR Companion volume*, 2020 : https://book.coe.int/en/education-and-modern-languages/8150-common-european-framework-of-reference-for-languages-learning-teaching-assessment-companion-volume.html
- Conseil de l'Europe, échelle globale (tableau 1) : https://www.coe.int/fr/web/common-european-framework-reference-languages/table-1-cefr-3.3-common-reference-levels-global-scale
- Conseil de l'Europe, aspects qualitatifs de l'oral (tableau 3) : https://www.coe.int/en/web/common-european-framework-reference-languages/table-3-cefr-3.3-common-reference-levels-qualitative-aspects-of-spoken-language-use
- Conseil de l'Europe, *Relating Language Examinations to the CEFR: A Manual*, 2009 : https://www.coe.int/en/web/common-european-framework-reference-languages/relating-examinations-to-the-cefr
- Google, documentation audio : https://ai.google.dev/gemini-api/docs/audio (consultée le 27 décembre 2026).

Les descripteurs du CECRL inspirent les tâches et la grille. Le Conseil de l'Europe n'accrédite pas cette évaluation et l'alignement ne résulte pas de la seule utilisation de descripteurs. Une vraie validation requiert notamment :
1. Relecture des items et distracteurs par des enseignants/évaluateurs qualifiés, analyse du construit.
2. Échantillon de candidats de niveaux B2/C1/C2 établis indépendamment et examen des résultats (difficulté, discrimination, qualité des distracteurs et fiabilité par compétence).
3. Double évaluation humaine d'échantillons écrits/oraux, mesure d'accord, comparaison avec les corrections automatisées et établissement défendable des seuils.
4. Équivalence des sujets et banque élargie, audio authentique multi-accents, tâche d'interaction spontanée en direct et médiation.
5. Suivi longitudinal, conditions de passation et accessibilité ; comparer l'indication LexAscend à un test reconnu indépendant.

Cette version est une amélioration technique, pédagogique et de transparence ; elle ne prétend pas résoudre à elle seule ces étapes de validation empirique.
