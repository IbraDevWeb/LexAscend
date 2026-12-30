import {test,expect} from '@playwright/test';
import {VIEWS} from '../src/config/settings.js';
test.beforeEach(async({page})=>{await page.route('https://**/*',r=>r.abort());});
test('Mobile 390 px : navigation au pouce, menu complet, retour et rotation',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');
 await expect(page.locator('#lex-sidebar')).toBeHidden();
 await expect(page.locator('#mob-nav button')).toHaveCount(5);
 const navbar=await page.locator('#mob-nav').boundingBox();expect(navbar.height).toBeGreaterThanOrEqual(64);
 await page.locator('#btn-mob-more').click();await expect(page.locator('#mob-drawer')).toBeVisible();await expect(page.locator('#lex-main-wrapper')).toHaveJSProperty('inert',true);
 await expect(page.locator('#btn-mob-close')).toBeFocused();
 await expect(page.locator('#mob-drawer [data-view]')).toHaveCount(Object.keys(VIEWS).length);
 await page.locator('#mob-drawer [data-view="english"]').click();
 await expect(page.locator('#view-english')).toBeVisible();await expect(page.locator('#lex-main-wrapper')).toHaveJSProperty('inert',false);
 await page.locator('[data-english-open="a2-present"]').click();
 await expect(page.locator('.english-lesson-nav details')).not.toHaveAttribute('open','');
 await page.locator('.english-lesson-nav summary').click();await expect(page.locator('.english-lesson-nav details')).toHaveAttribute('open','');
 await page.locator('.english-lesson-nav a[href="#english-practice"]').click();
 await expect(page.locator('.english-lesson-nav details')).not.toHaveAttribute('open','');
 await expect(page.locator('#english-answer-q1')).toHaveCSS('font-size','16px');
 await page.setViewportSize({width:844,height:390});await expect(page.locator('#mob-nav')).toBeVisible();
 await page.setViewportSize({width:1366,height:920});await expect(page.locator('#mob-nav')).toBeHidden();await expect(page.locator('#lex-sidebar')).toBeVisible();
 await expect(page.locator('.english-lesson-nav details')).toHaveAttribute('open','');
});
test('Viewport 980 px imposé sur un écran tactile de 390 px : interface mobile, pas de sidebar',async({page})=>{
 await page.setViewportSize({width:980,height:2118});
 await page.addInitScript(()=>{Object.defineProperty(navigator,'maxTouchPoints',{value:5});Object.defineProperty(screen,'width',{value:390});Object.defineProperty(screen,'height',{value:844});});
 await page.goto('/');
 await expect(page.locator('html')).toHaveAttribute('data-lex-scaled','true');
 await expect(page.locator('#lex-sidebar')).toBeHidden();await expect(page.locator('#mob-nav')).toBeVisible();
 expect(await page.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).zoom))).toBeCloseTo(980/390,2);
 await page.locator('#btn-mob-more').click();await page.locator('#mob-drawer [data-view="conversation"]').click();
 await expect(page.locator('#view-conversation')).toBeVisible();
 await expect(page.locator('#oral-lab-content [data-lex-study-contents]')).not.toHaveAttribute('open','');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(981);
});
for(const width of [320,390,430]){
 test('Toutes les sections tiennent dans '+width+' px sans défilement horizontal global',async({page})=>{
  test.setTimeout(90000);await page.setViewportSize({width,height:844});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const view of Object.keys(VIEWS)){
   await page.goto('/?view='+view);await expect(page.locator('#view-'+view)).toBeVisible();
   expect(await page.evaluate(()=>document.documentElement.scrollWidth),view).toBeLessThanOrEqual(width+1);
  }
  expect(errors).toEqual([]);
 });
}

for(const forced of [false,true]){
 test('Culture : onglets et images dans la largeur '+(forced?'viewport forcé':'mobile natif'),async({page})=>{
  const width=forced?980:390;
  await page.setViewportSize({width,height:forced?2118:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  if(forced)await page.addInitScript(()=>{Object.defineProperty(navigator,'maxTouchPoints',{value:5});Object.defineProperty(screen,'width',{value:390});Object.defineProperty(screen,'height',{value:844});});
  await page.goto('/?view=culture');
  if(forced)await expect(page.locator('html')).toHaveAttribute('data-lex-scaled','true');
  await expect(page.locator('#view-culture')).toBeVisible();
  for(const name of ['essays','timeline','comm','essays']){
   const tab=page.locator('#cult-tab-'+name);
   await tab.click();
   await expect(tab).toHaveAttribute('aria-selected','true');
   await expect(tab).toBeVisible();
   await expect.poll(()=>page.evaluate(()=>{
    const track=document.querySelector('#view-culture .academy-tabs');
    const marker=track.querySelector('.lex-tab-marker');
    if(!marker||marker.hidden)return false;
    const t=track.getBoundingClientRect(),m=marker.getBoundingClientRect();
    const b=track.querySelector('[aria-selected="true"]');
    const a=b.getBoundingClientRect(),s=getComputedStyle(b);
    return m.left>=t.left-1&&m.right<=t.right+1&&m.left>=a.left-1&&m.right<=a.right+1&&Math.abs(m.bottom-a.bottom)<3&&s.color!==s.backgroundColor;
   })).toBe(true);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  }
  await expect(page.locator('#culture-grid .academy-card').first()).toBeVisible();
 });
}
