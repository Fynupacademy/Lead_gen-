// usage: Q=high node qd.js <file> <prefix> <idx,idx..>  — plans rapprochés (face / profil / 3-4) d'avatars
const { chromium } = require('playwright'); const SH = require('path').resolve(__dirname,'../shots');
(async()=>{
 let [,, f, pre, sel='3'] = process.argv;
 const b = await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg = await b.newPage({viewport:{width:800,height:600}}); const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,300))); pg.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200))});
 await pg.goto('file://'+require('path').resolve(__dirname,'../dist/'+f)+'?q='+(process.env.Q||'high')); await pg.waitForTimeout(6000);
 await pg.addStyleTag({content:'body > *:not(canvas){display:none !important}'});
 await pg.evaluate(()=>window.__erp.enter()); await pg.waitForFunction(()=>window.__erp.controls.enabled,null,{timeout:120000,polling:500}); await pg.waitForTimeout(1500);
 await pg.evaluate(()=>{window.__erp.camera.near=0.03;window.__erp.camera.updateProjectionMatrix();window.__erp.controls.minDistance=0.05;});
 if (sel==='new') sel = (await pg.evaluate(()=>{const o=[];[5,6,7].forEach(t=>{const i=window.__workers.findIndex(w=>w.tpi===t&&w.g.parent);if(i>=0)o.push(i)});return o.join(',')})); console.log('idx',sel);
 for (const i of sel.split(',').map(Number)) for (const [nm,v] of Object.entries({front:[0.5,0.3,2.3],side:[2.3,0.3,0.2],tq:[1.6,0.7,1.7]})) {
  await pg.evaluate(([i,v])=>{const e=window.__erp,w=window.__workers[i],V=w.g.position.constructor,p=w.g.getWorldPosition(new V()),d=w.g.getWorldDirection(new V()),c=e.camera;const fx=d.x,fz=d.z,rx=-fz,rz=fx;const T=[p.x,p.y+(w.sit?0.75:0.95),p.z];c.position.set(T[0]+rx*v[0]+fx*v[2],T[1]+v[1],T[2]+rz*v[0]+fz*v[2]);e.controls.target.set(...T);e.controls.update();c.lookAt(...T);},[i,v]);
  await pg.waitForTimeout(1200); await pg.screenshot({path:`${SH}/${pre}_w${i}_${nm}.png`,timeout:170000}); }
 console.log('errs',errs.slice(0,5)); await b.close();})();
