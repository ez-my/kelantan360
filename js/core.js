// Uniform kongsi, tampalan bahan (kesan imbasan) dan pembina geometri "Kit".
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const U = {
  uTime: { value: 0 },
  uNight: { value: 0 },      // 0 siang, 1 malam
  uWet: { value: 0 },        // 0 kering, 1 hujan
  uScanC: { value: new THREE.Vector2() },
  uScanR: { value: 1e5 },    // dalam jejari ini dunia penuh warna, di luar ia wireframe
  uAccent: { value: new THREE.Color(0x35f0a0) },
};

const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
`;
export { NOISE };

/** Tambah kesan imbasan dan, jika perlu, kod warna/emisi sendiri pada bahan standard. */
export function patch(mat, o = {}) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vW;varying vec3 vWN;uniform float uTime;${o.vPars || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vMain || ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wp_=vec4(transformed,1.);vec3 wn_=objectNormal;
        #ifdef USE_INSTANCING
          wp_=instanceMatrix*wp_;wn_=mat3(instanceMatrix)*wn_;
        #endif
        vW=(modelMatrix*wp_).xyz;vWN=normalize(mat3(modelMatrix)*wn_);`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vW;varying vec3 vWN;uniform float uTime,uNight,uWet,uScanR;uniform vec2 uScanC;uniform vec3 uAccent;${NOISE}${o.pars || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${o.color || ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${o.rough || ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.normal || ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${o.emissive || ''}`)
      .replace('#include <fog_fragment>', `#include <fog_fragment>
        float sd_=distance(vW.xz,uScanC);
        float so_=smoothstep(uScanR-6.,uScanR,sd_);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.004,.012,.018)+uAccent*${o.wire || '0.'},so_);
        gl_FragColor.rgb+=uAccent*1.4*exp(-abs(sd_-uScanR)*.22)*step(uScanR,9e3);`);
  };
  mat.customProgramCacheKey = () => o.key || mat.type + JSON.stringify([o.color, o.emissive, o.normal, o.rough, o.vMain, o.wire]);
  return mat;
}

export const rng = (seed) => () => {
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ───────── Bahan mercu tanda ─────────
const std = (p, o) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...p }); m.defines.USE_UV = ''; return patch(m, o); };
let MATS;
export function mats() {
  return MATS ||= {
    matte: std({ roughness: .82 }, { key: 'matte', color: 'diffuseColor.rgb*=.93+.12*vn(vW.xz*1.7+vW.y*2.3);', rough: 'roughnessFactor=mix(roughnessFactor,.45,uWet*step(.5,vWN.y));' }),
    wood: std({ roughness: .7 }, { key: 'wood', color: 'float pl_=fract(vW.y*3.2);diffuseColor.rgb*=.8+.25*vn(vec2((vW.x+vW.z)*1.1,vW.y*14.));diffuseColor.rgb*=smoothstep(0.,.09,pl_)*.35+.65;' }),
    tile: std({ roughness: .62, side: THREE.DoubleSide }, {
      key: 'tile', color: `vec2 q_=vUv;float r_=fract(q_.y*2.6),c_=fract(q_.x*2.2+.5*mod(floor(q_.y*2.6),2.));
        diffuseColor.rgb*=.82+.26*h21(floor(vec2(q_.x*2.2+.5*mod(floor(q_.y*2.6),2.),q_.y*2.6)));
        diffuseColor.rgb*=.6+.4*smoothstep(0.,.22,r_);diffuseColor.rgb*=.82+.18*smoothstep(0.,.12,min(c_,1.-c_));`,
      rough: 'roughnessFactor=mix(roughnessFactor,.32,uWet);' }),
    brick: std({ roughness: .9 }, { key: 'brick', color: `vec2 b_=vW.xz*vec2(4.5,9.);b_.x+=.5*mod(floor(b_.y),2.);vec2 f_=fract(b_);
        diffuseColor.rgb*=(.78+.36*h21(floor(b_)))*(.72+.28*smoothstep(0.,.1,min(f_.x,f_.y)));`, rough: 'roughnessFactor=mix(roughnessFactor,.25,uWet);' }),
    metal: std({ roughness: .28, metalness: .85 }, { key: 'metal', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*uNight*.22;' }),
    glass: std({ roughness: .12, metalness: .2 }, { key: 'glass', emissive: 'totalEmissiveRadiance+=vec3(1.,.72,.38)*uNight*(.5+.5*h21(floor(vW.xz*.5)+floor(vW.y*.4)));' }),
    glow: std({ roughness: .5 }, { key: 'glow', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*(.06+uNight*2.4);' }),
    lit: std({ roughness: .75 }, { key: 'lit', color: 'diffuseColor.rgb*=.94+.1*vn(vW.xz*1.7+vW.y*2.3);', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.52)*uNight*.42*exp(-max(0.,vW.y)*.035);' }),
  };
}

/** Kit: kumpul bentuk mengikut bahan, kemudian cantum supaya draw call sedikit. */
export class Kit {
  constructor() { this.g = {}; this.m = new THREE.Matrix4(); this.stack = []; }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1) {
    this.stack.push(this.m.clone());
    this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)));
    return this;
  }
  pop() { this.m = this.stack.pop(); return this; }
  at(x, y, z, ry, fn) { this.push(x, y, z, ry); fn(this); return this.pop(); }
  add(geo, color, mat = 'matte') {
    let g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(this.m);
    const n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    (this.g[mat] ||= []).push(g);
    return this;
  }
  /** Kotak: x,z pusat, y dasar */
  box(x, y, z, w, h, d, c, mat, ry = 0) { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); return this.add(g.translate(x, y + h / 2, z), c, mat); }
  cyl(x, y, z, r0, r1, h, c, mat, seg = 12) { return this.add(new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y + h / 2, z), c, mat); }
  sph(x, y, z, r, c, mat, sy = 1, half = false) { return this.add(new THREE.SphereGeometry(r, 20, 12, 0, 6.2832, 0, half ? 1.5708 : 3.1416).scale(1, sy, 1).translate(x, y, z), c, mat); }
  /** Bumbung limas / piramid. (tw, td) saiz atas; up = lentikan hujung cucur */
  roof(x, y, z, w, d, h, tw, td, c, mat = 'tile', up = 0, th = .25, under = 0x3a2a20) {
    const N = 8, M = 5, P = [], UV = [], face = (a, b, A, B, L) => {
      const S = Math.hypot(h, (Math.abs(A[1] - a[1]) + Math.abs(A[0] - a[0])) / 1.4);
      const pt = (i, j) => {
        const u = i / N, v = j / M, k = v ** (up ? 1.35 : 1);
        const e = Math.pow(Math.abs(u * 2 - 1), 3) * up * (1 - v) ** 2;
        const px = (a[0] + (b[0] - a[0]) * u) * (1 - v) + (A[0] + (B[0] - A[0]) * u) * v;
        const pz = (a[1] + (b[1] - a[1]) * u) * (1 - v) + (A[1] + (B[1] - A[1]) * u) * v;
        return [px, k * h + e, pz, (u - .5) * L * (1 - v * .0), v * S];
      };
      for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
        const q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)];
        for (const t of [0, 1, 2, 0, 2, 3]) { P.push(q[t][0], q[t][1], q[t][2]); UV.push(q[t][3], q[t][4]); }
      }
    };
    const a = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]], b = [[-tw / 2, td / 2], [tw / 2, td / 2], [tw / 2, -td / 2], [-tw / 2, -td / 2]];
    for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; face(a[i], a[n], b[i], b[n], i % 2 ? d : w); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.computeVertexNormals();
    this.add(g.translate(x, y, z), c, mat);
    if (th) this.box(x, y - th, z, w * .985, th, d * .985, under);
    return this;
  }
  /** Bumbung pelana, rabung sepanjang x */
  gable(x, y, z, w, d, h, c, mat = 'tile', wall, over = .6, up = 0) {
    const N = 10, P = [], UV = [];
    for (const s of [1, -1]) for (let i = 0; i < N; i++) {
      const f = (u, v) => { const px = (u - .5) * (w + over * 2), e = Math.abs(u * 2 - 1) ** 3 * up; return [px, v * h + e - (1 - v) * over * h / (d / 2), s * (1 - v) * (d / 2 + over), px, v * Math.hypot(h, d / 2)]; };
      const q = [f(i / N, 0), f((i + 1) / N, 0), f((i + 1) / N, 1), f(i / N, 1)];
      for (const t of s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { P.push(...q[t].slice(0, 3)); UV.push(...q[t].slice(3)); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.computeVertexNormals();
    this.add(g.translate(x, y, z), c, mat);
    if (wall !== undefined) for (const s of [1, -1]) {
      const t = new THREE.BufferGeometry(), X = s * w / 2;
      t.setAttribute('position', new THREE.Float32BufferAttribute(s > 0 ? [X, 0, d / 2, X, 0, -d / 2, X, h, 0] : [X, 0, -d / 2, X, 0, d / 2, X, h, 0], 3)); t.computeVertexNormals();
      this.add(t.translate(x, y, z), wall);
    }
    return this;
  }
  /** Dinding dengan bukaan gerbang. n bukaan sepanjang w, tebal t, pada satah xy */
  arches(x, y, z, w, h, t, n, aw, ah, c, mat = 'matte', ry = 0, pointed = 0) {
    const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(w / 2, h), new THREE.Vector2(-w / 2, h)]);
    for (let i = 0; i < n; i++) {
      const cx = -w / 2 + w * (i + .5) / n, r = aw / 2, p = new THREE.Path();
      p.moveTo(cx - r, .02); p.lineTo(cx + r, .02); p.lineTo(cx + r, ah - r);
      if (pointed) { p.quadraticCurveTo(cx + r, ah + r * .1, cx, ah + r * pointed); p.quadraticCurveTo(cx - r, ah + r * .1, cx - r, ah - r); }
      else p.absarc(cx, ah - r, r, 0, Math.PI, false);
      p.lineTo(cx - r, .02); s.holes.push(p);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -t / 2);
    if (ry) g.rotateY(ry);
    return this.add(g.translate(x, y, z), c, mat);
  }
  ring(n, r, fn, a0 = 0, a1 = Math.PI * 2) { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n; fn(Math.cos(a) * r, Math.sin(a) * r, a, i); } return this; }
  build(opt = {}) {
    const G = new THREE.Group(), M = mats(), E = [];
    for (const [k, list] of Object.entries(this.g)) {
      const g = mergeGeometries(list, false), nn = g.attributes.normal.array; for (let i = 0; i < nn.length; i += 3) if (!nn[i] && !nn[i + 1] && !nn[i + 2]) nn[i + 1] = 1; // elak normal sifar, punca NaN dalam bloom
      const mesh = new THREE.Mesh(g, M[k]);
      mesh.castShadow = opt.shadow !== false && k !== 'glow'; mesh.receiveShadow = true; G.add(mesh);
      if (k !== 'brick') { const e = new THREE.EdgesGeometry(g, 32); E.push(e.attributes.position.array); e.dispose(); }
    }
    let n = 0; for (const a of E) n += a.length; const pos = new Float32Array(n); n = 0; for (const a of E) { pos.set(a, n); n += a.length; }
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    G.add(wireLines(eg, 1));
    return G;
  }
}

/** Garisan wireframe yang hanya kelihatan di luar jejari imbasan */
export function wireLines(geo, accent = 0) {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uA: { value: accent } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vW;varying float vD;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 p=viewMatrix*w;vD=-p.z;gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec3 vW;varying float vD;uniform vec2 uScanC;uniform float uScanR,uA;uniform vec3 uAccent;
      void main(){float d=distance(vW.xz,uScanC);if(d<uScanR-2.)discard;float f=exp(-vD*.0011);
      vec3 c=mix(vec3(.5,.66,.78)*(.35+.4*smoothstep(0.,30.,vW.y)),uAccent*1.5,uA);gl_FragColor=vec4(c,(uA>.5?.85:.62)*f+.05);}`,
  });
  const l = new THREE.LineSegments(geo, m); l.userData.wire = true; l.frustumCulled = false; l.renderOrder = 5;
  return l;
}
