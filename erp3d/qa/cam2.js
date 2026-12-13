// node qa/cam2.js file outprefix wait "px,py,pz>tx,ty,tz;..."
const { chromium } = require('playwright'); const path=require('path');
(async()=>{
  const [,, f, pre, wait, views] = process.argv;
  const b = await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const pg = await b.newPage({viewport:{width:1100,height:700}});
  const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,300))); pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await pg.goto('file://'+path.resolve(__dirname,'../dist')+'/'+f+'?q='+(process.env.Q||'low')); await pg.waitForTimeout(5000);
  await pg.addStyleTag({content:'body > *:not(canvas){display:none !important}'});
  await pg.evaluate(()=>window.__erp.enter()); await pg.waitForFunction(()=>window.__erp.controls.enabled,null,{timeout:120000,polling:500});
  await pg.waitForTimeout(+wait);
  let i=0; for (const v of views.split(';')) { const [P,T]=v.split('>'); const p=P.split(',').map(Number), t=T.split(',').map(Number);
    await pg.evaluate(([p,t])=>{const e=window.__erp; e.controls.minDistance=1; e.controls.maxDistance=1e4; e.camera.position.set(...p); e.controls.target.set(...t); e.controls.update(); e.camera.lookAt(...t);},[p,t]);
    await pg.waitForTimeout(1500); await pg.screenshot({path:`${pre}_${i++}.png`,timeout:170000}); }
  console.log('errs',errs.slice(0,5)); await b.close();
})();
