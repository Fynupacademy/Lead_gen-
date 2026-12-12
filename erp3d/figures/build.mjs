import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const SK = "/root/.claude/skills/anatomy";
const k = await import(SK + "/kit/iso-kit.mjs");
const { kitScript } = await import(SK + "/scripts/inline-kit.mjs");

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";
const WIDTH = 760, HEIGHT = 430;

const PLATE = { x: -200, y: -64, w: 400, d: 128, r: 8 };
const PLATE_H = 12, FOOT_H = 5;
const STOPS = [-160, -80, 0, 80, 160];
const RAIL_Y = [-10, 10];
const CARRIAGE = { x: -11, y: -13, w: 22, d: 26, r: 2.5 };
const HEAD_X = -80, HOLDER_Z = 46, HEAD_H = 5;
const BAR_X = [-20, -10, 0, 10, 20], BAR_FACE = -28, BAR_MAX = 22;
const FLOAT_X = 80, FLOAT_Y = -40, TUBE_Z0 = 6, TUBE_Z1 = 58;
const DIAL = [160, -32], DIAL_R = 19, DIAL_Z = 50, DIAL_H = 10, DIAL_TOP = DIAL_Z + DIAL_H;

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), [-80, -44, 76], [160, -32, 66]],
  WIDTH, HEIGHT, { pad: 26, azimuth: 40 },
);
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (pts, style) => k.dotsSvg(pts, style);
const f1 = (n) => (Math.round(n * 10) / 10).toString();
const seg = (a, b) => `M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}`;
const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

function plate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 22))) {
    out.push(S(k.cylinder(x, y, 7, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.4, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 10);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  // ruler strip along the front edge, with the five stop notches and their dots
  const strip = { x: -176, y: 44, w: 352, d: 8, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.6, [2, 3.6], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(D([at([strip.x + 2, strip.y + 4, 0.6]), at([strip.x + strip.w - 2, strip.y + 4, 0.6])], { size: 0.45 }));
  STOPS.forEach((x, i) => {
    out.push(S(k.slabOf({ x: x - 2, y: 31, w: 4, d: 8, r: 1 }, 0, 2, P, 3, 0.3), { tone: "mid" }));
    const dots = Array.from({ length: i + 1 }, (_, j) => at([x - i * 2.6 + j * 5.2, 36 + 8 + 0, 0.6]));
  });
  return out.join("");
}

function rails() {
  const out = [];
  for (const y of RAIL_Y) {
    out.push(S(k.slabOf({ x: -188, y: y - 2.5, w: 376, d: 5, r: 1 }, 0, 3, P, 3, 0.4), { tone: "mid" }));
    out.push(D([-176, -80, 0, 80, 176].map((x) => at([x, y, 3])), { size: 0.4 }));
  }
  for (const x of [-194, 189]) {
    out.push(S(k.slabOf({ x, y: -16, w: 5, d: 32, r: 1.2 }, 0, 8, P, 3, 0.5), { tone: "mid" }));
    out.push(D([at([x + 2.5, -10, 8]), at([x + 2.5, 10, 8])], { size: 0.45 }));
  }
  return out.join("");
}

// 1 — Demande: the in-tray
function hopper() {
  const x = STOPS[0], out = [];
  out.push(S(k.slabOf({ x: x - 24, y: -58, w: 48, d: 40, r: 4 }, 0, 16, P, 6, 0.8), { tone: "mid" }));
  const tray = { x: x - 28, y: -60, w: 56, d: 44, r: 5 };
  out.push(S(k.slabOf(tray, 16, 18, P, 6, 0.8), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(tray, 4), 34, P, 4), { tone: "faint" }));
  out.push(D(k.corners(k.insetPlan(tray, 2.4), 0).map(([a, b]) => at([a, b, 34])), { size: 0.45 }));
  for (let i = 0; i < 3; i++) {
    const slip = { x: x - 16 + i * 1.4, y: -54 + i * 1.2, w: 32, d: 24, r: 1 };
    out.push(S(k.slabOf(slip, 34 + i * 1.3, 1.3, P, 3), { tone: "hi", crease: "lo" }));
    out.push(L(k.lineOnTop([slip.x + 4, slip.y + 8], [slip.x + 20, slip.y + 8], 34 + (i + 1) * 1.3, P), { tone: "lo" }));
  }
  out.push(S(k.slabOf({ x: x - 6, y: -22, w: 12, d: 8, r: 2 }, 6, 10, P, 3, 0.4), { tone: "hi" }));
  out.push(L(k.lineOnTop([x - 4, -19], [x + 4, -19], 16, P), { tone: "lo" }));
  return out.join("");
}

// 2 — Devis: the press (post, arm, holder; the moving stamp is rebuilt live)
function press() {
  const x = HEAD_X, out = [];
  out.push(S(k.slabOf({ x: x - 16, y: -58, w: 32, d: 28, r: 3 }, 0, 4, P, 6, 0.6), { tone: "mid" }));
  out.push(D(k.corners({ x: x - 16, y: -58, w: 32, d: 28 }, 4).map(([a, b]) => at([a, b, 4])), { size: 0.45 }));
  out.push(S(k.cylinder(x, -44, 7, 4, 4, P, 28), { tone: "mid" }));
  out.push(S(k.cylinder(x, -44, 4.6, 8, 40, P, 24), { tone: "mid", crease: "none" }));
  out.push(L([20, 32].map((z) => k.sideArc(x, -44, 4.6, z, P, 14)).join(""), { tone: "faint" }));
  out.push(S(k.cylinder(x, -44, 5.4, 48, 14, P, 28, 0.6), { tone: "mid" }));
  out.push(L(k.knurl(x, -44, 5.4, 56, 62, 24, P), { tone: "lo" }));
  out.push(S(k.slabOf({ x: x - 4, y: -46, w: 8, d: 40, r: 2 }, 54, 6, P, 4, 0.5), { tone: "mid" }));
  out.push(D([at([x, -38, 60]), at([x, -16, 60])], { size: 0.45 }));
  const holder = { x: x - 9, y: -8, w: 18, d: 16, r: 3 };
  out.push(S(k.slabOf(holder, HOLDER_Z, 14, P, 4, 0.6), { tone: "mid" }));
  out.push(L(k.ring(x, 0, 3.4, HOLDER_Z + 14, P, 16), { tone: "lo" }));
  out.push(D([at([x - 6, -5, HOLDER_Z + 14]), at([x + 6, 5, HOLDER_Z + 14])], { size: 0.45 }));
  const thumb = [x + 11, 0];
  out.push(S(k.cylinder(thumb[0], thumb[1], 2.6, 52, 6, P, 18), { tone: "mid" }));
  out.push(L(k.knurl(thumb[0], thumb[1], 2.6, 52, 58, 16, P), { tone: "lo" }));
  return out.join("");
}

// 3 — Planning: the rack of five day bars (bars rebuilt live)
function rack() {
  const x = STOPS[2], out = [];
  const body = { x: x - 28, y: -58, w: 56, d: 30, r: 3 };
  out.push(S(k.slabOf(body, 0, 44, P, 6, 0.8), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(body, 3), 44, P, 4), { tone: "faint" }));
  const t = k.topTicks(x - 22, x + 22, 2.5, 4, -36, 44, [1.2, 2.4], P);
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  BAR_X.forEach((bx) => {
    out.push(L(`M${f1(at([x + bx - 4.5, BAR_FACE, 27.5])[0])} ${f1(at([x + bx - 4.5, BAR_FACE, 27.5])[1])}L${f1(at([x + bx + 4.5, BAR_FACE, 27.5])[0])} ${f1(at([x + bx + 4.5, BAR_FACE, 27.5])[1])}`, { tone: "lo" }));
    out.push(D([at([x + bx, BAR_FACE, 40])], { size: 0.45 }));
  });
  out.push(D([at([x - 24, BAR_FACE, 8]), at([x + 24, BAR_FACE, 8])], { size: 0.45 }));
  return out.join("");
}

// 4 — Stock: the sight column
function column() {
  const x = FLOAT_X, out = [];
  out.push(S(k.slabOf({ x: x - 18, y: -58, w: 36, d: 30, r: 3 }, 0, 6, P, 6, 0.6), { tone: "mid" }));
  out.push(D(k.corners({ x: x - 18, y: -58, w: 36, d: 30 }, 4).map(([a, b]) => at([a, b, 6])), { size: 0.45 }));
  out.push(S(k.slabOf({ x: x - 12, y: -52, w: 24, d: 6, r: 1 }, TUBE_Z0, 60, P, 3, 0.6), { tone: "mid" }));
  const ticks = [];
  for (let z = 10; z <= 62; z += 4) {
    const major = (z - 10) % 20 === 0;
    ticks.push(seg(at([x - 10, -45.8, z]), at([x - (major ? 4 : 7), -45.8, z])));
  }
  out.push(L(ticks.join(""), { tone: "mid" }));
  out.push(S(k.cylinder(x, FLOAT_Y, 3, TUBE_Z0, TUBE_Z1 - TUBE_Z0, P, 20), { tone: "lo", crease: "none" }));
  out.push(S(k.cylinder(x, FLOAT_Y, 6.4, TUBE_Z0, 2.4, P, 24), { tone: "mid" }));
  out.push(S(k.cylinder(x, FLOAT_Y, 6.4, TUBE_Z1, 4, P, 24), { tone: "mid" }));
  out.push(L(k.knurl(x, FLOAT_Y, 6.4, TUBE_Z1, TUBE_Z1 + 4, 24, P), { tone: "lo" }));
  return out.join("");
}
const floatSvg = () => S(k.cylinder(FLOAT_X, FLOAT_Y, 5.4, 0, 4.4, P, 28, 0.5), { tone: "hi", lit: true });

// 5 — KPI: the gauge on a stand
function gauge() {
  const [x, y] = DIAL, out = [];
  out.push(S(k.slabOf({ x: x - 22, y: -58, w: 40, d: 40, r: 4 }, 0, 6, P, 6, 0.6), { tone: "mid" }));
  out.push(D(k.corners({ x: x - 22, y: -58, w: 40, d: 40 }, 4).map(([a, b]) => at([a, b, 6])), { size: 0.45 }));
  out.push(S(k.cylinder(x - 2, y, 6, 6, DIAL_Z - 6, P, 24), { tone: "mid", crease: "none" }));
  out.push(L([14, 26, 38].map((z) => k.sideArc(x - 2, y, 6, z, P, 14)).join(""), { tone: "faint" }));
  out.push(S(k.cylinder(x - 2, y, DIAL_R, DIAL_Z, DIAL_H, P, 64, 0.8), { tone: "hi", crease: "lo" }));
  out.push(L(k.knurl(x - 2, y, DIAL_R, DIAL_TOP - 3.4, DIAL_TOP, 84, P, 0.3), { tone: "lo" }));
  out.push(L(k.sideArc(x - 2, y, DIAL_R, DIAL_TOP - 3.4, P, 40), { tone: "faint" }));
  out.push(L(k.ring(x - 2, y, DIAL_R - 2.2, DIAL_TOP, P, 64), { tone: "lo" }));
  const ticks = k.radialTicks(x - 2, y, DIAL_R - 3, 50, 5, DIAL_TOP, [1.3, 2.8], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(L(k.ring(x - 2, y, 1.6, DIAL_TOP, P, 16), { tone: "mid" }));
  out.push(k.faceTextSvg(k.topMatrix([x - 2, y + 9], DIAL_TOP, P, "x"), "CHF", { size: 2.4, tone: "lo", anchor: "middle" }));
  return out.join("");
}
const needleAt = (turn) => {
  const a = turn * Math.PI * 2, cx = 158, cy = -32;
  return k.lineOnTop([cx - Math.sin(a) * 3.4, cy + Math.cos(a) * 3.4], [cx + Math.sin(a) * 12, cy - Math.cos(a) * 12], 60.2, P);
};

function token() {
  const out = [`<path class="iso-halo" d="${k.haloOf(k.insetPlan(CARRIAGE, 3), 3, 0.1, P)}" style="filter:blur(4px)"/>`];
  out.push(S(k.slabOf(CARRIAGE, 3, 5, P, 5, 0.6), { tone: "mid" }));
  out.push(D([[-7, -10], [7, -10], [-7, 10], [7, 10]].map(([a, b]) => at([a, b, 8])), { size: 0.4, tone: "lo" }));
  out.push(S(k.cylinder(0, 0, 7.4, 8, 7, P, 36, 0.6), { tone: "hi", lit: true }));
  out.push(L(k.ring(0, 0, 4.4, 15, P, 28), { tone: "lo" }));
  return out.join("");
}

const stationG = (id, cx, cy, body) => `<g data-station="${id}" data-depth="${k.depthOf([cx, cy, 0], P).toFixed(2)}">${body}</g>`;
const stations = [
  stationG("hopper", STOPS[0], -38, hopper()),
  stationG("press", STOPS[1], -30, press()),
  stationG("rack", STOPS[2], -43, rack() + `<g data-part="bars"></g>`),
  stationG("column", STOPS[3], -43, column() + `<g data-part="float" transform="${k.translateAlong(P, [0, 0, 40])}">${floatSvg()}</g>`),
  stationG("gauge", STOPS[4], -32, gauge() + `<path data-part="needle" class="iso-line" data-tone="lit" data-free="start" d="${needleAt(0)}" style="stroke-width:1.1"/>`),
].sort((a, b) => +a.match(/data-depth="([^"]+)"/)[1] - +b.match(/data-depth="([^"]+)"/)[1]);

const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "Un ERP 3D FynUp vu comme un instrument d'atelier : un jeton de commande glisse sur un rail et passe cinq stations. À la demande, il reçoit un bon ; sous la presse, le devis est tamponné ; au planning, une barre de jour sort ; sur la colonne de stock, un flotteur descend ; sur le cadran, l'aiguille du chiffre d'affaires avance.",
  body: [
    plate(), rails(),
    `<g id="world">${stations.join("")}<g data-part="token" transform="${k.translateAlong(P, [STOPS[0], 0, 0])}">${token()}</g><g data-part="head"></g></g>`,
  ],
});

const live = `
const P = ${JSON.stringify(P)};
const STOPS = ${JSON.stringify(STOPS)};
const NAMES = ["Demande", "Devis", "Planning", "Stock", "KPI"];
const DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi"];
const QTY = [8, 5, 12, 7, 9, 6];
const PRICE = [2400, 1850, 3100, 980, 2200, 1500];
const BAR_X = ${JSON.stringify(BAR_X)}, BAR_FACE = ${BAR_FACE}, BAR_MAX = ${BAR_MAX}, RACK_X = ${STOPS[2]};
const HEAD_X = ${HEAD_X}, HOLDER_Z = ${HOLDER_Z}, HEAD_H = ${HEAD_H};
const FLOAT_X = ${FLOAT_X}, FLOAT_Y = ${FLOAT_Y}, TUBE_Z0 = ${TUBE_Z0}, TUBE_Z1 = ${TUBE_Z1};
const STOCK_MAX = 120;
const stage$ = document.querySelector(".iso-stage");
const svg = stage$.querySelector("svg");
const world = svg.querySelector("#world");
const token = svg.querySelector('[data-part="token"]');
const head = svg.querySelector('[data-part="head"]');
const bars = svg.querySelector('[data-part="bars"]');
const floater = svg.querySelector('[data-part="float"]');
const needle = svg.querySelector('[data-part="needle"]');
const stationEls = [...svg.querySelectorAll("[data-station]")];
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const needleAt = ${needleAt.toString().replace(/k\.lineOnTop/g, "lineOnTop")};
const fmt = (n) => String(Math.round(n)).replace(/\\B(?=(\\d{3})+(?!\\d))/g, "\\u202f");

let order = 1, stock = STOCK_MAX, ca = 0, stage = 0, lastNote = "commande reçue";
const springs = { x: { at: STOPS[0], rate: 0 }, press: { at: 0, rate: 0 }, float: { at: 1, rate: 0 }, needle: { at: 0, rate: 0 } };
const barSp = BAR_X.map(() => ({ at: 0, rate: 0, target: 0 }));
let target = STOPS[0], touring = true, clock = 0, frame = 0, last = 0, visible = false, idleTimer = 0, slot = -1;

const qty = () => QTY[(order - 1) % QTY.length], price = () => PRICE[(order - 1) % PRICE.length];
const day = () => (order - 1) % 5;
function fire(i) {
  if (i === 0) lastNote = "commande n\\u00b0" + order + ", " + qty() + " pi\\u00e8ces";
  if (i === 1) lastNote = fmt(price()) + " CHF \\u00e9dit\\u00e9s";
  if (i === 2) {
    if (day() === 0) barSp.forEach((b) => (b.target = 0));
    barSp[day()].target = BAR_MAX;
    lastNote = DAYS[day()] + " r\\u00e9serv\\u00e9";
  }
  if (i === 3) {
    const before = stock;
    if (stock - qty() < 15) stock = STOCK_MAX;
    stock -= qty();
    lastNote = "\\u2212" + qty() + " \\u2192 " + stock + " pi\\u00e8ces" + (before - qty() < 15 ? " (r\\u00e9appro)" : "");
  }
  if (i === 4) { ca += price(); lastNote = "CA " + fmt(ca) + " CHF"; }
}
function follow(s, want, dt, stiff, drag) {
  for (let i = 0; i < 4; i++) { s.rate += ((want - s.at) * stiff - s.rate * drag) * dt / 4; s.at += s.rate * dt / 4; }
}
const zOf = (n) => TUBE_Z0 + 2.4 + (n / STOCK_MAX) * (TUBE_Z1 - TUBE_Z0 - 8);
function draw() {
  const x = springs.x.at;
  token.setAttribute("transform", translateAlong(P, [x, 0, 0]));
  const td = depthOf([x, 0, 0], P);
  let want = stationEls.findIndex((el) => +el.dataset.depth > td);
  if (want < 0) want = stationEls.length;
  if (want !== slot) {
    slot = want;
    const ref = stationEls[want] || null;
    world.insertBefore(token, ref);
    world.insertBefore(head, ref);
  }
  const hz = 30 - springs.press.at * 15.5;
  head.innerHTML = solidSvg(cylinder(HEAD_X, 0, 2.2, hz + HEAD_H, HOLDER_Z - hz - HEAD_H, P, 14), { tone: "mid", crease: "none" })
    + solidSvg(cylinder(HEAD_X, 0, 7, hz, HEAD_H, P, 32, 0.5), { tone: "hi" });
  bars.innerHTML = barSp.map((b, i) => b.at < 0.3 ? "" : solidSvg(slabOf({ x: RACK_X + BAR_X[i] - 3.5, y: BAR_FACE, w: 7, d: b.at, r: 1 }, 26, 5, P, 3, 0.4), { tone: "hi", lit: b.target > 0 && i === day() })).join("");
  floater.setAttribute("transform", translateAlong(P, [0, 0, zOf(springs.float.at * STOCK_MAX)]));
  needle.setAttribute("d", needleAt(springs.needle.at));
  const near = STOPS.reduce((b, s, i) => (Math.abs(s - x) < Math.abs(STOPS[b] - x) ? i : b), 0);
  const parts = ["\\u00c9tape " + (near + 1) + "/5 " + NAMES[near]];
  parts.push(near === 3 ? "stock " + stock + "/" + STOCK_MAX : near === 4 ? "CA " + fmt(ca) + " CHF" : lastNote);
  const text = parts.join(" \\u00b7 ");
  if (readout.textContent !== text) readout.textContent = text;
  stage$.setAttribute("aria-valuetext", text);
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  const calm = still.matches;
  if (touring) { clock += dt; target = STOPS[Math.floor(clock / 2.6) % STOPS.length]; }
  const x = springs.x;
  x.at = calm ? target : x.at + (target - x.at) * (1 - Math.exp(-dt / (target < x.at - 120 ? 0.2 : 0.3)));
  if (Math.abs(target - x.at) < 0.02) x.at = target;
  if (stage >= 5 && x.at < STOPS[0] + 10) { order++; stage = 0; }
  while (stage < 5 && x.at >= STOPS[stage] - 2) { fire(stage); stage++; }
  const under = Math.abs(x.at - HEAD_X) < 9 && stage >= 2;
  const k0 = calm ? 1e6 : 1;
  follow(springs.press, under ? 1 : 0, dt, 300, calm ? 2 * Math.sqrt(300) : 24);
  follow(springs.float, stock / STOCK_MAX, dt, 90, calm ? 2 * Math.sqrt(90) : 14);
  follow(springs.needle, ca / 10000, dt, 60, calm ? 2 * Math.sqrt(60) : 12);
  barSp.forEach((b) => follow(b, b.target, dt, 140, calm ? 2 * Math.sqrt(140) : 18));
  draw();
  const moving = touring || x.at !== target || [springs.press, springs.float, springs.needle, ...barSp].some((s) => Math.abs(s.rate) > 0.01);
  frame = visible && moving ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
const steer = (to) => { touring = false; target = clamp(to, STOPS[0], STOPS[4]); clearTimeout(idleTimer); idleTimer = setTimeout(() => { touring = !still.matches; clock = 0; run(); }, 4200); run(); };
new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage$);
if (still.matches) touring = false;
stage$.addEventListener("pointermove", (ev) => {
  const box = svg.getBoundingClientRect();
  const share = clamp(((ev.clientX - box.left) / box.width - 0.12) / 0.76, 0, 1);
  steer(STOPS[0] + share * (STOPS[4] - STOPS[0]));
});
stage$.addEventListener("pointerleave", () => steer(target));
stage$.addEventListener("keydown", (ev) => {
  const here = STOPS.reduce((b, s, i) => (Math.abs(s - target) < Math.abs(STOPS[b] - target) ? i : b), 0);
  let to = null;
  if (ev.key === "ArrowRight" || ev.key === "ArrowDown") to = Math.min(4, here + 1);
  if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") to = Math.max(0, here - 1);
  if (ev.key === "Home") to = 0;
  if (ev.key === "End") to = 4;
  if (to === null) return;
  ev.preventDefault();
  steer(STOPS[to]);
});
draw();
`;

const TEAL = `<style>
.iso{--anatomy-lit:#2dd4bf;--anatomy-lit-top:#14b8a6;--anatomy-lit-shade:#0f766e}
.iso[data-theme="light"]{--anatomy-lit:#0d9488;--anatomy-lit-top:#5eead4;--anatomy-lit-shade:#2dd4bf}
</style>`;

const body = TEAL + k.plateHtml({
  fig: "Fig 1",
  title: "ERP 3D FynUp",
  hint: "Survolez pour faire glisser la commande",
  readout: "Étape 1/5 Demande",
  keys: [
    { mark: "lit", label: "Le jeton : la commande du client, du devis au tableau de bord" },
    { mark: "raised", label: "Cinq stations : Demande, Devis, Planning, Stock, KPI" },
  ],
  caption:
    "Une commande glisse sur un rail et traverse cinq stations. Chaque station change une seule chose : le devis est tamponné, un jour du planning sort, le flotteur du stock descend, l'aiguille du chiffre d'affaires avance. Rien n'est saisi deux fois : c'est la même commande.",
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="ERP 3D : flèches gauche et droite pour déplacer la commande d'une station à l'autre" aria-valuemin="0" aria-valuemax="4" aria-valuenow="0">${svg}</div>`,
});

const name = theme === "light" ? "comment-marche-erp-3d-light.html" : "comment-marche-erp-3d.html";
writeFileSync(join(HERE, name), k.pageHtml({ title: "Comment marche notre ERP 3D", theme, body, script: kitScript() + live, width: 780 }));
console.log("wrote", name);
