import test from 'node:test';
import assert from 'node:assert/strict';
import { createFreshProfile, normalizeProfile } from '../src/state/profile.js';
import { hasLearningActivity, shouldOnboard, normalizeOnboarding, onboardingSelection, activeSession } from '../src/services/onboarding.js';
import { planSession, finishStep, taskFor, dayKey } from '../src/services/adaptive-engine.js';

test('Premier démarrage : les récompenses initiales ne constituent pas une activité pédagogique',()=>{
  const p=createFreshProfile();
  assert.equal(p.xp,0);assert.equal(p.credits,50);
  assert.equal(hasLearningActivity(p),false);assert.equal(shouldOnboard(p),true);
  assert.deepEqual(normalizeOnboarding(undefined,p),{status:'pending'});
});
test('Migration : profil déjà actif, même sans XP, jamais forcé à refaire la configuration',()=>{
  assert.equal(shouldOnboard(normalizeProfile({xp:100})),false);
  assert.equal(shouldOnboard(normalizeProfile({fcStatus:{fc1:'again'}})),false);
  assert.equal(shouldOnboard(normalizeProfile({diagnostic:{date:'2026-01-01'}})),false);
  assert.equal(shouldOnboard(normalizeProfile({adaptive:{attempts:[{key:'qcm:q1',day:dayKey(),result:{type:'objective',score:0}}]}})),false);
});
test('Choix du palier et du temps validés ; incertitude déclenche un bilan, pas une certification',()=>{
  assert.deepEqual(onboardingSelection('B2',30,'writing'),{settings:{level:'B2',minutes:30,focus:'writing',goal:'C1'},mode:'daily'});
  assert.deepEqual(onboardingSelection('unknown',10,'listening'),{settings:{level:'B1',minutes:10,focus:'listening',goal:'C1'},mode:'diagnostic'});
  for(const args of [['C2',10,'balanced'],['B1',0,'balanced'],['A2',20,'__proto__'],['unknown',60,'writing']])assert.equal(onboardingSelection(...args),null);
});
test('Lancer une séance depuis la configuration utilise le vrai moteur et ne fabrique pas une réponse',()=>{
  const p=createFreshProfile();const c=onboardingSelection('A2',10,'grammar');
  p.adaptive.settings=c.settings;const session=planSession(p.adaptive,p,dayKey(),c.mode);
  assert.equal(session.mode,'daily');assert.deepEqual(session.settings,c.settings);assert.equal(p.adaptive.attempts.length,0);assert.equal(p.xp,0);
  assert.ok(session.steps.length>0&&session.steps.every(s=>taskFor(s.key).skill==='grammar'));
  assert.ok(session.steps.reduce((n,s)=>n+taskFor(s.key).minutes,0)<=10);
  assert.equal(activeSession(p).id,session.id);
});
test('Passer et compléter la configuration restent persistants ; une session commencée est conservée',()=>{
  const p=createFreshProfile();p.onboarding={status:'skipped'};
  assert.equal(shouldOnboard(normalizeProfile(p)),false);
  const c=onboardingSelection('B1',20,'balanced');
  p.adaptive.settings=c.settings;const session=planSession(p.adaptive,p);p.onboarding={status:'completed'};
  const saved=normalizeProfile(JSON.parse(JSON.stringify(p)));
  assert.equal(saved.onboarding.status,'completed');assert.equal(activeSession(saved).id,session.id);
  assert.equal(shouldOnboard(saved),false);assert.equal(saved.assessmentHistory.length,0);
});
