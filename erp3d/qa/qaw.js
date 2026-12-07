// usage: node qaw.js <file> <prefix> [workerIdx,...|all] [W H]
const { chromium } = require('playwright'); const SH = require('path').resolve(__dirname,'../shots');
(async()=>{
  const [,, f, pre, sel='all', W='560', H='420'] = process.argv;
  const b = await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const pg = await b.newPage({viewport:{width:+W,height:+H}});
  const errs=[]; pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())}); pg.on('pageerror',e=>errs.push('PAGEERROR '+String(e).slice(0,300)));
  await pg.goto('file://'+require('path').resolve(__dirname,'../dist')+'/'+f+'?q='+(process.env.Q||'low')); await pg.waitForTimeout(5000);
  await pg.addStyleTag({content:'body > *:not(canvas){display:none !important}'});
  await pg.evaluate(()=>window.__erp.enter()); await pg.waitForFunction(()=>window.__erp.controls.enabled,null,{timeout:120000,polling:500}); await pg.waitForTimeout(1500);
  const list = await pg.evaluate(()=>{ window.__erp.camera.near=0.03; window.__erp.camera.updateProjectionMatrix(); window.__erp.controls.minDistance=0.05;
    return window.__workers.map((w,i)=>{ if(w.gone||!w.g.parent) return null; const p=w.g.getWorldPosition(new (w.g.position.constructor)()); const d=w.g.getWorldDirection(new (w.g.position.constructor)()); return {i,sit:w.sit,fem:w.fem,x:p.x,y:p.y,z:p.z,dx:d.x,dz:d.z,baker:w.baker,out:w.out,loaded:!!w.sk};}).filter(Boolean);});
  console.log(JSON.stringify(list.map(w=>[w.i,w.sit?'S':'-',w.fem?'F':'M',w.x.toFixed(1),w.z.toFixed(1),w.loaded?1:0].join(':'))));
  const idx = sel==='all'? list.filter(w=>w.sit&&!w.out).map(w=>w.i) : sel.split(',').map(Number);
  for(const i of idx){ const w=list.find(q=>q.i===i); if(!w) continue;
    const views={top:[0,1.0,-0.15,0],side:[1.0,0.25,0,0],front:[-0.7,0.6,1.5,0],rear:[0.6,0.7,-1.4,0]};
    for(const [n,v] of Object.entries(views)){
      await pg.evaluate(([w,v])=>{ const c=window.__erp.camera, ct=window.__erp.controls; const fx=w.dx, fz=w.dz, rx=-fz, rz=fx; /* right = fwd x up */
        const T=[w.x+fx*0.3, w.y+0.8, w.z+fz*0.3];
        c.position.set(T[0]+rx*v[0]+fx*v[2], T[1]+v[1], T[2]+rz*v[0]+fz*v[2]); ct.target.set(T[0],T[1],T[2]); ct.update(); c.lookAt(T[0],T[1],T[2]); },[w,v]);
      await pg.waitForTimeout(1500);
      await pg.screenshot({path:`${SH}/${pre}_w${i}_${n}.png`,timeout:170000});
    }
  }
  console.log('errs',errs.slice(0,6)); await b.close();
})();
