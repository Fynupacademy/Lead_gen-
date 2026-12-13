/* =====================================================================
   extra.js : intérieurs sur mesure (Garage · Fitness · Logistique · Stores)
   Règle : aucune constante de haut niveau ici (les salles sont construites avant la fin du chargement du fichier).
   ===================================================================== */
let __carsResolve = null; let __carsP = null;
function xCarsDone(cars) { xCars(); __carsResolve(cars); }
function xCars() { if (!__carsP) __carsP = new Promise((r) => { __carsResolve = r; }); return __carsP; }

function xg(p, x, z, ry = 0, y = 0) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; }
function xh(p, r, len, color, x, y, z, ax = 'x', o = {}) { /* cylindre couché (axe x ou z), y = centre */
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, o.r2 ?? r, len, o.seg || 18), color && color.isMaterial ? color : mat(color, o));
  m.position.set(x, y, z); if (ax === 'x') m.rotation.z = Math.PI / 2; else if (ax === 'z') m.rotation.x = Math.PI / 2;
  m.castShadow = o.cast !== false; m.receiveShadow = true; p.add(m); return m;
}
function xCss(v) { return typeof v === 'number' ? '#' + v.toString(16).padStart(6, '0') : v; }
function xStripe(c1, c2, n = 8, rep = [1, 1]) { c1 = xCss(c1); c2 = xCss(c2); return ctex(256, 256, (g, w, h) => { const s = w / n; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? c2 : c1; g.fillRect(i * s, 0, s + 1, h); } }, rep); }
function xFloor(kind) {
  const M = (map, o = {}) => () => new THREE.MeshStandardMaterial(Object.assign({ map, roughness: 0.85 }, o));
  if (kind === 'concrete') return M(ctex(256, 256, (g, w, h) => { g.fillStyle = '#9ea4aa'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${90 + Math.random() * 60 | 0},${95 + Math.random() * 60 | 0},${100 + Math.random() * 60 | 0},.10)`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 7, 2 + Math.random() * 7); } g.strokeStyle = 'rgba(60,66,72,.35)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); }, [2.4, 2.4]), { roughness: 0.7 });
  if (kind === 'rubber') return M(ctex(256, 256, (g, w, h) => { g.fillStyle = '#2f3138'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${130 + Math.random() * 60 | 0},${130 + Math.random() * 60 | 0},${140 + Math.random() * 60 | 0},.12)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); }, [2.4, 2.4]), { roughness: 0.95 });
  if (kind === 'parquet') return M(ctex(256, 256, (g, w, h) => { const C = ['#d8b27c', '#cfa86f', '#dcb985', '#c99f68', '#d4ae78']; const rows = 8, ph = h / rows; for (let r = 0; r < rows; r++) { const off = ((r * 0.37) % 1) * (w / 2); for (let k = -1; k < 3; k++) { g.fillStyle = C[(r * 3 + k + 9) % 5]; g.fillRect(off + k * w / 2, r * ph, w / 2 - 2, ph - 2); } } }, [2.4, 2.4]), { roughness: 0.4 });
  if (kind === 'oak') return M(ctex(256, 256, (g, w, h) => { const C = ['#e9d3ac', '#e2caa0', '#ecd8b4', '#dfc397']; const rows = 8, ph = h / rows; for (let r = 0; r < rows; r++) { const off = ((r * 0.41) % 1) * (w / 2); for (let k = -1; k < 3; k++) { g.fillStyle = C[(r * 3 + k + 9) % 4]; g.fillRect(off + k * w / 2, r * ph, w / 2 - 2, ph - 2); } } }, [2.4, 2.4]), { roughness: 0.4 });
  if (kind === 'checker') return M(ctex(256, 256, (g, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#1a1c21' : '#e8e4da'; g.fillRect(i * w / 4, j * w / 4, w / 4, w / 4); } }, [2.4, 2.4]), { roughness: 0.25 });
  if (kind === 'tile') return M(ctex(512, 512, (g, w, h) => { const n = 4, t = w / n; const C = ['#ece9e3', '#e4e1da', '#eeece6', '#dfdcd4']; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = C[(i * 3 + j * 5) % 4]; g.fillRect(i * t, j * t, t, t); const gr = g.createLinearGradient(i * t, j * t, (i + 1) * t, (j + 1) * t); gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(120,115,105,.10)'); g.fillStyle = gr; g.fillRect(i * t, j * t, t, t); g.strokeStyle = 'rgba(150,145,135,.22)'; g.lineWidth = 2; g.beginPath(); g.moveTo(i * t + t * 0.2, j * t + t * 0.85); g.bezierCurveTo(i * t + t * 0.4, j * t + t * 0.5, i * t + t * 0.6, j * t + t * 0.7, i * t + t * 0.9, j * t + t * 0.15); g.stroke(); } g.strokeStyle = '#bdb8ad'; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * t, 0); g.lineTo(i * t, h); g.stroke(); g.beginPath(); g.moveTo(0, i * t); g.lineTo(w, i * t); g.stroke(); } }, [1.8, 1.8]), { roughness: 0.22, metalness: 0.05 });
  if (kind === 'turf') return M(ctex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#2a9d55' : '#34ad62'; g.fillRect(0, i * h / 8, w, h / 8 + 1); } for (let i = 0; i < 1500; i++) { g.fillStyle = 'rgba(20,90,45,.25)'; g.fillRect(Math.random() * w, Math.random() * h, 1, 3); } }, [2.4, 2.4]), { roughness: 1 });
  if (kind === 'clinic') return M(ctex(256, 256, (g, w) => { g.fillStyle = '#c3d3d9'; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(90,120,130,.45)'; g.lineWidth = 3; g.strokeRect(0, 0, w, w); }, [2.4, 2.4]), { roughness: 0.2 });
  return null;
}
function extraFloors() { /* appelé juste après la définition de FLOORS */
  const k = SX.extra, set = (id, kind) => { const f = xFloor(kind); if (f) FLOORS[id] = f; };
  if (k === 'garage') { set('planning', 'concrete'); set('stock', 'concrete'); set('ventes', 'tile'); }
  if (k === 'fitness') { set('planning', 'rubber'); set('devis', 'parquet'); set('stock', 'oak'); set('ventes', 'oak'); }
  if (k === 'logistique') { set('planning', 'concrete'); set('stock', 'concrete'); }
  if (k === 'stores') { set('planning', 'concrete'); set('stock', 'concrete'); set('ventes', 'oak'); }
  if (k === 'immobilier') { set('planning', 'parquet'); set('ventes', 'oak'); set('stock', 'oak'); }
  if (k === 'barbier') { set('planning', 'checker'); set('ventes', 'oak'); set('stock', 'oak'); }
  if (k === 'football') { set('planning', 'turf'); set('stock', 'rubber'); set('ventes', 'oak'); }
  if (k === 'btp') { set('planning', 'concrete'); set('stock', 'concrete'); set('ventes', 'oak'); }
  if (k === 'dentaire') { set('planning', 'clinic'); set('stock', 'clinic'); set('devis', 'clinic'); set('ventes', 'oak'); }
}

/* ------------------------------ panneaux ------------------------------ */
function xBoards(id, c, Rm, BZ) {
  if (id === 'planning') {
    Rm.board = makeBoard(c, 4.4, 1.4, 0, 0.62, BZ, (x, w, h, s) => {
      txt(x, 'SEMAINE · ' + s.interventions + ' ' + (LOGIC.planning.sub(s).split(' ')[1] || ''), 26, 32, 22, '#1b2733', 700);
      const cols = 7, rows = 3, gx = 26, gy = 60, cw = (w - 52) / cols, ch = (h - gy - 16) / rows, late = Math.min(s.retards, 21), done = Math.min(Math.round(s.interventions / 3), 21);
      for (let i = 0; i < cols * rows; i++) { const cx = gx + (i % cols) * cw, cy = gy + Math.floor(i / cols) * ch; rr(x, cx + 3, cy + 3, cw - 6, ch - 6, 7, i < late ? '#e5484d' : i < done ? TH.mainS : '#dde3ea'); if (i < late) txt(x, '!', cx + cw / 2, cy + ch / 2 + 1, 30, '#fff', 800, 'center'); }
    });
  } else if (id === 'stock') {
    Rm.board = makeBoard(c, 2.4, 1.35, 3.4, 0.65, BZ, (x, w, h, s, st) => {
      txt(x, DEPTS.stock.short.toUpperCase(), 22, 36, 20, '#1b2733', 700); txt(x, s.niveau + ' %', 22, 104, 70, '#1f2a37', 700);
      txt(x, LOGIC.stock.sub(s).split('·')[1].trim(), 22, 160, 22, '#1b2733', 600); barFill(x, 22, 184, w - 44, 18, s.niveau / 100, st);
    });
  } else if (id === 'devis') {
    Rm.board = makeBoard(c, 3.4, 1.35, 0, 0.65, BZ, (x, w, h, s, st) => {
      txt(x, LOGIC.devis.rows(s)[3][0].toUpperCase(), 28, 38, 24, '#1b2733', 700); txt(x, pct(s.acceptes, s.envoyes) + ' %', 28, 106, 78, '#1f2a37', 700);
      txt(x, LOGIC.devis.sub(s).split('·')[0].trim(), 28, 164, 24, '#1b2733', 600); barFill(x, 28, 190, w - 56, 20, s.envoyes ? s.acceptes / s.envoyes : 0, st);
    });
  }
}

/* ------------------------------ GARAGE ------------------------------ */
function xToolChest(c, x, z, ry = 0, col = 0xe5412a) {
  const g = xg(c, x, z, ry);
  box(g, 1.2, 0.95, 0.62, col, 0, 0, 0, { r: 0.03, roughness: 0.4, metalness: 0.3 }); box(g, 1.24, 0.05, 0.66, 0x3a3f47, 0, 0.95, 0, { r: 0.01, metalness: 0.5, roughness: 0.4 });
  for (let i = 0; i < 4; i++) { box(g, 1.1, 0.02, 0.02, 0x20242a, 0, 0.12 + i * 0.2, 0.32, { cast: false }); box(g, 0.34, 0.025, 0.025, 0xd9dde2, 0, 0.2 + i * 0.2, 0.335, { cast: false, metalness: 0.8, roughness: 0.3 }); }
  box(g, 1.2, 0.5, 0.45, 0x2b3440, 0, 0.99, -0.08, { r: 0.03, roughness: 0.4, metalness: 0.3 }); for (let i = 0; i < 2; i++) box(g, 1.1, 0.02, 0.02, 0x14171b, 0, 1.12 + i * 0.2, 0.15, { cast: false });
  ao(g, 1.5, 1.0, 0, 0, 1.2); return g;
}
function xTyreStack(c, x, z, n = 4, col = 0x1c1f24) { for (let i = 0; i < n; i++) { const t = xh(c, 0.33, 0.22, col, x, 0.11 + i * 0.22, z, 'y', { roughness: 0.9, r2: 0.33 }); t.rotation.set(0, 0, 0); cyl(c, 0.17, 0.17, 0.225, 0xa4abb3, x, i * 0.22, z, 14, { metalness: 0.7, roughness: 0.35 }); } }
function xTyreRack(c, x, z, w = 2.4, levels = 3) {
  const g = xg(c, x, z);
  for (const dx of [-w / 2, w / 2]) box(g, 0.07, 0.35 + levels * 0.55, 0.6, 0x39424e, dx, 0, 0, { r: 0.01, metalness: 0.5, roughness: 0.4 });
  for (let l = 0; l < levels; l++) { const y = 0.22 + l * 0.55; box(g, w, 0.05, 0.6, 0xe5412a, 0, y, 0, { r: 0.01, metalness: 0.4, roughness: 0.4 });
    for (let i = 0; i < 4; i++) { const t = xh(g, 0.3, 0.22, 0x1c1f24, -w / 2 + 0.38 + i * ((w - 0.7) / 3), y + 0.35, 0, 'z', { roughness: 0.9 }); t.rotation.set(Math.PI / 2, 0, 0); xh(g, 0.16, 0.225, 0xa4abb3, -w / 2 + 0.38 + i * ((w - 0.7) / 3), y + 0.35, 0, 'z', { metalness: 0.7, roughness: 0.35 }); } }
  ao(g, w + 0.2, 0.9, 0, 0, 1.2); return g;
}
function xLift(c, x, z, up, Rm) { /* pont à 2 colonnes (modèle CAO build123d : colonnes, portique, chariot + 4 bras) — ajouté après chargement des GLB (extraLate) */
  const g = xg(c, x, z); ao(g, 3.2, 4.6, 0, 0, 1.3);
  Rm.cars = Rm.cars || []; Rm.cars.push({ x, z, y: 0.5, ry: Math.PI / 2, g, phase: up ? 0 : 0.5 }); return g;
}
function xGarageStock(c, Rm, BZ) { /* réserve rangée : étagères pleines au fond, pneus alignés sur un mur, huiles à droite, allée centrale libre */
  Rm.dyn.boxes = [];
  const shelf = (x, z, w) => {
    const g = xg(c, x, z);
    for (const dx of [-w / 2, w / 2]) box(g, 0.07, 2.3, 0.6, 0x2b3440, dx, 0, 0, { metalness: 0.5, roughness: 0.4 });
    const n = Math.round((w - 0.3) / 0.43);
    for (let l = 0; l < 4; l++) { const y = 0.12 + l * 0.6; box(g, w, 0.05, 0.6, 0xe5412a, 0, y, 0, { r: 0.01, metalness: 0.4, roughness: 0.4 });
      for (let i = 0; i < n; i++) { const col = (l + i) % 4 === 3 ? 0xf2f4f5 : 0xc79a63; Rm.dyn.boxes.push(box(g, 0.39, 0.4, 0.46, col, -w / 2 + 0.24 + i * ((w - 0.48) / (n - 1)), y + 0.05, 0, { r: 0.03, roughness: 0.7 })); box(g, 0.2, 0.08, 0.01, 0xe5412a, -w / 2 + 0.24 + i * ((w - 0.48) / (n - 1)), y + 0.28, 0.24, { r: 0, cast: false }); } }
    ao(g, w + 0.2, 0.9, 0, 0, 1.2);
  };
  shelf(-3.0, -4.1, 3.0); shelf(0.1, -4.1, 3.0); shelf(3.1, -4.1, 2.8);
  Rm.dyn.boxes.sort((p, q) => p.position.y - q.position.y); /* le niveau de stock vide d'abord les étagères hautes, partout */
  for (const z of [-1.4, 0.7, 2.8]) { const rg = xg(c, -4.35, z, Math.PI / 2); xTyreRack(rg, 0, 0, 1.9, 3); }
  for (let i = 0; i < 3; i++) { xTyreStack(c, 0.3 + i * 1.0, 3.6, 5); }
  box(c, 3.4, 0.12, 1.0, 0xb08a58, 1.3, 0, 3.6, { r: 0.01, roughness: 0.8, cast: false });
  for (let i = 0; i < 3; i++) { const col = [0x1f6feb, 0xe5412a, 0x20242a][i]; cyl(c, 0.3, 0.3, 0.88, col, 4.2, 0, -1.0 + i * 0.75, 18, { roughness: 0.5, metalness: 0.3 }); for (const yy of [0.2, 0.7]) cyl(c, 0.31, 0.31, 0.04, 0x1a1d21, 4.2, yy, -1.0 + i * 0.75, 18); }
  for (let i = 0; i < 6; i++) box(c, 0.28, 0.34, 0.2, [0xffc400, 0xf2f4f5, 0xe5412a][i % 3], 4.0 + (i % 3) * 0.3, 0, 1.6 + Math.floor(i / 3) * 0.3, { r: 0.03 });
  xCart(c, 2.5, 0.6, 0.0);
  xBoards('stock', c, Rm, BZ);
  Rm.wps = [[-1.6, -1.8], [2.2, -1.8], [2.2, 0.9], [-1.0, 0.9]]; { const w = person(c, -1.6, -1.8, { wps: Rm.wps, top: 0x2d3a4a }); w.tech = true; }
}
function xGarageWorkshop(c, Rm, BZ) {
  xLift(c, -2.5, 0.2, true, Rm); xLift(c, 2.5, 0.2, false, Rm); /* mécaniciens rattachés plus bas */
  xToolChest(c, -4.0, -3.9, 0); xToolChest(c, 4.0, -3.9, 0, 0x2b3440);
  { const g = xg(c, -3.9, 3.7, Math.PI / 2); xh(g, 0.42, 0.28, 0x2b3440, 0, 0.45, 0, 'y'); box(g, 0.8, 0.9, 0.6, 0xe5412a, 0, 0, -0.1, { r: 0.04, metalness: 0.3 }); xh(g, 0.3, 0.18, 0x1c1f24, 0, 1.02, 0.28, 'z'); }
  xTyreStack(c, 3.8, 3.7, 4); xTyreStack(c, 4.45, 3.2, 3);
  { const g = xg(c, 0, 3.8); box(g, 1.8, 0.9, 0.55, 0x39424e, 0, 0, 0, { r: 0.03, roughness: 0.4, metalness: 0.5 }); box(g, 1.9, 0.05, 0.6, 0xd9dde2, 0, 0.9, 0, { r: 0.01, metalness: 0.7, roughness: 0.3 }); for (let i = 0; i < 5; i++) box(g, 0.1, 0.1, 0.1, 0xffc400, -0.7 + i * 0.35, 0.95, 0, { r: 0.01 }); }
  { const o = xg(c, 0, -1.5); cyl(o, 0.22, 0.22, 0.55, 0xffc400, 0, 0, 0, 16, { roughness: 0.4 }); cyl(o, 0.2, 0.2, 0.04, 0x1a1d21, 0, 0.55, 0, 16); }
  xBoards('planning', c, Rm, BZ);
  /* 2 mécaniciens, un par pont : le pont monte quand son mécanicien est à côté, redescend quand il part au coffre à outils */
  const wA = [[-3.95, 1.1], [-3.95, -0.7], [-3.6, -2.7], [-4.0, -3.2], [-3.6, -2.7]], wB = [[3.95, -0.7], [3.95, 1.1], [3.6, -2.7], [4.0, -3.2], [3.6, -2.7]];
  const a = person(c, wA[0][0], wA[0][1], { wps: wA, top: 0x2d3a4a }); a.tech = true; const b = person(c, wB[0][0], wB[0][1], { wps: wB, top: 0xe5412a }); b.tech = true;
  Rm.wps = wA; if (Rm.cars) { Rm.cars[0].mech = a; Rm.cars[1].mech = b; } else { Rm.mechs = [a, b]; }
}

/* ------------------------------ FITNESS ------------------------------ */
function xTreadmill(c, x, z, ry = 0) {
  const g = xg(c, x, z, ry);
  box(g, 0.9, 0.18, 1.9, 0x23262d, 0, 0.0, 0, { r: 0.04, roughness: 0.5 }); box(g, 0.66, 0.02, 1.55, 0x15171b, 0, 0.18, 0.05, { cast: false, roughness: 0.9 });
  for (const sx of [-0.4, 0.4]) { box(g, 0.05, 1.15, 0.05, 0x4a4f59, sx, 0.15, -0.8, { r: 0.01, metalness: 0.5 }); box(g, 0.05, 0.05, 0.9, 0x4a4f59, sx, 1.05, -0.4, { r: 0.01, metalness: 0.5 }); }
  box(g, 0.9, 0.3, 0.12, 0x1a1c21, 0, 1.0, -0.82, { r: 0.04 }); box(g, 0.7, 0.2, 0.01, TH.main, 0, 1.05, -0.755, { cast: false, emissive: TH.glow, emissiveIntensity: 0.9 });
  box(g, 0.94, 0.06, 0.2, TH.deep, 0, 0.18, 0.95, { r: 0.02 }); return g;
}
function xElliptical(c, x, z, ry = 0) {
  const g = xg(c, x, z, ry);
  box(g, 0.7, 0.14, 1.7, 0x23262d, 0, 0, 0, { r: 0.04 }); box(g, 0.14, 1.5, 0.14, 0x4a4f59, 0, 0.1, -0.55, { r: 0.03, metalness: 0.4 }); box(g, 0.7, 0.28, 0.1, 0x1a1c21, 0, 1.45, -0.6, { r: 0.04 }); box(g, 0.5, 0.15, 0.01, TH.main, 0, 1.5, -0.54, { cast: false, emissive: TH.glow, emissiveIntensity: 0.9 });
  for (const sx of [-0.28, 0.28]) { box(g, 0.05, 1.15, 0.05, 0x6a707a, sx, 0.3, -0.45, { r: 0.01, metalness: 0.6 }); box(g, 0.2, 0.05, 0.5, 0x15171b, sx, 0.2, 0.25, { r: 0.01 }); }
  xh(g, 0.32, 0.1, TH.deep, 0, 0.5, 0.3, 'x'); return g;
}
function xBike(c, x, z, ry = 0) { /* vélo de cours (spinning) */
  const g = xg(c, x, z, ry);
  box(g, 0.5, 0.06, 1.1, 0x23262d, 0, 0, 0, { r: 0.02 }); xh(g, 0.28, 0.12, TH.main, 0, 0.5, -0.35, 'x', { roughness: 0.4 });
  box(g, 0.09, 0.9, 0.09, 0x2b2f36, 0, 0.1, -0.05, { r: 0.02, metalness: 0.5 }); box(g, 0.22, 0.08, 0.34, 0x15171b, 0, 0.98, 0.05, { r: 0.03 });
  box(g, 0.07, 0.8, 0.07, 0x2b2f36, 0, 0.1, -0.45, { r: 0.02, metalness: 0.5 }); box(g, 0.5, 0.05, 0.05, 0x15171b, 0, 0.9, -0.5, { r: 0.02 }); box(g, 0.1, 0.05, 0.38, 0x2b2f36, 0, 0.92, -0.3, { r: 0.02 }); return g;
}
function xBench(c, x, z, ry = 0) { /* banc de musculation + barre chargée */
  const g = xg(c, x, z, ry);
  box(g, 0.34, 0.1, 1.2, 0x15171b, 0, 0.42, 0.15, { r: 0.03 }); for (const sz of [-0.3, 0.6]) box(g, 0.5, 0.42, 0.06, 0x4a4f59, 0, 0, sz, { r: 0.01, metalness: 0.5 });
  for (const sx of [-0.45, 0.45]) { box(g, 0.06, 0.8, 0.06, 0x4a4f59, sx, 0, -0.55, { r: 0.01, metalness: 0.5 }); box(g, 0.2, 0.04, 0.16, 0x4a4f59, sx, 0.84, -0.55, { r: 0.01 }); }
  xh(g, 0.016, 1.9, 0xc3c9d0, 0, 0.9, -0.55, 'x', { metalness: 0.9, roughness: 0.25, seg: 8 });
  for (const sx of [-0.78, 0.78]) for (let i = 0; i < 2; i++) xh(g, 0.2 - i * 0.04, 0.045, i ? 0x2f66d6 : 0x15171b, sx + Math.sign(sx) * i * 0.05, 0.9, -0.55, 'x', { roughness: 0.5 });
  ao(g, 2.2, 1.6, 0, 0, 1.2); return g;
}
function xSquatRack(c, x, z, ry = 0) {
  const g = xg(c, x, z, ry);
  for (const sx of [-0.65, 0.65]) { box(g, 0.08, 2.2, 0.08, 0x2b2f36, sx, 0, -0.5, { r: 0.01, metalness: 0.5 }); box(g, 0.08, 2.2, 0.08, 0x2b2f36, sx, 0, 0.5, { r: 0.01, metalness: 0.5 }); box(g, 0.08, 0.08, 1.1, 0x2b2f36, sx, 2.1, 0, { r: 0.01 }); box(g, 0.08, 0.08, 1.1, 0x2b2f36, sx, 0.0, 0, { r: 0.01 }); }
  box(g, 1.4, 0.08, 0.08, 0x2b2f36, 0, 2.1, -0.5, { r: 0.01 }); box(g, 1.4, 0.08, 0.08, 0x2b2f36, 0, 2.1, 0.5, { r: 0.01 });
  xh(g, 0.018, 2.0, 0xc3c9d0, 0, 1.45, -0.5, 'x', { metalness: 0.9, roughness: 0.25, seg: 8 });
  for (const sx of [-0.82, 0.82]) for (let i = 0; i < 2; i++) xh(g, 0.22 - i * 0.04, 0.05, i ? TH.main : 0x15171b, sx + Math.sign(sx) * i * 0.055, 1.45, -0.5, 'x', { roughness: 0.5 });
  box(g, 1.4, 0.04, 1.4, 0x15171b, 0, 0, 0, { cast: false, roughness: 1 }); return g;
}
function xDumbbellRack(c, x, z, ry = 0) {
  const g = xg(c, x, z, ry);
  for (const sx of [-1.15, 1.15]) box(g, 0.08, 0.8, 0.5, 0x2b2f36, sx, 0, 0, { r: 0.01, metalness: 0.5 });
  for (let l = 0; l < 2; l++) { box(g, 2.4, 0.05, 0.5, 0x2b2f36, 0, 0.4 + l * 0.38, 0, { r: 0.01, metalness: 0.5 });
    for (let i = 0; i < 8; i++) { const s = 0.07 + i * 0.008; xh(g, 0.016, 0.17, 0xc3c9d0, -1.0 + i * 0.28, 0.5 + l * 0.38, 0.0, 'x', { metalness: 0.9, seg: 8 }); for (const dx of [-0.085, 0.085]) xh(g, s + 0.045, 0.045, i % 3 === 0 ? TH.main : 0x15171b, -1.0 + i * 0.28 + dx, 0.5 + l * 0.38, 0.0, 'x', { roughness: 0.5 }); } }
  ao(g, 2.6, 0.9, 0, 0, 1.2); return g;
}
function xMat(c, x, z, ry, col) { box(c, 0.62, 0.025, 1.8, col, x, 0, z, { r: 0.01, ry, roughness: 0.8, cast: false }); }
function xFitnessStudio(c, Rm, BZ) { /* cours collectif */
  /* miroir sur le mur de gauche */
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.9), new THREE.MeshStandardMaterial({ color: 0xcfe3ee, roughness: 0.04, metalness: 0.9, envMapIntensity: 1.8 })); m.rotation.y = Math.PI / 2; m.position.set(-4.62, 1.2, 1.9); c.add(m); box(c, 0.05, 2.0, 4.8, 0x2b2f36, -4.66, 0.2, 1.9, { r: 0.01 }); }
  const cols = [TH.main, 0xf2b6c8, 0x35c9a0, 0xffc400];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) xMat(c, -2.7 + i * 1.5, -0.3 + r * 2.4, 0, cols[(i + r) % 4]);
  /* rangement : ballons, haltères légers, serviettes */
  for (let i = 0; i < 3; i++) ball(c, 0.32, [TH.main, 0x35c9a0, 0xf2b6c8][i], 4.1, 0.32, -2.6 + i * 0.7, 1, 1, 1, { roughness: 0.5 });
  box(c, 0.5, 0.45, 1.8, 0x2b2f36, 4.35, 0, 1.6, { r: 0.03 }); for (let i = 0; i < 3; i++) box(c, 0.4, 0.16, 0.5, [0xffffff, TH.main, 0xe8e8ee][i], 4.35, 0.45 + i * 0.16, 1.6, { r: 0.04 });
  for (const sz of [-1.4, 3.5]) { box(c, 0.5, 1.0, 0.45, 0x1a1c21, 4.3, 0, sz, { r: 0.04 }); box(c, 0.32, 0.4, 0.02, 0x2b2f36, 4.3, 0.5, sz + 0.23, { cast: false }); }
  plant(c, -4.1, -4.1, 1);
  xBoards('devis', c, Rm, BZ);
  /* coach + élèves */
  { const w = person(c, 0.0, -2.9, { face: 0, stand: true, top: TH.main }); w.nick = 'Léa'; }
  const att = [[-2.7, -0.3], [-1.2, -0.3], [0.3, -0.3], [1.8, -0.3], [-2.7, 2.1], [-1.2, 2.1], [0.3, 2.1]]; const tops = [0xf2b6c8, 0x35c9a0, 0xffc400, 0xe8e8ee, 0x2f66d6, 0xff7a59, TH.main];
  att.forEach(([x, z], i) => person(c, x, z + 0.0, { face: Math.PI, stand: true, top: tops[i % tops.length] }));
  Rm.wps = [[3.4, 3.8], [-2.8, 3.8]]; person(c, 3.4, 3.8, { wps: Rm.wps, top: 0x35c9a0 });
}
function xFitnessFloor(c, Rm, BZ) { /* plateau cardio + musculation */
  xTreadmill(c, -3.9, -3.5, 0); xTreadmill(c, -2.85, -3.5, 0); xElliptical(c, 3.3, -3.6, 0); xElliptical(c, 4.25, -3.6, 0);
  xSquatRack(c, 0.0, 0.7, 0); xBench(c, -3.0, 0.5, Math.PI / 2); xBench(c, 3.2, 0.9, Math.PI / 2);
  xDumbbellRack(c, -3.7, 3.4, Math.PI); xDumbbellRack(c, 2.8, 3.8, Math.PI);
  for (let i = 0; i < 4; i++) { xBike(c, -1.6 + i * 1.05, 2.9, Math.PI); }
  for (let i = 0; i < 3; i++) { const t = ball(c, 0.15, 0x15171b, -0.5 + i * 0.5, 0.15, 4.35, 1, 1.0, 1, { roughness: 0.6 }); }
  xBoards('planning', c, Rm, BZ);
  person(c, -3.9, -3.0, { face: 0, stand: true, top: 0xf2b6c8 }); person(c, -2.85, -3.0, { face: 0, stand: true, top: 0x2f66d6 });
  person(c, 3.3, -3.1, { face: 0, stand: true, top: 0x35c9a0 });
  person(c, -0.6, 3.5, { face: Math.PI, sit: true, top: 0xffc400 }); person(c, 0.45, 3.5, { face: Math.PI, sit: true, top: TH.main });
  Rm.wps = [[-1.6, -1.2], [3.0, -1.2], [3.0, 2.2], [-1.8, 2.0]]; person(c, -1.6, -1.2, { wps: Rm.wps, top: 0xff7a59 });
}
function xClothesRail(c, x, z, ry = 0, cols = null) {
  const g = xg(c, x, z, ry), cl = cols || [0x6d4be0, 0xf2b6c8, 0x35c9a0, 0xffc400, 0x2b2f36, 0xffffff];
  for (const sx of [-0.8, 0.8]) { box(g, 0.05, 1.5, 0.05, 0x2b2f36, sx, 0, 0, { r: 0.01, metalness: 0.5 }); box(g, 0.5, 0.04, 0.4, 0x2b2f36, sx, 0, 0, { r: 0.01 }); }
  xh(g, 0.015, 1.7, 0xc3c9d0, 0, 1.45, 0, 'x', { metalness: 0.9, roughness: 0.3, seg: 8 });
  for (let i = 0; i < 9; i++) box(g, 0.08, 0.62, 0.34, cl[i % cl.length], -0.7 + i * 0.175, 0.82, 0, { r: 0.03, roughness: 0.8 });
  box(g, 1.7, 0.03, 0.4, 0xe8e8ee, 0, 0.03, 0, { cast: false }); return g;
}
function xCart(c, x, z, ry = 0) { const g = xg(c, x, z, ry); box(g, 1.0, 0.06, 0.6, 0x2b3440, 0, 0.14, 0, { r: 0.02 }); for (const sx of [-0.45, 0.45]) for (const sz of [-0.25, 0.25]) cyl(g, 0.06, 0.06, 0.1, 0x15171b, sx, 0.02, sz, 10); box(g, 0.05, 0.9, 0.6, 0x2b3440, -0.5, 0.14, 0, { r: 0.01 }); box(g, 0.4, 0.3, 0.4, 0xf2d36b, 0.0, 0.2, 0, { r: 0.03 }); box(g, 0.34, 0.24, 0.4, 0xffffff, 0.35, 0.2, 0.0, { r: 0.03 }); return g; }
function xFitnessShop(c, Rm, BZ) { /* boutique & vestiaires */
  Rm.dyn.boxes = [];
  for (let i = 0; i < 6; i++) { const x = -4.3 + 0.0; box(c, 0.45, 2.0, 0.5, [TH.main, TH.deep, 0x3b3f58][i % 3], -4.35, 0, -3.3 + i * 0.62 + (i > 2 ? 0.0 : 0), { r: 0.03, roughness: 0.4, metalness: 0.3 }); box(c, 0.02, 0.3, 0.3, 0xd9dde2, -4.11, 1.3, -3.3 + i * 0.62, { cast: false, metalness: 0.8 }); box(c, 0.02, 0.04, 0.12, 0xd9dde2, -4.1, 0.9, -3.3 + i * 0.62, { cast: false }); }
  box(c, 0.5, 0.45, 2.2, 0x23262d, -3.6, 0, 0.4, { r: 0.03 }); box(c, 0.5, 0.45, 1.6, 0x23262d, -3.6, 0, 2.7, { r: 0.03 });
  /* bar : jus & compléments */
  { const g = xg(c, 2.5, 1.6); box(g, 3.2, 1.0, 0.7, TH.deep, 0, 0, 0, { r: 0.05, roughness: 0.4 }); box(g, 3.4, 0.06, 0.9, 0xf4f1ea, 0, 1.0, 0, { r: 0.02, roughness: 0.2 }); box(g, 2.8, 0.03, 0.02, mat(TH.led1, { emissive: TH.led2, emissiveIntensity: 1.6 }), 0, 0.15, 0.36, { cast: false });
    xh(g, 0.07, 0.3, 0xd9dde2, -0.6, 1.17, 0, 'y', { metalness: 0.8, roughness: 0.3 }); for (let i = 0; i < 4; i++) cyl(g, 0.045, 0.04, 0.16, [0xffffff, 0xf2b6c8, 0x35c9a0, 0xffc400][i], 0.1 + i * 0.22, 1.06, 0.1, 12); for (let i = 0; i < 3; i++) cyl(g, 0.11, 0.11, 0.26, [TH.main, 0xffc400, 0x35c9a0][i], 0.9 + i * 0.3, 1.06, -0.1, 16, { roughness: 0.4 }); }
  /* étagères boutique : pots de protéines */
  for (const x of [-1.6, 1.0]) { const g = xg(c, x, -4.1);
    for (const dx of [-1.0, 1.0]) box(g, 0.06, 1.9, 0.5, 0x2b2f36, dx, 0, 0, { metalness: 0.5 });
    for (let l = 0; l < 3; l++) { const y = 0.1 + l * 0.62; box(g, 2.0, 0.05, 0.5, 0xe8e8ee, 0, y, 0, { r: 0.01 }); for (let i = 0; i < 6; i++) Rm.dyn.boxes.push(cyl(g, 0.11, 0.11, 0.3, [TH.main, 0xffc400, 0x2b2f36, 0x35c9a0, 0xf2b6c8, 0xffffff][(i + l) % 6], -0.85 + i * 0.34, y + 0.05, 0, 14, { roughness: 0.45 })); } ao(g, 2.2, 0.8, 0, 0, 1.2); }
  xClothesRail(c, -1.6, 0.8, 0); xClothesRail(c, 0.0, 0.8, 0, [0x2b2f36, 0x6d4be0, 0xffffff, 0x2b2f36]);
  { const g = xg(c, -2.2, 3.0); box(g, 1.6, 0.7, 0.7, 0xe8e8ee, 0, 0, 0, { r: 0.04 }); for (let i = 0; i < 4; i++) box(g, 0.5, 0.12, 0.38, [0xffffff, 0x6d4be0, 0xe8e8ee, 0x35c9a0][i], -0.5 + (i % 2) * 0.6, 0.7 + Math.floor(i / 2) * 0.13, -0.1 + (i % 2) * 0.05, { r: 0.04 }); }
  xBoards('stock', c, Rm, BZ);
  { const w = person(c, 2.0, 2.2, { face: Math.PI, stand: true, top: TH.deep }); w.nick = 'Noah'; }
  Rm.wps = [[-3.0, 3.8], [1.4, 3.8], [1.4, -0.6], [-2.6, -0.6]]; person(c, -3.0, 3.8, { wps: Rm.wps, top: 0xff7a59 });
}

/* ------------------------------ LOGISTIQUE ------------------------------ */
function xPalletLoad(c, x, z, rows = 3, col = 0xc79a63, ry = 0, wrap = true, Rm = null) {
  const g = xg(c, x, z, ry);
  box(g, 1.2, 0.1, 0.9, 0xb08b5a, 0, 0.05, 0, { roughness: 1 }); for (let i = 0; i < 3; i++) box(g, 1.2, 0.05, 0.12, 0xa07c4a, 0, 0, -0.34 + i * 0.34, { roughness: 1 });
  for (let l = 0; l < rows; l++) for (let i = 0; i < 2; i++) { const b = box(g, 0.56, 0.4, 0.42, [col, 0xd8b384, 0xb98552][(l + i) % 3], -0.29 + i * 0.58, 0.15 + l * 0.4, 0.0, { r: 0.02, roughness: 0.9 }); if (Rm) Rm.dyn.boxes.push(b); }
  if (wrap) box(g, 1.22, 0.1 + rows * 0.4, 0.92, new THREE.MeshPhysicalMaterial({ color: 0xdff0ff, transparent: true, opacity: 0.16, roughness: 0.1, depthWrite: false }), 0, 0.1, 0, { r: 0.0, cast: false });
  return g;
}
function xRack(c, x, z, bays, levels, Rm, along = 'x', hgt = 0.95) { /* rack à palettes */
  const g = xg(c, x, z, along === 'x' ? 0 : Math.PI / 2), bw = 2.6, L = bays * bw;
  for (let i = 0; i <= bays; i++) for (const sz of [-0.45, 0.45]) box(g, 0.09, levels * hgt + 0.15, 0.09, 0x1f6feb, -L / 2 + i * bw, 0, sz, { r: 0.01, roughness: 0.4, metalness: 0.4 });
  for (let l = 0; l < levels; l++) { const y = 0.12 + l * hgt; for (const sz of [-0.42, 0.42]) box(g, L, 0.1, 0.07, 0xff8a00, 0, y, sz, { r: 0.01, roughness: 0.4, metalness: 0.4 });
    for (let b = 0; b < bays; b++) for (let k = 0; k < 2; k++) { const px = -L / 2 + b * bw + 0.65 + k * 1.3; if (Math.random() < 0.12) continue; xPalletLoad(g, px, 0, 1 + ((b + k + l) % 2), 0xc79a63, 0, false, Rm).position.y = y + 0.1; } }
  ao(g, L + 0.4, 1.3, 0, 0, 1.25); return g;
}
function xDockDoor(c, x, z, col = 0x1f6feb) {
  const g = xg(c, x, z);
  box(g, 2.5, 0.12, 0.2, 0x39424e, 0, 2.4, 0, { r: 0.01 }); for (const sx of [-1.2, 1.2]) box(g, 0.14, 2.4, 0.2, 0x39424e, sx, 0, 0, { r: 0.01 });
  for (let i = 0; i < 9; i++) box(g, 2.28, 0.24, 0.06, i % 2 ? col : 0x2b6bd6, 0, 0.0 + i * 0.26, -0.02, { r: 0.0, roughness: 0.5, metalness: 0.2 });
  for (const sx of [-1.0, 1.0]) box(g, 0.34, 0.5, 0.2, 0x15171b, sx, 0.2, 0.4, { r: 0.03 });
  box(g, 2.4, 0.04, 0.9, 0xffc400, 0, 0.0, 0.5, { cast: false, roughness: 0.8 }); return g;
}
function xConveyor(c, x, z, len, Rm) {
  const g = xg(c, x, z, Math.PI / 2);
  box(g, len, 0.12, 0.8, 0x2b3440, 0, 0.55, 0, { r: 0.02 }); box(g, len, 0.03, 0.62, 0x15171b, 0, 0.67, 0, { cast: false, roughness: 0.9 });
  for (let i = 0; i < Math.round(len / 0.7); i++) xh(g, 0.04, 0.7, 0xb8c0c8, -len / 2 + 0.3 + i * 0.7, 0.62, 0, 'z', { metalness: 0.7, roughness: 0.4, seg: 8 });
  for (let i = 0; i <= Math.round(len / 1.4); i++) for (const sz of [-0.33, 0.33]) box(g, 0.07, 0.55, 0.07, 0x4a525c, -len / 2 + 0.1 + i * 1.4, 0, sz, { r: 0.01 });
  for (let i = 0; i < 4; i++) box(g, 0.4 + (i % 2) * 0.1, 0.28, 0.34, [0xc79a63, 0xd8b384, 0xb98552, 0xe8dcc8][i], -len / 2 + 0.8 + i * (len / 4.3), 0.67, 0, { r: 0.02, roughness: 0.9 });
  ao(g, len + 0.3, 1.0, 0, 0, 1.2); return g;
}
function xLogiDocks(c, Rm, BZ) {
  Rm.dyn.boxes = [];
  xDockDoor(c, -3.4, -4.55, 0x1f6feb); xDockDoor(c, 3.4, -4.55, 0xff8a00);
  for (const [x, z, n] of [[-3.4, -3.3, 3], [-2.1, -2.7, 2], [3.4, -3.3, 3], [4.0, -1.9, 2]]) xPalletLoad(c, x, z, n, 0xc79a63, 0, true, Rm);
  /* quai de tri : convoyeur + cartons à gauche */
  xConveyor(c, -4.15, 1.4, 4.4, Rm);
  /* zones peintes */
  for (const [x, z, w, d] of [[1.2, 0.1, 3.6, 0.1], [1.2, 2.6, 3.6, 0.1], [-0.6, 1.35, 0.1, 2.6], [3.0, 1.35, 0.1, 2.6]]) box(c, w, 0.012, d, 0xffc400, x, 0.0, z, { cast: false, roughness: 1 });
  for (let i = 0; i < 3; i++) xPalletLoad(c, 0.4 + i * 1.3, 1.35, 2 - (i % 2), [0xc79a63, 0xd8b384, 0xb98552][i], 0, true, Rm);
  /* transpalette */
  { const g = xg(c, 2.4, 3.6, 0.4); box(g, 0.55, 0.08, 1.4, 0xd9382c, 0, 0.06, 0, { r: 0.02 }); box(g, 0.1, 0.9, 0.1, 0x20242a, 0, 0.06, -0.7, { r: 0.02 }); box(g, 0.46, 0.04, 0.04, 0x20242a, 0, 0.96, -0.7, { r: 0.01 }); }
  /* bureau du chef de quai */
  { const g = xg(c, -1.2, 3.9); box(g, 1.2, 0.05, 0.6, 0xf0f2f4, 0, 0.72, 0, { r: 0.02 }); for (const sx of [-0.55, 0.55]) box(g, 0.05, 0.72, 0.5, 0x3b4350, sx, 0, 0); box(g, 0.4, 0.28, 0.02, 0x15171b, 0, 0.8, -0.1); }
  xBoards('planning', c, Rm, BZ);
  const hv = (x, z, o) => { const w = person(c, x, z, Object.assign({ top: 0xff8a00 }, o)); w.tech = true; return w; };
  hv(-3.4, -2.2, { face: 0, stand: true });
  Rm.wps = [[-2.0, 0.4], [1.0, 3.6], [3.8, 0.6], [1.0, -1.2]]; hv(-2.0, 0.4, { wps: Rm.wps });
  hv(-3.3, 1.4, { wps: [[-3.3, 0.0], [-3.3, 2.8]], speed: 0.6 });
  hv(-1.2, 3.3, { face: Math.PI, stand: true, top: 0x1f6feb });
}
function xLogiWarehouse(c, Rm, BZ) {
  Rm.dyn.boxes = [];
  xRack(c, -1.6, -3.7, 2, 3, Rm, 'x'); xRack(c, -3.3, 1.4, 3, 2, Rm, 'z', 0.9);
  for (let i = 0; i < 4; i++) xPalletLoad(c, 1.0 + (i % 2) * 1.35, 1.4 + Math.floor(i / 2) * 1.3, 2 + (i % 2), [0xc79a63, 0xd8b384, 0xb98552, 0xe8dcc8][i], 0, true, Rm);
  for (const [x, z] of [[3.8, 3.7], [4.3, 2.5]]) { box(c, 0.9, 0.5, 0.7, 0x1f6feb, x, 0.0, z, { r: 0.05 }); box(c, 0.9, 0.5, 0.7, 0x1650b5, x, 0.5, z, { r: 0.05 }); }
  for (const x of [-2.0, 0.0]) box(c, 0.12, 0.012, 3.2, 0xffc400, x, 0.0, 0.2, { cast: false });
  { const g = xg(c, 4.0, -1.4); box(g, 1.0, 0.1, 1.0, 0x2b3440, 0, 0, 0, { r: 0.02 }); box(g, 0.14, 1.0, 0.14, 0x4a525c, 0, 0.1, -0.4, { r: 0.02 }); box(g, 0.5, 0.3, 0.06, 0x15171b, 0, 1.0, -0.4, { r: 0.02 }); box(g, 0.4, 0.2, 0.01, TH.main, 0, 1.05, -0.36, { cast: false, emissive: TH.glow, emissiveIntensity: 0.9 }); }
  xBoards('stock', c, Rm, BZ);
  const hv = (x, z, o) => { const w = person(c, x, z, Object.assign({ top: 0xff8a00 }, o)); w.tech = true; return w; };
  Rm.wps = [[-2.2, -1.8], [1.4, -1.8], [1.4, 3.4], [-2.2, 3.4]]; hv(-2.2, -1.8, { wps: Rm.wps });
  hv(0.2, 0.2, { face: Math.PI, stand: true, top: 0x1f6feb });
}

/* ------------------------------ STORES ------------------------------ */
function xFabricRoll(p, x, y, z, col, len = 1.6, r = 0.18, ax = 'x') { /* rouleau de toile + mandrin */
  xh(p, r, len, col, x, y, z, ax, { roughness: 0.9 }); xh(p, r * 0.36, len + 0.1, 0xd8c8a8, x, y, z, ax, { roughness: 0.7 });
  xh(p, r * 1.02, 0.02, 0xffffff, x + (ax === 'x' ? len / 2 : 0), y, z + (ax === 'z' ? len / 2 : 0), ax, { roughness: 1 });
}
function XFAB() { return [0xd9693a, 0x2f7f79, 0xf0d9a8, 0xb8301d, 0x3a4a6b, 0xe8c25a, 0xffffff, 0x6d8a4a]; }
function xAwning(c, x, z, w, ry, c1, c2, posts = false) { /* store banne déployé : coffre, bras, toile rayée en pente (+ poteaux avant si autoportant) */
  const g = xg(c, x, z, ry), d = 2.0, a = 0.35, hy = 2.25, fy = hy - Math.sin(a) * d, fz = Math.cos(a) * d;
  box(g, w + 0.1, 0.24, 0.24, 0xe9e5dc, 0, hy - 0.1, 0, { r: 0.04, roughness: 0.35, metalness: 0.3 });
  const cm = new THREE.MeshStandardMaterial({ map: xStripe(c1, c2, 8, [1, 1]), roughness: 0.85, side: THREE.DoubleSide });
  const cv = new THREE.Mesh(new THREE.PlaneGeometry(w, d), cm); cv.rotation.x = -Math.PI / 2 + a; cv.position.set(0, hy - Math.sin(a) * d / 2, fz / 2); cv.castShadow = true; g.add(cv);
  box(g, w, 0.22, 0.03, xCss(c2), 0, fy - 0.2, fz, { r: 0.0, roughness: 0.9, cast: false });
  for (const sx of [-w / 2 + 0.03, w / 2 - 0.03]) { const arm = box(g, 0.04, 0.04, d + 0.05, 0xc9ccd2, sx, hy - 0.2 - Math.sin(a) * d / 2 + 0.0, fz / 2, { r: 0.0, metalness: 0.6, roughness: 0.3 }); arm.rotation.x = a; }
  if (posts) for (const sx of [-w / 2 + 0.05, w / 2 - 0.05]) box(g, 0.06, fy - 0.1, 0.06, 0xc9ccd2, sx, 0, fz, { r: 0.0, metalness: 0.6, roughness: 0.3 });
  return g;
}
function xSewing(c, x, z, ry = 0) {
  const g = xg(c, x, z, ry);
  box(g, 1.3, 0.05, 0.7, 0xe9dfc9, 0, 0.74, 0, { r: 0.02, roughness: 0.5 }); for (const sx of [-0.58, 0.58]) box(g, 0.05, 0.74, 0.62, 0x39424e, sx, 0, 0, { r: 0.01, metalness: 0.5 });
  box(g, 0.5, 0.1, 0.22, 0xe9e5dc, 0, 0.79, -0.06, { r: 0.04, metalness: 0.3, roughness: 0.3 }); box(g, 0.1, 0.34, 0.12, 0xe9e5dc, -0.18, 0.79, -0.06, { r: 0.03 }); box(g, 0.34, 0.1, 0.14, 0xe9e5dc, -0.03, 1.0, -0.06, { r: 0.03 }); box(g, 0.03, 0.14, 0.03, 0xc9ccd2, 0.14, 0.88, -0.06, { r: 0, metalness: 0.9 });
  box(g, 0.5, 0.012, 0.4, 0xffffff, 0.2, 0.795, 0.1, { cast: false, roughness: 1 }); return g;
}
function xStoresShowroom(c) { /* complément du showroom (la salle générique reste) */
  xAwning(c, 0.3, 2.6, 3.0, 0, 0xd9693a, 0xfff4e6, true); /* démonstration d'une banne autoportante */
  /* échantillons de toile sur panneaux mobiles */
  for (const [x, z, ry] of [[3.0, 1.3, -0.5], [-2.0, 1.3, 0.5]]) { const g = xg(c, x, z, ry); box(g, 0.9, 1.5, 0.04, 0xf4f1ea, 0, 0.15, 0, { r: 0.01 }); const cl = XFAB(); for (let i = 0; i < 8; i++) box(g, 0.34, 0.3, 0.03, cl[i], -0.2 + (i % 2) * 0.4, 0.3 + Math.floor(i / 2) * 0.33, 0.03, { cast: false, roughness: 0.9 }); box(g, 0.7, 0.05, 0.4, 0x39424e, 0, 0, 0.0); }
  /* stores à enroulement exposés sur le mur du fond */
  for (const x of [-3.0, 3.0]) { const g = xg(c, x, -4.55); box(g, 1.7, 0.2, 0.2, 0xe9e5dc, 0, 1.95, 0, { r: 0.04, metalness: 0.3 }); box(g, 1.6, 0.9, 0.02, xFabCol(x), 0, 1.05, 0.03, { r: 0, roughness: 0.9, cast: false }); box(g, 1.6, 0.06, 0.04, 0x39424e, 0, 1.02, 0.04, { r: 0 }); }
}
function xFabCol(x) { return x < 0 ? 0xd9693a : 0x2f7f79; }
function xStoresDevis(c) { /* mur d'échantillons + table de métré */
  for (const x of [-3.3, 3.3]) { const g = xg(c, x, -4.6); box(g, 2.2, 1.6, 0.05, 0xf4f1ea, 0, 0.4, 0, { r: 0.01 }); const cl = XFAB(); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) box(g, 0.3, 0.32, 0.03, cl[(r * 3 + i) % 8], -0.88 + i * 0.35, 0.5 + r * 0.36, 0.04, { cast: false, roughness: 0.9 }); }
  { const g = xg(c, 2.6, 1.8); box(g, 1.8, 0.05, 1.0, 0xf0f2f4, 0, 0.72, 0, { r: 0.02 }); for (const sx of [-0.8, 0.8]) box(g, 0.05, 0.72, 0.9, 0x3b4350, sx, 0, 0); box(g, 0.9, 0.012, 0.6, 0xe8ecf2, 0, 0.78, 0, { cast: false }); xh(g, 0.05, 0.6, 0xf2b01e, 0.5, 0.82, 0.2, 'x'); }
}
function xStoresWorkshop(c, Rm, BZ) {
  /* table de coupe + toile */
  { const g = xg(c, -2.0, -0.2); box(g, 3.6, 0.08, 1.4, 0xe9dfc9, 0, 0.82, 0, { r: 0.02, roughness: 0.5 }); for (const sx of [-1.7, 1.7]) for (const sz of [-0.6, 0.6]) box(g, 0.08, 0.82, 0.08, 0x39424e, sx, 0, sz, { r: 0.01, metalness: 0.5 });
    box(g, 3.0, 0.03, 1.1, 0xd9693a, 0, 0.9, 0.0, { r: 0.0, roughness: 0.9 }); box(g, 3.0, 0.03, 0.14, 0xfff4e6, 0, 0.93, -0.2, { r: 0, roughness: 0.9, cast: false }); xFabricRoll(g, 1.95, 1.05, 0, 0x2f7f79, 1.3, 0.2, 'z'); xh(g, 0.012, 3.4, 0xf2b01e, 0, 0.95, 0.5, 'x', { seg: 6 }); ao(g, 4.0, 1.8, 0, 0, 1.2); }
  /* postes de couture */
  for (let i = 0; i < 3; i++) { xSewing(c, -3.9 + 0.0, 2.0 + i * 0.0 + 0, 0); }
  for (let i = 0; i < 2; i++) { xSewing(c, 2.8, 2.9 + i * 1.2, Math.PI); }
  /* rangement toile : rack mural à rouleaux */
  { const g = xg(c, -3.3, -4.2); for (const dx of [-1.5, 1.5]) box(g, 0.06, 2.0, 0.5, 0x39424e, dx, 0, 0, { metalness: 0.5 }); for (let l = 0; l < 3; l++) { box(g, 3.0, 0.05, 0.5, 0xd9693a, 0, 0.1 + l * 0.65, 0, { r: 0.01 }); const cl = XFAB(); for (let i = 0; i < 4; i++) xFabricRoll(g, -1.05 + i * 0.7, 0.35 + l * 0.65, 0, cl[(i + l * 2) % 8], 0.6, 0.22, 'z'); } ao(g, 3.2, 0.9, 0, 0, 1.2); }
  /* tubes alu + coffres assemblés */
  { const g = xg(c, 3.4, -3.9); for (const dx of [-1.0, 1.0]) box(g, 0.06, 1.2, 0.5, 0x39424e, dx, 0, 0, { metalness: 0.5 }); for (let l = 0; l < 2; l++) { box(g, 2.1, 0.05, 0.5, 0xd9693a, 0, 0.12 + l * 0.55, 0, { r: 0.01 }); for (let i = 0; i < 5; i++) xh(g, 0.05, 1.9, 0xd9dde2, 0, 0.22 + l * 0.55, -0.18 + i * 0.09, 'x', { metalness: 0.8, roughness: 0.3, seg: 10 }); } ao(g, 2.3, 0.9, 0, 0, 1.2); }
  xAwning(c, 3.3, 0.2, 2.2, 0, 0x2f7f79, 0xfff4e6, true); /* banne en cours de montage */
  xBoards('planning', c, Rm, BZ);
  Rm.wps = [[-2.0, 1.4], [0.2, 2.9], [3.5, 1.4], [0.0, -1.8]]; { const w = person(c, -2.0, 1.4, { wps: Rm.wps, top: 0x2f7f79 }); w.tech = true; }
  person(c, -3.9, 2.45, { face: Math.PI / 2, sit: true, top: 0xf2b6c8 }); person(c, 3.4, 3.1, { face: Math.PI + 0.0, sit: true, top: 0x2f7f79 });
  { const w = person(c, 0.3, 0.9, { face: Math.PI, stand: true, top: 0xd9693a }); w.tech = true; }
}
function xStoresStock(c, Rm, BZ) {
  Rm.dyn.boxes = []; const cl = XFAB();
  const rack = (x, z, w) => { const g = xg(c, x, z); for (const dx of [-w / 2, w / 2]) box(g, 0.07, 2.2, 0.7, 0x39424e, dx, 0, 0, { metalness: 0.5, roughness: 0.4 });
    for (let l = 0; l < 3; l++) { const y = 0.14 + l * 0.7; box(g, w, 0.06, 0.7, 0xd9693a, 0, y, 0, { r: 0.01, metalness: 0.3 });
      for (let i = 0; i < 4; i++) { const r = xh(g, 0.24, 1.0, cl[(i + l * 2) % 8], -w / 2 + 0.45 + i * 0.7, y + 0.32, 0, 'z', { roughness: 0.9 }); Rm.dyn.boxes.push(r); xh(g, 0.09, 1.05, 0xd8c8a8, -w / 2 + 0.45 + i * 0.7, y + 0.32, 0, 'z', { roughness: 0.7 }); } }
    ao(g, w + 0.2, 1.0, 0, 0, 1.2); };
  rack(-2.8, -4.05, 3.0); rack(0.55, -4.05, 3.0);
  /* coffres de stores emballés + tubes au sol */
  for (let i = 0; i < 4; i++) box(c, 3.2, 0.2, 0.34, [0xe9e5dc, 0xd9dde2][i % 2], -2.6, 0.2 * i, 2.3, { r: 0.04, metalness: 0.3, roughness: 0.4 });
  for (let i = 0; i < 3; i++) box(c, 3.0, 0.2, 0.34, [0xe9e5dc, 0xd9dde2][i % 2], -2.6, 0.2 * i, 3.1, { r: 0.04, metalness: 0.3, roughness: 0.4 });
  /* palette de moteurs et visserie */
  { const g = xg(c, 2.6, 2.6); box(g, 1.2, 0.1, 1.1, 0xb08b5a, 0, 0.04, 0, { roughness: 1 }); for (let i = 0; i < 6; i++) Rm.dyn.boxes.push(box(g, 0.5, 0.3, 0.4, [0xf2d36b, 0xe3d8bf, 0x39424e][i % 3], -0.3 + (i % 2) * 0.55, 0.14 + Math.floor(i / 2) * 0.3, 0, { r: 0.02 })); ao(g, 1.3, 1.2, 0, 0, 1.3); }
  /* établi de préparation de commande */
  { const g = xg(c, 3.8, -1.0, Math.PI / 2); box(g, 2.0, 0.06, 0.8, 0xe9dfc9, 0, 0.82, 0, { r: 0.02 }); for (const sx of [-0.9, 0.9]) box(g, 0.06, 0.82, 0.7, 0x39424e, sx, 0, 0); for (let i = 0; i < 3; i++) box(g, 0.4, 0.25, 0.3, 0xc79a63, -0.6 + i * 0.6, 0.88, 0, { r: 0.02 }); }
  xBoards('stock', c, Rm, BZ);
  Rm.wps = [[-1.2, -1.6], [2.0, -1.6], [2.0, 1.0], [-1.2, 1.0]]; { const w = person(c, -1.2, -1.6, { wps: Rm.wps, top: 0x2f7f79 }); w.tech = true; }
}

/* ------------------------------ points d'entrée ------------------------------ */
function extraRoom(id, c, Rm, BZ) {
  const k = SX.extra;
  if (k === 'garage') { if (id === 'planning') { xGarageWorkshop(c, Rm, BZ); return true; } if (id === 'stock') { xGarageStock(c, Rm, BZ); return true; } }
  if (k === 'fitness') { if (id === 'devis') { xFitnessStudio(c, Rm, BZ); return true; } if (id === 'planning') { xFitnessFloor(c, Rm, BZ); return true; } if (id === 'stock') { xFitnessShop(c, Rm, BZ); return true; } }
  if (k === 'logistique') { if (id === 'planning') { xLogiDocks(c, Rm, BZ); return true; } if (id === 'stock') { xLogiWarehouse(c, Rm, BZ); return true; } }
  if (k === 'stores') { if (id === 'planning') { xStoresWorkshop(c, Rm, BZ); return true; } if (id === 'stock') { xStoresStock(c, Rm, BZ); return true; } }
  if (k === 'immobilier') { if (id === 'planning') { xImmoVisits(c, Rm, BZ); return true; } if (id === 'stock') { xImmoArchive(c, Rm, BZ); return true; } }
  if (k === 'barbier') { if (id === 'planning') { xBarberSalon(c, Rm, BZ); return true; } if (id === 'stock') { xBarberStock(c, Rm, BZ); return true; } }
  if (k === 'football') { if (id === 'planning') { xFootField(c, Rm, BZ); return true; } if (id === 'devis') { xFootClass(c, Rm, BZ); return true; } if (id === 'stock') { xFootKit(c, Rm, BZ); return true; } }
  if (k === 'btp') { if (id === 'planning') { xBtpWorksite(c, Rm, BZ); return true; } if (id === 'stock') { xBtpDepot(c, Rm, BZ); return true; } }
  if (k === 'dentaire') { if (id === 'planning') { xDentalCare(c, Rm, BZ); return true; } if (id === 'stock') { xDentalSteri(c, Rm, BZ); return true; } if (id === 'devis') { xDentalImaging(c, Rm, BZ); return true; } }
  return false;
}
function extraDress(id, c, Rm) { /* éléments ajoutés aux salles génériques (accueil, devis, bureaux) */
  const k = SX.extra;
  if (k === 'stores' && id === 'ventes') xStoresShowroom(c);
  if (k === 'stores' && id === 'devis') xStoresDevis(c);
  if (k === 'garage' && id === 'ventes') { xTyreRackLite(c); }
  if (k === 'barbier' && id === 'ventes') { xBarberPole(c, 4.2, 3.7); xClothesRail(c, -2.2, 3.4, 0, [0x15171b, 0x9b1c2e, 0xffffff]); }
  if (k === 'immobilier' && id === 'ventes') { xHouseModel(c, 2.0, 3.0, 1.0); xKeyBoard(c, 0.9, 1.0, -4.62); }
  if (k === 'immobilier' && id === 'devis') { xHouseModel(c, 2.4, 2.6, 0.8); }
  if (k === 'btp' && id === 'ventes') { const cl = XFAB(); for (let i = 0; i < 8; i++) box(c, 0.36, 0.36, 0.03, cl[i], -4.0 + (i % 4) * 0.4, 0.9 + Math.floor(i / 4) * 0.4, -4.62, { r: 0, cast: false }); xBucket(c, 3.0, 3.6, 0xffffff); xBucket(c, 3.35, 3.8, 0xd9382c); }
  if (k === 'football' && id === 'ventes') { xBall(c, -2.4, 3.6, 0.2); xGoal(c, 3.0, 3.2, Math.PI, 1.4); }
  if (k === 'dentaire' && id === 'ventes') { plant(c, -2.6, 3.6, 1); plant(c, 3.6, 3.4, 1); }
  if (k === 'logistique' && id === 'devis') { xConveyor(c, 4.2, -0.6, 3.0, Rm); for (let i = 0; i < 2; i++) xPalletLoad(c, 3.6 + i * 0.0, 2.6 + i * 1.3, 2, 0xc79a63, 0, true, null); }
  if (k === 'logistique' && id === 'ventes') { for (const x of [-1.6, 1.6]) { box(c, 0.9, 0.5, 0.05, 0x1a1d21, x, 1.0, -4.62, { cast: false }); } }
}
function xTyreRackLite(c) { /* accueil garage : vitrine pneus et huiles le long du mur, tapis d'entrée incrusté dans le carrelage */
  xTyreStack(c, -4.25, 3.9, 4); xTyreStack(c, -3.55, 4.1, 3);
  const g = xg(c, 4.0, 4.15); for (const dx of [-0.8, 0.8]) box(g, 0.05, 1.5, 0.4, 0x2b2f36, dx, 0, 0, { metalness: 0.5 }); for (let l = 0; l < 3; l++) { box(g, 1.7, 0.04, 0.4, 0xe5412a, 0, 0.2 + l * 0.5, 0, { r: 0.0 }); for (let i = 0; i < 5; i++) box(g, 0.24, 0.3, 0.16, [0xffc400, 0xf2f4f5, 0xe5412a, 0x1f6feb, 0x20242a][(i + l) % 5], -0.7 + i * 0.35, 0.24 + l * 0.5, 0, { r: 0.03 }); }
  const tex = xSignTex(512, 256, (c2, w, h) => { c2.fillStyle = '#2b3036'; c2.fillRect(0, 0, w, h); c2.strokeStyle = '#e5412a'; c2.lineWidth = 10; c2.strokeRect(8, 8, w - 16, h - 16); c2.fillStyle = '#fff'; c2.font = '800 78px ' + FONT; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.letterSpacing = '8px'; c2.fillText('ENTRÉE', w / 2, h / 2 + 4); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.035, 3.7); m.receiveShadow = true; c.add(m);
}
function extraLate(A, put, room) { /* voitures sur les ponts, chariot élévateur */
  if (SX.extra === 'garage') xGarageEnvCars();
  if (SX.extra === 'garage' && rooms.planning && rooms.planning.cars) {
    Promise.all([loadGLB(LIFT_F), loadGLB(LIFT_C), xCars()]).then(([lf, lc, cars]) => { if (!cars || !cars.length) return; rooms.planning.cars.forEach((s, i) => { if (lf && lc) xMountLift(s, lf, lc); const src = cars[(i * 3 + 1) % cars.length]; const cc = src.clone(true); const L = (src.userData.len || 3.7); const g = new THREE.Group(); const sc = 4.0 / L; cc.scale.multiplyScalar(sc); g.add(cc); { g.updateMatrixWorld(true); const sz = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()); cc.scale.multiplyScalar(4.2 / Math.max(sz.x, sz.z, 0.01)); } g.position.set(s.x, s.y, s.z); g.rotation.y = s.ry; rooms.planning.c.add(g); s.car = g; });  xAnimLifts(rooms.planning.cars); });
  }
  if (SX.extra === 'logistique' && A.forklift) { if (room('stock')) put(room('stock'), 'forklift', 'l', 2.4, 3.2, 0, -0.2, -0.6); if (room('planning')) put(room('planning'), 'forklift', 'l', 2.4, -0.6, 0, -2.2, 0.5); }
}

function xRecolorVan(root, themeHex) { /* bande orange du fourgon -> couleur du thème (texture repeinte, partagée par tous les clones) */
  if (!root) return;
  const tc = new THREE.Color(themeHex), th = {}; tc.getHSL(th);
  const seen = new Set();
  root.traverse((o) => { if (!o.isMesh) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
    if (!m || seen.has(m)) return; seen.add(m);
    const img = m.map && m.map.image; if (!img || !(img.width > 0)) return;
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data, c = new THREE.Color(), hs = {};
    for (let i = 0; i < a.length; i += 4) { c.setRGB(a[i] / 255, a[i + 1] / 255, a[i + 2] / 255, THREE.SRGBColorSpace); c.getHSL(hs, THREE.SRGBColorSpace); if (hs.h > 0.03 && hs.h < 0.17 && hs.s > 0.45 && hs.l > 0.25 && hs.l < 0.8) { c.setHSL(th.h, Math.max(0.55, th.s * 0.95), hs.l * 0.95, THREE.SRGBColorSpace); a[i] = Math.round(c.r * 255); a[i + 1] = Math.round(c.g * 255); a[i + 2] = Math.round(c.b * 255); } }
    g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = m.map.flipY; t.anisotropy = 4; m.map = t; m.needsUpdate = true; }); });
}

/* =====================================================================
   Secteurs 2 : Immobilier · Barbier · Football · BTP · Dentaire
   ===================================================================== */
function xHouseModel(c, x, z, s = 1) { /* maquette d'immeubles et de maisons sur socle */
  const g = xg(c, x, z); box(g, 1.7 * s, 0.06, 1.1 * s, 0xf4f1ea, 0, 0, 0, { r: 0.02 });
  const cols = [0xf0e3ca, 0xd9dde2, 0xe9c9a0, 0xc9d4ea, 0xf4f1ea];
  [[-0.55, -0.25, 0.3, 0.55, 0.3], [-0.1, -0.25, 0.32, 0.8, 0.32], [0.35, -0.2, 0.3, 0.42, 0.3], [-0.45, 0.25, 0.28, 0.25, 0.28], [0.1, 0.28, 0.3, 0.3, 0.3], [0.55, 0.25, 0.26, 0.22, 0.26]].forEach(([px, pz, w, h, d], i) => { box(g, w * s, h * s, d * s, cols[i % 5], px * s, 0.06, pz * s, { r: 0.01, roughness: 0.7 }); box(g, w * s + 0.02, 0.02, d * s + 0.02, i % 2 ? 0x1e3a8a : 0xc0392b, px * s, 0.06 + h * s, pz * s, { r: 0 }); });
  for (const [tx, tz] of [[0.75, -0.4], [-0.78, 0.0]]) { cyl(g, 0.02, 0.02, 0.08, 0x7a4e2b, tx * s, 0.06, tz * s, 6); ball(g, 0.07 * s, 0x3f8f4f, tx * s, 0.19, tz * s); }
  return g;
}
function xKeyBoard(c, x, y, z, ry = 0) { const g = xg(c, x, z, ry); box(g, 1.3, 0.9, 0.05, 0x5a3b22, 0, y, 0, { r: 0.01 }); for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) { box(g, 0.05, 0.1, 0.02, [0xd4a017, 0xc0c4ca, 0x1e3a8a, 0xd9382c][(i + r) % 4], -0.54 + i * 0.155, y + 0.12 + r * 0.19, 0.04, { r: 0.01, metalness: 0.5 }); } return g; }
function xImmoVisits(c, Rm, BZ) {
  const t = xg(c, -0.3, -0.2); cyl(t, 1.55, 1.55, 0.06, 0xf0f2f4, 0, 0.7, 0, 32, { roughness: 0.3 }); cyl(t, 0.1, 0.1, 0.7, 0x3b4350, 0, 0, 0, 12); cyl(t, 0.45, 0.45, 0.04, 0x3b4350, 0, 0, 0, 20);
  xHouseModel(t, 0, 0, 1.5).position.y = 0.76;
  for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.3; chairAt(c, -0.3 + Math.sin(a) * 1.75, -0.2 + Math.cos(a) * 1.75, a + Math.PI, 0x1e3a8a); }
  xKeyBoard(c, 3.0, 0.9, -4.6); xKeyBoard(c, -3.3, 0.9, -4.6);
  for (let i = 0; i < 6; i++) box(c, 0.4, 0.5, 0.03, [0xf0e3ca, 0xc9d4ea, 0xe9c9a0][i % 3], 3.1 + (i % 3) * 0.5, 0.9 + Math.floor(i / 3) * 0.6, -4.55, { r: 0, cast: false });
  plant(c, 4.2, 3.9, 1);
  xBoards('planning', c, Rm, BZ);
  person(c, -0.3 + Math.sin(0.3) * 1.75, -0.2 + Math.cos(0.3) * 1.75, { face: 0.3 + Math.PI, sit: true, top: 0xc9d4ea });
  { const w = person(c, 1.6, 1.4, { face: Math.PI + 0.5, stand: true, top: 0x1e3a8a }); w.nick = 'Camille'; }
  Rm.wps = [[-3.6, 3.4], [3.0, 3.4]]; person(c, -3.6, 3.4, { wps: Rm.wps, top: 0xd4a017 });
}
function xImmoArchive(c, Rm, BZ) {
  Rm.dyn.boxes = [];
  const cab = (x, z, w) => { const g = xg(c, x, z); for (const dx of [-w / 2, w / 2]) box(g, 0.06, 2.1, 0.5, 0x3b4350, dx, 0, 0, { metalness: 0.5 }); for (let l = 0; l < 4; l++) { const y = 0.1 + l * 0.52; box(g, w, 0.04, 0.5, 0xe8e8ee, 0, y, 0, { r: 0.01 }); for (let i = 0; i < 9; i++) Rm.dyn.boxes.push(box(g, 0.1, 0.36, 0.34, [0x1e3a8a, 0xd4a017, 0xc9d4ea, 0xd9382c, 0xe8e8ee][(i + l) % 5], -w / 2 + 0.2 + i * ((w - 0.4) / 8.2), y + 0.04, 0, { r: 0.01, roughness: 0.8 })); } ao(g, w + 0.2, 0.8, 0, 0, 1.2); };
  cab(-2.9, -4.1, 3.0); cab(0.6, -4.1, 3.0);
  for (let i = 0; i < 3; i++) box(c, 0.9, 1.3, 0.55, 0x8a97a6, -4.2, 0, -0.4 + i * 0.75, { r: 0.03, metalness: 0.4 });
  { const g = xg(c, 3.6, 1.8); box(g, 1.0, 1.0, 0.8, 0x2b3440, 0, 0, 0, { r: 0.04, metalness: 0.5, roughness: 0.4 }); box(g, 0.7, 0.7, 0.02, 0x3b4350, 0, 0.15, 0.41, { r: 0.01 }); cyl(g, 0.12, 0.12, 0.04, 0xd4a017, 0, 0.5, 0.43, 16).rotation.x = Math.PI / 2; }
  { const g = xg(c, 1.6, 1.4, 0.3); box(g, 1.0, 0.06, 0.6, 0x2b3440, 0, 0.14, 0, { r: 0.02 }); for (let i = 0; i < 4; i++) box(g, 0.5, 0.14, 0.4, 0xe8e8ee, 0, 0.2 + i * 0.14, 0, { r: 0.02 }); for (const sx of [-0.45, 0.45]) cyl(g, 0.06, 0.06, 0.1, 0x15171b, sx, 0.02, 0, 10); }
  xBoards('stock', c, Rm, BZ);
  Rm.wps = [[-1.6, -1.2], [2.2, -1.2], [2.2, 3.0], [-2.0, 3.0]]; person(c, -1.6, -1.2, { wps: Rm.wps, top: 0x1e3a8a });
}
/* barbier */
function xBarberChair(c, x, z, ry, col = 0x9b1c2e) {
  const g = xg(c, x, z, ry);
  cyl(g, 0.34, 0.38, 0.06, 0x2b2f36, 0, 0, 0, 22, { metalness: 0.6, roughness: 0.3 }); cyl(g, 0.08, 0.08, 0.35, 0xc9d1d8, 0, 0.06, 0, 12, { metalness: 0.9, roughness: 0.2 });
  box(g, 0.62, 0.14, 0.6, col, 0, 0.42, 0, { r: 0.06, roughness: 0.5 }); box(g, 0.6, 0.78, 0.14, col, 0, 0.5, -0.3, { r: 0.06, roughness: 0.5 });
  for (const sx of [-0.36, 0.36]) { box(g, 0.07, 0.07, 0.5, 0xc9d1d8, sx, 0.68, -0.02, { r: 0.02, metalness: 0.8 }); box(g, 0.05, 0.26, 0.05, 0xc9d1d8, sx, 0.44, -0.2, { r: 0.01, metalness: 0.8 }); }
  box(g, 0.44, 0.05, 0.28, 0xc9d1d8, 0, 0.12, 0.42, { r: 0.02, metalness: 0.8, roughness: 0.3 }); box(g, 0.05, 0.3, 0.05, 0xc9d1d8, 0, 0.1, 0.34, { r: 0.01, metalness: 0.8 }); return g;
}
function xBarberStation(c, x, z, ry) { /* miroir + tablette de produits (z local positif = vers la pièce) */
  const g = xg(c, x, z, ry);
  box(g, 1.05, 1.15, 0.05, new THREE.MeshStandardMaterial({ color: 0xdbe9f0, roughness: 0.04, metalness: 0.95 }), 0, 0.9, 0.03, { r: 0.0, cast: false }); box(g, 1.15, 1.25, 0.04, 0x1a1c21, 0, 0.85, 0, { r: 0.02 });
  box(g, 0.9, 0.04, 0.02, mat(0xffe3a3, { emissive: 0xffd36a, emissiveIntensity: 1.8 }), 0, 2.05, 0.05, { cast: false });
  box(g, 1.05, 0.05, 0.3, 0x1a1c21, 0, 0.85, 0.16, { r: 0.01 }); for (let i = 0; i < 4; i++) cyl(g, 0.035, 0.035, 0.16 + (i % 2) * 0.05, [0xd4a017, 0xf2f4f5, 0x9b1c2e, 0x20242a][i], -0.35 + i * 0.22, 0.9, 0.16, 10);
  return g;
}
function xBarberPole(c, x, z) {
  const g = xg(c, x, z); cyl(g, 0.16, 0.16, 0.08, 0xd4a017, 0, 0, 0, 16, { metalness: 0.7 });
  const tex = ctex(64, 256, (cx, w, h) => { cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); const cl = ['#c0392b', '#1f4aa8']; for (let i = -4; i < 8; i++) { cx.fillStyle = cl[((i % 2) + 2) % 2]; cx.beginPath(); cx.moveTo(0, i * 40); cx.lineTo(w, i * 40 + 40); cx.lineTo(w, i * 40 + 70); cx.lineTo(0, i * 40 + 30); cx.fill(); } }, [1, 1]);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.1, 20), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3 })); m.position.y = 0.65; m.castShadow = true; g.add(m);
  cyl(g, 0.17, 0.17, 0.06, 0xd4a017, 0, 1.2, 0, 16, { metalness: 0.7 }); ball(g, 0.12, 0xd4a017, 0, 1.34, 0, 1, 1, 1, { metalness: 0.7, roughness: 0.3 }); return g;
}
function xBasin(c, x, z, ry) { const g = xg(c, x, z, ry); box(g, 0.9, 0.85, 0.55, 0x2b2f36, 0, 0, 0, { r: 0.04 }); cyl(g, 0.24, 0.2, 0.12, 0xf2f4f5, 0, 0.82, 0.0, 20, { roughness: 0.2 }); box(g, 0.04, 0.3, 0.04, 0xc9d1d8, 0, 0.9, -0.2, { r: 0.01, metalness: 0.9 }); return g; }
function xBarberSalon(c, Rm, BZ) {
  const back = [[-3.7, -3.5], [-2.3, -3.5], [2.3, -3.5], [3.7, -3.5]], left = [[-3.5, 0.3], [-3.5, 1.8], [-3.5, 3.3]];
  back.forEach(([x, z]) => { xBarberStation(c, x, -4.55, 0); xBarberChair(c, x, z, Math.PI, 0x9b1c2e); });
  left.forEach(([x, z]) => { xBarberStation(c, -4.55, z, Math.PI / 2); xBarberChair(c, x, z, -Math.PI / 2, 0x2b2f36); });
  xBasin(c, 3.8, 0.5, -Math.PI / 2); xBasin(c, 3.8, 2.0, -Math.PI / 2);
  box(c, 1.0, 0.7, 0.5, 0xe8e8ee, 4.35, 0, -1.6, { r: 0.03 }); for (let i = 0; i < 4; i++) box(c, 0.34, 0.1, 0.28, [0xffffff, 0xf0e3ca, 0xffffff, 0xe8e8ee][i], 4.35, 0.7 + i * 0.1, -1.6, { r: 0.04 });
  xBarberPole(c, 4.3, 3.8);
  xBoards('planning', c, Rm, BZ);
  const tops = [0xf0e3ca, 0x2f66d6, 0xe8e8ee, 0x35c9a0, 0xffc400, 0xd9382c, 0x1f2a37];
  back.forEach(([x, z], i) => { person(c, x, z, { face: Math.PI, sit: true, top: tops[i] }); const b = person(c, x, z + 0.75, { face: Math.PI, stand: true, top: 0x15171b }); b.nick = ['Gaston', 'Léo', 'Yann', 'Marc'][i]; });
  left.forEach(([x, z], i) => { person(c, x, z, { face: -Math.PI / 2, sit: true, top: tops[(i + 4) % 7] }); person(c, x + 0.75, z, { face: -Math.PI / 2, stand: true, top: 0x15171b }); });
  Rm.wps = [[0.4, 3.9], [0.4, -0.4], [2.6, 1.0]]; person(c, 0.4, 3.9, { wps: Rm.wps, top: 0xf2b6c8 });
}
function xBarberStock(c, Rm, BZ) {
  Rm.dyn.boxes = [];
  for (const x of [-1.8, 1.0]) { const g = xg(c, x, -4.1); for (const dx of [-1.0, 1.0]) box(g, 0.06, 1.9, 0.5, 0x1a1c21, dx, 0, 0, { metalness: 0.5 }); for (let l = 0; l < 3; l++) { const y = 0.1 + l * 0.62; box(g, 2.0, 0.05, 0.5, 0x5a3b22, 0, y, 0, { r: 0.01 }); for (let i = 0; i < 7; i++) Rm.dyn.boxes.push(cyl(g, 0.07, 0.065, 0.28 + (i % 3) * 0.05, [0xd4a017, 0xf2f4f5, 0x9b1c2e, 0x20242a, 0x3b6fa8][(i + l) % 5], -0.85 + i * 0.28, y + 0.05, 0, 12, { roughness: 0.4 })); } ao(g, 2.2, 0.8, 0, 0, 1.2); }
  { const g = xg(c, -3.6, 1.0); box(g, 0.9, 1.0, 0.8, 0xe8e8ee, 0, 0, 0, { r: 0.05 }); box(g, 0.84, 0.05, 0.74, 0x3b4350, 0, 1.0, 0, { r: 0.02 }); }
  { const g = xg(c, -3.6, 2.4); box(g, 0.9, 1.0, 0.8, 0xe8e8ee, 0, 0, 0, { r: 0.05 }); box(g, 0.7, 0.7, 0.03, 0x15171b, 0.0, 0.12, 0.41, { r: 0.04 }); }
  for (let i = 0; i < 3; i++) { const g = xg(c, 0.2 + i * 1.2, 1.4); box(g, 0.9, 0.4, 0.6, 0xe8e8ee, 0, 0, 0, { r: 0.04 }); for (let k = 0; k < 4; k++) box(g, 0.8, 0.07, 0.5, [0xffffff, 0xe8e8ee][k % 2], 0, 0.4 + k * 0.07, 0, { r: 0.03 }); }
  xClothesRail(c, 3.2, 3.2, 0, [0x15171b, 0xffffff, 0x9b1c2e]);
  xBoards('stock', c, Rm, BZ);
  Rm.wps = [[-1.2, -1.6], [2.4, -1.6], [2.4, 0.2], [-2.4, 0.2]]; person(c, -1.2, -1.6, { wps: Rm.wps, top: 0x15171b });
}
/* football */
function xGoal(c, x, z, ry, w = 1.8) { const g = xg(c, x, z, ry); const fm = mat(0xffffff, { roughness: 0.4 }); for (const sx of [-w / 2, w / 2]) box(g, 0.06, 1.05, 0.06, fm, sx, 0, 0, { r: 0.01 }); box(g, w + 0.06, 0.06, 0.06, fm, 0, 1.05, 0, { r: 0.01 });
  const nm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
  const net = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.0), nm); net.position.set(0, 0.52, -0.5); g.add(net); for (const sx of [-w / 2, w / 2]) { const s2 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.0), nm); s2.rotation.y = Math.PI / 2; s2.position.set(sx, 0.5, -0.25); g.add(s2); } return g; }
function xCone(c, x, z, col = 0xff7a00) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 14), mat(col, { roughness: 0.6 })); m.position.set(x, 0.12, z); m.castShadow = true; c.add(m); return m; }
function xBall(c, x, z, r = 0.11) { return ball(c, r, 0xffffff, x, r, z, 1, 1, 1, { roughness: 0.4 }); }
function xFootField(c, Rm, BZ) {
  xGoal(c, -3.3, -3.7, 0); xGoal(c, 3.3, -3.7, 0);
  box(c, 8.8, 0.012, 0.06, 0xffffff, 0, 0.0, 2.6, { cast: false });
  for (let i = 0; i < 6; i++) xCone(c, -3.0 + i * 0.7, 0.2, i % 2 ? 0xffc400 : 0xff7a00);
  for (let i = 0; i < 9; i++) box(c, 0.6, 0.012, 0.05, 0xffc400, 3.4, 0.0, -0.9 + i * 0.38, { cast: false });
  box(c, 0.05, 0.012, 3.1, 0xffc400, 3.1, 0.0, -0.9, { cast: false }); box(c, 0.05, 0.012, 3.1, 0xffc400, 3.7, 0.0, -0.9, { cast: false });
  { const g = xg(c, -4.1, 3.4); box(g, 0.9, 0.5, 0.7, 0x2b3440, 0, 0.1, 0, { r: 0.04 }); for (let i = 0; i < 6; i++) xBall(g, -0.3 + (i % 3) * 0.3, 0.0 + 0.0, (i % 2) * 0.2 - 0.1).position.y = 0.72 + Math.floor(i / 3) * 0.2; }
  for (const [x, z] of [[-1.6, 1.0], [0.8, 1.9], [2.2, -1.6], [-0.4, 3.6], [1.6, 3.4]]) xBall(c, x, z);
  xBoards('planning', c, Rm, BZ);
  const kit = [0x1f9d55, 0xffffff, 0xffc400, 0x2f66d6];
  const run = (x, z, w, i) => person(c, x, z, { wps: w, speed: 1.5, top: kit[i % 4] });
  run(-3.0, 0.4, [[-3.0, 0.4], [2.2, 0.4]], 0); run(2.2, 0.9, [[2.2, 0.9], [-2.6, 0.9]], 1); run(-1.0, 3.4, [[-1.0, 3.4], [-1.0, 1.4], [1.8, 1.4], [1.8, 3.4]], 2);
  run(3.4, -0.4, [[3.4, -0.4], [3.4, 1.9]], 3); run(-3.0, -1.4, [[-3.0, -1.4], [-3.0, 1.2]], 1);
  const co = person(c, 0.2, 2.2, { face: Math.PI, stand: true, top: 0x15171b }); co.nick = 'Coach';
}
function xFootClass(c, Rm, BZ) {
  { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 340; const g = cv.getContext('2d'); g.fillStyle = '#1f9d55'; g.fillRect(0, 0, 512, 340); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(14, 14, 484, 312); g.beginPath(); g.moveTo(256, 14); g.lineTo(256, 326); g.stroke(); g.beginPath(); g.arc(256, 170, 50, 0, 7); g.stroke(); g.strokeRect(14, 100, 80, 140); g.strokeRect(418, 100, 80, 140);
    [[120, 170], [150, 110], [150, 230], [210, 150], [210, 190], [330, 120]].forEach(([x, y], i) => { g.fillStyle = i < 5 ? '#ffc400' : '#d9382c'; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); });
    const t = ptex(cv); const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.72), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); pl.rotation.y = Math.PI / 2; pl.position.set(-4.58, 1.3, 1.7); c.add(pl); box(c, 0.06, 1.9, 2.8, 0x2b2f36, -4.64, 0.35, 1.7, { r: 0.02 }); }
  for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) { const x = -2.0 + i * 2.3, z = -0.6 + r * 2.4; box(c, 1.5, 0.05, 0.7, 0xf0f2f4, x, 0.72, z, { r: 0.02 }); for (const sx of [-0.68, 0.68]) box(c, 0.05, 0.72, 0.6, 0x3b4350, x + sx, 0, z); box(c, 0.36, 0.01, 0.26, 0xf2efe8, x - 0.3, 0.77, z, { cast: false });
    chairAt(c, x - 0.35, z + 0.62, Math.PI, 0x1f6b43); chairAt(c, x + 0.35, z + 0.62, Math.PI, 0x1f6b43); person(c, x - 0.35, z + 0.62, { face: Math.PI, sit: true, top: [0x1f9d55, 0xffffff, 0xffc400, 0x2f66d6][(i + r) % 4] }); person(c, x + 0.35, z + 0.62, { face: Math.PI, sit: true, top: [0xffffff, 0xffc400, 0x1f9d55, 0xd9382c][(i + r) % 4] }); }
  { const co = person(c, -1.6, -3.0, { face: 0, stand: true, top: 0x15171b }); co.nick = 'Coach'; }
  xBoards('devis', c, Rm, BZ); plant(c, 4.2, -4.0, 1);
  Rm.wps = [[3.5, 3.9], [-3.4, 3.9]]; person(c, 3.5, 3.9, { wps: Rm.wps, top: 0xffc400 });
}
function xFootKit(c, Rm, BZ) {
  Rm.dyn.boxes = [];
  for (let i = 0; i < 7; i++) { const z = -3.4 + i * 0.55; box(c, 0.5, 2.0, 0.5, [0x1f9d55, 0x17793f, 0xffffff][i % 3], -4.35, 0, z, { r: 0.03, roughness: 0.4, metalness: 0.3 }); box(c, 0.02, 0.3, 0.3, 0xd9dde2, -4.09, 1.3, z, { cast: false, metalness: 0.8 }); }
  for (const z of [-0.2, 1.4]) box(c, 0.45, 0.45, 1.4, 0x2b3440, -3.5, 0, z, { r: 0.03 });
  for (const x of [-1.5, 1.0]) { const g = xg(c, x, -4.1); for (const dx of [-1.0, 1.0]) box(g, 0.06, 1.9, 0.5, 0x2b3440, dx, 0, 0, { metalness: 0.5 }); xh(g, 0.012, 2.0, 0xc3c9d0, 0, 1.75, 0, 'x', { metalness: 0.9, seg: 6 }); for (let i = 0; i < 8; i++) Rm.dyn.boxes.push(box(g, 0.1, 0.55, 0.3, [0x1f9d55, 0xffffff, 0xffc400, 0x2f66d6][i % 4], -0.85 + i * 0.24, 1.15, 0, { r: 0.04, roughness: 0.8 })); for (let l = 0; l < 2; l++) { box(g, 2.0, 0.05, 0.5, 0xe8e8ee, 0, 0.1 + l * 0.5, 0, { r: 0.01 }); for (let i = 0; i < 6; i++) box(g, 0.28, 0.15, 0.4, [0x15171b, 0xffffff][i % 2], -0.8 + i * 0.32, 0.15 + l * 0.5, 0, { r: 0.05 }); } ao(g, 2.2, 0.8, 0, 0, 1.2); }
  { const g = xg(c, 3.2, 1.6); box(g, 1.1, 0.7, 0.9, 0x2b3440, 0, 0, 0, { r: 0.04 }); for (let i = 0; i < 9; i++) { const b = xBall(g, -0.32 + (i % 3) * 0.32, -0.2 + Math.floor(i / 3) * 0.2, 0.15); b.position.set(-0.32 + (i % 3) * 0.32, 0.85 + Math.floor(i / 3) * 0.05, -0.28 + Math.floor(i / 3) * 0.28); Rm.dyn.boxes.push(b); } }
  for (let i = 0; i < 4; i++) xCone(c, 2.4 + i * 0.3, 3.4, i % 2 ? 0xffc400 : 0xff7a00);
  xBoards('stock', c, Rm, BZ);
  Rm.wps = [[-2.4, -1.4], [2.0, -1.4], [2.0, 3.0], [-2.4, 3.0]]; person(c, -2.4, -1.4, { wps: Rm.wps, top: 0x15171b });
}
/* BTP */
function xScaffold(c, x, z, ry = 0) { const g = xg(c, x, z, ry), m = 0xc9ccd2; for (const sx of [-0.55, 0.55]) for (const sz of [-0.3, 0.3]) box(g, 0.05, 2.4, 0.05, m, sx, 0, sz, { r: 0, metalness: 0.6, roughness: 0.4 });
  for (const y of [0.5, 1.4, 2.3]) for (const sz of [-0.3, 0.3]) box(g, 1.1, 0.04, 0.04, m, 0, y, sz, { r: 0, metalness: 0.6 }); for (const y of [0.5, 1.4, 2.3]) for (const sx of [-0.55, 0.55]) box(g, 0.04, 0.04, 0.6, m, sx, y, 0, { r: 0, metalness: 0.6 });
  box(g, 1.2, 0.05, 0.62, 0xb08b5a, 0, 1.4, 0, { r: 0.01, roughness: 1 }); box(g, 0.5, 0.03, 0.3, 0xffffff, 0.3, 1.45, 0, { r: 0 }); return g; }
function xBucket(c, x, z, col) { cyl(c, 0.16, 0.14, 0.34, col, x, 0, z, 16, { roughness: 0.5 }); cyl(c, 0.165, 0.165, 0.04, 0xd9dde2, x, 0.3, z, 16, { metalness: 0.5 }); }
function xBrickPallet(c, x, z, n = 3, col = 0xc0583a) { const g = xg(c, x, z); box(g, 1.2, 0.1, 1.0, 0xb08b5a, 0, 0, 0, { roughness: 1 }); for (let l = 0; l < n; l++) for (let i = 0; i < 4; i++) box(g, 0.56, 0.2, 0.44, col, -0.29 + (i % 2) * 0.58, 0.1 + l * 0.2, -0.24 + Math.floor(i / 2) * 0.48, { r: 0.01, roughness: 0.95 }); return g; }
function xBtpWorksite(c, Rm, BZ) {
  box(c, 2.6, 0.06, 1.3, 0xf0f2f4, -1.8, 0.72, -0.4, { r: 0.02 }); for (const sx of [-1.2, 1.2]) for (const sz of [-0.5, 0.5]) box(c, 0.05, 0.72, 0.05, 0x3b4350, -1.8 + sx, 0, -0.4 + sz);
  box(c, 1.2, 0.01, 0.8, 0xe7f0fb, -2.2, 0.79, -0.4, { cast: false }); box(c, 0.9, 0.01, 0.7, 0xdbe8f4, -1.0, 0.79, -0.3, { cast: false, ry: 0.2 }); for (let i = 0; i < 3; i++) ball(c, 0.13, [0xffc400, 0xff7a00, 0xffffff][i], -2.9 + i * 0.4, 0.8, 0.1 + (i % 2) * 0.1, 1, 0.8, 1);
  for (const [x, z] of [[-2.6, 0.8], [-1.4, 0.8]]) chairAt(c, x, z, Math.PI, 0x2f4b66);
  xScaffold(c, 3.2, -3.0, 0); xScaffold(c, 4.3, -3.0, 0); xBrickPallet(c, 2.6, 1.0, 4); xBrickPallet(c, 4.0, 1.9, 3, 0xb8683f);
  for (let i = 0; i < 6; i++) sackB(c, -4.0 + (i % 2) * 0.52, 0.02 + Math.floor(i / 2) * 0.17, 1.8, 0.1 * i, 0xe3e0d8);
  for (const [x, z, col] of [[-3.6, 3.4, 0xffffff], [-3.3, 3.7, 0xd9382c], [-3.9, 3.8, 0xffc400], [-3.1, 3.3, 0x1f6feb]]) xBucket(c, x, z, col);
  xBoards('planning', c, Rm, BZ);
  const hp = (x, z, o) => { const w = person(c, x, z, Object.assign({ top: 0xff7a00, helmet: true }, o)); w.tech = true; return w; };
  hp(-1.8, 0.6, { face: Math.PI, stand: true });
  Rm.wps = [[0.4, 2.4], [3.0, 2.8], [1.4, -0.8], [-0.2, 3.6]]; hp(0.4, 2.4, { wps: Rm.wps });
  hp(3.8, -2.0, { face: 0, stand: true, top: 0xffc400 });
}
function xBtpDepot(c, Rm, BZ) {
  Rm.dyn.boxes = [];
  for (const x of [-2.9, 0.6]) { const g = xg(c, x, -4.1); for (const dx of [-1.5, 1.5]) box(g, 0.07, 2.1, 0.7, 0x2f4b66, dx, 0, 0, { metalness: 0.5 }); for (let l = 0; l < 3; l++) { const y = 0.12 + l * 0.7; box(g, 3.0, 0.06, 0.7, 0xff7a00, 0, y, 0, { r: 0.01, metalness: 0.3 }); for (let i = 0; i < 7; i++) { const col = [0xffffff, 0xd9382c, 0xffc400, 0x1f6feb, 0x3f8f4f][(i + l) % 5]; Rm.dyn.boxes.push(cyl(g, 0.16, 0.14, 0.34, col, -1.35 + i * 0.45, y + 0.03, -0.1 + (i % 2) * 0.2, 14, { roughness: 0.5 })); } } ao(g, 3.2, 1.0, 0, 0, 1.2); }
  xBrickPallet(c, -3.3, 1.2, 4); xBrickPallet(c, -3.3, 2.6, 3, 0xb8683f); xBrickPallet(c, -1.8, 2.0, 2, 0xcfc7b8);
  for (let l = 0; l < 4; l++) for (let i = 0; i < 3; i++) box(c, 2.4, 0.07, 0.22, [0xc79a63, 0xd8b384, 0xb98552][(l + i) % 3], 1.8, 0.1 + l * 0.08, 2.3 + i * 0.24, { r: 0.01, roughness: 0.9 });
  for (let i = 0; i < 6; i++) xh(c, 0.07, 2.4, [0xd9dde2, 0x3b6fa8][i % 2], 3.0 + (i % 3) * 0.17, 0.12 + Math.floor(i / 3) * 0.16, -1.4, 'x', { metalness: 0.5, roughness: 0.4, seg: 10 });
  for (let i = 0; i < 8; i++) sackB(c, 3.6 + (i % 2) * 0.52, 0.02 + Math.floor(i / 2) * 0.17, 1.4, 0.1 * i, 0xe3e0d8);
  xBoards('stock', c, Rm, BZ);
  const hp = (x, z, o) => { const w = person(c, x, z, Object.assign({ top: 0xff7a00, helmet: true }, o)); w.tech = true; return w; };
  Rm.wps = [[-1.2, -1.6], [2.0, -1.6], [2.0, 0.4], [-1.0, 0.4]]; hp(-1.2, -1.6, { wps: Rm.wps });
  hp(-2.6, 3.8, { face: Math.PI, stand: true, top: 0x2f4b66 });
}
/* dentaire */
function xDentalChair(c, x, z, ry = 0) {
  const g = xg(c, x, z, ry), col = 0x19b38a;
  box(g, 0.7, 0.1, 0.9, 0x2b2f36, 0, 0, 0, { r: 0.04 }); box(g, 0.1, 0.4, 0.1, 0xc9d1d8, 0, 0.1, 0, { r: 0.02, metalness: 0.9 });
  box(g, 0.56, 0.14, 0.62, col, 0, 0.5, 0.05, { r: 0.07, roughness: 0.5 }); const bk = box(g, 0.52, 0.8, 0.12, col, 0, 0.55, -0.36, { r: 0.07, roughness: 0.5 }); bk.rotation.x = -0.25; box(g, 0.28, 0.16, 0.1, col, 0, 1.3, -0.46, { r: 0.05 });
  box(g, 0.3, 0.06, 0.3, 0xc9d1d8, 0, 0.4, 0.55, { r: 0.02, metalness: 0.7 });
  const lamp = xg(g, 0.55, -0.1); box(lamp, 0.05, 1.8, 0.05, 0xc9d1d8, 0, 0, 0, { r: 0.01, metalness: 0.8 }); box(lamp, 0.05, 0.05, 0.9, 0xc9d1d8, 0, 1.75, 0.4, { r: 0.01, metalness: 0.8 }); cyl(lamp, 0.2, 0.17, 0.07, 0xf2f4f5, 0, 1.68, 0.85, 20, { roughness: 0.3 }); cyl(lamp, 0.15, 0.15, 0.01, mat(0xffffff, { emissive: 0xfff6d6, emissiveIntensity: 2.2 }), 0, 1.66, 0.85, 20, { cast: false });
  const tr = xg(g, -0.7, 0.2); box(tr, 0.45, 0.06, 0.4, 0xe8e8ee, 0, 0.82, 0, { r: 0.02 }); box(tr, 0.05, 0.82, 0.05, 0xc9d1d8, 0, 0, 0, { r: 0, metalness: 0.8 }); for (let i = 0; i < 4; i++) box(tr, 0.02, 0.02, 0.2, 0xc9d1d8, -0.12 + i * 0.08, 0.88, 0, { r: 0, metalness: 0.9 });
  const mn = xg(g, 0.0, -0.8); box(mn, 0.06, 1.3, 0.06, 0xc9d1d8, 0, 0, 0, { r: 0, metalness: 0.8 }); box(mn, 0.6, 0.4, 0.04, 0x15171b, 0, 1.2, 0.04, { r: 0.02 }); box(mn, 0.52, 0.32, 0.01, TH.main, 0, 1.24, 0.07, { cast: false, emissive: TH.glow, emissiveIntensity: 0.8 });
  ao(g, 2.0, 2.0, 0, 0, 1.2); return g;
}
function xGlassPanel(c, x, z, w, ry = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.9, 0.04), new THREE.MeshPhysicalMaterial({ color: 0xd6eef6, transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false })); m.position.set(x, 0.95, z); m.rotation.y = ry; c.add(m); box(c, w, 0.04, 0.06, 0xc9d1d8, x, 0, z, { r: 0, metalness: 0.7 }); }
function xDentalCare(c, Rm, BZ) {
  [-3.3, 0.0, 3.3].forEach((x, i) => { xDentalChair(c, x, -1.7, 0); person(c, x, -1.6, { face: 0, sit: true, top: [0xf2b6c8, 0x2f66d6, 0xffc400][i] }); const d = person(c, x - 0.3, -0.5, { face: Math.PI, stand: true, top: 0xe8f7f2 }); d.nick = ['Dr Muller', 'Dr Rossi', 'Dr Favre'][i]; });
  xGlassPanel(c, -1.65, -1.6, 3.6, Math.PI / 2); xGlassPanel(c, 1.65, -1.6, 3.6, Math.PI / 2);
  box(c, 1.6, 0.9, 0.5, 0xf2f4f5, 4.0, 0, 2.6, { r: 0.04 }); box(c, 1.7, 0.05, 0.6, 0x19b38a, 4.0, 0.9, 2.6, { r: 0.02 });
  plant(c, -4.2, 3.9, 1);
  xBoards('planning', c, Rm, BZ);
  Rm.wps = [[-2.0, 3.0], [2.4, 3.0], [2.4, 1.2], [-2.0, 1.2]]; person(c, -2.0, 3.0, { wps: Rm.wps, top: 0xe8f7f2 });
}
function xDentalSteri(c, Rm, BZ) {
  Rm.dyn.boxes = [];
  { const g = xg(c, -1.8, -4.1); box(g, 3.4, 0.9, 0.7, 0xf2f4f5, 0, 0, 0, { r: 0.04 }); box(g, 3.5, 0.05, 0.8, 0xd9dde2, 0, 0.9, 0, { r: 0.02, metalness: 0.6, roughness: 0.3 }); for (const sx of [-1.0, 0.0]) { cyl(g, 0.18, 0.15, 0.1, 0xe8ecef, sx, 0.9, 0.0, 18, { metalness: 0.6, roughness: 0.3 }); box(g, 0.03, 0.25, 0.03, 0xc9d1d8, sx, 0.95, -0.25, { r: 0, metalness: 0.9 }); }
    box(g, 0.7, 0.55, 0.55, 0xe8ecef, 1.2, 0.95, 0.0, { r: 0.05, metalness: 0.4, roughness: 0.3 }); box(g, 0.4, 0.3, 0.02, 0x15171b, 1.2, 1.05, 0.3, { r: 0.02 }); ao(g, 3.6, 0.9, 0, 0, 1.2); }
  for (const x of [1.9, 3.5]) { const g = xg(c, x, -4.1); box(g, 1.3, 2.0, 0.5, 0xf2f4f5, 0, 0, 0, { r: 0.04 }); for (let i = 0; i < 4; i++) box(g, 1.2, 0.46, 0.02, 0x19b38a, 0, 0.1 + i * 0.48, 0.26, { cast: false, roughness: 0.3 }); ao(g, 1.5, 0.8, 0, 0, 1.2); }
  for (let l = 0; l < 6; l++) Rm.dyn.boxes.push(box(c, 0.42, 0.22, 0.32, [0xffffff, 0x19b38a, 0xe8f7f2][l % 3], -3.6 + (l % 2) * 0.5, Math.floor(l / 2) * 0.25, 0.4, { r: 0.03 }));
  for (const [x, z] of [[-4.2, 1.4], [-4.2, 2.4], [-4.2, 3.4]]) box(c, 0.6, 1.0, 0.6, 0xf2f4f5, x, 0, z, { r: 0.04 });
  { const g = xg(c, 2.0, 2.0); box(g, 1.6, 0.9, 0.7, 0x19b38a, 0, 0, 0, { r: 0.04 }); box(g, 1.7, 0.05, 0.8, 0xf2f4f5, 0, 0.9, 0, { r: 0.02 }); for (let i = 0; i < 4; i++) box(g, 0.3, 0.12, 0.2, 0xe8f7f2, -0.5 + i * 0.35, 0.95, 0, { r: 0.03 }); }
  xBoards('stock', c, Rm, BZ);
  Rm.wps = [[-2.6, -1.8], [1.2, -1.8], [1.2, 1.4], [-2.6, 1.4]]; person(c, -2.6, -1.8, { wps: Rm.wps, top: 0xe8f7f2 });
}
function xDentalImaging(c, Rm, BZ) {
  { const g = xg(c, -3.3, 1.8, Math.PI / 2); box(g, 0.9, 0.12, 0.9, 0x2b2f36, 0, 0, 0, { r: 0.04 }); box(g, 0.14, 1.8, 0.14, 0xf2f4f5, -0.3, 0.1, 0, { r: 0.04 }); box(g, 0.14, 0.5, 0.6, 0xf2f4f5, 0.0, 1.4, 0.0, { r: 0.06 }); box(g, 0.4, 0.2, 0.1, 0x19b38a, -0.3, 1.0, 0.25, { r: 0.03 }); cyl(g, 0.3, 0.3, 0.06, 0xe8ecef, 0.3, 0.12, 0.0, 20); ao(g, 1.6, 1.6, 0, 0, 1.2); }
  { const g = xg(c, 3.3, 2.0); box(g, 1.8, 0.05, 0.9, 0xf0f2f4, 0, 0.72, 0, { r: 0.02 }); for (const sx of [-0.8, 0.8]) box(g, 0.05, 0.72, 0.8, 0x3b4350, sx, 0, 0); box(g, 0.5, 0.35, 0.03, 0x15171b, -0.4, 0.8, -0.2, { r: 0.02 }); box(g, 0.42, 0.26, 0.01, 0x9fd9ff, -0.4, 0.84, -0.18, { cast: false, emissive: 0x4fa8e0, emissiveIntensity: 0.9 }); chairAt(c, 3.3, 3.0, Math.PI, 0x19b38a); }
  xBoards('devis', c, Rm, BZ);
  person(c, 3.3, 2.9, { face: Math.PI, sit: true, top: 0xe8f7f2 }); person(c, -2.2, 1.8, { face: 1.57, stand: true, top: 0x2f66d6 });
  Rm.wps = [[-1.0, 3.9], [1.0, 0.4]]; person(c, -1.0, 3.9, { wps: Rm.wps, top: 0xf2b6c8 });
}

function xMountLift(s, lf, lc) { /* colonnes + portique fixes, chariot mobile (recoloré aux couleurs du garage) */
  const paint = (o, col, met, rough) => o.traverse((m) => { if (m.isMesh) { m.material = new THREE.MeshStandardMaterial({ color: col, metalness: met, roughness: rough }); m.castShadow = true; m.receiveShadow = true; } });
  const f = lf.clone(true), k = lc.clone(true); f.rotation.x = k.rotation.x = -Math.PI / 2; paint(f, 0xe5412a, 0.35, 0.45); paint(k, 0x2b3440, 0.6, 0.35);
  const kg = new THREE.Group(); kg.add(k); s.g.add(f); s.g.add(kg); s.kg = kg;
}
function xAnimLifts(slots) { /* le pont suit son mécanicien : monte quand il est à moins de 2,3 m, redescend quand il s'éloigne à plus de 3,1 m (5 s de course) ; la voiture suit */
  const LO = 0.25, HI = 1.75, T = 26;
  ANIMS.push((t, dt) => { for (const s of slots) { if (!s.kg) continue; let k;
    if (s.mech && s.mech.g) { const p = s.mech.g.position, d = Math.hypot(p.x - s.x, p.z - s.z); if (s.near === undefined) { s.near = false; s.e = 0; } if (d < 2.3) s.near = true; else if (d > 3.1) s.near = false; const step = Math.min(dt || 0.016, 0.1) / 5; s.e = s.near ? Math.min(1, s.e + step) : Math.max(0, s.e - step); k = s.e * s.e * (3 - 2 * s.e); }
    else { const u = (((t / T) + s.phase) % 1) * T, e = u < 5 ? u / 5 : u < 9 ? 1 : u < 14 ? 1 - (u - 9) / 5 : 0; k = e * e * (3 - 2 * e); }
    const h = LO + (HI - LO) * k; s.kg.position.y = h; if (s.car) s.car.position.y = h + 0.3; } });
}

/* =====================================================================
   DIORAMA GARAGE : l'extérieur raconte le métier (station, lavage, dépanneuse, enseigne, pneus)
   ===================================================================== */
function xCarAt(cars, i, x, z, ry, len = 4.2) { /* clone d'une voiture, mise à l'échelle réelle (longueur en m) */
  const src = cars[i % cars.length]; const cc = src.clone(true); const g = new THREE.Group(); g.add(cc); g.updateMatrixWorld(true);
  const sz = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()); cc.scale.multiplyScalar(len / Math.max(sz.x, sz.z, 0.01));
  g.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(g); g.userData.lift = -bb.min.y; g.position.set(x, 0.06 - bb.min.y, z); g.rotation.y = ry; scene.add(g); return g;
}
function xSignTex(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return ptex(cv); }
function xPylon(x, z, ry) {
  const g = xg(scene, x, z, ry); const T = SX.brand;
  box(g, 0.5, 5.8, 0.5, 0x3a444f, 0, 0, 0, { r: 0.03, roughness: 0.5, metalness: 0.4 });
  const tex = xSignTex(512, 768, (c, w, h) => {
    c.fillStyle = '#12161b'; c.fillRect(0, 0, w, h); c.fillStyle = '#e5412a'; c.fillRect(0, 0, w, 210);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 96px ' + FONT; c.fillText(T.name, w / 2, 100);
    c.font = '700 40px ' + FONT; c.letterSpacing = '8px'; c.fillText(T.sub, w / 2, 170); c.letterSpacing = '0px';
    const rows = [['Diesel', '1.79'], ['Sans-plomb 95', '1.74'], ['Sans-plomb 98', '1.89'], ['Électrique', '0.36']];
    rows.forEach(([a, b], i) => { const y = 270 + i * 86; c.fillStyle = '#1d242c'; c.fillRect(24, y - 34, w - 48, 70); c.fillStyle = '#d6dde4'; c.textAlign = 'left'; c.font = '600 36px ' + FONT; c.fillText(a, 44, y); c.fillStyle = '#ffd24a'; c.textAlign = 'right'; c.font = '800 48px ' + FONT; c.fillText(b, w - 44, y); });
    c.fillStyle = '#9bd4ff'; c.textAlign = 'center'; c.font = '700 40px ' + FONT; c.fillText('LAVAGE · PNEUS · FREINS', w / 2, 660); c.fillStyle = '#fff'; c.font = '600 32px ' + FONT; c.fillText('Ouvert 7j/7', w / 2, 715);
  });
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 3.15), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); p.position.set(0, 7.35, s * 0.18); if (s < 0) p.rotation.y = Math.PI; g.add(p); }
  box(g, 2.2, 3.25, 0.3, 0x1b2026, 0, 5.75, 0, { r: 0.04 }); /* caisson */
  return g;
}
function xPump(c, x, z, ry) {
  const g = xg(c, x, z, ry); box(g, 0.55, 1.5, 0.38, 0xf1f3f5, 0, 0, 0, { r: 0.05, roughness: 0.4 }); box(g, 0.58, 0.28, 0.4, 0xe5412a, 0, 1.22, 0, { r: 0.04 });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.2), new THREE.MeshBasicMaterial({ color: 0x9be8ff, toneMapped: false })); scr.position.set(0, 1.0, 0.2); g.add(scr);
  box(g, 0.12, 0.34, 0.1, 0x1b2026, 0.34, 0.7, 0.06, { r: 0.02 }); cyl(g, 0.02, 0.02, 0.34, 0x15171b, 0.36, 0.2, 0.1, 6);
  return g;
}
function xFuelCanopy(x, z) {
  const g = xg(scene, x, z, 0); const W = 9.6, D = 5.8, H = 4.6;
  box(g, W, 0.42, D, 0xf4f6f8, 0, H, 0, { r: 0.06, roughness: 0.5 }); box(g, W + 0.06, 0.26, D + 0.06, 0xe5412a, 0, H + 0.1, 0, { r: 0.03, cast: false });
  const lit = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.4, D - 0.4), new THREE.MeshBasicMaterial({ color: 0xfff4d8, toneMapped: false })); lit.rotation.x = Math.PI / 2; lit.position.y = H - 0.01; g.add(lit);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.36, H, 0.36, 0xdfe4e8, sx * (W / 2 - 0.9), 0, sz * (D / 2 - 0.5), { r: 0.04, roughness: 0.4 });
  for (const sx of [-1, 1]) { box(g, 0.7, 0.18, 3.4, 0x3a444f, sx * 2.35, 0, 0, { r: 0.04 }); xPump(g, sx * 2.35, -0.9, 0); xPump(g, sx * 2.35, 0.9, Math.PI); }
  return g;
}
function xCarWash(x, z) { /* tunnel de lavage : parois basses vitrées pour voir la voiture, brosses + rouleau + mousse animés */
  const g = xg(scene, x, z, 0); const L = 9.5, W = 4.6, H = 3.5;
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe3f7, transparent: true, opacity: 0.28, roughness: 0.1, metalness: 0.1, depthWrite: false });
  for (const s of [-1, 1]) { box(g, L, 0.7, 0.2, 0xdfe6ec, 0, 0, s * (W / 2 - 0.1), { r: 0.03 }); box(g, L, 1.5, 0.05, glass, 0, 0.7, s * (W / 2 - 0.1), { r: 0, cast: false }); }
  for (const px of [-L / 2 + 0.2, 0, L / 2 - 0.2]) for (const s of [-1, 1]) box(g, 0.28, H, 0.28, 0xdfe6ec, px, 0, s * (W / 2 - 0.14), { r: 0.03 });
  box(g, L + 0.4, 0.4, W + 0.3, 0x2b6cb0, 0, H, 0, { r: 0.05 }); box(g, L + 0.5, 0.18, W + 0.4, 0xffffff, 0, H + 0.4, 0, { r: 0.03, cast: false });
  const fas = xSignTex(1024, 128, (c, w, h) => { c.fillStyle = '#0d3b6e'; c.fillRect(0, 0, w, h); c.fillStyle = '#9bd4ff'; c.font = '800 80px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.letterSpacing = '12px'; c.fillText('LAVAGE AUTO', w / 2, h / 2 + 4); });
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.8, 0.8), new THREE.MeshBasicMaterial({ map: fas, toneMapped: false })); f.position.set(0, 2.85, s * (W / 2 + 0.02)); if (s < 0) f.rotation.y = Math.PI; g.add(f); }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.8), new THREE.MeshBasicMaterial({ map: fas, toneMapped: false }));
  sign.position.set(-L / 2 - 0.22, H + 0.2, 0); sign.rotation.y = -Math.PI / 2; g.add(sign);
  const stripe = xStripe(0x2b8be0, 0xffffff, 10, [1, 1]); const bm = new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.9 });
  const brushes = [];
  for (const [bx, bz] of [[-0.6, -1.3], [-0.6, 1.3], [2.0, -1.3], [2.0, 1.3]]) { const b = cyl(g, 0.34, 0.34, 2.3, bm, bx, 0.1, bz, 14, { cast: true }); brushes.push(b); }
  const roll = cyl(g, 0.3, 0.3, 3.0, bm, 1.0, 1.2, 0, 14); roll.rotation.x = Math.PI / 2; box(g, 0.2, 0.5, 3.4, 0x3a444f, 1.0, 2.95, 0, { r: 0.02 });
  const foamM = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, roughness: 0.5 }); const foam = [];
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), foamM); g.add(m); foam.push(m); }
  ANIMS.push((t) => { brushes.forEach((b, i) => { b.rotation.y = t * (i % 2 ? 6 : -6); }); roll.rotation.y = t * 5; foam.forEach((m, i) => { const u = (t * 0.45 + i / 14) % 1; m.position.set(-1.0 + ((i * 37) % 10) * 0.42, 0.5 + u * 1.7, ((i * 53) % 7 - 3) * 0.3); const k = 0.5 + u; m.scale.set(k, k, k); m.material.opacity = 0.8; m.visible = true; }); });
  return g;
}
function xTowTruck(x, z, ry, car, lift = 0.3) { /* dépanneuse plateau : modèle CAO (build123d, tools/cad/towtruck.py), plateau basculant + feux alternés */
  const g = xg(scene, x, z, ry);
  loadGLB(TOW).then((src) => {
    if (!src) { if (car) { car.position.set(0, 1.2, 0); g.add(car); } return; }
    const ry0 = g.rotation.y; g.rotation.y = 0; g.updateMatrixWorld(true);
    const m = src.clone(true); const s0 = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()); if (s0.z > s0.y) m.rotation.x = -Math.PI / 2; m.scale.setScalar(6.25 / s0.x); const holder = new THREE.Group(); holder.add(m); g.add(holder);
    holder.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(holder); holder.position.y = -bb.min.y; g.updateMatrixWorld(true);
    let bed = null; const beac = [], heads = []; m.traverse((o) => { if (o.name === 'bed') bed = o; if (o.name === 'beaconA' || o.name === 'beaconB') beac.push(o); if (o.name === 'headlight_l' || o.name === 'headlight_r') heads.push(o); });
    const lit = (o, hex, k) => o.traverse((q) => { if (q.isMesh) { q.material = q.material.clone(); q.material.emissive = new THREE.Color(hex); q.material.emissiveIntensity = k; q.material.userData.lit = true; q.castShadow = false; } });
    beac.forEach((o) => lit(o, 0xff8a00, 1)); heads.forEach((o) => lit(o, 0xfff2c0, 1.4));
    if (bed) {
      g.updateMatrixWorld(true); const bbd = new THREE.Box3().setFromObject(bed), loc = g.worldToLocal(new THREE.Vector3(bbd.min.x, bbd.min.y, 0));
      const piv = new THREE.Group(); const gb = new THREE.Box3().setFromObject(bed); const sz = gb.getSize(new THREE.Vector3()); piv.position.set(g.worldToLocal(new THREE.Vector3(bbd.min.x, 0, 0)).x, g.worldToLocal(new THREE.Vector3(0, bbd.min.y, 0)).y, 0); g.add(piv); piv.attach(bed);
      if (car) { car.position.set(sz.x / 2, 0.14 + lift, 0); car.rotation.y = Math.PI; piv.add(car); }
      ANIMS.push((t) => { const u = (t % 22) / 22, e = u < 0.15 ? u / 0.15 : u < 0.4 ? 1 : u < 0.55 ? 1 - (u - 0.4) / 0.15 : 0, k = e * e * (3 - 2 * e); piv.rotation.z = k * 0.2; });
    } else if (car) { car.position.set(-1, 1.3, 0); g.add(car); }
    g.rotation.y = ry0;
    ANIMS.push((t) => { const f = Math.sin(t * 7) > 0; beac.forEach((o, i) => o.traverse((q) => { if (q.isMesh) q.material.emissiveIntensity = (i % 2 ? f : !f) ? 2.6 : 0.1; })); });
  }).catch((e) => console.error('towtruck', String(e), e && e.stack));
  return g;
}
function xFloorArrow(x, z, ang, col = 0xf2f2ee) { /* flèche peinte au sol ; ang = direction de la pointe (0 = +z) */
  const sh = new THREE.Shape(); sh.moveTo(0.9, 0); sh.lineTo(0.1, 0.5); sh.lineTo(0.1, 0.18); sh.lineTo(-0.8, 0.18); sh.lineTo(-0.8, -0.18); sh.lineTo(0.1, -0.18); sh.lineTo(0.1, -0.5);
  const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: col, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.rotation.x = -Math.PI / 2; m.rotation.z = ang - Math.PI / 2; m.position.set(x, 0.07, z); scene.add(m); return m;
}
function xFloorText(x, z, txt, ry = 0, col = '#ffffff') {
  const tex = xSignTex(256, 96, (c, w, h) => { c.fillStyle = col; c.font = '800 62px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.letterSpacing = '6px'; c.fillText(txt, w / 2, h / 2 + 3); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.98), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.rotation.x = -Math.PI / 2; m.rotation.z = ry; m.position.set(x, 0.072, z); scene.add(m);
}
function xGarageEnv(PX, PZ, PW, PD) {
  const ax0 = PX + PW / 2 + 0.3, ax1 = 37.5, az0 = PZ - PD / 2 + 1.5, az1 = PZ + PD / 2 + 7;
  const cx = (ax0 + ax1) / 2, cz = (az0 + az1) / 2, w = ax1 - ax0, d = az1 - az0;
  const tex = TEX.asphaltPlain.clone(); tex.needsUpdate = true; tex.repeat.set(w / 9, d / 9);
  const asM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 });
  const ap = new THREE.Mesh(new THREE.PlaneGeometry(w, d), asM); ap.rotation.x = -Math.PI / 2; ap.position.set(cx, 0.057, cz); ap.receiveShadow = true; scene.add(ap);
  const inX = ax0 + 9.4, outX = ax0 + 3.4, zR = 20.4; /* voie d'entrée (axe de la baie) et voie de sortie, raccordées à la route */
  for (const lx of [inX, outX]) { const ln = az0 - zR + 0.2, tb = TEX.asphaltBranch.clone(); tb.needsUpdate = true; tb.repeat.set(1, ln / 9); const c = new THREE.Mesh(new THREE.PlaneGeometry(4.4, ln), new THREE.MeshStandardMaterial({ map: tb, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); c.rotation.x = -Math.PI / 2; c.position.set(lx, 0.066, (zR + az0) / 2 - 0.1); c.receiveShadow = true; scene.add(c); }
  const curbM = mat(0xdfe3e6, { roughness: 0.8 }), cw = (x0, x1) => ({ w: x1 - x0, x: (x0 + x1) / 2 });
  box(scene, w + 0.3, 0.16, 0.3, curbM, cx, 0, az1 + 0.15, { r: 0.04 }); box(scene, 0.3, 0.16, d, curbM, ax1 + 0.15, 0, cz, { r: 0.04 });
  { const g1 = cw(ax0, outX - 2.2), g2 = cw(outX + 2.2, inX - 2.2), g3 = cw(inX + 2.2, ax1); for (const g of [g1, g2, g3]) box(scene, g.w, 0.16, 0.3, curbM, g.x, 0, az0 - 0.15, { r: 0.04 }); }
  /* signalétique au sol : entrée (voie centrale) et sortie */
  xFloorArrow(inX, az0 + 1.2, 0); xFloorArrow(inX, az0 + 3.0, 0); xFloorText(inX + 1.0, az0 + 2.1, 'ENTRÉE', Math.PI / 2, '#ffffff');
  xFloorArrow(outX, az0 + 1.2, Math.PI); xFloorArrow(outX, az0 + 3.0, Math.PI); xFloorText(outX - 1.0, az0 + 2.1, 'SORTIE', Math.PI / 2, '#ffd24a');
  xPylon(ax1 - 2.4, az0 + 1.6, 0);
  xFuelCanopy(inX, az0 + 6.0);
  xCarWash(ax0 + 17.6, az1 - 3.4);
  for (let i = 0; i < 5; i++) xTyreStack(scene, ax0 + 0.9 + (i % 3) * 0.95, az1 - 1.6 + Math.floor(i / 3) * 0.9, 4 + (i % 2), 0x1c1f24);
  for (const [lx, lz] of [[ax0 + 0.8, az1 - 4.4], [ax1 - 1.0, az1 - 0.8]]) lamp(lx, lz, 0);
  /* sens de circulation du lavage : flèches dans le tunnel et avant l'entrée */
  const wx = ax0 + 17.6, wz = az1 - 3.4;
  for (const dx of [-5.6, -3.2, -0.8, 1.6, 4.0]) xFloorArrow(wx + dx, wz, Math.PI / 2, 0x9bd4ff);
  /* entrée et sortie du lavage : couloirs dégagés bordés de lignes blanches, ligne d'arrêt, textes au sol */
  { const wm = new THREE.MeshBasicMaterial({ color: 0xf2f2ee, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const wl = (w, d, x, z) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d), wm); q.rotation.x = -Math.PI / 2; q.position.set(x, 0.072, z); scene.add(q); };
    for (const dz of [-2.45, 2.45]) { wl(6.2, 0.14, wx - 5.0 - 3.1 - 0.4, wz + dz); wl(5.0, 0.14, wx + 7.5, wz + dz); }
    wl(0.18, 4.9, wx - 9.5, wz);
    xFloorText(wx - 6.8, wz, 'ENTRÉE', 0); xFloorText(wx + 8.3, wz, 'SORTIE', 0); }
  /* espace dépannage dédié : emplacement délimité, marquage jaune, panneau */
  { const bx = ax1 - 7.9, bz = az0 + 8.0, BW = 12.0, BD = 7.0;
    /* zone dépannage : tout le coin sud-est peint en jaune (forme en L), atelier de plein air : pont élévateur, servantes, pneus */
    const ymat = new THREE.MeshStandardMaterial({ color: 0xe3b400, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const blk = new THREE.MeshStandardMaterial({ color: 0x1d2128, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 });
    const fl = (w, d, x, z, m) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); q.rotation.x = -Math.PI / 2; q.position.set(x, 0.076, z); q.receiveShadow = true; scene.add(q); return q; };
    const X0 = ax1 - 11.9, X1 = ax1 - 0.1, Z0 = az0 + 4.2, Z1 = az0 + 11.7;
    fl(X1 - X0, Z1 - Z0, (X0 + X1) / 2, (Z0 + Z1) / 2, ymat);
    const bw = 0.14; /* liseré sombre */
    fl(X1 - X0, bw, (X0 + X1) / 2, Z0 + bw / 2, blk); fl(bw, Z1 - Z0, X0 + bw / 2, (Z0 + Z1) / 2, blk); fl(X1 - X0, bw, (X0 + X1) / 2, Z1 - bw / 2, blk); fl(bw, Z1 - Z0, X1 - bw / 2, (Z0 + Z1) / 2, blk);
    for (let k = 0; k < 7; k++) fl(0.5, 0.5, X0 + 1.0 + k * 1.0, Z0 + 0.55, blk).rotation.z = 0.78;
    xFloorText(X0 + 4.2, Z1 - 1.7, 'DÉPANNAGE', 0, '#1d2128');
    for (const [cx, cz, cr] of [[X0 + 0.7, Z0 + 0.9, 0], [X0 + 1.9, Z0 + 0.9, 0], [X1 - 0.8, Z0 + 0.9, 0]]) xCone(scene, cx, cz);
    xToolChest(scene, X1 - 4.0, Z0 + 0.95, Math.PI, 0xe5412a); xToolChest(scene, X1 - 2.4, Z0 + 0.95, Math.PI, 0x2b3440);
    xTyreStack(scene, X1 - 0.9, Z1 - 0.8, 5); xTyreStack(scene, X1 - 1.8, Z1 - 0.8, 4); xTyreStack(scene, X1 - 0.9, Z1 - 1.7, 4);
    xCart(scene, X0 + 0.9, Z0 + 1.4, 0); lamp(X1 - 0.5, Z1 + 0.4, 0);
    window.__gLift = { x: X1 - 2.0, z: (Z0 + Z1) / 2 + 0.2 };
        const tex = xSignTex(512, 220, (c, w, h) => { c.fillStyle = '#e5412a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '800 68px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.letterSpacing = '2px'; c.fillText('DÉPANNAGE', w / 2, 82); c.font = '700 54px ' + FONT; c.fillText('24h / 24', w / 2, 162); });
    const g = xg(scene, bx, bz - BD / 2 - 0.4, 0); cyl(g, 0.1, 0.1, 2.65, 0x3a444f, 0, 0, 0, 10); box(g, 1.4, 0.12, 0.12, 0x3a444f, 0, 2.6, 0, { r: 0.02 });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.55), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); sg.position.set(0, 3.4, 0.02); g.add(sg);
    const sg2 = sg.clone(); sg2.rotation.y = Math.PI; sg2.position.z = -0.02; g.add(sg2); }
  window.__gEnv = { ax0, ax1, az0, az1, inX, outX, zR };
}
function xGarageEnvCars() { /* appelé en fin de chargement (extraLate) : les voitures sont prêtes */
  const { ax0, ax1, az0, az1, inX, outX } = window.__gEnv || {}; if (ax0 === undefined) return;
  xCars().then((cars) => {
    if (!cars || !cars.length) return;
    const ts = xCarAt(cars, 5, 0, 0, 0, 3.5); scene.remove(ts); const lift = ts.userData.lift || 0.3;
    xTowTruck(ax1 - 7.9, az0 + 8.0, Math.PI, ts, lift);
    { const gl = window.__gLift; if (gl) { Promise.all([loadGLB(LIFT_F), loadGLB(LIFT_C)]).then(([lf, lc]) => { const Rm = {}; const sl = xLift(scene, gl.x, gl.z, true, Rm); const slot = Rm.cars[0]; if (lf && lc) xMountLift(slot, lf, lc);
      const car = xCarAt(cars, 4, gl.x, gl.z, Math.PI / 2, 4.2); slot.car = car; xAnimLifts([slot]); ANIMS.push(() => { if (slot.kg) car.position.y = slot.kg.position.y + (car.userData.lift || 0.3) + 0.2; }); }); } }
    for (let i = 0; i < 2; i++) xCarAt(cars, i * 2 + 1, ax0 + 5.6 + i * 4.9, az1 - 1.4, 0, 4.2);
    /* les voitures de la station sont de vraies voitures de la ville : elles circulent sur l'anneau (voie sud, vers l'est),
       tournent à droite dans la station, font le plein, ressortent par l'autre voie et se réinsèrent dans la circulation */
    const V0 = 3.8, LANE = 20.1, bayZ = az0 + 6.0, rowZ = az1 - 6.2, R = 1.8, zC = az0 - 0.6;
    const sAtX = (X) => { let best = 0, bd = 1e9; for (let q = 0; q < RING.len; q += 0.1) { const p = pathAt(RING, q, -1), d = Math.abs(p.x - X) + 3 * Math.abs(p.z - LANE); if (d < bd) { bd = d; best = q; } } return best; };
    const sIn = sAtX(inX - 2.5), sOut = sAtX(outX + 2.5), RL = RING.len;
    const v3 = (x, z) => new THREE.Vector3(x, 0, z); const path = new THREE.CurvePath();
    path.add(new THREE.QuadraticBezierCurve3(v3(inX - 2.5, LANE), v3(inX, LANE), v3(inX, zC)));
    path.add(new THREE.LineCurve3(v3(inX, zC), v3(inX, rowZ - R)));
    path.add(new THREE.QuadraticBezierCurve3(v3(inX, rowZ - R), v3(inX, rowZ), v3(inX - R, rowZ)));
    path.add(new THREE.LineCurve3(v3(inX - R, rowZ), v3(outX + R, rowZ)));
    path.add(new THREE.QuadraticBezierCurve3(v3(outX + R, rowZ), v3(outX, rowZ), v3(outX, rowZ - R)));
    path.add(new THREE.LineCurve3(v3(outX, rowZ - R), v3(outX, zC)));
    path.add(new THREE.QuadraticBezierCurve3(v3(outX, zC), v3(outX, LANE), v3(outX + 2.5, LANE)));
    const L2 = path.getLength(), stopS = path.curves[0].getLength() + (bayZ + 1.0 - zC), HOLD = 5.0, a1 = V0 * V0 / (2 * stopS), t1 = 2 * stopS / V0, a2 = 1.6, ta = V0 / a2, da = V0 * V0 / (2 * a2);
    const sAt = (u) => { if (u < t1) return V0 * u - a1 * u * u / 2; if (u < t1 + HOLD) return stopS; const v = u - t1 - HOLD; return v < ta ? stopS + a2 * v * v / 2 : stopS + da + V0 * (v - ta); };
    for (let i = 0; i < 2; i++) {
      const car = xCarAt(cars, i * 3 + 2, 0, 0, 0, 4.2), y0 = car.position.y; const st = { mode: 'ring', s: (sOut + RL * (0.5 * i + 0.1)) % RL, u: 0, armed: true, trav: 0, sx: null, sz: 0, sa: 0 }; (window.__gcars = window.__gcars || []).push({ car, st });
      ANIMS.push((t, dt) => {
        dt = Math.min(dt || 0.016, 0.05); let x, z, tx, tz;
        if (st.mode === 'ring') { let vv = V0; { const hx = Math.sin(pathAt(RING, st.s, -1).ang), hz = Math.cos(pathAt(RING, st.s, -1).ang), q = pathAt(RING, st.s, -1); for (const o of (window.__movers || [])) { const dx = o.g.position.x - q.x, dz = o.g.position.z - q.z, f = dx * hx + dz * hz, l = Math.abs(dx * hz - dz * hx); if (f > 0.5 && f < 7.5 && l < 1.6) vv = Math.min(vv, Math.max(0, (f - 4.6) * 1.6)); } } const step = vv * dt, prev = st.s; st.s = (st.s + step) % RL; const p = pathAt(RING, st.s, -1); x = p.x; z = p.z; tx = Math.sin(p.ang); tz = Math.cos(p.ang);
          if (st.armed && ((sIn - prev + RL) % RL) <= step) { st.mode = 'st'; st.u = 0; } else if (!st.armed) { st.trav += step; if (st.trav > RL * 0.5) st.armed = true; } }
        else { st.u += dt; const sd = sAt(st.u); if (sd >= L2 - 0.02) { st.mode = 'ring'; st.s = sOut; st.armed = false; st.trav = 0; const p = pathAt(RING, st.s, -1); x = p.x; z = p.z; tx = Math.sin(p.ang); tz = Math.cos(p.ang); }
          else { const k = Math.max(0, sd) / L2, p = path.getPointAt(k), tg = path.getTangentAt(k); x = p.x; z = p.z; tx = tg.x; tz = tg.z; } }
        const ang = Math.atan2(tz, -tx);
        if (st.sx === null) { st.sx = x; st.sz = z; st.sa = ang; } else { const kp = 1 - Math.exp(-dt * 14), ka = 1 - Math.exp(-dt * 8); st.sx += (x - st.sx) * kp; st.sz += (z - st.sz) * kp; let d = ang - st.sa; d = Math.atan2(Math.sin(d), Math.cos(d)); st.sa += d * ka; }
        car.position.set(st.sx, y0, st.sz); car.rotation.y = st.sa; });
    }
  }).catch((e) => console.error('garage env', String(e)));
}
