import {isOffline} from './connectivity.js';
import { setCloudSyncStatus } from "./sync-status.js";
let syncVersion=0,waitingReconnect=false;
// LexAscend — services/firebase.js
import { FIREBASE_CFG_STORAGE } from "../config/settings.js";
import { syncUI } from "../pages/dashboard.js";
import { applyTheme } from "./theme.js";
import { normalizeProfile } from "../state/profile.js";
import { appState } from "../state/store.js";

export async function syncToCloud() {
  if (!appState.db || !appState.auth?.currentUser) return;
  const version=++syncVersion;
  if(isOffline()){waitingReconnect=true;setCloudSyncStatus('offline');return;}
  waitingReconnect=false;
  setCloudSyncStatus('pending');
  try {
    const uid = appState.auth.currentUser.uid;
    appState.userId = uid;
    appState.profile.uid = uid;
    const { doc, setDoc } = await import('https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js');
    const appId = typeof __app_id !== 'undefined' ? __app_id : 'lexascend';
    // Language evaluation is private to the local profile/export, not the public duo collection.
    const { blufDrafts, assessmentHistory, assessmentSeen, adaptive, pedagogy, onboarding, academy, english, immersion, personalization, knowledge, simulations, documentLibrary, ...sharedProfile } = appState.profile;
    await setDoc(doc(appState.db, 'artifacts', appId, 'public', 'data', 'profiles', uid), JSON.parse(JSON.stringify(sharedProfile)));
    if(version===syncVersion)setCloudSyncStatus('synced');
  } catch {if(version===syncVersion)setCloudSyncStatus('error');}
}

export const getCustomFirebaseCfg = () => { try { return (localStorage.getItem(FIREBASE_CFG_STORAGE) || '').trim(); } catch { return ''; } };

export async function initCloud() {
  try {
    const rawCfg = (typeof __firebase_config !== 'undefined' && __firebase_config) ? __firebase_config : getCustomFirebaseCfg();
    if (!rawCfg) return;
    if(isOffline()){setCloudSyncStatus('offline');window.addEventListener('online',()=>initCloud(),{once:true});return;}
    setCloudSyncStatus('pending');
    const cfg = typeof rawCfg === 'string' ? JSON.parse(rawCfg) : rawCfg;
    if (!cfg || !cfg.apiKey || !cfg.projectId){setCloudSyncStatus('error');return;}
    const { initializeApp } = await import('https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js');
    const { getAuth, signInAnonymously, signInWithCustomToken } = await import('https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js');
    const { getFirestore, collection, onSnapshot } = await import('https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js');
    const app = initializeApp(cfg);
    appState.auth = getAuth(app); appState.db = getFirestore(app);
    if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) await signInWithCustomToken(appState.auth, __initial_auth_token);
    else await signInAnonymously(appState.auth);
    appState.userId = appState.auth.currentUser?.uid || appState.userId; appState.profile.uid = appState.userId; appState.cloudReady = true;
    const appId = typeof __app_id !== 'undefined' ? __app_id : 'lexascend';
    onSnapshot(collection(appState.db, 'artifacts', appId, 'public', 'data', 'profiles'), (snap) => {
      const remote = [];
      snap.forEach(d => remote.push(normalizeProfile(d.data())));
      const mine = remote.find(r => r.uid === appState.userId);
      if (mine) {
        const rvLocal = appState.profile.resetVersion || 0, rvRem = mine.resetVersion || 0;
        if (rvRem > rvLocal || (rvRem === rvLocal && (mine.updatedAt || 0) > (appState.profile.updatedAt || 0))) {
          appState.profile = { ...mine, blufDrafts:rvRem>rvLocal?{}:appState.profile.blufDrafts, immersion:rvRem>rvLocal?normalizeProfile({}).immersion:appState.profile.immersion, personalization:rvRem>rvLocal?normalizeProfile({}).personalization:appState.profile.personalization, knowledge:rvRem>rvLocal?normalizeProfile({}).knowledge:appState.profile.knowledge, documentLibrary:rvRem>rvLocal?normalizeProfile({}).documentLibrary:appState.profile.documentLibrary, simulations:rvRem>rvLocal?normalizeProfile({}).simulations:appState.profile.simulations, english:rvRem>rvLocal?normalizeProfile({}).english:appState.profile.english, academy:rvRem>rvLocal?normalizeProfile({}).academy:appState.profile.academy, assessmentHistory:appState.profile.assessmentHistory, assessmentSeen:appState.profile.assessmentSeen, adaptive:rvRem>rvLocal?normalizeProfile({}).adaptive:appState.profile.adaptive, pedagogy:rvRem>rvLocal?normalizeProfile({}).pedagogy:appState.profile.pedagogy, onboarding:rvRem>rvLocal?normalizeProfile({}).onboarding:appState.profile.onboarding }; applyTheme(appState.profile.theme);
        }
      }
      appState.allProfiles = [appState.profile, ...remote.filter(r => r.uid !== appState.userId)];
      syncUI();
    }, () => { appState.cloudReady = false; ++syncVersion;setCloudSyncStatus('error'); });
    syncToCloud();
  } catch { appState.cloudReady = false;setCloudSyncStatus('error'); }
}

if(typeof window!=='undefined'){
  window.addEventListener('offline',()=>{if(appState.cloudReady){++syncVersion;waitingReconnect=true;setCloudSyncStatus('offline');}});
  window.addEventListener('online',()=>{if(waitingReconnect&&appState.cloudReady)syncToCloud();});
}
