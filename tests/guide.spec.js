import {test,expect} from '@playwright/test';
import {GUIDE_QUESTIONS,GUIDE_CHAPTERS} from '../src/data/guide-content.js';
import {createFreshProfile} from '../src/state/profile.js';
import {planSession} from '../src/services/adaptive-engine.js';
const key='lexascend_state_v3';
const saved=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).profile,key);
const next=page=>page.locator('#guide-next').click();
test.beforeEach(async({page})=>{
 await page.route('https://**/*',r=>r.abort());
 await page.emulateMedia({reducedMotion:'reduce',colorScheme:'light'});
});
test('new learner: first-run guide, manual B2 choice, all 18 sections and a real first session',async({page})=>{
 await page.goto('/');
 await expect(page.locator('#welcome-guide-intro')).toBeVisible();
 await expect(page.locator('#lex-guide')).toBeHidden();
 await page.locator('#welcome-guide-start').click();
 await expect(page.locator('#lex-guide')).toBeVisible();
 await expect(page.locator('#guide-title')).toBeFocused();
 await expect(page.locator('#guide-next')).toBeDisabled();
 await page.locator('[data-guide-level=B2]').click();await next(page);
 await page.locator('[data-guide-duration="10"]').click();
 await page.locator('#guide-focus').selectOption('grammar');
 await expect(page.locator('#guide-goal')).toHaveValue('C1');await next(page);
 const seen=[];
 for(const chapter of GUIDE_CHAPTERS){
  const cards=page.locator('[data-guide-section]');
  await expect(cards).toHaveCount(chapter.sections.length);
  seen.push(...await cards.evaluateAll(els=>els.map(e=>e.dataset.guideSection)));
  await page.locator('[data-guide-section="'+chapter.target+'"]').click();
  await expect(page.locator('#guide-challenge-feedback')).toContainText('Exact');
  await expect(page.locator('[data-guide-section="'+chapter.target+'"] .guide-section-example')).toBeVisible();
  await next(page);
 }
 expect(new Set(seen).size).toBe(18);
 await expect(page.locator('#guide-title')).toContainText('Prêt');
 await expect(page.locator('.guide-summary')).toContainText('10 min');
 await expect(page.locator('.guide-summary')).toContainText('B2');
 await next(page);
 await expect(page.locator('#lex-guide')).toBeHidden();
 await expect(page.locator('#view-coach')).toBeVisible();
 await expect(page.locator('#coach-task')).toBeVisible();
 const p=await saved(page);expect(p.onboarding.status).toBe('completed');
 expect(p.adaptive.settings).toEqual({level:'B2',minutes:10,focus:'grammar',goal:'C1'});
 expect(p.adaptive.session.mode).toBe('daily');expect(p.xp).toBe(0);
 expect(p.adaptive.attempts).toEqual([]);expect(p.assessmentHistory).toEqual([]);
});
test('placement stops after failed tier, explains answers and resumes from same feedback after reload',async({page})=>{
 await page.goto('/');await page.locator('#welcome-guide-start').click();
 await page.locator('[data-guide-test]').click();
 await page.locator('[data-guide-answer="'+GUIDE_QUESTIONS[0].correct+'"]').click();
 await expect(page.locator('#guide-feedback')).toContainText('Bien joué');
 await page.keyboard.press('Escape');
 await expect(page.locator('#lex-guide')).toBeHidden();
 await page.reload();await expect(page.locator('#welcome-guide-label')).toHaveText('Reprendre le guide');
 await page.locator('#welcome-guide-start').click();
 await expect(page.locator('#guide-feedback')).toContainText('Bien joué');
 await next(page);
 for(let i=1;i<6;i++){
  const q=GUIDE_QUESTIONS[i],value=i<3?q.correct:-1;
  await page.locator('[data-guide-answer="'+value+'"]').click();
  await expect(page.locator('#guide-feedback')).toBeVisible();await next(page);
 }
 await expect(page.locator('.guide-result-mark')).toContainText('A2');
 await expect(page.locator('.guide-tier-results>div')).toHaveCount(2);
 await expect(page.locator('#guide-stage')).toContainText('ne valide pas un niveau CECRL');
 await page.locator('[data-guide-level=B1]').click();await next(page);
 await page.locator('#guide-extra').click();
 await expect(page.locator('#guide-title')).toContainText('Prêt');
 await page.locator('#guide-extra').click();
 await expect(page.locator('#lex-guide')).toBeHidden();
 const p=await saved(page);expect(p.onboarding.placement.chosen).toBe('B1');
 expect(p.onboarding.placement.answers).toHaveLength(6);
 expect(p.adaptive.settings.level).toBe('B1');expect(p.adaptive.session).toBeNull();
 expect(p.assessmentHistory).toEqual([]);expect(p.credits).toBe(50);
 await expect(page.locator('#dash-placement-note')).toContainText('A2 conseillé, B1 choisi');
});
test('skipping the guide is optional and keeps the fast configuration accessible',async({page})=>{
 await page.goto('/');await page.locator('#welcome-guide-start').click();
 await page.locator('#guide-extra').click();
 await expect(page.locator('#lex-guide')).toBeHidden();
 await expect(page.locator('#guide-home-reopen')).toBeVisible();
 expect((await saved(page)).onboarding.status).toBe('skipped');
 await page.locator('#welcome-reopen').click();
 await expect(page.locator('#welcome-flow')).toBeVisible();
 await expect(page.locator('#welcome-step-one')).toBeVisible();
});
test('existing user: optional tour only, active session and settings preserved',async({page})=>{
 const profile=createFreshProfile();
 profile.adaptive.settings={level:'B2',minutes:30,focus:'grammar',goal:'C1'};
 const active=planSession(profile.adaptive,profile,'2026-12-31','daily',{watchDesks:[]});
 profile.onboarding={status:'completed'};profile.xp=200;
 await page.addInitScript(({key,profile})=>localStorage.setItem(key,JSON.stringify({profile})),{key,profile});
 await page.goto('/');
 await expect(page.locator('#welcome-guide-intro')).toBeHidden();
 await page.locator('#guide-home-reopen').click();
 await expect(page.locator('#guide-title')).toContainText('Votre fil conducteur');
 await expect(page.locator('[data-guide-test]')).toHaveCount(0);
 await page.locator('#guide-extra').click();await next(page);
 await expect(page.locator('#lex-guide')).toBeHidden();
 const after=await saved(page);expect(after.adaptive.session.id).toBe(active.id);
 expect(after.adaptive.settings).toEqual(profile.adaptive.settings);expect(after.xp).toBe(200);
});
for(const [width,forced] of [[320,false],[390,false],[980,true]]){
 test('guide on mobile / dark mode without horizontal overflow '+width+'px',async({page})=>{
  await page.setViewportSize({width,height:forced?2118:844});
  await page.addInitScript(forced=>{
   localStorage.setItem('lexascend_appearance_v1','dark');
   if(forced){Object.defineProperty(navigator,'maxTouchPoints',{value:5});Object.defineProperty(screen,'width',{value:390});Object.defineProperty(screen,'height',{value:844});}
  },forced);
  await page.goto('/');
  await page.locator('#welcome-guide-start').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','edition-night');
  const dialog=page.locator('#lex-guide');
  const b=await dialog.boundingBox();expect(b.x).toBeGreaterThanOrEqual(-1);expect(b.x+b.width).toBeLessThanOrEqual(width+1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  await page.locator('[data-guide-level=A2]').click();await next(page);await next(page);
  await expect(page.locator('[data-guide-section=coach]')).toBeVisible();
  await page.locator('[data-guide-section=coach]').click();
  await expect(page.locator('.guide-section-example')).toBeVisible();
  await expect(page.locator('#guide-next')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  await page.locator('#guide-close').click();
  await expect(dialog).toBeHidden();await expect(page.locator('#mob-nav')).toBeVisible();
 });
}
