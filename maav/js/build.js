/* בונה גיאומטריה: אוסף משטחים לרשת אחת לכל בלוק */
import {THREE} from './core.js';
const col=new THREE.Color();const T=12.8;
export class Geo{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.l=[];this.i=[]}
 quad(a,b,c,d,n,uv,color,layer=0){const k=this.p.length/3;for(const v of[a,b,c,d])this.p.push(v[0],v[1],v[2]);const N=n.length==4?n:[n,n,n,n];for(const v of N)this.n.push(v[0],v[1],v[2]);for(const v of uv)this.u.push(v[0],v[1]);col.set(color);for(let q=0;q<4;q++){this.c.push(col.r,col.g,col.b);this.l.push(layer)}this.i.push(k,k+1,k+2,k,k+2,k+3)}
 /* מנסרה ממצולע. נקודות נגד כיוון השעון במבט מלמעלה (x ימינה, z למטה נחשב הפוך, לכן בודקים שטח) */
 prism(P,y0,y1,o={}){const{layer=0,color='#fff',top='#cfcabf',tl=10,smooth=false,u0=0,bottom=false,v0=0,us=1,cap=true,vs=1}=o;let A=0;const n=P.length;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1]}if(A<0)P=[...P].reverse();
  let u=u0;const nr=P.map((a,i)=>{const b=P[(i+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;return[dz/l,0,-dx/l]});
  for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-4)continue;const w=l/T*us;let na=nr[i],nb=na;if(smooth){const pr=nr[(i+n-1)%n],nx=nr[(i+1)%n],m=(p,q)=>{const d=p[0]*q[0]+p[2]*q[2];if(d<.55)return null;const v=[p[0]+q[0],0,p[2]+q[2]],h=Math.hypot(v[0],v[2]);return[v[0]/h,0,v[2]/h]};na=m(pr,nr[i])||nr[i];nb=m(nr[i],nx)||nr[i]}
   this.quad([b[0],y0,b[1]],[a[0],y0,a[1]],[a[0],y1,a[1]],[b[0],y1,b[1]],[nb,na,na,nb],[[u+w,v0],[u,v0],[u,v0+(y1-y0)/T*vs],[u+w,v0+(y1-y0)/T*vs]],color,layer);u+=w}
  if(cap)this.cap(P,y1,1,top,tl);if(bottom)this.cap(P,y0,-1,color,0);return this}
 cap(P,y,s,color,layer){const k=this.p.length/3;col.set(color);for(const a of P){this.p.push(a[0],y,a[1]);this.n.push(0,s,0);this.u.push(a[0]/T,a[1]/T);this.c.push(col.r,col.g,col.b);this.l.push(layer)}for(let i=1;i<P.length-1;i++)s>0?this.i.push(k,k+i+1,k+i):this.i.push(k,k+i,k+i+1)}
 box(x0,z0,x1,z1,y0,y1,o){return this.prism([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],y0,y1,o)}
 slab(x0,z0,x1,z1,y0,y1,color,o={}){return this.box(x0,z0,x1,z1,y0,y1,{color,top:color,tl:0,bottom:true,...o})}
 mesh(mat,cast=true){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('layer',new THREE.Float32BufferAttribute(this.l,1));g.setIndex(this.p.length/3>65535?new THREE.Uint32BufferAttribute(this.i,1):new THREE.Uint16BufferAttribute(this.i,1));g.computeBoundingSphere();const m=new THREE.Mesh(g,mat);m.castShadow=cast;m.receiveShadow=true;return m}}
export const circle=(x,z,r,n=32,a0=0,a1=Math.PI*2)=>{const P=[];const full=Math.abs(a1-a0-Math.PI*2)<1e-6;for(let i=0;i<(full?n:n+1);i++){const a=a0+(a1-a0)*i/n;P.push([x+Math.cos(a)*r,z+Math.sin(a)*r])}return P};
/* מלבן עם פינות מעוגלות: הסימן של הסגנון הבינלאומי */
export const rrect=(x0,z0,x1,z1,r,cs=[1,1,1,1],n=6)=>{const P=[];[[x1,z1,0],[x0,z1,1],[x0,z0,2],[x1,z0,3]].forEach(([x,z,q],i)=>{const sx=q==0||q==3?-1:1,sz=q<2?-1:1;if(!cs[i]){P.push([x,z]);return}const cx=x+sx*r,cz=z+sz*r;for(let k=0;k<=n;k++){const a=q*Math.PI/2+k/n*Math.PI/2;P.push([cx+Math.cos(a)*r,cz+Math.sin(a)*r])}});return P};
/* חומר הבניינים: מערך מרקמים, זכוכית מחזירה אור וחלונות שנדלקים בלילה.
   מקרוב החלונות שקועים בקיר, ומאחורי הזכוכית יש חדר אמיתי לעין: רצפה, קירות, מנורה, מדפים ובובות תצוגה */
export const HQ={value:1};
export function facadeMat(arr,U){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:0});m.onBeforeCompile=s=>{s.uniforms.uA={value:arr};s.uniforms.uR={value:arr.relief};s.uniforms.uG={value:arr.grain};s.uniforms.uNight=U.night;s.uniforms.uHdr=U.hdr;s.uniforms.uWet=U.wet;s.uniforms.uHQ=HQ;
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float layer;varying float vL;varying vec2 vU;varying vec3 vWP,vWN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvL=layer;vU=uv;vWP=(modelMatrix*vec4(position,1.)).xyz;vWN=normal;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 precision highp sampler2DArray;uniform sampler2DArray uA,uR;uniform sampler2D uG;vec4 rl;vec2 gN;float pb;float vn2(vec2 p);uniform float uNight,uWet,uHQ,uHdr;varying float vL;varying vec2 vU;varying vec3 vWP,vWN;float gls,near1,shopL,rvl;vec3 rayT,roomC;
 float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
 float bx2(vec2 p,vec2 c,vec2 h){vec2 d=abs(p-c)-h;return 1.-smoothstep(-.004,.012,max(d.x,d.y));}
 vec3 pal(float h){vec3 c=.5+.42*cos(6.283*(h+vec3(0.,.33,.67)));float g=fract(h*13.7);c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.25+.45*g);return c*mix(.45,1.1,fract(h*7.3))*vec3(1.05,1.,.92);}
 /* חיתוך של קרן עם קופסת החדר. יחידות: תא חלון אחד */
 vec3 room(vec2 f,vec2 id,vec3 d,float W,float D,float shop){float h=h21(id+3.7);if(abs(d.x)<.002)d.x=.002;if(abs(d.y)<.002)d.y=.002;vec3 iv=1./d;vec3 b=vec3(d.x>0.?W:0.,d.y>0.?1.:0.,D);vec3 t=(b-vec3(f,0.))*iv;float tm=min(t.x,min(t.y,t.z));vec3 p=vec3(f,0.)+d*tm;vec3 wall=mix(vec3(.82,.78,.71),pal(h)*.5+.4,shop>.5?.45:.35),c;
  if(tm==t.z){c=wall;if(shop>.5){vec2 q=vec2(p.x*2.6,p.y*5.);vec2 k=floor(q),g=fract(q);float on=step(.6,k.y)*step(k.y,3.5)*step(.12,h21(k+id));float hh=.35+.5*h21(k*1.7+id);c=mix(c*.75,pal(h21(k+h))*.62+.12,on*step(.1,g.x)*step(g.x,.9)*step(g.y,hh));c=mix(c,vec3(.3,.22,.15),step(.93,g.y)*step(k.y,3.5));}
   else{vec2 q=p.xy;c=mix(c,vec3(.32,.24,.18),bx2(q,vec2(W*.3,.2),vec2(.2,.2)));c=mix(c,pal(h*7.)*.6+.15,bx2(q,vec2(W*.68,.62),vec2(.14,.1)));}}
  else if(tm==t.y){if(d.y>0.){vec2 g=vec2(fract(p.x),p.z/D)-.5;c=vec3(.86)+1.5*(1.-smoothstep(.1,.16,shop>.5?abs(g.x)+.02:length(g)));}else c=mix(vec3(.46,.33,.22),vec3(.62,.6,.57),step(.5,fract(h*5.)))*(.9+.1*step(.5,fract(p.x*4.)));}
  else c=wall*.8;c*=mix(1.,.5,p.z/D)*(.72+.28*p.y);
  if(shop>.5){/* חלון הראווה: בובות ומוצרים */float z=.3;vec2 q=f+d.xy*(z*iv.z);float ci=floor(q.x);vec2 g=vec2(fract(q.x),q.y);float k=h21(vec2(ci,id.x+9.));vec3 cc=pal(h21(vec2(ci*3.1,h)))*.62+.1;if(q.x>0.&&q.x<W&&z<tm*d.z){c=mix(c,vec3(.6,.52,.43),bx2(g,vec2(.5,.2),vec2(.46,.045)));
    if(k<.42){for(int i=0;i<2;i++){float X=i==0?.3:.7;vec2 u=g-vec2(X,.25);float w=mix(.082,.042,smoothstep(0.,.24,u.y));w=u.y>.24?mix(.042,.074,smoothstep(.24,.34,u.y)):w;w=u.y>.355?mix(.074,.016,smoothstep(.355,.385,u.y)):w;float bd=step(0.,u.y)*step(u.y,.42)*(1.-smoothstep(w-.004,w+.004,abs(u.x)));c=mix(c,(u.y>.375?vec3(.62,.5,.42):u.y>.21&&k<.2?cc.gbr:i==0?cc:cc.brg)*(.8+.35*smoothstep(-w,w,u.x)),bd);c=mix(c,vec3(.62,.5,.42),1.-smoothstep(.028,.033,length((u-vec2(0.,.445))*vec2(1.2,.85))));}}
    else if(k<.8){for(int i=0;i<4;i++){float r=h21(vec2(float(i)+ci*5.,h*31.)),X=.16+float(i)*.225;c=mix(c,pal(r+h)*.55+.18,bx2(g,vec2(X,.25+.03+r*.1),vec2(.05+.04*r,.03+r*.1)));}}}}
  return c;}`)
 .replace('#include <map_fragment>',`float ly=floor(vL+.5);vec4 tA=texture(uA,vec3(vU,ly));gls=tA.a;shopL=(ly==8.||ly==11.)?1.:0.;rvl=0.;roomC=vec3(0.);
 vec3 wN=normalize(vWN),wV=vWP-cameraPosition;float wd=length(wV);wV/=max(wd,1e-3);near1=(ly>.5&&ly!=10.&&abs(wN.y)<.5)?uHQ*(1.-smoothstep(70.,130.,wd)):0.;rayT=vec3(dot(wV,vec3(-wN.z,0.,wN.x)),wV.y,max(-dot(wV,wN),.12));
 if(near1>0.){vec2 dx=dFdx(vU),dy=dFdy(vU);float dep=shopL>.5?.2:(ly==3.||ly==4.||ly==9.)?.05:.17;vec2 uP=vU+rayT.xy/rayT.z*dep/12.8;vec4 tP=textureGrad(uA,vec3(uP,ly),dx,dy);float in1=smoothstep(.3,.7,tA.a);rvl=in1*(1.-smoothstep(.3,.7,tP.a))*(1.-smoothstep(18.,60.,wd));tA.rgb=mix(tA.rgb,tP.rgb,in1*(1.-smoothstep(18.,60.,wd)));tA.rgb=mix(tA.rgb,vec3(.42,.4,.37),rvl*.75);gls*=1.-rvl;
  if(gls>.05){vec3 d=vec3(rayT.x,rayT.y*(shopL>.5?.8:1.),rayT.z);d/=d.z;vec2 cc=vU*4.;if(shopL>.5)roomC=room(vec2(fract(vU.x)*4.,fract(cc.y)),floor(vec2(vU.x,cc.y))+ly,d,4.,1.7,1.);else roomC=room(fract(cc),floor(cc)+ly*7.13,d,1.,1.5,0.);}}

 /* PBR: תבליט מיושר לציור, גרגר טיח או סיתות אבן מקרוב, ופסי גשם ולכלוך */
 pb=uHQ*(1.-smoothstep(90.,150.,wd));rl=vec4(.5,.5,1.,.88);gN=vec2(0.);vec2 dxu=dFdx(vU),dyu=dFdy(vU);bool side1=abs(wN.y)<.5;vec2 wq=side1?vec2(dot(vWP.xz,vec2(-wN.z,wN.x)),vWP.y):vec2(vWP.x,-vWP.z);vec2 wx=dFdx(wq),wy=dFdy(wq);
 /* זכוכית חלקה: אין מה לחשב */if(gls>.97)pb=0.;if(pb>0.){if(side1)rl=textureGrad(uR,vec3(vU,ly),dxu,dyu);float gf=(1.-smoothstep(9.,32.,wd));if(gf>0.){vec4 g=textureGrad(uG,wq*.55,wx*.55,wy*.55);gN=((ly==6.?g.ba:g.rg)*2.-1.)*gf*(ly==6.?.8:.36);}
  float op=1.-gls;tA.rgb*=mix(1.,rl.b,op*pb);if(side1){float stn=vn2(vec2(wq.x*1.1+wq.y*.06,wq.y*.13));tA.rgb*=mix(vec3(1.),mix(vec3(.84,.81,.76),vec3(1.06),smoothstep(.2,.68,stn)),op*pb);}else tA.rgb*=mix(1.,.86+.24*vn2(wq*.4),pb);}
 float gnd=vWP.y>-5.&&abs(wN.y)<.5?mix(.66,1.,smoothstep(.1,2.2,vWP.y)):1.;
 diffuseColor.rgb*=tA.rgb*gnd*mix(1.,mix(1.05,.16,near1*shopL),gls);`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(roughness,rl.a,pb)-uWet*.25,.07,gls*step(.5,ly)*(shopL>.5?mix(.55,1.,near1):1.));')
 .replace('#include <metalnessmap_fragment>','float metalnessFactor=gls*(ly==3.||ly==4.?.75:mix(.45,.1,near1*shopL));')
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 if(pb>0.){vec2 q=(rl.rg*2.-1.)*1.15*(1.-smoothstep(.3,.9,gls))+gN*(1.-gls);q*=pb;vec3 T1=side1?vec3(-wN.z,0.,wN.x):vec3(1.,0.,0.),B1=side1?vec3(0.,1.,0.):vec3(0.,0.,-1.);normal=normalize((viewMatrix*vec4(normalize(wN+T1*q.x+B1*q.y),0.)).xyz);}`)
 .replace('#include <emissivemap_fragment>',`{vec2 ce=floor(vU*4.);float hh=h21(ce+ly*7.13);float shop=shopL;float dens=ly==3.||ly==4.||ly==9.?.36:.44;float lit=max(step(1.-dens*uNight,hh),shop*step(.08,uNight));vec2 f=fract(vU*4.);vec3 wc=mix(vec3(1.,.66,.34),vec3(1.,.86,.66),fract(hh*17.));wc=mix(wc,vec3(.62,.8,1.),step(.86,fract(hh*31.)));float gr=mix(.55,1.15,f.y);vec3 flat1=shop>.5?tA.rgb*4.2:vec3(mix(.35,1.15,fract(hh*53.)));vec3 in2=roomC*(shop>.5?1.25:mix(.7,1.9,fract(hh*53.)));if(shop<.5)wc=mix(wc,wc*wc,.6);totalEmissiveRadiance+=wc*gls*lit*uNight*mix(flat1*gr*(shop>.5?1.:1.+uHdr*1.2),in2*(shop>.5?1.:1.+uHdr*.9),near1);
 /* ביום רואים פנימה רק מקרוב, ופחות בזווית חדה */float fr=pow(1.-clamp(rayT.z,0.,1.),3.);totalEmissiveRadiance+=roomC*gls*near1*(1.-uNight)*(1.-fr*.8)*(shop>.5?.42:(ly==3.||ly==4.)?.05:.13);}`)};return m}
