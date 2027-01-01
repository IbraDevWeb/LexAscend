import {IMMERSION_SCENES,IMMERSION_MODES,immersionKey} from '../data/immersion.js';
export const freshImmersion=()=>({records:{}});
const freshRecord=()=>({path:null,step:0,assisted:0});
export function normalizeImmersion(raw){
 const result=freshImmersion();
 for(const s of IMMERSION_SCENES)for(const mode of IMMERSION_MODES){
  const key=immersionKey(s.id,mode),v=raw?.records?.[key];
  if(!v||![0,1,null].includes(v.path)||!Number.isInteger(v.step)||v.step<0||v.step>3||v.step>0&&v.path===null)continue;
  result.records[key]={path:v.path,step:v.step,assisted:Number.isInteger(v.assisted)?Math.min(v.step,Math.max(0,v.assisted)):0};
 }
 return result;
}
const keyFor=(id,mode)=>IMMERSION_SCENES.some(s=>s.id===id)&&IMMERSION_MODES.includes(mode)?immersionKey(id,mode):null;
export function immersionRecord(state,id,mode){return state?.records?.[immersionKey(id,mode)]||freshRecord();}
export function chooseImmersionRoute(state,id,mode,path){
 const key=keyFor(id,mode),r=immersionRecord(state,id,mode);
 if(!key||![0,1].includes(path)||r.step!==0)return false;
 state.records[key]={...r,path};return true;
}
export function advanceImmersion(state,id,mode,expectedStep,{assisted=false}={}){
 const key=keyFor(id,mode),r=immersionRecord(state,id,mode);
 if(!key||r.path===null||r.step!==expectedStep||r.step>=3)return false;
 state.records[key]={...r,step:r.step+1,assisted:r.assisted+Number(Boolean(assisted)&&mode==='speaking')};return true;
}
export function resetImmersion(state,id,mode){const key=keyFor(id,mode);if(!key)return false;delete state.records[key];return true;}
export function adequateImmersionReply(text,level){
 const words=String(text||'').trim().match(/[\p{L}]+(?:['’-][\p{L}]+)*/gu)||[];
 const min={A2:3,B1:5,B2:8,C1:10}[level]||5;return words.length>=min&&new Set(words.map(w=>w.toLowerCase())).size>=Math.min(3,min);
}
export function recommendImmersion(state,level){
 const list=IMMERSION_SCENES.filter(s=>s.level===level);
 return list.find(s=>IMMERSION_MODES.some(m=>{const r=immersionRecord(state,s.id,m);return r.path!==null&&r.step<3;}))||list.find(s=>IMMERSION_MODES.some(m=>immersionRecord(state,s.id,m).step<3))||list[0]||IMMERSION_SCENES[0];
}
