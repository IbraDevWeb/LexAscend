import {test,expect} from '@playwright/test';
const action=(p,a)=>p.locator('[data-oral-action="'+a+'"]');
test.beforeEach(async({page})=>{
 await page.route('https://**/*',r=>r.abort());
 await page.addInitScript(()=>{
  window.AudioContext=class{
   state='running';destination={};async decodeAudioData(){return {duration:1000};}
   createBufferSource(){return {playbackRate:{value:1},connect(){},disconnect(){},stop(){clearTimeout(this.timer);},start(){this.timer=setTimeout(()=>this.onended?.(),90);}};}
   async close(){} async resume(){}
  };
 });
});
test('Écoute sans transcription et correction : preuve objective, premier essai conservé',async({page})=>{
 await page.goto('/?view=conversation');await expect(page.locator('#oral-lab-root')).toBeVisible();
 await expect(page.locator('[data-lab-phoneme]')).toHaveCount(44);
 await page.locator('[data-lab-level="A2"]').click();await page.locator('[data-lab-tab="listening"]').click();
 await page.locator('[data-lab-item="station"]').click();
 await expect(page.locator('[data-oral-transcript]')).toBeHidden();await expect(action(page,'submit')).toBeDisabled();
 await page.locator('[data-oral-voice]').selectOption('offline');await action(page,'play').click();await expect(action(page,'submit')).toBeEnabled();
 await page.locator('input[name="oral-answer-0"][value="1"]').check();await page.locator('input[name="oral-answer-1"]').fill('10:15');
 await action(page,'submit').click();await expect(page.locator('[data-oral-feedback]')).toContainText('2/2');
 const attempts=await page.evaluate(()=>JSON.parse(localStorage.getItem('lexascend_state_v3')).profile.adaptive.attempts);
 expect(attempts.find(a=>a.key==='oral:listen:station').result).toEqual({type:'objective',score:100});
});
test('Mobile : transcription assistée, podcasts segmentés et atlas des accents',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/?view=conversation');
 await page.locator('[data-lab-level="A2"]').click();await page.locator('[data-lab-tab="listening"]').click();await page.locator('#oral-lab-content [data-lex-study-contents] summary').click();await page.locator('[data-lab-item="station"]').click();
 await action(page,'transcript').click();await expect(page.locator('[data-oral-transcript]')).toBeVisible();await page.locator('[data-oral-voice]').selectOption('offline');await action(page,'play').click();await expect(action(page,'submit')).toBeEnabled();
 await page.locator('input[name="oral-answer-0"][value="1"]').check();await page.locator('input[name="oral-answer-1"]').fill('10:15');await action(page,'submit').click();await expect(page.locator('[data-oral-feedback]')).toContainText('non noté');
 const result=await page.evaluate(()=>JSON.parse(localStorage.getItem('lexascend_state_v3')).profile.adaptive.attempts[0].result);expect(result).toEqual({type:'practice'});
 await page.locator('[data-lab-tab="podcasts"]').click();await action(page,'transcript').click();expect(await page.locator('[data-oral-segment]').count()).toBeGreaterThan(1);
 await page.locator('[data-lab-tab="accents"]').click();await expect(page.locator('.oral-accent-card')).toHaveCount(5);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('Accents : le menu suit les voix installées, et Flite ne devient pas un défaut',async({page})=>{
 await page.addInitScript(()=>{
  let voices=[];
  Object.defineProperty(window.speechSynthesis,'getVoices',{value:()=>voices,configurable:true});
  window.addTestVoice=()=>{voices=[{name:'US Natural',lang:'en-US',localService:true}];speechSynthesis.dispatchEvent(new Event('voiceschanged'));};
  localStorage.setItem('lexascend_oral_preferences_v1',JSON.stringify({voice:'offline',rate:1,level:'A2'}));
 });
 await page.goto('/?view=conversation');
 const menu=page.locator('[data-oral-voice]');
 await expect(menu).toHaveValue('kokoro-bf_emma');
 await expect(menu.locator('option[value="IE"]')).toHaveCount(0);
 await expect(menu.locator('option[value="gemini-IE"]')).toBeDisabled();
 await page.evaluate(()=>window.addTestVoice());
 await expect(menu.locator('option[value="US"]')).toHaveText(/US Natural/);
 await expect(menu).toHaveValue('kokoro-bf_emma');
});
test('Clé locale : studio américain disponible sans voix système',async({page})=>{
 await page.addInitScript(()=>{
  localStorage.setItem('lexascend_user_gemini_key','TEST_ONLY');
  Object.defineProperty(window.speechSynthesis,'getVoices',{value:()=>[],configurable:true});
 });
 await page.goto('/?view=conversation');
 await expect(page.locator('[data-oral-voice] option[value="gemini-US"]')).toBeEnabled();
 await page.locator('[data-lab-tab="accents"]').click();
 for(const region of ['GB','US','IE','AU','SCT']){
  await expect(page.locator('[data-lab-accent="gemini-'+region+'"]')).toBeEnabled();
  await expect(page.locator('[data-lab-accent="'+region+'"]')).toBeDisabled();
 }
});
