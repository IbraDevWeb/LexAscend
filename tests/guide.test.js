import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {GUIDE_QUESTIONS,GUIDE_CHAPTERS} from '../src/data/guide-content.js';
import {VIEWS} from '../src/config/settings.js';
import {GLYPHS,SCENES} from '../src/data/pixel-art.js';
import {GUIDE_VERSION,newGuide,normalizeGuide,normalizeGuideAnswers,placementReport,nextGuideQuestion,addGuideAnswer,normalizePlacementRecord,guideProgress,guideSetupSettings,applyGuideSetup} from '../src/services/guide.js';
import {createFreshProfile,normalizeProfile} from '../src/state/profile.js';
import {shouldOnboard,hasLearningActivity} from '../src/services/onboarding.js';
import {planSession,taskFor} from '../src/services/adaptive-engine.js';
const day='2026-12-31';
const answer=(q,correct=true)=>({id:q.id,choice:correct?q.correct:(q.correct+1)%q.choices.length});
const good=GUIDE_QUESTIONS.map(q=>answer(q));
const setup=(level='B2',minutes=20,focus='balanced',goal='C1')=>({...newGuide(),stage:'finish',level,minutes,focus,goal});
test('Guide covers each of the 18 existing sections exactly once, with concrete examples and local images',()=>{
 const sections=GUIDE_CHAPTERS.flatMap(c=>c.sections);
 assert.deepEqual(sections.map(s=>s.view).sort(),Object.keys(VIEWS).sort());
 assert.equal(sections.length,18);
 for(const c of GUIDE_CHAPTERS){
  assert(c.sections.some(s=>s.view===c.target));
  assert(SCENES[c.scene]);assert(existsSync(new URL('../public/'+c.image,import.meta.url)));
  assert(c.prompt&&c.lead&&c.imageAlt);
  for(const s of c.sections)assert(GLYPHS[s.glyph]&&s.description.length>20&&s.example.length>20,s.view);
 }
});
test('Placement has balanced grammar/vocabulary/reading items and valid unique correct choices',()=>{
 assert.equal(GUIDE_QUESTIONS.length,12);
 assert.equal(new Set(GUIDE_QUESTIONS.map(q=>q.id)).size,12);
 for(const level of ['A2','B1','B2','C1']){
  const qs=GUIDE_QUESTIONS.filter(q=>q.level===level);
  assert.deepEqual(qs.map(q=>q.skill).sort(),['grammar','reading','vocabulary']);
  for(const q of qs){assert(q.feedback.length>20);assert(q.choices[q.correct]);assert.equal(new Set(q.choices).size,q.choices.length);}
 }
});
test('Adaptive placement stops after a failed block and never diagnoses an unavailable lower level',()=>{
 for(const [passed,suggested] of [[0,'A2'],[1,'A2'],[2,'B1'],[3,'B2']]){
  const raw=GUIDE_QUESTIONS.map((q,i)=>answer(q,i<passed*3));
  const result=placementReport(raw);
  assert.equal(result.complete,true);assert.equal(result.suggested,suggested);
  assert.equal(result.answered,(passed+1)*3);
  assert.equal(nextGuideQuestion(raw),null);
 }
 const all=placementReport(good);
 assert.equal(all.complete,true);assert.equal(all.suggested,'C1');assert.equal(all.answered,12);
 const partial=placementReport(good.slice(0,5));assert.equal(partial.complete,false);assert.equal(partial.suggested,null);
 assert.equal(nextGuideQuestion(good.slice(0,5)).id,GUIDE_QUESTIONS[5].id);
});
test('Two correct responses are required in each tier; unknown counts as unanswered for the threshold',()=>{
 const answers=[answer(GUIDE_QUESTIONS[0]),answer(GUIDE_QUESTIONS[1]),{id:GUIDE_QUESTIONS[2].id,choice:-1}];
 assert.equal(placementReport(answers).complete,false);
 const fail=[answer(GUIDE_QUESTIONS[0]),...GUIDE_QUESTIONS.slice(1,3).map(q=>({id:q.id,choice:-1}))];
 assert.equal(placementReport(fail).complete,true);
 assert.equal(placementReport(fail).suggested,'A2');
 assert.equal(placementReport(fail).tiers[0].correct,1);
});
test('Placement answer order, duplicates, out-of-range values and forged extra items are rejected',()=>{
 assert.deepEqual(normalizeGuideAnswers([good[1],good[0]]),[]);
 assert.deepEqual(normalizeGuideAnswers([good[0],good[0],good[1]]),[good[0]]);
 assert.equal(addGuideAnswer([],good[1].id,0),null);
 assert.equal(addGuideAnswer([],good[0].id,3),null);
 assert.deepEqual(addGuideAnswer([],good[0].id,-1),[{id:good[0].id,choice:-1}]);
 const failed=GUIDE_QUESTIONS.slice(0,3).map(q=>answer(q,false));
 assert.equal(addGuideAnswer(failed,good[3].id,0),null);
 assert.equal(normalizeGuideAnswers([...failed,...good.slice(3)]).length,3);
});
test('A draft and its feedback survive a profile export/import without granting any assessment',()=>{
 const p=createFreshProfile();
 const draft={...newGuide(),stage:'placement',answers:good.slice(0,2),reviewing:true};
 p.onboarding={status:'pending',guide:draft};
 const reload=normalizeProfile(JSON.parse(JSON.stringify(p)));
 assert.deepEqual(reload.onboarding.guide,draft);
 assert.equal(shouldOnboard(reload),true);
 assert.equal(reload.xp,0);assert.equal(reload.credits,50);
 assert.deepEqual(reload.adaptive.attempts,[]);assert.deepEqual(reload.assessmentHistory,[]);
 const result=normalizePlacementRecord({version:GUIDE_VERSION,answers:good,chosen:'B2'});
 assert.equal(result.chosen,'B2');assert.equal(placementReport(result.answers).suggested,'C1');
 assert.equal(normalizePlacementRecord({version:GUIDE_VERSION,answers:good.slice(0,2),chosen:'C1'}),null);
 p.onboarding={status:'completed',guide:{...setup(),status:'completed'},placement:result};
 const saved=normalizeProfile(JSON.parse(JSON.stringify(p)));
 assert.deepEqual(saved.onboarding.placement,result);
 assert.equal(saved.onboarding.status,'completed');assert.equal(saved.assessmentHistory.length,0);
});
test('Normalization limits draft fields and recovers consistently from incomplete or corrupt state',()=>{
 assert.equal(normalizeGuide({version:99}),null);
 const normalized=normalizeGuide({...newGuide(),stage:'finish',level:'C2',minutes:100,focus:'__proto__',goal:'C2',chapter:999,choices:{route:'rewards',culture:'moocs'}});
 assert.equal(normalized.stage,'start');assert.equal(normalized.level,null);assert.equal(normalized.minutes,20);assert.equal(normalized.focus,'balanced');
 assert.equal(normalized.goal,'C1');assert.equal(normalized.chapter,3);assert.deepEqual(normalized.choices,{culture:'moocs'});
 const result=normalizeGuide({...newGuide(),stage:'placement',answers:good,reviewing:false});
 assert.equal(result.stage,'result');assert.equal(result.level,'C1');
 assert.equal(normalizeGuide({...newGuide(),stage:'result',answers:good.slice(0,2)}).stage,'placement');
 assert.equal(guideSetupSettings(newGuide('tour')),null);
});
test('Existing activity in academic lessons, culture, simulation or document notes prevents first-run setup',()=>{
 const p=createFreshProfile();
 for(const patch of [{english:{lessons:{x:{}}}},{academy:{courses:{x:{}}}},{simulations:{dossiers:{x:{}}}},{documentLibrary:{entries:{x:{}}}}]){
  assert.equal(hasLearningActivity({...p,...patch}),true);
  assert.equal(shouldOnboard({...p,...patch}),false);
 }
});
test('The guide sets a real session without granting XP or fabricating learning evidence',()=>{
 const p=createFreshProfile();
 const draft=setup('A2',10,'grammar','B2');
 assert.deepEqual(guideSetupSettings(draft),{level:'A2',minutes:10,focus:'grammar',goal:'B2'});
 const r=applyGuideSetup(p,draft,{day,watchDesks:[]});
 assert.equal(r.applied,true);assert.ok(r.session.steps.length>0);
 assert(r.session.steps.every(s=>taskFor(s.key).skill==='grammar'));
 assert(r.session.steps.reduce((n,s)=>n+taskFor(s.key).minutes,0)<=10);
 assert.equal(p.xp,0);assert.equal(p.credits,50);assert.equal(p.attempted,0);
 assert.deepEqual(p.adaptive.attempts,[]);assert.deepEqual(p.assessmentHistory,[]);
});
test('Save-only, tour-only and already-active sessions are handled without overwriting progress',()=>{
 const p=createFreshProfile();const draft=setup('B1',30,'reading','B2');
 assert.equal(applyGuideSetup(p,{...draft,stage:'preferences'},{day}).applied,false);
 const r=applyGuideSetup(p,draft,{start:false,day});
 assert.equal(r.applied,true);assert.equal(r.session,null);assert.equal(p.adaptive.session,null);
 assert.equal(p.adaptive.settings.minutes,30);
 const active=planSession(p.adaptive,p,day,'daily',{watchDesks:[]});
 const previous=JSON.stringify(p.adaptive);
 const preserve=applyGuideSetup(p,setup('C1',10,'grammar'),{day});
 assert.equal(preserve.applied,false);assert.equal(preserve.session.id,active.id);assert.equal(JSON.stringify(p.adaptive),previous);
 assert.equal(applyGuideSetup(p,newGuide('tour'),{day}).applied,false);
 assert.equal(JSON.stringify(p.adaptive),previous);
});
test('Guide progress has seven setup steps and five nonintrusive tour steps',()=>{
 assert.deepEqual(guideProgress(newGuide()),{current:1,total:7});
 assert.deepEqual(guideProgress({...newGuide(),stage:'preferences'}),{current:2,total:7});
 assert.deepEqual(guideProgress({...newGuide(),stage:'tour',chapter:3}),{current:6,total:7});
 assert.deepEqual(guideProgress(setup()),{current:7,total:7});
 assert.deepEqual(guideProgress(newGuide('tour')),{current:1,total:5});
 assert.deepEqual(guideProgress({...newGuide('tour'),stage:'finish'}),{current:5,total:5});
 const firebase=readFileSync(new URL('../src/services/firebase.js',import.meta.url),'utf8');
 assert.match(firebase,/const\s*\{[^}]*\bonboarding\b[^}]*\.\.\.sharedProfile\s*\}/);
});
