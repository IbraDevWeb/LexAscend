import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TASKS,taskFor,freshAdaptive,normalizeAdaptive,recordAttempt,itemStatus,reviewCounts,skillSummary,recommendedLevel,planSession,currentStep,finishStep,skipStep,abandonSession,isComplete,isFinished } from '../src/services/adaptive-engine.js';
import { normalizeProfile } from '../src/state/profile.js';
const day='2026-12-28', tomorrow='2026-12-29';
const objective=score=>({type:'objective',score});
test('Corpus, première séance équilibrée et budget respecté',()=>{
 const s=freshAdaptive(),p=planSession(s,{},day);
 assert.equal(TASKS.length,735);
 assert.equal(new Set(TASKS.map(t=>t.key)).size,TASKS.length);
 assert.equal(new Set(p.steps.map(x=>taskFor(x.key).skill)).size,6);
 assert.ok(p.steps.reduce((n,x)=>n+taskFor(x.key).minutes,0)<=20);
 assert.equal(planSession(s,{},tomorrow).id,p.id);
});
test('Bilan initial couvre quatre activités objectives sans inférer de niveau',()=>{
 const s=freshAdaptive(),p=planSession(s,{},day,'diagnostic');
 assert.equal(p.steps.length,4);assert.deepEqual(p.steps.map(x=>taskFor(x.key).skill).sort(),['grammar','listening','reading','vocabulary']);
 assert.equal(skillSummary(s,'writing').score,null);
});
test('Une erreur n’est pas écrasée par une réponse répétée le même jour',()=>{
 const s=freshAdaptive();assert.ok(recordAttempt(s,'qcm:q1',objective(0),day));assert.equal(recordAttempt(s,'qcm:q1',objective(100),day),false);
 assert.equal(skillSummary(s,'vocabulary').score,0); assert.equal(itemStatus(s,'qcm:q1').due,tomorrow);
 assert.ok(recordAttempt(s,'qcm:q1',objective(100),tomorrow));assert.equal(itemStatus(s,'qcm:q1').due,'2027-01-01');
});
test('Espacement croissant et retour d’erreur à J+1',()=>{
 const s=freshAdaptive();recordAttempt(s,'qcm:q1',objective(100),day);recordAttempt(s,'qcm:q1',objective(100),'2026-12-31');
 assert.equal(itemStatus(s,'qcm:q1').due,'2027-01-07');
 recordAttempt(s,'qcm:q1',objective(0),'2027-01-07');assert.equal(itemStatus(s,'qcm:q1').due,'2027-01-08');
});
test('Priorité à une erreur due et calendrier SM-2 partagé',()=>{
 const s=freshAdaptive();s.settings.focus='vocabulary';recordAttempt(s,'qcm:q1',objective(0),day);
 const p=planSession(s,{},tomorrow);assert.equal(p.steps[0].key,'qcm:q1');assert.equal(p.steps[0].reason,'error');
 const f=freshAdaptive();recordAttempt(f,'flash:f1',{type:'self',rating:'master'},day);
 assert.equal(reviewCounts(f,{fcSM2:{f1:{due:tomorrow}}},tomorrow).due,1);
});
test('Réglages et adaptation de palier à partir de trois items différents',()=>{
 const s=freshAdaptive();s.settings.level='B1';const q=TASKS.filter(x=>x.skill==='vocabulary'&&x.level==='B1').slice(0,3);
 q.slice(0,2).forEach(t=>recordAttempt(s,t.key,objective(100),day));assert.equal(recommendedLevel(s,'vocabulary'),'B1');
 recordAttempt(s,q[2].key,objective(100),day);assert.equal(recommendedLevel(s,'vocabulary'),'B2');
 TASKS.filter(x=>x.skill==='vocabulary'&&x.level==='B2').slice(0,3).forEach(t=>recordAttempt(s,t.key,objective(100),tomorrow));assert.equal(recommendedLevel(s,'vocabulary'),'C1');
 const f=freshAdaptive();q.forEach(t=>recordAttempt(f,t.key,objective(0),day));assert.equal(recommendedLevel(f,'vocabulary'),'A2');
});
test('Pas de validation manuelle, résultats invalides et mauvaise étape refusés',()=>{
 const s=freshAdaptive();s.settings.focus='grammar';const p=planSession(s,{},day);const first=currentStep(p);
 assert.equal(finishStep(s,'bad',first.key,objective(100),day),false);
 assert.equal(finishStep(s,p.id,p.steps[1].key,objective(100),day),false);
 assert.equal(finishStep(s,p.id,first.key,{type:'practice'},day),false);
 assert.equal(finishStep(s,p.id,first.key,objective(45),day),false);
 assert.ok(finishStep(s,p.id,first.key,objective(0),day));assert.equal(s.attempts.length,1);
 assert.equal(finishStep(s,p.id,first.key,objective(100),day),false);assert.equal(first.result.score,0);
});
test('Une étape passée ne constitue jamais une séance complète ; reprise et historique',()=>{
 const s=freshAdaptive();s.settings.focus='grammar';s.settings.minutes=10;const p=planSession(s,{},day);
 assert.ok(skipStep(s,p.id,currentStep(p).key));
 while(currentStep(p))assert.ok(finishStep(s,p.id,currentStep(p).key,objective(100),day));
 assert.ok(isFinished(p));assert.equal(isComplete(p),false);assert.equal(s.history.length,1);
 const r=normalizeAdaptive(JSON.parse(JSON.stringify(s)));assert.equal(r.session.id,p.id);assert.equal(r.history.length,1);assert.equal(r.attempts.length,p.steps.length-1);
});
test('Productions, auto-évaluations et IA restent séparées des scores objectifs',()=>{
 const s=freshAdaptive();recordAttempt(s,'speaking:s1',{type:'practice'},day);recordAttempt(s,'writing:u1',{type:'ai',score:85},day);recordAttempt(s,'flash:f1',{type:'self',rating:'master'},day);
 assert.equal(skillSummary(s,'speaking').score,null);assert.equal(skillSummary(s,'writing').aiScore,85);assert.equal(skillSummary(s,'writing').score,null);assert.equal(skillSummary(s,'vocabulary').self,1);
 assert.equal(recordAttempt(s,'speaking:s2',objective(100),day),false);
});
test('Migration, abandon, normalisation et aucune production brute enregistrée',()=>{
 const old=normalizeProfile({uid:'test',xp:85});assert.equal(old.xp,85);assert.deepEqual(old.adaptive,freshAdaptive());
 const s=old.adaptive;planSession(s,{},day);assert.ok(abandonSession(s));assert.equal(s.history.length,1);assert.equal(isComplete(s.session),false);
 const restored=normalizeAdaptive({attempts:[{key:'writing:u1',day,result:{type:'practice',text:'PRIVATE'}},{key:'invalid',day,result:objective(100)}],settings:{minutes:99,focus:'bad',level:'C9'}});
 assert.equal(restored.attempts.length,1);assert.equal(restored.settings.minutes,20);assert.equal(JSON.stringify(restored).includes('PRIVATE'),false);
});

test('Le palier A2 dispose de tâches de vocabulaire et de dictée réellement étiquetées',()=>{
 for(const focus of ['vocabulary','listening']){
  const s=freshAdaptive();s.settings.level='A2';s.settings.focus=focus;s.settings.minutes=10;
  const p=planSession(s,{},day);
  assert.equal(taskFor(p.steps[0].key).level,'A2');
 }
});
