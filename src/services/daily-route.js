import {taskFor,SKILLS,dayKey,reviewSchedule,isComplete} from './adaptive-engine.js';
import {conceptForTask,conceptInfo} from './personalization.js';
import {TOPICS,topicForTask} from '../data/pedagogy.js';
import {courseById} from '../data/academy.js';
import {DOMAIN_LABELS} from './unified-curriculum.js';

export const ACTIVITY_LABELS={choice:'Exercice',flash:'Fiche de vocabulaire',reading:'Lecture',dictation:'Dictée',writing:'Reformulation',speaking:'Brief oral',english:'Application du cours','english-writing':'Rédaction libre',academy:'Lecture & connaissances',watch:'Synthèse d’actualité','oral-pair':'Discrimination auditive','oral-listen':'Compréhension orale','oral-podcast':'Podcast interactif','oral-shadow':'Shadowing','oral-dialogue':'Dialogue oral'};
const goals={choice:'Appliquer la règle ou retrouver le terme adapté.',flash:'Retrouver le sens du terme avant de retourner la fiche.',reading:'Comprendre le document et justifier sa réponse.',dictation:'Écouter puis retranscrire les mots dans leur ordre.',writing:'Reformuler sans modifier le sens.',speaking:'Structurer une réponse orale et la réécouter.',english:'Appliquer la règle du chapitre dans une phrase.','english-writing':'Rédiger puis comparer avec un modèle.',academy:'Lire le chapitre et vérifier sa compréhension.',watch:'Lire une publication et formuler une synthèse sourcée.','oral-pair':'Distinguer les sons à l’écoute.','oral-listen':'Identifier les informations entendues.','oral-podcast':'Écouter et répondre aux questions.','oral-shadow':'Répéter le modèle et comparer sa propre prononciation.','oral-dialogue':'Répondre oralement dans le contexte proposé.'};
const reasons={error:'Erreur à retravailler',due:'Révision arrivée à échéance',new:'Nouvelle activité',weak:'Compétence prioritaire',review:'Consolidation',diagnostic:'Repérage de départ',practice:'Entraînement',transfer:'Autre exercice sur la même notion'};
export function describeStep(step){
  const t=taskFor(step.key);if(!t)return null;
  let title=t.title;
  if(t.kind==='academy')title=courseById(t.courseId)?.chapters[t.chapter]?.title||title;
  if(t.kind==='flash')title='Vocabulaire · '+t.deck;
  if(!title)title=TOPICS[topicForTask(t)]?.title||t.label||SKILLS[t.skill];
  return {key:t.key,title,context:[t.domain&&DOMAIN_LABELS[t.domain]||SKILLS[t.skill],t.level,ACTIVITY_LABELS[t.kind]].filter(Boolean).join(' · '),reason:reasons[step.reason]||reasons.practice,goal:step.reason==='transfer'?'Appliquer la notion « '+(conceptInfo(conceptForTask(t))?.title||title)+' » dans un exercice différent.':goals[t.kind]||'Pratiquer la compétence.',minutes:t.minutes,status:step.status,reasonKey:step.reason};
}
export function describePlan(plan){
  const rows=(plan?.steps||[]).map(describeStep).filter(Boolean);
  return {rows,priority:rows.find(x=>x.status==='pending')||null,minutes:rows.reduce((n,x)=>n+x.minutes,0),remaining:rows.filter(x=>x.status==='pending').reduce((n,x)=>n+x.minutes,0),done:rows.filter(x=>x.status==='done').length,revisions:rows.filter(x=>['error','due'].includes(x.reasonKey)).length,transfers:rows.filter(x=>x.reasonKey==='transfer').length};
}
export function completedToday(state,day=dayKey()){
  return state.history.some(s=>s.mode==='daily'&&isComplete(s)&&s.closedDay===day);
}
export function weekRoute(state,profile,day=dayKey(),options={}){
  const base=new Date(day+'T12:00:00');base.setDate(base.getDate()-(base.getDay()+6)%7);
  const schedule=reviewSchedule(state,profile,day,options);
  return Array.from({length:7},(_,i)=>{
    const date=new Date(base);date.setDate(date.getDate()+i);const key=dayKey(date);
    return {day:key,today:key===day,future:key>day,attempts:key<=day?state.attempts.filter(x=>x.day===key).length:0,complete:key<=day&&completedToday(state,key),due:key===day?schedule.filter(x=>x.eligible).length:key>day?schedule.filter(x=>x.due===key).length:0};
  });
}
export function sessionOutcome(session,state,profile,day=dayKey(),options={}){
  const results=session.steps.filter(x=>x.status==='done'&&x.result).map(x=>x.result);
  const score=type=>{const values=results.filter(x=>x.type===type);return {count:values.length,score:values.length?Math.round(values.reduce((n,x)=>n+x.score,0)/values.length):null};};
  const schedule=reviewSchedule(state,profile,day,options),done=new Set(session.steps.filter(x=>x.status==='done').map(x=>x.key));
  const next=schedule.filter(x=>done.has(x.key)&&x.due&&x.due>day).map(x=>x.due).sort()[0]||null;
  return {done:results.length,skipped:session.steps.filter(x=>x.status==='skipped').length,pending:session.steps.filter(x=>x.status==='pending').length,objective:score('objective'),knowledge:score('knowledge'),ai:score('ai'),self:results.filter(x=>x.type==='self').length,practice:results.filter(x=>x.type==='practice').length,next};
}
