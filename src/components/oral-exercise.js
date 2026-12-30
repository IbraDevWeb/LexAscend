import { oralItemFor } from '../data/oral-lab.js';
import { AUDIO_RATES,evaluateOral,SPEECH_MODES } from '../services/oral-learning.js';
import { createOralPlayer,oralVoiceStatus,speechOptions,pickOralVoice } from '../services/oral-audio.js';
import { createOralRecorder } from '../services/oral-recorder.js';
import { escHtml as h } from '../utils/dom.js';

const prefKey='lexascend_oral_preferences_v2',legacyPrefKey='lexascend_oral_preferences_v1';
export function readOralPreferences(){try{
 const saved=localStorage.getItem(prefKey),p=JSON.parse(saved||localStorage.getItem(legacyPrefKey)||'{}');
 // Old defaults must not keep selecting the obsolete Flite recording.
 const voice=SPEECH_MODES.includes(p.voice)&&(saved||p.voice!=='offline')?p.voice:'auto';
 return {voice,rate:AUDIO_RATES.includes(p.rate)?p.rate:1,level:['A2','B1','B2','C1'].includes(p.level)?p.level:'A2'};
}catch{return {voice:'auto',rate:1,level:'A2'};}}
export function saveOralPreferences(patch){try{localStorage.setItem(prefKey,JSON.stringify({...readOralPreferences(),...patch}));}catch{}}
export const oralButton=(text,action,primary=false,attrs='')=>`<button type="button" class="${primary?'oral-primary':'oral-button'}" data-oral-action="${action}" ${attrs}>${text}</button>`;
function voiceOptionHTML(voice){
 const grouped=new Map();
 for(const opt of speechOptions()){if(!grouped.has(opt.group))grouped.set(opt.group,[]);grouped.get(opt.group).push(opt);}
 return `<option value="" ${!voice?'selected':''} disabled>Choisir une voix</option>`+[...grouped].map(([group,opts])=>`<optgroup label="${h(group)}">${opts.map(o=>`<option value="${h(o.id)}" ${o.available?'':'disabled'} ${o.id===voice?'selected':''}>${h(o.label+(o.available?'':' · clé requise'))}</option>`).join('')}</optgroup>`).join('');
}
export function voiceControls(){
 const p=readOralPreferences(),voice=pickOralVoice(p.voice);
 return `<div class="oral-audio-controls"><label>Voix<select data-oral-voice>${voiceOptionHTML(voice)}</select></label><label>Vitesse<select data-oral-rate>${AUDIO_RATES.map(r=>`<option value="${r}" ${r===p.rate?'selected':''}>${r} ×</option>`).join('')}</select></label><p class="oral-voice-status" data-oral-voice-status aria-live="polite">${h(oralVoiceStatus(voice))}</p></div>`;
}
export function attachVoiceControls(root,player,onChange){
 const voice=root.querySelector('[data-oral-voice]'),rate=root.querySelector('[data-oral-rate]');
 let preferred=readOralPreferences().voice;
 const status=()=>{const el=root.querySelector('[data-oral-voice-status]');if(el&&voice)el.textContent=oralVoiceStatus(voice.value);};
 function changed(){player.stop();if(voice&&rate)saveOralPreferences({voice:preferred,rate:Number(rate.value)});status();onChange?.();}
 function voiceChanged(){preferred=voice.value||'auto';changed();}
 function refresh(){if(!voice)return;const before=voice.value,after=pickOralVoice(preferred==='auto'&&before?before:preferred);voice.innerHTML=voiceOptionHTML(after);status();if(before!==after){player.stop();onChange?.();}}
 voice?.addEventListener('change',voiceChanged);rate?.addEventListener('change',changed);
 globalThis.speechSynthesis?.addEventListener?.('voiceschanged',refresh);
 window.addEventListener('lex-kokoro-status',status);
 return {voice:()=>voice?.value||'',rate:()=>Number(rate?.value||1),close:()=>{globalThis.speechSynthesis?.removeEventListener?.('voiceschanged',refresh);window.removeEventListener('lex-kokoro-status',status);player.close();}};
}
function feedbackHTML(item,r){
 return `<div class="oral-correction"><h3>${r.correct}/${r.total} réponses reconnues${r.result.type==='practice'?' · avec transcription (non noté)':''}</h3>${r.checks.map((c,i)=>`<div class="oral-correction-line"><strong>${c.ok?'✓':'À revoir'} · ${h(item.questions[i].prompt)}</strong><p lang="en">${h(c.reference)}</p><p>${h(c.explanation)}</p></div>`).join('')}<p class="text-xs text-muted">Les réponses à saisie libre sont comparées aux variantes prévues ; une réponse autrement formulée peut être valable.</p></div>`;
}
const correctedAnswer=(t,item)=>t.kind==='oral-dialogue'?item.turns[t.turn].model:item.text;
// Shared by the dedicated laboratory and coach. All recording and playback state
// is per mount, cancelled on unmount. Only the small result goes to adaptive state.
export function mountOralExercise(root,t,{onComplete=()=>{},coach=false,onNext=null}={}){
 const item=oralItemFor(t);if(!root||!item)return ()=>{};
 const player=createOralPlayer();let disposed=false,rec=null,playSeq=0,busy=false,heard=false,assisted=false,done=false,ownHeard=false,clipReady=false;
 const q=sel=>root.querySelector(sel),$btn=action=>q('[data-oral-action="'+action+'"]');
 const status=msg=>{const el=q('[data-oral-status]');if(el)el.textContent=msg;};
 const disable=(action,value)=>{const b=$btn(action);if(b)b.disabled=value;};
 const bind=(action,fn)=>{$btn(action)?.addEventListener('click',fn);};
 const setBusy=v=>{busy=v;disable('play',v);disable('stop',!v);disable('record',v||!heard||done);};
 const updateSubmit=()=>{disable('submit',!heard||busy||done);};
 const updateRecord=()=>{disable('record',!heard||busy||done);disable('speaking-done',!heard||!clipReady||!ownHeard||done);};
 function stop(){playSeq++;player.stop();setBusy(false);updateSubmit();updateRecord();if(q('[data-oral-wave]'))q('[data-oral-wave]').classList.remove('is-playing');}
 let controls;
 async function listen(parts,{all=true,first=0}={}){
  if(disposed||busy)return false;
  const token=++playSeq;setBusy(true);updateSubmit();q('[data-oral-wave]')?.classList.add('is-playing');
  let success=true;
  for(let i=0;i<parts.length;i++){
   if(disposed||token!==playSeq){success=false;break;}
   const part=parts[i];status(parts.length>1?`Lecture du segment ${i+first+1}…`:'Préparation ou lecture de l’extrait…');
   root.querySelectorAll('[data-oral-segment]').forEach(x=>x.classList.toggle('is-playing',Number(x.dataset.oralSegment)===i+first));
   if(!await player.play(part.id,part.text,controls.voice(),controls.rate())){success=false;break;}
  }
  if(disposed||token!==playSeq)return false;
  root.querySelectorAll('[data-oral-segment]').forEach(x=>x.classList.remove('is-playing'));
  setBusy(false);q('[data-oral-wave]')?.classList.remove('is-playing');
  if(success&&all)heard=true;
  status(success?(all?'Écoute terminée. À vous de jouer.':'Segment écouté.'):(player.error()||'La lecture n’a pas abouti. Vérifiez la voix sélectionnée.'));
  updateSubmit();updateRecord();return success;
 }
 const wave=`<div class="oral-wave" data-oral-wave aria-hidden="true">${Array.from({length:28},(_,i)=>`<i style="--h:${[8,14,23,12,30,17,9,24,16,34,11,20,27,13][i%14]}px;--delay:${i*35}ms"></i>`).join('')}</div>`;
 if(item.parts){
  const parts=item.parts.map((text,i)=>({text,id:t.key+':'+i}));
  const durationLabel=t.kind==='oral-podcast'?'Épisode · '+item.parts.length+' segments':t.kind==='oral-pair'?'Discrimination auditive':'Compréhension orale';
  root.innerHTML=`<article class="oral-exercise"><header class="oral-exercise-head"><div><p class="oral-kicker">${t.level} · ${h(durationLabel)}</p><h3>${h(item.title)}</h3><p>${h(t.kind==='oral-pair'?'Écoutez le mot, puis choisissez-le sans regarder la transcription.':item.description)}</p></div>${wave}</header>
  ${voiceControls()}<div class="oral-player-buttons">${oralButton(t.kind==='oral-podcast'?'Écouter l’épisode':'Écouter','play',true)}${oralButton('Arrêter','stop',false,'disabled')}${oralButton('Afficher la transcription','transcript')}</div><p class="oral-status" role="status" data-oral-status>Écoutez jusqu’à la fin pour pouvoir répondre.</p>
  <div data-oral-transcript hidden class="oral-transcript"><h4>Transcription interactive</h4>${parts.map((p,i)=>`<button type="button" class="oral-segment" data-oral-segment="${i}"><span>${String(i+1).padStart(2,'0')} · Écouter ▷</span><span lang="en">${h(p.text)}</span></button>`).join('')}${item.terms.length?`<dl class="oral-glossary">${item.terms.map(([en,fr])=>`<div><dt lang="en">${h(en)}</dt><dd>${h(fr)}</dd></div>`).join('')}</dl>`:''}</div>
  <form class="oral-question-form" data-oral-form>${item.questions.map((question,i)=>`<fieldset class="oral-question"><legend lang="en">${i+1}. ${h(question.prompt)}</legend>${question.type==='choice'?question.options.map((o,j)=>`<label class="oral-answer"><input type="radio" name="oral-answer-${i}" value="${j}" required><span lang="en">${h(o)}</span></label>`).join(''):`<label class="oral-text-answer"><span class="sr-only">Votre réponse en anglais</span><input type="text" name="oral-answer-${i}" maxlength="300" required placeholder="Write a short answer in English…" lang="en" autocomplete="off"></label>`}</fieldset>`).join('')}
  <button type="submit" class="oral-primary" data-oral-action="submit" disabled>Corriger mes réponses</button></form><div data-oral-feedback></div></article>`;
  controls=attachVoiceControls(root,player,()=>{stop();heard=false;updateSubmit();status('Voix ou vitesse modifiée : réécoutez la totalité.');});
  bind('play',()=>listen(parts));bind('stop',()=>{stop();status('Lecture arrêtée.');});
  bind('transcript',()=>{if(!done&&!assisted){assisted=true;status('Transcription ouverte : cet essai sera enregistré comme entraînement non noté.');}$btn('transcript').disabled=true;q('[data-oral-transcript]').hidden=false;});
  root.querySelectorAll('[data-oral-segment]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.oralSegment);if(!busy)listen([parts[i]],{all:false,first:i});});
  q('[data-oral-form]').onsubmit=e=>{
   e.preventDefault();if(done||busy||!heard)return;
   const form=new FormData(e.target),values=item.questions.map((question,i)=>question.type==='choice'?(form.has('oral-answer-'+i)?Number(form.get('oral-answer-'+i)):null):form.get('oral-answer-'+i));
   const r=evaluateOral(item,values,{heard,assisted});if(!r){status('Répondez à toutes les questions.');return;}
   done=true;disable('submit',true);q('[data-oral-transcript]').hidden=false;disable('transcript',true);
   [...e.target.elements].forEach(el=>{el.disabled=true;});
   const extra=feedbackHTML(item,r);
   q('[data-oral-feedback]').innerHTML=extra;
   status(r.result.type==='objective'?'Résultat objectif de compréhension, pas une certification CECRL.':'Entraînement avec transcription : aucune note de compréhension.');
   onComplete(r.result,extra);
  };
 }else{
  const isDialog=t.kind==='oral-dialogue',turn=isDialog?item.turns[t.turn]:null,text=isDialog?turn.prompt:item.text,focus=isDialog?turn.goal:item.focus;
  root.innerHTML=`<article class="oral-exercise"><header class="oral-exercise-head"><div><p class="oral-kicker">${t.level} · ${isDialog?'Dialogue · échange '+(t.turn+1)+'/'+item.turns.length:'Shadowing'}</p><h3>${h(item.title)}</h3><p>${h(isDialog?item.context:'Écoutez, répétez puis comparez votre enregistrement.')}</p></div>${wave}</header>
  <div class="oral-model"><p class="oral-kicker">${isDialog?'Interlocuteur · scénario guidé':'Phrase modèle'}</p><p lang="en">${h(text)}</p><p class="oral-focus">${h(focus)}</p></div>
  ${voiceControls()}<div class="oral-player-buttons">${oralButton('Écouter le modèle','play',true)}${oralButton('Arrêter l’écoute','stop',false,'disabled')}</div>
  <div class="oral-record-panel"><h4>Votre voix</h4><p>Le microphone est sollicité uniquement après votre clic. L’audio reste temporaire sur cet appareil, sans analyse IA ni envoi.</p><div class="oral-player-buttons">${oralButton('Enregistrer','record',true,'disabled')}${oralButton('Arrêter','record-stop',false,'disabled')}</div><div data-oral-clip></div>${oralButton('Terminer après réécoute','speaking-done',true,'disabled')}</div>
  <p class="oral-status" role="status" data-oral-status>Écoutez le modèle avant de prendre la parole.</p>
  <details class="oral-notes"><summary>${isDialog?'Voir une réponse possible':'Critères de relecture'}</summary><p lang="en">${h(correctedAnswer(t,item))}</p><p>${h(focus)} Comparez le rythme, les mots clairement prononcés et les groupes de sens. Aucune note automatique de prononciation.</p></details>
  ${isDialog?'<p class="text-xs text-muted">Les questions sont préparées à l’avance et ne changent pas selon votre réponse. Pour une conversation générative, ouvrez Oral direct (Gemini).</p>':''}<div data-oral-feedback></div></article>`;
  controls=attachVoiceControls(root,player,()=>{stop();heard=false;rec?.cancel();disable('record-stop',true);clipReady=false;ownHeard=false;q('[data-oral-clip]').innerHTML='';updateRecord();status('Écoutez à nouveau le modèle.');});
  rec=createOralRecorder({
   onState(state){if(disposed)return;disable('play',true);disable('record',true);disable('record-stop',state!=='recording');disable('speaking-done',true);status(state==='requesting'?'Autorisation microphone…':state==='checking'?'Vérification locale du fichier…':'Enregistrement en cours (45 s maximum).');},
   onClip(clip){if(disposed)return;clipReady=true;ownHeard=false;disable('play',false);disable('record-stop',true);q('[data-oral-clip]').innerHTML=`<audio controls controlslist="nodownload" preload="metadata" src="${h(clip.url)}" aria-label="Votre enregistrement"></audio><p class="text-xs text-muted">${Math.round(clip.duration)} s · Réécoutez votre prise jusqu’à la fin.</p>`;q('[data-oral-clip] audio').addEventListener('ended',()=>{ownHeard=true;updateRecord();status('Réécoute terminée. Vous pouvez terminer ou enregistrer un nouvel essai.');});updateRecord();status('Enregistrement prêt : réécoutez-le.');},
   onError(msg){if(disposed)return;clipReady=ownHeard=false;disable('play',false);disable('record-stop',true);updateRecord();status(msg);}
  });
  bind('play',()=>{q('[data-oral-clip] audio')?.pause();listen([{id:t.key,text}]);});
  bind('stop',()=>{stop();status('Lecture arrêtée.');});
  bind('record',()=>{if(done||!heard||busy)return;clipReady=ownHeard=false;q('[data-oral-clip]').innerHTML='';rec.start();});
  bind('record-stop',()=>rec.stop());
  bind('speaking-done',()=>{
   if(done||!heard||!clipReady||!ownHeard)return;done=true;disable('speaking-done',true);disable('record',true);
   const extra=`<div class="oral-correction"><h3>Entraînement oral effectué</h3><p>Modèle de comparaison :</p><p lang="en">${h(correctedAnswer(t,item))}</p><p>${h(focus)} La qualité de l’accent ou la correction de la réponse n’ont pas été évaluées.</p></div>`;
   q('[data-oral-feedback]').innerHTML=extra;
   if(onNext&&!coach)q('[data-oral-feedback]').append(Object.assign(document.createElement('button'),{type:'button',className:'oral-primary',textContent:'Échange suivant →',onclick:onNext}));
   status('Entraînement enregistré sans note.');onComplete({type:'practice'},extra);
  });
 }
 return ()=>{disposed=true;playSeq++;rec?.close();controls?.close();};
}
