// Orbit camera with collision, lock-on framing, and a small shot-list player for cinematics.
import * as THREE from 'three';
import { G, clamp, lerp, damp, dampAng, smooth } from './util.js';
import { cam, fxu } from './render.js';
import { I } from './input.js';
import { shake } from './fx.js';
import * as T from './terrain.js';
const V = () => new THREE.Vector3(), at = V(), want = V(), dir = V(), tmp = V();
export const C = { yaw: Math.PI, pitch: .22, dist: 6.6, d: 6.6, fov: 58, punch: 0, cine: null, side: 0 };
export const camYaw = () => C.yaw;
let bars = 0;
export function snapCam(yaw) { const p = G.player.pos; if (yaw !== undefined) C.yaw = yaw + Math.PI; at.set(p.x, p.y + 1.45, p.z); }
// shots: [{t, p:()=>[x,y,z]|(k)=>[], l:(k)=>[], fov, on, hold}]
export function cine(shots, done) { C.cine = { shots, i: -1, t: 0, done }; G.busy = true; nextShot(); }
function nextShot() { const c = C.cine; c.i++; c.t = 0; const s = c.shots[c.i]; if (!s) { C.cine = null; G.busy = false; c.done?.(); return; } s.on?.(); }
export function skipCine() { const c = C.cine; if (c) { while (C.cine === c) nextShot(); return true; } }
export function updateCam(dt, rdt) {
  const P = G.player; bars = damp(bars, C.cine || G.letter ? 1 : 0, 6, rdt); fxu.bars.value = bars < .01 ? 0 : bars;
  if (C.cine) {
    const c = C.cine, s = c.shots[c.i]; c.t += rdt; const k = clamp(c.t / s.t), e = s.lin ? k : k * k * (3 - 2 * k); cam.position.set(...s.p(e)); cam.position.addScaledVector(shake.v, .6); const g = T.groundAt(cam.position.x, cam.position.z, cam.position.y) + .25; if (cam.position.y < g && !s.free) cam.position.y = g; cam.lookAt(...s.l(e)); if (s.roll) cam.rotateZ(s.roll * (1 - e * .5)); C.fov = lerp(...(s.fov || [46, 46]), e); cam.fov = C.fov; cam.updateProjectionMatrix(); if (c.t >= s.t && !s.wait?.()) nextShot(); I.lx = I.ly = 0; return;
  }
  const sens = (G.settings?.sens ?? 1) * .0026; C.yaw -= I.lx * sens; C.pitch = clamp(C.pitch + I.ly * sens * (G.settings?.inv ? -1 : 1), -.55, 1.25); I.lx = I.ly = 0; if (I.touch && !P.lock && P.speed > 3 && performance.now() - (I.lookT || 0) > 900) C.yaw -= I.x * rdt * .95;
  const L = P.lock; let dw = G.zoom || 6.6, hy = 1.5;
  if (L && !L.dead) { const dx = L.pos.x - P.pos.x, dz = L.pos.z - P.pos.z, d = Math.hypot(dx, dz); C.yaw = dampAng(C.yaw, Math.atan2(-dx, -dz), 5, rdt); C.pitch = damp(C.pitch, clamp(.2 - (L.h || 2) * .012 + .5 / (d + 1), .02, .5), 2.5, rdt); }
  if (G.boss) { dw += clamp(G.boss.h * .75, 1, 6); hy += clamp(G.boss.h * .12, 0, .9); } if (P.state === 'glide') dw += 1.5; dw += clamp(P.speed - 9, 0, 6) * .18;
  const px = P.pos.x, py = P.pos.y + hy, pz = P.pos.z; if (Math.hypot(at.x - px, at.z - pz) > 25) at.set(px, py, pz); at.x = damp(at.x, px, 16, rdt); at.z = damp(at.z, pz, 16, rdt); at.y = damp(at.y, py, 9, rdt);
  C.dist = damp(C.dist, dw, 4, rdt); const cp = Math.cos(C.pitch); dir.set(Math.sin(C.yaw) * cp, Math.sin(C.pitch), Math.cos(C.yaw) * cp); C.side = damp(C.side, L ? .75 : .35, 3, rdt); tmp.copy(at); tmp.x += Math.cos(C.yaw) * C.side; tmp.z -= Math.sin(C.yaw) * C.side;
  let free = C.dist; for (let d = .5; d <= C.dist + .3; d += .35) { want.copy(tmp).addScaledVector(dir, d); const zn = T.zoneOf(want.x); if (T.blocked(want.x, want.y - .25, want.z) || zn && T.ZONES[zn].cave && want.y > 8.5) { free = Math.max(1, d - .45); break; } } C.d = free < C.d ? damp(C.d, free, 22, rdt) : damp(C.d, free, 4, rdt);
  cam.position.copy(tmp).addScaledVector(dir, C.d).add(shake.v); C.punch = damp(C.punch, 0, 7, rdt); const f = 58 + clamp(P.speed - 8, 0, 14) * .9 - C.punch * 14; C.fov = damp(C.fov, f, 8, rdt); cam.fov = C.fov; cam.updateProjectionMatrix(); cam.lookAt(tmp.x + shake.v.x * .5, tmp.y + shake.v.y * .5, tmp.z);
}
