import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
const runs=Math.max(1,Math.min(15,Number(process.env.LEX_BENCH_RUNS)||5)),port=4179;
const url='http://127.0.0.1:'+port, server=spawn(process.execPath,['scripts/serve-dist.mjs','--port',String(port)],{stdio:['ignore','pipe','inherit']});
let browser;
const rows=[];
const median=values=>[...values].sort((a,b)=>a-b)[Math.floor(values.length/2)];
try{
 await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',code=>reject(Error('Serveur arrêté '+code)));});
 browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 for(let i=0;i<runs;i++){
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
  try{
   const page=await context.newPage();await page.route('https://**/*',r=>r.abort());
   const cdp=await context.newCDPSession(page);await cdp.send('Performance.enable');await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.querySelectorAll('#dash-watch-list a').length>=2,{},{timeout:20000});
   const row=await page.evaluate(()=>{
    const nav=performance.getEntriesByType('navigation')[0];
    const resources=performance.getEntriesByType('resource');
    return {dclMs:Math.round(nav.domContentLoadedEventEnd),domNodes:document.querySelectorAll('*').length,hiddenModuleNodes:[...document.querySelectorAll('.view-section.hidden')].reduce((n,e)=>n+e.querySelectorAll('*').length,0),imagesRequested:resources.filter(r=>r.initiatorType==='img').length};
   });
   const {metrics}=await cdp.send('Performance.getMetrics');row.scriptMs=Math.round(1000*(metrics.find(m=>m.name==='ScriptDuration')?.value||0));rows.push(row);
  }finally{await context.close();}
 }
 console.log(JSON.stringify({runs,viewport:'390×844',cpuThrottle:4,serviceWorker:'blocked',samples:rows,median:Object.fromEntries(Object.keys(rows[0]).map(k=>[k,median(rows.map(r=>r[k]))]))},null,2));
}finally{await browser?.close();server.kill();}
