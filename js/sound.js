// Bunyi latar: ikut tempat, waktu, hujan, dron dan arah pandangan. Semua gelung disintesis oleh tools/build_sound.py.
import { SPOTS } from './food.js';
import { LOOK } from './spots.js';

const LEN = { pasar: 24, kedai: 24, goreng: 14, ombak: 30, air: 16, kampung: 32, malam: 24, bandar: 28, hujan: 16, dron: 6 }, PAD = .25;
const PLACE = {
  'pasar-siti-khadijah': { pasar: 1 }, 'istana-jahar': { bandar: .4, kampung: .55 }, 'masjid-muhammadi': { bandar: .45, kampung: .45 }, 'gelanggang-seni': { bandar: .3, kampung: .7 }, 'tambatan-diraja': { bandar: .4, air: .16, kampung: .35 },
  'istana-batu': { bandar: .4, kampung: .55 }, 'bank-kerapu': { bandar: .6, kampung: .3 }, 'kampung-kraftangan': { bandar: .3, kampung: .5, kedai: .22 }, 'wat-photivihan': { kampung: .85 }, 'wat-machimmaram': { kampung: .85 }, 'wat-mai-suwankhiri': { kampung: .85 },
  'pantai-sri-tujuh': { ombak: 1, kampung: .2 }, 'masjid-beijing': { bandar: .4, kampung: .5 }, 'masjid-kampung-laut': { kampung: .85, air: .1 }, 'pantai-irama': { ombak: 1, kampung: .15 }, 'jeram-pasu': { air: 1, kampung: .4 },
  'jambatan-guillemard': { kampung: .7, air: .22 }, 'tangga-krai': { kampung: .55, air: .22, bandar: .2 }, 'air-terjun-jelawang': { air: .9, kampung: .45 }, 'gua-musang': { kampung: .85, bandar: .15 },
  'gunung-reng': { kampung: .75, air: .3 }, 'bukit-bakar': { air: .95, kampung: .45 }, 'menara-condong': { kampung: .8 }, lojing: { kampung: .8, bandar: .1 }, 'pulau-suri': { pasar: .55, air: .3, goreng: .25, kampung: .3 }, 'masjid-brunei': { kampung: .6, air: .3 }, 'tok-bali': { ombak: 1, kampung: .15 },
};
const KIND = { pasar: { pasar: .8, goreng: .2 }, warung: { kedai: .7, goreng: .3 }, restoran: { kedai: .8, goreng: .2 }, kopitiam: { kedai: .95, goreng: .1 }, medan: { kedai: .85, pasar: .25, goreng: .3 }, gerai: { kedai: .3, goreng: .5 }, pantai: { kedai: .25, goreng: .4 }, rumah: { goreng: .4, kedai: .12 } };
const ENV = { b: { bandar: .3 }, k: { kampung: .5 }, p: { ombak: .75 }, s: { kampung: .4, air: .12, bandar: .15 } };
const HOT = { celup: .7, lekor: .7, percik: .5, tongmo: .55, titab: .3, bekok: .4, kukus: .45, madu: 0 }; // hidangan yang digoreng atau dibakar
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** Kekuatan setiap gelung bagi satu keadaan. Fungsi tulen supaya mudah diuji. */
export function blend({ place, dish, mode, hour, rain, indoor, flying }) {
  const m = {}, add = (o, k = 1) => { for (const q in o) m[q] = (m[q] || 0) + o[q] * k; };
  if (dish) { add({ kedai: .3, goreng: HOT[dish] ?? 0 }); return m; }
  if (!place) { add({ kampung: .22 }); return m; }
  const x = place.spot && SPOTS[place.spot], min = hour * 60, up = mode === 'drone';
  const open = x ? !x.o || (min >= x.o[0] && min <= x.o[1]) || min + 1440 <= x.o[1] : place.o ? min >= place.o[0] && min <= place.o[1] : place.id !== 'pasar-siti-khadijah' || hour >= 7 && hour < 18.5; // orang ramai hanya ketika dibuka
  if (x) { add(KIND[place.kind], open ? 1 : .12); add(ENV[LOOK[place.spot][3]]); } else { add(PLACE[place.id] || { kampung: .7 }); if (!open && m.pasar) m.pasar *= .1; }
  const n = clamp(hour < 12 ? (6.9 - hour) / .7 : (hour - 18.9) / .7); if (n) { const k = m.kampung || 0; m.malam = Math.max(k, .25) * n * .8; m.kampung = k * (1 - n); if (m.bandar) m.bandar *= 1 - n * .55; }
  for (const q in m) m[q] *= up ? .3 : indoor && /ombak|bandar|kampung|malam/.test(q) ? .55 : 1;
  if (rain > .03) { m.hujan = rain * (up ? .5 : indoor ? .6 : .95); m.kampung = (m.kampung || 0) * (1 - rain * .7); }
  if (up) m.dron = flying ? .42 : .16;
  return m;
}

export class Sound {
  constructor(on) { this.on = on; this.L = {}; this.next = 0; const go = () => this.wake(); for (const e of ['click', 'touchend', 'keydown']) addEventListener(e, go, { capture: true, passive: true }); document.addEventListener('visibilitychange', () => this.power()); }
  /** Pelayar hanya membenarkan bunyi selepas sentuhan pertama */
  wake() {
    if (!this.on || this.dead) return;
    if (!this.c) { try { this.c = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.dead = true; return; } this.out = this.c.createGain(); this.out.gain.value = 0; const lim = this.c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 8; this.out.connect(lim).connect(this.c.destination); }
    if (this.c.state !== 'running' && !document.hidden) this.c.resume().catch(() => {}); this.out.gain.setTargetAtTime(1.5, this.c.currentTime, .5);
  }
  power() { if (!this.c) return; if (document.hidden || !this.on) this.c.suspend().catch(() => {}); else this.c.resume().catch(() => {}); }
  set(on) { this.on = on; if (on) return this.wake(); if (!this.c) return; this.out.gain.cancelScheduledValues(this.c.currentTime); this.out.gain.setTargetAtTime(0, this.c.currentTime, .06); setTimeout(() => { if (!this.on) this.power(); }, 350); }
  async start(k) {
    const l = this.L[k] = { v: 0, idle: 0, g: this.c.createGain(), p: this.c.createStereoPanner?.() }; l.g.gain.value = 0; (l.p ? l.g.connect(l.p) : l.g).connect(this.out);
    try {
      const r = await fetch(new URL(`../audio/${k}.mp3`, import.meta.url)); if (!r.ok) throw new Error(k); const b = await this.c.decodeAudioData(await r.arrayBuffer()); if (this.L[k] !== l) return;
      const s = l.s = this.c.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + LEN[k]; s.connect(l.g); s.start(0, PAD + Math.random() * (LEN[k] - 1)); l.g.gain.setTargetAtTime(l.v, this.c.currentTime, .7);
    } catch { l.bad = true; } // luar talian: aplikasi terus berjalan tanpa bunyi ini
  }
  /** Dipanggil setiap bingkai; kerja sebenar enam kali sesaat */
  tick(dt, s) {
    if (!this.c || !this.on || this.c.state !== 'running') return; this.next -= dt; if (this.next > 0) return; this.next = .16; const now = this.c.currentTime, m = blend(s);
    for (const k in m) if (m[k] > .004 && !this.L[k]) this.start(k);
    for (const k in this.L) {
      const l = this.L[k]; let v = m[k] || 0, pan = 0;
      if (k === 'goreng' && s.az != null) { pan = Math.sin(s.az) * .75; v *= (.72 + .28 * Math.cos(s.az)) / (1 + s.far * .1); } // kuali kekal di kaunter apabila anda berpusing
      if (l.bad) { if (!v) delete this.L[k]; continue; }
      if (Math.abs(v - l.v) > .003 || !v && l.v) { l.v = v; if (l.s) l.g.gain.setTargetAtTime(v, now, .7); } l.p?.pan.setTargetAtTime(pan, now, .12);
      if (k === 'dron' && l.s) l.s.playbackRate.setTargetAtTime(1 + Math.min(.3, s.speed / 1500), now, .4);
      l.idle = v ? 0 : l.idle + .16; if (l.idle > 8) { try { l.s?.stop(); } catch { /* belum mula */ } l.g.disconnect(); l.p?.disconnect(); delete this.L[k]; } // lepaskan memori
    }
  }
  /** Denting pinggan apabila hidangan dihidang */
  plate() {
    if (!this.on || this.c?.state !== 'running') return; const c = this.c, t = c.currentTime + .02;
    for (const [q, a, d] of [[1, .05, .5], [1.51, .026, .32], [2.32, .02, .22], [2.93, .011, .16]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 2350 * q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .002); g.gain.exponentialRampToValueAtTime(1e-4, t + d); o.connect(g).connect(this.out); o.start(t); o.stop(t + d + .05); }
  }
}
