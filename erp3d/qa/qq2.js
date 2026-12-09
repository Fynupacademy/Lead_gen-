const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await b.newPage({viewport:{width:800,height:500}});pg.on('pageerror',e=>console.log(String(e).slice(0,200)));
await pg.goto('file://'+require('path').resolve(__dirname,'../dist/erp-3d-service.html')+'?q=low');await pg.waitForTimeout(7000);
const r=await pg.evaluate(()=>{const W=window.__W;const out=[];const V=window.__erp.camera.position.constructor;
 for(const w of W){if(!w.tp)continue;const k=w.tp;const o={nick:w.nick,room:w.rmk,sit:w.sit,tech:!!w.tech,sc:k.m.scale.x,hip:k.hipH};
  for(const nm of ['Spine2','Spine1','Head','Hips']){const bn=k.b[nm];if(!bn)continue;bn.updateWorldMatrix(true,false);const q=new V();const s=new V();const p=new V();bn.matrixWorld.decompose(p,new (bn.quaternion.constructor)(),s);
   const loc=k.wrap.worldToLocal(p.clone());const dirs=['x','y','z'].map(a=>{const v=new V(a==='x'?1:0,a==='y'?1:0,a==='z'?1:0);v.transformDirection(bn.matrixWorld);const d=v.clone();d.transformDirection(k.wrap.matrixWorld.clone().invert());return [d.x,d.y,d.z].map(t=>+t.toFixed(2))});
   o[nm]={ws:+s.x.toFixed(3),pos:[loc.x,loc.y,loc.z].map(t=>+t.toFixed(2)),axes:dirs};}
  out.push(o);if(out.length>=3)break;}
 return out});console.log(JSON.stringify(r,null,1));await b.close()})();
