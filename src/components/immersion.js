import {IMMERSION_SCENES,immersionById,immersionTurn,immersionKey} from '../data/immersion.js';
import {immersionRecord,chooseImmersionRoute,advanceImmersion,resetImmersion,adequateImmersionReply} from '../services/immersion-progress.js';
import {createOralPlayer} from '../services/oral-audio.js';
import {createOralRecorder} from '../services/oral-recorder.js';
import {trackPractice} from '../services/adaptive-tracking.js';
import {saveState} from '../services/storage.js';
import {appState} from '../state/store.js';
import {escHtml as h} from '../utils/dom.js';
import {revealStudy} from '../app/mobile-runtime.js';

const modeText={writing:'À l’écrit',speaking:'À l’oral'};
const voiceFor=s=>s.region==='GB'?'kokoro-bf_emma':'kokoro-af_heart';
const art=s=>'./media/english/'+s.cover+'.webp';
const minimum={A2:3,B1:5,B2:8,C1:10};
export function mountImmersion(root,level,{initialId=null,onSelect=()=>{}}={}){
 let scene=immersionById(initialId),mode=null,disposed=false,epoch=0,player=null,recorder=null;
 if(scene?.level!==level)scene=null;
 let rate=1;
 const state=()=>appState.profile.immersion;
 const persist=()=>saveState(true,{cloud:false});
 const q=sel=>root.querySelector(sel);
 function stop(){epoch++;root.querySelector('[data-im-clip] audio')?.pause();player?.close();player=null;recorder?.close();recorder=null;}
 function btn(action,caption,primary=false,attrs=''){return `<button type="button" class="${primary?'oral-primary':'oral-button'}" data-im-action="${action}" ${attrs}>${caption}</button>`;}
 function bind(action,fn){q('[data-im-action="'+action+'"]')?.addEventListener('click',fn);}
 function catalog(){
  stop();mode=null;
  const list=IMMERSION_SCENES.filter(s=>s.level===level);
  root.innerHTML=`<section class="im-catalog"><header class="oral-editorial-head"><h2>English in real life.</h2><p>Trois conversations fictives au palier ${level}. Choisissez une stratégie, formulez votre réponse, puis découvrez une réplique possible. Sans Gemini.</p></header><div class="im-grid">${list.map(s=>{const records=['writing','speaking'].map(m=>immersionRecord(state(),s.id,m));const complete=records.filter(r=>r.step===3).length;return `<button class="im-card" type="button" data-im-open="${s.id}"><img src="${art(s)}" alt="" loading="lazy"><div><p class="oral-kicker">${s.level} · ${s.region==='GB'?'UK':'US'} · ~${s.minutes} min</p><h3 lang="en">${h(s.title)}</h3><p>${h(s.context)}</p><span class="im-meta">${complete?complete+'/2 modes terminés':records.some(r=>r.path!==null)?'À reprendre':'Découvrir'} <span aria-hidden="true">→</span></span></div></button>`;}).join('')}</div></section>`;
  root.querySelectorAll('[data-im-open]').forEach(b=>b.onclick=()=>{scene=immersionById(b.dataset.imOpen);onSelect(scene.id);brief();revealStudy(root);});
 }
 function brief(){
  stop();mode=null;
  root.innerHTML=`<section class="im-sheet"><div class="im-top">${btn('catalog','← Toutes les situations')}<span>${scene.level} · ${scene.region==='GB'?'Anglais britannique':'Anglais américain'}</span></div><div class="im-brief"><div><p class="oral-kicker">${h(scene.role)}</p><h2 lang="en">${h(scene.title)}</h2><p>${h(scene.context)}</p><h3 lang="en">Your mission</h3><p lang="en">${h(scene.goal)}</p></div><img src="${art(scene)}" alt="" loading="lazy"></div><div class="im-modes">${['speaking','writing'].map(m=>{const r=immersionRecord(state(),scene.id,m);return `<button type="button" class="im-mode" data-im-mode="${m}"><strong>${modeText[m]}</strong><span>${m==='speaking'?'Écouter, enregistrer et réécouter sa réponse':'Lire, rédiger et comparer sa propre réponse'}</span><small>${r.step===3?'Revoir la synthèse':r.path!==null?'Reprendre · '+r.step+'/3':'Commencer →'}</small></button>`;}).join('')}</div><p class="text-xs text-muted">Vocabulaire et aide en français facultatifs. Les enregistrements et les productions ne sont pas sauvegardés ; seules les étapes validées le sont. Simulation scénarisée, sans notation automatique.</p></section>`;
  bind('catalog',catalog);
  root.querySelectorAll('[data-im-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.imMode;draw();});
 }
 function draw(){
  stop();const token=epoch,record=immersionRecord(state(),scene.id,mode);
  if(record.step===3){summary(record);return;}
  const index=record.step,oral=mode==='speaking',turn=record.path===null?null:immersionTurn(scene,index,record.path);
  const prompt=index===0?scene.opening[0]:turn.prompt,fr=index===0?scene.opening[1]:turn.fr;
  let transcript=!oral,assisted=false,heard=false,busy=false,clip=false,ownHeard=false,compared=false,recording=false,reply='';
  player=createOralPlayer();
  root.innerHTML=`<section class="im-sheet im-conversation"><div class="im-top">${btn('back','← Situation')}<span>${scene.level} · ${modeText[mode]}</span></div><div class="im-title"><div><p class="oral-kicker">${h(scene.role)}</p><h2 lang="en">${h(scene.title)}</h2></div><ol class="im-steps" aria-label="Progression">${[0,1,2].map(n=>`<li class="${n<index?'done':n===index?'current':''}" ${n===index?'aria-current="step"':''}>${n<index?'✓':n+1}</li>`).join('')}</ol></div><div class="im-interlocutor"><span class="im-avatar" aria-hidden="true">${scene.region==='GB'?'UK':'US'}</span><div class="im-dialogue"><p class="oral-kicker" lang="en">Your interlocutor · Turn ${index+1}/3</p><p data-im-prompt lang="en" ${oral?'hidden':''}>${h(prompt)}</p>${oral?`<p data-im-listening class="text-sm text-muted">Écoutez avant de lire.</p><div class="im-controls">${btn('listen','▷ Écouter',true)}${btn('stop','Arrêter',false,'disabled')}<label>Vitesse <select data-im-rate>${[.75,.9,1,1.15].map(r=>`<option value="${r}" ${r===rate?'selected':''}>${r} ×</option>`).join('')}</select></label>${btn('transcript','Voir la transcription')}</div>`:''}<div class="im-controls">${btn('translation','Aide en français')}<span class="text-xs text-muted">${oral?'Voix Kokoro '+(scene.region==='GB'?'UK':'US')+' · sans clé':''}</span></div><p data-im-translation hidden>${h(fr)}</p><p data-im-status role="status" class="oral-status"></p></div></div>
  ${index===0?`<fieldset class="im-routes"><legend>Choisissez votre approche</legend>${scene.routes.map((r,i)=>`<button type="button" data-im-route="${i}" aria-pressed="${record.path===i}" ${oral?'disabled':''}><strong lang="en">${h(r.label)}</strong><small>${h(r.goal)}</small></button>`).join('')}</fieldset>`:''}
  <section class="im-response" data-im-response ${!turn?'hidden':''}><p class="oral-kicker" lang="en">Your turn</p><h3 data-im-goal>${h(turn?.goal||'')}</h3><details class="im-help"><summary>Expressions utiles</summary><dl>${scene.phrases.map(([en,fr])=>`<div><dt lang="en">${h(en)}</dt><dd>${h(fr)}</dd></div>`).join('')}</dl></details>
  ${oral?`<div class="im-controls">${btn('record','Enregistrer ma réponse',true,'disabled')}${btn('stop-record','Arrêter',false,'disabled')}</div><div data-im-clip></div><p class="text-xs text-muted">Réécoutez votre réponse avant de la comparer. Enregistrement de 1 à 45 secondes, conservé uniquement en mémoire.</p>`:`<label class="sr-only" for="im-reply">Votre réponse en anglais</label><textarea id="im-reply" lang="en" rows="4" maxlength="1600" placeholder="Write your own reply in English…"></textarea><p class="text-xs text-muted">Minimum ${minimum[scene.level]} mots pour ouvrir la comparaison. Ce seuil ne mesure pas la qualité de votre anglais.</p>`}
  ${btn('compare','Comparer avec un exemple',true,'disabled')}<div data-im-feedback hidden></div></section><div class="im-bottom">${btn('pause','Reprendre plus tard')}<p class="text-xs text-muted">Étapes validées : ${index}/3</p></div></section>`;
  const live=()=>!disposed&&token===epoch;
  const status=m=>{if(live())q('[data-im-status]').textContent=m;};
  const disable=(a,v)=>{const b=q('[data-im-action="'+a+'"]');if(b)b.disabled=v;};
  const current=()=>immersionTurn(scene,index,immersionRecord(state(),scene.id,mode).path);
  const canRespond=()=>!oral||heard||transcript;
  function refresh(){
   const selected=current(),enabled=!!selected&&canRespond();
   root.querySelectorAll('[data-im-route]').forEach(b=>b.disabled=!canRespond()||compared||recording||clip);
   q('[data-im-response]').hidden=!selected;
   if(selected)q('[data-im-goal]').textContent=selected.goal;
   disable('compare',!enabled||busy||recording||compared||(oral?!ownHeard:!adequateImmersionReply(reply,scene.level)));
   disable('record',!enabled||busy||recording||compared);
  }
  bind('back',brief);bind('pause',brief);
  root.querySelectorAll('[data-im-route]').forEach(b=>b.onclick=()=>{
   if(!canRespond()||compared||recording||clip)return;
   if(chooseImmersionRoute(state(),scene.id,mode,Number(b.dataset.imRoute))){persist();root.querySelectorAll('[data-im-route]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));refresh();}
  });
  bind('translation',()=>{assisted=true;if(oral&&!transcript){transcript=true;q('[data-im-prompt]').hidden=false;q('[data-im-listening]').hidden=true;}q('[data-im-translation]').hidden=!q('[data-im-translation]').hidden;refresh();});
  q('.im-help summary').onclick=()=>{if(!q('.im-help').open)assisted=true;};
  if(oral){
   bind('transcript',()=>{transcript=true;assisted=true;q('[data-im-prompt]').hidden=false;q('[data-im-listening]').hidden=true;refresh();});
   q('[data-im-rate]').onchange=e=>{rate=Number(e.target.value);player.stop();};
   bind('listen',async()=>{if(recording)return;q('[data-im-clip] audio')?.pause();busy=true;disable('listen',true);disable('stop',false);refresh();status('Préparation de la voix…');const ok=await player.play('immersion:'+scene.id+':'+index,prompt,voiceFor(scene),rate);if(!live())return;busy=false;heard||=ok;disable('listen',recording);disable('stop',true);status(ok?'Écoute terminée. À vous de répondre.':player.error()||'Lecture interrompue. Réessayez ou affichez la transcription.');refresh();});
   bind('stop',()=>{player.stop();status('Lecture arrêtée.');});
   recorder=createOralRecorder({onState:s=>{if(!live())return;recording=true;disable('listen',true);disable('stop-record',s!=='recording');status(s==='recording'?'Enregistrement en cours…':s==='checking'?'Vérification de l’extrait…':'Demande d’accès au microphone…');refresh();},onError:e=>{if(!live())return;recording=false;clip=false;ownHeard=false;disable('listen',false);disable('stop-record',true);status(e);refresh();},onClip:({url,duration})=>{if(!live())return;recording=false;clip=true;ownHeard=false;disable('listen',false);disable('stop-record',true);q('[data-im-clip]').innerHTML=`<audio controls preload="metadata" src="${h(url)}" aria-label="Votre enregistrement"></audio><p class="text-xs text-muted">${Math.round(duration)} s · réécoutez jusqu’au bout.</p>`;q('[data-im-clip] audio').onended=()=>{ownHeard=true;refresh();};status('Enregistrement prêt à réécouter.');refresh();}});
   bind('record',()=>{if(!canRespond()||busy||recording||compared)return;player.stop();q('[data-im-clip] audio')?.pause();q('[data-im-clip]').innerHTML='';clip=false;ownHeard=false;recorder.start();});
   bind('stop-record',()=>recorder.stop());
  }else q('#im-reply').oninput=e=>{reply=e.target.value;refresh();};
  bind('compare',()=>{
   if(compared||busy||recording||!current()||!canRespond()||(oral?!ownHeard:!adequateImmersionReply(reply,scene.level)))return;
   compared=true;const t=current();if(!oral)q('#im-reply').readOnly=true;refresh();const panel=q('[data-im-feedback]');panel.hidden=false;panel.innerHTML=`<div class="im-feedback"><p class="oral-kicker">Exemple possible · non noté</p><blockquote lang="en">${h(t.model)}</blockquote><p>${h(t.tip)}</p><p class="text-xs text-muted">Comparez le sens, le registre et la précision de votre réponse. D’autres formulations sont possibles.</p>${btn('model','▷ Écouter l’exemple')}${btn('next',index===2?'Terminer la situation →':'Échange suivant →',true)}</div>`;
   bind('model',async()=>{q('[data-im-clip] audio')?.pause();status('Préparation de l’exemple…');const ok=await player.play('immersion:model:'+scene.id+':'+index,t.model,voiceFor(scene),rate);if(live())status(ok?'Exemple écouté.':player.error()||'Lecture interrompue.');});
   bind('next',()=>{if(!compared||!live())return;if(advanceImmersion(state(),scene.id,mode,index,{assisted})){if(index===2)trackPractice(immersionKey(scene.id,mode),{type:'practice'});persist();draw();revealStudy(root);}});
   panel.scrollIntoView({block:'nearest',behavior:'instant'});
  });
  refresh();
 }
 function summary(r){
  root.innerHTML=`<section class="im-sheet"><div class="im-top">${btn('back','← Situation')}<span>${scene.level} · ${modeText[mode]}</span></div><div class="im-summary"><p class="oral-kicker">Conversation terminée · 3/3</p><h2 lang="en">${h(scene.title)}</h2><p>Vous avez produit et comparé trois réponses.${mode==='speaking'?(' '+r.assisted+' échange(s) avec aide ou transcription.') : ''} Aucun score de langue n’a été attribué.</p><h3 lang="en">What to remember</h3><dl>${scene.phrases.map(([en,fr])=>`<div><dt lang="en">${h(en)}</dt><dd>${h(fr)}</dd></div>`).join('')}</dl><details><summary>Relire les exemples de réponse</summary>${[0,1,2].map(i=>{const t=immersionTurn(scene,i,r.path);return `<div class="im-recap"><strong lang="en">${h(t.prompt)}</strong><p lang="en">${h(t.model)}</p><small>${h(t.tip)}</small></div>`;}).join('')}</details><div class="im-controls">${btn('catalog','Autre situation →',true)}${btn('restart','Rejouer autrement')}</div></div></section>`;
  bind('back',brief);bind('catalog',catalog);bind('restart',()=>{resetImmersion(state(),scene.id,mode);persist();draw();});
 }
 if(scene)brief();else catalog();
 return ()=>{disposed=true;stop();};
}
