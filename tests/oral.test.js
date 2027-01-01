import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {ORAL_LEVELS,ORAL_ACCENTS,PHONETICS,PHONEMES,MINIMAL_PAIRS,LISTENINGS,PODCASTS,SHADOW_PHRASES,DIALOGUES,ORAL_TASKS,oralItemFor,oralTaskForId,speechTexts} from '../src/data/oral-lab.js';
import {selectRegionalVoice,evaluateOral,validOralResult,normalizeOralAnswer,oralSummary} from '../src/services/oral-learning.js';
import {TASKS,freshAdaptive,recordAttempt,normalizeAdaptive,itemStatus,taskFor,recommendedLevel,planSession} from '../src/services/adaptive-engine.js';
import {periodReport} from '../src/services/unified-curriculum.js';
const day='2026-12-29';
const answers=item=>item.questions.map(q=>q.type==='choice'?q.correct:q.answers[0]);
test('Laboratoire : corpus complet, activités uniques et niveaux cohérents',()=>{
 assert.equal(PHONEMES.length,44);assert.equal(new Set(PHONEMES.map(p=>p.id)).size,44);
 assert.equal(ORAL_ACCENTS.length,5);assert.equal(PHONETICS.length,12);
 assert.deepEqual([MINIMAL_PAIRS.length,LISTENINGS.length,PODCASTS.length,SHADOW_PHRASES.length,DIALOGUES.length],[16,8,8,16,8]);
 assert.equal(ORAL_TASKS.length,72);assert.equal(TASKS.length,957);
 assert.equal(new Set(TASKS.map(t=>t.key)).size,TASKS.length);
 for(const level of ORAL_LEVELS){assert.equal(PHONETICS.filter(l=>l.level===level).length,3);assert.equal(LISTENINGS.filter(x=>x.level===level).length,2);assert.equal(PODCASTS.filter(x=>x.level===level).length,2);assert.equal(DIALOGUES.filter(x=>x.level===level).length,2);}
 for(const t of ORAL_TASKS){const item=oralItemFor(t);assert.ok(item);assert.equal(t.level,item.level);assert.equal(oralTaskForId(t.kind,t.oralId,t.turn),t);if(item.parts){assert.ok(item.parts.every(Boolean));assert.deepEqual(evaluateOral(item,answers(item),{heard:true}).result,{type:'objective',score:100});}else if(t.kind==='oral-dialogue'){assert.ok(item.turns[t.turn].prompt&&item.turns[t.turn].model);}}
});
test('Studio : 145 extraits, sept banques locales, index exhaustif et segments non superposés',()=>{
 const index=JSON.parse(readFileSync(new URL('../src/data/oral-audio-index.json',import.meta.url)));
 assert.deepEqual(Object.keys(index).sort(),Object.keys(speechTexts()).sort());assert.equal(Object.keys(index).length,145);
 const groups=new Map();
 for(const x of Object.values(index)){assert.match(x.bank,/^studio-0[1-7]\.mp3$/);assert.ok(x.start>=0&&x.duration>0.3);assert.ok(statSync(new URL('../public/media/oral/'+x.bank,import.meta.url)).size>1000);groups.set(x.bank,[...(groups.get(x.bank)||[]),x]);}
 assert.equal(groups.size,7);
 for(const items of groups.values()){items.sort((a,b)=>a.start-b.start);for(let i=1;i<items.length;i++)assert.ok(items[i].start>=items[i-1].start+items[i-1].duration-.002);}
});
test('Voix régionales : pas de substitution silencieuse, priorité au moteur local',()=>{
 const us={name:'US',lang:'en-US',localService:true},gb={name:'London',lang:'en-GB',localService:true},sc={name:'Scottish',lang:'en-GB',localService:true},au={name:'Australian',lang:'en-AU',localService:false},ie={name:'Irish',lang:'en_IE',localService:true};
 const voices=[us,gb,sc,au,ie,{name:'network',lang:'en-GB',default:true}];
 assert.equal(selectRegionalVoice(voices,'GB'),gb);assert.equal(selectRegionalVoice(voices,'SCT'),sc);assert.equal(selectRegionalVoice(voices,'US'),us);assert.equal(selectRegionalVoice(voices,'AU'),au);assert.equal(selectRegionalVoice(voices,'IE'),ie);
 assert.equal(selectRegionalVoice([us,gb],'SCT'),null);assert.equal(selectRegionalVoice([us],'IE'),null);assert.equal(selectRegionalVoice([sc],'GB'),null);
});
test('Écoute : lecture complète obligatoire, correction de réponses et transcription non notée',()=>{
 const item=LISTENINGS[0],a=answers(item);
 assert.equal(evaluateOral(item,a),null);assert.equal(evaluateOral(item,[a[0]],{heard:true}),null);assert.equal(evaluateOral(item,[9,'10:15'],{heard:true}),null);
 assert.deepEqual(evaluateOral(item,[a[0],'  Ten fifteen.  '],{heard:true}).result,{type:'objective',score:100});
 assert.equal(evaluateOral(item,[a[0],'9:00'],{heard:true}).result.score,50);
 assert.deepEqual(evaluateOral(item,a,{heard:true,assisted:true}).result,{type:'practice'});
 assert.equal(normalizeOralAnswer(' It’s  well-known. '),'its well known');
});
test('Historique : résultats d’écoute discrets, voix non notée, révisions et bilans',()=>{
 const a=freshAdaptive(),t=oralTaskForId('oral-listen','station'),s=ORAL_TASKS.find(t=>t.kind==='oral-shadow');
 assert.equal(validOralResult(t,{type:'objective',score:101}),false);assert.equal(validOralResult(t,{type:'objective',score:75}),false);
 assert.equal(recordAttempt(a,s.key,{type:'objective',score:100},day),false);
 assert.ok(recordAttempt(a,t.key,{type:'objective',score:50,rawAudio:'secret'},day));assert.equal(recordAttempt(a,t.key,{type:'objective',score:100},day),false);
 assert.ok(recordAttempt(a,s.key,{type:'practice',rawAudio:'secret'},day));assert.equal(itemStatus(a,t.key).due,'2026-12-30');
 assert.equal(itemStatus(a,s.key).due,'2027-01-01');assert.ok(!JSON.stringify(normalizeAdaptive(a)).includes('secret'));
 assert.equal(oralSummary(a).observed,2);assert.equal(oralSummary(a).objective,1);assert.equal(oralSummary(a).accuracy,50);assert.equal(oralSummary(a).practice,1);
 assert.equal(periodReport(a,day,7,taskFor).domains.oral,2);
});
test('Parcours : activités orales mixtes, budget, diagnostic inchangé et paires sans promotion',()=>{
 for(const level of ORAL_LEVELS){const a=freshAdaptive();a.settings={level,goal:'C1',minutes:30,focus:'balanced'};const tasks=planSession(a,{},day,'daily',{watchDesks:[]}).steps.map(s=>taskFor(s.key));assert.ok(tasks.some(t=>t.domain==='oral'&&t.skill==='listening'&&t.level===level));assert.ok(tasks.some(t=>t.domain==='oral'&&t.skill==='speaking'&&t.level===level));assert.ok(tasks.reduce((n,t)=>n+t.minutes,0)<=30);}
 const a=freshAdaptive();a.settings.level='A2';for(const t of ORAL_TASKS.filter(t=>t.kind==='oral-pair'&&t.level==='A2'))recordAttempt(a,t.key,{type:'objective',score:100},day);assert.equal(recommendedLevel(a,'listening'),'A2');
 const d=planSession(freshAdaptive(),{},day,'diagnostic');assert.ok(d.steps.every(s=>taskFor(s.key).domain!=='oral'));
});
