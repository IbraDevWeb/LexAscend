import { KOKORO_VOICES } from './kokoro-policy.js';
import { ORAL_ACCENTS, ORAL_TASKS, oralItemFor } from '../data/oral-lab.js';
export const AUDIO_RATES=[.75,.9,1,1.15];
export const SPEECH_MODES=['auto','offline',...KOKORO_VOICES.map(v=>'kokoro-'+v.id),...ORAL_ACCENTS.flatMap(a=>[a.id,'gemini-'+a.id,'studio-'+a.id])];
// A generic English voice must never silently stand in for a regional voice.
export function voiceMatches(voice,id){
 const lang=String(voice?.lang||'').replace(/_/g,'-').toLowerCase();
 const name=String(voice?.name||'').toLowerCase();
 if(id==='SCT')return lang==='en-gb-scotland'||lang==='en-sc'||(lang.startsWith('en-')&&/scottish|scotland|edinburgh|glasgow/.test(name));
 if(id==='GB'&&/scottish|scotland|edinburgh|glasgow/.test(name))return false;
 const a=ORAL_ACCENTS.find(x=>x.id===id);if(!a)return false;
 return lang===a.lang.toLowerCase()||lang.startsWith(a.lang.toLowerCase()+'-')&&(id!=='GB'||!lang.includes('scotland'));
}
export function selectRegionalVoice(voices,id){
 const quality=v=>/\b(natural|neural|premium|enhanced)\b/i.test(v.name||'')?1:0;
 return (Array.isArray(voices)?voices:[]).filter(v=>voiceMatches(v,id)).sort((a,b)=>quality(b)-quality(a)||Number(!!b.localService)-Number(!!a.localService)||Number(!!b.default)-Number(!!a.default))[0]||null;
}
export function normalizeOralAnswer(v){
 return String(v??'').normalize('NFKC').toLowerCase().trim().replace(/['’‘]/g,'').replace(/[.!?;,]+$/g,'').replace(/[-–—]/g,' ').replace(/\s+/gu,' ').trim();
}
export function evaluateOral(item,answers,{heard=false,assisted=false}={}){
 if(!heard||!item?.questions?.length||!Array.isArray(answers)||answers.length!==item.questions.length)return null;
 const checks=item.questions.map((q,i)=>{
  const v=answers[i];
  if(q.type==='choice'){
   if(!Number.isInteger(v)||v<0||v>=q.options.length)return null;
   return {ok:v===q.correct,reference:q.options[q.correct],explanation:q.explanation};
  }
  if(typeof v!=='string'||!normalizeOralAnswer(v)||v.length>300)return null;
  return {ok:q.answers.some(a=>normalizeOralAnswer(a)===normalizeOralAnswer(v)),reference:q.answers.join(' / '),explanation:q.explanation};
 });
 if(checks.includes(null))return null;
 return {checks,correct:checks.filter(c=>c.ok).length,total:checks.length,result:assisted?{type:'practice'}:{type:'objective',score:Math.round(100*checks.filter(c=>c.ok).length/checks.length)}};
}
export function validOralResult(t,r){
 const item=oralItemFor(t);if(!item||!r)return false;
 if(t.kind==='oral-shadow'||t.kind==='oral-dialogue')return r.type==='practice';
 if(!item.questions?.length)return false;
 if(r.type==='practice')return true; // transcript-assisted listening, explicitly unscored
 return r.type==='objective'&&Array.from({length:item.questions.length+1},(_,n)=>Math.round(n*100/item.questions.length)).includes(r.score);
}
export function oralSummary(state,level=null){
 const keys=new Set(ORAL_TASKS.filter(t=>!level||t.level===level).map(t=>t.key));
 const rows=(state?.attempts||[]).filter(a=>keys.has(a.key)),latest=[...new Map(rows.map(a=>[a.key,a])).values()];
 const scores=latest.filter(a=>a.result.type==='objective');
 return {available:keys.size,observed:latest.length,total:rows.length,objective:scores.length,accuracy:scores.length?Math.round(scores.reduce((n,a)=>n+a.result.score,0)/scores.length):null,practice:latest.filter(a=>a.result.type==='practice').length};
}
export function oralPracticeKey(t){return t?.key||'';}
