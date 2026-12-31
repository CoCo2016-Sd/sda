/* החיים הכפולים: מעריצים, צלמי רחוב, עדים להחלפת זהות, והכתבת שחוקרת את איירה */
import {THREE,G,S,clamp,rand,pick,dist2,V,angd,colliders as Col} from './core.js';
import {ally} from './story.js';import {loadModel,loaded} from './people.js';
/* כמה מזהים את איירה בכל בגד: בגדי ספורט ומעיל עור הם הדרך להסתובב בשקט */
export const FAME={red:1.7,white:1.7,blue:1.4,casual:1,sport:.4,leather:.5};
export const TIER=[['אף אחד לא חושד',''],['יש שמועות','צלמים מגיעים בתדירות גבוהה יותר'],['כתבת חוקרת אותך','ליאת ברק מערוץ 9 תחפש אותך ברחוב'],['על סף חשיפה','שני צלמים במקביל. עוד טעות אחת והסיפור יוצא']];
const LV=[25,50,75],lvOf=v=>v>=75?3:v>=50?2:v>=25?1:0;
const HEAD={pap:['״היא נכנסה כוכבת ויצאה שודדת״','צלם רחוב מכר תמונה של אישה מחליפה זהות. הפנים מטושטשות. בינתיים.'],wit:['עדה: ״ראיתי מישהי שמה מסכה״','התיאור: גבוהה, שיער ארוך, ומוכרת מאיפשהו'],
 1:['מי את, הצל?','ערוץ 9 אוסף עדויות. כמה מהן מזכירות אישה מאוד מפורסמת'],2:['תחקיר: איפה הייתה איירה?','הכתבת ליאת ברק משווה בין לילות השוד ללוח הצילומים של הכוכבת'],3:['המשטרה: ״בודקים קשר לידוענית״','התחקיר של ליאת ברק עלה לדיון במטה המיוחד'],
 out:['ערוץ 9 חושף: איירה היא הצל?','השם פורסם, המשטרה יצאה לחפש, והפרקליטים כבר בדרך'],no:['איירה לא הגיבה','הכתבת פנתה לתגובה. הכוכבת הסתלקה'],lie:['״היא לא הייתה איתי״','האליבי של איירה לא החזיק אפילו שעה'],ok:['לאיירה יש אליבי','מקור קרוב לכוכבת: ״היא הייתה איתי כל הערב״'],cute:['איירה: ״בואי נצטלם״','הכתבת באה לתחקיר ויצאה עם סלפי']};
/* סימן מעל הראש */
const tx={};const icon=k=>{if(tx[k])return tx[k];const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');x.fillStyle={pap:'#ffb53a',fan:'#ff6f9f',rep:'#7ad0ff',leak:'#ff4a3d',help:'#8affc0',race:'#c9a8ff',show:'#ffe08a',eye:'#ffb53a'}[k];x.beginPath();x.arc(48,48,42,0,7);x.fill();x.lineWidth=5;x.strokeStyle='#1d0f24';x.stroke();x.fillStyle=x.strokeStyle='#1d0f24';
 if(k=='pap'){x.fillRect(22,34,52,34);x.fillRect(36,26,20,10);x.fillStyle='#ffb53a';x.beginPath();x.arc(48,51,11,0,7);x.fill()}
 if(k=='fan'){x.beginPath();x.moveTo(48,72);x.bezierCurveTo(8,46,28,20,48,36);x.bezierCurveTo(68,20,88,46,48,72);x.fill()}
 if(k=='rep'){x.beginPath();x.arc(48,34,13,0,7);x.fill();x.fillRect(44,46,8,28);x.lineWidth=5;x.beginPath();x.arc(48,38,21,.2,2.94);x.stroke()}
 if(k=='leak'){x.fillRect(42,20,12,36);x.beginPath();x.arc(48,69,7,0,7);x.fill()}
 if(k=='help'){x.font='900 66px Heebo,Arial,sans-serif';x.textAlign='center';x.fillText('?',48,71)}
 if(k=='race'){for(let i=0;i<4;i++)for(let j=0;j<3;j++)if((i+j)%2)x.fillRect(26+i*12,26+j*11,12,11);x.fillRect(22,24,5,50)}
 if(k=='show'){x.beginPath();x.ellipse(36,66,11,8,-.3,0,7);x.ellipse(65,60,11,8,-.3,0,7);x.fill();x.fillRect(42,24,5,42);x.fillRect(71,20,5,40);x.fillRect(42,20,34,9)}
 if(k=='eye'){x.beginPath();x.ellipse(48,48,26,15,0,0,7);x.fill();x.fillStyle='#ffb53a';x.beginPath();x.arc(48,48,9,0,7);x.fill()}
 const t=tx[k]=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
export const mark=(p,k)=>{const R=p.root||p.g;if(!p.sg){if(!k)return;p.sg=new THREE.Sprite(new THREE.SpriteMaterial({depthTest:false,toneMapped:false}));p.sg.scale.setScalar(.42);p.sg.position.y=p.g?.isObject3D?2.3:2.15;p.sg.renderOrder=9;R.add(p.sg)}p.sg.visible=!!k;if(k)p.sg.material.map=icon(k),p.sg.material.needsUpdate=true;p.offB?.();p.offB=k?G.ui.blip(p.pos,k):null};
const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.5});let MB,MG;
const camera=p=>{MB=MB||mat('#17161a');MG=MG||mat('#39424f');const g=p.kit=new THREE.Group(),a=new THREE.Mesh(new THREE.BoxGeometry(.15,.1,.07),MB),b=new THREE.Mesh(new THREE.CylinderGeometry(.038,.045,.13,12).rotateX(Math.PI/2),MG);b.position.z=.09;g.add(a,b);g.position.set(0,1.18,.25);p.root.add(g);
 p.pose=(b,q)=>{if(!b.LUpperArm)return;const y=q.yaw,up=q.shoot>0,d=(x,yy,z)=>V(x,yy,z).normalize().applyAxisAngle(V(0,1,0),y);for(const[k,s]of[['L',1],['R',-1]]){q.aim(k+'UpperArm',k+'Forearm',up?d(s*.35,-.45,.75):d(s*.3,-.95,.15));q.aim(k+'Forearm',k+'Hand',up?d(-s*.55,.95,.45):d(-s*.6,-.1,.85))}}};
const mic=p=>{const g=p.kit=new THREE.Group();g.add(new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,.2,8),mat('#17161a')));const h=new THREE.Mesh(new THREE.SphereGeometry(.038,12,8),mat('#c8432f'));h.position.y=.12;g.add(h);g.position.set(-.16,1.2,.36);g.rotation.x=.5;p.root.add(g);p.pose=(b,q)=>{if(!b.LUpperArm)return;const d=(x,yy,z)=>V(x,yy,z).normalize().applyAxisAngle(V(0,1,0),q.yaw);q.aim('RUpperArm','RForearm',d(-.1,-.8,.45));q.aim('RForearm','RHand',d(.05,.1,1))}};
export const go=(p,x,z,v,dt)=>{p.dg=(p.dg||0)-dt;const y=Math.atan2(x-p.pos.x,z-p.pos.z)+(p.dg>0?p.ds:0);p.yaw+=angd(p.yaw,y)*Math.min(1,dt*7);const f=p.fwd();if(p.move(f.x*v,f.z*v,dt)&&p.dg<=0){p.dg=.9;p.ds=Math.random()<.5?1.3:-1.3}p.locomote(v)};

export class Double{
 constructor(){this.fans=[];this.paps=[];this.rep=null;this.lk=null;this.T=0;this.fT=14;this.pT=34;this.rT=30;this.dec=45;this.seen=[];this.el=document.querySelector('#dbl')}
 get lv(){return lvOf(S.sus)}
 /* הרחוב פנוי לאירועים: שיטוט חופשי, או נסיעה ליעד בתוך פרק */
 calm(){const m=G.mis;if(m.side||m.ev||m.fo.length||G.wanted||G.zone||m.sneak||m.pass)return false;return m.free||S.done||m.steps[S.step]?.k=='go'}
 /* מי רואה עכשיו את איירה מספיק טוב כדי להבין מה קרה */
 wits(r=13){const P=G.player.pos;return G.crowd.p.filter(p=>{if(p.down>0||p.dead||p.stun>0)return false;const dx=P.x-p.pos.x,dz=P.z-p.pos.z,d=Math.hypot(dx,dz),R=p.pap?22:r;if(d>R||Math.abs(P.y-p.pos.y)>5)return false;const f=p.fwd();if(d>3&&(f.x*dx+f.z*dz)/d<.1)return false;return Col.los(p.pos.x,p.pos.y+1.55,p.pos.z,P.x,P.y+1.4,P.z)})}
 press(k,t){const h=HEAD[k];S.press.unshift(h);S.press.length=Math.min(S.press.length,14);if(t!==0)G.ui.toast(h[0],'ערוץ 9')}
 sus(n,why){const a=this.lv;S.sus=clamp(S.sus+n,0,100);const b=this.lv;if(why)G.ui.toast(`${why} · חשד ${n>0?'‎+':'‎−'}${Math.abs(Math.round(n))}%`,n>0?'החשד עלה':'החשד ירד');if(b>a)this.level(b);}
 level(b){if(b<=(S.dbl.lv||0))return;S.dbl.lv=b;this.press(b);G.ui.tip(['','','ליאת ברק תחפש אותך. אליבי של עומר או נועה יעזור רק אם הם בצד שלך','אם החשד יגיע ל־100% השם שלך יתפרסם. עורכת הדין ליד המשטרה יכולה לעזור'][b]||'אפשר להוריד חשד עם סלפי, אליבי או עורכת הדין ליד המשטרה');if(b==2)this.rT=12}
 /* ---- החלפת זהות מול עדים ---- */
 swapped(W){if(!W.length)return false;const n=W.length,pap=W.find(p=>p.pap),P=G.player.pos;if(!this.calm()||this.lk){this.sus(Math.min(10,3*n+(pap?5:0)),n>1?`${n} אנשים ראו את ההחלפה`:'מישהו ראה את ההחלפה');return true}
  const p=pap||W.sort((a,b)=>a.pos.distanceTo(P)-b.pos.distanceTo(P))[0];for(const f of[...this.fans])this.free(f);if(this.rep==p)this.rep=null;p.shoot=0;p.idleK='text';p.lk=1;mark(p,'leak');this.lk={p,pap:!!pap,add:pap?22:Math.min(18,6+4*n),t:pap?36:26,n};G.audio.shutter();
  G.ui.toast(pap?'הוא מצלם ובורח! תפסי אותו לפני שימכור את התמונה':'היא מצלמת הכול. שכנעי אותה לשתוק לפני שהיא שולחת'.replace(/היא מצלמת/,p.g=='m'?'מישהו מצלם':'מישהי מצלמת').replace('אותה',p.g=='m'?'אותו':'אותה').replace('שהיא שולחת',p.g=='m'?'שהוא ישלח':'שהיא תשלח'),n>1?`${n} אנשים ראו אותך מחליפה`:'ראו אותך מחליפה');
  p.ctl=(dt,q)=>{const F=G.focus;if(this.lk?.pap){const a=Math.atan2(q.pos.x-F.x,q.pos.z-F.z);go(q,q.pos.x+Math.sin(a)*8,q.pos.z+Math.cos(a)*8,q.pos.distanceTo(F)<30?4.1:3,dt)}else{q.face(F.x,F.z,6,dt);q.locomote(0)}};return true}
 leak(dt){const L=this.lk,p=L.p,d=p.pos.distanceTo(G.focus),ui=G.ui;L.t-=dt;const end=ok=>{this.lk=null;p.lk=0;if(!p.dead)this.free(p);this.paps=this.paps.filter(q=>q!=p);if(!ok){this.sus(L.add,L.pap?'התמונה נמכרה':'העדות התפרסמה');this.press(L.pap?'pap':'wit')}};
  if(p.dead||L.t<=0||d>85)return end(0);if(d<2.7&&!G.veh&&!ui.busy){const c=L.pap?0:Math.min(200,S.money);ui.prompt(L.pap?'לקחת את כרטיס הזיכרון':`לשכנע לשתוק (${c} ₪)`,'E');if(G.in.use){G.in.use=false;ui.prompt();S.money-=c;G.audio.ui('ok');ui.toast(L.pap?'אין תמונה, אין סיפור':'הסרטון נמחק. אף אחד לא ראה כלום');end(1)}}}
 free(p){if(!p)return;mark(p,null);p.ctl=null;p.fan=0;p.st='walk';p.idleK='idle';if(p.kit){p.kit.removeFromParent();p.kit=null;p.pose=null}p.pap=0;p.shoot=0;this.fans=this.fans.filter(q=>q!=p);this.paps=this.paps.filter(q=>q!=p);if(this.rep==p)this.rep=null}
 clear(){for(const p of[...this.fans,...this.paps,this.rep])this.free(p);if(this.lk&&this.lk.p.dead!==true&&G.mode!='play'){this.free(this.lk.p);this.lk=null}}
 /* ---- מעריצים ---- */
 callFans(){const F=G.focus;if(!G.crowd.near(F.x,F.z,30))G.crowd.spawn(F,1,34,14,600);const fame=(FAME[S.outfit]||1)*(1+Math.min(1,S.fans/2500)),L=G.crowd.p.filter(p=>!p.ctl&&!p.lk&&p.down<=0&&p.st!='flee'&&p.pos.distanceTo(F)<36&&Math.abs(p.pos.y-F.y)<2).sort((a,b)=>a.pos.distanceTo(F)-b.pos.distanceTo(F)).slice(0,Math.random()<fame*.4?3:Math.random()<.5?2:1);if(!L.length)return false;
  G.ui.toast(L.length>1?`${L.length} מעריצים זיהו אותך ורוצים סלפי`:'זיהו אותך ברחוב. אפשר לעצור לסלפי','איירה!');this.fL=24;L.forEach((p,i)=>{p.fan=1;mark(p,'fan');this.fans.push(p);p.idleK=i?'cheer':'wave';const a=(i-(L.length-1)/2)*.9;p.ctl=(dt,q)=>{const P=G.player,d=dist2(q.pos.x,q.pos.z,P.pos.x,P.pos.z);if(d>1.9+i*.35)go(q,P.pos.x+Math.sin(P.yaw+a)*1.5,P.pos.z+Math.cos(P.yaw+a)*1.5,d>6?3.4:1.7,dt);else{q.face(P.pos.x,P.pos.z,8,dt);q.locomote(0)}}});return true}
 fanTick(dt){this.fL-=dt;const P=G.player,ui=G.ui;this.fans=this.fans.filter(p=>!p.dead);const n=this.fans.filter(p=>dist2(p.pos.x,p.pos.z,P.pos.x,P.pos.z)<3.6);const far=this.fans.every(p=>p.pos.distanceTo(G.focus)>40);
  if(!this.fans.length)return;if(P.mask||G.veh||far||this.fL<0){if(!P.mask&&far&&S.fans>50){S.fans-=10;ui.toast('המעריצים נשארו מאחור · ‎−10 מעריצים')}for(const p of[...this.fans])this.free(p);return}
  if(n.length&&!ui.busy){ui.prompt(n.length>1?'סלפי עם כולם':'להצטלם לסלפי','E');if(G.in.use){G.in.use=false;ui.prompt();G.flash=1;G.audio.shutter();P.play('wave',.2);const g=Math.round(70*n.length*(FAME[S.outfit]||1));S.fans+=g;S.dbl.selfies=(S.dbl.selfies||0)+1;ui.toast(`‎+${g} מעריצים`,'סלפי');
   if(S.sus>=1){const al=G.t-(G.crimeT??-1e9)<240;if(al)G.crimeT=-1e9;this.sus(-(al?8:2),al?'הסלפי הוא אליבי מצוין':'רואים אותך כמו כוכבת')}for(const p of[...this.fans])this.free(p)}}}
 /* ---- צלמי רחוב ---- */
 async sendPap(){const m=pick(['m9','m13','m2'].filter(k=>loaded[k]));if(!m)return;const p=G.crowd.spawn(G.focus,1,46,17,600);if(!p){this.pT=8;return}p.set(m);p.g='m';p.pap=1;p.t=48;p.sT=rand(2,4);p.n=0;camera(p);mark(p,'pap');this.paps.push(p);G.ui.toast('הוא יעקוב אחרייך. אל תחליפי זהות כשהוא רואה','צלם רחוב בעקבותייך');if(!S.dbl.tp){S.dbl.tp=1;G.ui.tip('אפשר לעמוד מולו ולהצטלם, לברוח ברכב, או לחמוק מאחורי בניין')}
  p.ctl=(dt,q)=>{const F=G.focus,d=Math.hypot(q.pos.x-F.x,q.pos.z-F.z);q.t-=dt;q.sT-=dt;q.shoot-=dt;const see=d<24&&Col.los(q.pos.x,q.pos.y+1.5,q.pos.z,F.x,F.y+1.4,F.z);if(d>11.5&&q.shoot<=0||!see&&d>4)go(q,F.x,F.z,d>17?4.4:2.6,dt);else{q.face(F.x,F.z,8,dt);q.locomote(0);if(see&&q.sT<0&&!G.player.mask){q.sT=rand(3.5,6);q.shoot=1.1;q.n++;S.fans+=8;if(d<20)G.flash=Math.max(G.flash||0,.45);G.audio.shutter()}}q.kit?.position.set(0,q.shoot>0?1.56:1.18,q.shoot>0?.27:.25)}}
 papTick(dt){const ui=G.ui,P=G.player;for(const p of[...this.paps]){if(p.lk)continue;const d=p.pos.distanceTo(G.focus);if(p.dead){this.paps=this.paps.filter(q=>q!=p);continue}if(d>62){ui.toast('הצלם איבד אותך');this.free(p);continue}if(G.wanted||p.t<0){if(p.t<0){S.fans+=40;ui.toast('הוא קיבל את התמונות שלו והלך · ‎+40 מעריצים')}this.free(p);continue}
   if(d<3.2&&!G.veh&&!P.mask&&!this.fans.length&&!ui.busy){ui.prompt('לתת לו תמונה טובה','E');if(G.in.use){G.in.use=false;ui.prompt();G.flash=1;G.audio.shutter();P.play('sure',.25);const g=Math.round(110*(FAME[S.outfit]||1));S.fans+=g;S.money+=150;ui.toast(`תמונת שער · ‎+${g} מעריצים · ‎+150 ₪`);this.free(p)}}}}
 /* ---- הכתבת ---- */
 async sendRep(){await loadModel('f7');const p=!this.calm()||G.veh||G.player.mask||this.rep?null:G.crowd.spawn(G.focus,1,46,17,600);if(!p){this.rT=8;return}p.set('f7');p.g='f';p.t=34;p.idleK='listen';mic(p);mark(p,'rep');this.rep=p;G.ui.toast('ליאת ברק מערוץ 9 רוצה תגובה. אפשר לענות לה, או להתחמק','הכתבת מצאה אותך');p.ctl=(dt,q)=>{const F=G.focus,d=Math.hypot(q.pos.x-F.x,q.pos.z-F.z);q.t-=dt;if(d>2.1)go(q,F.x,F.z,d>7?4.2:2,dt);else{q.face(F.x,F.z,8,dt);q.locomote(0)}}}
 async repTick(){const p=this.rep,ui=G.ui,P=G.player;if(!p)return;if(p.dead){this.rep=null;return}const d=p.pos.distanceTo(G.focus);if(G.wanted||P.mask){this.free(p);return}if(p.t<0||d>50){this.free(p);this.sus(4,'התחמקת מהשאלות');this.press('no');return}
  if(d<2.9&&!G.veh&&!this.fans.length&&!ui.busy){ui.prompt('לענות לכתבת','E');if(G.in.use){G.in.use=false;ui.prompt();this.free(p);const q=pick(['״איפה היית בליל השוד בגלריה?״','״למה יש עדים שראו אותך ליד הבורסה?״','״הצל בגובה שלך בדיוק. צירוף מקרים?״']);G.cut=true;P.spd=0;P.play('idle',.2);p.yaw=Math.atan2(P.pos.x-p.pos.x,P.pos.z-p.pos.z);P.yaw=p.yaw+Math.PI;
   let i=2;try{i=await ui.choice('ליאת ברק: '+q,[{t:'״הייתי בצילומים. תשאלי את עומר.״'},{t:'״הייתי עם נועה כל הערב.״'},{t:'״תחקיר? עדיף סלפי.״'}])}finally{G.cut=false}
   if(i==2){S.fans+=150;G.flash=1;G.audio.shutter();this.sus(-3,'היא צחקה והצטלמה');this.press('cute')}else{const k=i?'noa':'omer',n=i?'נועה':'עומר';if(ally(S,k)){this.sus(-16,`${n} אישר${i?'ה':''} את האליבי`);this.press('ok')}else{this.sus(8,`${n} לא גיב${i?'תה':'ה'} אותך`);this.press('lie')}}}}}
 /* ---- חשיפה ---- */
 expose(){S.sus=62;S.dbl.lv=2;const l=Math.round(S.fans*.12);S.fans-=l;this.press('out',0);G.audio.sting();G.ui.toast(`השם שלך פורסם · ‎−${l.toLocaleString('he-IL')} מעריצים. המשטרה בדרך`,'נחשפת');for(const p of[...this.fans,...this.paps,this.rep])this.free(p);G.police.set(2)}
 update(dt){if(S.duo){if(!this.el.hidden)this.el.hidden=true;if(this.fans.length||this.paps.length||this.rep)this.clear();return}if(G.cut||G.lock)return;const ui=G.ui,P=G.player;if(this.lk)this.leak(dt);
  this.T-=dt;if(this.T<0){this.T=.25;const c=this.c=this.calm(),st=!G.zone&&!G.veh&&!(S.ch==0&&S.step<8);this.seen=st?this.wits():[];this.hud(st)
   if(S.sus>0&&!G.wanted){this.dec-=.25;if(this.dec<0){this.dec=45;S.sus=Math.max(0,S.sus-1)}}const lv=this.lv;if(S.dbl.lv&&S.sus<LV[S.dbl.lv-1]-10)S.dbl.lv--;if(lv>(S.dbl.lv||0)&&c)this.level(lv);
   if(!c&&!G.wanted&&(this.fans.length||this.paps.length||this.rep))this.clear();
   if(S.sus>=100&&(G.mis.free||S.done)&&c&&!this.lk)this.expose()}
  if(this.fans.length)this.fanTick(dt);if(this.paps.length)this.papTick(dt);if(this.rep)this.repTick();
  if(!this.c||this.lk||P.mask||S.ch==0&&S.step<8)return;const fame=FAME[S.outfit]||1,lv=this.lv;
  if(!G.veh){this.fT-=dt*fame;if(this.fT<0&&!this.fans.length&&!this.rep)this.fT=this.callFans()?rand(60,100):4;if(lv>1&&!this.rep&&!this.fans.length){this.rT-=dt;if(this.rT<0){this.rT=rand(170,260);this.sendRep()}}}
  if(!G.veh)this.pT-=dt*fame*(1+lv*.45);if(this.pT<0&&!G.veh){this.pT=lv>2&&!this.paps.length?14:rand(110,170);if(this.paps.length<(lv>2?2:1))this.sendPap()}}
 hud(st){const e=this.el,n=this.seen.length,s=Math.round(S.sus);e.hidden=!!G.zone;e.className='l'+this.lv;const t=this.lk?`עדות בדרך לעיתונות: ${Math.ceil(this.lk.t)} שנ׳`:`חשד ${s}%`+(st?` · ${n?(n==1?'עד אחד רואה אותך':n+' עדים רואים אותך'):'אין עדים'}`:'');if(this.lk)e.className='l3 k';if(e.textContent!=t)e.textContent=t}
}
