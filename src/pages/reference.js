import {collectWithFeedback} from '../components/knowledge-capture.js';
// LexAscend — pages/reference.js
import { EMAIL_TEMPLATES, FR_UK_US_MAP, GRAMMAR_RULES, LEGAL_DICT, isMetaNote } from "../data/reference.js";
import { speakText } from "../services/audio.js";
import { addXP } from "../services/progression.js";
import { appState } from "../state/store.js";
import { $, $$, escHtml, on, setHTML } from "../utils/dom.js";
import { copyText, playChime } from "../utils/feedback.js";

export function renderGrammar() {
  setHTML('ref-panel-gram', GRAMMAR_RULES.map(g => { const ok = !!appState.profile.gramDone[g.id]; return `<div class="bg-surface border ${ok?'border-oxford/45':'border-hairline'} rounded-xl p-4 card-paper space-y-2 text-xs"><div class="flex justify-between items-center"><h3 class="font-serif text-lg font-medium">${escHtml(g.title)}</h3><button type="button" data-gok="${g.id}" class="font-mono text-[10px] ${ok?'text-oxford font-semibold':'text-muted hover:text-oxford'}">${ok?'Acquis ✓':'Valider (+8 XP)'}</button></div><p class="text-muted">${escHtml(g.rule)}</p><div class="p-2.5 rounded bg-paper/60 border border-hairline flex justify-between items-center gap-2"><span class="font-serif italic text-sm">${escHtml(g.ex)}</span><button type="button" data-gtts="${escHtml(g.ex)}" class="font-mono text-[10px] text-oxford hover:underline shrink-0">Écouter</button></div></div>`; }).join(''));
  $$('[data-gtts]').forEach(b => on(b, 'click', () => speakText(b.dataset.gtts)));
  $$('[data-gok]').forEach(b => on(b, 'click', () => { if (appState.profile.gramDone[b.dataset.gok]) return; appState.profile.gramDone[b.dataset.gok] = true; addXP(8, 'grammar', { cr:3 }); playChime('ok'); renderGrammar(); }));
}

export function renderLegalDict() {
  const cat = $('ldict-cat')?.value || 'ALL', q = ($('ldict-search')?.value || '').toLowerCase().trim();
  const rows = LEGAL_DICT.filter(([c, en, fr]) => (cat==='ALL'||c===cat) && (!q||`${en} ${fr}`.toLowerCase().includes(q)));
  setHTML('ldict-grid', rows.map(([c, en, fr]) => `<div class="p-3 rounded-lg border border-hairline bg-surface flex flex-col justify-between gap-2 text-xs card-paper"><div><span class="font-mono text-[9px] uppercase text-oxford font-semibold">${escHtml(c)}</span><p class="font-serif text-base font-medium">${escHtml(en)}</p><p class="text-muted">${escHtml(fr)}</p></div><div class="flex gap-2 pt-1 border-t border-hairline"><button type="button" data-dtts="${escHtml(en)}" class="font-mono text-[10px] text-oxford hover:underline">Écouter</button><button type="button" data-dcat="${escHtml(c)}" data-den="${escHtml(en)}" data-dfr="${escHtml(fr)}" class="btn-ld-add font-mono text-[10px] text-muted hover:text-oxford ml-auto">+ Fiche 3D</button></div></div>`).join(''));
  $$('[data-dtts]').forEach(b => on(b, 'click', () => speakText(b.dataset.dtts)));
  $$('.btn-ld-add').forEach(b => on(b, 'click', () => {const i=LEGAL_DICT.findIndex(([c,en,fr])=>c===b.dataset.dcat&&en===b.dataset.den&&fr===b.dataset.dfr);if(i>=0)collectWithFeedback({draft:{deck:b.dataset.dcat,en:b.dataset.den,fr:b.dataset.dfr,ex:'Dictionnaire juridique'},source:{type:'reference',id:'dictionary',part:String(i),label:'Dictionnaire juridique · '+b.dataset.den}},b);}));
}

export function renderMarketTable() {
  const q = ($('fx-search')?.value || '').toLowerCase().trim();
  const rows = FR_UK_US_MAP.filter(r => !q || r.join(' ').toLowerCase().includes(q));
  const cell = (txt, cls) => isMetaNote(txt)
    ? `<span class="italic text-muted text-[11px]">${escHtml(txt)}</span>`
    : `<button type="button" data-fxtts="${escHtml(txt)}" class="btn-fx-tts ${cls} hover:underline text-left">${escHtml(txt)}</button>`;
  setHTML('fx-body', rows.map(([fr, uk, us, trap]) => `<tr class="hover:bg-paper/45"><td class="px-4 py-3 font-medium">${escHtml(fr)}</td><td class="px-4 py-3 font-serif text-sm">${cell(uk,'text-oxford')}</td><td class="px-4 py-3 font-serif text-sm">${cell(us,'text-slatex')}</td><td class="px-4 py-3 text-[11px] text-muted">${escHtml(trap)}</td></tr>`).join('') || '<tr><td colspan="4" class="px-4 py-6 text-center text-muted">Aucune entrée.</td></tr>');
  $$('.btn-fx-tts').forEach(b => on(b, 'click', () => speakText(b.dataset.fxtts)));
}

export function renderTemplates() {
  setHTML('ref-panel-tpl', EMAIL_TEMPLATES.map(t => `<div class="bg-surface border border-hairline rounded-xl p-4 card-paper space-y-2.5 text-xs"><h3 class="font-serif text-lg font-medium">${escHtml(t.title)}</h3><p class="p-2.5 rounded border border-burgundy/25 bg-burgundy-pale/30 italic text-muted"><strong>À éviter (B1) :</strong> ${escHtml(t.bad)}</p><p class="p-2.5 rounded border border-oxford/30 bg-oxford-pale/30 font-serif text-sm"><strong>Cabinet C1 :</strong> ${escHtml(t.c1)}</p><div class="flex gap-2"><button type="button" data-tcpy="${escHtml(t.c1)}" class="px-2.5 py-1 rounded border border-hairline hover:border-oxford">Copier</button><button type="button" data-ttts="${escHtml(t.c1)}" class="px-2.5 py-1 rounded border border-oxford text-oxford">Écouter</button></div></div>`).join(''));
  $$('[data-tcpy]').forEach(b => on(b, 'click', () => copyText(b.dataset.tcpy)));
  $$('[data-ttts]').forEach(b => on(b, 'click', () => speakText(b.dataset.ttts)));
}
