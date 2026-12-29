import { SIMULATION_CASES,SIM_CASE_BY_ID,SIM_QUALITY } from '../data/simulations.js';
export const SIM_VERSION=1;
const MAX_DRAFT=5000,MAX_REASON=1000,MAX_HISTORY=5;
const DAY=/^\d{4}-\d{2}-\d{2}$/;
const validDay=d=>typeof d==='string'&&DAY.test(d)&&!Number.isNaN(Date.parse(d+'T12:00:00Z'))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
export const wordStats=input=>{const words=String(input??'').match(/[A-Za-z]+(?:['’\-][A-Za-z]+)*/g)||[];return {words:words.length,distinct:new Set(words.map(x=>x.toLowerCase())).size};};
export const sufficientReason=input=>{const s=wordStats(input);return typeof input==='string'&&input.length<=MAX_REASON&&s.words>=8&&s.distinct>=5;};
export const sufficientDraft=input=>{const s=wordStats(input);return typeof input==='string'&&input.length<=MAX_DRAFT&&s.words>=45&&s.distinct>=15;};
const str=(v,max)=>typeof v==='string'?v.slice(0,max):'';
const unique=(values,allowed)=>Array.isArray(values)?[...new Set(values.filter(x=>allowed.includes(x)))]:[];
const blankPending=()=>({choice:null,evidence:[],reason:''});
export const freshSimulations=()=>({version:SIM_VERSION,dossiers:{}});
const blankAttempt=day=>({started:day,read:[],decisions:[],pending:blankPending(),draft:'',checks:[],completed:null});
export const caseEntry=(state,id)=>state?.dossiers?.[id]||{current:null,history:[]};
export const stageFor=(c,a)=>a?.completed?'debrief':!a?'briefing':a.decisions.length<c.scenes.length?'decision':'deliverable';
function normalAttempt(c,raw){
 if(!raw||!validDay(raw.started))return null;
 const a=blankAttempt(raw.started),docIds=c.docs.map(x=>x.id);
 a.read=unique(raw.read,docIds);
 const rawDecisions=Array.isArray(raw.decisions)?raw.decisions:[];
 for(let i=0;i<c.scenes.length;i++){
  const d=rawDecisions[i],s=c.scenes[i];if(d?.scene!==s.id||!s.choices.some(x=>x.id===d.choice)||!sufficientReason(d.reason))break;
  const evidence=unique(d.evidence,a.read);if(!evidence.length)break;
  a.decisions.push({scene:s.id,choice:d.choice,evidence,reason:d.reason});
 }
 const s=c.scenes[a.decisions.length];
 if(s){a.pending={choice:s.choices.some(x=>x.id===raw.pending?.choice)?raw.pending.choice:null,evidence:unique(raw.pending?.evidence,a.read),reason:str(raw.pending?.reason,MAX_REASON)};}
 if(a.decisions.length===c.scenes.length){a.draft=str(raw.draft,MAX_DRAFT);if(validDay(raw.completed)&&raw.completed>=a.started&&sufficientDraft(a.draft)){a.completed=raw.completed;a.checks=unique(raw.checks,c.deliverable.checks.map((_,i)=>i));}}
 return a;
}
export function normalizeSimulations(raw){
 const state=freshSimulations();if(!raw?.dossiers||typeof raw.dossiers!=='object')return state;
 for(const c of SIMULATION_CASES){
  const entry=raw.dossiers[c.id];if(!entry||typeof entry!=='object')continue;
  const current=normalAttempt(c,entry.current),history=(Array.isArray(entry.history)?entry.history:[]).slice(-MAX_HISTORY).map(a=>normalAttempt(c,a)).filter(a=>a?.completed);
  if(current||history.length)state.dossiers[c.id]={current,history};
 }
 return state;
}
export function startSimulation(state,id,day,{restart=false}={}){
 const c=SIM_CASE_BY_ID(id);if(!c||!validDay(day))return null;
 const e=state.dossiers[id]||={current:null,history:[]};
 if(e.current&&!restart)return e.current;
 if(e.current?.completed)e.history=[...e.history,e.current].slice(-MAX_HISTORY);
 e.current=blankAttempt(day);return e.current;
}
export function consultDocument(state,id,docId){
 const c=SIM_CASE_BY_ID(id),a=caseEntry(state,id).current;
 if(!c||!a||a.completed||!c.docs.some(d=>d.id===docId))return false;
 if(!a.read.includes(docId))a.read.push(docId);return true;
}
export function updatePending(state,id,patch={}){
 const c=SIM_CASE_BY_ID(id),a=caseEntry(state,id).current;
 if(!c||!a||stageFor(c,a)!=='decision')return false;
 const s=c.scenes[a.decisions.length],p={...a.pending,...patch};
 a.pending={choice:s.choices.some(x=>x.id===p.choice)?p.choice:null,evidence:unique(p.evidence,a.read),reason:str(p.reason,MAX_REASON)};
 return true;
}
export function submitDecision(state,id,sceneId){
 const c=SIM_CASE_BY_ID(id),a=caseEntry(state,id).current;
 if(!c||!a||stageFor(c,a)!=='decision')return {ok:false,error:'Aucune décision à valider.'};
 const s=c.scenes[a.decisions.length],p=a.pending;
 if(s.id!==sceneId)return {ok:false,error:'Cette étape n’est plus active.'};
 if(!s.choices.some(x=>x.id===p.choice))return {ok:false,error:'Choisissez une action.'};
 if(!p.evidence.length)return {ok:false,error:'Consultez et citez au moins une pièce.'};
 if(!sufficientReason(p.reason))return {ok:false,error:'Justifiez votre choix en anglais : au moins 8 mots, dont 5 distincts.'};
 const d={scene:s.id,choice:p.choice,evidence:[...p.evidence],reason:p.reason.trim()};
 a.decisions.push(d);a.pending=blankPending();
 return {ok:true,decision:d,outcome:decisionFeedback(c,d)};
}
export function decisionFeedback(c,d){
 const s=c.scenes.find(x=>x.id===d.scene),ch=s?.choices.find(x=>x.id===d.choice);if(!ch)return null;
 const missing=s.required.filter(x=>!d.evidence.includes(x)),unlinked=d.evidence.filter(x=>!s.required.includes(x)&&!s.optional.includes(x));
 return {title:s.title,choice:ch.label,quality:ch.quality,label:SIM_QUALITY[ch.quality],event:ch.event,feedback:ch.feedback,required:s.required,missing,unlinked,reason:d.reason,evidence:d.evidence};
}
export function saveSimulationDraft(state,id,value){
 const c=SIM_CASE_BY_ID(id),a=caseEntry(state,id).current;if(!c||!a||stageFor(c,a)!=='deliverable')return false;
 a.draft=str(value,MAX_DRAFT);return true;
}
export function finishSimulation(state,id,day){
 const c=SIM_CASE_BY_ID(id),a=caseEntry(state,id).current;
 if(!c||!a||stageFor(c,a)!=='deliverable'||!validDay(day)||day<a.started)return {ok:false,error:'Le dossier n’est pas prêt à être clôturé.'};
 if(!sufficientDraft(a.draft))return {ok:false,error:'Rédigez au moins 45 mots en anglais, dont 15 distincts. Aucune note linguistique automatique.'};
 a.draft=a.draft.trim();a.completed=day;return {ok:true,result:{type:'practice'},report:simulationReport(c,a)};
}
export function setSelfCheck(state,id,index,checked){
 const c=SIM_CASE_BY_ID(id),a=caseEntry(state,id).current;if(!c||!a?.completed||!Number.isInteger(index)||index<0||index>=c.deliverable.checks.length)return false;
 a.checks=unique(checked?[...a.checks,index]:a.checks.filter(x=>x!==index),c.deliverable.checks.map((_,i)=>i));return true;
}
export function simulationReport(c,a){
 const decisions=a.decisions.map(d=>decisionFeedback(c,d)).filter(Boolean);
 const counts=Object.fromEntries(Object.keys(SIM_QUALITY).map(k=>[k,decisions.filter(x=>x.quality===k).length]));
 return {complete:!!a.completed,counts,decisions,consulted:a.read.length,requiredEvidence:decisions.reduce((n,x)=>n+x.required.length,0),missingEvidence:decisions.reduce((n,x)=>n+x.missing.length,0),draftWords:wordStats(a.draft).words,reviewedChecks:a.checks.length};
}
export function simulationSummary(state){
 const entries=SIMULATION_CASES.map(c=>caseEntry(state,c.id));
 return {available:SIMULATION_CASES.length,completed:entries.filter(e=>e.current?.completed||e.history.length>0).length,inProgress:entries.filter(e=>e.current&&!e.current.completed).length,attempts:entries.reduce((n,e)=>n+e.history.length+Number(!!e.current?.completed),0)};
}
export function nextSimulation(state,level='B1'){
 const levels=['A2','B1','B2','C1'],rank=c=>Math.abs(levels.indexOf(c.level)-Math.max(1,levels.indexOf(level)));
 const sorted=[...SIMULATION_CASES].sort((a,b)=>rank(a)-rank(b));
 return sorted.find(c=>caseEntry(state,c.id).current&&!caseEntry(state,c.id).current.completed)||sorted.find(c=>{const e=caseEntry(state,c.id);return !e.current?.completed&&!e.history.length;})||sorted[0];
}
