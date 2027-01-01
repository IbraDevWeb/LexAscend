import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TASKS,dayKey,freshAdaptive,recordAttempt,previewSession,previewTargetedSession,planTargetedSession,normalizeAdaptive,abandonSession,taskFor} from '../src/services/adaptive-engine.js';
import {personalizationReport,conceptForTask,normalizePersonalization} from '../src/services/personalization.js';
import {describePlan} from '../src/services/daily-route.js';
const day='2027-01-01',concept='lesson:b1-perfect';
const items=TASKS.filter(t=>conceptForTask(t)===concept).map(t=>t.key);
const result=score=>({type:'objective',score});
const report=s=>personalizationReport(s,TASKS,day);
const group=s=>report(s).groups.find(x=>x.id===concept);
function seed(){const s=freshAdaptive();recordAttempt(s,items[0],result(0),'2026-12-29');recordAttempt(s,items[1],result(0),'2026-12-30');return s;}
test('Une première erreur n’est pas une difficulté récurrente ; échec répété ou distinct',()=>{
 const s=freshAdaptive();assert.equal(report(s).objective,0);
 assert.ok(recordAttempt(s,items[0],result(0),'2026-12-29'));assert.equal(group(s).status,'signal');
 assert.equal(recordAttempt(s,items[0],result(100),'2026-12-29'),false);assert.equal(group(s).status,'signal');
 recordAttempt(s,items[0],result(0),'2026-12-30');assert.equal(group(s).status,'priority');assert.equal(group(s).repeated,1);
 assert.equal(group(seed()).open,2);assert.equal(group(seed()).status,'priority');
});
test('Fenêtre de 90 jours, données non objectives et doublons exclus',()=>{
 const s=freshAdaptive();recordAttempt(s,items[0],result(0),'2026-10-03');recordAttempt(s,items[1],result(0),'2027-01-02');
 recordAttempt(s,items[2],result(0),'2026-10-04');s.attempts.push({...s.attempts.find(a=>a.key===items[2])});
 recordAttempt(s,TASKS.find(t=>t.kind==='english-writing').key,{type:'practice'},day);
 recordAttempt(s,TASKS.find(t=>t.kind==='academy').key,{type:'knowledge',score:0,selected:1},day);
 recordAttempt(s,TASKS.find(t=>t.kind==='flash').key,{type:'self',rating:'again'},day);
 recordAttempt(s,TASKS.find(t=>t.kind==='writing').key,{type:'ai',score:0},day);
 assert.equal(report(s).objective,1);assert.equal(group(s).status,'signal');
});
test('Amélioration : correction de tous les échecs et réinvestissement distinct réellement ultérieur',()=>{
 const s=seed();recordAttempt(s,items[0],result(100),day);assert.equal(group(s).status,'signal');
 recordAttempt(s,items[1],result(100),day);assert.equal(group(s).status,'recovery');
 recordAttempt(s,items[2],result(100),day);assert.equal(group(s).status,'improved');
 const r=freshAdaptive();recordAttempt(r,items[0],result(0),'2026-12-30');recordAttempt(r,items[1],result(100),'2026-12-30');recordAttempt(r,items[0],result(100),day);assert.equal(group(r).status,'recovery');
});
test('Séance quotidienne : exercice différent, priorités et budget, préférence facultative',()=>{
 const s=seed(),before=structuredClone(s),p=previewSession(s,{},day,'daily',{watchDesks:[]});
 assert.deepEqual(s,before);assert.equal(p.steps[0].reason,'error');
 const transfer=p.steps.filter(x=>x.reason==='transfer');assert.equal(transfer.length,1);assert.ok(items.slice(2).includes(transfer[0].key));
 assert.equal(describePlan(p).transfers,1);assert.ok(describePlan(p).minutes<=s.settings.minutes);
 assert.equal(previewSession(s,{personalization:{enabled:false}},day).steps.some(x=>x.reason==='transfer'),false);
 s.settings.focus='listening';assert.equal(previewSession(s,{},day).steps.some(x=>x.reason==='transfer'),false);
 s.settings.focus='balanced';s.settings.level='A2';assert.equal(previewSession(s,{},day).steps.some(x=>x.reason==='transfer'),false);
 assert.equal(previewSession(s,{},day,'diagnostic').steps.some(x=>x.reason==='transfer'),false);
});
test('Révision ciblée : aperçu identique, exclusivement la notion, sans écraser une séance active',()=>{
 const s=seed(),before=structuredClone(s),p=previewTargetedSession(s,concept,{},day);
 assert.deepEqual(s,before);assert.equal(p.mode,'personalized');assert.equal(p.concept,concept);
 assert.ok(p.steps.every(x=>conceptForTask(taskFor(x.key))===concept));assert.ok(describePlan(p).minutes<=10);
 assert.ok(p.steps.some(x=>x.reason==='transfer'));assert.equal(p.steps[0].reason,'error');
 const session=planTargetedSession(s,concept,{},day);assert.deepEqual(session.steps,p.steps);assert.deepEqual(s.settings,before.settings);
 assert.equal(previewTargetedSession(s,concept,{},day),null);assert.equal(planTargetedSession(s,'other',{},day).id,session.id);
 assert.deepEqual(normalizeAdaptive(s).session,session);
 const invalid=structuredClone(s);invalid.session.concept='lesson:a2-articles';assert.equal(normalizeAdaptive(invalid).session,null);
});
test('Ne propose pas de répétition immédiate ni avant échéance ; regroupement oral par famille et palier',()=>{
 const s=seed();recordAttempt(s,items[0],result(100),day);recordAttempt(s,items[1],result(100),day);
 const p=previewTargetedSession(s,concept,{},day);assert.ok(p.steps.every(x=>!items.slice(0,2).includes(x.key)));
 const oral=TASKS.find(t=>t.kind==='oral-pair');assert.equal(conceptForTask(oral),'oral:oral-pair:'+oral.level);
 assert.equal(conceptForTask(TASKS.find(t=>t.kind==='oral-shadow')),null);
 assert.deepEqual(normalizePersonalization({enabled:false}),{enabled:false});assert.deepEqual(normalizePersonalization(null),{enabled:true});
});
