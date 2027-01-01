import {openFlashcardById} from '../pages/flashcards.js';
import { SPACES, moduleForView, spaceForView } from '../config/spaces.js';
import {allDocuments} from "../services/document-library.js";
import {matchesDocument} from "../data/document-library.js";
import {focusDocument} from "../pages/library.js";
import { SIMULATION_CASES } from "../data/simulations.js";
import { focusSimulation } from "../pages/simulations.js";
import { ENGLISH_LESSONS, matchesEnglish } from "../data/english.js";
import { ACADEMY_MOOCS, ACADEMY_CULTURE, ACADEMY_COMMERCIAL, matchesCourse, searchKey } from "../data/academy.js";
// LexAscend — components/search.js
import { VIEWS } from "../config/settings.js";
import { searchWatch, showWatchSearch } from "../pages/watch.js";
import { switchView } from "../app/navigation.js";
import { TIMELINE } from "../data/culture.js";
import { LANDMARK_CASES } from "../data/rewards.js";
import { getArticles, getDictations, getFlashcards } from "../state/content.js";
import { appState } from "../state/store.js";
import { $, $$, escHtml, on, setHTML } from "../utils/dom.js";

export function runGlobalSearch() {
  const q = ($('sr-input')?.value || '').toLowerCase().trim();
  const hits = [];
  if (q) {
    const query=searchKey(q);
    SPACES.filter(s=>searchKey(s.label).includes(query)).forEach(s=>hits.push({tag:'Espace',t:s.label,go:()=>switchView(s.modules[0].view)}));
    Object.entries(VIEWS).filter(([view,label])=>searchKey(label+' '+moduleForView(view)?.label).includes(query)).forEach(([view])=>hits.push({tag:spaceForView(view).label,t:moduleForView(view).label,go:()=>switchView(view)}));
    searchWatch(q).forEach(a=>hits.push({tag:'Veille',t:a.title,go:()=>{switchView('watch');showWatchSearch(a.title);}}));
  }
  allDocuments(appState.profile.documentLibrary).forEach(d=>{if(q&&matchesDocument(d,q))hits.push({tag:"Document "+d.level,t:d.title,go:()=>{focusDocument(d.id);switchView("library");}});});
  SIMULATION_CASES.forEach(c=>{if(q&&searchKey(c.title+" "+c.category+" "+c.context).includes(searchKey(q)))hits.push({tag:"Dossier "+c.level,t:c.title,go:()=>{focusSimulation(c.id);switchView("simulations");}});});
  ENGLISH_LESSONS.forEach(l=>{if(q&&matchesEnglish(l,q))hits.push({tag:"Anglais "+l.level,t:l.title,go:()=>{appState.englishOpenId=l.id;switchView("english");}});});
  ACADEMY_MOOCS.forEach(c=>{if(!q||matchesCourse(c,q))hits.push({tag:'MOOC',t:c.title,go:()=>{appState.moocOpenId=c.id;switchView('moocs');}});});
  ACADEMY_CULTURE.forEach(c=>{if(!q||matchesCourse(c,q))hits.push({tag:'Culture',t:c.title,go:()=>{appState.cultureOpenId=c.id;appState.cultTab='essays';switchView('culture');}});});
  ACADEMY_COMMERCIAL.forEach(c=>{if(q&&matchesCourse(c,q))hits.push({tag:'Économie',t:c.title,go:()=>{appState.commercialOpenId=c.id;appState.cultTab='comm';switchView('culture');}});});
  appState.customMoocs.forEach(m=>{if(q&&searchKey(m.title+' '+m.desc).includes(searchKey(q)))hits.push({tag:'Personnel',t:m.title,go:()=>{appState.moocOpenId=m.id;switchView('moocs');}});});
  getArticles().forEach((a,i)=>{if(q&&!a.id.startsWith('art')&&searchKey(a.title+' '+a.tag).includes(searchKey(q)))hits.push({tag:'Personnel',t:a.title,go:()=>{appState.artIdx=i;appState.cultureOpenId=null;appState.cultTab='essays';switchView('culture');$('cult-legacy').open=true;}});});
  TIMELINE.forEach(t=>{if(q&&searchKey(t.y+' '+t.t+' '+t.d).includes(searchKey(q)))hits.push({tag:'Histoire',t:t.y+' · '+t.t,go:()=>{appState.cultTab='timeline';switchView('culture');$('timeline-'+t.y)?.scrollIntoView({block:'center'});}});});
  getDictations().forEach(d => { if (q && `${d.title} ${d.cat}`.toLowerCase().includes(q)) hits.push({ tag:'Dictée', t:d.title, go:()=>{ appState.dictActiveId=d.id; switchView('dictation'); } }); });
  getFlashcards().forEach(c => { if (q && `${c.en} ${c.fr}`.toLowerCase().includes(q)) hits.push({ tag:'Fiche', t:`${c.en} — ${c.fr}`, go:()=>openFlashcardById(c.id) }); });
  LANDMARK_CASES.forEach(c => { if (q && `${c.title} ${c.rule}`.toLowerCase().includes(q)) hits.push({ tag:'Arrêt', t:`${c.title} (${c.year})`, go:()=>switchView('rewards') }); });
  setHTML('sr-results', hits.slice(0, 14).map((h, i) => `<button type="button" data-hi="${i}" class="sr-hit w-full text-left px-3 py-2 rounded hover:bg-paper flex justify-between items-center"><span class="truncate">${escHtml(h.t)}</span><span class="font-mono text-[9px] uppercase text-oxford ml-2">${h.tag}</span></button>`).join('') || '<p class="text-muted text-center py-4">Aucun résultat.</p>');
  $$('.sr-hit').forEach(b => on(b, 'click', () => { $('modal-search')?.classList.add('hidden'); hits[Number(b.dataset.hi)]?.go(); }));
}
