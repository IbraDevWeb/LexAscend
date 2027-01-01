import {collectWithFeedback} from '../components/knowledge-capture.js';
import {taskCapture,topicCapture} from '../services/knowledge-cards.js';
import {mountPersonalization} from '../components/personalization-panel.js';
import {oralItemFor} from '../data/oral-lab.js';
import {openCurriculum} from '../components/curriculum-panel.js';
import { motionExport, motionTabs, setLoadingMotion } from "../components/motion.js";
import { appState } from '../state/store.js';
import { switchView } from '../app/navigation.js';
import { saveState } from '../services/storage.js';
import { TASKS,SKILLS,taskFor,planRemediation,isFinished,dayKey } from '../services/adaptive-engine.js';
import { TOPICS,topicForTask } from '../data/pedagogy.js';
import { learningReport,reportCSV,observedErrors,PERIODS } from '../services/learning-analytics.js';
import { WRITING_CASES,RUBRIC,writingCase,validateDraft,changedDraft,normalizeWritingRating,WRITING_SYSTEM,ratingPayload,recordFirstRating,recordRevisionRating,writingSummary,totalScore } from '../services/writing-lab.js';
import { getApiKey,callGemini } from '../services/gemini.js';
import { trackPractice } from '../services/adaptive-tracking.js';
import { printSection } from '../utils/print.js';
import { safeParseJSON } from '../utils/format.js';
import { $, $$, escHtml as h,setHTML,setText,on } from '../utils/dom.js';
let tab='report',days=30,topic='falsefriends',errorStatus='open',errorTopic='all',page=0;
let lab=null,pending=null,generation=0;
const btn=(id,label,primary=false,attrs='')=>`<button type="button" id="${id}" class="${primary?'coach-primary':'coach-secondary'}" ${attrs}>${label}</button>`;
const date=d=>d?d.split('-').reverse().join('/'):'—';
const pct=v=>v===null||v===undefined?'—':v+' %';
const points=v=>v===null||v===undefined?'—':(v>0?'+':'')+v+' pts';
const tone=v=>v===null?'text-muted':v>=80?'text-oxford':v<70?'text-burgundy':'text-gold';
const statusLabels={open:'À retravailler',review:'En consolidation',consolidated:'Consolidée'};
const report=()=>learningReport(appState.profile,days);
function setTab(next){if(!['report','errors','lessons','writing'].includes(next))return;if(tab==='writing'&&next!=='writing')cancelWriting();tab=next;renderPedagogy();}
export function openPedagogyTopic(id){if(!Object.hasOwn(TOPICS,id))return;topic=id;tab='lessons';switchView('pedagogy');}
export function openWritingLab(id){if(id&&writingCase(id)){lab=freshLab(id);}tab='writing';switchView('pedagogy');}
export function openPedagogyErrors(){tab='errors';page=0;switchView('pedagogy');}
function cancelWriting(){generation++;if(pending){pending.abort();pending=null;}if(lab)lab.busy=false;}
export function leavePedagogy(){cancelWriting();lab=null;setHTML("ped-content","");}
function currentReport(){return report();}
function downloadCsv(r){
 const blob=new Blob([reportCSV(r,writingSummary(appState.profile.pedagogy,r.start,r.today))],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download='lexascend-bilan-'+r.today+'.csv';a.click();motionExport($('ped-export'));setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function reportCard(label,value,note){return `<div class="ped-stat"><p>${h(label)}</p><strong>${h(String(value))}</strong><span>${h(note)}</span></div>`;}
function scoreCell(x){return `<strong class="${tone(x.score)}">${pct(x.score)}</strong><small>${x.objectiveCount} item(s) objectif(s)</small>`;}
function bars(r){
 return `<div class="ped-week-chart" aria-label="Évolution des scores d'entraînement par semaine">${r.weeks.map(x=>`<div class="ped-week"><div class="ped-week-value">${pct(x.score)}</div><div class="ped-week-track"><div class="ped-week-bar ${x.score===null?'ped-bar-empty':''}" style="height:${x.score===null?100:x.score}%" title="${x.n} items objectifs"></div></div><div class="ped-week-label">${h(x.end.slice(8)+'/'+x.end.slice(5,7))}<span>n=${x.n}</span></div></div>`).join('')}</div>`;
}
function renderReport(){
 const r=currentReport(),w=writingSummary(appState.profile.pedagogy,r.start,r.today);
 setHTML('ped-content',`<div class="space-y-5"><section class="ped-panel card-paper">
 <div class="ped-title-row"><div><h2 class="font-serif text-2xl">Votre progression observée</h2><p class="text-xs text-muted mt-1">Du ${date(r.start)} au ${date(r.today)} · dernière réponse objective par item distinct.</p></div><div class="flex flex-wrap gap-2 no-print">${btn('ped-export','Exporter CSV')}${btn('ped-print','Imprimer / PDF')}</div></div>
 <div class="ped-kpis">${reportCard('Score objectif',pct(r.total.score),r.total.objectiveCount+' items distincts notés')}${reportCard('Couverture',r.total.distinct+' / '+r.total.available,'Items distincts pratiqués')}${reportCard('Jours actifs',r.activeDays,'Avec observation enregistrée')}${reportCard('Variation comparable',points(r.comparison.delta),r.comparison.matched+' items communs aux deux périodes')}</div>
 <p class="text-xs text-muted mt-3">${r.comparison.delta===null?'Variation non calculée : au moins 3 mêmes items objectivement notés sont nécessaires sur les deux périodes.':'Comparaison à difficulté et item constants : moyenne des écarts sur les mêmes items, entre la période actuelle et la précédente.'} Les absences de données ne valent pas 0 %.</p>
 </section>
 <div class="ped-report-columns"><section class="ped-panel card-paper"><h2 class="font-serif text-xl">Tendance des réponses</h2><p class="text-xs text-muted mt-1">Score descriptif par bloc de 7 jours · n = items objectifs distincts. La composition des tâches peut varier.</p>${bars(r)}<p class="text-xs text-muted">Le niveau C1 ne peut pas être déduit de cette courbe.</p></section>
 <section class="ped-panel card-paper"><h2 class="font-serif text-xl">Vos 3 priorités</h2><div class="space-y-3 mt-4">${r.priorities.length?r.priorities.map(t=>`<div class="ped-priority"><strong>${h(t.label)}</strong><p class="text-xs text-muted">${t.activeErrors} erreur(s) active(s), ${t.review} en consolidation · ${h(TOPICS[t.id].action)}</p><button type="button" class="ped-link" data-ped-open-topic="${h(t.id)}">Travailler ce thème →</button></div>`).join(''):'<p class="text-sm text-muted">Pas de lacune suffisamment documentée pour une priorité. Effectuez une séance ou explorez les mini-leçons.</p>'}${r.unseen.length?`<p class="text-xs text-muted">Compétences sans observation sur la période : ${h(r.unseen.map(x=>x.label).join(', '))}.</p>`:''}</div></section></div>
 <section class="ped-panel card-paper"><h2 class="font-serif text-xl">Compétences</h2><div class="ped-skills mt-4">${r.skills.map(x=>`<div class="ped-skill"><p class="font-medium text-sm">${h(x.label)}</p><div class="ped-skill-score">${scoreCell(x)}</div>${x.score===null?'':`<div class="coach-meter"><i style="width:${x.score}%"></i></div>`}<p class="text-xs text-muted">${h(x.status)} · ${x.distinct}/${x.available} items pratiqués</p><p class="text-xs">IA : ${x.aiCount?pct(x.aiScore)+' ('+x.aiCount+')':'—'} · auto-éval. : ${x.selfCount} · sans note : ${x.practiceCount}</p><p class="text-xs text-muted">Écart comparable : ${points(x.delta)} (n=${x.matched})</p></div>`).join('')}</div><p class="text-xs text-muted mt-3">Les auto-évaluations et les notes Gemini ne sont pas incluses dans le score objectif.</p></section>
 <section class="ped-panel card-paper"><h2 class="font-serif text-xl">Paliers des exercices</h2><p class="text-xs text-muted mt-1">Étiquettes locales des exercices, pas niveaux certifiés. Les activités sans étiquette n’apparaissent pas ici.</p><div class="ped-levels mt-3">${r.difficulties.map(x=>`<div><span class="font-medium">${h(x.id)}</span><strong class="${tone(x.score)}">${pct(x.score)}</strong><span class="text-xs text-muted">n=${x.objectiveCount} · ${x.distinct}/${x.available} explorés</span></div>`).join('')}</div></section>
 <section class="ped-panel card-paper"><div class="ped-title-row"><div><h2 class="font-serif text-xl">Analyse par notion</h2><p class="text-xs text-muted mt-1">Échantillon limité sous trois items distincts. Les erreurs actives et les consolidations portent sur tout l’historique conservé.</p></div>${btn('ped-open-errors','Voir les lacunes →')}</div><div class="ped-table-wrap"><table class="ped-table"><thead><tr><th>Notion</th><th>Score objectif</th><th>Erreurs actives</th><th>Consolidées</th><th></th></tr></thead><tbody>${r.topics.map(t=>`<tr><th scope="row">${h(t.label)}<small>${h(t.status)}</small></th><td>${pct(t.score)}<small>n=${t.objectiveCount}</small></td><td>${t.activeErrors}${t.recurring?`<small>${t.recurring} récurrente(s)</small>`:''}</td><td>${t.consolidated}</td><td><button type="button" class="ped-link" data-ped-open-topic="${h(t.id)}">Étudier →</button></td></tr>`).join('')}</tbody></table></div></section>
 <section class="ped-panel card-paper"><div class="ped-title-row"><div><h2 class="font-serif text-xl">Rédaction : premier jet / révision</h2><p class="text-xs text-muted mt-1">Notes formatives IA de l’atelier, séparées de tous les résultats objectifs.</p></div>${btn('ped-open-writing','Ouvrir l’atelier →',true)}</div><div class="ped-kpis ped-kpis-three mt-4">${reportCard('Premiers jets notés',w.count,'Grille commune, 4 critères')}${reportCard('Révisions notées',w.pairs,'Paires sur la même consigne')}${reportCard('Écart moyen IA',points(w.delta),'Descriptif, non certifiant')}</div>${w.rows.length?`<div class="ped-table-wrap"><table class="ped-table"><thead><tr><th>Consigne</th><th>Date</th><th>Premier jet</th><th>Révision</th></tr></thead><tbody>${w.rows.slice(0,8).map(x=>`<tr><th>${h(writingCase(x.task).title)}</th><td>${date(x.day)}</td><td>${totalScore(x.first)}/100</td><td>${x.second?totalScore(x.second)+'/100 · '+points(totalScore(x.second)-totalScore(x.first)):'—'}</td></tr>`).join('')}</tbody></table></div>`:''}</section></div>`);
 on('ped-export','click',()=>downloadCsv(r));on('ped-print','click',()=>printSection('pedagogy'));on('ped-open-errors','click',()=>setTab('errors'));on('ped-open-writing','click',()=>setTab('writing'));bindTopicLinks();
}
function bindTopicLinks(){$$('[data-ped-oral-task]').forEach(b=>on(b,'click',()=>openCurriculum(b.dataset.pedOralTask,'oral')));$$('[data-ped-english-lesson]').forEach(b=>on(b,'click',()=>openCurriculum(b.dataset.pedEnglishLesson,'english')));$$('[data-ped-open-topic]').forEach(b=>on(b,'click',()=>openPedagogyTopic(b.dataset.pedOpenTopic)));}
function errorTitle(t){return t.kind==='dictation'?t.title:t.q||t.title||t.label;}
function errorCard(e){
 const t=taskFor(e.key),l=TOPICS[e.topic],answer=t.domain==='oral'?(oralItemFor(t)?.questions||[]).map(q=>q.type==='choice'?q.options[q.correct]:q.answers.join(' / ')).join(' · '):t.opts?.[t.a]??(t.kind==='dictation'?t.text:t.answer||'');
 return `<article class="ped-error-card"><div class="ped-title-row"><span class="ped-chip ped-chip-${e.status}">${h(statusLabels[e.status])}</span><span class="text-xs text-muted">${e.recurring?'Récurrente · ':''}${e.failures} échec(s) à des dates distinctes</span></div><p class="text-xs text-oxford font-medium">${h(l?.title||t.title)} · ${h(t.label)}</p><h3 class="font-serif text-lg">${h(errorTitle(t))}</h3><div class="ped-error-meta"><div><span>Dernière erreur</span><strong>${date(e.lastFailure)}</strong></div><div><span>Dernière note</span><strong class="${tone(e.score)}">${pct(e.score)}</strong></div><div><span>Révision prévue</span><strong>${date(e.due)}</strong></div></div><p class="text-xs text-muted">${e.laterSuccesses} réussite(s) à des dates distinctes après le dernier échec.</p><details class="ped-feedback-lesson"><summary>Voir la correction et le point à retenir</summary>${e.selected!==undefined&&t.opts?`<p><strong>Votre choix lors de la dernière erreur :</strong> ${h(t.opts[e.selected])}</p>`:''}<p><strong>Attendu :</strong> <span lang="en">${h(answer)}</span></p><p>${h(t.explanation||l?.rule||'')}</p>${l?`<p><strong>À retenir :</strong> ${h(l.action)}</p>`:''}</details>${t.domain==='oral'?`<button type="button" class="coach-secondary" data-ped-oral-task="${h(t.key)}">Réécouter au laboratoire →</button>`:t.lessonId?`<button type="button" class="coach-secondary" data-ped-english-lesson="${h(t.lessonId)}">Revoir le cours →</button>`:`<button type="button" class="coach-secondary" data-ped-open-topic="${h(e.topic)}">Étudier la notion →</button>`}${taskCapture(t)?`<button type="button" class="coach-secondary" data-knowledge-error="${h(t.key)}" data-pixel="plus">+ Fiche de correction</button>`:''}</article>`;
}
function renderErrors(){
 const errors=currentReport().errors,filtered=errors.filter(e=>(errorStatus==='all'||e.status===errorStatus)&&(errorTopic==='all'||e.topic===errorTopic));
 const per=8;page=Math.max(0,Math.min(page,Math.max(0,Math.ceil(filtered.length/per)-1)));
 setHTML('ped-content',`<section class="ped-panel card-paper space-y-4"><div><h2 class="font-serif text-2xl">Carnet des lacunes observées</h2><p class="text-xs text-muted mt-1">Premières réponses objectives incorrectes (score inférieur à 70 %). Une erreur n’est pas effacée par une simple validation manuelle.</p></div><div class="ped-kpis ped-kpis-three">${reportCard('À retravailler',errors.filter(e=>e.status==='open').length,'Dernière réponse sous 70 %')}${reportCard('En consolidation',errors.filter(e=>e.status==='review').length,'Une réussite ultérieure')}${reportCard('Consolidées',errors.filter(e=>e.status==='consolidated').length,'Deux réussites à des dates distinctes')}</div>
 <div class="ped-filters"><label>État<select id="ped-error-status">${[['open','À retravailler'],['review','En consolidation'],['consolidated','Consolidées'],['all','Tout l’historique']].map(([k,v])=>`<option value="${k}" ${k===errorStatus?'selected':''}>${v}</option>`).join('')}</select></label><label>Notion<select id="ped-error-topic"><option value="all">Toutes</option>${Object.entries(TOPICS).map(([k,t])=>`<option value="${k}" ${k===errorTopic?'selected':''}>${h(t.title)}</option>`).join('')}</select></label></div>
 <p class="text-xs text-muted">${filtered.length} item(s) · le carnet couvre l’historique conservé, indépendamment de la période sélectionnée.</p><div class="ped-errors-grid">${filtered.length?filtered.slice(page*per,(page+1)*per).map(errorCard).join(''):'<p class="text-sm text-muted">Aucune lacune pour ce filtre. Les erreurs issues des exercices suivis apparaîtront ici.</p>'}</div>
 ${filtered.length>per?`<div class="flex items-center justify-between">${btn('ped-error-prev','← Précédent',false,page===0?'disabled':'')}<span class="text-xs">${page+1} / ${Math.ceil(filtered.length/per)}</span>${btn('ped-error-next','Suivant →',false,(page+1)*per>=filtered.length?'disabled':'')}</div>`:''}</section>`);
 $('ped-content').insertAdjacentHTML('afterbegin','<div id="ped-personalization" class="mb-4"></div>');
 mountPersonalization($('ped-personalization'),{profile:appState.profile,onStart:()=>{saveState(true,{cloud:false});switchView('coach');},onResume:()=>switchView('coach'),onResource:g=>g.domain==='topic'?(topic=g.resource,setTab('lessons')):openCurriculum(g.resource||g.exampleKey,g.domain)});
 on('ped-error-status','change',e=>{errorStatus=e.target.value;page=0;renderErrors();});on('ped-error-topic','change',e=>{errorTopic=e.target.value;page=0;renderErrors();});on('ped-error-prev','click',()=>{page--;renderErrors();});on('ped-error-next','click',()=>{page++;renderErrors();});bindTopicLinks();
 $$('[data-knowledge-error]').forEach(b=>on(b,'click',()=>collectWithFeedback(taskCapture(taskFor(b.dataset.knowledgeError)),b)));
}
function renderLessons(){
 const l=TOPICS[topic],r=currentReport(),stats=r.topics.find(x=>x.id===topic);
 const session=appState.profile.adaptive.session,active=session&&!isFinished(session);
 setHTML('ped-content',`<div class="ped-lesson-layout"><section class="ped-panel card-paper"><h2 class="font-serif text-xl">Bibliothèque de notions</h2><div class="ped-lesson-nav mt-3">${Object.entries(TOPICS).map(([k,t])=>`<button type="button" class="${k===topic?'ped-lesson-active':''}" data-ped-lesson="${k}" ${k===topic?'aria-current="true"':''}>${h(t.title)}<small>${r.topics.find(x=>x.id===k).activeErrors||0} à revoir</small></button>`).join('')}</div></section><section class="ped-panel card-paper space-y-4"><div><p class="section-eyebrow">FICHE MÉTHODE</p><h2 class="font-serif text-3xl mt-2">${h(l.title)}</h2><p class="text-xs text-muted mt-2">${stats.available} activités du catalogue liées à cette notion · ${stats.objectiveCount} items objectifs notés sur la période</p></div>
 <div class="ped-rule"><h3>La règle</h3><p>${h(l.rule)}</p></div><div class="ped-rule"><h3>Exemple en contexte</h3><p lang="en" class="font-serif text-lg">${h(l.example)}</p></div><div class="ped-rule ped-rule-trap"><h3>Le piège à éviter</h3><p>${h(l.trap)}</p></div><div class="ped-rule"><h3>Comment réinvestir ?</h3><p>${h(l.action)}</p><button id="knowledge-topic" type="button" class="coach-secondary" data-pixel="plus">+ Retenir la règle</button></div>
 <div class="ped-remediation"><h3 class="font-serif text-xl">Séance ciblée · jusqu’à 10 min</h3><p class="text-xs text-muted my-2">Les erreurs dues, puis les exercices de transfert inédits sont privilégiés. La première observation du jour reste inchangée.</p>${btn('ped-start-remediation',active?'Reprendre la séance en cours →':'M’entraîner sur cette notion →',true)}<p id="ped-lesson-message" role="status" class="text-xs text-muted mt-2"></p>${active?'<p class="text-xs text-muted mt-2">Terminez ou abandonnez la séance actuelle avant d’en créer une autre.</p>':''}</div></section></div>`);
 $$('[data-ped-lesson]').forEach(b=>on(b,'click',()=>{topic=b.dataset.pedLesson;renderLessons();}));
 on('knowledge-topic','click',e=>collectWithFeedback(topicCapture(topic,l),e.currentTarget));
 on('ped-start-remediation','click',()=>{const p=appState.profile;const s=planRemediation(p.adaptive,topic,p);if(!s){setText('ped-lesson-message','Aucun nouvel exercice ni révision due pour cette notion aujourd’hui. Revenez à la prochaine échéance.');return;}saveState(true,{cloud:false});switchView('coach');});
}
function freshLab(key=WRITING_CASES[0].key){return {key,draft:'',revision:'',first:null,second:null,recordId:null,offline:false,done:false,busy:false,message:''};}
function rubricHtml(r,previous=null){
 return `<div class="ped-writing-score"><span>Note formative IA</span><strong>${r.total}<small>/100</small></strong>${previous?`<span>${points(r.total-previous.total)} depuis le premier jet</span>`:''}</div><div class="ped-rubric-grid">${RUBRIC.map(c=>{const x=r.criteria[c.key];return `<article class="ped-rubric-card"><div class="ped-title-row"><strong>${h(c.title)}</strong><span class="font-medium text-oxford">${x.score}/5${previous?' · '+(x.score-previous.criteria[c.key].score>0?'+':'')+(x.score-previous.criteria[c.key].score)+' sur 5':''}</span></div><p class="text-xs text-muted">${h(c.description)}</p><p class="text-sm">${h(x.feedback)}</p>${x.evidence!==null?`<blockquote lang="en">« ${h(x.evidence)} »</blockquote>`:`<p class="text-xs text-burgundy">Élément absent : ${h(x.omission)}</p>`}</article>`;}).join('')}</div><div class="ped-rule"><h3>Priorité pour la réécriture</h3><p>${h(r.nextAction)}</p></div><details class="ped-feedback-lesson"><summary>Suggestion de reformulation IA (à vérifier)</summary><p class="whitespace-pre-wrap font-serif text-base" lang="en">${h(r.revision)}</p></details>`;
}
function renderWriting(){
 lab||=freshLab();const t=writingCase(lab.key),api=!!getApiKey(),busy=lab.busy;
 const firstDone=!!lab.first||lab.offline;
 setHTML('ped-content',`<section class="ped-panel card-paper space-y-4"><div class="ped-title-row"><div><h2 class="font-serif text-2xl">Atelier de rédaction juridique</h2><p class="text-xs text-muted mt-1">Deux versions d’une même consigne, une grille transparente et des extraits de votre texte.</p></div>${btn('ped-writing-new','Nouveau brouillon',false,busy?'disabled':'')}</div>
 <label class="ped-label">Choisir une consigne<select id="ped-writing-case" ${busy?'disabled':''}>${WRITING_CASES.map(x=>`<option value="${h(x.key)}" ${x.key===t.key?'selected':''}>${x.kind==='bluf'?'Email BLUF · ':'Upgrade · '}${h(x.title)}</option>`).join('')}</select></label>
 <div class="ped-rule"><h3>${h(t.instruction)}</h3><p class="whitespace-pre-wrap font-serif text-lg">${h(t.source)}</p></div>
 <details class="ped-feedback-lesson"><summary>Grille utilisée · quatre critères de 0 à 5</summary><div class="ped-rubric-grid mt-2">${RUBRIC.map(c=>`<div><strong>${h(c.title)}</strong><p class="text-xs text-muted">${h(c.description)}</p></div>`).join('')}</div><p class="text-xs text-muted mt-2">0 : aucune preuve exploitable · 1 : défauts majeurs · 2 : partiel · 3 : adéquat · 4 : bon · 5 : pleinement atteint pour cette tâche. Total : somme × 5.</p></details>
 <div class="ped-writing-stage"><h3 class="font-serif text-xl">1. Premier jet</h3><label class="coach-input-label">Votre texte en anglais<textarea id="ped-draft" rows="${t.kind==='bluf'?8:4}" maxlength="${t.max}" ${firstDone||busy?'readonly':''} placeholder="Write your first draft…">${h(lab.draft)}</textarea></label><p class="text-xs text-muted">Au moins ${t.minimum} mots · les brouillons restent temporaires sur cette page, ne sont pas sauvegardés.</p>
 ${!firstDone?`<div class="flex flex-wrap gap-2 mt-3">${api?btn('ped-evaluate-first','Corriger avec Gemini',true,busy?'disabled':''):''}${btn('ped-compare-model','Comparer sans note',!api,busy?'disabled':'')}</div>`:''}</div>
 ${lab.first?rubricHtml(lab.first):lab.offline?'<div class="ped-rule"><h3>Entraînement sans note</h3><p>Aucune note automatique : vérifiez chaque critère avec le modèle. Une simple comparaison n’établit pas votre niveau.</p></div>':''}
 ${firstDone?`<details class="ped-feedback-lesson" ${lab.offline?'open':''}><summary>Voir le modèle de référence</summary><p class="whitespace-pre-wrap font-serif text-base mt-2" lang="en">${h(t.reference)}</p></details><div class="ped-writing-stage"><h3 class="font-serif text-xl">2. Réécrivez votre réponse</h3><p class="text-xs text-muted mt-1">Modifiez le texte en conservant les faits. Une version identique ne sera pas réévaluée.</p><label class="coach-input-label mt-2">Version révisée<textarea id="ped-revision" rows="${t.kind==='bluf'?8:4}" maxlength="${t.max}" ${lab.done||busy?'readonly':''}>${h(lab.revision)}</textarea></label>${lab.done?'':lab.first?btn('ped-evaluate-revision','Réévaluer avec la même grille',true,busy||!api?'disabled':''):btn('ped-finish-offline','Terminer sans note',true,busy?'disabled':'')}</div>`:''}
 ${lab.second?rubricHtml(lab.second,lab.first):lab.done?'<p class="ped-rule text-sm">Révision effectuée sans note. Reprenez la grille pour identifier votre prochaine amélioration.</p>':''}
 <p id="ped-writing-message" role="status" aria-live="polite" class="text-sm ${busy?'text-muted':'text-burgundy'}">${h(lab.message)}</p>
 <p class="text-xs text-muted">La correction Gemini est facultative et envoie votre texte et la consigne à Google à votre demande. Ne saisissez pas de données confidentielles. Seuls les scores par critère et la date sont conservés dans le profil local ; pas le brouillon, ni ses extraits. Les notes ne constituent pas une évaluation C1.</p></section>`);
 setLoadingMotion($(firstDone?'ped-evaluate-revision':'ped-evaluate-first'),busy);
 on('ped-writing-case','change',e=>{if((lab.draft||lab.first)&&!window.confirm('Changer de consigne ? Le brouillon temporaire sera perdu.')){$('ped-writing-case').value=lab.key;return;}cancelWriting();lab=freshLab(e.target.value);renderWriting();});
 on('ped-writing-new','click',()=>{if((lab.draft||lab.first)&&!window.confirm('Commencer un nouveau brouillon ? Le texte temporaire sera perdu.'))return;cancelWriting();lab=freshLab(lab.key);renderWriting();});
 on('ped-draft','input',e=>{lab.draft=e.target.value;});on('ped-revision','input',e=>{lab.revision=e.target.value;});
 on('ped-evaluate-first','click',()=>evaluateWriting(false));on('ped-evaluate-revision','click',()=>evaluateWriting(true));
 on('ped-compare-model','click',()=>{if(!validateDraft(t,lab.draft)){setText('ped-writing-message',`Rédigez au moins ${t.minimum} mots avec un vocabulaire varié.`);return;}lab.offline=true;lab.revision=lab.draft;lab.message='';renderWriting();});
 on('ped-finish-offline','click',()=>{if(!validateDraft(t,lab.revision)||!changedDraft(lab.draft,lab.revision)){setText('ped-writing-message','Modifiez réellement votre texte avant de terminer.');return;}lab.done=true;lab.message='';if(t.kind==='upgrade')trackPractice('writing:'+t.key.split(':')[1],{type:'practice'});renderWriting();});
}
async function evaluateWriting(revision){
 const target=lab,t=writingCase(target.key),draft=revision?target.revision:target.draft;
 if(lab.busy||!getApiKey()||revision&&!target.first)return;
 if(!validateDraft(t,draft)){setText('ped-writing-message',`Rédigez au moins ${t.minimum} mots avec un vocabulaire varié.`);return;}
 if(revision&&!changedDraft(target.draft,draft)){setText('ped-writing-message','Modifiez réellement votre texte avant de le réévaluer.');return;}
 const token=++generation,profile=appState.profile;pending=new AbortController();target.busy=true;target.message='Correction formative en cours…';renderWriting();
 try{
  const result=await callGemini({system:WRITING_SYSTEM,parts:[{text:ratingPayload(t,draft)}],json:true,signal:pending.signal});
  if(token!==generation||lab!==target||appState.currentView!=='pedagogy'||tab!=='writing')return;
  if(appState.profile!==profile){target.message='Le profil a changé : correction non enregistrée.';return;}
  const r=normalizeWritingRating(safeParseJSON(result),draft);
  if(!r)throw Error('Correction invalide.');
  if(revision){
   if(!recordRevisionRating(profile.pedagogy,target.recordId,r))throw Error('Révision non enregistrée.');
   target.second=r;target.done=true;
  }else{
   const id=recordFirstRating(profile.pedagogy,target.key,r);
   if(!id)throw Error('Correction non enregistrée.');
   target.recordId=id;target.first=r;target.revision=target.draft;
   if(t.kind==='upgrade')trackPractice('writing:'+t.key.split(':')[1],{type:'ai',score:r.total});
  }
  saveState(true,{cloud:false});target.message='';
 }catch{if(token===generation&&lab===target)target.message='Correction indisponible ou non vérifiable. Aucun nouveau score attribué. Réessayez ou comparez au modèle sans note.';}
 finally{if(token===generation&&lab===target){pending=null;target.busy=false;renderWriting();}}
}
export function renderPedagogy(){
 if(!$('ped-content'))return;
 $('ped-period').value=String(days);$('ped-period').disabled=tab==='writing';
 $$('[data-ped-tab]').forEach(b=>{b.classList.toggle('ped-tab-active',b.dataset.pedTab===tab);b.setAttribute('aria-selected',b.dataset.pedTab===tab?'true':'false');b.setAttribute('tabindex',b.dataset.pedTab===tab?'0':'-1');b.onclick=()=>setTab(b.dataset.pedTab);b.onkeydown=e=>{if(['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){e.preventDefault();const tabs=['report','errors','lessons','writing'];const i=e.key==='Home'?0:e.key==='End'?3:(tabs.indexOf(tab)+(e.key==='ArrowRight'?1:3))%4;setTab(tabs[i]);$('ped-tab-'+tabs[i])?.focus();}};});
 $('ped-content').setAttribute('aria-labelledby','ped-tab-'+tab);
 $('ped-period').onchange=e=>{if(PERIODS.includes(+e.target.value))days=+e.target.value;renderPedagogy();};
 if(tab==='report')renderReport();else if(tab==='errors')renderErrors();else if(tab==='lessons')renderLessons();else renderWriting();
 motionTabs();
}
export function renderObservedErrorSummary(){
 const el=$('ped-observed-errors');if(!el)return;const errors=observedErrors(appState.profile.adaptive);
 el.innerHTML=`<div class="ped-title-row"><div><h2 class="font-serif text-xl">Lacunes fondées sur vos réponses</h2><p class="text-xs text-muted mt-1">${errors.filter(e=>e.status==='open').length} à retravailler · ${errors.filter(e=>e.status==='review').length} en consolidation · ${errors.filter(e=>e.status==='consolidated').length} consolidées. Le carnet historique ci-dessous reste indépendant.</p></div>${btn('ped-to-errors','Analyser les erreurs →',true)}</div>`;
 on('ped-to-errors','click',openPedagogyErrors);
}
