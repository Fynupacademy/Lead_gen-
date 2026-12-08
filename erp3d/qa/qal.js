const { chromium } = require('playwright'); const SH=require('path').resolve(__dirname,'../shots');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await b.newPage({viewport:{width:1280,height:720}});const errs=[];pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('file://'+require('path').resolve(__dirname,'../dist/erp-3d-fynup.html')+'?q=low');await pg.waitForTimeout(10000);
await pg.evaluate(()=>{window.simulateAlert();window.simulateAlert()});await pg.waitForTimeout(1500);
await pg.screenshot({path:SH+'/AL_ext.png',timeout:120000});
await pg.evaluate(()=>document.querySelector('#alertbar button').click());await pg.waitForTimeout(6000);
await pg.screenshot({path:SH+'/AL_int.png',timeout:120000});
console.log(errs);await b.close()})();
