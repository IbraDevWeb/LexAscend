// LexAscend — data/reference.js


export const GRAMMAR_RULES = [
  { id:'g1', title:'Subjonctif mandatif', rule:'Après demand, insist, require, recommend + that : base verbale nue (sans -s).', ex:'The court ordered that the Seller disclose all documents immediately.' },
  { id:'g2', title:'Inversions formelles', rule:'Should / Had / Were en tête de phrase remplace « If » dans un style C1.', ex:'Should any dispute arise, the parties shall refer it to ICC arbitration.' },
  { id:'g3', title:'Shall vs. Must vs. May', rule:'Shall = obligation contractuelle ; May = faculté ; Must = condition ou impératif externe.', ex:'The Buyer may terminate; in that event, the Seller shall refund the deposit.' },
  { id:'g4', title:'Prépositions figées', rule:'pursuant to, liable for, survive (+direct), refrain from -ing, despite (+direct).', ex:'Despite the delay, the Seller remains liable for tax claims pursuant to Clause 8.' },
  { id:'g5', title:'Indénombrables juridiques', rule:'advice, evidence, information, damage (préjudice) : jamais de « s » (sauf damages = indemnités).', ex:'We need compelling documentary evidence before claiming substantial damages.' },
  { id:'g6', title:'Voix passive élégante', rule:'Permet la neutralité et la précision sur les faits ou actes (agent introduit par « by »).', ex:'All prior understandings are superseded by this executed Agreement.' },
  { id:'g7', title:'Hedging diplomatique', rule:'Éviter les ordres directs : privilégier « we would welcome », « subject to », « may wish to ».', ex:'Subject to your instructions, we would welcome a brief call to align.' },
  { id:'g8', title:'Doublets Law French', rule:'Paires figées anglo-saxonnes issues de 1066 — les reconnaître sans les traduire mot à mot.', ex:'This indemnity shall hold harmless and remain null and void upon expiry.' }
];

export const LEGAL_DICT = [
  ['M&A','Closing / Completion','Réalisation définitive'], ['M&A','Signing','Signature engageante'], ['M&A','Due diligence','Audit juridique/financier'], ['M&A','Condition precedent (CP)','Condition suspensive'], ['M&A','Earn-out','Complément de prix'], ['M&A','Indemnity','Indemnité spécifique'], ['M&A','Representations & Warranties','Déclarations et garanties'], ['M&A','Material Adverse Change','Changement défavorable majeur'], ['M&A','Share Purchase Agreement','Contrat de cession de titres'],
  ['Contrats','Breach of contract','Manquement contractuel'], ['Contrats','Force majeure','Force majeure'], ['Contrats','Entire agreement','Clause d’intégralité'], ['Contrats','Severability','Clause de divisibilité'], ['Contrats','Governing law','Loi applicable'], ['Contrats','Boilerplate','Clauses générales finales'], ['Contrats','Liquidated damages','Dommages-intérêts forfaitaires'], ['Contrats','Waiver','Renonciation à un droit'], ['Contrats','Time is of the essence','Délai impératif essentiel'],
  ['Contentieux','Legal privilege','Confidentialité avocat-client'], ['Contentieux','Without prejudice','Sous réserve (confidentiel)'], ['Contentieux','Discovery / Disclosure','Communication de preuves'], ['Contentieux','Injunction','Injonction / référé'], ['Contentieux','Burden of proof','Charge de la preuve'], ['Contentieux','Damages','Dommages-intérêts'], ['Contentieux','Settlement agreement','Transaction amiable'], ['Contentieux','Arbitral award','Sentence arbitrale'], ['Contentieux','Limitation period','Délai de prescription'],
  ['Social','Unfair dismissal','Licenciement abusif'], ['Social','Redundancy','Licenciement économique'], ['Social','Garden leave','Dispense de préavis rémunérée'], ['Social','Restrictive covenant','Clause restrictive (non-conc.)'], ['Social','Whistleblower','Lanceur d’alerte'], ['Social','Severance pay','Indemnité de départ'], ['Social','Gross misconduct','Faute grave'], ['Social','Collective bargaining','Négociation collective'],
  ['Finance','Covenant','Engagement financier'], ['Finance','Default','Cas de défaut'], ['Finance','Syndicated loan','Prêt syndiqué'], ['Finance','Collateral / Security','Sûreté / garantie'], ['Finance','Leverage ratio','Ratio d’endettement'], ['Finance','Term sheet','Lettre de termes'], ['Finance','Beneficial owner','Bénéficiaire effectif'], ['Finance','Subordination','Subordination de créances'],
  ['IP/Tech','Chain of title','Chaîne propre des droits PI'], ['IP/Tech','Trade secret','Secret des affaires'], ['IP/Tech','Assignment of rights','Cession de droits'], ['IP/Tech','Data controller','Responsable de traitement'], ['IP/Tech','Data breach','Violation de données'], ['IP/Tech','Super-cap','Plafond rehaussé dédié'], ['IP/Tech','Licence grant','Octroi de licence']
];

export const FR_UK_US_MAP = [
  ['Procédure de sauvegarde','Administration / Restructuring Plan','Chapter 11 reorganisation','Éviter « safeguard procedure »'],
  ['Clause résolutoire','Termination clause (express)','Termination for breach clause','Ne pas dire « resolutory clause »'],
  ['Délit d’initié','Insider dealing','Insider trading','UK : « dealing », US : « trading »'],
  ['Nullité (contrat)','Void / voidable contract','Void / voidable contract','« Null and void » = nul et non avenu'],
  ['Tribunal de commerce','Commercial Court (High Court)','State / Federal Business Court','Pas de jury en Commercial Court UK'],
  ['CSE (Comité Social & Éco.)','Works council / employee reps','No exact equivalent (unions)','Préciser le contexte légal français'],
  ['Mise en demeure','Formal letter before action','Demand letter / notice of default','Ne pas traduire littéralement'],
  ['Astreinte','Daily penalty / contempt fine','Coercive contempt sanctions','Une « penalty » contractuelle est souvent nulle'],
  ['Cautionnement','Guarantee / suretyship','Guaranty / surety bond','« caution » = prudence en anglais'],
  ['Procès-verbal (AG)','Board / shareholder minutes','Minutes of the meeting','Jamais « verbal process »'],
  ['Faute grave','Gross misconduct','Serious / willful misconduct','Ne pas confondre avec negligence'],
  ['Rupture conventionnelle','Mutual separation / settlement','Separation agreement','Préciser « without prejudice » au UK'],
  ['Droit de préemption','Right of pre-emption','Right of first refusal (ROFR)','US distingue ROFR et ROFO'],
  ['Référé (urgence)','Interim injunction','Preliminary injunction / TRO','TRO = Temporary Restraining Order'],
  ['Prescription extinctive','Limitation period','Statute of limitations','« Prescription » = biens réels en UK'],
  ['Assignation','Claim form / Particulars','Summons and complaint','Ne pas dire « assignation »'],
  ['Conclusions (avocat)','Written submissions / pleadings','Briefs / motions / pleadings','« Conclusion » = fin logique'],
  ['Abus de biens sociaux','Misappropriation of assets','Corporate waste / embezzlement','Infraction propre au droit FR']
];

export const isMetaNote = (s) => /^No exact equivalent|^\(/i.test(String(s || '').trim());

export const EMAIL_TEMPLATES = [
  { title:'Envoi d’un markup SPA', bad:'Hi, please find the contract with our changes. We think some things are not good for us.', c1:'Please find attached our revised draft of the SPA. Our primary comments focus on risk allocation prior to completion; we remain available to discuss.' },
  { title:'Relance diplomatique client', bad:'You didn’t answer my email from Monday. Please reply quickly.', c1:'Further to my note below, we would welcome your instructions on the draft notice ahead of Friday’s filing deadline.' },
  { title:'Notification d’un red flag', bad:'We found a big problem in the lease.', c1:'Our due diligence has flagged a material change-of-control termination right under the flagship lease; we recommend obtaining landlord consent pre-closing.' },
  { title:'Demande d’extension de délai', bad:'We need more time to check all papers.', c1:'Given the volume of supplemental disclosures uploaded overnight, may we propose reverting with consolidated comments by close of business tomorrow?' },
  { title:'Présentation en call client', bad:'Hello I am a junior lawyer in France.', c1:'Good afternoon — I am an associate in our Paris corporate team, supporting today’s call on French employment and lease matters.' },
  { title:'Conclusion BLUF d’un mémo', bad:'First I will explain the history then give the answer.', c1:'In summary, no prior regulatory clearance is required; however, a post-closing notification must be filed within 30 business days.' }
];
