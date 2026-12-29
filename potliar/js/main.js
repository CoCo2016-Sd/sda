// POTLIAR – לולאה ראשית, מסך פתיחה וזרימת המשחק
import { THREE, G, clamp, damp, v3, rand, on, stepTasks, dirOf, yawOf, dist2, run } from './core.js';
import { EffectComposer } from '../lib/pp/EffectComposer.js';
import { RenderPass } from '../lib/pp/RenderPass.js';
import { UnrealBloomPass } from '../lib/pp/UnrealBloomPass.js';
import { OutputPass } from '../lib/pp/OutputPass.js';
import { U } from './geo.js';
import * as fx from './fx.js';
import { W, buildWorld, stepEnv, setGrassLight, groundAt, terrainAt, inCave } from './world.js';
import { REGIONS, RKEYS, POWERS, PKEYS, BOSSES } from './data.js';
import { LOOKS, heroModel } from './models.js';
import { Player } from './player.js';
import { initInput, pollInput, requestLock, I, press, drain } from './input.js';
import { initAudio, setVolumes, sfx } from './audio.js';
import { ui } from './ui.js';
import { icon } from './icons.js';
import { openSelect, stepSelect } from './select.js';
import { stepProjs, stepZones, stepAllies, disposeModel, clearCombat } from './combat.js';
import { stepEnemies } from './enemies.js';
import { liteMats } from './geo.js';
import './signature.js';
import { KIT, EXT_LV } from './abilities.js';
import { lobby } from './lobby.js';
import { X, initExplore, step as stepExplore, use, teleport, resetAll } from './explore.js';
import { newSave, wipeSave, loadSave, writeSave, loadSettings, bindProgress, checkMain, mainStep } from './progress.js';

const $ = i => document.getElementById(i), qs = new URLSearchParams(location.search), cv = $('cv'), scr = $('screen');
let ren, comp, rp, bloom, scale = 1, raf = 0, titleT = 0, ftA = 0, ftN = 0, saveT = 0, attract = 0, deadT = 0;
const load = (t, m) => { const b = scr.querySelector('#load i'); if (b) { b.style.transform = `scaleX(${t})`; scr.querySelector('#load p').textContent = m; } };

async function boot() {
  scr.innerHTML = '<div id="load"><h1>POTLIAR</h1><div class="bar"><i></i></div><p>מתחילים</p></div>'; G.settings = loadSettings(); G.ui = ui; if (matchMedia('(pointer:coarse)').matches) { G.touch = true; document.body.classList.add('touch'); }
  try { ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch (e) { scr.innerHTML = '<div id="load"><h1>POTLIAR</h1><p>הדפדפן הזה לא מצליח להפעיל גרפיקה תלת־ממדית. כדאי לנסות בכרום, אדג׳ או ספארי מעודכנים, ולוודא שהאצת חומרה פעילה.</p></div>'; return; }
  const q = qs.get('q') || G.settings.quality, gl = ren.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'), gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ''; if (q === 'phone') { G.touch = true; document.body.classList.add('touch'); } G.quality = q === 'phone' ? 'med' : q !== 'auto' ? q : /swiftshader|llvmpipe|software/i.test(gpu) ? 'low' : G.touch || /intel.*(hd|uhd)/i.test(gpu) ? 'med' : 'high'; G.lite = G.touch && G.quality !== 'high'; if (G.lite) liteMats(); G.viewFar = G.lite ? { low: 200, med: 260 }[G.quality] : { low: 250, med: 340, high: 440 }[G.quality];
  ren.shadowMap.enabled = G.quality !== 'low'; ren.shadowMap.type = THREE.PCFShadowMap; ren.toneMapping = THREE.NeutralToneMapping; ren.toneMappingExposure = 1; ren.setClearColor(0x1d1323);
  G.scene = new THREE.Scene(); G.scene.fog = new THREE.Fog(0xb9dcea, 80, G.viewFar); G.camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, .15, 1200); const pts = fx.initParticles(); pts.userData.fx = 1; G.scene.add(pts); fx.initLights(G.scene);
  G.save = newSave('', { skin: 0, hair: 0, style: 1, robe: 0 }); G.save.clock = .06; G.player = new Player();
  await buildWorld(G.scene, load); load(.95, 'מעירים את השומרים'); await new Promise(r => setTimeout(r, 16)); ui.init(); ui.maps(); initInput(cv, ui); bindProgress(); events(); size(); addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 350)); G.region = 'academy'; stepEnv(0, true); setGrassLight(); load(1, '');
  load(1, 'מחממים את הכוחות'); await new Promise(r => setTimeout(r, 16)); { const w = fx.warm(); G.warm = w; ren.compile(w, G.camera, G.scene); ren.compile(G.scene, G.camera); }
  if (G.quality !== 'low' && !G.lite) { comp = new EffectComposer(ren, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: G.quality === 'high' ? 4 : 2 })); rp = new RenderPass(G.scene, G.camera); bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .3, .5, .95); comp.addPass(rp); comp.addPass(bloom); comp.addPass(new OutputPass()); size(); }
  title(); document.addEventListener('visibilitychange', () => { if (document.hidden) { writeSave(); if (G.mode === 'play' && !ui.open) ui.show('home'); } }); addEventListener('pagehide', () => writeSave());
  let last = performance.now(); const loop = n => { raf = requestAnimationFrame(loop); const dt = clamp((n - last) / 1000, 0, .1); last = n; if (G.manual) return; frame(dt); perf(dt); }; raf = requestAnimationFrame(loop); G.ready = 1;
}
function size() { const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, comp ? { low: 1, med: 1.35, high: 1.75 }[G.quality] : G.lite ? G.quality === 'low' ? 1.2 : 1.6 : 1.25) * scale; ren.setPixelRatio(pr); ren.setSize(w, h, false); if (comp) { comp.setPixelRatio(pr); comp.setSize(w, h); } G.camera.aspect = w / h; G.camera.updateProjectionMatrix(); fx.setPointScale(h * pr); }
function perf(dt) { // התאמה אוטומטית לקצב: קודם רזולוציה, אחר כך פירוט
  if (document.hidden || G.time < 3 || G.settings.quality !== 'auto' || dt > .09) return; ftA += dt; if (++ftN < 60) return; const a = ftA / ftN; ftA = ftN = 0; const lo = G.lite ? .62 : .5;
  if (perf.was) { if (a > perf.was * .95) { scale = perf.sc; perf.hold = 10; size(); } perf.was = 0; } // ההקטנה לא עזרה: הקצב מוגבל ממקום אחר, אז מחזירים חדות
  else if (a > 1 / 50 && scale > lo && !(perf.hold > 0)) { perf.was = a; perf.sc = scale; scale = Math.max(lo, scale * .84); size(); }
  else if (a > 1 / 45) { perf.n = (perf.n || 0) + 1; if (perf.n === 1 && bloom?.enabled) bloom.enabled = false; else if (perf.n <= 2 && W.grass) W.grass.geometry.instanceCount = W.grass.geometry.instanceCount >> 1; else if (perf.n === 3) perf.sh = 4; else if (perf.n === 4) G.viewFar = Math.min(G.viewFar, 190); }
  if (perf.hold > 0) perf.hold--;
}

// ---------- פריים ----------
function sim(dt, raw) {
  G.dt = dt; G.time += dt; U.time.value += dt; const s = G.save; if (ui.open !== 'dialog') { s.clock = (s.clock + dt / 780) % 1; s.time += dt; } if (G.combat > 0) G.combat -= dt; G.darken = damp(G.darken || 0, G.darkenT || 0, 2.5, dt); const talk = ui.open === 'dialog';
  stepTasks(dt); G.player.update(dt); if (!talk) { stepEnemies(dt); stepProjs(dt); stepZones(dt); stepAllies(dt); } stepExplore(dt); fx.stepFx(dt);
}
let tT = 0; function tell(dt) { // הודעה חד־פעמית על יכולת שנפתחה
  tT += dt; if (tT < 5) return; tT = 0; const s = G.save, K = KIT[s.power]; if (!K || ui.open || ui.cine || G.combat > 0) return; const id = !s.flags['sig' + s.power] ? 'sig' : s.lv >= EXT_LV && !s.flags['ext' + s.power] ? 'ext' : null; if (!id) return; s.flags[id + s.power] = 1; ui.refresh(); ui.quest(K[id].n, (id === 'sig' ? 'היכולת הייחודית שלך. ' : 'יכולת חדשה. ') + K[id].d); sfx('unlock');
}
export function frame(raw) {
  pollInput(); let dt = raw; if (G.hitstop > 0) { G.hitstop -= raw; dt *= .06; } if (G.slow > 0) { G.slow -= raw; dt *= .35; }
  if (G.mode === 'play') {
    const paused = ui.open && ui.open !== 'dialog' && ui.open !== 'lock'; if (paused) dt = 0; if (dt > 0) { const n = dt > .034 ? Math.ceil(dt / .034) : 1; for (let i = 0; i < n; i++) sim(dt / n); } else drain(); if (G.view) { U.time.value += raw; lobby.step(raw); ui.step(0); } else if (G.mode === 'play') { G.player.camera(raw); stepEnv(raw); setGrassLight(); ui.step(dt); } tell(dt); saveT += dt; if (saveT > 15 && !(G.combat > 0)) { saveT = 0; writeSave(); }
  } else if (G.mode === 'select') { G.time += dt; stepTasks(dt); fx.stepFx(dt); stepSelect(dt); drain(); }
  else { G.time += raw; U.time.value += raw; titleT += raw; if (G.view) { lobby.step(raw); if (attract && (attract -= raw) <= 0) { attract = 3.6; const k = PKEYS[++atI % 10]; ui.power(k); lobby.set({ skin: atI % 4, hair: atI * 5 % 6, style: atI % 4, robe: atI * 3 % 4 }, k); } } else { fx.stepFx(raw); titleCam(raw); G.player.pos.copy(G.camera.position).setY(0); stepEnv(raw); setGrassLight(); } drain(); }
  draw();
}
let atI = 0; const V = () => G.view || G; let shF = -1, shS = null; function draw() { if (G.lite || perf.sh) { ren.shadowMap.autoUpdate = false; if (V().scene !== shS) { shS = V().scene; shF = -1; } ren.shadowMap.needsUpdate = ++shF < 2 || shF % (perf.sh || 2) === 0; } if (comp) { bloom.strength = G.mode === 'select' ? .16 : .3; rp.scene = V().scene; rp.camera = V().camera; comp.render(); } else ren.render(V().scene, V().camera); }

// ---------- פתיחה ----------
let cam = 0; const SHOTS = [['academy', 62, 26, .1], ['forest', 48, 20, 1.2], ['ice', 75, 32, 2.4], ['volcano', 95, 46, .4], ['cosmic', 80, 34, 3.4], ['desert', 80, 30, 5]];
function titleCam(dt) {
  const C = G.camera;
  const n = G.mode === 'story' ? 9 : 13, i = Math.floor(titleT / n) % SHOTS.length, [k, r, h, a0] = SHOTS[i], R = REGIONS[k], a = a0 + titleT * .045, y = Math.max(0, terrainAt(R.x, R.z)); if (i !== cam) { cam = i; G.region = k; $('fade').animate([{ opacity: 1 }, { opacity: 0 }], 900); } G.region = k; const x = R.x + Math.sin(a) * r, z = R.z + Math.cos(a) * r; C.position.set(x, Math.max(terrainAt(x, z) + 9, y + h), z); C.lookAt(R.x, y + 9, R.z); C.fov = innerWidth < innerHeight ? 74 : 55; C.updateProjectionMatrix(); if (titleT < .1 || C.userData.i !== i) { C.userData.i = i; G.player.pos.copy(C.position); stepEnv(0, true); }
}
function title() {
  const s = loadSave(); addEventListener('pointerdown', () => { initAudio(); setVolumes(); }, { once: true });
  if (s && s.power !== undefined) { start(s, true); ui.first = 1; ui.show('home', 1); return; }
  G.mode = 'title'; lobby.open({ skin: 0, hair: 2, style: 1, robe: 0 }, 'fire'); lobby.off = innerWidth < innerHeight ? -.35 : .16; lobby.top = innerWidth < innerHeight ? 1.05 : 0; ui.power('fire'); attract = 3.6; scr.innerHTML = `<div class="title"><div><h1>POTLIAR</h1><p>עשרה כוחות. אחד שלך. מישהו רוצה את כולם.</p><button class="btn play" data-n>להתחיל לשחק</button></div></div>`; scr.querySelector('[data-n]').onclick = () => { initAudio(); setVolumes(); create(); };
}
G.newGame = () => { G.mode = 'title'; wipeSave(); G.noSave = 1; location.reload(); };
const SW = { skin: ['גוון עור', LOOKS.skin], hair: ['שיער', LOOKS.hair], robe: ['גלימה', LOOKS.robe.map(r => Array.isArray(r) ? r[0] : r)] }, STY = ['קצר', 'קוצני', 'ארוך', 'אסוף'];
function create() {
  attract = 0; ui.power(null); const look = { skin: 0, hair: 1, style: 1, robe: 0 }; let name = ''; const re = () => lobby.set({ ...look }, null); lobby.open({ ...look }, null); lobby.top = 0; lobby.off = innerWidth < innerHeight ? -.75 : .17;
  scr.innerHTML = `<div class="create"><h2>מי מגיע לאקדמיה?</h2><div><span><label for="nm">שם</label></span><input id="nm" maxlength="14" placeholder="השם שלך" autocomplete="off"></div>${Object.entries(SW).map(([k, [n, l]]) => `<div><span>${n}</span><div class="sw" data-s="${k}">${l.map((c, i) => `<button aria-label="${n} ${i + 1}" style="--c:#${c.toString(16).padStart(6, '0')}" class="${i === look[k] ? 'on' : ''}"></button>`).join('')}</div></div>`).join('')}<div><span>תסרוקת</span><div class="seg" data-s="style">${STY.map((n, i) => `<button class="${i === look.style ? 'on' : ''}">${n}</button>`).join('')}</div></div><button class="btn" data-go>יוצאים לדרך</button></div>`;
  scr.querySelectorAll('[data-s]').forEach(d => [...d.children].forEach((b, i) => b.onclick = () => { look[d.dataset.s] = i; [...d.children].forEach((x, j) => x.classList.toggle('on', i === j)); re(); sfx('ui'); })); scr.querySelector('[data-go]').onclick = () => { name = $('nm').value.trim() || 'נועם'; lobby.close(); story(newSave(name, look)); };
}
function story(s) { G.mode = 'story'; G.view = null; titleT = 0; cam = -1; const L = ['לפני אלף שנה חולק הכוח של העולם לעשרה חלקים, כדי שאיש לא יחזיק בכולו.', 'שבעה שומרים קמו להגן על האיזון, כל אחד בארץ שלו.', 'עכשיו השומרים משתגעים בזה אחר זה, ומישהו אוסף את מה שהם מאבדים.', 'באותו בוקר, תלמיד חדש עובר בשער האקדמיה.']; if (s.look.style > 1) L[3] = 'באותו בוקר, השער של האקדמיה נפתח לפנים חדשות.'; let i = 0; const go = () => start(s), dr = () => { sfx('ui'); scr.innerHTML = `<div class="title" style="justify-content:flex-end"><div><p style="font-size:clamp(22px,3vw,34px);font-family:var(--t);margin-bottom:22px">${L[i]}</p><div class="r"><button class="btn">${i < L.length - 1 ? 'המשך' : 'להיכנס'}</button>${i < L.length - 1 ? '<button class="btn g">דילוג</button>' : ''}</div></div></div>`; const b = scr.querySelectorAll('.btn'); b[0].focus({ preventScroll: true }); b[0].onclick = () => { if (++i < L.length) { titleT = i * 9; dr(); } else go(); }; if (b[1]) b[1].onclick = go; }; dr(); }

export function start(s, quick) { lobby.close(); attract = 0;
  const go = () => {
    scr.innerHTML = ''; G.save = s; const p = G.player; G.mode = 'play'; p.reset(); G.flash = null; p.build(); p.calc(true); p.hp = Math.min(p.maxHp, s.hp || p.maxHp); p.ult = s.ult || 0; const q = s.pos || [0, 14, 24]; p.pos.set(q[0], groundAt(q[0], q[2], q[1] + 3), q[2]); if (!s.pos) { p.yaw = Math.PI; p.cam.yaw = Math.PI; } else p.cam.yaw = p.yaw = yawOf(v3(-q[0], 0, -q[2])); G.region = null; initExplore(); checkMain(); $('hud').hidden = false; ui.refresh(); ui.track(); stepExplore(0, true); G.snapEnv(); writeSave(); cv.focus?.(); if (!s.pos || s.time < 5) { const m = mainStep(); setTimeout(() => ui.quest(m.n, m.d), 2600); if (!G.touch) setTimeout(() => ui.toast('לחיצה על המשחק נועלת את העכבר. Esc משחרר'), 4200); }
  }; if (quick) go(); else ui.fade(go);
}
G.snapEnv = () => { const p = G.player; p.cam.fy = undefined; p.cam.k = 1; G.shake = 0; p.camera(0); stepEnv(0, true); setGrassLight(); };
G.openSelect = () => { document.exitPointerLock?.(); const first = !G.save.power; ui.prompt(null); ui.fade(() => openSelect(k => { const p = G.player; if (k) { const ch = k !== G.save.power; G.save.power = k; p.reset(); p.cds = {}; p.build(); p.calc(true); if (ch) p.ult = 0; fx.pillar(p.pos, 1.5, 20, POWERS[k].c, 1.4); fx.ring(p.pos, 7, POWERS[k].c, .9, { wall: 1.6 }); p.play('victory', 1.6); } checkMain(); ui.refresh(); ui.track(); G.snapEnv(); writeSave(); requestLock(); if (k && first) ui.banner('כוח ה' + POWERS[k].name, KIT[k].sig.n + (G.touch ? ': הכפתור עם המסגרת הצהובה' : ': מקש C'), 3600); }, first)); };
function events() {
  on('key', a => { const p = G.player, s = G.save; if (a === 'use') use(); if (a === 'potion') { if (s.potions < 1) { ui.toast('נגמרו השיקויים. פנינה מוכרת באקדמיה'); sfx('deny'); } else if (p.hp >= p.maxHp) ui.toast('החיים כבר מלאים'); else { s.potions--; p.heal(p.maxHp * .45); sfx('heal'); fx.burst(p.mid(), 26, [0xff7b9b, 0xffffff], { speed: 3, up: 3, shape: 'spark' }); fx.ring(p.pos, 2.5, 0xff7b9b, .5); } } });
  on('died', () => { ui.prompt(null); G.combat = 0; run((function* () { yield 1.5; ui.death(respawn); })(), { removed: false }); });
}
export function respawn() { const p = G.player, s = G.save, c = inCave(p.pos.x); let b = W.poi.academy.way, m = 1e9; for (const k of RKEYS) { if (!s.ways[k]) continue; const w = W.poi[k].way; if (inCave(w.x) !== c) continue; const d = dist2(w, p.pos); if (d < m) { m = d; b = w; } } if (c && m > 1e8) b = W.poi.caves.spawn; const y = b.y ?? 0; p.reset(); p.act = null; p.calc(true); p.en = p.stats.en; teleport(b.x + 2.4, b.z + 2.4, y); }

window.__potliar = { lobby, G, W, X, I, ui, press, frame, draw, sim, start, newSave, respawn, title, THREE, fx, get scale() { return scale; }, info: () => ren.info };
boot().catch(e => { console.error(e); scr.innerHTML = '<div id="load"><h1>POTLIAR</h1><p>הטעינה נתקעה. רענון הדף בדרך כלל פותר את זה.</p></div>'; });
