const { chromium } = require('playwright'); const SH=require('path').resolve(__dirname,'../shots');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await b.newPage({viewport:{width:900,height:600}});pg.on('pageerror',e=>console.log(String(e).slice(0,200)));
await pg.goto('file://'+require('path').resolve(__dirname,'../dist/erp-3d-boulangerie.html')+'?q=low');await pg.waitForTimeout(6000);
await pg.addStyleTag({content:'body > *:not(canvas){display:none !important}'});
await pg.evaluate(()=>window.__erp.enter());await pg.waitForFunction(()=>window.__erp.controls.enabled,null,{timeout:120000,polling:500});
for(const nick of ['Julien','Manon','Théo']){
await pg.evaluate((nick)=>{const w=window.__W.find(w=>w.nick===nick&&w.tp&&true);const E=window.__erp;const V=E.camera.position.constructor;const p=new V();w.g.getWorldPosition(p);
 const d=window.__DEPTS;E.controls.minDistance=0.5;E.controls.target.set(p.x,p.y+1.0,p.z);E.camera.position.set(p.x+(window.__flip?-1.6:1.6),p.y+1.9,p.z+(window.__flip?-2.4:2.4));E.controls.update();E.camera.lookAt(p.x,p.y+1.0,p.z);window.__cur=w},nick);
await pg.waitForTimeout(1500);await pg.screenshot({path:`${SH}/bkp_${nick}.png`});await pg.evaluate(()=>{window.__flip=true});await pg.evaluate((nick)=>{const w=window.__W.find(w=>w.nick===nick&&w.tp);const E=window.__erp;const V=E.camera.position.constructor;const p=new V();w.g.getWorldPosition(p);E.camera.position.set(p.x-1.4,p.y+1.9,p.z-2.0);E.controls.target.set(p.x,p.y+1.2,p.z);E.controls.update();E.camera.lookAt(p.x,p.y+1.2,p.z)},nick);await pg.waitForTimeout(800);await pg.screenshot({path:`${SH}/bkq_${nick}.png`});}
await b.close()})();
