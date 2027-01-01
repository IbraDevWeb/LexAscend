// LexAscend — pages/dictation.js
import { playTTSParts, stopAllAudio } from "../services/audio.js";
import { getDictations } from "../state/content.js";
import { appState } from "../state/store.js";
import { $, $$, escHtml, on, setHTML, setText, setVal } from "../utils/dom.js";
import { toast } from "../utils/feedback.js";
import { fmtTime } from "../utils/format.js";

export function renderDictationList() {
  const lvl = $('dict-lvl-filter')?.value || 'ALL', list = getDictations().filter(d => lvl==='ALL'||d.lvl===lvl);
  const doneCnt = Object.values(appState.profile.dictBest || {}).filter(v => v >= 70).length;
  setText('dict-done-cnt', `${doneCnt}/${getDictations().length}`);
  setHTML('dict-list', list.map(d => { const b = appState.profile.dictBest[d.id]; return `<button type="button" data-did="${escHtml(d.id)}" class="w-full text-left p-2.5 rounded-md border ${d.id===appState.dictActiveId?'border-oxford/45 bg-oxford-pale/40':'border-transparent hover:bg-paper'} text-xs"><div class="flex justify-between font-mono text-[9.5px] uppercase text-muted"><span>${escHtml(d.lvl)} · ${escHtml(d.cat)}</span><span class="${b>=70?'text-oxford font-semibold':''}">${b!==undefined?`${b}%`:'—'}</span></div><p class="font-serif text-sm font-medium mt-0.5">${escHtml(d.title)}</p></button>`; }).join(''));
  $$('[data-did]').forEach(b => on(b, 'click', () => loadDict(b.dataset.did)));
  loadDict(appState.dictActiveId, true);
}

export function loadDict(id, soft = false) {
  const d = getDictations().find(x => x.id === id) || getDictations()[0]; if (!d) return;
  if(!soft)stopAllAudio();
  if (!soft && appState.dictAudio) { try { appState.dictAudio.pause(); } catch {} appState.dictAudio = null; }
  clearInterval(appState.dictProgressTimer); appState.dictActiveId = d.id;
  setText('dict-meta', `${d.lvl} · ${d.cat}`); setText('dict-title', d.title);
  if (!soft) { appState.adaptiveDictListened=null; appState.adaptiveDictRevealed=null; setVal('dict-input', ''); $('dict-result')?.classList.add('hidden'); setText('dict-status', 'Prêt à la lecture'); setText('dict-time', '0:00 / 0:00'); const pf = $('dict-prog-fill'); if (pf) pf.style.width = '0%'; }
  $$('[data-did]').forEach(b => { const a = b.dataset.did === d.id; b.classList.toggle('border-oxford/45', a); b.classList.toggle('bg-oxford-pale/40', a); });
}

export async function playDictation(speed = 1) {
  const d = getDictations().find(x => x.id === appState.dictActiveId); if (!d) return;
  appState.dictSpeed = speed; stopAllAudio(); appState.dictAudio=null;
  const token=appState.ttsSeqId,ctl=new AbortController();appState.ttsAbort=ctl;
  const live=()=>token===appState.ttsSeqId&&appState.dictActiveId===d.id;
  const update=msg=>{if(live())setText('dict-status',msg);};
  let waiting=false;
  const progress=e=>{if(waiting&&live()){const {message,percent}=e.detail;update(message+(percent===null?'':` ${percent} %`));}};
  window.addEventListener('lex-kokoro-status',progress);
  try {
    const ok=await playTTSParts(d.text,null,{rate:speed,signal:ctl.signal,
      onBuffering:(i,total)=>{waiting=true;clearInterval(appState.dictProgressTimer);appState.dictAudio=null;update(i?`Préparation de la suite · ${i+1}/${total}`:'Préparation de la voix…');},
      onAudio:(a,i,total)=>{
        if(!live())return;waiting=false;appState.dictAudio=a;appState.dictLastText=d.text;
        const part=total>1?` · Partie ${i+1}/${total}`:'';update(`Lecture ${speed}×${part}`);setText('btn-dict-pause','Pause');
        a.onloadedmetadata=()=>{if(live())setText('dict-time',`0:00 / ${fmtTime(a.duration)}${part}`);};
        clearInterval(appState.dictProgressTimer);appState.dictProgressTimer=setInterval(()=>{
          if(!live()||appState.dictAudio!==a)return;const duration=a.duration||1,pf=$('dict-prog-fill');if(pf)pf.style.width=`${Math.min(100,a.currentTime/duration*100)}%`;setText('dict-time',`${fmtTime(a.currentTime)} / ${fmtTime(duration)}${part}`);
        },120);
      }
    });
    if(ok&&live()){appState.adaptiveDictListened=d.id;update('Terminé');const pf=$('dict-prog-fill');if(pf)pf.style.width='100%';}
  }catch(e){if(e.name!=='AbortError'&&live()){update('Audio indisponible');toast(e.message,'err');}}
  finally{window.removeEventListener('lex-kokoro-status',progress);if(live())clearInterval(appState.dictProgressTimer);if(appState.ttsAbort===ctl)appState.ttsAbort=null;}
}
