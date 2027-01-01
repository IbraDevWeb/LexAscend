import {conceptForTask,conceptInfo,personalizationReport} from './personalization.js';
import { IMMERSION_TASKS } from '../data/immersion.js';
import { SIM_TASKS } from "../data/simulations.js";
// Local formative learning planner. Scores are practice evidence, never CEFR certification.
import { TOPICS, TRANSFER_TASKS, topicForTask, READING_FEEDBACK } from '../data/pedagogy.js';
import { A2_VOCABULARY, A2_DICTATIONS } from '../data/adaptive.js';
import { EXERCISES, UPGRADES } from '../data/exercises.js';
import { FOUNDATIONS } from '../data/foundations.js';
import { FLASHCARDS } from '../data/flashcards.js';
import { DICTATIONS } from '../data/dictations.js';
import { ARTICLES } from '../data/culture.js';
import { CURRICULUM_TASKS, domainFor, programPlan, recommendLessons, validArticleId, curriculumPriority } from './unified-curriculum.js';
import { ORAL_TASKS } from "../data/oral-lab.js";
import { validOralResult } from "./oral-learning.js";
import { assessHistory, skillStatus } from './assessment.js';

export const SKILLS = { grammar:'Grammaire', vocabulary:'Vocabulaire', reading:'Compréhension écrite', listening:'Compréhension orale', writing:'Expression écrite', speaking:'Expression orale' };
export const LEVELS = ['A2','B1','B2','C1'];
export const DURATIONS = [10,20,30,45];
export const DEFAULT_SETTINGS = { minutes:20, focus:'balanced', level:'B1', goal:'C1' };
export const TASKS = [
  ...TRANSFER_TASKS,
  ...A2_VOCABULARY.map(x=>({...x,key:'adaptive-vocabulary:'+x.id,skill:'vocabulary',kind:'choice',level:'A2',label:'A2 · vocabulaire de base',minutes:2,explanation:x.exp})),
  ...A2_DICTATIONS.map(x=>({...x,key:'adaptive-dictation:'+x.id,skill:'listening',kind:'dictation',level:'A2',label:'A2 · dictée courte',minutes:3})),
  ...FOUNDATIONS.map(x=>({...x, key:'foundation:'+x.id, skill:'grammar', kind:'choice', level:'A2', label:'Socle A2–B1', minutes:2, explanation:x.ex+' — '+x.rule})),
  ...EXERCISES.map(x=>({...x, key:'qcm:'+x.id, skill:x.cat==='Grammaire avancée'?'grammar':'vocabulary', kind:'choice', level:x.lvl, label:x.lvl, minutes:2, explanation:x.exp})),
  ...FLASHCARDS.map(x=>({...x, key:'flash:'+x.id, skill:'vocabulary', kind:'flash', label:x.deck, minutes:1})),
  ...ARTICLES.map(x=>({...x, key:'reading:'+x.id, ...READING_FEEDBACK[x.id], skill:'reading', kind:'reading', label:'Lecture juridique', minutes:3})),
  ...DICTATIONS.map(x=>({...x, key:'dictation:'+x.id, skill:'listening', kind:'dictation', level:x.lvl, label:x.lvl, minutes:4})),
  ...UPGRADES.map(x=>({...x, key:'writing:'+x.id, skill:'writing', kind:'writing', label:'Reformulation professionnelle', minutes:5})),
  ...[
    ['s1','Explain to a client why a written notice is important under a contract.','State the issue, give a reason and propose a next step.'],
    ['s2','Brief a partner on a delay in completing a transaction.','Give the background, the risk and your recommendation.'],
    ['s3','Explain a confidentiality obligation to a new colleague.','Define the obligation, give an example and mention an exception.'],
    ['s4','A client asks why due diligence is necessary. Give a clear answer.','Explain the purpose, identify a risk and suggest an action.'],
    ['s5','Present two options for resolving a commercial dispute.','Compare the options and make a recommendation.'],
    ['s6','Ask opposing counsel for an extension of a contractual deadline.','Give a reason, propose a date and seek written confirmation.']
  ].map(([id,q,hint])=>({id,key:'speaking:'+id,skill:'speaking',kind:'speaking',label:'Brief oral',minutes:3,q,hint})),
  ...CURRICULUM_TASKS,
  ...ORAL_TASKS,
  ...SIM_TASKS,
  ...IMMERSION_TASKS
];
const PLANNABLE_TASKS=TASKS.filter(t=>!['simulation','immersion'].includes(t.domain));
const byKey = new Map(TASKS.map(x=>[x.key,x]));
export const taskFor = key => byKey.get(key);
export const freshAdaptive = () => ({ settings:{...DEFAULT_SETTINGS}, attempts:[], session:null, history:[], programStart:null });
export function dayKey(date=new Date()) {
  const d=new Date(date); return Number.isNaN(d.getTime())?'':[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
function plusDays(day,n) { const d=new Date(day+'T12:00:00'); d.setDate(d.getDate()+n); return dayKey(d); }
const dateValid = x=>typeof x==='string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && dayKey(new Date(x+'T12:00:00'))===x;
function settingsOf(s={}) { s=s||{}; const level=LEVELS.includes(s.level)?s.level:'B1',goal=LEVELS.includes(s.goal)?s.goal:'C1';return { minutes:DURATIONS.includes(s.minutes)?s.minutes:20, focus:Object.hasOwn(SKILLS,s.focus)?s.focus:'balanced', level, goal:LEVELS[Math.max(LEVELS.indexOf(level),LEVELS.indexOf(goal))] }; }
function validResult(t,r) {
  if(!t||!r)return false;
  if(t.domain==="oral")return validOralResult(t,r);
  if(t.domain==="simulation")return r.type==="practice";
  if(t.domain==="immersion")return r.type==="practice"&&r.score===undefined;
  if(['choice','reading','dictation'].includes(t.kind)) {
    if(r.type!=='objective'||!Number.isInteger(r.score)||r.score<0||r.score>100||(t.kind!=='dictation'&&![0,100].includes(r.score)))return false;
    return r.selected===undefined || (t.kind!=='dictation'&&Number.isInteger(r.selected)&&r.selected>=0&&r.selected<t.opts.length&&(r.selected===t.a?100:0)===r.score);
  }
  if(t.kind==='english')return r.type==='objective'&&[0,100].includes(r.score);
  if(t.kind==='english-writing')return r.type==='practice';
  if(t.kind==='academy')return r.type==='knowledge'&&Number.isInteger(r.selected)&&r.selected>=0&&r.selected<t.opts.length&&r.score===(r.selected===0?100:0);
  if(t.kind==='watch')return r.type==='practice'&&validArticleId(r.articleId,t.desk);
  if(t.kind==='flash') return r.type==='self' && ['again','hard','master'].includes(r.rating);
  if(t.kind==='writing') return r.type==='practice' || (r.type==='ai' && Number.isInteger(r.score)&&r.score>=0&&r.score<=100);
  return t.kind==='speaking' && r.type==='practice';
}
function cleanResult(r) { return ['objective','ai','knowledge'].includes(r.type)?{type:r.type,score:r.score,...(Number.isInteger(r.selected)?{selected:r.selected}:{})}:r.type==='self'?{type:'self',rating:r.rating}:{type:'practice',...(validArticleId(r.articleId)?{articleId:r.articleId}:{})}; }
function cleanSession(s) {
  if(!s||!dateValid(s.day)||!Array.isArray(s.steps)||!s.steps.length||s.steps.length>45||typeof s.id!=='string') return null;
  const keys=new Set();
  const steps=s.steps.map(x=>{
    const t=taskFor(x?.key); if(!t||['simulation','immersion'].includes(t.domain)||keys.has(x.key))return null; keys.add(x.key);
    const status=x.status==='done'&&validResult(t,x.result)?'done':x.status==='skipped'?'skipped':'pending';
    return {key:x.key,reason:['error','due','new','weak','review','diagnostic','practice','transfer'].includes(x.reason)?x.reason:'practice',status,...(status==='done'?{result:cleanResult(x.result)}:{})};
  });
  if(steps.some(x=>!x))return null;
  if(s.mode==='personalized'&&(!conceptInfo(s.concept)||steps.some(x=>conceptForTask(taskFor(x.key))!==s.concept)))return null;
  return {id:s.id.slice(0,100),day:s.day,mode:s.mode==='diagnostic'?'diagnostic':s.mode==='remediation'&&Object.hasOwn(TOPICS,s.topic)?'remediation':s.mode==='personalized'&&conceptInfo(s.concept)?'personalized':'daily',...(s.mode==='personalized'&&conceptInfo(s.concept)?{concept:s.concept}:{}),...(s.mode==='remediation'&&Object.hasOwn(TOPICS,s.topic)?{topic:s.topic}:{}),settings:settingsOf(s.settings),steps,abandoned:!!s.abandoned,...(dateValid(s.closedDay)&&s.closedDay>=s.day&&(s.abandoned||steps.every(x=>x.status!=='pending'))?{closedDay:s.closedDay}:{})};
}
export function normalizeAdaptive(raw) {
  const next=freshAdaptive(); if(!raw||typeof raw!=='object')return next;
  next.settings=settingsOf(raw.settings);
  next.programStart=dateValid(raw.programStart)?raw.programStart:null;
  const seen=new Set();
  next.attempts=(Array.isArray(raw.attempts)?raw.attempts:[]).filter(a=>dateValid(a?.day)&&validResult(taskFor(a.key),a.result)).sort((a,b)=>a.day.localeCompare(b.day)).filter(a=>{const k=a.key+'|'+a.day;if(seen.has(k))return false;seen.add(k);return true;}).slice(-2000).map(a=>({key:a.key,day:a.day,result:cleanResult(a.result)}));
  next.session=cleanSession(raw.session);
  next.history=(Array.isArray(raw.history)?raw.history:[]).map(cleanSession).filter(s=>s&&isFinished(s)).slice(-30);
  return next;
}
// At most one observation per item per local day: a retry cannot erase a first failure.
export function recordAttempt(state,key,result,day=dayKey()) {
  if(!dateValid(day)||!validResult(taskFor(key),result)||state.attempts.some(a=>a.key===key&&a.day===day))return false;
  state.attempts.push({key,day,result:cleanResult(result)}); state.attempts.sort((a,b)=>a.day.localeCompare(b.day)); state.attempts=state.attempts.slice(-2000); return true;
}
export function itemStatus(state,key) {
  const list=state.attempts.filter(a=>a.key===key), last=list.at(-1), t=taskFor(key);
  if(!last)return {attempts:0,last:null,due:null,weak:false};
  const r=last.result;
  if(r.type==='practice')return {attempts:list.length,last,due:['simulation','immersion'].includes(t?.domain)?null:plusDays(last.day,3),weak:false};
  if(r.type==='self') return {attempts:list.length,last,due:plusDays(last.day,r.rating==='again'?1:r.rating==='hard'?2:6),weak:r.rating==='again'};
  const weak=r.score<70;
  let streak=0; for(let i=list.length-1;i>=0;i--) { if(list[i].result.score>=90)streak++;else break; }
  const interval=weak?1:r.score<90?2:[3,7,14,30][Math.min(3,Math.max(0,streak-1))];
  return {attempts:list.length,last,due:plusDays(last.day,interval),weak};
}
export function skillSummary(state,skill) {
  const list=state.attempts.filter(a=>taskFor(a.key)?.skill===skill&&a.result.type!=='knowledge');
  const latest=new Map(); list.forEach(a=>latest.set(a.key,a));
  const recent=[...latest.values()].sort((a,b)=>a.day.localeCompare(b.day)).slice(-12);
  const objective=recent.filter(a=>a.result.type==='objective');
  const ai=recent.filter(a=>a.result.type==='ai');
  return {count:list.length,items:latest.size,scored:objective.length,score:objective.length?Math.round(objective.reduce((n,a)=>n+a.result.score,0)/objective.length):null,aiCount:ai.length,aiScore:ai.length?Math.round(ai.reduce((n,a)=>n+a.result.score,0)/ai.length):null,practiced:recent.filter(a=>a.result.type==='practice').length,self:recent.filter(a=>a.result.type==='self').length};
}
// Difficulty is a selection preference, not a measured level. Only level-tagged objective items count.
export function recommendedLevel(state,skill,base=state.settings.level) {
  const atLevel=level=>{
    const byItem=new Map();
    state.attempts.forEach(a=>{const t=taskFor(a.key);if(t?.skill===skill&&t.level===level&&t.kind!=='oral-pair'&&a.result.type==='objective')byItem.set(a.key,a);});
    const sample=[...byItem.values()].sort((a,b)=>a.day.localeCompare(b.day)).slice(-5);
    return sample.length<3?null:sample.reduce((n,a)=>n+a.result.score,0)/sample.length;
  };
  let idx=Math.max(0,LEVELS.indexOf(base));
  if(atLevel(LEVELS[idx])!==null&&atLevel(LEVELS[idx])<=50)return LEVELS[Math.max(0,idx-1)];
  while(idx<LEVELS.length-1){
    const score=atLevel(LEVELS[idx]); if(score===null||score<80)break;
    const higher=atLevel(LEVELS[idx+1]); if(higher!==null&&higher<=50)break;
    idx++;
  }
  return LEVELS[idx];
}
export const isFinished = s=>!!s&&(s.abandoned||s.steps.every(x=>x.status!=='pending'));
export const isComplete = s=>!!s&&!s.abandoned&&s.steps.every(x=>x.status==='done');
export const currentStep = s=>s&&!s.abandoned?s.steps.find(x=>x.status==='pending'):null;
function legacyError(profile,t) { return t.key.startsWith('qcm:')&&!!profile?.exWrong?.[t.id] || t.kind==='flash'&&profile?.fcStatus?.[t.id]==='again'; }
function statusFor(state,t,profile,day) {
  const s=itemStatus(state,t.key);
  // Flashcards share the existing SM-2 schedule, not a parallel calendar.
  if(t.kind==='flash'&&dateValid(profile?.fcSM2?.[t.id]?.due))s.due=profile.fcSM2[t.id].due;
  if(!s.last&&legacyError(profile,t))s.weak=true;
  const due=!!s.due&&s.due<=day, today=s.last?.day===day;
  return {...s,dueNow:due,today};
}
export function reviewCounts(state,profile={},day=dayKey()) {
  let due=0,errors=0;
  TASKS.forEach(t=>{const s=statusFor(state,t,profile,day);if(s.dueNow&&!s.today)due++;if(s.weak)errors++;});
  return {due,errors};
}
export function reviewSchedule(state,profile={},day=dayKey(),options={}) {
  return PLANNABLE_TASKS.filter(t=>(t.kind!=='watch'||!options.watchDesks||options.watchDesks.includes(t.desk))).map(t=>{
    const s=statusFor(state,t,profile,day);
    return {key:t.key,due:s.due,weak:s.weak,today:s.today,eligible:!s.today&&(s.dueNow||s.weak&&!s.last)};
  }).filter(x=>x.due||x.eligible).sort((a,b)=>Number(b.eligible)-Number(a.eligible)||Number(b.weak)-Number(a.weak)||(a.due||day).localeCompare(b.due||day)||a.key.localeCompare(b.key));
}
export function previewSession(state,profile={},day=dayKey(),mode='daily',options={}) {
  if(state.session&&!isFinished(state.session))return structuredClone(state.session);
  if(!dateValid(day))throw new Error('Invalid day');
  const settings=settingsOf(state.settings);
  const diagnostic=mode==='diagnostic';
  let remaining=diagnostic?12:settings.minutes;
  const skills=Object.keys(SKILLS).filter(k=>diagnostic?['grammar','vocabulary','reading','listening'].includes(k):settings.focus==='balanced'||settings.focus===k);
  // Rotate ties by recent evidence and calendar, not by random generation.
  const dayIndex=Math.floor(Date.parse(day+'T12:00:00Z')/86400000);
  const assessment=assessHistory(profile?.assessmentHistory).latest.filter(Boolean);
  const statuses=new Map(TASKS.map(t=>[t.key,statusFor(state,t,profile,day)]));
  const order=skills.slice().sort((a,b)=>{
    const priority=k=>{const q=skillSummary(state,k); const pending=TASKS.filter(t=>t.skill===k&&statuses.get(t.key).dueNow&&!statuses.get(t.key).today).length;const c1=assessment.some(r=>['below','review'].includes(skillStatus(r,k)))?25:0; return (pending?100:0) + (q.score===null?45:100-q.score) + c1 - Math.min(q.count,30);};
    return priority(b)-priority(a)||((skills.indexOf(a)+dayIndex)%skills.length)-((skills.indexOf(b)+dayIndex)%skills.length);
  });
  const steps=[],used=new Set();
  const balanced=!diagnostic&&settings.focus==='balanced';
  const phase=programPlan({...state,settings},day);
  const targets=Object.fromEntries(skills.map(k=>[k,recommendedLevel(state,k,settings.level)]));
  const targetFor=skill=>balanced?LEVELS[Math.min(LEVELS.indexOf(targets[skill]||settings.level),LEVELS.indexOf(phase.phases[phase.stage].level))]:targets[skill]||settings.level;
  const nextLessons=new Set(recommendLessons(state,profile,day,targetFor('grammar')).map(l=>l.id));
  function saw(t){return !!statuses.get(t.key).last;}
  let anchorLesson=null;
  function pick(skill,domain=null,dueOnly=false,maxCost=remaining) {
    const candidates=PLANNABLE_TASKS.filter(t=>(!t.key.startsWith('transfer:')||saw(t))&&(skill?t.skill===skill:skills.includes(t.skill))&&(!domain||domainFor(t)===domain)&&(!options.watchDesks||t.kind!=='watch'||options.watchDesks.includes(t.desk))&&(!['academy','watch'].includes(t.kind)||balanced)&&(!diagnostic||!t.domain)&&(!t.domain||balanced||(['english','english-writing'].includes(t.kind)||t.domain==='oral')&&saw(t))&&(!balanced||domain||dueOnly||!['academy','watch'].includes(t.kind))&&!used.has(t.key)&&t.minutes<=Math.min(remaining,maxCost)&&(!diagnostic||['choice','reading','dictation'].includes(t.kind))).map(t=>{
      const s=statuses.get(t.key),target=targetFor(t.skill),distance=t.level?Math.abs(LEVELS.indexOf(t.level)-LEVELS.indexOf(target)):0;
      if(dueOnly&&!s.dueNow&&!(s.weak&&!s.last))return null;
      // Do not schedule items before the next review date, or repeat the same item on the same day.
      if(s.today||(!s.dueNow&&s.due&&s.due>day)||(['english','english-writing'].includes(t.kind)||t.domain==='oral')&&!s.last&&t.level!==target)return null;
      const reason=diagnostic?'diagnostic':s.weak?'error':s.dueNow?'due':!s.last?'new':'review';
      const score=(s.weak?180:s.dueNow?115:35)-distance*25+(t.level===target?15:0)+(t.kind==='flash'?0:5)+(t.lessonId&&nextLessons.has(t.lessonId)?10:0)+(t.lessonId&&t.lessonId===anchorLesson?35:0)+curriculumPriority(profile,t);
      return {t,reason,score};
    }).filter(Boolean).sort((a,b)=>b.score-a.score||((TASKS.indexOf(a.t)+dayIndex)%(TASKS.length-IMMERSION_TASKS.length))-((TASKS.indexOf(b.t)+dayIndex)%(TASKS.length-IMMERSION_TASKS.length)));
    const choice=candidates[0]; if(!choice)return false;
    used.add(choice.t.key); remaining-=choice.t.minutes;
    if(choice.t.kind==='english'&&!anchorLesson)anchorLesson=choice.t.lessonId;
    steps.push({key:choice.t.key,reason:choice.reason,status:'pending'});
    return true;
  }
  // One different, not-yet-observed objective item from a documented concept.
  // Do not turn the entire session into remediation or raise the chosen level.
  const personal=diagnostic||profile?.personalization?.enabled===false?[]:personalizationReport(state,PLANNABLE_TASKS,day).priorities;
  function transferCandidate(){
    const budget=Math.min(remaining,Math.floor(settings.minutes*.35),4);
    for(const g of personal){
      if(!skills.includes(g.skill))continue;
      const target=LEVELS.indexOf(settings.level);
      const pool=PLANNABLE_TASKS.filter(t=>conceptForTask(t)===g.id&&!used.has(t.key)&&!saw(t)&&!statuses.get(t.key).weak&&t.minutes<=budget&&(!t.level||LEVELS.indexOf(t.level)<=target&&LEVELS.indexOf(t.level)>=Math.max(0,target-1)));
      const base=LEVELS.indexOf(g.observedLevel||targetFor(g.skill));
      pool.sort((a,b)=>Math.abs(LEVELS.indexOf(a.level||targetFor(g.skill))-base)-Math.abs(LEVELS.indexOf(b.level||targetFor(g.skill))-base)||a.minutes-b.minutes||a.key.localeCompare(b.key));
      if(pool.length)return pool[0];
    }
    return null;
  }
  function reserveTransfer(){
    const t=transferCandidate();if(!t)return;
    used.add(t.key);remaining-=t.minutes;steps.push({key:t.key,reason:'transfer',status:'pending'});
    if(t.kind==='english'&&!anchorLesson)anchorLesson=t.lessonId;
  }
  // Reserve actual cross-section activities instead of a wall of QCMs. Rotate
  // cultural / legal / commercial chapters, with due mistakes taking precedence.
  if(balanced){
    // Give genuinely due observations a reserved place before new work, without
    // letting an old backlog consume the entire session. Retain the mixed route.
    const revisionBudget=Math.floor(settings.minutes*.3);
    if(pick(null,null,true,revisionBudget)&&settings.minutes>=30){const spent=taskFor(steps[0].key).minutes;pick(null,null,true,revisionBudget-spent);}
    reserveTransfer();
    if(!anchorLesson)pick('grammar','english');
    const academyDomains=['mooc','culture','commercial'];
    const due=d=>TASKS.some(t=>domainFor(t)===d&&statuses.get(t.key).dueNow&&!statuses.get(t.key).today&&statuses.get(t.key).weak);
    academyDomains.sort((a,b)=>Number(due(b))-Number(due(a))||((['mooc','culture','commercial'].indexOf(a)+dayIndex)%3)-((['mooc','culture','commercial'].indexOf(b)+dayIndex)%3));
    const short=settings.minutes===10,watchFirst=short&&dayIndex%3===0;
    if(watchFirst&&!steps.some(x=>taskFor(x.key).kind==='watch'))pick('writing','watch');
    if(!watchFirst||!steps.some(x=>domainFor(taskFor(x.key))==='watch'))for(const domain of academyDomains)if(pick('reading',domain))break;
    if(!short&&!steps.some(x=>taskFor(x.key).kind==='watch'))pick('writing','watch');
    if(settings.minutes>=30){for(const domain of academyDomains)if(!steps.some(x=>domainFor(taskFor(x.key))===domain)&&pick('reading',domain))break;pick('writing','english');}
  }
  if(!balanced&&!diagnostic&&transferCandidate()){pick(null,null,true,Math.floor(settings.minutes*.3));reserveTransfer();}
  for(const skill of order)if(!steps.some(x=>taskFor(x.key).skill===skill)){if(!(balanced&&['listening','speaking'].includes(skill)&&pick(skill,'oral')))pick(skill);}
  if(!diagnostic)while(remaining>0 && order.some(k=>TASKS.some(t=>t.skill===k&&t.minutes<=remaining&&!used.has(t.key)))) {
    let found=false; for(const skill of order)if(pick(skill))found=true;
    if(!found)break;
  }
  if(!steps.length)return null;
  return {day,mode:diagnostic?'diagnostic':'daily',settings,steps,abandoned:false};
}
// Preview and launch use the same local selection rules. Reading the preview
// does not create a session, a programme start date or any evidence.
export function planSession(state,profile={},day=dayKey(),mode='daily',options={}) {
  if(state.session&&!isFinished(state.session))return state.session;
  const plan=previewSession(state,profile,day,mode,options);
  if(!plan)return null;
  const session={...plan,id:day+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)};
  state.settings=plan.settings;
  if(plan.mode==='daily'&&!state.programStart)state.programStart=day;
  state.session=session;return session;
}
// Targeted remediation uses new transfer exercises as well as due observed items.
export function planRemediation(state,topic,profile={},day=dayKey()) {
  if(!Object.hasOwn(TOPICS,topic)||!dateValid(day))return null;
  if(state.session&&!isFinished(state.session))return state.session;
  let remaining=10;const steps=[];
  const candidates=TASKS.filter(t=>!t.domain&&topicForTask(t)===topic).map(t=>{
    const s=statusFor(state,t,profile,day);
    if(s.today||s.due&&s.due>day)return null;
    const target=recommendedLevel(state,t.skill);
    const distance=t.level?Math.abs(LEVELS.indexOf(t.level)-LEVELS.indexOf(target)):0;
    return {t,s,rank:(s.weak?200:s.dueNow?120:t.key.startsWith('transfer:')&&!s.last?70:35)-distance*12};
  }).filter(Boolean).sort((a,b)=>b.rank-a.rank||a.t.key.localeCompare(b.t.key));
  for(const {t,s} of candidates){if(t.minutes>remaining)continue;steps.push({key:t.key,reason:s.weak?'error':s.dueNow?'due':s.last?'review':'new',status:'pending'});remaining-=t.minutes;if(remaining<=0)break;}
  if(!steps.length)return null;
  const session={id:day+'-topic-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),day,mode:'remediation',topic,settings:{...settingsOf(state.settings),focus:'balanced',minutes:10},steps,abandoned:false};
  state.session=session;return session;
}
// A short, explicit concept-only session. The user can preview before launch.
// New related items are distinct from the original failure; existing items are
// only eligible at their real date. No selection mutates observations or settings.
export function previewTargetedSession(state,concept,profile={},day=dayKey()){
  const info=conceptInfo(concept);
  if(!info||!dateValid(day)||state.session&&!isFinished(state.session))return null;
  const evidence=personalizationReport(state,PLANNABLE_TASKS,day).groups.find(g=>g.id===concept);
  if(!evidence||evidence.status==='observed')return null;
  const target=LEVELS.indexOf(evidence.observedLevel||state.settings.level);
  const items=PLANNABLE_TASKS.filter(t=>conceptForTask(t)===concept).map(t=>({t,s:statusFor(state,t,profile,day)}))
    .filter(({s})=>!s.today&&(!s.due||s.due<=day))
    .sort((a,b)=>Math.abs(LEVELS.indexOf(a.t.level||state.settings.level)-target)-Math.abs(LEVELS.indexOf(b.t.level||state.settings.level)-target)||a.t.minutes-b.t.minutes||a.t.key.localeCompare(b.t.key));
  // Focus the repair on the observed difficulty rather than introducing a
  // harder unrelated tier; old due items remain eligible.
  const old=items.filter(x=>x.s.last).sort((a,b)=>Number(b.s.weak)-Number(a.s.weak)||a.s.due?.localeCompare(b.s.due||day)||0);
  const fresh=items.filter(x=>!x.s.last&&!x.s.weak&&(!x.t.level||LEVELS.indexOf(x.t.level)<=target&&LEVELS.indexOf(x.t.level)>=Math.max(0,target-1)));
  const steps=[],used=new Set();let remaining=10;
  const add=({t,s})=>{if(used.has(t.key)||t.minutes>remaining)return false;used.add(t.key);remaining-=t.minutes;steps.push({key:t.key,status:'pending',reason:s.last?(s.weak?'error':'due'):'transfer'});return true;};
  // Leave room for one new item whenever a pair fits.
  const pair=old.find(o=>fresh.some(f=>f.t.minutes+o.t.minutes<=remaining));
  if(pair){add(pair);const f=fresh.find(x=>x.t.minutes<=remaining);if(f)add(f);}
  else if(fresh.length)add(fresh[0]);else if(old.length)add(old[0]);
  for(const x of [...old,...fresh])add(x);
  if(!steps.length)return null;
  return {day,mode:'personalized',concept,settings:{...settingsOf(state.settings),focus:info.skill,minutes:10},steps,abandoned:false};
}
export function planTargetedSession(state,concept,profile={},day=dayKey()){
  if(state.session&&!isFinished(state.session))return state.session;
  const plan=previewTargetedSession(state,concept,profile,day);if(!plan)return null;
  const session={...plan,id:day+'-focus-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)};
  state.session=session;return session;
}
function archive(state,s,day=dayKey()) { if(isFinished(s)&&!state.history.some(h=>h.id===s.id)){if(dateValid(day)&&day>=s.day)s.closedDay=day;state.history=[...state.history,structuredClone(s)].slice(-30);} }
export function finishStep(state,sessionId,key,result,day=dayKey()) {
  const s=state.session, step=currentStep(s);
  if(!s||s.id!==sessionId||step?.key!==key||!dateValid(day)||!validResult(taskFor(key),result))return false;
  step.status='done';step.result=cleanResult(result);recordAttempt(state,key,result,day);archive(state,s,day);return true;
}
export function skipStep(state,sessionId,key,day=dayKey()) {
  const s=state.session,step=currentStep(s);if(!s||s.id!==sessionId||step?.key!==key)return false;
  step.status='skipped';archive(state,s,day);return true;
}
export function abandonSession(state,day=dayKey()) {
  if(!state.session||isFinished(state.session))return false;
  state.session.abandoned=true;archive(state,state.session,day);return true;
}
