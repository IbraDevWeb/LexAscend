// Optional, explicit generation of a complete offline studio using YOUR Gemini key.
// Runs locally; do not commit keys or cache. Each region is 145 billable requests.
// Requires Node 20+, FFmpeg and ffprobe. No Flite substitution or partial publication.
import {mkdirSync,writeFileSync,readFileSync,existsSync,renameSync,mkdtempSync,rmSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {speechTexts} from '../src/data/oral-lab.js';
import {GEMINI_TTS_MODEL} from '../src/config/settings.js';
import {VOICE_PROFILES,buildTTSRequest,readTTSResponse,GEMINI_INTERACTIONS_ENDPOINT,TTS_REVISION} from '../src/services/voice-policy.js';
const args=process.argv.slice(2),region=args[args.indexOf('--accent')+1];
if(!args.includes('--accent')||!Object.hasOwn(VOICE_PROFILES,region)){
 console.error('Usage: npm run studio:build -- --accent US [--dry-run] (GB, US, IE, AU, SCT)');process.exit(1);
}
const entries=Object.entries(speechTexts()),voice=VOICE_PROFILES[region].voice;
console.log(region+' · '+voice+' · '+entries.length+' extraits, jusqu’à '+entries.length+' appels TTS hors cache.');
if(args.includes('--dry-run'))process.exit(0);
const key=process.env.GEMINI_API_KEY?.trim();
if(!key){console.error('Définissez GEMINI_API_KEY dans votre terminal.');process.exit(1);}
const run=(bin,args)=>{const r=spawnSync(bin,args,{encoding:'utf8',maxBuffer:10*1024*1024});if(r.status!==0)throw Error(bin+' a échoué. Vérifiez son installation et le fichier audio.');return r.stdout;};
run('ffmpeg',['-version']);run('ffprobe',['-version']);
const dest=resolve('public/media/oral'),cache=resolve('.studio-cache'),manifest=resolve('src/data/natural-studio-index.json');
mkdirSync(dest,{recursive:true});mkdirSync(cache,{recursive:true});
const temp=mkdtempSync(join(tmpdir(),'lex-natural-'));
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function fetchClip(text){
 const body=buildTTSRequest(GEMINI_TTS_MODEL,text,voice,region);
 for(let attempt=0;attempt<3;attempt++){
  const res=await fetch(GEMINI_INTERACTIONS_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify(body),signal:AbortSignal.timeout(120000)});
  if(res.ok){
   const part=readTTSResponse(await res.json()),wav=Buffer.from(part.data,'base64');
   if(wav.length<100||wav.toString('ascii',0,4)!=='RIFF'||wav.toString('ascii',8,12)!=='WAVE')throw Error('Studio : format WAV invalide.');
   return wav;
  }
  if((res.status===429||res.status>=500)&&attempt<2){await delay(4000*(attempt+1));continue;}
  throw Error('Gemini TTS HTTP '+res.status+' ; génération interrompue (cache conservé).');
 }
 throw Error('Studio indisponible.');
}
try{
 const index={},bankParts=[],rate=24000,bps=rate*2,limit=108*bps;
 let bank=1,length=0;
 const name=()=>`natural-${region}-${String(bank).padStart(2,'0')}.mp3`;
 const flush=()=>{if(!bankParts.length)return;const inFile=join(temp,'bank.pcm');writeFileSync(inFile,Buffer.concat(bankParts));run('ffmpeg',['-v','error','-y','-f','s16le','-ar',String(rate),'-ac','1','-i',inFile,'-codec:a','libmp3lame','-b:a','80k',join(temp,name())]);bank++;length=0;bankParts.length=0;};
 const input=join(temp,'voice.wav'),pcm=join(temp,'voice.pcm');
 for(const [i,[id,text]] of entries.entries()){
  const hash=createHash('sha256').update(JSON.stringify([TTS_REVISION,GEMINI_TTS_MODEL,region,voice,text])).digest('hex');
  const file=join(cache,hash+'.wav');const wav=existsSync(file)?readFileSync(file):await fetchClip(text);
  writeFileSync(input,wav);run('ffmpeg',['-v','error','-y','-i',input,'-ac','1','-ar',String(rate),'-f','s16le',pcm]);
  const raw=readFileSync(pcm);if(raw.length<bps*.1||raw.length%2)throw Error('Extrait trop court ou invalide : '+id);
  if(!existsSync(file))writeFileSync(file,wav);
  const clip=Buffer.concat([Buffer.alloc(Math.round(.14*bps)),raw,Buffer.alloc(Math.round(.3*bps))]);
  if(length&&length+clip.length>limit)flush();
  index[id]={bank:name(),start:Number((length/bps).toFixed(5)),duration:Number((clip.length/bps).toFixed(5))};
  bankParts.push(clip);length+=clip.length;
  console.log(`[${i+1}/${entries.length}] ${id}`);
 }
 flush();
 const used=new Set(Object.values(index).map(x=>x.bank));
 for(const b of used){
  const seconds=Number(run('ffprobe',['-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',join(temp,b)]));
  const end=Math.max(...Object.values(index).filter(x=>x.bank===b).map(x=>x.start+x.duration));
  if(!Number.isFinite(seconds)||seconds+.1<end)throw Error('Banque incomplète : '+b);
 }
 const all=JSON.parse(readFileSync(manifest,'utf8'));all[region]=index;
 // Copy validated assets before publishing the new manifest.
 for(const b of used)writeFileSync(join(dest,b),readFileSync(join(temp,b)));
 writeFileSync(manifest+'.tmp',JSON.stringify(all,null,2)+'\n');renameSync(manifest+'.tmp',manifest);
 console.log('Studio '+region+' prêt : '+entries.length+' extraits, '+used.size+' banques. Écoutez et vérifiez les accents avant de publier, puis npm run prepare:pages.');
}finally{rmSync(temp,{recursive:true,force:true});}
