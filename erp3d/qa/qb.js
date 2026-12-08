const { chromium } = require('playwright'); const path=require('path'); const OUT=path.resolve(__dirname,'../brochure');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const f of ['erp-3d-fynup','erp-3d-service','erp-3d-boulangerie','erp-3d-boutique']){
const pg=await b.newPage({viewport:{width:1440,height:810}});
await pg.goto('file://'+path.resolve(__dirname,'../dist/'+f+'.html')+'?q=high');await pg.addStyleTag({content:'#tip{display:none!important}'});await pg.waitForTimeout(10000);
await pg.screenshot({path:`${OUT}/${f}_ext.png`,timeout:170000});
await pg.evaluate(()=>document.querySelector('#bEnter').click());await pg.waitForTimeout(6500);
if(f==='erp-3d-fynup'){await pg.evaluate(()=>window.simulateAlert());await pg.waitForTimeout(1500);}
await pg.screenshot({path:`${OUT}/${f}_int.png`,timeout:170000});await pg.close();console.log(f)}
await b.close()})();
