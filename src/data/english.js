import {A2} from './english-a2.js';
import {B1} from './english-b1.js';
import {B2} from './english-b2.js';
import {C1} from './english-c1.js';
export {KINDS,LEVELS,TYPES,ENGLISH_SOURCES} from './english-schema.js';
import {KINDS} from './english-schema.js';
export const ENGLISH_LESSONS=[...A2,...B1,...B2,...C1];
export const findEnglishLesson=id=>ENGLISH_LESSONS.find(l=>l.id===id);
export const lessonsForLevel=level=>ENGLISH_LESSONS.filter(l=>l.level===level);
const key=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
export const matchesEnglish=(l,q)=>key([l.level,l.title,KINDS[l.kind],l.goal,...l.rules.map(r=>r.heading)].join(' ')).includes(key(q));
export const englishCover=l=>'./media/english/'+l.level.toLowerCase()+'-'+l.kind+'.webp';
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
