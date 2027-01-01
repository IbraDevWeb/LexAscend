import { recordLocalSave } from "./sync-status.js";
// LexAscend — services/storage.js
import { STORAGE_KEY } from "../config/settings.js";
import { syncUI } from "../pages/dashboard.js";
import { syncToCloud } from "./firebase.js";
import {stateEnvelope,decodeState,installEnvelope,RECOVERY_KEY,QUARANTINE_KEY} from "../state/serialization.js";
import { appState } from "../state/store.js";
import { $,setText } from "../utils/dom.js";
import { toast } from "../utils/feedback.js";
import { todayKey } from "../utils/format.js";

export function checkDailyStreak() {
  const today = todayKey();
  if (!appState.profile.lastActiveDate) { appState.profile.lastActiveDate = today; return; }
  if (appState.profile.lastActiveDate === today) return;
  const y1 = todayKey(-1), y2 = todayKey(-2);
  if (appState.profile.lastActiveDate === y1) { appState.profile.streak = (appState.profile.streak || 0) + 1; toast(`Série maintenue ! ${appState.profile.streak} jours consécutifs.`, 'ok'); }
  else if (appState.profile.lastActiveDate === y2 && (appState.profile.shields || 0) > 0) { appState.profile.shields -= 1; appState.profile.streak = (appState.profile.streak || 0) + 1; toast(`Bouclier consommé ! Série préservée (${appState.profile.streak} j).`, 'gold'); }
  else { appState.profile.streak = 1; toast('Nouveau départ : série remise à 1 jour.', 'info'); }
  appState.profile.lastActiveDate = today;
  appState.profile.heatmap[today] = (appState.profile.heatmap[today] || 0) + 1;
}

let writesBlocked=false,storageWarning='';
function indexProfile(){
  const idx=appState.allProfiles.findIndex(x=>x.uid===appState.profile.uid);
  if(idx>=0)appState.allProfiles[idx]=appState.profile;else appState.allProfiles.unshift(appState.profile);
}
function notifyCloud(){
  if(appState.cloudReady&&appState.db&&appState.auth?.currentUser)syncToCloud();
}
export const exportStateJSON=()=>JSON.stringify(stateEnvelope(appState,{exportedAt:new Date().toISOString()}),null,2);
export function recoveryJSON(kind='previous'){
  try{return (kind==='unreadable'&&writesBlocked?localStorage.getItem(STORAGE_KEY):null)||localStorage.getItem(kind==='unreadable'?QUARANTINE_KEY:RECOVERY_KEY);}catch{return null;}
}
export function renderStorageRecovery(){
  $('btn-export-recovery')?.classList.toggle('hidden',!recoveryJSON());
  $('btn-export-unreadable')?.classList.toggle('hidden',!recoveryJSON('unreadable'));
  setText('profile-storage-warning',storageWarning);
}
function preserveUnreadable(raw){
  try{
    const previous=localStorage.getItem(QUARANTINE_KEY);
    if(previous!==null&&previous!==raw)return false;
    localStorage.setItem(QUARANTINE_KEY,raw);
    return true;
  }catch{return false;}
}
export function saveState(quiet = false, {cloud = true} = {}) {
  if(cloud)appState.profile.updatedAt=Date.now();
  indexProfile();
  let persisted=false;
  try {
    if(writesBlocked)throw Error('Sauvegarde originale protégée');
    localStorage.setItem(STORAGE_KEY,JSON.stringify(stateEnvelope(appState)));
    recordLocalSave(true);persisted=true;
  } catch {recordLocalSave(false);}
  if(cloud&&persisted)notifyCloud();
  if(!quiet)syncUI();
  return persisted;
}

// The candidate is persisted before replacing mutable application state.
// Keep a recovery copy; quota errors leave the old profile and custom data in
// memory and on disk. A successful import can explicitly replace a damaged save.
export function commitReplacement(data){
  const next={...data,profile:{...data.profile,uid:appState.userId,resetVersion:(appState.profile.resetVersion||0)+1,updatedAt:Date.now()}};
  try{
    const current=localStorage.getItem(STORAGE_KEY);
    if(writesBlocked&&current&&!preserveUnreadable(current))throw Error('Une sauvegarde illisible est protégée. Exportez-la avant toute réinitialisation.');
    // Preserve the actual in-memory state, including recent drafts. For a
    // damaged profile the original is already preserved in QUARANTINE_KEY.
    localStorage.setItem(RECOVERY_KEY,JSON.stringify(stateEnvelope(appState)));
    localStorage.setItem(STORAGE_KEY,JSON.stringify(stateEnvelope(next)));
  }catch(error){
    if(error.name==='QuotaExceededError')throw Error('Stockage insuffisant pour importer sans perdre la copie précédente. Exportez votre progression et libérez de la place.');
    throw error;
  }
  installEnvelope(appState,next);writesBlocked=false;storageWarning='';
  indexProfile();recordLocalSave(true);renderStorageRecovery();
  notifyCloud();
}
export function loadLocalState() {
  let raw=null;
  try {
    raw=localStorage.getItem(STORAGE_KEY);
    if(raw!==null){
      const {data,issues}=decodeState(raw);
      installEnvelope(appState,data);
      if(issues.length){
        writesBlocked=!preserveUnreadable(raw);
        storageWarning=writesBlocked?'Sauvegarde partiellement illisible ; écritures bloquées pour ne pas effacer l’original.':'Sauvegarde partiellement réparée ; l’original est conservé dans le profil.';
        recordLocalSave(false);
      }else recordLocalSave(true);
    }
  }catch{
    writesBlocked=raw!==null&&!preserveUnreadable(raw);
    storageWarning=writesBlocked?'Sauvegarde illisible ; écritures bloquées pour préserver les données.':'Sauvegarde illisible ou inaccessible. Vérifiez la copie de secours dans Profil & Sauvegarde.';
    recordLocalSave(false);
  }
  if(storageWarning)toast(storageWarning,'err');
  checkDailyStreak();
  if(new Date().getHours()>=22)appState.profile.secretNight=true;
  appState.allProfiles[0]=appState.profile;
}
