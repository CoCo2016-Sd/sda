/* שחייה על פני המים: תנוחת חתירה, אדוות, התזות וקול. הציפה עצמה נמצאת ב-Person.move */
import {THREE,G,V,clamp,lerp,damp,rand} from './core.js';
import * as W from './world.js';import {Person,SWIM} from './people.js';import {fx} from './cars.js';import {guns} from './guns.js';
const PI=Math.PI,F=V().clone(),U=V().clone(),L=V().clone(),d=V().clone();
/* ---------- אדוות ---------- */
let ring=null,ri=0;const rings=[];function mk(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');for(const[r,w,a]of[[56,5,.9],[44,3,.45],[30,7,.25]]){x.strokeStyle=`rgba(255,255,255,${a})`;x.lineWidth=w;x.filter='blur(2px)';x.beginPath();x.arc(64,64,r,0,7);x.stroke()}ring=new THREE.CanvasTexture(c);const g=new THREE.PlaneGeometry(1,1).rotateX(-PI/2);for(let i=0;i<16;i++){const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:ring,transparent:true,depthWrite:false}));m.visible=false;m.renderOrder=4;m.t=9;G.scene.add(m);rings.push(m)}}
const ripple=(x,y,z,s,v,a=.5)=>{if(!ring)mk();const m=rings[ri=(ri+1)%16];m.position.set(x,y+.11,z);m.t=0;m.s=s;m.v=v;m.a=a;m.visible=true};
W.TL.push(dt=>{if(!ring)return;for(const m of rings){if(!m.visible)continue;m.t+=dt||.016;const k=m.t/1.5;if(k>1){m.visible=false;continue}m.scale.setScalar(m.s+m.v*m.t);m.material.opacity=m.a*(1-k)*(1-k);m.material.color.setScalar(1-.72*(G.night||0))}});
const drops=(x,y,z,n,k=1)=>{const c=1-.7*(G.night||0);for(let i=0;i<n;i++)fx.add(x+rand(-.25,.25),y+.05,z+rand(-.25,.25),rand(-1.5,1.5)*k,rand(1,3.4)*k,rand(-1.5,1.5)*k,rand(.3,.7),.09,[.85*c,.95*c,c,.8],0,9)};
const near=p=>G.cam&&p.pos.distanceTo(G.cam.position)<45;
/* נכנסים למים */Person.prototype.wet0=function(w){if(!near(this))return;const f=Math.min(1,Math.abs(this.vy)/6);drops(this.pos.x,w,this.pos.z,8+f*26,1+f*.6);ripple(this.pos.x,w,this.pos.z,.8,2+f*2,.7);if(this!=G.player)return;G.audio?.hit(420,.5,.25+f*.4,'lowpass');G.audio?.hit(2600,.35,.08+f*.1,'highpass');guns.close();guns.holster(1);if(!SWIM.told){SWIM.told=1;G.ui.toast(G.touch?'הג׳ויסטיק שוחה, וכפתור הריצה לחתירה מהירה':'WASD לשחות, Shift לחתירה מהירה','שוחים')}};
/* גבול השחייה: מחזירים בעדינות לכיוון החוף */let tT=-99;
SWIM.edge=p=>{const o=W.seaOut(p.pos.x,p.pos.z);if(o<=0)return;const e=1,gx=W.seaOut(p.pos.x+e,p.pos.z)-W.seaOut(p.pos.x-e,p.pos.z),gz=W.seaOut(p.pos.x,p.pos.z+e)-W.seaOut(p.pos.x,p.pos.z-e),l=Math.hypot(gx,gz)||1;p.pos.x-=gx/l*o;p.pos.z-=gz/l*o;if(G.t-tT>7){tT=G.t;G.ui.toast(p.pos.x>52&&W.AR.id=='tlv'?'הגדה השנייה סגורה. חוזרים':'מכאן כבר עמוק מדי. חוזרים לכיוון החוף','שחייה')}};
/* ---------- תנוחה ---------- */
const flat=p=>{const s=p.sm,b=p.body;p.sk=0;p.sm=null;if(s&&b){p.root.rotation.x=0;b.position.y=s.by;b.position.z=s.bz;b.rotation.y=0}};
SWIM.pose=(p,dt)=>{const b=p.body,r=p.root;if(G.cut)p.sw=false;if(!b||p.seated||G.cut)return flat(p);const s=p.sm||(p.sm={h:0,k:rand(0,6),x:p.pos.x,z:p.pos.z,v:0,t:0,by:b.position.y,bz:b.position.z,st:0});const v=Math.min(6,Math.hypot(p.pos.x-s.x,p.pos.z-s.z)/Math.max(dt,.001));s.x=p.pos.x;s.z=p.pos.z;s.v=damp(s.v,v,6,dt);p.sk=damp(p.sk||0,p.sw?1:0,p.sw?5:8,dt);s.h=damp(s.h,p.sw?clamp(s.v/1.5):0,3.2,dt);
 const k=p.sk,h=s.h*k;if(!p.sw&&k<.02)return flat(p);
 s.k+=dt*lerp(2.2,lerp(3.6,6.4,clamp((s.v-2)/2.2)),s.h);const t=lerp(.1*k,1.47,h),lift=h*1.17+Math.sin(G.t*1.7+s.k*.1)*.045*k,back=.95*h,roll=Math.sin(s.k)*.38*h;
 r.rotation.order='YXZ';r.rotation.y=p.yaw;r.rotation.x=t;b.position.y=s.by+lift*Math.cos(t)-back*Math.sin(t);b.position.z=s.bz-lift*Math.sin(t)-back*Math.cos(t);b.rotation.y=roll;r.updateMatrixWorld(true);if(k<.25)return;
 /* F לאורך הגוף, U הגב, L שמאל */const sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),st=Math.sin(t),ct=Math.cos(t);F.set(sy*st,ct,cy*st);U.set(-sy*ct,st,-cy*ct);L.set(cy,0,-sy);const D=(f,u,l)=>d.set(0,0,0).addScaledVector(F,f).addScaledVector(U,u).addScaledVector(L,l).normalize().clone(),mix=(a,c)=>lerp(c,a,s.h);
 p.aim('Neck','Head',D(mix(.75,1),mix(.62,.02),0));
 for(const q of['L','R']){const o=q=='L'?1:-1,a=-s.k+(q=='L'?0:PI),sn=Math.sin(a),cs=Math.cos(a),c2=s.k*1.25,a2=sn>0?a-1.05*sn:a+.45*sn;
  /* חתירה: קדימה, למטה, אחורה ומעל המים. במקום: הידיים מנפות את המים לצדדים */p.aim(q+'UpperArm',q+'Forearm',D(mix(cs,-.28+Math.sin(c2)*.08),mix(sn*.95,-.5),o*mix(.24+Math.max(0,sn)*.25,.8+Math.sin(c2)*.14)));p.aim(q+'Forearm',q+'Hand',D(mix(Math.cos(a2),.02),mix(Math.sin(a2),-.9),o*mix(.02,.35+Math.sin(c2+.6)*.55)));
  const g=s.k*lerp(1.2,2.4,s.h)+(q=='L'?0:PI),w=Math.sin(g);p.aim(q+'Thigh',q+'Calf',D(-1,mix(w*.2,-.35+w*.28),o*mix(.04,.22)));p.aim(q+'Calf',q+'Foot',D(-1,mix(Math.sin(g-.9)*.28+.05,.28+Math.sin(g-1.2)*.3),0))}
 /* מים סביב */if(!p.sw||!near(p))return;const me=p==G.player;s.t-=dt;if(s.t<0){s.t=s.v>1?.42:.95;ripple(p.pos.x-sy*.5*s.h,p.wl,p.pos.z-cy*.5*s.h,s.v>1?.9:.7,s.v>1?1.7:1.1,s.v>1?.42:.3)}
 if(s.h>.6){const n=Math.floor(s.k/PI);if(n!=s.st){s.st=n;const o=n%2?1:-1,x=p.pos.x+sy*1.25+cy*.34*o,z=p.pos.z+cy*1.25-sy*.34*o;drops(x,p.wl,z,s.v>3?9:5,s.v>3?.8:.55);ripple(x,p.wl,z,.35,1.3,.5);drops(p.pos.x-sy*1.1,p.wl,p.pos.z-cy*1.1,s.v>3?7:3,.6);if(me){G.audio?.hit(rand(500,800),.28,.09+s.v*.016,'lowpass');G.audio?.hit(2400,.16,.03,'highpass')}}}};
