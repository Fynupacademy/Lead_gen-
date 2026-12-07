// usage: node qa.js <file> <outprefix> <json shots>  shots=[{js:"...",wait:ms,name:"x"}]
const { chromium } = require('playwright'); const SH = require('path').resolve(__dirname,'../shots');
(async()=>{
  const [,, f, pre, spec] = process.argv; const shots = JSON.parse(spec);
  const b = await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const pg = await b.newPage({viewport:{width:1100,height:700}});
  const errs=[]; pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())}); pg.on('pageerror',e=>errs.push('PAGEERROR '+String(e.stack||e).slice(0,700)));
  await pg.goto('file://'+require('path').resolve(__dirname,'../dist')+'/'+f+'?q='+(process.env.Q||'low')); await pg.waitForTimeout(6000);
  for(const s of shots){ if(s.js) { const r=await pg.evaluate(s.js); if(r!==undefined) console.log(s.name||'',JSON.stringify(r)); } await pg.waitForTimeout(s.wait||3000);
    if(s.name) await pg.screenshot({path:`${SH}/${pre}_${s.name}.png`,timeout:170000}); }
  console.log('errs',errs.slice(0,6)); await b.close();
})();
