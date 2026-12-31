import {A2} from './english-a2.js';
import {B1} from './english-b1.js';
import {B2} from './english-b2.js';
import {C1} from './english-c1.js';
import {ENGLISH_MANUAL} from './english-manual.js';
import {MANUAL_A2} from './english-manual-a2.js';
import {MANUAL_B1} from './english-manual-b1.js';
import {MANUAL_B2} from './english-manual-b2.js';
import {MANUAL_C1} from './english-manual-c1.js';
export {KINDS,LEVELS,TYPES,ENGLISH_SOURCES} from './english-schema.js';
import {KINDS} from './english-schema.js';
import {ENGLISH_ILLUSTRATIONS} from './english-illustrations.js';
// Move the sentence-level lessons to Syntaxe. The original IDs, example
// audio strings and exercises are deliberately unchanged.
const SYNTAX_LEGACY=new Set(['a2-questions','b1-relatives','b2-reported','b2-verbpatterns','c1-inversion','c1-focus','c1-nonfinite']);
export const LEGACY_ENGLISH_LESSONS=[...A2,...B1,...B2,...C1].map(l=>({...l,kind:SYNTAX_LEGACY.has(l.id)?'syntax':l.kind,reading:ENGLISH_MANUAL[l.id],audio:true}));
export const ENGLISH_LESSONS=[...LEGACY_ENGLISH_LESSONS,...MANUAL_A2,...MANUAL_B1,...MANUAL_B2,...MANUAL_C1];
export const findEnglishLesson=id=>ENGLISH_LESSONS.find(l=>l.id===id);
// Keep the published audio catalogue in its historical order, while the manual
// presents its chapters in a coherent, thematic progression.
const FOUNDATIONAL_FIRST=['a2-be-have','a2-sentence-order','b1-clause-building','b2-subordination','c1-clause-architecture'];
export const lessonsForLevel=level=>Object.keys(KINDS).flatMap(kind=>ENGLISH_LESSONS.filter(l=>l.level===level&&l.kind===kind).sort((a,b)=>Number(FOUNDATIONAL_FIRST.includes(b.id))-Number(FOUNDATIONAL_FIRST.includes(a.id))));
const key=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
export const matchesEnglish=(l,q)=>key([l.level,l.title,KINDS[l.kind],l.goal,...l.rules.map(r=>r.heading),...l.reading.sections.map(r=>r[0])].join(' ')).includes(key(q));
export const englishCategoryCover=l=>'./media/english/'+l.level.toLowerCase()+'-'+(l.kind==='syntax'?'grammar':l.kind)+'.webp';
export const englishAlts={
 'A2-grammar':'Deux personnes discutent autour d’une table de petit-déjeuner.',
 'A2-verbs':'Horloge et calendrier près d’une fenêtre, évocation des repères temporels.',
 'A2-spelling':'Carnet, crayon et enveloppe sur une table.',
 'B1-grammar':'Un voyageur demande son chemin dans une rue anglaise.',
 'B1-verbs':'Une valise ouverte sur un quai de gare, évocation du récit de voyage.',
 'B1-spelling':'Une personne écrit une lettre à la terrasse d’un café.',
 'B2-grammar':'Deux visiteurs discutent devant des tableaux dans un musée.',
 'B2-verbs':'Pont et bâtiments londoniens au bord de la Tamise.',
 'B2-spelling':'Livres, manuscrits et loupe sur une table de bibliothèque.',
 'C1-grammar':'Quatre personnes débattent dans une bibliothèque.',
 'C1-verbs':'Paysage au crépuscule depuis un train, journal ouvert.',
 'C1-spelling':'Une personne révise un manuscrit à son bureau.'
};

export const englishCategoryAlt=l=>englishAlts[l.level+'-'+(l.kind==='syntax'?'grammar':l.kind)];
export const englishCover=l=>ENGLISH_ILLUSTRATIONS[l.id]?'./media/english/chapters/'+l.id+'.webp':englishCategoryCover(l);
export const englishAlt=l=>ENGLISH_ILLUSTRATIONS[l.id]||englishCategoryAlt(l);
export const lessonMinutes=l=>Math.max(2,Math.ceil([l.reading.intro,...l.reading.sections.flat(),...l.rules.flatMap(r=>[r.heading,r.explanation,r.example,r.translation]),...l.reading.examples.flat(),l.reading.method].join(' ').split(/\s+/).length/145));
