// Enjin: renderer, kamera dron dan 360, peralihan imbasan, peta negeri.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { U } from './core.js';
import { Sky } from './sky.js';
import { buildWorld, keep } from './world.js';
import * as L from './landmarks.js';
import * as M from './landmarks2.js';
import * as N from './landmarks3.js';
import * as O from './landmarks4.js';
import { PLACES } from './places.js';
import { MORE } from './more.js';
import { SPOTS } from './food.js';
import { INNS } from './homestay.js';
import { asPlace } from './spots.js';
import { buildDistricts, dstOf, DK } from './daerah.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, lerp = (a, b, t) => a + (b - a) * t;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const AREA = {
  kota: { seed: 5, urban: 1, trees: 2100, palm: .22, ground: '#7c8450', yard: '#aaa08a', far: '#66743f', focus: [-20, 60],
    skip: [175949982, 157569287, 176418179, 1365800786, 489264811, 157560557], clear: [[160, 47, 58], [-76, -108, 32], [-166, -190, 52], [346, 894, 36], [-389, -141, 23], [-46, -180, 13], [-260, -152, 17], [-257, -129, 8], [2, -180, 27], [40, -163, 30]],
    build: [L.pasar, L.jahar, L.muhammadi, L.gelanggang, L.tambatan, M.istanaBatu, M.kerapu, N.kraftangan] },
  wat: { seed: 11, trees: 2300, palm: .42, ground: '#75823f', yard: '#b3a27c', far: '#5f7238', focus: [0, 0], skip: [1468532531], clear: [[19, -39, 40], [-10, 0, 34], [-42, 38, 24]], build: [L.wat], noRoad: (x, z) => Math.hypot(x + 6, z + 14) < 50 },
  rantau: { seed: 3, trees: 1900, palm: .35, ground: '#7a8547', yard: '#aca084', far: '#637539', focus: [0, 0], skip: [452983151], clear: [[2, -4, 62]], build: [L.beijing], noRoad: (x, z) => Math.hypot(x - 2, z + 4) < 62 },
  nilam: { seed: 8, trees: 1500, palm: .35, ground: '#76834a', yard: '#a89c80', far: '#61733a', focus: [0, 0], clear: [[6, -2, 38]], build: [L.kampungLaut], noRoad: (x, z) => Math.hypot(x - 6, z + 2) < 38 },
  irama: { seed: 14, trees: 1700, palm: .5, ground: '#7d8748', yard: '#bfae86', far: '#61753a', sea: 0x2f6a66, focus: [-160, 0], clear: [], build: [L.irama], noTree: (x, z) => x > 11 + z * .376 - 34 },
  stong: { seed: 19, trees: 900, palm: .3, ground: '#5d7434', yard: '#a3946f', far: '#4b6330', focus: [1100, -60], clear: [], stream: 0x8ea39c, build: [L.stong], shadow: 420, big: 1, noTree: (x, z) => L.fallDist(x, z) < 48 },
  machim: { seed: 23, trees: 1900, palm: .42, ground: '#75823f', yard: '#b3a27c', far: '#5f7238', focus: [-25, -20], clear: [[-52, -42, 34], [-24, -18, 34], [16, 6, 15]], build: [M.machimmaram] },
  geting: { seed: 29, trees: 1500, palm: .5, ground: '#7d8748', yard: '#bfae86', far: '#61753a', sea: 0x2f6a66, water: 0x4d6a58, focus: [40, 160], clear: [], build: [M.sriTujuh], noTree: M.getingOpen, after2d: M.sriTujuhGround },
  guillemard: { seed: 31, trees: 2300, palm: .3, ground: '#6f8040', yard: '#a89c74', far: '#566b34', water: 0x7a6242, focus: [0, 0], clear: [[-352, -22, 40]], build: [M.guillemard], shadow: 230, noTree: M.nearRail },
  pasu: { seed: 37, trees: 2300, palm: .08, ground: '#66793a', yard: '#a3946f', far: '#41592b', focus: [0, 0], wild: [-60, -40], treeTop: 400, open: [[-34, -50, 40], [-8, -10, 26], [-52, -64, 30], [-14, -98, 20]], clear: [[1, -1, 7]], relief: M.pasuRelief, noRiver: (r) => r[0] === 4, noTree: M.pasuOpen, after2d: M.pasuGround, build: [M.jeramPasu] },
  wmai: { seed: 41, trees: 2100, palm: .42, ground: '#75823f', yard: '#b3a27c', far: '#5f7238', focus: [0, 0], low: 1, skip: [1450307763, 1450307735, 1450307731, 1450307757], clear: [[7, -2, 31], [-46, -9, 19], [-6, 30, 15], [-30, 30, 21], [-68, 41, 33], [-36, 63, 7]], paint: [['#85817a', -30, 26, 17], ['#85817a', -24, 36, 14], ['#85817a', -40, 16, 11], ['#85817a', -36, 50, 10]], build: [N.watMai], noRoad: (x, z) => Math.hypot(x + 14, z - 10) < 42 },
  krai: { seed: 43, trees: 2300, palm: .22, ground: '#6d7f40', yard: '#a89c80', far: '#4f6632', water: 0x7d6440, stream: 0x6f5c3c, farY: -4, focus: [0, 0], clear: [[18, 10, 17], [-8, 10, 14], [41, 10, 6]], relief: N.kraiRelief, noRiver: (r) => r[0] >= 16, build: [N.tanggaKrai], noTree: (x, z) => x > -45 && x < 48 && z > -66 && z < 86, noRoad: (x, z) => x > -45 && x < 34 && Math.abs(z - 4) < 22, treeTop: 400 },
  gmus: { seed: 47, trees: 1500, palm: .2, ground: '#75853f', yard: '#a89c80', far: '#4b6430', stream: 0x6f6644, farY: 5, focus: [-60, -40], clear: [[-2, 5, 40], [-34, 42, 24], [28, -36, 24], [-24, -26, 26], [22, 38, 24]], relief: N.musangRelief, wild: [36, 52], treeTop: 16, rock: [.4, .375, .32], shadow: 210, build: [N.guaMusang] },
  reng: { seed: 53, trees: 2300, palm: .2, ground: '#75853f', yard: '#a89c80', far: '#4b6430', farY: -4, focus: [-90, 60], clear: [[-86, 78, 42]], relief: O.rengRelief, noRiver: () => true, noTree: O.rengOpen, noRoad: (x, z) => Math.hypot(x + 88, z - 84) < 30, after2d: O.rengGround, wild: [40, 58], treeTop: 60, rock: [.42, .39, .33], shadow: 230, build: [O.gunungReng] },
  bakar: { seed: 59, trees: 2300, palm: .06, ground: '#5f7434', yard: '#a3946f', far: '#41592b', farY: -4, focus: [30, 130], clear: [[-65, 64, 34], [30, 172, 24], [67, 128, 14], [80, 91, 10], [-210, -4, 16], [-30, 97, 9]], relief: O.bakarRelief, noRiver: () => true, noTree: O.bakarOpen, after2d: O.bakarGround, wild: [34, 52], open: [[-6, 104, 16], [2, 188, 24], [36, 140, 30], [-207, -2, 16]], treeTop: 260, shadow: 170, build: [O.bukitBakar] },
  lojing: { seed: 61, trees: 2300, palm: .02, ground: '#667a3a', yard: '#a3946f', far: '#3f5a2c', farY: -4, focus: [280, 480], clear: [[330, 490, 46], [330, 545, 36], [330, 450, 24]], relief: O.lojingRelief, noRiver: () => true, noTree: O.lojingOpen, after2d: O.lojingGround, wild: [96, 124], open: [[320, 500, 80], [398, 346, 82], [250, 480, 30]], treeTop: 420, shadow: 200, build: [O.lojing] },
  condong: { seed: 67, trees: 1700, palm: .42, ground: '#75823f', yard: '#b3a27c', far: '#5f7238', focus: [0, 0], skip: [322812657], clear: [[-2, 28, 44], [-62, -74, 50]], paint: [['#a89c86', 4, 2, 15], ['#a89c86', -14, 24, 12], ['#a49a88', -30, -52, 22]], build: [O.condong], noRoad: (x, z) => Math.hypot(x + 4, z - 4) < 20 },
  suri: { seed: 71, trees: 1300, palm: .72, ground: '#6f8040', yard: '#b3a27c', far: '#5a7036', sea: 0x3f6a58, water: 0x5f6440, focus: [-60, 0], clear: [[0, 4, 44], [-39, -13, 8]], build: [O.pulauSuri], noTree: (x, z) => x > -112 && x < 84 && z > -112 && z < 24 },
  brunei: { seed: 73, trees: 1500, palm: .3, ground: '#76853f', yard: '#b3a27c', far: '#5f7238', water: 0x3f665c, focus: [60, 20], clear: [[-3, 8, 28], [44, -60, 42]], build: [O.masjidBrunei], noTree: (x, z) => Math.hypot(x - 6, z) < 40 || x < 4 && z > -60 && z < 80 },
  bali: { seed: 79, trees: 1700, palm: .45, ground: '#7d8748', yard: '#bfae86', far: '#61753a', sea: 0x2f6a66, water: 0x4a6656, focus: [240, 80], clear: [[890, 520, 56]], build: [O.tokBali], noTree: (x, z) => O.baliShore(x, z) < 46 || x > 860 && z < 640 || x > 530 && z < 330, after2d: O.baliGround },
};

export class Engine {
  constructor(canvas, onTick) {
    this.cv = canvas; this.onTick = onTick; const mob = Math.min(innerWidth, innerHeight) < 560 || navigator.maxTouchPoints > 1 && innerWidth < 1100; this.quality = mob ? 0 : 1;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.dpr = Math.min(devicePixelRatio || 1, mob ? 1.5 : 1.75); r.setPixelRatio(this.dpr); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(55, 1, .3, 14000); this.sky = new Sky(r, this.scene); if (mob) this.sky.sun.shadow.mapSize.set(1024, 1024);
    const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 }); this.comp = new EffectComposer(r, rt); this.rp = new RenderPass(this.scene, this.cam); this.comp.addPass(this.rp);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .32, .55, 1.05); this.comp.addPass(this.bloom); this.comp.addPass(new OutputPass());
    this.pool = [0, 1].map(() => { const l = new THREE.PointLight(0xffffff, 0, 50, 1.5); this.scene.add(l); return l; }); this.worlds = {}; this.mode = 'map'; this.t = 0; this.last = 0; this.anim = null; this.auto = !reduced; this.idle = 99; this.orbit = { yaw: 0, pitch: .4, dist: 100, tx: 0, ty: 0, tz: 0 }; this.look = { yaw: 0, pitch: 0, fov: 70 }; this.vel = { x: 0, y: 0 }; this.speed = 0; this.pv = new THREE.Vector3(); this.wire = 1;
    this.input(); new ResizeObserver(() => this.resize()).observe(canvas.parentElement); this.resize();
    document.addEventListener('visibilitychange', () => { this.last = 0; });
  }
  start() { this.r.setAnimationLoop((t) => this.frame(t / 1000)); }
  resize() { if (this.goal) setTimeout(() => this.focus(this.fk, true)); const e = this.cv.parentElement, w = e.clientWidth || 1, h = e.clientHeight || 1; this.w = w; this.h = h; this.r.setSize(w, h, false); this.comp.setPixelRatio(this.dpr); this.comp.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }

  // ───── Peta negeri ─────
  setMap(D, J) {
    const G = this.map = new THREE.Group(), [W, So, E, N] = D.bbox, kx = Math.cos(5.4 * Math.PI / 180) * 111.32 / 2, kz = 110.57 / 2, cx = (W + E) / 2, cz = (So + N) / 2;
    const g = new THREE.PlaneGeometry(1, 1, D.nx - 1, D.ny - 1), p = g.attributes.position, m = new Float32Array(p.count); let k = 0;
    for (let j = 0; j < D.ny; j++) for (let i = 0; i < D.nx; i++, k++) { const lo = W + (E - W) * i / (D.nx - 1), la = N - (N - So) * j / (D.ny - 1); m[k] = +D.m[k]; p.setXYZ(k, (lo - cx) * kx, m[k] ? -.42 : D.h[k] / 330 * .45 - .5, -(la - cz) * kz); }
    g.setAttribute('m', new THREE.BufferAttribute(m, 1)); g.computeVertexNormals();
    this.mu = { uT: U.uTime, uA: U.uAccent, uF: { value: new THREE.Vector2(70, 190) } };
    const mat = new THREE.ShaderMaterial({ uniforms: this.mu, vertexShader: 'attribute float m;varying float vM,vH,vD;varying vec3 vN,vP;void main(){vM=m;vH=position.y;vN=normal;vP=position;vec4 q=modelViewMatrix*vec4(position,1.);vD=-q.z;gl_Position=projectionMatrix*q;}',
      fragmentShader: `varying float vM,vH,vD;varying vec3 vN,vP;uniform vec3 uA;uniform float uT;uniform vec2 uF;void main(){vec3 n=normalize(vN);float l=max(0.,dot(n,normalize(vec3(-.55,.6,-.6))));float in_=smoothstep(.35,.65,vM);
        vec3 c;
        vec2 gr=abs(fract(vP.xz*.2)-.5);float gl=smoothstep(.02,.0,.5-max(gr.x,gr.y));vec3 o=vec3(.006,.022,.03)*(.5+.9*l)+vec3(.02,.06,.07)*gl;
        c=mix(o,vec3(.006,.03,.028),in_);
        c=mix(c,vec3(.004,.014,.02),smoothstep(uF.x,uF.y,vD));gl_FragColor=vec4(c,1.);}` });
    G.add(new THREE.Mesh(g, mat)); const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2).translate(0, -.52, 0), new THREE.MeshBasicMaterial({ color: 0x03090d })); G.add(sea);
    const Q = this.dst = buildDistricts(D, J, this.mu.uF); G.add(Q.group);
    const mk = (id, ll, c, r) => { const d = dstOf(ll), v = Q.xy(...ll), b = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1, 6).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .8 })), rg = new THREE.Mesh(new THREE.RingGeometry(.5 * r, .62 * r, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, side: THREE.DoubleSide, depthWrite: false })); b.position.copy(v); rg.position.copy(v).y += .1; Q.parts[d].G.add(b, rg); return { id, v, b, rg, d, h: 0, top: v.clone() }; };
    this.beacons = PLACES.map((q) => mk(q.id, q.ll, new THREE.Color(.5, 2.6, 1.6), 1)); this.cards = MORE.map((q) => mk(q.id, q.ll, new THREE.Color(1.5, 1.9, 2.1), .7)); this.inns = INNS.map((q) => mk(q.id, q.ll, new THREE.Color(1.9, 1.35, 3), 1));
    this.stalls = Object.entries(SPOTS).map(([k, q]) => ({ ...mk('makan-' + k, q.ll, new THREE.Color(2.7, 1.5, .4), .8), key: k, town: q.t })); this.mapView = { yaw: .2, pitch: .86, z: 1 }; this.focus(null, true); this.mapSet(0);
    this.mapScene = new THREE.Scene(); this.mapScene.background = new THREE.Color(.004, .014, .02); this.mapScene.add(G);
  }
  /** kind: 0 tempat, 1 makan, 2 homestay. keys: hanya gerai tertentu. dst: hanya satu daerah. Titik yang rapat dikumpulkan supaya label tidak bertindih. */
  mapSet(kind, keys, dst) {
    const D = this.goal.d, on = []; this.clusters = [];
    [[this.beacons, !kind], [this.stalls, kind === 1], [this.cards, !kind && !!dst], [this.inns, kind === 2]].forEach(([L, act]) => L.forEach((b) => { b.on = act && (!keys || keys.includes(b.key)) && (!dst || b.d === dst); b.rg.visible = act ? b.on : false; b.k = D / 96; b.h = 0; if (b.on) on.push(b); }));
    if (keys) on.forEach((b, i) => { b.h = (6 + i % 4) * D / 96; });
    else if (dst) { for (const b of on) { const c = this.clusters.find((q) => q.items[0].v.distanceTo(b.v) < D * .055); c ? c.items.push(b) : this.clusters.push({ items: [b], top: b.top }); } this.clusters.forEach((c, i) => { c.items[0].h = D * (.06 + i % 3 * .022); }); }
    for (const b of [...this.beacons, ...this.stalls, ...this.cards, ...this.inns]) { b.b.visible = b.on && b.h > 0; b.b.scale.set(Math.max(.4, b.k), b.h || .01, Math.max(.4, b.k)); }
  }
  /** Halakan peta kepada satu daerah, atau seluruh negeri jika kosong. */
  focus(key, now) {
    this.fk = key || null; const P = this.dst.parts, R = (key ? P[key].ring : DK.flatMap((k) => P[k].ring)).filter((_, i) => key || i % 3 === 0), m = this.mapView, f = this.frameBox(), c = this._fc ||= new THREE.PerspectiveCamera(42, 1, .1, 2000), v = new THREE.Vector3(), g = { x: 0, z: 0, d: 90 }; m.z = 1; c.aspect = this.w / this.h; c.updateProjectionMatrix();
    for (const [x, , z] of R) { g.x += x / R.length; g.z += z / R.length; }
    // Unjurkan sempadan ke skrin beberapa kali sehingga ia muat dan berada di tengah ruang kosong
    for (let n = 0; n < 9; n++) {
      this.place3(c, g, g.d, m); c.updateMatrixWorld(); let a = 1e9, b = -1e9, t = 1e9, u = -1e9; for (const [x, y, z] of R) { v.set(x, y + .8, z).project(c); a = Math.min(a, v.x); b = Math.max(b, v.x); t = Math.min(t, -v.y); u = Math.max(u, -v.y); }
      const px = 2 * g.d * Math.tan(21 * Math.PI / 180) / this.h, dx = ((a + b) / 4 + .5) * this.w - f.cx, dy = ((t + u) / 4 + .5) * this.h - f.cy, cs = Math.cos(m.yaw), sn = Math.sin(m.yaw), sy = dy * px / Math.sin(m.pitch);
      g.x += dx * px * cs + sy * sn; g.z += -dx * px * sn + sy * cs; g.d *= clamp(Math.max((b - a) / 2 * this.w / f.w, (u - t) / 2 * this.h / f.h), .5, 2);
    }
    this.goal = g; if (now || reduced) this.cur = { ...g };
  }
  /** Letak kamera supaya titik q berada di tengah ruang kosong skrin */
  place3(cam, q, d, m) {
    const f = this.frameBox(), c = Math.cos(m.pitch), cs = Math.cos(m.yaw), sn = Math.sin(m.yaw), px = 2 * d * Math.tan(21 * Math.PI / 180) / this.h, sx = (f.cx - this.w / 2) * px, sy = (f.cy - this.h / 2) * px / Math.sin(m.pitch), t = (this._t ||= new THREE.Vector3()).set(q.x - sx * cs - sy * sn, 0, q.z + sx * sn - sy * cs);
    cam.position.set(t.x + sn * c * d, Math.sin(m.pitch) * d, t.z + cs * c * d); cam.lookAt(t);
  }
  /** Ruang skrin yang tidak dilindungi senarai */
  frameBox() { const wide = this.w > 820, l = wide ? 420 : 14, r = 20, t = wide ? 84 : 72, b = wide ? 44 : (this.sheet || this.h * .5) + 8; return { w: Math.max(120, this.w - l - r), h: Math.max(120, this.h - t - b), cx: (l + this.w - r) / 2, cy: (t + this.h - b) / 2 }; }
  toMap() { this.pk = (this.pk || 0) + 1;
    this.mode = 'map'; this.anim = null; this.place = null; this.rp.scene = this.mapScene; this.idle = 99; this.r.shadowMap.autoUpdate = false; this.mapT = 0; this.sky.indoor = false; this.r.toneMappingExposure = 1.15;
  }

  // ───── Tempat ─────
  async loadArea(name, onP) {
    if (this.worlds[name]) return this.worlds[name];
    if (name.startsWith('g:')) {
      const { buildStall, dropStall } = await import('./stalls.js'), id = name.slice(2); onP?.(.5); await new Promise((r) => setTimeout(r, 30)); if (this.worlds[name]) return this.worlds[name];
      keep.length = 0; for (const v of asPlace(id).views) keep.push([v[1], v[3], .8]); const w = buildStall(id, this.quality); this.scene.add(w.group);
      const old = Object.keys(this.worlds).filter((k) => k.startsWith('g:') && this.worlds[k] !== this.world); while (old.length > 2) { const k = old.shift(); dropStall(this.worlds[k]); delete this.worlds[k]; } return this.worlds[name] = w;
    }
    const res = await fetch(`data/${name}.json`); if (!res.ok) throw new Error('data ' + name); const D = await res.json(); onP?.(.5); await new Promise((r) => setTimeout(r, 30));
    keep.length = 0; for (const p of PLACES) if (p.area === name) for (const v of p.views) { const [X, Z, a] = p.m; keep.push([X + v[1] * Math.cos(a) + v[3] * Math.sin(a), Z - v[1] * Math.sin(a) + v[3] * Math.cos(a), 5.5]); }
    const cfg = AREA[name], w = buildWorld(D, cfg, this.quality); // Lampu setiap mercu tanda dipinjam oleh dua lampu tetap, supaya bilangan lampu (dan shader) sama di semua kawasan
    w.lamps = cfg.build.map((f) => { const g = new THREE.Group(); f(g, w.ticks, w.h, w, D); w.group.add(g); return g.children.filter((o) => o.isPointLight).map((o) => (g.remove(o), o)); }); w.group.visible = false; this.scene.add(w.group); w.cfg = cfg;
    w.wires = []; w.group.traverse((o) => { if (o.userData.wire) w.wires.push(o); });
    return this.worlds[name] = w;
  }
  toWorld(p, x, y, z, eye) { const [X, Z, a] = p.m, wx = X + x * Math.cos(a) + z * Math.sin(a), wz = Z - x * Math.sin(a) + z * Math.cos(a), w = this.worlds[p.area]; return new THREE.Vector3(wx, y + (w.dem && eye !== false ? w.h(wx, wz) : 0), wz); }
  async go(p, onP) { this.pk = (this.pk || 0) + 1;
    const w = await this.loadArea(p.area, onP), same = this.world === w && this.mode !== 'map', first = !same;
    for (const k in this.worlds) this.worlds[k].group.visible = k === p.area; this.world = w; this.r.shadowMap.autoUpdate = true;
    if (!w.warm) { w.warm = 1; const rt = this.r.getRenderTarget(); this.r.setRenderTarget(this.comp.renderTarget1); const j = this.r.compileAsync(this.scene, this.cam).catch(() => {}); this.r.setRenderTarget(rt); await Promise.race([j, new Promise((r) => setTimeout(r, 7000))]); }
    this.rp.scene = this.scene;
    const c = this.toWorld(p, p.drone[4] || 0, 0, 0, false), dem = w.dem, big = !!w.cfg.big, g0 = dem && !big ? w.h(c.x, c.z) : 0, [dist, ty, yr, pitch] = p.drone, portrait = this.w / this.h < .8 ? 1.42 : 1;
    this.place = p; this.lamps = w.lamps[w.lamps.length > 1 ? PLACES.filter((q) => q.area === p.area).indexOf(p) : 0] || []; this.sky.setShadow(w.cfg.shadow || Math.max(75, dist * .85)); this.sky.focus.set(c.x, big ? 180 : g0, c.z); this.sky.fogK = big ? .55 : 1; this.sky.indoor = false; this.sky.warmTo = 0; this.views = p.views.map((v) => ({ n: v[0], pos: this.toWorld(p, v[1], v[2], v[3]), at: null, v })); this.views.forEach((q) => { const v = q.v; q.at = this.toWorld(p, v[4], v[5], v[6], false); if (dem) q.at.y = q.pos.y + v[5]; });
    this.pins = (p.pins || []).map(([x, y, z, t, f]) => ({ pos: this.toWorld(p, x, y, z), t, f }));
    const o = { yaw: p.m[2] + yr, pitch, dist: dist * portrait, tx: c.x, ty: big ? ty + 40 : ty + g0, tz: c.z }; this.home = { ...o }; this.minD = dist * .32; this.maxD = Math.min(dist * 5, big ? 2300 : 700);
    const end = this.orbitPos(o), from = this.cam.position.clone(), fl = new THREE.Vector3(); this.cam.getWorldDirection(fl);
    const s0 = first ? end.clone().add(new THREE.Vector3((end.x - c.x) * (big ? 1 : 3.2), big ? 520 : 330, (end.z - c.z) * (big ? 1 : 3.2))) : from, l0 = first ? new THREE.Vector3(c.x, o.ty, c.z) : from.clone().addScaledVector(fl, 90), l1 = new THREE.Vector3(o.tx, o.ty, o.tz), gap = s0.distanceTo(end), mid = s0.clone().lerp(end, .5); mid.y += first ? 0 : Math.min(230, gap * .4 + 40); if (first) mid.add(new THREE.Vector3(-(end.z - c.z), 0, end.x - c.x).multiplyScalar(.9));
    this.mode = 'drone'; const T = reduced ? .01 : first ? 5.4 : clamp(gap / 170 + 2.6, 3, 5.6), oldC = U.uScanC.value.clone(), nc = new THREE.Vector2(c.x, c.z); let sw = first; if (first) { U.uScanC.value.copy(nc); U.uScanR.value = 0; } const R0 = first ? 0 : 520;
    this.phase = 'fly'; this.orbit = o; const cu = new THREE.QuadraticBezierCurve3(s0, mid, end);
    this.run(T, (t) => {
      const e = ease(t); cu.getPoint(e, this.cam.position); this.cam.up.set(Math.sin(t * 3.14) * -.16, 1, 0).normalize(); this.cam.lookAt(l0.clone().lerp(l1, ease(Math.min(1, t * 1.35)))); this.cam.up.set(0, 1, 0); this.cam.fov = 55 + Math.sin(t * Math.PI) * 17; this.cam.updateProjectionMatrix();
      if (!sw) { const k = Math.min(1, t / .26); U.uScanR.value = R0 * (1 - k) ** 1.6; this.wire = k; if (k >= 1) { sw = true; U.uScanC.value.copy(nc); } }
      const k = clamp((t - (first ? .4 : .5)) / (1 - (first ? .4 : .5)), 0, 1); if (sw) { U.uScanR.value = k ? 14 + Math.pow(k, 2.3) * (big ? 2600 : 900) + Math.pow(k, 14) * 16000 : 0; this.wire = 1 - smooth(k, .1, .75); if (k > .05 && this.phase === 'fly') { this.phase = 'scan'; this.onPhase?.('scan'); } }
    }, () => { U.uScanR.value = 1e5; this.wire = 0; this.phase = 'ready'; this.auto = !reduced; this.idle = 99; this.cam.fov = 55; this.cam.updateProjectionMatrix(); this.onPhase?.('ready'); });
    this.onPhase?.('fly');
  }
  run(T, f, done) { this.anim = { t: 0, T, f, done }; }
  orbitPos(o) { const c = Math.cos(o.pitch); return new THREE.Vector3(o.tx + Math.sin(o.yaw) * c * o.dist, o.ty + Math.sin(o.pitch) * o.dist, o.tz + Math.cos(o.yaw) * c * o.dist); }
  stand(i) {
    const v = this.views[i]; if (!v) return; this.pk = (this.pk || 0) + 1; this.finish(); this.vi = i; const a = this.cam.position.clone(), q0 = this.cam.quaternion.clone(), f0 = this.cam.fov, d = v.at.clone().sub(v.pos).normalize(), yaw = Math.atan2(-d.x, -d.z), pitch = Math.asin(d.y), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')), gap = a.distanceTo(v.pos), was = this.mode, mid = a.clone().lerp(v.pos, .55); if (was !== 'stand') mid.y = Math.max(a.y * .45, v.pos.y + 2); else mid.y += Math.min(14, gap * .12);
    this.mode = 'stand'; this.look = { yaw, pitch, fov: this.w / this.h < .8 ? 82 : 70 }; const cu = new THREE.QuadraticBezierCurve3(a, mid, v.pos); this.indoorAt = this.place.id === 'pasar-siti-khadijah' && i > 0 || /^(pasar|restoran|kopitiam|warung|medan)$/.test(this.place.kind); this.sky.warmTo = this.place.spot ? 1 : 0;
    this.run(reduced ? .01 : clamp(gap / 45 + 1.1, 1.2, 2.6), (t) => { const e = ease(t); cu.getPoint(e, this.cam.position); this.cam.quaternion.slerpQuaternions(q0, q1, e); this.cam.fov = lerp(f0, this.look.fov, e); this.cam.updateProjectionMatrix(); }, () => { this.sky.indoor = this.indoorAt; this.auto = !reduced; this.idle = 99; });
  }
  drone() { this.pk = (this.pk || 0) + 1; this.finish(); if (this.mode === 'drone') return; this.sky.indoor = false; this.sky.warmTo = 0; const a = this.cam.position.clone(), o = this.orbit = { ...this.home, yaw: this.look.yaw }, b = this.orbitPos(o), q0 = this.cam.quaternion.clone(), f0 = this.cam.fov, c = new THREE.PerspectiveCamera(); c.position.copy(b); c.lookAt(o.tx, o.ty, o.tz); const mid = a.clone().lerp(b, .4); mid.y = b.y * .9; const cu = new THREE.QuadraticBezierCurve3(a, mid, b); this.mode = 'drone'; this.run(reduced ? .01 : 2.2, (t) => { const e = ease(t); cu.getPoint(e, this.cam.position); this.cam.quaternion.slerpQuaternions(q0, c.quaternion, e); this.cam.fov = lerp(f0, 55, e); this.cam.updateProjectionMatrix(); }, () => { this.auto = !reduced; this.idle = 99; }); }
  finish() { if (this.anim) { const a = this.anim; this.anim = null; a.f(1); a.done?.(); } }

  // ───── Hidangan 3D ─────
  async showDish(id) {
    const k = this.pk = (this.pk || 0) + 1, { Studio } = await import('./food3d.js'); if (k !== this.pk) return false;
    this.studio ||= new Studio(this.r, !this.quality); this.studio.set(id, this.quality ? 1 : .6); this.finish(); this.mode = 'dish'; this.place = null; this.world = null; this.sky.indoor = false; this.rp.scene = this.studio.scene; this.r.shadowMap.autoUpdate = true; this.auto = !reduced; this.idle = 99; this.dish = { yaw: .1, pitch: .62, k: 1, t: 0 }; return true;
  }
  dishFrame(dt, spin) {
    const o = this.dish, S = this.studio, wide = this.w > 820; o.t += dt; o.yaw += spin * dt * .16; const e = reduced ? 1 : 1 - Math.pow(1 - Math.min(1, o.t / 1.5), 3), hv = wide ? .86 : .46, wv = (this.w - (wide ? 410 : 0)) / this.h; S.tick(dt);
    const d = S.rad * 1.12 / Math.tan(.2618) * Math.max(1 / hv * .82, .92 / wv) * o.k * lerp(1.45, 1, e), c = Math.cos(o.pitch), y = o.yaw + (1 - e) * -1.1; this.cam.position.set(Math.sin(y) * c * d, S.mid + Math.sin(o.pitch) * d, Math.cos(y) * c * d); this.cam.lookAt(0, S.mid, 0); S.scene.fog.near = d + 1.2; S.scene.fog.far = d + 8;
    if (this.cam.fov !== 30) { this.cam.fov = 30; this.cam.updateProjectionMatrix(); } this.bloom.enabled = true; this.bloom.strength = .1; this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.15;
  }

  // ───── Kawalan ─────
  input() {
    const c = this.cv, P = new Map(); let pd = 0, moved = 0;
    c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; this.vel.x = this.vel.y = 0; c.classList.add('drag'); });
    c.addEventListener('pointermove', (e) => { const p = P.get(e.pointerId); if (!p) { if (this.mode === 'map' && e.pointerType === 'mouse') this.hover(this.pickAt(e)); return; } const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy); this.idle = 0;
      if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) this.zoom(pd / d); pd = d; return; } this.turn(dx, dy); this.vel.x = dx; this.vel.y = dy; });
    const up = (e) => { if (e.type === 'pointerup' && moved < 6 && P.size === 1 && this.mode === 'map') { const k = this.pickAt(e); if (k) this.onPick?.(k); } P.delete(e.pointerId); pd = 0; if (!P.size) c.classList.remove('drag'); if (moved < 6) this.vel.x = this.vel.y = 0; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.idle = 0; this.zoom(Math.exp(clamp(e.deltaY, -120, 120) * .0016)); }, { passive: false });
    this.keys = new Set(); addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName) && e.key !== 'Escape') return; if (/^Arrow|^[+=\-_]$/.test(e.key)) { this.keys.add(e.key); this.idle = 0; e.preventDefault(); } }); addEventListener('keyup', (e) => this.keys.delete(e.key)); addEventListener('blur', () => this.keys.clear());
  }
  pickAt(e) {
    const q = this.cv.getBoundingClientRect(), o = this.cam.position, d = new THREE.Vector3((e.clientX - q.left) / q.width * 2 - 1, 1 - (e.clientY - q.top) / q.height * 2, .5).unproject(this.cam).sub(o); if (d.y > -1e-4) return null;
    let y = .8, x, z; for (let i = 0; i < 5; i++) { const t = (y - o.y) / d.y; x = o.x + d.x * t; z = o.z + d.z * t; y = lerp(y, this.dst.yAt(x, z) + .6, .7); } return this.dst.pick(x, z);
  }
  hover(k) { if (this.hk === k) return; this.hk = k; this.cv.style.cursor = k ? 'pointer' : ''; this.onHover?.(k); }
  turn(dx, dy) {
    if (this.anim) return; const k = .0042;
    if (this.mode === 'map') { const m = this.mapView; m.yaw -= dx * k; m.pitch = clamp(m.pitch + dy * k, .45, 1.45); }
    else if (this.mode === 'drone') { const o = this.orbit; o.yaw -= dx * k; o.pitch = clamp(o.pitch + dy * k * .8, .035, 1.4); }
    else if (this.mode === 'dish') { const o = this.dish; o.yaw -= dx * k * 1.3; o.pitch = clamp(o.pitch + dy * k, .12, 1.45); }
    else { const s = k * this.look.fov / 78; this.look.yaw += dx * s; this.look.pitch = clamp(this.look.pitch + dy * s, -1.45, 1.45); }
  }
  zoom(f) { if (this.anim) return; if (this.mode === 'map') this.mapView.z = clamp(this.mapView.z * f, .4, 1.6); else if (this.mode === 'dish') this.dish.k = clamp(this.dish.k * f, .42, 1.5); else if (this.mode === 'drone') this.orbit.dist = clamp(this.orbit.dist * f, this.minD, this.maxD); else this.look.fov = clamp(this.look.fov * f, 26, 95); }
  gyro(on) { if (!on) { removeEventListener('deviceorientation', this._g); this.gy = null; return; } const z = new THREE.Vector3(0, 0, 1), e = new THREE.Euler(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2); this._g = (v) => { if (v.alpha === null) return; const d = Math.PI / 180; e.set(v.beta * d, v.alpha * d, -v.gamma * d, 'YXZ'); this.gy = new THREE.Quaternion().setFromEuler(e).multiply(q1).multiply(q0.setFromAxisAngle(z, -(screen.orientation?.angle || 0) * d)); }; addEventListener('deviceorientation', this._g); }

  // ───── Foto 360 sebenar ─────
  // h ialah arah kompas di tengah gambar
  aim(h) { this.ps.userData.m.rotation.y = (270 - (h || 0)) * Math.PI / 180; }
  photo(url, h, done) { const k = this.pk = (this.pk || 0) + 1; new THREE.TextureLoader().load(url, (t) => { if (k !== this.pk) return t.dispose(); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; this.finish(); this.ps ||= (() => { const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.SphereGeometry(50, 64, 40).scale(-1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false })); s.add(m); s.userData.m = m; return s; })(); const m = this.ps.userData.m.material; m.map?.dispose(); m.map = t; m.needsUpdate = true; this.mode = 'photo'; this.sky.indoor = false; this.aim(h); this.look = { yaw: -(h || 0) * Math.PI / 180, pitch: 0, fov: 75 }; this.auto = !reduced; this.idle = 99; done?.(true); }, undefined, () => k === this.pk && done?.(false)); }

  // ───── Gelung ─────
  frame(now) {
    let dt = this.last ? now - this.last : .016; this.last = now; this.fps = this.fps ? this.fps * .95 + dt * .05 : dt; dt = Math.min(dt, .1); this.t += dt; U.uTime.value = this.t; this.idle += dt;
    if (this.keys.size) { const s = 420 * dt, K = this.keys; this.turn((K.has('ArrowLeft') ? s : 0) - (K.has('ArrowRight') ? s : 0), (K.has('ArrowUp') ? s : 0) - (K.has('ArrowDown') ? s : 0)); if (K.has('+') || K.has('=')) this.zoom(1 - dt); if (K.has('-') || K.has('_')) this.zoom(1 + dt); this.idle = 0; }
    if (Math.abs(this.vel.x) + Math.abs(this.vel.y) > .05 && !this.cv.classList.contains('drag')) { this.turn(this.vel.x * dt * 40, this.vel.y * dt * 40); const f = Math.exp(-dt * 4.5); this.vel.x *= f; this.vel.y *= f; }
    const cam = this.cam, spin = this.auto && this.idle > 5 ? 1 : 0;
    if (this.mode === 'map') this.mapFrame(dt, spin); else if (this.mode === 'dish') this.dishFrame(dt, spin);
    else {
      if (this.anim) { const a = this.anim; a.t += dt; const k = Math.min(1, a.t / a.T); a.f(k); if (k >= 1 && this.anim === a) { this.anim = null; a.done?.(); } }
      else if (this.mode === 'drone') { const o = this.orbit; o.yaw += spin * dt * .055; const w = this.world, p = this.orbitPos(o); p.y = Math.max(p.y + Math.sin(this.t * .7) * o.dist * .004, w.h(p.x, p.z) + 2.5); cam.position.copy(p); cam.lookAt(o.tx, o.ty, o.tz); }
      else { this.look.yaw -= spin * dt * .045; if (this.gy) cam.quaternion.copy(this.gy).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.look.yaw)); else cam.quaternion.setFromEuler(new THREE.Euler(this.look.pitch, this.look.yaw, 0, 'YXZ')); if (cam.fov !== this.look.fov) { cam.fov = this.look.fov; cam.updateProjectionMatrix(); } if (this.mode === 'photo') cam.position.set(0, 0, 0); }
      if (this.mode === 'photo') { this.rp.scene = this.ps; this.bloom.enabled = false; this.r.toneMapping = THREE.NoToneMapping; } else { this.rp.scene = this.scene; this.bloom.enabled = true; this.r.toneMapping = THREE.ACESFilmicToneMapping; for (const f of this.world.ticks) f(dt, this.t); this.pool.forEach((l, i) => { const s = this.lamps[i]; if (s) { l.position.copy(s.position); l.color.copy(s.color); l.distance = s.distance; l.decay = .9; } l.intensity = s ? s.intensity * .055 : 0; }); const ws = U.uScanR.value < 5000; for (const o of this.world.wires) o.visible = ws; this.sky.update(dt, cam, this.wire); this.bloom.strength = .26 + U.uNight.value * .3 + this.wire * .3; }
    }
    // Geser pusat pandangan supaya mercu tanda tidak terlindung oleh panel
    const m0 = this.mode === 'map', glide = (a, b) => Math.abs((a || 0) - b) < .5 ? b : lerp(a || 0, b, Math.min(1, dt * 5)); this.sx = glide(this.sx, m0 ? 0 : this.shift || 0); this.sy = glide(this.sy, this.mode === 'dish' ? this.shiftY || 0 : 0); if (this.sx || this.sy) cam.setViewOffset(this.w, this.h, this.sx, this.sy, this.w, this.h); else if (cam.view?.enabled) cam.clearViewOffset();
    this.speed = reduced ? 0 : lerp(this.speed, this.pv.distanceTo(cam.position) / dt * 3.6, .12); this.pv.copy(cam.position);
    this.comp.render(dt); this.onTick?.(dt);
    // Jaga kelancaran: turunkan resolusi jika peranti perlahan
    this.sl = this.fps > .034 && !this.anim ? (this.sl || 0) + dt : 0; if (this.sl > 2.5 && this.dpr > .8) { this.dpr = Math.max(.75, this.dpr * .82); this.r.setPixelRatio(this.dpr); this.resize(); this.sl = 0; }
  }
  mapFrame(dt, spin) {
    // Berayun perlahan, tidak berpusing penuh, supaya utara sentiasa di atas
    this.mapT = (this.mapT || 0) + dt; const m = this.mapView, k = ease(Math.min(1, this.mapT / (reduced ? .01 : 1.6))); m.sw = (m.sw || 0) + spin * dt; m.yaw += spin * dt * .012 * Math.cos(m.sw * .12);
    const g = this.goal, q = this.cur, e = 1 - Math.exp(-dt * 4.2); for (const a of ['x', 'z', 'd']) q[a] = lerp(q[a], g[a], e);
    const d = q.d * m.z * lerp(1.35, 1, k);
    this.mu.uF.value.set(d * 1.25, d * 2.6); this.place3(this.cam, q, d, m); if (this.cam.fov !== 42) { this.cam.fov = 42; this.cam.updateProjectionMatrix(); } this.bloom.strength = .32; this.bloom.enabled = true; this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.2;
    const P = this.dst.parts, r = reduced ? 1 : 1 - Math.exp(-dt * 7);
    for (const n of DK) { const p = P[n], sel = this.fk === n, hot = this.hk === n && !sel; p.s = lerp(p.s, hot ? 1 : sel ? .35 : 0, r); p.o = lerp(p.o, this.fk && !sel ? (hot ? .35 : .8) : 0, r); p.G.position.y = lerp(p.G.position.y, .6 + (hot ? .7 : sel ? .5 : 0) * Math.min(1, q.d / 60), r); p.u.uS.value = p.s; p.u.uO.value = p.o; const v = (1 + p.s * .7) * (1 - p.o * .8); p.wall.material.color.copy(p.c).multiplyScalar(.13 * v); p.line.material.color.copy(p.c).multiplyScalar(1.5 * v); p.top.copy(p.at).y += p.G.position.y + .2; }
    [...this.beacons, ...this.stalls, ...this.cards, ...this.inns].forEach((b, i) => { const f = b.on ? (this.t * .5 + i * .23) % 1 : .1; b.rg.scale.setScalar((.45 + f * 1.6) * b.k); b.rg.material.opacity = (1 - f) * .9; b.top.copy(b.v).y += P[b.d].G.position.y + (b.h || .3); });
  }
  project(v) { const p = this._p ||= new THREE.Vector3(); p.copy(v).project(this.cam); return p.z < 1 && p.z > -1 ? [(p.x * .5 + .5) * this.w, (-p.y * .5 + .5) * this.h, p.z] : null; }
  heading() { const d = this._d ||= new THREE.Vector3(); this.cam.getWorldDirection(d); return (Math.atan2(d.x, -d.z) * 180 / Math.PI + 360) % 360; }
}
const smooth = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
