const { chromium } = require('playwright'); const SH=require('path').resolve(__dirname,'../shots');
(async()=>{ const [,,f,pre,q='low']=process.argv;
 const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await b.newPage({viewport:{width:1000,height:640}});
 await pg.goto('file://'+require('path').resolve(__dirname,'../dist')+'/'+f+'?q='+q); await pg.waitForTimeout(9000);
 await pg.addStyleTag({content:'body > *:not(canvas){display:none !important}'});
 const views=[[26,5,40,12,0.5,28],[-16,6,22,-12,0.5,16]];
 let i=0; for(const v of views){ await pg.evaluate((v)=>{const e=window.__erp; e.controls.minDistance=1; e.controls.enabled=true; e.camera.position.set(v[0],v[1],v[2]); e.controls.target.set(v[3],v[4],v[5]); e.controls.update(); e.camera.lookAt(v[3],v[4],v[5]);},v); await pg.waitForTimeout(2500); await pg.screenshot({path:`${SH}/${pre}_c${i++}.png`}); }
 await b.close(); })();
