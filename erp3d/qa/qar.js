// usage: node qar.js <file> <prefix> [rooms]
const { chromium } = require('playwright'); const SH = require('path').resolve(__dirname,'../shots');
(async()=>{
  const [,, f, pre, rooms='ventes,devis,planning,stock,facturation,direction'] = process.argv;
  const b = await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const pg = await b.newPage({viewport:{width:1000,height:640}});
  const errs=[]; pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())}); pg.on('pageerror',e=>errs.push('PAGEERROR '+String(e).slice(0,300)));
  await pg.goto('file://'+require('path').resolve(__dirname,'../dist')+'/'+f+'?q='+(process.env.Q||'low')); await pg.waitForTimeout(5000);
  await pg.addStyleTag({content:'body > *:not(canvas){display:none !important}'});
  await pg.evaluate(()=>window.__erp.enter()); await pg.waitForFunction(()=>window.__erp.controls.enabled,null,{timeout:120000,polling:500}); await pg.waitForTimeout(1000);
  for(const r of rooms.split(',')){
    await pg.evaluate((r)=>window.__erp.select({type:'room',id:r}),r); await pg.waitForTimeout(500);
    await pg.waitForFunction(()=>window.__erp.controls.enabled,null,{timeout:120000,polling:500}); await pg.waitForTimeout(1500);
    await pg.screenshot({path:`${SH}/${pre}_${r}_a.png`,timeout:170000});
    await pg.evaluate((r)=>{ const d=window.__DEPTS[r], e=window.__erp; e.controls.minDistance=1; e.camera.position.set(d.x+0.01,15.5,d.z+5.5); e.controls.target.set(d.x,0,d.z+0.2); e.controls.update(); e.camera.lookAt(d.x,0,d.z+0.2); },r);
    await pg.waitForTimeout(1500); await pg.screenshot({path:`${SH}/${pre}_${r}_b.png`,timeout:170000});
  }
  console.log('errs',errs.slice(0,6)); await b.close();
})();
