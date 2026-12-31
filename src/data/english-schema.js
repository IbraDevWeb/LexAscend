// Original lessons and exercises for LexAscend. The level is an editorial target,
// not a CEFR examination result. All solutions are authored examples.
export const KINDS={grammar:'Grammaire',verbs:'Conjugaison',syntax:'Syntaxe & construction',spelling:'Orthographe'};
export const LEVELS=[
 {id:'A2',name:'Les fondamentaux',description:'Construire des phrases simples, parler du quotidien et écrire sans erreurs récurrentes.',goal:'Décrire une journée, demander des renseignements, raconter un événement simple.'},
 {id:'B1',name:'L’autonomie',description:'Raconter, expliquer, comparer et communiquer dans des situations familières.',goal:'Relier les idées, raconter une expérience et écrire un message structuré.'},
 {id:'B2',name:'La précision',description:'Nuancer, argumenter et manier les structures complexes avec plus d’aisance.',goal:'Développer une argumentation, choisir les temps adaptés et réviser son texte.'},
 {id:'C1',name:'La maîtrise stylistique',description:'Maîtriser les nuances grammaticales, le registre et les conventions de rédaction.',goal:'Écrire un texte nuancé, cohérent et révisé en fonction du lecteur.'}
];
export const TYPES={fill:'Compléter',rewrite:'Transformer',edit:'Corriger',translate:'Traduire',spell:'Orthographe',punct:'Ponctuation',dictation:'Dictée ciblée'};
export const R=(heading,explanation,example,translation)=>({heading,explanation,example,translation});
export function Q(type,prompt,answer,explanation){return {type,prompt,answers:typeof answer==='string'?answer.split('¦'):answer,explanation};}
export function L(id,kind,title,goal,rules,visual,trap,items,writing){
 return {id,level:id.split('-')[0].toUpperCase(),kind,title,goal,rules,visual,trap,items:items.map((q,i)=>({...q,id:'q'+(i+1)})),writing:{prompt:writing[0],model:writing[1],check:writing[2]}};
}
export const ENGLISH_SOURCES={
 cefr:{title:'Cadre européen commun de référence pour les langues — Volume complémentaire',author:'Conseil de l’Europe',date:'2020',url:'https://rm.coe.int/cefr-companion-volume-with-new-descriptors-2020/16809ea0d4'},
 bc:{title:'LearnEnglish — Grammar',author:'British Council',date:'s. d.',url:'https://learnenglish.britishcouncil.org/free-resources/grammar'},
 cam:{title:'English Grammar Today',author:'Cambridge Dictionary',date:'s. d.',url:'https://dictionary.cambridge.org/grammar/british-grammar/'},
 syntax:{title:'Clauses and sentences',author:'Cambridge Dictionary, English Grammar Today',date:'s. d.',url:'https://dictionary.cambridge.org/grammar/british-grammar/clauses-and-sentences'},
 spell:{title:'Spelling and verb forms',author:'Cambridge Dictionary',date:'s. d.',url:'https://dictionary.cambridge.org/grammar/british-grammar/spelling-and-verb-forms'},
 punct:{title:'Punctuation',author:'Cambridge Dictionary',date:'s. d.',url:'https://dictionary.cambridge.org/grammar/british-grammar/punctuation'}
};
