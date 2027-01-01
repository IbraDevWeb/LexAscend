import {collectWithFeedback} from '../components/knowledge-capture.js';
import {taskCapture} from '../services/knowledge-cards.js';
import {taskFor} from '../services/adaptive-engine.js';
// LexAscend — pages/errors.js
import { renderObservedErrorSummary } from "./pedagogy.js";
import { addCardQuick } from "./culture.js";
import { resolveError } from "../services/progression.js";
import { saveState } from "../services/storage.js";
import { appState } from "../state/store.js";
import { $, $$, escHtml, on, setHTML } from "../utils/dom.js";

export function renderErrorLog() {
  renderObservedErrorSummary();
  const fl = $('err-filter')?.value || 'OPEN';
  const rows = (appState.profile.errorLog || []).filter(e => fl==='ALL' ? true : fl==='OPEN' ? !e.resolved : e.type===fl);
  setHTML('err-list', rows.map(e => `<div class="p-3.5 rounded-lg border ${e.resolved?'border-hairline opacity-60 bg-paper/35':'border-burgundy/30 bg-surface'} space-y-1.5 card-paper">
    <div class="flex justify-between font-mono text-[9.5px] uppercase"><span class="text-burgundy font-semibold">${escHtml(e.type)} · ×${e.count||1}</span><span>${e.resolved?'Résolu ✓':'À revoir'}</span></div>
    <p class="font-serif text-sm font-medium">${escHtml(e.title)}</p>
    ${e.answer?`<p><strong>Attendu :</strong> <span class="text-oxford">${escHtml(e.answer)}</span></p>`:''}
    ${e.tip?`<p class="text-[11px] text-muted">${escHtml(e.tip)}</p>`:''}
    <div class="flex gap-2 pt-1"><button type="button" data-efc="${escHtml(e.key)}" class="btn-err-fc font-mono text-[10px] text-oxford hover:underline">+ Fiche SM-2</button>${!e.resolved?`<button type="button" data-eres="${escHtml(e.key)}" class="btn-err-res font-mono text-[10px] text-muted hover:text-oxford ml-auto">Marquer résolue</button>`:''}</div>
  </div>`).join('') || '<p class="text-xs text-muted col-span-full py-6">Aucune erreur dans ce filtre.</p>');
  $$('.btn-err-fc').forEach(b => on(b, 'click', () => { const e = appState.profile.errorLog.find(x => x.key === b.dataset.efc); if(e){const data=taskCapture(taskFor(e.key));if(data)collectWithFeedback(data,b);else addCardQuick('Carnet erreurs', e.answer || e.title.slice(0,40), e.title.slice(0,80), e.tip || '');} }));
  $$('.btn-err-res').forEach(b => on(b, 'click', () => { resolveError(b.dataset.eres); saveState(); renderErrorLog(); }));
}
