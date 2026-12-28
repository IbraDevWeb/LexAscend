import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sessionFriezeHTML, bookGlyphHTML, formatCredits,motionAllowed} from '../src/components/motion.js';
import {syncStatusText} from '../src/services/sync-status.js';
test('Cr : affiche le véritable solde, y compris zéro, sans solde fictif',()=>{
  assert.equal(formatCredits(0),'0 Cr');
  assert.equal(formatCredits(73),'73 Cr');
  assert.equal(formatCredits(1234), (1234).toLocaleString('fr-FR')+' Cr');
  assert.equal(formatCredits(NaN),'— Cr');
  assert.equal(formatCredits(undefined),'— Cr');
});
test('Frise : étapes effectuées, passées et restantes sont distinctes',()=>{
  const html=sessionFriezeHTML([{key:'a',status:'done'},{key:'b',status:'skipped'},{key:'c',status:'pending'}],'c','a');
  assert.match(html,/1 sur 3 activités effectuées, 1 passées/);
  assert.match(html,/data-state="done" data-fresh="true"/);
  assert.match(html,/data-state="skipped"/);
  assert.match(html,/data-state="pending" data-current="true"/);
  assert.equal((html.match(/data-fresh/g)||[]).length,1);
});
test('Fermeture de livre ponctuelle et module importable sans navigateur',()=>{
  assert.match(bookGlyphHTML(true),/lex-book-close/);
  assert.doesNotMatch(bookGlyphHTML(false),/lex-book-close/);
  assert.equal(motionAllowed(),false);
});
test('Etat cloud : pas de confirmation avant réception et échec explicite',()=>{
  assert.equal(syncStatusText('saved','pending'),'Local enregistré · Synchronisation…');
  assert.equal(syncStatusText('saved','synced','12:34'),'Cloud + Local · 12:34');
  assert.match(syncStatusText('saved','error'),/cloud indisponible/);
  assert.match(syncStatusText('error','synced'),/échec local/);
  assert.match(syncStatusText('error','idle'),/Échec/);
});
