import { readAudioPreferences } from '../services/kokoro-policy.js';
import { FORMS, RUBRICS } from '../data/assessment.js';
import { assessHistory, createSession, nextForm, recordFromSession, SKILLS, skillStatus, wordCount } from '../services/assessment.js';
import { gradeAssessment } from '../services/assessment-rating.js';
import { prepareClip } from '../services/assessment-audio.js';
import { fetchTTSUrl, stopAllAudio } from '../services/audio.js';
import { getApiKey } from '../services/gemini.js';
import { saveState } from '../services/storage.js';
import { appState } from '../state/store.js';
import { $, $$, escHtml, on, setHTML, setText } from '../utils/dom.js';

const h=escHtml;
const primary='px-4 py-2.5 rounded-md bg-oxford text-white font-medium disabled:opacity-40 disabled:cursor-not-allowed';
const secondary='px-3 py-2 rounded-md border border-hairline bg-paper hover:border-oxford disabled:opacity-40 disabled:cursor-not-allowed';
const state=()=>appState.diagState;
const active=s=>state()===s&&!$('modal-diag')?.classList.contains('hidden');
const statusNames={met:'Critère atteint',below:'À renforcer',missing:'Non évalué',review:'Avis divergents'};
const colors={met:'text-oxford bg-oxford-pale',below:'text-burgundy bg-burgundy-pale',missing:'text-muted bg-paper',review:'text-gold bg-gold-pale'};
const btn=(id,label,style=primary,disabled=false)=>`<button id="${id}" type="button" class="${style}" ${disabled?'disabled':''}>${h(label)}</button>`;
const statusPill=status=>`<span class="rounded px-2 py-1 text-[10px] font-mono ${colors[status]}">${statusNames[status]}</span>`;
const consent=(id,description)=>`<label class="flex items-start gap-2 text-sm"><input type="checkbox" id="${id}" class="mt-1 accent-oxford"><span>${h(description)}</span></label>`;
const notice=(text)=>`<p class="p-3 rounded border border-hairline bg-paper/60 text-xs leading-relaxed">${h(text)}</p>`;
function show(body){setHTML('diag-body',body);const panel=$('diag-panel');if(panel)panel.scrollTop=0;}
function currentMessage(text){setText('dg-message',text);}
function release(s){
  if(!s)return;
  s.controller?.abort();
  if(s.listeningAudio){s.listeningAudio.pause();s.listeningAudio=null;}
  if(s.utterance)window.speechSynthesis?.cancel();
  if(s.capture){clearInterval(s.capture.interval);clearTimeout(s.capture.timer);s.capture.cancelled=true;
    if(s.capture.recorder?.state==='recording')try{s.capture.recorder.stop();}catch{}
    s.capture.stream?.getTracks().forEach(t=>t.stop());}
  for(const clip of s.clips||[])if(clip?.url)URL.revokeObjectURL(clip.url);
}
export function closeDiagnostic(force=false){
  const s=state();
  if(s&&s.form&&!s.result&&!force&&!window.confirm('Quitter ce sujet ? Les réponses et enregistrements non terminés seront perdus. Le sujet restera considéré comme déjà vu.'))return false;
  release(s);appState.diagState=null;$('modal-diag')?.classList.add('hidden');return true;
}
export function openDiagnostic(){
  release(state());appState.diagState=null;stopAllAudio();
  $('modal-diag')?.classList.remove('hidden');renderIntro();
}
function renderIntro(){
  const p=appState.profile,summary=assessHistory(p.assessmentHistory);
  const preferred=nextForm(p.assessmentHistory,p.assessmentSeen);
  show(`<div class="space-y-4">
    <div><p class="font-mono text-[10px] text-oxford uppercase">Évaluation formative · anglais professionnel et général</p>
    <h3 class="font-serif text-2xl mt-1">Objectif C1 : mesurer les compétences</h3>
    <p class="mt-2 text-sm leading-relaxed">Deux sujets distincts, chacun couvrant les quatre compétences. Les XP, badges et exercices habituels ne déterminent plus votre niveau.</p></div>
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">${SKILLS.map(([key,label],i)=>`<div class="border border-hairline rounded-lg p-2.5 bg-paper/50"><p class="text-xs font-medium">${label}</p><p class="font-mono text-[10px] text-muted mt-1">${['10 questions','10 questions','220–300 mots','2 prises audio'][i]}</p></div>`).join('')}</div>
    ${notice('Conditions conseillées : environ 45–60 min par sujet, sans traducteur, IA, notes ni aide extérieure. Deux écoutes maximum par extrait ; corrigé uniquement à la fin. Les voix de synthèse ne remplacent pas des échanges authentiques.')}
    ${FORMS.map(f=>{const r=summary.latest.find(x=>x?.formId===f.id),seen=p.assessmentSeen?.[f.id]||0;return `<button type="button" data-form="${f.id}" class="w-full text-left flex justify-between items-center gap-2 p-3 rounded-lg border ${f.id===preferred.id?'border-oxford bg-oxford-pale/30':'border-hairline bg-paper/50'} hover:border-oxford"><span><strong>${h(f.name)}</strong><span class="block text-[11px] text-muted mt-1">${seen?`Déjà présenté ${seen} fois · entraînement si reprise`:'Sujet encore inédit'}${r?' · bilan enregistré':''}</span></span><span class="text-oxford font-medium">Commencer →</span></button>`}).join('')}
    ${notice(getApiKey()?'Clé Gemini détectée. Les productions peuvent être soumises, avec votre accord, à deux corrections IA selon une grille fixe. Chaque correction peut consommer votre quota.':'Sans clé Gemini : lecture évaluée, écoute possible avec Kokoro ou une voix anglaise locale, productions non évaluées (aucune note de secours).')}
    <div class="p-3 rounded-lg border border-hairline"><p class="text-xs text-muted">Dernier bilan</p><p class="font-serif text-xl">${h(summary.label)}</p><p class="text-xs mt-1 text-muted">Seuils internes provisoires ; aucune certification CECRL. Les sujets sont publics et le test n’est pas surveillé.</p></div>
    <p class="text-[11px] text-muted">Les scores résumés sont enregistrés localement et inclus dans votre export JSON ; ils ne sont pas envoyés au classement Firebase. Les brouillons et fichiers audio de ce test ne sont pas sauvegardés dans LexAscend. N’utilisez pas de données réelles ou confidentielles. <a class="underline" target="_blank" rel="noopener noreferrer" href="https://www.coe.int/fr/web/common-european-framework-reference-languages/table-1-cefr-3.3-common-reference-levels-global-scale">Référentiel CECRL</a>.</p></div>`);
  $$('[data-form]',$('diag-body')).forEach(b=>on(b,'click',()=>startForm(b.dataset.form)));
}
function startForm(id){
  const f=FORMS.find(x=>x.id===id);if(!f)return;
  const p=appState.profile;p.assessmentSeen=p.assessmentSeen||{};
  const last=Math.max(0,...(p.assessmentHistory||[]).filter(r=>r.formId===id).map(r=>r.attempt||0));
  const attempt=Math.max(p.assessmentSeen[id]||0,last)+1;p.assessmentSeen[id]=attempt;saveState(true);
  appState.diagState=createSession(f,attempt);renderDiag();
}
const progress=s=>`<div class="space-y-1"><div class="flex justify-between font-mono text-[10px] text-muted"><span>Sujet ${s.form.id} · partie ${Math.min(6,s.stage+1)}/6</span><span>${Math.min(100,Math.round(s.stage/6*100))}%</span></div><div class="h-1.5 bg-paper rounded-full overflow-hidden"><div class="h-full bg-oxford" style="width:${Math.min(100,s.stage/6*100)}%"></div></div></div>`;
export function renderDiag(){
  const s=state();if(!s?.form)return renderIntro();
  if(s.stage<4)return renderReception(s);
  if(s.stage===4)return renderWriting(s);
  if(s.stage===5)return renderSpeaking(s);
  return renderResult(s);
}
function advance(s){if(!active(s))return;s.stage++;renderDiag();}
function blockComplete(s,b){return b.questions.every(q=>q.options.includes(s.answers[q.id]))&&(b.kind!=='listening'||(s.heard[b.id]||0)>0);}
function renderReception(s){
  const b=s.blocks[s.stage],isAudio=b.kind==='listening',heard=s.heard[b.id]||0;
  show(`<div class="space-y-4">${progress(s)}
    <div><p class="font-mono uppercase text-[10px] text-oxford">${isAudio?'Compréhension orale':'Compréhension écrite'} · ${s.stage%2+1}/2</p><h3 class="font-serif text-2xl">${h(b.title)}</h3></div>
    ${isAudio?`<div class="rounded-lg border border-hairline p-3 bg-paper/60 space-y-2"><p class="text-sm">Écoutez le document avant de répondre. Les questions peuvent être lues avant l’écoute.</p><div class="flex flex-wrap gap-2 items-center">${btn('dg-play',heard?'Réécouter':'Écouter l’extrait',primary,heard>=2)}<span class="text-xs text-muted" id="dg-listen-count">${heard}/2 écoute(s) terminée(s)</span></div><p id="dg-audio-status" aria-live="polite" class="text-xs text-muted">${heard?'Extrait écouté · voix de synthèse':'Voix anglaise du navigateur si disponible, sinon Gemini (clé requise).'}</p></div>`:`<div class="bg-paper/70 border border-hairline rounded-lg p-4 text-sm leading-relaxed whitespace-pre-wrap">${h(b.text)}</div>`}
    <div class="space-y-4">${b.questions.map((q,i)=>`<fieldset class="space-y-2"><legend class="text-sm font-medium">${i+1}. ${h(q.q)}</legend>${q.options.map((o,j)=>`<label class="flex items-start gap-2 border border-hairline rounded p-2.5 hover:border-oxford bg-surface cursor-pointer text-sm"><input type="radio" name="dg-${q.id}" value="${j}" data-qid="${q.id}" class="mt-1 accent-oxford" ${s.answers[q.id]===o?'checked':''} ${isAudio&&!heard?'disabled':''}><span>${h(o)}</span></label>`).join('')}</fieldset>`).join('')}</div>
    <p id="dg-message" aria-live="polite" class="text-burgundy text-xs"></p>
    <div class="flex flex-wrap justify-between gap-2">${isAudio?btn('dg-skip','Audio indisponible — passer',secondary):'<span></span>'}${btn('dg-next','Valider cette partie →',primary,!blockComplete(s,b))}</div></div>`);
  $$('[data-qid]',$('diag-body')).forEach(el=>on(el,'change',()=>{const q=b.questions.find(q=>q.id===el.dataset.qid);if(q)s.answers[q.id]=q.options[Number(el.value)];$('dg-next').disabled=!blockComplete(s,b);}));
  on('dg-next','click',()=>{if(blockComplete(s,b)&&!s.listeningAudio&&!s.utterance)advance(s);});
  on('dg-skip','click',()=>{if(s.audioBusy)return;delete s.heard[b.id];b.questions.forEach(q=>delete s.answers[q.id]);advance(s);});
  on('dg-play','click',()=>playPassage(s,b));
}
async function playPassage(s,b){
  if(!active(s)||s.audioBusy||(s.heard[b.id]||0)>=2)return;
  s.audioBusy=true;$('dg-play').disabled=true;$('dg-skip').disabled=true;$('dg-next').disabled=true;
  const panel=$('diag-panel'),top=panel?.scrollTop||0;
  let source='';const ctl=new AbortController();s.controller=ctl;
  try{
    const synth=window.speechSynthesis;
    const voice=synth?.getVoices().filter(v=>/^en(?:[-_]|$)/i.test(v.lang)).sort((a,b)=>Number(b.localService)-Number(a.localService)||Number(b.lang==='en-GB')-Number(a.lang==='en-GB'))[0];
    setText('dg-audio-status','Lecture en cours…');
    if(readAudioPreferences().engine==='gemini'&&voice&&window.SpeechSynthesisUtterance){
      source='voix locale';await new Promise((resolve,reject)=>{
        const u=new SpeechSynthesisUtterance(b.text);s.utterance=u;u.voice=voice;u.lang=voice.lang;u.rate=1;
        const timer=setTimeout(()=>{synth.cancel();reject(new Error('Délai de lecture dépassé.'));},180000);
        const finish=fn=>{clearTimeout(timer);s.utterance=null;ctl.signal.removeEventListener('abort',cancel);fn();};
        const cancel=()=>{synth.cancel();finish(()=>reject(new Error('Lecture interrompue.')));};
        u.onend=()=>finish(resolve);u.onerror=()=>finish(()=>reject(new Error('Voix du navigateur indisponible.')));
        ctl.signal.addEventListener('abort',cancel,{once:true});synth.speak(u);
      });
    }else{
      if(readAudioPreferences().engine==='gemini'&&!getApiKey())throw new Error('Aucune voix anglaise disponible ; choisissez Kokoro dans le profil ou passez cette partie.');
      source=readAudioPreferences().engine==='kokoro'?'Kokoro local':'Gemini TTS';
      const url=await fetchTTSUrl(b.text,s.form.id==='A'?'Aoede':'Kore',ctl.signal);
      if(!active(s))return;
      await new Promise((resolve,reject)=>{
        const a=new Audio(url);s.listeningAudio=a;
        const timer=setTimeout(()=>{a.pause();reject(new Error('Délai audio dépassé.'));},180000);
        const finish=fn=>{clearTimeout(timer);s.listeningAudio=null;ctl.signal.removeEventListener('abort',cancel);fn();};
        const cancel=()=>{a.pause();finish(()=>reject(new Error('Lecture interrompue.')));};
        a.onended=()=>finish(resolve);a.onerror=()=>finish(()=>reject(new Error('Lecture audio impossible.')));
        ctl.signal.addEventListener('abort',cancel,{once:true});a.play().catch(()=>finish(()=>reject(new Error('Lecture audio impossible.'))));
      });
    }
    if(!active(s))return;
    s.heard[b.id]=(s.heard[b.id]||0)+1;s.audioSources[b.id]=source;s.audioBusy=false;renderReception(s);if(panel)panel.scrollTop=top;
    setText('dg-audio-status',`Écoute terminée · ${source}.`);
  }catch(e){if(active(s)){s.audioBusy=false;$('dg-play').disabled=(s.heard[b.id]||0)>=2;$('dg-skip').disabled=false;$('dg-next').disabled=!blockComplete(s,b);setText('dg-audio-status',e.message||'Audio indisponible.');}}
  finally{s.audioBusy=false;if(s.controller===ctl)s.controller=null;s.utterance=null;s.listeningAudio=null;}
}
function ratingDetails(kind,value){
  if(!value)return notice('Non évalué. Aucune note de substitution.');
  return `<div class="space-y-2">${value.disagreement.length?notice('Les deux corrections divergent sur un ou plusieurs critères. Une relecture humaine est nécessaire ; la compétence n’est pas validée.'):''}
    ${RUBRICS[kind].map(([key,label])=>{const d=value.details?.find(x=>x.key===key);return `<div class="rounded border border-hairline p-3 bg-paper/45"><div class="flex justify-between items-start gap-2"><strong>${h(label)}</strong><span class="font-mono">${value.scores[key]}/4</span></div>${d?`<p class="mt-1 text-xs">${h(d.first.feedback)}</p><p class="italic text-xs text-muted mt-1">« ${h(d.first.evidence)} »</p><p class="mt-1 text-[11px] text-muted">Deuxième lecture : ${d.second.score}/4 — ${h(d.second.feedback)}</p>`:''}</div>`;}).join('')}</div>`;
}
const ratingNote='Barème local : 0 = aucune preuve ; 1 = limité ; 2 = proche de B2 ; 3 = compatible avec le descripteur C1 ; 4 = C1 solide sur le critère. Minimum des deux corrections retenu. Chaque critère doit atteindre 3/4 sans divergence significative.';
function renderWriting(s){
  const t=s.form.writing,graded=Boolean(s.writing);
  show(`<div class="space-y-4">${progress(s)}<p class="font-mono uppercase text-[10px] text-oxford">Expression écrite · environ 25 min</p><h3 class="font-serif text-2xl">${h(t.title)}</h3><div class="bg-paper/70 border border-hairline rounded-lg p-4 text-sm leading-relaxed">${h(t.prompt)}</div>
    ${graded?`${notice(ratingNote)}${ratingDetails('writing',s.writing)}${btn('dg-next','Continuer vers l’oral →')}`:`<label for="dg-writing" class="block text-xs font-medium">Votre production en anglais</label><textarea id="dg-writing" rows="11" maxlength="4000" class="w-full p-3 border border-hairline rounded bg-surface text-ink text-sm" spellcheck="false" autocorrect="off" autocomplete="off" placeholder="Write your response in English…">${h(s.draft)}</textarea><p id="dg-words" class="font-mono text-xs text-muted">${wordCount(s.draft)} mots · objectif 220–300 (180–360 acceptés pour correction)</p>
    ${notice(ratingNote)}
    ${getApiKey()?consent('dg-consent','J’autorise l’envoi de cette production fictive à Google Gemini pour deux corrections automatisées. Aucun texte intégral n’est conservé dans le bilan.'):notice('Clé Gemini absente. La rédaction ne peut pas être notée. Vous pouvez passer cette compétence.')}
    <p id="dg-message" aria-live="polite" class="text-burgundy text-xs"></p><div class="flex flex-wrap justify-between gap-2">${btn('dg-skip','Passer — non évalué',secondary)}${btn('dg-grade','Envoyer pour deux corrections',primary,true)}</div>`}</div>`);
  if(graded){on('dg-next','click',()=>advance(s));return;}
  function check(){const n=wordCount(s.draft);setText('dg-words',`${n} mots · objectif 220–300 (180–360 acceptés pour correction)`);$('dg-grade').disabled=!(n>=180&&n<=360&&getApiKey()&&$('dg-consent')?.checked)||s.busy;}
  on('dg-writing','input',e=>{s.draft=e.target.value;check();});on('dg-consent','change',check);
  on('dg-skip','click',()=>{if(!s.busy)advance(s);});
  on('dg-grade','click',()=>runGrade(s,'writing',t,s.draft));
}
async function runGrade(s,kind,task,submission){
  if(!active(s)||s.busy||!getApiKey()||!$('dg-consent')?.checked)return;
  if(kind==='writing'&&(wordCount(submission)<180||wordCount(submission)>360))return;
  if(kind==='speaking'&&submission.length!==2)return;
  s.busy=true;const ctl=new AbortController();s.controller=ctl;
  $('dg-grade').disabled=true;$('dg-skip').disabled=true;
  if($('dg-writing'))$('dg-writing').readOnly=true;
  $('dg-consent').disabled=true;currentMessage('Deux corrections en cours… Cela peut prendre une minute.');
  const timer=setTimeout(()=>ctl.abort(),120000);
  try{
    const value=await gradeAssessment(kind,task,submission,ctl.signal);
    if(!active(s))return;
    s[kind]=value;s.busy=false;renderDiag();
  }catch(e){
    if(!active(s))return;
    s.busy=false;$('dg-grade').disabled=false;$('dg-skip').disabled=false;$('dg-consent').disabled=false;
    if($('dg-writing'))$('dg-writing').readOnly=false;
    currentMessage(`Aucune note attribuée : ${e.name==='AbortError'?'délai dépassé':e.message||'correction indisponible'}. Réessayez ou passez cette compétence.`);
  }finally{clearTimeout(timer);s.busy=false;if(s.controller===ctl)s.controller=null;}
}
function renderSpeaking(s){
  const t=s.form.speaking,graded=Boolean(s.speaking),index=s.clipIndex||0,clip=s.clips[index],done=index>=2;
  const bounds=index===0?[35,150]:[15,100];
  show(`<div class="space-y-4">${progress(s)}<p class="font-mono uppercase text-[10px] text-oxford">Expression orale · prise de parole + objection</p><h3 class="font-serif text-2xl">${h(t.title)}</h3>
  ${graded?`${notice(ratingNote)}${ratingDetails('speaking',s.speaking)}${btn('dg-next','Voir le bilan →')}`:(done?`<div class="p-4 border border-oxford/40 rounded-lg bg-oxford-pale/30"><strong>Deux réponses audio prêtes</strong><p class="text-xs mt-1">Prise de parole : ${Math.round(s.clips[0].duration)} s · réponse à l’objection : ${Math.round(s.clips[1].duration)} s.</p></div>${notice(ratingNote)}${consent('dg-consent','J’autorise l’envoi des deux enregistrements audio à Google Gemini pour deux corrections. Les fichiers ne sont pas enregistrés dans mon profil.')}`:`<div class="bg-paper/70 border border-hairline rounded-lg p-4 text-sm leading-relaxed space-y-2"><p class="font-mono text-[10px] uppercase">${index===0?'1. Prise de parole':'2. Objection révélée après la prise de parole'}</p><p>${h(index===0?t.prompt:t.followup)}</p></div>
  ${notice('Parlez en anglais sans lire un script. La réponse à l’objection est une simulation différée, pas un entretien en temps réel. Vous pouvez utiliser le micro ou importer un enregistrement de votre propre réponse.')}
  ${getApiKey()?`<div class="space-y-2 border border-hairline bg-paper/45 p-3 rounded-lg"><p class="text-xs text-muted">Durée acceptée : ${bounds[0]}–${bounds[1]} secondes.</p><div class="flex flex-wrap gap-2 items-center">${btn('dg-record',clip?'Réenregistrer':'Enregistrer au micro')}${btn('dg-stop','Arrêter',secondary,true)}<span class="font-mono text-xs text-muted" id="dg-rec-time"></span></div><label class="block text-xs">Importer WAV, MP3 ou autre audio décodable<input id="dg-upload" type="file" accept="audio/*,.wav,.mp3,.m4a,.webm" class="block w-full text-xs mt-1"></label>${clip?`<audio class="w-full" controls src="${h(clip.url)}"></audio><p class="text-xs text-oxford">Audio reçu : ${Math.round(clip.duration)} s.</p>${btn('dg-lock',index===0?'Verrouiller et découvrir l’objection →':'Verrouiller la réponse →')}`:''}</div>`:notice('Clé Gemini absente : aucune évaluation audio automatisée possible.')}`)}
  ${graded?'':`<p id="dg-message" aria-live="polite" class="text-xs text-burgundy"></p><div class="flex justify-between flex-wrap gap-2">${btn('dg-skip','Passer — non évalué',secondary)}${done?btn('dg-grade','Envoyer les audios pour deux corrections',primary,true):''}</div>`}</div>`);
  if(graded){on('dg-next','click',()=>advance(s));return;}
  on('dg-skip','click',()=>{if(!s.busy&&!s.capture&&!s.processingClip)advance(s);});
  if(done){on('dg-consent','change',()=>{$('dg-grade').disabled=!$('dg-consent').checked||!getApiKey()||s.busy;});on('dg-grade','click',()=>runGrade(s,'speaking',t,s.clips));return;}
  async function accept(blob){
    if(!active(s)||s.processingClip)return;
    s.processingClip=true;
    for(const id of ['dg-record','dg-stop','dg-upload','dg-lock','dg-skip'])if($(id))$(id).disabled=true;
    currentMessage('Vérification de la durée et conversion audio…');
    try{
      const data=await prepareClip(blob,...bounds);
      if(!active(s)||s.stage!==5||s.clipIndex!==index&&!(s.clipIndex===undefined&&index===0))return;
      if(s.clips[index]?.url)URL.revokeObjectURL(s.clips[index].url);
      data.url=URL.createObjectURL(data.blob);s.clips[index]=data;s.processingClip=false;renderSpeaking(s);
    }catch(e){if(active(s)){s.processingClip=false;renderSpeaking(s);currentMessage(e.message||'Audio impossible à lire.');}}
    finally{s.processingClip=false;}
  }
  on('dg-upload','change',e=>{const file=e.target.files?.[0];if(file&&!s.capture)accept(file);});
  on('dg-lock','click',()=>{if(!s.capture&&!s.processingClip&&s.clips[index]){s.clipIndex=index+1;renderSpeaking(s);}});
  on('dg-record','click',async()=>{
    if(s.capture||s.processingClip)return;
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return currentMessage('Micro indisponible. Importez un enregistrement audio.');
    $('dg-record').disabled=true;$('dg-upload').disabled=true;$('dg-skip').disabled=true;if($('dg-lock'))$('dg-lock').disabled=true;
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(!active(s)||s.stage!==5){stream.getTracks().forEach(x=>x.stop());return;}
      let recorder;try{recorder=new MediaRecorder(stream);}catch(err){stream.getTracks().forEach(x=>x.stop());throw err;}
      const chunks=[],capture={recorder,stream,started:Date.now(),cancelled:false};s.capture=capture;
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      const stop=()=>{if(recorder.state==='recording')recorder.stop();};
      recorder.onstop=()=>{clearInterval(capture.interval);clearTimeout(capture.timer);stream.getTracks().forEach(x=>x.stop());s.capture=null;if(active(s)&&!capture.cancelled)accept(new Blob(chunks,{type:recorder.mimeType||'audio/webm'}));};
      recorder.onerror=()=>{capture.cancelled=true;clearInterval(capture.interval);clearTimeout(capture.timer);stream.getTracks().forEach(x=>x.stop());s.capture=null;if(active(s)){renderSpeaking(s);currentMessage('Erreur pendant l’enregistrement ; importez un fichier.');}};
      recorder.start(1000);$('dg-stop').disabled=false;setText('dg-rec-time','0 s');
      capture.interval=setInterval(()=>setText('dg-rec-time',`${Math.round((Date.now()-capture.started)/1000)} s`),333);
      capture.timer=setTimeout(stop,(bounds[1]-1)*1000);on('dg-stop','click',stop);
    }catch(e){if(active(s)){release(s.capture?{capture:s.capture}:null);s.capture=null;renderSpeaking(s);currentMessage('Autorisation du micro refusée ou enregistrement indisponible. Importez un fichier.');}}
  });
}
function scoreLine(record,key){
  const v=record[key],status=skillStatus(record,key);
  const n=!v?'—':key==='reading'||key==='listening'?`${v.correct}/10 · ${v.passages.join('/5 + ')}/5`:`critère le plus faible : ${Math.min(...Object.values(v.scores))}/4`;
  return `<div class="flex justify-between items-center gap-2 p-3 border border-hairline rounded-lg"><span><strong>${h(SKILLS.find(k=>k[0]===key)[1])}</strong><span class="block text-xs text-muted">${h(n)}</span></span>${statusPill(status)}</div>`;
}
function renderResult(s){
  if(!s.result){
    s.result=recordFromSession(s);
    appState.profile.assessmentHistory=[s.result,...(appState.profile.assessmentHistory||[])].slice(0,12);saveState();
  }
  const p=appState.profile,summary=assessHistory(p.assessmentHistory);
  show(`<div class="space-y-4"><div><p class="font-mono uppercase text-oxford text-[10px]">Sujet ${s.form.id} terminé · tentative ${s.attempt}</p><h3 class="font-serif text-2xl">${h(summary.label)}</h3><p class="text-sm mt-1 text-muted">Résultat formatif enregistré. Aucune XP ni promotion n’est attribuée.</p></div>
  <div class="space-y-2">${SKILLS.map(([key])=>scoreLine(s.result,key)).join('')}</div>
  ${notice('Compréhension : au moins 8/10 dont au moins 3/5 par document. Production : au moins 3/4 à chaque critère aux deux corrections, sans divergence éliminatoire. Les deux sujets inédits doivent satisfaire les quatre compétences pour des indices C1 convergents. Seuils locaux non étalonnés.')}
  ${summary.status==='convergent'?notice('Les deux sujets apportent des indices compatibles avec C1 dans ces tâches. Ils ne constituent ni un niveau CECRL certifié, ni une preuve d’interaction orale spontanée avec un interlocuteur réel.'):notice('Un résultat incomplet, faible, divergent ou répété ne valide pas le C1. Il ne permet pas non plus de déduire un niveau inférieur précis.')}
  <details class="rounded border border-hairline p-3"><summary class="font-medium cursor-pointer">Corrigé détaillé des compréhensions</summary><div class="space-y-4 mt-3">${s.blocks.map(b=>`<section class="space-y-2"><h4 class="font-serif text-lg">${h(b.title)}</h4>${b.kind==='listening'?`<p class="text-xs text-muted whitespace-pre-wrap">${h(b.text)}</p>`:''}${b.questions.map(q=>`<div class="border-t border-hairline pt-2 text-xs"><p class="font-medium">${h(q.q)}</p><p class="${s.answers[q.id]===q.answer?'text-oxford':'text-burgundy'}">Votre réponse : ${h(s.answers[q.id]||'Non répondue')}</p><p>Réponse attendue : ${h(q.answer)}</p><p class="text-muted">${h(q.why)}</p></div>`).join('')}</section>`).join('')}</div></details>
  ${s.writing?`<details class="rounded border border-hairline p-3"><summary class="font-medium cursor-pointer">Grille d’expression écrite</summary><div class="mt-3">${ratingDetails('writing',s.writing)}</div></details>`:''}
  ${s.speaking?`<details class="rounded border border-hairline p-3"><summary class="font-medium cursor-pointer">Grille d’expression orale</summary><div class="mt-3">${ratingDetails('speaking',s.speaking)}</div></details>`:''}
  <div class="flex flex-wrap justify-end gap-2">${btn('dg-new','Retour aux sujets',secondary)}${btn('dg-close','Fermer le bilan')}</div></div>`);
  on('dg-close','click',()=>closeDiagnostic(true));on('dg-new','click',()=>{release(s);appState.diagState=null;renderIntro();});
}
