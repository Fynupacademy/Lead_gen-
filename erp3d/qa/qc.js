const { chromium } = require('playwright'); const SH=require('path').resolve(__dirname,'../shots');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await b.newPage({viewport:{width:1100,height:650}});const errs=[];pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('file://'+require('path').resolve(__dirname,'../dist/erp-3d-fynup.html')+'?q=high');await pg.waitForTimeout(9000);
await pg.addStyleTag({content:'body > *:not(canvas){display:none !important}'});
for(const i of [0,4]){
const info=await pg.evaluate((i)=>{const m=window.__movers[i];window.__movers.forEach(q=>q.speed=0);const p=m.g.position.clone();const E=window.__erp;E.controls.enabled=false;
const w=m.g.getWorldPosition(p.constructor?p:p);const d=new (p.constructor)();m.g.getWorldDirection(d);
E.camera.position.set(w.x+d.z*5+d.x*-2,w.y+2.2,w.z-d.x*5+d.z*-2);E.controls.target.copy(w);E.controls.update&&E.controls.update();E.camera.lookAt(w);E.camera.updateMatrixWorld();return [w.x,w.z,d.x,d.z]},i);
console.log(i,info);await pg.waitForTimeout(1200);
await pg.screenshot({path:SH+`/C_${i}.png`,timeout:120000});}
console.log(errs);await b.close()})();
