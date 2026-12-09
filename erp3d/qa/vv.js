const { chromium } = require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
const pg=await b.newPage({viewport:{width:900,height:500}});pg.on('pageerror',e=>console.log(String(e)));
for(const [f,a] of [['food_pain.glb',0.5],['food_past.glb',0.5],['food_vien.glb',0.5]]){
await pg.goto('file://'+path.resolve(__dirname,'view/v.html')+`?f=${f}&a=${a}&y=0`);await pg.waitForFunction(()=>document.title==='ok',null,{timeout:60000});
await pg.screenshot({path:path.resolve(__dirname,`../shots/v_${f.replace('.glb','')}_${a}.png`)});}
await b.close()})();
