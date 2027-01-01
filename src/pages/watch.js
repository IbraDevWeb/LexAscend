import {isOffline} from '../services/connectivity.js';
import {collectWithFeedback} from '../components/knowledge-capture.js';
import {switchView} from '../app/navigation.js';
import {openLibraryImport} from "./library.js";
import {trackPractice} from '../services/adaptive-tracking.js';
import {adequateBrief,watchKey} from '../services/unified-curriculum.js';
import {motionExport,setLoadingMotion} from '../components/motion.js';
import {$,$$,escHtml as h,on,setHTML,setText} from '../utils/dom.js';
import {WATCH_DESKS,headlineVocabulary} from '../data/watch-learning.js';
import {WATCH_SOURCES,WATCH_REGIONS,articleSource,articleMembership,defaultWatchFilters,filterArticles,mergeJournal,normalizeSnapshot,readJournal,pickWatchEdition} from '../services/watch.js';

const REMOTE='https://raw.githubusercontent.com/IbraDevWeb/LexAscend/main/public/watch.json';
const LOCAL=new URL(import.meta.env.BASE_URL+'watch.json',document.baseURI).href;
const deployed=location.hostname==='ibradevweb.github.io';
const filters=defaultWatchFilters();
let journal=readJournal(localStorage);
let snapshot=null,origin='',busy=false,limit=12,selected=null,message='';
const dateFormat=new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeZone:'Europe/Paris'});
const timeFormat=new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Paris'});
const fmtDate=d=>dateFormat.format(new Date(d));
const fmtTime=d=>timeFormat.format(new Date(d));
const dateLabel=a=>a.dateKind==='updated'?'Mis à jour le':a.dateKind==='published'?'Publié le':'Daté du';
const membershipLabels={archive:'Archive du flux',retained:'Dernière copie réussie',journal:'Conservé dans le carnet'};
const categoryLabel=s=>s.category==='legal'?'Juridique':'Économie';
try{const prior=localStorage.getItem('lexascend_watch_snapshot_v1');if(prior){snapshot=normalizeSnapshot(JSON.parse(prior));origin='Dernière copie enregistrée';}}catch{}
function rememberSnapshot(){if(snapshot)try{localStorage.setItem('lexascend_watch_snapshot_v1',JSON.stringify(snapshot));}catch{}}
const articles=()=>mergeJournal(snapshot?.articles||[],journal);
const lookup=id=>articles().find(a=>a.id===id);
const entryFor=a=>journal[a.id]||{article:a,saved:false,read:false,notes:''};
const statusOf=a=>articleMembership(a,snapshot);
const countHealthy=()=>snapshot?Object.values(snapshot.sources).filter(s=>s.status==='ok').length:0;
const feedsLabel=()=>`${countHealthy()}/${WATCH_SOURCES.length} flux collectés`;

function updateJournal(a,patch){
 const prior=journal[a.id];journal[a.id]={...entryFor(a),article:a,...patch};
 try{localStorage.setItem('lexascend_watch_journal_v1',JSON.stringify(journal));return true;}
 catch{if(prior)journal[a.id]=prior;else delete journal[a.id];message='Sauvegarde locale indisponible : la modification n’a pas été enregistrée.';renderStatus();return false;}
}
// Candidates are actual collected publications; keep existing journal entries.
export function coachWatchCandidates(desk){
 return (snapshot?.articles||[]).filter(a=>!desk||articleSource(a).desk===desk);
}
export function coachWatchContext(a){
 const source=articleSource(a);
 return {label:source.name||source.id,date:dateLabel(a)+' '+fmtDate(a.published),membership:membershipLabels[statusOf(a)]||'Collecte actuelle'};
}
export async function refreshCoachWatch(){await refresh();return coachWatchCandidates();}
export function saveCoachWatchBrief(a,value){
 if(!adequateBrief(value)||!coachWatchCandidates().some(x=>x.id===a.id))return false;
 const prefix=entryFor(a).notes,notes=(prefix?prefix+'\n\n':'')+'[Parcours · '+new Date().toLocaleDateString('fr-FR')+']\n'+value.trim();
 if(notes.length>6000)return false;
 return updateJournal(a,{notes,saved:true,read:true});
}
function renderStatus(){
 let info=busy?'Actualisation en cours…':snapshot?`${origin} · dernière collecte : ${fmtTime(snapshot.checkedAt)} (Paris) · ${feedsLabel()}`:'Aucune copie de la veille disponible. Réessayez lorsque vous êtes connecté.';
 if(snapshot&&Date.now()-Date.parse(snapshot.checkedAt)>72*3600000)info+=' · collecte ancienne';
 if(snapshot&&countHealthy()<WATCH_SOURCES.length&&!busy)info+=' · certains flux peuvent provenir d’une ancienne copie';
 if(message)info+=' — '+message;
 setText('watch-status',info);
 setText('watch-hero-count',snapshot?`${snapshot.articles.length} publications · ${WATCH_SOURCES.length} flux officiels`:busy?'Chargement…':'Aucune publication');
 $('watch-refresh').disabled=busy;setLoadingMotion($('watch-refresh'),busy);
}
function renderSources(){
 setText('watch-source-summary',snapshot?feedsLabel():'En attente');
 setHTML('watch-sources',WATCH_SOURCES.map(s=>{
  const status=snapshot?.sources[s.id],label=status?.status==='ok'?'Collecté':status?.lastSuccess?'Copie conservée':'Non disponible';
  const n=snapshot?.articles.filter(a=>a.source===s.id).length||0;
  return `<div class="source-row watch-source-row"><div class="min-w-0"><a href="${h(s.site)}" target="_blank" rel="noopener noreferrer" class="watch-link source-name">${h(s.name)} ↗</a><p class="text-xs text-muted">${h(s.region==='WORLD'?'International':s.region)} · ${h(s.topic)}</p><p class="text-xs text-muted">${status?.lastSuccess?fmtTime(status.lastSuccess):'Jamais collecté'}${n?' · '+n+' conservées':''}</p><button class="watch-link" type="button" data-watch-source-filter="${s.id}">Voir les publications</button></div><span class="source-state ${status?.status==='ok'?'source-ok':''}">${label}</span></div>`;
 }).join(''));
}
function renderEdition(){
 const picks=pickWatchEdition(snapshot);
 setText('watch-edition-date',snapshot?'Collecte du '+fmtDate(snapshot.checkedAt):'');
 setHTML('watch-leads',picks.map(a=>{
  const s=articleSource(a),status=statusOf(a);
  return `<article class="watch-lead ${s.category==='legal'?'watch-lead-law':'watch-lead-economy'}"><div class="px-lead-top"><span class="px-vignette" data-pixel-scene="${s.category==='legal'?'legal':'economy'}" aria-hidden="true"></span><div class="watch-lead-meta"><span>${categoryLabel(s)}</span><time datetime="${h(a.published)}">${dateLabel(a)} ${fmtDate(a.published)}</time></div></div><h3 lang="en"><a target="_blank" rel="noopener noreferrer" href="${h(a.url)}">${h(a.title)} <span aria-hidden="true">↗</span></a></h3><p>${h(s.name)}${status!=='current'?' · '+membershipLabels[status]:''}</p><button class="watch-link" type="button" data-watch-action="notes" data-id="${h(a.id)}">Préparer le briefing →</button></article>`;
 }).join('')||'<p class="text-sm text-muted">Les dernières publications apparaissent après la collecte.</p>');
}
function renderRubrics(){
 const latest=snapshot?.articles||[];
 setHTML('watch-desk-list',Object.entries(WATCH_DESKS).map(([id,desk])=>{
  const n=latest.filter(a=>articleSource(a).desk===id).length;
  return `<button type="button" class="watch-rubric-button" data-watch-desk-filter="${id}" aria-pressed="${filters.desk===id}"><span>${h(desk.label)}</span><span>${n} →</span></button>`;
 }).join(''));
}
function card(a){
 const s=articleSource(a),entry=entryFor(a),membership=statusOf(a),terms=headlineVocabulary(a.title).slice(0,3);
 return `<article class="watch-article card-paper">
  <div class="watch-article-top"><span class="watch-tag ${s.category==='legal'?'watch-legal':'watch-economy'}">${s.category==='legal'?'LEGAL':'ECONOMY'}</span><span>${h(WATCH_DESKS[s.desk]?.label||s.topic)}</span><span>${h(s.region==='WORLD'?'International':s.region)} · ${dateLabel(a)} ${fmtDate(a.published)}</span>${entry.read?'<span class="read-label">✓ Lu</span>':''}${membership!=='current'?`<span class="watch-archive">${h(membershipLabels[membership])}</span>`:''}</div>
  <h3 lang="en"><a target="_blank" rel="noopener noreferrer" href="${h(a.url)}">${h(a.title)}</a></h3>
  <p class="watch-byline">${h(s.name)}</p>
  ${terms.length?`<button type="button" class="watch-terms" data-watch-action="notes" data-id="${h(a.id)}"><span>Vocabulaire du titre :</span> <b lang="en">${terms.map(x=>h(x.term)).join(' · ')}</b> <span aria-hidden="true">↗</span></button>`:''}
  <div class="watch-card-actions"><a class="watch-link" data-pixel="external" href="${h(a.url)}" target="_blank" rel="noopener noreferrer">Lire la source</a><div class="watch-actions-right">
   <button type="button" class="watch-action" data-pixel="notes" data-watch-action="notes" data-id="${h(a.id)}">${entry.notes?'Mes notes':'Fiche C1'}</button>
   <button type="button" class="watch-action" data-pixel="bookmark" data-watch-action="saved" data-id="${h(a.id)}" aria-pressed="${entry.saved}">${entry.saved?'Favori enregistré':'Favori'}</button>
   <button type="button" class="watch-action" data-pixel="folder" data-watch-action="library" data-id="${h(a.id)}">Étudier le texte</button>
   <button type="button" class="watch-action" data-pixel="read" data-watch-action="read" data-id="${h(a.id)}" aria-pressed="${entry.read}">${entry.read?'Lu':'Marquer lu'}</button>
  </div></div></article>`;
}
function renderList(){
 const hits=filterArticles(articles(),filters,journal,snapshot);
 setText('watch-result-count',`${hits.length} publication${hits.length!==1?'s':''} · ${filters.sort==='oldest'?'les plus anciennes d’abord':'les plus récentes d’abord'}`);
 let lastDay='';
 const html=hits.slice(0,limit).map(a=>{
  const day=fmtDate(a.published),heading=day!==lastDay?`<h3 class="watch-day-heading"><time datetime="${h(a.published)}">${h(day)}</time></h3>`:'';
  lastDay=day;
  return heading+card(a);
 }).join('');
 setHTML('watch-list',html||`<div class="watch-panel watch-empty"><h3 class="font-serif text-xl">${busy?'Chargement…':snapshot?'Aucune publication trouvée':'Veille indisponible'}</h3><p class="text-sm text-muted mt-2">${snapshot?'Modifiez vos filtres ou votre recherche.':'Actualisez la veille pour réessayer.'}</p><button type="button" class="watch-secondary mt-3" data-watch-reset>Réinitialiser les filtres</button></div>`);
 $('watch-more').classList.toggle('hidden',hits.length<=limit);
 setText('watch-saved-count',Object.values(journal).filter(e=>e.saved).length);
 setText('watch-read-count',Object.values(journal).filter(e=>e.read).length);
 setText('watch-notes-count',Object.values(journal).filter(e=>e.notes?.trim()).length);
 renderRubrics();
}
function renderPreview(){
 const picks=pickWatchEdition(snapshot);
 setHTML('dash-watch-list',picks.map(a=>{
  const s=articleSource(a);
  return `<a class="dash-brief-link" href="${h(a.url)}" target="_blank" rel="noopener noreferrer"><span class="px-vignette" data-pixel-scene="${s.category==='legal'?'legal':'economy'}" aria-hidden="true"></span><span class="watch-tag ${s.category==='legal'?'watch-legal':'watch-economy'}">${s.category==='legal'?'LEGAL':'ECONOMY'}</span><span lang="en" class="dash-brief-title">${h(a.title)} ↗</span><span class="watch-byline">${h(s.name)} · ${fmtDate(a.published)}</span></a>`;
 }).join('')||'<p class="text-sm text-muted">Les publications apparaîtront dès que la copie de veille sera disponible.</p>');
 setText('dash-watch-date',snapshot?'Collecte du '+fmtDate(snapshot.checkedAt):'Veille anglophone');
}
export function renderWatch(){
 renderPreview();
 if(appViewVisible()){renderStatus();renderEdition();renderSources();renderList();}
}
async function getSnapshot(url){
 const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(8000),credentials:'omit'});
 if(!r.ok)throw new Error('Watch HTTP '+r.status);const input=await r.text();
 if(input.length>500000)throw new Error('Oversize feed snapshot');
 return {data:normalizeSnapshot(JSON.parse(input)),offline:r.headers.get('X-LexAscend-Offline')==='1'};
}
let refreshing=null;
function refresh(){if(!refreshing)refreshing=refreshImpl().finally(()=>{refreshing=null;});return refreshing;}
async function refreshImpl(){
 if(busy)return;busy=true;message='';if(appViewVisible())renderStatus();
 // Fetch the two copies in parallel on GitHub Pages; choose the latest
 // actual collection, never the time at which the button was clicked.
 const requests=[{url:LOCAL,label:'Copie locale'},...(deployed&&!isOffline()?[{url:REMOTE,label:'Dépôt GitHub'}]:[])];
 const results=await Promise.allSettled(requests.map(async x=>{
  const got=await getSnapshot(x.url),stamp=Date.parse(got.data.checkedAt),prior=Date.parse(snapshot?.checkedAt||'');
  if(!snapshot||stamp>prior||(stamp===prior&&(x.label==='Dépôt GitHub'||origin!=='Dépôt GitHub'))){
   snapshot=got.data;origin=got.offline?'Copie hors connexion':x.label;renderWatch();document.dispatchEvent(new Event('lex:watch-ready'));
  }
 }));
 const failed=requests.filter((_,i)=>results[i].status==='rejected').map(x=>x.label);
 if(failed.length)message=failed.join(' et ')+' inaccessible(s) ; copie disponible conservée si possible.';
 if(!snapshot)message='Aucune collecte lisible.';
 busy=false;rememberSnapshot();renderWatch();
}
const fields=[['watch-query','query','input'],['watch-region','region','change'],['watch-reading','status','change'],['watch-period','period','change'],['watch-desk','desk','change'],['watch-source','source','change'],['watch-membership','membership','change'],['watch-sort','sort','change']];
function syncFields(){for(const [id,key] of fields)$(id).value=filters[key];$$('[data-watch-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.watchCategory===filters.category)));}
function resetFilters(override={}){Object.assign(filters,defaultWatchFilters(),override);syncFields();limit=12;renderList();}
function showList(){const el=$('watch-list');if(el&&appViewVisible())el.scrollIntoView({block:'start',behavior:'instant'});}
function appViewVisible(){return !$('view-watch').classList.contains('hidden');}
function openNotebook(a){
 selected=a;const s=articleSource(a),desk=WATCH_DESKS[s.desk],terms=headlineVocabulary(a.title);
 setText('watch-note-title',a.title);setText('watch-note-context','Fiche C1 · '+(desk?.label||s.topic));$('watch-note-link').href=a.url;
 $('watch-notes').value=entryFor(a).notes;
 setHTML('watch-note-questions',(desk?.questions||[]).map(q=>`<li>${h(q)}</li>`).join(''));
 setHTML('watch-vocab',terms.length?`<h3>Vocabulaire repéré dans le titre</h3><dl>${terms.map((v,i)=>`<div><dt lang="en">${h(v.term)} <span>— ${h(v.fr)}</span></dt><dd lang="en">${h(v.definition)}</dd><button type="button" class="academy-button" data-knowledge-watch="${i}" data-pixel="plus">+ Fiche de vocabulaire</button></div>`).join('')}</dl>`:'<h3>Vocabulaire</h3><p class="text-xs text-muted">Aucun terme du glossaire reconnu dans ce titre. Relevez trois expressions en lisant la source.</p>');
 setText('watch-note-status','');setText('watch-note-read',entryFor(a).read?'✓ Déjà lu':'Marquer comme lu');
 $('watch-vocab').querySelectorAll('[data-knowledge-watch]').forEach(b=>b.onclick=()=>{const v=terms[Number(b.dataset.knowledgeWatch)];if(!v)return;const r=collectWithFeedback({draft:{deck:'Veille anglophone',en:v.term,fr:v.fr,ex:v.definition},source:{type:'watch',id:a.id,part:v.term.slice(0,100),label:a.title}},b);if(r&&['created','linked','existing'].includes(r.status)&&!journal[a.id]?.collected)updateJournal(a,{collected:true});});
 $('watch-notebook').showModal();
}
export function openCollectedWatch(id){const a=lookup(id);if(!a)return false;switchView('watch');openNotebook(a);return true;}
export function searchWatch(query){return filterArticles(articles(),{query},journal,snapshot).slice(0,8);}
export function showWatchSearch(query){resetFilters({query});}
export function initWatch(){
 if(!deployed){setText('watch-refresh','↻ Recharger la veille');$('watch-local-help').classList.remove('hidden');}
 setHTML('watch-source','<option value="all">Toutes</option>'+WATCH_SOURCES.map(s=>`<option value="${s.id}">${h(s.name)}</option>`).join(''));
 setHTML('watch-desk','<option value="all">Toutes</option>'+Object.entries(WATCH_DESKS).map(([id,d])=>`<option value="${id}">${h(d.label)}</option>`).join(''));
 on('watch-refresh','click',refresh);
 $$('[data-watch-category]').forEach(b=>on(b,'click',()=>{filters.category=b.dataset.watchCategory;filters.source='all';filters.desk='all';syncFields();limit=12;renderList();}));
 for(const [id,key,event] of fields)on(id,event,e=>{filters[key]=e.target.value;limit=12;renderList();});
 $$('[data-watch-quick]').forEach(b=>on(b,'click',()=>{resetFilters({status:b.dataset.watchQuick});$('watch-advanced').open=true;showList();}));
 on('watch-export','click',()=>{
  const entries=Object.values(journal).filter(e=>e.notes||e.saved||e.read);
  const lines=['# LexAscend — Reading notebook',''];
  for(const e of entries){const s=articleSource(e.article);lines.push('## '+e.article.title.replace(/\n/g,' '),e.article.url,s.name,dateLabel(e.article)+' '+fmtDate(e.article.published),e.saved?'Favori':'',e.read?'Lu':'À lire','',e.notes,'');}
  const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/markdown;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='LexAscend_reading_notebook.md';a.click();motionExport($('watch-export'));setTimeout(()=>URL.revokeObjectURL(url),2000);
 });
 on('watch-more','click',()=>{limit+=12;renderList();});
 on('view-watch','click',e=>{
  if(e.target.closest('[data-watch-reset]'))return resetFilters();
  const source=e.target.closest('[data-watch-source-filter]');if(source){resetFilters({source:source.dataset.watchSourceFilter});$('watch-advanced').open=true;showList();return;}
  const desk=e.target.closest('[data-watch-desk-filter]');if(desk){resetFilters({desk:desk.dataset.watchDeskFilter});showList();return;}
  const b=e.target.closest('[data-watch-action]');if(!b)return;
  const a=lookup(b.dataset.id);if(!a)return;
  const action=b.dataset.watchAction;
  if(action==='notes')return openNotebook(a);
  if(action==='library')return openLibraryImport({title:a.title,url:a.url,sourceLabel:articleSource(a).name});
  if(action==='saved'||action==='read'){
   updateJournal(a,{[action]:!entryFor(a)[action]});renderList();
   $$('[data-watch-action]').find(x=>x.dataset.id===a.id&&x.dataset.watchAction===action&&!x.classList.contains('watch-terms'))?.focus({preventScroll:true});
  }
 });
 on('watch-note-save','click',()=>{const value=$('watch-notes').value.slice(0,6000),changed=selected&&entryFor(selected).notes!==value;if(selected&&updateJournal(selected,{notes:value})){if(changed&&adequateBrief(value))trackPractice(watchKey(articleSource(selected).desk),{type:'practice',articleId:selected.id});setText('watch-note-status','Notes enregistrées dans ce navigateur.');renderList();}else setText('watch-note-status','Impossible de sauvegarder les notes.');});
 on('watch-note-read','click',()=>{if(selected&&updateJournal(selected,{read:true})){setText('watch-note-read','✓ Déjà lu');renderList();}});
 // Warn only if a draft would be lost on dismissing the modal.
 on('watch-notebook','cancel',e=>{if(selected&&$('watch-notes').value!==entryFor(selected).notes&&!confirm('Fermer la fiche sans enregistrer le brouillon ?'))e.preventDefault();});
 on('watch-notebook','submit',e=>{if(selected&&$('watch-notes').value!==entryFor(selected).notes&&!confirm('Fermer la fiche sans enregistrer le brouillon ?'))e.preventDefault();});
 renderWatch();refresh();
}
