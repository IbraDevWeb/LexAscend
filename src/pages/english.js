import {collectWithFeedback} from '../components/knowledge-capture.js';
import {ruleCapture,englishExerciseCapture} from '../services/knowledge-cards.js';
import {speakText} from '../services/audio.js';
import {relatedDocumentsHTML} from "./library.js";
import {trackPractice} from '../services/adaptive-tracking.js';
import {englishKey,englishWritingKey,adequateWriting,PREREQUISITES} from '../services/unified-curriculum.js';
import {appState} from '../state/store.js';
import {saveState} from '../services/storage.js';
import {$,escHtml as h} from '../utils/dom.js';
import {LEVELS,KINDS,TYPES,ENGLISH_SOURCES,findEnglishLesson,lessonsForLevel,matchesEnglish,englishCover,englishAlt,englishCategoryCover,englishCategoryAlt,lessonMinutes} from '../data/english.js';
import {ENGLISH_DIAGRAMS} from '../data/english-diagrams.js';
import {ENGLISH_TABLES} from '../data/english-tables.js';
import {freshEnglish,entryFor,recordEnglishAnswer,lessonProgress,levelProgress,isEnglishCorrect,markEnglishRead} from '../services/english-progress.js';
const state=()=>appState.profile.english??=freshEnglish();
const persist=()=>saveState(true,{cloud:false});
let filter='', reviewOnly=false, subject='all';
const categoryIcons={grammar:'book',verbs:'steps',syntax:'path',spelling:'pencil'};
const categoryIntro={grammar:'Les mots et leurs fonctions',verbs:'Les formes du verbe, les temps et les aspects',syntax:'Construire, relier et organiser les phrases',spelling:'Graphie, ponctuation et conventions de l’écrit'};
const cover=(l,cls='',category=false)=>`<img class="${cls}" src="${category?englishCategoryCover(l):englishCover(l)}" alt="${h(category?englishCategoryAlt(l):englishAlt(l))}" width="475" height="264" decoding="async" loading="lazy">`;
const meta=(txt)=>`<p class="academy-meta">${h(txt)}</p>`;
const btn=(txt,attr,cls='academy-button')=>`<button type="button" class="${cls}" ${attr}>${txt}</button>`;
const allSources=kind=>['cefr','bc','cam',...(kind==='syntax'?['syntax']:kind==='spelling'?['spell','punct']:[])].map(k=>ENGLISH_SOURCES[k]);
const table=l=>{const rows=l.referenceTable||ENGLISH_TABLES[l.id];if(!rows)return '';return `<div class="english-table-wrap" role="region" aria-label="Tableau de référence" tabindex="0"><table class="english-reference-table"><caption>Tableau de conjugaison et de construction</caption><thead><tr>${rows[0].map(c=>`<th scope="col">${h(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(row=>`<tr>${row.map((c,i)=>i===0?`<th scope="row">${h(c)}</th>`:`<td lang="en">${h(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;};
const refs=kind=>`<details class="english-sources"><summary>Références pédagogiques</summary><p>Leçons originales LexAscend. Niveaux indicatifs, non certificatifs. Les sources décrivent les usages et les compétences, pas un programme CECRL officiel.</p><ul>${allSources(kind).map(s=>`<li><a href="${h(s.url)}" target="_blank" rel="noopener noreferrer">${h(s.author)} — ${h(s.title)} (${h(s.date)}) ↗</a></li>`).join('')}</ul></details>`;
const progressText=(l)=>{const p=lessonProgress(state(),l);return p.complete?'Exercices réussis':p.answered?`${p.correct}/${p.total} réussis`:'Étudier';};
function listHtml(){
 const s=state(),levels=lessonsForLevel(s.lastLevel);
 return Object.entries(KINDS).filter(([kind])=>subject==='all'||subject===kind).map(([kind,label])=>{
  const list=levels.filter(l=>l.kind===kind&&matchesEnglish(l,filter)&&(!reviewOnly||lessonProgress(s,l).toReview));
  if(!list.length)return '';
  return `<section class="english-category"><div class="english-category-cover">${cover(list[0],'',true)}<div><h2>${h(label)}</h2><p>${h(categoryIntro[kind])}</p><p class="english-category-count">${list.length} ${list.length===1?'chapitre':'chapitres'}</p></div></div><div class="english-lessons">${list.map(l=>{
   const p=lessonProgress(s,l),read=s.lessons[l.id]?.read;
   return `<button class="english-lesson-link" type="button" data-english-open="${l.id}"><span class="english-chapter-number">${String(levels.indexOf(l)+1).padStart(2,'0')}</span><img class="english-chapter-thumb" src="${englishCover(l)}" alt="" width="112" height="63" decoding="async" loading="lazy"><span class="english-chapter-copy"><strong>${h(l.title)}</strong><small>${h(l.goal)}</small><small class="english-chapter-meta">Lecture ≈ ${lessonMinutes(l)} min · ${l.items.length} exercices${read?' · Lu':''}</small></span><span class="english-lesson-status ${p.complete?'is-done':''}">${h(progressText(l))}<span aria-hidden="true"> →</span></span></button>`;
  }).join('')}</div></section>`;
 }).join('')||'<p class="english-empty">Aucun chapitre correspondant. Modifie la recherche ou le filtre.</p>';
}
function renderList(){const el=$('english-list');if(el)el.innerHTML=listHtml();}
function renderCatalog(){
 const s=state(),l=LEVELS.find(x=>x.id===s.lastLevel)||LEVELS[0],last=findEnglishLesson(s.lastLesson),p=levelProgress(s,l.id),read=lessonsForLevel(l.id).filter(x=>s.lessons[x.id]?.read).length;
 $('english-root').innerHTML=`<header class="english-heading"><div><h1>Manuel d’anglais général</h1><p>Comprendre la langue, du mot à la phrase, puis au texte. Étudie à ton rythme les quatre disciplines et applique les notions à l’écrit.</p></div>${last?btn('Reprendre : '+h(last.title)+' →',`data-english-open="${last.id}"`):''}</header>
 <nav class="english-levels" aria-label="Niveaux d’anglais">${LEVELS.map(level=>{const p=levelProgress(s,level.id);return `<button type="button" data-english-level="${level.id}" aria-pressed="${level.id===s.lastLevel}"><span class="english-level-id">${level.id}</span><strong>${h(level.name)}</strong><span>${p.done?p.done+'/'+p.total+' chapitres réussis':p.total+' chapitres'}</span></button>`;}).join('')}</nav>
 <div class="english-level-intro"><div><h2>${l.id} · ${h(l.name)}</h2><p>${h(l.description)}</p><p><strong>Objectif :</strong> ${h(l.goal)}</p><p class="english-study-summary">${read}/${p.total} chapitres marqués lus · ${p.done}/${p.total} chapitres avec exercices réussis</p></div>${p.started?`<div class="english-meter"><span>${p.done}/${p.total} chapitres réussis</span><progress max="${p.total}" value="${p.done}"></progress></div>`:''}</div>
 <nav id="english-subjects" class="english-subjects" aria-label="Disciplines"><button type="button" data-english-subject="all" aria-pressed="${subject==='all'}">Sommaire complet</button>${Object.entries(KINDS).map(([kind,label])=>`<button type="button" data-english-subject="${kind}" aria-pressed="${subject===kind}"><span class="px-icon" data-pixel="${categoryIcons[kind]}" aria-hidden="true"></span>${h(label)} <small>${lessonsForLevel(l.id).filter(x=>x.kind===kind).length}</small></button>`).join('')}</nav>
 <div class="english-toolbar"><label>Rechercher un cours<input type="search" id="english-search" placeholder="Ex. conditionnel, suffixes…" value="${h(filter)}"></label><label class="english-review-toggle"><input type="checkbox" id="english-review" ${reviewOnly?'checked':''}> À revoir${p.toReview?' ('+p.toReview+' erreurs)':''}</label></div>
 <div id="english-list">${listHtml()}</div>
 <footer class="english-footer"><p>Les réponses écrites et les brouillons sont enregistrés sur cet appareil et inclus dans ta sauvegarde. Aucun accès à une API n’est nécessaire pour les corrections.</p>${refs('spelling')}</footer>`;
}
function readingHTML(l){
 const r=l.reading;
 return `<div class="english-reading-intro"><p>${h(r.intro)}</p></div>${r.sections.map(([title,body])=>`<section class="english-textbook-section"><h3>${h(title)}</h3><p>${h(body)}</p></section>`).join('')}`;
}
function workedHTML(l){
 const d=ENGLISH_DIAGRAMS[l.id],r=l.reading;
 return `${d?`<figure class="english-syntax-diagram"><figcaption>${h(d.caption)}</figcaption><div>${d.parts.map(([role,words],i)=>`<span class="english-syntax-part" data-role-index="${i}"><small>${h(role)}</small><strong lang="en">${h(words)}</strong></span>`).join('')}</div></figure>`:''}<div class="english-worked-examples">${r.examples.map(([phrase,explanation])=>`<article><p lang="en">${h(phrase)}</p><p>${h(explanation)}</p></article>`).join('')}</div><div class="english-method"><h3>Comment raisonner ?</h3><p>${h(r.method)}</p></div>`;
}
function feedback(l,q){
 const a=state().lessons[l.id]?.answers[q.id];if(!a)return '';
 const ok=isEnglishCorrect(q,a.value);
 return `<div class="english-feedback ${ok?'is-correct':'is-review'}"><strong>${ok?'✓ Réponse reconnue':'À revoir — réponse non reconnue'}</strong><p><span>Réponse attendue :</span> <b lang="en">${q.answers.map(h).join(' / ')}</b></p><p>${h(q.explanation)}</p>${!ok?'<small>Une autre formulation peut être valide. Compare avec le modèle, puis réessaie.</small>':''}${englishExerciseCapture(l,q)?btn('+ Fiche de correction',`data-knowledge-exercise="${q.id}" data-pixel="plus"`):''}</div>`;
}
function score(l){
 const p=lessonProgress(state(),l),el=$('english-score');
 if(el)el.innerHTML=`<span>${p.correct}/${p.total} exercices réussis · ${p.firstCorrect} au premier essai${p.complete?' — chapitre réussi':''}</span><progress max="${p.total}" value="${p.correct}"></progress>`;
}
function renderReader(l){
 const s=state();s.lastLevel=l.level;s.lastLesson=l.id;persist();
 const list=lessonsForLevel(l.level),idx=list.indexOf(l),prev=list[idx-1],next=list[idx+1],e=s.lessons[l.id],prereqs=(PREREQUISITES[l.id]||[]).map(findEnglishLesson).filter(Boolean);
 $('english-root').innerHTML=`<nav class="english-crumb" aria-label="Fil d’Ariane">${btn('Anglais général','data-english-back')} <span> / </span>${btn(l.level,'data-english-back')} <span> / </span><span>${h(KINDS[l.kind])}</span></nav>
 <header class="english-reader-hero"><div>${meta(l.level+' · '+KINDS[l.kind]+' · Chapitre '+(idx+1)+'/'+list.length+' · Lecture ≈ '+lessonMinutes(l)+' min')}<h1>${h(l.title)}</h1><p>${h(l.goal)}</p><a class="academy-button" href="#english-rule">Lire le cours ↓</a> <a class="academy-button" href="#english-practice">S’entraîner ↓</a>${prereqs.length?`<div class="english-prereq">Notions conseillées avant ce chapitre : ${prereqs.map(p=>`<button type="button" data-english-open="${p.id}">${h(p.level+' · '+p.title)}</button>`).join(' · ')}</div>`:''}</div><figure>${cover(l)}</figure></header>${relatedDocumentsHTML("english",l.id)}
 <div class="english-reader"><aside class="english-lesson-nav"><details class="lex-study-contents" data-lex-study-contents open><summary><span class="px-icon" data-pixel="book" aria-hidden="true"></span><span>Sections du cours <small>Chapitre ${idx+1} / ${list.length}</small></span></summary><nav aria-label="Sections du cours"><a href="#english-rule">Le cours</a><a href="#english-worked">Exemples commentés</a><a href="#english-construction">Construction & mémo</a><a href="#english-practice">Exercices écrits</a><a href="#english-writing">Rédaction libre</a></nav></details><div id="english-score" class="english-meter" role="status" aria-live="polite"></div></aside>
 <article class="english-main"><section id="english-rule"><h2>Le cours</h2>${readingHTML(l)}${l.audio?'<h3 class="english-rule-summary">Règles et exemples à écouter</h3>':''}${l.rules.map((r,i)=>`<section class="english-rule"><h3>${h(r.heading)}</h3><p>${h(r.explanation)}</p><div class="english-example"><p lang="en">${h(r.example)}</p><small>${h(r.translation)}</small>${l.audio?btn('Écouter',`data-english-audio="rule-${i}"`):''} ${btn('+ Retenir la règle',`data-knowledge-rule="${i}" data-pixel="plus"`)}</div></section>`).join('')}</section>
 <section id="english-worked"><h2>Exemples commentés</h2>${workedHTML(l)}</section>
 <section id="english-construction" class="english-construction"><h2>À retenir</h2><div class="english-pattern">${l.visual.map((v,i)=>`<div><strong lang="en">${h(v)}</strong></div>`).join('')}</div>${table(l)}<p class="english-trap"><strong>Piège fréquent.</strong> ${h(l.trap)}</p><div class="english-read-check"><button type="button" class="academy-button" data-english-read aria-pressed="${e?.read===true}">${e?.read?'✓ Cours marqué comme lu':'Marquer le cours comme lu'}</button><a href="#english-practice" class="academy-primary">Faire les exercices ↓</a></div></section>
 <section id="english-practice"><h2>Exercices écrits</h2><p class="english-help">Saisis une réponse entière, vérifie-la puis compare avec la correction expliquée. ${l.items.some(q=>q.type==='dictation')?'Pour une dictée, lance l’audio avant de répondre. Les exercices de ponctuation et de dictée vérifient les majuscules et les signes.':'Les exercices de ponctuation vérifient aussi les majuscules et les signes.'}</p>${l.items.map((q,i)=>`<form class="english-exercise" data-english-exercise="${q.id}"><label for="english-answer-${q.id}"><span class="academy-meta">${i+1}. ${h(TYPES[q.type])}</span><strong>${h(q.prompt)}</strong></label>${q.type==='dictation'?btn('Écouter la dictée',`data-english-audio="${q.id}"`)+`<details class="english-audio-alt"><summary>Si l’audio ne fonctionne pas : travailler la phrase en copie</summary><p lang="en">${h(q.answers[0])}</p></details>`:''}<div class="english-response"><input type="text" id="english-answer-${q.id}" name="answer" placeholder="Écris ta réponse en anglais" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="500" required lang="en" value="${h(e?.answers[q.id]?.value??'')}" aria-describedby="english-feedback-${q.id}"><button type="submit" class="academy-primary">Vérifier</button></div><div id="english-feedback-${q.id}" aria-live="polite">${feedback(l,q)}</div></form>`).join('')}</section>
 <section id="english-writing" class="english-writing"><h2>Rédaction libre</h2><p>${h(l.writing.prompt)}</p><label for="english-draft">Ton texte <small> · sauvegarde locale</small></label><textarea id="english-draft" rows="6" maxlength="4000" lang="en" placeholder="Write your own answer…">${h(e?.draft??'')}</textarea><details><summary>Voir un modèle et les critères de relecture</summary><p class="english-model" lang="en">${h(l.writing.model)}</p><ul>${l.writing.check.map(c=>`<li>${h(c)}</li>`).join('')}</ul><p class="english-help">Autoévaluation : ce texte libre n’est pas noté automatiquement.</p></details><button class="academy-primary" type="button" data-english-writing-done>Enregistrer cet entraînement</button><p class="english-help" id="english-writing-status" role="status"></p></section>
 ${refs(l.kind)}
 <nav class="english-page-turn" aria-label="Chapitres voisins">${prev?btn('← '+h(prev.title),`data-english-open="${prev.id}"`):btn('← Sommaire','data-english-back')}${next?btn(h(next.title)+' →',`data-english-open="${next.id}"`):btn('Retour au niveau '+l.level,'data-english-back','academy-primary')}</nav></article></div>`;
 score(l);
}
let englishAudio=null;
function stopEnglishAudio(){englishAudio?.abort();englishAudio=null;}
async function speak(text,button){
 stopEnglishAudio();const ctl=new AbortController();englishAudio=ctl;
 const label=button.textContent;button.textContent='Écoute…';button.disabled=true;
 try{await speakText(text,null,{rate:.84,signal:ctl.signal});}
 finally{button.textContent=label;button.disabled=false;if(englishAudio===ctl)englishAudio=null;}
}
function move(id){stopEnglishAudio();appState.englishOpenId=id;renderEnglish();window.scrollTo({top:0,behavior:'instant'});}
export function leaveEnglish(){stopEnglishAudio();}
export function renderEnglish(){
 const root=$('english-root');if(!root)return;
 const l=findEnglishLesson(appState.englishOpenId);
 l?renderReader(l):renderCatalog();
 root.onclick=e=>{
  const anchor=e.target.closest('a[href^="#english-"]');if(anchor){const target=$(anchor.getAttribute('href').slice(1));if(target){e.preventDefault();if(document.documentElement.dataset.lexCompact==='true'){const toc=anchor.closest('[data-lex-study-contents]');if(toc)toc.open=false;}target.scrollIntoView({block:'start',behavior:'instant'});}return;}const b=e.target.closest('button');if(!b)return;
  if(l&&b.hasAttribute('data-knowledge-rule')){collectWithFeedback(ruleCapture(l,Number(b.dataset.knowledgeRule)),b);return;}
  if(l&&b.hasAttribute('data-knowledge-exercise')){collectWithFeedback(englishExerciseCapture(l,l.items.find(q=>q.id===b.dataset.knowledgeExercise)),b);return;}
  if(b.hasAttribute('data-english-back')){subject='all';filter='';reviewOnly=false;move(null);return;}
  if(b.dataset.englishSubject){subject=b.dataset.englishSubject;root.querySelectorAll('[data-english-subject]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.englishSubject===subject)));renderList();return;}
  if(b.hasAttribute('data-english-read')&&l){const read=state().lessons[l.id]?.read!==true;markEnglishRead(state(),l.id,read);persist();b.setAttribute('aria-pressed',String(read));b.textContent=read?'✓ Cours marqué comme lu':'Marquer le cours comme lu';return;}
  if(b.dataset.englishOpen){move(b.dataset.englishOpen);return;}
  if(b.dataset.englishLevel){state().lastLevel=b.dataset.englishLevel;filter='';reviewOnly=false;subject='all';persist();renderEnglish();return;}
  if(b.hasAttribute('data-english-writing-done')&&l){const v=$('english-draft').value;if(!adequateWriting(v)){$('english-writing-status').textContent='Rédige au moins 12 mots, dont 6 distincts.';return;}entryFor(state(),l.id).draft=v.slice(0,4000);persist();const added=trackPractice(englishWritingKey(l.id),{type:'practice'});$('english-writing-status').textContent=added?'Entraînement enregistré dans ton parcours, sans note.':'Brouillon sauvegardé ; une activité est déjà observée aujourd’hui.';return;}
  if(b.dataset.englishAudio&&l){const id=b.dataset.englishAudio;const t=id.startsWith('rule-')?l.rules[Number(id.slice(5))]?.example:l.items.find(q=>q.id===id)?.answers[0];if(t)speak(t,b);}
 };
 root.oninput=e=>{
  if(e.target.id==='english-search'){filter=e.target.value;renderList();}
  if(l&&e.target.id==='english-draft'){entryFor(state(),l.id).draft=e.target.value.slice(0,4000);persist();}
 };
 root.onchange=e=>{if(e.target.id==='english-review'){reviewOnly=e.target.checked;renderList();}};
 root.onsubmit=e=>{
  const form=e.target.closest('[data-english-exercise]');if(!l||!form)return;e.preventDefault();
  const q=l.items.find(q=>q.id===form.dataset.englishExercise);if(!q)return;
  const result=recordEnglishAnswer(state(),l.id,q.id,form.elements.answer.value);if(!result)return;if(q.type!=='dictation')trackPractice(englishKey(l.id,q.id),{type:'objective',score:result.correct?100:0});persist();
  $('english-feedback-'+q.id).innerHTML=feedback(l,q);score(l);
 };
}
