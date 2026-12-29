// Renderer, toon materials, painted sky, day/night lighting and the cinematic post pipeline.
import * as THREE from 'three';
import { G, clamp, lerp, smooth, damp } from './util.js';

/* ---------- toon materials ---------- */
function ramp(steps) {
  const d = new Uint8Array(steps.length * 4); steps.forEach((v, i) => { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; });
  const t = new THREE.DataTexture(d, steps.length, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}
export const RAMP = ramp([95, 95, 95, 175, 255, 255, 255, 255]);
const SOFT = ramp([110, 118, 128, 140, 160, 185, 210, 232, 246, 255, 255, 255]); SOFT.minFilter = SOFT.magFilter = THREE.LinearFilter; SOFT.needsUpdate = true;
export const U = { time: { value: 0 }, wind: { value: 1 }, rim: { value: new THREE.Color(.5, .6, .8) }, glow: { value: 0 } };

// opt: {map, emissiveMap, color, vertexColors, rim, wind, glowAttr, soft, detail}
export function toon(opt = {}) {
  const { rim = 0, wind = 0, glowAttr, soft, detail, ...p } = opt;
  const m = new THREE.MeshToonMaterial({ gradientMap: soft ? SOFT : RAMP, ...p });
  m.userData.u = { uHit: { value: 0 }, uGlow: { value: new THREE.Color(1, 1, 1) }, uGlowK: { value: 1 }, uDis: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u, { uTime: U.time, uRim: U.rim });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform float uTime; varying vec3 vWP; ${glowAttr ? 'attribute float aGlow; varying float vGlow;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      ${glowAttr ? 'vGlow=aGlow;' : ''}
      ${wind ? `{ vec3 wp=vec3(0.);
        #ifdef USE_INSTANCING
          wp=vec3(instanceMatrix[3]);
        #endif
        float k=max(0.,position.y-${wind.toFixed(2)})*.05; float a=uTime*1.3+wp.x*.13+wp.z*.11;
        transformed.x+=(sin(a)+sin(a*2.3+position.y))*k; transformed.z+=cos(a*.8+position.x)*k*.7; }` : ''}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>
      { vec4 w=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          w=instanceMatrix*w;
        #endif
        vWP=(modelMatrix*w).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uHit,uGlowK,uDis,uTime; uniform vec3 uGlow,uRim; varying vec3 vWP; ${glowAttr ? 'varying float vGlow;' : ''}
      float h31(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      ${detail ? `{ float a=n3(vWP*.55)*.6+n3(vWP*2.1)*.4; diffuseColor.rgb*=mix(.84,1.12,smoothstep(.35,.62,a)); }` : ''}
      if(uDis>0.){ float n=n3(vWP*5.); if(n<uDis) discard; if(n<uDis+.09) diffuseColor.rgb=uGlow*3.; }`)
      .replace('#include <opaque_fragment>', `
      ${rim ? `{ float r=1.-max(0.,dot(normalize(vViewPosition),normal)); outgoingLight+=smoothstep(.62,.8,r)*uRim*${rim.toFixed(2)}*(diffuseColor.rgb+.12); }` : ''}
      ${glowAttr ? 'outgoingLight=mix(outgoingLight,uGlow*diffuseColor.rgb*(1.+vGlow*2.2),step(.01,vGlow)*uGlowK);' : ''}
      outgoingLight=mix(outgoingLight,vec3(1.9),uHit);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => [rim, wind, !!glowAttr, !!detail].join();
  return m;
}
// Inverted-hull ink outline; aOut holds position-averaged normals so hard edges stay closed.
export function outlineMat(width = .018, color = 0x0a0a14) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, fog: true });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aOut;')
    .replace('#include <begin_vertex>', `vec3 transformed=position+aOut*${width.toFixed(4)};`); };
  m.customProgramCacheKey = () => 'o' + width;
  return m;
}

/* ---------- canvas textures ---------- */
export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/* ---------- sky ---------- */
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
  uniforms: { uTime: U.time, top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, cloud: { value: new THREE.Color() }, shade: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, sunC: { value: new THREE.Color() }, night: { value: 0 }, cover: { value: .5 }, rift: { value: 1 }, riftC: { value: new THREE.Color(1, .35, .3) } },
  vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
  fragmentShader: `varying vec3 d; uniform float uTime,night,cover,rift; uniform vec3 top,mid,hor,cloud,shade,sun,sunC,riftC;
  float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
  float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.07+3.1; a*=.5; } return s; }
  void main(){ vec3 r=normalize(d); float y=r.y;
    vec3 c=mix(hor,mid,smoothstep(-.02,.22,y)); c=mix(c,top,smoothstep(.15,.75,y));
    float s=max(0.,dot(r,sun)); c+=sunC*(pow(s,6.)*.18+pow(s,60.)*.35);
    if(night>.02&&y>0.){ vec2 g=vec2(atan(r.x,r.z)*60.,y*70.); vec2 id=floor(g); float k=h(id); vec2 o=fract(g)-.5; float st=step(.93,k)*smoothstep(.28,.0,length(o))*(.55+.45*sin(uTime*2.+k*90.)); c+=st*night*vec3(1.,1.05,1.25)*1.4;
      float mw=fb(r.xz*3.+r.y*2.); c+=night*vec3(.12,.1,.24)*smoothstep(.45,.8,mw)*smoothstep(0.,.5,y); }
    // great moon
    vec3 mp=normalize(vec3(-.75,.38,-.55)); float md=dot(r,mp); float disc=smoothstep(.9885,.989,md); float cr=fb(r.xy*26.); c=mix(c,mix(mid*1.12+.1,vec3(1.,.97,.9),.25+.65*night)*(.86+.22*step(.5,cr)),disc*(.3+.7*night)); c+=night*.16*pow(max(0.,md),40.);
    // the Wound: a cracked ring above the abandoned kingdom
    if(rift>0.){ vec3 rp=normalize(vec3(.06,.5,-1.)); vec3 u=normalize(cross(rp,vec3(0,1,0))),v=cross(u,rp); vec2 q=vec2(dot(r,u),dot(r,v)); float inF=step(0.,dot(r,rp)); q*=mat2(.95,.31,-.31,.95); q.y*=2.; float a=atan(q.y,q.x),l=length(q);
      float w=(n(vec2(a*3.,uTime*.12))-.5)*.05+(n(vec2(a*14.,uTime*.3))-.5)*.02; float ring=smoothstep(.022,.0,abs(l-.27-w)); float glow=exp(-abs(l-.27)*13.);
      float cracks=smoothstep(.985,1.,1.-abs(n(vec2(a*7.,l*7.))-.5)*.9)*smoothstep(.62,.28,l)*step(.27,l); float hole=smoothstep(.27,.22,l+w);
      c=mix(c,vec3(.015,.01,.04)+riftC*.12*fb(q*9.+uTime*.05),hole*inF*rift*.92); c+=riftC*(ring*2.6+glow*.32+cracks*1.1)*inF*rift; }
    // layered painted clouds
    if(y>.015){ vec2 p=r.xz/(y+.16); float k=fb(p*.95+uTime*.006); float k2=fb(p*.95+uTime*.006+sun.xz*.16); float e=1.05-cover; float m=smoothstep(e+.04,e+.10,k)*smoothstep(.015,.14,y); { float rr=dot(r,normalize(vec3(.06,.5,-1.))); m*=1.-rift*.85*smoothstep(.9,.97,rr); } vec3 cc=mix(shade,cloud,smoothstep(-.03,.045,k-k2+.012)); cc+=sunC*pow(s,8.)*.35; c=mix(c,cc,m*.92); }
    float sd=smoothstep(.9992,.9995,dot(r,sun)); c+=sunC*sd*3.*(1.-night);
    gl_FragColor=vec4(c,1.); }`,
});

/* ---------- day / night palettes ---------- */
const C = h => new THREE.Color(h);
const P = { // top, mid, horizon, cloud, cloud shade, sun, ambient sky, ambient ground, sun power, ambient power
  dawn: ['#2c4a86', '#e58f86', '#ffd3a1', '#fff0dc', '#c58aa0', '#ffb27a', '#b9b4e6', '#7a5a5a', 2.1, 1.7],
  day: ['#1769c9', '#4fb0ee', '#cdeefb', '#ffffff', '#a8c6ea', '#fff1cf', '#bcdcff', '#6d7a58', 2.9, 1.9],
  dusk: ['#2a2a6b', '#c04f6d', '#ffab5e', '#ffd2a0', '#8a4a7c', '#ff8a4a', '#a996dd', '#6e4a52', 2.4, 1.6],
  night: ['#050a24', '#101f4f', '#29407d', '#40558f', '#1a2852', '#9dbcff', '#6f8ad6', '#27305a', 1.15, 1.5],
};
for (const k in P) P[k] = P[k].map(v => typeof v === 'string' ? C(v) : v);
const KEYS = [[0, 'night'], [.2, 'night'], [.27, 'dawn'], [.36, 'day'], [.66, 'day'], [.76, 'dusk'], [.84, 'night'], [1, 'night']];
// Regional grade: fog tint, tint weight, fog near / far, sky pull, cloud cover
const TINT = {
  city: ['#cfe6f5', .1, 90, 640, 0, .52], meadow: ['#cfe6f5', .1, 80, 620, 0, .56], crater: ['#d8a7a0', .25, 60, 460, .1, .6],
  forest: ['#2f8f8a', .62, 22, 230, .45, .5], desert: ['#f3b56b', .55, 70, 520, .35, .3], kingdom: ['#7d6bb5', .66, 40, 330, .6, .72],
};
for (const k in TINT) TINT[k][0] = C(TINT[k][0]);

export const cam = new THREE.PerspectiveCamera(58, 1, .1, 1600);
export const scene = new THREE.Scene();
export const sunLight = new THREE.DirectionalLight(0xffffff, 2);
export const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
export const sunDir = new THREE.Vector3(0, 1, 0);
const cur = { fog: C('#cfe6f5'), near: 80, far: 600, pull: 0, cover: .5 }, tmp = Array.from({ length: 8 }, () => new THREE.Color());
let sky; export let renderer;
export const mood = { night: 0, zone: null };

export function updateSky(dt, region, zone, focus) {
  const t = G.clock; let i = 0; while (KEYS[i + 1][0] < t) i++;
  const a = P[KEYS[i][1]], b = P[KEYS[i + 1][1]], k = smooth(KEYS[i][0], KEYS[i + 1][0], t), u = skyMat.uniforms;
  const mix = (n, o) => tmp[o].copy(a[n]).lerp(b[n], k);
  mood.night = clamp((KEYS[i][1] === 'night' ? 1 - k : 0) + (KEYS[i + 1][1] === 'night' ? k : 0));
  const day = (t - .25) * 2 * Math.PI, isNight = t < .23 || t > .8;
  if (isNight) sunDir.set(-.6, .62, -.42).normalize(); else sunDir.set(Math.cos(day), Math.max(.12, Math.sin(day)) * 1.0, .45).normalize();
  const T = TINT[region] || TINT.meadow, f = Math.min(1, dt * .8);
  cur.fog.lerp(T[0], f); cur.near = lerp(cur.near, T[2], f); cur.far = lerp(cur.far, T[3], f); cur.pull = lerp(cur.pull, T[4], f); cur.cover = lerp(cur.cover, T[5], f); cur.w = lerp(cur.w ?? T[1], T[1], f);
  const lum = .25 + .75 * (1 - mood.night), tint = tmp[7].copy(cur.fog).multiplyScalar(lum);
  u.top.value.copy(mix(0, 0)).lerp(tint, cur.pull * .45); u.mid.value.copy(mix(1, 1)).lerp(tint, cur.pull * .8); u.hor.value.copy(mix(2, 2)).lerp(tint, Math.max(cur.pull, cur.w * .7));
  u.cloud.value.copy(mix(3, 3)).lerp(tint, cur.pull * .5); u.shade.value.copy(mix(4, 4)).lerp(tint, cur.pull * .5); u.sunC.value.copy(mix(5, 5)); u.sun.value.copy(sunDir); u.night.value = mood.night; u.cover.value = cur.cover; 
  sunLight.color.copy(tmp[5]); sunLight.intensity = lerp(a[8], b[8], k); hemi.color.copy(mix(6, 6)); hemi.groundColor.copy(a[7]).lerp(b[7], k); hemi.intensity = lerp(a[9], b[9], k);
  scene.fog.color.copy(u.hor.value); scene.fog.near = cur.near; scene.fog.far = cur.far; sky.visible = true;
  if (zone) {
    const g = tmp[6].set(zone.glow), c = tmp[5].set(zone.fog); scene.fog.color.copy(c); scene.fog.near = 14; scene.fog.far = zone.cave ? 95 : 260;
    hemi.color.copy(g).lerp(tmp[4].set('#cfd8ff'), .5); hemi.groundColor.copy(c); hemi.intensity = zone.cave ? 1.5 : 1.9; sunLight.color.set('#dfe6ff'); sunLight.intensity = zone.cave ? 1.1 : 1.9; sunDir.set(.35, .85, .4).normalize();
    if (!zone.cave) { u.top.value.copy(c).multiplyScalar(.35); u.mid.value.copy(c); u.hor.value.copy(c).lerp(g, .35); u.cloud.value.copy(c).lerp(g, .5); u.shade.value.copy(c); u.night.value = 1; } else sky.visible = false;
  }
  U.rim.value.copy(sunLight.color).lerp(hemi.color, .4); U.glow.value = zone ? 1 : clamp(mood.night * 1.2 + .06);
  sunLight.position.copy(focus).addScaledVector(sunDir, 90); sunLight.target.position.copy(focus); sunLight.target.updateMatrixWorld(); sky.position.copy(cam.position);
  if (zone?.cave) renderer.setClearColor(scene.fog.color);
}
export const riftColor = skyMat.uniforms.riftC.value;

/* ---------- post ---------- */
const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.Camera();
const downM = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS, uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } }, fragmentShader: `varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float th;
  vec3 s(vec2 o){ vec3 c=min(texture2D(t,v+o*px).rgb,vec3(5.)); if(th>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(th,th+.7,l); } return c; }
  void main(){ gl_FragColor=vec4((s(vec2(0))*4.+s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))/8.,1.); }` });
const upM = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: VS, uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, fragmentShader: `varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float k;
  void main(){ vec3 c=vec3(0.); c+=texture2D(t,v+vec2(-2,0)*px).rgb+texture2D(t,v+vec2(2,0)*px).rgb+texture2D(t,v+vec2(0,-2)*px).rgb+texture2D(t,v+vec2(0,2)*px).rgb; c+=2.*(texture2D(t,v+vec2(-1,1)*px).rgb+texture2D(t,v+px).rgb+texture2D(t,v+vec2(1,-1)*px).rgb+texture2D(t,v-px).rgb); gl_FragColor=vec4(c/12.*k,1.); }` });
const finM = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, vertexShader: VS,
  uniforms: { t: { value: null }, b: { value: null }, dz: { value: null }, px: { value: new THREE.Vector2() }, time: U.time, ink: { value: 1 }, ab: { value: 0 }, lines: { value: 0 }, flash: { value: 0 }, flashC: { value: new THREE.Color(1, 1, 1) }, neg: { value: 0 }, sat: { value: 1 }, red: { value: 0 }, sun: { value: new THREE.Vector3() }, nf: { value: new THREE.Vector2(.1, 1600) }, bars: { value: 0 }, fade: { value: 0 }, asp: { value: 1.7 }, fogFar: { value: 500 } },
  fragmentShader: `varying vec2 v; uniform sampler2D t,b,dz; uniform vec2 px,nf; uniform float time,ink,ab,lines,flash,neg,sat,red,bars,fade,asp,fogFar; uniform vec3 flashC,sun;
  float ld(vec2 o){ float z=texture2D(dz,v+o*px).r; return nf.x*nf.y/(nf.y-z*(nf.y-nf.x)); }
  float h(float n){ return fract(sin(n*91.3)*4375.5); }
  void main(){ vec2 c=v-.5; float r=dot(c,c); vec3 col;
    if(ab>0.){ vec2 o=c*ab*.05; col=vec3(texture2D(t,v+o).r,texture2D(t,v).g,texture2D(t,v-o).b); } else col=texture2D(t,v).rgb;
    if(ink>0.){ float d=ld(vec2(0)); float e=abs(ld(vec2(1,0))+ld(vec2(-1,0))-2.*d)+abs(ld(vec2(0,1))+ld(vec2(0,-1))-2.*d); float k=smoothstep(.09,.26,e/(d+1.)*smoothstep(1.,7.,d))*(1.-smoothstep(fogFar*.12,fogFar*.45,d)); col=mix(col,col*vec3(.22,.2,.32),k*ink*.8*step(.5,texture2D(t,v).a)); }
    vec3 bl=texture2D(b,v).rgb; col+=bl*.36;
    if(sun.z>0.){ vec2 dl=(sun.xy-v)/14.; vec2 p=v; float s=0.; for(int i=0;i<12;i++){ p+=dl; vec3 q=texture2D(b,p).rgb; s+=dot(q,vec3(.33)); } col+=flashC*0.+vec3(1.,.86,.62)*s*.018*sun.z; }
    col=clamp(col,0.,40.); { vec3 x=col; x=(x*(1.06*x+.12))/(x*(.93*x+.42)+.13); // filmic with lifted, saturated mids
      float m=max(col.r,max(col.g,col.b)), y=(m*(1.06*m+.12))/(m*(.93*m+.42)+.13); col=mix(x,col*(y/max(m,1e-4)),.62*smoothstep(.6,1.6,m)); } // bright energy keeps its hue
    float g=dot(col,vec3(.3,.59,.11)); col=mix(vec3(g),col,sat*1.1); 
    col=pow(clamp(col,0.,1.),vec3(1./2.2));
    if(lines>0.){ float a=atan(c.y,c.x*asp)*38.; float id=floor(a); float f=fract(a)-.5; float n=h(id+floor(time*18.)*7.); float L=length(vec2(c.x*asp,c.y)); float w=smoothstep(.42+n*.35,.95,L)*step(.45,n); col=mix(col,vec3(1.),w*smoothstep(.5,.1,abs(f))*lines*.75); }
    if(neg>0.){ float q=step(.42,g); vec3 im=mix(vec3(.02,.02,.05),vec3(1.),1.-q); im=mix(im,flashC,step(.75,g)); col=mix(col,im,neg); }
    col=mix(col,vec3(.75,.05,.06),red*smoothstep(.08,.5,r)); col*=1.-smoothstep(.18,.85,r)*.42;
    col=mix(col,flashC,flash); col*=1.-fade; if(abs(c.y)>.5-bars*.115) col=vec3(0.);
    gl_FragColor=vec4(col+(h(v.x*133.+v.y*977.+fract(time))-.5)*.012,1.); }`,
});
export const fxu = finM.uniforms;
let rt, mips = [], W = 0, HH = 0, scale = 1;
export const Q = { level: 2, ratio: 1 };
export function setQuality(l) { Q.level = l; sunLight.castShadow = l > 0; const s = [0, 1024, 2048][l]; if (s) { sunLight.shadow.mapSize.set(s, s); sunLight.shadow.map?.dispose(); sunLight.shadow.map = null; } fxu.ink.value = l > 0 ? 1 : 0; resize(true); }
export function setScale(s) { if (Math.abs(s - scale) > .04) { scale = s; resize(true); } }
export const getScale = () => scale;
export function resize(force) {
  const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, [.8, 1.15, 1.6][Q.level]) * scale;
  if (!force && w === W && h === HH) return; W = w; HH = h; renderer.setPixelRatio(pr); renderer.setSize(w, h);
  const pw = Math.max(2, Math.floor(w * pr)), ph = Math.max(2, Math.floor(h * pr)); rt?.depthTexture.dispose(); rt?.dispose(); mips.forEach(m => m.dispose()); mips = [];
  rt = new THREE.WebGLRenderTarget(pw, ph, { type: THREE.HalfFloatType, samples: Q.level === 2 ? 4 : 0 }); rt.depthTexture = new THREE.DepthTexture(pw, ph, THREE.UnsignedIntType);
  let a = pw, b = ph; for (let i = 0; i < 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); mips.push(new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: false })); }
  cam.aspect = w / h; cam.updateProjectionMatrix(); fxu.asp.value = w / h; fxu.px.value.set(1 / pw, 1 / ph);
}
export function initRender(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; // grading happens in the final pass
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.autoClear = false;
  scene.fog = new THREE.Fog(0xffffff, 60, 600);
  sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), skyMat); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  const s = sunLight.shadow.camera; s.left = s.bottom = -48; s.right = s.top = 48; s.near = 1; s.far = 220; sunLight.shadow.bias = -.0006; sunLight.shadow.normalBias = .06;
  scene.add(sunLight, sunLight.target, hemi); addEventListener('resize', () => resize()); setQuality(Q.level);
  return renderer;
}
const sp = new THREE.Vector3();
function pass(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qs, qc); }
export function renderFrame() {
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = Q.level > 0;
  renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
  let src = rt.texture, w = rt.width, h = rt.height;
  for (let i = 0; i < 5; i++) { downM.uniforms.t.value = src; downM.uniforms.px.value.set(1 / w, 1 / h); downM.uniforms.th.value = i ? 0 : .95; pass(downM, mips[i]); src = mips[i].texture; w = mips[i].width; h = mips[i].height; }
  for (let i = 4; i > 0; i--) { upM.uniforms.t.value = mips[i].texture; upM.uniforms.px.value.set(1 / mips[i].width, 1 / mips[i].height); upM.uniforms.k.value = .9; pass(upM, mips[i - 1]); }
  sp.copy(cam.position).addScaledVector(sunDir, 500).project(cam); const vis = sky.visible && !mood.zone && sp.z < 1 && Math.abs(sp.x) < 1.4 && Math.abs(sp.y) < 1.4 ? 1 - smooth(.7, 1.4, Math.max(Math.abs(sp.x), Math.abs(sp.y))) : 0;
  fxu.sun.value.set(sp.x * .5 + .5, sp.y * .5 + .5, Q.level ? vis * (1 - mood.night * .7) : 0); fxu.fogFar.value = scene.fog.far; fxu.nf.value.set(cam.near, cam.far);
  fxu.t.value = rt.texture; fxu.b.value = mips[0].texture; fxu.dz.value = rt.depthTexture; pass(finM, null);
}
// Screen reactions decay on their own; gameplay just kicks them.
export function kick(o) { for (const k in o) if (k === 'color') fxu.flashC.value.set(o[k]); else fxu[k].value = Math.max(fxu[k].value, o[k]); }
export function decayFx(dt) {
  for (const [k, r] of [['ab', 6], ['flash', 5], ['neg', 14], ['lines', 5], ['red', 2.2]]) { const u = fxu[k]; u.value = u.value < .01 ? 0 : damp(u.value, 0, r, dt); }
}
