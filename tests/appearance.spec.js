import {test,expect} from '@playwright/test';
import {VIEWS} from '../src/config/settings.js';
test.beforeEach(async({page})=>{await page.route('https://**/*',r=>r.abort());await page.emulateMedia({colorScheme:'light',reducedMotion:'reduce'});});
test('desktop: dark switch, local persistence, course, light and system',async({page})=>{
 await page.goto('/?view=english');
 const root=page.locator('html'),toggle=page.locator('#btn-hdr-appearance');
 await expect(root).toHaveAttribute('data-theme','oxford');await toggle.click();
 await expect(root).toHaveAttribute('data-theme','edition-night');
 await expect(page.locator('body')).toHaveCSS('background-color','rgb(23, 25, 30)');
 await expect(toggle).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content','#17191e');
 await page.locator('[data-english-open="a2-present"]').click();
 await expect(page.locator('#view-english')).toBeVisible();
 await page.reload();await expect(root).toHaveAttribute('data-theme','edition-night');
 await toggle.click();await expect(root).toHaveAttribute('data-theme','oxford');
 await page.locator('#btn-open-profile').click();await page.locator('#settings-tab-appearance').click();await page.locator('#prof-appearance').selectOption('system');
 await page.emulateMedia({colorScheme:'dark'});await expect(root).toHaveAttribute('data-theme','edition-night');
});
for(const width of [320,390]){
 test('mobile: appearance, culture, full-width navigation at '+width+'px',async({page})=>{
  await page.setViewportSize({width,height:844});await page.goto('/?view=culture');
  await page.locator('#btn-mob-more').click();
  await page.locator('[data-appearance-choice=dark]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','edition-night');
  await expect(page.locator('[data-appearance-choice=dark]')).toHaveAttribute('aria-pressed','true');
  await page.locator('#btn-mob-close').click();
  await expect(page.locator('#culture-grid .academy-card').first()).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  if(width===320)await expect(page.locator('#btn-hdr-appearance')).toBeHidden();
  else await expect(page.locator('#btn-hdr-appearance')).toBeVisible();
 });
}
test('all sections use dark variables and retain no horizontal page overflow on mobile',async({page})=>{
 test.setTimeout(90000);await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>localStorage.setItem('lexascend_appearance_v1','dark'));
 for(const view of Object.keys(VIEWS)){
  await page.goto('/?view='+view);
  await expect(page.locator('#view-'+view)).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme','edition-night');
  await expect(page.locator('body')).toHaveCSS('color','rgb(238, 234, 224)');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth),view).toBeLessThanOrEqual(391);
 }
});
