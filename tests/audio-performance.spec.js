import {test,expect} from '@playwright/test';
test.skip(process.env.LEX_TEST_DEV!=='1','Tests the unbundled audio module with controlled Worker and media doubles.');
test('Kokoro: playback starts before further generation, cached reread bypasses the worker, stop cancels',async({page})=>{
 await page.route('https://**/*',r=>r.abort());
 await page.addInitScript(()=>{
  window.audioTrace=[];
  const raw=new Uint8Array(100);raw[0]=82;raw[1]=73;raw[2]=70;raw[3]=70;
  window.Worker=class{
   postMessage(d){
    if(d.type==='generate'){window.audioTrace.push(['generate',d.text,d.id]);setTimeout(()=>{window.audioTrace.push(['generated',d.id]);this.onmessage?.({data:{id:d.id,type:'done',blob:new Blob([raw],{type:'audio/wav'})}});},120);}
    if(d.type==='cancel')window.audioTrace.push(['cancel',d.id]);
   }
   terminate(){}
  };
  window.Audio=class{
   paused=true;ended=false;
   play(){this.paused=false;window.audioTrace.push(['play']);this.timer=setTimeout(()=>{this.ended=true;this.paused=true;this.onended?.();},300);return Promise.resolve();}
   pause(){this.paused=true;clearTimeout(this.timer);window.audioTrace.push(['pause']);}
  };
 });
 await page.goto('/?view=dashboard');
 // Dev server serves the exact modular source; this test is run in dev mode.
 const result=await page.evaluate(async()=>{
  const {speakText,planTTSPlayback,stopAllAudio}=await import('/src/services/audio.js');
  const text=Array.from({length:11},(_,i)=>'Clause '+(i+1)+' requires the solicitor to draft a clear agreement.').join(' ')+' The parties signed it.';
  const chunks=planTTSPlayback(text,'kokoro-af_heart').chunks;
  await speakText(text,'kokoro-af_heart');const first=window.audioTrace.slice();
  const generatedBeforeReplay=first.filter(e=>e[0]==='generate').length;
  await speakText(text,'kokoro-af_heart');const all=window.audioTrace.slice();
  const pending=speakText('A new passage. '.repeat(50),'kokoro-af_heart');await new Promise(r=>setTimeout(r,40));stopAllAudio();await pending;
  return {chunks,first,generatedBeforeReplay,generatedAfterReplay:all.filter(e=>e[0]==='generate').length,after:window.audioTrace};
 });
 expect(result.chunks.length).toBeGreaterThan(1);expect(Math.max(...result.chunks.map(t=>t.length))).toBeLessThanOrEqual(150);
 expect(result.first.findIndex(e=>e[0]==='play')).toBeLessThan(result.first.findIndex(e=>e[0]==='generate'&&e[2]===2));
 expect(result.generatedBeforeReplay).toBe(result.chunks.length);
 expect(result.generatedAfterReplay).toBe(result.generatedBeforeReplay);
 expect(result.after.some(e=>e[0]==='cancel')).toBe(true);
});
