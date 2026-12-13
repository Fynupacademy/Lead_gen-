#!/bin/bash
# usage: ./build_sector.sh general|service|boulangerie|garage|fitness|logistique|stores   -> dist/erp-3d-<secteur>.html (général : erp-3d-fynup.html)
set -e
SEC=${1:-general}
cd "$(dirname "$0")"
mkdir -p dist
cat src/head.js src/engine.js src/extra.js src/tail.js > src/_entry.js
if [ "$SEC" != boulangerie ]; then for n in FOOD_PAIN FOOD_PAST FOOD_VIEN; do sed -i "s#^import $n from .*#const $n = '';#" src/_entry.js; done; fi
if [ "$SEC" = boulangerie ]; then for n in AV_W1 AV_M; do sed -i "s#^import $n from .*#const $n = '';#" src/_entry.js; done; fi
if [ "$SEC" != boulangerie ]; then sed -i "s#^import BK_\\([MF][12]\\)_*\\([A-Z0-9_]*\\) from .*#&#" src/_entry.js; for n in BK_M1 BK_F1 BK_M2; do sed -i "s#^import $n from .*#const $n = '';#" src/_entry.js; done; fi
if [ "$SEC" = boulangerie ]; then for n in AV_W4 AV_M3 AV_T1; do sed -i "s#^import $n from .*#const $n = '';#" src/_entry.js; done; sed -i "s#^import PPL_BM from .*#const PPL_BM = '';#" src/_entry.js; fi
if [ "$SEC" != boulangerie ]; then sed -i "s#^import VAN_D_URL from .*#const VAN_D_URL = '';#" src/_entry.js; fi
if [ "$SEC" != service ] && [ "$SEC" != logistique ] && [ "$SEC" != stores ] && [ "$SEC" != btp ]; then sed -i "s#^import VAN_\([AB]\)_URL from .*#const VAN_\1_URL = '';#" src/_entry.js; fi
if [ "$SEC" != boulangerie ]; then sed -i "s#^import PPL_BM from .*#const PPL_BM = '';#" src/_entry.js; fi
if [ "$SEC" != garage ]; then for n in LIFT_F LIFT_C TOW; do sed -i "s#^import $n from .*#const $n = '';#" src/_entry.js; done; fi
npx esbuild src/_entry.js --bundle --minify --format=iife --target=es2020 --loader:.glb=dataurl --define:__SECTOR__="\"$SEC\"" --outfile=dist/app_$SEC.js --log-level=warning
SEC=$SEC python3 - <<'PY'
import base64,os
sec=os.environ['SEC']
titles={'general':'FynUp Consulting · Vision ERP 3D (démo)','service':'Éclair Électricité · Maquette 3D','boulangerie':'Maison Levain · Maquette 3D','garage':'Mécanova · Maquette 3D','fitness':'Kinetika · Maquette 3D','logistique':'Cargolac · Maquette 3D','stores':'Paresol · Maquette 3D','immobilier':'Régie Belvédère · Maquette 3D','barbier':'Barberousse · Maquette 3D','football':'Dribble Lab · Maquette 3D','btp':'Rénovex · Maquette 3D','dentaire':'Dentelia · Maquette 3D'}
t=open('src/template.html',encoding='utf-8').read().replace('FynUp Consulting · Vision ERP 3D (démo)',titles[sec])
css={'boulangerie':[('#12aec6','#1f2328'),('#0b7285','#111418'),('#095c6b','#000000'),('#075666','#111418'),('rgba(18,174,198','rgba(31,35,40')],'service':[('#12aec6','#f5a300'),('#0b7285','#8a5200'),('#095c6b','#6b4100'),('#075666','#5a3600'),('rgba(18,174,198','rgba(245,163,0')],
'garage':[('#12aec6','#e5412a'),('#0b7285','#b8301d'),('#095c6b','#8f2415'),('#075666','#7a1f12'),('rgba(18,174,198','rgba(229,65,42')],
'fitness':[('#12aec6','#6d4be0'),('#0b7285','#4b30b5'),('#095c6b','#3a2490'),('#075666','#2f1d77'),('rgba(18,174,198','rgba(109,75,224')],
'logistique':[('#12aec6','#1f6feb'),('#0b7285','#1650b5'),('#095c6b','#123f8c'),('#075666','#0e3270'),('rgba(18,174,198','rgba(31,111,235')],
'stores':[('#12aec6','#d9693a'),('#0b7285','#a94a22'),('#095c6b','#86391a'),('#075666','#6b2d14'),('rgba(18,174,198','rgba(217,105,58')],
'immobilier':[('#12aec6','#1e3a8a'),('#0b7285','#16306f'),('#095c6b','#10255a'),('#075666','#0c1c45'),('rgba(18,174,198','rgba(30,58,138')],
'barbier':[('#12aec6','#9b1c2e'),('#0b7285','#761423'),('#095c6b','#5a0f1b'),('#075666','#450b14'),('rgba(18,174,198','rgba(155,28,46')],
'football':[('#12aec6','#1f9d55'),('#0b7285','#17793f'),('#095c6b','#105a2f'),('#075666','#0b4423'),('rgba(18,174,198','rgba(31,157,85')],
'btp':[('#12aec6','#2f4b66'),('#0b7285','#243a50'),('#095c6b','#1a2b3b'),('#075666','#122030'),('rgba(18,174,198','rgba(47,75,102')],
'dentaire':[('#12aec6','#19b38a'),('#0b7285','#128a6a'),('#095c6b','#0d6a51'),('#075666','#095040'),('rgba(18,174,198','rgba(25,179,138')]}.get(sec,[])
for x,y in css: t=t.replace(x,y)
a=open(f'dist/app_{sec}.js',encoding='utf-8').read().replace('</script','<\\/script')
pre=''
p='logo/logo.png'
if os.path.exists(p):
    pre='window.__LOGO="data:image/png;base64,'+base64.b64encode(open(p,'rb').read()).decode()+'";'
out={'general':'dist/erp-3d-fynup.html'}.get(sec,f'dist/erp-3d-{sec}.html')
open(out,'w',encoding='utf-8').write(t.replace('/*APP*/',pre+a))
print(out, os.path.getsize(out)//1024,'Ko')
PY
