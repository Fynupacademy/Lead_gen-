const FOOT = 'Du potentiel au réel';
/* ============================== ÉTAT & AFFICHAGE ============================== */
const statusOf = {};
let mode = 'ext';           // 'ext' | 'int'
let sel = null;             // {type,id}
let enterT = 0, enterTarget = 0;

function applyState() {
  for (const id of Object.keys(DEPTS)) {
    const s = S[id], st = LOGIC[id].status(s);
    statusOf[id] = st;
    const R = rooms[id];
    R.st = st;
    R.frameMat.color.setHex(SC[st]); R.frameMat.emissive.setHex(SC[st]);
    R.label.set(DEPTS[id].name, LOGIC[id].sub(s), st);
    if (R.board) R.board.draw(id === 'direction' ? S : s, st);
    if (R.dyn.boxes) { const n = Math.round((s.niveau / 100) * R.dyn.boxes.length); R.dyn.boxes.forEach((b, i) => (b.visible = i < n)); }
    if (R.dyn.red) R.dyn.red.forEach((b, i) => (b.visible = i < Math.min(10, s.retards)));
    if (R.dyn.papers) R.dyn.papers.forEach((b, i) => (b.visible = i < Math.min(10, s.en_attente)));
  }
  for (const sc of SITES) {
    const s = S[sc.id], st = siteStatus(s);
    const o = sites[sc.id];
    o.st = st;
    o.flag.material = mat(SC[st], { emissive: SC[st], emissiveIntensity: 0.35 });
    o.label.set(sc.name, `${s.avancement} % réalisé` + (s.retard_jours ? ` · ${s.retard_jours} j de retard` : ''), st);
  }
  const worst = ['bad', 'warn', 'ok'].find((k) => Object.values(statusOf).includes(k));
  hqLabel.set(CONFIG.company, { ok: 'Tout est sous contrôle', warn: 'Quelques points à surveiller', bad: 'Un point urgent à traiter' }[worst], worst);
  renderKpis(); renderNav(); if (sel) renderPanel();
  updateAlerts();
}
/* ---- alertes : bandeau cliquable + notification quand un département passe au rouge ---- */
const prevSt = {};
function updateAlerts() {
  const bad = Object.keys(DEPTS).filter((id) => statusOf[id] === 'bad');
  for (const id of bad) if (prevSt[id] && prevSt[id] !== 'bad') { feed(`<b style="color:#e5484d">⚠ ${DEPTS[id].name}</b> · ${LOGIC[id].sub(S[id])}`); toast(`⚠ Alerte · ${DEPTS[id].name} : ${LOGIC[id].sub(S[id])}`); }
  for (const id of Object.keys(DEPTS)) prevSt[id] = statusOf[id];
  const sb = $('#simAlert'); if (sb) sb.style.display = CONFIG.mode === 'demo' ? '' : 'none';
  const el = $('#alertbar'); if (!el) return;
  if (!bad.length) { el.style.display = 'none'; return; }
  el.style.display = 'flex';
  const html = bad.map((id) => `<button type="button" data-go="room:${id}"><span class="dot"></span><b>${DEPTS[id].name}</b> ${LOGIC[id].sub(S[id])}</button>`).join('');
  if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; }
}
const ALERT_SIM = { ventes: (s) => { s.ca_mois = Math.round(s.objectif * 0.45); }, devis: (s) => { s.acceptes = Math.floor(s.envoyes * 0.15); }, planning: (s) => { s.retards = 4; }, stock: (s) => { s.niveau = 12; s.articles_bas = Math.max(s.articles_bas || 0, 5); }, facturation: (s) => { s.impayes = 3200; s.retards = Math.max(s.retards || 0, 5); }, direction: (s) => { s.marge = 14; } };
function simulateAlert() {
  const ids = Object.keys(DEPTS).filter((id) => statusOf[id] !== 'bad' && ALERT_SIM[id] && S[id]);
  if (!ids.length) { for (const id of Object.keys(DEPTS)) { if (S[id] && DEMO0()[id]) Object.assign(S[id], DEMO0()[id]); } applyState(); feed('Tout est revenu à la normale'); return; }
  const id = ids[(Math.random() * ids.length) | 0]; ALERT_SIM[id](S[id]); flash[id] = 1; applyState();
}
window.simulateAlert = simulateAlert;

function renderKpis() {
  const v = S.ventes, d = S.devis, f = S.facturation, k = S.stock;
  const cards = [
    ['CA du mois', chf(v.ca_mois), statusOf.ventes, `${pct(v.ca_mois, v.objectif)} % de l'objectif`],
    [SX.kDevis || 'Devis acceptés', pct(d.acceptes, d.envoyes) + ' %', statusOf.devis, `${d.acceptes} sur ${d.envoyes}`],
    ['Factures impayées', chf(f.impayes), statusOf.facturation, `${f.retards} en retard`],
    ['Niveau de stock', k.niveau + ' %', statusOf.stock, `${k.articles_bas} article${k.articles_bas > 1 ? 's' : ''} bas`],
  ];
  $('#kpis').innerHTML = cards.map((c) => `<div class="kpi glass"><small>${c[0]}</small><b>${c[1]}</b><em class="st-${c[2]}">${svg(c[2], 'i" style="width:13px;height:13px;vertical-align:-2px;margin-right:4px')}${STXT[c[2]]}<span class="dt"> · ${c[3]}</span></em></div>`).join('');
}

function renderNav() {
  const items = [`<button type="button" data-go="overview" ${!sel ? 'aria-current="true"' : ''}>${svg('grid')}<span class="lbl">Vue d'ensemble</span></button>`, '<hr>'];
  for (const id of Object.keys(DEPTS)) items.push(`<button type="button" data-go="room:${id}" ${sel && sel.id === id ? 'aria-current="true"' : ''} aria-label="${DEPTS[id].name}, ${STXT[statusOf[id]]}">${svg(DEPTS[id].icon)}<span class="lbl">${DEPTS[id].short}</span>${svg(statusOf[id], 'i s st-' + statusOf[id])}</button>`);
  items.push('<hr>');
  for (const s of SITES) { const st = siteStatus(S[s.id]); items.push(`<button type="button" data-go="site:${s.id}" ${sel && sel.id === s.id ? 'aria-current="true"' : ''} aria-label="${s.name}, ${STXT[st]}">${svg('pin')}<span class="lbl">${s.name.replace('Chantier ', '')}</span>${svg(st, 'i s st-' + st)}</button>`); }
  $('#nav').innerHTML = items.join('');
}

function renderPanel() {
  const p = $('#panel');
  if (!sel) { p.classList.remove('on'); return; }
  let name, st, rows, todo;
  if (sel.type === 'room') { const L = LOGIC[sel.id], s = S[sel.id]; name = DEPTS[sel.id].name; st = statusOf[sel.id]; rows = L.rows(s); todo = L.todo[st]; }
  else { const sc = SITES.find((x) => x.id === sel.id), s = S[sel.id]; name = sc.name; st = siteStatus(s); rows = [['Avancement', s.avancement + ' %', s.avancement], ['Retard', s.retard_jours ? s.retard_jours + ' jour(s)' : 'Aucun']]; todo = { ok: 'Chantier dans les temps.', warn: 'Prévenir le client du retard.', bad: 'Retard important : replanifier avec l\'équipe.' }[st]; }
  p.innerHTML = `<header><div><h2>${name}</h2><span class="st ${st}">${svg(st, 'i')}${STXT[st]}</span></div><button class="x" type="button" aria-label="Fermer le détail">${svg('x')}</button></header>` +
    rows.map((r) => `<div class="row"><span>${r[0]}</span><b>${r[1]}</b></div>` + (r[2] != null ? `<div class="bar" role="img" aria-label="${r[2]} %"><i style="width:${Math.min(100, r[2])}%;background:${SCSS[st]}"></i></div>` : '')).join('') +
    `<div class="todo"><b>À TRAITER</b>${todo}</div><p class="note">${CONFIG.mode === 'demo' ? 'Chiffres fictifs, utilisés pour la démonstration.' : 'Chiffres lus dans ta base de données.'}</p>`;
  p.classList.add('on');
  p.querySelector('.x').onclick = () => select(null);
}

function setChip() {
  const u = $('#chip u');
  const ft = $('#foot');
  if (CONFIG.mode === 'demo') { $('#chipt').textContent = 'DÉMO · données fictives'; u.style.background = '#f5a524'; ft.innerHTML = '<b>' + FOOT + '</b><br>Démo 3D · données fictives, agents simulés · v25<br><span style="font-size:9px;opacity:.65">Modèles 3D : poly.pizza (CC0 / CC-BY), Poly by Google, ParfaitUwU, Kieran Farr, vinish.dev (CC BY 4.0) et autres auteurs</span>'; }
  else { ft.innerHTML = '<b>' + FOOT + '</b><br>Connecté à ta base de données<br><span style="font-size:9px;opacity:.65">Modèles 3D : poly.pizza (CC0 / CC-BY), Poly by Google, ParfaitUwU, Kieran Farr, vinish.dev (CC BY 4.0) et autres auteurs</span>'; $('#chipt').textContent = 'Données réelles · ' + new Date().toLocaleTimeString('fr-CH', { hour: '2-digit', minute: '2-digit' }); u.style.background = '#2fbf71'; }
}

/* ============================== CAMÉRA ============================== */
let tween = null;
const camK = () => (camera.aspect < 1 ? Math.max(0.55, camera.aspect) : 1);
function flyTo(pos, target, dur = 1.25) {
  if (REDUCED) dur = 0.01;
  pos = target.clone().add(pos.clone().sub(target).multiplyScalar(camK()));
  tween = { t: 0, dur, p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: target };
  controls.enabled = false;
}
function stepTween(dt) {
  if (!tween) return;
  tween.t += dt;
  const k = Math.min(1, tween.t / tween.dur), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  camera.position.lerpVectors(tween.p0, tween.p1, e);
  controls.target.lerpVectors(tween.t0, tween.t1, e);
  if (k >= 1) { tween = null; controls.enabled = true; }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const EXT = SX.shop ? { pos: V(34, 44, 96), tgt: V(0, 1, 5) } : { pos: V(74, 58, 82), tgt: V(0, 0, 4) };
const INT = { pos: V(29, 35, 35), tgt: V(0, 0, 1) };
const roomCam = (id) => { const d = DEPTS[id]; return { pos: V(d.x + 13, 17, d.z + 15), tgt: V(d.x, 0.6, d.z) }; };
const siteCam = (id) => { const s = SITES.find((x) => x.id === id); return { pos: V(s.x + 20, 20, s.z + 24), tgt: V(s.x, 1.5, s.z) }; };

function setLimits() { controls.minDistance = mode === 'int' ? 8 : 18; controls.maxDistance = mode === 'int' ? 95 : 175; }

function enter(roomId) {
  mode = 'int'; enterTarget = 1; setLimits();
  const c = roomId ? roomCam(roomId) : INT;
  flyTo(c.pos, c.tgt, 1.5);
  ui();
}
function exit() {
  mode = 'ext'; enterTarget = 0; sel = null; setLimits();
  flyTo(EXT.pos, EXT.tgt, 1.3);
  renderNav(); renderPanel(); ui();
}
function select(s) {
  sel = s;
  if (!s) { if (mode === 'int') flyTo(INT.pos, INT.tgt, 0.9); }
  else if (s.type === 'room') { if (mode === 'ext') enter(s.id); else { const c = roomCam(s.id); flyTo(c.pos, c.tgt, 1.0); } }
  else { if (mode === 'int') { mode = 'ext'; enterTarget = 0; setLimits(); } const c = siteCam(s.id); flyTo(c.pos, c.tgt, 1.3); }
  renderNav(); renderPanel(); ui();
}
function ui() {
  $('#bEnter').textContent = mode === 'ext' ? 'Entrer dans l\'entreprise' : 'Sortir du bâtiment';
  $('#hint').textContent = mode === 'ext' ? 'Clique sur le bâtiment pour entrer · glisse pour tourner · molette pour zoomer' : 'Clique sur un bureau pour voir ses chiffres · Échap pour sortir';
}

/* ============================== INTERACTIONS ============================== */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
function pick(ev) {
  const r = canvas.getBoundingClientRect();
  ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hits = ray.intersectObjects(pickRoots, true);
  for (const h of hits) {
    let o = h.object; while (o && !o.userData.pick) o = o.parent;
    if (!o) continue;
    const p = o.userData.pick;
    if (mode === 'ext' && (p.type === 'hq' || p.type === 'site')) return p;
    if (mode === 'int' && (p.type === 'room' || p.type === 'site')) return p;
  }
  return null;
}
let down = null;
canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', (e) => {
  if (!down || tween) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
  if (moved > 6) return;
  const p = pick(e);
  if (!p) return;
  if (p.type === 'hq') enter(); else select({ type: p.type, id: p.id });
});
const tip = $('#tip');
canvas.addEventListener('pointermove', (e) => {
  if (e.buttons) { tip.style.display = 'none'; return; }
  const p = pick(e);
  if (!p) { tip.style.display = 'none'; canvas.style.cursor = 'grab'; return; }
  canvas.style.cursor = 'pointer';
  let t = '';
  if (p.type === 'hq') t = 'Entrer dans l\'entreprise';
  else if (p.type === 'room') t = `${DEPTS[p.id].name} · ${STXT[statusOf[p.id]]}`;
  else t = `${SITES.find((s) => s.id === p.id).name} · ${STXT[siteStatus(S[p.id])]}`;
  tip.textContent = t; tip.style.display = 'block'; tip.style.left = e.clientX + 14 + 'px'; tip.style.top = e.clientY + 16 + 'px';
});
canvas.addEventListener('pointerleave', () => (tip.style.display = 'none'));
$('#nav').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const [k, id] = b.dataset.go.split(':');
  if (k === 'overview') { if (mode === 'ext') { sel = null; flyTo(EXT.pos, EXT.tgt); renderNav(); renderPanel(); } else select(null); }
  else select({ type: k, id });
});
$('#alertbar').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const [k, id] = b.dataset.go.split(':'); select({ type: k, id }); });
$('#simAlert').addEventListener('click', () => simulateAlert());
$('#bEnter').addEventListener('click', () => (mode === 'ext' ? enter() : exit()));
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if ($('#modal').style.display === 'flex') { closeModal(); return; }
  if (sel) select(null); else if (mode === 'int') exit();
});

/* ---- fil d'activité + simulation (mode démo) ---- */
const feedEl = $('#feedl');
function feed(msg) {
  const t = new Date().toLocaleTimeString('fr-CH', { hour: '2-digit', minute: '2-digit' });
  const d = document.createElement('div'); d.className = 'l'; d.innerHTML = `<time>${t}</time><span>${msg}</span>`;
  feedEl.prepend(d); while (feedEl.children.length > 4) feedEl.lastChild.remove();
}
const flash = {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ET = Object.assign({ demande: 'Nouvelle demande reçue par le site', devisEnv: 'Devis envoyé', devisAcc: 'Devis accepté', stockOut: 'Sortie de matériel pour un chantier', delay: 'Intervention décalée', catch: 'Retard rattrapé' }, SX.ev || {});
const EVENTS = [
  () => { S.ventes.demandes++; flash.ventes = 1; return ET.demande; },
  () => { const a = 800 + ((Math.random() * 5000) | 0); S.devis.envoyes++; S.devis.en_attente++; flash.devis = 1; return `${ET.devisEnv} · ${chf(a)}`; },
  () => { if (S.devis.en_attente < 1) return null; if (S.ventes.ca_mois > S.ventes.objectif * 1.05) return null; const a = 500 + ((Math.random() * 1300) | 0); S.devis.acceptes = Math.min(S.devis.envoyes, S.devis.acceptes + 1); S.devis.en_attente--; S.ventes.ca_mois += a; flash.devis = 1; flash.ventes = 1; return `${ET.devisAcc} · ${chf(a)}`; },
  () => { if (S.facturation.retards < 1) return null; const a = Math.min(S.facturation.impayes, 400 + ((Math.random() * 900) | 0)); S.facturation.impayes -= a; S.facturation.retards--; flash.facturation = 1; return `Facture payée · ${chf(a)}`; },
  () => { const a = 300 + ((Math.random() * 900) | 0); S.facturation.impayes += a; S.facturation.retards++; flash.facturation = 1; return `Facture en retard · ${chf(a)}`; },
  () => { S.stock.niveau = clamp(S.stock.niveau - 4, 4, 100); flash.stock = 1; return ET.stockOut; },
  () => { if (S.stock.niveau > 45) return null; S.stock.niveau = clamp(S.stock.niveau + 28, 0, 100); S.stock.articles_bas = Math.max(0, S.stock.articles_bas - 2); flash.stock = 1; return 'Livraison fournisseur reçue'; },
  () => { S.planning.retards = Math.min(5, S.planning.retards + 1); flash.planning = 1; return ET.delay; },
  () => { if (S.planning.retards < 1) return null; S.planning.retards--; S.planning.interventions++; flash.planning = 1; return ET.catch; },
];
let simTimer = setInterval(simTick, 5200);
let lastEv = -1;
function simTick() {
  if (CONFIG.mode !== 'demo' || document.hidden) return;
  for (let i = 0; i < 8; i++) {
    const k = (Math.random() * EVENTS.length) | 0;
    if (k === lastEv) continue;
    const m = EVENTS[k]();
    if (m) { lastEv = k; feed(m); applyState(); return; }
  }
}
feed('Démo lancée · les chiffres bougent seuls');

/* ---- Supabase ---- */
async function fetchSupabase() {
  const { url, anonKey, table } = CONFIG.supabase;
  const r = await fetch(`${url.replace(/\/$/, '')}/rest/v1/${encodeURIComponent(table)}?select=dept,key,value`, { headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` } });
  if (!r.ok) throw new Error('Erreur ' + r.status + ' : vérifie l\'URL, la clé et la table');
  const rows = await r.json();
  if (!rows.length) throw new Error('La table est vide');
  const n = EMPTY(); let used = 0;
  for (const row of rows) if (n[row.dept] && row.key in n[row.dept]) { n[row.dept][row.key] = Number(row.value); used++; }
  if (!used) throw new Error('Aucune ligne reconnue (départements ou clés inattendus)');
  return n;
}
let sbTimer = null;
async function startSupabase() {
  S = await fetchSupabase(); CONFIG.mode = 'supabase'; setChip(); applyState();
  feedEl.innerHTML = ''; feed('Base connectée · mise à jour toutes les ' + CONFIG.supabase.refreshMs / 1000 + ' s');
  clearInterval(sbTimer);
  sbTimer = setInterval(async () => { try { S = await fetchSupabase(); setChip(); applyState(); } catch (e) { toast('Lecture impossible : ' + e.message); } }, CONFIG.supabase.refreshMs);
}
function backToDemo() { clearInterval(sbTimer); CONFIG.mode = 'demo'; S = DEMO0(); setChip(); applyState(); saveCfg(false); feed('Retour aux données fictives'); }
function saveCfg(active) { try { localStorage.setItem('erp3d_cfg', JSON.stringify({ ...CONFIG.supabase, active })); } catch (e) { /* ignoré */ } }
const modal = $('#modal');
function openModal() { $('#sbUrl').value = CONFIG.supabase.url; $('#sbKey').value = CONFIG.supabase.anonKey; $('#sbTable').value = CONFIG.supabase.table; $('#msg').textContent = ''; modal.style.display = 'flex'; $('#sbUrl').focus(); }
function closeModal() { modal.style.display = 'none'; $('#bData').focus(); }
$('#bData').addEventListener('click', openModal);
$('#sbClose').addEventListener('click', closeModal);
$('#sbDemo').addEventListener('click', () => { backToDemo(); closeModal(); });
$('#sbGo').addEventListener('click', async () => {
  const m = $('#msg'); m.style.color = '#4f5b6b'; m.textContent = 'Connexion…';
  Object.assign(CONFIG.supabase, { url: $('#sbUrl').value.trim(), anonKey: $('#sbKey').value.trim(), table: $('#sbTable').value.trim() || 'kpi_3d' });
  try { await startSupabase(); saveCfg(true); m.style.color = '#15803d'; m.textContent = 'Connecté. Les bureaux affichent tes chiffres.'; setTimeout(closeModal, 900); }
  catch (e) { m.style.color = '#c62828'; m.textContent = e.message || 'Connexion impossible'; }
});
modal.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab') return;
  const f = [...modal.querySelectorAll('input,button')]; const a = f[0], z = f[f.length - 1];
  if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
});
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => (t.style.display = 'none'), 4500); }

/* ============================== BOUCLE ============================== */
let PR_MAX = 1, PR_CUR = 0;
function resize() {
  const w = innerWidth, h = innerHeight;
  PR_MAX = Math.min(Math.max(devicePixelRatio || 1, QP.get('q') === 'ultra' ? 2 : 1.5), QP.get('q') === 'ultra' ? 2.5 : FORCE_HIGH ? 2 : LITE ? 1.5 : 2); if (PR_CUR > PR_MAX || !PR_CUR) PR_CUR = PR_MAX;
  const pr = PR_CUR; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); composer.setPixelRatio(pr); composer.setSize(w, h); bloom.setSize(w * 0.5, h * 0.5);
  camera.aspect = w / h;
  camera.fov = Math.min(64, 28 * Math.max(1, 1.55 / camera.aspect));
  camera.updateProjectionMatrix();
  labelK = Math.max(0.78, Math.min(1, camera.aspect / 1.4));
}
addEventListener('resize', resize);
resize();
camera.position.copy(EXT.tgt.clone().add(EXT.pos.clone().sub(EXT.tgt).multiplyScalar(camK()))); controls.target.copy(EXT.tgt); setLimits();

let labelK = 1;
for (const L of labels) { L.el.addEventListener('click', (e) => { e.stopPropagation(); if (L.onclick) L.onclick(); }); }
const clock = new THREE.Clock();
let _ft = 0, _fn = 0, _fast = 0, _prSet = 0, _shF = 0;
function adaptRes(raw) {
  _ft += raw; _fn++;
  if (_fn < 24) return; const avg = _ft / _fn; _ft = 0; _fn = 0;
  let want = PR_CUR;
  if (avg > 0.026) { want = Math.max(0.7, PR_CUR - (avg > 0.04 ? 0.25 : 0.12)); _fast = 0; }
  else if (avg < 0.014) { if (++_fast >= 6) { want = Math.min(PR_MAX, PR_CUR + 0.1); _fast = 0; } } else _fast = 0;
  if (Math.abs(want - PR_CUR) > 0.01) { PR_CUR = want; resize(); }
}
/* ---- flux de données : l'information saisie une fois circule entre les départements ---- */
const FLOWS = [['ventes', 'devis'], ['devis', 'planning'], ['planning', 'facturation'], ['facturation', 'direction'], ['stock', 'planning'], ['ventes', 'direction']].filter(([x, y]) => !SX.bakery && DEPTS[x] && DEPTS[y]).map(([x, y]) => {
  const A = DEPTS[x], B = DEPTS[y], yy = FLOOR_Y + PH + 0.5;
  const p0 = new THREE.Vector3(A.x, yy, A.z), p2 = new THREE.Vector3(B.x, yy, B.z), p1 = p0.clone().lerp(p2, 0.5); p1.y += 3.2;
  const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(40)), new THREE.LineBasicMaterial({ color: TH.glow, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  interior.add(line);
  const pk = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0x9ff3ff, transparent: true, opacity: 0.9, toneMapped: false })); interior.add(m); return { m, off: i / 3 }; });
  return { from: x, to: y, curve, line, pk, speed: 0.07 + Math.random() * 0.04, bursts: [] };
});
const BURSTS = [];
function spawnBurst(fromId, col) {
  for (const F of FLOWS) if (F.from === fromId) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 1, toneMapped: false })); interior.add(m); BURSTS.push({ F, m, u: 0 }); }
}
function updateFlows(dt, t, inside) {
  const vis = 0.12 + 0.88 * enterT;
  for (const F of FLOWS) {
    F.line.material.opacity = 0.3 * vis;
    for (const q of F.pk) { const u = (t * F.speed + q.off) % 1; q.m.position.copy(F.curve.getPoint(u)); q.m.scale.setScalar(0.7 + 0.5 * Math.sin(u * Math.PI)); q.m.material.opacity = 0.9 * vis; q.m.visible = !REDUCED || q.off === 0; }
  }
  for (let i = BURSTS.length - 1; i >= 0; i--) { const b = BURSTS[i]; b.u += dt * 0.35; if (b.u >= 1) { interior.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); BURSTS.splice(i, 1); continue; } b.m.position.copy(b.F.curve.getPoint(b.u)); b.m.material.opacity = vis * (1 - b.u * b.u); }
}
const FLASHED = {};
function frame() {
  const raw = clock.getDelta(); const dt = Math.min(raw, 0.05), t = clock.elapsedTime;
  if (!tween && Math.abs(enterTarget - enterT) < 0.03) adaptRes(raw); else { _ft = 0; _fn = 0; }
  renderer.shadowMap.autoUpdate = false; if ((_shF++ & 1) === 0) renderer.shadowMap.needsUpdate = true;
  stepTween(dt);
  controls.update();
  // transition extérieur → intérieur
  const k = REDUCED ? 1 : 1 - Math.exp(-dt * 3.2);
  enterT += (enterTarget - enterT) * k;
  if (Math.abs(enterTarget - enterT) < 0.002) enterT = enterTarget;
  const f = 1 - enterT;
  for (const x of fades) x.m.opacity = x.base * f;
  roofG.position.y = enterT * 6;
  roofG.visible = f > 0.03; frontG.visible = f > 0.03; rightG.visible = f > 0.03;
  hqLabel.visible = f > 0.5;
  const inside = enterT > 0.5;
  for (const id in rooms) {
    const R = rooms[id];
    R.label.visible = inside && !(sel && sel.type === 'room' && sel.id !== id);
    const bad = R.st === 'bad', fl = flash[id] || 0;
    R.frameMat.emissiveIntensity = REDUCED ? 0.6 : 0.45 + (bad ? 0.5 * (0.5 + 0.5 * Math.sin(t * 4)) : 0) + fl * 1.2;
    if (fl) flash[id] = Math.max(0, fl - dt * 0.6);
    if (fl > 0.95 && !FLASHED[id]) { FLASHED[id] = 1; spawnBurst(id, bad ? 0xff6b6b : 0xffffff); } else if (fl < 0.5) FLASHED[id] = 0;
    const pu = 0.5 + 0.5 * Math.sin(t * 5);
    if (R.alarm) { R.alarm.visible = bad && inside; R.alarm.material.opacity = REDUCED ? 0.12 : 0.05 + 0.2 * pu; }
    if (R.beacon) { const B = R.beacon; B.g.visible = bad; if (bad) { B.ring.scale.setScalar(1 + 0.35 * pu); B.ring.material.opacity = 0.9 - 0.5 * pu; B.dot.position.y = 5.3 + 0.35 * Math.sin(t * 3); B.dot.material.opacity = 0.55 + 0.45 * pu; } }
  }
  for (const id in sites) { sites[id].label.visible = !inside; sites[id].flag.rotation.y = REDUCED ? 0 : Math.sin(t * 2 + 1) * 0.25; }
  updateWorld(dt, t);
  updateFlows(dt, t, inside);
  updateV3(dt, t, inside);
  flagT = t;
  updateLabels();
  if (!REDUCED) WIND.value = t;
  composer.render();
  requestAnimationFrame(frame);
}

applyState(); setChip(); ui();
if (CONFIG.mode === 'supabase') startSupabase().catch((e) => { CONFIG.mode = 'demo'; S = DEMO0(); setChip(); applyState(); toast('Connexion Supabase impossible, retour en démo.'); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => applyState());

/* allègement : petits objets sans ombre portée, textures envoyées au GPU en douceur */
function optimizeScene() {
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!o.isMesh || !o.castShadow || o.isSkinnedMesh) return;
    const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
    const r = (o.isInstancedMesh ? 0.5 : g.boundingSphere.radius) * o.matrixWorld.getMaxScaleOnAxis();
    if (r < 0.2) o.castShadow = false;
  });
  const q = []; const seen = new Set();
  scene.traverse((o) => { if (!o.isMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) for (const k of ['map', 'emissiveMap', 'normalMap', 'roughnessMap']) { const tx = m[k]; if (tx && !seen.has(tx)) { seen.add(tx); q.push(tx); } } });
  const step = () => { for (let i = 0; i < 6 && q.length; i++) { try { renderer.initTexture(q.shift()); } catch (e) { /* ignore */ } } if (q.length) requestAnimationFrame(step); };
  step();
}
setTimeout(optimizeScene, 4500); setTimeout(optimizeScene, 12000);
requestAnimationFrame(frame);

/* accès pour les tests et l'intégration */
window.__DEPTS = DEPTS; window.__workers = workers;
window.__erp = { renderer, scene, flyTo, setLimits, enter, exit, select, getState: () => S, setState: (n) => { S = n; applyState(); }, camera, controls };
