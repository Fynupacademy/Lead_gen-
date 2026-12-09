const { chromium } = require('playwright'); const SH=require('path').resolve(__dirname,'../shots');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await b.newPage({viewport:{width:1000,height:600}});const errs=[];pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('file://'+require('path').resolve(__dirname,'../dist/erp-3d-service.html')+'?q=high');await pg.waitForTimeout(9000);
await pg.addStyleTag({content:'body > *:not(canvas){display:none !important}'});
const views={park:[[8,12,34],[-1,0,21]],move:null};
await pg.evaluate(()=>{window.__movers.forEach(q=>q.speed=0)});
for(const n of ['park']){const v=views[n];
 await pg.evaluate((v)=>{const E=window.__erp;E.controls.target.set(...v[1]);E.camera.position.set(...v[0]);E.controls.update&&E.controls.update();E.camera.lookAt(...v[1])},v);
 await pg.waitForTimeout(1500);await pg.screenshot({path:`${SH}/sv9_${n}.png`,timeout:170000});}
// un véhicule mobile de près
await pg.evaluate(()=>{const E=window.__erp;const ms=window.__movers;let best=null;for(const m of ms){const hasVan=[];m.g.traverse(o=>{});}
 const m=window.__movers[0];const THREE_V=E.camera.position.constructor;const w=new THREE_V();m.g.getWorldPosition(w);const d=new THREE_V();m.g.getWorldDirection(d);
 E.controls.target.copy(w);E.camera.position.set(w.x+3.2,w.y+2.2,w.z+3.2);E.controls.update&&E.controls.update();E.camera.lookAt(w.x,w.y,w.z)});
await pg.waitForTimeout(1200);await pg.screenshot({path:`${SH}/sv9_mover.png`,timeout:170000});
console.log(errs);await b.close()})();
