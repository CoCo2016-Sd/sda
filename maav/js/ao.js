/* הצללת פינות ומגע: כמה קרוב כל פיקסל למשטחים שמסתירים ממנו אור. חצי רזולוציה, ואז החלקה ב-CLEAN */
import {THREE} from './core.js';import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
export class AO extends Pass{constructor(cam,out){super();this.needsSwap=false;this.cam=cam;this.out=out;this.on=true;this.rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,format:THREE.RGFormat,depthBuffer:false});
 this.m=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tD:{value:null},P:{value:new THREE.Vector4},nf:{value:new THREE.Vector2}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform highp sampler2D tD;uniform vec4 P;uniform vec2 nf;varying vec2 u;
 float lz(vec2 q){float d=texture2D(tD,q).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}
 vec3 pos(vec2 q){vec2 S=vec2(textureSize(tD,0));q=(floor(q*S)+.5)/S;float z=lz(q);return vec3((q*2.-1.)*P.xy*z,-z);}
 void main(){vec2 u=(floor(gl_FragCoord.xy)*2.+.5)/vec2(textureSize(tD,0));vec3 p=pos(u);float z=-p.z;if(z>75.){gl_FragColor=vec4(1.,z,0.,1.);return;}vec2 e=1./vec2(textureSize(tD,0));
 vec3 r=pos(u+vec2(e.x,0.))-p,l=p-pos(u-vec2(e.x,0.)),t=pos(u+vec2(0.,e.y))-p,b=p-pos(u-vec2(0.,e.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
 float a0=6.2832*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),o=0.,R=.9;vec2 sc=min(R/(z*P.xy)*.5,vec2(.16));
 for(int i=0;i<12;i++){float k=(float(i)+.5)/12.,a=a0+float(i)*2.39996;vec3 v=pos(u+vec2(cos(a),sin(a))*sc*k)-p;float d2=dot(v,v);o+=max(0.,dot(v,n)-.004*z-.012)/(d2+.06)*max(0.,1.-d2/(R*R));}
 float ao=clamp(1.-o*.115,.25,1.);gl_FragColor=vec4(mix(ao,1.,smoothstep(45.,75.,z)),z,0.,1.);}`});this.q=new FullScreenQuad(this.m)}
 setSize(w,h){this.rt.setSize(Math.max(2,w>>1),Math.max(2,h>>1))}
 render(ren,w,read){const u=this.m.uniforms,c=this.cam,f=Math.tan(c.fov*Math.PI/360)/c.zoom,o=this.out.uniforms;o.uAO.value=this.on?1:0;if(!this.on)return;u.tD.value=read.depthTexture;u.P.value.set(f*c.aspect,f,0,0);u.nf.value.set(c.near,c.far);ren.setRenderTarget(this.rt);this.q.render(ren);o.tAO.value=this.rt.texture;ren.setRenderTarget(null)}
 dispose(){this.rt.dispose();this.m.dispose();this.q.dispose()}}
