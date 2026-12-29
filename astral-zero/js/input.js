// Keyboard + mouse (pointer lock with drag fallback) + touch. Actions are buffered so combos feel responsive.
import { G } from './util.js';
export const I = { x: 0, y: 0, lx: 0, ly: 0, down: {}, buf: {}, touch: false, locked: false };
const MAP = { KeyW: 'up', ArrowUp: 'up', KeyS: 'dn', ArrowDown: 'dn', KeyA: 'lt', ArrowLeft: 'lt', KeyD: 'rt', ArrowRight: 'rt', Space: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash', KeyQ: 'ab0', KeyE: 'ab1', KeyR: 'ab2', KeyF: 'ult', KeyV: 'heavy', KeyK: 'attack', KeyL: 'block', KeyG: 'use', KeyX: 'heal', KeyT: 'lock', KeyM: 'map', KeyJ: 'quests', KeyI: 'menu', Tab: 'menu', Escape: 'pause' };
const BUF = .22;
export const press = a => { if (!I.down[a]) { I.buf[a] = performance.now(); I.down[a] = true; for (const f of subs) f(a); } };
export const release = a => { I.down[a] = false; };
export const taken = a => { if (a === 'attack' && I.touch && I.down.attack) return true; const t = I.buf[a]; if (t && performance.now() - t < BUF * 1000) { I.buf[a] = 0; return true; } return false; };
export const clearInput = () => { I.down = {}; I.buf = {}; I.lx = I.ly = 0; tx = ty = 0; I.run = false; };
const subs = []; export const onPress = f => subs.push(f);
let tx = 0, ty = 0, drag = null, cv;
export function lockPointer() { if (I.touch || !cv || document.pointerLockElement === cv) return; try { cv.requestPointerLock?.()?.catch?.(() => {}); } catch { /* sandboxed: drag-to-look still works */ } }
export const unlockPointer = () => { if (document.pointerLockElement) document.exitPointerLock(); };
export function initInput(canvas, tc) {
  cv = canvas;
  addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const a = MAP[e.code]; if (!a) { if (e.code === 'Enter') for (const f of subs) f('ok'); return; } if (G.mode === 'play' || a === 'menu' || a === 'pause' && G.mode !== 'title') e.preventDefault(); if (!e.repeat) press(a); });
  addEventListener('keyup', e => { const a = MAP[e.code]; if (a) release(a); }); addEventListener('blur', () => { clearInput(); });
  const B = ['attack', 'heavy', 'block'];
  canvas.addEventListener('mousedown', e => { if (I.touch || G.mode !== 'play') return; if (!I.locked) { lockPointer(); drag = [e.clientX, e.clientY]; } press(B[e.button]); e.preventDefault(); });
  addEventListener('mouseup', e => { release(B[e.button]); drag = null; }); canvas.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('mousemove', e => { if (I.touch) return; if (I.locked) { I.lx += Math.max(-200, Math.min(200, e.movementX)); I.ly += Math.max(-200, Math.min(200, e.movementY)); } else if (G.mode === 'play' && G.free) { const p = I.last || [e.clientX, e.clientY]; I.lx += e.clientX - p[0]; I.ly += e.clientY - p[1]; } I.last = [e.clientX, e.clientY]; });
  document.addEventListener('pointerlockchange', () => { const was = I.locked; I.locked = document.pointerLockElement === canvas; if (I.locked && G.mode === 'menu') { I.locked = false; document.exitPointerLock(); return; } if (was && !I.locked && G.mode === 'play' && !G.busy) for (const f of subs) f('lostlock'); });
  document.addEventListener('pointerlockerror', () => { G.free = true; }); addEventListener('wheel', e => { if (G.mode === 'play') G.zoom = Math.max(4, Math.min(13, (G.zoom || 6.6) + Math.sign(e.deltaY) * .7)); }, { passive: true });
  // touch: left half is a floating stick, right half looks around, buttons are DOM
  const go = () => { if (!I.touch) { I.touch = true; document.body.classList.add('touch'); } }; addEventListener('touchstart', go, { passive: true, once: true });
  let sid = null, lid = null, sx = 0, sy = 0, px = 0, py = 0; const st = tc.querySelector('#stick'), kn = st.firstElementChild;
  const rest = () => { st.style.cssText = ''; st.className = 'rest'; kn.style.transform = ''; }; rest(); canvas.addEventListener('touchstart', e => { go(); if (G.busy) for (const f of subs) f('jump'); for (const t of e.changedTouches) { if (t.clientX < innerWidth * .42 && sid === null) { sid = t.identifier; sx = t.clientX; sy = t.clientY; st.className = ''; st.style.cssText = `left:${sx}px;top:${sy}px;opacity:1`; } else if (lid === null) { lid = t.identifier; px = t.clientX; py = t.clientY; } } if (e.cancelable) e.preventDefault(); }, { passive: false });
  canvas.addEventListener('touchmove', e => { for (const t of e.changedTouches) { if (t.identifier === sid) { let dx = t.clientX - sx, dy = t.clientY - sy; const l = Math.hypot(dx, dy), m = 56; I.run = l > 84; st.className = I.run ? 'run' : ''; if (l > m) { dx *= m / l; dy *= m / l; } tx = dx / m; ty = dy / m; kn.style.transform = `translate(${dx}px,${dy}px)`; } else if (t.identifier === lid) { look(t.clientX - px, t.clientY - py); px = t.clientX; py = t.clientY; } } if (e.cancelable) e.preventDefault(); }, { passive: false });
  const look = (x, y) => { I.lx += x * 2.1; I.ly += y * 2.1; I.lookT = performance.now(); };
  const end = e => { for (const t of e.changedTouches) { if (t.identifier === sid) { sid = null; tx = ty = 0; I.run = false; rest(); } if (t.identifier === lid) lid = null; } }; canvas.addEventListener('touchend', end); canvas.addEventListener('touchcancel', end);
  // buttons also steer the camera when the thumb slides off them, so attacking never locks the view
  for (const b of [...tc.querySelectorAll('[data-a]'), document.querySelector('#prompt')]) { const a = b.dataset.a || 'use'; let id = null, bx = 0, by = 0, far = false; b.addEventListener('touchstart', e => { go(); const t = e.changedTouches[0]; id = t.identifier; bx = t.clientX; by = t.clientY; far = false; press(a); b.classList.add(b.dataset.a ? 'on' : 'hit'); if (e.cancelable) e.preventDefault(); }, { passive: false }); b.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === id) { const x = t.clientX - bx, y = t.clientY - by; if (!far && Math.hypot(x, y) < 14) continue; const c = far ? 1 : 1 - 14 / Math.hypot(x, y); look(x * c, y * c); far = true; bx = t.clientX; by = t.clientY; } if (e.cancelable) e.preventDefault(); }, { passive: false }); for (const n of ['touchend', 'touchcancel']) b.addEventListener(n, () => { release(a); b.classList.remove('on', 'hit'); }); }
}
export function readMove() { let x = tx + (I.down.rt ? 1 : 0) - (I.down.lt ? 1 : 0), y = ty + (I.down.dn ? 1 : 0) - (I.down.up ? 1 : 0); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } I.x = x; I.y = y; return l > .12; }
