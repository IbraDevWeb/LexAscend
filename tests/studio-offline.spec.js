import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import expected from '../src/data/kokoro-offline-catalog.json' with {type:'json'};

const voice='af_heart',dir=new URL('../public/media/kokoro-library/',import.meta.url),original=JSON.parse(readFileSync(new URL(voice+'.json',dir),'utf8'));
// Use genuinely rendered sample MP3 clips, but split into independently
// addressable banks to exercise interrupted multi-bank downloads.
const entries={},files=new Map();
for(const [text,[file,start,len]] of Object.entries(original.entries).slice(0,3)){
 const b=readFileSync(new URL(file,dir)).subarray(start,start+len);
 const name=voice+'-'+createHash('sha256').update(b).digest('hex').slice(0,24)+'.mp3';
 entries[text]=[name,0,b.length];files.set(name,b);
}
const manifest={...original,entries};
const sourceCoverage={complete:false,digest:expected.digest,segments:expected.segments,coverage:{bf_emma:8,af_heart:Object.keys(entries).length}};
const keys=[...files.keys()];
test('download, interrupt, resume verified banks; offline read without model; delete',async({page,context})=>{
 test.skip(process.env.LEX_TEST_DEV!=='1','Tests the unbundled offline storage module.');
 test.skip(keys.length<3,'Needs three published clips.');
 let slow=true;const bankRequests=new Map();
 await page.route('https://**/*',r=>r.abort());
 await page.route('**/media/kokoro-library/**',async route=>{
  const name=new URL(route.request().url()).pathname.split('/').pop();
  if(name===voice+'.json')return route.fulfill({json:manifest});
  if(name==='coverage.json')return route.fulfill({json:sourceCoverage});
  if(!files.has(name))return route.continue();
  bankRequests.set(name,(bankRequests.get(name)||0)+1);
  if(slow&&name!==keys[0])await new Promise(r=>setTimeout(r,2000));
  try{await route.fulfill({body:files.get(name),contentType:'audio/mpeg'});}catch{}
 });
 await page.addInitScript(()=>{window.kokoroWorkers=0;window.Worker=class{constructor(){window.kokoroWorkers++;throw Error('No Kokoro worker expected.');}};});
 await page.goto('/?view=dashboard');
 await page.locator('#btn-open-profile').click();await page.locator('#settings-tab-audio').click();
 const row=page.locator('[data-offline-voice="'+voice+'"]');
 await expect(row.locator('[data-offline-download]')).toBeEnabled();
 await row.locator('[data-offline-download]').click();
 await expect(page.locator('#offline-studio-progress')).toContainText('1/3 banques');
 await page.locator('#offline-studio-stop').click();
 await expect(page.locator('#offline-studio-progress')).toContainText('interrompu');
 const count=bankRequests.get(keys[0]);
 slow=false;await row.locator('[data-offline-download]').click();
 await expect(row.locator('[data-pack-status]')).toContainText('Pack partiel prêt',{timeout:15000});
 expect(bankRequests.get(keys[0])).toBe(count);
 const text=Object.keys(entries)[0];
 // Import before disabling the network; the production app already bundles
 // these modules. Reading the stored clip must make no network call.
 await page.evaluate(async()=>{window.readStudio=(await import('/src/services/kokoro-studio.js')).getStudioClip;});
 await context.setOffline(true);
 const result=await page.evaluate(async text=>{const blob=await window.readStudio(text,'af_heart');return {size:blob?.size,type:blob?.type,workers:window.kokoroWorkers};},text);
 expect(result.size).toBe(entries[text][2]);expect(result.type).toBe('audio/mpeg');expect(result.workers).toBe(0);
 await context.setOffline(false);await row.locator('[data-offline-delete]').click();await row.locator('[data-offline-delete]').click();
 await expect(row.locator('[data-pack-status]')).not.toContainText('Pack partiel prêt');
 // Refresh creates an empty named cache; verify the banks themselves disappear.
 const countStored=await page.evaluate(async()=>{const names=await caches.keys();let total=0;for(const n of names.filter(x=>x.startsWith('lexascend-offline-studio-v1:')&&x.endsWith(':af_heart'))){const c=await caches.open(n);total+=(await c.keys()).filter(k=>k.url.endsWith('.mp3')).length;}return total;});
 expect(countStored).toBe(0);
});
test('production PWA: actual published pack survives an offline reload on mobile',async({page,context})=>{
 test.skip(process.env.LEX_TEST_DEV==='1','Uses the production service worker.');
 test.skip(!Object.keys(original.entries).length,'Requires published audio.');
 test.setTimeout(120000);
 await page.setViewportSize({width:390,height:844});await page.route('https://**/*',r=>r.abort());
 await page.goto('/?view=dashboard');
 await page.evaluate(()=>navigator.serviceWorker.ready);
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 // Desktop profile shortcut is hidden on mobile; use the actual tab menu.
 await page.locator('#btn-mob-more').click();await page.locator('#btn-mob-profile').click();await page.locator('#settings-tab-audio').click();
 const row=page.locator('[data-offline-voice="'+voice+'"]');
 await expect(row.locator('[data-offline-download]')).toBeEnabled({timeout:15000});
 await row.locator('[data-offline-download]').click();
 await expect(row.locator('[data-pack-status]')).toContainText(/Prêt hors ligne|Pack partiel prêt/,{timeout:90000});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await context.setOffline(true);
 await page.reload();
 await page.locator('#btn-mob-more').click();await page.locator('#btn-mob-profile').click();await page.locator('#settings-tab-audio').click();
 await expect(row.locator('[data-pack-status]')).toContainText(/Prêt hors ligne|Pack partiel prêt/,{timeout:15000});
 const n=await page.evaluate(async()=>{
  const keys=(await caches.keys()).filter(k=>k.startsWith('lexascend-offline-studio-v1:')&&k.endsWith(':af_heart'));
  let count=0;for(const k of keys){const c=await caches.open(k);count+=(await c.keys()).filter(x=>x.url.endsWith('.mp3')).length;}return count;
 });expect(n).toBeGreaterThan(0);
});
