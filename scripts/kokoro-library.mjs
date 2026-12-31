// Reproducible, resumable studio builder. Only the maintainer/CI renders audio,
// with the pinned local Kokoro q8 engine (no Gemini or paid TTS).
import {readFile,writeFile,mkdir,readdir,copyFile,rename,rm} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {availableParallelism} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fixedAudioCatalog} from '../src/data/audio-catalog.js';
import {STUDIO_VOICES,STUDIO_REVISION,studioChunks,validStudioEntry} from '../src/services/kokoro-library-policy.js';
import {KOKORO_MODEL,samplesToWav} from '../src/services/kokoro-policy.js';
const source='public/media/kokoro-library';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const rows=fixedAudioCatalog();
const segments=[...new Set(rows.flatMap(r=>studioChunks(r.text)))];
const digest=sha(JSON.stringify({revision:STUDIO_REVISION,segments}));
const outputCounts=()=>({texts:rows.length,segments:segments.length,voices:STUDIO_VOICES,clips:segments.length*STUDIO_VOICES.length,digest,characters:segments.reduce((n,t)=>n+t.length,0),categories:Object.fromEntries([...new Set(rows.flatMap(r=>r.categories))].map(c=>[c,rows.filter(r=>r.categories.includes(c)).length]))});
const flags=Object.fromEntries(process.argv.slice(3).reduce((a,v,i,arr)=>{if(i%2===0)a.push([v.replace(/^--/,''),arr[i+1]]);return a;},[]));
const mode=process.argv[2]||'catalog';
const getIndex=async(dir,voice)=>{try{const m=JSON.parse(await readFile(join(dir,voice+'.json'),'utf8'));return m.voice===voice&&m.revision===STUDIO_REVISION?m.entries||{}:{};}catch{return {};}};
function shardPlan(count){
 // Contiguous text segments stay in neighbouring banks. Balance estimated
 // speech length rather than just clip count to avoid a single long job.
 const target=segments.reduce((n,t)=>n+t.length+45,0)/count;
 const out=Array.from({length:count},()=>[]);let i=0,weight=0;
 for(const t of segments){if(i<count-1&&out[i].length&&weight+t.length+45>target){i++;weight=0;}out[i].push(t);weight+=t.length+45;}
 return out;
}
const fileCache=new Map();
async function checkedBank(dir,name,voice){
 const path=join(dir,name);
 if(fileCache.has(path))return fileCache.get(path);
 const data=await readFile(path);
 if(data.length>600000||!name.startsWith(voice+'-'+sha(data).slice(0,24)))throw Error('Banque invalide : '+name);
 fileCache.set(path,data);return data;
}
async function checkEntry(entry,dir,voice){
 if(!validStudioEntry(entry,voice))return false;
 try{const [file,start,length]=entry,bank=await checkedBank(dir,file,voice);return start+length<=bank.length&&bank.subarray(start,start+3).toString()==='ID3';}catch{return false;}
}
const atomic=async(path,value)=>{await writeFile(path+'.tmp',JSON.stringify(value));await rename(path+'.tmp',path);};
async function generate(){
 const voice=flags.voice,shard=Number(flags.shard||0),shards=Number(flags.shards||1),limit=flags.limit===undefined?Infinity:Number(flags.limit);
 if(!STUDIO_VOICES.includes(voice)||!Number.isInteger(shards)||shards<1||shards>128||!Number.isInteger(shard)||shard<0||shard>=shards||!(limit>0))throw Error('Arguments audio invalides');
 const out=resolve(flags.out||'.studio-cache/library'),requested=shardPlan(shards)[shard].slice(0,limit),old=await getIndex(source,voice),entries={};
 await mkdir(out,{recursive:true});
 // Resume interrupted local renders; CI reuses already-published banks.
 try{const previous=JSON.parse(await readFile(join(out,'shard.json'),'utf8'));if(previous.digest===digest&&previous.voice===voice&&previous.shard===shard&&previous.shards===shards){for(const [t,e] of Object.entries(previous.entries))if(requested.includes(t)&&(await checkEntry(e,out,voice)||await checkEntry(e,source,voice)))entries[t]=e;}}catch{}
 for(const t of requested)if(!Object.hasOwn(entries,t)&&await checkEntry(old[t],source,voice))entries[t]=old[t];
 const todo=requested.filter(t=>!Object.hasOwn(entries,t));
 console.log(`Voice ${voice} shard ${shard+1}/${shards}: ${requested.length} segments, ${todo.length} à générer`);
 const checkpoint=()=>atomic(join(out,'shard.json'),{voice,revision:STUDIO_REVISION,digest,shard,shards,entries});
 if(!todo.length){await checkpoint();return;}
 const [{KokoroTTS},{StyleTextToSpeech2Model,AutoTokenizer}]=await Promise.all([import('kokoro-js'),import('@huggingface/transformers')]);
 const [model,tokenizer]=await Promise.all([
  StyleTextToSpeech2Model.from_pretrained(KOKORO_MODEL,{dtype:'q8',device:'cpu',session_options:{intraOpNumThreads:Math.min(4,availableParallelism()),interOpNumThreads:1}}),
  AutoTokenizer.from_pretrained(KOKORO_MODEL)
 ]);
 const engine=new KokoroTTS(model,tokenizer);
 let pending=[],bytes=0;
 async function flush(){
  if(!pending.length)return;
  const bank=Buffer.concat(pending.map(p=>p.mp3)),name=voice+'-'+sha(bank).slice(0,24)+'.mp3';
  await writeFile(join(out,name),bank);
  let start=0;for(const {text,mp3} of pending){entries[text]=[name,start,mp3.length];start+=mp3.length;}
  pending=[];bytes=0;await checkpoint();
 }
 for(let i=0;i<todo.length;i++){
  const text=todo[i],audio=await engine.generate(text,{voice,speed:1});
  if(audio.sampling_rate!==24000)throw Error('Unexpected sample rate');
  const wav=Buffer.from(await samplesToWav([audio.audio]).arrayBuffer());
  const proc=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-f','wav','-i','pipe:0','-c:a','libmp3lame','-b:a','48k','-f','mp3','pipe:1'],{input:wav,maxBuffer:2*1024*1024});
  if(proc.status||!proc.stdout||proc.stdout.length<=45||proc.stdout.subarray(0,3).toString()!=='ID3')throw Error('MP3 encode failed: '+proc.stderr);
  const mp3=proc.stdout;if(bytes+mp3.length>360000&&bytes)await flush();
  if(mp3.length>360000)throw Error('Segment exceeds bank size');
  pending.push({text,mp3});bytes+=mp3.length;
  // Frequent checkpoints limit wasted work on interruptions.
  if(pending.length>=20)await flush();
  if(i%10===0||i===todo.length-1)console.log(`${voice} ${shard+1}/${shards}: ${i+1}/${todo.length}`);
 }
 await flush();await checkpoint();console.log('Shard verified:',Object.keys(entries).length);
}
async function assemble(){
 const root=resolve(flags.artifacts||'.studio-cache/artifacts'),out=resolve(flags.out||'.studio-cache/complete'),partial=flags.partial==='yes';
 const all=Object.fromEntries(STUDIO_VOICES.map(v=>[v,{}]));const locations=new Map();
 for(const voice of STUDIO_VOICES){const idx=await getIndex(source,voice);for(const text of segments){const e=idx[text];if(await checkEntry(e,source,voice)){all[voice][text]=e;locations.set(e[0],source);}}}
 async function walk(dir){
  for(const name of await readdir(dir,{withFileTypes:true})){
   const path=join(dir,name.name);if(name.isDirectory()){await walk(path);continue;}if(name.name!=='shard.json')continue;
   const data=JSON.parse(await readFile(path,'utf8'));
   if(data.revision!==STUDIO_REVISION||data.digest!==digest||!STUDIO_VOICES.includes(data.voice))throw Error('Shard incompatible: '+path);
   for(const [text,e] of Object.entries(data.entries)){
    if(!segments.includes(text))throw Error('Unexpected segment');
    const bankDir=await checkEntry(e,dir,data.voice)?dir:await checkEntry(e,source,data.voice)?source:null;
    if(!bankDir)throw Error('Invalid shard clip: '+text);
    all[data.voice][text]=e;locations.set(e[0],bankDir);
   }
  }
 }
 await walk(root);
 const coverage=Object.fromEntries(STUDIO_VOICES.map(v=>[v,Object.keys(all[v]).length]));
 if(!partial&&STUDIO_VOICES.some(v=>coverage[v]!==segments.length))throw Error('Studio incomplete: '+JSON.stringify(coverage));
 await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
 for(const voice of STUDIO_VOICES){
  const entries=Object.fromEntries(segments.filter(t=>Object.hasOwn(all[voice],t)).map(t=>[t,all[voice][t]]));
  for(const file of new Set(Object.values(entries).map(e=>e[0])))await copyFile(join(locations.get(file),file),join(out,file));
  await atomic(join(out,voice+'.json'),{revision:STUDIO_REVISION,voice,entries});
 }
 const stats={...outputCounts(),coverage,complete:STUDIO_VOICES.every(v=>coverage[v]===segments.length),ready:new Date().toISOString()};
 await atomic(join(out,'coverage.json'),stats);
 console.log(JSON.stringify(stats,null,2));
}
if(mode==='catalog')console.log(JSON.stringify(outputCounts(),null,2));
else if(mode==='generate')await generate();
else if(mode==='assemble')await assemble();
else throw Error('Modes: catalog, generate, assemble');
