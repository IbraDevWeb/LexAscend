import {goModule} from './navigation-helper.js';
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { DICTATIONS } from '../src/data/dictations.js';

const storageKey = 'lexascend_state_v3';
const nav=goModule;
const saved = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey);

test.beforeEach(async ({ page }) => {
  // All tests are isolated: never call a real paid API or external image host.
  await page.route('https://**/*', route => route.abort());
});

test('16 écrans, compilation CSS et navigation sans erreur JS', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/');
  await expect(page.locator('#side-fc-due')).toHaveText('64');
  await expect(page.locator('#dash-greet')).toContainText('Bienvenue sur LexAscend');
  await expect(page.locator('aside')).toHaveCSS('display','flex');
  await expect(page.locator('aside')).toHaveCSS('width','240px');
  const views = ['dashboard','coach','pedagogy','rewards','foundations','english','moocs','culture','reference','watch','exercises','flashcards','dictation','conversation','errors','leaderboard'];
  for (const view of views) {
    await nav(page, view);
    await expect(page.locator('#view-' + view)).toBeVisible();
    await expect(page.locator('.view-section:not(.hidden)')).toHaveCount(1);
  }
  expect(errors).toEqual([]);
});

test('QCM, carnet d’erreurs, XP, fiches et persistance après actualisation', async ({ page }) => {
  await page.goto('/');
  await nav(page,'exercises');
  await page.locator('.btn-ex-opt[data-qok="0"]').first().click();
  await expect(page.locator('#ex-fb')).toBeVisible();
  await expect(page.locator('#side-err-cnt')).toHaveText('1');
  await page.locator('.btn-ex-opt[data-qok="1"]').click();
  await expect(page.locator('#ex-fb')).toContainText('Exact');
  await nav(page,'flashcards');
  await page.locator('#fc-scene').click();
  await expect(page.locator('#fc-inner')).toHaveClass(/is-flipped/);
  await page.locator('.btn-fc-rate[data-rate="master"]').click();
  await expect(page.locator('#side-fc-due')).toHaveText('63');
  const profile = (await saved(page)).profile;
  expect(profile.xp).toBeGreaterThan(0);
  expect(Object.keys(profile.exMastered)).toHaveLength(1);
  expect(Object.values(profile.fcStatus)).toContain('master');
  await page.reload();
  await expect(page.locator('#side-fc-due')).toHaveText('63');
  await expect(page.locator('#kpi-xp')).toHaveText(String(profile.xp));
});

test('MOOC, examen blanc et dictée corrigée', async ({ page }) => {
  await page.goto('/');
  await nav(page,'moocs');
  await expect(page.locator('#mooc-grid')).toContainText('Common Law Foundations');
  await page.locator('#mooc-grid button[data-academy-open="us-labor"]').first().click();
  await expect(page.locator('#mooc-reader')).toBeVisible();
  for(let i=0;i<3;i++){
    for(let j=0;j<2;j++)await page.locator(`#mooc-reader [data-quiz="${j}"][data-option="0"]`).click();
    await page.locator('#mooc-reader [data-next]').click();
  }
  await page.locator('#mooc-reader [data-move="0"][data-dir="1"]').click();
  await page.locator('#mooc-reader [data-move="1"][data-dir="1"]').click();
  await page.locator('#mooc-reader [data-check-order]').click();
  expect(Object.keys((await saved(page)).profile.moocDone)).toHaveLength(1);
  await nav(page,'exercises');
  await page.locator('[data-extab="mock"]').click();
  await page.locator('#btn-mock-start').click();
  await expect(page.locator('#mock-timer')).toBeVisible();
  for(let i=0;i<15;i++) await page.locator('.btn-mk-opt').first().click();
  await expect(page.locator('#mock-box')).toContainText('Corrigé détaillé');
  expect((await saved(page)).profile.mockHistory).toHaveLength(1);
  await nav(page,'dictation');
  await page.locator('#btn-dict-reveal').click();
  await expect(page.locator('#dict-result')).toBeVisible();
  const reference = DICTATIONS[0].text;
  expect(typeof reference).toBe('string');
  await page.locator('#dict-input').fill(reference);
  await page.locator('#btn-dict-check').click();
  await expect(page.locator('#dict-result')).toContainText('100%');
});

test('Profil, sauvegarde JSON et import compatibles', async ({ page }) => {
  await page.goto('/');
  await page.locator('#btn-open-profile').click();
  await page.locator('#prof-name').fill('Test LexAscend');
  await page.locator('#settings-tab-advanced').click();
  await page.locator('#prof-apikey').fill('CLE-TEST-LOCALE');
  await page.locator('#btn-save-profile').click();
  await expect(page.locator('#side-name')).toHaveText('Test LexAscend');
  await page.locator('#btn-open-profile').click();
  await page.locator('#settings-tab-data').click();
  const [download] = await Promise.all([
    page.waitForEvent('download'), page.locator('#btn-export-json').click()
  ]);
  const json = JSON.parse(await readFile(await download.path(), 'utf8'));
  expect(json.profile.name).toBe('Test LexAscend');
  expect(JSON.stringify(json)).not.toContain('CLE-TEST-LOCALE');
  json.profile.name='Profil importé';
  json.profile.xp=123;
  await page.locator('#inp-import-json').setInputFiles({
    name:'lexascend-test.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(json))
  });
  await expect(page.locator('#side-name')).toHaveText('Profil importé');
  await expect(page.locator('#kpi-xp')).toHaveText('123');
  await page.reload();
  await expect(page.locator('#side-name')).toHaveText('Profil importé');
});

test('Gemini REST : test simulé de génération de réponse', async ({ page }) => {
  let requested = false;
  await page.route('https://generativelanguage.googleapis.com/**', async route => {
    if(route.request().method()==='OPTIONS') return route.fulfill({ status:204, headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type'} });
    expect(route.request().method()).toBe('POST');
    expect(route.request().postData()).toContain('Test message');
    requested = true;
    return route.fulfill({json:{candidates:[{content:{parts:[{text:JSON.stringify({reply:'This is a mocked legal answer.',upgradeC1:'Conseil simulé.'})}]}}]},headers:{'Access-Control-Allow-Origin':'*'}});
  });
  await page.goto('/');
  await nav(page,'conversation');
  await page.locator('[data-ctab="chat"]').click();
  await page.locator('#chat-input').fill('Test message');
  await page.locator('#btn-chat-send').click();
  await expect(page.locator('#view-conversation')).toContainText('This is a mocked legal answer.');
  expect(requested).toBeTruthy();
  expect((await saved(page)).profile.convCount).toBe(1);
});

test('Navigation mobile et recherche globale', async ({ page }) => {
  await page.setViewportSize({ width:390, height:844 });
  await page.goto('/');
  await expect(page.locator('#mob-nav')).toBeVisible();
  await expect(page.locator('#lex-sidebar')).toBeHidden();
  await page.locator('#btn-mob-more').click();await goModule(page,'moocs');
  await expect(page.locator('#view-moocs')).toBeVisible();
  await page.locator('#btn-mob-more').click();
  await expect(page.locator('#mob-drawer')).toBeVisible();
  await goModule(page,'reference');
  await expect(page.locator('#view-reference')).toBeVisible();
  await page.locator('#btn-hdr-search').click();
  await page.locator('#sr-input').fill('contract');
  await expect(page.locator('#modal-search')).toBeVisible();
});

test('Service Worker : page et JS/CSS disponibles hors ligne', async ({ page, context }) => {
  test.skip(process.env.LEX_TEST_DEV==='1','Service worker désactivé en développement');
  const errors=[];
  page.on('pageerror', e=>errors.push(e.message));
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const names = await page.evaluate(() => caches.keys());
  expect(names.some(name => name.startsWith('lexascend-shell:'))).toBeTruthy();
  await context.setOffline(true);
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.locator('#side-fc-due')).toHaveText('64');
  await nav(page,'flashcards');
  await expect(page.locator('#view-flashcards')).toBeVisible();
  await expect(page.locator('aside')).toHaveCSS('display','flex');
  expect(errors).toEqual([]);
});

test('Audio Gemini : lecture d’une dictée avec Interactions et PCM simulé', async ({ page }) => {
  let requested = false;
  await page.addInitScript(()=>{localStorage.setItem('lexascend_user_gemini_key','TEST_ONLY');localStorage.setItem('lexascend_audio_preferences_v1',JSON.stringify({engine:'gemini'}));});
  await page.route('https://generativelanguage.googleapis.com/**', async route => {
    const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type,x-goog-api-key'};
    if(route.request().method()==='OPTIONS') return route.fulfill({ status:204, headers });
    const body=JSON.parse(route.request().postData());
    expect(route.request().url()).toContain('/v1beta/interactions');
    expect(body.response_format.type).toEqual('audio');
    expect(body.input[0].content[0].annotations[0].type).toBe('speech_metadata');
    requested=true;
    const data=Buffer.alloc(48000).toString('base64');
    return route.fulfill({json:{status:'completed',steps:[{type:'model_output',content:[{type:'audio',mime_type:'audio/l16;rate=24000',data}]}]},headers});
  });
  await page.goto('/');
  await nav(page,'dictation');
  await page.locator('#btn-dict-play').click();
  await expect(page.locator('#dict-status')).toHaveText(/Lecture|Terminé/);
  expect(requested).toBeTruthy();
});

test('Firebase : initialisation et synchronisation simulées', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lexascend_firebase_cfg', JSON.stringify({apiKey:'MOCK',projectId:'test-only'}));
  });
  const fixtures={
    'firebase-app.js': 'export const initializeApp = cfg => ({cfg});',
    'firebase-auth.js': 'export const getAuth = () => ({currentUser:null}); export const signInAnonymously = async auth => {auth.currentUser={uid:"local-mock-user"};}; export const signInWithCustomToken = signInAnonymously;',
    'firebase-firestore.js': 'export const getFirestore = () => ({}); export const collection = (_db,...parts) => parts.join("/"); export const onSnapshot = (_ref, cb) => cb({forEach: fn=>fn({data:()=>({uid:"mock-partner",name:"Binôme de test",xp:42,firm:"Test"})})}); export const doc = (_db,...parts) => parts.join("/"); export const setDoc = async (ref, profile) => {window.__lexTestCloud={ref,name:profile.name,privateFields:["adaptive","pedagogy","assessmentHistory","assessmentSeen","onboarding","academy","english"].filter(k=>Object.hasOwn(profile,k))};};',
  };
  await page.route('https://www.gstatic.com/firebasejs/11.6.1/**', async route => {
    const name=route.request().url().split('/').pop();
    if(!fixtures[name]) return route.abort();
    return route.fulfill({body:fixtures[name],contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}});
  });
  await page.goto('/');
  await expect(page.locator('#dash-partner')).toContainText('Binôme de test');
  await page.locator('#btn-open-profile').click();
  await page.locator('#prof-name').fill('Profil cloud test');
  await page.locator('#btn-save-profile').click();
  await page.waitForFunction(()=>window.__lexTestCloud?.name==='Profil cloud test');
  await expect(page.locator('#sync-badge')).toContainText('Cloud + Local');
  expect(await page.evaluate(()=>window.__lexTestCloud.ref)).toContain('profiles/local-mock-user');
  expect(await page.evaluate(()=>window.__lexTestCloud.privateFields)).toEqual([]);
});

test('Le kit PWA exporte le véritable service worker compilé', async ({ page }) => {
  test.skip(process.env.LEX_TEST_DEV==='1','Le SW final est généré seulement au build');
  await page.goto('/');
  await page.locator('#btn-open-profile').click();
  await page.locator('#settings-tab-advanced').click();
  await page.locator('#modal-profile summary').filter({hasText:'Kit PWA'}).click();
  const [download] = await Promise.all([page.waitForEvent('download'),page.locator('#btn-dl-sw').click()]);
  const data = await readFile(await download.path(),'utf8');
  expect(data).toContain('const PRE_CACHE = [');
  expect(data).not.toContain('__LEXASCEND_BUILD_ID__');
  expect(data).toContain('./assets/index-');
});
