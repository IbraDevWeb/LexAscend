import {immersionTexts} from './immersion.js';
// Fixed texts actually offered by LexAscend's listening controls. No generated,
// uploaded or user-specific content belongs here. Keep this catalogue in sync
// with audio buttons; identical text is rendered once per voice.
import {COURSES} from './academy.js';
import {ARTICLES,COMMERCIAL_AWARENESS} from './culture.js';
import {MOOCS} from './moocs.js';
import {DICTATIONS} from './dictations.js';
import {A2_DICTATIONS} from './adaptive.js';
import {FLASHCARDS} from './flashcards.js';
import {FOUNDATIONS} from './foundations.js';
import {ADVANCED_REDLINES,UPGRADES,BLUF_TASKS,MATCH_SETS} from './exercises.js';
import {LEGAL_DICT,GRAMMAR_RULES,EMAIL_TEMPLATES,FR_UK_US_MAP,isMetaNote} from './reference.js';
import {PARTNER_DEALS,NEGO_CASES} from './roleplay.js';
import {SHADOWING} from './conversation.js';
import {FORMS} from './assessment.js';
import {speechTexts} from './oral-lab.js';
import {ENGLISH_LESSONS,LEGACY_ENGLISH_LESSONS} from './english.js';
import {normalizeAudioText,plainArticle,moocPodcastText,cardPodcastText,commercialPodcastText,partnerPrompts,CHAT_WELCOME,VOICE_PREVIEW} from './audio-text.js';
export function fixedAudioCatalog(){
 const rows=new Map();
 const add=(category,text)=>{const key=normalizeAudioText(text);if(!key)return;if(!rows.has(key))rows.set(key,new Set());rows.get(key).add(category);};
 for(const d of [...DICTATIONS,...A2_DICTATIONS])add('dictations',d.text);
 for(const text of immersionTexts())add('immersion',text);
 for(const text of Object.values(speechTexts()))add('oral',text);
 for(const l of LEGACY_ENGLISH_LESSONS){for(const rule of l.rules)add('anglais A2–C1',rule.example);for(const q of l.items)if(q.type==='dictation')add('anglais A2–C1',q.answers[0]);}
 for(const c of FLASHCARDS){add('vocabulaire',c.en);add('podcast vocabulaire',cardPodcastText(c));}
 for(const f of FOUNDATIONS)add('socle',f.ex);
 for(const r of ADVANCED_REDLINES)add('entraînement',r.revised);
 for(const r of UPGRADES)add('entraînement',r.c1);
 for(const r of BLUF_TASKS)add('entraînement',r.modelC1);
 for(const set of MATCH_SETS)for(const [en] of set.pairs)add('entraînement',en);
 for(const rule of GRAMMAR_RULES)add('mémento',rule.ex);
 for(const [,en] of LEGAL_DICT)add('dictionnaire',en);
 for(const [,uk,us] of FR_UK_US_MAP){if(!isMetaNote(uk))add('dictionnaire',uk);if(!isMetaNote(us))add('dictionnaire',us);}
 for(const t of EMAIL_TEMPLATES)add('modèles',t.c1);
 for(const d of PARTNER_DEALS)for(const p of partnerPrompts(d))add('entretien',p);
 for(const c of NEGO_CASES)for(const p of c.phrases)add('négociation',p);
 for(const items of Object.values(SHADOWING))for(const s of items)add('shadowing',s.raw);
 for(const f of FORMS)for(const b of f.listening)add('évaluation C1',b.text);
 for(const a of ARTICLES){add('essais',plainArticle(a.body));for(const m of a.body.matchAll(/\[\[([^|\]]+)\|[^\]]+\]\]/g))add('essais',m[1]);}
 for(const m of MOOCS)for(const l of m.lessons||[])add('podcasts MOOCs',moocPodcastText(m,l));
 for(const c of COMMERCIAL_AWARENESS)add('podcasts économie',commercialPodcastText(c));
 for(const c of COURSES)for(const l of c.chapters){add('académie',l.paragraphs.join('\n\n'));for(const t of l.terms)add('académie',t.en);}
 add('aperçu voix',VOICE_PREVIEW);add('conversation',CHAT_WELCOME);
 // Append rather than reorder the published catalogue. Podcasts have a title
 // prefix, so their segment boundaries need not match the direct lesson reader.
 for(const m of MOOCS)for(const l of m.lessons||[])add('écoute MOOCs',l.body);
 const legacyIds=new Set(LEGACY_ENGLISH_LESSONS.map(l=>l.id));
 for(const l of ENGLISH_LESSONS.filter(l=>l.audio&&!legacyIds.has(l.id))){
  for(const rule of l.rules)add('anglais A2–C1',rule.example);
  for(const q of l.items)if(q.type==='dictation')add('anglais A2–C1',q.answers[0]);
 }
 return [...rows].map(([text,categories])=>({text,categories:[...categories]}));
}
