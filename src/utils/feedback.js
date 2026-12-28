import { setLoadingMotion, motionAllowed } from "../components/motion.js";
// LexAscend — utils/feedback.js
import { appState } from "../state/store.js";
import { $ } from "./dom.js";

export const copyText = async (txt) => {
  try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(txt); return toast('Copié dans le presse-papiers.', 'ok'); } } catch {}
  try { const ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('Copié dans le presse-papiers.', 'ok'); } catch { toast('Copie impossible.', 'err'); }
};

export const setBtnLoading = (id, busy, label) => {
  const b = $(id); if (!b) return;
  setLoadingMotion(b,busy);
  if (busy) { if (!b.dataset.orig) b.dataset.orig = b.textContent; b.disabled = true; b.textContent = label || 'Chargement…'; }
  else { b.disabled = false; if (b.dataset.orig) b.textContent = b.dataset.orig; }
};

export const toast = (msg, type = 'info') => {
  const w = $('toast-wrap'); if (!w) return;
  const cls = type === 'gold' ? 'border-gold/50 bg-gold-pale text-ink' : type === 'err' ? 'border-burgundy/40 bg-burgundy-pale text-ink' : type === 'ok' ? 'border-oxford/40 bg-oxford-pale text-ink' : 'border-hairline bg-surface text-ink';
  const el = document.createElement('div');
  el.className = `pointer-events-auto px-3.5 py-2.5 rounded-lg border shadow-sm text-xs card-paper ${cls}`;
  el.textContent = msg; w.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .25s'; setTimeout(() => el.remove(), 260); }, 3200);
};

export const spawnGoldParticles = (n = 8) => {
  if(!motionAllowed())return;
  for (let i = 0; i < Math.min(n,6); i++) {
    const p = document.createElement('span'); p.className = 'gold-particle';
    p.style.left = `${40 + Math.random() * 20}vw`; p.style.top = `${52 + Math.random() * 12}vh`;
    p.style.animationDelay = `${Math.random() * 200}ms`; document.body.appendChild(p);
    setTimeout(() => p.remove(), 1100);
  }
};

export const playChime = (kind = 'ok') => {
  if (!appState.profile?.soundOn) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    appState.audioCtxChime = appState.audioCtxChime || new AC();
    if (appState.audioCtxChime.state === 'suspended') appState.audioCtxChime.resume().catch(() => {});
    const now = appState.audioCtxChime.currentTime;
    const freqs = kind === 'level' ? [523.25, 659.25, 783.99] : kind === 'err' ? [220, 196] : [587.33, 783.99];
    freqs.forEach((f, i) => {
      const o = appState.audioCtxChime.createOscillator(), g = appState.audioCtxChime.createGain();
      o.type = kind === 'err' ? 'triangle' : 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, now + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.045, now + i * 0.08 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.25);
      o.connect(g); g.connect(appState.audioCtxChime.destination); o.start(now + i * 0.08); o.stop(now + i * 0.08 + 0.28);
    });
  } catch {}
};
