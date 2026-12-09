const { chromium } = require('playwright'); const SH=require('path').resolve(__dirname,'../shots');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await b.newPage({viewport:{width:1280,height:720}});const errs=[];pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('file://'+require('path').resolve(__dirname,'../dist/erp-3d-service.html')+'?q=high');await pg.waitForTimeout(9000);
await pg.screenshot({path:`${SH}/sv7_full.png`,clip:{x:0,y:0,width:640,height:120},timeout:170000});
await pg.addStyleTag({content:'body > *:not(canvas){display:none !important}'});
await pg.evaluate(()=>{const E=window.__erp;E.controls.target.set(-1,0,21);E.camera.position.set(8,16,38);E.controls.update&&E.controls.update();E.camera.lookAt(-1,0,21)});
await pg.waitForTimeout(1500);await pg.screenshot({path:`${SH}/sv7_park.png`,timeout:170000});
console.log(errs);await b.close()})();
