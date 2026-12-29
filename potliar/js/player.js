// השחקן: תנועה, קומבואים, הטלת יכולות, הגנה ומצלמה
import { THREE, G, clamp, lerp, damp, dampAng, angDiff, v3, dirOf, yawOf, dist2, rand, run, stopTasks, emit, TAU, smooth } from './core.js';
import { groundAt, terrainAt, collide, camClear, inCave, W } from './world.js';
import { I, drain } from './input.js';
import { heroModel } from './models.js';
import { KIT, SLOT_KEYS, EXT_LV } from './abilities.js';
import { stepMark } from './signature.js';
import { POWERS, GEAR } from './data.js';
import { damage, enemiesCone, enemiesIn, nearest, center, shoot, alive, disposeModel, status, clearCombat } from './combat.js';
import * as fx from './fx.js';
import { sfx } from './audio.js';

const NONE = { kind: 'melee', clips: ['jabR', 'jabL', 'sweepR'], sp: [.3, .3, .4], dm: [.6, .6, .9], r: 2.8, half: 1 };
export class Player {
  constructor() { this.pos = v3(0, 14, 24); this.vel = v3(); this.yaw = Math.PI; this.radius = .42; this.height = 1.9; this.buffs = {}; this.st = {}; this.cds = {}; this.combo = 0; this.comboT = 0; this.chain = 0; this.cam = { yaw: 0, pitch: .24, d: 6.5, pos: v3() }; this.stats = {}; this.reset(); }
  reset() { this.ghost = 0; this.lift = 0; this.inv = 0; this.lock = 0; this.fly = 0; this.hover = 0; this.shieldHp = 0; this.dodgeT = 0; this.dodgeCd = 0; this.act = null; this.actT = 0; this.busy = 0; this.air = false; this.jumps = 0; this.dead = false; this.hurtT = 0; this.st = {}; this.target = null; this.chain = 0; this.leapS = null; this.speed = 0; for (const k in this.buffs) this.endBuff(k); }
  get power() { return G.save.power; }
  get passive() { return this.wins >= 5 ? this.power : null; }
  get wins() { return G.save.bosses.length; }
  has(k) { if (!this.power) return false; if (k === 'start' || k === 'sig') return true; if (k === 'ext') return G.save.lv >= EXT_LV; return this.wins >= { atk: 1, def: 2, spec: 3, ult: 4, pas: 5, evo: 6, awk: 7 }[k]; }
  get ultK() { return this.wins >= 7 ? 1.6 : 1; }
  calc(full) {
    const s = G.save, L = s.lv, g = { pow: 0, hp: 0, en: 0, crit: 0, cd: 0, spd: 0, ls: 0 }; for (const k in s.eq) { const q = GEAR[s.eq[k]]; if (q) for (const n in g) g[n] += q[n] || 0; }
    this.stats = { pow: 12 * (1 + .09 * (L - 1)) * (1 + s.attr.pow * .04) * (1 + g.pow / 100), en: 100 + s.attr.en * 8 + g.en, crit: 6 + g.crit + (this.power === 'lightning' ? 6 : 0), cd: Math.min(45, g.cd + s.attr.en * 1), spd: g.spd + (this.passive === 'wind' ? 15 : 0), ls: g.ls };
    const m = Math.round(110 + 14 * (L - 1) + s.attr.hp * 18 + g.hp), r = this.maxHp ? this.hp / this.maxHp : 1; this.maxHp = m; this.hp = full ? m : Math.round(m * r); if (full) this.en = this.stats.en; this.ult ??= 0;
  }
  build() { if (this.model) { G.scene.remove(this.model.root); disposeModel(this.model); } this.model = heroModel(G.save.look, this.power, this.power && POWERS[this.power].c); G.scene.add(this.model.root); this.model.root.position.copy(this.pos); }
  mid() { return v3(this.pos.x, this.pos.y + 1.1, this.pos.z); }
  hand() { const d = dirOf(this.yaw); return v3(this.pos.x + d.x * .7, this.pos.y + 1.35, this.pos.z + d.z * .7); }
  camDir() { return dirOf(this.cam.yaw); }
  aimDir() { const t = this.pick(); return t ? v3(t.pos.x - this.pos.x, 0, t.pos.z - this.pos.z).normalize() : this.camDir(); }
  pick(r = 20) { // בחירת מטרה: נעילה, או מי שהכי קרוב למרכז המבט
    if (this.target) { if (alive(this.target) && dist2(this.target.pos, this.pos) < 45) return this.target; this.target = null; }
    const f = this.camDir(); let b = null, m = 1e9; for (const e of G.enemies) { if (!alive(e)) continue; const dx = e.pos.x - this.pos.x, dz = e.pos.z - this.pos.z, d = Math.hypot(dx, dz) - e.radius; if (d > r || Math.abs(e.pos.y - this.pos.y) > 14) continue; const c = (dx * f.x + dz * f.z) / (d + e.radius || 1), s = d * (d < 4 ? 1.3 - c * .4 : 2.4 - c * 1.7) + (d > 5 && c < .45 ? 100 : 0) + (e.def?.static ? 4 : 0); if (s < m) { m = s; b = e; } } return m < 90 ? b : null;
  }
  ctx(slot) {
    const p = this, s = G.save, L = s.ab[slot] || 1, t = this.pick(), dir = this.aimDir(), k = slot ? 1 + .2 * (L - 1) : 1, o = this.hand(); let aim3; if (t) aim3 = center(t).sub(o).normalize(); else { const pt = clamp(-this.cam.pitch + .24, -.25, .7); aim3 = dir.clone().multiplyScalar(Math.cos(pt)); aim3.y = Math.sin(pt); }
    return { p, pw: this.power, lv: 1 + .12 * (L - 1), evo: this.has('evo'), awk: this.has('awk'), dir, yaw: yawOf(dir), tgt: t, aim3, o, dmg: m => p.stats.pow * m * k * p.dmgK(), tgtPos: (r = 14) => { const t = p.pick(r + 6); if (t) return v3(t.pos.x, groundAt(t.pos.x, t.pos.z, t.pos.y + 1), t.pos.z); const d = p.camDir(), x = p.pos.x + d.x * r * .7, z = p.pos.z + d.z * r * .7; return v3(x, groundAt(x, z, p.pos.y + 4), z); } };
  }
  dmgK() { let k = 1; for (const b of Object.values(this.buffs)) if (b.dmg) k *= b.dmg; return k; }
  play(n, d) { this.act = n; this.actD = d; this.actT = 0; }
  buff(n, t, o = {}) { this.endBuff(n); this.buffs[n] = { t, max: t, ...o }; const c = { static: 0xffe64a, reflect: 0x8ff0c8, bark: 0x5fd84a }[n]; if (c) this.buffs[n].aura = fx.aura(this, 1.35, c, 0xffffff, t, .6); }
  endBuff(n) { const b = this.buffs[n]; if (b) { fx.kill(b.aura); delete this.buffs[n]; } }
  shield(v, t, c, n) { this.shieldHp = this.shieldMax = v; fx.kill(this.shAura); this.shAura = fx.aura(this, 1.5, c, 0xffffff, t, 1); this.shT = t; }
  heal(v, quiet) { if (this.dead) return; const a = Math.min(this.maxHp - this.hp, v); if (a <= 0) return; this.hp += a; this.healN = (this.healN || 0) + a; if (this.healN > this.maxHp * .04) { if (!quiet) G.ui.num(this.mid(), '+' + Math.round(this.healN), '#7dff9a', .9); this.healN = 0; } }
  cleanse() { this.st = {}; }
  cutCd(s) { for (const k in this.cds) this.cds[k] = Math.max(0, this.cds[k] - s); }
  warp(q) { collide(q, this.radius); q.y = groundAt(q.x, q.z, q.y + 3); this.pos.copy(q); this.vel.set(0, 0, 0); }
  leap(t, h, d) { this.leapS = { a: this.pos.clone(), b: t.clone(), h, d, t: 0 }; this.lock = d; }
  onDealt(d, o, crit, e) {
    if (o.src === 'basic') this.en = Math.min(this.stats.en, this.en + 2.2); this.ult = Math.min(100, this.ult + (o.src === 'basic' ? .9 : .55) * this.ultK * (this.act === 'ultx' ? 0 : 1)); this.combo++; this.comboT = 3.2; if (this.combo > (G.save.stats.combo || 0)) G.save.stats.combo = this.combo; emit('combo', this.combo); G.combat = 5;
    if (this.passive === 'lightning' && crit && o.src !== 'pas') { const n = nearest(e.pos, 9, new Set([e])); if (n) { fx.bolt(center(e), center(n), 0xffe64a); damage(n, this.stats.pow * .9, { pw: 'lightning', src: 'pas', crit: false }); } }
    if (this.passive === 'light' && (this.lc = (this.lc || 0) + 1) % 5 === 0) { this.heal(this.maxHp * .02); fx.ring(e.pos, 3, 0xfff0a0, .3); for (const q of enemiesIn(e.pos, 3)) if (q !== e) damage(q, this.stats.pow * .5, { pw: 'light', src: 'ally', quiet: 1 }); }
  }
  /** מחזיר: 'dodge' | 'reflect' | 'shield' | 'hit' */
  hurt(d, o = {}) {
    if (this.dead || G.mode !== 'play' || G.ui.cine) return 'dodge';
    if (this.dodgeT > 0 || this.inv > 0) { if (this.dodgeT > .22 && !this.perf) { this.perf = 1; G.slow = .55; G.save.stats.perfect = (G.save.stats.perfect || 0) + 1; emit('perfect'); this.en = Math.min(this.stats.en, this.en + 15); this.ult = Math.min(100, this.ult + 5); G.ui.num(this.mid().add(v3(0, 1, 0)), 'התחמקות מושלמת!', '#8ff0ff', 1.1); sfx('light'); } return 'dodge'; }
    if (this.buffs.reflect && o.proj) return 'reflect'; const src = o.owner || o.proj?.owner || o.src; let red = 1; for (const b of Object.values(this.buffs)) { if (b.red) red *= 1 - b.red; if (b.onHit) b.onHit(src); } d = Math.round(d * red * rand(.92, 1.08)); if (this.busy > 0 && this.power === 'earth') d *= .8;
    if (this.shieldHp > 0) { const a = Math.min(d, this.shieldHp); this.shieldHp -= a; d -= a; G.ui.num(this.mid(), 'נספג', '#9fd8ff', .8); sfx('block'); if (this.shieldHp <= 0) { fx.kill(this.shAura); fx.shell(this.mid(), 2.4, 0xffffff, .3); } if (d <= 0) return 'shield'; }
    d = Math.max(1, Math.round(d)); this.hp -= d; G.fightHurt = true; G.combat = 5; this.ult = Math.min(100, this.ult + 2.5); G.ui.num(this.mid().add(v3(0, .7, 0)), '-' + d, '#ff6a6a', 1.1); G.ui.hurt(d / this.maxHp); sfx('hurt'); G.shake = Math.max(G.shake, .25 + d / this.maxHp); this.model.mat.userData.u.uFlash.value = .5; this.combo = 0;
    if (!this.buffs.stone) { if (o.knock && o.from) { const k = v3(this.pos.x - o.from.x, 0, this.pos.z - o.from.z).normalize().multiplyScalar(o.knock); this.vel.x += k.x; this.vel.z += k.z; } if (o.up) { this.vel.y = o.up; this.air = true; } if (o.knock > 7 || o.up) { this.play('hurt', .4); this.busy = 0; this.lock = Math.max(this.lock, .22); } if (o.st) for (const k in o.st) this.st[k] = { ...(typeof o.st[k] === 'number' ? { t: o.st[k] } : o.st[k]) }; }
    this.inv = Math.max(this.inv, .28); if (this.hp <= 0) this.die(); return 'hit';
  }
  die() { this.ghost = 0; this.hp = 0; this.dead = true; this.play('death', 1.1); sfx('roar'); stopTasks(this); G.darkenT = 0; G.enemyScale = 1; emit('died'); }

  basic(heavy) {
    if (this.busy > .07 || this.lock > 0 || this.dodgeT > 0) { this.queued = heavy ? 'heavy' : 'atk'; this.queueT = .3; return; }
    const B = this.power ? KIT[this.power].basic : NONE, c = this.ctx(null), col = this.power ? POWERS[this.power].c : 0xfff0d0, c2 = this.power ? POWERS[this.power].c2 : 0xffffff; if (this.chainT <= 0) this.chain = 0; this.yaw = c.yaw; const air = this.air && !this.fly;
    if (heavy) return this.heavy(c, col, c2, air, B);
    const i = this.chain % B.clips.length, d = B.sp[i], last = i === B.clips.length - 1; this.play(B.clips[i], d * 1.15); this.busy = d; this.chain = last ? 0 : i + 1; this.lights = last ? 0 : (this.lights || 0) + 1; this.chainT = d + .55; emit('basic', i, last); if (air) { this.vel.y = Math.max(this.vel.y, 1.6); this.hang = .25; }
    if (c.tgt && B.kind === 'melee') { const g = dist2(c.tgt.pos, this.pos) - c.tgt.radius - (B.whip ? 2.6 : 1.1); if (g > .3 && g < 7) this.lunge = { d: c.dir, v: Math.min(26, g / .13), t: .13 }; } else if (B.kind === 'melee') this.lunge = { d: c.dir, v: 5, t: .1 };
    const self = this; run((function* () {
      yield d * .34; if (self.dead) return; const k = self.ctx(null); k.dir = c.dir; k.yaw = c.yaw; sfx('swing', .05);
      if (B.kind === 'melee') { const flip = i % 2; fx.slash(self.mid().add(v3(0, .1, 0)), c.yaw, B.r / 2.7, col, { flip, c2, roll: (flip ? 1 : -1) * rand(.1, .5), tilt: B.clips[i] === 'over' ? .5 : 0 }); if (self.power && B.whip) fx.burst(self.hand().addScaledVector(c.dir, 2.5), 6, col, { dir: c.dir, speed: 9, shape: POWERS[self.power].shape });
        for (let r = 0; r < (B.multi?.[i] || 1); r++) { if (r) yield .08; let n = 0; for (const e of enemiesCone(self.pos, c.dir, B.r, B.half)) { damage(e, k.dmg(B.dm[i]), { pw: self.power, src: 'basic', from: self.pos, knock: last ? 7 : B.knock || 1.5, st: B.st?.(k) }); B.hit?.(k, e); if (e.air) e.vel.y = Math.max(e.vel.y, 4); n++; } if (n) G.hitstop = Math.max(G.hitstop, last ? .05 : .022); } }
      else { const k3 = self.ctx(null); shoot({ pos: k3.o, dir: k3.aim3, speed: B.speed, r: B.r, color: col, c2, look: B.look, pw: self.power, src: 'basic', dmg: k.dmg(B.dm[i]), st: B.st?.(k), knock: last ? 5 : B.knock || 1, pierce: B.pierce, homing: B.homing, tgt: k3.tgt, life: B.life || .9, shape: POWERS[self.power].shape }); sfx(self.power, .1); }
      if (last) B.fin?.(self.ctx(null));
    })(), this);
  }
  heavy(c, col, c2, air, B) { // סיומת לפי מספר המכות הקלות שקדמו לה
    const n = air ? 'air' : Math.min(3, this.chain), self = this, S = { 0: ['מכה כבדה', 'push', .6, 2, 0], 1: ['הנפה', 'raise', .5, 1.3, 10], 2: ['סחרור', 'spin', .5, 1.8, 0], 3: ['ריסוק', 'over', .65, 2.6, 6], air: ['צלילה', 'over', .5, 2.4, 0] }[n]; this.play(S[1], S[2]); this.busy = S[2]; this.chain = 0; this.chainT = 0; emit('heavy', n); if (n !== 0) G.ui.combo(S[0]); if (n === 0 && c.tgt) { const g = dist2(c.tgt.pos, this.pos) - c.tgt.radius - 1.2; if (g > 0 && g < 8) this.lunge = { d: c.dir, v: g / .16, t: .16 }; }
    run((function* () {
      if (n === 'air') { self.vel.y = -32; self.slam = 1; while (self.air && !self.dead) yield 0; self.slam = 0; } else yield S[2] * .4; if (self.dead) return; const st = self.power ? KIT[self.power].basic.st?.(c) : null, o = { pw: self.power, src: 'basic', from: self.pos, knock: 9, up: S[4], st }, D = c.dmg(S[3]); sfx('swing');
      const q = n === 2 || n === 'air' ? self.pos.clone() : v3(self.pos.x + c.dir.x * 2.2, self.pos.y, self.pos.z + c.dir.z * 2.2); let l;
      if (n === 0) { l = enemiesCone(self.pos, c.dir, 4.4, .8); fx.slash(self.mid(), c.yaw, 1.6, col, { c2 }); fx.burst(self.hand(), 16, [col, c2], { dir: c.dir, speed: 16, life: .4 }); } else if (n === 1) { l = enemiesCone(self.pos, c.dir, 4, 1.2); fx.slash(self.mid(), c.yaw, 1.3, col, { c2, roll: 1.4 }); fx.burst(q, 14, [col, c2], { speed: 3, up: 9 }); if (l.length) { self.vel.y = 9; self.air = true; self.hang = .3; } } else if (n === 2) { l = enemiesIn(q, 4.6); fx.slash(self.mid(), c.yaw, 1.5, col, { full: 1, c2, life: .35 }); } else { l = enemiesIn(q, 4.8); fx.explode(q, 4.4, [col, c2]); G.shake = .4; sfx('boom'); }
      for (const e of l) damage(e, D, o); if (l.length) { G.hitstop = .07; G.shake = Math.max(G.shake, .25); }
    })(), this);
  }
  cast(slot) {
    const K = this.power && KIT[this.power][slot]; if (!K) return; if (slot === 'sig' && !this.dead && (this.buffs.burrow || (this.power === 'cosmic' && this.fly > 0))) { this.endBuff('burrow'); this.fly = 0; this.endBuff('air'); return; } if (!this.has(slot)) { G.ui.toast(slot === 'ext' ? 'היכולת הזאת נפתחת ברמה ' + EXT_LV : 'היכולת תיפתח אחרי ניצחון על בוס'); sfx('deny'); return; } if (this.lock > 0 || this.dead) return;
    if (slot === 'ult') { if (this.ult < 100) { G.ui.deny('ult'); sfx('deny'); return; } this.ult = 0; } else { if (this.cds[slot] > 0) { G.ui.deny(slot); sfx('deny', .2); return; } if (this.en < K.en) { G.ui.deny('en'); sfx('deny', .2); return; } this.en -= K.en; const L = G.save.ab[slot] || 1; this.cds[slot] = this.cdOf(slot); }
    const c0 = this.ctx(slot); this.yaw = c0.yaw; this.play(K.clip, K.dur); this.busy = Math.min(K.dur, 1.1) * .85; this.castMove = K.move ?? .15; this.chain = 0; if (this.passive === 'water') this.heal(this.maxHp * .05); emit('cast', slot); const P = POWERS[this.power], self = this; fx.burst(this.hand(), 8, [P.c, P.c2], { speed: 3, life: .4, shape: P.shape }); if (slot === 'ult') { G.slow = .7; fx.ring(this.pos, 6, P.c, .5, { wall: 2 }); fx.pillar(this.pos, 1.2, 14, P.c, .8); G.ui.ultName(K.n, P); sfx('unlock'); this.inv = Math.max(this.inv, .9); } else G.ui.combo(K.n);
    run((function* () { yield K.wind; if (self.dead) return; const c = self.ctx(slot); yield* K.cast(c); })(), { removed: false, timeScale: () => self.dead ? 1 : 1 });
  }
  cdOf(slot) { const L = G.save.ab[slot] || 1; return KIT[this.power][slot].cd * (1 - .05 * (L - 1)) * (1 - this.stats.cd / 100); }
  dodge() { if (this.dodgeCd > 0 || this.lock > 0 || this.dead) return; this.dodgeT = .36; this.dodgeCd = .62; this.perf = 0; this.busy = 0; this.act = null; this.queued = null; const d = this.moveDir(), v = d.lengthSq() ? d : dirOf(this.yaw); this.dodgeD = v; this.yaw = yawOf(v); sfx('dash'); emit('dodge'); const c = this.power ? POWERS[this.power] : { c: 0xffffff, c2: 0xffffff }; fx.burst(this.mid(), 10, [c.c, c.c2], { speed: 3, life: .4, shape: c.shape }); }
  moveDir() { const f = dirOf(this.cam.yaw); return v3(f.x * I.my - f.z * I.mx, 0, f.z * I.my + f.x * I.mx); }

  update(dt) {
    const p = this, ui = G.ui, frozen = ui.open || ui.cine || G.mode !== 'play'; for (const a of drain()) { if (frozen || p.dead) continue; if (a === 'atk') p.basic(); else if (a === 'heavy') p.basic(1); else if (a === 'dodge') p.dodge(); else if (a === 'jump') p.jump(); else if (a === 'ult') p.cast('ult'); else if (a.startsWith('ab')) p.cast(SLOT_KEYS[+a[2]]); else if (a === 'lock') { p.target = p.target ? null : p.pick(35); if (p.target) sfx('ui'); } else emit('key', a); }
    if (I.atk && !frozen && !p.dead && p.busy <= 0) p.basic(); p.queueT -= dt; if (p.queued && p.busy <= .02 && p.queueT > 0 && !frozen) { const q = p.queued; p.queued = null; p.basic(q === 'heavy'); }
    for (const k of ['inv', 'lock', 'busy', 'dodgeCd', 'hover', 'hang', 'comboT', 'chainT', 'shT']) if (p[k] > 0) p[k] -= dt; if (p.comboT <= 0) p.combo = 0; if (p.shT <= 0 && p.shieldHp > 0) { p.shieldHp = 0; fx.kill(p.shAura); } if (p.dodgeT > 0) p.dodgeT -= dt; if (p.fly > 0) { p.fly -= dt; if (p.fly <= 0) p.fly = 0; }
    for (const k in p.cds) if (p.cds[k] > 0) { p.cds[k] -= dt; if (p.cds[k] <= 0) emit('ready', k); } for (const k in p.buffs) { p.buffs[k].t -= dt; if (p.buffs[k].t <= 0) p.endBuff(k); }
    if (!p.dead) { p.en = Math.min(p.stats.en, p.en + (G.combat > 0 ? 8 : 16) * dt); if (G.combat <= 0) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * .035 * dt); if (p.passive === 'nature') p.hp = Math.min(p.maxHp, p.hp + p.maxHp * .009 * dt); }
    let slow = 1; for (const k in p.st) { const s = p.st[k]; s.t -= dt; if (k === 'burn' || k === 'poison') { s.k = (s.k || 0) + dt; if (s.k > .6) { s.k = 0; const i = p.inv; p.inv = 0; const dd = p.dodgeT; p.dodgeT = 0; p.hp = Math.max(1, p.hp - s.dps * .6); G.ui.num(p.mid(), '-' + Math.round(s.dps * .6), k === 'burn' ? '#ff9a5a' : '#a0e05a', .8); fx.burst(p.mid(), 4, k === 'burn' ? 0xff6a2a : 0x7ad04a, { speed: 2 }); p.inv = i; p.dodgeT = dd; } } if (k === 'slow' || k === 'chill') slow = Math.min(slow, s.m ? 1 - s.m : .55); if (k === 'root' || k === 'freeze' || k === 'stun') slow = 0; if (s.t <= 0) delete p.st[k]; } p.slowK = slow;
    // תנועה
    const md = frozen || p.dead ? v3() : p.moveDir(); if (!frozen && !p.dead && md.lengthSq() < .02 && Object.values(p.buffs).some(b => b.auto)) md.copy(dirOf(p.cam.yaw)); const mv = md.length(), surf = !!p.buffs.wave && !inCave(p.pos.x); let spd = (I.sprint && p.busy <= 0 ? 11 : 7) * (1 + p.stats.spd / 100) * slow; for (const b of Object.values(p.buffs)) if (b.speed) spd *= b.speed; if (p.busy > 0) spd *= p.castMove ?? .3; if (p.busy <= 0) p.castMove = .25; if (p.lock > 0) spd = 0; const g0 = terrainAt(p.pos.x, p.pos.z), wet = !inCave(p.pos.x) && g0 < -1.15 && p.pos.y < -.7; p.swim = !surf && wet && groundAt(p.pos.x, p.pos.z, p.pos.y + .7) < -1.15; if (p.swim) spd *= .62;
    const ctl = p.slip && !p.air ? 2.2 : p.air ? 5 : 12;
    if (p.leapS) { const l = p.leapS; l.t += dt; const k = clamp(l.t / l.d), y = lerp(l.a.y, l.b.y, k) + Math.sin(k * Math.PI) * l.h * (1 - k * .3); p.pos.set(lerp(l.a.x, l.b.x, k), y, lerp(l.a.z, l.b.z, k)); p.air = true; p.vel.set(0, k < .5 ? 5 : -9, 0); if (k >= 1) { p.leapS = null; p.pos.y = groundAt(p.pos.x, p.pos.z, p.pos.y + 2); p.air = false; p.vel.set(0, 0, 0); } }
    else {
      if (p.dodgeT > 0) { const v = 17 * smooth(0, .22, p.dodgeT) + 4; p.vel.x = p.dodgeD.x * v; p.vel.z = p.dodgeD.z * v; } else if (p.lunge) { p.vel.x = p.lunge.d.x * p.lunge.v; p.vel.z = p.lunge.d.z * p.lunge.v; p.lunge.t -= dt; if (p.lunge.t <= 0) { p.lunge = null; p.vel.x *= .1; p.vel.z *= .1; } } else { p.vel.x = damp(p.vel.x, md.x * spd, ctl, dt); p.vel.z = damp(p.vel.z, md.z * spd, ctl, dt); }
      p.pos.x += p.vel.x * dt; p.pos.z += p.vel.z * dt; collide(p.pos, p.radius, p.height); const grav = (G.region === 'cosmic' ? 13 : 25) * (p.vel.y < 0 ? 1.15 : 1);
      if (p.fly > 0) { const f = I.jump ? 8 : !G.touch && I.sprint ? -6 : I.my > .2 ? clamp((.24 - p.cam.pitch) * 14, -8, 8) * (Math.abs(p.cam.pitch - .24) > .14 ? 1 : 0) : 0, gy = groundAt(p.pos.x, p.pos.z, p.pos.y + .7); if (p.lift > 0) p.lift -= dt; else p.vel.y = damp(p.vel.y, p.pos.y - gy > 24 && f > 0 ? 0 : p.pos.y - gy < 1.4 ? Math.max(2, f) : f, 5, dt); p.air = true; } else if (p.hover > 0) { p.vel.y = damp(p.vel.y, p.pos.y - groundAt(p.pos.x, p.pos.z, p.pos.y + .7) < 2 ? 2 : 0, 6, dt); p.air = true; } else if (p.hang > 0 && !p.slam) p.vel.y = damp(p.vel.y, Math.max(p.vel.y, 0), 4, dt); else if (p.air) p.vel.y = Math.max(p.buffs.glide && !p.slam ? -2.8 : -34, p.vel.y - grav * dt);
      p.pos.y += p.vel.y * dt; let g = groundAt(p.pos.x, p.pos.z, p.pos.y - Math.min(0, p.vel.y * dt) + (p.air ? .35 : .7)); if (surf) g = Math.max(g, .12);
      if (p.swim) { p.pos.y = damp(p.pos.y, -1.05, 8, dt); p.vel.y = 0; p.air = false; p.jumps = 0; if (mv && Math.random() < dt * 8) fx.burst(v3(p.pos.x, .1, p.pos.z), 2, 0xffffff, { speed: 2, norm: .5, grav: 4 }); }
      else if (p.vel.y <= 0 && (p.pos.y <= g || (!p.air && p.pos.y - g < .55))) { if (p.air) p.land(); p.pos.y = p.pos.y < g && g - p.pos.y < .8 && !p.air ? damp(p.pos.y, g, 30, dt) : g; p.vel.y = 0; p.air = false; p.jumps = 0; } else if (!p.air) { p.air = true; p.coyote = .12; }
      if (p.coyote > 0) p.coyote -= dt; if (!p.air && !inCave(p.pos.x)) { const e = .7, nx = terrainAt(p.pos.x - e, p.pos.z) - terrainAt(p.pos.x + e, p.pos.z), nz = terrainAt(p.pos.x, p.pos.z - e) - terrainAt(p.pos.x, p.pos.z + e), s = Math.hypot(nx, nz) / (2 * e); if (s > 1.35 && Math.abs(p.pos.y - terrainAt(p.pos.x, p.pos.z)) < .6) { const l = Math.hypot(nx, nz); p.vel.x += nx / l * 38 * dt * (s - .6); p.vel.z += nz / l * 38 * dt * (s - .6); } }
    }
    if (mv > .1 && p.busy <= 0 && p.dodgeT <= 0) { if (p.target && !I.sprint && dist2(p.target.pos, p.pos) < 25) p.yaw = dampAng(p.yaw, yawOf(md), 10, dt); else p.yaw = dampAng(p.yaw, yawOf(md), 13, dt); }
    p.speed = p.dodgeT > 0 ? 0 : Math.hypot(p.vel.x, p.vel.z); if (p.lunge) p.speed = 3; if (p.speed > 2 && !p.air && !p.swim) { p.stepD = (p.stepD || 0) + p.speed * dt; if (p.stepD > 2.4) { p.stepD = 0; sfx('step'); if (p.speed > 9) fx.burst(p.pos, 2, 0xd8cbb0, { speed: 1, norm: 1, shape: 'smoke', size: .5, alpha: .4 }); } }
    if (p.act) { p.actT += dt / p.actD; if (p.actT >= 1) { if (p.dead) p.actT = 1; else p.act = null; } } const m = p.model; m.update({ speed: p.speed, air: p.air && !p.fly && !p.hover, vy: p.vel.y, act: p.act, actT: p.actT, fly: p.fly > 0 || p.hover > 0, swim: p.swim, dodge: p.dodgeT > 0 ? 1 - p.dodgeT / .36 : null, dead: p.dead, fight: G.combat > 0 || p.act }, dt); m.root.position.copy(p.pos); m.root.rotation.y = p.yaw; const u = m.mat.userData.u; u.uFlash.value = damp(u.uFlash.value, 0, 12, dt); const inv = p.buffs.invis ? .28 : 1; if (m.mat.opacity !== inv) { m.mat.transparent = inv < 1; m.mat.opacity = inv; m.mat.needsUpdate = true; } u.uTintK.value = damp(u.uTintK.value, p.buffs.stone ? .75 : p.st.freeze || p.st.chill ? .5 : p.st.burn ? .3 : 0, 8, dt); if (p.buffs.stone) u.uTint.value.set(0xb08a5a); else if (p.st.burn) u.uTint.value.set(0xff6a2a); else u.uTint.value.set(0x9fe0ff);
    stepMark(dt); if (p.power && !p.ghost && Math.random() < dt * (G.combat > 0 ? 14 : 5)) { const P = POWERS[p.power], h = p.hand(); fx.part(p.pos.x + rand(-.4, .4), p.pos.y + rand(.4, 1.6), p.pos.z + rand(-.4, .4), 0, 1, 0, Math.random() < .5 ? P.c : P.c2, { life: .7, size: .22, shape: P.shape }); }
  }
  jump() { if (this.lock > 0 || this.slowK === 0) return; if (this.fly) return; const max = this.passive === 'wind' ? 3 : 2; if (this.air && this.coyote <= 0 && this.jumps === 0) this.jumps = 1; if (this.jumps >= max) return; this.vel.y = (this.jumps ? 9.4 : 10) * (this.buffs.beast ? 1.4 : this.buffs.glide ? 1.5 : 1); this.jumps++; this.coyote = 0; this.air = true; this.swim = false; if (this.pos.y < -.5) this.pos.y = -.4; sfx('jump'); if (this.jumps > 1) { const c = this.power ? POWERS[this.power].c : 0xffffff; fx.ring(this.pos, 1.8, c, .3); if (this.busy <= 0) this.play('spin', .3); } emit('jump'); }
  land() { if (this.vel.y < -9) { sfx('land'); fx.burst(this.pos, 8, 0xd8cbb0, { speed: 3, flat: 1, norm: 1, shape: 'smoke', size: .7, alpha: .5 }); } if (this.passive === 'earth' && this.vel.y < -7) { fx.ring(this.pos, 4.5, 0xc98a4b, .4, { wall: .6 }); sfx('earth'); G.shake = Math.max(G.shake, .2); for (const e of enemiesIn(this.pos, 4.5)) damage(e, this.stats.pow * 1.5, { pw: 'earth', src: 'ally', up: 5 }); } }

  camera(dt) {
    const c = this.cam, s = (G.settings.sens || 1) * .0023; if (!G.ui.open && !G.ui.cine) { c.yaw -= I.lx * s; c.pitch = clamp(c.pitch + I.ly * s * (G.settings.invert ? -1 : 1), -.6, 1.25); } if (G.touch && !this.target && !G.ui.open && !I.lx && Math.abs(I.mx) > .15) c.yaw -= I.mx * dt * (I.sprint ? 1.25 : .85); I.lx = I.ly = 0; const t = this.target; if (t && alive(t) && !G.ui.open) { const y = yawOf(v3(t.pos.x - this.pos.x, 0, t.pos.z - this.pos.z)); c.yaw = dampAng(c.yaw, y, 5, dt); }
    let D = G.camDist || 6.5; if (G.boss && !G.boss.dead && !G.boss.dormant) D += 1.5 + G.boss.radius * 1.1; c.d = damp(c.d, D, 4, dt); const f = dirOf(c.yaw), cp = Math.cos(c.pitch), h = this.fly ? 1.7 : 1.75; c.fy = c.fy === undefined || Math.abs(c.fy - this.pos.y) > 9 ? this.pos.y : damp(c.fy, this.pos.y, this.air ? 9 : 16, dt); const fx0 = this.pos.x - f.z * .55, fz0 = this.pos.z + f.x * .55, fy = c.fy + h; let k = 1; for (let i = 1; i <= 12; i++) { const q = i / 12; if (!camClear(fx0 - f.x * cp * c.d * q, fy + Math.sin(c.pitch) * c.d * q, fz0 - f.z * cp * c.d * q)) { k = Math.max(.14, (i - 1.4) / 12); break; } } c.k = k < (c.k ?? 1) ? k : damp(c.k ?? 1, k, 4, dt); const d = c.d * c.k;
    const C = G.camera; C.position.set(fx0 - f.x * cp * d, fy + Math.sin(c.pitch) * d, fz0 - f.z * cp * d); const T = v3(fx0, fy + .1, fz0); if (G.shake > 0) { const a = G.shake * G.shake * .5 * (G.settings.shake ?? 1); C.position.x += rand(-a, a); C.position.y += rand(-a, a); C.position.z += rand(-a, a); G.shake = Math.max(0, G.shake - dt * 1.7); } C.lookAt(T); const fov = (innerWidth < innerHeight ? 74 : 58) + clamp((this.speed - 8) * 1.4, 0, 9) + (this.dodgeT > 0 ? 5 : 0); if (Math.abs(C.fov - fov) > .05) { C.fov = damp(C.fov, fov, 6, dt); C.updateProjectionMatrix(); } this.model.root.visible = d > 1.1 && !this.ghost;
  }
}
