---
name: "fynup-erp-3d-maquette"
description: "Créer ou adapter une maquette ERP 3D FynUp (three.js, un seul HTML) pour un prospect ou un secteur : ville, bâtiment, coupe avec départements, KPI animés, branchement Supabase kpi_3d."
---

# Maquette ERP 3D FynUp

Base de travail déjà construite par Pierrot (FynUp Consulting). Un moteur 3D unique, une config par secteur. Objectif : montrer à un prospect « voilà votre entreprise vue en 3D, avec vos chiffres ». Vente d'abord, construction ensuite.

## Règles de Pierrot (à respecter)
- Réponses en français, courtes, directes, structurées (réponse courte, explication, détail, exemple chiffré).
- Ne pas construire de Supabase ni de formulaire tant qu'il n'y a pas de client. La maquette sert à vendre.
- Clé Supabase : uniquement la clé anon. Jamais la clé service.
- Ne jamais lui demander de se connecter à un service qu'il refuse.
- Dans les supports FynUp, ne montrer que ce qu'il sait faire ou a déjà fait.
- Il utilise ses propres liens : les dépôts restent privés. Ne pas rendre public sans son accord.
- Chaque livraison doit montrer la VRAIE branche du métier : l'intérieur doit correspondre à l'entreprise (boulangerie = fours, pétrin, vitrine, boulangers en toque ; pas des bureaux génériques).
- Visé : l'« effet wahou » avec une qualité numérique haut de gamme. Pierrot corrige les incohérences visuelles une à une (route sur une ligne blanche, route qui mène nulle part, chantier sans entrée). Toujours vérifier que routes, clôtures, entrées et parkings forment un ensemble logique avant de livrer.
- Quand il demande d'alléger : il veut retirer « par parcimonie » (quelques arbres, tours, personnages, voitures), sans abîmer le rendu. Proposer une seule meilleure option, et dire qu'on ne peut pas mesurer la vraie fluidité sans sa carte graphique.

## Où sont les sources
1. Vérifier d'abord si `/home/claude/erp3d` existe dans l'espace de travail.
2. Sinon, récupérer le zip sur son PC : `C:\Users\conta\OneDrive\Desktop\FYNUP\Éléments 3D\Sources-maquette-3D.zip` (device_stage_files, ou device_bash dans `$HOME/mnt/Desktop`). Il contient src/ (head.js, engine.js, tail.js, template.html), scripts de build, logo. Sans assets ni node_modules : les réinstaller (`npm i three@0.170 esbuild`) et récupérer le modèle GLB des personnages si manquant (demander à Pierrot de le joindre, ne pas inventer).
3. Dossier de livraison unique : `FYNUP\Éléments 3D\` (dans le Bureau OneDrive). Ne rien écrire ailleurs (pas dans CLASSEUR, pas dans Downloads). Les sources complètes (code + modèles 3D, personnages dans assets/ppl) sont dans `FYNUP\Éléments 3D\Sources 3D complet\` en 6 zips. Le code est dans `Sources-3D-1-code.zip`, à refaire après chaque évolution. Le vieux `Sources-maquette-3D.zip` est supprimé.

## Architecture
- `src/head.js` : détecte le secteur (`__SECTOR__`), contient `SECTORS = {general, service, boulangerie, ...}` et `CONFIG`. Le bloc `SECTOR/SECTORS/SX` doit être AVANT `const CONFIG`, sinon erreur « Cannot read properties of undefined (reading 'company') ».
- `src/engine.js` : scène three.js (ville, bâtiment, salles, personnes, caméra).
- `src/tail.js` : interface (KPI, flux d'événements, pied de page, `window.__erp`).
- `src/template.html` : coquille HTML, marqueur `/*APP*/` où le JS est injecté.
- Build : `./build_sector.sh <general|service|boulangerie|nouveau>` concatène head+engine+tail, esbuild en IIFE (`--define:__SECTOR__`, loader `.glb=dataurl`), puis injecte dans le template. Sortie : un seul HTML d'environ 17 Mo, qui marche hors ligne.

## Clés de config d'un secteur (objet SECTORS[nom])
- `company`, `title`, `brand:{name, sub}` : nom affiché sur le toit et en haut à gauche. **Ne jamais mettre « FynUp » sur la maquette d'un secteur.** Texte court : nom seul en grand, sous-titre optionnel en petit (« Boulangerie » + « PÂTISSERIE », ou « Services » seul). Un texte long déborde.
- `depts` : noms des départements (name, short). `sites[]` ou `noSites:true` (pas de chantiers, ex. boulangerie).
- `data` : état de démo complet (CA, objectif, devis ou commandes, interventions ou fournées, stock, impayés, marge, trésorerie). Chiffres fictifs réalistes.
- Libellés : `kDevis`, `bDevis`, `bStock`, `bCa`. Textes du flux : `ev`. Surcharges de logique : `logic` (garde status, remplace sub/rows/todo).
- Drapeaux d'intérieur : `bakery:true` (laboratoire boulanger), `trade:true` (palettes et matériel pour métiers de services). Pour un nouveau métier, créer un drapeau et une fonction d'intérieur sur le même modèle.

## Vie de la ville et de la parcelle (acquis, à reprendre dans tout nouveau secteur)
- Écrans de bureau animés : `drawScr(g,v,t)` dessine une courbe, des barres et un chiffre sur 3 canevas partagés (`SCREEN_MATS`, `SCR_CV`). Les écrans du modèle GLB de bureau reçoivent un plan superposé (`DSC = {x:-0.065,y:0.365,z:-0.345,w:0.67,h:0.34,rx:0}`). Les tableaux muraux (`makeBoard`, liste `BOARDS`, couche « LIVE », brillance des barres) se repeignent via `boardTick`.
- Prénoms au-dessus des personnages : Les prénoms doivent correspondre au sexe du modèle 3D : listes `FEM` et `MAS`, `nextName(fem)`, `addNameTag(key,parent,y,scope,fem)`. Les personnages d'intérieur et les ouvriers (GLB) reçoivent `w.fem` au chargement des modèles (ordre `PEOPLE_URLS` = homme business, femme business, homme casual, femme casual : indice impair = femme) ; le prénom n'est créé qu'après `w.fem` (ou après ~300 passes de `nameTick`). Les passants et cyclistes extérieurs sont des silhouettes neutres (liste `NAMES` mélangée). Si on ajoute un modèle de personnage, mettre à jour cette règle de sexe. Fonction `nameTick()` appelée depuis `updateLabels()`. Portée `'int'` (dans le bâtiment, visible jusqu'à 80, fondu) ou `'ext'` (dehors, 34). Étiquette en pastille blanche (`.ntag` dans template.html).
- Parcelle : une vraie clôture (`FENC`, `fenceRun`, `gatePillar`, `parcelFence()`) à la place de la ligne blanche, avec portails (`gates`: n:[0], e:[10], w:[-10]; le sud est fermé), largeur de portail 3,3, retrait 0,35. La route ne doit jamais passer sur la clôture. `const FENC` se définit AVANT `const PARC`, sinon erreur « reading 'post' ».
- Chantiers (petites maisons) : pas de route sur route sur route. `siteCompound(g,idx)` fait une cour de gravier clôturée avec portail, bandes de danger (`HAZ`), gyrophare (`BEACON`), chemin pavé, et 2 ouvriers casqués qui travaillent (`person()` avec `helmet:true, out:true, top:0xff7a1a`). Largeur xB = 8,2 (5,6 pour le chantier 3 pour ne pas toucher le parking). Chaque entrée de chantier a un raccord de route (`junction(px,pz,dx,dz,bw,r,y)`) avec ouverture et ligne blanche visibles.
- Parking : petit parking de l'entreprise, FERMÉ (bordure sud complète, pas de route ni de portail au sud). Pierrot l'a demandé ainsi après un essai avec ouverture.
- Voitures : roues séparées par `splitCarWheels` et rotation `wheel.rotation.z += vitesse*dt/0.313`. Garder le GLB de voiture d'origine (`../assets/hf/voiture1_web.glb`) : la version simplifiée ou à textures 512 était floue et le toit sombre.

## Performance et fluidité (acquis)
- Mode automatique carte intégrée : `LITE` dans engine.js lit `WEBGL_debug_renderer_info` ; si Intel, UHD, Iris, HD Graphics, Mali, Adreno, PowerVR ou SwiftShader (ou `?q=low`) : ombres `PCFShadowMap`, résolution max 1,5 (au lieu de 2). MSAA 4 reste ACTIF partout (sans lui : bords crénelés sur Intel/UHD, défaut remonté par Pierrot) ; seul `?q=low` le coupe. `?q=high` force le rendu complet. `window.__LITE` et `window.__GPU` servent au diagnostic. Cas réel de Pierrot : Intel Iris Xe, GPU à 87 % dans le Gestionnaire des tâches, d'où la saccade à l'entrée.
- Animations seulement dans la pièce ouverte : `screenTick` et `boardTick` ne tournent que si `mode==='int'` et `sel.type==='room'`. Les tableaux repeints sont ceux de la pièce choisie (`roomOf(b.par)`), un par 0,03 s. Écrans à ~7 Hz (0,14 s).
- Résolution adaptative `adaptRes()` (`PR_MAX`/`PR_CUR`, plancher 1,0 (en dessous, bords flous)). Ombres du soleil à 1024, mises à jour une image sur deux (`shadowMap.autoUpdate=false`). `optimizeScene()` à 4,5 s et 12 s : ombres coupées sur les objets de rayon < 0,2, `renderer.initTexture` échelonné. Bloom en demi-résolution. Pas de `backdrop-filter` sur `.glass`.
- Réglages de parcimonie actuels : arbres éparpillés `n < 20`, tours de ville : 2 sur 5 retirées (`TW_N`), piétons `max(1, round(len/24))`, 2 vélos par bande, arbres/tours en GLB allégés (`assets/opt/arbre.glb` 780 Ko, `tour.glb` 2,2 Mo, via gltf-transform).
- Ce qui ne marche pas : gltf-transform `simplify` ne réduit presque pas tours et arbres (coutures UV). La scène pèse environ 3,4 millions de triangles avant coupes (tour 28 000, arbre 7 200, voiture 19 700).
- Poids du fichier : 11,7 à 12,8 Mo par maquette (limite fixée par Pierrot : 16 Mo, le dashboard Supabase ne pèse presque rien : simple `fetch`).
- Si ça saccade encore : retirer un tiers des arbres restants et des personnages, ou baisser les ombres à 512. Conseiller aussi de brancher le chargeur et de mettre Windows en « Performances optimales » (sur batterie, le GPU est bridé).

## Ajouter un nouveau secteur (procédure)
1. Demander le métier et 3 ou 4 éléments visibles typiques (ex. garage : pont élévateur, pneus, caisse atelier).
2. Ajouter l'entrée dans `SECTORS` (nom, brand, depts, data, libellés, ev, logic, drapeau).
3. Dans engine.js, écrire `xxxRoom(id, c, Rm, BZ)` appelée au début de `buildRoom(id)` (`if (SX.xxx && xxxRoom(...)) return;`), sur le modèle de `bakeryRoom`. Facturation et direction restent des bureaux. Habiller les personnes (`person(..., {baker:'chef'|'shop'})` : toque et tablier sur les os Head et Chest/Spine) selon le métier.
4. Ajouter le secteur dans `build_sector.sh` (titre de page « <Nom> · Maquette 3D »).
5. Garder le slogan « Du potentiel au réel » en bas à droite (constante `FOOT` dans tail.js). Il reste sur TOUTES les maquettes.
6. Construire, tester, livrer.

## Tests
- `python3 chk.py <fichier.html>` : doit afficher `typeof window.__erp` = object et aucune erreur de page.
- Captures : `shoot_room5.py <fichier> <salle>` (sélection de salle, attentes de 15 s, zoom 2×). Le rendu logiciel (swiftshader) est lent : les tweens de caméra aussi, les surcharges directes de caméra ne sont pas fiables. Prévoir plusieurs minutes.
- Toujours regarder l'image de l'intérieur du métier ET le texte du toit avant de livrer.
- Captures utiles : `shoot_top.py <fichier> <sortie> px py pz tx ty tz` (caméra extérieure), `shoot_close.py <fichier> <salle> <sortie> k` (une salle), `shoot_desk.py <fichier> <idx> <sortie> dx dy dz` (un bureau), `stat.py` (nombre de mesh et de triangles), `dbg.py`. Le rendu logiciel ne mesure PAS la vraie fluidité GPU.
- Vérifier à chaque build des 4 secteurs (`general`, `service`, `boulangerie`) : `chk.py` sans erreur de page pour chacun. Le fichier général est `dist/erp-3d-fynup.html`.
- Piège d'ordre dans le code : une constante utilisée avant sa définition donne une erreur de page (ex. `FENC`). `chk.py` la détecte.
- CONTRÔLE DES BUREAUX ET CHAISES (obligatoire avant toute vidéo ou livraison, Pierrot zoome dans les bureaux) : vérifier en gros plan, depuis 2 angles, chaque table de réunion et chaque poste, avec les interfaces masquées (`add_style_tag body > *:not(canvas){display:none}`). Scripts : `qa_rooms.py <fichier> <tag> <salles> [dx:dy:dz,...]` (vues de salle), `qa_pts.py <fichier> <tag> '[[tx,ty,tz,cx,cy,cz],...]'` (cible + caméra), `qa_desks.py` (postes GLB). Crochets de debug : `window.__DEPTS`, `window.__workers` (sit, fem, g), `window.__desks`.
- Bug vécu (7 déc. 2026) : `chairAt(c,x,z,ry)` avait le dossier du mauvais côté (z=+0.24) ; les chaises à réunion (planning, direction) avaient le dossier côté table et les personnages assis à l'envers. Règle : `ry` = direction vers laquelle la chaise regarde, dossier à z=-0.24 local (`ry=π` pour une chaise côté +z qui regarde la table). Le fauteuil du bureau GLB `desk.glb` est bon (dossier à +z, derrière l'assis).
- Bureaux GLB : un collaborateur assis à un bureau sur deux dans chaque salle (compteur `DESK_CNT`, indices 0, 2, ...). Au chargement du GLB, la personne est repositionnée à la chaise du GLB : `(x+0.39, z+0.27)`, rotation `π+0.35` (face à l'écran). Pierrot veut au moins un collaborateur par salle de bureaux.
- Table de direction : pas de collaborateurs assis (il y a déjà un cadre au bureau). Seule la table de planning a 2 assis avec portables.
- Ordinateurs portables (`laptopTable`) : écran animé avec `SCREEN_MATS` (fond coloré, courbe, barres), plan à `z-0.1+0.009`. Un portable sans contenu est signalé par Pierrot comme incohérence.
- Chariot du stock : position locale (0.8, 2.4), à plusieurs mètres de tout rayonnage (l'ancien (2.6, 3.0) touchait une étagère).
- Tenues variées : chaque personnage GLB reçoit sa propre couleur de costume, chemise, cravate, t-shirt, pull, jean et cheveux (palettes homme/femme séparées, matériaux clonés par nom : Suit/Shirt/Tie_/Tee_/Knit/Denim/Hair_). Le sexe vient du modèle (indice pair = homme). On ne change pas la peau (la texture du visage ne suivrait pas). Pas de chemise rose pour les hommes (le modèle business-man paraît féminin) : le premier collaborateur (workers[0], modèle business-man, ex-« Lucas ») est retiré (`w.gone`) et « Lucas » n'est plus dans la liste MAS. Mains sur clavier (règle : la personne doit être EN FACE de l'écran, mains posées sur le clavier, jamais bras écartés) : chaque personne assise reçoit `w.handT=[x,y,z]` (cible des poignets en repère local de la personne) et un mini IK (descente de coordonnées sur UpperArm xyz + LowerArm x, cible ±0.1 en x) place les mains sur le clavier, avec petite oscillation de frappe (`w.sk.typ`). Bureaux GLB : la chaise du modèle est décalée de 45 cm du clavier, donc au chargement on sépare la chaise du bureau (composantes connexes du maillage, centre dans x 0.03..0.8 / z -0.1..0.7 ; la chaise est la plus grosse composante) et on la recentre sur x-0.065 ; la personne est en (x-0.065, z+0.31) face à l'écran (rotation π), handT=[0,0.78,0.3]. Laptops de la table planning à z=1.3, handT=[0,0.8,0.3]. Toujours vérifier en vue du dessus ET de côté. Pierrot : chaque collaborateur habillé différemment, les femmes en tenue féminine (jupe ou pantalon), les hommes en tenue masculine.

## Livraison (piège connu)
1. Copier vers `/mnt/user-data/outputs/`.
2. VÉRIFIER que la copie a réussi (taille, date). Ne pas enchaîner avec `&&` après un `grep -c` : il renvoie 1 quand il n'y a aucun résultat et coupe la chaîne (le é est échappé dans le JS minifié). Une fois, des fichiers périmés ont été livrés ainsi.
3. `device_commit_files` avec `force:true` vers `FYNUP\Éléments 3D\`.
4. Relister le dossier et annoncer les noms de fichiers. Les 3 maquettes : `Maquette-3D-generale.html` (vient de `erp-3d-fynup.html`), `Maquette-3D-entreprise-de-services.html`, `Maquette-3D-boulangerie.html`, plus `Sources 3D complet\Sources-3D-1-code.zip` (refaire le zip après chaque évolution : engine.js, head.js, tail.js, template.html, assets/opt). Toujours envoyer aussi la maquette générale à Pierrot avec SendUserFile.
   Si `device_commit_files` répond « device not connected », envoyer par SendUserFile et réessayer plus tard.
5. Suppression sur son PC : seulement avec `device_request_delete_permission` et son accord.

## Acquis session 8-9 déc. (cloud Claude Code, dépôt Lead_gen-/erp3d, branche claude/nifty-wozniak-bu2193)
### Environnement de travail
- Sources : `erp3d/` du dépôt (src/head.js + engine.js + tail.js, `build_sector.sh <general|service|boulangerie>` → `dist/erp-3d-<secteur>.html`, général = `erp-3d-fynup.html`). Plus de secteur boutique (supprimé à la demande de Pierrot : niveau insuffisant).
- QA : `erp3d/qa/` (qx.js extérieur, qar.js salles, qc.js vues libres `node qa/qc.js <fichier> <préfixe> '{"nom":[[cam],[cible]]}'`, qz2/qz3 gros plans personnages, qfl.js audit des objets flottants). Playwright + swiftshader : lancer en `nohup` (commande > 2 min tuée).
- Compression : gltfpack `-cc -kn`. `-noq` OBLIGATOIRE pour voitures, camionnettes, tour, arbres (le code lit les positions brutes : roues, déformations). Quantification (`-vp 14 -vt 12 -vn 8`) OK pour nourriture, décor ville, accessoires. Avatars rigués non compressés. `loadGLB` utilise `MeshoptDecoder`. Originaux dans `assets/orig_unpacked/`.
- Génération 3D : Higgsfield `meshy_v6_text_to_3d` (mode full, ~5000 polys, ≈25 crédits), repack texture 512. Retirer les assiettes blanches des GLB de nourriture (`strip.py`).
### Règles de Pierrot ajoutées
- Garder les couleurs des voitures. Thème = couleur de l'entreprise sur TOUT (enseigne, salles, véhicules, vêtements, canapés).
- Murs : extérieur selon la marque, intérieur gris clair (0xd9dcdf) sur tous les secteurs.
- Plus de flux animés (arcs + boules lumineuses entre salles) ni de disque central dans AUCUN secteur (`FLOWS` filtré à vide dans tail.js, hub non ajouté) : Pierrot les considère comme des « guirlandes ». Étagère GLB du stock : longueur (2,1 m) sur l'axe z du modèle, donc `ry=0` contre le mur est (sinon elle part en travers de la salle). Noms de livraison : Maquette-3D-FynUp.html, Maquette-3D-Eclair-Electricite.html, Maquette-3D-Maison-Levain.html (jamais de fichier boutique).
- Pas de poubelles de rue. Passage piéton complet (7 bandes à y=0.11, au-dessus du sol du parking).
- Enseigne de toit : bord bas au-dessus de la dalle (`roofY+3.7`), canvas 300 px/m.
- Bords nets : MSAA actif, résolution adaptative ≥ 1,0.
- Boulangerie : un seul présentoir vitré + caisse, pas de produits sur les tables, produits dans des paniers en osier, production sur échelles/chariots sans assiettes, nourriture sur supports (`foodSpot`, `basketW`, `displayFridge`, `bistroSet`), réfrigérateurs vitrés (jamais des boîtes pleines), Manon se déplace vers le bureau de sa collègue (commandes), Théo va du four à sole au four à chariots puis au batteur, canapés turquoise (`TH.sofa 0x1fb3a6`), liserés colorés d'état au sol autour des salles CONSERVÉS sur tous les secteurs (vert/jaune/rouge = niveau de la salle, validé par Pierrot), pas de fils de données, pas de distributeur.
- Coiffes : toque de chef procédurale (`addToque`, réutilisable pour le restaurant) ; casque de chantier du service (`addWorkwear`). Les deux se posent via `headRig(k)` : repère de l'os Head (Y haut, Z devant), indépendant de l'orientation des os des rigs Meshy. Ne JAMAIS poser un demi-dôme directement sur l'os (il apparaît à plat ou flottant).
- Objets posés : plan de travail inox à y=0.875 ; vérifier les flottements avec `qa/qfl.js` avant livraison.
- Service « Éclair Électricité » : orange-jaune (main 0xffb000, dégradé enseigne #ffe36b→#ffc21a→#ff9500), camionnettes d'intervention, ouvriers avec casque.
### Livraison dans ce mode cloud
- Publier chaque maquette en artefact (publish_files avec slug + base_version, chemin `index.html`) ET envoyer le HTML avec SendUserFile (display « attach ») : Pierrot ouvre le fichier téléchargé. Toujours redonner les 3 liens (FynUp général, Éclair Électricité, Maison Levain).
- Commit avec les lignes d'attribution demandées ; pas de PR sans demande.
- Restaurant (prévu) : terrasse de jour (parasols, tables rondes, serveurs, cuisiniers, réutiliser `addToque`), pas de guirlandes lumineuses.
- Dashboard : en attente de la connexion Supabase `kpi_3d` pour test (clé anon uniquement) ; la maquette n'utilise que `fetch`, poids négligeable.

## Utilisation en rendez-vous (vente)
- Ouvrir la maquette du secteur du prospect. Parcours : ville, entrée dans le bâtiment, coupe, clic sur un département, KPI qui bougent, flux d'événements.
- Phrase de cadrage : « Ce sont des chiffres fictifs. Avec vos données, c'est votre entreprise. »
- Montrer le métier avant les chiffres : le prospect doit se reconnaître (fours, vitrine, chantiers).
- Ne pas promettre ce qui n'est pas construit. Aujourd'hui : maquette de démo. Le branchement aux vraies données se fait une fois le client signé.

## Branchement réel (après signature uniquement)
Architecture : Formulaire de saisie (avec login e-mail + mot de passe) vers Supabase vers maquette 3D.
- Table `kpi_3d` (une ligne par période et par indicateur : CA, objectif, devis ou commandes, stock, impayés, marge, trésorerie).
- La maquette lit avec la clé anon et un RLS en lecture seule. Le formulaire écrit via un utilisateur authentifié.
- Exposer l'état via `window.__erp.setState(...)` ; la maquette expose aussi `flyTo`, `setLimits`, `enter`, `exit`, `select`, `getState`, `camera`, `controls`.
- Non testé à ce jour : tester avec un projet Supabase de démo avant d'engager un client.

## À améliorer (non fait)
- Extérieur boulangerie : fait dans la variante boutique (le fichier boulangerie d'origine garde l'immeuble vitré).
- Variante services : seul le stock est spécifique.
- Intégration à la Carte FynUp (bouton vers la maquette hébergée) : seulement sur demande de Pierrot.

## Pièces animées fabriquées en CAO (build123d)
But : des machines nettes (pont élévateur, convoyeur, tapis, fauteuil…) qu'on anime dans la maquette.
1. Installé automatiquement par le script de l’environnement dans `/opt/cad` (lancer avec `/opt/cad/bin/python`). Sinon : `uv venv /opt/cad && uv pip install --python /opt/cad/bin/python build123d` (PyPI suffit ; ne pas lancer le `curl | sh` du site).
2. Écrire la pièce en Python (exemple : `erp3d/tools/cad/lift.py`). Séparer en un GLB fixe et un GLB par partie mobile.
3. PIÈGE UNITÉS : build123d travaille en millimètres. Multiplier par 1000 avant l'export (`scale(part, 1000)`), `linear_deflection=4`, sinon la pièce est 1000 fois trop petite et invisible.
4. Axe : le GLB sort en Z vers le haut ; dans three.js faire `rotation.x = -Math.PI / 2`.
5. Import : `import X from '../assets/<dossier>/x.glb'` dans `head.js`, ligne neutralisée dans `build_sector.sh` pour les secteurs qui ne l'utilisent pas ; chargement par `loadGLB` dans `extraLate` ; recolorer les matériaux au thème.
6. Animation : enregistrer une fonction `(t, dt) => …` dans `ANIMS` (appelée dans `updateWorld`, coupée si REDUCED). Exemple : `xAnimLifts` dans `src/extra.js`.
7. ÉCHELLE : ne jamais se fier à `userData.len` ; mesurer avec `Box3.setFromObject` puis rescaler (voiture 4,2 m de long). Vérifier à l'image que voitures, personnes et machines ont des proportions réelles.
8. Poids : ~90 Ko par pièce simple, 600–800 Ko si très détaillée. Plafond du fichier 16 Mo (actuellement ~12 Mo).
Règle de design : une animation vedette par maquette (garage = ponts, boulangerie = four, logistique = convoyeur…), les petits mouvements en complément.
9. text-to-cad complet (commande `cad`, skill `cad`) : installé par le script de l'environnement dans `/opt/text-to-cad`, version figée 0.11.25 (commit 644b13f), télémétrie et mise à jour automatique coupées. Ne pas mettre à jour sans relire les changements.
10. Chaîne testée de bout en bout avec `cad` : `cad server start` (une fois) ; `cad run piece.py` (le script déclare `@model` et appelle la fonction sous `if __name__ == "__main__"`, il affiche un `id:`) ; `cad model export <id> piece.glb` ; `cad server stop`. Premier lancement : environ 7 s (chargement du noyau). Toujours vérifier l'échelle du GLB dans la scène (unités en mm, Z vers le haut).

## Diorama « l'extérieur raconte le métier » (pilote Garage Mécanova, déc.)
Principe voulu par Pierrot : une maquette ne doit pas être « tout dans une maison » ; l'aire extérieure du secteur montre le métier. Pilote validé : Mécanova (station-service, lavage, dépannage, pneus). À décliner sur les 11 autres secteurs UNIQUEMENT après validation du pilote, un secteur à la fois.
- Code : bloc « DIORAMA GARAGE » de `src/extra.js` : `xGarageEnv` (statique, appelé par le parking de `engine.js` si `SX.extra==='garage'`) et `xGarageEnvCars` (appelé par `extraLate` : les voitures chargent tard, ne rien faire avec `xCars()` avant). Pas de const/let top-level utilisées à la construction dans extra.js (TDZ) : fonctions déclarées.
- Pièces : `xPylon` (prix + services), `xFuelCanopy`/`xPump`, `xCarWash` (parois basses vitrées, 4 brosses + rouleau animés, sans voiture dedans), `xTowTruck` (GLB CAO `assets/truck/towtruck.glb` : plateau basculant, feux alternés), zone dépannage jaune avec pont élévateur `xLift`/`xMountLift`/`xAnimLifts`, servantes `xToolChest`, pneus `xTyreStack`.
- Voitures de la station = vraies voitures de la ville : machine d'état `ring`/`st` qui suit `pathAt(RING,s,-1)`, entre à la station, s'arrête 5 s à la pompe, ressort et se réinsère. JAMAIS de voiture qui apparaît/disparaît ou s'empile. Cap avant : l'avant des voitures est −x à ry=0, donc `ry=atan2(tz,-tx)`. Ralentissement mutuel `__movers` / `__gcars` (écart ~4,6 m) pour éviter les chevauchements.
- Circulation lisible : tout ce qui roule doit avoir une entrée ET une sortie sur l'asphalte (jamais sur l'herbe). Lavage : entrée est (« ENTRÉE », ligne d'arrêt), traversée vers l'ouest (flèches bleues), sortie ouest (« SORTIE »), couloirs de 4,9 m bordés de lignes blanches. Zone dépannage côté route, rectangle jaune ~13,5×6,2 m dans le coin, TOUT le reste de l'aire libre. Pas de marquage au sol dans le parking du garage (`MARK` dans engine.js).
- Panneaux : le pied ne doit jamais passer devant le texte (pylône : pied 5,8 m sous le panneau ; panneau dépannage : mât court + barre sous le panneau) ; texte des canvas à la bonne taille (pas de coupe). Un panneau parallèle à la route est lu de la route.
- Anti-scintillement : `polygonOffset` sur toutes les surfaces coplanaires (routes, raccords, peinture) ; taches de l'asphalte atténuées (blotch 0,05/0,06) pour que les raccords de plaques ne se voient pas ; pieds d'enseigne jamais coplanaires du panneau.
- Intérieur garage : accueil carrelage grand format + tapis au NOM du garage (`SX.brand.name`, pas « ENTRÉE ») + pas d'étagère sans sens ; stock rangé (niveau de stock vide d'abord les étages hauts) ; atelier : 2 mécaniciens, chaque pont monte quand son mécanicien est à < 2,3 m et redescend à > 3,1 m ; un canapé par couleur de pièce (`roomSofaCol`).
- Poids : garage ≈ 13,7 Mo (limite 16 Mo). Ne pas embarquer de GLB de plus de ~1,5 Mo sans compresser (gltf-transform `resize --width 512`).
- Base camion réutilisable : `assets/truck/truckbase.glb` (Higgsfield `meshy_v6_text_to_3d`, cabine + châssis 6 roues + bras de levage, une seule pièce 30 000 triangles, avant −x). Non embarquée dans la maquette garage (poids) ; à reprendre pour logistique (Cargolac) ou BTP (Rénovex).
- QA : `qa/cam.js` et `cam2.js <fichier> <préfixe> <attente_ms> "px,py,pz>tx,ty,tz;..."` (vues libres, attendre ≥ 40 s : les voitures arrivent tard) ; `qa/gcars.js` échantillonne l'état des voitures de la station ; `qa/qar.js` pour les salles.
- Livraison : `Maquette-3D-Mecanova-Garage-diorama-vN.html` (SendUserFile, display « attach »). Ne rien pousser sur la branche claude/nifty-wozniak-bu2193 sans l'accord explicite de Pierrot (consigne permanente) ; pas de PR sans demande.
