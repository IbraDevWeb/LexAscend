import {test,expect} from '@playwright/test';
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('lexascend_state_v3')).profile);
test.beforeEach(async({page})=>{await page.route('https://**/*',r=>r.abort());await page.emulateMedia({reducedMotion:'reduce'});});
test('Cours → rappel actif → SM-2 → retour au chapitre exact',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/?view=english');
 await page.locator('[data-english-level=B1]').click();await page.locator('[data-english-open=b1-perfect]').first().click();
 await page.locator('[data-knowledge-rule="0"]').click();await page.locator('[data-knowledge-rule="0"]').click();
 const p=await saved(page);expect(p.knowledge.cards).toHaveLength(1);const c=p.knowledge.cards[0];expect(c.kind).toBe('recall');expect(p.adaptive.attempts).toHaveLength(0);
 await page.locator('#english-answer-q1').fill('bad answer');await page.locator('[data-english-exercise=q1] button[type=submit]').click();
 await page.locator('[data-knowledge-exercise=q1]').click();expect((await saved(page)).knowledge.cards).toHaveLength(2);
 await page.goto('/?view=coach');await expect(page.locator('#coach-knowledge')).toContainText('2 fiche(s)');
 await page.locator('#coach-knowledge-review').click();await expect(page.locator('#fc-front-text')).toHaveText(c.en);
 await expect(page.locator('.btn-fc-rate[data-rate=master]')).toBeDisabled();await expect(page.locator('#btn-fc-dir')).toBeDisabled();
 await page.locator('#fc-scene').click();await expect(page.locator('#fc-back-text')).toHaveText(c.fr);await page.locator('.btn-fc-rate[data-rate=master]').click();
 const after=await saved(page);expect(after.fcSM2[c.id].due).toBeTruthy();expect(after.adaptive.attempts).toHaveLength(1);await expect(page.locator('#knowledge-count')).toContainText('1 à réviser');
 await page.locator('#knowledge-all').click();await page.locator('#knowledge-search').fill('cadre terminé');await expect(page.locator('#fc-front-text')).toHaveText(c.en);
 await page.locator('[data-knowledge-origin]').first().click();await expect(page.locator('#english-root h1')).toContainText('Present perfect');
 expect(errors).toEqual([]);
});
test('Académie et bibliothèque → même bibliothèque de rappels, filtres et mobile sombre',async({page})=>{
 await page.setViewportSize({width:320,height:740});await page.emulateMedia({colorScheme:'dark'});
 await page.goto('/?view=moocs');await page.locator('#mooc-grid [data-academy-open=us-labor]').first().click();
 await page.locator('[data-term]').first().click();await page.locator('[data-term-add]').click();
 await page.goto('/?view=library');await page.locator('#doc-search').fill('Magna Carta');await page.locator('.doc-card [data-lib-action=open]').last().click();await page.locator('[data-lib-term]').first().click();await page.locator('[data-lib-action=term-add]').click();await page.locator('[data-lib-action=term-close]').click();
 const p=await saved(page);expect(Object.values(p.knowledge.links).flat().some(x=>x.type==='academy')).toBe(true);expect(Object.values(p.knowledge.links).flat().some(x=>x.type==='document')).toBe(true);
 await page.goto('/?view=flashcards');await page.locator('#knowledge-all').click();await page.locator('#knowledge-source-filter').selectOption('document');
 await expect(page.locator('#knowledge-origins')).toContainText('Magna Carta');expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 await page.locator('[data-knowledge-origin]').first().click();await expect(page.locator('#doc-reader-title')).toContainText('Magna Carta');
});
