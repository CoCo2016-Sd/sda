// אפקטים: חלקיקים, אנרגיה, טבעות, ברקים, סימוני סכנה והבזקי אור
import { THREE, G, rand, TAU, clamp, v3, dirOf } from './core.js';
import { U, Geo, propMat, makeMat } from './geo.js';
import { groundAt } from './world.js';

const MAX = 5200;
const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3), dat = new Float32Array(MAX * 4);
const S = []; // מצב חלקיקים
let points, pGeo;
export const SHAPE = { soft: 0, spark: 1, flake: 2, leaf: 3, smoke: 4, ring: 5 };
const _c = new THREE.Color();

export function initParticles() {
  pGeo = new THREE.BufferGeometry();
  const at = (n, a, k) => { const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); pGeo.setAttribute(n, b); };
  at('position', pos, 3); at('pc', col, 3); at('pd', dat, 4);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uS: { value: 800 }, uTime: U.time },
    vertexShader: `attribute vec3 pc;attribute vec4 pd;varying vec3 vC;varying vec4 vD;uniform float uS;
      void main(){vC=pc;vD=pd;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(pd.x*uS/max(.3,-m.z),0.,420.);}`,
    fragmentShader: `varying vec3 vC;varying vec4 vD;uniform float uTime;
      void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);float s=vD.z,a;
      float an=uTime*2.+vD.y*6.;mat2 R=mat2(cos(an),-sin(an),sin(an),cos(an));
      if(s<.5)a=pow(max(0.,1.-r),1.8);
      else if(s<1.5){a=max(0.,.09/(abs(p.x)+.05)-.09)*max(0.,1.-abs(p.y))+max(0.,.09/(abs(p.y)+.05)-.09)*max(0.,1.-abs(p.x));a=min(a,1.3);}
      else if(s<2.5){vec2 q=abs(R*p);float d=q.x*.8+q.y*1.3;a=smoothstep(.9,.75,d)*(.55+.45*smoothstep(.2,.8,d));}
      else if(s<3.5){vec2 q=R*p;a=smoothstep(.05,-.05,length(vec2(q.x*2.2,q.y))-.8)*(.7+.3*step(0.,q.x));}
      else if(s<4.5){a=smoothstep(1.,.1,r)*(.6+.2*sin(p.x*5.+vD.y*9.)+.2*sin(p.y*6.+vD.y*5.));}
      else a=smoothstep(.12,.0,abs(r-.8));
      a*=vD.y;if(a<.004)discard;gl_FragColor=vec4(vC*a,a*vD.w);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
  mat.toneMapped = false;
  points = new THREE.Points(pGeo, mat); points.frustumCulled = false; points.renderOrder = 20;
  return points;
}
export const setPointScale = h => { points.material.uniforms.uS.value = h; };

/** o: life,size,end,shape,grav,drag,norm(1=רגיל 0=אדיטיבי),alpha */
export function part(x, y, z, vx, vy, vz, color, o = {}) {
  if (S.length >= (G.quality === 'low' ? 900 : G.lite ? 1300 : MAX)) return;
  _c.set(color); const k = o.norm ? 1 : 1.35;
  S.push({ x, y, z, vx, vy, vz, r: _c.r * k, g: _c.g * k, b: _c.b * k, t: 0, life: o.life || .7, size: o.size || .4, end: o.end ?? 0, shape: SHAPE[o.shape] || 0, grav: o.grav || 0, drag: o.drag ?? 1.5, norm: o.norm || 0, alpha: o.alpha ?? 1 });
}
export function burst(p, n, color, o = {}) {
  if (G.lite || G.quality === 'low') n = Math.ceil(n * (G.quality === 'low' ? .5 : .65));
  const sp = o.speed || 5, r = o.r || 0, cs = Array.isArray(color) ? color : [color];
  for (let i = 0; i < n; i++) {
    const a = rand(TAU), u = o.flat ? rand(-.1, .15) : rand(-.5, 1), q = Math.sqrt(1 - Math.min(1, u * u)), s = sp * rand(.35, 1);
    const d = o.dir, sx = Math.cos(a) * q * s, sy = u * s + (o.up || 0), sz = Math.sin(a) * q * s;
    part(p.x + Math.cos(a) * r * Math.random(), p.y + rand(-.2, .2) * (o.h || 1), p.z + Math.sin(a) * r * Math.random(),
      d ? d.x * sp * rand(.5, 1.2) + sx * (o.spread ?? .3) : sx, d ? d.y * sp + sy * (o.spread ?? .3) : sy, d ? d.z * sp * rand(.5, 1.2) + sz * (o.spread ?? .3) : sz,
      cs[i % cs.length], { ...o, life: (o.life || .7) * rand(.6, 1.2), size: (o.size || .4) * rand(.6, 1.2) });
  }
}
function stepParticles(dt) {
  let n = 0;
  for (let i = 0; i < S.length; i++) {
    const p = S[i]; p.t += dt; if (p.t >= p.life) continue;
    const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.grav * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; S[n] = p;
    const t = p.t / p.life, a = Math.min(1, t * 8) * (1 - t * t) * p.alpha;
    pos[n * 3] = p.x; pos[n * 3 + 1] = p.y; pos[n * 3 + 2] = p.z; col[n * 3] = p.r; col[n * 3 + 1] = p.g; col[n * 3 + 2] = p.b;
    dat[n * 4] = p.size + (p.end * p.size - p.size) * t; dat[n * 4 + 1] = a; dat[n * 4 + 2] = p.shape; dat[n * 4 + 3] = p.norm; n++;
  }
  S.length = n; pGeo.setDrawRange(0, n);
  for (const a of Object.values(pGeo.attributes)) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
}

// ---------- חומר אנרגיה ----------
export const MODE = { shell: 0, beam: 1, slash: 2, ring: 3, twist: 4, flat: 5, disc: 6 };
const enVS = `varying vec2 vUv;varying vec3 vN,vP;void main(){vUv=uv;vec4 m=modelViewMatrix*vec4(position,1.);vP=m.xyz;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*m;}`;
const enFS = `uniform vec3 uC,uC2;uniform float uA,uTime,uS;uniform int uM;varying vec2 vUv;varying vec3 vN,vP;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float a=1.;vec3 c=uC;float fr=pow(1.-abs(dot(normalize(vN),normalize(vP))),2.);
if(uM==0){a=fr*1.2+.12+.25*n(vUv*vec2(18.,9.)+uTime);c=mix(uC,uC2,fr);}
else if(uM==1){float e=1.-fr;a=e*(.55+.6*n(vec2(vUv.x*8.,vUv.y*uS-uTime*9.)));c=mix(uC,uC2,e*e*e);a*=smoothstep(0.,.04,vUv.y)*smoothstep(1.,.9,vUv.y);}
else if(uM==2){float e=sin(vUv.y*3.1416);float hd=smoothstep(uS-.7,uS,vUv.x)*step(vUv.x,uS);a=e*hd*(.6+.6*n(vec2(vUv.x*20.,vUv.y*4.)));c=mix(uC,uC2,pow(e,3.)*hd);a*=1.6;}
else if(uM==3){a=smoothstep(0.,.75,vUv.y)*smoothstep(1.,.92,vUv.y)*(.7+.5*n(vec2(vUv.x*40.,vUv.y*3.-uTime*3.)));c=mix(uC,uC2,smoothstep(.7,.95,vUv.y));}
else if(uM==4){a=smoothstep(.35,.8,n(vec2(vUv.x*8.+uTime*3.+vUv.y*5.,vUv.y*7.-uTime*2.)))*smoothstep(0.,.1,vUv.y)*smoothstep(1.,.7,vUv.y);c=mix(uC,uC2,a);}
else if(uM==5){a=.9;c=mix(uC,uC2,1.-fr);}
else{float r=length(vUv-.5)*2.;float an=atan(vUv.y-.5,vUv.x-.5);a=smoothstep(1.,.75,r)*(.25+.75*n(vec2(an*3.+uTime*2.+r*7.,r*6.-uTime*2.)));c=mix(uC,uC2,1.-r);}
a*=uA;if(a<.004)discard;c=mix(uC,c,.72);gl_FragColor=vec4(c*a*.92,min(1.,a)*max(uS2,.5));
#include <tonemapping_fragment>\n#include <colorspace_fragment>
}`.replace('uniform int uM;', 'uniform int uM;uniform float uS2;');
export function energy(mode, c, c2 = 0xffffff, a = 1, s = 1, solid = 0) {
  return new THREE.ShaderMaterial({ vertexShader: enVS, fragmentShader: enFS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uC: { value: new THREE.Color(c) }, uC2: { value: new THREE.Color(c2) }, uA: { value: a }, uTime: U.time, uS: { value: s }, uS2: { value: solid }, uM: { value: MODE[mode] } } });
}

// גאומטריות משותפות
const gSphere = new THREE.SphereGeometry(1, 24, 16), gCyl = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, .5, 0);
const gCone = new THREE.CylinderGeometry(1, .16, 1, 24, 8, true).translate(0, .5, 0), gDisc = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
const gOct = new THREE.OctahedronGeometry(1), gIco = new THREE.IcosahedronGeometry(1, 1);
const shared = new Set([gSphere, gCyl, gCone, gDisc, gOct, gIco]);
function arcGeo(r0, r1, ang, seg = 28) { // קשת מישורית: uv.x לאורך הקשת, uv.y לרוחב
  const p = [], uv = [], ix = [];
  for (let i = 0; i <= seg; i++) { const t = i / seg, a = (t - .5) * ang, k = Math.sin(t * Math.PI) * .7 + .3, rm = (r0 + r1) / 2, w = (r1 - r0) / 2 * k; for (const j of [0, 1]) { const r = rm + (j ? w : -w); p.push(Math.sin(a) * r, 0, Math.cos(a) * r); uv.push(t, j); } if (i < seg) { const b = i * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const gArc = arcGeo(1.1, 2.6, 2.6), gArcWide = arcGeo(1.2, 3, TAU * .98, 48); shared.add(gArc); shared.add(gArcWide);
const gSpike = new Geo().cone(.5, 2.4, 0xffffff, { p: [0, 1.2, 0], seg: 5, flat: true }).cone(.3, 1.5, 0xffffff, { p: [.4, .7, .1], r: [0, 0, -.35], seg: 5, flat: true }).cone(.26, 1.2, 0xffffff, { p: [-.35, .55, -.15], r: [.2, 0, .4], seg: 5, flat: true }).build(); shared.add(gSpike);
const gRock = new Geo().ico(1, 0xffffff, { d: 1, jitter: .16 }).build(); shared.add(gRock);

const live = [];
/** מוסיף אובייקט זמני: upd(t 0..1, dt, obj) */
export function add(obj, life, upd, end) { G.scene.add(obj); const e = { obj, life, t: 0, upd, end, dead: false }; live.push(e); upd?.(0, 0, obj); return e; }
export function kill(e) { if (!e || e.dead) return; e.dead = true; e.end?.(); e.obj.parent?.remove(e.obj); e.obj.traverse?.(m => { if (m.isMesh || m.isLine) { if (m.geometry && !shared.has(m.geometry)) m.geometry.dispose(); if (m.material && !m.userData.keepMat) m.material.dispose(); } }); }
export const clearFx = () => { for (const e of live) kill(e); live.length = 0; S.length = 0; };
const mk = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.renderOrder = 10; return o; };

export function shell(p, r, color, life = .5, o = {}) {
  const m = mk(gSphere, energy('shell', color, o.c2, o.a ?? 1), p.x, p.y, p.z);
  return add(m, life, t => { const s = r * (o.from !== undefined ? o.from + (1 - o.from) * (1 - (1 - t) ** 3) : 1 - (1 - t) ** 3) || .01; m.scale.setScalar(s); m.material.uniforms.uA.value = (o.a ?? 1) * (1 - t * t); if (o.follow) m.position.copy(o.follow.pos).y += o.oy ?? 1; });
}
/** מעטפת קבועה על דמות עד kill */
export function aura(actor, r, color, c2, life = 999, a = .8) { const m = mk(gSphere, energy('shell', color, c2, a)); return add(m, life, (t, dt) => { m.position.copy(actor.pos).y += actor.height * .5; m.scale.setScalar(r * (1 + Math.sin(U.time.value * 5) * .03)); m.material.uniforms.uA.value = a * Math.min(1, (1 - t) * life * 3); }); }
export function ring(p, r, color, life = .6, o = {}) {
  const seg = 48, g = new THREE.BufferGeometry(), P = [], uv = [], ix = [];
  for (let i = 0; i <= seg; i++) for (const j of [0, 1]) { P.push(0, 0, 0); uv.push(i / seg, j); if (i < seg && !j) { const b = i * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix);
  const m = mk(g, energy('ring', color, o.c2)); m.frustumCulled = false; const w = o.w || Math.max(.8, r * .3), lin = o.linear, h = o.h || .25;
  return add(m, life, t => {
    const R = r * (lin ? t : 1 - (1 - t) ** 2.4), a = g.attributes.position;
    for (let i = 0; i <= seg; i++) { const an = i / seg * TAU, cs = Math.cos(an), sn = Math.sin(an); for (const j of [0, 1]) { const rr = Math.max(0, R - (1 - j) * w), x = p.x + cs * rr, z = p.z + sn * rr; a.setXYZ(i * 2 + j, x, Math.max(groundAt(x, z, p.y + 2), p.y - 4) + h + (j ? 0 : o.wall || 0), z); } }
    a.needsUpdate = true; m.material.uniforms.uA.value = (o.a ?? 1) * (lin ? 1 - t ** 4 : 1 - t);
  });
}
export function beam(a, b, w, color, life = .3, o = {}) {
  const len = a.distanceTo(b), m = mk(gCyl, energy('beam', color, o.c2, o.a ?? 1, len * .6), a.x, a.y, a.z);
  m.quaternion.setFromUnitVectors(v3(0, 1, 0), b.clone().sub(a).normalize());
  const e = add(m, life, t => { const k = o.hold ? Math.min(1, t * 12, (1 - t) * 8) : 1 - t * t; m.scale.set(w * k, m.userData.len || len, w * k); m.material.uniforms.uA.value = (o.a ?? 1) * (o.hold ? 1 : k); });
  e.set = (p, q) => { const L = p.distanceTo(q) || .01; m.position.copy(p); m.quaternion.setFromUnitVectors(v3(0, 1, 0), q.clone().sub(p).divideScalar(L)); m.userData.len = L; m.material.uniforms.uS.value = L * .6; m.scale.y = L; };
  return e;
}
export function pillar(p, r, h, color, life = .6, o = {}) { return beam(v3(p.x, p.y - .3, p.z), v3(p.x, p.y + h, p.z), r, color, life, o); }
export function slash(p, yaw, size, color, o = {}) {
  const m = mk(o.full ? gArcWide : gArc, energy('slash', color, o.c2 ?? 0xffffff, 1, 0), p.x, p.y, p.z);
  m.rotation.set(o.tilt || 0, yaw, o.roll || 0, 'YXZ'); m.scale.set((o.flip ? -1 : 1) * size, size, size);
  return add(m, o.life || .28, t => { m.material.uniforms.uS.value = t * 1.75; m.material.uniforms.uA.value = (1 - t * t) * (o.a ?? 1); if (o.grow) m.scale.multiplyScalar(1 + o.grow * .016); });
}
export function bolt(a, b, color, o = {}) { // ברק משונן
  const n = o.n || 9, w = o.w || .09, P = [], uv = [], ix = [], d = b.clone().sub(a), L = d.length(), up = Math.abs(d.y) > L * .8 ? v3(1, 0, 0) : v3(0, 1, 0);
  const s1 = d.clone().cross(up).normalize(), s2 = d.clone().cross(s1).normalize(); let k = 0;
  const strand = (off) => { let prev = null; for (let i = 0; i <= n; i++) { const t = i / n, j = i && i < n ? L * .055 * off : 0, c = a.clone().addScaledVector(d, t).addScaledVector(s1, rand(-j, j)).addScaledVector(s2, rand(-j, j)); if (prev) for (const s of [s1, s2]) { for (const [q, u] of [[prev, 0], [c, 1]]) for (const e of [-1, 1]) { P.push(q.x + s.x * w * e, q.y + s.y * w * e, q.z + s.z * w * e); uv.push(u * .6 + .2, (e + 1) / 2); } ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); k += 4; } prev = c; } };
  strand(1); if (o.fork !== 0) strand(1.9);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const m = mk(g, energy('flat', color, 0xffffff)); return add(m, o.life || .22, t => { m.material.uniforms.uA.value = (1 - t) * (Math.random() > .25 ? 1 : .3); });
}
export function skyBolt(p, color, o = {}) { const top = v3(p.x + rand(-5, 5), p.y + 28, p.z + rand(-5, 5)); bolt(top, v3(p.x, p.y, p.z), color, { n: 13, w: .16, life: .3, ...o }); light(p, color, 30, .25); burst(v3(p.x, p.y + .3, p.z), 12, [color, 0xffffff], { speed: 9, shape: 'spark', life: .4 }); ring(p, 3, color, .35); }
/** קוצים/קרח/סלע שעולים מהאדמה */
export function spike(p, size, color, life = 1.4, o = {}) {
  const mat = makeMat({ std: 1, rough: o.rough ?? .25 }); mat.color.set(color); mat.userData.u.uGlowC.value.set(color); mat.emissive.set(color).multiplyScalar(o.glow ?? .25);
  const m = new THREE.Mesh(o.rock ? gRock : gSpike, mat); m.castShadow = true; m.position.set(p.x, p.y, p.z); m.rotation.set(o.rx ?? rand(-.25, .25), rand(TAU), o.rz ?? rand(-.25, .25));
  return add(m, life, t => { const s = size * Math.min(1, t * life * 9) * (t > .8 ? (1 - t) * 5 : 1) + .001; m.scale.set(s * .9, s, s * .9); }, () => { if (!o.quiet) burst(v3(p.x, p.y + size, p.z), 5, color, { speed: 4, grav: 9, shape: 'flake', size: .3, norm: .6 }); });
}
export function tornado(p, h, r, color, life, o = {}) {
  const g = new THREE.Group();
  for (const [k, a] of [[1, .9], [.62, .7], [1.25, .35]]) { const m = mk(gCone, energy('twist', color, o.c2 ?? 0xffffff, a, 1, .25)); m.scale.set(r * k, h, r * k); g.add(m); }
  g.position.set(p.x, p.y, p.z);
  return add(g, life, (t, dt) => { g.children.forEach((m, i) => { m.rotation.y -= dt * (6 + i * 3); m.material.uniforms.uA.value = [.9, .7, .35][i] * Math.min(1, t * 8, (1 - t) * 6); }); if (dt && Math.random() < .5) { const a = rand(TAU), q = r * rand(.4, 1); part(g.position.x + Math.cos(a) * q, g.position.y + rand(h * .8), g.position.z + Math.sin(a) * q, -Math.sin(a) * 9, 3, Math.cos(a) * 9, color, { life: .5, size: .35, norm: .3 }); } o.upd?.(g, dt, t); });
}
export function disc(p, r, color, life, o = {}) { const m = mk(gDisc, energy('disc', color, o.c2 ?? 0xffffff, .9, 1, o.solid || 0), p.x, p.y + .15, p.z); return add(m, life, (t, dt) => { m.scale.setScalar(r * Math.min(1, t * life * 4)); m.material.uniforms.uA.value = (o.a ?? .8) * Math.min(1, (1 - t) * life * 2); o.upd?.(m, dt, t); }); }
export function blackhole(p, r, life, o = {}) {
  const g = new THREE.Group(), core = mk(gSphere, new THREE.MeshBasicMaterial({ color: 0x05000c })), sh = mk(gSphere, energy('shell', o.c || 0x9a4dff, 0xffd8ff, 1.2)), d = mk(gDisc, energy('disc', o.c || 0xb04dff, 0xffe0c0, 1.3));
  d.rotation.x = .35; g.add(core, sh, d); g.position.copy(p);
  return add(g, life, (t, dt) => { const k = Math.min(1, t * life * 4, (1 - t) * life * 5); core.scale.setScalar(r * .5 * k + .001); sh.scale.setScalar(r * .62 * k + .001); d.scale.setScalar(r * 1.6 * k + .001); d.rotation.y += dt * 3; if (dt) for (let i = 0; i < 2; i++) { const a = rand(TAU), q = r * 2.6; part(g.position.x + Math.cos(a) * q, g.position.y + rand(-1, 1), g.position.z + Math.sin(a) * q, -Math.cos(a) * q * 1.8 - Math.sin(a) * 5, 0, -Math.sin(a) * q * 1.8 + Math.cos(a) * 5, o.c || 0xc77dff, { life: .55, size: .3, drag: 0, end: .2 }); } o.upd?.(g, dt, t); });
}

// ---------- סימוני סכנה על הקרקע ----------
const teleFS = `uniform vec3 uC;uniform float uF,uA,uHalf,uTime;uniform int uK;varying vec2 vUv;void main(){vec2 p=vUv*2.-1.;float r=length(p),a=0.;
if(uK==0){if(r>1.)discard;a=.13+.33*step(r,uF)+smoothstep(.93,.97,r)*.9+.25*smoothstep(.06,0.,abs(r-uF));}
else if(uK==1){float an=abs(atan(p.x,p.y));if(r>1.||an>uHalf)discard;a=.13+.33*step(r,uF)+smoothstep(.95,.98,r)*.8+smoothstep(uHalf-.04,uHalf-.02,an)*.7;}
else {a=.13+.33*step(vUv.y,uF)+step(.94,abs(p.x))*.8+step(.985,abs(p.y))*.8;}
a*=uA*(.85+.15*sin(uTime*14.));gl_FragColor=vec4(uC*a,a*.35);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`;
function groundPlane(x, z, yaw, w, l, off, y) { // רשת שנצמדת לקרקע
  const g = new THREE.PlaneGeometry(1, 1, 12, 12), a = g.attributes.position, s = Math.sin(yaw), c = Math.cos(yaw);
  for (let i = 0; i < a.count; i++) { const lx = a.getX(i) * w, lz = (a.getY(i) + off) * l, X = x + lx * c + lz * s, Z = z - lx * s + lz * c; let gy = groundAt(X, Z, y + 2.5); if (Math.abs(gy - y) > 5) gy = y; a.setXYZ(i, X, gy + .22, Z); }
  g.computeBoundingSphere(); return g;
}
export function tele(kind, p, o, time) { // kind: circle{r} | cone{r,half,yaw} | line{w,l,yaw}
  const yaw = o.yaw || 0, g = kind === 'line' ? groundPlane(p.x, p.z, yaw, o.w, o.l, .5, p.y) : groundPlane(p.x, p.z, yaw, o.r * 2, o.r * 2, 0, p.y);
  const m = mk(g, new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: teleFS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uC: { value: new THREE.Color(o.color || 0xff3a2a) }, uF: { value: 0 }, uA: { value: 1 }, uHalf: { value: o.half || 1 }, uTime: U.time, uK: { value: { circle: 0, cone: 1, line: 2 }[kind] } } }));
  return add(m, time + .12, t => { const q = t * (time + .12) / time; m.material.uniforms.uF.value = Math.min(1, q); m.material.uniforms.uA.value = q > 1 ? 1.8 : 1; });
}

// ---------- אורות ----------
const lights = [];
export function initLights(scene) { const n = G.lite ? 0 : G.quality === 'low' ? 1 : 3; for (let i = 0; i < n; i++) { const l = new THREE.PointLight(0xffffff, 0, 22, 1.6); scene.add(l); lights.push({ l, t: 0, life: 1, i: 0 }); } }
export function light(p, color, intensity = 25, life = .3) { if (!lights.length) { G.flash = { p: v3(p.x, p.y + 2.6, p.z), c: color, i: intensity * .8, t: 0, life }; return; } let b = lights[0]; for (const x of lights) if (x.life - x.t < b.life - b.t) b = x; b.l.position.set(p.x, p.y + 1.2, p.z); b.l.color.set(color); b.i = intensity * 2; b.t = 0; b.life = life; }

export function explode(p, r, colors, o = {}) {
  const c = Array.isArray(colors) ? colors : [colors];
  shell(p, r * .85, c[0], .4, { c2: c[1] }); ring(v3(p.x, groundAt(p.x, p.z, p.y + 1), p.z), r * 1.15, c[0], .5, { c2: c[1] });
  burst(p, o.n || 14 + r * 6, c, { speed: r * 3.2, life: .7, size: .3 + r * .12, shape: o.shape, grav: o.grav ?? 3 });
  if (o.smoke) burst(p, 8, o.smoke, { speed: r * 1.2, life: 1.1, size: r * .5, end: 1.8, shape: 'smoke', norm: 1, alpha: .5, up: 1.5 });
  light(p, c[0], 14 + r * 6, .35);
}
/** עותק אחד מכל חומר שנשאר בזיכרון, כדי שהקרב הראשון לא ייתקע על הידור */
export function warm() { const g = new THREE.Group(), mt = makeMat({ std: 1, rough: .25 }); for (const m of [energy('flat', 0xffffff), new THREE.MeshBasicMaterial({ color: 0x05000c }), new THREE.MeshLambertMaterial({ color: 0x888888 })]) g.add(new THREE.Mesh(gOct, m)); for (const c of [0, 1]) { const m = new THREE.Mesh(gSpike, mt); m.castShadow = true; m.receiveShadow = !!c; g.add(m); } return g; }
export { gSphere, gCyl, gDisc, gOct, gIco, gSpike, gRock, gArc };

export function stepFx(dt) {
  stepParticles(dt);
  let n = 0; for (let i = 0; i < live.length; i++) { const e = live[i]; if (e.dead) continue; e.t += dt; if (e.t >= e.life) { kill(e); continue; } e.upd?.(e.t / e.life, dt, e.obj); live[n++] = e; }
  live.length = n;
  for (const x of lights) { x.t += dt; x.l.intensity = x.i * Math.max(0, 1 - x.t / x.life); }
}
