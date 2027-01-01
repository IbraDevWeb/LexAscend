// One catalogue for the coach and the existing editors. No synthetic results.
import { ENGLISH_LESSONS, findEnglishLesson, KINDS, TYPES } from '../data/english.js';
import { COURSES, courseById, courseKind } from '../data/academy.js';
import { WATCH_SOURCES } from './watch.js';
import { WATCH_DESKS } from '../data/watch-learning.js';
import { lessonProgress, isEnglishCorrect } from './english-progress.js';
import { courseProgress, readCourse, chapterPassed } from './academy-progress.js';

export const DOMAIN_LABELS={english:'Anglais général',mooc:'Droit & MOOC',culture:'Histoire & culture',commercial:'Droit des affaires',watch:'Veille anglophone',oral:'Laboratoire oral',simulation:'Dossiers immersifs',immersion:'Conversations en situation',practice:'Pratique linguistique'};
export const englishKey=(id,q)=>'english:'+id+':'+q;
export const englishWritingKey=id=>'english:'+id+':writing';
export const academyKey=(id,i,j)=>'academy:'+id+':'+i+':'+j;
export const watchKey=desk=>'watch:'+desk;
export const domainFor=t=>t?.domain||'practice';
export const CURRICULUM_TASKS=[
 ...ENGLISH_LESSONS.flatMap(l=>l.items.filter(q=>q.type!=='dictation').map(q=>({
  key:englishKey(l.id,q.id),domain:'english',kind:'english',skill:'grammar',level:l.level,minutes:2,
  label:l.level+' · '+KINDS[l.kind],title:l.title,lessonId:l.id,itemId:q.id,q:q.prompt,answer:q.answers[0],explanation:q.explanation,exerciseType:TYPES[q.type]
 }))),
 ...ENGLISH_LESSONS.map(l=>({key:englishWritingKey(l.id),domain:'english',kind:'english-writing',skill:'writing',level:l.level,minutes:5,label:l.level+' · Rédaction libre',title:l.title,lessonId:l.id,q:l.writing.prompt,answer:l.writing.model,check:l.writing.check})),
 ...COURSES.flatMap(c=>c.chapters.flatMap((l,i)=>l.questions.map((q,j)=>({
  key:academyKey(c.id,i,j),domain:courseKind(c),kind:'academy',skill:'reading',minutes:4,label:DOMAIN_LABELS[courseKind(c)],title:c.title,courseId:c.id,chapter:i,question:j,q:q.prompt,opts:q.options,a:0,explanation:q.explanation
 })))),
 ...Object.entries(WATCH_DESKS).map(([id,d])=>({key:watchKey(id),domain:'watch',kind:'watch',skill:'writing',minutes:4,label:d.label,title:d.english,desk:id}))
];
export const BY_LESSON=new Map(ENGLISH_LESSONS.map(l=>[l.id,CURRICULUM_TASKS.filter(t=>t.lessonId===l.id)]));
// Explicit editorial prerequisite edges; advice, never a lock.
export const PREREQUISITES={
 'a2-questions':['a2-present'],'a2-pronouns':['a2-nouns'],'a2-continuous':['a2-present'],'a2-past':['a2-present'],'a2-future':['a2-present'],'a2-plurals':['a2-nouns'],'a2-endings':['a2-present'],'a2-punctuation':['a2-questions'],
 'b1-quantifiers':['a2-nouns','a2-plurals'],'b1-relatives':['a2-pronouns'],'b1-modals':['a2-questions'],'b1-perfect':['a2-past'],'b1-narrative':['a2-past','a2-continuous'],'b1-future':['a2-future'],'b1-conditions':['a2-future','b1-modals'],'b1-homophones':['a2-plurals'],'b1-wordbuilding':['a2-endings'],'b1-email':['a2-punctuation'],
 'b2-passive':['a2-present','b1-perfect'],'b2-reported':['a2-past','b1-narrative'],'b2-verbpatterns':['a2-pronouns','b1-modals'],'b2-perfect-aspect':['b1-perfect','b1-narrative'],'b2-third':['b1-conditions','b1-perfect'],'b2-future-aspect':['b1-future','b1-perfect'],'b2-deduction':['b1-modals','b1-perfect'],'b2-wordfamilies':['b1-wordbuilding'],'b2-variants':['b1-homophones'],'b2-punctuation':['b1-email'],
 'a2-be-have':['a2-sentence-order'],'a2-there-it':['a2-be-have','a2-nouns'],'a2-prepositions':['a2-nouns'],'a2-adverbs':['a2-sentence-order','a2-present'],'a2-comparatives':['a2-pronouns'],'a2-imperative-can':['a2-sentence-order','a2-questions'],'a2-irregular-bank':['a2-past'],
 'b1-clause-building':['a2-sentence-order','a2-questions'],'b1-indirect-questions':['a2-questions','b1-clause-building'],'b1-reference-pronouns':['a2-pronouns'],'b1-phrasal-verbs':['a2-prepositions'],'b1-past-habits':['a2-past','a2-present'],'b1-purpose-complements':['b1-clause-building'],'b1-agreement':['a2-present','a2-nouns'],'b1-spelling-dictionary':['a2-endings'],
 'b2-subordination':['b1-clause-building','b1-purpose-complements'],'b2-noun-clauses':['b1-indirect-questions','b1-relatives'],'b2-modal-obligation':['b1-modals','b1-perfect'],'b2-determiners-advanced':['a2-nouns','b1-quantifiers'],'b2-reduced-clauses':['b1-relatives','b2-passive'],'b2-parallelism':['b1-clause-building','b2-verbpatterns'],'b2-dependent-prepositions':['b1-phrasal-verbs','b2-verbpatterns'],'b2-spelling-register':['b1-homophones','b1-email'],
 'c1-clause-architecture':['b2-noun-clauses','b2-reduced-clauses'],'c1-cohesion':['b2-subordination','b1-reference-pronouns'],'c1-ellipsis':['b1-reference-pronouns','b1-indirect-questions'],'c1-extraposition':['b2-noun-clauses','b2-perfect-aspect'],'c1-nominalisation':['b2-wordfamilies','b2-dependent-prepositions'],'c1-agreement-advanced':['b1-agreement','b2-determiners-advanced'],'c1-modal-remoteness':['b2-deduction','b2-modal-obligation'],'c1-discourse-register':['c1-cohesion','b2-parallelism'],
 'c1-inversion':['a2-questions','b2-reported'],'c1-focus':['b1-relatives','b2-passive'],'c1-nonfinite':['b2-verbpatterns','b2-passive'],'c1-time':['b2-perfect-aspect'],'c1-hedging':['b2-deduction'],'c1-conditional':['b2-third'],'c1-subjunctive':['b1-modals','b2-verbpatterns'],'c1-confusables':['b1-homophones','b2-wordfamilies'],'c1-hyphen':['b2-wordfamilies','b2-punctuation'],'c1-editing':['b2-punctuation','b2-variants']
};
const stages=['Fondations & repères','Précision & transfert','Autonomie & synthèse','Révision & consolidation'];
const levels=['A2','B1','B2','C1'];
const utcDay=d=>Date.parse(d+'T12:00:00Z')/86400000;
export function programPlan(state,day){
 const base=Math.max(0,levels.indexOf(state.settings.level)),goal=Math.max(base,levels.indexOf(state.settings.goal||'C1'));
 const elapsed=state.programStart?Math.max(0,Math.floor((utcDay(day)-utcDay(state.programStart))/7)):0;
 const week=Math.min(12,elapsed+1),stage=Math.floor((week-1)/3);
 return {week,stage,started:!!state.programStart,elapsed,phases:stages.map((title,i)=>({title,first:i*3+1,last:i*3+3,level:levels[base+Math.round((goal-base)*i/3)]}))};
}
// Evidence is the first observation per item per day; old completed lessons remain
// visible as exercise progress, but never retroactively become dated evidence.
export function lessonEvidence(state,l){
 const keys=new Set((BY_LESSON.get(l.id)||[]).map(t=>t.key));
 const observations=state.attempts.filter(a=>keys.has(a.key)&&a.result.type==='objective');
 const last=new Map(), first=new Map(), successesByKey=new Map();
 for(const a of observations){if(!first.has(a.key))first.set(a.key,a);last.set(a.key,a);if(a.result.score===100){const before=successesByKey.get(a.key);if(!before)successesByKey.set(a.key,{first:a.day,last:a.day});else before.last=a.day;}}
 const distinct=last.size,correct=[...last.values()].filter(a=>a.result.score===100).length;
 const repeated=[...successesByKey.values()].some(x=>utcDay(x.last)-utcDay(x.first)>=2);
 const failed=[...last.values()].some(a=>a.result.score===0);
 return {distinct,correct,firstCorrect:[...first.values()].filter(a=>a.result.score===100).length,observations:observations.length,
  status:!distinct?'unobserved':failed?'review':distinct>=3&&correct/distinct>=.8&&repeated?'consolidated':'practiced'};
}
export function recommendLessons(state,profile,day,target=state.settings.level){
 const pool=ENGLISH_LESSONS.filter(l=>l.level===target);
 const prerequisiteIds=new Set(pool.flatMap(l=>PREREQUISITES[l.id]||[]));
 const repair=ENGLISH_LESSONS.filter(l=>prerequisiteIds.has(l.id)&&l.level!==target&&lessonEvidence(state,l).status==='review');
 const rank=l=>{
  const e=lessonEvidence(state,l), p=lessonProgress(profile.english||{lessons:{}},l);
  return e.status==='review'?100:e.status==='consolidated'?-100:p.toReview?90:e.status==='practiced'?45:p.complete?0:p.answered?35:20;
 };
 return [...repair,...pool].sort((a,b)=>rank(b)-rank(a)).filter(l=>lessonEvidence(state,l).status!=='consolidated').slice(0,3);
}
export function recommendCourses(profile,domain){
 return COURSES.filter(c=>courseKind(c)===domain).map(c=>({c,p:courseProgress(profile.academy,c)}))
  .filter(x=>!x.p.complete).sort((a,b)=>Number(b.p.started)-Number(a.p.started)||b.p.done-a.p.done).map(x=>x.c).slice(0,1);
}
export function periodReport(state,day,days,taskFor){
 const observations=state.attempts.filter(a=>utcDay(day)-utcDay(a.day)>=0&&utcDay(day)-utcDay(a.day)<days);
 const obj=observations.filter(a=>a.result.type==='objective'),knowledge=observations.filter(a=>a.result.type==='knowledge');
 const mean=rows=>rows.length?Math.round(rows.reduce((n,a)=>n+a.result.score,0)/rows.length):null;
 const domains=Object.fromEntries(Object.keys(DOMAIN_LABELS).map(d=>[d,observations.filter(a=>domainFor(taskFor(a.key))===d).length]));
 return {observations:observations.length,days:new Set(observations.map(a=>a.day)).size,objective:obj.length,accuracy:mean(obj),knowledge:knowledge.length,knowledgeAccuracy:mean(knowledge),practice:observations.filter(a=>a.result.type==='practice').length,self:observations.filter(a=>a.result.type==='self').length,ai:observations.filter(a=>a.result.type==='ai').length,domains};
}
export function adequateWriting(value){const words=String(value||'').match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)||[];return words.length>=12&&new Set(words.map(w=>w.toLowerCase())).size>=6;}
export function adequateBrief(value){const words=String(value||'').match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)||[];return words.length>=20&&new Set(words.map(w=>w.toLowerCase())).size>=8; }

export function validArticleId(id,desk){
 if(typeof id!=='string'||id.length>1500)return false;
 try{const u=new URL(id);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&WATCH_SOURCES.some(s=>s.host===u.hostname&&(!desk||s.desk===desk))&&u.pathname!=='/';}catch{return false;}
}

export function curriculumPriority(profile,t){
 if(t.kind==='english'){
  const l=findEnglishLesson(t.lessonId), q=l.items.find(x=>x.id===t.itemId), a=profile.english?.lessons?.[l.id]?.answers?.[q.id];
  return a?(isEnglishCorrect(q,a.value)?-8:24):4;
 }
 if(t.kind==='academy'){
  const c=courseById(t.courseId), p=readCourse(profile.academy,c), progress=courseProgress(profile.academy,c), answer=p.answers[t.chapter+':'+t.question];
  const next=c.chapters.findIndex((_,i)=>!chapterPassed(profile.academy,c,i));
  return (progress.started&&!progress.complete?8:0)+(t.chapter===next?7:0)+(answer===undefined?4:answer===0?-12:24);
 }
 return 0;
}
