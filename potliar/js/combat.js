// קרב: נזק, מצבים, קליעים, אזורי השפעה ובעלי ברית
import { THREE, G, clamp, rand, damp, dampAng, v3, dirOf, yawOf, dist2, emit, run, stopTasks, TAU, pick } from './core.js';
import { groundAt, terrainAt, collide, inCave } from './world.js';
import * as fx from './fx.js';
import { sfx } from './audio.js';
import { POWERS } from './data.js';

export const alive = e => !e.dead && !e.removed && !e.hidden;
export const center = e => v3(e.pos.x, e.pos.y + e.height * .55, e.pos.z);
export const enemiesIn = (p, r, h = 0) => G.enemies.filter(e => alive(e) && Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < r + e.radius && Math.abs(e.pos.y - p.y) < (h || r + 4));
export const enemiesCone = (p, dir, r, half) => enemiesIn(p, r).filter(e => { const dx = e.pos.x - p.x, dz = e.pos.z - p.z, l = Math.hypot(dx, dz); return l < e.radius + 1 || (dx * dir.x + dz * dir.z) / l > Math.cos(half); });
export const enemiesLine = (p, dir, len, w) => G.enemies.filter(e => { if (!alive(e)) return false; const dx = e.pos.x - p.x, dz = e.pos.z - p.z, t = dx * dir.x + dz * dir.z; return t > -e.radius && t < len + e.radius && Math.abs(dx * dir.z - dz * dir.x) < w + e.radius && Math.abs(e.pos.y + e.height / 2 - p.y) < 5 + e.height / 2; });
export const nearest = (p, r, skip) => { let b = null, m = r; for (const e of G.enemies) { if (!alive(e) || skip?.has?.(e)) continue; const d = dist2(e.pos, p) - e.radius; if (d < m) { m = d; b = e; } } return b; };

/** נזק לאויב. o: pw, src('basic'|'ability'|'dot'|'ally'), knock, from, up, crit, st:{burn,chill,freeze,stun,root,blind,slow,vuln}, quiet */
export function damage(e, amt, o = {}) {
  if (!alive(e)) return 0; const p = G.player, S = e.st, sv = G.save, pas = p.passive;
  if (e.invuln) { if (!o.quiet) { G.ui.num(center(e), e.fake ? 'שקר!' : 'חסום', '#b8c4d0'); sfx('block'); } if (e.fake) e.popFake?.(); return 0; }
  let crit = o.crit ?? (o.src !== 'dot' && Math.random() * 100 < p.stats.crit), d = amt * rand(.93, 1.07);
  if (S.freeze && o.src !== 'dot') { d *= pas === 'ice' ? 1.8 : 1.3; if (pas === 'ice') crit = true; } if (S.vuln) d *= S.vuln.m || 1.3; if (e.guarding && o.from && !o.pierce) { const dir = dirOf(e.yaw), a = v3(o.from.x - e.pos.x, 0, o.from.z - e.pos.z).normalize(); if (a.dot(dir) > .3) { d *= .25; sfx('block'); } }
  if (p.buffs.invis && o.src !== 'dot' && o.src !== 'ally') { d *= 3; crit = true; p.endBuff('invis'); G.ui.num(center(e).add(v3(0, 1, 0)), 'מתקפת צל!', '#d090ff'); }
  if (crit) d *= 1.6; if (e.armorK) d *= e.armorK; d = Math.max(1, Math.round(d)); e.hp -= d; e.hitT = .18; e.lastHit = G.time; if (!e.aggro) emit('aggro', e);
  G.ui.num(center(e).add(v3(rand(-.5, .5), e.height * .4, rand(-.5, .5))), d, crit ? '#ffd84a' : o.src === 'dot' ? '#ff9a5a' : '#fff', crit ? 1.45 : o.src === 'dot' ? .75 : 1);
  if (o.src !== 'dot') { if (crit && o.src !== 'ally') { G.hitstop = Math.max(G.hitstop, .045); G.shake = Math.max(G.shake, .16); } if (!o.quiet) { sfx(crit ? 'crit' : 'hit', .05); const c = POWERS[o.pw]?.c ?? 0xffffff; fx.burst(center(e), crit ? 12 : 6, [c, 0xffffff], { speed: 7, life: .35, size: .32, shape: 'spark' }); } }
  if (o.src !== 'ally' && o.src !== 'dot') p.onDealt(d, o, crit, e); else p.ult = Math.min(100, p.ult + .12 * p.ultK);
  const ls = p.stats.ls / 100 + (pas === 'shadow' ? .06 : 0) + (o.ls || 0); if (ls && o.src !== 'dot') p.heal(d * ls, 1);
  if (o.st) for (const k in o.st) status(e, k, o.st[k]); if (o.knock && !e.boss && !e.def?.static) { const f = o.from || p.pos, dx = e.pos.x - f.x, dz = e.pos.z - f.z, l = Math.hypot(dx, dz) || 1, k = o.knock / (e.def?.ai === 'brute' ? 2.2 : 1); e.vel.x += dx / l * k; e.vel.z += dz / l * k; } if (o.up && !e.boss && !e.def?.static) { e.vel.y = Math.max(e.vel.y, o.up); e.air = true; }
  if (e.hp <= 0) killFoe(e, o); return d;
}
export function status(e, k, v) {
  const S = e.st, B = e.boss; if (typeof v === 'number') v = { t: v };
  if (['freeze', 'stun', 'root', 'blind'].includes(k)) { if (B) { if (e.ccImm > G.time) return; v = { ...v, t: Math.min(1.1, v.t * .35) }; if (k !== 'blind') e.ccImm = G.time + 5; } if (e.def?.static) return; }
  if (k === 'chill') { const n = (S.chill?.n || 0) + (v.n || 1); if (n >= (B ? 9 : 4)) { delete S.chill; status(e, 'freeze', B ? 3 : 2); return; } S.chill = { t: 4, n }; return; }
  if (k === 'freeze' && !S.freeze) { sfx('ice'); fx.spike(e.pos, e.radius * .9, 0xa8ecff, B ? 1 : Math.min(3, v.t), { quiet: 1 }); }
  if (S[k] && S[k].t > v.t && !(v.dps > S[k].dps)) return; S[k] = { ...v, t: v.t || 3 };
}
export const disabled = e => !!(e.st.freeze || e.st.stun);
export function stepStatus(e, dt) {
  const S = e.st; if (S.burn) { S.burn.k = (S.burn.k || 0) + dt; if (Math.random() < dt * 14) fx.part(e.pos.x + rand(-1, 1) * e.radius, e.pos.y + rand(e.height), e.pos.z + rand(-1, 1) * e.radius, 0, 2.5, 0, pick([0xff5a1f, 0xffc040]), { life: .5, size: .5, end: .1 }); if (S.burn.k > .5) { S.burn.k = 0; damage(e, S.burn.dps * .5, { src: 'dot' }); if (e.dead) return; } }
  if (S.poison) { S.poison.k = (S.poison.k || 0) + dt; if (S.poison.k > .5) { S.poison.k = 0; fx.burst(center(e), 2, 0x8fe04a, { speed: 1.5, shape: 'leaf' }); damage(e, S.poison.dps * .5, { src: 'dot' }); if (e.dead) return; } }
  if (S.stun && Math.random() < dt * 10) fx.part(e.pos.x + rand(-.5, .5), e.pos.y + e.height + .3, e.pos.z + rand(-.5, .5), 0, .5, 0, 0xffe64a, { life: .4, size: .3, shape: 'spark' }); if (S.root && Math.random() < dt * 8) fx.burst(e.pos, 1, 0x5fd84a, { speed: 1, shape: 'leaf' });
  for (const k in S) { S[k].t -= dt; if (S[k].t <= 0) delete S[k]; }
  const u = e.model.mat.userData.u; let c = null, tk = 0; if (S.freeze) { c = 0x9fe8ff; tk = .8; } else if (S.chill) { c = 0x7fdcff; tk = .12 * S.chill.n; } else if (S.burn) { c = 0xff6a2a; tk = .22; } else if (S.vuln) { c = 0xb050ff; tk = .3; } else if (S.poison) { c = 0x7ad04a; tk = .25; } if (c !== null) u.uTint.value.set(c); u.uTintK.value = damp(u.uTintK.value, tk, 10, dt);
}
export const slowOf = e => { const S = e.st; let k = 1; if (S.chill) k *= 1 - .13 * S.chill.n; if (S.slow) k *= 1 - (S.slow.m || .4); if (S.freeze || S.stun) return 0; return k; };
export function killFoe(e, o = {}) {
  if (e.dead) return; e.dead = true; e.hp = 0; e.deadT = 0; const p = G.player, c = center(e); stopTasks(e); sfx('boom', .1); fx.burst(c, 22, [e.def?.c ?? e.color ?? 0xffffff, 0xffffff], { speed: 7, life: .8, size: .5 });
  if (p.passive === 'fire' && e.st.burn && !e.boss) { fx.explode(c, 4, [0xff5a1f, 0xffd23f]); for (const q of enemiesIn(e.pos, 4)) if (q !== e) damage(q, p.stats.pow * 1.6, { pw: 'fire', src: 'ally', st: { burn: { t: 3, dps: p.stats.pow * .35 } } }); }
  if (p.passive === 'cosmic') p.cutCd(1); if (!e.summoned) emit('kill', e, o); e.onDeath?.();
}

// ---------- קליעים ----------
const looks = {
  orb: (c, r, c2) => { const g = new THREE.Group(); const a = new THREE.Mesh(fx.gIco, fx.energy('flat', c, c2 ?? 0xffffff)); a.scale.setScalar(r * .55); const b = new THREE.Mesh(fx.gSphere, fx.energy('shell', c, c2 ?? 0xffffff, .9)); b.scale.setScalar(r); g.add(a, b); return g; },
  shard: (c, r) => { const m = new THREE.Mesh(fx.gOct, fx.energy('flat', c, 0xffffff)); m.scale.set(r * .35, r * .35, r * 1.5); return m; },
  blade: (c, r) => { const m = new THREE.Mesh(fx.gArc, fx.energy('slash', c, 0xffffff, 1, 1.2)); m.scale.setScalar(r); m.userData.spin = 14; return m; },
  crescent: (c, r) => { const m = new THREE.Mesh(fx.gArc, fx.energy('slash', c, 0xffffff, 1.1, 1.3)); m.scale.setScalar(r); m.userData.off = 1; return m; },
  rock: (c, r) => { const mt = new THREE.MeshLambertMaterial({ color: c }); const m = new THREE.Mesh(fx.gRock, mt); m.scale.setScalar(r); m.castShadow = true; m.userData.roll = 7; return m; },
  star: (c, r, c2) => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(fx.gOct, fx.energy('flat', c, c2 ?? 0xffffff)); m.scale.set(r * .25, r * 1.1, r * .25); m.rotation.z = i * TAU / 6; g.add(m); } g.userData.spin = 5; return g; },
  sword: (c, r) => { const m = new THREE.Mesh(fx.gOct, fx.energy('flat', c, 0xffffff)); m.scale.set(r * .16, r * .3, r * 1.9); return m; },
};
/** q: pos,dir,speed,dmg,r,team('p'|'e'),look,color,life,grav,homing,pierce,onHit(e,q),onEnd(q),trail,st,knock */
export function shoot(q) {
  const m = looks[q.look || 'orb'](q.color, q.r || .4, q.c2); m.position.copy(q.pos); m.renderOrder = 11; G.scene.add(m);
  const b = { team: 'p', life: 3, r: .4, ...q, pos: q.pos.clone(), vel: q.dir.clone().normalize().multiplyScalar(q.speed), obj: m, hits: new Set(), t: 0 }; G.projs.push(b); return b;
}
export function endProj(b, silent) { if (b.dead) return; b.dead = true; if (!silent) b.onEnd?.(b); G.scene.remove(b.obj); b.obj.traverse(o => o.isMesh && o.material.dispose()); }
export function stepProjs(dt) {
  const p = G.player; for (const b of [...G.projs]) {
    if (b.dead) continue; const k = b.team === 'e' ? dt * G.enemyScale : dt; b.t += k; if (b.grav) b.vel.y -= b.grav * k;
    if (b.homing) { const tg = b.team === 'p' ? (b.tgt && alive(b.tgt) ? b.tgt : (b.tgt = nearest(b.pos, 22, b.hits))) : p; if (tg && !(b.team === 'e' && p.buffs.invis)) { const s = b.vel.length(), d = (b.team === 'p' ? center(tg) : p.mid()).sub(b.pos).normalize(); b.vel.normalize().lerp(d, clamp(b.homing * k)).normalize().multiplyScalar(s); } }
    b.step?.(b, k); if (b.dead) continue; b.pos.addScaledVector(b.vel, k); const o = b.obj; o.position.copy(b.pos); if (o.userData.off) o.position.addScaledVector(b.vel, -b.r * 1.6 / b.vel.length()); if (o.userData.roll) { o.rotation.x += dt * o.userData.roll; o.rotation.z += dt * 3; } else if (o.userData.spin) o.rotation.y += dt * o.userData.spin; else o.lookAt(b.pos.x + b.vel.x, b.pos.y + b.vel.y, b.pos.z + b.vel.z);
    if (b.trail !== 0 && Math.random() < dt * 60) fx.part(b.pos.x, b.pos.y, b.pos.z, rand(-.6, .6), rand(-.6, .6), rand(-.6, .6), b.color, { life: .45, size: b.r * 1.3, shape: b.shape, norm: b.norm || 0 });
    if (b.team === 'p') { for (const e of G.enemies) { if (!alive(e) || b.hits.has(e)) continue; if (Math.hypot(e.pos.x - b.pos.x, e.pos.z - b.pos.z) < e.radius + b.r && b.pos.y > e.pos.y - b.r - .4 && b.pos.y < e.pos.y + e.height + b.r + .3) { b.hits.add(e); if (b.dmg) damage(e, b.dmg, { pw: b.pw, src: b.src || 'ability', st: b.st, knock: b.knock, from: v3(b.pos.x - b.vel.x, 0, b.pos.z - b.vel.z), up: b.up }); b.onHit?.(e, b); if (!b.pierce) { endProj(b); break; } } } }
    else { const m = p.mid(); if (m.distanceTo(b.pos) < b.r + .65 && !p.dead) { const res = p.hurt(b.dmg, { from: b.pos, st: b.st, proj: b, knock: b.knock ?? 3 }); if (res === 'reflect') { b.team = 'p'; b.pw = p.power; b.dmg *= 2; b.vel.multiplyScalar(-1.4); b.homing = 6; b.tgt = b.owner; b.life += 2; b.onHit = null; sfx('block'); } else if (res !== 'dodge') { b.onHit?.(p, b); endProj(b); } } else for (const a of G.allies) if (!a.dead && a.hp && center(a).distanceTo(b.pos) < b.r + a.radius) { a.hurt(b.dmg); endProj(b); break; } }
    if (!b.dead) { const g = groundAt(b.pos.x, b.pos.z, b.pos.y + .4); if (b.pos.y < g + (b.ground || .05)) { if (b.bounce > 0) { b.bounce--; b.pos.y = g + .1 + b.r * .5; b.vel.y = Math.abs(b.vel.y) * .55 + 2; b.onBounce?.(b); } else endProj(b); } else if (b.t > b.life) endProj(b); }
  }
  G.projs = G.projs.filter(b => !b.dead);
}

// ---------- אזורי השפעה ----------
/** z: pos,r,life,tick,on(e,z),upd(z,dt),follow,pull,team */
export function zone(z) { const o = { t: 0, k: 0, tick: .5, ...z, pos: z.pos.clone() }; G.zones.push(o); return o; }
export function stepZones(dt) {
  for (const z of [...G.zones]) { const d = z.team === 'e' ? dt * G.enemyScale : dt; z.t += d; if (z.follow) z.pos.copy(z.follow.pos); z.upd?.(z, d); if (z.pull) for (const e of enemiesIn(z.pos, z.r)) { if (e.boss || e.def?.static) continue; const dx = z.pos.x - e.pos.x, dz = z.pos.z - e.pos.z, l = Math.hypot(dx, dz) || 1; if (l > 1) { e.pos.x += dx / l * z.pull * d; e.pos.z += dz / l * z.pull * d; } if (z.lift) { e.vel.y = Math.max(e.vel.y, 1); e.air = true; e.pos.y = Math.max(e.pos.y, damp(e.pos.y, z.pos.y + z.lift, 3, d)); } }
    z.k += d; if (z.k >= z.tick) { z.k = 0; if (z.team === 'e') { const p = G.player; if (!p.dead && Math.hypot(p.pos.x - z.pos.x, p.pos.z - z.pos.z) < z.r && p.pos.y - z.pos.y < (z.h || 1.6)) z.on(p, z); } else for (const e of enemiesIn(z.pos, z.r)) z.on?.(e, z); z.each?.(z); }
    if (z.t > z.life) { z.dead = true; z.end?.(z); } }
  G.zones = G.zones.filter(z => !z.dead);
}

// ---------- התקפות אויב עם סימון מראש ----------
export function foeHit(kind, p, o, dmg, opt = {}) { // פגיעה בשחקן ובבעלי ברית בתוך הצורה
  const inside = t => { const dx = t.pos.x - p.x, dz = t.pos.z - p.z, d = Math.hypot(dx, dz); if (kind === 'circle') return d < o.r + .35 && (!o.r0 || d > o.r0); const f = dirOf(o.yaw), a = dx * f.x + dz * f.z, s = Math.abs(dx * f.z - dz * f.x); if (kind === 'line') return a > -.4 && a < o.l && s < o.w / 2 + .35; return d < o.r + .35 && (d < 1 || a / d > Math.cos(o.half)); };
  const P = G.player; let r = false; if (!P.dead && inside(P) && P.pos.y - p.y < (opt.h ?? 2.6) && p.y - P.pos.y < 6) r = P.hurt(dmg, { from: opt.from || p, knock: opt.knock ?? 6, st: opt.st, up: opt.up, owner: opt.owner, melee: opt.melee }); for (const a of G.allies) if (!a.dead && a.hp && inside(a)) a.hurt(dmg); return r;
}
/** סימון → המתנה → פגיעה */
export function* telegraph(kind, p, o, time, dmg, opt = {}) { fx.tele(kind, p, o, time); yield time; if (opt.before) opt.before(); foeHit(kind, p, o, dmg, opt); }
/** גל הדף טבעתי שצריך לקפוץ מעליו */
export function shockwave(p, r, dmg, o = {}) { const dur = o.dur || r / 13, c = o.color || 0xffb060; fx.ring(p, r, c, dur, { linear: 1, w: 1.6, wall: 1, c2: o.c2 }); let hit = false; const t0 = { t: 0 }; run((function* () { while (t0.t < dur) { t0.t += G.dt; const R = r * t0.t / dur, P = G.player, d = Math.hypot(P.pos.x - p.x, P.pos.z - p.z); if (!hit && Math.abs(d - R) < 1.1 && P.pos.y - Math.max(p.y, groundAt(P.pos.x, P.pos.z, P.pos.y + 1)) < .75) { const q = P.hurt(dmg, { from: p, knock: 6, up: 5, st: o.st }); if (q !== 'dodge') hit = true; } yield 0; } })()); }

// ---------- בעלי ברית ----------
export function summon(o) { // o: model, pos, life, hp, radius, height, speed, range, rate, attack(a,t), step(a,dt), kind
  const a = { radius: .6, height: 1.6, speed: 0, yaw: G.player.yaw, vel: v3(), cd: .3, act: null, actT: 0, t: 0, st: {}, ...o, pos: o.pos.clone(), maxHp: o.hp }; a.model.root.position.copy(a.pos); G.scene.add(a.model.root); G.allies.push(a);
  a.hurt = d => { a.hp -= d; a.model.mat.userData.u.uFlash.value = .6; if (a.hp <= 0) dismiss(a); }; a.play = (n, t) => { a.act = n; a.actD = t; a.actT = 0; }; return a;
}
export function dismiss(a) { if (a.dead) return; a.dead = true; a.onEnd?.(a); fx.burst(center(a), 18, a.color || 0xffffff, { speed: 5 }); G.scene.remove(a.model.root); disposeModel(a.model); }
export function disposeModel(m) { m.root.traverse(o => { if (o.isMesh) { if (![fx.gSphere, fx.gDisc].includes(o.geometry)) o.geometry.dispose(); if (o.material !== m.mat) o.material.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); } }); m.mat.dispose(); }
export function stepAllies(dt) {
  const p = G.player; for (const a of [...G.allies]) { if (a.dead) continue; a.t += dt; if (a.t > a.life) { dismiss(a); continue; } a.step?.(a, dt); let sp = 0; if (a.mv) { const t = nearest(a.pos, 24), g = t || p, d = dist2(a.pos, g.pos) - (g.radius || .5) - a.radius, want = t ? a.range : 4; if (d > want) { const y = yawOf(v3(g.pos.x - a.pos.x, 0, g.pos.z - a.pos.z)); a.yaw = dampAng(a.yaw, y, 10, dt); sp = a.mv * (d > 12 && !t ? 1.7 : 1); a.pos.addScaledVector(dirOf(a.yaw), sp * dt); } else if (t) { a.yaw = dampAng(a.yaw, yawOf(v3(t.pos.x - a.pos.x, 0, t.pos.z - a.pos.z)), 12, dt); a.cd -= dt; if (a.cd <= 0) { a.cd = a.rate; a.attack(a, t); } } if (dist2(a.pos, p.pos) > 38) a.pos.copy(p.pos).add(v3(rand(-3, 3), 0, rand(-3, 3))); collide(a.pos, a.radius, a.height); a.pos.y = damp(a.pos.y, groundAt(a.pos.x, a.pos.z, a.pos.y + 1.5), 14, dt); } a.speed = sp; if (a.act) { a.actT += dt / a.actD; if (a.actT >= 1) a.act = null; } a.model.update({ speed: sp, act: a.act, actT: a.actT, fight: true, seed: 1 }, dt); a.model.root.position.copy(a.pos); a.model.root.rotation.y = a.yaw; const u = a.model.mat.userData.u; u.uFlash.value *= Math.exp(-10 * dt); }
  G.allies = G.allies.filter(a => !a.dead);
}
export function clearCombat() { for (const b of G.projs) endProj(b, 1); G.projs = []; G.zones = []; for (const a of G.allies) dismiss(a); G.allies = []; }
