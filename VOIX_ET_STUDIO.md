# LexAscend v0.18 — Voix et studio
## Écouter en ligne
1. Dans Profil & Sauvegarde, enregistrer votre propre clé Gemini (elle reste dans le stockage local du navigateur).
2. Ouvrir Laboratoire oral, puis Accents pour comparer le passage commun, ou choisir la voix dans n'importe quel atelier.
3. Choisir le mode Gemini britannique, américain, irlandais, australien ou écossais. Le modèle Flash TTS est le premier choix et Flash-Lite ne sert de repli que si le premier modèle est introuvable (404).
4. Une voix système n'est affichée que si le navigateur signale une langue correspondante. Une voix nommée « natural », « neural », « premium » ou « enhanced » est prioritaire lorsque plusieurs candidates existent ; ce sont des indices d'appellation, pas une mesure de qualité. Les voix sont détectées à nouveau lors de `voiceschanged`.

L'accent est spécifié dans les métadonnées de performance du modèle, indépendamment du nom de la voix. La synthèse reste une approximation ; les liens IDEA présentent des locuteurs humains. Le cache IndexedDB conserve un maximum d'environ 45 extraits récents, séparés par accent, modèle, voix et texte. Les anciennes synthèses ne sont pas réutilisées. Les lectures interrompues ne débloquent pas les corrections.

## Hors connexion
Le dépôt conserve les 145 anciens fichiers segmentés en sept banques US Flite uniquement pour un secours explicitement choisi. **Aucune banque Gemini préenregistrée n'est fournie dans cette version** : pour générer tous les extraits en haute qualité, utiliser le générateur local, avec votre propre clé et FFmpeg/ffprobe. Chaque accent peut nécessiter jusqu'à 145 appels facturables ; consulter les tarifs et quotas de votre compte avant de lancer. En PowerShell (la clé est définie dans le terminal, jamais dans le dépôt) :

```powershell
npm run studio:build -- --accent US --dry-run
$env:GEMINI_API_KEY = Read-Host "Clé Gemini"
npm run studio:build -- --accent US
Remove-Item Env:GEMINI_API_KEY
npm run prepare:pages
```

Remplacer US par GB, IE, AU ou SCT selon les besoins. Le cache de génération, exclu de Git, permet de reprendre une génération interrompue sans refacturer les clips déjà reçus. Le script contrôle la présence, la durée et les offsets des banques mono 24 kHz MP3 80 kbit/s ; une écoute humaine reste indispensable avant publication. Le nouveau mode Studio hors ligne n'apparaît que lorsque l'index de l'accent contient tous les extraits. Les nouveaux fichiers sont inclus dans le cache PWA après recompilation.

## Documentation officielle
- Google AI Studio — [Text-to-speech generation](https://ai.google.dev/gemini-api/docs/speech-generation), documentation consultée le 30 décembre 2026. Requête REST Interactions, API v1beta, métadonnées de style structurées et WAV par défaut.
- MDN — [getVoices](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis/getVoices) et [voiceschanged](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis/voiceschanged_event), consultées le 30 décembre 2026.
- [IDEA — International Dialects of English Archive](https://www.dialectsarchive.com/), liens vers enregistrements externes.

Les tests utilisent des requêtes simulées : ni la disponibilité de votre clé, ni le rendu acoustique d'une vraie requête Gemini n'ont été validés par ceux-ci.
