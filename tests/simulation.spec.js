import {test,expect} from '@playwright/test';
import {SIMULATION_CASES} from '../src/data/simulations.js';
const action=(p,a)=>p.locator('[data-sim-action="'+a+'"]');
const reason='I recommend this action because the documents support a proportionate and careful next step.';
const draft='The client should consider the available evidence before making a final decision. The documents identify outstanding questions about the contract and the negotiation. We need to clarify the factual uncertainty, explain the limits of the current mandate, and obtain written instructions before committing to any final terms. I recommend a structured review and a follow-up discussion with the client.';
const getProfile=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('lexascend_state_v3')).profile);
test.beforeEach(async({page})=>page.route('https://**/*',r=>r.abort()));
async function open(p,id){await p.goto('/?view=simulations');await p.locator('[data-sim-open="'+id+'"]').click();await action(p,'start').click();}
async function choose(p,c,scene,quality='aligned'){
 const ch=scene.choices.find(x=>x.quality===quality);
 await p.locator('input[name="sim-choice"][value="'+ch.id+'"]').check();
 for(const id of scene.required)await p.locator('input[name="sim-evidence"][value="'+id+'"]').check();
 await p.locator('[data-sim-reason]').fill(reason);
 await p.locator('[data-sim-decision-form] button[type="submit"]').click();await expect(p.locator('.sim-events')).toContainText(ch.event);
}
test('Dossier : pièces nécessaires, décisions réelles, rédaction et débriefing ; sans bonus artificiel',async({page})=>{
 const c=SIMULATION_CASES[0];await open(page,c.id);const before=await getProfile(page);
 await page.locator('[data-sim-decision-form] button[type="submit"]').click();await expect(page.locator('[data-sim-status]')).toContainText('Choisissez');
 await expect(page.locator('input[name="sim-evidence"][value="D2"]')).toBeDisabled();
 for(const d of c.docs)await page.locator('[data-sim-doc="'+d.id+'"]').click();
 for(const s of c.scenes)await choose(page,c,s);
 await page.locator('[data-sim-writing-form] button[type="submit"]').click();await expect(page.locator('[data-sim-status]')).toContainText('45 mots');
 await page.locator('[data-sim-draft]').fill(draft);await page.locator('[data-sim-writing-form] button[type="submit"]').click();
 await expect(page.locator('.sim-debrief-head')).toContainText('Revue de dossier');await expect(page.locator('.sim-comparison')).toContainText(draft);
 let p=await getProfile(page);expect(p.simulations.dossiers[c.id].current.completed).toBeTruthy();expect(p.adaptive.attempts.find(a=>a.key==='simulation:'+c.id).result).toEqual({type:'practice'});expect(p.xp).toBe(before.xp);expect(p.credits).toBe(before.credits);
 await action(page,'restart').click();await action(page,'confirm-restart').click();p=await getProfile(page);expect(p.simulations.dossiers[c.id].history).toHaveLength(1);expect(p.simulations.dossiers[c.id].current.decisions).toHaveLength(0);
});
test('Reprise mobile : filtre, décision à risque, brouillon de justification mémorisé',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/?view=simulations');await expect(page.locator('[data-sim-open]')).toHaveCount(6);
 await page.locator('[data-sim-level="B1"]').click();await expect(page.locator('[data-sim-open]')).toHaveCount(2);
 const c=SIMULATION_CASES.find(x=>x.id==='alder');await page.locator('[data-sim-open="alder"]').click();await action(page,'start').click();
 for(const d of c.docs)await page.locator('[data-sim-doc="'+d.id+'"]').click();
 await choose(page,c,c.scenes[0],'risky');
 await page.locator('[data-sim-reason]').fill(reason+' My second decision is pending.');await page.waitForTimeout(300);
 await page.reload();await page.locator('[data-sim-open="alder"]').click();
 await expect(page.locator('[data-sim-reason]')).toHaveValue(reason+' My second decision is pending.');
 await expect(page.locator('.sim-event')).toContainText('Risque à retravailler');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
