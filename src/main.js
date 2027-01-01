import { initSpaces } from './app/spaces.js';
import { initViewport,initMobileRuntime } from './app/mobile-runtime.js';
import { bindLibraryLinks,focusDocument } from "./pages/library.js";
import { initMotion } from "./components/motion.js";
// LexAscend — main.js
import { bindHome } from "./pages/home.js";
import { bindEvents } from "./app/events.js";
import { switchView } from "./app/navigation.js";
import {readRoute} from "./app/routes.js";
import { initWatch } from "./pages/watch.js";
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

// Initialise the actual requested view, not all seventeen inactive modules.
function enterLocation(){
  const {view,documentId}=readRoute(window.location.search);
  if(view==='library')focusDocument(documentId);
  switchView(view,{history:false});
}
initWatch();
enterLocation();
initCloud();
registerPWA();
window.addEventListener('popstate',enterLocation);

setInterval(trackStudyMinute, 60000);

setInterval(() => { if ((appState.profile.doubleXpUntil||0) > Date.now()) setText('hdr-focus-pill', `×1.5 · ${fmtTime(Math.ceil((appState.profile.doubleXpUntil-Date.now())/1000))}`); else $('hdr-focus-pill')?.classList.add('hidden'); }, 1000);
