# LexAscend — mouvement éditorial v0.9

Les 19 études retenues prolongent la direction papier/carbone/outremer de la v0.8. Elles répondent à des événements réels, utilisent la typographie et des pixels de quelques unités, sans nouveaux tableaux de bord ni récompenses artificielles.

| Étude | Intégration |
|---|---|
| Accueil | Révélation et pixels ascendants près de la photographie |
| Souris | Sillage discret dans l’espace de travail |
| Navigation latérale | Groupes repliables avec commandes accessibles et marqueur actif |
| Changement de page | Bande de pixels et apparition courte |
| Défilement | Progression réelle de lecture dans l’en-tête et révélation des sections |
| Boutons | Accent pixel au survol des actions et au clic |
| Onglets | Soulignement mobile sur l’onglet réellement sélectionné |
| Recherche | Apparition de la palette Ctrl+K |
| Validation | Coche pixel, uniquement sur une réponse objectivement correcte |
| Onboarding | Transition de la question active et repère d’étape |
| Gravure tactile | Trame encre/papier réactive au pointeur sur les images éditoriales |
| Fiche R/V | Transition papier, sans retournement 3D ; faces inactives masquées et inertes |
| Frise de séance | Étapes effectuées, passées et restantes distinctes |
| Fin de séance | Livre refermé en pixels seulement si toutes les activités ont été effectuées |
| Mode lecture | Navigation masquée et largeur de lecture contenue ; réversible par le bouton ou Échap |
| Chargement | Grains d’encre liés aux opérations asynchrones effectivement en cours |
| Synchronisation | Distingue la sauvegarde locale, l’écriture cloud en cours, confirmée ou en erreur |
| Export | Trajectoire courte et indication de téléchargement lancé, sans prétendre au résultat du navigateur |
| Fil d’Ariane | Retour à l’accueil, page et onglet effectifs ; version mobile |

Le solde Cr de la page Carrière & Récompenses est visible au-dessus de tous les onglets et relit le profil courant (les crédits, achats et règles existants ne sont pas modifiés).

## Maintenance
Le module `src/components/motion.js` orchestre les effets, les styles sont regroupés sous le commentaire v0.9 dans `src/styles/main.css`. Le nombre de particules transitoires est plafonné à 24, et aucun cycle de rendu continu ne tourne en arrière-plan. Les mouvements décoratifs sont neutralisés avec `prefers-reduced-motion`; les indications fonctionnelles restent présentes. Le statut de synchronisation provient de `src/services/sync-status.js`. Les données d’évaluation privées continuent de rester locales.

La vérification navigateur de cette livraison reste à effectuer : le téléchargement du moteur Chromium était inaccessible dans l’environnement de développement. Les scénarios `tests/motion.spec.js` sont prêts pour une exécution locale.
