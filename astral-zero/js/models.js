// Procedural skinned characters: every body is one merged, rigidly skinned mesh plus one ink hull.
import * as THREE from 'three';
import { toon, outlineMat, canvasTex } from './render.js';
import { rng, lerp, TAU } from './util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/* ---------- shape kit ---------- */
export const sph = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
export const cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
export const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
export const oct = (r, d = 0) => new THREE.OctahedronGeometry(r, d);
export const tor = (r, t, arc = TAU, n = 24) => new THREE.TorusGeometry(r, t, 6, n, arc);
export const lathe = (pts, n = 14) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n);
// tapered limb hanging down from the joint
export function limb(r1, r2, len, n = 10) { const p = []; for (let i = 0; i <= 4; i++) { const a = -Math.PI / 2 + i / 4 * Math.PI / 2; p.push([Math.cos(a) * r2, -len + Math.sin(a) * r2]); } for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; p.push([Math.cos(a) * r1, Math.sin(a) * r1]); } p[0][0] = p[9][0] = 0.0001; return lathe(p, n); }
// curved spike (hair, horns, claws): grows along +Y, bends towards +Z
export function spike(r, len, bend = 0, flat = 1, n = 6, seg = 5) {
  const g = new THREE.ConeGeometry(r, len, n, seg); g.translate(0, len / 2, 0); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / len, a = bend * t; const x = p.getX(i) * (1 + .35 * Math.sin(t * Math.PI)), z = p.getZ(i) * flat; p.setXYZ(i, x, Math.cos(a) * t * len + -Math.sin(a) * z, Math.sin(a) * t * len + Math.cos(a) * z); }
  g.computeVertexNormals(); return g;
}
// blobby organic mass
export function blob(r, seed = 1, amp = .18, d = 2) { const g = new THREE.IcosahedronGeometry(r, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + amp * (Math.sin(x * 3.1 / r + seed) * Math.cos(y * 2.7 / r + seed * 2) + .6 * Math.sin(z * 4.3 / r + seed * 3)); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; }
// extruded flat outline, for blades and plates
export function plate(pts, t = .04, bevel = .02) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, steps: 1, curveSegments: 6 }); g.translate(0, 0, -t / 2); return g; }

const col = new THREE.Color(), nm = new THREE.Matrix3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
export function xf(o = {}) { const s = o.s ?? 1; return new THREE.Matrix4().compose(V(...(o.p || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0]))), Array.isArray(s) ? V(...s) : V(s, s, s)); }
// Merge [{g, m, c, glow, b}] into one geometry with colour, glow, averaged-normal and bone attributes.
export function merge(parts) {
  let n = 0; const list = parts.map(p => { const g = p.g.index ? p.g.toNonIndexed() : p.g; n += g.attributes.position.count; return { ...p, g }; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), G = new Float32Array(n), O = new Float32Array(n * 3), UV = new Float32Array(n * 2), SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4); let o = 0; const v = V(), w = V();
  for (const p of list) {
    const a = p.g.attributes, k = a.position.count; m4.copy(p.m || new THREE.Matrix4()); nm.getNormalMatrix(m4); col.set(p.c ?? 0xffffff); const flip = m4.determinant() < 0; const acc = new Map(), keys = [];
    for (let i = 0; i < k; i++) {
      const j = flip ? i - i % 3 + [0, 2, 1][i % 3] : i; v.fromBufferAttribute(a.position, j); const id = Math.round(v.x * 500) + ',' + Math.round(v.y * 500) + ',' + Math.round(v.z * 500); keys.push(id);
      v.applyMatrix4(m4).toArray(P, (o + i) * 3); w.fromBufferAttribute(a.normal, j).applyMatrix3(nm).normalize().toArray(N, (o + i) * 3);
      let s = acc.get(id); if (!s) acc.set(id, s = V()); s.add(w); col.toArray(C, (o + i) * 3); G[o + i] = p.glow || 0; if (a.uv) { UV[(o + i) * 2] = a.uv.getX(j); UV[(o + i) * 2 + 1] = a.uv.getY(j); }
      SI[(o + i) * 4] = p.b || 0; SW[(o + i) * 4] = 1;
    }
    for (const s of acc.values()) s.normalize().multiplyScalar(p.ol ?? 1); for (let i = 0; i < k; i++) acc.get(keys[i]).toArray(O, (o + i) * 3); o += k;
  }
  const g = new THREE.BufferGeometry(), A = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(a, s));
  A('position', P, 3); A('normal', N, 3); A('color', C, 3); A('aGlow', G, 1); A('aOut', O, 3); A('uv', UV, 2); A('skinIndex', SI, 4); A('skinWeight', SW, 4); return g;
}

export class Rig {
  constructor() { this.bones = []; this.b = {}; this.parts = []; this.ex = []; }
  bone(name, parent, x, y, z) { const b = new THREE.Bone(); b.name = name; b.position.set(x, y, z); b.userData.rest = b.position.clone(); if (parent) this.b[parent].add(b); this.b[name] = b; b.userData.i = this.bones.push(b) - 1; return this; }
  add(bone, g, c, o = {}) { this.parts.push({ bone, g, c, o }); return this; }
  extra(bone, obj) { this.ex.push([bone, obj]); return this; } // unskinned attachment (face, weapon)
  build({ outline = .018, rim = .9, scale = 1, radius = 2 } = {}) {
    const root = new THREE.Group(), rb = this.bones[0]; rb.updateMatrixWorld(true);
    const geo = merge(this.parts.map(p => ({ g: p.g, m: this.b[p.bone].matrixWorld.clone().multiply(xf(p.o)), c: p.c, glow: p.o.glow, ol: p.o.ol, b: this.b[p.bone].userData.i })));
    const mat = toon({ vertexColors: true, rim, glowAttr: true }), sk = new THREE.Skeleton(this.bones), mesh = new THREE.SkinnedMesh(geo, mat), out = new THREE.SkinnedMesh(geo, outlineMat(outline));
    root.add(rb); for (const m of [mesh, out]) { root.add(m); m.bind(sk, new THREE.Matrix4()); m.boundingSphere = new THREE.Sphere(V(0, radius * .5, 0), radius * 1.6); }
    mesh.castShadow = true; mesh.receiveShadow = true; for (const [b, o] of this.ex) this.b[b].add(o); root.scale.setScalar(scale);
    return { root, bones: this.b, mesh, out, mat, u: mat.userData.u, scale, dispose() { geo.dispose(); mat.dispose(); out.material.dispose(); sk.dispose(); root.removeFromParent(); } };
  }
}

/* ---------- anime face ---------- */
const faces = {};
function faceTex(o) {
  const k = JSON.stringify(o); if (faces[k]) return faces[k];
  // three expression cells: open / closed / fierce
  return faces[k] = canvasTex(1536, 512, g => {
    for (let c = 0; c < 3; c++) for (const s of [-1, 1]) {
      g.save(); g.translate(c * 512 + 256, 0); g.scale(s, 1); g.lineCap = 'round'; const x = 98, y = 268; // drawn for one eye, mirrored
      if (c === 1) { g.strokeStyle = o.lash; g.lineWidth = 13; g.beginPath(); g.moveTo(x - 52, y + 8); g.quadraticCurveTo(x, y + 36, x + 56, y + 2); g.stroke(); }
      else {
        const h = c === 2 ? 44 : 60, w = 47; g.save(); g.beginPath(); g.moveTo(x - w, y + 6); g.bezierCurveTo(x - 38, y - h, x + 30, y - h - 8, x + w + 8, y - 14); g.bezierCurveTo(x + w, y + 38, x + 24, y + 56, x - 6, y + 54); g.bezierCurveTo(x - 32, y + 50, x - 42, y + 32, x - w, y + 6); g.closePath(); g.fillStyle = '#fdfbff'; g.fill(); g.clip();
        const ix = x + 1, iy = y + 4, gr = g.createLinearGradient(0, iy - 52, 0, iy + 52); gr.addColorStop(0, o.dark); gr.addColorStop(.5, o.eye); gr.addColorStop(1, o.light); g.fillStyle = gr; g.beginPath(); g.ellipse(ix, iy, 34, 50, 0, 0, TAU); g.fill();
        g.fillStyle = 'rgba(8,6,24,.88)'; g.beginPath(); g.ellipse(ix, iy + 2, 14, 24, 0, 0, TAU); g.fill(); g.strokeStyle = o.dark; g.lineWidth = 6; g.beginPath(); g.ellipse(ix, iy, 34, 50, 0, 0, TAU); g.stroke();
        g.fillStyle = 'rgba(30,20,60,.3)'; g.fillRect(x - 70, y - 80, 150, 44); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ix + s * -13, iy - 22, 11, 14, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(ix + s * 14, iy + 22, 6, 0, TAU); g.fill(); g.restore();
        g.strokeStyle = o.lash; g.fillStyle = o.lash; g.lineWidth = 12; g.beginPath(); g.moveTo(x - w - 2, y + 4); g.bezierCurveTo(x - 38, y - h - 2, x + 30, y - h - 10, x + w + 10, y - 16); g.stroke(); g.beginPath(); g.moveTo(x + 26, y - h + 12); g.lineTo(x + w + 30, y - 36); g.lineTo(x + w + 8, y - 4); g.fill(); g.lineWidth = 4; g.beginPath(); g.moveTo(x - 22, y + 56); g.quadraticCurveTo(x + 8, y + 62, x + 30, y + 44); g.stroke();
      }
      g.strokeStyle = o.brow; g.lineWidth = 11; g.beginPath(); const by = y - (c === 2 ? 74 : 92); g.moveTo(x - 46, by + (c === 2 ? 24 : 8)); g.quadraticCurveTo(x + 4, by - 12, x + 56, by + (c === 2 ? -12 : 8)); g.stroke();
      const bl = g.createRadialGradient(x + 18, y + 84, 2, x + 18, y + 84, 36); bl.addColorStop(0, 'rgba(255,110,110,.35)'); bl.addColorStop(1, 'rgba(255,110,110,0)'); g.fillStyle = bl; g.fillRect(x - 40, y + 40, 120, 90); g.restore();
    }
    for (let c = 0; c < 3; c++) { g.strokeStyle = '#8a4348'; g.lineCap = 'round'; g.lineWidth = 6; const x = c * 512 + 256; g.beginPath(); if (c === 2) { g.moveTo(x - 20, 412); g.quadraticCurveTo(x, 402, x + 22, 410); } else { g.moveTo(x - 18, 406); g.quadraticCurveTo(x, 416, x + 18, 406); } g.stroke(); g.lineWidth = 4; g.strokeStyle = 'rgba(150,80,80,.6)'; g.beginPath(); g.moveTo(x + 3, 350); g.lineTo(x - 3, 362); g.stroke(); }
  });
}
function headGeo() { // sphere squeezed into a soft jaw
  const g = sph(.155, 28, 22), p = g.attributes.position; jaw(p); g.computeVertexNormals(); return g;
}
function jaw(p) { for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = Math.max(0, -y / .155); x *= 1 - t * t * .42; if (z > 0) z *= 1 - t * .16; else z *= 1 - t * .3; y = y > 0 ? y * 1.08 : y * (1.14); p.setXYZ(i, x, y, z * .98); } }
function faceMesh(o) {
  const g = new THREE.SphereGeometry(.1575, 26, 20, Math.PI / 2 - .98, 1.96, .88, 1.55), p = g.attributes.position, uv = g.attributes.uv;
  jaw(p); for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) / .29 + .5) / 3, (p.getY(i) + .178) / .3); g.computeVertexNormals();
  const t = faceTex(o).clone(); t.needsUpdate = true; const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, fog: true, depthWrite: false })); m.renderOrder = 1; m.userData.tex = t; return m;
}

/* ---------- humanoid ---------- */
const SKIN = ['#ffe2cc', '#f6cba8', '#c98f68', '#8c5a3e'];
export function humanoid(o = {}) {
  const R = new Rig(), r = rng(o.seed || 7), c = Object.assign({ skin: SKIN[0], hair: '#2a2d44', top: '#1d2233', coat: '#e9e6df', trim: '#ff5a36', pants: '#23283a', boots: '#14161f', eye: '#3fb8ff', style: 'spiky', outfit: 'coat' }, o), F = o.female ? 1 : 0; c.skin = '#' + new THREE.Color(c.skin).multiply(new THREE.Color(1, .9, .8)).getHexString(); // richer under bright light
  R.bone('hips', null, 0, .95, 0).bone('spine', 'hips', 0, .1, 0).bone('chest', 'spine', 0, .17, 0).bone('neck', 'chest', 0, .24, 0).bone('head', 'neck', 0, .085, .005);
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
    R.bone('arm' + n, 'chest', s * (.18 - F * .02), .185, 0).bone('fore' + n, 'arm' + n, 0, -.27, 0).bone('hand' + n, 'fore' + n, 0, -.25, 0).bone('leg' + n, 'hips', s * .09, -.03, 0).bone('shin' + n, 'leg' + n, 0, -.42, 0).bone('foot' + n, 'shin' + n, 0, -.42, 0);
  }
  R.bone('hairB', 'head', 0, .06, -.11).bone('tailL', 'hips', .1, .03, -.05).bone('tailR', 'hips', -.1, .03, -.05);
  const big = o.bulk || 1;
  // torso
  R.add('hips', lathe([[.001, -.12], [.1, -.11], [.145, -.03], [.135, .06], [.12, .14], [.001, .15]]), c.pants, { s: [1, 1, .78] });
  R.add('hips', cyl(.142, .15, .05, 14), c.trim, { p: [0, .05, 0], s: [1, 1, .82] }); R.add('hips', box(.07, .06, .03), '#d8c27a', { p: [0, .05, .122] });
  R.add('spine', lathe([[.001, -.04], [.118, -.02], [.118, .1], [.14, .2], [.001, .21]]), c.top, { s: [big, 1, .76] });
  R.add('chest', lathe([[.001, -.04], [.132, -.02], [.17, .1], [.165, .18], [.09, .24], [.05, .26], [.001, .26]], 16), c.outfit === 'coat' || c.outfit === 'robe' ? c.coat : c.top, { s: [big, 1, .74] });
  R.add('neck', cyl(.043, .05, .12, 10), c.skin, { p: [0, .03, 0] });
  // coat: open front, collar, tails on their own bones
  if (c.outfit === 'coat' || c.outfit === 'robe') {
    R.add('chest', box(.05, .27, .02), c.top, { p: [0, .09, .126], r: [-.06, 0, 0] }); for (const s of [-1, 1]) { R.add('chest', plate([[0, 0], [.075, .03], [.1, .15], [.03, .13]], .014, .006), c.trim, { p: [s * .02, .15, .118], r: [-.25, 0, 0], s: [s, 1, 1] }); R.add('chest', box(.012, .2, .012), c.trim, { p: [s * .034, .06, .131], r: [-.06, 0, 0] }); }
    R.add('chest', cyl(.105, .075, .1, 14), c.coat, { p: [0, .27, -.012], r: [-.16, 0, 0], s: [1, 1, .9] });
    const L = c.outfit === 'robe' ? .78 : .62; for (const s of [-1, 1]) { const g = plate([[-.02, .05], [.13, .05], [.19, -L], [-.03, -L * 1.06]], .02, .008); R.add(s > 0 ? 'tailL' : 'tailR', g, c.coat, { p: [s * -.09, 0, -.06], s: [s, 1, 1], r: [.12, s * .28, 0] }); R.add(s > 0 ? 'tailL' : 'tailR', plate([[-.03, -L * 1.0], [.185, -L * .94], [.19, -L - .02], [-.03, -L * 1.08]], .026, .008), c.trim, { p: [s * -.09, 0, -.06], s: [s, 1, 1], r: [.12, s * .28, 0], glow: o.glowTrim || 0 }); }
  } else if (c.outfit === 'armor') {
    R.add('chest', lathe([[.14, -.05], [.185, .06], [.19, .17], [.11, .25]], 12), c.coat, { s: [big * 1.02, 1, .82] }); R.add('chest', oct(.04), c.trim, { p: [0, .12, .15], glow: 1 }); for (const s of [-1, 1]) R.add('hips', plate([[-.07, .04], [.07, .04], [.09, -.22], [0, -.28], [-.09, -.22]], .03, .01), c.coat, { p: [s * .1, 0, .08], r: [-.12, s * .4, 0] });
  } else { R.add('chest', box(.03, .24, .02), c.trim, { p: [0, .08, .125], r: [-.06, 0, 0] }); R.add('hips', lathe([[.14, .07], [.2, -.14], [.19, -.15]], 14), c.coat, { s: [1, 1, .85] }); }
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
    const sl = c.outfit === 'plain' ? c.top : c.coat, ar = c.outfit === 'armor';
    R.add('arm' + n, limb(.062 * big, .046 * big, .27), sl); R.add('fore' + n, limb(.047 * big, .037 * big, .25), sl); R.add('fore' + n, cyl(.054 * big, .047 * big, .06, 12), c.trim, { p: [0, -.2, 0], glow: o.glowTrim || 0 });
    R.add('hand' + n, sph(.043 * big, 10, 8), o.glove || c.skin, { p: [0, -.035, .004], s: [.82, 1.15, 1] }); R.add('hand' + n, sph(.017, 6, 5), o.glove || c.skin, { p: [s * -.018, -.02, .036] });
    if (ar) { R.add('arm' + n, sph(.115, 12, 8), c.coat, { p: [s * .035, .02, 0], s: [1.1, .8, 1.1] }); R.add('arm' + n, spike(.04, .16, .5), c.trim, { p: [s * .09, .06, 0], r: [0, 0, -s * .7] }); } else if (c.outfit === 'coat') R.add('arm' + n, plate([[-.055, .04], [.055, .04], [.05, -.1], [0, -.13], [-.05, -.1]], .015, .006), c.trim, { p: [s * .062, -.03, 0], r: [0, s * Math.PI / 2, 0] });
    R.add('leg' + n, limb(.088 * big, .062 * big, .42, 12), c.pants); R.add('shin' + n, limb(.063 * big, .042 * big, .4, 12), c.boots); R.add('shin' + n, cyl(.068 * big, .06 * big, .07, 12), c.trim, { p: [0, -.07, 0] }); if (ar) R.add('shin' + n, spike(.05, .2, .2), c.coat, { p: [0, -.08, .04] });
    R.add('foot' + n, sph(.056, 10, 8), c.boots, { p: [0, -.035, .04], s: [.95, .72, 1.85] }); R.add('foot' + n, box(.1, .03, .21), '#0c0d13', { p: [0, -.075, .04] });
  }
  // head
  R.add('head', headGeo(), o.mask ? '#0b0b14' : c.skin, { p: [0, .12, 0], ol: .45 });
  if (!o.mask) { for (const s of [-1, 1]) R.add('head', sph(.03, 8, 6), c.skin, { p: [s * .15, .1, -.005], s: [.5, 1.2, .9] }); const h = new THREE.Color(c.eye), f = faceMesh({ eye: c.eye, dark: '#' + h.clone().multiplyScalar(.18).getHexString(), light: '#' + h.clone().lerp(new THREE.Color('#fff'), .55).getHexString(), lash: '#1a1420', brow: '#' + new THREE.Color(c.hair).multiplyScalar(.5).getHexString() }); f.position.y = .12; R.extra('head', f); R.face = f; }
  else { R.add('head', plate([[-.12, .12], [0, .17], [.12, .12], [.1, -.05], [0, -.17], [-.1, -.05]], .03, .015), c.maskC || '#e8e4da', { p: [0, .11, .135], r: [-.05, 0, 0] }); for (const s of [-1, 1]) R.add('head', plate([[0, 0], [.055, .025], [.05, -.008]], .02, .004), c.eye, { p: [s * .02, .12, .165], s: [s, 1, 1], glow: 1.5 }); }
  // hair
  const st = c.style, H = (g, p, rr, s, b = 'head') => R.add(b, g, c.hair, { p, r: rr, s });
  if (st !== 'none') {
    const cap = new THREE.SphereGeometry(.17, 22, 14, 0, TAU, 0, 1.9); H(cap, [0, .135, -.012], [-.62, 0, 0], [1.02, 1.07, 1.02]);
    const bang = st === 'neat' ? 7 : 8; for (let i = 0; i < bang; i++) { const u = i / (bang - 1) * 2 - 1, l = (.13 + .05 * r()) * (st === 'neat' ? .9 : 1.05) * (Math.abs(u) > .8 ? 1.3 : Math.abs(u) < .35 ? .72 : 1); H(spike(.038 + .012 * r(), l, Math.abs(u) > .8 ? -.12 : -.5, .5), [u * .128, .245 - Math.abs(u) * .06, .125 - u * u * .1], [Math.PI - .2, u * 1.15, Math.abs(u) > .8 ? 0 : u * .22 + (r() - .5) * .3]); }
    if (st === 'spiky' || st === 'wild') for (let i = 0; i < (st === 'wild' ? 30 : 22); i++) { const a = r() * TAU, k = .25 + r() * 1.15, l = .15 + r() * (st === 'wild' ? .22 : .12), dir = V(Math.sin(a) * Math.sin(k), Math.cos(k), -Math.abs(Math.cos(a)) * Math.sin(k) * 1.1 + .15); q.setFromUnitVectors(V(0, 1, 0), dir.normalize()); e.setFromQuaternion(q); H(spike(.05, l, -.5, .8), [dir.x * .12, .15 + dir.y * .11, dir.z * .12 - .01], [e.x, e.y, e.z]); }
    if (st === 'long' || st === 'neat') { const L = st === 'long' ? .62 : .24; for (let i = 0; i < 9; i++) { const u = i / 8 * 2 - 1; H(spike(.06, L * (1 - Math.abs(u) * .2) + r() * .08, .16, .6), [u * .125, .06, .045 - (1 - Math.abs(u)) * .06], [Math.PI, u * .3, u * -.1], 1, 'hairB'); } }
    if (st === 'pony') { H(sph(.045), [0, .13, -.06], [0, 0, 0], 1, 'hairB'); for (let i = 0; i < 6; i++) H(spike(.055, .5 + r() * .14, -.35, .7), [(i / 5 - .5) * .06, .14, -.07], [Math.PI + .5, 0, (i / 5 - .5) * .35], 1, 'hairB'); R.add('hairB', tor(.045, .015), c.trim, { p: [0, .13, -.07] }); }
    if (st === 'buns') for (const s of [-1, 1]) H(sph(.075), [s * .13, .28, -.03], [0, 0, 0]);
  }
  if (o.glasses) for (const s of [-1, 1]) R.add('head', tor(.042, .006, TAU, 16), '#d8c27a', { p: [s * .062, .115, .162], r: [0, s * .2, 0] });
  if (o.crown) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; R.add('head', spike(.03, .16 + (i % 2) * .08, .1), o.crown, { p: [Math.sin(a) * .15, .25, Math.cos(a) * .15], glow: .3 }); }
  if (o.horns) for (const s of [-1, 1]) R.add('head', spike(.035, .26, 1.1), o.horns, { p: [s * .1, .24, .04], r: [-.5, 0, -s * .5], glow: .6 });
  const m = R.build({ scale: o.scale || 1, outline: o.outline || .0105, radius: 2 }); m.face = R.face; m.humanoid = true; if (m.face) { m.expr = i => { m.face.userData.tex.offset.x = i / 3; }; } return m;
}

/* ---------- weapons (one per astral style) ---------- */
export function weapon(kind, color, tier = 0) {
  const P = [], a = (g, c, o = {}) => P.push({ g, c, m: xf(o), glow: o.glow }), k = 1 + tier * .12, dark = '#1a1c2a', gold = tier > 1 ? '#fff0b8' : '#c9ccd8';
  let len = 1.2;
  if (kind === 'katana') { a(cyl(.018, .018, .28, 8), dark, { r: [Math.PI / 2, 0, 0] }); a(cyl(.06, .06, .018, 14), gold, { p: [0, 0, .15], r: [Math.PI / 2, 0, 0] }); a(plate([[.16, -.022], [1.05 * k, .05], [1.24 * k, .12], [1.02 * k, .1], [.16, .03]], .008, .005), color, { r: [0, -Math.PI / 2, 0], glow: .8 }); a(plate([[.16, .02], [1.02 * k, .088], [1.02 * k, .1], [.16, .04]], .02, .003), '#f4f6ff', { r: [0, -Math.PI / 2, 0] }); len = 1.2 * k; }
  if (kind === 'dagger') { a(cyl(.017, .017, .16, 8), dark, { r: [Math.PI / 2, 0, 0] }); a(plate([[.08, -.05], [.2, -.03], [.66 * k, .06], [.3, .07], [.08, .05]], .012, .006), color, { r: [0, -Math.PI / 2, 0], glow: 1 }); a(plate([[.06, -.1], [.1, -.02], [.1, .02], [.06, .1], [.02, 0]], .02, .006), gold, { r: [0, -Math.PI / 2, 0] }); len = .68 * k; }
  if (kind === 'spear') { a(cyl(.017, .017, 1.7, 8), dark, { p: [0, 0, .1], r: [Math.PI / 2, 0, 0] }); a(plate([[.9, 0], [1.02, -.09], [1.5 * k, 0], [1.02, .09]], .014, .008), color, { r: [0, -Math.PI / 2, 0], glow: 1 }); for (const s of [-1, 1]) a(spike(.03, .24, .9), color, { p: [0, s * .05, .92], r: [.5 * -s, 0, s > 0 ? 0 : Math.PI], glow: .7 }); a(oct(.05), gold, { p: [0, 0, .9] }); len = 1.5 * k; }
  if (kind === 'scythe') { a(cyl(.02, .02, 1.7, 8), dark, { p: [0, 0, .25], r: [Math.PI / 2, 0, 0] }); a(plate([[0, 0], [.16, .05], [.5, -.05], [.85 * k, -.42], [.55, -.2], [.2, -.12], [0, -.1]], .014, .008), color, { p: [0, 0, 1.08], r: [0, 0, 0], glow: .9 }); a(sph(.055), gold, { p: [0, 0, 1.07] }); a(tor(.11, .012), color, { p: [0, 0, 1.07], glow: 1 }); len = 1.4 * k; }
  if (kind === 'gauntlet') { a(cyl(.078, .062, .2, 10), dark, { p: [0, .1, 0] }); a(box(.12, .1, .13), gold, { p: [0, -.03, .01] }); for (let i = 0; i < 4; i++) a(spike(.02, .12 * k, .4), color, { p: [(i - 1.5) * .03, -.05, .06], r: [Math.PI / 2 + .6, 0, 0], glow: 1.2 }); a(tor(.082, .012), color, { p: [0, .15, 0], r: [Math.PI / 2, 0, 0], glow: 1 }); len = .35; }
  if (kind === 'great') { a(cyl(.024, .024, .4, 8), dark, { r: [Math.PI / 2, 0, 0] }); a(plate([[.22, -.12], [1.45 * k, -.09], [1.7 * k, .06], [1.4 * k, .13], [.22, .12]], .02, .01), color, { r: [0, -Math.PI / 2, 0], glow: .55 }); a(plate([[.3, -.04], [1.4 * k, -.02], [1.4 * k, .04], [.3, .04]], .05, .002), '#f7efd6', { r: [0, -Math.PI / 2, 0], glow: .3 }); a(tor(.15, .02), gold, { p: [0, 0, .24], r: [0, Math.PI / 2, 0] }); for (let i = 0; i < 12; i++) { const t = i / 12 * TAU; a(box(.01, .035, .01), color, { p: [0, Math.sin(t) * .12, .24 + Math.cos(t) * .12], r: [-t, 0, 0], glow: 1 }); } len = 1.65 * k; }
  if (kind === 'sword') { a(cyl(.02, .02, .3, 8), dark, { r: [Math.PI / 2, 0, 0] }); a(box(.04, .34, .05), gold, { p: [0, 0, .16] }); a(plate([[.18, -.065], [1.15, -.05], [1.35, 0], [1.15, .05], [.18, .065]], .016, .012), color, { r: [0, -Math.PI / 2, 0], glow: o => 0 }); P.at(-1).glow = tier ? .7 : 0; len = 1.35; }
  const geo = merge(P), g = new THREE.Group(), mat = toon({ vertexColors: true, glowAttr: true, rim: .6 }); g.add(new THREE.Mesh(geo, mat), new THREE.Mesh(geo, outlineMat(.009))); g.children[0].castShadow = true; g.userData = { len }; g.free = () => { geo.dispose(); mat.dispose(); }; return g;
}

/* ---------- monsters ---------- */
const M = {};
export const monster = (kind, o = {}) => { const m = M[kind](o); m.kind = kind; return m; };
M.hollow = o => { // floating shroud with a cracked mask
  const R = new Rig(), c = o.c || '#1b1730', g = o.g || '#ff4b4b'; R.bone('body', null, 0, 1.25, 0).bone('head', 'body', 0, .45, .05).bone('armL', 'body', .28, .2, 0).bone('armR', 'body', -.28, .2, 0).bone('t1', 'body', 0, -.3, 0).bone('t2', 't1', 0, -.38, 0);
  R.add('body', lathe([[.001, -.42], [.3, -.36], [.36, 0], [.24, .3], [.001, .42]], 14), c); R.add('t1', lathe([[.001, -.42], [.2, -.4], [.31, 0], [.001, .1]], 12), c); R.add('t2', spike(.22, .7, .5), c, { r: [Math.PI, 0, 0] });
  R.add('head', sph(.24), c); R.add('head', plate([[-.17, .16], [0, .24], [.17, .16], [.14, -.1], [0, -.28], [-.14, -.1]], .04, .02), '#ece6da', { p: [0, 0, .19], r: [-.08, 0, 0] }); for (const s of [-1, 1]) { R.add('head', plate([[0, 0], [.08, .05], [.075, -.03]], .03, .004), g, { p: [s * .03, .02, .222], s: [s, 1, 1], glow: 1.6 }); R.add('head', spike(.06, .42, .9), c, { p: [s * .14, .16, -.02], r: [-.4, 0, -s * .5] }); const n = s > 0 ? 'armL' : 'armR'; R.add(n, limb(.09, .05, .5), c); for (let i = 0; i < 3; i++) R.add(n, spike(.03, .3, .5), '#ece6da', { p: [(i - 1) * .05, -.5, 0], r: [Math.PI, 0, (i - 1) * .3] }); }
  R.add('body', oct(.11), g, { p: [0, .02, .3], glow: 1.4 }); return R.build({ radius: 2.2, outline: .02, scale: o.scale || 1 });
};
function quad(R, h, l, w, legR, c, claw) { for (const [n, x, z] of [['FL', w, l], ['FR', -w, l], ['BL', w, -l], ['BR', -w, -l]]) { R.bone('l' + n, 'body', x, 0, z).bone('k' + n, 'l' + n, 0, -h * .5, 0); R.add('l' + n, limb(legR * 1.4, legR, h * .5), c); R.add('k' + n, limb(legR, legR * .7, h * .46), c); R.add('k' + n, sph(legR * 1.15, 8, 6), claw, { p: [0, -h * .47, legR * .5], s: [1, .6, 1.5] }); } }
M.wolf = o => {
  const R = new Rig(), c = o.c || '#23413f', g = o.g || '#5dffd0', f = '#d9f2e4'; R.bone('body', null, 0, .95, 0).bone('neck', 'body', 0, .16, .55).bone('head', 'neck', 0, .22, .22).bone('jaw', 'head', 0, -.05, .1).bone('tail', 'body', 0, .12, -.6).bone('tail2', 'tail', 0, 0, -.4);
  R.add('body', sph(.36, 14, 10), c, { p: [0, .04, .3], s: [.85, 1, 1.1] }); R.add('body', sph(.29, 14, 10), c, { p: [0, 0, -.3], s: [.8, .95, 1.4] }); R.add('neck', limb(.2, .24, .3), c, { r: [2.2, 0, 0] }); R.add('head', sph(.2, 12, 10), c, { s: [.95, .9, 1.1] }); R.add('head', cone(.11, .36, 8), f, { p: [0, -.03, .3], r: [Math.PI / 2, 0, 0], s: [1, 1, .8] }); R.add('jaw', cone(.075, .28, 8), c, { p: [0, -.05, .14], r: [Math.PI / 2, 0, 0], s: [1, 1, .5] });
  for (const s of [-1, 1]) { R.add('head', spike(.07, .28, .2), c, { p: [s * .11, .13, -.03], r: [-.25, 0, -s * .3] }); R.add('head', sph(.035, 8, 6), g, { p: [s * .1, .05, .17], glow: 2, s: [1, .6, 1.2] }); }
  for (let i = 0; i < 9; i++) R.add('body', spike(.09, .42 - Math.abs(i - 3) * .03, -.7), i % 2 ? g : c, { p: [(i % 3 - 1) * .08, .26, .5 - i * .13], r: [-.7, 0, (i % 3 - 1) * -.3], glow: i % 2 ? .7 : 0 });
  R.add('tail', limb(.1, .15, .4), c, { r: [Math.PI / 2, 0, 0] }); R.add('tail2', spike(.16, .5, .3), f, { r: [-Math.PI / 2, 0, 0] }); quad(R, .92, .42, .17, .075, c, '#11201f'); return R.build({ radius: 2, scale: o.scale || 1 });
};
M.spore = o => { // walking mushroom caster
  const R = new Rig(), c = o.c || '#c2486e', g = o.g || '#ffd76a'; R.bone('body', null, 0, .35, 0).bone('cap', 'body', 0, .55, 0).bone('lL', 'body', .14, -.1, 0).bone('lR', 'body', -.14, -.1, 0); R.add('body', lathe([[.001, -.2], [.22, -.16], [.28, .1], [.2, .5], [.001, .6]], 14), '#f3e3cf'); R.add('cap', lathe([[.18, -.05], [.62, -.08], [.6, .08], [.42, .34], [.18, .5], [.001, .54]], 18), c); R.add('cap', cyl(.56, .2, .1, 18), '#f7d9b8', { p: [0, -.07, 0] }); for (let i = 0; i < 9; i++) { const a = i * 2.4, k = .18 + (i % 3) * .16; R.add('cap', sph(.075, 8, 6), g, { p: [Math.sin(a) * k, .45 - k * k * 1.05, Math.cos(a) * k], s: [1, .6, 1], glow: 1 }); }
  for (const s of [-1, 1]) { R.add('body', sph(.045, 8, 6), '#1c1020', { p: [s * .1, .22, .225], s: [1, 1.5, .5] }); R.add(s > 0 ? 'lL' : 'lR', limb(.1, .09, .16), '#e0c8ae'); } return R.build({ radius: 1.5, scale: o.scale || 1 });
};
M.scarab = o => {
  const R = new Rig(), c = o.c || '#1f4d5c', g = o.g || '#ffc23d'; R.bone('body', null, 0, .6, 0).bone('head', 'body', 0, 0, .55).bone('wL', 'body', .05, .3, .3).bone('wR', 'body', -.05, .3, .3).bone('tail', 'body', 0, .1, -.6).bone('tail2', 'tail', 0, .55, -.3); R.add('body', sph(.5, 16, 12), '#12262e', { s: [.95, .6, 1.25] }); for (const s of [-1, 1]) { R.add(s > 0 ? 'wL' : 'wR', sph(.5, 14, 10), c, { p: [s * .18, -.12, -.36], s: [.62, .55, 1.15] }); R.add(s > 0 ? 'wL' : 'wR', box(.03, .03, .8), g, { p: [s * .2, .16, -.35], glow: .8, r: [0, s * .1, 0] }); }
  R.add('head', sph(.26, 12, 8), c, { s: [1.1, .7, 1] }); for (const s of [-1, 1]) { R.add('head', spike(.08, .55, .9), g, { p: [s * .14, 0, .16], r: [Math.PI / 2, 0, s * -.5] }); R.add('head', sph(.05, 8, 6), '#ff5a2b', { p: [s * .15, .1, .16], glow: 2 }); }
  R.add('tail', limb(.13, .1, .65), c, { r: [Math.PI - .5, 0, 0] }); R.add('tail2', spike(.12, .55, 1.6), g, { r: [.3, 0, 0], glow: .5 });
  for (let i = 0; i < 6; i++) { const s = i < 3 ? 1 : -1, z = (i % 3 - 1) * .35, n = 'g' + i; R.bone(n, 'body', s * .4, -.05, z).bone(n + 'k', n, s * .42, .18, 0); R.add(n, limb(.06, .05, .46), c, { r: [0, 0, s * 1.97] }); R.add(n + 'k', spike(.055, .8, .2), '#12262e', { r: [Math.PI, 0, s * .22] }); } return R.build({ radius: 2, scale: o.scale || 1, outline: .016 });
};
M.sentinel = o => { // carved stone guardian, floating hands
  const R = new Rig(), c = o.c || '#c9a36a', d = '#8a6238', g = o.g || '#35e0d0'; R.bone('body', null, 0, 1.5, 0).bone('head', 'body', 0, .62, .05).bone('armL', 'body', .75, .1, .15).bone('armR', 'body', -.75, .1, .15).bone('base', 'body', 0, -.6, 0); R.add('body', cyl(.55, .3, .9, 6), c); R.add('body', cyl(.6, .55, .14, 6), d, { p: [0, .46, 0] }); R.add('body', oct(.17), g, { p: [0, .08, .45], glow: 1.6 }); R.add('head', box(.46, .52, .44), c); R.add('head', plate([[-.36, .3], [.36, .3], [.44, -.32], [-.44, -.32]], .12, .02), d, { p: [0, 0, -.16] }); R.add('head', box(.3, .05, .04), g, { p: [0, .05, .23], glow: 2 }); R.add('head', spike(.05, .3, -.4), '#ffcf56', { p: [0, .26, .2] });
  R.add('base', cone(.34, .7, 6), d, { p: [0, -.2, 0], r: [Math.PI, 0, 0] }); R.add('base', tor(.42, .04), g, { r: [Math.PI / 2, 0, 0], glow: 1 }); for (const s of ['armL', 'armR']) { R.add(s, box(.36, .5, .4), c); R.add(s, box(.4, .16, .44), d, { p: [0, .25, 0] }); R.add(s, box(.1, .3, .42), g, { p: [0, -.05, 0], glow: .7 }); } return R.build({ radius: 2.6, scale: o.scale || 1, outline: .024 });
};
M.golem = o => {
  const R = new Rig(), c = o.c || '#4a6a9a', g = o.g || '#a8ecff', r = rng(o.seed || 5); R.bone('hips', null, 0, 1.15, 0).bone('chest', 'hips', 0, .35, 0).bone('head', 'chest', 0, .68, .28); R.add('hips', ico(.42, 0), c, { s: [1.1, .8, .9] }); R.add('chest', ico(.72, 1), c, { p: [0, .28, 0], s: [1.25, .95, .95] }); R.add('head', ico(.26, 0), c); for (const s of [-1, 1]) R.add('head', sph(.05, 6, 5), g, { p: [s * .1, .03, .21], glow: 2.4 });
  for (let i = 0; i < 12; i++) { const a = r() * TAU, k = r() * .9; R.add('chest', oct(.16, 0), g, { p: [Math.sin(a) * .55, .55 + k * .3, -Math.abs(Math.cos(a)) * .45], s: [.7, 2 + r() * 2.4, .7], r: [-.5 - r() * .5, 0, -Math.sin(a) * .7], glow: .5 }); }
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) { R.bone('arm' + n, 'chest', s * .88, .4, 0).bone('fore' + n, 'arm' + n, s * .1, -.62, .05).bone('leg' + n, 'hips', s * .32, -.2, 0).bone('shin' + n, 'leg' + n, 0, -.45, 0); R.add('arm' + n, ico(.34, 0), c); R.add('arm' + n, ico(.24, 0), c, { p: [s * .05, -.35, 0], s: [1, 1.4, 1] }); R.add('fore' + n, ico(.36, 0), c, { p: [0, -.3, .05], s: [1, 1.4, 1] }); R.add('fore' + n, oct(.15), g, { p: [s * .25, -.25, 0], s: [.8, 2.2, .8], r: [0, 0, -s * .5], glow: .6 }); R.add('leg' + n, ico(.27, 0), c, { p: [0, -.16, 0], s: [1, 1.3, 1] }); R.add('shin' + n, ico(.29, 0), c, { p: [0, -.28, .05], s: [1, .9, 1.2] }); }
  return R.build({ radius: 2.8, scale: o.scale || 1, outline: .026 });
};
M.brood = o => { // cave weaver
  const R = new Rig(), c = o.c || '#2b1f47', g = o.g || '#4dffd2'; R.bone('body', null, 0, 1.5, 0).bone('head', 'body', 0, -.05, .75).bone('tail', 'body', 0, .2, -.6); R.add('body', blob(.65, 2, .08), c, { s: [1, .8, 1.15] }); R.add('tail', blob(1.05, 4, .1, 3), c, { p: [0, .35, -.85], s: [1, .95, 1.25] }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; R.add('tail', sph(.17, 10, 8), g, { p: [Math.sin(a) * .7, 1.0 + Math.cos(a) * .22, -.85 + Math.cos(a) * .8], s: [1, .7, 1], glow: 1.2 }); } R.add('head', blob(.42, 3, .08), c); for (let i = 0; i < 6; i++) R.add('head', sph(i < 2 ? .09 : .055, 8, 6), '#ff3d6e', { p: [(i % 2 ? 1 : -1) * (.1 + (i >> 1) * .09), .12 + (i >> 1) * .06, .37 - (i >> 1) * .06], glow: 2.4 }); for (const s of [-1, 1]) R.add('head', spike(.1, .6, .9), '#efe7d4', { p: [s * .16, -.18, .3], r: [2.1, 0, s * .2] });
  for (let i = 0; i < 8; i++) { const s = i < 4 ? 1 : -1, n = 'g' + i, z = (i % 4 - 1.5) * .3, a = (i % 4 - 1.5) * .45; R.bone(n, 'body', s * .45, 0, z).bone(n + 'k', n, s * 1.05 * Math.cos(a), .95, -1.05 * Math.sin(-a)); R.add(n, limb(.12, .08, 1.42), c, { r: [0, 0, s * 2.31], p: [0, 0, 0] }); R.parts.at(-1).o.r = [0, s > 0 ? -a : a, s * 2.31]; R.add(n + 'k', spike(.1, 2.5, .15), c, { r: [Math.PI, 0, s * .3] }); R.add(n + 'k', sph(.1, 8, 6), g, { glow: .9 }); } return R.build({ radius: 4, scale: o.scale || 1, outline: .02 });
};
M.stag = o => { // Yggrath, the forest's heart
  const R = new Rig(), w = '#4b3a34', b = '#2f5a48', g = o.g || '#7dffb0', r = rng(11); R.bone('body', null, 0, 2.5, 0).bone('neck', 'body', 0, .5, 1.15).bone('head', 'neck', 0, 1.1, .5).bone('jaw', 'head', 0, -.12, .15).bone('tail', 'body', 0, .2, -1.3);
  R.add('body', blob(.95, 1, .12, 3), w, { p: [0, .1, .6], s: [.9, 1.05, 1] }); R.add('body', blob(.8, 2, .12, 3), w, { p: [0, 0, -.6], s: [.85, .95, 1.15] }); for (let i = 0; i < 15; i++) R.add('body', blob(.32 + r() * .26, i, .22), i % 3 ? b : '#3f7a55', { p: [(r() - .5) * 1.1, .75 + r() * .25, 1.1 - r() * 2.4] }); R.add('body', oct(.3), g, { p: [0, -.05, 1.5], glow: 1.7, s: [1, 1.4, .7] }); R.add('neck', limb(.55, .33, 1.2, 12), w, { r: [Math.PI - .42, 0, 0] }); for (let i = 0; i < 8; i++) R.add('neck', spike(.13, .8, .4), b, { p: [(r() - .5) * .5, .1 + i * .13, -.15 + i * .05], r: [-2.2, 0, (r() - .5)] });
  R.add('head', blob(.36, 5, .06), '#e9e0cc', { s: [.85, .9, 1] }); R.add('head', cone(.25, .85, 8), '#e9e0cc', { p: [0, -.08, .5], r: [Math.PI / 2, 0, 0], s: [1, 1, .85] }); R.add('jaw', cone(.17, .65, 8), '#cfc3a6', { p: [0, -.12, .28], r: [Math.PI / 2, 0, 0], s: [1, 1, .5] });
  for (const s of [-1, 1]) { R.add('head', sph(.085, 10, 8), g, { p: [s * .25, .06, .26], glow: 3 }); const A = (x, y, z, l, rr, t) => R.add('head', spike(t, l, .4), '#c8b48a', { p: [s * x, y, z], r: [rr[0], 0, -s * rr[2]] }); A(.16, .26, 0, 1.7, [-.5, 0, .75], .12); A(.75, 1.0, -.3, 1.3, [.1, 0, .1], .085); A(1.1, 1.3, -.3, 1.1, [-.2, 0, .9], .075); A(.5, .75, -.2, .9, [.6, 0, -.1], .07); A(1.25, 1.4, -.35, .8, [.5, 0, .3], .06); for (let i = 0; i < 4; i++) R.add('head', oct(.09), g, { p: [s * (.6 + i * .32), .95 + i * .32, -.2], glow: 1.8, s: [1, 1.6, 1] }); }
  R.add('tail', spike(.3, 1.3, -.8), b, { r: [-1.9, 0, 0] }); quad(R, 2.5, .85, .48, .2, w, '#241b18'); for (const n of ['lFL', 'lFR', 'lBL', 'lBR']) R.add(n, blob(.42, 6, .2), b, { p: [0, .08, 0] }); return R.build({ radius: 6, scale: o.scale || 1.9, outline: .03 });
};
M.colossus = o => { // Sekhara, the buried sun
  const R = new Rig(), c = '#d2ae74', d = '#7e5a36', g = o.g || '#ffb52e', t = '#1fb7a6'; R.bone('hips', null, 0, 2.4, 0).bone('chest', 'hips', 0, .75, 0).bone('head', 'chest', 0, 1.35, .15).bone('halo', 'chest', 0, 1.0, -.7); R.add('hips', cyl(.62, .5, .7, 8), d); for (let i = 0; i < 5; i++) R.add('hips', plate([[-.22, .1], [.22, .1], [.26, -.9], [0, -1.1], [-.26, -.9]], .08, .02), i % 2 ? t : c, { p: [(i - 2) * .3, .1, .45 - Math.abs(i - 2) * .14], r: [-.1, (i - 2) * .25, 0] }); R.add('chest', cyl(1.05, .62, 1.3, 8), c, { p: [0, .45, 0], s: [1.15, 1, .8] }); R.add('chest', cyl(1.12, 1.05, .22, 8), t, { p: [0, 1.08, 0], s: [1.15, 1, .82] }); R.add('chest', sph(.3, 14, 10), g, { p: [0, .55, .74], glow: 2 }); R.add('chest', tor(.42, .07), '#ffd873', { p: [0, .55, .74] });
  R.add('head', box(.75, .85, .7), c); R.add('head', plate([[-.62, .55], [.62, .55], [.78, -.75], [.42, -.75], [.4, 0], [-.4, 0], [-.42, -.75], [-.78, -.75]], .3, .04), t, { p: [0, 0, -.1] }); for (const s of [-1, 1]) R.add('head', box(.22, .09, .06), g, { p: [s * .18, .08, .36], glow: 2.6 }); R.add('head', box(.14, .5, .12), '#ffd873', { p: [0, -.6, .32] }); R.add('head', spike(.12, .7, -.6), '#ffd873', { p: [0, .45, .34] });
  R.add('halo', tor(1.5, .09, TAU, 40), '#ffd873', { glow: .5 }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; R.add('halo', spike(.11, i % 2 ? .75 : .42, 0), g, { p: [Math.sin(a) * 1.55, Math.cos(a) * 1.55, 0], r: [0, 0, -a], glow: 1.1 }); }
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) { R.bone('arm' + n, 'chest', s * 1.45, .85, 0).bone('fore' + n, 'arm' + n, s * .15, -1.05, 0).bone('leg' + n, 'hips', s * .42, -.3, 0).bone('shin' + n, 'leg' + n, 0, -.98, 0); R.add('arm' + n, sph(.45, 12, 8), t, { s: [1, .85, 1] }); R.add('arm' + n, cyl(.27, .24, .8, 8), c, { p: [s * .07, -.55, 0] }); R.add('fore' + n, cyl(.32, .42, 1.0, 8), c, { p: [0, -.45, 0] }); R.add('fore' + n, cyl(.45, .45, .14, 8), '#ffd873', { p: [0, -.8, 0] }); R.add('fore' + n, box(.62, .55, .66), d, { p: [0, -1.15, .04] }); R.add('leg' + n, cyl(.36, .3, 1.0, 8), c, { p: [0, -.45, 0] }); R.add('shin' + n, cyl(.32, .44, .95, 8), d, { p: [0, -.5, 0] }); R.add('shin' + n, box(.68, .24, .95), c, { p: [0, -1.0, .12] }); } return R.build({ radius: 6, scale: o.scale || 2, outline: .03 });
};
