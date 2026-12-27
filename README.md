# LexAscend — expérience utilisateur & veille · v0.4

Version 0.4 : nouvelle présentation éditoriale, parcours plus accessibles sur ordinateur et mobile, veille juridique et économique anglophone avec carnet de lecture. Construite à partir du [commit 3743618](https://github.com/IbraDevWeb/LexAscend/commit/37436180feeaccc42f24e7cc2b9857d64085c165) (évaluation C1 publiée). Aucun changement apporté au référentiel C1, à ses grilles, aux seuils ni au stockage principal.

Voir [VEILLE.md](VEILLE.md) pour le fonctionnement, les sources et les limites, [EVALUATION_C1.md](EVALUATION_C1.md) pour le protocole C1 et [TESTS.md](TESTS.md) pour les vérifications.

## 1. Tester immédiatement sur Windows

1. Depuis un clone Git, exécuter `npm ci` puis `npm run build` pour générer `dist/`. Si tu utilises le ZIP de test qui contient déjà `dist/`, extraire **tout** le ZIP dans un dossier.
2. Double-cliquer sur `Lancer-LexAscend.bat`.
3. Ouvrir si nécessaire http://127.0.0.1:4173/ dans le navigateur.
4. Pour arrêter, fermer la fenêtre du serveur ou utiliser Ctrl+C.

Le lanceur nécessite **Node.js (20.19+ conseillé, 22+ recommandé) ou Python 3** déjà installé.
La veille fonctionne immédiatement avec la collecte RSS incluse dans le ZIP (sans clé API). Dans la section Veille, le bouton Recharger recharge la copie locale. Pour collecter les flux à nouveau : double-cliquer sur `Actualiser-Veille.bat` (Python 3 requis) ou exécuter `python scripts/update-watch.py` depuis la racine du projet. Après publication, la tâche GitHub Actions planifiée peut renouveler le fichier du dépôt.

Le dossier `dist/` est fourni dans le ZIP de test et généré localement depuis un clone Git. Pour essayer l'évaluation, ouvrir le tableau de bord puis Évaluation C1. Une clé Gemini locale est nécessaire pour les productions ; une voix anglaise locale permet l'écoute sans clé.

Alternative, depuis un terminal dans le dossier du projet :

```bash
node scripts/serve-dist.mjs --open
```

Ou avec Python :

```bash
python -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Ne pas ouvrir directement `dist/index.html` en double-cliquant : les modules ES et la PWA nécessitent un serveur HTTP local. Si le port 4173 est occupé, utiliser `node scripts/serve-dist.mjs --port 4180 --open`.

### Récupérer une progression du site actuel

Les données locales sont liées à l'origine web : celles du site GitHub Pages n'apparaîtront pas automatiquement sur localhost.

- Sur l'ancien site : **Profil & Sauvegarde → Exporter JSON**.
- Sur la version locale : **Profil & Sauvegarde → Importer JSON**.
- La clé Gemini et la configuration Firebase ne sont pas incluses dans cet export. Renseigner une clé de test personnelle si nécessaire ; préférer un projet Firebase de test.

Les appels Gemini, la synchronisation Firebase, les articles originaux de veille et les photos d'archives restent des fonctionnalités réseau. Les deux nouvelles illustrations et les métadonnées de veille sont intégrées localement. Le reste de l'application, les styles et les polices sont disponibles localement.

## 2. Développer et modifier le projet

Prérequis : Node.js >= 20.19 et npm.

```bash
npm ci
npm run dev
```

Vite ouvre l'application à l'adresse indiquée dans le terminal (par défaut http://localhost:5173).
Modifier les fichiers de `src/`. Le serveur de développement recharge les modules, le CSS et les fragments HTML.
Le service worker est désactivé en développement pour éviter qu'un cache antérieur ne masque les changements.

```bash
npm test             # tests unitaires
npm run build        # génère dist/ et son cache PWA
npm run preview      # serveur de prévisualisation Vite
# ou npm start : serveur local sans dépendances
```

Pour exécuter les tests navigateur :

```bash
npx playwright install chromium
npm run test:e2e
```

Les tests navigateur utilisent le build `dist/`, à produire avant leur lancement. Ils simulent Gemini et bloquent les requêtes vers les autres services externes : aucune clé ou API payante n'est nécessaire.

## 3. Arborescence

```text
LexAscend/
├── index.html                 # HTML compilé pour GitHub Pages (généré)
├── assets/                    # ressources compilées (générées)
├── src/
│   ├── index.template.html    # squelette HTML ; fragments insérés par Vite
│   ├── main.js                # point d'entrée de l'application
│   ├── app/                   # navigation et liaison des événements
│   ├── components/            # sidebar, header, modales, podcast, etc.
│   ├── pages/                 # 13 écrans HTML + logique par fonctionnalité
│   ├── config/                # constantes, préférences, modèles d'API
│   ├── data/                  # corpus et contenus pédagogiques existants
│   ├── services/              # Gemini, audio/TTS, Firebase, stockage, XP, SM-2, PWA, évaluation C1
│   ├── state/                 # état partagé, profils, contenus personnalisés
│   ├── styles/                # Tailwind et système visuel éditorial
│   └── utils/                 # DOM, dates, texte, feedback, impression
├── public/                    # ressources PWA, images WebP, snapshot de veille, licences
├── scripts/                   # serveur local et génération du SW de production
├── tests/                     # unitaires + tests navigateur Playwright
├── dist/                      # build local, ignoré par Git
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── playwright.config.js
├── package.json
├── package-lock.json
├── Lancer-LexAscend.bat
└── TESTS.md
```

### Où modifier quoi ?

| Besoin | Fichier/dossier |
|---|---|
| Ajouter un QCM ou exercice de redlining | `src/data/exercises.js` |
| Ajouter une fiche | `src/data/flashcards.js` |
| Ajouter ou corriger un cours | `src/data/moocs.js` |
| Modifier l'apparence du tableau de bord | `src/pages/dashboard.html` |
| Modifier les sources de veille | `src/data/watch-sources.json` |
| Collecte et publication de la veille | `scripts/update-watch.py`, `.github/workflows/watch.yml` |
| Modifier les sujets C1 et leurs grilles | `src/data/assessment.js` |
| Modifier les seuils formatifs, double correction, décision | `src/services/assessment.js`, `src/services/assessment-rating.js` |
| Modifier le calcul de progression et les XP | `src/services/progression.js`, `src/data/progression.js` |
| Modifier le fonctionnement des révisions espacées | `src/services/spaced-repetition.js` |
| Modifier la configuration Gemini | `src/config/settings.js`, `src/services/gemini.js`, `src/services/audio.js` |
| Modifier les thèmes | `src/styles/main.css`, `src/services/theme.js` |
| Gérer les données et le profil | `src/state/`, `src/services/storage.js` |
| Modifier les interactions | `src/app/events.js`, modules de page concernés |

## 4. Choix techniques

- JavaScript natif et **modules ES** (imports/exports nommés), sans migration vers React ou autre framework.
- Les fragments HTML sont assemblés lors du développement et du build. Le navigateur reçoit un document HTML normal, sans dépendance de rendu.
- Tailwind CSS compilé avec PostCSS. Plus de script Tailwind chargé depuis un CDN.
- Les familles de polices d'origine (Inter, Newsreader, IBM Plex Mono) sont hébergées localement via Fontsource ; leurs licences OFL figurent dans `public/licenses/`.
- L'état historique mutable est centralisé dans `src/state/store.js`. Les clés de stockage et le format de sauvegarde sont maintenus. Les dépendances de synchronisation/rendering sont encore partiellement circulaires, héritées de la logique initiale : elles sont un sujet de refactorisation ultérieure.
- Le service worker de production précache l'HTML, le JavaScript, le CSS et les ressources locales de chaque build ; il est versionné à partir du contenu. Il ne met pas en cache les appels Gemini/Firebase.
- Le fichier `package-lock.json` fixe les dépendances, `node_modules/` reste ignoré par Git.
- `dist/` est ignoré par Git. Les fichiers de publication générés sont copiés à la racine avec `npm run prepare:pages`.

## 5. Déploiement GitHub Pages

Le site conserve une publication statique depuis la racine du dépôt. Le code à modifier se trouve dans `src/` et `public/` ; le fichier `index.html`, `assets/`, les icônes, le manifest, les licences, les médias, le snapshot et le service worker à la racine sont générés.

Pour chaque mise à jour :

```bash
npm ci
npm test
npm run prepare:pages
npm run test:e2e
```

La commande `prepare:pages` reconstruit `dist/`, puis copie l'intégralité des ressources publiques à la racine. Après vérification, commiter les sources **et** les fichiers générés, puis fusionner la branche de travail dans `main`. Ne pas modifier directement les fichiers générés. Aucun changement de configuration GitHub Pages n'est nécessaire si la publication utilise `main` / racine.

La configuration Vite utilise une base relative pour permettre le sous-chemin `/LexAscend/`.

## 6. Périmètre et limites de cette étape

La logique pédagogique, les contenus et les règles de progression de la v0.3 sont conservés ; l'interface a été modernisée.
Cette étape ne constitue pas un étalonnage ni une certification CECRL. Ce n'est pas une refonte de la sécurité : la gestion de la clé Gemini côté navigateur et les règles Firebase doivent être traitées lors d'une phase séparée. Le diagnostic antérieur est conservé sans effet sur la nouvelle estimation C1. Le calcul de carrière par XP reste ludique ; les corrections non exploitables des productions n'attribuent plus de note ni d'XP.
Les tests Gemini utilisent des réponses simulées ; le service externe réel, ses modèles et les autorisations Firebase n'ont pas été vérifiés avec des identifiants réels.
