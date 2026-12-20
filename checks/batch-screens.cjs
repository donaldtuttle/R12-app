// Pass paths to the generated suite, Vite output and destination directory.
'use strict';
const { chromium } = require('playwright');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { isolate, origin } = require('./batch.cjs');
async function capture() {
  const [suite,lab,out]=process.argv.slice(2).map(p=>path.resolve(p));
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||chromium.executablePath()});
  try {
    for (const width of [390,1440]) {
      const height=width===390?844:950;
      const context=await browser.newContext({viewport:{width,height},serviceWorkers:'block'});
      const errors=[];
      await isolate(context,suite,lab,errors);
      for (const name of ['lab','recall']) {
        const p=await context.newPage();
        p.setDefaultTimeout(20000);
        await p.goto(origin+(name==='lab'?'/lab/index.html':'/suite.html#recall'));
        const app=name==='lab'?p:p.frameLocator('#recall');
        await app.locator('#open-batch').click();
        const host=app.locator('#batch-host');
        const item=id=>host.locator('#'+id);
        await item('loadManifest:enabled').waitFor();
        if(name==='lab') await item('end').fill('31');
        await item('primary').selectOption('coherence');
        const save=async view=>{
          const w=await host.evaluate(el=>[el.clientWidth,el.scrollWidth]);
          assert(w[1]<=w[0]+1,JSON.stringify({name,width,w}));
          const file=name+'-'+view+'-'+width+'x'+height+'.png';
          await p.screenshot({path:path.join(out,file),animations:'disabled'});
          console.log(file,w);
        };
        await host.evaluate(el=>el.scrollTop=0);
        await save('setup');
        await item('run').click();
        await item('results').waitFor();
        await item('results').evaluate(el=>el.scrollIntoView({block:'start'}));
        await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
        await save('results');
        await p.close();
      }
      assert.deepEqual(errors,[]);
      await context.close();
    }
  } finally {await browser.close();}
}
capture().catch(e=>{console.error(e);process.exitCode=1;});
