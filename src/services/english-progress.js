import {ENGLISH_LESSONS,findEnglishLesson,lessonsForLevel,LEVELS} from '../data/english.js';
export const freshEnglish=()=>({version:1,lastLevel:'A2',lastLesson:null,lessons:{}});
const bounded=(s,n)=>typeof s==='string'?s.slice(0,n):'';
export function normalizeAnswer(s,type){
 let v=bounded(s,500).normalize('NFKC').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').trim().replace(/\s+/gu,' ');
 if(type==='punct'||type==='dictation')return v;
 v=v.toLowerCase();
 if(type==='spell')return v;
 return v.replace(/[.!?]$/u,'').trim();
}
export const isEnglishCorrect=(item,value)=>Boolean(normalizeAnswer(value,item.type))&&item.answers.some(a=>normalizeAnswer(a,item.type)===normalizeAnswer(value,item.type));
export function normalizeEnglish(raw){
 const s=freshEnglish();
 if(LEVELS.some(l=>l.id===raw?.lastLevel))s.lastLevel=raw.lastLevel;
 if(findEnglishLesson(raw?.lastLesson))s.lastLesson=raw.lastLesson;
 for(const l of ENGLISH_LESSONS){
  const old=raw?.lessons?.[l.id]; if(!old||typeof old!=='object')continue;
  const entry={answers:{},draft:bounded(old.draft,4000)};
  if(old.read===true)entry.read=true;
  for(const q of l.items){
   const a=old.answers?.[q.id],value=bounded(a?.value,500),first=bounded(a?.first,500);
   if(value.trim())entry.answers[q.id]={value,first:first.trim()?first:value,attempts:Math.max(1,Math.min(999,Number.isInteger(a?.attempts)?a.attempts:1))};
  }
  s.lessons[l.id]=entry;
 }
 return s;
}
export function markEnglishRead(s,id,read=true){
 if(!findEnglishLesson(id))return false;
 const entry=entryFor(s,id);if(read)entry.read=true;else delete entry.read;return true;
}
export function entryFor(s,id){return s.lessons[id]??={answers:{},draft:''};}
export function recordEnglishAnswer(s,id,qid,value){
 const l=findEnglishLesson(id),q=l?.items.find(i=>i.id===qid),v=bounded(value,500).trim();
 if(!q||!v)return null;
 const e=entryFor(s,id),prev=e.answers[qid];
 const a=e.answers[qid]={value:v,first:prev?.first??v,attempts:Math.min(999,(prev?.attempts||0)+1)};
 return {correct:isEnglishCorrect(q,v),firstCorrect:isEnglishCorrect(q,a.first),attempts:a.attempts};
}
export function lessonProgress(s,l){
 const answers=s.lessons[l.id]?.answers??{};
 let answered=0,correct=0,firstCorrect=0;
 for(const q of l.items){const a=answers[q.id];if(a?.value){answered++;if(isEnglishCorrect(q,a.value))correct++;if(isEnglishCorrect(q,a.first))firstCorrect++;}}
 return {answered,correct,firstCorrect,total:l.items.length,complete:correct===l.items.length,toReview:answered-correct};
}
export function levelProgress(s,level){
 const list=lessonsForLevel(level);return list.reduce((acc,l)=>{const p=lessonProgress(s,l);return {total:acc.total+1,done:acc.done+Number(p.complete),started:acc.started+Number(p.answered>0),toReview:acc.toReview+p.toReview};},{total:0,done:0,started:0,toReview:0});
}
