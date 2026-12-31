import {goModule} from './navigation-helper.js';
import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {taskFor} from '../src/services/adaptive-engine.js';
import {topicForTask} from '../src/data/pedagogy.js';
const key='lexascend_state_v3',saved=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const open=async(page)=>{await page.goto('/?view=pedagogy');await expect(page.locator('#view-pedagogy')).toBeVisible();};
const tab=(page,name)=>page.locator('#ped-tab-'+name).click();
const first='We shall circulate the revised draft following approval.',revision='Subject to approval, we shall circulate the revised draft shortly.';
test.beforeEach(async({page})=>{await page.route('https://**/*',r=>r.abort());});
test('Tableau de bord vide, périodes, export CSV exploitable et aucune note fictive',async({page})=>{
 await open(page);await expect(page.locator('.ped-stat').first()).toContainText('—');
 await expect(page.locator('.ped-skills')).toContainText('Non évalué objectivement');
 await page.locator('#ped-period').selectOption('7');await expect(page.locator('.ped-week')).toHaveCount(1);
 await page.locator('#ped-period').selectOption('90');await expect(page.locator('.ped-week')).toHaveCount(13);
 const received=page.waitForEvent('download');await page.locator('#ped-export').click();const file=await received;
 const csv=await readFile(await file.path(),'utf8');expect(csv).toContain('Items comparables');expect(csv).toContain('notes IA formatives');
 expect(file.suggestedFilename()).toMatch(/lexascend-bilan-.*\.csv/);
});
test('Correction QCM enrichie, choix conservé, lacune et séance ciblée sans écraser un premier échec',async({page})=>{
 await page.goto('/?view=exercises');
 const wrong=page.locator('.btn-ex-opt[data-qok="0"]').first(),option=await wrong.getAttribute('data-qindex');
 await wrong.click();await expect(page.locator('#ex-fb')).toContainText('Votre réponse');await expect(page.locator('#ex-fb')).toContainText('Réponse attendue');
 await page.locator('#ex-fb .ped-feedback-lesson summary').click();await expect(page.locator('#ex-fb')).toContainText('Piège fréquent');
 await page.locator('#ex-fb [data-ped-topic]').click();await expect(page.locator('#ped-tab-lessons')).toHaveAttribute('aria-selected','true');
 const p=(await saved(page)).profile,a=p.adaptive.attempts[0];expect(a.result.score).toBe(0);expect(a.result.selected).toBe(+option);
 await tab(page,'errors');await expect(page.locator('.ped-error-card')).toHaveCount(1);await expect(page.locator('.ped-error-card')).toContainText('À retravailler');
 await page.locator('.ped-error-card [data-ped-open-topic]').click();await page.locator('#ped-start-remediation').click();
 await expect(page.locator('#view-coach')).toBeVisible();
 const s=(await saved(page)).profile.adaptive.session;expect(s.mode).toBe('remediation');expect(s.steps.some(x=>x.key.startsWith('transfer:'))).toBeTruthy();expect(s.steps.every(x=>topicForTask(taskFor(x.key))===s.topic)).toBeTruthy();expect(s.steps.some(x=>x.key===a.key)).toBeFalsy();
});
test('Lecture : une réponse réelle affiche un passage justificatif et reste visible après succès',async({page})=>{
 await page.goto('/?view=culture');await page.locator('#cult-legacy > summary').click();await page.locator('.btn-aq[data-aqok="1"]').first().click();
 await expect(page.locator('#art-qfb')).toContainText('Exact !');await expect(page.locator('#art-qfb')).toContainText('Passage justificatif');
 await expect(page.locator('#art-qfb')).toContainText('Judges sought linguistic precision');
 expect((await saved(page)).profile.adaptive.attempts[0].result.score).toBe(100);
});
test('Lacunes consolidées : les statuts historiques ne dépendent pas du filtre temporel ou du carnet manuel',async({page})=>{
 await page.addInitScript(()=>{const date=n=>{const d=new Date();d.setDate(d.getDate()+n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};const attempts=[{key:'qcm:q1',day:date(-20),result:{type:'objective',score:0}},{key:'qcm:q1',day:date(-15),result:{type:'objective',score:100}},{key:'qcm:q1',day:date(-10),result:{type:'objective',score:100}},{key:'qcm:q2',day:date(-3),result:{type:'objective',score:0}}];localStorage.setItem('lexascend_state_v3',JSON.stringify({profile:{adaptive:{attempts},errorLog:[{key:'qcm:q2',resolved:true,type:'qcm'}]}}));});
 await open(page);await tab(page,'errors');await expect(page.locator('.ped-error-card')).toHaveCount(1);await expect(page.locator('.ped-error-card')).toContainText('À retravailler');
 await page.locator('#ped-error-status').selectOption('consolidated');await expect(page.locator('.ped-error-card')).toContainText('Consolidée');
 await page.locator('#ped-period').selectOption('7');await expect(page.locator('.ped-error-card')).toHaveCount(1);
});
test('Atelier hors ligne : brouillon réel, révision modifiée, aucune note inventée ni texte sauvegardé',async({page})=>{
 await open(page);await tab(page,'writing');await expect(page.locator('#ped-evaluate-first')).toHaveCount(0);
 await page.locator('#ped-compare-model').click();await expect(page.locator('#ped-writing-message')).toContainText('Rédigez au moins');
 await page.locator('#ped-draft').fill(first);await page.locator('#ped-compare-model').click();await expect(page.locator('#ped-content')).toContainText('Entraînement sans note');
 await page.locator('#ped-finish-offline').click();await expect(page.locator('#ped-writing-message')).toContainText('Modifiez réellement');
 await page.locator('#ped-revision').fill(revision);await page.locator('#ped-finish-offline').click();await expect(page.locator('#ped-content')).toContainText('Révision effectuée sans note');
 const p=(await saved(page)).profile;expect(p.pedagogy.writingHistory).toHaveLength(0);expect(p.adaptive.attempts[0].result.type).toBe('practice');expect(JSON.stringify(p)).not.toContain(first);expect(JSON.stringify(p)).not.toContain(revision);
});
test('Correction IA : preuve halluciné refusée, deux jets notés et scores privés persistants',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('lexascend_user_gemini_key','TEST_ONLY'));
 let invalid=true,calls=0;
 await page.route('https://generativelanguage.googleapis.com/**',r=>{calls++;const req=r.request().postDataJSON();const input=JSON.parse(req.contents[0].parts[0].text);const n=input.learnerText.startsWith('Subject')?4:3;const evidence=invalid?'absent du brouillon':input.learnerText.slice(0,15);const answer={criteria:Object.fromEntries(['meaning','accuracy','register','clarity'].map(k=>[k,{score:n,feedback:'Explication concrète du choix lexical.',evidence}])),total:n*20,nextAction:'Clarifiez la condition avant de conclure.',revision:'Subject to approval, we shall circulate the draft.'};return r.fulfill({contentType:'application/json',body:JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(answer)}]}}]})});});
 await open(page);await tab(page,'writing');await page.locator('#ped-draft').fill(first);
 await page.locator('#ped-evaluate-first').click();await expect(page.locator('#ped-writing-message')).toContainText('Aucun nouveau score');
 invalid=false;await page.locator('#ped-evaluate-first').click();await expect(page.locator('.ped-writing-score')).toContainText('60');await expect(page.locator('.ped-rubric-card')).toHaveCount(4);
 await page.locator('#ped-evaluate-revision').click();await expect(page.locator('#ped-writing-message')).toContainText('Modifiez réellement');expect(calls).toBe(2);
 await page.locator('#ped-revision').fill(revision);await page.locator('#ped-evaluate-revision').click();await expect(page.locator('.ped-writing-score').last()).toContainText('80');await expect(page.locator('.ped-writing-score').last()).toContainText('+20 pts');
 const p=(await saved(page)).profile;expect(p.pedagogy.writingHistory).toHaveLength(1);expect(p.pedagogy.writingHistory[0].first.meaning).toBe(3);expect(p.pedagogy.writingHistory[0].second.meaning).toBe(4);expect(JSON.stringify(p.pedagogy)).not.toContain(first);
 await tab(page,'report');await expect(page.locator('#ped-content')).toContainText('+20 pts');await page.reload();await expect(page.locator('#ped-content')).toContainText('+20 pts');
});
test('Mobile : quatre onglets, tableau défilable localement, mini-leçons et rédaction sans débordement',async({page})=>{
 await page.setViewportSize({width:390,height:844});await open(page);
 for(const name of ['report','errors','lessons','writing']){await tab(page,name);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
 await page.locator('#ped-draft').fill(first);await page.locator('#btn-mob-more').click();await goModule(page,'errors');
 await expect(page.locator('#view-errors')).toBeVisible();await expect(page.locator('#ped-draft')).toHaveCount(0);
});
