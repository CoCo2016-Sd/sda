/* עונה 4: אילת. דגן מנהל הימורים על משחקים מכורים, ומחזיק מפתח בכל אצטדיון והיכל בארץ. ארבעה עשר פרקים בארבע ערים */
import {G,S,V,clamp,rand,dist2,THREE} from './core.js';import * as W from './world.js';import {PL} from './world.js';import {NEWS} from './story.js';import {CH} from './season2.js';import './season3.js';
export const N3=CH.length;
const PI=Math.PI,E=(x,z)=>[9000+x,9000+z],J=(x,z)=>[3000+x,-9000+z],set=(k,v)=>S=>{S.flags[k]=v},two=(e,r)=>({a:e,who:{roy:r}}),HW=[2000,-60,0,0,'hware'],WR=[800,-60,0,0,'ware'],TN=[2200,-60,0,0,'tunnel'];
const en=()=>import('./ending.js');
const lose=(t='היעלמו')=>({k:'lose',t}),travel=(to,t)=>({k:'travel',to,t});
/* ---------- צלילה עם משימה: תיבות, מוקשים וחמצן ---------- */
/* מתחילים נקי: בלי הפלגה חופשית שעוד רצה ברקע */const dry=async()=>{G.wet?.stop();while(G.lock||G.cut)await new Promise(r=>setTimeout(r,60));G.wet?.stop()};
const diveFor=(n,sec,q)=>async m=>{const T=Math.min(4,m.triesCh==S.ch?m.tries||0:0);await dry();const w=await G.water.startDive({ms:1});if(!w)return'ok';const all=[[-16,-20],[18,-34],[-4,-46],[24,-8],[-24,-42]],bx=new THREE.BoxGeometry(1.1,.7,.8),bm=new THREE.MeshStandardMaterial({color:'#22252b',metalness:.5,roughness:.4}),st=new THREE.MeshStandardMaterial({color:'#c8202c',emissive:'#ff2a3a',emissiveIntensity:1.6}),sp=new THREE.SphereGeometry(.55,16,12),sk=new THREE.ConeGeometry(.09,.3,8);
 const box=all.slice(0,n).map(([x,z])=>w.add(x,z,g=>{const a=new THREE.Mesh(bx,bm),b=new THREE.Mesh(new THREE.BoxGeometry(1.12,.1,.82),st);a.position.y=b.position.y=.35;g.add(a,b)},.4));
 const mine=q?[[-8,-10],[8,-20],[-14,-32],[10,-42],[2,-30],[20,-20]].slice(0,q).map(([x,z],i)=>{const h=2.2+i%3*.9,o=w.add(x,z,g=>{const c=new THREE.Group(),b=new THREE.Mesh(sp,bm);c.add(b);for(let k=0;k<10;k++){const a=k*2.4,y=1-k/4.5,r=Math.sqrt(Math.max(0,1-y*y)),d=V(Math.cos(a)*r,y,Math.sin(a)*r).clone(),s=new THREE.Mesh(sk,st);s.position.copy(d).multiplyScalar(.62);s.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d);c.add(s)}c.position.y=h;const l=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,h,5).translate(0,h/2,0),bm);g.add(c,l)},h);return o}):[];
 const mx=sec*(1+T*.3);let ox=mx,got=0;G.ui.toast(G.water.HELP(),'מתחת למים');const r=await m.wait(dt=>{if(G.lock)return 0;const p=w.l;ox-=dt*(G.in.run?1.25:1);let b=null,bd=1e9;for(const q of box)if(!q.off){const d=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z);if(d<bd){bd=d;b=q}}for(const q of mine){const d=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z);if(!q.off&&d<1.35){q.off=1;q.g.visible=false;ox-=mx*.18;G.flash=.9;G.audio.crash(.7);G.ui.toast('מוקש! איבדתם חמצן')}}
  if(b){const g=b.g.position;m.goal({x:g.x,y:g.y,z:g.z},.9,'#7dffb0');w.aim=b;if(bd<2.2){b.off=1;b.g.visible=false;got++;ox=Math.min(mx,ox+mx*.12);G.audio.ui('cash');G.ui.toast(`${got} מתוך ${n}`,'התיבות של דגן')}}m.ui.meter(`חמצן · תיבות ${got} מתוך ${n}`,ox/mx,ox<mx*.25);if(ox<=0){m.why='נגמר החמצן';return'fail'}return got>=n?'ok':0});m.ui.meter();if(r=='ok'){m.mk.hide();m.tgt=null;await w.end()}return r};
/* ---------- מרדף סירות ---------- */
const boatFor=(name,o={})=>async m=>{const T=Math.min(4,m.triesCh==S.ch?m.tries||0:0),{PX,PZ}=await import('./eilat.js'),{Boat}=G.water,{live}=await import('./eilat2.js'),{seat,unseat}=await import('./cars.js'),{Person,loadModel}=await import('./people.js');await dry();const w=await G.water.startBoat({ms:1,x:150,z:112,yaw:0});if(!w)return'ok';const md=o.m||'m13';await loadModel(md);if(G.wet!=w)return'fail';
 const path=[[200,300],[300,120],[420,260],[380,480],[560,620],[300,700],[170,520],[100,420]],t=new Boat(live.set.boats[1],175,175,0),dr=new Person(md,{g:'m'});seat(dr,t.c);w.others.push(t);t.off=()=>{unseat(dr);dr.remove()};let i=0,h=0,far=0,bt=4,go=2.2;const bar=[],bg=new THREE.CylinderGeometry(.55,.55,1.3,14),bmt=new THREE.MeshStandardMaterial({color:'#d8402a',roughness:.5});
 t.tick=dt=>{const q=path[i],me=w.boat,d=Math.hypot(t.x-me.x,t.z-me.z),e=Math.atan2(Math.sin(Math.atan2(q[0]-t.x,q[1]-t.z)-t.yaw),Math.cos(Math.atan2(q[0]-t.x,q[1]-t.z)-t.yaw));const top=(d<20?20:d<70?16.5:12)*(1-T*.06);go-=dt;t.drive(dt,go>0?0:t.v<top?1:0,clamp(e*1.6,-1,1),top>20);if(t.v>top)t.v+=(top-t.v)*dt*2;if(Math.hypot(q[0]-t.x,q[1]-t.z)<26)i=(i+1)%path.length;dr.update(dt)};
 m.clear4=()=>{for(const b of bar)b.o.removeFromParent();bar.length=0};G.audio.want='chase';G.ui.toast((G.touch?'כפתור הריצה':'Shift')+': טורבו. היצמדו אליו והימנעו מהחביות','על המים');
 const r=await m.wait(dt=>{const me=w.boat,d=Math.hypot(t.x-me.x,t.z-me.z);m.tgt={x:PX+t.x,z:PZ+t.z,c:1};bt-=dt;if(go<0&&bt<0&&bar.length<7){bt=rand(3.5,5.5)+T;const q=new THREE.Mesh(bg,bmt);q.position.set(PX+t.x-Math.sin(t.yaw)*5,.1,PZ+t.z-Math.cos(t.yaw)*5);q.rotation.z=.4;G.scene.add(q);bar.push({o:q,t:G.t})}
  for(let k=bar.length-1;k>=0;k--){const b=bar[k],p=b.o.position;p.y=.05+Math.sin(G.t*2+k)*.12;const hit=Math.hypot(p.x-PX-me.x,p.z-PZ-me.z)<2.6;if(hit){me.v*=.25;me.vx*=.3;me.vz*=.3;h=Math.max(0,h-.08);G.flash=.7;G.audio.crash(.8)}if(hit||G.t-b.t>26){b.o.removeFromParent();bar.splice(k,1)}}
  h=clamp(h+(d<20?dt/(o.sec||13):-dt*.012));far=clamp(far+(d>190?dt/10:-dt*.3));m.ui.meter(far>.2?`${name} מתרחק!`:d<20?'צמודים אליו! להחזיק':`להתקרב אל ${name}`,far>.2?far:h,far>.2);if(far>=1){m.why=`${name} נעלם בים`;return'fail'}return h>=1?'ok':0});m.clear4();m.ui.meter();G.audio.want=null;m.tgt=null;if(r=='ok'){G.audio.win();await w.end()}return r};
/* משחק כדור על מידע */const bet=(key,need,lose)=>async m=>{const{shots}=await import('./stadium.js'),p=PL[key];for(;;){const r=await m.wait(()=>{m.goal({x:p.x,z:p.z},2,'#7dffb0');if(G.veh||G.lock||!m.near(p,3))return 0;m.ui.prompt(key.endsWith('stad')?'להתחיל בבעיטות':'להתחיל לזרוק','E');return G.in.use?'ok':0});if(r!='ok')return r;m.mk.hide();m.ui.prompt();const n=await shots(key);if(m.dead)return'fail';if(n>=need)return'ok';G.ui.toast(lose,'עוד סיבוב')}};
const S4=[
/* ---------------- 1: מירושלים לאילת ---------------- */
{t:'שלושה ימים',s:'חופש. בלי כספות, בלי מסכות, בלי נשק. זה היה הרעיון.',h:15.2,at:'jhome',area:'jer',pay:12000,steps:[
 {k:'cut',area:'jer',at:'jhome',h:15.2,mus:'s2',title:1,...two([-1,-.9,0,'idle'],[-1,.9,PI,'idle']),lines:[['roy','שלושה ימים באילת. בלי לפרוץ לכלום.','talk','wide'],['emily','ואם תהיה במלון כספת קטנה? כזאת, של אורחים?','sure','close'],['roy','איירה.','talk','close'],['emily','שאלתי רק על הגודל.','sure','two']]},
 travel('eil','צאו מירושלים בכביש 1, והמשיכו דרומה עד הסוף'),
 {k:'cut',area:'eil',at:'ecafe',h:17.6,mus:'s2',...two([-2,2,0,'idle'],[-.6,2.3,-.3,'idle']),lines:[['emily','תראה כמה כחול.','sad',[-4.6,2.1,-2.2,3,1.2,14,46]],['roy','ואף אחד לא יורה עלינו. מוזר.','talk','two'],['emily','תן לזה עשר דקות.','sure','close']]},
 {k:'go',to:'ehome',r:9,t:'סעו לדירה ששכרתם ברחוב הדקל'},
 {k:'cut',at:'ehome',h:18.4,mus:'tense',...two([-1.6,.3,.6,'idle'],[0,.9,-1.6,'idle']),lines:[['roy','מישהו השאיר לנו מעטפה מתחת לדלת. שני כרטיסים למסיבה בחוף.','talk','wide'],['emily','ומי יודע שאנחנו כאן?','sure','close'],['dagan','ברוכים הבאים לעיר שלי.','','back'],['roy','הטלפון שלך שוב מדבר לבד.','angry','close'],['emily','תשע דקות.','sure','close']]}]},
/* ---------------- 2: המסיבה ---------------- */
{t:'המסיבה על החוף',s:'כולם רוקדים. רק אחד עומד.',h:21.2,at:'ecafe',area:'eil',pay:13000,steps:[
 {k:'cut',area:'eil',at:'ecafe',h:21.2,mus:'glam',title:1,...two([-2,2,0,'idle'],[-.6,2.3,-.3,'idle']),lines:[['roy','תוכנית: נכנסים, שומעים מה הוא רוצה, יוצאים.','talk','wide'],['emily','ומתי רוקדים?','sure','close'],['roy','בין שומעים ליוצאים.','sure','close']]},
 {k:'go',to:'eparty',r:5,t:'לכו למסיבה על החוף'},
 {k:'cut',at:'eparty',h:21.8,mus:'glam',a:[-1.2,-4.4,1.9,'idle'],who:{roy:[-2.5,-3.5,1.9,'idle'],dagan:[.9,-3.8,-1.3,'idle'],f3:[4.6,-5.6,-2.6,'cheer'],m4:[5.9,-4.6,-2.2,'cheer'],f5:[3.4,-6.6,.4,'clap'],f2:[-5.4,-6,2.2,'cheer']},lines:[['dagan','איירה. רוי. הספר שלקחתם מסמדר? חצי מהשמות בו עבדו אצלי.','sure','wide'],['emily','אז אתה בא להגיד תודה.','sure','over'],['dagan','אני בא להציע עבודה. יש לי שישה מפתחות, בשישה מקומות. כל שבת, כל הארץ מהמרת. ורק אני יודע את התוצאה.','talk','close'],['roy','משחקים מכורים.','angry','close'],['dagan','משחקים בטוחים. תפתחו לי כספת אחת, ותישארו בחיים באילת.','','low'],['emily','יש לי חולשה. אני אוהבת הפתעות.','sure','close']]},
 {k:'foes',n:5,m:'m13',at:E(20,10),pts:[E(30,6),E(8,8),E(14,14),E(34,14),E(22,2)],side:'sec',hp:2.2,arm:['pistol','smg','pistol'],t:'המסיבה נגמרה! האנשים של דגן'},
 {k:'wanted',n:2},lose('משטרת אילת בדרך. היעלמו'),
 {k:'go',to:'egar',r:10,t:'הגיעו למוסך ליד הלגונה'},
 {k:'cut',at:HW,mus:'tense',a:[4.6,.6,1.2,'idle'],who:{roy:[6.4,1.4,-1.9,'idle'],mika:[3.4,2.6,1.5,'idle']},end:{at:'egar'},lines:[['mika','אני מיקה. מדריכת צלילה. והמוסך הזה שלי, אז תורידו את הרובה.','angry','wide'],['emily','סליחה. ערב ארוך.','talk','close'],['mika','דגן מחביא דברים בשונית שלי. תיבות, בין האלמוגים. שלחתי תמונות לכולם. אף אחד לא ענה.','sad','close'],['roy','אנחנו עונים.','sure','close']]}]},
/* ---------------- 3: צלילה ---------------- */
{t:'מתחת לכחול',s:'שלוש תיבות, בקבוק חמצן אחד.',h:9.4,at:'ecafe',area:'eil',pay:14000,steps:[
 {k:'cut',area:'eil',at:'ecafe',h:9.4,mus:'s2',title:1,a:[-2,2,0,'idle'],who:{roy:[-.6,2.3,-.3,'idle'],mika:[-1.2,4,PI,'idle']},lines:[['mika','שלוש תיבות. הוא שם סביבן מוקשים קטנים, אז לא לגעת בשום דבר אדום ועגול.','talk','wide'],['roy','ומה באלמוגים?','talk','close'],['mika','בהם בכלל לא לגעת.','angry','close'],['emily','אני כבר מחבבת אותה.','sure','two']]},
 {k:'go',to:E(-292,418),r:12,car:1,t:'סעו דרומה בכביש החוף אל שמורת האלמוגים'},
 {k:'go',to:'ereef',r:3,t:'לכו לקצה המזח'},
 {k:'fn',t:'אספו שלוש תיבות לפני שנגמר החמצן. שימו לב למוקשים',f:diveFor(3,120,4)},
 {k:'cut',at:'ereef',mus:'tense',a:[-3,-.8,1.6,'idle'],who:{roy:[-1.4,.8,-1.6,'idle'],mika:[-4.6,.9,1.5,'idle']},lines:[['roy','זה לא כסף. אלה רשימות. מי זוכה, באיזו דקה, באיזה הפרש. של שבת הבאה.','talk','wide'],['mika','הוא כותב את התוצאות לפני המשחק?','angry','close'],['emily','ויש פה גם מפה. שישה מפתחות: שלושה אצטדיונים, שלושה היכלים.','sure','close'],['roy','אז לא חופש.','sad','close'],['emily','סיבוב הופעות.','sure','two']]},
 {k:'foes',n:4,m:'m12',at:E(-328,412),sp:7,side:'sec',hp:2.2,arm:['smg','pistol'],t:'הם מחכים לכם על הכביש!'},
 {k:'wanted',n:2},lose()]},
/* ---------------- 4: סירות ---------------- */
{t:'בלי אורות',s:'בשתיים בלילה יוצאת סירה אחת. היא אף פעם לא רשומה.',h:1.6,at:'egar',area:'eil',pay:15000,steps:[
 {k:'cut',area:'eil',at:HW,h:1.6,mus:'tense',title:1,a:[4.6,.6,1.2,'idle'],who:{roy:[6.4,1.4,-1.9,'idle'],mika:[3.4,2.6,1.5,'idle']},end:{at:'egar'},lines:[['mika','השליח שלו יוצא הלילה בסירה, עם לוח הזמנים של המפתחות.','talk','wide'],['roy','יש לנו סירה?','talk','close'],['mika','יש לי סירה. אתם מחזירים אותה שלמה.','sure','close'],['emily','מגדירה שלמה?','sure','close']]},
 {k:'go',to:'eboat',r:3,t:'הגיעו לקצה מזח הסירות'},
 {k:'fn',t:'היצמדו לסירה של השליח עד שתיעצר',f:boatFor('השליח')},
 {k:'cut',at:'eboat',mus:'tense',...two([-1,-1.4,2.2,'idle'],[.5,-.2,-2,'idle']),lines:[['roy','לוח זמנים. תל אביב, חיפה, ירושלים. מפתח אחד מחליף ידיים בכל ערב.','talk','wide'],['emily','ומי שמחזיק את כל השישה?','sure','close'],['roy','פותח את המגדל של דגן. את כל הכסף, וכל השמות.','sure','close'],['emily','אני נוהגת.','sure','two']]},
 {k:'foes',n:5,m:'m13',at:E(150,-10),pts:[E(140,-12),E(160,-10),E(150,-20),E(134,-30),E(166,-30)],side:'sec',hp:2.2,arm:['smg','pistol','shotgun'],t:'מארב על הטיילת!'},
 lose()]},
/* ---------------- 5: בלומפילד ---------------- */
{t:'מפתח ראשון: בלומפילד',s:'האצטדיון ריק. כמעט.',h:20.4,at:'egar',area:'eil',pay:16000,steps:[
 {k:'cut',area:'eil',at:'egar',h:20.4,mus:'s2',title:1,...two([-1.4,.2,.6,'idle'],[.2,.8,-1.4,'idle']),lines:[['emily','תל אביב. בלומפילד. אבא היה מרים אותי על הכתפיים ביציע.','sad','wide'],['roy','איזה יציע?','talk','close'],['emily','זה הסוד היחיד שתצטרך לגלות לבד.','sure','close']]},
 travel('tlv','צאו מאילת בכביש 90 וסעו לתל אביב'),
 {k:'go',to:'tstad',r:12,t:'היכנסו לדשא של אצטדיון בלומפילד'},
 {k:'foes',n:6,m:'m11',at:[284,499],pts:[[262,486],[300,512],[276,516],[306,488],[250,505],[284,482]],side:'sec',hp:2.2,arm:['pistol','smg','pistol'],t:'הם חיכו ביציעים! נקו את המגרש'},
 {k:'act',at:[262,499.5],who:'roy',txt:'לפרוץ ללוח התוצאות',t:'רוי: פרוץ ללוח מהקופסה שעל הדשא',do:'hack',lv:2,lines:[['roy','המפתח היה בתוך המקרן. מפתח ראשון.'],['emily','אחד מתוך שישה. ויש שוטרים בשער.']],done:()=>{S.heists++}},
 {k:'wanted',n:3},lose('היעלמו ברחובות תל אביב')]},
/* ---------------- 6: היכל יד אליהו ---------------- */
{t:'מפתח שני: יד אליהו',s:'הוא מוכן לדבר. אבל רק עם מי שיודע לקלוע.',h:19,at:'tarena',area:'tlv',pay:16000,steps:[
 {k:'cut',area:'tlv',at:'tarena',h:19,mus:'s2',title:1,a:[-1.4,1.6,.8,'idle'],who:{roy:[-2.8,2.4,1.1,'idle'],uzi:[.4,3.4,-2.3,'idle']},lines:[['uzi','שלושים שנה אני מסדר פה את הכדורים. אף אחד לא שואל אותי כלום.','sad','wide'],['emily','אנחנו שואלים. איפה המפתח של דגן?','sure','over'],['uzi','בהיכל הזה מרוויחים תשובות. שלוש קליעות מחמש.','sure','close'],['roy','איירה, תגידי שאת יודעת לזרוק.','talk','close'],['emily','אני יודעת לקחת.','sure','close']]},
 {k:'fn',t:'קלעו שלוש מתוך חמש מקו העונשין',f:bet('tarena',3,'עוזי: ״שוב. עם הברכיים.״')},
 {k:'say',lines:[['uzi','ככה. המפתח במחסן הציוד, מתחת ליציע. שני שומרים, לא שלנו.']]},
 {k:'zone',z:'ware',at:'tarena',ret:1,n:'מחסן הציוד של ההיכל',quiet:1,t:'רדו למחסן הציוד שמתחת ליציע'},
 {k:'foes',n:5,m:'guard',at:[806,0],zone:'ware',side:'sec',hp:2.2,arm:['pistol','smg'],t:'השומרים של דגן!'},
 {k:'cut',at:WR,mus:'tense',...two([5.6,.7,1.2,'idle'],[7.2,1.6,-1.9,'idle']),lines:[['emily','מפתח שני. בתוך כדור. מי מחביא משהו בתוך כדור?','sure','wide'],['roy','מי שבטוח שאף אחד לא יבעט.','talk','close']]},
 {k:'exit',t:'צאו מהמחסן'},
 {k:'foes',n:4,m:'m11',at:[755,545],sp:8,side:'sec',hp:2.2,arm:['smg','shotgun'],t:'יש עוד ברחבה שבחוץ!'},
 {k:'wanted',n:2},lose()]},
/* ---------------- 7: סמי עופר ---------------- */
{t:'מפתח שלישי: סמי עופר',s:'חיפה מקבלת אתכם באורות מלאים.',h:20.6,at:'tarena',area:'tlv',pay:17000,steps:[
 travel('hai','המפתח הבא בחיפה. צאו מתל אביב בכביש החוף'),
 {k:'cut',area:'hai',at:[444.5,.16,-3114],h:20.6,mus:'s2',title:1,...two([-1.4,.4,PI,'idle'],[.2,-.4,PI,'idle']),lines:[['roy','חצי עיר ירוקה, חצי עיר אדומה, ומגרש אחד.','talk','wide'],['emily','ודגן באמצע, לוקח אחוזים מכולם.','angry','close'],['roy','האורות דלוקים. אין היום משחק.','sure','close']]},
 {k:'go',to:[444,-3160],r:12,t:'היכנסו לאצטדיון סמי עופר'},
 {k:'foes',n:6,m:'m13',at:[444,-3176],pts:[[420,-3190],[470,-3190],[444,-3196],[410,-3170],[478,-3170],[452,-3186]],side:'sec',hp:2.3,arm:['smg','rifle','pistol'],t:'הזרקורים היו בשבילכם! נקו את הדשא'},
 {k:'foes',n:4,m:'m12',at:[444,-3160],sp:12,side:'sec',hp:2.4,arm:['shotgun','smg'],t:'גל שני, מהשער!'},
 {k:'act',at:[444.5,-3175.5],who:'emily',txt:'לפתוח את התיבה',t:'איירה: פתחי את התיבה שקבורה בנקודת האמצע',do:'safe',lv:2,lines:[['emily','שלישי. חצי דרך.'],['roy','חצי דרך, וכל משטרת חיפה.']],done:()=>{S.heists++}},
 {k:'wanted',n:3},lose('היעלמו ברחובות חיפה')]},
/* ---------------- 8: רוממה ---------------- */
{t:'מפתח רביעי: רוממה',s:'ברקו חייב לכם טובה. או שאתם לו.',h:22,at:'hgar',area:'hai',pay:17000,steps:[
 S=>({k:'cut',area:'hai',at:HW,h:22,mus:'tense',title:1,a:[4.6,.6,1.2,'idle'],who:{roy:[6.4,1.4,-1.9,'idle'],barko:[3.2,2.6,1.4,'idle']},end:{at:'hgar'},lines:[['barko',S.flags.barko=='ally'?'שמעתי ששוב אתם צריכים אותי. התגעגעתי.':'אמרתם לי להתרחק. התרחקתי. זה היה משעמם.','sure','wide'],['barko','השליח עם המפתח מחכה מאחורי היכל רוממה. כשהוא יראה אתכם, הוא ייסע.','talk','close'],['roy','אז ניסע יותר מהר.','sure','close']]}),
 {k:'chase',car:'coupe',who:'any',name:'השליח',from:[357,-3240],yaw:0,color:'#b01828',hp:130,path:[[357,-3130],[345,-3097],[224,-3097],[207,-3110],[207,-3235],[195,-3253],[76,-3253],[57,-3265],[57,-3385],[74,-3397],[345,-3397],[357,-3410],[357,-3540],[345,-3547],[224,-3547],[207,-3535],[207,-3415],[195,-3397],[74,-3397],[57,-3385],[57,-3265]],t:'עצרו את השליח של דגן!'},
 {k:'foes',n:5,m:'m13',at:[284,-3120],sp:9,side:'sec',hp:2.3,arm:['smg','pistol','shotgun'],far:'הליווי שלו התבצר ליד היכל רוממה. סעו לשם',t:'הליווי של השליח'},
 {k:'act',at:[284.5,-3183.5],who:'roy',txt:'לפתוח את לוח הבקרה של ההיכל',t:'רוי: היכנס להיכל ופרוץ ללוח שבמרכז הפרקט',do:'hack',lv:3,lines:[['roy','רביעי. הוא היה בתוך שעון הזריקות.'],['dagan','ארבעה מפתחות. אתם באמת טובים. בואו לירושלים, נדבר.']],done:()=>{S.heists++}},
 {k:'wanted',n:3},lose()]},
/* ---------------- 9: טדי ---------------- */
{t:'מפתח חמישי: טדי',s:'בירושלים הכול עולה למעלה. גם המחיר.',h:16.4,at:'hhome',area:'hai',pay:18000,steps:[
 {k:'cut',area:'hai',at:'hhome',h:12.4,mus:'s2',title:1,...two([-3,8,-1.4,'idle'],[-4.8,8.8,1.9,'idle']),lines:[['roy','הוא הזמין אותנו. זאת מלכודת.','talk','wide'],['emily','ברור שזאת מלכודת. השאלה של מי.','sure','close']]},
 travel('jer','צאו מחיפה וסעו לירושלים'),
 {k:'go',to:[2985,-8750],r:12,t:'היכנסו לאצטדיון טדי'},
 {k:'cut',at:[2985,.2,-8772,0],h:16.6,mus:'tense',a:[-1.2,1,2.4,'idle'],who:{roy:[-2.6,1.6,2.2,'idle'],dagan:[1.4,-1.2,-.7,'idle']},lines:[['dagan','שלושים אלף כיסאות. וכולם חושבים שהם רואים ספורט.','sure','wide'],['emily','הם באים בשביל מה שאי אפשר לדעת מראש. את זה אתה גונב.','angry','over'],['dagan','קחו את המפתח החמישי. מתנה. תראו אם תצאו איתו מהשער.','','low']]},
 {k:'foes',n:7,m:'agent',at:[2985,-8784],pts:[[2960,-8798],[3010,-8798],[2985,-8802],[2950,-8784],[3020,-8784],[2972,-8806],[2998,-8806]],side:'sec',hp:2.4,arm:['rifle','smg','pistol'],t:'מלכודת! עברו את השומרים של דגן'},
 {k:'say',lines:[['dagan','לא רע. את הבא תצטרכו לתפוס.'],['roy','השליח שלו יוצא בדרך חברון. רכב שחור.']]},
 {k:'chase',car:'suv',who:'any',name:'השליח',from:J(223,400),yaw:PI,color:'#101216',hp:140,path:[J(223,160),J(210,147),J(70,147),J(57,130),J(57,26),J(44,15),J(-80,15),J(-93,30),J(-93,140),J(-93,270),J(-93,410),J(-80,423),J(50,423),J(63,410),J(63,310),J(76,303),J(210,303),J(223,290),J(223,160),J(210,147),J(70,147),J(57,130)],t:'עצרו את השליח עם הרשימה של ההיכל!'},
 {k:'wanted',n:3},lose()]},
/* ---------------- 10: פיס ארנה ---------------- */
{t:'מפתח שישי: פיס ארנה',s:'הכספת האחרונה נמצאת מתחת לפרקט.',h:22.6,at:'jgar',area:'jer',pay:20000,steps:[
 {k:'cut',area:'jer',at:'jgar',h:22.6,mus:'tense',title:1,...two([-1.4,-4,.6,'idle'],[-.4,-1.6,PI,'idle']),lines:[['roy','מתחת לפיס ארנה עוברת מנהרה ישנה. סמדר חפרה, דגן קנה.','talk','wide'],['emily','תמיד יש מנהרה.','sure','close'],['roy','בירושלים? תמיד.','sure','close']]},
 {k:'zone',z:'tunnel',at:'jarena',ret:1,n:'המנהרה שמתחת להיכל',quiet:1,t:'היכנסו לפיס ארנה ורדו למנהרה'},
 {k:'foes',n:5,m:'m11',at:[2197,0],zone:'tunnel',side:'sec',hp:2.4,arm:['smg','pistol','shotgun'],t:'העמודים הם מחסה. התקדמו'},
 {k:'act',at:[2215,-60,0],who:'roy',txt:'לכבות את האזעקה',t:'רוי: כבה את האזעקה במחשב שליד השולחן',do:'hack',lv:3},
 {k:'act',at:[2218.4,-60,3.6],who:'emily',txt:'לפתוח את הכספת',t:'איירה: פתחי את הכספת השישית',do:'safe',lv:3,lines:[['emily','שישי. כולם אצלנו.'],['roy','אז למה אני לא שומע אף אחד מאחורינו?']],done:()=>{S.heists++}},
 {k:'foes',n:5,m:'agent',at:[2190,0],zone:'tunnel',side:'sec',hp:2.4,arm:['rifle','shotgun','smg'],t:'עכשיו שומעים! פנו את היציאה'},
 {k:'exit',t:'צאו מהמנהרה'},
 {k:'call',ring:1,who:'mika',lines:[['mika','איירה? הם לקחו את המוסך שלי. ואותי. דגן אומר: המפתחות, עד הזריחה.'],['emily','מיקה, אנחנו בדרך.'],['roy','ארבע שעות נסיעה.'],['emily','שלוש.']]},
 {k:'wanted',n:3},lose()]},
/* ---------------- 11: חוזרים דרומה ---------------- */
{t:'עד הזריחה',s:'יש לו את מיקה. יש לכם פרארי.',h:3.6,at:'jgar',area:'jer',pay:20000,steps:[
 {k:'cut',area:'jer',at:'jgar',h:3.6,mus:'tense',title:1,...two([-1.4,-4,.6,'idle'],[-.4,-1.6,PI,'idle']),lines:[['roy','אם ניתן לו את המפתחות, הוא מנצח.','talk','wide'],['emily','ואם לא ניתן, מיקה מפסידה.','sad','close'],['roy','אז מה התוכנית?','talk','close'],['emily','להגיע מוקדם. אף אחד לא מתכונן לזה.','sure','close']]},
 {k:'car',gift:'ferrari',only:'ferrari',at:[3225,-8514,PI],t:'היכנסו לפרארי'},
 travel('eil','סעו דרומה, עד אילת'),
 {k:'race',limit:105,t:'הם מחזיקים אותה במצפה, בקצה כביש החוף. מהר!',pts:[E(396,-380),E(396,-180),E(396,-70),E(260,-46),E(110,-46),E(-40,-46),E(-190,-46),[8728,9000],[8727,9045],[8722,9090],[8723,9135],[8726,9180],[8720,9225],[8704,9270],[8685,9315],[8674,9360],[8673,9405],[8671,9450],[8664,9495],[8657,9540]]},
 {k:'foes',n:6,m:'m13',at:E(-330,596),pts:[E(-330,584),E(-326,604),E(-332,612),E(-336,594),E(-341,606),E(-337,578)],side:'sec',hp:2.4,arm:['rifle','smg','shotgun'],t:'שחררו את מיקה!'},
 {k:'cut',at:'elook',h:5.7,mus:'sad',a:[2,1,1.2,'idle'],who:{roy:[.6,2.4,1.4,'idle'],mika:[3.6,1.8,-1.9,'idle']},lines:[['mika','אמרתי לו שתבואו. הוא צחק.','sad','wide'],['emily','ועכשיו?','talk','close'],['mika','עכשיו אני רוצה את השונית שלי נקייה. ואותו בבית סוהר.','angry','close'],['roy','יש לנו שישה מפתחות ומגדל אחד.','sure','close']],choice:{q:'מה עושים עם מיקה?',o:[{t:'היא באה איתנו. היא מכירה את הים',f:set('mika','with')},{t:'שולחים אותה למקום בטוח',f:set('mika','safe')}]}},
 {k:'wanted',n:2},lose()]},
/* ---------------- 12: המגדל ---------------- */
{t:'שישה מפתחות',s:'המגדל השחור. הדלת היחידה בעיר שאין עליה שלט.',h:22.8,at:'ehome',area:'eil',pay:24000,steps:[
 {k:'cut',area:'eil',at:'ehome',h:22.8,mus:'tense',title:1,...two([-1.6,.3,.6,'idle'],[0,.9,-1.6,'idle']),lines:[['roy','קומה ראשונה: אירוע לאורחים. מאחוריו, החדר של המפתחות.','talk','wide'],['emily','אוהבת אנשים שמסתירים כספת מאחורי מסיבה.','sure','close']]},
 {k:'zone',z:'gala',at:'ehq',n:'המגדל של דגן',ret:1,quiet:1,t:'היכנסו למגדל של דגן'},
 {k:'guards',from:[-14,8],list:[['guard',[[11,9],[11,-9]]],['guard',[[-1,9],[-1,-8]]]],folks:[['m9',4,-3,.6,'talk'],['f10',5,-1.4,-2.4,'listen'],['f5',10,4.4,3,'listen']],see:6.5,note:'התגנבו עם C. מי שמתגלה נכנס לקרב'},
 {k:'act',at:[995.2,-60,-2.2],who:'roy',txt:'להשתלט על המצלמות',t:'רוי: השתלט על המצלמות מאחורי הבר',do:'hack',lv:3},
 {k:'act',at:[1014.8,-60,6],who:'emily',txt:'לסובב את ששת המפתחות',t:'איירה: פתחי את החדר של דגן עם ששת המפתחות',do:'safe',lv:3,lines:[['emily','כסף. ורשימה של כל מי ששיחק בשבילו.'],['dagan','ואני. תסתובבו.']],done:()=>{S.heists++;G.audio.sting()}},
 {k:'foes',n:6,m:'agent',at:[1003,2],zone:'gala',side:'sec',hp:2.5,arm:['rifle','smg','shotgun'],t:'דגן בורח! עברו את השומרים שלו'},
 {k:'wanted',n:4,held:1},{k:'exit',t:'צאו מהמגדל!'},
 {k:'foes',n:4,m:'m12',at:E(325,-166),sp:9,side:'sec',hp:2.4,arm:['smg','rifle'],t:'הם חוסמים את הרחוב'},
 lose('היעלמו. דגן רץ לסירה')]},
/* ---------------- 13: דגן ---------------- */
{t:'הים לא שייך לאף אחד',s:'סירה אחת בורחת. סירה אחת לא מוותרת.',h:5.4,at:'eboat',area:'eil',pay:26000,steps:[
 S=>({k:'cut',area:'eil',at:'eboat',h:5.4,mus:'tense',title:1,a:[-1,-1.4,0,'idle'],who:{roy:[.5,-1,0,'idle'],...(S.flags.mika=='with'?{mika:[-2.1,-2.2,.3,'idle']}:{})},lines:[['roy','הוא כבר על המים. אם הוא יוצא מהמפרץ, איבדנו אותו.','talk','wide'],...(S.flags.mika=='with'?[['mika','הוא חייב לעקוף את השונית. תחתכו לו את הדרך.','sure','close']]:[]),['emily','אז הוא לא יוצא.','sure','close']]}),
 {k:'fn',t:'היצמדו לסירה של דגן עד שהמנוע שלו ייכנע',f:boatFor('דגן',{m:'m14',sec:17})},
 {k:'cut',at:'eboat',h:6.1,mus:'sad',a:[-1.2,-1.6,.9,'idle'],who:{roy:[-.2,-3,.6,'idle'],dagan:[.9,-.4,-2.3,'crouch']},lines:[['dagan','אתם חושבים שזה ייגמר? מחר מישהו אחר יכתוב את התוצאות.','angry','wide'],['emily','אולי. אבל בשבת הקרובה אף אחד לא יודע מי ינצח.','sure','over'],['roy','זה נקרא משחק.','sure','close']],choice:{q:'מה עושים עם הרשימה של דגן?',o:[{t:'מפרסמים הכול. שכל הארץ תראה',f:set('end4','open')},{t:'נותנים לדניאל. בשקט, ועם הוכחות',f:set('end4','law')}]}},
 {k:'foes',n:6,m:'m13',at:E(150,-14),pts:[E(138,-12),E(162,-12),E(150,-22),E(130,-32),E(170,-32),E(150,-34)],side:'sec',hp:2.5,arm:['rifle','smg','shotgun'],t:'הנאמנים האחרונים של דגן, על הטיילת'},
 {k:'wanted',n:2},lose('משטרת אילת באה לקחת את דגן. אל תהיו שם')]},
/* ---------------- 14: סוף ---------------- */
{t:'אז מה, הולכים הביתה?',s:'היום השלישי. בלי כספות.',h:16.2,at:'ehome',area:'eil',pay:70000,steps:[
 S=>({k:'cut',area:'eil',at:'ehome',h:16.2,mus:'s2',title:1,...two([-1.6,.3,.6,'idle'],[0,.9,-1.6,'idle']),lines:[['roy',S.flags.end4=='open'?'כל הארץ קוראת את הרשימה. שלושה מגרשים הודיעו שהשערים פתוחים חינם השבת.':'דניאל התקשר. הוא אמר שש מילים. אחת מהן הייתה תודה.','talk','wide'],['emily','ונשאר לנו יום אחד.','sure','close'],['roy','מיקה ביקשה טובה אחרונה. לנקות לה את השונית.','talk','close']]}),
 {k:'go',to:E(-292,418),r:12,car:1,t:'סעו לשמורת האלמוגים'},
 {k:'go',to:'ereef',r:3,t:'לכו לקצה המזח'},
 {k:'fn',t:'אספו את כל מה שדגן השאיר. הפעם בלי מוקשים',f:diveFor(5,190,0)},
 {k:'cut',at:'ereef',mus:'s2',a:[-3,-.8,1.6,'idle'],who:{roy:[-1.4,.8,-1.6,'idle'],mika:[-4.6,.9,1.5,'idle']},lines:[['mika','נקייה. בפעם הראשונה מאז שהוא הגיע.','excited','wide'],['mika','הדולפינים חזרו הבוקר. שלושה.','sad','close'],['emily','תשמרי עליהם.','sure','close'],['mika','ואתם? אחד על השנייה.','sure','close']]},
 {k:'go',to:'elook',r:9,t:'השקיעה מתחילה. סעו למצפה, בסוף הכביש'},
 /* הסוף המרגש: כולם מגיעים למצפה, והסדנה של אבא חוזרת הביתה */
 S=>({k:'cut',at:'elook',h:17.75,mus:'s2',...two([6,-.6,1.35,'idle'],[5.8,.8,1.5,'idle']),lines:[['roy','שלושה ימים. כמעט.','talk',[2,2.4,7,16,1,-8,44]],[()=>{en().then(e=>e.warm())}],['emily','ארבע ערים, שישה מפתחות, שתי סירות.','sure','two'],['roy','אחת וחצי. מיקה ספרה.','talk','close'],['emily','אבא היה אומר שים הוא הדבר היחיד שאי אפשר לנעול.','sad','close'],['roy','אז מה, הולכים הביתה?','talk','over'],['emily','איזה בית, רוי? מכל בית שהיה לי הייתי צריכה לברוח.','sad','close'],['roy','תסתובבי.','sure','close'],[c=>en().then(e=>e.arrive(c))],
  ['noa','ארבע שעות נסיעה. רוי אמר שאסור לאחר לשקיעה.','excited','close'],['omer','עצרנו בירושלים והבאנו בייגלה. אמרו לי שתביני.','talk','close'],['emily','אבא קנה לי כזה. פעם אחת.','sad','close'],['daniel','מה ששגיא לקח חוזר לבעלים. נשאר פריט אחד, והוא שלך.','talk','close'],[c=>en().then(e=>e.key(c))],['emily','מפתח? חשבתי שגמרנו עם כספות.','talk','close'],['zoe','זה לא של כספת. זה מאלנבי. הסדנה של אבא שלך.','sad','close'],[c=>en().then(e=>e.give(c))],['emily','הסדנה…','sad','close'],['daniel','היא רשומה על שמך. מהבוקר. ולשם שינוי, הכול חוקי.','sure','close'],[c=>en().then(e=>e.pocket(c))],
  ...(S.flags.end2=='sad'?[['noa','ושמרתי לך עוד משהו. הצילום של אבא. הוא היה בכיס של המעיל שהשארת.','sad','close']]:[['noa','הצילום שלו עדיין עלייך?','sad','close'],['emily','תמיד.','sure','close']]),[c=>en().then(e=>e.card(c,1))],['emily','״לאיירה, שתמיד תדעי מה אמיתי ומה זכוכית.״','sad','close'],[c=>en().then(e=>e.card(c,0))],['emily','כל החיים פתחתי דלתות של אחרים. זאת הראשונה ששלי.','sad','close']],
  choice:{q:'מה איירה אומרת לאבא?',o:[{t:'״תודה שלימדת אותי לראות.״',f:set('dad','thanks')},{t:'״אני סולחת לך. על כל הסודות.״',f:set('dad','forgive')}]}}),
 S=>({k:'cut',at:'elook',h:18.1,mus:'s2',a:[6.1,-.35,PI/2,'idle'],who:{roy:[4.3,1.7,PI/2,'idle'],noa:[3.5,-1.7,1.5,'idle'],daniel:[2.9,-.6,1.5,'idle'],zoe:[2.3,-2.8,1.4,'idle'],omer:[2.2,2.6,1.7,'idle'],mika:[3.4,3.3,1.8,'idle']},lines:[['emily',S.flags.dad=='forgive'?'אבא, אני סולחת לך. על הסודות, ועל השקט. גם אני הייתי ככה.':'אבא, תודה שלימדת אותי לראות. לקח לי זמן. עכשיו אני רואה.','sad','back'],[c=>en().then(e=>e.begin(c))],['emily','אני בסדר, אבא. אני לא לבד.','sad','close'],[c=>en().then(e=>e.come(c))],['roy','הוא שמע.','sad',[4.85,1.62,-.3,6.12,1.57,.44,32]],['emily','היו לי שני חיים, רוי. באחד כולם ראו אותי. בשני אף אחד.','sad',[4.85,1.62,.34,6.12,1.5,-.35,32]],['roy','ועכשיו?','talk',[4.85,1.62,-.3,6.12,1.57,.44,32]],['emily','עכשיו נשארו רק החיים שלי. ואתה בתוכם.','sure',[4.85,1.62,.34,6.12,1.5,-.35,32]],['roy','אני אוהב אותך, איירה. בכל שם.','sure',[4.85,1.62,-.3,6.12,1.57,.44,32]],['emily','ואני אותך. בלי מסכה.','sure',[4.85,1.62,.34,6.12,1.5,-.35,32]],[c=>en().then(e=>e.hug(c))],['mika','רגע, כולם! תמונה, לפני שהשמש נגמרת!','excited','close'],[c=>en().then(e=>e.group(c))],['roy','אז מה, הולכים הביתה?','talk','close'],['emily','כן. הולכים הביתה.','sure','close'],[c=>en().then(e=>e.sea(c))]]})],
 outro:async()=>{try{await(await en()).album()}catch(e){console.error(e)}try{await(await import('./petah.js')).teaser()}catch(e){console.error(e)}G.duo.near();G.carNear(60);await G.ui.fade(0,.6);G.ui.toast(S.flags.end4=='open'?'הרשימה פורסמה. ארבע הערים פתוחות לכם':'הרשימה אצל דניאל. עונה 5 מחכה בתפריט: פתח תקווה','סוף עונה 4')}}];
S4.forEach((c,i)=>{c.s2=c.s3=c.s4=1;c.n3=20+i+1;c.fans=0});CH.push(...S4);
NEWS.push(['פרארי אדומה בכביש הערבה','נהגים: היא עקפה אותנו וגם נופפה'],['מסיבת החוף נקטעה','המארגנים: היה רועש מדי גם בשבילנו'],['תיבות בשמורת האלמוגים','מדריכת צלילה: אמרתי לכם'],['רעש מנועים במפרץ','בשתיים בלילה, ובלי אורות'],['בלומפילד: לוח התוצאות השתגע','הוא הראה רק מילה אחת: שלום'],['אורות ביד אליהו','איש המשק: סתם קלענו קצת'],['לילה לבן בסמי עופר','הדשא ניצל. התיבה לא'],['מרדף סביב רוממה','רכב ספורט אדום, ואחריו עוד אחד'],['מהומה בטדי','אף אחד לא ידע שיש היום משחק'],['מתחת לפיס ארנה','המהנדסים גילו מנהרה שאין במפות'],['זריחה במצפה ים סוף','מדריכת צלילה שנעלמה חזרה הביתה'],['המגדל השחור נפתח','שישה מנעולים, לילה אחד'],['דגן נעצר על המזח','ההימורים בוטלו. המשחקים לא'],['השונית נקייה','שלושה דולפינים נצפו ליד החוף']);
/* משימות צד של עונה 4 */
export const SIDE4=[
 {id:'e_race',a:'eil',n:'מרוץ ים סוף',s:'מהמלונות עד המצפה, עם הים בצד שמאל.',i:'flag',race:1,pay:6400,steps:()=>[{k:'go',to:E(330,-46),r:12,car:1,t:'הגיעו ברכב לקו הזינוק בשדרות התמרים'},{k:'race',limit:75,t:'עד המצפה לפני שהזמן נגמר',pts:[E(200,-46),E(60,-46),E(-80,-46),E(-190,-46),[8728,9000],[8722,9090],[8726,9180],[8704,9270],[8674,9360],[8671,9450],[8657,9540],[8664,9596]]}]},
 {id:'e_boat',a:'eil',n:'קרב סירות',s:'נהג סירה אחד בטוח שאף אחד לא ידביק אותו.',i:'boat',pay:7000,steps:()=>[{k:'go',to:'eboat',r:3,t:'הגיעו לקצה מזח הסירות'},{k:'fn',t:'הידבקו לסירה שלו',f:boatFor('הנהג',{m:'m9',sec:15})}]},
 {id:'e_dive',a:'eil',n:'שיעור צלילה',s:'ארבע תיבות, והרבה מוקשים.',i:'fish',pay:7500,steps:()=>[{k:'go',to:'ereef',r:3,t:'הגיעו לקצה המזח של השונית'},{k:'fn',t:'אספו ארבע תיבות',f:diveFor(4,125,6)}]},
 {id:'e_gang',a:'eil',n:'מי ששכח ללכת',s:'האנשים של דגן עדיין מחכים להוראות.',i:'bolt',pay:9500,steps:()=>[{k:'foes',n:6,m:'m13',at:E(325,-164),sp:11,side:'sec',hp:2.4,arm:['rifle','smg','shotgun','pistol'],t:'נקו את הכניסה למגדל'},{k:'wanted',n:2},lose()]}].map(s=>({...s,s2:1,s3:1}));
