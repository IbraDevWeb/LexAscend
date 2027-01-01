import {saveState} from '../services/storage.js';
import { animatePaper } from "../components/motion.js";
import { getSM2, previewSM2, refreshDueCounters } from "../services/spaced-repetition.js";
import { getFlashcards } from "../state/content.js";
import { appState } from "../state/store.js";
import { $, escHtml, setText } from "../utils/dom.js";
import { todayKey } from "../utils/format.js";
import {collectedCards,knowledgeSummary,sourcesFor,KNOWLEDGE_SOURCES,forgetSource} from '../services/knowledge.js';
import {followKnowledgeSource} from '../components/knowledge-source.js';
import {switchView} from '../app/navigation.js';

const h=escHtml;
const collectedDeck='@collected';
let source='all',query='',listPage=0;
const captured=c=>sourcesFor(appState.profile.knowledge,c.id).length>0;
export function getFcFiltered() {
 const all=getFlashcards(),decks=[...new Set(all.map(c=>c.deck))],sel=$('fc-deck');
 if(sel){
  const options='<option value="ALL">Tous les decks ('+all.length+')</option><option value="@collected">Mes acquis</option>'+decks.filter(d=>d!==collectedDeck&&d!=='ALL').map(d=>'<option value="'+h(d)+'">'+h(d)+'</option>').join('');
  if(sel.dataset.knowledgeOptions!==options){sel.innerHTML=options;sel.dataset.knowledgeOptions=options;}
  if(![...sel.options].some(o=>o.value===appState.fcDeck))appState.fcDeck='ALL';sel.value=appState.fcDeck;
 }
 const today=todayKey(),dueOnly=!!$('fc-due-only')?.checked,calendar=appState.profile.fcSM2;
 let list=appState.fcDeck===collectedDeck?collectedCards(appState.profile.knowledge,all,{source,query,dueOnly,day:today,calendar}):all.filter(c=>(appState.fcDeck==='ALL'||c.deck===appState.fcDeck)&&(!dueOnly||!calendar[c.id]?.due||calendar[c.id].due<=today));
 if(appState.fcOrder.length){const pos=new Map(appState.fcOrder.map((id,i)=>[id,i]));list.sort((a,b)=>(pos.get(a.id)??9999)-(pos.get(b.id)??9999));}
 // Due dates precede new captures for the collected-only review.
 else if(appState.fcDeck===collectedDeck&&dueOnly)list.sort((a,b)=>(calendar[a.id]?.due||'9999').localeCompare(calendar[b.id]?.due||'9999'));
 return list;
}
function setFace(flipped,animate=false){
 appState.fcFlipped=flipped;
 const inner=$('fc-inner');
 inner?.classList.toggle('is-flipped',flipped);
 for(const [selector,hidden] of [['.fc-front',flipped],['.fc-back',!flipped]]){
  const face=inner?.querySelector(selector);if(face){face.inert=hidden;face.setAttribute('aria-hidden',String(hidden));}
 }
 const active=getFcFiltered()[appState.fcIdx];
 for(const b of document.querySelectorAll('.btn-fc-rate'))b.disabled=!active||(!flipped&&(captured(active)||active.kind==='recall'));
 if(animate)animatePaper(inner);else inner?.classList.remove('lex-paper-turn');
}
export function flipFlashcard(){
 if(!getFcFiltered().length)return;
 if($('fc-inner')?.contains(document.activeElement))$('fc-scene')?.focus();
 setFace(!appState.fcFlipped,true);
}
function prepareCollection(due){
 source='all';query='';listPage=0;appState.fcDeck=collectedDeck;appState.fcOrder=[];appState.fcIdx=0;
 $('fc-due-only').checked=due;$('knowledge-search').value='';$('knowledge-source-filter').value='all';
}
export function openFlashcardById(id){
 const c=getFlashcards().find(x=>x.id===id);if(!c)return false;
 prepareCollection(false);appState.fcDeck=captured(c)?collectedDeck:'ALL';appState.fcIdx=getFcFiltered().findIndex(x=>x.id===id);switchView('flashcards');return true;
}
export function openKnowledgeReview(due=true){
 prepareCollection(due);switchView('flashcards');
}
function renderCollection(list,c){
 const all=getFlashcards(),p=appState.profile,s=knowledgeSummary(p,all,todayKey()),active=appState.fcDeck===collectedDeck;
 setText('fc-total',all.length);
 setText('knowledge-count',s.total?s.total+' fiche(s) collectée(s) · '+s.due+' à réviser':'Retrouve ici les règles, corrections et mots ajoutés depuis tes cours.');
 $('knowledge-due').disabled=!s.due;$('knowledge-all').disabled=!s.total;
 $('knowledge-filters').hidden=!active;$('knowledge-catalogue').hidden=!active;
 const origins=$('knowledge-origins'),links=c?sourcesFor(p.knowledge,c.id):[];
 origins.hidden=!links.length;
 origins.innerHTML=links.length?'<p class="knowledge-origin-label">Retrouver le contexte</p><ul>'+links.map((s,i)=>'<li><button type="button" class="curriculum-link" data-knowledge-origin="'+i+'">'+h(KNOWLEDGE_SOURCES[s.type])+' · '+h(s.label)+' →</button>'+(s.type==='watch'?'<a class="knowledge-source-link" href="'+h(s.id)+'" target="_blank" rel="noopener noreferrer">Publication ↗</a>':'')+'</li>').join('')+'</ul><details class="knowledge-detach"><summary>Gérer les liens</summary><p class="text-xs text-muted">Détacher une origine ne supprime pas la fiche ni sa répétition espacée.</p>'+links.map((s,i)=>'<button type="button" class="curriculum-link" data-knowledge-detach="'+i+'">Détacher '+h(s.label)+'</button>').join('')+'</details><p class="text-xs text-muted" data-knowledge-origin-status role="status"></p>':'';
 origins.querySelectorAll('[data-knowledge-origin]').forEach(b=>b.onclick=()=>{if(!followKnowledgeSource(links[Number(b.dataset.knowledgeOrigin)]))origins.querySelector('[data-knowledge-origin-status]').textContent='Source originale indisponible dans cette copie. La fiche reste révisable.';});
 origins.querySelectorAll('[data-knowledge-detach]').forEach(b=>b.onclick=()=>{
  const i=Number(b.dataset.knowledgeDetach);if(!confirm('Détacher cette origine ? La fiche et son échéance seront conservées.'))return;
  const before=structuredClone(p.knowledge);
  if(forgetSource(p.knowledge,c.id,i)){if(!saveState(true,{cloud:false})){p.knowledge=before;origins.querySelector('[data-knowledge-origin-status]').textContent='Sauvegarde indisponible : lien conservé.';return;}renderFlashcard();}
 });
 if(!active)return;
 const filter=$('knowledge-source-filter');
 const options='<option value="all">Toutes</option>'+Object.entries(KNOWLEDGE_SOURCES).filter(([id])=>all.some(c=>sourcesFor(p.knowledge,c.id).some(s=>s.type===id))).map(([k,v])=>'<option value="'+k+'">'+h(v)+'</option>').join('');
 if(filter.dataset.options!==options){filter.innerHTML=options;filter.dataset.options=options;}
 if(![...filter.options].some(o=>o.value===source)){source='all';filter.value='all';}else filter.value=source;
 setText('knowledge-list-title','Retrouver une fiche ('+list.length+')');
 listPage=Math.max(0,Math.min(listPage,Math.max(0,Math.ceil(list.length/12)-1)));
 $('knowledge-list').innerHTML=list.length?'<ul>'+list.slice(listPage*12,listPage*12+12).map((c,i)=>'<li><button type="button" data-knowledge-pick="'+(listPage*12+i)+'">'+h(c.en)+' <small>'+h(c.deck)+'</small></button></li>').join('')+'</ul>'+(list.length>12?'<div class="knowledge-actions"><button class="coach-secondary" type="button" id="knowledge-prev" '+(listPage===0?'disabled':'')+'>←</button><span>'+(listPage+1)+' / '+Math.ceil(list.length/12)+'</span><button class="coach-secondary" id="knowledge-next" type="button" '+((listPage+1)*12>=list.length?'disabled':'')+'>→</button></div>':''):'<p class="text-sm text-muted">Aucune fiche pour ces filtres.</p>';
 $('knowledge-list').querySelectorAll('[data-knowledge-pick]').forEach(b=>b.onclick=()=>{appState.fcIdx=Number(b.dataset.knowledgePick);renderFlashcard();$('fc-scene').scrollIntoView({block:'center',behavior:'instant'});$('fc-scene').focus({preventScroll:true});});
 if($('knowledge-prev'))$('knowledge-prev').onclick=()=>{listPage--;renderCollection(list,c);};
 if($('knowledge-next'))$('knowledge-next').onclick=()=>{listPage++;renderCollection(list,c);};
}
export function renderFlashcard(){
 const list=getFcFiltered();
 if(appState.fcIdx>=list.length)appState.fcIdx=0;if(appState.fcIdx<0)appState.fcIdx=Math.max(0,list.length-1);
 const c=list[appState.fcIdx];
 setFace(false);
 $('fc-scene')?.setAttribute('aria-disabled',String(!c));
 $('fc-scene').classList.toggle('is-recall',c?.kind==='recall');
 $('btn-fc-dir').disabled=c?.kind==='recall'||!c;$('btn-fc-tts').hidden=c?.kind==='recall'||!c;
 $('btn-fc-prev').disabled=!c;$('btn-fc-next').disabled=!c;
 renderCollection(list,c);
 if(!c){setText('fc-counter','0 / 0');setText('fc-front-text','Aucune fiche pour cette sélection.');setText('fc-front-tag','Révisions');setText('fc-meta','—');setText('fc-back-text','');setText('fc-back-ex','');refreshDueCounters();return;}
 const s=getSM2(c.id),reverse=c.kind!=='recall'&&appState.fcReverse;
 setText('fc-counter',(appState.fcIdx+1)+' / '+list.length);
 setText('fc-meta',s.due?'Éch. '+s.due+' · '+s.interval+' j':'Nouvelle fiche');
 setText('fc-ef','EF '+(s.ease||2.5).toFixed(2));
 setText('fc-front-tag',c.deck+(c.kind==='recall'?' · rappel actif':''));
 setText('fc-front-text',reverse?c.fr:c.en);setText('fc-back-text',reverse?c.en:c.fr);setText('fc-back-ex',c.ex||'');
 setText('lbl-int-again','séance');setText('lbl-int-hard',previewSM2(c.id,'hard')+' j');setText('lbl-int-master',previewSM2(c.id,'master')+' j');
 refreshDueCounters();
}
export function initKnowledgeReview(){
 $('knowledge-all').onclick=()=>{prepareCollection(false);renderFlashcard();$('knowledge-catalogue').open=true;};
 $('knowledge-due').onclick=()=>{prepareCollection(true);renderFlashcard();};
 $('knowledge-exit').onclick=()=>{source='all';query='';listPage=0;appState.fcDeck='ALL';appState.fcOrder=[];appState.fcIdx=0;$('fc-due-only').checked=false;renderFlashcard();};
 $('knowledge-source-filter').onchange=e=>{source=e.target.value;listPage=0;appState.fcIdx=0;renderFlashcard();};
 $('knowledge-search').oninput=e=>{query=e.target.value;listPage=0;appState.fcIdx=0;renderFlashcard();};
}
