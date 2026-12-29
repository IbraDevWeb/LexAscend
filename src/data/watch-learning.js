// Original reading prompts and language explanations. They describe the
// vocabulary, not the contents of any article whose text was not retrieved.
export const WATCH_DESKS=Object.freeze({
 cases:{label:'Jurisprudence',english:'Case law',questions:['Who are the parties and what procedural stage does the publication identify?','Distinguish the facts, the legal issue and the decision (if a decision is given).','What remains uncertain or would require reading the judgment itself?']},
 legislation:{label:'Législation',english:'Legislation',questions:['Identify the title, jurisdiction and type of instrument.','Check whether the source describes enactment, commencement, a correction or a later amendment.','Explain the stated purpose without assuming that every provision is already in force.']},
 competition:{label:'Concurrence',english:'Competition & antitrust',questions:['Identify the authority, the parties and the practice or transaction discussed.','Distinguish an allegation, investigation, preliminary finding and final outcome.','What evidence or proposed remedy does the source report?']},
 markets:{label:'Régulation financière',english:'Financial regulation',questions:['Identify the regulator, market participants and rule or alleged conduct.','Separate a proposed rule, a charge, an order and a final outcome.','Summarise the stated implications without giving investment advice.']},
 monetary:{label:'Banques centrales',english:'Central banks',questions:['Identify the institution, document type and the date of the decision or speech.','Separate reported economic data from forecasts and the speaker’s interpretation.','Explain the stated policy mechanism and any uncertainty.']},
 indicators:{label:'Indicateurs macroéconomiques',english:'Economic indicators',questions:['Identify the measure, country, reference period and publication date.','Distinguish a level from a change, and check units, seasonal adjustment and revisions.','Explain what the statistic indicates and what it does not establish.']},
 trade:{label:'Commerce international',english:'International trade',questions:['Identify the countries, institutions or agreements referred to.','Distinguish a negotiation, notification, dispute and agreed measure.','Explain the reported development and an unresolved question.']}
});
const V=(term,fr,definition,pattern)=>({term,fr,definition,pattern:pattern||term});
// General vocabulary only; inflections of each term are matched by word boundary.
export const WATCH_VOCAB=[
 V('judgment','jugement, décision judiciaire','A court’s formal decision or the reasons for that decision.','judg(?:e)?ments?'),
 V('appeal','appel, recours','A request for a higher or reviewing body to reconsider a decision.','appeals?|appellant'),
 V('claim','demande, prétention','An assertion or request for a legal remedy; not necessarily an established fact.','claims?|claimants?'),
 V('injunction','injonction','A court order requiring or restraining specified conduct.','injunctions?'),
 V('ruling','décision','A decision on a question or issue, often by a court or authority.','rulings?'),
 V('tribunal','tribunal, juridiction spécialisée','A body that determines disputes or issues within its jurisdiction.','tribunals?'),
 V('proceedings','procédure','Formal steps taken in a legal matter.','proceedings?'),
 V('enact','adopter (une loi)','To make legislation through the relevant lawmaking process.','enact(?:ed|ment|s|ing)?'),
 V('amendment','modification, amendement','A change to the wording or operation of an existing text.','amend(?:s|ed|ing|ments?)?'),
 V('act','loi','In a legislative title, a statute adopted by a legislature.','act(?:s)?(?: of parliament)?'),
 V('regulation','règlement, régulation','A rule or a system of rules governing an activity; meaning depends on context.','regulat(?:ion|ions|ory|or|ors)'),
 V('undertaking','engagement, entreprise','A commitment or, in some legal contexts, a business entity. Read the surrounding text.','undertakings?'),
 V('merger','fusion','A transaction in which businesses combine or control changes.','mergers?'),
 V('acquisition','acquisition','The purchase or obtaining of ownership or control of a business or asset.','acqui(?:sitions?|re[ds]?|ring)'),
 V('competition','concurrence','Rivalry among firms or suppliers in a market.','competition|competitive|anticompetitive'),
 V('antitrust','droit de la concurrence (US)','Rules and enforcement concerned with competition and restraints on it.','anti[- ]?trust'),
 V('cartel','entente anticoncurrentielle','A coordinated arrangement among competitors that may restrict competition.','cartels?'),
 V('remedy','mesure corrective, recours','A measure intended to address a wrong or an identified problem.','remed(?:y|ies|ial)'),
 V('allegation','allégation','A claim that something happened, not proof by itself.','alleg(?:ation[s]?|ed|es|ing)'),
 V('charge','accusation, grief','A formal allegation in enforcement contexts; distinguish it from a finding.','charges?|charged|charging'),
 V('settlement','accord transactionnel','An agreement resolving some or all disputed matters; terms and effect vary.','settlements?|settled'),
 V('securities','titres financiers','Financial instruments such as shares or bonds, depending on context.','securities'),
 V('disclosure','communication d’informations','The act of providing required or relevant information.','disclos(?:ure[s]?|ed|es|ing)'),
 V('enforcement','mise en application, action de contrôle','Steps taken by an authority to implement or enforce rules.','enforc(?:ement|e[ds]?|ing)'),
 V('inflation','inflation','An increase in the general price level over time.','inflation(?:ary)?'),
 V('consumer price index','indice des prix à la consommation','An index tracking changes in prices of a defined consumer basket.','consumer price index|cpi'),
 V('monetary policy','politique monétaire','Central-bank decisions and tools concerning monetary and financial conditions.','monetary policy'),
 V('interest rate','taux d’intérêt','A rate expressing the cost of borrowing or return on a deposit over a stated period.','interest rates?|policy rates?|bank rate'),
 V('basis point','point de base','One hundredth of a percentage point.','basis points?'),
 V('outlook','perspectives','An assessment of how conditions may develop in the future.','outlooks?|forecasts?|projections?'),
 V('gross domestic product','produit intérieur brut','A measure of the value of final goods and services produced in an economy over a period.','gdp|gross domestic product'),
 V('payroll employment','emploi salarié','A count of covered jobs on employer payrolls in the relevant statistical survey.','payrolls?(?: employment)?'),
 V('unemployment','chômage','A labour-market measure using the statistical definition of unemployment.','unemployment|jobless rate'),
 V('earnings','rémunérations, revenus','Money earned; check whether the source means wages, income or company earnings.','earnings'),
 V('revision','révision','A change to a previously released estimate or document.','revisions?|revised'),
 V('tariff','droit de douane','A duty applied to goods under the relevant customs rules.','tariffs?'),
 V('trade agreement','accord commercial','An arrangement between trading partners governing some aspects of trade.','trade agreements?'),
 V('dispute','différend','A disagreement that may be subject to a formal resolution process.','disputes?'),
 V('trade facilitation','facilitation des échanges','Measures intended to simplify and improve trade procedures.','trade facilitation'),
 V('exports','exportations','Goods or services sold to buyers outside the relevant economy.','exports?|exporters?'),
 V('imports','importations','Goods or services purchased from outside the relevant economy.','imports?|importers?')
];
export function headlineVocabulary(title){
 return WATCH_VOCAB.filter(v=>new RegExp('(?:^|[^a-z])(?:'+v.pattern+')(?:$|[^a-z])','i').test(title)).map(({term,fr,definition})=>({term,fr,definition}));
}
