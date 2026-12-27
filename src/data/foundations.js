// LexAscend — data/foundations.js


export const FOUNDATIONS = [
  // Tenses (10)
  { id:'fnd1', cat:'tenses', rule:'Present perfect pour un lien avec le présent', q:'We ___ the revised draft yet.', opts:['have not received','did not receive','are not receiving'], a:0, ex:'We have not received the revised draft yet.' },
  { id:'fnd2', cat:'tenses', rule:'Past simple avec date précise révolue', q:'The parties ___ the SPA last Tuesday.', opts:['signed','have signed','had been signing'], a:0, ex:'The parties signed the SPA last Tuesday.' },
  { id:'fnd3', cat:'tenses', rule:'Since + point de départ / Present perfect', q:'She ___ in London since 2022.', opts:['has practised','practised','practises'], a:0, ex:'She has practised in London since 2022.' },
  { id:'fnd4', cat:'tenses', rule:'For + durée / Present perfect', q:'We have advised this fund ___ six years.', opts:['for','since','during'], a:0, ex:'We have advised this fund for six years.' },
  { id:'fnd5', cat:'tenses', rule:'Conditionnel type 1 (présent / will)', q:'If the seller breaches the warranty, we ___ indemnity.', opts:['will claim','would claim','claimed'], a:0, ex:'If the seller breaches the warranty, we will claim indemnity.' },
  { id:'fnd6', cat:'tenses', rule:'Conditionnel type 2 (prétérit / would)', q:'If I ___ partner, I would expand the Paris team.', opts:['were','am','have been'], a:0, ex:'If I were partner, I would expand the Paris team.' },
  { id:'fnd7', cat:'tenses', rule:'Conditionnel type 3 (regret passé)', q:'If counsel ___ the clause earlier, we would have avoided litigation.', opts:['had reviewed','reviewed','has reviewed'], a:0, ex:'If counsel had reviewed the clause earlier, we would have avoided litigation.' },
  { id:'fnd8', cat:'tenses', rule:'Past continuous interrompu', q:'While the team ___ the contract, the client called.', opts:['was reviewing','reviewed','has reviewed'], a:0, ex:'While the team was reviewing the contract, the client called.' },
  { id:'fnd9', cat:'tenses', rule:'Pas de futur après « once / when / until »', q:'We will close the deal once the regulator ___ clearance.', opts:['grants','will grant','granted'], a:0, ex:'We will close the deal once the regulator grants clearance.' },
  { id:'fnd10', cat:'tenses', rule:'Used to pour une habitude passée révolue', q:'English courts ___ rely heavily on Law French.', opts:['used to','are used to','use to'], a:0, ex:'English courts used to rely heavily on Law French.' },
  // Phrasal verbs (10)
  { id:'fnd11', cat:'phrasal', rule:'draw up = rédiger un acte officiel', q:'Could you ___ the NDA before 5 p.m.?', opts:['draw up','turn down','put off'], a:0, ex:'Could you draw up the NDA before 5 p.m.?' },
  { id:'fnd12', cat:'phrasal', rule:'carry out = effectuer (audit, enquête)', q:'We will ___ due diligence on the target.', opts:['carry out','bring up','give up'], a:0, ex:'We will carry out due diligence on the target.' },
  { id:'fnd13', cat:'phrasal', rule:'flag up = signaler un risque / red flag', q:'Please ___ any tax exposure immediately.', opts:['flag up','turn off','break down'], a:0, ex:'Please flag up any tax exposure immediately.' },
  { id:'fnd14', cat:'phrasal', rule:'follow up = faire un suivi / relancer', q:'I will ___ with opposing counsel tomorrow.', opts:['follow up','back out','step down'], a:0, ex:'I will follow up with opposing counsel tomorrow.' },
  { id:'fnd15', cat:'phrasal', rule:'walk through = expliquer étape par étape', q:'Let me ___ you ___ the revised cap clause.', opts:['walk ... through','push ... back','hold ... off'], a:0, ex:'Let me walk you through the revised cap clause.' },
  { id:'fnd16', cat:'phrasal', rule:'push back = résister / contester une demande', q:'Opposing counsel will ___ on the uncapped indemnity.', opts:['push back','set up','look into'], a:0, ex:'Opposing counsel will push back on the uncapped indemnity.' },
  { id:'fnd17', cat:'phrasal', rule:'set up = constituer / créer (société, call)', q:'They plan to ___ a holding vehicle in Luxembourg.', opts:['set up','wrap up','call off'], a:0, ex:'They plan to set up a holding vehicle in Luxembourg.' },
  { id:'fnd18', cat:'phrasal', rule:'wrap up = conclure / finaliser', q:'Let’s ___ the call and circulate next steps.', opts:['wrap up','run out','go over'], a:0, ex:'Let’s wrap up the call and circulate next steps.' },
  { id:'fnd19', cat:'phrasal', rule:'call off = annuler une opération', q:'The sponsor decided to ___ the acquisition.', opts:['call off','turn in','take over'], a:0, ex:'The sponsor decided to call off the acquisition.' },
  { id:'fnd20', cat:'phrasal', rule:'look into = examiner / enquêter', q:'Our IP team will ___ the patent dispute.', opts:['look into','hand over','bring in'], a:0, ex:'Our IP team will look into the patent dispute.' },
  // Numbers (10)
  { id:'fnd21', cat:'numbers', rule:'Décimales en anglais = point (jamais virgule)', q:'How do you write « 14,5 millions d’euros »?', opts:['EUR 14.5 million','EUR 14,5 millions','EUR 14.5 millions'], a:0, ex:'The purchase price is EUR 14.5 million.' },
  { id:'fnd22', cat:'numbers', rule:'100 bps (basis points) = 1,00%', q:'What is 250 bps?', opts:['2.5%','25%','0.25%'], a:0, ex:'The interest margin increased by 250 basis points.' },
  { id:'fnd23', cat:'numbers', rule:'« billion » en anglais = milliard (10⁹)', q:'How do you say « 1,2 milliard de dollars »?', opts:['1.2 billion dollars','1.2 milliard dollars','1.2 trillion dollars'], a:0, ex:'The merger is valued at 1.2 billion dollars.' },
  { id:'fnd24', cat:'numbers', rule:'Format de date US = Mois / Jour / Année', q:'In a US contract, « 03/08/2026 » means:', opts:['March 8, 2026','August 3, 2026','March 2026'], a:0, ex:'Always spell out the month in cross-border contracts.' },
  { id:'fnd25', cat:'numbers', rule:'Adjectif composé avec chiffre = singulier', q:'It is a ___ non-compete clause.', opts:['two-year','two-years','two years'], a:0, ex:'It is a two-year non-compete clause.' },
  { id:'fnd26', cat:'numbers', rule:'Fractions simples : two-thirds', q:'« Deux tiers des actions » = ?', opts:['two-thirds of the shares','two-third of shares','two on three shares'], a:0, ex:'Requires approval from two-thirds of the shares.' },
  { id:'fnd27', cat:'numbers', rule:'Q3 = third quarter', q:'Completion is targeted for Q3 2026:', opts:['the third quarter of 2026','quarter three years','three quarters'], a:0, ex:'Completion is targeted for the third quarter of 2026.' },
  { id:'fnd28', cat:'numbers', rule:'« hundred / million » invariables après chiffre', q:'More than ___ investors subscribed.', opts:['five hundred','five hundreds','five-hundreds'], a:0, ex:'More than five hundred investors subscribed.' },
  { id:'fnd29', cat:'numbers', rule:'En anglais, la virgule sépare les milliers', q:'« 1 250 000 £ » = ?', opts:['£1,250,000','£1.250.000','1,250,000£'], a:0, ex:'Damages are capped at £1,250,000.' },
  { id:'fnd30', cat:'numbers', rule:'Pourcentages lus « point »', q:'« 0,75 % » se dit à l’oral :', opts:['zero point seven five percent','zero comma seventy-five','oh seventy-five'], a:0, ex:'The break fee equals zero point seven five percent.' },
  // Linkers (10)
  { id:'fnd31', cat:'linkers', rule:'Whereas = tandis que / considérant que', q:'___ the Buyer seeks a cap, the Seller refuses.', opts:['Whereas','Therefore','Moreover'], a:0, ex:'Whereas the Buyer seeks a cap, the Seller refuses.' },
  { id:'fnd32', cat:'linkers', rule:'Provided that = à condition que', q:'We agree, ___ notice is sent within 30 days.', opts:['provided that','despite of','unless that'], a:0, ex:'We agree, provided that notice is sent within 30 days.' },
  { id:'fnd33', cat:'linkers', rule:'Accordingly = par conséquent (très C1)', q:'No breach occurred; ___, no indemnity is due.', opts:['accordingly','nonetheless','whereas'], a:0, ex:'No breach occurred; accordingly, no indemnity is due.' },
  { id:'fnd34', cat:'linkers', rule:'Nonetheless = néanmoins (registre cabinet)', q:'Risk is low; ___, we recommend a specific warranty.', opts:['nonetheless','since','for instance'], a:0, ex:'Risk is low; nonetheless, we recommend a specific warranty.' },
  { id:'fnd35', cat:'linkers', rule:'In light of = au vu de', q:'___ recent case law, we revised the clause.', opts:['In light of','In spite','Even though'], a:0, ex:'In light of recent case law, we revised the clause.' },
  { id:'fnd36', cat:'linkers', rule:'Although + phrase complète (sujet + verbe)', q:'___ the terms are strict, the client accepted.', opts:['Although','Despite','In spite of'], a:0, ex:'Although the terms are strict, the client accepted.' },
  { id:'fnd37', cat:'linkers', rule:'Despite + nom / gérondif (jamais « of »)', q:'___ the short deadline, we completed the memo.', opts:['Despite','Despite of','Although'], a:0, ex:'Despite the short deadline, we completed the memo.' },
  { id:'fnd38', cat:'linkers', rule:'Unless = à moins que (+ verbe positif)', q:'The option lapses ___ exercised before Friday.', opts:['unless','unless not','if not'], a:0, ex:'The option lapses unless exercised before Friday.' },
  { id:'fnd39', cat:'linkers', rule:'Subject to = sous réserve de', q:'Signing proceeds ___ board approval.', opts:['subject to','according with','owing of'], a:0, ex:'Signing proceeds subject to board approval.' },
  { id:'fnd40', cat:'linkers', rule:'In addition to = en plus de (+ nom / -ing)', q:'___ auditing the leases, we checked IP filings.', opts:['In addition to','Moreover','Furthermore'], a:0, ex:'In addition to auditing the leases, we checked IP filings.' }
];
