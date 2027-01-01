import { mountImmersion } from '../components/immersion.js';
import { immersionById } from '../data/immersion.js';
import { readAudioPreferences } from '../services/kokoro-policy.js';
import { revealStudy } from '../app/mobile-runtime.js';
import { ORAL_LEVELS,ORAL_SOURCES,ORAL_ACCENTS,ACCENT_SCRIPT,PHONETICS,PHONEMES,MINIMAL_PAIRS,LISTENINGS,PODCASTS,SHADOW_PHRASES,DIALOGUES,ORAL_TASKS,oralTaskForId } from '../data/oral-lab.js';
import { oralSummary } from '../services/oral-learning.js';
import { createOralPlayer,oralVoiceStatus,isVoiceAvailable } from '../services/oral-audio.js';
import { mountOralExercise,readOralPreferences,saveOralPreferences,voiceControls,attachVoiceControls,oralButton } from '../components/oral-exercise.js';
import { appState } from '../state/store.js';
import { trackPractice } from '../services/adaptive-tracking.js';
import { itemStatus,dayKey,taskFor } from '../services/adaptive-engine.js';
import { stopLiveSession } from './conversation.js';
import { stopAllAudio } from '../services/audio.js';
import { $, $$, escHtml as h } from '../utils/dom.js';

const tabs=[['phonetics','Phonétique'],['immersion','Immersion'],['listening','Écoute active'],['shadow','Shadowing'],['dialogues','Dialogues'],['accents','Accents'],['podcasts','Podcasts']];
const groups={consonants:'Consonnes',vowels:'Voyelles simples',diphthongs:'Diphtongues'};
let tab='phonetics',selected=null,turn=0,level=null,dispose=null,activeConv='lab',selectedPhoneme='i-short';
const root=()=>$('oral-lab-root');
const isLabActive=()=>appState.currentView==='conversation'&&activeConv==='lab';
const src=(ids)=>`<details class="oral-sources"><summary>Sources pédagogiques</summary><ul>${ids.map(id=>ORAL_SOURCES[id]).filter(Boolean).map(s=>`<li><a href="${h(s.url)}" target="_blank" rel="noopener noreferrer">${h(s.author)} — ${h(s.title)} ↗</a><small>${h(s.date)}</small></li>`).join('')}</ul></details>`;
const statusLabel=t=>{if(!t)return '';const s=itemStatus(appState.profile.adaptive,t.key);return s.last?(s.weak?'À revoir':s.due&&s.due<=dayKey()?'Révision due':'Pratiqué'):'À découvrir';};
function cleanup(){dispose?.();dispose=null;}
export function leaveOralLab(){cleanup();}
export function selectConversationTab(value){
 if(!['lab','live','partner','shadow','chat'].includes(value))value='lab';
 if(activeConv==='lab'&&value!=='lab')cleanup();
 if(activeConv==='live'&&value!=='live'&&appState.liveActive)stopLiveSession();
 if(value==='lab'&&activeConv!=='lab')stopAllAudio();
 activeConv=value;
 $$('.ctab-btn').forEach(b=>{const a=b.dataset.ctab===value;b.classList.toggle('is-active',a);b.classList.toggle('text-muted',!a);b.setAttribute('aria-pressed',String(a));});
 for(const k of ['lab','live','partner','shadow','chat'])$('conv-panel-'+k)?.classList.toggle('hidden',k!==value);
 if(value==='lab'&&appState.currentView==='conversation')renderOralLab();
}
export function enterOralLab(){selectConversationTab(activeConv);}
export function focusImmersion(id){const s=immersionById(id);if(s){level=s.level;selected=id;}else selected=null;tab='immersion';activeConv='lab';}
export function focusOralTask(key){
 const t=taskFor(key);if(!t||t.domain!=='oral')return;
 level=t.level;selected=t.oralId;turn=t.turn||0;
 tab=t.kind==='oral-shadow'?'shadow':t.kind==='oral-dialogue'?'dialogues':t.kind==='oral-podcast'?'podcasts':'listening';activeConv='lab';
}
function currentLevel(){return level||=readOralPreferences().level;}
function updateSummary(){
 const el=$('oral-lab-observations');if(!el)return;
 if(tab==='immersion'){el.textContent='Situations du quotidien et du travail · oral et écrit';return;}
 const s=oralSummary(appState.profile.adaptive,currentLevel());
 el.textContent=s.observed?s.observed+'/'+s.available+' activités pratiquées à ce palier'+(s.objective?' · '+s.accuracy+' % sur '+s.objective+' exercices d’écoute':' · aucune écoute notée'):'Choisissez un atelier pour commencer.';
}
function drawShell(){
 const l=currentLevel(),r=root();if(!r)return;
 r.innerHTML=`<section class="oral-hero" ${tab==='immersion'?'hidden':''}><div class="oral-hero-copy"><p class="oral-kicker">LEXASCEND · LABORATOIRE</p><h2>À l’oreille.<br>À la voix.</h2><p>Comprendre les sons, écouter sans filet et trouver une voix claire en anglais, de A2 à C1.</p><div class="oral-hero-foot"><span class="px-vignette px-hero-vignette" data-pixel-scene="oral" aria-hidden="true"></span><span>Voix régionales · Kokoro UK / US</span><span>Enregistrement privé</span></div></div><figure><img src="./media/lexascend-study.webp" alt="Scène éditoriale de travail et d’apprentissage" decoding="async"><figcaption>LexAscend · Atelier de langue</figcaption><div class="oral-hero-signal" aria-hidden="true">${Array.from({length:20},(_,i)=>`<i style="--h:${[12,25,40,58,24,17,42,66,21,32][i%10]}px;--delay:${i*40}ms"></i>`).join('')}</div></figure></section>
 <div class="oral-level-bar"><div><p class="oral-kicker">Palier de travail</p><div role="group" aria-label="Niveau des ateliers" class="oral-levels">${ORAL_LEVELS.map(v=>`<button type="button" data-lab-level="${v}" aria-pressed="${v===l}">${v}</button>`).join('')}</div></div><p id="oral-lab-observations" class="oral-observations" aria-live="polite"></p></div>
 <nav class="oral-tabs" aria-label="Ateliers du laboratoire">${tabs.map(([k,v])=>`<button type="button" data-lab-tab="${k}" ${k==='immersion'?'data-pixel="chat"':''} aria-pressed="${tab===k}">${h(v)}</button>`).join('')}</nav><div id="oral-lab-content"></div>`;
 r.querySelectorAll('[data-lab-level]').forEach(b=>b.onclick=()=>{level=b.dataset.labLevel;saveOralPreferences({level});selected=null;turn=0;renderOralLab();});
 r.querySelectorAll('[data-lab-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.labTab;selected=null;turn=0;renderOralLab();});
 updateSummary();
}
const card=(title,desc,id,status='',image=null)=>`<button type="button" class="oral-activity-card" data-lab-item="${h(id)}" aria-pressed="${selected===id}">${image?`<img src="${h(image)}" alt="" loading="lazy">`:''}<span class="oral-card-text"><strong lang="en">${h(title)}</strong><small>${h(desc)}</small><span class="oral-card-meta">${h(status)} <span aria-hidden="true">→</span></span></span></button>`;
function bindItems(container,fn){container.querySelectorAll('[data-lab-item]').forEach(b=>b.onclick=()=>{selected=b.dataset.labItem;turn=0;fn();revealStudy(container.querySelector(".oral-activity-workspace,.oral-lesson-paper"));});}
function phonetics(content,l){
 const lessons=PHONETICS.filter(x=>x.level===l);const lesson=lessons.find(x=>x.id===selected)||lessons[0];selected=lesson.id;
 const sound=PHONEMES.find(p=>p.id===selectedPhoneme)||PHONEMES[0];
 content.innerHTML=`<div class="oral-editorial-head"><h2>Les sons de l’anglais</h2><p>12 cours structurés · ${l} : trois notions. Transcription API large dans un modèle britannique pédagogique ; les autres variétés peuvent différer.</p></div><div class="oral-study-layout"><details class="lex-study-contents" data-lex-study-contents open><summary><span class="px-icon" data-pixel="book" aria-hidden="true"></span><span>Choisir une leçon <small>${h(lesson.title)}</small></span></summary><aside class="oral-course-list">${lessons.map(x=>card(x.title,x.goal,x.id,x.id===lesson.id?'Cours ouvert':'Étudier')).join('')}</aside></details>
 <article class="oral-lesson-paper"><p class="oral-kicker">${l} · Cours ${lessons.indexOf(lesson)+1}/3</p><h3>${h(lesson.title)}</h3><div class="oral-lesson-columns"><div>${lesson.body.map(p=>`<p>${h(p)}</p>`).join('')}</div><img src="./media/english/${l.toLowerCase()}-grammar.webp" alt="Scène d’apprentissage éditoriale" loading="lazy"></div>
 <div class="oral-ipa-examples">${lesson.examples.map(([word,ipa,tip])=>`<div><strong lang="en">${h(word)}</strong><span>${h(ipa)}</span><small>${h(tip)}</small></div>`).join('')}</div>
 <div class="oral-drill"><h4>Écoute et répète</h4><p lang="en">${h(lesson.drill)}</p>${voiceControls()}<div class="oral-player-buttons">${oralButton('Écouter le modèle','lesson-play',true)}${oralButton('Arrêter','stop')}</div><p data-lab-status role="status" class="oral-status">Écoutez les mots, pas le nom des symboles.</p><ul>${lesson.check.map(x=>`<li>${h(x)}</li>`).join('')}</ul></div>${src(lesson.sources)}</article></div>
 <section class="oral-atlas"><div class="oral-editorial-head"><h2>Atlas des phonèmes</h2><p>44 symboles dans ce modèle de référence. Cliquez pour voir le geste articulatoire et entendre un mot exemple. Il ne s’agit pas de 44 sons universels dans toutes les variétés.</p></div>
 <div class="oral-atlas-layout"><div>${Object.entries(groups).map(([k,title])=>`<section class="oral-phoneme-group"><h3>${h(title)}</h3><div class="oral-phoneme-grid">${PHONEMES.filter(p=>p.group===k).map(p=>`<button type="button" data-lab-phoneme="${h(p.id)}" aria-pressed="${p.id===sound.id}" aria-label="${h(p.symbol+' comme '+p.word)}"><span>/${h(p.symbol)}/</span><small lang="en">${h(p.word)}</small></button>`).join('')}</div></section>`).join('')}</div><aside class="oral-sound-card" data-lab-sound></aside></div>${src(['ipa','cam'])}</section>`;
 const player=createOralPlayer(),controls=attachVoiceControls(content,player,()=>say('Voix modifiée. Cliquez pour réécouter.'));
 const say=m=>{const e=content.querySelector('[data-lab-status]');if(e)e.textContent=m;};
 let run=0;const play=async(id,text)=>{const token=++run;say('Écoute…');const ok=await player.play(id,text,controls.voice(),controls.rate());if(token===run)say(ok?'Écoute terminée.':(player.error()||'Lecture indisponible.'));};
 function soundPanel(p){content.querySelector('[data-lab-sound]').innerHTML=`<p class="oral-kicker">${h(groups[p.group])}</p><p class="oral-symbol">/${h(p.symbol)}/</p><h3 lang="en">${h(p.word)} <span>${h(p.ipa)}</span></h3><p>${h(p.position)}</p><button type="button" class="oral-primary" data-lab-sound-play>Écouter le mot ▷</button><a class="curriculum-link" href="https://dictionary.cambridge.org/dictionary/english/${encodeURIComponent(p.word)}" target="_blank" rel="noopener noreferrer">Prononciations du dictionnaire ↗</a><p class="text-xs text-muted">IPA : modèle britannique. Les voix synthétiques représentent des modèles : certaines voyelles diffèrent selon l’accent sélectionné.</p><p data-lab-sound-status role="status" class="oral-status"></p>`;
  content.querySelector('[data-lab-sound-play]').onclick=async()=>{const token=++run;const node=content.querySelector('[data-lab-sound-status]');node.textContent='Écoute…';const ok=await player.play('sound:'+p.id,p.word,controls.voice(),controls.rate());if(token===run)node.textContent=ok?'Écoute terminée.':(player.error()||'Voix indisponible.');};}
 soundPanel(sound);
 content.querySelectorAll('[data-lab-phoneme]').forEach(b=>b.onclick=()=>{run++;player.stop();selectedPhoneme=b.dataset.labPhoneme;content.querySelectorAll('[data-lab-phoneme]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));soundPanel(PHONEMES.find(x=>x.id===selectedPhoneme));revealStudy(content.querySelector('[data-lab-sound]'));});
 content.querySelector('[data-oral-action="lesson-play"]').onclick=()=>play('lesson:'+lesson.id,lesson.drill);
 content.querySelector('[data-oral-action="stop"]').onclick=()=>{run++;player.stop();say('Lecture arrêtée.');};
 bindItems(content,()=>{cleanup();renderContent();});dispose=()=>{run++;controls.close();};
}
function practice(content,l,mode){
 const list=mode==='listening'?[...LISTENINGS.filter(x=>x.level===l),...MINIMAL_PAIRS.filter(x=>x.level===l)]:mode==='shadow'?SHADOW_PHRASES.filter(x=>x.level===l):mode==='dialogues'?DIALOGUES.filter(x=>x.level===l):PODCASTS.filter(x=>x.level===l);
 const item=list.find(x=>x.id===selected)||list[0];if(!item){content.textContent='Aucun atelier pour ce palier.';return;}selected=item.id;
 const kindFor=x=>mode==='listening'?(MINIMAL_PAIRS.includes(x)?'oral-pair':'oral-listen'):mode==='shadow'?'oral-shadow':mode==='dialogues'?'oral-dialogue':'oral-podcast';
 const dialog=mode==='dialogues';turn=dialog?Math.max(0,Math.min(turn,item.turns.length-1)):0;
 const t=oralTaskForId(kindFor(item),item.id,turn);
 const heading={listening:['Écouter avant de lire','Compréhension et paires minimales. La correction est activée seulement après la fin de la lecture.'],shadow:['Répéter, enregistrer, réécouter','Une méthode en trois temps : modèle, prise de voix, écoute comparative.'],dialogues:['Prendre la parole en situation','Huit situations préparées, trois échanges par dialogue, du quotidien à l’argumentation.'],podcasts:['Les cahiers sonores','Huit mini-épisodes originaux, texte segmenté, glossaire et questions à réponse libre ou choix.']}[mode];
 content.innerHTML=`<div class="oral-editorial-head"><h2>${h(heading[0])}</h2><p>${h(heading[1])}</p></div><div class="oral-study-layout"><details class="lex-study-contents" data-lex-study-contents open><summary><span class="px-icon" data-pixel="headphones" aria-hidden="true"></span><span>Choisir un atelier <small>${h(item.title)}</small></span></summary><aside class="oral-course-list">${list.map((x,i)=>card(x.title,mode==='dialogues'?x.context:mode==='listening'?x.description:mode==='shadow'?x.focus:x.description,x.id,statusLabel(oralTaskForId(kindFor(x),x.id,0)),mode==='podcasts'?'./media/english/'+l.toLowerCase()+'-'+(i%2?'spelling':'grammar')+'.webp':null)).join('')}</aside></details><section class="oral-activity-workspace">${dialog?`<div class="oral-dialogue-turns" aria-label="Échanges">${item.turns.map((_,i)=>`<button type="button" data-dialogue-turn="${i}" aria-pressed="${turn===i}"><span>${i+1}</span> Échange ${i+1} <small>${h(statusLabel(oralTaskForId('oral-dialogue',item.id,i)))}</small></button>`).join('')}</div>`:''}<div data-lab-exercise></div></section></div>${src(mode==='listening'||mode==='podcasts'?['listening','cam']:['rhythm','connected'])}`;
 const target=content.querySelector('[data-lab-exercise]');
 dispose=mountOralExercise(target,t,{onComplete:(r)=>{const added=trackPractice(t.key,r);updateSummary();const card=content.querySelector('[data-lab-item][aria-pressed="true"] .oral-card-meta');if(card)card.textContent=statusLabel(t)+' →';if(!added){const node=target.querySelector('[data-oral-status]');if(node)node.textContent+=' Première observation du jour déjà conservée.';}},onNext:dialog&&turn<item.turns.length-1?()=>{turn++;cleanup();renderContent();}:null});
 bindItems(content,()=>{cleanup();renderContent();});
 content.querySelectorAll('[data-dialogue-turn]').forEach(b=>b.onclick=()=>{turn=Number(b.dataset.dialogueTurn);cleanup();renderContent();});
}
function accents(content){
 const button=(mode,label)=>`<button type="button" class="oral-button" data-lab-accent="${mode}" ${isVoiceAvailable(mode)?'':'disabled'}>${label}</button>`;
 content.innerHTML=`<div class="oral-editorial-head"><h2>Atlas des accents</h2><p>Comparez le même passage : Kokoro est disponible pour UK et US, Gemini et les voix de votre appareil pour les autres accents. Écoutez aussi plusieurs locuteurs réels pour découvrir la diversité des accents.</p></div><div class="oral-accent-list">${ORAL_ACCENTS.map((a,i)=>`<article class="oral-accent-card"><span class="oral-accent-letter" aria-hidden="true">${['UK','US','IE','AU','SC'][i]}</span><div><h3>${h(a.label)}</h3><p>${h(a.tip)}</p><p data-accent-status="${a.id}" class="text-xs text-muted">${h(oralVoiceStatus(a.id))}</p><div class="oral-player-buttons">${['GB','US'].includes(a.id)?button('kokoro-'+readAudioPreferences()[a.id],'Kokoro local ▷'):''}${button('gemini-'+a.id,'Studio Gemini ▷')}${button(a.id,'Voix appareil ▷')}${isVoiceAvailable('studio-'+a.id)?button('studio-'+a.id,'Studio hors ligne ▷'):''}<a class="curriculum-link" href="${h(a.archive)}" target="_blank" rel="noopener noreferrer">Locuteurs réels · IDEA ↗</a></div></div></article>`).join('')}</div><aside class="oral-lesson-paper"><p class="oral-kicker">Passage commun original</p><p lang="en" class="oral-accent-script">${h(ACCENT_SCRIPT)}</p><div class="oral-player-buttons"><button type="button" class="oral-button" data-lab-accent-stop>Arrêter</button></div><p class="oral-status" role="status" data-accent-message></p><p class="text-xs text-muted">Kokoro ne requiert aucune clé ; le modèle est téléchargé au premier usage. Gemini nécessite votre clé dans Profil &amp; Sauvegarde ; la qualité et l’accent exact d’une synthèse ne sont pas garantis. Les archives IDEA permettent d’écouter de véritables locuteurs, sans copier ni héberger leurs enregistrements.</p></aside>${src(['idea','cam'])}`;
 const player=createOralPlayer();let token=0;
 const status=()=>{content.querySelectorAll('[data-accent-status]').forEach(e=>e.textContent=['GB','US'].includes(e.dataset.accentStatus)&&isVoiceAvailable('kokoro-'+readAudioPreferences()[e.dataset.accentStatus])?'Kokoro · synthèse locale UK/US disponible.':isVoiceAvailable(e.dataset.accentStatus)?oralVoiceStatus(e.dataset.accentStatus):isVoiceAvailable('gemini-'+e.dataset.accentStatus)?'Studio Gemini disponible · aucune voix appareil correspondante.':oralVoiceStatus(e.dataset.accentStatus));content.querySelectorAll('[data-lab-accent]').forEach(b=>b.disabled=!isVoiceAvailable(b.dataset.labAccent));};
 const progress=e=>{const msg=content.querySelector('[data-accent-message]');if(msg)msg.textContent=e.detail.message+(e.detail.percent===null?'':` ${e.detail.percent} %`);};
 window.addEventListener('lex-kokoro-status',progress);
 status();globalThis.speechSynthesis?.addEventListener?.('voiceschanged',status);
 content.querySelectorAll('[data-lab-accent]').forEach(b=>b.onclick=async()=>{const n=++token,msg=content.querySelector('[data-accent-message]');msg.textContent='Préparation ou lecture de l’extrait…';const success=await player.play('accent',ACCENT_SCRIPT,b.dataset.labAccent,1);if(n===token)msg.textContent=success?'Lecture terminée.':(player.error()||'Voix indisponible.');});
 content.querySelector('[data-lab-accent-stop]').onclick=()=>{token++;player.stop();content.querySelector('[data-accent-message]').textContent='Lecture arrêtée.';};
 dispose=()=>{token++;window.removeEventListener('lex-kokoro-status',progress);globalThis.speechSynthesis?.removeEventListener?.('voiceschanged',status);player.close();};
}
function renderContent(){
 const c=$('oral-lab-content'),l=currentLevel();if(!c)return;
 if(tab==='phonetics')phonetics(c,l);else if(tab==='accents')accents(c);else if(tab==='immersion')dispose=mountImmersion(c,l,{initialId:selected,onSelect:id=>{selected=id;}});else practice(c,l,tab);
}
export function renderOralLab(){if(!root()||!isLabActive())return;cleanup();drawShell();renderContent();}
