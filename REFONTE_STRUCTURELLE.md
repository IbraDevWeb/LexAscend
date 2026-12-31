# LexAscend v0.26 — six espaces, dix-huit modules

La navigation est désormais structurée par intention d’apprentissage. Elle ne modifie ni les données d’activité ni les contenus des modules.

| Espace | Modules existants (ordre de navigation) |
| --- | --- |
| Accueil | Accueil, Mon parcours |
| Apprendre | Anglais général A2–C1, Socle A2→B1 |
| Pratiquer | Entraînement, Laboratoire oral, Dictées audio, Dossiers immersifs |
| Réviser | Fiches de vocabulaire, Carnet d’erreurs, Mémento & modèles |
| Académie | MOOCs · Droit comparé, Culture & Histoire, Veille anglophone, Bibliothèque documentaire |
| Progression | Bilan & progrès, Carrière & récompenses, Classement & Duo ; raccourci vers l'Évaluation C1 |

- Sur ordinateur : six boutons principaux et sous-navigation contextuelle. L'indicateur de Réviser additionne les fiches dues et les erreurs non résolues ; les deux valeurs restent distinctes dans l'espace.
- Sur mobile : Accueil, Apprendre, Pratiquer, Réviser et Plus. Les deux autres espaces sont accessibles dans Plus, avec les réglages, le guide et le profil. Les onglets se répartissent sur deux colonnes.
- Les routes historiques `?view=...` et `?view=library&doc=...` sont conservées. Les liens, raccourcis et la recherche restent utilisables. Le navigateur conserve l'historique réel des modules visités, y compris le module d'entrée d'un espace.
- Le guide reprend le même découpage. Les brouillons anciens préservent les réponses et le niveau ; la découverte structurelle reprend au premier espace.
- L'identité éditoriale, les pictogrammes, les animations, le thème sombre et le mode lecture sont préservés.
- Aucune migration de la bibliothèque de contenus ni du catalogue audio ; le service worker est reconstruit pour publier la nouvelle version UI. Le lecteur privilégie désormais le pack audio vérifié installé sur l’appareil si le même texte existe dans les anciennes banques de démonstration ; aucune régénération audio.

Registre unique : `src/config/spaces.js`. Les contrôles sont générés avant la liaison des événements par `src/app/spaces.js`. L'état actif repose sur l'identifiant de vue ; les modules et leurs services ne changent pas.
