// POTLIAR – ליבה: מצב גלובלי, מתמטיקה, רעש, אירועים ותסריטים (coroutines)
import * as THREE from 'three';

export const G = {
  time: 0, dt: 0, scene: null, camera: null, player: null,
  enemies: [], allies: [], projs: [], zones: [], tasks: [],
  enemyScale: 1, hitstop: 0, shake: 0, mode: 'title', region: 'academy',
  save: null, settings: null, quality: 'high', touch: false,
};

export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const TAU = Math.PI * 2;
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
export const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** וקטור כיוון אופקי מזווית: 0 = +z */
export const dirOf = yaw => v3(Math.sin(yaw), 0, Math.cos(yaw));
export const yawOf = d => Math.atan2(d.x, d.z);

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const hash = (x, z) => { let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(hash(xi, zi), hash(xi + 1, zi), u), lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v);
}
export function fbm(x, z, o = 4) {
  let a = .5, s = 0, n = 0;
  for (let i = 0; i < o; i++) { s += a * noise(x, z); n += a; a *= .5; x = x * 2.03 + 17.1; z = z * 2.03 + 9.7; }
  return s / n;
}
export const ridge = (x, z, o = 4) => 1 - Math.abs(fbm(x, z, o) * 2 - 1);

// אירועים
const subs = {};
export const on = (n, f) => { (subs[n] ||= []).push(f); };
export const emit = (n, ...a) => { for (const f of subs[n] || []) f(...a); };

// תסריטים: function* שמחזירה (yield) מספר שניות להמתנה, או כלום = עד הפריים הבא
export function run(gen, owner = null) { const t = { gen, wait: 0, owner, dead: false }; G.tasks.push(t); return t; }
export function stopTasks(owner) { for (const t of G.tasks) if (t.owner === owner && !t.dead) { t.dead = true; if (t.on) continue; try { t.gen.return(); } catch (e) { console.error(e); } } }
export function stepTasks(dt) {
  const list = G.tasks;
  for (let i = 0; i < list.length; i++) {
    const t = list[i]; if (t.dead) continue;
    if (t.owner?.removed) { t.dead = true; t.gen.return(); continue; }
    t.wait -= dt * (t.owner?.timeScale?.() ?? 1);
    let guard = 0;
    while (t.wait <= 0 && !t.dead && guard++ < 50) {
      let r; t.on = true; try { r = t.gen.next(); } catch (e) { console.error('task', e); r = { done: true }; } t.on = false;
      if (t.dead && !r.done) { t.gen.return(); break; }
      if (r.done) t.dead = true;
      else if (r.value > 0) t.wait += r.value; else { t.wait = 0; break; }
    }
  }
  G.tasks = list.filter(t => !t.dead);
}
export { THREE };
