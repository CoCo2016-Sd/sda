/* הסדנה: שיפורים לפרארי, צבע, חישוקים, ספוילר, תאורה וניטרו */
import {THREE,G,S,store,dist2,colliders as Col} from './core.js';
import {CARS,paintOf} from './cars.js';import {M,floorAt} from './world.js';import {PL} from './world.js';
export const PARTS={eng:{n:'מנוע',p:[6000,14000,30000],s:l=>`מהירות מרבית ${Math.round(74*(1+.05*l)*3.6)} קמ״ש ותאוצה חזקה יותר`},tyre:{n:'צמיגים',p:[4000,9000,18000],s:l=>`אחיזה טובה יותר ב־${l*12}% בפניות`},arm:{n:'שלדה מחוזקת',p:[5000,12000,20000],s:l=>`${l*22}% פחות נזק מהתנגשויות`},nit:{n:'ניטרו',p:[9000,18000,32000],s:l=>`${[0,2.5,3.5,5][l]} שניות של האצה בכל מילוי`}};
const PAINT=[['#c3080f','אדום'],['#16181b','שחור'],['#f2f2ee','לבן'],['#1e4fa0','כחול'],['#f2c019','צהוב'],['#2f7f58','ירוק'],['#d86a9a','ורוד'],['#6a2fa8','סגול'],['#e2661a','כתום']],
 RIM=[[null,'כסף מקורי'],['#17181b','שחור'],['#c99a3a','זהב'],['#c3080f','אדום']],GLOW=[[null,'בלי תאורה'],['#ff2f6a','ורוד'],['#2fa8ff','כחול'],['#48ff9a','ירוק'],['#a45aff','סגול']];
const up=()=>S.up,NT=[0,2.5,3.5,5];
export const mine=c=>c?.mine&&c.k=='ferrari';
/* מחיל את כל השיפורים על רכב קיים */
export function tune(c){if(!mine(c))return c;const u=up(),b=CARS.ferrari;const cl=S.paint?.ferrari;c.d={...b,n:cl&&cl!=b.c?'הפרארי של איירה':b.n,top:b.top*(1+.05*u.eng),acc:b.acc*(1+.13*u.eng),grip:b.grip*(1+.12*u.tyre)};c.arm=u.arm*.22;c.nit??=1;look(c);return c}
const rims={};
function look(c){const u=up(),I=c.g.userData.inner,p=paintOf(S.paint?.ferrari||CARS.ferrari.c,u.matte);I.traverse(m=>{if(!m.isMesh)return;if(m.name=='paint')m.material=p;if(m.name=='rim'){m.userData.o=m.userData.o||m.material;m.material=u.rim?rims[u.rim]=rims[u.rim]||new THREE.MeshStandardMaterial({color:u.rim,roughness:.28,metalness:.75}):m.userData.o}});
 for(const o of c.kit||[])o.removeFromParent();c.kit=[];const add=(g,m,x,y,z)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);I.add(o);c.kit.push(o);return o};
 if(u.wing){const dk=DK=DK||new THREE.MeshStandardMaterial({color:'#15171a',roughness:.4});const w=add(new THREE.BoxGeometry(1.66,.035,.32),p,0,1.2,-1.98);w.rotation.x=-.12;w.castShadow=true;for(const s of[-1,1]){add(new THREE.BoxGeometry(.035,.3,.16),dk,s*.55,1.06,-1.93);add(new THREE.BoxGeometry(.03,.14,.36),dk,s*.83,1.2,-1.98)}}
 if(u.glow){const m=new THREE.MeshBasicMaterial({map:M.T.glow,color:u.glow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2});const o=add(new THREE.PlaneGeometry(4.3,7.2).rotateX(-Math.PI/2),m,0,.07,0);o.renderOrder=2;c.glow=m}else c.glow=null;
 c.fl=null;if(u.nit){FL=FL||new THREE.MeshBasicMaterial({color:new THREE.Color(.5,1.5,4),transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending});FG=FG||new THREE.ConeGeometry(.085,1,10,1,true).rotateX(-Math.PI/2).translate(0,0,-.5);c.fl=[-.36,-.12,.12,.36].map(x=>{const o=add(FG,FL,x,.36,-2.24);o.visible=false;return o})}}
let DK,FL,FG;
/* ניטרו: מתמלא לבד, נגמר תוך כמה שניות */
export function nitro(c,on,dt){const n=mine(c)?up().nit:0;if(!n){if(c)c.boost=0;return}const go=on&&c.in.t>0&&c.nit>0&&!c.dry&&!G.cut;c.boost=go?1:0;if(go){c.nit=Math.max(0,c.nit-dt/NT[n]);if(c.nit<=0)c.dry=1;if((c.nT||0)<G.t){c.nT=G.t+.16;G.audio.hit(900,.18,.16,'bandpass')}}else{c.nit=Math.min(1,c.nit+dt/13);if(!on&&c.nit>.12||c.nit>.4)c.dry=0}}
export function tuneTick(c){if(c?.fl)for(const o of c.fl){o.visible=!!c.boost&&c==G.veh;if(o.visible)o.scale.set(1,1,.6+Math.random()*.7)}if(c?.glow)c.glow.opacity=.25+G.night*.75}
/* ---- מסך הסדנה ---- */
const buy=(n,f)=>{if(S.money<n){G.ui.toast('אין מספיק מזומן');return}S.money-=n;G.audio.ui('cash');f();done()};const done=()=>{tune(G.ownCar);store.save()};
let car=null;
export function workshop(page='main'){let c=G.ownCar;if(G.veh&&G.veh!=c)return;if(!c||c.gone||c.k!='ferrari'||dist2(c.pos.x,c.pos.z,G.focus.x,G.focus.z)>26){const p=G.focus;let q=[p.x,p.z];for(const[r,a]of[[6,0],[6,.7],[6,-.7],[7,1.4],[7,-1.4],[7,2.4],[7,-2.4],[7,3.1],[10,.4],[10,-.4]]){const x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;if(!Col.inside(x,1,z,2.6)){q=[x,z];break}}c=G.bringCar(q[0],q[1],.6,'ferrari');S.car='ferrari'}car=G.carCam=c;tune(c);
 const nis=n=>n.toLocaleString()+' ₪',u=up(),again=p=>{setTimeout(()=>workshop(p));return'stay'},o={side:1,cls:'low',close(){G.carCam=null}};
 if(page=='main'){G.ui.sheet('הסדנה · פרארי',[...Object.entries(PARTS).map(([k,d])=>{const l=u[k],m=l>=3;return{t:`${d.n} · רמה ${l} מתוך 3`,s:m?d.s(3):'הבא: '+d.s(l+1),r:m?'מקסימום':nis(d.p[l]),off:m,f(){buy(d.p[l],()=>{u[k]++;if(k=='nit'){c.nit=1;if(l==0)G.ui.tip(G.touch?'כפתור ניטרו נוסף לנהיגה':'בנהיגה: להחזיק Shift להפעלת הניטרו')}});return again()}}}),
  {t:'צבע',s:'תשעה צבעים, מבריק או מט',r:'‹',f:()=>again('paint')},{t:'חישוקים',s:RIM.find(r=>r[0]==u.rim)?.[1],r:'‹',f:()=>again('rim')},{t:'תאורה מתחת לרכב',s:'בולטת בלילה',r:'‹',f:()=>again('glow')},{t:'ספוילר אחורי',s:u.wing==null?'':u.wing?'מותקן. לחיצה מסירה':'שלך. לחיצה מחזירה',r:u.wing==null?nis(3500):'',f(){if(u.wing==null)buy(3500,()=>u.wing=1);else{u.wing=u.wing?0:1;done()}return again()}}],o)}
 const back={t:'חזרה לסדנה',r:'›',f:()=>again()};
 if(page=='paint'){const cur=S.paint?.ferrari||CARS.ferrari.c;G.ui.sheet('צבע',[back,{t:u.matte?'גימור: מט':'גימור: מבריק',s:'לחיצה מחליפה',r:nis(2000),f(){buy(2000,()=>u.matte=u.matte?0:1);return again('paint')}},...PAINT.map(([h,n])=>({t:n,r:cur==h?'על הרכב':nis(1200),off:cur==h,f(){buy(1200,()=>{S.paint={...S.paint,ferrari:h}});return again('paint')}}))],o)}
 if(page=='rim'||page=='glow'){const L=page=='rim'?RIM:GLOW,p=page=='rim'?1800:2600;G.ui.sheet(page=='rim'?'חישוקים':'תאורה מתחת לרכב',[back,...L.map(([h,n])=>({t:n,r:u[page]==h?'על הרכב':h?nis(p):'חינם',off:u[page]==h,f(){buy(h?p:0,()=>u[page]=h);return again(page)}}))],o)}
}
/* סימון הדרך לסדנה מהטלפון */
export const toShop=()=>{G.ui.way={x:PL.garage.x,z:PL.garage.z};G.ui.toast('הסדנה סומנה במפה: החניון של איירה, ליד הפנטהאוז')};
