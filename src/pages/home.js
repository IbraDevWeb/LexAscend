import {findEnglishLesson} from '../data/english.js';
import {getFlashcards} from '../state/content.js';
import {todayKey} from '../utils/format.js';
import {selectSettingsTab} from '../components/profile.js';
import {coachWatchCandidates} from './watch.js';
import {articleSource} from '../services/watch.js';
import { motionOnboarding } from "../components/motion.js";
import { appState } from '../state/store.js';
import { $, $$, setText, setHTML, on } from '../utils/dom.js';
import { switchView } from '../app/navigation.js';
import { saveState } from '../services/storage.js';
import { learningReport } from '../services/learning-analytics.js';
import { planSession, previewSession, reviewCounts, dayKey } from '../services/adaptive-engine.js';
import { activeSession, hasLearningActivity, shouldOnboard, onboardingSelection } from '../services/onboarding.js';
import { dailyPlanHTML } from '../components/daily-route.js';
import { completedToday } from '../services/daily-route.js';
import { placementReport } from '../services/guide.js';

let step=1, lastProfile=null, directConfiguration=false;
const selected=name=>document.querySelector('input[name="'+name+'"]:checked')?.value;
const show=(id,visible)=>{const el=$(id);if(el)el.hidden=!visible;};
function resetFlow() {
  step=1;directConfiguration=false;
  document.querySelector('input[name="welcome-level"][value="unknown"]').checked=true;
  document.querySelector('input[name="welcome-duration"][value="10"]').checked=true;
  $('welcome-focus').value='balanced';
  setText('welcome-message','');
}
function renderStep() {
  show('welcome-step-one',step===1);show('welcome-step-two',step===2);
  setText('welcome-step-indicator','Étape '+step+' sur 2');
  $('welcome-step-bar')?.classList.toggle('is-filled',step===2);
  if(shouldOnboard(appState.profile)){
    const target=directConfiguration?'welcome-actions-'+(step===1?'one':'two'):'welcome-guide-actions';
    $(target)?.append($('btn-start-guided'));
  }
  if(step===2) {
    const unknown=selected('welcome-level')==='unknown';
    setText('welcome-mode-note',unknown?'Le premier bilan dure jusqu’à 12 min ; le rythme choisi sera utilisé pour les séances suivantes. Il ne certifie pas votre niveau.':'Le palier est un repère de départ, pas une évaluation. Vous pourrez modifier votre rythme à tout moment.');
    $('welcome-begin').firstChild.textContent=unknown?'Lancer le bilan ':'Lancer ma séance ';
  }
}
function persistChoice(status) {
  appState.profile.onboarding={...appState.profile.onboarding,status};
  saveState(true,{cloud:false});
}
function begin() {
  const p=appState.profile;
  const choice=onboardingSelection(selected('welcome-level'),Number(selected('welcome-duration')),$('welcome-focus').value);
  if(!choice){setText('welcome-message','Choisissez un palier et une durée.');return;}
  if(activeSession(p)){persistChoice('completed');switchView('coach');return;}
  p.adaptive.settings={...choice.settings};
  const session=planSession(p.adaptive,p,dayKey(),choice.mode,{watchDesks:[...new Set(coachWatchCandidates().map(x=>articleSource(x).desk))]});
  if(!session){setText('welcome-message','Aucun nouvel exercice disponible pour ces réglages. Choisissez un autre palier ou ouvrez le parcours.');return;}
  persistChoice('completed');
  switchView('coach');
}
export function bindHome() {
  document.addEventListener('lex:watch-ready',()=>{if(appState.currentView==='dashboard')renderHome();});
  on('dash-english-resume','click',()=>{appState.englishOpenId=findEnglishLesson(appState.profile.english?.lastLesson)?.id||null;switchView('english');});
  on('dash-downloads','click',()=>{$('btn-open-profile')?.click();selectSettingsTab('audio',{focus:true});});
  on('welcome-config-direct','click',()=>{directConfiguration=true;renderHome();$('welcome-step-one').querySelector('input:checked')?.focus();});
  on('welcome-back-to-guide','click',()=>{directConfiguration=false;renderHome();$('welcome-guide-start')?.focus();});
  on('welcome-next','click',()=>{if(!selected('welcome-level'))return;step=2;renderStep();motionOnboarding(step);$('welcome-step-two').querySelector('input:checked')?.focus();});
  on('welcome-back','click',()=>{step=1;renderStep();motionOnboarding(step);$('welcome-step-one').querySelector('input:checked')?.focus();});
  on('welcome-begin','click',begin);
  on('welcome-reopen','click',()=>{if(hasLearningActivity(appState.profile)){switchView('coach');return;}persistChoice('pending');resetFlow();directConfiguration=true;renderHome();$('welcome-step-one').querySelector('input:checked')?.focus();});
}
export function renderHome() {
  const p=appState.profile;
  if(lastProfile!==p){resetFlow();lastProfile=p;}
  const welcome=shouldOnboard(p), active=activeSession(p), started=hasLearningActivity(p);
  show('welcome-flow',welcome&&directConfiguration);
  show('welcome-guide-intro',welcome&&!directConfiguration);
  show('welcome-reopen',!welcome&&!started);
  show('guide-home-reopen',!welcome);
  setText('welcome-guide-label',p.onboarding?.guide?.status==='draft'&&p.onboarding.guide.mode==='setup'?'Reprendre le guide':'Commencer le guide');
  document.body.classList.toggle('lex-new-learner',!started);
  if(!welcome)$('dash-session-actions')?.prepend($('btn-start-guided'));
  show('dash-session-actions',!welcome);
  $('btn-start-guided')?.classList.toggle('lex-secondary-hero',welcome);
  $('dash-session-actions')?.classList.toggle('lex-welcome-secondary',welcome);
  $('view-dashboard')?.classList.toggle('lex-home-new',welcome);
  setText('dash-kicker',welcome?(directConfiguration?'Configuration du parcours':'Votre guide de découverte'):active?'Séance en cours':'Programme personnel');
  setText('dash-hero-title',welcome?(directConfiguration?'Votre première séance.':'Apprendre, un pas à la fois.'):active?'Reprendre votre séance.':started?'Votre séance du jour.':'Commencer votre parcours.');
  setText('dash-hero-intro',welcome?(directConfiguration?'Choisissez votre point de départ. Le parcours s’adaptera à vos réponses.':'Faites connaissance avec LexAscend, choisissez votre palier et préparez votre première séance.'):active?'Votre programme est conservé. Continuez à votre rythme.':'Des activités adaptées à vos réponses et à votre temps disponible.');
  setText('dash-guided-label',welcome?(directConfiguration?'Passer et ouvrir le parcours':'Passer le guide'):active?'Reprendre ma séance':'Préparer ma séance');
  setText('dash-guided-duration',welcome||active?'':'· '+p.adaptive.settings.minutes+' min');
  if(welcome) setText('dash-reco','Premiers exercices disponibles sans clé API.');
  else if(active) setText('dash-reco',active.steps.filter(x=>x.status==='done').length+' activité(s) effectuée(s) sur '+active.steps.length+'.');
  else {
    const counts=reviewCounts(p.adaptive,p);
    setText('dash-reco',counts.due?counts.due+' révision(s) à échéance. Le programme sélectionne celles qui tiennent dans votre séance.':p.adaptive.attempts.length?'Votre parcours s’appuie sur vos réponses observées.':started?'Prêt à construire votre prochain programme.':'Choisissez une durée et commencez à votre rythme.');
  }
  const lastLesson=findEnglishLesson(p.english?.lastLesson);
  setText('dash-english-label',lastLesson?'Reprendre mon cours':'Étudier l’anglais');
  setText('dash-english-detail',lastLesson?lastLesson.level+' · '+lastLesson.title:'Manuel · A2 à C1');
  const due=getFlashcards().filter(card=>{const state=p.fcSM2?.[card.id];return !!state?.due&&state.due<=todayKey();}).length;
  setText('dash-review-detail',due?due+' fiche'+(due>1?'s':'')+' à réviser':'Fiches et mémorisation');
  const todayDone=completedToday(p.adaptive,dayKey());
  show('dash-plan-preview',!welcome);
  renderStep();
  if(appState.currentView==='dashboard'){
    if(!welcome){
      const plan=active||previewSession(p.adaptive,p,dayKey(),'daily',{watchDesks:[...new Set(coachWatchCandidates().map(x=>articleSource(x).desk))]});
      setHTML('dash-plan-preview',dailyPlanHTML(plan,{compact:true}));
      if(!active&&todayDone){setText('dash-hero-title','Votre séance du jour est terminée.');setText('dash-guided-label','Préparer une séance supplémentaire');setText('dash-kicker','Objectif quotidien atteint');}
    }
    const r=learningReport(p,30);
    setHTML('dash-learning-evidence',r.total.observations?
      '<div class="lex-learning-metrics"><div><strong>'+r.total.distinct+'</strong><span>Activités pratiquées</span></div><div><strong>'+r.activeDays+'</strong><span>Jours actifs</span></div>'+(r.total.objectiveCount>=3?'<div><strong>'+r.total.score+' %</strong><span>Score objectif · n='+r.total.objectiveCount+'</span></div>':'')+'</div><p class="lex-summary-note">Observations des 30 derniers jours. '+(r.total.objectiveCount<3?'Encore quelques réponses pour afficher un score objectif.':'Les notes IA restent à part.')+'</p>':
      '<div class="lex-empty-progress"><p>'+(started?'Pas encore d’observations sur les 30 derniers jours.':'Votre progression commence ici.')+'</p><small>Vos réponses alimenteront ce bilan, sans score fictif ni classement imposé.</small></div>');
  }
  const placement=p.onboarding?.placement;
  const rep=placement?placementReport(placement.answers):null;
  show('dash-placement-note',!!rep?.complete);
  if(rep?.complete)setText('dash-placement-note','Repérage initial : '+rep.suggested+' conseillé, '+placement.chosen+' choisi. Non certifié.');
  show('dash-assessment-details',!!p.assessmentHistory?.length||!!p.diagnostic);
}
