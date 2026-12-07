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
Hooks de debug : `window.__erp` (enter, select, flyTo, camera, controls), `__DEPTS`, `__workers`, `__desks`, `__PPL_SRC` (modèles de personnages source).
Pour des gros plans : `controls.minDistance = 0.05; camera.near = 0.03`, attendre `controls.enabled` (fin du tween) avant de forcer la caméra.

## Ce qui a changé (7 déc. 2026)
- **Mains** : le maillage « moufle » des GLB est retiré (`stripMitten`) et remplacé par une main articulée procédurale (`buildHandGeo`) : paume, 4 doigts à 3 phalanges, pouce, poignet. Géométrie partagée, matériau = peau du personnage. Orientation absolue (paume vers le bas, doigts vers l'écran) calculée dans le repère de la personne ; mini IK sur UpperArm + LowerArm.
- **Design de base conservé** : bureau GLB d'origine (avec sa chaise recentrée), décor, ville, voitures et couleurs inchangés. Vérifié par comparaison de la vue extérieure avec la maquette d'origine. Les mains articulées s'adaptent au clavier du GLB (`handT` d'origine).
- **Planning** : portables reculés de 1,3 à 1,12 pour tenir entièrement sur le plateau (bord à 1,4).
- **Direction** : Maxime (`nick`) à son bureau ; aucun collaborateur autour de la grande table (volontaire).
- **Pauses** (`walkTick`) : les collaborateurs des bureaux se lèvent de temps en temps, marchent dans la salle (waypoints bornés à ±4,1 m), restent quelques secondes puis se rassoient exactement dans la même pose.
- **Véhicules** : les voitures dessinées par code sont masquées tant que le modèle 3D n'est pas chargé (plus de voitures « carrées » au démarrage sur un PC lent).
- **Définition** : résolution max 1,5 (léger) / 2 (complet) / 2,5 (`?q=ultra`, force le mode complet, ombres 4096), ombres du soleil 1536 (léger) / 2048 (complet). La résolution adaptative (`adaptRes`) descend toute seule si ça saccade (plancher 0,7). Prénoms visibles seulement dans la salle ouverte.
- Prénoms : « Lucas » supprimé partout ; « Maxime » réservé au directeur. Pas de chemise rose pour les hommes.
- Vie : tête des assis qui glisse parfois vers le côté, frappe au clavier.

## Pièges rencontrés
- Le zip de sources ne contient pas `assets/` (sauf `opt/`) : les GLB ont été récupérés depuis les dataurl du HTML construit (ordre = ordre des `import` de head.js).
- `geometry.boundingBox` d'un maillage découpé par index compte TOUS les sommets : calculer la boîte depuis l'index (`__chairBB`).
- Le GLB de bureau est un maillage généré (texture en fragments, taches noires visibles de très près) : c'est le design d'origine, volontairement conservé. Un essai de bureau procédural a été retiré à la demande de Pierrot (le design de base doit rester).
- Un Chromium logiciel ne mesure pas la fluidité GPU : tester `?q=low` / `?q=high` sur l'Intel Iris Xe de Pierrot.
- Les captures gros plan exigent `camera.near` bas et d'attendre la fin du tween caméra.
- Envoi vers le PC : 25 Mo max par fichier.

## Finition « jeu vidéo » (mode complet uniquement, le mode léger reste inchangé)
- **Occlusion ambiante (GTAO)** : ancre meubles, personnages et voitures au sol. Le verre et les sprites sont exclus de la passe.
- **Finition colorimétrique** : vignette douce + saturation légère, avant OutputPass.
- **Vernis des voitures** (`polishCar`) : clearcoat et reflets.
- **Vent dans les arbres** (`windify`) : déformation en vertex shader, aucun coût CPU.
- **Asphalte** : granulation réduite.
- **Tests** : `Q=high node qa/qar.js ...` pour tester le mode complet (par défaut `?q=low`).
- **Supabase** : `EMPTY()` est construit depuis les données du secteur, donc la table `kpi_3d` (colonnes `dept`, `key`, `value`) marche dans les 4 secteurs.
