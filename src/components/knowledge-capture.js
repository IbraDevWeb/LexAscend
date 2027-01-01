import {appState} from '../state/store.js';
import {getFlashcards} from '../state/content.js';
import {captureKnowledge,freshKnowledge} from '../services/knowledge.js';
import {saveState} from '../services/storage.js';
import {refreshDueCounters} from '../services/spaced-repetition.js';
import {toast} from '../utils/feedback.js';

export function collect(draft,source){
 const profile=appState.profile;
 profile.knowledge??=freshKnowledge();
 const before=structuredClone(profile.knowledge);
 const r=captureKnowledge(profile.knowledge,getFlashcards(),draft,source);
 if(r.status==='created'||r.status==='linked'){
  if(!saveState(true,{cloud:false})){profile.knowledge=before;return {...r,status:'storage'};}
  refreshDueCounters();
 }
 return r;
}
export const captureMessage=r=>({created:'Fiche ajoutée aux révisions SM-2.',linked:'Source reliée à la fiche existante, échéance conservée.',existing:'Déjà dans vos acquis.',full:'Limite de fiches ou de sources atteinte.',invalid:'Impossible de créer cette fiche.',storage:'Sauvegarde indisponible : fiche non ajoutée.'}[r.status]||'Fiche non ajoutée.');
export function collectWithFeedback(data,button){
 if(!data)return;
 const r=collect(data.draft,data.source);
 const success=['created','linked','existing'].includes(r.status);
 if(button&&success){button.textContent='✓ Dans mes acquis';button.setAttribute('aria-pressed','true');}
 toast(captureMessage(r),success?'ok':'info');return r;
}
