import test from 'node:test';
import assert from 'node:assert/strict';
import { FOUNDATIONS } from '../src/data/foundations.js';
import { MOOCS } from '../src/data/moocs.js';
import { EXERCISES } from '../src/data/exercises.js';
import { FLASHCARDS } from '../src/data/flashcards.js';
import { DICTATIONS } from '../src/data/dictations.js';
import { createFreshProfile, normalizeProfile } from '../src/state/profile.js';
import { appState } from '../src/state/store.js';
import { rateSM2, previewSM2, getSM2, getDueFlashcards } from '../src/services/spaced-repetition.js';
import { diffLCS } from '../src/utils/text-analysis.js';
import { todayKey, isoWeekKey, safeParseJSON } from '../src/utils/format.js';
import { escHtml } from '../src/utils/dom.js';

test('Les corpus existants sont conservés', () => {
  assert.equal(FOUNDATIONS.length, 40);
  assert.equal(MOOCS.length, 10);
  assert.equal(EXERCISES.length, 48);
  assert.equal(FLASHCARDS.length, 64);
  assert.equal(MOOCS.reduce((n, m) => n + m.lessons.length, 0), 30);
  assert.ok(DICTATIONS.length >= 15);
  for (const list of [FOUNDATIONS, MOOCS, EXERCISES, FLASHCARDS, DICTATIONS]) {
    assert.equal(new Set(list.map(item => item.id)).size, list.length);
  }
  for (const q of [...FOUNDATIONS, ...EXERCISES]) assert.ok(q.a >= 0 && q.a < q.opts.length);
});

test('Le format de sauvegarde existant et la migration sont compatibles', () => {
  const fresh = createFreshProfile('test-user', {name:'Test'});
  assert.equal(fresh.xp, 0);
  assert.equal(fresh.name, 'Test');
  assert.equal(fresh.daily.date, todayKey());
  const old = normalizeProfile({ uid:'test-user', xp:125, weeklyHist:{'2026-W5':{xp:12}}, fcSM2:null });
  assert.equal(old.xp,125);
  assert.deepEqual(old.fcSM2,{});
  assert.equal(old.weeklyHist['2026-W05'].xp,12);
});

test('Répétition espacée : réviser, espacer, réinitialiser', () => {
  appState.profile = createFreshProfile();
  const id = FLASHCARDS[0].id;
  assert.equal(getDueFlashcards().length,64);
  assert.equal(previewSM2(id,'master'),1);
  rateSM2(id,'master');
  assert.equal(getSM2(id).reps,1);
  assert.equal(getSM2(id).due,todayKey(1));
  assert.equal(getDueFlashcards().length,63);
  rateSM2(id,'master');
  assert.equal(getSM2(id).interval,6);
  rateSM2(id,'again');
  assert.equal(getSM2(id).reps,0);
  assert.equal(getDueFlashcards().length,64);
});

test('Dictée LCS : exactitude, mots manquants, variantes UK/US', () => {
  assert.equal(diffLCS('the contract','the contract').pct,100);
  assert.equal(diffLCS('the contract','contract').pct,50);
  assert.equal(diffLCS('analyse colour','analyze color',true).variantOk,2);
  assert.equal(diffLCS('analyse colour','analyze color',false).pct,0);
});

test('Dates ISO, JSON et échappement HTML', () => {
  assert.equal(isoWeekKey(new Date(2026,0,1)), '2026-W01');
  assert.deepEqual(safeParseJSON('```json\n{"ok":true}\n```'), {ok:true});
  assert.equal(safeParseJSON('invalide',false),false);
  assert.equal(escHtml('<b>&"'), '&lt;b&gt;&amp;&quot;');
});
