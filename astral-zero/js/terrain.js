// Height field, regions, hidden zones (caves / sky island) and collision queries.
import { clamp, lerp, smooth, fbm, noise, dist2 } from './util.js';

export const SIZE = 1400, CELL = 4, N = SIZE / CELL + 1, HALF = SIZE / 2;
export const LAKE = { x: -170, z: 225, r: 74, y: 3.2 };

export const REGIONS = {
  crater: { name: 'המכתש הדומם', sub: 'המקום שבו הכול נשבר', x: 0, z: 400, r: 70 },
  meadow: { name: 'מישורי הרוח', sub: 'הדרך אל העיר', x: 0, z: 0, r: 0 },
  city: { name: 'אָסְטֶרָה', sub: 'העיר המרכזית · אקדמיית האסטרל', x: 0, z: 0, r: 135 },
  forest: { name: 'יער הלחישות', sub: 'העצים זוכרים את מה שנשכח', x: -400, z: 40, r: 215 },
  desert: { name: 'מדבר סֶחָארָה', sub: 'מקדשים מלפני הזמן', x: 410, z: 10, r: 230 },
  kingdom: { name: 'ממלכת אַלְדְּרֶן', sub: 'הכתר נותר. האנשים לא.', x: 0, z: -430, r: 200 },
};
// [x, z, radius, height]
export const FLATS = [
  [0, 0, 128, 8], [-480, 60, 42, 14], [500, 30, 46, 10], [0, -455, 92, 42], [330, -110, 24, 12], [370, 170, 24, 12], [500, -140, 24, 12],
  [0, 405, 20, 5], [-300, -60, 14, 13], [-350, 170, 14, 13], [-430, -70, 14, 14], [255, 330, 16, 12], [-560, -60, 14, 16], [560, 150, 16, 14], [200, -400, 16, 34], [-330, 330, 22, 12],
];
export const ROADS = [
  [[0, 385], [12, 320], [-8, 250], [0, 190], [0, 120]],
  [[-120, 0], [-210, 24], [-300, 20], [-380, 60], [-480, 60]],
  [[120, 0], [220, -10], [320, 20], [410, 10], [500, 30]],
  [[0, -120], [-16, -210], [10, -290], [0, -370]],
];
function roadDist(x, z) {
  let m = 1e9;
  for (const r of ROADS) for (let i = 0; i < r.length - 1; i++) {
    const [ax, az] = r[i], [bx, bz] = r[i + 1], dx = bx - ax, dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return m;
}
export const regionWeight = (id, x, z) => { const R = REGIONS[id]; return 1 - smooth(R.r * .72, R.r * 1.18, dist2(x, z, R.x, R.z)); };

function rawHeight(x, z) {
  let h = 9 + fbm(x * .0065, z * .0065) * 14 + fbm(x * .03, z * .03, 2) * 1.6;
  const f = regionWeight('forest', x, z), d = regionWeight('desert', x, z), k = regionWeight('kingdom', x, z);
  if (f) h = lerp(h, 14 + fbm(x * .013 + 9, z * .013, 4) * 16, f);
  if (d) h = lerp(h, 9 + Math.pow(1 - Math.abs(Math.sin(x * .021 + z * .012 + fbm(x * .008, z * .008, 2) * 3)), 2) * 11 + fbm(x * .01, z * .01, 2) * 5, d);
  if (k) h = lerp(h, 40 + fbm(x * .012, z * .012, 4) * 12, k);
  const c = dist2(x, z, 0, 405); // impact crater
  if (c < 90) { const gate = smooth(9, 24, Math.hypot(x, Math.max(0, z - 392))) ; h += 15 * Math.exp(-(((c - 42) / 13) ** 2)) * (z < 405 ? smooth(8, 22, Math.abs(x)) : 1) * (gate * .3 + .7); }
  const e = Math.max(Math.abs(x), Math.abs(z)); // rim mountains
  h += smooth(570, 700, e + fbm(x * .02, z * .02, 2) * 40) * (120 + fbm(x * .018, z * .018) * 120);
  for (const [fx, fz, r, fh] of FLATS) { const q = dist2(x, z, fx, fz); if (q < r * 1.7) h = lerp(h, fh, 1 - smooth(r, r * 1.6, q)); }
  const l = dist2(x, z, LAKE.x, LAKE.z) + fbm(x * .03, z * .03, 2) * 14;
  if (l < LAKE.r * 1.8) h = lerp(h, -7, 1 - smooth(LAKE.r * .35, LAKE.r * 1.25, l));
  return h;
}

export const H = new Float32Array(N * N);
export const ROAD = new Float32Array(N * N);
export function buildHeights() {
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * CELL - HALF, z = j * CELL - HALF;
    H[j * N + i] = rawHeight(x, z); ROAD[j * N + i] = roadDist(x, z);
  }
}
export function terrainHeight(x, z) { // matches the mesh triangulation exactly
  const gx = clamp((x + HALF) / CELL, 0, N - 1.001), gz = clamp((z + HALF) / CELL, 0, N - 1.001);
  const i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, a = H[j * N + i], b = H[j * N + i + 1], c = H[(j + 1) * N + i], d = H[(j + 1) * N + i + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}

/* ---------- hidden zones, laid out far to the east of the overworld ---------- */
// Every zone is a union of capsules [x1,z1,x2,z2,r]; outside of it the floor rises (cave) or drops away (island).
const CAVE = [[0, 0, 0, 0, 13], [0, 0, 6, -34, 6], [6, -34, 4, -52, 13], [4, -52, 38, -66, 5], [38, -66, 42, -70, 11], [4, -52, -8, -92, 6], [-8, -92, 0, -122, 7], [0, -126, 0, -134, 30]];
export const ZONES = {
  cave1: { x: 3000, name: 'מערת הפטרת', sub: 'משהו טווה בחושך', shape: CAVE, cave: 1, floor: [.12, .16, .2], rock: [.16, .2, .3], glow: 0x4dffd2, fog: 0x0a2230, boss: 'brood', lv: 7 },
  cave2: { x: 3500, name: 'כספת החולות', sub: 'האוצר שהמדבר בלע', shape: CAVE, cave: 1, floor: [.42, .27, .13], rock: [.4, .22, .12], glow: 0xffb13b, fog: 0x2b1608, boss: 'scarabking', lv: 12 },
  cave3: { x: 4000, name: 'לב הקרח', sub: 'קפוא מאז ליל האפס', shape: CAVE, cave: 1, floor: [.35, .48, .62], rock: [.22, .34, .55], glow: 0x8fd8ff, fog: 0x14284a, boss: 'titan', lv: 16 },
  garden: { x: 4500, name: 'הגן שמחוץ לזמן', sub: 'מקום שאינו על שום מפה', shape: [[0, 0, 0, 0, 30], [0, -22, 0, -46, 9], [0, -72, 0, -72, 34]], floor: [.3, .52, .42], rock: [.5, .42, .6], glow: 0xffb7dc, fog: 0x6a5aa8, boss: 'echo', lv: 20 },
  zero: { x: 5200, name: 'נקודת האפס', sub: 'כאן זה התחיל', shape: [[0, 40, 0, 40, 14], [0, 30, 0, -10, 6], [0, -50, 0, -50, 46]], floor: [.2, .2, .28], rock: [.1, .1, .16], glow: 0xffffff, fog: 0x120f2a, boss: 'zero', lv: 22 },
};
export const zoneOf = x => { if (x < 2000) return null; let b = null, m = 1e9; for (const k in ZONES) { const d = Math.abs(ZONES[k].x - x); if (d < m) { m = d; b = k; } } return b; };
export function shapeDist(shape, x, z) { // signed distance; also returns nearest axis point for push-back
  let best = 1e9, px = 0, pz = 0;
  for (const [ax, az, bx, bz, r] of shape) {
    const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? clamp(((x - ax) * dx + (z - az) * dz) / L) : 0;
    const cx = ax + dx * t, cz = az + dz * t, d = Math.hypot(x - cx, z - cz) - r;
    if (d < best) { best = d; px = cx; pz = cz; }
  }
  return [best, px, pz];
}
export function zoneHeight(id, x, z) {
  const Z = ZONES[id], [d] = shapeDist(Z.shape, x - Z.x, z), n = noise(x * .35, z * .35) * .25;
  if (Z.cave) return d < 0 ? n * smooth(0, 4, -d) : Math.min(26, d * 3.2 + noise(x * .4, z * .4) * 2 * smooth(0, 3, d));
  return d < 0 ? n * smooth(0, 4, -d) : -Math.min(60, d * d * 1.2 + d * 2);
}

/* ---------- colliders ---------- */
const GRID = 16, cells = new Map();
const key = (i, j) => i * 73856093 ^ j * 19349663;
function put(c, r) {
  const a = Math.floor((c.x - r) / GRID), b = Math.floor((c.x + r) / GRID), d = Math.floor((c.z - r) / GRID), e = Math.floor((c.z + r) / GRID);
  for (let i = a; i <= b; i++) for (let j = d; j <= e; j++) { const k = key(i, j); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(c); }
  return c;
}
export const addCircle = (x, z, r, top, bottom = -1e3) => put({ x, z, r, top, bottom, on: true }, r);
export const addBox = (x, z, w, d, ry, top, bottom = -1e3) => put({ x, z, hx: w / 2, hz: d / 2, c: Math.cos(ry), s: Math.sin(ry), top, bottom, on: true }, Math.hypot(w, d) / 2);
const near = (x, z) => cells.get(key(Math.floor(x / GRID), Math.floor(z / GRID))) || [];

const STEP = .7;
export function groundAt(x, z, y = 1e4) {
  const zn = zoneOf(x); let g = zn ? zoneHeight(zn, x, z) : terrainHeight(x, z);
  for (const c of near(x, z)) if (c.on && c.top > g && c.top <= y + STEP) {
    if (c.r !== undefined ? dist2(x, z, c.x, c.z) < c.r : inBox(c, x, z, 0)) g = c.top;
  }
  return g;
}
function inBox(c, x, z, m) { const dx = x - c.x, dz = z - c.z, lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c; return Math.abs(lx) < c.hx + m && Math.abs(lz) < c.hz + m; }
export function blocked(x, y, z) { // camera / projectile probe
  if (y < (zoneOf(x) ? zoneHeight(zoneOf(x), x, z) : terrainHeight(x, z)) + .15) return true;
  for (const c of near(x, z)) if (c.on && y < c.top && y > c.bottom && (c.r !== undefined ? dist2(x, z, c.x, c.z) < c.r : inBox(c, x, z, 0))) return true;
  return false;
}
export function resolve(p, rad) { // push a moving body out of walls, in place
  for (const c of near(p.x, p.z)) {
    if (!c.on || p.y + STEP >= c.top || p.y + 1.6 < c.bottom) continue;
    if (c.r !== undefined) {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + rad;
      if (d < m) { const k = d > .001 ? m / d : 0; p.x = c.x + (k ? dx * k : m); p.z = c.z + dz * k; }
    } else {
      const dx = p.x - c.x, dz = p.z - c.z; let lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c;
      const ox = c.hx + rad - Math.abs(lx), oz = c.hz + rad - Math.abs(lz);
      if (ox > 0 && oz > 0) { if (ox < oz) lx += Math.sign(lx || 1) * ox; else lz += Math.sign(lz || 1) * oz; p.x = c.x + lx * c.c + lz * c.s; p.z = c.z - lx * c.s + lz * c.c; }
    }
  }
  const zn = zoneOf(p.x);
  if (zn) {
    const Z = ZONES[zn], [d, cx, cz] = shapeDist(Z.shape, p.x - Z.x, p.z), over = d + rad;
    if (over > 0) { const dx = p.x - Z.x - cx, dz = p.z - cz, l = Math.hypot(dx, dz) || 1; p.x -= dx / l * over; p.z -= dz / l * over; }
  } else { const L = 632; p.x = clamp(p.x, -L, L); p.z = clamp(p.z, -L, L); }
}
export function regionAt(x, z) {
  const zn = zoneOf(x); if (zn) return zn;
  for (const k of ['city', 'crater', 'forest', 'desert', 'kingdom']) { const R = REGIONS[k]; if (dist2(x, z, R.x, R.z) < R.r) return k; }
  return 'meadow';
}
