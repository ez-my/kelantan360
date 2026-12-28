// Peta Kelantan yang dipecahkan kepada kepingan 3D bagi setiap daerah.
import * as THREE from 'three';

/** Nama dan warna. Susunan ini juga susunan dalam senarai. */
export const DST = {
  kb: ['Kota Bharu', 0x35c98f], tumpat: ['Tumpat', 0x3f93d6], pmas: ['Pasir Mas', 0xc99a4e], bachok: ['Bachok', 0xd4735f], pputeh: ['Pasir Puteh', 0x86b04a], machang: ['Machang', 0x9a80d0],
  tmerah: ['Tanah Merah', 0x36a9ae], krai: ['Kuala Krai', 0x5f86c9], jeli: ['Jeli', 0xcf9f55], gmus: ['Gua Musang', 0x55a463], lojing: ['Lojing', 0xc0708c],
};
export const DK = Object.keys(DST);
let J = null;
const inside = (r, lo, la) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > la !== r[j + 1] > la && lo < (r[j] - r[i]) * (la - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
/** Daerah bagi satu titik [lat, lon]. Titik di celah atau di pantai diberi kepada daerah paling dekat. */
export function dstOf([la, lo]) {
  let best = null, bd = 1e9;
  for (const k of DK) { const r = J[k].r; if (inside(r, lo, la)) return k; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const x = r[i] - r[j], y = r[i + 1] - r[j + 1], q = Math.min(1, Math.max(0, ((lo - r[j]) * x + (la - r[j + 1]) * y) / (x * x + y * y || 1))), d = (r[j] + x * q - lo) ** 2 + (r[j + 1] + y * q - la) ** 2; if (d < bd) { bd = d; best = k; } } }
  return best;
}

/** Tengah daerah, [lon, lat] */
export const midOf = (k) => J[k].c;
/** Bentuk daerah sebagai laluan SVG dalam petak 60 x 44, untuk senarai. */
export function shapeOf(k) {
  const r = J[k].r, c = Math.cos(5.4 * Math.PI / 180), xs = r.filter((_, i) => i % 2 === 0).map((x) => x * c), ys = r.filter((_, i) => i % 2), x0 = Math.min(...xs), y1 = Math.max(...ys), w = Math.max(...xs) - x0, h = y1 - Math.min(...ys), s = Math.min(52 / w, 38 / h);
  return 'M' + xs.map((x, i) => `${(30 + (x - x0 - w / 2) * s).toFixed(1)} ${(22 + (y1 - ys[i] - h / 2) * s).toFixed(1)}`).join('L') + 'Z';
}

const VS = 'varying float vH,vD;varying vec3 vN,vP;void main(){vH=position.y;vN=normal;vP=position;vec4 q=modelViewMatrix*vec4(position,1.);vD=-q.z;gl_Position=projectionMatrix*q;}';
const FS = `varying float vH,vD;varying vec3 vN,vP;uniform sampler2D uM;uniform vec4 uB;uniform float uI,uS,uO;uniform vec3 uC;uniform vec2 uF;void main(){
  if(abs(texture2D(uM,(vP.xz-uB.xy)/uB.zw).r*255.-uI)>.5)discard;
  float l=max(0.,dot(normalize(vN),normalize(vec3(-.55,.6,-.6))));vec3 c=uC*mix(.34,.62,smoothstep(0.,2.4,vH));c=mix(c,vec3(.46,.5,.36),smoothstep(2.6,6.4,vH)*.55);c*=.34+1.2*l;
  float lv=vH*4.4,w=fwidth(lv)*1.1;c+=uC*smoothstep(w,0.,abs(fract(lv+.5)-.5))*step(.12,vH)*.16;
  c*=1.+uS*.55;float g=dot(c,vec3(.3,.55,.15));c=mix(c,vec3(g*.55,g*.75,g*.72)*.55,uO);
  c=mix(c,vec3(.004,.014,.02),smoothstep(uF.x,uF.y,vD));gl_FragColor=vec4(c,1.);}`;

/** Bina satu kumpulan bagi setiap daerah: permukaan, dinding tepi dan garis sempadan. */
export function buildDistricts(D, json, uF) {
  J = json; const [W, So, E, N] = D.bbox, kx = Math.cos(5.4 * Math.PI / 180) * 111.32 / 2, kz = 110.57 / 2, cx = (W + E) / 2, cz = (So + N) / 2, nx = D.nx, ny = D.ny, H = (i, j) => D.h[j * nx + i] / 330;
  const X = (lo) => (lo - cx) * kx, Z = (la) => -(la - cz) * kz;
  // Ketinggian yang sama tepat dengan segi tiga pada permukaan
  const hAt = (la, lo) => { const a = Math.min(nx - 1.001, Math.max(0, (lo - W) / (E - W) * (nx - 1))), b = Math.min(ny - 1.001, Math.max(0, (N - la) / (N - So) * (ny - 1))), i = a | 0, j = b | 0, u = a - i, v = b - j; return u + v < 1 ? H(i, j) + (H(i + 1, j) - H(i, j)) * u + (H(i, j + 1) - H(i, j)) * v : H(i + 1, j + 1) + (H(i, j + 1) - H(i + 1, j + 1)) * (1 - u) + (H(i + 1, j) - H(i + 1, j + 1)) * (1 - v); };

  // Topeng: satu nombor bagi setiap daerah, 0 di celah dan di luar negeri
  const MW = 1536, MH = Math.round(MW * (N - So) / (E - W)), cv = document.createElement('canvas'); cv.width = MW; cv.height = MH; const g = cv.getContext('2d', { willReadFrequently: true });
  DK.forEach((k, n) => { const r = J[k].r; g.fillStyle = `rgb(${(n + 1) * 20},0,0)`; g.beginPath(); for (let i = 0; i < r.length; i += 2) g.lineTo((r[i] - W) / (E - W) * MW, (N - r[i + 1]) / (N - So) * MH); g.fill(); });
  const px = g.getImageData(0, 0, MW, MH).data, id = new Uint8Array(MW * MH), cells = DK.map(() => new Set());
  for (let y = 0, q = 0; y < MH; y++) { const j = Math.min(ny - 2, (y + .5) / MH * (ny - 1) | 0); for (let x = 0; x < MW; x++, q++) { if (px[q * 4 + 3] < 128) continue; const n = Math.round(px[q * 4] / 20); if (!n) continue; id[q] = n; cells[n - 1].add(j * nx + Math.min(nx - 2, (x + .5) / MW * (nx - 1) | 0)); } }
  const tex = new THREE.DataTexture(id, MW, MH, THREE.RedFormat); tex.unpackAlignment = 1; tex.needsUpdate = true;

  const base = new THREE.PlaneGeometry(1, 1, nx - 1, ny - 1), p = base.attributes.position; for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) p.setXYZ(k, X(W + (E - W) * i / (nx - 1)), H(i, j), Z(N - (N - So) * j / (ny - 1)));
  base.computeVertexNormals();
  const parts = {}, group = new THREE.Group();
  DK.forEach((k, n) => {
    const c = new THREE.Color(DST[k][1]), G = new THREE.Group(), geo = new THREE.BufferGeometry(), ix = []; geo.setAttribute('position', p); geo.setAttribute('normal', base.attributes.normal);
    for (const q of cells[n]) ix.push(q, q + nx, q + 1, q + nx, q + nx + 1, q + 1); geo.setIndex(ix);
    const u = { uM: { value: tex }, uB: { value: new THREE.Vector4(X(W), Z(N), X(E) - X(W), Z(So) - Z(N)) }, uI: { value: n + 1 }, uS: { value: 0 }, uO: { value: 0 }, uC: { value: c }, uF };
    const top = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS })); top.frustumCulled = false;
    // Sempadan dipecah halus supaya mengikut rupa bumi
    const r = J[k].r, ring = []; for (let i = 0; i < r.length; i += 2) { const m = (i + 2) % r.length, s = Math.max(1, Math.ceil(Math.hypot(r[m] - r[i], r[m + 1] - r[i + 1]) / .004)); for (let q = 0; q < s; q++) { const lo = r[i] + (r[m] - r[i]) * q / s, la = r[i + 1] + (r[m + 1] - r[i + 1]) * q / s; ring.push([X(lo), hAt(la, lo), Z(la)]); } }
    const wp = [], wi = []; ring.forEach(([x, y, z], i) => { wp.push(x, y, z, x, -1.1, z); const a = i * 2, b = (i + 1) % ring.length * 2; wi.push(a, a + 1, b, a + 1, b + 1, b); });
    const wg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setIndex(wi);
    const wall = new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), line = new THREE.LineLoop(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(ring.flatMap(([x, y, z]) => [x, y + .03, z]), 3)), new THREE.LineBasicMaterial());
    G.add(top, wall, line); G.position.y = .6; group.add(G);
    const [lo, la] = J[k].c, at = new THREE.Vector3(X(lo), hAt(la, lo), Z(la));
    parts[k] = { G, ring, at, top: at.clone(), c, u, wall, line, s: 0, o: 0, y: .6 };
  });
  const pick = (x, z) => { const lo = x / kx + cx, la = cz - z / kz, a = (lo - W) / (E - W) * MW | 0, b = (N - la) / (N - So) * MH | 0; for (const [i, j] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) { const n = a + i >= 0 && a + i < MW && b + j >= 0 && b + j < MH && id[(b + j) * MW + a + i]; if (n) return DK[n - 1]; } return null; };
  return { group, parts, pick, hAt, xy: (la, lo) => new THREE.Vector3(X(lo), hAt(la, lo), Z(la)), yAt: (x, z) => hAt(cz - z / kz, x / kx + cx) };
}
