// LexAscend — pages/dashboard.js
import { switchView } from "../app/navigation.js";
import { renderBadgeIcon } from "../components/badge.js";
import { BADGES } from "../data/rewards.js";
import { getTrainingTier, getGrade, getNextTrainingTier } from "../services/progression.js";
import { assessHistory, SKILLS, skillStatus } from "../services/assessment.js";
import { getDueFlashcards, refreshDueCounters } from "../services/spaced-repetition.js";
import { saveState } from "../services/storage.js";
import { appState } from "../state/store.js";
import { $, $$, escHtml, on, setHTML, setText } from "../utils/dom.js";
import { playChime, toast } from "../utils/feedback.js";
import { fmtTime, isoWeekKey, todayKey } from "../utils/format.js";

export function renderAnalyticsChart() {
  const box = $('dash-analytics-chart'); if (!box) return;
  const weeks = []; for (let i = 5; i >= 0; i--) weeks.push(isoWeekKey(new Date(Date.now() - i * 7 * 86400000)));
  const pts = weeks.map((wk, idx) => {
    const w = appState.profile.weeklyHist?.[wk] || {};
    const xp = idx === weeks.length - 1 ? Math.max(w.xp || 0, appState.profile.weekly?.xp || 0) : (w.xp || 0);
    const acc = w.att ? Math.round(((w.cor || 0) / w.att) * 100) : (idx === weeks.length - 1 && appState.profile.attempted ? Math.round((appState.profile.correct / appState.profile.attempted) * 100) : null);
    return { lbl: wk.split('-')[1] || wk, xp, acc };
  });
  const maxXp = Math.max(200, ...pts.map(x => x.xp));
  const W = 540, H = 148, pL = 34, pR = 30, pT = 16, pB = 26, pw = W - pL - pR, ph = H - pT - pB, st = pw / pts.length;
  const bars = pts.map((p, i) => {
    const bh = Math.round((p.xp / maxXp) * ph), x = pL + i * st + st * 0.22, bw = st * 0.56, y = pT + ph - bh;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(2, bh).toFixed(1)}" rx="3" fill="var(--accent)" fill-opacity="${p.xp > 0 ? '.7' : '.14'}"/><text x="${(pL + i * st + st / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="9.5" fill="var(--muted)">${escHtml(p.lbl)}</text>${p.xp > 0 ? `<text x="${(pL + i * st + st / 2).toFixed(1)}" y="${Math.max(10, y - 4).toFixed(1)}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="8.5" fill="var(--ink)">${p.xp}</text>` : ''}`;
  }).join('');
  const ap = pts.map((p, i) => p.acc === null ? null : `${(pL + i * st + st / 2).toFixed(1)},${(pT + ph - (p.acc / 100) * ph).toFixed(1)}`).filter(Boolean);
  const line = ap.length >= 2 ? `<polyline fill="none" stroke="var(--gold)" stroke-width="2" points="${ap.join(' ')}"/>` : '';
  const dots = pts.map((p, i) => p.acc === null ? '' : `<circle cx="${(pL + i * st + st / 2).toFixed(1)}" cy="${(pT + ph - (p.acc / 100) * ph).toFixed(1)}" r="3.5" fill="var(--surface)" stroke="var(--gold)" stroke-width="2"/>`).join('');
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="w-full min-w-[300px] h-36 sm:h-40"><line x1="${pL}" y1="${pT+ph}" x2="${W-pR}" y2="${pT+ph}" stroke="var(--hairline)"/><line x1="${pL}" y1="${pT}" x2="${W-pR}" y2="${pT}" stroke="var(--hairline)" stroke-dasharray="3 3"/><text x="${pL-5}" y="${pT+4}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="8.5" fill="var(--muted)">${maxXp}</text><text x="${W-pR+5}" y="${pT+4}" font-family="IBM Plex Mono, monospace" font-size="8.5" fill="var(--gold)">100%</text>${bars}${line}${dots}</svg>`;
  const mins = appState.profile.studyMinutes || 0;
  const bestMock = (appState.profile.mockHistory || []).length ? `${Math.max(...appState.profile.mockHistory.map(m => m.score))}/15` : '—';
  const dv = Object.values(appState.profile.dictBest || {});
  setHTML('dash-analytics-kpis', `
    <div class="p-3 rounded-lg border border-hairline bg-paper/45"><p class="font-mono text-[9.5px] uppercase text-muted">Temps actif (anti-AFK)</p><p class="font-mono text-lg font-semibold">${mins>=60?`${Math.floor(mins/60)}h ${String(mins%60).padStart(2,'0')}m`:`${mins} min`}</p></div>
    <div class="p-3 rounded-lg border border-hairline bg-paper/45"><p class="font-mono text-[9.5px] uppercase text-muted">Meilleur quiz blanc</p><p class="font-mono text-lg font-semibold text-oxford">${bestMock}</p></div>
    <div class="p-3 rounded-lg border border-hairline bg-paper/45"><p class="font-mono text-[9.5px] uppercase text-muted">Moyenne Dictées</p><p class="font-mono text-lg font-semibold">${dv.length?`${Math.round(dv.reduce((a,b)=>a+b,0)/dv.length)}%`:'—'}</p></div>
    <div class="p-3 rounded-lg border border-hairline bg-paper/45"><p class="font-mono text-[9.5px] uppercase text-muted">Emails BLUF / Long</p><p class="font-mono text-lg font-semibold">${Object.keys(appState.profile.blufBest||{}).length} / ${Object.keys(appState.profile.rlLongDone||{}).length}</p></div>`);
}

export function syncUI() {
  const p = appState.profile, g = getGrade(p.xp), training = getTrainingTier(p), nextTraining = getNextTrainingTier(p), assessment = assessHistory(p.assessmentHistory);
  setText('side-name', p.name); setText('side-firm', p.firm); setText('side-initials', p.initials);
  setText('hdr-accent-lbl', p.accent === 'MIX' ? 'UK/US' : (p.accent || 'UK'));
  setText('hdr-grade', g.name); setText('hdr-credits', `${p.credits || 0} Cr`);
  setText('hdr-cefr', assessment.status==='convergent'?'C1 ?':'C1 —'); if($('hdr-cefr'))$('hdr-cefr').title=assessment.label; setText('hdr-streak', `${p.streak || 1} j`);
  setText('dash-kicker', `${g.name.toUpperCase()} · ${String(p.firm||'').toUpperCase()}`);
  setText('dash-greet', `Bonjour, ${String(p.name||'Élève').split(' ')[0]}.`);
  const tb = $('dash-title-badge'); if (tb) { if (p.title) { tb.classList.remove('hidden'); tb.textContent = `Titre honorifique : ${p.title}`; } else tb.classList.add('hidden'); }
  const pct = Math.min(100, Math.round(((p.xp || 0) / 25000) * 100));
  setText('dash-xp-txt', `${(p.xp || 0).toLocaleString('fr-FR')} / 25 000 XP (${pct}%)`);
  const xb = $('dash-xp-bar'); if (xb) xb.style.width = `${pct}%`;
  const dXp = p.daily?.xp || 0, dGoal = p.dailyGoal || 100;
  setText('dash-daily-txt', `${dXp} / ${dGoal} XP${dXp >= dGoal ? ' · Objectif atteint ✓' : ''}`);
  const dbEl = $('dash-daily-bar'); if (dbEl) dbEl.style.width = `${Math.min(100, Math.round((dXp / dGoal) * 100))}%`;
  setText('kpi-xp', (p.xp || 0).toLocaleString('fr-FR')); setText('kpi-grade-sub', g.name);
  setText('kpi-cefr', assessment.short); setText('kpi-cefr-sub', 'Évaluation formative · non certifiée');
  const acc = p.attempted ? Math.round((p.correct / p.attempted) * 100) : null;
  setText('kpi-acc', acc === null ? '—' : `${acc}%`); setText('kpi-acc-sub', `${p.attempted || 0} question${p.attempted > 1 ? 's' : ''}`);
  setText('kpi-streak', `${p.streak || 1} j`); setText('kpi-shields', `${p.shields || 0} bouclier${p.shields > 1 ? 's' : ''}`);
  setHTML('kpi-week-dots', Array.from({ length:7 }, (_, i) => { const k = todayKey(i - 6); return `<span title="${k}" class="w-3.5 h-1.5 rounded-sm ${p.heatmap?.[k] ? 'bg-oxford' : 'bg-hairline'}"></span>`; }).join(''));
  if (nextTraining) {
    setText('dash-cefr-req-title', `Objectifs d’entraînement · ${nextTraining.lvl}`);
    setHTML('dash-cefr-reqs', nextTraining.reqs.map(r => { const v = r.val(p), ok = v >= r.tgt; return `<span class="px-2 py-0.5 rounded border font-mono text-[10px] ${ok ? 'border-oxford/40 bg-oxford-pale/60 text-oxford font-semibold' : 'border-hairline bg-surface text-muted'}">${ok ? '✓ ' : ''}${escHtml(r.lbl)} : ${Math.min(v, r.tgt)}${r.u || ''}/${r.tgt}${r.u || ''}</span>`; }).join(''));
  } else { setText('dash-cefr-req-title', 'Parcours d’entraînement terminé'); setHTML('dash-cefr-reqs', '<span class="text-oxford font-medium">Objectifs d’activité atteints. Évaluation C1 distincte.</span>'); }
  // Language evidence is independent of XP and activity milestones.
  const dc = $('dash-diag-card');
  if (dc) {
    dc.classList.remove('hidden');
    const statuses = {met:'Atteint',below:'À renforcer',missing:'Non évalué',review:'À revoir'};
    const tone = {met:'text-oxford bg-oxford-pale',below:'text-burgundy bg-burgundy-pale',missing:'text-muted bg-paper',review:'text-gold bg-gold-pale'};
    dc.innerHTML = `<div class="space-y-3"><div class="flex flex-wrap justify-between items-center gap-2"><div><p class="font-mono text-[10px] uppercase text-oxford font-semibold">Évaluation C1 · indépendante des XP</p><p class="font-serif text-xl">${escHtml(assessment.label)}</p></div><button id="dash-assessment-open" type="button" class="px-3 py-1.5 rounded bg-oxford text-white font-medium text-xs">Voir les sujets →</button></div><div class="grid grid-cols-2 md:grid-cols-4 gap-2">${SKILLS.map(([key,label])=>`<div class="p-2.5 rounded border border-hairline bg-paper/50"><p class="text-xs font-medium mb-2">${escHtml(label)}</p><div class="flex flex-wrap gap-1">${assessment.latest.map((r,i)=>{const st=skillStatus(r,key);return `<span class="px-1.5 py-0.5 rounded font-mono text-[9px] ${tone[st]}">${i?'B':'A'} · ${statuses[st]}</span>`;}).join('')}</div></div>`).join('')}</div><p class="text-[11px] text-muted">Indices formatifs, seuils locaux non étalonnés. Aucun niveau n’est déduit des XP, et une compétence manquante ne peut pas être compensée.</p>${p.diagnostic?'<p class="text-[11px] text-muted">Ancien diagnostic (6 questions) conservé dans le profil, sans effet sur cette évaluation.</p>':''}</div>`;
    on('dash-assessment-open','click',()=> $('btn-start-diag')?.click());
  }
  // Smart reco
  const dueCnt = getDueFlashcards().length, openErr = (p.errorLog || []).filter(e => !e.resolved).length;
  const reco = openErr >= 3 ? { t:`${openErr} erreur(s) en attente dans votre carnet — consolidez-les maintenant.`, cta:'Session anti-erreurs', v:'errors' }
    : dueCnt >= 5 ? { t:`${dueCnt} fiches SM-2 arrivent à échéance aujourd’hui.`, cta:'Réviser mes fiches', v:'flashcards' }
    : Object.keys(p.blufBest || {}).length < 1 ? { t:'Essayez votre premier email client BLUF pour gagner en réflexes de cabinet.', cta:'Emails BLUF', v:'exercises' }
    : { t:'Poursuivez avec un Mini-MOOC US/UK ou une session d’oral Gemini.', cta:'Ouvrir MOOCs', v:'moocs' };
  setHTML('dash-reco', `<span><strong>Recommandation :</strong> ${escHtml(reco.t)}</span><button type="button" data-recov="${reco.v}" class="px-3 py-1 rounded bg-oxford text-white font-medium">${escHtml(reco.cta)} →</button>`);
  $$('[data-recov]').forEach(b => on(b, 'click', () => switchView(b.dataset.recov)));
  // Quests
  const qs = [
    { k:'q_ex', lbl:'Réussir 3 exercices (QCM / Redline / Socle)', cur:p.daily?.ex||0, tgt:3, cr:15 },
    { k:'q_fc', lbl:'Réviser 5 fiches SM-2', cur:p.daily?.fc||0, tgt:5, cr:15 },
    { k:'q_st', lbl:'Étudier 1 leçon MOOC / essai / briefing', cur:p.daily?.study||0, tgt:1, cr:15 },
    { k:'q_ai', lbl:'1 échange Gemini / BLUF / Upgrade', cur:p.daily?.ai||0, tgt:1, cr:20 }
  ];
  setHTML('dash-quests', qs.map(q => {
    const done = q.cur >= q.tgt, cl = !!p.daily?.claimed?.[q.k];
    return `<div class="p-2.5 rounded border ${done ? 'border-oxford/40 bg-oxford-pale/30' : 'border-hairline'} flex items-center justify-between gap-2"><div><p class="${done?'font-medium':''}">${escHtml(q.lbl)}</p><p class="font-mono text-[9.5px] text-muted">${Math.min(q.cur,q.tgt)}/${q.tgt}</p></div>${cl?'<span class="font-mono text-[9.5px] text-oxford">✓</span>':done?`<button type="button" data-qc="${q.k}" data-qcr="${q.cr}" class="px-2 py-1 rounded bg-gold text-white font-mono text-[9.5px]">+${q.cr} Cr</button>`:`<span class="font-mono text-[9.5px] text-muted">+${q.cr} Cr</span>`}</div>`;
  }).join(''));
  $$('[data-qc]').forEach(b => on(b, 'click', () => { p.daily.claimed[b.dataset.qc] = true; p.credits = (p.credits || 0) + Number(b.dataset.qcr); playChime('ok'); toast(`Quête validée ! +${b.dataset.qcr} Cr`, 'gold'); saveState(); }));
  // Partner snapshot
  const partner = appState.allProfiles.find(x => x.uid !== p.uid) || null;
  setHTML('dash-partner', partner ? `<div class="flex items-center justify-between"><div class="flex items-center gap-2"><span class="w-7 h-7 rounded bg-oxford-pale text-oxford font-mono text-[10px] font-semibold flex items-center justify-center">${escHtml(partner.initials||'CB')}</span><div><p class="font-medium">${escHtml(partner.name)}</p><p class="text-[10px] text-muted">${escHtml(partner.firm)}</p></div></div><span class="font-mono text-[11px] font-semibold">${(partner.xp||0).toLocaleString('fr-FR')} XP</span></div><div class="text-[11px] text-muted pt-1 border-t border-hairline flex justify-between"><span>Écart XP :</span><strong class="font-mono ${p.xp>=partner.xp?'text-oxford':'text-burgundy'}">${p.xp>=partner.xp?'+':''}${(p.xp-(partner.xp||0)).toLocaleString('fr-FR')}</strong></div>` : '<p class="text-muted">Invitez votre binôme avec le même code dans le profil.</p>');
  // Skills
  const sk = [['vocab','Vocabulaire juridique'],['grammar','Grammaire & QCM'],['oral','Oral & Dictées'],['mooc','MOOCs US & UK'],['culture','Culture & Commercial'],['writing','Rédaction BLUF / Redline']];
  const maxS = Math.max(100, ...sk.map(([k]) => p.stats?.[k] || 0));
  setHTML('dash-skills', sk.map(([k, l]) => { const v = p.stats?.[k] || 0; return `<div class="space-y-1"><div class="flex justify-between"><span>${l}</span><span class="font-mono text-[10px] text-muted">${v} XP</span></div><div class="h-1.5 rounded-full bg-paper overflow-hidden"><div class="h-full bg-oxford" style="width:${Math.round((v/maxS)*100)}%"></div></div></div>`; }).join(''));
  // Badges preview
  const unl = BADGES.filter(b => p.badges?.[b.id]).slice(-4).reverse();
  setHTML('dash-badges-preview', unl.map(b => `<div class="flex items-center gap-2.5 p-2 rounded border border-hairline bg-paper/45">${renderBadgeIcon(b, true)}<div class="min-w-0"><p class="font-medium truncate">${escHtml(b.name)}</p><p class="font-mono text-[9px] uppercase text-muted">${b.tier}</p></div></div>`).join('') || '<p class="text-muted">Débloquez votre premier sceau.</p>');
  // Roadmap 4 Q
  const qData = [
    ['T1 · Socle B1', '40 drills A2→B1 + 15 QCM + 2 MOOCs', Math.min(100, Math.round(((Object.keys(p.fndDone).length/40)+(Object.keys(p.moocDone).length/2))/2*100))],
    ['T2 · Réflexes B1+', '5 dictées + 25 fiches SM-2 + 4 Redlines', Math.min(100, Math.round(((Object.values(p.dictBest).filter(x=>x>=70).length/5)+(Object.values(p.fcStatus).filter(x=>x==='master').length/25))/2*100))],
    ['T3 · Culture B2', '6 MOOCs + 5 essais + 3 BLUF', Math.min(100, Math.round(((Object.keys(p.moocDone).length/6)+(Object.keys(p.blufBest).length/3))/2*100))],
    ['T4 · Cabinet', '10 MOOCs + 2 Partner + 15 dictées', Math.min(100, Math.round(((Object.keys(p.moocDone).length/10)+((p.partnerHistory||[]).length/2))/2*100))]
  ];
  setHTML('dash-roadmap', qData.map(([t, d, pctQ]) => `<div class="p-3 rounded-lg border border-hairline bg-paper/45 space-y-1.5"><div class="flex justify-between font-mono text-[10px]"><span class="font-semibold text-oxford">${t}</span><span>${pctQ}%</span></div><p class="text-[11px] text-muted">${d}</p><div class="h-1.5 rounded-full bg-surface overflow-hidden"><div class="h-full bg-oxford" style="width:${pctQ}%"></div></div></div>`).join(''));
  if ((p.doubleXpUntil || 0) > Date.now()) { $('hdr-focus-pill')?.classList.remove('hidden'); setText('hdr-focus-pill', `×1.5 · ${fmtTime(Math.ceil((p.doubleXpUntil - Date.now()) / 1000))}`); } else $('hdr-focus-pill')?.classList.add('hidden');
  refreshDueCounters();
  renderAnalyticsChart();
}
