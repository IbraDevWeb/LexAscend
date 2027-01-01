import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freshAdaptive,normalizeAdaptive,previewSession,planSession,taskFor,recordAttempt,reviewSchedule,finishStep,skipStep,abandonSession} from '../src/services/adaptive-engine.js';
import {describePlan,completedToday,weekRoute,sessionOutcome} from '../src/services/daily-route.js';
const day='2026-12-29', yesterday='2026-12-28', options={watchDesks:['cases']};
test('Prévision sans mutation : lancement identique pour chaque durée, palier et priorité',()=>{
 for(const minutes of [10,20,30,45])for(const level of ['A2','B1','B2','C1'])for(const focus of ['balanced','grammar']){
  const s=freshAdaptive();Object.assign(s.settings,{minutes,level,focus});const before=structuredClone(s);
  const p=previewSession(s,{},day,'daily',options);assert.deepEqual(s,before);
  assert.deepEqual(previewSession(s,{},day,'daily',options),p);
  const d=describePlan(p);assert.ok(d.minutes<=minutes);assert.ok(d.rows.every(x=>x.title&&x.goal&&x.reason));
  assert.deepEqual(planSession(s,{},day,'daily',options).steps,p.steps);
 }
});
test('Une erreur réellement due ouvre la séance, sans répétition avant échéance ni veille indisponible',()=>{
 const s=freshAdaptive();recordAttempt(s,'qcm:q1',{type:'objective',score:0},yesterday);recordAttempt(s,'qcm:q2',{type:'objective',score:100},yesterday);
 const p=previewSession(s,{},day,'daily',{watchDesks:[]});
 assert.equal(p.steps[0].key,'qcm:q1');assert.equal(p.steps[0].reason,'error');
 assert.ok(!p.steps.some(x=>x.key==='qcm:q2'||taskFor(x.key).kind==='watch'));
 recordAttempt(s,'qcm:q1',{type:'objective',score:100},day);
 assert.ok(!reviewSchedule(s,{},day).some(x=>x.key==='qcm:q1'&&x.eligible));
 assert.ok(!previewSession(s,{},day).steps.some(x=>x.key==='qcm:q1'));
});
test('Calendrier issu des observations, clôture au jour réel, abandon non validant',()=>{
 const s=freshAdaptive();s.settings.focus='grammar';s.settings.minutes=10;
 const p=planSession(s,{},yesterday);for(const step of p.steps)assert.ok(finishStep(s,p.id,step.key,{type:'objective',score:100},day));
 assert.ok(completedToday(s,day));assert.ok(!completedToday(s,yesterday));assert.equal(normalizeAdaptive(s).history[0].closedDay,day);
 const week=weekRoute(s,{},day);assert.equal(week[1].attempts,p.steps.length);assert.equal(week[0].attempts,0);assert.ok(week[1].complete);assert.ok(week.slice(2).every(d=>d.attempts===0&&!d.complete));
 const outcome=sessionOutcome(p,s,{},day);assert.equal(outcome.objective.score,100);assert.equal(outcome.knowledge.score,null);assert.ok(outcome.next>day);
 const p2=planSession(s,{},'2026-12-30');assert.ok(skipStep(s,p2.id,p2.steps[0].key,'2026-12-30'));assert.ok(abandonSession(s,'2026-12-30'));assert.ok(!completedToday(s,'2026-12-30'));
});
