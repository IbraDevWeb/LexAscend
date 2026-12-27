// LexAscend — data/roleplay.js


export const PARTNER_DEALS = [
  { id:'pd1', title:'Acquisition d’une chaîne retail à Paris (40 M€) avec bail critique' },
  { id:'pd2', title:'LBO européen face à des taux d’intérêt élevés (private credit)' },
  { id:'pd3', title:'Déploiement d’un SaaS IA soumis à l’EU AI Act et au RGPD' },
  { id:'pd4', title:'Fusion horizontale soumise au contrôle EC & FTC (clean team)' }
];

export const NEGO_CASES = [
  { title:'1. Plafond d’indemnisation (SPA M&A)', roleA:'Buyer Counsel : obtenir 25% de cap général + indemnité fiscale hors plafond (risque 2,3 M€).', roleB:'Seller Counsel : défendre un cap à 10% pour une sortie propre (clean exit) et limiter à 12 mois.', phrases:['We cannot accept a 10% cap given the identified tax risk.','Could we ring-fence the tax item as a specific indemnity?','In the spirit of compromise, what if we moved to 18%?','We need certainty for our LP investors post-exit.'] },
  { title:'2. Clause MAC entre Signing et Closing', roleA:'Buyer Counsel : inclure les chocs macroéconomiques affectant >15% du CA cible.', roleB:'Seller Counsel : exclure le risque de marché général pour sécuriser la certitude de closing.', phrases:['Seller needs deal certainty between signing and completion.','We propose carving out industry-wide downturns.','A disproportionate impact exception could bridge our positions.','May we revert with revised language tomorrow?'] },
  { title:'3. Sortie cadre dirigeant (UK)', roleA:'Employer Counsel : conclure à £30k ex-gratia + 3 mois garden leave.', roleB:'Executive Counsel : viser £55k et réduire la non-concurrence de 12 à 6 mois.', phrases:['On a without-prejudice basis, we are open to a swift exit.','Given four years of service, £30k understates tribunal risk.','We could reduce the covenant if confidentiality is strengthened.','Let us aim to sign the settlement agreement by Friday.'] },
  { title:'4. Contrat SaaS IA — Legal Privilege', roleA:'Law Firm Counsel : clause no-training absolue + super-cap 2× redevances.', roleB:'Vendor Counsel : éviter toute responsabilité illimitée et limiter le cap à 1× redevance.', phrases:['Client privilege makes explicit no-training wording non-negotiable.','Could we agree on a dedicated super-cap for data breaches?','We confirm zero customer inputs train shared models.','We will circulate our focused markup shortly.'] }
];
