import {goModule} from './navigation-helper.js';
import {test,expect} from '@playwright/test';
const nav=p=>goModule(p,'english');
test.beforeEach(async({page})=>{await page.route('https://**/*',r=>r.abort());await page.goto('/');});
test('Anglais général : catalogue, 4 niveaux et 4 disciplines, illustrations',async({page})=>{
 await nav(page);await expect(page.locator('#view-english')).toBeVisible();await expect(page.locator('[data-english-level]')).toHaveCount(4);await expect(page.locator('.english-category')).toHaveCount(4);
 await page.locator('[data-english-level="C1"]').click();await expect(page.locator('[data-english-open="c1-inversion"]')).toBeVisible();
 await page.locator('#english-search').fill('inversion emphatique');await expect(page.locator('.english-lesson-link')).toHaveCount(1);await page.locator('[data-english-open="c1-inversion"]').click();
 await expect(page.locator('.english-reader-hero img')).toBeVisible();await expect(page.locator('.english-rule')).toHaveCount(3);await expect(page.locator('.english-exercise')).toHaveCount(5);
});
test('Anglais général : erreur, nouvelle réponse, sauvegarde et reprise',async({page})=>{
 await nav(page);await page.locator('[data-english-open="a2-nouns"]').click();
 await page.locator('#english-answer-q1').fill('a');await page.locator('[data-english-exercise="q1"] button[type="submit"]').click();await expect(page.locator('#english-feedback-q1')).toContainText('À revoir');
 await page.locator('#english-answer-q1').fill('an');await page.locator('[data-english-exercise="q1"] button[type="submit"]').click();await expect(page.locator('#english-feedback-q1')).toContainText('Réponse reconnue');
 await expect(page.locator('#english-score')).toContainText('1/5');await expect(page.locator('#english-score')).toContainText('0 au premier essai');
 await page.locator('#english-draft').fill('My own paragraph.');await page.reload();await page.locator('header [data-english-open="a2-nouns"]').click();await expect(page.locator('#english-draft')).toHaveValue('My own paragraph.');await expect(page.locator('#english-score')).toContainText('1/5');
});
test('Anglais général : affichage mobile, ponctuation et tableau',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/?view=english');await expect(page.locator('#view-english')).toBeVisible();
 await page.locator('[data-english-open="a2-present"]').click();await expect(page.locator('.english-reference-table')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
 await page.locator('[data-english-back]').first().click();await page.locator('[data-english-open="a2-punctuation"]').click();
 await page.locator('#english-answer-q1').fill('i study english on monday');await page.locator('[data-english-exercise="q1"] button[type="submit"]').click();await expect(page.locator('#english-feedback-q1')).toContainText('À revoir');
});

test('Nouveau manuel : syntaxe, schéma, lecture et exercice distincts',async({page})=>{
 await nav(page);await expect(page.locator('.english-lesson-link')).toHaveCount(18);
 await page.locator('[data-english-subject="syntax"]').click();await expect(page.locator('.english-category')).toHaveCount(1);
 await page.locator('[data-english-open="a2-sentence-order"]').click();await expect(page.locator('.english-syntax-diagram')).toBeVisible();
 await expect(page.locator('.english-worked-examples article')).toHaveCount(2);await expect(page.locator('[data-english-audio]')).toHaveCount(0);
 await page.locator('[data-english-read]').click();await expect(page.locator('[data-english-read]')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#english-score')).toContainText('0/5');
 await page.locator('[data-english-back]').first().click();await expect(page.locator('.english-study-summary')).toContainText('1/18 chapitres marqués lus');
 await page.reload();await page.locator('[data-english-open="a2-sentence-order"]').first().click();await expect(page.locator('[data-english-read]')).toHaveAttribute('aria-pressed','true');
 await page.setViewportSize({width:360,height:800});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(361);
});
