import {test,expect} from '@playwright/test';
import {createFreshProfile} from '../src/state/profile.js';
import {dayKey,recordAttempt,taskFor} from '../src/services/adaptive-engine.js';
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('lexascend_state_v3')).profile);
const previous=n=>{const d=new Date();d.setDate(d.getDate()-n);return dayKey(d);};
async function seed(page){
 const profile=createFreshProfile();recordAttempt(profile.adaptive,'english:b1-perfect:q1',{type:'objective',score:0},previous(2));recordAttempt(profile.adaptive,'english:b1-perfect:q2',{type:'objective',score:0},previous(1));
 await page.addInitScript(p=>{if(!localStorage.getItem('lexascend_state_v3'))localStorage.setItem('lexascend_state_v3',JSON.stringify({profile:p}));},profile);
}
test.beforeEach(async({page})=>{await page.route('https://**/*',r=>r.abort());await page.emulateMedia({reducedMotion:'reduce'});});
test('Priorité réelle, réglage, aperçu et démarrage ciblé sans écraser le parcours',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await seed(page);await page.goto('/?view=coach');
 const panel=page.locator('#coach-personalization');
 await expect(panel).toContainText('Present perfect ou past simple');await expect(panel).toContainText('2 exercices différents encore en difficulté');
 await expect(page.locator('#coach-plan-preview')).toContainText('Autre exercice sur la même notion');
 await panel.locator('[data-personal-toggle]').uncheck();await expect(page.locator('#coach-plan-preview')).not.toContainText('Autre exercice sur la même notion');
 expect((await saved(page)).personalization.enabled).toBe(false);
 await panel.locator('[data-personal-toggle]').check();await expect(page.locator('#coach-plan-preview')).toContainText('Autre exercice sur la même notion');
 await panel.locator('[data-personal-preview]').click();
 const keys=await panel.locator('[data-personal-plan] [data-daily-key]').evaluateAll(xs=>xs.map(x=>x.dataset.dailyKey));
 expect(keys.length).toBe(5);expect((await saved(page)).adaptive.session).toBeNull();
 const settings=(await saved(page)).adaptive.settings;await panel.locator('[data-personal-launch]').click();
 const session=(await saved(page)).adaptive.session;expect(session.mode).toBe('personalized');expect(session.steps.map(x=>x.key)).toEqual(keys);expect((await saved(page)).adaptive.settings).toEqual(settings);
 await expect(page.locator('#coach-workspace')).toContainText('Révision ciblée');await expect(panel).toBeHidden();
 await page.locator('#coach-answer').fill(taskFor(keys[0]).answer);await page.locator('#coach-english-form button').click();
 await expect(page.locator('#coach-task')).toContainText('100 %');await page.locator('#coach-next').click();
 await page.locator('#coach-pause').click();await page.locator('#coach-confirm-pause').click();await page.locator('#btn-start-guided').click();
 expect((await saved(page)).adaptive.session.id).toBe(session.id);expect(errors).toEqual([]);
});
test('Nouveau profil sans fausse lacune',async({page})=>{
 await page.goto('/?view=coach');await expect(page.locator('#coach-personalization')).toContainText('Pas encore de difficulté observée');await expect(page.locator('[data-personal-preview]')).toHaveCount(0);
});
test('320 px et thème sombre : priorités et aperçu lisibles, carnet intégré',async({page})=>{
 await page.setViewportSize({width:320,height:740});await page.emulateMedia({colorScheme:'dark'});await seed(page);await page.goto('/?view=coach');
 await page.locator('#coach-personalization [data-personal-preview]').click();await expect(page.locator('[data-personal-launch]')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 await page.goto('/?view=pedagogy');await page.locator('[data-ped-tab=errors]').click();
 await expect(page.locator('#ped-personalization')).toContainText('Present perfect ou past simple');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
