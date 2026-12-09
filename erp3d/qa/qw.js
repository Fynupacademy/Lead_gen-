const { chromium } = require('playwright'); const SH=require('path').resolve(__dirname,'../shots');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await b.newPage({viewport:{width:1000,height:600}});const errs=[];pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('file://'+require('path').resolve(__dirname,'../dist/erp-3d-fynup.html')+'?q=high');await pg.waitForTimeout(9000);
await pg.addStyleTag({content:'body > *:not(canvas){display:none !important}'});
const views={wall:[[-30,16,-34],[-4,3,-6]],fount:[[-24,7,29],[-31,3,22]],park:[[6,14,34],[0,0,22]],car:null};
for(const n of ['wall','fount','park','car']){
 await pg.evaluate(([n,v])=>{window.__movers.forEach(q=>q.speed=n==='car'?5:0);const E=window.__erp;
  if(n==='car'){const m=window.__movers[0];const w=new (E.camera.position.constructor)();m.g.getWorldPosition(w);const d=new (E.camera.position.constructor)();m.g.getWorldDirection(d);v=[[w.x+d.z*4-d.x*1.5,w.y+1.6,w.z-d.x*4-d.z*1.5],[w.x,w.y+0.4,w.z]];}
  E.controls.target.set(...v[1]);E.camera.position.set(...v[0]);E.controls.update&&E.controls.update();E.camera.lookAt(...v[1])},[n,views[n]]);
 await pg.waitForTimeout(1500);await pg.screenshot({path:`${SH}/Z_${n}.png`,timeout:170000});}
console.log(errs);await b.close()})();
