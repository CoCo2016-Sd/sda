/* לבוש העיר: אלפי פרטים קטנים שהקוד מפזר לפי כללים (Procedural Instancing).
   כל סוג פריט הוא InstancedMesh אחד עם חומר משותף, ובו רק העותקים שקרובים למצלמה.
   הכול נראה לעין ולא חוסם: אין כאן קולידרים, והפיזור לא נוגע במחולל המספרים של העיר */
import {THREE,rng,colliders as Col} from './core.js';
const H=(x,z)=>{const s=Math.sin(x*12.9898+z*78.233)*43758.5453;return s-Math.floor(s)},PI=Math.PI;
const Q={walls:[],blocks:[],bal:[]},occ=new Map(),ck=(x,z)=>Math.floor(x/4)+','+Math.floor(z/4);
export const note=(x,z)=>{const k=ck(x,z);(occ.get(k)||occ.set(k,[]).get(k)).push([x,z])};
const busy=(x,z,r)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const p of occ.get(ck(x+i*4,z+j*4))||[])if((p[0]-x)**2+(p[1]-z)**2<r*r)return true;return false};
export const wall=o=>Q.walls.push(o),block=(...a)=>Q.blocks.push(a),balcony=(...a)=>Q.bal.push(a);
let D=null,MT=null;const sets=[];
function defs(k){if(D)return;const{cyl,bx,vcol,strip,atlas}=k,r=rng(77),P=(g,c)=>vcol(g,c);MT=new THREE.MeshStandardMaterial({map:atlas,alphaTest:.45,side:THREE.DoubleSide,roughness:.85,vertexColors:true});
 /* צבע העותק נצבע רק על מה שמסומן (פרחים, דלתות, תריסים), והעלים מוארים אותו דבר משני הצדדים */MT.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aT;').replace('#include <color_vertex>','vColor=color;\n#ifdef USE_INSTANCING_COLOR\nvColor*=mix(vec3(1.),instanceColor,aT);\n#endif');s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;nonPerturbedNormal=normal;')};
 /* אשכול עלים או פרחים: כרטיסים קטנים בתוך תיבה */
 const tuft=(n,w,h,d,y,s,c,z=0)=>{const a=[];for(let i=0;i<n;i++){const X=(r()-.5)*w,Y=y+r()*h,Z=z+(r()-.5)*d,g=new THREE.PlaneGeometry(s*(.8+r()*.5),s*(.8+r()*.5)).rotateX((r()-.5)*1.6).rotateY((r()-.5)*2.6).translate(X,Y,Z),q=g.attributes.normal;for(let j=0;j<q.count;j++)q.setXYZ(j,X/w*.9,.7,.55);const v=new THREE.Color(c).multiplyScalar(.72+.5*(Y-y)/(h||1)*.8+r()*.12);a.push(P(g,v))}return a};
 const wood='#8a5f3c',iron='#2e3236',cr='#e6dcc8';
 D={/* ---- על הקיר: הגב בציר z=0 ---- */
 box:{p:[bx(1.3,.2,.26,0,0,.15,'#a5603c'),bx(1.34,.04,.3,0,.1,.15,'#b8714a')],l:tuft(9,1.2,.18,.24,.1,.42,'#dfe8c8',.16),f:tuft(8,1.2,.2,.26,.18,.3,'#ffffff',.18),R:95},
 ivy:{l:tuft(44,2.3,3.9,.16,.1,.95,'#d8e4c0',.14),f:tuft(26,2.5,2.2,.2,2.1,.75,'#ffffff',.2),R:170},
 vine:{l:tuft(34,1.7,5.6,.14,.1,.95,'#cfdcb4',.13),R:150},
 hang:{l:tuft(12,1.9,.55,.2,-.45,.5,'#dbe6c2',.1),f:tuft(9,1.9,.45,.24,-.3,.36,'#ffffff',.16),R:130},
 win:{p:[bx(1.3,1.5,.06,0,1.85,.03,'#22303a'),bx(1.5,.1,.16,0,1.05,.07,cr),bx(1.5,.1,.12,0,2.65,.06,cr),...[-.48,-.24,0,.24,.48].map(x=>bx(.025,1.5,.025,x,1.85,.12,iron)),bx(1.3,.025,.03,0,1.5,.12,iron),bx(1.3,.025,.03,0,2.2,.12,iron)],R:95},
 shut:{p:[bx(1.1,1.5,.06,0,1.85,.03,'#26343e'),...[-.83,.83].flatMap(x=>[bx(.56,1.56,.05,x,1.85,.05,'#ffffff'),...[0,1,2,3,4,5].map(i=>bx(.46,.05,.03,x,1.3+i*.22,.09,'#d8d8d8'))]),bx(1.3,.1,.16,0,1.05,.07,cr)],R:95},
 door:{p:[bx(1.3,2.5,.08,0,1.27,.04,'#ffffff'),bx(.5,.9,.04,-.29,1.75,.09,'#dcdcdc'),bx(.5,.9,.04,.29,1.75,.09,'#dcdcdc'),bx(.5,.8,.04,-.29,.68,.09,'#dcdcdc'),bx(.5,.8,.04,.29,.68,.09,'#dcdcdc'),bx(.05,.24,.07,.06,1.15,.12,'#c9a452'),bx(1.56,.16,.16,0,2.6,.08,cr),bx(.14,2.56,.14,-.72,1.28,.07,cr),bx(.14,2.56,.14,.72,1.28,.07,cr),bx(1.7,.1,.5,0,.05,.25,'#cfc6b4')],R:110},
 elec:{p:[bx(.9,1.3,.3,0,.75,.15,'#a9b2ac'),bx(.02,1.2,.02,0,.75,.31,'#6e7672'),bx(.16,.1,.02,.2,1.1,.31,'#e8c030'),bx(1,.08,.36,0,.06,.16,'#8d8a80')],R:70},
 post:{p:[bx(.62,.86,.015,0,1.7,.01,'#f2f0ea'),bx(.5,.36,.012,0,1.86,.02,'#ffffff'),bx(.5,.07,.012,0,1.58,.02,'#3a3a3e'),bx(.36,.05,.012,-.06,1.46,.02,'#77777c')],R:60},
 pipe:{p:[cyl(.05,.05,1,6,0,0,.09,'#d4cec0')],R:120},
 wash:{p:[bx(2.4,.02,.02,0,0,.5,'#ddd'),bx(.03,.03,.52,-1.2,0,.26,'#888'),bx(.03,.03,.52,1.2,0,.26,'#888'),...[['#e9e5da',.5,.62],['#7aa0c4',.34,.5],['#c8574a',.36,.46],['#f4f2ec',.28,.66],['#e2b64a',.3,.44]].map(([c,w,h],i)=>bx(w,h,.015,-.95+i*.47,-h/2,.5,c))],R:110},
 /* ---- על הגג ---- */
 dish:{p:[cyl(.03,.03,.7,5,0,0,0,'#888'),P(new THREE.SphereGeometry(.55,10,4,0,6.3,0,.72).rotateX(2.1).translate(0,1.1,-.25),'#e4e2dc'),bx(.02,.02,.5,0,.95,.2,'#777')],R:170},
 tank:{p:[cyl(.62,.62,1.35,12,0,.3,0,'#efece4'),cyl(.3,.2,.16,10,0,1.65,0,'#dcd8ce'),bx(1.3,.3,1.3,0,.15,0,'#8a8d90')],R:220},
 rac:{p:[bx(1.1,.95,.8,0,.55,0,'#dedfda'),P(new THREE.CylinderGeometry(.34,.34,.03,14).translate(0,1.04,0),'#3c4044'),bx(.9,.5,.02,0,.58,.41,'#9aa0a2')],R:190},
 ant:{p:[cyl(.03,.02,3.2,5,0,0,0,'#8a8f94'),bx(1.2,.03,.03,0,2.9,0,'#9aa0a4'),bx(.9,.03,.03,0,2.6,0,'#9aa0a4'),...[-.45,-.15,.15,.45].map(x=>bx(.025,.025,.6,x,2.9,0,'#9aa0a4'))],R:190},
 perg:{p:[...[[-1.7,-1.3],[1.7,-1.3],[-1.7,1.3],[1.7,1.3]].map(([a,b])=>bx(.12,2.4,.12,a,1.2,b,wood)),...[-1.5,-.9,-.3,.3,.9,1.5].map(x=>bx(.08,.1,3.2,x,2.45,0,wood)),bx(1.5,.42,.7,0,.24,-.7,'#e9e2d2')],l:tuft(26,3.4,.3,2.8,2.45,.95,'#d6e2b8'),f:tuft(10,3.4,.3,2.8,2.6,.6,'#ffffff'),R:220},
 rpot:{p:[cyl(.28,.36,.55,10,0,0,0,'#b0623c')],l:tuft(13,.9,.9,.9,.55,.7,'#dfe9c6'),R:170},
 /* ---- על המדרכה ---- */
 pot:{p:[cyl(.22,.31,.55,12,0,0,0,'#c9c2b4'),cyl(.27,.27,.02,10,0,.54,0,'#3a2c22')],l:tuft(14,.66,.75,.66,.55,.55,'#dfeacb'),R:85},
 fpot:{p:[cyl(.24,.34,.48,12,0,0,0,'#b0623c')],l:tuft(10,.7,.3,.7,.42,.44,'#dfeacb'),f:tuft(12,.72,.3,.72,.6,.34,'#ffffff'),R:85},
 plant:{p:[bx(2,.5,.72,0,.25,0,'#cfc8b9'),bx(2.06,.07,.78,0,.5,0,'#ddd7ca')],l:tuft(24,1.8,.5,.6,.5,.62,'#dbe7c4'),f:tuft(14,1.8,.4,.6,.75,.36,'#ffffff'),R:100},
 pit:{p:[P(new THREE.RingGeometry(.3,.62,4,1,PI/4).rotateX(-PI/2).translate(0,.012,0),'#3e2f24'),...[[1.02,.1,0,.48],[1.02,.1,0,-.48]].map(([w,d,x,z])=>bx(w,.08,d,x,.03,z,'#b9b1a2')),...[[.1,.9,.48,0],[.1,.9,-.48,0]].map(([w,d,x,z])=>bx(w,.08,d,x,.03,z,'#b9b1a2'))],l:tuft(7,.75,.12,.75,.04,.36,'#d9e4c0'),R:75},
 hedge:{l:[...tuft(34,2.5,.62,.5,.08,.72,'#c6d6a8')],f:tuft(7,2.4,.25,.5,.55,.3,'#ffffff'),R:110},
 hyd:{p:[cyl(.12,.12,.6,10,0,0,0,'#c0281f'),cyl(.16,.06,.14,10,0,.6,0,'#a81f18'),bx(.42,.13,.13,0,.42,0,'#c0281f'),cyl(.18,.18,.05,10,0,0,0,'#8f1a14')],R:60},
 mail:{p:[bx(.5,.95,.42,0,.85,0,'#cf2a22'),P(new THREE.CylinderGeometry(.21,.21,.5,12,1,false,0,PI).rotateZ(PI/2).rotateX(-PI/2).translate(0,1.32,0),'#cf2a22'),bx(.34,.03,.02,0,1.18,.22,'#1a1a1a'),bx(.3,.2,.01,0,.92,.215,'#f2efe8'),bx(.12,.4,.12,0,.2,0,'#333')],R:75},
 scoot:{p:[bx(.14,.05,.95,0,.16,0,'#26292c'),bx(.05,1,.05,0,.66,.48,'#2f9e68'),bx(.46,.04,.04,0,1.15,.46,'#222'),P(new THREE.TorusGeometry(.1,.035,5,10).rotateY(PI/2).translate(0,.13,-.45),'#111'),P(new THREE.TorusGeometry(.1,.035,5,10).rotateY(PI/2).translate(0,.13,.52),'#111')],R:60},
 afr:{p:[bx(.62,.95,.03,0,.5,.14,'#2b2622',0),bx(.52,.72,.02,0,.55,.165,'#f0ead8'),bx(.4,.06,.01,0,.78,.18,'#b0452e'),bx(.32,.04,.01,0,.62,.18,'#555'),bx(.36,.04,.01,0,.5,.18,'#555'),bx(.62,.95,.03,0,.5,-.14,'#2b2622')],R:60},
 sign:{p:[cyl(.035,.035,2.7,6,0,0,0,'#8d9397'),P(new THREE.CylinderGeometry(.3,.3,.03,18).rotateX(PI/2).translate(0,2.5,.05),'#1f5fb0'),P(new THREE.CylinderGeometry(.24,.24,.035,18).rotateX(PI/2).translate(0,2.5,.052),'#f2f2f0'),bx(.09,.3,.04,0,2.5,.06,'#1f5fb0')],R:80},
 /* ---- כיכרות ---- */
 bed:{p:[P(new THREE.CylinderGeometry(3,3.05,.1,28).translate(0,.05,0),'#cdc4b0'),P(new THREE.CylinderGeometry(2.78,2.78,.03,28).translate(0,.1,0),'#587a34')],l:[...tuft(60,4,.35,4,.1,.7,'#d6e3b6')],f:tuft(70,3.6,.25,3.6,.3,.4,'#ffffff'),R:170}};
 for(const k in D){const d=D[k],P=[];for(const[m,i]of[['l',0],['f',1],['p',2]])if(d[m]){const g=strip(...d[m]),u=g.attributes.uv,n=u.count,t=new Float32Array(n).fill(m=='f'||m=='p'&&!d.f?1:0);for(let j=0;j<n;j++)i==2?u.setXY(j,.85,.5):u.setX(j,(i+.01+u.getX(j)*.98)/3);P.push([g,t])}
  d.g=strip(...P.map(p=>p[0]));const t=new Float32Array(d.g.attributes.position.count);let o=0;for(const p of P){t.set(p[1],o);o+=p[1].length}d.g.setAttribute('aT',new THREE.BufferAttribute(t,1))}}
/* הפיזור עצמו. רץ אחרי שכל הבתים והקולידרים של העיר קיימים */
export function build(scene,k){const{PL,inBlock,floorAt,city,trees,lawn}=k;defs(k);const L=[],put=(t,x,y,z,ry=0,s=1,c=null,sy=s)=>L.push([t,x,y,z,ry,s,c,sy]);
 const doors=Object.values(PL),near=(x,z,d)=>doors.some(p=>(p.x-x)**2+(p.z-z)**2<d*d),pk=(q,a)=>a[q()*a.length|0];
 const FL={tlv:['#e0287e','#f06aa0','#ffffff','#f2a024','#a84cc8'],hai:['#d8307a','#ffffff','#f0c02a','#e0482e','#8a54d0'],jer:['#d82f6c','#e0482e','#ffffff','#c05ad0','#f2b030'],eil:['#e8287e','#ff6a3c','#ffffff','#f0a52a','#d04ac0'],pet:['#ff9a2a','#e0287e','#ffffff','#8a5ad0','#f2c024']}[city],DR={tlv:['#3f5d6b','#6b4a34','#8c8f90','#2f6f5a'],hai:['#2f5f86','#6b4a34','#4a6a50','#7c3030'],jer:['#2c6a8c','#2f7a62','#6b4630','#3a5f9a'],eil:['#1f8fa0','#d8683a','#f0ead8','#2f6f9a'],pet:['#3f6f5a','#8a4a2c','#5d7f95','#c8782a']}[city],SH={tlv:['#8fa39a','#c9b79a','#6d8a99'],hai:['#4a7f6a','#5a7fa0','#a08058'],jer:['#2f7a5c','#2c6a8c','#5a8a70'],eil:['#2fa0a8','#e8a060','#d06a7a'],pet:['#c8782a','#4a7f5a','#7a8f9c']}[city];
 /* ---- קירות ---- */
 for(const w of Q.walls){const{x0,z0,x1,z1,h,fl,shops,old,rd,front,roof=1}=w,W=x1-x0,Dp=z1-z0,q=rng((x0*31+z0*17|0)>>>0),y0=.16;
  for(let s=0;s<4;s++){const len=s<2?W:Dp,ry=[PI,0,-PI/2,PI/2][s],at=(t,o=.02)=>s==0?[x0+t,z0-o]:s==1?[x0+t,z1+o]:s==2?[x0-o,z0+t]:[x1+o,z0+t];
   /* קיר צמוד לשכן לא רואים, אז לא מקשטים */const m=at(len/2,3.2);if(Col.inside(m[0],1.5,m[1],.4))continue;const wp=(t,x,y,o,...a)=>{const p=at(x,o);put(t,p[0],y,p[1],ry,...a)};
   const e=rd?3:.9;
   if(!shops&&old)for(let t=e+1+q()*1.2;t<len-e-.8;t+=2.6+q()*1.6){const p=at(t,1);if(near(p[0],p[1],5))continue;const a=q();if(a<.17){wp('door',t,y0,.02,1,pk(q,DR));if(q()<.6&&!busy(...at(t+1.15,.4),.7))wp(q()<.5?'pot':'fpot',t+1.15,y0,.42,1,null)}else if(a<.4)wp('win',t,y0,.02);else if(a<.66)wp('shut',t,y0,.02,1,pk(q,SH));else if(a<.8)wp('ivy',t,y0,.03,.9+q()*.3,pk(q,FL));else if(a<.86)wp('elec',t,y0,.02);else if(a<.93){wp('post',t,y0,.02,1,pk(q,['#fff','#ffe9c0','#d8ecff','#ffd8d8']));wp('post',t+.7,y0+(q()-.5)*.2,.02,1,pk(q,['#fff','#ffe9c0','#d8ecff']))}else wp('vine',t,y0,.02,1,null,.8+q()*.4)}
   else if(!shops)/* קומת עמודים: גינה קטנה בצל */for(let t=2;t<len-2;t+=2.7){const p=at(t,-.9);if(q()<.72&&!near(p[0],p[1],5))wp('hedge',t,y0,-.95,.95,pk(q,FL))}
   else if(s==front)/* חזית חנות: עציצים, שלט רגליים */for(let t=e+.6;t<len-1;t+=3.1+q()*2.4){const p=at(t,1);if(near(p[0],p[1],5)||busy(p[0],p[1],1.2))continue;const a=q();a<.34?wp('pot',t,y0,.5):a<.6?wp('fpot',t,y0,.5,1,pk(q,FL)):a<.72&&wp('afr',t,y0,.75)}
   if(rd)continue;/* ---- מעל: אדניות, מטפסים, כביסה. מיושר לחלונות של המרקם ---- */
   const S0=[0,W,W+Dp,2*W+Dp][s],fw=s==0||s==3;const cells=[];const S=s==0||s==3?0:0;
   for(let c=Math.ceil(S0/3.2);(c+.5)*3.2<S0+len-.9;c++){const u=(c+.5)*3.2-S0;if(u<.9)continue;cells.push(s==0||s==1?(s==0?u:len-u):(s==3?u:len-u))}
   for(let f=0;f<fl;f++)for(const t of cells){const y=4.8+f*3.2+y0,a=q();if(y+2>h)continue;const b=q();if(a<(old?.24:.12)&&s!=front||a<.1)wp('box',t,y+.56,.02,1,pk(q,FL));else if(a>.94&&s!=front&&f)wp('wash',t,y+.45,.02,1,null)}
   if(q()<.5)wp('pipe',.45,y0,.02,1,null,h);if(q()<.5)wp('pipe',len-.45,y0,.02,1,null,h);if(old&&q()<.3)wp('vine',.8+q()*(len-2),y0,.03,1.15,null,1+q()*.5)}
  if(roof&&W>7&&Dp>7){const y=h+y0,o=()=>[x0+1.6+q()*(W-3.2),z0+1.6+q()*(Dp-3.2)],n=3+(q()*4|0);for(let i=0;i<n;i++){const[x,z]=o();if(x>x0+W*.35-1.2&&x<x0+W*.35+5.2&&z>z0+Dp*.35-1.2&&z<z0+Dp*.35+5.2)continue;const a=q();put(a<.28?'dish':a<.5?'tank':a<.72?'rac':a<.84?'ant':'rpot',x,y,z,a<.28?2.6+q():q()*6.3,1)}if(q()<.28)put('perg',x0+W*.72,y,z0+Dp*.2+1,0,1,pk(q,FL))}}
 for(const[s,R,y,cu]of Q.bal){const q=rng((R[0]*13+R[1]*7+y*3|0)>>>0),len=s<2?R[2]-R[0]:R[3]-R[1],ry=[PI,0,-PI/2,PI/2][s],i=cu?1.6:.4;for(let t=i+.9;t<len-i-.8;t+=2)if(q()<.42){const p=s==0?[R[0]+t,R[1]]:s==1?[R[0]+t,R[3]]:s==2?[R[0],R[1]+t]:[R[2],R[1]+t];put('hang',p[0],y+1.24,p[1],ry,1,pk(q,FL))}}
 /* ---- מדרכות: פס אחד ליד שפת הכביש, בין העצים והפנסים ---- */
 const free=(x,z,r)=>!busy(x,z,r)&&!near(x,z,8)&&!Col.inside(x,.9,z,r*.7);
 for(const[x0,z0,x1,z1]of Q.blocks){const q=rng((x0*5+z0*3|0)>>>0);for(let s=0;s<4;s++){const len=s<2?x1-x0:z1-z0;for(let t=7;t<len-7;t+=5+q()*5){const o=1.5,x=s==2?x0+o:s==3?x1-o:x0+t,z=s==0?z0+o:s==1?z1-o:z0+t,ry=[0,0,PI/2,PI/2][s],face=[PI,0,-PI/2,PI/2][s];if(!free(x,z,1.5))continue;const a=q();if(a<.4)put('plant',x,.16,z,ry,1,pk(q,FL));else if(a<.5)put('hyd',x,.16,z,face);else if(a<.57)put('mail',x,.16,z,face+PI);else if(a<.68)put('scoot',x,.16,z,ry+q()*.5);else if(a<.76)put('sign',x,.16,z,face+PI);else if(a<.86)put('fpot',x,.16,z,0,1.15,pk(q,FL));else continue;note(x,z)}}}
 for(const[x,y,z,s]of trees)if(y>.01&&y<.3&&!lawn(x,z))put('pit',x,y+.005,z,0,Math.min(1.25,s*1.15));
 /* ---- כיכרות ריקות: ערוגות עגולות. רק איפה שיש הרבה מקום פנוי ורחוק מכל דלת ומשימה ---- */
 for(const[x0,z0,x1,z1]of Q.blocks)for(let x=x0+13;x<x1-12;x+=15)for(let z=z0+13;z<z1-12;z+=15){if(near(x,z,15)||lawn(x,z)||busy(x,z,4)||H(x,z)<.2||Math.abs(floorAt(x,z,3)-.16)>.02)continue;let ok=!Col.inside(x,1,z,3.6);for(let a=0;a<8&&ok;a++)if(Col.inside(x+Math.cos(a*.785)*6,1,z+Math.sin(a*.785)*6,1.4)||!inBlock(x+Math.cos(a*.785)*6,z+Math.sin(a*.785)*6))ok=false;if(ok)put('bed',x,.16,z,H(z,x)*6,1,FL[H(x+1,z)*FL.length|0])}
 if(city=='hai')for(let z=-3664;z<-3110;z+=28)if(!near(26,z,14)&&!Col.inside(26,1,z,4)&&!busy(26,z,4))put('bed',26,.03,z,z,1,FL[Math.abs(z/28|0)%FL.length]);
 for(const q of Object.values(Q))q.length=0;occ.clear();
 /* ---- אריזה: סוג אחד = InstancedMesh אחד ---- */
 const o=new THREE.Object3D(),c=new THREE.Color(),T={};for(const[t,x,y,z,ry,s,col,sy]of L){const q=T[t]=T[t]||{t,n:0,cells:new Map(),near:-1},key=Math.floor(x/32)+','+Math.floor(z/32);let C=q.cells.get(key);if(!C)q.cells.set(key,C={x:(Math.floor(x/32)+.5)*32,z:(Math.floor(z/32)+.5)*32,m:[],c:[],on:false});o.position.set(x,y,z);o.rotation.y=ry;o.scale.set(s,sy,s);o.updateMatrix();C.m.push(...o.matrix.elements);c.set(col||'#fff');C.c.push(c.r,c.g,c.b);q.n++}
 const l=Object.values(T).map(q=>{const im=new THREE.InstancedMesh(D[q.t].g,MT,q.n);im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(q.n*3),3);im.count=0;im.visible=false;im.frustumCulled=false;im.castShadow=false;im.receiveShadow=true;scene.add(im);return{im,R:D[q.t].R,cells:[...q.cells.values()].map(C=>({...C,m:new Float32Array(C.m),c:new Float32Array(C.c)}))}});
 sets.push({scene,l,n:L.length});return L.length}
/* רק מה שקרוב מצויר. נקרא שלוש פעמים בשנייה, ומעדכן רק סוג שהשתנה */
export function cull(p,k){const f=Math.min(1.15,.45+k*.55);for(const s of sets){if(!s.scene.visible)continue;for(const{im,R,cells}of s.l){let ch=false;for(const C of cells){const v=Math.hypot(C.x-p.x,C.z-p.z)<R*f+14;if(v!=C.on){C.on=v;ch=true}}if(!ch)continue;let n=0;const M=im.instanceMatrix,K=im.instanceColor;for(const C of cells)if(C.on){M.array.set(C.m,n*16);K.array.set(C.c,n*3);n+=C.c.length/3}im.count=n;im.visible=n>0;for(const[a,w]of[[M,16],[K,3]]){a.clearUpdateRanges();a.addUpdateRange(0,n*w);a.needsUpdate=true}}}}
/* בהשתקפות בטלפון מוותרים על הפריטים הקטנים */
export function show(back,a){if(back){for(const i of a||[])i.visible=true;return}if(a)return null;const h=[];for(const s of sets)if(s.scene.visible)for(const q of s.l)if(q.im.visible){q.im.visible=false;h.push(q.im)}return h}
export const stat=()=>sets.map(s=>[s.n,s.l.reduce((a,q)=>a+q.im.count,0),s.l.filter(q=>q.im.visible).length,s.l.reduce((a,q)=>a+q.im.count*q.im.geometry.attributes.position.count/3e3,0)|0]);
