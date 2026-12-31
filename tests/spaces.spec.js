import {test,expect} from '@playwright/test';
import {SPACES} from '../src/config/spaces.js';
import {goModule} from './navigation-helper.js';
test.beforeEach(async({page})=>page.route('https://**/*',r=>r.abort()));
test('Desktop: six spaces, all modules, group selection, history and direct C1 assessment',async({page})=>{
 await page.goto('/');
 await expect(page.locator('#lex-sidebar-nav [data-space]')).toHaveCount(6);
 for(const space of SPACES){
  await page.locator('#lex-sidebar-nav [data-space="'+space.id+'"]').click();
  await expect(page.locator('#lex-space-nav [data-space-tabs="'+space.id+'"]')).toBeVisible();
  for(const mod of space.modules){
   await page.locator('#lex-space-nav [data-view="'+mod.view+'"]').click();
   await expect(page.locator('#view-'+mod.view)).toBeVisible();
   await expect(page.locator('#lex-sidebar-nav [data-space="'+space.id+'"]')).toHaveAttribute('aria-current','location');
   await expect(page.locator('#lex-space-nav [data-view="'+mod.view+'"]')).toHaveAttribute('aria-current','page');
  }
 }
 await goModule(page,'dictation');await goModule(page,'watch');
 await page.goBack();await expect(page.locator('#view-moocs')).toBeVisible();
 await page.goBack();await expect(page.locator('#view-dictation')).toBeVisible();
 await page.reload();await expect(page.locator('#view-dictation')).toBeVisible();
 await goModule(page,'pedagogy');await page.locator('#space-open-diagnostic').click();
 await expect(page.locator('#modal-diag')).toBeVisible();
});
test('Mobile dark: main actions, Plus, contextual tools and safe width',async({page})=>{
 await page.setViewportSize({width:320,height:740});await page.emulateMedia({colorScheme:'dark'});
 await page.goto('/');
 await expect(page.locator('#mob-nav [data-space]')).toHaveCount(4);
 await goModule(page,'conversation');await expect(page.locator('#mob-nav [data-space=practice]')).toHaveAttribute('aria-current','location');
 await goModule(page,'library');await expect(page.locator('#btn-mob-more')).toHaveAttribute('aria-current','location');
 await expect(page.locator('#lex-space-nav [data-view=library]')).toHaveAttribute('aria-current','page');
 await expect(page.locator('#mob-drawer')).toBeHidden();
 await goModule(page,'errors');await expect(page.locator('#view-errors')).toBeVisible();await expect(page.locator('#side-err-cnt')).toHaveText('0');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
});
