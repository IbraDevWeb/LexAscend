import { motionValidation } from "../components/motion.js";
// LexAscend — pages/exercises.js
import { ADVANCED_REDLINES, BLUF_TASKS, EXERCISES, MATCH_SETS, REDLINES, UPGRADES } from "../data/exercises.js";
import { feedbackHTML, bindFeedback } from "../components/pedagogical-feedback.js";
import { trackPractice } from "../services/adaptive-tracking.js";
import { speakText } from "../services/audio.js";
import { addXP, logError, resolveError } from "../services/progression.js";
import { getExercises, getRedlines } from "../state/content.js";
import { appState } from "../state/store.js";
import { $, $$, escHtml, on, setHTML, setText, setVal } from "../utils/dom.js";
import { playChime, spawnGoldParticles, toast } from "../utils/feedback.js";
import { fmtTime, isoWeekKey, todayKey } from "../utils/format.js";
import { printSection } from "../utils/print.js";

export function getFilteredExercises() {
  const cat = $('ex-cat')?.value || 'ALL', lvl = $('ex-lvl')?.value || 'ALL', rev = !!$('ex-review-only')?.checked;
  return getExercises().filter(x => (cat==='ALL'||x.cat===cat) && (lvl==='ALL'||x.lvl===lvl) && (!rev || appState.profile.exWrong[x.id] || !appState.profile.exMastered[x.id]));
}

export function renderExercise() {
  const list = getFilteredExercises();
  if (!list.length) { setText('ex-counter', '0 / 0'); setHTML('ex-card', '<p class="text-xs text-muted text-center py-8">Aucun QCM pour ce filtre.</p>'); return; }
  if (appState.exIdx >= list.length) appState.exIdx = 0; if (appState.exIdx < 0) appState.exIdx = list.length - 1;
  const x = list[appState.exIdx], already = !!appState.profile.exMastered[x.id];
  setText('ex-counter', `${appState.exIdx+1} / ${list.length}`);
  const opts = x.opts.map((o, i) => ({ o, index:i, ok: i === x.a })).sort((a, b) => (x.id + a.o).localeCompare(x.id + b.o));
  setHTML('ex-card', `
    <div class="flex justify-between font-mono text-[10px] uppercase"><span class="text-oxford font-semibold">${escHtml(x.lvl)} · ${escHtml(x.cat)}</span><span class="${already?'text-oxford font-semibold':'text-muted'}">${already?'Mode révision (déjà maîtrisé ✓)':'Nouveau'}</span></div>
    <p class="font-serif text-xl sm:text-2xl leading-snug">${escHtml(x.q)}</p>
    <div class="space-y-2 text-xs">${opts.map((op, i) => `<button type="button" data-qok="${op.ok?1:0}" data-qindex="${op.index}" class="btn-ex-opt w-full text-left p-3.5 rounded-lg border border-hairline bg-paper/45 hover:border-oxford font-medium transition"><span class="font-mono text-muted mr-2">${i+1}.</span>${escHtml(op.o)}</button>`).join('')}</div>
    <div id="ex-fb" class="hidden p-3.5 rounded-lg border text-xs"></div>`);
  $$('.btn-ex-opt').forEach(b => on(b, 'click', () => handleExAnswer(x, b.dataset.qok === '1', b)));
}

export function handleExAnswer(x, ok, btn) {
  const selected=Number(btn.dataset.qindex);
  trackPractice("qcm:"+x.id,{type:"objective",score:ok?100:0,...(Number.isInteger(selected)?{selected}:{})});
  const already = !!appState.profile.exMastered[x.id];
  const fb = $('ex-fb'); if (fb) { fb.classList.remove('hidden'); fb.className = `p-3.5 rounded-lg border text-xs ${ok?'border-oxford/40 bg-oxford-pale/40':'border-burgundy/40 bg-burgundy-pale/40'}`; fb.innerHTML = `<strong>${ok?'Exact !':'À retenir :'}</strong> ${escHtml(x.exp)}${feedbackHTML("qcm:"+x.id,selected,{includeExplanation:false})}`; bindFeedback(fb); motionValidation(fb,ok); }
  btn.classList.add(ok ? 'border-oxford' : 'border-burgundy', ok ? 'bg-oxford-pale/50' : 'bg-burgundy-pale/50');
  if (!already) {
    appState.profile.attempted += 1; if (ok) appState.profile.correct += 1; appState.profile.weekly.qcm = (appState.profile.weekly.qcm || 0) + 1;
    const wk = isoWeekKey();
    if (!appState.profile.weeklyHist[wk]) appState.profile.weeklyHist[wk] = { xp:0, att:0, cor:0, dictSum:0, dictCnt:0, mins:0 };
    appState.profile.weeklyHist[wk].att = (appState.profile.weeklyHist[wk].att || 0) + 1; if (ok) appState.profile.weeklyHist[wk].cor = (appState.profile.weeklyHist[wk].cor || 0) + 1;
  }
  if (ok) {
    if (!already) { appState.profile.exMastered[x.id] = true; delete appState.profile.exWrong[x.id]; resolveError(`qcm:${x.id}`); appState.profile.daily.ex = (appState.profile.daily.ex || 0) + 1; addXP(14, 'grammar', { cr:4 }); }
    else addXP(3, 'grammar', { noBoost:true });
    playChime('ok');
  } else {
    if (!already) appState.profile.exWrong[x.id] = true;
    logError({ key:`qcm:${x.id}`, type:'qcm', title:x.q, answer:x.opts[x.a], tip:x.exp });
    playChime('err');
  }
}

export function renderRedline() {
  const bS = $('rl-mode-short'), bL = $('rl-mode-long');
  if (bS && bL) {
    bS.className = `px-2.5 py-1 rounded text-[11px] ${appState.rlMode==='short'?'bg-oxford text-white font-medium':'text-muted hover:text-ink'}`;
    bL.className = `px-2.5 py-1 rounded text-[11px] ${appState.rlMode==='long'?'bg-oxford text-white font-medium':'text-muted hover:text-ink'}`;
  }
  if (appState.rlMode === 'long') {
    const list = ADVANCED_REDLINES; setText('rl-progress', `${Object.keys(appState.profile.rlLongDone||{}).length} / ${list.length} longues maîtrisées`);
    if (appState.rlLongIdx >= list.length) appState.rlLongIdx = 0; if (appState.rlLongIdx < 0) appState.rlLongIdx = list.length - 1;
    const r = list[appState.rlLongIdx], map = new Map(r.traps.map(t => [t.idx, t])), done = !!appState.profile.rlLongDone[r.id];
    setHTML('rl-card', `
      <div class="flex flex-wrap justify-between items-center gap-2 pb-2 border-b border-hairline text-xs"><span class="font-mono text-[10px] uppercase text-oxford font-semibold">Longue ${appState.rlLongIdx+1}/${list.length} · ${escHtml(r.title)}</span><span class="font-mono text-[10px] ${done?'text-oxford':'text-gold'} font-semibold">${done?'Validée ✓':`${appState.rlLongFound.size}/${r.traps.length} pièges`}</span></div>
      <p class="font-serif text-lg sm:text-xl leading-relaxed">${r.segs.map((s,i)=>{ const f=done?map.has(i):appState.rlLongFound.has(i); return `<button type="button" data-rli="${i}" class="redline-seg inline text-left ${f?'rl-trap-found':''}">${escHtml(f&&map.has(i)?map.get(i).fix:s)}</button>`; }).join('')}</p>
      <div class="space-y-1.5 text-xs">${(done?r.traps:r.traps.filter(t=>appState.rlLongFound.has(t.idx))).map(t=>`<div class="p-2 rounded border border-oxford/30 bg-oxford-pale/30"><strong>Correction :</strong> <em>${escHtml(t.fix)}</em> — ${escHtml(t.exp)}</div>`).join('')}</div>
      <div class="${done?'':'hidden '}p-4 rounded-lg border border-gold/40 bg-gold-pale/45 space-y-1.5 text-xs"><div class="flex justify-between"><span class="font-mono text-[10px] uppercase text-gold font-semibold">Clause propre C1</span><button type="button" id="btn-rll-tts" class="font-mono text-[10px] text-oxford hover:underline">Écouter</button></div><p class="font-serif text-base">${escHtml(r.revised)}</p></div>`);
    on('btn-rll-tts', 'click', () => speakText(r.revised));
    $$('.redline-seg', $('rl-card')).forEach(b => on(b, 'click', () => {
      const i = Number(b.dataset.rli); if (done || appState.rlLongFound.has(i)) return;
      if (map.has(i)) {
        appState.rlLongFound.add(i); playChime('ok');
        if (appState.rlLongFound.size === r.traps.length) { appState.profile.rlLongDone[r.id] = true; appState.profile.daily.ex = (appState.profile.daily.ex||0)+1; resolveError(`rll:${r.id}`); addXP(28,'writing',{cr:12}); toast('Tous les pièges trouvés ! +28 XP', 'gold'); playChime('level'); spawnGoldParticles(10); }
        renderRedline();
      } else { b.classList.add('rl-trap-wrong'); setTimeout(()=>b.classList.remove('rl-trap-wrong'),450); logError({ key:`rll:${r.id}`, type:'redline', title:`Clause longue : ${r.title}`, answer:r.traps.map(t=>t.fix).join(' / '), tip:'Repérez les 3 fautes cumulées.' }); playChime('err'); }
    }));
    return;
  }
  const list = getRedlines(); setText('rl-progress', `${Object.keys(appState.profile.rlDone||{}).length} / ${list.length} courtes maîtrisées`);
  if (appState.rlIdx >= list.length) appState.rlIdx = 0; if (appState.rlIdx < 0) appState.rlIdx = list.length - 1;
  const r = list[appState.rlIdx];
  setHTML('rl-card', `<div class="flex justify-between pb-2 border-b border-hairline font-mono text-[10px] uppercase"><span class="text-oxford font-semibold">${appState.rlIdx+1}/${list.length} · ${escHtml(r.title)}</span><span class="${appState.profile.rlDone[r.id]?'text-oxford':'text-muted'}">${appState.profile.rlDone[r.id]?'Corrigée ✓':'Cliquez sur l’erreur'}</span></div><p class="font-serif text-xl sm:text-2xl leading-relaxed">${r.segs.map((s,i)=>`<button type="button" data-ri="${i}" class="redline-seg mr-1">${escHtml(s)}</button>`).join('')}</p><div id="rl-fb" class="hidden p-3 rounded border text-xs"></div>`);
  $$('.redline-seg', $('rl-card')).forEach(b => on(b, 'click', () => {
    const ok = Number(b.dataset.ri) === r.bad, fb = $('rl-fb');
    if (fb) { fb.classList.remove('hidden'); fb.className = `p-3 rounded border text-xs ${ok?'border-oxford/40 bg-oxford-pale/35':'border-burgundy/40 bg-burgundy-pale/35'}`; fb.innerHTML = ok ? `<strong>Repéré !</strong> <em>« ${escHtml(r.fix)} »</em> — ${escHtml(r.exp)}` : 'Cherchez une erreur de grammaire, préposition ou faux-ami.'; }
    if (ok) { if (!appState.profile.rlDone[r.id]) { appState.profile.rlDone[r.id]=true; appState.profile.daily.ex=(appState.profile.daily.ex||0)+1; resolveError(`rl:${r.id}`); addXP(15,'writing',{cr:5}); } playChime('ok'); }
    else { logError({ key:`rl:${r.id}`, type:'redline', title:r.segs.join(' '), answer:r.fix, tip:r.exp }); playChime('err'); }
  }));
}

export function renderUpgrade() {
  const sel = $('upg-select'); if (sel && !sel.options.length) sel.innerHTML = UPGRADES.map((u, i) => `<option value="${u.id}">Défi ${i+1} / ${UPGRADES.length}</option>`).join('');
  const u = UPGRADES[appState.upgIdx] || UPGRADES[0]; if (sel) sel.value = u.id;
  const best = appState.profile.upgBest?.[u.id];
  setText('upg-best-badge', best ? `Record : ${best}/100` : '');
  setHTML('upg-prompt', `<span class="font-mono text-[10px] uppercase text-muted block mb-1">Phrase B1 à hisser au niveau C1 :</span>« ${escHtml(u.b1)} »`);
}

export function renderBluf() {
  const sel = $('bluf-select'); if (sel && !sel.options.length) sel.innerHTML = BLUF_TASKS.map((b, i) => `<option value="${b.id}">${i+1}. ${escHtml(b.title)}</option>`).join('');
  const b = BLUF_TASKS[appState.blufIdx] || BLUF_TASKS[0]; if (sel) sel.value = b.id;
  const best = appState.profile.blufBest?.[b.id];
  setText('bluf-best-badge', best ? `Record : ${best}/100` : '');
  setVal('bluf-input', appState.profile.blufDrafts?.[b.id] || '');
  const wc = ($('bluf-input')?.value || '').trim().split(/\s+/).filter(Boolean).length;
  setText('bluf-word-cnt', `${wc} mot${wc > 1 ? 's' : ''}`);
  setHTML('bluf-brief', `
    <div class="p-3.5 rounded-lg border border-hairline bg-paper/55 space-y-1.5"><p class="font-mono text-[9.5px] uppercase text-oxford font-semibold">Faits clés · ${escHtml(b.context)}</p><ul class="list-disc pl-4 space-y-0.5">${b.facts.map(f=>`<li>${escHtml(f)}</li>`).join('')}</ul></div>
    <div class="p-3.5 rounded-lg border border-burgundy/25 bg-burgundy-pale/30 space-y-1"><p class="font-mono text-[9.5px] uppercase text-burgundy font-semibold">Brouillon franglais</p><p class="italic text-muted">« ${escHtml(b.franglais)} »</p></div>`);
}

export function awardBestScore(mapKey, id, score, fullXP, fullCr, skill) {
  if (!Number.isInteger(score) || score<0 || score>100) return 'Non évalué · aucun XP';
  if (!appState.profile[mapKey]) appState.profile[mapKey] = {};
  const prev = appState.profile[mapKey][id];
  if (prev === undefined) {
    appState.profile[mapKey][id] = score; appState.profile.daily.ai = (appState.profile.daily.ai || 0) + 1;
    addXP(fullXP, skill, { cr: fullCr });
    return `1re correction : +${fullXP} XP & +${fullCr} Cr`;
  } else if (score > prev) {
    appState.profile[mapKey][id] = score;
    addXP(10, skill, { cr: 4 });
    return `Nouveau record (${prev} → ${score}) : +10 XP & +4 Cr`;
  }
  addXP(3, skill, { noBoost: true });
  return `Réessai (record ${prev}/100 maintenu) : +3 XP`;
}

export function renderMatch() {
  const sel = $('match-select'); if (sel && !sel.options.length) sel.innerHTML = MATCH_SETS.map(s => `<option value="${s.id}">${escHtml(s.name)}</option>`).join('');
  if (sel) sel.value = appState.matchCur.id;
  const frList = [...appState.matchCur.pairs].sort((a, b) => a[1].localeCompare(b[1]));
  setHTML('match-en', appState.matchCur.pairs.map(([en]) => `<button type="button" data-men="${escHtml(en)}" class="btn-m-en w-full p-2.5 rounded border text-left text-xs font-serif ${appState.matchMatched.has(en)?'border-oxford/40 bg-oxford-pale/50 text-oxford line-through opacity-70':appState.matchSelEn===en?'border-oxford bg-oxford text-white':'border-hairline bg-paper/50 hover:border-oxford'}">${escHtml(en)}</button>`).join(''));
  setHTML('match-fr', frList.map(([en, fr]) => `<button type="button" data-mfr="${escHtml(en)}" class="btn-m-fr w-full p-2.5 rounded border text-left text-xs ${appState.matchMatched.has(en)?'border-oxford/40 bg-oxford-pale/50 text-oxford line-through opacity-70':'border-hairline bg-paper/50 hover:border-oxford'}">${escHtml(fr)}</button>`).join(''));
  setText('match-stats', `${appState.matchMatched.size}/8 · ${appState.matchSec}s`);
  $$('.btn-m-en').forEach(b => on(b, 'click', () => { if (appState.matchMatched.has(b.dataset.men)) return; if (!appState.matchTimer) appState.matchTimer = setInterval(() => { appState.matchSec += 1; setText('match-stats', `${appState.matchMatched.size}/8 · ${appState.matchSec}s`); }, 1000); appState.matchSelEn = b.dataset.men; speakText(b.dataset.men); renderMatch(); }));
  $$('.btn-m-fr').forEach(b => on(b, 'click', () => {
    if (!appState.matchSelEn || appState.matchMatched.has(b.dataset.mfr)) return;
    if (appState.matchSelEn === b.dataset.mfr) {
      appState.matchMatched.add(appState.matchSelEn); appState.matchSelEn = null; playChime('ok');
      if (appState.matchMatched.size === 8) {
        clearInterval(appState.matchTimer); appState.matchTimer = null;
        const prev = appState.profile.matchBest[appState.matchCur.id];
        if (!prev || appState.matchSec < prev) { appState.profile.matchBest[appState.matchCur.id] = appState.matchSec; addXP(prev?8:20, 'vocab', { cr: prev?2:8 }); toast(`Série finie en ${appState.matchSec}s ! Record !`, 'gold'); }
        else { addXP(6, 'vocab', { noBoost:true }); toast(`Série finie en ${appState.matchSec}s (+6 XP)`, 'ok'); }
      }
      renderMatch();
    } else { playChime('err'); toast('Mauvaise paire.', 'err'); appState.matchSelEn = null; renderMatch(); }
  }));
}

export function renderMockBox() {
  const box = $('mock-box'); if (!box) return;
  if (!appState.mockState) {
    const hist = (appState.profile.mockHistory || []).slice(0, 5);
    box.innerHTML = `<div class="flex flex-wrap justify-between items-center gap-3"><div><p class="font-mono text-[10px] uppercase text-oxford font-semibold">Entraînement périodique · QCM uniquement</p><h2 class="font-serif text-2xl font-medium">Quiz blanc C1 (15 épreuves · 10 min)</h2><p class="text-xs text-muted mt-1">12 QCM + 3 clauses Redlining avec bulletin détaillé imprimable PDF.</p></div><button type="button" id="btn-mock-start" class="px-5 py-2.5 rounded bg-oxford text-white text-xs font-medium">Passer l’examen →</button></div>${hist.length?`<div class="pt-3 border-t border-hairline space-y-1.5 text-xs"><p class="font-mono text-[10px] uppercase text-muted">Historique récent</p>${hist.map(h=>`<div class="flex justify-between p-2 rounded border border-hairline bg-paper/45"><span>${escHtml(h.date)}</span><strong class="font-mono text-oxford">${h.score}/15 (${Math.round(h.score/15*100)}%)</strong></div>`).join('')}</div>`:''}`;
    on('btn-mock-start', 'click', startMockExam);
    return;
  }
  if (appState.mockState.done) {
    const sc = appState.mockState.details.filter(d => d.ok).length;
    const pct = Math.round((sc / 15) * 100);
    const byCat = {}; appState.mockState.details.forEach(d => { byCat[d.cat] = byCat[d.cat] || [0, 0]; byCat[d.cat][1]++; if (d.ok) byCat[d.cat][0]++; });
    box.innerHTML = `<div class="space-y-4">
      <div class="text-center space-y-2 pb-4 border-b border-hairline">
        <p class="font-mono text-[10px] uppercase text-gold font-semibold">Bulletin officiel · LexAscend</p>
        <p class="font-serif text-4xl font-medium">${sc} / 15 (${pct}%)</p>
        <p class="text-xs text-muted">${escHtml(appState.profile.name)} · ${escHtml(appState.profile.firm)} · ${todayKey()}</p>
        <div class="flex flex-wrap justify-center gap-2 pt-1 font-mono text-[10px]">${Object.entries(byCat).map(([k,[c,t]])=>`<span class="px-2 py-0.5 rounded border border-hairline bg-paper">${escHtml(k)} : ${c}/${t}</span>`).join('')}</div>
        <div class="flex justify-center gap-2 pt-2 no-print"><button type="button" id="btn-mk-print" class="px-4 py-2 rounded border border-hairline hover:border-oxford text-xs font-medium">Imprimer bulletin PDF</button><button type="button" id="btn-mk-exit" class="px-5 py-2 rounded bg-oxford text-white text-xs font-medium">Terminer</button></div>
      </div>
      <div class="space-y-2 text-xs">
        <p class="font-mono text-[10px] uppercase text-muted font-semibold">Corrigé détaillé question par question</p>
        ${appState.mockState.details.map((d, i) => `<div class="p-3 rounded-lg border ${d.ok?'border-oxford/30 bg-oxford-pale/20':'border-burgundy/30 bg-burgundy-pale/20'} space-y-1">
          <div class="flex justify-between font-mono text-[9.5px]"><span>#${i+1} · ${escHtml(d.cat)}</span><span class="${d.ok?'text-oxford font-semibold':'text-burgundy font-semibold'}">${d.ok?'✓ Juste':'✗ Erreur'}</span></div>
          <p class="font-serif text-sm font-medium">${escHtml(d.q)}</p>
          <p><strong>Votre réponse :</strong> ${escHtml(d.userAns)} · <strong>Attendu :</strong> <span class="text-oxford">${escHtml(d.rightAns)}</span></p>
          <p class="text-muted text-[11px]">${escHtml(d.exp)}</p>
        </div>`).join('')}
      </div>
    </div>`;
    on('btn-mk-print', 'click', () => printSection('mock'));
    on('btn-mk-exit', 'click', () => { appState.mockState = null; renderMockBox(); });
    return;
  }
  const item = appState.mockState.items[appState.mockState.idx];
  box.innerHTML = `<div class="flex justify-between items-center pb-2 border-b border-hairline font-mono text-[11px]"><span>Épreuve ${appState.mockState.idx+1}/15 · ${escHtml(item.cat)}</span><span id="mock-timer" class="text-oxford font-semibold">${fmtTime(appState.mockState.left)}</span></div>
    <p class="font-serif text-xl">${escHtml(item.q)}</p>
    <div class="space-y-2 text-xs">${item.opts.map((o,i)=>`<button type="button" data-mi="${i}" class="btn-mk-opt w-full text-left p-3 rounded border border-hairline bg-paper/45 hover:border-oxford">${escHtml(o)}</button>`).join('')}</div>`;
  $$('.btn-mk-opt', box).forEach(b => on(b, 'click', () => {
    const ui = Number(b.dataset.mi);
    appState.mockState.details.push({ q: item.q, cat: item.cat, userAns: item.opts[ui], rightAns: item.opts[item.a], ok: ui === item.a, exp: item.exp });
    if (appState.mockState.idx + 1 >= appState.mockState.items.length) finishMockExam();
    else { appState.mockState.idx += 1; renderMockBox(); }
  }));
}

export function startMockExam() {
  const qPool = [...EXERCISES].sort(() => Math.random() - 0.5).slice(0, 12).map(x => ({ q:x.q, cat:x.cat, opts:x.opts, a:x.a, exp:x.exp }));
  const rPool = [...REDLINES].sort(() => Math.random() - 0.5).slice(0, 3).map(r => ({ q:`Repérez le segment erroné : « ${r.segs.join(' ')} »`, cat:'Redlining', opts:r.segs, a:r.bad, exp:`Remplacer par « ${r.fix} ». ${r.exp}` }));
  appState.mockState = { items:[...qPool, ...rPool], idx:0, left:600, details:[], done:false };
  clearInterval(appState.mockTimer); appState.mockTimer = setInterval(() => { if (!appState.mockState || appState.mockState.done) return clearInterval(appState.mockTimer); appState.mockState.left -= 1; setText('mock-timer', fmtTime(appState.mockState.left)); if (appState.mockState.left <= 0) finishMockExam(); }, 1000);
  renderMockBox();
}

export function finishMockExam() {
  clearInterval(appState.mockTimer); if (!appState.mockState) return;
  appState.mockState.done = true;
  const sc = appState.mockState.details.filter(d => d.ok).length;
  appState.profile.mockHistory.unshift({ date:todayKey(), score:sc }); appState.profile.mockHistory = appState.profile.mockHistory.slice(0, 10);
  addXP(sc * 4, 'grammar', { cr: Math.round(sc * 1.5) });
  playChime('level'); spawnGoldParticles(10); renderMockBox();
}
