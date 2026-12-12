import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const SK = "/root/.claude/skills/anatomy";
const k = await import(SK + "/kit/iso-kit.mjs");
const { kitScript } = await import(SK + "/scripts/inline-kit.mjs");
const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";
const WIDTH = 780, HEIGHT = 520;

const OUT = { x: -165, y: -105, w: 330, d: 210, r: 6 };
const X0 = -158, X1 = 158, Y0 = -98, Y1 = 98;
const WALL = 3, WH = 16;
const STOPS_XY = [[-100, 34], [-100, -32], [0, -32], [100, -32], [100, 34]];
const PATH = [[-100, 34], [-100, -32], [-100, 0], [0, 0], [0, -32], [0, 0], [100, 0], [100, -32], [100, 0], [100, 34]];
const STOP_IDX = [0, 1, 4, 7, 9];

const P = k.fitProjection([...k.boxCorners(OUT, -8, 0), [X0, Y0, 44], [-100, -86, 50]], WIDTH, HEIGHT, { pad: 22, azimuth: 40 });
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (pts, style) => k.dotsSvg(pts, style);
const f1 = (n) => (Math.round(n * 10) / 10).toString();
const seg = (a, b) => `M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}`;
const dep = (x, y) => k.depthOf([x, y, 0], P);
const items = [];
const add = (cx, cy, svg, id = "") => items.push({ d: dep(cx, cy), svg, id });
const slab = (x, y, w, d, z, h, tone = "mid", extra = {}) => S(k.slabOf({ x, y, w, d, r: Math.min(1.2, w / 3, d / 3) }, z, h, P, 3, Math.min(0.5, h / 3)), { tone, ...extra });

function pawn(x, y, { tone = "hi", lit = false, h = 11 } = {}) {
  return S(k.cylinder(x, y, 4, 0, h, P, 20, 1), { tone, lit }) + S(k.cylinder(x, y, 2.9, h, 4.6, P, 18, 1.2), { tone, lit });
}
function desk(x, y, w, d, withMon = true) {
  let o = slab(x, y, w, d, 0, 10, "mid") + slab(x - 0.8, y - 0.8, w + 1.6, d + 1.6, 10, 1.6, "mid");
  o += L(k.lineOnTop([x + 3, y + d / 2], [x + w - 3, y + d / 2], 11.6, P), { tone: "faint" });
  if (withMon) {
    const mx = x + w / 2 - 6;
    o += slab(mx + 3, y + 1.5, 6, 3, 11.6, 1.5, "mid") + slab(mx, y + 1.2, 12, 1.8, 13, 8, "hi", {}) ;
    o += L(k.planOutline({ x: mx + 1, y: y + 1.2, w: 10, d: 1.8, r: 0.4 }, 21, P, 2), { tone: "lo" });
  }
  return o;
}
const plant = (x, y) => S(k.cylinder(x, y, 3.4, 0, 5, P, 18, 0.5), { tone: "mid" }) + S(k.cylinder(x, y, 4.4, 5, 7, P, 14, 2), { tone: "lo" });

// floors, walls
function base() {
  const o = [`<path class="iso-halo" d="${k.haloOf(OUT, -8, 8, P)}"/>`];
  o.push(S(k.slabOf(OUT, -8, 8, P, 8, 1.4), { tone: "mid" }));
  o.push(S(k.slabOf({ x: X0, y: Y0, w: X1 - X0, d: Y1 - Y0, r: 3 }, 0, 0.8, P, 4), { tone: "lo", crease: "none" }));
  o.push(S(k.slabOf({ x: X0 + 2, y: -11, w: X1 - X0 - 4, d: 22, r: 1 }, 0.8, 0.5, P, 3), { tone: "faint", crease: "none", flat: true }));
  // door mats at the five stops
  for (const [x, y] of STOPS_XY) o.push(L(k.planOutline({ x: x - 8, y: y - 8, w: 16, d: 16, r: 2 }, 0.8, P, 3), { tone: "mid" }));
  o.push(D(k.corners(OUT, 9).map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  return o.join("");
}
function wallSeg(x0, y0, x1, y1, h = WH) {
  const x = Math.min(x0, x1), y = Math.min(y0, y1), w = Math.abs(x1 - x0) || WALL, d = Math.abs(y1 - y0) || WALL;
  const cx = x + w / 2, cy = y + d / 2;
  add(cx, cy, S(k.slabOf({ x, y, w, d, r: 0.6 }, 0, h, P, 3, 0.5), { tone: "mid" }) + L(k.lineOnTop([x + 0.8, y + d / 2], [x + w - 0.8, y + d / 2], h, P), { tone: "faint" }));
}
// outer back + left tall, right + front kerb
wallSeg(X0, Y0, X1, Y0 + WALL, 40);
wallSeg(X0, Y0, X0 + WALL, Y1, 40);
wallSeg(X1 - WALL, Y0 + WALL, X1, Y1, 4);
wallSeg(X0 + WALL, Y1 - WALL, X1 - WALL, Y1, 4);
// partitions
for (const x of [-50, 50]) { wallSeg(x - 1.5, Y0 + WALL, x + 1.5, -12); wallSeg(x - 1.5, 12, x + 1.5, Y1 - WALL); }
// corridor walls with door gaps
for (const [a, b] of [[X0 + WALL, -112], [-88, -12], [12, 88], [112, X1 - WALL]]) wallSeg(a, -12 - 1.5, b, -12 + 1.5);
for (const [a, b] of [[X0 + WALL, -112], [-88, 88], [112, X1 - WALL]]) wallSeg(a, 12 - 1.5, b, 12 + 1.5);

// Accueil
add(-100, 82, desk(-125, 66, 50, 12, true));
add(-100, 78, pawn(-100, 80, { tone: "mid" }));
add(-70, 40, plant(-66, 30));
add(-140, 30, plant(-146, 24));
add(-135, 40, slab(-152, 32, 20, 9, 0, 6, "mid") + slab(-152, 32, 20, 3, 6, 8, "mid"));
// Devis
add(-104, -82, desk(-130, -92, 52, 15, true));
add(-104, -66, pawn(-104, -66, { tone: "mid" }));
add(-140, -50, slab(-153, -60, 10, 18, 0, 22, "mid") + L(k.lineOnTop([-151, -51], [-146, -51], 22, P), { tone: "faint" }));
add(-72, -20, plant(-66, -22));
// Planning
{
  const board = slab(-40, -97, 80, 2.4, 14, 27, "hi") + L(k.planOutline({ x: -37, y: -97, w: 74, d: 2.4, r: 0.4 }, 41, P, 2), { tone: "faint" });
  const g = [];
  for (let c = 0; c <= 5; c++) g.push(seg(at([-35 + c * 14, -94.6, 16]), at([-35 + c * 14, -94.6, 39])));
  for (let r = 0; r <= 3; r++) g.push(seg(at([-35, -94.6, 16 + r * 7.7]), at([35, -94.6, 16 + r * 7.7])));
  add(0, -96, board + L(g.join(""), { tone: "lo" }) + `<g data-part="blocks"></g>`);
  add(0, -66, desk(-15, -76, 30, 12, true));
  add(0, -56, pawn(0, -57, { tone: "mid" }));
  add(38, -36, plant(40, -38));
}
// Stock
{
  const racks = [[62, -95, 40], [108, -95, 40]];
  for (const [x, y, w] of racks) {
    const o = [];
    for (const px of [x, x + w - 2.4]) o.push(slab(px, y, 2.4, 9, 0, 32, "mid"));
    for (const z of [6, 17, 28]) o.push(slab(x, y, w, 9, z, 1.6, "mid"));
    add(x + w / 2, y + 4, o.join(""));
  }
  add(105, -60, pawn(105, -62, { tone: "mid" }));
  add(75, -45, slab(64, -52, 16, 12, 0, 4, "lo") + slab(66, -50, 12, 8, 4, 6, "hi") );
  add(90, -86, `<g data-part="boxes"></g>`);
}
// Ventes (meeting)
add(0, 55, S(k.cylinder(0, 55, 20, 0, 9, P, 40, 1), { tone: "mid" }) + S(k.cylinder(0, 55, 22, 9, 1.6, P, 40, 0.6), { tone: "mid" }) + L(k.ring(0, 55, 14, 10.6, P, 32), { tone: "faint" }));
[[-26, 55], [26, 55], [0, 29], [0, 81]].forEach(([x, y]) => add(x, y, pawn(x, y, { tone: "mid", h: 10 })));
add(-34, 90, plant(-36, 90));
// KPI room: wall screen on the partition x=50 facing +x, desk
add(54, 52, slab(50, 24, 3.4, 56, 5, 33, "hi") + slab(50, 50, 6, 4, 0, 6, "mid") + L(seg(at([53.4, 26, 6]), at([53.4, 78, 6])), { tone: "lo" }) + `<g data-part="bars"></g>`);
add(110, 82, desk(86, 74, 48, 13, true));
add(110, 66, pawn(110, 66, { tone: "mid" }));
add(140, 30, plant(144, 26));

const token = pawn(0, 0, { tone: "hi", lit: true, h: 12 }) + `<path class="iso-halo" d="${k.haloOf({ x: -5, y: -5, w: 10, d: 10, r: 4 }, 0, 0.1, P)}" style="filter:blur(3px)"/>`;
items.sort((a, b) => a.d - b.d);
const world = items.map((i) => `<g data-depth="${i.d.toFixed(2)}">${i.svg}</g>`).join("");

const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "Un petit immeuble ERP 3D en coupe : un client entre à l'accueil, puis la commande passe au devis, au planning, au stock et au tableau de bord, chaque salle réagissant au passage.",
  body: [base(), `<g id="world">${world}<g data-part="token">${token}</g></g>`],
});

const live = `
const P = ${JSON.stringify(P)};
const PATH = ${JSON.stringify(PATH)}, STOP_IDX = ${JSON.stringify(STOP_IDX)};
const NAMES = ["Accueil", "Devis", "Planning", "Stock", "KPI"];
const DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi"];
const QTY = [8, 5, 12, 7, 9, 6], PRICE = [2400, 1850, 3100, 980, 2200, 1500];
const STOCK_MAX = 120, NBOX = 8;
const BOX = [[66,-93,6],[78,-93,6],[90,-93,6],[66,-93,17],[78,-93,17],[112,-93,6],[124,-93,6],[112,-93,17]];
const stage$ = document.querySelector(".iso-stage"), svg = stage$.querySelector("svg"), world = svg.querySelector("#world");
const token = svg.querySelector('[data-part="token"]');
const blocks = svg.querySelector('[data-part="blocks"]'), boxes = svg.querySelector('[data-part="boxes"]'), bars = svg.querySelector('[data-part="bars"]');
const els = [...world.querySelectorAll(":scope > g[data-depth]")];
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const fmt = (n) => String(Math.round(n)).replace(/\\B(?=(\\d{3})+(?!\\d))/g, "\\u202f");
const cum = [0];
for (let i = 1; i < PATH.length; i++) cum.push(cum[i - 1] + Math.hypot(PATH[i][0] - PATH[i - 1][0], PATH[i][1] - PATH[i - 1][1]));
const TOTAL = cum[cum.length - 1], STOPS = STOP_IDX.map((i) => cum[i]);
function pos(s) {
  let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
  const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
  return [PATH[i - 1][0] + (PATH[i][0] - PATH[i - 1][0]) * t, PATH[i - 1][1] + (PATH[i][1] - PATH[i - 1][1]) * t];
}
let order = 1, stock = STOCK_MAX, ca = 0, stage = 0, note = "client accueilli";
const cells = [];
const sp = (at = 0) => ({ at, rate: 0 });
const S_ = { s: sp(0), boxes: sp(NBOX), doc: sp(0) };
const blockSp = [], barSp = [sp(), sp(), sp(), sp(), sp()], barT = [0, 0, 0, 0, 0];
let target = 0, touring = true, clock = 0, frame = 0, last = 0, visible = false, idleTimer = 0, slot = -1;
const qty = () => QTY[(order - 1) % 6], price = () => PRICE[(order - 1) % 6], day = () => (order - 1) % 5;
function fire(i) {
  if (i === 0) note = "commande n\\u00b0" + order + ", " + qty() + " pi\\u00e8ces";
  if (i === 1) { S_.doc.target = 1; note = fmt(price()) + " CHF \\u00e9dit\\u00e9s"; }
  if (i === 2) {
    if (day() === 0) { blockSp.length = 0; }
    blockSp.push({ ...sp(), col: day(), row: (order - 1) % 3, target: 3 });
    note = DAYS[day()] + " r\\u00e9serv\\u00e9";
  }
  if (i === 3) { const low = stock - qty() < 15; if (low) stock = STOCK_MAX; stock -= qty(); note = "\\u2212" + qty() + " \\u2192 " + stock + " pi\\u00e8ces" + (low ? " (r\\u00e9appro)" : ""); }
  if (i === 4) { ca += price(); if (day() === 0) barT.fill(0); barT[day()] = price() / 3200 * 26; note = "CA " + fmt(ca) + " CHF"; }
}
function follow(s, want, dt, stiff, drag) { for (let i = 0; i < 4; i++) { s.rate += ((want - s.at) * stiff - s.rate * drag) * dt / 4; s.at += s.rate * dt / 4; } }
function draw() {
  const [x, y] = pos(S_.s.at);
  token.setAttribute("transform", translateAlong(P, [x, y, 0]));
  const td = depthOf([x, y, 0], P) + 0.1;
  let want = els.findIndex((el) => +el.dataset.depth > td); if (want < 0) want = els.length;
  if (want !== slot) { slot = want; world.insertBefore(token, els[want] || null); }
  blocks.innerHTML = blockSp.map((b) => b.at < 0.2 ? "" : solidSvg(slabOf({ x: -35 + b.col * 14 + 2, y: -94.6, w: 10, d: b.at, r: 1 }, 17.5 + b.row * 7.7 + 0.8, 5.6, P, 3, 0.3), { tone: "hi", lit: true })).join("");
  const n = Math.round(S_.boxes.at);
  boxes.innerHTML = BOX.slice(0, clamp(n, 0, NBOX)).map(([bx, by, bz], i) => solidSvg(slabOf({ x: bx, y: by + 1, w: 9, d: 7, r: 1 }, bz + 1.6, 7, P, 3, 0.4), { tone: i === n - 1 ? "hi" : "mid", lit: i === n - 1 && S_.boxes.at < NBOX && stage >= 4 })).join("");
  const d = S_.doc.at;
  if (d > 0.1) blocks.innerHTML += solidSvg(slabOf({ x: -118, y: -90, w: 12, d: 8, r: 1 }, 11.6, d * 1.2, P, 3, 0.2), { tone: "hi", lit: true });
  bars.innerHTML = barSp.map((b, i) => b.at < 0.3 ? "" : solidSvg(slabOf({ x: 53.4, y: 28 + i * 10, w: 1.4, d: 7, r: 0.3 }, 7, b.at, P, 2, 0.2), { tone: "hi", lit: i === day() })).join("");
  const near = STOPS.reduce((b, s, i) => (Math.abs(s - S_.s.at) < Math.abs(STOPS[b] - S_.s.at) ? i : b), 0);
  const text = "\\u00c9tape " + (near + 1) + "/5 " + NAMES[near] + " \\u00b7 " + (near === 3 ? "stock " + stock + "/" + STOCK_MAX : near === 4 ? "CA " + fmt(ca) + " CHF" : note);
  if (readout.textContent !== text) readout.textContent = text;
  stage$.setAttribute("aria-valuetext", text);
}
S_.doc.target = 0;
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60; last = now;
  const calm = still.matches;
  if (touring) { clock += dt; target = STOPS[Math.floor(clock / 2.8) % STOPS.length]; }
  const s = S_.s;
  s.at = calm ? target : s.at + (target - s.at) * (1 - Math.exp(-dt / (target < s.at - 60 ? 0.22 : 0.35)));
  if (Math.abs(target - s.at) < 0.02) s.at = target;
  if (stage >= 5 && s.at < STOPS[0] + 8) { order++; stage = 0; S_.doc.target = 0; }
  while (stage < 5 && s.at >= STOPS[stage] - 2) { fire(stage); stage++; }
  const dd = calm ? 2 * Math.sqrt(120) : 16;
  follow(S_.boxes, Math.floor(stock / 15), dt, 80, calm ? 2 * Math.sqrt(80) : 12);
  follow(S_.doc, S_.doc.target || 0, dt, 120, dd);
  blockSp.forEach((b) => follow(b, b.target, dt, 120, dd));
  barSp.forEach((b, i) => follow(b, barT[i], dt, 90, calm ? 2 * Math.sqrt(90) : 14));
  draw();
  const moving = touring || s.at !== target || [S_.boxes, S_.doc, ...blockSp, ...barSp].some((q) => Math.abs(q.rate) > 0.01);
  frame = visible && moving ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
const steer = (to) => { touring = false; target = clamp(to, 0, TOTAL); clearTimeout(idleTimer); idleTimer = setTimeout(() => { touring = !still.matches; clock = 0; run(); }, 4200); run(); };
new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage$);
if (still.matches) touring = false;
stage$.addEventListener("pointermove", (ev) => { const b = svg.getBoundingClientRect(); steer(clamp(((ev.clientX - b.left) / b.width - 0.1) / 0.8, 0, 1) * TOTAL); });
stage$.addEventListener("pointerleave", () => steer(target));
stage$.addEventListener("keydown", (ev) => {
  const here = STOPS.reduce((b, s, i) => (Math.abs(s - target) < Math.abs(STOPS[b] - target) ? i : b), 0);
  let to = null;
  if (ev.key === "ArrowRight" || ev.key === "ArrowDown") to = Math.min(4, here + 1);
  if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") to = Math.max(0, here - 1);
  if (to === null) return; ev.preventDefault(); steer(STOPS[to]);
});
draw();
`;
const TEAL = `<style>.iso{--anatomy-lit:#2dd4bf;--anatomy-lit-top:#14b8a6;--anatomy-lit-shade:#0f766e}.iso[data-theme="light"]{--anatomy-lit:#0d9488;--anatomy-lit-top:#5eead4;--anatomy-lit-shade:#2dd4bf}</style>`;
const body = TEAL + k.plateHtml({
  fig: "Fig 1", title: "ERP 3D FynUp",
  hint: "Survolez pour guider le client",
  readout: "Étape 1/5 Accueil",
  keys: [{ mark: "lit", label: "En teal : la commande du client et ce qu'elle modifie" }, { mark: "raised", label: "Cinq salles : Accueil, Devis, Planning, Stock, KPI" }],
  caption: "Une commande traverse l'immeuble. Au devis, un document sort ; au planning, un créneau s'allume ; au stock, un carton part ; au tableau de bord, une barre monte. Une seule saisie, tout le reste suit.",
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="ERP 3D : flèches gauche et droite pour déplacer le client d'une salle à l'autre" aria-valuemin="0" aria-valuemax="4" aria-valuenow="0">${svg}</div>`,
});
const name = theme === "light" ? "erp-3d-immeuble-light.html" : "erp-3d-immeuble.html";
writeFileSync(join(HERE, name), k.pageHtml({ title: "ERP 3D FynUp — l'immeuble", theme, body, script: kitScript() + live, width: 820 }));
console.log("wrote", name);
