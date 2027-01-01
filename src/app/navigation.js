import {isView} from './routes.js';
import { syncSpaces } from './spaces.js';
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
import { $$ } from "../utils/dom.js";

// A single lifecycle registry, used on both direct entry and navigation. The
// markup is present for accessibility and stable event binding, but costly
// readers and lists are rendered only when their section is requested.
const enter = {
  pedagogy:renderPedagogy, coach:renderCoach, watch:renderWatch, library:renderLibrary,
  rewards:renderRewards, english:renderEnglish, simulations:renderSimulations,
  foundations:renderFoundation, moocs:renderMoocs, culture:()=>setCultureTab(appState.cultTab),
  reference:()=>{renderGrammar();renderLegalDict();renderMarketTable();renderTemplates();},
  exercises:()=>{renderExercise();renderRedline();renderUpgrade();renderBluf();renderMatch();renderMockBox();},
  flashcards:renderFlashcard, dictation:renderDictationList,
  conversation:()=>{renderChat();renderPartnerBox();renderShadowCard();enterOralLab();},
  errors:renderErrorLog, leaderboard:()=>{renderLeaderboard();renderDuels();renderNego();}
};
const leave = {
  library:leaveLibrary, english:leaveEnglish, coach:leaveCoach, pedagogy:leavePedagogy,
  simulations:leaveSimulations, conversation:()=>{leaveOralLab();if(appState.liveActive)stopLiveSession();}
};
let firstEntry=true;
export function leaveCurrentView(){
  const view=appState.currentView;
  if(Object.hasOwn(leave,view))leave[view]();
}


export function switchView(id, {history = true} = {}) {
  if (!isView(id)) return;
  const previous=appState.currentView,changed=id!==previous;
  if (history && changed) {
    const url = new URL(location.href);
    if (id === 'dashboard') url.searchParams.delete('view'); else url.searchParams.set('view', id);
    url.searchParams.delete('doc');
    window.history.pushState(null, '', url);
  }
  if(changed&&Object.hasOwn(leave,previous))leave[previous]();
  appState.currentView = id;
  $$('.view-section').forEach(s => s.classList.toggle('hidden', s.id !== `view-${id}`));
  syncSpaces(id);
  const closedMenu=closeMobileMenu({restoreFocus:false});
  if(Object.hasOwn(enter,id))enter[id]();
  syncUI();
  window.scrollTo({ top:0, behavior:'instant' });
  motionView(id,VIEWS[id],changed||firstEntry);
  firstEntry=false;
  if(closedMenu&&compactLayout()){const heading=document.querySelector('#view-'+id+' h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}}
}
