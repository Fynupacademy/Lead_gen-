const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await b.newPage({viewport:{width:640,height:360}});const errs=[];pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('file://'+require('path').resolve(__dirname,'../dist/erp-3d-fynup.html')+'?q=low');await pg.waitForTimeout(12000);
const r=await pg.evaluate(()=>{const o={};(window.__W||[]).forEach(w=>{if(!w.nick)return;const k=w.rmk||'?';(o[k]=o[k]||[]).push(w.nick+(w.sit?':assis':':debout'))});return o});
console.log(JSON.stringify(r,null,1),errs);await b.close()})();
