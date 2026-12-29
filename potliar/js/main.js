// POTLIAR – לולאה ראשית, מסך פתיחה וזרימת המשחק
import { THREE, G, clamp, damp, v3, rand, on, stepTasks, dirOf, yawOf, dist2, run } from './core.js';
import { EffectComposer } from '../lib/pp/EffectComposer.js';
import { RenderPass } from '../lib/pp/RenderPass.js';
import { UnrealBloomPass } from '../lib/pp/UnrealBloomPass.js';
import { OutputPass } from '../lib/pp/OutputPass.js';
import { U } from './geo.js';
import * as fx from './fx.js';
import { W, buildWorld, stepEnv, setGrassLight, groundAt, terrainAt, inCave } from './world.js';
import { REGIONS, RKEYS, POWERS, BOSSES } from './data.js';
import { LOOKS, heroModel } from './models.js';
import { Player } from './player.js';
import { initInput, pollInput, requestLock, I, press, drain } from './input.js';
import { initAudio, setVolumes, sfx } from './audio.js';
import { ui } from './ui.js';
import { icon } from './icons.js';
import { openSelect, stepSelect } from './select.js';
import { stepProjs, stepZones, stepAllies, disposeModel, clearCombat } from './combat.js';
import { stepEnemies } from './enemies.js';
import { X, initExplore, step as stepExplore, use, teleport, resetAll } from './explore.js';
import { newSave, loadSave, writeSave, loadSettings, bindProgress, checkMain, mainStep } from './progress.js';

const $ = i => document.getElementById(i), qs = new URLSearchParams(location.search), cv = $('cv'), scr = $('screen');
let ren, comp, rp, bloom, scale = 1, raf = 0, titleT = 0, ftA = 0, ftN = 0, saveT = 0, titleHero = null, deadT = 0;
const load = (t, m) => { const b = scr.querySelector('#load i'); if (b) { b.style.transform = `scaleX(${t})`; scr.querySelector('#load p').textContent = m; } };

async function boot() {
  scr.innerHTML = '<div id="load"><h1>POTLIAR</h1><div class="bar"><i></i></div><p>מתחילים</p></div>'; G.settings = loadSettings(); G.ui = ui; if (matchMedia('(pointer:coarse)').matches) { G.touch = true; document.body.classList.add('touch'); }
  try { ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch (e) { scr.innerHTML = '<div id="load"><h1>POTLIAR</h1><p>הדפדפן הזה לא מצליח להפעיל גרפיקה תלת־ממדית. כדאי לנסות בכרום, אדג׳ או ספארי מעודכנים, ולוודא שהאצת חומרה פעילה.</p></div>'; return; }
  const q = qs.get('q') || G.settings.quality, gl = ren.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'), gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ''; G.quality = q !== 'auto' ? q : /swiftshader|llvmpipe|software/i.test(gpu) ? 'low' : G.touch || /intel.*(hd|uhd)/i.test(gpu) ? 'med' : 'high'; G.viewFar = { low: 250, med: 340, high: 440 }[G.quality];
  ren.shadowMap.enabled = G.quality !== 'low'; ren.shadowMap.type = THREE.PCFShadowMap; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05; ren.setClearColor(0x1d1323);
  G.scene = new THREE.Scene(); G.scene.fog = new THREE.Fog(0xb9dcea, 80, G.viewFar); G.camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, .15, 1200); const pts = fx.initParticles(); pts.userData.fx = 1; G.scene.add(pts); fx.initLights(G.scene);
  G.save = newSave('', { skin: 0, hair: 0, style: 1, robe: 0 }); G.save.clock = .06; G.player = new Player();
  await buildWorld(G.scene, load); load(.95, 'מעירים את השומרים'); await new Promise(r => setTimeout(r, 16)); ui.init(); ui.maps(); initInput(cv, ui); bindProgress(); events(); size(); addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 350)); G.region = 'academy'; stepEnv(0, true); setGrassLight(); load(1, '');
  if (G.quality !== 'low' && !(G.touch && q === 'auto')) { comp = new EffectComposer(ren, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: G.quality === 'high' ? 4 : 2 })); rp = new RenderPass(G.scene, G.camera); bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .3, .5, .95); comp.addPass(rp); comp.addPass(bloom); comp.addPass(new OutputPass()); size(); }
  title(); document.addEventListener('visibilitychange', () => { if (document.hidden) { writeSave(); if (G.mode === 'play' && !ui.open) ui.show('pause'); } }); addEventListener('pagehide', () => writeSave());
  let last = performance.now(); const loop = n => { raf = requestAnimationFrame(loop); const dt = clamp((n - last) / 1000, 0, .1); last = n; if (G.manual) return; frame(dt); perf(dt); }; raf = requestAnimationFrame(loop); G.ready = 1;
}
function size() { const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, comp ? { low: 1, med: 1.35, high: 1.75 }[G.quality] : G.touch ? 2 : 1.25) * scale; ren.setPixelRatio(pr); ren.setSize(w, h, false); if (comp) { comp.setPixelRatio(pr); comp.setSize(w, h); } G.camera.aspect = w / h; G.camera.updateProjectionMatrix(); fx.setPointScale(h * pr); }
function perf(dt) { // התאמת רזולוציה אוטומטית לקצב
  if (document.hidden || G.time < 4 || G.settings.quality !== 'auto') return; ftA += dt; if (++ftN < 90) return; const a = ftA / ftN; ftA = ftN = 0; const lo = G.touch ? .6 : .5;
  if (perf.was) { if (a > perf.was * .93) { scale = perf.sc; perf.hold = 8; size(); } perf.was = 0; } // ההקטנה לא עזרה: הקצב מוגבל ממקום אחר, אז מחזירים חדות
  else if (perf.hold > 0) perf.hold--;
  else if (a > 1 / 42 && scale > lo) { perf.was = a; perf.sc = scale; scale = Math.max(lo, scale * .8); size(); }
  else if (a > 1 / 28) { if (bloom?.enabled) bloom.enabled = false; else if (ren.shadowMap.autoUpdate && G.touch) { ren.shadowMap.autoUpdate = false; perf.sh = 1; } else if (G.viewFar > 200) G.viewFar = 200; }
}

// ---------- פריים ----------
function sim(dt, raw) {
  G.dt = dt; G.time += dt; U.time.value += dt; const s = G.save; if (ui.open !== 'dialog') { s.clock = (s.clock + dt / 780) % 1; s.time += dt; } if (G.combat > 0) G.combat -= dt; G.darken = damp(G.darken || 0, G.darkenT || 0, 2.5, dt); const talk = ui.open === 'dialog';
  stepTasks(dt); G.player.update(dt); if (!talk) { stepEnemies(dt); stepProjs(dt); stepZones(dt); stepAllies(dt); } stepExplore(dt); fx.stepFx(dt);
}
export function frame(raw) {
  pollInput(); let dt = raw; if (G.hitstop > 0) { G.hitstop -= raw; dt *= .06; } if (G.slow > 0) { G.slow -= raw; dt *= .35; }
  if (G.mode === 'play') {
    const paused = ui.open && ui.open !== 'dialog' && ui.open !== 'lock'; if (paused) dt = 0; if (dt > 0) { const n = dt > .034 ? Math.ceil(dt / .034) : 1; for (let i = 0; i < n; i++) sim(dt / n); } else drain(); if (G.mode === 'play') { G.player.camera(raw); stepEnv(raw); setGrassLight(); ui.step(dt); } saveT += dt; if (saveT > 15 && !(G.combat > 0)) { saveT = 0; writeSave(); }
  } else if (G.mode === 'select') { G.time += dt; stepTasks(dt); fx.stepFx(dt); stepSelect(dt); drain(); }
  else { G.time += raw; U.time.value += raw; titleT += raw; fx.stepFx(raw); titleCam(raw); G.player.pos.copy(G.camera.position).setY(0); if (titleHero) { G.player.pos.copy(titleHero.root.position); titleHero.update({ speed: 0, fight: false }, raw); titleHero.root.rotation.y = Math.PI + .35 + Math.sin(titleT * .5) * .15; } if (G.mode !== 'play') { stepEnv(raw); setGrassLight(); } drain(); }
  draw();
}
let shF = 0; function draw() { if (perf.sh) ren.shadowMap.needsUpdate = ++shF % 3 === 0; if (comp) { bloom.strength = G.mode === 'select' ? .16 : .3; rp.scene = G.scene; rp.camera = G.camera; comp.render(); } else ren.render(G.scene, G.camera); }

// ---------- פתיחה ----------
let cam = 0; const SHOTS = [['academy', 62, 26, .1], ['forest', 48, 20, 1.2], ['ice', 75, 32, 2.4], ['volcano', 95, 46, .4], ['cosmic', 80, 34, 3.4], ['desert', 80, 30, 5]];
function titleCam(dt) {
  const C = G.camera; if (titleHero) { const p = titleHero.root.position, port = innerWidth < innerHeight, side = port ? 0 : 1.25; C.position.set(p.x - side, p.y + 1.55, p.z - (port ? 5.6 : 4.4)); C.lookAt(p.x - side, p.y + (port ? .1 : 1.05), p.z); C.fov = 48; C.updateProjectionMatrix(); return; }
  const n = G.mode === 'story' ? 9 : 13, i = Math.floor(titleT / n) % SHOTS.length, [k, r, h, a0] = SHOTS[i], R = REGIONS[k], a = a0 + titleT * .045, y = Math.max(0, terrainAt(R.x, R.z)); if (i !== cam) { cam = i; G.region = k; $('fade').animate([{ opacity: 1 }, { opacity: 0 }], 900); } G.region = k; const x = R.x + Math.sin(a) * r, z = R.z + Math.cos(a) * r; C.position.set(x, Math.max(terrainAt(x, z) + 9, y + h), z); C.lookAt(R.x, y + 9, R.z); C.fov = innerWidth < innerHeight ? 74 : 55; C.updateProjectionMatrix(); if (titleT < .1 || C.userData.i !== i) { C.userData.i = i; G.player.pos.copy(C.position); stepEnv(0, true); }
}
function title() {
  G.mode = 'title'; titleT = 0; const s = loadSave(), c = s && s.power !== undefined; scr.innerHTML = `<div class="title"><div><h1>POTLIAR</h1><p>עשרה כוחות. אחד שלך. מישהו רוצה את כולם.</p></div><div><div class="r">${c ? '<button class="btn" data-c>להמשיך</button>' : ''}<button class="btn ${c ? 'g' : ''}" data-n>${c ? 'משחק חדש' : 'להתחיל לשחק'}</button></div>${c ? `<p>${s.name.replace(/[<>&]/g, '')}, רמה ${s.lv}${s.power ? ', כוח ה' + POWERS[s.power].name : ''}. ${s.bosses.length} מתוך 8 בוסים.</p>` : ''}</div></div>`; const b = scr.querySelector('[data-c]'); if (b) b.onclick = () => { initAudio(); setVolumes(); start(s); }; let sure = 0; scr.querySelector('[data-n]').onclick = e => { initAudio(); setVolumes(); if (c && !sure) { sure = 1; e.target.textContent = 'למחוק את השמירה ולהתחיל?'; return; } create(); };
}
const SW = { skin: ['גוון עור', LOOKS.skin], hair: ['שיער', LOOKS.hair], robe: ['גלימה', LOOKS.robe.map(r => Array.isArray(r) ? r[0] : r)] }, STY = ['קצר', 'קוצני', 'ארוך', 'אסוף'];
function create() {
  const look = { skin: 0, hair: 0, style: 1, robe: 0 }; let name = ''; const re = () => { if (titleHero) { G.scene.remove(titleHero.root); disposeModel(titleHero); } titleHero = heroModel(look, null, 0xffce6b); titleHero.root.position.set(0, groundAt(0, 24, 40), 24); G.scene.add(titleHero.root); }; G.region = 'academy'; re(); $('fade').animate([{ opacity: 1 }, { opacity: 0 }], 700); G.player.pos.copy(titleHero.root.position); titleCam(0); stepEnv(0, true);
  scr.innerHTML = `<div class="create"><h2>מי מגיע לאקדמיה?</h2><div><span><label for="nm">שם</label></span><input id="nm" maxlength="14" placeholder="השם שלך" autocomplete="off"></div>${Object.entries(SW).map(([k, [n, l]]) => `<div><span>${n}</span><div class="sw" data-s="${k}">${l.map((c, i) => `<button aria-label="${n} ${i + 1}" style="--c:#${c.toString(16).padStart(6, '0')}" class="${i === look[k] ? 'on' : ''}"></button>`).join('')}</div></div>`).join('')}<div><span>תסרוקת</span><div class="seg" data-s="style">${STY.map((n, i) => `<button class="${i === look.style ? 'on' : ''}">${n}</button>`).join('')}</div></div><button class="btn" data-go>יוצאים לדרך</button></div>`;
  scr.querySelectorAll('[data-s]').forEach(d => [...d.children].forEach((b, i) => b.onclick = () => { look[d.dataset.s] = i; [...d.children].forEach((x, j) => x.classList.toggle('on', i === j)); re(); sfx('ui'); })); scr.querySelector('[data-go]').onclick = () => { name = $('nm').value.trim() || 'נועם'; G.scene.remove(titleHero.root); disposeModel(titleHero); titleHero = null; story(newSave(name, look)); };
}
function story(s) { G.mode = 'story'; titleT = 0; cam = -1; const L = ['לפני אלף שנה חולק הכוח של העולם לעשרה חלקים, כדי שאיש לא יחזיק בכולו.', 'שבעה שומרים קמו להגן על האיזון, כל אחד בארץ שלו.', 'עכשיו השומרים משתגעים בזה אחר זה, ומישהו אוסף את מה שהם מאבדים.', 'באותו בוקר, תלמיד חדש עובר בשער האקדמיה.']; if (s.look.style > 1) L[3] = 'באותו בוקר, השער של האקדמיה נפתח לפנים חדשות.'; let i = 0; const go = () => start(s), dr = () => { sfx('ui'); scr.innerHTML = `<div class="title" style="justify-content:flex-end"><div><p style="font-size:clamp(22px,3vw,34px);font-family:var(--t);margin-bottom:22px">${L[i]}</p><div class="r"><button class="btn">${i < L.length - 1 ? 'המשך' : 'להיכנס'}</button>${i < L.length - 1 ? '<button class="btn g">דילוג</button>' : ''}</div></div></div>`; const b = scr.querySelectorAll('.btn'); b[0].focus({ preventScroll: true }); b[0].onclick = () => { if (++i < L.length) { titleT = i * 9; dr(); } else go(); }; if (b[1]) b[1].onclick = go; }; dr(); }

export function start(s, quick) {
  const go = () => {
    scr.innerHTML = ''; G.save = s; const p = G.player; G.mode = 'play'; p.build(); p.calc(true); p.hp = Math.min(p.maxHp, s.hp || p.maxHp); p.ult = s.ult || 0; const q = s.pos || [0, 14, 24]; p.pos.set(q[0], groundAt(q[0], q[2], q[1] + 3), q[2]); if (!s.pos) { p.yaw = Math.PI; p.cam.yaw = Math.PI; } else p.cam.yaw = p.yaw = yawOf(v3(-q[0], 0, -q[2])); G.region = null; initExplore(); checkMain(); $('hud').hidden = false; ui.refresh(); ui.track(); stepExplore(0, true); G.snapEnv(); writeSave(); cv.focus?.(); if (!s.pos || s.time < 5) { const m = mainStep(); setTimeout(() => ui.quest(m.n, m.d), 2600); if (!G.touch) setTimeout(() => ui.toast('לחיצה על המשחק נועלת את העכבר. Esc משחרר'), 4200); }
  }; if (quick) go(); else ui.fade(go);
}
G.snapEnv = () => { const p = G.player; p.cam.fy = undefined; p.cam.k = 1; G.shake = 0; p.camera(0); stepEnv(0, true); setGrassLight(); };
G.openSelect = () => { document.exitPointerLock?.(); const first = !G.save.power; ui.prompt(null); ui.fade(() => openSelect(k => { const p = G.player; if (k) { const ch = k !== G.save.power; G.save.power = k; p.reset(); p.cds = {}; p.build(); p.calc(true); if (ch) p.ult = 0; fx.pillar(p.pos, 1.5, 20, POWERS[k].c, 1.4); fx.ring(p.pos, 7, POWERS[k].c, .9, { wall: 1.6 }); p.play('victory', 1.6); } checkMain(); ui.refresh(); ui.track(); G.snapEnv(); writeSave(); requestLock(); if (k && first) ui.banner('כוח ה' + POWERS[k].name, G.touch ? 'הכפתור עם הסמל מפעיל את היכולת הראשונה שלך' : 'מקש 1 מפעיל את היכולת הראשונה שלך', 3600); }, first)); };
function events() {
  on('key', a => { const p = G.player, s = G.save; if (a === 'use') use(); if (a === 'potion') { if (s.potions < 1) { ui.toast('נגמרו השיקויים. פנינה מוכרת באקדמיה'); sfx('deny'); } else if (p.hp >= p.maxHp) ui.toast('החיים כבר מלאים'); else { s.potions--; p.heal(p.maxHp * .45); sfx('heal'); fx.burst(p.mid(), 26, [0xff7b9b, 0xffffff], { speed: 3, up: 3, shape: 'spark' }); fx.ring(p.pos, 2.5, 0xff7b9b, .5); } } });
  on('died', () => { ui.prompt(null); G.combat = 0; run((function* () { yield 1.5; ui.death(respawn); })(), { removed: false }); });
}
export function respawn() { const p = G.player, s = G.save, c = inCave(p.pos.x); let b = W.poi.academy.way, m = 1e9; for (const k of RKEYS) { if (!s.ways[k]) continue; const w = W.poi[k].way; if (inCave(w.x) !== c) continue; const d = dist2(w, p.pos); if (d < m) { m = d; b = w; } } if (c && m > 1e8) b = W.poi.caves.spawn; const y = b.y ?? 0; p.reset(); p.act = null; p.calc(true); p.en = p.stats.en; teleport(b.x + 2.4, b.z + 2.4, y); }

window.__potliar = { G, W, X, I, ui, press, frame, draw, sim, start, newSave, respawn, title, THREE, fx, get scale() { return scale; }, info: () => ren.info };
boot().catch(e => { console.error(e); scr.innerHTML = '<div id="load"><h1>POTLIAR</h1><p>הטעינה נתקעה. רענון הדף בדרך כלל פותר את זה.</p></div>'; });
