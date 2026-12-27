// LexAscend — pages/leaderboard.js
import { EXERCISES } from "../data/exercises.js";
import { NEGO_CASES } from "../data/roleplay.js";
import { speakText } from "../services/audio.js";
import { addXP, getTrainingTier, getGrade } from "../services/progression.js";
import { appState } from "../state/store.js";
import { $, $$, escHtml, on, setHTML } from "../utils/dom.js";
import { copyText, playChime } from "../utils/feedback.js";
import { todayKey } from "../utils/format.js";

export function renderLeaderboard() {
  const cohortOnly = !!$('lb-cohort-only')?.checked;
  const list = [...appState.allProfiles].filter(x => !cohortOnly || x.cohort === appState.profile.cohort).sort((a, b) => (b.xp || 0) - (a.xp || 0));
  setHTML('lb-table', list.map((u, i) => `<div class="p-3 rounded-lg border ${u.uid===appState.profile.uid?'border-oxford/45 bg-oxford-pale/30':'border-hairline bg-paper/45'} flex items-center justify-between gap-2"><div class="flex items-center gap-2.5"><span class="font-mono text-sm font-semibold w-5">#${i+1}</span><span class="w-8 h-8 rounded bg-surface border border-hairline font-mono text-[10px] font-semibold flex items-center justify-center">${escHtml(u.initials||'EA')}</span><div><p class="font-medium">${escHtml(u.name)} ${u.uid===appState.profile.uid?'(Moi)':''}</p><p class="text-[10px] text-muted">${escHtml(u.firm)} · ${getGrade(u.xp||0).name}</p></div></div><div class="text-right font-mono"><p class="font-semibold">${(u.xp||0).toLocaleString('fr-FR')} XP</p><p class="text-[9.5px] text-muted">${u.streak||1} j · ${getTrainingTier(u).lvl}</p></div></div>`).join(''));
  const partner = appState.allProfiles.find(x => x.uid !== appState.profile.uid);
  const coopXp = (appState.profile.weekly?.xp || 0) + (partner?.weekly?.xp || 0);
  setHTML('lb-coop', `<p class="text-muted">Objectif commun hebdomadaire : <strong>600 XP</strong></p><p class="font-mono text-2xl font-semibold text-oxford">${coopXp} / 600 XP</p><div class="h-2.5 rounded-full bg-paper border border-hairline overflow-hidden"><div class="h-full bg-oxford" style="width:${Math.min(100,Math.round(coopXp/6))}%"></div></div><p class="font-mono text-[10px] text-muted">Série duo du jour : ${(partner ? 2 : 1)}/2 actifs</p>`);
  const sk = [['vocab','Vocabulaire'],['grammar','Grammaire'],['oral','Oral'],['mooc','MOOCs'],['culture','Culture'],['writing','Écrit']];
  setHTML('lb-compare', partner ? sk.map(([k, l]) => { const m = appState.profile.stats?.[k]||0, o = partner.stats?.[k]||0, mx = Math.max(10, m, o); return `<div class="space-y-1"><div class="flex justify-between text-[11px]"><span>${l}</span><span class="font-mono"><strong class="text-oxford">${m}</strong> vs ${o}</span></div><div class="grid grid-cols-2 gap-1"><div class="h-1.5 rounded bg-paper overflow-hidden flex justify-end"><div class="h-full bg-oxford" style="width:${Math.round(m/mx*100)}%"></div></div><div class="h-1.5 rounded bg-paper overflow-hidden"><div class="h-full bg-gold" style="width:${Math.round(o/mx*100)}%"></div></div></div></div>`; }).join('') : '<p class="text-muted">En attente d’un binôme.</p>');
  setHTML('lb-activity', appState.activities.slice(0, 6).map(a => `<div class="p-2.5 rounded border border-hairline bg-paper/45"><strong class="text-oxford">${escHtml(a.userName)}</strong> ${escHtml(a.text)}</div>`).join(''));
}

export function seededPick(seedStr, arr, n) {
  let h = 2166136261; for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
  const rand = () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return [...arr].sort(() => rand() - 0.5).slice(0, n);
}

export function startDuel(code) {
  const qs = seededPick(code, EXERCISES, 10);
  appState.duelState = { code, qs, idx:0, score:0, startTs:Date.now() };
  $('duel-stage')?.classList.remove('hidden'); renderDuelStage();
}

export function renderDuelStage() {
  if (!appState.duelState) return;
  if (appState.duelState.idx >= appState.duelState.qs.length) {
    const secs = Math.round((Date.now() - appState.duelState.startTs) / 1000);
    appState.profile.duels.unshift({ code:appState.duelState.code, score:appState.duelState.score, secs, date:todayKey() });
    addXP(appState.duelState.score * 3, 'grammar', { cr: appState.duelState.score >= 7 ? 15 : 5 });
    appState.activities.unshift({ userName:appState.profile.name, text:`a terminé le duel ${appState.duelState.code} (${appState.duelState.score}/10 en ${secs}s).`, ts:Date.now() });
    setHTML('duel-stage', `<div class="text-center space-y-2 py-3"><p class="font-mono text-xs text-oxford font-semibold">DUEL ${escHtml(appState.duelState.code)} TERMINÉ</p><p class="font-serif text-3xl">${appState.duelState.score} / 10 · ${secs}s</p><button type="button" id="btn-duel-cpy" class="px-3.5 py-1.5 rounded border border-oxford text-oxford text-xs">Copier code pour mon binôme</button></div>`);
    on('btn-duel-cpy', 'click', () => copyText(`Défie-moi sur LexAscend ! Code duel : ${appState.duelState.code} (mon score : ${appState.duelState.score}/10 en ${secs}s).`));
    renderDuels(); return;
  }
  const q = appState.duelState.qs[appState.duelState.idx];
  setHTML('duel-stage', `<div class="flex justify-between font-mono text-[10px] text-oxford font-semibold"><span>DUEL ${escHtml(appState.duelState.code)}</span><span>${appState.duelState.idx+1}/10</span></div><p class="font-serif text-lg">${escHtml(q.q)}</p><div class="space-y-1.5 text-xs">${q.opts.map((o,i)=>`<button type="button" data-di="${i}" class="btn-dl-opt w-full text-left p-2.5 rounded border border-hairline bg-paper/50 hover:border-oxford">${escHtml(o)}</button>`).join('')}</div>`);
  $$('.btn-dl-opt', $('duel-stage')).forEach(b => on(b, 'click', () => { if (Number(b.dataset.di) === q.a) { appState.duelState.score++; playChime('ok'); } else playChime('err'); appState.duelState.idx++; renderDuelStage(); }));
}

export function renderDuels() {
  setHTML('duel-history', (appState.profile.duels || []).slice(0, 6).map(d => `<div class="p-3 rounded-lg border border-hairline bg-paper/45 flex justify-between items-center"><div><p class="font-mono text-xs font-semibold text-oxford">${escHtml(d.code)}</p><p class="text-[10px] text-muted">${escHtml(d.date)}</p></div><strong class="font-mono">${d.score}/10 · ${d.secs}s</strong></div>`).join('') || '<p class="text-xs text-muted">Aucun duel disputé.</p>');
}

export function renderNego() {
  const c = NEGO_CASES[appState.negoIdx] || NEGO_CASES[0];
  setHTML('nego-box', `<div class="flex flex-wrap justify-between items-center gap-2 pb-2 border-b border-hairline"><h2 class="font-serif text-2xl font-medium">${escHtml(c.title)}</h2><div class="flex gap-1.5 text-xs"><select id="nego-sel" class="px-2 py-1 rounded border border-hairline bg-paper">${NEGO_CASES.map((x,i)=>`<option value="${i}" ${i===appState.negoIdx?'selected':''}>Cas ${i+1}</option>`).join('')}</select><button type="button" id="btn-nego-role" class="px-2.5 py-1 rounded border border-oxford text-oxford">Rôle ${appState.negoRole}</button><button type="button" id="btn-nego-cpy" class="px-2.5 py-1 rounded bg-oxford text-white">Copier brief binôme</button></div></div>
  <div class="p-4 rounded-lg border border-oxford/30 bg-oxford-pale/25 text-xs space-y-1"><p class="font-mono text-[10px] uppercase text-oxford font-semibold">Votre mandat confidentiel (Rôle ${appState.negoRole})</p><p class="font-serif text-base">${escHtml(appState.negoRole==='A'?c.roleA:c.roleB)}</p></div>
  <div class="space-y-1.5 text-xs"><p class="font-mono text-[10px] uppercase text-muted">Expressions C1 à placer</p>${c.phrases.map(p=>`<div class="p-2.5 rounded border border-hairline bg-paper/45 flex justify-between items-center gap-2"><span class="font-serif italic text-sm">${escHtml(p)}</span><button type="button" data-ntts="${escHtml(p)}" class="font-mono text-[10px] text-oxford hover:underline shrink-0">Écouter</button></div>`).join('')}</div>`);
  on('nego-sel', 'change', (e) => { appState.negoIdx = Number(e.target.value); renderNego(); });
  on('btn-nego-role', 'click', () => { appState.negoRole = appState.negoRole === 'A' ? 'B' : 'A'; renderNego(); });
  on('btn-nego-cpy', 'click', () => copyText(`Négociation LexAscend — ${c.title}\nTon rôle (${appState.negoRole==='A'?'B':'A'}) : ${appState.negoRole==='A'?c.roleB:c.roleA}`));
  $$('[data-ntts]', $('nego-box')).forEach(b => on(b, 'click', () => speakText(b.dataset.ntts)));
}
