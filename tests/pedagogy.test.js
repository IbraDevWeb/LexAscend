import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TASKS,taskFor,freshAdaptive,normalizeAdaptive,recordAttempt,planRemediation,planSession,currentStep,finishStep,isComplete} from '../src/services/adaptive-engine.js';
import {TOPICS,TRANSFER_TASKS,topicForTask,READING_FEEDBACK} from '../src/data/pedagogy.js';
import {learningReport,observedErrors,compareMatched,reportCSV,feedbackDetails} from '../src/services/learning-analytics.js';
import {RUBRIC,WRITING_CASES,validateDraft,changedDraft,normalizeWritingRating,freshPedagogy,normalizePedagogy,recordFirstRating,recordRevisionRating,writingSummary,totalScore} from '../src/services/writing-lab.js';
import {normalizeProfile} from '../src/state/profile.js';
const day='2026-12-28',pday='2026-12-20';
const obj=score=>({type:'objective',score});
const add=(s,key,score,date=day)=>assert.ok(recordAttempt(s,key,obj(score),date));
test('15 notions, 24 nouveaux transferts, corrigés uniques et catalogue classé',()=>{
 assert.equal(Object.keys(TOPICS).length,15);assert.equal(TRANSFER_TASKS.length,24);
 assert.equal(TASKS.length,957);assert.equal(new Set(TASKS.map(x=>x.key)).size,TASKS.length);
 for(const t of TASKS.filter(t=>!t.domain))assert.ok(TOPICS[topicForTask(t)]);
 for(const t of TASKS.filter(t=>t.domain))assert.equal(topicForTask(t),null);
 for(const t of TRANSFER_TASKS){assert.equal(t.opts.length,3);assert.equal(new Set(t.opts).size,3);assert.ok(t.opts[t.a]&&t.explanation&&TOPICS[t.topic]);}
});
test('Le choix incorrect est conservé sans accepter un score contradictoire ni écraser la première preuve',()=>{
 const s=freshAdaptive();const t=taskFor('qcm:q1');
 assert.equal(recordAttempt(s,t.key,{type:'objective',score:100,selected:0},day),false);
 assert.ok(recordAttempt(s,t.key,{type:'objective',score:0,selected:0},day));
 assert.equal(recordAttempt(s,t.key,{type:'objective',score:100,selected:t.a},day),false);
 assert.equal(normalizeAdaptive(s).attempts[0].result.selected,0);
 const old=freshAdaptive();add(old,t.key,100);assert.deepEqual(normalizeAdaptive(old).attempts[0].result,obj(100));
 assert.equal(feedbackDetails(t.key,0).chosen,t.opts[0]);assert.equal(feedbackDetails(t.key,0).correct,t.opts[t.a]);
});
test('Bilan vide : distinction de l’inconnu, du zéro, et données exclues hors période',()=>{
 const s=freshAdaptive();let r=learningReport({adaptive:s},7,day);assert.equal(r.total.score,null);assert.equal(r.comparison.delta,null);assert.equal(r.total.available,957);
 add(s,'qcm:q1',0);add(s,'qcm:q2',100,pday);add(s,'qcm:q3',100,'2026-12-29');
 r=learningReport({adaptive:s},7,day);assert.equal(r.total.score,0);assert.equal(r.total.objectiveCount,1);assert.equal(r.activeDays,1);assert.equal(r.weeks[0].n,1);
});
test('Score descriptif : derniers items distincts ; aucune confusion entre IA, auto-évaluation et participation',()=>{
 const s=freshAdaptive();add(s,'qcm:q1',0,'2026-12-23');add(s,'qcm:q1',100);add(s,'qcm:q2',0);
 recordAttempt(s,'writing:u1',{type:'ai',score:95},day);recordAttempt(s,'flash:f1',{type:'self',rating:'master'},day);recordAttempt(s,'speaking:s1',{type:'practice'},day);
 const r=learningReport({adaptive:s},7,day);assert.equal(r.total.score,50);assert.equal(r.total.objectiveCount,2);assert.equal(r.total.aiScore,95);assert.equal(r.total.selfCount,1);assert.equal(r.total.practiceCount,1);
 assert.equal(r.skills.find(x=>x.id==='writing').score,null);
});
test('Variation sur mêmes items : trois paires minimum, aucun mélange de tâches',()=>{
 const s=freshAdaptive();for(const id of ['q1','q2','q3'])add(s,'qcm:'+id,0,pday);
 add(s,'qcm:q1',100);add(s,'qcm:q2',100);assert.equal(learningReport({adaptive:s},7,day).comparison.delta,null);
 add(s,'qcm:q3',0);add(s,'qcm:q4',100);
 const c=learningReport({adaptive:s},7,day).comparison;assert.equal(c.matched,3);assert.equal(c.delta,67);assert.equal(c.before,0);assert.equal(c.now,67);
 assert.deepEqual(compareMatched([{key:'qcm:q1',result:obj(100)}],[{key:'qcm:q2',result:obj(0)}]),{matched:0,delta:null,before:null,now:null});
});
test('Lacunes : récurrence, consolidation après deux réussites séparées, réouverture après un nouvel échec',()=>{
 const s=freshAdaptive();add(s,'qcm:q1',0,'2026-12-20');add(s,'qcm:q1',0,'2026-12-21');assert.equal(observedErrors(s,day)[0].recurring,true);
 add(s,'qcm:q1',100,'2026-12-22');assert.equal(observedErrors(s,day)[0].status,'review');
 add(s,'qcm:q1',100,'2026-12-25');assert.equal(observedErrors(s,day)[0].status,'consolidated');
 add(s,'qcm:q1',0,day);assert.equal(observedErrors(s,day)[0].status,'open');
 assert.equal(observedErrors(s,day)[0].laterSuccesses,0);
});
test('Remédiation : notion unique, erreurs dues d’abord, transfert inédit, budget et reprise',()=>{
 const s=freshAdaptive();add(s,'qcm:q1',0,pday);
 const p=planRemediation(s,'falsefriends',{},day);
 assert.equal(p.mode,'remediation');assert.equal(p.topic,'falsefriends');assert.equal(p.steps[0].key,'qcm:q1');
 assert.ok(p.steps.some(x=>x.key.startsWith('transfer:')));
 assert.ok(p.steps.every(x=>topicForTask(taskFor(x.key))==='falsefriends'));
 assert.ok(p.steps.reduce((n,x)=>n+taskFor(x.key).minutes,0)<=10);
 assert.equal(planRemediation(s,'contracts',{},day).id,p.id);
 assert.equal(normalizeAdaptive(s).session.topic,'falsefriends');
});
test('La séance quotidienne préserve le corpus habituel ; un transfert déjà pratiqué peut revenir à échéance',()=>{
 const s=freshAdaptive();s.settings.focus='vocabulary';const p=planSession(s,{},day);assert.ok(p.steps.every(x=>!x.key.startsWith('transfer:')));
 const r=freshAdaptive();r.settings.focus='vocabulary';add(r,'transfer:tr13',0,pday);
 const q=planSession(r,{},day);assert.ok(q.steps.some(x=>x.key==='transfer:tr13'));
});
const draft='We shall circulate the revised draft following approval.';
const mock=(n=3)=>({criteria:Object.fromEntries(RUBRIC.map(c=>[c.key,{score:n,feedback:'Une observation concrète sur le texte.',evidence:'We shall circulate'}])),total:n*20,nextAction:'Clarifiez la condition avant de conclure.',revision:'Subject to approval, we shall circulate the revised draft.'});
test('Atelier rédaction : 12 reformulations et 6 emails, texte substantiel et véritable modification',()=>{
 assert.equal(WRITING_CASES.length,18);assert.ok(validateDraft(WRITING_CASES[0],draft));assert.equal(validateDraft(WRITING_CASES[0],'word word word word word word'),false);
 assert.equal(changedDraft(draft,draft.toUpperCase()+'   '),false);assert.equal(changedDraft(draft,'Subject to approval, we will circulate the revised draft.'),true);
 assert.equal(validateDraft(WRITING_CASES.find(x=>x.kind==='bluf'),draft),false);
});
test('Correction IA : preuve exacte et somme des critères vérifiée, omission explicite uniquement',()=>{
 const good=normalizeWritingRating(mock(),draft);assert.equal(good.total,60);
 const bad=mock();bad.criteria.meaning.evidence='not in the learner text';assert.equal(normalizeWritingRating(bad,draft),null);
 const wrong=mock();wrong.total=61;assert.equal(normalizeWritingRating(wrong,draft),null);
 const frac=mock();frac.criteria.accuracy.score=2.5;assert.equal(normalizeWritingRating(frac,draft),null);
 const omitted=mock();omitted.criteria.clarity.evidence=null;omitted.criteria.clarity.omission='Aucune prochaine action claire.';assert.ok(normalizeWritingRating(omitted,draft));
 omitted.criteria.clarity.score=4;omitted.total=65;assert.equal(normalizeWritingRating(omitted,draft),null);
});
test('Suivi rédaction : deux notes distinctes, aucune donnée brute dans le profil ou après migration',()=>{
 const state=freshPedagogy(),a=normalizeWritingRating(mock(3),draft),b=normalizeWritingRating(mock(4),draft);
 const id=recordFirstRating(state,'upgrade:u1',a,day);assert.ok(id);assert.ok(recordRevisionRating(state,id,b));assert.equal(recordRevisionRating(state,id,a),false);
 const sum=writingSummary(state,'2026-12-01',day);assert.equal(sum.count,1);assert.equal(sum.pairs,1);assert.equal(sum.delta,20);
 const raw=JSON.parse(JSON.stringify(state));raw.writingHistory[0].privateDraft=draft;const cleaned=normalizePedagogy(raw);
 assert.equal(JSON.stringify(cleaned).includes(draft),false);assert.equal(totalScore(cleaned.writingHistory[0].second),80);
 assert.deepEqual(normalizeProfile({xp:100}).pedagogy,freshPedagogy());
});
test('Export CSV : dates, échantillons, absence de note et grille IA distincte',()=>{
 const r=learningReport({adaptive:freshAdaptive()},30,day);
 const csv=reportCSV(r,writingSummary(freshPedagogy(),r.start,r.today));assert.ok(csv.startsWith('\uFEFF'));assert.match(csv,/Items comparables/);assert.match(csv,/notes IA formatives/);assert.match(csv,/Non|Score objectif/);
});

test('Les huit justifications de lecture citent un passage réellement présent dans le corpus',()=>{
 for(const t of TASKS.filter(x=>x.kind==='reading')){
   const body=t.body.replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g,'$1');
   assert.ok(READING_FEEDBACK[t.id]&&body.includes(t.evidence),t.id);
 }
});
