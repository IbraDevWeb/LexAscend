import { TASKS,SKILLS,taskFor,normalizeAdaptive,dayKey,itemStatus,isComplete,isFinished } from './adaptive-engine.js';
import { TOPICS,topicForTask } from '../data/pedagogy.js';
export const PERIODS=[7,30,90];
const shift=(day,n)=>{const d=new Date(day+'T12:00:00');d.setDate(d.getDate()+n);return dayKey(d);};
const latest=rows=>[...new Map(rows.map(a=>[a.key,a])).values()];
const avg=rows=>rows.length?Math.round(rows.reduce((n,a)=>n+a.result.score,0)/rows.length):null;
const objective=rows=>rows.filter(a=>a.result.type==='objective');
const where=(rows,start,end)=>rows.filter(a=>a.day>=start&&a.day<=end);
const scoreState=(score,count)=>count<3?'Échantillon limité':score>=80?'Point fort observé':score<70?'À renforcer':'À consolider';
export function describe(rows,available=0){
  const distinct=latest(rows),obj=latest(objective(rows)),ai=latest(rows.filter(a=>a.result.type==='ai'));
  return {observations:rows.length,distinct:distinct.length,available,objectiveCount:obj.length,score:avg(obj),aiCount:ai.length,aiScore:avg(ai),selfCount:distinct.filter(a=>a.result.type==='self').length,practiceCount:distinct.filter(a=>a.result.type==='practice').length,status:obj.length?scoreState(avg(obj),obj.length):'Non évalué objectivement'};
}
export function observedErrors(state,asOf=dayKey()){
  const byKey=new Map();
  for(const a of state.attempts){if(a.day>asOf||a.result.type!=='objective')continue;if(!byKey.has(a.key))byKey.set(a.key,[]);byKey.get(a.key).push(a);}
  return [...byKey].flatMap(([key,rows])=>{
    const t=taskFor(key),fails=rows.filter(a=>a.result.score<70);if(!t||!fails.length)return [];
    const recent=rows.at(-1),lastFailure=fails.at(-1);
    const laterSuccesses=rows.filter(a=>a.day>lastFailure.day&&a.result.score>=70);
    const status=recent.result.score<70?'open':laterSuccesses.length>=2?'consolidated':'review';
    const due=itemStatus({attempts:rows},key).due;
    return [{key,topic:topicForTask(t),skill:t.skill,failures:fails.length,firstFailure:fails[0].day,lastFailure:lastFailure.day,latest:recent.day,score:recent.result.score,selected:lastFailure.result.selected,status,due,laterSuccesses:laterSuccesses.length,recurring:fails.length>=2}];
  }).sort((a,b)=>({open:0,review:1,consolidated:2}[a.status]-{open:0,review:1,consolidated:2}[b.status])||b.failures-a.failures||b.lastFailure.localeCompare(a.lastFailure)||a.key.localeCompare(b.key));
}
// Matched-item comparison: never compare unrelated tasks or score AI as objective.
export function compareMatched(current,previous){
  const p=new Map(latest(objective(previous)).map(a=>[a.key,a]));
  const pairs=latest(objective(current)).filter(a=>p.has(a.key)).map(a=>({now:a.result.score,before:p.get(a.key).result.score}));
  return {matched:pairs.length,delta:pairs.length>=3?Math.round(pairs.reduce((s,x)=>s+x.now-x.before,0)/pairs.length):null,before:pairs.length>=3?Math.round(pairs.reduce((s,x)=>s+x.before,0)/pairs.length):null,now:pairs.length>=3?Math.round(pairs.reduce((s,x)=>s+x.now,0)/pairs.length):null};
}
export function learningReport(profile={},days=30,today=dayKey()){
  days=PERIODS.includes(days)?days:30;
  const state=normalizeAdaptive(profile.adaptive);
  const start=shift(today,-days+1),prevStart=shift(start,-days),prevEnd=shift(start,-1);
  const rows=where(state.attempts,start,today),prev=where(state.attempts,prevStart,prevEnd);
  const errors=observedErrors(state,today);
  const groups=(entries,selector)=>Object.entries(entries).map(([id,label])=>{
    const tasks=TASKS.filter(t=>selector(t)===id),keys=new Set(tasks.map(t=>t.key));
    const set=rows.filter(a=>keys.has(a.key)),prior=prev.filter(a=>keys.has(a.key));
    const related=errors.filter(e=>keys.has(e.key));
    return {id,label:typeof label==='string'?label:label.title,...describe(set,tasks.length),...compareMatched(set,prior),
      activeErrors:related.filter(x=>x.status==='open').length,recurring:related.filter(x=>x.status==='open'&&x.recurring).length,
      review:related.filter(x=>x.status==='review').length,consolidated:related.filter(x=>x.status==='consolidated').length};
  });
  const skills=groups(SKILLS,t=>t.kind==='academy'?null:t.skill),topics=groups(TOPICS,topicForTask);
  const periodCount=Math.ceil(days/7);
  const weeks=Array.from({length:periodCount},(_,i)=>{
    const end=shift(today,-(periodCount-1-i)*7),begin=shift(end,-6)<start?start:shift(end,-6);
    const x=describe(where(rows,begin,end));
    return {start:begin,end,score:x.score,n:x.objectiveCount,observations:x.observations};
  });
  const difficulties=['A2','B1','B2','C1'].map(id=>({id,...describe(rows.filter(a=>taskFor(a.key)?.level===id),TASKS.filter(t=>t.level===id).length)}));
  const history=state.history.filter(s=>s.day>=start&&s.day<=today&&isFinished(s));
  const priorities=topics.filter(t=>t.activeErrors||t.review||t.objectiveCount>=3&&t.score<70)
    .sort((a,b)=>(b.recurring*4+b.activeErrors*2+b.review)-(a.recurring*4+a.activeErrors*2+a.review)||((a.score??100)-(b.score??100))||a.id.localeCompare(b.id)).slice(0,3);
  const unseen=skills.filter(s=>!s.observations);
  return {days,start,today,prevStart,prevEnd,total:describe(rows,TASKS.length),comparison:compareMatched(rows,prev),weeks,skills,topics,difficulties,errors,priorities,unseen,
    activeDays:new Set(rows.map(a=>a.day)).size,sessions:history.length,completedSessions:history.filter(isComplete).length};
}
export function feedbackDetails(key,selected){
 const t=taskFor(key);if(!t||!['choice','reading'].includes(t.kind))return null;
 const topic=topicForTask(t),lesson=TOPICS[topic];
 const choice=Number.isInteger(selected)&&selected>=0&&selected<t.opts.length?selected:null;
 return {topic,lesson,chosen:choice===null?null:t.opts[choice],correct:t.opts[t.a],explanation:t.explanation||'',evidence:t.evidence||null,correctChoice:choice===null?null:choice===t.a};
}
export function reportCSV(r,writing=null){
  const rows=[['Période début',r.start],['Période fin',r.today],['Méthode','Dernière observation objective par item et par période ; notes IA séparées.'],[],['Groupe','Élément','Items observés','Items objectifs','Score objectif /100','Items IA','Score IA /100','Auto-évaluations','Sans note','Items disponibles','Items comparables','Variation (points)','Erreurs actives (historique)','Consolidées (historique)']];
  for(const [group,list] of [['Compétence',r.skills],['Thème',r.topics],['Palier',r.difficulties]])for(const x of list)rows.push([group,x.label||x.id,x.distinct,x.objectiveCount,x.score??'',x.aiCount,x.aiScore??'',x.selfCount,x.practiceCount,x.available,x.matched??'',x.delta??'',x.activeErrors??'',x.consolidated??'']);
  if(writing){rows.push([],['Atelier de rédaction — notes IA formatives'],['Premiers jets',writing.count],['Révisions',writing.pairs],['Écart moyen (points)',writing.delta??''],['Consigne','Date','Premier jet - sens /5','Premier jet - grammaire /5','Premier jet - registre /5','Premier jet - clarté /5','Révision - sens /5','Révision - grammaire /5','Révision - registre /5','Révision - clarté /5']);for(const x of writing.rows)rows.push([x.task,x.day,...['meaning','accuracy','register','clarity'].map(k=>x.first[k]),...['meaning','accuracy','register','clarity'].map(k=>x.second?.[k]??'')]);}
  return '\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(';')).join('\r\n');
}
