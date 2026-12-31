// Build a small, free static audio pack using the already installed Kokoro CPU model.
import { KokoroTTS } from 'kokoro-js';
import { StyleTextToSpeech2Model,AutoTokenizer } from '@huggingface/transformers';
import { DICTATIONS } from '../src/data/dictations.js';
import { A2_DICTATIONS } from '../src/data/adaptive.js';
import { speechTexts } from '../src/data/oral-lab.js';
import { splitKokoroText,samplesToWav,KOKORO_MODEL,KOKORO_REVISION } from '../src/services/kokoro-policy.js';
import { mkdir,writeFile,rename,readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
const clean=s=>String(s).trim().replace(/\s+/gu,' ');
const texts=[...new Set([...DICTATIONS,...A2_DICTATIONS].map(x=>clean(x.text)).concat(Object.entries(speechTexts()).filter(([id])=>id==='accent'||id.startsWith('sound:')).map(([,text])=>clean(text))))].slice(0,Number(process.env.KOKORO_STUDIO_LIMIT||10));
const voices=(process.env.KOKORO_STUDIO_VOICES||'bf_emma,af_heart').split(',');const out='public/media/kokoro';await mkdir(out,{recursive:true});
const [model,tokenizer]=await Promise.all([StyleTextToSpeech2Model.from_pretrained(KOKORO_MODEL,{dtype:'q8',device:'cpu',session_options:{intraOpNumThreads:4,interOpNumThreads:1}}),AutoTokenizer.from_pretrained(KOKORO_MODEL)]);const engine=new KokoroTTS(model,tokenizer);
const result=process.env.KOKORO_STUDIO_VOICES?JSON.parse(await readFile('src/data/kokoro-studio.json','utf8')):{revision:KOKORO_REVISION,voices:{}};
for(const voice of voices){
 let bank=0,bytes=0,parts=[];const index={};result.voices[voice]=index;
 const name=()=>`${voice}-${String(bank).padStart(2,'0')}.mp3`;
 const flush=async()=>{if(!parts.length)return;await writeFile(`${out}/${name()}`,Buffer.concat(parts));parts=[];bytes=0;bank++;};
 for(let i=0;i<texts.length;i++){
  const text=texts[i],audio=[];for(const chunk of splitKokoroText(text)){const r=await engine.generate(chunk,{voice,speed:1});audio.push(r.audio);}
  const wav=Buffer.from(await samplesToWav(audio).arrayBuffer());
  const proc=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-f','wav','-i','pipe:0','-c:a','libmp3lame','-b:a','48k','-f','mp3','pipe:1'],{input:wav,maxBuffer:4*1024*1024});
  if(proc.status||!proc.stdout?.length)throw Error(`Encodage échoué: ${voice} ${i}: ${proc.stderr}`);
  const mp3=proc.stdout;if(bytes+mp3.length>360000&&bytes)await flush();
  index[text]=[name(),bytes,mp3.length];parts.push(mp3);bytes+=mp3.length;
  if(i%3===0||i===texts.length-1)console.log(`${voice}: ${i+1}/${texts.length}`);
 }
 await flush();
}
const manifest='src/data/kokoro-studio.json';await writeFile(manifest+'.tmp',JSON.stringify(result));await rename(manifest+'.tmp',manifest);console.log('Pack prêt',texts.length,'textes par voix.');
