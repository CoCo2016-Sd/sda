/* בעיר הזאת: מנוע המשחק. נתוני הערים בראש הקובץ, קל להוסיף עיר חדשה */
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),R=Math.random,PI=Math.PI,cl=(v,a,b)=>v<a?a:v>b?b:v,$=i=>document.getElementById(i);
const pick=a=>a[R()*a.length|0],mix=a=>a.map(v=>[R(),v]).sort((p,q)=>p[0]-q[0]).map(v=>v[1]);
const rng=s=>()=>((s=Math.imul(s^s>>>15,s|1),s^=s+Math.imul(s^s>>>7,s|61),((s^s>>>14)>>>0)/4294967296));

const CITIES=[
 {id:'grow',n:'גבהון',card:'כל צחוק מוסיף לך גובה',say:'בעיר הזאת יש חוק סודי ומוזר. בכל פעם שמישהו צוחק מהבדיחה שלך, אתה גדל בעשרה סנטימטרים. העפיפון תקוע גבוה על העץ, ואתה הכי נמוך בשכונה.',
  sky:['#ffd96b','#fff2c4'],grass:'#52c443',path:'#cfcdbb',walls:['#f3e2bd','#e8d3b0','#f7ead0'],roofs:['#c4502f','#7e58ac'],roof:'gable',tree:'box',leaf:['#23a33c','#1c8a37']},
 {id:'names',n:'לחשושים',card:'אסור להגיד שמות משפחה',say:'בעיר הזאת אסור להגיד שמות משפחה בקול. מי ששומע את השם שלו מתאהב מיד, ולא עוזב. יש לך שישה מכתבים לחלק. רק אל תתבלבל.',
  sky:['#ff7a4d','#ffd08f'],grass:'#7fae4c',path:'#d79a86',walls:['#ef7f8b','#58b3ae','#f4b25c','#d9698f'],roofs:['#8e3b55','#3d6f86'],roof:'gable',tree:'round',leaf:['#d9574f','#e8894a']},
 {id:'angel',n:'כנפיים',card:'לכל אחד יש מלאך שומר',say:'בעיר הזאת לכל אחד יש מלאך שומר. אף אחד לא רואה אותו ולא שומע אותו. אחרי כל הצלה נשארת נוצת זהב. והסוד הוא, שהמלאך זה אתה.',
  sky:['#79b8ff','#fff3cf'],grass:'#3fae3a',path:'#d9dde4',walls:['#ffd84a','#ffffff','#e9b9c4'],roofs:['#a8432f','#45506b'],roof:'gable',tree:'pine',leaf:['#1f7a4a','#2b9455'],fence:1},
 {id:'float',n:'ציפה',card:'מי שקופץ מרחף',say:'בעיר הזאת כוח המשיכה התעייף. מי שקופץ, מרחף מעל הבתים. בלילה הכוכבים נפלו על הגגות, וצריך לאסוף את כולם לפני שהבוקר נגמר.',
  sky:['#5b8cff','#ffd3f0'],grass:'#6fd0a8',path:'#f3e6ff',walls:['#ffffff','#ffc6dd','#c9dcff'],roofs:['#ff8fb7','#7f9cf5'],roof:'flat',tree:'balloon',leaf:['#ff5f8f','#ffb52e','#5b8cff']},
 {id:'freeze',n:'עמידום',card:'כשהפעמון מצלצל, קופאים',say:'בעיר הזאת, כשהפעמון מצלצל, כולם קופאים במקום. מי שזז, חוזר להתחלה. השעון הגדול נשבר, והגלגלים שלו מפוזרים בכל הרחובות.',
  sky:['#4f7f9e','#ffe3b8'],grass:'#c9a24a',path:'#e6dccb',walls:['#7b9fb0','#e9e1d2','#b7694a'],roofs:['#33475b','#7a3b2a'],roof:'pyr',tree:'round',leaf:['#e2792b','#c9472b','#f0b43a']},
 {id:'paint',n:'אפורית',card:'הצבעים נעלמו מהעיר',say:'בעיר הזאת גנבו את כל הצבעים. רק לך נשאר צבע על הידיים. כל בית שתיגע בו יתעורר, אבל הענן האפור מגיע למחוק.',
  sky:['#8a8d94','#dfe0e3'],grass:'#4cc24a',path:'#e6d2a8',walls:['#ff5d5d','#ffb52e','#36b5e0','#a86be0','#ff7ab8','#39c08a'],roofs:['#ffffff','#7a2f8f','#1f5f8f'],roof:'gable',tree:'box',leaf:['#2fae4a','#74c93c'],gray:1},
 {id:'liars',n:'שקרניה',card:'כולם פה משקרים. תמיד',say:'בעיר הזאת כולם משקרים. תמיד. אם אמרו לך כן, זה לא. יש אוצר באחד הבתים, וכולם ישמחו לספר לך איפה הוא.',
  sky:['#5fd38a','#f4ffc9'],grass:'#8d62c9',path:'#f2d36b',walls:['#efe6ff','#dff3ff'],roofs:['#4b2f7a'],roof:'pyr',tree:'round',leaf:['#3f8fe0','#5fb6ff']},
 {id:'copy',n:'העתקון',card:'כולם נראים בדיוק כמוך',say:'בעיר הזאת כולם נראים בדיוק כמוך, ומחקים כל תנועה שלך. אבל אחד מהם מתחזה. תקפוץ, תסתובב, ותגלה מי טועה.',
  sky:['#1d1f55','#e0567f'],grass:'#2f6f7a',path:'#8f86c9',walls:['#6f63c7'],roofs:['#2c2566'],roof:'gable',tree:'pine',leaf:['#23a5a0'],night:1},
 {id:'lava',hard:1,n:'לבלבה',card:'הרצפה היא לבה',say:'בעיר הזאת הרצפה הופכת ללבה. כשהסירנה מצלצלת, יש לך שתי שניות לטפס על משהו. אספו שנים עשר קריסטלים. בהתחלה זה לאט. בסוף, ממש לא.',
  sky:['#7a1426','#ff9a4a'],grass:'#5a3230',path:'#a78a78',walls:['#6d4a4e','#8a5a4a','#54404c'],roofs:['#2e1c24','#d9482b'],roof:'gable',tree:'round',leaf:['#d9482b','#ff8a2a','#7a2a2a']},
 {id:'shadow',hard:1,n:'צלליה',card:'הצל שלך רודף אחריך',say:'בעיר הזאת הצללים התעוררו. הצל שלך הולך בדיוק בדרך שהלכת בה, ואסור לו לתפוס אותך. כל שלושה פנסים, מתעורר עוד צל. אל תעצור.',
  sky:['#0f2a44','#7fd6c0'],grass:'#27635a',path:'#b9d8c9',walls:['#3f6f80','#2f5668','#5a8a8a'],roofs:['#16303f'],roof:'pyr',tree:'pine',leaf:['#1b4f52','#2c7466'],night:1},
 {id:'loop',hard:1,n:'אתמולה',card:'היום תמיד מתחיל מחדש',say:'בעיר הזאת היום נגמר אחרי שלושים ושש שניות, ואז מתחיל שוב. חמישה פעמונים, סדר סודי אחד. טעות אחת, וחזרת לבוקר. אבל אתה, אתה היחיד שזוכר.',
  sky:['#f58fb4','#fff0cf'],grass:'#a9c25a',path:'#f0dcc4',walls:['#ffe3a8','#bfe0d4','#f7b7a8','#cdbff0'],roofs:['#c25a72','#5f7fa8'],roof:'gable',tree:'round',leaf:['#ffa9c6','#ff86ad','#ffd0de']},
 {id:'chaos',hard:1,n:'בלגניה',card:'החוק מתחלף כל הזמן',say:'בעיר הזאת כל החוקים השתגעו. בכל כמה שניות מתחיל חוק חדש. לבה, צללים, פעמון, עציצים מהשמיים. שמונה עשר כתרים, וארבעה לבבות. בהצלחה. תצטרך.',
  sky:['#25a9f5','#ffef9a'],grass:'#35c27a',path:'#fff0d8',walls:['#ff4f6e','#ffc22e','#3f8cff','#a45bff','#22c7a9','#ff8a2a'],roofs:['#33206b','#ffffff','#e8416f'],roof:'gable',tree:'mix',leaf:['#ff5fa2','#ffb52e','#23b36a','#5b8cff'],mix:1},
 {id:'nest',story:1,n:'בתוכיה',card:'יש עיר על השטיח שלי, והם קוראים לי הענק',say:'קוראים לי ריי. אני גר בעיר הכי רגילה שיש, בבית אדום, מספר שבע. רק דבר אחד מוזר פה. האדמה רועדת. כולם אומרים שזה הענק. אף אחד לא ראה אותו. ואתמול בלילה, שמעתי צעקות קטנות מהסלון שלי.',
  sky:['#7fc4f5','#ffe9c9'],grass:'#6cbf4f',path:'#e2d3bd',walls:['#ffe3a8','#bfe0d4','#fff6e6','#c9d6f2'],roofs:['#a8432f','#4f6f8a'],roof:'gable',tree:'round',leaf:['#3fa34d','#66b84a','#2f8f5a']}];
let bOpt={};const MONO={},LIM=[150,150,130,120,130,130,170,110,190,130,200,260,420];
const JOKES=[['מה אמר קיר אחד לקיר השני?','ניפגש בפינה','שלום קיר','אני קיר'],['למה המחשב הלך לרופא?','הוא תפס וירוס','היה לו תור','כי הוא מחשב'],['מה אמר האפס לשמונה?','איזו חגורה יפה','אתה שמונה','אפס ועוד שמונה'],['למה הדגים לא משחקים טניס?','הם מפחדים מהרשת','אין להם זמן','הם גרים במים'],['למה ספר החשבון עצוב?','יש לו המון בעיות','הוא כבד','הוא ישן'],['למה השלד לא בא למסיבה?','לא היה לו גוף לבוא איתו','הוא היה עייף','המסיבה בוטלה'],['למה העגבנייה הסמיקה?','היא ראתה את הסלט מתלבש','היא בשלה','ככה זה עגבניות'],['מה עושה ענן כשמגרד לו?','מתחכך בגורד שחקים','יורד גשם','כלום'],['מה אמר השעון לסוללה?','בלעדייך אני נעצר','מה השעה','טיק טק'],['מה צהוב ומצלצל?','בננה שקיבלה הודעה','טלפון צהוב','שעון']];
const SURN=['פיסטוקי','בלונסקי','קרמבואי','שוקולדוביץ','מלפפונה','צנוברמן','וופלינגר','גרבייזר','פופקורני','לימונוב'];
const SH=[['אדומה','#e23b3b'],['כחולה','#2f6fe0'],['ירוקה','#2f9e4f'],['צהובה','#f2c230'],['סגולה','#8a4fd0']],HAIR=['#2a1a14','#6b3a1e','#e0a93a','#b5462c','#1d1d24'];
const HOOD=['#ff7a1a','#23b5a8','#e8416f','#5b6cff'];

/* ===== אחסון וקול ===== */
let sv={stars:{},hood:0,mute:0};try{sv=Object.assign(sv,JSON.parse(localStorage.getItem('secretrule')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('secretrule',JSON.stringify(sv))}catch(e){}};
/* השיר של השחקן: נטען מהמכשיר ונשמר רק בו */
let song=null;const songPlay=()=>{if(song&&song.paused&&!document.hidden)song.play().catch(()=>{})};
const idb=f=>new Promise(r=>{try{const q=indexedDB.open('secretrule',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onerror=()=>r();q.onsuccess=()=>{const x=f(q.result.transaction('s','readwrite').objectStore('s'));x.onsuccess=()=>r(x.result);x.onerror=()=>r()}}catch(e){r()}});
const songUi=()=>{};
function songOff(){if(song){song.onerror=null;song.pause();URL.revokeObjectURL(song.src);song=null}songUi()}
function songSet(b){songOff();const v=document.createElement('video');v.setAttribute('playsinline','');v.loop=true;v.volume=.75;v.muted=!!sv.mute;v.src=URL.createObjectURL(b);v.onerror=()=>{songOff();idb(s=>s.delete('song'));toast('הקובץ הזה לא מתנגן כאן. נסו קובץ אחר')};song=v;songUi()}
let ac,mg,nT=0,st=0;
function audio(){if(!ac){try{ac=new(window.AudioContext||webkitAudioContext)();mg=ac.createGain();mg.gain.value=sv.mute?0:.5;mg.connect(ac.destination)}catch(e){return}}if(ac&&ac.state!=='running')ac.resume();songPlay()}
function tn(m,t,d,ty,v,b){const o=ac.createOscillator(),g=ac.createGain();o.type=ty;const f=440*2**((m-69)/12);o.frequency.setValueAtTime(f,t);if(b)o.frequency.exponentialRampToValueAtTime(f*b,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(mg);o.start(t);o.stop(t+d+.02)}
const fx=(a,ty='triangle',v=.22,b)=>{if(ac&&ac.state==='running')a.forEach((m,i)=>tn(m,ac.currentTime+i*.075,.18,ty,v,b))};
/* פסקול מקורי אחד לכל המשחק: פופ חולמני ורך */
const CH=[[41,60,64,67,72],[40,59,62,67,71],[45,60,64,67,71],[43,59,62,65,69]],LEAD=[76,0,0,79,0,0,74,0,72,0,0,0,0,0,0,0,74,0,71,0,0,0,67,0,0,0,0,0,71,0,74,0,76,0,0,0,79,0,84,0,0,0,83,0,79,0,0,0,77,0,0,74,0,0,71,0,0,0,69,0,0,0,0,0];
function pad(m,t,d,v){const o=ac.createOscillator(),g=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();o.type='triangle';o.frequency.value=440*2**((m-69)/12);l.frequency.value=3.4;lg.gain.value=13;l.connect(lg);lg.connect(o.detune);g.gain.setValueAtTime(.0008,t);g.gain.linearRampToValueAtTime(v,t+.05);g.gain.setTargetAtTime(.0008,t+d*.55,d*.22);o.connect(g);g.connect(mg);o.start(t);l.start(t);o.stop(t+d*1.6);l.stop(t+d*1.6)}
setInterval(()=>{if(!ac||ac.state!=='running'||document.hidden)return;if(song&&!song.paused){nT=0;return}if(nT<ac.currentTime)nT=ac.currentTime+.05;const q=.168;
 while(nT<ac.currentTime+.25){const s=st%16,bar=st>>4,c=CH[bar%4],hush=G.id==='freeze'&&G.fz>0;if(!hush){if(s===0||s===10)c.slice(1).forEach((m,i)=>pad(m,nT+i*.02,s?q*5:q*9,.038));if([0,3,6,8,11,14].includes(s))tn(c[0]+(s===14?12:0)-0,nT,.3,'triangle',.17);if(s===0||s===8||s===10)tn(36,nT,.16,'sine',.3,.5);if(s===4||s===12)tn(66,nT,.07,'square',.025,.4);if(s%2===0)tn(112,nT,.025,'square',.007);const m=LEAD[st%64];if(m&&bar%8>1){pad(m,nT,q*3,.075);pad(m,nT+q*3,q*2,.022)}}nT+=q;st++}},50);

/* ===== תלת־ממד ===== */
const cv=$('cv');let ren;try{ren=new THREE.WebGLRenderer({canvas:cv,antialias:true})}catch(e){$('load').textContent='הדפדפן הזה לא מצליח להציג תלת־ממד. נסו דפדפן אחר.'}
ren.setPixelRatio(Math.min(devicePixelRatio||1,1.75));ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;
const cam=new THREE.PerspectiveCamera(58,1,.1,480),vmat=new THREE.MeshLambertMaterial({vertexColors:true}),M={};
const mat=c=>M[c]||(M[c]=new THREE.MeshLambertMaterial({color:c})),glow=c=>M['g'+c]||(M['g'+c]=new THREE.MeshBasicMaterial({color:c}));
const ubox=new THREE.BoxGeometry(1,1,1);
/* בונה גאומטריה אחת מהרבה חלקים, חוסך ציורים */
class Bld{constructor(){this.p=[];this.n=[];this.c=[]}
 add(g,x,y,z,col,ry=0,sx=1,sy=1,sz=1){g=g.index?g.toNonIndexed():g.clone();g.applyMatrix4(new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromAxisAngle(V(0,1,0),ry),V(sx,sy,sz)));g.computeVertexNormals();const a=g.attributes.position.array,m=g.attributes.normal.array,k=new THREE.Color(col);for(let i=0;i<a.length;i+=3){this.p.push(a[i],a[i+1],a[i+2]);this.n.push(m[i],m[i+1],m[i+2]);this.c.push(k.r,k.g,k.b)}g.dispose();return this}
 box(x,y,z,w,h,d,col,ry){return this.add(ubox,x,y+h/2,z,col,ry,w,h,d)}
 mesh(gray){const g=new THREE.BufferGeometry(),f=(n,a)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,3));f('position',this.p);f('normal',this.n);f('color',this.c);const m=new THREE.Mesh(g,vmat);m.castShadow=m.receiveShadow=true;
  if(gray){const c=[];for(let i=0;i<this.c.length;i+=3){const v=.25+.55*(this.c[i]*.3+this.c[i+1]*.59+this.c[i+2]*.11);c.push(v,v,v*1.03)}m.userData={col:this.c,gry:c};paintM(m,0)}return m}}
const paintM=(m,on)=>{m.geometry.setAttribute('color',new THREE.Float32BufferAttribute(on?m.userData.col:m.userData.gry,3))};
const tri=(()=>{const s=new THREE.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(0,1);s.lineTo(-.5,0);const g=new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false});g.translate(0,0,-.5);return g})();
const pyr=new THREE.ConeGeometry(.7071,1,4);pyr.rotateY(PI/4);pyr.translate(0,.5,0);const cone=new THREE.ConeGeometry(.5,1,8);cone.translate(0,.5,0);const ball=new THREE.IcosahedronGeometry(.5,1),cyl=new THREE.CylinderGeometry(.5,.5,1,10);cyl.translate(0,.5,0);
const starG=(()=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const a=i/10*2*PI+PI/2,r=i%2?.24:.55;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}const g=new THREE.ExtrudeGeometry(s,{depth:.16,bevelEnabled:false});g.translate(0,0,-.08);return g})();

/* פרצופים */
const FACE={};function face(k){if(FACE[k])return FACE[k];const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.lineCap='round';x.lineWidth=7;x.strokeStyle=x.fillStyle='#22130f';
 const eye=(X,h=20)=>{x.beginPath();x.ellipse(X,52,7,h/2,0,0,7);x.fill()},arc=(X,Y,r,a,b)=>{x.beginPath();x.arc(X,Y,r,a,b);x.stroke()};
 const heart=(X,Y)=>{x.fillStyle='#ff2f7d';x.beginPath();x.moveTo(X,Y+16);x.bezierCurveTo(X-26,Y-4,X-14,Y-22,X,Y-8);x.bezierCurveTo(X+14,Y-22,X+26,Y-4,X,Y+16);x.fill()};
 if(k==='smile'){eye(42);eye(86);arc(64,70,22,.35,PI-.35)}
 if(k==='laugh'){arc(42,56,10,PI,0);arc(86,56,10,PI,0);x.beginPath();x.arc(64,72,24,0,PI);x.closePath();x.fill();x.fillStyle='#ff6b6b';x.beginPath();x.ellipse(64,88,11,6,0,0,7);x.fill()}
 if(k==='shock'){eye(42,28);eye(86,28);x.beginPath();x.ellipse(64,92,10,14,0,0,7);x.fill()}
 if(k==='sad'){eye(42);eye(86);arc(64,102,18,PI+.4,-.4)}
 if(k==='love'){heart(40,54);heart(88,54);arc(64,74,18,.4,PI-.4)}
 if(k==='sly'){x.beginPath();x.moveTo(28,36);x.lineTo(54,44);x.moveTo(100,36);x.lineTo(74,44);x.stroke();eye(42,16);eye(86,16);x.beginPath();x.moveTo(46,88);x.quadraticCurveTo(70,98,88,80);x.stroke()}
 const t=new THREE.CanvasTexture(c);return FACE[k]=new THREE.MeshBasicMaterial({map:t,transparent:true})}
const headG=(()=>{const g=new THREE.CylinderGeometry(.3,.3,.5,14);return g})(),faceG=new THREE.PlaneGeometry(.5,.5);
/* דמות: גובה 1.8 */
function person(o){const r=new THREE.Group(),b=new THREE.Group();r.add(b);const add=(g,m,x,y,z,sx,sy,sz,p=b)=>{const e=new THREE.Mesh(g,m);e.position.set(x,y,z);e.scale.set(sx,sy,sz);e.castShadow=true;p.add(e);return e};
 const sk=mat(o.skin||'#f7c948'),sh=mat(o.shirt);add(ubox,sh,0,1.05,0,.72,.68,.38);
 if(o.hood)add(ubox,mat(o.hood),0,1.36,-.16,.5,.16,.24);
 const lim=(x,y,c,len,w,tip)=>{const p=new THREE.Group();p.position.set(x,y,0);add(ubox,c,0,-len/2,0,w,len,w,p);add(ubox,tip,0,-len-.05,w>.3?.04:0,w+.01,.16,w+(w>.3?.1:.01),p);b.add(p);return p};
 r.L=lim(-.18,.72,mat(o.pants||'#27406e'),.56,.32,mat('#ffffff'));r.Rr=lim(.18,.72,mat(o.pants||'#27406e'),.56,.32,mat('#ffffff'));r.A=lim(-.49,1.36,sh,.5,.24,sk);r.B=lim(.49,1.36,sh,.5,.24,sk);
 const h=new THREE.Group();h.position.y=1.42;b.add(h);add(headG,sk,0,.25,0,1,1,1,h);r.f=new THREE.Mesh(faceG,face('smile'));r.f.position.set(0,.25,.315);h.add(r.f);
 const hr=mat(o.hair||HAIR[0]);if(o.hat){add(cyl,mat(o.hat),0,.44,0,.68,.2,.68,h);add(cyl,mat(o.hat),0,.43,.08,.92,.05,.92,h)}else{add(ubox,hr,0,.5,-.03,.62,.16,.62,h);add(ubox,hr,0,.3,-.25,.62,.4,.16,h);if(o.long){add(ubox,hr,-.3,.15,-.05,.12,.6,.4,h);add(ubox,hr,.3,.15,-.05,.12,.6,.4,h)}}
 if(o.glass){const gm=mat('#101018');[-.13,.13].forEach(x=>add(ubox,gm,x,.3,.34,.21,.15,.04,h));add(ubox,gm,0,.32,.34,.1,.03,.04,h)}
 r.head=h;r.body=b;r.t=R()*9;r.mood='smile';r.set=k=>{if(r.mood!==k){r.mood=k;r.f.material=face(k)}};
 r.anim=(dt,sp,air,up)=>{r.t+=dt*(sp>.3?sp*1.9:2);const a=sp>.3?Math.sin(r.t)*.75:0,k=Math.min(1,dt*14),to=(q,v)=>q.rotation.x+=(v-q.rotation.x)*k;to(r.L,air?.5:a);to(r.Rr,air?-.4:-a);to(r.A,up?-2.9+Math.sin(r.t*4)*.2:air?-2.4:-a);to(r.B,up?-2.9-Math.sin(r.t*4)*.2:air?-2.4:a);b.position.y=sp>.3?Math.abs(Math.cos(r.t))*.05:Math.sin(r.t)*.012;h.rotation.z=up?Math.sin(r.t*4)*.12:0};return r}

/* ===== מצב ===== */
const G={ci:0,id:'grow',mode:'title',t:0,mis:0,goal:'',near:null,fz:0};
let scene,solids=[],npcs=[],things=[],houses=[],pl,rule,sun,arrow,conf,cars=[],yaw=0,pit=.42,T=0,worldM,mov=V();
const P={x:0,y:0,z:8,vy:0,vx:0,vz:0,h:0,on:true,s:1,sp:0},inp={x:0,y:0,j:0},K={};
const toast=(s,ms=2200)=>{const e=$('toast');e.textContent=s;e.className='on';clearTimeout(toast.t);toast.t=setTimeout(()=>e.className='',ms)};
const solid=(x,z,w,d,h,o)=>{const s={x,z,w:w/2,d:d/2,h,b:0,...o};solids.push(s);return s};

function house(b,c,r,x,z,wall,roof,face_){const W=8,D=8,H=c.roof==='flat'?4.6+(r()*3|0)*1.5:5.2;
 b.box(x,0,z,W,H,D,wall);b.box(x,0,z,W+.3,.4,D+.3,'#8a8378');
 if(c.roof==='gable'){const q=Math.abs(face_[0])?PI/2:0;b.add(tri,x,H,z,roof,q,W+1.4,3,D+1.2);b.add(tri,x,H-.02,z,wall,q,W,2.6,D+1.24)}else if(c.roof==='pyr')b.add(pyr,x,H,z,roof,0,W+1.4,3.4,D+1.4);else{b.box(x,H,z,W+.6,.35,D+.6,roof)}
 // דלת וחלונות בצד הפונה למרכז
 const put=(u,y,w,h,col,off=.04)=>{const [fx,fz]=face_,ox=fx*(W/2+off),oz=fz*(D/2+off);b.box(x+ox+(fz?u:0),y,z+oz+(fx?u:0),fz?w:.14,h,fz?.14:w,col)};
 const gl=c.night?'#ffe58a':'#bfe6ff',dr=['#2f8f8a','#c4412f','#3f63b5','#8a5a2c'][r()*4|0];put(0,0,1.7,2.6,'#ffffff');put(0,0,1.4,2.45,dr,.09);put(.45,1.15,.16,.16,'#ffd95a',.18);
 [-2.6,2.6].forEach(u=>{put(u,1.3,1.6,1.6,'#ffffff');put(u,1.45,1.3,1.3,gl,.09);put(u,1.05,1.8,.25,'#8a5a2c',.2);[-.5,0,.5].forEach((q,i)=>put(u+q,1.28,.25,.25,['#ff5f8f','#ffd24a','#ff8a3c'][i],.24))});
 if(H>5)[-2.4,0,2.4].forEach(u=>{put(u,3.4,1.3,1.3,'#ffffff');put(u,3.5,1.05,1.1,gl,.09)});
 return solid(x,z,W,D,H+(c.roof==='flat'?.35:0),{house:1,f:face_})}
/* הר משולשים: סלע למטה, פסגה בהירה למעלה */
function mount(b,r,x,z,rad,h,rock,cap){const n=9,lv=[[1,0],[.72,.26],[.44,.55],[.2,.8]].map(([k,y],i)=>Array.from({length:n},(_,j)=>{const a=(j+(i%2)*.5+(r()-.5)*.45)/n*2*PI,q=rad*k*(.8+r()*.4);return[x+Math.cos(a)*q,i?h*(y+(r()-.5)*.13):-1,z+Math.sin(a)*q]})),top=[x+(r()-.5)*rad*.12,h,z+(r()-.5)*rad*.12],A=new THREE.Color(rock),C=new THREE.Color(cap);
 const f=(p,q,w)=>{let u=V(q[0]-p[0],q[1]-p[1],q[2]-p[2]).cross(V(w[0]-p[0],w[1]-p[1],w[2]-p[2])).normalize();const my=(p[1]+q[1]+w[1])/3,ox=(p[0]+q[0]+w[0])/3-x,oz=(p[2]+q[2]+w[2])/3-z;if(u.x*ox+u.z*oz+u.y*rad*.2<0){[q,w]=[w,q];u.negate()}const k=my>h*(.6+r()*.1)?C.clone():A.clone().multiplyScalar(.82+r()*.3);[p,q,w].forEach(e=>{b.p.push(...e);b.n.push(u.x,u.y,u.z);b.c.push(Math.min(1,k.r),Math.min(1,k.g),Math.min(1,k.b))})};
 for(let i=0;i<3;i++)for(let j=0;j<n;j++){const a=lv[i][j],d=lv[i][(j+1)%n],e=lv[i+1][j],g=lv[i+1][(j+1)%n];f(a,d,e);f(d,g,e)}for(let j=0;j<n;j++)f(lv[3][j],lv[3][(j+1)%n],top)}
const ROCK={grow:['#a8704a','#fff4d8'],names:['#8a4660','#ffd3b0'],angel:['#6f86a8','#ffffff'],float:['#9a86d8','#ffe3f4'],freeze:['#7d5a4c','#fff6e6'],paint:['#5b7fc0','#ffffff'],liars:['#c0507e','#ffe45a'],copy:['#4a3f9a','#ff9ac0'],lava:['#4a2430','#ff7a2a'],shadow:['#2a5566','#c9fff0'],loop:['#b98a9a','#fff6ea'],chaos:['#7a5bd0','#ffe45a'],nest:['#8f7a6a','#ffffff']};
function tree(b,c,r,x,z,k=1){if(c.tree==='mix')c={...c,tree:['box','round','pine','balloon'][r()*4|0]};const l=pick(c.leaf),s=(1+r()*.5)*k;solid(x,z,.8,.8,3);
 if(c.tree==='box'){b.box(x,0,z,.5*k,2*s,.5*k,'#6b4226');b.box(x,1.7*s,z,2.6*s,2.1*s,2.6*s,l);b.box(x+.5,3.3*s,z-.3,1.6*s,1.3*s,1.6*s,c.leaf[0])}
 else if(c.tree==='round'){b.box(x,0,z,.5*k,2.2*s,.5*k,'#6b4226');[[0,3,0,3],[1,2.6,.4,2],[-.9,2.7,-.3,2.1]].forEach(q=>b.add(ball,x+q[0]*s,q[1]*s,z+q[2]*s,l,0,q[3]*s,q[3]*s*.85,q[3]*s))}
 else if(c.tree==='pine'){b.box(x,0,z,.45,1.2,.45,'#5a3a22');[0,1,2].forEach(i=>b.add(cone,x,(.9+i*1.15)*s,z,l,i,(3-i*.75)*s,1.9*s,(3-i*.75)*s))}
 else{b.box(x,0,z,.08,3*s,.08,'#ffffff');b.add(ball,x,3.6*s,z,l,0,1.8*s,2.1*s,1.8*s)}}

function build(ci,thumb){const c={...CITIES[ci],...bOpt},r=rng((c.seed||ci)*577+41);r();if(scene)scene.traverse(o=>{if(o.isMesh&&o.geometry.attributes.color)o.geometry.dispose()});
 G.ci=ci;G.id=c.id;scene=new THREE.Scene();solids=[];npcs=[];things=[];houses=[];cars=[];arrow=null;
 const sc=document.createElement('canvas');sc.width=4;sc.height=256;const x=sc.getContext('2d'),gr=x.createLinearGradient(0,0,0,256);gr.addColorStop(.1,c.sky[0]);gr.addColorStop(.62,c.sky[1]);x.fillStyle=gr;x.fillRect(0,0,4,256);const bg=new THREE.CanvasTexture(sc);scene.background=bg;scene.fog=new THREE.Fog(c.sky[1],c.room?120:75,c.room?420:290);
 scene.add(new THREE.HemisphereLight(c.night?'#8f8fff':'#ffffff',c.night?'#3a2f70':'#b8a890',c.night?.75:.68));sun=new THREE.DirectionalLight(c.night?'#ffb0d0':'#fff1d0',c.night?.45:.55);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);const q=sun.shadow.camera;q.left=q.bottom=-26;q.right=q.top=26;q.far=90;sun.shadow.bias=-.0012;sun.shadow.normalBias=.03;scene.add(sun,sun.target);
 const b=new Bld(),road=c.night?'#1f1d3d':'#3b4350',kerb=c.path;
 b.box(0,-1,0,420,1,420,c.grass);b.box(0,0,0,43,.05,43,kerb);b.box(0,.02,0,38,.05,38,road);b.box(0,.06,0,23,.06,23,kerb);
 for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++)if((i+j)%2)b.box(i*2,.09,j*2,1.94,.05,1.94,new THREE.Color(kerb).multiplyScalar(.93));
 [[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,d])=>{const L=34,o=19+L/2;b.box(a*o,.01,d*o,a?L:9,.05,d?L:9,kerb);b.box(a*o,.03,d*o,a?L:5.4,.05,d?L:5.4,road);for(let i=0;i<6;i++)b.box(a*(24+i*5),.05,d*(24+i*5),a?2:.25,.05,d?2:.25,'#ffffff')});
 for(let i=-14;i<=14;i+=4)[-15.2,15.2].forEach(s=>{b.box(i,.04,s,1.8,.05,.22,'#ffffff');b.box(s,.04,i,.22,.05,1.8,'#ffffff')});
 const slots=[];[-1,1].forEach(a=>[-1,1].forEach(d=>slots.push([27*a,27*d,0,-d],[11*a,27*d,0,-d],[27*a,11*d,-a,0],[11*a,41*d,-a,0],[41*a,11*d,0,-d],[27*a,41*d,0,-d],[41*a,27*d,-a,0])));
 slots.forEach(([X,Z,fx0,fz0],i)=>{const sep=c.sep||c.gray||c.id==='liars',bb=sep?new Bld():b;let w=c.walls[(r()*c.walls.length)|0],rf=c.roofs[(r()*c.roofs.length)|0];
  const LC={0:'#e23b3b',2:'#2f6fe0',7:'#f2c230',8:'#2f9e4f',14:'#8a4fd0',22:'#ff8a2a'};if(c.id==='liars'&&LC[i])w=LC[i];if((c.id==='nest'||c.red)&&i===1)w='#e23b3b';
  const s=house(bb,c.mix?{...c,roof:['gable','pyr','flat'][r()*3|0]}:c,r,X,Z,w,rf,[fx0,fz0]);s.i=i;s.col=w;s.dx=X+fx0*5.2;s.dz=Z+fz0*5.2;houses.push(s);if(sep){s.m=bb.mesh(c.gray);scene.add(s.m)}
  if(c.fence&&i%2){for(let u=-4;u<=4;u+=1)if(Math.abs(u)>1)b.box(X+(fz0?u:fx0*6),0,Z+(fx0?u:fz0*6),.3,1.1,.3,'#ffffff')}});
 [[19.7,5],[19.7,-5],[-19.7,5],[-19.7,-5],[5.6,24],[-5.6,24],[5.6,-24],[-5.6,-24],[19,34],[-19,34],[19,-34],[-19,-34],[34,19],[-34,19],[34,-19],[-34,-19],[34,35],[-34,35],[34,-35],[-34,-35],[19.4,19.4],[-19.4,19.4],[19.4,-19.4],[-19.4,-19.4]].forEach(([X,Z])=>tree(b,c,r,X+r()*.6,Z+r()*.6));
 for(let i=0;i<46;i++){const a=i/46*2*PI,d=56+r()*8;tree(b,c,r,Math.cos(a)*d,Math.sin(a)*d,1.6)}
 // שלוש שורות הרים מסביב לעיר
 const [rk,cp]=ROCK[c.id],hz=(k,t)=>new THREE.Color(k).lerp(new THREE.Color(c.sky[1]),t);if(c.room)giantRoom(b);else [[17,82,15,18,13,0],[15,108,22,34,18,.18],[13,142,32,56,24,.38]].forEach(([n,d0,rad,h,dh,t],q)=>{for(let i=0;i<n;i++){const a=(i+r()*.5+q*.4)/n*2*PI,d=d0+r()*9;mount(b,r,Math.cos(a)*d,Math.sin(a)*d,rad*(.85+r()*.4),h+r()*dh,hz(rk,t),hz(cp,t*.6))}});
 [[10,10],[-10,10],[10,-10],[-10,-10]].forEach(([X,Z])=>{b.box(X,0,Z,.2,3.6,.2,'#2b2b38');b.box(X,3.6,Z,.6,.6,.6,c.night?'#fff0a0':'#fff7d8');b.box(X*.72,.45,Z,2.4,.15,.8,'#a8683c');b.box(X*.72,0,Z,2,.45,.5,'#5a3a22');solid(X,Z,.4,.4,3);solid(X*.72,Z,2.4,.8,.6)});
 mono(b,c);worldM=b.mesh(c.gray);scene.add(worldM);
 // שמש ועננים
 const s=new THREE.Mesh(new THREE.CircleGeometry(16,32),new THREE.MeshBasicMaterial({color:c.night?'#f4efff':c.gray?'#f2f2f2':'#ffe45a',fog:false}));s.position.set(-95,118,-215);s.lookAt(0,0,0);if(!c.room)scene.add(s);
 const cm=new THREE.MeshBasicMaterial({color:c.night?'#6a4a8a':'#ffffff',fog:false});if(!c.room)for(let i=0;i<9;i++){const g=new THREE.Group(),a=i/9*2*PI;[[0,0,9,3],[4,.8,6,3.4],[-4,.3,6,2.4]].forEach(q=>{const m=new THREE.Mesh(ball,cm);m.position.set(q[0],q[1],0);m.scale.set(q[2],q[3],3);g.add(m)});g.position.set(Math.cos(a)*125,58+r()*34,Math.sin(a)*125);g.lookAt(0,g.position.y,0);scene.add(g)}
 // מכוניות
 if(!thumb)for(let i=0;i<3;i++){const k=new Bld(),w=c.gray?'#9a9a9f':['#3f7bff','#ffb52e','#e23b3b'][i];k.box(0,.35,0,1.9,.75,4,w).box(0,1.1,-.2,1.6,.7,2,'#cfeaff').box(0,1.75,-.2,1.7,.1,2.1,w);[[-.9,1.2],[.9,1.2],[-.9,-1.2],[.9,-1.2]].forEach(q=>k.box(q[0],0,q[1],.3,.75,.75,'#17171d'));[-.6,.6].forEach(u=>k.box(u,.65,2,.35,.25,.1,'#fff6c0'));const m=k.mesh();scene.add(m);cars.push({m,u:i*41,v:0,s:solid(0,0,2,4,1.6,{car:1})})}
 pl=person({shirt:HOOD[sv.hood],hood:HOOD[sv.hood],hair:'#3a2016'});scene.add(pl);Object.assign(P,{x:0,y:.1,z:7,vy:0,vx:0,vz:0,h:PI,on:true,s:1,sp:0});yaw=0;
 return c}
/* הסלון שמסביב לעיר הקטנה, כמו שרואים אותו מלמטה */
function giantRoom(b){const w='#f2c9a4';b.box(0,-.6,0,150,.5,150,'#e58a9a').box(0,-1.2,0,460,.8,460,'#b9804f');[[-190,0,4,380],[190,0,4,380],[0,190,380,4]].forEach(([x,z,W,D])=>b.box(x,-2,z,W,190,D,w));b.box(0,-2,-190,380,50,4,w).box(-130,48,-190,120,90,4,w).box(130,48,-190,120,90,4,w).box(0,138,-190,380,50,4,w).box(0,44,-187,150,5,8,'#ffffff').box(0,48,-187,4,90,4,'#ffffff').box(0,48,-196,140,90,2,'#ffe9a8');
 b.box(-140,4,30,52,24,130,'#3f8f9a').box(-164,4,30,18,62,130,'#3f8f9a').box(-138,28,0,40,9,50,'#ffffff').box(-138,28,60,40,9,50,'#ffe08a');b.box(150,60,-60,62,6,110,'#a8683c');[[124,-110],[176,-110],[124,-10],[176,-10]].forEach(([x,z])=>b.box(x,-1,z,7,61,7,'#6b4226'));b.box(150,-1,100,50,56,100,'#ffffff').box(150,55,100,54,5,104,'#8a8f9a');b.box(-140,-1,-130,5,96,5,'#3a3a48').add(cyl,-140,95,-130,'#ffe9a0',0,46,30,46);b.box(-60,-1,182,110,130,14,'#8a5a38');for(let i=0;i<3;i++)for(let j=0;j<8;j++)b.box(-106+j*13,8+i*40,174,9,30-(i+j)%3*4,8,['#e23b3b','#3f7bff','#ffc22e','#2fb35a','#a45bff'][(i*3+j)%5])}
/* אנדרטה שונה לכל עיר */
function mono(b,c){if(c.open)return;const w='#ffffff',g='#ffcf3a';b.add(cyl,0,.1,0,'#d8cfc0',0,4.4,.6,4.4);solid(0,0,3.2,3.2,.7);const o=.7;
 if(c.id==='grow'){b.box(0,o,0,.9,5.4,.9,'#6b4226').box(0,5.2,0,4.6,2.6,4.6,c.leaf[0]).box(0,7.4,0,3,1.6,3,c.leaf[1]);for(let i=0;i<9;i++)b.box(-1.9,o+i*.5,1.3,i%2?.5:.8,.08,.1,'#222');b.box(-1.9,o,1.2,1,4.6,.15,'#ffe08a');solid(0,0,1.4,1.4,6)}
 if(c.id==='names'){b.add(cyl,0,o,0,'#ffe3ec',0,3,.9,3).add(cyl,0,1.5,0,'#6fd3ff',0,2.6,.12,2.6);const h=new THREE.Shape();h.moveTo(0,-1.3);h.bezierCurveTo(-2.6,.4,-1.4,2,0,.75);h.bezierCurveTo(1.4,2,2.6,.4,0,-1.3);const k=new THREE.ExtrudeGeometry(h,{depth:.7,bevelEnabled:false});k.translate(0,0,-.35);b.box(0,1.5,0,.3,1,.3,'#ffe3ec').add(k,0,3.6,0,'#ff3f86');solid(0,0,3,3,4)}
 if(c.id==='angel'){b.box(0,o,0,1,1.6,.7,g).add(ball,0,2.9,0,g,0,1,1,1).box(-1.3,1.6,-.2,1.7,1.1,.15,w).box(1.3,1.6,-.2,1.7,1.1,.15,w).box(-1.9,2.3,-.2,1,.8,.15,w).box(1.9,2.3,-.2,1,.8,.15,w);const k=new THREE.TorusGeometry(.5,.08,6,18);k.rotateX(PI/2);b.add(k,0,3.7,0,'#fff2a0');solid(0,0,2,2,4)}
 if(c.id==='float'){b.box(0,o,0,.12,3,.12,w).box(0,3.2,0,1.6,1.1,1.6,'#a8683c').add(ball,0,7.6,0,'#ff5f8f',0,5,5.8,5).add(ball,0,7.6,0,'#ffe08a',.5,5.2,2,5.2);solid(0,0,1.6,1.6,4.3)}
 if(c.id==='freeze'){b.box(0,o,0,2.6,7,2.6,'#b7694a').add(pyr,0,7.7,0,'#33475b',0,3.4,2.6,3.4);[[0,1.33],[0,-1.33]].forEach(q=>{const k=new THREE.CylinderGeometry(1,1,.12,20);k.rotateX(PI/2);b.add(k,0,6,q[1],w);b.box(0,6,q[1]*1.06,.12,.75,.08,'#222').box(.25,5.95,q[1]*1.06,.6,.12,.08,'#222')});solid(0,0,2.6,2.6,9)}
 if(c.id==='paint'){b.add(cyl,0,o,0,'#c9ced6',0,2.6,2.6,2.6).add(cyl,0,3.2,0,'#ff5d5d',0,2.3,.12,2.3).box(1.25,1.4,.3,.3,1.9,.7,'#ff5d5d').box(-.4,3.3,0,.3,2,.3,'#a8683c');solid(0,0,2.6,2.6,3.3)}
 if(c.id==='liars'){b.box(0,o,0,.35,5,.35,'#6b4226');[['#e23b3b',4.6,.3],['#ffd24a',3.7,-.5],['#3f8fe0',2.8,1.1]].forEach(q=>b.box(.3,q[1],0,3,.65,.2,q[0],q[2]));solid(0,0,1,1,5)}
 if(c.id==='lava'){b.add(cone,0,o,0,'#4a2430',0,3,3.4,3).add(cyl,0,3.1,0,'#ff8a2a',0,1.1,.4,1.1).add(ball,.2,4,0,'#ffd24a',0,.6,.6,.6).add(ball,-.5,4.6,.2,'#ff5a1f',0,.4,.4,.4);solid(0,0,2.2,2.2,4)}
 if(c.id==='shadow'){b.box(0,o,0,.4,4.6,.4,'#16303f').box(0,5.2,0,1.3,1.5,1.3,'#fff3a0').box(0,6.7,0,1.7,.25,1.7,'#16303f');solid(0,0,1,1,5)}
 if(c.id==='loop'){const k=new THREE.TorusGeometry(1.5,.32,8,24);b.box(0,o,0,.6,1.4,.6,'#c25a72').add(k,0,3.6,0,'#ffcf3a').box(0,3.5,0,.18,1.2,.2,'#33203a').box(.35,3.5,0,.8,.18,.2,'#33203a');solid(0,0,3,1,5)}
 if(c.id==='chaos'){['#ff4f6e','#ffc22e','#3f8cff','#a45bff','#22c7a9'].forEach((q,i)=>b.box(0,o+i*1.05,0,1.7-i*.12,1,1.7-i*.12,q,i*.5));b.add(cone,0,o+5.25,0,'#ffe45a',0,1.2,1.4,1.2);solid(0,0,1.7,1.7,6)}
 if(MONO[c.id])MONO[c.id](b,o);
 if(c.id==='nest'){shoe(b,o);solid(.3,0,4.8,2.3,4)}
 if(c.id==='copy'){b.box(0,o,0,3.2,4.6,.4,g).box(0,o+.25,.05,2.7,4.1,.4,'#bfeaff').box(-.5,o+1,.08,.2,2.6,.4,'#ffffff',.0);solid(0,0,3.2,.8,5)}}

/* ===== תושבים ===== */
function addNpc(x,z,o={}){const n=person({shirt:pick(SH)[1],hair:pick(HAIR),long:R()<.4,skin:pick(['#f7c948','#f1b98a','#a8683c','#ffd9b0']),pants:pick(['#27406e','#33333d','#6b4a2f']),...o});n.position.set(x,.1,z);n.rotation.y=R()*6;scene.add(n);n.hx=x;n.hz=z;n.tx=x;n.tz=z;n.w=R()*4;n.up=0;n.o=o;const s=.86+R()*.2;n.scale.setScalar(o.sc||s);npcs.push(n);return n}
const SPOTS=[[7,-6],[-7,-6],[7,4],[-7,4],[20.8,10],[-20.8,-10],[10,20.8],[-10,-20.8],[20.8,-12],[-20.8,12],[-12,20.8],[12,-20.8]];
function walk(n,tx,tz,sp,dt){const dx=tx-n.position.x,dz=tz-n.position.z,d=Math.hypot(dx,dz);if(d<.15)return 0;const p={x:n.position.x+dx/d*sp*dt,z:n.position.z+dz/d*sp*dt,y:.1};const ox=p.x,oz=p.z;push(p,.4);n.position.x=p.x;n.position.z=p.z;turn(n,Math.atan2(dx,dz),dt);return Math.hypot(p.x-ox,p.z-oz)>.02?-1:sp}
const turn=(n,a,dt,k=8)=>{let d=(a-n.rotation.y)%(2*PI);if(d>PI)d-=2*PI;if(d<-PI)d+=2*PI;n.rotation.y+=d*Math.min(1,dt*k)};
const faceP=(n,dt)=>turn(n,Math.atan2(P.x-n.position.x,P.z-n.position.z),dt);
function wander(n,dt){if(n.up>0){n.up-=dt;n.anim(dt,0,0,1);if(n.up<=0)n.set('smile');return}const d=Math.hypot(P.x-n.position.x,P.z-n.position.z);if(d<3&&!n.o.blind){faceP(n,dt);n.anim(dt,0);return}
 n.w-=dt;if(n.w<0){n.w=3+R()*5;n.tx=n.hx+(R()-.5)*5;n.tz=n.hz+(R()-.5)*5}const s=walk(n,n.tx,n.tz,1.5,dt);if(s<0)n.w=0;n.anim(dt,Math.max(0,s))}
const nearest=(a,d)=>{let b=null;a.forEach(n=>{const p=n.position||n,q=Math.hypot(p.x-P.x,p.z-P.z);if(q<d){d=q;b=n}});return b};
function push(p,r){for(const s of solids){if(s.st||p.y>s.h-.35||p.y+1<s.b)continue;const dx=p.x-s.x,dz=p.z-s.z,ox=s.w+r-Math.abs(dx),oz=s.d+r-Math.abs(dz);if(ox>0&&oz>0){p.hit=s;if(ox<oz)p.x+=Math.sign(dx||1)*ox;else p.z+=Math.sign(dz||1)*oz}}}
/* בועות דיבור */
const bubs=[];function say(n,t,s=3){let b=bubs.find(q=>q.n===n);if(!b){b={n,e:document.createElement('div')};b.e.className='bub';$('bubs').append(b.e);bubs.push(b)}b.e.textContent=t;b.t=s}
function bubbles(dt){for(let i=bubs.length;i--;){const b=bubs[i];b.t-=dt;if(b.t<=0||!npcs.includes(b.n)){b.e.remove();bubs.splice(i,1);continue}const v=b.n.position.clone();v.y+=2.35*b.n.scale.y;v.project(cam);const off=v.z>1;b.e.hidden=off;b.e.style.transform=`translate(${cl((v.x+1)/2*innerWidth,80,innerWidth-80)}px,${cl((1-v.y)/2*innerHeight,90,innerHeight)}px) translate(-50%,-100%)`}}
/* חלקיקים */
const NP=90,cg=new THREE.InstancedMesh(ubox,new THREE.MeshBasicMaterial(),NP),pt=Array.from({length:NP},()=>({l:0,p:V(),v:V()}));cg.frustumCulled=false;for(let i=0;i<NP;i++)cg.setColorAt(i,new THREE.Color('#fff'));let pi=0;const mx=new THREE.Matrix4(),qq=new THREE.Quaternion();
function burst(x,y,z,n,cols,up=5,sz=.16){for(let i=0;i<n;i++){const p=pt[pi=(pi+1)%NP];p.l=1+R()*.6;p.s=sz*(.6+R()*.8);p.p.set(x,y,z);p.v.set((R()-.5)*7,up*(.5+R()),(R()-.5)*7);cg.setColorAt(pi,new THREE.Color(pick(cols)))}cg.instanceColor.needsUpdate=true}
function dust(dt){pt.forEach((p,i)=>{if(p.l>0){p.l-=dt;p.v.y-=9*dt;p.p.addScaledVector(p.v,dt)}const s=p.l>0?p.s*Math.min(1,p.l*2):0;mx.compose(p.p,qq.set(p.l,p.l*2,0,1).normalize(),V(s,s,s*.4));cg.setMatrixAt(i,mx)});cg.instanceMatrix.needsUpdate=true}
const CF=['#ff5f8f','#ffd24a','#4ad0c0','#5b8cff','#ffffff'];
const item=(x,y,z,geo,m,s=1)=>{const e=new THREE.Mesh(geo,m);e.position.set(x,y,z);e.scale.setScalar(s);e.castShadow=true;e.y0=y;scene.add(e);things.push(e);return e};
const drop=e=>{scene.remove(e);const i=things.indexOf(e);if(i>=0)things.splice(i,1)};
const bob=(e,i=0)=>{e.rotation.y=T*2+i;e.position.y=e.y0+Math.sin(T*2.5+i)*.18};
const grab=(e,r=1.5)=>Math.hypot(e.position.x-P.x,e.position.z-P.z)<r&&Math.abs(e.position.y-P.y-1)<1.9;
function tag(txt,col='#fff'){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.font='800 96px Rubik,Arial';x.textAlign='center';x.textBaseline='middle';x.lineWidth=18;x.strokeStyle='#1b1420';x.strokeText(txt,64,68);x.fillStyle=col;x.fillText(txt,64,68);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));s.scale.setScalar(1);return s}

/* ===== כלים לערים הקשות: לבבות, לבה, צללים, גשם עציצים ===== */
const RED=['#ff3b4f','#ff8a2a','#ffd24a'];
function hit(t){if(P.inv>T||G.mode!=='play')return 0;G.hp--;P.inv=T+2;fx([55,48,40],'sawtooth',.14);burst(P.x,P.y+1,P.z,18,['#ff3b6e','#ffffff'],6);if(t)toast(t,1500);if(G.hp<=0)fail();return 1}
function fail(){G.mode='fail';G.mis++;pl.set('sad');$('big').textContent='';ui();fx([52,48,45,40],'triangle',.25);setTimeout(()=>{if(G.mode!=='fail')return;$('dlg').innerHTML=`<h2>${CITIES[G.ci].n} ניצחה הפעם</h2><p>הגעתם עד: ${rule.goal()}</p>`;[['לנסות שוב מיד',()=>{enter(G.ci,G.cp);G.t=0;play()}],['לכל הערים',title]].forEach(([n,f])=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{$('ask').hidden=true;leave();f()};$('dlg').append(b)});$('ask').hidden=false},1100)}
const noCars=()=>{cars.forEach(c=>{scene.remove(c.m);solids.splice(solids.indexOf(c.s),1)});cars=[]};
const freeAt=(x,z,m)=>!solids.some(s=>Math.abs(x-s.x)<s.w+m&&Math.abs(z-s.z)<s.d+m);
function spot(min=12,max=34){for(let i=0;i<200;i++){const a=R()*2*PI,d=4+R()*(max-4),x=Math.cos(a)*d,z=Math.sin(a)*d;if(freeAt(x,z,1)&&Math.hypot(x-P.x,z-P.z)>min)return[x,z]}return[0,P.z>0?-9:9]}
/* קוביות לטיפוס. מחזיר את הנקודות שעליהן אפשר לעמוד */
function blocks(){const b=new Bld(),top=[],col=['#c9a27a','#b5835f','#d8b98c','#8f7fa8'];for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){const x=i*5.4+(R()-.5)*1.2,z=j*5.4+(R()-.5)*1.2;if(Math.hypot(x,z)<4.6||Math.hypot(x,z-7)<2.8||!freeAt(x,z,1.6))continue;const c=pick(col),tall=R()<.3&&freeAt(x+2.4,z,1.5);b.box(x,0,z,2.4,1.1,2.4,c).box(x,1.02,z,2.5,.12,2.5,'#fff3dc');solid(x,z,2.4,2.4,1.14);if(tall){b.box(x+2.4,0,z,2.4,2.2,2.4,pick(col)).box(x+2.4,2.12,z,2.5,.12,2.5,'#fff3dc');solid(x+2.4,z,2.4,2.4,2.24)}top.push(tall?[x+2.4,2.24,z]:[x,1.14,z])}scene.add(b.mesh());return mix(top)}
const lavaT=()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#ff5a1f';x.fillRect(0,0,256,256);for(let i=0;i<70;i++){x.fillStyle=['#ffb52e','#ff7a22','#d9301a','#ffe06a'][i%4];x.globalAlpha=.75;x.beginPath();x.ellipse(R()*256,R()*256,6+R()*22,4+R()*12,R()*3,0,7);x.fill()}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(16,16);return t};
function mkLava(){const t=lavaT(),m=new THREE.Mesh(new THREE.PlaneGeometry(150,150),new THREE.MeshBasicMaterial({map:t}));m.rotation.x=-PI/2;m.position.y=-1;scene.add(m);return(dt,on)=>{t.offset.x+=dt*.02;t.offset.y+=dt*.013;m.position.y+=((on?.52:-1)-m.position.y)*Math.min(1,dt*(on?5:3));m.visible=m.position.y>-.6;if(on&&m.position.y>.25&&P.y<.4){hit('חם! לקפוץ למקום גבוה');P.vy=9.5;P.y=.45;P.on=false;burst(P.x,.6,P.z,8,RED,6)}}}
function mkShadows(){let H=[],L=[],pause=2;return{n:()=>L.length,add(){const g=person({shirt:'#140b28',skin:'#1d1038',pants:'#0d0718',hair:'#090412'});g.f.visible=false;[-.12,.12].forEach(x=>{const e=new THREE.Mesh(ubox,glow('#ff3fa4'));e.position.set(x,.3,.31);e.scale.set(.09,.15,.05);g.head.add(e)});g.visible=false;scene.add(g);L.push({g,d:1.6+L.length*.9})},clear(){L.forEach(o=>scene.remove(o.g));L=[];H=[];pause=1.2},
 tick(dt){H.push([T,P.x,P.y,P.z,P.h,P.sp,P.on]);while(H.length>2&&T-H[0][0]>9)H.shift();if(pause>0){pause-=dt;if(pause<=0)H=[];L.forEach(o=>o.g.visible=false);return}
  for(const o of L){const w=T-o.d;let i=H.length-1;while(i>0&&H[i][0]>w)i--;const h=H[i];if(h[0]>w){o.g.visible=false;continue}o.g.visible=true;o.g.scale.setScalar(P.s);o.g.position.set(h[1],h[2],h[3]);o.g.rotation.y=h[4];o.g.anim(dt,h[5],!h[6]);if(R()<dt*5)burst(h[1],h[2]+1,h[3],1,['#3a1f6b','#140b28'],2,.2);if(Math.hypot(h[1]-P.x,h[3]-P.z)<.75&&Math.abs(h[2]-P.y)<1.4&&hit('הצל תפס אתכם!')){H=[];pause=1.8;break}}}}}
function mkRain(){const L=[];let w=.6;const g=new Bld().add(cyl,0,0,0,'#c4623a',0,1.2,1,1.2).add(ball,0,1.4,0,'#2f9e4f',0,1.4,1.3,1.4).add(ball,.2,2,.2,'#ff5f8f',0,.5,.5,.5).mesh().geometry,rm=new THREE.MeshBasicMaterial({color:'#ff2f3f',side:2,transparent:true,opacity:.8}),rg=new THREE.RingGeometry(1.15,1.6,22);
 const kill=o=>scene.remove(o.m,o.r);return{clear(){L.forEach(kill);L.length=0},tick(dt,ev){if(ev&&(w-=dt)<0){w=ev;const m=new THREE.Mesh(g,vmat),r=new THREE.Mesh(rg,rm);m.castShadow=true;const aim=R()<.6;m.position.set(P.x+(aim?P.vx*1.1:(R()-.5)*12),20,P.z+(aim?P.vz*1.1:(R()-.5)*12));r.rotation.x=-PI/2;r.position.set(m.position.x,.75,m.position.z);scene.add(m,r);L.push({m,r,t:1.25})}
  for(let i=L.length;i--;){const o=L[i];o.t-=dt;o.m.position.y=.1+20*Math.max(0,o.t/1.25);o.m.rotation.y+=dt*3;o.r.scale.setScalar(.7+.3*Math.sin(T*14));if(o.t<=0){const p=o.m.position;burst(p.x,.6,p.z,9,['#c4623a','#2f9e4f','#ff5f8f'],5,.2);fx([44],'square',.07,.6);if(Math.hypot(p.x-P.x,p.z-P.z)<1.65&&P.y<2.6)hit('עציץ על הראש!');kill(o);L.splice(i,1)}}}}}
const gemG=new THREE.OctahedronGeometry(.5),crownG=(()=>{const b=new Bld().add(cyl,0,0,0,'#ffcf3a',0,1.1,.4,1.1);for(let i=0;i<6;i++){const a=i/6*2*PI;b.add(cone,Math.cos(a)*.45,.35,Math.sin(a)*.45,'#ffcf3a',0,.36,.6,.36).add(ball,Math.cos(a)*.45,1,Math.sin(a)*.45,'#ff4f6e',0,.18,.18,.18)}return b.mesh().geometry})();

/* ===== החוקים ===== */
const RULES={
 grow(){let cm=110,ji=mix([...JOKES.keys()]),k=0,open=0;const need=210,sz=()=>.62+(cm-110)/100;P.s=sz();SPOTS.slice(0,11).forEach(([x,z])=>addNpc(x,z).ok=0);
  const kite=item(0,5.6,2.9,pyr,mat('#e8416f'),1.1);kite.castShadow=true;
  const joke=n=>{open=1;const j=JOKES[ji[k++%ji.length]],o=mix([1,2,3]);ask(j[0],o.map(i=>[j[i],()=>{open=0;if(i===1){n.ok=1;let c=0;npcs.forEach(m=>{const d=m.position.distanceTo(n.position);if(m===n||(d<4&&!m.ok)){m.up=2.4;m.set('laugh');c++}});say(n,pick(['חחחחח!','די, נקרע לי הצד!','זה גאוני!']));cm+=10+(c>1?3:0);toast('+'+(c>1?13:10)+' ס״מ');fx([60,64,67,72,76]);burst(P.x,P.y+1.5,P.z,16,['#ffe45a','#fff']);if(cm>=need)toast('עכשיו תגיעו לעפיפון שעל העץ!',3000)}else{G.mis++;cm=Math.max(105,cm-5);n.set('sad');n.up=0;n.cool=T+9;say(n,pick(['לא הבנתי...','אה. טוב.','זאת הייתה בדיחה?']));toast('אף אחד לא צחק. ‎-5 ס״מ');fx([52,48],'sawtooth',.08)}}]))};
  return{tick(dt){P.s+=(sz()-P.s)*Math.min(1,dt*4);npcs.forEach(n=>{wander(n,dt);if(n.cool&&T>n.cool){n.cool=0;n.set('smile')}if(n.ok&&T>(n.re||(n.re=T+45))){n.ok=0;n.re=0}});kite.rotation.y=Math.sin(T)*.5;kite.rotation.z=.4;
    if(cm>=need&&Math.hypot(P.x,P.z)<4){drop(kite);return win()}},
   act(){const n=nearest(npcs.filter(n=>!n.ok&&!n.cool),2.8);return n&&!open?['לספר בדיחה',()=>joke(n)]:null},goal:()=>cm<need?`הגובה שלך: ${cm} ס״מ מתוך ${need}`:'לקחת את העפיפון מהעץ שבכיכר',target:()=>cm>=need?V(0,0,3):nearest(npcs.filter(n=>!n.ok&&!n.cool),99)}},
 names(){let left=6,cur;const combo=mix(SH.flatMap(s=>[0,1,2].map(a=>[s,a]))).slice(0,12);SPOTS.forEach(([x,z],i)=>{const [s,a]=combo[i],n=addNpc(x,z,{shirt:s[1],hat:a===1?'#5a3a22':0,glass:a===2});n.d='חולצה '+s[0]+[', בלי כובע ובלי משקפיים',' וכובע',' ומשקפיים'][a];n.sn=SURN[i%SURN.length];n.lv=0});
  const next=()=>cur=pick(npcs.filter(n=>!n.done));next();
  return{tick(dt){let f=0;npcs.forEach(n=>{if(n.lv>0){n.lv-=dt;f++;const d=Math.hypot(P.x-n.position.x,P.z-n.position.z),s=d>1.7?walk(n,P.x,P.z,5,dt):0;if(!s)faceP(n,dt);n.anim(dt,Math.max(0,s),0,d<2);if(R()<dt*3)burst(n.position.x,2.2,n.position.z,1,['#ff3f86','#ff9cc4'],3,.22);if(n.lv<=0){n.set('smile');n.hx=n.position.x;n.hz=n.position.z;say(n,'רגע, מה אני עושה פה?')}}else wander(n,dt)});P.slow=Math.max(.45,1-f*.18)},
   act(){const n=nearest(npcs.filter(n=>!n.done&&n.lv<=0),2.6);return n?['למסור את המכתב',()=>{if(n===cur){n.done=1;n.up=2;n.set('laugh');say(n,'תודה! ותודה שלחשתם.');left--;fx([67,72,76]);burst(n.position.x,1.8,n.position.z,14,CF);if(!left)return win();next()}else{G.mis++;n.lv=14;n.set('love');say(n,'אמרתם '+n.sn+'?! אני שלכם לנצח!',3.5);toast('אוי, השם נאמר בקול. נדבקו אליכם!');fx([76,79,83,88],'sine')}}]:null},
   goal:()=>`מכתבים שנשארו: ${left}. המכתב הבא: ${cur.d}`,target:()=>null,end(){P.slow=1}}},
 angel(){let f=0,cur=null,wait=2,tot=8;const w=mat('#ffffff'),W=[-1,1].map(s=>{const g=new THREE.Group();[[.45,.1,.9,.35],[.85,.35,.7,.3],[.4,-.2,.7,.28]].forEach(q=>{const m=new THREE.Mesh(ubox,w);m.position.set(q[0]*s,q[1],0);m.scale.set(q[2],q[3],.08);g.add(m)});g.position.set(0,1.15,-.28);pl.body.add(g);return g});const hal=new THREE.Mesh(new THREE.TorusGeometry(.27,.05,6,18),glow('#ffe45a'));hal.rotation.x=PI/2;hal.position.y=.85;pl.head.add(hal);P.fast=1.45;
  SPOTS.forEach(([x,z])=>addNpc(x,z,{blind:1}));
  const mkD=()=>{const k=pick(['פסנתר','עציץ','אבטיח']),b=new Bld();if(k==='פסנתר')b.box(0,0,0,2,1.2,.9,'#2a1a2e').box(0,.6,.6,1.9,.15,.5,'#ffffff').box(0,.76,.55,1.5,.05,.25,'#111');else if(k==='עציץ')b.add(cyl,0,0,0,'#c4623a',0,1,.8,1).add(ball,0,1.2,0,'#2f9e4f',0,1.2,1.1,1.2).add(ball,.2,1.7,.2,'#ff5f8f',0,.4,.4,.4);else b.add(ball,0,.6,0,'#2f8f3f',0,1.5,1.3,1.3).box(0,.1,0,.2,1.1,1.2,'#8fd05a');const m=b.mesh();scene.add(m);const n=pick(npcs.filter(n=>n.up<=0&&Math.hypot(n.position.x-P.x,n.position.z-P.z)>9))||npcs[0];const ring=new THREE.Mesh(new THREE.RingGeometry(1.2,1.6,24),new THREE.MeshBasicMaterial({color:'#ff2f3f',side:2,transparent:true,opacity:.85}));ring.rotation.x=-PI/2;scene.add(ring);const T0=9.5-f*.35;return{m,n,ring,t:T0,T0,k}};
  return{tick(dt){W.forEach((g,i)=>g.rotation.y=(i?1:-1)*(.35+Math.sin(T*(P.sp>1?14:5))*.35));if(!cur){if((wait-=dt)<0){cur=mkD();toast(cur.k+' נופל! מהר!');fx([84,79,84],'square',.1)}}
    npcs.forEach(n=>{if(cur&&cur.n===n){n.anim(dt,0);return}wander(n,dt)});
    if(cur){const n=cur.n.position;cur.t-=dt;cur.ring.position.set(n.x,.2,n.z);cur.ring.scale.setScalar(1+Math.sin(T*9)*.12);cur.m.position.set(n.x,2+18*Math.pow(cl(cur.t/cur.T0,0,1),.7),n.z);cur.m.rotation.y+=dt*2;
     const ok=Math.hypot(P.x-n.x,P.z-n.z)<2.4,end=()=>{scene.remove(cur.m,cur.ring);cur=null;wait=1.3};
     if(ok){f++;$('flash').className='on';setTimeout(()=>$('flash').className='',90);cur.n.up=2;cur.n.set('shock');say(cur.n,pick(['מה זה היה?!','ראיתם אור?','יש פה נוצה...']));burst(n.x,2.5,n.z,24,['#ffe45a','#fff6c0','#ffc23a'],6,.22);fx([72,76,79,84,88],'sine');end();if(f>=tot)win()}
     else if(cur.t<=0){G.mis++;f=Math.max(0,f-1);cur.n.up=2;cur.n.set('sad');say(cur.n,'איי! איפה המלאך שלי?');burst(n.x,1.5,n.z,18,['#8a8a8a','#ffffff']);fx([40,36],'square',.15);end()}}},
   act:()=>null,goal:()=>`נוצות זהב: ${f} מתוך ${tot}`+(cur?`. ${Math.ceil(cur.t)} שניות להציל`:''),target:()=>cur&&cur.n,end(){P.fast=1}}},
 float(){let got=0;P.g=5.2;P.jv=11;const S=[];const hs=houses.filter(h=>Math.abs(h.x)<30&&Math.abs(h.z)<30);mix(hs).slice(0,7).forEach(h=>S.push(item(h.x+(R()-.5)*3,h.h+1.2,h.z+(R()-.5)*3,starG,glow('#ffe23a'),1.5)));
  [[15,9,0],[-15,12,4],[2,15,-14],[-6,11,15],[12,17,13]].forEach(([x,y,z],i)=>{const b=new Bld();b.box(0,-.6,0,4,.6,4,'#8fe0b8').add(pyr,0,-.6,0,'#b98a5a',0,0,0,0).box(0,-1.3,0,2.6,.7,2.6,'#b98a5a').box(0,-1.9,0,1.3,.6,1.3,'#9a6f45');const m=b.mesh();m.position.set(x,y,z);scene.add(m);solid(x,z,4,4,y,{b:y-.6});S.push(item(x,y+1.2,z,starG,glow('#ffe23a'),1.5))});
  SPOTS.slice(0,8).forEach(([x,z])=>{const n=addNpc(x,z);n.fv=R()*5});const N=S.length;
  return{tick(dt){npcs.forEach((n,i)=>{n.position.y=.1+Math.max(0,Math.sin(T*.7+n.fv))*3.2;n.rotation.y+=dt*.4;n.anim(dt,0,n.position.y>.3)});S.forEach((s,i)=>{if(!s.parent)return;bob(s,i);if(grab(s,1.7)){drop(s);got++;fx([76,81,88],'sine');burst(s.position.x,s.position.y,s.position.z,14,['#ffe23a','#fff']);if(got>=N)win()}})},
   act:()=>null,goal:()=>`כוכבים: ${got} מתוך ${N}. להחזיק קפיצה כדי לרחף`,target:()=>nearest(S.filter(s=>s.parent),99),end(){P.g=0;P.jv=0}}},
 freeze(){let got=0,ph=0,t=6;G.fz=0;const S=[],g=(()=>{const k=new Bld();const o=new THREE.TorusGeometry(.42,.14,6,14);k.add(o,0,0,0,'#ffcf3a');for(let i=0;i<8;i++){const a=i/8*2*PI;k.box(Math.cos(a)*.62,Math.sin(a)*.62-.11,0,.22,.22,.22,'#e0a020')}return k.mesh().geometry})();
  mix([[24,0],[-24,3],[0,26],[2,-26],[15.2,15.2],[-15.2,-15.2],[-15.2,15.2],[15.2,-15.2],[35,2],[-35,-2],[0,36],[0,-36]]).slice(0,8).forEach(([x,z])=>S.push(item(x,1.3,z,g,vmat,1.2)));SPOTS.forEach(([x,z])=>addNpc(x,z));
  return{tick(dt){t-=dt;if(ph===0&&t<0){ph=1;t=1.1;G.fz=.1;$('big').textContent='הפעמון!';fx([84,84,84],'sine',.35)}else if(ph===1&&t<0){ph=2;t=2.6;G.fz=1;$('big').textContent='לא לזוז!';fx([60,48],'sine',.35)}else if(ph===2&&t<0){ph=0;t=4.5+R()*4;G.fz=0;$('big').textContent='';npcs.forEach(n=>n.set('smile'));fx([72,79])}
    if(ph===2){if(t<2.25&&(P.sp>.6||!P.on)){G.mis++;if(got){got--;const e=S.find(s=>!s.parent);if(e){scene.add(e);things.push(e)}}fx([50,45,40],'sawtooth',.12);toast('זזתם! חזרה לכיכר, וגלגל אחד אבד');Object.assign(P,{x:0,z:7,vx:0,vz:0,y:.1});npcs.forEach(n=>n.set('shock'));t=.1}return}
    npcs.forEach(n=>wander(n,dt));S.forEach((s,i)=>{if(!s.parent)return;bob(s,i);if(grab(s,1.8)){drop(s);got++;fx([67,71,74]);burst(s.position.x,1.5,s.position.z,12,['#ffcf3a','#fff']);if(got>=8)win()}})},
   act:()=>null,goal:()=>`גלגלי שיניים: ${got} מתוך 8`,target:()=>nearest(S.filter(s=>s.parent),99),end(){G.fz=0;$('big').textContent=''}}},
 paint(){let need=20,on=()=>houses.filter(h=>h.on).length;houses.forEach(h=>h.on=0);SPOTS.slice(0,9).forEach(([x,z])=>{const n=addNpc(x,z,{shirt:'#9a9a9f',skin:'#c9c9cc',hair:'#55555a',pants:'#6a6a70'});n.set('sad')});
  const cl0=new THREE.Group();[[0,0,3.4],[1.6,-.2,2.4],[-1.6,-.1,2.6],[.3,.6,2.4]].forEach(q=>{const m=new THREE.Mesh(ball,mat('#4a4a52'));m.position.set(q[0],q[1],0);m.scale.set(q[2],q[2]*.7,q[2]);m.castShadow=true;cl0.add(m)});const f=new THREE.Mesh(faceG,face('sly'));f.position.set(0,.1,1.75);f.scale.setScalar(3.4);cl0.add(f);cl0.position.set(40,9.5,40);scene.add(cl0);let tg=null,er=0,run=0;
  return{tick(dt){npcs.forEach(n=>wander(n,dt));if(P.hit&&P.hit.house&&!P.hit.on){const h=P.hit;h.on=1;paintM(h.m,1);fx([60+on()%12,67+on()%12,72+on()%12]);burst(P.x,P.y+1.6,P.z,20,[h.col,'#fff',pick(CF)],6,.22);const n=nearest(npcs,8);if(n)n.set('laugh');if(on()>=need){paintM(worldM,1);scene.background=new THREE.Color('#7fd0ff');scene.fog.color.set('#d9f2ff');return win()}}
    if(run>0){run-=dt;cl0.position.x+=Math.sign(cl0.position.x||1)*14*dt;cl0.position.z+=Math.sign(cl0.position.z||1)*14*dt;return}
    if(!tg||!tg.on){const a=houses.filter(h=>h.on);tg=a.length>2?pick(a):null;er=0}if(tg){const dx=tg.x-cl0.position.x,dz=tg.z-cl0.position.z,d=Math.hypot(dx,dz);if(d>1){cl0.position.x+=dx/d*5*dt;cl0.position.z+=dz/d*5*dt}else{er+=dt;if(R()<dt*12)burst(tg.x+(R()-.5)*7,9,tg.z+(R()-.5)*7,1,['#8a8a92'],-2);if(er>5){tg.on=0;paintM(tg.m,0);G.mis+=.34;fx([48,43],'sawtooth',.08);tg=null}}}
    cl0.lookAt(cam.position.x,cl0.position.y,cam.position.z);if(Math.hypot(P.x-cl0.position.x,P.z-cl0.position.z)<6.5){run=3;tg=null;toast('הענן ברח מהצבע!');fx([79,84])}},
   act:()=>null,goal:()=>`בתים צבועים: ${on()} מתוך ${need}`,target:()=>nearest(houses.filter(h=>!h.on),99)}},
 liars(){const N={0:'האדום',2:'הכחול',7:'הצהוב',8:'הירוק',14:'הסגול',22:'הכתום'},ids=Object.keys(N).map(Number),HS=ids.map(i=>houses[i]);let rd=0,tr,notes;const note=()=>$('notes').innerHTML=notes.length?'<b>מה שיקרו לך</b>'+notes.map(s=>`<div>${s}</div>`).join(''):'';
  SPOTS.slice(0,5).forEach(([x,z])=>addNpc(x,z).set('sly'));
  const go=()=>{tr=pick(ids);notes=[];note();const o=mix(ids.filter(i=>i!==tr)),L=mix(o.slice(0,3).map(i=>'האוצר בטוח בבית '+N[i]).concat('האוצר לא בבית '+mix([N[tr],N[o[3]]]).join(' ולא בבית '),rd?'האוצר לא בבית '+mix([N[tr],N[o[4]],N[o[0]]]).join(', '):'האוצר בטוח בבית '+N[o[4]]));npcs.forEach((n,i)=>{n.line=L[i];n.ex=0});HS.forEach(h=>h.op=0)};go();
  return{tick(dt){npcs.forEach(n=>wander(n,dt))},act(){const n=nearest(npcs,2.6);if(n)return['לשאול איפה האוצר',()=>{say(n,n.line+'.',4);if(!n.ex){n.ex=1;notes.push(n.line);note();fx([64,67])}}];const h=HS.find(h=>!h.op&&Math.hypot(h.dx-P.x,h.dz-P.z)<2.8);return h?['לפתוח את הדלת',()=>{if(h.i===tr){rd++;fx([60,64,67,72,79]);burst(h.dx,2,h.dz,40,['#ffd24a','#fff0a0','#ff8a2a'],7,.24);if(rd>=3)return win();toast('מצאתם! האוצר הבא כבר הוחבא');go()}else{h.op=1;G.mis++;fx([45,41],'sawtooth',.1);burst(h.dx,2,h.dz,24,['#7fe05a','#4fae3a'],6,.25);toast('ריק. רק סליים ירוק')}}]:null},
   goal:()=>`אוצרות: ${rd} מתוך 3. לזכור: הכול הפוך`,target:()=>nearest(npcs.filter(n=>!n.ex),99),end(){$('notes').innerHTML=''}}},
 copy(){let rd=0,bad,kind;const hist=[],LG=[.5,0,0,.3],C=[];for(let i=0;i<9;i++){const a=i/9*2*PI+PI/2+.35,n=addNpc(Math.cos(a)*7.6,Math.sin(a)*7.6,{shirt:HOOD[sv.hood],hood:HOOD[sv.hood],hair:'#3a2016',skin:'#f7c948',pants:'#27406e',long:0,sc:1});C.push(n)}P.x=0;P.z=3.4;
  const go=()=>{bad=pick(C.filter(n=>n!==bad));kind=rd;C.forEach(n=>n.set('smile'))};go();const T1=['אחד קופץ מאוחר מדי','אחד מסתכל לכיוון הלא נכון','אחד לא מזיז רגליים','אחד קופץ טיפה מאוחר'];
  return{tick(dt){hist.unshift({t:T,y:P.y,h:pl.rotation.y,s:P.sp,a:!P.on});if(hist.length>120)hist.pop();C.forEach(n=>{if(n.up>0){n.up-=dt;n.anim(dt,0,0,1);return}const w=n===bad,lag=.05+(w?LG[kind]:0),h=hist.find(q=>T-q.t>=lag)||hist[hist.length-1];n.position.y=Math.max(.1,h.y);n.rotation.y=h.h+(w&&kind===1?PI*.75:0);n.anim(dt,w&&kind===2?0:h.s,h.a)})},
   act(){const n=nearest(C,2.4);return n?['זה המתחזה!',()=>{if(n===bad){rd++;n.set('shock');say(n,'איך ידעתם?!');n.up=1.5;fx([67,72,76,79]);burst(n.position.x,2,n.position.z,24,CF);if(rd>=4)return win();setTimeout(go,900)}else{G.mis++;n.set('sad');say(n,'אני? אני העתק אמיתי!');fx([48,44],'sawtooth',.1)}}]:null},goal:()=>`מתחזים: ${rd} מתוך 4. רמז: ${T1[Math.min(rd,3)]}`,target:()=>null}},
 lava(){noCars();G.hp=3;const tp=blocks(),L=mkLava(),rain=mkRain();let got=0,ph=0,t=7;const tot=12,S=[];tp.slice(0,tot).forEach(([x,y,z])=>S.push(item(x,y+1.1,z,gemG,glow('#6ff2ff'),1.3)));tp.slice(tot,tot+7).forEach(([x,y,z])=>{const n=addNpc(x,z,{blind:1});n.position.y=y;n.set('shock')});
  return{tick(dt){t-=dt;const k=got/tot;if(ph===0&&t<0){ph=1;t=2.1-k*.6;$('big').textContent='לבה!';fx([72,78,72,78,72,78],'sawtooth',.13)}else if(ph===1&&t<0){ph=2;t=5+k*4;$('big').textContent=''}else if(ph===2&&t<0){ph=0;t=6.5-k*3.8;fx([67,72])}L(dt,ph===2);rain.tick(dt,got>=8?2.4-k:0);
    npcs.forEach(n=>{faceP(n,dt);n.anim(dt,0,0,ph>0)});S.forEach((e,i)=>{if(!e.parent)return;bob(e,i);if(grab(e,1.6)){drop(e);got++;fx([79,84,88],'sine');burst(e.position.x,e.position.y,e.position.z,14,['#6ff2ff','#fff']);if(got===6){G.hp++;toast('קיבלתם לב!')}if(got===8)toast('עכשיו גם נופלים עציצים!');if(got>=tot)win()}})},
   act:()=>null,goal:()=>`קריסטלים: ${got} מתוך ${tot}`+(ph===0?`. לבה בעוד ${Math.max(0,Math.ceil(t))}`:ph===2?'. להישאר למעלה!':'. לטפס!'),target:()=>nearest(S.filter(e=>e.parent),99)}},
 shadow(){G.hp=3;const S=mkShadows();S.add();let got=0,cur;const tot=18,next=()=>{const [x,z]=spot(13,34);cur=item(x,1.3,z,starG,glow('#fff3a0'),1.5)};next();SPOTS.slice(4).forEach(([x,z])=>addNpc(x,z).set('shock'));
  return{tick(dt){npcs.forEach(n=>wander(n,dt));S.tick(dt);bob(cur);if(grab(cur,1.6)){const p=cur.position;burst(p.x,p.y,p.z,16,['#fff3a0','#fff']);drop(cur);got++;fx([72,79,84],'sine');if(got>=tot)return win();if(got%3===0){S.add();toast('התעורר צל מספר '+S.n()+'!');fx([45,51,57],'sawtooth',.1)}next()}},act:()=>null,goal:()=>`אורות: ${got} מתוך ${tot}. צללים: ${S.n()}`,target:()=>cur}},
 loop(){const B=[['האדום','#ff3b4f',21,0],['הכחול','#3f8cff',-21,0],['הצהוב','#ffd024',0,21],['הירוק','#2fb35a',0,-21],['הסגול','#a45bff',-8,8]],LEN=[36,31];let rd=0,seq,at=0,t,clue,days=1;const note=()=>$('notes').innerHTML=clue.length?'<b>מה שזכרתם מאתמול</b>'+clue.map(q=>`<div>${q}</div>`).join(''):'';
  B.forEach(q=>{const b=new Bld().box(0,0,0,.3,3.4,.3,'#6b4226').box(1.5,0,0,.3,3.4,.3,'#6b4226').box(.75,3.3,0,2.2,.3,.5,'#6b4226').add(cone,.75,1.7,0,q[1],0,1.3,1.5,1.3).add(ball,.75,1.65,0,'#fff3c0',0,.35,.35,.35).add(cyl,.75,.06,0,q[1],0,3.4,.12,3.4);const m=b.mesh();m.position.set(q[2]-.75,0,q[3]);scene.add(m);q.m=m});
  [[8,-8],[-23,14],[23,-14],[8,8]].forEach(([x,z])=>addNpc(x,z));
  const deal=()=>{seq=mix([0,1,2,3,4]);clue=[];note();const o=mix([0,1,2,3]);npcs.forEach((n,i)=>{n.k=0;n.line=`הפעמון ${B[seq[o[i]]][0]} לפני ${B[seq[o[i]+1]][0]}`})};
  const day=w=>{t=LEN[rd];at=0;days++;Object.assign(P,{x:0,z:7,y:.1,vx:0,vz:0,vy:0});$('flash').className='on';setTimeout(()=>$('flash').className='',120);fx([72,67,64,60],'sine',.2);if(w)toast(w)};deal();t=LEN[0];
  const R0={get seq(){return seq},tick(dt){t-=dt;npcs.forEach(n=>{faceP(n,dt);n.anim(dt,0)});if(t<6&&Math.floor(t)!==Math.floor(t+dt))fx([84],'square',.06);if(t<=0)day('נגמר היום. בוקר חדש, אותו יום')},
   act(){const n=nearest(npcs,2.6);if(n)return['מה הסוד שלך?',()=>{say(n,n.line,4);if(!n.k){n.k=1;clue.push(n.line);note();fx([64,67])}}];const i=B.findIndex(q=>Math.hypot(q[2]-P.x,q[3]-P.z)<2.7);return i>=0&&!seq.slice(0,at).includes(i)?['לצלצל בפעמון '+B[i][0],()=>{if(seq[at]===i){at++;fx([[60,64,67,72,76][at-1],[72,76,79,84,88][at-1]],'sine',.3);burst(B[i][2],2.5,B[i][3],16,[B[i][1],'#fff']);if(at===5){if(++rd>=2)return win();toast('נכון! עכשיו סדר חדש, ויום קצר יותר',3000);deal();day()}}else{G.mis++;fx([44,40],'sawtooth',.14);day('לא הפעמון הנכון. חזרתם לבוקר')}}]:null},
   goal:()=>`סיבוב ${Math.min(rd+1,2)} מתוך 2. פעמונים: ${at} מתוך 5. היום נגמר בעוד ${Math.max(0,Math.ceil(t))}`,target:()=>nearest(npcs.filter(n=>!n.k),99),end(){$('notes').innerHTML=''}};return R0},
 chaos(){noCars();G.hp=4;const tp=blocks(),L=mkLava(),S=mkShadows(),rn=mkRain();let got=0,cur,bag=[],m='',t=3,wm=0,fz=0,ft=0,hs=0;const tot=18,NM={float:'מרחפים!',lava:'הרצפה לבה!',freeze:'הפעמון!',flip:'הכול הפוך!',shadow:'צללים!',rain:'עציצים!',tiny:'התכווצתם!'};
  const next=()=>{if(m==='lava'||R()<.35){const a=tp.filter(q=>Math.hypot(q[0]-P.x,q[2]-P.z)>9&&Math.hypot(q[0],q[2])<34),[x,y,z]=pick(a);cur=item(x,y+.7,z,crownG,vmat,1.1)}else{const [x,z]=spot(11,32);cur=item(x,.8,z,crownG,vmat,1.1)}};next();
  const off=()=>{P.g=P.jv=0;P.flip=0;G.fz=0;fz=0;hs=0;S.clear();$('big').textContent=''},set=()=>{off();if(!bag.length)bag=mix(Object.keys(NM).filter(k=>k!==m));m=bag.pop();t=got>11?10:12.5;wm=2;$('big').textContent=NM[m];fx([60,66,72,78],'square',.12)};
  tp.slice(0,6).forEach(([x,y,z])=>{const n=addNpc(x,z,{blind:1});n.position.y=y});
  return{get m(){return m},tick(dt){t-=dt;if(t<0)set();if(wm>0){wm-=dt;if(wm<=0){$('big').textContent='';if(m==='float'){P.g=5.2;P.jv=11}if(m==='flip')P.flip=1;if(m==='shadow'){S.add();S.add();if(got>8)S.add()}ft=.2}}const on=wm<=0;
    P.s+=((m==='tiny'&&on?.42:1)-P.s)*Math.min(1,dt*5);L(dt,m==='lava'&&on&&t>.8);if(m==='shadow'&&on)S.tick(dt);rn.tick(dt,m==='rain'&&on?(got>9?.5:.7):m==='tiny'&&on?1.3:0);
    if(m==='freeze'&&on){ft-=dt;if(fz===0&&ft<0){fz=1;ft=.85;$('big').textContent='עוד רגע...';fx([84,84],'sine',.3)}else if(fz===1&&ft<0){fz=2;ft=1.9;G.fz=1;$('big').textContent='לא לזוז!'}else if(fz===2){if(ft<1.55&&(P.sp>.6||!P.on))hit('זזתם!');if(ft<0){fz=0;ft=1.7;G.fz=0;$('big').textContent=''}}}
    npcs.forEach(n=>{faceP(n,dt);n.anim(dt,0,0,m==='lava')});bob(cur);if(grab(cur,1.6)){const p=cur.position;drop(cur);got++;fx([76,79,84,88],'sine');burst(p.x,p.y+.5,p.z,18,['#ffcf3a','#ff4f6e','#fff']);if(got>=tot)return win();if(got%6===0&&G.hp<4){G.hp++;toast('קיבלתם לב!')}next()}},
   act:()=>null,goal:()=>`כתרים: ${got} מתוך ${tot}. החוק: ${m?NM[m].replace('!',''):'רגע של שקט'}`,target:()=>cur,end(){P.g=P.jv=0;P.flip=0;G.fz=0;P.s=1}}}
};

/* ===== זרימה ===== */
function ask(t,o){G.mode='ask';inp.x=inp.y=0;$('dlg').innerHTML=`<h2>${t}</h2>`;o.forEach(([n,f])=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{$('ask').hidden=true;G.mode='play';ui();f()};$('dlg').append(b)});$('ask').hidden=false;ui()}
function ui(){const p=G.mode==='play';$('hud').hidden=!p&&G.mode!=='ask';$('pad').hidden=!p;$('home').hidden=G.mode!=='title';$('cap').hidden=G.mode!=='intro'}
let wi=0,wT=0,words=[];
function enter(i,cp){audio();G.cp=cp||0;G.end='';G.shake=0;G.near=null;bOpt={};build(i);G.mode='intro';G.mis=0;G.t=0;P.slow=P.fast=1;P.g=P.jv=0;P.flip=P.ice=P.run=P.lim=0;P.inv=0;G.hp=null;G.fz=0;scene.add(cg);rule=RULES[G.id]();if(arrow)scene.remove(arrow);arrow=new THREE.Mesh(cone,glow('#ffe23a'));arrow.scale.set(.6,1,.3);scene.add(arrow);words=CITIES[i].say.split(' ');wi=-1;wT=.4;$('cn').textContent=CITIES[i].n;$('w').textContent='';ui()}
function play(){G.mode='play';yaw=0;pit=.42;ui()}
function leave(){rule&&rule.end&&rule.end();rule=null;bubs.forEach(b=>b.t=0);$('big').textContent='';$('notes').innerHTML='';$('chap').className=''}
function win(){if(G.mode==='win')return;G.mode='win';const lim=LIM[G.ci],s=cl(3-(G.t>lim?1:0)-(G.mis>=3?1:0),1,3);sv.stars[G.id]=Math.max(sv.stars[G.id]||0,s);save();npcs.forEach(n=>{n.up=9;n.set('laugh')});pl.set('laugh');fx([60,64,67,72,76,79,84,88]);ui();
 const od=CATS.flatMap(q=>q.ids).map(d=>CITIES.findIndex(c=>c.id===d)),nx=od[(od.indexOf(G.ci)+1)%od.length],all=CITIES.every(c=>sv.stars[c.id]);setTimeout(()=>{if(G.mode!=='win')return;$('dlg').innerHTML=`<h2>${all?'פיצחתם את כל '+CITIES.length+' החוקים':'פיצחתם את החוק של '+CITIES[G.ci].n}</h2>${G.end?`<p class="tx">${G.end}</p>`:''}<p class="st">${star(s)}</p><p>${Math.round(G.t)} שניות, ${Math.round(G.mis)} טעויות. שלושה כוכבים: עד ${lim} שניות ופחות משלוש טעויות.</p>`;[['לעיר הבאה: '+CITIES[nx].n,()=>enter(nx)],['עוד פעם',()=>enter(G.ci)],['לכל הערים',title]].forEach(([n,f])=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{$('ask').hidden=true;leave();f()};$('dlg').append(b)});$('ask').hidden=false},2300)}
const star=n=>[1,2,3].map(i=>`<svg viewBox="0 0 24 24" class="${i<=n?'y':''}"><path d="M12 1.8l3 6.8 7.4.7-5.6 4.9 1.7 7.3L12 17.6l-6.5 3.9 1.7-7.3L1.6 9.3 9 8.6z"/></svg>`).join('');
const TH=[];function cards(){$('cards').innerHTML=CATS.map((q,k)=>{const L=q.ids.map(d=>CITIES.findIndex(c=>c.id===d)),w=L.reduce((a,i)=>a+(sv.stars[CITIES[i].id]||0),0);return`<section id="cat${k}" style="--c:${q.col}"><h2>${q.n}</h2><p>${q.d}<b>${w} מתוך ${L.length*3} כוכבים</b></p><div class="g${k>1?'':' story'}">${L.map(i=>{const c=CITIES[i];return`<button class="card" data-i="${i}">${TH[i]?`<img alt="" loading="lazy" width="360" height="240" src="${TH[i]}">`:''}<span class="st">${star(sv.stars[c.id]||0)}</span><strong>${c.n}</strong><small>${c.card}</small></button>`}).join('')}</div></section>`}).join('');$('nav').innerHTML=CATS.map((q,k)=>`<button data-k="${k}" style="background:${q.col}">${q.n}</button>`).join('')}
function title(){leave();TH.length=0;CITIES.forEach((c,i)=>TH[i]='thumbs/'+c.id+'.jpg');G.mode='title';build(0);scene.add(cg);cards();ui()}
function thumbs(i){if(i>=CITIES.length){window.SHOTS=[...TH];title();$('load').hidden=true;return}build(i,1);ren.setPixelRatio(1);ren.setSize(360,240,false);cam.aspect=1.5;cam.updateProjectionMatrix();cam.position.set(-13,8,21);cam.lookAt(0,3.2,0);sun.position.set(20,40,25);pl.position.set(-3,.1,9);pl.rotation.y=-.4;ren.render(scene,cam);try{TH[i]=cv.toDataURL('image/jpeg',.8)}catch(e){}$('load').textContent='בונה עיר '+(i+1)+' מתוך '+CITIES.length;setTimeout(()=>{if(i===CITIES.length-1){ren.setPixelRatio(Math.min(devicePixelRatio||1,1.75));size()}thumbs(i+1)},10)}
function size(){ren.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=innerWidth<innerHeight?66:55;cam.updateProjectionMatrix()}

/* ===== תנועה ===== */
function jump(){if(G.mode==='play'&&P.on){P.vy=P.jv||7.6;P.on=false;fx([64],'sine',.15,1.8)}}
function step(dt){const kx=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0),ky=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0);let ix=kx||inp.x,iy=ky||inp.y,m=Math.hypot(ix,iy);if(m>1){ix/=m;iy/=m;m=1}if(P.flip){ix=-ix;iy=-iy}if(P.run){yaw-=ix*dt*1.1;ix*=.35;iy=1;m=1}
 const sp=6.4*(P.slow||1)*(P.fast||1)*(.8+P.s*.25),s=Math.sin(yaw),c=Math.cos(yaw),wx=(ix*c-iy*s)*sp,wz=(-ix*s-iy*c)*sp,k=Math.min(1,dt*(P.ice||11));P.vx+=(wx-P.vx)*k;P.vz+=(wz-P.vz)*k;P.sp=Math.hypot(P.vx,P.vz);
 P.x+=P.vx*dt;P.z+=P.vz*dt;P.hit=null;const r=.45*Math.max(.8,P.s);push(P,r);const L=Math.hypot(P.x,P.z);const LM=P.lim||52;if(L>LM){P.x*=LM/L;P.z*=LM/L}
 const g=P.g||20;P.vy-=g*(P.g&&K.jump&&P.vy<0?.35:1)*dt;P.y+=P.vy*dt;let fl=.1;for(const q of solids)if(!q.car&&Math.abs(P.x-q.x)<q.w+.25&&Math.abs(P.z-q.z)<q.d+.25&&P.y>=q.h-.6&&P.vy<=0)fl=Math.max(fl,q.h);if(P.y<=fl&&P.vy<=0){P.y=fl;P.vy=0;P.on=true}else if(P.y>fl+.12)P.on=false;
 if(P.sp>.5)P.h=Math.atan2(P.vx,P.vz);if(m>.15&&!drag&&iy>-.5)yaw-=ix*dt*1.5;
 const near=rule&&G.mode==='play'?rule.act():null;G.near=near;const b=$('bA');b.hidden=!near;if(near&&b.textContent!==near[0])b.textContent=near[0]}
function carsMove(dt){cars.forEach(c=>{const L=124,u=((c.u%L)+L)%L,s=u/31|0,q=u%31-15.5,A=[[q,15.5,PI/2],[15.5,-q,PI],[-q,-15.5,-PI/2],[-15.5,q,0]][s],m=c.m,fx0=Math.sin(A[2]),fz=Math.cos(A[2]);
  const blk=[...npcs.map(n=>n.position),P].some(p=>{const dx=p.x-A[0],dz=p.z-A[1],f=dx*fx0+dz*fz;return f>-1&&f<6&&Math.abs(dx*fz-dz*fx0)<2})||G.fz;c.v+=((blk?0:6)-c.v)*Math.min(1,dt*(blk?9:2));c.u+=c.v*dt;m.position.set(A[0],.08,A[1]);turn(m,A[2],dt,10);c.s.x=A[0];c.s.z=A[1];c.s.w=Math.abs(fx0)>.5?2:1;c.s.d=Math.abs(fx0)>.5?1:2})}
function camera(dt){const m=G.mode;if(m==='title'||m==='intro'){const a=T*.12+(m==='intro'?.6:0),d=m==='intro'?24-Math.min(8,G.t*1.2):25;cam.position.set(Math.sin(a)*d,m==='intro'?9:10,Math.cos(a)*d);cam.lookAt(0,m==='title'?6:3,0);return}
 if(m==='win'){yaw+=dt*.7;pit+=(.25-pit)*dt*2}const D=(innerWidth<innerHeight?7.6:6.8)*Math.max(.85,P.s),ty=P.y+1.5*P.s,cp=Math.cos(pit),dx=Math.sin(yaw)*cp,dz=Math.cos(yaw)*cp,dy=Math.sin(pit);let d=D;for(let i=1.2;i<=D;i+=.4){const x=P.x+dx*i,y=ty+dy*i,z=P.z+dz*i;if(solids.some(s=>!s.car&&!s.st&&s.w>1.2&&Math.abs(x-s.x)<s.w+.3&&Math.abs(z-s.z)<s.d+.3&&y<s.h+(s.house?2:0)&&y>s.b)){d=Math.max(1.6,i-.5);break}}
 G.cd=G.cd?G.cd+(d-G.cd)*Math.min(1,dt*(d<G.cd?16:4)):d;cam.position.set(P.x+dx*G.cd,ty+dy*G.cd+.3+Math.max(0,3.6-G.cd)*1.1,P.z+dz*G.cd);cam.lookAt(P.x,ty+.35,P.z);if(G.shake>0){G.shake-=dt*.9;if(!RM){cam.position.y+=Math.sin(T*60)*G.shake*.3;cam.position.x+=Math.sin(T*47)*G.shake*.15}}}

let last=performance.now(),hudT=0;
function frame(n){requestAnimationFrame(frame);if(!scene||!$('load').hidden)return;const dt=Math.min(.045,(n-last)/1000);last=n;T+=dt;tick(dt);ren.render(scene,cam)}
function tick(dt){const m=G.mode;if(m==='intro'){G.t+=dt;wT-=dt;if(wT<0){if(++wi>=words.length){G.t=0;play()}else{const w=words[wi];$('w').textContent=w.replace(/[.,]$/,'');$('w').className='out';void $('w').offsetWidth;$('w').className='out pop';wT=.2+w.length*.035+(/[.]$/.test(w)?.5:/,$/.test(w)?.2:0);if(ac&&ac.state==='running')tn(70+wi%3*2,ac.currentTime,.05,'square',.03)}}}
 if(m==='play'){G.t+=dt;step(dt);if(rule&&G.mode==='play')rule.tick(dt)}else if(m!=='ask'){npcs.forEach(q=>q.anim(dt,0,0,m==='win'));if(m==='win'&&R()<dt*9)burst(P.x+(R()-.5)*8,6,P.z+(R()-.5)*8,3,CF,1,.22)}
 if(m!=='ask')carsMove(dt);if(pl){pl.visible=!(m==='play'&&P.inv>T&&(T*12|0)%2);pl.scale.setScalar(P.s);if(m==='title'){pl.position.set(-3,.1,8);pl.rotation.y=T*.12;pl.anim(dt,0,0,1)}else{pl.position.set(P.x,P.y,P.z);turn(pl,m==='win'?yaw:P.h,dt,12);pl.anim(dt,m==='play'?P.sp:0,!P.on,m==='win')}}
 const tg=m==='play'&&rule&&rule.target();if(arrow){arrow.visible=!!tg;if(tg){const p=tg.position||tg,dx=p.x-P.x,dz=p.z-P.z,y=P.y+2.5*P.s;arrow.position.set(P.x,y,P.z);arrow.rotation.set(0,0,0);arrow.rotation.order='YXZ';arrow.rotation.y=Math.atan2(dx,dz);arrow.rotation.x=PI/2-(tg.y0?cl(Math.atan2(tg.y0-P.y-1,Math.hypot(dx,dz)),-1.2,1.2):0);if(Math.hypot(dx,dz)<3&&!tg.y0)arrow.visible=false}}
 sun.position.set(P.x+16,38,P.z+20);sun.target.position.set(P.x,0,P.z);dust(dt);camera(dt);bubbles(dt);if((hudT-=dt)<0){hudT=.15;if(rule&&m==='play'){$('goal').textContent=rule.goal();$('time').textContent=Math.floor(G.t)+' שנ׳';if(G.hp!==G.hs){G.hs=G.hp;$('hp').innerHTML=G.hp==null?'':'<svg viewBox="0 0 24 24"><path d="M12 21C5 15.500 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7.500-10 13z"/></svg>'.repeat(Math.max(0,G.hp));$('hp').setAttribute('aria-label','לבבות: '+(G.hp??''))}}}}

/* ===== קלט ===== */
let drag=null,joy=null;const jb=$('joy'),kn=$('knob');
jb.onpointerdown=e=>{e.preventDefault();joy=e.pointerId;try{jb.setPointerCapture(joy)}catch(x){}mv(e)};const mv=e=>{if(e.pointerId!==joy)return;const r=jb.getBoundingClientRect(),q=r.width/2;let x=(e.clientX-r.left-q)/q*1.25,y=(e.clientY-r.top-q)/q*1.25,m=Math.hypot(x,y);if(m>1){x/=m;y/=m}inp.x=Math.abs(x)<.12?0:x;inp.y=Math.abs(y)<.12?0:-y;kn.style.transform=`translate(${x*34}px,${y*34}px)`};jb.onpointermove=mv;jb.onpointerup=jb.onpointercancel=e=>{if(e.pointerId===joy){joy=null;inp.x=inp.y=0;kn.style.transform=''}};
cv.onpointerdown=e=>{audio();if(G.mode!=='play')return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};try{cv.setPointerCapture(e.pointerId)}catch(x){}};cv.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;yaw-=(e.clientX-drag.x)*.0065;pit=cl(pit+(e.clientY-drag.y)*.004,-.05,1.15);drag.x=e.clientX;drag.y=e.clientY};cv.onpointerup=cv.onpointercancel=()=>drag=null;
$('bJ').onpointerdown=e=>{e.preventDefault();K.jump=1;jump()};$('bJ').onpointerup=$('bJ').onpointercancel=$('bJ').onpointerleave=()=>K.jump=0;const act=()=>{if(G.mode==='play'&&G.near){const f=G.near[1];G.near=null;f()}};$('bA').onclick=act;
addEventListener('keydown',e=>{if(G.mode!=='play')return;K[e.code]=1;if(e.code==='Space'){e.preventDefault();K.jump=1;if(!e.repeat)jump()}if((e.code==='KeyE'||e.code==='Enter')&&!e.repeat){e.preventDefault();act()}});addEventListener('keyup',e=>{K[e.code]=0;if(e.code==='Space')K.jump=0});addEventListener('blur',()=>{for(const k in K)K[k]=0});
$('back').onclick=()=>{ask('לצאת מהעיר?',[['להמשיך לשחק',()=>{}],['לכל הערים',title]])};
const mute=()=>{$('mu').textContent=sv.mute?'להפעיל צלילים':'להשתיק'};$('mu').onclick=()=>{sv.mute=sv.mute?0:1;audio();if(mg)mg.gain.value=sv.mute?0:.5;if(song)song.muted=!!sv.mute;save();mute()};mute();
songUi();idb(s=>s.get('song')).then(v=>{if(v&&!song)songSet(new Blob([v.b],{type:v.t}))});
$('nav').onclick=e=>{const k=e.target.dataset.k;if(k!=null)$('cat'+k).scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})};
$('cards').onclick=e=>{const b=e.target.closest('.card');if(b)enter(+b.dataset.i)};
$('sw').innerHTML=HOOD.map((c,i)=>`<button data-i="${i}" style="background:${c}" aria-label="צבע ${i+1}" class="${i===sv.hood?'on':''}"></button>`).join('');$('sw').onclick=e=>{const i=e.target.dataset.i;if(i==null)return;sv.hood=+i;save();[...$('sw').children].forEach((b,k)=>b.className=k===sv.hood?'on':'');build(0);scene.add(cg)};
addEventListener('resize',()=>{if($('load').hidden)size()});addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume();if(document.hidden){if(song)song.pause()}else if(ac)songPlay()});
addEventListener('DOMContentLoaded',()=>{if(!ren)return;if(location.hash==='#thumbs')thumbs(0);else{size();title();$('load').hidden=true}requestAnimationFrame(frame)});
