const { chromium } = require('playwright'); const SH=require('path').resolve(__dirname,'../shots');
(async()=>{const [,,f,pre]=process.argv;const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await b.newPage({viewport:{width:1000,height:600}});const errs=[];pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('file://'+require('path').resolve(__dirname,'../dist/'+f)+'?q=high');await pg.waitForTimeout(9000);
await pg.addStyleTag({content:'body > *:not(canvas){display:none !important}'});
const views={sign:[[4,24,40],[0,13,-1]],wall:[[-30,16,-34],[-4,3,-6]]};
for(const n of Object.keys(views)){const v=views[n];
 await pg.evaluate((v)=>{const E=window.__erp;E.controls.target.set(...v[1]);E.camera.position.set(...v[0]);E.controls.update&&E.controls.update();E.camera.lookAt(...v[1])},v);
 await pg.waitForTimeout(1500);await pg.screenshot({path:`${SH}/${pre}_${n}.png`,timeout:170000});}
console.log(errs);await b.close()})();
