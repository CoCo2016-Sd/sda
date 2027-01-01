/* נשקים של עונה 3: גלגל בחירה, ירי, מחסניות, ודגמים ביד */
import {THREE,G,S,V,clamp,rand,angd,lerp,colliders as Col} from './core.js';
import * as W from './world.js';import {HOLD,FITS} from './people.js';import {fx} from './cars.js';
const $=q=>document.querySelector(q);
/* dmg: כמה פגיעה. rng: טווח. auto: לחיצה ארוכה יורה ברצף. car: אפשר גם מחלון הרכב */
export const GUNS={
 pistol:{n:'אקדח',mag:12,rate:.24,dmg:1,rng:48,rel:1.1,car:1,s:[1500,.13,.5]},
 shotgun:{n:'רובה ציד',mag:6,rate:.78,dmg:4,rng:20,rel:1.9,long:1,s:[520,.3,.85]},
 smg:{n:'תת־מקלע',mag:30,rate:.095,dmg:.6,rng:40,auto:1,rel:1.5,car:1,long:1,s:[2000,.08,.36]},
 rifle:{n:'רובה סער',mag:30,rate:.125,dmg:1,rng:75,auto:1,rel:1.7,long:1,s:[1100,.13,.5]},
 sniper:{n:'רובה צלפים',mag:5,rate:1.15,dmg:8,rng:190,rel:2.3,long:1,zoom:10,s:[420,.5,.95]}};
export const KEYS=Object.keys(GUNS);export const s3=()=>!!S.duo?.s3;
/* ---------- דגמים: הקנה לאורך ציר Z, הידית בראשית ---------- */
const geo={};let mat;
function model(k){mat=mat||new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.55});if(!geo[k]){const c='#1d2023',d='#2d3237',w='#6e4a2c',b=(w,h,l,x,y,z,col=c,rx=0)=>W.vcol(new THREE.BoxGeometry(w,h,l).rotateX(rx).translate(x,y,z),col),t=(r,l,y,z,col=c,n=10)=>W.vcol(new THREE.CylinderGeometry(r,r,l,n).rotateX(Math.PI/2).translate(0,y,z),col);
 const L={pistol:()=>[b(.03,.115,.045,0,-.035,-.012,d,.22),b(.032,.036,.19,0,.045,.055),b(.028,.018,.17,0,.02,.055,d),t(.008,.012,.045,.153,'#0a0a0a'),b(.006,.03,.045,0,-.003,.045),b(.006,.008,.01,0,.067,-.03),b(.006,.008,.01,0,.067,.14)],
 shotgun:()=>[b(.036,.1,.05,0,-.03,-.03,w,.5),b(.04,.07,.24,0,-.005,-.17,w,.12),b(.042,.06,.24,0,.04,.08),t(.013,.56,.055,.45),t(.012,.46,.026,.4,d),b(.046,.042,.17,0,.022,.36,w),t(.015,.02,.055,.73,d)],
 smg:()=>[b(.032,.1,.04,0,-.03,-.012,d,.2),b(.044,.075,.3,0,.045,.1),b(.026,.19,.04,0,-.06,.1,d,-.06),t(.012,.11,.05,.3),t(.019,.13,.05,.39,'#111'),b(.014,.014,.2,0,.06,-.14),b(.02,.09,.016,0,.03,-.245),b(.014,.02,.16,0,.092,.1,d)],
 rifle:()=>[b(.034,.1,.042,0,-.032,-.012,d,.25),b(.046,.08,.27,0,.045,.07),b(.044,.06,.3,0,.045,.34,d),b(.028,.17,.058,0,-.05,.13,d,-.22),t(.011,.26,.05,.6),t(.017,.05,.05,.73),b(.036,.06,.2,0,.035,-.15),b(.04,.12,.035,0,.018,-.26,d),b(.018,.03,.16,0,.1,.07,d),b(.008,.05,.012,0,.095,.47)],
 sniper:()=>[b(.036,.1,.045,0,-.032,-.012,w,.35),b(.046,.066,.34,0,.03,.1,w),b(.042,.05,.3,0,.022,.37,w),b(.042,.09,.26,0,.012,-.16,w,.1),b(.036,.03,.16,0,.07,-.16,w),t(.013,.62,.055,.62),t(.02,.08,.055,.95),t(.023,.26,.115,.08),t(.031,.07,.115,.24),t(.029,.05,.115,-.06),b(.014,.03,.02,0,.085,.02),b(.014,.03,.02,0,.085,.15),b(.024,.06,.07,0,-.018,.1,d),b(.05,.012,.012,.04,.05,-.01)]}[k]();geo[k]=W.mergeG(...L);geo[k].tip={pistol:.16,shotgun:.74,smg:.46,rifle:.76,sniper:1}[k]}
 const m=new THREE.Mesh(geo[k],mat);m.castShadow=true;m.frustumCulled=false;return m}
/* ---------- החזקה ביד: שתי הידיים מגיעות אל הנשק, עם מרפקים כפופים ---------- */
const mp=(b,o=V())=>o.setFromMatrixPosition(b.matrixWorld),UP=V(0,1,0);
function reach(p,s,T){const b=p.b,u=b[s+'UpperArm'],f=b[s+'Forearm'],h=b[s+'Hand'];if(!u||!f||!h)return;u.updateWorldMatrix(true,true);const A=mp(u),B=mp(f),C=mp(h),a=A.distanceTo(B),c=B.distanceTo(C),D=T.clone().sub(A),d=clamp(D.length(),.12,(a+c)*.985);D.normalize();const k=(a*a+d*d-c*c)/(2*d),r=Math.sqrt(Math.max(0,a*a-k*k)),F=p.fwd(V()),pole=V(-F.z*(s=='R'?1:-1)*.55,-1,F.x*(s=='R'?1:-1)*.55);pole.addScaledVector(D,-pole.dot(D)).normalize();const E=A.clone().addScaledVector(D,k).addScaledVector(pole,r);p.aim(s+'UpperArm',s+'Forearm',E.clone().sub(A).normalize());p.aim(s+'Forearm',s+'Hand',T.clone().sub(E).normalize())}
const q1=new THREE.Quaternion,q2=new THREE.Quaternion,m4=new THREE.Matrix4,sv=V();
export function hold(p,dt){const b=p.b;if(!b.RHand||!b.RUpperArm)return;const g=GUNS[p.gunK];if(!p.gm||p.gm.k!=p.gunK){p.gm?.removeFromParent();p.gm=model(p.gunK);p.gm.k=p.gunK}if(p.gm.parent!=b.RHand)b.RHand.add(p.gm);
 const F=p.fwd(V()),R=V(-F.z,0,F.x);let D,hand;if(!p.seated){p.root.rotation.y=p.yaw;p.root.updateWorldMatrix(true,true);const c=mp(b.RUpperArm).add(mp(b.LUpperArm)).multiplyScalar(.5),on=p.aimT>0&&p.aimD&&!(p.rel>0);if(p.aimT>0)p.aimT-=dt;
  if(on){D=p.aimD;hand=g.long?c.clone().addScaledVector(D,.24).addScaledVector(R,.13).add(V(0,-.07,0)):c.clone().addScaledVector(D,.46).addScaledVector(R,.05).add(V(0,.0,0));const k=p.kick=Math.max(0,(p.kick||0)-dt*7);hand.addScaledVector(D,-.05*k);reach(p,'R',hand);reach(p,'L',hand.clone().addScaledVector(D,g.long?.33:.03).addScaledVector(R,-.025).add(V(0,g.long?0:-.035,0)));D=D.clone().add(V(0,.07*k,0)).normalize()}
  else if(g.long){D=F.clone().multiplyScalar(.45).addScaledVector(R,-.8).add(V(0,-.5,0)).normalize();hand=c.clone().addScaledVector(F,.24).addScaledVector(R,.17).add(V(0,-.36,0));reach(p,'R',hand);reach(p,'L',hand.clone().addScaledVector(D,.33))}}
 b.RHand.updateWorldMatrix(true,false);b.RForearm.updateWorldMatrix(true,false);const H=mp(b.RHand),fd=H.clone().sub(mp(b.RForearm)).normalize();if(!D)D=p.seated?F:fd.clone().multiplyScalar(.9).addScaledVector(F,.35).normalize();m4.lookAt(D,sv.set(0,0,0),Math.abs(D.y)>.9?F:UP);q1.setFromRotationMatrix(m4);b.RHand.matrixWorld.decompose(V(),q2,sv);p.gm.quaternion.copy(q2.invert().multiply(q1));H.addScaledVector(fd,.075);p.gm.position.copy(b.RHand.worldToLocal(H));p.gm.scale.setScalar(1/(sv.x||1));p.gm.visible=!p.seated}
HOLD.f=hold;
/* נקודה אדומה על צלף, כדי שאפשר יהיה למצוא אותו מרחוק */
export const glint=f=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:W.M.T.glow,color:new THREE.Color(6,.3,.2),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));m.scale.setScalar(1.5);m.position.set(0,1.62,.35);f.root.add(m);const u=f.update.bind(f);f.update=dt=>{m.visible=!f.dn;m.material.opacity=.55+.45*Math.sin(G.t*6+f.pos.x);u(dt)}};
export const arm=(p,k)=>{p.gunK=k||null;if(!k){p.gm?.removeFromParent();p.gm=null}};
const tip=(p,D)=>{const o=V();if(p.gm&&p.gm.visible&&p.body?.visible){p.gm.updateWorldMatrix(true,false);return p.gm.localToWorld(o.set(0,.05,p.gm.geometry.tip))}return o.set(p.pos.x+D.x*.7,p.pos.y+1.42,p.pos.z+D.z*.7)};
/* ---------- קול, הבזק ועקבה ---------- */
const SND=(k,pos)=>{const s=GUNS[k].s,d=pos?pos.distanceTo(G.focus):0,v=clamp(1-d/130);if(!v)return;G.audio.hit(s[0]*rand(.93,1.07),s[1],s[2]*v,'lowpass');G.audio.hit(4200,.045,s[2]*.6*v,'highpass');G.audio.hit(120,s[1]*1.3,s[2]*.7*v,'lowpass')};
const TR=new THREE.LineBasicMaterial({color:new THREE.Color(4,3,1.3),transparent:true});
const tracer=(a,b)=>{const t=a.clone().lerp(b,Math.min(.35,2/(a.distanceTo(b)||1))),l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([t,b]),TR.clone());l.frustumCulled=false;G.scene.add(l);fx.tr.push([l,.09])};
let fl,flT=0;const flash=a=>{if(!fl){fl=new THREE.Sprite(new THREE.SpriteMaterial({map:W.M.T.glow,color:new THREE.Color(2.6,1.7,.7),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));G.scene.add(fl)}fl.position.copy(a);fl.scale.setScalar(rand(.24,.4));fl.visible=true;flT=.05};
/* ירייה של דמות ממוחשבת */
export function npcShot(p,to,hit=true){const k=p.gunK||'pistol',D=to.clone().sub(V(p.pos.x,p.pos.y+1.4,p.pos.z)).normalize();p.aimD=D;p.aimT=.7;p.kick=1;const a=tip(p,D);SND(k,p.pos);flash(a);tracer(a,hit?to:to.clone().add(V(rand(-.7,.7),rand(-.1,.7),rand(-.7,.7))))}
/* ---------- השחקן ---------- */
const body=(o,y)=>V(o.pos.x,o.pos.y+y,o.pos.z);
export const guns={open:false,cd:0,ads:false,sel:0,mx:0,my:0,
 get k(){return s3()?G.player?.gunK||null:null},
 owned(){return KEYS.filter(k=>S.guns.includes(k))},
 ammo(k){return(this.mag=this.mag||{})[k]??=GUNS[k].mag},
 give(k,quiet){if(S.guns.includes(k))return;S.guns.push(k);if(!quiet){G.audio.ui('cash');G.audio.sting();G.ui.toast('B פותח את גלגל הנשקים',`נשק חדש: ${GUNS[k].n}`)}},
 equip(k){const P=G.player;if(!s3()||!S.guns.includes(k))return;this.close();arm(P,k);S.gun=k;P.rel=0;this.ads=false;P.armed=G.t+1e9;G.audio.hit(2400,.05,.3);G.audio.hit(900,.07,.3,'bandpass');G.tbtn?.();this.hud()},
 equipN(i){const k=KEYS[i];if(S.guns.includes(k))this.equip(k);else this.say('עוד לא מצאתם את הנשק הזה')},
 holster(q){const P=G.player;if(!P)return;if(P.gunK&&!q)G.audio.hit(700,.1,.25,'lowpass');arm(P,null);P.aimT=0;P.armed=0;this.ads=false;this.hold=0;G.tbtn?.();this.hud()},
 /* B: בלי נשק ביד נפתח הגלגל, עם נשק ביד הוא נעלם */
 key(){if(!s3())return;if(G.player.stun>0)return;if(this.open)return this.close();if(this.k)return this.holster();this.wheel()},
 wheel(){const e=$('#wheel'),own=this.owned(),n=KEYS.length;this.open=true;this.mx=this.my=0;G.slow=.16;G.audio.ui('tap');const A=i=>-Math.PI/2+i/n*Math.PI*2,pt=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r].map(v=>v.toFixed(1)).join(' ');
  e.innerHTML=`<svg viewBox="-210 -210 420 420" role="menu" aria-label="גלגל הנשקים">${KEYS.map((k,i)=>{const a=A(i)-Math.PI/n+.03,b=A(i)+Math.PI/n-.03,c=pt(A(i),142).split(' '),h=own.includes(k);return`<g class="${h?'':'no'}" data-g="${k}"><path d="M${pt(a,200)}A200 200 0 0 1 ${pt(b,200)}L${pt(b,84)}A84 84 0 0 0 ${pt(a,84)}Z"/><g transform="translate(${c[0]} ${+c[1]-8})">${ICON[k]}</g><text x="${c[0]}" y="${+c[1]+34}">${h?GUNS[k].n:'נעול'}</text>${h?`<text class="nm" x="${c[0]}" y="${+c[1]-34}">${i+1}</text>`:''}</g>`}).join('')}</svg><p></p>`;e.hidden=false;
  e.querySelectorAll('g[data-g]').forEach((g,i)=>{g.onpointerenter=()=>this.pick(i);g.onpointerdown=v=>{v.stopPropagation();v.preventDefault();this.choose(i)}});e.onpointerdown=()=>this.close();this.pick(Math.max(0,KEYS.indexOf(S.gun)))},
 pick(i){if(!S.guns.includes(KEYS[i])){$('#wheel p').textContent='עוד לא מצאתם את הנשק הזה';this.sel=i}else{this.sel=i;const k=KEYS[i];$('#wheel p').innerHTML=`<b>${GUNS[k].n}</b>${this.ammo(k)} / ${GUNS[k].mag}`}$('#wheel').querySelectorAll('g[data-g]').forEach((g,j)=>g.classList.toggle('on',j==i))},
 choose(i=this.sel){const k=KEYS[i];if(!S.guns.includes(k))return G.audio.ui('no');this.equip(k)},
 /* עכבר נעול או מוט בשלט: התנועה בוחרת כיוון בגלגל */
 mv(dx,dy){this.mx=this.mx*.9+dx;this.my=this.my*.9+dy;if(Math.hypot(this.mx,this.my)<14)return;const a=Math.atan2(this.my,this.mx)+Math.PI/2,n=KEYS.length,i=((Math.round(a/(Math.PI*2)*n)%n)+n)%n;if(i!=this.sel)this.pick(i)},
 close(){if(!this.open)return;this.open=false;$('#wheel').hidden=true;G.slow=1},
 reload(){const k=this.k,P=G.player;if(!k||P.rel>0||this.ammo(k)>=GUNS[k].mag)return;P.rel=GUNS[k].rel;this.ads=false;G.audio.hit(1300,.06,.35);setTimeout(()=>G.audio.hit(2100,.05,.35),GUNS[k].rel*700);this.hud()},
 /* מי נמצא על הכוונת */
 aim(rng){const C=G.cam,o=C.position,d=C.getWorldDirection(V()),P=G.player,z=Math.min(1,C.fov/60),tol=(G.touch?.24:.075)*z,F=G.focus;let b=null,bs=9;const al=Math.atan2(d.x,d.z),pi=Math.asin(d.y),ch=V(F.x,F.y+(G.veh?1.1:P.crouch?1:1.45),F.z);
  const tr=(t,y,r,w,kind)=>{const c=body(t,y),v=c.clone().sub(o),L=v.length(),D=c.distanceTo(ch);if(D>rng)return;const ah=Math.abs(angd(al,Math.atan2(v.x,v.z))),av=Math.abs(Math.asin(v.y/L)-pi),m=tol+r/L,near=D<3&&ah<1.1;if(!near&&(ah>m||av>m*1.5+.9/L))return;const s=ah/m+D*.006+w-(near?1:0);if(s<bs&&Col.los(ch.x,ch.y,ch.z,c.x,c.y,c.z)){bs=s;b={o:t,c,kind,D}}};
  for(const f of[...G.mis.fo,...G.police.foot])if(!f.dn&&!f.out)tr(f,1.2,.32,0,'f');for(const c of G.cars)if(c!=G.veh&&c!=G.ownCar&&!c.mine&&!c.show&&c.hp>0&&!c.gone)tr(c,.8,c.l*.42,c==G.mis.tc?0:c.siren?.3:.7,'c');if(!G.zone)for(const p of G.crowd.p)if(!(p.down>0)&&!p.seated)tr(p,1.1,.16,G.touch?1.4:.8,'p');return{b,d,o,ch}},
 fire(){const k=this.k,P=G.player,g=GUNS[k];if(!k||this.cd>0||P.rel>0||P.stun>0||G.zone?.pent)return;if(G.veh&&!g.car)return this.say('בנהיגה אפשר לירות רק עם אקדח או תת־מקלע');if(this.ammo(k)<=0)return this.reload();this.cd=g.rate;this.mag[k]--;
  const{b,d,o,ch}=this.aim(g.rng);let end;if(b)end=b.c.clone().add(V(rand(-.1,.1),rand(-.2,.25),rand(-.1,.1)));else{const t0=o.distanceTo(ch)*.9,s=o.clone().addScaledVector(d,t0);let L=Col.ray(s,d,g.rng,.5,.02);if(d.y<-.01){const y=W.floorAt(s.x,s.z,s.y);L=Math.min(L,(s.y-y)/-d.y)}end=s.addScaledVector(d,L);if(L<g.rng-1){fx.sparks(end.x,end.y,end.z,3);fx.smoke(end.x,end.y,end.z,.35)}}
  const D=end.clone().sub(ch).normalize();P.aimD=D;P.aimT=.9;P.kick=1;if(!G.veh)P.yaw=Math.atan2(D.x,D.z);const a=G.veh?ch.clone().addScaledVector(D,G.veh.w/2+.3):tip(P,D);SND(k);flash(a);tracer(a,end);if(k=='shotgun')for(let i=0;i<4;i++)tracer(a,end.clone().add(V(rand(-.8,.8),rand(-.5,.5),rand(-.8,.8))));if(!G.touch)G.kick?.((k=='sniper'||k=='shotgun'?14:k=='pistol'?5:3)*Math.min(1,G.cam.fov/60));
  const M=G.mis,war=M.fo.some(f=>!f.dn&&!(f.f.path&&!f.alert))||G.noCrime;if(b){const t=b.o,q=k=='shotgun'?g.dmg*clamp(1.25-b.D/18,.25,1):g.dmg;$('#ret').classList.add('hit');clearTimeout(this.hT);this.hT=setTimeout(()=>$('#ret').classList.remove('hit'),110);
   if(b.kind=='f'){t.shot(q);if(t.f.side=='cop'&&!war)G.police.crime(.7,'ירי על שוטר')}else if(b.kind=='c'){fx.sparks(end.x,end.y,end.z,5);if(t.ai){if(!war)G.police.crime(.4,'ירי על רכב')}else t.hp-=q*6}else{t.down=12;t.barked=1;if(!war)G.police.crime(1.05,'ירי')}}
  else if(!war&&!G.zone)G.police.crime(.16,'ירי ברחוב');G.crowd.scare(P.pos.x,P.pos.z,34,7);if(M.sneak)M.loud?.();this.hud();if(this.mag[k]<=0)this.reload()},
 say(t){if((this.sT||0)>G.t)return;this.sT=G.t+4;G.ui.toast(t)},
 /* כל צעד: ירי רצוף, טעינה, וכיוון הנשק */
 step(dt,tap,held){const P=G.player,k=this.k;if(flT>0&&(flT-=dt)<=0&&fl)fl.visible=false;if(!s3()){if(P.gunK)this.holster(1);return}if(this.cd>0)this.cd-=dt;if(!k)return;if(P.rel>0){P.rel-=dt;if(P.rel<=0){this.mag[k]=GUNS[k].mag;this.hud()}}
  if(G.zone?.pent)return;if(tap||held&&GUNS[k].auto)this.fire();if(this.ads||held&&!G.veh||P.aimT>0){if(!(P.rel>0)){if(this.ads||held)P.aimT=Math.max(P.aimT||0,.3);const{b,d,o,ch}=this.aim(GUNS[k].rng);P.aimD=(b?b.c:o.clone().addScaledVector(d,40)).sub(ch).normalize();/* הגוף מסתובב אל הכוונת גם כשעומדים */if(!G.veh)P.yaw+=angd(P.yaw,Math.atan2(P.aimD.x,P.aimD.z))*Math.min(1,dt*14)}}},
 hud(){const e=$('#gun'),k=this.k;e.hidden=!k;document.body.classList.toggle('arm',!!k);if(!k)return;const r=G.player.rel>0;e.innerHTML=`<svg viewBox="-60 -22 120 44">${ICON[k]}</svg><b>${r?'טוען…':`${this.ammo(k)}<small> / ${GUNS[k].mag}</small>`}</b><span>${GUNS[k].n}</span>`},
 reset(){this.close();this.holster(1);this.mag={}}};
/* צלליות לגלגל */
export const ICON={pistol:'<path d="M-30-12h56v5h3v5h-5v3h-26l-4 2 2 8h-9l-2-8h-1l-6 16h-15l7-20-3-3z"/>',shotgun:'<path d="M-56-2l22-7h16l4-3h68v4h-22v1h20v3h-22v2h-24v-2h-14l-4 4h-8l-6 8-26 6z"/>',smg:'<path d="M-52-9h22v-3h48v3h12v-2h20v7h-20v-2h-12v5h-13l2 20h-9l-2-20h-10l-4 13h-11l4-13h-5v-3h-18v12h-5z"/>',rifle:'<path d="M-56-6l20-3h4v-4h12v-3h18v4h22v2h34v4h-34v4h-22v2l5 15h-9l-6-15h-8l-4 12h-10l3-12h-10l-15 9z"/>',sniper:'<path d="M-58 0l22-7h10v-3h4v-5h-6v-5h32v5h-6v5h3v3h16v-1h41v3h-41v4h-22v5h-8v-4h-12l-6 7h-7l-2-3-18 5z"/>'};
G.guns=guns;
