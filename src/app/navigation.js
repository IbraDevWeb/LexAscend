import { closeMobileMenu,compactLayout } from './mobile-runtime.js';
import {renderLibrary,leaveLibrary} from "../pages/library.js";
import {renderSimulations,leaveSimulations} from "../pages/simulations.js";
import { renderEnglish, leaveEnglish } from "../pages/english.js";
import { motionView } from "../components/motion.js";
// LexAscend — app/navigation.js
import { renderPedagogy, leavePedagogy } from "../pages/pedagogy.js";
import { renderCoach, leaveCoach } from "../pages/coach.js";
import { renderWatch } from '../pages/watch.js';
import { VIEWS } from "../config/settings.js";
import { enterOralLab, leaveOralLab } from "../pages/oral-lab.js";
import { renderChat, renderPartnerBox, renderShadowCard, stopLiveSession } from "../pages/conversation.js";
import { setCultureTab } from "../pages/culture.js";
import { syncUI } from "../pages/dashboard.js";
import { renderDictationList } from "../pages/dictation.js";
import { renderErrorLog } from "../pages/errors.js";
import { renderBluf, renderExercise, renderMatch, renderMockBox, renderRedline, renderUpgrade } from "../pages/exercises.js";
import { renderFlashcard } from "../pages/flashcards.js";
import { renderFoundation } from "../pages/foundations.js";
import { renderDuels, renderLeaderboard, renderNego } from "../pages/leaderboard.js";
import { renderMoocs } from "../pages/moocs.js";
import { renderGrammar, renderLegalDict, renderMarketTable, renderTemplates } from "../pages/reference.js";
import { renderRewards } from "../pages/rewards.js";
import { appState } from "../state/store.js";
import { $, $$, setText } from "../utils/dom.js";

export function switchView(id, {history = true} = {}) {
  if (!VIEWS[id]) return;
  const changed=id!==appState.currentView;
  if (history && id !== appState.currentView) {
    const url = new URL(location.href);
    if (id === 'dashboard') url.searchParams.delete('view'); else url.searchParams.set('view', id);
    url.searchParams.delete('doc');
    window.history.pushState(null, '', url);
  }
  if (appState.currentView==='library' && id!=='library') leaveLibrary();
  if (appState.currentView==='english' && id!=='english') leaveEnglish();
  if (appState.currentView==='coach' && id!=='coach') leaveCoach();
  if (appState.currentView==='pedagogy' && id!=='pedagogy') leavePedagogy();
  if (appState.currentView==='conversation' && id!=='conversation') { leaveOralLab(); if(appState.liveActive)stopLiveSession(); }
  if (appState.currentView==='simulations' && id!=='simulations') leaveSimulations();
  appState.currentView = id;
  $$('.view-section').forEach(s => s.classList.toggle('hidden', s.id !== `view-${id}`));
  $$('.nav-btn').forEach(b => { const a = b.dataset.view === id; b.classList.toggle('is-active', a); b.classList.toggle('text-muted', !a); });
  $$('.mob-btn').forEach(b => { const a = b.dataset.view === id; b.classList.toggle('is-active', a); b.classList.toggle('text-muted', !a); });
  $$('[data-view]').forEach(b => { if (b.matches('.nav-btn,.mob-btn,.mob-drawer-btn')) { if (b.dataset.view===id) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current'); } });
  setText('hdr-view-label', VIEWS[id]);
  const closedMenu=closeMobileMenu({restoreFocus:false});
  if (id === 'pedagogy') renderPedagogy();
  if (id === 'coach') renderCoach();
  if (id === 'watch') renderWatch();
  if (id === 'library') renderLibrary();
  if (id === 'rewards') renderRewards();
  if (id === 'english') renderEnglish();
  if (id === 'simulations') renderSimulations();
  if (id === 'foundations') renderFoundation();
  if (id === 'moocs') renderMoocs();
  if (id === 'culture') setCultureTab(appState.cultTab);
  if (id === 'reference') { renderGrammar(); renderLegalDict(); renderMarketTable(); renderTemplates(); }
  if (id === 'exercises') { renderExercise(); renderRedline(); renderUpgrade(); renderBluf(); renderMatch(); renderMockBox(); }
  if (id === 'flashcards') renderFlashcard();
  if (id === 'dictation') renderDictationList();
  if (id === 'conversation') { renderChat(); renderPartnerBox(); renderShadowCard(); enterOralLab(); }
  if (id === 'errors') renderErrorLog();
  if (id === 'leaderboard') { renderLeaderboard(); renderDuels(); renderNego(); }
  syncUI();
  window.scrollTo({ top:0, behavior:'instant' });
  motionView(id,VIEWS[id],changed);
  const more=$('btn-mob-more');if(more){const active=!$$('#mob-nav .mob-btn').some(b=>b.dataset.view===id);more.classList.toggle('is-current',active);if(active)more.setAttribute('aria-label','Menu — '+VIEWS[id]);else more.setAttribute('aria-label','Menu des sections');}
  if(closedMenu&&compactLayout()){const heading=document.querySelector('#view-'+id+' h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}}
}
