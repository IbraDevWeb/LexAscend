// LexAscend — services/spaced-repetition.js
import { getFlashcards } from "../state/content.js";
import { appState } from "../state/store.js";
import { $, setText } from "../utils/dom.js";
import { todayKey } from "../utils/format.js";

export function getSM2(id) { return appState.profile.fcSM2[id] || { reps:0, interval:0, ease:2.5, due:'' }; }

export function previewSM2(id, rate) {
  const s = getSM2(id);
  if (rate === 'again') return 0;
  if (rate === 'hard') return Math.max(1, Math.floor((s.interval || 1) * 1.2));
  if (s.reps === 0) return 1;
  if (s.reps === 1) return 6;
  return Math.max(2, Math.floor((s.interval || 6) * (s.ease || 2.5)));
}

export function rateSM2(id, rate) {
  const s = { ...getSM2(id) };
  if (rate === 'again') { s.reps = 0; s.interval = 1; s.ease = Math.max(1.3, s.ease - 0.2); s.due = todayKey(0); appState.profile.fcStatus[id] = 'again'; }
  else if (rate === 'hard') { s.interval = Math.max(1, Math.floor((s.interval || 1) * 1.2)); s.ease = Math.max(1.3, s.ease - 0.14); s.reps = Math.max(1, s.reps); s.due = todayKey(s.interval); appState.profile.fcStatus[id] = 'hard'; }
  else { s.interval = previewSM2(id, 'master'); s.reps += 1; s.ease = Math.min(2.8, s.ease + 0.08); s.due = todayKey(s.interval); appState.profile.fcStatus[id] = 'master'; }
  appState.profile.fcSM2[id] = s;
}

export function getDueFlashcards() {
  const today = todayKey();
  return getFlashcards().filter(c => { const s = appState.profile.fcSM2[c.id]; return !s || !s.due || s.due <= today; });
}

export function refreshDueCounters() {
  const due = getDueFlashcards().length;
  setText('side-fc-due', due);
  setText('fc-due-cnt', due);
  setText('dash-fc-due-pill', `${due} fiche${due > 1 ? 's' : ''} due${due > 1 ? 's' : ''}`);
  const openErr = (appState.profile.errorLog || []).filter(e => !e.resolved).length;
  setText('side-err-cnt', openErr);
  const badge=$('side-review-due');
  if(badge){badge.hidden=due===0&&openErr===0;badge.textContent=due+openErr;badge.setAttribute('aria-label',due+' fiches à réviser, '+openErr+' erreurs à retravailler');}
}
