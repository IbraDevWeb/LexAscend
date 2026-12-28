import { COURSES, courseKind } from '../data/academy.js';
export const freshAcademy=()=>({version:1,courses:{}});
const blank=()=>({position:0,answers:{},firstAnswers:{},order:[],notes:'',draft:''});
export const isPermutation=(order,n)=>Array.isArray(order)&&order.length===n&&new Set(order).size===n&&order.every(v=>Number.isInteger(v)&&v>=0&&v<n);
export const sortedSequence=(order,n)=>isPermutation(order,n)&&order.every((v,i)=>v===i);
export function normalizeAcademy(raw){
 const state=freshAcademy();
 for(const c of COURSES){
  const r=raw?.courses?.[c.id]; if(!r||typeof r!=='object')continue;
  const p=blank();
  p.position=Number.isInteger(r.position)?Math.min(c.chapters.length,Math.max(0,r.position)):0;
  c.chapters.forEach((l,i)=>l.questions.forEach((q,j)=>{
   const key=i+':'+j;
   for(const kind of ['answers','firstAnswers']){
    const v=r[kind]?.[key]; if(Number.isInteger(v)&&v>=0&&v<q.options.length)p[kind][key]=v;
   }
  }));
  if(isPermutation(r.order,c.sequence.length))p.order=[...r.order];
  p.notes=typeof r.notes==='string'?r.notes.slice(0,4000):'';
  p.draft=typeof r.draft==='string'?r.draft.slice(0,4000):'';
  state.courses[c.id]=p;
 }
 return state;
}
export const readCourse=(state,c)=>state?.courses?.[c.id]||blank();
export function editCourse(state,c){return state.courses[c.id]??=blank();}
export const chapterPassed=(state,c,i)=>!!c.chapters[i]&&c.chapters[i].questions.every((q,j)=>readCourse(state,c).answers[i+':'+j]===0);
export function courseProgress(state,c){
 const saved=readCourse(state,c),done=c.chapters.filter((_,i)=>chapterPassed(state,c,i)).length;
 const ordered=sortedSequence(saved.order,c.sequence.length);
 return {done,total:c.chapters.length,ordered,complete:done===c.chapters.length&&ordered,started:!!state?.courses?.[c.id]};
}
export function answerQuestion(state,c,i,j,choice){
 const q=c.chapters[i]?.questions[j];
 if(!q||!Number.isInteger(choice)||choice<0||choice>=q.options.length)return false;
 const p=editCourse(state,c),key=i+':'+j;
 if(p.answers[key]===0)return false;
 p.firstAnswers[key]??=choice;p.answers[key]=choice;return true;
}
export function checkSequence(state,c,order){
 if(!isPermutation(order,c.sequence.length))return false;
 const p=editCourse(state,c);if(sortedSequence(p.order,c.sequence.length))return true;
 p.order=[...order];return sortedSequence(order,c.sequence.length);
}
export function optionOrder(c,i,j){
 const q=c.chapters[i].questions[j],a=q.options.map((_,k)=>k);
 // Stable presentation, with varied correct-option positions.
 const shift=(Array.from(c.id).reduce((sum,ch)=>sum+ch.charCodeAt(0),0)+i*2+j)%a.length;
 return [...a.slice(shift),...a.slice(0,shift)];
}
export function legacyRead(profile,c){
 return courseKind(c)==='mooc'?!!profile.moocDone?.[c.id]:courseKind(c)==='commercial'?!!profile.commDone?.[c.id]:!!profile.artRead?.[c.id];
}

// Legacy reward flags remain monotonic. Completing a new world course does not
// inflate the legacy eight-essay or C1 metrics. Return rewards for the UI to grant.
export function claimAcademyRewards(profile,c){
 const kind=courseKind(c),state=profile.academy,rewards=[];
 if(kind==='mooc'){
  c.chapters.forEach((_,i)=>{
   const key=c.id+':'+i;
   if(chapterPassed(state,c,i)&&!profile.moocLessons[key]){
    profile.moocLessons[key]=true;profile.daily.study=(profile.daily.study||0)+1;
    rewards.push({xp:10,skill:'mooc',cr:4});
   }
  });
  if(courseProgress(state,c).complete&&!profile.moocDone[c.id]){
   profile.moocDone[c.id]=true;profile.weekly.mooc=(profile.weekly.mooc||0)+1;
   rewards.push({xp:35,skill:'mooc',cr:15});
  }
 }else if(courseProgress(state,c).complete){
  if(kind==='commercial'&&!profile.commDone[c.id]){
   profile.commDone[c.id]=true;profile.daily.study=(profile.daily.study||0)+1;
   rewards.push({xp:12,skill:'culture',cr:6});
  }else if(c.id.startsWith('art')&&!profile.artRead[c.id]){
   profile.artRead[c.id]=true;profile.daily.study=(profile.daily.study||0)+1;
   rewards.push({xp:15,skill:'culture',cr:5});
  }
 }
 return rewards;
}
