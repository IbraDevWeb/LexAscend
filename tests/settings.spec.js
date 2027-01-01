import {test,expect} from '@playwright/test';
const key='lexascend_state_v3';
test.beforeEach(async({page})=>page.route('https://**/*',r=>r.abort()));
test('settings categories keep drafts, keyboard navigation, and apply only next session settings',async({page})=>{
 await page.goto('/');
 await page.locator('#btn-open-profile').click();
 await expect(page.locator('#modal-profile')).toHaveJSProperty('open',true);
 await expect(page.locator('.settings-panel:not([hidden])')).toHaveCount(1);
 await expect(page.locator('#offline-studio-all')).toBeHidden();
 await page.locator('#prof-name').fill('Ibrahim');
 await page.locator('#settings-tab-identity').focus();await page.keyboard.press('ArrowDown');
 await expect(page.locator('#settings-tab-learning')).toHaveAttribute('aria-selected','true');
 await page.locator('#prof-level').selectOption('B2');
 await page.locator('#prof-target').selectOption('C1');
 await page.locator('#prof-minutes').selectOption('30');
 await page.locator('#prof-focus').selectOption('writing');
 await page.locator('#settings-tab-identity').click();await expect(page.locator('#prof-name')).toHaveValue('Ibrahim');
 await page.locator('#btn-save-profile').click();
 await expect(page.locator('#modal-profile')).toBeHidden();
 const p=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).profile,key);
 expect(p.name).toBe('Ibrahim');expect(p.adaptive.settings).toEqual({level:'B2',goal:'C1',minutes:30,focus:'writing'});
 await page.locator('#btn-open-profile').click();
 await page.keyboard.press('Escape');
 await expect(page.locator('#modal-profile')).toBeHidden();
 await expect(page.locator('#btn-open-profile')).toBeFocused();
});
for(const width of [320,390])test('mobile settings and quick downloads at '+width+'px',async({page})=>{
 await page.setViewportSize({width,height:844});await page.goto('/');
 await page.locator('#btn-mob-more').click();await page.locator('#btn-mob-profile').click();
 await expect(page.locator('#modal-profile')).toBeVisible();
 for(const tab of ['learning','appearance','audio','data','advanced','identity']){
  await page.locator('#settings-tab-'+tab).click();
  await expect(page.locator('#settings-'+tab)).toBeVisible();
  expect(await page.locator('.settings-content').evaluate(el=>el.scrollWidth<=el.clientWidth+1),tab).toBe(true);
  await expect(page.locator('#btn-save-profile')).toBeInViewport();
 }
 await page.locator('#btn-close-profile').click();
 await page.locator('#dash-downloads').click();
 await expect(page.locator('#settings-audio')).toBeVisible();
 await expect(page.locator('#offline-studio-all')).toBeVisible();
 await page.locator('#btn-close-profile').click();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
});
test('home can resume the actual last chapter and use focus mode without hiding the exit',async({page})=>{
 await page.goto('/?view=english');await page.locator('[data-english-open="a2-nouns"]').click();
 await page.locator('#lex-sidebar-nav [data-space="home"]').click();
 await expect(page.locator('#dash-english-label')).toHaveText('Reprendre mon cours');
 await expect(page.locator('#view-dashboard .shortcut-card')).toHaveCount(3);
 await page.locator('#dash-english-resume').click();
 await expect(page.locator('.english-reader-hero')).toBeVisible();
 await page.locator('#lex-sidebar-nav [data-space="practice"]').click();
 const focus=page.locator('#lex-global-header [data-lex-reading]');
 await expect(focus).toHaveText('Concentration');await focus.click();
 await expect(page.locator('#lex-sidebar')).toBeHidden();await expect(focus).toContainText('Quitter');
 await focus.click();await expect(page.locator('#lex-sidebar')).toBeVisible();
});
