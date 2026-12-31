/* דמויות: טעינה, אנימציה, שחקנית, אזרחים */
import {THREE,G,S,clamp,lerp,damp,angd,rand,pick,colliders as Col,V,emit,smooth,viaImg} from './core.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {clone} from 'three/addons/utils/SkeletonUtils.js';
import * as W from './world.js';
const ld=viaImg(new GLTFLoader()),cache={};let clips={};const cut={};
export async function loadAnims(){const g=await ld.loadAsync('assets/anims.glb');for(const c of g.animations)clips[c.name]=c}
export const loadModel=n=>cache[n]=cache[n]||ld.loadAsync(`assets/chars/${n}.glb`).then(g=>{g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;o.material.envMapIntensity=.55;if(o.material.name=='hair'){o.material.alphaTest=.42;o.material.side=THREE.DoubleSide}}});g.scene.userData.ok=1;loaded[n]=g.scene;return g.scene},e=>{delete cache[n];throw e});
export const loaded={};
export const WHO={ayira:{n:'איירה',g:'f',c:'#ffb3c7'},noa:{n:'נועה',m:'noa',g:'f',c:'#a8e6b0'},daniel:{n:'דניאל',m:'daniel',g:'m',c:'#9cc8ff'},omer:{n:'עומר',m:'omer',g:'m',c:'#ffe08a'},romi:{n:'רומי',m:'romi',g:'f',c:'#ff8a7a'},zoe:{n:'זואי',m:'zoe',g:'f',c:'#c9a8ff'},smadar:{n:'סמדר',m:'smadar',g:'f',c:'#b8d4e8'},sagi:{n:'אביגדור שגיא',m:'sagi',g:'m',c:'#e8c8a0'},anchor:{n:'מגישת החדשות',m:'anchor',g:'f',c:'#ffd0a0'},cop:{n:'שוטר',m:'cop',g:'m',c:'#9cc8ff'},agent:{n:'חוקר',m:'agent',g:'m',c:'#9cc8ff'},photog:{n:'הצלם',m:'m2',g:'m',c:'#e0e0e0'},guard:{n:'מאבטח',m:'guard',g:'m',c:'#d0d0d0'},thug:{n:'איש של רומי',m:'m12',g:'m',c:'#ff8a7a'},unknown:{n:'מספר לא מזוהה',c:'#ff5a5a'}};
export const FITS={casual:{n:'ג׳ינס וטי־שירט',m:'ayira_casual',p:0},thief:{n:'השודדת',m:'ayira_thief',p:0},red:{n:'שמלה אדומה',m:'ayira_red',p:1800,glam:1},white:{n:'חליפה לבנה',m:'ayira_white',p:3200,glam:1},leather:{n:'מעיל עור ומגפיים',m:'ayira_leather',p:1400},blue:{n:'חולצה כחולה וחצאית',m:'ayira_blue',p:900,glam:1},sport:{n:'בגדי ספורט',m:'ayira_sport',p:350}};
const CL={idle:['idle_neutral_01'],idle2:['idle_neutral_03'],walk:['walk_neutral'],run:['run_neutral'],fast:['run_fast_01'],crouch:['crouch_idle'],sit:['sit_chair_idle_neutral_01'],talk:['talk_neutral_01'],excited:['talk_excited_01'],angry:['talk_angry_01'],sad:['talk_sad_01'],sure:['talk_self-assured_01'],listen:['listen_neutral_01'],phone:['cell_phone_talk_01'],text:['cell_phone_textmessage'],wave:['wave_01'],cheer:['cheer_01'],clap:['claphands_01'],stroll:['walk_stroll_01'],mad:['listen_angry_01']};
const SP={f:{walk:1.29,run:3.16,fast:5.34,glam:1.72,stroll:.92},m:{walk:1.4,run:3.07,fast:5.9,stroll:.7}};
const fp=new THREE.Vector3();
export class Person{
 constructor(model,o={}){this.o=o;this.g=o.g||(/^m|daniel|omer|sagi|cop|swat|agent|guard/.test(model)?'m':'f');this.root=new THREE.Group();this.pos=this.root.position;this.yaw=0;this.spd=0;this.vy=0;this.r=.3;this.hp=o.hp??100;this.stun=0;this.acc=Math.random();this.set(model);G.scene.add(this.root)}
 set(model){this.model=model;if(this.body){this.root.remove(this.body);this.mx.stopAllAction()}this.body=null;const src=loaded[model];if(src)this._mount(src);else loadModel(model).then(s=>{if(this.model==model&&!this.dead)this._mount(s)}).catch(()=>{});return this}
 _mount(src){this.body=clone(src);this.root.add(this.body);this.mx=new THREE.AnimationMixer(this.body);this.act={};this.cur=null;this.b={};this.body.traverse(o=>{if(o.isBone||o.type=='Bone'||o.name)this.b[o.name]=this.b[o.name]||o});this.jaw=this.b.MJaw;this.jr=this.jaw?.quaternion.clone();const w=this.want||'idle';this.want=null;this.play(w,0)}
 clip(k){const g=this.g;if(k=='walk'&&this.o.glam)return clips[g+'_walk_self-assured'];if(k=='cat')return clips.f_walk_extremefemale;if(k=='hair')return clips.f_idle_touch_hair_01;if(k=='drink')return clips.m_drink_idle;if(k=='idle'&&this.o.glam)return clips.f_idle_neutral_03;for(const n of CL[k]||[k])if(clips[g+'_'+n])return clips[g+'_'+n];return clips[g+'_idle_neutral_01']}
 /* מסיר ערוצי אצבעות מדמויות רקע שאין להן אצבעות */
 fit4(c){const q=this.model+c.name;return cut[q]=cut[q]||(c.tracks.every(t=>this.b[t.name.split('.')[0]])?c:new THREE.AnimationClip(c.name,c.duration,c.tracks.filter(t=>this.b[t.name.split('.')[0]])))}
 play(k,f=.25,ts=1){if(!this.body){this.want=k;return}if(this.curK==k&&this.cur){this.cur.timeScale=ts;return}const c=this.fit4(this.clip(k));let a=this.act[c.name];if(!a)a=this.act[c.name]=this.mx.clipAction(c);if(this.cur==a){this.curK=k;return}const sync=/walk|run|fast|stroll/.test(k)&&/walk|run|fast|stroll/.test(this.curK||'');a.reset();if(sync&&this.cur)a.time=this.cur.time/this.cur.getClip().duration*c.duration;else if(!/wave/.test(k))a.time=Math.random()*c.duration*(this.o.npc?1:.2);a.timeScale=ts;a.play();if(this.cur&&f)a.crossFadeFrom(this.cur,f,false);else this.cur?.stop();this.cur=a;this.curK=k}
 locomote(v){const s=SP[this.g];if(this.stun>0)return this.play('crouch',.2);if(this.crouch&&v<.1)return this.play('crouch',.25);if(v<.12)return this.play(this.idleK||'idle',.3);if(v<2.1)return this.play(this.o.glam&&this.g=='f'?'cat':'walk',.25,v/(this.o.glam?s.glam||1.7:s.walk));if(v<4.3)return this.play('run',.2,v/s.run);return this.play('fast',.2,v/s.fast)}
 update(dt){/* מי שיושב ברכב נמדד לפי מקום הרכב */const d=G.cam?(this.seated||this).pos.distanceTo(G.cam.position):0;this.acc+=dt;const step=d>75?.12:d>40?.05:0;if(this.body){this.body.visible=d<(this.seated&&this.o.npc?95:260);if(this.acc>=step&&this.body.visible){this.mx.update(this.acc);this.acc=0;this.post(dt)}}this.root.rotation.y=this.yaw}
 post(dt){const b=this.b;if(this.crouch&&this.spd>.1&&b.Spine){b.Spine.rotateZ(.35)}if(this.jaw){const t=this.talking;this.jt=(this.jt||0)+dt*(9+Math.sin(G.t*3.1)*4);this.jo=damp(this.jo||0,t?Math.max(0,Math.sin(this.jt)*.5+.35+Math.sin(this.jt*2.3)*.3)*.2:0,18,dt||.016);this.jaw.quaternion.copy(this.jr);this.jaw.rotateZ(-this.jo)}if(this.pose)this.pose(b,this);if(this.lookAt&&b.Head){}}
 /* מביא כיוון עצם בעולם לכיוון רצוי, עבור כיוון זרוע וההגה */
 aim(up,fore,dir){const b=this.b[up],f=this.b[fore];if(!b||!f)return;b.updateWorldMatrix(true,true);const a=new THREE.Vector3().setFromMatrixPosition(b.matrixWorld),c=new THREE.Vector3().setFromMatrixPosition(f.matrixWorld).sub(a).normalize();const q=new THREE.Quaternion().setFromUnitVectors(c,dir),pw=new THREE.Quaternion(),wq=new THREE.Quaternion();b.getWorldQuaternion(wq);b.parent.getWorldQuaternion(pw);b.quaternion.copy(pw.invert().multiply(q.multiply(wq)));b.updateWorldMatrix(false,true)}
 fwd(o=fp){return o.set(Math.sin(this.yaw),0,Math.cos(this.yaw))}
 face(x,z,k=9,dt=.016){this.yaw+=angd(this.yaw,Math.atan2(x-this.pos.x,z-this.pos.z))*(1-Math.exp(-k*dt))}
 /* תנועה עם התנגשות וגובה קרקע */
 move(vx,vz,dt){const n=Math.max(1,Math.ceil(Math.hypot(vx,vz)*dt/.25));let hit=null;for(let i=0;i<n;i++){this.pos.x+=vx*dt/n;this.pos.z+=vz*dt/n;hit=Col.push(this.pos,this.r,this.pos.y,1.7)||hit}const f=W.floorAt(this.pos.x,this.pos.z,this.pos.y);if(this.pos.y>f+.02&&this.vy<=0&&this.pos.y-f<.55&&!this.jumping){this.pos.y=damp(this.pos.y,f,18,dt);this.vy=0;this.gnd=true}else{this.vy-=17*dt;this.pos.y+=this.vy*dt;this.gnd=false;if(this.pos.y<=f){this.pos.y=f;if(this.vy<-13)this.fall?.(-this.vy);this.vy=0;this.gnd=true;this.jumping=false}}return hit}
 remove(){this.dead=true;this.offB?.();this.root.removeFromParent();this.mx?.stopAllAction();this.tag?.remove?.()}}

/* ---------- השחקנית ---------- */
export class Player extends Person{constructor(){super(FITS[S.outfit].m,{g:'f'});this.hp=100;this.sta=1;this.fit()}
 fit(k=S.outfit){S.outfit=k;const f=FITS[k];this.o.glam=!!f.glam;if(this.model!=f.m)this.set(f.m);else this.curK=null}
 get mask(){return S.outfit=='thief'}
 control(dt,I){if(this.stun>0){this.stun-=dt;this.spd=0;this.locomote(0);this.move(0,0,dt);return}
  const m=Math.min(1,Math.hypot(I.x,I.y));let tgt=0;if(m>.08){const cy=G.camYaw,sn=Math.sin(cy),cs=Math.cos(cy),ty=Math.atan2(sn*I.y-cs*I.x,cs*I.y+sn*I.x);this.yaw+=angd(this.yaw,ty)*(1-Math.exp(-11*dt));tgt=I.run&&this.sta>.02?5.7:m>.75?(I.walk?1.75:3.3):1.7;if(this.crouch)tgt=1.35;if(G.zone?.slow)tgt=Math.min(tgt,G.zone.slow)}
  if(tgt>5)this.sta=clamp(this.sta-dt*.045);else this.sta=clamp(this.sta+dt*.12);if(W.ground(this.pos.x,this.pos.z)<-1.15&&this.pos.y<0)tgt*=.5;
  this.spd=damp(this.spd,tgt,tgt>this.spd?7:11,dt);const f=this.fwd();if(I.jump&&this.gnd&&!this.crouch){this.vy=5.6;this.jumping=true;this.gnd=false}
  this.move(f.x*this.spd,f.z*this.spd,dt);const sx=W.shore(this.pos.z);if(!G.zone&&this.pos.x<sx-3)this.pos.x=sx-3;this.pos.z=clamp(this.pos.z,-1052,762);
  if(!G.zone&&this.pos.x>913)this.pos.x=913;if(this.aiming>0){this.aiming-=dt}this.locomote(this.spd);
  this.ft=(this.ft||0)+this.spd*dt;if(this.ft>(this.spd>4?1.7:1.1)&&this.gnd){this.ft=0;G.audio?.step(W.ground(this.pos.x,this.pos.z)<-.05&&!G.zone?'sand':'hard',this.spd)}
  if(G.t-(this.hurtT||-9)>6)this.hp=Math.min(100,this.hp+dt*7)}
 hurt(n,why){if(G.cut||this.hp<=0)return;this.hp-=n;this.hurtT=G.t;emit('hurt',n);if(this.hp<=0){this.hp=0;emit('wasted',why)}}}

/* ---------- אזרחים ---------- */
const FP=['f0','f1','f2','f3','f4','f5','f6','f7','f8','f9','f10'],MP=['m0','m1','m2','m3','m4','m5','m6','m7','m8','m9','m10','m11','m12','m13','m14','m15','m16','m17'];
export const POP=[];for(let i=0;i<11;i++){POP.push(MP[i],FP[i])}POP.push(...MP.slice(11));
const BARK=['איזה חום היום.','ראית את הקמפיין של איירה? היא ענקית.','אין חניה בעיר הזאת. אין!','נו, איפה הקורקינט שלי?','שמעת על השודדת? אומרים שהיא רוח רפאים.','קפה הפוך, ותעשה אותו חזק.','הים היום מושלם.','רגע, זאת לא איירה מהטלוויזיה?!','עוד מגדל. עוד מגדל. איפה השמיים?','אתמול ראיתי אותה, את השודדת. נשבע לך.'],FAN=['איירה! אפשר סלפי?','וואו, את איירה! אני מעריץ!','איירה, את השראה!','אמא שלי לא תאמין שפגשתי אותך!'],SCARE=['תזהרי!','אמא׳לה!','משטרה! תקראו למשטרה!','היא משוגעת!','תברחו!'],THIEF=['זאת… זאת השודדת!','ראיתם את המסכה?!','תצלמו, זאת היא!'];
class Ped extends Person{constructor(m){super(m,{npc:1,hp:30});this.v=rand(1.05,1.55);this.st='walk';this.idleK=pick(['idle','idle','phone','text','talk'])}
 place(x,z,seg){this.pos.set(x,W.floorAt(x,z,3),z);this.seg=seg;this.st=Math.random()<.17?'idle':'walk';this.pt=rand(6,16);this.hp=30;this.stun=0;this.down=0;this.root.rotation.z=0;this.barked=0;this.yaw=seg.ax=='x'?(seg.d>0?Math.PI/2:-Math.PI/2):(seg.d>0?0:Math.PI)}
 think(dt){if(this.ctl&&this.down<=0&&this.stun<=0)return this.ctl(dt,this);const P=G.focus,dx=this.pos.x-P.x,dz=this.pos.z-P.z,d=Math.hypot(dx,dz);if(this.down>0){this.down-=dt;this.root.rotation.x=damp(this.root.rotation.x,-1.45,9,dt);this.play('idle');if(this.down<=0){this.root.rotation.x=0;this.panic(5)}return}
  if(this.stun>0){this.stun-=dt;this.locomote(0);return}
  if(this.st=='flee'){this.pt-=dt;const a=Math.atan2(dx,dz)+this.fo;this.yaw+=angd(this.yaw,a)*Math.min(1,dt*6);const f=this.fwd();const h=this.move(f.x*4.4,f.z*4.4,dt);if(h)this.fo+=dt*4;this.locomote(4.4);if(this.pt<0)this.st='walk';return}
  if(this.st=='idle'){this.pt-=dt;if(this.pt<0)this.st='walk';this.locomote(0);this.talk(d);this.pos.y=damp(this.pos.y,W.floorAt(this.pos.x,this.pos.z,this.pos.y+.5),9,dt);return}
  const s=this.seg;let tx,tz;if(s.ax=='x'){tx=this.pos.x+s.d*4;tz=s.c}else{tx=s.c;tz=this.pos.z+s.d*4}
  if(!G.veh&&d<1.5&&G.player.spd<4){tx+=dx*2;tz+=dz*2}
  this.yaw+=angd(this.yaw,Math.atan2(tx-this.pos.x,tz-this.pos.z))*Math.min(1,dt*3.5);const f=this.fwd();const h=this.move(f.x*this.v,f.z*this.v,dt);this.locomote(this.v);this.talk(d);
  const p=s.ax=='x'?this.pos.x:this.pos.z;if(s.d>0?p>s.b:p<s.a){/* בפינה: פונה סביב הבלוק או ממשיך */const C=s.corner(s.d,this);if(C)this.seg=C;else this.gone=true}if(h&&Math.random()<dt*1.5){this.seg={...s,c:s.c+rand(-1,1)*.8}}}
 talk(d){if(d<4&&!this.barked&&!G.cut&&!G.zone){this.barked=1;if(Math.random()<.5){const l=G.player.mask?(emit('spotted',this),pick(THIEF)):S.fans>400&&Math.random()<.5?pick(FAN):pick(BARK);emit('bark',this,l);if(G.player.mask)this.panic(4)}}}
 panic(t=7){if(this.down>0||this.ctl)return;this.st='flee';this.pt=t+Math.random()*3;this.fo=rand(-.6,.6)}
 knock(v){if(this.down>0)return;this.down=6+Math.random()*4;this.hp-=v*3;G.audio?.thud()}}
/* מסלולי הליכה על המדרכות */
const seg=[];(()=>{for(let i=0;i<W.NS.length-1;i++)for(let j=0;j<W.EW.length-1;j++){const x0=W.NS[i][0]+W.NS[i][1]/2+3.1,x1=W.NS[i+1][0]-W.NS[i+1][1]/2-3.1,z0=W.EW[j][0]+W.EW[j][1]/2+3.1,z1=W.EW[j+1][0]-W.EW[j+1][1]/2-3.1;const q=[{ax:'x',c:z0,a:x0,b:x1},{ax:'x',c:z1,a:x0,b:x1},{ax:'z',c:x0,a:z0,b:z1},{ax:'z',c:x1,a:z0,b:z1}];q.forEach((s,k)=>{s.corner=(d,p)=>{const end=d>0?s.b:s.a;if(s.ax=='x'){const t=end==x1?q[3]:q[2];return{...t,d:s.c==z0?1:-1,corner:t.corner,c:t.c+rand(-.8,.8)}}const t=end==z1?q[1]:q[0];return{...t,d:s.c==x0?1:-1,corner:t.corner,c:t.c+rand(-.8,.8)}};s.w=1;seg.push(s)})}
 const pr=(c,a,b,ax='z',w=2)=>{const s={ax,c,a,b,w};s.corner=d=>({...s,d:-d,c:s.c+rand(-1.5,1.5)});for(let i=0;i<w;i++)seg.push(s)};for(let z=-880;z<560;z+=90){pr(31,z,z+90,'z',2);pr(40,z,z+90,'z',1);pr(6,Math.max(z,-840),Math.min(z+90,540),'z',1)}pr(-968,80,900,'x',2);pr(250,80,200,'x',1);pr(250,230,345,'x',2);pr(250,380,515,'x',3);pr(250,550,680,'x',2);pr(-930,-45,45,'x',3);pr(-1003,-45,38,'x',2);pr(-900,-40,45,'x',2);pr(686,-10,40,'x',1);pr(84.2,228,345,'x',3)})();
export class Crowd{constructor(){this.p=[];this.max=26;this.li=0;this.T=0}
 update(dt){const F=G.focus,want=G.zone?.crowd===0||G.zone&&!G.zone.street?0:Math.round(this.max*(G.night>.8?.7:1)*(this.k??1)*(G.weather=='rain'?.6:1));this.T-=dt;if(this.T<0){this.T=.12;for(let i=this.p.length-1;i>=0;i--){const p=this.p[i],d=Math.hypot(p.pos.x-F.x,p.pos.z-F.z);if(p.gone||d>(p.down>0?130:105)||want==0){p.remove();this.p.splice(i,1)}}
   if(this.p.length<want)this.spawn(F)}
  for(const p of this.p){p.think(dt);p.update(dt)}}
 spawn(F,near,max=95,min=9,n=14){for(let t=0;t<n;t++){const s=pick(seg),u=rand(s.a,s.b),c=s.c+rand(-1.1,1.1),x=s.ax=='x'?u:c,z=s.ax=='x'?c:u,d=Math.hypot(x-F.x,z-F.z);if(d>max||d<(this.warm||near?min:42))continue;const vis=G.cam&&!this.warm&&(()=>{const v=V(x,1,z).project(G.cam);return v.z<1&&Math.abs(v.x)<1.1&&d<60})();if(vis&&!near)continue;if(Col.inside(x,1,z,.3))continue;let m=pick(POP);if(!loaded[m]){loadModel(m).catch(()=>{});const have=POP.filter(k=>loaded[k]);if(!have.length)return;m=pick(have)}const p=new Ped(m);p.place(x,z,{...s,c,d:Math.random()<.5?1:-1});this.p.push(p);return p}}
 fill(){this.warm=1;for(let i=0;i<40&&this.p.length<this.max;i++)this.spawn(G.focus);this.warm=0}
 scare(x,z,r,t){for(const p of this.p)if(Math.hypot(p.pos.x-x,p.pos.z-z)<r)p.panic(t)}
 near(x,z,r){let b=null,bd=r;for(const p of this.p){const d=Math.hypot(p.pos.x-x,p.pos.z-z);if(d<bd&&p.down<=0){bd=d;b=p}}return b}}
