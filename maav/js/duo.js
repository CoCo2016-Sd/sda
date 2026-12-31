/* אמילי ורוי: שתי דמויות, שחקן אחד. מי שלא משחקים בו הולך אחרינו, יושב לידנו ברכב ועוזר בקרב */
import {G,S,clamp,rand,V,colliders as Col} from './core.js';
import * as W from './world.js';import {Person,FITS,WHO,loadModel} from './people.js';import {seat,unseat,fx} from './cars.js';
export class Duo{constructor(){this.b=null;this.cd=1;this.sT=0;this.dg=0}
 get other(){return S.duo?.who=='emily'?'roy':'emily'}
 /* נכנסים לעונה 2: שומרים בצד את הארון והרכבים של עונה 1 */
 enter(ch){S.flags.rev=S.flags.again=0;if(!S.duo){S.s1={cars:S.cars,car:S.car,outfit:S.outfit,pub:S.pub};S.duo={who:'emily'};S.cars=['coupe'];S.car='coupe'}if(ch==15)S.duo.who='emily';if(ch==16&&S.cars.includes('tesla')){S.cars=S.cars.filter(c=>c!='tesla');S.car=S.cars[0]}if(ch>16&&!S.cars.includes('tesla')){S.cars.push('tesla');S.car='tesla'}S.outfit=S.duo.who;S.sus=0;G.tbtn?.()}
 leave(){if(!S.duo)return;Object.assign(S,S.s1||{});S.duo=S.s1=null;S.area='tlv';this.hide();G.player.fit(S.outfit);G.tbtn?.()}
 async sync(){if(!S.duo||G.mode!='play')return this.hide();await Promise.all([loadModel(FITS.emily.m),loadModel('roy')]);if(!S.duo)return;G.player.fit(S.duo.who);const k=this.other;if(!this.b){this.b=new Person(FITS[k].m,{npc:1});this.b.root.visible=false}this.dress(this.b,k);G.tbtn?.();G.face2?.().catch(()=>0)}
 dress(p,k){const f=FITS[k];p.g=f.g||'f';p.o.glam=!!f.glam;if(p.model!=f.m||!p.body)p.set(f.m);else p.curK=null}
 hide(){const b=this.b;if(!b)return;if(b.seated)unseat(b);b.root.visible=false}
 /* מקום פנוי ליד השחקן */
 near(){const b=this.b,P=G.player;if(!b||!S.duo||b.seated)return;const y=P.pos.y;for(const r of[1.6,2.2,1])for(const a of[1.25,-1.25,.8,-.8,1.7,-1.7,2.4,-2.4]){const x=P.pos.x+Math.sin(P.yaw+a)*r,z=P.pos.z+Math.cos(P.yaw+a)*r;if(Col.inside(x,y+1,z,.35)||!Col.los(P.pos.x,y+1.2,P.pos.z,x,y+1.2,z))continue;b.pos.set(x,W.floorAt(x,z,y+.5),z);b.yaw=P.yaw;b.vy=0;b.spd=0;b.root.visible=!G.cut;return}b.pos.copy(P.pos);b.yaw=P.yaw;b.root.visible=!G.cut}
 /* החלפה: כל אחד נשאר במקומו, והשליטה עוברת */
 swap(){const P=G.player,b=this.b;if(!S.duo||!b?.body||G.cut||G.lock||this.sT>G.t)return;this.sT=G.t+.7;const w=this.other,o=S.duo.who;S.duo.who=w;if(!P.seated){const p=P.pos.clone(),y=P.yaw;P.pos.copy(b.pos);P.yaw=b.yaw;b.pos.copy(p);b.yaw=y;P.spd=b.spd=0;P.vy=b.vy=0;P.jumping=false;P.stun=0;G.focus.copy(P.pos);G.resetCam()}P.fit(w);this.dress(b,o);if(P.seated){P.play('sit',0);b.play('sit',0)}[P.hp,b.hp]=[Math.max(35,b.hp),P.hp];G.flash=.35;G.audio.hit(1800,.16,.16);G.ui.toast(w=='roy'?'רוי פורץ למחשבים. Q מחזיר לאמילי':'אמילי פותחת כספות. Q מחזיר לרוי',`עכשיו משחקים ב${WHO[w].n}`)}
 update(dt){const b=this.b;if(!b)return;if(!S.duo||G.mode!='play'){if(b.root.visible)this.hide();return}if(G.cut){if(b.seated)unseat(b);b.root.visible=false;return}const c=G.veh,P=G.player;
  if(c){if(b.seated!=c){if(b.seated)unseat(b);b.root.visible=true;seat(b,c);b.pos.x=-Math.abs(b.pos.x)}b.update(dt);return}
  if(b.seated){const q=b.seated,f=q.fwd(V());unseat(b);const s=(P.pos.x-q.pos.x)*f.z-(P.pos.z-q.pos.z)*f.x>0?-1:1,x=q.pos.x+f.z*s*(q.w/2+.7),z=q.pos.z-f.x*s*(q.w/2+.7);if(!q.gone&&!Col.inside(x,q.pos.y+1,z,.3))b.pos.set(x,W.floorAt(x,z,q.pos.y+1),z);else this.near();b.yaw=q.yaw}
  b.root.visible=true;b.hp=Math.min(100,(b.hp??100)+dt*6);const dx=P.pos.x-b.pos.x,dz=P.pos.z-b.pos.z,d=Math.hypot(dx,dz);if(d>32||Math.abs(P.pos.y-b.pos.y)>3.2)this.near();
  /* עזרה בקרב */this.cd-=dt;let foe=null,fd=11.5;if(this.cd<1.2&&!G.zone?.pent)for(const f of[...G.mis.fo,...(G.wanted?G.police.foot.filter(q=>!q.out):[])]){if(f.dn||f.stun>.5||f.f?.path&&!f.alert)continue;const q=Math.hypot(f.pos.x-b.pos.x,f.pos.z-b.pos.z);if(q<fd&&Math.abs(f.pos.y-b.pos.y)<2&&Col.los(b.pos.x,b.pos.y+1.4,b.pos.z,f.pos.x,f.pos.y+1.2,f.pos.z)){fd=q;foe=f}}
  if(foe&&this.cd<=0){this.cd=rand(1.9,2.9);b.yaw=Math.atan2(foe.pos.x-b.pos.x,foe.pos.z-b.pos.z);this.aT=.45;fx.zap(V(b.pos.x+Math.sin(b.yaw)*.6,b.pos.y+1.38,b.pos.z+Math.cos(b.yaw)*.6),V(foe.pos.x,foe.pos.y+1.15,foe.pos.z));G.audio.zap();if(Math.random()<.72)foe.zap()}
  if(this.aT>0){this.aT-=dt;b.locomote(0);b.update(dt);if(b.body){const f=b.fwd();const a=V(f.x,.02,f.z);b.aim('RUpperArm','RForearm',a);b.aim('RForearm','RHand',a)}return}
  b.crouch=P.crouch;const st=2.1;let v=0;if(d>st+(b.spd>.2?0:.7))v=d>9?5.9:d>4.5?Math.max(3.4,P.spd+.5):Math.max(1.5,Math.min(P.spd+.2,5.6));if(b.crouch)v=Math.min(v,1.5);
  if(v){let a=Math.atan2(dx,dz);if(this.dg>0){this.dg-=dt;a+=this.ds*1.15}b.face(b.pos.x+Math.sin(a),b.pos.z+Math.cos(a),9,dt);const f=b.fwd(),x=b.pos.x,z=b.pos.z,h=b.move(f.x*v,f.z*v,dt);/* נתקע בפינה: עוקף, ואם לא מצליח מגיע מאחור */if(h&&!(this.dg>0)){this.dg=rand(.4,.9);this.ds=Math.random()<.5?1:-1}const m=Math.hypot(b.pos.x-x,b.pos.z-z);this.sk=m<v*dt*.3?(this.sk||0)+dt:0;if(this.sk>2){this.sk=0;this.near()}b.spd=v}else{b.spd=0;if(d<.75){const q=d||1;b.move(-dx/q*1.6,-dz/q*1.6,dt)}else b.move(0,0,dt);if(d<6&&P.spd<.3)b.face(P.pos.x,P.pos.z,3,dt)}
  b.locomote(b.spd);b.update(dt)}}
