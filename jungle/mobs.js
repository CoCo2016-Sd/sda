/* יצורי הג'ונגל: לכל אחד שלד, תנועה, חושים והתנהגות משלו. הם לעולם לא נכנסים לגבול המחנה */
window.MOBS=(()=>{const T=THREE,W=WORLD,B=BODY,{cl,ss}=GFX,R=Math.random,PI=Math.PI,list=[];
const TY={
 shadow:{def:B.shadow,anim:'biped',walk:1.5,run:5.5,see:24,dmg:18,r:.5,night:1,cad:.72},
 beast:{def:B.beast,anim:'quad',walk:1.7,run:6.9,see:21,dmg:26,r:1.1,cad:.62},
 watcher:{def:B.watcher,anim:'biped',walk:1.1,run:3,see:70,dmg:0,r:.6,cad:.55},
 crawler:{def:B.crawler,anim:'crawl',walk:1.3,run:7.6,see:7.5,dmg:14,r:.6,night:1},
 deer:{def:B.deer,anim:'quad',walk:1,run:8.4,see:13,dmg:0,r:.5,cad:.8}};
const defs={};const warm=k=>{defs[k]=defs[k]||TY[k].def();const c=B.make(defs[k]);return c};
const pool={};
const campIn=(x,z,m=0)=>{const c=W.camp;return c&&Math.hypot(x-c.x,z-c.z)<c.r+m};
class Mob{constructor(k,x,z){const t=this.t=TY[k];this.k=k;this.c=(pool[k]&&pool[k].pop())||warm(k);this.c.cad=t.cad;this.g=this.c.g;W.scene.add(this.g);this.x=x;this.z=z;this.y=W.height(x,z);this.h=R()*6.3;this.sp=0;this.st=k==='crawler'?'hide':'patrol';this.tm=3+R()*4;this.dis=1;this.to=0;this.hx=x;this.hz=z;this.gx=x;this.gz=z;this.cd=0;this.seenT=0;this.life=0;this.hp=k==='beast'?4:2;list.push(this)}
 go(s,t=0){if(this.st!==s){this.st=s;this.tm=t;this.sn=0}}
 vanish(){this.go('vanish',1.6);this.to=1}
 remove(){W.scene.remove(this.g);(pool[this.k]=pool[this.k]||[]).push(this.c);const i=list.indexOf(this);if(i>=0)list.splice(i,1)}
 hit(P){this.hp--;this.stag=.5;const d=Math.hypot(this.x-P.x,this.z-P.z)||1;this.kx=(this.x-P.x)/d*7;this.kz=(this.z-P.z)/d*7;SND.fx(this.k==='beast'?'roar':'click',.7);if(this.hp<=0||this.k!=='beast'){this.go('flee',3.5)}for(let i=0;i<14;i++)W.P.spark.add(this.x,this.y+1.2,this.z,(R()-.5)*5,R()*4,(R()-.5)*5,.5,.06,this.k==='shadow'?[2,.8,5]:[3,2,.6])}
 tick(dt,G){const P=G.P,t=this.t,dx=P.x-this.x,dz=P.z-this.z,d=Math.hypot(dx,dz)||.01,ux=dx/d,uz=dz/d,safe=campIn(P.x,P.z)||G.calm,k=this.k;this.life+=dt;this.tm-=dt;this.cd-=dt;let sp=0,ax=0,az=0,look=null,ex={};const hide=P.crouch&&W.pathD(P.x,P.z)>3?.5:1,see=t.see*hide*(P.sp>4.5?1.35:1)*(G.lightOn&&k!=='shadow'?1.15:1),can=!safe&&d<see&&G.mode==='play';
  const toward=(s,g=1)=>{sp=s;ax=ux*g;az=uz*g},goal=s=>{const a=this.gx-this.x,b=this.gz-this.z,e=Math.hypot(a,b);if(e<1.2)return true;sp=s;ax=a/e;az=b/e;return false},roam=q=>{for(let i=0;i<12;i++){const a=R()*6.3,e=5+R()*q,x=this.hx+Math.cos(a)*e,z=this.hz+Math.sin(a)*e;if(W.height(x,z)>.6&&!campIn(x,z,3)){this.gx=x;this.gz=z;return}}};
  const lit=G.lit(this.x,this.y+1.4,this.z);
  if(this.stag>0){this.stag-=dt;this.x+=this.kx*dt;this.z+=this.kz*dt;this.kx*=.9;this.kz*=.9}
  else if(this.st==='patrol'){if(goal(t.walk)||this.tm<0){this.tm=4+R()*6;if(R()<.35)this.go('idle',2+R()*3);else roam(20)}
   if(k==='deer'&&d<see)this.go('flee',4);else if(k==='watcher'){this.go('watch',20)}else if(can){this.go(k==='beast'?'roar':'stalk',k==='beast'?1.3:6);if(k==='beast')SND.fx('roar',cl(1.3-d/40,.3,1));else SND.fx('whisper',cl(1.3-d/30,.3,1))}}
  else if(this.st==='idle'){if(this.tm<0){roam(20);this.go('patrol',8)}if(can||k==='deer'&&d<see)this.go('patrol',5)}
  else if(this.st==='roar'){look=[-.3,0];this.h=ang(this.h,Math.atan2(ux,uz),dt*6);ex.neck=-.5;ex.head=-.35;if(this.tm<0)this.go('chase',9)}
  else if(this.st==='stalk'){/* הצל מתגנב מאחורי עצים, וזז רק כשלא מסתכלים */const seen=G.inView(this.x,this.y+1.5,this.z)>.9;if(d<7||this.tm<0)this.go('chase',7);else if(!seen)toward(t.walk*1.9);else if(R()<dt*.4)toward(t.walk);if(!can&&d>see*1.5)this.go('search',6)}
  else if(this.st==='chase'){if(safe){this.go('circle',9+R()*5)}else if(this.tm<0||d>40){this.go('search',5);this.gx=P.x;this.gz=P.z}else{toward(t.run*(d<3?.9:1));if(d<t.r+.95&&this.cd<0){this.cd=1.7;this.atk=.45;G.hurt(t.dmg,this);if(k==='crawler')this.go('flee',3)}}}
  else if(this.st==='search'){/* מחפש במקום האחרון שבו ראה את השחקן */if(goal(t.walk*1.5)){look=[0,Math.sin(this.life*2.2)*.8];if(this.tm<0){this.hx=this.x;this.hz=this.z;this.go('patrol',6)}}if(can&&d<see*.8)this.go('chase',6);if(this.tm<-4)this.go('patrol',5)}
  else if(this.st==='circle'){const c=W.camp;if(!c||!safe&&d<see){this.go('search',4)}else{const a=Math.atan2(this.z-c.z,this.x-c.x)+.22*(this.id%2?1:-1),r=c.r+4.5+Math.sin(this.life*.7)*2;this.gx=c.x+Math.cos(a)*r;this.gz=c.z+Math.sin(a)*r;goal(t.walk*1.3);look=[0,cl(rel(Math.atan2(ux,uz)-this.h),-1,1)];if(R()<dt*.16)SND.fx(k==='beast'?'roar':'whisper',.35);if(this.tm<0)k==='beast'?this.go('flee',5):this.vanish()}}
  else if(this.st==='flee'){toward(t.run,-1);if(this.tm<0){if(k==='deer'){this.hx=this.x;this.hz=this.z;this.go('patrol',4)}else this.vanish()}}
  else if(this.st==='hide'){ex.low=1;if(can&&d<see){this.go('rear',.55);SND.fx('click',1)}}
  else if(this.st==='rear'){ex.rear=1;this.h=ang(this.h,Math.atan2(ux,uz),dt*9);if(this.tm<0)this.go('chase',2.6)}
  else if(this.st==='watch'){/* הצופה: שומר מרחק, עוקב, ונעלם כשמתקרבים או בוהים בו */this.h=ang(this.h,Math.atan2(ux,uz),dt*3);look=[.12,0];const v=G.inView(this.x,this.y+2.4,this.z);if(v>.985&&d<60)this.seenT+=dt;if(d<15||this.seenT>3.2||this.tm<0){if(d<60)SND.fx('hum',.8);this.vanish()}else if(d>42)toward(t.walk*1.5)}
  else if(this.st==='vanish'){if(this.dis>=1&&this.tm<0){this.remove();return}}
  if(k==='shadow'&&this.st!=='vanish'){if(lit>.25){this.burn=(this.burn||0)+dt*lit;if(R()<dt*30)W.P.spark.add(this.x+(R()-.5)*.5,this.y+R()*2.2,this.z+(R()-.5)*.5,0,1,0,.8,.06,[1.6,.5,4]);sp*=.45;if(this.burn>1.1){SND.fx('whisper',1);this.vanish();G.ev('banish')}}else this.burn=Math.max(0,(this.burn||0)-dt*.4);if(W.S.night<.3)this.vanish();if(R()<dt*9)W.P.smoke.add(this.x+(R()-.5)*.5,this.y+R()*2,this.z+(R()-.5)*.5,0,.35,0,1.6,.5,[.004,.003,.008],.5)}
  if(t.night&&W.S.night<.2&&this.st!=='vanish'&&R()<dt*.3)this.vanish();
  const wd=Math.max(0,1-Math.abs(sp-this.sp)*0);this.sp+=(sp-this.sp)*Math.min(1,dt*4);
  if(this.sp>.05&&(ax||az)){let nx=ax,nz=az;/* עקיפת עצים */W.near(this.x+ax*1.8,this.z+az*1.8,t.r+1.6,s=>{const a=this.x-s.x,b=this.z-s.z,e=Math.hypot(a,b)||1,w=cl((s.r+t.r+1.7-e)/1.7,0,1);nx+=(a/e*.7-b/e*.8*Math.sign(ax*-b+az*a||1))*w;nz+=(b/e*.7+a/e*.8*Math.sign(ax*-b+az*a||1))*w});const l=Math.hypot(nx,nz)||1;this.h=ang(this.h,Math.atan2(nx/l,nz/l),dt*(3+this.sp*.7));this.x+=Math.sin(this.h)*this.sp*dt;this.z+=Math.cos(this.h)*this.sp*dt}
  W.push(this,t.r);const c=W.camp;if(c){const a=this.x-c.x,b=this.z-c.z,e=Math.hypot(a,b)||1,m=c.r+1.1+t.r;if(e<m){this.x=c.x+a/e*m;this.z=c.z+b/e*m;if(this.st==='chase')this.go('circle',10)}}
  const gh=W.height(this.x,this.z);if(gh<-.3&&k!=='deer'){this.sp*=.9}this.y+=(Math.max(gh,-.9)-this.y)*Math.min(1,dt*9);this.dis+=cl(this.to-this.dis,-dt*.75,dt*.85);if(this.c.dis!==this.dis)this.c.dis=this.dis;
  this.g.position.set(this.x,this.y,this.z);this.g.rotation.y=this.h;if(this.atk>0)this.atk-=dt;ex.look=look;
  if(t.anim==='biped'){if(k==='shadow'){const ch=this.st==='chase'||this.atk>0;if(ch){const q=this.atk>0?-2.3:-1.35;ex.armL=[[q,0,.25],[-.5]];ex.armR=[[q,0,-.25],[-.5]]}}B.biped(this.c,dt,this.sp,ex)}else if(t.anim==='quad'){if(this.atk>0){ex.neck=.4;ex.head=-.5}if(k==='beast'){const o=this.st==='roar'||this.atk>0?.55:.06+.05*Math.sin(this.life*3);this.c.B.jaw.rotation.x=o}if(k==='deer'&&this.st==='idle'){ex.neck=.95;ex.head=.5}B.quadAnim(this.c,dt,this.sp,ex);this.slope(dt)}else{B.crawlAnim(this.c,dt,this.sp,ex);this.slope(dt)}
  if(this.c.step&&d<26&&k!=='watcher')SND.fx('step','soil',(k==='beast'?1.6:.6)*(1-d/26));if(k==='beast'&&this.c.step&&d<16&&this.sp>4)G.shake=Math.max(G.shake,.25*(1-d/16))}
 slope(dt){const e=.9,a=W.height(this.x+Math.sin(this.h)*e,this.z+Math.cos(this.h)*e)-W.height(this.x-Math.sin(this.h)*e,this.z-Math.cos(this.h)*e);this.g.rotation.order='YXZ';this.g.rotation.x+=(cl(-Math.atan2(a,2*e),-.6,.6)-this.g.rotation.x)*Math.min(1,dt*6)}}
const rel=a=>{a%=2*PI;return a>PI?a-2*PI:a<-PI?a+2*PI:a},ang=(a,b,k)=>a+rel(b-a)*Math.min(1,k);
/* מנהל הופעות: כמה יצורים ומאיזה סוג, לפי השעה, ההתקדמות והמרחק מהמחנה */
let tm=4,n=0;const spot=(P,a,b,f)=>{for(let i=0;i<24;i++){const q=f?P.h+(R()-.5)*1.7:R()*6.3,e=a+R()*(b-a),x=P.x+Math.sin(q)*e,z=P.z+Math.cos(q)*e;if(Math.abs(x)<290&&Math.abs(z)<290&&W.height(x,z)>.7&&!campIn(x,z,7)&&W.slope(x,z)<.9&&!W.inCave(x,z))return[x,z]}return null};
const spawn=(k,x,z)=>{const m=new Mob(k,x,z);m.id=++n;return m};
function direct(dt,G){for(const m of[...list]){m.tick(dt,G);const d=Math.hypot(m.x-G.P.x,m.z-G.P.z);if(d>95&&list.includes(m))m.remove()}if((tm-=dt)>0||G.mode!=='play'||G.calm)return;tm=5;const c=k=>list.filter(m=>m.k===k).length,nt=W.S.night>.55,lv=G.level,P=G.P,cave=W.inCave(P.x,P.z),add=(k,a,b,f)=>{const s=spot(P,a,b,f);if(s)spawn(k,...s)};if(cave)return;if(c('deer')<2&&!nt&&R()<.5)add('deer',26,55);
 if(nt){if(c('shadow')<(lv>5?2:1)&&R()<.55)add('shadow',24,40);if(lv>1&&c('crawler')<(lv>6?2:1)&&R()<.4)add('crawler',15,26,1)}if(lv>2&&c('beast')<1&&R()<(nt?.3:.16))add('beast',38,58);if(c('watcher')<1&&lv>1&&R()<(nt?.34:.1))add('watcher',24,40,1)}
return{list,warm,defs,TY,direct,spawn,Mob,campIn,ang,rel,clear(){[...list].forEach(m=>m.remove())},prep(k){(pool[k]=pool[k]||[]).push(warm(k))}}})();
