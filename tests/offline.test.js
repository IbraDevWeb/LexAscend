import test from 'node:test';
import assert from 'node:assert/strict';
import {isOffline,requireNetwork} from '../src/services/connectivity.js';
import {fetchWithBackoff} from '../src/services/gemini.js';
import {syncStatusText} from '../src/services/sync-status.js';

test('Disconnection is a hint and Gemini does not initiate network calls offline',async()=>{
 const original=Object.getOwnPropertyDescriptor(globalThis,'navigator'),fetchOriginal=globalThis.fetch;
 let calls=0;
 try{
  Object.defineProperty(globalThis,'navigator',{value:{onLine:false},configurable:true});
  globalThis.fetch=async()=>{calls++;throw Error('unexpected network call');};
  assert.equal(isOffline(),true);
  assert.throws(()=>requireNetwork('Gemini'),/nécessite Internet/);
  await assert.rejects(fetchWithBackoff('https://example.invalid',{}),/nécessite Internet/);
  assert.equal(calls,0);
  Object.defineProperty(globalThis,'navigator',{value:{onLine:true},configurable:true});
  assert.equal(isOffline(),false);assert.doesNotThrow(()=>requireNetwork());
 }finally{
  globalThis.fetch=fetchOriginal;
  if(original)Object.defineProperty(globalThis,'navigator',original);else delete globalThis.navigator;
 }
});
test('Cloud disconnected status never implies a confirmed local write',()=>{
 assert.match(syncStatusText('saved','offline'),/Local enregistré.*hors connexion/);
 assert.match(syncStatusText('error','offline'),/Échec.*hors connexion/);
 assert.doesNotMatch(syncStatusText('idle','offline'),/Local enregistré/);
});

import {readFile} from 'node:fs/promises';
import {createHash,webcrypto} from 'node:crypto';
import {runInNewContext} from 'node:vm';
test('Worker rejects mismatched bytes, repairs known resource and leaves audio cache alone',async()=>{
 const payload='verified lesson',path='./chapter.txt',scope='https://example.test/lex/',url=new URL(path,scope).href;
 const entry={path,bytes:Buffer.byteLength(payload),sha:createHash('sha256').update(payload).digest('hex')};
 const source=(await readFile(new URL('../public/sw.js',import.meta.url),'utf8'))
  .replace('__LEXASCEND_BUILD_ID__','fixture')
  .replace(/\/\* precache:start \*\/[\s\S]*?\/\* precache:end \*\//,JSON.stringify([path]))
  .replace(/\/\* integrity:start \*\/[\s\S]*?\/\* integrity:end \*\//,JSON.stringify([entry]));
 const stores=new Map(),events=new Map(),audio='lexascend-offline-studio-v1:'+scope+':bf_emma';
 const caches={
  keys:async()=>[...stores.keys()],
  delete:async name=>stores.delete(name),
  open:async name=>{
   if(!stores.has(name))stores.set(name,new Map());
   const m=stores.get(name),key=q=>typeof q==='string'?q:q.url;
   return {match:async q=>m.get(key(q))?.clone(),put:async(q,r)=>m.set(key(q),r.clone())};
  }
 };
 await (await caches.open(audio)).put(url,new Response('keep'));
 let responseBody='wrong body';
 const self={registration:{scope},addEventListener:(type,fn)=>events.set(type,fn),clients:{claim:async()=>{}},skipWaiting:async()=>{}};
 runInNewContext(source,{self,caches,URL,Request,Response,Headers,crypto:webcrypto,AbortController,setTimeout,clearTimeout,fetch:async()=>new Response(responseBody)});
 async function command(type){
  let pending,result;
  events.get('message')({data:{type},ports:[{postMessage:data=>{if(data.type==='result')result=data;}}],waitUntil:p=>{pending=p;}});
  await pending;return result;
 }
 const rejected=await command('LEX_OFFLINE_REPAIR');
 assert.equal(rejected.ready,false);assert.equal(rejected.count,0);assert.equal(rejected.failures[0],path);
 responseBody=payload;
 const repaired=await command('LEX_OFFLINE_REPAIR');
 assert.equal(repaired.ready,true);assert.equal(repaired.count,1);assert.equal(repaired.bytes,entry.bytes);
 const cache=await caches.open('lexascend-shell:'+scope+':fixture');
 assert.equal((await cache.match(url)).headers.get('X-LexAscend-Shell-SHA'),entry.sha);
 assert.equal(await (await (await caches.open(audio)).match(url)).text(),'keep');
});
