import {collectWithFeedback} from '../components/knowledge-capture.js';
import {plainArticle} from '../data/audio-text.js';
import { ACADEMY_CULTURE, ACADEMY_COMMERCIAL, TIMELINE_DETAILS, matchesCourse, courseById } from "../data/academy.js";
import { courseProgress } from "../services/academy-progress.js";
import { academyCardHTML, bindAcademyCards, renderAcademyReader, sourceHTML } from "../components/academy-reader.js";
// LexAscend — pages/culture.js
import { pickPlate, renderPlateHTML, wirePlates } from "../components/media-plates.js";
import { TIMELINE } from "../data/culture.js";
import { feedbackHTML, bindFeedback } from "../components/pedagogical-feedback.js";
import { trackPractice } from "../services/adaptive-tracking.js";
import { speakText } from "../services/audio.js";
import { addXP } from "../services/progression.js";
import { refreshDueCounters } from "../services/spaced-repetition.js";
import { saveState } from "../services/storage.js";
import { essayGlossXP, getArticles, getFlashcards } from "../state/content.js";
import { appState } from "../state/store.js";
import { $, $$, escHtml, on, setHTML, setText } from "../utils/dom.js";
import { playChime, toast } from "../utils/feedback.js";

function renderLegacyArticle() {
  const list = getArticles();
  if (appState.artIdx >= list.length) appState.artIdx = 0; if (appState.artIdx < 0) appState.artIdx = list.length - 1;
  setText('btn-cult-style', `Style : ${appState.visualMode === 'photo' ? 'Photos' : 'Gravures'}`);
  setHTML('art-list', list.map((a, i) => `<button type="button" data-ai="${i}" class="w-full text-left p-2.5 rounded-md border ${i===appState.artIdx?'border-oxford/40 bg-oxford-pale/40':'border-transparent hover:bg-paper'} text-xs"><div class="flex justify-between font-mono text-[9px] text-muted uppercase"><span>${escHtml(a.tag)}</span><span>${appState.profile.artRead[a.id]?'✓':''}</span></div><p class="font-serif text-sm font-medium mt-0.5">${escHtml(a.title)}</p></button>`).join(''));
  $$('[data-ai]').forEach(b => on(b, 'click', () => { appState.artIdx = Number(b.dataset.ai); renderLegacyArticle(); }));
  const a = list[appState.artIdx]; if (!a) return;
  const pl = pickPlate(`${a.tag} ${a.title}`);
  const glossTerms = [];
  const richBody = escHtml(a.body).replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, (_, en, fr) => { glossTerms.push([en, fr]); return `<button type="button" data-gen="${escHtml(en)}" data-gfr="${escHtml(fr)}" class="gloss-inline">${escHtml(en)}</button>`; });
  const opts = (a.opts || []).map((o, i) => ({ o, index:i, ok: i === a.a })).sort((x, y) => x.o.localeCompare(y.o));
  setHTML('art-reader', `
    <div class="flex flex-wrap justify-between items-center gap-2 pb-2 border-b border-hairline">
      <div><p class="font-mono text-[10px] uppercase text-oxford font-semibold">${escHtml(a.tag)} · ${a.id.startsWith("art")?"Fiche d’origine":"Généré, non vérifié"}</p><h2 class="font-serif text-2xl font-medium">${escHtml(a.title)}</h2></div>
      <div class="flex gap-1.5 text-xs"><button type="button" id="btn-art-prev" class="px-2.5 py-1 rounded border border-hairline hover:border-oxford">←</button><button type="button" id="btn-art-tts" class="px-3 py-1 rounded border border-oxford text-oxford hover:bg-oxford-pale/40">Écouter</button><button type="button" id="btn-art-next" class="px-2.5 py-1 rounded border border-hairline hover:border-oxford">→</button></div>
    </div>
    ${renderPlateHTML(pl, 'h-44 rounded-lg')}
    <p class="font-serif text-base sm:text-lg leading-relaxed">${richBody}</p>
    <div id="art-gloss-pop" class="hidden p-3 rounded border border-gold/40 bg-gold-pale/45 flex flex-wrap justify-between items-center gap-2 text-xs"></div>
    <div class="flex flex-wrap gap-1.5 text-xs">${glossTerms.map(([en, fr]) => `<button type="button" data-gen="${escHtml(en)}" data-gfr="${escHtml(fr)}" class="px-2 py-1 rounded border border-hairline bg-paper hover:border-oxford font-mono text-[10px]">${escHtml(en)}</button>`).join('')}</div>
    <div class="pt-3 border-t border-hairline space-y-2 text-xs"><p class="font-serif text-base">${escHtml(a.q)}</p><div class="grid grid-cols-1 sm:grid-cols-3 gap-2">${opts.map(op => `<button type="button" data-aqok="${op.ok?1:0}" data-aqindex="${op.index}" class="btn-aq p-2.5 rounded border border-hairline bg-paper/50 hover:border-oxford text-left">${escHtml(op.o)}</button>`).join('')}</div><div id="art-qfb" class="hidden"></div></div>`);
  wirePlates($('art-reader'));
  on('btn-art-prev', 'click', () => { appState.artIdx -= 1; renderLegacyArticle(); });
  on('btn-art-next', 'click', () => { appState.artIdx += 1; renderLegacyArticle(); });
  on('btn-art-tts', 'click', () => speakText(plainArticle(a.body)));
  $$('[data-gen]', $('art-reader')).forEach(b => on(b, 'click', () => {
    const en = b.dataset.gen, fr = b.dataset.gfr, pop = $('art-gloss-pop');
    if (pop) { pop.classList.remove('hidden'); pop.innerHTML = `<span><strong>${escHtml(en)}</strong> — ${escHtml(fr)}</span><div class="flex gap-2"><button type="button" id="btn-gl-tts" class="font-mono text-[10px] text-oxford hover:underline">Écouter</button><button type="button" id="btn-gl-add" class="px-2 py-1 rounded bg-oxford text-white font-mono text-[10px]">+ Fiche 3D</button></div>`; }
    on('btn-gl-tts', 'click', () => speakText(en));
    on('btn-gl-add', 'click', e => collectWithFeedback({draft:{deck:'Culture C1',en,fr,ex:'Extrait de : '+a.title},source:{type:'culture',id:a.id,part:en.slice(0,100),label:a.title}},e.currentTarget));
    if (!essayGlossXP.has(en)) { essayGlossXP.add(en); addXP(2, 'culture'); }
  }));
  $$('.btn-aq', $('art-reader')).forEach(b => on(b, 'click', () => {
    const ok = b.dataset.aqok === '1', fb = $('art-qfb');
    const selected=Number(b.dataset.aqindex);
    trackPractice("reading:"+a.id,{type:"objective",score:ok?100:0,selected});
    if (fb) { fb.classList.remove('hidden'); fb.innerHTML = `<strong class="${ok?'text-oxford':'text-burgundy'}">${ok?'Exact ! Essai validé.':'Relisez le passage.'}</strong>${feedbackHTML('reading:'+a.id,selected)}`; bindFeedback(fb); }
    if (ok) { if (!appState.profile.artRead[a.id]) { appState.profile.artRead[a.id] = true; appState.profile.daily.study = (appState.profile.daily.study || 0) + 1; addXP(15, 'culture', { cr:5 }); } playChime('ok'); const marker=$('art-list')?.querySelector('[data-ai="'+appState.artIdx+'"] span:last-child'); if(marker)marker.textContent='✓'; } else playChime('err');
  }));
}

export function addCardQuick(deck, en, fr, ex) {
  if (getFlashcards().some(c => c.kind!=='recall' && c.en.toLowerCase() === en.toLowerCase() && c.fr.toLowerCase()===fr.toLowerCase())) return toast('Fiche déjà présente.', 'info');
  appState.customFlashcards.push({ id:`cu-${Date.now()}-${Math.floor(Math.random()*999)}`, deck, en, fr, ex });
  saveState(true); refreshDueCounters(); toast(`« ${en} » ajouté aux Fiches SM-2 !`, 'gold');
}

export function renderArticle() {
 const cat=$('culture-catalog'),grid=$('culture-grid'),reader=$('culture-reader');if(!cat||!grid||!reader)return;
 const c=ACADEMY_CULTURE.find(x=>x.id===appState.cultureOpenId);
 cat.classList.toggle('hidden',!!c);
 if(c){renderAcademyReader(reader,c,{onClose:()=>{appState.cultureOpenId=null;renderArticle();window.scrollTo({top:0,behavior:'instant'});}});return;}
 reader.classList.add('hidden');reader.innerHTML='';
 const region=$('culture-filter-region')?.value||'ALL',q=$('culture-search')?.value||'';
 const filter=c=>region==='ALL'||(region==='world'&&c.id.startsWith('world-'))||(region==='law'&&c.id.startsWith('art'))||c.region.includes(region);
 const matches=ACADEMY_CULTURE.filter(c=>filter(c)&&matchesCourse(c,q));
 // New civilizations first, with the original Anglo-American stories preserved.
 const ordered=[...matches.filter(c=>c.id.startsWith('world-')),...matches.filter(c=>!c.id.startsWith('world-'))];
 grid.innerHTML=ordered.map(academyCardHTML).join('')||'<p class="academy-empty">Aucun dossier ne correspond.</p>';
 bindAcademyCards(grid,id=>{appState.cultureOpenId=id;renderArticle();window.scrollTo({top:0,behavior:'instant'});});
 renderLegacyArticle();
}
export function setCultureTab(tab) {
 if(!['essays','timeline','comm'].includes(tab))tab='essays';
 appState.cultTab=tab;
 $$('.culttab-btn').forEach(b=>{const active=b.dataset.culttab===tab;b.classList.toggle('is-active',active);b.classList.toggle('text-muted',!active);b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;});
 ['essays','timeline','comm'].forEach(id=>$('cult-panel-'+id)?.classList.toggle('hidden',id!==tab));
 if(tab==='essays')renderArticle();
 if(tab==='timeline')renderTimeline();
 if(tab==='comm')renderCommercial();
}
export function renderTimeline() {
 setText('tl-prog', `${TIMELINE.filter(t=>appState.profile.tlStudied[t.y]).length}/${TIMELINE.length} étudiés`);
 setHTML('tl-grid',TIMELINE.map(t=>{
  const [date,title,description,source,id]=TIMELINE_DETAILS[t.y],c=courseById(id),ok=!!appState.profile.tlStudied[t.y];
  return `<article class="academy-timeline-entry" id="timeline-${escHtml(t.y)}"><div class="academy-timeline-date">${escHtml(date)}</div><div class="academy-timeline-card"><h3>${escHtml(title)}</h3><p>${escHtml(description)}</p><details class="academy-timeline-more"><summary>Documents et cours associé</summary><ul class="academy-source-list">${sourceHTML([source])}</ul><button type="button" data-timeline-open="${escHtml(id)}" class="academy-open">${escHtml(c.title)} →</button></details><button type="button" class="academy-button btn-tl-ok" data-tly="${escHtml(t.y)}" ${ok?'disabled':''}>${ok?'Étudié ✓':'Marquer étudié (+10 XP)'}</button></div></article>`;
 }).join(''));
 $$('.btn-tl-ok').forEach(b=>on(b,'click',()=>{if(appState.profile.tlStudied[b.dataset.tly])return;appState.profile.tlStudied[b.dataset.tly]=true;addXP(10,'culture',{cr:4});playChime('ok');renderTimeline();}));
 $$('[data-timeline-open]').forEach(b=>on(b,'click',()=>{
  const id=b.dataset.timelineOpen;
  if(ACADEMY_CULTURE.some(c=>c.id===id)){appState.cultureOpenId=id;setCultureTab('essays');window.scrollTo({top:0,behavior:'instant'});}
  else{appState.moocOpenId=id;document.querySelector('.nav-btn[data-view="moocs"]')?.click();}
 }));
}
export function renderCommercial(){
 const cat=$('comm-catalog'),grid=$('comm-grid'),reader=$('comm-reader');if(!cat||!grid||!reader)return;
 const c=ACADEMY_COMMERCIAL.find(x=>x.id===appState.commercialOpenId);
 cat.classList.toggle('hidden',!!c);
 if(c){renderAcademyReader(reader,c,{onClose:()=>{appState.commercialOpenId=null;renderCommercial();window.scrollTo({top:0,behavior:'instant'});}});return;}
 reader.classList.add('hidden');reader.innerHTML='';
 setText('comm-prog',`${ACADEMY_COMMERCIAL.filter(c=>courseProgress(appState.profile.academy,c).complete).length}/${ACADEMY_COMMERCIAL.length} cours terminés`);
 grid.innerHTML=ACADEMY_COMMERCIAL.map(academyCardHTML).join('');
 bindAcademyCards(grid,id=>{appState.commercialOpenId=id;renderCommercial();window.scrollTo({top:0,behavior:'instant'});});
}
