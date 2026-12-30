import { test, expect } from '@playwright/test';
import { FORMS, RUBRICS } from '../src/data/assessment.js';
const key='lexascend_state_v3';
const saved=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const writingWords='The project should be reviewed carefully because uncertainty remains substantial. We can compare different options and identify the consequences of each decision.';
const writing=Array(10).fill(writingWords).join(' ');
function wav(seconds) {
  // Synthetic signal ONLY for integration tests; not a speech-quality sample.
  const n=16000*seconds,b=Buffer.alloc(44+n*2);
  b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);b.writeUInt32LE(32000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
  for(let i=0;i<n;i++)b.writeInt16LE(Math.round(Math.sin(i*2*Math.PI*180/16000)*1500),44+i*2);
  return b;
}
const sample1=wav(40),sample2=wav(20);
async function fakeVoice(page){
  await page.addInitScript(()=>{
    Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class {constructor(text){this.text=text;}}});
    localStorage.setItem('lexascend_audio_preferences_v1',JSON.stringify({engine:'gemini'}));Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[{lang:'en-GB',localService:true}],speak:u=>setTimeout(()=>u.onend?.(),20),cancel:()=>{}}});
  });
}
async function openForm(page,formId){
  await page.locator('#btn-start-diag').click();
  await page.locator(`#diag-body [data-form="${formId}"]`).click();
}
async function answerBlock(page,b){
  for(const q of b.questions)await page.locator('#diag-body label').filter({hasText:q.answer}).click();
  await page.locator('#dg-next').click();
}
async function untilWriting(page,f,listen=true){
  for(const b of f.reading)await answerBlock(page,b);
  for(const b of f.listening){
    if(!listen){await page.locator('#dg-skip').click();continue;}
    await expect(page.locator('#dg-next')).toBeDisabled();
    await page.locator('#dg-play').click();await expect(page.locator('#dg-listen-count')).toHaveText('1/2 écoute(s) terminée(s)');
    await page.locator('#dg-play').click();await expect(page.locator('#dg-play')).toBeDisabled();
    await expect(page.locator('#dg-listen-count')).toHaveText('2/2 écoute(s) terminée(s)');
    await answerBlock(page,b);
  }
  await expect(page.locator('#dg-writing')).toBeVisible();
}
async function gradeWriting(page){
  await page.locator('#dg-writing').fill(writing);
  await page.locator('#dg-consent').check();
  await page.locator('#dg-grade').click();
  await expect(page.locator('#diag-body')).toContainText('Deuxième lecture');
  await page.locator('#dg-next').click();
}
async function gradeSpeaking(page){
  await page.locator('#dg-upload').setInputFiles({name:'speech1.wav',mimeType:'audio/wav',buffer:sample1});
  await expect(page.locator('#dg-lock')).toBeVisible({timeout:15000});
  await page.locator('#dg-lock').click();
  await expect(page.locator('#diag-body')).toContainText('Objection révélée');
  await page.locator('#dg-upload').setInputFiles({name:'speech2.wav',mimeType:'audio/wav',buffer:sample2});
  await expect(page.locator('#dg-lock')).toBeVisible({timeout:15000});
  await page.locator('#dg-lock').click();
  await page.locator('#dg-consent').check();
  await page.locator('#dg-grade').click();
  await expect(page.locator('#diag-body')).toContainText('Deuxième lecture',{timeout:15000});
  await page.locator('#dg-next').click();
}
test.beforeEach(async({page})=>{
  await page.route('https://**/*',r=>r.abort());
});
test('Les XP et le diagnostic historique n’attribuent jamais un niveau C1',async({page})=>{
  await page.addInitScript(k=>localStorage.setItem(k,JSON.stringify({profile:{xp:999999,diagnostic:{date:'2026-01-01',scores:{Oral:'C1'}},name:'Test'}})),key);
  await page.goto('/');
  await expect(page.locator('#kpi-cefr')).toHaveText('Non évalué');
  await expect(page.locator('#dash-diag-card')).toContainText('Ancien diagnostic');
  await expect(page.locator('#hdr-cefr')).not.toHaveText('C1');
});
test('Sans API, aucune note de secours ; écoute et rédaction non évaluées, historique persistant',async({page})=>{
  await page.goto('/');await openForm(page,'A');
  await expect(page.locator('#dg-next')).toBeDisabled();
  await expect(page.locator('#diag-body')).not.toContainText(FORMS[0].reading[0].questions[0].why);
  await untilWriting(page,FORMS[0],false);
  await expect(page.locator('#dg-grade')).toBeDisabled();
  await page.locator('#dg-skip').click();await page.locator('#dg-skip').click();
  await expect(page.locator('#diag-body')).toContainText('Évaluation C1 incomplète');
  const p=(await saved(page)).profile;
  expect(p.xp).toBe(0);
  expect(p.assessmentHistory[0].reading.correct).toBe(10);
  expect(p.assessmentHistory[0].listening).toBeNull();
  expect(p.assessmentHistory[0].writing).toBeNull();
  expect(p.assessmentHistory[0].speaking).toBeNull();
  await page.locator('#dg-close').click();await page.reload();
  await expect(page.locator('#kpi-cefr')).toHaveText('Incomplet');
  await page.locator('#btn-start-diag').click();
  await expect(page.locator('[data-form="A"]')).toContainText('Déjà présenté 1 fois');
});
test('Correction malformée : pas de score et pas de crédit',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('lexascend_user_gemini_key','TEST'));
  await page.route('https://generativelanguage.googleapis.com/**',r=>r.fulfill({json:{candidates:[{content:{parts:[{text:'{"assessable":true,"criteria":{}}'}]}}]},headers:{'Access-Control-Allow-Origin':'*'}}));
  await page.goto('/');await openForm(page,'A');await untilWriting(page,FORMS[0],false);
  await page.locator('#dg-writing').fill(writing);
  await expect(page.locator('#dg-grade')).toBeDisabled();
  await page.locator('#dg-consent').check();await page.locator('#dg-grade').click();
  await expect(page.locator('#dg-message')).toContainText('Aucune note attribuée');
  await expect(page.locator('#dg-grade')).toBeEnabled();
  await page.locator('#dg-skip').click();await page.locator('#dg-skip').click();
  expect((await saved(page)).profile.assessmentHistory[0].writing).toBeNull();
});
test('Deux sujets complets avec audio et double notation simulés donnent uniquement des indices C1',async({page})=>{
  test.setTimeout(90000);
  await fakeVoice(page);await page.addInitScript(()=>localStorage.setItem('lexascend_user_gemini_key','TEST'));
  let writingCalls=0,speechCalls=0;
  await page.route('https://generativelanguage.googleapis.com/**',async r=>{
    if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type'}});
    const body=JSON.parse(r.request().postData()),parts=body.contents[0].parts;
    const audio=parts.filter(p=>p.inlineData);
    const kind=audio.length?'speaking':'writing';
    if(kind==='speaking'){expect(audio.length).toBe(2);expect(audio.every(p=>p.inlineData.mimeType==='audio/wav'&&p.inlineData.data.startsWith('UklGR'))).toBeTruthy();speechCalls++;}
    else writingCalls++;
    const score={assessable:true,criteria:Object.fromEntries(RUBRICS[kind].map(([k])=>[k,{score:3,evidence:'The project should be reviewed carefully',feedback:'Exemple de correction simulée.'}]))};
    return r.fulfill({json:{candidates:[{content:{parts:[{text:JSON.stringify(score)}]}}]},headers:{'Access-Control-Allow-Origin':'*'}});
  });
  await page.goto('/');
  for(const f of FORMS){await openForm(page,f.id);await untilWriting(page,f);await gradeWriting(page);await gradeSpeaking(page);await page.locator('#dg-close').click();}
  await expect(page.locator('#dash-diag-card')).toContainText('Indices C1 convergents');
  await expect(page.locator('#kpi-cefr')).toHaveText('C1 indicatif');
  expect(writingCalls).toBe(4);expect(speechCalls).toBe(4);
  const p=(await saved(page)).profile;
  expect(p.assessmentHistory).toHaveLength(2);expect(p.xp).toBe(0);
  expect(JSON.stringify(p.assessmentHistory)).not.toContain('The project should be reviewed carefully');
  expect(JSON.stringify(p.assessmentHistory)).not.toContain('base64');
  await page.reload();await expect(page.locator('#kpi-cefr')).toHaveText('C1 indicatif');
});
test('Évaluation accessible sur mobile, fermeture et sujet vu enregistrés',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/');await openForm(page,'A');
  await expect(page.locator('#diag-panel')).toBeVisible();
  expect(await page.locator('#diag-panel').evaluate(e=>e.scrollHeight>e.clientHeight)).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  page.once('dialog',d=>d.accept());await page.locator('#btn-close-diag').click();
  await expect(page.locator('#modal-diag')).toBeHidden();
  expect((await saved(page)).profile.assessmentSeen.A).toBe(1);
});
test('Les anciennes corrections Upgrade, BLUF et Partner ne fabriquent plus de note hors ligne',async({page})=>{
  test.setTimeout(30000);
  await page.goto('/');
  await page.locator('aside [data-view="exercises"]').click();
  await page.locator('[data-extab="upgrade"]').click();
  await page.locator('#upg-input').fill('I am trying to improve this sentence.');
  await page.locator('#btn-upg-eval').click();
  await expect(page.locator('#upg-res')).toContainText('Non évalué');
  await page.locator('[data-extab="bluf"]').click();
  await page.locator('#bluf-input').fill('Dear client, I recommend reviewing the proposal.');
  await page.locator('#btn-bluf-eval').click();
  await expect(page.locator('#bluf-res')).toContainText('Non évalué');
  await page.locator('aside [data-view="conversation"]').click();
  await page.locator('[data-ctab="partner"]').click();
  await page.locator('#btn-pt-start').click();
  for(let i=0;i<4;i++){await page.locator('#pt-ans').fill('I would ask for further evidence before advising a client.');await page.locator('#btn-pt-next').click();}
  await expect(page.locator('#view-conversation')).toContainText('Bilan Partner — non évalué');
  const p=(await saved(page)).profile;
  expect(p.xp).toBe(0);
  expect(Object.keys(p.upgBest)).toHaveLength(0);
  expect(Object.keys(p.blufBest)).toHaveLength(0);
  expect(p.partnerHistory).toHaveLength(0);
});
test('Le manifest publié conserve les URLs d’installation et raccourcis à la racine',async({page,request})=>{
  await page.goto('/');
  const path=await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(path).toMatch(/^(\.?\/)?manifest\.json$/);
  const manifestUrl=new URL(path,page.url());
  const manifest=await (await request.get(manifestUrl.href)).json();
  for(const i of manifest.icons){expect((await request.get(new URL(i.src,manifestUrl).href)).ok()).toBe(true);}
  expect(new URL(manifest.start_url,manifestUrl).href).toBe(new URL('./',page.url()).href);
});
