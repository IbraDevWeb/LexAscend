// Original teaching scripts; IPA is broad transcription for a pedagogical
// British reference variety, not an inventory or target for all speakers.
export const ORAL_LEVELS=['A2','B1','B2','C1'];
export const ORAL_SOURCES={
 ipa:{author:'International Phonetic Association',title:'The IPA Chart',url:'https://www.internationalphoneticassociation.org/content/chart',date:'Chart revision 2015/2005; current edition'},
 cam:{author:'Cambridge Dictionary',title:'Pronunciation symbols (UK and US)',url:'https://dictionary.cambridge.org/help/phonetics.html',date:'Reference, consulted 29 December 2026'},
 listening:{author:'British Council · LearnEnglish',title:'Practise English listening skills',url:'https://learnenglish.britishcouncil.org/free-resources/listening',date:'Consulted 29 December 2026'},
 weak:{author:'British Council · TeachingEnglish',title:'Weak forms',url:'https://www.teachingenglish.org.uk/professional-development/teachers/teaching-knowledge-database/t-w/weak-forms',date:'Consulted 29 December 2026'},
 connected:{author:'British Council · TeachingEnglish',title:'Connected speech',url:'https://www.teachingenglish.org.uk/professional-development/teachers/teaching-knowledge-database/c/connected-speech',date:'Consulted 29 December 2026'},
 rhythm:{author:'British Council · TeachingEnglish',title:'Rhythm in pronunciation',url:'https://www.teachingenglish.org.uk/professional-development/teachers/knowing-subject/rhythm',date:'Consulted 29 December 2026'},
 idea:{author:'International Dialects of English Archive (IDEA)',title:'Primary-source accent recordings',url:'https://www.dialectsarchive.com/',date:'Archive founded 1998; consulted 29 December 2026'}
};
export const ORAL_ACCENTS=[
 {id:'GB',label:'Anglais britannique',place:'Angleterre',lang:'en-GB',archive:'https://www.dialectsarchive.com/England',tip:'Compare notamment la réalisation du r après voyelle et les voyelles de bath ou lot. Il existe de nombreuses variétés britanniques.'},
 {id:'US',label:'Anglais américain',place:'États-Unis',lang:'en-US',archive:'https://www.dialectsarchive.com/united-states-of-america',tip:'Écoute le r de car et le t de water. Leurs réalisations varient selon le locuteur, le débit et la région.'},
 {id:'IE',label:'Anglais irlandais',place:'Irlande',lang:'en-IE',archive:'https://www.dialectsarchive.com/ireland',tip:'Observe les voyelles, les consonnes et les contours mélodiques chez plusieurs locuteurs ; ne généralise pas un seul exemple.'},
 {id:'AU',label:'Anglais australien',place:'Australie',lang:'en-AU',archive:'https://www.dialectsarchive.com/australia',tip:'Compare la trajectoire des diphtongues de day et time, puis la mélodie de la phrase chez plusieurs personnes.'},
 {id:'SCT',label:'Anglais écossais',place:'Écosse',lang:'en-GB-scotland',archive:'https://www.dialectsarchive.com/scotland',tip:'Repère comment le r et les voyelles sont réalisés ; distingue les variétés d’anglais écossais et le scots.'}
];
export const ACCENT_SCRIPT='On the first day of our tour, we walked past the old market, stopped for a glass of water, and asked a local guide where to find the station. The guide spoke clearly, but each of us noticed a different detail.';
const P=(id,symbol,word,ipa,group,position)=>({id,symbol,word,ipa,group,position});
// The 44 symbols below describe one common UK learning model. Listen to the example WORD, not a generated isolated IPA symbol.
export const PHONEMES=[
 P('p','p','pen','/pen/','consonants','Ferme les deux lèvres, puis ouvre-les sans voiser.'),
 P('b','b','bed','/bed/','consonants','Même fermeture des lèvres, avec vibration vocale.'),
 P('t','t','ten','/ten/','consonants','Pointe de langue près de la crête alvéolaire, fermeture puis relâchement.'),
 P('d','d','day','/deɪ/','consonants','Fermeture alvéolaire voisée.'),
 P('k','k','key','/kiː/','consonants','Dos de la langue contre le voile du palais, relâchement.'),
 P('g','ɡ','go','/ɡəʊ/','consonants','Fermeture vélaire avec voisement.'),
 P('f','f','fine','/faɪn/','consonants','Lèvre inférieure proche des dents supérieures, air continu.'),
 P('v','v','vine','/vaɪn/','consonants','Même position que /f/, avec voisement.'),
 P('th','θ','think','/θɪŋk/','consonants','Pointe de la langue près des dents, laisse passer l’air sans voisement.'),
 P('dh','ð','this','/ðɪs/','consonants','Friction dentale voisée, sans fermer complètement le passage.'),
 P('s','s','sip','/sɪp/','consonants','Sifflement alvéolaire non voisé.'),
 P('z','z','zip','/zɪp/','consonants','Sifflement avec vibration vocale.'),
 P('sh','ʃ','ship','/ʃɪp/','consonants','Langue un peu derrière la crête alvéolaire ; lèvres légèrement arrondies.'),
 P('zh','ʒ','vision','/ˈvɪʒən/','consonants','Friction post-alvéolaire voisée.'),
 P('h','h','hat','/hæt/','consonants','Souffle à la glotte ; la bouche se prépare à la voyelle.'),
 P('ch','tʃ','chair','/tʃeə/','consonants','Fermeture puis friction, sans voisement.'),
 P('j','dʒ','judge','/dʒʌdʒ/','consonants','Fermeture puis friction voisée.'),
 P('m','m','map','/mæp/','consonants','Lèvres fermées ; air par le nez.'),
 P('n','n','night','/naɪt/','consonants','Langue à la crête alvéolaire ; air nasal.'),
 P('ng','ŋ','sing','/sɪŋ/','consonants','Dos de la langue contre le voile ; air nasal. Pas de /ɡ/ final dans sing.'),
 P('l','l','light','/laɪt/','consonants','Pointe de langue en contact alvéolaire ; air par les côtés.'),
 P('r','r','road','/rəʊd/','consonants','Le r approximant du modèle de référence : langue rapprochée du palais sans contact.'),
 P('w','w','wet','/wet/','consonants','Lèvres arrondies, dos de langue relevé puis ouverture.'),
 P('y','j','yes','/jes/','consonants','Langue haute vers l’avant, transition rapide vers la voyelle.'),
 P('i-long','iː','sheep','/ʃiːp/','vowels','Langue haute et antérieure ; voyelle généralement plus longue que /ɪ/.'),
 P('i-short','ɪ','ship','/ʃɪp/','vowels','Langue un peu moins haute et moins antérieure que /iː/.'),
 P('e','e','bed','/bed/','vowels','Voyelle antérieure mi-ouverte dans ce modèle.'),
 P('ae','æ','cat','/kæt/','vowels','Ouvre davantage la mâchoire, langue vers l’avant.'),
 P('uh','ʌ','cup','/kʌp/','vowels','Voyelle centrale ou plus postérieure selon l’accent.'),
 P('a-long','ɑː','father','/ˈfɑːðə/','vowels','Voyelle ouverte, langue vers l’arrière, souvent longue.'),
 P('o-short','ɒ','hot','/hɒt/','vowels','Voyelle ouverte postérieure arrondie dans le modèle britannique.'),
 P('o-long','ɔː','law','/lɔː/','vowels','Voyelle postérieure arrondie, généralement longue.'),
 P('u-short','ʊ','book','/bʊk/','vowels','Voyelle haute postérieure un peu relâchée, lèvres arrondies.'),
 P('u-long','uː','food','/fuːd/','vowels','Voyelle haute, souvent plus longue ; lèvres arrondies.'),
 P('er','ɜː','bird','/bɜːd/','vowels','Voyelle centrale longue ; réalisation différente avec r dans les accents rhotiques.'),
 P('schwa','ə','about','/əˈbaʊt/','vowels','Voyelle centrale faible dans une syllabe non accentuée.'),
 P('ay','eɪ','day','/deɪ/','diphthongs','Glisse de /e/ vers une position plus haute.'),
 P('eye','aɪ','time','/taɪm/','diphthongs','Départ ouvert, mouvement vers /ɪ/.'),
 P('oy','ɔɪ','choice','/tʃɔɪs/','diphthongs','Départ postérieur arrondi, mouvement vers /ɪ/.'),
 P('ow','aʊ','house','/haʊs/','diphthongs','Départ ouvert, mouvement vers une position plus haute et arrondie.'),
 P('oh','əʊ','go','/ɡəʊ/','diphthongs','Départ central, mouvement vers une position arrondie ; souvent /oʊ/ en US.'),
 P('ear','ɪə','near','/nɪə/','diphthongs','Transition vers une voyelle centrale dans cette notation ; variation importante.'),
 P('air','eə','care','/keə/','diphthongs','Transition vers une voyelle centrale ; peut être monophthonguée.'),
 P('ure','ʊə','tour','/tʊə/','diphthongs','Notation traditionnelle très variable ; /ɔː/ est aussi fréquent en anglais britannique.')
];
const L=(id,level,title,goal,body,examples,check,drill,sources)=>({id,level,title,goal,body,examples,check,drill,sources});
export const PHONETICS=[
 L('ipa','A2','Lire l’alphabet phonétique','Décoder / /, ˈ et ː sans confondre lettres et sons.',
 ['L’alphabet phonétique international représente les sons. Une même lettre peut correspondre à différentes prononciations : compare cat, cake et call. Les barres obliques délimitent ici une transcription phonémique large, pas chaque détail acoustique.',
 'Dans /əˈbaʊt/, le signe ˈ précède la syllabe accentuée. Le signe ː indique une voyelle notée longue dans ce modèle ; sa durée réelle dépend aussi du contexte. La transcription choisie est une convention britannique pédagogique et non une prescription universelle.'],
 [['cat','/kæt/','a ouvert'],['cake','/keɪk/','diphtongue'],['about','/əˈbaʊt/','schwa puis syllabe accentuée']],['Observe le signe qui précède BOUT.','Compare la voyelle de cat avec celle de cake.'],'about',['ipa','cam']),
 L('vowel-contrast','A2','Voyelles courtes et longues','Distinguer /ɪ/–/iː/ et /ʊ/–/uː/.',
 ['La différence de ship et sheep concerne la qualité et souvent la durée de la voyelle. Ne te contente pas de rallonger exactement le même son : modifie légèrement la position de la langue.',
 'Une paire minimale fait varier un son en conservant le reste du mot. Écoute sans regarder la transcription, prononce les deux mots, puis écoute ton propre essai.'],
 [['ship','/ʃɪp/','navire'],['sheep','/ʃiːp/','mouton'],['full','/fʊl/','plein'],['fool','/fuːl/','idiot']],['Ne change pas la consonne finale.','Compare ta voyelle plutôt que ton accent global.'],'ship, sheep, full, fool',['cam','ipa']),
 L('consonants','A2','Consonnes et voisement','Sentir la différence entre /θ/, /ð/, /s/, /z/ et /h/.',
 ['Un son voisé implique la vibration des plis vocaux. Compare /f/ et /v/ en posant délicatement les doigts sur la gorge. Le contraste entre /θ/ et /ð/ utilise une friction près des dents ; ne transforme pas systématiquement think en sink.',
 'Dans un mot comme hat, /h/ commence par un souffle avant la voyelle. Entraîne une attaque douce, sans ajouter une voyelle devant un groupe consonantique.'],
 [['think','/θɪŋk/','friction sourde'],['this','/ðɪs/','friction voisée'],['sip','/sɪp/','sourde'],['zip','/zɪp/','voisée'],['hat','/hæt/','souffle']],['Teste le voisement.','Vérifie que la langue n’obstrue pas l’air.'],'I think this is the right hat.',['ipa','cam']),
 L('word-stress','B1','Accent lexical','Repérer la syllabe forte, y compris dans les mots professionnels.',
 ['L’accent lexical associe hauteur, durée, intensité et qualité vocalique. Il existe des mots dont le nom et le verbe diffèrent : dans le modèle courant, REcord (nom) et reCORD (verbe). L’orthographe seule ne suffit pas.',
 'Marque les syllabes puis dis le mot dans une phrase. Un mot appris doit être associé à son sens et à son rythme.'],
 [['record','/ˈrekɔːd/','nom : document'],['record','/rɪˈkɔːd/','verbe : enregistrer'],['contract','/ˈkɒntrækt/','nom : contrat'],['contract','/kənˈtrækt/','verbe : se contracter']],['Dis « a record » puis « to record ».','Laisse la syllabe faible se réduire.'],'Please record the meeting and keep a record of the decision.',['cam','rhythm']),
 L('endings','B1','Finales -s et -ed','Prononcer les terminaisons grammaticales selon le son précédent.',
 ['La terminaison régulière du pluriel ou de la troisième personne peut prendre /s/, /z/ ou /ɪz/. Après un son sifflant ou chuintant, une syllabe supplémentaire facilite la prononciation : watches.',
 'Pour le passé régulier, après /t/ ou /d/, la terminaison est /ɪd/ ; après une consonne sourde autre que /t/, /t/ ; dans les autres cas habituels, /d/. Raisonne sur le dernier son, non sur la dernière lettre.'],
 [['works','/wɜːks/','/s/'],['calls','/kɔːlz/','/z/'],['watches','/ˈwɒtʃɪz/','/ɪz/'],['worked','/wɜːkt/','/t/'],['called','/kɔːld/','/d/'],['needed','/ˈniːdɪd/','/ɪd/']],['Entends-tu une syllabe de plus ?','Ne supprime pas la marque du passé.'],'She worked, called and needed more time.',['cam','ipa']),
 L('schwa','B1','Le schwa et les formes faibles','Entendre les syllabes non accentuées dans la phrase.',
 ['Le schwa /ə/ est une voyelle centrale fréquente dans les syllabes non accentuées. Dans about, la première syllabe peut être très courte. Les mots grammaticaux comme to ou can peuvent aussi avoir des formes faibles en parole continue.',
 'Lorsque can porte une opposition ou une insistance, cette réduction peut disparaître. Apprends à entendre les deux formes sans les imposer mécaniquement.'],
 [['about','/əˈbaʊt/','syllabe initiale'],['support','/səˈpɔːt/','syllabe initiale'],['can','/kən/','forme faible possible'],['can','/kæn/','forme forte']],['Repère les mots porteurs de sens.','Garde les voyelles fortes audibles.'],'I can send the report to the team.',['weak','cam']),
 L('linking','B2','Enchaînements','Découper le flux oral en groupes de sens.',
 ['Dans la parole continue, une consonne finale peut s’enchaîner avec une voyelle initiale : check it peut être perçu comme un seul groupe. Il ne faut pas inventer un son entre tous les mots.',
 'Note d’abord les groupes entendus, puis reconstitue les mots. Des sons peuvent s’effacer ou se modifier selon le contexte, le registre et le locuteur. Commence lentement, puis écoute à vitesse normale.'],
 [['check it','check‿it','consonne + voyelle'],['pick it up','pick‿it‿up','chaîne'],['next day','next day','t parfois peu audible']],['Évite les coupures après chaque mot.','Ne sacrifie pas les informations grammaticales.'],'Pick it up and check it again.',['connected','rhythm']),
 L('phrase-stress','B2','Accent de phrase','Utiliser le relief pour corriger ou opposer une information.',
 ['Un même énoncé change d’interprétation selon le mot mis en relief. Le locuteur peut accentuer le mot qui répond à une opposition implicite, même s’il s’agit d’un pronom ou d’un auxiliaire.',
 'Lis une phrase comme une succession de groupes de pensée plutôt qu’une suite de mots égaux. Une pause avant une réserve aide l’interlocuteur à suivre la logique.'],
 [['I sent the draft.','I SENT the draft.','action effectuée'],['I sent the draft.','I sent the DRAFT.','document, pas autre chose'],['We can agree.','We CAN agree.','possibilité affirmée']],['Change le mot accentué et le sens.','Évite de crier ; utilise durée et hauteur.'],'I sent the draft, but I have not signed it.',['rhythm','connected']),
 L('intonation','B2','Intonation et intention','Reconnaître demandes, confirmation et continuité.',
 ['L’intonation correspond au mouvement de hauteur sur un groupe. Une question fermée peut monter, et un énoncé achevé peut descendre, mais ce ne sont pas des règles universelles : le contexte, l’accent et l’intention comptent.',
 'Entraîne-toi à faire entendre une précision, une hésitation ou une invitation à répondre. À l’écoute, ne déduis pas la politesse du seul contour mélodique.'],
 [['You can join us.','↘','information'],['You can join us?','↗','confirmation possible'],['If we agree…','→','idée en suspens']],['Compare les versions avec et sans question.','Écoute les fins de groupes.'],'Could you confirm the time, please?',['rhythm','listening']),
 L('accents','C1','Variétés et intelligibilité','Adapter l’écoute sans caricaturer les accents.',
 ['Le modèle de transcription britannique sert de repère de cours. Les inventaires de voyelles, la réalisation du r et la mélodie varient selon les régions et les individus. Un accent différent n’est pas une erreur.',
 'Écoute plusieurs locuteurs d’une même région. Identifie un mot par le contexte, note ce qui t’a surpris, puis vérifie la transcription originale. Le but est l’intelligibilité réciproque, pas l’imitation forcée.'],
 [['car','/kɑː/ (UK de référence)','r après voyelle variable'],['water','/ˈwɔːtə/ (UK de référence)','t et r variables'],['day','/deɪ/','trajectoire vocalique variable']],['Compare deux locuteurs, pas deux stéréotypes.','Ne note pas comme mauvaise une variante reconnue.'],'The car is parked near the water.',['cam','idea']),
 L('argumentation','C1','Prosodie de l’argumentation','Faire entendre une concession puis la thèse principale.',
 ['Dans un exposé professionnel, la prosodie participe à la structuration du raisonnement. Segmente une concession, une raison et une conclusion. Réserve un accent principal aux informations réellement nouvelles.',
 'La précision ne dépend pas d’un débit rapide. Prépare une respiration avant une phrase dense et reformule si un mot te fait hésiter. Enregistre deux versions pour comparer la clarté.'],
 [['Although the figures improved,','concession','groupe autonome'],['the underlying risk remains.','thèse','information nouvelle'],['For that reason,','liaison logique','pause possible']],['Évite une pause au milieu d’un groupe nominal.','Fais entendre le contraste.'],'Although the figures improved, the underlying risk remains.',['rhythm','connected']),
 L('repair','C1','Réparation et reformulation orale','Maintenir la précision en temps réel.',
 ['Quand une formulation paraît ambiguë, reformule-la : “What I mean is…” ou “More precisely…”. Cette stratégie préserve la compréhension sans masquer les limites de l’information.',
 'Écoute tes enregistrements à vitesse normale. Identifie une seule priorité concrète (un son, une finale, un mot accentué ou une pause), puis modifie-la dans un second essai. Ne cherche pas à supprimer toutes les caractéristiques de ta voix.'],
 [['What I mean is…','reformulation','préciser'],['To put it another way…','explication','changer de formulation'],['Let me distinguish…','structure','séparer deux idées']],['Répare une ambiguïté réelle.','Compare les deux essais sans attribuer une note automatique.'],'Let me distinguish the legal issue from the commercial concern.',['listening','rhythm'])
];
const Q=(prompt,options,correct,explanation)=>({type:'choice',prompt,options,correct,explanation});
const T=(prompt,answers,explanation)=>({type:'text',prompt,answers,explanation});
const A=(id,level,title,description,parts,questions,terms=[])=>({id,level,title,description,parts,questions,terms});
const pair=(id,level,a,b,target,detail)=>A(id,level,a+' / '+b,'Paire minimale · discrimination',[target],[Q('Quel mot as-tu entendu ?', [a,b], target===a?0:1,detail)]);
export const MINIMAL_PAIRS=[
 pair('ship','A2','ship','sheep','ship','Ship /ʃɪp/ contient /ɪ/.'),
 pair('sheep','A2','ship','sheep','sheep','Sheep /ʃiːp/ contient /iː/.'),
 pair('full','A2','full','fool','full','Full /fʊl/ contient /ʊ/.'),
 pair('fool','A2','full','fool','fool','Fool /fuːl/ contient /uː/.'),
 pair('bet','A2','bet','bat','bet','Bet /bet/ contient /e/.'),
 pair('bat','A2','bet','bat','bat','Bat /bæt/ contient /æ/.'),
 pair('thin','B1','thin','sin','thin','Thin commence par /θ/, pas /s/.'),
 pair('sin','B1','thin','sin','sin','Sin commence par /s/.'),
 pair('vine','B1','fine','vine','vine','Vine commence par /v/, voisé.'),
 pair('fine','B1','fine','vine','fine','Fine commence par /f/, non voisé.'),
 pair('rice','B1','rice','lice','rice','Rice commence par /r/.'),
 pair('lice','B1','rice','lice','lice','Lice commence par /l/.'),
 pair('cheap','B2','cheap','sheep','cheap','Cheap commence par /tʃ/.'),
 pair('sheep2','B2','cheap','sheep','sheep','Sheep commence par /ʃ/.'),
 pair('badge','B2','batch','badge','badge','Badge finit par /dʒ/.'),
 pair('batch','B2','batch','badge','batch','Batch finit par /tʃ/.')
];
export const LISTENINGS=[
 A('station','A2','At the station','Annonce · repérer l’heure et le quai.',[
  'Good morning. The train to Oxford leaves at ten fifteen, from platform four. Please arrive five minutes before departure. Tickets are available at the office near the entrance.'],[
  Q('Which platform?', ['Two','Four','Five'],1,'The announcement says platform four.'),T('What time does the train leave?',['10:15','10.15','ten fifteen','quarter past ten','10:15 am'],'Ten fifteen = 10 h 15.')]),
 A('appointment','A2','A change of appointment','Message vocal · une modification simple.',[
  'Hello, this is Maya from the dental clinic. Your appointment on Tuesday is now at three in the afternoon, not eleven in the morning. Please bring your identity card. Call us if the new time is difficult for you.'],[
  Q('When is the new appointment?',['Tuesday afternoon','Monday morning','Thursday afternoon'],0,'Tuesday at three in the afternoon.'),T('What document should you bring?',['identity card','an identity card','id card','your identity card'],'Bring an identity card.')]),
 A('meeting','B1','A rescheduled meeting','Consignes · distinguer la décision et la raison.',[
  'I have moved our team meeting from Monday to Wednesday because two colleagues are away. Please read the draft budget beforehand. We will not make a final decision at the meeting; the aim is to collect questions and identify missing information.'],[
  Q('Why was the meeting moved?',['The budget was rejected','Two colleagues are away','The room is closed'],1,'The absence of two colleagues is the reason.'),Q('What is the aim?',['Approve the budget','Collect questions and identify gaps','Cancel the project'],1,'The decision is explicitly postponed.')]),
 A('museum','B1','A museum visit','Annonce · comprendre une condition.',[
  'The guided tour starts at half past two in the main hall. The guide will explain how the museum restores old manuscripts. Photography is allowed in the public galleries, but not during the restoration demonstration. If you have a question, please wait until the end.'],[
  T('Where does the tour start?',['main hall','the main hall','in the main hall'],'The main hall.'),Q('When is photography not allowed?',['In the public galleries','During the restoration demonstration','At any time'],1,'The restriction concerns the demonstration.')]),
 A('client','B2','A client update','Appel juridique fictif · faits et incertitude.',[
  'We have received the supplier’s revised schedule. It suggests that delivery may be delayed by two weeks, although the supplier has not confirmed the dates. We should review the notice provision before contacting the customer. I would avoid describing the delay as a breach until we have checked the contract and the facts.'],[
  Q('Has the delay been confirmed?',['Yes, by the customer','No, the dates are not confirmed','Yes, by a court'],1,'May be delayed and has not confirmed indicate uncertainty.'),T('Which provision should be reviewed?',['notice provision','the notice provision','notice clause','the notice clause'],'The notice provision.')]),
 A('research','B2','A research briefing','Interpréter une étude sans extrapoler.',[
  'The survey indicates that many respondents prefer flexible working hours. However, the sample was drawn from only three companies and did not include employees in manufacturing. The findings may be useful for planning further research, but they do not justify a general conclusion about the entire workforce.'],[
  Q('What limits the conclusion?',['The survey has no questions','The sample is narrow','Everyone responded identically'],1,'Only three companies were represented, without manufacturing workers.'),Q('What is the appropriate use?',['Generalise to all workers','Use it to plan further research','Treat it as binding policy'],1,'The speaker explicitly recommends further research.')]),
 A('board','C1','The board’s reservation','Briefing fictif · identifier une concession et une réserve.',[
  'Although the proposal appears commercially attractive, the projected savings depend on assumptions that have yet to be independently tested. The board could approve preliminary work without committing to implementation. Such an approval would be conditional, rather than a conclusion that the investment is justified. The distinction matters because a preliminary mandate may otherwise be interpreted as a definitive decision.'],[
  Q('Which decision is suggested?',['Definitive implementation','Preliminary work subject to conditions','Reject without review'],1,'The proposal distinguishes preliminary work from implementation.'),Q('Why is the distinction important?',['It removes the need to test assumptions','It avoids treating preliminary approval as a final decision','It guarantees savings'],1,'A mandate could otherwise be misinterpreted.')]),
 A('policy','C1','A policy consultation','Opinion complexe · distinguer thèse et contre-argument.',[
  'The strongest argument for a uniform reporting rule is that it makes comparisons easier. Nevertheless, imposing identical obligations on organisations of radically different sizes could produce information that is expensive to collect and of little practical use. A differentiated framework might preserve comparability if the core definitions were consistent and any exceptions were transparently justified.'],[
  Q('What is the speaker’s position?',['No reporting at all','A differentiated framework with consistent definitions','Identical duties regardless of cost'],1,'The speaker proposes differentiation with consistent core definitions.'),Q('What concern is raised about uniform rules?',['They could require costly, low-value information','They are never comparable','They guarantee accuracy'],0,'The speaker distinguishes comparability from practical utility.')])
];
const S=(id,level,title,text,focus)=>({id,level,title,text,focus});
export const SHADOW_PHRASES=[
 S('greeting','A2','Saluer','Good morning. How are you today?','Question naturelle, sans prononcer chaque mot au même volume.'),
 S('directions','A2','Demander son chemin','Could you tell me where the station is?','Groupe de sens autour de station.'),
 S('plans','A2','Évoquer un plan','I will visit my friend tomorrow afternoon.','Finales et groupe temporel.'),
 S('habit','A2','Décrire une habitude','I usually read a book before I go to bed.','Accent de usually et book.'),
 S('schedule','B1','Organisation','We moved the meeting because the room was unavailable.','Relie because sans pause excessive.'),
 S('ending','B1','Passé et finales','She checked the figures, called the client and needed more time.','Distingue /t/, /d/, /ɪd/.'),
 S('request','B1','Demande polie','Could you send me the revised document when you have a moment?','Formes faibles et mot porteur de sens.'),
 S('contrast','B1','Opposition','I wanted to travel by train, but I took the bus instead.','Relief du contraste.'),
 S('caution','B2','Prudence','The information appears reliable, but we have not independently verified it.','Concession avant la réserve.'),
 S('notice','B2','Clauses','Please check whether the notice was served within the contractual deadline.','Groupes de sens, finale de served.'),
 S('comparison','B2','Comparaison','The second option is less expensive, although it may involve greater uncertainty.','Rythme et accent sur uncertainty.'),
 S('source','B2','Veille','According to the source, the proposal is still subject to consultation.','Distingue proposition et adoption.'),
 S('qualification','C1','Nuance','While the evidence is consistent with that interpretation, it does not establish a causal relationship.','Groupes de pensée et accent contrastif.'),
 S('negotiation','C1','Négociation','We would be prepared to reconsider the deadline, provided that the revised timetable is realistic.','Mélodie de la condition.'),
 S('advocacy','C1','Argumentation','The relevant distinction is not between two outcomes, but between the reasons offered to justify them.','Mets en relief l’opposition.'),
 S('reformulate','C1','Reformulation','To put it more precisely, I am questioning the reliability of the estimate rather than its relevance.','Débit clair et accent sur le contraste.')
];
const D=(id,level,title,role,context,turns)=>({id,level,title,role,context,turns:turns.map(([prompt,goal,model])=>({prompt,goal,model}))});
export const DIALOGUES=[
 D('cafe','A2','At a café','Client','Tu commandes et demandes le prix.',[
  ['Good afternoon. What would you like to drink?','Commande une boisson et sois poli.','I would like a tea, please.'],
  ['Would you like anything to eat with that?','Réponds et ajoute une précision.','Yes, a small sandwich, please.'],
  ['Would you like to pay by card or in cash?','Choisis et demande le montant.','By card, please. How much is it?']]),
 D('travel','A2','At the hotel','Voyageur','Tu arrives à la réception.',[
  ['Hello. Do you have a reservation with us?','Présente ta réservation.','Yes, I have a reservation for two nights.'],
  ['Could you tell me your name, please?','Donne un nom fictif et épelle-le si nécessaire.','My name is Alex Morgan. M O R G A N.'],
  ['Breakfast starts at seven. Is that all right?','Confirme et demande l’heure de fin.','Yes, thank you. What time does breakfast finish?']]),
 D('colleague','B1','A team meeting','Collègue','Tu expliques un retard et proposes une solution.',[
  ['We were expecting your draft this morning. What happened?','Explique la cause du retard.','I had to check some figures, so the draft took longer than expected.'],
  ['When do you think you can send it?','Propose une échéance réaliste.','I can send a first version by tomorrow afternoon.'],
  ['What can the team do while we wait?','Donne une action concrète.','You could review the previous version and send me your comments.']]),
 D('city','B1','Exploring a city','Visiteur','Tu demandes une recommandation culturelle.',[
  ['What kind of places do you enjoy visiting?','Décris tes goûts avec une raison.','I enjoy history museums because I like learning about other cultures.'],
  ['Would you prefer a guided tour or to explore on your own?','Compare deux options.','I would prefer a guided tour, but I also want some time to explore.'],
  ['How much time do you have this afternoon?','Explique ta disponibilité.','I have about three hours, so I would like to visit one museum.']]),
 D('client-call','B2','Client update','Juriste','Explique une situation contractuelle fictive sans conclusions hâtives.',[
  ['Can you tell us whether the supplier is already in breach?','Distingue faits et qualification à vérifier.','We have received notice of a possible delay, but we need to review the contract before reaching a conclusion.'],
  ['What should we do before contacting the supplier?','Propose une action et justifie-la.','I would check the notice requirements and gather the relevant documents first.'],
  ['Should we inform the customer immediately?','Nuance la recommandation.','That depends on our obligations and the information available. We should avoid presenting an unconfirmed delay as a fact.']]),
 D('negotiation','B2','Negotiating a deadline','Négociateur','Tu demandes un délai supplémentaire.',[
  ['Why do you need an extension to the deadline?','Présente une raison vérifiable.','We need additional time to complete our review of the revised documents.'],
  ['We cannot accept an unlimited extension. What are you proposing?','Propose une date précise.','We propose an extension of three working days, with an update on the second day.'],
  ['How can you reassure us that the new deadline will be met?','Propose une garantie raisonnable sans promesse irréaliste.','We can share an interim status report and flag any remaining issues immediately.']]),
 D('interview','C1','A partner interview','Candidat','Tu défends une approche professionnelle face à des objections.',[
  ['What distinguishes careful legal advice from overly cautious advice?','Définis et illustre la distinction.','Careful advice identifies material risks and explains practical options. Overly cautious advice may list concerns without helping the client make a decision.'],
  ['But does that not risk understating uncertainty?','Reconnais l’objection puis nuance.','It could, if the assumptions are hidden. I would make material uncertainties explicit while distinguishing them from remote possibilities.'],
  ['How would you communicate a disagreement with a senior colleague?','Expose une méthode constructive.','I would explain the basis of my concern, invite their perspective and propose a way to verify the point before advising the client.']]),
 D('policy-debate','C1','Policy roundtable','Analyste','Débat fictif : arbitrage entre transparence et charge administrative.',[
  ['Should all organisations face the same reporting requirements?','Pose une thèse et une limite.','A common core can improve comparability, but proportional requirements may be necessary for smaller organisations.'],
  ['Does differentiation not undermine comparability?','Réponds au contre-argument.','It might if definitions differ. Consistent core indicators and transparent exceptions could preserve meaningful comparison.'],
  ['What evidence would change your recommendation?','Indique les preuves et incertitudes.','Evidence that differentiated rules impose similar costs without improving reporting quality would lead me to reconsider the approach.']])
];
export const PODCASTS=[
 A('p-library','A2','A library after work','Everyday English · une histoire courte.',[
  'Every Thursday, I finish work at five and walk to the public library. It is a quiet building next to the park. I usually take one book home and return the book I read the week before.',
  'Last Thursday, I found a book about maps. It showed how people travelled before trains and cars. I borrowed it because I wanted to learn about old cities.',
  'The library also offers free reading groups. Next week I will join one. I hope to meet people and practise discussing books in English.'],[
  T('Which day does the speaker go to the library?',['thursday','on thursday'],'Every Thursday.'),Q('Why did the speaker borrow the book?',['To learn about old cities','To repair a train','To buy a map'],0,'The speaker wanted to learn about old cities.')],[['borrow','emprunter'],['return','rendre'],['reading group','club de lecture']]),
 A('p-market','A2','Saturday at the market','Everyday English · détails concrets.',[
  'On Saturday mornings, the town market opens at eight. People bring fresh fruit, bread and flowers. I go there with a shopping bag instead of buying a new plastic bag each time.',
  'Today I bought apples for my neighbour and bread for my family. The bread seller told me that the bakery closes earlier than usual this afternoon.',
  'I had a coffee with a friend before going home. We decided to visit the market again next Saturday, when there will be a small craft fair.'],[
  T('What time does the market open?',['eight','eight o clock','8','8:00','8 am'],'At eight.'),Q('What will happen next Saturday?',['A craft fair','The market will close','A bread lesson'],0,'A small craft fair.')],[['stall','étal'],['craft fair','marché artisanal'],['earlier than usual','plus tôt que d’habitude']]),
 A('p-repair','B1','The repair café','Community English · comprendre le but d’un projet fictif.',[
  'Imagine a repair café where volunteers help neighbours fix broken household objects. The idea is simple: instead of throwing away a lamp or a radio immediately, visitors can bring it to the workshop and learn whether it can be repaired.',
  'The volunteers do not promise to repair everything. Sometimes a part is unavailable, or an electrical object is unsafe. In those cases, a volunteer explains the problem and suggests a suitable next step.',
  'The aim is not just to save money. It is also to share practical skills, reduce unnecessary waste and create a space where people can meet.'],[
  Q('Do volunteers promise to repair everything?',['Yes','No','Only radios'],1,'The speaker explicitly says they do not.'),T('Name one aim.',['save money','reduce waste','reduce unnecessary waste','share practical skills','share skills','meet people','create a space where people can meet'],'Saving money, sharing skills, reducing waste or meeting people.')],[['repair','réparer'],['household object','objet domestique'],['waste','déchets']]),
 A('p-museum','B1','Reading an old document','Culture · méthode de lecture historique.',[
  'When you visit a museum, an old document can seem like a direct window into the past. But the first question should be: who created it, and why? A letter written to a friend has a different purpose from a government notice.',
  'A document may describe an event accurately, but it can also leave important details out. Researchers compare it with other evidence and consider the situation in which it was produced.',
  'You can try the same method when reading a historical display in English. Identify the author, the intended reader and one question the document does not answer.'],[
  Q('Which question comes first?',['How much is it worth?','Who created it and why?','Is it beautiful?'],1,'The speaker opens with authorship and purpose.'),Q('Why compare evidence?',['A document may omit information','All documents are fictional','Museums hide dates'],0,'A single document may leave important details out.')],[['intended reader','destinataire visé'],['evidence','éléments de preuve'],['leave out','omettre']]),
 A('p-negotiation','B2','Negotiating without guessing','Legal English · scénario de méthode.',[
  'Consider a fictional negotiation in which a buyer requests an unusually long warranty period. Before accepting or rejecting the request, a seller can ask which risk the buyer is trying to address. The risk may concern a specific product rather than every obligation under the agreement.',
  'Clarifying the concern makes it possible to explore alternatives, such as a more specific obligation or a different process for reporting defects. These possibilities are topics for negotiation, not automatic solutions.',
  'A careful negotiator confirms what was actually agreed, records open points and avoids presenting a proposal as a binding commitment. Precision in language is essential throughout the exchange.'],[
  Q('What should the seller clarify first?',['The buyer’s specific risk','The retail price','The outcome of litigation'],0,'Ask which risk the warranty request seeks to address.'),Q('Are suggested alternatives automatic solutions?',['Yes','No','Only for buyers'],1,'They are topics for negotiation.')],[['warranty period','durée de garantie'],['defect','défaut'],['binding commitment','engagement contraignant']]),
 A('p-data','B2','What a statistic can tell us','Economic English · lecture critique d’un exemple fictif.',[
  'Suppose a survey reports that average travel time fell during a particular month. That number is interesting, but it does not tell us whether every traveller experienced a shorter journey. The distribution of travel times may have changed in very different ways.',
  'Before comparing the figure with another survey, check how the sample was selected, what the units are and whether the same geographical area was measured. A change in methodology can make comparisons misleading.',
  'A useful report separates the observed result from possible explanations. It states what is known, what remains uncertain and what additional information would help clarify the pattern.'],[
  Q('Can the average describe every individual journey?',['Yes','No','Only on weekends'],1,'The distribution may change differently.'),T('Name one thing to check before comparing surveys.',['sample','the sample','units','the units','geographical area','the geographical area','methodology','the methodology'],'Sample, units, area or methodology.')],[['average','moyenne'],['distribution','répartition'],['methodology','méthodologie']]),
 A('p-precedent','C1','The discipline of legal distinctions','Legal language · analyse de raisonnement fictif.',[
  'In a hypothetical legal briefing, two decisions may appear to point in opposite directions. A superficial reading might present them as inconsistent. A more disciplined analysis asks whether the cases addressed the same legal issue and whether the relevant circumstances were comparable.',
  'Distinguishing decisions does not necessarily mean dismissing one of them. A distinction may identify the conditions under which one argument is stronger, while leaving another issue unresolved. The purpose is to explain the scope of the reasoning rather than to force a simple answer.',
  'When presenting the analysis orally, distinguish what the court actually decided, what is your interpretation and what requires further research. A sophisticated argument can be precise without sounding artificially complicated.'],[
  Q('What should a disciplined analysis compare?',['Only the dates','Legal issues and relevant circumstances','The length of the documents'],1,'The speaker asks whether the issue and circumstances are comparable.'),Q('Does distinguishing decisions automatically dismiss one?',['Yes','No','Only when written'],1,'The speaker explicitly separates distinguishing from dismissing.')],[['scope','portée'],['distinguish','établir une distinction'],['reasoning','raisonnement']]),
 A('p-argument','C1','Evidence, interpretation and uncertainty','Academic English · nuancer une conclusion.',[
  'In analytical writing, evidence and interpretation are closely related but are not interchangeable. Evidence provides the basis on which an inference might be drawn. An interpretation explains why the evidence supports a particular conclusion, often in competition with plausible alternatives.',
  'An argument becomes stronger when its limitations are expressed carefully. Simply listing every imaginable objection can obscure the central question, whereas ignoring material uncertainty may exaggerate the strength of the conclusion.',
  'The same principle applies to oral discussion. Present your main claim, identify the evidence supporting it and explain what would cause you to revise it. A clear acknowledgment of uncertainty can make the argument more useful, not less persuasive.'],[
  Q('Why express limitations carefully?',['To replace evidence','To clarify the strength and boundaries of a conclusion','To list every possible objection'],1,'Careful limitations clarify the argument.'),Q('What could improve an oral argument?',['Hiding uncertainty','Stating what would make you revise the claim','Using longer words'],1,'The speaker recommends explaining the conditions for revision.')],[['inference','inférence'],['plausible alternative','hypothèse plausible'],['acknowledgment','reconnaissance']])
];
const oralTask=(kind,item,minutes,skill)=>({key:'oral:'+kind+':'+item.id,domain:'oral',kind:'oral-'+kind,skill,level:item.level,minutes,label:item.title,title:item.title,oralId:item.id});
export const ORAL_TASKS=[
 ...MINIMAL_PAIRS.map(x=>oralTask('pair',x,1,'listening')),
 ...LISTENINGS.map(x=>oralTask('listen',x,3,'listening')),
 ...PODCASTS.map(x=>oralTask('podcast',x,6,'listening')),
 ...SHADOW_PHRASES.map(x=>oralTask('shadow',x,3,'speaking')),
 ...DIALOGUES.flatMap(d=>d.turns.map((_,i)=>({...oralTask('dialogue',d,4,'speaking'),key:'oral:dialogue:'+d.id+':'+i,turn:i,label:d.title+' · '+(i+1)+'/'+d.turns.length})))
];
export const ORAL_ITEM_GROUPS={'oral-pair':MINIMAL_PAIRS,'oral-listen':LISTENINGS,'oral-podcast':PODCASTS,'oral-shadow':SHADOW_PHRASES,'oral-dialogue':DIALOGUES};
export const oralItemFor=t=>ORAL_ITEM_GROUPS[t?.kind]?.find(x=>x.id===t.oralId);
export const oralTaskForId=(kind,id,turn=0)=>ORAL_TASKS.find(t=>t.kind===kind&&t.oralId===id&&(kind!=='oral-dialogue'||t.turn===turn));
export function speechTexts(){
 const m={accent:ACCENT_SCRIPT};
 for(const p of PHONEMES)m['sound:'+p.id]=p.word;
 for(const l of PHONETICS)m['lesson:'+l.id]=l.drill;
 for(const t of ORAL_TASKS){const item=oralItemFor(t);if(item.parts)item.parts.forEach((v,i)=>{m[t.key+':'+i]=v;});else if(t.kind==='oral-shadow')m[t.key]=item.text;else if(t.kind==='oral-dialogue')m[t.key]=item.turns[t.turn].prompt;}
 return m;
}
