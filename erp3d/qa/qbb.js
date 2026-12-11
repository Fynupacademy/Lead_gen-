const { chromium } = require('playwright');
(async()=>{const [,,f]=process.argv;const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await b.newPage({viewport:{width:400,height:300}});
await pg.goto('file://'+require('path').resolve(__dirname,'../dist/'+f)+'?q=low');await pg.waitForTimeout(15000);
const r=await pg.evaluate(()=>{const E=window.__erp,D=window.__DEPTS.stock,out=[];
E.scene.updateMatrixWorld(true);
E.scene.traverse(o=>{ if(o.isGroup&&o.parent&&o.parent.isGroup){ const B=new (E.scene.constructor.prototype.constructor===Object?Object:E.camera.position.constructor)(); }});
return Object.keys(D)+'|'+D.x+','+D.z});
console.log(r);await b.close()})();
