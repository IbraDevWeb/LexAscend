// LexAscend — components/search.js
import { VIEWS } from "../config/settings.js";
import { searchWatch, showWatchSearch } from "../pages/watch.js";
import { switchView } from "../app/navigation.js";
import { TIMELINE } from "../data/culture.js";
import { LANDMARK_CASES } from "../data/rewards.js";
import { getArticles, getDictations, getFlashcards, getMoocs } from "../state/content.js";
import { appState } from "../state/store.js";
import { $, $$, escHtml, on, setHTML } from "../utils/dom.js";

export function runGlobalSearch() {
  const q = ($('sr-input')?.value || '').toLowerCase().trim();
  const hits = [];
  if (q) {
    Object.entries(VIEWS).filter(([,label])=>label.toLowerCase().includes(q)).forEach(([view,label])=>hits.push({tag:'Section',t:label,go:()=>switchView(view)}));
    searchWatch(q).forEach(a=>hits.push({tag:'Veille',t:a.title,go:()=>{switchView('watch');showWatchSearch(a.title);}}));
  }
  getMoocs().forEach(m => { if (!q || `${m.title} ${m.desc}`.toLowerCase().includes(q)) hits.push({ tag:'MOOC', t:m.title, go:()=>{ appState.moocOpenId=m.id; switchView('moocs'); } }); });
  getArticles().forEach((a, i) => { if (!q || `${a.title} ${a.tag}`.toLowerCase().includes(q)) hits.push({ tag:'Essai', t:a.title, go:()=>{ appState.artIdx=i; switchView('culture'); } }); });
  TIMELINE.forEach(t => { if (q && `${t.y} ${t.t} ${t.d}`.toLowerCase().includes(q)) hits.push({ tag:'Histoire', t:`${t.y} · ${t.t}`, go:()=>switchView('culture') }); });
  getDictations().forEach(d => { if (q && `${d.title} ${d.cat}`.toLowerCase().includes(q)) hits.push({ tag:'Dictée', t:d.title, go:()=>{ appState.dictActiveId=d.id; switchView('dictation'); } }); });
  getFlashcards().forEach(c => { if (q && `${c.en} ${c.fr}`.toLowerCase().includes(q)) hits.push({ tag:'Fiche', t:`${c.en} — ${c.fr}`, go:()=>{ appState.fcDeck=c.deck; appState.fcIdx=0; switchView('flashcards'); } }); });
  LANDMARK_CASES.forEach(c => { if (q && `${c.title} ${c.rule}`.toLowerCase().includes(q)) hits.push({ tag:'Arrêt', t:`${c.title} (${c.year})`, go:()=>switchView('rewards') }); });
  setHTML('sr-results', hits.slice(0, 14).map((h, i) => `<button type="button" data-hi="${i}" class="sr-hit w-full text-left px-3 py-2 rounded hover:bg-paper flex justify-between items-center"><span class="truncate">${escHtml(h.t)}</span><span class="font-mono text-[9px] uppercase text-oxford ml-2">${h.tag}</span></button>`).join('') || '<p class="text-muted text-center py-4">Aucun résultat.</p>');
  $$('.sr-hit').forEach(b => on(b, 'click', () => { $('modal-search')?.classList.add('hidden'); hits[Number(b.dataset.hi)]?.go(); }));
}
