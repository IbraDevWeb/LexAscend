import { appState } from '../state/store.js';
import { recordAttempt, taskFor } from './adaptive-engine.js';
import { saveState } from './storage.js';
export function trackPractice(key,result) {
  if(!taskFor(key))return false;
  if(!recordAttempt(appState.profile.adaptive,key,result))return false;
  saveState(true,{cloud:false});return true;
}
