// Evidence-only concept model. No CEFR inference, AI scores or legacy completion
// flags are converted into dated linguistic observations.
import {findEnglishLesson} from '../data/english.js';
import {TOPICS,topicForTask} from '../data/pedagogy.js';

export const PERSONALIZATION_DAYS=90;
export const freshPersonalization=()=>({enabled:true});
export const normalizePersonalization=raw=>({enabled:raw?.enabled!==false});
const skills=['grammar','vocabulary','reading','listening','writing','speaking'];
const oralLabels={'oral-pair':'Discrimination des sons','oral-listen':'Compréhension d’un extrait','oral-podcast':'Compréhension d’un podcast'};
const levels=['A2','B1','B2','C1'];
export function conceptForTask(t){
 if(!t)return null;
 if(t.kind==='english'&&findEnglishLesson(t.lessonId))return 'lesson:'+t.lessonId;
 if(Object.hasOwn(oralLabels,t.kind)&&levels.includes(t.level))return 'oral:'+t.kind+':'+t.level;
 if(!t.domain&&['choice','reading','dictation'].includes(t.kind)){
  const topic=topicForTask(t);
  if(topic&&Object.hasOwn(TOPICS,topic)&&skills.includes(t.skill))return 'topic:'+topic+':'+t.skill;
 }
 return null;
}
export function conceptInfo(id){
 if(typeof id!=='string')return null;
 const [kind,key,sub,...rest]=id.split(':');if(rest.length)return null;
 if(kind==='lesson'&&!sub){const l=findEnglishLesson(key);return l?{id,title:l.title,skill:'grammar',level:l.level,domain:'english',resource:l.id,goal:l.goal}:null;}
 if(kind==='topic'&&Object.hasOwn(TOPICS,key)&&skills.includes(sub))return {id,title:TOPICS[key].title,skill:sub,level:null,domain:'topic',resource:key,goal:TOPICS[key].action};
 if(kind==='oral'&&Object.hasOwn(oralLabels,key)&&levels.includes(sub))return {id,title:oralLabels[key],skill:'listening',level:sub,domain:'oral',resource:null,goal:'Écouter un autre extrait ou contraste sonore avant de lire la transcription.'};
 return null;
}
const isObjective=a=>a?.result?.type==='objective'&&Number.isInteger(a.result.score)&&a.result.score>=0&&a.result.score<=100;
const dateShift=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
const distinct=list=>[...new Set(list)];
const latestByKey=rows=>new Map(rows.map(a=>[a.key,a]));

// Each item retains the first objective observation of each local day.
// Evidence older than the rolling window and future observations are excluded.
// Only different items and/or different dates can establish a recurring signal.
export function personalizationReport(state,tasks,day){
 const start=dateShift(day,1-PERSONALIZATION_DAYS),byTask=new Map(tasks.map(t=>[t.key,t])),byConcept=new Map(),seen=new Set();
 const rows=(state.attempts||[]).filter(a=>isObjective(a)&&a.day>=start&&a.day<=day).slice().sort((a,b)=>a.day.localeCompare(b.day));
 for(const a of rows){
  const concept=conceptForTask(byTask.get(a.key)),dedupe=a.key+'|'+a.day;
  if(!concept||seen.has(dedupe))continue;seen.add(dedupe);
  if(!byConcept.has(concept))byConcept.set(concept,[]);
  byConcept.get(concept).push(a);
 }
 const groups=[...byConcept].map(([id,observations])=>{
  const last=latestByKey(observations),failures=observations.filter(a=>a.result.score<70),lastFailure=failures.at(-1)?.day||null;
  const open=[...last.values()].filter(a=>a.result.score<70);
  const repeated=open.filter(a=>distinct(failures.filter(f=>f.key===a.key).map(f=>f.day)).length>=2);
  const failedKeys=new Set(failures.map(a=>a.key));
  // A later success on another item must be dated after the latest failure.
  // A same-day response is not proof of spaced retention.
  const later=lastFailure?[...last.values()].filter(a=>a.day>lastFailure&&a.result.score>=70):[];
  const otherSuccess=later.filter(a=>!failedKeys.has(a.key));
  const recovered=failures.length>0&&open.length===0&&later.length>=2&&otherSuccess.length>=1;
  const status=open.length?(open.length>=2||repeated.length?'priority':'signal'):failures.length?(recovered?'improved':'recovery'):'observed';
  const evidence=conceptInfo(id);
  const lastOpen=open.slice().sort((a,b)=>a.day.localeCompare(b.day)).at(-1)||failures.at(-1)||observations.at(-1);
  return {...evidence,status,distinct:last.size,observations:observations.length,open:open.length,repeated:repeated.length,failedDistinct:failedKeys.size,failureDays:distinct(failures.map(a=>a.day)).length,lastFailure,lastSeen:observations.at(-1).day,laterSuccesses:later.length,otherSuccesses:otherSuccess.length,exampleKey:lastOpen.key,observedLevel:byTask.get(lastOpen.key)?.level||evidence.level||null};
 }).sort((a,b)=>({priority:0,signal:1,recovery:2,improved:3,observed:4}[a.status]-{priority:0,signal:1,recovery:2,improved:3,observed:4}[b.status])||b.open-a.open||b.repeated-a.repeated||b.failedDistinct-a.failedDistinct||(b.lastFailure||b.lastSeen).localeCompare(a.lastFailure||a.lastSeen)||a.id.localeCompare(b.id));
 return {start,day,objective:groups.reduce((n,g)=>n+g.observations,0),groups,priorities:groups.filter(g=>['priority','signal','recovery'].includes(g.status))};
}
export function evidenceText(g){
 if(g.status==='priority'){
  const detail=g.open>=2?g.open+' exercices différents encore en difficulté':'une même activité en difficulté sur plusieurs jours';
  return detail+' · '+g.distinct+' exercice(s) observé(s) sur cette notion.';
 }
 if(g.status==='signal')return '1 exercice encore en difficulté sur '+g.distinct+' observé(s). Signal isolé à vérifier.';
 if(g.status==='recovery')return 'Les dernières réponses aux items ratés se sont améliorées ; réussite espacée sur un autre exercice à vérifier.';
 if(g.status==='improved')return 'Difficultés non retrouvées dans les dernières réponses ; '+g.laterSuccesses+' réussites distinctes après le dernier échec, dont '+g.otherSuccesses+' sur d’autres exercices.';
 return g.distinct+' exercice(s) observé(s), sans échec enregistré sur la période.';
}
