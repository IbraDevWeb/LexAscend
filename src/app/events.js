import {isOffline} from '../services/connectivity.js';
import {bindOfflineApp,refreshOfflineApp} from '../components/offline-app.js';
import {bindOfflineStudio,refreshOfflineStudio} from '../components/offline-studio.js';
import {studioCoverage} from '../services/kokoro-studio.js';
import {STUDIO_VOICES} from '../services/kokoro-library-policy.js';
import {VOICE_PREVIEW} from '../data/audio-text.js';
import { KOKORO_VOICES,readAudioPreferences,saveAudioPreferences } from '../services/kokoro-policy.js';
import { prepareKokoro,kokoroStatus } from '../services/kokoro.js';
import { openMobileMenu,closeMobileMenu } from './mobile-runtime.js';
import { selectConversationTab } from '../pages/oral-lab.js';
import { motionExport } from "../components/motion.js";
import { shouldOnboard } from "../services/onboarding.js";
import { isScore, isFeedback, isTrainingRating } from "../services/training-rating.js";
// LexAscend — app/events.js
import { switchView,leaveCurrentView } from "./navigation.js";
import { closeChrono, openChrono } from "../components/chrono.js";
import { openDiagnostic, closeDiagnostic } from "../components/diagnostic.js";
import { renderPlateInner } from "../components/media-plates.js";
import { buildPodcastQueue, playPodcastItem, pausePodcast, stopPodcast } from "../components/podcast.js";
import { populateFirms,bindSettings,showSettings,closeSettings,selectSettingsTab } from "../components/profile.js";
import { runGlobalSearch } from "../components/search.js";
import { POD_SPEEDS } from "../config/preferences.js";
import { APIKEY_STORAGE, FIREBASE_CFG_STORAGE } from "../config/settings.js";
import { BLUF_TASKS, MATCH_SETS, UPGRADES } from "../data/exercises.js";
import { FOUNDATIONS } from "../data/foundations.js";
import { LANDMARK_CASES } from "../data/rewards.js";
import { appendLiveMsg, blobToB64, renderChat, renderShadowCard, sendChatMessage, sendLiveTurn, startLiveSession, stopLiveSession, toggleLiveRec } from "../pages/conversation.js";
import { addCardQuick, renderArticle, renderCommercial, renderTimeline, setCultureTab } from "../pages/culture.js";
import { loadDict, playDictation, renderDictationList } from "../pages/dictation.js";
import { renderErrorLog } from "../pages/errors.js";
import { awardBestScore, renderBluf, renderExercise, renderMatch, renderRedline, renderUpgrade } from "../pages/exercises.js";
import { getFcFiltered, renderFlashcard, flipFlashcard, initKnowledgeReview } from "../pages/flashcards.js";
import { renderFoundation } from "../pages/foundations.js";
import { renderLeaderboard, startDuel } from "../pages/leaderboard.js";
import { renderMoocs } from "../pages/moocs.js";
import { renderLegalDict, renderMarketTable } from "../pages/reference.js";
import { renderRewards } from "../pages/rewards.js";
import { cycleAccentMode, speakText, stopAllAudio } from "../services/audio.js";
import { getCustomFirebaseCfg, initCloud } from "../services/firebase.js";
import { callGemini, getApiKey } from "../services/gemini.js";
import { addXP, logError, resolveError } from "../services/progression.js";
import { downloadPwaAsset } from "../services/pwa.js";
import { rateSM2 } from "../services/spaced-repetition.js";
import { saveState,exportStateJSON,commitReplacement,recoveryJSON,renderStorageRecovery } from "../services/storage.js";
import {decodeState,stateEnvelope,validCustomRecord,MAX_BACKUP_BYTES} from "../state/serialization.js";
import { applyTheme } from "../services/theme.js";
import { openWritingLab } from "../pages/pedagogy.js";
import { trackPractice } from "../services/adaptive-tracking.js";
import { getDictations, getFlashcards, getArticles } from "../state/content.js";
import { createFreshProfile } from "../state/profile.js";
import { appState } from "../state/store.js";
import { $, $$, escHtml, on, setHTML, setText, setVal } from "../utils/dom.js";
import { copyText, playChime, setBtnLoading, spawnGoldParticles, toast } from "../utils/feedback.js";
import { fmtTime, isoWeekKey, safeParseJSON, todayKey } from "../utils/format.js";
import { printSection } from "../utils/print.js";
import { buildC1ChecklistHtml, diffLCS, tokNorm } from "../utils/text-analysis.js";

export function bindEvents() {
  bindSettings();
  bindOfflineStudio();
  bindOfflineApp();
  ['click','keydown','touchstart','pointerdown'].forEach(ev => window.addEventListener(ev, () => { appState.lastActivityTs = Date.now(); }, { passive:true }));
  $$('[data-view]').forEach(b => on(b, 'click', () => switchView(b.dataset.view)));
  on('btn-go-lb', 'click', () => switchView('leaderboard'));
  on('btn-go-mock', 'click', () => { switchView('exercises'); $$('.extab-btn').find(x=>x.dataset.extab==='mock')?.click(); });
  on('btn-go-rewards', 'click', () => switchView('rewards'));
  on('btn-mob-more', 'click', openMobileMenu);
  on('btn-mob-close', 'click', () => closeMobileMenu());
  on('btn-mob-profile', 'click', () => { closeMobileMenu({restoreFocus:false}); $('btn-open-profile')?.click(); });
  on('btn-hdr-accent', 'click', cycleAccentMode);
  on('btn-hdr-search', 'click', () => { $('modal-search')?.classList.remove('hidden'); $('sr-input')?.focus(); runGlobalSearch(); });
  on('btn-close-search', 'click', () => $('modal-search')?.classList.add('hidden'));
  on('sr-input', 'input', runGlobalSearch);
  on('btn-start-guided', 'click', () => { if(shouldOnboard(appState.profile)){appState.profile.onboarding={...appState.profile.onboarding,status:'skipped'};saveState(true,{cloud:false});} switchView('coach'); });
  on('btn-start-diag', 'click', openDiagnostic);
  on('space-open-diagnostic', 'click', openDiagnostic);
  on('btn-close-diag', 'click', () => closeDiagnostic());
  // Timer
  $$('.btn-tpreset').forEach(b => on(b, 'click', () => { clearInterval(appState.sesTimer); appState.sesRunning = false; $('hdr-timer-pill')?.classList.remove('lex-timer-active'); appState.sesTotal = appState.sesRemain = Number(b.dataset.tmin) * 60; setText('timer-display', fmtTime(appState.sesRemain)); setText('hdr-timer-pill', fmtTime(appState.sesRemain)); setText('btn-timer-toggle','Démarrer'); }));
  on('btn-timer-toggle', 'click', () => {
    if (appState.sesRunning) { clearInterval(appState.sesTimer); appState.sesRunning = false; $('hdr-timer-pill')?.classList.remove('lex-timer-active'); setText('btn-timer-toggle','Reprendre'); return; }
    appState.sesRunning = true; $('hdr-timer-pill')?.classList.add('lex-timer-active'); setText('btn-timer-toggle','Pause');
    appState.sesTimer = setInterval(() => { appState.sesRemain -= 1; setText('timer-display', fmtTime(appState.sesRemain)); setText('hdr-timer-pill', fmtTime(appState.sesRemain)); if (appState.sesRemain <= 0) { clearInterval(appState.sesTimer); appState.sesRunning = false; $('hdr-timer-pill')?.classList.remove('lex-timer-active'); appState.sesRemain = appState.sesTotal; addXP(15,'oral',{cr:8}); toast('Session terminée ! +15 XP', 'gold'); playChime('level'); setText('btn-timer-toggle','Démarrer'); } }, 1000);
  });
  on('btn-timer-reset', 'click', () => { clearInterval(appState.sesTimer); appState.sesRunning = false; $('hdr-timer-pill')?.classList.remove('lex-timer-active'); appState.sesRemain = appState.sesTotal; setText('timer-display', fmtTime(appState.sesRemain)); setText('hdr-timer-pill', fmtTime(appState.sesRemain)); setText('btn-timer-toggle','Démarrer'); });
  // Podcast
  on('btn-hdr-podcast', 'click', () => {
    const bar = $('podcast-bar');
    if (bar?.classList.contains('hidden')) { appState.podActive = true; if (!appState.podQueue.length) { appState.podQueue = buildPodcastQueue($('pod-source')?.value || 'moocs'); appState.podIdx = 0; appState.podChunkIdx = 0; } const it = appState.podQueue[appState.podIdx]; if (it) { setText('pod-meta',`${it.meta} · ${appState.podIdx+1}/${appState.podQueue.length}`); setText('pod-title',it.title); } bar.classList.remove('hidden'); }
    else { stopPodcast(); appState.podActive = false; bar?.classList.add('hidden'); }
  });
  on('btn-pod-close', 'click', () => { stopPodcast(); appState.podActive = false; $('podcast-bar')?.classList.add('hidden'); });
  on('btn-pod-toggle', 'click', () => { if (appState.podPlaying) pausePodcast(); else if (appState.podAudio?.paused && appState.podActive) { appState.podPlaying = true; appState.podAudio.playbackRate = appState.podSpeed; appState.podAudio.play().catch(()=>{}); setText('btn-pod-toggle','Pause'); setText('pod-status',`Lecture ${appState.podSpeed}×`); } else playPodcastItem(); });
  on('btn-pod-next', 'click', () => { appState.podIdx += 1; appState.podChunkIdx = 0; playPodcastItem(); });
  on('btn-pod-prev', 'click', () => { appState.podIdx -= 1; appState.podChunkIdx = 0; playPodcastItem(); });
  on('pod-source', 'change', e => { stopPodcast(); appState.podQueue = buildPodcastQueue(e.target.value); appState.podIdx = 0; appState.podChunkIdx = 0; playPodcastItem(); });
  on('btn-pod-speed', 'click', () => { appState.podSpeed = POD_SPEEDS[(POD_SPEEDS.indexOf(appState.podSpeed)+1)%POD_SPEEDS.length]; setText('btn-pod-speed',`${appState.podSpeed}×`); if (appState.podAudio) appState.podAudio.playbackRate = appState.podSpeed; });
  // Rewards
  $$('.rwd-tab-btn').forEach(b => on(b, 'click', () => { const t = b.dataset.rwdtab; $$('.rwd-tab-btn').forEach(x=>{const a=x.dataset.rwdtab===t; x.classList.toggle('is-active',a); x.classList.toggle('text-muted',!a);}); ['rituals','badges','cases','shop'].forEach(k=>$(`rwd-panel-${k}`)?.classList.toggle('hidden',k!==t)); }));
  on('bdg-cat', 'change', renderRewards); on('bdg-state', 'change', renderRewards);
  on('btn-claim-chest', 'click', () => {
    if (appState.profile.lastChestDate === todayKey()) return;
    appState.profile.lastChestDate = todayKey(); const d = appState.profile.chestDay; appState.profile.chestDay = (d + 1) % 7;
    if (d === 0) appState.profile.credits += 20; else if (d === 1) appState.profile.credits += 25; else if (d === 2) appState.profile.credits += 30;
    else if (d === 3) appState.profile.doubleXpTokens = (appState.profile.doubleXpTokens||0)+1;
    else if (d === 4) appState.profile.credits += 40; else if (d === 5) appState.profile.shields = (appState.profile.shields||0)+1;
    else { const rem = LANDMARK_CASES.filter(c=>!appState.profile.cases.includes(c.id)); if (rem.length) appState.profile.cases.push(rem[0].id); else appState.profile.credits += 60; }
    playChime('level'); spawnGoldParticles(12); toast(`Coffre du jour J${d+1} ouvert !`, 'gold'); saveState(); renderRewards();
  });
  on('btn-use-focus', 'click', () => { if ((appState.profile.doubleXpTokens||0)<1) return toast('Aucun jeton.', 'err'); appState.profile.doubleXpTokens -= 1; appState.profile.doubleXpUntil = Date.now() + 900000; playChime('level'); toast('Focus ×1.5 activé pour 15 min !', 'gold'); saveState(); renderRewards(); });
  on('btn-buy-shield', 'click', () => { if (appState.profile.credits < 60) return toast('60 Cr requis.', 'err'); appState.profile.credits -= 60; appState.profile.shields = (appState.profile.shields||0)+1; toast('Bouclier acquis !', 'ok'); saveState(); renderRewards(); });
  on('btn-buy-focus', 'click', () => { if (appState.profile.credits < 45) return toast('45 Cr requis.', 'err'); appState.profile.credits -= 45; appState.profile.doubleXpTokens = (appState.profile.doubleXpTokens||0)+1; toast('Jeton Focus acquis !', 'ok'); saveState(); renderRewards(); });
  on('btn-buy-case', 'click', () => { if (appState.profile.credits < 35) return toast('35 Cr requis.', 'err'); const rem = LANDMARK_CASES.filter(c=>!appState.profile.cases.includes(c.id)); if (!rem.length) return toast('Collection complète !', 'gold'); appState.profile.credits -= 35; const pick = rem[Math.floor(Math.random()*rem.length)]; appState.profile.cases.push(pick.id); playChime('level'); spawnGoldParticles(10); toast(`Arrêt révélé : ${pick.title} !`, 'gold'); saveState(); renderRewards(); });
  // Foundations
  $$('.fnd-cat-btn').forEach(b => on(b, 'click', () => { appState.fndCat = b.dataset.fndcat; appState.fndIdx = 0; $$('.fnd-cat-btn').forEach(x=>{const a=x.dataset.fndcat===appState.fndCat; x.className=`fnd-cat-btn px-3 py-1.5 rounded ${a?'bg-oxford text-white font-medium':'border border-hairline bg-surface text-muted hover:text-ink'}`;}); renderFoundation(); }));
  on('btn-fnd-prev', 'click', () => { appState.fndIdx -= 1; renderFoundation(); });
  on('btn-fnd-next', 'click', () => { appState.fndIdx += 1; renderFoundation(); });
  on('btn-fnd-tts', 'click', () => { const list = appState.fndCat==='ALL'?FOUNDATIONS:FOUNDATIONS.filter(x=>x.cat===appState.fndCat); if (list[appState.fndIdx]) speakText(list[appState.fndIdx].ex); });
  // MOOCs & Culture
  const toggleVis = () => { appState.visualMode = appState.visualMode==='photo'?'engraving':'photo'; saveState(true); if(appState.currentView==='moocs')renderMoocs();else if(appState.currentView==='culture')setCultureTab(appState.cultTab); };
  on('btn-mooc-style', 'click', toggleVis); on('btn-cult-style', 'click', toggleVis);
  on('mooc-filter-jur', 'change', renderMoocs); on('mooc-filter-state', 'change', renderMoocs); on('mooc-search', 'input', renderMoocs);
  on('btn-mooc-gen', 'click', async () => {
    const topic = ($('mooc-gen-topic')?.value || '').trim(); if (!topic) return toast('Indiquez un thème.', 'info');
    setBtnLoading('btn-mooc-gen', true, 'Génération…');
    try {
      const raw = await callGemini({ parts:[{ text:`Crée un Mini-MOOC de droit anglo-saxon sur : "${topic}"` }], system:'Réponds STRICT JSON: {"title":"...","jur":"US|UK|Global","tag":"...","desc":"FR court","comp":"Comparaison FR/Common Law","lessons":[{"t":"1. ...","body":"EN 2-3 phrases"},{"t":"2. ...","body":"EN"},{"t":"3. ...","body":"EN"}],"quiz":{"q":"EN question","opts":["a","b","c"],"a":0}}', json:true });
      const o = safeParseJSON(raw),id=`cm-${Date.now()}`,item={...o,id}; if(!item.quiz||!validCustomRecord('customMoocs',item))throw new Error('Format du cours invalide.');
      appState.customMoocs.unshift(item); appState.moocOpenId=id; setVal('mooc-gen-topic',''); saveState(); renderMoocs(); toast('Mini-MOOC généré (3 leçons) !', 'gold');
    } catch (e) { toast(e.message, 'err'); } finally { setBtnLoading('btn-mooc-gen', false); }
  });
  $$('.culttab-btn').forEach(b => on(b, 'click', () => setCultureTab(b.dataset.culttab)));
  $$('.culttab-btn').forEach(b=>on(b,'keydown',ev=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(ev.key))return;
    const tabs=$$('.culttab-btn'),i=tabs.indexOf(b);
    const j=ev.key==='Home'?0:ev.key==='End'?tabs.length-1:(i+(ev.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
    ev.preventDefault();setCultureTab(tabs[j].dataset.culttab);tabs[j].focus();
  }));
  on('culture-filter-region','change',renderArticle); on('culture-search','input',renderArticle);
  on('btn-art-gen', 'click', async () => {
    const topic = ($('art-gen-topic')?.value || '').trim(); if (!topic) return toast('Indiquez un sujet.', 'info');
    setBtnLoading('btn-art-gen', true, 'Génération…');
    try {
      const raw = await callGemini({ parts:[{ text:`Essai C1 court sur : "${topic}"` }], system:'Réponds STRICT JSON: {"tag":"...","title":"EN","body":"EN avec 2 termes [[term|FR]]","q":"EN question","opts":["ok","b","c"],"a":0}', json:true });
      const o=safeParseJSON(raw),id=`ca-${Date.now()}`,item={...o,id};if(!validCustomRecord('customArticles',item))throw new Error('Format de la fiche invalide.');
      appState.customArticles.unshift(item); appState.artIdx=getArticles().findIndex(a=>a.id===id); appState.cultureOpenId=null; setVal('art-gen-topic',''); saveState(); setCultureTab('essays'); $('cult-legacy').open=true; toast('Fiche personnelle générée !', 'gold');
    } catch (e) { toast(e.message, 'err'); } finally { setBtnLoading('btn-art-gen', false); }
  });
  // Lightbox
  on('btn-lb-close', 'click', () => $('lex-lightbox')?.classList.add('hidden'));
  on('lex-lightbox', 'click', e => { if (e.target.id === 'lex-lightbox') $('lex-lightbox').classList.add('hidden'); });
  on('btn-lb-mode', 'click', () => { appState.lbMode = appState.lbMode==='photo'?'engraving':'photo'; if (appState.lbCurrent) setHTML('lb-img-wrap', renderPlateInner(appState.lbCurrent, appState.lbMode)); });
  // Reference
  $$('.reftab-btn').forEach(b => on(b, 'click', () => { const t = b.dataset.reftab; $$('.reftab-btn').forEach(x=>{const a=x.dataset.reftab===t; x.classList.toggle('is-active',a); x.classList.toggle('text-muted',!a);}); ['gram','dict','fx','tpl'].forEach(k=>$(`ref-panel-${k}`)?.classList.toggle('hidden',k!==t)); }));
  on('ldict-cat', 'change', renderLegalDict); on('ldict-search', 'input', renderLegalDict); on('fx-search', 'input', renderMarketTable);
  on('btn-print-ref', 'click', () => printSection('reference')); on('btn-print-err', 'click', () => printSection('errors')); on('btn-print-bluf', 'click', () => printSection('bluf'));
  // Exercises
  $$('.extab-btn').forEach(b => on(b, 'click', () => { const t = b.dataset.extab; $$('.extab-btn').forEach(x=>{const a=x.dataset.extab===t; x.classList.toggle('is-active',a); x.classList.toggle('text-muted',!a);}); ['qcm','redline','upgrade','bluf','match','mock'].forEach(k=>$(`ex-panel-${k}`)?.classList.toggle('hidden',k!==t)); if (t==='bluf') renderBluf(); }));
  on('ex-cat', 'change', () => { appState.exIdx=0; renderExercise(); }); on('ex-lvl', 'change', () => { appState.exIdx=0; renderExercise(); }); on('ex-review-only', 'change', () => { appState.exIdx=0; renderExercise(); });
  on('btn-ex-prev', 'click', () => { appState.exIdx -= 1; renderExercise(); }); on('btn-ex-next', 'click', () => { appState.exIdx += 1; renderExercise(); });
  on('btn-ex-gen', 'click', async () => {
    const topic = ($('ex-gen-topic')?.value || 'M&A').trim(); setBtnLoading('btn-ex-gen', true, '…');
    try {
      const raw = await callGemini({ parts:[{ text:`Génère 5 QCM juridiques C1 sur "${topic}"` }], system:'STRICT JSON array: [{"cat":"Contrats & M&A","lvl":"B2","q":"EN","opts":["a","b","c"],"a":0,"exp":"FR"}]', json:true });
      const arr = safeParseJSON(raw); if (!Array.isArray(arr) || !arr.length) throw new Error('Format invalide.');
      const stamp=Date.now(),items=arr.map((x,i)=>({...x,id:`cq-${stamp}-${i}`}));if(!items.every(x=>validCustomRecord('customExercises',x)))throw new Error('QCM générés invalides : aucune modification.');
      appState.customExercises.push(...items);saveState();renderExercise();toast(`${items.length} QCM ajoutés !`,'gold');
    } catch (e) { toast(e.message, 'err'); } finally { setBtnLoading('btn-ex-gen', false); }
  });
  on('rl-mode-short', 'click', () => { appState.rlMode='short'; renderRedline(); });
  on('rl-mode-long', 'click', () => { appState.rlMode='long'; appState.rlLongFound=new Set(); renderRedline(); });
  on('btn-rl-prev', 'click', () => { if (appState.rlMode==='long') { appState.rlLongIdx-=1; appState.rlLongFound=new Set(); } else appState.rlIdx-=1; renderRedline(); });
  on('btn-rl-next', 'click', () => { if (appState.rlMode==='long') { appState.rlLongIdx+=1; appState.rlLongFound=new Set(); } else appState.rlIdx+=1; renderRedline(); });
  on('btn-upg-lab','click',()=>openWritingLab('upgrade:'+UPGRADES[appState.upgIdx].id));
  on('btn-bluf-lab','click',()=>openWritingLab('bluf:'+BLUF_TASKS[appState.blufIdx].id));
  // Upgrade C1 (anti-farming + C1 checklist)
  on('upg-select', 'change', e => { appState.upgIdx = UPGRADES.findIndex(x=>x.id===e.target.value); if (appState.upgIdx<0) appState.upgIdx=0; setVal('upg-input',''); $('upg-res')?.classList.add('hidden'); renderUpgrade(); });
  on('btn-upg-model', 'click', () => { const u = UPGRADES[appState.upgIdx], d = ($('upg-input')?.value||'').trim(), r = $('upg-res'); if (r) { r.classList.remove('hidden'); r.innerHTML = `<div class="p-3.5 rounded-lg border border-oxford/35 bg-oxford-pale/30"><p class="font-mono text-[10px] uppercase text-oxford font-semibold mb-1">Modèle Cabinet C1</p><p class="font-serif text-base">${escHtml(u.c1)}</p></div>${d?buildC1ChecklistHtml(d,u.keys):''}`; } });
  on('btn-upg-tts', 'click', () => speakText(UPGRADES[appState.upgIdx]?.c1));
  on('btn-upg-eval', 'click', async () => {
    const ans = ($('upg-input')?.value || '').trim(); if (!ans) return toast('Saisissez votre reformulation.', 'info');
    const u = UPGRADES[appState.upgIdx]; setBtnLoading('btn-upg-eval', true, 'Évaluation…');
    let o = null, apiErr = '';
    try {
      const raw = await callGemini({ parts:[{ text:`B1: ${u.b1}\nStudent: ${ans}\nModel: ${u.c1}` }], system:'Senior legal English editor. STRICT JSON: {"score":78,"feedback":"concise French coaching","upgrade":"refined EN C1 keeping student intent"}', json:true });
      o = safeParseJSON(raw);
    } catch (e) { apiErr = e.message; }
    const valid = isScore(o?.score) && isFeedback(o?.feedback) && isFeedback(o?.upgrade);
    if (!valid) {
      apiErr ||= 'Réponse de correction non exploitable.';
      o = {score:null,feedback:'Aucune note attribuée. Comparez votre brouillon au modèle et utilisez la checklist pour vous entraîner.',upgrade:u.c1};
    }
    if(valid) trackPractice("writing:"+u.id,{type:"ai",score:o.score});
    const rewardMsg = valid ? awardBestScore('upgBest', u.id, o.score, 18, 8, 'writing') : 'Aucun XP attribué';
    const r = $('upg-res'); if (r) {
      r.classList.remove('hidden');
      r.innerHTML = `${apiErr?`<div class="p-2.5 rounded border border-burgundy/35 bg-burgundy-pale/35 text-[11px]"><strong>Mode hors ligne / API indisponible</strong> (${escHtml(apiErr)}) — aucune note attribuée.</div>`:''}
      <div class="p-3.5 rounded-lg border border-gold/40 bg-gold-pale/40 space-y-1"><div class="flex justify-between"><span class="font-mono text-[10px] text-gold font-semibold">Note d’entraînement : ${o.score===null?'Non évalué':o.score+'/100'}</span><span class="font-mono text-[10px] text-oxford">${escHtml(rewardMsg)}</span></div><p>${escHtml(o.feedback)}</p></div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5"><div class="p-3 rounded border border-hairline bg-paper/50"><p class="font-mono text-[9.5px] uppercase text-muted mb-1">Votre brouillon</p><p class="font-serif text-sm">${escHtml(ans)}</p></div><div class="p-3 rounded border border-oxford/35 bg-oxford-pale/25"><p class="font-mono text-[9.5px] uppercase text-oxford font-semibold mb-1">Version C1 suggérée</p><p class="font-serif text-sm">${escHtml(o.upgrade)}</p></div></div>
      ${buildC1ChecklistHtml(ans, u.keys)}`;
    }
    playChime('ok'); renderUpgrade(); setBtnLoading('btn-upg-eval', false);
  });
  // BLUF (saved drafts + anti-farming + visible error + C1 checklist)
  on('bluf-select', 'change', e => { appState.blufIdx = BLUF_TASKS.findIndex(x=>x.id===e.target.value); if (appState.blufIdx<0) appState.blufIdx=0; $('bluf-res')?.classList.add('hidden'); renderBluf(); });
  on('bluf-input', 'input', e => {
    const b = BLUF_TASKS[appState.blufIdx]; const v = String(e.target.value || '');
    if (b) { appState.profile.blufDrafts[b.id] = v; saveState(true,{cloud:false}); }
    const wc = v.trim().split(/\s+/).filter(Boolean).length; setText('bluf-word-cnt', `${wc} mot${wc>1?'s':''}`);
  });
  on('btn-bluf-model', 'click', () => {
    const b = BLUF_TASKS[appState.blufIdx], d = ($('bluf-input')?.value||'').trim(), r = $('bluf-res');
    if (r) { r.classList.remove('hidden'); r.innerHTML = `<div class="p-4 rounded-lg border border-oxford/35 bg-oxford-pale/30 space-y-1"><p class="font-mono text-[10px] uppercase text-oxford font-semibold">Modèle Cabinet C1 (BLUF)</p><p class="font-serif text-sm whitespace-pre-wrap leading-relaxed">${escHtml(b.modelC1)}</p></div>${d?buildC1ChecklistHtml(d,b.keys):''}`; }
  });
  on('btn-bluf-tts', 'click', () => speakText(BLUF_TASKS[appState.blufIdx]?.modelC1));
  on('btn-bluf-eval', 'click', async () => {
    const draft = ($('bluf-input')?.value || '').trim(); if (!draft) return toast('Rédigez d’abord votre email.', 'info');
    const b = BLUF_TASKS[appState.blufIdx]; setBtnLoading('btn-bluf-eval', true, 'Évaluation…');
    let o = null, apiErr = '';
    try {
      const raw = await callGemini({ parts:[{ text:`Contexte: ${b.context}\nFaits: ${b.facts.join(' | ')}\nEmail:\n${draft}\nModèle:\n${b.modelC1}` }], system:'Associé senior UK/US. JSON strict: {"total":78,"concision":20,"hedging":19,"legal":20,"commercial":19,"feedback":"conseil FR concis","upgradedEmail":"version C1 corrigée EN"}. Chaque critère /25.', json:true });
      o = safeParseJSON(raw);
    } catch (e) { apiErr = e.message; }
    const valid = isTrainingRating(o,['concision','hedging','legal','commercial'],25) && isFeedback(o?.upgradedEmail);
    if (!valid) {
      apiErr ||= 'Réponse de correction non exploitable.';
      o = {total:null,concision:null,hedging:null,legal:null,commercial:null,feedback:'Aucune note attribuée. Comparez votre rédaction au modèle, sans validation automatique.',upgradedEmail:b.modelC1};
    }
    const rewardMsg = valid ? awardBestScore('blufBest', b.id, o.total, 24, 10, 'writing') : 'Aucun XP attribué';
    const r = $('bluf-res'); if (r) {
      r.classList.remove('hidden');
      r.innerHTML = `${apiErr?`<div class="p-2.5 rounded border border-burgundy/35 bg-burgundy-pale/35 text-[11px]"><strong>Mode hors ligne / API indisponible</strong> (${escHtml(apiErr)}) — aucune note attribuée.</div>`:''}
      <div class="p-4 rounded-lg border border-gold/45 bg-gold-pale/40 space-y-2">
        <div class="flex flex-wrap justify-between items-center gap-2"><span class="font-mono text-[10px] uppercase text-gold font-semibold">Note BLUF d’entraînement · ${escHtml(rewardMsg)}</span><strong class="font-mono text-xl text-oxford">${o.total===null?'Non évalué':o.total+'/100'}</strong></div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono text-[10px]">
          <div class="p-2 rounded bg-surface border border-hairline">Concision <strong>${o.concision===null?'—':o.concision+'/25'}</strong></div>
          <div class="p-2 rounded bg-surface border border-hairline">Hedging <strong>${o.hedging===null?'—':o.hedging+'/25'}</strong></div>
          <div class="p-2 rounded bg-surface border border-hairline">Juridique <strong>${o.legal===null?'—':o.legal+'/25'}</strong></div>
          <div class="p-2 rounded bg-surface border border-hairline">Commercial <strong>${o.commercial===null?'—':o.commercial+'/25'}</strong></div>
        </div>
        <p>${escHtml(o.feedback)}</p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        <div class="p-3.5 rounded-lg border border-hairline bg-paper/50 space-y-1"><p class="font-mono text-[10px] uppercase text-muted">Votre brouillon</p><p class="font-serif text-sm whitespace-pre-wrap">${escHtml(draft)}</p></div>
        <div class="p-3.5 rounded-lg border border-oxford/35 bg-oxford-pale/25 space-y-1"><p class="font-mono text-[10px] uppercase text-oxford font-semibold">Version améliorée C1</p><p class="font-serif text-sm whitespace-pre-wrap leading-relaxed">${escHtml(o.upgradedEmail)}</p></div>
      </div>
      ${buildC1ChecklistHtml(draft, b.keys)}`;
    }
    playChime('level'); spawnGoldParticles(8); renderBluf(); setBtnLoading('btn-bluf-eval', false);
  });
  // Match
  on('match-select', 'change', e => { appState.matchCur = MATCH_SETS.find(x=>x.id===e.target.value)||MATCH_SETS[0]; appState.matchMatched.clear(); appState.matchSelEn=null; clearInterval(appState.matchTimer); appState.matchTimer=null; appState.matchSec=0; renderMatch(); });
  on('btn-match-reset', 'click', () => { appState.matchMatched.clear(); appState.matchSelEn=null; clearInterval(appState.matchTimer); appState.matchTimer=null; appState.matchSec=0; renderMatch(); });
  // Flashcards SM-2
  initKnowledgeReview();
  on('fc-deck', 'change', e => { appState.fcDeck = e.target.value; appState.fcIdx = 0; appState.fcOrder = []; renderFlashcard(); });
  on('fc-due-only', 'change', () => { appState.fcIdx = 0; renderFlashcard(); });
  on('btn-fc-dir', 'click', () => { appState.fcReverse = !appState.fcReverse; setText('btn-fc-dir', appState.fcReverse?'FR → EN':'EN → FR'); renderFlashcard(); });
  on('btn-fc-shuffle', 'click', () => { appState.fcOrder = getFlashcards().map(c=>c.id).sort(()=>Math.random()-0.5); appState.fcIdx = 0; renderFlashcard(); toast('Fiches mélangées.', 'info'); });
  on('btn-fc-add-toggle', 'click', () => $('fc-add-box')?.classList.toggle('hidden'));
  on('btn-fc-save', 'click', () => {
    const d = ($('fc-new-deck')?.value||'Perso').trim(), en = ($('fc-new-en')?.value||'').trim(), fr = ($('fc-new-fr')?.value||'').trim();
    if (!en || !fr) return toast('Remplissez EN et FR.', 'info');
    addCardQuick(d, en, fr, 'Fiche personnelle'); setVal('fc-new-en',''); setVal('fc-new-fr',''); renderFlashcard();
  });
  on('fc-scene', 'click', e => { if (e.target.closest('#btn-fc-tts')) return; flipFlashcard(); });
  on('btn-fc-tts', 'click', e => { e.stopPropagation(); const c = getFcFiltered()[appState.fcIdx]; if (c) speakText(c.en); });
  $$('.btn-fc-rate').forEach(b => on(b, 'click', () => {
    const list = getFcFiltered(), c = list[appState.fcIdx]; if (!c||b.disabled) return;
    const rate = b.dataset.rate, wasM = appState.profile.fcStatus[c.id] === 'master';
    if(appState.fcFlipped) trackPractice("flash:"+c.id,{type:"self",rating:rate});
    rateSM2(c.id, rate); appState.profile.daily.fc = (appState.profile.daily.fc || 0) + 1;
    addXP(wasM ? 2 : (rate==='master'?6:3), 'vocab', { noBoost: wasM });
    playChime(rate==='again'?'err':'ok'); if(getFcFiltered().some(x=>x.id===c.id))appState.fcIdx += 1; renderFlashcard();
  }));
  on('btn-fc-prev', 'click', () => { appState.fcIdx -= 1; renderFlashcard(); }); on('btn-fc-next', 'click', () => { appState.fcIdx += 1; renderFlashcard(); });
  // Dictations
  on('dict-lvl-filter', 'change', renderDictationList);
  on('btn-dict-prev', 'click', () => { const l=getDictations(), i=l.findIndex(x=>x.id===appState.dictActiveId); loadDict(l[(i-1+l.length)%l.length].id); });
  on('btn-dict-next', 'click', () => { const l=getDictations(), i=l.findIndex(x=>x.id===appState.dictActiveId); loadDict(l[(i+1)%l.length].id); });
  on('btn-dict-play', 'click', () => playDictation(1)); on('btn-dict-slow', 'click', () => playDictation(0.8)); on('btn-dict-fast', 'click', () => playDictation(1.15));
  on('btn-dict-pause', 'click', () => { if (!appState.dictAudio || appState.dictAudio.ended || !appState.ttsAbort) return; if (appState.dictAudio.paused) { appState.dictAudio.play().catch(()=>{}); setText('btn-dict-pause','Pause'); setText('dict-status',`Lecture ${appState.dictSpeed}×`); } else { appState.dictAudio.pause(); setText('btn-dict-pause','Reprendre'); setText('dict-status','En pause'); } });
  on('btn-dict-stop', 'click', () => { stopAllAudio(); if (appState.dictAudio) { appState.dictAudio.pause(); appState.dictAudio.currentTime = 0; } clearInterval(appState.dictProgressTimer); setText('dict-status','Arrêté'); setText('btn-dict-pause','Pause'); const pf=$('dict-prog-fill'); if (pf) pf.style.width='0%'; });
  on('dict-seek-bar', 'click', e => { if (!appState.dictAudio || !appState.dictAudio.duration) return; const r = e.currentTarget.getBoundingClientRect(); appState.dictAudio.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * appState.dictAudio.duration; });
  on('btn-dict-clear', 'click', () => { setVal('dict-input',''); $('dict-result')?.classList.add('hidden'); });
  on('btn-dict-reveal', 'click', () => { const d = getDictations().find(x=>x.id===appState.dictActiveId), r = $('dict-result'); if (d && r) { appState.adaptiveDictRevealed=d.id; r.classList.remove('hidden'); r.innerHTML = `<div class="p-3.5 rounded-lg border border-oxford/35 bg-oxford-pale/30"><strong>Corrigé :</strong> <span class="font-serif text-sm">${escHtml(d.text)}</span></div>`; } });
  on('btn-dict-check', 'click', () => {
    const d = getDictations().find(x=>x.id===appState.dictActiveId), u = ($('dict-input')?.value||'').trim();
    if (!d || !u) return toast('Saisissez votre transcription.', 'info');
    const tol = !!$('dict-tol-toggle')?.checked;
    const res = diffLCS(d.text, u, tol);
    if(appState.adaptiveDictListened===d.id && appState.adaptiveDictRevealed!==d.id) trackPractice('dictation:'+d.id,{type:'objective',score:Math.round(100*res.ok/Math.max(res.total,u.split(/\s+/).length))});
    appState.adaptiveDictRevealed=d.id;
    const box = $('dict-result'); if (box) {
      box.classList.remove('hidden');
      box.innerHTML = `<div class="p-3.5 rounded-lg border ${res.pct>=70?'border-oxford/40 bg-oxford-pale/30':'border-burgundy/40 bg-burgundy-pale/30'} space-y-2"><div class="flex justify-between font-mono text-[11px] font-semibold"><span>Précision LCS : ${res.pct}% (${res.ok}/${res.total} mots)</span>${res.variantOk?`<span class="text-slatex">${res.variantOk} var. UK/US tolérée(s)</span>`:''}</div><p class="font-serif text-sm leading-relaxed">${res.tokens.map(tk=>tk.st==='ok'?`<span class="text-oxford">${escHtml(tk.t)}</span>`:tk.st==='miss'?`<span class="bg-gold-pale text-gold px-1 rounded underline decoration-dotted">${escHtml(tk.t)}</span>`:`<span class="bg-burgundy-pale text-burgundy line-through px-1 rounded">${escHtml(tk.t)}</span>`).join(' ')}</p></div>`;
    }
    const prev = appState.profile.dictBest[d.id] || 0;
    if (res.pct > prev) appState.profile.dictBest[d.id] = res.pct;
    if (res.pct >= 70) {
      if (!appState.profile.dictWeekClaimed[d.id]) { appState.profile.dictWeekClaimed[d.id] = isoWeekKey(); appState.profile.weekly.dict = (appState.profile.weekly.dict||0) + 1; addXP(res.pct>=90?28:20, 'oral', { cr:10 }); }
      else if (appState.profile.dictWeekClaimed[d.id] !== isoWeekKey()) { appState.profile.dictWeekClaimed[d.id] = isoWeekKey(); appState.profile.weekly.dict = (appState.profile.weekly.dict||0) + 1; addXP(15, 'oral', { cr:6 }); }
      else addXP(4, 'oral', { noBoost:true });
      playChime('ok');
    } else {
      res.missed.slice(0, 3).forEach(w => logError({ key:`dict:${tokNorm(w,true)}`, type:'dictation', title:`Mot manqué en dictée : ${d.title}`, answer:w, tip:'Réécoutez lentement (0.8×).' }));
      playChime('err');
    }
    renderDictationList();
  });
  on('btn-dict-gen', 'click', async () => {
    const topic = ($('dict-gen-topic')?.value || 'M&A').trim(); setBtnLoading('btn-dict-gen', true, '…');
    try {
      const raw = await callGemini({ parts:[{ text:`Rédige 1 phrase juridique anglaise (20-30 mots) sur "${topic}"` }], system:'STRICT JSON: {"lvl":"B2","cat":"IA","title":"FR court","text":"EN sentence"}', json:true });
      const o=safeParseJSON(raw),id=`cd-${Date.now()}`,item={...o,id};if(!validCustomRecord('customDictations',item))throw new Error('Format de la dictée invalide.');
      appState.customDictations.unshift(item); appState.dictActiveId = id; setVal('dict-gen-topic',''); saveState(); renderDictationList(); toast('Dictée ajoutée !', 'gold');
    } catch (e) { toast(e.message, 'err'); } finally { setBtnLoading('btn-dict-gen', false); }
  });
  // Conversation tabs
  $$('.ctab-btn').forEach(b => on(b, 'click', () => selectConversationTab(b.dataset.ctab)));
  on('btn-live-start', 'click', startLiveSession); on('btn-live-stop', 'click', stopLiveSession); on('btn-live-talk', 'click', toggleLiveRec);
  on('btn-live-text-send', 'click', () => { const v = ($('live-text-input')?.value||'').trim(); if (!v || !appState.liveActive) return toast('Démarrez d’abord la session.', 'info'); setVal('live-text-input',''); sendLiveTurn(v, appState.liveSessionId, false); });
  on('live-text-input', 'keydown', e => { if (e.key === 'Enter') $('btn-live-text-send')?.click(); });
  on('btn-live-copy', 'click', () => copyText(appState.liveHist.map(m=>`${m.r}: ${m.t}`).join('\n')));
  on('btn-live-bilan', 'click', async () => {
    if (!appState.liveHist.length) return toast('Aucun échange à analyser.', 'info');
    setBtnLoading('btn-live-bilan', true, 'Bilan…');
    try { const txt = await callGemini({ parts:[{ text: appState.liveHist.map(m=>`${m.r}: ${m.t}`).join('\n') }], system:'Donne un bilan C1 structuré en français (3 points forts, 3 axes d’amélioration concrets, 3 expressions C1 à retenir).' }); appendLiveMsg('ai', 'Bilan de session C1', txt); }
    catch (e) { toast(e.message, 'err'); } finally { setBtnLoading('btn-live-bilan', false); }
  });
  $$('.sh-cat-btn').forEach(b => on(b, 'click', () => { appState.shadowCat = b.dataset.shcat; appState.shadowIdx = 0; renderShadowCard(); }));
  $$('.btn-chat-seed').forEach(b => on(b, 'click', () => { setVal('chat-input', b.dataset.seed); $('chat-input')?.focus(); }));
  on('btn-chat-clear', 'click', () => { appState.chatHist = []; renderChat(); });
  on('btn-chat-send', 'click', () => { const v = ($('chat-input')?.value||'').trim(); if (!v) return; setVal('chat-input',''); sendChatMessage(v); });
  on('chat-input', 'keydown', e => { if (e.key === 'Enter') $('btn-chat-send')?.click(); });
  on('btn-chat-mic', 'click', async () => {
    if (appState.chatRec && appState.chatRec.state === 'recording') return;
    try {
      appState.chatCanceled = false; appState.chatStream = await navigator.mediaDevices.getUserMedia({ audio:true });
      appState.chatChunks = []; appState.chatRec = new MediaRecorder(appState.chatStream);
      appState.chatRec.ondataavailable = e => { if (e.data.size) appState.chatChunks.push(e.data); };
      appState.chatRec.onstop = async () => {
        appState.chatStream?.getTracks().forEach(t=>t.stop()); appState.chatStream = null; $('chat-mic-bar')?.classList.add('hidden');
        if (appState.chatCanceled || !appState.chatChunks.length) return;
        const blob = new Blob(appState.chatChunks, { type: appState.chatRec.mimeType || 'audio/webm' });
        sendChatMessage('', { inlineData:{ mimeType: blob.type || 'audio/webm', data: await blobToB64(blob) } });
      };
      appState.chatRec.start(); $('chat-mic-bar')?.classList.remove('hidden');
    } catch { toast('Micro refusé.', 'err'); }
  });
  on('btn-chat-mic-send', 'click', () => { appState.chatCanceled = false; try { appState.chatRec?.stop(); } catch {} });
  on('btn-chat-mic-cancel', 'click', () => { appState.chatCanceled = true; try { appState.chatRec?.stop(); } catch {} });
  // Errors
  on('err-filter', 'change', renderErrorLog);
  on('btn-err-purge', 'click', () => { appState.profile.errorLog = appState.profile.errorLog.filter(e=>!e.resolved); saveState(); renderErrorLog(); toast('Erreurs résolues purgées.', 'info'); });
  on('btn-err-drill', 'click', () => {
    const open = appState.profile.errorLog.filter(e=>!e.resolved).slice(0, 6);
    if (!open.length) return toast('Aucune erreur ouverte !', 'ok');
    appState.errDrillState = { list:open, idx:0 };
    const box = $('err-drill-box'); box?.classList.remove('hidden');
    const step = () => {
      if (!appState.errDrillState || appState.errDrillState.idx >= appState.errDrillState.list.length) { box?.classList.add('hidden'); toast('Session anti-erreurs bouclée !', 'gold'); return; }
      const e = appState.errDrillState.list[appState.errDrillState.idx];
      box.innerHTML = `<p class="font-mono text-[10px] uppercase text-oxford font-semibold">Révision ${appState.errDrillState.idx+1}/${appState.errDrillState.list.length}</p><p class="font-serif text-lg">${escHtml(e.title)}</p><div id="ed-ans" class="hidden p-3 rounded border border-oxford/30 bg-oxford-pale/30 text-xs"><strong>Attendu :</strong> ${escHtml(e.answer)} — ${escHtml(e.tip)}</div><div class="flex gap-2 text-xs"><button type="button" id="btn-ed-show" class="px-3 py-1.5 rounded border border-oxford text-oxford">Voir réponse</button><button type="button" id="btn-ed-ok" class="px-3 py-1.5 rounded bg-oxford text-white">Compris ✓</button><button type="button" id="btn-ed-skip" class="px-3 py-1.5 rounded border border-hairline">Suivante</button></div>`;
      on('btn-ed-show', 'click', () => $('ed-ans')?.classList.remove('hidden'));
      on('btn-ed-ok', 'click', () => { resolveError(e.key); addXP(5,'vocab',{noBoost:true}); appState.errDrillState.idx++; saveState(true); renderErrorLog(); step(); });
      on('btn-ed-skip', 'click', () => { appState.errDrillState.idx++; step(); });
    }; step();
  });
  // Leaderboard & Duels
  $$('.lb-tab-btn').forEach(b => on(b, 'click', () => { appState.lbTab = b.dataset.lbtab; $$('.lb-tab-btn').forEach(x=>{const a=x.dataset.lbtab===appState.lbTab; x.classList.toggle('is-active',a); x.classList.toggle('text-muted',!a);}); ['overview','duels','nego'].forEach(k=>$(`lb-panel-${k}`)?.classList.toggle('hidden',k!==appState.lbTab)); }));
  on('lb-cohort-only', 'change', renderLeaderboard);
  on('btn-open-chrono', 'click', openChrono); on('btn-close-chrono', 'click', closeChrono);
  on('btn-duel-new', 'click', () => startDuel(`CH-${Math.floor(1000 + Math.random() * 9000)}`));
  on('btn-duel-join', 'click', () => { const c = ($('duel-code-in')?.value||'').trim().toUpperCase(); if (!/^CH-\d{4}$/.test(c)) return toast('Format attendu : CH-XXXX', 'err'); startDuel(c); });
  // Settings — verify large local libraries only when opening their tab.
  let audioChecked=false;
  on('modal-profile','lex:settings-tab',e=>{
    if(e.detail!=='audio'||audioChecked)return;audioChecked=true;
    refreshOfflineApp();
    refreshOfflineStudio();
    setText('prof-studio-coverage',isOffline()?'Catalogue en ligne indisponible · vérifiez les packs enregistrés dans la bibliothèque.':'Vérification du studio fixe…');if(!isOffline())studioCoverage().then(c=>setText('prof-studio-coverage',c?(c.complete?'Studio fixe complet · UK et US':`Studio fixe : UK ${c.GB}/${c.total} · US ${c.US}/${c.total} segments disponibles`):'Studio fixe : état non disponible.'));
  });
  on('btn-open-profile', 'click', () => {
    if($('modal-profile').open)return;
    audioChecked=false;
    populateFirms();
    const settings=appState.profile.adaptive.settings;
    for(const [id,key] of [['prof-level','level'],['prof-target','goal'],['prof-minutes','minutes'],['prof-focus','focus']])setVal(id,settings[key]);
    setVal('prof-name', appState.profile.name); setVal('prof-initials', appState.profile.initials); setVal('prof-cohort', appState.profile.cohort);
    setVal('prof-goal', appState.profile.dailyGoal); setVal('prof-accent', appState.profile.accent || 'UK'); $('prof-sound').checked = !!appState.profile.soundOn;
    setVal('prof-apikey', getApiKey());
    const audioPrefs=readAudioPreferences();setVal('prof-audio-engine',audioPrefs.engine);
    for(const region of ['GB','US']){const id='prof-kokoro-'+region.toLowerCase();setHTML(id,KOKORO_VOICES.filter(v=>v.region===region).map(v=>`<option value="${v.id}">${v.name} · ${v.gender}${STUDIO_VOICES.includes(v.id)?' · Studio fixe':''}</option>`).join(''));setVal(id,audioPrefs[region]);}
    setText('prof-kokoro-status',kokoroStatus().message);
    renderStorageRecovery();
    setVal('prof-fbcfg', getCustomFirebaseCfg());
    const sel = $('prof-firm'), inList = Array.from(sel.options).some(o => o.value === appState.profile.firm);
    if (inList) { sel.value = appState.profile.firm; $('prof-firm-custom-wrap')?.classList.add('hidden'); }
    else { sel.value = '__CUSTOM__'; setVal('prof-firm-custom', appState.profile.firm); $('prof-firm-custom-wrap')?.classList.remove('hidden'); }
    $('reset-confirm-box')?.classList.add('hidden'); $('modal-profile').querySelector('.settings-reset').open=false; showSettings();
  });
  window.addEventListener('lex-kokoro-status',e=>{setText('prof-kokoro-status',e.detail.message+(e.detail.percent===null?'':` ${e.detail.percent} %`));});
  on('btn-kokoro-prepare','click',async()=>{const b=$('btn-kokoro-prepare');b.disabled=true;try{await prepareKokoro([$('prof-kokoro-gb').value,$('prof-kokoro-us').value]);setText('prof-kokoro-status','Kokoro et les deux voix sélectionnées sont prêts. Testez leur prononciation.');}catch(e){setText('prof-kokoro-status',e.message);}finally{b.disabled=false;}});
  for(const region of ['gb','us'])on('btn-kokoro-preview-'+region,'click',()=>speakText(VOICE_PREVIEW, 'kokoro-'+$('prof-kokoro-'+region).value));
  on('prof-firm', 'change', e => $('prof-firm-custom-wrap')?.classList.toggle('hidden', e.target.value !== '__CUSTOM__'));
  on('btn-close-profile', 'click', closeSettings);
  on('prof-level','change',()=>{if($('prof-target').selectedIndex<$('prof-level').selectedIndex)$('prof-target').value=$('prof-level').value;});
  on('btn-save-profile', 'click', () => {
    const fbRaw = ($('prof-fbcfg')?.value||'').trim();
    let config=null;
    try { if(fbRaw){config=JSON.parse(fbRaw);if(!config?.apiKey||!config?.projectId)throw Error('apiKey et projectId requis.');} }
    catch(err){selectSettingsTab('advanced');$('prof-fbcfg').closest('details').open=true;$('prof-fbcfg').focus();setText('settings-save-note','Config Firebase invalide : '+err.message);return;}
    const levels=['A2','B1','B2','C1'],level=$('prof-level').value,goal=$('prof-target').value;
    appState.profile.adaptive.settings={...appState.profile.adaptive.settings,level,goal:levels[Math.max(levels.indexOf(level),levels.indexOf(goal))],minutes:Number($('prof-minutes').value),focus:$('prof-focus').value};
    appState.profile.name = ($('prof-name')?.value||'Élève-Avocat').trim();
    appState.profile.initials = ($('prof-initials')?.value||'EA').trim().toUpperCase().slice(0,3);
    const fSel = $('prof-firm')?.value; appState.profile.firm = fSel === '__CUSTOM__' ? (($('prof-firm-custom')?.value||'Cabinet').trim()) : fSel;
    appState.profile.cohort = ($('prof-cohort')?.value||'EFB-2026').trim().toUpperCase();
    appState.profile.dailyGoal = Math.min(500,Math.max(30, Number($('prof-goal')?.value) || 100));
    appState.profile.accent = $('prof-accent')?.value || 'UK'; appState.profile.soundOn = !!$('prof-sound')?.checked;
    try { const ak = ($('prof-apikey')?.value||'').trim(); if (ak) localStorage.setItem(APIKEY_STORAGE, ak); else localStorage.removeItem(APIKEY_STORAGE); } catch {}
    try {
      const prevFb = getCustomFirebaseCfg();
      if (fbRaw) {
        localStorage.setItem(FIREBASE_CFG_STORAGE, JSON.stringify(config));
        if (!appState.cloudReady) initCloud();
        else if (fbRaw !== prevFb) toast('Config Firebase modifiée — rechargez la page.', 'info');
      } else localStorage.removeItem(FIREBASE_CFG_STORAGE);
    } catch (err) { setText('settings-save-note','Impossible de sauvegarder la configuration Firebase.');return; }
    saveAudioPreferences({engine:$('prof-audio-engine')?.value,GB:$('prof-kokoro-gb')?.value,US:$('prof-kokoro-us')?.value});
    if(!saveState()){setText('settings-save-note','Sauvegarde locale indisponible. Exportez votre progression depuis Données.');return;}
    closeSettings();if(['coach','pedagogy','library','conversation'].includes(appState.currentView))switchView(appState.currentView,{history:false});toast('Paramètres enregistrés.', 'ok');
  });
  on('btn-pwa-install', 'click', async () => {
    if (!appState.pwaDeferredPrompt) return;
    appState.pwaDeferredPrompt.prompt();
    await appState.pwaDeferredPrompt.userChoice.catch(() => {});
    appState.pwaDeferredPrompt = null; $('btn-pwa-install')?.classList.add('hidden');
  });
  on('btn-dl-manifest', 'click', () => downloadPwaAsset('manifest.json'));
  on('btn-dl-sw', 'click', () => downloadPwaAsset('sw.js'));
  on('btn-dl-svg', 'click', () => downloadPwaAsset('icon.svg'));
  on('btn-dl-png192', 'click', () => downloadPwaAsset('icon-192.png'));
  on('btn-dl-png512', 'click', () => downloadPwaAsset('icon-512.png'));
  const downloadJSON=(text,filename,button)=>{
    const blob=new Blob([text],{type:'application/json'}),a=document.createElement('a'),url=URL.createObjectURL(blob);
    a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
    motionExport($(button));toast('Téléchargement JSON lancé.','ok');
  };
  on('btn-export-json','click',()=>downloadJSON(exportStateJSON(),`lexascend-${todayKey()}.json`,'btn-export-json'));
  on('btn-export-recovery','click',()=>{const raw=recoveryJSON();if(raw)downloadJSON(raw,`lexascend-copie-precedente-${todayKey()}.json`,'btn-export-recovery');});
  on('btn-export-unreadable','click',()=>{const raw=recoveryJSON('unreadable');if(raw)downloadJSON(raw,`lexascend-original-illisible-${todayKey()}.json`,'btn-export-unreadable');});
  function refreshReplacement(){
    appState.libraryOpenId=appState.englishOpenId=appState.moocOpenId=appState.cultureOpenId=appState.commercialOpenId=null;
    appState.fcOrder=[];appState.fcIdx=0;appState.fcDeck='ALL';appState.dictActiveId=getDictations()[0]?.id;
    applyTheme(appState.profile.theme);
    switchView(appState.currentView,{history:false});
    closeSettings();
  }
  on('inp-import-json','change',async e=>{
    const f=e.target.files?.[0];if(!f)return;
    let cleaned=false;
    try{
      if(f.size>MAX_BACKUP_BYTES)throw Error('Fichier trop volumineux (12 Mo maximum).');
      const {data}=decodeState(await f.text(),{strict:true});
      leaveCurrentView();stopAllAudio();cleaned=true;
      commitReplacement(data);refreshReplacement();toast('Sauvegarde importée. Copie précédente conservée.','gold');
    }catch(error){if(cleaned)switchView(appState.currentView,{history:false});setText('settings-save-note','Import impossible : '+error.message);toast('Import impossible : '+error.message,'err');renderStorageRecovery();}
    finally{e.target.value='';}
  });
  on('btn-reset-ask','click',()=>$('reset-confirm-box')?.classList.remove('hidden'));
  on('btn-reset-cancel','click',()=>$('reset-confirm-box')?.classList.add('hidden'));
  on('btn-reset-confirm','click',()=>{
    let cleaned=false;
    try{
      const p=appState.profile;
      const profile=createFreshProfile(appState.userId,{name:p.name,initials:p.initials,firm:p.firm,cohort:p.cohort,dailyGoal:p.dailyGoal,accent:p.accent});
      leaveCurrentView();stopAllAudio();cleaned=true;commitReplacement({...stateEnvelope(appState),profile});
      $('reset-confirm-box')?.classList.add('hidden');refreshReplacement();toast('Progression remise à 0 XP. Copie précédente conservée.','info');
    }catch(error){if(cleaned)switchView(appState.currentView,{history:false});setText('settings-save-note','Réinitialisation impossible : '+error.message);toast('Réinitialisation impossible : '+error.message,'err');renderStorageRecovery();}
  });
  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    if($('modal-profile')?.open||$('lex-guide')?.open)return;
    const inInput = /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('modal-search')?.classList.remove('hidden'); $('sr-input')?.focus(); runGlobalSearch(); return; }
    if (e.key === 'Escape') { if(!$('modal-diag')?.classList.contains('hidden')) { closeDiagnostic(); return; } if(closeMobileMenu())return; closeChrono(); ['modal-search','lex-lightbox'].forEach(id=>$(id)?.classList.add('hidden')); return; }
    if (appState.currentView === 'dictation' && e.altKey && e.key.toLowerCase() === 'r') { e.preventDefault(); playDictation(appState.dictSpeed); return; }
    if (appState.currentView === 'dictation' && e.altKey && e.key.toLowerCase() === 'p') { e.preventDefault(); $('btn-dict-pause')?.click(); return; }
    if (inInput) return;
    if (appState.currentView === 'flashcards') {
      if ((e.code === 'Space'||(e.key==='Enter'&&e.target.id==='fc-scene')) && !e.target.closest?.('button')) { e.preventDefault(); flipFlashcard(); }
      if (e.key === '1') $$('.btn-fc-rate')[0]?.click(); if (e.key === '2') $$('.btn-fc-rate')[1]?.click(); if (e.key === '3') $$('.btn-fc-rate')[2]?.click();
      if (e.key === 'ArrowRight') { appState.fcIdx++; renderFlashcard(); } if (e.key === 'ArrowLeft') { appState.fcIdx--; renderFlashcard(); }
    } else if (appState.currentView === 'exercises' && !$('ex-panel-qcm')?.classList.contains('hidden')) {
      if (['1','2','3'].includes(e.key)) $$('.btn-ex-opt')[Number(e.key)-1]?.click();
      if (e.key === 'ArrowRight') { appState.exIdx++; renderExercise(); } if (e.key === 'ArrowLeft') { appState.exIdx--; renderExercise(); }
    } else if (appState.currentView === 'conversation' && appState.liveActive && e.code === 'Space') {
      e.preventDefault(); toggleLiveRec();
    }
  });
}
