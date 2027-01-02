/* השתקפות אמיתית (Planar Reflections): מציירים את העולם הפוך מתחת למישור אחד, וכל משטח רטוב או מבריק קורא משם.
   תמיד מישור אחד בלבד: רצפת השיש שעומדים עליה, הכביש הרטוב או הים. כשאין מה לשקף, העלות אפס.
   כאן גם הגשם שיורד לפעמים */
import {THREE,G,S,rand,smooth} from './core.js';import {Reflector} from 'three/addons/objects/Reflector.js';import {HQ} from './build.js';import * as W from './world.js';
const U={tR:{value:null},rM:{value:new THREE.Matrix4},rOn:{value:0},rY:{value:0},rT:{value:0},rRain:{value:0}};
const PARS=`
#ifndef REFL
#define REFL
uniform sampler2D tR;uniform mat4 rM;uniform float rOn,rY,rT,rRain;varying vec3 vRp;
float rh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
/* טבעות של טיפות בשלוליות */
vec2 drops(vec2 p){vec2 r=vec2(0.);for(int i=0;i<2;i++){vec2 q=p*(2.1+float(i)*1.3)+float(i)*7.7,c=floor(q);float h=rh(c),t=fract(rT*(.9+h*.5)+h*9.);vec2 d=fract(q)-.5-(vec2(rh(c+3.),rh(c+8.))-.5)*.4;float l=length(d),w=l-t*.42;r+=d/max(l,.01)*sin(w*60.)*smoothstep(.07,0.,abs(w))*(1.-t);}return r;}
#endif
`;
/* k: כמה המשטח משקף, l: כמה ההשתקפות מטושטשת, d: כמה הגלים מזיזים אותה */
export function reflective(s,k,l='0.',d='.05',boost='.06'){for(const q in U)s.uniforms[q]=U[q];
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRp;').replace('#include <project_vertex>','#include <project_vertex>\n{vec4 rp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nrp=instanceMatrix*rp;\n#endif\nvRp=(modelMatrix*rp).xyz;}');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+PARS).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 {float rk=rOn*(${k})*step(abs(vRp.y-rY),.5);if(rk>.01){vec3 rn=inverseTransformDirection(normal,viewMatrix);vec4 q=rM*vec4(vRp,1.);vec2 u=q.xy/q.w+rn.xz*${d};float nv=clamp(dot(normalize(vViewPosition),(viewMatrix*vec4(0.,1.,0.,0.)).xyz),0.,1.),F=.04+${boost}+.9*pow(1.-nv,4.);reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,min(textureLod(tR,clamp(u,.002,.998),${l}).rgb,vec3(6.))*F,rk);}}`)}
/* רצפות פנים מבריקות שנרשמו */
export const floors=[];
const BL=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);BL.needsUpdate=true;U.tR.value=BL;let R=null,n=0,inv=new THREE.Matrix4;
function make(){R=new Reflector(new THREE.PlaneGeometry(1,1),{textureWidth:64,textureHeight:64,clipBias:.0005,multisample:0});R.rotation.x=-Math.PI/2;const t=R.getRenderTarget();t.texture.generateMipmaps=true;t.texture.minFilter=THREE.LinearMipmapLinearFilter}
function pick(high){const c=G.cam.position;let b=null;for(const f of floors)if(c.x>f.x0-3&&c.x<f.x1+3&&c.z>f.z0-3&&c.z<f.z1+3&&c.y>f.y+.1&&c.y<f.y+9&&(!b||f.y>b.y))b=f;if(b)return[b.y,1];
 if(G.zone?.dark||G.zone&&!G.zone.pent&&c.y<-5)return null;const w=W.U.wet.value;if(w>.05&&c.y>.3&&c.y<40)return[0,smooth(.05,.3,w)];
 if(high&&W.AR.id=='eil')return !G.wet?.deep&&c.y>-.5&&c.y<30&&c.z>8970?[-.5,1]:null;if(high&&W.AR.id!='jer'&&W.AR.id!='pet'&&c.y>-.5&&c.y<30&&c.x<W.shore(c.z)+40)return[-.9,1];return null}
const sz=new THREE.Vector2;
export function reflect(ren,scene,cam,high){U.rT.value=G.t;U.rRain.value=W.U.rain.value;if(!HQ.value||G.capt){U.rOn.value=0;return}const p=pick(high);if(!p){U.rOn.value=0;return}if(!R)make();
 /* בטלפון מציירים השתקפות כל תמונה שנייה: היא מוצמדת לעולם, אז לא רואים קפיצה */n++;if(!high&&n%2&&U.rOn.value&&U.rY.value==p[0]){U.rOn.value=p[1];return}
 ren.getDrawingBufferSize(sz);const k=high?.5:.36,w=Math.max(64,sz.x*k|0),h=Math.max(64,sz.y*k|0),t=R.getRenderTarget();if(Math.abs(t.width-w)>8||Math.abs(t.height-h)>8)t.setSize(w,h);
 /* אסור לקרוא מהתמונה בזמן שמציירים אליה */U.tR.value=BL;U.rOn.value=0;U.rY.value=p[0];R.position.set(cam.position.x,p[0]+.012,cam.position.z);R.updateMatrixWorld(true);const rn=G.sky?.rm2,rv=rn?.visible,hq=HQ.value,e=G.player?.body,ev=e?.visible,pr=ren.toneMapping;if(rn)rn.visible=false;if(e)e.visible=true;HQ.value=0;const ds=W.dress(false,high);
 try{R.forceUpdate=true;R.onBeforeRender(ren,scene,cam)}finally{U.tR.value=t.texture;W.dress(true,ds);if(rn)rn.visible=rv;if(e)e.visible=ev;HQ.value=hq;ren.toneMapping=pr}
 inv.copy(R.matrixWorld).invert();U.rM.value.copy(R.material.uniforms.textureMatrix.value).multiply(inv);U.rOn.value=p[1]}
export const reflInfo=()=>({on:U.rOn.value,y:U.rY.value,w:R?.getRenderTarget().width});
/* ---------- לפעמים יורד גשם ---------- */
let next=rand(100,210),left=0;
/* לא מתחיל באמצע מרדף, מרוץ או משימת צילום */
export function rainTick(dt){if(G.mode!='play'||G.cut||G.lock||G.zone?.dark||G.zone&&!G.zone.pent)return;
 if(G.weather=='rain'){if(left<=0)left=rand(70,130);left-=dt;if(left<=0){left=0;next=rand(240,480);G.weather=S.weather=Math.random()<.4?'cloudy':'clear'}return}
 left=0;next-=dt;if(next>0)return;const m=G.mis,k=!m?.free&&m?.on?m.steps?.[S.step]?.k:'';if(G.wanted||m?.ev||m?.side||/race|chase|tail|crowd|photo|lose|survive|foes|wanted/.test(k||'')){next=20;return}G.weather=S.weather='rain'}
