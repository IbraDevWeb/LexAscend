# LexAscend 0.12 — Veille juridique et économique anglophone

## Édition du 29 décembre 2026

La collecte réelle a été exécutée le **29 décembre 2026 à 01 h 57 min 19 s (Europe/Paris)** : **152 publications, 13 flux sur 13 collectés**. Les dates de publication ou de mise à jour des documents restent celles du flux ; une collecte réussie ne signifie pas que chaque publication est nouvelle.

La veille n'est pas un média en temps réel ni un service d'analyse juridique ou de conseil financier. Les titres sont repris des flux officiels, avec lien direct ; aucune analyse du texte intégral ou résumé n'est inventé.

## Sources et rubriques

| Flux officiel | Rubrique · zone | Page de référence |
|---|---|---|
| Courts and Tribunals Judiciary | Jurisprudence · UK | https://www.judiciary.uk/rss-feeds/ |
| The National Archives — Legislation | Législation · UK | https://www.legislation.gov.uk/new/ukpga |
| Competition and Markets Authority | Concurrence · UK | https://www.gov.uk/search/news-and-communications?organisations%5B%5D=competition-and-markets-authority |
| Federal Trade Commission | Concurrence · US | https://www.ftc.gov/news-events/stay-connected/ftc-rss-feeds |
| Department of Justice — Antitrust | Concurrence · US | https://www.justice.gov/atr/news-feeds |
| Securities and Exchange Commission | Régulation financière · US | https://www.sec.gov/about/rss-feeds |
| Federal Reserve | Banques centrales · US | https://www.federalreserve.gov/feeds/feeds.htm |
| Bank of England | Banques centrales · UK | https://www.bankofengland.co.uk/rss |
| European Central Bank | Banques centrales · UE | https://www.ecb.europa.eu/home/html/rss.en.html |
| Bureau of Economic Analysis | Indicateurs macroéconomiques · US | https://www.bea.gov/news |
| Bureau of Labor Statistics — Consumer prices | Indicateurs macroéconomiques · US | https://www.bls.gov/feed/ |
| Bureau of Labor Statistics — Employment | Indicateurs macroéconomiques · US | https://www.bls.gov/feed/ |
| World Trade Organization — WTO news | Commerce international · Monde | https://www.wto.org/english/res_e/webcas_e/rss_e.htm |

Les 13 flux HTTPS sont paramétrés dans `src/data/watch-sources.json` et leurs entrées ont été récupérées le 29 décembre 2026. La taxonomie comporte sept rubriques éditoriales d'après le périmètre des sources ; elle n'est pas une classification juridique de chaque publication.

## Expérience de lecture

- Nouvelle mise en page de type journal : dernière publication disponible par domaine, fil groupé par date et illustration de couverture originale LexAscend conservée. Le choix de l'édition favorise les titres les plus récents des flux collectés ; il ne s'agit pas d'une hiérarchisation subjective de leur importance.
- Filtres cumulables : domaine, zone, rubrique, source, période (7, 30 ou 90 jours), présence dans le flux courant, état de lecture et ordre chronologique. Les périodes se calculent à partir des dates du flux, non de l'heure de collecte. Recherche en anglais ou par les équivalents français du glossaire.
- Des termes du titre sont reconnus dans un glossaire original de vocabulaire professionnel. Les définitions expliquent le lexique, pas les faits du document. La fiche de lecture C1 propose trois questions spécifiques à la rubrique, en plus de la synthèse, du vocabulaire et d'une question de recherche.
- Le carnet de lecture, les favoris, le statut lu et les notes existantes sont conservés sans changement de clé locale. Ils restent privés dans le navigateur, exportables en Markdown et indépendants du diagnostic C1, des XP et de Firebase.
- Les articles sont datés selon le champ effectivement fourni (publié, mis à jour ou daté). Les sources affichent leur dernière collecte réussie et distinguent copie conservée ou non disponible. Une entrée absente du dernier flux peut rester archivée, et le carnet conserve les articles déjà enregistrés même au-delà de cette rétention.

## Collecte et publication

Aucune clé API n'est nécessaire. Avec Python 3 et Internet :

```bash
python scripts/update-watch.py
```

Le script consulte les 13 flux en parallèle (6 connexions simultanées), extrait titre, lien et date, conserve jusqu'à 12 entrées courantes et 20 documents au total par flux. Il déduplique les URL, privilégie les liens HTML, distingue les dates de publication et de mise à jour, vérifie les domaines HTTPS et refuse DTD/entités et XML trop volumineux. Seuls les liens HTTP historiques de Legislation.gov.uk sont explicitement convertis vers HTTPS. Les redirections hors domaine de collecte autorisé sont bloquées. En cas d'échec partiel, les documents de la source restent disponibles et son état est signalé ; un échec total retourne un code non nul. Les snapshots sont remplacés atomiquement.

Les fichiers `public/watch.json`, `watch.json` et, s'il existe, `dist/watch.json` sont mis à jour. Le bouton local recharge la copie existante. Sur GitHub Pages, la page demande également la version du dépôt, compare les dates de collecte et retient la plus récente ; en cas de panne, la dernière copie reste accessible lorsque disponible. Le service worker précache une copie publique.

Le workflow `.github/workflows/watch.yml` prévoit désormais **deux collectes par jour** (06:17 et 15:17 UTC, tous les jours) et un déclenchement manuel. Les déclenchements sont soumis à la disponibilité et aux permissions de GitHub Actions. Le workflow commite uniquement les snapshots ; il n'a pas besoin de clé API.

## Vérification

```bash
npm test
python -m unittest discover -s tests -p test_watch_collector.py
npm run build
npm run test:e2e -- tests/watch.spec.js
```

Les résultats effectifs de cette version figurent dans `TESTS.md`. Les sources et dates ne doivent pas être interprétées comme une garantie d'exhaustivité.
