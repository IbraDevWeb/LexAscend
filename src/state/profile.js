import {freshKnowledge,normalizeKnowledge} from '../services/knowledge.js';
import {freshPersonalization,normalizePersonalization} from '../services/personalization.js';
import {freshImmersion,normalizeImmersion} from '../services/immersion-progress.js';
import { freshDocumentLibrary, normalizeDocumentLibrary } from "../services/document-library.js";
import {freshSimulations,normalizeSimulations} from "../services/simulation-engine.js";
import { freshEnglish, normalizeEnglish } from "../services/english-progress.js";
import { freshAcademy, normalizeAcademy } from "../services/academy-progress.js";
import { normalizeOnboarding } from "../services/onboarding.js";
// LexAscend — state/profile.js
import { freshPedagogy, normalizePedagogy } from "../services/writing-lab.js";
import { freshAdaptive, normalizeAdaptive } from "../services/adaptive-engine.js";
import { normalizeHistory } from "../services/assessment.js";
import { BLUF_TASKS, UPGRADES } from "../data/exercises.js";
import { isoWeekKey, migrateWeekKey, todayKey } from "../utils/format.js";

export const createFreshProfile = (uid = 'local-user', keep = null) => ({
  uid, name: keep?.name || 'Élève-Avocat', initials: keep?.initials || 'EA',
  firm: keep?.firm || 'Clifford Chance', cohort: keep?.cohort || 'EFB-2026',
  dailyGoal: keep?.dailyGoal || 100, accent: keep?.accent || 'UK',
  xp: 0, credits: 50, streak: 1, lastActiveDate: todayKey(),
  shields: 1, doubleXpTokens: 1, doubleXpUntil: 0, soundOn: true,
  theme: keep?.theme || 'oxford', ownedThemes: keep?.ownedThemes || ['oxford'],
  title: keep?.title || '', ownedTitles: keep?.ownedTitles || [],
  chestDay: 0, lastChestDate: '', dailyCaseDate: '', heatmap: { [todayKey()]: 1 },
  chronoBest: 0, attempted: 0, correct: 0, convCount: 0,
  exMastered: {}, exWrong: {}, rlDone: {}, rlLongDone: {}, fcStatus: {}, fcSM2: {},
  dictBest: {}, dictWeekClaimed: {}, moocDone: {}, moocLessons: {},
  artRead: {}, tlStudied: {}, commDone: {}, gramDone: {}, fndDone: {},
  matchBest: {}, upgBest: {}, blufBest: {}, blufDrafts: {},
  daily: { date: todayKey(), ex:0, fc:0, study:0, ai:0, claimed:{} },
  weekly: { week: isoWeekKey(), xp:0, qcm:0, dict:0, mooc:0, claimed:{} },
  weeklyHist: {}, studyMinutes: 0,
  badges: { first: true }, badgesClaimed: {}, cases: [],
  mockHistory: [], errorLog: [], diagnostic: null, academy: freshAcademy(), english: freshEnglish(), simulations:freshSimulations(), immersion:freshImmersion(), documentLibrary:freshDocumentLibrary(), adaptive: freshAdaptive(), personalization:freshPersonalization(), knowledge:freshKnowledge(), pedagogy:freshPedagogy(), assessmentHistory: [], assessmentSeen: {}, onboarding:{status:'pending'},
  shadowDone: {}, partnerHistory: [], duels: [],
  secretNight: false, updatedAt: Date.now(), resetVersion: keep?.resetVersion || 0
});

const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const safeObject=value=>record(value)?Object.fromEntries(Object.entries(value).filter(([k])=>!['__proto__','constructor','prototype'].includes(k))):{};
const safeCount=(n,fallback=0)=>Number.isFinite(n)&&n>=0?n:fallback;
export function normalizeProfile(raw) {
  const clean=safeObject(raw),fresh=createFreshProfile(typeof clean.uid==='string'&&clean.uid?clean.uid:'local-user');
  const p={...fresh,...clean};
  // Legacy saves often omit fields. Repair incompatible scalar types without
  // touching valid counters, drafts, due dates or pedagogical observations.
  for(const [key,value] of Object.entries(fresh)){
    if(typeof value==='number')p[key]=safeCount(p[key],value);
    else if(typeof value==='string'&&typeof p[key]!=='string')p[key]=value;
    else if(typeof value==='boolean'&&typeof p[key]!=='boolean')p[key]=value;
  }
  p.chestDay=Math.floor(p.chestDay)%7;
  p.dailyGoal=Math.max(1,p.dailyGoal);
  p.accent=['UK','US','MIX'].includes(p.accent)?p.accent:'UK';
  p.stats=Object.fromEntries(['vocab','grammar','oral','mooc','culture','writing'].map(k=>[k,safeCount(p.stats?.[k])]));
  p.daily={...fresh.daily,...safeObject(p.daily),claimed:safeObject(p.daily?.claimed)};
  p.weekly={...fresh.weekly,...safeObject(p.weekly),claimed:safeObject(p.weekly?.claimed)};
  for(const key of ['ex','fc','study','ai','xp'])p.daily[key]=safeCount(p.daily[key]);
  for(const key of ['xp','qcm','dict','mooc'])p.weekly[key]=safeCount(p.weekly[key]);
  ['exMastered','exWrong','rlDone','rlLongDone','commDone','fcStatus','fcSM2','dictBest','dictWeekClaimed','moocDone','moocLessons','artRead','tlStudied','gramDone','fndDone','matchBest','upgBest','blufBest','blufDrafts','badges','badgesClaimed','heatmap','shadowDone','weeklyHist'].forEach(k => { p[k]=safeObject(p[k]); });
  if (!Array.isArray(p.ownedThemes) || !p.ownedThemes.includes('oxford')) p.ownedThemes = ['oxford', ...(Array.isArray(p.ownedThemes) ? p.ownedThemes : [])];
  ['ownedTitles','cases','mockHistory','errorLog','partnerHistory','duels'].forEach(k => { if (!Array.isArray(p[k])) p[k] = []; });
  for(const key of ['dictBest','matchBest','upgBest','blufBest','heatmap']){
    p[key]=Object.fromEntries(Object.entries(p[key]).filter(([,value])=>Number.isFinite(value)&&value>=0));
  }
  p.blufDrafts=Object.fromEntries(Object.entries(p.blufDrafts).filter(([,value])=>typeof value==='string'));
  p.errorLog=p.errorLog.filter(e=>record(e)&&typeof e.key==='string').map(e=>({...e,type:typeof e.type==='string'?e.type:'autre',title:typeof e.title==='string'?e.title:'',answer:typeof e.answer==='string'?e.answer:'',tip:typeof e.tip==='string'?e.tip:'',count:Math.max(1,safeCount(e.count,1)),ts:safeCount(e.ts),resolved:e.resolved===true}));
  p.mockHistory=p.mockHistory.filter(e=>record(e)&&Number.isFinite(e.score));
  p.partnerHistory=p.partnerHistory.filter(e=>record(e)&&Number.isFinite(e.score));
  p.duels=p.duels.filter(e=>record(e)&&Number.isFinite(e.score)&&Number.isFinite(e.secs));
  // Prevent a corrupt SM-2 record from crashing the revision screen.
  p.fcSM2=Object.fromEntries(Object.entries(p.fcSM2).filter(([,v])=>record(v)).map(([k,v])=>[k,{...v,reps:safeCount(v.reps),interval:safeCount(v.interval),ease:Number.isFinite(v.ease)?Math.max(1.3,Math.min(2.8,v.ease)):2.5,due:typeof v.due==='string'?v.due:''}]));
  p.academy = normalizeAcademy(p.academy);
  p.english = normalizeEnglish(p.english);
  p.simulations = normalizeSimulations(p.simulations);
  p.immersion = normalizeImmersion(p.immersion);
  p.documentLibrary = normalizeDocumentLibrary(p.documentLibrary);
  p.adaptive = normalizeAdaptive(p.adaptive);
  p.personalization = normalizePersonalization(p.personalization);
  p.knowledge = normalizeKnowledge(p.knowledge);
  p.pedagogy = normalizePedagogy(p.pedagogy);
  p.onboarding = normalizeOnboarding(raw?.onboarding,p);
  p.assessmentHistory = normalizeHistory(p.assessmentHistory);
  p.assessmentSeen = Object.fromEntries(["A","B"].map(id=>[id, Math.max(Number.isInteger(p.assessmentSeen?.[id]) && p.assessmentSeen[id]>=0 ? p.assessmentSeen[id] : 0, ...p.assessmentHistory.filter(r=>r.formId===id).map(r=>r.attempt))]));
  // Migrate legacy week keys (2026-W5 -> 2026-W05)
  const migHist = {};
  Object.entries(p.weeklyHist).filter(([,v])=>record(v)).forEach(([k, v]) => { const nk=migrateWeekKey(k),values=Object.fromEntries(Object.entries(v).filter(([,value])=>Number.isFinite(value)&&value>=0)); migHist[nk]=migHist[nk]?{...values,...migHist[nk]}:values; });
  p.weeklyHist = migHist;
  if (p.weekly?.week) p.weekly.week = migrateWeekKey(p.weekly.week);
  // Migrate legacy numeric upgDone / blufDone gracefully if present
  if (typeof p.upgDone === 'number' && p.upgDone > 0 && !Object.keys(p.upgBest).length) {
    for (let i = 0; i < Math.min(p.upgDone, UPGRADES.length); i++) p.upgBest[UPGRADES[i].id] = 75;
  }
  if (typeof p.blufDone === 'number' && p.blufDone > 0 && !Object.keys(p.blufBest).length) {
    for (let i = 0; i < Math.min(p.blufDone, BLUF_TASKS.length); i++) p.blufBest[BLUF_TASKS[i].id] = 75;
  }
  if (!p.daily || p.daily.date !== todayKey()) p.daily = { date: todayKey(), ex:0, fc:0, study:0, ai:0, xp:0, claimed:{} };
  if (!p.weekly || p.weekly.week !== isoWeekKey()) p.weekly = { week: isoWeekKey(), xp:0, qcm:0, dict:0, mooc:0, claimed:{} };
  if (typeof p.studyMinutes !== 'number') p.studyMinutes = 0;
  return p;
}
