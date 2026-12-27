// LexAscend — components/diagnostic.js
import { syncUI } from "../pages/dashboard.js";
import { speakText } from "../services/audio.js";
import { saveState } from "../services/storage.js";
import { appState } from "../state/store.js";
import { $, $$, escHtml, on, setHTML } from "../utils/dom.js";
import { todayKey } from "../utils/format.js";

export function openDiagnostic() {
  appState.diagState = { idx:0, scores:{ Grammaire:0, Vocabulaire:0, Oral:0, Écrit:0 }, qs:[
    { p:'Grammaire', q:'Counsel insisted that the Seller ___ the document.', opts:['sign','signs','signed'], a:0 },
    { p:'Grammaire', q:'We look forward to ___ your comments.', opts:['receiving','receive','received'], a:0 },
    { p:'Vocabulaire', q:'« Un délai de 30 jours » =', opts:['a period of 30 days','a delay of 30 days','an actual 30 days'], a:0 },
    { p:'Vocabulaire', q:'Clause protecting value before closing in locked box:', opts:['anti-leakage','garden leave','discovery'], a:0 },
    { p:'Oral', q:'Écoutez puis choisissez le sens correct :', tts:'Without prejudice discussions will start tomorrow.', opts:['Discussions confidentielles transactionnelles','Audience publique pénale','Rupture immédiate du contrat'], a:0 },
    { p:'Écrit', q:'Quelle ouverture email applique BLUF ?', opts:['In summary, landlord consent is required before closing.','First I will describe the history of our audit.','Hello, we read many PDF files yesterday.'], a:0 }
  ] };
  $('modal-diag')?.classList.remove('hidden'); renderDiag();
}

export function renderDiag() {
  if (!appState.diagState) return;
  if (appState.diagState.idx >= appState.diagState.qs.length) {
    const res = {
      Grammaire: appState.diagState.scores.Grammaire === 2 ? 'B2' : appState.diagState.scores.Grammaire === 1 ? 'B1' : 'A2',
      Vocabulaire: appState.diagState.scores.Vocabulaire === 2 ? 'B2' : appState.diagState.scores.Vocabulaire === 1 ? 'B1' : 'A2',
      Oral: appState.diagState.scores.Oral === 1 ? 'B1+' : 'A2/B1',
      Écrit: appState.diagState.scores.Écrit === 1 ? 'B1+' : 'A2/B1'
    };
    appState.profile.diagnostic = { date:todayKey(), scores:res }; saveState();
    setHTML('diag-body', `<div class="space-y-3"><p class="font-serif text-xl">Votre positionnement initial</p><div class="grid grid-cols-2 gap-2 font-mono text-xs">${Object.entries(res).map(([k,v])=>`<div class="p-3 rounded border border-hairline bg-paper/50 flex justify-between"><span>${k}</span><strong class="text-oxford">${v}</strong></div>`).join('')}</div><button type="button" id="btn-dg-close" class="px-4 py-2 rounded bg-oxford text-white">Enregistrer sur mon tableau</button></div>`);
    on('btn-dg-close', 'click', () => { $('modal-diag')?.classList.add('hidden'); appState.diagState = null; syncUI(); });
    return;
  }
  const q = appState.diagState.qs[appState.diagState.idx];
  setHTML('diag-body', `<div class="space-y-3"><p class="font-mono text-[10px] uppercase text-oxford font-semibold">${q.p} · ${appState.diagState.idx+1}/${appState.diagState.qs.length}</p><p class="font-serif text-lg">${escHtml(q.q)}</p>${q.tts?`<button type="button" id="btn-dg-tts" class="px-3 py-1.5 rounded border border-oxford text-oxford">Écouter l’extrait</button>`:''}<div class="space-y-1.5">${q.opts.map((o,i)=>`<button type="button" data-dgi="${i}" class="btn-dg-opt w-full text-left p-2.5 rounded border border-hairline bg-paper/50 hover:border-oxford">${escHtml(o)}</button>`).join('')}</div></div>`);
  if (q.tts) on('btn-dg-tts', 'click', () => speakText(q.tts));
  $$('.btn-dg-opt', $('diag-body')).forEach(b => on(b, 'click', () => { if (Number(b.dataset.dgi) === q.a) appState.diagState.scores[q.p]++; appState.diagState.idx++; renderDiag(); }));
}
