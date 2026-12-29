// בונה גאומטריה: מאחד צורות פשוטות לרשת אחת עם צבעי קודקוד וזוהר
import { THREE, G, noise, clamp, lerp } from './core.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
// סוג משטח לפי צבע הבסיס: 1 אבן בנויה, 2 קרשים, 3 רעפים, 4 קליפת עץ, 5 עלים, 6 לוחות בטון
export const KIND = new Map();
const _v = new THREE.Vector3(), _r = new THREE.Vector3(), _t = new THREE.Vector3();
/** רמת פירוט: 1 מלא, קטן מזה לעצמים רחוקים */
export const LOD = { k: 1 };
const sg_ = (n, m = 4) => LOD.k < 1 ? Math.max(m, Math.round(n * .55)) : n;
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.w = []; this.k = []; this.u = []; }
  /** o: {p,r,s,glow,flat,sway,c2 (צבע בקצה העליון)} */
  add(geo, color, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (o.d1) o.d = o.d1; if (o.jitter) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = Math.sin(x * 12.9 + y * 78.2 + z * 37.7) * o.jitter; a.setXYZ(i, x * (1 + k), y * (1 + k * .6), z * (1 + k)); } }
    if (o.flat || o.jitter) g.computeVertexNormals();
    if (o.soft) { const a = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < a.count; i++) { _v.fromBufferAttribute(a, i).normalize(); _r.fromBufferAttribute(n, i).lerp(_v, o.soft).normalize(); n.setXYZ(i, _r.x, _r.y, _r.z); } }
    g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y || 1;
    const lo = new THREE.Color(color), hi = new THREE.Color(o.c2 ?? color);
    const src = g.attributes.position; const cols = [];
    for (let i = 0; i < src.count; i++) { _c.copy(lo).lerp(hi, (src.getY(i) - y0) / (y1 - y0 || 1)); cols.push(_c.r, _c.g, _c.b); }
    const p = o.p || [0, 0, 0], r = o.r || [0, 0, 0], s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
    _m.compose(new THREE.Vector3(...p), _q.setFromEuler(_e.set(...r)), new THREE.Vector3(...s)); g.applyMatrix4(_m);
    const P = g.attributes.position.array, N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
    const kd = o.k ?? KIND.get(color) ?? 0; for (let i = 0; i < cols.length; i++) this.c.push(cols[i]);
    for (let i = 0; i < src.count; i++) { this.g.push(o.glow || 0); this.w.push(o.sway ? o.sway * Math.max(0, P[i * 3 + 1]) : 0); this.k.push(kd); this.u.push(0, 0); }
    return this;
  }
  /** ארבע פינות של כרטיס עלים; c = תא באטלס (0 עלים, 1 מחטים, 2 כף דקל, 3 עלה רחב) */
  card(q, nn, cols, cell, sway = 0) {
    const cu = (cell % 2) * .5, cv = (cell >> 1) * .5, uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(...q[i]); this.n.push(...nn[i]); this.c.push(...cols[i]); this.g.push(0); this.w.push(sway * Math.max(0, q[i][1])); this.k.push(5); this.u.push(cu + .01 + uv[i][0] * .48, cv + .01 + uv[i][1] * .48); }
    return this;
  }
  /** גוש עלווה: ליבה כהה וכרטיסי עלים סביבה עם נורמלים כדוריים, כך שהאור נשפך על הגוש כולו */
  leaves(x, y, z, r, c, c2, n = 11, o = {}) {
    const lo = new THREE.Color(c), hi = new THREE.Color(c2), sy = o.sy ?? 1, sz = o.size ?? 1.12, seed = o.seed ?? (x * 7 + z * 13 + y * 3); const far = LOD.k < 1; if (far) n = Math.max(4, Math.round(n * LOD.k)); this.ico(r * (far ? .84 : .74), lo.clone().multiplyScalar(.5).getHex(), { c2: lo.getHex(), p: [x, y, z], s: [1, sy, 1], d: 1, soft: 1, sway: o.sway || 0 });
    for (let i = 0; i < n; i++) {
      const v = 1 - (i + .5) / n * 1.72, a = i * 2.39996 + seed, h = Math.sqrt(Math.max(0, 1 - v * v)); _v.set(Math.cos(a) * h, v, Math.sin(a) * h); _r.set(Math.sin(a * 1.7 + seed), .3, Math.cos(a * 2.3)).cross(_v).normalize(); _t.crossVectors(_v, _r).normalize(); const tl = .34 * Math.sin(i * 3.1 + seed), w = r * sz * (far ? 1.32 : 1) * (.86 + .28 * Math.abs(Math.sin(i * 5.3))), q = [], nn = [], cs = [];
      for (const [a1, b1] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const px = _v.x * r * .72 + (_r.x * a1 + _t.x * b1) * w * .62 + _v.x * b1 * tl * r * .5, py = _v.y * r * .72 + (_r.y * a1 + _t.y * b1) * w * .62 + _v.y * b1 * tl * r * .5, pz = _v.z * r * .72 + (_r.z * a1 + _t.z * b1) * w * .62 + _v.z * b1 * tl * r * .5, l = Math.hypot(px, py, pz) || 1; q.push([x + px, y + py * sy, z + pz]); nn.push([px / l, py / l * .8 + .25, pz / l]); _c.copy(lo).lerp(hi, clamp(py / r * .55 + .5)); cs.push([_c.r, _c.g, _c.b]); }
      this.card(q, nn, cs, o.cell || 0, o.sway || 0);
    } return this;
  }
  /** עלים שיוצאים מגזע: מחטים או כפות דקל */
  fan(y, r0, r1, dy, n, w, c, c2, cell, o = {}) {
    if (LOD.k < 1) { const m = Math.max(4, Math.round(n * .6)); w *= n / m; n = m; }
    const lo = new THREE.Color(c), hi = new THREE.Color(c2), ox = o.x || 0, sg = o.seg || 1; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + (o.a || 0) + Math.sin(i * 9) * .12, ca = Math.cos(a), sa = Math.sin(a); for (let s = 0; s < sg; s++) { const pt = k => { const t = k / sg, rr = r0 + (r1 - r0) * t; return [rr, y + (o.up || 0) * Math.sin(t * Math.PI * .8) + dy * t * t ** (sg > 1 ? .6 : 0)]; }, [ra, ya] = pt(s), [rb, yb] = pt(s + 1), q = [[ra, ya, -w], [ra, ya, w], [rb, yb, w], [rb, yb, -w]].map(([rr, yy, ww]) => [ox + ca * rr - sa * ww, yy, sa * rr + ca * ww]), nn = [0, 1, 2, 3].map(() => [ca * .62, .78, sa * .62]), t0 = lo.clone().lerp(hi, s / sg).toArray(), t1 = lo.clone().lerp(hi, (s + 1) / sg).toArray(), n0 = this.u.length; this.card(q, nn, [t0, t0, t1, t1], cell, o.sway || 0); if (sg > 1) for (let k = 0; k < 6; k++) { const j = n0 + k * 2 + 1, v0 = (cell >> 1) * .5; this.u[j] = v0 + .01 + ((this.u[j] - v0 - .01) / .48 + s) / sg * .48; } } } return this;
  }
  box(w, h, d, c, o) { return this.add(new THREE.BoxGeometry(w, h, d), c, o); }
  cyl(rt, rb, h, c, o = {}) { return this.add(new THREE.CylinderGeometry(rt, rb, h, sg_(o.seg || 10), o.hs || 1), c, o); }
  cone(r, h, c, o = {}) { return this.add(new THREE.ConeGeometry(r, h, sg_(o.seg || 8), 1, !!o.open), c, o); }
  sph(r, c, o = {}) { return this.add(new THREE.SphereGeometry(r, sg_(o.seg || 14), sg_(o.rows || 10, 3)), c, o); }
  cap(r, l, c, o = {}) { return this.add(new THREE.CapsuleGeometry(r, l, LOD.k < 1 ? 2 : 4, sg_(o.seg || 10)), c, o); }
  ico(r, c, o = {}) { return this.add(new THREE.IcosahedronGeometry(r, o.d || 0), c, { flat: true, soft: (o.d || 0) > 0 ? .62 : 0, ...o }); }
  tor(r, t, c, o = {}) { return this.add(new THREE.TorusGeometry(r, t, 8, o.seg || 24, o.arc || Math.PI * 2), c, o); }
  lathe(pts, c, o = {}) { return this.add(new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(a[0], a[1])), sg_(o.seg || 16)), c, o); }
  build() {
    const b = new THREE.BufferGeometry(), f = (n, a, k) => b.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('glow', this.g, 1); f('sway', this.w, 1); f('kind', this.k, 1); f('uv', this.u, 2);
    b.computeBoundingSphere(); return b;
  }
}

export const U = { time: { value: 0 }, glow: { value: 1 }, det: { value: null }, leaf: { value: null } };
/** מרקם צבע אפור שמוכפל בצבע: משיחות מכחול רכות */
export function detailTex() {
  if (U.det.value) return U.det.value; const s = 256, c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'), im = x.createImageData(s, s), P = 8;
  const pn = (a, b, f) => { const w = v => ((v % f) + f) % f, xi = Math.floor(a), zi = Math.floor(b), u = a - xi, v = b - zi, uu = u * u * (3 - 2 * u), vv = v * v * (3 - 2 * v), q = (i, j) => noise(w(i) * 1.0 + f * 31, w(j) * 1.0 + f * 17); return lerp(lerp(q(xi, zi), q(xi + 1, zi), uu), lerp(q(xi, zi + 1), q(xi + 1, zi + 1), uu), vv); };
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { let v = 0, a = .5; for (let o = 0; o < 5; o++) { const f = P << o; v += a * pn(i / s * f, j / s * f, f); a *= .56; } const k = (j * s + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = clamp(.62 + (v / 1.2 - .5) * 1.1) * 255; im.data[k + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return U.det.value = t;
}
/** אטלס עלים: שקיפות + הצללה באפור */
function leafTex() {
  const S = 512, H = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), R = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5; return v - Math.floor(v); };
  const leaf = (px, py, a, l, w, g) => { x.save(); x.translate(px, py); x.rotate(a); const gr = x.createLinearGradient(0, -w, 0, w); gr.addColorStop(0, `rgb(${g + 34},${g + 34},${g + 34})`); gr.addColorStop(.5, `rgb(${g + 10},${g + 10},${g + 10})`); gr.addColorStop(.51, `rgb(${g - 22},${g - 22},${g - 22})`); gr.addColorStop(1, `rgb(${g},${g},${g})`); x.fillStyle = gr; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .45, -w * 1.5, l, 0); x.quadraticCurveTo(l * .45, w * 1.5, 0, 0); x.fill(); x.restore(); };
  for (let i = 0; i < 64; i++) { const t = 1 - i / 64, a = i * 2.4, d = t * 74; leaf(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, a + (R(i) - .5) * 1.1, 44 + R(i + 90) * 12, 13 + R(i + 40) * 5, 150 + (1 - t) * 62 + R(i + 7) * 24); }
  x.save(); x.beginPath(); x.rect(H, 0, H, H); x.clip(); for (let i = 0; i < 150; i++) { const u = R(i), v = i / 150; leaf(H + 26 + u * 204, 6 + v * 178, Math.PI / 2 + (u - .5) * 1.25, 52 + R(i + 9) * 22, 6.5, 128 + v * 80 + R(i + 30) * 36); } x.restore();
  x.fillStyle = '#999'; x.fillRect(124, H + 2, 8, 236); for (let i = 0; i < 26; i++) { const v = i / 26, l = 34 + Math.sin(Math.min(1, v * 1.5 + .12) * Math.PI * .5) * 84 * (1 - v * .72); for (const s of [-1, 1]) leaf(128, H + 4 + v * 218, s > 0 ? .62 : Math.PI - .62, l, 9, 170 + v * 40 + (s > 0 ? 18 : -14)); }
  leaf(H + 128, H + 6, Math.PI / 2, 244, 76, 185);
  const im = x.getImageData(0, 0, S, S), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) d[i] = d[i + 1] = d[i + 2] = 170; const t = new THREE.DataTexture(new Uint8Array(d.buffer), S, S, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return U.leaf.value = t;
}
/** חומר משותף לכל העולם: צבעי קודקוד + זוהר + רוח + הבזק פגיעה, ובעולם גם דוגמאות משטח מצוירות */
export function makeMat(o = {}) {
  const M = o.std ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial, prop = !o.std && !o.plain; if (prop && !U.leaf.value) { leafTex(); detailTex(); }
  const m = new M({ vertexColors: true, side: o.double ? THREE.DoubleSide : THREE.FrontSide, transparent: !!o.transparent, opacity: o.opacity ?? 1 });
  if (o.std) { m.roughness = o.rough ?? .62; m.metalness = o.metal ?? .08; }
  m.userData.u = { uFlash: { value: 0 }, uTint: { value: new THREE.Color(0xffffff) }, uTintK: { value: 0 }, uRim: { value: o.rim ?? 0 }, uRimC: { value: new THREE.Color(o.rimC ?? 0xffffff) }, uGlowC: { value: new THREE.Color(0xffffff) } };
  if (prop) { m.defines = { PROP: 1 }; if (o.far) m.defines.FAR = 1; if (G.lite) m.defines.LITE = 1; }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u, { uTime: U.time, uGlowK: U.glow, uDet: U.det, uLeaf: U.leaf });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute float glow;attribute float sway;varying float vGlow;uniform float uTime;
#ifdef PROP
attribute float kind;varying float vK,vSw,vTn;varying vec2 vLf;varying vec3 vOP,vON;
#endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vGlow=glow;
      #ifdef PROP
        vK=kind;vSw=sway;vLf=uv;vOP=position;vON=normal;vTn=.5;
        #ifdef USE_INSTANCING
          vTn=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9,78.2)))*437.5);
        #endif
      #endif
      if(sway>0.){ vec4 wp=modelMatrix*vec4(position,1.);
      #ifdef USE_INSTANCING
        wp=modelMatrix*instanceMatrix*vec4(position,1.);
      #endif
      float s1=sin(uTime*1.4+wp.x*.12+wp.z*.1)+.4*sin(uTime*3.7+wp.x*.7); transformed.x+=s1*sway*.02; transformed.z+=s1*sway*.013;
      #ifdef PROP
        if(kind>4.5&&kind<5.5) transformed+=normal*sin(uTime*2.6+position.x*3.+position.y*2.)*.035;
      #endif
      }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vGlow;uniform float uFlash,uTintK,uRim,uGlowK;uniform vec3 uTint,uRimC,uGlowC;
#ifdef PROP
varying float vK,vSw,vTn;varying vec2 vLf;varying vec3 vOP,vON;uniform sampler2D uDet,uLeaf;
float h21(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}
float bev(vec2 f,vec2 s,float w){vec2 e=min(f,1.-f)*s;return smoothstep(0.,w,min(e.x,e.y));}
#endif`)
      .replace('#include <color_fragment>', `#include <color_fragment>
#ifdef PROP
{ vec3 on=normalize(vON),an=abs(on);vec2 q=an.y>.72?vOP.xz:(an.x>an.z?vOP.zy:vOP.xy);vec3 c=diffuseColor.rgb;
  if(vK>4.5&&vK<5.5){ vec4 t=texture2D(uLeaf,vLf);if(t.a<.42)discard;c*=.34+t.r*1.02;c*=mix(vec3(1.),mix(vec3(.80,1.,.88),vec3(1.16,1.03,.74),vTn),step(c.b*1.3,c.g)); }
  else {
#ifdef FAR
    c*=.98;
#else
    float n1=texture2D(uDet,q*.13).r;
#ifdef LITE
    c*=.68+n1*.52;
#else
    float n2=texture2D(uDet,q*.5+.3).r;c*=.5+n1*.5+n2*.32;
#endif
    if(vK<.5) c*=1.+smoothstep(.35,.95,on.y)*.12;
    else if(vK<1.5){ vec2 b=q/vec2(1.5,.75);float rw=floor(b.y);b.x+=rw*.5+h21(vec2(rw,3.))*.3;vec2 id=floor(b);float r=h21(id),e=bev(fract(b),vec2(1.5,.75),.075);c*=mix(1.,.84+r*.3,.8);c=mix(c*vec3(.60,.56,.62),c,mix(1.,e,.75));c*=1.+.1*smoothstep(.7,.95,fract(b.y))*e; }
    else if(vK<2.5){ float pl=q.x/.42;float id=floor(pl),g=texture2D(uDet,vec2(q.x*1.6,q.y*.09)+id*.37).r;c*=(.78+h21(vec2(id,7.))*.36)*(.62+g*.62)*mix(.5,1.,smoothstep(0.,.09,min(fract(pl),1.-fract(pl)))); }
    else if(vK<3.5){ vec2 b=vec2(q.x/.95,vOP.y/.8);float rw=floor(b.y);b.x+=mod(rw,2.)*.5;vec2 f=fract(b);float r=h21(floor(b)),d=length(vec2((f.x-.5)*1.05,max(0.,.52-f.y)*1.05));c*=(.82+r*.34)*mix(.55,1.1,smoothstep(.56,.46,d))*mix(1.12,.78,f.y); }
    else if(vK<4.5){ float g=texture2D(uDet,vec2(q.x*.95,q.y*.12)).r;c*=.42+smoothstep(.36,.78,g)*.86; }
    else { vec2 b=q/vec2(3.4,3.4);float e=bev(fract(b),vec2(3.4),.07);c*=(1.+h21(floor(b))*.2)*mix(.7,1.,e);c*=mix(.86,1.,smoothstep(.3,.5,n1)); }
#endif
    if(vSw<=0.&&vGlow<.05)c*=mix(vec3(.60,.62,.74),vec3(1.),smoothstep(-.2,1.7,vOP.y)); }
  diffuseColor.rgb=c; }
#endif
diffuseColor.rgb=mix(diffuseColor.rgb,uTint*(.35+dot(diffuseColor.rgb,vec3(.45))),uTintK);`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
#ifdef PROP
if(vK>4.5&&vK<5.5)normal=normalize(vNormal);
#endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance+=vColor.rgb*uGlowC*vGlow*uGlowK+vec3(uFlash);
      #ifdef STANDARD
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.15,.135,.125);
      #endif
      #ifdef PROP
      {
#ifndef FAR
float rr=1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(.7,.85,1.)*rr*rr*rr*.3;
#endif
if(vK>4.5&&vK<5.5)totalEmissiveRadiance+=diffuseColor.rgb*.16; }
      #endif
      if(uRim>0.){ float rr=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),3.); totalEmissiveRadiance+=uRimC*rr*uRim*(.55+.45*normalize(vNormal).y); }`);
  };
  m.customProgramCacheKey = () => 'potl' + (o.std ? 1 : prop ? 2 : 0);
  return m;
}
export const propMat = makeMat();
export const propMat2 = makeMat({ double: true });
export const farMat = makeMat({ far: 1 }), farMat2 = makeMat({ far: 1, double: true });
/** נקרא אחרי שנקבעה רמת הגרפיקה: גרסה קלה של החומרים לטלפון */
export const liteMats = () => { for (const m of [propMat, propMat2, farMat, farMat2]) { m.defines.LITE = 1; m.needsUpdate = true; } };
const leafDepth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); leafDepth.onBeforeCompile = s => { s.uniforms.uLeaf = U.leaf; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind;varying float vK;varying vec2 vLf;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=kind;vLf=uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK;varying vec2 vLf;uniform sampler2D uLeaf;').replace('#include <map_fragment>', '#include <map_fragment>\nif(vK>4.5&&vK<5.5&&texture2D(uLeaf,vLf).a<.42)discard;'); };
export { leafDepth };
export function mesh(geo, mat = propMat, cast = true) { const lf = geo instanceof Geo && geo.k.includes(5), m = new THREE.Mesh(geo instanceof Geo ? geo.build() : geo, lf && mat === propMat ? propMat2 : mat); if (lf) m.customDepthMaterial = leafDepth; m.castShadow = cast; m.receiveShadow = true; return m; }
