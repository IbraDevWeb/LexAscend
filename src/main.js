import { initSpaces } from './app/spaces.js';
import { initViewport,initMobileRuntime } from './app/mobile-runtime.js';
import { bindLibraryLinks,focusDocument } from "./pages/library.js";
import { initMotion, motionView } from "./components/motion.js";
// LexAscend — main.js
import { bindHome } from "./pages/home.js";
import { bindEvents } from "./app/events.js";
import { switchView } from "./app/navigation.js";
import { VIEWS } from "./config/settings.js";
import { renderChat, renderPartnerBox, renderShadowCard } from "./pages/conversation.js";
import { renderArticle, renderCommercial, renderTimeline } from "./pages/culture.js";
import { initWatch } from "./pages/watch.js";
import { syncUI } from "./pages/dashboard.js";
import { renderDictationList } from "./pages/dictation.js";
import { renderErrorLog } from "./pages/errors.js";
import { renderBluf, renderExercise, renderMatch, renderMockBox, renderRedline, renderUpgrade } from "./pages/exercises.js";
import { renderFlashcard } from "./pages/flashcards.js";
import { renderFoundation } from "./pages/foundations.js";
import { renderDuels, renderLeaderboard, renderNego } from "./pages/leaderboard.js";
import { renderMoocs } from "./pages/moocs.js";
import { renderGrammar, renderLegalDict, renderMarketTable, renderTemplates } from "./pages/reference.js";
import { initCloud } from "./services/firebase.js";
import { registerPWA } from "./services/pwa.js";
import { loadLocalState } from "./services/storage.js";
import { trackStudyMinute } from "./services/study-time.js";
import { initAppearance } from "./services/theme.js";
import { bindGuide } from './components/guide.js';
import { appState } from "./state/store.js";
import { $, setText } from "./utils/dom.js";
import { fmtTime } from "./utils/format.js";

initViewport();
loadLocalState();

initAppearance();

initSpaces();
bindEvents();
initMobileRuntime();
bindLibraryLinks();
bindHome();
bindGuide();
initMotion();

renderFoundation();

renderMoocs();

renderArticle();

renderTimeline();

renderCommercial();

renderGrammar();

renderLegalDict();

renderMarketTable();

renderTemplates();

renderExercise();

renderRedline();

renderUpgrade();

renderBluf();

renderMatch();

renderMockBox();

renderFlashcard();

renderDictationList();

renderChat();

renderPartnerBox();

renderShadowCard();

renderErrorLog();

renderLeaderboard();

renderDuels();

renderNego();

syncUI();
motionView("dashboard", VIEWS.dashboard);

initWatch();

initCloud();

registerPWA();

try { const params=new URLSearchParams(window.location.search),uv=params.get('view'); if(uv==='library')focusDocument(params.get('doc')); if (uv && VIEWS[uv]) switchView(uv, {history:false}); } catch {}

window.addEventListener('popstate', () => { const params=new URLSearchParams(location.search),view=params.get('view'); if(view==='library')focusDocument(params.get('doc')); switchView(VIEWS[view] ? view : 'dashboard', {history:false}); });

setInterval(trackStudyMinute, 60000);

setInterval(() => { if ((appState.profile.doubleXpUntil||0) > Date.now()) setText('hdr-focus-pill', `×1.5 · ${fmtTime(Math.ceil((appState.profile.doubleXpUntil-Date.now())/1000))}`); else $('hdr-focus-pill')?.classList.add('hidden'); }, 1000);
