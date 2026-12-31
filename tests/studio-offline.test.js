import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import {makeOfflinePlan,verifyBankBytes,OFFLINE_EXPECTED,readVerifiedSize,cacheName} from '../src/services/studio-offline-policy.js';
import {STUDIO_REVISION} from '../src/services/kokoro-library-policy.js';
const voice='af_heart',dir=new URL('../public/media/kokoro-library/',import.meta.url),manifest=JSON.parse(readFileSync(new URL(voice+'.json',dir),'utf8'));
const coverage=JSON.parse(readFileSync(new URL('coverage.json',dir),'utf8'));
test('offline: verifies partial versus fully published catalogue and computes unique bank sizes',()=>{
 const plan=makeOfflinePlan(manifest,coverage,voice);
 assert.equal(plan.segments,Object.keys(manifest.entries).length);
 assert.ok(plan.minBytes>0);assert.equal(plan.complete,coverage.complete&&coverage.digest===OFFLINE_EXPECTED.digest&&plan.segments===OFFLINE_EXPECTED.segments);
 assert.equal(plan.banks.length,new Set(Object.values(manifest.entries).map(x=>x[0])).size);
 assert.throws(()=>makeOfflinePlan({...manifest,voice:'bf_emma'},coverage,voice),/incompatible/);
 assert.throws(()=>makeOfflinePlan({...manifest,entries:{a:['../bad.mp3',0,50]}},coverage,voice),/corrompu/);
 const n=voice+'-'+'e'.repeat(24)+'.mp3';
 assert.throws(()=>makeOfflinePlan({voice,revision:STUDIO_REVISION,entries:{a:[n,0,100],b:[n,20,90]}},coverage,voice),/superposées/);
});
test('offline: complete status requires correct current digest and segment count',()=>{
 const n=voice+'-'+'e'.repeat(24)+'.mp3';
 const entries=Object.fromEntries(Array.from({length:OFFLINE_EXPECTED.segments},(_,i)=>['text '+i,[n,i*50,50]]));
 const m={voice,revision:STUDIO_REVISION,entries},c={complete:true,digest:OFFLINE_EXPECTED.digest,segments:OFFLINE_EXPECTED.segments,coverage:{[voice]:OFFLINE_EXPECTED.segments}};
 assert.equal(makeOfflinePlan(m,c,voice).complete,true);
 assert.equal(makeOfflinePlan(m,{...c,digest:'stale'},voice).complete,false);
 assert.equal(makeOfflinePlan({...m,entries:{a:[n,0,50]}},c,voice).complete,false);
});
test('offline: actual pre-rendered bank digest verification rejects corrupted and truncated files',async()=>{
 const plan=makeOfflinePlan(manifest,coverage,voice),bank=plan.banks[0];
 const b=readFileSync(new URL(bank.name,dir)),bytes=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
 assert.equal(await verifyBankBytes(bytes,bank,voice,webcrypto.subtle),b.length);
 const corrupted=bytes.slice(0);new Uint8Array(corrupted)[100]^=1;
 await assert.rejects(verifyBankBytes(corrupted,bank,voice,webcrypto.subtle),/intégrité/);
 await assert.rejects(verifyBankBytes(bytes.slice(0,20),bank,voice,webcrypto.subtle),/incomplète/);
});
test('offline: only verified bank responses count, cache is voice and scope isolated',()=>{
 const response=new Response('sample',{headers:{'X-LexAscend-Verified':'1','Content-Length':'350000'}});
 assert.equal(readVerifiedSize(response,120000),350000);assert.equal(readVerifiedSize(response,400000),0);
 assert.equal(readVerifiedSize(new Response('sample',{headers:{'Content-Length':'350000'}}),100),0);
 assert.notEqual(cacheName('https://example.test/a/',voice),cacheName('https://example.test/b/',voice));
 assert.notEqual(cacheName('https://example.test/a/',voice),cacheName('https://example.test/a/','bf_emma'));
});
