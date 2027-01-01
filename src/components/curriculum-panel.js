import {recommendImmersion} from '../services/immersion-progress.js';
import { nextSimulation,caseEntry } from "../services/simulation-engine.js";
import { focusSimulation } from "../pages/simulations.js";
import {focusOralTask,focusImmersion,selectConversationTab} from '../pages/oral-lab.js';
import { ENGLISH_LESSONS, findEnglishLesson, englishCover, KINDS } from '../data/english.js';
import { ACADEMY_MOOCS, ACADEMY_CULTURE, ACADEMY_COMMERCIAL, courseById } from '../data/academy.js';
import { courseProgress, chapterPassed, editCourse } from '../services/academy-progress.js';
import { lessonProgress } from '../services/english-progress.js';
import { DOMAIN_LABELS, PREREQUISITES, programPlan, lessonEvidence, recommendLessons, recommendCourses, periodReport } from '../services/unified-curriculum.js';
import { dayKey, taskFor, recommendedLevel, LEVELS } from '../services/adaptive-engine.js';
import { appState } from '../state/store.js';
import { switchView } from '../app/navigation.js';
import { $, escHtml as h } from '../utils/dom.js';

const label={unobserved:'À découvrir',review:'À revoir',practiced:'En consolidation',consolidated:'Consolidé'};
const openButton=(id,domain,txt='Ouvrir →')=>`<button class="curriculum-link" type="button" data-curriculum-open="${h(id)}" data-curriculum-domain="${domain}">${h(txt)}</button>`;
export function openCurriculum(id,domain,chapter){
 const p=appState.profile;
 if(domain==='english'){if(!findEnglishLesson(id))return;appState.englishOpenId=id;switchView('english');return;}
 if(domain==='watch'){switchView('watch');return;}
 if(domain==='simulation'){focusSimulation(id);switchView('simulations');return;}
 if(domain==='immersion'){focusImmersion(id);switchView('conversation');selectConversationTab('lab');return;}
 if(domain==='oral'){focusOralTask(id);switchView('conversation');selectConversationTab('lab');return;}
 const c=courseById(id);if(!c)return;
 if(Number.isInteger(chapter))editCourse(p.academy,c).position=chapter;
 else{const next=c.chapters.findIndex((_,i)=>!chapterPassed(p.academy,c,i));if(next!==-1)editCourse(p.academy,c).position=next;}
 if(domain==='mooc'&&ACADEMY_MOOCS.includes(c)){appState.moocOpenId=id;switchView('moocs');}
 else if(domain==='culture'&&ACADEMY_CULTURE.includes(c)){appState.cultureOpenId=id;appState.cultTab='essays';switchView('culture');}
 else if(domain==='commercial'&&ACADEMY_COMMERCIAL.includes(c)){appState.commercialOpenId=id;appState.cultTab='comm';switchView('culture');}
}
function reportHTML(state,day,days){
 const r=periodReport(state,day,days,taskFor);
 return `<div class="curriculum-report"><h3>${days} derniers jours</h3>${r.observations?`<div class="curriculum-report-stats"><div><strong>${r.days}</strong><span>jours actifs</span></div><div><strong>${r.observations}</strong><span>activités observées</span></div><div><strong>${r.accuracy===null?'—':r.accuracy+' %'}</strong><span>réussite objective · ${r.objective} essais</span></div></div><dl class="curriculum-domain-list">${Object.entries(r.domains).filter(([,n])=>n).map(([d,n])=>`<div><dt>${h(DOMAIN_LABELS[d])}</dt><dd>${n}</dd></div>`).join('')}</dl><p class="text-xs text-muted">Culture et droit : ${r.knowledge? r.knowledgeAccuracy+' % sur '+r.knowledge+' réponses de contenu':'aucune réponse de contenu'} · ${r.practice} productions non notées · ${r.self} auto-évaluations · ${r.ai} corrections IA.</p>`:'<p class="text-sm text-muted">Pas encore d’activité observée pour cette période.</p>'}</div>`;
}
export function renderCurriculum(){
 const root=$('coach-curriculum');if(!root)return;
 const opened=[...root.querySelectorAll('details[open]')].map(e=>e.id);
 const p=appState.profile,s=p.adaptive,day=dayKey(),plan=programPlan(s,day);
 const target=LEVELS[Math.min(LEVELS.indexOf(recommendedLevel(s,'grammar')),LEVELS.indexOf(plan.phases[plan.stage].level))];
 const lessons=recommendLessons(s,p,day,target);
 const recommendation=lessons[0],courseRecommendations=['mooc','culture'].flatMap(d=>recommendCourses(p,d).map(c=>({c,d})));
 const immersion=recommendImmersion(p.immersion,s.settings.level);
 const dossier=nextSimulation(p.simulations,s.settings.level),dossierState=caseEntry(p.simulations,dossier.id);
 const total=ENGLISH_LESSONS.filter(l=>lessonEvidence(s,l).status==='consolidated').length;
 const active=ENGLISH_LESSONS.filter(l=>lessonEvidence(s,l).status==='review').length;
 root.innerHTML=`<section class="coach-panel curriculum-panel">
  <header class="curriculum-heading"><div><p class="section-eyebrow">ITINÉRAIRE</p><h2 class="font-serif text-2xl">Une progression, quatre temps.</h2><p class="text-sm text-muted">Programme indicatif de 12 semaines · ajusté selon vos réponses, pas en fonction des XP.</p></div><span class="curriculum-week">${plan.started?'Semaine '+plan.week:'Avant le départ'}</span></header>
  <div class="curriculum-phases">${plan.phases.map((phase,i)=>`<div class="curriculum-phase ${i===plan.stage?'is-current':''}" ${i===plan.stage?'aria-current="step"':''}><span class="curriculum-pixels" aria-hidden="true">${Array.from({length:3},(_,j)=>`<i class="${i===plan.stage&&plan.started&&j<plan.week-phase.first+1?'filled':''}"></i>`).join('')}</span><span class="text-xs">Sem. ${phase.first}–${phase.last} · ${phase.level}</span><strong>${h(phase.title)}</strong></div>`).join('')}</div>
  <p class="text-xs text-muted">${plan.elapsed>=12?'Les 12 semaines sont écoulées ; les consolidations restent ouvertes. ':'Une phase indique un objectif de travail, jamais un changement de niveau automatique. '}Palier de travail recommandé en anglais général : <strong>${target}</strong>.</p>
  <h3 class="font-serif text-xl curriculum-subhead">À étudier ensuite</h3><div class="curriculum-recommendations">
  ${recommendation?`<article><img src="${englishCover(recommendation)}" alt="" loading="lazy"><div><p class="academy-meta">${recommendation.level} · ${h(KINDS[recommendation.kind])}</p><h4>${h(recommendation.title)}</h4><p class="text-xs text-muted">${h(label[lessonEvidence(s,recommendation).status])} · ${h(recommendation.goal)}</p>${openButton(recommendation.id,'english')}</div></article>`:''}
  ${courseRecommendations.map(({c,d})=>`<article><img src="./media/academy/${h(c.cover)}.webp" alt="" loading="lazy"><div><p class="academy-meta">${h(DOMAIN_LABELS[d])}</p><h4 lang="en">${h(c.title)}</h4><p class="text-xs text-muted">${courseProgress(p.academy,c).done}/${c.chapters.length} chapitres réussis</p>${openButton(c.id,d)}</div></article>`).join('')}
  <article class="curriculum-brief"><div><p class="academy-meta">Veille anglophone</p><h4>Read, question, brief.</h4><p class="text-xs text-muted">Une publication officielle, une synthèse personnelle. Aucune note automatique.</p>${openButton('watch','watch','Explorer la veille →')}</div></article></div>
  <p class="text-sm">${openButton("oral","oral","Travailler l’écoute et la voix au laboratoire →")}</p>
  <div class="sim-curriculum-callout"><div><p class="section-eyebrow">Immersion · ${immersion.level} · ~${immersion.minutes} min</p><h3 lang="en">${h(immersion.title)}</h3><p class="text-xs text-muted">Conversation scénarisée, réponses personnelles à l’oral ou à l’écrit.</p></div>${openButton(immersion.id,"immersion","Pratiquer en situation →")}</div>
  <div class="sim-curriculum-callout"><div><p class="section-eyebrow">Mise en situation · ${dossier.level} · ~${dossier.minutes} min</p><h3 lang="en">${h(dossier.title)}</h3><p class="text-xs text-muted">Une affaire complète à traiter à part, avec décisions, pièces et livrable non noté.</p></div>${openButton(dossier.id,"simulation",dossierState.current&&!dossierState.current.completed?"Reprendre le dossier →":"Ouvrir le dossier →")}</div>
  <details id="curriculum-map" class="curriculum-details"><summary><span>Carte des notions & prérequis</span><span class="text-xs text-muted">${total} consolidées · ${active} à revoir</span></summary>
  <p class="text-xs text-muted">Une notion est consolidée après au moins 3 exercices distincts, au moins 80 % de derniers résultats corrects, aucune erreur restante parmi les exercices observés et une réussite répétée à 2 jours d’intervalle minimum. Les dictées audio et productions libres ne sont pas incluses. Les prérequis sont conseillés, jamais bloquants.</p>
  <div class="curriculum-map-grid">${LEVELS.map(level=>`<section><h3>${level}</h3>${ENGLISH_LESSONS.filter(l=>l.level===level).map(l=>{
   const e=lessonEvidence(s,l),pr=lessonProgress(p.english,l),req=(PREREQUISITES[l.id]||[]).map(id=>findEnglishLesson(id));
   return `<article class="curriculum-node"><div class="curriculum-node-top"><span class="curriculum-dot ${e.status}" aria-label="${h(label[e.status])}"></span><strong>${h(l.title)}</strong></div><p class="text-xs text-muted">${h(label[e.status])} · ${pr.correct}/${pr.total} exercices réussis${e.distinct?' · '+e.distinct+' observés':''}</p>${req.length?`<div class="curriculum-prereq">Prérequis : ${req.map(x=>openButton(x.id,'english',x.level+' '+x.title)).join(' · ')}</div>`:''}${openButton(l.id,'english','Étudier →')}</article>`;
  }).join('')}</section>`).join('')}</div></details>
  <details id="curriculum-reports" class="curriculum-details"><summary><span>Bilans hebdomadaire & mensuel</span><span class="text-xs text-muted">Données réelles</span></summary><p class="text-xs text-muted">Observations datées depuis l’intégration ; une première réponse par exercice et par jour. Ni les anciens XP ni les notes de contenu ne sont convertis en niveau d’anglais. Historique limité aux 2 000 dernières observations du coach.</p><div class="curriculum-reports">${reportHTML(s,day,7)}${reportHTML(s,day,30)}</div></details>
 </section>`;
 root.querySelectorAll('details').forEach(e=>e.open=opened.includes(e.id));
 root.querySelectorAll('[data-curriculum-open]').forEach(b=>b.onclick=()=>openCurriculum(b.dataset.curriculumOpen,b.dataset.curriculumDomain));
}
