import test from 'node:test';
import assert from 'node:assert/strict';
import {fixedAudioCatalog} from '../src/data/audio-catalog.js';
import {DICTATIONS} from '../src/data/dictations.js';
import {A2_DICTATIONS} from '../src/data/adaptive.js';
import {COURSES} from '../src/data/academy.js';
import {ENGLISH_LESSONS} from '../src/data/english.js';
import {MOOCS} from '../src/data/moocs.js';
import {speechTexts} from '../src/data/oral-lab.js';
import {STUDIO_VOICES,STUDIO_REVISION,studioChunks,validStudioEntry} from '../src/services/kokoro-library-policy.js';
import {normalizeAudioText} from '../src/data/audio-text.js';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
test('Studio : couverture des textes réellement proposés par les activités fixes',()=>{
 const rows=fixedAudioCatalog(),texts=new Set(rows.map(r=>r.text));
 assert.equal(texts.size,rows.length);assert.ok(rows.length>1000);
 const core=[...DICTATIONS,...A2_DICTATIONS].map(d=>d.text)
  .concat(Object.values(speechTexts()),COURSES.flatMap(c=>c.chapters.flatMap(l=>[l.paragraphs.join(' '),...l.terms.map(t=>t.en)])),
   ENGLISH_LESSONS.filter(l=>l.audio).flatMap(l=>[...l.rules.map(r=>r.example),...l.items.filter(q=>q.type==='dictation').map(q=>q.answers[0])]),
   MOOCS.flatMap(m=>m.lessons.map(l=>l.body)));
 for(const text of core)assert.ok(texts.has(normalizeAudioText(text)),text);
 assert.ok(rows.every(r=>r.categories.length&&r.text===normalizeAudioText(r.text)));
 const chunks=new Set(rows.flatMap(r=>studioChunks(r.text)));
 assert.ok(chunks.size>2000);assert.ok([...chunks].every(c=>c.length<=150));
});
test('Studio : banque adressée par contenu, plages valides et décompte vérifié',()=>{
 const chunks=new Set(fixedAudioCatalog().flatMap(r=>studioChunks(r.text)));
 for(const voice of STUDIO_VOICES){
  const root=new URL('../public/media/kokoro-library/',import.meta.url),file=new URL(voice+'.json',root);
  assert.ok(existsSync(file));const data=JSON.parse(readFileSync(file,'utf8'));
  assert.equal(data.revision,STUDIO_REVISION);assert.equal(data.voice,voice);
  const coverage=JSON.parse(readFileSync(new URL('coverage.json',root),'utf8'));
  const digest=createHash('sha256').update(JSON.stringify({revision:STUDIO_REVISION,segments:[...chunks]})).digest('hex');
  if(coverage.complete&&coverage.digest===digest){
   assert.equal(coverage.segments,chunks.size);assert.equal(coverage.coverage[voice],chunks.size);
   assert.equal(Object.keys(data.entries).length,chunks.size);
   for(const text of chunks)assert.ok(Object.hasOwn(data.entries,text),'Extrait manquant : '+text);
  }
  const banks=new Map();
  for(const [text,entry] of Object.entries(data.entries)){
   assert.ok(chunks.has(text));assert.ok(validStudioEntry(entry,voice));
   const [name,start,length]=entry;if(!banks.has(name))banks.set(name,readFileSync(new URL(name,root)));
   const bank=banks.get(name);assert.equal(name,voice+'-'+createHash('sha256').update(bank).digest('hex').slice(0,24)+'.mp3');
   assert.ok(start+length<=bank.length);assert.equal(bank.subarray(start,start+3).toString(),'ID3');
  }
  assert.equal(validStudioEntry(['../secret',0,50],voice),false);
  assert.equal(validStudioEntry([voice+'-'+ 'a'.repeat(24)+'.mp3',-1,50],voice),false);
 }
});
