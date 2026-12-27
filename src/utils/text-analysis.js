// LexAscend — utils/text-analysis.js
import { escHtml } from "./dom.js";

export const UK_US_PAIRS = [['optimise','optimize'],['analyse','analyze'],['organise','organize'],['realise','realize'],['recognise','recognize'],['summarise','summarize'],['authorise','authorize'],['defence','defense'],['offence','offense'],['licence','license'],['judgement','judgment'],['acknowledgement','acknowledgment'],['labour','labor'],['favour','favor'],['colour','color'],['programme','program'],['catalogue','catalog'],['fulfil','fulfill'],['practise','practice'],['specialising','specializing'],['finalise','finalize'],['standardise','standardize'],['utilisation','utilization'],['behaviour','behavior'],['honour','honor'],['centre','center']];

export const tokNorm = (w, tol = true) => {
  let s = String(w || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9'-]/g, '');
  if (tol) { for (const [uk, us] of UK_US_PAIRS) if (s === uk) s = us; }
  return s;
};

export function diffLCS(target, user, tol = true) {
  const tw = String(target || '').trim().split(/\s+/).filter(Boolean);
  const uw = String(user || '').trim().split(/\s+/).filter(Boolean);
  const m = tw.length, n = uw.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) {
    if (tokNorm(tw[i], tol) === tokNorm(uw[j], tol)) dp[i][j] = dp[i + 1][j + 1] + 1;
    else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
  }
  const tokens = []; const missed = []; let i = 0, j = 0, ok = 0, variantOk = 0;
  while (i < m && j < n) {
    if (tokNorm(tw[i], tol) === tokNorm(uw[j], tol)) {
      if (tol && tokNorm(tw[i], false) !== tokNorm(uw[j], false)) variantOk++;
      tokens.push({ t: tw[i], st:'ok' }); ok++; i++; j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) { tokens.push({ t: tw[i], st:'miss' }); missed.push(tw[i]); i++; }
    else { tokens.push({ t: uw[j], st:'extra' }); j++; }
  }
  while (i < m) { tokens.push({ t: tw[i], st:'miss' }); missed.push(tw[i]); i++; }
  while (j < n) { tokens.push({ t: uw[j], st:'extra' }); j++; }
  return { tokens, missed, ok, total: m, variantOk, pct: m ? Math.round((ok / m) * 100) : 0 };
}

export function buildC1ChecklistHtml(userText, keys = []) {
  const low = String(userText || '').toLowerCase();
  if (!keys.length) return '';
  const chips = keys.map(k => {
    const hit = low.includes(k.toLowerCase());
    return `<span class="px-2 py-0.5 rounded border font-mono text-[10px] ${hit ? 'border-oxford/40 bg-oxford-pale/60 text-oxford font-semibold' : 'border-hairline bg-paper text-muted'}">${hit ? '✓ ' : '+ '}${escHtml(k)}</span>`;
  }).join('');
  const hitCnt = keys.filter(k => low.includes(k.toLowerCase())).length;
  return `<div class="p-3 rounded-lg border border-hairline bg-surface space-y-2">
    <div class="flex justify-between font-mono text-[9.5px] uppercase text-muted">
      <span>Structures &amp; mots-clés C1 suggérés (synonymes valides acceptés)</span>
      <span class="text-oxford font-semibold">${hitCnt}/${keys.length} présents</span>
    </div>
    <div class="flex flex-wrap gap-1.5">${chips}</div>
  </div>`;
}
