// קלט: מקלדת, עכבר ומגע. לפי מיקום המקש, כך שעובד גם עם מקלדת עברית
import { G, clamp } from './core.js';
export const I = { mx: 0, my: 0, lx: 0, ly: 0, atk: false, sprint: false, jump: false, q: [], locked: false };
const down = {}, KEY = { Space: 'jump', ShiftLeft: 'dodge', ShiftRight: 'dodge', Digit1: 'ab0', Digit2: 'ab1', Digit3: 'ab2', Digit4: 'ab3', KeyQ: 'ab0', KeyE: 'ab1', KeyR: 'ab2', KeyF: 'ab3', Digit5: 'ult', KeyX: 'ult', KeyC: 'ab5', KeyZ: 'ab6', KeyV: 'heavy', KeyH: 'potion', KeyG: 'use', Enter: 'use', Tab: 'lock' };
const PANEL = { KeyM: 'map', KeyJ: 'quests', KeyK: 'powers', KeyU: 'upgrades', KeyI: 'gear', KeyO: 'ach' };
export const press = a => { I.q.push(a); if (I.q.length > 8) I.q.shift(); };
let cv, dragging = false, lastX = 0, lastY = 0, lockFail = false;
export function requestLock() { if (G.touch || document.pointerLockElement || !cv) return; try { const r = cv.requestPointerLock(); r?.catch?.(() => { lockFail = true; }); } catch { lockFail = true; } }
export const releaseLock = () => { if (document.pointerLockElement) { I.soft = true; document.exitPointerLock(); } };
export function initInput(canvas, ui) {
  cv = canvas;
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && G.mode === 'play' && !ui.open) e.preventDefault(); if (e.repeat) return; down[e.code] = true;
    if (e.code === 'Escape') { ui.esc(); return; } if (G.mode !== 'play') return; if (PANEL[e.code]) { ui.toggle(PANEL[e.code]); e.preventDefault(); return; }
    if (ui.open) { if (ui.open === 'dialog' && (e.code === 'KeyG' || e.code === 'Space')) { ui.dialogNext(); e.preventDefault(); } return; } if (KEY[e.code]) press(KEY[e.code]);
  });
  addEventListener('keyup', e => { down[e.code] = false; }); addEventListener('blur', () => { for (const k in down) down[k] = false; I.atk = false; dragging = false; });
  cv.addEventListener('mousedown', e => { if (G.touch) return; lastX = e.clientX; lastY = e.clientY; dragging = true; if (G.mode !== 'play' || ui.open) return; const had = !!document.pointerLockElement; requestLock(); if (e.button === 0) { if (had || lockFail) { I.atk = true; press('atk'); } } if (e.button === 2) press('heavy'); if (e.button === 1) { press('lock'); e.preventDefault(); } });
  addEventListener('mouseup', e => { if (e.button === 0) I.atk = false; dragging = false; });
  addEventListener('mousemove', e => { if (document.pointerLockElement) { I.lx += clamp(e.movementX, -160, 160); I.ly += clamp(e.movementY, -160, 160); } else if (dragging) { I.lx += e.clientX - lastX; I.ly += e.clientY - lastY; lastX = e.clientX; lastY = e.clientY; } });
  cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('wheel', e => { G.camDist = clamp((G.camDist || 6.5) + Math.sign(e.deltaY) * .6, 3.6, 12); e.preventDefault(); }, { passive: false });
  document.addEventListener('pointerlockchange', () => { I.locked = !!document.pointerLockElement; if (!I.locked) { I.atk = false; if (!I.soft && G.mode === 'play' && !ui.open) ui.show('pause'); I.soft = false; } });
  touch(ui);
}
function touch(ui) {
  const base = document.getElementById('stick'), nub = base.firstElementChild; let sid = null, cx = 0, cy = 0, lid = null, px = 0, py = 0;
  addEventListener('touchstart', () => { if (!G.touch) { G.touch = true; document.body.classList.add('touch'); } }, { passive: true });
  cv.addEventListener('touchstart', e => { e.preventDefault(); for (const t of e.changedTouches) { if (t.clientX < innerWidth * .42 && sid === null) { sid = t.identifier; cx = t.clientX; cy = t.clientY; const r = base.parentNode.getBoundingClientRect(); base.style.left = cx - r.left + 'px'; base.style.top = cy - r.top + 'px'; base.classList.add('on'); } else if (lid === null) { lid = t.identifier; px = t.clientX; py = t.clientY; } } }, { passive: false });
  cv.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) { if (t.identifier === sid) { let dx = t.clientX - cx, dy = t.clientY - cy; const l = Math.hypot(dx, dy), m = 52; if (l > m) { dx *= m / l; dy *= m / l; } nub.style.transform = `translate(${dx}px,${dy}px)`; I.tx = dx / m; I.ty = dy / m; I.tsprint = l > m * 1.7; } else if (t.identifier === lid) { I.lx += (t.clientX - px) * 2.1; I.ly += (t.clientY - py) * 2.1; px = t.clientX; py = t.clientY; } } }, { passive: false });
  const end = e => { for (const t of e.changedTouches) { if (t.identifier === sid) { sid = null; I.tx = I.ty = 0; I.tsprint = false; nub.style.transform = ''; base.classList.remove('on'); } if (t.identifier === lid) lid = null; } }; cv.addEventListener('touchend', end); cv.addEventListener('touchcancel', end);
  document.querySelectorAll('[data-act]').forEach(b => { const a = b.dataset.act; let ox = 0, oy = 0, hold = false; b.addEventListener('pointermove', e => { if (!hold || !G.touch) return; I.lx += (e.clientX - ox) * 1.7; I.ly += (e.clientY - oy) * 1.7; ox = e.clientX; oy = e.clientY; }); b.addEventListener('pointerdown', e => { e.preventDefault(); hold = true; ox = e.clientX; oy = e.clientY; if (G.mode !== 'play' || ui.open) return; b.classList.add('dn'); press(a); if (a === 'atk') I.atk = true; if (a === 'jump') I.tjump = true; }); const up = () => { hold = false; b.classList.remove('dn'); if (a === 'atk') I.atk = false; if (a === 'jump') I.tjump = false; }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up); });
}
export function pollInput() { // נקרא בכל פריים
  let x = (down.KeyD || down.ArrowRight ? 1 : 0) - (down.KeyA || down.ArrowLeft ? 1 : 0), y = (down.KeyW || down.ArrowUp ? 1 : 0) - (down.KeyS || down.ArrowDown ? 1 : 0); if (I.tx || I.ty) { x = I.tx; y = -I.ty; } const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } I.mx = x; I.my = y; I.sprint = !!(down.ShiftLeft || down.ShiftRight || I.tsprint); I.jump = !!(down.Space || I.tjump); if (I.bot) I.bot();
}
export const drain = () => I.q.splice(0);
