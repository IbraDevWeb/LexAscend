import {test,expect} from '@playwright/test';
const skip=()=>test.skip(process.env.LEX_TEST_DEV==='1','Production worker required');
async function ready(page){
 await page.goto('/');
 await page.waitForFunction(()=>navigator.serviceWorker.controller,{},{timeout:20000});
 await page.locator('#btn-open-profile').click();await page.locator('#settings-tab-audio').click();
 await expect(page.locator('#offline-app-status')).toHaveText('Cours et application prêts hors ligne',{timeout:20000});
}
const chapter='media/english/chapters/a2-nouns.webp';
test('Verified application: local inventory, network-free chapter, answer and reload on mobile',async({page,context})=>{
 skip();test.setTimeout(60000);
 await ready(page);
 await expect(page.locator('#offline-app-count')).toHaveText(/(\d+)\/\1 ressources présentes/);
 const exported=page.waitForEvent('download');await page.locator('#offline-app-backup').click();expect((await exported).suggestedFilename()).toMatch(/lexascend-.*\.json/);
 await page.locator('#btn-close-profile').click();
 await page.setViewportSize({width:360,height:800});
 await context.setOffline(true);
 await page.goto('/?view=english');
 await expect(page.locator('#lex-offline-notice')).toBeVisible();
 await page.locator('[data-english-open="a2-nouns"]').click();
 const image=page.locator('.english-reader-hero img');
 await expect.poll(()=>image.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
 await page.locator('#english-answer-q1').fill('an');
 await page.locator('[data-english-exercise="q1"] button[type="submit"]').click();
 await expect(page.locator('#english-score')).toContainText('1/5');
 await page.reload();await page.locator('[data-english-open="a2-nouns"]').first().click();
 await expect(page.locator('#english-score')).toContainText('1/5');
 await page.locator('#lex-offline-open').click();
 await expect(page.locator('#offline-app-status')).toHaveText('Cours et application prêts hors ligne');
 await expect(page.locator('#offline-app-repair')).toBeDisabled();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
test('Missing or unverified cache entries are detected and repaired without deleting audio',async({page,context})=>{
 skip();test.setTimeout(60000);
 await ready(page);
 const removed=await page.evaluate(async path=>{
  const shell=(await caches.keys()).find(n=>n.startsWith('lexascend-shell:'));
  const cache=await caches.open(shell),url=new URL(path,location.href);
  const old=await cache.match(url);if(!old?.headers.get('X-LexAscend-Shell-SHA'))return false;
  await cache.put(url,new Response('incorrect',{status:200}));
  const audio=await caches.open('lexascend-offline-studio-v1:'+location.origin+'/:bf_emma');
  await audio.put('/test-marker',new Response('keep'));
  return true;
 },chapter);
 expect(removed).toBe(true);
 await context.setOffline(true);
 await page.locator('#offline-app-check').click();
 await expect(page.locator('#offline-app-status')).toHaveText('Préparation incomplète');
 await expect(page.locator('#offline-app-repair')).toBeDisabled();
 await context.setOffline(false);
 await expect(page.locator('#offline-app-repair')).toBeEnabled();
 await page.locator('#offline-app-repair').click();
 await expect(page.locator('#offline-app-status')).toHaveText('Cours et application prêts hors ligne',{timeout:25000});
 const retained=await page.evaluate(async path=>{
  const names=await caches.keys(),cache=await caches.open(names.find(n=>n.startsWith('lexascend-shell:')));
  const audio=await caches.open('lexascend-offline-studio-v1:'+location.origin+'/:bf_emma');
  return {verified:!!(await cache.match(new URL(path,location.href)))?.headers.get('X-LexAscend-Shell-SHA'),audio:await (await audio.match('/test-marker')).text()};
 },chapter);
 expect(retained).toEqual({verified:true,audio:'keep'});
 await context.setOffline(true);
 await page.locator('#btn-close-profile').click();
 await page.goto('/?view=english');
 await page.locator('[data-english-open="a2-nouns"]').click();
 await expect.poll(()=>page.locator('.english-reader-hero img').evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
});
