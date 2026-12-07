const { chromium } = require('playwright'); const SH=require('path').resolve(__dirname,'../shots');
(async()=>{ const [,,f,pre]=process.argv;
 const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await b.newPage({viewport:{width:900,height:560}}); const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,200))); pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await pg.goto('file://'+require('path').resolve(__dirname,'../dist')+'/'+f+'?q='+(process.env.Q||'low')); await pg.waitForTimeout(6000);
 await pg.addStyleTag({content:'body > *:not(canvas){display:none !important}'});
 await pg.evaluate(()=>window.__erp.enter()); await pg.waitForFunction(()=>window.__erp.controls.enabled,null,{timeout:120000,polling:500});
 await pg.evaluate(()=>{ const e=window.__erp; e.select({type:'room',id:'devis'}); }); await pg.waitForFunction(()=>window.__erp.controls.enabled,null,{timeout:120000,polling:500});
 await pg.evaluate(()=>{ window.__workers.forEach(w=>{ if(w.canWalk&&w.brk) w.brk.next=0; else if(w.canWalk) w.brk={s:'sit',next:0}; }); });
 for(let i=0;i<4;i++){ await pg.waitForTimeout(6000); console.log(await pg.evaluate(()=>window.__workers.filter(w=>w.canWalk).map(w=>w.brk&&w.brk.s+':'+w.g.position.x.toFixed(1)+','+w.g.position.z.toFixed(1)).join(' | '))); await pg.screenshot({path:`${SH}/${pre}_a${i}.png`}); }
 console.log('errs',errs.slice(0,4)); await b.close(); })();
