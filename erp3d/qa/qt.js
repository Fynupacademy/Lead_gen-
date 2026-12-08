const { chromium } = require('playwright'); const SH=require('path').resolve(__dirname,'../shots');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await b.newPage({viewport:{width:1000,height:600}});const errs=[];pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('file://'+require('path').resolve(__dirname,'../dist/erp-3d-fynup.html')+'?q=high');await pg.waitForTimeout(9000);
await pg.addStyleTag({content:'body > *:not(canvas){display:none !important}'});
const shots=[['fountain',(E,T)=>[[-31+7,5,22+7],[-31,1.5,22]]],['tower',(E,T)=>{const t=T[0];return [[t.x+12,t.top+6,t.z+12],[t.x,t.top-1,t.z]]}]];
for(const [n,fn] of shots){
 for(const k of [0,1]){
 await pg.evaluate(([n,k])=>{const E=window.__erp;const T=[];E.scene.children.forEach(o=>{const bx=new (E.camera.position.constructor)();});
  const THREEv=E.camera.position.constructor;let list=[];E.scene.children.forEach(o=>{if(!o.isGroup&&!o.isObject3D)return;const box={min:null};});
  window.__tw=null;
  const tops=[];E.scene.children.forEach(o=>{if(o.children&&o.children.length&&o.position.y===0){let mx=-1e9,mn=1e9;o.traverse(m=>{if(m.isMesh&&m.geometry){m.geometry.computeBoundingBox&&m.geometry.computeBoundingBox();const bb=m.geometry.boundingBox;if(bb){const w=new THREEv(0,0,0);m.getWorldPosition(w);mx=Math.max(mx,w.y+bb.max.y*m.getWorldScale(new THREEv()).y);mn=Math.min(mn,w.y+bb.min.y*m.getWorldScale(new THREEv()).y)}}});if(mx-mn>25&&mx-mn<80&&Math.abs(o.position.z)>25){tops.push({x:o.position.x,z:o.position.z,top:mx})}}});
  window.__tw=tops;},[n,k]);
 }
 const T=await pg.evaluate(()=>window.__tw);console.log(n,T&&T.length,T&&T[0]);
 const [cp,tg]=await pg.evaluate(([n,T])=>{return null},[n,T])||[];
 const view=n==='fountain'?[[-24,5,29],[-31,1.5,22]]:(T&&T[0]?[[T[0].x+14,T[0].top+7,T[0].z+14],[T[0].x,T[0].top-1,T[0].z]]:[[0,60,60],[0,30,-40]]);
 for(const k of [0,1]){
  await pg.evaluate(([v,k])=>{window.__movers&&window.__movers.forEach(q=>q.speed=0);const E=window.__erp;E.controls.target.set(...v[1]);E.camera.position.set(...v[0]);E.controls.update&&E.controls.update();E.camera.lookAt(...v[1])},[view,k]);
  await pg.waitForTimeout(k?1500:1200);await pg.screenshot({path:`${SH}/T_${n}_${k}.png`,timeout:170000});}
}
console.log(errs);await b.close()})();
