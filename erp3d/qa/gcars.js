const { chromium } = require('playwright'); const path=require('path');
(async()=>{
  const b = await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const pg = await b.newPage({viewport:{width:600,height:400}});
  const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,300)));
  await pg.goto('file://'+path.resolve(__dirname,'../dist/erp-3d-garage.html')+'?q=low'); await pg.waitForTimeout(5000);
  await pg.addStyleTag({content:'body > *:not(canvas){display:none !important}'});
  await pg.evaluate(()=>window.__erp.enter()); await pg.waitForFunction(()=>window.__erp.controls.enabled,null,{timeout:120000,polling:500});
  for(let i=0;i<24;i++){ await pg.waitForTimeout(5000); const r=await pg.evaluate(()=>(window.__gcars||[]).map(o=>[o.st.mode,+o.st.s.toFixed(0),+(o.st.sx||0).toFixed(1),+(o.st.sz||0).toFixed(1)])); console.log(i*5, JSON.stringify(r)); }
  console.log('errs',errs); await b.close();
})();
