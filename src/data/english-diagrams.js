// Grammatical illustrations: authentic sentence parts with meaningful roles.
const d=(caption,parts)=>({caption,parts});
export const ENGLISH_DIAGRAMS={
 'a2-sentence-order':d('Le rôle de chaque groupe', [['Sujet','My sister'],['Verbe','reads'],['Objet','a book'],['Lieu','in the garden.']]),
 'a2-questions':d('La marque de personne passe à l’auxiliaire', [['Auxiliaire','Does'],['Sujet','your brother'],['Base','work'],['Temps','on Fridays?']]),
 'a2-present':d('Une négation au présent simple', [['Sujet','She'],['Auxiliaire','does'],['Négation','not'],['Base','work today.']]),
 'a2-continuous':d('Be porte la conjugaison', [['Sujet','They'],['Auxiliaire','are'],['Processus','reading'],['Lieu','outside.']]),
 'a2-there-it':d('Introduire un élément nouveau', [['Sujet grammatical','There'],['Be','are'],['Présence','two chairs'],['Lieu','in the kitchen.']]),
 'b1-clause-building':d('Une principale peut être précédée d’une subordonnée', [['Subordonnant','Although'],['Subordonnée','it was raining,'],['Sujet principal','we'],['Verbe principal','went out.']]),
 'b1-relatives':d('Le relatif occupe une fonction dans la proposition', [['Nom décrit','The woman'],['Relatif sujet','who'],['Verbe relatif','called yesterday'],['Verbe principal','is my aunt.']]),
 'b1-indirect-questions':d('Pas d’inversion dans la question intégrée', [['Question principale','Do you know'],['Mot interrogatif','where'],['Sujet intégré','the train'],['Verbe intégré','stops?']]),
 'b1-perfect':d('Le perfect relie un fait antérieur au repère présent', [['Sujet','She'],['Auxiliaire','has'],['Participe','finished'],['Bilan','the report.']]),
 'b2-passive':d('Le sujet reçoit l’action', [['Sujet patient','The documents'],['Auxiliaire','were'],['Participe','signed'],['Agent','by both parties.']]),
 'b2-reduced-clauses':d('La relative réduite décrit le nom', [['Nom décrit','The documents'],['Participe passif','signed yesterday'],['Verbe principal','are'],['Attribut','valid.']]),
 'b2-noun-clauses':d('Un groupe entier peut servir de sujet', [['Proposition sujet','What she said'],['Verbe principal','surprised'],['Objet','us.']]),
 'b2-third':d('Condition passée et conséquence présente', [['Condition','If I had left earlier,'],['Résultat hypothétique','I would be'],['Repère présent','there now.']]),
 'c1-clause-architecture':d('Retrouver le noyau malgré la relative', [['Sujet principal','The report'],['Relative non déterminative',', which took a month to write,'],['Auxiliaires','has been'],['Participe','published.']]),
 'c1-inversion':d('L’inversion se fait dans la principale', [['Restriction','Only after the meeting'],['Auxiliaire','did'],['Sujet','we'],['Base','understand the problem.']]),
 'c1-extraposition':d('Le contenu long arrive à la fin', [['Sujet anticipateur','It'],['Verbe','is'],['Appréciation','important'],['Proposition','that the figures be verified.']]),
 'c1-nominalisation':d('Une action devient le noyau nominal', [['Agent possessif','The committee’s'],['Nom d’action','review'],['Objet du processus','of the evidence'],['Verbe principal','took two weeks.']])
};
