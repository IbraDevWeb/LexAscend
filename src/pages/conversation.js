import { isTrainingRating } from "../services/training-rating.js";
// LexAscend — pages/conversation.js
import { SHADOWING } from "../data/conversation.js";
import { PARTNER_DEALS } from "../data/roleplay.js";
import { speakText, stopAllAudio } from "../services/audio.js";
import { callGemini } from "../services/gemini.js";
import { addXP, logError } from "../services/progression.js";
import { appState } from "../state/store.js";
import { $, $$, escHtml, on, setHTML, setText } from "../utils/dom.js";
import { playChime, setBtnLoading, spawnGoldParticles, toast } from "../utils/feedback.js";
import { safeParseJSON, todayKey } from "../utils/format.js";

export function startLiveSession() {
  appState.liveActive = true; appState.liveSessionId += 1; const mySid = appState.liveSessionId; appState.liveHist = [];
  if (appState.liveAbort) try { appState.liveAbort.abort(); } catch {} appState.liveAbort = new AbortController();
  $('btn-live-start').disabled = true; $('btn-live-talk').disabled = false; $('btn-live-stop').disabled = false; $('btn-live-bilan').disabled = false;
  setHTML('live-log', '');
  const scen = $('live-scenario')?.value || 'free';
  setText('live-status', 'Gemini ouvre la session…');
  sendLiveTurn(`Start the roleplay (${scen}) with one short natural English greeting and question for a French trainee lawyer (A2/B1 aiming C1).`, mySid, true);
}

export function stopLiveSession() {
  appState.liveActive = false; appState.liveSessionId += 1; appState.liveCancelMic = true;
  if (appState.liveAbort) { try { appState.liveAbort.abort(); } catch {} appState.liveAbort = null; }
  stopAllAudio(); stopLiveRec(true);
  $('btn-live-start').disabled = false; $('btn-live-talk').disabled = true; $('btn-live-stop').disabled = true;
  setText('live-status', 'Session terminée');
}

export function appendLiveMsg(role, text, note = '') {
  const log = $('live-log'); if (!log) return;
  const div = document.createElement('div');
  div.className = `p-3 rounded-lg border ${role==='ai'?'border-oxford/30 bg-oxford-pale/25':'border-hairline bg-paper/60 ml-6'} space-y-1.5`;
  div.innerHTML = `<div class="flex justify-between items-center font-mono text-[9.5px] uppercase text-muted"><span>${role==='ai'?'Gemini (Partner)':'Vous'}</span>${role==='ai'?`<button type="button" class="btn-lv-tts text-oxford hover:underline">Réécouter</button>`:''}</div><p class="font-serif text-sm">${escHtml(text)}</p>${note?`<p class="text-[11px] p-2 rounded border border-gold/35 bg-gold-pale/45"><strong>Note C1 :</strong> ${escHtml(note)}</p>`:''}`;
  if (role === 'ai') on(div.querySelector('.btn-lv-tts'), 'click', () => speakText(text, $('live-voice')?.value));
  log.appendChild(div); log.scrollTop = log.scrollHeight;
}

export async function sendLiveTurn(userContent, sid = appState.liveSessionId, isOpening = false, audioPart = null) {
  if (!appState.liveActive || sid !== appState.liveSessionId) return;
  setText('live-status', 'Gemini réfléchit…');
  try {
    const parts = audioPart ? [audioPart, { text:'Listen carefully to the trainee lawyer speaking English, reply in character, transcribe briefly what they said, and give one French C1 tip.' }] : [{ text: userContent }];
    const ctx = appState.liveHist.slice(-6).map(m => `${m.r}: ${m.t}`).join('\n');
    const raw = await callGemini({
      parts: [{ text: ctx ? `History:\n${ctx}\n\nNow:` : '' }, ...parts],
      system:'You are a senior Anglo-Saxon law firm tutor speaking English naturally (2 short sentences max). Reply STRICT JSON: {"transcript":"what user said if audio","reply":"natural English reply","noteC1":"brief French correction/upgrade tip or empty"}.',
      json:true, signal: appState.liveAbort?.signal
    });
    if (!appState.liveActive || sid !== appState.liveSessionId) return;
    const o = safeParseJSON(raw, { reply: raw, noteC1:'' });
    if (!isOpening) {
      const ut = audioPart ? (o.transcript || '[Audio]') : userContent;
      appState.liveHist.push({ r:'User', t:ut }); appendLiveMsg('user', ut);
      if (o.noteC1) logError({ key:`gem:${Date.now()}`, type:'gemini', title:ut, answer:o.noteC1, tip:'Oral direct' });
      appState.profile.convCount = (appState.profile.convCount || 0) + 1; appState.profile.daily.ai = (appState.profile.daily.ai || 0) + 1; addXP(10, 'oral', { cr:4 });
    }
    appState.liveHist.push({ r:'Gemini', t:o.reply }); appendLiveMsg('ai', o.reply, o.noteC1);
    setText('live-status', 'Gemini parle…');
    await speakText(o.reply, $('live-voice')?.value, { signal: appState.liveAbort?.signal });
    if (appState.liveActive && sid === appState.liveSessionId) setText('live-status', 'À vous de parler (Espace)');
  } catch (e) { if (e.name !== 'AbortError' && sid === appState.liveSessionId) { setText('live-status', 'Erreur réseau/API'); toast(e.message, 'err'); } }
}

export async function toggleLiveRec() {
  if (!appState.liveActive) return;
  if (appState.liveRecording) { stopLiveRec(false); return; }
  try {
    stopAllAudio(); appState.liveCancelMic = false;
    appState.liveStream = await navigator.mediaDevices.getUserMedia({ audio:true });
    appState.liveChunks = []; appState.liveRec = new MediaRecorder(appState.liveStream);
    appState.liveRec.ondataavailable = e => { if (e.data.size) appState.liveChunks.push(e.data); };
    appState.liveRec.onstop = async () => {
      const stream = appState.liveStream; appState.liveStream = null; stream?.getTracks().forEach(t => t.stop());
      clearInterval(appState.liveSilenceTimer); appState.liveRecording = false; setText('btn-live-talk', 'Prendre la parole (Espace)');
      if (appState.liveCancelMic || !appState.liveChunks.length || !appState.liveActive) return;
      const blob = new Blob(appState.liveChunks, { type: appState.liveRec.mimeType || 'audio/webm' });
      const b64 = await blobToB64(blob);
      sendLiveTurn('', appState.liveSessionId, false, { inlineData:{ mimeType: blob.type || 'audio/webm', data: b64 } });
    };
    appState.liveRec.start(); appState.liveRecording = true; setText('btn-live-talk', 'Terminer & envoyer'); setText('live-status', 'Écoute en cours…');
    if ($('live-handsfree')?.checked) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        appState.liveAudioCtx = new AC(); const src = appState.liveAudioCtx.createMediaStreamSource(appState.liveStream), an = appState.liveAudioCtx.createAnalyser();
        src.connect(an); const data = new Uint8Array(an.frequencyBinCount); let silentMs = 0, heardVoice = false;
        appState.liveSilenceTimer = setInterval(() => {
          if (!appState.liveRecording) return clearInterval(appState.liveSilenceTimer);
          an.getByteTimeDomainData(data);
          const vol = data.reduce((a, b) => a + Math.abs(b - 128), 0) / data.length;
          if (vol > 4) { heardVoice = true; silentMs = 0; } else if (heardVoice) silentMs += 150;
          if (silentMs >= 1800) stopLiveRec(false);
        }, 150);
      }
    }
  } catch { toast('Micro refusé — utilisez le champ écrit.', 'err'); }
}

export const stopLiveRec = (cancel = false) => { appState.liveCancelMic = cancel; try { if (appState.liveRec && appState.liveRec.state !== 'inactive') appState.liveRec.stop(); } catch {} clearInterval(appState.liveSilenceTimer); };

export const blobToB64 = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(blob); });

export function renderPartnerBox() {
  const box = $('partner-box'); if (!box) return;
  if (!appState.partnerState) {
    const hist = (appState.profile.partnerHistory || []).slice(0, 5);
    box.innerHTML = `<div class="flex flex-wrap justify-between items-center gap-3 pb-3 border-b border-hairline"><div><p class="font-mono text-[10px] uppercase text-oxford font-semibold">4 réponses écrites · entraînement non certifiant</p><h2 class="font-serif text-2xl font-medium">Simulation d’entretien Partner</h2></div><select id="pt-deal" class="px-2.5 py-1.5 rounded border border-hairline bg-paper text-xs">${PARTNER_DEALS.map(d=>`<option value="${d.id}">${escHtml(d.title)}</option>`).join('')}</select></div>
    <p class="text-xs text-muted">1. Pitch · 2. Expérience STAR · 3. Deal Case M&amp;A/IA · 4. Négociation &amp; vos questions à l’associé.</p>
    <button type="button" id="btn-pt-start" class="px-5 py-2.5 rounded bg-oxford text-white text-xs font-medium">Lancer l’entretien</button>
    ${hist.length?`<div class="pt-3 border-t border-hairline space-y-1.5 text-xs"><p class="font-mono text-[10px] uppercase text-muted">Entretiens passés</p>${hist.map(h=>`<div class="flex justify-between p-2 rounded border border-hairline bg-paper/45"><span>${escHtml(h.date)} · ${escHtml(h.deal)}</span><strong class="font-mono text-oxford">${h.score}/100</strong></div>`).join('')}</div>`:''}`;
    on('btn-pt-start', 'click', () => {
      const deal = PARTNER_DEALS.find(x => x.id === $('pt-deal')?.value) || PARTNER_DEALS[0];
      appState.partnerState = { deal, step:0, answers:[], prompts:[
        'Why international law, why our firm, and why a cross-border practice?',
        'Tell me about a time you solved a difficult legal issue under tight deadlines (STAR).',
        `Deal Case: ${deal.title}. What are the top two legal risks and your commercial advice?`,
        'How would you push back diplomatically on an aggressive cap from opposing counsel? And what questions do you have for me?'
      ] };
      renderPartnerBox();
    });
    return;
  }
  if (appState.partnerState.done) {
    const sc = appState.partnerState.eval;
    if(!sc){
      box.innerHTML = `<div class="space-y-3"><h2 class="font-serif text-2xl">Bilan Partner — non évalué</h2><p class="text-sm">Correction indisponible ou incohérente. Aucune note ni XP attribué. Cet exercice écrit ne mesure pas l’expression orale.</p><button id="btn-pt-exit" type="button" class="px-4 py-2 rounded bg-oxford text-white">Terminer</button></div>`;
      on('btn-pt-exit','click',()=>{appState.partnerState=null;renderPartnerBox();});return;
    }
    box.innerHTML = `<div class="space-y-3 text-xs"><div class="flex justify-between items-center pb-2 border-b border-hairline"><p class="font-serif text-2xl font-medium">Bilan Partner · entraînement écrit</p><strong class="font-mono text-2xl text-oxford">${sc.total}/100</strong></div><div class="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center font-mono text-[10px]"><div class="p-2 rounded bg-paper border border-hairline">Aisance rédactionnelle<br><strong>${sc.fluency}/20</strong></div><div class="p-2 rounded bg-paper border border-hairline">Juridique<br><strong>${sc.legal}/20</strong></div><div class="p-2 rounded bg-paper border border-hairline">BLUF<br><strong>${sc.bluf}/20</strong></div><div class="p-2 rounded bg-paper border border-hairline">Lexique et registre<br><strong>${sc.idioms}/20</strong></div><div class="p-2 rounded bg-paper border border-hairline">Business<br><strong>${sc.commercial}/20</strong></div></div><p class="p-3 rounded border border-gold/35 bg-gold-pale/45">${escHtml(sc.feedback)}</p><button type="button" id="btn-pt-exit" class="px-4 py-2 rounded bg-oxford text-white font-medium">Terminer</button></div>`;
    on('btn-pt-exit', 'click', () => { appState.partnerState = null; renderPartnerBox(); });
    return;
  }
  const q = appState.partnerState.prompts[appState.partnerState.step];
  box.innerHTML = `<div class="space-y-3 text-xs"><div class="flex justify-between font-mono text-[10px] uppercase text-oxford font-semibold"><span>Étape ${appState.partnerState.step+1}/4</span><button type="button" id="btn-pt-tts" class="hover:underline">Écouter la question</button></div><p class="font-serif text-xl">« ${escHtml(q)} »</p><textarea id="pt-ans" rows="4" placeholder="Répondez en anglais (structure BLUF, 4–6 phrases)..." class="w-full p-3 rounded border border-hairline bg-paper/40 font-serif text-sm outline-none focus:border-oxford"></textarea><div class="flex gap-2"><button type="button" id="btn-pt-next" class="px-4 py-2 rounded bg-oxford text-white font-medium disabled:opacity-60">${appState.partnerState.step===3?'Soumettre & noter /100':'Étape suivante →'}</button><button type="button" id="btn-pt-abort" class="px-3 py-2 rounded border border-hairline text-muted">Quitter</button></div></div>`;
  on('btn-pt-tts', 'click', () => speakText(q));
  on('btn-pt-abort', 'click', () => { appState.partnerState = null; renderPartnerBox(); });
  on('btn-pt-next', 'click', async () => {
    const a = ($('pt-ans')?.value || '').trim(); if (!a) return toast('Rédigez une réponse.', 'info');
    appState.partnerState.answers.push(a);
    if (appState.partnerState.step < 3) { appState.partnerState.step += 1; renderPartnerBox(); return; }
    setBtnLoading('btn-pt-next', true, 'Évaluation Partner…');
    let ev = null, warn = '';
    try {
      const raw = await callGemini({ parts:[{ text:`Deal:${appState.partnerState.deal.title}\nAnswers:\n${appState.partnerState.answers.map((x,i)=>`Q${i+1}: ${x}`).join('\n')}` }], system:'Senior Partner UK/US. Assess only written answers; fluency means written clarity, never spoken fluency. Rate strictly in JSON: {"total":72,"fluency":14,"legal":15,"bluf":14,"idioms":14,"commercial":15,"feedback":"concise French coaching"}', json:true });
      ev = safeParseJSON(raw);
    } catch (e) { warn = ` (Mode hors ligne : ${e.message})`; }
    if (!isTrainingRating(ev,['fluency','legal','bluf','idioms','commercial'],20)) {
      appState.partnerState.eval=null;appState.partnerState.done=true;renderPartnerBox();return;
    }
    appState.profile.partnerHistory.unshift({ date:todayKey(), deal:appState.partnerState.deal.title.slice(0,32), score:ev.total });
    addXP(40, 'writing', { cr:20 }); appState.partnerState.eval = ev; appState.partnerState.done = true; playChime('level'); spawnGoldParticles(12); renderPartnerBox();
  });
}

export function renderShadowCard() {
  const list = SHADOWING[appState.shadowCat] || SHADOWING.stress;
  if (appState.shadowIdx >= list.length) appState.shadowIdx = 0; if (appState.shadowIdx < 0) appState.shadowIdx = list.length - 1;
  const it = list[appState.shadowIdx], k = `${appState.shadowCat}:${appState.shadowIdx}`, done = !!appState.profile.shadowDone[k];
  setText('sh-prog', `${Object.keys(appState.profile.shadowDone||{}).length} / 32`);
  $$('.sh-cat-btn').forEach(b => { const a = b.dataset.shcat === appState.shadowCat; b.className = `sh-cat-btn px-3 py-1.5 rounded ${a?'bg-oxford text-white font-medium':'border border-hairline bg-surface text-muted hover:text-ink'}`; });
  setHTML('shadow-card', `
    <div class="flex justify-between font-mono text-[10px] uppercase"><span class="text-oxford font-semibold">${appState.shadowIdx+1}/${list.length} · ${escHtml(it.ipa)}</span><span class="${done?'text-oxford':'text-muted'}">${done?'Pratiqué ✓':'À répéter'}</span></div>
    <p class="font-serif text-3xl text-center py-2">${escHtml(it.w).replace(/([A-Z]{2,})/g, '<span class="stress-syll">$1</span>')}</p>
    <p class="text-xs text-muted text-center">${escHtml(it.note)}</p>
    <div class="flex flex-wrap justify-center gap-2 text-xs">
      <button type="button" id="btn-sh-slow" class="px-3.5 py-2 rounded border border-hairline bg-paper hover:border-oxford">Écouter lent (0.8×)</button>
      <button type="button" id="btn-sh-play" class="px-4 py-2 rounded bg-oxford text-white font-medium">Écouter (1.0×)</button>
      <button type="button" id="btn-sh-done" class="px-3.5 py-2 rounded border border-oxford text-oxford hover:bg-oxford-pale/40">Validé (+6 XP)</button>
    </div>
    <div class="flex justify-between pt-2 border-t border-hairline text-xs"><button type="button" id="btn-sh-prev" class="px-3 py-1.5 rounded border border-hairline">← Préc.</button><button type="button" id="btn-sh-next" class="px-3 py-1.5 rounded border border-hairline">Suiv. →</button></div>`);
  on('btn-sh-slow', 'click', () => speakText(it.raw, null, { rate:0.8 }));
  on('btn-sh-play', 'click', () => speakText(it.raw));
  on('btn-sh-done', 'click', () => { if (!appState.profile.shadowDone[k]) { appState.profile.shadowDone[k]=true; addXP(6,'oral',{cr:2}); } playChime('ok'); renderShadowCard(); });
  on('btn-sh-prev', 'click', () => { appState.shadowIdx -= 1; renderShadowCard(); });
  on('btn-sh-next', 'click', () => { appState.shadowIdx += 1; renderShadowCard(); });
}

export function renderChat() {
  if (!appState.chatHist.length) appState.chatHist.push({ role:'ai', en:'Hello! I am your LexAscend senior tutor. Write or record a message in English (or franglais) and I will reply and upgrade it to C1 cabinet style.', fr:'' });
  setHTML('chat-log', appState.chatHist.map(m => `<div class="p-3 rounded-lg border ${m.role==='ai'?'border-oxford/30 bg-oxford-pale/25 mr-6':'border-hairline bg-paper/60 ml-6'} space-y-1.5"><div class="flex justify-between font-mono text-[9.5px] uppercase text-muted"><span>${m.role==='ai'?'Gemini':'Vous'}</span>${m.role==='ai'?`<button type="button" data-ctts="${escHtml(m.en)}" class="btn-ch-tts text-oxford hover:underline">Écouter</button>`:''}</div><p class="font-serif text-sm">${escHtml(m.en)}</p>${m.fr?`<div class="p-2 rounded border border-gold/35 bg-gold-pale/45 text-[11px]"><strong>Note C1 :</strong> ${escHtml(m.fr)}</div>`:''}</div>`).join(''));
  $$('.btn-ch-tts').forEach(b => on(b, 'click', () => speakText(b.dataset.ctts)));
  const log = $('chat-log'); if (log) log.scrollTop = log.scrollHeight;
}

export async function sendChatMessage(text, audioPart = null) {
  if (!text && !audioPart) return;
  if (text) appState.chatHist.push({ role:'user', en:text }); renderChat();
  setBtnLoading('btn-chat-send', true, '…');
  try {
    const mode = $('chat-mode')?.value || 'coach';
    const parts = audioPart ? [audioPart, { text:'Respond in character and give a concise French C1 feedback tip.' }] : [{ text }];
    const raw = await callGemini({
      parts, system:`You are a senior English legal coach (${mode}). Reply STRICT JSON: {"transcript":"if audio","reply":"natural English reply (2-4 sentences)","upgradeC1":"brief French feedback & C1 upgrade"}.`, json:true
    });
    const o = safeParseJSON(raw, { reply: raw, upgradeC1:'' });
    if (audioPart) appState.chatHist.push({ role:'user', en: o.transcript || '[Message vocal]' });
    appState.chatHist.push({ role:'ai', en:o.reply, fr:o.upgradeC1 });
    if (o.upgradeC1) logError({ key:`chg:${Date.now()}`, type:'gemini', title: text || o.transcript || 'Audio', answer: o.upgradeC1, tip: mode });
    appState.profile.convCount = (appState.profile.convCount || 0) + 1; appState.profile.daily.ai = (appState.profile.daily.ai || 0) + 1;
    addXP(12, 'oral', { cr:4 }); renderChat();
  } catch (e) { toast(e.message, 'err'); } finally { setBtnLoading('btn-chat-send', false); }
}
