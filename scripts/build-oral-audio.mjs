// Rebuild the offline, synthetic US studio from the original lesson scripts.
// Requires FFmpeg compiled with libflite (voice slt) and libmp3lame.
import {mkdirSync,writeFileSync,mkdtempSync,readFileSync,rmSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {speechTexts} from '../src/data/oral-lab.js';
const dest=resolve('public/media/oral'),temp=mkdtempSync(join(tmpdir(),'lex-oral-'));
const rate=16000, bytesPerSecond=rate*2, maxSamples=rate*108;
const pre=Buffer.alloc(Math.round(.14*bytesPerSecond)),tail=Buffer.alloc(Math.round(.3*bytesPerSecond));
let index={},bank=1,parts=[],length=0;
mkdirSync(dest,{recursive:true});
const run=(args)=>{const r=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{maxBuffer:20*1024*1024});if(r.status!==0)throw Error(r.stderr.toString());};
const name=()=>`studio-${String(bank).padStart(2,'0')}.mp3`;
function flush(){if(!parts.length)return;const input=join(temp,'bank.pcm');writeFileSync(input,Buffer.concat(parts));run(['-f','s16le','-ar',String(rate),'-ac','1','-i',input,'-codec:a','libmp3lame','-b:a','32k',join(dest,name())]);bank++;parts=[];length=0;}
try{
 for(const [id,words] of Object.entries(speechTexts())){
  const input=join(temp,'text.txt'),output=join(temp,'speech.pcm');
  writeFileSync(input,words.replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/—/g,','));
  run(['-f','lavfi','-i',`flite=textfile=${input}:voice=slt`,'-ac','1','-ar',String(rate),'-f','s16le',output]);
  const raw=readFileSync(output);if(raw.length<bytesPerSecond*.1)throw Error('Empty clip '+id);
  const clip=Buffer.concat([pre,raw,tail]);if(length&&length+clip.length>maxSamples*2)flush();
  index[id]={bank:name(),start:Number((length/bytesPerSecond).toFixed(5)),duration:Number((clip.length/bytesPerSecond).toFixed(5))};
  parts.push(clip);length+=clip.length;
 }
 flush();
 const used=new Set(Object.values(index).map(x=>x.bank));
 for(const f of readdirSync(dest))if(/^studio-\d+\.mp3$/.test(f)&&!used.has(f))rmSync(join(dest,f));
 writeFileSync('src/data/oral-audio-index.json',JSON.stringify(index,null,2)+'\n');
 console.log(Object.keys(index).length+' utterances in '+used.size+' audio banks.');
}finally{rmSync(temp,{recursive:true,force:true});}
