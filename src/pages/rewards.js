import { renderCreditBalance } from "../components/motion.js";
// LexAscend — pages/rewards.js
import { renderBadgeIcon } from "../components/badge.js";
import { CAREER_GRADES, SHOP_THEMES, SHOP_TITLES } from "../data/progression.js";
import { BADGES, DAILY_CASES, LANDMARK_CASES } from "../data/rewards.js";
import { addXP, getGrade, getNextGrade } from "../services/progression.js";
import { saveState } from "../services/storage.js";
import { applyTheme } from "../services/theme.js";
import { appState } from "../state/store.js";
import { $, $$, escHtml, on, setHTML, setText } from "../utils/dom.js";
import { playChime, toast } from "../utils/feedback.js";
import { fmtTime, isoWeekKey, todayKey } from "../utils/format.js";

export function renderRewards() {
  renderCreditBalance(appState.profile.credits);
  const g = getGrade(appState.profile.xp), ng = getNextGrade(appState.profile.xp);
  setText('rwd-grade-title', `Votre Grade : ${g.name}`);
  setText('rwd-grade-next', ng ? `Prochaine promotion : ${ng.name} (${ng.xp.toLocaleString('fr-FR')} XP)` : 'Grade suprême atteint !');
  setHTML('rwd-ladder', CAREER_GRADES.map(c => `<div class="p-2 rounded border ${appState.profile.xp >= c.xp ? 'border-oxford/45 bg-oxford-pale/45 text-oxford font-semibold' : 'border-hairline bg-paper/45 text-muted'}"><p class="truncate">${c.name}</p><p class="font-mono text-[9px] mt-0.5">${(c.xp/1000).toFixed(c.xp%1000?1:0)}k</p></div>`).join(''));
  const chestRwds = ['+20 Cr','+25 Cr','+30 Cr','Jeton ×1.5','+40 Cr','Bouclier','Grand Arrêt'];
  const claimedToday = appState.profile.lastChestDate === todayKey();
  const cb = $('btn-claim-chest'); if (cb) { cb.disabled = claimedToday; cb.textContent = claimedToday ? 'Ouvert aujourd’hui ✓' : 'Ouvrir le coffre'; }
  setHTML('rwd-chest-grid', chestRwds.map((r, i) => `<div class="p-2 rounded border ${i < appState.profile.chestDay ? 'border-oxford/40 bg-oxford-pale/50 text-oxford font-semibold' : i === appState.profile.chestDay && !claimedToday ? 'border-gold bg-gold-pale/60 text-gold font-semibold' : 'border-hairline bg-paper/50 text-muted'}"><p class="font-mono text-[9px]">J${i+1}</p><p class="text-[9px] leading-tight mt-0.5">${r}</p></div>`).join(''));
  // Daily case
  const dayIdx = Math.floor(Date.now() / 86400000) % DAILY_CASES.length, dc = DAILY_CASES[dayIdx], dcDone = appState.profile.dailyCaseDate === todayKey();
  setText('rwd-case-status', dcDone ? 'Résolu ✓' : 'À résoudre');
  setHTML('rwd-daily-case', `<p class="font-serif text-base font-medium">${escHtml(dc.q)}</p><div class="space-y-1.5">${dc.opts.map((o, i) => `<button type="button" data-dci="${i}" ${dcDone?'disabled':''} class="btn-dc-opt w-full text-left px-3 py-2 rounded border border-hairline hover:border-oxford ${dcDone&&i===dc.a?'bg-oxford-pale/50 border-oxford/40 font-medium':''}">${escHtml(o)}</button>`).join('')}</div>${dcDone?`<p class="text-[11px] text-oxford">${escHtml(dc.exp)}</p>`:''}`);
  $$('.btn-dc-opt').forEach(b => on(b, 'click', () => {
    const ok = Number(b.dataset.dci) === dc.a;
    appState.profile.dailyCaseDate = todayKey();
    if (ok) { addXP(15, 'culture', { cr:15 }); toast('Exact ! +15 XP & +15 Cr', 'gold'); playChime('ok'); }
    else { addXP(5, 'culture', { cr:5 }); toast(dc.exp, 'info'); playChime('err'); }
    renderRewards();
  }));
  // Heatmap 28j
  setHTML('rwd-heatmap', Array.from({ length:28 }, (_, i) => { const k = todayKey(i - 27), v = appState.profile.heatmap?.[k] || 0; const cls = v >= 8 ? 'bg-oxford' : v >= 4 ? 'bg-oxford/65' : v >= 1 ? 'bg-oxford/30' : 'bg-paper border border-hairline'; return `<div title="${k} : ${v} action(s)" class="aspect-square rounded-sm ${cls}"></div>`; }).join(''));
  setText('rwd-tokens-txt', `Jetons Focus ×1.5 : ${appState.profile.doubleXpTokens || 0}`);
  setText('rwd-focus-status', (appState.profile.doubleXpUntil || 0) > Date.now() ? `Actif (${fmtTime(Math.ceil((appState.profile.doubleXpUntil - Date.now()) / 1000))})` : 'Focus ×1.5 prêt');
  // Weekly
  setText('rwd-week-lbl', isoWeekKey());
  const wks = [
    { k:'w_qcm', lbl:'Traiter 15 QCM uniques', cur:appState.profile.weekly?.qcm||0, tgt:15, cr:35 },
    { k:'w_dict', lbl:'Réussir 3 dictées ≥ 70% (1/dictée/sem.)', cur:appState.profile.weekly?.dict||0, tgt:3, cr:45 },
    { k:'w_mooc', lbl:'Valider 1 Mini-MOOC US/UK', cur:appState.profile.weekly?.mooc||0, tgt:1, cr:40 }
  ];
  setHTML('rwd-weekly', wks.map(w => { const ok = w.cur >= w.tgt, cl = !!appState.profile.weekly?.claimed?.[w.k]; return `<div class="p-2.5 rounded border ${ok?'border-oxford/40 bg-oxford-pale/30':'border-hairline'} flex items-center justify-between gap-2"><div><p>${escHtml(w.lbl)}</p><p class="font-mono text-[9.5px] text-muted">${Math.min(w.cur,w.tgt)}/${w.tgt}</p></div>${cl?'<span class="font-mono text-[10px] text-oxford">Réclamé ✓</span>':ok?`<button type="button" data-wc="${w.k}" data-wcr="${w.cr}" class="px-2.5 py-1 rounded bg-gold text-white font-mono text-[10px]">+${w.cr} Cr</button>`:`<span class="font-mono text-[10px] text-muted">+${w.cr} Cr</span>`}</div>`; }).join(''));
  $$('[data-wc]').forEach(b => on(b, 'click', () => { appState.profile.weekly.claimed[b.dataset.wc] = true; appState.profile.credits = (appState.profile.credits || 0) + Number(b.dataset.wcr); playChime('level'); toast(`Contrat hebdo honoré ! +${b.dataset.wcr} Cr`, 'gold'); saveState(); renderRewards(); }));
  // Badges
  const bCat = $('bdg-cat')?.value || 'ALL', bSt = $('bdg-state')?.value || 'ALL';
  const unlAll = BADGES.filter(b => appState.profile.badges?.[b.id]).length; setText('bdg-summary', `${unlAll} / ${BADGES.length} sceaux`);
  const filteredB = BADGES.filter(b => (bCat==='ALL'||b.cat===bCat) && (bSt==='ALL'||(bSt==='unlocked'?!!appState.profile.badges?.[b.id]:!appState.profile.badges?.[b.id])));
  setHTML('rwd-badges-grid', filteredB.map(b => {
    const unl = !!appState.profile.badges?.[b.id], cl = !!appState.profile.badgesClaimed?.[b.id], [cur, tgt] = b.prog(appState.profile);
    const hiddenS = b.secret && !unl;
    return `<div class="p-4 rounded-xl border ${unl?'border-oxford/40 bg-surface':'border-hairline bg-paper/45 opacity-85'} flex gap-3 items-start card-paper text-xs">${renderBadgeIcon(b, unl)}<div class="flex-1 min-w-0 space-y-1"><div class="flex justify-between gap-1"><p class="font-medium truncate">${hiddenS?'Sceau secret':escHtml(b.name)}</p><span class="font-mono text-[9px] uppercase text-muted">${b.tier}</span></div><p class="text-[11px] text-muted">${hiddenS?'Condition secrète à découvrir…':escHtml(b.desc)}</p>${unl?(cl?'<span class="font-mono text-[9.5px] text-oxford">Récompense réclamée ✓</span>':`<button type="button" data-bc="${b.id}" data-bcr="${b.cr}" class="px-2 py-0.5 rounded bg-gold text-white font-mono text-[9.5px]">Réclamer +${b.cr} Cr</button>`):`<div class="h-1 rounded bg-surface overflow-hidden"><div class="h-full bg-oxford/60" style="width:${Math.min(100,Math.round((cur/tgt)*100))}%"></div></div><p class="font-mono text-[9px] text-muted">${Math.min(cur,tgt)}/${tgt}</p>`}</div></div>`;
  }).join(''));
  $$('[data-bc]').forEach(b => on(b, 'click', () => { appState.profile.badgesClaimed[b.dataset.bc] = true; appState.profile.credits = (appState.profile.credits || 0) + Number(b.dataset.bcr); playChime('ok'); toast(`+${b.dataset.bcr} Cr`, 'gold'); saveState(); renderRewards(); }));
  // Cases
  setText('cases-count', `${(appState.profile.cases || []).length} / ${LANDMARK_CASES.length} arrêts`);
  setHTML('rwd-cases-grid', LANDMARK_CASES.map(c => { const own = (appState.profile.cases || []).includes(c.id); return `<div class="p-4 rounded-xl border ${own?'border-gold/45 bg-gold-pale/25':'border-hairline bg-paper/45 opacity-60'} space-y-1.5 text-xs card-paper"><div class="flex justify-between font-mono text-[9.5px]"><span class="uppercase text-gold font-semibold">${own?c.rarity:'SCellé'}</span><span>${own?c.year:'—'}</span></div><p class="font-serif text-lg font-medium">${own?escHtml(c.title):'Arrêt non découvert'}</p><p class="text-[11px] text-muted">${own?`${escHtml(c.court)} — ${escHtml(c.rule)}`:'Ouvrez un Sceau Mystère pour révéler cet arrêt.'}</p></div>`; }).join(''));
  // Shop
  setHTML('shop-themes', SHOP_THEMES.map(t => { const own = (appState.profile.ownedThemes || []).includes(t.id), act = appState.profile.theme === t.id; return `<div class="p-3 rounded-lg border ${act?'border-oxford bg-oxford-pale/30':'border-hairline'} flex items-center justify-between gap-2"><div><p class="font-medium">${escHtml(t.name)}</p><p class="text-[11px] text-muted">${escHtml(t.desc)}</p></div>${(own||act)?`<button type="button" data-uset="${t.id}" class="px-2.5 py-1 rounded border border-oxford text-oxford" aria-pressed="${act}">${act?'Sélectionné · afficher':'Appliquer'}</button>`:`<button type="button" data-buyt="${t.id}" data-cost="${t.cost}" class="px-2.5 py-1 rounded border border-gold text-gold font-mono text-[10px]">${t.cost} Cr</button>`}</div>`; }).join(''));
  $$('[data-uset]').forEach(b => on(b, 'click', () => { applyTheme(b.dataset.uset,{activate:true}); saveState(); renderRewards(); }));
  $$('[data-buyt]').forEach(b => on(b, 'click', () => { const c = Number(b.dataset.cost); if ((appState.profile.credits||0) < c) return toast('Crédits insuffisants.', 'err'); appState.profile.credits -= c; appState.profile.ownedThemes.push(b.dataset.buyt); applyTheme(b.dataset.buyt,{activate:true}); playChime('level'); toast('Thème débloqué !', 'gold'); saveState(); renderRewards(); }));
  setHTML('shop-titles', SHOP_TITLES.map(t => { const own = (appState.profile.ownedTitles || []).includes(t.label), act = appState.profile.title === t.label; return `<div class="p-3 rounded-lg border ${act?'border-gold bg-gold-pale/30':'border-hairline'} flex items-center justify-between gap-2"><p class="font-serif text-base">${escHtml(t.label)}</p>${act?'<span class="font-mono text-[10px] text-gold font-semibold">Porté</span>':own?`<button type="button" data-useti="${escHtml(t.label)}" class="px-2.5 py-1 rounded border border-oxford text-oxford">Porter</button>`:`<button type="button" data-buyti="${escHtml(t.label)}" data-cost="${t.cost}" class="px-2.5 py-1 rounded border border-gold text-gold font-mono text-[10px]">${t.cost} Cr</button>`}</div>`; }).join(''));
  $$('[data-useti]').forEach(b => on(b, 'click', () => { appState.profile.title = b.dataset.useti; saveState(); renderRewards(); }));
  $$('[data-buyti]').forEach(b => on(b, 'click', () => { const c = Number(b.dataset.cost); if ((appState.profile.credits||0) < c) return toast('Crédits insuffisants.', 'err'); appState.profile.credits -= c; appState.profile.ownedTitles.push(b.dataset.buyti); appState.profile.title = b.dataset.buyti; playChime('level'); toast('Titre honorifique acquis !', 'gold'); saveState(); renderRewards(); }));
}
