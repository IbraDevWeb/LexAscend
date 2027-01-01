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

export function normalizeProfile(raw) {
  const p = Object.assign(createFreshProfile(raw?.uid || 'local-user'), raw || {});
  ['exMastered','exWrong','rlDone','rlLongDone','commDone','fcStatus','fcSM2','dictBest','dictWeekClaimed','moocDone','moocLessons','artRead','tlStudied','gramDone','fndDone','matchBest','upgBest','blufBest','blufDrafts','badges','badgesClaimed','heatmap','shadowDone','weeklyHist'].forEach(k => { if (!p[k] || typeof p[k] !== 'object') p[k] = {}; });
  if (!Array.isArray(p.ownedThemes) || !p.ownedThemes.includes('oxford')) p.ownedThemes = ['oxford', ...(Array.isArray(p.ownedThemes) ? p.ownedThemes : [])];
  ['ownedTitles','cases','mockHistory','errorLog','partnerHistory','duels'].forEach(k => { if (!Array.isArray(p[k])) p[k] = []; });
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
  Object.entries(p.weeklyHist).forEach(([k, v]) => { const nk = migrateWeekKey(k); migHist[nk] = migHist[nk] ? { ...v, ...migHist[nk] } : v; });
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
