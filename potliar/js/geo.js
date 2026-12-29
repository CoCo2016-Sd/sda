// בונה גאומטריה: מאחד צורות פשוטות לרשת אחת עם צבעי קודקוד וזוהר
import { THREE, G } from './core.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.w = []; }
  /** o: {p,r,s,glow,flat,sway,c2 (צבע בקצה העליון)} */
  add(geo, color, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (o.jitter) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = Math.sin(x * 12.9 + y * 78.2 + z * 37.7) * o.jitter; a.setXYZ(i, x * (1 + k), y * (1 + k * .6), z * (1 + k)); } }
    if (o.flat || o.jitter) g.computeVertexNormals();
    g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y || 1;
    const lo = new THREE.Color(color), hi = new THREE.Color(o.c2 ?? color);
    const src = g.attributes.position; const cols = [];
    for (let i = 0; i < src.count; i++) { _c.copy(lo).lerp(hi, (src.getY(i) - y0) / (y1 - y0 || 1)); cols.push(_c.r, _c.g, _c.b); }
    const p = o.p || [0, 0, 0], r = o.r || [0, 0, 0], s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
    _m.compose(new THREE.Vector3(...p), _q.setFromEuler(_e.set(...r)), new THREE.Vector3(...s)); g.applyMatrix4(_m);
    const P = g.attributes.position.array, N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
    for (let i = 0; i < cols.length; i++) this.c.push(cols[i]);
    for (let i = 0; i < src.count; i++) { this.g.push(o.glow || 0); this.w.push(o.sway ? o.sway * Math.max(0, P[i * 3 + 1]) : 0); }
    return this;
  }
  box(w, h, d, c, o) { return this.add(new THREE.BoxGeometry(w, h, d), c, o); }
  cyl(rt, rb, h, c, o = {}) { return this.add(new THREE.CylinderGeometry(rt, rb, h, o.seg || 10, o.hs || 1), c, o); }
  cone(r, h, c, o = {}) { return this.add(new THREE.ConeGeometry(r, h, o.seg || 8), c, o); }
  sph(r, c, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg || 14, o.rows || 10), c, o); }
  cap(r, l, c, o = {}) { return this.add(new THREE.CapsuleGeometry(r, l, 4, o.seg || 10), c, o); }
  ico(r, c, o = {}) { return this.add(new THREE.IcosahedronGeometry(r, o.d || 0), c, { flat: true, ...o }); }
  tor(r, t, c, o = {}) { return this.add(new THREE.TorusGeometry(r, t, 8, o.seg || 24, o.arc || Math.PI * 2), c, o); }
  lathe(pts, c, o = {}) { return this.add(new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(a[0], a[1])), o.seg || 16), c, o); }
  build() {
    const b = new THREE.BufferGeometry(), f = (n, a, k) => b.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('glow', this.g, 1); f('sway', this.w, 1);
    b.computeBoundingSphere(); return b;
  }
}

export const U = { time: { value: 0 }, glow: { value: 1 } };
/** חומר משותף לכל העולם: צבעי קודקוד + זוהר + התנופפות ברוח + הבזק פגיעה */
export function makeMat(o = {}) {
  const M = o.std ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial;
  const m = new M({ vertexColors: true, side: o.double ? THREE.DoubleSide : THREE.FrontSide, transparent: !!o.transparent, opacity: o.opacity ?? 1 });
  if (o.std) { m.roughness = o.rough ?? .62; m.metalness = o.metal ?? .08; }
  m.userData.u = { uFlash: { value: 0 }, uTint: { value: new THREE.Color(0xffffff) }, uTintK: { value: 0 }, uRim: { value: o.rim ?? 0 }, uRimC: { value: new THREE.Color(o.rimC ?? 0xffffff) }, uGlowC: { value: new THREE.Color(0xffffff) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u, { uTime: U.time, uGlowK: U.glow });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow;attribute float sway;varying float vGlow;uniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vGlow=glow;
      if(sway>0.){ vec4 wp=modelMatrix*vec4(position,1.);
      #ifdef USE_INSTANCING
        wp=modelMatrix*instanceMatrix*vec4(position,1.);
      #endif
      float s1=sin(uTime*1.4+wp.x*.12+wp.z*.1)+.4*sin(uTime*3.7+wp.x*.7); transformed.x+=s1*sway*.02; transformed.z+=s1*sway*.013; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;uniform float uFlash,uTintK,uRim,uGlowK;uniform vec3 uTint,uRimC,uGlowC;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,uTint*(.35+dot(diffuseColor.rgb,vec3(.45))),uTintK);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance+=vColor.rgb*uGlowC*vGlow*uGlowK+vec3(uFlash);
      if(uRim>0.){ float rr=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),3.); totalEmissiveRadiance+=uRimC*rr*uRim; }`);
  };
  m.customProgramCacheKey = () => 'potl' + (o.std ? 1 : 0);
  return m;
}
export const propMat = makeMat();
export const propMat2 = makeMat({ double: true });
export function mesh(geo, mat = propMat, cast = true) { const m = new THREE.Mesh(geo instanceof Geo ? geo.build() : geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; }
