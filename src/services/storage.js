// LexAscend — services/storage.js
import { STORAGE_KEY } from "../config/settings.js";
import { syncUI } from "../pages/dashboard.js";
import { syncToCloud } from "./firebase.js";
import { normalizeProfile } from "../state/profile.js";
import { appState } from "../state/store.js";
import { setHTML } from "../utils/dom.js";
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

export function saveState(quiet = false, {cloud = true} = {}) {
  if (cloud) appState.profile.updatedAt = Date.now();
  const idx = appState.allProfiles.findIndex(x => x.uid === appState.profile.uid);
  if (idx >= 0) appState.allProfiles[idx] = appState.profile; else appState.allProfiles.unshift(appState.profile);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ profile: appState.profile, visualMode: appState.visualMode, customMoocs: appState.customMoocs, customArticles: appState.customArticles, customExercises: appState.customExercises, customRedlines: appState.customRedlines, customFlashcards: appState.customFlashcards, customDictations: appState.customDictations }));
    setHTML('sync-badge', `<span class="w-1.5 h-1.5 rounded-full bg-oxford inline-block"></span>${appState.cloudReady ? 'Cloud + Local' : 'Local'} · ${new Date().toLocaleTimeString('fr-FR', { hour:'2-digit', minute:'2-digit' })}`);
  } catch {}
  if (cloud && appState.cloudReady && appState.db && appState.auth?.currentUser) syncToCloud();
  if (!quiet) syncUI();
}

export function loadLocalState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (raw?.profile) {
      appState.profile = normalizeProfile(raw.profile);
      appState.visualMode = raw.visualMode || 'photo';
      appState.customMoocs = Array.isArray(raw.customMoocs) ? raw.customMoocs : [];
      appState.customArticles = Array.isArray(raw.customArticles) ? raw.customArticles : [];
      appState.customExercises = Array.isArray(raw.customExercises) ? raw.customExercises : [];
      appState.customRedlines = Array.isArray(raw.customRedlines) ? raw.customRedlines : [];
      appState.customFlashcards = Array.isArray(raw.customFlashcards) ? raw.customFlashcards : [];
      appState.customDictations = Array.isArray(raw.customDictations) ? raw.customDictations : [];
    }
  } catch {}
  checkDailyStreak();
  if (new Date().getHours() >= 22) appState.profile.secretNight = true;
  appState.allProfiles[0] = appState.profile;
}
