/* ============================== MOTEUR 3D ============================== */
const QP = new URLSearchParams(location.search);
const FORCE_HIGH = QP.get('q') === 'high' || QP.get('q') === 'ultra';
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
const _gl = renderer.getContext(), _dbg = _gl.getExtension('WEBGL_debug_renderer_info');
const GPU_NAME = _dbg ? String(_gl.getParameter(_dbg.UNMASKED_RENDERER_WEBGL)) : '';
const LITE = !FORCE_HIGH && (QP.get('q') === 'low' || /Intel|UHD|Iris|HD Graphics|Mali|Adreno|PowerVR|SwiftShader/i.test(GPU_NAME));
window.__LITE = LITE; window.__GPU = GPU_NAME;
renderer.shadowMap.type = LITE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.86;

const scene = new THREE.Scene();
/* ciel en dégradé + brume d'horizon */
(function sky() {
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 512;
  const g = cv.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#8fc3e3'); gr.addColorStop(0.45, '#cde5ef'); gr.addColorStop(0.8, '#f1e8d6'); gr.addColorStop(1, '#f5ead6');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 512);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
})();
scene.fog = new THREE.Fog(0xeee3d0, 150, 340);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.5;

const camera = new THREE.PerspectiveCamera(28, 1, 1, 700);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.maxPolarAngle = 1.32; controls.minPolarAngle = 0.3; controls.screenSpacePanning = false;

scene.add(new THREE.HemisphereLight(0xdcecff, 0xc9b99f, 0.55));
const sun = new THREE.DirectionalLight(0xfff0d4, 2.3);
sun.position.set(46, 78, 36);
sun.castShadow = true;
sun.shadow.mapSize.set(QP.get('q') === 'ultra' ? 4096 : LITE ? 1536 : 2048, QP.get('q') === 'ultra' ? 4096 : LITE ? 1536 : 2048); /* ombres plus nettes (la résolution adaptative protège la fluidité) */
Object.assign(sun.shadow.camera, { left: -72, right: 72, top: 72, bottom: -72, near: 10, far: 240 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3.5;
scene.add(sun);

/* post-traitement : MSAA + bloom léger (écrans, lampes) */
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: QP.get('q') === 'low' ? 0 : 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
/* occlusion ambiante (GTAO) : ancre meubles, personnages et voitures au sol. Verre et sprites exclus de la passe. */
let gtao = null;
if (!LITE) {
  gtao = new GTAOPass(scene, camera, innerWidth, innerHeight);
  gtao.output = GTAOPass.OUTPUT.Default; gtao.blendIntensity = 0.85;
  gtao.updateGtaoMaterial({ radius: 0.7, distanceExponent: 1.6, thickness: 1.5, scale: 1.1, samples: 12, distanceFallOff: 1.2, screenSpaceRadius: false });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
  gtao.overrideVisibility = function () { const c = this._visibilityCache; this.scene.traverse((o) => { c.set(o, o.visible); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; if (o.isPoints || o.isLine || o.isSprite || ms.some((m) => m.transparent || m.depthWrite === false)) o.visible = false; }); };
  composer.addPass(gtao);
}
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.28, 0.5, 1.1);
composer.addPass(bloom);
/* finition colorimétrique : vignette douce + saturation légère (espace linéaire, avant OutputPass) */
composer.addPass(new ShaderPass({
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); float l = dot(c.rgb, vec3(0.2126,0.7152,0.0722)); c.rgb = mix(vec3(l), c.rgb, 1.16); c.rgb = (c.rgb - 0.18) * 1.06 + 0.18; vec2 q = vUv - 0.5; float v = smoothstep(0.85, 0.2, length(q * vec2(1.0, 0.9))); c.rgb *= mix(0.8, 1.0, v); gl_FragColor = c; }',
}));
composer.addPass(new OutputPass());

/* ---- aides ---- */
let _seed = 11; const R = () => ((_seed = (_seed * 16807) % 2147483647) / 2147483647);
const rpick = (a) => a[(R() * a.length) | 0];
const matCache = new Map();
function mat(color, o = {}) {
  const k = [color, o.roughness ?? 0.7, o.metalness ?? 0, o.emissive ?? '', o.emissiveIntensity ?? 0, o.flat ? 1 : 0].join('|');
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.7, metalness: o.metalness ?? 0, emissive: o.emissive ?? 0x000000, emissiveIntensity: o.emissiveIntensity ?? 0, flatShading: !!o.flat }));
  return matCache.get(k);
}
const geoCache = new Map();
function bgeo(w, h, d, r) {
  const k = w + ',' + h + ',' + d + ',' + r; let g = geoCache.get(k);
  if (!g) { g = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)) : new THREE.BoxGeometry(w, h, d); geoCache.set(k, g); }
  return g;
}
function box(parent, w, h, d, color, x, y, z, o = {}) {
  const rad = o.r !== undefined ? o.r : (h > 0.22 && w > 0.22 && d > 0.22 ? 0.07 : 0);
  const m = new THREE.Mesh(bgeo(w, h, d, rad), color && color.isMaterial ? color : mat(color, o));
  m.position.set(x, y + h / 2, z);
  if (o.ry) m.rotation.y = o.ry;
  m.castShadow = o.cast !== false; m.receiveShadow = true;
  parent.add(m); return m;
}
function cyl(parent, rt_, rb, h, color, x, y, z, seg = 16, o = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt_, rb, h, seg), color && color.isMaterial ? color : mat(color, o));
  m.position.set(x, y + h / 2, z); m.castShadow = o.cast !== false; m.receiveShadow = true; parent.add(m); return m;
}
function ball(parent, r, color, x, y, z, sx = 1, sy = 1, sz = 1, o = {}) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), color && color.isMaterial ? color : mat(color, o));
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function rr(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function txt(ctx, s, x, y, size, color = '#1f2a37', weight = 600, align = 'left') {
  ctx.font = `${weight} ${size}px ${FONT}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}

/* ---- textures procédurales ---- */
function ctex(w, h, fn, rep = [1, 1]) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  fn(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function blotch(g, s, n, rgb, a, r0, r1) {
  for (let i = 0; i < n; i++) { const x = R() * s, y = R() * s, r = r0 + R() * (r1 - r0); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
}
function specks(g, s, n, rgb, a0, a1, sz = 2) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rgb},${a0 + R() * (a1 - a0)})`; g.fillRect(R() * s, R() * s, sz, sz); } }
/* enrobé réaliste : gris anthracite, grain fin, traces de roues, rapiéçages, lignes blanches usées */
function drawAsphalt(g, w, kind) {
  g.fillStyle = '#3d4045'; g.fillRect(0, 0, w, w);
  blotch(g, w, 70, '70,74,80', 0.05, 30, 110);           // zones plus claires
  blotch(g, w, 60, '24,26,30', 0.06, 30, 120);            // zones plus sombres
  // traces de roues : bandes lissées plus sombres le long de chaque voie
  const tracks = kind === 'ring' ? [0.26, 0.74] : kind === 'branch' ? [0.25, 0.75] : [];
  for (const c of tracks) for (const o of [-0.085, 0.085]) { const x = (c + o) * w, gr = g.createLinearGradient(x - w * 0.05, 0, x + w * 0.05, 0); gr.addColorStop(0, 'rgba(18,20,24,0)'); gr.addColorStop(0.5, 'rgba(18,20,24,0.26)'); gr.addColorStop(1, 'rgba(18,20,24,0)'); g.fillStyle = gr; g.fillRect(x - w * 0.05, 0, w * 0.1, w); }
  // grain de granulat
  specks(g, w, 14000, '16,18,22', 0.2, 0.5, 1); specks(g, w, 7000, '150,154,160', 0.08, 0.2, 1); specks(g, w, 900, '190,194,198', 0.08, 0.22, 2); specks(g, w, 1800, '10,12,14', 0.2, 0.5, 2);
  // fissures fines
  g.lineCap = 'round'; for (let n = 0; n < 5; n++) { let x = R() * w, y = R() * w; g.strokeStyle = 'rgba(14,16,18,0.45)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (R() - 0.5) * 26; y += 10 + R() * 18; g.lineTo(x, y); } g.stroke(); }
  // lignes blanches (usées par endroits)
  const line = (x, y0, len, lw) => { g.fillStyle = 'rgba(244,244,238,0.92)'; g.fillRect(x - lw / 2, y0, lw, len); for (let n = 0; n < len * 0.9; n++) { g.fillStyle = `rgba(61,64,69,${0.25 + R() * 0.5})`; g.fillRect(x - lw / 2 + R() * lw, y0 + R() * len, 1 + R() * 2, 1 + R() * 2); } };
  if (kind === 'ring') { line(w * 0.045, 0, w, 7); line(w * 0.955, 0, w, 7); line(w / 2, 34, w * 0.36, 7); line(w / 2, w * 0.62, w * 0.3, 7); }
  if (kind === 'branch') { line(w / 2, 34, w * 0.36, 7); line(w / 2, w * 0.62, w * 0.3, 7); }
}
const TEX = {
  grass: ctex(512, 512, (g, w) => { g.fillStyle = '#9bbd78'; g.fillRect(0, 0, w, w); blotch(g, w, 240, '110,155,88', 0.35, 16, 56); blotch(g, w, 160, '184,208,134', 0.3, 16, 50); specks(g, w, 6000, '84,128,66', 0.1, 0.3); specks(g, w, 3000, '208,226,160', 0.1, 0.25); }, [44, 44]),
  paving: (rx, ry) => ctex(512, 512, (g, w) => { g.fillStyle = '#dcd6ca'; g.fillRect(0, 0, w, w); blotch(g, w, 60, '170,160,145', 0.12, 20, 60); g.strokeStyle = 'rgba(120,112,100,.35)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, w); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); } specks(g, w, 2500, '90,84,76', 0.05, 0.14); }, [rx, ry]),
  asphalt: ctex(512, 512, (g, w) => { drawAsphalt(g, w, 'ring'); }),
  asphaltBranch: ctex(512, 512, (g, w) => { drawAsphalt(g, w, 'branch'); }),
  asphaltPlain: ctex(512, 512, (g, w) => { drawAsphalt(g, w, 'plain'); }),
  parquet: (rx, ry) => ctex(512, 512, (g, w) => { for (let y = 0; y < w; y += 32) { let x = -R() * 200; while (x < w) { const l = 140 + R() * 120; g.fillStyle = `hsl(${26 + R() * 6},${38 + R() * 10}%,${50 + R() * 12}%)`; g.fillRect(x, y, l, 32); g.strokeStyle = 'rgba(60,36,18,.55)'; g.lineWidth = 2; g.strokeRect(x, y, l, 32); for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(90,56,28,.12)'; g.fillRect(x + R() * l, y + R() * 28, 30 + R() * 50, 1.5); } x += l; } } }, [rx, ry]),
  carpet: (hex, rx, ry) => ctex(256, 256, (g, w) => { g.fillStyle = hex; g.fillRect(0, 0, w, w); specks(g, w, 9000, '255,255,255', 0.04, 0.14); specks(g, w, 9000, '0,0,0', 0.04, 0.12); }, [rx, ry]),
  tile: (rx, ry) => ctex(512, 512, (g, w) => { g.fillStyle = '#e8ebee'; g.fillRect(0, 0, w, w); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = `rgba(${200 + R() * 40},${205 + R() * 40},${210 + R() * 40},.35)`; g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); } g.strokeStyle = '#c4cbd2'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, w); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); } }, [rx, ry]),
  concrete: (rx, ry) => ctex(512, 512, (g, w) => { g.fillStyle = '#bfc2c3'; g.fillRect(0, 0, w, w); blotch(g, w, 120, '120,124,128', 0.18, 20, 70); blotch(g, w, 80, '230,232,232', 0.2, 20, 60); specks(g, w, 5000, '70,74,78', 0.08, 0.22); g.strokeStyle = 'rgba(90,94,98,.35)'; g.lineWidth = 2; g.strokeRect(0, 0, w, w); }, [rx, ry]),
  wood: ctex(256, 256, (g, w) => { g.fillStyle = '#c9a27a'; g.fillRect(0, 0, w, w); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '120,80,40' : '230,200,160'},${0.08 + R() * 0.14})`; g.fillRect(R() * w, 0, 1 + R() * 3, w); } }),
};
const ptex = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/* écrans d'ordinateur (mini interface) */
const SCR_CV = [];
function drawScr(g, v, t) {
  const W = 256, H = 150; g.fillStyle = '#16212c'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#12aec6'; g.fillRect(0, 0, W, 16); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(8, 6, 40, 4); for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(W - 12 - i * 11, 8, 3, 0, 6.3); g.fill(); }
  g.fillStyle = '#243444'; g.fillRect(10, 26, 70, 114);
  const act = Math.floor(t * 0.9 + v * 2) % 6;
  for (let i = 0; i < 6; i++) { if (i === act) { g.fillStyle = 'rgba(47,208,230,.28)'; g.fillRect(12, 31 + i * 17, 66, 13); } g.fillStyle = i === act ? 'rgba(235,245,250,.95)' : 'rgba(200,215,230,.5)'; g.fillRect(16, 34 + i * 17, 36 + ((i * 7 + v * 5) % 18), 6); }
  rr(g, 90, 26, 156, 48, 4, '#203040');
  g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(94, 26 + i * 12); g.lineTo(242, 26 + i * 12); g.stroke(); }
  g.strokeStyle = '#2fd0e6'; g.lineWidth = 2.5; g.beginPath();
  for (let x = 96, k = 0; x <= 240; x += 6, k++) { const u = x * 0.07 + t * 1.6 + v * 2; const y = 50 - (Math.sin(u) * 9 + Math.sin(u * 2.3 + 1) * 4.5 + Math.sin(x * 0.02 + t * 0.4) * 3); if (k) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
  const hx = 96 + ((t * 38 + v * 40) % 144); g.fillStyle = '#fff'; g.beginPath(); g.arc(hx, 50 - (Math.sin(hx * 0.07 + t * 1.6 + v * 2) * 9 + Math.sin((hx * 0.07 + t * 1.6 + v * 2) * 2.3 + 1) * 4.5 + Math.sin(hx * 0.02 + t * 0.4) * 3), 3, 0, 6.3); g.fill();
  for (let i = 0; i < 6; i++) { const hh = 14 + (Math.sin(t * 1.7 + i * 1.3 + v * 2) * 0.5 + 0.5) * 42; g.fillStyle = ['#2fbf71', '#f5a524', '#12aec6'][(i + v) % 3]; g.fillRect(96 + i * 26, 138 - hh, 18, hh); }
  const val = 41200 + Math.floor(Math.sin(t * 0.7 + v) * 300 + t * 6) % 900; g.fillStyle = '#e8f4f8'; g.font = '700 11px sans-serif'; g.fillText(val.toLocaleString('fr-CH').replace(/\u202f|\u00a0/g, "'") , 96, 36);
  g.fillStyle = (Math.sin(t * 5) > 0) ? '#2fbf71' : 'rgba(47,191,113,.3)'; g.beginPath(); g.arc(236, 34, 3, 0, 6.3); g.fill();
}
const SCREEN_MATS = [0, 1, 2].map((v) => {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 150; const g = cv.getContext('2d'); drawScr(g, v, 0);
  const tex = ptex(cv); SCR_CV.push({ g, v, tex });
  return new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
});
let _scrT = 0;
function roomOf(o) { while (o) { if (o.userData && o.userData.pick && o.userData.pick.type === 'room') return o.userData.pick.id; o = o.parent; } return null; }
function screenTick(t) { if (mode !== 'int' || !sel || sel.type !== 'room' || t - _scrT < 0.14) return; _scrT = t; for (const c of SCR_CV) { drawScr(c.g, c.v, t); c.tex.needsUpdate = true; } }
/* ombres de contact (faux occlusion ambiante) */
const AO_TEX = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(20,16,10,.62)'); gr.addColorStop(0.6, 'rgba(20,16,10,.34)'); gr.addColorStop(1, 'rgba(20,16,10,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })();
const AO_MAT = new THREE.MeshBasicMaterial({ map: AO_TEX, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
function ao(parent, w, d, x, z, k = 1.35, y = 0.012) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * k, d * k), AO_MAT);
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1; parent.add(m); return m;
}

/* ---- logo (emplacement : fichier PNG intégré au build si fourni) ---- */
const LOGO = { img: null, ready: false, subs: [] };
if (SX.brand) { const bl = $('#brand'); if (bl) bl.innerHTML = '<b>' + SX.brand.name + '</b>' + (SX.brand.sub ? '<span>' + SX.brand.sub + '</span>' : ''); }
if (window.__LOGO && !SX.brand) { const bl = $('#brand'); if (bl) { bl.classList.add('logo'); bl.innerHTML = '<img alt="FynUp Consulting" src="' + window.__LOGO + '">'; } const im = new Image(); im.onload = () => { LOGO.img = im; LOGO.ready = true; LOGO.subs.forEach((f) => f()); }; im.src = window.__LOGO; }
function wordmark(ctx, cx, cy, size, dark = true, wMax = 0) {
  /* version texte provisoire, remplacée par le vrai logo dès qu'il est fourni */
  if (SX.brand) { ctx.save(); ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.font = `800 ${size * 0.8}px ${FONT}`; if (wMax) { const t0 = ctx.measureText(SX.brand.name).width + (SX.bolt ? size * 0.9 : 0), lim = wMax * 0.88; if (t0 > lim) { size *= lim / t0; ctx.font = `800 ${size * 0.8}px ${FONT}`; } } if (SX.bolt) { const tw = ctx.measureText(SX.brand.name).width, bh = size * 0.95, bx = cx - tw / 2 - bh * 0.35, by = cy - (SX.brand.sub ? size * 0.1 : 0); ctx.fillStyle = dark ? TH.bolt : '#fff'; ctx.beginPath(); [[0.18, -0.5], [-0.28, 0.08], [0.0, 0.08], [-0.16, 0.5], [0.3, -0.12], [0.02, -0.12]].forEach(([u, v], i) => { const X = bx + u * bh, Y = by + v * bh; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); ctx.fill(); cx += bh * 0.35; } ctx.fillStyle = dark ? TH.ink : '#fff'; ctx.fillText(SX.brand.name, cx, cy - (SX.brand.sub ? size * 0.1 : 0)); ctx.font = `600 ${size * 0.26}px ${FONT}`; ctx.fillStyle = dark ? '#5b6675' : '#dfe9ef'; ctx.letterSpacing = size * 0.1 + 'px'; if (SX.brand.sub) ctx.fillText(SX.brand.sub, cx, cy + size * 0.5); ctx.letterSpacing = '0px'; ctx.restore(); return; }
  ctx.save(); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.font = `800 ${size}px ${FONT}`; const w1 = ctx.measureText('FynUp').width; ctx.font = `800 ${size}px ${FONT}`; const w2 = ctx.measureText('+').width;
  ctx.font = `600 ${size * 0.32}px ${FONT}`; const w3 = ctx.measureText('CONSULTING').width + 10 * 0;
  const tot = Math.max(w1 + w2, w3); const x0 = cx - tot / 2;
  ctx.font = `800 ${size}px ${FONT}`; ctx.fillStyle = dark ? TH.ink : '#fff'; ctx.fillText('FynUp', x0, cy - size * 0.12);
  ctx.fillStyle = '#29ABD4'; ctx.fillText('+', x0 + w1, cy - size * 0.12);
  ctx.font = `600 ${size * 0.3}px ${FONT}`; ctx.fillStyle = dark ? '#5b6675' : '#dfe9ef';
  ctx.letterSpacing = size * 0.12 + 'px'; ctx.fillText('CONSULTING', x0 + 2, cy + size * 0.5); ctx.letterSpacing = '0px';
  ctx.restore();
}
function drawLogo(ctx, cx, cy, hMax, wMax, dark = true) {
  if (LOGO.ready) { const r = Math.min(wMax / LOGO.img.width, hMax / LOGO.img.height); const w = LOGO.img.width * r, h = LOGO.img.height * r; ctx.drawImage(LOGO.img, cx - w / 2, cy - h / 2, w, h); }
  else wordmark(ctx, cx, cy, hMax * 0.62, dark, wMax);
}
function logoPlane(parent, w, h, x, y, z, ry = 0, bg = '#ffffff', dark = true, shade = 0) {
  const k = 300, cv = document.createElement('canvas'); cv.width = w * k; cv.height = h * k; const g = cv.getContext('2d');
  const t = ptex(cv); const redraw = () => { g.clearRect(0, 0, cv.width, cv.height); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height); } drawLogo(g, cv.width / 2, cv.height / 2, cv.height * 0.7, cv.width * 0.86, dark); if (shade) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(6,34,56,${shade})`; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-over'; } t.needsUpdate = true; };
  redraw(); LOGO.subs.push(redraw);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, transparent: !bg, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.28 }));
  m.position.set(x, y, z); m.rotation.y = ry; parent.add(m);
  if (shade) {
    const hc = document.createElement('canvas'); hc.width = Math.round(cv.width / 2); hc.height = Math.round(cv.height / 2); const hg = hc.getContext('2d'); const ht = ptex(hc);
    const redrawHalo = () => { hg.clearRect(0, 0, hc.width, hc.height); hg.save(); hg.scale(0.5, 0.5); hg.shadowColor = TH.glowS; hg.shadowBlur = 46; for (let i = 0; i < 3; i++) drawLogo(hg, cv.width / 2, cv.height / 2, cv.height * 0.7, cv.width * 0.86, dark); hg.restore(); ht.needsUpdate = true; };
    redrawHalo(); LOGO.subs.push(redrawHalo);
    const hm = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: ht, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.55 }));
    hm.position.set(x, y, z - 0.03); hm.rotation.y = ry; parent.add(hm); m.userData.halo = hm;
  }
  return m;
}

function darkLogoPlane(parent, w, h, x, y, z, ry = 0) {
  const k = 300, cv = document.createElement('canvas'); cv.width = w * k; cv.height = h * k; const g = cv.getContext('2d');
  const tmp = document.createElement('canvas'); tmp.width = cv.width; tmp.height = cv.height; const tg = tmp.getContext('2d');
  const t = ptex(cv);
  const redraw = () => {
    g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = TH.panelS; g.fillRect(0, 0, cv.width, cv.height); g.strokeStyle = TH.rimS; g.lineWidth = 10; g.strokeRect(6, 6, cv.width - 12, cv.height - 12);
    tg.clearRect(0, 0, tmp.width, tmp.height); drawLogo(tg, tmp.width / 2, tmp.height / 2, tmp.height * 0.7, tmp.width * 0.8, false);
    tg.globalCompositeOperation = 'source-in'; const gr = tg.createLinearGradient(0, 0, tmp.width, 0); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, TH.lightS); tg.fillStyle = gr; tg.fillRect(0, 0, tmp.width, tmp.height); tg.globalCompositeOperation = 'source-over';
    g.drawImage(tmp, 0, 0); t.needsUpdate = true;
  };
  redraw(); LOGO.subs.push(redraw);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
  m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m;
}

/* ---- étiquettes HTML (nettes, accessibles) ---- */
const labelsEl = $('#labels');
const labels = [];
const GLYPH = {
  ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#2fbf71"/><path d="M7 12.5l3.2 3.2L17 8.8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  warn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l11 20H1z" fill="#f5a524" stroke="#f5a524" stroke-width="2" stroke-linejoin="round"/><path d="M12 9.5v5M12 17.8v.1" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>',
  bad: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 1h8l7 7v8l-7 7H8l-7-7V8z" fill="#e5484d"/><path d="M12 6.5v7M12 17v.1" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>',
};
function makeLabel(parent, x, y, z, big = false) {
  const el = document.createElement('div');
  el.className = 'lb' + (big ? ' big' : '');
  el.innerHTML = '<span class="g"></span><span class="t"><b></b><small></small></span>';
  labelsEl.appendChild(el);
  const anchor = new THREE.Object3D(); anchor.position.set(x, y, z); parent.add(anchor);
  const L = { el, anchor, visible: true, dim: 1, set(title, sub, st) { el.querySelector('.g').innerHTML = GLYPH[st] || ''; el.querySelector('b').textContent = title; el.querySelector('small').textContent = sub; el.setAttribute('aria-label', `${title}, ${st ? STXT[st] : ''}, ${sub}`); } };
  labels.push(L); return L;
}
const _lv = new THREE.Vector3(), _nv = new THREE.Vector3();
/* ---- prénoms au-dessus des personnages ---- */
const NAMES = ['Camille', 'Eva', 'Sofia', 'Noah', 'Léa', 'Hugo', 'Emma', 'Nathan', 'Chloé', 'Louis', 'Inès', 'Gabriel', 'Manon', 'Théo', 'Julie', 'Sarah', 'Antoine', 'Laura', 'Mathis', 'Alice', 'Julien', 'Clara', 'Thomas', 'Elisa', 'Arthur', 'Nora', 'Samuel', 'Jade', 'Robin', 'Lena', 'Enzo', 'Mia', 'Leo', 'Anaïs', 'Yann'];
const FEM = ['Sofia', 'Léa', 'Emma', 'Chloé', 'Inès', 'Manon', 'Julie', 'Sarah', 'Laura', 'Alice', 'Clara', 'Elisa', 'Nora', 'Jade', 'Lena', 'Mia', 'Anaïs', 'Camille'];
const MAS = ['Noah', 'Hugo', 'Nathan', 'Louis', 'Gabriel', 'Théo', 'Antoine', 'Mathis', 'Julien', 'Thomas', 'Arthur', 'Samuel', 'Robin', 'Enzo', 'Leo', 'Yann'];
let _nn = 3, _nf = 0, _nm = 0;
const nextName = (fem) => fem === true ? FEM[(_nf++) % FEM.length] : fem === false ? MAS[(_nm++) % MAS.length] : NAMES[(_nn++) % NAMES.length];
const nameTags = new Map();
function addNameTag(key, parent, y, scope, fem, nick) {
  if (nameTags.has(key)) return;
  const el = document.createElement('div'); el.className = 'ntag'; el.textContent = nick || nextName(fem); labelsEl.appendChild(el);
  const anchor = new THREE.Object3D(); anchor.position.set(0, y, 0); parent.add(anchor);
  nameTags.set(key, { el, anchor, scope });
}
const attached = (o) => { while (o) { if (o === scene) return true; o = o.parent; } return false; };
let _ntC = 0;
function nameTick() {
  const w = innerWidth, h = innerHeight, inside = enterT > 0.6, outside = enterT < 0.3;
  if (++_ntC % 30 === 1) {
    for (const wk of workers) if (wk.g.parent && (wk.fem !== undefined || _ntC > 300)) addNameTag(wk, wk.g, wk.sit ? 1.45 : 1.9, wk.out ? 'ext' : 'int', wk.fem, wk.nick);
    for (const [k, v] of nameTags) if (k.hips && workers.indexOf(k) < 0) { v.el.remove(); nameTags.delete(k); }
  }
  for (const [, v] of nameTags) {
    const ok = v.scope === 'int' ? inside : outside;
    if (!ok || !attached(v.anchor)) { v.el.style.display = 'none'; continue; }
    v.anchor.getWorldPosition(_nv); const d = camera.position.distanceTo(_nv); if (v.scope === 'int' && sel && sel.type === 'room' && roomOf(v.anchor) !== sel.id) { v.el.style.display = 'none'; continue; } /* seule la salle ouverte affiche ses prénoms */
    const md = v.scope === 'int' ? 38 : 34; /* vue d'ensemble : pas de prénoms (ils masquaient les pastilles des salles) */
    const op = Math.min(1, (md - d) / 12); if (op <= 0) { v.el.style.display = 'none'; continue; }
    _nv.project(camera); if (_nv.z > 1 || _nv.z < -1) { v.el.style.display = 'none'; continue; }
    v.el.style.display = 'block'; v.el.style.opacity = op.toFixed(2);
    v.el.style.transform = `translate(${((_nv.x * 0.5 + 0.5) * w).toFixed(1)}px,${((-_nv.y * 0.5 + 0.5) * h).toFixed(1)}px) translate(-50%,-100%) translateY(-3px)`;
  }
}
function updateLabels() {
  const w = innerWidth, h = innerHeight; nameTick();
  for (const L of labels) {
    if (!L.visible) { L.el.style.display = 'none'; continue; }
    L.anchor.getWorldPosition(_lv); _lv.project(camera);
    if (_lv.z > 1 || _lv.z < -1) { L.el.style.display = 'none'; continue; }
    L.el.style.display = 'flex'; L.el.style.opacity = L.dim;
    L.el.style.transform = `translate(${((_lv.x * 0.5 + 0.5) * w).toFixed(1)}px,${((-_lv.y * 0.5 + 0.5) * h).toFixed(1)}px) translate(-50%,-100%)`;
  }
}

/* ---- tableaux muraux (canvas) ---- */
const BOARDS = []; let BT = 0;
function makeBoard(parent, w, h, x, y, z, drawFn, ry = 0) {
  const k = 170, cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
  const ctx = cv.getContext('2d'); const tex = ptex(cv);
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  box(g, w + 0.16, h + 0.16, 0.07, 0x26303b, 0, y - 0.08, 0, { r: 0.03, roughness: 0.4, metalness: 0.4 });
  const bm = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }); bm.color.setScalar(1.0);
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), bm); plane.position.set(0, y + h / 2, 0.04); g.add(plane);
  let last = null;
  const paint = () => {
    if (!last) return; const W2 = cv.width, H2 = cv.height;
    ctx.clearRect(0, 0, W2, H2); rr(ctx, 0, 0, W2, H2, 0, '#f4f7f9'); ctx.fillStyle = '#12aec6'; ctx.fillRect(0, 0, 10, H2); drawFn(ctx, W2, H2, last[0], last[1]);
    // couche « live » : balayage lumineux, pastille LIVE et mini-histogramme animé
    const sx = ((BT * 0.28) % 1.6 - 0.3) * W2; const gr = ctx.createLinearGradient(sx - 60, 0, sx + 60, 0); gr.addColorStop(0, 'rgba(18,174,198,0)'); gr.addColorStop(0.5, 'rgba(18,174,198,.13)'); gr.addColorStop(1, 'rgba(18,174,198,0)'); ctx.fillStyle = gr; ctx.fillRect(sx - 60, 0, 120, H2);
    const bx = W2 - 96, by = 10; ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(bx - 6, by - 4, 92, 26);
    ctx.fillStyle = Math.sin(BT * 5) > 0 ? '#e5484d' : 'rgba(229,72,77,.35)'; ctx.beginPath(); ctx.arc(bx + 6, by + 9, 5, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#1b2733'; ctx.font = '700 13px sans-serif'; ctx.fillText('LIVE', bx + 16, by + 14);
    for (let i = 0; i < 5; i++) { const hh = 5 + (Math.sin(BT * 3 + i * 1.4) * 0.5 + 0.5) * 12; ctx.fillStyle = '#12aec6'; ctx.fillRect(bx + 52 + i * 6, by + 20 - hh, 4, hh); }
    tex.needsUpdate = true;
  };
  const B = { draw(s, st) { last = [s, st]; paint(); }, paint, g, par: parent }; BOARDS.push(B); return B;
}
let _bdT = 0;
let _bdI = 0;
let _bdSel = null, _bdList = [];
function boardTick(t) {
  BT = t; if (mode !== 'int' || enterT < 0.9 || !sel || sel.type !== 'room' || t - _bdT < 0.03) return;
  if (_bdSel !== sel.id) { _bdSel = sel.id; _bdList = BOARDS.filter((b) => roomOf(b.par) === sel.id); _bdI = 0; }
  if (!_bdList.length) return; _bdT = t; _bdList[_bdI++ % _bdList.length].paint();
}
const barFill = (ctx, x, y, w, h, ratio, st) => { rr(ctx, x, y, w, h, h / 2, '#dde3ea'); if (ratio > 0) { const fw = Math.max(h, w * Math.min(1, ratio)); rr(ctx, x, y, fw, h, h / 2, SCSS[st]); ctx.save(); ctx.beginPath(); ctx.rect(x, y, fw, h); ctx.clip(); const sx = x + ((BT * 0.45) % 1.4 - 0.2) * fw; const gg = ctx.createLinearGradient(sx - 30, 0, sx + 30, 0); gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(0.5, 'rgba(255,255,255,.45)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gg; ctx.fillRect(sx - 30, y, 60, h); ctx.restore(); } };


function rrShape(w, d, r) { const s = new THREE.Shape(); const x = -w / 2, y = -d / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + d - r); s.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + d); s.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; }
function slab(parent, w, d, h, r, material, x, y, z, bevel = 0.12) {
  const g = new THREE.ExtrudeGeometry(rrShape(w, d, r), { depth: h, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 14 });
  g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, material); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function ringSlab(parent, w, d, r, thick, h, material, x, y, z) {
  const sh = rrShape(w, d, r); const hole = rrShape(w - thick * 2, d - thick * 2, Math.max(0.1, r - thick)); sh.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 14 }); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, material); m.position.set(x, y, z); parent.add(m); return m;
}

/* ============================== ENVIRONNEMENT ============================== */
const W = 30, D = 20, WALL_H = 5, FLOOR_Y = 0.3;
const pickRoots = [];
const fades = [];
const fadeMat = (m) => { m.transparent = true; fades.push({ m, base: m.opacity }); return m; };
const ROADC = 0x9aa1a9;

/* pelouse premium : détail de brins (répété) x grandes variations de couleur et bandes de tonte (une seule fois sur toute la scène) */
const GR = (() => {
  const mk = (n, fn, rep) => { const cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'); fn(g, n); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); } return t; };
  // détail : brins fins de plusieurs verts, tuilable sans bord (dessin dupliqué aux bords)
  const detail = mk(1024, (g, n) => {
    g.fillStyle = '#5f9a3b'; g.fillRect(0, 0, n, n);
    const cols = ['#4a8231', '#5a9437', '#6aa840', '#7dba48', '#92c957', '#a8d868', '#3f7a2f'];
    const blade = (x, y) => { const l = 7 + R() * 16, a = -Math.PI / 2 + (R() - 0.5) * 1.9, c = cols[(R() * cols.length) | 0]; g.strokeStyle = c; g.globalAlpha = 0.35 + R() * 0.5; g.lineWidth = 1 + R() * 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (R() - 0.5) * 4, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); };
    for (let i = 0; i < 26000; i++) { const x = R() * n, y = R() * n; for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { if (x + ox > -24 && x + ox < n + 24 && y + oy > -24 && y + oy < n + 24) blade(x + ox, y + oy); } }
    g.globalAlpha = 1;
  }, 700 / 7);
  // macro : variations douces + bandes de tonte, couvre les 700 x 700 unités
  const macro = mk(2048, (g, n) => {
    g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 520; i++) { const x = R() * n, y = R() * n, r = 40 + R() * 160, k = R(); const c = k < 0.5 ? '70,86,58' : '184,176,96'; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${c},${0.10 + R() * 0.16})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    // bandes de tonte en diagonale (≈ 7 unités de large), très subtiles
    const bw = 20; g.save(); g.translate(n / 2, n / 2); g.rotate(0.5); for (let i = -80; i < 80; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.055)'; g.fillRect(i * bw, -n, bw, n * 2); } g.restore();
  }, 0);
  return { detail, macro };
})();
const grassMat = new THREE.MeshStandardMaterial({ map: GR.detail, roughness: 0.96, metalness: 0 });
grassMat.onBeforeCompile = (sh) => {
  sh.uniforms.macroMap = { value: GR.macro };
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWPg;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWPg = (modelMatrix * vec4(position, 1.0)).xz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vWPg; uniform sampler2D macroMap;').replace('#include <map_fragment>', '#include <map_fragment>\n{ vec3 mc = texture2D(macroMap, vWPg / 700.0 + 0.5).rgb; diffuseColor.rgb *= mc * 2.0 * vec3(1.32, 1.32, 1.12); float dist = length(vWPg); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.92, 1.0, 0.9), smoothstep(80.0, 260.0, dist)); }');
};
const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshStandardMaterial({ map: TEX.paving(175, 175), color: 0xaaa79f, roughness: 0.95 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
/* parcelle d'herbe : l'entreprise est un îlot vert au milieu de la ville */
const FENC = { post: mat(0x2b3440, { roughness: 0.45, metalness: 0.5 }), slat: mat(0x4a5663, { roughness: 0.5, metalness: 0.4 }), cap: new THREE.MeshBasicMaterial({ color: TH.glow, toneMapped: false }), pil: mat(0xe8ecef, { roughness: 0.6 }) };
const PARC = { x0: -64, x1: 64, z0: -32, z1: 52 };
(function parcel() {
  const pw = PARC.x1 - PARC.x0, pd = PARC.z1 - PARC.z0, cx = (PARC.x0 + PARC.x1) / 2, cz = (PARC.z0 + PARC.z1) / 2;
  const pg = new THREE.PlaneGeometry(pw, pd); const uv = pg.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * pw) / 700, (uv.getY(i) * pd) / 700);
  const gr = new THREE.Mesh(pg, grassMat); gr.rotation.x = -Math.PI / 2; gr.position.set(cx, 0.03, cz); gr.receiveShadow = true; scene.add(gr);
  const kb = (w, d, x, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d), mat(0xcfcbc1, { roughness: 1 })); b.position.set(x, 0.09, z); b.receiveShadow = true; scene.add(b); };
  parcelFence();
})();
/* ---- clôture design de la parcelle (ouvertures aux portails routiers) ---- */
function fenceRun(parent, ax, az, len, ry) {
  // ax, az : début ; la clôture part dans la direction ry (0 = +x, π/2 = -z)
  const g = new THREE.Group(); g.position.set(ax, 0.03, az); g.rotation.y = ry; parent.add(g);
  const np = Math.max(2, Math.round(len / 2.5) + 1), step = len / (np - 1);
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 1.2, 0.1), FENC.post, np); const M = new THREE.Matrix4();
  for (let i = 0; i < np; i++) { M.makeTranslation(i * step, 0.6, 0); posts.setMatrixAt(i, M); } posts.castShadow = true; g.add(posts);
  const ns = Math.floor(len / 0.2);
  const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.86, 0.03), FENC.slat, ns);
  for (let i = 0; i < ns; i++) { M.makeTranslation(0.1 + i * 0.2, 0.58, 0); slats.setMatrixAt(i, M); } g.add(slats);
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.06), FENC.post); r1.position.set(len / 2, 1.08, 0); g.add(r1);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), FENC.post); r2.position.set(len / 2, 0.12, 0); g.add(r2);
  const cp = new THREE.Mesh(new THREE.BoxGeometry(len, 0.02, 0.07), FENC.cap); cp.position.set(len / 2, 1.13, 0); g.add(cp);
}
function gatePillar(parent, x, z) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.7, 0.42), FENC.pil); b.position.set(x, 0.88, z); b.castShadow = true; b.receiveShadow = true; parent.add(b);
  const c = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.46), FENC.cap); c.position.set(x, 1.76, z); parent.add(c);
}
function parcelFence() {
  const I = 0.35, { x0, x1, z0, z1 } = PARC, GW = 3.3;
  const gates = { n: [0], s: [], e: [10], w: [-10] };
  const side = (ax, az, dx, dz, len, gs) => { // gs = positions le long du côté (distance depuis le début) des portails
    const ry = Math.atan2(-dz, dx); let cur = 0; const cuts = gs.slice().sort((a, b) => a - b);
    for (const c of cuts) { if (c - GW > cur) fenceRun(scene, ax + dx * cur, az + dz * cur, c - GW - cur, ry); gatePillar(scene, ax + dx * (c - GW), az + dz * (c - GW)); gatePillar(scene, ax + dx * (c + GW), az + dz * (c + GW)); cur = c + GW; }
    if (len - cur > 0.5) fenceRun(scene, ax + dx * cur, az + dz * cur, len - cur, ry);
  };
  const W = x1 - x0, D = z1 - z0;
  side(x0 + I, z0 + I, 1, 0, W - 2 * I, gates.n.map((x) => x - x0 - I));
  side(x0 + I, z1 - I, 1, 0, W - 2 * I, gates.s.map((x) => x - x0 - I));
  side(x0 + I, z0 + I, 0, 1, D - 2 * I, gates.w.map((z) => z - z0 - I));
  side(x1 - I, z0 + I, 0, 1, D - 2 * I, gates.e.map((z) => z - z0 - I));
}

/* collines lointaines */
(function hills() {
  const cols = [0x6d9a58, 0x628d4f, 0x78a463];
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI + (i / 15) * Math.PI * 1.0; const dist = 190 + R() * 50;
    const h = new THREE.Mesh(new THREE.IcosahedronGeometry(30 + R() * 30, 1), new THREE.MeshStandardMaterial({ color: cols[i % 3], roughness: 1, flatShading: true }));
    h.scale.y = 0.45; h.position.set(Math.cos(a) * dist, -4, Math.sin(a) * dist - 20); scene.add(h);
  }
})();

/* rivière */
const riverM = new THREE.MeshPhysicalMaterial({ color: 0x6fc0dc, roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1 });
const river = new THREE.Mesh(new THREE.PlaneGeometry(700, 11), riverM); river.rotation.x = -Math.PI / 2; river.position.set(0, 0.06, -52); river.receiveShadow = true; scene.add(river);
for (const z of [-45.6, -58.4]) { const b = new THREE.Mesh(new THREE.BoxGeometry(700, 0.25, 1.6), mat(0xb9ab92, { roughness: 1 })); b.position.set(0, 0.1, z); scene.add(b); }

/* route en anneau */
function roundedRect(hx, hz, r, seg = 12) {
  const pts = [];
  const corner = (cx, cz, a0, a1) => { for (let i = 0; i <= seg; i++) { const a = ((a0 + ((a1 - a0) * i) / seg) * Math.PI) / 180; pts.push({ x: cx + r * Math.cos(a), z: cz + r * Math.sin(a) }); } };
  corner(hx - r, -hz + r, -90, 0); corner(hx - r, hz - r, 0, 90); corner(-hx + r, hz - r, 90, 180); corner(-hx + r, -hz + r, 180, 270);
  const cum = [0];
  for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.z - a.z)); }
  return { pts, cum, len: cum[cum.length - 1] };
}
const RING = roundedRect(26, 19, 6);
function ribbon(path, width, y) {
  const pos = [], uv = [], idx = [], n = path.pts.length;
  for (let i = 0; i <= n; i++) {
    const a = path.pts[(i - 1 + n) % n], b = path.pts[(i + 1) % n], p = path.pts[i % n];
    let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
    pos.push(p.x - tz * width / 2, y, p.z + tx * width / 2, p.x + tz * width / 2, y, p.z - tx * width / 2);
    const v = path.cum[i] / 9; uv.push(0, v, 1, v);
  }
  for (let i = 0; i < n; i++) { const a = i * 2, b = (i + 1) * 2; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: TEX.asphalt, roughness: 0.92, side: THREE.DoubleSide })); m.receiveShadow = true; scene.add(m);
}
ribbon(RING, 4.6, 0.05);
/* raccord en T : couvre les lignes de la route principale, élargit l'embouchure avec deux congés arrondis */
const JMAT = (() => { const t = TEX.asphaltPlain.clone(); t.needsUpdate = true; t.repeat.set(1 / 9, 1 / 9); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); })();
function junction(px, pz, dx, dz, bw, r = 1.8, y = 0.066) {
  const grp = new THREE.Group(); grp.position.set(px, y, pz); grp.rotation.y = Math.atan2(-dx, -dz); scene.add(grp);
  const add = (shape) => { const g = new THREE.ShapeGeometry(shape, 14); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, JMAT); m.receiveShadow = true; grp.add(m); };
  const rc = new THREE.Shape(); rc.moveTo(-bw / 2, -1.0); rc.lineTo(bw / 2, -1.0); rc.lineTo(bw / 2, 0.7); rc.lineTo(-bw / 2, 0.7); rc.closePath(); add(rc);
  for (const sg of [1, -1]) { const f = new THREE.Shape(); f.moveTo(sg * bw / 2, 0); f.lineTo(sg * (bw / 2 + r), 0); f.absarc(sg * (bw / 2 + r), r, r, -Math.PI / 2, sg > 0 ? -Math.PI : 0, sg > 0); f.lineTo(sg * bw / 2, 0); add(f); }
}

function straightRoad(w, d, x, z, rotated) {
  const tex = TEX.asphalt.clone(); tex.needsUpdate = true; tex.repeat.set(1, Math.max(w, d) / 9);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(rotated ? d : w, rotated ? w : d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = rotated ? Math.PI / 2 : 0; m.position.set(x, 0.055, z); m.receiveShadow = true; scene.add(m);
}
/* allée d'entrée + routes des chantiers (dessinées comme des routes sans bande axiale pour l'allée) */
(function paths() {
  const pv = (w, d, x, z) => { const t = TEX.paving(w / 4, d / 4); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, color: 0xc9c3b6, roughness: 0.9 })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.07, z); m.receiveShadow = true; scene.add(m); };
  pv(40, 30, 0, 0);          // dalle autour du bâtiment
  pv(5, 6.5, 0, 13.35);      // allée (s'arrête au bord de l'anneau)
  for (let i = 0; i < 7; i++) { const zb = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.4), new THREE.MeshStandardMaterial({ color: 0xdedcd4, roughness: 0.95 })); zb.rotation.x = -Math.PI / 2; zb.position.set(-1, 0.11, 17.15 + i * 0.62); zb.receiveShadow = true; scene.add(zb); }   // passage piéton sur l'anneau
  const road = (w, d, x, z) => { const t = TEX.asphalt.clone(); t.needsUpdate = true; t.repeat.set(1, 1); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.058, z); m.receiveShadow = true; scene.add(m); };
  // routes vers les chantiers : bande axiale dans le sens de la route, raccord propre sur l'anneau
  const branch = (len, wd, x, z, alongX) => {
    const t = TEX.asphaltBranch.clone(); t.needsUpdate = true; t.repeat.set(1, len / 9);
    const g = new THREE.PlaneGeometry(wd, len); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 })); m.position.set(x, 0.058, z); if (alongX) m.rotation.y = Math.PI / 2; m.receiveShadow = true; scene.add(m);
  };
  const patch = (w, d, x, z) => { const t = TEX.asphaltPlain.clone(); t.needsUpdate = true; t.repeat.set(w / 9, d / 9); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.062, z); m.receiveShadow = true; scene.add(m); };
})();

/* boulevard périphérique autour de la parcelle */
const OUT = roundedRect(70, 48, 9); OUT.pts.forEach((p) => { p.z += 10; });
ribbon(OUT, 5.4, 0.05);
const LATE = [];
const STREET = { pts: [{ x: -135, z: -66.5 }, { x: 135, z: -66.5 }], cum: [0, 270], len: 270 };

/* route nord : de l'anneau de l'entreprise, par le boulevard, puis le pont, jusqu'à la rue de la ville */
(function northRoad() {
  const W = 5.2;
  const road = (len, zc, y, kind) => { const t = TEX[kind].clone(); t.needsUpdate = true; t.repeat.set(1, len / 9); const g = new THREE.PlaneGeometry(W, len); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 })); m.position.set(0, y, zc); m.receiveShadow = true; scene.add(m); };
  const ramp = (z0, y0, z1, y1) => {
    const hw = W / 2, pos = [-hw, y0, z0, hw, y0, z0, -hw, y1, z1, hw, y1, z1], len = Math.hypot(z1 - z0, y1 - y0);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, len / 9, 1, len / 9], 2));
    g.setIndex(z1 > z0 ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2]); g.computeVertexNormals();
    const t = TEX.asphaltBranch.clone(); t.needsUpdate = true; const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.92, side: THREE.DoubleSide })); m.receiveShadow = true; scene.add(m);
  };
  road(20.2, -31.4, 0.058, 'asphaltBranch');                                // anneau -> boulevard -> pont
  junction(0, -21.3, 0, -1, W, 1.8); junction(0, -35.3, 0, 1, W, 1.8); junction(0, -40.7, 0, -1, W, 1.8);
  const pj = TEX.asphaltPlain.clone(); pj.needsUpdate = true; pj.repeat.set(0.6, 0.6);
  const jn = new THREE.Mesh(new THREE.PlaneGeometry(W, 5.4), new THREE.MeshStandardMaterial({ map: pj, roughness: 0.92 })); jn.rotation.x = -Math.PI / 2; jn.position.set(0, 0.063, -38); jn.receiveShadow = true; scene.add(jn);
  ramp(-41.5, 0.058, -44, 0.264);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.3, 16), mat(0xcfd3d6, { roughness: 0.8 })); deck.position.set(0, 0.11, -52); deck.receiveShadow = true; deck.castShadow = true; scene.add(deck);
  road(16, -52, 0.266, 'asphaltBranch');
  ramp(-60, 0.264, -64, 0.16); junction(0, -63.9, 0, 1, W, 1.8, 0.075);
  const cap = new THREE.MeshBasicMaterial({ color: TH.glow, toneMapped: false });
  for (const sx of [-2.85, 2.85]) {
    const par = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, 16), mat(0xe1e4e6, { roughness: 0.6 })); par.position.set(sx, 0.71, -52); par.castShadow = true; par.receiveShadow = true; scene.add(par);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 16), cap); gl.position.set(sx, 1.18, -52); scene.add(gl);
    for (const lz of [-47, -57]) LATE.push(() => { const l = lamp(sx, lz, sx > 0 ? Math.PI : 0); l.position.y = 0.26; });
  }
})();

/* arbres : feuillage en strates avec variations de couleur */
const TREEG = [0x7fae6c, 0x6fa05f, 0x8dbb74, 0x5f9356];
const treeSlots = [];
function tree(x, z, s = 1) {
  const t = new THREE.Group(); treeSlots.push({ g: t, s });
  cyl(t, 0.14 * s, 0.22 * s, 1.8 * s, 0x6e5642, 0, 0, 0, 7, { roughness: 1 });
  const n = 3 + ((R() * 2) | 0);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry((1.35 - i * 0.2) * s * (0.9 + R() * 0.3), 1), mat(rpick(TREEG), { roughness: 1, flat: true }));
    m.position.set((R() - 0.5) * 0.9 * s, (1.9 + i * 0.85) * s, (R() - 0.5) * 0.9 * s); m.castShadow = true; m.receiveShadow = true; t.add(m);
  }
  t.position.set(x, 0, z); t.rotation.y = R() * 6; scene.add(t);
}
const bushGeo = new THREE.SphereGeometry(0.55, 28, 20);
function bush() { /* supprimé : plus de boules de buisson (allègement visuel) */ }
const SITES_XZ = SITES.map((s) => [s.x, s.z]);
(function scatter() {
  let n = 0, tries = 0;
  while (n < 20 && tries++ < 900) {
    const x = (R() - 0.5) * 118, z = (R() - 0.5) * 76 + 10;
    if (Math.abs(x) < 34 && Math.abs(z) < 28) continue;
    if (Math.abs(x) < 4.5 && z < -17) continue;      // route nord
    if (SITES_XZ.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 11)) continue;
    if (Math.abs(z - 4) < 5.5 && Math.abs(x) < 48) continue;
    if (Math.abs(z + 6) < 5.5 && x > 26 && x < 48) continue;
    if (Math.abs(x - 15.5) < 9 && z > 18 && z < 46) continue;
    if (x > -16 && x < 12.5 && z > 19 && z < 36) continue;      // parking
    if (Math.abs(z - 10) < 4.5 && Math.abs(x) > 26) continue;   // liaison est
    if (Math.abs(z + 10) < 4.5 && Math.abs(x) > 26) continue;   // liaison ouest
    tree(x, z, 0.85 + R() * 0.7); n++;
  }
})();

/* alignements autour de la parcelle */
(function edges() {
  const { x0, x1, z0, z1 } = PARC;
  for (let x = x0 + 6; x <= x1 - 6; x += 23) { if (Math.abs(x) > 5) tree(x + (R() - 0.5) * 2, z0 + 2.4, 0.85 + R() * 0.25); tree(x + (R() - 0.5) * 2, z1 - 2.4, 0.85 + R() * 0.25); }
  for (let z = z0 + 10; z <= z1 - 8; z += 23) { tree(x0 + 2.4, z + (R() - 0.5) * 2, 0.85 + R() * 0.25); tree(x1 - 2.4, z + (R() - 0.5) * 2, 0.85 + R() * 0.25); }
  for (let x = x0 + 14; x <= x1 - 8; x += 24) { LATE.push(() => lamp(x, z1 + 1.9, -Math.PI / 2)); if (Math.abs(x) > 8) LATE.push(() => lamp(x, z0 - 1.9, Math.PI / 2)); }
  for (let z = z0 + 8; z <= z1 - 8; z += 24) { LATE.push(() => lamp(x0 - 1.9, z, Math.PI)); LATE.push(() => lamp(x1 + 1.9, z, 0)); }
})();

/* lampadaires */
const lampHeadM = new THREE.MeshStandardMaterial({ color: 0xfff1cf, emissive: 0xffd98a, emissiveIntensity: 2.2 });
function lamp(x, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  cyl(g, 0.07, 0.1, 4.6, 0x3a444f, 0, 0, 0, 8, { metalness: 0.5, roughness: 0.4 });
  box(g, 0.9, 0.07, 0.07, 0x3a444f, 0.4, 4.55, 0); box(g, 0.45, 0.1, 0.22, lampHeadM, 0.85, 4.45, 0, { cast: false });
  return g;
}
for (const [x, z, r] of [[-20, 32.6, 0], [-6, 32.6, 0], [8, 32.6, 0], [22, 23.5, 0], [-31.5, -8, Math.PI / 2], [-31.5, 10, Math.PI / 2], [31.5, 8, -Math.PI / 2], [31.5, -12, -Math.PI / 2]]) lamp(x, z, r);
LATE.forEach((f) => f());

/* rue de la ville, de l'autre côté de la rivière : trottoirs, chaussée, arbres d'alignement, lampadaires */
(function cityStreet() {
  const L = 280, zc = -66.5;
  const t = TEX.asphaltBranch.clone(); t.needsUpdate = true; t.repeat.set(1, L / 9);
  const rg = new THREE.PlaneGeometry(5.2, L); rg.rotateX(-Math.PI / 2); rg.rotateY(Math.PI / 2);
  const road = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 })); road.position.set(0, 0.07, zc); road.receiveShadow = true; scene.add(road);
  for (const dz of [-3.6, 3.6]) {
    const pt = TEX.paving(L / 4, 0.5); const m = new THREE.Mesh(new THREE.PlaneGeometry(L, 2.0), new THREE.MeshStandardMaterial({ map: pt, color: 0xc9c3b6, roughness: 0.9 }));
    m.rotation.x = -Math.PI / 2; m.position.set(0, 0.09, zc + dz); m.receiveShadow = true; scene.add(m);
    const kerb = new THREE.Mesh(new THREE.BoxGeometry(L, 0.14, 0.18), mat(0xb9b4aa, { roughness: 1 })); kerb.position.set(0, 0.08, zc + dz * 0.72); scene.add(kerb);
  }
  for (let x = -126; x <= 126; x += 14) { if (Math.abs(x) < 3) continue; tree(x + (R() - 0.5) * 3, zc + 3.6, 0.8 + R() * 0.3); }
  for (let x = -120; x <= 120; x += 30) lamp(x, zc - 4.1, Math.PI);
})();

/* ============================== BOUTIQUE : façade de commerce ============================== */
function shopFacade() {
  const z0 = D / 2;
  const fm = (color, o = {}) => fadeMat(new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.6 }, o)));
  const CREAM = fm(0xf0e3ca, { roughness: 0.85 }), GRN = fm(0x2f5d50, { roughness: 0.4 }), GRN2 = fm(0x244a40, { roughness: 0.4 }), WOODM = fm(0x7a4d2b, { roughness: 0.65 }), BRASS = fm(0xd9a24f, { roughness: 0.3, metalness: 0.8 }), STONE = fm(0xd8cdb8, { roughness: 0.8 });
  const GLS = fadeMat(new THREE.MeshPhysicalMaterial({ color: 0xcfe6ee, roughness: 0.04, transparent: true, opacity: 0.2, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false }));
  const GOLDCSS = '#e2b25a', SERIF = 'Georgia, "Times New Roman", serif';
  const brand = SX.brand || { name: 'Boulangerie', sub: '' };
  const decal = (cw, ch, w, h, draw, parent, x, y, z, ry = 0) => {
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const g = cv.getContext('2d'); draw(g, cw, ch);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), fadeMat(new THREE.MeshBasicMaterial({ map: ptex(cv), transparent: true, toneMapped: false, depthWrite: false })));
    m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m;
  };
  const wheat = (g, x, y, s, col) => {
    g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, 60); g.quadraticCurveTo(4, 10, 0, -50); g.stroke();
    for (let i = 0; i < 6; i++) { for (const sd of [-1, 1]) { g.save(); g.translate(0, 38 - i * 16); g.rotate(sd * 0.7); g.beginPath(); g.ellipse(sd * 10, -8, 6, 14, 0, 0, 7); g.fill(); g.restore(); } }
    g.beginPath(); g.ellipse(0, -58, 6, 14, 0, 0, 7); g.fill(); g.restore();
  };
  // pans de mur : ouvertures réelles pour voir l'intérieur depuis la rue
  const openWall = (g, axis, off, from, to, wins, wy0, wy1, mt, thick = 0.4) => {
    const put = (a, b, y0, y1) => { const L = b - a; if (L < 0.01) return; const c = (a + b) / 2, h = y1 - y0; return axis === 'x' ? box(g, L, h, thick, mt, c, y0, off, { r: 0 }) : box(g, thick, h, L, mt, off, y0, c, { r: 0 }); };
    let cur = from;
    for (const [a, b] of wins) { put(cur, a, 0.3, 5.3); put(a, b, 0.3, wy0); put(a, b, wy1, 5.3); cur = b; }
    put(cur, to, 0.3, 5.3);
  };
  const dressWindow = (g, axis, off, a, b, wy0, wy1, flowers) => {
    const c = (a + b) / 2, L = b - a, h = wy1 - wy0, o = off + 0.02;
    const at = (l, hh, y, mt, pos, th, dz = 0) => axis === 'x' ? box(g, l, hh, th, mt, pos, y, o + dz, { r: 0, cast: false }) : box(g, th, hh, l, mt, o + dz, y, pos, { r: 0, cast: false });
    at(L, h, wy0, GLS, c, 0.05).castShadow = false;
    at(L + 0.2, 0.1, wy0 - 0.05, GRN, c, 0.12, 0.08); at(L + 0.2, 0.1, wy1 - 0.05, GRN, c, 0.12, 0.08);
    at(0.1, h, wy0, GRN, a, 0.12, 0.08); at(0.1, h, wy0, GRN, b, 0.12, 0.08); at(0.07, h, wy0, GRN, c, 0.1, 0.08);
    at(L + 0.5, 0.1, wy0 - 0.16, STONE, c, 0.3, 0.14);
    if (flowers) {
      at(L, 0.3, wy0 - 0.52, WOODM, c, 0.28, 0.26);
      const cols = [0xe0556b, 0xf2c14e, 0xf4f1ea, 0xc86dd7, 0xf08c3a];
      for (let i = 0; i < Math.round(L / 0.28); i++) { const p = a + 0.16 + i * 0.28; const bx = axis === 'x' ? p : o + 0.26, bz = axis === 'x' ? o + 0.26 : p; ball(g, 0.12, 0x4f8a45, bx, wy0 - 0.2, bz, 1, 0.8, 1); ball(g, 0.065, cols[i % 5], bx + (i % 2) * 0.03, wy0 - 0.08, bz + 0.02); }
    }
  };
  /* --- façade avant --- */
  const WL = [[-13.4, -10.8], [-9.2, -6.6]], WR = [[6.6, 9.2], [10.8, 13.4]];
  openWall(frontG, 'x', z0, -15, -5, WL, 1.3, 3.6, CREAM); openWall(frontG, 'x', z0, 5, 15, WR, 1.3, 3.6, CREAM);
  for (const [a, b] of WL.concat(WR)) dressWindow(frontG, 'x', z0, a, b, 1.3, 3.6, true);
  box(frontG, 10, 1.2, 0.4, CREAM, 0, 4.1, z0, { r: 0 });                                                  // linteau de la vitrine
  box(frontG, 3.9, 0.8, 0.45, GRN, -3.05, 0.3, z0 + 0.02, { r: 0 }); box(frontG, 3.9, 0.8, 0.45, GRN, 3.05, 0.3, z0 + 0.02, { r: 0 }); // soubassement vert
  for (const sx of [-1, 1]) { box(frontG, 3.9, 3.0, 0.06, GLS, sx * 3.05, 1.1, z0 + 0.03, { r: 0, cast: false }); }
  for (const x of [-5, -3.7, -2.4, -1.1, 1.1, 2.4, 3.7, 5]) box(frontG, 0.12, 3.0, 0.5, GRN, x, 1.1, z0 + 0.04, { r: 0 });
  box(frontG, 10.1, 0.1, 0.5, GRN, 0, 3.55, z0 + 0.04, { r: 0 }); box(frontG, 10.1, 0.14, 0.5, GRN, 0, 4.0, z0 + 0.04, { r: 0 });
  // porte à deux battants
  box(frontG, 2.2, 1.0, 0.06, GLS, 0, 3.0, z0 + 0.03, { r: 0, cast: false });
  for (const sx of [-1, 1]) { box(frontG, 1.0, 2.6, 0.05, GLS, sx * 0.52, 0.4, z0 + 0.06, { r: 0, cast: false }); box(frontG, 0.07, 2.6, 0.1, GRN, sx * 1.04, 0.4, z0 + 0.06, { r: 0 }); box(frontG, 1.0, 0.07, 0.1, GRN, sx * 0.52, 2.95, z0 + 0.06, { r: 0 }); box(frontG, 1.0, 0.5, 0.1, GRN, sx * 0.52, 0.3, z0 + 0.06, { r: 0 }); box(frontG, 0.03, 0.7, 0.05, BRASS, sx * 0.14, 1.0, z0 + 0.15, { r: 0 }); }
  box(frontG, 0.07, 2.6, 0.1, GRN, 0, 0.4, z0 + 0.06, { r: 0 });
  decal(256, 96, 0.55, 0.2, (g, w, h) => { rr(g, 4, 4, w - 8, h - 8, 14, '#f4ead6'); txt(g, 'OUVERT', w / 2, h / 2 + 2, 46, '#2f5d50', 800, 'center'); }, frontG, 1.45, 1.55, z0 + 0.1);
  // lettrage doré sur les vitrines
  decal(1024, 256, 3.7, 0.92, (g, w, h) => { txt(g, 'Pains · Viennoiseries', w / 2, 100, 82, GOLDCSS, 700, 'center'); txt(g, 'FAITS MAISON, CHAQUE JOUR', w / 2, 188, 44, GOLDCSS, 600, 'center'); }, frontG, -3.05, 2.6, z0 + 0.1);
  decal(1024, 256, 3.7, 0.92, (g, w, h) => { txt(g, 'Gâteaux · Tartes', w / 2, 100, 82, GOLDCSS, 700, 'center'); txt(g, 'SUR COMMANDE', w / 2, 188, 44, GOLDCSS, 600, 'center'); }, frontG, 3.05, 2.6, z0 + 0.1);
  // auvent rayé
  const stripes = (w, h, scallop) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); const n = 22; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#f4ead6' : '#c4573a'; g.fillRect(i * w / n, 0, w / n + 1, h); }
    if (scallop) { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { g.beginPath(); g.arc((i + 0.5) * w / n, h + 2, w / n / 2 * 0.98, 0, 7); g.fill(); } } return ptex(cv); };
  const AW = 10.4, AD = 2.5, tilt = 0.27;
  const awG = new THREE.Group(); awG.position.set(0, 4.0, z0 + 0.35); frontG.add(awG);
  const awGeo = new THREE.PlaneGeometry(AW, AD); awGeo.translate(0, AD / 2, 0);
  const aw = new THREE.Mesh(awGeo, fadeMat(new THREE.MeshStandardMaterial({ map: stripes(660, 64, false), roughness: 0.85, side: THREE.DoubleSide }))); aw.rotation.x = Math.PI / 2 + tilt; aw.castShadow = true; awG.add(aw);
  const vz = Math.sin(Math.PI / 2 + tilt) * AD, vy = Math.cos(Math.PI / 2 + tilt) * AD;
  const val = new THREE.Mesh(new THREE.PlaneGeometry(AW, 0.42), fadeMat(new THREE.MeshStandardMaterial({ map: stripes(660, 84, true), roughness: 0.85, side: THREE.DoubleSide, alphaTest: 0.4 }))); val.position.set(0, vy - 0.21, vz); val.castShadow = true; awG.add(val);
  for (const sx of [-1, 1]) { cyl(frontG, 0.045, 0.045, 3.3, BRASS, sx * (AW / 2 - 0.1), 0.3, z0 + 0.35 + vz - 0.05, 8); }
  // enseigne drapeau
  box(frontG, 0.05, 0.05, 1.15, BRASS, 5.9, 3.95, z0 + 0.7, { r: 0, cast: false });
  box(frontG, 0.09, 0.95, 0.95, GRN2, 5.9, 2.85, z0 + 1.0, { r: 0.02 });
  for (const sg of [-1, 1]) decal(256, 256, 0.85, 0.85, (g, w, h) => { wheat(g, w / 2, 100, 1.25, GOLDCSS); txt(g, brand.name, w / 2, 218, 38, GOLDCSS, 700, 'center'); }, frontG, 5.9 + sg * 0.05, 2.85 + 0.47, z0 + 1.0, sg * Math.PI / 2);
  /* --- façade latérale droite --- */
  const WZ = [[-6.5, -3.5], [3.5, 6.5]];
  openWall(rightG, 'z', W / 2, -10, 10, WZ, 1.3, 3.6, CREAM);
  for (const [a, b] of WZ) dressWindow(rightG, 'z', W / 2, a, b, 1.3, 3.6, true);
  /* --- mur gauche : fenêtres posées (le mur reste plein) --- */
  for (const zc of [-5, 5]) { const gl = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.3), new THREE.MeshStandardMaterial({ color: 0xbcd8e3, roughness: 0.12, emissive: 0xe9d9b0, emissiveIntensity: 0.22 })); gl.position.set(-W / 2 - 0.21, 0.3 + 1.3 + 1.15, zc); gl.rotation.y = -Math.PI / 2; hq.add(gl);
    for (const [bw, bh, bx, by] of [[3.2, 0.1, 0, 1.3], [3.2, 0.1, 0, 3.55], [0.1, 2.3, -1.55, 1.3], [0.1, 2.3, 1.55, 1.3]]) box(hq, 0.1, bh, bw, 0x2f5d50, -W / 2 - 0.22, 0.3 + by - (bh > 1 ? 0 : 0), zc + bx, { r: 0, cast: false }); }
  /* --- devant la boutique : terrasse, ardoise, pots --- */
  const sd = new THREE.Group(); scene.add(sd);
  const bistro = (x, z) => { cyl(sd, 0.38, 0.38, 0.04, 0xf0e8d6, x, 0.72, z, 20); cyl(sd, 0.04, 0.04, 0.72, 0x2f5d50, x, 0, z, 8); cyl(sd, 0.22, 0.22, 0.03, 0x2f5d50, x, 0, z, 16);
    for (const a of [0.6, 3.74]) { const cx = x + Math.cos(a) * 0.62, cz = z + Math.sin(a) * 0.62; cyl(sd, 0.2, 0.2, 0.04, 0xc4573a, cx, 0.44, cz, 14); for (const [dx, dz] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) cyl(sd, 0.015, 0.015, 0.44, 0x2f5d50, cx + dx, 0, cz + dz, 5); }
    box(sd, 0.12, 0.1, 0.12, 0xd9a24f, x + 0.1, 0.76, z + 0.05); };
  bistro(-11.6, 13.6); bistro(11.6, 13.6);
  { const ch = new THREE.Group(); ch.position.set(3.4, 0, 12.9); ch.rotation.y = -0.25; sd.add(ch);
    for (const sg of [-1, 1]) { const leg = box(ch, 0.05, 1.05, 0.04, 0x7a4d2b, sg * 0.34, 0, 0, { r: 0, cast: false }); leg.rotation.z = sg * -0.0; }
    const bd = box(ch, 0.8, 0.95, 0.05, 0x2a2f2c, 0, 0.1, 0.1, { r: 0.01 }); bd.rotation.x = -0.18;
    const cv = document.createElement('canvas'); cv.width = 300; cv.height = 360; const g = cv.getContext('2d'); g.fillStyle = '#2a2f2c'; g.fillRect(0, 0, 300, 360);
    txt(g, 'Pain du jour', 150, 52, 40, '#f4ead6', 700, 'center'); g.fillStyle = '#e2b25a'; g.fillRect(40, 82, 220, 3);
    [['Baguette tradition', '1.50'], ['Croissant beurre', '1.60'], ['Tresse du dimanche', '4.80'], ['Tarte du jour', '4.20']].forEach((r, i) => { txt(g, r[0], 24, 128 + i * 52, 26, '#f4ead6', 600); txt(g, r[1], 276, 128 + i * 52, 26, '#e2b25a', 700, 'right'); });
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.86), new THREE.MeshBasicMaterial({ map: ptex(cv), toneMapped: false })); pm.position.set(0, 0.58, 0.146); pm.rotation.x = -0.18; ch.add(pm); }
  for (const x of [-3.5, 3.5]) { cyl(sd, 0.3, 0.24, 0.5, 0xc4573a, x, 0, 12.7, 16); ball(sd, 0.34, 0x4f8a45, x, 0.78, 12.7, 1, 1.1, 1); ball(sd, 0.22, 0x6fa05f, x + 0.12, 1.05, 12.7); }
}
function shopRoof() {
  const BR = fadeMat(new THREE.MeshStandardMaterial({ color: 0xa5543b, roughness: 0.9 })), BR2 = fadeMat(new THREE.MeshStandardMaterial({ color: 0x8a4631, roughness: 0.9 }));
  box(roofG, 1.2, 3.4, 1.2, BR, -11.5, roofY, -6.5, { r: 0.02 }); box(roofG, 1.5, 0.22, 1.5, BR2, -11.5, roofY + 3.4, -6.5, { r: 0.02 });
  { const GR2 = fadeMat(new THREE.MeshStandardMaterial({ color: 0x244a40, roughness: 0.45 })), BRS = fadeMat(new THREE.MeshStandardMaterial({ color: 0xd9a24f, roughness: 0.3, metalness: 0.8 })), SUP = fadeMat(new THREE.MeshStandardMaterial({ color: 0x2b3440, roughness: 0.5 }));
    const z = D / 2 - 0.55, y0 = roofY + 0.3;
    box(roofG, 13.2, 2.5, 0.3, GR2, 0, y0, z, { r: 0.05 }); box(roofG, 13.4, 0.1, 0.38, BRS, 0, y0 + 2.5, z, { r: 0, cast: false }); box(roofG, 13.4, 0.1, 0.38, BRS, 0, y0 - 0.02, z, { r: 0, cast: false });
    const br = SX.brand || { name: 'Boulangerie', sub: '' };
    const cv = document.createElement('canvas'); cv.width = 2640; cv.height = 500; const g = cv.getContext('2d');
    g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 8; g.shadowOffsetY = 4; g.fillStyle = '#e2b25a'; g.strokeStyle = '#e2b25a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `italic 700 ${br.sub ? 270 : 320}px Georgia, "Times New Roman", serif`; g.fillText(br.name, 1320, br.sub ? 195 : 250);
    if (br.sub) { g.font = `600 100px ${FONT}`; g.letterSpacing = '44px'; g.fillText(br.sub, 1342, 410); g.letterSpacing = '0px'; }
    g.shadowColor = 'transparent'; g.lineWidth = 5; g.lineCap = 'round';
    const wh = (x, y, sc) => { g.save(); g.translate(x, y); g.scale(sc, sc); g.beginPath(); g.moveTo(0, 60); g.quadraticCurveTo(4, 10, 0, -50); g.stroke(); for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) { g.save(); g.translate(0, 38 - i * 16); g.rotate(sd * 0.7); g.beginPath(); g.ellipse(sd * 10, -8, 6, 14, 0, 0, 7); g.fill(); g.restore(); } g.beginPath(); g.ellipse(0, -58, 6, 14, 0, 0, 7); g.fill(); g.restore(); };
    wh(260, 250, 2.6); wh(2380, 250, 2.6);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(13, 2.46), fadeMat(new THREE.MeshBasicMaterial({ map: ptex(cv), transparent: true, toneMapped: false }))); pl.position.set(0, y0 + 1.25, z + 0.17); roofG.add(pl);
    for (const x of [-6, 6]) box(roofG, 0.16, 0.5, 0.24, SUP, x, y0 - 0.2, z, { r: 0 }); }
  const puffs = []; for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false, fog: true })); roofG.add(m); puffs.push(m); }
  shopTick = (dt, t) => { puffs.forEach((m, i) => { const l = (t * 0.16 + i / 7) % 1; m.position.set(-11.5 + l * 2.6 + Math.sin(t * 0.5 + i) * 0.15, roofY + 3.7 + l * 5.2, -6.5); m.scale.setScalar(0.45 + l * 1.5); m.material.opacity = 0.34 * (1 - l) * Math.min(1, l * 6) * roofM.opacity; }); };
}

/* ---- bâtiment : socle, murs, façade vitrée, toit ---- */
const hq = new THREE.Group(); scene.add(hq); hq.userData.pick = { type: 'hq' }; pickRoots.push(hq);
slab(hq, W + 1.6, D + 1.6, 0.18, 2.2, mat(0xc9cfd4, { roughness: 0.7 }), 0, 0, 0, 0.06);
for (let i = 0; i < 3; i++) box(hq, 5.5 - i * 0.2, 0.1, 0.5, 0xc4cacf, 0, i * 0.1, D / 2 + 1.1 + (2 - i) * 0.5, { roughness: 0.9 });
let fountainTick = null; const SHOP = !!SX.shop; let shopTick = null; let parkTick = null; let signTick = null; let flowTick = null;
const PLASTER = new THREE.MeshStandardMaterial({ color: SHOP ? 0xf0e3ca : TH.main, roughness: SHOP ? 0.8 : 0.45, metalness: SHOP ? 0 : 0.05 });
if (true) { const INW = new THREE.MeshStandardMaterial({ color: 0xd9dcdf, roughness: 0.85 }); /* extérieur noir, intérieur gris clair */
  box(hq, W + 0.4, WALL_H, 0.2, PLASTER, 0, 0.3, -D / 2 - 0.1); box(hq, W, WALL_H, 0.2, INW, 0, 0.3, -D / 2 + 0.1);
  box(hq, 0.2, WALL_H, D, PLASTER, -W / 2 - 0.1, 0.3, 0); box(hq, 0.2, WALL_H, D - 0.2, INW, -W / 2 + 0.1, 0.3, 0.1);
} else {
box(hq, W + 0.4, WALL_H, 0.4, PLASTER, 0, 0.3, -D / 2);
box(hq, 0.4, WALL_H, D, PLASTER, -W / 2, 0.3, 0);
}
box(hq, W + 0.4, 0.8, 0.45, SHOP ? 0x2f5d50 : TH.main, 0, 0.3, -D / 2 - 0.1, { roughness: 0.5 });
box(hq, 0.45, 0.8, D, SHOP ? 0x2f5d50 : TH.main, -W / 2 - 0.1, 0.3, 0, { roughness: 0.5 });

/* logo FynUp + signature sur les grands murs turquoise (visibles quand on tourne autour du bâtiment) */
if (!SHOP) {
  const wallSign = (w, h, x, y, z, ry) => {
    const k = 110, cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k); const g = cv.getContext('2d');
    const tmp = document.createElement('canvas'); tmp.width = cv.width; tmp.height = cv.height; const tg = tmp.getContext('2d'); const t = ptex(cv);
    const redraw = () => {
      g.clearRect(0, 0, cv.width, cv.height); tg.clearRect(0, 0, tmp.width, tmp.height);
      drawLogo(tg, tmp.width / 2, tmp.height * 0.4, tmp.height * 0.56, tmp.width * 0.6, false);
      tg.globalCompositeOperation = 'source-in'; tg.fillStyle = TH.wallInk; tg.fillRect(0, 0, tmp.width, tmp.height); tg.globalCompositeOperation = 'source-over';
      g.drawImage(tmp, 0, 0);
      g.fillStyle = TH.wallInk; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 ' + Math.round(cv.height * 0.12) + 'px ' + FONT; try { g.letterSpacing = Math.round(cv.height * 0.03) + 'px'; } catch (e) { /* ignoré */ }
      g.fillText(TH.slogan, cv.width / 2, cv.height * 0.83); t.needsUpdate = true;
    };
    redraw(); LOGO.subs.push(redraw);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false })); m.position.set(x, y, z); m.rotation.y = ry; hq.add(m); return m;
  };
  wallSign(15, 3.2, 0, 3.4, -D / 2 - 0.22, Math.PI);
  wallSign(11, 3.2, -W / 2 - 0.22, 3.4, 0, -Math.PI / 2);
}
const pillM = new THREE.MeshStandardMaterial({ color: 0xf2f4f5, roughness: 0.35, metalness: 0.15 });
for (const [px, pz] of [[-W / 2, -D / 2], [W / 2, -D / 2]]) { cyl(hq, 0.62, 0.62, WALL_H + 0.1, pillM, px, 0.3, pz, 28); }
const frontG = new THREE.Group(); hq.add(frontG);
const trimMF = new THREE.MeshBasicMaterial({ color: TH.glow, toneMapped: false });
const rightG = new THREE.Group(); hq.add(rightG);
const wallM = fadeMat(new THREE.MeshStandardMaterial({ color: SHOP ? 0x222a32 : TH.main, roughness: 0.45, metalness: SHOP ? 0.35 : 0.05 }));
const bandM = fadeMat(new THREE.MeshStandardMaterial({ color: TH.main, roughness: 0.45 }));
const frameM = fadeMat(new THREE.MeshStandardMaterial({ color: SHOP ? 0x26323d : TH.dark, roughness: 0.4, metalness: SHOP ? 0.6 : 0.15 }));
const glassM = fadeMat(new THREE.MeshPhysicalMaterial({ color: 0x6fb2d2, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.34, clearcoat: 1, envMapIntensity: 1.6 }));
const awnM = fadeMat(new THREE.MeshStandardMaterial({ color: 0xf4f7f8, roughness: 0.3, metalness: 0.1 }));
function facadeLine(g, len, axis, off) {
  // axis 'x' : façade le long de x à z=off ; 'z' : le long de z à x=off
  const put = (l, hgt, y, c, pos, thick = 0.4) => axis === 'x' ? box(g, l, hgt, thick, c, pos, y, off) : box(g, thick, hgt, l, c, off, y, pos);
  return put;
}
function glassWall(g, from, to, axis, off, gap) {
  const put = facadeLine(g, to - from, axis, off);
  const mid = (from + to) / 2, L = to - from;
  put(L, 0.8, 0.3, bandM, mid, 0.45);                              // soubassement
  put(L, 1.2, 4.1, wallM, mid);                                    // bandeau haut
  const sub = axis === 'x' ? 0.1 : 0.1;
  const glass = axis === 'x' ? box(g, L, 3.0, 0.08, glassM, mid, 1.1, off + 0.02) : box(g, 0.08, 3.0, L, glassM, off + 0.02, 1.1, mid);
  glass.castShadow = false;
  const n = Math.round(L / gap);
  for (let i = 0; i <= n; i++) { const p = from + (L / n) * i; put(0.16, 3.0, 1.1, frameM, p, 0.7); }
  put(L, 0.12, 1.1, frameM, mid, 0.28); put(L, 0.12, 4.0, frameM, mid, 0.28);
}
if (!SHOP) {
glassWall(frontG, -15, -1.9, 'x', D / 2, 3.1); glassWall(frontG, 1.9, 15, 'x', D / 2, 3.1);
box(frontG, 3.8, 1.2, 0.4, wallM, 0, 4.1, D / 2); box(frontG, 3.8, 0.8, 0.45, bandM, 0, 0.3, D / 2 + 0.1);
box(frontG, 3.8, 3.0, 0.06, glassM, 0, 1.1, D / 2 + 0.02).castShadow = false;
box(frontG, 0.1, 3.0, 0.14, frameM, 0, 1.1, D / 2 + 0.03); box(frontG, 3.9, 0.1, 0.2, frameM, 0, 4.0, D / 2 + 0.05);
box(frontG, 9, 0.2, 3.4, awnM, 0, 3.95, D / 2 + 1.7, { r: 0.04 }); box(frontG, 9.06, 0.07, 0.07, trimMF, 0, 3.93, D / 2 + 3.42, { cast: false });
for (const x of [-4.2, 4.2]) cyl(frontG, 0.07, 0.07, 3.95, frameM, x, 0, D / 2 + 3.2, 8);
glassWall(rightG, -10, 10, 'z', W / 2, 3.3);
} else shopFacade();
const roofG = new THREE.Group(); hq.add(roofG);
const roofM = fadeMat(new THREE.MeshStandardMaterial({ color: SHOP ? 0xe3d6c0 : 0xdde3e7, roughness: SHOP ? 0.8 : 0.45, metalness: SHOP ? 0 : 0.15 }));
const roofY = 0.3 + WALL_H;
if (SHOP) shopRoof();
slab(roofG, W + 1.2, D + 1.2, 0.3, 2.4, roofM, 0, roofY, 0, 0.1);
const hvac = fadeMat(new THREE.MeshStandardMaterial({ color: 0xaab3bc, roughness: 0.5, metalness: 0.5 }));
for (const x of [-10, -6]) { box(roofG, 3, 1.0, 2.2, hvac, x, roofY + 0.5, -4, { r: 0.08 }); cyl(roofG, 0.7, 0.7, 0.06, fadeMat(new THREE.MeshStandardMaterial({ color: 0x3b4450 })), x, roofY + 1.5, -4, 14); }
if (!SHOP) box(roofG, 6, 0.1, 4, fadeMat(new THREE.MeshStandardMaterial({ color: 0x9fc4d6, roughness: 0.1, transparent: true, opacity: 0.7 })), 8, roofY + 0.5, -2);
if (!SHOP) { const pent = fadeMat(new THREE.MeshPhysicalMaterial({ color: 0xa6d3e6, roughness: 0.04, transparent: true, opacity: 0.2, clearcoat: 1, envMapIntensity: 1.2 }));
  box(roofG, 10, 2.4, 5.6, pent, 9, roofY + 0.3, 2.8, { cast: false }); box(roofG, 10.3, 0.18, 5.9, roofM, 9, roofY + 2.7, 2.8); for (const px of [4, 9, 14]) box(roofG, 0.12, 2.4, 5.7, fadeMat(new THREE.MeshStandardMaterial({ color: 0xdfe8ee, roughness: 0.5, metalness: 0.1 })), px, roofY + 0.3, 2.8); }
if (!SHOP) (function fynupSign() {
  const SW = 12.4, SH = 5.0, k = 300, g0 = new THREE.Group(); g0.position.set(0, roofY + 3.7, D / 2 - 0.7); roofG.add(g0);
  // caisson sombre + liseré
  const panel = new THREE.Mesh(new THREE.BoxGeometry(SW + 0.6, SH + 0.6, 0.3), fadeMat(new THREE.MeshStandardMaterial({ color: TH.signPanel, roughness: 0.55, metalness: 0.05 }))); panel.position.z = -0.2; panel.castShadow = true; g0.add(panel);
  for (const sx of [-4.6, 4.6]) { const sup = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.4, 0.26), fadeMat(new THREE.MeshStandardMaterial({ color: 0x8a949e, roughness: 0.5, metalness: 0.3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))); sup.position.set(sx, -SH / 2 - 0.55, -0.2); g0.add(sup); }
  const mk = (halo) => { const cv = document.createElement('canvas'); cv.width = Math.round(SW * k * (halo ? 0.5 : 1)); cv.height = Math.round(SH * k * (halo ? 0.5 : 1)); const g = cv.getContext('2d'); const t = ptex(cv);
    const redraw = () => { g.clearRect(0, 0, cv.width, cv.height); g.save(); if (halo) { g.scale(0.5, 0.5); g.shadowColor = TH.glowS; g.shadowBlur = 40; } const W = SW * k, H = SH * k; for (let n = 0; n < (halo ? 3 : 1); n++) drawLogo(g, W / 2, H / 2, H * 0.74, W * 0.82, true); g.restore();
      if (!halo) { g.globalCompositeOperation = 'source-in'; const gr = g.createLinearGradient(0, 0, cv.width, 0); gr.addColorStop(0, TH.roofS[0]); gr.addColorStop(0.55, TH.roofS[1]); gr.addColorStop(1, TH.roofS[2]); g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-over'; } t.needsUpdate = true; };
    redraw(); LOGO.subs.push(redraw); return t; };
  const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
  const logoFs = 'uniform sampler2D map; uniform float uT; uniform float uOp; uniform float uHalo; varying vec2 vUv; void main(){ vec4 c = texture2D(map, vUv); float d = fract(vUv.x*0.85 + vUv.y*0.22 - uT*0.16); float band = smoothstep(0.0,0.05,d)*(1.0-smoothstep(0.05,0.22,d)); float pulse = 0.85 + 0.15*sin(uT*2.0); vec3 col = c.rgb*(uHalo>0.5 ? 1.0 : 1.05) + band*vec3(' + TH.band + ')*(uHalo>0.5 ? 1.4 : 1.1); float a = c.a*uOp*(uHalo>0.5 ? (0.55*pulse + band*0.6) : 1.0); gl_FragColor = vec4(col, a); }';
  const mkMat = (halo) => new THREE.ShaderMaterial({ uniforms: { map: { value: mk(halo) }, uT: { value: 0 }, uOp: { value: 1 }, uHalo: { value: halo ? 1 : 0 } }, vertexShader: vs, fragmentShader: logoFs, transparent: true, depthWrite: false, blending: halo ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false });
  const lm = mkMat(false), hm = mkMat(true);
  const lp = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), lm); lp.position.z = 0.02; g0.add(lp);
  const hp = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), hm); hp.position.z = 0.05; hp.visible = false; g0.add(hp);
  // liseré lumineux qui court autour du caisson
  const em = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uOp: { value: 1 } }, vertexShader: vs, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    fragmentShader: 'uniform float uT; uniform float uOp; varying vec2 vUv; void main(){ vec2 p = (vUv-0.5)*vec2(' + (SW + 0.5).toFixed(2) + ',' + (SH + 0.5).toFixed(2) + '); vec2 q = abs(p)-vec2(' + ((SW + 0.5) / 2 - 0.25).toFixed(2) + ',' + ((SH + 0.5) / 2 - 0.25).toFixed(2) + '); float d = length(max(q,0.0))+min(max(q.x,q.y),0.0)-0.25; float line = 1.0-smoothstep(0.0,0.05,abs(d)); float glow = exp(-abs(d)*9.0)*0.35; float a = atan(p.y,p.x)/6.2832+0.5; float ch = pow(0.5+0.5*sin(6.2832*(a*2.0 - uT*0.12)),6.0); float al = (line*(0.4+0.9*ch) + glow*(0.3+0.7*ch))*uOp; gl_FragColor = vec4(vec3(' + TH.rgb + ')*1.2, al); }' });
  const ep = new THREE.Mesh(new THREE.PlaneGeometry(SW + 0.5, SH + 0.5), em); ep.position.z = 0.03; g0.add(ep);
  // petit projecteur au sol qui éclaire l'enseigne
  signTick = (dt, t) => { const o = roofM.opacity; for (const m of [lm, hm, em]) { m.uniforms.uT.value = t; m.uniforms.uOp.value = o; } g0.visible = o > 0.02; };
})();

/* ---- intérieur ---- */
const interior = new THREE.Group(); scene.add(interior);
box(interior, W, 0.05, D, 0xe9e2d6, 0, 0.3, 0);
const PH = SHOP ? 1.05 : 2.2;
const PART = new THREE.MeshPhysicalMaterial({ color: 0xe6f6fa, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.34, clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false });
function wallSeg(x1, z1, x2, z2) {
  const w = Math.abs(x2 - x1) || 0.3, d = Math.abs(z2 - z1) || 0.3, cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
  box(interior, w, PH, d, PART, cx, FLOOR_Y, cz);
  if (Math.abs(x2 - x1) < 0.4) { box(interior, 0.34, 0.1, d + 0.02, SHOP ? 0xd9a24f : TH.fx, cx, SHOP ? FLOOR_Y + PH - 0.08 : FLOOR_Y + 1.05, cz, { cast: false }); }
  else box(interior, w + 0.02, 0.1, 0.34, SHOP ? 0xd9a24f : TH.fx, cx, SHOP ? FLOOR_Y + PH - 0.08 : FLOOR_Y + 1.05, cz, { cast: false });
}
for (const x of [-5, 5]) { wallSeg(x, -10, x, -6.3); wallSeg(x, -3.7, x, -1.3); wallSeg(x, 1.3, x, 3.7); wallSeg(x, 6.3, x, 10); }
wallSeg(-15, 0, -11.3, 0); wallSeg(-8.7, 0, -1.3, 0); wallSeg(1.3, 0, 8.7, 0); wallSeg(11.3, 0, 15, 0);
// montants de porte
for (const [x, z] of [[-5, -6.3], [-5, -3.7], [-5, 1.3], [-5, 3.7], [5, -6.3], [5, -3.7], [5, 1.3], [5, 3.7]]) box(interior, 0.4, PH, 0.16, 0x26323d, x, FLOOR_Y, z, { roughness: 0.4, metalness: 0.4 });

/* ---- personnages ---- */
const workers = [];
const SKIN = [0xf1c9a5, 0xe0ac85, 0xc68863, 0x8d5a3b, 0xf6d7b8], HAIR = [0x2b2118, 0x5a3b25, 0x8a6a3c, 0x1a1a1a, 0xb8803c, 0x7a7a7a], TOPS = [TH.deep, 0x4f5b6b, 0xf08c3a, 0x7a6cc4, 0x2f9e6e, 0xd45d79, 0xf2f2f2, 0x2a4d8f], PANTS = [0x2b3440, 0x3b4a5c, 0x5a4a3c, 0x1f2a37];
const capsule = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
function person(parent, x, z, o = {}) {
  const skin = 0xe9e4dc, hair = 0xe9e4dc, top = o.top ?? rpick(TOPS), pants = rpick(PANTS);
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = o.face ?? 0; parent.add(g);
  const hipY = o.sit ? 0.52 : 0.9;
  const hips = new THREE.Group(); hips.position.y = hipY; g.add(hips);
  const part = (geo, m, px, py, pz, p) => { const me = new THREE.Mesh(geo, m); me.position.set(px, py, pz); me.castShadow = true; me.receiveShadow = true; p.add(me); return me; };
  part(bgeo(0.42, 0.56, 0.23, 0.115), mat(top, { roughness: 0.7 }), 0, 0.3, 0, hips);
  part(bgeo(0.38, 0.22, 0.22, 0.1), mat(pants), 0, 0.0, 0, hips);
  const neck = part(capsule(0.05, 0.08), mat(skin), 0, 0.62, 0, hips);
  const head = new THREE.Group(); head.position.y = 0.78; hips.add(head);
  const hm = part(new THREE.SphereGeometry(0.15, 24, 18), mat(skin, { roughness: 0.55 }), 0, 0, 0, head); hm.scale.set(0.92, 1.1, 1);
  const limbs = {};
  for (const s of [-1, 1]) {
    const th = new THREE.Group(); th.position.set(s * 0.11, -0.02, 0); hips.add(th);
    part(capsule(0.085, 0.3), mat(pants), 0, -0.22, 0, th);
    const sh = new THREE.Group(); sh.position.y = -0.44; th.add(sh);
    part(capsule(0.07, 0.3), mat(pants), 0, -0.21, 0, sh); part(bgeo(0.12, 0.08, 0.26, 0.04), mat(0xf2f4f5, { roughness: 0.4 }), 0, -0.45, 0.04, sh);
    const ua = new THREE.Group(); ua.position.set(s * 0.285, 0.52, 0); hips.add(ua); part(new THREE.SphereGeometry(0.066, 14, 10), mat(top, { roughness: 0.7 }), 0, 0, 0, ua);
    part(capsule(0.058, 0.22), mat(top, { roughness: 0.8 }), 0, -0.17, 0, ua);
    const fa = new THREE.Group(); fa.position.y = -0.33; ua.add(fa);
    part(capsule(0.05, 0.2), mat(skin), 0, -0.15, 0, fa);
    limbs[s] = { th, sh, ua, fa };
  }
  const w = { g, hips, head, limbs, sit: !!o.sit, stand: !!o.stand, wps: o.wps, i: 0, wait: Math.random() * 2, speed: o.speed || 1.05, ph: Math.random() * 6, walk: 0, hipY, baker: o.baker || null, helmet: !!o.helmet, out: !!o.out };
  if (o.sit) for (const s of [-1, 1]) { limbs[s].th.rotation.x = -Math.PI / 2 + 0.05; limbs[s].sh.rotation.x = Math.PI / 2 - 0.1; limbs[s].ua.rotation.x = -0.85; limbs[s].fa.rotation.x = -0.75; }
  workers.push(w); return w;
}

/* ---- mains articulées : le maillage « moufle » du GLB est retiré, remplacé par une vraie main (paume + 4 doigts à 3 phalanges + pouce) ---- */
const HAND_GEO = {};
function buildHandGeo(side) {
  const L = side === 'L', one = new THREE.Vector3(1, 1, 1), geos = [];
  const seg = (a, b, r, sc) => { const d = b.clone().sub(a), len = d.length(); const g = new THREE.CapsuleGeometry(r, Math.max(0.001, len - 2 * r), 4, 10); if (sc) g.scale(sc[0], sc[1], sc[2]); g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), one)); geos.push(g); };
  const V3 = (u, v, t) => new THREE.Vector3(u, v, t);
  { const g = new THREE.CapsuleGeometry(0.027, 0.05, 4, 12); g.rotateZ(-Math.PI / 2); g.scale(1, 0.78, 1); g.translate(-0.012, 0, 0); geos.push(g); }            // poignet
  { const g = new RoundedBoxGeometry(0.096, 0.028, 0.082, 3, 0.012); g.translate(0.052, 0, 0.0); geos.push(g); }                                              // paume
  const F = [{ t: 0.031, l: [0.041, 0.024, 0.021], r: 0.0088, sp: 0.07 }, { t: 0.011, l: [0.046, 0.028, 0.022], r: 0.009, sp: 0.01 }, { t: -0.009, l: [0.042, 0.026, 0.021], r: 0.0085, sp: -0.05 }, { t: -0.027, l: [0.033, 0.019, 0.018], r: 0.0075, sp: -0.12 }];
  const CURL = [0.15, 0.45, 0.3];
  for (const f of F) { let p = V3(0.093, 0.002, f.t), th = 0; for (let i = 0; i < 3; i++) { th += CURL[i]; const q = p.clone().add(V3(Math.cos(th), Math.sin(th), f.sp * 0.6).normalize().multiplyScalar(f.l[i])); seg(p, q, f.r * (1 - i * 0.08)); p = q; } }
  { let p = V3(0.02, 0.012, 0.034); const dirs = [V3(0.78, 0.32, 0.55), V3(0.82, 0.42, 0.32), V3(0.78, 0.62, 0.18)], len = [0.04, 0.032, 0.027]; for (let i = 0; i < 3; i++) { const q = p.clone().add(dirs[i].clone().normalize().multiplyScalar(len[i])); seg(p, q, 0.0112 - i * 0.0012); p = q; } }
  // repère local de l'os de la main : doigts le long de l'avant-bras (pose A du modèle), paume vers le corps, pouce vers l'avant (+z)
  const Fv = new THREE.Vector3(L ? 0.65 : -0.65, -0.76, 0).normalize(), Pv = new THREE.Vector3(L ? -0.76 : 0.76, -0.65, 0).normalize(), Tv = new THREE.Vector3(0, 0, 1);
  const M = new THREE.Matrix4().makeBasis(Fv, Pv, Tv), flip = M.determinant() < 0;
  const ng = geos.map((g0) => { g0.deleteAttribute('uv'); g0.applyMatrix4(M); const g = g0.index ? g0.toNonIndexed() : g0; g.deleteAttribute('uv');
    if (flip) for (const k of ['position', 'normal']) { const at = g.attributes[k], ar = at.array; for (let i = 0; i < at.count; i += 3) for (let c = 0; c < 3; c++) { const t = ar[(i + 1) * 3 + c]; ar[(i + 1) * 3 + c] = ar[(i + 2) * 3 + c]; ar[(i + 2) * 3 + c] = t; } }
    return g; });
  const out = mergeGeometries(ng); geos.forEach((g) => g.dispose());
  return { geo: out, F: Fv, P: Pv, T: Tv };
}
function stripMitten(scene) {
  if (scene.userData.noMitten) return; scene.userData.noMitten = true;
  scene.traverse((o) => {
    if (!o.isSkinnedMesh || !/Skin/i.test(o.material.name || '')) return;
    const gm = o.geometry, J = gm.attributes.skinIndex, W = gm.attributes.skinWeight, names = o.skeleton.bones.map((b) => b.name);
    const hb = [names.indexOf('Hand_L'), names.indexOf('Hand_R')], isH = new Uint8Array(gm.attributes.position.count);
    for (let i = 0; i < isH.length; i++) { let w = 0; for (let k = 0; k < 4; k++) if (hb.includes(J.getComponent(i, k))) w += W.getComponent(i, k); isH[i] = w > 0.5 ? 1 : 0; }
    const ix = gm.index.array, keep = []; for (let i = 0; i < ix.length; i += 3) if (!isH[ix[i]] && !isH[ix[i + 1]] && !isH[ix[i + 2]]) keep.push(ix[i], ix[i + 1], ix[i + 2]);
    gm.setIndex(keep);
  });
}
function addHands(m, bone) {
  let skin = null; m.traverse((o) => { if (o.isSkinnedMesh && /Skin/i.test(o.material.name || '')) skin = o.material; }); if (!skin) return;
  const hm = skin.clone();
  for (const s of ['L', 'R']) { const hd = bone('Hand_' + s); if (!hd) continue; const H = HAND_GEO[s] || (HAND_GEO[s] = buildHandGeo(s)); const me = new THREE.Mesh(H.geo, hm); me.castShadow = true; me.receiveShadow = true; me.name = 'hand_' + s; hd.add(me); hd.userData.hand = H; }
}

/* ---- personnages réalistes (vinish.dev, CC BY 4.0) : remplacent les mannequins une fois chargés ---- */
const PEOPLE_URLS = PPL_BM ? [PPL_BM] : [];
/* avatars : le personnel de bureau, puis (boulangerie) les boulangers en tablier noir. Les entrées vides sont retirées du build du secteur (poids). */
const _AVS = [[AV_W1, true, 'Léa'], [AV_M, false, 'Nathan'], [AV_W3, true, 'Emma'], [AV_M2, false, 'Hugo'], [AV_W2, true, 'Julie'], [AV_W4, true, 'Camille'], [AV_M3, false, 'Louis'], [AV_T1, false, 'Gabriel']].filter((a) => a[0]);
const _BKS = [[BK_M1, false, 'Julien'], [BK_F1, true, 'Manon'], [BK_M2, false, 'Théo']].filter((a) => a[0]);
const TRIPO_URLS = [..._AVS, ..._BKS].map((a) => a[0]), TRIPO_FEM = [..._AVS, ..._BKS].map((a) => a[1]), AV_NAMES = [..._AVS, ..._BKS].map((a) => a[2]);
const BK_IDX = _BKS.map((_, i) => _AVS.length + i), MESHY_SET = new Set([AV_W4, AV_M3, AV_T1, BK_M1, BK_F1, BK_M2]);
const PEOPLE_MIXERS = [];
/* pauses : de temps en temps un collaborateur se lève, marche vers un coin de la salle, y reste un moment puis revient s'asseoir (même pose, même chaise) */
function walkTick(w, t, dt) {
  const k = w.sk, st = w.brk || (w.brk = { s: 'sit', next: 12 + (w.ph % 6) * 9 });
  const go = (tx, tz) => { const dx = tx - w.g.position.x, dz = tz - w.g.position.z, d = Math.hypot(dx, dz); if (d < 0.08) return true; const sp = Math.min(d, 1.05 * dt); w.g.position.x += (dx / d) * sp; w.g.position.z += (dz / d) * sp; const a = Math.atan2(dx, dz); let da = a - w.g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); w.g.rotation.y += da * Math.min(1, dt * 8); return false; };
  if (st.s === 'sit') {
    if (mode !== 'int' || enterT < 0.9 || t < st.next) return false;
    st.s = 'out'; st.i = 0; st.home = w.g.position.clone(); st.hr = w.g.rotation.y; const hx = st.home.x, hz = st.home.z, sd = Math.random() < 0.5 ? -1 : 1;
    const cx = (v) => Math.max(-4.1, Math.min(4.1, v)); st.wp = [[cx(hx - 0.9), Math.min(4.0, hz + 1.3)], [cx(hx - 0.9 + sd * 1.3), Math.min(4.0, hz + 2.3)]];
    k.rest.forEach(([b, q]) => b.quaternion.copy(q)); k.m.position.y = 0;
    k.walk.reset().play(); k.idle.reset().play(); return true;
  }
  let moving = false;
  if (st.s === 'out') { const gr = go(st.wp[st.i][0], st.wp[st.i][1]); if (gr === -1) { st.s = 'stay'; st.until = t + 1.2; st.i = st.i - 1; mode = 'stand'; } else if (gr) { if (++st.i >= st.wp.length) { st.s = 'stay'; st.until = t + 4 + Math.random() * 6; } } else moving = true; }
  else if (st.s === 'stay') { if (t > st.until) { st.s = 'back'; st.i = st.wp.length - 1; } }
  else if (st.s === 'back') { const tg = st.i >= 0 ? st.wp[st.i] : [st.home.x, st.home.z]; const gb = go(tg[0], tg[1]); if (gb === -1) { st.i = -2; } if (gb) { if (--st.i < -1) { k.mx.stopAllAction(); k.sitQ.forEach(([b, q]) => b.quaternion.copy(q)); k.m.position.y = k.sitY; w.g.position.copy(st.home); w.g.rotation.y = st.hr; st.s = 'sit'; st.next = t + 35 + Math.random() * 60; return false; } } else moving = true; }
  k.idle.setEffectiveWeight(moving ? 0 : 1); k.walk.setEffectiveWeight(moving ? 1 : 0); k.mx.update(dt * (moving ? 1 : 1)); return true;
}
/* ---- avatars « haut de gamme » (Tripo, squelette Mixamo) : poses calculées par visée d'os (aucune animation embarquée) ---- */
const TP_S = 1.72, _tv1 = new THREE.Vector3(), _tv2 = new THREE.Vector3(), _tq1 = new THREE.Quaternion(), _tq2 = new THREE.Quaternion(), _tq3 = new THREE.Quaternion(), _tWQ = new THREE.Quaternion();
function tpAim(b, c, d) { /* oriente l'os b pour que le segment b→c pointe vers d (monde) */
  b.updateWorldMatrix(true, false); c.updateWorldMatrix(true, false); b.getWorldPosition(_tv1); c.getWorldPosition(_tv2); _tv2.sub(_tv1).normalize();
  _tq1.setFromUnitVectors(_tv2, d); b.getWorldQuaternion(_tq2); _tq2.premultiply(_tq1); b.parent.getWorldQuaternion(_tq3).invert(); b.quaternion.copy(_tq2.premultiply(_tq3)); b.updateMatrixWorld(true);
}
/* rotation d'un os autour de la verticale du monde (bassin / buste qui se contre-tournent à la marche) */
function tpYaw(b, ang) { if (!b) return; b.updateWorldMatrix(true, false); b.getWorldQuaternion(_tq2); _tq1.setFromAxisAngle(_tv1.set(0, 1, 0), ang); _tq2.premultiply(_tq1); b.parent.getWorldQuaternion(_tq3).invert(); b.quaternion.copy(_tq2.premultiply(_tq3)); b.updateMatrixWorld(true); }
const _tD = new THREE.Vector3();
function tpDir(x, y, z) { return _tD.set(x, y, z).normalize().applyQuaternion(_tWQ); } /* direction exprimée dans le repère du personnage (z devant, x gauche, y haut) */
function tpPose(w, mode, ph, t) {
  const k = w.tp, B = k.b, m = k.m; for (const [b, q] of k.rest) b.quaternion.copy(q); m.updateMatrixWorld(true);
  k.wrap.updateMatrixWorld(true); k.wrap.getWorldQuaternion(_tWQ);
  const sgn = (s) => (s === 'L' ? 1 : -1) * k.sg;
  const sit = mode === 'sit';
  m.position.y = sit ? 0.55 - k.hipH : (mode === 'walk' ? Math.abs(Math.cos(ph)) * 0.025 : 0);
  if (mode === 'walk') { const yw = Math.sin(ph) * 0.13; tpYaw(B.Hips, yw); tpYaw(B.Spine, -yw * 1.5); tpYaw(B.Spine1 || B.Spine01, -yw * 0.6); }
  for (const s of ['L', 'R']) {
    const sx = sgn(s), U = B[(s === 'L' ? 'Left' : 'Right') + 'UpLeg'], Lg = B[(s === 'L' ? 'Left' : 'Right') + 'Leg'], F = B[(s === 'L' ? 'Left' : 'Right') + 'Foot'], T = B[(s === 'L' ? 'Left' : 'Right') + 'ToeBase'];
    let th = 0, kb = 0; if (mode === 'walk') { const p = ph + (s === 'L' ? 0 : Math.PI); th = Math.sin(p) * 0.5; kb = Math.max(0, -Math.cos(p)) * 0.7; }
    if (sit) { tpAim(U, Lg, tpDir(sx * 0.12, -0.03, 1)); tpAim(Lg, F, tpDir(sx * 0.03, -1, 0.06)); tpAim(F, T, tpDir(0, -0.25, 1)); }
    else { tpAim(U, Lg, tpDir(sx * 0.03, -Math.cos(th), Math.sin(th))); tpAim(Lg, F, tpDir(0, -Math.cos(th - kb), Math.sin(th - kb))); tpAim(F, T, tpDir(0, -0.22, 1)); }
  }
  for (const s of ['L', 'R']) {
    const sx = sgn(s), A = B[(s === 'L' ? 'Left' : 'Right') + 'Arm'], FA = B[(s === 'L' ? 'Left' : 'Right') + 'ForeArm'], H = B[(s === 'L' ? 'Left' : 'Right') + 'Hand'], M = B[(s === 'L' ? 'Left' : 'Right') + 'HandMiddle1'];
    if (sit && w.handT) { /* IK à deux segments : le poignet vient sur le clavier */
      A.updateWorldMatrix(true, false); const S = k.wrap.worldToLocal(A.getWorldPosition(new THREE.Vector3())), a = k.la, b2 = k.lf;
      const ty = w.handT[1] + Math.sin(t * 9 + w.ph + (s === 'L' ? 0 : 2)) * 0.006, T = new THREE.Vector3(w.handT[0] + sx * 0.1, ty, w.handT[2]);
      const v = T.clone().sub(S), dd = Math.min(v.length(), a + b2 - 0.002), u = v.normalize(), xx = (a * a - b2 * b2 + dd * dd) / (2 * dd), hh = Math.sqrt(Math.max(0, a * a - xx * xx));
      const pole = new THREE.Vector3(sx * 0.6, -1, -0.3); pole.addScaledVector(u, -pole.dot(u)).normalize();
      const E = S.clone().addScaledVector(u, xx).addScaledVector(pole, hh), Tt = S.clone().addScaledVector(u, dd);
      tpAim(A, FA, E.clone().sub(S).normalize().applyQuaternion(_tWQ)); tpAim(FA, H, Tt.clone().sub(E).normalize().applyQuaternion(_tWQ)); if (M) tpAim(H, M, tpDir(-sx * 0.08, -0.2, 1));
    } else {
      const sw = mode === 'walk' ? -Math.sin(ph + (s === 'L' ? 0 : Math.PI)) * 0.45 : 0, bd = mode === 'walk' ? 0.35 : 0.12;
      tpAim(A, FA, tpDir(sx * 0.14, -Math.cos(sw), Math.sin(sw))); tpAim(FA, H, tpDir(sx * 0.1, -Math.cos(sw + bd), Math.sin(sw + bd))); if (M) tpAim(H, M, tpDir(sx * 0.06, -1, 0.1));
    }
  }
  if (B.Head && (B.HeadTop_End || B.head_end)) tpAim(B.Head, B.HeadTop_End || B.head_end, tpDir(0, 1, 0.05 + Math.sin(t * 0.9 + w.ph) * 0.03));
}
/* collisions : boîtes d'encombrement du mobilier de chaque salle (repère local de la salle) */
function roomObst(R) {
  if (R.obst) return R.obst; R.obst = []; const own = new Set(); workers.forEach((x) => x.g.traverse((o) => own.add(o)));
  R.group.updateWorldMatrix(true, true); const bb = new THREE.Box3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  R.c.traverse((o) => { if (!o.isMesh || own.has(o) || !o.geometry || !o.visible) return; bb.setFromObject(o); if (bb.isEmpty()) return; a.copy(bb.min); b.copy(bb.max); R.group.worldToLocal(a); R.group.worldToLocal(b);
    const h = b.y - a.y, dx = b.x - a.x, dz = b.z - a.z; if (h < 0.25 || a.y > 0.7 || dx * dz < 0.1 || dx > 7 || dz > 7) return; R.obst.push([a.x, b.x, a.z, b.z]); });
  return R.obst;
}
const inBox = (b, x, z, m) => x > b[0] - m && x < b[1] + m && z > b[2] - m && z < b[3] + m;
function blockedAt(w, x, z) { const R = w.rm; if (!R || !R.obst) return false; const p = w.g.position; for (const b of R.obst) if (inBox(b, x, z, 0.3) && !inBox(b, p.x, p.z, 0.3)) return true; return false; }
function segBlocked(w, x1, z1) { const R = w.rm; if (!R || !R.obst) return false; const p = w.g.position, n = Math.ceil(Math.hypot(x1 - p.x, z1 - p.z) / 0.2); for (let i = 1; i <= n; i++) { const x = p.x + ((x1 - p.x) * i) / n, z = p.z + ((z1 - p.z) * i) / n; for (const b of R.obst) if (inBox(b, x, z, 0.3) && !inBox(b, p.x, p.z, 0.3)) return true; } return false; }
function tpTick(w, t, dt) {
  const k = w.tp; let moving = false;
  if (w.rm && !w.rm.obst && t > 7) roomObst(w.rm);
  const go = (tx, tz) => { const dx = tx - w.g.position.x, dz = tz - w.g.position.z, d = Math.hypot(dx, dz); if (d < 0.08) return true; const sp = Math.min(d, w.speed * dt); if (blockedAt(w, w.g.position.x + (dx / d) * sp, w.g.position.z + (dz / d) * sp)) return -1; w.g.position.x += (dx / d) * sp; w.g.position.z += (dz / d) * sp; const a = Math.atan2(dx, dz); let da = a - w.g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); w.g.rotation.y += da * Math.min(1, dt * 8); return false; };
  let mode = k.sit ? 'sit' : 'stand';
  if (k.sit && w.canWalk) {
    const st = w.brk || (w.brk = { s: 'sit', next: 14 + (w.ph % 6) * 9 });
    if (st.s === 'sit') { if (mode3d() && t >= st.next) { st.s = 'out'; st.i = 0; st.home = w.g.position.clone(); st.hr = w.g.rotation.y; const hx = st.home.x, hz = st.home.z, sd = Math.random() < 0.5 ? -1 : 1, cx = (v) => Math.max(-4.1, Math.min(4.1, v)); st.wp = [[cx(hx - 0.9), Math.min(4.0, hz + 1.3)], [cx(hx - 0.9 + sd * 1.3), Math.min(4.0, hz + 2.3)]]; } }
    if (st.s === 'out') { const gr = go(st.wp[st.i][0], st.wp[st.i][1]); if (gr === -1) { st.s = 'stay'; st.until = t + 1.2; st.i = st.i - 1; mode = 'stand'; } else if (gr) { if (++st.i >= st.wp.length) { st.s = 'stay'; st.until = t + 4 + Math.random() * 6; } } else moving = true; mode = moving ? 'walk' : 'stand'; }
    else if (st.s === 'stay') { mode = 'stand'; if (t > st.until) { st.s = 'back'; if (st.i >= st.wp.length) st.i = st.wp.length - 1; } }
    else if (st.s === 'back') { const tg = st.i >= 0 ? st.wp[st.i] : [st.home.x, st.home.z]; const gb = go(tg[0], tg[1]); if (gb === -1) { st.i = -2; } if (gb) { if (--st.i < -1) { w.g.position.copy(st.home); w.g.rotation.y = st.hr; st.s = 'sit'; st.next = t + 35 + Math.random() * 60; mode = 'sit'; } else mode = 'stand'; } else { moving = true; mode = 'walk'; } }
  } else if (!k.sit && w.wps) {
    if (w.wait > 0) w.wait -= dt;
    else { const [tx, tz] = w.wps[w.i]; if (w.rm && w.rm.obst && segBlocked(w, tx, tz)) { w.i = (w.i + 1) % w.wps.length; w.wait = 0.6; } else { const gr = go(tx, tz); if (gr === -1) { w.i = (w.i + 1) % w.wps.length; w.wait = 0.6; } else if (gr) { w.i = (w.i + 1) % w.wps.length; w.wait = 1.2 + Math.random() * 2.5; } else moving = true; } }
    if (moving) mode = 'walk';
  }
  if (moving) w.walk += dt * w.speed * 6.2;
  if (!moving && mode === k.last && (k.fr = (k.fr || 0) + 1) % 3) return; k.last = mode;
  tpPose(w, mode, w.walk, t);
}
const mode3d = () => mode === 'int' && enterT >= 0.9;
const _rmUsed = {}, _lastP = {}, _cnt = {}; let _bkN = 0;
function weldNormals(geo) { /* normales lissées par position (les .glb Meshy sont livrés sans normales pour alléger) */
  if (geo.getAttribute('normal') || geo.userData.nrm) return; geo.userData.nrm = 1;
  const P = geo.getAttribute('position'), I = geo.index, n = P.count, key = new Map(), id = new Uint32Array(n), acc = [];
  for (let i = 0; i < n; i++) { const k = P.getX(i) + ',' + P.getY(i) + ',' + P.getZ(i); let g = key.get(k); if (g === undefined) { g = acc.length / 3; key.set(k, g); acc.push(0, 0, 0); } id[i] = g; }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nn = new THREE.Vector3();
  const tri = (i0, i1, i2) => { a.fromBufferAttribute(P, i0); b.fromBufferAttribute(P, i1); c.fromBufferAttribute(P, i2); nn.crossVectors(b.sub(a), c.sub(a)); for (const q of [i0, i1, i2]) { const g = id[q] * 3; acc[g] += nn.x; acc[g + 1] += nn.y; acc[g + 2] += nn.z; } };
  if (I) for (let i = 0; i < I.count; i += 3) tri(I.getX(i), I.getX(i + 1), I.getX(i + 2)); else for (let i = 0; i < n; i += 3) tri(i, i + 1, i + 2);
  const N = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const g = id[i] * 3; nn.set(acc[g], acc[g + 1], acc[g + 2]).normalize(); N[i * 3] = nn.x; N[i * 3 + 1] = nn.y; N[i * 3 + 2] = nn.z; }
  geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
}
/* toque de boulanger (os de la tête) */
function headRig(k) { /* repère local de la tête : Y vers le haut, Z vers l'avant, en mètres, aligné sur l'os quelle que soit l'orientation de ses axes */
  const hd = k.b.Head; if (!hd) return null;
  const inv = new THREE.Matrix4().copy(k.wrap.matrixWorld).invert(); hd.updateWorldMatrix(true, false);
  const sc = new THREE.Vector3(), q = new THREE.Quaternion(), pp = new THREE.Vector3(); hd.matrixWorld.decompose(pp, q, sc);
  const d = [0, 1, 2].map((i) => new THREE.Vector3(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0).transformDirection(hd.matrixWorld).transformDirection(inv));
  const up = [0, 1, 2].sort((a, b) => Math.abs(d[b].y) - Math.abs(d[a].y))[0], rest = [0, 1, 2].filter((i) => i !== up), fw = Math.abs(d[rest[0]].z) >= Math.abs(d[rest[1]].z) ? rest[0] : rest[1], us = d[up].y < 0 ? -1 : 1, fs = d[fw].z < 0 ? -1 : 1;
  const e = (i, sgn = 1) => { const v = new THREE.Vector3(); v.setComponent(i, sgn); return v; };
  const Y = e(up, us), Z = e(fw, fs), X = new THREE.Vector3().crossVectors(Y, Z);
  const g = new THREE.Group(); g.setRotationFromMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); g.scale.setScalar(1 / sc.x); hd.add(g); return g;
}
function addToque(w, k) { /* vraie toque de chef : bandeau, corps évasé, dessus bombé (réutilisable : restaurant) */
  const g = headRig(k); if (!g) return;
  const M = new THREE.MeshStandardMaterial({ color: 0xfbfbf8, roughness: 0.9 });
  const add = (geo, y, sy = 1) => { const m = new THREE.Mesh(geo, M); m.position.y = y; m.scale.y = sy; m.castShadow = true; g.add(m); return m; };
  add(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 20), 0.175);
  add(new THREE.CylinderGeometry(0.108, 0.1, 0.07, 20), 0.235);
  add(new THREE.SphereGeometry(0.135, 20, 12), 0.3, 0.62);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), M); m.position.set(Math.cos(a) * 0.1, 0.285, Math.sin(a) * 0.1); m.scale.set(1, 0.9, 1); g.add(m); }
}
/* tenue de chantier (secteur Service) : gilet haute visibilité et casque, accrochés aux os pour suivre toutes les poses */
let _wwMats = null;
function addWorkwear(w, k, hasJacket) {
  const B = k.b; const CH = B.Spine1 || B.Spine01; if (!CH || !B.Head) return;
  if (!_wwMats) _wwMats = { vest: new THREE.MeshStandardMaterial({ color: 0xff8a1e, roughness: 0.75, side: THREE.DoubleSide }), strip: new THREE.MeshStandardMaterial({ color: 0xe6ecef, roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide }), helm: new THREE.MeshStandardMaterial({ color: 0xffd21f, roughness: 0.4 }) };
  const inv = new THREE.Matrix4().copy(k.wrap.matrixWorld).invert();
  const axes = (bn) => { bn.updateWorldMatrix(true, false); const s = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Vector3(); bn.matrixWorld.decompose(p, q, s);
    const d = [0, 1, 2].map((i) => new THREE.Vector3(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0).transformDirection(bn.matrixWorld).transformDirection(inv));
    const up = [0, 1, 2].sort((a, b) => Math.abs(d[b].y) - Math.abs(d[a].y))[0], rest = [0, 1, 2].filter((i) => i !== up), fw = Math.abs(d[rest[0]].z) >= Math.abs(d[rest[1]].z) ? rest[0] : rest[1], sd = rest.find((i) => i !== fw);
    return { s: s.x, up, fw, sd, sgn: d[up].y < 0 ? -1 : 1 }; };
  const fit = (bn, m, dim, off) => { const a = axes(bn), v = [0, 0, 0], o = [0, 0, 0]; v[a.up] = dim[1] / a.s; v[a.fw] = dim[0] / a.s; v[a.sd] = dim[2] / a.s; o[a.up] = off[1] * a.sgn / a.s; o[a.fw] = off[0] / a.s; m.scale.set(v[0], v[1], v[2]); m.position.set(o[0], o[1], o[2]); bn.add(m); return m; };
  if (!hasJacket) { const body = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.04, 1, 18, 1, true), _wwMats.vest); body.castShadow = false; fit(CH, body, [0.14, 0.46, 0.2], [0, 0.06, 0]);
  for (const y of [-0.08, 0.1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(1.015, 1.035, 1, 18, 1, true), _wwMats.strip); fit(CH, st, [0.142, 0.035, 0.203], [0, 0.06 + y, 0]); } }
  const hg = headRig(k); if (hg) { /* casque de chantier : calotte, visière avant et arête centrale, posés sur le haut du crâne */
    const hm = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), _wwMats.helm); hm.scale.set(0.128, 0.1, 0.135); hm.position.set(0, 0.145, -0.005); hm.castShadow = true; hg.add(hm);
    const br = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 22), _wwMats.helm); br.scale.set(0.138, 0.012, 0.142); br.position.set(0, 0.146, -0.002); hg.add(br);
    const vz = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.012, 0.06), _wwMats.helm); vz.position.set(0, 0.148, 0.125); hg.add(vz);
    const rd = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.2), _wwMats.helm); rd.position.set(0, 0.243, -0.005); hg.add(rd); }
}
function tpSetup(w, n, src, fem) {
  const m = skClone(src.scene), wrap = new THREE.Group(); wrap.add(m); w.g.add(wrap); m.scale.setScalar(src.meshy ? 1 : TP_S); m.rotation.y = src.meshy ? 0 : -Math.PI / 2;
  m.traverse((o) => { if (o.isMesh) { if (src.meshy && o.geometry) weldNormals(o.geometry); o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (o.material) { o.material = o.material.clone(); o.material.envMapIntensity = 0.45; o.material.metalness = 0; o.material.roughness = Math.max(0.6, o.material.roughness ?? 0.6); } } });
  const B = {}, rest = []; m.traverse((o) => { if (o.isBone) { B[o.name.replace(/^mixamorig:?/, '')] = o; rest.push([o, o.quaternion.clone()]); } });
  m.updateWorldMatrix(true, true); wrap.updateWorldMatrix(true, true);
  const P = (b) => wrap.worldToLocal(b.getWorldPosition(new THREE.Vector3()));
  const k = { m, wrap, b: B, rest, hipH: P(B.Hips).y, sg: P(B.LeftArm).x >= 0 ? 1 : -1, la: P(B.LeftArm).distanceTo(P(B.LeftForeArm)), lf: P(B.LeftForeArm).distanceTo(P(B.LeftHand)), sit: !!w.sit, fem };
  w.tp = k; w.fem = k.fem; w.hips.visible = false; tpPose(w, k.sit ? 'sit' : 'stand', 0, 0);
  if (SX.trade && (w.tech || w.rmk === 'stock')) addWorkwear(w, k, !!src.meshy);
}
Promise.all([...PEOPLE_URLS.map((u) => new Promise((ok) => new GLTFLoader().load(u, (g) => ok(g), undefined, () => ok(null)))), ...TRIPO_URLS.map((u) => new Promise((ok) => { const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder); l.load(u, (g) => { g.meshy = MESHY_SET.has(u); ok(g); }, undefined, (e) => { console.error('TRIPO', e && e.message); ok(null); }); }))]).then((all) => {
  const gs = all.slice(0, PEOPLE_URLS.length), TG = all.slice(PEOPLE_URLS.length).filter(Boolean); window.__TP_SRC = TG;
  window.__PPL_SRC = gs; const G = gs.filter(Boolean); if (!G.length && !TG.length) return; G.forEach((g) => stripMitten(g.scene)); const GI = gs.map((g, i) => (g ? i : -1)).filter((i) => i >= 0);
  const _lucas = workers[0]; if (_lucas && !_lucas.baker && !_lucas.helmet && _lucas.g.parent) { _lucas.g.parent.remove(_lucas.g); _lucas.gone = true; }
  workers.forEach((w, n) => {
    if (w.gone) return;
    if (TG.length && !w.helmet && (!w.baker || BK_IDX.length)) { const R0 = Object.values(rooms).findIndex((q) => q.c === w.g.parent); w.rm = R0 >= 0 ? Object.values(rooms)[R0] : null; w.rmk = R0 >= 0 ? Object.keys(rooms)[R0] : '?'; window.__W = workers; const TI = TRIPO_URLS.indexOf(AV_T1), pool = TG.map((_, i) => i).filter((i) => i !== TI && !BK_IDX.includes(i)); let ai = n % TG.length;
      if (w.baker) { ai = BK_IDX[(_bkN++) % BK_IDX.length]; w.nick = AV_NAMES[ai]; w.tpi = ai; tpSetup(w, n, TG[ai], TRIPO_FEM[ai]); if (w.baker !== 'shop') addToque(w, w.tp); return; }
      if (w.tech && TI >= 0 && TI < TG.length) ai = TI;
      else if (R0 >= 0) { const used = (_rmUsed[R0] = _rmUsed[R0] || new Set()), want = w.sit ? 'stand' : 'sit'; /* un avatar assis ici sera debout ailleurs (et inversement) */ const cand = pool.filter((i) => !used.has(i)); cand.sort((a, b) => ((_cnt[a] || 0) - (_cnt[b] || 0)) || ((_lastP[a] === want ? 0 : 1) - (_lastP[b] === want ? 0 : 1)) || (((a - R0 * 3) % pool.length + pool.length) % pool.length - ((b - R0 * 3) % pool.length + pool.length) % pool.length)); ai = cand.length ? cand[0] : pool[n % pool.length]; used.add(ai); _lastP[ai] = w.sit ? 'sit' : 'stand'; _cnt[ai] = (_cnt[ai] || 0) + 1; }
      w.nick = AV_NAMES[ai]; w.tpi = ai; tpSetup(w, n, TG[ai], TRIPO_FEM[ai]); return; }
    if (!G.length) return;
    const src = G[n % G.length]; w.fem = (GI[n % G.length] % 2) === 1; const m = skClone(src.scene); const S = 0.97;
    m.scale.setScalar(S); m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (o.material) o.material.envMapIntensity = 0.5; } });
    const bone = (nm) => { let r = null; m.traverse((o) => { if (o.name === nm) r = o; }); return r; };
    { const man = ((GI[n % G.length] % 4) % 2) === 0, hs = (sd) => { const v = Math.sin((n + 1) * 12.9898 + sd * 78.233) * 43758.5453; return v - Math.floor(v); }, pk = (arr, sd = 0) => arr[Math.floor(hs(sd) * arr.length) % arr.length];
      const SUIT_M = [0x2b3440, 0x1f3a5f, 0x7a5c3e, 0x8a919c, 0x2f4f4f, 0x5b2a3a, 0xc2b49a, 0x3d4f7c, 0x1a1a1a, 0x6b7f4a], SUIT_W = [0x1f3a5f, 0x9c2f57, 0x2f8f78, 0x6b4a8a, 0x2b3440, 0xd0663a, 0x3d6fa0, 0xe8dfd0, 0x1f6f52, 0xc9a227];
      const SHIRT_M = [0xffffff, 0xa9cdee, 0xe8dcc0, 0x8fb3d9, 0xc5dcb8, 0xf2b8a0, 0xb7a8e0, 0x2f5d7a], SHIRT_W = [0xffffff, 0xf7b3c8, 0xa9d4f0, 0xffe08a, 0xcdb7f0, 0x9ee0c5, 0xff9e7a, 0x2f5d7a];
      const TIE = [0x7a1f2b, 0x1f4e79, 0x2e6b4f, 0xb58a1f, 0x4a3a7a, 0xd0663a, 0x111111, 0x2aa198];
      const TEE_M = [TH.deep, 0xd9534a, 0x2f9e6e, 0x6a5acd, 0xf2b01e, 0x4f5b6b, 0xff7a45, 0x1c1c1c, 0xf2f2f2, 0x3b82f6], KNIT_W = [0xe0a02f, 0xd9547a, 0x4f9fb8, 0x8fbf5f, 0xf0ebe0, 0x9b7bd6, 0xc0392b, 0x2f6f5f];
      const DEN = [0x4a6fa5, 0x2f3b52, 0x6b7280, 0x1f2a37, 0x8aa0c0, 0x7a6a55, 0xd8d2c4], HAIR_ = [0x2b2118, 0x5a3b25, 0xb8803c, 0x1a1a1a, 0x8a4b2d, 0xd9b36a, 0x8e8e8e, 0xa23b2a], SKN = [0xf1c9a5, 0xe0ac85, 0xc68863, 0x8d5a3b, 0xf6d7b8, 0x6b4430], SHOE = [0x111111, 0x3b2a1f, 0x6b4a2f, 0x1f3a5f, 0xf2f2f2, 0xb53a2a];
      const pick = (nm) => /Suit|Blazer|Jacket|Coat/i.test(nm) ? pk(man ? SUIT_M : SUIT_W, 1) : /Shirt/i.test(nm) ? pk(man ? SHIRT_M : SHIRT_W, 2) : /Tie_/i.test(nm) ? pk(TIE, 3) : /Tee_/i.test(nm) ? pk(TEE_M, 5) : /Knit/i.test(nm) ? pk(KNIT_W, 6) : /Denim/i.test(nm) ? pk(DEN, 7) : /Hair_(?!Tie)/i.test(nm) ? pk(HAIR_, 4) : /^Skin/i.test(nm) ? pk(SKN, 8) : /Leather|Sneaker/i.test(nm) ? pk(SHOE, 9) : null;
      m.traverse((o) => { if (!o.isMesh || !o.material) return; const arr = Array.isArray(o.material); const ms = (arr ? o.material : [o.material]).map((x) => { const c = pick(x.name || ''); if (c == null) return x; const y = x.clone(); y.color.set(c); return y; }); o.material = arr ? ms : ms[0]; }); }

    const wrap = new THREE.Group(); wrap.add(m); w.g.add(wrap); w.hips.visible = false; w.sk = { wrap, m, bone }; addHands(m, bone);
    { const hv = Math.sin((n + 1) * 91.7) * 4375.85; if ((hv - Math.floor(hv)) < 0.38 && !w.helmet) { const hdb = bone('Head'); if (hdb) { const gm = new THREE.MeshStandardMaterial({ color: 0x1b1b1f, roughness: 0.35, metalness: 0.4 }); const gl = new THREE.Group(); gl.name = 'lunettes'; gl.position.set(0, 0.068, 0.128); gl.scale.setScalar(0.7);
      for (const sx of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0045, 8, 20), gm); r.position.x = sx * 0.047; gl.add(r); const arm = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.11), gm); arm.position.set(sx * 0.083, 0, -0.055); gl.add(arm); }
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.004, 0.004), gm); gl.add(br); hdb.add(gl); } } }
    if (w.baker || w.helmet) {
      const kind = (nm) => /Shirt|Tee|Knit|Suit|Blazer|Jacket|Coat|Tie/i.test(nm) ? 'top' : /Denim|Tights|Trouser|Pant/i.test(nm) ? 'bot' : null;
      m.traverse((o) => { if (!o.isMesh || !o.material) return; const arr = Array.isArray(o.material); const ms = (arr ? o.material : [o.material]).map((x) => { const t = kind(x.name || ''); if (!t) return x; const c = x.clone(); c.color.set(t === 'top' ? (w.helmet ? 0xff7a1a : w.baker === 'shop' ? 0x2f5d50 : 0xf6f6f2) : 0x2f3640); return c; }); o.material = arr ? ms : ms[0]; });
      const hd = bone('Head');
      if (hd) { const tq = new THREE.Group(); tq.position.set(0, 0.17, 0); hd.add(tq); if (w.helmet) { ball(tq, 0.158, 0xf2c200, 0, -0.025, 0, 1, 0.8, 1, { roughness: 0.45 }); cyl(tq, 0.175, 0.175, 0.02, 0xf2c200, 0, -0.05, 0, 18, { roughness: 0.45 }); } else if (w.baker === 'chef') { cyl(tq, 0.12, 0.12, 0.12, 0xffffff, 0, 0, 0, 18, { roughness: 0.9 }); ball(tq, 0.15, 0xffffff, 0, 0.17, 0, 1, 0.8, 1, { roughness: 0.9 }); } else cyl(tq, 0.1, 0.1, 0.05, 0xf4ead6, 0, 0, 0, 16, { roughness: 0.9 }); }
    }
    if (w.sit) {
      w.sk.rest = []; m.traverse((o) => { if (o.isBone) w.sk.rest.push([o, o.quaternion.clone()]); });
      m.position.y = w.hipY + 0.03 - 0.977 * S;
      for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1;
        bone('UpperLeg_' + s).rotation.x = -Math.PI / 2 + 0.05; bone('LowerLeg_' + s).rotation.x = Math.PI / 2 - 0.1;
        bone('UpperArm_' + s).rotation.set(-1.0, 0, -k * 0.32); bone('LowerArm_' + s).rotation.x = -0.75; }
      bone('Spine').rotation.x = 0.05; m.updateMatrixWorld(true);
      if (w.handT) { /* les poignets viennent se poser sur le clavier (mini IK par descente de coordonnées) */
        const inv = new THREE.Matrix4(), hp = new THREE.Vector3(), tg = new THREE.Vector3();
        const fk = (b) => { m.updateMatrixWorld(true); inv.copy(m.matrixWorld).invert(); return hp.setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv); };
        for (const s of ['L', 'R']) {
          const ua = bone('UpperArm_' + s), la = bone('LowerArm_' + s), hd = bone('Hand_' + s); if (!ua || !la || !hd) continue;
          const side = fk(ua).x >= 0 ? 1 : -1, t = w.handT;
          tg.set((t[0] + side * 0.1 - m.position.x) / S, (t[1] - m.position.y) / S, (t[2] - m.position.z) / S);
          const set = (v) => { ua.rotation.set(v[0], v[1], v[2]); la.rotation.set(v[3], 0, 0); };
          const p0 = [ua.rotation.x, ua.rotation.y, ua.rotation.z, la.rotation.x]; let p = p0.slice();
          const cost = (v) => { set(v); let c = fk(hd).distanceToSquared(tg); for (let i = 0; i < 4; i++) c += 0.002 * (v[i] - p0[i]) ** 2; return c; };
          let step = 0.4, best = cost(p);
          for (let it = 0; it < 80 && step > 0.004; it++) { let imp = false;
            for (let i = 0; i < 4; i++) for (const d of [step, -step]) { const q = p.slice(); q[i] += d; if (i === 3) q[3] = Math.max(-2.4, Math.min(-0.15, q[3])); const c = cost(q); if (c < best - 1e-10) { best = c; p = q; imp = true; } }
            if (!imp) step *= 0.5; }
          set(p);
          const H = hd.userData.hand;
          if (H) { /* orientation absolue de la main : paume vers le bas, doigts vers l'écran (légèrement vers l'intérieur), pouce côté centre */
            const Fd = new THREE.Vector3(-side * 0.1, -0.04, 1).normalize(), Pd = new THREE.Vector3(0, -1, 0); Pd.addScaledVector(Fd, -Pd.dot(Fd)).normalize();
            const Td = side > 0 ? new THREE.Vector3().crossVectors(Pd, Fd) : new THREE.Vector3().crossVectors(Fd, Pd);
            const D = new THREE.Matrix4().makeBasis(Fd, Pd, Td), Bm = new THREE.Matrix4().makeBasis(H.F, H.P, H.T), Rm = new THREE.Matrix4().multiplyMatrices(D, Bm.clone().invert());
            m.updateMatrixWorld(true); const pm = new THREE.Matrix4().multiplyMatrices(new THREE.Matrix4().copy(m.matrixWorld).invert(), la.matrixWorld), pq = new THREE.Quaternion().setFromRotationMatrix(pm);
            hd.quaternion.copy(pq.invert().multiply(new THREE.Quaternion().setFromRotationMatrix(Rm)));
          } else hd.quaternion.setFromAxisAngle(hd.position.clone().normalize(), -side * 1.5);
        }
      }
      w.sk.typ = ['L', 'R'].map((q) => { const b = bone('LowerArm_' + q); return { b, v: b.rotation.x }; });
      w.sk.sitQ = w.sk.rest.map(([b]) => [b, b.quaternion.clone()]); w.sk.sitY = m.position.y;
      if (w.canWalk) { const mx = new THREE.AnimationMixer(m); w.sk.mx = mx; w.sk.walk = mx.clipAction(src.animations.find((a) => /walk/i.test(a.name)) || src.animations[0]); w.sk.idle = mx.clipAction(src.animations.find((a) => /idle/i.test(a.name)) || src.animations[0]); }
    } else {
      const mx = new THREE.AnimationMixer(m); const idle = mx.clipAction(src.animations.find((a) => /idle/i.test(a.name)) || src.animations[0]); const walk = mx.clipAction(src.animations.find((a) => /walk/i.test(a.name)) || src.animations[0]);
      idle.play(); walk.play(); idle.setEffectiveWeight(1); walk.setEffectiveWeight(0); mx.update(Math.random() * 2);
      w.sk.mx = mx; w.sk.idle = idle; w.sk.walk = walk; PEOPLE_MIXERS.push(w);
    }
  });
});

/* ---- mobilier ---- */
const WOOD = new THREE.MeshStandardMaterial({ color: 0xf0f2f4, roughness: 0.32 });
const METAL = mat(0x8a929c, { roughness: 0.35, metalness: 0.7 });
const DARK = mat(0x2b3440, { roughness: 0.5 });
function chairAt(c, x, z, ry = 0, col = 0x3b4a5c) {
  /* chaise de réunion ergonomique moderne : assise capitonnée, dossier résille avec cadre, accoudoirs, pied chromé 5 branches sur roulettes */
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; c.add(g);
  const chrome = mat(0xc9d1d8, { roughness: 0.18, metalness: 0.95 }), fab = mat(col, { roughness: 0.9 }), meshM = mat(0x20252d, { roughness: 1 });
  box(g, 0.5, 0.08, 0.5, fab, 0, 0.43, 0, { r: 0.035 });
  box(g, 0.44, 0.5, 0.035, meshM, 0, 0.52, -0.245, { r: 0.012 });
  box(g, 0.48, 0.03, 0.05, chrome, 0, 1.0, -0.25, { r: 0.012 }); box(g, 0.03, 0.5, 0.05, chrome, -0.235, 0.52, -0.25, { r: 0.012 }); box(g, 0.03, 0.5, 0.05, chrome, 0.235, 0.52, -0.25, { r: 0.012 });
  box(g, 0.2, 0.12, 0.045, fab, 0, 1.0, -0.265, { r: 0.02 });
  for (const sx of [-0.27, 0.27]) { box(g, 0.035, 0.2, 0.035, chrome, sx, 0.5, -0.05, { r: 0 }); box(g, 0.05, 0.03, 0.3, meshM, sx, 0.7, -0.08, { r: 0.012 }); }
  cyl(g, 0.03, 0.04, 0.3, chrome, 0, 0.14, 0, 12); cyl(g, 0.06, 0.06, 0.04, DARK, 0, 0.1, 0, 14);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + 0.3, ax = Math.cos(a), az = Math.sin(a); const arm = box(g, 0.34, 0.03, 0.045, chrome, ax * 0.17, 0.08, az * 0.17, { r: 0 }); arm.rotation.y = -a; ball(g, 0.032, 0x1b1f25, ax * 0.33, 0.045, az * 0.33, 1, 1, 1, { roughness: 0.6 }); }
  ao(g, 0.65, 0.65, 0, 0, 1.4); return g;
}
const deskWaiters = []; let DESK_GLB = null; const DSC = { x: -0.065, y: 0.365, z: -0.345, w: 0.67, h: 0.34, rx: 0 }; window.__DSC = DSC;
const DESK_CNT = new Map();
function desk(c, x, z, o = {}) {
  const n0 = c.children.length; let pw = null;
  box(c, 1.6, 0.05, 0.8, WOOD, x, 0.72, z, { r: 0.02 });
  for (const sx of [-0.75, 0.75]) for (const sz of [-0.34, 0.34]) box(c, 0.05, 0.72, 0.05, METAL, x + sx, 0, z + sz);
  box(c, 0.45, 0.58, 0.66, 0xe3e8ec, x + 0.52, 0.14, z, { r: 0.02, roughness: 0.6 });
  for (let i = 0; i < 3; i++) box(c, 0.38, 0.015, 0.02, 0x9aa5b1, x + 0.52, 0.28 + i * 0.17, z + 0.335, { cast: false });
  // écran, clavier, souris, tasse
  box(c, 0.2, 0.012, 0.14, DARK, x - 0.1, 0.77, z - 0.18); box(c, 0.04, 0.2, 0.03, DARK, x - 0.1, 0.77, z - 0.2);
  box(c, 0.66, 0.4, 0.025, DARK, x - 0.1, 0.9, z - 0.22, { r: 0.012 });
  const sv = (o.scr ?? ((R() * 3) | 0)) % 3; const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.34), SCREEN_MATS[sv]); scr.position.set(x - 0.1, 1.1, z - 0.207); c.add(scr);
  box(c, 0.4, 0.014, 0.13, 0x39424e, x - 0.1, 0.77, z + 0.02, { r: 0.005 }); box(c, 0.06, 0.02, 0.09, 0x39424e, x + 0.25, 0.77, z + 0.03, { r: 0.01 });
  cyl(c, 0.04, 0.035, 0.09, 0xf2f2f2, x - 0.55, 0.77, z + 0.1, 12);
  ao(c, 1.7, 0.9, x, z, 1.4); chairAt(c, x, z + 0.95, Math.PI);
  const _di = DESK_CNT.get(c) || 0; DESK_CNT.set(c, _di + 1);
  if (o.person !== false && _di % 3 === 0) { pw = person(c, x, z + 0.82, { sit: true, face: Math.PI }); pw.handT = [0, 0.78, 0.24]; pw.canWalk = true; }
  const added = c.children.slice(n0);
  deskWaiters.push(() => {
    added.forEach((m) => { if (!pw || m !== pw.g) c.remove(m); }); if (pw) { pw.g.position.set(x - 0.065, 0, z + 0.31); pw.g.rotation.y = Math.PI; pw.handT = [0, 0.78, 0.24]; }
    const m = DESK_GLB.clone(); m.position.set(x, 0.62, z + 0.05); c.add(m); { const sp = new THREE.Mesh(new THREE.PlaneGeometry(DSC.w, DSC.h), SCREEN_MATS[sv]); sp.position.set(DSC.x, DSC.y, DSC.z); sp.rotation.x = DSC.rx; m.add(sp); (window.__desks = window.__desks || []).push(m); } ao(c, 2.1, 1.7, x, z + 0.2, 1.3); deskProps(c, x, z, sv);
  });
}
/* accessoires de bureau : carnet, tasse, lampe articulée, mini-plante, câble — donnent une vraie impression « travaillé » */
function deskProps(c, x, z, k) {
  const y = 0.77, dk = mat(0x1b2027, { roughness: 0.4, metalness: 0.5 });
  /* 2e écran vertical sur pied alu, légèrement tourné vers l'utilisateur */
  const sg = new THREE.Group(); sg.position.set(x - 0.66, y, z - 0.14); sg.rotation.y = 0.42; c.add(sg);
  cyl(sg, 0.07, 0.07, 0.015, dk, 0, 0, 0, 16); box(sg, 0.03, 0.3, 0.03, dk, 0, 0, -0.02, { cast: false });
  box(sg, 0.3, 0.52, 0.025, dk, 0, 0.26, -0.03, { r: 0.01 });
  const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.48), SCREEN_MATS[(k + 1) % 3]); sc.position.set(0, 0.52, -0.016); sg.add(sc);
  /* lampe de bureau fine, un bureau sur deux */
  if ((Math.round(x * 3) + Math.round(z * 5) + k) & 1) { cyl(c, 0.05, 0.05, 0.012, 0x20262e, x + 0.66, y, z - 0.22, 16, { metalness: 0.6 }); box(c, 0.012, 0.3, 0.012, 0x20262e, x + 0.66, y, z - 0.22, { cast: false }); box(c, 0.22, 0.012, 0.035, 0x20262e, x + 0.58, y + 0.3, z - 0.22, { cast: false }); }
}
const accSlots = { plant: [], sofa: [], bench: [], fk: [] };
function plant(c, x, z, s = 1, tall = false) {
  const n0 = c.children.length;
  accSlots.plant.push({ c, x, z, s, tall, get kids() { return this._k; }, set kids(v) { this._k = v; } }); const slot = accSlots.plant[accSlots.plant.length - 1];
  cyl(c, 0.26 * s, 0.19 * s, 0.42 * s, rpick([0xe9e3d8, 0x3b4a5c, 0xc9785a]), x, 0, z, 14, { roughness: 0.6 });
  cyl(c, 0.23 * s, 0.23 * s, 0.02, 0x3a2e24, x, 0.41 * s, z, 12);
  if (tall) cyl(c, 0.04, 0.06, 1.0 * s, 0x6e5642, x, 0.4, z, 6);
  const n = tall ? 7 : 8;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, r = 0.22 * s; const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3 * s, 0), mat(rpick([0x5f9a5b, 0x74ad63, 0x4e8a52]), { roughness: 0.8, flat: true })); l.position.set(x + Math.cos(a) * r, (tall ? 1.1 : 0.75) * s + (i % 3) * 0.14 * s, z + Math.sin(a) * r); l.scale.set(0.9, 1.3, 0.55); l.rotation.set(0.5 * Math.sin(a), a, 0.3); l.castShadow = true; c.add(l); }
  ao(c, 0.7 * s, 0.7 * s, x, z, 1.4);
  slot.kids = c.children.slice(n0);
}
function sofa(c, x, z, w = 2.3, col = 0x4f8fa0) {
  const n0 = c.children.length; const slot = { c, x, z, w }; accSlots.sofa.push(slot);
  box(c, w, 0.4, 0.9, col, x, 0.1, z, { r: 0.1, roughness: 0.9 }); box(c, w, 0.55, 0.22, col, x, 0.4, z - 0.34, { r: 0.1, roughness: 0.9 });
  for (const s of [-1, 1]) box(c, 0.2, 0.62, 0.9, col, x + s * (w / 2 - 0.1), 0.1, z, { r: 0.08, roughness: 0.9 });
  for (let i = 0; i < 2; i++) box(c, w / 2 - 0.2, 0.14, 0.62, mat(col, { roughness: 0.95 }), x + (i ? 1 : -1) * (w / 4 - 0.02), 0.5, z + 0.06, { r: 0.05 });
  ao(c, w, 1, x, z, 1.35); slot.kids = c.children.slice(n0);
}
function cabinet(c, x, z, w = 0.9) { box(c, w, 1.45, 0.5, 0xb9c0c8, x, 0, z, { r: 0.02, roughness: 0.4, metalness: 0.5 }); for (let i = 0; i < 4; i++) { box(c, w - 0.08, 0.3, 0.02, 0xcfd6dc, x, 0.08 + i * 0.35, z + 0.26, { roughness: 0.4, metalness: 0.5 }); box(c, 0.22, 0.03, 0.03, DARK, x, 0.26 + i * 0.35, z + 0.285, { cast: false }); } ao(c, w, 0.6, x, z, 1.3); }
function bookshelf(c, x, z, w = 2.2, h = 1.9) {
  box(c, w, h, 0.38, 0xe6e9ec, x, 0, z, { r: 0.02, roughness: 0.4 }); const lv = 4;
  for (let i = 0; i < lv; i++) {
    box(c, w - 0.1, 0.03, 0.34, 0xb9c0c8, x, 0.06 + i * (h / lv), z + 0.02);
    let bx = x - w / 2 + 0.12;
    while (bx < x + w / 2 - 0.2) { const bw = 0.05 + R() * 0.07, bh = 0.26 + R() * 0.14; box(c, bw, bh, 0.24, rpick([0x2a4d8f, 0xc9785a, 0x2f9e6e, 0xe0c25a, 0x7a6cc4, 0xf2f2f2]), bx + bw / 2, 0.09 + i * (h / lv), z + 0.03, { cast: false }); bx += bw + 0.01; }
  }
  ao(c, w, 0.6, x, z, 1.25);
}
let _lpN = 0;
function laptopTable(c, x, z, rx = 0) { box(c, 0.34, 0.02, 0.24, 0xc5ccd3, x, 0.77, z, { roughness: 0.3, metalness: 0.7 }); box(c, 0.34, 0.22, 0.015, 0x2b3440, x, 0.78, z - 0.1, { rot: 0 }); const ls = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.18), SCREEN_MATS[(_lpN++) % 3]); ls.position.set(x, 0.89, z - 0.1 + 0.009); c.add(ls); }

/* ============================== SALLES ============================== */
const rooms = {};
const FLOORS = {
  ventes: () => new THREE.MeshStandardMaterial({ map: TEX.tile(2.4, 2.4), roughness: 0.25 }),
  devis: () => new THREE.MeshStandardMaterial({ map: TEX.carpet('#8fa7b5', 5, 5), roughness: 1 }),
  planning: () => new THREE.MeshStandardMaterial({ map: TEX.carpet('#9a9fb3', 5, 5), roughness: 1 }),
  stock: () => new THREE.MeshStandardMaterial({ map: TEX.concrete(2.4, 2.4), roughness: 0.8 }),
  facturation: () => new THREE.MeshStandardMaterial({ map: TEX.carpet('#b8a898', 5, 5), roughness: 1 }),
  direction: () => new THREE.MeshStandardMaterial({ map: TEX.concrete(2.4, 2.4), color: 0x6b7782, roughness: 0.28, metalness: 0.1 }),
};
if (SX.bakery) FLOORS.planning = FLOORS.ventes;
if (SX.bakery || SX.trade) { FLOORS.devis = () => new THREE.MeshStandardMaterial({ map: TEX.carpet('#d6cebd', 5, 5), roughness: 1 }); FLOORS.facturation = () => new THREE.MeshStandardMaterial({ map: TEX.carpet('#c7bfae', 5, 5), roughness: 1 }); FLOORS.direction = () => new THREE.MeshStandardMaterial({ map: TEX.concrete(2.4, 2.4), color: 0x57534d, roughness: 0.3, metalness: 0.1 }); }
if (SX.shop) FLOORS.ventes = () => new THREE.MeshStandardMaterial({ map: ctex(256, 256, (g, w) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#d9b08a' : '#f1e6cf'; g.fillRect(i * w / 2, j * w / 2, w / 2, w / 2); } g.strokeStyle = 'rgba(120,90,60,.25)'; g.lineWidth = 2; g.strokeRect(0, 0, w, w); }, [6, 6]), roughness: 0.32 });
if (SX.bakery) FLOORS.ventes = () => new THREE.MeshStandardMaterial({ map: ctex(256, 256, (g, w) => { const C = ['#c89b6a', '#d4a876', '#be905f', '#caa070', '#d9b184']; const rows = 8, ph = w / rows; for (let r = 0; r < rows; r++) { const off = ((r * 0.37) % 1) * (w / 2); for (let k = -1; k < 3; k++) { g.fillStyle = C[(r * 3 + k * 7 + 50) % 5]; g.fillRect(k * (w / 2) + off, r * ph, w / 2, ph); g.strokeStyle = 'rgba(70,45,25,.35)'; g.lineWidth = 1.5; g.strokeRect(k * (w / 2) + off, r * ph, w / 2, ph); } } }, [4, 4]), roughness: 0.4 });
if (SX.extra) extraFloors();
function wallWindow(c, x, y, z, w, h, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; c.add(g);
  box(g, w + 0.14, h + 0.14, 0.08, 0xf2efe8, 0, y - 0.07, 0, { roughness: 0.6 });
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: 0xcfe7f4, emissive: 0xaed6ea, emissiveIntensity: 0.55, roughness: 0.1 })); gl.position.set(0, y + h / 2, 0.045); g.add(gl);
  box(g, 0.05, h, 0.03, 0xf2efe8, 0, y, 0.05, { cast: false }); box(g, w, 0.05, 0.03, 0xf2efe8, 0, y + h / 2 - 0.02, 0.05, { cast: false });
}
function poster(c, x, y, z, w, h, ry, seed) {
  const cv = document.createElement('canvas'); cv.width = 160; cv.height = Math.round(160 * h / w); const g = cv.getContext('2d');
  g.fillStyle = ['#e8f3f6', '#f6ece3', '#ecebf6'][seed % 3]; g.fillRect(0, 0, cv.width, cv.height);
  for (let i = 0; i < 4; i++) { g.fillStyle = ['#12aec6', '#f08c3a', '#7a6cc4', '#2f9e6e'][(i + seed) % 4]; g.globalAlpha = 0.85; g.beginPath(); g.arc(30 + R() * 100, 20 + R() * (cv.height - 40), 12 + R() * 22, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  const gp = new THREE.Group(); gp.position.set(x, 0, z); gp.rotation.y = ry; c.add(gp);
  box(gp, w + 0.08, h + 0.08, 0.04, 0x26303b, 0, y - 0.04, 0, { cast: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: ptex(cv), toneMapped: false })); m.position.set(0, y + h / 2, 0.025); gp.add(m);
}
/* ============================== BOULANGERIE : intérieurs métier ============================== */
const INOX = mat(0xdfe4e8, { roughness: 0.28, metalness: 0.75 });
const GLASS_B = new THREE.MeshPhysicalMaterial({ color: 0xd6eef6, transparent: true, opacity: 0.26, roughness: 0.05, depthWrite: false });
const GLASS_V = new THREE.MeshPhysicalMaterial({ color: 0xc4dde6, transparent: true, opacity: 0.07, roughness: 0.05, depthWrite: false });
const GLOWM = mat(0xffa24a, { emissive: 0xff7a1a, emissiveIntensity: 1.2 });
const ANIMS = []; window.__anims = ANIMS;
function glowPulse() { if (window.__glowAnim) return; window.__glowAnim = 1; ANIMS.push((t) => { GLOWM.emissiveIntensity = 1.15 + Math.sin(t * 2.2) * 0.4 + Math.sin(t * 5.3) * 0.08; }); }
function steamAt(p, x, y, z) { /* panache de vapeur : 4 volutes qui montent, grossissent et s’effacent */
  const puffs = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); m.castShadow = false; m.position.set(x, y, z); p.add(m); puffs.push(m); }
  ANIMS.push((t) => { puffs.forEach((m, i) => { const u = ((t * 0.28 + i / 4) % 1); m.position.set(x + Math.sin(u * 6 + i) * 0.07, y + u * 0.9, z + Math.cos(u * 5 + i * 2) * 0.05); const k = 0.5 + u * 1.5; m.scale.set(k, k, k); m.material.opacity = Math.sin(u * Math.PI) * 0.32; }); });
}
const GOLD = 0xd9a24f, CRUST = 0xb9772f, CREAM = 0xf0e6d0;
const baguette = (p, x, y, z, ry = 0) => { const m = ball(p, 0.045, GOLD, x, y, z, 1, 1, 7); m.rotation.y = ry; return m; };
const loaf = (p, x, y, z, s = 1) => ball(p, 0.13 * s, CRUST, x, y, z, 1.25, 0.72, 1);
const croissant = (p, x, y, z, ry = 0) => { const m = ball(p, 0.05, 0xe0a850, x, y, z, 1.8, 0.8, 1); m.rotation.y = ry; return m; };
const cakeT = (p, x, y, z, r, col) => { cyl(p, r, r, 0.07, col, x, y, z, 20); cyl(p, r * 0.98, r * 0.98, 0.02, 0xfff4e6, x, y + 0.07, z, 20); ball(p, 0.022, 0xc0392b, x, y + 0.115, z); };
const CAKECOL = [0xf3b6c4, 0xf2d7a0, 0xd9b38c, 0xb9774f];
/* vrais modèles 3D de pain / pâtisseries (Meshy) : clonés, géométrie partagée */
const FOODT = {};
function foodSpot(p, kind, x, y, z, size, ry = 0, plate = false) {
  if (plate) cyl(p, size * 0.58, size * 0.5, 0.014, 0xffffff, x, y - 0.002, z, 24, { roughness: 0.3, cast: false });
  const g = new THREE.Group(); g.position.set(x, y + (plate ? 0.012 : 0), z); g.rotation.y = ry; g.userData.food = 1; p.add(g);
  if (FOODT[kind]) g.add(normGLB(FOODT[kind], 'l', size)); else (FOODT['_q'] = FOODT['_q'] || []).push({ g, kind, size });
  return g;
}
function basketW(p, x, y, z, size, kind, ry = 0) { /* corbeille en osier + produits en vrac dedans */
  const r = size * 0.5; cyl(p, r * 0.8, r, 0.1, 0xb98552, x, y, z, 18, { roughness: 1 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.99, 0.014, 6, 24), mat(0x8a5a33, { roughness: 1 })); rim.rotation.x = Math.PI / 2; rim.position.set(x, y + 0.1, z); p.add(rim);
  return foodSpot(p, kind, x, y + 0.045, z, size * 0.82, ry);
}
const hasFood = () => !!(FOOD_PAIN || FOOD_PAST || FOOD_VIEN);
function bakeryGlassCase(p, x, y, z, w, h, d, shelves, kind) {
  box(p, w, 0.05, d, INOX, x, y, z, { r: 0 });
  for (let s = 0; s < shelves; s++) {
    const sy = y + 0.05 + s * (h / shelves);
    box(p, w - 0.04, 0.02, d - 0.04, 0xcfd6db, x, sy, z, { r: 0, cast: false });
    const n = Math.floor((w - 0.3) / 0.3);
    if (hasFood()) { const m = Math.max(1, Math.round((w - 0.1) / 0.5)); for (let i = 0; i < m; i++) foodSpot(p, (kind === 'cakes' ? (i + s) % 3 === 2 : i % 3 !== 2) ? 'vien' : 'past', x - (m - 1) * (w - 0.1) / m / 2 + i * (w - 0.1) / m, sy + 0.01, z, Math.min(0.46, (w - 0.1) / m - 0.04, d - 0.1), (i % 2 ? 0.3 : -0.3), true); continue; }
    for (let i = 0; i < n; i++) { const px = x - (n - 1) * 0.15 + i * 0.3; if (kind === 'cakes' && (s + i) % 3 !== 2) cakeT(p, px, sy + 0.02, z, 0.1, CAKECOL[(i + s) % 4]); else croissant(p, px, sy + 0.07, z, i % 2 ? 0.4 : -0.4); }
  }
  box(p, w, h, d, GLASS_V, x, y + 0.05, z, { r: 0, cast: false });
  if (SX.shop) box(p, w + 0.04, 0.025, d + 0.04, 0xf4f1ea, x, y + 0.05 + h, z, { r: 0 });
  else { /* vitrine design : toit en verre (on voit les pâtisseries d'en haut), cadre noir fin */
    box(p, w + 0.04, 0.02, d + 0.04, GLASS_V, x, y + 0.05 + h, z, { r: 0, cast: false });
    for (const sz of [-1, 1]) box(p, w + 0.04, 0.03, 0.03, 0x16181b, x, y + 0.06 + h, z + sz * (d / 2 + 0.01), { r: 0, cast: false });
    for (const sx of [-1, 1]) box(p, 0.03, 0.03, d + 0.04, 0x16181b, x + sx * (w / 2 + 0.01), y + 0.06 + h, z, { r: 0, cast: false });
    box(p, w - 0.08, 0.012, 0.03, mat(TH.led1, { emissive: TH.led2, emissiveIntensity: 1.8 }), x, y + h, z - d / 2 + 0.05, { r: 0, cast: false });
  }
}
function trolley(p, x, z, ry = 0, levels = 6) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  for (const dx of [-0.28, 0.28]) for (const dz of [-0.36, 0.36]) { box(g, 0.03, 1.75, 0.03, INOX, dx, 0.1, dz, { r: 0 }); cyl(g, 0.04, 0.04, 0.06, 0x222222, dx, 0.02, dz, 8); }
  for (let l = 0; l < levels; l++) { const y = 0.3 + l * 0.26; box(g, 0.6, 0.015, 0.76, 0xbfc6cc, 0, y, 0, { r: 0, metalness: 0.6 }); if (hasFood()) { [[-0.15, -0.2], [0.15, -0.2], [0, 0.2]].forEach(([dx, dz], i) => foodSpot(g, (l + i) % 3 === 1 ? 'past' : 'vien', dx, y + 0.008, dz, 0.27, l * 0.9 + i)); } else for (let i = 0; i < 4; i++) baguette(g, -0.2 + i * 0.13, y + 0.06, 0, 0); }
  return g;
}
function basketB(p, x, z, n = 7) {
  if (hasFood()) { box(p, 0.55, 0.42, 0.55, 0x8a5a33, x, 0, z, { r: 0.02, roughness: 0.8 }); foodSpot(p, 'pain', x, 0.42, z, 0.5, x * 3); return; }
  cyl(p, 0.2, 0.16, 0.4, 0x9a6b3a, x, 0, z, 14, { roughness: 1 });
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.28; ball(p, 0.04, GOLD, x + Math.cos(a) * 0.09, 0.5, z + Math.sin(a) * 0.09, 1, 7, 1); }
}
function deckOven(p, x, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  box(g, 2.1, 1.35, 1.3, INOX, 0, 0.35, 0, { r: 0.03 }); box(g, 2.1, 0.35, 1.3, 0x4a5159, 0, 0, 0, { r: 0.02 });
  for (let i = 0; i < 3; i++) { const y = 0.5 + i * 0.4; box(g, 1.7, 0.3, 0.03, GLOWM, 0, y, 0.66, { r: 0, cast: false }); box(g, 1.85, 0.03, 0.05, 0x4a5159, 0, y + 0.32, 0.67, { r: 0 }); }
  box(g, 2.1, 0.18, 1.3, 0x2b3440, 0, 1.7, 0, { r: 0.02 }); box(g, 0.5, 0.08, 0.02, mat(0x7fe3f2, { emissive: 0x2fd0e6, emissiveIntensity: 1.5 }), 0.6, 1.75, 0.66, { r: 0, cast: false });
  box(g, 2.3, 0.14, 1.5, INOX, 0, 1.88, 0, { r: 0.02 }); cyl(g, 0.22, 0.22, 0.5, INOX, 0, 2.02, -0.2, 14);
  glowPulse(); steamAt(g, 0, 2.55, -0.2); ao(g, 2.4, 1.6, 0, 0.1, 1.3); return g;
}
function rackOven(p, x, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  box(g, 1.7, 2.0, 1.3, INOX, 0, 0, 0, { r: 0.03 }); box(g, 1.2, 1.6, 0.03, GLOWM, -0.1, 0.18, 0.66, { r: 0, cast: false });
  box(g, 0.28, 1.6, 0.02, 0x2b3440, 0.62, 0.18, 0.66, { r: 0 }); box(g, 0.2, 0.08, 0.02, mat(0x7fe3f2, { emissive: 0x2fd0e6, emissiveIntensity: 1.5 }), 0.62, 1.6, 0.67, { r: 0, cast: false });
  box(g, 1.9, 0.14, 1.5, INOX, 0, 2.0, 0, { r: 0.02 }); cyl(g, 0.22, 0.22, 0.4, INOX, 0, 2.14, -0.2, 14);
  glowPulse(); steamAt(g, 0, 2.55, -0.2); ao(g, 2, 1.6, 0, 0.1, 1.3); return g;
}
function mixerB(p, x, z) { /* pétrin / batteur sur colonne : socle, colonne, bras de cuve, cuve inox avec pâte, tête avec crochet */
  const WH = 0xe9edf0, DK = 0x4a5159;
  box(p, 0.62, 0.1, 0.78, DK, x, 0, z, { r: 0.02 });
  box(p, 0.36, 1.3, 0.3, WH, x, 0.1, z - 0.26, { r: 0.04, roughness: 0.45 });
  box(p, 0.2, 0.1, 0.42, INOX, x, 0.62, z - 0.02, { r: 0.02 });
  cyl(p, 0.3, 0.2, 0.34, INOX, x, 0.68, z + 0.1, 24, { metalness: 0.6, roughness: 0.3 });
  const dough = ball(p, 0.25, 0xf3e7c9, x, 0.98, z + 0.1, 1, 0.55, 1);
  box(p, 0.4, 0.26, 0.66, WH, x, 1.22, z - 0.04, { r: 0.07, roughness: 0.45 });
  cyl(p, 0.03, 0.03, 0.4, INOX, x, 0.8, z + 0.14, 8, { metalness: 0.7, roughness: 0.3 });
  const hook = ball(p, 0.06, 0xdfe4e8, x + 0.02, 0.82, z + 0.14, 1.2, 0.8, 1);
  ANIMS.push((t) => { const a = t * 3.2; hook.position.set(x + Math.cos(a) * 0.09, 0.82, z + 0.1 + Math.sin(a) * 0.09); dough.rotation.y = -a * 0.35; dough.scale.set(1 + Math.sin(a * 2) * 0.04, 0.55 + Math.sin(a) * 0.03, 1 - Math.sin(a * 2) * 0.04); });
  box(p, 0.14, 0.06, 0.02, mat(TH.led1, { emissive: TH.led2, emissiveIntensity: 1.6 }), x, 1.12, z - 0.1, { r: 0, cast: false });
  ao(p, 1.1, 1, x, z, 1.3);
}
function displayFridge(p, x, z, w, d, levels, step, y0, col = INOX) { /* armoire vitrine ouverte : fond, côtés, dessus, étagères (les produits sont visibles à travers la vitre) */
  box(p, w, 1.9, 0.05, col, x, 0, z - d / 2 + 0.025, { r: 0.01 }); for (const sx of [-1, 1]) box(p, 0.05, 1.9, d, col, x + sx * (w / 2 - 0.025), 0, z, { r: 0.01 });
  box(p, w, 0.06, d, col, x, 1.84, z, { r: 0.01 }); box(p, w, y0 - 0.03, d, col, x, 0, z, { r: 0.01 });
  for (let l = 0; l < levels; l++) box(p, w - 0.1, 0.03, d - 0.08, 0xdfe4e8, x, y0 + l * step - 0.03, z + 0.01, { r: 0, cast: false });
}
function inoxTable(p, x, z, w, d) {
  box(p, w, 0.05, d, INOX, x, 0.85, z, { r: 0 }); box(p, w - 0.1, 0.03, d - 0.1, INOX, x, 0.22, z, { r: 0 });
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) box(p, 0.05, 0.85, 0.05, INOX, x + dx * (w / 2 - 0.05), 0, z + dz * (d / 2 - 0.05), { r: 0 });
  ao(p, w + 0.2, d + 0.2, x, z, 1.25);
}
const sackB = (p, x, y, z, ry = 0, col = CREAM) => box(p, 0.5, 0.17, 0.34, col, x, y, z, { r: 0.06, roughness: 1, ry });

function shopInterior(c) {
  const GRNI = 0x2f5d50, WARM = mat(0xffd9a0, { emissive: 0xffb347, emissiveIntensity: 1.7 });
  // fond de boutique : panneau bois + enseigne intérieure
  box(c, 9.4, 2.5, 0.06, 0x6e4a2c, 0, 0, -4.73, { r: 0, roughness: 0.85 });
  box(c, 3.9, 0.55, 0.06, GRNI, 0, 2.1, -4.66, { r: 0.01 });
  { const cv = document.createElement('canvas'); cv.width = 1560; cv.height = 220; const g = cv.getContext('2d'); g.fillStyle = '#e2b25a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 700 130px Georgia, "Times New Roman", serif'; g.fillText((SX.brand && SX.brand.name) || 'Boulangerie', 780, 92); g.font = `600 44px ${FONT}`; g.letterSpacing = '16px'; g.fillText('PÂTISSERIE · SALON DE THÉ', 790, 188);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 0.52), new THREE.MeshBasicMaterial({ map: ptex(cv), transparent: true, toneMapped: false })); pl.position.set(0, 2.38, -4.62); c.add(pl); }
  // îlot de vente en bois : paniers de pains
  box(c, 2.6, 0.06, 1.0, 0x9a6b3a, -1.5, 0.8, 3.1, { r: 0.01 }); for (const dx of [-1.2, 1.2]) for (const dz of [-0.4, 0.4]) box(c, 0.06, 0.8, 0.06, 0x6e4a2c, -1.5 + dx, 0, 3.1 + dz, { r: 0 });
  ao(c, 2.8, 1.2, -1.5, 3.1, 1.3);
  for (let b = 0; b < 4; b++) { const bx = -2.4 + b * 0.6; if (hasFood()) { if (b % 2) basketW(c, bx, 0.83, 3.1, 0.5, 'vien', b); else foodSpot(c, 'pain', bx, 0.83, 3.1, 0.5, b * 1.1); box(c, 0.2, 0.12, 0.02, 0xf4ead6, bx, 0.9, 3.55, { r: 0, cast: false }); continue; } cyl(c, 0.24, 0.2, 0.14, 0xb98552, bx, 0.86, 3.1, 14, { roughness: 1 }); if (b % 2 === 0) { for (let i = 0; i < 5; i++) baguette(c, bx - 0.12 + i * 0.06, 1.02, 3.1, 0.15 * (i - 2)); } else { for (let i = 0; i < 4; i++) loaf(c, bx - 0.09 + (i % 2) * 0.18, 1.03, 3.1 - 0.08 + Math.floor(i / 2) * 0.16, 0.8); }
    box(c, 0.2, 0.12, 0.02, 0xf4ead6, bx, 0.9, 3.55, { r: 0, cast: false }); }
  // coin café et sacs kraft
  box(c, 1.3, 0.9, 0.6, 0x8a5a33, -4.0, 0, 0.5, { r: 0.02 }); box(c, 1.4, 0.05, 0.7, 0xf4f1ea, -4.0, 0.9, 0.5, { r: 0.01 });
  box(c, 0.5, 0.45, 0.4, 0x2b3440, -4.2, 0.95, 0.45, { r: 0.04 }); box(c, 0.3, 0.04, 0.3, 0xdfe4e8, -4.2, 1.02, 0.6, { r: 0 }); ball(c, 0.07, 0xffffff, -4.2, 1.52, 0.45, 1, 1.4, 1);
  for (let i = 0; i < 3; i++) box(c, 0.3, 0.42 - i * 0.04, 0.14, 0xc9a06a, -3.6 + i * 0.12, 0.95, 0.6, { r: 0.02, roughness: 1 });
  cyl(c, 0.2, 0.2, 0.03, 0xffffff, -3.55, 0.95, 0.35, 18); { const d = cyl(c, 0.2, 0.2, 0.3, GLASS_B, -3.55, 0.98, 0.35, 18, { cast: false }); cakeT(c, -3.55, 0.98, 0.35, 0.1, CAKECOL[0]); }
  // tapis d'accueil
  { const cv = document.createElement('canvas'); cv.width = 440; cv.height = 200; const g = cv.getContext('2d'); g.fillStyle = '#e2b25a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 64px ${FONT}`; g.fillText('BIENVENUE', 220, 100);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.9), new THREE.MeshBasicMaterial({ map: ptex(cv), transparent: true, toneMapped: false })); pl.rotation.x = -Math.PI / 2; pl.position.set(0, 0.035, 4.2); c.add(pl); }
  // clientèle
  person(c, 0.4, 2.3, { face: Math.PI, stand: true }); person(c, 1.7, 2.5, { face: Math.PI, stand: true });
}
/* boulangerie : présentoir à étages de pâtisseries, cloche à gâteau, présentoir à pain */
function pastryTower(c, x, y, z) {
  const tiers = [[0.3, 0.0], [0.22, 0.2], [0.15, 0.38]];
  cyl(c, 0.025, 0.025, 0.5, 0xc9ced4, x, y, z, 8, { metalness: 0.7, roughness: 0.3 });
  if (hasFood()) { cyl(c, 0.025, 0.025, 0.5, 0xc9ced4, x, y, z, 8, { metalness: 0.7, roughness: 0.3 }); tiers.forEach(([r, h], t) => { cyl(c, r, r, 0.02, 0xfff7ee, x, y + h + 0.02, z, 22, { roughness: 0.3 }); foodSpot(c, t % 2 ? 'vien' : 'past', x, y + h + 0.04, z, r * 2 * 0.95, t * 1.3); }); return; }
  tiers.forEach(([r, h], t) => { cyl(c, r, r, 0.02, 0xfff7ee, x, y + h + 0.02, z, 22, { roughness: 0.3 }); for (let i = 0; i < 3 + t * 2; i++) { const a = (i / (3 + t * 2)) * Math.PI * 2; ball(c, 0.04, CAKECOL[(i + t) % 4], x + Math.cos(a) * (r - 0.07), y + h + 0.07, z + Math.sin(a) * (r - 0.07), 1, 0.8, 1); } });
}
function cakeDome(c, x, y, z, k, onCase) {
  if (hasFood()) { cyl(c, 0.26, 0.26, 0.03, 0xf4f1ea, x, y, z, 22, { roughness: 0.3 }); foodSpot(c, k % 2 ? 'vien' : 'past', x, y + 0.03, z, 0.38, k); const d2 = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), GLASS_B); d2.position.set(x, y + 0.03, z); c.add(d2); return; }
  cyl(c, 0.26, 0.26, 0.03, 0xf4f1ea, x, y, z, 22, { roughness: 0.3 });
  cyl(c, 0.2, 0.2, 0.12, [0xf3b6c4, 0xf2d7a0][k % 2], x, y + 0.03, z, 22, { roughness: 0.7 }); ball(c, 0.03, 0xc0392b, x, y + 0.17, z);
  const d = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), GLASS_B); d.position.set(x, y + 0.03, z); c.add(d);
}
function bakeryDisplayRack(c, x, z) { /* étagère de présentation : pain, corbeilles, caisses */
  box(c, 0.5, 1.7, 1.9, 0x15171a, x + 0.3, 0, z, { r: 0.02, roughness: 0.4 });
  for (let l = 0; l < 4; l++) { const y = 0.25 + l * 0.42; box(c, 0.62, 0.05, 1.9, 0xe9dcc4, x, y, z, { r: 0.01, roughness: 0.7 }); for (let i = 0; i < 3; i++) { if (hasFood()) { if ((l + i) % 2) basketW(c, x, y + 0.025, z - 0.6 + i * 0.6, 0.46, 'vien', l + i); else foodSpot(c, 'pain', x, y + 0.025, z - 0.6 + i * 0.6, 0.46, l + i); } else loaf(c, x, y + 0.12, z - 0.6 + i * 0.6, 0.9 + (l % 2) * 0.1); } }
}
function bistroSet(c, x, z, k, t = 0) { /* petite table bistrot ronde + 2 chaises en bois, assiette et tasse */
  const WOOD = 0x9a6b3a;
  cyl(c, 0.32, 0.32, 0.03, 0xf4f1ea, x, 0.74, z, 24, { roughness: 0.4 }); cyl(c, 0.035, 0.035, 0.74, 0x15171a, x, 0, z, 8); cyl(c, 0.2, 0.2, 0.02, 0x15171a, x, 0, z, 18);
  for (const sx of [-1, 1]) { const cx = x + sx * 0.62; box(c, 0.38, 0.04, 0.38, WOOD, cx, 0.44, z, { r: 0.01 }); box(c, 0.04, 0.4, 0.38, WOOD, cx + sx * 0.17, 0.46, z, { r: 0.01 }); for (const dx of [-0.15, 0.15]) for (const dz of [-0.15, 0.15]) box(c, 0.03, 0.44, 0.03, 0x15171a, cx + dx, 0, z + dz, { r: 0 }); }
}
function cafeCorner(c) { /* coin salon : 2 petites tables bistrot + chaises, pour s'asseoir et manger */
  bistroSet(c, 3.45, 2.7, 'vien', 0); bistroSet(c, 3.45, 3.95, 'past', 1);
}
function bakeryRoom(id, c, Rm, BZ) {
  if (id === 'ventes') {
    box(c, 5.4, 0.95, 0.8, SX.shop ? 0x8a5a33 : 0x16181b, 0, 0, 0.9, { r: 0.04, roughness: SX.shop ? 0.6 : 0.35 }); box(c, 5.6, 0.06, 1.0, 0xf4f1ea, 0, 0.95, 0.9, { r: 0.02, roughness: 0.2 });
    if (!SX.shop) { darkLogoPlane(c, 2.9, 0.62, 0, 0.5, 1.305, 0); box(c, 5.0, 0.03, 0.02, mat(TH.led1, { emissive: TH.led2, emissiveIntensity: 1.6 }), 0, 0.06, 1.306, { cast: false }); }
    pastryTower(c, 2.3, 1.01, 0.9); cakeDome(c, -2.5, 1.01, 0.75, 0); cakeDome(c, 0.95, 1.01, 0.9, 1);
    bakeryGlassCase(c, -1.0, 1.01, 0.9, 3.2, 0.5, 0.62, 2, 'cakes');
    box(c, 0.46, 0.1, 0.4, 0x39424e, 1.55, 1.01, 0.9, { r: 0.02 }); box(c, 0.36, 0.05, 0.3, 0x2b2f36, 1.55, 1.11, 0.93, { r: 0.01 }); box(c, 0.3, 0.2, 0.02, DARK, 1.55, 1.16, 0.78, { r: 0.01 }); { const rs = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.15), SCREEN_MATS[1]); rs.position.set(1.55, 1.27, 0.769); rs.rotation.y = Math.PI; c.add(rs); }
    for (const x of [-3.3, 3.3]) {
      box(c, 2.2, 2.1, 0.08, 0x7a4e2b, x, 0, -4.55, { r: 0 }); for (const dx of [-1.1, 1.1]) box(c, 0.08, 2.1, 0.5, 0x7a4e2b, x + dx, 0, -4.35, { r: 0 });
      for (let l = 0; l < 4; l++) { const y = 0.35 + l * 0.5; box(c, 2.2, 0.05, 0.5, 0x9a6b3a, x, y, -4.35, { r: 0 });
        if (hasFood()) { for (let k = 0; k < 3; k++) { const bx = x - 0.74 + k * 0.74; if ((k + l) % 2) { basketW(c, bx, y + 0.025, -4.33, 0.66, 'vien', k + l); foodSpot(c, 'vien', bx + 0.02, y + 0.11, -4.33, 0.4, k * 2 + l + 1); } else { foodSpot(c, 'pain', bx, y + 0.025, -4.33, 0.66, k * 0.8 + l); } } continue; } if (l % 2 === 0) { for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) baguette(c, x - 0.7 + k * 0.7, y + 0.09, -4.5 + j * 0.15, Math.PI / 2); } else for (let i = 0; i < 4; i++) loaf(c, x - 0.75 + i * 0.5, y + 0.15, -4.35, 1); }
    }
    cafeCorner(c);
    box(c, 0.9, 1.1, 0.05, 0x1d2b28, -3.4, 0.25, 3.3, { r: 0.01, ry: 0.3 }); box(c, 0.96, 0.05, 0.08, 0x8a5a33, -3.4, 0.2, 3.3, { r: 0, ry: 0.3 });
    { const cv = document.createElement('canvas'); cv.width = 360; cv.height = 440; const g = cv.getContext('2d'); g.fillStyle = '#f4f1ea'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 700 62px Georgia, serif'; g.fillText('Bienvenue', 180, 150); g.fillStyle = '#e2b25a'; g.fillRect(70, 205, 220, 4); g.fillStyle = '#f4f1ea'; g.font = '600 30px sans-serif'; g.fillText('Pain · Viennoiseries', 180, 270); g.fillText('Pâtisseries', 180, 320); g.fillStyle = '#e2b25a'; g.font = '700 26px sans-serif'; g.fillText('MAISON LEVAIN', 180, 390);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 1.0), new THREE.MeshBasicMaterial({ map: ptex(cv), transparent: true, toneMapped: false })); const bg = new THREE.Group(); bg.position.set(-3.4, 0.8, 3.3); bg.rotation.y = 0.3; pl.position.z = 0.03; bg.add(pl); c.add(bg); }
    
    Rm.board = makeBoard(c, 3.4, 1.35, 0, 0.65, BZ, (x, w, h, s, st) => {
      txt(x, 'OBJECTIF DU MOIS', 28, 38, 24, '#1b2733', 700); txt(x, pct(s.ca_mois, s.objectif) + ' %', 28, 106, 78, '#1f2a37', 700);
      txt(x, chf(s.ca_mois), 28, 164, 26, '#1b2733', 600); barFill(x, 28, 190, w - 56, 20, s.ca_mois / s.objectif, st);
    });
    person(c, -0.3, 0.1, { face: 0, stand: true, top: 0xf6d7dd, baker: 'shop' });
    Rm.wps = [[-3, 4.2], [2.2, 4.2]]; person(c, -3, 4.2, { wps: Rm.wps });
    if (SX.shop) shopInterior(c);
    return true;
  }
  if (id === 'devis') {
    for (const x of [-3.4, 3.4]) {
      displayFridge(c, x, -4.2, 2.2, 0.8, 3, 0.5, 0.3);
      for (let l = 0; l < 3; l++) { const y = 0.3 + l * 0.5; if (hasFood()) { for (let i = 0; i < 2; i++) { if ((i + l) % 2) basketW(c, x - 0.5 + i * 1.0, y - 0.01, -4.2, 0.5, 'vien', i * 0.4 + l); else foodSpot(c, 'pain', x - 0.5 + i * 1.0, y - 0.01, -4.2, 0.46, i * 0.4 + l); } continue; } for (let i = 0; i < 4; i++) cakeT(c, x - 0.7 + i * 0.47, y, -3.95, 0.1, CAKECOL[(i + l) % 4]); }
      box(c, 2.0, 1.5, 0.02, GLASS_B, x, 0.22, -3.78, { r: 0, cast: false });
    }
    inoxTable(c, 0, -1.2, 4.0, 1.1);
    cyl(c, 0.32, 0.32, 0.18, 0xfff4e6, 0, 0.9, -1.2, 24); cyl(c, 0.24, 0.24, 0.16, 0xf6d3dc, 0, 1.08, -1.2, 24); cyl(c, 0.16, 0.16, 0.14, 0xfff4e6, 0, 1.24, -1.2, 24); ball(c, 0.03, 0xc0392b, 0, 1.41, -1.2);
    for (let i = 0; i < 3; i++) box(c, 0.46, 0.12, 0.46, 0xf2b8c6, -1.5, 0.9 + i * 0.12, -1.2, { r: 0.01 });
    for (let i = 0; i < 2; i++) box(c, 0.46, 0.12, 0.46, 0xf2b8c6, 1.5, 0.9 + i * 0.12, -1.2, { r: 0.01 });
    desk(c, -3.0, 2.2);
    Rm.dyn.papers = []; if (SX.bakery) { bakeryDisplayRack(c, 3.9, 3.0); } else loungeSofa(c, id, 3.95, 3.0, -Math.PI / 2);
    plant(c, 4.2, -2.4, 1);
    Rm.board = makeBoard(c, 3.4, 1.35, 0, 0.65, BZ, (x, w, h, s, st) => {
      txt(x, 'TAUX DE CONFIRMATION', 28, 38, 24, '#1b2733', 700); txt(x, pct(s.acceptes, s.envoyes) + ' %', 28, 106, 78, '#1f2a37', 700);
      txt(x, `${s.envoyes} reçues · ${s.acceptes} confirmées`, 28, 164, 24, '#1b2733', 600); barFill(x, 28, 190, w - 56, 20, s.envoyes ? s.acceptes / s.envoyes : 0, st);
    });
    person(c, 0, -0.3, { wps: [[0, -0.3], [-1.0, 0.9], [-1.75, 2.25], [-1.0, 0.9]], speed: 0.7, top: 0xf6d7dd, baker: 'chef' });
    Rm.wps = [[-1.5, 3.9], [2.0, 3.9], [2.0, 1.3], [-1.5, 1.3]];
    return true;
  }
  if (id === 'planning') {
    deckOven(c, -3.45, -3.95, 0); rackOven(c, 3.45, -3.95, 0);
    { const tray = new THREE.Group(); tray.position.set(3.35, 0.95, -3.1); c.add(tray); box(tray, 1.0, 0.03, 0.62, 0x8a97a6, 0, 0, 0, { r: 0.01, metalness: 0.5, roughness: 0.4 });
      for (let i = 0; i < 5; i++) baguette(tray, -0.4 + i * 0.2, 0.06, 0, 0.18);
      ANIMS.push((t) => { const u = (t % 14) / 14, e = u < 0.18 ? u / 0.18 : u < 0.55 ? 1 : u < 0.73 ? 1 - (u - 0.55) / 0.18 : 0, k = e * e * (3 - 2 * e); tray.position.z = -3.2 + k * 2.1; tray.visible = k > 0.02; }); }
    inoxTable(c, -2.0, 0.0, 3.0, 1.1);
    if (hasFood()) { } else for (let i = 0; i < 6; i++) ball(c, 0.075, 0xf3e7c9, -3.1 + i * 0.3, 0.95, -0.1 + (i % 2) * 0.18, 1, 0.7, 1);
    if (!hasFood()) for (let i = 0; i < 3; i++) baguette(c, -1.0 + i * 0.1, 0.92, 0.05 + i * 0.12, 0.3);
    { const pin = cyl(c, 0.025, 0.025, 0.5, 0xc79a63, -2.0, 0.9, 0.3, 8); pin.rotation.z = Math.PI / 2; pin.position.y = 0.9; }
    mixerB(c, 2.2, 0.4); inoxTable(c, 3.3, 2.3, 1.6, 0.8);
    if (!hasFood()) for (let i = 0; i < 4; i++) cakeT(c, 2.8 + i * 0.35, 0.9, 2.3, 0.12, CAKECOL[i]);
    trolley(c, -0.6, 2.7, 0.2); trolley(c, 0.9, 3.1, -0.15);
    displayFridge(c, -4.15, 2.4, 0.9, 0.8, 4, 0.38, 0.18, 0xd7dde3); box(c, 0.7, 1.6, 0.02, GLASS_B, -4.15, 0.15, 2.82, { r: 0, cast: false });
    for (let l = 0; l < 4; l++) { if (hasFood()) foodSpot(c, l % 2 ? 'vien' : 'pain', -4.15, 0.18 + l * 0.38, 2.4, 0.36, 0); else for (let i = 0; i < 3; i++) baguette(c, -4.4 + i * 0.12, 0.35 + l * 0.38, 2.4, 0); }
    for (let i = 0; i < 4; i++) { sackB(c, -3.2, 0.02 + (i % 2) * 0.18 + Math.floor(i / 2) * 0.36, -1.8 + (i % 2) * 0.02, i * 0.1); }
    Rm.board = makeBoard(c, 4.4, 1.4, 0, 0.62, BZ, (x, w, h, s) => {
      txt(x, 'SEMAINE · ' + s.interventions + ' fournées', 26, 32, 22, '#1b2733', 700);
      const cols = 7, rows = 3, gx = 26, gy = 60, cw = (w - 52) / cols, ch = (h - gy - 16) / rows, late = Math.min(s.retards, 21), done = Math.min(s.interventions, 21);
      for (let i = 0; i < cols * rows; i++) { const cx = gx + (i % cols) * cw, cy = gy + Math.floor(i / cols) * ch; rr(x, cx + 3, cy + 3, cw - 6, ch - 6, 7, i < late ? '#e5484d' : i < done ? TH.mainS : '#dde3ea'); if (i < late) txt(x, '!', cx + cw / 2, cy + ch / 2 + 1, 30, '#fff', 800, 'center'); }
    });
    person(c, -2.0, 0.95, { face: Math.PI, stand: true, baker: 'chef' });
    Rm.wps = [[-3.4, -2.8], [-1.6, -2.4], [3.2, -2.8], [1.4, 0.4], [-1.6, -2.4]]; person(c, -3.4, -2.8, { wps: Rm.wps, baker: 'chef' }); /* Théo : four à sole → four à chariots → batteur */
    return true;
  }
  if (id === 'stock') {
    Rm.dyn.boxes = [];
    const cols = [0xf0e6d0, 0xe9dcc2, 0xf2d36b, 0xe3d8bf, 0xf0e6d0];
    const rack = (x, z) => {
      for (const dx of [-1.45, 1.45]) for (const dz of [-0.5, 0.5]) box(c, 0.07, 2.05, 0.07, 0x39424e, x + dx, 0, z + dz, { roughness: 0.4, metalness: 0.4 });
      for (let l = 0; l < 3; l++) { const y = 0.14 + l * 0.68; box(c, 3.0, 0.06, 1.1, SX.bakery ? 0xd9d9d9 : 0xe8812a, x, y, z, { roughness: 0.4, metalness: 0.4 }); for (let i = 0; i < 4; i++) Rm.dyn.boxes.push(box(c, 0.62, 0.3, 0.6, cols[(l + i) % 5], x - 1.07 + i * 0.72, y + 0.06, z, { r: 0.07, roughness: 1 })); }
      ao(c, 3.2, 1.2, x, z, 1.25);
    };
    rack(-2.8, -4.05); rack(0.55, -4.05);
    const pallet = (x, z, n) => { box(c, 1.2, 0.1, 1.1, 0xb08b5a, x, 0.04, z, { roughness: 1 }); for (let i = 0; i < n; i++) sackB(c, x - 0.25 + (i % 2) * 0.5, 0.14 + Math.floor(i / 2) * 0.17, z, (i % 3) * 0.12); ao(c, 1.3, 1.2, x, z, 1.3); };
    pallet(-3.2, 2.6, 10); pallet(-1.6, 3.8, 6);
    box(c, 1.7, 2.1, 0.2, INOX, 4.15, 0, 0.2, { r: 0.03, ry: Math.PI / 2 }); box(c, 0.1, 0.5, 0.12, 0x2b3440, 3.95, 1.0, -0.5, { r: 0.02 });
    for (let i = 0; i < 3; i++) box(c, 0.5, 0.2, 0.4, 0xf2d36b, 2.7, i * 0.2, 2.9, { r: 0.02, roughness: 0.8 });
    for (let i = 0; i < 4; i++) box(c, 0.5, 0.12, 0.36, 0xe3d8bf, 3.6, i * 0.12, 3.4, { r: 0.01, roughness: 1 });
    cyl(c, 0.38, 0.38, 0.9, 0x8a97a6, 4.2, 0, 2.0, 14, { roughness: 0.5 });
    box(c, 0.12, 0.012, 7.5, 0xf2c200, -4.3, 0.0, 0.0, { cast: false, roughness: 1 });
    Rm.board = makeBoard(c, 2.4, 1.35, 3.4, 0.65, BZ, (x, w, h, s, st) => {
      txt(x, 'MATIÈRES PREMIÈRES', 22, 36, 20, '#1b2733', 700); txt(x, s.niveau + ' %', 22, 104, 70, '#1f2a37', 700);
      txt(x, s.articles_bas + ' matière' + (s.articles_bas > 1 ? 's' : '') + ' basse' + (s.articles_bas > 1 ? 's' : ''), 22, 160, 22, '#1b2733', 600); barFill(x, 22, 184, w - 44, 18, s.niveau / 100, st);
    });
    Rm.wps = [[-3.0, -1.5], [2.2, -1.5], [2.2, 1.4], [-3.0, 1.4]]; person(c, -3.0, -1.5, { wps: Rm.wps, baker: 'chef' });
    return true;
  }
  return false;
}
/* ============================== ENTREPRISE DE SERVICES : matériel de chantier ============================== */
function tradePallets(c) {
  box(c, 1.2, 0.1, 1.1, 0xb08b5a, -3.2, 0.04, 2.6, { roughness: 1 });
  for (let l = 0; l < 2; l++) for (let i = 0; i < 6; i++) { const x = -3.55 + (i % 3) * 0.35, z = 2.4 + Math.floor(i / 3) * 0.4; cyl(c, 0.16, 0.15, 0.3, l ? 0xf4f4f4 : 0xe9eef2, x, 0.14 + l * 0.3, z, 14, { roughness: 0.6 }); cyl(c, 0.165, 0.165, 0.03, [TH.deep, 0xe5484d, 0xf5a524][i % 3], x, 0.4 + l * 0.3, z, 14); }
  ao(c, 1.3, 1.2, -3.2, 2.6, 1.3);
  for (const [x, z] of [[-1.6, 3.8], [-0.3, 3.9]]) { cyl(c, 0.42, 0.42, 0.05, 0x9a6b3a, x, 0, z, 18, { roughness: 1 }); cyl(c, 0.42, 0.42, 0.05, 0x9a6b3a, x, 0.45, z, 18, { roughness: 1 }); cyl(c, 0.3, 0.3, 0.4, x < -1 ? 0x1f1f1f : 0xe5484d, x, 0.05, z, 18, { roughness: 0.5 }); cyl(c, 0.1, 0.1, 0.5, 0x7a4e2b, x, 0, z, 10); }
  for (const dz of [3.0, 3.45]) box(c, 0.05, 2.1, 0.05, 0xf2b01e, -4.55, 0, dz, { r: 0, roughness: 0.4, metalness: 0.5 });
  for (let i = 0; i < 7; i++) box(c, 0.04, 0.04, 0.45, 0xd7dde3, -4.55, 0.25 + i * 0.28, 3.225, { r: 0, metalness: 0.6 });
  tradeElec(c);
}
/* matériel d'électricien : touret de câbles, couronnes, tubes IRL, compteurs et coffrets */
function tradeElec(c) {
  const lie = (m) => { m.rotation.z = Math.PI / 2; return m; };
  const reel = (x, z, r, col, h = 0.46) => { cyl(c, r, r, 0.05, 0x9a6b3a, x, 0, z, 18, { roughness: 1 }); cyl(c, r, r, 0.05, 0x9a6b3a, x, h, z, 18, { roughness: 1 }); cyl(c, r * 0.72, r * 0.72, h - 0.05, col, x, 0.05, z, 18, { roughness: 0.5 }); cyl(c, 0.07, 0.07, h + 0.1, 0x7a4e2b, x, 0, z, 8); ao(c, r * 2.3, r * 2.3, x, z, 1.3); };
  const coil = (x, y, z, r, col, ry = 0) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.34, 8, 22), mat(col, { roughness: 0.55 })); m.position.set(x, y, z); m.rotation.set(Math.PI / 2, 0, ry); m.castShadow = true; c.add(m); return m; };
  const tube = (x, y, z, len, col) => { const m = cyl(c, 0.055, 0.055, len, col, x, 0, z, 10, { roughness: 0.5 }); lie(m); m.position.set(x, y, z); return m; };
  // touret et couronnes au sol
  reel(2.3, 3.95, 0.42, 0x1f1f1f); reel(3.0, 1.7, 0.5, 0xf2b01e, 0.5); reel(1.95, 3.0, 0.3, 0x2f9e6e, 0.4);
  for (let i = 0; i < 3; i++) coil(-4.15, 0.09 + i * 0.17, 1.55, 0.34, [0x1f1f1f, 0xe5484d, 0x2f9e6e][i], 0.2 * i);
  // rayonnage électrique côté droit
  for (const dx of [-0.42, 0.42]) for (const z of [2.15, 4.45]) box(c, 0.07, 2.0, 0.07, 0x39424e, 4.2 + dx, 0, z, { roughness: 0.4, metalness: 0.4 });
  for (const y of [0.14, 0.82, 1.5]) box(c, 0.95, 0.05, 2.4, 0xe8812a, 4.2, y, 3.3, { roughness: 0.4, metalness: 0.4 });
  for (let i = 0; i < 4; i++) { const z = 2.5 + i * 0.55; box(c, 0.38, 0.32, 0.4, 0xeef2f5, 4.2, 0.19, z, { r: 0.03, roughness: 0.5 }); box(c, 0.22, 0.12, 0.02, 0x1f2a37, 4.03, 0.3, z, { r: 0, cast: false }); box(c, 0.05, 0.05, 0.02, mat(0x35d36e, { emissive: 0x35d36e, emissiveIntensity: 1.6 }), 4.03, 0.4, z + 0.12, { r: 0, cast: false }); }
  for (let i = 0; i < 4; i++) { tube(4.2, 0.9, 2.6 + i * 0.12, 0.85, [0xf08a1c, 0x9aa5b1][i % 2]); tube(4.2, 1.0, 2.66 + i * 0.12, 0.85, [0x9aa5b1, 0xf08a1c][i % 2]); }
  for (let i = 0; i < 3; i++) box(c, 0.5, 0.3, 0.32, [0xf2b01e, 0x39424e, 0xf2b01e][i], 4.2, 0.9, 3.7 + i * 0.28, { r: 0.04, roughness: 0.5 });
  coil(4.2, 1.7, 2.75, 0.26, 0x1f1f1f, Math.PI / 2); coil(4.2, 1.7, 3.35, 0.26, 0xf2b01e, Math.PI / 2); coil(4.2, 1.7, 3.95, 0.26, 0xe5484d, Math.PI / 2);
  ao(c, 1.1, 2.5, 4.2, 3.3, 1.3);
  // coffrets électriques le long du mur gauche
  for (let i = 0; i < 2; i++) { const z = -2.6 - i * 0.9; box(c, 0.4, 1.5, 0.7, 0x9aa5b1, -4.7, 0, z, { r: 0.03, roughness: 0.4, metalness: 0.5 }); box(c, 0.02, 1.2, 0.55, 0x6f7b88, -4.49, 0.15, z, { r: 0, cast: false }); box(c, 0.03, 0.06, 0.06, mat(i ? 0xe5484d : 0x35d36e, { emissive: i ? 0xe5484d : 0x35d36e, emissiveIntensity: 1.8 }), -4.48, 1.2, z + 0.2, { r: 0, cast: false }); }
}
/* touches d'intérieur modernes : lampadaire design à halo chaud, table d'appoint avec vase et feuillage */
function roomSofaCol(id) { const pal = [0x3b4a5c, 0x8a5a44, TH.sofa, 0x5b6b4a]; if (SX.bakery) { pal[0] = pal[1] = pal[2] = pal[3] = TH.sofa; } else if (SX.trade) { pal[0] = TH.sofa; pal[3] = TH.sofa; } return pal[id.length % 4]; }
function loungeSofa(c, id, px, pz, ry = Math.PI / 2) { /* canapé design : assise tissu, coussins, pieds bois */
    const col = roomSofaCol(id); c.userData.sofaCol = col; const fab = mat(col, { roughness: 0.95 }), oak = mat(0xc89b6a, { roughness: 0.5 });
    const sg = new THREE.Group(); sg.position.set(px, 0, pz); sg.rotation.y = ry; c.add(sg);
    box(sg, 2.1, 0.26, 0.9, fab, 0, 0.16, 0, { r: 0.07 }); box(sg, 2.1, 0.5, 0.2, fab, 0, 0.3, -0.36, { r: 0.08 });
    for (const s of [-1, 1]) box(sg, 0.16, 0.34, 0.9, fab, s * 1.0, 0.24, 0, { r: 0.06 });
    for (const s of [-1, 1]) box(sg, 0.9, 0.12, 0.62, fab, s * 0.47, 0.42, 0.06, { r: 0.05 });
    for (const s of [-1, 1]) box(sg, 0.8, 0.34, 0.1, fab, s * 0.47, 0.5, -0.2, { r: 0.05 });
    for (const sx of [-0.95, 0.95]) for (const sz of [-0.36, 0.36]) cyl(sg, 0.025, 0.02, 0.16, oak, sx, 0, sz, 8);
    ao(c, 2.3, 1.2, px, pz, 1.35);
}
let _poolTex = null;
function modernTouches(id, c) {
  if (id !== 'ventes' && id !== 'direction') return;
  if (SX.bakery && id === 'ventes') return;
  const lx = -4.4, lz = 2.15, metal = mat(0x2b2f36, { roughness: 0.35, metalness: 0.8 });
  cyl(c, 0.17, 0.19, 0.025, metal, lx, 0, lz, 24); cyl(c, 0.012, 0.012, 1.5, metal, lx, 0.02, lz, 8);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.3, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffd9a0, emissiveIntensity: 1.5, side: THREE.DoubleSide, roughness: 0.9 }));
  shade.position.set(lx, 1.62, lz); c.add(shade);
  if (!_poolTex) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,214,150,0.9)'); gr.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); _poolTex = new THREE.CanvasTexture(cv); _poolTex.colorSpace = THREE.SRGBColorSpace; }
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: _poolTex, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(lx + 0.3, 0.02, lz); c.add(pool);
  loungeSofa(c, id, -3.95, 0.55);
  const tx = -4.05, tz = -0.85, wood = mat(0xd8c3a0, { roughness: 0.5 });
  cyl(c, 0.27, 0.27, 0.03, wood, tx, 0.5, tz, 28); cyl(c, 0.018, 0.018, 0.5, metal, tx, 0, tz, 8); cyl(c, 0.16, 0.16, 0.02, metal, tx, 0, tz, 20);
}
function buildRoom(id) {
  const d = DEPTS[id], Rm = { id, dyn: {} };
  const g = new THREE.Group(); g.position.set(d.x, FLOOR_Y, d.z); g.userData.pick = { type: 'room', id }; interior.add(g); pickRoots.push(g);
  Rm.group = g;
  const tile = box(g, 9.7, 0.08, 9.7, FLOORS[id](), 0, 0, 0, { cast: false });
  Rm.frameMat = new THREE.MeshStandardMaterial({ color: SC.ok, emissive: SC.ok, emissiveIntensity: 0.6, roughness: 0.5 });
  {
  box(g, 9.5, 0.03, 0.09, Rm.frameMat, 0, 0.08, -4.7, { cast: false }); box(g, 9.5, 0.03, 0.09, Rm.frameMat, 0, 0.08, 4.7, { cast: false });
  box(g, 0.09, 0.03, 9.5, Rm.frameMat, -4.7, 0.08, 0, { cast: false }); box(g, 0.09, 0.03, 9.5, Rm.frameMat, 4.7, 0.08, 0, { cast: false });
  }
  /* alerte : halo rouge au sol (vue intérieure) + balise pulsante au-dessus du toit (vue extérieure) */
  Rm.alarm = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 9.4), new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); Rm.alarm.rotation.x = -Math.PI / 2; Rm.alarm.position.y = 0.12; Rm.alarm.visible = false; Rm.alarm.renderOrder = 5; g.add(Rm.alarm);
  { const bg = new THREE.Group(); bg.position.set(d.x, roofY + 0.9, d.z); bg.visible = false;
    const bm = () => new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 8, 40), bm()); ring.rotation.x = Math.PI / 2; bg.add(ring);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 1.1, 5, 16, 1, true), bm()); col.position.y = 2.5; col.material.opacity = 0.28; bg.add(col);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), bm()); dot.position.y = 5.3; bg.add(dot);
    roofG.add(bg); Rm.beacon = { g: bg, ring, col, dot }; }
  const c = new THREE.Group(); c.position.y = 0.08; g.add(c); Rm.c = c;
  Rm.label = makeLabel(g, 0, 2.0, -1.6); Rm.label.onclick = () => select({ type: 'room', id });
  const BZ = -4.68;
  modernTouches(id, c);
  if (id !== 'stock') poster(c, -4.66, 1.45, -1.9, 1.5, 1.0, Math.PI / 2, 3 + (id.length % 5));
  if (SX.bakery && bakeryRoom(id, c, Rm, BZ)) { rooms[id] = Rm; return Rm; }
  if (SX.extra && extraRoom(id, c, Rm, BZ)) { rooms[id] = Rm; return Rm; }

  if (id === 'ventes') {
    box(c, 3.9, 1.05, 0.7, TH.deep, 0, 0, 0.9, { r: 0.05, roughness: 0.4 }); box(c, 4.15, 0.07, 0.95, 0xf4f1ea, 0, 1.05, 0.9, { r: 0.03, roughness: 0.2 });
    box(c, 3.4, 0.04, 0.02, mat(TH.led1, { emissive: TH.led2, emissiveIntensity: 1.6 }), 0, 0.18, 1.26, { cast: false });
    darkLogoPlane(c, 1.7, 0.72, 0, 0.5, 1.255, 0);
    box(c, 0.34, 0.015, 0.24, 0xc5ccd3, 0.9, 1.12, 0.85, { metalness: 0.7, roughness: 0.3 }); box(c, 0.34, 0.22, 0.015, DARK, 0.9, 1.13, 0.75);
    person(c, -0.3, 0.1, { face: 0, stand: true, top: TH.deep });
    desk(c, -3.0, -2.9); desk(c, 3.0, -2.9);
    
    poster(c, -3.0, 1.0, BZ + 0.02, 1.2, 0.9, 0, 1); poster(c, 3.0, 1.0, BZ + 0.02, 1.2, 0.9, 0, 2);
    Rm.board = makeBoard(c, 3.4, 1.35, 0, 0.65, BZ, (x, w, h, s, st) => {
      txt(x, 'OBJECTIF DU MOIS', 28, 38, 24, '#1b2733', 700); txt(x, pct(s.ca_mois, s.objectif) + ' %', 28, 106, 78, '#1f2a37', 700);
      txt(x, chf(s.ca_mois), 28, 164, 26, '#1b2733', 600); barFill(x, 28, 190, w - 56, 20, s.ca_mois / s.objectif, st);
    });
    Rm.wps = [[-3, 3.4], [-0.6, 3.0], [-2.8, 1.8]]; person(c, -3, 3.4, { wps: Rm.wps });
  }
  if (id === 'devis') {
    desk(c, -3, -1.8); desk(c, 0, -1.8); desk(c, 3, -1.8);
    Rm.dyn.papers = []; loungeSofa(c, id, 3.95, 3.0, -Math.PI / 2);
    plant(c, -4.2, 3.9, 1.1); plant(c, 4.2, -4.0, 1);
    wallWindow(c, -4.78, 0.9, -1.8, 1.7, 1.2, Math.PI / 2); wallWindow(c, -4.78, 0.9, 2.2, 1.7, 1.2, Math.PI / 2);
    Rm.board = makeBoard(c, 3.4, 1.35, 0, 0.65, BZ, (x, w, h, s, st) => {
      txt(x, 'TAUX D\'ACCEPTATION', 28, 38, 24, '#1b2733', 700); txt(x, pct(s.acceptes, s.envoyes) + ' %', 28, 106, 78, '#1f2a37', 700);
      txt(x, `${s.envoyes} envoyés · ${s.acceptes} acceptés`, 28, 164, 24, '#1b2733', 600); barFill(x, 28, 190, w - 56, 20, s.envoyes ? s.acceptes / s.envoyes : 0, st);
    });
    Rm.wps = [[-2.5, 3.4], [0.4, 2.5], [-1.6, 3.9]]; person(c, -2.5, 3.4, { wps: Rm.wps });
  }
  if (id === 'planning') {
    box(c, 4.2, 0.06, 1.8, WOOD, 0, 0.72, 0.5, { r: 0.03 }); for (const sx of [-1.9, 1.9]) box(c, 0.1, 0.72, 1.5, METAL, sx, 0, 0.5);
    const mapM = new THREE.MeshStandardMaterial({ color: 0xd6ecf2, roughness: 0.6 }); const mp = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.0), mapM); mp.rotation.x = -Math.PI / 2; mp.position.set(0, 0.785, 0.5); c.add(mp);
    for (const [px, pz] of [[-0.5, 0.3], [0.3, 0.7], [0.6, 0.2]]) { cyl(c, 0.03, 0.03, 0.16, 0xe5484d, px, 0.78, pz + 0.3, 8); ball(c, 0.06, 0xe5484d, px, 0.97, pz + 0.3); }
    for (const px of [-1.4, 0, 1.4]) { chairAt(c, px, 1.85, Math.PI, 0x4f5b6b); chairAt(c, px, -0.85, 0, 0x4f5b6b); }
    for (const px of [-1.4, 1.4]) laptopTable(c, px, 1.12);
    for (const px of [-1.4, 1.4]) { const pp = person(c, px, 1.72, { sit: true, face: Math.PI }); pp.handT = [0, 0.8, 0.22]; }
    ao(c, 4.4, 2.2, 0, 0.5, 1.3);
    plant(c, 4.2, -4.2, 1);
    Rm.board = makeBoard(c, 4.4, 1.4, 0, 0.62, BZ, (x, w, h, s) => {
      txt(x, 'SEMAINE · ' + s.interventions + ' interventions', 26, 32, 22, '#1b2733', 700);
      const cols = 7, rows = 3, gx = 26, gy = 60, cw = (w - 52) / cols, ch = (h - gy - 16) / rows, late = Math.min(s.retards, 21), done = Math.min(s.interventions, 21);
      for (let i = 0; i < cols * rows; i++) { const cx = gx + (i % cols) * cw, cy = gy + Math.floor(i / cols) * ch; rr(x, cx + 3, cy + 3, cw - 6, ch - 6, 7, i < late ? '#e5484d' : i < done ? TH.mainS : '#dde3ea'); if (i < late) txt(x, '!', cx + cw / 2, cy + ch / 2 + 1, 30, '#fff', 800, 'center'); }
    });
    Rm.wps = [[-3.2, 3.6], [3, 3.6], [0, 3.1]]; person(c, 3, 3.6, { wps: Rm.wps });
  }
  if (id === 'stock') {
    Rm.dyn.boxes = [];
    const rack = (x, z) => {
      for (const dx of [-1.45, 1.45]) for (const dz of [-0.5, 0.5]) box(c, 0.07, 2.05, 0.07, SX.bakery ? 0x39424e : 0x2b6cb0, x + dx, 0, z + dz, { roughness: 0.4, metalness: 0.4 });
      const cols = SX.trade ? [0xe9eef2, 0xc9d1d8, 0xf2b01e, 0x8a97a6, 0xd8b384] : [0xc79a63, 0xd8b384, 0xb98552, 0xe8dcc8, 0xa9784a];
      for (let l = 0; l < 3; l++) { const y = 0.14 + l * 0.68; box(c, 3.0, 0.06, 1.1, SX.bakery ? 0xd9d9d9 : 0xe8812a, x, y, z, { roughness: 0.4, metalness: 0.4 }); for (let i = 0; i < 4; i++) Rm.dyn.boxes.push(box(c, 0.6 + R() * 0.08, 0.42 + R() * 0.12, 0.78, cols[(l + i) % 5], x - 1.07 + i * 0.72, y + 0.06, z, { r: 0.02, roughness: 0.95 })); }
      ao(c, 3.2, 1.2, x, z, 1.25);
    };
    rack(-2.8, -4.05); rack(0.55, -4.05);
    const pallet = (x, z, n) => { for (let i = 0; i < 3; i++) box(c, 1.2, 0.04, 0.12, 0xb08b5a, x, 0.08, z - 0.45 + i * 0.45, { roughness: 1 }); box(c, 1.2, 0.07, 1.1, 0xb08b5a, x, 0.12, z, { roughness: 1 }); for (let i = 0; i < n; i++) box(c, 0.56, 0.45, 0.56, rpick([0xc79a63, 0xd8b384, 0xb98552]), x - 0.3 + (i % 2) * 0.6, 0.19 + Math.floor(i / 4) * 0.47, z - 0.3 + (Math.floor(i / 2) % 2) * 0.6, { r: 0.02, roughness: 0.95 }); box(c, 1.2, 0.02, 1.1, 0xe8f0f5, x, 0.19, z, { cast: false }); ao(c, 1.3, 1.3, x, z, 1.3); };
    if (SX.trade) tradePallets(c); else { pallet(-3.2, 2.6, 8); pallet(-1.6, 3.8, 4); }
    // chariot élévateur
    const fk = new THREE.Group(); fk.position.set(0.8, 0, 2.4); fk.rotation.y = -0.5; c.add(fk);
    box(fk, 1.0, 0.7, 1.7, 0xf2b01e, 0, 0.2, -0.2, { r: 0.1, roughness: 0.5 }); box(fk, 0.9, 0.1, 0.8, 0x2b3440, 0, 0.95, -0.2); for (const sx of [-0.45, 0.45]) box(fk, 0.05, 1.0, 0.05, 0x2b3440, sx, 0.9, 0.2);
    box(fk, 0.8, 0.1, 0.8, 0x2b3440, 0, 1.9, -0.2); box(fk, 0.12, 1.8, 0.12, 0x39424e, -0.25, 0.1, 0.7); box(fk, 0.12, 1.8, 0.12, 0x39424e, 0.25, 0.1, 0.7);
    for (const sx of [-0.25, 0.25]) box(fk, 0.1, 0.06, 1.0, 0x39424e, sx, 0.15, 1.15);
    for (const sx of [-0.52, 0.52]) for (const sz of [-0.7, 0.4]) { const w = cyl(fk, 0.26, 0.26, 0.2, 0x1f2429, sx, 0, sz, 14); w.rotation.z = Math.PI / 2; w.position.y = 0.26; }
    ao(fk, 1.2, 2, 0, 0.3, 1.3); accSlots.fk.push({ c, fk });
    { const tw = person(c, -2.2, -0.9, { wps: [[-2.2, -0.9], [2.0, -0.9], [2.0, 0.4], [-2.2, 0.4]], speed: 0.95 }); tw.tech = true; }
    // marquage au sol
    box(c, 0.12, 0.012, 7.5, 0xf2c200, -4.3, 0.0, 0.0, { cast: false, roughness: 1 }); box(c, 0.12, 0.012, 7.5, 0xf2c200, 4.3, 0.0, 0.0, { cast: false, roughness: 1 });
    box(c, 0.9, 0.5, 0.6, (SX.trade ? 0x6b7480 : 0x4a90c2), 4.0, 0, -1.6, { r: 0.05 }); box(c, 0.9, 0.5, 0.6, (SX.trade ? 0x6b7480 : 0x4a90c2), 4.0, 0.5, -1.6, { r: 0.05 }); ao(c, 1, 0.7, 4.0, -1.6, 1.3);
    cyl(c, 0.38, 0.38, 0.9, SX.trade ? 0xe8812a : 0x2f6f8f, 4.2, 0, 0.6, 14, { roughness: 0.5 });
    Rm.board = makeBoard(c, 2.4, 1.35, 3.4, 0.65, BZ, (x, w, h, s, st) => {
      txt(x, 'NIVEAU DE STOCK', 22, 36, 20, '#1b2733', 700); txt(x, s.niveau + ' %', 22, 104, 70, '#1f2a37', 700);
      txt(x, s.articles_bas + ' article' + (s.articles_bas > 1 ? 's' : '') + ' bas', 22, 160, 22, '#1b2733', 600); barFill(x, 22, 184, w - 44, 18, s.niveau / 100, st);
    });
  }
  if (id === 'facturation') {
    desk(c, -3, -2.0); desk(c, 0, -2.0); desk(c, 3, -2.0);
    for (let i = 0; i < 3; i++) cabinet(c, -3.6 + i * 0.95, -4.3);
    Rm.dyn.red = []; loungeSofa(c, id, -3.95, 3.0);
    
    wallWindow(c, -4.78, 0.9, 0.0, 1.8, 1.2, Math.PI / 2); wallWindow(c, -4.78, 0.9, 3.4, 1.4, 1.2, Math.PI / 2);
    Rm.board = makeBoard(c, 3.0, 1.35, 3.1, 0.65, BZ, (x, w, h, s, st) => {
      txt(x, 'IMPAYÉS', 22, 36, 20, '#1b2733', 700); txt(x, nf.format(Math.round(s.impayes)), 22, 104, 70, '#1f2a37', 700);
      txt(x, CUR + ' · ' + s.retards + ' facture' + (s.retards > 1 ? 's' : '') + ' en retard', 22, 160, 22, st === 'ok' ? '#15803d' : st === 'warn' ? '#b45309' : '#c62828', 700);
    });
    Rm.wps = [[0, 3.6], [3.2, 3.2], [-1.5, 2.0]]; person(c, 0, 3.6, { wps: Rm.wps });
  }
  if (id === 'direction') {
    box(c, 2.8, 0.06, 1.1, 0xf0f2f4, -2.2, 0.72, -2.0, { r: 0.03, roughness: 0.3 }); for (const sx of [-3.5, -0.9]) box(c, 0.1, 0.72, 1.0, 0x3b4350, sx, 0, -2.0);
    box(c, 0.1, 0.2, 0.1, DARK, -2.3, 0.78, -2.25); box(c, 0.78, 0.44, 0.025, DARK, -2.3, 0.96, -2.3, { r: 0.012 });
    const s2 = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.38), SCREEN_MATS[1]); s2.position.set(-2.3, 1.17, -2.287); c.add(s2);
    box(c, 0.42, 0.014, 0.14, 0x39424e, -2.3, 0.78, -1.66); box(c, 0.2, 0.01, 0.28, 0xf2efe8, -1.4, 0.78, -1.9, { cast: false });
    box(c, 0.56, 0.12, 0.54, 0x1f2a37, -2.3, 0.42, -1.08, { r: 0.05, roughness: 0.4 }); box(c, 0.56, 0.7, 0.1, 0x1f2a37, -2.3, 0.5, -0.85, { r: 0.05, roughness: 0.4 }); cyl(c, 0.04, 0.04, 0.34, METAL, -2.3, 0.08, -1.08, 8); ao(c, 3, 1.3, -2.2, -1.5, 1.3);
    { const dp = person(c, -2.3, -1.2, { sit: true, face: Math.PI, top: 0x1f2a37 }); dp.handT = [0, 0.82, 0.33]; dp.nick = 'Maxime'; }
    box(c, 2.8, 0.06, 1.3, 0xf0f2f4, 2.6, 0.72, 1.8, { r: 0.03, roughness: 0.3 }); for (const sx of [1.4, 3.8]) box(c, 0.1, 0.72, 1.1, 0x3b4350, sx, 0, 1.8);
    for (const px of [1.9, 3.3]) { chairAt(c, px, 3.0, Math.PI, 0x2a2f45); chairAt(c, px, 0.6, 0, 0x2a2f45); }
   
    cyl(c, 0.14, 0.12, 0.2, 0xe9e3d8, 2.6, 0.78, 1.8, 14); ao(c, 3, 1.5, 2.6, 1.8, 1.3);
    bookshelf(c, -3.5, -4.5, 2.2, 1.9);
    plant(c, 4.2, -4.2, 1);
    Rm.board = makeBoard(c, 4.0, 1.35, 2.2, 0.65, BZ, (x, w, h, s) => {
      txt(x, 'VUE DIRECTION', 26, 32, 20, '#1b2733', 700);
      const bars = [[SX.bCa || 'CA', pct(s.ventes.ca_mois, s.ventes.objectif), LOGIC.ventes.status(s.ventes)], [SX.bDevis || 'Devis', pct(s.devis.acceptes, s.devis.envoyes), LOGIC.devis.status(s.devis)], [SX.bStock || 'Stock', s.stock.niveau, LOGIC.stock.status(s.stock)], ['Marge', Math.min(100, s.direction.marge * 2.5), LOGIC.direction.status(s.direction)]];
      bars.forEach((b, i) => { const bx = 26 + i * ((w - 52) / 4), bw = (w - 52) / 4 - 22, bh = 104; rr(x, bx, 54, bw, bh, 8, '#dde3ea'); const fh = (bh * Math.min(100, b[1]) / 100) * (1 + 0.03 * Math.sin(BT * 2.2 + i * 1.3)); rr(x, bx, 54 + bh - fh, bw, Math.max(10, fh), 8, SCSS[b[2]]); txt(x, b[0], bx + bw / 2, 190, 20, '#1f2a37', 700, 'center'); });
    });
    Rm.wps = [[-3, 3.6], [0, 2.4], [-1.5, 3.8]]; person(c, -3, 3.6, { wps: Rm.wps });
  }
  if (SX.extra) extraDress(id, c, Rm);
  rooms[id] = Rm; return Rm;
}
Object.keys(DEPTS).forEach(buildRoom);

/* ---- chantiers (extérieur) ---- */
const sites = {};
const TRK_RY = -Math.PI / 2;
const cranes = []; const craneSlots = []; const siteGroups = [];
/* chantiers : cour clôturée (barrières de chantier + portail), sol en gravier, ouvriers au travail */
const BEACON = new THREE.MeshStandardMaterial({ color: 0xff8a1f, emissive: 0xff8a1f, emissiveIntensity: 2 });
const HAZ = (() => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 32; const g = cv.getContext('2d'); g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#f08a1f'; for (let i = -2; i < 8; i++) { g.beginPath(); g.moveTo(i * 20, 32); g.lineTo(i * 20 + 14, 32); g.lineTo(i * 20 + 30, 0); g.lineTo(i * 20 + 16, 0); g.closePath(); g.fill(); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
const GRAVEL = ctex(256, 256, (g, w) => { g.fillStyle = '#c3baa8'; g.fillRect(0, 0, w, w); blotch(g, w, 70, '120,110,95', 0.16, 20, 70); blotch(g, w, 40, '235,228,214', 0.2, 20, 60); specks(g, w, 7000, '85,78,68', 0.12, 0.4); }, [3, 3]);
function siteCompound(g, idx) {
  const xA = -7.0, xB = idx === 2 ? 5.6 : 8.2, zA = -4.2, zB = 10.5, GWH = 2.1, cx = (xA + xB) / 2, cz = (zA + zB) / 2;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(xB - xA, zB - zA), new THREE.MeshStandardMaterial({ map: GRAVEL, roughness: 1 })); fl.rotation.x = -Math.PI / 2; fl.position.set(cx, 0.045, cz); fl.receiveShadow = true; g.add(fl);
  const pmat = mat(0x39424e, { roughness: 0.5, metalness: 0.4 });
  const run = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(-(z2 - z1), x2 - x1), n = Math.max(1, Math.round(len / 2.4)), sp = len / n;
    for (let i = 0; i <= n; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.25, 0.09), pmat); p.position.set(x1 + (x2 - x1) * (i / n), 0.65, z1 + (z2 - z1) * (i / n)); p.castShadow = true; g.add(p); }
    for (const y of [0.4, 0.82]) { const t = HAZ.clone(); t.needsUpdate = true; t.repeat.set(len / 0.9, 1); const b = new THREE.Mesh(new THREE.BoxGeometry(len, 0.3, 0.035), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); b.position.set((x1 + x2) / 2, y + 0.1, (z1 + z2) / 2); b.rotation.y = ang; b.castShadow = true; g.add(b); }
  };
  run(xA, zA, xB, zA); run(xA, zA, xA, zB); run(xB, zA, xB, zB); run(xA, zB, -GWH, zB); run(GWH, zB, xB, zB);
  for (const sx of [-GWH, GWH]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.7, 0.2), pmat); p.position.set(sx, 0.85, zB); p.castShadow = true; g.add(p); const bc = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), BEACON); bc.position.set(sx, 1.78, zB); g.add(bc); }
  const pt = TEX.paving(0.7, 0.8); const pv2 = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.1), new THREE.MeshStandardMaterial({ map: pt, color: 0xc9c3b6, roughness: 0.9 })); pv2.rotation.x = -Math.PI / 2; pv2.position.set(0, 0.062, 12.05); pv2.receiveShadow = true; g.add(pv2);
}
const SITE_BEACONS = BEACON;
SITES.forEach((s, idx) => {
  const g = new THREE.Group(); g.position.set(s.x, 0, s.z); g.userData.pick = { type: 'site', id: s.id }; scene.add(g); pickRoots.push(g);
  g.rotation.y = [-Math.PI / 2, Math.PI / 2, Math.PI][idx];
  box(g, 5.4, 3.2, 4.2, 0xdfe4e8, 0, 0, 0, { roughness: 0.6 });
  box(g, 5.8, 0.28, 4.6, 0xf4f6f7, 0, 3.2, 0, { roughness: 0.3, r: 0.04 });
  box(g, 3.6, 1.9, 2.8, 0x222a32, 0.7, 3.48, -0.5, { roughness: 0.4, metalness: 0.3 });
  box(g, 3.64, 0.8, 2.84, mat(0x6fb2d2, { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.55 }), 0.7, 3.9, -0.5, { cast: false });
  box(g, 3.9, 0.07, 3.1, new THREE.MeshBasicMaterial({ color: TH.glow, toneMapped: false }), 0.7, 5.4, -0.5, { cast: false });
  for (const wx of [-1.4, 1.4]) box(g, 1.5, 1.4, 0.08, mat(0x5a9ebf, { roughness: 0.08, metalness: 0.2 }), wx, 1.1, 2.12);
  box(g, 0.9, 1.9, 0.08, TH.deep, 0, 0, 2.12);
  // échafaudage
  const sc = new THREE.Group(); sc.position.set(-3.4, 0, 0.2); g.add(sc);
  for (const px of [-0.4, 0.4]) for (const pz of [-1.6, 1.6]) box(sc, 0.06, 3.4, 0.06, 0x7d8791, px, 0, pz, { metalness: 0.5, roughness: 0.4 });
  for (const y of [1.1, 2.2, 3.3]) box(sc, 1.0, 0.06, 3.4, 0xc9a27a, 0, y, 0, { cast: false }); for (const y of [1.6, 2.7]) box(sc, 0.04, 0.04, 3.4, 0x7d8791, 0.45, y, 0, { cast: false });
  // matériaux
  box(g, 1.4, 0.3, 1.0, 0xb08b5a, 3.6, 0, 2.2, { roughness: 1 }); for (let i = 0; i < 3; i++) box(g, 0.5, 0.35, 0.3, 0xcfc7b8, 3.4 + i * 0.5, 0.3, 2.2);
  cyl(g, 0.4, 0.4, 0.9, (SX.trade ? 0x6b7480 : 0x4a90c2), -2.4, 0, 3.0, 12);
  // grue
  if (idx !== 1) { const cr = new THREE.Group(); cr.position.set(3.8, 0, -2.4); g.add(cr); box(cr, 0.35, 8.2, 0.35, 0xf2b01e, 0, 0, 0, { roughness: 0.5 }); const jib = new THREE.Group(); jib.position.y = 8.2; cr.add(jib); box(jib, 6.2, 0.25, 0.25, 0xf2b01e, 1.4, 0, 0); box(jib, 1.2, 0.8, 0.5, 0x39424e, -1.6, 0, 0); cyl(jib, 0.02, 0.02, 2.0, 0x2b3440, 3.4, -2.0, 0, 6); box(jib, 0.3, 0.3, 0.3, 0xe5484d, 3.4, -2.3, 0); cranes.push(jib); craneSlots.push({ g, cr, jib }); }
  ao(g, 5.4, 4.2, 0, 0, 1.15, 0.07);
  const L = makeLabel(g, 0, 7.4, 0, false); L.onclick = () => select({ type: 'site', id: s.id });
  const flag = box(g, 0.9, 0.5, 0.06, mat(SC.ok, { emissive: SC.ok, emissiveIntensity: 0.4 }), 4.55, 4.3, 1.8);
  cyl(g, 0.05, 0.05, 3.6, 0x4f5b6b, 4.1, 0, 1.8, 6);
  siteCompound(g, idx);
  if (idx === 0) junction(28.3, s.z, 1, 0, 2.8, 1.3); else if (idx === 1) junction(-28.3, s.z, -1, 0, 2.8, 1.3); else junction(s.x, 21.3, 0, 1, 2.8, 1.3);
  sites[s.id] = { g, flag, label: L, cfg: s }; siteGroups.push({ g, idx });
});


/* ---- parking, véhicules, décor ---- */
const vehSlots = [];
function carMesh(kind, color) {
  const g = new THREE.Group(); g.visible = false; vehSlots.push({ g, kind }); /* masqué tant que le modèle 3D réaliste n'est pas chargé (plus de voitures « carrées ») */
  const body = mat(color, { roughness: 0.28, metalness: 0.5 }), glass = mat(0x24313d, { roughness: 0.08, metalness: 0.3 });
  if (kind === 'van') {
    box(g, 1.6, 1.35, 2.7, mat(0xffffff, { roughness: 0.35, metalness: 0.2 }), 0, 0.38, -0.35, { r: 0.12 }); box(g, 1.5, 1.0, 1.15, body, 0, 0.38, 1.45, { r: 0.14 }); box(g, 1.4, 0.45, 0.04, glass, 0, 0.95, 2.0, { r: 0.02 }); box(g, 1.62, 0.1, 2.7, body, 0, 1.6, -0.35, { r: 0.04 });
    for (const sx of [-0.55, 0.55]) box(g, 0.25, 0.14, 0.05, mat(0xfff3c4, { emissive: 0xffe9a0, emissiveIntensity: 2 }), sx, 0.6, 2.05, { cast: false });
  } else {
    box(g, 1.5, 0.62, 3.0, body, 0, 0.35, 0, { r: 0.18 }); box(g, 1.3, 0.52, 1.6, glass, 0, 0.95, -0.1, { r: 0.16 }); box(g, 1.34, 0.1, 1.64, body, 0, 1.45, -0.1, { r: 0.05 });
    for (const sx of [-0.5, 0.5]) { box(g, 0.28, 0.12, 0.05, mat(0xfff3c4, { emissive: 0xffe9a0, emissiveIntensity: 2 }), sx, 0.62, 1.5, { cast: false }); box(g, 0.28, 0.1, 0.05, mat(0xe5484d, { emissive: 0xe5484d, emissiveIntensity: 1.5 }), sx, 0.62, -1.5, { cast: false }); }
  }
  for (const sx of [-0.78, 0.78]) for (const sz of kind === 'van' ? [-1.2, 1.5] : [-1.0, 1.0]) { const w = cyl(g, 0.34, 0.34, 0.24, 0x1d2126, sx, 0, sz, 16); w.rotation.z = Math.PI / 2; w.position.y = 0.34; const rim = cyl(g, 0.2, 0.2, 0.26, 0xcfd6dc, sx, 0, sz, 12, { metalness: 0.8, roughness: 0.3 }); rim.rotation.z = Math.PI / 2; rim.position.y = 0.34; }
  ao(g, 1.7, 3.2, 0, 0, 1.25, 0.02); return g;
}
const movers = []; window.__movers = movers;
const addMover = (path, y, color, s, speed, dir) => { const g = carMesh('car', color); scene.add(g); movers.push({ g, path, y, s, speed, dir }); };
// une vitesse par voie : jamais de dépassement, donc jamais de voiture qui en traverse une autre
const LT = SX.trade; /* secteur Service : trafic allégé */
(LT ? [10] : [10, 95]).forEach((s) => addMover(RING, 0.05, 0xf08c3a, s, 3.8, 1));
(LT ? [50] : [50, 135]).forEach((s) => addMover(RING, 0.05, 0x7a6cc4, s, 3.4, -1));
(LT ? [20] : [20, 248]).forEach((s) => addMover(OUT, 0.05, 0xd45d79, s, 5.0, 1));
(LT ? [130] : [130, 358]).forEach((s) => addMover(OUT, 0.05, 0x2a4d8f, s, 4.4, -1));
(LT ? [0, 180] : [0, 90, 180]).forEach((s) => addMover(STREET, 0.075, 0x39424e, s, 5.4, 1));
(LT ? [135] : [45, 135, 225]).forEach((s) => addMover(STREET, 0.075, 0xe9e9e9, s, 4.6, -1));
// parking
(function parking() {
  const asM = (w, d, rx, rz) => { const t = TEX.asphaltPlain.clone(); t.needsUpdate = true; t.repeat.set(w / 9, d / 9); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }); };
  const flat = (w, d, x, z, y, m) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); q.rotation.x = -Math.PI / 2; q.position.set(x, y, z); q.receiveShadow = true; scene.add(q); return q; };
  const PX = -2, PZ = 27.7, PW = 21, PD = 12;
  flat(PW, PD, PX, PZ, 0.056, asM(PW, PD));
  // liaisons routières : entrée depuis l'anneau, sortie vers le boulevard, + deux liaisons est/ouest vers le boulevard
  const road = (len, wd, x, z, alongX) => { const t = TEX.asphaltBranch.clone(); t.needsUpdate = true; t.repeat.set(1, len / 9); const g = new THREE.PlaneGeometry(wd, len); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.position.set(x, 0.057, z); if (alongX) m.rotation.y = Math.PI / 2; m.receiveShadow = true; scene.add(m); };
  road(0.9, 4.4, PX, 21.25, false); junction(PX, 21.3, 0, 1, 4.4, 1.5); junction(28.3, 10, 1, 0, 4.2, 1.8); junction(67.3, 10, -1, 0, 4.2, 1.8); junction(-28.3, -10, -1, 0, 4.2, 1.8); junction(-67.3, -10, 1, 0, 4.2, 1.8);       // entrée courte + sortie jusqu'au boulevard
  road(38.8, 4.2, 47.7, 10, true); road(38.8, 4.2, -47.7, -10, true);         // liaisons ring -> boulevard
  // bordures
  const curbM = mat(0xdfe3e6, { roughness: 0.8 });
  const curb = (w, d, x, z) => box(scene, w, 0.16, d, curbM, x, 0, z, { r: 0.04 });
  curb(PW + 0.4, 0.3, PX, PZ + PD / 2 + 0.15); curb(0.3, PD, PX - PW / 2 - 0.15, PZ); curb(0.3, PD, PX + PW / 2 + 0.15, PZ);
  curb(PW / 2 - 2.6, 0.3, PX - PW / 4 - 1.3 + 0.0 - 0.0, PZ - PD / 2 - 0.15); curb(PW / 2 - 2.6, 0.3, PX + PW / 4 + 1.3, PZ - PD / 2 - 0.15);
  // places : 7 de chaque côté, lignes blanches, allée centrale avec marquage
  const lineM = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 1 });
  const bayD = 3.5, rowA = PZ - PD / 2 + bayD / 2, rowB = PZ + PD / 2 - bayD / 2, x0 = PX - PW / 2;
  const MARK = SX.extra !== 'garage'; /* garage : parking sans marquage au sol */
  if (MARK) for (const rz of [rowA, rowB]) for (let i = 0; i <= 7; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.12, bayD - 0.2), lineM); l.rotation.x = -Math.PI / 2; l.position.set(x0 + i * 3, 0.062, rz); scene.add(l); }
  if (MARK) for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.12), lineM); l.rotation.x = -Math.PI / 2; l.position.set(x0 + 1.2 + i * 2.35, 0.062, PZ); scene.add(l); }
  // flèches de circulation
  const arrM = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 1 });
  if (MARK) for (const ax of [x0 + 4, x0 + 12.5]) { const sh = new THREE.Shape(); sh.moveTo(0.6, 0); sh.lineTo(-0.2, 0.35); sh.lineTo(-0.2, 0.12); sh.lineTo(-0.7, 0.12); sh.lineTo(-0.7, -0.12); sh.lineTo(-0.2, -0.12); sh.lineTo(-0.2, -0.35); const a = new THREE.Mesh(new THREE.ShapeGeometry(sh), arrM); a.rotation.x = -Math.PI / 2; a.position.set(ax, 0.063, PZ - 1.0); scene.add(a); }
  // voitures (variées) dans les places
  const cols = [0x2a4d8f, 0xe9e9e9, 0x2f9e6e, 0x39424e, 0xb5342c, 0xd9a24f, 0x8a97a6, 0x1f2a37];
  const taken = new Set(SX.trade ? [0, 1, 3, 4, 5, 6, 7, 8, 10, 11, 13] : [0, 1, 3, 4, 7, 8]);                                  // places libres + bornes de recharge
  let n = 0;
  for (const [ri, rz] of [rowA, rowB].entries()) for (let i = 0; i < 7; i++) { const key = ri * 7 + i; if (taken.has(key) || (key * 7 + 3) % 5 === 0) continue; const c = carMesh('car', cols[(n++ * 3 + ri) % cols.length]); vehSlots[vehSlots.length - 1].park = n; c.position.set(x0 + 1.5 + i * 3, 0.06, rz + (ri ? 0.1 : -0.1)); c.rotation.y = ri ? Math.PI : 0; scene.add(c); }
  // bornes de recharge : places lumineuses + borne
  const evC = new THREE.MeshStandardMaterial({ color: TH.glow, emissive: TH.glow, emissiveIntensity: 0.5, transparent: true, opacity: 0.3, toneMapped: false });
  const evPads = [];
  for (const [ri, i] of [[0, 0], [0, 1], [1, 0], [1, 1]]) { const rz = ri ? rowB : rowA; const pad = new THREE.Mesh(new THREE.PlaneGeometry(2.7, bayD - 0.5), evC.clone()); pad.rotation.x = -Math.PI / 2; pad.position.set(x0 + 1.5 + i * 3, 0.064, rz); scene.add(pad); evPads.push(pad); }
  for (const [x, z] of [[x0 + 3, rowA - bayD / 2 + 0.35], [x0 + 3, rowB + bayD / 2 - 0.35]]) {
    box(scene, 0.34, 1.25, 0.24, 0xf4f6f8, x, 0, z, { r: 0.05, roughness: 0.4 });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.34), new THREE.MeshBasicMaterial({ color: TH.glow, toneMapped: false })); scr.position.set(x, 0.95, z + (z < PZ ? 0.125 : -0.125)); scr.rotation.y = z < PZ ? 0 : Math.PI; scene.add(scr); evPads.push(scr);
  }
  const evCv = document.createElement('canvas'); evCv.width = 256; evCv.height = 128; const eg = evCv.getContext('2d'); eg.fillStyle = '#0b2533'; eg.fillRect(0, 0, 256, 128); eg.strokeStyle = TH.glowS; eg.lineWidth = 6; eg.strokeRect(4, 4, 248, 120); eg.fillStyle = TH.glowS; eg.font = '800 54px ' + FONT; eg.textAlign = 'center'; eg.textBaseline = 'middle'; eg.fillText('⚡ EV', 128, 66);
  const evSign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), new THREE.MeshBasicMaterial({ map: ptex(evCv), toneMapped: false })); evSign.position.set(x0 + 3, 2.3, PZ - PD / 2 + 0.7); scene.add(evSign); cyl(scene, 0.04, 0.04, 2.0, 0x3a444f, x0 + 3, 0, PZ - PD / 2 + 0.68, 8);
  // panneau P bleu lumineux à l'entrée
  const pCv = document.createElement('canvas'); pCv.width = 256; pCv.height = 256; const pg = pCv.getContext('2d'); pg.fillStyle = '#1565c0'; pg.beginPath(); pg.roundRect ? pg.roundRect(8, 8, 240, 240, 36) : pg.rect(8, 8, 240, 240); pg.fill(); pg.strokeStyle = '#fff'; pg.lineWidth = 8; pg.stroke(); pg.fillStyle = '#fff'; pg.font = '800 190px ' + FONT; pg.textAlign = 'center'; pg.textBaseline = 'middle'; pg.fillText('P', 128, 138);
  const pSign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: ptex(pCv), toneMapped: false })); pSign.position.set(PX + 3.8, 2.6, 21.5); scene.add(pSign); cyl(scene, 0.05, 0.05, 2.3, 0x3a444f, PX + 3.8, 0, 21.45, 8);
  // îlots plantés aux extrémités, lampadaires, bordure végétale
  for (const [x, z] of [[PX - PW / 2 - 1.4, PZ - 3.5], [PX - PW / 2 - 1.4, PZ + 3.5], [PX + PW / 2 + 1.4, PZ - 3.5], [PX + PW / 2 + 1.4, PZ + 3.5]]) tree(x, z, 0.8);
  for (let i = 0; i < 6; i++) { bush(scene, PX - PW / 2 + 1.2 + i * 3.4, PZ + PD / 2 + 0.95, 0.7, 0x6fa05f, 0); }
  for (const x of [PX - 8, PX + 8]) lamp(x, PZ + PD / 2 + 0.7, -Math.PI / 2);
  for (const x of [PX - 8, PX + 8]) lamp(x, PZ - PD / 2 - 0.7, Math.PI / 2);
  if (SX.extra === 'garage') xGarageEnv(PX, PZ, PW, PD);
  parkTick = (dt, t) => { const k = 0.55 + 0.35 * Math.sin(t * 2.2); evPads.forEach((p) => { if (p.material.transparent && p.material.opacity < 1) p.material.opacity = 0.14 + 0.26 * k; }); };
})();
/* promenade animée entre le boulevard et la ville : piste cyclable, trottoir, passants et cyclistes */
(function promenade() {
  const laneCv = document.createElement('canvas'); laneCv.width = 128; laneCv.height = 256; const lg = laneCv.getContext('2d');
  lg.fillStyle = '#b4553b'; lg.fillRect(0, 0, 128, 256); for (let i = 0; i < 400; i++) { lg.fillStyle = `rgba(${90 + Math.random() * 40},40,30,0.18)`; lg.fillRect(Math.random() * 128, Math.random() * 256, 2, 2); }
  lg.fillStyle = '#f4efe6'; lg.fillRect(2, 0, 4, 256); lg.fillRect(122, 0, 4, 256);
  lg.strokeStyle = '#f4efe6'; lg.lineWidth = 6; lg.lineCap = 'round'; for (const cy of [64, 192]) { lg.beginPath(); lg.arc(36, cy + 22, 16, 0, 7); lg.stroke(); lg.beginPath(); lg.arc(92, cy + 22, 16, 0, 7); lg.stroke(); lg.beginPath(); lg.moveTo(36, cy + 22); lg.lineTo(56, cy - 4); lg.lineTo(92, cy + 22); lg.moveTo(56, cy - 4); lg.lineTo(80, cy - 4); lg.lineTo(92, cy + 22); lg.stroke(); }
  const laneTex = ptex(laneCv); laneTex.wrapS = laneTex.wrapT = THREE.RepeatWrapping;
  const strips = [{ ax: 'z', f: -74.2, c: 10, len: 78, dir: 1 }, { ax: 'z', f: 74.2, c: 10, len: 78, dir: -1 }, { ax: 'x', f: 62.4, c: 0, len: 120, dir: 1 }];
  const walks = [{ ax: 'z', f: -77.2, c: 10, len: 78 }, { ax: 'z', f: 77.2, c: 10, len: 78 }, { ax: 'x', f: 65.6, c: 0, len: 120 }];
  const place = (ax, f, c, w, len, m, y) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, len), m); q.rotation.x = -Math.PI / 2; if (ax === 'x') q.rotation.z = Math.PI / 2; q.position.set(ax === 'z' ? f : c, y, ax === 'z' ? c : f); q.receiveShadow = true; scene.add(q); };
  strips.forEach((S) => { const t = laneTex.clone(); t.needsUpdate = true; t.repeat.set(1, S.len / 8); place(S.ax, S.f, S.c, 1.7, S.len, new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }), 0.075); });
  walks.forEach((W) => { const pt = TEX.paving(2.4 / 4, W.len / 4); place(W.ax, W.f, W.c, 2.4, W.len, new THREE.MeshStandardMaterial({ map: pt, color: 0xd6d0c2, roughness: 0.9 }), 0.074); });
  // mobilier : bancs, lampadaires, arbres en bacs
  walks.forEach((W) => { for (let u = -W.len / 2 + 9; u < W.len / 2 - 6; u += 15) { const px = W.ax === 'z' ? W.f : W.c + u, pz = W.ax === 'z' ? W.c + u : W.f, off = W.ax === 'z' ? Math.sign(W.f) * 1.35 : 1.35; const bx = W.ax === 'z' ? px + off : px, bz = W.ax === 'z' ? pz : pz + off; const g = new THREE.Group(); g.position.set(bx, 0, bz); g.rotation.y = W.ax === 'z' ? (W.f < 0 ? -Math.PI / 2 : Math.PI / 2) : Math.PI; scene.add(g); box(g, 1.6, 0.08, 0.42, 0x8a5a33, 0, 0.42, 0, { r: 0.02 }); box(g, 1.6, 0.4, 0.06, 0x8a5a33, 0, 0.5, -0.2, { r: 0.02 }); box(g, 0.08, 0.42, 0.4, 0x39424e, -0.7, 0, 0); box(g, 0.08, 0.42, 0.4, 0x39424e, 0.7, 0, 0); } });
  // passants
  const skins = [0xf1c9a5, 0xd9a47c, 0x8d5a3b, 0xf4d6bd], tops = [TH.glow, 0xe9e9e9, 0xd9a24f, 0xb5342c, 0x2f9e6e, 0x4a6fa5, 0xf2b8c6, 0x39424e], bots = [0x2f3640, 0x39424e, 0x4b5563, 0x1f2a37];
  const rp = (a) => a[Math.floor(R() * a.length)];
  const mkPerson = (top, bot, skin) => { const g = new THREE.Group(); const hipY = 0.82; const legs = []; for (const sx of [-0.1, 0.1]) { const lg2 = new THREE.Group(); lg2.position.set(sx, hipY, 0); box(lg2, 0.13, 0.82, 0.15, bot, 0, -0.82, 0, { r: 0.03 }); g.add(lg2); legs.push(lg2); }
    box(g, 0.4, 0.6, 0.24, top, 0, hipY, 0, { r: 0.08 }); ball(g, 0.13, skin, 0, hipY + 0.78, 0); const arms = []; for (const sx of [-0.27, 0.27]) { const ag = new THREE.Group(); ag.position.set(sx, hipY + 0.55, 0); box(ag, 0.09, 0.5, 0.1, top, 0, -0.5, 0, { r: 0.03 }); g.add(ag); arms.push(ag); } return { g, legs, arms }; };
  const walkers = [];
  walks.forEach((W) => { const n = Math.max(1, Math.round(W.len / 24)); for (let i = 0; i < n; i++) { const P = mkPerson(rp(tops), rp(bots), rp(skins)); scene.add(P.g); addNameTag(P, P.g, 1.95, 'ext'); walkers.push({ P, W, u: (R() - 0.5) * W.len, d: R() < 0.5 ? 1 : -1, sp: 0.9 + R() * 0.5, ph: R() * 6, off: (R() - 0.5) * 1.3 }); } });
  const mkBike = (jacket) => { const g = new THREE.Group(); const wheels = []; for (const wz of [-0.55, 0.55]) { const wg = new THREE.Group(); wg.position.set(0, 0.34, wz); const tm = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 8, 20), mat(0x1f2429)); tm.rotation.y = Math.PI / 2; wg.add(tm); const sp = box(wg, 0.02, 0.62, 0.02, 0x9aa1a9, 0, -0.31, 0, { cast: false }); wg.add(sp); g.add(wg); wheels.push(wg); }
    box(g, 0.05, 0.05, 1.1, TH.glow, 0, 0.55, 0); box(g, 0.05, 0.4, 0.05, TH.glow, 0, 0.35, -0.05); box(g, 0.44, 0.04, 0.04, 0x1f2429, 0, 0.98, 0.5);
    box(g, 0.34, 0.55, 0.2, jacket, 0, 0.8, -0.08, { r: 0.06 }).rotation.x = 0.35; ball(g, 0.12, rp(skins), 0, 1.5, 0.15); const legs = []; for (const sx of [-0.12, 0.12]) { const lg2 = new THREE.Group(); lg2.position.set(sx, 0.85, -0.1); box(lg2, 0.12, 0.55, 0.13, 0x2f3640, 0, -0.55, 0, { r: 0.03 }); g.add(lg2); legs.push(lg2); } return { g, wheels, legs }; };
  const bikes = [];
  strips.forEach((S) => { for (let i = 0; i < 2; i++) { const B = mkBike(rp(tops)); scene.add(B.g); addNameTag(B, B.g, 1.9, 'ext'); bikes.push({ B, S, u: (i / 2 - 0.5) * S.len, sp: 3.4 + R() * 1.4 }); } });
  const setXZ = (g, ax, f, c, u, dir) => { if (ax === 'z') { g.position.set(f, 0.075, c + u); g.rotation.y = dir > 0 ? 0 : Math.PI; } else { g.position.set(c + u, 0.075, f); g.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2; } };
  flowTick = (dt, t) => {
    walkers.forEach((w) => { w.u += w.d * w.sp * dt; const h = w.W.len / 2 - 2; if (w.u > h) { w.u = h; w.d = -1; } else if (w.u < -h) { w.u = -h; w.d = 1; } const ph = t * 5.2 * w.sp + w.ph, sw = Math.sin(ph) * 0.6;
      w.P.legs[0].rotation.x = sw; w.P.legs[1].rotation.x = -sw; w.P.arms[0].rotation.x = -sw * 0.8; w.P.arms[1].rotation.x = sw * 0.8; w.P.g.position.y = Math.abs(Math.cos(ph)) * 0.03;
      setXZ(w.P.g, w.W.ax, w.W.f + (w.W.ax === 'z' ? w.off : w.off), w.W.c, w.u, w.d); w.P.g.position.y = Math.abs(Math.cos(ph)) * 0.03; });
    bikes.forEach((b) => { b.u += b.S.dir * b.sp * dt; const h = b.S.len / 2 - 1; if (b.u > h) b.u = -h; else if (b.u < -h) b.u = h; const ph = t * b.sp * 2.4; b.B.wheels.forEach((wg) => { wg.rotation.x = ph; }); b.B.legs[0].rotation.x = Math.sin(ph * 0.5) * 0.7; b.B.legs[1].rotation.x = -Math.sin(ph * 0.5) * 0.7; setXZ(b.B.g, b.S.ax, b.S.f, b.S.c, b.u, b.S.dir); });
  };
})();
// voitures de service sur les chantiers (même modèle premium que le trafic)
siteGroups.forEach(({ g, idx }) => { if (idx !== 0) return; const sc = carMesh('car', 0xe9e9e9); sc.position.set(idx === 0 ? -5.6 : -6.0, 0.02, 5.2); sc.rotation.y = idx === 0 ? 0.35 : -0.3; g.add(sc); });
// aménagements autour du bâtiment
(function deco() {
  const gd = new THREE.Group(); scene.add(gd);
  for (let i = 0; i < 4; i++) { bush(gd, -12.6 + i * 2.0, 11.7, 0.85, 0x6fa05f, 0.36); bush(gd, 6.6 + i * 2.0, 11.7, 0.85, 0x6fa05f, 0.36); }
  box(gd, 8.2, 0.34, 1.3, 0xeceff1, -9.5, 0.07, 11.7, { cast: false, r: 0.14 }); box(gd, 8.2, 0.34, 1.3, 0xeceff1, 9.5, 0.07, 11.7, { cast: false, r: 0.14 });
  // bancs et mât
  for (const x of [-8, 8]) { const bg = new THREE.Group(); gd.add(bg); box(bg, 1.9, 0.12, 0.52, 0xeceff1, x, 0.46, 13.5, { r: 0.06, roughness: 0.5 }); box(bg, 1.9, 0.42, 0.1, 0xeceff1, x, 0.56, 13.27, { r: 0.05, roughness: 0.5 }); for (const sx of [-0.78, 0.78]) box(bg, 0.12, 0.46, 0.4, 0x2b3440, x + sx, 0, 13.5, { r: 0.04 }); accSlots.bench.push({ gd, bg, x, z: 13.5 }); }
  if (SX.bakery) { bistroSet(gd, -4.6, 12.7, 'vien', 0); bistroSet(gd, 4.6, 12.7, 'past', 1); }
})();
let flagT = 0;

/* étiquette entreprise (extérieur) */
const hqLabel = makeLabel(scene, 0, 9.6, 0, true); hqLabel.onclick = () => enter();

/* ---- animation du monde ---- */
function pathAt(P, s, dir) {
  const L = P.len; s = ((s % L) + L) % L; if (dir < 0) s = L - s;
  let i = 0; while (i < P.cum.length - 2 && P.cum[i + 1] < s) i++;
  const a = P.pts[i % P.pts.length], b = P.pts[(i + 1) % P.pts.length], k = (s - P.cum[i]) / (P.cum[i + 1] - P.cum[i] || 1);
  let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; if (dir < 0) { tx = -tx; tz = -tz; }
  return { x: a.x + (b.x - a.x) * k + -tz * 1.1, z: a.z + (b.z - a.z) * k + tx * 1.1, ang: Math.atan2(tx, tz) };
}
function updateWorld(dt, t) {
  if (shopTick) shopTick(dt, t); if (parkTick) parkTick(dt, t); if (signTick) signTick(dt, t); if (flowTick) flowTick(dt, t); screenTick(t); boardTick(t); BEACON.emissiveIntensity = Math.sin(t * 5) > 0 ? 2.4 : 0.4;
  if (fountainTick) fountainTick(t);
  if (REDUCED) return;
  for (const f of ANIMS) f(t, dt);
  for (const m of movers) { if (!m.wh && ((m.wt = (m.wt || 0) + 1) % 20 === 1)) { const a = []; m.g.traverse((o) => { if (o.userData && o.userData.wheel) a.push(o); }); if (a.length) m.wh = a; } if (m.wh) { const th = (m.speed * dt) / 0.313; for (const w of m.wh) w.rotation.z += th; }
    let sp = m.speed; if (window.__gcars) { const q0 = pathAt(m.path, m.s, m.dir), hx = Math.sin(q0.ang), hz = Math.cos(q0.ang); for (const c of window.__gcars) { const dx = c.car.position.x - q0.x, dz = c.car.position.z - q0.z, f = dx * hx + dz * hz, l = Math.abs(dx * hz - dz * hx); if (f > 0.5 && f < 7.5 && l < 1.6) sp = Math.min(sp, Math.max(0, (f - 4.6) * 1.6)); } }
    m.s += sp * dt; const p = pathAt(m.path, m.s, m.dir);
    /* lissage : pas de saut aux sommets de la polyligne (cap et décalage de voie), indépendant du débit d'images */
    if (m.sx === undefined || Math.hypot(p.x - m.sx, p.z - m.sz) > 4) { m.sx = p.x; m.sz = p.z; m.sa = p.ang; } else { const kp = 1 - Math.exp(-dt * 14), ka = 1 - Math.exp(-dt * 6); m.sx += (p.x - m.sx) * kp; m.sz += (p.z - m.sz) * kp; let da = p.ang - m.sa; da = Math.atan2(Math.sin(da), Math.cos(da)); m.sa += da * ka; }
    m.g.position.set(m.sx, m.y, m.sz); m.g.rotation.y = m.sa; }
  for (const j of cranes) j.rotation.y = Math.sin(t * 0.25 + 1) * 0.9;
  for (const w of workers) {
    const L = w.limbs;
    if (w.gone) continue;
    if (w.tp) { tpTick(w, t, dt); continue; }
    if (w.sk && w.sit && w.canWalk && w.sk.sitQ && walkTick(w, t, dt)) continue;
    if (w.sk && w.sit) { if (w.sk.typ) { const b = Math.sin(t * 9 + w.ph); w.sk.typ[0].b.rotation.x = w.sk.typ[0].v + b * 0.05; w.sk.typ[1].b.rotation.x = w.sk.typ[1].v - b * 0.05; } const hb = w.sk.head || (w.sk.head = w.sk.bone('Head')); if (hb) { hb.rotation.y = Math.sin(t * 0.4 + w.ph) * 0.2 * Math.max(0, Math.sin(t * 0.13 + w.ph * 2)); hb.rotation.x = 0.05 + Math.sin(t * 0.9 + w.ph) * 0.02; } continue; }
    if (w.sit) { const b = Math.sin(t * 5 + w.ph); L[-1].fa.rotation.x = -0.75 + b * 0.05; L[1].fa.rotation.x = -0.75 - b * 0.05; w.head.rotation.x = 0.1 + Math.sin(t * 0.8 + w.ph) * 0.04; continue; }
    let moving = false;
    if (w.wps) {
      if (w.wait > 0) w.wait -= dt;
      else {
        const [tx, tz] = w.wps[w.i], dx = tx - w.g.position.x, dz = tz - w.g.position.z, d = Math.hypot(dx, dz);
        if (d < 0.08) { w.i = (w.i + 1) % w.wps.length; w.wait = 1.2 + Math.random() * 2.5; }
        else { const st = Math.min(d, w.speed * dt); w.g.position.x += (dx / d) * st; w.g.position.z += (dz / d) * st; const a = Math.atan2(dx, dz); let da = a - w.g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); w.g.rotation.y += da * Math.min(1, dt * 8); moving = true; }
      }
    }
    if (w.sk) { w.sk.idle.setEffectiveWeight(moving ? 0 : 1); w.sk.walk.setEffectiveWeight(moving ? 1 : 0); w.sk.mx.update(dt * (moving ? w.speed * 0.95 : 1)); continue; }
    w.walk = moving ? w.walk + dt * w.speed * 6.5 : w.walk;
    const sw = moving ? Math.sin(w.walk) : 0, br = Math.sin(t * 1.6 + w.ph) * 0.012;
    L[-1].th.rotation.x = sw * 0.55; L[1].th.rotation.x = -sw * 0.55;
    L[-1].sh.rotation.x = moving ? Math.max(0, -Math.cos(w.walk)) * 0.5 : 0; L[1].sh.rotation.x = moving ? Math.max(0, Math.cos(w.walk)) * 0.5 : 0;
    L[-1].ua.rotation.x = -sw * 0.45; L[1].ua.rotation.x = sw * 0.45; L[-1].fa.rotation.x = moving ? -0.3 : -0.08; L[1].fa.rotation.x = moving ? -0.3 : -0.08;
    w.hips.position.y = w.hipY + (moving ? Math.abs(Math.cos(w.walk)) * 0.03 : br);
  }
}

/* ============================== V3 : FINITION DIGITALE (jour clair) ============================== */
const holoG = new THREE.Group(); interior.add(holoG);
let CY = '#12aec6'; const GCOLS = { ventes: '#1f9d6b', devis: '#2f7ed8', planning: '#7a6cc4', stock: '#d98a2b', facturation: '#e0584a', direction: '#12aec6' };
function glyph(id, g) {
  CY = (SX.cy || (SX.bakery ? '#2b2f36' : SX.trade ? '#b86f00' : GCOLS[id])) || CY;
  g.strokeStyle = CY; g.fillStyle = CY; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
  const P = (fn) => { g.beginPath(); fn(); g.stroke(); };
  if (id === 'ventes') { P(() => { g.moveTo(66, 118); g.lineTo(190, 118); g.lineTo(190, 190); g.lineTo(66, 190); g.closePath(); }); P(() => { g.moveTo(58, 118); g.lineTo(72, 78); g.lineTo(184, 78); g.lineTo(198, 118); }); P(() => { g.rect(110, 146, 36, 44); }); }
  if (id === 'devis') { P(() => { g.moveTo(80, 62); g.lineTo(158, 62); g.lineTo(184, 88); g.lineTo(184, 196); g.lineTo(80, 196); g.closePath(); }); P(() => { g.moveTo(158, 62); g.lineTo(158, 88); g.lineTo(184, 88); }); for (const y of [118, 142, 166]) P(() => { g.moveTo(100, y); g.lineTo(162, y); }); }
  if (id === 'planning') { P(() => { g.rect(64, 82, 128, 112); }); P(() => { g.moveTo(64, 116); g.lineTo(192, 116); g.moveTo(98, 68); g.lineTo(98, 96); g.moveTo(158, 68); g.lineTo(158, 96); }); for (const [x, y] of [[88, 140], [122, 140], [156, 140], [88, 170], [122, 170]]) g.fillRect(x, y, 16, 14); }
  if (id === 'stock') { P(() => { g.moveTo(128, 64); g.lineTo(194, 96); g.lineTo(194, 168); g.lineTo(128, 200); g.lineTo(62, 168); g.lineTo(62, 96); g.closePath(); }); P(() => { g.moveTo(62, 96); g.lineTo(128, 130); g.lineTo(194, 96); g.moveTo(128, 130); g.lineTo(128, 200); }); }
  if (id === 'facturation') { P(() => { g.moveTo(78, 62); g.lineTo(178, 62); g.lineTo(178, 200); g.lineTo(150, 184); g.lineTo(128, 200); g.lineTo(106, 184); g.lineTo(78, 200); g.closePath(); }); P(() => { g.moveTo(100, 96); g.lineTo(156, 96); g.moveTo(100, 122); g.lineTo(156, 122); g.moveTo(100, 148); g.lineTo(130, 148); }); }
  if (id === 'direction') { for (const [x, h] of [[74, 50], [112, 86], [150, 120]]) g.fillRect(x, 196 - h, 28, h); P(() => { g.moveTo(66, 100); g.lineTo(116, 70); g.lineTo(146, 86); g.lineTo(194, 52); }); }
}
const holos = [];
function makeHolo(id) {
  const d = DEPTS[id], cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
  rr(g, 14, 14, 228, 228, 34, 'rgba(255,255,255,.82)'); g.strokeStyle = 'rgba(18,174,198,.95)'; g.lineWidth = 7; rr(g, 14, 14, 228, 228, 34); g.stroke();
  g.strokeStyle = 'rgba(18,174,198,.28)'; g.lineWidth = 3; rr(g, 30, 30, 196, 196, 24); g.stroke();
  g.save(); g.translate(128 - 128 * 0.66, 18); g.scale(0.66, 0.66); glyph(id, g); g.restore();
  g.fillStyle = '#1f2a37'; g.font = (d.short.length > 8 ? '700 23px' : '700 30px') + ' system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(d.short.toUpperCase(), 128, 218);
  const tex = ptex(cv);
  const grp = new THREE.Group(); grp.position.set(d.x, FLOOR_Y + 5.4, d.z); holoG.add(grp);
  const tile = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide }));
  grp.add(tile);
  const st = new THREE.Mesh(new THREE.RingGeometry(1.14, 1.26, 40), new THREE.MeshBasicMaterial({ color: SC.ok, transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false, side: THREE.DoubleSide }));
  grp.add(st);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 5.0, 6), new THREE.MeshBasicMaterial({ color: TH.fx, transparent: true, opacity: 0.45, toneMapped: false }));
  beam.position.set(d.x, FLOOR_Y + 2.9, d.z);   const disc = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 36), new THREE.MeshBasicMaterial({ color: TH.fx, transparent: true, opacity: 0.55, toneMapped: false, side: THREE.DoubleSide }));
    holos.push({ id, grp, st, ph: Math.random() * 6, beam, disc });
}
Object.keys(DEPTS).forEach(makeHolo);

/* fils de données au sol : chaque bureau relié à un hub central */
const hub = new THREE.Group(); hub.position.set(0, FLOOR_Y + 0.14, 0); interior.add(hub);
const lineM = new THREE.MeshBasicMaterial({ color: TH.fx, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false });
const flows = [];
const HALO_TEX = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(190,245,255,1)'); gr.addColorStop(0.35, 'rgba(60,210,235,.55)'); gr.addColorStop(1, 'rgba(18,174,198,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
function wire(pts) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], 0, p[1])), false, 'catmullrom', 0.5);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.07, 8, false), lineM); tube.scale.y = 0.5; hub.add(tube);
  const dots = [];
  for (let i = 0; i < 2; i++) {
    const g = new THREE.Group(); const core = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), new THREE.MeshBasicMaterial({ color: 0xe6fbff, toneMapped: false }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO_TEX, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); halo.scale.set(1.5, 1.5, 1);
    g.add(core, halo); hub.add(g); dots.push({ m: g, t: i / 2 });
  }
  flows.push({ curve, dots, speed: 0.06 + Math.random() * 0.04 });
}
/* fils de données supprimés (épuré) */
const hubRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.1, 40), new THREE.MeshBasicMaterial({ color: TH.fx, toneMapped: false, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); hubRing.rotation.x = -Math.PI / 2; /* hub central supprimé (épuré) */
const hubCore = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), new THREE.MeshBasicMaterial({ color: 0xbff3fb, toneMapped: false, transparent: true, opacity: 0.8 })); hubCore.rotation.x = -Math.PI / 2; hubCore.position.y = 0.01;

/* liseré lumineux : toit, façade vitrée */
const trimM = new THREE.MeshBasicMaterial({ color: SHOP ? 0xd9a24f : TH.glow, toneMapped: false });
const trims = fadeMat(trimM);
const trimB = new THREE.MeshBasicMaterial({ color: SHOP ? 0xd9a24f : TH.glow, toneMapped: false });
ringSlab(roofG, W + 1.6, D + 1.6, 2.7, 0.09, 0.09, trims, 0, roofY + 0.62, 0);
ringSlab(hq, W + 1.7, D + 1.7, 2.3, 0.09, 0.05, trimB, 0, 0.19, 0);
/* chantiers : balise holographique */
const siteHolos = [];
SITES.forEach((s) => { const sg = sites[s.id].g; const m = new THREE.Mesh(new THREE.RingGeometry(3.4, 3.55, 48), new THREE.MeshBasicMaterial({ color: TH.fx, transparent: true, opacity: 0.7, toneMapped: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = 0.1; sg.add(m); siteHolos.push(m); });

const _hq = new THREE.Vector3();
function updateV3(dt, t, inside) {
  holoG.visible = inside;
  hub.visible = false;
  if (inside) {
    for (const h of holos) {
      h.grp.position.y = FLOOR_Y + 5.4 + (REDUCED ? 0 : Math.sin(t * 1.4 + h.ph) * 0.14);
      h.grp.rotation.y = Math.atan2(camera.position.x - h.grp.position.x, camera.position.z - h.grp.position.z);
      const st = rooms[h.id].st || 'ok'; h.st.material.color.setHex(SC[st]);
    }
    if (false) for (const f of flows) for (const d of f.dots) { d.t = (d.t + dt * f.speed) % 1; f.curve.getPoint(d.t, d.m.position); d.m.position.y = 0.16; }
    hubRing.scale.setScalar(REDUCED ? 1 : 1 + 0.1 * Math.sin(t * 2));
  }
  for (const m of siteHolos) m.visible = !inside;
}

/* ---- ville en arrière-plan + étang : bâtiment dans un cadre mixte ville / nature ---- */
const TOWER_TEX = (() => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const g = cv.getContext('2d'); g.fillStyle = '#b9d6e4'; g.fillRect(0, 0, 128, 256);
  for (let y = 6; y < 256; y += 16) for (let x = 6; x < 128; x += 16) { g.fillStyle = R() < 0.18 ? '#fbe9b5' : (R() < 0.5 ? '#8fb9cf' : '#a6cadb'); g.fillRect(x, y, 11, 10); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
/* tours de verre : façade mur-rideau (reflets), étages en retrait, couronne lumineuse */
const GLASS_TEX = [0, 1, 2].map((v) => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512; const g = cv.getContext('2d');
  const base = [['#9cc3d8', '#6f9fb8'], ['#8fb8c4', '#5f94a6'], ['#a9c6dc', '#7aa0be']][v];
  for (let f = 0; f < 8; f++) for (let c = 0; c < 4; c++) {
    const x = c * 64, y = f * 64, lit = R() < 0.1;
    const gr = g.createLinearGradient(x, y, x + 64, y + 64); gr.addColorStop(0, lit ? '#ffe9b0' : base[0]); gr.addColorStop(1, lit ? '#f7d58a' : base[1]);
    g.fillStyle = '#dfe8ee'; g.fillRect(x, y, 64, 64);                 // ossature claire
    g.fillStyle = gr; g.fillRect(x + 2, y + 4, 60, 40);                // vitrage
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.moveTo(x + 2, y + 4); g.lineTo(x + 34, y + 4); g.lineTo(x + 2, y + 34); g.fill(); // reflet
    g.fillStyle = '#b4c3cd'; g.fillRect(x, y + 46, 64, 18);            // allège
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; });
const towerBox = (w, h, d, x, y, z, v, parent) => {
  const tx = GLASS_TEX[v % 3].clone(); tx.needsUpdate = true; tx.repeat.set(Math.max(1, Math.round(w / 12)), Math.max(1, Math.round(h / 29)));
  const mt = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.2, metalness: 0.45, envMapIntensity: 1.1, color: 0xf2f8fb });
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.5), mt); m.position.set(x, y + h / 2, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
};
(function city() {
  const spots = [[-95, -92, 18, 52], [-72, -100, 15, 70], [-48, -92, 14, 44], [-24, -104, 16, 64], [4, -98, 15, 50], [30, -104, 17, 80], [58, -94, 14, 46], [84, -102, 16, 62], [108, -92, 15, 42], [-130, -96, 14, 40], [-144, -34, 15, 34], [-148, 10, 16, 46], [146, -40, 15, 36], [148, 0, 16, 52]];
  spots.forEach(([x, z0, w, h], i) => {
    const z = z0 <= -88 ? z0 - 14 : z0;
    const g = new THREE.Group(); scene.add(g); const d = w * (0.85 + (i % 3) * 0.12);
    towerBox(w, h * 0.68, d, x, -1, z, i, g);                                         // corps
    towerBox(w * 0.74, h * 0.24, d * 0.74, x, h * 0.68 - 1, z, i + 1, g);              // retrait
    towerBox(w * 0.42, h * 0.09, d * 0.42, x, h * 0.92 - 1, z, i + 2, g);              // couronne
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, 0.35, d * 0.76), new THREE.MeshBasicMaterial({ color: TH.glow, toneMapped: false })); strip.position.set(x, h * 0.92 - 1, z); g.add(strip);
    const ant = cyl(g, 0.12, 0.2, h * 0.14, 0xcfd6dc, x, h * 1.01 - 1, z, 8, { metalness: 0.7, roughness: 0.3 });
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff5a5a, toneMapped: false })); dot.position.set(x, h * 1.15 - 1, z); g.add(dot);
  });
})();
(function pond() {
  const g = new THREE.Group(); g.position.set(-31, 0, 22); scene.add(g);
  const edge = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.9, 0.35, 48), mat(0xd9d2c6, { roughness: 0.9 })); edge.position.y = 0.1; edge.receiveShadow = true; g.add(edge);
  const wat = new THREE.Mesh(new THREE.CircleGeometry(5.1, 48), new THREE.MeshPhysicalMaterial({ color: 0x6fc0dc, roughness: 0.05, clearcoat: 1 })); wat.rotation.x = -Math.PI / 2; wat.position.y = 0.3; g.add(wat);
  const ring = new THREE.Mesh(new THREE.RingGeometry(5.1, 5.25, 48), new THREE.MeshBasicMaterial({ color: TH.glow, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.32; g.add(ring);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; bush(g, Math.cos(a) * 7.2, Math.sin(a) * 7.2, 1.2); }

  { /* fontaine centrale : vasques en pierre + gerbes d'eau animées */
    const fm = mat(0xece7dd, { roughness: 0.55 });
    cyl(g, 1.7, 1.9, 0.5, fm, 0, 0.3, 0, 32); cyl(g, 1.45, 1.45, 0.06, mat(0x7fcce2, { roughness: 0.05 }), 0, 0.78, 0, 32);
    cyl(g, 0.28, 0.4, 1.3, fm, 0, 0.5, 0, 16); cyl(g, 0.95, 0.75, 0.22, fm, 0, 1.55, 0, 28); cyl(g, 0.8, 0.8, 0.05, mat(0x7fcce2, { roughness: 0.05 }), 0, 1.74, 0, 28);
    cyl(g, 0.1, 0.16, 0.7, fm, 0, 1.7, 0, 10);
    const N = 260, drop = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, toneMapped: false }), N); drop.frustumCulled = false; g.add(drop);
    const D = new THREE.Object3D(), VY = 8.6, T = (2 * VY) / 9.8, Y0 = 1.8;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.15, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xe8f8ff, transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); g.add(col);
    const RIP = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = 0.34; g.add(m); return m; });
    fountainTick = (t) => {
      RIP.forEach((m, i) => { const u = (t * 0.45 + i / 3) % 1; m.scale.setScalar(1.6 + u * 3.5); m.material.opacity = 0.55 * (1 - u) * (1 - u); });
      const pu = 1 + 0.12 * Math.sin(t * 11) + 0.06 * Math.sin(t * 17); col.scale.set(pu, 3.2 + 0.3 * Math.sin(t * 7), pu); col.position.set(0, Y0 + 1.6, 0);
      for (let i = 0; i < N; i++) {
        const tt = (t * 1.0 + (i / N) * T) % T, y = Y0 + VY * tt - 4.9 * tt * tt;
        const a = i * 2.39996, vh = 0.1 + ((i * 7) % 13) / 13 * 1.3;
        if (y < 0.8) { D.position.set(0, -5, 0); D.scale.setScalar(0.001); } else { D.position.set(Math.cos(a) * vh * tt, y, Math.sin(a) * vh * tt); D.scale.setScalar(1 - 0.4 * (tt / T)); }
        D.updateMatrix(); drop.setMatrixAt(i, D.matrix);
      }
      drop.instanceMatrix.needsUpdate = true;
    };
  }
})();

/* modèle 3D réaliste du poste de travail (généré avec Higgsfield) */
new GLTFLoader().load(DESK_URL, (g) => {
  DESK_GLB = g.scene; window.__dbgDesk = () => DESK_GLB;
  /* la chaise du modèle est décalée de ~45 cm vers la droite du clavier : on la sépare du bureau et on la remet en face du clavier */
  try {
    let msh = null; DESK_GLB.traverse((o) => { if (o.isMesh && !msh) msh = o; });
    if (msh) {
      const gm = msh.geometry, P = gm.attributes.position, IX = gm.index ? gm.index.array : null, nT = IX ? IX.length / 3 : P.count / 3;
      const par = [], ids = new Map(), find = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
      const vid = (i) => { const k = Math.round(P.getX(i) * 1e4) + ',' + Math.round(P.getY(i) * 1e4) + ',' + Math.round(P.getZ(i) * 1e4); let v = ids.get(k); if (v === undefined) { v = par.length; ids.set(k, v); par.push(v); } return v; };
      const tv = [], tid = [];
      for (let t = 0; t < nT; t++) { const i0 = IX ? IX[t * 3] : t * 3, i1 = IX ? IX[t * 3 + 1] : t * 3 + 1, i2 = IX ? IX[t * 3 + 2] : t * 3 + 2; const a = vid(i0), b = vid(i1), c = vid(i2); tv.push([i0, i1, i2]); tid.push(a); par[find(a)] = find(b); par[find(b)] = find(c); }
      const comp = new Map();
      for (let t = 0; t < nT; t++) { const r = find(tid[t]); let c = comp.get(r); if (!c) { c = { n: 0, b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] }; comp.set(r, c); } c.n++; for (const vi of tv[t]) { const x = P.getX(vi), y = P.getY(vi), z = P.getZ(vi); c.b[0] = Math.min(c.b[0], x); c.b[1] = Math.min(c.b[1], y); c.b[2] = Math.min(c.b[2], z); c.b[3] = Math.max(c.b[3], x); c.b[4] = Math.max(c.b[4], y); c.b[5] = Math.max(c.b[5], z); } }
      let big = null; comp.forEach((c, r) => { if (!big || c.n > comp.get(big).n) big = r; });
      const chairIx = [], deskIx = []; let cxs = 0, cn = 0;
      for (let t = 0; t < nT; t++) { const r = find(tid[t]), c = comp.get(r); const cx = (c.b[0] + c.b[3]) / 2, cz = (c.b[2] + c.b[5]) / 2; const isChair = cx > 0.03 && cx < 0.8 && cz > -0.1 && cz < 0.7; (isChair ? chairIx : deskIx).push(...tv[t]); if (isChair) { cxs += cx; cn++; } }
      if (chairIx.length) {
        const S = msh.scale.x, cx = cxs / cn;
        const mk = (ix) => { const ng = new THREE.BufferGeometry(); for (const k in gm.attributes) ng.setAttribute(k, gm.attributes[k]); ng.setIndex(ix); ng.computeBoundingSphere(); return ng; };
        const chair = new THREE.Mesh(mk(chairIx), msh.material); chair.position.copy(msh.position); chair.scale.copy(msh.scale); chair.rotation.copy(msh.rotation); chair.name = 'desk_chair';
        chair.position.x += -0.065 - cx * S; msh.geometry = mk(deskIx); msh.parent.add(chair);
      }
    }
  } catch (e) { /* on garde le modèle tel quel */ }
  DESK_GLB.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material.envMapIntensity = 0.45; o.material.color.multiplyScalar(0.86); o.material.roughness = Math.max(o.material.roughness, 0.5); } });
  deskWaiters.forEach((f) => f());
}, undefined, () => { /* échec : on garde les bureaux dessinés par code */ });

/* ---- modèles 3D gratuits (Poly Pizza, CC-BY) : arbres, véhicules, grues ---- */
function normGLB(src, mode, size, base) {
  const o = src.clone(true); const grp = new THREE.Group(); grp.add(o);
  const b = new THREE.Box3().setFromObject(o), sz = b.getSize(new THREE.Vector3());
  o.scale.setScalar(mode === 'h' ? size / sz.y : size / Math.max(sz.x, sz.z));
  const b2 = new THREE.Box3().setFromObject(o), c = b2.getCenter(new THREE.Vector3());
  let px = c.x, pz = c.z;
  if (base) { // pivot au pied du mât (grue)
    o.updateMatrixWorld(true); const v = new THREE.Vector3(); let sx = 0, sz2 = 0, n = 0; const lim = b2.min.y + (b2.max.y - b2.min.y) * 0.04;
    o.traverse((m) => { if (m.isMesh) { const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); if (v.y < lim) { sx += v.x; sz2 += v.z; n++; } } } });
    if (n) { px = sx / n; pz = sz2 / n; }
  }
  o.position.set(-px, -b2.min.y, -pz);
  return grp;
}
function prepGLB(root, env) { root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => { if (m.envMapIntensity !== undefined) m.envMapIntensity = env; }); } }); }
/* vernis automobile : reflets nets sur la carrosserie (mode complet uniquement) */
const _pcache = new Map();
function polishCar(root) {
  const f = (m) => { if (!m || !m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) return m; let p = _pcache.get(m); if (!p) { p = new THREE.MeshPhysicalMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(p, m); p.clearcoat = 0.7; p.clearcoatRoughness = 0.14; p.envMapIntensity = Math.max(m.envMapIntensity || 1, 1.3); _pcache.set(m, p); } return p; };
  root.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material); });
}
/* vent léger dans les feuillages (déformation en vertex shader, aucun coût CPU) */
const WIND = { value: 0 };
function windify(m, h0, hl) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = WIND;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
float hh = clamp((position.y - ${h0.toFixed(4)}) / ${hl.toFixed(4)}, 0.0, 1.0); float sw = hh * hh * ${(hl * 0.035).toFixed(4)};
transformed.x += sin(uWind * 1.4 + position.y * 3.0 + position.z * 2.0) * sw;
transformed.z += cos(uWind * 1.1 + position.y * 2.5 + position.x * 2.0) * sw;`);
  };
  m.customProgramCacheKey = () => 'wind' + h0.toFixed(3) + hl.toFixed(3);
}
const loadGLB = (url) => new Promise((ok) => { const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder); l.load(url, (g) => ok(g.scene), undefined, () => ok(null)); });
/* roues séparées du bloc carrosserie pour pouvoir les faire tourner */
function splitCarWheels(root) {
  let mesh = null; root.traverse((o) => { if (o.isMesh && !mesh) mesh = o; });
  if (!mesh || !mesh.geometry.index) return;
  const geo = mesh.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv, ix = geo.index.array;
  const WX = [-0.597, 0.531], CY = -0.1338, RW = 0.158, ZMIN = 0.17;
  const body = [], wh = [[], [], [], []];
  for (let t = 0; t < ix.length; t += 3) {
    let hit = -1;
    for (let w = 0; w < 2 && hit < 0; w++) {
      let ok = true, zs = 0;
      for (let k = 0; k < 3; k++) { const v = ix[t + k]; const dx = pos.getX(v) - WX[w], dy = pos.getY(v) - CY; zs += pos.getZ(v); if (Math.hypot(dx, dy) > RW || Math.abs(pos.getZ(v)) < ZMIN) { ok = false; break; } }
      if (ok) hit = w * 2 + (zs > 0 ? 0 : 1);
    }
    if (hit < 0) body.push(ix[t], ix[t + 1], ix[t + 2]); else wh[hit].push(ix[t], ix[t + 1], ix[t + 2]);
  }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', pos); bg.setAttribute('normal', nor); bg.setAttribute('uv', uv); bg.setIndex(body); mesh.geometry = bg;
  wh.forEach((tri, n) => {
    if (!tri.length) return; const cx = WX[n >> 1], map = new Map(), P = [], N = [], U = [], I = [];
    for (const v of tri) { let m = map.get(v); if (m === undefined) { m = P.length / 3; map.set(v, m); P.push(pos.getX(v) - cx, pos.getY(v) - CY, pos.getZ(v)); N.push(nor.getX(v), nor.getY(v), nor.getZ(v)); U.push(uv.getX(v), uv.getY(v)); } I.push(m); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    const wm = new THREE.Mesh(g, mesh.material); wm.position.set(cx, CY, 0); wm.userData.wheel = true; mesh.parent.add(wm);
  });
}
/* recoloration de la peinture de la voiture : seuls les pixels bleus saturés (carrosserie) changent */
function recolorGLB(src, fn) {
  let bm = null; src.traverse((o) => { if (o.isMesh && !bm) bm = Array.isArray(o.material) ? o.material[0] : o.material; });
  if (!bm || !bm.map || !bm.map.image) return src;
  const img = bm.map.image, TW = img.width || img.naturalWidth, TH = img.height || img.naturalHeight;
  const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
  const id = cx.getImageData(0, 0, TW, TH), d = id.data;
  const rgb2hsv = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), dd = mx - mn; let h = 0; if (dd) { if (mx === r) h = ((g - b) / dd) % 6; else if (mx === g) h = (b - r) / dd + 2; else h = (r - g) / dd + 4; h *= 60; if (h < 0) h += 360; } return [h, mx ? dd / mx : 0, mx / 255]; };
  const hsv2rgb = (h, s, v) => { const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c; let r = 0, g = 0, b = 0; if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; } return [(r + m) * 255, (g + m) * 255, (b + m) * 255]; };
  for (let k = 0; k < d.length; k += 4) {
    const [h, s, v] = rgb2hsv(d[k], d[k + 1], d[k + 2]);
    if (h > 195 && h < 250 && s > 0.4 && v > 0.25) { const [nh, ns, nv] = fn(h, s, v); const [r, g, b] = hsv2rgb(nh, ns, nv); d[k] = r; d[k + 1] = g; d[k + 2] = b; }
  }
  cx.putImageData(id, 0, 0);
  const tx = new THREE.CanvasTexture(cv); tx.flipY = false; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.wrapS = bm.map.wrapS; tx.wrapT = bm.map.wrapT;
  const m = bm.clone(); m.map = tx; const g = src.clone(true); g.traverse((o) => { if (o.isMesh) o.material = m; }); return g;
}
const VAN_D_SPEC = { xs: [-0.633, 0.609], y: -0.46, z: 0.38, r: 0.16 };
Promise.all([loadGLB(TREE2_URL), loadGLB(CAR_A_URL), loadGLB(CAR_B_URL), Promise.resolve(null), Promise.resolve(null), SX.trade ? loadGLB(VAN_A_URL) : (SX.bakery && !SX.shop ? loadGLB(VAN_D_URL) : null), SX.trade ? loadGLB(VAN_B_URL) : null]).then(([tr, carA, carB, vn, cr, vanA, vanB]) => {
  if (tr) {
    prepGLB(tr, 0.5);
    const TREE_BB = new THREE.Box3(); tr.traverse((o) => { if (o.isMesh && o.geometry) { o.geometry.computeBoundingBox(); TREE_BB.union(o.geometry.boundingBox); } });
    for (const sl of treeSlots) {
      const x = sl.g.position.x, z = sl.g.position.z; scene.remove(sl.g);
      const t = normGLB(tr, 'h', 4.8 * sl.s); t.position.set(x, 0, z); t.rotation.y = R() * 6;
      t.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.setRGB(0.74 + R() * 0.16, 0.80 + R() * 0.14, 0.70 + R() * 0.16); if (TREE_BB) windify(m.material, TREE_BB.min.y, TREE_BB.max.y - TREE_BB.min.y); } });
      scene.add(t);
    }
  }
  if (vn) prepGLB(vn, 0.6);
  if (SX.extra && SX.trade) { xRecolorVan(vanA, TH.main); xRecolorVan(vanB, TH.main); }
  let cars = []; let addWheelsFn = null;
  { // 2 modèles de voiture (Meshy) × teintes de carrosserie : seuls les pixels clairs peu saturés (peinture blanche) changent
    const tint = (src, hue, sat, vf) => {
      let bm = null; src.traverse((o) => { if (o.isMesh && !bm) bm = Array.isArray(o.material) ? o.material[0] : o.material; });
      if (!bm || !bm.map || !bm.map.image) return src;
      const img = bm.map.image, TW = img.width || img.naturalWidth, TH = img.height || img.naturalHeight;
      const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
      const id = cx.getImageData(0, 0, TW, TH), d = id.data;
      const hsv2rgb = (h, s2, v) => { const c = v * s2, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c; let r = 0, g = 0, b = 0; if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; } return [(r + m) * 255, (g + m) * 255, (b + m) * 255]; };
      for (let k = 0; k < d.length; k += 4) { const mx = Math.max(d[k], d[k + 1], d[k + 2]), mn = Math.min(d[k], d[k + 1], d[k + 2]), v = mx / 255, s2 = mx ? (mx - mn) / mx : 0; if (s2 < 0.2 && v > 0.6) { const [r, g, b] = hsv2rgb(hue, sat * (0.6 + 0.4 * v), Math.min(1, v * vf)); d[k] = r; d[k + 1] = g; d[k + 2] = b; } }
      cx.putImageData(id, 0, 0);
      const tx = new THREE.CanvasTexture(cv); tx.flipY = false; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.wrapS = bm.map.wrapS; tx.wrapT = bm.map.wrapT;
      const m = bm.clone(); m.map = tx; const g = src.clone(true); g.traverse((o) => { if (o.isMesh) o.material = m; }); return g;
    };
    /* roues : jantes qui tournent posées sur les roues dessinées du modèle (une seule géométrie et une seule texture partagées par toutes les voitures) */
    const wcv = document.createElement('canvas'); wcv.width = wcv.height = 64; { const g = wcv.getContext('2d'); g.fillStyle = '#15181c'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#2b3036'; g.beginPath(); g.arc(32, 32, 27, 0, 6.3); g.fill(); g.fillStyle = '#d5dbe0'; g.beginPath(); g.arc(32, 32, 20, 0, 6.3); g.fill(); g.fillStyle = '#3a4047'; for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.2832; g.beginPath(); g.arc(32 + Math.cos(a) * 11, 32 + Math.sin(a) * 11, 5.2, 0, 6.3); g.fill(); } g.fillStyle = '#9aa3ab'; g.beginPath(); g.arc(32, 32, 5, 0, 6.3); g.fill(); }
    const wtex = new THREE.CanvasTexture(wcv); wtex.colorSpace = THREE.SRGBColorSpace;
    const wGeo = new THREE.CylinderGeometry(1, 1, 1, 18); wGeo.rotateX(Math.PI / 2);
    const wMat = [new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.9 }), new THREE.MeshStandardMaterial({ map: wtex, roughness: 0.4, metalness: 0.3 }), new THREE.MeshStandardMaterial({ map: wtex, roughness: 0.4, metalness: 0.3 })];
    const addWheels = addWheelsFn = (c, sp) => { for (const x of sp.xs) for (const sz of [-1, 1]) { const w = new THREE.Mesh(wGeo, wMat); w.scale.set(sp.r, sp.r, 0.09); w.position.set(x, sp.y, sz * sp.z); w.userData.wheel = true; if (sz < 0) w.rotation.y = Math.PI; c.add(w); } };
    const SPEC_A = { xs: [-0.63, 0.69], y: -0.327, z: 0.36, r: 0.16 }, SPEC_B = { xs: [-0.609, 0.553], y: -0.158, z: 0.33, r: 0.14 };
    const COLS = [[0, 0, 1], [4, 0.78, 0.95], [212, 0.7, 0.9], [28, 0.85, 1], [0, 0, 0.42], [178, 0.7, 0.9], [270, 0.5, 0.85], [0, 0, 0.78], [140, 0.55, 0.75]];
    COLS.forEach(([h, sa, vf]) => { [[carA, 3.7, SPEC_A], [carB, 4.1, SPEC_B]].forEach(([mdl, len, sp]) => { if (!mdl) return; const c = sa === 0 && vf === 1 ? mdl.clone(true) : tint(mdl, h, sa, vf); addWheels(c, sp); prepGLB(c, 0.9); polishCar(c); c.userData.len = len; cars.push(c); }); });
  }
  xCarsDone(cars);
  /* logo de l'entreprise sur les flancs des véhicules d'intervention / de livraison (une texture et une géométrie partagées) */
  const decalTex = (() => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192; const g = cv.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
    const b = SX.brand || { name: '', sub: '' }, dark = !!SX.trade;
    g.fillStyle = SX.decalInk || (dark ? '#1f1400' : '#ffffff'); g.font = `800 ${SX.trade ? 104 : 78}px ${FONT}`; g.fillText(b.name, SX.trade ? 296 : 256, 78);
    if (SX.bolt) { g.fillStyle = TH.bolt; g.beginPath(); [[0.2, -0.5], [-0.3, 0.08], [0.0, 0.08], [-0.16, 0.5], [0.32, -0.12], [0.02, -0.12]].forEach(([u, v], i) => { const X = 66 + u * 120, Y = 78 + v * 120; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); g.fill(); }
    g.fillStyle = SX.decalSub || (dark ? '#8a5200' : '#e2b25a'); g.font = `700 36px ${FONT}`; try { g.letterSpacing = '8px'; } catch (e) { /* ignoré */ } g.fillText(b.sub || '', 256, 152);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
  const decalMat = new THREE.MeshBasicMaterial({ map: decalTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, toneMapped: false });
  const addDecal = (c, d) => { const bb = new THREE.Box3().setFromObject(c), zm = (bb.max.z - bb.min.z) / 2 + 0.004, zc = (bb.max.z + bb.min.z) / 2; const geo = new THREE.PlaneGeometry(d.w, d.w * 0.375); for (const sg of [1, -1]) { const m = new THREE.Mesh(geo, decalMat); m.position.set(d.x, d.y, zc + sg * zm); if (sg < 0) m.rotation.y = Math.PI; c.add(m); } };
  /* secteur Service : une partie de la flotte devient des véhicules d'intervention (fourgon et pick-up blancs, bande jaune-orange), jamais teintés */
  const fleet = [];
  if (vanA && !vanB) { /* boulangerie : camionnette de livraison */
    const c = vanA.clone(true); addWheelsFn(c, VAN_D_SPEC); prepGLB(c, 0.9); polishCar(c); addDecal(c, { x: 0.17, y: 0.02, w: 0.66 }); c.userData.len = 4.6; for (let k = 0; k < 4; k++) fleet.push(k ? c.clone(true) : c);
  }
  if (vanA && vanB) {
    const WS = [[vanA, 4.6, { xs: [-0.645, 0.633], y: -0.395, z: 0.37, r: 0.15 }, { x: 0.3, y: 0.1, w: 0.62 }], [vanB, 5.0, { xs: [-0.673, 0.516], y: -0.214, z: 0.31, r: 0.14 }, { x: -0.18, y: -0.01, w: 0.46 }]];
    for (let k = 0; k < 6; k++) { const [mdl, len, sp, dc] = WS[k % 2]; const c = mdl.clone(true); addWheelsFn(c, sp); addDecal(c, dc); prepGLB(c, 0.9); polishCar(c); c.userData.len = len; fleet.push(c); }
  }
  let ci = 0, fi = 0, si = 0;
  for (const sl of vehSlots) {
    const isVan = sl.kind === 'van'; const useFleet = fleet.length && !isVan && (sl.park !== undefined ? (SX.trade ? sl.park !== 2 : sl.park === 1) : (si++ % (SX.trade ? 2 : 4) === 0)); const src = isVan ? vn : (useFleet ? fleet[fi++ % fleet.length] : cars[(ci++ * 5 + 1) % (cars.length || 1)]); if (!src) { sl.g.visible = true; continue; }
    while (sl.g.children.length) sl.g.remove(sl.g.children[0]);
    const m = normGLB(src, 'l', isVan ? 4.4 : (src.userData.len || 4.1));
    if (!isVan) { const w = new THREE.Group(); w.add(m); w.rotation.y = Math.PI / 2; sl.g.add(w); } else sl.g.add(m);
    ao(sl.g, 1.9, 4.3, 0, 0, 1.3, 0.02); sl.g.visible = true;
  }
  if (cr) {
    prepGLB(cr, 0.4);
    for (const sl of craneSlots) {
      sl.cr.visible = false; const w = normGLB(cr, 'h', 7.4, true); w.position.copy(sl.cr.position); sl.g.add(w);
      const i = cranes.indexOf(sl.jib); if (i >= 0) cranes[i] = w;
    }
  }
});

/* ---- rues de maisons de ville (Kenney, CC0) : le quartier autour de la scène ---- */
Promise.all([4, 14, 16, 20, 23, 26, 27, 51].map((n) => loadGLB({ 4: CB4, 14: CB14, 16: CB16, 20: CB20, 23: CB23, 26: CB26, 27: CB27, 51: CB51 }[n]))).then(([k4, k14, k16, k20, t23, t26, t27, t51]) => {
  const towns = [], glass = [k4, k14, k16, k20].filter(Boolean);
  towns.forEach((m) => prepGLB(m, 0.5)); glass.forEach((m) => { prepGLB(m, 1.0); m.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set(0x9cc4dc); o.material.metalness = 0.4; o.material.roughness = 0.22; } }); });
  const put = (src, h, x, z, ry) => { const g = normGLB(src, 'h', h); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); return g; };
  let i = 0;
  // rangée de maisons de ville derrière le lac (faces vers la scène)
  for (let x = -112; x <= 112; x += 13.5) { if (!towns.length) break; if (Math.abs(x) < 92) { i++; continue; } put(towns[i++ % towns.length], 11 + (i % 3) * 2.2, x + ((i * 7) % 5) - 2, -74 - (i % 2) * 3, 0); }
  // colonnes latérales
  for (let z = -34; z <= 50; z += 13.5) { if (!towns.length) break; put(towns[i++ % towns.length], 11 + (i % 3) * 2, -112 + (i % 2) * 3, z, Math.PI / 2); put(towns[i++ % towns.length], 11 + (i % 3) * 2, 112 - (i % 2) * 3, z, -Math.PI / 2); }
  // tours de verre intermédiaires
  glass.length && [].forEach(([x, z, h], k) => put(glass[k % glass.length], h, x, z, 0));
});

Promise.all([FOOD_PAIN, FOOD_PAST, FOOD_VIEN].map((u) => (u ? loadGLB(u) : null))).then(([a, b, v]) => {
  Object.assign(FOODT, { pain: a, past: b, vien: v }); [a, b, v].forEach((m) => m && prepGLB(m, 0.6));
  (FOODT['_q'] || []).forEach((q) => { if (FOODT[q.kind]) q.g.add(normGLB(FOODT[q.kind], 'l', q.size)); }); FOODT['_q'] = [];
});
/* ---- accessoires 3D (Poly Pizza) : mobilier de rue, chantier, bureau, entrepôt ---- */
Promise.all(Object.keys(ACC_URLS).map((k) => loadGLB(ACC_URLS[k]).then((m) => [k, m]))).then((arr) => {
  const A = {}; arr.forEach(([k, m]) => { if (m) { prepGLB(m, 0.5); A[k] = m; } });
  const put = (parent, k, mode, size, x, y, z, ry = 0) => { if (!A[k]) return null; const g = normGLB(A[k], mode, size); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); return g; };
  // plantes et canapés des bureaux
  accSlots.plant.forEach((sl, i) => { if (!A.plant3 && !A.plant2) return; sl.kids.forEach((m) => sl.c.remove(m)); const k = (i % 2 && A.plant2) || !A.plant3 ? 'plant2' : 'plant3'; put(sl.c, k, 'h', (sl.tall ? 1.75 : 1.25) * sl.s, sl.x, 0, sl.z, R() * 6); });
  if (A.couchA && !SX.bakery) accSlots.sofa.forEach((sl) => { sl.kids.forEach((m) => sl.c.remove(m)); const cg = put(sl.c, 'couchA', 'l', sl.w, sl.x, 0, sl.z, 0); const rid = Object.keys(rooms).find((q) => rooms[q].c === sl.c); const sc = sl.c.userData.sofaCol ?? (rid ? roomSofaCol(rid) : null); if (cg && sc !== null) cg.traverse((o) => { if (o.isMesh && o.material) { const om = o.material; const nm = om.clone(); nm.map = null; nm.color.set(sc); nm.onBeforeCompile = om.onBeforeCompile; nm.customProgramCacheKey = om.customProgramCacheKey; nm.userData = om.userData; o.material = nm; } }); });
  if (A.forklift) accSlots.fk.forEach((sl) => { sl.fk.visible = false; put(sl.c, 'forklift', 'l', 2.5, sl.fk.position.x, 0, sl.fk.position.z, sl.fk.rotation.y); });
  // accessoires de bureau
  const room = (id) => rooms[id] && rooms[id].c;
  if (room('ventes') && !SX.bakery) { put(room('ventes'), 'cooler', 'h', 1.5, 4.35, 0, 1.3, -Math.PI / 2); put(room('ventes'), 'vending', 'h', 2.0, 4.3, 0, 2.5, -Math.PI / 2); }
  if (room('facturation')) put(room('facturation'), 'printer', 'h', 1.2, 4.2, 0, 0.9, Math.PI);
  if (room('planning') && !SX.bakery && !SX.extra) { put(room('planning'), 'cooler', 'h', 1.5, -4.3, 0, -3.6, Math.PI / 2); }
  if (room('devis')) put(room('devis'), 'printer', 'h', 1.2, -4.2, 0, 0.6, 0);
  if (room('stock') && !SX.extra) { if (!SX.trade) put(room('stock'), 'shelves', 'h', 2.0, 4.2, 0, 2.6, 0); put(room('stock'), 'box1', 'h', 0.5, -4.0, 0, -1.7); put(room('stock'), 'box2', 'h', 0.7, -3.3, 0, -1.4, 0.4); put(room('stock'), 'box3', 'h', 0.5, -3.6, 0.7, -1.6, 0.2); put(room('stock'), 'palletB', 'l', 1.2, -4.0, 0, 0.8); }
  if (SX.extra) extraLate(A, put, room);
  // mobilier de rue
  put(scene, 'mailbox', 'h', 1.4, 15.6, 0, 13.4, -Math.PI / 2);
  // chantiers : cônes, barrière, engins
  siteGroups.forEach(({ g, idx }) => {
    [[-2.4, 3.3], [2.4, 3.3], [0.0, 3.9]].forEach(([x, z]) => put(g, 'cone', 'h', 0.7, x, 0, z));
    put(g, 'barrier', 'l', 1.6, -1.2, 0, 3.7, 0.1);
  });
  // engins de chantier (vinish.dev, CC BY 4.0) : pelleteuse, camion benne, toupie
  const truck = (url, g, x, z, ry, len) => loadGLB(url).then((m) => { if (!m) return; prepGLB(m, 0.6); const t = normGLB(m, 'l', len); t.position.set(x, 0, z); t.rotation.y = ry; g.add(t); });
  siteGroups.forEach(({ g, idx }) => {
  });
  // panneaux solaires sur le toit (s'estompent avec le toit)
  if (A.solar && !SHOP) [3.2, 6.1, 9.0, 11.9].forEach((x) => { const g = put(roofG, 'solar', 'l', 2.6, x, roofY + 0.3, -6.4, 0); if (g) g.traverse((m) => { if (m.isMesh) { m.material = fadeMat(m.material.clone()); } }); });
});


/* ---- tours modernes premium (Higgsfield) : un seul modèle, plusieurs teintes de verre et hauteurs ---- */
loadGLB(TOWER_URL).then((src) => {
  if (!src) return;
  let bm = null; src.traverse((o) => { if (o.isMesh && !bm) bm = Array.isArray(o.material) ? o.material[0] : o.material; });
  if (!bm || !bm.map || !bm.map.image) return;
  const img = bm.map.image, TW = img.width || img.naturalWidth, TH = img.height || img.naturalHeight;
  const cv0 = document.createElement('canvas'); cv0.width = TW; cv0.height = TH; const cx0 = cv0.getContext('2d', { willReadFrequently: true }); cx0.drawImage(img, 0, 0);
  const base = cx0.getImageData(0, 0, TW, TH);
  { // les arbres et jardinières du sommet disparaissent : on retire les triangles verts des 16 % supérieurs
    const bd0 = base.data;
    src.traverse((o) => { if (!o.isMesh || !o.geometry || !o.geometry.index || o.userData._cut) return; o.userData._cut = 1;
      const gm = o.geometry, P = gm.attributes.position, UV = gm.attributes.uv, ix = gm.index.array; gm.computeBoundingBox(); const y0 = gm.boundingBox.min.y, y1 = gm.boundingBox.max.y, keep = [];
      for (let i = 0; i < ix.length; i += 3) { const a = ix[i], b = ix[i + 1], c = ix[i + 2]; const t = ((P.getY(a) + P.getY(b) + P.getY(c)) / 3 - y0) / (y1 - y0);
        if (t > 0.93) continue;
        if (t > 0.8) { const u = (UV.getX(a) + UV.getX(b) + UV.getX(c)) / 3, v = (UV.getY(a) + UV.getY(b) + UV.getY(c)) / 3; const px = (((Math.floor((u - Math.floor(u)) * TW)) % TW) + ((Math.floor((v - Math.floor(v)) * TH)) % TH) * TW) * 4; const r = bd0[px], g = bd0[px + 1], b2 = bd0[px + 2]; if (g > r * 1.04 && g > b2 * 1.12 && g > 40) continue; }
        keep.push(a, b, c); }
      gm.setIndex(keep); });
  }
  // suppression de la végétation des terrasses : les verts de la texture deviennent du béton clair
  { const bd = base.data; for (let k = 0; k < bd.length; k += 4) { const r = bd[k], g = bd[k + 1], b2 = bd[k + 2]; if ((g > r * 1.04 && g > b2 * 1.12 && g > 40) || (b2 < g * 0.88 && g >= r * 0.92 && Math.max(r, g, b2) < 190 && g > 60)) { const l = 165 + ((r + g) & 15); bd[k] = l; bd[k + 1] = l + 2; bd[k + 2] = l + 4; } } cx0.putImageData(base, 0, 0); }
  // teintes cibles du verre (degrés) : seul le verre (bleu-vert) change, les cadres blancs et panneaux pastel restent intacts
  const HUES = [null, 214, 262, 30, 160, 330];
  const rgb2hsv = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; } return [h, mx ? d / mx : 0, mx / 255]; };
  const hsv2rgb = (h, s, v) => { const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c; let r = 0, g = 0, b = 0; if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; } return [(r + m) * 255, (g + m) * 255, (b + m) * 255]; };
  const mats = HUES.map((hue) => {
    const out = cx0.createImageData(TW, TH); out.data.set(base.data);
    const d = out.data;
    for (let k = 0; k < d.length; k += 4) {
      const [h, s, v] = rgb2hsv(d[k], d[k + 1], d[k + 2]);
      if (hue !== null && h > 150 && h < 235 && s > 0.28) { const nh = (hue + (h - 188) * 0.5 + 360) % 360; const [r, g, b] = hsv2rgb(nh, s, v); d[k] = r; d[k + 1] = g; d[k + 2] = b; }
    }
    const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; cv.getContext('2d').putImageData(out, 0, 0);
    const tx = new THREE.CanvasTexture(cv); tx.flipY = false; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.wrapS = bm.map.wrapS; tx.wrapT = bm.map.wrapT;
    const m = bm.clone(); m.map = tx; return m;
  });
  const variants = mats.map((m) => { const g = src.clone(true); g.traverse((o) => { if (o.isMesh) o.material = m; }); prepGLB(g, 0.9); polishCar(g); return g; });
  let TW_N = 0; const sb = new THREE.Box3().setFromObject(src).getSize(new THREE.Vector3()); const ASP = Math.max(sb.x, sb.z) / sb.y;
  const place = (vi, h, x, z, ry) => { if ((TW_N++ % 5) === 2 || (TW_N % 5) === 4) return null; const g = normGLB(variants[vi % variants.length], 'h', h); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); return g; };
  // rangée principale derrière la rue (hauteurs variées, largeur proportionnelle)
  const order = [1, 3, 0, 2, 4, 5, 2, 0, 1, 4, 3, 5], hs = [34, 52, 28, 44, 62, 30, 40, 56, 26, 48, 36, 58];
  let n = 0, x = -104;
  while (x < 104) { const h = hs[n % hs.length] * (SX.cityK || 1), w = h * ASP; place(order[n % order.length], h, x + w / 2, -(69.5 + w / 2), (n % 4) * Math.PI / 2); x += w + 2.2; n++; }
  // tours sur les côtés et au sud : la parcelle est entourée de bâtiments, à une rue d'écart
  const sh = [26, 34, 28, 40, 24, 32, 36];
  for (let k = 0, z = -36; z < 56; k++) { const h = sh[k % sh.length] * (SX.cityK || 1), w = h * ASP; place(order[n++ % order.length], h, -(80 + w / 2), z + w / 2, Math.PI / 2); place(order[n++ % order.length], h, 80 + w / 2, z + w / 2, -Math.PI / 2); z += w + 2.5; }
  const so = [16, 20, 17, 22, 18, 21];
  for (let k = 0, xx = -76; xx < 70; k++) { const h = so[k % so.length] * (SX.cityK || 1), w = h * ASP; place(order[n++ % order.length], h, xx + w / 2, 68 + w / 2, Math.PI); xx += w + 2.5; }
});
