// Local, deterministic guide state. No XP, no CEFR assessment and no cloud writes.
import {GUIDE_QUESTIONS,GUIDE_CHAPTERS} from '../data/guide-content.js';
import {LEVELS,DURATIONS,SKILLS,DEFAULT_SETTINGS,planSession,dayKey,isFinished} from './adaptive-engine.js';

export const GUIDE_VERSION=1;
export const GUIDE_STAGES=['start','placement','result','preferences','tour','finish'];
const validChoice=(q,choice)=>Number.isInteger(choice)&&choice>=-1&&choice<q.choices.length;
const validFocus=x=>x==='balanced'||Object.hasOwn(SKILLS,x);

function reportPrefix(answers){
 const tiers=[];
 for(const level of LEVELS){
  const items=GUIDE_QUESTIONS.filter(q=>q.level===level);
  const responses=answers.filter(a=>items.some(q=>q.id===a.id));
  const correct=responses.filter(a=>items.find(q=>q.id===a.id).correct===a.choice).length;
  if(responses.length)tiers.push({level,correct,answered:responses.length,total:items.length,passed:responses.length===items.length&&correct>=2});
  if(responses.length<items.length)return {complete:false,suggested:null,tiers};
  if(correct<2)return {complete:true,suggested:LEVELS[Math.max(0,LEVELS.indexOf(level)-1)],tiers};
 }
 return {complete:true,suggested:'C1',tiers};
}
export function normalizeGuideAnswers(raw){
 const answers=[];
 if(!Array.isArray(raw))return answers;
 for(const response of raw.slice(0,GUIDE_QUESTIONS.length)){
  if(reportPrefix(answers).complete)break;
  const q=GUIDE_QUESTIONS[answers.length];
  if(!response||response.id!==q.id||!validChoice(q,response.choice))break;
  answers.push({id:q.id,choice:response.choice});
 }
 return answers;
}
export function placementReport(raw){
 const answers=normalizeGuideAnswers(raw);
 return {...reportPrefix(answers),answered:answers.length};
}
export function nextGuideQuestion(raw){
 const answers=normalizeGuideAnswers(raw);
 return reportPrefix(answers).complete?null:GUIDE_QUESTIONS[answers.length]||null;
}
export function addGuideAnswer(raw,id,choice){
 const answers=normalizeGuideAnswers(raw),q=nextGuideQuestion(answers);
 if(!q||q.id!==id||!validChoice(q,choice))return null;
 return [...answers,{id,choice}];
}
export function newGuide(mode='setup'){
 return {version:GUIDE_VERSION,structure:2,status:'draft',mode:mode==='tour'?'tour':'setup',stage:mode==='tour'?'tour':'start',answers:[],reviewing:false,level:null,minutes:20,focus:'balanced',goal:'C1',chapter:0,choices:{}};
}
export function normalizeGuide(raw){
 if(!raw||raw.version!==GUIDE_VERSION)return null;
 const g=newGuide(raw.mode);
 g.status=['draft','completed','skipped'].includes(raw.status)?raw.status:'draft';
 const stages=g.mode==='tour'?['tour','finish']:GUIDE_STAGES;
 g.stage=stages.includes(raw.stage)?raw.stage:g.stage;
 g.answers=g.mode==='setup'?normalizeGuideAnswers(raw.answers):[];
 g.reviewing=g.stage==='placement'&&!!raw.reviewing&&g.answers.length>0;
 g.level=LEVELS.includes(raw.level)?raw.level:null;
 g.minutes=DURATIONS.includes(raw.minutes)?raw.minutes:DEFAULT_SETTINGS.minutes;
 g.focus=validFocus(raw.focus)?raw.focus:DEFAULT_SETTINGS.focus;
 g.goal=LEVELS.includes(raw.goal)&&(!g.level||LEVELS.indexOf(raw.goal)>=LEVELS.indexOf(g.level))?raw.goal:'C1';
 g.chapter=Number.isInteger(raw.chapter)?Math.max(0,Math.min(GUIDE_CHAPTERS.length-1,raw.chapter)):0;
 // Only the tour navigation changed. Preserve placement, preferences and status.
 if(raw.structure!==2&&g.stage==='tour')g.chapter=0;
 for(const chapter of GUIDE_CHAPTERS){
  const selected=raw.structure===2?raw.choices?.[chapter.id]:Object.values(raw.choices||{}).find(v=>chapter.sections.some(s=>s.view===v));
  if(chapter.sections.some(s=>s.view===selected))g.choices[chapter.id]=selected;
 }
 const result=placementReport(g.answers);
 if(g.mode==='setup'){
  if(g.stage==='result'&&!result.complete)g.stage='placement';
  if(g.stage==='placement'&&result.complete&&!g.reviewing){g.stage='result';g.level=g.level||result.suggested;}
  if(g.stage==='result')g.level=g.level||result.suggested;
  if(['preferences','tour','finish'].includes(g.stage)&&!g.level){g.stage='start';g.status='draft';}
 }
 return g;
}
export function normalizePlacementRecord(raw){
 if(!raw||raw.version!==GUIDE_VERSION)return null;
 const answers=normalizeGuideAnswers(raw.answers),report=placementReport(answers);
 if(!report.complete||!LEVELS.includes(raw.chosen))return null;
 return {version:GUIDE_VERSION,answers,chosen:raw.chosen};
}
export function guideSetupSettings(guide){
 const g=normalizeGuide(guide);
 if(!g||g.mode!=='setup'||!g.level)return null;
 return {level:g.level,minutes:g.minutes,focus:g.focus,goal:g.goal};
}
export function guideProgress(g){
 const total=GUIDE_CHAPTERS.length+(g.mode==='tour'?1:3);
 if(g.mode==='tour')return {current:g.stage==='finish'?total:g.chapter+1,total};
 return {current:g.stage==='finish'?total:g.stage==='tour'?g.chapter+3:g.stage==='preferences'?2:1,total};
}
/** A learner explicitly confirms this change. A session already in progress is never replaced. */
export function applyGuideSetup(profile,guide,{start=true,day=dayKey(),watchDesks=[]}={}){
 const settings=guideSetupSettings(guide);
 if(!settings||guide.stage!=='finish'||!profile.adaptive)return {applied:false,session:null};
 const existing=profile.adaptive.session;
 if(existing&&!isFinished(existing))return {applied:false,session:existing};
 profile.adaptive.settings={...settings};
 const session=start?planSession(profile.adaptive,profile,day,'daily',{watchDesks}):null;
 return {applied:true,session};
}
