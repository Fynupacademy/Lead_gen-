const { chromium } = require('playwright'); const SH = require('path').resolve(__dirname,'../shots');
(async()=>{
  const [,, f, pre, room, lx, lz, cx, cy, cz] = process.argv;
  const b = await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const pg = await b.newPage({viewport:{width:1000,height:640}});
  const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
  await pg.goto('file://'+require('path').resolve(__dirname,'../dist')+'/'+f+'?q=low'); await pg.waitForTimeout(5000);
  await pg.addStyleTag({content:'body > *:not(canvas){display:none !important}'});
  await pg.evaluate(()=>window.__erp.enter()); await pg.waitForFunction(()=>window.__erp.controls.enabled,null,{timeout:120000,polling:500});
  await pg.evaluate((r)=>window.__erp.select({type:'room',id:r}),room); await pg.waitForTimeout(500);
  await pg.waitForFunction(()=>window.__erp.controls.enabled,null,{timeout:120000,polling:500}); await pg.waitForTimeout(1500);
  await pg.evaluate(([r,lx,lz,cx,cy,cz])=>{const d=window.__DEPTS[r],e=window.__erp;e.controls.minDistance=0.5;e.camera.position.set(d.x+ +cx,+cy,d.z+ +cz);e.controls.target.set(d.x+ +lx,0.5,d.z+ +lz);e.controls.update();},[room,lx,lz,cx,cy,cz]);
  await pg.waitForTimeout(1500); await pg.screenshot({path:`${SH}/${pre}.png`,timeout:170000});
  console.log('errs',errs); await b.close();
})();
