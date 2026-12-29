# LexAscend v0.14 — Laboratoire de langue et immersion orale

Depuis le menu **Laboratoire oral**, la nouvelle vue propose six ateliers, avec choix du palier A2, B1, B2 ou C1 :

| Atelier | Contenu |
|---|---|
| Phonétique | 12 cours (3 par palier), exemples API, gestes articulatoires, atlas de 44 phonèmes d’un modèle britannique pédagogique ; mots et exercices sonores. |
| Écoute active | 8 situations et 16 exercices de discrimination (8 paires de mots) ; réponses à choix ou à saisie libre. |
| Shadowing | 16 phrases graduées, modèle, enregistrement et écoute comparative. |
| Dialogues | 8 scénarios guidés, 3 échanges chacun, avec objectifs et modèles de réponse. |
| Accents | Royaume-Uni (Angleterre), États-Unis, Irlande, Australie et Écosse : même passage lu lorsque la voix régionale correspondante est disponible, et liens vers des locuteurs réels. |
| Podcasts | 8 mini-épisodes originaux, écoute segmentée, transcription interactive, questions et glossaires. |

Les 72 activités sont inscrites dans le catalogue adaptatif (735 au total). Les séances équilibrées peuvent inclure des exercices oraux adaptés au palier ; les ateliers déjà observés sont éligibles aux révisions dans les séances ciblées. Les activités existantes, y compris les conversations Gemini, sont conservées.

## Audio et confidentialité

Les 145 extraits du studio de secours sont synthétisés avec **Flite, voix slt US**, puis encodés en 7 banques MP3 mono (16 kHz, environ 2,8 Mo au total). Ce studio fonctionne sans clé API et les fichiers font partie du cache PWA. La synthèse intégrée n'est pas une collection de locuteurs humains. Pour reproduire les banques : `node scripts/build-oral-audio.mjs` avec FFmpeg compilé avec libflite et libmp3lame. Les scripts sont des textes pédagogiques originaux, non des enregistrements externes réhébergés. Voir `public/licenses/flite-voice.txt`.

Les voix de l'appareil sont proposées uniquement si elles correspondent à la variété sélectionnée. L'interface signale leur absence et ne prétend pas simuler un accent indisponible. Les voix de l'appareil peuvent utiliser un service réseau. Les deux modes Gemini TTS sont facultatifs, utilisent la clé déjà configurée et envoient le texte modèle au fournisseur ; l'accent demandé à la synthèse n'est pas garanti.

Dans les ateliers de shadowing et dialogue, le microphone n'est ouvert qu'après action explicite, sur HTTPS ou localhost. Une prise de voix dure au maximum 45 secondes ; un contrôle local rejette les fichiers trop courts, vides ou silencieux. L'enregistrement est conservé uniquement en mémoire pendant l'activité, pas envoyé, et libéré en quittant l'atelier. Les conversations Gemini historiques obéissent à leur propre fonctionnement, distinct du laboratoire.

## Validité pédagogique

- Les questions ne sont corrigeables qu'après lecture complète du document audio ; révéler la transcription avant correction convertit l'essai en entraînement non noté.
- Les saisies libres courtes sont corrigées selon les variantes prévues, pas par une IA. Une formulation valable non prévue peut ne pas être reconnue.
- Une production orale doit être enregistrée puis réécoutée ; sa qualité linguistique n'est pas notée automatiquement.
- Une première observation par item et par jour entre dans l'historique commun. Les erreurs d'écoute reviennent en révision et figurent dans les bilans. Les paires minimales seules ne font pas progresser le palier recommandé.
- Les niveaux sont des paliers de difficulté pédagogique, non une certification CECRL. Les dialogues sont des scénarios prédéfinis et non des conversations génératives.
- Les voix et la transcription API peuvent varier selon les locuteurs ; la transcription API documente une référence britannique large, tandis que le studio sans connexion utilise une voix US. L'atlas renvoie aux prononciations du dictionnaire pour comparaison.

## Références et accès aux accents authentiques

Sources de documentation consultées le 29 décembre 2026 ; les références sont également intégrées aux cours :
- International Phonetic Association, [The IPA Chart](https://www.internationalphoneticassociation.org/content/chart).
- Cambridge Dictionary, [Pronunciation symbols](https://dictionary.cambridge.org/help/phonetics.html).
- British Council LearnEnglish, [Listening](https://learnenglish.britishcouncil.org/free-resources/listening).
- British Council TeachingEnglish, [Weak forms](https://www.teachingenglish.org.uk/professional-development/teachers/teaching-knowledge-database/t-w/weak-forms), [Connected speech](https://www.teachingenglish.org.uk/professional-development/teachers/teaching-knowledge-database/c/connected-speech) et [Rhythm](https://www.teachingenglish.org.uk/professional-development/teachers/knowing-subject/rhythm).
- International Dialects of English Archive (IDEA), [archives de locuteurs](https://www.dialectsarchive.com/), fondées en 1998 : liens vers les cinq régions, écoute sur le site source (connexion nécessaire).

## Architecture

Corpus : `src/data/oral-lab.js`. Index des médias : `src/data/oral-audio-index.json`. Évaluation : `src/services/oral-learning.js`. Lecture : `src/services/oral-audio.js`. Prises locales : `src/services/oral-recorder.js`. Interface mutualisée avec le coach : `src/components/oral-exercise.js` et page `src/pages/oral-lab.js`. La composition éditoriale utilise les images locales existantes et des pixels animés respectant la préférence de réduction des mouvements.
