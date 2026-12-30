# Chantier 4 — Bibliothèque documentaire anglophone (v0.17)

## Périmètre

- 15 documents authentiques : citations courtes, références primaires, accès au texte intégral, lectures guidées originales.
- 2 contrats fictifs, destinés exclusivement à l’entraînement.
- 4 niveaux indicatifs A2, B1, B2, C1 ; filtres par domaine, niveau, marque-pages, état de lecture et tri.
- Glossaire bilingue, fiches SM-2, annotations par passage, surlignage discret, brouillon et carnet, export Markdown.
- Chaque document du catalogue comporte une vérification de compréhension, une réponse à saisir et une analyse écrite avec modèle et auto-relecture. Le suivi ne modifie ni l’estimation CECRL ni les XP.
- Import par collage (15 textes, 30 000 caractères chacun), source HTTPS facultative, sans récupération automatique du texte ni exécution de HTML. Les documents personnels n’ont pas de correction inventée.
- Les contenus personnels et notes sont inclus dans la sauvegarde JSON locale ; le profil public Firebase les exclut. Le mode lecture et l’identité pixel s’appliquent à la rubrique. Les images existantes sont réutilisées comme illustrations éditoriales et non fac-similés.
- Navigation, recherche globale, raccourci d’accueil, renvois dans les cours et accès depuis une actualité de veille.

## Sources des textes authentiques

Sélection de documents historiques et de rapports datés, consultés le 30 décembre 2026. Les rapports économiques ne sont pas présentés comme des publications actuelles. La citation dans le lecteur ne remplace jamais le document intégral.

- **Magna Carta — justice and the law of the land** — Edward I · legislation.gov.uk, 1297 ; Chapter XXIX. [Document source](https://www.legislation.gov.uk/aep/Edw1cc1929/25/9/section/XXIX).
- **Bill of Rights — parliamentary privilege** — Parliament of England · legislation.gov.uk, 1688/1689 ; Freedom of Speech (historical spelling). [Document source](https://www.legislation.gov.uk/aep/WillandMarSess2/1/2/introduction?view=plain).
- **First Amendment — freedom of expression** — United States Congress · Constitution Annotated, 1791 ; Amendment I (fragment). [Document source](https://constitution.congress.gov/static/files/Literal_Print_of_Constitution_MCT_1.9.26.pdf#page=14).
- **Marbury v. Madison — judicial review** — US Supreme Court · U.S. Reports, Library of Congress, 1803 ; 5 U.S. (1 Cranch) 137, 177 · opinion of Marshall CJ. [Document source](https://tile.loc.gov/storage-services/service/ll/usrep/usrep005/usrep005137/usrep005137.pdf#page=41).
- **Brown v. Board of Education — equal protection** — US Supreme Court · National Archives, 1954 ; 347 U.S. 483 · opinion. [Document source](https://www.archives.gov/milestone-documents/brown-v-board-of-education).
- **Universal Declaration — dignity and rights** — United Nations General Assembly, 10 December 1948 ; Article 1, opening sentence. [Document source](https://www.un.org/about-us/universal-declaration-of-human-rights).
- **The Constitution of India — the Preamble** — Constituent Assembly of India · Legislative Department, 26 November 1949 · amended text ; Preamble, concluding wording. [Document source](https://www.legislative.gov.in/static/uploads/2025/07/359f70a69695affb9d72f8393102bd2e.pdf#page=59).
- **CISG — when a proposal becomes an offer** — United Nations · UNCITRAL, 1980 ; Article 14(1), fragment. [Document source](https://uncitral.un.org/sites/default/files/media-documents/uncitral/en/19-09951_e_ebook.pdf#page=15).
- **Gettysburg Address — rhetoric and remembrance** — Abraham Lincoln · Library of Congress, 19 November 1863 ; Nicolay copy, fragment. [Document source](https://www.loc.gov/exhibits/gettysburg-address/ext/trans-nicolay-copy.html).
- **Emancipation Proclamation — scope and wording** — Abraham Lincoln · National Archives, 1 January 1863 ; Proclamation, fragment of the operative language. [Document source](https://www.archives.gov/milestone-documents/emancipation-proclamation).
- **Nelson Mandela — inaugural address** — Nelson Mandela · Nelson Mandela Foundation, 10 May 1994 ; Statement at his inauguration, fragment. [Document source](https://tpy.nelsonmandela.org/footnotes/42).
- **World Economic Outlook — reading a forecast** — International Monetary Fund, 22 April 2025 ; April 2025, overview. [Document source](https://www.imf.org/en/Publications/WEO/Issues/2025/04/22/world-economic-outlook-april-2025).
- **Bank of England — reading a policy decision** — Bank of England · Monetary Policy Committee, 6 November 2025 ; November 2025 monetary policy summary. [Document source](https://www.bankofengland.co.uk/monetary-policy-summary-and-minutes/2025/november-2025).
- **Disagreement About the Term Structure of Inflation Expectations** — Hie Joo Ahn & Leland E. Farmer · Federal Reserve FEDS, September 2024 ; FEDS 2024-084, abstract · DOI 10.17016/FEDS.2024.084. [Document source](https://www.federalreserve.gov/econres/feds/disagreement-about-the-term-structure-of-inflation-expectations.htm).
- **Pride and Prejudice — the opening sentence** — Jane Austen · Project Gutenberg, eBook 1342, 1813 ; Chapter I, opening sentence. [Document source](https://www.gutenberg.org/cache/epub/1342/pg1342.html.utf8.gzip).

## Tests

`npm test` : corpus, autorisations de source, références de cours, lecture, progression non certificative et migration. `npm run test:e2e -- tests/library.spec.js` : parcours lecteur, import, sauvegarde et mobile.
