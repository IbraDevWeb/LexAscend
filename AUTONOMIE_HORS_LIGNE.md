# Autonomie hors ligne — v0.32.0

## Avant de partir
1. Ouvrir LexAscend en ligne, puis **Profil & Sauvegarde → Étudier hors connexion**.
2. Attendre la vérification des ressources présentes. En cas de manque, choisir **Préparer / réparer l’application**. La vérification ne télécharge pas les deux gros packs audio.
3. Dans Voix & écoute, télécharger Emma (UK), Heart (US) ou les deux. Un pack partiel reste partiel : sa couverture est indiquée. Préparer également le moteur et les voix Kokoro pour lire des textes nouveaux.
4. Si le navigateur l’autorise, demander le stockage persistant. Exporter sa progression au format JSON ; le carnet de veille dispose de son export distinct.

## Ce qui est local
Les cours, exercices fixes, manuels illustrés, révisions et acquis, dossiers immersifs et documents locaux, audios intégrés et packs effectivement téléchargés. La veille conserve la dernière collecte lisible, sans garantie d'accès aux sites sources. L'indicateur réseau représente l'état signalé par l'appareil, pas un test de connectivité Internet.

## Garanties techniques et limites
- Le manifeste de chaque version répertorie les chemins, tailles et SHA-256 des ressources d'application (sans la veille mutable, les gros packs vocaux ni les fichiers de configuration de publication).
- L'installation et la réparation vérifient les octets avant de mettre en cache ; l'inventaire contrôle ensuite la présence des réponses portant leur empreinte validée au téléchargement. Une version incomplète n'est pas activée. La réparation reprend les ressources manquantes/non vérifiées, sans vider les autres caches.
- Les documents HTML et leur cache suivent la même version. Le cache de la version précédente reste disponible pour les anciennes ressources nommées par empreinte. Les nouvelles versions et les caches audio sont indépendants ; les anciens caches d'application au-delà d'une version précédente sont libérés.
- La veille mutable est mise à jour séparément avec un délai borné et une copie de secours. L'application contrôle toujours ses sources et son schéma.
- Les appels Gemini évitent les nouvelles requêtes lorsque l'appareil indique une absence de réseau. Les extraits audio déjà enregistrés restent utilisables. Le binôme/cloud attend le retour du réseau ; les acquis, données de personnalisation et d'immersion restent privés dans le profil.
- La persistance est gérée par le navigateur et n'est pas garantie. Aucun téléchargement massif supplémentaire n'est lancé sans action. Les appels Gemini, les sites sources et les téléchargements inédits restent dépendants d'Internet. Le moteur Kokoro déjà préparé peut être utilisé localement.
- Après une première visite ou une mise à jour, laisser la préparation se terminer ; actualiser la page pour passer à la nouvelle version. Sur un appareil ayant effacé toutes les données du site, une connexion est nécessaire pour réinstaller l'app.
