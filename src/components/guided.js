// LexAscend — components/guided.js
import { switchView } from "../app/navigation.js";
import { addXP } from "../services/progression.js";
import { appState } from "../state/store.js";
import { $, escHtml, on, setHTML } from "../utils/dom.js";
import { playChime, spawnGoldParticles } from "../utils/feedback.js";

export function openGuidedSession() {
  appState.guidedState = { step:0, steps:[
    { title:'1/5 · Échauffement Fiches SM-2', desc:'Révisez 3 fiches dues pour réactiver votre mémoire à long terme.', cta:'Ouvrir mes fiches', v:'flashcards' },
    { title:'2/5 · 5 QCM ciblés', desc:'Enchaînez 5 questions en mode « À revoir uniquement ».', cta:'Ouvrir les QCM', v:'exercises' },
    { title:'3/5 · Dictée éclair LCS', desc:'Entraînez votre oreille sur une dictée adaptée.', cta:'Ouvrir les dictées', v:'dictation' },
    { title:'4/5 · Micro-réflexe Socle A2→B1', desc:'Consolidez temps, phrasal verbs ou chiffres.', cta:'Ouvrir le Socle', v:'foundations' },
    { title:'5/5 · Mini-échange oral ou écrit', desc:'Répondez en 3 phrases à Gemini.', cta:'Ouvrir Oral & Gemini', v:'conversation' }
  ] };
  $('modal-guided')?.classList.remove('hidden'); renderGuided();
}

export function renderGuided() {
  if (!appState.guidedState) return;
  if (appState.guidedState.step >= appState.guidedState.steps.length) {
    addXP(40, 'oral', { cr:25 }); playChime('level'); spawnGoldParticles(14);
    setHTML('guided-body', `<div class="text-center space-y-2 py-4"><p class="font-mono text-[10px] text-gold font-semibold">SÉANCE COMPLÉTÉE</p><p class="font-serif text-3xl">Bravo ! +40 XP &amp; +25 Cr</p><button type="button" id="btn-gd-end" class="px-5 py-2 rounded bg-oxford text-white">Fermer</button></div>`);
    on('btn-gd-end', 'click', () => { appState.guidedState = null; $('modal-guided')?.classList.add('hidden'); });
    return;
  }
  const s = appState.guidedState.steps[appState.guidedState.step];
  setHTML('guided-body', `<div class="space-y-3"><div class="h-1.5 rounded bg-paper overflow-hidden"><div class="h-full bg-oxford" style="width:${(appState.guidedState.step/5)*100}%"></div></div><p class="font-serif text-xl font-medium">${escHtml(s.title)}</p><p class="text-muted">${escHtml(s.desc)}</p><div class="flex flex-wrap gap-2 pt-2"><button type="button" id="btn-gd-go" class="px-3.5 py-2 rounded border border-oxford text-oxford">${escHtml(s.cta)}</button><button type="button" id="btn-gd-done" class="px-4 py-2 rounded bg-oxford text-white font-medium">Étape terminée →</button></div></div>`);
  on('btn-gd-go', 'click', () => { $('modal-guided')?.classList.add('hidden'); switchView(s.v); });
  on('btn-gd-done', 'click', () => { appState.guidedState.step += 1; renderGuided(); });
}
