const { chromium } = require('playwright'); const SH=require('path').resolve(__dirname,'../shots');
(async()=>{ const [,,f,pre]=process.argv;
 const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await b.newPage({viewport:{width:900,height:600}});
 await pg.goto('file://'+require('path').resolve(__dirname,'../dist')+'/'+f+'?q='+(process.env.Q||'low')); await pg.waitForTimeout(12000);
 await pg.addStyleTag({content:'body > *:not(canvas){display:none !important}'});
 console.log(await pg.evaluate(()=>window.__movers.map(m=>[m.g.children.length, m.g.position.x.toFixed(1), m.g.position.z.toFixed(1)].join(':')).join(' ')));
 await pg.evaluate(()=>window.__movers.forEach(m=>{m.speed=0}));
 for(let i=0;i<3;i++){ await pg.evaluate((i)=>{const m=window.__movers[i].g, e=window.__erp; const p=m.getWorldPosition(new m.position.constructor()); e.controls.minDistance=1; e.controls.enabled=true; e.camera.position.set(p.x+6,3.5,p.z+6); e.controls.target.copy(p); e.controls.update(); e.camera.lookAt(p);},i); await pg.waitForTimeout(1500); await pg.screenshot({path:`${SH}/${pre}_m${i}.png`}); }
 await b.close(); })();
