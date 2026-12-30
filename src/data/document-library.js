// Excerpts are short, verbatim quotations from the identified primary source.
// The contextual reading passages, exercises and model contracts are original teaching material.
export const DOCUMENT_CATEGORIES = {
 law:{label:'Droit & institutions',icon:'scales',scene:'legal'},
 history:{label:'Histoire & civilisation',icon:'court',scene:'legal'},
 economy:{label:'Économie',icon:'economy',scene:'economy'},
 research:{label:'Recherche',icon:'notes',scene:'study'},
 literature:{label:'Littérature',icon:'book',scene:'study'},
 contracts:{label:'Contrats & pratique',icon:'briefcase',scene:'dossier'},
 personal:{label:'Mes documents',icon:'folder',scene:'dossier'}
};
const term=(en,fr,definition,example)=>({en,fr,definition,example});
const relate=(view,id,label,tab)=>({view,id,label,tab});
const source=(author,date,url,section)=>({author,date,url,section});
const doc=(id,category,level,year,title,image,src,excerpt,context,guide,terms,quiz,cloze,writing,related)=>({
 id,category,level,year,title,image,source:src,kind:src?'authentic':'original',excerpt,context,guide,terms,
 quiz:{question:quiz[0],options:quiz[1],correct:quiz[2],explanation:quiz[3]},
 cloze:{prompt:cloze[0],answers:cloze[1],explanation:cloze[2]},
 writing:{prompt:writing[0],criteria:writing[1],model:writing[2]},related
});
export const DOCUMENTS = [
 doc('magna-carta','law','B2',1297,'Magna Carta — justice and the law of the land','academy/norman.webp',
 source('Edward I · legislation.gov.uk','1297','https://www.legislation.gov.uk/aep/Edw1cc1929/25/9/section/XXIX','Chapter XXIX'),
 'We will sell to no man, we will not deny or defer to any man either Justice or Right.',
 'Une clause historique issue de la version de 1297, et non le texte intégral de 1215.',
 [
 'The charter associated with 1215 emerged from a conflict between King John and his barons. It did not establish modern universal political rights. Later versions of the charter acquired a different significance: the language of lawful judgment and the limits of arbitrary government became a resource for later lawyers. The version reproduced by the UK legislation website dates to 1297.',
 'Read the sentence as a series of promises made by a ruler. The repeated negative structure describes what authority must not do. Selling justice would turn access to the courts into a transaction; denying it would block a claim; deferring it would put it off. A modern reader should distinguish the historical meaning of the text from later constitutional ideas about fairness and due process.'
 ],[
 term('justice','justice','Fair administration of law; here, access to lawful judgment.','The claimant sought justice through the courts.'),
 term('defer','différer, reporter','To postpone something until a later time.','The court refused to defer the hearing.'),
 term('arbitrary','arbitraire','Based on unconstrained choice rather than a rule or reason.','The statute seeks to prevent arbitrary detention.'),
 term('due process','garanties procédurales','Fair legal procedure; the precise doctrine varies by jurisdiction.','Due process requires attention to procedural safeguards.')
 ],['What does the repeated negative structure do?',['It establishes prohibitions on the ruler’s conduct.','It grants the ruler unlimited discretion.','It states a modern voting rule.'],0,'The parallel promises limit how justice may be administered.'],
 ['To put a decision off until a later date is to ___ it.',['defer'],'Defer is a formal verb meaning postpone.'],
 ['In 70–100 words, explain why the charter is historically significant without claiming it created modern democracy.', ['Distinguish 1215 and the 1297 text','Refer to limits on authority','Avoid anachronism'], 'The charter originated in a medieval struggle over royal power, not a modern movement for universal democracy. Its later wording nevertheless became important to the English legal tradition because it associated lawful judgment with limits on authority. The promise not to sell, deny or delay justice illustrates a principle that later generations could draw upon. The historical context and the later constitutional legacy should therefore be kept distinct.'],
 [relate('culture','art7','Magna Carta et due process','essays'),relate('moocs','common-law','Common Law Foundations'),relate('english','b1-modals','Obligation et interdiction')]),
 doc('bill-rights','law','C1',1689,'Bill of Rights — parliamentary privilege','academy/constitutions-history.webp',
 source('Parliament of England · legislation.gov.uk','1688/1689','https://www.legislation.gov.uk/aep/WillandMarSess2/1/2/introduction?view=plain','Freedom of Speech (historical spelling)'),
 'Freedome of Speech and Debates or Proceedings in Parlyament ought not to be impeached or questioned in any Court or Place out of Parlyament.',
 'La graphie d’époque est conservée. Le titre légal utilise 1688, couramment appelé Bill of Rights 1689.',
 [
 'The constitutional settlement that followed the Glorious Revolution limited the Crown and strengthened Parliament. The passage concerns speech and proceedings inside Parliament, rather than a general right to say anything in every setting. This distinction is crucial: a legal privilege attaches to a particular institutional function.',
 'Notice ought not to and the two passive verbs. The grammatical subject is not a monarch or a judge but parliamentary speech and proceedings. The provision describes the protection they should enjoy against challenge elsewhere. The archaic spelling can be modernised for comprehension, but a legal quotation must preserve the wording of its source.'
 ],[
 term('proceedings','travaux ou débats institutionnels','Formal activities undertaken by a parliamentary or judicial body.','The report records the committee proceedings.'),
 term('questioned','contestés, mis en cause','Here, challenged or scrutinised in another forum.','The validity of the decision was questioned.'),
 term('privilege','privilège parlementaire','A special institutional protection attaching to Parliament’s functions.','Parliamentary privilege protects certain proceedings.'),
 term('settlement','règlement constitutionnel','An arrangement resolving a political or legal conflict.','The settlement altered the relationship between Crown and Parliament.')
 ],['Which statement is supported by this passage?',['It protects every private conversation.','It protects parliamentary proceedings from challenge outside Parliament.','It abolishes courts.'],1,'The location and institutional setting delimit the protection.'],
 ['Complete with the modal phrase meaning a negative duty: proceedings ___ not to be questioned.',['ought'],'Ought not to expresses a normative prohibition.'],
 ['Compare parliamentary privilege with a general liberty of expression in 80–110 words.', ['Identify the institutional scope','Explain the passive construction','Do not conflate distinct rights'], 'The provision is directed at Parliament’s institutional independence. It protects speech and proceedings in Parliament from being challenged elsewhere. General freedom of expression has a different scope and legal framework. The passive wording places the protected activity at the centre of the sentence instead of naming a particular official who might interfere with it. Both ideas concern expression, but the passage cannot be treated as an unlimited individual right.'],
 [relate('moocs','const-law','US & UK Constitutional Law'),relate('english','b2-passive','Voix passive')]),
 doc('first-amendment','law','B2',1791,'First Amendment — freedom of expression','academy/constitutions.webp',
 source('United States Congress · Constitution Annotated','1791','https://constitution.congress.gov/static/files/Literal_Print_of_Constitution_MCT_1.9.26.pdf#page=14','Amendment I (fragment)'),
 'Congress shall make no law respecting an establishment of religion, or prohibiting the free exercise thereof; or abridging the freedom of speech,',
 'Le fragment est le début du premier amendement ; le texte complet aborde aussi la presse, les droits de réunion et de pétition.',
 [
 'Amendments are modifications or additions to the Constitution. The First Amendment belongs to the Bill of Rights, ratified in 1791. Its sentence begins by identifying a government institution and restricting what it may legislate. The language is not a list of instructions for private citizens; it is a constitutional limitation on government power.',
 'A lawyer reading this text must still ask how the provision is interpreted in cases and how it applies to particular facts. Shall make no law is grammatically categorical, but the constitutional doctrine is more developed than that short phrase alone suggests. The word thereof points back to the preceding subject, religion; abridging means reducing or restricting a protected freedom.'
 ],[
 term('shall','doit / ne doit pas (ici)','A traditional legal modal expressing a rule; here combined with no.','The parties shall comply with the agreement.'),
 term('abridging','restreignant','Reducing the scope or enjoyment of a right.','The complaint alleged a measure abridging speech.'),
 term('thereof','de celui-ci / de celle-ci','Formal reference back to an item already mentioned.','The annex forms part thereof.'),
 term('amendment','amendement','A formal alteration or addition to a legal text.','The amendment was ratified.')
 ],['Who is expressly addressed at the beginning?',['The courts of England','Private publishers','Congress'],2,'Congress is the grammatical and institutional subject.'],
 ['The formal reference word meaning of that thing is ___.',['thereof'],'Thereof refers to the preceding noun.'],
 ['Rewrite the excerpt in plain contemporary English, then explain one limit of relying only on a short quotation.', ['Preserve the negative restriction','Mention religion and expression','Distinguish text from case-law application'], 'Congress must not enact laws establishing religion, preventing its free practice or restricting speech. The remainder of the amendment also addresses the press and other freedoms. The wording sets a constitutional constraint. Applying it to a modern dispute also requires identifying the relevant government action and examining the applicable judicial interpretation. A short excerpt cannot by itself decide every case.'],
 [relate('moocs','const-law','Droit constitutionnel comparé'),relate('english','b1-modals','Les modaux')]),
 doc('marbury','law','C1',1803,'Marbury v. Madison — judicial review','academy/law-reports.webp',
 source('US Supreme Court · U.S. Reports, Library of Congress','1803','https://tile.loc.gov/storage-services/service/ll/usrep/usrep005/usrep005137/usrep005137.pdf#page=41','5 U.S. (1 Cranch) 137, 177 · opinion of Marshall CJ'),
 'It is emphatically the province and duty of the judicial department to say what the law is.',
 'Un arrêt fondateur sur le contrôle de constitutionnalité ; citation de l’opinion de la Cour.',
 [
 'William Marbury sought a judicial remedy after a commission appointing him to office was not delivered. The Supreme Court considered a dispute that raised questions about jurisdiction and the relationship between an Act of Congress and the Constitution. The decision became a foundational authority for judicial review in the United States.',
 'The opinion’s famous sentence is not a free-standing assertion that judges can make every political choice. Province describes a sphere of authority; duty describes an obligation. The reasoning treats the Constitution as a superior legal norm. When preparing a case brief, separate the immediate remedy sought, the question of the Court’s power and the wider constitutional significance of the reasoning.'
 ],[
 term('province','domaine de compétence','A sphere of proper authority or responsibility.','The interpretation of the law falls within the province of the court.'),
 term('jurisdiction','compétence juridictionnelle','The legal power of a court to hear or decide a matter.','The claimant challenged the court’s jurisdiction.'),
 term('judicial review','contrôle juridictionnel','Judicial examination of legality or constitutionality; meaning varies by system.','Judicial review may test the validity of a measure.'),
 term('remedy','voie de recours / réparation','Relief available to address a legal wrong.','The applicant sought an appropriate remedy.')
 ],['What distinction is essential in a case brief?',['Citation length and page size','The immediate remedy and the broader constitutional principle','The claimant’s popularity and the date of printing'],1,'The disposition and the wider reasoning are different parts of legal analysis.'],
 ['A court’s legal power to hear a matter is its ___.',['jurisdiction'],'Jurisdiction is not the same as the outcome on the merits.'],
 ['Prepare a 90–120 word case brief: dispute, issue, constitutional significance.', ['State the dispute','Identify the judicial power issue','Explain the significance without overstating it'], 'Marbury sought relief after his appointment commission was withheld. The dispute required the Supreme Court to examine its own power to grant the requested remedy and the relationship between legislation and the Constitution. Marshall’s opinion treated the Constitution as the superior norm and articulated the courts’ role in determining the applicable law. The decision is significant as a foundational statement of judicial review, rather than a general licence for judges to replace political decision-making.'],
 [relate('moocs','const-law','US & UK Constitutional Law'),relate('moocs','common-law','Raisonnement de common law'),relate('english','c1-focus','Focalisation')]),
 doc('brown','law','C1',1954,'Brown v. Board of Education — equal protection','academy/court.webp',
 source('US Supreme Court · National Archives','1954','https://www.archives.gov/milestone-documents/brown-v-board-of-education','347 U.S. 483 · opinion'),
 'Separate educational facilities are inherently unequal.',
 'L’arrêt porte sur la ségrégation raciale dans l’enseignement public et le quatorzième amendement.',
 [
 'The Supreme Court considered challenges to state-imposed racial segregation in public education. Its constitutional analysis rejected the premise that segregated public schools could meet the requirement of equal protection merely by having comparable physical facilities. The decision was a turning point in the struggle against legal segregation.',
 'Inherently is the central adverb: it presents the inequality as resulting from separation itself, not only from visible differences in resources. A case note should therefore distinguish the constitutional conclusion from the later practical process of implementation. The ruling did not mean that segregation in society ended immediately.'
 ],[
 term('inherently','intrinsèquement','By the very nature of the thing, not merely by accident.','An inherently unequal system cannot be fixed by superficial changes.'),
 term('segregation','ségrégation','Institutional separation of people, here under state law by race.','The litigation challenged segregation in public schools.'),
 term('equal protection','égale protection des lois','The constitutional equality guarantee invoked in this case.','The court examined the equal protection claim.'),
 term('implementation','mise en œuvre','The process of putting a decision into practice.','Implementation required further action.')
 ],['What does inherently convey?',['The inequality is intrinsic to the separation.','The inequality occurs only in a few badly managed schools.','The Court did not consider equality.'],0,'The adverb identifies the nature of the constitutional problem.'],
 ['The process of putting a court decision into practice is its ___.',['implementation'],'A judicial ruling and its implementation are not identical.'],
 ['Write a short analysis of the adverb inherently and explain why the ruling mattered.', ['Explain the word in context','Connect to constitutional equality','Distinguish judgment from implementation'], 'Inherently signals that the constitutional problem was not limited to unequal buildings or material resources. State-imposed racial separation in public education was itself incompatible with equal protection. The ruling therefore rejected the premise underpinning separate schooling. Its legal significance was considerable, although the process of turning the judgment into practical equality required further proceedings and social change.'],
 [relate('moocs','const-law','Droit constitutionnel américain'),relate('english','b2-wordfamilies','Familles de mots')]),
 doc('udhr','law','A2',1948,'Universal Declaration — dignity and rights','academy/constitutions.webp',
 source('United Nations General Assembly','10 December 1948','https://www.un.org/about-us/universal-declaration-of-human-rights','Article 1, opening sentence'),
 'All human beings are born free and equal in dignity and rights.',
 'Une première lecture accessible. La Déclaration universelle est un texte proclamé en 1948, distinct d’un traité international.',
 [
 'The United Nations adopted the Declaration in 1948. Article 1 begins with all human beings. It does not say only citizens of one country. The sentence expresses a universal principle of equality and human dignity. Read the subject, verb and adjectives separately.',
 'The words free and equal describe people. Dignity means the respect that every human being deserves. Rights are freedoms or protections. The Declaration is important in the history of international human rights, but a declaration and a legally binding treaty are different types of document.'
 ],[
 term('human beings','êtres humains','People, without distinction of nationality or status.','All human beings deserve respect.'),
 term('equal','égaux','Having the same value or status in the relevant sense.','They are equal in dignity.'),
 term('dignity','dignité','The value and respect owed to a person.','Human dignity matters.'),
 term('rights','droits','Freedoms or protections that a person may claim.','The document describes human rights.')
 ],['Who does the opening sentence refer to?',['Only diplomats','All human beings','Only people in one country'],1,'All makes the scope universal.'],
 ['Complete: all human beings are born free and ___.',['equal'],'Equal is the adjective paired with free.'],
 ['Write three or four simple English sentences explaining the principle.', ['Use all correctly','Use at least two words from the glossary','Use the present simple'], 'All people are human beings. They are equal in dignity. They have rights. The Declaration expresses a universal principle.'],
 [relate('moocs','const-law','Institutions et droits'),relate('english','a2-present','Présent simple'),relate('english','a2-pronouns','Adjectifs et pronoms')]),
 doc('india-preamble','law','B2',1949,'The Constitution of India — the Preamble','academy/constitutions-history.webp',
 source('Constituent Assembly of India · Legislative Department','26 November 1949 · amended text','https://www.legislative.gov.in/static/uploads/2025/07/359f70a69695affb9d72f8393102bd2e.pdf#page=59','Preamble, concluding wording'),
 'do HEREBY ADOPT, ENACT AND GIVE TO OURSELVES THIS CONSTITUTION.',
 'La Constitution a été adoptée en novembre 1949. La version officielle consultée intègre les modifications ultérieures.',
 [
 'The Preamble uses a collective voice: the people are presented as the source of the constitutional act. The text was adopted by the Constituent Assembly in 1949, and most provisions entered into force in January 1950. The edition linked here includes later amendments, so the reader must not assume every word appeared in the original text.',
 'Hereby is a performative legal adverb: the instrument does something through its own words. Adopt, enact and give form a sequence of solemn verbs. The first-person plural ourselves reinforces the idea of collective authorship. Compare that perspective with the voice of a ruler in a medieval charter and with the restriction on Congress in the American First Amendment.'
 ],[
 term('hereby','par les présentes','By this very act or instrument.','The assembly hereby adopts the resolution.'),
 term('enact','adopter / promulguer un texte','To make legislation or a formal legal rule.','The legislature enacted a new statute.'),
 term('preamble','préambule','Introductory statement explaining the basis or aims of a text.','The preamble sets out constitutional values.'),
 term('solemnly','solennellement','In a serious, formal manner.','The assembly solemnly declared its commitment.')
 ],['What function does hereby have?',['It refers to an unrelated future event.','It turns the text into an act of formal declaration.','It expresses doubt.'],1,'Hereby points to the act performed by the document.'],
 ['The introductory statement of a constitution is its ___.',['preamble'],'A preamble introduces purposes and principles.'],
 ['Compare the voice of the Indian Preamble and Magna Carta in 80–100 words.', ['Identify the collective voice','Explain hereby','Avoid claiming both documents have the same historical function'], 'The Indian Preamble presents the people as the collective authors of a constitutional act. Its use of hereby signals that the words perform the act of adoption. Magna Carta originated in a medieval conflict involving royal authority and used promises made by a ruler. The texts share a formal legal register, but they express different historical relationships between political power and those governed.'],
 [relate('culture','art7','Magna Carta et due process','essays'),relate('moocs','const-law','Droit constitutionnel comparé'),relate('english','c1-focus','Focalisation')]),
 doc('cisg-offer','law','C1',1980,'CISG — when a proposal becomes an offer','academy/contract.webp',
 source('United Nations · UNCITRAL','1980','https://uncitral.un.org/sites/default/files/media-documents/uncitral/en/19-09951_e_ebook.pdf#page=15','Article 14(1), fragment'),
 'if it is sufficiently definite and indicates the intention of the offeror to be bound in case of acceptance.',
 'Convention de Vienne sur la vente internationale de marchandises ; extrait de la règle de formation.',
 [
 'Article 14 addresses the formation of a contract within the Convention’s scope. A proposal directed to specific persons can qualify as an offer when its terms are sufficiently definite and the proposer intends to be bound if it is accepted. The rest of the provision helps determine whether the goods, quantity and price are identifiable.',
 'Imagine a supplier sends a buyer a message that names the goods but leaves quantity and price for further discussion. The legal issue is not simply whether the message has the word offer in its subject line. The commercial wording and circumstances matter. This is a classroom illustration, not advice about whether the Convention governs a particular transaction.'
 ],[
 term('offeror','offrant','The person making the offer.','The offeror set a deadline for acceptance.'),
 term('bound','lié juridiquement','Under a legal obligation.','The seller intended to be bound by the accepted terms.'),
 term('sufficiently definite','suffisamment précis','Clear enough for the relevant legal purpose.','The proposal must be sufficiently definite.'),
 term('acceptance','acceptation','Agreement to an offer under the applicable formation rules.','Acceptance may conclude a contract.')
 ],['What matters under the quoted fragment?',['Whether the message is printed on formal letterhead','Certainty and intention to be bound','Whether the goods are already delivered'],1,'The fragment identifies two substantive conditions.'],
 ['The party who makes an offer is the ___.',['offeror'],'The offeree is the recipient, not the maker.'],
 ['Draft a brief client-style explanation of why a commercial proposal is not necessarily an offer.', ['Distinguish proposal and offer','Identify sufficient detail and intention','Use a cautious modal'], 'A commercial proposal is not necessarily an offer capable of acceptance. Under the quoted CISG provision, sufficient definiteness and an intention to be bound are important. A message that leaves essential commercial matters to future agreement may raise doubts on both points. We would need to review the full communication, the circumstances and the applicable rules before reaching a conclusion.'],
 [relate('moocs','contract-law','Contract Law Essentials'),relate('english','c1-hedging','Formuler avec prudence'),relate('simulations',null,'Dossiers professionnels')]),
 doc('gettysburg','history','B2',1863,'Gettysburg Address — rhetoric and remembrance','academy/constitutions-history.webp',
 source('Abraham Lincoln · Library of Congress','19 November 1863','https://www.loc.gov/exhibits/gettysburg-address/ext/trans-nicolay-copy.html','Nicolay copy, fragment'),
 'The world will little note, nor long remember what we say here; while it can never forget what they did here.',
 'Version manuscrite Nicolay : les versions connues de ce discours présentent des différences rédactionnelles.',
 [
 'Lincoln spoke at the dedication of a cemetery during the American Civil War. Rather than dwelling on military detail, the passage contrasts speech with action and the limited role of the speaker with the enduring significance of the people he commemorates. This makes the text a useful example of rhetoric as well as a historical document.',
 'Little note and long remember form a contrast with never forget. Nor links negative ideas. The clauses also contrast we and they, and say and did. The rhythm reinforces the argument that the ceremony should direct attention away from the words of the speaker and towards the historical sacrifice.'
 ],[
 term('note','remarquer / prêter attention à','Here, give attention to or take notice of.','Few readers will note the difference.'),
 term('dedication','inauguration / dédicace','Formal act of assigning a place to a memorial purpose.','The speech marked the dedication of a cemetery.'),
 term('nor','ni','Conjunction linking a second negative idea.','It was neither simple nor quick.'),
 term('rhetoric','rhétorique','The use of language to persuade or move an audience.','The speech employs concise rhetoric.')
 ],['What opposition structures the quoted passage?',['Words spoken versus actions performed','Two economic forecasts','A contract and an invoice'],0,'We say / they did is the key antithesis.'],
 ['Use the conjunction introducing a second negative idea: neither the place ___ the date.',['nor'],'Neither pairs with nor.'],
 ['Explain the rhetorical contrast in 60–100 words. Avoid merely retelling the historical setting.', ['Identify the two pronouns','Quote or paraphrase the contrast','Explain its effect'], 'Lincoln contrasts the speech of the living with the actions of those being commemorated. The words we and they separate the speaker’s group from the people whose conduct matters most. The parallel clauses contrast remembering words with remembering actions. The rhetoric directs the audience towards remembrance rather than admiration of the speech itself.'],
 [relate('english','b1-narrative','Raconter au passé'),relate('english','c1-focus','Focalisation et contraste'),relate('culture',null,'Culture & histoire')]),
 doc('emancipation','history','B2',1863,'Emancipation Proclamation — scope and wording','academy/constitutions-history.webp',
 source('Abraham Lincoln · National Archives','1 January 1863','https://www.archives.gov/milestone-documents/emancipation-proclamation','Proclamation, fragment of the operative language'),
 'are, and henceforward shall be free;',
 'Texte historique : la formule doit être lue avec le périmètre territorial de la proclamation.',
 [
 'The Emancipation Proclamation was issued in 1863 during the American Civil War. It declared freedom for enslaved people in designated areas in rebellion, rather than abolishing slavery everywhere in the United States in that instant. Its scope was defined by the proclamation itself. Slavery was later abolished constitutionally through the Thirteenth Amendment.',
 'Henceforward means from this point onwards. The combination of are and shall be presents a status asserted in the present and intended to continue. Historical legal reading requires more than translating the most memorable words: identify exactly which people the sentence concerns, what authority issues the document and what circumstances limit the declaration.'
 ],[
 term('henceforward','désormais','From that time onward.','The rule shall henceforward apply.'),
 term('proclamation','proclamation','A formal public declaration by an authority.','The president issued a proclamation.'),
 term('scope','champ d’application','The people, situations or matters covered by a rule.','The document had a defined territorial scope.'),
 term('abolish','abolir','Formally put an end to a system or practice.','The amendment sought to abolish slavery.')
 ],['Which reading is historically responsible?',['The proclamation had a defined scope.','It immediately ended slavery throughout the world.','It concerned only taxation.'],0,'The geographic and legal qualifications matter.'],
 ['Give the formal equivalent of from now on: ___.',['henceforward','henceforth'],'Both expressions denote continuation from a stated time.'],
 ['Explain in English why a headline quotation is insufficient to identify the legal scope.', ['Distinguish the quoted status from its scope','Recognise the historical chronology','Use one precise time connector'], 'The phrase states an ongoing status, but the preceding words determine who falls within its scope. The proclamation applied to designated areas in rebellion and was not a universal abolition measure at that moment. Reading the complete instrument is therefore necessary before describing its legal effect. Subsequent constitutional abolition must be distinguished from the 1863 proclamation.'],
 [relate('culture','world-haiti','Révolution et indépendance en Haïti','essays'),relate('english','c1-time','Perspective temporelle')]),
 doc('mandela','history','C1',1994,'Nelson Mandela — inaugural address','lexascend-architecture.webp',
 source('Nelson Mandela · Nelson Mandela Foundation','10 May 1994','https://tpy.nelsonmandela.org/footnotes/42','Statement at his inauguration, fragment'),
 'Never, never and never again shall it be that this beautiful land will again experience the oppression of one by another',
 'Discours inaugural prononcé à Pretoria après la transition démocratique de 1994.',
 [
 'Mandela’s inauguration marks South Africa’s transition to a democratic government after apartheid. The speech addresses a country that had institutionalised racial inequality. Its forward-looking language speaks to the task of building political institutions in which all citizens can participate.',
 'The initial repeated negative adverb never triggers an emphatic inversion: shall precedes the subject it. In ordinary English, the same idea could be expressed without inversion. The rhetorical construction places determination at the start of the sentence. It is an excellent contrast with formal legislative drafting: both can use shall, but a political promise and a legal obligation are different genres.'
 ],[
 term('oppression','oppression','Systematic unfair domination or treatment.','The speech rejects oppression.'),
 term('inauguration','investiture','Ceremony marking entry into public office.','The inaugural address was delivered in Pretoria.'),
 term('inversion','inversion syntaxique','Reversal of usual subject–auxiliary order for emphasis.','Never has the contrast been clearer.'),
 term('transition','transition','Movement from one political or institutional arrangement to another.','The transition required political negotiation.')
 ],['Why is shall placed before it?',['It is a question requesting information.','A fronted negative expression triggers emphatic inversion.','The subject has been omitted.'],1,'Never again at the front triggers subject–auxiliary inversion.'],
 ['Complete the inversion: Never again ___ we accept such inequality.',['shall','will'],'Both auxiliaries can create emphatic future-oriented statements.'],
 ['Rewrite the passage’s core idea without inversion, then explain what the original construction adds.', ['Preserve the commitment','Identify the fronted negative','Distinguish rhetoric from binding legal language'], 'The country should never again experience one group’s oppression of another. The original fronted negative is repeated, creating a solemn and emphatic rhythm. Inversion places the auxiliary before the grammatical subject. Although shall has a formal sound, this is a political address and not itself the text of a statute establishing a legal rule.'],
 [relate('english','c1-inversion','Inversion emphatique'),relate('english','c1-focus','Focalisation'),relate('culture',null,'Culture & histoire')]),
 doc('imf-weo','economy','C1',2025,'World Economic Outlook — reading a forecast','academy/crash.webp',
 source('International Monetary Fund','22 April 2025','https://www.imf.org/en/Publications/WEO/Issues/2025/04/22/world-economic-outlook-april-2025','April 2025, overview'),
 'Global headline inflation is expected to decline at a slightly slower pace than what was expected in January.',
 'Rapport daté d’avril 2025 : support d’analyse de prévisions historiques, pas une mise à jour des perspectives actuelles.',
 [
 'A forecast is conditional on information and assumptions available when it is produced. The April 2025 World Economic Outlook revised the earlier assessment amid substantial policy uncertainty surrounding tariffs and trade. Reading such a report requires identifying the publication vintage before comparing it with later outcomes or updates.',
 'Expected to decline is not the same as declined. The passive reporting construction signals an expectation, not an observed result. A slower pace of decline also differs from an increase: a rate can fall less quickly and still be falling. In a commercial briefing, retain the date, distinguish a forecast from fact, and avoid treating the report as a prediction made with certainty.'
 ],[
 term('headline inflation','inflation globale','Overall measured price inflation, including volatile components.','Headline inflation may differ from core inflation.'),
 term('forecast','prévision','A conditional estimate of future developments.','The forecast was revised as assumptions changed.'),
 term('pace','rythme','The speed of a movement or change.','Growth continued at a slower pace.'),
 term('tariffs','droits de douane','Taxes or duties levied on traded goods.','Tariffs can affect the cost of imports.')
 ],['What does the quotation predict?',['Inflation must increase.','The January outcome was observed.','Inflation is expected to fall more slowly than previously anticipated.'],2,'A slowing decline is still a decline.'],
 ['A conditional estimate of future developments is a ___.',['forecast','projection'],'Neither means a realised outcome.'],
 ['Write a dated 70–100 word economic briefing about the excerpt. Do not present it as a current forecast.', ['Include the vintage','Distinguish forecast and actual result','Use appropriately cautious language'], 'In its April 2025 World Economic Outlook, the IMF anticipated a slower decline in headline inflation than in its January assessment. This was a revision of the projected path rather than evidence that inflation had already increased. The assessment reflected information and uncertainty at the time. A contemporary decision-maker would need to consult newer publications and actual data before relying on that projection.'],
 [relate('watch',null,'Veille économique'),relate('culture','art3','Crise de 1929 et régulation','essays'),relate('english','c1-hedging','Prudence et nuances')]),
 doc('boe-minutes','economy','B2',2025,'Bank of England — reading a policy decision','academy/banking.webp',
 source('Bank of England · Monetary Policy Committee','6 November 2025','https://www.bankofengland.co.uk/monetary-policy-summary-and-minutes/2025/november-2025','November 2025 monetary policy summary'),
 'At its meeting ending on 5 November 2025, the Monetary Policy Committee voted by a majority of 5–4 to maintain Bank Rate at 4%.',
 'Exemple historique précis : la décision de novembre 2025, pas le taux en vigueur aujourd’hui.',
 [
 'A monetary policy committee publishes both its decision and the reasoning behind it. The quoted sentence records a specific meeting rather than a permanent policy setting. A narrow vote shows that committee members did not all favour the same decision. It does not, by itself, reveal each member’s reasons.',
 'Maintain describes leaving something unchanged. The decision, the vote and the reference date are three different pieces of information. An effective business update can report those facts in one short sentence and then analyse the reasons separately using the full minutes. Do not infer the next interest-rate move from a single vote.'
 ],[
 term('maintain','maintenir','Keep something at the same level.','The committee decided to maintain the rate.'),
 term('majority','majorité','More than half of the votes cast in the stated decision.','The proposal passed by a narrow majority.'),
 term('Bank Rate','taux directeur de la Banque d’Angleterre','The Bank of England’s policy rate.','The minutes explain the Bank Rate decision.'),
 term('minutes','procès-verbal / compte rendu','The formal record of a meeting.','The minutes recorded differing views.')
 ],['What was the decision at the stated meeting?',['The rate was maintained.','The vote was unanimous.','The rate is necessarily the same today.'],0,'The dated quotation states an unchanged rate and a divided vote.'],
 ['A formal written record of a meeting is called the ___.',['minutes'],'Minutes is normally plural in this meaning.'],
 ['Write a two-sentence business update giving the date, decision and vote, followed by one limitation.', ['Report the date and decision','Mention the vote split','Do not speculate about the present rate'], 'At the meeting ending on 5 November 2025, the MPC decided to keep Bank Rate unchanged, with five votes in favour of that decision and four against. The narrow majority indicates disagreement at that meeting, but does not establish the rate at a later date or the direction of the next decision.'],
 [relate('watch',null,'Veille anglophone'),relate('moocs','banking','Banking, Finance & Compliance'),relate('english','b2-reported','Discours indirect')]),
 doc('fed-research','research','C1',2024,'Disagreement About the Term Structure of Inflation Expectations','academy/banking.webp',
 source('Hie Joo Ahn & Leland E. Farmer · Federal Reserve FEDS','September 2024','https://www.federalreserve.gov/econres/feds/disagreement-about-the-term-structure-of-inflation-expectations.htm','FEDS 2024-084, abstract · DOI 10.17016/FEDS.2024.084'),
 'During economic downturns, heterogeneous reactions to public information become a key driver of disagreement at all horizons.',
 'Article de recherche accessible via le site de la Réserve fédérale. Les conclusions sont celles des auteurs, et non une position officielle du Board.',
 [
 'The paper investigates why professional forecasters disagree about inflation at different future horizons. The authors use survey data and a model to distinguish sources of disagreement. The abstract reports a pattern that varies with the economic environment. A careful reader needs to distinguish the research question, the method, the observed or estimated pattern and its interpretation.',
 'Heterogeneous means diverse rather than identical. Horizon refers to a period into the future over which an expectation is formed. A key driver is an important explanatory factor, not necessarily the only cause. Research abstracts often compress methods and findings into few sentences, so a report to a colleague should preserve the authors’ qualifications and avoid generalising beyond the analysis.'
 ],[
 term('heterogeneous','hétérogènes','Varying across people or observations.','The sample showed heterogeneous responses.'),
 term('downturn','ralentissement / repli économique','A period of declining or weaker economic activity.','The analysts examined behaviour during a downturn.'),
 term('horizons','horizons de prévision','Future time periods to which expectations refer.','The effect differs across forecasting horizons.'),
 term('driver','facteur déterminant','An important factor associated with a result.','The model identifies a possible driver of disagreement.')
 ],['Which is the most responsible interpretation?',['The abstract proves all people react identically.','The authors identify an important factor in disagreement during downturns.','The Board has announced a new policy rate.'],1,'The excerpt is a research finding, not a policy announcement.'],
 ['The adjective meaning varied across observations is ___.',['heterogeneous'],'It contrasts with homogeneous.'],
 ['Write an 80–120 word abstract-style summary that separates the research question, approach and result.', ['Attribute the findings to the authors','Mention the survey/model approach','Use restrained language'], 'Ahn and Farmer investigate differences in professional inflation forecasts across time horizons. Using survey evidence and a model, they distinguish several potential sources of disagreement. They report that during downturns, differing reactions to public information are an important component of disagreement across horizons. The result is a research finding within the authors’ framework, rather than an official Federal Reserve policy stance.'],
 [relate('english','c1-hedging','Modalité et prudence'),relate('english','c1-nonfinite','Concision académique'),relate('watch',null,'Veille économique')]),
 doc('austen','literature','B1',1813,'Pride and Prejudice — the opening sentence','english/b1-grammar.webp',
 source('Jane Austen · Project Gutenberg, eBook 1342','1813','https://www.gutenberg.org/cache/epub/1342/pg1342.html.utf8.gzip','Chapter I, opening sentence'),
 'It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.',
 'Roman de Jane Austen publié en 1813. L’ouverture met en scène les conventions sociales à travers l’ironie.',
 [
 'The narrator begins with a sentence that sounds like a general truth. The claim is about marriage and wealth. It is also ironic: the story will invite the reader to question what society assumes about money, marriage and status. A literary reader should not simply accept the narrator’s opening statement as the author’s personal belief.',
 'Universally means by everyone or everywhere. Acknowledged is a past participle: the sentence presents the claim as something broadly accepted. In possession of means having. In want of expresses needing or supposedly lacking something, rather than simply using the modern verb want. The formal syntax creates the voice of a social rule.'
 ],[
 term('acknowledged','reconnu / admis','Accepted or recognised as true by others.','The principle is widely acknowledged.'),
 term('fortune','fortune / patrimoine','Here, considerable material wealth.','He inherited a fortune.'),
 term('in possession of','en possession de','Having or holding something.','The buyer is in possession of the document.'),
 term('irony','ironie','A contrast between apparent meaning and a deeper implication.','The opening uses irony to challenge social assumptions.')
 ],['What should a reader notice?',['The sentence is an official law.','The claim sounds universal but may be ironic.','The novel is a statistical report.'],1,'The formal generalisation invites a critical reading.'],
 ['The literary device involving a contrast between apparent and deeper meaning is ___.',['irony'],'Irony is a key feature of this opening.'],
 ['Rewrite the sentence in simpler English, then explain the possible irony.', ['Mention wealth and marriage','Separate the claim from the author’s belief','Write 3–5 sentences'], 'Society supposedly believes that a wealthy unmarried man needs a wife. The sentence sounds like a universal rule, but the certainty itself creates irony. The reader should ask whose interests such a belief serves rather than assume that the narrator’s words are literally true.'],
 [relate('english','b2-passive','Participe et voix passive'),relate('english','b1-wordbuilding','Familles de mots'),relate('culture',null,'Culture et histoire')]),
 doc('sample-nda','contracts','B2',2026,'Confidentiality agreement — reading an NDA','academy/tech.webp',null,null,
 'Modèle pédagogique fictif, rédigé pour l’entraînement. Ce document n’est ni un contrat conclu ni un modèle validé pour un usage juridique réel.',
 [
 '1. Purpose. Alder Design Ltd and Rowan Research Ltd intend to discuss a possible collaboration. The receiving party shall use confidential information disclosed by the other party solely to evaluate that collaboration. It shall not disclose the information to any third party except to authorised representatives who need it for that purpose and are subject to confidentiality obligations.',
 '2. Exclusions. Confidential information does not include information that is publicly available without breach of this agreement, already lawfully known to the receiving party or independently developed without use of the disclosed material. Where disclosure is required by law, the receiving party shall, to the extent legally permitted, give the disclosing party reasonable notice.',
 '3. Return of documents. On written request, each receiving party shall return or delete confidential materials in its possession, subject to legally required retention and reasonable technical limitations relating to backups. The obligations in this sample clause continue for two years from the date of disclosure. This fictional excerpt deliberately leaves governing law and remedies for discussion.'
 ],[
 term('receiving party','partie destinataire','The party receiving confidential information.','The receiving party shall restrict access.'),
 term('disclosing party','partie divulgatrice','The party providing confidential information.','The disclosing party may request deletion.'),
 term('solely','exclusivement','Only for the stated purpose.','The data may be used solely for testing.'),
 term('to the extent','dans la mesure où','A qualification that limits how far a condition applies.','Notice is required to the extent permitted by law.')
 ],['May the receiving party share information with any third party?',['Yes, without limit.','Only within the stated exception for authorised representatives.','Yes, if it is commercially useful.'],1,'The purpose and authorised-representative restrictions apply.'],
 ['Complete with the word meaning exclusively: use the materials ___ for review.',['solely','only'],'Solely is common in formal contractual drafting.'],
 ['Write a short client note identifying two obligations, an exception and one unanswered question.', ['Identify the purpose restriction','Identify notice or return obligations','Recognise an omitted contractual issue'], 'The sample requires the recipient to restrict use to evaluation of the collaboration and to limit disclosure to authorised representatives. It also provides for notice of legally required disclosure where permitted. Publicly available information may fall outside the confidential category. Before using such wording in a real transaction, the parties would need to settle issues such as governing law and available remedies.'],
 [relate('moocs','contract-law','Contract Law Essentials'),relate('culture','ca5','AI procurement : confidentialité','comm'),relate('english','b1-modals','Obligations et permissions')]),
 doc('sample-supply','contracts','C1',2026,'Supply agreement — delivery, notice and cure','academy/contract.webp',null,null,
 'Exercice original de lecture contractuelle : entreprises, montants et clauses fictifs, sans valeur de conseil.',
 [
 '1. Delivery. Cedar Components agrees to deliver 200 inspection modules to Harbour Instruments by 30 June. The buyer shall notify the supplier in writing of any material non-conformity within ten business days of receipt. Failure to give notice within that period shall not affect defects that could not reasonably have been identified upon an ordinary inspection.',
 '2. Cure. Following a valid notice, the supplier shall, at its own expense, repair or replace the affected modules within fifteen business days, unless the parties agree another period in writing. If the supplier fails to cure the notified non-conformity within the applicable period, the buyer may reject the affected modules and request repayment of the corresponding purchase price.',
 '3. Changes. No variation of the delivery dates or specifications shall take effect unless agreed in writing by both parties. The parties shall cooperate in good faith to resolve operational difficulties. This training extract omits matters such as governing law, liability limits and dispute resolution; those omissions are intentional for the analysis task.'
 ],[
 term('non-conformity','non-conformité','A mismatch with a contractual requirement.','The buyer notified a material non-conformity.'),
 term('cure','remédier / remédiation','Correcting a breach or specified defect.','The supplier was allowed time to cure the defect.'),
 term('unless','sauf si','Introducing an exception to a condition or rule.','The period applies unless the parties agree otherwise.'),
 term('variation','modification contractuelle','An agreed change to existing contractual terms.','Any variation must be recorded in writing.')
 ],['What must happen before the stated right to reject arises?',['The buyer changes the specifications unilaterally.','The supplier fails to cure within the applicable period following valid notice.','The buyer receives a satisfactory delivery.'],1,'The clause sets a notice-and-cure sequence before rejection.'],
 ['A contractual change is a ___.',['variation','amendment'],'Variation is the term used in this training clause.'],
 ['Draft a practical chronology for a client and identify one missing provision, in 90–120 words.', ['Identify the notice period','Identify the cure period and exception','State the consequence and missing issue'], 'The buyer should inspect the modules upon receipt and notify material defects in writing within ten business days, subject to the exception for defects not reasonably detectable on ordinary inspection. After valid notice, the supplier is to repair or replace within fifteen business days unless another period is agreed in writing. If cure fails within the applicable period, the sample provides a right to reject the affected modules and request corresponding repayment. Governing law and the wider remedies framework remain to be agreed.'],
 [relate('moocs','contract-law','Contract Law Essentials'),relate('simulations',null,'Dossiers professionnels'),relate('english','c1-conditional','Conditionnels complexes')])
];
export const DOCUMENT_BY_ID=Object.fromEntries(DOCUMENTS.map(d=>[d.id,d]));
export const LEVEL_RANK={A2:0,B1:1,B2:2,C1:3};
export const normalizeSearch=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export const matchesDocument=(d,q)=>normalizeSearch([d.title,d.context,d.source?.author,d.source?.date,d.source?.section,d.category,DOCUMENT_CATEGORIES[d.category]?.label,d.excerpt,...(d.guide||[]),...(d.terms||[]).flatMap(t=>[t.en,t.fr])].join(' ')).includes(normalizeSearch(q));
export function documentPassages(d){
 return [...(d.excerpt?[{id:'quote',kind:'excerpt',text:d.excerpt}]:[]),...(d.guide||[]).map((text,i)=>({id:'p'+i,kind:d.kind==='original'?'original':d.kind==='personal'?'personal':'guide',text}))];
}
