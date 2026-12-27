// LexAscend — data/rewards.js


export const DAILY_CASES = [
  { q:'Sous droit anglais, que signifie la maxime « caveat emptor » ?', opts:['Que l’acheteur soit vigilant','La loi s’applique au vendeur','Le contrat est nul d’office'], a:0, exp:'L’acheteur doit mener sa due diligence avant d’acquérir un bien.' },
  { q:'Que désigne « stare decisis » en Common Law ?', opts:['Respect des précédents','Interprétation stricte','Nullité relative'], a:0, exp:'Les juridictions inférieures suivent les décisions des cours supérieures.' },
  { q:'En M&A, qu’est-ce qu’un « Material Adverse Change » ?', opts:['Changement défavorable substantiel','Clause de non-concurrence','Acompte de closing'], a:0, exp:'Permet parfois de se retirer entre signing et closing.' },
  { q:'« Without prejudice » en haut d’une lettre UK protège :', opts:['La confidentialité transactionnelle','La date de signature','La TVA applicable'], a:0, exp:'Empêche de produire l’offre transactionnelle contre son auteur devant le juge.' },
  { q:'Un « employment-at-will » américain signifie :', opts:['Rupture libre sauf motif illicite','CDI impossible à rompre','Préavis légal de 3 mois'], a:0, exp:'Standard dans 49 États américains (hors discrimination/représailles).' },
  { q:'En procédure US, « discovery » recouvre :', opts:['La communication forcée de preuves','La première audience','La décision d’appel'], a:0, exp:'Phase large et coûteuse de production de documents et depositions.' },
  { q:'Que garantit un « legal professional privilege » ?', opts:['Confidentialité avocat-client','Priorité des créanciers','Droit de vote double'], a:0, exp:'Protège les avis juridiques contre la divulgation forcée.' },
  { q:'En contrat anglo-saxon, « consideration » désigne :', opts:['La contrepartie réciproque','La politesse','Une clause de médiation'], a:0, exp:'Élément indispensable de validité d’un contrat (hors deed).' },
  { q:'Un « liquidated damages » raisonnable est :', opts:['Une estimation préalable licite du préjudice','Une amende pénale','Une taxe douanière'], a:0, exp:'Valable si elle reflète une perte prévisible et non une peine punitive.' },
  { q:'« Ultra vires » décrit un acte :', opts:['Excédant les pouvoirs de la société','Approuvé à l’unanimité','Soumis à arbitrage'], a:0, exp:'Acte réalisé au-delà de la capacité ou compétence statutaire.' }
];

export const BADGE_SVG = {
  quill:'M12 19l7-7 3 3-7 7-3-3zM18 13l-1.5-7.5L2 2l3.5 14.5L13 18',
  scale:'M12 3v18m-7-9h14M5 12l2-5 2 5m6 0l2-5 2 5M8 21h8',
  shield:'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  crown:'M3 18l2-10 4.5 4L12 5l2.5 7L19 8l2 10H3z',
  book:'M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5v14z',
  mic:'M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3zM5 10a7 7 0 0014 0m-7 7v4',
  award:'M12 15a5 5 0 100-10 5 5 0 000 10zm-3 0l-1 6 4-2 4 2-1-6',
  flame:'M12 2c2 4 6 6 6 11a6 6 0 11-12 0c0-3 2-5 3-7 0 2 1 3 2 3-1-3 0-5 1-7z',
  globe:'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c2.5 3 4 6 4 9s-1.5 6-4 9c-2.5-3-4-6-4-9s1.5-6 4-9z',
  compass:'M12 22a10 10 0 100-20 10 10 0 000 20zm3.5-13.5l-2 5-5 2 2-5 5-2z',
  lock:'M7 11V7a5 5 0 0110 0v4M5 11h14v10H5z',
  columns:'M3 21h18M4 10h16M12 3l9 5H3zm-6 7v8m6-8v8m6-8v8',
  bolt:'M13 2L3 14h7l-1 8 10-12h-7l1-8z'
};

export const BADGES = [
  { id:'first', name:'Premier Sceau', cat:'progression', tier:'bronze', icon:'quill', cr:15, desc:'Commencer le parcours LexAscend.', prog:p=>[p.xp>0?1:0,1] },
  { id:'xp1k', name:'Cap 1 000 XP', cat:'progression', tier:'bronze', icon:'scale', cr:20, desc:'Atteindre 1 000 XP.', prog:p=>[p.xp||0,1000] },
  { id:'xp5k', name:'Palier B1', cat:'progression', tier:'silver', icon:'shield', cr:35, desc:'Atteindre 5 000 XP.', prog:p=>[p.xp||0,5000] },
  { id:'xp15k', name:'Senior en devenir', cat:'progression', tier:'gold', icon:'award', cr:60, desc:'Atteindre 15 000 XP.', prog:p=>[p.xp||0,15000] },
  { id:'xp25k', name:'Equity Partner', cat:'progression', tier:'platinum', icon:'crown', cr:120, desc:'Boucler les 25 000 XP annuels.', prog:p=>[p.xp||0,25000] },
  { id:'streak7', name:'Discipline 7 j', cat:'progression', tier:'silver', icon:'flame', cr:30, desc:'Tenir une série de 7 jours.', prog:p=>[p.streak||0,7] },
  { id:'streak30', name:'Rigueur 30 j', cat:'progression', tier:'gold', icon:'flame', cr:80, desc:'Tenir une série de 30 jours.', prog:p=>[p.streak||0,30] },
  { id:'ex10', name:'10 Clauses Validées', cat:'practice', tier:'bronze', icon:'quill', cr:20, desc:'Maîtriser 10 QCM juridiques.', prog:p=>[Object.keys(p.exMastered||{}).length,10] },
  { id:'ex36', name:'Maître des QCM', cat:'practice', tier:'gold', icon:'scale', cr:55, desc:'Maîtriser 36 QCM juridiques.', prog:p=>[Object.keys(p.exMastered||{}).length,36] },
  { id:'rl6', name:'Œil du Redliner', cat:'practice', tier:'silver', icon:'bolt', cr:30, desc:'Corriger 6 clauses Redlining (courtes ou longues).', prog:p=>[Object.keys(p.rlDone||{}).length+Object.keys(p.rlLongDone||{}).length,6] },
  { id:'bluf3', name:'Plume BLUF', cat:'practice', tier:'gold', icon:'quill', cr:45, desc:'Valider 3 emails clients BLUF.', prog:p=>[Object.keys(p.blufBest||{}).length,3] },
  { id:'fc15', name:'Mémoire Active', cat:'practice', tier:'bronze', icon:'book', cr:20, desc:'Maîtriser 15 fiches SM-2.', prog:p=>[Object.values(p.fcStatus||{}).filter(x=>x==='master').length,15] },
  { id:'fc40', name:'Lexique d’Acier', cat:'practice', tier:'gold', icon:'book', cr:60, desc:'Maîtriser 40 fiches SM-2.', prog:p=>[Object.values(p.fcStatus||{}).filter(x=>x==='master').length,40] },
  { id:'dict5', name:'Oreille Fine', cat:'practice', tier:'silver', icon:'mic', cr:30, desc:'Réussir 5 dictées ≥ 70%.', prog:p=>[Object.values(p.dictBest||{}).filter(v=>v>=70).length,5] },
  { id:'dict12', name:'Sténographe confirmé', cat:'practice', tier:'gold', icon:'award', cr:60, desc:'Réussir 12 dictées ≥ 70%.', prog:p=>[Object.values(p.dictBest||{}).filter(v=>v>=70).length,12] },
  { id:'mooc3', name:'Transatlantique', cat:'culture', tier:'silver', icon:'globe', cr:30, desc:'Valider 3 Mini-MOOCs US/UK.', prog:p=>[Object.keys(p.moocDone||{}).length,3] },
  { id:'mooc10', name:'Chaire Comparée', cat:'culture', tier:'platinum', icon:'columns', cr:90, desc:'Valider les 10 Mini-MOOCs.', prog:p=>[Object.keys(p.moocDone||{}).length,10] },
  { id:'art5', name:'Lecteur de la City', cat:'culture', tier:'silver', icon:'book', cr:30, desc:'Lire 5 essais C1 ou briefings.', prog:p=>[Object.keys(p.artRead||{}).length+Object.keys(p.commDone||{}).length,5] },
  { id:'tl10', name:'Archiviste Common Law', cat:'culture', tier:'silver', icon:'compass', cr:30, desc:'Étudier 10 dates historiques.', prog:p=>[Object.keys(p.tlStudied||{}).length,10] },
  { id:'oral5', name:'Orateur de Cabinet', cat:'oral', tier:'silver', icon:'mic', cr:30, desc:'Effectuer 5 échanges Gemini.', prog:p=>[p.convCount||0,5] },
  { id:'partner2', name:'Finaliste Partner', cat:'oral', tier:'gold', icon:'crown', cr:55, desc:'Terminer 2 entretiens Partner.', prog:p=>[(p.partnerHistory||[]).length,2] },
  { id:'chrono10', name:'Éclair du Barreau', cat:'social', tier:'silver', icon:'bolt', cr:30, desc:'Marquer 10+ au Défi Chrono.', prog:p=>[p.chronoBest||0,10] },
  { id:'sec_night', name:'Veilleuse du Temple', cat:'secret', tier:'gold', icon:'lock', secret:true, cr:45, desc:'Réviser tard après 22 h.', prog:p=>[p.secretNight?1:0,1] },
  { id:'sec_perf', name:'Scribe Impeccable', cat:'secret', tier:'platinum', icon:'lock', secret:true, cr:75, desc:'Atteindre 98%+ sur une dictée.', prog:p=>[Object.values(p.dictBest||{}).some(v=>v>=98)?1:0,1] }
];

export const LANDMARK_CASES = [
  { id:'c1', title:'Donoghue v. Stevenson', year:'1932', court:'House of Lords (UK)', rarity:'Mythique', rule:'Neighbour principle & devoir général de diligence (tort of negligence).' },
  { id:'c2', title:'Marbury v. Madison', year:'1803', court:'U.S. Supreme Court', rarity:'Mythique', rule:'Consacre le judicial review (contrôle de constitutionnalité).' },
  { id:'c3', title:'Salomon v. A. Salomon', year:'1897', court:'House of Lords (UK)', rarity:'Mythique', rule:'Personnalité morale distincte et écran de la responsabilité limitée.' },
  { id:'c4', title:'Hadley v. Baxendale', year:'1854', court:'Court of Exchequer (UK)', rarity:'Rare', rule:'Limitation des dommages contractuels au préjudice prévisible.' },
  { id:'c5', title:'Carlill v. Carbolic Smoke Ball', year:'1893', court:'Court of Appeal (UK)', rarity:'Rare', rule:'Offre unilatérale adressée au public pouvant être acceptée par exécution.' },
  { id:'c6', title:'Miranda v. Arizona', year:'1966', court:'U.S. Supreme Court', rarity:'Rare', rule:'Notification obligatoire des droits du suspect lors d’un interrogatoire.' },
  { id:'c7', title:'R (Miller) v. PM (No 2)', year:'2019', court:'UK Supreme Court', rarity:'Rare', rule:'Annulation de la prorogation du Parlement pour atteinte à la souveraineté parlementaire.' },
  { id:'c8', title:'Revlon v. MacAndrews', year:'1986', court:'Delaware Supreme Court', rarity:'Rare', rule:'Devoir fiduciaire du conseil de maximiser le prix lors de la vente de la société.' },
  { id:'c9', title:'Entick v. Carrington', year:'1765', court:'Common Pleas (UK)', rarity:'Commun', rule:'Fondement de la Rule of Law : l’exécutif doit justifier chaque acte par la loi.' },
  { id:'c10', title:'Cavendish v. Makdessi', year:'2015', court:'UK Supreme Court', rarity:'Commun', rule:'Test moderne de la penalty clause (intérêt légitime proportionné).' },
  { id:'c11', title:'Central London v. High Trees', year:'1947', court:'King’s Bench (UK)', rarity:'Commun', rule:'Promissory estoppel : empêche de renier une promesse raisonnablement suivie.' },
  { id:'c12', title:'Basic Inc. v. Levinson', year:'1988', court:'U.S. Supreme Court', rarity:'Commun', rule:'Théorie fraud-on-the-market pour les actions de groupe boursières.' }
];
