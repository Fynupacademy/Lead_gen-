const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await b.newPage({viewport:{width:800,height:500}});pg.on('pageerror',e=>console.log(String(e).slice(0,200)));
await pg.goto('file://'+require('path').resolve(__dirname,'../dist/erp-3d-service.html')+'?q=low');await pg.waitForTimeout(7000);
const r=await pg.evaluate(()=>window.__W.filter(w=>w.tp).map(w=>({n:w.nick,room:w.rmk,tech:!!w.tech,sp:w.tp.b.Spine1?w.tp.b.Spine1.children.filter(c=>c.isMesh).length:-1,keys:Object.keys(w.tp.b).slice(0,6)})));
console.log(JSON.stringify(r));await b.close()})();
