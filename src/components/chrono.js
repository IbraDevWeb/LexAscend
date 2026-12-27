// LexAscend — components/chrono.js
import { EXERCISES } from "../data/exercises.js";
import { addXP } from "../services/progression.js";
import { appState } from "../state/store.js";
import { $, $$, escHtml, on, setHTML, setText } from "../utils/dom.js";
import { playChime } from "../utils/feedback.js";

export function openChrono() {
  appState.chronoLeft = 60; appState.chronoScore = 0; appState.chronoIdx = 0; appState.chronoPool = [...EXERCISES].sort(() => Math.random() - 0.5);
  $('modal-chrono')?.classList.remove('hidden'); setText('chrono-timer', '60s');
  clearInterval(appState.chronoTimer); appState.chronoTimer = setInterval(() => { appState.chronoLeft -= 1; setText('chrono-timer', `${appState.chronoLeft}s`); const cb = $('chrono-bar'); if (cb) cb.style.width = `${Math.max(0,(appState.chronoLeft/60)*100)}%`; if (appState.chronoLeft <= 0) finishChrono(); }, 1000);
  renderChronoQ();
}

export function closeChrono() { clearInterval(appState.chronoTimer); appState.chronoTimer = null; $('modal-chrono')?.classList.add('hidden'); }

export function renderChronoQ() {
  const q = appState.chronoPool[appState.chronoIdx % appState.chronoPool.length];
  setHTML('chrono-body', `<p class="font-mono text-[10px] text-oxford font-semibold">Score : ${appState.chronoScore}</p><p class="font-serif text-lg">${escHtml(q.q)}</p><div class="space-y-1.5 text-xs">${q.opts.map((o,i)=>`<button type="button" data-ci="${i}" class="btn-ch-opt w-full text-left p-2.5 rounded border border-hairline bg-paper/50 hover:border-oxford">${escHtml(o)}</button>`).join('')}</div>`);
  $$('.btn-ch-opt', $('chrono-body')).forEach(b => on(b, 'click', () => { if (Number(b.dataset.ci) === q.a) { appState.chronoScore++; playChime('ok'); } else playChime('err'); appState.chronoIdx++; renderChronoQ(); }));
}

export function finishChrono() {
  clearInterval(appState.chronoTimer); appState.chronoTimer = null;
  if (appState.chronoScore > (appState.profile.chronoBest || 0)) appState.profile.chronoBest = appState.chronoScore;
  addXP(appState.chronoScore * 2, 'vocab', { cr: Math.min(25, appState.chronoScore * 2) });
  setHTML('chrono-body', `<div class="text-center py-4 space-y-2"><p class="font-mono text-xs text-gold font-semibold">Temps écoulé</p><p class="font-serif text-4xl">${appState.chronoScore} bonnes réponses</p><p class="text-xs text-muted">Record personnel : ${appState.profile.chronoBest}</p></div>`);
}
