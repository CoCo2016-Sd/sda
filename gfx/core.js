/* ליבת הגרפיקה המשותפת של Sd.a: נטענת אחרי three.min.js (r149) ולפני המשחק.
   Texture lab  -> כל חומרי ה-PBR נוצרים ב-GPU (אין קובצי תמונה)
   GFX.mat      -> MeshStandardMaterial עם דגימה תלת־כיוונית ממערך טקסטורות, רטיבות, שלוליות ורוח
   GFX.Sky      -> שמיים, שמש, ירח, כוכבים, עננים ותאורת סביבה (IBL)
   GFX.Planar   -> השתקפות מישורית למים ולכביש רטוב
   GFX.render   -> HDR, SSAO, אור נפחי, bloom, עומק שדה, דירוג צבע ו-FXAA */
window.GFX=(()=>{
const T=THREE,V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),cl=(v,a,b)=>v<a?a:v>b?b:v,mixn=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{const t=cl((v-a)/(b-a),0,1);return t*t*(3-2*t)};
T.ColorManagement.enabled=true;
const LAYERS=['plaster','brick','asphalt','pavers','grass','wood','tile','metal','rock','bark','soil','moss','fabric','pebble','concrete','skin'],L={};LAYERS.forEach((n,i)=>L[n]=i);L.glass=32;L.gloss=33;L.hair=34;L.matte=35;
/* איכות: 0 נמוכה, 1 בינונית, 2 גבוהה, 3 קולנועית */
const TIERS=[{pr:.8,ms:0,tex:512,sh:1024,vol:8,ao:5,refl:0,blm:5},{pr:1,ms:0,tex:512,sh:1536,vol:12,ao:7,refl:.35,blm:6},{pr:1.5,ms:4,tex:1024,sh:2048,vol:18,ao:10,refl:.5,blm:6},{pr:2,ms:4,tex:1024,sh:4096,vol:30,ao:16,refl:.75,blm:7}];
const U={uTA:{value:null},uTN:{value:null},uTime:{value:0},uWet:{value:0},uRain:{value:0},uRefl:{value:null},uReflM:{value:new T.Matrix4()},uRefP:{value:new T.Vector4(0,0,0,0)},uWind:{value:new T.Vector4(1,.3,.5,1)},uPl:{value:V3()},uCave:{value:new T.Vector4(0,-999,0,1)},uCamp:{value:new T.Vector4(0,0,0,0)},uSnow:{value:0}};
const NOISE=`
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
`;
let ren,Q=TIERS[2],qi=2,ok=false,fsq,fscam,fsscene;
const fs=(frag,uniforms,defines={})=>new T.ShaderMaterial({uniforms,defines,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:frag,depthTest:false,depthWrite:false,toneMapped:false});
const pass=(m,rt,layer)=>{fsq.material=m;ren.setRenderTarget(rt||null,layer||0);ren.render(fsscene,fscam)};

/* ===== מעבדת הטקסטורות ===== */
const LAB=NOISE+`
varying vec2 vUv;uniform int uL;uniform int uMode;uniform float uPx;float gR,gO;
float tv(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(mod(i,P)),h21(mod(i+vec2(1,0),P)),f.x),mix(h21(mod(i+vec2(0,1),P)),h21(mod(i+vec2(1,1),P)),f.x),f.y);}
float tf(vec2 u,float P,int O){float a=.5,s=0.,n=0.;for(int i=0;i<8;i++){if(i>=O)break;s+=a*tv(u*P+float(i)*7.,P);n+=a;P*=2.;a*=.5;}return s/n;}
float rd(vec2 u,float P,int O){float a=.5,s=0.,n=0.;for(int i=0;i<8;i++){if(i>=O)break;s+=a*(1.-abs(tv(u*P+float(i)*3.,P)*2.-1.));n+=a;P*=2.;a*=.5;}return s/n;}
vec4 vo(vec2 u,float P){vec2 p=u*P,i=floor(p),f=fract(p);float a=9.,b=9.;vec2 id=vec2(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,P),o=h22(c+3.);float d=length(g+.15+o*.7-f);if(d<a){b=a;a=d;id=c;}else if(d<b)b=d;}return vec4(a,b,id);}
/* מחזיר יחס צבע סביב 1 וגובה */
vec4 M(vec2 u){vec3 c=vec3(1);float h=.5;gR=.8;gO=1.;
if(uL==0){float n=tf(u,6.,6),f=tf(u,90.,3);h=.5+n*.25+f*.25;float st=smoothstep(.55,.8,tf(u*vec2(1.,1.)+.3,3.,5));c=vec3(.9+.22*n)*mix(vec3(1),vec3(.84,.81,.77),st*.55);float cr=smoothstep(.985,1.,rd(u+.1,5.,4));h-=cr*.25;c*=1.-cr*.35;gR=.86;}
else if(uL==1){vec2 g=vec2(8.,24.)*u;float r=floor(g.y);g.x+=mod(r,2.)*.5;vec2 i=vec2(mod(floor(g.x),8.),r),f=fract(g);vec2 e=min(f,1.-f)*vec2(3.,1.);float m=smoothstep(.07,.16,min(e.x,e.y)+.05*tf(u,40.,2)-.02);float k=h21(i+5.);float n=tf(u,48.,4);h=m*(.62+.18*k+.2*n);vec3 b=vec3(.72+.5*k)*(.8+.4*n)*mix(vec3(1),vec3(1.12,.92,.82),h21(i+9.));c=mix(vec3(1.05,1.02,.97)*(.75+.4*n),b,m);gR=mix(.95,.82,m);gO=mix(.55,1.,m);}
else if(uL==2){vec4 v=vo(u,110.);float n=tf(u,7.,6),f=tf(u,200.,2);float s=smoothstep(.5,.1,v.x)*(.5+.5*h21(v.zw));h=.35+s*.45+f*.2;c=vec3(.66+.5*n)*(.72+.55*s*h21(v.zw+2.)+.25*f);float cr=smoothstep(.975,.995,rd(u+vec2(.2,.6),4.,5))*smoothstep(.45,.6,tf(u,3.,3));h-=cr*.5;c*=1.-cr*.6;gR=.9-.12*s;gO=1.-cr*.5;}
else if(uL==3){vec2 g=u*vec2(6.,6.);vec2 i=floor(g),f=fract(g),e=min(f,1.-f);float m=smoothstep(.015,.05,min(e.x,e.y)+.01*tf(u,60.,2));float k=h21(mod(i,6.)),n=tf(u,20.,5),f2=tf(u,120.,2);h=m*(.7+.1*k+.1*n+.1*f2);c=mix(vec3(.45),vec3(.82+.22*k)*(.78+.32*n+.12*f2),m);gR=.8;gO=mix(.5,1.,m);}
else if(uL==4){float n=tf(u,9.,6),b=tf(u*vec2(1.,1.),120.,3),d=tf(u+.37,4.,5);h=.3+b*.55+n*.15;c=mix(vec3(.72,.8,.55),vec3(1.16,1.1,.85),b)*(.7+.55*n);c=mix(c,vec3(1.35,1.05,.62)*(.55+.5*b),smoothstep(.58,.78,d)*.6);gR=.95;gO=.6+.4*b;}
else if(uL==5){vec2 g=u*vec2(6.,2.);float p=floor(g.x);g.y+=h21(vec2(p,3.));vec2 i=vec2(p,mod(floor(g.y),2.)),f=fract(g);float e=min(min(f.x,1.-f.x)*1.,min(f.y,1.-f.y)*4.);float m=smoothstep(.012,.04,e);float k=h21(i+1.);float w=tf(vec2(u.x,u.y),5.,3);float gr=tv(vec2(u.x*150.+w*14.+k*30.,u.y*6.),300.),g2=tv(vec2(u.x*48.+w*9.+k*9.,u.y*4.),300.);h=m*(.55+.25*gr+.2*g2);c=mix(vec3(.25),vec3(.7+.5*k)*(.65+.35*gr+.3*g2),m);gR=.72+.12*gr;gO=mix(.4,1.,m);}
else if(uL==6){vec2 g=u*vec2(8.,8.);float r=floor(g.y);g.x+=mod(r,2.)*.5;vec2 i=vec2(mod(floor(g.x),8.),r),f=fract(g);float cu=1.-pow(abs(f.x*2.-1.),3.);float k=h21(i),n=tf(u,40.,4);h=(1.-f.y)*.55*cu+cu*.25+.15*n;c=vec3(.7+.5*k)*(.75+.4*n)*mix(.35,1.,smoothstep(0.,.14,cu))*mix(1.,.55,smoothstep(.86,1.,f.y));gR=.74;gO=smoothstep(-.1,.3,cu);}
else if(uL==7){float n=tf(u,5.,6),b=tv(vec2(u.x*4.,u.y*300.),300.);h=.5+.08*b+.05*n;c=vec3(.93+.07*b+.06*n);float ru=smoothstep(.66,.8,tf(u+.7,8.,6));c=mix(c,vec3(.95,.62,.42)*.75,ru*.35);gR=.34+.1*b+.3*ru+.1*n;}
else if(uL==8){vec2 w=u+.05*vec2(tf(u,4.,4),tf(u+.5,4.,4));float r=rd(w,3.,7),n=tf(w,10.,6),v=vo(w,5.).y-vo(w,5.).x;float cr=smoothstep(.9,.99,rd(w+.3,3.,6))*.7;h=r*.62+n*.38-cr*.16+.04*v;c=mix(vec3(.55,.53,.5),vec3(1.25,1.2,1.1),smoothstep(.25,.85,h))*(.72+.5*n);c=mix(c,vec3(.7,.86,.45),smoothstep(.55,.75,tf(u+.2,5.,5))*.4);c*=1.-cr*.35;gR=.84;gO=.45+.55*smoothstep(.15,.6,h);}
else if(uL==9){vec2 w=vec2(u.x+.03*tf(u,5.,4),u.y);float r=rd(vec2(w.x,w.y*.25),14.,2);r=1.-abs(tv(vec2(w.x*22.+2.*tf(u,6.,3),w.y*5.),110.)*2.-1.);float r2=1.-abs(tv(vec2(w.x*50.,w.y*9.)+4.,450.)*2.-1.),n=tf(u,30.,5);h=.5*pow(r,.7)+.25*r2+.25*n;c=mix(vec3(.35,.32,.3),vec3(1.3,1.2,1.08),h)*(.8+.3*n);c=mix(c,vec3(.72,1.05,.5),smoothstep(.56,.74,tf(u+.4,4.,5))*.55);gR=.94;gO=.35+.65*smoothstep(.15,.6,h);}
else if(uL==10){float n=tf(u,6.,6),g=tf(u,80.,3);h=.25*n+.2*g;c=vec3(.62,.56,.48)*(.6+.7*n)*(.75+.4*g);
 for(int k=0;k<4;k++){float P=15.+float(k)*5.;vec2 q=u*P+float(k)*1.7,i=floor(q);vec2 f=fract(q);vec2 id=mod(i,P)+float(k)*13.;vec2 o=h22(id);float an=o.x*6.283;vec2 d=(f-.5-(o-.5)*.35);d=mat2(cos(an),-sin(an),sin(an),cos(an))*d;float w=.17*(1.-pow(abs(d.x)/.42,1.6));float lf=smoothstep(0.,.03,w-abs(d.y))*step(abs(d.x),.42)*step(.28,o.y);float ve=smoothstep(.016,.0,abs(d.y))+.5*smoothstep(.02,0.,abs(fract(d.x*9.+abs(d.y)*6.)-.5)-.44);float t=h21(id+4.);vec3 lc=t<.45?vec3(1.5,.92,.48):t<.72?vec3(1.15,.66,.36):t<.88?vec3(.95,1.08,.5):vec3(1.75,1.4,.7);if(lf>0.){c=mix(c,lc*(.5+.6*h21(id+8.))*(1.-.3*ve),lf);h=mix(h,.5+.12*float(k)+.5*(.17-abs(d.y))-.05*ve,lf);}}gR=.88;gO=.4+.6*smoothstep(.1,.5,h);}
else if(uL==11){float b=tf(u,70.,4),n=tf(u,7.,5),v=vo(u,22.).x;h=.5*b+.3*(1.-v)+.2*n;c=mix(vec3(.5,.56,.34),vec3(1.3,1.35,.85),h)*(.75+.45*n);gR=.97;gO=.4+.6*h;}
else if(uL==12){vec2 g=u*64.;float a=sin(g.x*6.283)*.5+.5,b=sin(g.y*6.283)*.5+.5;float ch=mod(floor(g.x)+floor(g.y),2.);h=mix(a,b,ch)*.7+.3*tf(u,30.,3);c=vec3(.82+.22*h)*(.9+.2*tf(u,5.,4));gR=.93;gO=.7+.3*h;}
else if(uL==13){vec4 v=vo(u,14.),w=vo(u+.31,34.);float a=smoothstep(.55,.12,v.x),b=smoothstep(.55,.15,w.x);h=max(a*.95,b*.45);float k=a*.95>b*.45?h21(v.zw):h21(w.zw+7.);c=mix(vec3(.55,.5,.44),mix(vec3(.72,.7,.68),vec3(1.35,1.25,1.1),k),smoothstep(.05,.35,h))*(.85+.3*tf(u,40.,3));gR=.68;gO=.4+.6*smoothstep(0.,.5,h);}
else if(uL==14){float n=tf(u,5.,6),f=tf(u,110.,3);float po=smoothstep(.2,.08,vo(u,40.).x)*step(.6,h21(vo(u,40.).zw));h=.55+.15*n+.2*f-po*.35;c=vec3(.82+.28*n)*(.88+.2*f)*(1.-po*.35);vec2 e=abs(fract(u*2.)-.5);float s=smoothstep(.492,.498,max(e.x,e.y));h-=s*.4;c*=1.-.4*s;gR=.82;}
else {vec4 v=vo(u,46.);float n=tf(u,6.,5);h=.4+.5*smoothstep(0.,.5,v.y-v.x)+.1*n;c=vec3(.94+.1*n)*mix(vec3(1.05,.95,.93),vec3(1),n);gR=.58+.1*n;}
return vec4(c,clamp(h,0.,1.));}
void main(){vec4 a=M(vUv);float r=gR,o=gO;if(uMode==0){gl_FragColor=vec4(sqrt(clamp(a.rgb*.5,0.,1.)),a.a);return;}
float e=uPx,hx=M(vUv+vec2(e,0)).a-M(vUv-vec2(e,0)).a,hy=M(vUv+vec2(0,e)).a-M(vUv-vec2(0,e)).a;vec3 n=normalize(vec3(-hx,-hy,e*2.*52.));gl_FragColor=vec4(n.xy*.5+.5,clamp(r,0.,1.),o);}`;
function lab(size){const mk=()=>{const r=new T.WebGLArrayRenderTarget(size,size,16);Object.assign(r.texture,{wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,anisotropy:Math.min(qi>1?8:2,ren.capabilities.getMaxAnisotropy())});return r};
 if(U.uTA.value){U.uTA.rt.dispose();U.uTN.rt.dispose()}
 const A=mk(),N=mk(),m=fs(LAB,{uL:{value:0},uMode:{value:0},uPx:{value:1/512}}),gl=ren.getContext();
 for(let k=0;k<2;k++)for(let i=0;i<16;i++){m.uniforms.uL.value=i;m.uniforms.uMode.value=k;const t=k?N:A;pass(m,t,i)}
 ren.setRenderTarget(null);for(const t of[A,N]){const w=ren.properties.get(t.texture).__webglTexture;gl.bindTexture(gl.TEXTURE_2D_ARRAY,w);gl.generateMipmap(gl.TEXTURE_2D_ARRAY)}ren.resetState();m.dispose();U.uTA.value=A.texture;U.uTA.rt=A;U.uTN.value=N.texture;U.uTN.rt=N}

/* ===== חומר PBR ===== */
const PARS=NOISE+`
precision highp sampler2DArray;
uniform sampler2DArray uTA,uTN;uniform float uTime,uWet,uRain;uniform sampler2D uRefl;uniform mat4 uReflM;uniform vec4 uRefP,uCave,uCamp;uniform vec3 uPl;
varying vec3 vWP,vWN,vOP,vON;flat varying float vM;
const float SZ[16]=float[16](3.,2.,4.,3.,4.,2.,2.4,2.,6.,2.2,3.2,2.,.11,2.6,4.,.07);
const float NS[16]=float[16](.5,1.1,.8,.8,1.,.8,1.2,.25,1.5,1.5,.85,1.2,.6,1.3,.7,.35);
struct PB{vec3 a;vec3 n;float h,r,o;};
PB pb(int l,vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(6.));w/=w.x+w.y+w.z;float s=1./SZ[l];p*=s;vec3 dx=dFdx(p),dy=dFdy(p);vec4 a=vec4(0);vec4 q=vec4(0);vec3 N=vec3(0);float L=float(l),ns=NS[l];
 if(w.x>.04){a+=w.x*textureGrad(uTA,vec3(p.zy,L),dx.zy,dy.zy);vec4 t=textureGrad(uTN,vec3(p.zy,L),dx.zy,dy.zy);q+=w.x*t;vec2 k=(t.xy*2.-1.)*ns;N+=w.x*vec3(n.x,k.y+n.y,k.x+n.z);}
 if(w.y>.04){a+=w.y*textureGrad(uTA,vec3(p.xz,L),dx.xz,dy.xz);vec4 t=textureGrad(uTN,vec3(p.xz,L),dx.xz,dy.xz);q+=w.y*t;vec2 k=(t.xy*2.-1.)*ns;N+=w.y*vec3(k.x+n.x,n.y,k.y+n.z);}
 if(w.z>.04){a+=w.z*textureGrad(uTA,vec3(p.xy,L),dx.xy,dy.xy);vec4 t=textureGrad(uTN,vec3(p.xy,L),dx.xy,dy.xy);q+=w.z*t;vec2 k=(t.xy*2.-1.)*ns;N+=w.z*vec3(k.x+n.x,k.y+n.y,n.z);}
 return PB(a.rgb*a.rgb*2.,normalize(N),a.a,q.b,q.a);}
PB pmix(PB a,PB b,float t){t=clamp((t*1.6-.3)+(b.h-a.h)*.35,0.,1.);if(t<=0.)return a;return PB(mix(a.a,b.a,t),normalize(mix(a.n,b.n,t)),mix(a.h,b.h,t),mix(a.r,b.r,t),mix(a.o,b.o,t));}
vec2 ripple(vec2 p){vec2 s=vec2(0);for(int k=0;k<3;k++){vec2 q=p*(1.6+float(k)*.7)+float(k)*5.3,i=floor(q),f=fract(q)-.5;float r=h21(i+float(k)*7.),t=fract(uTime*(.9+r*.5)+r*9.);vec2 o=(h22(i)-.5)*.5;vec2 d=f-o;float l=length(d);float w=sin((l-t*.45)*44.)*smoothstep(.09,0.,abs(l-t*.45))*(1.-t);s+=d/max(l,.01)*w;}return s;}
float caveK(vec3 p){vec3 d=(p-uCave.xyz)/vec3(uCave.w,uCave.w*.55,uCave.w);return smoothstep(1.,.62,length(d));}
vec3 gRefl=vec3(0);float gRk=0.,gAO=1.,gCave=0.;
`;
const LEAFRE=`
uniform float uTrans;
void RE_Direct_Leaf(const in IncidentLight l,const in GeometricContext g,const in PhysicalMaterial m,inout ReflectedLight r){RE_Direct_Physical(l,g,m,r);float b=pow(saturate(dot(-g.viewDir,l.direction)),3.);float wr=saturate(dot(-g.normal,l.direction)*.6+.4);r.directDiffuse+=l.color*m.diffuseColor*vec3(1.15,1.25,.5)*(.14*wr+.55*b)*uTrans;}
#undef RE_Direct
#define RE_Direct RE_Direct_Leaf
`;
/* o: layer (שם או 'attr'), splat (GLSL), obj (חומר שזז עם הגוף), leaf, wind, ground, emitAttr */
function patch(m,o={}){if(!ok)return m;const lay=o.layer==null?'plaster':o.layer,un={uLay:{value:lay==='attr'?-1:L[lay]??0},uTrans:{value:o.trans??1}};m.userData.u=un;if(o.extra)Object.assign(un,o.extra);
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,un);
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
varying vec3 vWP,vWN,vOP,vON;flat varying float vM;uniform float uLay,uTime;uniform vec4 uWind;uniform vec3 uPl;
${lay==='attr'?'attribute float aM;':''}${o.wind?'attribute float aW;':''}${o.vpars||''}`).replace('#include <begin_vertex>',`#include <begin_vertex>
vec3 iP=modelMatrix[3].xyz;
#ifdef USE_INSTANCING
iP+=mat3(modelMatrix)*instanceMatrix[3].xyz;
#endif
${o.wind?`{float ph=dot(iP.xz,vec2(.11,.17));float g=(.55+.45*sin(uTime*.37+ph*.6))*uWind.z;float s=sin(uTime*1.3+ph+position.y*.25)*.6+sin(uTime*2.9+ph*2.3+position.x*1.7)*.25;transformed.xz+=uWind.xy*(s+.6)*g*aW*${o.wind===true?'1.':(+o.wind).toFixed(2)};transformed.y+=sin(uTime*4.1+position.x*5.+position.z*4.+ph)*.05*g*min(aW,1.);
${o.push?`vec2 d=iP.xz-uPl.xz;float k=smoothstep(1.35,.2,length(d))*aW*step(abs(iP.y-uPl.y),1.6);transformed.y-=k*.45;
#ifdef USE_INSTANCING
transformed.xz+=(normalize(d+.001)*mat2(instanceMatrix[0].xz,instanceMatrix[2].xz))*k*.7;
#endif
`:''}}`:''}${o.vert||''}`).replace('#include <fog_vertex>',`#include <fog_vertex>
{vec4 w=vec4(transformed,1.);vec3 wn=objectNormal;
#ifdef USE_INSTANCING
w=instanceMatrix*w;wn=mat3(instanceMatrix)*wn;
#endif
vWP=(modelMatrix*w).xyz;vWN=normalize(mat3(modelMatrix)*wn);}
vOP=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));vON=normal;vM=${lay==='attr'?'aM':'uLay'};`);
  let f=s.fragmentShader.replace('#include <common>','#include <common>\n'+PARS+(o.pars||''));
  if(o.leaf)f=f.replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+LEAFRE);
  const P=o.obj?'vOP':'vWP',N=o.obj?'vON':'vWN';
  f=f.replace('#include <color_fragment>',`#include <color_fragment>
vec3 wN=normalize(vWN);gCave=caveK(vWP);PB B;float emi=0.,metal=metalness,puddle=0.;
${o.leaf?`if(length(vViewPosition)<1.6&&h21(gl_FragCoord.xy)>smoothstep(.5,1.6,length(vViewPosition)))discard;B=PB(vec3(1),wN,.5,roughness,1.);${o.frag||''}`:`
{vec3 P=${P},nn=normalize(${N});int l=int(vM+.5);
${o.splat||`if(l>=100){l-=100;emi=1.;}if(l>=32){B=PB(vec3(1),nn,.5,l==32?.06:l==33?.3:.55,1.);if(l==34){float q=vn(vec2(P.x*520.+P.z*380.,P.y*46.))*.6+vn(vec2(P.x*1300.-P.z*900.,P.y*90.))*.4;B=PB(vec3(.45+1.1*q*q),nn,q*.35,.5,.6+.4*q);}}else{B=pb(l,P,nn);if(l==7)metal=.75;}
${o.obj?'':'float mac=fb(vWP.xz*.09+vWP.y*.05)+.5*vn(vWP.xz*.55+vWP.y*.4);B.a*=.72+.42*mac;'}`}
}
diffuseColor.rgb*=B.a;${o.frag||''}`}
gAO=B.o;float rg=B.r;
{float wet=uWet*(1.-gCave);float up=smoothstep(.55,.95,wN.y);float nz=fb(vWP.xz*.16)+.25*vn(vWP.xz*.9);
${o.ground?`puddle=smoothstep(.70,.80,nz+wet*.2-(B.h-.5)*.2)*up*smoothstep(.15,.6,wet);`:''}
diffuseColor.rgb*=mix(1.,${o.leaf?'.78':'.5'},wet*(.35+.65*up)*smoothstep(.2,.8,rg));
rg=mix(rg,rg*${o.leaf?'.55':'.42'},wet);rg=mix(rg,.035,puddle);}
`).replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(rg,.03,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=metal;');
  f=f.replace('#include <normal_fragment_maps>',o.leaf?`
#ifdef DOUBLE_SIDED
normal*=faceDirection;geometryNormal=normal;
#endif
`:o.obj?`
{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);float hh=B.h*(vM<31.5?SZ[int(vM+.5)]*.0032*NS[int(vM+.5)]:.0025)*${(o.bump??1).toFixed(2)};vec2 dh=clamp(vec2(dFdx(hh),dFdy(hh)),-.01,.01);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1)*faceDirection;vec3 g=sign(dt)*(dh.x*r1+dh.y*r2);normal=normalize(abs(dt)*normal-g);}
`:`
{vec3 nn=B.n;if(puddle>0.){vec2 rp=ripple(vWP.xz)*uRain*.5;nn=normalize(mix(nn,vec3(rp.x,1.,rp.y),puddle));}nn=mix(nn,wN,clamp(length(vViewPosition)/140.,0.,.6));normal=normalize((viewMatrix*vec4(nn,0.)).xyz);
#ifdef DOUBLE_SIDED
if(!gl_FrontFacing)normal=-normal;
#endif
${o.ground?`if(uRefP.x>.5){vec4 rc=uReflM*vec4(vWP,1.);vec2 ruv=rc.xy/rc.w+nn.xz*vec2(.05,.09);float k=smoothstep(.55,.9,wN.y)*smoothstep(.35,.05,abs(vWP.y-uRefP.y))*uRefP.x;float lo=rg*9.;gRefl=textureLod(uRefl,ruv,lo).rgb;gRk=k*smoothstep(.62,.12,rg);}`:''}}
`);
  f=f.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
if(emi>.5)totalEmissiveRadiance+=diffuseColor.rgb*${(o.glow??3).toFixed(2)};${o.emit||''}`)
  .replace('#include <lights_fragment_end>',`
{float c=1.-.94*gCave;radiance*=c;iblIrradiance*=c;irradiance*=c;if(gRk>0.)radiance=mix(radiance,gRefl,gRk);}
#include <lights_fragment_end>
reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=mix(gAO,1.,gRk);${o.post||''}`);
  s.fragmentShader=f};
 m.customProgramCacheKey=()=>'gfx'+JSON.stringify([lay==='attr',o.obj,o.leaf,o.wind,o.push,o.ground,o.splat,o.frag,o.emit,o.pars,o.glow,o.bump,o.vert,o.vpars,o.post]);return m}
const mat=(o={})=>{const{color=0xffffff,rough=.8,metal=0,vc,side,map,alphaTest,emissive,...r}=o;const m=new T.MeshStandardMaterial({color,roughness:rough,metalness:metal,vertexColors:!!vc,side:side??T.FrontSide,map:map||null,alphaTest:alphaTest||0});if(emissive)m.emissive.set(emissive);return patch(m,r)};

/* ===== שמיים ===== */
const KEY=[// גובה השמש (sin) -> זנית, אופק, צבע שמש, עוצמה, סביבה
[-1,[.006,.010,.030],[.016,.026,.055],[.55,.68,1],.55,.62],[-.22,[.008,.014,.040],[.022,.034,.070],[.55,.68,1],.55,.66],[-.07,[.028,.045,.13],[.20,.13,.17],[.9,.55,.5],.03,.8],[.02,[.07,.13,.33],[.85,.40,.20],[1,.42,.16],1.1,.9],[.14,[.11,.25,.60],[.86,.62,.42],[1,.66,.38],2.6,1],[.38,[.13,.33,.80],[.62,.75,.90],[1,.88,.72],3.4,1],[1,[.11,.31,.80],[.56,.73,.93],[1,.95,.87],3.8,1]];
function sunAt(h){const a=(h-6)/12*Math.PI,e=Math.sin(a),d=V3(Math.cos(a)*.9,e,.38).normalize();let i=0;while(i<KEY.length-2&&e>KEY[i+1][0])i++;const A=KEY[i],B=KEY[i+1],t=cl((e-A[0])/(B[0]-A[0]),0,1),m=(p,q)=>p.map((v,k)=>mixn(v,q[k],t));const night=ss(.02,-.14,e);
 const md=V3(-Math.cos(a)*.75,Math.max(.3,-e*.8+.1),-.45).normalize();return{h,e,night,sun:d,moon:md,dir:e>-.07?d:md,zen:m(A[1],B[1]),hor:m(A[2],B[2]),col:m(A[3],B[3]),int:mixn(A[4],B[4],t)/2.6,amb:mixn(A[5],B[5],t)}}
const SKYF=NOISE+`varying vec3 vD;uniform vec3 uZ,uH,uS,uM,uSC,uG;uniform float uN,uC,uT,uEnv,uOver;
float f5(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(uH,uZ,1.-exp(-y*4.2));float s=max(dot(d,uS),0.);
c+=uSC*(pow(s,6.)*.07+pow(s,48.)*.16+pow(s,420.)*.6)*(1.-uN)*(1.-uOver*.8);
if(uEnv<.5){c+=uSC*smoothstep(.99968,.99985,s)*26.*(1.-uN)*(1.-uOver);}
float m=max(dot(d,uM),0.);c+=vec3(.5,.62,.95)*(pow(m,90.)*.06+pow(m,900.)*.18)*uN*(1.-uOver*.8);
if(uN>.01&&uEnv<.5){vec3 mx=normalize(cross(vec3(0,1,0),uM)),my=cross(uM,mx);vec2 q=vec2(dot(d,mx),dot(d,my))/.034;float r=length(q);if(m>.9&&r<1.1){float cr=.72+.4*f5(q*2.3+4.)-.35*smoothstep(.45,.7,f5(q*1.3+9.));c=mix(c,vec3(.95,.97,1.)*cr*1.9*sqrt(max(1.-r*r,0.))+.05,smoothstep(1.,.95,r)*uN*(1.-uOver));}
 vec3 a=abs(d);vec2 p=(a.x>a.y&&a.x>a.z?d.yz/a.x:a.y>a.z?d.xz/a.y:d.xy/a.z)*120.;vec2 i=floor(p),f=fract(p);float h=h21(i);vec2 o=h22(i+7.)*.6+.2;float st=smoothstep(.16,.0,length(f-o))*step(.93,h)*(h-.93)*14.;st*=.7+.3*sin(uT*3.+h*99.);c+=vec3(.8,.9,1.)*st*1.8*uN*smoothstep(0.,.25,d.y)*(1.-uOver);c+=vec3(.10,.11,.2)*.35*smoothstep(.45,.9,f5(d.xz*3.+d.y*2.))*uN*smoothstep(.1,.5,d.y)*(1.-uOver);}
if(d.y>.015){vec2 p=d.xz/(d.y+.12)*1.15+uT*vec2(.006,.003);float n=f5(p),k=smoothstep(.62-uC*.42,.95-uC*.3,n+.12*f5(p*3.));float n2=f5(p+uS.xz*.16*(1.-uN)+uM.xz*.12*uN);float li=clamp(.55+(n-n2)*2.6,0.,1.3);vec3 lit=mix(uH*1.15+uSC*.34*(1.-uN),uH*.9+vec3(.03,.04,.07),uN);vec3 dk=mix(uZ,uH,.55)*.55;vec3 cc=mix(dk,lit,li)*(1.-uOver*.45);cc+=uSC*pow(s,10.)*.4*(1.-k)*(1.-uN);c=mix(c,cc,k*smoothstep(.015,.16,d.y)*.96);}
if(d.y<0.)c=mix(uH,uG,smoothstep(0.,-.25,d.y));gl_FragColor=vec4(c,1.);}`;
class Sky{constructor(scale=440){const u=this.u={uZ:{value:V3()},uH:{value:V3()},uS:{value:V3()},uM:{value:V3()},uSC:{value:V3()},uG:{value:V3(.05,.05,.04)},uN:{value:0},uC:{value:.4},uT:{value:0},uEnv:{value:0},uOver:{value:0}};
  const mk=env=>new T.ShaderMaterial({uniforms:{...u,uEnv:{value:env}},vertexShader:'varying vec3 vD;void main(){vD=(modelMatrix*vec4(position,0.)).xyz;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(normalize(vD)*'+(1).toFixed(1)+',1.);gl_Position=p.xyww;}',fragmentShader:SKYF,side:T.BackSide,depthWrite:false,fog:false,toneMapped:false});
  this.mesh=new T.Mesh(new T.IcosahedronGeometry(1,4),mk(0));this.mesh.frustumCulled=false;this.mesh.renderOrder=-10;this.es=new T.Scene();const e=new T.Mesh(this.mesh.geometry,mk(1));e.frustumCulled=false;this.es.add(e);this.last=-9;this.st=null}
 /* tint: צבעי שמיים של עיר מסוימת, over: כיסוי עננים 0..1 */
 set(h,over=0,tint=null,k=.4){const s=this.st=sunAt(h),u=this.u,day=1-s.night;let z=s.zen.slice(),o=s.hor.slice();if(tint){const a=new T.Color(tint[0]),b=new T.Color(tint[1]),lum=c=>c[0]*.3+c[1]*.59+c[2]*.11;[[z,a],[o,b]].forEach(([c,t])=>{const l=lum(c),q=[t.r,t.g,t.b],tl=lum(q)||1;for(let i=0;i<3;i++)c[i]=mixn(c[i],q[i]*l/tl,k)})}
  const g=(z[1]+o[1])*.42;[z,o].forEach((c,q)=>{for(let i=0;i<3;i++)c[i]=mixn(c[i],g*(q?1.02:.86)*[.93,1,1.08][i],over*.85)*(1-over*.42)});
  this.zen=z;this.hor=o;u.uZ.value.fromArray(z);u.uH.value.fromArray(o);u.uS.value.copy(s.sun);u.uM.value.copy(s.moon);u.uSC.value.fromArray(s.col).multiplyScalar(day?s.int*1.3:0);u.uN.value=s.night;u.uC.value=.34+over*.75;u.uOver.value=over;s.over=over;s.lit=s.int*(1-over*.72);return s}
 env(scene,force){const s=this.st,k=s.e*3+s.over*2+(this.zen[0]+this.hor[2])*.5;if(!force&&Math.abs(k-this.last)<.09)return;this.last=k;if(!this.pm)this.pm=new T.PMREMGenerator(ren);const o=this.rt;this.rt=this.pm.fromScene(this.es,.02,.1,10);scene.environment=this.rt.texture;if(o)o.dispose()}}

/* ===== השתקפות מישורית ===== */
const Planar={rt:null,cam:new T.PerspectiveCamera(),on:false,y:0,k:1,hide:[],every:1,n:0,
 update(scene,cam){if(!this.on||!Q.refl||!ok){U.uRefP.value.x=0;return}const y=this.y;if(cam.position.y<y+.05){U.uRefP.value.x=0;return}U.uRefP.value.set(this.k,y,0,0);if(this.n++%this.every)return;
  const sz=ren.getDrawingBufferSize(new T.Vector2()),w=Math.max(64,Math.round(sz.x*rs*Q.refl)),h=Math.max(64,Math.round(sz.y*rs*Q.refl));if(!this.rt||this.rt.width!==w||this.rt.height!==h){this.rt&&this.rt.dispose();this.rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})}
  const c=this.cam,f=V3(0,0,-1).applyQuaternion(cam.quaternion),up=V3(0,1,0).applyQuaternion(cam.quaternion);c.position.copy(cam.position);c.position.y=2*y-cam.position.y;c.up.set(up.x,-up.y,up.z);f.y*=-1;c.lookAt(c.position.clone().add(f));c.far=cam.far;c.updateMatrixWorld();c.projectionMatrix.copy(cam.projectionMatrix);
  const M=U.uReflM.value;M.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);M.multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  const pl=new T.Plane(V3(0,1,0),-y+.02).applyMatrix4(c.matrixWorldInverse),cp=new T.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),p=c.projectionMatrix.elements,q=new T.Vector4((Math.sign(cp.x)+p[8])/p[0],(Math.sign(cp.y)+p[9])/p[5],-1,(1+p[10])/p[14]);cp.multiplyScalar(2/cp.dot(q));p[2]=cp.x;p[6]=cp.y;p[10]=cp.z+1-.003;p[14]=cp.w;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  const vis=this.hide.map(o=>o.visible);this.hide.forEach(o=>o.visible=false);const a=ren.shadowMap.autoUpdate;ren.shadowMap.autoUpdate=false;U.uRefP.value.x=0;const keep=U.uRefl.value;U.uRefl.value=null;c.layers.mask=cam.layers.mask;c.layers.disable(3);ren.setRenderTarget(this.rt);ren.clear();ren.render(scene,c);U.uRefl.value=this.rt.texture;U.uRefP.value.x=this.k;ren.shadowMap.autoUpdate=a;this.hide.forEach((o,i)=>o.visible=vis[i])}};

/* ===== אחרי־עיבוד ===== */
const look={exp:1,bloom:.03,glow:.4,vol:1,ao:1,fogH:.018,fogY:0,fogF:.09,sat:1.06,con:1.06,lift:[.0,.002,.008],gain:[1.03,1,.96],shad:[.94,1,1.07],vig:.32,ca:.00025,grain:.03,dof:0,focus:8,rain:0,hurt:0,fear:0,tint:[1,1,1]};
let rs=1,tg=null,W=0,H=0,MT={},ema=16,tune=0,auto=true;
const COMMON=`varying vec2 vUv;uniform sampler2D tD;uniform mat4 uIP;uniform vec2 uR;
vec3 vp(vec2 u){float d=texture2D(tD,u).x;vec4 q=uIP*vec4(vec3(u,d)*2.-1.,1.);return q.xyz/q.w;}float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
function mats(){const q=Q;Object.values(MT).forEach(m=>m.dispose());
 MT.av=fs(COMMON+`
#include <packing>
uniform mat4 uIV,uSM;uniform sampler2D tS;uniform vec3 uCP,uLD,uLC,uFC;uniform float uHas,uF,uFH,uFY,uFr,uAO,uG,uCv;uniform vec4 uPL[8];uniform vec3 uPC[8];uniform int uNP;uniform vec4 uCave;
void main(){vec3 p=vp(vUv);float dep=-p.z;vec3 dx=vp(vUv+vec2(uR.x,0)),ex=vp(vUv-vec2(uR.x,0)),dy=vp(vUv+vec2(0,uR.y)),ey=vp(vUv-vec2(0,uR.y));vec3 a=abs(dx.z-p.z)<abs(ex.z-p.z)?dx-p:p-ex,b=abs(dy.z-p.z)<abs(ey.z-p.z)?dy-p:p-ey;vec3 n=normalize(cross(a,b));
float j=ign(gl_FragCoord.xy+uFr*5.588238),oc=0.;if(uAO>0.&&dep<90.){float rad=mix(.55,1.6,clamp(dep/30.,0.,1.)),rs=rad/dep*.9;for(int i=0;i<AON;i++){float fi=(float(i)+j)/float(AON),an=fi*17.3+j*6.283;vec2 o=vec2(cos(an),sin(an)*uR.y/uR.x)*sqrt(fi)*min(rs,.12);o.y=sin(an)*(uR.y/uR.x)*sqrt(fi)*min(rs,.12);vec3 s=vp(vUv+o)-p;float l=length(s);oc+=max(dot(s/max(l,1e-4),n)-.12,0.)*smoothstep(rad*1.6,rad*.2,l);}oc=clamp(1.-oc/float(AON)*2.6*uAO,0.,1.);oc=mix(oc,1.,smoothstep(50.,90.,dep));}else oc=1.;
vec3 w=(uIV*vec4(p,1.)).xyz,rd=w-uCP;float D=length(rd);rd/=D;float M=min(D,uF),st=M/float(VST),t=st*j;vec3 v=vec3(0);float c=dot(rd,uLD),g=uG;float ph=mix(.08,(1.-g*g)/(4.*3.1416*pow(1.+g*g-2.*g*c,1.5)),.85);float tr=1.;
for(int i=0;i<VST;i++){vec3 q=uCP+rd*t;float de=uFr*0.+uFH*exp(-max(q.y-uFY,0.)*uCv);vec3 cv=(q-uCave.xyz)/vec3(uCave.w,uCave.w*.55,uCave.w);de*=mix(1.,.35,step(length(cv),.9));float li=1.;if(uHas>.5){vec4 s=uSM*vec4(q,1.);s.xyz/=s.w;if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.&&s.z<1.)li=step(s.z-.0015,unpackRGBAToDepth(texture2D(tS,s.xy)));}float ab=exp(-de*st);v+=tr*(1.-ab)*(uLC*ph*li*3.2+uFC*(.55-.5*step(length(cv),.95)));tr*=ab;t+=st;}
for(int i=0;i<8;i++){if(i>=uNP)break;vec3 q=uCP-uPL[i].xyz;float bb=dot(rd,q),cc=dot(q,q)-bb*bb,h=sqrt(max(cc,.012));float I=(atan((D+bb)/h)-atan(bb/h))/h;v+=uPC[i]*I*uFH*.35*smoothstep(uPL[i].w*1.2,0.,sqrt(cc));}
if(any(isnan(v))||any(isinf(v)))v=vec3(0);gl_FragColor=vec4(min(v,vec3(40.)),oc);}`,{tD:{value:null},tS:{value:null},uIP:{value:new T.Matrix4()},uIV:{value:new T.Matrix4()},uSM:{value:new T.Matrix4()},uR:{value:new T.Vector2()},uCP:{value:V3()},uLD:{value:V3()},uLC:{value:V3()},uFC:{value:V3()},uHas:{value:0},uF:{value:90},uFH:{value:.02},uFY:{value:0},uFr:{value:0},uAO:{value:1},uG:{value:.72},uCv:{value:.09},uPL:{value:Array.from({length:8},()=>new T.Vector4())},uPC:{value:Array.from({length:8},()=>V3())},uNP:{value:0},uCave:U.uCave},{AON:q.ao,VST:q.vol});
 MT.bl=fs(COMMON+`uniform sampler2D tI;uniform vec2 uD;void main(){vec4 c=texture2D(tI,vUv);float z=-vp(vUv).z,w=1.;vec4 s=c;for(int i=1;i<4;i++){for(int k=-1;k<2;k+=2){vec2 u=vUv+uD*float(i*k)*1.4;float q=-vp(u).z;float m=exp(-abs(q-z)/(.04*z+.05))*(1.-float(i)*.2);s+=texture2D(tI,u)*m;w+=m;}}gl_FragColor=s/w;}`,{tI:{value:null},tD:{value:null},uIP:{value:new T.Matrix4()},uR:{value:new T.Vector2()},uD:{value:new T.Vector2()}});
 /* מיזוג AO ואור נפחי לתמונת ה-HDR לפני ה-bloom */
 MT.mg=fs(`varying vec2 vUv;uniform sampler2D tI,tV;uniform float uVol;void main(){vec3 c=texture2D(tI,vUv).rgb;vec4 v=texture2D(tV,vUv);if(any(isnan(c))||any(isinf(c)))c=vec3(0);float l=dot(c,vec3(.3,.59,.11));c=min(c,vec3(60.));c*=mix(v.a,1.,smoothstep(1.2,3.,l));gl_FragColor=vec4(c+v.rgb*uVol,1.);}`,{tI:{value:null},tV:{value:null},uVol:{value:1}});
 MT.dn=fs(`varying vec2 vUv;uniform sampler2D tI;uniform vec2 uP;uniform float uK;vec3 s(vec2 o){vec3 c=texture2D(tI,vUv+o*uP).rgb;if(uK>.5)c/=1.+max(c.r,max(c.g,c.b))*.06;return c;}void main(){vec3 a=s(vec2(0))*.125+(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125+(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,2))+s(vec2(0,-2)))*.0625+(s(vec2(-2,-2))+s(vec2(2,-2))+s(vec2(-2,2))+s(vec2(2,2)))*.03125;gl_FragColor=vec4(a,1.);}`,{tI:{value:null},uP:{value:new T.Vector2()},uK:{value:0}});
 MT.up=fs(`varying vec2 vUv;uniform sampler2D tI;uniform vec2 uP;uniform float uA;void main(){vec3 c=vec3(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=texture2D(tI,vUv+vec2(x,y)*uP).rgb*float((2-abs(x))*(2-abs(y)));gl_FragColor=vec4(c/16.,uA);}`,{tI:{value:null},uP:{value:new T.Vector2()},uA:{value:.6}});MT.up.transparent=true;MT.up.blending=T.NormalBlending;
 MT.co=fs(COMMON+NOISE+`uniform sampler2D tI,tB,tB2;uniform float uExp,uBl,uGl,uSat,uCon,uVig,uCA,uDof,uFoc,uT,uRn,uHurt,uFear;uniform vec3 uLift,uGain,uShad,uTint;
vec3 aces(vec3 v){v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
void main(){vec2 u=vUv;if(uRn>.01){float as=uR.y/uR.x;for(int k=0;k<2;k++){vec2 g=vec2(u.x/as,u.y)*(7.+float(k)*6.);float cx=floor(g.x);g.y+=uT*(.12+.3*h21(vec2(cx,k)))*float(1-k);vec2 i=floor(g),f=fract(g)-.5;vec2 h=h22(i+float(k)*31.);float lf=fract(uT*.16+h.x*7.);float r=.16*h.y*step(1.-uRn*.38,h.x)*(1.-lf);vec2 d=f-(h-.5)*.5;float l=length(d);if(l<r)u-=d*(1.-l/r)*.22;}}
vec2 e=u-.5;float r2=dot(e,e);vec2 ca=e*r2*(uCA*22.+uFear*.05);vec3 c=vec3(texture2D(tI,u+ca).r,texture2D(tI,u).g,texture2D(tI,u-ca).b);vec3 b=texture2D(tB,u).rgb;
if(uDof>.001){float z=-vp(u).z;float k=clamp(abs(z-uFoc)/max(uFoc,1.)-.12,0.,1.)*uDof;c=mix(c,texture2D(tB2,u).rgb,clamp(k*1.3,0.,.96));}
c=mix(c,b,uBl);c+=max(b-.55,0.)*uGl*.22;c*=uExp*uTint;c*=mix(1.,1.-smoothstep(.05,.62,r2*1.25),uVig);c=aces(c*.92);c=pow(c,vec3(1./2.2));
c=c*uGain+uLift*(1.-c);float l=dot(c,vec3(.2126,.7152,.0722));c*=mix(uShad,vec3(1),smoothstep(0.,.55,l));c=mix(vec3(l),c,uSat*(1.-uFear*.55));c=mix(vec3(.46),c,uCon);c=mix(c,vec3(.55,.02,.02)*(l+.25),uHurt*smoothstep(.06,.4,r2));gl_FragColor=vec4(clamp(c,0.,1.),dot(c,vec3(.3,.59,.11)));}`,{tI:{value:null},tB:{value:null},tB2:{value:null},tD:{value:null},uIP:{value:new T.Matrix4()},uR:{value:new T.Vector2()},uExp:{value:1},uBl:{value:.05},uGl:{value:.5},uSat:{value:1},uCon:{value:1},uVig:{value:.3},uCA:{value:0},uDof:{value:0},uFoc:{value:8},uT:{value:0},uRn:{value:0},uHurt:{value:0},uFear:{value:0},uLift:{value:V3()},uGain:{value:V3()},uShad:{value:V3()},uTint:{value:V3()}});
 MT.aa=fs(NOISE+`varying vec2 vUv;uniform sampler2D tI;uniform vec2 uR;uniform float uT,uGr;void main(){vec3 m=texture2D(tI,vUv).rgb;vec4 nw=texture2D(tI,vUv+vec2(-1,-1)*uR),ne=texture2D(tI,vUv+vec2(1,-1)*uR),sw=texture2D(tI,vUv+vec2(-1,1)*uR),se=texture2D(tI,vUv+vec2(1,1)*uR);vec3 L=vec3(.3,.59,.11);float lm=dot(m,L),a=dot(nw.rgb,L),b=dot(ne.rgb,L),c=dot(sw.rgb,L),d=dot(se.rgb,L);float mn=min(lm,min(min(a,b),min(c,d))),mx=max(lm,max(max(a,b),max(c,d)));vec3 o=m;if(mx-mn>max(.04,mx*.1)){vec2 dr=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float rd=max((a+b+c+d)*.03125,.0078);dr=clamp(dr/(min(abs(dr.x),abs(dr.y))+rd),-8.,8.)*uR;vec3 A=.5*(texture2D(tI,vUv+dr*(1./3.-.5)).rgb+texture2D(tI,vUv+dr*(2./3.-.5)).rgb),B=A*.5+.25*(texture2D(tI,vUv-dr*.5).rgb+texture2D(tI,vUv+dr*.5).rgb);float l=dot(B,L);o=l<mn||l>mx?A:B;}else{o=m+(m-.25*(nw.rgb+ne.rgb+sw.rgb+se.rgb))*.28;}
float g=h21(vUv*vec2(1931.,1087.)+fract(uT)*91.)-.5;o+=g*uGr*(1.-.6*dot(o,L));gl_FragColor=vec4(o,1.);}`,{tI:{value:null},uR:{value:new T.Vector2()},uT:{value:0},uGr:{value:.03}})}
function targets(){const s=ren.getDrawingBufferSize(new T.Vector2()),w=Math.max(2,Math.round(s.x*rs)),h=Math.max(2,Math.round(s.y*rs));if(tg&&W===w&&H===h)return;if(tg){tg.hdr.depthTexture.dispose();tg.hdr.dispose();tg.mg.dispose();tg.a.dispose();tg.b.dispose();tg.ldr.dispose();tg.dn.concat(tg.up).forEach(t=>t.dispose())}W=w;H=h;const hf={type:T.HalfFloatType,depthBuffer:false},hw=w>>1||1,hh=h>>1||1;tg={hdr:new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:Q.ms}),mg:new T.WebGLRenderTarget(w,h,hf),a:new T.WebGLRenderTarget(hw,hh,hf),b:new T.WebGLRenderTarget(hw,hh,hf),ldr:new T.WebGLRenderTarget(w,h,{depthBuffer:false}),dn:[],up:[]};const d=new T.DepthTexture(w,h);d.type=T.UnsignedIntType;tg.hdr.depthTexture=d;let x=w,y=h;for(let i=0;i<Q.blm&&Math.min(x,y)>8;i++){x=x>>1||1;y=y>>1||1;tg.dn.push(new T.WebGLRenderTarget(x,y,hf))}}
/* אורות מקומיים לערפל: משתמשים בכל PointLight/SpotLight בסצנה */
const vl=[];let scanN=0,scanS=null;
function post(scene,cam,out,sun){const p=look,u=MT.av.uniforms,dp=tg.hdr.depthTexture;cam.updateMatrixWorld();
 u.tD.value=dp;u.uIP.value.copy(cam.projectionMatrixInverse);u.uIV.value.copy(cam.matrixWorld);u.uR.value.set(1/W,1/H);u.uCP.value.setFromMatrixPosition(cam.matrixWorld);u.uAO.value=p.ao;u.uFH.value=p.fogH;u.uFY.value=p.fogY;u.uCv.value=p.fogF;u.uFr.value=(u.uFr.value+1)%8;
 const fc=scene.fog?scene.fog.color:null;u.uFC.value.set(fc?fc.r:0,fc?fc.g:0,fc?fc.b:0);if(sun&&sun.visible){u.uLD.value.copy(sun.position).sub(sun.target.position).normalize();const I=sun.intensity;u.uLC.value.set(sun.color.r*I,sun.color.g*I,sun.color.b*I);const m=sun.shadow&&sun.shadow.map;u.uHas.value=m?1:0;if(m){u.tS.value=m.texture;u.uSM.value.copy(sun.shadow.matrix)}}else{u.uLC.value.set(0,0,0);u.uHas.value=0}
 if(scanS!==scene||scanN++%20===0){scanS=scene;vl.length=0;scene.traverseVisible(o=>{if(o.isPointLight||o.isSpotLight&&!o.userData.noVol)vl.push(o)})}const cp=u.uCP.value,tp=V3();const arr=vl.filter(l=>l.intensity>0).map(l=>{const q=V3().setFromMatrixPosition(l.matrixWorld);return[l,q,q.distanceToSquared(cp)]}).sort((a,b)=>a[2]-b[2]).slice(0,8);arr.forEach(([l,q],i)=>{u.uPL.value[i].set(q.x,q.y,q.z,l.distance||30);const k=l.intensity*(l.userData.vol??1);u.uPC.value[i].set(l.color.r*k,l.color.g*k,l.color.b*k)});u.uNP.value=arr.length;
 pass(MT.av,tg.a);const b=MT.bl.uniforms;b.tD.value=dp;b.uIP.value.copy(cam.projectionMatrixInverse);b.tI.value=tg.a.texture;b.uD.value.set(2/W,0);pass(MT.bl,tg.b);b.tI.value=tg.b.texture;b.uD.value.set(0,2/H);pass(MT.bl,tg.a);
 const m=MT.mg.uniforms;m.tI.value=tg.hdr.texture;m.tV.value=tg.a.texture;m.uVol.value=p.vol;pass(MT.mg,tg.mg);
 let src=tg.mg;tg.dn.forEach((t,i)=>{const d=MT.dn.uniforms;d.tI.value=src.texture;d.uP.value.set(1/src.width,1/src.height);d.uK.value=i?0:1;pass(MT.dn,t);src=t});
 const ac=ren.autoClear;ren.autoClear=false;for(let i=tg.dn.length-1;i>0;i--){const t=tg.dn[i-1],s=tg.dn[i],q=MT.up.uniforms;q.tI.value=s.texture;q.uP.value.set(1/s.width,1/s.height);q.uA.value=i===1?.72:.58;pass(MT.up,t)}ren.autoClear=ac;
 const c=MT.co.uniforms;c.tI.value=tg.mg.texture;c.tB.value=tg.dn[0].texture;c.tB2.value=(tg.dn[1]||tg.dn[0]).texture;c.tD.value=dp;c.uIP.value.copy(cam.projectionMatrixInverse);c.uR.value.set(1/W,1/H);c.uExp.value=p.exp;c.uBl.value=p.bloom;c.uGl.value=p.glow;c.uSat.value=p.sat;c.uCon.value=p.con;c.uVig.value=p.vig;c.uCA.value=p.ca;c.uDof.value=p.dof;c.uFoc.value=p.focus;c.uT.value=U.uTime.value;c.uRn.value=p.rain;c.uHurt.value=p.hurt;c.uFear.value=p.fear;c.uLift.value.fromArray(p.lift);c.uGain.value.fromArray(p.gain);c.uShad.value.fromArray(p.shad);c.uTint.value.fromArray(p.tint);pass(MT.co,tg.ldr);
 const a=MT.aa.uniforms;a.tI.value=tg.ldr.texture;a.uR.value.set(1/W,1/H);a.uT.value=U.uTime.value;a.uGr.value=p.grain;pass(MT.aa,out||null)}
/* מתאים את הרזולוציה לקצב הפריימים, כדי שהמשחק יישאר חלק */
let lastT=0;function pace(){const n=performance.now(),d=n-lastT;lastT=n;if(!auto||d>400||d<2)return;ema+=(d-ema)*.05;if((tune+=d)<2500)return;tune=0;if(ema>27&&rs>.5){rs=Math.max(.5,rs-.14)}else if(ema<17.6&&rs<1)rs=Math.min(1,rs+.07)}
const api={L,U,look,Sky,Planar,patch,mat,NOISE,sunAt,ss,cl,mix:mixn,TIERS,get ok(){return ok},get tier(){return qi},get Q(){return Q},get scale(){return rs},set scale(v){rs=v;auto=false},set auto(v){auto=v},get ema(){return ema},
 init(r,o={}){ren=r;const gl=r.getContext();ok=!!(r.capabilities.isWebGL2&&(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')));r.toneMapping=T.NoToneMapping;if(!ok){r.outputEncoding=T.sRGBEncoding;return false}gl.getExtension('OES_texture_float_linear');fscam=new T.OrthographicCamera(-1,1,1,-1,0,1);fsscene=new T.Scene();fsq=new T.Mesh(new T.PlaneGeometry(2,2));fsq.frustumCulled=false;fsscene.add(fsq);this.quality(o.q??this.guess(),1);return true},
 guess(){let g='';try{const gl=ren.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');g=e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):''}catch(e){}const mob=matchMedia('(pointer:coarse)').matches;if(/swiftshader|llvmpipe|software/i.test(g))return 0;if(mob)return/apple|adreno \(tm\) [78]|mali-g7[1-9]|xclipse/i.test(g)?1:0;if(/nvidia|radeon rx|radeon pro|apple m|arc/i.test(g))return 2;return 1},
 quality(i,first){const was=Q.tex;qi=cl(i|0,0,3);Q=TIERS[qi];ren.setPixelRatio(Math.min(devicePixelRatio||1,Q.pr)*(Q.pr<1?Q.pr:1));if(first||was!==Q.tex)lab(Q.tex);mats();if(tg){W=0}rs=1;tune=0;ema=16},
 shadow(l,half){l.castShadow=true;l.shadow.mapSize.set(Q.sh,Q.sh);l.shadow.map&&(l.shadow.map.dispose(),l.shadow.map=null);const c=l.shadow.camera;c.left=c.bottom=-half;c.right=c.top=half;c.near=1;c.far=260;c.updateProjectionMatrix();l.shadow.bias=-.0006;l.shadow.normalBias=half/Q.sh*3.2;l.userData.half=half},
 /* מצמיד את מצלמת הצל לרשת הפיקסלים, כדי שהצללים לא ירצדו כשזזים */
 follow(l,dir,x,y,z,dist=110){const h=l.userData.half||40,tx=2*h/Q.sh,r=V3(0,1,0).cross(dir).normalize(),u=dir.clone().cross(r),p=V3(x,y,z),a=Math.round(p.dot(r)/tx)*tx-p.dot(r),b=Math.round(p.dot(u)/tx)*tx-p.dot(u);p.addScaledVector(r,a).addScaledVector(u,b);l.target.position.copy(p);l.position.copy(p).addScaledVector(dir,dist)},
 render(scene,cam,sun,out){if(!ok){ren.render(scene,cam);return}pace();targets();ren.toneMapping=T.NoToneMapping;const au=ren.shadowMap.autoUpdate;Planar.update(scene,cam);ren.setRenderTarget(tg.hdr);ren.render(scene,cam);ren.shadowMap.autoUpdate=au;post(scene,cam,out,sun);ren.setRenderTarget(null)}};
return api})();
