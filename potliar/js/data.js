// תוכן המשחק: אזורים, ציוד, משימות, לוחות עתיקים והישגים
export const POWERS = {
  fire: { name: 'אש', c: 0xff5a1f, c2: 0xffd23f, tag: 'נזק מתמשך והתפוצצויות', desc: 'כל מכה מציתה. מי שבוער ממשיך להיפגע גם כשהקרב כבר זז הלאה.', shape: 'soft', d: [5, 3, 2] },
  ice: { name: 'קרח', c: 0x7fdcff, c2: 0xffffff, tag: 'האטה, הקפאה וניפוץ', desc: 'צינה מצטברת עד שהאויב קופא במקום, ואז מכה אחת מנפצת אותו.', shape: 'flake', d: [3, 5, 2] },
  lightning: { name: 'ברק', c: 0xffe64a, c2: 0xffffff, tag: 'מהירות ושרשראות', desc: 'הכוח המהיר ביותר. הזרם קופץ מאויב לאויב והתלמיד קופץ איתו.', shape: 'spark', d: [4, 2, 5] },
  water: { name: 'מים', c: 0x2f8dff, c2: 0x9ff3ff, tag: 'הדיפה, זרימה וריפוי', desc: 'גלים שסוחפים קבוצות שלמות, ובועות שמרפאות תוך כדי קרב.', shape: 'ring', d: [3, 4, 3] },
  earth: { name: 'אדמה', c: 0xc98a4b, c2: 0xffe0a8, tag: 'כוח גולמי ושריון', desc: 'איטי, כבד ובלתי ניתן לעצירה. האדמה עצמה נלחמת לצידך.', shape: 'flake', d: [5, 5, 1] },
  wind: { name: 'רוח', c: 0x8ff0c8, c2: 0xffffff, tag: 'תעופה ושליטה בקבוצות', desc: 'סופות שמרימות אויבים, קפיצה משולשת ותעופה אמיתית.', shape: 'leaf', d: [3, 2, 5] },
  shadow: { name: 'צל', c: 0x8a4dff, c2: 0xff5fd2, tag: 'היעלמות, כפילים וגניבת חיים', desc: 'להיעלם, להופיע מאחור ולפגוע פי שלושה. הצללים מחזירים חיים.', shape: 'smoke', d: [5, 1, 4] },
  light: { name: 'אור', c: 0xfff0a0, c2: 0xffffff, tag: 'קרניים, חרבות וריפוי', desc: 'דיוק לטווח רחוק, חרבות אור מרחפות והילה שמרפאת.', shape: 'spark', d: [4, 4, 3] },
  nature: { name: 'טבע', c: 0x5fd84a, c2: 0xd8ff7a, tag: 'שורשים וחיות מלוות', desc: 'קוצים שכובלים, להקת זאבים ועץ עתיק שמתעורר לקריאה.', shape: 'leaf', d: [3, 4, 3] },
  cosmic: { name: 'קוסמי', c: 0xc264ff, c2: 0x6fe8ff, tag: 'כבידה, זמן וחורים שחורים', desc: 'לעצור את הזמן, להפוך את הכבידה ולהצית סופרנובה.', shape: 'spark', d: [5, 3, 3] },
};
export const PKEYS = Object.keys(POWERS);

export const REGIONS = {
  academy: { name: 'אקדמיית הכוחות', x: 0, z: 0, r: 100, lv: 1, c: '#e8c07a', boss: 'golem', sky: [0x1f74e0, 0xb4e2fa], fog: 0xbfe0ee, desc: 'כאן הכול מתחיל. חצר, מגדלים וזירת אימונים.' },
  forest: { name: 'היער המסתורי', x: -330, z: 90, r: 170, lv: 3, c: '#4fae5a', boss: 'treant', sky: [0x1f86c0, 0xc0ecd0], fog: 0x9ad4b8, desc: 'עצי ענק, פטריות זוהרות ולחישות בין הגזעים.' },
  desert: { name: 'המדבר העתיק', x: 340, z: 60, r: 180, lv: 6, c: '#e2a95a', boss: 'scorpion', sky: [0x3d8fd0, 0xffdfa6], fog: 0xf2d3a0, desc: 'פירמידות, חול טובעני ואוצרות של מלכים.' },
  city: { name: 'העיר הנטושה', x: -60, z: 385, r: 150, lv: 9, c: '#8d9aa8', boss: 'mech', sky: [0x3f7fbe, 0xd6dccf], fog: 0xb6c4c8, desc: 'בניינים ריקים. המכונות עדיין שומרות על אף אחד.' },
  ice: { name: 'ממלכת הקרח', x: -20, z: -400, r: 180, lv: 12, c: '#a9e4f7', boss: 'queen', sky: [0x24569c, 0xd9f2ff], fog: 0xcfe9f7, desc: 'ארמון קפוא תחת זוהר הקוטב.' },
  caves: { name: 'המערות התת־קרקעיות', x: -380, z: -300, r: 125, lv: 15, c: '#6f63b8', boss: 'spider', sky: [0x2c5a8c, 0xa7b9cc], fog: 0x9aaec0, desc: 'גבישים שרים בחושך, ומשהו מאזין להם.' },
  volcano: { name: 'הר הגעש', x: 370, z: -360, r: 165, lv: 18, c: '#e0563a', boss: 'dragon', sky: [0x6a2c4c, 0xff9a58], fog: 0xb0604c, desc: 'לבה, אפר ודרקון שלא ישן אלף שנה.' },
  cosmic: { name: 'האי הקוסמי', x: 430, z: 455, r: 120, lv: 22, c: '#b678ff', boss: 'potliar', sky: [0x0c0630, 0x6a3f9c], fog: 0x4a2f7a, desc: 'הכבידה חלשה כאן. במרכז האי ממתין פוטליאר.' },
};
export const RKEYS = Object.keys(REGIONS);

export const BOSSES = {
  golem: { name: 'גרניטון', title: 'גולם האימונים', lv: 2, hp: 520, region: 'academy', c: 0xe8b45a, seal: 'חותם האבן', lore: 'נבנה כדי לבחון תלמידים. מישהו לימד אותו לא לעצור.' },
  treant: { name: 'שורשאימה', title: 'לב היער האפל', lv: 5, hp: 950, region: 'forest', c: 0x7ad04a, seal: 'חותם העלה', lore: 'עץ השמירה של היער, עד שקול מוכר לחש לו שקרים.' },
  scorpion: { name: 'סרקופג', title: 'עקרב המלכים', lv: 8, hp: 1300, region: 'desert', c: 0xffb347, seal: 'חותם השמש', lore: 'נקבר עם המלך האחרון ונשאר רעב.' },
  mech: { name: 'שומר־אפס', title: 'מגן העיר הריקה', lv: 11, hp: 1650, region: 'city', c: 0x62e0ff, seal: 'חותם הפלדה', lore: 'הפקודה האחרונה שקיבל: אף אחד לא יוצא.' },
  queen: { name: 'איסמירה', title: 'מלכת הכפור', lv: 14, hp: 1850, region: 'ice', c: 0x9fe8ff, seal: 'חותם הכפור', lore: 'הקפיאה את הממלכה כדי להציל אותה.' },
  spider: { name: 'ארכנורה', title: 'אם הקורים', lv: 17, hp: 2150, region: 'caves', c: 0xb46bff, seal: 'חותם הגביש', lore: 'טווה מלכודות מחוטים של כוח גנוב.' },
  dragon: { name: 'פירוקסיס', title: 'דרקון הלבה', lv: 20, hp: 2500, region: 'volcano', c: 0xff6a2a, seal: 'חותם הלהבה', lore: 'שמר על הסוד של הכתר. עכשיו הוא שומר מפני כולם.' },
  potliar: { name: 'פוטליאר', title: 'שקרן הכוחות', lv: 24, hp: 4200, region: 'cosmic', c: 0xff4fa8, seal: 'כתר עשרת הכוחות', lore: 'המייסד השני של האקדמיה. לימד כל כוח, כדי לגנוב את כולם.' },
};
export const BOSS_ORDER = ['golem', 'treant', 'scorpion', 'mech', 'queen', 'spider', 'dragon', 'potliar'];

export const RARITY = { common: { n: 'רגיל', c: '#c9c3b8' }, rare: { n: 'נדיר', c: '#5fb4ff' }, epic: { n: 'אפי', c: '#c77dff' }, legend: { n: 'אגדי', c: '#ffb13d' } };
export const SLOTS = { gloves: 'כפפות', robe: 'גלימה', charm: 'קמע' };
// pow=עוצמה% hp=חיים en=אנרגיה crit=% cd=קירור% spd=% ls=גניבת חיים%
export const GEAR = {
  g0: { s: 'gloves', n: 'כפפות תלמיד', q: 'common', pow: 4 }, r0: { s: 'robe', n: 'גלימת אקדמיה', q: 'common', hp: 20 }, c0: { s: 'charm', n: 'קמע נחושת', q: 'common', en: 10 },
  g1: { s: 'gloves', n: 'כפפות קליפת אלון', q: 'rare', pow: 9, hp: 15 }, r1: { s: 'robe', n: 'גלימת טחב', q: 'rare', hp: 45, en: 10 }, c1: { s: 'charm', n: 'נבג זוהר', q: 'rare', cd: 6, en: 10 },
  g2: { s: 'gloves', n: 'כפפות חול לוהט', q: 'rare', pow: 12, crit: 4 }, r2: { s: 'robe', n: 'גלימת נוודים', q: 'rare', hp: 40, spd: 6 }, c2: { s: 'charm', n: 'עין הסקרב', q: 'epic', crit: 8, pow: 6 },
  g3: { s: 'gloves', n: 'כפפות מנוע', q: 'epic', pow: 17, cd: 5 }, r3: { s: 'robe', n: 'שריון לוחות קל', q: 'epic', hp: 95 }, c3: { s: 'charm', n: 'סוללה נצחית', q: 'epic', en: 35, cd: 7 },
  g4: { s: 'gloves', n: 'כפפות כפור', q: 'epic', pow: 20, en: 15 }, r4: { s: 'robe', n: 'גלימת הארמון', q: 'epic', hp: 90, cd: 7 }, c4: { s: 'charm', n: 'דמעת המלכה', q: 'epic', hp: 50, ls: 3 },
  g5: { s: 'gloves', n: 'כפפות משי אפל', q: 'epic', pow: 22, crit: 8 }, r5: { s: 'robe', n: 'גלימת קורים', q: 'epic', hp: 100, spd: 8 }, c5: { s: 'charm', n: 'גביש שר', q: 'epic', cd: 12 },
  g6: { s: 'gloves', n: 'טפרי דרקון', q: 'legend', pow: 32, crit: 8 }, r6: { s: 'robe', n: 'גלימת קשקשים', q: 'legend', hp: 160, pow: 6 }, c6: { s: 'charm', n: 'גחלת עתיקה', q: 'legend', pow: 12, ls: 5 },
  g7: { s: 'gloves', n: 'כפפות השביט', q: 'legend', pow: 36, cd: 8 }, r7: { s: 'robe', n: 'גלימת הכוכבים', q: 'legend', hp: 170, en: 30 }, c7: { s: 'charm', n: 'כתר עשרת הכוחות', q: 'legend', pow: 20, cd: 15, crit: 10 },
};
export const STAT = { pow: ['עוצמה', '%'], hp: ['חיים', ''], en: ['אנרגיה', ''], crit: ['סיכוי קריטי', '%'], cd: ['קיצור טעינה', '%'], spd: ['מהירות', '%'], ls: ['גניבת חיים', '%'] };
export const RGEAR = { academy: ['g0', 'r0', 'c0'], forest: ['g1', 'r1', 'c1'], desert: ['g2', 'r2', 'c2'], city: ['g3', 'r3', 'c3'], ice: ['g4', 'r4', 'c4'], caves: ['g5', 'r5', 'c5'], volcano: ['g6', 'r6', 'c6'], cosmic: ['g7', 'r7', 'c7'] };
export const SHOP = [{ potion: 1, price: 30 }, { gear: 'g1', price: 180 }, { gear: 'r1', price: 180 }, { gear: 'c2', price: 520 }, { gear: 'g3', price: 900 }, { gear: 'r3', price: 900 }, { gear: 'c5', price: 1300 }];

// אויבים: k=מודל ai=התנהגות
export const FOES = {
  dummy: { n: 'בובת אימון', k: 'dummy', ai: 'dummy', hp: 90, dmg: 0, r: .6, h: 2, spd: 0, c: 0xd9b27a },
  wisp: { n: 'רוחון תרגול', k: 'wisp', ai: 'caster', hp: 38, dmg: 6, r: .5, h: 1.2, spd: 3, c: 0x9fd0ff, fly: 1.3 },
  wolf: { n: 'זאב צללים', k: 'quad', ai: 'leaper', hp: 60, dmg: 11, r: .7, h: 1.3, spd: 7.2, c: 0x3f5a4a },
  shroom: { n: 'פטרייה ארסית', k: 'shroom', ai: 'spitter', hp: 70, dmg: 9, r: .7, h: 1.6, spd: 2, c: 0xc0458a },
  sprite: { n: 'רוח יער', k: 'wisp', ai: 'caster', hp: 48, dmg: 9, r: .5, h: 1.2, spd: 3.6, c: 0x9dff7a, fly: 1.5 },
  scarab: { n: 'עקרבון', k: 'scorp', ai: 'swarm', hp: 55, dmg: 10, r: .7, h: .9, spd: 6, c: 0x9a5a2a },
  mummy: { n: 'שומר הקבר', k: 'mummy', ai: 'melee', hp: 115, dmg: 15, r: .6, h: 2, spd: 3.6, c: 0xd8c79a },
  djinn: { n: 'ג׳ין חול', k: 'djinn', ai: 'caster', hp: 75, dmg: 12, r: .6, h: 2, spd: 3.6, c: 0xf0b050, fly: 1 },
  drone: { n: 'רחפן סיור', k: 'drone', ai: 'kiter', hp: 65, dmg: 9, r: .6, h: 1, spd: 5, c: 0x62e0ff, fly: 2.4 },
  sentinel: { n: 'זקיף חלוד', k: 'sentinel', ai: 'brute', hp: 190, dmg: 20, r: 1, h: 2.8, spd: 3, c: 0x9a6a4a },
  thief: { n: 'גנב כוחות', k: 'thief', ai: 'blinker', hp: 80, dmg: 14, r: .5, h: 1.9, spd: 6.4, c: 0x4a3a6a },
  frostwolf: { n: 'זאב כפור', k: 'quad', ai: 'leaper', hp: 80, dmg: 13, r: .75, h: 1.4, spd: 7.6, c: 0xcfeaff },
  knight: { n: 'אביר קרח', k: 'knight', ai: 'guard', hp: 170, dmg: 18, r: .7, h: 2.1, spd: 3.6, c: 0x7fc4ea },
  icewisp: { n: 'רוח צינה', k: 'wisp', ai: 'caster', hp: 65, dmg: 13, r: .5, h: 1.2, spd: 3.6, c: 0xaef0ff, fly: 1.6 },
  spiderling: { n: 'עכבישון', k: 'spider', ai: 'swarm', hp: 60, dmg: 11, r: .7, h: .9, spd: 6.6, c: 0x4a3a7a },
  bat: { n: 'עטלף גביש', k: 'bat', ai: 'diver', hp: 50, dmg: 13, r: .6, h: 1, spd: 7, c: 0x7a5ad0, fly: 2.6 },
  crawler: { n: 'זוחל גבישים', k: 'slime', ai: 'exploder', hp: 85, dmg: 26, r: .8, h: 1.2, spd: 4.4, c: 0x6fe0ff },
  imp: { n: 'שדון אש', k: 'imp', ai: 'kiter', hp: 85, dmg: 14, r: .5, h: 1.5, spd: 5.4, c: 0xe0402a },
  lavaslime: { n: 'ריר לבה', k: 'slime', ai: 'exploder', hp: 95, dmg: 30, r: .9, h: 1.3, spd: 4, c: 0xff6a1a },
  magmite: { n: 'גולם מגמה', k: 'golem', ai: 'brute', hp: 260, dmg: 25, r: 1.2, h: 3, spd: 3, c: 0x4a3030 },
  eye: { n: 'עין הריק', k: 'eye', ai: 'kiter', hp: 90, dmg: 15, r: .7, h: 1.4, spd: 4.6, c: 0xff5fd2, fly: 2 },
  starknight: { n: 'אביר כוכבים', k: 'knight', ai: 'guard', hp: 210, dmg: 22, r: .7, h: 2.1, spd: 4.4, c: 0x8a5ae0 },
  voidling: { n: 'צללון ריק', k: 'thief', ai: 'blinker', hp: 110, dmg: 19, r: .5, h: 1.9, spd: 7, c: 0x2a1a5a },
};
export const CAMPS = {
  academy: [['wisp', 'wisp'], ['wisp', 'wisp', 'wisp']],
  forest: [['wolf', 'wolf'], ['shroom', 'sprite'], ['wolf', 'wolf', 'sprite'], ['shroom', 'shroom', 'wolf'], ['sprite', 'sprite', 'wolf']],
  desert: [['scarab', 'scarab', 'scarab'], ['mummy', 'mummy'], ['djinn', 'mummy'], ['scarab', 'scarab', 'djinn'], ['mummy', 'mummy', 'djinn']],
  city: [['drone', 'drone'], ['sentinel', 'drone'], ['thief', 'thief'], ['sentinel', 'thief'], ['drone', 'drone', 'thief']],
  ice: [['frostwolf', 'frostwolf'], ['knight', 'icewisp'], ['frostwolf', 'frostwolf', 'icewisp'], ['knight', 'knight'], ['icewisp', 'icewisp', 'knight']],
  caves: [['spiderling', 'spiderling', 'spiderling'], ['bat', 'bat'], ['crawler', 'crawler'], ['spiderling', 'spiderling', 'bat'], ['crawler', 'bat', 'bat']],
  volcano: [['imp', 'imp'], ['lavaslime', 'lavaslime'], ['magmite', 'imp'], ['imp', 'imp', 'lavaslime'], ['magmite', 'lavaslime']],
  cosmic: [['eye', 'eye'], ['starknight', 'eye'], ['voidling', 'voidling'], ['starknight', 'voidling'], ['eye', 'starknight', 'voidling']],
};
export const RARES = {
  academy: ['דף מחברת בוער', 'דפי מחברת'], forest: ['פרח ירח', 'פרחי ירח'], desert: ['סקרב זהב', 'סקרבי זהב'], city: ['ליבת אנרגיה', 'ליבות אנרגיה'],
  ice: ['פתית נצחי', 'פתיתים נצחיים'], caves: ['גביש שר', 'גבישים שרים'], volcano: ['אובסידיאן חי', 'אבני אובסידיאן'], cosmic: ['אבק כוכבים', 'גרגרי אבק כוכבים'],
};
export const NPCS = {
  head: { n: 'אלמה, ראש האקדמיה', region: 'academy', look: { robe: 0x7a2f5f, hair: 0xe8e2da, skin: 0xd9a27a, hairStyle: 'long' } },
  trainer: { n: 'ברק, מאמן הקרב', region: 'academy', look: { robe: 0xb84a2a, hair: 0x2a1a14, skin: 0x9a6240, hairStyle: 'short' } },
  merchant: { n: 'פנינה, סוחרת', region: 'academy', look: { robe: 0x2f8a7a, hair: 0xd0662a, skin: 0xf0c8a0, hairStyle: 'bun' } },
  forest: { n: 'יערה, שומרת היער', region: 'forest', look: { robe: 0x3f7a3a, hair: 0x6a3a1a, skin: 0xc08a5a, hairStyle: 'long' } },
  desert: { n: 'סהר, חוקר קברים', region: 'desert', look: { robe: 0xd8a050, hair: 0x1a1210, skin: 0x8a5230, hairStyle: 'hood' } },
  city: { n: 'נועם, מתקן מכונות', region: 'city', look: { robe: 0x4a5a6a, hair: 0x9a9a9a, skin: 0xe0b48a, hairStyle: 'short' } },
  ice: { n: 'שלגית, נוודת הכפור', region: 'ice', look: { robe: 0xe8f2fa, hair: 0x2a3a5a, skin: 0xf0d0b8, hairStyle: 'hood' } },
  caves: { n: 'גבי, כורה הגבישים', region: 'caves', look: { robe: 0x6a5a3a, hair: 0x5a2a1a, skin: 0xc8946a, hairStyle: 'short' } },
  volcano: { n: 'רשף, נפח הלבה', region: 'volcano', look: { robe: 0x3a2a2a, hair: 0xc03a1a, skin: 0x7a4a30, hairStyle: 'bun' } },
  cosmic: { n: 'נובה, שומרת הכוכבים', region: 'cosmic', look: { robe: 0x3a2a7a, hair: 0xe0d0ff, skin: 0xb08ad0, hairStyle: 'long' } },
};
const q = (id, npc, n, t, type, target, need, coins, xp, gear) => ({ id, npc, n, t, type, target, need, coins, xp, gear });
export const SIDE = [
  q('a1', 'trainer', 'חימום', 'רוחוני התרגול ברחו מהכיתה. צריך להרגיע חמישה מהם.', 'kill', ['wisp'], 5, 60, 90),
  q('a2', 'merchant', 'דפים ברוח', 'מחברת הכשפים שלי התפזרה סביב האקדמיה. מצא ארבעה דפים.', 'collect', 'academy', 4, 80, 80, 'c0'),
  q('f1', 'forest', 'להקה בצל', 'הזאבים כבר לא זאבים. משהו אפל נכנס בהם.', 'kill', ['wolf'], 6, 110, 160),
  q('f2', 'forest', 'פרחי ירח', 'הם פורחים רק ליד כוח גדול. הבא לי ארבעה.', 'collect', 'forest', 4, 120, 160, 'c1'),
  q('d1', 'desert', 'מנוחת המלכים', 'השומרים קמו מהקברים. החזר חמישה מהם לישון.', 'kill', ['mummy'], 5, 170, 260),
  q('d2', 'desert', 'חידת השמש', 'ארבעת האובליסקים צריכים להביט אל המרכז. אני לא מצליח לבד.', 'puzzle', 'desert', 1, 190, 280, 'r2'),
  q('t1', 'city', 'השתקת הרחפנים', 'שישה רחפנים מסיירים בלי סוף. הגיע הזמן לכבות אותם.', 'kill', ['drone'], 6, 230, 380),
  q('t2', 'city', 'ליבות אנרגיה', 'עם ארבע ליבות אוכל להדליק שוב את האורות.', 'collect', 'city', 4, 240, 380),
  q('i1', 'ice', 'אבירים קפואים', 'הם נשבעו למלכה, והיא שכחה אותם. שחרר ארבעה.', 'kill', ['knight'], 4, 290, 520),
  q('i2', 'ice', 'ארבעת המשואות', 'הדלק את משואות הכפור לפני שהרוח תכבה אותן.', 'puzzle', 'ice', 1, 300, 540, 'c4'),
  q('c1', 'caves', 'קן מתחת לאדמה', 'העכבישונים סגרו לי את המכרה. שמונה פחות זה התחלה.', 'kill', ['spiderling'], 8, 340, 680),
  q('c2', 'caves', 'המנגינה האבודה', 'הגבישים חוזרים על שיר. נגן אותו בחזרה.', 'puzzle', 'caves', 1, 360, 700),
  q('v1', 'volcano', 'כיבוי שריפות', 'שישה שדוני אש. כן, אני יודע שזה הר געש.', 'kill', ['imp'], 6, 420, 880),
  q('v2', 'volcano', 'אובסידיאן חי', 'ארבע אבנים כאלה, ואחשל לך משהו שדרקון יקנא בו.', 'collect', 'volcano', 4, 450, 900, 'g6'),
  q('s1', 'cosmic', 'עיניים בריק', 'חמש עיניים צופות עלינו בשבילו. עצום אותן.', 'kill', ['eye'], 5, 520, 1100),
  q('s2', 'cosmic', 'אבק כוכבים', 'ארבעה גרגרים, והשמיים יזכרו את השם שלך.', 'collect', 'cosmic', 4, 550, 1100, 'r7'),
];
export const LORE = {
  academy: ['לוח ראשון', 'בראשית היה כוח אחד. עשרה חברים חילקו אותו ביניהם, כדי שאיש לא יחזיק בכולו.'],
  forest: ['לוח שני', 'שניים מהעשרה בנו בית ספר. אחת רצתה ללמד. אחד רצה לדעת איך לוקחים.'],
  desert: ['לוח שלישי', 'מלכי המדבר מסרו לו את סודם. למחרת לא זכרו שהיה להם כוח.'],
  city: ['לוח רביעי', 'העיר לא נחרבה במלחמה. תושביה פשוט איבדו את הכוחות ביום אחד, והלכו.'],
  ice: ['לוח חמישי', 'איסמירה הקפיאה את עמה כדי שלא יוכל לגנוב מהם. היא עדיין מחכה שזה ייגמר.'],
  caves: ['לוח שישי', 'שמו המקורי נמחק. נשאר רק מה שקראו לו אחר כך: פוטליאר, שקרן הכוחות.'],
  volcano: ['לוח שביעי', 'שבעה חותמות נועלים את הדרך אליו. הוא שלח את השומרים להשתגע, כדי שמישהו ישבור אותם.'],
  cosmic: ['לוח שמיני', 'הכתר אינו נותן כוח. הוא מחזיר אותו. לכן פוטליאר מעולם לא הצליח לחבוש אותו.'],
};
export const ACH = {
  power: ['הבחירה', 'בחר כוח באקדמיה'], boss1: ['ניצחון ראשון', 'הבס בוס'], boss4: ['כוח אולטימטיבי', 'הבס ארבעה בוסים'], potliar: ['סוף השקר', 'הבס את פוטליאר'], allreg: ['חוקר העולם', 'בקר בכל שמונת האזורים'],
  combo20: ['רצף', 'הגע לקומבו של 20'], combo50: ['סופה', 'הגע לקומבו של 50'], kill50: ['לוחם', 'הבס 50 אויבים'], kill250: ['אגדה', 'הבס 250 אויבים'], chest10: ['צייד אוצרות', 'פתח 10 תיבות'], chestAll: ['אין תיבה סגורה', 'פתח את כל התיבות'],
  lore3: ['קורא קדום', 'מצא שלושה לוחות'], loreAll: ['הסוד כולו', 'מצא את כל הלוחות'], puz4: ['פותר חידות', 'פתור ארבע חידות'], puzAll: ['מוח מבריק', 'פתור את כל החידות'], side5: ['עוזר לכולם', 'השלם חמש משימות צד'], sideAll: ['גיבור העם', 'השלם את כל משימות הצד'],
  lv10: ['מתקדם', 'הגע לרמה 10'], lv20: ['מאסטר', 'הגע לרמה 20'], maxab: ['שלמות', 'שדרג יכולת לרמה 5'], perfect: ['כמו רוח', 'התחמק ברגע המושלם 10 פעמים'], rich: ['עשיר', 'החזק 2,000 מטבעות'], nohit: ['בלתי נגיע', 'הבס בוס בלי להיפגע'], legend: ['אגדי', 'ציוד אגדי ראשון'],
};
