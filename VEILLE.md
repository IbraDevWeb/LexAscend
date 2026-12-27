# LexAscend 0.4 — veille juridique et économique anglophone

## Objectif
Apprendre l’anglais professionnel en lisant de véritables documents institutionnels. Les titres de publications sont reproduits tels que fournis par les flux RSS/Atom, avec un lien vers la source. LexAscend ne prétend pas avoir analysé les textes complets et n’en reproduit pas le contenu. Aucun résumé fictif et aucune notation C1 automatique de la lecture.

La veille initiale a été collectée le **27 décembre 2026 à 16 h 05 (Europe/Paris)** : 40 publications, 8 par source, 5 flux sur 5 collectés. Les dates affichées sont celles fournies par les flux (date de publication ou, faute de date de publication, de mise à jour). Les documents ne sont pas forcément nouveaux chacun chaque jour.

## Sources
Les liens RSS/Atom ont été identifiés sur les sites institutionnels et la collecte a été exécutée réellement le 27 décembre 2026.

| Source institutionnelle | Périmètre | Page officielle des flux |
|---|---|---|
| Courts and Tribunals Judiciary | Juridique – UK – jurisprudence | https://www.judiciary.uk/rss-feeds/ |
| Federal Trade Commission | Juridique – US – droit de la concurrence | https://www.ftc.gov/news-events/stay-connected/ftc-rss-feeds |
| Federal Reserve | Économie – US – politique monétaire | https://www.federalreserve.gov/feeds/feeds.htm |
| Bank of England | Économie – UK – actualités | https://www.bankofengland.co.uk/rss |
| European Central Bank | Économie – UE – communications | https://www.ecb.europa.eu/home/html/rss.en.html |

Les URLs exactes des flux sont dans `src/data/watch-sources.json`. Les thèmes et zones sont des catégories pédagogiques par source et non une classification de chaque article. Cette sélection n’est pas exhaustive : pas de presse payante, d’informations commerciales en temps réel ni de recommandations professionnelles.

## Expérience de lecture
- Accès Veille anglophone depuis le menu, la barre mobile et l'accueil ; aperçu équilibré juridique/économie.
- Filtres combinés par catégorie, zone, état de lecture et mots-clés.
- Favoris et statut de lecture, notes personnelles et modèle de fiche de lecture C1 en anglais.
- Carnet local indépendant du profil, des XP, de l’évaluation C1 et de Firebase. Les favoris, articles lus et notes sont conservés dans le navigateur même si l’article disparaît du flux courant. Export Markdown disponible pour les consulter ailleurs, sans import automatique.
- Tout lien vers une publication s'ouvre dans un autre onglet et reste sur un domaine officiel autorisé par le code. Les titres sont échappés avant affichage. Les données invalides sont rejetées.
- Les deux illustrations originales ont été générées pour le projet, compressées au format WebP et sont hébergées localement. Elles représentent des scènes illustratives, pas des photographies documentaires d'un cabinet réel.

## Tester maintenant
Aucune clé API n'est nécessaire pour lire la veille. Le ZIP contient le dernier snapshot et une version compilée. Lancer `Lancer-LexAscend.bat`, cliquer sur Veille, puis ouvrir un article ou une fiche de lecture. Le bouton Recharger sur localhost recharge le snapshot local et ne prétend pas effectuer de collecte distante.

Pour renouveler effectivement la veille localement, avec Python 3 et Internet, double-cliquer sur `Actualiser-Veille.bat` sous Windows ou exécuter :
```bash
python scripts/update-watch.py
```
Le script ne nécessite aucune bibliothèque tierce. Il consulte les cinq flux en parallèle, extrait uniquement titre, lien et date, limite à huit articles par source, et met à jour `public/watch.json`, `watch.json` et, s'il existe, `dist/watch.json`. Si une source échoue, ses anciennes entrées sont conservées et son état indique une erreur. Si toutes échouent, le script sort avec un statut non nul. Il n'y a pas de génération artificielle de publications.

## Publication GitHub
Le workflow `.github/workflows/watch.yml` est préparé, mais **non installé ni testé sur GitHub** à ce stade.
Après validation du ZIP, le workflow sur la branche principale `main` et les permissions Actions d'écriture doivent être vérifiés puis lancés manuellement une première fois.
La planification est du lundi au vendredi à 06:17 UTC ; GitHub peut retarder ou désactiver les déclenchements. Une exécution manuelle est prévue. Le workflow ne commite que les deux snapshots JSON, sans clé API et sans écrire dans le profil. Le site GitHub Pages récupère le fichier public actualisé de la branche main via raw.githubusercontent.com, avec repli sur la copie locale et sur la dernière copie enregistrée. Ceci évite de dépendre d'un nouveau déploiement Pages pour chaque collecte. L'interface affiche la date et l'état de collecte, pas l'heure du clic comme fraîcheur des données.

Documentation GitHub consultée le 27 décembre 2026 :
- https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule
- https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow
- https://docs.github.com/en/actions/how-tos/troubleshoot-workflows

La programmation n'est pas une garantie de disponibilité continue. Vérifier également l'exécution du workflow après la publication. Le fichier inclus fonctionne hors ligne avec le service worker ; les textes sur les sites institutionnels nécessitent Internet. Ne pas utiliser cette veille comme conseil juridique ou financier.
