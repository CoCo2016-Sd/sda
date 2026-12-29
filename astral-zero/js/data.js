// All tunable content: astral powers, enemies, bosses, gear, NPCs, quests.
// h = hit window start (0..1 of the clip), m = damage multiplier, r = reach, a = half-arc, kb = knockback
export const POWERS = {
  void: {
    name: 'נוּל', en: 'NULL', title: 'כוח הריק', c: '#9a5bff', c2: '#e9d6ff', weapon: 'scythe', style: 'חרמש · קשתות רחבות שמושכות פנימה', hair: '#2b2147', eye: '#a977ff',
    desc: 'הריק שבין הדברים. מה שנמשך אליו אינו חוזר.', status: 'pull',
    combo: [['slashR', .5, 1, 3.5, 2.0], ['slashL', .48, 1.05, 3.5, 2.0], ['spin', .62, 1.4, 3.7, 3.2], ['over', .62, 2.1, 3.7, 1.2]],
    ab: [{ id: 'well', name: 'באר כבידה', cost: 26, cd: 7, d: 'פותח בור שמושך אויבים ומועך אותם.' }, { id: 'rift', name: 'קרע אירוע', cost: 30, cd: 8, d: 'חיתוך דרך המרחב: זינוק שמשאיר קרעים מתפוצצים.' }, { id: 'collapse', name: 'קריסה', cost: 42, cd: 14, d: 'כל מה שמסביב נמשך פנימה, ואז נזרק החוצה.' }],
    ult: { id: 'singularity', name: 'סינגולריות', d: 'חור שחור בולע את שדה הקרב.' }, evo: { A: ['אופק הבליעה', 'נזק +30%, מוקדי משיכה גדולים יותר'], B: ['המרחק שאינו', 'קירור מהיר ב־25%, זינוק מותיר קרע'] },
  },
  storm: {
    name: 'רַאיְג׳ין', en: 'RAIJIN', title: 'כוח הסערה', c: '#39c8ff', c2: '#f4fdff', weapon: 'dagger', style: 'פגיונות תאומים · מהירות מסחררת', hair: '#dfe9ff', eye: '#38d0ff',
    desc: 'הרעם מגיע תמיד אחרי הפגיעה.', status: 'shock',
    combo: [['slashR', .3, .62, 2.7, 1.5], ['slashL', .28, .62, 2.7, 1.5], ['thrust', .3, .75, 3.1, .8], ['multi', .55, .55, 3, 1.1, 4], ['spin2', .5, 1.5, 3.1, 3.2]],
    ab: [{ id: 'step', name: 'צעד הרעם', cost: 22, cd: 5, d: 'זינוק בזק דרך האויבים שלפניך.' }, { id: 'chain', name: 'שרשרת ברקים', cost: 28, cd: 7, d: 'ברק שקופץ בין שבעה אויבים.' }, { id: 'skyfall', name: 'נפילת שמיים', cost: 40, cd: 13, d: 'סופת ברקים סביבך.' }],
    ult: { id: 'judgement', name: 'גזר דין השמיים', d: 'השמיים נפתחים והרעם שופט.' }, evo: { A: ['לב הסערה', 'נזק +30%, ברקים מתפצלים'], B: ['מהירות האור', 'קירור מהיר ב־25%, זינוק מחשמל'] },
  },
  flame: {
    name: 'סינְדֶר', en: 'CINDER', title: 'כוח הלהבה', c: '#ff5a1f', c2: '#fff0b0', weapon: 'gauntlet', style: 'אגרופי מגן · מהלומות מתפוצצות', hair: '#8e2418', eye: '#ff9a2e',
    desc: 'אש שנולדה מכעס של מישהו אחר.', status: 'burn',
    combo: [['punchR', .34, .85, 2.4, 1.1], ['punchL', .32, .85, 2.4, 1.1], ['kick', .46, 1.3, 2.8, 1.5], ['upper', .5, 1.4, 2.6, 1.1], ['slam', .6, 2.3, 3.6, 3.2]],
    ab: [{ id: 'fireball', name: 'מטח גחלים', cost: 24, cd: 5, d: 'שלושה כדורי אש מתבייתים.' }, { id: 'eruption', name: 'שדרת הרי געש', cost: 32, cd: 9, d: 'עמודי אש מתפרצים בקו ישר.' }, { id: 'phoenix', name: 'צלילת עוף החול', cost: 42, cd: 13, d: 'המראה וצלילה בוערת.' }],
    ult: { id: 'supernova', name: 'סופרנובה', d: 'שמש קטנה נולדת בין הידיים.' }, evo: { A: ['אש לבנה', 'נזק +30%, פיצוצים רחבים יותר'], B: ['גחלת נצחית', 'קירור מהיר ב־25%, פגיעות מרפאות'] },
  },
  frost: {
    name: 'רַיְם', en: 'RIME', title: 'כוח הכפור', c: '#6fd6ff', c2: '#ffffff', weapon: 'spear', style: 'חנית · דקירות ארוכות ומדויקות', hair: '#bfe4f5', eye: '#7fe6ff',
    desc: 'לא קור. העדר מוחלט של תנועה.', status: 'chill',
    combo: [['thrust', .38, .9, 4, .7], ['thrust', .34, .9, 4, .7], ['slashR', .46, 1.15, 3.8, 1.9], ['multi', .62, .55, 4, .8, 4], ['over', .58, 1.9, 4, 1.1]],
    ab: [{ id: 'lances', name: 'רומחי קרח', cost: 24, cd: 5, d: 'חמישה רומחים חודרים.' }, { id: 'glacier', name: 'קרחון', cost: 32, cd: 9, d: 'גל קרח שמקפיא את כל מי שבדרכו.' }, { id: 'zerofield', name: 'שדה אפס', cost: 42, cd: 15, d: 'אזור שבו הכול מאט עד עצירה.' }],
    ult: { id: 'winter', name: 'חורף נצחי', d: 'קתדרלת קרח צומחת ומתנפצת.' }, evo: { A: ['לב הקרחון', 'נזק +30%, הקפאה ארוכה'], B: ['נשימת כפור', 'קירור מהיר ב־25%, חסימה מקפיאה'] },
  },
  lumen: {
    name: 'לוּמֶן', en: 'LUMEN', title: 'כוח האור', c: '#ffd45a', c2: '#ffffff', weapon: 'katana', style: 'קטאנה · חיתוכים נקיים וגלי אור', hair: '#f2e2b8', eye: '#ffc93b',
    desc: 'אור שזוכר כל מה שנגע בו.', status: 'mark',
    combo: [['slashR', .4, .9, 3, 1.7], ['slashL', .38, .9, 3, 1.7], ['upper', .44, 1.1, 3, 1.3], ['slashR', .36, 1, 3.1, 1.8], ['over', .56, 1.9, 3.3, 1.2]],
    ab: [{ id: 'orbit', name: 'כתר להבים', cost: 26, cd: 8, d: 'להבי אור סובבים אותך ופוגעים.' }, { id: 'ray', name: 'קרן שחר', cost: 32, cd: 8, d: 'קרן אור רציפה.' }, { id: 'bladerain', name: 'גשם חרבות', cost: 42, cd: 13, d: 'עשרות להבים יורדים על היעד.' }],
    ult: { id: 'dawns', name: 'אלף שחרים', d: 'אלף חיתוכים ברגע אחד.' }, evo: { A: ['שמש צהריים', 'נזק +30%, חיתוכים משגרים גלים'], B: ['אור ראשון', 'קירור מהיר ב־25%, סיכוי קריטי +15%'] },
  },
  chrono: {
    name: 'קַיירוֹס', en: 'KAIROS', title: 'כוח הזמן', c: '#2fe0a8', c2: '#fff3c4', weapon: 'great', style: 'להב המחוגים · מכות כבדות שחוזרות כהד', hair: '#3d5a56', eye: '#48f0bd',
    desc: 'הרגע הזה כבר קרה. גם זה.', status: 'echo',
    combo: [['slashR', .58, 1.4, 3.7, 1.9], ['slashL', .54, 1.4, 3.7, 1.9], ['spin', .66, 1.7, 3.9, 3.2], ['over', .7, 2.6, 4, 1.3]],
    ab: [{ id: 'timelance', name: 'מחוג השניות', cost: 24, cd: 6, d: 'הטלה שפוגעת, ואז פוגעת שוב.' }, { id: 'slowfield', name: 'שעון חול', cost: 30, cd: 11, d: 'בועת זמן שמאטה כל מה שבתוכה.' }, { id: 'rewind', name: 'הרצה לאחור', cost: 42, cd: 15, d: 'שלושה הדים מכים; החיים חוזרים אליך.' }],
    ult: { id: 'zerohour', name: 'שעת האפס', d: 'הזמן נעצר. המכות לא.' }, evo: { A: ['משקל הנצח', 'נזק +30%, הד כפול'], B: ['רגע שאול', 'קירור מהיר ב־25%, חלון התחמקות ארוך'] },
  },
};
export const EVO3 = { void: 'אַבִּיס', storm: 'קֵץ הרעם', flame: 'שמש שחורה', frost: 'דממת עולם', lumen: 'עדן', chrono: 'אינסוף' };
export const SECRET_EVO = { zero: ['ZERO', 'צורת האפס: כל הכוחות היו פעם אחד. נזק +60%, אנרגיה מתחדשת כפול.'], eclipse: ['ליקוי', 'שליטה מוחלטת: אין פריצות, קריטי +25%, התחמקות מאטה זמן תמיד.'] };
// A signature trait makes each awakening personal; it is rolled from the player's seed.
export const TRAITS = [
  ['צמא', 'פגיעות מחזירות 2% חיים', { leech: .02 }], ['נשימה שנייה', 'האנרגיה מתחדשת מהר ב־35%', { regen: .35 }], ['חוט דק', 'סיכוי קריטי +10%', { crit: .1 }], ['עור כוכבים', 'נזק נכנס פחות 12%', { def: .12 }], ['זעם שקט', 'נזק +25% מתחת ל־35% חיים', { rage: .25 }],
  ['רוח גבית', 'תנועה מהירה ב־12%', { speed: .12 }], ['הד', 'קומבו ארוך מ־20 מוסיף 15% נזק', { combo: .15 }], ['לב פתוח', 'האולטימטיב נטען מהר ב־30%', { ult: .3 }], ['אספן', 'רסיסים ושלל כפולים', { loot: 1 }], ['יד יציבה', 'שליטה נצברת מהר כפליים', { ctrl: 1 }],
];
export const RANKS = [['E', 0, 'ניצוץ'], ['D', 5, 'זרם'], ['C', 9, 'להבה'], ['B', 13, 'סערה'], ['A', 17, 'כוכב'], ['S', 22, 'קבוצת כוכבים'], ['ZERO', 28, 'מעבר לסולם']];

export const NODES = [ // skill tree: [id, name, desc, max, column, row, requirement]
  ['atk', 'חדות', 'נזק +6% לדרגה', 5, 0, 0], ['crit', 'נקודת שבר', 'קריטי +4% לדרגה', 4, 0, 1, 'atk'], ['combo', 'שטף', 'נזק גדל עם הקומבו: +5% לדרגה', 3, 0, 2, 'crit'],
  ['ab0', 'שכלול Q', 'נזק +20%, קירור −6%', 4, 1, 0], ['ab1', 'שכלול E', 'נזק +20%, קירור −6%', 4, 1, 1], ['ab2', 'שכלול R', 'נזק +20%, קירור −6%', 4, 1, 2], ['ult', 'שכלול אולטימטיב', 'נזק +25% לדרגה', 3, 1, 3, 'ab2'],
  ['hp', 'חוסן', 'חיים +10% לדרגה', 5, 2, 0], ['en', 'מאגר', 'אנרגיה +12 לדרגה', 4, 2, 1, 'hp'], ['dodge', 'רוח רפאים', 'חלון התחמקות מושלמת גדל', 3, 2, 2, 'en'], ['parry', 'חומת רגע', 'חלון חסימה מושלמת גדל', 3, 2, 3, 'en'],
];

/* ---------- enemies ---------- */
// atk: [kind, windup s, reach, damage mult, cooldown]
export const ENEMIES = {
  hollow: { name: 'חלול', kind: 'hollow', hp: 62, dmg: 9, sp: 4.6, r: .6, h: 2, xp: 14, c: '#ff5a5a', atk: [['swipe', .62, 2.5, 1, 1.5], ['dart', .8, 9, 1.2, 4]] },
  caster: { name: 'חלול לוחש', kind: 'hollow', o: { c: '#2a1a3a', g: '#c07bff' }, hp: 50, dmg: 10, sp: 3.6, r: .6, h: 2, xp: 18, c: '#c07bff', keep: 11, atk: [['shot', .8, 22, 1, 2.4], ['swipe', .6, 2.4, .8, 2]] },
  wolf: { name: 'זאב לחש', kind: 'wolf', hp: 82, dmg: 12, sp: 8.2, r: .7, h: 1.5, xp: 20, c: '#5dffd0', atk: [['swipe', .5, 2.5, 1, 1.4], ['dart', .62, 9, 1.3, 3.4]] },
  spore: { name: 'נבגון', kind: 'spore', hp: 70, dmg: 11, sp: 2.8, r: .6, h: 1.4, xp: 18, c: '#ffd76a', keep: 9, atk: [['lob', .9, 18, 1.1, 2.8], ['burst', .8, 3, 1.1, 4]] },
  scarab: { name: 'עוקץ־חול', kind: 'scarab', hp: 128, dmg: 16, sp: 5.6, r: 1, h: 1.6, xp: 28, c: '#ffc23d', atk: [['swipe', .55, 3, 1, 1.6], ['charge', .85, 12, 1.4, 5]] },
  sentinel: { name: 'שומר מקדש', kind: 'sentinel', hp: 210, dmg: 21, sp: 3.4, r: 1, h: 2.9, xp: 40, c: '#35e0d0', armor: 1, atk: [['swipe', .7, 3.8, 1, 1.7], ['burst', 1, 5, 1.3, 5], ['shot', .9, 20, .9, 4]] },
  knight: { name: 'אביר ריק', humanoid: { mask: 1, outfit: 'armor', coat: '#6f6a8c', top: '#2a2740', pants: '#2a2740', boots: '#4d4968', trim: '#b08cff', eye: '#c9a6ff', maskC: '#5d5880', style: 'none', scale: 1.15, bulk: 1.15, horns: '#4d4968', glove: '#4d4968' }, weapon: 'sword', wc: '#cfcbe2', hp: 230, dmg: 25, sp: 5.2, r: .7, h: 2.1, xp: 48, c: '#b08cff', blocks: .35, atk: [['swipe', .5, 3.2, 1, 1.2], ['swipe', .42, 3.2, .8, 1], ['charge', .8, 10, 1.4, 5]] },
  mage: { name: 'חוזה הכתר', humanoid: { mask: 1, outfit: 'robe', coat: '#3a2f5e', top: '#1c1730', pants: '#1c1730', trim: '#ff8ad0', eye: '#ff8ad0', style: 'none', crown: '#d8b8ff', scale: 1.12 }, hp: 170, dmg: 24, sp: 3.6, r: .6, h: 2.1, xp: 46, c: '#ff8ad0', keep: 12, float: 1, atk: [['shot', .7, 24, 1, 1.9], ['lob', .9, 20, 1.2, 4]] },
  golem: { name: 'גולם גביש', kind: 'golem', hp: 300, dmg: 26, sp: 3.2, r: 1.2, h: 2.7, xp: 55, c: '#a8ecff', armor: 1, atk: [['swipe', .75, 3.8, 1, 1.8], ['slam', 1, 5, 1.4, 4.5]] },
  awakened: { name: 'מתעורר', humanoid: { outfit: 'plain', coat: '#4b5168', top: '#8c3b3b', pants: '#2c3144', trim: '#ffb13b', eye: '#ff4b2b', style: 'wild', hair: '#4a3526' }, hp: 120, dmg: 14, sp: 5.6, r: .6, h: 1.8, xp: 26, c: '#ffb13b', aura: 1, atk: [['swipe', .5, 2.4, 1, 1.2], ['dart', .7, 9, 1.2, 4], ['shot', .8, 18, .9, 4]] },
  dummy: { name: 'בובת אימון', kind: 'sentinel', o: { c: '#b98d5c', g: '#ff8a5e' }, hp: 400, dmg: 0, sp: 0, r: .9, h: 2.8, xp: 2, c: '#ff8a5e', still: 1, atk: [] },
};
// Boss patterns: k kind, w windup, plus parameters. `red` attacks can be clashed with a heavy strike.
export const BOSSES = {
  kaien: { name: 'קַאיֶין', title: 'המתעורר שיצא משליטה', region: 'city', lv: 5, humanoid: { outfit: 'coat', coat: '#2b2d38', top: '#7a1f1f', pants: '#1c1e28', trim: '#ff3b2f', eye: '#ff3b2f', style: 'wild', hair: '#c9c4d4', scale: 1.35, seed: 3 }, weapon: 'katana', wc: '#ff4a35', hp: 1500, dmg: 17, sp: 7.5, r: .9, h: 2.4, c: '#ff4a35', x: 66, z: -34, R: 21, reward: 'ult', avatar: 1,
    pat: [{ k: 'combo', w: .5, n: 3, reach: 4 }, { k: 'charge', w: .7, len: 15, red: 1 }, { k: 'waves', w: .6, n: 3 }, { k: 'slam', w: .9, r: 6.5 }, { k: 'cross', w: .9, ph: 2 }], intro: ['היד שלי... היא לא מפסיקה לבעור.', 'כולם אומרים "לשלוט בכוח". אף אחד לא אומר איך!'], out: 'השקט הזה... שכחתי איך הוא נשמע. תודה.' },
  yggrath: { name: 'אִיגְרַת׳', title: 'לב היער', region: 'forest', lv: 8, kind: 'stag', scale: 1.9, hp: 3100, dmg: 23, sp: 7, r: 3, h: 8, c: '#7dffb0', x: -480, z: 60, R: 30, reward: 'ab2',
    pat: [{ k: 'sweep', w: .8, reach: 9, ang: 1.3 }, { k: 'charge', w: 1, len: 26, wide: 5, red: 1 }, { k: 'slam', w: 1.1, r: 10 }, { k: 'roots', w: .9, n: 7 }, { k: 'summon', w: .8, type: 'wolf', n: 3, ph: 2 }, { k: 'ringshot', w: .9, n: 18, ph: 2 }], intro: ['היער עוצר את נשימתו.', 'משהו עתיק מריח עליך את ליל האפס.'], out: 'אתם נושאים את אותו שיר... לך אליו. אל המקום שבו נשבר.' },
  sekhara: { name: 'סֶחָארָה', title: 'השמש הקבורה', region: 'desert', lv: 13, kind: 'colossus', scale: 2, hp: 5200, dmg: 31, sp: 4.6, r: 3, h: 10, c: '#ffb52e', x: 500, z: 30, R: 30, reward: 'evo',
    pat: [{ k: 'slam', w: 1.1, r: 10 }, { k: 'sweep', w: .9, reach: 10, ang: 1.4 }, { k: 'beam', w: 1.2, len: 34 }, { k: 'rain', w: .9, n: 12 }, { k: 'leap', w: 1.1, r: 12, red: 1 }, { k: 'ringshot', w: .9, n: 24, ph: 2 }, { k: 'cross', w: 1, ph: 2 }], intro: ['החול זז. לא מהרוח.', 'שלושה חותמות נשברו. השמש הקבורה פוקחת עין.'], out: 'הרשימה... נשלמה. אפס... חזר... הביתה.' },
  king: { name: 'אַלְדְּרֶן', title: 'המלך החלול', region: 'kingdom', lv: 18, humanoid: { mask: 1, outfit: 'armor', coat: '#3a3560', top: '#1b1830', pants: '#1b1830', boots: '#2d2950', trim: '#c79bff', eye: '#e2c4ff', maskC: '#d8cfe8', style: 'none', crown: '#e0b84a', scale: 3.2, bulk: 1.35, glove: '#2d2950', outline: .012 }, weapon: 'great', wc: '#a06cff', hp: 7600, dmg: 40, sp: 6.4, r: 1.9, h: 6, c: '#b08cff', x: 0, z: -459, R: 27, reward: 'evo2',
    pat: [{ k: 'combo', w: .7, n: 3, reach: 9 }, { k: 'leap', w: 1, r: 10, red: 1 }, { k: 'waves', w: .7, n: 5 }, { k: 'charge', w: .8, len: 24, wide: 4, red: 1 }, { k: 'summon', w: .8, type: 'knight', n: 2, ph: 2 }, { k: 'cross', w: .9, ph: 2 }, { k: 'rain', w: .8, n: 14, ph: 3 }], intro: ['כל ממלכה צריכה מישהו שיזכור אותה.', 'אני זוכר. אני זוכר גם אותך — הילד מהמעבדה. אפס.'], out: 'הכתר... כל כך קל עכשיו. בנקודת האפס... מחכה מי שהשארת מאחור.' },
  zero: { name: 'ZERO', title: 'מי שנשאר מאחור', region: 'zero', lv: 23, humanoid: { outfit: 'coat', coat: '#f3f3fb', top: '#101018', pants: '#e6e6f0', boots: '#ffffff', trim: '#111118', eye: '#ffffff', skin: '#efe6ea', style: 'spiky', hair: '#ffffff', scale: 1.5, glowTrim: 1 }, weapon: 'katana', wc: '#ffffff', hp: 11000, dmg: 46, sp: 9, r: 1, h: 2.7, c: '#cfd4ff', x: 5200, z: -50, R: 38, reward: 'end', avatar: 2, float: 1,
    pat: [{ k: 'combo', w: .42, n: 4, reach: 5 }, { k: 'charge', w: .55, len: 24, red: 1 }, { k: 'waves', w: .5, n: 5 }, { k: 'ringshot', w: .7, n: 26 }, { k: 'leap', w: .8, r: 9, red: 1 }, { k: 'rain', w: .7, n: 16, ph: 2 }, { k: 'cross', w: .8, ph: 2 }, { k: 'beam', w: 1, len: 40, ph: 2 }, { k: 'hole', w: 1, ph: 3 }], intro: ['סוף סוף. לקח לך נצח.', 'שברת אותי לאלפי ניצוצות ונתת אותי לזרים. רק כדי לא לכאוב.', 'אני הזיכרון שלך. בוא נראה אם מגיע לך לקבל אותי.'], out: '' },
  brood: { name: 'אם הקורים', title: 'הטווה שמתחת', region: 'cave1', lv: 8, kind: 'brood', scale: 1.3, hp: 2300, dmg: 22, sp: 6, r: 2, h: 3.6, c: '#4dffd2', zx: 0, zz: -130, R: 25, reward: 'node', side: 1, pat: [{ k: 'sweep', w: .7, reach: 7, ang: 1 }, { k: 'leap', w: 1, r: 8, red: 1 }, { k: 'ringshot', w: .8, n: 14 }, { k: 'summon', w: .8, type: 'spore', n: 3, ph: 2 }], intro: ['אלפי עיניים קטנות נפקחות יחד.'], out: '' },
  scarabking: { name: 'חֶפְּרִי', title: 'אוכל האוצרות', region: 'cave2', lv: 13, kind: 'scarab', scale: 3.4, hp: 3900, dmg: 29, sp: 6.5, r: 3, h: 5, c: '#ffb13b', zx: 0, zz: -130, R: 25, reward: 'node', side: 1, pat: [{ k: 'charge', w: .9, len: 30, wide: 6, red: 1 }, { k: 'sweep', w: .7, reach: 9, ang: 1.1 }, { k: 'slam', w: 1, r: 9 }, { k: 'rain', w: .8, n: 9 }, { k: 'summon', w: .8, type: 'scarab', n: 2, ph: 2 }], intro: ['ערימת הזהב נושמת.'], out: '' },
  titan: { name: 'טיטאן הגביש', title: 'לב הקרח', region: 'cave3', lv: 17, kind: 'golem', scale: 2.7, hp: 5400, dmg: 37, sp: 4.6, r: 2.8, h: 7, c: '#a8ecff', zx: 0, zz: -130, R: 25, reward: 'node', side: 1, pat: [{ k: 'slam', w: 1, r: 10 }, { k: 'combo', w: .8, n: 2, reach: 8 }, { k: 'roots', w: .8, n: 9 }, { k: 'leap', w: 1.1, r: 11, red: 1 }, { k: 'ringshot', w: .8, n: 20, ph: 2 }], intro: ['הקיר זז. הקיר הוא הוא.'], out: '' },
  echo: { name: 'ההד', title: 'מי שיכולת להיות', region: 'garden', lv: 21, mirror: 1, humanoid: { outfit: 'coat', coat: '#ffd9ea', top: '#5a3a68', pants: '#4a3458', trim: '#ff9fd0', eye: '#ff9fd0', style: 'long', hair: '#ffc7e2', scale: 1.25, seed: 5 }, weapon: 'scythe', wc: '#ff9fd0', hp: 7600, dmg: 42, sp: 9, r: .9, h: 2.2, c: '#ff9fd0', zx: 0, zz: -72, R: 29, reward: 'secret', side: 1, float: 1, pat: [{ k: 'combo', w: .42, n: 5, reach: 5 }, { k: 'charge', w: .5, len: 20, red: 1 }, { k: 'waves', w: .5, n: 5 }, { k: 'cross', w: .8 }, { k: 'hole', w: .9, ph: 2 }], intro: ['בעולם אחר לא שברת כלום. פשוט נשארת כאן, בגן.'], out: 'אז זה מה שבחרת. יפה.' },
};
export const CAMPS = [ // [x, z, level, types...]
  [-20, 330, 1, 'hollow', 'hollow'], [60, 270, 2, 'hollow', 'hollow', 'caster'], [-70, 190, 2, 'hollow', 'hollow', 'hollow'], [110, 190, 3, 'awakened', 'hollow'], [-190, -120, 4, 'awakened', 'hollow', 'caster'], [180, -150, 5, 'awakened', 'awakened'], [-20, -210, 9, 'awakened', 'caster', 'awakened'], [170, 100, 5, 'awakened', 'caster', 'hollow'],
  [-262, 60, 4, 'wolf', 'wolf'], [-300, -60, 5, 'wolf', 'spore', 'wolf'], [-350, 170, 5, 'spore', 'spore', 'wolf'], [-350, -20, 5, 'wolf', 'wolf', 'wolf'], [-430, 120, 6, 'wolf', 'spore', 'caster'], [-560, -60, 7, 'wolf', 'wolf', 'spore', 'spore'], [-450, -20, 6, 'spore', 'wolf', 'wolf'], [-400, 220, 7, 'awakened', 'wolf', 'spore'],
  [270, 40, 9, 'scarab', 'scarab'], [330, -90, 9, 'sentinel', 'scarab'], [370, 190, 10, 'sentinel', 'scarab', 'scarab'], [410, -40, 10, 'scarab', 'scarab', 'awakened'], [500, -120, 11, 'sentinel', 'sentinel', 'scarab'], [440, 110, 11, 'scarab', 'scarab', 'scarab'], [540, 130, 12, 'sentinel', 'caster', 'caster'], [350, -190, 10, 'scarab', 'awakened'],
  [-30, -290, 14, 'knight', 'knight'], [50, -330, 14, 'knight', 'mage'], [-60, -400, 15, 'knight', 'knight', 'mage'], [70, -400, 15, 'knight', 'knight', 'mage'], [130, -470, 16, 'knight', 'golem'], [-130, -440, 16, 'golem', 'mage', 'knight'], [-90, -330, 14, 'knight', 'knight'], [180, -370, 15, 'golem', 'golem'],
  [3004, -50, 6, 'spore', 'spore', 'caster'], [3040, -68, 7, 'spore', 'caster', 'spore'], [3504, -50, 11, 'scarab', 'scarab', 'sentinel'], [3540, -68, 12, 'sentinel', 'scarab'], [4004, -50, 15, 'golem', 'caster', 'caster'], [4040, -68, 16, 'golem', 'golem'],
];

/* ---------- gear ---------- */
export const RAR = [['רגיל', '#b9c0c9'], ['נדיר', '#58b8ff'], ['אפי', '#c07bff'], ['אגדי', '#ffb52e'], ['אסטרלי', '#ff5a7a']];
export const SLOTS = { core: ['ליבה', ['ליבת ניצוץ', 'ליבת תהודה', 'ליבת כוכב', 'ליבת ליקוי', 'ליבת אפס']], coat: ['מעיל', ['מעיל נודדים', 'מעיל האקדמיה', 'אדרת הסערה', 'גלימת הכתר', 'מעטה הליל']], charm: ['קמע', ['קמע חרס', 'קמע ירח', 'קמע לחישות', 'קמע שמש', 'קמע הזיכרון']] };
export const STATS = { atk: 'התקפה', hp: 'חיים', crit: 'קריטי %', en: 'אנרגיה', cdr: 'קירור %', spd: 'מהירות %' };

/* ---------- people & quests ---------- */
export const NPCS = [
  { id: 'hana', name: 'פרופ׳ האנה', role: 'ראש אקדמיית האסטרל', x: 0, z: -56, o: { female: 1, outfit: 'robe', coat: '#f1eef8', top: '#35588c', trim: '#c9a45a', hair: '#8b9bb8', eye: '#6f8fe0', style: 'long', glasses: 1, seed: 21 } },
  { id: 'rei', name: 'רֵיי', role: 'מאמן הקרב', x: 42, z: -30, o: { outfit: 'coat', coat: '#c9402f', top: '#22242f', trim: '#ffe0a0', hair: '#1c1b28', eye: '#ff7a4d', style: 'spiky', skin: '#f6cba8', seed: 14 } },
  { id: 'toma', name: 'טוֹמה', role: 'נפחית הליבות', x: -25, z: -10.5, o: { female: 1, outfit: 'plain', coat: '#7a4a2e', top: '#e2b25a', trim: '#7a4a2e', hair: '#d9582e', eye: '#4fc48a', style: 'buns', skin: '#c98f68', seed: 8 } },
  { id: 'miru', name: 'מירוּ', role: 'רוקחת', x: 23, z: 21, o: { female: 1, outfit: 'plain', coat: '#3a7a6a', top: '#e9f2e4', trim: '#ffb7d2', hair: '#f2b8cf', eye: '#d85a9a', style: 'pony', seed: 4 } },
  { id: 'jun', name: 'ג׳וּן', role: 'שליח גגות', x: -12, z: 34, o: { outfit: 'coat', coat: '#ffb52e', top: '#ffffff', trim: '#23283a', hair: '#5a7ad0', eye: '#ffb52e', style: 'spiky', scale: .9, seed: 17 } },
  { id: 'sora', name: 'סוֹרה', role: 'חוקרת היער', x: -232, z: 44, o: { female: 1, outfit: 'coat', coat: '#3f7a55', top: '#f0e8d4', trim: '#7dffb0', hair: '#3a2a22', eye: '#6fe08a', style: 'neat', skin: '#8c5a3e', seed: 6 } },
  { id: 'nadim', name: 'נדים', role: 'שומר המקדשים', x: 240, z: 10, o: { outfit: 'robe', coat: '#efe0c0', top: '#1fb7a6', trim: '#ffcf56', hair: '#20180f', eye: '#ffb52e', style: 'neat', skin: '#8c5a3e', seed: 25 } },
  { id: 'elin', name: 'רוחה של אלין', role: 'נסיכת הממלכה הנטושה', x: 20, z: -262, ghost: 1, o: { female: 1, outfit: 'robe', coat: '#c9c4ee', top: '#8d84c9', trim: '#ffffff', hair: '#e6e2ff', eye: '#b9a4ff', style: 'long', skin: '#dcdcf4', crown: '#e9e4ff', seed: 30 } },
];
// type: reach | kill | talk | train | boss | shrine ; at: marker
export const MAIN = [
  { t: 'לקום', d: 'האור בקצה המכתש קורא. ללכת אליו.', type: 'reach', at: [0, 384], r: 7 },
  { t: 'הדבר שבחושך', d: 'משהו יצא מהערפל. לשרוד.', type: 'kill', of: 'any', n: 3, at: [0, 372], wave: 1 },
  { t: 'הדרך לאסטרה', d: 'מגדלי אור מצפון. מישהו שם חייב לדעת מה קורה.', type: 'reach', at: [0, 112], r: 14 },
  { t: 'ראש האקדמיה', d: 'לדבר עם פרופ׳ האנה בחזית האקדמיה.', type: 'talk', of: 'hana', dlg: [['hana', 'אל תזוז. סליחה — הרגל של מעבדה. החיישנים שלי צורחים מאז שנכנסת בשער.'], ['me', 'לא נשאר לי שום זיכרון. רק התעוררות במכתש. ואז... זה.'], ['hana', 'מאז ליל האפס אנשים מתעוררים עם כוחות. אנחנו קוראים לזה אסטרל. רובם יודעים לפחות מי הם.'], ['hana', 'תן לי יד. אסרוק את החתימה שלך.'], ['scan'], ['hana', 'זה... לא ייתכן. החתימה הזאת ישנה יותר מליל האפס עצמו.'], ['hana', 'הכוח שלך עוד פראי. לפעמים הוא יתפרץ, לפעמים יפגע בך. ריי יכול לעזור.']] },
  { t: 'שיעור ראשון', d: 'לעבור את אימון השליטה אצל ריי, ליד הזירה.', type: 'train', at: 'rei' },
  { t: 'המתעורר הבורח', d: 'קאיין יצא משליטה בזירת האקדמיה. לעצור אותו.', type: 'boss', of: 'kaien', pre: [['rei', 'לא רע. בכלל לא רע.'], ['rei', 'רגע... שומעים? זאת הזירה. קאיין, אחד התלמידים. הכוח בולע אותו.'], ['rei', 'אני אפנה את האזרחים. לך יש סיכוי טוב יותר ממני, וזה מפחיד אותי.']] },
  { t: 'לחישות ממערב', d: 'לדווח להאנה.', type: 'talk', of: 'hana', dlg: [['hana', 'קאיין יחיה. זה יותר ממה שיכולתי להבטיח לאחרים.'], ['hana', 'כשנלחמתם, שלושה מקומות בעולם הגיבו לכוח שלך: היער, המדבר, והממלכה הנטושה.'], ['hana', 'שומרים. עתיקים. אני חושבת שהם מגנים על משהו, ואולי על זיכרון.'], ['me', 'אז אני הולך לשאול אותם.'], ['hana', 'היער ראשון. סורה מחכה לך בשער המערבי.']] },
  { t: 'אבני התהודה', d: 'להעיר שלוש אבני תהודה ביער הלחישות.', type: 'shrine', of: 'stone', n: 3 },
  { t: 'לב היער', d: 'שביל האור מוביל אל שורש העולם. איגרת׳ ממתין.', type: 'boss', of: 'yggrath' },
  { t: 'שמש קבורה', d: 'לשבור שלושה חותמות שמש במקדשי המדבר.', type: 'shrine', of: 'seal', n: 3, pre: [['me', 'ראיתי משהו. מעבדה. אור לבן. והיד שלי על מתג.'], ['sora', 'היער הראה לך זיכרון? הוא לא עושה את זה לאף אחד.'], ['sora', 'נדים שומר על שער המדבר. גם שם מישהו ישן.']] },
  { t: 'חצר השמש', d: 'סחארה התעוררה. להביס אותה.', type: 'boss', of: 'sekhara' },
  { t: 'שמות ברשימה', d: 'לחזור להאנה עם מה שנחשף.', type: 'talk', of: 'hana', dlg: [['me', 'היא קראה לי "אפס".'], ['hana', '...'], ['hana', 'היה פרויקט. לפני ליל האפס. ניסו לרכז את כל האנרגיה של העולם באדם אחד.'], ['hana', 'נבדק מספר אפס. הרשומות אומרות שהוא מת.'], ['me', 'והרשומות משקרות.'], ['hana', 'הממלכה של אלדרן מימנה את הפרויקט. אם נשארה אמת, היא שם. אפשר כבר להתפתח — הכוח שלך מוכן לזה.']] },
  { t: 'ממלכה בלי מלך', d: 'לגבור על אבירים ריקים בממלכת אלדרן.', type: 'kill', of: 'knight', n: 6, at: [0, -330] },
  { t: 'המלך החלול', d: 'אלדרן יושב על כיסאו בחצר הארמון.', type: 'boss', of: 'king' },
  { t: 'האמת', d: 'לספר להאנה.', type: 'talk', of: 'hana', dlg: [['me', 'אני זוכר עכשיו. אני הייתי נבדק אפס.'], ['me', 'הכוח גדל עד שהוא עמד למחוק הכול. אז שברתי אותו. פיזרתי אותו לכל אדם בעולם.'], ['hana', 'ליל האפס... לא היה אסון. הוא היה הצלה.'], ['me', 'אבל משהו נשאר שם. החלק שלא הצלחתי לתת לאף אחד.'], ['hana', 'השער שמאחוריי נפתח ברגע שנכנסת. הוא חיכה לך כל הזמן הזה.']] },
  { t: 'נקודת האפס', d: 'לעבור בשער שלפני האקדמיה ולפגוש את מי שנשאר מאחור.', type: 'boss', of: 'zero' },
  { t: 'הגורל לא כתוב', d: 'העולם פתוח. סודות, מערות והתפתחויות עוד מחכים.', type: 'free' },
];
export const SIDE = [
  { id: 's1', by: 'miru', t: 'עשבי ירח', d: 'לאסוף 6 עשבי ירח סביב האגם שמדרום־מערב.', type: 'pick', of: 'herb', n: 6, xp: 160, sh: 60, item: 1, say: 'עשבי הירח פורחים רק ליד האגם, ואני... קצת מפחדת מהחלולים. תביא לי שישה?', end: 'הם עדיין זוהרים! קח, זה עוזר גם למי שזוהר בעצמו.' },
  { id: 's2', by: 'toma', t: 'עפרת אודם', d: 'לאסוף 7 גושי עפרת אודם במדבר.', type: 'pick', of: 'ore', n: 7, xp: 420, sh: 160, item: 2, say: 'ליבות טובות צריכות אודם. האודם במדבר. המדבר מלא עקרבים. מתנדבים?', end: 'איכות משגעת. עבודה הוגנת, שכר הוגן.' },
  { id: 's3', by: 'jun', t: 'מרוץ הגגות', d: 'לעבור בכל טבעות הרוח לפני שהזמן נגמר.', type: 'race', xp: 220, sh: 90, item: 2, say: 'אף אחד לא עבר את המסלול שלי בפחות מ־75 שניות. קפיצה כפולה, גלישה, זינוק. מוכנים? הזמן מתחיל עכשיו!', end: 'רגע. מה?! אני דורש סיבוב חוזר!' },
  { id: 's4', by: 'sora', t: 'נשמות אבודות', d: 'לאסוף 5 אורות תועים ביער.', type: 'pick', of: 'wisp', n: 5, xp: 260, sh: 90, item: 1, say: 'האורות הירוקים האלה הם זיכרונות של עצים. החלולים אוכלים אותם. תאסוף כמה שאפשר.', end: 'הקשבת להם? הם אמרו לך תודה. באמת.' },
  { id: 's5', by: 'sora', t: 'הטווה שמתחת', d: 'להביס את אם הקורים במערת הפטרת.', type: 'boss', of: 'brood', xp: 500, sh: 200, item: 3, say: 'המערה מצפון לשורש העולם. שלחתי לשם רחפן. קיבלתי בחזרה קורים.', end: 'אז זה מה שאכל את הרחפן שלי.', after: 's4' },
  { id: 's6', by: 'nadim', t: 'מכת העוקצים', d: 'לחסל 10 עוקצי־חול.', type: 'kill', of: 'scarab', n: 10, xp: 480, sh: 180, item: 2, say: 'העוקצים חופרים מתחת למקדשים. עשרה פחות, והאבנים יחזיקו עוד אלף שנה.', end: 'סבא שלי היה אומר: מי ששומר על אבן, האבן שומרת עליו.' },
  { id: 's7', by: 'nadim', t: 'אוכל האוצרות', d: 'להביס את חפרי בכספת החולות, דרומית למדבר.', type: 'boss', of: 'scarabking', xp: 800, sh: 320, item: 3, say: 'בדרום יש כספת. היא מלאה זהב. גם הבטן של מי ששומר עליה.', end: 'הוא היה קטן כשראיתי אותו. ככה. כמו חתול.', after: 's6' },
  { id: 's8', by: 'elin', t: 'שמות לאבירים', d: 'לשחרר 8 אבירים ריקים.', type: 'kill', of: 'knight', n: 8, xp: 900, sh: 340, item: 3, say: 'היו להם שמות. הארין, סוטו, מיקה... שחרר אותם, ואני אזכור כל אחד.', end: 'הארין. סוטו. מיקה. עכשיו הם ישנים. תודה.' },
  { id: 's9', by: 'elin', t: 'לב הקרח', d: 'להביס את טיטאן הגביש בלב הקרח, מזרחית לממלכה.', type: 'boss', of: 'titan', xp: 1300, sh: 480, item: 4, say: 'אבא הסתיר את הלב של הממלכה בקרח. משהו עטף אותו ושכח להרפות.', end: 'חם כאן פתאום. שכחתי איך זה מרגיש.', after: 's8' },
  { id: 'mem', t: 'רסיסי זיכרון', d: 'שבעה רסיסים לבנים פזורים בעולם. מי שיאסוף את כולם יוכל לפתוח את הגן שמחוץ לזמן.', type: 'pick', of: 'mem', n: 7, xp: 1500, sh: 500, secret: 1 },
];
export const MEMS = ['"יום 1. נתנו לי מספר במקום שם. המספר הוא אפס."', '"יום 40. העץ בחצר פרח כשעברתי לידו. בינואר."', '"יום 112. חלמתי שאני השמש. המיטה נשרפה."', '"יום 200. המלך בא לראות. הוא הביא את הבת שלו. היא נתנה לי פרח."', '"יום 291. אני שומע את כולם. את כל העולם. בו־זמנית."', '"יום 299. פרופ׳ ה. בכתה היום. היא חשבה שאני ישן."', '"יום 300. אם אחלק את זה לכולם, אולי לאף אחד לא יכאב כל כך."'];
export const INTRO = ['לפני שלוש מאות ימים נסדקו השמיים.', 'בלילה אחד התעורר כוח בכל אדם על פני האדמה.', 'קראו לו ASTRAL.', 'יש מי שלמד לשלוט בו. יש מי שנבלע.', 'ורק אדם אחד התעורר בלי לזכור דבר.'];
export const AMBIENT = ['ראית את הסדק בשמיים? הוא גדל. אני בטוח שהוא גדל.', 'אחותי מדליקה נרות עם האצבעות. אמא שלי עדיין צועקת.', 'באקדמיה מגישים ראמן ביום שלישי. שווה להתעורר בשביל זה.', 'אל תיכנס ליער בלילה. גם ביום, בעצם.', 'אומרים שיש גן שלא מופיע במפות.', 'הארגזים האלה? תשבור, תשבור. כולם עושים את זה.', 'קפיצה כפולה, ואז להחזיק. ככה גולשים.', 'חסימה ברגע הנכון עוצרת כמעט הכול.', 'המלך אלדרן היה איש טוב. עד שלא היה.'];
