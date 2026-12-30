// LexAscend — services/study-time.js
import { saveState } from "./storage.js";
import { appState } from "../state/store.js";
import { isoWeekKey } from "../utils/format.js";

export function trackStudyMinute() {
  if (document.hidden || document.body.classList.contains('lex-guide-open') || (Date.now() - appState.lastActivityTs) > 180000) return;
  appState.profile.studyMinutes = (appState.profile.studyMinutes || 0) + 1;
  const wk = isoWeekKey();
  if (!appState.profile.weeklyHist[wk]) appState.profile.weeklyHist[wk] = { xp:0, att:0, cor:0, dictSum:0, dictCnt:0, mins:0 };
  appState.profile.weeklyHist[wk].mins = (appState.profile.weeklyHist[wk].mins || 0) + 1;
  saveState(true);
}
