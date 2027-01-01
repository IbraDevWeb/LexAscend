import {refreshOfflineApp} from '../components/offline-app.js';
// LexAscend — services/pwa.js
import { appState } from "../state/store.js";
import { $, setText } from "../utils/dom.js";
import { toast } from "../utils/feedback.js";

// Download the actual published asset so the exported files match the build.
export async function downloadPwaAsset(filename) {
  if (import.meta.env.DEV && filename === 'sw.js') {
    toast('Compilez d’abord npm run build pour obtenir le Service Worker de production.', 'info');
    return;
  }
  try {
    const response = await fetch(new URL(filename, document.baseURI));
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const url = URL.createObjectURL(await response.blob());
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast(filename + ' téléchargé.', 'ok');
  } catch (error) {
    toast('Export impossible : ' + error.message, 'err');
  }
}

export function registerPWA() {
  if (import.meta.env.DEV) {
    setText('pwa-status', 'Mode développement — PWA activée après compilation.');
    return;
  }
  const isPreviewHost = location.protocol === 'blob:' || location.protocol === 'file:' || /googleusercontent\.com|scf\.usercontent/i.test(location.hostname);
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); appState.pwaDeferredPrompt = e;
    $('btn-pwa-install')?.classList.remove('hidden');
    // Installation availability does not attest to offline readiness.
  });
  if ('serviceWorker' in navigator && !isPreviewHost && window.isSecureContext) {
    navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' })
      .then(() => navigator.serviceWorker.ready)
      .then(() => refreshOfflineApp())
      .catch(() => setText('pwa-status', 'Service Worker indisponible : vérifiez la compilation et HTTPS.'));
  } else {
    setText('pwa-status', 'PWA disponible sur HTTPS ou localhost.');
  }
}
