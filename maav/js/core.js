/* תשתית משותפת: מצב המשחק, מתמטיקה, התנגשויות ושמירה */
import * as THREE from 'three';
export {THREE};
/* פיקסל לא חוקי (NaN או אינסוף) מתפשט דרך אפקט הזוהר ומשחיר את כל המסך. בודקים את הביטים עצמם, כי יש דפדפנים שמדלגים על isnan */
export const FINITE='bool okF(float v){return (floatBitsToUint(v)&0x7f800000u)!=0x7f800000u;}\nvec3 finite3(vec3 c,vec3 d){return okF(c.x)&&okF(c.y)&&okF(c.z)?clamp(c,0.,200.):d;}\n';
{const C=THREE.ShaderChunk;C.lights_pars_begin=FINITE+C.lights_pars_begin;C.opaque_fragment='#ifdef STANDARD\noutgoingLight=finite3(outgoingLight,vec3(.02));\n#endif\n'+C.opaque_fragment}
/* טוען את הטקסטורות של המודלים דרך <img>, כי יש אתרים שחוסמים fetch לכתובות blob */
export const viaImg=l=>l.register(p=>{p.textureLoader=new THREE.TextureLoader(p.options.manager);return{name:'via-img'}});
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
export const fresh=()=>({v:1,ch:0,step:0,max:0,money:4500,outfit:'casual',outfits:['casual','thief'],cars:['ferrari'],car:'ferrari',homes:['pent'],home:'pent',picks:{},rel:{noa:50,omer:50,daniel:20,romi:0,zoe:40},sus:0,flags:{},side:{},cats:[],best:{},msgs:[],calls:{},news:[],hour:19.2,day:1,weather:'clear',px:null,pz:null,fans:120,heists:0,time:0,done:false});
export let S=fresh();export const setS=s=>{S=Object.assign(fresh(),s);S.rel={...fresh().rel,...S.rel};return S};
export const store={load(){try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}},save(){try{localStorage.setItem(KEY,JSON.stringify(S));return true}catch(e){return false}},
 cfg(w){try{if(w)localStorage.setItem(KEY+'-cfg',JSON.stringify(G.settings));else Object.assign(G.settings,JSON.parse(localStorage.getItem(KEY+'-cfg'))||{})}catch(e){}}};
