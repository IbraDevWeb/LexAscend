import {test,expect} from '@playwright/test';
import {taskFor} from '../src/services/adaptive-engine.js';
const profile=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('lexascend_state_v3')).profile);
test.beforeEach(async({page})=>{await page.route('https://**/*',r=>r.abort());});
test('Programme visible avant le lancement, pause et reprise du même itinéraire',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/?view=coach');
 await expect(page.locator('#coach-plan-preview')).toContainText('Votre objectif');
 await page.locator('#coach-focus').selectOption('grammar');
 await page.locator('#coach-minutes').selectOption('10');
 const rows=page.locator('#coach-plan-preview [data-daily-key]');
 const keys=await rows.evaluateAll(xs=>xs.map(x=>x.dataset.dailyKey));
 expect(keys.length).toBeGreaterThan(0);
 expect((await profile(page)).adaptive.session).toBeNull();
 await page.locator('#coach-start').click();
 const s=(await profile(page)).adaptive.session;expect(s.steps.map(x=>x.key)).toEqual(keys);
 const t=taskFor(keys[0]);
 await page.locator('[data-coach-choice="'+t.a+'"]').click();await page.locator('#coach-next').click();
 await page.locator('#coach-pause').click();await page.locator('#coach-confirm-pause').click();
 await expect(page.locator('#dash-guided-label')).toHaveText('Reprendre ma séance');
 await expect(page.locator('#dash-plan-preview')).toContainText('À reprendre');
 await page.locator('#btn-start-guided').click();
 expect((await profile(page)).adaptive.session.id).toBe(s.id);
 for(const step of s.steps.slice(1)){await page.locator('[data-coach-choice="'+taskFor(step.key).a+'"]').click();await page.locator('#coach-next').click();}
 await expect(page.locator('.daily-outcome')).toContainText('100 %');
 await expect(page.locator('#coach-start')).toContainText('supplémentaire');
 await expect(page.locator('.daily-week-check')).toBeVisible();
 expect(errors).toEqual([]);
});
test('Aperçu et calendrier lisibles sur écran étroit, sans défilement horizontal',async({page})=>{
 await page.setViewportSize({width:320,height:740});await page.goto('/?view=coach');
 await page.locator('#coach-minutes').selectOption('45');
 await expect(page.locator('#coach-plan-preview')).toContainText('Plan de séance');
 await expect(page.locator('.daily-week-day')).toHaveCount(7);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
