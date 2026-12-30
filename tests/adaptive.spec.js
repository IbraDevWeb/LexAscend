import { test,expect } from '@playwright/test';
import { taskFor } from '../src/services/adaptive-engine.js';
const key='lexascend_state_v3';
const saved=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const coach=async(page,focus='grammar')=>{
 await page.goto('/');await page.locator('#btn-start-guided').click();
 await page.locator('#coach-focus').selectOption(focus);await page.locator('#coach-minutes').selectOption('10');await page.locator('#coach-start').click();
};
test.beforeEach(async({page})=>{await page.route('https://**/*',r=>r.abort());});
test('Séance personnalisée : résultat réel, reprise et fin sans bonus artificiel',async({page})=>{
 await coach(page);
 const raw=await saved(page);const s=raw.profile.adaptive.session;const first=taskFor(s.steps[0].key);
 await page.locator('[data-coach-choice="'+((first.a+1)%first.opts.length)+'"]').click();
 await expect(page.locator('.coach-feedback')).toContainText('0 %');
 expect((await saved(page)).profile.adaptive.attempts).toHaveLength(1);
 await page.reload();await expect(page.locator('#view-coach')).toBeVisible();
 for(const x of s.steps.slice(1)){const t=taskFor(x.key);await page.locator('[data-coach-choice="'+t.a+'"]').click();await page.locator('#coach-next').click();}
 await expect(page.locator('.coach-completed')).toContainText('Séance terminée');
 const p=(await saved(page)).profile;expect(p.adaptive.history).toHaveLength(1);expect(p.adaptive.history[0].steps[0].result.score).toBe(0);
 expect(p.xp).toBe(raw.profile.xp);expect(p.credits).toBe(raw.profile.credits);
});
test('Les erreurs des QCM classiques alimentent le parcours, le premier essai prévaut',async({page})=>{
 await page.goto('/');await page.locator('aside [data-view="exercises"]').click();
 await page.locator('.btn-ex-opt[data-qok="0"]').first().click();
 await page.locator('.btn-ex-opt[data-qok="1"]').first().click();
 const p=(await saved(page)).profile;expect(p.adaptive.attempts).toHaveLength(1);expect(p.adaptive.attempts[0].result.score).toBe(0);
 await page.locator('aside [data-view="coach"]').click();await expect(page.locator('#coach-skills')).toContainText('0 %');
});
test('Mobile : une activité passée reste non effectuée ; aucune largeur excédentaire',async({page})=>{
 await page.setViewportSize({width:390,height:844});await coach(page,'reading');
 await page.locator('#coach-skip').click();await page.locator('#coach-confirm-skip').click();
 const p=(await saved(page)).profile;expect(p.adaptive.attempts).toHaveLength(0);expect(p.adaptive.session.steps[0].status).toBe('skipped');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.locator('#coach-abandon').click();await page.locator('#coach-confirm-abandon').click();
 await expect(page.locator('.coach-completed')).toContainText('abandonnée');
});
test('Rédaction hors ligne : texte nécessaire, modèle disponible, aucune note fabriquée',async({page})=>{
 await coach(page,'writing');await page.locator('#coach-write').click();await expect(page.locator('#coach-message')).toContainText('six mots');expect((await saved(page)).profile.adaptive.attempts).toHaveLength(0);
 await page.locator('#coach-answer').fill('We shall circulate the revised draft following approval.');
 await page.locator('#coach-write').click();await expect(page.locator('.coach-feedback')).toContainText('non notée');
 const p=(await saved(page)).profile;expect(p.adaptive.attempts[0].result).toEqual({type:'practice'});expect(JSON.stringify(p.adaptive)).not.toContain('We shall circulate');
});
test('Dictée : lecture requise et mots ajoutés pénalisés (voix simulée)',async({page})=>{
 await page.addInitScript(()=>{localStorage.setItem('lexascend_audio_preferences_v1',JSON.stringify({engine:'gemini'}));Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[{lang:'en-GB',localService:true}],speak:u=>setTimeout(()=>u.onend(),50),cancel:()=>{}}});window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;} };});
 await coach(page,'listening');await expect(page.locator('#coach-check')).toBeDisabled();await page.locator('#coach-listen').click();await expect(page.locator('#coach-check')).toBeEnabled();
 const p=(await saved(page)).profile;const t=taskFor(p.adaptive.session.steps[0].key);
 await page.locator('#coach-answer').fill(t.text+' extra extra extra extra');await page.locator('#coach-check').click();
 await expect(page.locator('.coach-feedback')).toContainText('résultat objectif');await expect(page.locator('.ped-dict-extra')).toHaveCount(4);const r=(await saved(page)).profile.adaptive.attempts[0].result;expect(r.score).toBeLessThan(100);expect(r.score).toBeGreaterThan(0);
});
test('Oral : refus microphone n’enregistre aucune production',async({page})=>{
 await page.addInitScript(()=>{Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:()=>Promise.reject(new Error('Permission denied'))}});});
 await coach(page,'speaking');await page.locator('#coach-record').click();await expect(page.locator('#coach-message')).toContainText('refusé ou indisponible');expect((await saved(page)).profile.adaptive.attempts).toHaveLength(0);
});
test('Correction rédaction simulée : réponse invalide non notée, réponse valide séparée', async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('lexascend_user_gemini_key','TEST_ONLY'));
 let valid=false;
 await page.route('https://generativelanguage.googleapis.com/**',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(valid?{score:82,feedback:'Registre adapté'}:{score:999,feedback:'Invalide'})}]}}]})}));
 await coach(page,'writing');await page.locator('#coach-answer').fill('We shall circulate the revised draft following approval.');
 await page.locator('#coach-write-ai').click();await expect(page.locator('#coach-message')).toContainText('aucune note attribuée');
 expect((await saved(page)).profile.adaptive.attempts).toHaveLength(0);
 valid=true;await page.locator('#coach-write-ai').click();await expect(page.locator('.coach-feedback')).toContainText('82/100 · note formative IA');
 const p=(await saved(page)).profile;expect(p.adaptive.attempts[0].result).toEqual({type:'ai',score:82});
});
