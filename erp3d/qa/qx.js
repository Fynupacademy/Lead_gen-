const { chromium } = require('playwright'); const SH = require('path').resolve(__dirname,'../shots');
(async()=>{
  const [,, f, pre] = process.argv;
  const b = await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const pg = await b.newPage({viewport:{width:1280,height:720}});
  const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
  await pg.goto('file://'+require('path').resolve(__dirname,'../dist')+'/'+f+'?q=high'); await pg.waitForTimeout(9000);
  await pg.addStyleTag({content:'body > *:not(canvas){display:none !important}'});
  await pg.screenshot({path:`${SH}/${pre}_ext.png`,timeout:170000});
  console.log('errs',errs); await b.close();
})();
