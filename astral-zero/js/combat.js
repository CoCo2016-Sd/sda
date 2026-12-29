// Damage rules shared by the player's weapon and every astral ability.
import * as THREE from 'three';
import { G, clamp, rand, angDiff, dist2, emit } from './util.js';
import { burst, sparks, impact, ring, bolt, spikes, play, hdr, crack } from './fx.js';
import { damageProps } from './world.js';
import { sfx } from './audio.js';
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const mid = e => V3(e.pos.x, e.pos.y + e.h * .5, e.pos.z);
export const inRange = (x, z, r, y, dy = 5) => G.enemies.filter(e => !e.dead && dist2(x, z, e.pos.x, e.pos.z) < r + e.r && (y === undefined || y < e.pos.y + e.h + dy && y > e.pos.y - dy));
export const inCone = (p, yaw, reach, half, dy = 2.6) => inRange(p.x, p.z, reach, p.y, dy).filter(e => { const d = dist2(p.x, p.z, e.pos.x, e.pos.z); return d < e.r + .9 || Math.abs(angDiff(yaw, Math.atan2(e.pos.x - p.x, e.pos.z - p.z))) < half + Math.atan2(e.r, d); });
export const inLine = (p, dx, dz, len, w) => G.enemies.filter(e => { if (e.dead) return false; const ex = e.pos.x - p.x, ez = e.pos.z - p.z, t = ex * dx + ez * dz; return t > -e.r && t < len + e.r && Math.abs(ex * dz - ez * dx) < w + e.r && Math.abs(e.pos.y + e.h * .5 - p.y) < e.h * .5 + 4; });
export const nearest = (x, z, r, not = []) => { let b = null, m = r; for (const e of G.enemies) { if (e.dead || not.includes(e)) continue; const d = dist2(x, z, e.pos.x, e.pos.z) - e.r; if (d < m) { m = d; b = e; } } return b; };

// m: multiplier of attack; o: {src, kb, launch, stun, from:Vector3, crit, noStatus}
export function hit(e, m, o = {}) {
  const P = G.player, S = P.stats; if (e.dead || e.immune) { if (e.immune) sfx('tink'); return 0; }
  let k = m * S.atk; if (P.combo > 20 && S.combo) k *= 1 + S.combo; k *= 1 + (P.nodes.combo || 0) * .05 * clamp(P.combo / 30); if (S.rage && P.hp < P.maxHp * .35) k *= 1 + S.rage;
  if (e.status.mark > 0) k *= 1.12; if (e.stag) k *= 1.35; const crit = o.crit || Math.random() < S.crit + (P.focus > 0 ? .5 : 0); if (crit) k *= 1.75; k *= rand(.92, 1.08); const d = Math.max(1, Math.round(k * (e.guard && o.src !== 'ult' ? .25 : 1)));
  const at = mid(e); if (o.from) { const dx = o.from.x - at.x, dz = o.from.z - at.z, l = Math.hypot(dx, dz) || 1; at.x += dx / l * e.r * .7; at.z += dz / l * e.r * .7; if (e.h > 4) at.y = clamp(o.from.y + 1.4, e.pos.y + .5, e.pos.y + e.h); }
  sparks(at, P.color, crit ? 18 : 9, crit ? 18 : 12); burst(at, '#ffffff', 1, { size: crit ? 1.5 : .95, speed: 0, life: .1, k: 2.2 }); burst(at, P.color, 1, { type: 3, size: crit ? 3.2 : 1.7, speed: 0, life: .16, k: 2.5 });
  if (o.src !== 'dot') { P.addCombo(); P.gain(o.src === 'light' ? 3.2 : 0, d); impact({ stop: o.src === 'light' ? (crit ? .075 : .045) : .02, shake: crit ? .4 : .22 }); sfx(crit ? 'crit' : 'hit', at); if (S.leech) P.heal(d * S.leech, true); }
  e.damage(d, { ...o, crit, at }); if (!o.noStatus && o.src !== 'dot') applyStatus(e, P.power, d); return d;
}
function applyStatus(e, pw, d) {
  const s = e.status, P = G.player, A = P.evoA; if (e.dead) return; switch (pw?.status) {
    case 'burn': s.burn = 3; s.burnD = Math.max(s.burnD || 0, d * .12); break; case 'chill': s.slow = 2.5; s.cold = (s.cold || 0) + (e.boss ? .5 : 1); if (s.cold >= 6) { s.cold = 0; e.freeze?.(A ? 2.6 : 1.7); spikes(V3(e.pos.x, e.pos.y, e.pos.z), P.color, { n: 6, r: e.r, h: e.h * .9, life: 1.6 }); sfx('ice'); } break;
    case 'shock': if (Math.random() < (A ? .4 : .22)) { const n = nearest(e.pos.x, e.pos.z, 9, [e]); if (n) { bolt(mid(e), mid(n), P.color); n.damage(Math.round(d * .4), { at: mid(n), src: 'dot' }); } } break;
    case 'mark': s.mark = 4; break; case 'echo': setTimeoutG(.45, () => { if (!e.dead) { ring(mid(e), 1.6, P.color, .3, { h: 0 }); e.damage(Math.round(d * (A ? .5 : .28)), { at: mid(e), src: 'dot' }); } }); break; case 'pull': s.slow = .6; break;
  }
}
export const setTimeoutG = (t, f) => play(null, t, null, f); // game-time timer: respects pause and hit-stop
export function area(p, r, m, o = {}) { const L = inRange(p.x, p.z, r, p.y, o.dy ?? 6); for (const e of L) hit(e, m, { from: p, ...o }); damageProps(p.x, p.z, r, 60 * m, p.y); return L.length; }
export function smash(p, r, c, s = .7) { crack(p.x, p.z, r * .9, c); ring(p, r * 1.25, c, .5); impact({ shake: s }); }
