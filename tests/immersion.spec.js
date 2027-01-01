import {test,expect} from '@playwright/test';
const action=(p,a)=>p.locator('[data-im-action="'+a+'"]');
const profile=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('lexascend_state_v3')).profile);
async function open(page,id='station'){
 await page.goto('/?view=conversation');
 await page.locator('[data-lab-level="A2"]').click();
 await page.locator('[data-lab-tab="immersion"]').click();
 await expect(page.locator('[data-im-open]')).toHaveCount(3);
 await page.locator('[data-im-open="'+id+'"]').click();
}
test.beforeEach(async({page})=>{await page.route('https://**/*',r=>r.abort());});
test('Réponse personnelle, branche réelle, reprise, synthèse et preuve sans score',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await open(page);await page.locator('[data-im-mode="writing"]').click();
 await page.locator('[data-im-route="1"]').click();
 await expect(action(page,'compare')).toBeDisabled();
 await page.locator('#im-reply').fill('Is the train still leaving at ten fifteen?');
 await action(page,'compare').click();await expect(page.locator('[data-im-feedback]')).toContainText('non noté');
 await action(page,'next').click();await expect(page.locator('[data-im-prompt]')).toContainText('five minutes late');
 await action(page,'pause').click();await page.reload();await page.locator('[data-lab-tab="immersion"]').click();await page.locator('[data-im-open="station"]').click();
 await page.locator('[data-im-mode="writing"]').click();await expect(page.locator('[data-im-prompt]')).toContainText('five minutes late');
 await page.locator('#im-reply').fill('Yes I have a suitcase.');await action(page,'compare').click();await action(page,'next').click();
 await expect(page.locator('[data-im-prompt]')).toContainText('platform six');
 await page.locator('#im-reply').fill('Platform six at ten twenty.');await action(page,'compare').click();await action(page,'next').click();
 await expect(page.locator('.im-summary')).toContainText('3/3');
 const p=await profile(page),a=p.adaptive.attempts.find(a=>a.key==='immersion:station:writing');
 expect(a.result).toEqual({type:'practice'});expect(p.immersion.records['immersion:station:writing'].step).toBe(3);
 expect(JSON.stringify(p)).not.toContain('Yes I have a suitcase');
 await action(page,'restart').click();await page.locator('[data-im-route="0"]').click();await page.locator('#im-reply').fill('Which platform is it?');await action(page,'compare').click();await action(page,'next').click();
 await expect(page.locator('[data-im-prompt]')).toContainText('ticket gates');expect(errors).toEqual([]);
});
test('Oral mobile : pas de validation sans enregistrement, transcription facultative, accès sans API',async({page})=>{
 await page.setViewportSize({width:320,height:740});
 await page.addInitScript(()=>{Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:()=>Promise.reject(new Error('Denied'))}});});
 await open(page,'cafe');await page.locator('[data-im-mode="speaking"]').click();
 await expect(page.locator('[data-im-prompt]')).toBeHidden();await expect(page.locator('[data-im-route="0"]')).toBeDisabled();
 await action(page,'transcript').click();await expect(page.locator('[data-im-prompt]')).toBeVisible();
 await page.locator('[data-im-route="0"]').click();await action(page,'record').click();await expect(page.locator('[data-im-status]')).toContainText('Microphone refusé');
 await expect(action(page,'compare')).toBeDisabled();
 expect((await profile(page)).adaptive.attempts).toHaveLength(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 await action(page,'pause').click();await page.locator('[data-im-mode="writing"]').click();await expect(page.locator('#im-reply')).toBeHidden();
 await page.locator('[data-im-route="1"]').click();await expect(page.locator('#im-reply')).toBeVisible();
});
test('La recommandation du parcours ouvre directement une situation au palier choisi',async({page})=>{
 await page.goto('/?view=coach');await page.locator('#coach-level').selectOption('C1');
 await page.locator('[data-curriculum-domain="immersion"]').click();await expect(page.locator('.im-brief')).toBeVisible();await expect(page.locator('[data-lab-level="C1"]')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('.im-brief')).toContainText('Reframing a negotiation');
});
test('Oral : une prise locale et sa réécoute débloquent la comparaison (microphone simulé)',async({page})=>{
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>{
   const ctx=new AudioContext(),osc=ctx.createOscillator(),gain=ctx.createGain(),dest=ctx.createMediaStreamDestination();gain.gain.value=.1;osc.connect(gain);gain.connect(dest);osc.start();await ctx.resume();
   const track=dest.stream.getAudioTracks()[0],stop=track.stop.bind(track);track.stop=()=>{stop();osc.stop();ctx.close();};return dest.stream;
  }}});
 });
 await open(page);await page.locator('[data-im-mode="speaking"]').click();
 for(let i=0;i<3;i++){
  await action(page,'transcript').click();if(i===0)await page.locator('[data-im-route="0"]').click();
  await action(page,'record').click();await expect(action(page,'stop-record')).toBeEnabled();
  await page.waitForTimeout(1400);await action(page,'stop-record').click();
  const audio=page.locator('[data-im-clip] audio');await expect(audio).toBeVisible({timeout:10000});
  await expect(action(page,'compare')).toBeDisabled();await audio.evaluate(a=>a.play());await expect(action(page,'compare')).toBeEnabled({timeout:10000});
  await action(page,'compare').click();await action(page,'next').click();
 }
 await expect(page.locator('.im-summary')).toContainText('3 échange(s) avec aide');
 const p=await profile(page);expect(p.adaptive.attempts.find(a=>a.key==='immersion:station:speaking').result).toEqual({type:'practice'});
});
