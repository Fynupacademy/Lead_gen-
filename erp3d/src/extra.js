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
  return null;
}
function extraFloors() { /* appelé juste après la définition de FLOORS */
  const k = SX.extra, set = (id, kind) => { const f = xFloor(kind); if (f) FLOORS[id] = f; };
  if (k === 'garage') { set('planning', 'concrete'); set('stock', 'concrete'); set('ventes', 'oak'); }
  if (k === 'fitness') { set('planning', 'rubber'); set('devis', 'parquet'); set('stock', 'oak'); set('ventes', 'oak'); }
  if (k === 'logistique') { set('planning', 'concrete'); set('stock', 'concrete'); }
  if (k === 'stores') { set('planning', 'concrete'); set('stock', 'concrete'); set('ventes', 'oak'); }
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
function xLift(c, x, z, up, Rm) { /* pont à 4 colonnes : rails à hauteur variable ; place la voiture (chargée plus tard) */
  const g = xg(c, x, z), rail = 0x2b3440, y = up ? 1.05 : 0.2;
  for (const sx of [-1.3, 1.3]) for (const sz of [-2.1, 2.1]) box(g, 0.18, 2.1, 0.18, 0xe5412a, sx, 0, sz, { r: 0.02, roughness: 0.4, metalness: 0.3 });
  for (const sx of [-1.3, 1.3]) box(g, 0.14, 0.12, 4.4, 0xe5412a, sx, 2.0, 0, { r: 0.02, roughness: 0.4, metalness: 0.3 });
  box(g, 2.6, 0.12, 0.14, 0xe5412a, 0, 2.0, -2.1, { r: 0.02 });
  for (const sx of [-0.62, 0.62]) { box(g, 0.5, 0.1, 4.2, rail, sx, y, 0, { r: 0.02, roughness: 0.35, metalness: 0.6 }); }
  box(g, 1.7, 0.06, 0.3, 0x4a525c, 0, y + 0.02, 1.9, { r: 0.01 });
  ao(g, 3.0, 4.6, 0, 0, 1.3);
  Rm.cars = Rm.cars || []; Rm.cars.push({ x, z, y: y + 0.1, ry: Math.PI / 2 }); return g;
}
function xGarageStock(c, Rm, BZ) {
  Rm.dyn.boxes = [];
  const shelf = (x, z, w) => {
    const g = xg(c, x, z);
    for (const dx of [-w / 2, w / 2]) box(g, 0.07, 2.2, 0.55, 0x2b3440, dx, 0, 0, { metalness: 0.5, roughness: 0.4 });
    for (let l = 0; l < 4; l++) { const y = 0.12 + l * 0.6; box(g, w, 0.05, 0.55, 0xe5412a, 0, y, 0, { r: 0.01, metalness: 0.4, roughness: 0.4 });
      for (let i = 0; i < 5; i++) { const col = [0xf2f4f5, 0xffc400, 0x2b6cb0, 0xe9eef2, 0x20242a][(l + i) % 5]; Rm.dyn.boxes.push(box(g, 0.42, 0.36, 0.42, col, -w / 2 + 0.38 + i * ((w - 0.6) / 4.2), y + 0.05, 0, { r: 0.03, roughness: 0.6 })); } }
    ao(g, w + 0.2, 0.9, 0, 0, 1.2);
  };
  shelf(-2.9, -4.1, 3.0); shelf(0.6, -4.1, 2.6);
  xTyreRack(c, -3.3, 1.0, 2.4, 3); xTyreRack(c, -3.3, 2.6, 2.4, 3);
  xTyreStack(c, 0.4, 2.8, 5); xTyreStack(c, 1.2, 3.3, 4); xTyreStack(c, 0.1, 3.7, 3);
  for (const [x, z, col] of [[3.8, 1.2, 0x1f6feb], [4.35, 1.8, 0xe5412a], [3.6, 2.2, 0x20242a]]) { cyl(c, 0.3, 0.3, 0.88, col, x, 0, z, 18, { roughness: 0.5, metalness: 0.3 }); for (const yy of [0.2, 0.7]) cyl(c, 0.31, 0.31, 0.04, 0x1a1d21, x, yy, z, 18); }
  for (let i = 0; i < 3; i++) box(c, 0.7, 0.38, 0.45, 0x20242a, 2.6 + i * 0.05, i * 0.38, -1.2, { r: 0.03 });
  box(c, 1.6, 0.9, 0.7, 0x2b3440, 3.7, 0, -2.2, { r: 0.03, roughness: 0.4, metalness: 0.4 }); box(c, 1.7, 0.05, 0.78, 0xe5412a, 3.7, 0.9, -2.2, { r: 0.02 });
  xCart(c, 1.6, 0.6, 0.3); xCart(c, -0.4, 1.4, -0.4);
  xBoards('stock', c, Rm, BZ);
  Rm.wps = [[-1.6, -1.4], [2.2, -1.4], [2.2, 0.9], [-1.0, 0.9]]; { const w = person(c, -1.6, -1.4, { wps: Rm.wps, top: 0x2d3a4a }); w.tech = true; }
}
function xGarageWorkshop(c, Rm, BZ) {
  xLift(c, -2.5, 0.2, true, Rm); xLift(c, 2.5, 0.2, false, Rm);
  xToolChest(c, -4.0, -3.9, 0); xToolChest(c, 4.0, -3.9, 0, 0x2b3440);
  { const g = xg(c, -3.9, 3.7, Math.PI / 2); xh(g, 0.42, 0.28, 0x2b3440, 0, 0.45, 0, 'y'); box(g, 0.8, 0.9, 0.6, 0xe5412a, 0, 0, -0.1, { r: 0.04, metalness: 0.3 }); xh(g, 0.3, 0.18, 0x1c1f24, 0, 1.02, 0.28, 'z'); }
  xTyreStack(c, 3.8, 3.7, 4); xTyreStack(c, 4.45, 3.2, 3);
  { const g = xg(c, 0, 3.8); box(g, 1.8, 0.9, 0.55, 0x39424e, 0, 0, 0, { r: 0.03, roughness: 0.4, metalness: 0.5 }); box(g, 1.9, 0.05, 0.6, 0xd9dde2, 0, 0.9, 0, { r: 0.01, metalness: 0.7, roughness: 0.3 }); for (let i = 0; i < 5; i++) box(g, 0.1, 0.1, 0.1, 0xffc400, -0.7 + i * 0.35, 0.95, 0, { r: 0.01 }); }
  { const o = xg(c, 0, -1.5); cyl(o, 0.22, 0.22, 0.55, 0xffc400, 0, 0, 0, 16, { roughness: 0.4 }); cyl(o, 0.2, 0.2, 0.04, 0x1a1d21, 0, 0.55, 0, 16); }
  xBoards('planning', c, Rm, BZ);
  Rm.wps = [[-4.0, -2.6], [-1.5, 2.9], [1.5, 2.9], [4.0, -2.6], [0, -1.0]]; { const w = person(c, -4.0, -2.6, { wps: Rm.wps, top: 0x2d3a4a }); w.tech = true; }
  { const w = person(c, -0.6, -0.8, { face: 0, stand: true, top: 0x2d3a4a }); w.tech = true; }
  { const w = person(c, 4.1, -2.2, { wps: [[4.1, -2.2], [4.1, 2.8], [1.0, 3.0]], top: 0xe5412a }); w.tech = true; }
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
  { const w = person(c, -0.8, -0.2, { face: Math.PI, stand: true, top: 0xd9693a }); w.tech = true; }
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
  return false;
}
function extraDress(id, c, Rm) { /* éléments ajoutés aux salles génériques (accueil, devis, bureaux) */
  const k = SX.extra;
  if (k === 'stores' && id === 'ventes') xStoresShowroom(c);
  if (k === 'stores' && id === 'devis') xStoresDevis(c);
  if (k === 'garage' && id === 'ventes') { xTyreRackLite(c); }
  if (k === 'logistique' && id === 'devis') { xConveyor(c, 4.2, -0.6, 3.0, Rm); for (let i = 0; i < 2; i++) xPalletLoad(c, 3.6 + i * 0.0, 2.6 + i * 1.3, 2, 0xc79a63, 0, true, null); }
  if (k === 'logistique' && id === 'ventes') { for (const x of [-1.6, 1.6]) { box(c, 0.9, 0.5, 0.05, 0x1a1d21, x, 1.0, -4.62, { cast: false }); } }
}
function xTyreRackLite(c) { /* accueil garage : pile de pneus et étagère d'huiles en vitrine */
  xTyreStack(c, -2.3, 3.4, 4); xTyreStack(c, -1.55, 3.7, 3);
  const g = xg(c, 2.4, 3.6); for (const dx of [-0.8, 0.8]) box(g, 0.05, 1.5, 0.4, 0x2b2f36, dx, 0, 0, { metalness: 0.5 }); for (let l = 0; l < 3; l++) { box(g, 1.7, 0.04, 0.4, 0xe5412a, 0, 0.2 + l * 0.5, 0, { r: 0.0 }); for (let i = 0; i < 5; i++) box(g, 0.24, 0.3, 0.16, [0xffc400, 0xf2f4f5, 0xe5412a, 0x1f6feb, 0x20242a][(i + l) % 5], -0.7 + i * 0.35, 0.24 + l * 0.5, 0, { r: 0.03 }); }
}
function extraLate(A, put, room) { /* voitures sur les ponts, chariot élévateur */
  if (SX.extra === 'garage' && rooms.planning && rooms.planning.cars) {
    xCars().then((cars) => { if (!cars || !cars.length) return; rooms.planning.cars.forEach((s, i) => { const src = cars[(i * 3 + 1) % cars.length]; const cc = src.clone(true); const L = (src.userData.len || 3.7); const g = new THREE.Group(); const sc = 4.0 / L; cc.scale.multiplyScalar(sc); g.add(cc); g.position.set(s.x, s.y, s.z); g.rotation.y = s.ry; rooms.planning.c.add(g); }); });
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
