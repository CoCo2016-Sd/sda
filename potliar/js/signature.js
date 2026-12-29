// יכולות ייחודיות (נפתחות יחד עם הכוח, משנות את הדרך שבה זזים בעולם) ויכולות נוספות (רמה 5)
import { THREE, G, rand, pick, v3, dirOf, yawOf, TAU, dist2, clamp, lerp } from './core.js';
import { groundAt, terrainAt, camClear, inCave, addCol, removeCol, W } from './world.js';
import * as fx from './fx.js';
import { status, shoot, zone, enemiesIn, nearest, center, summon, alive, disposeModel } from './combat.js';
import { sfx } from './audio.js';
import { heroModel, foeModel, jn } from './models.js';
import { Geo, makeMat, mesh } from './geo.js';
import { KIT, A, at, gnd, side, area, hit, swirl } from './abilities.js';

const FIRE = [0xff5a1f, 0xffc040, 0xffe080], ghost = (p, on) => { p.ghost = on ? 1 : 0; };
/** מצב תנועה: באף שרץ עד שנגמר, עם פעולה בכל פריים */
function* ride(p, name, T, o, tick, end) { p.buff(name, T, o); const b = p.buffs[name]; try { while (p.buffs[name] === b && !p.dead) { tick(b); yield 0; } } finally { if (p.buffs[name] === b) p.endBuff(name); end?.(); } }

const NOTREE = new Set(['column', 'rock', 'sandrock', 'basalt', 'icespike', 'cactus']);
/** צל העץ שאליו אפשר לקפוץ */
export function shadeSpot(p) {
  const f = p.camDir(); let b = null, m = 1e9; if (!inCave(p.pos.x)) for (const s of W.shades) { const dx = s.x - p.pos.x, dz = s.z - p.pos.z; if (Math.abs(dx) > 46 || Math.abs(dz) > 46) continue; const d = Math.hypot(dx, dz); if (d < 4 || d > 46) continue; const c = (dx * f.x + dz * f.z) / d; if (c < .82) continue; const w = (d + 4) * (1 + (1 - c) * 14) * (NOTREE.has(s.t) ? 3 : 1); if (w < m) { m = w; b = s; } }
  if (b) { const S = W.sunDir, l = Math.hypot(S.x, S.z) || 1, k = b.t === 'giant' ? 3.6 : 2.1, x = b.x - S.x / l * k * b.s, z = b.z - S.z / l * k * b.s; return { pos: v3(x, groundAt(x, z, b.y + 2), z), r: 1.7, tree: 1 }; }
  const e = p.pick(30); if (e) { const d = dirOf(e.yaw || 0), x = e.pos.x - d.x * (e.radius + 1.3), z = e.pos.z - d.z * (e.radius + 1.3); return { pos: v3(x, groundAt(x, z, e.pos.y + 1), z), r: 1.2, foe: e }; }
  return reach(p, 14);
}
/** הנקודה הרחוקה ביותר בקו המבט */
export function reach(p, R = 34) {
  const f = p.camDir(), pt = clamp(-p.cam.pitch + .24, -.5, .8), c = Math.cos(pt), s = Math.sin(pt), o = p.mid(); let q = 1; for (let d = 1; d <= R; d += .6) { if (!camClear(o.x + f.x * c * d, o.y + .4 + s * d, o.z + f.z * c * d)) break; q = d; } q = Math.max(0, q - .8); const x = o.x + f.x * c * q, z = o.z + f.z * c * q; return { pos: v3(x, groundAt(x, z, o.y + s * q + 1), z), r: 1.1 };
}
// סימון היעד על הקרקע כשהיכולת מוכנה
let mark = null, mT = 0;
export function stepMark(dt) {
  const p = G.player, k = p.power, on = (k === 'shadow' || k === 'light') && !p.dead && !G.ui.open && !(p.cds.sig > 0) && G.mode === 'play'; if (!on) { if (mark) mark.visible = false; return; }
  if (!mark) { mark = new THREE.Mesh(fx.gDisc, fx.energy('disc', 0x8a4dff, 0xffffff, .8)); mark.renderOrder = 9; mark.frustumCulled = false; G.scene.add(mark); } mark.visible = true; mT -= dt; if (mT > 0) return; mT = .12; const q = p.aimSpot = k === 'shadow' ? shadeSpot(p) : reach(p); mark.position.copy(q.pos).y += .2; mark.scale.setScalar(q.r); mark.material.uniforms.uC.value.set(k === 'shadow' ? 0x8a4dff : 0xffe9a0); mark.material.uniforms.uA.value = q.tree || k === 'light' ? .95 : .5;
}

const add = (k, sig, ext) => { KIT[k].sig = sig; KIT[k].ext = ext; };

add('fire',
  A('סילון להבה', 'סילוני אש מהרגליים מעיפים אותך קדימה באוויר. מכוונים עם המקל, ומי שמתחתיך נשרף.', 'rocket', 9, 12, 'float', .05, .4, function* (c) {
    const p = c.p; sfx('fire'); p.vel.y = 13; p.air = true; fx.explode(p.pos, 3, FIRE, { smoke: 0x553020 }); area(c, p.pos, 3.4, 1.2, { knock: 7, st: { burn: { t: 3, dps: c.dmg(.25) } } }); p.fly = 2.4 * c.lv; let t = 0;
    yield* ride(p, 'jet', 2.4 * c.lv, { speed: 2.5, auto: 1 }, () => { p.yaw = yawOf(v3(p.vel.x, 0, p.vel.z)); for (let i = 0; i < 3; i++) fx.part(p.pos.x + rand(-.2, .2), p.pos.y + .1, p.pos.z + rand(-.2, .2), -p.vel.x * .2, -7, -p.vel.z * .2, pick(FIRE), { life: .5, size: .8 }); t += G.dt; if (t > .25) { t = 0; for (const e of enemiesIn(p.pos, 3.5, 14)) hit(c, e, .5, { quiet: 1, st: { burn: { t: 3, dps: c.dmg(.25) } } }); } }, () => { p.fly = 0; });
  }, { move: 1 }),
  A('הר געש', 'הר געש קטן פורץ מהקרקע ויורק סלעי לבה על כל אויב בסביבה.', 'volcano', 14, 28, 'stomp', .25, .6, function* (c) {
    const q = c.tgtPos(12); sfx('earth'); G.shake = .4; const g = new Geo().lathe([[2.4, 0], [1.7, .7], [.95, 1.9], [.75, 2.1], [.4, 1.7], [0, 1.6]], 0x5a3a38, { c2: 0x8a5048, seg: 12, jitter: .05 }).cyl(.6, .6, .1, 0xff7a1f, { p: [0, 1.8, 0], glow: 2 }), m = mesh(g); m.position.copy(q); fx.add(m, 6, t => { m.scale.set(1, Math.min(1, t * 9, (1 - t) * 9) + .01, 1); }); area(c, q, 3, 1.6, { up: 7 });
    for (let i = 0; i < 16; i++) { yield .33; const e = pick(enemiesIn(q, 11)), a = rand(TAU), t = e ? e.pos : v3(q.x + Math.cos(a) * 5, q.y, q.z + Math.sin(a) * 5), T = .9, s = v3(q.x, q.y + 2.2, q.z), gr = 22, d = v3((t.x - s.x) / T, (t.y - s.y) / T + gr * T / 2, (t.z - s.z) / T); sfx('fire', .1); fx.burst(s, 5, FIRE, { speed: 3, up: 7 }); shoot({ pos: s, dir: d, speed: d.length(), grav: gr, r: .5, color: 0xff7a2a, look: 'rock', pw: 'fire', life: 2, onEnd: b => { fx.explode(b.pos, 2.4, FIRE); area(c, b.pos, 2.6, .95, { st: { burn: { t: 3, dps: c.dmg(.3) } }, knock: 3 }); sfx('boom', .15); } }); }
  }));

add('ice',
  A('גשר קרח', 'גשר קרח נבנה מתחת לרגליים שלך ועולה באוויר, גם מעל מים. אפשר לטפס איתו לכל מקום.', 'bridge', 9, 14, 'push', .1, .4, function* (c) {
    const p = c.p, d = p.camDir(), y = yawOf(d), s = p.pos.clone(), rise = clamp((.3 - p.cam.pitch) * .9 + .2, .12, .52), L = Math.round(13 * c.lv); p.buff('slide', 5, { speed: 1.5 });
    for (let i = 0; i < L; i++) { const x = s.x + d.x * (i * 2.3 - .4), z = s.z + d.z * (i * 2.3 - .4), h = Math.max(s.y + .06 + i * rise, terrainAt(x, z) + .1, .25), m = mesh(new Geo().box(3, .4, 2.5, 0x9fdcf6, { c2: 0xf2fdff, p: [0, -.2, 0], glow: .15 }).cone(.35, 1, 0x7fc8ec, { p: [.8, -.8, .2], r: [Math.PI, 0, 0], seg: 5, flat: true }).cone(.3, .8, 0x7fc8ec, { p: [-.7, -.7, -.3], r: [Math.PI, 0, 0], seg: 5, flat: true })); m.position.set(x, h, z); m.rotation.y = y; const k = addCol({ x, z, hx: 1.5, hz: 1.3, rot: y, y0: h - .4, y1: h, nocam: 1 }); fx.add(m, 13, t => { m.scale.setScalar(Math.min(1, t * 60 + .2) * (t > .96 ? (1 - t) * 25 : 1) + .001); }, () => { removeCol(k); fx.burst(m.position, 4, 0xdff8ff, { speed: 3, shape: 'flake', grav: 8 }); }); fx.burst(v3(x, h, z), 5, 0xeafcff, { speed: 3, shape: 'flake' }); area(c, v3(x, h, z), 2, .6, { quiet: 1, st: { chill: { n: 1 } } }); sfx('ice', .1); yield .055; }
  }, { move: 1 }),
  A('פסל כפיל', 'פסל קרח בדמותך מושך אליו את האויבים. כשהוא נשבר, כולם קופאים.', 'statue', 15, 26, 'sign', .2, .5, function* (c) {
    const m = heroModel(G.save.look, 'ice', 0x9fe8ff), u = m.mat.userData.u; u.uTint.value.set(0x8fdcff); u.uTintK.value = .9; u.uRim.value = 1.3; m.mat.roughness = .15; const q = at(c.p.pos, c.dir, 3); q.y = groundAt(q.x, q.z, q.y + 2); fx.explode(q, 2.2, [0x9fe8ff, 0xffffff], { shape: 'flake' }); sfx('ice');
    summon({ kind: 'golem', model: m, color: 0x9fe8ff, pos: q, yaw: c.yaw, life: 7 * c.lv, hp: c.p.maxHp * 1.1, step: (a, dt) => { a.k = (a.k || 0) + dt; if (a.k > .7) { a.k = 0; area(c, a.pos, 5, .35, { quiet: 1, st: { chill: { n: 1 } } }); fx.ring(a.pos, 5, 0x9fe8ff, .6); } }, onEnd: a => { sfx('ice'); sfx('boom'); G.shake = .4; fx.explode(a.pos, 6.5, [0x9fe8ff, 0xffffff], { shape: 'flake', n: 50 }); area(c, a.pos, 6.5, 2.6, { knock: 5, st: { freeze: 2 } }); } });
  }));

add('lightning',
  A('גוף של ברק', 'הופכים לברק לשלוש שניות: מהירות עצומה, אי אפשר לפגוע בך, וכל מי שעוברים דרכו מתחשמל.', 'volt', 11, 16, 'sweepR', .03, .3, function* (c) {
    const p = c.p, hs = new Map(), T = 3 * c.lv; sfx('lightning'); fx.skyBolt(p.pos, 0xffe64a); ghost(p, 1); const orb = new THREE.Mesh(fx.gSphere, fx.energy('shell', 0xffe64a, 0xffffff, 1.3)); const oh = fx.add(orb, T, () => { orb.position.copy(p.mid()); orb.scale.set(.55, .8, .55); }); let l = p.mid(), k = 0;
    yield* ride(p, 'volt', T, { speed: 3.1, auto: 1 }, () => { p.inv = Math.max(p.inv, .15); p.busy = Math.max(p.busy, .05); p.castMove = 1; k += G.dt; if (k > .05) { k = 0; const m = p.mid(); fx.bolt(l, m, 0xffe64a, { n: 5, w: .12, life: .35 }); l = m; fx.part(m.x, m.y, m.z, 0, 0, 0, 0xfff6b0, { life: .3, size: 1.4 }); } for (const e of enemiesIn(p.pos, 2.4)) if (!(hs.get(e) > G.time)) { hs.set(e, G.time + .7); hit(c, e, 1.5, { st: { stun: .7 } }); fx.skyBolt(e.pos, 0xffe64a); sfx('lightning', .05); } }, () => { ghost(p, 0); fx.kill(oh); fx.explode(p.pos, 3, [0xffe64a, 0xffffff], { shape: 'spark' }); });
  }, { move: 1 }),
  A('חנית הרעם', 'חנית ברק ננעצת במטרה והופכת לכליא ברק: שבעה ברקים יורדים עליה.', 'spear', 13, 27, 'throwR', .24, .55, function* (c) {
    sfx('lightning'); shoot({ pos: c.o, dir: c.aim3, speed: 44, r: .8, color: 0xffe64a, look: 'sword', pw: 'lightning', dmg: c.dmg(1.6), life: .9, st: { stun: .8 }, onEnd: b => { const q = gnd(b.pos.x, b.pos.z, b.pos.y); fx.disc(q, 4.5, 0xffe64a, 2.6, { c2: 0xffffff }); let n = 0; zone({ pos: q, r: 4.5, life: 2.6, tick: .36, each: () => { n++; const e = pick(enemiesIn(q, 5)), t = e ? e.pos : v3(q.x + rand(-3, 3), q.y, q.z + rand(-3, 3)); fx.skyBolt(t, 0xffe64a); sfx('lightning', .05); G.shake = Math.max(G.shake, .2); area(c, t, 2.4, 1.05, { st: { stun: .35 } }); } }); } });
  }));

add('water',
  A('גלישת גל', 'עולים על גל וגולשים קדימה, גם על פני הים. הגל סוחף כל אויב שבדרך.', 'surf', 9, 12, 'float', .04, .4, function* (c) {
    const p = c.p, T = 5 * c.lv, hs = new Map(); sfx('water'); const m = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.9, 3.4, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), fx.energy('beam', 0x2f8dff, 0xcff4ff, .9, 3, .5)); const wh = fx.add(m, T, t => { m.position.copy(p.pos); m.position.y -= .15; m.rotation.y = p.yaw; m.scale.set(1, .55 * Math.min(1, t * 10, (1 - t) * 10), 1.1); });
    yield* ride(p, 'wave', T, { speed: 2.15, auto: 1 }, () => { const d = dirOf(p.yaw), s = side(d); for (const k of [-1, 1]) fx.part(p.pos.x + s.x * k * 1.4 - d.x, p.pos.y + .2, p.pos.z + s.z * k * 1.4 - d.z, s.x * k * 3, 4, s.z * k * 3, pick([0xe8fbff, 0x7fd8ff]), { life: .45, size: .34, grav: 12, norm: 1, alpha: .8 }); for (const e of enemiesIn(p.pos, 2.8)) if (!(hs.get(e) > G.time)) { hs.set(e, G.time + .8); hit(c, e, 1.5, { knock: 13, up: 5 }); sfx('water', .1); } }, () => { fx.kill(wh); fx.burst(p.pos, 24, [0xffffff, 0x7fd8ff], { speed: 6, up: 3, grav: 12 }); });
  }, { move: 1 }),
  A('גייזרים', 'שישה גייזרים מתפרצים מתחת לאויבים, מעיפים אותם ומרפאים אותך.', 'geyser', 12, 26, 'stomp', .2, .5, function* (c) {
    const p = c.p, o = c.tgtPos(9); for (let i = 0; i < 6; i++) { const l = enemiesIn(p.pos, 17), e = l.length ? l[i % l.length] : null, q = e ? gnd(e.pos.x, e.pos.z, e.pos.y) : gnd(o.x + rand(-4, 4), o.z + rand(-4, 4), o.y); fx.disc(q, 2, 0x2f8dff, .5, { c2: 0xffffff }); yield .2; sfx('water', .05); fx.pillar(q, 1.1, 9, 0x4fb0ff, .8, { c2: 0xffffff }); fx.burst(q, 22, [0xffffff, 0x7fd8ff], { speed: 4, up: 13, grav: 16 }); const n = area(c, q, 2.6, 1.35, { up: 11 }).length; p.heal(p.maxHp * (.012 + .012 * Math.min(3, n)) * c.lv); }
  }));

add('earth',
  A('מתחת לאדמה', 'צוללים לתוך האדמה, זזים מהר בלי שאפשר לפגוע בך, ופורצים החוצה בפיצוץ. לחיצה נוספת: יציאה מוקדמת.', 'burrow', 10, 14, 'stomp', .12, .4, function* (c) {
    const p = c.p, T = 4 * c.lv; let k = 0; sfx('earth'); fx.explode(p.pos, 2.4, [0xc98a4b, 0xffe0a8], { smoke: 0x9a7a55 }); ghost(p, 1);
    yield* ride(p, 'burrow', T, { speed: 1.9 }, () => { p.inv = Math.max(p.inv, .15); p.busy = Math.max(p.busy, .05); p.castMove = 1; k += G.dt; if (k > .09) { k = 0; if (p.speed > 1) fx.spike(gnd(p.pos.x + rand(-.4, .4), p.pos.z + rand(-.4, .4), p.pos.y), rand(.28, .45), 0xa87848, .7, { rough: 1, glow: 0, rock: 1, quiet: 1 }); fx.burst(p.pos, 3, 0xb89468, { speed: 2, up: 2, shape: 'smoke', norm: 1, size: .8, alpha: .6 }); } }, () => { ghost(p, 0); });
    if (p.dead) return; sfx('boom'); G.shake = .5; p.vel.y = 11; p.air = true; p.play('raise', .5); fx.explode(p.pos, 5, [0xc98a4b, 0xffe0a8], { smoke: 0x9a7a55 }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; fx.spike(gnd(p.pos.x + Math.cos(a) * 2.2, p.pos.z + Math.sin(a) * 2.2, p.pos.y), 1.1, 0xc09060, 1, { rough: 1, glow: 0 }); } area(c, p.pos, 5, 2.6, { up: 9, st: { stun: .8 } });
  }, { move: 1 }),
  A('חומה דוהרת', 'חומת סלע עולה מהאדמה ודוהרת קדימה, מועכת את כל מי שבדרך.', 'wall2', 13, 27, 'push', .25, .6, function* (c) {
    const o = c.p.pos.clone(), d = c.dir.clone(), g = new Geo(); for (let i = -3; i <= 3; i++) g.box(1.15, 2.6 + (i * 5 % 3) * .3, .9, 0x9a7a58, { c2: 0xd8b888, p: [i * 1.1, 1.2, Math.abs(i) * -.18], r: [0, i * .1, 0], jitter: .04 }); const m = mesh(g), hs = new Set(), T = 1.5; m.rotation.y = c.yaw; sfx('earth'); G.shake = .5; let q = o.clone(); fx.add(m, T, t => { const k = 1.6 + t * t * 17; q = gnd(o.x + d.x * k, o.z + d.z * k, o.y + 3); m.position.copy(q); m.position.y -= (1 - Math.min(1, t * 6, (1 - t) * 8)) * 3; });
    for (let i = 0; i < 28; i++) { const s = side(d); for (const e of G.enemies) { if (!alive(e) || hs.has(e)) continue; const x = e.pos.x - q.x, z = e.pos.z - q.z; if (Math.abs(x * d.x + z * d.z) < 1.5 + e.radius && Math.abs(x * s.x + z * s.z) < 4.2 + e.radius && Math.abs(e.pos.y - q.y) < 4) { hs.add(e); hit(c, e, 3.6, { knock: 15, up: 5, st: { stun: 1 } }); G.shake = .4; sfx('boom', .1); } } fx.burst(q, 3, 0xb89468, { speed: 4, shape: 'smoke', norm: 1, size: 1, alpha: .5 }); yield .05; } fx.explode(q, 4, [0xc98a4b, 0xffe0a8], { smoke: 0x9a7a55 });
  }));

add('wind',
  A('זרם עולה', 'משב רוח זורק אותך גבוה לשמיים, ומשם דואים לאט לאן שרוצים. קפיצה באוויר: עוד דחיפה.', 'updraft', 9, 12, 'raise', .06, .4, function* (c) {
    const p = c.p; sfx('wind'); fx.tornado(p.pos, 11, 2.4, 0x8ff0c8, 1.2); fx.ring(p.pos, 5, 0x8ff0c8, .5); area(c, p.pos, 4.5, 1.2, { up: 11 }); p.vel.y = 23; p.air = true; p.jumps = 1; yield .15;
    yield* ride(p, 'glide', 12, { speed: 1.75 }, b => { if (!p.air && b.t < 11.6) p.endBuff('glide'); const s = side(dirOf(p.yaw)); for (const k of [-1, 1]) if (Math.random() < .5) fx.part(p.pos.x + s.x * k * .8, p.pos.y + 1.5, p.pos.z + s.z * k * .8, 0, .5, 0, 0x9af0cc, { life: .6, size: .28 }); });
  }, { move: 1 }),
  A('אלף חתכים', 'להבי רוח חותכים את המטרה מכל הכיוונים, מהר יותר ממה שהעין רואה.', 'cuts', 12, 26, 'spin', .15, .7, function* (c) {
    const q0 = c.tgtPos(12), e = c.tgt; for (let i = 0; i < 14; i++) { const q = e && alive(e) ? e.pos : q0; const y = rand(TAU); fx.slash(v3(q.x + rand(-1, 1), q.y + rand(.6, 1.8), q.z + rand(-1, 1)), y, rand(1, 1.6), 0x8ff0c8, { roll: rand(-1.4, 1.4), life: .2, flip: i % 2 }); sfx('swing', .03); area(c, q, 4, i === 13 ? 1.4 : .36, i === 13 ? { up: 9, knock: 5 } : { quiet: i % 3 }); if (i === 13) { fx.ring(q, 5, 0x8ff0c8, .5); G.shake = .3; } yield .07; }
  }));

add('shadow',
  A('קפיצת צללים', 'נעלמים ומופיעים בצל של העץ שמסומן בעיגול סגול. בלי עץ קופצים לצל שמאחורי אויב. המכה הבאה פי שלושה.', 'shade', 5, 12, 'sign', .1, .35, function* (c) {
    const p = c.p, s = shadeSpot(p), a = p.pos.clone(); sfx('shadow'); p.inv = Math.max(p.inv, .9); p.lock = .32; ghost(p, 1); fx.disc(a, 1.7, 0x2a1050, .9, { c2: 0x8a4dff, solid: .9 }); fx.burst(a, 26, [0x2a1050, 0x8a4dff], { speed: 3, shape: 'smoke', norm: .8, size: 1 }); try { const n = 7; for (let i = 1; i <= n; i++) { const x = lerp(a.x, s.pos.x, i / n), z = lerp(a.z, s.pos.z, i / n); fx.burst(gnd(x, z, Math.max(a.y, s.pos.y) + 1), 4, 0x4a1a90, { speed: 1, shape: 'smoke', norm: 1, size: .9 }); yield .035; } } finally { ghost(p, 0); }
    if (p.dead) return; p.warp(s.pos.clone().add(v3(0, .2, 0))); if (s.foe && alive(s.foe)) { p.yaw = yawOf(v3(s.foe.pos.x - p.pos.x, 0, s.foe.pos.z - p.pos.z)); p.cam.yaw = p.yaw; } fx.disc(p.pos, 2, 0x2a1050, 1, { c2: 0x8a4dff, solid: .9 }); fx.burst(p.pos, 26, [0x2a1050, 0x8a4dff], { speed: 4, up: 3, shape: 'smoke', norm: .8, size: 1 }); p.buff('invis', 2.2 * c.lv, {}); p.play('claw', .3); area(c, p.pos, 3, 1.1, { st: { slow: { t: 2, m: .5 } } });
  }, { move: 0 }),
  A('שלשלאות הצל', 'שלשלאות מהצל שלך כובלות עד חמישה אויבים ושואבות מהם חיים.', 'chains', 13, 27, 'hold', .2, 1.1, function* (c) {
    const p = c.p, l = enemiesIn(p.pos, 15).sort((a, b) => dist2(a.pos, p.pos) - dist2(b.pos, p.pos)).slice(0, 5); sfx('shadow'); if (!l.length) { fx.ring(p.pos, 8, 0x8a4dff, .5); return; } const bs = l.map(e => { status(e, 'root', 2.6); return fx.beam(p.pos.clone().add(v3(0, .3, 0)), center(e), .09, 0x8a4dff, 2.6, { hold: 1, c2: 0xff5fd2 }); });
    for (let i = 0; i < 26; i++) { l.forEach((e, j) => { if (!alive(e)) { fx.kill(bs[j]); return; } bs[j].dead || bs[j].set(p.pos.clone().add(v3(0, .3, 0)), center(e)); if (i % 4 === 0) { hit(c, e, .52, { quiet: i % 8 }); p.heal(p.maxHp * .005 * c.lv); fx.burst(center(e), 3, [0x8a4dff, 0xff5fd2], { speed: 2 }); } }); yield .1; } for (const e of l) if (alive(e)) hit(c, e, 1.2, { knock: -6 });
  }, { move: .5 }));

add('light',
  A('מהירות האור', 'הופכים לקרן אור ומופיעים מיד בנקודה המסומנת, גם על גגות. מי שבדרך נפגע ומסתנוור.', 'blink', 5, 12, 'push', .06, .3, function* (c) {
    const p = c.p, s = reach(p, 34 * c.lv), a = p.mid(), a0 = p.pos.clone(); sfx('light'); p.inv = Math.max(p.inv, .5); fx.burst(a, 18, [0xfff0a0, 0xffffff], { speed: 5, shape: 'spark' }); p.warp(s.pos.clone().add(v3(0, .2, 0))); const b = p.mid(); fx.beam(a, b, .5, 0xfff0a0, .45, { c2: 0xffffff }); fx.ring(p.pos, 4, 0xfff0a0, .45); fx.light(p.pos, 0xfff0a0, 30, .4); const L = dist2(a0, p.pos) || 1, d = v3((p.pos.x - a0.x) / L, 0, (p.pos.z - a0.z) / L); for (const e of G.enemies) { if (!alive(e)) continue; const x = e.pos.x - a0.x, z = e.pos.z - a0.z, t = x * d.x + z * d.z; if (t > -1 && t < L + 1.5 && Math.abs(x * d.z - z * d.x) < 1.6 + e.radius && Math.abs(e.pos.y - lerp(a0.y, p.pos.y, clamp(t / L))) < 5) hit(c, e, 1.7, { st: { blind: 2 } }); } yield 0;
  }, { move: 0 }),
  A('חיצי שחר', 'שישה־עשר חיצי אור עפים למעלה ומתבייתים על האויבים.', 'arrows', 11, 26, 'raise', .2, .6, function* (c) {
    const p = c.p; for (let i = 0; i < 16; i++) { const l = enemiesIn(p.pos, 24), a = c.yaw + (i % 2 ? 1 : -1) * rand(.3, 1.5); shoot({ pos: p.mid().add(v3(0, .8, 0)), dir: dirOf(a).add(v3(0, 1.1, 0)), speed: 23, r: .3, look: 'shard', color: 0xfff0a0, pw: 'light', dmg: c.dmg(.62), homing: 8, tgt: l.length ? l[i % l.length] : null, life: 1.8, shape: 'spark', st: { blind: .6 } }); sfx('light', .05); yield .055; }
  }));

add('nature',
  A('צורת זאב', 'הופכים לזאב ענק: רצים מהר פי שניים וקופצים גבוה. התקפה מסיימת את הצורה בזינוק ונשיכה.', 'wolf', 10, 12, 'spin', .12, .35, function* (c) {
    const p = c.p, m = foeModel({ k: 'quad', c: 0x4f9a48 }); m.mat.userData.u.uRim.value = 1; m.mat.userData.u.uRimC.value.set(0xd8ff7a); m.root.scale.multiplyScalar(1.55); const puff = () => fx.explode(p.pos, 2, [0x5fd84a, 0xd8ff7a], { shape: 'leaf' }); puff(); sfx('nature'); sfx('roar'); G.scene.add(m.root); ghost(p, 1); p.busy = 0; let t = 0, bite = false;
    yield* ride(p, 'beast', 14 * c.lv, { speed: 1.95 }, () => { t += G.dt; m.root.position.copy(p.pos); m.root.rotation.y = p.yaw; m.update({ speed: p.speed, fight: true, seed: 1 }, G.dt); if (Math.random() < .3 && p.speed > 5) fx.burst(p.pos, 1, 0x8ae05a, { speed: 1, shape: 'leaf', size: .35 }); if (t > .35 && p.busy > .06) { bite = true; p.endBuff('beast'); } }, () => { ghost(p, 0); G.scene.remove(m.root); disposeModel(m); puff(); });
    if (!bite || p.dead) return; const d = p.aimDir(); p.lunge = { d, v: 24, t: .16 }; p.inv = Math.max(p.inv, .3); yield .15; const q = at(p.pos, d, 1.6); fx.slash(p.mid(), yawOf(d), 1.6, 0x8ae05a, { roll: .6 }); sfx('roar'); G.shake = .3; area(c, q, 3.4, 2.4, { knock: 6, st: { poison: { t: 4, dps: c.dmg(.25) } } });
  }, { move: 1 }),
  A('פרח שומר', 'פרח ענק נובט, יורה זרעים באויבים ומרפא אותך כשעומדים לידו.', 'flower', 14, 26, 'stomp', .25, .6, function* (c) {
    const mt = makeMat({ std: 1, rim: .5, rimC: 0xd8ff7a }), root = new THREE.Group(), st = new Geo().cyl(.1, .17, 1.7, 0x3f8a3a, { p: [0, .85, 0] }); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; st.sph(.42, 0x4fa83e, { p: [Math.cos(a) * .6, .14, Math.sin(a) * .6], s: [1.2, .18, .6], r: [0, -a, 0], c2: 0x9ae05a }); } const b = jn(root, 0, 0, 0, st, mt), hg = new Geo().sph(.36, 0xffc83a, { glow: .5, s: [1, 1, .7] }).sph(.06, 0x3a2414, { p: [-.12, .06, .24] }).sph(.06, 0x3a2414, { p: [.12, .06, .24] }); for (let i = 0; i < 9; i++) { const a = i * TAU / 9; hg.sph(.33, 0xff5fa8, { c2: 0xffb0d8, p: [Math.cos(a) * .55, Math.sin(a) * .55, -.05], s: [1, .55, .3], r: [0, 0, a] }); } const h = jn(b, 0, 1.85, 0, hg, mt); let f = 0;
    const m = { root, mat: mt, update(a, dt) { f += dt; const s = Math.min(1, f * 3); root.scale.setScalar(s * (1 + Math.sin(f * 3) * .03) + .01); h.rotation.x = Math.sin(f * 2.4) * .12 - (a.act ? .35 : 0); h.rotation.z = Math.sin(f * 1.7) * .12; } }, q = at(c.p.pos, c.dir, 3); q.y = groundAt(q.x, q.z, q.y + 2); sfx('nature'); fx.explode(q, 2, [0x5fd84a, 0xffa0d0], { shape: 'leaf' });
    summon({ kind: 'flower', model: m, color: 0xff7ab8, pos: q, life: 13 * c.lv, hp: c.p.maxHp * .8, height: 2.3, step: (a, dt) => { a.k = (a.k || 0) - dt; a.h = (a.h || 0) + dt; const t = nearest(a.pos, 18); if (t) { a.yaw = yawOf(v3(t.pos.x - a.pos.x, 0, t.pos.z - a.pos.z)); if (a.k <= 0) { a.k = .55; a.play('bite', .25); const s = v3(a.pos.x, a.pos.y + 1.9, a.pos.z); shoot({ pos: s, dir: center(t).sub(s), speed: 26, r: .32, color: 0xffd23f, pw: 'nature', src: 'ally', dmg: c.dmg(.72), life: 1, shape: 'leaf', homing: 4, tgt: t, st: { poison: { t: 2, dps: c.dmg(.12) } } }); sfx('nature', .3); } } if (a.h > .8) { a.h = 0; if (dist2(a.pos, c.p.pos) < 6) { c.p.heal(c.p.maxHp * .022 * c.lv); swirl(c.p.pos, 1.4, 0xb0ff8a, 3); } } } });
  }));

add('cosmic',
  A('תעופה קוסמית', 'מרחפים בין הכוכבים: 12 שניות של תעופה חופשית. קפיצה מעלה, המבט מכוון, ולחיצה נוספת מנחיתה.', 'planet', 12, 14, 'float', .05, .4, function* (c) {
    const p = c.p, T = 12 * c.lv; p.fly = T; p.vel.y = 11; p.air = true; sfx('cosmic'); fx.ring(p.pos, 5, 0xc264ff, .6); fx.pillar(p.pos, 1, 12, 0xc264ff, .7); p.lift = .55; area(c, p.pos, 4, 1, { up: 8 }); const rg = new THREE.Mesh(new THREE.TorusGeometry(1.05, .035, 6, 40), fx.energy('flat', 0x6fe8ff, 0xffffff, .9)); const rh = fx.add(rg, T, t => { rg.position.copy(p.pos).y += .9; rg.rotation.set(1.3 + Math.sin(G.time * 1.5) * .2, G.time, 0); rg.visible = p.fly > 0; });
    yield* ride(p, 'air', T, { speed: 1.9, dmg: 1.2 }, () => { if (p.fly <= 0) { p.endBuff('air'); return; } if (Math.random() < .6) fx.part(p.pos.x + rand(-.4, .4), p.pos.y + rand(1.4), p.pos.z + rand(-.4, .4), 0, -1, 0, pick([0xc264ff, 0x6fe8ff, 0xffffff]), { life: 1.1, size: .4, shape: 'spark' }); }, () => { p.fly = 0; fx.kill(rh); });
  }, { move: 1 }),
  A('כוכב לכת', 'זורקים כוכב לכת קטן. הכבידה שלו גוררת אויבים, ובסוף הוא מתרסק.', 'orbit', 14, 29, 'throwR', .3, .65, function* (c) {
    sfx('cosmic'); const b = shoot({ pos: c.o.clone().add(v3(0, .7, 0)), dir: c.dir, speed: 9, r: 1.2, look: 'rock', color: 0xb070ff, pw: 'cosmic', dmg: c.dmg(1.6), pierce: 1, life: 2.3, step: (b, dt) => { b.pos.y = lerp(b.pos.y, groundAt(b.pos.x, b.pos.z, b.pos.y + 1) + 2, dt * 5); r.position.copy(b.pos); r.rotation.set(1.2, 0, G.time * 2); }, onEnd: b => { fx.kill(e); sfx('boom'); G.shake = .7; fx.explode(b.pos, 6, [0xc264ff, 0x6fe8ff]); area(c, b.pos, 6, 3.2, { knock: 9, up: 6 }); } }), r = new THREE.Mesh(new THREE.TorusGeometry(2.1, .16, 6, 36), fx.energy('flat', 0x6fe8ff, 0xffffff, .9)), e = fx.add(r, 3, () => { }); r.position.copy(b.pos); zone({ pos: b.pos, follow: b, r: 7, life: 2.3, tick: .3, pull: 9, on: t => hit(c, t, .3, { quiet: 1 }) });
  }));
