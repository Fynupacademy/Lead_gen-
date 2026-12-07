# Maquette ERP 3D (FynUp) — sources

Un moteur three.js 0.170, un seul fichier HTML autonome (~16,7 Mo) par secteur : `general`, `service`, `boulangerie`, `boutique`.

## Build
```bash
npm install                      # three + esbuild
./build_sector.sh general        # -> dist/erp-3d-fynup.html
./build_sector.sh service        # -> dist/erp-3d-service.html
./build_sector.sh boulangerie    # -> dist/erp-3d-boulangerie.html
./build_sector.sh boutique       # -> dist/erp-3d-boutique.html
```
`src/head.js` + `engine.js` + `tail.js` sont concaténés, bundlés par esbuild (IIFE, `.glb` en dataurl) puis injectés dans `src/template.html`.

## Ajouter un secteur
1. `head.js` : nouvelle entrée dans `SECTORS` (company, brand, depts, data, libellés, `ev`, `logic`, drapeau). Le bloc `SECTOR/SECTORS/SX` doit rester AVANT `const CONFIG`.
2. `engine.js` : fonction d'intérieur `xxxRoom(id, c, Rm, BZ)` appelée au début de `buildRoom` (modèle : `bakeryRoom`).
3. `build_sector.sh` : ajouter le titre de page dans `titles`.
4. Garder « Du potentiel au réel » (constante `FOOT`, tail.js) et ne jamais écrire « FynUp » sur un secteur.

## Contrôle qualité (obligatoire avant livraison)
Playwright (global) + Chromium logiciel. Rendu lent : compter plusieurs minutes.
```bash
node qa/qa.js erp-3d-boutique.html t '[{"js":"typeof window.__erp","name":"x"}]'   # doit afficher "object" et errs []
node qa/qaw.js erp-3d-fynup.html g all       # 4 vues (dessus, côté, face, arrière) de chaque personne assise -> shots/
python3 qa/mont.py g ../shots/sheet.png      # planche de contrôle (lancer depuis qa/)
node qa/qar.js erp-3d-fynup.html Rg          # 2 vues de chacune des 6 salles
```
Hooks de debug : `window.__erp` (enter, select, flyTo, camera, controls), `__DEPTS`, `__workers`, `__desks`, `__chairBB`, `__PPL_SRC` (modèles de personnages source).
Pour des gros plans : `controls.minDistance = 0.05; camera.near = 0.03`, attendre `controls.enabled` (fin du tween) avant de forcer la caméra.

## Ce qui a changé (7 déc. 2026)
- **Mains** : le maillage « moufle » des GLB est retiré (`stripMitten`) et remplacé par une main articulée procédurale (`buildHandGeo`) : paume, 4 doigts à 3 phalanges, pouce, poignet. Géométrie partagée, matériau = peau du personnage. Orientation absolue (paume vers le bas, doigts vers l'écran) calculée dans le repère de la personne ; mini IK sur UpperArm + LowerArm.
- **Bureau** : le GLB de bureau (texture bruitée, taches noires) est remplacé par un poste dessiné par code (`desk`, `deskProps`) : plateau, piètement, caisson, écran fin + pied, clavier à touches texturées (`KEY_TEX`), tapis + souris, câbles, tasse, pot à crayons, bloc-notes, téléphone, plante, lumière d'écran sur le plateau. Seule la **chaise** du GLB est conservée (plus grosse composante connexe uniquement).
- **Géométrie assise (règle)** : bureau centré en (x, z), bord avant du plateau à z+0.4. Personne à (x-0.065, z+0.58), face π ; clavier à z+0.12 ; poignets (`handT`) = [0.035, 0.83, 0.36] (hauteur poignet = dessus des touches + 0.05). Le torse ne traverse plus le plateau.
- **Planning** : portables posés à z=1.1 (plateau jusqu'à 1.4), clavier texturé, écran incliné ; chaises à 1.62, personnes à 1.58.
- **Direction** : Maxime (`nick`) à son bureau, clavier + souris + tasse ; aucun collaborateur autour de la grande table (volontaire).
- Prénoms : « Lucas » supprimé partout ; « Maxime » réservé au directeur. Pas de chemise rose pour les hommes.
- Vie : tête des assis qui glisse parfois vers le côté, frappe au clavier.

## Pièges rencontrés
- Le zip de sources ne contient pas `assets/` (sauf `opt/`) : les GLB ont été récupérés depuis les dataurl du HTML construit (ordre = ordre des `import` de head.js).
- `geometry.boundingBox` d'un maillage découpé par index compte TOUS les sommets : calculer la boîte depuis l'index (`__chairBB`).
- Le GLB de bureau est un maillage généré (2 800 composantes, texture en fragments) : ne pas le réutiliser pour des gros plans.
- Un Chromium logiciel ne mesure pas la fluidité GPU : tester `?q=low` / `?q=high` sur l'Intel Iris Xe de Pierrot.
- Les captures gros plan exigent `camera.near` bas et d'attendre la fin du tween caméra.
- Envoi vers le PC : 25 Mo max par fichier.
