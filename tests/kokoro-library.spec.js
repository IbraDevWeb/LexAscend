import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
test.skip(process.env.LEX_TEST_DEV!=='1','Tests the unbundled audio module with controlled media.');
const idx=JSON.parse(readFileSync(new URL('../public/media/kokoro-library/af_heart.json',import.meta.url),'utf8'));
test('Fixed studio reads pre-rendered MP3 without creating Kokoro worker',async({page})=>{
 const text=Object.keys(idx.entries)[0];test.skip(!text,'No published clip in this checkout');
 await page.route('https://**/*',r=>r.abort());
 await page.addInitScript(()=>{
  window.workerCalls=0;window.audioCalls=0;
  window.Worker=class{constructor(){window.workerCalls++;throw Error('Local synthesis must not start for a pre-rendered clip');}};
  window.Audio=class{
   play(){window.audioCalls++;setTimeout(()=>this.onended?.(),20);return Promise.resolve();}pause(){}
  };
 });
 await page.goto('/?view=dashboard');
 const result=await page.evaluate(async(text)=>{
  const {getStudioClip}=await import('/src/services/kokoro-studio.js');
  const {playTTSParts}=await import('/src/services/audio.js');
  const clip=await getStudioClip(text,'af_heart');
  const ok=await playTTSParts(text,'kokoro-af_heart');
  return {type:clip?.type,size:clip?.size,ok,workerCalls:window.workerCalls,audioCalls:window.audioCalls};
 },text);
 expect(result.type).toBe('audio/mpeg');expect(result.size).toBe(idx.entries[text][2]);
 expect(result.ok).toBe(true);expect(result.workerCalls).toBe(0);expect(result.audioCalls).toBe(1);
});
