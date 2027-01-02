/* תשתית משותפת: מצב המשחק, מתמטיקה, התנגשויות ושמירה */
import {MeshoptDecoder} from '../vendor/meshopt_decoder.js';import * as THREE from 'three';
export {THREE};
/* פיקסל לא חוקי (NaN או אינסוף) מתפשט דרך אפקט הזוהר ומשחיר את כל המסך. בודקים את הביטים עצמם, כי יש דפדפנים שמדלגים על isnan */
export const FINITE='bool okF(float v){return (floatBitsToUint(v)&0x7f800000u)!=0x7f800000u;}\nvec3 finite3(vec3 c,vec3 d){return okF(c.x)&&okF(c.y)&&okF(c.z)?clamp(c,0.,200.):d;}\n';
{const C=THREE.ShaderChunk;C.lights_pars_begin=FINITE+C.lights_pars_begin;C.opaque_fragment='#ifdef STANDARD\noutgoingLight=finite3(outgoingLight,vec3(.02));\n#endif\n'+C.opaque_fragment}
/* טוען את הטקסטורות של המודלים דרך <img>, כי יש אתרים שחוסמים fetch לכתובות blob */
export const viaImg=l=>l.setMeshoptDecoder(MeshoptDecoder).register(p=>{p.textureLoader=new THREE.TextureLoader(p.options.manager);return{name:'via-img'}});
export const G={scene:null,cam:null,ren:null,dt:0,t:0,mode:'load',paused:false,cut:false,ui:null,player:null,veh:null,people:[],cars:[],hour:19,weather:'clear',night:0,zone:null,wanted:0,settings:{q:'auto',vol:.8,mus:.55,voice:true,sens:1,day:24,all:false,subs:true}};
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)},damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const angd=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
export const dist2=(a,b,c,d)=>Math.hypot(a-c,b-d);
export function rng(seed){let s=seed>>>0||1;const f=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};f.r=(a,b)=>a+(b-a)*f();f.i=(a,b)=>Math.floor(f.r(a,b+1));f.p=a=>a[Math.floor(f()*a.length)];return f}
export const pick=a=>a[Math.floor(Math.random()*a.length)],rand=(a,b)=>a+(b-a)*Math.random();
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);

/* אירועים */
const H={};export const on=(k,f)=>{(H[k]=H[k]||[]).push(f)},emit=(k,...a)=>{(H[k]||[]).forEach(f=>f(...a))};

/* ---------- התנגשויות: תיבות ועיגולים ברשת מרחבית ---------- */
export const allCol=[];const CS=32,grid=new Map();const key=(i,j)=>i*4096+j;
export const colliders={
 add(c){allCol.push(c);if(c.r!=null){c.x0=c.x-c.r;c.x1=c.x+c.r;c.z0=c.z-c.r;c.z1=c.z+c.r}c.y0=c.y0??-5;c.y1=c.y1??999;
  for(let i=Math.floor(c.x0/CS);i<=Math.floor(c.x1/CS);i++)for(let j=Math.floor(c.z0/CS);j<=Math.floor(c.z1/CS);j++){const k=key(i+500,j+500);let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(c)}return c},
 box(x0,z0,x1,z1,y0,y1,o){return this.add({x0:Math.min(x0,x1),z0:Math.min(z0,z1),x1:Math.max(x0,x1),z1:Math.max(z0,z1),y0,y1,...o})},
 circ(x,z,r,y0,y1,o){return this.add({x,z,r,y0,y1,...o})},
 remove(c){for(const l of grid.values()){const i=l.indexOf(c);if(i>=0)l.splice(i,1)}},
 near(x,z){return grid.get(key(Math.floor(x/CS)+500,Math.floor(z/CS)+500))||[]},
 /* דוחף עיגול החוצה מכל המכשולים. מחזיר את כיוון הפגיעה */
 push(p,r,y,h){let hx=0,hz=0,hit=null;for(let it=0;it<2;it++){const seen=new Set();for(const[ox,oz]of[[-r,-r],[r,-r],[-r,r],[r,r]])for(const c of this.near(p.x+ox,p.z+oz)){if(seen.has(c)||c.off)continue;seen.add(c);if(y+h<c.y0||y+.45>c.y1)continue;
   if(c.r!=null){const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),m=r+c.r;if(d<m){const q=d||1;p.x=c.x+dx/q*m;p.z=c.z+dz/q*m;hx+=dx/q;hz+=dz/q;hit=c}continue}
   const qx=clamp(p.x,c.x0,c.x1),qz=clamp(p.z,c.z0,c.z1);let dx=p.x-qx,dz=p.z-qz,d=Math.hypot(dx,dz);if(d>=r)continue;hit=c;
   if(d>1e-5){p.x=qx+dx/d*r;p.z=qz+dz/d*r;hx+=dx/d;hz+=dz/d}
   else{const a=p.x-c.x0,b=c.x1-p.x,e=p.z-c.z0,f=c.z1-p.z,m=Math.min(a,b,e,f);if(m==a){p.x=c.x0-r;hx-=1}else if(m==b){p.x=c.x1+r;hx+=1}else if(m==e){p.z=c.z0-r;hz-=1}else{p.z=c.z1+r;hz+=1}}}}
  if(!hit)return null;const l=Math.hypot(hx,hz)||1;return{x:hx/l,z:hz/l,c:hit}},
 inside(x,y,z,m=0){for(const c of this.near(x,z)){if(c.off||c.thin||y<c.y0||y>c.y1)continue;if(c.r!=null?Math.hypot(x-c.x,z-c.z)<c.r+m:x>c.x0-m&&x<c.x1+m&&z>c.z0-m&&z<c.z1+m)return c}return null},
 /* מרחק פנוי לאורך קרן, למצלמה ולקו ראייה */
 ray(o,d,max,step=.5,m=.15){for(let t=step;t<=max;t+=step)if(this.inside(o.x+d.x*t,o.y+d.y*t,o.z+d.z*t,m))return t-step;return max},
 los(ax,ay,az,bx,by,bz){const d=Math.hypot(bx-ax,by-ay,bz-az);if(d<.5)return true;return this.ray({x:ax,y:ay,z:az},{x:(bx-ax)/d,y:(by-ay)/d,z:(bz-az)/d},d-1,1.2,0)>=d-2.2}};

/* רצפות מעל הקרקע: פנטהאוז, חדרים פנימיים, מדרגות */
export const floors=[];export const addFloor=(x0,z0,x1,z1,y,o={})=>{const f={x0,z0,x1,z1,y,...o};floors.push(f);return f};

/* ---------- שמירה ---------- */
const KEY='maav-double-life-v1';
export const fresh=()=>({v:1,ch:0,step:0,max:0,money:4500,outfit:'casual',outfits:['casual','thief'],cars:['ferrari'],car:'ferrari',homes:['pent'],home:'pent',picks:{},rel:{noa:50,omer:50,daniel:20,romi:0,zoe:40},up:{eng:0,tyre:0,arm:0,nit:0,rim:null,glow:null,wing:null,matte:0},hs:{t:'gallery',way:'door',car:'own',crew:[],gear:{},sc:{},done:{}},sus:0,press:[],dbl:{},flags:{},side:{},cats:[],best:{},msgs:[],calls:{},news:[],hour:19.2,day:1,weather:'clear',px:null,pz:null,fans:120,heists:0,time:0,done:false,duo:null,s1:null,area:'tlv',max2:0,max3:0,s3:0,max4:0,s4:0,max5:0,s5:0,ret:null,guns:['pistol'],gun:'pistol'});
export let S=fresh();export const setS=s=>{S=Object.assign(fresh(),s);S.rel={...fresh().rel,...S.rel};S.up={...fresh().up,...S.up};return S};
export const store={mem:null,
 raw(){let r=null;try{r=localStorage.getItem(KEY)}catch(e){}return r||this.mem},
 load(){try{return JSON.parse(this.raw())}catch(e){return null}},
 put(r){this.mem=r;try{localStorage.setItem(KEY,r);return true}catch(e){return false}},
 save(){S.at=Date.now();const ok=this.put(JSON.stringify(S));cloud.push();return ok||cloud.on},
 cfg(w){try{if(w)localStorage.setItem(KEY+'-cfg',JSON.stringify(G.settings));else Object.assign(G.settings,JSON.parse(localStorage.getItem(KEY+'-cfg'))||{})}catch(e){}}};

/* ---------- שמירה בחשבון ----------
   עותק פרטי של ההתקדמות אצל מי שמחובר לחשבון, כדי שהיא תחזור גם אחרי יציאה מלאה או במכשיר אחר.
   לא כותבים לפני שהתקבלה תשובה ראשונה, כדי שמשחק חדש לא ידרוס התקדמות שעוד לא נטענה. */
export const cloud={on:false,ok:false,pend:null,ref:null,sent:null,busy:false,last:0,tm:0,gap:8000,
 async start(){const first=new Promise(r=>this.got=r);this.first=first;try{const C=window.claude;if(!C?.use)return this.got();const [db,user]=await Promise.all([C.use('db'),C.use('user')]);const id=db&&user?await user.id():null;if(!id)return this.got();
  this.ref=db.doc('data/users/'+id+'/save');this.ref.onSnapshot(s=>{if(s.metadata?.fromCache||s.metadata?.hasPendingWrites)return;this.take(s.exists?s.data():null)},()=>{this.on=false;this.ref=null;this.got()})}catch(e){this.got()}},
 take(d){let v=null;try{v=d&&JSON.parse(d.save)}catch(e){}if(v&&!Number.isInteger(v.ch))v=null;const mine=store.load(),was=this.on;this.on=true;
  if(v&&(v.at||0)>(mine?.at||0)){if(G.mode=='play'){this.pend=d.save;G.ui?.toast('כדי להמשיך ממנה: הפסקה, לתפריט הראשי, המשך משחק','נמצאה התקדמות חדשה יותר בחשבון שלך')}else{store.put(d.save);this.sent=d.save;if(G.mode=='menu')G.ui.refresh()}}
  else if(v&&!was&&G.mode=='play'&&!this.base){this.pend=d.save;G.ui?.toast('כדי להמשיך ממנה: הפסקה, לתפריט הראשי, המשך משחק','נמצאה התקדמות שמורה בחשבון שלך')}
  else{if(v)this.sent=d.save;if(mine&&store.raw()!=this.sent)this.push()}
  this.got()},
 /* חזרה לתפריט: אם חיכתה התקדמות מהחשבון, היא נכנסת עכשיו */
 adopt(){if(!this.pend)return;store.put(this.pend);this.sent=this.pend;this.pend=null},
 push(now){if(!this.ref||!this.on||this.pend||this.busy)return;clearTimeout(this.tm);const w=now?0:this.gap-(Date.now()-this.last);if(w>0){this.tm=setTimeout(()=>this.push(1),w);return}
  const r=store.raw();if(!r||r==this.sent)return;this.busy=true;this.last=Date.now();this.ref.set({save:r}).then(()=>{this.sent=r;this.ok=true},e=>{this.ok=false;if(/invalid_argument|revoked|not_granted|quota|capability/.test(e?.code))this.ref=null}).then(()=>{this.busy=false;if(this.ref&&store.raw()!=r||this.ref&&!this.ok)this.push()})}};
