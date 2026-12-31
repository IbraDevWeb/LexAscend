import test from 'node:test';
import assert from 'node:assert/strict';
import {playSegments} from '../src/services/audio-pipeline.js';
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject};};
const tick=()=>new Promise(r=>setImmediate(r));
test('Kokoro: first segment starts independently; only one future segment is fetched',async()=>{
 const fetches=[],plays=[],prep=Array.from({length:3},deferred),listen=Array.from({length:3},deferred);
 const result=playSegments(['first','second','third'],{fetchSegment:(s,signal,i)=>{fetches.push(s);return prep[i].promise;},playSegment:(s,signal,i)=>{plays.push(s);return listen[i].promise;}});
 await tick();assert.deepEqual(fetches,['first']);assert.deepEqual(plays,[]);
 prep[0].resolve('audio 1');await tick();assert.deepEqual(plays,['audio 1']);assert.deepEqual(fetches,['first','second']);
 prep[1].resolve('audio 2');await tick();assert.deepEqual(fetches,['first','second']);
 listen[0].resolve(true);await tick();assert.deepEqual(plays,['audio 1','audio 2']);assert.deepEqual(fetches,['first','second','third']);
 listen[1].resolve(true);prep[2].resolve('audio 3');await tick();assert.deepEqual(plays,['audio 1','audio 2','audio 3']);
 listen[2].resolve(true);assert.equal(await result,true);
});
test('Kokoro: stop aborts current audio and lookahead; does not report listening completed',async()=>{
 const ctl=new AbortController();let aborts=0;
 const pending=playSegments(['a','b','c'],{signal:ctl.signal,fetchSegment:(s,signal)=>s==='a'?s:new Promise((r,j)=>signal.addEventListener('abort',()=>{aborts++;j(new DOMException('Stopped','AbortError'));},{once:true})),playSegment:(_,signal)=>new Promise(r=>signal.addEventListener('abort',()=>{aborts++;r(false);},{once:true}))});
 await tick();const rejected=assert.rejects(pending,{name:'AbortError'});ctl.abort();await rejected;assert.equal(aborts,2);
});
test('Kokoro: faulty prefetch never counts an incomplete listen and is safely handled',async()=>{
 let count=0;const playback=deferred();
 const pending=playSegments(['a','b'],{fetchSegment:s=>{if(s==='b')throw Error('Network failed');return s;},playSegment:()=>{count++;return playback.promise;}});
 await tick();assert.equal(count,1);
 const rejected=assert.rejects(pending,/Network failed/);playback.resolve(true);await rejected;assert.equal(count,1);
});
test('Kokoro: no false completion on empty list or audio playback rejection',async()=>{
 assert.equal(await playSegments([],{fetchSegment:()=>{},playSegment:()=>{}}),false);
 await assert.rejects(playSegments(['a'],{fetchSegment:s=>s,playSegment:()=>false}),/interrompue/);
});
