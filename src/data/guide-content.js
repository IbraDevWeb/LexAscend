import { SPACES } from '../config/spaces.js';
// A short, original orientation exercise. These tiers are editorial working
// levels, not calibrated CEFR test items or evidence for the C1 assessment.
const q=(id,level,skill,prompt,choices,correct,feedback,passage='')=>({id,level,skill,prompt,choices,correct,feedback,passage});
export const GUIDE_QUESTIONS=[
 q('a2-grammar','A2','grammar','Every morning, Maya ___ her emails before class.',['check','checks','checking'],1,'Au présent simple, une troisième personne du singulier prend généralement un -s : she checks.'),
 q('a2-vocabulary','A2','vocabulary','A colleague says: “Could you send me the file by noon?” What does “by noon” mean?',['At any time tomorrow','After 12 p.m.','No later than 12 p.m.'],2,'By noon signifie au plus tard à midi ; after noon signifie après midi.'),
 q('a2-reading','A2','reading','When will Ben meet the tutor?',['On Tuesday','On Wednesday','On Thursday'],1,'Le rendez-vous de mardi est déplacé à mercredi. Thursday est le jour de l’examen.','Your meeting on Tuesday has been moved to Wednesday at 10 a.m. Your exam is still on Thursday.'),
 q('b1-grammar','B1','grammar','I ___ here since September.',['have worked','worked','am working'],0,'Since marque un point de départ. Le present perfect relie le passé au présent.'),
 q('b1-vocabulary','B1','vocabulary','“The deadline has been extended.” What has changed?',['The task is cancelled.','There is less time to finish.','There is more time to finish.'],2,'To extend a deadline signifie repousser l’échéance, donc donner plus de temps.'),
 q('b1-reading','B1','reading','What must the students do before submitting their work?',['Wait for the tutor’s reply.','Read the instructions again.','Send a new timetable.'],1,'Even if introduit une concession : même s’ils ont déjà terminé, les étudiants doivent relire les consignes.','Even if you have finished your assignment, please read the instructions again before uploading it. You do not need to wait for my reply.'),
 q('b2-grammar','B2','grammar','If we had received the documents earlier, we ___ the review yesterday.',['would complete','will have completed','would have completed'],2,'Le third conditional décrit un passé irréel : if + past perfect, would have + participe passé.'),
 q('b2-vocabulary','B2','vocabulary','“The manager raised concerns about the proposal.” What did the manager do?',['Expressed doubts or worries','Increased the proposed price','Approved the proposal without discussion'],0,'To raise concerns signifie soulever des préoccupations, pas augmenter un montant.'),
 q('b2-reading','B2','reading','What is the author’s position?',['Remote work always causes problems.','Remote work can help, but needs clear communication.','The company should stop all remote work.'],1,'While introduit ici un contraste entre un avantage et une condition nécessaire. Le texte ne rejette pas le télétravail.','While remote work offers considerable flexibility, its success depends on clear expectations and regular communication. Simply allowing staff to work from home is not enough.'),
 q('c1-grammar','C1','grammar','Not until the final report was released ___ the extent of the problem.',['the board understood','understood the board','did the board understand'],2,'Une expression négative ou restrictive placée en tête (not until) déclenche ici l’inversion : did the board understand.'),
 q('c1-vocabulary','C1','vocabulary','“The committee gave its qualified approval.” Which interpretation is closest?',['It approved the proposal subject to reservations or conditions.','It rejected the proposal because members lacked qualifications.','It approved every detail without reservation.'],0,'Qualified prend ici le sens de nuancé ou assorti de réserves, et non de compétent.'),
 q('c1-reading','C1','reading','Which conclusion is supported by this passage?',['The review proves the policy is effective.','The review is inconclusive; further evidence could change the decision.','The review proves the policy has failed.'],1,'L’absence de preuve concluante n’est pas une preuve d’échec. La décision reste susceptible d’être revue.','Although the review found no conclusive evidence of improved outcomes, this should not be taken as evidence that the policy is ineffective. The decision will be reconsidered once further data become available.')
];

const section=(view,label,glyph,description,example)=>({view,label,glyph,description,example});
const LEGACY_GUIDE_CHAPTERS=[
 {id:'route',title:'Votre fil conducteur',lead:'Commencez ici. Ces espaces structurent le travail et permettent de mesurer les progrès.',scene:'route',image:'media/lexascend-architecture.webp',imageAlt:'Escalier et bibliothèque, une montée progressive vers la connaissance.',prompt:'Vous avez 20 minutes devant vous. Où trouver une séance à votre mesure ?',target:'coach',sections:[
  section('dashboard','Accueil','home','Votre point de départ : séance, accès rapides et dernières lectures.','Revenez ici à chaque connexion pour retrouver les priorités du jour.'),
  section('coach','Mon parcours','path','Prépare et organise des séances adaptées à votre palier, votre temps et vos réponses.','Choisissez 20 minutes et la grammaire, puis démarrez une séance ciblée.'),
  section('pedagogy','Bilan & progrès','progress','Analyse vos activités observées, indique les notions à renforcer et distingue les évaluations des XP.','Après plusieurs séances, cherchez ce qui mérite une révision plutôt que de viser un score fictif.'),
  section('foundations','Socle A2 → B1','steps','Consolide les bases indispensables avant les exercices plus complexes.','Travaillez les temps fondamentaux et les automatismes si les bases sont encore hésitantes.'),
  section('english','Anglais général · A2–C1','english','Cours académiques illustrés de grammaire, conjugaison, syntaxe et orthographe, avec exercices.','Ouvrez une leçon sur le present perfect, lisez la règle et rédigez vos réponses.')
 ]},
 {id:'culture',title:'Apprendre le monde anglophone',lead:'Ne vous limitez pas à la grammaire : l’anglais sert à comprendre des institutions, des cultures et des documents réels.',scene:'study',image:'media/academy/court.webp',imageAlt:'Illustration d’un espace judiciaire historique.',prompt:'Vous voulez comprendre les différences entre le droit américain et britannique. Où commencer ?',target:'moocs',sections:[
  section('moocs','MOOCs · Droit comparé','book','Des cours illustrés et interactifs sur le droit, les institutions et la pratique des cabinets.','Étudiez un chapitre de common law, puis répondez aux exercices du cours.'),
  section('watch','Veille anglophone','news','Publications juridiques et économiques anglophones, sources et carnet de lecture.','Lisez une publication récente, ouvrez la source et préparez une synthèse.'),
  section('culture','Culture & Histoire','court','Civilisations, histoire du droit et culture économique à travers des récits, images et activités.','Explorez Babylone ou la Magna Carta pour relier histoire et institutions.'),
  section('library','Bibliothèque documentaire','folder','Documents à étudier, extraits, sources, vocabulaire et annotations de lecture.','Prenez un document et travaillez une question de compréhension en contexte.'),
  section('reference','Mémento & modèles','reference','Références de grammaire juridique, dictionnaire et formulations professionnelles.','Retrouvez une formule d’e-mail ou comparez un terme juridique UK/US.')
 ]},
 {id:'practice',title:'Passer de la théorie à la pratique',lead:'Choisissez le format qui vous aide à utiliser l’anglais, et revenez sur les difficultés au bon moment.',scene:'oral',image:'media/lexascend-study.webp',imageAlt:'Une table de travail pour l’étude et la pratique.',prompt:'Vous avez oublié un mot vu hier. Quel espace le fait revenir à intervalles adaptés ?',target:'flashcards',sections:[
  section('exercises','Entraînement','pencil','QCM, redlining, reformulations, rédaction BLUF et autres exercices.','Corrigez une phrase ou rédigez un bref e-mail professionnel. Les corrections IA dépendent de la configuration.'),
  section('flashcards','Fiches de vocabulaire','cards','Fiches recto-verso et répétition espacée SM-2 selon vos réponses.','Retournez une fiche et indiquez si le mot est oublié, difficile ou maîtrisé.'),
  section('dictation','Dictées audio','headphones','Écouter, transcrire et comparer son texte à la correction.','Écoutez une phrase et repérez vos erreurs d’orthographe à la restitution.'),
  section('conversation','Laboratoire oral','mic','Écoute, prononciation, shadowing et conversation selon les outils disponibles.','Entraînez-vous à distinguer des sons, puis répétez une phrase à voix haute.'),
  section('simulations','Dossiers immersifs','briefcase','Mises en situation professionnelles et dossiers de travail contextualisés.','Analysez des pièces d’un dossier et préparez une réponse comme dans un cabinet.'),
  section('errors','Carnet d’erreurs','errors','Rassemble les erreurs enregistrées pour les retravailler plutôt que les oublier.','Relancez une session anti-erreurs sur les difficultés déjà rencontrées.')
 ]},
 {id:'career',title:'Entretenir sa motivation',lead:'Les récompenses sont facultatives. Votre apprentissage ne dépend ni de votre classement ni de votre nombre de crédits.',scene:'dossier',image:'media/lexascend-briefing.webp',imageAlt:'Une illustration de l’univers professionnel de LexAscend.',prompt:'Vous cherchez vos crédits, sceaux et récompenses. Quel espace ouvrir ?',target:'rewards',sections:[
  section('rewards','Carrière & récompenses','medal','XP, crédits Cr, objectifs, sceaux, minuteur et thèmes de collection.','Consultez les crédits disponibles ou programmez une séance de concentration.'),
  section('leaderboard','Classement & Duo','trophy','Défis et coopération ; les fonctions synchronisées nécessitent une configuration compatible.','Utilisez un défi avec votre binôme si vous souhaitez travailler ensemble.')
 ]}
];

// Keep every existing explanation and example; the chapter sequence follows the navigation registry.
const GUIDE_SECTIONS = Object.fromEntries(LEGACY_GUIDE_CHAPTERS.flatMap(c=>c.sections.map(s=>[s.view,s])));
const [route,culture,practice,career] = LEGACY_GUIDE_CHAPTERS;
const TOUR = {
 home:{...route,lead:'Retrouvez votre séance du jour et votre parcours personnalisé.'},
 learn:{...route,scene:'study',image:'media/english/b2-spelling.webp',imageAlt:'Illustration du carnet d’anglais.',lead:'Étudiez les règles de grammaire, d’orthographe et de conjugaison à votre rythme.',prompt:'Vous voulez revoir le present perfect avec un vrai cours. Quel module choisir ?',target:'english'},
 practice:{...practice,lead:'Entraînez-vous à écrire, écouter, parler et traiter des dossiers professionnels.',prompt:'Vous souhaitez écouter une phrase puis la retranscrire. Quel module choisir ?',target:'dictation'},
 review:{...practice,lead:'Consolidez ce que vous apprenez, retrouvez vos erreurs et les références utiles.'},
 academy:{...culture},
 progress:{...career,lead:'Suivez vos progrès, passez l’évaluation C1 et retrouvez vos récompenses. Le classement reste facultatif.'}
};
export const GUIDE_CHAPTERS=SPACES.map(space=>({
 ...TOUR[space.id], id:space.id, title:space.label,
 sections:space.modules.map(m=>GUIDE_SECTIONS[m.view])
}));

export const GUIDE_LEVEL_LABELS={A2:'Bases et phrases courantes',B1:'Autonomie dans les échanges courants',B2:'Comprendre et argumenter avec aisance',C1:'Nuances et usages complexes'};
