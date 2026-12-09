const { chromium } = require('playwright'); const SH=require('path').resolve(__dirname,'../shots');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await b.newPage({viewport:{width:1000,height:620}});const errs=[];pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('file://'+require('path').resolve(__dirname,'../dist/erp-3d-fynup.html')+'?q=low');await pg.waitForTimeout(9000);
await pg.addStyleTag({content:'body > *:not(canvas){display:none !important}'});
const info=await pg.evaluate(()=>{const E=window.__erp;E.controls.target.set(0,0,22);E.camera.position.set(6,14,34);E.controls.update&&E.controls.update();E.camera.lookAt(0,0,22);
return window.__movers.map(m=>{const v=new (E.camera.position.constructor)();m.g.getWorldPosition(v);return [Math.round(v.x),Math.round(v.z)]})});
console.log(JSON.stringify(info));
await pg.waitForTimeout(1500);await pg.screenshot({path:SH+'/K_0.png',timeout:120000});console.log(errs);await b.close()})();
