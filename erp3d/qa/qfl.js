const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const pg = await b.newPage({viewport:{width:600,height:400}});
  await pg.goto('file://'+require('path').resolve(__dirname,'../dist/erp-3d-boulangerie.html')+'?q=low'); await pg.waitForTimeout(8000);
  const out = await pg.evaluate(()=>{
    const sc=window.__erp.scene; sc.updateMatrixWorld(true); const foods=[];
    sc.traverse(o=>{ if(o.userData&&o.userData.food&&o.children.length) foods.push(o); });
    const boxes=[]; sc.traverse(o=>{ if(o.isMesh&&o.visible&&o.geometry&&!(o.material&&o.material.transparent)){ let p=o; while(p){ if(p.userData&&p.userData.food) return; p=p.parent;} if(!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const bb=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); const sz=bb.max.clone().sub(bb.min); if(sz.y<0.9 && sz.x<4 && sz.z<4 && bb.max.y>0.2) boxes.push(bb);} });
    const res=[];
    for(const f of foods){ const c0=f.children[0]; const bb=c0.children[0]?null:null; let mn=1e9,mx=-1e9,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9; f.traverse(o=>{ if(o.isMesh){ if(!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b2=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); mn=Math.min(mn,b2.min.y);mx=Math.max(mx,b2.max.y);x0=Math.min(x0,b2.min.x);x1=Math.max(x1,b2.max.x);z0=Math.min(z0,b2.min.z);z1=Math.max(z1,b2.max.z);} });
      const cx=(x0+x1)/2,cz=(z0+z1)/2; let best=-1e9; for(const q of boxes){ if(cx>=q.min.x&&cx<=q.max.x&&cz>=q.min.z&&cz<=q.max.z&&q.max.y<=mn+0.06&&q.max.y>best) best=q.max.y; }
      res.push([+cx.toFixed(2),+mn.toFixed(3),+cz.toFixed(2),best>-1e8?+(mn-best).toFixed(3):'none']); }
    return res.filter(r=>r[3]==='none'||r[3]>0.02||r[3]<-0.04);
  });
  console.log(JSON.stringify(out)); await b.close();
})();
