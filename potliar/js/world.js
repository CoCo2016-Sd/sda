// העולם: גבהים, מים, שמיים, צמחייה, מבנים, מערות והתנגשויות
import { THREE, G, clamp, lerp, damp, smooth, noise, fbm, ridge, rng, TAU, v3 } from './core.js';
import { Geo, propMat, propMat2, mesh, U, makeMat, KIND, detailTex, leafDepth, LOD, farMat, farMat2 } from './geo.js';
for (const [k, l] of [[1, [0xe6d6b8, 0xc2ab8a, 0xe8dcc4, 0xf4ecdc, 0xe2b878, 0xd6a765, 0x8fd0f2, 0xc48a66, 0xcbbd9e]], [2, [0x8a5a34, 0x5a3422]], [3, [0x2558c4]], [4, [0x5e3f28, 0x7a5232, 0x4a3828, 0x9a7044, 0xe8e2d4, 0x5a4440]], [6, [0xb8a890, 0x8fa4b4, 0xa89a94]]]) for (const c of l) KIND.set(c, k);
import { REGIONS, RKEYS } from './data.js';

export const W = { size: 1400, n: 449, poi: {}, colliders: [], water: 0, cave: { x: 2000, z: 0, half: 170, n: 171 } };
const N = W.n, STEP = W.size / (N - 1), HALF = W.size / 2;
const H = new Float32Array(N * N), COL = new Uint8Array(N * N * 4);
const CN = W.cave.n, CSTEP = W.cave.half * 2 / (CN - 1), CH = new Float32Array(CN * CN);

// ---------- צורת הקרקע ----------
const flats = []; // {x,z,r,h}
const dips = [[-262, 178, 34, 15], [408, 128, 22, 13], [150, 190, 40, 14], [-170, -120, 30, 14]];
const roads = [];
const edgeD = (x, z) => 575 + (fbm(x * .008 + 50, z * .008, 3) - .5) * 190;
const VC = { x: 418, z: -412, r: 118, h: 104 }; // חרוט הר הגעש
export function regionW(k, x, z) { const r = REGIONS[k]; return smooth(r.r * 1.18, r.r * .72, Math.hypot(x - r.x, z - r.z) + (noise(x * .02, z * .02) - .5) * 34); }
function rawH(x, z) {
  const d = Math.hypot(x, z), land = 1 - smooth(-60, 45, d - edgeD(x, z));
  let h = 8 + (fbm(x * .006, z * .006) - .45) * 26 + fbm(x * .03, z * .03, 3) * 2.4;
  const w = {}; for (const k of RKEYS) w[k] = regionW(k, x, z);
  h = lerp(h, 14, w.academy);
  h = lerp(h, 6 + fbm(x * .014, z * .014) * 15, w.forest);
  h = lerp(h, 5.5 + (1 - Math.abs(Math.sin(x * .034 + z * .012 + fbm(x * .008, z * .008) * 7))) * 7.5 * fbm(x * .01 + 7, z * .01) * 2 + fbm(x * .02, z * .02) * 2, w.desert);
  h = lerp(h, 9 + fbm(x * .05, z * .05, 2) * 1.2, w.city);
  h = lerp(h, 17 + ridge(x * .009, z * .009) ** 3 * 34 + fbm(x * .03, z * .03) * 3, w.ice);
  h = lerp(h, 13 + ridge(x * .014 + 4, z * .014) ** 2 * 60 * smooth(20, 80, Math.hypot(x + 330, z + 245)) + fbm(x * .05, z * .05) * 3, w.caves);
  h = lerp(h, 11 + ridge(x * .016, z * .016) ** 4 * 22 + fbm(x * .04, z * .04) * 3, w.volcano);
  const vd = Math.hypot(x - VC.x, z - VC.z) + (noise(x * .05, z * .05) - .5) * 10;
  if (vd < VC.r) { const t = 1 - vd / VC.r; h = Math.max(h, 10 + VC.h * t ** 1.5); if (vd < 24) h = Math.min(h, 66 + vd * .9); }
  for (const [a, b, r, dp] of dips) h -= dp * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (r * r));
  h = lerp(-16, h, land);
  const cd = Math.hypot(x - REGIONS.cosmic.x, z - REGIONS.cosmic.z) + (noise(x * .03, z * .03) - .5) * 26;
  if (cd < 150) { h = lerp(h, -14, smooth(150, 128, cd)); const isl = smooth(118, 92, cd); if (isl > 0) h = lerp(h, 20 + fbm(x * .025, z * .025) * 9 + Math.max(0, 1 - cd / 60) * 6, isl); }
  return h;
}
function roadD(x, z) { let m = 1e9; for (const r of roads) for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < m) m = d; } return m; }

// ---------- מערות ----------
const rooms = [[-112, 0, 24, 10], [-42, 0, 28, 13], [-42, -88, 27, 11], [-42, 90, 27, 12], [38, -4, 24, 11], [116, 0, 42, 22], [46, -92, 17, 9], [42, 84, 26, 12]];
const tunnels = [[0, 1, 8], [1, 2, 8], [1, 3, 8], [1, 4, 9], [4, 5, 10], [2, 6, 5], [3, 7, 8], [4, 7, 7]];
export const caveRooms = rooms.map(([x, z, r]) => ({ x: x + W.cave.x, z, r }));
function caveSdf(x, z) { // שלילי = בפנים
  x -= W.cave.x; let m = 1e9; const nz = (noise(x * .13, z * .13) - .5) * 5;
  for (const [a, b, r] of rooms) m = Math.min(m, Math.hypot(x - a, z - b) - r);
  for (const [i, j, w] of tunnels) { const a = rooms[i], b = rooms[j], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - w); }
  return m + nz;
}
function caveCeil(x, z) { const s = caveSdf(x, z); return 8.5 + Math.min(13, Math.max(0, -s) * .55) + noise(x * .2, z * .2) * 2 - Math.max(0, s) * .8; }
export const inCave = x => x > 1500;

// ---------- שאילתות גובה והתנגשות ----------
export function terrainAt(x, z) {
  let g, n, fx, fz;
  if (inCave(x)) { g = CH; n = CN; fx = (x - W.cave.x + W.cave.half) / CSTEP; fz = (z + W.cave.half) / CSTEP; } else { g = H; n = N; fx = (x + HALF) / STEP; fz = (z + HALF) / STEP; }
  fx = clamp(fx, 0, n - 1.001); fz = clamp(fz, 0, n - 1.001); const i = fx | 0, j = fz | 0; fx -= i; fz -= j; const o = j * n + i;
  const a = g[o], b = g[o + 1], c = g[o + n], d = g[o + n + 1];
  return fx + fz < 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
}
const grid = new Map(), CELL = 14, key = (i, j) => i * 100003 + j;
/** c: {x,z,r,y0,y1} עיגול או {x,z,hx,hz,rot,y0,y1} תיבה */
export function addCol(c) {
  c.y0 ??= -50; c.y1 ??= 500; const R = c.r ?? Math.hypot(c.hx, c.hz); if (c.rot) { c.cs = Math.cos(c.rot); c.sn = Math.sin(c.rot); } else { c.cs = 1; c.sn = 0; }
  c.cells = [];
  for (let i = Math.floor((c.x - R) / CELL); i <= Math.floor((c.x + R) / CELL); i++) for (let j = Math.floor((c.z - R) / CELL); j <= Math.floor((c.z + R) / CELL); j++) { const k = key(i, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(c); c.cells.push(k); }
  return c;
}
export function removeCol(c) { for (const k of c.cells) { const a = grid.get(k), i = a.indexOf(c); if (i >= 0) a.splice(i, 1); } }
const near = (x, z) => grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || [];
const local = (c, x, z) => { const dx = x - c.x, dz = z - c.z; return [dx * c.cs - dz * c.sn, dx * c.sn + dz * c.cs]; };
/** גובה הקרקע כולל משטחים שאפשר לעמוד עליהם עד גובה y */
export function groundAt(x, z, y = 1e9) {
  if (G.flat !== undefined) return G.flat;
  let h = terrainAt(x, z); if (y === 1e9) return h;
  for (const c of near(x, z)) { if (c.y1 > y || c.y1 < h) continue; if (c.r ? Math.hypot(x - c.x, z - c.z) < c.r : (() => { const [a, b] = local(c, x, z); return Math.abs(a) < c.hx && Math.abs(b) < c.hz; })()) h = c.y1; }
  return h;
}
/** דוחף מיקום אל מחוץ למכשולים */
export function collide(p, r, h = 1.8, step = .65) {
  let hit = false;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    if ((i || j) && Math.floor((p.x + i * r) / CELL) === Math.floor(p.x / CELL) && Math.floor((p.z + j * r) / CELL) === Math.floor(p.z / CELL)) continue;
    for (const c of near(p.x + i * r, p.z + j * r)) {
      if (p.y + step >= c.y1 || p.y + h < c.y0) continue;
      if (c.r) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m) { const k = d > .001 ? m / d : 1; p.x = c.x + (d > .001 ? dx * k : m); p.z = c.z + dz * k; hit = true; } }
      else { const [a, b] = local(c, p.x, p.z), qx = clamp(a, -c.hx, c.hx), qz = clamp(b, -c.hz, c.hz); let dx = a - qx, dz = b - qz; const d = Math.hypot(dx, dz); if (d < r) { let na, nb; if (d > .0001) { na = qx + dx / d * r; nb = qz + dz / d * r; } else { const ex = c.hx - Math.abs(a), ez = c.hz - Math.abs(b); if (ex < ez) { na = Math.sign(a || 1) * (c.hx + r); nb = b; } else { na = a; nb = Math.sign(b || 1) * (c.hz + r); } } p.x = c.x + na * c.cs + nb * c.sn; p.z = c.z - na * c.sn + nb * c.cs; hit = true; } }
    }
  }
  if (inCave(p.x)) { for (let i = 0; i < 4; i++) { const s = caveSdf(p.x, p.z) + r + .6; if (s <= 0) break; const e = .5, gx = caveSdf(p.x + e, p.z) - caveSdf(p.x - e, p.z), gz = caveSdf(p.x, p.z + e) - caveSdf(p.x, p.z - e), l = Math.hypot(gx, gz) || 1; p.x -= gx / l * s; p.z -= gz / l * s; hit = true; } }
  else { const d = Math.hypot(p.x, p.z); if (Math.abs(p.x) > HALF - 12) p.x = Math.sign(p.x) * (HALF - 12); if (Math.abs(p.z) > HALF - 12) p.z = Math.sign(p.z) * (HALF - 12); }
  return hit;
}
/** חסימת קו מצלמה */
export function camClear(x, y, z) { if (inCave(x)) { if (caveSdf(x, z) > -.8) return false; if (y > caveCeil(x, z) - .5) return false; } if (y < terrainAt(x, z) + .5) return false; for (const c of near(x, z)) { if (c.nocam || y > c.y1 || y < c.y0) continue; if (c.r ? Math.hypot(x - c.x, z - c.z) < c.r + .3 : (() => { const [a, b] = local(c, x, z); return Math.abs(a) < c.hx + .3 && Math.abs(b) < c.hz + .3; })()) return false; } return true; }
export function regionAt(x, z) { if (inCave(x)) return 'caves'; let b = null, m = 1.02; for (const k of RKEYS) { const r = REGIONS[k], d = Math.hypot(x - r.x, z - r.z) / r.r; if (d < m) { m = d; b = k; } } return b; }
export const isRoad = (x, z) => roadD(x, z);

// ---------- פריסת נקודות עניין ----------
function layout() {
  const R = rng(77);
  for (const k of RKEYS) {
    if (k === 'academy') continue;
    const r = REGIONS[k], a = Math.atan2(-r.z, -r.x), D = Math.hypot(r.x, r.z); // כיוון חזרה לאקדמיה
    const at = (ang, d) => ({ x: r.x + Math.cos(a + ang) * d, z: r.z + Math.sin(a + ang) * d });
    const p = W.poi[k] = { way: at(0, r.r * .82), npc: at(.13, r.r * .74), arena: at(k === 'volcano' ? 1.15 : k === 'ice' ? 2.6 : Math.PI, k === 'cosmic' ? 12 : r.r * .42) };
    if (k === 'cosmic') { p.way = at(.12, 74); p.npc = at(-.1, 66); }
    if (k === 'caves') { p.way = { x: -318, z: -232 }; p.npc = { x: -326, z: -224 }; p.gate = { x: -344, z: -256 }; p.arena = { x: W.cave.x + 116, z: 0 }; }
    p.arena.r = k === 'caves' ? 32 : k === 'cosmic' ? 34 : 30;
    const used = [[p.way.x, p.way.z, 16], [p.npc.x, p.npc.z, 12], [p.arena.x, p.arena.z, p.arena.r + 10]];
    if (k === 'volcano') used.push([VC.x, VC.z, 95]); if (k === 'caves') used.push([p.gate.x, p.gate.z, 14]);
    if (k === 'desert') used.push([400, 40, 40], [340, 150, 26]); if (k === 'ice') used.push([-20, -430, 46]);
    const spot = (sep, max = .9) => { for (let i = 0; i < 400; i++) { const q = at(R() * TAU, r.r * max * Math.sqrt(R())), h = rawH(q.x, q.z); if (h < 2.5) continue; const s = Math.abs(rawH(q.x + 4, q.z) - h) + Math.abs(rawH(q.x, q.z + 4) - h); if (s > 4 + i * .02) continue; if (used.some(u => Math.hypot(u[0] - q.x, u[1] - q.z) < u[2] + sep)) continue; used.push([q.x, q.z, sep]); return q; } const q = at(R() * TAU, r.r * .5); used.push([q.x, q.z, sep]); return q; };
    if (k !== 'caves') { p.puzzle = spot(15, .75); p.secret = spot(10); p.camps = Array.from({ length: 6 }, () => spot(12)); p.chests = Array.from({ length: 5 }, () => spot(7)); p.items = Array.from({ length: 6 }, () => spot(5)); p.hazards = Array.from({ length: 7 }, () => spot(7)); }
    else {
      const c = (x, z) => ({ x: W.cave.x + x, z }); p.spawn = c(-124, 0);
      p.puzzle = c(-42, -92); p.secret = c(48, -96); p.camps = [c(-46, 8), c(-40, 84), c(38, 2), c(42, 88), c(-36, -74)]; p.chests = [c(-58, 14), c(-50, 108), c(52, 98), c(44, -16), c(46, -84)]; p.items = [c(-104, 15), c(-24, -14), c(-60, 98), c(30, 96), c(48, 12), c(-56, -104)]; p.hazards = [c(-76, 2), c(-42, -44), c(-42, 46), c(0, -4), c(70, 0), c(0, 88)];
    }
  }
  const A = W.poi.academy = { way: { x: 16, z: 30 }, npc: { x: -4, z: -22 }, head: { x: 0, z: -20 }, trainer: { x: 44, z: 10 }, merchant: { x: -34, z: 20 }, altar: { x: 0, z: 2 }, arena: { x: 58, z: -34, r: 20 }, dummies: [{ x: 50, z: 18 }, { x: 55, z: 13 }, { x: 53, z: 23 }], puzzle: { x: -52, z: -28 }, secret: { x: -30, z: -62 }, camps: [{ x: -78, z: 46 }, { x: 62, z: 74 }], chests: [{ x: -62, z: 4 }, { x: 30, z: -66 }, { x: 78, z: 26 }, { x: -20, z: 82 }, { x: -9, z: -64 }], items: [{ x: 70, z: -4 }, { x: -70, z: -18 }, { x: 24, z: 74 }, { x: -48, z: 56 }, { x: 40, z: -72 }, { x: -84, z: 14 }], hazards: [] };
  // דרכים
  for (const k of RKEYS) { if (k === 'academy') continue; const w = W.poi[k].way; let tx = w.x, tz = w.z; if (k === 'cosmic') { const d = Math.hypot(tx, tz); tx *= 425 / d; tz *= 425 / d; W.shore = { x: tx, z: tz }; } const pts = [], L = Math.hypot(tx, tz), nx = -tz / L, nz = tx / L; for (let i = 0; i <= 14; i++) { const t = i / 14, o = Math.sin(t * Math.PI * 3 + k.length) * 14 * Math.sin(t * Math.PI); const s = (40 + (L - 40) * t) / L; pts.push([tx * s + nx * o, tz * s + nz * o]); } roads.push(pts); }
  // משטחים שטוחים
  const F = (p, r) => flats.push({ x: p.x, z: p.z, r, h: Math.max(3.2, rawH(p.x, p.z)) });
  for (const k of RKEYS) { const p = W.poi[k]; if (k === 'academy') { flats.push({ x: 0, z: 0, r: 92, h: 14 }); continue; } F(p.way, 7); F(p.npc, 5); if (k !== 'caves') { F(p.arena, p.arena.r + 3); F(p.puzzle, 13); F(p.secret, 5); p.camps.forEach(c => F(c, 6)); p.chests.forEach(c => F(c, 2.5)); } else F(p.gate, 10); }
  F({ x: 400, z: 40 }, 32); F({ x: 340, z: 150 }, 16); F({ x: -20, z: -430 }, 40); F(W.shore, 9);
}

// ---------- צבע קרקע ----------
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const GC = { mead: C(0x57a23c), mead2: C(0x8fc24a), academy: C(0x6ab244), forest: C(0x3a8a3a), forest2: C(0x6aa838), desert: C(0xf2c076), desert2: C(0xe29a4c), city: C(0x7c9470), city2: C(0xa8a894), ice: C(0xeaf6fc), ice2: C(0xb9dcf0), caves: C(0x77806f), caves2: C(0x5d6a66), volcano: C(0x6e5056), volcano2: C(0x9a6650), cosmic: C(0x6a44b4), cosmic2: C(0x9a6ae6), rock: C(0x978a86), rockD: C(0xb8814f), rockV: C(0x5a4248), rockI: C(0x8fb4d0), sand: C(0xeed9a2), road: C(0xd8b27a), sea: C(0x5a7a6a) };
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function buildHeights() {
  const step = 40, B = new Map(); // פלטים ודרכים לפי תאים
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * STEP - HALF, z = j * STEP - HALF; let h = rawH(x, z);
    if (Math.hypot(x, z) < 640) { const rd = roadD(x, z); if (rd < 9 && h > 1) { const t = smooth(9, 3, rd) * .55; h = lerp(h, Math.max(2.4, 6 + (fbm(x * .006, z * .006) - .4) * 18), t * (1 - Math.max(regionW('ice', x, z), regionW('volcano', x, z), regionW('caves', x, z), regionW('academy', x, z)))); } }
    for (const f of flats) { const d = Math.hypot(x - f.x, z - f.z); if (d < f.r * 1.7 + 4) h = lerp(h, f.h, smooth(f.r * 1.7 + 4, f.r, d)); }
    H[j * N + i] = h;
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * STEP - HALF, z = j * STEP - HALF, o = j * N + i, h = H[o], sx = H[o + (i < N - 1 ? 1 : 0)] - H[o - (i ? 1 : 0)], sz = H[o + (j < N - 1 ? N : 0)] - H[o - (j ? N : 0)], slope = Math.hypot(sx, sz) / (2 * STEP);
    const n1 = fbm(x * .03, z * .03, 3), n2 = noise(x * .15, z * .15), t = clamp(n1 * 1.6 - .3 + (n2 - .5) * .4); let c = mix(GC.mead, GC.mead2, t), gr = .85, rk = GC.rock;
    for (const k of RKEYS) { const w = k === 'cosmic' ? smooth(150, 118, Math.hypot(x - REGIONS.cosmic.x, z - REGIONS.cosmic.z)) : regionW(k, x, z); if (w <= 0) continue; c = mix(c, k === 'academy' ? mix(GC.academy, GC.mead2, t) : mix(GC[k], GC[k + '2'], t), w); gr = lerp(gr, { academy: .7, forest: 1, caves: .35, cosmic: .5, city: .3 }[k] || 0, w); if (w > .4) rk = { desert: GC.rockD, volcano: GC.rockV, ice: GC.rockI }[k] || rk; }
    const vd = Math.hypot(x - VC.x, z - VC.z); if (vd < VC.r) { c = mix(c, GC.volcano, .8); gr = 0; if (vd < 40) c = mix(c, C(0xa8401a), smooth(40, 22, vd)); }
    const rs = smooth(.55, 1.05, slope); c = mix(c, rk, rs); gr *= 1 - smooth(.35, .7, slope);
    if (h < 2.6) { const s = smooth(2.6, 1.1, h); c = mix(c, GC.sand, s); gr *= 1 - s; } if (h < -1) c = mix(c, GC.sea, smooth(-1, -9, h));
    const rd = Math.hypot(x, z) < 640 ? roadD(x, z) : 99; if (rd < 5.5) { const s = smooth(5.5, 3.2, rd + (n2 - .5) * 2) * .85; if (h > 1) { c = mix(c, mix(GC.road, c, .25), s); gr *= 1 - s; } }
    const ar = Math.hypot(x, z); if (ar < 40) { const s = smooth(38, 34, ar); c = mix(c, C(0xcfc3ad), s); gr *= 1 - s; }
    for (const k of RKEYS) { const a = W.poi[k].arena, d = Math.hypot(x - a.x, z - a.z); if (d < a.r + 6) { const s = smooth(a.r + 5, a.r - 1, d); c = mix(c, mix(rk, c, .35), s * .8); gr *= 1 - s; } }
    const v = .9 + n2 * .2; COL[o * 4] = clamp(c[0] * v) * 255; COL[o * 4 + 1] = clamp(c[1] * v) * 255; COL[o * 4 + 2] = clamp(c[2] * v) * 255; COL[o * 4 + 3] = clamp(gr) * 255;
  }
  for (let j = 0; j < CN; j++) for (let i = 0; i < CN; i++) { const x = W.cave.x - W.cave.half + i * CSTEP, z = -W.cave.half + j * CSTEP, s = caveSdf(x, z); CH[j * CN + i] = fbm(x * .08, z * .08, 3) * 1.6 + (s > -1.2 ? Math.min(30, (s + 1.2) * 4.2) : 0); }
  // רצפת הבוס במערה שטוחה
}

const cullables = []; // {o,x,z,r}
function buildTerrain(scene) {
  const tex = detailTex(), mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: tex }); mat.color.setScalar(1.55); W.terrainMat = mat; if (G.lite) mat.defines = { LITE: 1 };
  mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP,vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=position;vWN=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP,vWN;float hh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}').replace('#include <map_fragment>', `vec4 tx=texture2D(map,vMapUv);vec3 wn=normalize(vWN);float t2=texture2D(map,vMapUv*.17+.4).r;
#ifdef LITE
    float t3=tx.r;
#else
    float t3=texture2D(map,vMapUv*3.1).r;
#endif

    float st=1.-smoothstep(.62,.80,wn.y);vec2 cq=abs(wn.x)>abs(wn.z)?vWP.zy:vWP.xy;float ck=texture2D(map,cq*vec2(.05,.16)).r;
#ifdef LITE
    float cf=ck;
#else
    float cf=texture2D(map,cq*vec2(.16,.04)+.2).r;
#endif
float ly=fract(cq.y*.21+ck*1.3);
    float gd=.645*(.62+(tx.r*.3+t2*.42+t3*.22)*.66);{float sn=step(diffuseColor.b,diffuseColor.r*.98+.02);diffuseColor.rgb*=mix(vec3(.93,.98,1.06),mix(vec3(1.05),vec3(1.09,1.03,.86),sn),smoothstep(.4,.8,t2));}
    diffuseColor.rgb*=mix(gd,.645*(.55+cf*.62)*mix(.72,1.16,smoothstep(.0,.22,ly))*mix(1.12,.9,ly),st);
    { float r=length(vWP.xz),m=smoothstep(29.6,29.2,r); if(m>0.&&vWP.x<200.){ float ring=floor(r/1.5),n=max(6.,floor(ring*5.)),a=(atan(vWP.z,vWP.x)/6.28318+.5)*n+ring*.37,fr=fract(r/1.5),fa=fract(a),w=r*6.283/n;float e=smoothstep(.0,.07,min(fr,1.-fr)*1.5)*smoothstep(.0,.07,min(fa,1.-fa)*w);vec3 st=mix(vec3(.66,.60,.55),vec3(.86,.80,.71),hh(vec2(ring,floor(a))));st=mix(st,vec3(.74,.36,.42),step(4.5,mod(ring,5.)+.6)*.55);st*=mix(.55,1.,e)*(.72+tx.r*.35);diffuseColor.rgb=mix(diffuseColor.rgb,st*.72,m);} }`); };
  const mk = (g, n, st, ox, oz, i0, j0, cnt, col) => {
    const p = [], nn = [], c = [], uv = [], ix = [];
    for (let j = j0; j <= j0 + cnt; j++) for (let i = i0; i <= i0 + cnt; i++) {
      const jj = Math.min(j, n - 1), ii = Math.min(i, n - 1), o = jj * n + ii, x = ox + ii * st, z = oz + jj * st; p.push(x, g[o], z); uv.push(x / 9, z / 9);
      const a = g[jj * n + Math.max(0, ii - 1)], b = g[jj * n + Math.min(n - 1, ii + 1)], d = g[Math.max(0, jj - 1) * n + ii], e = g[Math.min(n - 1, jj + 1) * n + ii], l = Math.hypot(a - b, 2 * st, d - e); nn.push((a - b) / l, 2 * st / l, (d - e) / l); const q = col(o, x, z); c.push(q[0], q[1], q[2]);
    }
    const w = cnt + 1; for (let j = 0; j < cnt; j++) for (let i = 0; i < cnt; i++) { const a = j * w + i; ix.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); b.setIndex(ix); return b;
  };
  const cc = o => [COL[o * 4] / 255, COL[o * 4 + 1] / 255, COL[o * 4 + 2] / 255], K = 32;
  for (let j = 0; j < N - 1; j += K) for (let i = 0; i < N - 1; i += K) { let mx = -99; for (let b = 0; b <= K; b += 4) for (let a = 0; a <= K; a += 4) mx = Math.max(mx, H[(j + b) * N + i + a]); if (mx < -9) continue; const m = new THREE.Mesh(mk(H, N, STEP, -HALF, -HALF, i, j, K, cc), mat); m.receiveShadow = true; scene.add(m); cullables.push({ o: m, x: (i + 16) * STEP - HALF, z: (j + 16) * STEP - HALF, r: 72, far: 1.6 }); }
  // מערה: רצפה + תקרה
  const cave = W.caveGroup = new THREE.Group(), cb = (o, x, z) => { const s = caveSdf(x, z), n = fbm(x * .07, z * .07, 3); const a = mix(C(0x544a78), C(0x3b4a6a), n); return s > -1.5 ? mix(a, C(0x2e2a48), .7) : mix(a, C(0x7a6aa8), noise(x * .3, z * .3) * .4); };
  const fl = new THREE.Mesh(mk(CH, CN, CSTEP, W.cave.x - W.cave.half, -W.cave.half, 0, 0, CN - 1, cb), mat); fl.receiveShadow = true; cave.add(fl);
  const CE = new Float32Array(CN * CN); for (let j = 0; j < CN; j++) for (let i = 0; i < CN; i++) CE[j * CN + i] = caveCeil(W.cave.x - W.cave.half + i * CSTEP, -W.cave.half + j * CSTEP);
  const cg = mk(CE, CN, CSTEP, W.cave.x - W.cave.half, -W.cave.half, 0, 0, CN - 1, (o, x, z) => mix(C(0x2a2444), C(0x3a3560), noise(x * .2, z * .2))); const na = cg.attributes.normal; for (let i = 0; i < na.count; i++) na.setXYZ(i, -na.getX(i), -na.getY(i), -na.getZ(i)); const ix = cg.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } cave.add(new THREE.Mesh(cg, mat));
  scene.add(cave);
}

// ---------- מים ולבה ----------
let water;
function buildWater(scene) {
  const ht = new THREE.DataTexture(new Float32Array(H), N, N, THREE.RedFormat, THREE.FloatType); ht.needsUpdate = true; W.htex = ht;
  const ct = new THREE.DataTexture(COL, N, N, THREE.RGBAFormat); ct.needsUpdate = true; W.ctex = ct;
  water = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.time, uH: { value: ht }, uSky: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uFar: { value: 400 }, uSun: { value: v3(0, 1, 0) }, uSunC: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT,uFar;uniform sampler2D uH;uniform vec3 uSky,uFog,uSun,uSunC;varying vec3 vW;
    float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
    float ht(vec2 w){vec2 q=clamp((w+${HALF.toFixed(1)})/${STEP.toFixed(4)},vec2(0.),vec2(${(N - 2).toFixed(1)}));if(abs(w.x)>${(HALF - 4).toFixed(1)}||abs(w.y)>${(HALF - 4).toFixed(1)})return -16.;ivec2 i=ivec2(q);vec2 f=fract(q);return mix(mix(texelFetch(uH,i,0).r,texelFetch(uH,i+ivec2(1,0),0).r,f.x),mix(texelFetch(uH,i+ivec2(0,1),0).r,texelFetch(uH,i+ivec2(1,1),0).r,f.x),f.y);}
    void main(){vec2 p=vW.xz;float w1=ns(p*.35+uT*.6)+ns(p*.8-uT*.8)*.5,wx=ns((p+vec2(.4,0))*.35+uT*.6)+ns((p+vec2(.4,0))*.8-uT*.8)*.5,wz=ns((p+vec2(0,.4))*.35+uT*.6)+ns((p+vec2(0,.4))*.8-uT*.8)*.5;
    vec3 n=normalize(vec3((w1-wx)*.55,1.,(w1-wz)*.55)),v=normalize(cameraPosition-vW);float fr=pow(1.-max(0.,dot(n,v)),4.),d=-ht(p);
    vec3 deep=vec3(.008,.15,.42),sh=vec3(.04,.62,.68);vec3 c=mix(sh,deep,smoothstep(.2,9.,d))*(.35+.65*length(uSunC));float ca=1.-abs(ns(p*.5+uT*.25+w1)*2.-1.);c+=vec3(.25,.5,.5)*pow(ca,9.)*.35*smoothstep(9.,1.,d)*(.2+.8*length(uSunC)*.6);c=mix(c,uSky,fr*.75);
    float foam=smoothstep(1.1,.1,d+sin(uT*1.3+w1*5.)*.3)*smoothstep(.55,.85,w1);c=mix(c,vec3(1.)*(.3+.6*length(uSunC)*.6),foam*.8);
    c+=uSunC*pow(max(0.,dot(reflect(-normalize(uSun),n),v)),140.)*1.6;float a=mix(.5,.93,smoothstep(0.,5.,d))+foam*.3;
    float L=length(cameraPosition-vW);c=mix(c,uFog,smoothstep(uFar*.35,uFar,L));gl_FragColor=vec4(c,min(1.,a+smoothstep(uFar*.5,uFar,L)));
    #include <tonemapping_fragment>\n#include <colorspace_fragment>
    }` })); water.renderOrder = 2; scene.add(water); W.waterMesh = water;
}
export const lavaMat = new THREE.ShaderMaterial({ uniforms: { uT: U.time }, vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `uniform float uT;varying vec3 vW;float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}void main(){vec2 p=vW.xz*.45;float a=ns(p+uT*.12+ns(p*1.7-uT*.1)*1.5),b=ns(p*2.6-uT*.2);float k=smoothstep(.3,.75,a*.7+b*.4);gl_FragColor=vec4(mix(vec3(1.9,.62,.09),vec3(.2,.03,.02),k),1.);
#include <tonemapping_fragment>\n#include <colorspace_fragment>
}` });
export function lavaDisc(x, y, z, r, scene) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28).rotateX(-Math.PI / 2), lavaMat); m.position.set(x, y, z); scene.add(m); return m; }

// ---------- שמיים ----------
let sky, sun, hemi, lamp;
const env = { top: new THREE.Color(0x2f7fd6), bot: new THREE.Color(0xbfe3f5), fog: new THREE.Color(0xbfe0ee), aur: 0, neb: 0, cave: 0, ash: 0 };
function buildSky(scene) {
  sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, defines: G.lite ? { OCT: 3 } : { OCT: 4 }, uniforms: { uTop: { value: new THREE.Color() }, uBot: { value: new THREE.Color() }, uSun: { value: v3(0, 1, 0) }, uNight: { value: 0 }, uAur: { value: 0 }, uNeb: { value: 0 }, uT: U.time, uCave: { value: 0 }, uAsh: { value: 0 } },
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
    fragmentShader: `uniform vec3 uTop,uBot,uSun;uniform float uNight,uAur,uNeb,uT,uCave,uAsh;varying vec3 vD;
    float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
    float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<OCT;i++){s+=a*ns(p);p=p*2.1+7.3;a*=.5;}return s;}
    void main(){vec3 d=normalize(vD);float h=max(d.y,0.);vec3 c=mix(uBot,uTop,pow(h,.55));float sd=max(0.,dot(d,normalize(uSun)));vec3 sc=mix(vec3(1.,.85,.6),vec3(.8,.88,1.),uNight);
    c+=sc*(pow(sd,900.)*6.+pow(sd,18.)*.22*(1.-uNight*.6));
    float st=max(uNight,uNeb*.9);if(st>.05&&d.y>-.05){vec2 q=d.xz/(d.y+.5)*70.;vec2 i=floor(q);float r=hs(i);vec2 f=fract(q)-.5;c+=st*step(.93,r)*smoothstep(.18,.0,length(f-(vec2(hs(i+3.),hs(i+7.))-.5)*.6))*(.6+.6*sin(uT*2.+r*90.))*smoothstep(0.,.25,d.y);}
    if(d.y>.02){vec2 q=d.xz/(d.y+.18);vec2 qq=q*1.15+uT*.008;float dn=fb(qq),d2=fb(qq+normalize(uSun.xz+.001)*.16);float cl=smoothstep(.47,.545,dn);float li=clamp((dn-d2)*3.6+.62-(dn-.5)*1.1,0.,1.);vec3 cc=mix(mix(uTop,uBot,.72)*.92,mix(vec3(1.06),sc,.18)*1.04,li)*mix(1.,.2,uNight);cc=mix(cc,vec3(.16,.09,.09),uAsh*.8);c=mix(c,cc,cl*smoothstep(.03,.17,d.y)*(.96-uNeb*.85));
      if(uNeb>0.){float n1=fb(q*1.3+3.),n2=fb(q*2.1-uT*.01);c+=uNeb*(vec3(.75,.2,.7)*pow(n1,3.)*2.4+vec3(.15,.45,.95)*pow(n2,4.)*2.6);}
      if(uAur>0.){float a=0.;for(int k=0;k<3;k++){float o=float(k)*.35;a+=smoothstep(.09,0.,abs(q.y*.35+.35+o*.5+sin(q.x*1.2+uT*.18+o*4.)*.22+ns(vec2(q.x*2.+uT*.1,o))*.2-.2));}c+=uAur*a*mix(vec3(.1,.9,.5),vec3(.4,.3,1.),h)*.38*(.6+.4*ns(vec2(q.x*9.,uT*.5)));}}
    c=mix(c,vec3(.02,.016,.045),uCave);gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>\n#include <colorspace_fragment>
    }` })); sky.renderOrder = 5; sky.frustumCulled = false; scene.add(sky);
  hemi = new THREE.HemisphereLight(0xffffff, 0x777777, 1.2); sun = new THREE.DirectionalLight(0xffffff, 2.6); sun.castShadow = G.quality !== 'low';
  const s = G.lite ? 1024 : 2048, b = G.lite ? 27 : 40; sun.shadow.mapSize.set(s, s); Object.assign(sun.shadow.camera, { left: -b, right: b, top: b, bottom: -b, near: 10, far: 260 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06;
  lamp = new THREE.PointLight(0xcfc0ff, 0, 34, 1.3); W.lamp = lamp; scene.add(hemi, sun, sun.target, lamp); scene.fog = new THREE.Fog(0xbfe0ee, 60, 420);
}
const _a = new THREE.Color(), _b = new THREE.Color();
export let night = 0;
export function stepEnv(dt, snap) {
  const p = G.player.pos, cave = inCave(p.x), rk = G.region, r = REGIONS[rk] || null, k = snap ? 1 : 1 - Math.exp(-dt * 1.2);
  const day = ((G.save?.clock || .3) % 1), el = Math.sin(day * TAU), nt = clamp(.5 - el * 1.9, 0, 1); night = lerp(night, nt, k);
  const base = REGIONS.academy, S = r || { sky: base.sky, fog: 0xb9dcea };
  env.top.lerp(_a.set(S.sky[0]), k); env.bot.lerp(_a.set(S.sky[1]), k); env.fog.lerp(_a.set(S.fog), k);
  for (const [n, v] of [['aur', rk === 'ice' ? 1 : 0], ['neb', rk === 'cosmic' ? 1 : 0], ['cave', cave ? 1 : 0], ['ash', rk === 'volcano' ? 1 : 0]]) env[n] = n === 'cave' ? v : lerp(env[n], v, k);
  const dk = G.darken || 0, u = sky.material.uniforms, nn = Math.max(night, dk);
  u.uTop.value.copy(env.top).lerp(_a.set(0x0a1238), nn * .85); u.uBot.value.copy(env.bot).lerp(_a.set(0x2c3a72), nn * .82);
  const warm = clamp(1 - Math.abs(el) * 3) * .5; u.uBot.value.lerp(_a.set(0xff9a62), warm * (1 - env.cave));
  const ang = day * TAU, sd = el > -.12 ? v3(Math.cos(ang) * .75, Math.max(.24, el), .42) : v3(-Math.cos(ang) * .6, .75, -.35); sd.normalize();
  u.uSun.value.copy(sd); W.sunDir = sd; u.uNight.value = nn; u.uAur.value = env.aur * (.25 + nn * .9); u.uNeb.value = env.neb; u.uCave.value = env.cave; u.uAsh.value = env.ash;
  const cx = env.cave; sun.intensity = lerp(lerp(3.3, .95, nn), 0.0, cx) * (1 - env.ash * .15); sun.color.set(0xffe9c4).lerp(_a.set(0xff9a5a), warm).lerp(_a.set(0x8fb0ff), nn);
  hemi.intensity = lerp(lerp(1.75, 1.15, nn), 1.9, cx) * (1 + env.ash * 1.7); hemi.color.copy(u.uTop.value).lerp(_a.set(0xffffff), .55); hemi.groundColor.copy(env.fog).multiplyScalar(.5).lerp(_a.set(0x6a5a9a), .35); if (cx) { hemi.color.set(0x8a7ad8); hemi.groundColor.set(0x3a3a70); }
  const f = G.scene.fog; f.color.copy(env.fog).lerp(u.uBot.value, .4).lerp(_a.set(0x1c2650), nn * .8); if (cx) f.color.set(0x15102e); const far = (cx ? 120 : rk === 'volcano' ? .7 * G.viewFar : rk === 'forest' ? .8 * G.viewFar : G.viewFar); f.far = snap ? far : damp(f.far, far, 1.5, dt); f.near = f.far * (cx ? .12 : .22);
  sun.position.copy(p).addScaledVector(sd, 120); sun.target.position.copy(p); 
  sky.position.copy(G.camera.position); { const f = G.flash; if (f && f.t < f.life) { f.t += dt; lamp.position.copy(f.p); lamp.color.set(f.c); lamp.intensity = f.i * Math.max(0, 1 - f.t / f.life); } else { lamp.position.set(p.x, p.y + 4.5, p.z); lamp.color.set(0xcfc0ff); lamp.intensity = cx ? 60 : nn * 14; } } U.glow.value = lerp(1, 1.7, Math.max(nn, cx));
  if (water) { water.visible = !cave; const w = water.material.uniforms; w.uSky.value.copy(u.uBot.value).lerp(u.uTop.value, .3); w.uFog.value.copy(f.color); w.uFar.value = f.far; w.uSun.value.copy(sd); w.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity / 2.9); }
  W.caveGroup.visible = cave; if (grass) { grass.visible = !cave; grass.material.uniforms.uP.value.set(p.x, p.z); }
  const cp = G.camera.position; for (const c of cullables) c.o.visible = Math.hypot(c.x - cp.x, c.z - cp.z) - c.r < f.far * Math.min(1.02, c.far || 1) && (c.x > 1500) === cave; stepLod(p);
}

// ---------- דשא ----------
let grass;
function buildGrass(scene) {
  const cnt = G.lite ? G.quality === 'low' ? 0 : 6500 : { low: 0, med: 15000, high: 32000 }[G.quality]; if (!cnt) return; const L = G.lite ? 42 : G.quality === 'high' ? 84 : 60;
  const g = new THREE.InstancedBufferGeometry(), p = [], ix = []; for (let b = 0; b < 3; b++) { const a = b * 2.1, dx = Math.cos(a) * .07, dz = Math.sin(a) * .07, lx = Math.sin(a) * .16, lz = Math.cos(a) * .16, k = p.length / 3; p.push(-dx + lx, 0, -dz + lz, dx + lx, 0, dz + lz, dx * .6 + lx * 1.5, .45, dz * .6 + lz * 1.5, -dx * .6 + lx * 1.5, .45, -dz * .6 + lz * 1.5, lx * 2.6, 1, lz * 2.6); ix.push(k, k + 1, k + 2, k, k + 2, k + 3, k + 3, k + 2, k + 4); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const o = new Float32Array(cnt * 3), R = rng(5); for (let i = 0; i < cnt; i++) { o[i * 3] = R() * L; o[i * 3 + 1] = R() * L; o[i * 3 + 2] = R(); } g.setAttribute('o', new THREE.InstancedBufferAttribute(o, 3)); g.instanceCount = cnt;
  grass = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: U.time, uH: { value: W.htex }, uC: { value: W.ctex }, uP: { value: new THREE.Vector2() }, uL: { value: L }, uSunK: { value: 1 }, fogColor: { value: null } },
    vertexShader: `attribute vec3 o;uniform float uT,uL;uniform sampler2D uH,uC;uniform vec2 uP;varying vec3 vC;varying float vY;
    float ht(vec2 q){ivec2 i=ivec2(q);vec2 f=fract(q);return mix(mix(texelFetch(uH,i,0).r,texelFetch(uH,i+ivec2(1,0),0).r,f.x),mix(texelFetch(uH,i+ivec2(0,1),0).r,texelFetch(uH,i+ivec2(1,1),0).r,f.x),f.y);}
    void main(){vec2 w=uP+mod(o.xy-uP+uL*.5,uL)-uL*.5;vec2 q=clamp((w+${HALF.toFixed(1)})/${STEP.toFixed(4)},vec2(1.),vec2(${(N - 3).toFixed(1)}));vec4 c=texelFetch(uC,ivec2(q+.5),0);float d=length(w-uP)/(uL*.5);
    float s=step(o.z,c.a)*(1.-smoothstep(.7,1.,d))*(.26+o.z*.42);vec3 p=position;float a=o.z*40.;p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz*1.9;p*=s;
    float wv=sin(uT*1.8+w.x*.25+w.y*.18)*.18+sin(uT*4.+w.x)*.05;p.xz+=wv*position.y*position.y*s;vec2 aw=w-uP;float l=length(aw);p.xz+=normalize(aw+.001)*smoothstep(1.5,.2,l)*position.y*.6;p.y*=1.-smoothstep(1.4,.2,l)*.5;
    vY=position.y;vec3 cg=pow(c.rgb,vec3(1.));vC=mix(cg*.74,cg*vec3(1.22,1.1,1.),position.y)*(.86+.24*fract(o.z*7.));float fw=fract(o.z*61.);if(fw>.972&&position.y>.4)vC=fw>.99?vec3(.62,.6,.5):fw>.981?vec3(.75,.5,.06):vec3(.66,.2,.4);gl_Position=projectionMatrix*viewMatrix*vec4(w.x+p.x,ht(q)+p.y-.03,w.y+p.z,1.);if(s<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: `uniform float uSunK;varying vec3 vC;varying float vY;void main(){gl_FragColor=vec4(vC*uSunK,1.);
    #include <tonemapping_fragment>\n#include <colorspace_fragment>
    }` })); grass.frustumCulled = false; scene.add(grass); W.grass = grass;
}
export const setGrassLight = () => { if (grass) grass.material.uniforms.uSunK.value = .28 + .28 * hemi.intensity + sun.intensity * .19; };

// ---------- צמחייה וסלעים ----------
const G_ = {
  oak: g => { g.lathe([[.62, 0], [.36, .35], [.27, 1.2], [.2, 3.6]], 0x5e3f28, { seg: 9, c2: 0x8a6238 }); for (const [a, y] of [[.3, 2.7], [2.4, 2.9], [4.4, 2.6]]) g.cyl(.07, .13, 1.7, 0x5e3f28, { p: [Math.cos(a) * .55, y + .3, Math.sin(a) * .55], r: [Math.sin(a) * .8, 0, -Math.cos(a) * .8], seg: 6 }); for (const [x, y, z, r, n] of [[0, 4.9, 0, 1.75, 15], [1.25, 4.05, .45, 1.2, 10], [-1.2, 4.15, -.3, 1.25, 10], [.2, 3.95, -1.25, 1.15, 9], [-.35, 4.2, 1.2, 1.1, 9]]) g.leaves(x, y, z, r, 0x2f8a2c, 0xa8e04a, n, { sway: .4 }); },
  birch: g => { g.lathe([[.3, 0], [.2, .35], [.17, 1.2], [.1, 4.6]], 0xe8e2d4, { seg: 9, c2: 0xfaf6ea }); for (const [x, y, z, r, n] of [[0, 5.1, 0, 1.3, 12], [.6, 4.1, .4, 1, 9], [-.6, 4.3, -.35, 1, 9]]) g.leaves(x, y, z, r, 0xe07a1a, 0xffd848, n, { sy: 1.15, sway: .4 }); },
  giant: g => { g.lathe([[2.7, 0], [1.75, .9], [1.3, 3], [1.05, 8], [.8, 13]], 0x5e3f28, { c2: 0x7a5232, seg: 14, k: 4 }); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .3; g.cone(.62, 3.6, 0x5e3f28, { p: [Math.cos(a) * 1.9, .7, Math.sin(a) * 1.9], r: [Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1], seg: 8 }); } for (const [x, y, z, r, n] of [[0, 15, 0, 4.2, 26], [3.4, 12.8, 1, 2.9, 17], [-3.2, 13.2, -1.2, 3, 17], [.4, 12.4, -3.4, 2.7, 15], [-.6, 12.6, 3.3, 2.7, 15]]) g.leaves(x, y, z, r, 0x176a34, 0x72cc48, n, { sway: .13, size: .92 }); for (const [y, a] of [[3, .5], [4.2, 5.9], [5.1, 1.2]]) g.sph(.3, 0x8affc0, { p: [Math.cos(a) * 1.25, y, Math.sin(a) * 1.25], glow: 1.1, s: [1, .4, 1], seg: 10 }); },
  pine: g => { g.lathe([[.42, 0], [.26, .35], [.2, 1.2], [.08, 5.6]], 0x5e3f28, { seg: 9, c2: 0x7a5232 }); for (let i = 0; i < 6; i++) { const r = 2.05 - i * .31; g.cone(r * .62, 1.35, 0x1f6a42, { p: [0, 1.95 + i * .86, 0], seg: 9, sway: .2, open: 1 }); g.fan(2.35 + i * .86, .05, r, -.95 + i * .03, 9 - (i >> 1), r * .5, 0x1c6a44, 0x5cc060, 1, { a: i * .7, sway: .2 }); } g.cone(.3, 1.1, 0x5cc060, { p: [0, 7.35, 0], seg: 7, sway: .2 }); },
  snowpine: g => { g.lathe([[.42, 0], [.26, .35], [.2, 1.2], [.08, 5.6]], 0x5e3f28, { seg: 9, c2: 0x7a5232 }); for (let i = 0; i < 6; i++) { const r = 2.05 - i * .31; g.cone(r * .62, 1.35, 0x5a98a8, { p: [0, 1.95 + i * .86, 0], seg: 9, sway: .2, open: 1 }); g.fan(2.35 + i * .86, .05, r, -.95 + i * .03, 9 - (i >> 1), r * .5, 0x4a9aa8, 0xeef9ff, 1, { a: i * .7, sway: .2 }); } g.cone(.3, 1.1, 0xf4fcff, { p: [0, 7.35, 0], seg: 7, sway: .2 }); },
  dead: g => { g.cyl(.12, .4, 4.4, 0x5a4440, { p: [0, 2.2, 0], seg: 6 }); g.cyl(.05, .14, 2, 0x5a4440, { p: [.7, 3.2, 0], r: [0, 0, -.9], seg: 5 }).cyl(.04, .12, 1.7, 0x5a4440, { p: [-.6, 3.7, .2], r: [.2, 0, .8], seg: 5 }); },
  palm: g => { for (let i = 0; i < 6; i++) g.cyl(.17 - i * .012, .23 - i * .012, .95, 0x9a7044, { p: [i * i * .042, .45 + i * .86, 0], r: [0, 0, -.085 * i], seg: 9 }); g.fan(5.15, .05, 2.7, -1.5, 9, .62, 0x2f8f3c, 0xa6e04c, 2, { x: 1.2, up: .75, seg: 3, sway: .4 }).fan(5.3, .05, 1.9, -.3, 6, .5, 0x2f8f3c, 0xc0ec5c, 2, { x: 1.2, up: .8, seg: 3, a: .4, sway: .4 }); g.sph(.17, 0x7a4e2c, { p: [1.35, 5, .2] }).sph(.17, 0x7a4e2c, { p: [1.05, 4.98, -.18] }).sph(.16, 0x7a4e2c, { p: [1.1, 4.95, .2] }); },
  cactus: g => { g.cap(.34, 2.2, 0x4c8a48, { p: [0, 1.4, 0], seg: 9 }).cap(.2, .7, 0x4c8a48, { p: [.75, 1.8, 0] }).cap(.18, .5, 0x4c8a48, { p: [.45, 1.4, 0], r: [0, 0, 1.57] }).cap(.18, .5, 0x4c8a48, { p: [-.65, 2.2, 0] }).cap(.16, .35, 0x4c8a48, { p: [-.4, 1.9, 0], r: [0, 0, 1.57] }).ico(.16, 0xff7aa8, { p: [0, 2.9, 0], glow: .3 }); },
  rock: g => g.ico(1, 0x82787c, { c2: 0xc8bcb0, d: 2, jitter: .2, s: [1.2, .8, 1], p: [0, .4, 0] }).ico(.5, 0x8a8078, { c2: 0xa89d90, d: 1, jitter: .2, p: [1.1, .2, .4] }),
  sandrock: g => g.ico(1.2, 0xc07e48, { c2: 0xf4c684, d: 2, jitter: .2, s: [1, 1.3, 1], p: [0, .8, 0] }).cyl(.7, 1, .5, 0xc99558, { p: [.1, 2.2, 0], seg: 7, flat: true }).ico(.6, 0xb8834e, { d: 1, jitter: .2, p: [1.2, .3, .3] }),
  icespike: g => g.cone(.7, 4, 0x6fbce8, { c2: 0xf2fcff, p: [0, 1.8, 0], seg: 5, flat: true, glow: .12 }).cone(.45, 2.4, 0x6fbce8, { c2: 0xf2fcff, p: [.8, 1, .2], r: [0, 0, -.3], seg: 5, flat: true, glow: .12 }).cone(.4, 2, 0x6fbce8, { c2: 0xf2fcff, p: [-.7, .8, -.2], r: [0, 0, .35], seg: 5, flat: true, glow: .12 }),
  basalt: g => { for (let i = 0; i < 6; i++) g.cyl(.42, .48, 1.4 + (i * 7 % 5) * .7, 0x4a3a42, { c2: 0x8a6a6c, p: [Math.cos(i * 2.2) * .8 * (i ? 1 : 0), .5 + (i * 7 % 5) * .35, Math.sin(i * 2.2) * .8 * (i ? 1 : 0)], seg: 6, flat: true }); g.ico(.2, 0xff5a1f, { p: [.5, .3, .9], glow: 2 }); },
  shroomA: g => { g.lathe([[.3, 0], [.2, .6], [.17, 1.6], [.24, 2]], 0xe8dcc8, { seg: 9 }).lathe([[0, 2.75], [.6, 2.6], [1.15, 2.1], [1.2, 1.9], [.2, 1.95]], 0x6a3ad0, { c2: 0x5fe0ff, seg: 12, glow: .6 }); g.lathe([[.14, 0], [.1, .5], [.12, .8]], 0xe8dcc8, { p: [.9, 0, .3], seg: 7 }).lathe([[0, 1.2], [.35, 1.05], [.5, .8], [.1, .78]], 0xd04aa0, { c2: 0xffa0e0, p: [.9, 0, .3], seg: 10, glow: .6 }); },
  bush: g => { g.leaves(0, .42, 0, .72, 0x2f8a30, 0xa4e04c, 9, { sway: .3 }).leaves(.62, .32, .2, .52, 0x2f8a30, 0xa4e04c, 7, { sway: .3 }); for (const [x, y, z] of [[.2, 1.02, .4], [-.3, .85, .55], [.75, .72, .55], [-.55, .6, -.1]]) g.sph(.085, 0xff4a6a, { p: [x, y, z], glow: .3, seg: 8, rows: 6 }); },
  flowers: g => { const cs = [0xff5f8f, 0xffd22f, 0xffffff, 0x8a7aff]; for (let i = 0; i < 8; i++) { const x = Math.cos(i * 2.4) * .28 * Math.sqrt(i), z = Math.sin(i * 2.4) * .28 * Math.sqrt(i), h = .42 + (i % 3) * .1; g.cyl(.014, .02, h, 0x4f9a3a, { p: [x, h / 2, z], seg: 3, sway: 1 }).add(new THREE.CircleGeometry(.13, 6), cs[(i * 3 >> 1) % 4], { p: [x, h, z], r: [-1.15, 0, i], sway: 1, glow: .16 }).sph(.045, 0xffc02a, { p: [x, h + .02, z + .01], seg: 5, rows: 4, sway: 1, glow: .2 }); } },
  crystal: g => g.cone(.45, 2.6, 0x5a3ad0, { c2: 0xc7a0ff, p: [0, 1.1, 0], seg: 6, flat: true, glow: .75 }).cone(.3, 1.6, 0x3a7ad0, { c2: 0x8fe8ff, p: [.6, .6, .1], r: [0, 0, -.45], seg: 6, flat: true, glow: .75 }).cone(.28, 1.4, 0xb03ad0, { c2: 0xffa0f0, p: [-.5, .5, .2], r: [.2, 0, .5], seg: 6, flat: true, glow: .75 }),
  column: g => g.cyl(.55, .6, .3, 0xcbbd9e, { p: [0, .15, 0], seg: 10 }).cyl(.42, .46, 3.2, 0xd8cbac, { p: [0, 1.8, 0], seg: 10, flat: true }).cyl(.6, .42, .4, 0xcbbd9e, { p: [.03, 3.55, 0], r: [.08, 0, .06], seg: 10 }),
  stal: g => g.cone(.6, 3, 0x5a4f80, { c2: 0x8a7cc0, p: [0, 1.4, 0], seg: 6, flat: true }).cone(.35, 1.7, 0x5a4f80, { c2: 0x8a7cc0, p: [.7, .8, .2], seg: 6, flat: true }),
  startree: g => { g.cyl(.1, .3, 3.4, 0x2e2358, { p: [0, 1.7, 0], seg: 6 }); for (let i = 0; i < 7; i++) { const a = i * 2.4; g.add(new THREE.OctahedronGeometry(.5 + (i % 3) * .16), 0x7a4ae0, { c2: 0x7fe8ff, p: [Math.cos(a) * (1.1 - i * .08), 3 + i * .28, Math.sin(a) * (1.1 - i * .08)], s: [.7, 1.5, .7], flat: true, glow: .8, sway: .3 }); } },
  debris: g => g.box(1.6, .5, 1, 0x7e7a72, { p: [0, .2, 0], r: [.2, .4, .15] }).box(.8, .8, .7, 0x918c82, { p: [.9, .3, .5], r: [.5, .1, .6] }).cyl(.05, .05, 2, 0x8a4a2a, { p: [-.3, .7, .2], r: [.4, 0, .7], seg: 5 }),
};
const SCAT = { // [סוג, כמות, רדיוס התנגשות, מינ׳ קנה מידה, מקס׳]
  mead: [['oak', 330, .45, .9, 1.6], ['birch', 130, .3, .9, 1.4], ['bush', 300, 0, .8, 1.5], ['flowers', 760, 0, .9, 1.6], ['rock', 130, .9, .6, 1.8]],
  academy: [['oak', 26, .45, 1, 1.5], ['flowers', 110, 0, 1, 1.5], ['bush', 34, 0, .8, 1.2]],
  forest: [['giant', 74, 1.5, .8, 1.35], ['pine', 190, .4, 1, 1.8], ['shroomA', 90, .25, .6, 1.8], ['bush', 90, 0, .8, 1.6], ['rock', 44, .9, .6, 1.6], ['column', 16, .5, .8, 1.1]],
  desert: [['cactus', 80, .4, .8, 1.5], ['sandrock', 74, 1.1, .7, 2.2], ['column', 34, .5, .8, 1.5], ['palm', 14, .25, .9, 1.4]],
  city: [['debris', 90, 0, .7, 1.6], ['dead', 40, .3, .8, 1.3]],
  ice: [['snowpine', 150, .4, .9, 1.9], ['icespike', 110, .7, .6, 1.9], ['rock', 30, .9, .6, 1.6]],
  caves: [['rock', 90, .9, .6, 2.4], ['pine', 80, .4, .8, 1.4], ['crystal', 22, .5, .6, 1.3]],
  volcano: [['basalt', 130, .9, .7, 1.9], ['dead', 74, .3, .8, 1.5]],
  cosmic: [['startree', 70, .3, .8, 1.7], ['crystal', 80, .5, .6, 1.7]],
};
const occupied = [], LEAFY = new Set(['oak', 'birch', 'giant', 'pine', 'snowpine', 'palm', 'bush', 'flowers']);
const free = (x, z, r) => !occupied.some(o => Math.hypot(o.x - x, o.z - z) < o.r + r);
export const flora = n => { const g = new Geo(); G_[n](g); return g; };
export const skyDome = () => { const m = sky.clone(); m.material = sky.material.clone(); m.material.uniforms.uT = U.time; m.position.set(0, 0, 0); return m; };
W.shades = []; const lodI = [], lodN = {}, NEARN = 220, zeroM = new THREE.Matrix4().makeScale(0, 0, 0); let lodX = 1e9, lodZ = 1e9;
function stepLod(p) {
  if (Math.hypot(p.x - lodX, p.z - lodZ) < 4) return; lodX = p.x; lodZ = p.z; const R = G.lite ? 32 : 62; for (const t in lodN) lodN[t].count = 0;
  for (const q of lodI) { const n = lodN[q.t], on = Math.abs(q.x - p.x) < R && Math.abs(q.z - p.z) < R && n.count < NEARN; if (on) n.setMatrixAt(n.count++, q.m); if (on !== q.on) { q.on = on; q.im.setMatrixAt(q.i, on ? zeroM : q.m); q.im.instanceMatrix.needsUpdate = true; } }
  for (const t in lodN) { const n = lodN[t]; n.visible = n.count > 0; n.instanceMatrix.needsUpdate = true; }
}
function scatter(scene) {
  const R = rng(1234), geos = {}, buckets = new Map(), D = new THREE.Object3D();
  const fars = {}; for (const k in G_) { const g = new Geo(); G_[k](g); geos[k] = g.build(); LOD.k = .5; const f = new Geo(); G_[k](f); fars[k] = f.build(); LOD.k = 1; }
  const put = (t, x, y, z, s, rot, tilt = 0) => { const k = t + '|' + Math.floor(x / 120) + '|' + Math.floor(z / 120); if (!buckets.has(k)) buckets.set(k, []); D.position.set(x, y, z); D.rotation.set(tilt, rot, 0); D.scale.setScalar(s); D.updateMatrix(); buckets.get(k).push(D.matrix.clone()); };
  for (const zone in SCAT) for (const [t, cnt, cr, s0, s1] of SCAT[zone]) {
    let made = 0; for (let i = 0; i < cnt * 14 && made < cnt; i++) {
      let x, z; if (zone === 'mead') { const a = R() * TAU, d = 95 + Math.sqrt(R()) * 470; x = Math.cos(a) * d; z = Math.sin(a) * d; if (RKEYS.some(k => regionW(k, x, z) > .25)) continue; } else { const r = REGIONS[zone], a = R() * TAU, d = Math.sqrt(R()) * r.r * 1.02; x = r.x + Math.cos(a) * d; z = r.z + Math.sin(a) * d; if (zone === 'academy' && Math.hypot(x, z) < 33) continue; }
      const h = terrainAt(x, z); if (h < 1.6) continue; if (Math.abs(terrainAt(x + 2, z) - h) + Math.abs(terrainAt(x, z + 2) - h) > 2.6) continue; if (roadD(x, z) < 4.5 + cr) continue; if (zone === 'volcano' && Math.hypot(x - VC.x, z - VC.z) < 60) continue;
      const s = s0 + R() * (s1 - s0); if (!free(x, z, cr * s + (cr ? 1.2 : 0))) continue;
      put(t, x, h - .12, z, s, R() * TAU); if (cr) { addCol({ x, z, r: cr * s, y0: h - 2, y1: h + (t === 'rock' ? 1.1 * s : t === 'debris' ? .6 : 7 * s), nocam: cr < .6 }); occupied.push({ x, z, r: cr * s }); } made++;
    }
  }
  // מערות
  for (let i = 0; i < 900; i++) { const x = W.cave.x + (R() - .5) * 330, z = (R() - .5) * 280, s = caveSdf(x, z); if (s > -1.6 || s < -9) continue; if (!free(x, z, 1.5)) continue; const t = R() < .5 ? 'crystal' : R() < .75 ? 'stal' : 'shroomA', k = .5 + R() * 1.1, h = terrainAt(x, z); if (s < -4.5 && R() < .6) continue; put(t, x, h - .1, z, k, R() * TAU); addCol({ x, z, r: .5 * k, y0: h - 1, y1: h + 2.5 * k, nocam: 1 }); occupied.push({ x, z, r: 2.4 }); }
  // כל תא מצויר בגרסה קלה; מה שקרוב לשחקן עובר לרשת מפורטת אחת לכל סוג, והיא היחידה שמטילה צל
  for (const [k, ms] of buckets) { const t = k.split('|')[0], lf = LEAFY.has(t), im = new THREE.InstancedMesh(fars[t], lf ? farMat2 : farMat, ms.length); ms.forEach((m, i) => { im.setMatrixAt(i, m); if (['oak', 'birch', 'giant', 'pine', 'snowpine', 'palm', 'dead', 'startree', 'cactus', 'column', 'rock', 'sandrock', 'basalt', 'icespike'].includes(t)) W.shades.push({ x: m.elements[12], y: m.elements[13], z: m.elements[14], s: m.elements[5], t }); lodI.push({ t, im, i, m, x: m.elements[12], z: m.elements[14], on: false }); }); im.receiveShadow = !G.lite; im.computeBoundingSphere(); scene.add(im); const b = im.boundingSphere; cullables.push({ o: im, x: b.center.x, z: b.center.z, r: b.radius, far: t === 'flowers' ? .35 : t === 'bush' ? .5 : .95 }); }
  for (const t of new Set(lodI.map(q => q.t))) { const lf = LEAFY.has(t), im = new THREE.InstancedMesh(geos[t], lf ? propMat2 : propMat, NEARN); if (lf) im.customDepthMaterial = leafDepth; im.castShadow = t !== 'flowers'; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; im.visible = false; scene.add(im); lodN[t] = im; }
}

// ---------- מבנים ----------
function place(scene, g, x, y, z, rot = 0, r = 40) { const m = mesh(g); m.position.set(x, y, z); m.rotation.y = rot; scene.add(m); cullables.push({ o: m, x, z, r, far: 1.3 }); return m; }
const CY = (g, bx, by, bz) => ({ // בנייה עם התנגשות
  box(w, h, d, c, x, y, z, rot = 0, o = {}) { g.box(w, h, d, c, { p: [x, y + h / 2, z], r: [0, rot, 0], ...o }); addCol({ x: bx + x, z: bz + z, hx: w / 2, hz: d / 2, rot, y0: by + y - 1, y1: by + y + h }); occupied.push({ x: bx + x, z: bz + z, r: Math.max(w, d) / 2 }); },
  cyl(r, h, c, x, y, z, o = {}) { g.cyl(o.rt ?? r, r, h, c, { p: [x, y + h / 2, z], seg: 14, ...o }); addCol({ x: bx + x, z: bz + z, r, y0: by + y - 1, y1: by + y + h }); occupied.push({ x: bx + x, z: bz + z, r }); },
});
function academy(scene) {
  const g = new Geo(), Y = 14, k = CY(g, 0, Y, 0), stone = 0xe6d6b8, st2 = 0xc2ab8a, roof = 0x2558c4, roof2 = 0x4f9cf4, gold = 0xffc83a;
  const tower = (x, z, r, h) => { k.cyl(r, h, stone, x, 0, z, { c2: 0xefe6d4 }); g.cyl(r * 1.25, r * 1.05, 1.2, st2, { p: [x, h + .4, z], seg: 14 }); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.box(.8, .9, .5, st2, { p: [x + Math.cos(a) * r * 1.15, h + 1.4, z + Math.sin(a) * r * 1.15], r: [0, -a + 1.57, 0] }); } g.cone(r * 1.3, r * 2.7, roof, { c2: roof2, p: [x, h + 1 + r * 1.35, z], seg: 14 }); g.ico(.35, gold, { p: [x, h + 1.3 + r * 2.8, z], glow: 1.2 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const a = i * TAU / 4 + .4; g.box(.6, 1.3, .12, 0xffe09a, { p: [x + Math.cos(a) * (r + .02), 4 + j * h * .27, z + Math.sin(a) * (r + .02)], r: [0, -a + 1.57, 0], glow: .55 }); } };
  // אולם ראשי
  k.box(30, 13, 15, stone, 0, 0, -45, 0, { c2: 0xf0e8d8 }); g.box(31.5, 1, 16.5, st2, { p: [0, 13.4, -45] });
  g.add(new THREE.CylinderGeometry(9.6, 9.6, 31, 3, 1), roof, { c2: roof2, r: [0, 0, Math.PI / 2], p: [0, 18.3, -45], s: [1, 1, .95], flat: true });
  for (let i = 0; i < 7; i++) if (i !== 3) { const x = -12.6 + i * 4.2; g.box(1.5, 5, .3, 0xffdf9a, { p: [x, 6.2, -37.4], glow: .55 }).cyl(.75, .75, .3, 0xffdf9a, { p: [x, 8.7, -37.4], r: [Math.PI / 2, 0, 0], glow: .55 }); }
  g.box(5, 7, .5, 0x5a3422, { p: [0, 3.5, -37.3] }).cyl(2.5, 2.5, .5, 0x5a3422, { p: [0, 7, -37.3], r: [Math.PI / 2, 0, 0], seg: 20 }).tor(2.8, .28, gold, { p: [0, 7, -37.1], arc: Math.PI, glow: .3 });
  for (let i = 0; i < 4; i++) k.cyl(.7, 9.5, 0xf4ecdc, -7.5 + i * 5, 0, -33.4); g.box(19, 1.4, 5.4, st2, { p: [0, 10.2, -35] });
  for (let i = 0; i < 3; i++) k.box(18 - i * 2, .4, 2, st2, 0, i * .4, -30.4 - i * .9);
  tower(-19, -45, 4.4, 21); tower(19, -45, 4.4, 21); tower(0, -58, 5.6, 32);
  // חומה ושערים
  const RW = 90; for (let i = 0; i < 40; i++) { const a = (i + .5) / 40 * TAU, x = Math.cos(a) * RW, z = Math.sin(a) * RW, gap = roadsNear(x, z, 9); if (gap) continue; k.box(14.3, 5, 1.6, st2, x, 0, z, -a + Math.PI / 2, { c2: stone }); for (const o of [-5, -1.7, 1.7, 5]) g.box(1.7, 1, 1.7, st2, { p: [x - Math.sin(a) * o, 5.5, z + Math.cos(a) * o], r: [0, -a + Math.PI / 2, 0] }); }
  for (const r of roads) { let q = r[0]; for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i], da = Math.hypot(...a), db = Math.hypot(...b); if (da <= RW && db >= RW) { const t = (RW - da) / (db - da); q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; break; } } const a = Math.atan2(q[1], q[0]); for (const s of [-1, 1]) { const x = Math.cos(a) * RW - Math.sin(a) * 7.5 * s, z = Math.sin(a) * RW + Math.cos(a) * 7.5 * s; tower(x, z, 2.4, 9); } }
  // רחבת המזבח
  k.cyl(7, .4, 0xe8dcc4, 0, 0, 2, { seg: 40 }); k.cyl(4.6, .8, st2, 0, 0, 2, { seg: 40 }); g.tor(5.8, .12, gold, { p: [0, .45, 2], r: [Math.PI / 2, 0, 0], glow: .8, seg: 48 });
  // מזרקות
  for (const x of [-24, 24]) { g.cyl(4, 4.3, 1, st2, { p: [x, .5, -8], seg: 20 }).cyl(3.6, 3.6, .1, 0x58c8f0, { p: [x, 1.02, -8], seg: 20, glow: .25 }).cyl(.4, .6, 2.6, stone, { p: [x, 1.7, -8] }).cyl(1.5, .5, .4, stone, { p: [x, 3, -8], seg: 16 }).sph(.45, 0x8fe0ff, { p: [x, 3.5, -8], glow: .8 }); addCol({ x, z: -8, r: 4.3, y0: Y - 1, y1: Y + 1.05 }); occupied.push({ x, z: -8, r: 5 }); }
  // דוכן, זירה, פנסים
  k.box(5, 1.1, 1.4, 0x8a5a34, -34, 0, 23.4); for (const x of [-36.6, -31.4]) g.cyl(.12, .12, 4, 0x8a5a34, { p: [x, 2, 23.4], seg: 6 }).cyl(.12, .12, 4, 0x8a5a34, { p: [x, 2, 18], seg: 6 }); for (let i = 0; i < 6; i++) g.box(.95, .12, 6.6, i % 2 ? 0xf2e6d0 : 0x2f8a7a, { p: [-36.4 + i * .95, 4.1, 20.7], r: [.12, 0, 0] }); for (let i = 0; i < 5; i++) g.ico(.22, [0xff5a6a, 0x5fb4ff, 0x9dff7a, 0xffd23f, 0xc77dff][i], { p: [-35.7 + i * .85, 1.35, 23.4], glow: .8 });
  const A = W.poi.academy.arena; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; k.cyl(.6, 2.6 + (i % 2) * 1.6, st2, A.x + Math.cos(a) * 22, 0, A.z + Math.sin(a) * 22, { seg: 7 }); if (i % 2) g.ico(.4, 0xffb84a, { p: [A.x + Math.cos(a) * 22, 4.7, A.z + Math.sin(a) * 22], glow: 1.4 }); }
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + .2, x = Math.cos(a) * 36.5, z = Math.sin(a) * 36.5; if (z < -26 || roadsNear(x, z, 4)) continue; g.cyl(.09, .13, 3.4, 0x3a3040, { p: [x, 1.7, z], seg: 6 }).ico(.34, 0xffd98a, { p: [x, 3.6, z], glow: 1.5 }); addCol({ x, z, r: .2, y0: Y, y1: Y + 3.4, nocam: 1 }); occupied.push({ x, z, r: 1 }); }
  // דגלים בצבעי הכוחות
  const pc = [0xff5a1f, 0x7fdcff, 0xffe64a, 0x2f8dff, 0xc98a4b, 0x8ff0c8, 0x8a4dff, 0xfff0a0, 0x5fd84a, 0xc264ff]; pc.forEach((c, i) => { const a = i / 10 * TAU, x = Math.cos(a) * 14, z = 2 + Math.sin(a) * 14; g.cyl(.6, .8, .5, st2, { p: [x, .25, z], seg: 8 }).cyl(.07, .09, 5, 0x5a4a50, { p: [x, 2.7, z], seg: 6 }).box(1.1, 2.4, .06, c, { p: [x + .62, 3.8, z], sway: 1.2, glow: .12 }).ico(.24, c, { p: [x, 5.3, z], glow: 1.3 }); addCol({ x, z, r: .5, y0: Y, y1: Y + 4, nocam: 1 }); occupied.push({ x, z, r: 1.5 }); });
  place(scene, g, 0, Y, 0, 0, 100);
}
const roadsNear = (x, z, d) => roadD(x, z) < d;
function landmarks(scene) {
  const at = (x, z) => terrainAt(x, z);
  { // יער: גזע עתיק וקשתות
    const p = W.poi.forest, y = at(p.secret.x, p.secret.z), g = new Geo(), k = CY(g, p.secret.x, y, p.secret.z); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .35; if (i === 0) continue; k.cyl(1.1, 5 + i % 3 * 1.5, 0x4a3828, Math.cos(a) * 5, 0, Math.sin(a) * 5, { rt: .8, seg: 7, flat: true }); } for (let i = 0; i < 6; i++) g.ico(.18, 0x8affc0, { p: [Math.cos(i) * 4, 1 + i * .5, Math.sin(i) * 4], glow: 2 }); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; g.leaves(Math.cos(a) * 3.4, 9.2, Math.sin(a) * 3.4, 2.9, 0x176a34, 0x72cc48, 15, { sy: .7 }); } place(scene, g, p.secret.x, y, p.secret.z, 0, 10);
    ringStones(scene, p.arena, 0x5a5a48, 0x8ad04a);
  }
  { // מדבר: פירמידות
    const pyr = (x, z, s) => { const y = at(x, z), g = new Geo(), k = CY(g, x, y, z), n = 9; for (let i = 0; i < n; i++) k.box(s * (1 - i / n), s * .075, s * (1 - i / n), i % 2 ? 0xe2b878 : 0xd6a765, 0, i * s * .075, 0); g.cone(s * .1, s * .1, 0xffd060, { p: [0, n * s * .075 + s * .045, 0], r: [0, Math.PI / 4, 0], seg: 4, flat: true, glow: 1 }); g.box(s * .16, s * .15, 1, 0x3a2a1a, { p: [0, s * .075, s / 2] }); place(scene, g, x, y, z, 0, s); };
    pyr(400, 40, 52); pyr(340, 150, 26); ringStones(scene, W.poi.desert.arena, 0xc99a5a, 0xffc050);
  }
  { // קרח: ארמון
    const x = -20, z = -430, y = at(x, z), g = new Geo(), k = CY(g, x, y, z), I = 0x8fd0f2, J = 0xe6f7ff; k.box(30, 10, 14, I, 0, 0, -8, 0, { c2: J }); const tw = (a, b, r, h) => { k.cyl(r, h, I, a, 0, b, { rt: r * .75, seg: 7, flat: true, c2: J, glow: .06 }); g.cone(r * 1.15, h * .65, 0x6fb8ee, { c2: 0xffffff, p: [a, h * 1.3, b], seg: 7, flat: true, glow: .2 }); }; tw(-16, -8, 3.6, 17); tw(16, -8, 3.6, 17); tw(0, -14, 5, 28); tw(-9, 0, 2.4, 13); tw(9, 0, 2.4, 13); tw(-24, 4, 2, 8); tw(24, 4, 2, 8); g.box(5, 7, .6, 0x2a5a9a, { p: [0, 3.5, -.8], glow: .4 }); for (let i = 0; i < 6; i++) g.box(1, 3, .3, 0xbff4ff, { p: [-12.5 + i * 5, 5.5, -.8], glow: 1 }); place(scene, g, x, y, z, 0, 40);
    const a = W.poi.ice.arena; const ice = new THREE.Mesh(new THREE.CircleGeometry(a.r, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xa8e4ff, roughness: .12, metalness: .25, transparent: true, opacity: .75 })); ice.position.set(a.x, at(a.x, a.z) + .06, a.z); ice.receiveShadow = true; scene.add(ice); ringStones(scene, a, 0x9fd6f5, 0xbff4ff);
  }
  { // הר געש: לוע ובריכות לבה
    lavaDisc(VC.x, 71, VC.z, 30, scene); ringStones(scene, W.poi.volcano.arena, 0x3a2c2e, 0xff5a1f); const hz = W.poi.volcano.hazards; for (const h of hz) { const y = at(h.x, h.z); let m = y; for (let i = 0; i < 12; i++) m = Math.max(m, at(h.x + Math.cos(i) * 5, h.z + Math.sin(i) * 5)); lavaDisc(h.x, y + .3, h.z, 5, scene); h.lava = 1; }
  }
  { // עיר
    const r = REGIONS.city, R = rng(42), g = [new Geo(), new Geo(), new Geo(), new Geo()]; const y = 9; let n = 0;
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const x = r.x + i * 30 + (R() - .5) * 5, z = r.z + j * 30 + (R() - .5) * 5, w = 11 + R() * 7, d = 11 + R() * 7; if (Math.hypot(x - r.x, z - r.z) > r.r * .86) continue; const p = W.poi.city, all = [p.way, p.npc, p.puzzle, p.secret, ...p.camps, ...p.chests, ...p.items, ...p.hazards]; const RR = Math.hypot(w, d) / 2; if (all.some(q => Math.hypot(q.x - x, q.z - z) < RR + 3) || Math.hypot(p.arena.x - x, p.arena.z - z) < RR + p.arena.r + 2 || roadD(x, z) < RR + 1) continue; const b = g[(i > 0 ? 1 : 0) + (j > 0 ? 2 : 0)], k = CY(b, r.x, 0, r.z), gy = at(x, z) - .8, h = 9 + R() * R() * 34, c = [0xb8a890, 0x8fa4b4, 0xc48a66, 0xa89a94][R() * 4 | 0], lx = x - r.x, lz = z - r.z; k.box(w, h, d, c, lx, gy, lz, 0, { c2: 0xb8b2a6 }); if (R() < .6) k.box(w * .55, h * .3, d * .6, c, lx + (R() - .5) * 4, gy + h, lz + (R() - .5) * 4); else b.box(w * .5, 2, d * .4, 0x5a5550, { p: [lx, gy + h, lz], r: [.2, .3, .25] }); for (let f = 0; f < h / 3.4 - 1; f++) for (let s = 0; s < 4; s++) for (let q = 0; q < 3; q++) { if (R() < .2) continue; const lit = R() < .1, o = (q - 1) * (s % 2 ? d : w) * .3, wx = s === 0 ? o : s === 2 ? o : s === 1 ? w / 2 : -w / 2, wz = s === 1 || s === 3 ? o : s === 0 ? d / 2 : -d / 2; b.box(s % 2 ? .15 : 1.7, 1.8, s % 2 ? 1.7 : .15, lit ? 0xffd98a : 0x2c3a48, { p: [lx + wx, gy + 2.8 + f * 3.4, lz + wz], glow: lit ? 1.1 : 0 }); } if (R() < .5) b.leaves(lx + w / 2, gy + h * .6, lz + (R() - .5) * d, 1.7, 0x2f7a30, 0x92cc48, 9).box(.4, h * .5, .9, 0x4a7a3a, { p: [lx + w / 2 + .1, gy + h * .35, lz] }); n++; }
    g.forEach((b, i) => b.p.length && place(scene, b, r.x, 0, r.z, 0, r.r)); ringStones(scene, W.poi.city.arena, 0x5a6068, 0x62e0ff);
  }
  { // פתח המערות
    const q = W.poi.caves.gate, y = at(q.x, q.z), g = new Geo(), rot = Math.atan2(-318 - q.x, -232 - q.z), c = Math.cos(rot), s = Math.sin(rot); g.ico(7, 0x5d6a66, { c2: 0x8a948c, d: 1, jitter: .2, p: [0, 2, -6], s: [1.6, 1.2, 1] }); for (const x of [-4.2, 4.2]) g.ico(2, 0x5d6a66, { c2: 0x8a948c, d: 1, jitter: .25, p: [x, 2, 0], s: [.8, 1.9, 1] }); g.ico(2.4, 0x5d6a66, { c2: 0x8a948c, d: 1, jitter: .2, p: [0, 6.4, 0], s: [2.4, .8, 1] }).add(new THREE.CircleGeometry(3.4, 20), 0x120c24, { p: [0, 2.6, .9] }).tor(3.3, .14, 0xb48aff, { p: [0, 2.7, 1], glow: 1.4 }); for (const x of [-5.4, 5.6]) g.cone(.5, 2.6, 0x5a3ad0, { c2: 0xc7a0ff, p: [x, 1, 2], seg: 6, flat: true, glow: .9 }); place(scene, g, q.x, y, q.z, rot, 14); addCol({ x: q.x - s * 6, z: q.z - c * 6, r: 6, y0: y - 5, y1: y + 9 }); for (const o of [-4.6, 4.6]) addCol({ x: q.x + c * o, z: q.z - s * o, r: 1.8, y0: y - 2, y1: y + 6 }); q.rot = rot; occupied.push({ x: q.x, z: q.z, r: 13 });
    const e = new Geo(); e.tor(3.3, .2, 0xffe0a0, { p: [0, 2.7, 0], glow: 1.6 }).add(new THREE.CircleGeometry(3.2, 20), 0xfff4d0, { p: [0, 2.7, 0], glow: 1.4 }); const ex = W.cave.x - 133; const m = place(scene, e, ex, terrainAt(ex + 3, 0) - .4, 0, Math.PI / 2, 8); W.poi.caves.exit = { x: ex + 1.5, z: 0 };
  }
  { // אי קוסמי: טבעת, סלעים מרחפים, גשר
    const r = REGIONS.cosmic, a = W.poi.cosmic.arena, y = at(a.x, a.z), g = new Geo(); g.tor(16, .5, 0x6a4ad0, { c2: 0xff9af0, r: [.5, 0, 0], glow: 1, seg: 60 }).tor(20, .3, 0x4ab0ff, { r: [1.2, .5, 0], glow: 1.2, seg: 60 }).add(new THREE.OctahedronGeometry(3), 0xff5fd2, { c2: 0x8fe8ff, s: [1, 1.8, 1], flat: true, glow: 1.4 }); const orb = mesh(g, propMat, false); orb.position.set(a.x, y + 34, a.z); scene.add(orb); W.orb = orb; cullables.push({ o: orb, x: a.x, z: a.z, r: 60, far: 1.5 }); ringStones(scene, a, 0x4a3a8a, 0xc264ff);
    const R = rng(9), f = new Geo(); for (let i = 0; i < 26; i++) { const an = R() * TAU, d = 60 + R() * 80, s = 1.5 + R() * 4, yy = 14 + R() * 26; f.ico(s, 0x3a2a6a, { c2: 0x9a7ae0, d: 1, jitter: .2, p: [Math.cos(an) * d, yy, Math.sin(an) * d], s: [1, 1.4, 1] }); if (i % 3 === 0) f.cone(s * .3, s, 0x6fe8ff, { p: [Math.cos(an) * d, yy + s * 1.5, Math.sin(an) * d], seg: 5, glow: 1, flat: true }); } place(scene, f, r.x, 18, r.z, 0, 150);
    // גשר אבני אור
    const s = W.shore, e = W.poi.cosmic.way, L = Math.hypot(e.x - s.x, e.z - s.z), y0 = at(s.x, s.z), y1 = at(e.x, e.z), n = Math.ceil(L / 5.2), b = new Geo(); W.bridge = []; for (let i = 1; i < n; i++) { const t = i / n, x = lerp(s.x, e.x, t) + Math.sin(i * 1.7) * 1.4, z = lerp(s.z, e.z, t) + Math.cos(i * 1.7) * 1.4, h = lerp(y0, y1, smooth(.05, .85, t)) + .5; if (h < at(x, z) + .3) continue; b.cyl(2, 1.1, .7, 0x4a3a9a, { c2: 0xb090ff, p: [x - s.x, h - .35, z - s.z], seg: 7, flat: true }).tor(1.8, .07, 0x8fe8ff, { p: [x - s.x, h + .03, z - s.z], r: [Math.PI / 2, 0, 0], glow: 2 }); addCol({ x, z, r: 2, y0: h - .7, y1: h, nocam: 1 }); W.bridge.push({ x, z, y: h }); } place(scene, b, s.x, 0, s.z, 0, L);
  }
  ringStones(scene, W.poi.caves.arena, 0x4a3f78, 0xb46bff, 14);
}
function ringStones(scene, a, c, gl, n = 18) { const y = terrainAt(a.x, a.z), g = new Geo(), R = rng(a.x * 7 | 0); for (let i = 0; i < n; i++) { const an = i / n * TAU + .1, x = Math.cos(an) * (a.r + 2), z = Math.sin(an) * (a.r + 2), h = 2 + R() * 3; if (inCave(a.x) && caveSdf(a.x + x, a.z + z) > -2) continue; if (i % Math.round(n / 3) === 0) continue; const gy = terrainAt(a.x + x, a.z + z) - y; g.box(1.6, h, 1, c, { p: [x, gy + h / 2 - .3, z], r: [(R() - .5) * .2, -an, (R() - .5) * .2], jitter: .05 }).box(.12, h * .5, .5, gl, { p: [x - Math.cos(an) * .82, gy + h * .5, z - Math.sin(an) * .82], r: [0, -an, 0], glow: 1.3 }); addCol({ x: a.x + x, z: a.z + z, r: .9, y0: y - 3, y1: y + gy + h }); occupied.push({ x: a.x + x, z: a.z + z, r: 1.5 }); } place(scene, g, a.x, y, a.z, 0, a.r + 5); }

export function buildWorld(scene, prog) {
  return (async () => {
    const tick = (t, m) => { prog(t, m); return new Promise(r => setTimeout(r, 16)); };
    await tick(.1, 'מפזרים אגדות על המפה'); layout();
    await tick(.18, 'מרימים הרים'); buildHeights();
    await tick(.45, 'מותחים את האדמה'); buildTerrain(scene);
    await tick(.6, 'ממלאים את הים'); buildWater(scene); buildSky(scene);
    for (const k of RKEYS) { const p = W.poi[k]; for (const q of [p.way, p.npc, p.puzzle, p.secret, p.arena, ...p.camps, ...p.chests, ...p.items, ...p.hazards, p.head, p.trainer, p.merchant, p.altar, p.gate, p.spawn, ...(p.dummies || [])]) if (q) occupied.push({ x: q.x, z: q.z, r: q === p.arena ? q.r + 3 : q === p.puzzle ? 11 : q === p.way || q === p.gate ? 5 : p.camps.includes(q) ? 5 : 2.5 }); }
    await tick(.68, 'בונים את האקדמיה'); academy(scene);
    await tick(.76, 'מקימים ארמונות והריסות'); landmarks(scene);
    await tick(.86, 'שותלים יערות'); scatter(scene); buildGrass(scene);
    for (const k of RKEYS) { const p = W.poi[k]; for (const q of Object.values(p).flat()) if (q && q.x !== undefined) q.y = groundAt(q.x, q.z, terrainAt(q.x, q.z) + 3); }
  })();
}
export function mapCanvas(size = 512) { // מפה מצוירת מתוך הקרקע
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), im = x.createImageData(size, size);
  const g = v => Math.pow(v / 255, 1 / 2.2) * 255;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const a = Math.min(N - 2, i / size * N | 0), b = Math.min(N - 2, j / size * N | 0), o = b * N + a, h = H[o], k = (j * size + i) * 4, s = clamp(1 + (H[o + 1] - h + H[o + N] - h) * -.13, .55, 1.35); if (h < 0) { const d = clamp(-h / 12); im.data[k] = lerp(96, 30, d); im.data[k + 1] = lerp(178, 82, d); im.data[k + 2] = lerp(196, 128, d); } else { im.data[k] = Math.min(255, g(COL[o * 4]) * s); im.data[k + 1] = Math.min(255, g(COL[o * 4 + 1]) * s); im.data[k + 2] = Math.min(255, g(COL[o * 4 + 2]) * s); } im.data[k + 3] = 255; }
  x.putImageData(im, 0, 0); return c;
}
export function caveMap(size = 512) { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), im = x.createImageData(size, size); for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const s = caveSdf(W.cave.x + (i / size - .5) * 340, (j / size - .5) * 340), k = (j * size + i) * 4, d = s < 0; im.data[k] = d ? 116 : 34; im.data[k + 1] = d ? 100 : 26; im.data[k + 2] = d ? 172 : 58; im.data[k + 3] = 255; if (Math.abs(s) < 1.5) { im.data[k] = 190; im.data[k + 1] = 160; im.data[k + 2] = 255; } } x.putImageData(im, 0, 0); return c; }
export { occupied };
export const allCols = () => new Set([...grid.values()].flat());
