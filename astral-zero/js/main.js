// Boot, title screen, awakening questionnaire, main loop, clash events, adaptive quality.
import * as THREE from 'three';
import { G, clamp, damp, rand, on, emit, dist2 } from './util.js';
import { initRender, renderFrame, updateSky, scene, sunLight, hemi, cam, U, mood, decayFx, setQuality, setScale, getScale, Q, sunDir, kick } from './render.js';
import * as T from './terrain.js';
import { buildWorld, updateWorld, setZoneVisible, world } from './world.js';
import * as F from './fx.js';
import { Player } from './player.js';
import { updateCamps, clearEnemies, Enemy } from './enemies.js';
import { initInput, I, onPress, taken, clearInput, lockPointer, unlockPointer } from './input.js';
import { updateCam, cine, skipCine, snapCam, C } from './camera.js';
import { initAudio, updateMusic, sfx, setVol } from './audio.js';
import * as UI from './ui.js';
import * as QS from './quests.js';
import { V3, mid } from './combat.js';
import { INTRO } from './data.js';
const $ = UI.$; G.settings = { q: 2, music: .55, sfx: .8, sens: 1, shake: 1, ts: 1, inv: false, auto: true }; try { Object.assign(G.settings, JSON.parse(localStorage.getItem('astral-zero-settings') || '{}')); } catch { /* storage blocked */ }
G.clock = .755; G.region = 'meadow';
async function boot() {
  const cv = $('#game'); let r; try { r = initRender(cv); } catch { $('#loadt').textContent = 'הדפדפן הזה לא תומך ב־WebGL2, והמשחק צריך אותו.'; return; }
  if (matchMedia('(pointer:coarse)').matches) { I.touch = true; document.body.classList.add('touch'); if (G.settings.auto) G.settings.q = 1; } setQuality(G.settings.q); const it = buildWorld(); let n = 0; for (;;) { const s = it.next(); if (s.done) break; $('#loadt').textContent = s.value; $('#loadb').style.scale = ++n / 9 + ' 1'; await new Promise(f => setTimeout(f, 20)); }
  F.initFx(); UI.initUI(); UI.applyTouch(); initInput(cv, $('#touch')); G.save = QS.loadGame() || QS.newSave(); G.saved = !!QS.loadGame(); G.player = new Player(G.saved ? G.save : { ...QS.newSave(), look: {} }); QS.spawnPeople(); QS.refreshLocks(); title(); $('#loading').classList.add('gone'); setTimeout(() => $('#loading').remove(), 900); requestAnimationFrame(loop);
}
/* ---------- title ---------- */
const TX = 14, TZ = 262;
function title() {
  G.mode = 'title'; G.clock = .752; const P = G.player; P.pos.set(TX, T.terrainHeight(TX, TZ), TZ); P.yaw = Math.PI + .25; P.poseName = 'title'; P.scarf.fresh = true; setZoneVisible(null); $('#title').hidden = false; $('#cont').hidden = !G.saved; if (G.saved) $('#cont span').textContent = `רמה ${G.save.lvl} · ${QS.step().t}`;
  $('#cont').onclick = () => { if (I.touch) UI.goFull(); initAudio(); sfx('quest'); UI.fade(() => begin()); }; $('#new').onclick = () => { initAudio(); sfx('ui'); if (G.saved && !$('#new').dataset.sure) { $('#new').dataset.sure = 1; $('#new').firstChild.textContent = 'למחוק את השמירה ולהתחיל?'; return; } if (I.touch) UI.goFull(); create(); }; $('#title').onpointerdown = () => { initAudio(); setVol(G.settings.music, G.settings.sfx); };
}
function titleCam(t) { const y = T.terrainHeight(TX, TZ), k = Math.sin(t * .1) * .35; cam.fov = innerWidth < innerHeight ? 62 : 44; cam.updateProjectionMatrix(); cam.position.set(TX + 1.1 + k, y + 1.05, TZ + 4.6); cam.lookAt(TX + (innerWidth < innerHeight ? .1 : 1.5) + k * .3, y + 3.0, TZ - 8); }
/* ---------- creation: three questions quietly decide the power ---------- */
const QN = [
  ['מה היה שם, לפני האור?', [['שקט', { void: 2, frost: 1 }], ['רעם', { storm: 2, flame: 1 }], ['שיר', { lumen: 2, chrono: 1 }]]],
  ['משהו רודף אחריך. מה עושים?', [['מסתובבים אליו', { flame: 2, lumen: 1 }], ['נעלמים', { void: 1, storm: 2 }], ['מחכים לו', { frost: 2, chrono: 1 }]]],
  ['ממה הכי קשה להיפרד?', [['מרגע אחד', { chrono: 3 }], ['מהכעס', { flame: 2, storm: 1 }], ['ממישהו', { lumen: 2, frost: 1 }], ['משום דבר', { void: 3 }]]],
];
function create() {
  $('#title').hidden = true; const o = $('#create'); o.hidden = false; const sc = {}, look = { hair: '#33344e', style: 'spiky', skin: '#ffe2cc', body: 'a' }; let i = 0;
  const looks = () => { const P = G.player; G.turn = true; P.s.look = look; const sw = (k, L) => L.map(([v, c]) => `<button data-k="${k}" data-v="${v}" class="${look[k] === v ? 'on' : ''}" ${c ? `style="background:${c}" aria-label="${c}"` : ''}>${c ? '' : { spiky: 'פרוע', neat: 'חלק', long: 'ארוך', pony: 'קוקו', a: 'רחבה', b: 'צרה' }[v]}</button>`).join(''); const cs = L => L.map(c => [c, c]); o.innerHTML = `<div class="look"><h2>מי מתעורר?</h2><p>גזרה</p><div class="sw">${sw('body', [['a'], ['b']])}</div><p>שיער</p><div class="sw">${sw('style', [['spiky'], ['neat'], ['long'], ['pony']])}</div><div class="sw c">${sw('hair', cs(['#33344e', '#e8e4ea', '#8e2418', '#c98a3a', '#3a6a9a', '#d98ab0', '#4a3526']))}</div><p>עור</p><div class="sw c">${sw('skin', cs(['#ffe2cc', '#f6cba8', '#c98f68', '#8c5a3e']))}</div><button class="go">לפקוח עיניים</button></div>`; o.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { look[b.dataset.k] = b.dataset.v; P.setLook(); sfx('ui'); looks(); }); o.querySelector('.go').onclick = fin; };
  const ask = () => { o.innerHTML = `<div class="ask"><h2>${QN[i][0]}</h2>${QN[i][1].map((a, k) => `<button data-a="${k}">${a[0]}</button>`).join('')}</div>`; o.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { sfx('light', null, .6); const m = QN[i][1][+b.dataset.a][1]; for (const k in m) sc[k] = (sc[k] || 0) + m[k]; if (++i < QN.length) ask(); else { G.player.poseName = 'idle'; G.player.yaw = -.25; G.player.scarf.fresh = true; G.player.setLook(); looks(); } }); };
  const fin = () => { const top = Math.max(...Object.values(sc)), c = Object.keys(sc).filter(k => sc[k] === top); G.turn = false; G.save = QS.newSave({ look, hidden: c[(Math.random() * c.length) | 0] }); G.saved = false; o.hidden = true; sfx('quest'); UI.fade(() => begin(true)); }; ask();
}
function begin(fresh) {
  const s = G.save, old = G.player; old.ch.dispose(); old.scarf.dispose(); old.trail.m.removeFromParent(); const P = G.player = new Player(s); G.mode = 'play'; G.clock = s.clock; $('#title').hidden = true; $('#hud').hidden = false; const z = T.zoneOf(P.pos.x); setZoneVisible(z); P.scarf.fresh = true; UI.hud(); QS.refreshLocks(); G.zoom = 6.6; clearInput(); lockPointer(); $('#touch').hidden = false; saveLoop();
  if (fresh) { P.pos.set(0, T.groundAt(0, 412), 412); P.yaw = Math.PI; P.poseName = 'down'; G.letter = true; const p = P.pos, y = p.y; cine([...INTRO.map((l, i) => ({ t: 3.3, free: 1, lin: 1, p: [k => [-60 + k * 14, 60, 330], k => [40, 26 + k * 8, 150 - k * 20], k => [-20 + k * 10, 24, 60], k => [-390, 34 - k * 6, 130], k => [10 - k * 2, y + 16 - k * 5, 440 - k * 8]][i], l: [() => [40, 190, -300], () => [0, 60, -90], () => [0, 50, -90], k => [-548, 40, 60], () => [0, y, 408]][i], fov: [54, 50], on: () => UI.sub(l) })), { t: 3, p: k => [1.2 - k * .4, y + 1.6 - k * .7, 410 - k * .2], l: () => [0, y + .4, 412.8], fov: [48, 42], on: () => UI.sub('') }, { t: 2.2, p: k => [1.8, y + .9 + k * .5, 408.5], l: k => [0, y + .5 + k * .8, 412], fov: [46, 46], on: () => { P.poseName = 'kneel'; UI.sub('...איפה אני?', '?'); } }], () => { UI.sub(''); P.poseName = null; G.letter = false; snapCam(Math.PI); QS.startStep(); UI.hint('WASD לתנועה · עכבר למבט · רווח לקפיצה · Shift לזינוק ולריצה', 'גרירה משמאל: תנועה, ורחוק יותר: ריצה. גרירה מימין: מבט.', 10); }); }
  else { snapCam(P.yaw); QS.startStep(); }
}
let saver; function saveLoop() { clearInterval(saver); saver = setInterval(() => { if (G.mode === 'play' && !G.combat && !G.busy) QS.saveGame(true); }, 20000); } addEventListener('pagehide', () => { if (!G.reloading && G.save && G.mode !== 'title' && !G.combat) QS.saveGame(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden && !G.reloading && G.mode === 'play') QS.saveGame(true); });

/* ---------- global keys ---------- */
onPress(a => {
  if (G.mode === 'title') return; if (G.mode === 'menu') { if (['pause', 'menu', 'map', 'quests'].includes(a)) UI.closeMenu(); return; } if (G.mode !== 'play') return;
  if (G.qte) { if (['attack', 'heavy', 'jump', 'ok', 'use'].includes(a)) G.qte.v += .075; return; }
  if (G.busy) { if (['use', 'attack', 'jump', 'ok'].includes(a)) { if (UI.advanceDialog()) return; } if ((a === 'pause' || a === 'jump') && C.cine && !G.hold && G.time - (G.skipT || -9) < 1.5) skipCine(); else if (C.cine && !G.hold && (a === 'pause' || a === 'jump')) { G.skipT = G.time; UI.quick('שוב לדילוג'); } return; }
  if (a === 'menu' || a === 'pause') UI.openMenu(); if (a === 'lostlock') UI.openMenu('set'); if (a === 'map') UI.openMenu('map'); if (a === 'quests') UI.openMenu('quests');
}); $('#dialog').addEventListener('click', e => { if (!e.target.closest('button')) UI.advanceDialog(); }); $('#mbtn').onclick = () => UI.openMenu(); $('#mm').onclick = () => { if (I.touch) UI.openMenu('map'); }; $('#game').addEventListener('click', () => { if (G.busy) UI.advanceDialog(); });
/* ---------- boss weapon clash: mash to win ---------- */
on('clash', b => { const P = G.player; G.qte = { b, v: .45, t: 0 }; b.cancel(); b.queue = []; b.set('hurt', 9); P.inv = 9; P.set('parry'); G.busy = false; const a = Math.atan2(P.pos.x - b.pos.x, P.pos.z - b.pos.z); P.yaw = a + Math.PI; const m = mid(b).lerp(V3(P.pos.x, P.pos.y + 1.4, P.pos.z), .6); G.qte.m = m; sfx('clash'); UI.quick('התנגשות!'); F.impact({ stop: .12, shake: 1, fx: { neg: 1, ab: 1.4, color: P.color } }); });
function updateQte(dt) { const q = G.qte, P = G.player, b = q.b; q.t += dt; q.v -= dt * .24; P.t = 0; P.inv = 1; b.t = 0; UI.qte(q.v); F.sparks(q.m, Math.random() < q.v ? P.color : b.c, 5, 18); if (Math.random() < .3) F.ring(q.m, 4, Math.random() < q.v ? P.color : b.c, .25, { h: 0, rot: [rand(3), rand(3), 0] }); if (Math.random() < .2) sfx('clash', null, .5); F.impact({ shake: .45, fx: { lines: .7, ab: .4 } }); if (q.t > 2.6 || q.v >= 1 || q.v <= 0) { const win = q.v > .5; G.qte = null; UI.qte(null); P.set('free'); P.inv = 1; F.orb(q.m, 8, win ? P.color : b.c, .5); F.ring(q.m, 12, win ? P.color : b.c, .5, { h: -1 }); F.impact({ stop: .15, shake: 1.3, fx: { neg: 1, flash: .5, ab: 1.6 } }); sfx('boom'); if (win) { b.damage(Math.round(P.stats.atk * 9), { at: q.m, crit: true, src: 'ab' }); if (!b.dead) { b.poise = 0; b.breakPoise(4.5); } P.control(1.5); UI.quick('ההתנגשות נשברה!'); } else { b.set('chase'); b.cd = 1; P.inv = 0; P.damage(b.dmg * .8, b.pos, { kb: 13 }); } } }

/* ---------- loop ---------- */
let last = 0, reg = '', acc = 0, fr = 0, slowN = 0; const foc = new THREE.Vector3(); 
export function tick(rdt) {
  let ts = 1; if (G.stop > 0) { G.stop -= rdt; ts = .04; } else if (G.slowT > 0) { G.slowT -= rdt; ts = G.slow; } const dt = rdt * ts; G.dt = dt; G.time += dt; U.time.value += dt; if (G.stasis > 0) G.stasis -= dt; const P = G.player, play = G.mode === 'play';
  if (G.mode === 'title') { P.pos.y = T.terrainHeight(P.pos.x, P.pos.z); P.vel.set(0, 0, 0); P.speed = 0; P.state = 'free'; if (G.turn) P.yaw += rdt * .5; P.animate(rdt); if (G.turn) { const y = P.pos.y; cam.fov = innerWidth < innerHeight ? 52 : 38; cam.updateProjectionMatrix(); const s = innerWidth < innerHeight ? 0 : .8; cam.position.set(P.pos.x + 1.2, y + 1.6, P.pos.z + 3.9); cam.lookAt(P.pos.x + s, y + (s ? 1.05 : .55), P.pos.z); } else titleCam(G.time); U.time.value += 0; }
  if (play) { if (!G.busy) G.clock = (G.clock + dt / 900) % 1; if (G.hold > 0) { P.t += rdt; P.animate(rdt); } else { if (G.qte) { updateQte(rdt); P.animate(rdt); } else P.update(dt); if (!C.cine || G.letter) for (const e of G.enemies) e.update(G.qte ? 0 : dt); updateCamps(dt); } QS.updateQuests(dt, () => taken('use')); updateCam(dt, rdt); }
  const z = T.zoneOf(P.pos.x), r = T.regionAt(P.pos.x, P.pos.z); G.region = r; mood.zone = z; if (play && r !== reg && !G.letter && !G.busy) { reg = r; UI.region(T.ZONES[r] || T.REGIONS[r]); }
  foc.copy(C.cine && !G.hold ? cam.position : P.pos); if (C.cine && !z) foc.set(cam.position.x, P.pos.y, cam.position.z); updateSky(rdt, z ? 'meadow' : r, z ? T.ZONES[z] : null, dist2(cam.position.x, cam.position.z, P.pos.x, P.pos.z) > 40 ? foc : P.pos); updateWorld(dt, dist2(cam.position.x, cam.position.z, P.pos.x, P.pos.z) > 40 ? cam.position : P.pos, sunLight, hemi, scene.fog); F.updateFx(G.hold > 0 ? rdt : dt, rdt); decayFx(rdt); if (play) { if (P.speed > 11.5) kick({ lines: clamp((P.speed - 11.5) / 22) * .5 }); UI.updateHud(rdt); } updateMusic(rdt);
}
function loop(t) {
  requestAnimationFrame(loop); const rdt = Math.min(.05, (t - last) / 1000 || .016); const raw = t - last; last = t; if (G.mode === 'menu') { updateMusic(rdt); if (++fr % 3 === 0) renderFrame(); return; } tick(rdt); renderFrame();
  if (G.settings.auto && !document.hidden && raw < 400) { acc += raw; if (++slowN >= 90) { const ms = acc / slowN; acc = slowN = 0; if (ms > 27 && getScale() > .62) setScale(getScale() - .14); else if (ms > 34 && Q.level > 0) setQuality(Q.level - 1); else if (ms < 17.5 && getScale() < 1) setScale(Math.min(1, getScale() + .07)); } }
}
window.__az = { G, T, QS, F, C, UI, tick, renderFrame, world, Enemy, cam }; // debugging / automated tests
boot();
