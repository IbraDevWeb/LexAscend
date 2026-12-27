// LexAscend — components/badge.js
import { BADGE_SVG } from "../data/rewards.js";

export function renderBadgeIcon(b, unlocked) {
  const col = !unlocked ? 'text-muted border-hairline bg-paper' : b.tier==='platinum' ? 'text-slatex border-slatex/45 bg-slatex-pale' : b.tier==='gold' ? 'text-gold border-gold/45 bg-gold-pale' : b.tier==='silver' ? 'text-ink border-hairline bg-surface' : 'text-oxford border-oxford/35 bg-oxford-pale';
  const path = (!unlocked && b.secret) ? BADGE_SVG.lock : (BADGE_SVG[b.icon] || BADGE_SVG.award);
  return `<div class="w-8 h-8 rounded-full border flex items-center justify-center shrink-0 ${col}"><svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="${path}"/></svg></div>`;
}
