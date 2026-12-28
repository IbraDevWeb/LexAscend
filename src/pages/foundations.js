import { motionValidation } from "../components/motion.js";
// LexAscend — pages/foundations.js
import { FOUNDATIONS } from "../data/foundations.js";
import { feedbackHTML, bindFeedback } from "../components/pedagogical-feedback.js";
import { trackPractice } from "../services/adaptive-tracking.js";
import { addXP } from "../services/progression.js";
import { appState } from "../state/store.js";
import { $, $$, escHtml, on, setHTML, setText } from "../utils/dom.js";
import { playChime } from "../utils/feedback.js";

export function renderFoundation() {
  const list = appState.fndCat === 'ALL' ? FOUNDATIONS : FOUNDATIONS.filter(x => x.cat === appState.fndCat);
  if (appState.fndIdx >= list.length) appState.fndIdx = 0; if (appState.fndIdx < 0) appState.fndIdx = list.length - 1;
  const item = list[appState.fndIdx]; if (!item) return;
  setText('fnd-prog', `${Object.keys(appState.profile.fndDone || {}).length} / ${FOUNDATIONS.length} maîtrisés`);
  const done = !!appState.profile.fndDone[item.id];
  const opts = item.opts.map((o, i) => ({ o, index:i, ok: i === item.a })).sort((a, b) => (item.id + a.o).localeCompare(item.id + b.o));
  setHTML('fnd-card', `
    <div class="flex justify-between items-center pb-2 border-b border-hairline font-mono text-[10px] uppercase"><span class="text-oxford font-semibold">${escHtml(item.cat)} · ${appState.fndIdx+1}/${list.length}</span><span class="${done?'text-oxford':'text-muted'}">${done?'Maîtrisé ✓':'À pratiquer'}</span></div>
    <p class="text-xs px-3 py-2 rounded bg-oxford-pale/40 border border-oxford/25"><strong>Règle :</strong> ${escHtml(item.rule)}</p>
    <p class="font-serif text-xl sm:text-2xl">${escHtml(item.q)}</p>
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">${opts.map(op => `<button type="button" data-fok="${op.ok?1:0}" data-findex="${op.index}" class="btn-fnd-opt p-3 rounded-lg border border-hairline bg-paper/50 hover:border-oxford text-left font-medium">${escHtml(op.o)}</button>`).join('')}</div>
    <div id="fnd-fb" class="hidden p-3 rounded border text-xs"></div>`);
  $$('.btn-fnd-opt').forEach(b => on(b, 'click', () => {
    const ok = b.dataset.fok === '1', fb = $('fnd-fb');
    const selected=Number(b.dataset.findex);
    trackPractice("foundation:"+item.id,{type:"objective",score:ok?100:0,selected});
    if (fb) { fb.classList.remove('hidden'); fb.className = `p-3 rounded border text-xs ${ok?'border-oxford/40 bg-oxford-pale/40':'border-burgundy/40 bg-burgundy-pale/40'}`; fb.innerHTML = `${ok?'<strong>Exact !</strong> ':'<strong>Pas tout à fait.</strong> '}Modèle : <em>« ${escHtml(item.ex)} »</em>${feedbackHTML("foundation:"+item.id,selected,{includeExplanation:false})}`; bindFeedback(fb); motionValidation(fb,ok); }
    if (ok) { if (!appState.profile.fndDone[item.id]) { appState.profile.fndDone[item.id] = true; appState.profile.daily.ex = (appState.profile.daily.ex || 0) + 1; addXP(10, 'grammar', { cr:3 }); } else addXP(2, 'grammar'); playChime('ok'); }
    else playChime('err');
  }));
}
