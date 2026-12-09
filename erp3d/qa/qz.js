const { chromium } = require('playwright'); const SH=require('path').resolve(__dirname,'../shots');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await b.newPage({viewport:{width:900,height:600}});pg.on('pageerror',e=>console.log(String(e).slice(0,200)));
await pg.goto('file://'+require('path').resolve(__dirname,'../dist/erp-3d-service.html')+'?q=low');await pg.waitForTimeout(6000);
await pg.addStyleTag({content:'body > *:not(canvas){display:none !important}'});
await pg.evaluate(()=>window.__erp.enter());await pg.waitForFunction(()=>window.__erp.controls.enabled,null,{timeout:120000,polling:500});
for(const nick of ['Gabriel','Emma']){
await pg.evaluate((nick)=>{const w=window.__W.find(w=>w.nick===nick&&w.tp&&['stock','planning'].includes(w.rmk));const E=window.__erp;const V=E.camera.position.constructor;const p=new V();w.g.getWorldPosition(p);
 const d=window.__DEPTS;E.controls.minDistance=0.5;E.controls.target.set(p.x,p.y+1.0,p.z);E.camera.position.set(p.x+1.6,p.y+1.5,p.z+2.4);E.controls.update();E.camera.lookAt(p.x,p.y+1.0,p.z);window.__cur=w},nick);
await pg.waitForTimeout(1500);await pg.screenshot({path:`${SH}/ww_${nick}.png`});}
await b.close()})();
