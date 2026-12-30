import {test,expect} from '@playwright/test';
import {taskFor} from '../src/services/adaptive-engine.js';
const key='lexascend_state_v3', nav=(page,v)=>page.locator('#lex-sidebar [data-view="'+v+'"].nav-btn').click();
test.beforeEach(async({page})=>page.route('https://**/*',r=>r.abort()));
test('Le compteur Cr est visible sur tous les onglets et reflète le coffre',async({page})=>{
 await page.goto('/');await nav(page,'rewards');
 await expect(page.locator('#rwd-credits')).toHaveText('50 Cr');
 await page.locator('#btn-claim-chest').click();
 const balance=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).profile.credits,key);
 expect(balance).toBeGreaterThan(50);
 for(const t of ['shop','badges','cases','rituals']){
  await page.locator('[data-rwdtab="'+t+'"]').click();
  await expect(page.locator('#rwd-credits')).toHaveText(balance.toLocaleString('fr-FR')+' Cr');
 }
 await page.reload();await expect(page.locator('#rwd-credits')).toHaveText(balance.toLocaleString('fr-FR')+' Cr');
});
test('Navigation, fil d’Ariane, section repliable, mode lecture et fiche R/V',async({page})=>{
 await page.goto('/');
 const group=page.locator('.lex-nav-group').nth(1);
 await group.locator('button.lex-nav-group-toggle').click();
 await expect(group.locator('.lex-nav-group-toggle')).toHaveAttribute('aria-expanded','false');
 await group.locator('button.lex-nav-group-toggle').click();
 await nav(page,'watch');await expect(page.locator('#lex-breadcrumb-home')).toBeVisible();
 await page.locator('#lex-global-header [data-lex-reading]').click();
 await expect(page.locator('#lex-sidebar')).toBeHidden();
 await page.keyboard.press('Escape');await expect(page.locator('#lex-sidebar')).toBeVisible();
 await nav(page,'flashcards');
 await page.locator('#fc-scene').focus();await page.keyboard.press('Space');
 await expect(page.locator('#fc-inner')).toHaveClass(/is-flipped/);
 await expect(page.locator('.fc-front')).toHaveAttribute('aria-hidden','true');
 await expect(page.locator('.fc-back')).toHaveAttribute('aria-hidden','false');
 await page.locator('#lex-breadcrumb-home').click();await expect(page.locator('#view-dashboard')).toBeVisible();
});
test('Justesse et fin de séance : progression issue des activités, aucun bonus',async({page})=>{
 await page.goto('/');await page.locator('#btn-start-guided').click();
 await page.locator('#coach-focus').selectOption('grammar');await page.locator('#coach-minutes').selectOption('10');await page.locator('#coach-start').click();
 const initial=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).profile,key);
 for(const [i,x] of initial.adaptive.session.steps.entries()){
  const t=taskFor(x.key);await page.locator('[data-coach-choice="'+t.a+'"]').click();
  await expect(page.locator('.lex-valid-mark')).toHaveCount(1);
  await expect(page.locator('.lex-frieze-step[data-state=done]')).toHaveCount(i+1);
  await page.locator('#coach-next').click();
 }
 await expect(page.locator('.lex-book-glyph')).toBeVisible();
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).profile.credits,key)).toBe(initial.credits);
});
test('Mobile : mode lecture accessible, mouvement réduit et pas de débordement',async({page})=>{
 await page.setViewportSize({width:320,height:740});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
 await page.locator('#btn-mob-more').click();await page.locator('#mob-drawer [data-view="watch"]').click();
 await expect(page.locator('#lex-mobile-breadcrumb')).toBeVisible();
 await page.locator('#lex-mobile-breadcrumb [data-lex-reading]').click();
 await expect(page.locator('#mob-nav')).toBeHidden();await expect(page.locator('#lex-mobile-breadcrumb [data-lex-reading]')).toContainText('Quitter');
 await page.locator('#lex-mobile-breadcrumb [data-lex-reading]').click();
 await expect(page.locator('#mob-nav')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 await expect(page.locator('.lex-fleeting-pixel')).toHaveCount(0);
});
