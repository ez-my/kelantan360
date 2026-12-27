// Model mercu tanda, dibina berpandukan foto dan tapak bangunan sebenar.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, U, patch, rng, mats } from './core.js';
import { people, wau, waterMat, ribbon, ribbonMesh, col, forest } from './world.js';

export const at = (g, x, y, z, a = 0) => { g.position.set(x, y, z); g.rotation.y = a; return g; };
/** Tukar titik tempatan model kepada koordinat dunia */
export const xf = (x, z, a) => (px, pz) => [x + px * Math.cos(a) + pz * Math.sin(a), z - px * Math.sin(a) + pz * Math.cos(a)];

export function sign(lines, w, h, bg, fg, opt = {}) {
  const c = document.createElement('canvas'), S = 1024 / Math.max(w, h); c.width = w * S; c.height = h * S; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach(([t, s, y, f]) => { g.font = `${f || 800} ${s * c.height}px "Red Hat Display", "Noto Naskh Arabic", "Geeza Pro", sans-serif`; g.fillText(t, c.width / 2, y * c.height, c.width * .94); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), patch(new THREE.MeshStandardMaterial({ map: t, roughness: .6, side: opt.ds ? THREE.DoubleSide : THREE.FrontSide }), { key: 'sign', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*uNight*.8;' }));
}
export function scatter(geo, mat, list) {  // [x,y,z,sx,sy,sz,ry,warna]
  const m = new THREE.InstancedMesh(geo, mat, list.length), q = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((t, i) => { q.position.set(t[0], t[1], t[2]); q.scale.set(t[3], t[4], t[5]); q.rotation.y = t[6]; q.updateMatrix(); m.setMatrixAt(i, q.matrix); m.setColorAt(i, c.set(t[7])); });
  m.receiveShadow = m.castShadow = true; return m;
}
const heap = (L) => { const g = []; for (let i = 0; i < 10; i++) { const r = i < 6 ? .66 : i < 9 ? .32 : 0, a = i * 1.047 + (i > 5 ? i : 0); g.push(new THREE.IcosahedronGeometry(.36, 0).rotateY(i).translate(Math.cos(a) * r, i < 6 ? .15 : i < 9 ? .55 : .9, Math.sin(a) * r)); } const m = scatter(mergeGeometries(g), plain('fr'), L); m.castShadow = false; return m; };
export const plain = (k, p, e) => patch(new THREE.MeshStandardMaterial({ roughness: .8, ...p }), { key: k, color: 'diffuseColor.rgb*=.78+.36*vn(vW.xz*9.+vW.y*7.);', emissive: e });
export function flag(x, y, z, c1, c2) {
  const g = new THREE.PlaneGeometry(2.4, 1.4, 12, 1).translate(1.2, 0, 0), cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const q = cv.getContext('2d'); q.fillStyle = c1; q.fillRect(0, 0, 128, 64);
  if (c2 === 'my') { for (let i = 0; i < 14; i++) { q.fillStyle = i % 2 ? '#fff' : '#cc0001'; q.fillRect(0, i * 64 / 14, 128, 5); } q.fillStyle = '#010066'; q.fillRect(0, 0, 64, 37); q.fillStyle = '#fc0'; q.beginPath(); q.arc(24, 18, 12, .5, 5.8); q.arc(28, 18, 10, 5.6, .7, true); q.fill(); q.beginPath(); q.arc(46, 18, 8, 0, 7); q.fill(); }
  else if (c2) { q.fillStyle = c2; q.beginPath(); q.arc(64, 32, 17, .4, 5.9); q.arc(70, 32, 14, 5.7, .6, true); q.fill(); q.beginPath(); q.arc(72, 32, 6, 0, 7); q.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: .9 }), { key: 'flag', vMain: 'transformed.z+=sin(position.x*3.-uTime*5.)*.18*position.x*.6;transformed.y-=position.x*position.x*.05;' }));
  return at(m, x, y, z, .5);
}

/** Badan licin sepanjang x. Titik: [x, y pusat, z, jejari tegak, jejari dalam] */
export function loftGeo(pts, fold = 0, N = 26, M = 64) { const P = [], UV = [], cr = (key, t) => { const f = t * (pts.length - 1), i = Math.min(pts.length - 2, f | 0), u = f - i, g = (j) => pts[Math.max(0, Math.min(pts.length - 1, j))][key], p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2); return .5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u); }, S = (i, j) => { const t = i / M, q = j / N * 6.2832, f = 1 + fold * Math.sin(q * 9 + t * 16) * (.6 + .4 * Math.sin(t * 9)); return [cr(0, t), cr(1, t) + Math.sin(q) * Math.max(.01, cr(3, t)) * f, cr(2, t) + Math.cos(q) * Math.max(.01, cr(4, t)) * f]; };
  for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const A = S(i, j), B = S(i + 1, j), C = S(i + 1, j + 1), D = S(i, j + 1); for (const v of [A, C, B, A, D, C]) P.push(...v); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); // licinkan
  const o = new Map(), nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) { const key = `${P[i * 3].toFixed(2)},${P[i * 3 + 1].toFixed(2)},${P[i * 3 + 2].toFixed(2)}`; const e = o.get(key) || [0, 0, 0]; e[0] += nn.getX(i); e[1] += nn.getY(i); e[2] += nn.getZ(i); o.set(key, e); } for (let i = 0; i < nn.count; i++) { const e = o.get(`${P[i * 3].toFixed(2)},${P[i * 3 + 1].toFixed(2)},${P[i * 3 + 2].toFixed(2)}`), l = Math.hypot(...e) || 1; nn.setXYZ(i, e[0] / l, e[1] / l, e[2] / l); } return g;
}

// ══ 1. Pasar Besar Siti Khadijah ══
export function pasar(G, ticks) {
  const X = 160, Z = 47, a = .5585 + Math.PI, W = xf(X, Z, a), k = new Kit(), S = 41, IR = 27, r = rng(4);
  const cream = 0xf0e2c0, trim = 0xb5482c, BC = [0xf08a24, 0x7a4fa8, 0x3f9be0, 0xe0569a, 0x6cc04a, 0xf6cf3a, 0xe2574c, 0x2f8fcf, 0xf0a03a, 0x8a63b8, 0x9ad04e]; // warna balkoni ikut foto Oktober 2026
  k.push(X, 0, Z, a);
  k.box(0, 0, 0, 84, .35, 84, 0x9b4a36, 'matte');
  for (let s = 0; s < 4; s++) {
    k.push(0, 0, 0, s * Math.PI / 2);
    for (let f = 0; f < 3; f++) {
      const y = .35 + f * 5; if (s === 0 && f === 0) { for (const q of [-1, 1]) k.arches(q * 25, y, S, 32, 5, .6, 5, 4.6, 4.2, cream, 'lit'); } else k.arches(0, y, S, 82, 5, .6, 13, 4.5, 4.1, cream, 'lit');
      k.box(0, y + 4.55, S + .35, 83, .55, .5, trim); if (f) k.box(0, y, S + .15, 82, 1.05, .18, 0xe9d5a6, 'lit');
      if (!(s === 0 && f === 0)) k.box(0, y, S - 4, 74, 5, .3, f ? 0xcdbb95 : 0x8d7a5e, 'lit');
      if (f) k.box(0, y - .2, S - 6.5, 82, .4, 13, 0x8c5a48);
      for (let i = 0; i < 14; i++) if (!(s === 0 && f === 0 && Math.abs(i - 6.5) < 2)) k.box(-41 + i * 82 / 13, y, S + .32, .75, 5, .45, f % 2 ? 0xe6d3a8 : 0xd9bd8a, 'lit');
    }
    k.box(0, 15.35, S - 7, 84, .5, 15.5, 0xa89c86); k.roof(0, 15.8, S - 1.2, 86, 6, 2.6, 82, .2, 0xa8432b);
    for (const q of [-1, 1]) { k.box(q * 36, 15.8, S - 9, 7, 3, 7, cream, 'lit'); k.roof(q * 36, 18.8, S - 9, 9.5, 9.5, 3.6, .1, .1, 0xa8432b, 'tile', .5); }
    k.pop();
  }
  // Portal utama
  for (const q of [-1, 1]) k.box(q * 7.6, .35, S + 3, 1.6, 9, 1.6, cream, 'lit');
  k.box(0, 8.6, S + 2.8, 19, 3.2, 3.4, cream, 'lit'); k.gable(0, 11.8, S + 1.5, 19, 8, 3.4, 0xa8432b, 'tile', cream, .8);
  k.box(0, .2, S + 7, 16, .25, 9, 0xb06a4c, 'brick');
  // Atrium oktagon
  const side = 2 * IR * Math.tan(Math.PI / 8);
  for (let i = 0; i < 8; i++) {
    k.push(0, 0, 0, i * Math.PI / 4);
    k.box(0, .35, IR, side, .06, .1, trim);
    for (let f = 0; f < 3; f++) { const y = 5.35 + f * 5; if (f < 2) { k.box(0, y - .3, IR + 4, side + 3, .35, 8.4, 0x9c5b45); for (let j = 0; j < 5; j++) { const c = BC[(i * 5 + j * 4 + f * 7) % BC.length], w = side / 5, x = -side / 2 + (j + .5) * w; k.box(x, y, IR + .15, w - .5, 1.25, .22, c, 'lit'); k.arches(x, y, IR + .5, w - .4, 4.7, .3, 1, 3.7, 4.1, c, 'lit'); k.box(x + w / 2, y, IR + .3, .45, 4.9, .45, 0xf6f3ea, 'lit'); } k.box(0, y, IR + 7.8, side + 5, 4.7, .2, f ? 0xb79a6a : 0x6d7f62, 'lit');
      for (let j = 0; j < 10; j++) k.box(-side / 2 + (j + .5) * side / 10, y + .5 + (j % 3) * .2, IR + 6.4, side / 11, 2.6, .12, [0xc22f3a, 0xe8b23a, 0x2b7f78, 0x6a3f8f, 0xd9643a, 0x2d5fa5, 0xe88fae, 0x4f8f3e, 0xf0e0c0, 0x8a2645][(j * 3 + i * 7 + f * 4) % 10], 'lit'); } }
    k.cyl(-side / 2, .35, IR + .2, .55, .5, 15, 0xf2ead2, 'lit', 14); k.box(0, 15.2, IR + 1, side + 1, 1.1, 1.6, cream, 'lit');
    k.box(0, 16.3, IR - 1, side - 1, 3, .2, 0xcfe4e6, 'glass'); for (let j = -4; j <= 4; j++) k.box(j * 2.5, 16.3, IR - .8, .18, 3, .25, 0xf5f0e0);
    k.pop();
  }
  const cone = (r0, r1, h, y, c, m) => k.add(new THREE.CylinderGeometry(r1, r0, h, 8, 3, true).rotateY(Math.PI / 8).translate(0, y + h / 2, 0), c, m);
  cone(IR + 3.4, 9, 6.2, 19, 0xeadfae, 'tile'); cone(IR + 3.2, 8.8, 6.1, 18.92, 0xfff3cf, 'lit'); k.add(new THREE.CylinderGeometry(9, 9, 2, 8, 1, true).rotateY(Math.PI / 8).translate(0, 26.2, 0), 0xdfe9e2, 'glass'); cone(11, .2, 3.6, 27.2, 0xa8432b, 'tile');
  for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4 + Math.PI / 8; k.push(0, 0, 0, q); k.add(new THREE.BoxGeometry(.35, .5, 23).rotateX(.265).translate(0, 21.7, 19), 0x3a3430); k.pop(); }
  k.pop(); G.add(k.build());
  G.add(at(sign([['PASAR BESAR SITI KHADIJAH', .46, .66], ['ڤاسر بسر ستي خديجه', .3, .26]], 16.5, 2.5, '#a3281f', '#fff3cf'), ...((p) => [p[0], 10.2, p[1]])(W(0, S + 4.56)), a));
  // Gerai
  const bas = [], fr = [], ppl = [], FC = [0x3f7a2c, 0x5c9a36, 0xb3221f, 0xd9452b, 0xe9b52f, 0xee8a2a, 0x7b3f7a, 0xe8e2cc, 0x9bbf4a, 0x8a5a34, 0xf0d060], plat = new Kit();
  for (let i = -5; i <= 5; i++) for (let j = -22; j <= 22; j += 2.7) {
    const x = i * 4.8, R = Math.hypot(x, j) + Math.abs(x * .1); if (R > 23.5 || Math.abs(j) < 1.5) continue;
    const [wx, wz] = W(x, j); plat.push(wx, 0, wz, a); plat.box(0, .35, 0, 2.7, .32, 2.5, 0xb98f62, 'matte'); plat.pop();
    for (let q = 0; q < 15; q++) { const px = x - 1.1 + (q % 5) * .55, pz = j - .95 + ((q / 5) | 0) * .72, [bx, bz] = W(px, pz), c = FC[(r() * FC.length) | 0]; if (q === 7) continue; bas.push([bx, .72, bz, .25, .13, .25, 0, 0xa87b48]); fr.push([bx, .8, bz, .24, .12 + r() * .16, .24, r() * 6, c]); }
    const p = W(x + (r() < .5 ? 0 : .2), j - .2); ppl.push([p[0], p[1], a + (r() < .5 ? 1.57 : -1.57), 1, .67]); if (r() < .42) { const t = W(x + 2.4, j + r() * 2 - 1); ppl.push([t[0], t[1], r() * 6.28, 0, .37]); }
  }
  for (let i = 0; i < 26; i++) { const p = W(r() * 24 - 12, S + 4 + r() * 11); ppl.push([p[0], p[1], r() * 6.28, 0, .15]); }
  for (let i = 0; i < 26; i++) { const q = r() * 6.28, p = W(Math.cos(q) * (IR + 3), Math.sin(q) * (IR + 3)); ppl.push([p[0], p[1], r() * 6.28, 0, 5.4]); }
  G.add(plat.build({ shadow: false }), scatter(new THREE.CylinderGeometry(1, .8, 1, 9), plain('bas'), bas), heap(fr), people(ppl));
  for (const [x, y, z, p] of [[0, 13, 0, 900], [0, 7, S + 8, 160]]) { const l = new THREE.PointLight(0xffd9a0, p, 60, 1.7), q = W(x, z); l.position.set(q[0], y, q[1]); G.add(l); ticks.push(() => { l.intensity = p * (z ? U.uNight.value : .5 + U.uNight.value * .4) * (U.uScanR.value > 60 ? 1 : 0); }); }
}

// ══ 2. Istana Jahar ══
export function jahar(G, ticks) {
  const X = -76, Z = -112, a = -.294, W = xf(X, Z, a), k = new Kit(), blk = 0x211c19, yel = 0xe3c445, tan = 0xc08a55, rf = 0x4a3028, red = 0x9c3f33;
  k.push(X, 0, Z, a);
  k.box(0, 0, 20, 46, .06, 34, 0xa46a5c, 'brick'); k.box(0, .02, 0, 34, .5, 17, 0x8b4238);
  for (const s of [-1, 1]) {
    k.box(s * 10.4, .5, 0, 11.4, 4.1, 12, blk, 'wood'); k.box(s * 10.6, 5.2, 0, 11, 3.7, 11.6, blk, 'wood');
    for (const [y, h, n] of [[1, 2.9, 8], [6, 1.5, 9]]) for (let i = 0; i < n; i++) { const px = s * 10.5 - 4.6 + i * 9.2 / (n - 1); k.box(px, y + (y < 2 ? .6 : 0), 6.05, .72, h * .72, .12, i % 2 ? yel : 0xcdb13a, 'lit'); k.box(px, y + h * .72 + (y < 2 ? .75 : .12), 6.05, .72, .32, .12, 0xe9e2c4, 'lit'); k.box(px, y + (y < 2 ? .6 : 0), 6.13, .07, h * .72, .05, blk); }
    for (let i = 0; i < 6; i++) k.box(s * 16.12, 1.6, -4.4 + i * 1.8, .1, 2, .8, yel, 'lit');
    for (let i = 0; i < 10; i++) k.sph(s * 10.5 - 4.6 + i * 1.02, 8.45, 5.85, .2, yel, 'lit', .7);
    k.roof(s * 10.8, 4.6, 0, 13.8, 14.6, 1.1, 11, 11.6, red, 'tile', .25, .15); k.roof(s * 11, 8.95, 0, 13.6, 14, 2.5, 7.5, .4, rf, 'tile', .55, .3, 0x18120f);
    for (const z of [-1, 1]) k.cyl(s * 17.6, 9.1, z * 6.9, .16, .03, 1, 0x18120f, 'matte', 5); k.box(s * 11, 11.35, 0, 8, .3, .5, 0x18120f);
  }
  k.box(0, .5, -1, 10, 8.4, 11, blk, 'wood'); k.roof(0, 9.8, -1.5, 15, 13, 3, 8, .4, rf, 'tile', .5);
  // Anjung separuh oktagon
  const oct = (r0, r1, h, y, c, m, o = true) => k.add(new THREE.CylinderGeometry(r1, r0, h, 8, 2, o).rotateY(Math.PI / 8).translate(0, y + h / 2, 5.6), c, m);
  k.ring(8, 6.6, (x, z, q, i) => { if (z < -3) return; k.box(x, 0, z + 5.6, .95, .9, .95, 0xf2efe4); k.cyl(x, .9, z + 5.6, .24, .2, 3.7, yel, 'lit', 10); k.box(x, 4.4, z + 5.6, .6, .28, .6, yel, 'lit'); }, Math.PI / 8, Math.PI / 8 + Math.PI * 2);
  oct(8.3, 6.4, 1.25, 4.65, red, 'tile'); oct(6.3, 6.3, 4, 5.8, tan, 'wood'); oct(6.6, 6.6, .3, 5.7, 0x6e4426, 'matte'); oct(6.55, 6.55, .3, 9.4, 0x2a1d16);
  k.ring(8, 6.34, (x, z) => k.box(x, 5.8, z + 5.6, .3, 3.8, .3, 0x5b371f), Math.PI / 8, Math.PI / 8 + Math.PI * 2);
  oct(9, 5.6, 1.7, 9.6, rf, 'tile'); oct(6.2, .6, 2.4, 11.2, rf, 'tile'); oct(8.9, 8.9, .32, 9.45, 0x18120f);
  k.ring(8, 9, (x, z) => { k.cyl(x, 9.5, z + 5.6, .2, .03, 1.15, 0x18120f, 'matte', 5); k.cyl(x * .66, 11.2, z * .66 + 5.6, .16, .02, .9, 0x18120f, 'matte', 5); }, Math.PI / 8, Math.PI / 8 + Math.PI * 2); k.cyl(0, 13.5, 5.6, .3, .02, 1.5, 0x18120f, 'matte', 6);
  k.box(0, .06, 5.6, 9, .3, 8, 0x8b4238); k.box(0, .5, 4.62, 3, 3.3, .1, 0x5d3c22, 'wood');
  // Bulatan taman, tiang bendera, kereta kuda
  k.cyl(0, .05, 16.5, 5.2, 5.2, .5, 0x9c4138, 'matte', 32); for (let i = 0; i < 22; i++) { const q = i / 22 * 6.283; k.sph(Math.cos(q) * 4.4, .75, 16.5 + Math.sin(q) * 4.4, .85, i % 3 ? 0x456b27 : 0x57822f, 'matte', .75); }
  for (const x of [-1.5, 1.5]) k.cyl(x, .5, 16.5, .07, .05, 11.5, 0xf2f2f0, 'matte', 8);
  k.at(0, 0, 25, .5, (q) => { for (const [x, z, r] of [[-.9, -.8, .85], [.9, -.8, .85], [-.8, 1.3, .62], [.8, 1.3, .62]]) { q.add(new THREE.TorusGeometry(r, .06, 6, 22).rotateY(1.571).translate(x, r + .08, z), 0x151515); for (let i = 0; i < 6; i++) q.add(new THREE.BoxGeometry(.03, r * 2, .04).rotateX(i * .5236).translate(x, r + .08, z), 0x151515); } q.box(0, .9, 0, 1.2, .5, 2.2, 0x141414); q.box(0, 1.4, -.5, 1.1, .5, .6, 0xb3202a); q.box(0, 2.5, -.4, 1.5, .1, 1.7, 0xb3202a); for (const x of [-.6, .6]) q.cyl(x, 1.4, -1, .03, .03, 1.1, 0x222222, 'matte', 5); });
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { k.sph(s * (18.5 + (i % 2) * .4), .7, 12 + i * 2.1, 1.25, i % 4 ? 0x4a7229 : 0xb84b52, 'matte', .75); k.box(s * 18.5, .02, 12 + i * 2.1, 3, .35, 2.1, 0x9c4138); }
  for (let i = 0; i < 9; i++) if (Math.abs(i - 4) > 1) { k.cyl(-16 + i * 4, .5, 7.4, .3, .4, .6, 0xe8e4d8, 'matte', 10); k.sph(-16 + i * 4, 1.5, 7.4, .5, 0x4d7a30, 'matte', 1.2); }
  k.pop(); G.add(k.build());
  G.add(flag(...((p) => [p[0], 11, p[1]])(W(-1.5, 16.5)), '#fff', 'my'), flag(...((p) => [p[0], 11, p[1]])(W(1.5, 16.5)), '#d0181f', '#fff'));
  const r = rng(9), P = []; for (let i = 0; i < 16; i++) { const p = W(r() * 30 - 15, 11 + r() * 22); P.push([p[0], p[1], r() * 6.28, 0, .06]); } G.add(people(P));
  const l = new THREE.PointLight(0xffb868, 1, 45, 1.6), q = W(0, 15); l.position.set(q[0], 5, q[1]); G.add(l); ticks.push(() => { l.intensity = 420 * U.uNight.value; });
}

// ══ 3. Masjid Muhammadi ══
export function muhammadi(G, ticks) {
  const X = -166, Z = -198, a = -.294, W = xf(X, Z, a), k = new Kit(), w = 0xf6efdc, b = 0x8a4a33, rf = 0x7c3f2e, gold = 0xe0a92e;
  const turret = (x, y, z, s, g) => k.at(x, y, z, 0, (q) => { q.cyl(0, 0, 0, 1.5 * s, 1.5 * s, .7 * s, w, 'lit', 16); q.ring(8, 1.15 * s, (px, pz) => q.cyl(px, .7 * s, pz, .16 * s, .16 * s, 1.9 * s, w, 'lit', 6)); q.cyl(0, 2.6 * s, 0, 1.6 * s, 1.45 * s, .4 * s, g ? gold : w, g ? 'metal' : 'lit', 16); q.sph(0, 3 * s, 0, 1.35 * s, g ? gold : w, g ? 'metal' : 'lit', 1.1, true); q.cyl(0, 4.4 * s, 0, .1 * s, .02, 1.1 * s, gold, 'metal', 6); });
  k.push(X, 0, Z, a);
  k.box(0, 0, 4, 84, .3, 72, 0xb9a78e, 'brick');
  k.box(0, .3, -6, 46, 9, 38, w, 'lit'); k.roof(0, 9.5, -6, 49, 41, 5.6, 24, 14, rf); k.box(0, 14.8, -6, 23, 2.6, 13, w, 'lit'); k.roof(0, 17.4, -6, 26, 16, 4, 10, .4, rf);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = -22 + i * 4; k.box(s * 23.05, 1.4, z, .15, 4.6, 2, 0x3a4c52, 'glass'); k.box(s * 23.1, 6.1, z, .25, .5, 2.6, b); k.box(s * 23.2, .3, z + 2, .4, 9, .5, w, 'lit'); }
  k.arches(0, .3, 14.6, 46, 7.6, .7, 9, 3.7, 6, w, 'lit'); k.box(0, .3, 13.05, 45, 7.4, .12, 0x57483c, 'lit'); k.box(0, 7.9, 14.6, 47, .5, 1.6, b); k.box(0, 8.4, 14.8, 46, .9, .3, w, 'lit'); k.box(0, .25, 14.9, 47, .55, .6, b);
  for (let i = 0; i < 24; i++) k.box(-22.5 + i * 1.95, 9.3, 14.8, .4, .55, .3, w, 'lit');
  // Porte cochere
  k.arches(0, .3, 26, 13, 7.6, .8, 1, 9.2, 6.7, w, 'lit'); for (const s of [-1, 1]) { k.arches(s * 6.1, .3, 20.6, 11, 7.6, .8, 2, 4, 6, w, 'lit', Math.PI / 2); turret(s * 6.1, 8.9, 25.6, 1.05, 1); } k.box(0, 7.9, 20.6, 14, .6, 12, b); k.box(0, 8.5, 26.2, 13.4, 1.1, .4, w, 'lit'); k.box(0, 8.5, 20.6, 12, .2, 11, 0xb7a58c); for (let i = 0; i < 9; i++) k.box(-5.6 + i * 1.4, 9.6, 26.2, .5, .5, .4, w, 'lit');
  k.add(new THREE.TorusGeometry(4.75, .22, 6, 20, Math.PI).translate(0, 2.4, 26.45), b);
  // Menara
  k.push(27.5, 0, 17);
  k.box(0, .3, 0, 8.6, 9.6, 8.6, w, 'lit'); k.box(0, 9.9, 0, 9.6, .5, 9.6, b); k.box(0, 10.4, 0, 9.2, .8, 9.2, w, 'lit');
  for (let s = 0; s < 4; s++) { k.push(0, 0, 0, s * 1.5708); for (const x of [-1.8, 1.8]) { k.box(x, 2.6, 4.32, 1.3, 3.2, .15, 0x33454c, 'glass'); k.add(new THREE.ConeGeometry(1.25, .9, 4, 1).rotateY(.785).scale(1, 1, .3).translate(x, 6.5, 4.4), b); } k.arches(0, 11.2, 3.7, 7.6, 5, .5, 3, 1.9, 4, w, 'lit'); k.box(0, 16.2, 3.6, 8.4, .4, 1.2, b); k.box(0, 16.6, 3.3, 7.2, .8, .3, w, 'lit'); k.box(0, 18.6, 2.62, 1.3, 2.6, .12, 0x33454c, 'glass'); k.add(new THREE.CylinderGeometry(.95, .95, .15, 24).rotateX(1.571).translate(0, 23.6, 2.05), 0xfffbe8, 'glow'); k.box(0, 23.6, 2.16, .08, .7, .06, 0x111111); k.box(.25, 23.58, 2.16, .5, .08, .06, 0x111111); for (const [px, pz, y] of [[4, 4, 11.2], [3.2, 3.2, 17]]) k.box(px, y, pz, .7, 1.6, .7, w, 'lit'); k.pop(); }
  k.box(0, 11, 0, 5.6, 5.4, 5.6, 0x8d7b62, 'lit'); k.box(0, 16.6, 0, 5.2, 5, 5.2, w, 'lit'); k.box(0, 21.6, 0, 6, .4, 6, b); k.box(0, 22, 0, 4, 3.4, 4, w, 'lit'); k.box(0, 25.4, 0, 4.8, .35, 4.8, b); k.cyl(0, 25.75, 0, 1.75, 1.75, 1, w, 'lit', 16); k.sph(0, 26.7, 0, 1.85, 0xf4f1e6, 'lit', 1.1, true); k.cyl(0, 28.6, 0, .12, .02, 1.5, gold, 'metal', 6); k.pop();
  for (const [x, z, s, g] of [[-20, 15, 1, 0], [20, 15, 1, 0], [-21, -22, 1.6, 1], [21, -22, 1.6, 1], [-13, -6, 1.2, 1], [13, -6, 1.2, 1]]) turret(x, Math.abs(z) === 6 ? 17.4 : 9.4, z, s, g);
  // Dewan arked terbuka di kiri dan kanan, pagar
  for (const s of [-1]) { k.push(s * 34, 0, 0, Math.PI / 2); for (const z of [-7, 7]) k.arches(0, .3, z, 44, 5.2, .5, 8, 4.4, 4.3, w, 'lit'); k.box(0, 5.5, 0, 46, .4, 15.6, b); k.roof(0, 5.9, 0, 48, 18, 4.2, 32, .4, rf); k.pop(); }
  for (let i = 0; i < 28; i++) { const x = -41 + i * 3; if (Math.abs(x) > 6) { k.box(x, .3, 39, .55, 1.9, .55, b); k.box(x + 1.5, .3, 39, 2.5, .8, .25, b); for (let j = 0; j < 6; j++) k.box(x + .6 + j * .4, 1.1, 39, .05, .9, .05, 0x2a2a2a); } }
  for (const x of [-9, -14, 12, 17]) for (const z of [31, 35]) k.sph(x, .7, z, 1, 0x4c7a2c, 'matte', .8);
  k.pop(); G.add(k.build());
  const r = rng(5), P = []; for (let i = 0; i < 18; i++) { const p = W(r() * 40 - 20, 28 + r() * 9); P.push([p[0], p[1], r() * 6.28, 0, .3]); } G.add(people(P));
  const l = new THREE.PointLight(0xffc67a, 1, 60, 1.6), q = W(8, 32); l.position.set(q[0], 6, q[1]); G.add(l); ticks.push(() => { l.intensity = 700 * U.uNight.value; });
}

// ══ 4. Gelanggang Seni ══
export function gelanggang(G, ticks) {
  const X = 346, Z = 894, a = 2.95, W = xf(X, Z, a), k = new Kit(), wood = 0x6d4227, dk = 0x3d2618, rf = 0x9b3f28, r = rng(12);
  const wakaf = (x, z, w, d, h, ry = 0) => k.at(x, 0, z, ry, (q) => { q.box(0, 0, 0, w, .9, d, 0x9a6b4d, 'matte'); q.box(0, .9, 0, w - .2, .14, d - .2, wood, 'wood'); for (const i of [-1, 0, 1]) for (const s of [-1, 1]) q.cyl(i * (w / 2 - .4), 1, s * (d / 2 - .4), .17, .15, h - 1, dk, 'wood', 8); q.box(0, h - .4, d / 2 - .4, w, .35, .2, dk, 'wood'); q.box(0, h - .4, -d / 2 + .4, w, .35, .2, dk, 'wood'); for (const s of [-1, 1]) for (let i = 0; i < w * 2; i++) if (s < 0) q.box(-w / 2 + .3 + i * .5, 1.05, -d / 2 + .35, .08, .8, .08, wood); q.gable(0, h, 0, w, d + 1, d * .52, rf, 'tile', 0x7b4a2a, 1, 1.1); for (const s of [-1, 1]) { q.box(s * (w / 2 + .95), h + d * .4, 0, .12, d * .28, .3, dk); q.add(new THREE.BoxGeometry(.12, d * .7, .35).rotateX(s * .8).translate(w / 2 + .98, h + d * .2, s * d * .25), dk); } });
  k.push(X, 0, Z, a);
  k.box(0, 0, 0, 62, .05, 58, 0xb98d72, 'brick'); k.cyl(0, .02, 5, 11.6, 11.6, .28, 0x8a5a44, 'matte', 48); k.cyl(0, .1, 5, 11, 11, .24, 0xe0c791, 'matte', 48);
  wakaf(0, -14, 24, 11, 5.2); wakaf(-23, 4, 13, 8, 4.4, Math.PI / 2); wakaf(23, 4, 13, 8, 4.4, -Math.PI / 2);
  // Kelir wayang kulit
  k.box(0, 1.1, -17.5, 8, .5, .3, 0x9b1f2a); k.box(0, 1.6, -17.6, 7.4, 2.5, .08, 0xfff1cc, 'glow'); k.box(0, 4.1, -17.5, 8, .5, .3, 0x9b1f2a); for (const s of [-1, 1]) k.box(s * 3.9, 1.1, -17.5, .4, 3.4, .3, 0xd9a326);
  // Rebana ubi dan gong
  for (let i = 0; i < 5; i++) k.at(-9 + i * 1.9, 0, -5.8, 0, (q) => { q.add(new THREE.CylinderGeometry(.72, .3, 1.15, 20).rotateX(1.2).translate(0, .95, 0), [0xb3262e, 0x1f6b54, 0xd9a326, 0x27457f, 0x8c3d1f][i]); q.add(new THREE.CylinderGeometry(.7, .7, .05, 20).rotateX(1.2).translate(0, 1.15, .55), 0xf0dfba); q.add(new THREE.CylinderGeometry(.3, .3, .06, 16).rotateX(1.2).translate(0, 1.17, .57), 0x6d3a1c); });
  for (const x of [5, 7.4]) { k.box(x - .9, 0, -5.8, .12, 2.2, .3, dk); k.box(x + .9, 0, -5.8, .12, 2.2, .3, dk); k.box(x, 2.1, -5.8, 2.2, .16, .3, dk); k.add(new THREE.CylinderGeometry(.62, .66, .16, 24).rotateX(1.571).translate(x, 1.15, -5.8), 0xb98a2e, 'metal'); k.sph(x, 1.15, -5.7, .16, 0xd9aa44, 'metal'); }
  // Gasing
  for (const [x, z, c] of [[-2, 6, 0x7b2d1d], [1.4, 4, 0xc78a2c], [.5, 8, 0x20262c]]) { k.add(new THREE.CylinderGeometry(.34, .34, .16, 24).translate(x, .62, z), c); k.add(new THREE.ConeGeometry(.3, .2, 20).rotateX(Math.PI).translate(x, .46, z), 0xc9ccd0, 'metal'); k.cyl(x, .7, z, .05, .03, .22, 0xd9d9d9, 'metal', 8); }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.at(Math.sin(.5 + i * .27) * 15.5 * s, 0, 5 + Math.cos(.5 + i * .27) * 15.5, s * (.5 + i * .27), (q) => { q.box(0, .42, 0, 3.4, .1, .5, 0x8c5a34, 'wood'); q.box(-1.3, 0, 0, .1, .42, .4, 0x444444); q.box(1.3, 0, 0, .1, .42, .4, 0x444444); });
  // Pintu gerbang
  for (const s of [-1, 1]) { k.box(s * 4.6, 0, 27, 1.1, 5.4, 1.1, 0xead9b8, 'lit'); k.box(s * 4.6, 1.6, 27.58, .7, 2.4, .06, 0xb3262e); } k.box(0, 5.2, 27, 11.6, .6, 1.3, wood, 'wood'); k.gable(0, 5.8, 27, 11.5, 3, 2.2, rf, 'tile', wood, .8, .9);
  k.pop(); G.add(k.build());
  G.add(at(sign([['GELANGGANG SENI', .62, .54]], 7.6, 1.1, '#5a2418', '#ffe7ae'), ...((p) => [p[0], 5.0, p[1]])(W(0, 27.75)), a));
  const P = []; for (let i = 0; i < 34; i++) { const s = r() < .5 ? -1 : 1, q = .5 + r() * 2.2, p = W(Math.sin(q) * 15.5 * s, 5 + Math.cos(q) * 15.5); P.push([p[0], p[1], a + Math.PI + s * q, 1, .3]); } for (let i = 0; i < 5; i++) { const p = W(-9 + i * 1.9, -6.8); P.push([p[0], p[1], a, 0, .05]); } for (let i = 0; i < 7; i++) { const p = W(-6 + i * 2, -12); P.push([p[0], p[1], a, 1, 1.05]); } for (const [x, z] of [[-3.4, 7], [3, 3], [2.4, 9]]) { const p = W(x, z); P.push([p[0], p[1], r() * 6, 0, .3]); } G.add(people(P));
  for (let i = 0; i < 5; i++) { const w = wau(X - 40 + i * 22, 42 + (i * 17) % 25, Z - 75 - (i * 13) % 30, 2.1, i); G.add(w.group); const gx = X - 14 + i * 5, gz = Z - 38; ticks.push((dt, T) => w.tick(dt, T, gx, 1.6, gz)); }
  const l = new THREE.PointLight(0xffb060, 1, 50, 1.5), q = W(0, -8); l.position.set(q[0], 6, q[1]); G.add(l); ticks.push(() => { l.intensity = 520 * U.uNight.value; });
}

// ══ 5. Menara Jam Tambatan Diraja ══
export function tambatan(G, ticks) {
  const X = -389, Z = -141, a = -.262 - Math.PI / 2, W = xf(X, Z, a), k = new Kit(), p = 0xf0c79a, p2 = 0xe2a878, cr = 0xf3e8cf, rf = 0xb04a30, br = 0x7d3626;
  k.push(X, 0, Z, a);
  k.box(0, .02, 0, 46, .1, 36, 0xc9b79a, 'brick');
  k.ring(1, 0, () => { for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (i % 5 === 0 || j % 5 === 0 || (i + j) % 2) k.cyl(-9 + i * 3.6, .1, -9 + j * 3.6, .52, .52, 4.4, p, 'lit', 16); });
  k.box(0, .1, 0, 8, 4.4, 8, cr, 'lit'); k.box(0, 4.5, 0, 23, .7, 23, cr, 'lit');
  for (let s = 0; s < 4; s++) { k.push(0, 0, 0, s * 1.5708); k.box(0, 6.15, 11.2, 22.6, .09, .1, br); k.box(0, 5.3, 11.2, 22.6, .07, .08, br); for (let i = 0; i < 38; i++) k.box(-11.2 + i * .6, 5.2, 11.2, .05, 1, .05, br); k.box(0, 5.2, 6.6, 13.2, 4.2, .25, cr, 'lit'); for (const x of [-4.2, 0, 4.2]) { k.box(x, 5.3, 6.76, 2.6, 3.2, .08, 0x5a3a26, 'glass'); } for (const x of [-9, -3.4, 3.4, 9]) { k.box(x, 5.2, 8.6, .75, 3.6, .75, p, 'lit'); k.add(new THREE.BoxGeometry(.18, 3.2, .18).rotateX(-.62).translate(x, 8.7, 10.2), br); } k.pop(); }
  k.roof(0, 9.8, 0, 29.5, 29.5, 3.6, 15, 15, rf, 'tile', 0, .35, 0xe8dcc4); k.box(0, 13.4, 0, 14.6, .8, 14.6, cr, 'lit'); k.roof(0, 14.2, 0, 17, 17, 2.8, 8.4, 8.4, rf, 'tile', 0, .25, 0xe8dcc4);
  // Badan menara
  const tier = (y, w0, w1, h, m) => { const g = new THREE.BoxGeometry(1, h, 1), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const w = q.getY(i) > 0 ? w1 : w0; q.setX(i, q.getX(i) * w); q.setZ(i, q.getZ(i) * w); } g.computeVertexNormals(); k.add(g.translate(0, y + h / 2, 0), m || p, 'lit'); };
  tier(16.6, 7, 6.6, 7.4); tier(24, 5.5, 5, 14.4); tier(38.4, 4.6, 4.3, 4.6, cr); k.box(0, 43, 0, 6, .35, 6, cr, 'lit'); k.box(0, 43.35, 0, 3.6, .9, 3.6, cr, 'lit'); k.roof(0, 44.2, 0, 4.4, 4.4, 1.5, .1, .1, rf);
  for (let s = 0; s < 4; s++) { k.push(0, 0, 0, s * 1.5708);
    for (let i = 0; i < 5; i++) { k.box(-3 + i * 1.5, 16.6, 3.45, .62, 7.2, .5, p2, 'lit'); k.box(-3 + i * 1.5, 23.8, 3.45, .85, .8, .7, cr, 'lit'); if (i < 4) k.box(-2.25 + i * 1.5, 18, 3.45, .7, 4.2, .12, 0x4a5a60, 'glass'); }
    k.box(0, 23.2, 3.7, 7.8, .3, 1, cr, 'lit'); k.box(0, 24.9, 4.05, 8, .08, .08, br); for (let i = 0; i < 14; i++) k.box(-3.9 + i * .6, 23.5, 4.05, .05, 1.4, .05, br);
    for (const x of [-2.35, 2.35]) k.box(x, 24, 2.45, .7, 14, .6, p2, 'lit'); for (const y of [25.2, 29.6, 34]) for (const x of [-.95, .95]) { k.box(x, y, 2.66, 1.2, 2.9, .12, 0x51646c, 'glass'); k.box(x, y + 3, 2.7, 1.5, .25, .2, cr, 'lit'); } k.box(0, 33, 2.75, 5, .3, .35, cr, 'lit'); k.box(0, 28.6, 2.75, 5, .3, .35, cr, 'lit');
    k.box(0, 38.2, 2.7, 6.6, .3, 1, cr, 'lit'); k.box(0, 39.5, 3.1, 6.4, .08, .08, br); for (let i = 0; i < 11; i++) k.box(-3.1 + i * .62, 38.5, 3.1, .05, 1, .05, br);
    k.add(new THREE.CylinderGeometry(1.45, 1.45, .14, 32).rotateX(1.571).translate(0, 41.1, 2.26), 0xfffdf0, 'glow'); k.add(new THREE.TorusGeometry(1.5, .12, 6, 32).translate(0, 41.1, 2.3), br); k.add(new THREE.BoxGeometry(.12, 1.15, .06).translate(0, .5, 0).rotateZ(-.9).translate(0, 41.1, 2.38), 0x151515); k.add(new THREE.BoxGeometry(.14, .8, .06).translate(0, .36, 0).rotateZ(1.9).translate(0, 41.1, 2.38), 0x151515); k.pop(); }
  // Tebing sungai (arah +z model menghadap sungai)
  k.box(0, .1, 19.5, 90, .5, 1, 0xb7ab96); for (let i = 0; i < 46; i++) { k.box(-44 + i * 1.95, .6, 19.5, .08, 1, .08, 0x9c3a2c); } k.box(0, 1.55, 19.5, 90, .09, .12, 0x9c3a2c); k.box(0, 1.1, 19.5, 90, .06, .08, 0x9c3a2c);
  for (let i = 0; i < 8; i++) { k.cyl(-42 + i * 12, .1, 17.6, .09, .07, 4.4, 0x26342f, 'matte', 8); k.sph(-42 + i * 12, 4.7, 17.6, .32, 0xffe2ac, 'glow'); }
  k.box(26, -.1, 30, 4, .3, 22, 0x8d7350, 'wood'); k.box(26, -.1, 42, 14, .35, 5, 0x8d7350, 'wood'); for (let i = 0; i < 6; i++) k.cyl(20 + i * 2.4, -.5, 44, .16, .16, 2, 0x4b3a28, 'wood', 8);
  k.pop(); G.add(k.build());
  // Bot sungai
  const bk = (c1, c2) => { const q = new Kit(), g = new THREE.BoxGeometry(2.1, .9, 10, 2, 2, 14), v = g.attributes.position; for (let i = 0; i < v.count; i++) { const t = v.getZ(i) / 5; v.setX(i, v.getX(i) * (1 - Math.pow(Math.abs(t), 3) * .93) * (v.getY(i) < 0 ? .6 : 1)); v.setY(i, v.getY(i) + t * t * t * t * 1.1 + .35); } g.computeVertexNormals(); q.add(g, c1); q.box(0, .7, 0, 1.7, .08, 8, c2); for (const z of [-2.6, 0, 2.6]) for (const s of [-1, 1]) q.cyl(s * .8, .7, z, .04, .04, 1.7, 0xe8e8e8, 'matte', 6); q.box(0, 2.4, 0, 2.3, .1, 6.4, c2); q.box(0, 2.5, 0, 2.1, .06, 6.2, 0xf2e6c4); return q.build(); };
  [[0xb3262e, 0x1f6b8c, -455, -190, 2.8, 9], [0x1d6b56, 0xe0a92e, -520, 20, 0, -6], [0x26457c, 0xc93a2f, -422, -108, 1.3, 0], [0xe0a92e, 0xb3262e, -426, -122, 1.4, 0]].forEach(([c1, c2, x, z, r0, v], i) => { const b = bk(c1, c2); G.add(b); let t = 0; ticks.push((dt, T) => { t += dt * v; const s = ((t + 300) % 600 + 600) % 600 - 300; b.position.set(x + (v ? s * .28 : 0), .15 + Math.sin(T * 1.2 + i) * .1, z + (v ? s : 0)); b.rotation.set(Math.sin(T + i) * .02, v ? (v > 0 ? .28 : 3.42) : r0, Math.sin(T * 1.3 + i) * .03); }); });
  const r = rng(8), P = []; for (let i = 0; i < 34; i++) { const q = W(r() * 60 - 30, 12.5 + r() * 6); P.push([q[0], q[1], r() < .5 ? a : r() * 6.28, 0, .1]); } G.add(people(P));
  const l = new THREE.PointLight(0xffb468, 1, 70, 1.5), q = W(0, 14); l.position.set(q[0], 9, q[1]); const l2 = new THREE.PointLight(0xffc98a, 1, 60, 1.4), q2 = W(9, 9); l2.position.set(q2[0], 24, q2[1]); G.add(l, l2); ticks.push(() => { l.intensity = 520 * U.uNight.value; l2.intensity = 420 * U.uNight.value; });
}

// ══ 6. Wat Photivihan ══
export function wat(G, ticks, H, w) {
  const X = 19, Z = -39, a = -1.137, W = xf(X, Z, a), k = new Kit(), red = 0x9c2f22, robe = 0xc4482a, skin = 0xf0dcc0, gold = 0xdfa32c;
  k.push(X, 0, Z, a);
  k.box(0, 0, 34, 74, .05, 44, 0xd7bf98); k.box(0, 0, 0, 58, .9, 24, 0xb9a58c); k.box(0, .9, 0, 57, .12, 23, 0x8f4a38);
  // Bangsal: bumbung melengkung hijau, kekuda merah, terbuka di hadapan
  const R0 = [], uv = [], n = 14; const arc = (t) => [(-.5 + t) * 30 + 1, 13.2 + Math.sin(Math.PI * (t * .82 + .09)) * 4.6 - (t > .5 ? 0 : 1) * (0.5 - t) * 3.4];
  for (let i = 0; i < n; i++) for (const q of [0, 1, 2, 0, 2, 3]) { const t = (q === 1 || q === 2 ? i + 1 : i) / n, x = q > 1 ? 31 : -31, [z, y] = arc(t); R0.push(x, y, z); uv.push(x, t * 34); }
  for (const [off, c, m] of [[0, 0x6f9c8c, 'tile'], [-.18, 0xb9ab8c, 'matte']]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(R0, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); let q = g; if (off) { const p = q.attributes.position; for (let i = 0; i < p.count; i += 3) { const s = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]; p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, ...s); } } q.computeVertexNormals(); k.add(q.translate(0, off, 0), c, m); }
  for (let i = 0; i < 6; i++) { const x = -28 + i * 11.2; for (let j = 0; j < 9; j++) { const [z0, y0] = arc(j / 9), [z1, y1] = arc((j + 1) / 9), L = Math.hypot(z1 - z0, y1 - y0); k.add(new THREE.BoxGeometry(.22, .3, L).rotateX(-Math.atan2(y1 - y0, z1 - z0)).translate(x, (y0 + y1) / 2 - .5, (z0 + z1) / 2), red); } if (i === 0 || i === 5 || i === 3) for (const s of [-.45, .45]) for (const q of [-.45, .45]) k.box(x + s, .9, 12.6 + q, .16, 15.2, .16, red); if (i === 0 || i === 5 || i === 3) for (let j = 0; j < 12; j++) k.box(x, 1.8 + j * 1.2, 12.6, 1, .1, 1, red); k.box(x, .9, -12.4, .4, 11, .4, red); }
  k.box(0, .9, -12.8, 60, 11.4, .3, 0xd3bd8d, 'lit'); for (const s of [-1, 1]) k.box(s * 29.6, .9, -4, .3, 10.4, 17, 0xcbb68a, 'lit');
  // Patung Buddha berbaring, kepala di kiri dari pandangan hadapan
  const Y = 2.3; k.box(1, 1, -2.5, 47, 1.3, 9.6, 0x8c5a86); k.box(1, 2.1, -2.5, 46, .25, 9, gold, 'metal'); for (let i = 0; i < 46; i++) k.box(-21.5 + i, 1.25, 2.35, .6, .6, .08, i % 2 ? 0xe9b53a : 0x3f86a8, 'lit');
  const loft = (pts, c, m, fold, N, M) => k.add(loftGeo(pts, fold, N, M), c, m || 'lit');
  // [x, y pusat, z, jejari tegak, jejari dalam]
  loft([[-11.6, Y + 2.7, -2.4, .3, .4], [-11, Y + 3.2, -2.4, 2.7, 1.9], [-8.6, Y + 3.3, -2.4, 3.3, 2.5], [-5, Y + 2.8, -2.4, 2.9, 2.5], [-1, Y + 2.5, -2.4, 2.5, 2.4], [3, Y + 2.7, -2.4, 2.8, 2.5], [8, Y + 2.3, -2.4, 2.35, 2.3], [13, Y + 1.8, -2.4, 1.85, 2], [18, Y + 1.5, -2.4, 1.5, 1.7], [20.8, Y + 1.45, -2.4, 1.45, 1.6], [21, Y + 1.4, -2.4, .3, .4]], robe, 'lit', .022, 48);
  loft([[-11.7, Y + 4.7, -.9, .5, .4], [-10, Y + 5, -.7, 1.1, .9], [-6, Y + 5.1, -.4, 1, .85], [-1, Y + 4.7, -.3, .85, .8], [4, Y + 4.9, -.3, .7, .7], [7.6, Y + 4.6, -.3, .55, .5]], 0xb53f24, 'lit', .02);
  loft([[7.3, Y + 4.6, -.3, .3, .3], [8.6, Y + 4.5, -.25, .5, .42], [10.2, Y + 4.15, -.2, .5, .3], [11.8, Y + 3.8, -.15, .2, .14]], skin);
  for (const z of [-3.3, -1.5]) loft([[20.6, Y + 1.5, z, .7, .6], [22, Y + 1.7, z, .75, .6], [23, Y + 2.1, z, 1.35, .55], [23.3, Y + 2.3, z, 1.3, .4], [23.5, Y + 2.3, z, .2, .1]], skin);
  // Bantal, lengan kanan, kepala
  k.at(-16.4, Y, -2.6, 0, (q) => { q.box(0, 0, 0, 5.4, 2.7, 6.4, 0x2f7fa0); q.box(0, .3, 3.25, 4.6, 2.1, .1, 0xe6b942, 'lit'); for (let i = 0; i < 24; i++) q.box(-1.9 + (i % 8) * .55, .5 + ((i / 8) | 0) * .62, 3.33, .32, .4, .06, [0xf4efe0, 0xc93a2f, 0x3d8f6a][i % 3], 'lit'); q.box(0, 2.7, 0, 5.6, .25, 6.6, gold, 'metal'); });
  loft([[-10.6, Y + 1.5, .4, .8, .8], [-12.6, Y + 2, 1, .95, .85], [-14.4, Y + 3, .9, .75, .65], [-15.6, Y + 3.7, .5, .55, .55], [-16.8, Y + 3.9, .2, .3, .3]], skin);
  loft([[-11, Y + 4.4, -2.4, 1.2, 1.2], [-12.4, Y + 4.9, -2.3, 1.15, 1.15], [-13.6, Y + 5.2, -2.2, 1.2, 1.2]], skin);
  k.at(-15.7, Y + 5.9, -1.9, 0, (q) => {
    const hd = new THREE.SphereGeometry(1, 32, 24), p = hd.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * 2.75 + (x > 0 ? x * .3 : 0), y * (2.05 - Math.max(0, x) * .55), z * 2); } hd.computeVertexNormals(); q.add(hd.rotateZ(-.2), skin, 'lit');
    const hr = new THREE.SphereGeometry(1, 28, 18, 0, 6.283, 0, 1.45).rotateZ(Math.PI / 2).scale(2.75, 2.2, 2.12).translate(-.35, 0, -.12).rotateZ(-.2); q.add(hr, 0x191410); q.sph(-2.9, .6, -.2, .95, 0x191410); q.cyl(-3.75, .5, -.2, .3, .02, .1, gold, 'metal'); q.add(new THREE.ConeGeometry(.35, 1.5, 10).rotateZ(1.75).translate(-4.2, .85, -.2), gold, 'metal');
    // Wajah: mata tertutup, hidung, bibir
    for (const s of [-1, 1]) { q.add(new THREE.TorusGeometry(.42, .05, 5, 14, 2.2).rotateZ(-2.65).translate(-.05 - s * .1, s * .78, 1.83 - Math.abs(s) * .02), 0x2a1a14); q.add(new THREE.TorusGeometry(.62, .05, 5, 14, 1.7).rotateZ(2.3).translate(.15 - s * .1, s * .8, 1.76), 0x3a241a); q.add(new THREE.CapsuleGeometry(.24, 1.5, 4, 8).rotateZ(1.5).translate(.25, s * 1.98, .1), skin, 'lit'); }
    q.add(new THREE.ConeGeometry(.3, 1.35, 8).rotateZ(1.55).scale(1, 1, 1.4).translate(.35, 0, 1.95), skin, 'lit'); q.add(new THREE.CapsuleGeometry(.1, .62, 4, 8).translate(1.42, -.05, 1.72), 0xb5473a); q.add(new THREE.CapsuleGeometry(.09, .42, 4, 8).translate(1.62, -.05, 1.64), 0xb5473a);
  });
  // Roda Dharma
  k.at(17, 0, 19, 0, (q) => { for (let i = 0; i < 34; i++) { const t = i * 2.4, r = 2.6 + (i % 5) * .35; q.add(new THREE.DodecahedronGeometry(.62 + (i % 4) * .16, 0).translate(Math.cos(t) * r * 1.5, .4 + (i % 3) * .3, Math.sin(t) * r * .75), 0x86827a); } q.box(0, .3, 0, 7.6, 1.5, 2.6, 0xa9683f); q.box(0, 1.8, 0, 2.6, .5, 1.5, 0xb3262e); q.box(0, 2.3, 0, 1.9, .35, 1.2, gold, 'metal'); const cy = 5; q.add(new THREE.TorusGeometry(2.45, .33, 10, 48).translate(0, cy, 0), gold, 'metal'); q.add(new THREE.TorusGeometry(2.1, .12, 8, 48).translate(0, cy, .15), 0x9c1f22); q.add(new THREE.TorusGeometry(2.75, .1, 8, 48).translate(0, cy, 0), 0x9c1f22); for (let i = 0; i < 8; i++) q.add(new THREE.BoxGeometry(.36, 2.1, .26).translate(0, 1.15, 0).rotateZ(i * .7854).translate(0, cy, 0), gold, 'metal'); q.add(new THREE.CylinderGeometry(.55, .55, .5, 20).rotateX(1.571).translate(0, cy, 0), gold, 'metal'); });
  // Mangkuk derma gergasi
  k.at(-24, 0, 30, 0, (q) => { q.cyl(0, 0, 0, 4.6, 4.6, .5, 0xb9ada0, 'matte', 40); q.cyl(0, .5, 0, 3.4, 3.2, .4, 0xa3362a, 'matte', 32); q.cyl(0, .9, 0, 2.6, 1.7, 1, gold, 'metal', 24); q.ring(14, 2.1, (x, z, t) => q.add(new THREE.SphereGeometry(.42, 8, 6).scale(.7, 1.1, .4).rotateY(-t + 1.57).translate(x, 1.6, z), 0xf0bd3c, 'metal')); q.cyl(0, 1.9, 0, 1.5, 1.9, .5, gold, 'metal', 24); q.sph(0, 3.5, 0, 1.9, 0x1d1b1a, 'metal', .85); q.cyl(0, 4.75, 0, 1.25, 1.35, .35, gold, 'metal', 24); q.sph(0, 5.05, 0, 1.15, 0x24211f, 'metal', .35, true); });
  // Dewan Thai
  k.at(-47, 0, 22, .75, (q) => { q.box(0, 0, 0, 15, 1.4, 24, 0xf0e7d6); q.box(0, 1.4, 0, 10, 5.2, 18, 0xf6efe0, 'lit'); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) q.box(s * 6.6, 1.4, -10 + i * 4, .6, 5.4, .6, 0xb3262e); q.push(0, 0, 0, Math.PI / 2); for (const [y, w1, d1, h1] of [[6.7, 25, 16, 4.6], [8.8, 19, 11.5, 5.2], [11, 13, 8, 5.2]]) { q.gable(0, y, 0, w1, d1, h1, 0xd9622a, 'tile', gold, .3, .5); for (const s of [-1, 1]) { q.add(new THREE.ConeGeometry(.2, 2.6, 6).rotateZ(-s * .35).translate(s * (w1 / 2 + .6), y + h1 + 1.2, 0), gold, 'metal'); for (const t of [-1, 1]) q.add(new THREE.BoxGeometry(.24, Math.hypot(h1, d1 / 2) + .5, .3).rotateX(-t * Math.atan2(d1 / 2, h1)).translate(s * (w1 / 2 + .35), y + h1 / 2, t * d1 / 4), 0x2f7a4a); } } q.pop(); q.box(0, 0, 13, 5, 1, 3, 0xe5dac6); for (const s of [-1, 1]) q.at(s * 2.9, 0, 14.5, 0, (n2) => { for (let i = 0; i < 9; i++) n2.sph(0, .5 + Math.sin(i * .7) * .3 + (i < 3 ? (3 - i) * .55 : 0), -i * .7, .36, i % 2 ? 0x2f8a5a : gold, 'lit'); }); });
  for (let i = 0; i < 30; i++) { const x = -27 + i * 1.85; if (Math.abs(x - 17) > 5) k.sph(x, .7, 15.5 + (i % 3) * .5, .85, [0x4d7a2c, 0x5f8f35, 0xb5427a, 0x44702a][i % 4], 'matte', .8); }
  k.pop(); G.add(k.build());
  const r = rng(3), P = []; for (let i = 0; i < 15; i++) { const p = W(r() * 50 - 30, 17.5 + r() * 24); P.push([p[0], p[1], a + Math.PI + r() - .5, 0, .06]); } G.add(people(P));
  const Pm = []; for (const [x, z, s] of [[-36, 36, 1.2], [-34, 42, 1.35], [-29, 45, 1.1], [-22, 47, 1.25], [36, 30, 1.2], [40, 20, 1], [-40, 6, 1.1]]) { const p = W(x, z); Pm.push([p[0], 0, p[1], s, r() * 6, r()]); } const Tr = []; for (const [x, z, s] of [[4, 48, 1.1], [30, 40, 1.3], [-10, 52, 1.2], [38, 5, 1.2], [37, -10, 1.4]]) { const p = W(x, z); Tr.push([p[0], 0, p[1], s, r() * 6, r()]); } G.add(...forest(Tr, Pm));
  const l = new THREE.PointLight(0xffc887, 1, 50, 1.4), q = W(-4, 9); l.position.set(q[0], 8, q[1]); G.add(l); ticks.push(() => { l.intensity = 60 + 460 * U.uNight.value; });
}

// ══ 7. Masjid Jubli Perak Sultan Ismail Petra ══
export function beijing(G, ticks) {
  const X = 2, Z = -4, a = -.95, W = xf(X, Z, a), k = new Kit(), w = 0xf4ead0, mu = 0xd49a35, gr = 0x4f8a5e, red = 0xb8392b;
  const eave = (x, y, z, W0, D0, h, tw, td, up = 1.5) => { k.roof(x, y, z, W0, D0, h, tw, td, gr, 'tile', up, .01); k.roof(x, y - .32, z, W0 + .25, D0 + .25, h, tw, td, red, 'matte', up, .3, 0x8c2f22); for (const s of [-1, 1]) for (const t of [-1, 1]) k.add(new THREE.ConeGeometry(.2, 1.6, 6).rotateZ(-s * .7).rotateY(-s * t * .78).translate(x + s * (W0 / 2 + .25), y + up + .55, z + t * (D0 / 2 + .25)), red); if (tw > 1) { k.box(x, y + h - .1, z, tw + .6, .5, .55, red); for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(.24, 1.5, 6).rotateZ(-s * .5).translate(x + s * (tw / 2 + .4), y + h + .7, z), red); } };
  k.push(X, 0, Z, a);
  k.box(0, 0, 8, 96, .05, 88, 0x8d857a, 'brick'); k.box(0, 0, 0, 68, 1.6, 58, 0x9a8f7a, 'matte'); k.box(0, 1.6, 0, 66, .1, 56, 0x708f43);
  k.box(0, 1.6, 0, 40, .25, 40, 0xc9b99a, 'brick');
  k.box(0, 1.8, -2, 26, 6.6, 24, w, 'lit'); eave(0, 8.4, -2, 33, 31, 3.6, 21, 19); k.box(0, 11.6, -2, 20, 3.4, 18, w, 'lit'); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { k.box(-8.4 + i * 2.8, 12.1, -2 + s * 9.05, 1.9, 2.2, .12, 0x39505a, 'glass'); k.box(s * 10.05, 12.1, -9 + i * 2.35, .12, 2.2, 1.6, 0x39505a, 'glass'); } for (let i = 0; i < 8; i++) for (const s of [-1, 1]) k.box(-9.8 + i * 2.8, 11.6, -2 + s * 9.1, .4, 3.4, .3, mu, 'lit');
  eave(0, 15, -2, 25, 23, 4.2, 15, .3);
  for (const [x, z, ww, dd] of [[-22, 2, 18, 24], [22, 2, 18, 24], [0, -22, 24, 13]]) { k.box(x, 1.8, z, ww - 3, 5, dd - 3, w, 'lit'); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { k.box(x - ww / 2 + 1 + i * (ww - 2) / 5, 1.8, z + s * (dd / 2 - 1), .5, 5, .5, mu, 'lit'); if (i < 5) { k.box(x - ww / 2 + 1 + (i + .5) * (ww - 2) / 5, 3.2, z + s * (dd / 2 - 1.45), 1.5, 2.1, .12, 0x39505a, 'glass'); } } eave(x, 6.9, z, ww + 3, dd + 3, 3.4, ww * .55, .3, 1.3); }
  // Anjung depan
  for (let i = 0; i < 6; i++) k.box(-9 + i * 3.6, 1.7, 16.5, .55, 5.4, .55, mu, 'lit'); k.box(0, 1.8, 13, 18, 5, .3, w, 'lit'); for (const x of [-5.4, 0, 5.4]) k.box(x, 1.9, 13.2, 3, 4, .12, 0x6e2a1d, 'wood'); k.box(0, 6.8, 16.5, 19, .5, .5, red); eave(0, 7.1, 14.5, 23, 9, 3.6, 12, .3, 1.6); k.box(0, 5.6, 16.75, 9, 1.2, .1, 0x1f5b3a, 'lit');
  for (let i = 0; i < 5; i++) k.box(0, .02 + i * .32, 22.5 - i * .5, 14, .32, 2.6 - i * .02, 0xcabb9f);
  // Menara azan
  k.at(34, 0, 14, 0, (q) => { q.box(0, 0, 0, 5.4, 9, 5.4, mu, 'lit'); for (let s = 0; s < 4; s++) { q.push(0, 0, 0, s * 1.5708); q.arches(0, .1, 2.75, 5, 7.6, .2, 1, 2.4, 6, w, 'lit'); q.pop(); } q.box(0, 9, 0, 6, .5, 6, red); q.cyl(0, 9.5, 0, 2.1, 1.65, 26, w, 'lit', 16); for (let i = 0; i < 4; i++) { const t = i * 1.5708; q.push(0, 0, 0, t); for (let j = 0; j < 17; j++) q.box(0, 10.6 + j * 1.45, 2.02 - j * .026, .75, .95, .1, j % 2 ? 0xc06a3e : 0xa84a30, 'lit'); q.pop(); } for (const [y, r0, r1, h] of [[35.5, 1.65, 2.7, 1], [36.5, 2.7, 2.7, .5], [37, 2.2, 2.2, 1.7], [38.7, 2.6, 2.3, .4]]) q.cyl(0, y, 0, r0, r1, h, w, 'lit', 16); q.ring(16, 2.65, (x, z) => q.box(x, 37, z, .12, .8, .12, mu)); q.sph(0, 39, 0, 2.1, 0xc9b27a, 'metal', .85, true); q.cyl(0, 40.7, 0, .1, .02, 1.6, 0xe0a92e, 'metal', 6); });
  // Pintu gerbang paifang
  k.at(0, 0, 47, 0, (q) => { for (const [x, h] of [[-6.4, 8.6], [6.4, 8.6], [-11.6, 5.6], [11.6, 5.6]]) q.cyl(x, 0, 0, .42, .4, h, mu, 'lit', 14); q.box(0, 7, 0, 13, 1.5, .4, 0xf0e2c0, 'lit'); q.box(0, 6.8, 0, 13.4, .3, .6, red); for (const s of [-1, 1]) q.box(s * 9, 4.4, 0, 5.4, 1, .35, 0xf0e2c0, 'lit'); });
  eave(0, 8.8, 47, 17, 4.6, 2.2, 13, .3, 1.7); for (const s of [-1, 1]) eave(s * 9.7, 5.7, 47, 7.6, 3.8, 1.7, 5, .2, 1.2);
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const x = s * (14 + i * 4); k.box(x, 0, 47, .7, 2, .7, 0xe08a2c); k.sph(x, 2.3, 47, .32, 0xfff3d6, 'glow'); k.box(x + s * 2, 0, 47, 3.4, .7, .35, 0xe08a2c); for (let j = 0; j < 6; j++) k.box(x + s * (.8 + j * .5), .7, 47, .06, 1, .06, 0xd9773a); }
  for (let i = 0; i < 20; i++) for (const s of [-1, 1]) k.sph(s * (12 + i * 1.1), 1.9, 27.6, .7, [0x4d7a2c, 0xc2455a, 0x5b8b33][i % 3], 'matte', .9);
  k.pop(); G.add(k.build());
  const c = document.createElement('canvas'); c.width = 512; c.height = 72; const s1 = sign([['MASJID JUBLI PERAK SULTAN ISMAIL PETRA', .5, .54]], 12, 1.1, '#f0e2c0', '#8c2f22', {}); G.add(at(s1, ...((p) => [p[0], 7.75, p[1]])(W(0, 47.26)), a));
  const r = rng(6), P = []; for (let i = 0; i < 24; i++) { const p = W(r() * 40 - 20, 25 + r() * 18); P.push([p[0], p[1], r() * 6.28, 0, .06]); } G.add(people(P));
  const l = new THREE.PointLight(0xffc27a, 1, 60, 1.5), q = W(0, 27); l.position.set(q[0], 7, q[1]); G.add(l); ticks.push(() => { l.intensity = 700 * U.uNight.value; });
}

// ══ 8. Masjid Kampung Laut ══
export function kampungLaut(G, ticks) {
  const X = 6, Z = -2, a = -Math.PI / 2, W = xf(X, Z, a), k = new Kit(), t = 0x2b211b, o = 0xb8623a, dk = 0x4b352b;
  k.push(X, 0, Z, a);
  k.box(0, 0, 6, 62, .05, 54, 0xa86f5a, 'brick');
  const hall = (x, z, w, d, h) => { for (let i = 0; i <= 5; i++) for (let j = 0; j <= 5; j++) k.box(x - w / 2 + .3 + i * (w - .6) / 5, 0, z - d / 2 + .3 + j * (d - .6) / 5, .35, 1.1, .35, 0xa7a39b); k.box(x, 1, z, w, .22, d, t, 'wood'); k.box(x, 1.2, z, w - .3, h, d - .3, t, 'wood'); for (let s = 0; s < 4; s++) { k.push(x, 0, z, s * 1.5708); const ww = s % 2 ? d : w, dd = s % 2 ? w : d; for (let i = 0; i < 8; i++) { const px = -ww / 2 + (i + .5) * ww / 8; k.box(px - ww / 16, 1.2, dd / 2 - .1, .18, h, .16, 0x3b2d24, 'wood'); if (i % 2) { k.box(px, 1.9, dd / 2 - .1, 1.1, h * .62, .1, 0x120d0a); k.box(px, 1.5, dd / 2 - .02, 1.1, .8, .06, 0x4a382c, 'wood'); } } k.pop(); } };
  hall(0, 0, 17, 17, 3.2);
  // Serambi luar bertiang
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { k.box(-11 + i * 2.75, 0, s * 11, .28, 4.1, .28, t, 'wood'); k.box(s * 11, 0, -11 + i * 2.75, .28, 4.1, .28, t, 'wood'); }
  k.roof(0, 3.9, 0, 25, 25, 2, 18, 18, 0x9c5636, 'tile', .15, .15, t); k.roof(0, 5.8, 0, 19, 19, 3.9, 9, 9, o, 'tile', .15, .2, t); k.box(0, 9.5, 0, 8, 1.3, 8, 0x56605c, 'wood'); k.roof(0, 10.7, 0, 11, 11, 4.9, .3, .3, o, 'tile', .25, .2, t);
  for (const [y0, w0, y1, w1] of [[5.8, 19, 9.7, 9], [10.7, 11, 15.6, .3]]) for (let s = 0; s < 4; s++) { const L = Math.hypot((w0 - w1) / 2 * Math.SQRT2, y1 - y0); k.push(0, 0, 0, s * 1.5708 + .7854); k.add(new THREE.BoxGeometry(.28, .22, L).rotateX(Math.atan2(y1 - y0, (w0 - w1) / 2 * Math.SQRT2)).translate(0, (y0 + y1) / 2 + .12, (w0 + w1) / 4 * Math.SQRT2), 0xd8cbb8); k.pop(); }
  k.sph(0, 15.8, 0, .6, 0x7c2a22, 'matte', .7); k.sph(0, 16.4, 0, .38, 0x7c2a22); k.cyl(0, 16.6, 0, .28, .02, 1.3, 0x7c2a22, 'matte', 8);
  for (let s = 0; s < 4; s++) { k.push(0, 0, 0, s * 1.5708); for (let i = 0; i < 40; i++) { k.add(new THREE.ConeGeometry(.2, .5, 4).rotateX(Math.PI).translate(-12 + i * .615, 3.55, 12.4), 0x6d5a4a); } k.pop(); }
  // Balai sisi, serambi hadapan, menara
  hall(19, 3, 11, 15, 2.6); k.roof(19, 4.2, 3, 15.5, 19.5, 2, 11, 14, dk, 'tile', .15, .2, t); k.roof(19, 6, 3, 11.5, 14.5, 3.3, .5, 5, dk, 'tile', .3, .2, t);
  k.box(0, 0, 14.6, 7, .9, 3.4, 0x9c5a48); for (const x of [-3.2, 3.2]) for (const z of [13.4, 16]) k.box(x, .9, z, .3, 3, .3, t, 'wood'); k.roof(0, 3.9, 14.7, 9, 5.6, 1, 6, 3, dk, 'tile', .2); k.roof(0, 4.8, 14.7, 6.4, 3.4, 1.6, 2, .2, dk, 'tile', .3); for (let i = 0; i < 3; i++) k.box(0, 0, 17.3 - i * .35, 4, .3 * (i + 1), .4, 0x9c5a48);
  k.at(-14.5, 0, -14, 0, (q) => { const oc = (r0, r1, h, y, c, m) => q.add(new THREE.CylinderGeometry(r1, r0, h, 8).translate(0, y + h / 2, 0), c, m); oc(2.5, 2.2, 8.6, 0, t, 'wood'); oc(3.7, 2, 1.3, 8.6, dk, 'tile'); oc(2, 2, 1.9, 9.8, t, 'wood'); q.ring(8, 2.02, (x, z) => q.sph(x, 10.7, z, .3, 0x0c0806)); oc(3.4, .3, 2.1, 11.6, dk, 'tile'); q.sph(0, 13.9, 0, .35, 0x5a4a3c); q.cyl(0, 14.1, 0, .2, .02, 1, 0x5a4a3c, 'matte', 6); });
  for (let i = 0; i < 9; i++) { if (i === 4) continue; k.box(-14 + i * 3.5, 0, 20, 1.7, .55, 1, 0xa3452f, 'brick'); k.cyl(-14 + i * 3.5, .5, 20, .14, .06, 1.1, 0x8a7a5a, 'matte', 6); for (let j = 0; j < 9; j++) { const q = j * .7; k.add(new THREE.ConeGeometry(.07, 1.1, 4).rotateZ(1.15).translate(.42, 1.75, 0).rotateY(q).translate(-14 + i * 3.5, 0, 20), 0x5f8f35); } }
  for (const s of [-1, 1]) k.at(s * 27, 0, 24, 0, (q) => { for (const x of [-3, 3]) for (const z of [-3, 3]) q.box(x, 0, z, .3, 3, .3, t, 'wood'); q.box(0, 0, 0, 6.6, .5, 6.6, 0x9c5a48); q.roof(0, 3, 0, 9, 9, 1.5, 5, 5, dk, 'tile', .2); q.roof(0, 4.5, 0, 6, 6, 2.2, .2, .2, dk, 'tile', .3); });
  k.pop(); G.add(k.build());
  const r = rng(2), P = []; for (let i = 0; i < 14; i++) { const p = W(r() * 40 - 20, 21.5 + r() * 9); P.push([p[0], p[1], r() * 6.28, 0, .05]); } G.add(people(P));
  const l = new THREE.PointLight(0xffb566, 1, 45, 1.5), q = W(0, 20); l.position.set(q[0], 5, q[1]); G.add(l); ticks.push(() => { l.intensity = 420 * U.uNight.value; });
}

// ══ 9. Pantai Irama ══
export function irama(G, ticks, H, w, D) {
  const k = new Kit(), r = rng(21), sea = D.areas.find((q) => q[0] === 'sea'), C = []; for (let i = 1; i < sea.length; i += 2) if (Math.abs(sea[i]) < 9e3 && Math.abs(sea[i + 1]) < 9e3) C.push([sea[i] / 10, sea[i + 1] / 10]); C.sort((p, q) => p[1] - q[1]);
  const cx = (z) => { let i = 1; while (i < C.length - 1 && C[i][1] < z) i++; const p = C[i - 1], q = C[i], t = (z - p[1]) / (q[1] - p[1] || 1); return p[0] + (q[0] - p[0]) * t; };
  // Jalur pasir dan buih ombak
  const strip = (off0, off1, y0, y1, mat, seg = 12, y = 0) => { const P = [], V = [], I = []; const zs = []; for (let z = -840; z <= 840; z += seg) zs.push(z); zs.forEach((z, i) => { for (const [s, o] of [[0, off0], [1, off1]]) { P.push(cx(z) + o, s ? y1 : y0, z - o * .42 * 0); V.push(s, z * .08); } if (i) { const b = i * 2; I.push(b - 2, b, b - 1, b - 1, b, b + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = y; return m; };
  const sand = patch(new THREE.MeshStandardMaterial({ color: 0xe0cda2, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide }), { key: 'sand', color: 'diffuseColor.rgb*=(.8+.3*fbm(vW.xz*.4))*(.92+.14*vn(vW.xz*13.));float we_=smoothstep(.62,.9,vUv.x+.1*fbm(vW.xz*.2));diffuseColor.rgb*=1.-.45*we_;', rough: 'roughnessFactor=mix(1.,.22,smoothstep(.7,.95,vUv.x));', wire: '.1' }); sand.defines.USE_UV = '';
  G.add(strip(-34, 4, .35, .06, sand));
  const foam = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, depthWrite: false, roughness: .9, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, side: THREE.DoubleSide }); foam.defines.USE_UV = '';
  patch(foam, { key: 'foam', color: `float x_=vUv.x*62.,al=0.;for(int i=0;i<4;i++){float fi=float(i);float ph=fract(uTime*.055+fi*.25);float pos=62.-ph*66.+fbm(vec2(vUv.y*.7+fi*9.,uTime*.05))*11.;float d=x_-pos;float br=smoothstep(1.,.25,ph)*.0+smoothstep(.12,.6,ph);al=max(al,br*(smoothstep(-1.1,0.,d)*smoothstep(9.*(1.-ph*.4),0.,d))*(.35+.9*fbm(vec2(vW.x*.6+uTime*.3,vW.z*.7))));}
    al*=smoothstep(0.,.05,vUv.x);diffuseColor.a=clamp(al*1.5,0.,.95);` });
  G.add(strip(-3, 60, .1, .12, foam, 12, 2));
  // Pondok rehat, perahu, bendera merah
  for (let i = 0; i < 7; i++) { const z = -150 + i * 52, x = cx(z) - 46 - (i % 2) * 7; k.at(x, .3, z, .4, (q) => { q.box(0, 0, 0, 4.4, .3, 4.4, 0xb9a88c); for (const s of [-1, 1]) for (const t of [-1, 1]) q.box(s * 1.8, .3, t * 1.8, .2, 2.5, .2, 0x7a5434, 'wood'); q.roof(0, 2.8, 0, 5.8, 5.8, 1.9, .2, .2, [0xa8432b, 0x3f7a66, 0x9c5636][i % 3], 'tile', .25); q.box(0, .3, -1.4, 3.2, .45, .5, 0x8c6a48, 'wood'); }); }
  const boat = (c1, c2, c3) => { const q = new Kit(), g = new THREE.BoxGeometry(2, 1, 8.4, 4, 3, 18), v = g.attributes.position; for (let i = 0; i < v.count; i++) { const t = v.getZ(i) / 4.2; v.setX(i, v.getX(i) * (1 - Math.pow(Math.abs(t), 2.6) * .94) * (v.getY(i) < -.2 ? .5 : 1)); v.setY(i, v.getY(i) + Math.pow(Math.abs(t), 3) * 1.25 + .5); } g.computeVertexNormals(); q.add(g, c1); for (const [o, c] of [[.92, c2], [.72, c3]]) for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const t0 = -1 + i / 6, t = t0 + 1 / 12; q.box(s * (1 - Math.pow(Math.abs(t), 2.6) * .94) * 1.0, o - .1 + Math.pow(Math.abs(t), 3) * 1.25, t * 4.2, .08, .16, .74, c, 'matte', -s * Math.sign(t) * Math.pow(Math.abs(t), 1.6) * .55); } q.add(new THREE.ConeGeometry(.14, 1.9, 6).rotateX(.45).translate(0, 2.8, 4.25), c2); q.add(new THREE.ConeGeometry(.12, 1.4, 6).rotateX(-.45).translate(0, 2.6, -4.2), c3); for (const z of [-1.8, 0, 1.8]) q.box(0, .9, z, 1.7, .08, .35, 0x9a7446, 'wood'); return q.build(); };
  [[0x2566a0, 0xf2c23a, 0xc9302c, -40], [0x1f7a5c, 0xf0ead6, 0xe8842c, -28], [0xc9302c, 0xf2c23a, 0x26457c, -16], [0xf0ead6, 0x26457c, 0xc9302c, 78], [0xe8a72c, 0x1f7a5c, 0xb3262e, 90]].forEach(([p, q, s, z], i) => { const b = boat(p, q, s); at(b, cx(z) - 17 + (i % 2) * 2, .35, z, 1.35 + (i % 3) * .16); b.rotation.z = .06 * (i % 2 ? 1 : -1); G.add(b); });
  for (const z of [-70, 30, 130]) { const x = cx(z) - 6; k.cyl(x, .2, z, .06, .05, 4.2, 0xeeeeee, 'matte', 6); G.add(flag(x, 3.8, z, '#d3131b')); }
  for (let i = 0; i < 26; i++) { const z = r() * 420 - 210; k.add(new THREE.CylinderGeometry(.09, .14, 1.4 + r() * 2, 5).rotateZ(1.57).rotateY(r() * 3).translate(cx(z) - 8 - r() * 9, .32, z), 0x7d6a55); }
  G.add(k.build());
  const T = [], P = []; for (let i = 0; i < 90; i++) { const z = r() * 900 - 450, o = 36 + Math.pow(r(), 1.4) * 60, x = cx(z) - o; (r() < .55 ? P : T).push([x, .15, z, .95 + r() * .5, r() * 6.28, r()]); } G.add(...forest(T, P));
  const pp = []; for (let i = 0; i < 26; i++) { const z = r() * 220 - 110; pp.push([cx(z) - 10 - r() * 22, z, r() * 6.28, r() < .3 ? 1 : 0, .28]); } G.add(people(pp));
  for (let i = 0; i < 4; i++) { const z = -60 + i * 38, x = cx(z), q = wau(x + 24 + (i % 2) * 14, 34 + (i * 11) % 20, z + 8, 1.9, i + 1); G.add(q.group); ticks.push((dt, t) => q.tick(dt, t, x - 14, 1.6, z)); }
  return { coast: cx };
}

const FALL = [[423, -181], [470, -214], [520, -243], [560, -252], [610, -236], [660, -214], [710, -200], [760, -186], [810, -172], [860, -158], [910, -142], [960, -126], [1040, -108], [1110, -96], [1190, -86], [1270, -76], [1348, -67]];
export const fallDist = (x, z) => { let d = 1e9; for (let i = 1; i < FALL.length; i++) { const [a, b] = FALL[i - 1], u = FALL[i][0] - a, v = FALL[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t)); } return d; };
// ══ 10. Air Terjun Jelawang, Gunung Stong ══
export function stong(G, ticks, H) {
  const path = FALL, P = [], V = [], I = [], pts = [];
  for (let i = 0; i < path.length - 1; i++) { const a = path[i], b = path[i + 1], n = 6; for (let j = 0; j < n; j++) pts.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } pts.push(path.at(-1));
  let v = 0, prev; pts.forEach((p, i) => { const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(0, i - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]), nx = -(q[1] - o[1]) / l, nz = (q[0] - o[0]) / l, f = i / pts.length, face = Math.max(0, Math.min(1, (p[0] - 575) / 60)) * Math.max(0, Math.min(1, (1010 - p[0]) / 70)), w = 5 + Math.sin(i * 1.7) * 1.5 + Math.sin(i * .6) * 2 + face * (13 + Math.sin(i * .9) * 5), y = H(...p); if (prev) v += Math.hypot(p[0] - prev[0], y - prev[2], p[1] - prev[1]); prev = [...p, y]; for (const s of [-1, 0, 1]) { const x = p[0] + nx * w * s, z = p[1] + nz * w * s; P.push(x, Math.max(H(x, z), y - 2) + 1.7 + (s ? 0 : .7), z); V.push(s * .5 + .5, v / 10); } if (i) for (const k of [0, 1]) { const b = i * 3 + k; I.push(b - 3, b - 2, b, b, b - 2, b + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, roughness: .5, side: THREE.DoubleSide, depthWrite: false }); m.defines.USE_UV = '';
  patch(m, { key: 'fall', color: 'float e_=1.-pow(abs(vUv.x*2.-1.),2.2);float s_=fbm(vec2(vUv.x*13.,vUv.y*1.6-uTime*1.7))*.6+fbm(vec2(vUv.x*31.,vUv.y*3.2-uTime*2.9))*.55;diffuseColor.rgb=mix(vec3(.55,.66,.7),vec3(1.),smoothstep(.35,.7,s_));diffuseColor.a=smoothstep(.1,.62,e_*1.05+s_*.75-.42)*.96;' });
  const f = new THREE.Mesh(g, m); f.renderOrder = 3; G.add(f);
  // Muka granit terdedah di kiri dan kanan air, mengikut poligon batu OSM
  { const N = 14, sp = [], si = []; let row = 0; pts.forEach((p, i) => { if (p[0] < 560 || p[0] > 1030 || p[1] < -262) return; const q = pts[i + 1], o = pts[i - 1], l = Math.hypot(q[0] - o[0], q[1] - o[1]), nx = -(q[1] - o[1]) / l, nz = (q[0] - o[0]) / l, t = (p[0] - 560) / 470, W1 = 16 + Math.sin(t * 3.14) * 54 + Math.sin(i * .8) * 7, W2 = 16 + Math.sin(t * 3.14) * 46 + Math.sin(i * 1.1 + 2) * 7; for (let k = 0; k <= N; k++) { const s = k / N * 2 - 1, d = s * (s < 0 ? W1 : W2), x = p[0] + nx * d, z = p[1] + nz * d, e = 1 - Math.pow(Math.abs(s), 6); sp.push(x, H(x, z) - 1.2 + e * (2.1 + Math.sin(x * .13) * Math.sin(z * .17) * .7), z); if (row && k) { const b = row * (N + 1) + k; si.push(b - N - 2, b - N - 1, b, b - N - 2, b, b - 1); } } row++; });
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setIndex(si); sg.computeVertexNormals();
    const sm = new THREE.Mesh(sg, patch(new THREE.MeshStandardMaterial({ color: 0x9a958a, roughness: .8, side: THREE.DoubleSide }), { key: 'slab', color: 'float gk=fbm(vec2(vW.z*.09,vW.y*.012+vW.x*.01));diffuseColor.rgb*=.55+.75*fbm(vW.xz*.12+vW.y*.05);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.072,.068),smoothstep(.5,.72,gk)*.8);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.1,.15,.05),smoothstep(.62,.8,fbm(vW.xz*.05+7.))*.7);', rough: 'roughnessFactor=mix(.85,.3,smoothstep(.45,.75,fbm(vec2(vW.z*.09,vW.y*.012+vW.x*.01))));' })); sm.receiveShadow = true; G.add(sm); }
  // Bongkah granit sepanjang jeram
  const r = rng(31), L = []; for (let i = 0; i < 520; i++) { const t = r(), p = pts[(t * (pts.length - 1)) | 0], o = (r() < .5 ? -1 : 1) * (7 + r() * 26), x = p[0] + o * .35, z = p[1] + o, s = (.7 + Math.pow(r(), 3) * 5) * (p[0] > 640 && p[0] < 960 ? .45 : 1); L.push([x, H(x, z) + s * .1, z, s * (1 + r()), s * (.5 + r() * .5), s * (.8 + r() * .7), r() * 6.28, [0x7f7c74, 0x96918a, 0x6a6a62, 0x5a6048][(r() * 4) | 0]]); }
  G.add(scatter(new THREE.DodecahedronGeometry(1, 1), plain('gran', { roughness: .85 }), L));
  // Hutan hujan berhampiran air terjun dan kaki gunung
  const T = [], Pm = []; for (let i = 0; i < 5200; i++) { const x = 300 + r() * 1250, z = -760 + r() * 1150; let d = 1e9; for (let j = 0; j < pts.length; j += 3) d = Math.min(d, Math.hypot(pts[j][0] - x, pts[j][1] - z)); if (d < (x > 600 && x < 1000 ? 26 + Math.sin((x - 600) / 400 * 3.14) * 42 : x > 1000 ? 30 : 17) + r() * 12) continue; if (Math.hypot(x - 1000, z + 142) < 26 || Math.hypot(x - 500, z + 205) < 24 || (x > 505 && x < 580 && z > -225 && z < -130)) continue; if (H(x, z) < 88 && r() < .72) continue; const sl = Math.hypot(H(x + 12, z) - H(x - 12, z), H(x, z + 12) - H(x, z - 12)) / 24; if (sl > 1.15) continue; if (T.length > 2700) break; (r() < .06 ? Pm : T).push([x, H(x, z) - .6, z, (1.1 + r() * 1.5) * (sl > .7 ? .7 : 1), r() * 6.28, r()]); } G.add(...forest(T, Pm));
  // Kem Baha di puncak air terjun
  const k = new Kit(), cx = 505, cz = -205; [[0, 0, 0xe0762c], [6, 5, 0x2b7fb8], [-7, 6, 0xd9b52f], [3, -8, 0x4f9a4a]].forEach(([x, z, c]) => k.at(cx + x, H(cx + x, cz + z), cz + z, x, (q) => { q.gable(0, .1, 0, 3, 2.3, 1.6, c, 'matte', c, 0); })); k.at(cx + 14, H(cx + 14, cz - 4), cz - 4, .5, (q) => { for (const a of [-1, 1]) for (const b of [-1, 1]) q.box(a * 2.6, 0, b * 1.8, .16, 3, .16, 0x5b4028, 'wood'); q.gable(0, 3, 0, 6, 4.4, 1.5, 0x7a6a4c, 'tile', undefined, .5); q.box(0, .5, 0, 5, .1, 3.2, 0x8c6a48, 'wood'); });
  // Wakaf dan jambatan kecil di kaki air terjun
  const bx = 1075, bz = -92, by = H(bx, bz); k.at(bx + 10, H(bx + 10, bz + 22), bz + 22, .3, (q) => { q.box(0, -.6, 0, 6, .9, 5, 0x9a8f7c); for (const a of [-1, 1]) for (const b of [-1, 1]) q.box(a * 2.6, .3, b * 2, .2, 2.7, .2, 0x5b4028, 'wood'); q.roof(0, 3, 0, 7.6, 6.4, 2, 2, .2, 0x7d4a34, 'tile', .3); });
  G.add(k.build()); G.add(people([[bx + 4, bz + 12, -1.6], [bx + 6, bz + 14, -1.4], [bx + 2, bz + 17, -1.7], [cx + 8, cz - 2, 1.5], [cx + 10, cz + 3, 1.2], [cx - 3, cz + 4, 2]], H));
  // Kabus
  const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), gr = q.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 128, 128); const mt = new THREE.CanvasTexture(c), sp = [];
  for (let i = 0; i < 34; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, transparent: true, opacity: .2, depthWrite: false })); const j = i < 14 ? pts.length - 8 + (i % 8) : (r() * pts.length) | 0, p = pts[Math.min(pts.length - 1, j)], hi = i > 24; const x = p[0] + (hi ? r() * 900 - 700 : r() * 16 - 8), z = p[1] + (hi ? r() * 900 - 500 : r() * 16 - 8), y = H(x, z) + (hi ? 40 + r() * 60 : 5 + r() * 10), sc = hi ? 190 + r() * 180 : 20 + r() * 26; s.scale.set(sc, sc * .5, 1); s.userData = { x, y, z, hi, p: r() * 6 }; sp.push(s); G.add(s); }
  ticks.push((dt, T) => sp.forEach((s) => { const u = s.userData; s.position.set(u.x + Math.sin(T * .1 + u.p) * (u.hi ? 40 : 4), u.y + Math.sin(T * .3 + u.p) * 3, u.z); s.material.opacity = (u.hi ? .1 + U.uWet.value * .25 : .2) * (1 - U.uNight.value * .8) * (Math.hypot(s.position.x - U.uScanC.value.x, s.position.z - U.uScanC.value.y) < U.uScanR.value ? 1 : 0); }));
}
