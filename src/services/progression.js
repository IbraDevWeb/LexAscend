// LexAscend — services/progression.js
import { CAREER_GRADES, TRAINING_TIERS } from "../data/progression.js";
import { BADGES } from "../data/rewards.js";
import { refreshDueCounters } from "./spaced-repetition.js";
import { saveState } from "./storage.js";
import { appState } from "../state/store.js";
import { playChime, spawnGoldParticles, toast } from "../utils/feedback.js";
import { isoWeekKey, todayKey } from "../utils/format.js";

export const getGrade = (xp = 0) => { let g = CAREER_GRADES[0]; for (const c of CAREER_GRADES) if (xp >= c.xp) g = c; return g; };

export const getNextGrade = (xp = 0) => CAREER_GRADES.find(c => c.xp > xp) || null;

export const getTrainingTier = (p = appState.profile) => {
  let cur = TRAINING_TIERS[0];
  for (const t of TRAINING_TIERS) { if (t.reqs.every(r => r.val(p) >= r.tgt)) cur = t; else break; }
  return cur;
};

export const getNextTrainingTier = (p = appState.profile) => TRAINING_TIERS.find(t => !t.reqs.every(r => r.val(p) >= r.tgt)) || null;

export const ensureStats = () => { if (!appState.profile.stats) appState.profile.stats = { vocab:0, grammar:0, oral:0, mooc:0, culture:0, writing:0 }; };

export function addXP(rawAmt, skill = 'vocab', opts = {}) {
  ensureStats();
  const mult = (!opts.noBoost && (appState.profile.doubleXpUntil || 0) > Date.now()) ? 1.5 : 1;
  const amt = Math.round(rawAmt * mult);
  const oldGrade = getGrade(appState.profile.xp).name, oldTraining = getTrainingTier().lvl;
  appState.profile.xp = (appState.profile.xp || 0) + amt;
  if (opts.cr) appState.profile.credits = (appState.profile.credits || 0) + opts.cr;
  if (appState.profile.stats[skill] !== undefined) appState.profile.stats[skill] += amt;
  const today = todayKey();
  appState.profile.daily = appState.profile.daily?.date === today ? appState.profile.daily : { date:today, ex:0, fc:0, study:0, ai:0, xp:0, claimed:{} };
  appState.profile.daily.xp = (appState.profile.daily.xp || 0) + amt;
  appState.profile.heatmap[today] = (appState.profile.heatmap[today] || 0) + 1;
  const wk = isoWeekKey();
  if (!appState.profile.weekly || appState.profile.weekly.week !== wk) appState.profile.weekly = { week:wk, xp:0, qcm:0, dict:0, mooc:0, claimed:{} };
  appState.profile.weekly.xp = (appState.profile.weekly.xp || 0) + amt;
  if (!appState.profile.weeklyHist[wk]) appState.profile.weeklyHist[wk] = { xp:0, att:0, cor:0, dictSum:0, dictCnt:0, mins:0 };
  appState.profile.weeklyHist[wk].xp = (appState.profile.weeklyHist[wk].xp || 0) + amt;
  checkBadges();
  const newGrade = getGrade(appState.profile.xp).name, newTraining = getTrainingTier().lvl;
  if (newGrade !== oldGrade) { toast(`Promotion ! Nouveau grade : ${newGrade}`, 'gold'); playChime('level'); spawnGoldParticles(14); }
  if (newTraining !== oldTraining) { toast(`Palier d’entraînement atteint : ${newTraining} !`, 'gold'); playChime('level'); spawnGoldParticles(16); }
  saveState();
  return amt;
}

export function checkBadges() {
  BADGES.forEach(b => {
    if (appState.profile.badges[b.id]) return;
    const [cur, tgt] = b.prog(appState.profile);
    if (cur >= tgt) {
      appState.profile.badges[b.id] = true;
      toast(`Sceau débloqué : ${b.name} (+${b.cr} Cr à réclamer)`, 'gold');
      playChime('level'); spawnGoldParticles(8);
    }
  });
}

export function logError({ key, type, title, answer, tip }) {
  const existing = appState.profile.errorLog.find(e => e.key === key);
  if (existing) { existing.count = (existing.count || 1) + 1; existing.resolved = false; existing.ts = Date.now(); existing.answer = answer || existing.answer; existing.tip = tip || existing.tip; }
  else appState.profile.errorLog.unshift({ key, type, title:String(title||'').slice(0,180), answer:String(answer||''), tip:String(tip||''), count:1, resolved:false, ts:Date.now() });
  if (appState.profile.errorLog.length > 200) appState.profile.errorLog = appState.profile.errorLog.slice(0, 200);
  saveState(true); refreshDueCounters();
}

export function resolveError(key) { const e = appState.profile.errorLog.find(x => x.key === key); if (e) { e.resolved = true; refreshDueCounters(); } }
