import {GUIDE_QUESTIONS,GUIDE_CHAPTERS,GUIDE_LEVEL_LABELS} from '../data/guide-content.js';
import {newGuide,normalizeGuide,placementReport,nextGuideQuestion,addGuideAnswer,guideProgress,guideSetupSettings,normalizePlacementRecord,applyGuideSetup,GUIDE_VERSION} from '../services/guide.js';
import {hasLearningActivity,activeSession} from '../services/onboarding.js';
import {LEVELS,DURATIONS,SKILLS} from '../services/adaptive-engine.js';
import {appState} from '../state/store.js';
import {saveState} from '../services/storage.js';
import {switchView} from '../app/navigation.js';
import {renderHome} from '../pages/home.js';
import {coachWatchCandidates} from '../pages/watch.js';
import {articleSource} from '../services/watch.js';
import {toast} from '../utils/feedback.js';
import {$,$$,setText,setHTML,escHtml as h} from '../utils/dom.js';

let guide=null,opener=null,resetVersion=0,done=false;
const el=()=> $('lex-guide');
const p=()=>appState.profile;
const icon=name=>'<span class="px-icon" data-pixel="'+h(name)+'" aria-hidden="true"></span>';
const pressed=value=>' aria-pressed="'+String(value)+'"';
const message=text=>setText('guide-message',text);
const art=(image,alt,scene,caption='')=>'<figure class="guide-visual"><img src="'+h(image)+'" alt="'+h(alt)+'" width="300" height="210" loading="eager"><figcaption>'+ (scene?'<span class="px-vignette" data-pixel-scene="'+h(scene)+'" aria-hidden="true"></span>':'')+(caption?'<span>'+h(caption)+'</span>':'')+'</figcaption></figure>';
const layout=(content,visual='')=>'<div class="guide-layout'+(visual?' has-visual':'')+'"><div class="guide-main">'+content+'</div>'+visual+'</div>';
const startArt=()=>art('media/lexascend-architecture.webp','Une bibliothèque et un escalier de pierre.','route','Un parcours à votre rythme.');
const levelButtons=()=>'<div class="guide-levels" role="group" aria-label="Palier de travail">'+LEVELS.map(level=>'<button type="button" class="guide-level" data-guide-level="'+level+'"'+pressed(guide.level===level)+'><strong>'+level+'</strong><span>'+h(GUIDE_LEVEL_LABELS[level])+'</span></button>').join('')+'</div>';
function persist(){
 if(!guide||Number(p().resetVersion||0)!==resetVersion)return false;
 guide=normalizeGuide(guide);
 p().onboarding={...p().onboarding,guide};
 const saved=saveState(true,{cloud:false});
 if(!saved)message('La sauvegarde locale est indisponible. Gardez cette page ouverte pour reprendre le guide.');
 return saved;
}
function setHeading(title,lead){setText('guide-title',title);setText('guide-lead',lead);}
function focus(target){
 const item=typeof target==='string'?el().querySelector(target):target;
 if(item)item.focus({preventScroll:true});
}
function controls({next='Continuer',disabled=false,back=true,extra='',action=''}={}){
 $('guide-back').hidden=!back;
 $('guide-next').disabled=disabled;
 setText('guide-next-label',next);
 $('guide-extra').hidden=!extra;
 setText('guide-extra',extra);
 $('guide-extra').dataset.action=action;
}
function renderStart(){
 const report=placementReport(guide.answers);
 setHeading('Où en êtes-vous en anglais ?','Choisissez votre palier si vous le connaissez, ou laissez quelques exercices vous orienter.');
 const testLabel=report.complete?'Revoir mon repérage':guide.answers.length?'Reprendre mon repérage':'Estimer mon niveau';
 setHTML('guide-stage',layout('<button type="button" class="guide-test-entry" data-guide-test>'+icon('steps')+'<span><strong>'+testLabel+'</strong><small>3 à 12 questions, selon vos réponses. Grammaire, vocabulaire et lecture.</small></span><span aria-hidden="true">→</span></button><div class="guide-field-label">Je connais mon point de départ</div>'+levelButtons()+'<p class="guide-note">Les paliers servent à choisir vos exercices. Ils ne constituent pas une certification.</p>',startArt()));
 controls({disabled:!guide.level,back:false,extra:'Ignorer le guide',action:'skip'});
}
function renderPlacement(){
 const previous=guide.reviewing?guide.answers.at(-1):null;
 const q=previous?GUIDE_QUESTIONS.find(item=>item.id===previous.id):nextGuideQuestion(guide.answers);
 if(!q){guide.stage='result';guide.level=placementReport(guide.answers).suggested;persist();render();return;}
 const index=GUIDE_QUESTIONS.findIndex(item=>item.id===q.id);
 setHeading('Votre prise de repères','Une question à la fois. Si vous hésitez, choisissez « Je ne sais pas » plutôt que de deviner.');
 const examples=q.passage?'<blockquote class="guide-passage" lang="en">'+h(q.passage)+'</blockquote>':'';
 let answers=q.choices.map((choice,i)=>{
  const checked=previous?.choice===i;
  const state=previous?(i===q.correct?' is-correct':checked?' is-incorrect':''):'';
  return '<button type="button" class="guide-answer'+state+'" data-guide-answer="'+i+'"'+pressed(checked)+(previous?' disabled':'')+'><span class="guide-answer-letter">'+String.fromCharCode(65+i)+'</span><span lang="en">'+h(choice)+'</span>'+(previous&&i===q.correct?icon('check'):'')+'</button>';
 }).join('');
 answers+='<button type="button" class="guide-answer guide-answer-unknown'+(previous?.choice===-1?' is-incorrect':'')+'" data-guide-answer="-1"'+pressed(previous?.choice===-1)+(previous?' disabled':'')+'>'+icon('eye')+'Je ne sais pas</button>';
 let feedback='';
 if(previous){
  const correct=previous.choice===q.correct;
  feedback='<div id="guide-feedback" class="guide-feedback '+(correct?'is-correct':'is-incorrect')+'" role="status" tabindex="-1"><strong>'+icon(correct?'check':'notes')+(correct?'Bien joué !':'À retenir')+'</strong><p>'+h(q.feedback)+'</p></div>';
 }
 setHTML('guide-stage','<div class="guide-quiz"><div class="guide-quiz-meta"><span>'+h(q.level)+' · '+h(SKILLS[q.skill])+'</span><span>Question '+(index+1)+' · maximum '+GUIDE_QUESTIONS.length+'</span></div>'+examples+'<h3 lang="en">'+h(q.prompt)+'</h3><div class="guide-answers" role="group" aria-label="Réponses proposées">'+answers+'</div>'+feedback+'</div>');
 controls({next:previous?(placementReport(guide.answers).complete?'Voir mon repère':'Question suivante'):'Question suivante',disabled:!previous,extra:'Choisir mon palier',action:'choose'});
}
function renderResult(){
 const report=placementReport(guide.answers);
 if(!report.complete){guide.stage='placement';persist();render();return;}
 setHeading('Votre point de départ.','Un repère provisoire issu de vos réponses, à affiner au fil des séances.');
 const result='<div class="guide-result"><div class="guide-result-mark"><span class="px-icon" data-pixel="path" aria-hidden="true"></span><span>Palier conseillé</span><strong>'+h(report.suggested)+'</strong></div><div class="guide-tier-results">'+report.tiers.map(t=>'<div><span>'+h(t.level)+'</span><span class="guide-tier-dots" aria-hidden="true">'+Array.from({length:t.total},(_,i)=>'<i'+(i<t.correct?' class="is-filled"':'')+'></i>').join('')+'</span><strong>'+t.correct+'/'+t.total+'</strong></div>').join('')+'</div></div>';
 const base=report.tiers[0]?.passed===false?'A2 est le premier palier disponible. Si les bases sont difficiles, commencez par le socle A2 → B1.':'Le repère correspond au plus haut bloc franchi avant un bloc à renforcer.';
 setHTML('guide-stage',layout(result+'<p class="guide-note">'+base+' Ce mini-test écrit ne mesure ni l’oral ni la rédaction et ne valide pas un niveau CECRL. L’évaluation C1 reste séparée.</p><div class="guide-field-label">Confirmez ou ajustez votre palier de travail</div>'+levelButtons(),art('media/english/b2-spelling.webp','Illustration du carnet d’anglais.','study','Vos séances permettront de préciser ce point de départ.')));
 controls({disabled:!guide.level});
}
function renderPreferences(){
 setHeading('Votre rythme, pas celui des autres.','Un programme réaliste commence par le temps dont vous disposez.');
 setHTML('guide-stage',layout('<div class="guide-field-label" id="guide-duration-label">Durée d’une séance</div><div class="guide-durations" role="group" aria-labelledby="guide-duration-label">'+DURATIONS.map(m=>'<button type="button" data-guide-duration="'+m+'"'+pressed(guide.minutes===m)+'><strong>'+m+'</strong><small>min</small></button>').join('')+'</div><div class="guide-fields"><label>Compétence prioritaire<select id="guide-focus"><option value="balanced"'+(guide.focus==='balanced'?' selected':'')+'>Toutes les compétences</option>'+Object.entries(SKILLS).map(([id,label])=>'<option value="'+id+'"'+(guide.focus===id?' selected':'')+'>'+h(label)+'</option>').join('')+'</select></label><label>Objectif du programme<select id="guide-goal">'+LEVELS.filter(level=>LEVELS.indexOf(level)>=LEVELS.indexOf(guide.level)).map(level=>'<option value="'+level+'"'+(guide.goal===level?' selected':'')+'>'+level+'</option>').join('')+'</select></label></div><p class="guide-note">Vous pourrez changer ces paramètres dans Mon parcours à tout moment. Aucune clé API n’est nécessaire pour commencer.</p>',art('media/lexascend-study.webp','Une table de travail et des livres.','study','Une courte séance vaut mieux qu’un programme impossible à tenir.')));
 controls({extra:'Passer la visite des espaces',action:'skip-chapters'});
}
function renderChapter(){
 const chapter=GUIDE_CHAPTERS[guide.chapter],picked=guide.choices[chapter.id];
 setHeading(chapter.title,chapter.lead);
 const selected=chapter.sections.find(s=>s.view===picked);
 const target=chapter.sections.find(s=>s.view===chapter.target);
 const challenge='<div class="guide-challenge"><span class="guide-challenge-label">'+icon('spark')+'À vous de jouer</span><p>'+h(chapter.prompt)+'</p><p id="guide-challenge-feedback" class="guide-challenge-feedback" role="status">'+(selected?(picked===chapter.target?'Exact ! '+h(target.label)+' est le bon endroit.':'Pour cette situation, choisissez plutôt '+h(target.label)+'. '+h(selected.label)+' répond à un autre besoin.'):'Touchez une section pour voir ce qu’elle permet de faire.')+'</p></div>';
 const cards=chapter.sections.map(s=>'<button type="button" class="guide-section" data-guide-section="'+s.view+'"'+pressed(picked===s.view)+'>'+icon(s.glyph)+'<span class="guide-section-copy"><strong>'+h(s.label)+'</strong><small>'+h(s.description)+'</small>'+(picked===s.view?'<span class="guide-section-example"><b>Exemple :</b> '+h(s.example)+'</span>':'')+'</span><span class="guide-section-arrow" aria-hidden="true">'+(picked===s.view?'−':'+')+'</span></button>').join('');
 setHTML('guide-stage',layout(challenge+'<div class="guide-sections" role="group" aria-label="Sections de '+h(chapter.title)+'">'+cards+'</div>',art(chapter.image,chapter.imageAlt,chapter.scene)));
 controls({next:guide.chapter===GUIDE_CHAPTERS.length-1?'Terminer la visite':'Espace suivant',back:guide.mode==='setup'||guide.chapter>0,extra:'Passer au récapitulatif',action:'skip-chapters'});
}
function renderFinish(){
 const setup=guide.mode==='setup';
 const settings=guideSetupSettings(guide);
 setHeading(setup?'Prêt à commencer.':'Votre visite est terminée.',setup?'Voici votre programme de départ. Vous n’avez pas besoin de connaître toutes les sections par cœur.':'Retrouvez les espaces au moment où vous en avez besoin. Votre progression n’a pas été modifiée.');
 const summary=setup&&settings?'<div class="guide-summary"><div><span>Palier de travail</span><strong>'+settings.level+'</strong></div><div><span>Temps par séance</span><strong>'+settings.minutes+' min</strong></div><div><span>Objectif</span><strong>'+settings.goal+'</strong></div><div><span>Priorité</span><strong class="guide-summary-focus">'+h(settings.focus==='balanced'?'Toutes les compétences':SKILLS[settings.focus])+'</strong></div></div>':'';
 const routine='<div class="guide-routine"><h3>Un repère simple pour la suite</h3><div>'+icon('path')+'<span><strong>Mon parcours</strong><small>Pour commencer ou reprendre une séance.</small></span></div><div>'+icon('cards')+'<span><strong>Fiches & carnet d’erreurs</strong><small>Pour mieux retenir ce qui vous résiste.</small></span></div><div>'+icon('progress')+'<span><strong>Bilan & progrès</strong><small>Pour ajuster votre travail, sans vous comparer aux autres.</small></span></div></div>';
 setHTML('guide-stage',layout(summary+routine+(setup?'<p class="guide-note">Le palier n’est pas un certificat. La visite et le repérage n’attribuent ni XP ni résultat C1.</p>':''),art('media/lexascend-architecture.webp','Bibliothèque et escalier, symboles du parcours.','route','Un premier pas, puis un autre.')));
 controls({next:setup?'Commencer ma séance':'Retour à LexAscend',extra:setup?'Enregistrer sans séance':'',action:'save-only'});
}
function render({same=false,focusSelector=''}={}){
 if(!guide)return;
 const progress=guideProgress(guide);
 setText('guide-step-label','Étape '+progress.current+' sur '+progress.total);
 setHTML('guide-progress',Array.from({length:progress.total},(_,i)=>'<i'+(i+1<progress.current?' class="is-done"':i+1===progress.current?' class="is-current"':'')+'></i>').join(''));
 message('');
 if(guide.stage==='start')renderStart();
 else if(guide.stage==='placement')renderPlacement();
 else if(guide.stage==='result')renderResult();
 else if(guide.stage==='preferences')renderPreferences();
 else if(guide.stage==='tour')renderChapter();
 else renderFinish();
 if(!same){$('guide-scroll').scrollTop=0;focus('#guide-title');}
 else if(focusSelector){
  focus(focusSelector);
  if(focusSelector==='#guide-feedback'||focusSelector.startsWith('[data-guide-section='))el().querySelector(focusSelector)?.scrollIntoView({block:'nearest',behavior:'instant'});
 }
}
function advance(stage,{chapter}={}){
 guide.stage=stage;
 if(chapter!==undefined)guide.chapter=chapter;
 guide.reviewing=stage==='placement'&&guide.reviewing;
 // On entering preferences, never plan a goal below the selected palier.
 if(guide.level&&LEVELS.indexOf(guide.goal)<LEVELS.indexOf(guide.level))guide.goal='C1';
 const saved=persist();render();
 if(!saved)message('Impossible de sauvegarder localement. Vous pouvez continuer tant que cette page reste ouverte.');
}
function closeGuide(){
 if(!el().open)return;
 el().close();
}
function finish(start=true){
 if(!guide||guide.stage!=='finish'||done)return;
 done=true;
 if(Number(p().resetVersion||0)!==resetVersion){closeGuide();renderHome();return;}
 const setup=guide.mode==='setup';
 if(setup&&!guideSetupSettings(guide)){done=false;advance('start');return;}
 let applied=false,session=null;
 // A cloud restoration or a previously started session must not be overridden.
 const preserve=hasLearningActivity(p());
 if(setup&&!preserve){
  const result=applyGuideSetup(p(),guide,{start,watchDesks:[...new Set(coachWatchCandidates().map(x=>articleSource(x).desk))]});
  applied=result.applied;session=result.session;
 }
 if(setup&&applied){
  const rec=normalizePlacementRecord({version:GUIDE_VERSION,answers:guide.answers,chosen:guide.level});
  p().onboarding={...p().onboarding,status:'completed',...(rec?{placement:rec}:{})};
 }else if(setup&&p().onboarding.status==='pending'){p().onboarding={...p().onboarding,status:'skipped'};}
 guide.status='completed';const saved=persist();closeGuide();
 if(setup){switchView(start||activeSession(p())?'coach':'dashboard');}
 else renderHome();
 if(!saved)toast('Réglages conservés pour cette page seulement : sauvegarde locale indisponible.','err');
 else if(setup&&preserve)toast('Votre parcours et votre progression existants sont conservés.','info');
 else if(setup&&applied&&start&&!session)toast('Réglages enregistrés ; aucune nouvelle activité disponible pour cette combinaison.','info');
}
function skip(){
 guide.status='skipped';
 if(guide.mode==='setup'&&!hasLearningActivity(p()))p().onboarding={...p().onboarding,status:'skipped'};
 persist();closeGuide();renderHome();
}
function next(){
 if(!guide||done||$('guide-next').disabled)return;
 if(guide.stage==='start'||guide.stage==='result'){if(guide.level)advance('preferences');}
 else if(guide.stage==='placement'){
  if(!guide.reviewing)return;
  guide.reviewing=false;
  const result=placementReport(guide.answers);
  if(result.complete){guide.level=result.suggested;advance('result');}
  else advance('placement');
 }
 else if(guide.stage==='preferences')advance('tour',{chapter:0});
 else if(guide.stage==='tour'){
  if(guide.chapter+1<GUIDE_CHAPTERS.length)advance('tour',{chapter:guide.chapter+1});
  else advance('finish');
 }else finish(true);
}
function back(){
 if(!guide)return;
 if(guide.stage==='placement'||guide.stage==='result')advance('start');
 else if(guide.stage==='preferences')advance(placementReport(guide.answers).complete?'result':'start');
 else if(guide.stage==='tour'&&guide.chapter>0)advance('tour',{chapter:guide.chapter-1});
 else if(guide.stage==='tour'&&guide.mode==='setup')advance('preferences');
 else if(guide.stage==='finish')advance('tour');
}
export function openGuide(trigger){
 if(el().open)return;
 opener=trigger||document.activeElement;done=false;
 resetVersion=Number(p().resetVersion||0);
 const mode=!hasLearningActivity(p())&&p().onboarding?.status!=='completed'?'setup':'tour';
 const old=normalizeGuide(p().onboarding?.guide);
 guide=old?.status==='draft'&&old.mode===mode?old:newGuide(mode);
 document.body.classList.add('lex-guide-open');
 el().showModal();
 const saved=persist();render();
 if(!saved)message('La sauvegarde locale est indisponible.');
}
export function bindGuide(){
 $$('[data-open-guide]').forEach(button=>button.addEventListener('click',()=>openGuide(button)));
 $('guide-close').addEventListener('click',()=>{persist();closeGuide();});
 el().addEventListener('cancel',e=>{e.preventDefault();persist();closeGuide();});
 el().addEventListener('close',()=>{
  if(el().open)return;
  document.body.classList.remove('lex-guide-open');
  renderHome();
  if(opener?.isConnected&&opener.getClientRects().length)opener.focus({preventScroll:true});
  opener=null;guide=null;
 });
 $('guide-next').addEventListener('click',next);
 $('guide-back').addEventListener('click',back);
 $('guide-extra').addEventListener('click',()=>{
  const action=$('guide-extra').dataset.action;
  if(action==='skip'){skip();return;}
  if(action==='choose')advance('start');
  else if(action==='skip-chapters')advance('finish');
  else if(action==='save-only')finish(false);
 });
 $('guide-stage').addEventListener('click',event=>{
  if(!guide||done)return;
  const b=event.target.closest('button');
  if(!b||b.disabled)return;
  if(b.hasAttribute('data-guide-test')){
   const report=placementReport(guide.answers);
   if(report.complete){guide.level=guide.level||report.suggested;advance('result');}
   else{guide.reviewing=false;advance('placement');}
  }
  else if(b.hasAttribute('data-guide-level')){
   const v=b.dataset.guideLevel;if(!LEVELS.includes(v))return;
   guide.level=v;if(LEVELS.indexOf(guide.goal)<LEVELS.indexOf(v))guide.goal='C1';
   const saved=persist();render({same:true,focusSelector:'[data-guide-level="'+v+'"]'});if(!saved)message('Sauvegarde locale indisponible.');
  }else if(b.hasAttribute('data-guide-answer')&&guide.stage==='placement'&&!guide.reviewing){
   const q=nextGuideQuestion(guide.answers),updated=q&&addGuideAnswer(guide.answers,q.id,Number(b.dataset.guideAnswer));
   if(!updated)return;
   guide.answers=updated;guide.reviewing=true;const saved=persist();render({same:true,focusSelector:'#guide-feedback'});if(!saved)message('Sauvegarde locale indisponible.');
  }else if(b.hasAttribute('data-guide-duration')){
   const v=Number(b.dataset.guideDuration);if(!DURATIONS.includes(v))return;
   guide.minutes=v;const saved=persist();render({same:true,focusSelector:'[data-guide-duration="'+v+'"]'});if(!saved)message('Sauvegarde locale indisponible.');
  }else if(b.hasAttribute('data-guide-section')&&guide.stage==='tour'){
   const v=b.dataset.guideSection,chapter=GUIDE_CHAPTERS[guide.chapter];if(!chapter.sections.some(s=>s.view===v))return;
   if(guide.choices[chapter.id]===v)delete guide.choices[chapter.id];else guide.choices[chapter.id]=v;
   const saved=persist();render({same:true,focusSelector:'[data-guide-section="'+v+'"]'});if(!saved)message('Sauvegarde locale indisponible.');
  }
 });
 $('guide-stage').addEventListener('change',event=>{
  if(!guide||guide.stage!=='preferences')return;
  if(event.target.id==='guide-focus')guide.focus=event.target.value;
  else if(event.target.id==='guide-goal')guide.goal=event.target.value;
  else return;
  persist();
 });
}
