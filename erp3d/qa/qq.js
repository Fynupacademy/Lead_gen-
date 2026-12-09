const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await b.newPage({viewport:{width:800,height:500}});pg.on('pageerror',e=>console.log(String(e).slice(0,200)));
await pg.goto('file://'+require('path').resolve(__dirname,'../dist/erp-3d-service.html')+'?q=low');await pg.waitForTimeout(6000);
const r=await pg.evaluate(()=>{const E=window.__erp;const d=window.__DEPTS.stock;const out=[];const V=E.camera.position.constructor;const w=new V();E.scene.traverse(o=>{if(o.isMesh&&o.geometry){o.getWorldPosition(w);const dx=w.x-d.x,dz=w.z-d.z;if(Math.abs(dx)>3.3&&Math.abs(dx)<5&&dz>2.4&&dz<4.6&&w.y<2.5)out.push([dx.toFixed(2),w.y.toFixed(2),dz.toFixed(2),o.material.color?o.material.color.getHexString():'-'])}});return {d:[d.x,d.z],out:out.slice(0,60)}});
console.log(JSON.stringify(r));await b.close()})();
