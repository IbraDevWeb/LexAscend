// LexAscend — pages/culture.js
import { pickPlate, renderPlateHTML, wirePlates } from "../components/media-plates.js";
import { COMMERCIAL_AWARENESS, TIMELINE } from "../data/culture.js";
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

export function renderArticle() {
  const list = getArticles();
  if (appState.artIdx >= list.length) appState.artIdx = 0; if (appState.artIdx < 0) appState.artIdx = list.length - 1;
  setText('btn-cult-style', `Style : ${appState.visualMode === 'photo' ? 'Photos' : 'Gravures'}`);
  setHTML('art-list', list.map((a, i) => `<button type="button" data-ai="${i}" class="w-full text-left p-2.5 rounded-md border ${i===appState.artIdx?'border-oxford/40 bg-oxford-pale/40':'border-transparent hover:bg-paper'} text-xs"><div class="flex justify-between font-mono text-[9px] text-muted uppercase"><span>${escHtml(a.tag)}</span><span>${appState.profile.artRead[a.id]?'✓':''}</span></div><p class="font-serif text-sm font-medium mt-0.5">${escHtml(a.title)}</p></button>`).join(''));
  $$('[data-ai]').forEach(b => on(b, 'click', () => { appState.artIdx = Number(b.dataset.ai); renderArticle(); }));
  const a = list[appState.artIdx]; if (!a) return;
  const pl = pickPlate(`${a.tag} ${a.title}`);
  const glossTerms = [];
  const richBody = escHtml(a.body).replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, (_, en, fr) => { glossTerms.push([en, fr]); return `<button type="button" data-gen="${escHtml(en)}" data-gfr="${escHtml(fr)}" class="gloss-inline">${escHtml(en)}</button>`; });
  const opts = (a.opts || []).map((o, i) => ({ o, index:i, ok: i === a.a })).sort((x, y) => x.o.localeCompare(y.o));
  setHTML('art-reader', `
    <div class="flex flex-wrap justify-between items-center gap-2 pb-2 border-b border-hairline">
      <div><p class="font-mono text-[10px] uppercase text-oxford font-semibold">${escHtml(a.tag)}</p><h2 class="font-serif text-2xl font-medium">${escHtml(a.title)}</h2></div>
      <div class="flex gap-1.5 text-xs"><button type="button" id="btn-art-prev" class="px-2.5 py-1 rounded border border-hairline hover:border-oxford">←</button><button type="button" id="btn-art-tts" class="px-3 py-1 rounded border border-oxford text-oxford hover:bg-oxford-pale/40">Écouter</button><button type="button" id="btn-art-next" class="px-2.5 py-1 rounded border border-hairline hover:border-oxford">→</button></div>
    </div>
    ${renderPlateHTML(pl, 'h-44 rounded-lg')}
    <p class="font-serif text-base sm:text-lg leading-relaxed">${richBody}</p>
    <div id="art-gloss-pop" class="hidden p-3 rounded border border-gold/40 bg-gold-pale/45 flex flex-wrap justify-between items-center gap-2 text-xs"></div>
    <div class="flex flex-wrap gap-1.5 text-xs">${glossTerms.map(([en, fr]) => `<button type="button" data-gen="${escHtml(en)}" data-gfr="${escHtml(fr)}" class="px-2 py-1 rounded border border-hairline bg-paper hover:border-oxford font-mono text-[10px]">${escHtml(en)}</button>`).join('')}</div>
    <div class="pt-3 border-t border-hairline space-y-2 text-xs"><p class="font-serif text-base">${escHtml(a.q)}</p><div class="grid grid-cols-1 sm:grid-cols-3 gap-2">${opts.map(op => `<button type="button" data-aqok="${op.ok?1:0}" data-aqindex="${op.index}" class="btn-aq p-2.5 rounded border border-hairline bg-paper/50 hover:border-oxford text-left">${escHtml(op.o)}</button>`).join('')}</div><div id="art-qfb" class="hidden"></div></div>`);
  wirePlates($('art-reader'));
  on('btn-art-prev', 'click', () => { appState.artIdx -= 1; renderArticle(); });
  on('btn-art-next', 'click', () => { appState.artIdx += 1; renderArticle(); });
  on('btn-art-tts', 'click', () => speakText(a.body.replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g, '$1')));
  $$('[data-gen]', $('art-reader')).forEach(b => on(b, 'click', () => {
    const en = b.dataset.gen, fr = b.dataset.gfr, pop = $('art-gloss-pop');
    if (pop) { pop.classList.remove('hidden'); pop.innerHTML = `<span><strong>${escHtml(en)}</strong> — ${escHtml(fr)}</span><div class="flex gap-2"><button type="button" id="btn-gl-tts" class="font-mono text-[10px] text-oxford hover:underline">Écouter</button><button type="button" id="btn-gl-add" class="px-2 py-1 rounded bg-oxford text-white font-mono text-[10px]">+ Fiche 3D</button></div>`; }
    on('btn-gl-tts', 'click', () => speakText(en));
    on('btn-gl-add', 'click', () => addCardQuick('Culture C1', en, fr, `Extrait de : ${a.title}`));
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
  if (getFlashcards().some(c => c.en.toLowerCase() === en.toLowerCase())) return toast('Fiche déjà présente.', 'info');
  appState.customFlashcards.push({ id:`cu-${Date.now()}-${Math.floor(Math.random()*999)}`, deck, en, fr, ex });
  saveState(true); refreshDueCounters(); toast(`« ${en} » ajouté aux Fiches SM-2 !`, 'gold');
}

export function renderTimeline() {
  setText('tl-prog', `${Object.keys(appState.profile.tlStudied || {}).length}/${TIMELINE.length} étudiés`);
  setHTML('tl-grid', TIMELINE.map(t => {
    const pl = pickPlate(`${t.y} ${t.t} ${t.d}`), ok = !!appState.profile.tlStudied[t.y];
    return `<div class="rounded-lg border ${ok?'border-oxford/45':'border-hairline'} overflow-hidden bg-paper/45 flex flex-col">
      ${renderPlateHTML(pl, 'h-24 rounded-none border-0 border-b border-hairline')}
      <div class="p-3 flex-1 flex flex-col justify-between gap-2 text-xs">
        <div><p class="font-mono text-sm font-semibold text-oxford">${t.y}</p><p class="font-serif text-base font-medium">${escHtml(t.t)}</p><p class="text-[11px] text-muted mt-0.5">${escHtml(t.d)}</p></div>
        <button type="button" data-tly="${t.y}" class="btn-tl-ok font-mono text-[10px] self-start ${ok?'text-oxford font-semibold':'text-muted hover:text-oxford'}">${ok?'Étudiée ✓':'Marquer étudiée (+10 XP)'}</button>
      </div>
    </div>`;
  }).join(''));
  wirePlates($('tl-grid'));
  $$('.btn-tl-ok').forEach(b => on(b, 'click', () => { const y = b.dataset.tly; if (appState.profile.tlStudied[y]) return; appState.profile.tlStudied[y] = true; addXP(10, 'culture', { cr:4 }); playChime('ok'); renderTimeline(); }));
}

export function renderCommercial() {
  setText('comm-prog', `${Object.keys(appState.profile.commDone || {}).length} / ${COMMERCIAL_AWARENESS.length} étudiés`);
  setHTML('comm-grid', COMMERCIAL_AWARENESS.map(c => {
    const pl = pickPlate(`${c.key} ${c.title}`), ok = !!appState.profile.commDone[c.id];
    return `<article class="bg-surface border ${ok?'border-oxford/45':'border-hairline'} rounded-xl overflow-hidden card-paper flex flex-col">
      ${renderPlateHTML(pl, 'h-32 rounded-none border-0 border-b border-hairline')}
      <div class="p-5 flex-1 flex flex-col justify-between gap-3 text-xs">
        <div class="space-y-2.5">
          <div class="flex justify-between items-center gap-2"><span class="font-mono text-[9.5px] uppercase text-gold font-semibold">${escHtml(c.tag)}</span><div class="flex gap-2"><button type="button" data-ctts="${escHtml(c.summary)}" class="btn-ca-tts font-mono text-[10px] text-oxford hover:underline">Écouter</button><button type="button" data-cdone="${c.id}" class="btn-ca-done font-mono text-[10px] ${ok?'text-oxford font-semibold':'text-muted hover:text-oxford'}">${ok?'Étudié ✓':'Valider (+12 XP)'}</button></div></div>
          <h3 class="font-serif text-xl font-medium">${escHtml(c.title)}</h3>
          <p class="leading-relaxed">${escHtml(c.summary)}</p>
          <div class="p-3 rounded border border-gold/35 bg-gold-pale/45"><strong>Impact cabinet :</strong> ${escHtml(c.lawFirmImpact)}</div>
          <div class="flex flex-wrap gap-1.5">${c.idioms.map(([en, fr]) => `<button type="button" data-caen="${escHtml(en)}" data-cafr="${escHtml(fr)}" class="btn-ca-idiom px-2 py-1 rounded border border-hairline bg-paper hover:border-oxford text-[11px]"><strong>${escHtml(en)}</strong> · <span class="text-muted">${escHtml(fr)}</span></button>`).join('')}</div>
        </div>
        <div class="pt-2.5 border-t border-hairline space-y-1"><p class="font-mono text-[9.5px] uppercase text-oxford font-semibold">Question Partner</p><p class="font-serif italic text-sm">« ${escHtml(c.interviewQ)} »</p><p class="text-[11px] text-muted"><strong>Angle :</strong> ${escHtml(c.interviewHint)}</p></div>
      </div>
    </article>`;
  }).join(''));
  wirePlates($('comm-grid'));
  $$('.btn-ca-tts').forEach(b => on(b, 'click', () => speakText(b.dataset.ctts)));
  $$('.btn-ca-done').forEach(b => on(b, 'click', () => { if (appState.profile.commDone[b.dataset.cdone]) return; appState.profile.commDone[b.dataset.cdone] = true; appState.profile.daily.study = (appState.profile.daily.study || 0) + 1; addXP(12, 'culture', { cr:6 }); playChime('ok'); renderCommercial(); }));
  $$('.btn-ca-idiom').forEach(b => on(b, 'click', () => { speakText(b.dataset.caen); addCardQuick('Commercial Awareness', b.dataset.caen, b.dataset.cafr, 'Briefing Commercial Awareness'); }));
}
