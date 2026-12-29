// צליל מסונתז: אפקטים לכל כוח ומוזיקה שמתחלפת לפי אזור וקרב
import { G, rand, pick } from './core.js';
let ac, master, mus, fxBus, noiseBuf, last = {};
export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createDynamicsCompressor(); master.connect(ac.destination);
    mus = ac.createGain(); fxBus = ac.createGain(); mus.connect(master); fxBus.connect(master); setVolumes();
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(seq, 90);
  } catch (e) { ac = null; }
}
export function setVolumes() { if (!ac) return; mus.gain.value = (G.settings?.music ?? .5) * .5; fxBus.gain.value = (G.settings?.sfx ?? .7) * .9; }
function tone(t, f0, f1, dur, type = 'sine', v = .2, bus = fxBus, at = .005) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(bus); o.start(t); o.stop(t + dur + .02); }
function ns(t, f0, f1, dur, v = .3, q = 1, type = 'bandpass') { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(g).connect(fxBus); s.start(t, rand(1)); s.stop(t + dur + .02); }
const S = {
  fire: t => { ns(t, 900, 200, .45, .5, .7); tone(t, 180, 60, .3, 'sawtooth', .12); }, ice: t => { for (let i = 0; i < 4; i++) tone(t + i * .025, rand(1800, 3600), rand(1500, 3000), .22, 'triangle', .07); ns(t, 5000, 2500, .2, .14, 2); },
  lightning: t => { ns(t, 3500, 600, .16, .5, .6); tone(t, 1400, 90, .14, 'sawtooth', .16); tone(t + .05, 900, 60, .12, 'square', .08); }, water: t => { ns(t, 400, 1400, .4, .4, 1.4); tone(t, 260, 620, .22, 'sine', .14); },
  earth: t => { tone(t, 95, 34, .5, 'sine', .5); ns(t, 260, 80, .4, .5, .7, 'lowpass'); }, wind: t => ns(t, 500, 2200, .5, .32, 2.4), shadow: t => { tone(t, 320, 70, .42, 'sawtooth', .1); tone(t, 327, 66, .42, 'sawtooth', .1); ns(t, 1200, 200, .35, .16, 3); },
  light: t => { tone(t, 880, 1760, .3, 'sine', .13); tone(t + .03, 1320, 2640, .3, 'triangle', .08); }, nature: t => { ns(t, 1600, 700, .25, .24, 3); tone(t, 220, 440, .2, 'triangle', .14); tone(t + .08, 330, 550, .2, 'triangle', .1); }, cosmic: t => { tone(t, 130, 620, .5, 'sine', .18); tone(t, 196, 930, .5, 'triangle', .09); tone(t + .1, 1500, 300, .4, 'sine', .06); },
  hit: t => { ns(t, 1600, 300, .09, .4, .8); tone(t, 210, 80, .1, 'square', .1); }, crit: t => { ns(t, 2800, 300, .16, .5, .7); tone(t, 420, 80, .18, 'square', .15); tone(t, 1250, 900, .18, 'triangle', .1); }, boom: t => { tone(t, 130, 28, .7, 'sine', .6); ns(t, 700, 60, .65, .6, .5, 'lowpass'); },
  swing: t => ns(t, 700, 1900, .13, .13, 1.6), dash: t => ns(t, 1800, 500, .2, .22, 1.2), jump: t => tone(t, 240, 480, .13, 'sine', .09), land: t => ns(t, 300, 100, .1, .2, .8, 'lowpass'), hurt: t => { tone(t, 230, 90, .2, 'sawtooth', .18); ns(t, 700, 200, .14, .3); }, step: t => ns(t, 420, 170, .05, .06, 1, 'lowpass'), block: t => { tone(t, 700, 500, .16, 'triangle', .2); ns(t, 3000, 1500, .08, .2); },
  coin: t => { tone(t, 990, 990, .08, 'square', .05); tone(t + .07, 1320, 1320, .18, 'square', .05); }, ui: t => tone(t, 620, 740, .06, 'triangle', .1), deny: t => tone(t, 190, 150, .14, 'square', .07), chest: t => [523, 659, 784, 1047].forEach((f, i) => tone(t + i * .08, f, f, .28, 'triangle', .12)), heal: t => [523, 784, 1047].forEach((f, i) => tone(t + i * .06, f, f * 1.01, .35, 'sine', .1)),
  level: t => [392, 523, 659, 784, 1047].forEach((f, i) => tone(t + i * .09, f, f, .4, 'triangle', .14)), unlock: t => { [261, 329, 392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(t + i * .1, f, f, .9, 'triangle', .12)); tone(t, 65, 130, 1.2, 'sine', .3); }, roar: t => { tone(t, 120, 45, 1.1, 'sawtooth', .3); tone(t, 86, 40, 1.1, 'square', .16); ns(t, 500, 120, 1.1, .5, .8); }, quest: t => [659, 784, 988].forEach((f, i) => tone(t + i * .11, f, f, .4, 'sine', .13)), laser: t => { tone(t, 1500, 180, .3, 'sawtooth', .1); }, warn: t => { tone(t, 520, 520, .1, 'square', .05); }, tick: t => tone(t, 1200, 1200, .04, 'sine', .08),
};
export function sfx(n, gap = .04) { if (!ac || !S[n]) return; const t = ac.currentTime; if (t - (last[n] || 0) < gap) return; last[n] = t; try { S[n](t); } catch { } }
export function note(i) { if (ac) { const f = [392, 494, 587, 698, 880][i % 5]; tone(ac.currentTime, f, f, .8, 'triangle', .2); tone(ac.currentTime, f * 2, f * 2, .5, 'sine', .08); } }
// מוזיקה: אקורדים + ארפג׳ לפי אזור
const M = { title: [[0, 3, 7, 10], [8, 12, 15, 19], [3, 7, 10, 14], [10, 14, 17, 20]], academy: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], forest: [[0, 3, 7, 10], [5, 8, 12, 15], [10, 14, 17, 21], [3, 7, 10, 14]], desert: [[0, 1, 4, 7], [1, 5, 8, 12], [0, 4, 7, 10], [10, 13, 17, 20]], city: [[0, 3, 7, 14], [8, 12, 15, 22], [5, 8, 12, 19], [7, 10, 14, 17]], ice: [[0, 7, 11, 14], [4, 7, 11, 16], [9, 12, 16, 23], [5, 9, 12, 16]], caves: [[0, 3, 6, 10], [1, 5, 8, 11], [0, 3, 7, 8], [11, 14, 17, 20]], volcano: [[0, 1, 7, 8], [3, 7, 10, 13], [1, 5, 8, 12], [0, 3, 7, 10]], cosmic: [[0, 4, 7, 11, 14], [2, 6, 9, 13], [10, 14, 17, 21], [5, 9, 12, 16]] };
const ROOT = { title: 45, academy: 48, forest: 45, desert: 50, city: 43, ice: 52, caves: 41, volcano: 40, cosmic: 46 };
let step = 0, nextT = 0; const hz = m => 440 * 2 ** ((m - 69) / 12);
function seq() {
  if (!ac || ac.state !== 'running') return; const now = ac.currentTime; if (nextT < now - .5) nextT = now + .05;
  while (nextT < now + .25) {
    const boss = G.boss && !G.boss.dead, fight = boss || G.combat > 0, k = G.mode === 'title' || G.mode === 'select' ? 'title' : G.region || 'academy', ch = M[k] || M.academy, r = (ROOT[k] || 48) + (boss ? -3 : 0), bar = Math.floor(step / 16) % 4, c = ch[bar], s = step % 16, T = nextT, spd = boss ? .115 : fight ? .135 : .19;
    if (s === 0) { for (const n of c) tone(T, hz(r + 12 + n), hz(r + 12 + n), spd * 17, 'triangle', .05, mus, .5); tone(T, hz(r + c[0] - 12), hz(r + c[0] - 12), spd * 14, 'sine', .22, mus, .05); }
    const pat = fight ? s % 2 === 0 : [0, 3, 6, 8, 11, 14].includes(s); if (pat && (fight || Math.random() > .22)) { const n = c[(s * 3 + bar) % c.length] + (Math.random() < .3 ? 24 : 12); tone(T, hz(r + 12 + n), hz(r + 12 + n), .5, k === 'city' || k === 'volcano' ? 'square' : 'triangle', k === 'city' || k === 'volcano' ? .022 : .06, mus); }
    if (fight) { if (s % 4 === 0) { tone(T, 120, 38, .2, 'sine', .4, mus); } if (s % 8 === 4) drum(T, 1800, .12, .16); if (s % 2 === 1) drum(T, 7000, .04, .06); if (boss && s % 2 === 0) tone(T, hz(r + c[0] - 12), hz(r + c[0] - 12), .12, 'sawtooth', .09, mus); }
    nextT += spd; step++;
  }
}
function drum(t, f, d, v) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; b.type = 'highpass'; b.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(b).connect(g).connect(mus); s.start(t, rand(1)); s.stop(t + d); }
