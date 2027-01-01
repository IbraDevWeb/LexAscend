import test from 'node:test';
import assert from 'node:assert/strict';
import {readRoute,isView} from '../src/app/routes.js';
import {AudioBlobCache} from '../src/services/audio-blob-cache.js';
import {decodeState,stateEnvelope,validCustomRecord} from '../src/state/serialization.js';
import {normalizeProfile} from '../src/state/profile.js';

test('Direct routes accept only the existing 18 views and preserve a documentary deep link',()=>{
 for(const bad of ['__proto__','constructor','toString','unknown','']){assert.equal(isView(bad),false);assert.equal(readRoute('?view='+bad).view,'dashboard');}
 assert.deepEqual(readRoute('?view=library&doc=magna-carta'),{view:'library',documentId:'magna-carta'});
 assert.deepEqual(readRoute('?view=english&doc=magna-carta'),{view:'english',documentId:null});
});
test('Audio memory cache is LRU and bounded by bytes and entry count',()=>{
 const cache=new AudioBlobCache({maxEntries:2,maxBytes:8});
 const blob=n=>new Blob([new Uint8Array(n)]);
 cache.set('a',blob(3));cache.set('b',blob(3));assert.equal(cache.get('a').size,3);
 cache.set('c',blob(2));assert.equal(cache.get('b'),null);assert.equal(cache.size,2);assert.equal(cache.bytes,5);
 cache.set('large',blob(20));assert.equal(cache.get('large'),null);assert.equal(cache.bytes,5);
 cache.set('a',blob(8));assert.equal(cache.size,1);assert.equal(cache.bytes,8);
});
test('Legacy profile and personal study content round-trip without unrelated keys',()=>{
 const card={id:'cu-123',en:'a duty',fr:'une obligation',deck:'Droit',ex:'A duty of care.'};
 const source={profile:{name:'Legacy',xp:37,fcSM2:{'cu-123':{reps:1,interval:6,ease:2.5,due:'2027-01-03'}}},customFlashcards:[card],visualMode:'engraving',apikey:'DO_NOT_EXPORT'};
 const {data,issues}=decodeState(JSON.stringify(source),{strict:true});
 assert.equal(issues.length,0);assert.equal(data.profile.xp,37);assert.equal(data.profile.fcSM2['cu-123'].due,'2027-01-03');
 const encoded=JSON.stringify(stateEnvelope(data,{exportedAt:'2027-01-01'}));
 assert.ok(!encoded.includes('DO_NOT_EXPORT'));
 assert.deepEqual(decodeState(encoded,{strict:true}).data.customFlashcards,[card]);
 assert.equal(decodeState(encoded).data.visualMode,'engraving');
});
test('Malformed imports are rejected, local recovery retains compatible records',()=>{
 const valid={id:'cd-1',lvl:'B2',cat:'IA',title:'Dictée',text:'The parties agree.'};
 assert.equal(validCustomRecord('customDictations',valid),true);
 assert.equal(validCustomRecord('customDictations',{...valid,id:'" onclick="alert(1)'}),false);
 assert.equal(validCustomRecord('customExercises',{id:'cq-1',cat:'Droit',lvl:'B2',q:'?',opts:['a','b'],a:5}),false);
 const raw=JSON.stringify({profile:{name:'Saved',xp:20},customDictations:[valid,{...valid,id:'bad',text:4}]});
 assert.throws(()=>decodeState(raw,{strict:true}),/Sauvegarde invalide/);
 const restored=decodeState(raw);assert.equal(restored.data.profile.xp,20);assert.deepEqual(restored.data.customDictations,[valid]);assert.ok(restored.issues.length);
 assert.throws(()=>decodeState('{"profile":{"__proto__":{"xp":99}}}',{strict:true}),/Clé non autorisée/);
 assert.throws(()=>decodeState('{"profile":{},"schemaVersion":999}',{strict:true}),/Version/);
 assert.throws(()=>decodeState('{"profile":{"xp":"invalid"}}',{strict:true}),/Sauvegarde invalide/);
});
test('Damaged legacy counters and SM-2 metadata cannot crash a reader',()=>{
 const p=normalizeProfile({xp:'x',daily:{date:new Date().toISOString().slice(0,10),claimed:null},weekly:null,errorLog:[null,{key:'qcm:1'}],fcSM2:{bad:null,valid:{reps:3,interval:9,ease:'bad',due:'2027-01-02'}}});
 assert.equal(p.xp,0);assert.deepEqual(p.daily.claimed,{});assert.equal(p.errorLog.length,1);assert.equal(p.fcSM2.bad,undefined);assert.equal(p.fcSM2.valid.ease,2.5);
});
