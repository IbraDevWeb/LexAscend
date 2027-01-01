import {collectWithFeedback} from './knowledge-capture.js';
import {relatedDocumentsHTML} from "../pages/library.js";
import {trackPractice} from '../services/adaptive-tracking.js';
import {academyKey} from '../services/unified-curriculum.js';
import { ACADEMY_SOURCES, duration } from '../data/academy.js';
import { answerQuestion, chapterPassed, checkSequence, claimAcademyRewards, courseProgress, editCourse, legacyRead, optionOrder, readCourse } from '../services/academy-progress.js';
import { appState } from '../state/store.js';
import { saveState } from '../services/storage.js';
import { addXP } from '../services/progression.js';
import { refreshDueCounters } from '../services/spaced-repetition.js';
import { speakText } from '../services/audio.js';
import { escHtml as e } from '../utils/dom.js';
import { playChime, toast } from '../utils/feedback.js';
import { animatePaper, motionValidation, motionExport, motionAllowed } from './motion.js';

const imagePath=c=>import.meta.env.BASE_URL+'media/academy/'+c.cover+'.webp';
const state=()=>appState.profile.academy;
const button=(text,attrs='',cls='academy-button')=>'<button type="button" class="'+cls+'" '+attrs+'>'+text+'</button>';
const imageAlt=c=>'Illustration éditoriale de '+c.title;
export function sourceHTML(ids){
 return [...new Set(ids)].map(id=>{
  const s=ACADEMY_SOURCES[id];if(!s)return '';
  return '<li><a href="'+e(s.url)+'" target="_blank" rel="noopener noreferrer"><strong>'+e(s.author)+'</strong><span>'+e(s.title)+' ↗</span></a><small>'+e(s.date)+' · consulté le '+e(s.accessed)+'</small></li>';
 }).join('');
}
export function academyCardHTML(c){
 const p=courseProgress(state(),c);
 return `<article class="academy-card">
 <button class="academy-card-image" type="button" data-academy-open="${e(c.id)}" aria-label="Ouvrir ${e(c.title)}"><img src="${imagePath(c)}" alt="" loading="lazy" decoding="async"></button>
 <div class="academy-card-body"><p class="academy-meta">${e(c.region)} · ${e(c.period)}</p><h2 lang="en">${e(c.title)}</h2><p class="academy-card-intro">${e(c.intro)}</p>
 <div class="academy-card-bottom"><span>${c.chapters.length} chapitres · env. ${duration(c)} min</span>${p.started?'<span class="academy-status">'+(p.complete?'Terminé ✓':p.done+'/'+p.total+' chapitres')+'</span>':''}</div>
 ${!p.complete&&legacyRead(appState.profile,c)?'<p class="academy-legacy-note">Ancienne fiche acquise · nouveau cours à découvrir</p>':''}
 <button type="button" data-academy-open="${e(c.id)}" class="academy-open">${p.complete?'Relire':p.started?'Reprendre':'Explorer le cours'} <span aria-hidden="true">→</span></button>
 </div></article>`;
}
export function bindAcademyCards(root,onOpen){
 root?.querySelectorAll('[data-academy-open]').forEach(b=>b.onclick=()=>onOpen(b.dataset.academyOpen));
}
export function persistAcademy(c){
 const rewards=claimAcademyRewards(appState.profile,c);
 if(rewards.length)rewards.forEach(r=>addXP(r.xp,r.skill,{cr:r.cr}));
 else saveState(true,{cloud:false});
}
function addVocabulary(c,term,chapter,b){
 return collectWithFeedback({draft:{deck:'Culture & droit',en:term.en,fr:term.fr,ex:'Cours : '+c.title},source:{type:'academy',id:c.id,part:String(chapter),label:c.title+' · '+c.chapters[chapter].title}},b);
}
function downloadCourse(c,b){
 const p=readCourse(state(),c);
 const sections=c.chapters.map((l,i)=>[ '## '+(i+1)+'. '+l.title,'',...l.paragraphs.flatMap(x=>[x,'']), 'Repère : '+l.detail,'',...(l.enquiry?[l.enquiry.subject,l.enquiry.description,l.enquiry.question,l.enquiry.answer,'']:[]),...(l.practice?[l.practice.prompt,l.practice.model,'']:[]),...l.terms.map(t=>'- '+t.en+' — '+t.fr),'',...l.sources.map(id=>{const s=ACADEMY_SOURCES[id];return '- '+s.author+' — '+s.title+' ('+s.date+'), '+s.url;}),''].join('\n'));
 const content=['# '+c.title,c.region+' · '+c.period,'',c.intro,'',...sections,'## Repères',...c.sequence.map(([v,d])=>'- '+d+' : '+v),'','## Mon carnet',p.notes,'','## Atelier final',c.capstone.prompt,p.draft,'',c.capstone.model].join('\n');
 const url=URL.createObjectURL(new Blob([content],{type:'text/markdown;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='LexAscend-'+c.id+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);motionExport(b);
}

export function renderAcademyReader(root,c,{onClose}={}){
 const p=readCourse(state(),c);
 let index=p.position;
 let order=p.order.length?[...p.order]:[c.sequence.length-1,...Array.from({length:c.sequence.length-1},(_,i)=>i)];
 let checked=p.order.length>0;
 root.classList.remove('hidden');
 root.classList.add('academy-reader');
 root.innerHTML=`<div class="academy-reader-top">
 <button type="button" class="academy-back" data-academy-back>← Tous les cours</button>
 <button type="button" class="academy-button" data-academy-export>Exporter le cours ↓</button></div>
 <header class="academy-hero"><div class="academy-hero-copy"><p class="academy-meta">${e(c.region)} · ${e(c.period)}</p><h2 lang="en">${e(c.title)}</h2><p>${e(c.intro)}</p><p class="academy-meta">${c.chapters.length} chapitres · Environ ${duration(c)} min · Lecture en anglais</p></div>
 <figure class="academy-figure"><img class="academy-plate" src="${imagePath(c)}" alt="${e(imageAlt(c))}" decoding="async"><figcaption>Illustration éditoriale générée · pas un document d’archive</figcaption></figure></header>
 ${relatedDocumentsHTML(c.id.startsWith("ca")?"culture":c.id.startsWith("art")||c.id.startsWith("world-")?"culture":"moocs",c.id)}
 <div class="academy-layout"><aside class="academy-aside"><details class="lex-study-contents" data-lex-study-contents open><summary><span class="px-icon" data-pixel="book" aria-hidden="true"></span><span>Sommaire du cours <small data-academy-mobile-position></small></span></summary><nav aria-label="Sommaire du cours" data-academy-nav></nav></details><div class="academy-progress" data-academy-progress aria-live="polite"></div></aside>
 <div class="academy-main" data-academy-main></div></div>
 <details class="academy-notes"><summary>Mon carnet de lecture</summary><label>Notes personnelles <span class="academy-meta">Privées, sur cet appareil</span><textarea rows="5" maxlength="4000" data-academy-notes placeholder="Une anecdote, une question, un mot à retenir…">${e(p.notes)}</textarea></label><p class="academy-meta" data-note-status aria-live="polite">Enregistrement local automatique.</p></details>`;
 const main=root.querySelector('[data-academy-main]'),nav=root.querySelector('[data-academy-nav]'),progress=root.querySelector('[data-academy-progress]'); 
 const bind=(sel,fn,scope=root)=>scope.querySelectorAll(sel).forEach(b=>b.onclick=()=>fn(b));
 const updateNav=()=>{
  const pr=courseProgress(state(),c);
  const mobilePosition=root.querySelector('[data-academy-mobile-position]');if(mobilePosition)mobilePosition.textContent=index<c.chapters.length?'Chapitre '+(index+1)+' / '+c.chapters.length:'Synthèse & atelier';
  nav.innerHTML='<p class="academy-meta">Sommaire</p>'+c.chapters.map((l,i)=>`<button type="button" class="academy-chapter-link" data-academy-chapter="${i}" ${i===index?'aria-current="step"':''}><span class="academy-chapter-num">${String(i+1).padStart(2,'0')}</span><span lang="en">${e(l.title)}</span><span class="academy-check">${chapterPassed(state(),c,i)?'✓':''}</span></button>`).join('')+`<button type="button" class="academy-chapter-link" data-academy-chapter="${c.chapters.length}" ${index===c.chapters.length?'aria-current="step"':''}><span class="academy-chapter-num">↗</span><span>Synthèse &amp; atelier</span><span class="academy-check">${pr.complete?'✓':''}</span></button>`;
  progress.innerHTML=`<div class="academy-progress-track" role="progressbar" aria-label="Progression du cours" aria-valuemin="0" aria-valuemax="${pr.total+1}" aria-valuenow="${pr.done+(pr.ordered?1:0)}"><span style="width:${100*(pr.done+(pr.ordered?1:0))/(pr.total+1)}%"></span></div><p>${pr.complete?'Cours terminé ✓':pr.done+' / '+pr.total+' chapitres acquis'}<small> ${pr.ordered?'· Repères validés':''}</small></p>`;
  bind('[data-academy-chapter]',b=>go(Number(b.dataset.academyChapter)),nav);
 };
 function go(i){
  if(i<0||i>c.chapters.length)return;
  if(document.documentElement.dataset.lexCompact==='true')root.querySelector('[data-lex-study-contents]').open=false;
  index=i;editCourse(state(),c).position=i;saveState(true,{cloud:false});draw();
  animatePaper(main);main.querySelector('h3')?.focus({preventScroll:true});
  main.scrollIntoView({block:'start',behavior:motionAllowed()?'smooth':'instant'});
 }
 function renderQuiz(l,j){
  const q=l.questions[j],choice=readCourse(state(),c).answers[index+':'+j],done=choice===0;
  return `<fieldset class="academy-question" data-question="${j}"><legend lang="en">${j+1}. ${e(q.prompt)}</legend><div class="academy-options">${optionOrder(c,index,j).map(k=>`<button type="button" data-quiz="${j}" data-option="${k}" class="academy-option ${choice===k?(done?'is-correct':'is-incorrect'):''}" aria-pressed="${choice===k}" ${done?'disabled':''} lang="en">${e(q.options[k])}${choice===k?(done?' ✓':' ×'):''}</button>`).join('')}</div>
  ${choice!==undefined?`<div class="academy-feedback ${done?'is-correct':'is-incorrect'}" role="status" tabindex="-1"><strong>${done?'Exact.':'À revoir — réessayez.'}</strong> ${e(q.explanation)}</div>${button('+ Retenir ce repère',`data-knowledge-quiz="${j}" data-pixel="plus"`)}`:''}</fieldset>`;
 }
 function wireQuiz(l,scope=main){
  bind('[data-knowledge-quiz]',b=>{const j=Number(b.dataset.knowledgeQuiz),q=l.questions[j];if(q)collectWithFeedback({draft:{kind:'recall',deck:'Culture & droit',en:q.prompt,fr:q.options[0],ex:q.explanation},source:{type:'academy',id:c.id,part:String(index),label:c.title+' · '+l.title+' · question '+(j+1)}},b);},scope);
  bind('[data-quiz]',b=>{
   const j=Number(b.dataset.quiz),k=Number(b.dataset.option);
   if(!answerQuestion(state(),c,index,j,k))return;
   trackPractice(academyKey(c.id,index,j),{type:'knowledge',score:k===0?100:0,selected:k});persistAcademy(c);updateNav();playChime(k===0?'ok':'err');
   const field=b.closest('[data-question]');field.outerHTML=renderQuiz(l,j);
   const next=main.querySelector('[data-question="'+j+'"]');
   wireQuiz(l,next);const fb=next.querySelector('.academy-feedback');
   motionValidation(fb,k===0);fb?.focus({preventScroll:true});
  },scope);
 }
 function chapter(){
  const l=c.chapters[index];
  main.innerHTML=`<article class="academy-lesson"><div class="academy-lesson-heading"><div><p class="academy-meta">Chapitre ${index+1} sur ${c.chapters.length}</p><h3 tabindex="-1" lang="en">${e(l.title)}</h3></div>${button('Écouter le chapitre','data-academy-listen')}</div>
  <div class="academy-prose" lang="en">${l.paragraphs.map(p=>'<p>'+e(p)+'</p>').join('')}</div>
  <aside class="academy-detail"><p class="academy-meta">À retenir · le détail</p><p>${e(l.detail)}</p></aside>
  ${l.enquiry?`<section class="academy-enquiry"><p class="academy-meta">Enquête historique</p><h4>${e(l.enquiry.subject)}</h4><p lang="en" class="academy-enquiry-prose">${e(l.enquiry.description)}</p><a class="academy-document-link" href="${e(ACADEMY_SOURCES[l.enquiry.source].url)}" target="_blank" rel="noopener noreferrer">Observer le document et sa notice · ${e(ACADEMY_SOURCES[l.enquiry.source].author)} ↗</a><p class="academy-enquiry-question" lang="en">${e(l.enquiry.question)}</p><details><summary>Confronter votre interprétation</summary><p lang="en">${e(l.enquiry.answer)}</p></details></section>`:''}
  <section class="academy-glossary"><h4>Les mots du chapitre</h4><div class="academy-term-list">${l.terms.map((t,i)=>`<button type="button" data-term="${i}" class="academy-term" aria-expanded="false" lang="en">${e(t.en)} <span aria-hidden="true">+</span></button>`).join('')}</div><div class="academy-term-pop hidden" data-term-pop aria-live="polite"></div></section>
  <section class="academy-sources"><h4>Sources &amp; documents à explorer</h4><ul>${sourceHTML(l.sources)}</ul></section>
  <section class="academy-quiz"><h4>Vérifier sa compréhension</h4><p class="academy-quiet">Deux questions · correction expliquée, autant d’essais que nécessaire.</p>${l.questions.map((_,j)=>renderQuiz(l,j)).join('')}</section>
  ${l.practice?`<section class="academy-practice"><h4>Mise en pratique</h4><p lang="en">${e(l.practice.prompt)}</p><details><summary>Voir une réponse possible</summary><p lang="en">${e(l.practice.model)}</p></details></section>`:''}
  <div class="academy-page-turn">${index>0?button('← Chapitre précédent','data-prev'):'<span></span>'}${button(index===c.chapters.length-1?'Synthèse & atelier →':'Chapitre suivant →','data-next','academy-primary')}</div></article>`;
  bind('[data-academy-listen]',()=>speakText(l.paragraphs.join('\n\n')));
  bind('[data-term]',b=>{
   const t=l.terms[Number(b.dataset.term)],pop=main.querySelector('[data-term-pop]');
   main.querySelectorAll('[data-term]').forEach(x=>x.setAttribute('aria-expanded',String(x===b)));
   pop.classList.remove('hidden');pop.innerHTML=`<strong lang="en">${e(t.en)}</strong><p>${e(t.fr)}</p><div>${button('Écouter','data-term-audio')} ${button('+ Fiche de révision','data-term-add')}</div>`;
   bind('[data-term-audio]',()=>speakText(t.en),pop);bind('[data-term-add]',b=>addVocabulary(c,t,index,b),pop);
  });
  wireQuiz(l);bind('[data-prev]',()=>go(index-1));bind('[data-next]',()=>go(index+1));
 }
 function drawOrder(){
  const area=main.querySelector('[data-order-area]');if(!area)return;
  const pr=courseProgress(state(),c);
  area.innerHTML=`<ol class="academy-order">${order.map((v,i)=>`<li><span class="academy-order-index">${i+1}</span><span lang="en">${e(c.sequence[v][0])}</span><div class="academy-order-actions">${button('↑','data-move="'+i+'" data-dir="-1" aria-label="Monter l’étape '+(i+1)+'" '+(i===0||pr.ordered?'disabled':''))}${button('↓','data-move="'+i+'" data-dir="1" aria-label="Descendre l’étape '+(i+1)+'" '+(i===order.length-1||pr.ordered?'disabled':''))}</div></li>`).join('')}</ol>
  ${!pr.ordered?button('Vérifier l’ordre','data-check-order','academy-primary'):''}
  ${checked?`<p class="academy-feedback ${pr.ordered?'is-correct':'is-incorrect'}" role="status">${pr.ordered?'Ordre exact ! Repères acquis.':'Pas encore. Comparez les étapes aux repères du cours.'}</p>`:''}`;
  bind('[data-move]',b=>{
   const i=Number(b.dataset.move),j=i+Number(b.dataset.dir);if(j<0||j>=order.length)return;
   [order[i],order[j]]=[order[j],order[i]];checked=false;drawOrder();
   area.querySelector('[data-move="'+j+'"][data-dir="'+b.dataset.dir+'"]')?.focus({preventScroll:true});
  },area);
  bind('[data-check-order]',()=>{
   const ok=checkSequence(state(),c,order);checked=true;persistAcademy(c);playChime(ok?'ok':'err');updateNav();drawOrder();updateCompletion();motionValidation(area.querySelector('.academy-feedback'),ok);
  },area);
 }
 function updateCompletion(){
  const pr=courseProgress(state(),c),el=main.querySelector('[data-academy-completion]');if(!el)return;
  el.innerHTML=pr.complete?'<strong>Cours approfondi terminé ✓</strong><p>Les questions de chaque chapitre et l’activité de mise en ordre ont été acquises. L’atelier écrit reste à autoévaluer.</p>':'<strong>Pour terminer le cours</strong><p>'+pr.done+' / '+pr.total+' chapitres acquis · '+(pr.ordered?'repères acquis':'activité de mise en ordre à valider')+'. Vous pouvez revenir aux chapitres librement.</p>';
  el.classList.toggle('is-correct',pr.complete);
 }
 function synthesis(){
  main.innerHTML=`<article class="academy-lesson"><p class="academy-meta">Synthèse</p><h3 tabindex="-1">Relier les connaissances</h3>
  <section class="academy-practice"><h4>Les repères du cours</h4><details class="academy-reperes"><summary>Explorer la chronologie ou les étapes clés</summary><ol>${c.sequence.map(([event,date])=>`<li><time>${e(date)}</time><p lang="en">${e(event)}</p></li>`).join('')}</ol></details><p>Remettez les événements ou les étapes dans l’ordre logique du cours.</p><div data-order-area></div></section>
  <section class="academy-practice"><h4>Atelier d’expression écrite</h4><p lang="en">${e(c.capstone.prompt)}</p><label>Votre réponse (en anglais)<textarea rows="6" maxlength="4000" data-academy-draft lang="en" placeholder="Write your answer here…">${e(readCourse(state(),c).draft)}</textarea></label><p class="academy-meta">Brouillon privé sauvegardé localement.</p><details><summary>Comparer avec une réponse modèle</summary><p lang="en">${e(c.capstone.model)}</p><p class="academy-quiet">Comparez la précision des faits, l’organisation et le vocabulaire. Il s’agit d’un entraînement libre, pas d’une note C1.</p></details></section>
  <section class="academy-sources"><h4>Bibliographie du cours</h4><ul>${sourceHTML(c.chapters.flatMap(l=>l.sources))}</ul></section><div class="academy-completion" data-academy-completion aria-live="polite"></div><div class="academy-page-turn">${button('← Revoir le dernier chapitre','data-prev')}${button('Retour aux cours →','data-close','academy-primary')}</div></article>`;
  drawOrder();updateCompletion();bind('[data-prev]',()=>go(c.chapters.length-1));bind('[data-close]',()=>onClose?.());
  main.querySelector('[data-academy-draft]').oninput=ev=>{editCourse(state(),c).draft=ev.target.value;saveState(true,{cloud:false});};
 }
 function draw(){updateNav();if(index<c.chapters.length)chapter();else synthesis();}
 bind('[data-academy-back]',()=>onClose?.());bind('[data-academy-export]',b=>downloadCourse(c,b));
 root.querySelector('[data-academy-notes]').oninput=ev=>{editCourse(state(),c).notes=ev.target.value;saveState(true,{cloud:false});};
 draw();
}
