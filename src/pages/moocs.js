import { ACADEMY_MOOCS, matchesCourse } from "../data/academy.js";
import { courseProgress } from "../services/academy-progress.js";
import { academyCardHTML, bindAcademyCards, renderAcademyReader } from "../components/academy-reader.js";
// LexAscend — pages/moocs.js
import { pickPlate, renderPlateHTML, wirePlates } from "../components/media-plates.js";
import { speakText } from "../services/audio.js";
import { addXP } from "../services/progression.js";
import { getMoocs } from "../state/content.js";
import { appState } from "../state/store.js";
import { $, $$, escHtml, on, setHTML, setText } from "../utils/dom.js";
import { copyText, playChime, toast } from "../utils/feedback.js";

export function renderMoocs() {
 const grid=$('mooc-grid'),reader=$('mooc-reader'),catalog=$('mooc-catalog');
 if(!grid||!reader||!catalog)return;
 const opened=ACADEMY_MOOCS.find(c=>c.id===appState.moocOpenId);
 const custom=appState.customMoocs.find(c=>c.id===appState.moocOpenId);
 setText('btn-mooc-style', `Style : ${appState.visualMode === 'photo' ? 'Photos' : 'Gravures'}`);
 catalog.classList.toggle('hidden',!!(opened||custom));
 if(opened){renderAcademyReader(reader,opened,{onClose:()=>{appState.moocOpenId=null;renderMoocs();window.scrollTo({top:0,behavior:'instant'});}});return;}
 if(custom){reader.classList.remove('academy-reader');renderMoocReader();return;}
 appState.moocOpenId=null;reader.classList.add('hidden');reader.innerHTML='';
 const jur=$('mooc-filter-jur')?.value||'ALL',st=$('mooc-filter-state')?.value||'ALL',q=$('mooc-search')?.value||'';
 const old=getMoocs();
 const fits=(id,done)=>(jur==='ALL'||old.find(m=>m.id===id)?.jur===jur)&&(st==='ALL'||(st==='done'?done:!done));
 const courses=ACADEMY_MOOCS.filter(c=>fits(c.id,courseProgress(appState.profile.academy,c).complete)&&matchesCourse(c,q));
 grid.innerHTML=courses.map(academyCardHTML).join('')||'<p class="academy-empty">Aucun cours ne correspond à ces filtres.</p>';
 bindAcademyCards(grid,id=>{appState.moocOpenId=id;renderMoocs();window.scrollTo({top:0,behavior:'instant'});});
 const personal=$('mooc-custom-list');
 personal.innerHTML=appState.customMoocs.filter(m=>fits(m.id,!!appState.profile.moocDone[m.id])&&`${m.title} ${m.desc}`.toLowerCase().includes(q.toLowerCase())).map(m=>`<button class="academy-button" type="button" data-custom-mooc="${escHtml(m.id)}">${escHtml(m.title)} →</button>`).join('')||'<p class="academy-quiet">Aucun mini-cours personnel.</p>';
 personal.querySelectorAll('[data-custom-mooc]').forEach(b=>b.onclick=()=>{appState.moocOpenId=b.dataset.customMooc;renderMoocs();});
}

export function renderMoocReader() {
  const box = $('mooc-reader'); if (!box) return;
  const m = appState.customMoocs.find(x => x.id === appState.moocOpenId);
  if (!m) { box.classList.add('hidden'); return; }
  box.classList.remove('hidden');
  const pl = pickPlate(`${m.id} ${m.title} ${m.tag}`);
  const qOpts = (m.quiz?.opts || []).map((o, i) => ({ o, ok: i === m.quiz.a })).sort((a, b) => a.o.localeCompare(b.o));
  box.innerHTML = `
    <div class="flex flex-wrap justify-between items-start gap-3 pb-3 border-b border-hairline">
      <div><p class="font-mono text-[10px] uppercase text-oxford font-semibold">${escHtml(m.jur)} · ${escHtml(m.tag)} · Généré, non vérifié</p><h2 class="font-serif text-2xl sm:text-3xl font-medium">${escHtml(m.title)}</h2></div>
      <div class="flex gap-2 text-xs">
        <button type="button" id="btn-mooc-copy" class="px-3 py-1.5 rounded border border-hairline hover:border-oxford">Copier synthèse</button>
        <button type="button" id="btn-mooc-close" class="px-3 py-1.5 rounded border border-hairline hover:border-burgundy text-muted">Fermer</button>
      </div>
    </div>
    ${renderPlateHTML(pl, 'h-48 sm:h-56 rounded-lg')}
    <div class="p-3.5 rounded-lg border border-gold/40 bg-gold-pale/45 text-xs"><strong>Regard comparé (FR vs Common Law) :</strong> ${escHtml(m.comp || 'Système de précédent judiciaire anglo-saxon.')}</div>
    <div class="space-y-3">${(m.lessons || []).map((l, i) => {
      const lk = `${m.id}:${i}`, ok = !!appState.profile.moocLessons[lk];
      return `<div class="p-4 rounded-lg border ${ok?'border-oxford/40 bg-oxford-pale/20':'border-hairline'} space-y-2 text-xs">
        <div class="flex flex-wrap justify-between items-center gap-2"><h3 class="font-serif text-lg font-medium">${escHtml(l.t)}</h3><div class="flex gap-2"><button type="button" data-ltts="${escHtml(l.body)}" class="btn-l-tts font-mono text-[10px] text-oxford hover:underline">Écouter</button><button type="button" data-ldone="${lk}" class="btn-l-done font-mono text-[10px] ${ok?'text-oxford font-semibold':'text-muted hover:text-oxford'}">${ok?'Lue ✓':'Marquer lue (+10 XP)'}</button></div></div>
        <p class="leading-relaxed text-sm font-serif">${escHtml(l.body)}</p>
      </div>`;
    }).join('')}</div>
    ${m.quiz ? `<div class="p-4 rounded-lg border border-hairline bg-paper/55 space-y-2.5 text-xs"><p class="font-mono text-[10px] uppercase text-oxford font-semibold">Quiz de validation du Mini-MOOC</p><p class="font-serif text-base">${escHtml(m.quiz.q)}</p><div class="grid grid-cols-1 sm:grid-cols-3 gap-2">${qOpts.map(op => `<button type="button" data-mqok="${op.ok?1:0}" class="btn-mq-opt p-2.5 rounded border border-hairline bg-surface hover:border-oxford text-left">${escHtml(op.o)}</button>`).join('')}</div><p id="mq-fb" class="hidden font-medium"></p></div>` : ''}`;
  wirePlates(box);
  on('btn-mooc-close', 'click', () => { appState.moocOpenId = null; renderMoocs(); });
  on('btn-mooc-copy', 'click', () => copyText(`${m.title}\n${m.comp}\n\n` + (m.lessons || []).map(l => `${l.t}: ${l.body}`).join('\n\n')));
  $$('.btn-l-tts', box).forEach(b => on(b, 'click', () => speakText(b.dataset.ltts)));
  $$('.btn-l-done', box).forEach(b => on(b, 'click', () => {
    const k = b.dataset.ldone; if (appState.profile.moocLessons[k]) return;
    appState.profile.moocLessons[k] = true; appState.profile.daily.study = (appState.profile.daily.study || 0) + 1;
    addXP(10, 'mooc', { cr:4 }); playChime('ok'); renderMoocs();
  }));
  $$('.btn-mq-opt', box).forEach(b => on(b, 'click', () => {
    const ok = b.dataset.mqok === '1', fb = $('mq-fb');
    if (fb) { fb.classList.remove('hidden'); fb.textContent = ok ? 'Bravo ! Mini-MOOC validé.' : 'Réessayez — relisez la leçon correspondante.'; fb.className = `font-medium ${ok?'text-oxford':'text-burgundy'}`; }
    if (ok) { if (!appState.profile.moocDone[m.id]) { appState.profile.moocDone[m.id] = true; appState.profile.weekly.mooc = (appState.profile.weekly.mooc || 0) + 1; addXP(35, 'mooc', { cr:15 }); toast('Mini-MOOC validé ! +35 XP', 'gold'); } playChime('level'); renderMoocs(); }
    else playChime('err');
  }));
}
