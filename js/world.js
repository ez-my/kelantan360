// Bina dunia 3D sesuatu kawasan daripada data peta sebenar.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, patch, rng, wireLines, NOISE } from './core.js';

const WALL = [0xf1e8d6, 0xe9dcc0, 0xf5f0e4, 0xe3d2b0, 0xdfe5e0, 0xd8c7a8, 0xf0dcc0, 0xcfdad8, 0xe8cfa8, 0xeadfd0, 0xd9b99a, 0xc9d6c4].map((c) => new THREE.Color(c));
const ROOF = [0xa4482c, 0x8f3d28, 0xb35a38, 0x7a4a38, 0x8c8f92, 0x9aa0a2, 0x5d7488, 0x99553a, 0x6e7f6a, 0xa9764e].map((c) => new THREE.Color(c));
const FLAT = [0x9c978c, 0x8b8a86, 0xb0a897, 0x7f8486].map((c) => new THREE.Color(c));

export function buildWorld(D, cfg, quality) {
  const R = D.R, G = new THREE.Group(), rnd = rng(cfg.seed || 7), ticks = [];
  const dem = D.dem;
  const h0 = dem ? (x, z) => {
    const f = (v) => Math.min(dem.n - 1.001, Math.max(0, (v + dem.R) / (2 * dem.R) * (dem.n - 1)));
    const a = f(x), b = f(z), i = a | 0, j = b | 0, u = a - i, v = b - j, H = dem.h, n = dem.n;
    return (H[j * n + i] * (1 - u) + H[j * n + i + 1] * u) * (1 - v) + (H[(j + 1) * n + i] * (1 - u) + H[(j + 1) * n + i + 1] * u) * v;
  } : () => 0, rl = cfg.relief, h = rl ? (x, z) => rl.f(x, z, h0) : h0;  // relief: rupa bumi halus dalam satu kotak, contohnya lembah air terjun
  const clear = cfg.clear || [];  // [x,z,r] kawasan untuk model mercu tanda
  const inClear = (x, z, m = 0) => clear.some((c) => (x - c[0]) ** 2 + (z - c[1]) ** 2 < (c[2] + m) ** 2);
  const skip = new Set(cfg.skip || []);

  // Grid penghunian untuk menabur pokok
  const CS = dem ? 10 : 3, N = Math.ceil(2 * R / CS), occ = new Uint8Array(N * N);
  const mark = (x, z, r, v = 1) => { for (let i = Math.floor((x - r + R) / CS); i <= (x + r + R) / CS; i++) for (let j = Math.floor((z - r + R) / CS); j <= (z + r + R) / CS; j++) if (i >= 0 && j >= 0 && i < N && j < N) occ[j * N + i] = Math.max(occ[j * N + i], v); };
  const isOcc = (x, z) => { const i = (x + R) / CS | 0, j = (z + R) / CS | 0; return i < 0 || j < 0 || i >= N || j >= N || occ[j * N + i]; };

  // Kanvas warna tanah
  const TX = 2048, cv = document.createElement('canvas'); cv.width = cv.height = TX; const g2 = cv.getContext('2d'), sc = TX / (2 * R);
  const path = (a, o) => { g2.beginPath(); for (let i = o; i < a.length; i += 2) g2.lineTo((a[i] / 10 + R) * sc, (a[i + 1] / 10 + R) * sc); };
  g2.fillStyle = cfg.ground || '#6f7f45'; g2.fillRect(0, 0, TX, TX);

  // ── Bangunan
  const bl = [];
  for (const b of D.b) {
    if (skip.has(b[0])) continue;
    const p = []; let cx = 0, cz = 0; for (let i = 3; i < b.length; i += 2) { p.push([b[i] / 10, b[i + 1] / 10]); cx += b[i] / 10; cz += b[i + 1] / 10; }
    cx /= p.length; cz /= p.length; if (inClear(cx, cz)) continue;
    let A = 0, mr = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; A += p[i][0] * q[1] - q[0] * p[i][1]; mr = Math.max(mr, Math.hypot(p[i][0] - cx, p[i][1] - cz)); }
    A = Math.abs(A / 2); const s = rnd();
    let H = b[1] ? b[1] / 10 * 3.4 + .8 : cfg.urban ? (A < 70 ? 3.4 + s : A < 400 ? (s < .45 ? 7.6 : s < .75 ? 4.2 : 10.8) : 8 + s * 5) : (A < 60 ? 2.9 : A < 500 ? 3.4 + s * .9 : 5.5 + s * 2);
    if (cfg.low) H = Math.min(H, 5.7); bl.push({ p, cx, cz, A, H, s, roof: b[2], r: mr }); mark(cx, cz, mr * .8 + 1.5);
  }
  // Laman sekitar bangunan: dilukis kecil kemudian dibesarkan supaya tepinya lembut. Jangan guna ctx.filter di sini, terlalu berat.
  { const Y = 420, yc = document.createElement('canvas'); yc.width = yc.height = Y; const y2 = yc.getContext('2d'), ys = Y / (2 * R);
    y2.strokeStyle = y2.fillStyle = cfg.yard || '#a2967c'; y2.lineJoin = 'round'; y2.lineWidth = (cfg.urban ? 12 : 9) * ys;
    for (const b of bl) { y2.beginPath(); for (const [x, z] of b.p) y2.lineTo((x + R) * ys, (z + R) * ys); y2.closePath(); y2.stroke(); y2.fill(); }
    g2.imageSmoothingQuality = 'high'; g2.globalAlpha = cfg.urban ? .8 : .6; g2.drawImage(yc, 0, 0, TX, TX); g2.globalAlpha = 1; }
  const AC = { sand: '#d8c49a', wood: '#3f5c2c', grass: '#728f3f', pitch: '#5c8a3a', rock: '#8d8a80', paved: '#a8a294' };
  for (const a of D.areas) if (AC[a[0]]) { path(a, 1); g2.closePath(); g2.globalAlpha = a[0] === 'paved' ? .55 : .9; g2.fillStyle = AC[a[0]]; g2.fill(); }
  g2.globalAlpha = 1;
  for (const c of cfg.paint || []) { g2.fillStyle = c[0]; g2.beginPath(); g2.arc((c[1] + R) * sc, (c[2] + R) * sc, c[3] * sc, 0, 7); g2.fill(); }

  buildings(bl, G, h);
  if (cfg.after2d) cfg.after2d(g2, sc, R);

  // ── Tanah
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; tex.anisotropy = 8;
  const gm = patch(new THREE.MeshStandardMaterial({ roughness: 1 }), {
    key: 'ground' + (dem ? 'D' : ''), uniforms: { gMap: { value: tex }, gR: { value: R }, gFar: { value: new THREE.Color(cfg.far || '#5c7038') }, gRk: { value: new THREE.Vector4(...(cfg.rock || [.21, .2, .18]), cfg.rock ? 1 : 0) }, gLo: { value: new THREE.Vector2(...(cfg.wild || [95, 150])) }, gC: { value: [0, 1, 2, 3].map((i) => new THREE.Vector3(...(cfg.open?.[i] || [0, 0, 0]))) } }, pars: 'uniform sampler2D gMap;uniform float gR;uniform vec3 gFar;uniform vec2 gLo;uniform vec4 gRk;uniform vec3 gC[4];',
    color: `vec2 gu=(vW.xz+gR)/(2.*gR);vec3 gc=mix(texture2D(gMap,clamp(gu,.001,.999)).rgb,gFar,smoothstep(.97,1.,max(abs(vW.x),abs(vW.z))/gR));
      float n1=fbm(vW.xz*.055),n2=vn(vW.xz*2.1),n3=vn(vW.xz*11.);gc*=.72+.38*n1+.16*n2;gc*=.86+.28*n3;
      ${dem ? `float sl=1.-normalize(vWN).y;float tr=fbm(vW.xz*.03);vec3 fo=mix(vec3(.028,.062,.018),vec3(.075,.13,.034),smoothstep(.25,.75,vn(vW.xz*.09)))*(.6+.8*vn(vW.xz*.33));
        float lo=smoothstep(gLo.x,gLo.y,vW.y+tr*30.),lk=lo;for(int i=0;i<4;i++)lo*=smoothstep(gC[i].z*.72,gC[i].z+.01,distance(vW.xz,gC[i].xy)+tr*9.-4.);gc=mix(gc,fo,lo);vec3 rk=gRk.rgb*(.6+.7*fbm(vW.xz*.05+vW.y*.08));
        if(gRk.a>.5){float su=dot(vW.xz,vec2(.6,-.8)),sk=fbm(vec2(su*.3,vW.y*.03));rk=gRk.rgb*mix(vec3(.32,.33,.33),vec3(1.1),smoothstep(.3,.58,sk))*(.8+.35*vn(vec2(su*1.6,vW.y*.3)));rk=mix(rk,vec3(.36,.2,.1),smoothstep(.6,.76,fbm(vec2(su*.22,vW.y*.02)+9.))*.5);rk=mix(rk,fo*1.25,smoothstep(.48,.56,fbm(vec2(su*.07,vW.y*.055))));lk=smoothstep(3.,9.,vW.y-9.);}
        gc=mix(gc,rk,smoothstep(.36,.52,sl+tr*.1)*lk);` : ''}
      diffuseColor.rgb=gc;`,
    rough: 'roughnessFactor=mix(1.,mix(.95,.18,smoothstep(.45,.62,fbm(vW.xz*.16))),uWet);', wire: '(0.09*smoothstep(.06,.0,min(abs(fract(vW.x*.02)-.5),abs(fract(vW.z*.02)-.5)))*exp(-vFogDepth*.0014))',
  });
  if (dem) {
    const n = dem.n, g = new THREE.PlaneGeometry(2 * dem.R, 2 * dem.R, n - 1, n - 1).rotateX(-Math.PI / 2), p = g.attributes.position, B = rl?.box;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, B && x > B[0] + 12 && x < B[1] - 12 && z > B[2] + 12 && z < B[3] - 12 ? Math.min(dem.h[i] - 22, h(x, z) - 14) : dem.h[i]); }
    if (B) { const nx = Math.round((B[1] - B[0]) / 2), nz = Math.round((B[3] - B[2]) / 2), pg = new THREE.PlaneGeometry(B[1] - B[0], B[3] - B[2], nx, nz).rotateX(-Math.PI / 2).translate((B[0] + B[1]) / 2, 0, (B[2] + B[3]) / 2), q = pg.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i); q.setY(i, h(x, z) + .3 * (1 - Math.min(1, Math.min(x - B[0], B[1] - x, z - B[2], B[3] - z) / 20))); } pg.computeVertexNormals(); const m = new THREE.Mesh(pg, gm); m.receiveShadow = m.castShadow = true; G.add(m); } g.computeVertexNormals();
    const m = new THREE.Mesh(g, gm); m.receiveShadow = true; G.add(m);
    const w = [], st = 3, P = (i, j) => [-dem.R + 2 * dem.R * i / (n - 1), dem.h[j * n + i] + 2, -dem.R + 2 * dem.R * j / (n - 1)];
    for (let j = 0; j < n; j += st) for (let i = 0; i < n; i += st) { if (i + st < n) w.push(...P(i, j), ...P(i + st, j)); if (j + st < n) w.push(...P(i, j), ...P(i, j + st)); }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(w, 3)); G.add(wireLines(wg));
    const far = new THREE.Mesh(new THREE.CircleGeometry(16000, 48).rotateX(-Math.PI / 2).translate(0, cfg.farY ?? 20, 0), gm); G.add(far);
  } else { const m = new THREE.Mesh(new THREE.CircleGeometry(9000, 64).rotateX(-Math.PI / 2), gm); m.receiveShadow = true; G.add(m); }

  roads(D, G, h, mark, cfg, ticks, rnd, quality, inClear);
  water(D, G, h, mark, cfg);

  // ── Tumbuhan
  const T = [], Pm = [], put = (x, z, s) => { const palm = rnd() < (cfg.palm ?? .3); (palm ? Pm : T).push([x, h(x, z), z, s, rnd() * 6.28, rnd()]); };
  for (let i = 0; i < D.trees.length; i += 2) if (!inClear(D.trees[i] / 10, D.trees[i + 1] / 10, -3)) put(D.trees[i] / 10, D.trees[i + 1] / 10, .9 + rnd() * .4);
  const want = (cfg.trees || 1400) * (quality > 0 ? 1 : .5), f = cfg.focus || [0, 0];
  for (let i = 0, k = 0; i < want * 14 && k < want; i++) {
    const r = Math.pow(rnd(), .72) * R * 1.05, a = rnd() * 6.283, x = f[0] + Math.cos(a) * r, z = f[1] + Math.sin(a) * r;
    if (isOcc(x, z) || inClear(x, z, 2) || cfg.noTree?.(x, z)) continue; if (dem && h(x, z) > (cfg.treeTop || 165)) continue;
    put(x, z, .65 + rnd() * .75); mark(x, z, cfg.urban ? 3 : 1.4); k++;
  }
  for (const t of cfg.plants || []) (t[2] === 'palm' ? Pm : T).push([t[0], h(t[0], t[1]), t[1], t[3] || 1, rnd() * 6.28, rnd()]);
  G.add(...forest(T, Pm));
  return { group: G, h, ticks, R, dem: !!dem, dispose() { G.traverse((o) => { o.geometry?.dispose?.(); }); tex.dispose(); } };
}

// ───────── Bangunan ─────────
let BM;
function buildingMat() {
  return BM ||= patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), {
    key: 'bld', vPars: 'attribute vec4 aB;varying vec4 vB;', vMain: 'vB=aB;', pars: 'varying vec4 vB;',
    color: `vec2 w_=vec2(vB.w,vW.y);float win=0.,shop=0.;vec2 cell=vec2(0.);float H_=vB.y;w_.y-=floor(vB.x);
      if(vB.z<.5){float fl=3.4;cell=floor(vec2(w_.x/2.9,w_.y/fl));vec2 c=fract(vec2(w_.x/2.9,w_.y/fl));vec2 aa=fwidth(vec2(w_.x/2.9,w_.y/fl))*1.2+.004;
        float a=smoothstep(.2,.2+aa.x,c.x)*smoothstep(.8,.8-aa.x,c.x)*smoothstep(.3,.3+aa.y,c.y)*smoothstep(.78,.78-aa.y,c.y);
        float frame=smoothstep(.47,.47+aa.x,c.x)*smoothstep(.53,.53-aa.x,c.x);
        win=a*(1.-frame*.8)*step(w_.y,H_-.9)*step(max(aa.x,aa.y),.6);
        if(H_>6.&&cell.y<.5){shop=1.;win=0.;float sh=step(.3,w_.y)*step(w_.y,2.6)*step(.06,c.x)*step(c.x,.94);float k=h21(vec2(cell.x,floor(vB.x*91.)));
          vec3 sc=k<.35?vec3(.07,.075,.08):(k<.6?vec3(.34,.35,.35)*(.8+.2*step(.5,fract(w_.y*7.))):vec3(.22,.11,.07));diffuseColor.rgb=mix(diffuseColor.rgb,sc,sh*.9);
          float sg=step(2.75,w_.y)*step(w_.y,3.35);vec3 sb=.5+.42*cos(6.283*(k*1.7+vec3(0.,.33,.62)));diffuseColor.rgb=mix(diffuseColor.rgb,sb*sb*.8,sg*step(.25,k));win=0.;}
        diffuseColor.rgb*=.8+.24*fbm(vec2(w_.x*.35+vB.x*40.,w_.y*.7));diffuseColor.rgb*=mix(.72,1.,smoothstep(0.,1.1,w_.y));
        diffuseColor.rgb*=1.-.3*smoothstep(.06,.0,abs(fract(w_.y/fl)-.02))*step(.5,cell.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.05,.062),win);
      }else if(vB.z<1.5){diffuseColor.rgb*=.7+.45*fbm(vW.xz*.4);}
      else{diffuseColor.rgb*=(.74+.34*fbm(vW.xz*.5+vB.x*9.))*(.78+.22*smoothstep(0.,.3,fract(vB.w*2.4)));}`,
    rough: 'roughnessFactor=mix(roughnessFactor,.12,win);if(vB.z>.5)roughnessFactor=mix(roughnessFactor,.35,uWet);',
    emissive: `float on_=step(.52,h21(cell+floor(vB.x*300.)));totalEmissiveRadiance+=win*on_*uNight*mix(vec3(1.,.62,.28),vec3(.75,.88,1.),step(.8,h21(cell.yx+vB.x)))*.95;
      totalEmissiveRadiance+=shop*uNight*step(.45,h21(vec2(cell.x,3.)+vB.x))*vec3(1.,.72,.42)*.5*step(w_.y,3.4);`,
  });
}
function buildings(bl, G, h) {
  const ch = {}, L = [];
  const tri = (c, a, b, d, n, col, B) => { for (const [q, w] of [[a, B[3][0]], [b, B[3][1]], [d, B[3][2]]]) { c.p.push(...q); c.n.push(...n); c.c.push(col.r, col.g, col.b); c.b.push(B[0], B[1], B[2], w); } };
  for (const b of bl) {
    const y0 = Math.min(...b.p.map((q) => h(...q))), k = Math.floor(b.cx / 340) + ',' + Math.floor(b.cz / 340), c = ch[k] ||= { p: [], n: [], c: [], b: [] };
    const n = b.p.length, H = b.H, sd = Math.floor(y0) + b.s, wc = WALL[(b.s * 97 | 0) % WALL.length], top = y0 + H; let u = 0; const rim = [];
    if (!b.roof) for (let i = 0; i < n; i++) {
      const [x0, z0] = b.p[i], [x1, z1] = b.p[(i + 1) % n], len = Math.hypot(x1 - x0, z1 - z0) || 1e-3, N = [(z1 - z0) / len, 0, -(x1 - x0) / len];
      const A = [x0, y0, z0], B = [x1, y0, z1], C = [x1, top, z1], E = [x0, top, z0];
      tri(c, A, C, B, N, wc, [sd, H, 0, [u, u + len, u + len]]); tri(c, A, E, C, N, wc, [sd, H, 0, [u, u, u + len]]);
      u += Math.ceil(len / 2.9) * 2.9;
    }
    for (let i = 0; i < n; i++) { const [x0, z0] = b.p[i], [x1, z1] = b.p[(i + 1) % n]; L.push(x0, top, z0, x1, top, z1, x0, y0, z0, x0, top, z0); }
    if (n === 4 && H < 9) hip(b, top, c, ROOF[(b.s * 61 | 0) % ROOF.length], L);
    else {
      const fc = b.roof ? ROOF[(b.s * 61 | 0) % ROOF.length] : FLAT[(b.s * 41 | 0) % FLAT.length], v = b.p.map((q) => new THREE.Vector2(...q));
      for (const [a, d, e] of THREE.ShapeUtils.triangulateShape(v, [])) {
        const q = [a, d, e].map((i) => [b.p[i][0], top, b.p[i][1]]), cr = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]);
        tri(c, q[0], cr > 0 ? q[1] : q[2], cr > 0 ? q[2] : q[1], [0, 1, 0], fc, [b.s, H, 1, [0, 0, 0]]);
      }
    }
  }
  for (const c of Object.values(ch)) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(c.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c.c, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(c.b, 4));
    const m = new THREE.Mesh(g, buildingMat()); m.castShadow = m.receiveShadow = true; G.add(m);
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); G.add(wireLines(lg));
}
function hip(b, y, c, col, L) {
  let p = b.p; const d = (i, j) => Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]);
  if (d(0, 1) < d(1, 2)) p = [p[1], p[2], p[3], p[0]];
  const S = d2(p[1], p[2]), Ln = d2(p[0], p[1]), cx = b.cx, cz = b.cz, o = .7, rise = Math.min(4.2, S * .3), e = (q) => { const vx = q[0] - cx, vz = q[1] - cz, l = Math.hypot(vx, vz); return [q[0] + vx / l * o * 1.4, y - .1, q[1] + vz / l * o * 1.4]; };
  const m0 = [(p[1][0] + p[2][0]) / 2, (p[1][1] + p[2][1]) / 2], m1 = [(p[3][0] + p[0][0]) / 2, (p[3][1] + p[0][1]) / 2], t = Math.min(.5, S / Ln * .5) * (b.s > .5 ? 1 : .25), mix = (a, q, k) => [a[0] + (q[0] - a[0]) * k, y + rise, a[1] + (q[1] - a[1]) * k];
  const r0 = mix(m0, m1, t), r1 = mix(m1, m0, t), E = p.map(e);
  const f = (...q) => { for (let i = 1; i + 1 < q.length; i++) { let a = q[0], s = q[i], g = q[i + 1]; const n = new THREE.Vector3(s[0] - a[0], s[1] - a[1], s[2] - a[2]).cross(new THREE.Vector3(g[0] - a[0], g[1] - a[1], g[2] - a[2])).normalize(); if (n.y < 0) { n.negate();[s, g] = [g, s]; } for (const v of [a, s, g]) { c.p.push(...v); c.n.push(n.x, n.y, n.z); c.c.push(col.r, col.g, col.b); c.b.push(b.s, b.H, 2, v[1] === y + rise ? S * .55 : 0); } } };
  f(E[0], E[1], r0, r1); f(E[2], E[3], r1, r0); f(E[1], E[2], r0); f(E[3], E[0], r1);
  L.push(...r0, ...r1);
}
const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// ───────── Jalan ─────────
export function ribbon(pts, w, h, y, out, step = 0) {
  if (step) { const q = [pts[0]]; for (let i = 1; i < pts.length; i++) { const l = d2(pts[i - 1], pts[i]), n = Math.ceil(l / step); for (let k = 1; k <= n; k++) q.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / n, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / n]); } pts = q; }
  let v = 0, base = out.p.length / 3;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = d2(a, b) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (i) v += d2(pts[i - 1], pts[i]);
    for (const s of [-1, 1]) { const x = pts[i][0] + nx * s * w / 2, z = pts[i][1] + nz * s * w / 2; out.p.push(x, h(x, z) + y, z); out.u.push(s * w / 2, v, w, 0); }
    if (i) { const q = base + i * 2; out.i.push(q - 2, q - 1, q, q, q - 1, q + 1); }
  }
}
export function ribbonMesh(o, mat) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(o.u, 4)); g.setIndex(o.i);
  const n = new Float32Array(o.p.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
let RM, PM;
function roads(D, G, h, mark, cfg, ticks, rnd, quality, inClear) {
  const o = { p: [], u: [], i: [] }, s = { p: [], u: [], i: [] }, step = D.dem ? 25 : 0, wl = [], big = [], lamps = [], keep = cfg.noRoad || (() => false);
  D.roads.map((r) => r).sort((a, b) => a[0] - b[0]).forEach((r, k) => {
    const pts = []; for (let i = 2; i < r.length; i += 2) pts.push([r[i] / 10, r[i + 1] / 10]);
    const w = r[0], mid = pts[pts.length >> 1]; if (w <= 6 && keep(...mid)) return;
    for (let i = 1; i < pts.length; i++) { const l = d2(pts[i - 1], pts[i]); for (let t = 0; t <= l; t += 3) mark(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t / l, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t / l, w / 2 + 1); wl.push(pts[i - 1][0], h(...pts[i - 1]) + .4, pts[i - 1][1], pts[i][0], h(...pts[i]) + .4, pts[i][1]); }
    ribbon(pts, w, h, .05 + w * .005 + (k % 7) * .002, w < 3 ? s : o, step); if (cfg.urban && w > 5) ribbon(pts, w + 4.4, h, .03, s, step);
    if (w >= 6.5) big.push({ pts, w });
    if (w >= 9) { let acc = 0; for (let i = 1; i < pts.length; i++) { const l = d2(pts[i - 1], pts[i]); for (let t = 32 - acc; t < l; t += 32) { const x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t / l, z = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t / l, nx = -(pts[i][1] - pts[i - 1][1]) / l, nz = (pts[i][0] - pts[i - 1][0]) / l; lamps.push([x + nx * (w / 2 + 1), z + nz * (w / 2 + 1), Math.atan2(nx, nz)]); } acc = (acc + l) % 32; } }
  });
  RM ||= patch(new THREE.MeshStandardMaterial({ roughness: .92, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), {
    key: 'road', vPars: 'attribute vec4 aU;varying vec4 vU;', vMain: 'vU=aU;', pars: 'varying vec4 vU;',
    color: `float ax=abs(vU.x),hw=vU.z*.5;diffuseColor.rgb=vec3(.105,.106,.112)*(.78+.3*fbm(vW.xz*.3)+.2*vn(vW.xz*18.));
      if(vU.z<3.5)diffuseColor.rgb=vec3(.33,.25,.16)*(.7+.5*fbm(vW.xz*.6));
      float ln=0.;if(vU.z>8.){ln=smoothstep(.11,.07,ax)*step(.5,fract(vU.y/7.));ln+=smoothstep(.09,.05,abs(ax-hw+.35));}else if(vU.z>5.8)ln=smoothstep(.09,.05,ax)*step(.55,fract(vU.y/6.));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.69,.62),ln*(.55+.35*vn(vW.xz*3.)));`,
    rough: 'roughnessFactor=mix(roughnessFactor,mix(.42,.07,smoothstep(.4,.6,fbm(vW.xz*.22))),uWet);',
    emissive: 'float lp_=vU.z>8.?1.:.35;float d_=abs(fract(vU.y/32.)-.5)*32.;totalEmissiveRadiance+=vec3(1.,.6,.25)*.085*lp_*uNight*exp(-d_*d_*.012);', wire: '.22',
  });
  PM ||= patch(new THREE.MeshStandardMaterial({ roughness: .9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), {
    key: 'walk', vPars: 'attribute vec4 aU;varying vec4 vU;', vMain: 'vU=aU;', pars: 'varying vec4 vU;',
    color: 'vec2 t_=fract(vW.xz*1.6);diffuseColor.rgb=vec3(.42,.36,.3)*(.75+.3*fbm(vW.xz*.4))*(.86+.14*smoothstep(0.,.08,min(t_.x,t_.y)));', rough: 'roughnessFactor=mix(.9,.3,uWet);', wire: '.04',
  });
  if (s.p.length) G.add(ribbonMesh(s, PM)); if (o.p.length) G.add(ribbonMesh(o, RM));
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(wl, 3)); const wm = wireLines(lg, .55); G.add(wm);
  // Lampu jalan
  const LL = lamps.filter((l) => !inClear(l[0], l[1])).slice(0, 900);
  if (LL.length) {
    const post = col(mergeGeometries([new THREE.CylinderGeometry(.07, .1, 7.5, 6).translate(0, 3.75, 0), new THREE.BoxGeometry(.09, .09, 2.2).translate(0, 7.5, -1.05)]), 0x9aa0a0), head = new THREE.BoxGeometry(.3, .1, .7).translate(0, 7.45, -2.1);
    const pm = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .4 }), { key: 'post' }), hm = patch(new THREE.MeshStandardMaterial({ color: 0xffe9c8 }), { key: 'lamp', emissive: 'totalEmissiveRadiance+=vec3(1.,.66,.32)*uNight*5.;' });
    const a = new THREE.InstancedMesh(post, pm, LL.length), b = new THREE.InstancedMesh(head, hm, LL.length), q = new THREE.Object3D();
    LL.forEach((l, i) => { q.position.set(l[0], h(l[0], l[1]), l[1]); q.rotation.y = l[2]; q.updateMatrix(); a.setMatrixAt(i, q.matrix); b.setMatrixAt(i, q.matrix); }); G.add(a, b);
  }
  // Kenderaan
  const seg = big.map((r) => { let L = 0; const c = [0]; for (let i = 1; i < r.pts.length; i++) c.push(L += d2(r.pts[i - 1], r.pts[i])); return { ...r, c, L }; }).filter((r) => r.L > 45);
  if (seg.length) {
    const n = Math.min(seg.length * 2, quality > 0 ? 90 : 45), P = [0xe8e8e8, 0xc4c8cc, 0x26282c, 0x8c1f22, 0x24466e, 0xd9b43a, 0x6d7276, 0xf4f4f0];
    const body = mergeGeometries([col(rbox(1.76, .72, 4.3).translate(0, .66, 0), 0xffffff), col(taper(1.6, .62, 2.35).translate(0, 1.32, -.15), 0x11161b), ...[[-.8, 1.35], [.8, 1.35], [-.8, -1.35], [.8, -1.35]].map(([x, z]) => col(new THREE.CylinderGeometry(.33, .33, .22, 10).rotateZ(1.571).translate(x, .33, z).toNonIndexed(), 0x0a0a0a))].map((g) => g.index ? g.toNonIndexed() : g));
    const m = new THREE.InstancedMesh(body, patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .25 }), { key: 'car', vPars: 'varying vec3 vL;', vMain: 'vL=position;', pars: 'varying vec3 vL;', emissive: 'float f_=step(.45,abs(vL.x))*step(.55,vL.y)*step(vL.y,.86);totalEmissiveRadiance+=uNight*f_*(step(2.1,vL.z)*vec3(6.,5.4,4.4)+step(vL.z,-2.1)*vec3(3.,.12,.05));' }), n);
    m.castShadow = true; m.frustumCulled = false; const cs = [];
    for (let i = 0; i < n; i++) { const r = seg[(rnd() * seg.length) | 0]; cs.push({ r, t: rnd() * r.L, v: (4 + rnd() * 6) * (rnd() < .5 ? 1 : -1) }); m.setColorAt(i, new THREE.Color(P[(rnd() * P.length) | 0])); }
    G.add(m); const q = new THREE.Object3D();
    ticks.push((dt) => { cs.forEach((c, i) => { c.t += c.v * dt; if (c.t > c.r.L || c.t < 0) { c.r = seg[(Math.random() * seg.length) | 0]; c.t = c.v > 0 ? 0 : c.r.L; } let k = 1; while (k < c.r.c.length - 1 && c.r.c[k] < c.t) k++; const a = c.r.pts[k - 1], b = c.r.pts[k], l = c.r.c[k] - c.r.c[k - 1] || 1, f = (c.t - c.r.c[k - 1]) / l, sg = Math.sign(c.v), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, off = -sg * c.r.w * .23; const x = a[0] + (b[0] - a[0]) * f + nx * off, z = a[1] + (b[1] - a[1]) * f + nz * off, e = Math.min(1, c.t / 5, (c.r.L - c.t) / 5); q.position.set(x, h(x, z) + .1, z); q.rotation.y = Math.atan2((b[0] - a[0]) * sg, (b[1] - a[1]) * sg); q.scale.setScalar(Math.max(.001, e)); q.updateMatrix(); m.setMatrixAt(i, q.matrix); }); m.instanceMatrix.needsUpdate = true; });
  }
}
export const col = (g, c) => { const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const taper = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * .82); p.setZ(i, p.getZ(i) * .68); } g.computeVertexNormals(); return g; };
const rbox = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d, 1, 2, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { if (Math.abs(p.getZ(i)) > d * .49) { p.setX(i, p.getX(i) * .9); if (p.getY(i) > 0) p.setY(i, p.getY(i) * .55); } } g.computeVertexNormals(); return g; };

// ───────── Air ─────────
export function waterMat(c, o = {}) {
  return patch(new THREE.MeshStandardMaterial({ color: c, roughness: .1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), {
    key: 'water' + (o.sea ? 'S' : ''), color: `diffuseColor.rgb*=.8+.4*fbm(vW.xz*.02+uTime*.01);`,
    normal: `{float t=uTime;vec2 p=vW.xz;float e=.35;
      #define WH(q) (fbm((q)*.22+vec2(t*.22,t*.1))*${o.sea ? '1.5' : '.55'}+vn((q)*.9-vec2(t*.6,t*.3))*.22)
      float a=WH(p),b=WH(p+vec2(e,0.)),c=WH(p+vec2(0.,e));float k=exp(-vFogDepth*.004)*.9+.06;vec3 wn=normalize(vec3(-(b-a)/e*k,1.,-(c-a)/e*k));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`,
    rough: 'roughnessFactor=mix(.09,.3,uWet);', wire: '.05',
  });
}
function water(D, G, h, mark, cfg) {
  const shp = (a, o) => { const v = []; for (let i = o; i < a.length; i += 2) v.push(new THREE.Vector2(a[i] / 10, a[i + 1] / 10)); return v; };
  for (const a of D.areas) if (a[0] === 'water' || a[0] === 'sea') {
    const v = shp(a, 1), t = THREE.ShapeUtils.triangulateShape(v, []), g = new THREE.BufferGeometry(), y = a[0] === 'sea' ? .02 : .1;
    g.setAttribute('position', new THREE.Float32BufferAttribute(v.flatMap((q) => [q.x, y, q.y]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.flatMap(() => [0, 1, 0]), 3)); g.setIndex(t.flatMap(([i, j, k]) => { const A = v[i], B = v[j], C = v[k]; return (B.y - A.y) * (C.x - A.x) - (B.x - A.x) * (C.y - A.y) > 0 ? [i, j, k] : [i, k, j]; }));
    const m = new THREE.Mesh(g, waterMat(a[0] === 'sea' ? cfg.sea || 0x2b5a5c : cfg.water || 0x6f5a3a, { sea: a[0] === 'sea' })); m.receiveShadow = true; G.add(m);
    const bx = new THREE.Box2().setFromPoints(v), R = D.R; for (let x = Math.max(-R, bx.min.x); x < Math.min(R, bx.max.x); x += 6) for (let z = Math.max(-R, bx.min.y); z < Math.min(R, bx.max.y); z += 6) if (inPoly(x, z, v)) mark(x, z, 4);
  }
  const o = { p: [], u: [], i: [] };
  for (const r of D.rivers) { if (cfg.noRiver?.(r)) continue; const p = []; for (let i = 1; i < r.length; i += 2) p.push([r[i] / 10, r[i + 1] / 10]); ribbon(p, r[0], h, .07, o, D.dem ? 20 : 0); for (const q of p) mark(q[0], q[1], r[0] / 2 + 1); }
  if (o.p.length) G.add(ribbonMesh(o, waterMat(cfg.stream || 0x5d5236)));
}
const inPoly = (x, y, v) => { let c = false; for (let i = 0, j = v.length - 1; i < v.length; j = i++) if ((v[i].y > y) !== (v[j].y > y) && x < (v[j].x - v[i].x) * (y - v[i].y) / (v[j].y - v[i].y) + v[i].x) c = !c; return c; };

// ───────── Pokok ─────────
let TG;
function leafTex(palm) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rng(palm ? 5 : 3);
  if (palm) { for (let s of [-1, 1]) for (let i = 0; i < 44; i++) { const t = i / 44, x = 6 + t * 240, l = (Math.sin(Math.min(1, t * 1.5 + .12) * 1.57) * (1 - t * .75)) * 112; g.strokeStyle = `hsl(${82 + r() * 18},${42 + r() * 14}%,${30 + r() * 16}%)`; g.lineWidth = 4.6; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + 16, 128 + s * l * .5, x + 30, 128 + s * l); g.stroke(); } g.strokeStyle = '#8d8a44'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 128); g.lineTo(250, 128); g.stroke(); }
  else for (let i = 0; i < 230; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 104, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d; g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.fillStyle = `hsl(${78 + r() * 34},${36 + r() * 22}%,${20 + r() * 24}%)`; g.beginPath(); g.ellipse(0, 0, 17, 7.5, 0, 0, 7); g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function treeGeos() {
  if (TG) return TG; const r = rng(11), P = [], N = [], UV = [];
  const quad = (c, u, v, n) => { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => c.clone().addScaledVector(u, a).addScaledVector(v, b)); for (const i of [0, 1, 2, 0, 2, 3]) { P.push(q[i].x, q[i].y, q[i].z); N.push(n.x, n.y, n.z); UV.push(+(i === 1 || i === 2), +(i > 1)); } };
  for (const [bx, by, bz, br, k] of [[0, 6.6, 0, 2.9, 24], [1.9, 5.3, .7, 2, 13], [-1.7, 5.5, -1, 2.1, 13], [.2, 5.1, -1.9, 1.8, 10]]) for (let i = 0; i < k; i++) {
    const y = 1 - 2 * (i + .5) / k, a = i * 2.39996, s = Math.sqrt(1 - y * y), n = new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s), c = new THREE.Vector3(bx, by, bz).add(n.clone().multiply(new THREE.Vector3(br, br * .72, br)).multiplyScalar(.72)), t = new THREE.Vector3(r() - .5, r() - .5, r() - .5).normalize(), u = new THREE.Vector3().crossVectors(n, t).normalize(), v = new THREE.Vector3().crossVectors(n, u).applyAxisAngle(u, (r() - .5) * 1.1), sz = 1.15 + r() * .55; const nn = n.clone(); nn.y = nn.y * .7 + .35; nn.normalize(); quad(c, u.multiplyScalar(sz), v.multiplyScalar(sz), nn);
  }
  const leaf = new THREE.BufferGeometry(); leaf.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); leaf.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); leaf.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  const trunk = mergeGeometries([new THREE.CylinderGeometry(.16, .34, 5, 7).translate(0, 2.5, 0), new THREE.CylinderGeometry(.07, .15, 3, 5).rotateZ(-.6).translate(.85, 4.6, .3), new THREE.CylinderGeometry(.07, .15, 3, 5).rotateZ(.55).translate(-.8, 4.7, -.4)]);
  const fP = [], fN = [], fU = [];
  for (let i = 0; i < 15; i++) { const a = i * 2.39996, el = .75 - (i / 15) * 1.25, L = 3.6 + (i % 3) * .3, dx = Math.cos(a), dz = Math.sin(a), pt = (t, s) => { const rr = L * t, y = 9.1 + Math.sin(el) * rr - t * t * 1.9; return [dx * rr * Math.cos(el * .6) - dz * s * 1.05, y - Math.abs(s) * .42, dz * rr * Math.cos(el * .6) + dx * s * 1.05]; };
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const t0 = k / 4, t1 = (k + 1) / 4, q = [[t0, 0], [t1, 0], [t1, s], [t0, s]]; for (const j of [0, 1, 2, 0, 2, 3]) { fP.push(...pt(...q[j])); fN.push(dx * .3, .9, dz * .3); fU.push(q[j][0], .5 + q[j][1] * .5); } } }
  const fr = new THREE.BufferGeometry(); fr.setAttribute('position', new THREE.Float32BufferAttribute(fP, 3)); fr.setAttribute('normal', new THREE.Float32BufferAttribute(fN, 3)); fr.setAttribute('uv', new THREE.Float32BufferAttribute(fU, 2));
  const pt = new THREE.CylinderGeometry(.13, .24, 9.1, 7, 6).translate(0, 4.55, 0), pp = pt.attributes.position; for (let i = 0; i < pp.count; i++) { const y = pp.getY(i) / 9.1; pp.setX(i, pp.getX(i) + Math.sin(y * 3.1) * .32); } pt.computeVertexNormals();
  const lm = (t, k) => patch(new THREE.MeshStandardMaterial({ map: t, alphaTest: .45, side: THREE.DoubleSide, roughness: .8 }), { key: 'leaf' + k, vMain: 'transformed.x+=sin(uTime*1.3+position.y+instanceMatrix[3].x)*.035*position.y*.4;', color: 'diffuseColor.rgb*=(.7+.6*vn(vW.xz*.12))*vec3(1.05,1.,.8);', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*.05*(1.-uNight);' });
  const bm = patch(new THREE.MeshStandardMaterial({ color: 0x5f5040, roughness: 1 }), { key: 'bark', color: 'diffuseColor.rgb*=.6+.6*vn(vec2(vW.x*3.,vW.y*9.));' });
  return TG = { leaf, trunk, fr, pt, a: lm(leafTex(false), 1), b: lm(leafTex(true), 2), bm };
}
export function forest(T, P) {
  const g = treeGeos(), out = [], q = new THREE.Object3D(), c = new THREE.Color();
  for (const [list, a, b, m] of [[T, g.leaf, g.trunk, g.a], [P, g.fr, g.pt, g.b]]) if (list.length) {
    const cells = {}; for (const t of list) (cells[Math.floor(t[0] / 300) + ',' + Math.floor(t[2] / 300)] ||= []).push(t);
    for (const L of Object.values(cells)) { const A = new THREE.InstancedMesh(a, m, L.length), B = new THREE.InstancedMesh(b, g.bm, L.length); A.castShadow = B.castShadow = true; A.receiveShadow = true;
      L.forEach((t, i) => { q.position.set(t[0], t[1], t[2]); q.rotation.set((t[5] - .5) * .1, t[4], 0); q.scale.set(t[3], t[3] * (.85 + t[5] * .35), t[3]); q.updateMatrix(); A.setMatrixAt(i, q.matrix); B.setMatrixAt(i, q.matrix); A.setColorAt(i, c.setHSL(.24 + t[5] * .07, .35, .78 + t[5] * .18)); }); A.computeBoundingSphere(); B.computeBoundingSphere(); out.push(A, B); }
  }
  return out.length ? out : [new THREE.Group()];
}

// ───────── Orang ─────────
const CL = [0xb3262e, 0x1f6f5c, 0xe2a72e, 0x3b4f9c, 0x8d3f86, 0xe06f3a, 0x2c8fa8, 0xf0ead8, 0x5c7a34, 0xd64f7d], HD = [0xf2efe6, 0x24242a, 0xe5b9c4, 0x2f5f6d, 0xd9b64c, 0x7f2f3f, 0x9cc0b0];
export function people(list, h = () => 0) {
  // [x, z, arah, duduk?, y?]
  list = list.filter((p) => !keep.some(([x, z, d]) => Math.hypot(p[0] - x, p[1] - z) < d));
  if (!list.length) return new THREE.Group();
  const mk = (sit) => { const s = sit ? .55 : 1; return mergeGeometries([col(new THREE.CylinderGeometry(.17, sit ? .42 : .25, .92 * s, 10).translate(0, .46 * s, 0), 0xffffff), col(new THREE.CapsuleGeometry(.19, .3, 4, 10).scale(1.1, 1, .8).translate(0, .92 * s + .24, 0), 0xffffff), col(new THREE.CapsuleGeometry(.055, .42, 3, 6).rotateX(-.35).translate(-.25, .92 * s + .14, .1), 0xffffff), col(new THREE.CapsuleGeometry(.055, .42, 3, 6).rotateX(-.35).translate(.25, .92 * s + .14, .1), 0xffffff), col(new THREE.SphereGeometry(.12, 10, 8).translate(0, .92 * s + .68, .035), 0xa9744f)].map((g) => g.toNonIndexed())); };
  const G = new THREE.Group(), q = new THREE.Object3D(), c = new THREE.Color(), r = rng(list.length * 7 + 1), M = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), { key: 'ppl', vPars: 'varying float vY;', vMain: 'vY=color.r<.9?1.:0.;transformed.x+=sin(uTime*1.1+instanceMatrix[3].x*3.)*.012*position.y;', pars: 'varying float vY;', color: 'if(vY>.5)diffuseColor.rgb=vec3(.36,.19,.1);' });
  const scarf = new THREE.SphereGeometry(.155, 10, 8, 0, 6.283, 0, 1.75).rotateX(-.62), HM = patch(new THREE.MeshStandardMaterial({ roughness: .9 }), { key: 'scarf' });
  for (const sit of [0, 1]) { const L = list.filter((p) => !!p[3] === !!sit); if (!L.length) continue; const m = new THREE.InstancedMesh(mk(sit), M, L.length), hh = new THREE.InstancedMesh(scarf.clone().translate(0, .92 * (sit ? .55 : 1) + .69, 0), HM, L.length); m.castShadow = true; m.frustumCulled = hh.frustumCulled = false;
    L.forEach((p, i) => { q.position.set(p[0], p[4] ?? h(p[0], p[1]), p[1]); q.rotation.y = p[2]; q.scale.setScalar(.93 + r() * .14); q.updateMatrix(); m.setMatrixAt(i, q.matrix); hh.setMatrixAt(i, q.matrix); m.setColorAt(i, c.set(CL[(r() * CL.length) | 0])); hh.setColorAt(i, c.set(HD[(r() * HD.length) | 0])); }); G.add(m, hh); }
  return G;
}

/** Titik berdiri yang perlu dibiarkan lapang: [x, z, jejari] */
export const keep = [];
/** Wau bulan terbang. Pulangkan {group, tick} */
export function wau(x, y, z, s, seed = 1) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 384; const g = c.getContext('2d'), H = [['#c8202c', '#f2b632', '#1d1d24'], ['#1c6b57', '#f4c542', '#7b1d3a'], ['#27336f', '#f0923a', '#e8e0c8']][seed % 3];
  const lobe = (f) => { f(); g.fill(); g.strokeStyle = '#17130f'; g.lineWidth = 5; g.stroke(); };
  g.fillStyle = H[0]; lobe(() => { g.beginPath(); g.moveTo(128, 60); g.bezierCurveTo(60, 60, 8, 92, 2, 150); g.bezierCurveTo(50, 186, 100, 176, 128, 170); g.bezierCurveTo(156, 176, 206, 186, 254, 150); g.bezierCurveTo(248, 92, 196, 60, 128, 60); });
  g.fillStyle = H[1]; lobe(() => { g.beginPath(); g.arc(128, 268, 100, Math.PI * 1.13, Math.PI * 1.87, true); g.arc(128, 212, 78, Math.PI * 1.9, Math.PI * 1.1); g.closePath(); });
  g.fillStyle = H[2]; lobe(() => { g.beginPath(); g.ellipse(128, 215, 26, 52, 0, 0, 7); }); g.fillStyle = H[1]; for (let i = -4; i <= 4; i++) for (const k of [0, 1]) { g.beginPath(); g.ellipse(128 + i * 25, 122 + Math.abs(i) * 5 + k * 16, 7, 12, i * .2, 0, 7); g.fill(); }
  g.strokeStyle = '#17130f'; g.lineWidth = 6; g.beginPath(); g.moveTo(128, 20); g.lineTo(128, 372); g.moveTo(70, 34); g.quadraticCurveTo(128, 4, 186, 34); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const pg = new THREE.PlaneGeometry(2, 3, 6, 1), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) pp.setZ(i, -Math.abs(pp.getX(i)) * .22);
  const m = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: t, alphaTest: .4, side: THREE.DoubleSide, fog: true })); m.scale.setScalar(s);
  const L = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(39), 3)), new THREE.LineBasicMaterial({ color: 0xdddddd, transparent: true, opacity: .4 })); L.frustumCulled = false;
  const G = new THREE.Group(); G.add(m, L);
  return { group: G, tick(dt, T, ax, ay, az) { const k = T * .5 + seed * 2.1, px = x + Math.sin(k) * 7 * s * .4, py = y + Math.sin(k * 1.7) * 2.4, pz = z + Math.cos(k * .8) * 5; m.position.set(px, py, pz); m.rotation.set(-.55, Math.atan2(ax - px, az - pz), Math.sin(k * 2.3) * .3, 'YXZ'); m.material.color.setScalar(1 - U.uNight.value * .72); const a = L.geometry.attributes.position; for (let i = 0; i < 13; i++) { const f = i / 12; a.setXYZ(i, px + (ax - px) * f, py + (ay - py) * f - Math.sin(f * 3.14) * 5, pz + (az - pz) * f); } a.needsUpdate = true; m.visible = L.visible = Math.hypot(px - U.uScanC.value.x, pz - U.uScanC.value.y) < U.uScanR.value; } };
}
export { NOISE };
