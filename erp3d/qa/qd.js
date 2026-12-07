const { chromium } = require('playwright'); const SH = require('path').resolve(__dirname,'../shots');
(async()=>{
 const b = await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg = await b.newPage({viewport:{width:1000,height:640}});
 await pg.goto('file://'+require('path').resolve(__dirname,'../dist/'+process.argv[2])+'?q=high'); await pg.waitForTimeout(5000);
 await pg.addStyleTag({content:'body > *:not(canvas){display:none !important}'});
 await pg.evaluate(()=>window.__erp.enter()); await pg.waitForFunction(()=>window.__erp.controls.enabled,null,{timeout:120000,polling:500});
 await pg.evaluate(()=>window.__erp.select({type:'room',id:'ventes'})); await pg.waitForTimeout(3000);
 await pg.evaluate(()=>{const e=window.__erp,m=window.__desks[0],v=new e.camera.position.constructor();m.getWorldPosition(v);e.controls.minDistance=0.5;e.camera.position.set(v.x+0.9,v.y+1.5,v.z+1.9);e.controls.target.set(v.x,v.y+0.3,v.z);e.controls.update();});
 await pg.waitForTimeout(2000); await pg.screenshot({path:SH+'/N_desk.png',timeout:170000}); await b.close();})();
