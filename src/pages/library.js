import {DOCUMENTS,DOCUMENT_CATEGORIES,documentPassages} from '../data/document-library.js';
import {MAX_PERSONAL,MAX_TEXT,MAX_NOTE,MAX_DRAFT,allDocuments,documentById,readLibraryEntry,editLibraryEntry,filterDocuments,documentProgress,clozeCorrect,glossarySegments,addPersonalDocument,removePersonalDocument,exportDocumentNotes,safeDocumentURL,analysisWordCount,minimumAnalysisWords} from '../services/document-library.js';
import {appState} from '../state/store.js';
import {saveState} from '../services/storage.js';
import {getFlashcards} from '../state/content.js';
import {refreshDueCounters} from '../services/spaced-repetition.js';
import {switchView} from '../app/navigation.js';
import {motionExport,animatePaper,motionValidation} from '../components/motion.js';
import {$,escHtml as h} from '../utils/dom.js';

const root=()=>$('library-root');
const state=()=>appState.profile.documentLibrary;
let filters={query:'',category:'all',level:'all',status:'all',sort:'featured'};
let pendingImport=null,saveTimer=null,glossaryIndex=null,returnFocus=null;
const icon=(n)=>'<span class="px-icon" data-pixel="'+n+'" aria-hidden="true"></span>';
const typeLabel=d=>d.kind==='authentic'?'Extrait authentique':d.kind==='original'?'Modèle fictif':'Texte personnel';
const levelLabel=d=>d.level;
const media=d=>import.meta.env.BASE_URL+'media/'+d.image;
const category=d=>DOCUMENT_CATEGORIES[d.category];
const button=(text,action,g='right',extra='',cls='doc-button')=>'<button type="button" class="'+cls+'" data-lib-action="'+action+'" data-pixel="'+g+'" '+extra+'>'+h(text)+'</button>';
const action=(text,actionName,g,extra='')=>button(text,actionName,g,extra,'doc-text-action');
const chapterLabel=(p,i)=>p.kind==='excerpt'?'Extrait authentique · fragment':p.kind==='original'?'Clause '+(i+1):p.kind==='personal'?'Passage '+(i+1):'Repère '+(i+1);
const statusText=(message)=>{const s=$('library-announcement');if(s)s.textContent=message;const visible=$('doc-save-state');if(visible)visible.textContent=message;const problem=$('library-notification');if(problem){problem.hidden=!message.startsWith('Échec');problem.textContent=problem.hidden?'':message;}};
function persist(){
 clearTimeout(saveTimer);saveTimer=null;
 const ok=saveState(true,{cloud:false});
 statusText(ok===false?'Échec de la sauvegarde locale. Exportez vos notes avant de fermer.':'Enregistré sur cet appareil.');
 return ok;
}
function scheduleSave(){clearTimeout(saveTimer);statusText('Enregistrement…');saveTimer=setTimeout(persist,350);}
export function leaveLibrary(){if(saveTimer!==null)persist();$('doc-glossary-dialog')?.close();glossaryIndex=null;}
export function focusDocument(id){appState.libraryOpenId=documentById(state(),id)?.id||null;}
export function openLibraryImport({title='',url='',sourceLabel=''}={}){
 pendingImport={title,url:safeDocumentURL(url),sourceLabel};appState.libraryOpenId=null;
 filters={...filters,category:'all',query:'',level:'all',status:'all'};
 switchView('library');
}
function syncURL(id){
 if(appState.currentView!=='library')return;
 try{const u=new URL(location.href);if(id)u.searchParams.set('doc',id);else u.searchParams.delete('doc');history.replaceState(null,'',u);}catch{}
}
function openDocument(id){
 const d=documentById(state(),id);if(!d)return;
 if(saveTimer!==null)persist();
 appState.libraryOpenId=id;state().lastOpened=id;persist();renderLibrary();window.scrollTo({top:0,behavior:'instant'});document.querySelector('#doc-reader-title')?.focus({preventScroll:true});
 animatePaper(root());
}
const opts=(values,selected)=>values.map(([id,label])=>'<option value="'+h(id)+'" '+(id===selected?'selected':'')+'>'+h(label)+'</option>').join('');
const catalogCard=d=>{
 const e=readLibraryEntry(state(),d.id),p=documentProgress(d,e),c=category(d);
 return '<article class="doc-card"><button class="doc-card-image" type="button" aria-label="Lire '+h(d.title)+'" data-lib-action="open" data-id="'+h(d.id)+'"><img src="'+h(media(d))+'" alt="" loading="lazy" decoding="async" width="640" height="360"><span class="doc-image-type"><span class="px-vignette" data-pixel-scene="'+c.scene+'" aria-hidden="true"></span></span></button><div class="doc-card-body"><div class="doc-card-meta">'+icon(c.icon)+'<span>'+h(c.label)+' · '+levelLabel(d)+'</span><span class="doc-card-year">'+(d.year??'')+'</span></div><h2 lang="en">'+h(d.title)+'</h2><p class="doc-card-context">'+h(d.context)+'</p><div class="doc-card-status"><span>'+typeLabel(d)+'</span>'+(p.complete?'<span class="doc-status-ok">Parcours terminé</span>':e.read?'<span class="doc-status-ok">Lu</span>':e.draft||e.quiz!==null?'<span>En cours</span>':'')+'</div><div class="doc-card-foot">'+button('Lire le document','open','book','data-id="'+h(d.id)+'"','doc-text-action')+button(e.favorite?'Retirer le favori':'Ajouter aux favoris','favorite','bookmark','data-id="'+h(d.id)+'" aria-pressed="'+e.favorite+'"','doc-icon-button')+'</div></div></article>';
};
function updateCatalog(){
 const list=filterDocuments(state(),filters),grid=$('doc-grid');
 if(!grid)return;
 grid.innerHTML=list.length?list.map(catalogCard).join(''):'<div class="doc-empty"><p>Aucun document ne correspond à ces critères.</p>'+button('Effacer les filtres','reset','refresh')+'</div>';
 $('doc-results').textContent=list.length+' document'+(list.length===1?'':'s');
 for(const b of root().querySelectorAll('[data-lib-category]'))b.setAttribute('aria-pressed',String(b.dataset.libCategory===filters.category));
}
function catalog(){
 const docs=allDocuments(state()),read=docs.filter(d=>readLibraryEntry(state(),d.id).read).length;
 const last=documentById(state(),state().lastOpened),seed=pendingImport;pendingImport=null;
 root().innerHTML='<header class="doc-masthead"><div class="doc-masthead-copy"><p class="section-eyebrow">LECTURE DOCUMENTAIRE</p><h1>La Bibliothèque<span>.</span></h1><p>Lire les textes qui ont façonné le droit, les sociétés et l’économie. Examinez les sources, enrichissez votre vocabulaire et construisez votre propre analyse.</p><div class="doc-masthead-actions">'+button('Importer un texte','import','plus','','doc-primary')+(last?button('Reprendre la lecture','open','bookmark','data-id="'+h(last.id)+'"'):'')+'</div><div class="doc-masthead-meta"><span>'+DOCUMENTS.filter(d=>d.kind==='authentic').length+' sources authentiques</span><span>'+read+'/'+docs.length+' lus</span></div></div><figure><img src="'+h(import.meta.env.BASE_URL+'media/lexascend-study.webp')+'" alt="Illustration éditoriale d’un espace d’étude et de lecture." width="1200" height="800"><figcaption>Illustration LexAscend</figcaption></figure></header>'+
 '<section class="doc-catalogue" aria-labelledby="doc-title"><div class="doc-catalogue-head"><h2 id="doc-title" data-pixel="book">Catalogue</h2><span id="doc-results" role="status"></span></div><nav class="doc-categories" aria-label="Domaines">'+[['all',{label:'Tous',icon:'layers'}],...Object.entries(DOCUMENT_CATEGORIES)].map(([key,v])=>'<button type="button" data-lib-category="'+key+'" data-pixel="'+v.icon+'" aria-pressed="'+(key===filters.category)+'">'+h(v.label)+'</button>').join('')+'</nav><div class="doc-filters"><label>Rechercher<input id="doc-search" type="search" value="'+h(filters.query)+'" placeholder="Mot, auteur, titre, notion…" autocomplete="off"></label><label>Niveau<select id="doc-level">'+opts([['all','Tous niveaux'],['A2','A2'],['B1','B1'],['B2','B2'],['C1','C1']],filters.level)+'</select></label><label>Lecture<select id="doc-status">'+opts([['all','Tout'],['favorite','Favoris'],['read','Lus'],['unread','À lire']],filters.status)+'</select></label><label>Tri<select id="doc-sort">'+opts([['featured','Sélection'],['chronological','Chronologique'],['title','Titre A–Z'],['level','Niveau']],filters.sort)+'</select></label></div><div id="doc-grid" class="doc-grid"></div></section>'+
 '<details class="doc-import-panel" id="doc-import-panel" '+(seed?'open':'')+'><summary>Importer un document personnel</summary><p>Collez un texte que vous êtes autorisé à utiliser (30 à '+MAX_TEXT.toLocaleString('fr-FR')+' caractères). Il sera lu et annoté localement, sans téléchargement automatique ni envoi à une IA. '+state().personal.length+'/'+MAX_PERSONAL+' documents personnels.</p><form id="doc-import-form"><label>Titre<input name="title" required maxlength="180" value="'+h(seed?.title||'')+'"></label><div class="doc-import-row"><label>Source ou auteur (facultatif)<input name="sourceLabel" maxlength="180" value="'+h(seed?.sourceLabel||'')+'"></label><label>Niveau estimé<select name="level">'+opts([['A2','A2'],['B1','B1'],['B2','B2'],['C1','C1']],'B2')+'</select></label></div><label>URL de la source (facultatif, https)<input name="sourceURL" type="url" maxlength="2000" value="'+h(seed?.url||'')+'"></label><label>Texte à étudier<textarea name="text" required minlength="30" maxlength="'+MAX_TEXT+'" rows="8" placeholder="Collez ici le passage ou le document…"></textarea></label><p class="doc-small">Source et contenu importés non vérifiés. Le glossaire existant est proposé à titre indicatif ; aucun exercice automatique n’est inventé.</p><button class="doc-primary" type="submit" data-pixel="folder">Ouvrir dans le lecteur</button><p id="doc-import-error" role="alert"></p></form></details><p class="doc-catalogue-note">Les extraits cités sont courts et accompagnés d’un lien vers le document officiel intégral. Les lectures guidées et illustrations sont des créations pédagogiques, non des fac-similés.</p>';
 updateCatalog();
 if(seed)setTimeout(()=>{$('doc-import-panel')?.scrollIntoView({block:'start'});$('doc-import-form')?.elements.text.focus();},40);
}
function passageHTML(d,p,i,e){
 const selected=e.highlights.includes(p.id),note=e.annotations[p.id]||'';
 const text=glossarySegments(p.text,d.terms).map(part=>part.term===undefined?h(part.text):'<button type="button" class="doc-term" data-lib-term="'+part.term+'">'+h(part.text)+'</button>').join('');
 return '<section class="doc-passage '+(selected?'is-highlighted':'')+'" data-passage="'+p.id+'"><div class="doc-passage-bar"><span>'+h(chapterLabel(p,i))+'</span><button type="button" class="doc-passage-mark" data-lib-action="highlight" data-id="'+p.id+'" data-pixel="bookmark" aria-pressed="'+selected+'">'+(selected?'Passage marqué':'Marquer le passage')+'</button></div>'+(p.kind==='excerpt'?'<blockquote lang="en">“'+text+'”</blockquote>':'<p lang="en">'+text+'</p>')+'<details class="doc-annotation" '+(note?'open':'')+'><summary>'+icon('pencil')+(note?'Annotation':'Annoter ce passage')+'</summary><label class="sr-only" for="doc-note-'+p.id+'">Annotation du passage</label><textarea id="doc-note-'+p.id+'" data-lib-annotation="'+p.id+'" rows="2" maxlength="'+MAX_NOTE+'" placeholder="Votre annotation…">'+h(note)+'</textarea></details></section>';
}
function feedback(d,e){
 const q=e.quiz===null?'':(e.quiz===d.quiz.correct?'Réponse correcte. ':'À revoir. ')+d.quiz.explanation;
 const c=!e.clozeChecked?'':(clozeCorrect(d,e.cloze)?'Réponse correcte. ':'À revoir. ')+d.cloze.explanation+(clozeCorrect(d,e.cloze)?'':' Réponse attendue : '+d.cloze.answers.join(' / ')+'.');
 return {q,c};
}
function practiceHTML(d,e){
 if(!d.quiz)return '<section class="doc-practice"><h2 data-pixel="write">Analyse personnelle</h2><p>Résumez le texte en anglais, identifiez son enjeu et relevez deux passages utiles. Aucun exercice corrigé ni score automatique n’est disponible pour un texte importé.</p><label for="doc-draft">Votre synthèse</label><textarea id="doc-draft" rows="6" maxlength="'+MAX_DRAFT+'">'+h(e.draft)+'</textarea></section>';
 const {q,c}=feedback(d,e);
 return '<section class="doc-practice" aria-labelledby="doc-practice-title"><div class="doc-practice-heading"><h2 id="doc-practice-title" data-pixel="write">Atelier d’analyse</h2><span id="doc-objective">'+documentProgress(d,e).objective+'/2 vérifications réussies</span></div>'+
 '<form id="doc-quiz" class="doc-task"><h3>Comprendre le document</h3><fieldset><legend lang="en">'+h(d.quiz.question)+'</legend>'+d.quiz.options.map((x,i)=>'<label class="doc-option"><input type="radio" name="answer" value="'+i+'" '+(e.quiz===i?'checked':'')+' required><span lang="en">'+h(x)+'</span></label>').join('')+'</fieldset><button type="submit" class="doc-button" data-pixel="check">Vérifier</button><p id="doc-quiz-feedback" class="doc-feedback" role="status">'+h(q)+'</p></form>'+
 '<form id="doc-cloze" class="doc-task"><h3>Mobiliser le vocabulaire</h3><label for="doc-cloze-input" lang="en">'+h(d.cloze.prompt)+'</label><input id="doc-cloze-input" required maxlength="150" value="'+h(e.cloze)+'" autocomplete="off" spellcheck="false"><button type="submit" class="doc-button" data-pixel="check">Corriger</button><p id="doc-cloze-feedback" class="doc-feedback" role="status">'+h(c)+'</p></form>'+
 '<div class="doc-task doc-writing"><h3>Rédiger une analyse</h3><p lang="en">'+h(d.writing.prompt)+'</p><ul class="doc-writing-criteria">'+d.writing.criteria.map(x=>'<li lang="en">'+h(x)+'</li>').join('')+'</ul><label for="doc-draft">Your answer</label><textarea id="doc-draft" rows="7" maxlength="'+MAX_DRAFT+'" placeholder="Write your analysis in English…">'+h(e.draft)+'</textarea><div class="doc-writing-bar"><span id="doc-word-count">'+wordCount(e.draft)+' mots · minimum de clôture : '+minimumAnalysisWords(d)+'</span>'+button(e.model?'Masquer la proposition':'Afficher une proposition de correction','model','eye','id="doc-model-button" '+(!e.draft.trim()?'disabled':''))+'</div><div id="doc-model" '+(!e.model?'hidden':'')+'><h4>Exemple de réponse (non noté)</h4><p lang="en">'+h(d.writing.model)+'</p><p class="doc-small">Comparez votre rédaction au modèle, puis auto-évaluez-vous. Il ne s’agit pas d’une note CECRL.</p>'+d.writing.criteria.map((x,i)=>'<label class="doc-option"><input type="checkbox" data-lib-criterion="'+i+'" '+(e.checks.includes(i)?'checked':'')+'><span lang="en">'+h(x)+'</span></label>').join('')+'</div></div></section>';
}
const wordCount=analysisWordCount;
function reader(d){
 const e=readLibraryEntry(state(),d.id),p=documentProgress(d,e),passages=documentPassages(d);
 const src=d.source;
 root().innerHTML='<div class="doc-reader-toolbar">'+action('Tous les documents','back','left')+'<div>'+button(e.favorite?'Favori enregistré':'Favori','favorite','bookmark','data-id="'+h(d.id)+'" aria-pressed="'+e.favorite+'"')+button(e.read?'Lu':'Marquer lu','read','read','aria-pressed="'+e.read+'" id="doc-mark-read"')+button('Exporter les notes','export','download')+button('Mon carnet','notebook','notes')+'</div></div><header class="doc-reader-header"><div><p class="doc-reader-meta">'+icon(category(d).icon)+h(category(d).label)+' · '+d.level+' · '+typeLabel(d)+'</p><h1 id="doc-reader-title" tabindex="-1" lang="en">'+h(d.title)+'</h1><p>'+h(d.context)+'</p>'+(src?'<div class="doc-source"><strong>'+h(src.author)+'</strong><span>'+h(src.date)+' · '+h(src.section)+'</span><a class="doc-button" data-pixel="external" href="'+h(src.url)+'" target="_blank" rel="noopener noreferrer">Lire le document intégral à la source</a></div>':d.kind==='personal'&&d.sourceURL?'<div class="doc-source"><span>'+h(d.sourceLabel||'Source indiquée par vous')+'</span><a class="doc-button" data-pixel="external" href="'+h(d.sourceURL)+'" target="_blank" rel="noopener noreferrer">Ouvrir la source indiquée</a></div>':'')+'</div><figure><img src="'+h(media(d))+'" alt="" width="640" height="360"><figcaption>Illustration éditoriale — pas une archive</figcaption></figure></header>'+
 '<div class="doc-reading-layout"><div class="doc-reading-main"><div class="doc-reading-key"><span>'+icon('notes')+(d.kind==='authentic'?'Extrait de la source puis lecture guidée originale':d.kind==='original'?'Document d’exercice fictif':'Texte fourni par vous')+'</span><span>'+icon('cards')+'Cliquer sur un terme souligné</span></div>'+passages.map((passage,i)=>passageHTML(d,passage,i,e)).join('')+practiceHTML(d,e)+(d.related.length?'<section class="doc-related"><h2 data-pixel="path">Pour prolonger la lecture</h2><div>'+d.related.map((r,i)=>button(r.label,'related','right','data-index="'+i+'"')).join('')+'</div></section>':'')+'</div>'+
 '<aside class="doc-aside"><details class="lex-study-contents" data-lex-study-contents open><summary><span class="px-icon" data-pixel="notes" aria-hidden="true"></span><span>Carnet &amp; glossaire</span></summary><section class="doc-notebook"><h2 data-pixel="notes">Mon carnet</h2><p id="doc-progress-state">'+progressLabel(d,e)+'</p><label for="doc-general-notes">Notes de lecture</label><textarea id="doc-general-notes" maxlength="4000" rows="6" placeholder="Les idées, termes et faits à retenir…">'+h(e.notes)+'</textarea><p class="doc-small" id="doc-save-state">Carnet privé, enregistré localement.</p></section><section class="doc-glossary"><h2 data-pixel="cards">Glossaire '+(d.kind==='personal'?'indicatif':'contextuel')+'</h2>'+(d.kind==='personal'?'<p class="doc-small">Sens issus du catalogue : vérifiez leur pertinence dans votre texte.</p>':'')+(d.terms.length?'<ul>'+d.terms.map((t,i)=>'<li><button type="button" data-lib-term="'+i+'"><strong lang="en">'+h(t.en)+'</strong><span>'+h(t.fr)+(e.terms.includes(t.en)?' · Fiche ✓':'')+'</span></button></li>').join('')+'</ul>':'<p>Aucun terme pré-défini reconnu dans ce texte.</p>')+'</section>'+(d.kind==='personal'?'<button type="button" data-lib-action="delete" data-pixel="close" class="doc-danger">Supprimer ce document</button>':'')+'</details></aside></div><dialog class="doc-dialog" id="doc-glossary-dialog" aria-labelledby="doc-term-title"><div class="doc-dialog-head"><p>Lexique · '+(d.kind==='personal'?'sens indicatif':'dans ce document')+'</p><button class="doc-button" type="button" data-lib-action="term-close" data-pixel="close">Fermer</button></div><div id="doc-term-content"></div></dialog>';
}
function progressLabel(d,e){const p=documentProgress(d,e);return p.complete?'Lecture et atelier réalisés':(e.read?'Lecture terminée':'Lecture en cours')+(d.quiz?' · '+p.objective+'/2 vérifications':'');}
function updateProgress(d,e){
 if($('doc-progress-state'))$('doc-progress-state').textContent=progressLabel(d,e);
 if($('doc-objective'))$('doc-objective').textContent=documentProgress(d,e).objective+'/2 vérifications réussies';
}
function showTerm(d,index,trigger){
 const t=d.terms[index],dialog=$('doc-glossary-dialog');if(!t||!dialog)return;
 glossaryIndex=index;returnFocus=trigger;
 $('doc-term-content').innerHTML='<h2 id="doc-term-title" lang="en">'+h(t.en)+'</h2><p class="doc-term-fr">'+h(t.fr)+'</p><h3>Definition</h3><p lang="en">'+h(t.definition)+'</p><h3>Example</h3><p lang="en">'+h(t.example)+'</p>'+button('Ajouter aux fiches de vocabulaire','term-add','plus','','doc-primary')+'<p class="doc-small" id="doc-term-status" role="status"></p>';
 dialog.onclose=()=>{glossaryIndex=null;returnFocus?.focus({preventScroll:true});};
 if(!dialog.open)dialog.showModal();
}
function addTerm(d,e,index){
 const t=d.terms[index];if(!t)return;
 const existing=getFlashcards().find(card=>String(card.en||'').toLowerCase()===t.en.toLowerCase()&&String(card.fr||'').toLowerCase()===t.fr.toLowerCase());
 if(!existing)appState.customFlashcards.push({id:'doc-'+d.id+'-'+index,deck:'Bibliothèque',en:t.en,fr:t.fr,ex:t.example});
 if(!e.terms.includes(t.en))e.terms.push(t.en);
 const ok=persist();refreshDueCounters();
 $('doc-term-status').textContent=ok===false?'Sauvegarde locale indisponible.':existing?'Cette fiche est déjà dans votre vocabulaire.':'Fiche ajoutée à vos révisions SM-2.';
}
function exportNotes(d,e,b){
 const url=URL.createObjectURL(new Blob([exportDocumentNotes(d,e)],{type:'text/markdown;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='LexAscend-'+d.id+'-notes.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);motionExport(b);
}
function goRelated(r){if(!r)return;if(r.view==='moocs')appState.moocOpenId=r.id;if(r.view==='english')appState.englishOpenId=r.id;if(r.view==='culture'){appState.cultTab=r.tab||'essays';if(r.tab==='comm')appState.commercialOpenId=r.id;else appState.cultureOpenId=r.id;}switchView(r.view);}
function click(e){
 const cat=e.target.closest('[data-lib-category]');if(cat){filters.category=cat.dataset.libCategory;updateCatalog();return;}
 const term=e.target.closest('[data-lib-term]'),d=documentById(state(),appState.libraryOpenId);
 if(term&&d){showTerm(d,Number(term.dataset.libTerm),term);return;}
 const b=e.target.closest('[data-lib-action]');if(!b)return;
 const a=b.dataset.libAction,id=b.dataset.id;
 if(a==='open')return openDocument(id);
 if(a==='reset'){filters={query:'',category:'all',level:'all',status:'all',sort:'featured'};catalog();return;}
 if(a==='import'){const panel=$('doc-import-panel');if(panel){panel.open=true;panel.scrollIntoView({block:'start'});$('doc-import-form')?.elements.title.focus();}return;}
 if(a==='back'){leaveLibrary();appState.libraryOpenId=null;renderLibrary();window.scrollTo({top:0,behavior:'instant'});$('doc-search')?.focus({preventScroll:true});return;}
 if(a==='favorite'){
  const entry=editLibraryEntry(state(),id);if(!entry)return;
  entry.favorite=!entry.favorite;persist();
  if(d){b.setAttribute('aria-pressed',String(entry.favorite));b.textContent=entry.favorite?'Favori enregistré':'Favori';}
  else {updateCatalog();root().querySelector('[data-lib-action="favorite"][data-id="'+id+'"]')?.focus({preventScroll:true});}
  return;
 }
 if(!d)return;
 const entry=editLibraryEntry(state(),d.id);
 switch(a){
  case 'read':entry.read=!entry.read;b.setAttribute('aria-pressed',String(entry.read));b.textContent=entry.read?'Lu':'Marquer lu';persist();updateProgress(d,entry);if(entry.read)motionValidation(b,true);break;
  case 'highlight':if(!documentPassages(d).some(p=>p.id===id))break;entry.highlights=entry.highlights.includes(id)?entry.highlights.filter(x=>x!==id):[...entry.highlights,id];b.setAttribute('aria-pressed',String(entry.highlights.includes(id)));b.textContent=entry.highlights.includes(id)?'Passage marqué':'Marquer le passage';b.closest('[data-passage]')?.classList.toggle('is-highlighted',entry.highlights.includes(id));persist();break;
  case 'term-close':$('doc-glossary-dialog').close();returnFocus?.focus();break;
  case 'term-add':addTerm(d,entry,glossaryIndex);break;
  case 'notebook':{const notebook=root().querySelector('.doc-aside [data-lex-study-contents]');if(notebook){notebook.open=true;notebook.scrollIntoView({block:'start',behavior:'instant'});}break;}
  case 'export':exportNotes(d,entry,b);break;
  case 'model':if(!entry.draft.trim())break;entry.model=!entry.model;if(entry.model)entry.reviewed=true;$('doc-model').hidden=!entry.model;b.textContent=entry.model?'Masquer la proposition':'Afficher une proposition de correction';persist();updateProgress(d,entry);break;
  case 'related':persist();goRelated(d.related[Number(b.dataset.index)]);break;
  case 'delete':if(d.kind==='personal'&&confirm('Supprimer ce texte ainsi que ses notes et annotations locales ? Les fiches de vocabulaire déjà créées restent disponibles.')){removePersonalDocument(state(),d.id);persist();appState.libraryOpenId=null;renderLibrary();}break;
 }
}
function input(e){
 const x=e.target;
 if(x.id==='doc-search'){filters.query=x.value;updateCatalog();return;}
 const d=documentById(state(),appState.libraryOpenId);if(!d)return;const entry=editLibraryEntry(state(),d.id);
 if(x.id==='doc-general-notes'){entry.notes=x.value.slice(0,4000);scheduleSave();}
 if(x.dataset.libAnnotation&&documentPassages(d).some(p=>p.id===x.dataset.libAnnotation)){const id=x.dataset.libAnnotation;entry.annotations[id]=x.value.slice(0,MAX_NOTE);scheduleSave();}
 if(x.id==='doc-draft'){entry.draft=x.value.slice(0,MAX_DRAFT);if(!entry.draft.trim()){entry.model=false;entry.reviewed=false;entry.checks=[];if($('doc-model')){$('doc-model').hidden=true;$('doc-model').querySelectorAll('input[type=checkbox]').forEach(x=>x.checked=false);}if($('doc-model-button'))$('doc-model-button').textContent='Afficher une proposition de correction';}if($('doc-model-button'))$('doc-model-button').disabled=!entry.draft.trim();if($('doc-word-count'))$('doc-word-count').textContent=wordCount(entry.draft)+' mots · minimum de clôture : '+minimumAnalysisWords(d);updateProgress(d,entry);scheduleSave();}
 if(x.id==='doc-cloze-input'){entry.cloze=x.value.slice(0,150);entry.clozeChecked=false;if($('doc-cloze-feedback'))$('doc-cloze-feedback').textContent='';updateProgress(d,entry);scheduleSave();}
}
function change(e){
 const x=e.target,key={'doc-level':'level','doc-status':'status','doc-sort':'sort'}[x.id];if(key){filters[key]=x.value;updateCatalog();return;}
 const d=documentById(state(),appState.libraryOpenId);if(d&&x.dataset.libCriterion!==undefined){const i=Number(x.dataset.libCriterion);if(!d.writing||i<0||i>=d.writing.criteria.length)return;const entry=editLibraryEntry(state(),d.id);entry.checks=x.checked?[...new Set([...entry.checks,i])]:entry.checks.filter(n=>n!==i);persist();updateProgress(d,entry);}
}
function submit(e){
 const f=e.target;if(!['doc-import-form','doc-quiz','doc-cloze'].includes(f.id))return;e.preventDefault();
 if(f.id==='doc-import-form'){
  try{const fd=new FormData(f);const id='personal-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12));const d=addPersonalDocument(state(),Object.fromEntries(fd),id);persist();openDocument(d.id);}
  catch(err){$('doc-import-error').textContent=err.message;}return;
 }
 const d=documentById(state(),appState.libraryOpenId);if(!d)return;const entry=editLibraryEntry(state(),d.id);
 if(f.id==='doc-quiz'&&d.quiz){
  const val=new FormData(f).get('answer');if(val===null)return;const n=Number(val);if(!Number.isInteger(n)||n<0||n>=d.quiz.options.length)return;entry.quiz=n;
  $('doc-quiz-feedback').textContent=feedback(d,entry).q;motionValidation($('doc-quiz-feedback'),n===d.quiz.correct);
 }
 if(f.id==='doc-cloze'&&d.cloze){entry.cloze=$('doc-cloze-input').value.slice(0,150);if(!entry.cloze.trim())return;entry.clozeChecked=true;$('doc-cloze-feedback').textContent=feedback(d,entry).c;motionValidation($('doc-cloze-feedback'),clozeCorrect(d,entry.cloze));}
 persist();updateProgress(d,entry);
}
let bound=false;
export function renderLibrary(){
 if(!root())return;
 if(!bound){bound=true;window.addEventListener('pagehide',()=>{if(saveTimer!==null)persist();});root().addEventListener('click',click);root().addEventListener('input',input);root().addEventListener('change',change);root().addEventListener('submit',submit);}
 const d=documentById(state(),appState.libraryOpenId);if(d){appState.libraryOpenId=d.id;if(state().lastOpened!==d.id){state().lastOpened=d.id;persist();}reader(d);syncURL(d.id);}else {appState.libraryOpenId=null;catalog();syncURL(null);}
}
export function relatedDocumentsHTML(view,id){
 const docs=DOCUMENTS.filter(d=>d.related.some(r=>r.view===view&&r.id===id));if(!docs.length)return '';
 return '<div class="doc-course-links"><h3 data-pixel="book">Documents à découvrir</h3><div>'+docs.slice(0,4).map(d=>'<button type="button" class="doc-text-action" data-pixel="notes" data-open-document="'+h(d.id)+'">'+h(d.title)+'</button>').join('')+'</div></div>';
}
export function bindLibraryLinks(){
 document.addEventListener('click',e=>{const b=e.target.closest('[data-open-document]');if(!b)return;focusDocument(b.dataset.openDocument);switchView('library');});
}
