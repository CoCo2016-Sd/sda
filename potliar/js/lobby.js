// מסך הבית: אי מרחף, הגיבור שלך ואור של צהריים. משמש גם את מסך הפתיחה וגם את התפריט בתוך המשחק
import { THREE, G, TAU, damp, clamp, rand } from './core.js';
import { Geo, mesh, makeMat, U } from './geo.js';
import { flora, skyDome } from './world.js';
import { heroModel } from './models.js';
import { POWERS } from './data.js';
import { disposeModel } from './combat.js';

let S = null, hero = null, key = '', act = null, aT = 0, T = 3, yaw = 0, want = 0, t = 0, drag = 0;
const col = new THREE.Color(0xffc83a), wc = new THREE.Color(0xffc83a);
function build() {
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, .1, 1500), sky = skyDome(), u = sky.material.uniforms; u.uTop.value.set(0x1668e8); u.uBot.value.set(0x9fe0ff); u.uSun.value.set(-.5, .55, .35); for (const k of ['uNight', 'uAur', 'uNeb', 'uCave', 'uAsh']) u[k].value = 0; sc.add(sky); sc.fog = new THREE.Fog(0xa6dcfa, 40, 170);
  const sun = new THREE.DirectionalLight(0xffeccb, 3.3); sun.position.set(-7, 11, 9); sun.castShadow = G.quality !== 'low'; sun.shadow.mapSize.setScalar(G.lite ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; const rim = new THREE.PointLight(0xffffff, 16, 9, 1.8); rim.position.set(2.2, 2.6, -2.6); const fill = new THREE.DirectionalLight(0xffe6d0, 1.5); fill.position.set(3, 2.5, 9); sc.add(new THREE.HemisphereLight(0xd8ecff, 0x9a9a86, 1.7), sun, rim, fill);
  // האי
  const g = new Geo(), ring = makeMat({ plain: 1 }); g.lathe([[0, -9], [1.2, -7.5], [2, -5.4], [4.2, -3.2], [5.6, -1.5], [6.8, -.5], [7.1, -.2]], 0x8a6a58, { c2: 0xc09a78, seg: 22, jitter: .035 }).lathe([[6.9, -.75], [7.5, -.38], [7.3, -.1], [6.2, 0], [0, .02]], 0x4a9a34, { c2: 0x7cc848, seg: 40, k: 0 }); for (let i = 0; i < 16; i++) { const a = i * .77, r = 6.9 + (i % 3) * .2; g.leaves(Math.cos(a) * r, -.45, Math.sin(a) * r, .55 + (i % 4) * .1, 0x2f8a30, 0x8fd048, 7); }
  g.cyl(2.25, 2.4, .22, 0xe8dcc4, { p: [0, .08, 0], seg: 44 }).cyl(1.75, 1.85, .16, 0xc2ab8a, { p: [0, .24, 0], seg: 44 }); for (let i = 0; i < 6; i++) { const a = .5 + i / 6 * TAU; if (Math.sin(a) > .5) continue; g.cyl(.2, .26, .9 + (i % 2) * .5, 0xe6d6b8, { p: [Math.cos(a) * 3.2, .5, Math.sin(a) * 3.2], seg: 10 }); }
  sc.add(mesh(g)); const rg = mesh(new Geo().tor(1.5, .035, 0xffffff, { r: [Math.PI / 2, 0, 0], p: [0, .33, 0], glow: .7, seg: 60 }).tor(2.32, .03, 0xffffff, { r: [Math.PI / 2, 0, 0], p: [0, .2, 0], glow: .5, seg: 60 }), ring, false); sc.add(rg);
  for (const [n, x, z, s, r] of [['oak', -4.4, -3.1, .82, 1], ['pine', 4.6, -3, .78, 0], ['pine', 3.2, -4.8, .95, 2], ['birch', -2.4, -5.3, .85, .4], ['oak', 5.9, -1, .5, 3], ['bush', -4.9, -.4, .8, 0], ['bush', 4.4, -.9, .7, 1], ['bush', -3.1, -2.9, .7, 2], ['flowers', -3.3, 1.5, .8, 0], ['flowers', 3.1, 1.9, .8, 1], ['flowers', -4.7, 1.3, .8, 2], ['flowers', 4.6, .9, .9, 3], ['flowers', 2.3, -2.6, .8, 0], ['rock', 5.3, 1.1, .55, 1], ['rock', -5.8, -1.9, .6, 2], ['crystal', -5.6, .9, .45, 1], ['crystal', 6, -2.3, .5, 2]]) { const m = mesh(flora(n)); m.position.set(x, .02, z); m.scale.setScalar(s); m.rotation.y = r; sc.add(m); }
  // איים רחוקים ועננים
  const isles = []; for (const [x, y, z, s] of [[-30, 4, -46, 1.5], [27, 9, -60, 1.7], [46, -5, -52, 1.2], [-52, 14, -80, 2.2]]) { const q = new THREE.Group(), i = new Geo().lathe([[0, -7], [1.5, -5], [3.6, -2.2], [5, -.4]], 0x8a6a68, { c2: 0xc8a488, seg: 14, jitter: .08 }).lathe([[4.8, -.6], [5.4, -.1], [0, .3]], 0x4a9a34, { c2: 0x8ad04c, seg: 20 }); for (let k = 0; k < 4; k++) i.leaves(Math.cos(k * 2) * 2.6, 1.6, Math.sin(k * 2) * 2.4, 1.5, 0x2f8a30, 0xa0dc4a, 8); if (s > 1.6) i.cyl(1.1, 1.2, 5, 0xe6d6b8, { p: [0, 2.4, 0] }).cone(1.6, 2.8, 0x2558c4, { p: [0, 6.2, 0], seg: 12, c2: 0x4f9cf4 }); q.add(mesh(i, undefined, false)); q.position.set(x, y, z); q.scale.setScalar(s); q.y = y; isles.push(q); sc.add(q); }
  const cg = new Geo(); for (let c = 0; c < 9; c++) for (let i = 0; i < 6; i++) { const a = c / 9 * TAU + .3, R = 34 + (c * 7 % 5) * 7; cg.sph(3 + Math.sin(i * 2.6 + c) * 1.5, 0xc8dcf6, { c2: 0xffffff, p: [Math.cos(a) * R + (i - 2.5) * 3.1, -13 + Math.sin(i * 1.9) * 1 + (c % 3) * 2, Math.sin(a) * R + Math.cos(i * 4) * 2], s: [1.2, .72, 1], glow: .22, seg: 14 }); } const cl = mesh(cg, ring.clone && makeMat({ plain: 1 }), false); cl.receiveShadow = false; sc.add(cl);
  const sp = []; const sg = new THREE.SphereGeometry(.03, 6, 5); for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ transparent: true })); m.a = rand(TAU); m.r = rand(1.2, 3.6); m.h = rand(3.4); m.v = rand(.2, .6); sp.push(m); sc.add(m); }
  S = { sc, cam, rim, ring, isles, sp };
}
export const lobby = {
  get on() { return !!S && G.view?.scene === S.sc; }, off: 0, top: 0,
  open(look, power) { if (!S) build(); G.view = { scene: S.sc, camera: S.cam }; this.set(look, power); },
  set(look, power) { const k = JSON.stringify(look) + power; if (k === key && hero) return; if (hero) { S.sc.remove(hero.root); disposeModel(hero); } const first = !key; key = k; const P = POWERS[power]; hero = heroModel(look, power, P?.c); hero.root.position.y = .32; S.sc.add(hero.root); wc.set(P ? P.c : 0xffc83a); if (first) col.copy(wc); T = 4; if (!first) this.play('raise', .8); },
  play(n, d = 1) { act = n; aT = 0; lobby.d = d; }, close() { G.view = null; },
  drag(dx) { want += dx * .011; drag = 2.5; }, face() { want = 0; },
  /** side: כמה להזיז את הדמות הצידה כדי לפנות מקום לכרטיסים */
  step(dt) {
    if (!S) return; t += dt; const c = S.cam, w = innerWidth, h = innerHeight, port = w < h, o = this.off, st = this.top; c.aspect = w / h; c.fov = port ? 40 : 34; const d = port ? 7.4 : 6; c.position.set(Math.sin(t * .17) * .35, 1.72 + Math.sin(t * .23) * .08, d); c.lookAt(0, (port ? .75 + o : 1.22) + st, 0); c.updateProjectionMatrix(); if (!port && o) c.setViewOffset(w, h, o * w, 0, w, h); else c.clearViewOffset();
    col.lerp(wc, 1 - Math.exp(-dt * 4)); S.rim.color.copy(col); S.ring.userData.u.uGlowC.value.copy(col); S.isles.forEach((q, i) => { q.position.y = q.y + Math.sin(t * .4 + i * 2) * .6; }); for (const m of S.sp) { m.h += dt * m.v; if (m.h > 3.6) m.h = .2; m.position.set(Math.cos(m.a + t * .12) * m.r, m.h, Math.sin(m.a + t * .12) * m.r); m.material.color.copy(col).lerp(new THREE.Color(1, 1, 1), .35); m.material.opacity = clamp(m.h * 2) * clamp((3.6 - m.h) * 1.4); }
    if (!hero) return; if (drag > 0) drag -= dt; else want = damp(want, Math.round(want / TAU) * TAU, 2, dt); yaw = damp(yaw, want, 9, dt); hero.root.rotation.y = yaw + Math.sin(t * .5) * .1 + (port ? 0 : .12); T -= dt; if (T <= 0 && !act) { T = rand(6, 9); this.play(['victory', 'sign', 'snap'][Math.random() * 3 | 0], 1.5); } if (act) { aT += dt / this.d; if (aT >= 1) act = null; } hero.update({ speed: 0, act, actT: aT, fight: false }, dt);
  },
};
