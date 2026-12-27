import { ASSESSMENT_VERSION, FORMS, RUBRICS } from '../data/assessment.js';

export const POLICY = Object.freeze({ minimumCorrect:8, minimumPerPassage:3, minimumCriterion:3, historyLimit:12 });
export const wordCount = text => String(text || '').trim().match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)?.length || 0;
export function shuffle(items, random = Math.random) {
  const values = [...items];
  for (let i=values.length-1;i>0;i--) {
    const j=Math.floor(random()*(i+1)); [values[i],values[j]]=[values[j],values[i]];
  }
  return values;
}
export function createSession(form, attempt=1, random=Math.random) {
  return {
    form, attempt, stage:0, startedAt:Date.now(), answers:{}, heard:{}, audioSources:{},
    blocks:[...form.reading.map(p=>({...p,kind:'reading'})),...form.listening.map(p=>({...p,kind:'listening'}))].map(p=>({...p,questions:p.questions.map(q=>({...q,options:shuffle(q.options,random)}))})),
    writing:null,speaking:null,draft:'',clips:[], review:{}, result:null
  };
}
export function scoreReception(blocks, answers, heard, kind) {
  const selected=blocks.filter(b=>b.kind===kind);
  if (selected.length!==2 || selected.some(b=>kind==='listening'&&!heard[b.id])) return null;
  if (selected.some(b=>b.questions.some(q=>!q.options.includes(answers[q.id])))) return null;
  const passages=selected.map(b=>b.questions.filter(q=>answers[q.id]===q.answer).length);
  return {correct:passages.reduce((a,b)=>a+b,0),total:10,passages};
}
export function receptionPass(value) {
  return validReception(value) && value.correct>=POLICY.minimumCorrect && value.passages.every(n=>n>=POLICY.minimumPerPassage);
}
function validReception(value) {
  return !!value && value.total===10 && Array.isArray(value.passages) && value.passages.length===2 &&
    value.passages.every(n=>Number.isInteger(n)&&n>=0&&n<=5) &&
    value.correct===value.passages.reduce((a,b)=>a+b,0);
}
export function validRating(kind, rating, studentText='') {
  if (!RUBRICS[kind] || rating?.assessable!==true || typeof rating.criteria!=='object' || rating.criteria===null ||
      Object.keys(rating.criteria).length!==RUBRICS[kind].length) return false;
  const norm = s=>s.toLocaleLowerCase('en').replace(/\s+/g,' ').trim();
  return RUBRICS[kind].every(([key])=>{
    const c=rating.criteria[key];
    return !!c && Number.isInteger(c.score)&&c.score>=0&&c.score<=4 &&
      typeof c.evidence==='string' && c.evidence.trim().length>=4 && c.evidence.length<=350 &&
      typeof c.feedback==='string'&&c.feedback.trim().length>=4&&c.feedback.length<=600 &&
      (kind!=='writing'||c.score===0||norm(studentText).includes(norm(c.evidence)));
  });
}
export function combineRatings(kind, a, b, studentText='') {
  if (!validRating(kind,a,studentText)||!validRating(kind,b,studentText)) return null;
  const scores = {}, disagreement=[];
  for(const [key] of RUBRICS[kind]){
    const x=a.criteria[key].score, y=b.criteria[key].score;
    scores[key]=Math.min(x,y);
    if(Math.abs(x-y)>1 || (x>=3)!==(y>=3)) disagreement.push(key);
  }
  return {scores,disagreement,ratings:2,source:'gemini-double',details:RUBRICS[kind].map(([key,label])=>({key,label,first:a.criteria[key],second:b.criteria[key]}))};
}
export function validProduction(kind,value) {
  if (!value||value.source!=='gemini-double'||value.ratings!==2||!value.scores||typeof value.scores!=='object'||
      Object.keys(value.scores).length!==RUBRICS[kind].length||!Array.isArray(value.disagreement)) return false;
  const keys=RUBRICS[kind].map(x=>x[0]);
  return keys.every(k=>Number.isInteger(value.scores[k])&&value.scores[k]>=0&&value.scores[k]<=4) &&
    value.disagreement.every(k=>keys.includes(k)) && new Set(value.disagreement).size===value.disagreement.length;
}
export const productionPass = (kind,v) => validProduction(kind,v)&&!v.disagreement.length&&Object.values(v.scores).every(n=>n>=POLICY.minimumCriterion);
export function summarizeProduction(kind,value){
  if(!validProduction(kind,value))return null;
  return {scores:{...value.scores},disagreement:[...value.disagreement],ratings:2,source:'gemini-double'};
}
export function normalizeRecord(raw){
  if(!raw||raw.version!==ASSESSMENT_VERSION||!FORMS.some(f=>f.id===raw.formId)||!Number.isInteger(raw.attempt)||raw.attempt<1||
     typeof raw.date!=='string'||!Number.isFinite(Date.parse(raw.date))) return null;
  const result={version:ASSESSMENT_VERSION,formId:raw.formId,attempt:raw.attempt,date:raw.date,
    reading:validReception(raw.reading)?{correct:raw.reading.correct,total:10,passages:[...raw.reading.passages]}:null,
    listening:validReception(raw.listening)?{correct:raw.listening.correct,total:10,passages:[...raw.listening.passages]}:null,
    writing:summarizeProduction('writing',raw.writing),speaking:summarizeProduction('speaking',raw.speaking)};
  return result;
}
export function normalizeHistory(history){
  if(!Array.isArray(history))return [];
  return history.map(normalizeRecord).filter(Boolean).slice(0,POLICY.historyLimit);
}
export function recordFromSession(s){
  return normalizeRecord({version:ASSESSMENT_VERSION,formId:s.form.id,attempt:s.attempt,date:new Date().toISOString(),
    reading:scoreReception(s.blocks,s.answers,s.heard,'reading'),listening:scoreReception(s.blocks,s.answers,s.heard,'listening'),
    writing:s.writing,speaking:s.speaking});
}
export function skillStatus(record,skill){
  const v=record?.[skill];
  if(!v)return 'missing';
  if(skill==='reading'||skill==='listening')return receptionPass(v)?'met':'below';
  if(v.disagreement.length)return 'review';
  return productionPass(skill,v)?'met':'below';
}
export const SKILLS=[['reading','Compréhension écrite'],['listening','Compréhension orale'],['writing','Expression écrite'],['speaking','Expression orale']];
export function assessHistory(history){
  const records=normalizeHistory(history);
  const latest=FORMS.map(f=>records.filter(r=>r.formId===f.id).sort((a,b)=>b.attempt-a.attempt||Date.parse(b.date)-Date.parse(a.date))[0]||null);
  const completed=latest.filter(Boolean).length;
  const missing=latest.some(r=>SKILLS.some(([k])=>skillStatus(r,k)==='missing'));
  const allMet=latest.every(r=>SKILLS.every(([k])=>skillStatus(r,k)==='met'));
  if(!completed)return {label:'Non évalué',short:'Non évalué',status:'none',latest};
  if(allMet&&latest.every(r=>r.attempt===1))return {label:'Indices C1 convergents',short:'C1 indicatif',status:'convergent',latest};
  if(allMet)return {label:'Résultats favorables sur sujets déjà vus',short:'À confirmer',status:'rehearsed',latest};
  if(missing)return {label:'Évaluation C1 incomplète',short:'Incomplet',status:'incomplete',latest};
  return {label:'C1 non démontré par ces épreuves',short:'C1 non démontré',status:'below',latest};
}
export function nextForm(history,seen){
  const latest=assessHistory(history).latest;
  const untested=FORMS.find(f=>!latest.find(r=>r?.formId===f.id));
  if(untested)return untested;
  return [...FORMS].sort((a,b)=>(seen?.[a.id]||0)-(seen?.[b.id]||0))[0];
}
