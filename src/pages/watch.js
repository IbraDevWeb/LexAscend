import { motionExport, setLoadingMotion } from "../components/motion.js";
import { $, $$, escHtml, on, setHTML, setText } from '../utils/dom.js';
import { WATCH_SOURCES, articleSource, filterArticles, mergeJournal, normalizeSnapshot, readJournal } from '../services/watch.js';

const REMOTE = 'https://raw.githubusercontent.com/IbraDevWeb/LexAscend/main/public/watch.json';
const LOCAL = new URL(import.meta.env.BASE_URL + 'watch.json', document.baseURI).href;
const deployed = location.hostname === 'ibradevweb.github.io';
const filters = {category:'all', region:'all', status:'all', query:''};
let journal = readJournal(localStorage);
let snapshot = null, origin = '', busy = false, limit = 12, selected = null, message = '';
const dateFormat = new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeZone:'Europe/Paris'});
const timeFormat = new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Paris'});
try {
  const prior = localStorage.getItem('lexascend_watch_snapshot_v1');
  if (prior) {snapshot = normalizeSnapshot(JSON.parse(prior)); origin = 'Dernière copie enregistrée';}
} catch {}
function rememberSnapshot() {
  if (snapshot) try {localStorage.setItem('lexascend_watch_snapshot_v1', JSON.stringify(snapshot));} catch {}
}
const articles = () => mergeJournal(snapshot?.articles || [],journal);
const lookup = id => articles().find(a => a.id === id);
const entryFor = a => journal[a.id] || {article:a,saved:false,read:false,notes:''};

function updateJournal(a, patch) {
  const prior = journal[a.id];
  journal[a.id] = {...entryFor(a),article:a,...patch};
  try {
    localStorage.setItem('lexascend_watch_journal_v1',JSON.stringify(journal));
    return true;
  } catch {
    if (prior) journal[a.id] = prior;
    else delete journal[a.id];
    message = 'Sauvegarde locale indisponible : la modification n’a pas été enregistrée.';
    renderStatus();
    return false;
  }
}

function renderStatus() {
  const healthy = snapshot ? Object.values(snapshot.sources).filter(s=>s.status==='ok').length : 0;
  let info = busy ? 'Actualisation en cours…' : snapshot
    ? `${origin} · dernière collecte : ${timeFormat.format(new Date(snapshot.checkedAt))} (Paris) · ${healthy}/${WATCH_SOURCES.length} sources disponibles`
    : 'Aucune copie de la veille disponible. Réessayez lorsque vous êtes connecté.';
  if (snapshot && Date.now()-Date.parse(snapshot.checkedAt)>72*3600*1000) info += ' · collecte ancienne';
  if (message) info += ' — ' + message;
  setText('watch-status', info);
  setText('watch-hero-count', snapshot ? `${snapshot.articles.length} publications · ${WATCH_SOURCES.length} sources` : busy ? 'Chargement…' : 'Aucune publication');
  $('watch-refresh').disabled = busy;setLoadingMotion($('watch-refresh'),busy);
}

function renderSources() {
  setHTML('watch-sources', WATCH_SOURCES.map(s => {
    const status = snapshot?.sources[s.id], label = status?.status === 'ok' ? 'Collecté' : status?.lastSuccess ? 'Ancienne copie' : 'Non disponible';
    return `<div class="source-row"><div class="min-w-0"><a href="${escHtml(s.site)}" target="_blank" rel="noopener noreferrer" class="watch-link source-name">${escHtml(s.name)} ↗</a><p class="text-xs text-muted">${escHtml(s.topic)} · ${status?.lastSuccess ? dateFormat.format(new Date(status.lastSuccess)) : '—'}</p></div><span class="source-state ${status?.status === 'ok' ? 'source-ok' : ''}">${label}</span></div>`;
  }).join(''));
}

function card(a) {
  const s = articleSource(a), entry = entryFor(a), stale = snapshot?.sources[s.id]?.status !== 'ok';
  return `<article class="watch-article card-paper">
    <div class="watch-article-top"><span class="watch-tag ${s.category === 'legal' ? 'watch-legal' : 'watch-economy'}">${s.category === 'legal' ? 'LEGAL' : 'ECONOMY'}</span><span>${escHtml(s.region)} · ${dateFormat.format(new Date(a.published))}</span>${entry.read ? '<span class="read-label">✓ Lu</span>' : ''}${stale ? '<span class="text-muted">Copie conservée</span>' : ''}</div>
    <h3 lang="en"><a target="_blank" rel="noopener noreferrer" href="${escHtml(a.url)}">${escHtml(a.title)}</a></h3>
    <p class="watch-byline">${escHtml(s.name)} · ${escHtml(s.topic)}</p>
    <div class="watch-card-actions"><a class="watch-link" href="${escHtml(a.url)}" target="_blank" rel="noopener noreferrer">Lire la source ↗</a><div class="watch-actions-right">
    <button type="button" class="watch-action" data-watch-action="notes" data-id="${escHtml(a.id)}">${entry.notes ? 'Mes notes' : 'Fiche C1'}</button>
    <button type="button" class="watch-action" data-watch-action="saved" data-id="${escHtml(a.id)}" aria-pressed="${entry.saved}">${entry.saved ? '★ Favori' : '☆ Favori'}</button>
    <button type="button" class="watch-action" data-watch-action="read" data-id="${escHtml(a.id)}" aria-pressed="${entry.read}">${entry.read ? '✓ Lu' : 'Marquer lu'}</button></div></div>
  </article>`;
}

function renderList() {
  const all = articles(), hits = filterArticles(all,filters,journal);
  setText('watch-result-count', `${hits.length} publication${hits.length !== 1 ? 's' : ''} · les plus récentes d’abord`);
  setHTML('watch-list', hits.slice(0,limit).map(card).join('') || `<div class="watch-panel watch-empty"><h3 class="font-serif text-xl">${busy ? 'Chargement…' : snapshot ? 'Aucune publication trouvée' : 'Veille indisponible'}</h3><p class="text-sm text-muted mt-2">${snapshot ? 'Modifiez vos filtres ou votre recherche.' : 'Actualisez la veille pour réessayer.'}</p><button type="button" class="watch-secondary mt-3" data-watch-reset>Réinitialiser les filtres</button></div>`);
  $('watch-more').classList.toggle('hidden',hits.length<=limit);
  setText('watch-saved-count',Object.values(journal).filter(e=>e.saved).length);
  setText('watch-read-count',Object.values(journal).filter(e=>e.read).length);
}

function renderPreview() {
  const latest = snapshot?.articles || [];
  // A balanced preview: newest legal item and newest economic item.
  const picks = ['legal','economy'].map(cat => latest.find(a => articleSource(a).category === cat)).filter(Boolean);
  setHTML('dash-watch-list',picks.map(a => {
    const s = articleSource(a);
    return `<a class="dash-brief-link" href="${escHtml(a.url)}" target="_blank" rel="noopener noreferrer"><span class="watch-tag ${s.category==='legal'?'watch-legal':'watch-economy'}">${s.category==='legal'?'LEGAL':'ECONOMY'}</span><span lang="en" class="dash-brief-title">${escHtml(a.title)} ↗</span><span class="watch-byline">${escHtml(s.name)} · ${dateFormat.format(new Date(a.published))}</span></a>`;
  }).join('') || '<p class="text-sm text-muted">Les publications apparaîtront dès que la copie de veille sera disponible.</p>');
  setText('dash-watch-date',snapshot ? 'Collecte du '+ dateFormat.format(new Date(snapshot.checkedAt)) : 'Veille anglophone');
}
export function renderWatch() { renderStatus(); renderSources(); renderList(); renderPreview(); }

async function getSnapshot(url) {
  const response = await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(8000),credentials:'omit'});
  if (!response.ok) throw new Error('Watch HTTP '+response.status);
  const input = await response.text();
  if (input.length>500000) throw new Error('Oversize feed snapshot');
  return {data:normalizeSnapshot(JSON.parse(input)),offline:response.headers.get('X-LexAscend-Offline') === '1'};
}

async function refresh() {
  if (busy) return;
  busy = true; message = ''; renderStatus();
  try {
    const local = await getSnapshot(LOCAL);
    if (!snapshot || local.data.checkedAt >= snapshot.checkedAt) {
      snapshot = local.data;
      origin = local.offline ? 'Copie hors connexion' : 'Copie locale';
    }
    renderWatch();
  } catch {
    message = snapshot ? 'Copie déjà chargée conservée' : 'Copie locale inaccessible';
  }
  if (deployed) {
    try {
      const remote = await getSnapshot(REMOTE);
      if (!snapshot || remote.data.checkedAt>=snapshot.checkedAt) {
        snapshot = remote.data; origin = 'Dépôt GitHub'; message = '';
      } else message = 'La copie locale est plus récente que le dépôt.';
    } catch { message = 'Dépôt inaccessible ; ancienne copie conservée si disponible.'; }
  }
  busy = false; rememberSnapshot(); renderWatch();
}

function resetFilters() {
  Object.assign(filters,{category:'all',region:'all',status:'all',query:''});
  $('watch-query').value=''; $('watch-region').value='all'; $('watch-reading').value='all';
  $$('[data-watch-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.watchCategory==='all')));
  limit=12; renderList();
}

function openNotebook(a) {
  selected = a;
  setText('watch-note-title',a.title);
  $('watch-note-link').href=a.url;
  $('watch-notes').value=entryFor(a).notes;
  setText('watch-note-question',articleSource(a).category==='legal' ? 'Identify the legal issue, the procedural stage and the possible implications.' : 'Identify the economic issue, the evidence and the possible implications.');
  setText('watch-note-status','');
  setText('watch-note-read',entryFor(a).read?'✓ Déjà lu':'Marquer comme lu');
  $('watch-notebook').showModal();
}
export function searchWatch(query) {
  return filterArticles(articles(),{category:'all',region:'all',status:'all',query},journal).slice(0,8);
}
export function showWatchSearch(query) {
  resetFilters(); filters.query = query; $('watch-query').value = query; renderList();
}
export function initWatch() {
  if (!deployed) { setText('watch-refresh','↻ Recharger la veille'); $('watch-local-help').classList.remove('hidden'); }
  on('watch-refresh','click',refresh);
  $$('[data-watch-category]').forEach(b=>on(b,'click',()=>{
    filters.category=b.dataset.watchCategory;
    $$('[data-watch-category]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    limit=12; renderList();
  }));
  for (const [id,key,event] of [['watch-query','query','input'],['watch-region','region','change'],['watch-reading','status','change']])
    on(id,event,e=>{filters[key]=e.target.value;limit=12;renderList();});
  $$('[data-watch-quick]').forEach(b=>on(b,'click',()=>{filters.status=b.dataset.watchQuick;$('watch-reading').value=filters.status;limit=12;renderList();}));
  on('watch-export','click',()=>{
    const entries = Object.values(journal).filter(e=>e.notes||e.saved||e.read);
    const lines = ['# LexAscend — Reading notebook',''];
    for (const e of entries) {
      lines.push('## '+e.article.title.replace(/\n/g,' '), e.article.url, dateFormat.format(new Date(e.article.published)), e.saved?'Favori':'', e.read?'Lu':'À lire', '', e.notes, '');
    }
    const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/markdown;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='LexAscend_reading_notebook.md';a.click();motionExport($('watch-export'));setTimeout(()=>URL.revokeObjectURL(url),2000);
  });
  on('watch-more','click',()=>{limit+=12;renderList();});
  on('watch-list','click',e=>{
    if (e.target.closest('[data-watch-reset]')) return resetFilters();
    const button = e.target.closest('[data-watch-action]');
    if (!button) return;
    const a=lookup(button.dataset.id); if (!a) return;
    const action=button.dataset.watchAction;
    if (action==='notes') return openNotebook(a);
    if (action==='saved'||action==='read') {
      updateJournal(a,{[action]:!entryFor(a)[action]});
      renderList();
      $$('[data-watch-action]').find(b=>b.dataset.id===a.id&&b.dataset.watchAction===action)?.focus({preventScroll:true});
    }
  });
  on('watch-note-save','click',()=>{
    if (selected && updateJournal(selected,{notes:$('watch-notes').value.slice(0,6000)})) {
      setText('watch-note-status','Notes enregistrées dans ce navigateur.'); renderList();
    } else setText('watch-note-status','Impossible de sauvegarder les notes.');
  });
  on('watch-note-read','click',()=>{
    if (selected && updateJournal(selected,{read:true})) {setText('watch-note-read','✓ Déjà lu');renderList();}
  });
  renderWatch(); refresh();
}
