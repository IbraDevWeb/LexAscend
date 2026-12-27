// LexAscend — pages/flashcards.js
import { getSM2, previewSM2, refreshDueCounters } from "../services/spaced-repetition.js";
import { getFlashcards } from "../state/content.js";
import { appState } from "../state/store.js";
import { $, escHtml, setText } from "../utils/dom.js";
import { todayKey } from "../utils/format.js";

export function getFcFiltered() {
  const all = getFlashcards();
  const decks = [...new Set(all.map(c => c.deck))];
  const sel = $('fc-deck');
  if (sel && sel.options.length !== decks.length + 1) sel.innerHTML = `<option value="ALL">Tous decks (${all.length})</option>` + decks.map(d => `<option value="${escHtml(d)}">${escHtml(d)}</option>`).join('');
  if (sel) sel.value = appState.fcDeck;
  const today = todayKey(), dueOnly = !!$('fc-due-only')?.checked;
  let list = all.filter(c => (appState.fcDeck==='ALL'||c.deck===appState.fcDeck) && (!dueOnly || !appState.profile.fcSM2[c.id]?.due || appState.profile.fcSM2[c.id].due <= today));
  if (appState.fcOrder.length) { const pos = new Map(appState.fcOrder.map((id, i) => [id, i])); list = list.sort((a, b) => (pos.get(a.id) ?? 9999) - (pos.get(b.id) ?? 9999)); }
  return list;
}

export function renderFlashcard() {
  const list = getFcFiltered();
  if (!list.length) { setText('fc-counter', '0 / 0'); setText('fc-front-text', 'Aucune fiche due ! Bravo.'); setText('fc-back-text', ''); setText('fc-back-ex', ''); return; }
  if (appState.fcIdx >= list.length) appState.fcIdx = 0; if (appState.fcIdx < 0) appState.fcIdx = list.length - 1;
  const c = list[appState.fcIdx], s = getSM2(c.id);
  appState.fcFlipped = false; $('fc-inner')?.classList.remove('is-flipped');
  setText('fc-counter', `${appState.fcIdx+1} / ${list.length}`);
  setText('fc-meta', s.reps ? `Intervalle : ${s.interval} j · Éch. ${s.due}` : 'Nouvelle fiche');
  setText('fc-ef', `EF ${(s.ease||2.5).toFixed(2)}`);
  setText('fc-front-tag', c.deck);
  setText('fc-front-text', appState.fcReverse ? c.fr : c.en);
  setText('fc-back-text', appState.fcReverse ? c.en : c.fr);
  setText('fc-back-ex', c.ex || '');
  setText('lbl-int-again', 'séance'); setText('lbl-int-hard', `${previewSM2(c.id,'hard')} j`); setText('lbl-int-master', `${previewSM2(c.id,'master')} j`);
  refreshDueCounters();
}
