/* הזמן שעובר בטמגוצ׳י כשלא משחקים. נטען גם במשחק וגם במסך הבית, כדי ששניהם יראו אותם אחוזים.
   לא רץ ברקע: מחשבים לפי השעה כמה ירד מאז השמירה האחרונה. החיה הנוכחית יורדת בערך 25% בשעה, חיות אחרות שכבר טיפלו בהן בחצי קצב. עוצרים ב-5 */
window.SDA_TMG=(()=>{
const KEY='tamagotchi-pets-v1',RATE={food:.0075,fun:.0075,clean:.005,en:.005},MIN=5,cap=v=>Math.max(0,Math.min(100,v)),
one=(m,a,q)=>{let z=0;if(m.zz){z=Math.min(a,Math.max(0,100-m.en)/.05);m.en=cap(m.en+z*.05);if(m.en>=99.99)m.zz=false}
 for(const k in RATE){const s=(k=='en'?a-z:z*.35+a-z)*RATE[k]*q;m[k]=Math.max(Math.min(m[k],MIN),m[k]-s)}},
/* own: חיות שממלאים עליהן טופס גידול. חיה שהפסיקו לגדל קפואה. בשמירות ישנות אין own, ואז כל מי שטיפלו בו נחשב */
own=(S,k)=>{const m=S.p[k];return!!m&&(m.own==null?m.xp>0||k==S.cur:!!m.own)},avg=m=>Math.round((m.food+m.fun+m.en+m.clean)/4),
/* מצב שינה: S.slp הוא השעה שבה הדליקו אותו. בזמן הזה שום דבר לא זז, עד שמכבים אותו ביד */
age=(S,a)=>{if(!S||!S.p)return S;if(S.slp||!(a>0))return S;for(const k in S.p){const m=S.p[k];if(!m||typeof m.food!='number')continue;if(k==S.cur&&own(S,k))one(m,a,1);else if(own(S,k))one(m,a,.5)}return S},
/* מתנה יומית: S.gift={d:היום האחרון שנאספה, n:רצף, b:השיא}. הרצף נשבר אם דילגו על יום */
day=(o=0)=>{const d=new Date;d.setDate(d.getDate()+o);return d.toLocaleDateString('en-CA')},canGift=s=>!s.gift||s.gift.d<day(),run=s=>s.gift&&s.gift.d>=day(-1)?s.gift.n:0,
/* מצב החיות עכשיו, בלי לשמור. now: החיה הנוכחית, או חיה אחרת אם היא צריכה טיפול יותר. all: כל החיות שמגדלים, מי שהכי צריכה קודם */
rd=()=>{const s=JSON.parse(localStorage.getItem(KEY));if(!s||!s.p||!s.p[s.cur])return null;return age(s,(Date.now()-s.t)/1000)},mn=m=>m.zz?100:Math.min(m.food,m.fun,m.en,m.clean),
all=()=>{try{const s=rd();return s?Object.keys(s.p).filter(k=>own(s,k)).map(k=>({k,name:s.p[k].name,pct:avg(s.p[k]),cur:k==s.cur,zz:!!s.p[k].zz})).sort((a,b)=>a.pct-b.pct):[]}catch(e){return[]}},
now=()=>{try{const s=rd();if(!s)return null;const L=Object.keys(s.p).filter(k=>own(s,k));if(!L.length)return null;let c=L.includes(s.cur)?s.cur:L[0];for(const k of L)if(mn(s.p[k])<40&&mn(s.p[k])<mn(s.p[c]))c=k;return{...s.p[c],slp:s.slp||0,gift:canGift(s),run:run(s)}}catch(e){return null}},
WANT={food:'רוצה לאכול',fun:'רוצה לשחק',en:'רוצה לישון',clean:'צריך אמבטיה'},low=m=>Object.keys(WANT).sort((a,b)=>m[a]-m[b])[0];
return{own,avg,all,day,canGift,run,age,now,low,WANT}})();
