/* אור נפחי (Volumetric Light): רואים את האור עצמו באוויר. אלומות מתחת לפנסי הרחוב, לפני הרכבים ובמועדון,
   וקרני שמש שנשברות בין עצים ובניינים. בגשם ובאובך האלומות חזקות יותר. אין כאן התנגשויות ואין אורות נוספים, רק ציור */
import {THREE,G,smooth,clamp} from './core.js';import {HQ} from './build.js';import * as W from './world.js';
const all=[];
/* חרוט לאורך ציר y: y=0 במקור האור, y=-1 בקצה. הקצוות רכים כי הבהירות נקבעת לפי עובי האוויר שהמבט חוצה */
function mat(color,{far=130,fall=1.3,near=3.5}={}){const m=new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(color)},k:{value:0},t:W.U.time},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,
 vertexShader:`attribute float h;varying float vh,vf;varying vec3 vn,vv,va;varying vec3 wp;
void main(){vec3 p=position,n=normal,a=vec3(0.,1.,0.);
#ifdef AXZ
a=vec3(0.,0.,1.);
#endif
mat4 M=modelMatrix;
#ifdef USE_INSTANCING
M=M*instanceMatrix;
#endif
vec4 w=M*vec4(p,1.);wp=w.xyz;vn=mat3(M)*n;va=normalize(mat3(M)*a);vv=cameraPosition-w.xyz;float d=length(vv);vh=h;vf=(1.-smoothstep(${(far*.45).toFixed(1)},${far.toFixed(1)},d))*smoothstep(${(near*.3).toFixed(1)},${near.toFixed(1)},d);gl_Position=vf<=0.&&d>10.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform vec3 c;uniform float k,t;varying float vh,vf;varying vec3 vn,vv,va,wp;
void main(){vec3 v=normalize(vv),s=v-va*dot(v,va);float l=length(s);vec3 n=normalize(vn-va*dot(vn,va));float e=clamp(dot(n,s/max(l,.001)),0.,1.);
float dust=.86+.14*sin(wp.x*1.9+t*.5+sin(wp.y*2.3-t*.35)*1.4)*sin(wp.z*1.7-t*.4+wp.y);
float a=e*e*pow(1.-vh,${fall.toFixed(2)})*smoothstep(0.,.03,vh)*smoothstep(.02,.35,l)*vf*k*dust;if(a<.002)discard;gl_FragColor=vec4(c*a,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});all.push(m);return m}
function cone(r0,r1,len,seg=20){const g=new THREE.CylinderGeometry(r0,r1,len,seg,1,true).translate(0,-len/2,0),p=g.attributes.position,h=new Float32Array(p.count);for(let i=0;i<p.count;i++)h[i]=-p.getY(i)/len;g.setAttribute('h',new THREE.BufferAttribute(h,1));g.deleteAttribute('uv');return g}
/* ---------- פנסי רחוב ---------- */
let lampM;const lampSets=[];
export function lamps(scene,L,ground){lampM=lampM||mat('#ffc27c',{far:120,fall:1.15,near:11});const im=new THREE.InstancedMesh(cone(.2,3,7.25),lampM,L.length),o=new THREE.Object3D();L.forEach(([x,z],i)=>{o.position.set(x,ground(x,z)+7.42,z);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.frustumCulled=false;im.renderOrder=4;im.visible=false;scene.add(im);lampSets.push(im)}
/* ---------- רכבים ---------- */
let carM;const geos={};
export function carBeam(k,g,lamp){if(!geos[k]){g.updateMatrixWorld(true);let X=0,Z=-9,Y=0,n=0;const v=new THREE.Vector3;g.traverse(m=>{if(!m.isMesh||m.material!=lamp)return;const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);if(v.z<.5)continue;X=Math.max(X,Math.abs(v.x));Z=Math.max(Z,v.z);Y+=v.y;n++}});if(!n)return null;Y/=n;
  const one=cone(.09,1.5,13).rotateX(-Math.PI/2),P=[],N=[],H=[],I=[];for(const s of[-1,1]){const b=P.length/3,p=one.attributes.position,q=one.attributes.normal;for(let i=0;i<p.count;i++){const z=p.getZ(i);P.push(p.getX(i)+s*(X*.78+z*.02),p.getY(i)*.5+Y-z*.022,z+Z);N.push(q.getX(i),q.getY(i),q.getZ(i));H.push(one.attributes.h.getX(i))}for(let i=0;i<one.index.count;i++)I.push(one.index.getX(i)+b)}
  const u=geos[k]=new THREE.BufferGeometry;u.setAttribute('position',new THREE.Float32BufferAttribute(P,3));u.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));u.setAttribute('h',new THREE.Float32BufferAttribute(H,1));u.setIndex(I)}
 if(!carM){carM=mat('#fff0d4',{far:95,fall:1.7});carM.defines={AXZ:1}}const b=new THREE.Mesh(geos[k],carM);b.renderOrder=4;b.visible=false;b.castShadow=b.receiveShadow=false;return b}
/* ---------- מועדון ---------- */
const club=[];
export function spot(add,x,y,z,color,i){const m=mat(color,{far:60,fall:.9}),b=new THREE.Mesh(cone(.07,.95,5.3),m);b.position.set(x,y,z);b.renderOrder=4;b.userData.i=i;add(b);club.push(b)}
export function beamTick(){const n=G.night,hq=HQ.value>0,air=1+W.U.rain.value*.7+(G.weather=='haze'?.8:0),on=hq&&n>.03;for(const s of lampSets)s.visible=on;if(lampM)lampM.uniforms.k.value=n*.24*air;
 if(carM)carM.uniforms.k.value=n*.2*air;if(G.cars)for(const c of G.cars){const b=c.g.userData.beam;if(b)b.visible=on&&!!(c.driver||G.veh==c||c.v>1)}
 const k=hq&&G.zone?.club;for(const b of club){b.visible=!!k;if(!k)continue;const i=b.userData.i;b.rotation.set(Math.sin(G.t*.7+i*1.3)*.32,0,Math.cos(G.t*.55+i*2.1)*.34);b.material.uniforms.k.value=.34+.16*Math.sin(G.t*2.1+i*1.7)}}
/* ---------- קרני שמש ----------
   לוקחים רק את השמיים הבהירים שליד השמש, ומורחים אותם ממנה החוצה. מה שמסתיר את השמש משאיר פס צל באוויר */
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',mk=(f,un,o={})=>new THREE.ShaderMaterial({uniforms:{t:{value:null},s:{value:new THREE.Vector2},...un},vertexShader:VS,fragmentShader:'uniform sampler2D t;uniform vec2 s;varying vec2 u;'+f,depthTest:false,depthWrite:false,toneMapped:false,...o});
let sc,cm,q,mM,mB,mO,A,B;const v=new THREE.Vector3,f=new THREE.Vector3;
function init(){sc=new THREE.Scene;cm=new THREE.Camera;q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));q.frustumCulled=false;sc.add(q);const rt=()=>new THREE.WebGLRenderTarget(4,4,{depthBuffer:false,type:THREE.HalfFloatType});A=rt();B=rt();
 mM=mk('uniform float a,lo;void main(){vec3 c=min(texture2D(t,u).rgb,vec3(2.));float l=dot(c,vec3(.3,.5,.2)),d=length((u-s)*vec2(a,1.));gl_FragColor=vec4(vec3(smoothstep(lo,lo*1.5,l)*(1.-smoothstep(.08,.7,d))),1.);}',{a:{value:1},lo:{value:.6}});
 mB=mk('uniform float w;void main(){vec2 d=(s-u)*w/10.;float c=0.;for(int i=0;i<10;i++)c+=texture2D(t,clamp(u+d*float(i),0.,1.)).r*(1.-float(i)*.055);gl_FragColor=vec4(vec3(c/7.5),1.);}',{w:{value:1}});
 mO=mk('uniform vec3 c;uniform float k;uniform float a;void main(){float r=texture2D(t,u).r;r=min(r*1.7,1.);r=r*mix(r,1.,.45);gl_FragColor=vec4(c*r*k*(1.-smoothstep(.25,1.25,length((u-s)*vec2(a,1.)))),1.);}',{c:{value:new THREE.Color},k:{value:0},a:{value:1}},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcColorFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,transparent:true})}
/* כמה חזק עכשיו: 0 בלילה, בפנים, כשמעונן, או כשהשמש מחוץ לתמונה */
export function sunK(cam){if(!G.sky||G.capt||!HQ.value||G.zone?.dark)return 0;const d=G.sky.u.sun.value;if(d.y<.015)return 0;cam.getWorldDirection(f);if(f.dot(d)<.25)return 0;v.copy(cam.position).addScaledVector(d,1000).project(cam);const e=Math.max(Math.abs(v.x),Math.abs(v.y));return(1-smooth(1,1.5,e))*(1-G.night)*(1-clamp((G.sky.cloud-.3)*2.2))*smooth(.015,.1,d.y)*(1.15-.5*smooth(.25,.8,d.y))*(G.weather=='haze'?1.35:1)}
export function rays(ren,cam,src,to,w,h,hdr){const k=sunK(cam);if(k<.02)return;if(!sc)init();const W2=Math.max(8,w>>2),H2=Math.max(8,h>>2);if(A.width!=W2||A.height!=H2){A.setSize(W2,H2);B.setSize(W2,H2)}const ac=ren.autoClear;ren.autoClear=false;const go=(m,t,o)=>{m.uniforms.t.value=t;m.uniforms.s.value.set(v.x*.5+.5,v.y*.5+.5);q.material=m;ren.setRenderTarget(o);ren.render(sc,cm)};
 mM.uniforms.a.value=mO.uniforms.a.value=cam.aspect;mM.uniforms.lo.value=hdr?.5:.62;go(mM,src,A);mB.uniforms.w.value=.92;go(mB,A.texture,B);mB.uniforms.w.value=.09;go(mB,B.texture,A);
 const c=mO.uniforms.c.value.copy(G.sky.u.sc.value),m=Math.max(c.r,c.g,c.b,.01);c.multiplyScalar(1/m);if(!hdr)c.convertLinearToSRGB();mO.uniforms.k.value=k*(hdr?.8:.5);go(mO,A.texture,to);ren.autoClear=ac}
/* אותו דבר כשלב בתוך העיבוד של איכות גבוהה */
export class Rays{constructor(cam){this.cam=cam;this.enabled=true;this.needsSwap=false;this.clear=false;this.renderToScreen=false}setSize(){}dispose(){}render(ren,w,read){rays(ren,this.cam,read.texture,read,read.width,read.height,true)}}
