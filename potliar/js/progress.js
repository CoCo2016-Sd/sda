// התקדמות: שמירה, רמות, משימות, פתיחת יכולות, ציוד והישגים
import { G, on, emit, clamp } from './core.js';
import { BOSSES, BOSS_ORDER, SIDE, GEAR, RGEAR, REGIONS, RKEYS, ACH, RARES, LORE, POWERS } from './data.js';
import { KIT, UNLOCKS } from './abilities.js';
import { sfx } from './audio.js';

const KEY = 'potliar-save-1', SKEY = 'potliar-settings-1';
const AB = () => ({ start: 1, atk: 1, def: 1, spec: 1, ult: 1, sig: 1, ext: 1 });
export const newSave = (name, look) => ({ v: 1, name: name || 'תלמיד', look, power: null, lv: 1, xp: 0, coins: 40, pts: 0, attr: { pow: 0, hp: 0, en: 0 }, ab: AB(), bosses: [], potions: 3, gear: ['g0'], eq: { gloves: 'g0' }, flags: {}, train: {}, main: 0, side: {}, chests: {}, lore: {}, puz: {}, regions: {}, ways: { academy: 1 }, items: {}, ach: {}, stats: { kills: 0 }, kb: {}, pos: null, clock: .12, time: 0, ult: 0 });
let mem = null; // גיבוי אם האחסון חסום
export function loadSave() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.v === 1) return { ...newSave(), ...s, ab: { ...AB(), ...s.ab } }; } catch { } return mem && JSON.parse(mem); }
export function writeSave() { if (G.noSave) return false; const s = G.save, p = G.player; if (!s || !p || G.mode !== 'play') return; if (!p.dead) { s.hp = p.hp; s.ult = p.ult; if (!p.air && !(G.boss && !G.boss.dead)) s.pos = [p.pos.x, p.pos.y, p.pos.z]; } mem = JSON.stringify(s); try { localStorage.setItem(KEY, mem); return true; } catch { return false; } }
export const wipeSave = () => { mem = null; try { localStorage.removeItem(KEY); } catch { } };
export function loadSettings() { const d = { quality: 'auto', sens: 1, music: .5, sfx: .7, shake: 1, invert: false }; try { return { ...d, ...JSON.parse(localStorage.getItem(SKEY)) }; } catch { return d; } }
export const writeSettings = () => { try { localStorage.setItem(SKEY, JSON.stringify(G.settings)); } catch { } };

// ---------- ניסיון ----------
export const xpNeed = L => Math.round(55 * L ** 1.45), MAXLV = 40;
export function gainXp(n) { const s = G.save; if (s.lv >= MAXLV) return; s.xp += Math.round(n); let up = 0; while (s.xp >= xpNeed(s.lv) && s.lv < MAXLV) { s.xp -= xpNeed(s.lv); s.lv++; s.pts++; up++; } if (up) { G.player.calc(true); G.ui.levelUp(s.lv, up); if (s.lv >= 10) ach('lv10'); if (s.lv >= 20) ach('lv20'); emit('level'); } }
export function gainCoins(n) { G.save.coins += Math.round(n); sfx('coin'); if (G.save.coins >= 2000) ach('rich'); }
export function gainGear(id) { const s = G.save, g = GEAR[id]; if (s.gear.includes(id)) { gainCoins(120); return false; } s.gear.push(id); if (g.q === 'legend') ach('legend'); const cur = GEAR[s.eq[g.s]], rk = q => ['common', 'rare', 'epic', 'legend'].indexOf(q); if (!cur || rk(g.q) > rk(cur.q)) { s.eq[g.s] = id; G.player.calc(); } return true; }
export function ach(k) { const s = G.save; if (!s || s.ach[k]) return; s.ach[k] = 1; s.coins += 50; G.ui.achieve(ACH[k]); }

// ---------- משימה ראשית ----------
const boss = id => ({ boss: id, done: s => s.bosses.includes(id), at: () => id });
export const TRAIN = [['combo', 'קומבו מלא של מכות קלות'], ['finish', 'סיומת: מכה כבדה אחרי מכות קלות'], ['dodge', 'התחמקות'], ['cast', 'שימוש ביכולת הפתיחה']];
export const MAIN = [
  { n: 'תלמיד חדש', d: 'ברוך הבא לאקדמיית הכוחות. אלמה, ראש האקדמיה, מחכה ליד האולם הראשי.', done: s => s.flags.met, npc: 'head' },
  { n: 'הבחירה', d: 'גש למזבח במרכז הרחבה ובחר כוח אחד מתוך עשרה.', done: s => s.power, poi: 'altar' },
  { n: 'שיעור ראשון', d: 'התאמן על הבובות בחצר המזרחית.', done: s => TRAIN.every(t => s.train[t[0]]), poi: 'dummies', prog: s => TRAIN.map(t => [t[1], !!s.train[t[0]]]) },
  { n: 'מבחן הזירה', d: 'היכנס לזירת האימונים והבס את גרניטון. ניצחון על בוס פותח יכולת חדשה.', ...boss('golem') },
  { n: 'משהו לא בסדר', d: 'גרניטון לא היה אמור להילחם כך. ספר לאלמה.', done: s => s.flags.briefed, npc: 'head' },
  { n: 'לב היער האפל', d: 'שומר היער השתגע. צא מערבה, אל היער המסתורי.', ...boss('treant') },
  { n: 'עקרב המלכים', d: 'במדבר שממזרח התעורר משהו שנקבר לפני אלף שנה.', ...boss('scorpion') },
  { n: 'הפקודה האחרונה', d: 'בעיר הנטושה שבדרום מכונה אחת עדיין שומרת.', ...boss('mech') },
  { n: 'הממלכה הקפואה', d: 'איסמירה הקפיאה את הצפון. גלה למה.', ...boss('queen') },
  { n: 'חוטים בחושך', d: 'הכניסה למערות נמצאת בהרי הצפון־מערב. אם הקורים למטה.', ...boss('spider') },
  { n: 'הדרקון שלא ישן', d: 'פירוקסיס שומר על הסוד האחרון, בהר הגעש שבצפון־מזרח.', ...boss('dragon') },
  { n: 'האמת', d: 'שבעה חותמות בידיך. חזור לאלמה.', done: s => s.flags.truth, npc: 'head' },
  { n: 'שקרן הכוחות', d: 'גשר האור בדרום־מזרח מוביל לאי הקוסמי. פוטליאר מחכה.', ...boss('potliar') },
  { n: 'כתר עשרת הכוחות', d: 'חזור לאקדמיה וספר לאלמה שזה נגמר.', done: s => s.flags.end, npc: 'head' },
];
export const mainStep = () => MAIN[G.save.main];
export let MAIN_I = 0;
export function checkMain() { const s = G.save; s.main ??= 0; let adv = false; while (s.main < MAIN.length && MAIN[s.main].done(s)) { s.main++; adv = true; } if (adv) { if (s.main > 1) { gainXp(40 + s.lv * 12); } const m = MAIN[s.main]; if (m) { G.ui.quest(m.n, m.d); sfx('quest'); } emit('quest'); writeSave(); } }

// ---------- משימות צד ----------
export const sideState = id => G.save.side[id];
const itemCount = r => Object.keys(G.save.items).filter(k => k.startsWith(r + ':')).length;
export function sideProg(q) { const s = G.save, st = s.side[q.id]; if (!st) return 0; if (q.type === 'kill') return Math.min(q.need, st.n || 0); if (q.type === 'collect') return Math.min(q.need, itemCount(q.target)); return s.puz[q.target] ? 1 : 0; }
export const sideReady = q => sideState(q.id) && sideState(q.id).st === 'on' && sideProg(q) >= q.need;
export function acceptSide(q) { G.save.side[q.id] = { st: 'on', n: 0 }; G.ui.toast('משימה חדשה: ' + q.n); sfx('quest'); emit('quest'); }
export function finishSide(q) { G.save.side[q.id].st = 'done'; gainCoins(q.coins); gainXp(q.xp); let t = `${q.coins} מטבעות, ${q.xp} ניסיון`; if (q.gear) { gainGear(q.gear); t += `, ${GEAR[q.gear].n}`; } G.ui.quest('הושלם: ' + q.n, t); sfx('chest'); const n = Object.values(G.save.side).filter(x => x.st === 'done').length; if (n >= 5) ach('side5'); if (n >= SIDE.length) ach('sideAll'); emit('quest'); writeSave(); }
export const sideGoal = q => q.type === 'kill' ? 'הבס אויבים' : q.type === 'collect' ? 'אסוף ' + RARES[q.target][1] : 'פתור את החידה';

// ---------- אירועים ----------
export function bindProgress() {
  on('kill', e => { const s = G.save; if (e.boss) return; s.stats.kills++; if (s.stats.kills >= 50) ach('kill50'); if (s.stats.kills >= 250) ach('kill250'); const L = e.lv || 1; gainXp((14 + 6 * L) * (e.elite ? 3 : 1)); G.dropCoins?.(e.pos, 3 + L * (e.elite ? 6 : 1.4)); for (const q of SIDE) { const st = s.side[q.id]; if (st?.st === 'on' && q.type === 'kill' && q.target.includes(e.type) && st.n < q.need) { st.n++; if (st.n === q.need) { G.ui.toast(`${q.n}: אפשר לחזור לקבל פרס`); sfx('quest'); } emit('quest'); } } });
  on('basic', (i, last) => { if (last) train('combo'); }); on('heavy', n => { if (n && n !== 'air') train('finish'); }); on('dodge', () => train('dodge')); on('cast', () => train('cast'));
  on('combo', n => { if (n === 20) ach('combo20'); if (n === 50) ach('combo50'); }); on('perfect', () => { if (G.save.stats.perfect >= 10) ach('perfect'); });
}
function train(k) { const s = G.save; if (s.main !== 2 || s.train[k]) return; s.train[k] = 1; sfx('quest'); emit('quest'); checkMain(); }

/** פרסי ניצחון על בוס. מחזיר נתונים למסך הפרסים */
export function bossReward(b) {
  const s = G.save, id = b.boss, first = !s.bosses.includes(id), D = BOSSES[id], r = { boss: D, id, first, coins: Math.round((90 + D.lv * 32) * (first ? 1 : .35)), xp: Math.round(xpNeed(D.lv) * (first ? 1.25 : .3)), gear: null, unlock: null, time: Math.round(G.time - G.fightT), clean: !G.fightHurt };
  if (first) { s.bosses.push(id); const n = s.bosses.length, u = UNLOCKS[n - 1], K = KIT[s.power]; if (u === 'crown') r.unlock = { kind: 'crown', name: 'כתר עשרת הכוחות', desc: 'הכוחות חזרו לעולם. מעכשיו אפשר להחליף כוח במזבח האקדמיה, מתי שרוצים.', i: 'crown' }; else if (['atk', 'def', 'spec', 'ult'].includes(u)) r.unlock = { kind: u, name: K[u].n, desc: K[u].d, i: K[u].i, n }; else { const v = K[u]; r.unlock = { kind: u, name: v[0], desc: v[1], i: u === 'pas' ? 'pas' : u === 'evo' ? K.start.i : K.ult.i, n }; } s.pts++; r.gear = RGEAR[D.region][2]; if (n >= 1) ach('boss1'); if (n >= 4) ach('boss4'); if (id === 'potliar') ach('potliar'); } else if (Math.random() < .5) r.gear = RGEAR[D.region][Math.floor(Math.random() * 3)];
  if (r.clean) ach('nohit'); gainCoins(r.coins); if (r.gear) r.gearNew = gainGear(r.gear); gainXp(r.xp); G.player.calc(true); checkMain(); writeSave(); return r;
}
export const upCost = L => 60 + 90 * L * L;
export function upgradeAb(k) { const s = G.save, L = s.ab[k]; if (L >= 5 || s.pts < 1 || s.coins < upCost(L)) return false; s.pts--; s.coins -= upCost(L); s.ab[k]++; if (s.ab[k] === 5) ach('maxab'); sfx('level'); writeSave(); return true; }
export function upgradeAttr(k) { const s = G.save; if (s.pts < 1 || s.attr[k] >= 20) return false; s.pts--; s.attr[k]++; G.player.calc(); if (k === 'hp') G.player.hp += 18; sfx('level'); writeSave(); return true; }
