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
 await expect(page.locator('.english-worked-examples article')).toHaveCount(2);await expect(page.locator('[data-english-audio^="rule-"]')).toHaveCount(3);
 await page.locator('[data-english-read]').click();await expect(page.locator('[data-english-read]')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#english-score')).toContainText('0/5');
 await page.locator('[data-english-back]').first().click();await expect(page.locator('.english-study-summary')).toContainText('1/18 chapitres marqués lus');
 await page.reload();await page.locator('[data-english-open="a2-sentence-order"]').first().click();await expect(page.locator('[data-english-read]')).toHaveAttribute('aria-pressed','true');
 await page.setViewportSize({width:360,height:800});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(361);
});

test('Chaque niveau possède 18 vignettes distinctes ; le lecteur affiche sa propre illustration',async({page})=>{
 await nav(page);
 const srcs=new Set();
 for(const level of ['A2','B1','B2','C1']){
  await page.locator('[data-english-level="'+level+'"]').click();
  const tiles=page.locator('.english-chapter-thumb');
  await expect(tiles).toHaveCount(18);
  for(const src of await tiles.evaluateAll(imgs=>imgs.map(img=>img.getAttribute('src'))))srcs.add(src);
  const tile=tiles.first();await tile.scrollIntoViewIfNeeded();await expect.poll(()=>tile.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
 }
 expect(srcs.size).toBe(72);
 const lesson=page.locator('[data-english-open="c1-inversion"]');await lesson.click();
 const art=page.locator('.english-reader-hero img');
 await expect(art).toHaveAttribute('src','./media/english/chapters/c1-inversion.webp');await expect(art).toHaveAttribute('alt',/séminaire/);await expect.poll(()=>art.evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
 await page.setViewportSize({width:320,height:780});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
});
test('Illustrations précachées : consultation hors ligne d’un chapitre non encore ouvert',async({page,context})=>{
 test.skip(process.env.LEX_TEST_DEV==='1','Uses production service worker.');
 await nav(page);await page.evaluate(()=>navigator.serviceWorker.ready);
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const cached=await page.evaluate(async()=>{
  const keys=await caches.keys();let entries=[];
  for(const key of keys){if(key.startsWith('lexascend-offline-studio'))continue;const cache=await caches.open(key);entries.push(...(await cache.keys()).map(r=>r.url));}
  return new Set(entries.filter(url=>url.includes('/media/english/chapters/')&&url.endsWith('.webp'))).size;
 });
 expect(cached).toBe(72);
 await context.setOffline(true);
 await page.locator('[data-english-level="C1"]').click();await page.locator('[data-english-open="c1-editing"]').click();
 const picture=page.locator('.english-reader-hero img');
 await expect.poll(()=>picture.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
 await context.setOffline(false);
});
