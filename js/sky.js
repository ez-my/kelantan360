// Langit, matahari, awan, bintang, hujan dan pencahayaan mengikut jam.
import * as THREE from 'three';
import { U, NOISE } from './core.js';

const C = (h) => new THREE.Color(h);
// jam, puncak langit, ufuk, warna matahari, kuat matahari, kuat ambien, malam, dedahan
const K = [
  [0, 0x050b1c, 0x141d33, 0x8fa8d8, .5, .30, 1, 1.2], [6.2, 0x0a1430, 0x2a3350, 0x8fa8d8, .5, .32, 1, 1.2],
  [6.9, 0x2c4a80, 0xd99a78, 0xffb27a, .8, .55, .6, 1.1], [7.6, 0x3f78b8, 0xf0c79a, 0xffc890, 2.4, .8, .08, 1],
  [9.5, 0x2f74c4, 0xb9d6e8, 0xfff0dc, 3.4, 1, 0, .95], [13, 0x2468bd, 0xaed0e6, 0xfff8ee, 3.8, 1.1, 0, .92],
  [16.5, 0x2f72bd, 0xc2d8e2, 0xffeccb, 3.3, 1, 0, .95], [18.2, 0x4672a8, 0xf2bd80, 0xffb060, 2.7, .8, .06, 1],
  [18.95, 0x3a4478, 0xf08a5a, 0xff7c42, 1.3, .6, .5, 1.08], [19.45, 0x18234e, 0x8a5068, 0xb07088, .4, .42, .9, 1.15],
  [20.1, 0x070e24, 0x1a2440, 0x8fa8d8, .5, .32, 1, 1.2], [24, 0x050b1c, 0x141d33, 0x8fa8d8, .5, .30, 1, 1.2],
].map(([h, a, b, c, ...r]) => [h, C(a), C(b), C(c), ...r]);

export class Sky {
  constructor(renderer, scene) {
    this.r = renderer; this.scene = scene; this.hour = 17.5; this.rain = 0; this.rainT = 0; this.focus = new THREE.Vector3(); this.wire = 0;
    this.u = { top: { value: C(0) }, hor: { value: C(0) }, sunC: { value: C(0) }, sunD: { value: new THREE.Vector3(0, 1, 0) }, cloud: { value: .5 }, wire: { value: 0 }, uTime: U.uTime, uNight: U.uNight };
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: this.u,
      vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 d;uniform vec3 top,hor,sunC,sunD;uniform float cloud,wire,uTime,uNight;${NOISE}
      void main(){vec3 n=normalize(d);float y=max(n.y,0.);
        vec3 c=mix(hor,top,1.-pow(1.-y,3.2));float s=max(dot(n,sunD),0.);
        c+=sunC*(pow(s,6.)*.16+pow(s,60.)*.35)*(1.-cloud*.7);c+=sunC*smoothstep(.99955,.9998,s)*mix(7.,1.6,uNight)*(1.-cloud*.8);
        if(uNight>.2){vec2 g=vec2(atan(n.z,n.x)*70.,asin(n.y)*70.);float h=h21(floor(g));c+=vec3(.8,.88,1.)*step(.985,h)*smoothstep(.22,.0,length(fract(g)-.5))*(uNight-.2)*smoothstep(.02,.3,y)*(1.-cloud);}
        if(n.y>.01){vec2 q=n.xz/(n.y+.16)*1.25+uTime*.004;float f=fbm(q+fbm(q*1.7)*.6);float a=smoothstep(.72-cloud*.42,.95-cloud*.3,f+.12)*smoothstep(.01,.18,n.y);
          float f2=fbm(q+sunD.xz*.16+.05);vec3 lit=mix(hor*.75+top*.12,hor*.5+sunC*.62+.06,clamp((f-f2)*2.6+.55,0.,1.));lit=mix(lit,vec3(dot(lit,vec3(.33)))*.72,cloud*cloud*.8);
          lit*=mix(1.,.34,uNight);c=mix(c,lit,a*.93);}
        c=mix(c,hor*.9,smoothstep(.05,-.02,n.y));
        c=mix(c,mix(vec3(.004,.012,.018),vec3(.012,.035,.05),pow(1.-y,6.)),wire);
        gl_FragColor=vec4(c,1.);}`,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = -10; scene.add(this.mesh);
    this.envScene = new THREE.Scene(); this.envScene.add(new THREE.Mesh(this.mesh.geometry, mat));
    this.pm = new THREE.PMREMGenerator(renderer);
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048); const s = this.sun.shadow.camera; s.near = 10; s.far = 900; this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .35;
    this.setShadow(120);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x6b6250, .6);
    scene.add(this.sun, this.sun.target, this.hemi); scene.fog = new THREE.FogExp2(0xffffff, .0005);
    this.mkRain(); this.apply(true);
  }
  setShadow(r) { const s = this.sun.shadow.camera; s.left = s.bottom = -r; s.right = s.top = r; s.updateProjectionMatrix(); this.sun.shadow.normalBias = r / 350; }
  mkRain() {
    const N = 5000, p = new Float32Array(N * 6), e = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { const x = Math.random() * 44 - 22, y = Math.random() * 26, z = Math.random() * 44 - 22; p.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
    this.ru = { uTime: U.uTime, cam: { value: new THREE.Vector3() }, op: { value: 0 }, col: { value: C(0xffffff) } };
    this.rainMesh = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.ru,
      vertexShader: 'attribute float e;uniform float uTime;uniform vec3 cam;varying float a;void main(){vec3 p=position;p.y-=uTime*17.;p.x-=uTime*2.;p-=cam;p.xz=mod(p.xz,44.)-22.;p.y=mod(p.y,26.)-9.;p.y+=e*.62;p.x+=e*.075;a=(1.-e*.8)*smoothstep(22.,8.,length(p.xz));gl_Position=projectionMatrix*viewMatrix*vec4(p+cam,1.);}',
      fragmentShader: 'varying float a;uniform float op;uniform vec3 col;void main(){gl_FragColor=vec4(col,a*op*.42);}' }));
    this.rainMesh.frustumCulled = false; this.rainMesh.visible = false; this.scene.add(this.rainMesh);
  }
  setHour(h) { this.hour = ((h % 24) + 24) % 24; this.apply(); }
  setRain(v) { this.rainT = v; }
  apply(force) {
    const h = this.hour; let i = 0; while (i < K.length - 2 && K[i + 1][0] <= h) i++;
    const a = K[i], b = K[i + 1], t = (h - a[0]) / (b[0] - a[0]), L = (n) => a[n] + (b[n] - a[n]) * t, w = this.rain;
    const grey = (c, k) => { const l = c.r * .3 + c.g * .5 + c.b * .2; return c.lerp(new THREE.Color(l * .78, l * .84, l * .9), k); };
    this.u.top.value.copy(grey(a[1].clone().lerp(b[1], t), w * .85)); this.u.hor.value.copy(grey(a[2].clone().lerp(b[2], t), w * .85)).multiplyScalar(1 - w * .3);
    const sc = this.u.sunC.value.copy(a[3]).lerp(b[3], t), night = L(6), day = h > 6.75 && h < 19.3;
    const q = (h - 7) / 12 * Math.PI, d = this.u.sunD.value;
    if (day) d.set(Math.cos(q), Math.max(.06, Math.sin(q) * .95), .42).normalize(); else d.set(-.45, .72, .5).normalize();
    this.u.cloud.value = .34 + w * .66; U.uNight.value = Math.max(night, w * .28); U.uWet.value = w;
    this.sun.color.copy(sc); this.sunI = L(4) * (1 - w * .84); this.ambI = L(5); this.exp = L(7) * 1.12;
    this.hemi.color.copy(this.u.top.value).lerp(this.u.hor.value, .5).lerp(C(0xffffff), .25); this.hemi.groundColor.set(0x6b6250).multiplyScalar(.35 + .65 * (1 - night));
    this.scene.fog.color.copy(this.u.hor.value).lerp(this.u.top.value, .18);
    this.baseFog = .00036 + w * .0011 + (night > .5 ? .0001 : 0);
    const key = Math.round(h * 4) + '|' + Math.round(w * 5);
    if (force || key !== this.key) { this.key = key; this.dirty = true; }
  }
  update(dt, cam, wire) {
    if (Math.abs(this.rain - this.rainT) > .002) { this.rain += (this.rainT - this.rain) * Math.min(1, dt * 1.4); this.apply(); } else if (this.rain !== this.rainT) { this.rain = this.rainT; this.apply(); }
    this.u.wire.value = wire; const k = 1 - wire;
    const wm = this.warm = (this.warm || 0) + ((this.warmTo || 0) - (this.warm || 0)) * Math.min(1, dt * 4); this.sun.intensity = this.sunI; this.hemi.intensity = this.ambI * (.72 + wm * .1); this.scene.environmentIntensity = this.ambI * (.8 - wm * .5);
    if (wm > .01) { this.hemi.color.lerp(C(0xffe0b4), wm * .85); this.hemi.groundColor.lerp(C(0xc9a074), wm * .6); } // bawah bumbung: cahaya hangat lampu dan lantai
    this.scene.fog.density = this.baseFog * (.12 + .88 * k) * (this.fogK || 1);
    this.r.toneMappingExposure = this.exp;
    const d = this.u.sunD.value; this.sun.target.position.copy(this.focus); this.sun.position.copy(this.focus).addScaledVector(d, 420);
    this.rainMesh.visible = this.rain > .03 && wire < .5 && !this.indoor; this.ru.op.value = this.rain * k; this.ru.cam.value.copy(cam.position); this.ru.col.value.copy(this.u.hor.value).multiplyScalar(1.3).addScalar(.12);
    if (this.dirty && wire < .98) { this.dirty = false; const w = this.u.wire.value; this.u.wire.value = 0; const rt = this.pm.fromScene(this.envScene, 0, .1, 10); this.u.wire.value = w; this.scene.environment = rt.texture; this.rt?.dispose(); this.rt = rt; }
  }
}
