import { LEVELS, DURATIONS, SKILLS, DEFAULT_SETTINGS, isFinished } from './adaptive-engine.js';

export function hasLearningActivity(p={}) {
  return Number(p.xp)>0||Number(p.attempted)>0||Number(p.convCount)>0||
    !!p.adaptive?.session||!!p.adaptive?.attempts?.length||!!p.adaptive?.history?.length||
    !!p.assessmentHistory?.length||!!p.diagnostic||
    ['exMastered','exWrong','fndDone','fcStatus','moocDone','moocLessons','dictBest','artRead','upgBest','blufBest','rlDone','rlLongDone'].some(k=>Object.keys(p[k]||{}).length>0)||
    !!p.mockHistory?.length||!!p.pedagogy?.writingHistory?.length;
}
export function normalizeOnboarding(raw,p={}) {
  if(['completed','skipped'].includes(raw?.status))return {status:raw.status};
  return {status:hasLearningActivity(p)?'skipped':'pending'};
}
export function shouldOnboard(p) {
  return p.onboarding?.status==='pending'&&!hasLearningActivity(p);
}
export function onboardingSelection(level,minutes,focus) {
  if(level!=='unknown'&&!LEVELS.includes(level))return null;
  if(!DURATIONS.includes(minutes)||!(focus==='balanced'||Object.hasOwn(SKILLS,focus)))return null;
  return {settings:{minutes,level:level==='unknown'?DEFAULT_SETTINGS.level:level,focus,goal:DEFAULT_SETTINGS.goal},mode:level==='unknown'?'diagnostic':'daily'};
}
export function activeSession(p) {
  const s=p.adaptive?.session;
  return s&&!isFinished(s)?s:null;
}
