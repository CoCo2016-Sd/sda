/* זוהר בלילה (Emissive Bloom): כל מה שמאיר בעצמו – פנסים, שלטים, חלונות, רמזורים ואורות רכב – זוהר אל החושך שסביבו.
   באיכות גבוהה זה נעשה על תמונת HDR (tune). בטלפון יש גרסה קלה: מעתיקים את התמונה, מקטינים, מטשטשים ומוסיפים */
import {THREE,G} from './core.js';import {rays,sunK} from './beams.js';
const N={value:0};
/* הסף בלילה לפי הערוץ החזק ביותר, אחרת אור אדום וכחול לא היו זוהרים. התקרה מונעת מחלון ראווה קרוב לסנוור */
export function tune(b){const m=b.materialHighPassFilter;m.uniforms.uN=N;m.fragmentShader=m.fragmentShader.replace('void main() {','uniform float uN;\nvoid main() {').replace(/float v = [^;]+;/,'float mx=max(texel.r,max(texel.g,texel.b));float v=mix(dot(texel.rgb,vec3(.2126,.7152,.0722)),mx*.92,uN);texel.rgb*=mix(1.,min(1.,2.6/max(mx,.001)),uN);');m.needsUpdate=true}
export function bloomLevel(b){const n=G.zone?.dark?0:G.night;N.value=n;b.strength=.12+G.night*.3+(G.zone?.dark?.12:n*.3);b.radius=.55+n*.2;b.threshold=1+n*.25;b.highPassUniforms.smoothWidth.value=.01+n*.5}
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',mk=(f,un,o={})=>new THREE.ShaderMaterial({uniforms:{t:{value:null},p:{value:new THREE.Vector2},...un},vertexShader:VS,fragmentShader:'uniform sampler2D t;uniform vec2 p;varying vec2 u;'+f,depthTest:false,depthWrite:false,toneMapped:false,...o});
let q,sc,cm,src,D=[],mB,mD,mU,mO;const sz=new THREE.Vector2;
function make(w,h){src?.dispose();D.forEach(r=>r.dispose());src=new THREE.FramebufferTexture(w,h);src.minFilter=src.magFilter=THREE.LinearFilter;src.generateMipmaps=false;D=[];for(let i=0,k=4;i<4;i++,k*=2)D.push(new THREE.WebGLRenderTarget(Math.max(2,w/k|0),Math.max(2,h/k|0),{depthBuffer:false,type:THREE.HalfFloatType}));
 if(q)return;sc=new THREE.Scene;cm=new THREE.Camera;q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));q.frustumCulled=false;sc.add(q);
 const four='vec3 f(vec2 o){return texture2D(t,u+o*p).rgb;}';
 /* רק מה שבאמת בהיר; כל פיקסל ממשקל נמוך יותר ככל שהוא בהיר, כדי שנקודות קטנות לא יהבהבו */
 mB=mk(four+'vec3 b(vec2 o){vec3 c=f(o);float m=max(c.r,max(c.g,c.b));return c*c*smoothstep(.66,.95,m);}void main(){gl_FragColor=vec4((b(vec2(-1.))+b(vec2(1.,-1.))+b(vec2(-1.,1.))+b(vec2(1.)))*.25,1.);}');
 mD=mk(four+'void main(){gl_FragColor=vec4((f(vec2(-1.))+f(vec2(1.,-1.))+f(vec2(-1.,1.))+f(vec2(1.)))*.125+f(vec2(0.))*.5,1.);}');
 mU=mk(four+'void main(){gl_FragColor=vec4((f(vec2(-1.))+f(vec2(1.,-1.))+f(vec2(-1.,1.))+f(vec2(1.))+2.*(f(vec2(1.,0.))+f(vec2(-1.,0.))+f(vec2(0.,1.))+f(vec2(0.,-1.)))+4.*f(vec2(0.)))/16.,1.);}',{}, {blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,transparent:true});
 mO=mk('uniform float k;void main(){vec3 c=texture2D(t,u).rgb*k;/* חישוב באור אמיתי ואז חזרה לצבעי מסך */c=pow(c/(1.+c*2.5),vec3(.4545));gl_FragColor=vec4(max(c-.06,0.),1.);}',{k:{value:0}},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcColorFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,transparent:true})}
export const glow={on:true};
let had=false;function grab(ren){ren.getDrawingBufferSize(sz);if(!src||src.image.width!=sz.x||src.image.height!=sz.y)make(sz.x,sz.y);if(!had)ren.copyFramebufferToTexture(src);had=true;return src}
/* קרני השמש בטלפון, על אותה תמונה מועתקת */
export function liteRays(ren,cam){had=false;if(!glow.on||sunK(cam)<.02)return;const t=grab(ren);rays(ren,cam,t,null,sz.x,sz.y,false)}
export function lite(ren){const k=G.zone?(G.zone.club?.8:G.zone.pent?G.night*.35:0):G.night;if(!glow.on||G.capt||k<.06)return;grab(ren);const ac=ren.autoClear;ren.autoClear=false;const go=(m,t,w,h,s,to)=>{m.uniforms.t.value=t;m.uniforms.p.value.set(s/w,s/h);q.material=m;ren.setRenderTarget(to);ren.render(sc,cm)};
 go(mB,src,sz.x,sz.y,1,D[0]);for(let i=1;i<4;i++)go(mD,D[i-1].texture,D[i-1].width,D[i-1].height,1,D[i]);for(let i=3;i>0;i--)go(mU,D[i].texture,D[i].width,D[i].height,1,D[i-1]);
 mO.uniforms.k.value=k*.55;go(mO,D[0].texture,1,1,0,null);ren.autoClear=ac}
