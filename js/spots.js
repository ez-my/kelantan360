// Rupa, sudut pandang dan susunan hidangan bagi setiap tempat makan. Ringan, tanpa three.js.
import { SPOTS, sells } from './food.js';

// jenis, warna papan tanda, jam, persekitaran (b bandar, k kampung, p pantai, s tepi sungai)
export const LOOK = {
  pasar: ['pasar', '#7a2e2a', 9, 'b'], cikgu: ['warung', '#4a2a16', 12, 'b'], capital: ['kopitiam', '#8f1d1d', 8.5, 'b'], lieniey: ['restoran', '#1f4f9c', 8, 'b'], lock: ['kopitiam', '#22543d', 7.8, 'b'], kita: ['kopitiam', '#7a4a1c', 8.5, 'b'], white: ['kopitiam', '#1d3557', 9, 'b'],
  padang: ['medan', '#a3401c', 10, 'b'], yati: ['restoran', '#b03a12', 13, 'b'], warisan: ['restoran', '#6a1b2d', 19.6, 'b'], nab: ['warung', '#1c6b57', 10, 'b'], pakmat: ['medan', '#0f5c73', 10, 's'], nik: ['restoran', '#b07a10', 11, 'b'], suri: ['gerai', '#7a2f7f', 16, 'b'], chedah: ['rumah', '#2f6b35', 8, 'k'], tongmo: ['gerai', '#a02a1c', 17.6, 'k'],
  weil: ['gerai', '#8a4a10', 10, 'k'], jah: ['gerai', '#b03a12', 16.5, 'k'], kelar: ['warung', '#1f6f8f', 9.5, 'k'], chik: ['warung', '#2f6b35', 8, 'k'], pah: ['pantai', '#1f5f7f', 12, 'p'], irama: ['pantai', '#0f6f6a', 17.4, 'p'], chesu: ['warung', '#7a2e2a', 10, 'k'], lekor: ['gerai', '#8a3a10', 16, 'k'],
  machang: ['gerai', '#a35a10', 11, 'b'], gading: ['warung', '#4a5a1c', 12.5, 'k'], belahat: ['rumah', '#8a4a10', 10, 'k'], kakyah: ['restoran', '#2a4a9c', 8, 'b'], peah: ['warung', '#2f5a2a', 9.5, 'k'], moknab: ['warung', '#7a2f5a', 8, 'k'], kakzah: ['restoran', '#1c6b57', 9, 'b'], muse: ['warung', '#5a3a1c', 8.5, 'k'],
};
const VN = { front: ['Depan kaunter', 'At the counter'], meja: ['Meja hidangan', 'At your table'], luas: ['Pandang keliling', 'Look around'] };
export const GEO = { // kaunter [x, z], meja [x, z], pandangan luas [x, y, z, lihat]
  warung: { c: [-.3, -.6], m: [2.9, 2.2], w: [-3.4, 1.62, 3.3, 1.6, 1.1, -1.2], drone: [25, 2.2, .5, .36] }, restoran: { c: [-.6, -2.2], m: [1.9, 1.2], w: [-2.5, 1.62, 3.4, 1.2, 1.2, -2], drone: [29, 3, .42, .34] }, kopitiam: { c: [-.6, -2.4], m: [1.9, 1.1], w: [2.6, 1.62, 3.8, -1.4, 1.2, -2], drone: [29, 3, -.42, .34] },
  medan: { c: [-1, -3], m: [2.4, 1.5], w: [-6, 1.65, 4.6, 3, 1.4, -2.4], drone: [36, 2.6, .55, .4] }, gerai: { c: [0, 0], m: [3.1, 1.7], w: [-3.6, 1.65, 4.2, 1.2, 1, 0], drone: [21, 1.8, .5, .34] }, pantai: { c: [0, 0], m: [-3.3, 2.6], w: [3.9, 1.65, 4.4, -2, 1.1, -3], drone: [27, 1.8, -.6, .36] },
  rumah: { c: [0, 1.6], m: [3.2, 3.2], w: [-4, 1.65, 6, 1.4, 1.4, .2], drone: [25, 2.4, .5, .34] }, pasar: { c: [0, 0], m: [-2.5, 2.4], w: [3.2, 1.65, 4, -3, 1.6, -4], drone: [38, 2, .35, .98] },
};
export const CH = .86, slots = (n) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * (n > 5 ? .6 : .74));
export const foodsAt = (id) => { const s = sells(id).map((f) => f.id); return s.slice(0, 7); };
/** Tempat makan sebagai "tempat" untuk enjin */
export function asPlace(id) {
  const x = SPOTS[id], [ty, , hour] = LOOK[id], g = GEO[ty], F = foodsAt(id), [cx, cz] = g.c, [mx, mz] = g.m, X = slots(F.length);
  return { id: 'makan-' + id, spot: id, kind: ty, name: [x.n, x.n], town: x.t, area: 'g:' + id, ll: x.ll, q: x.q, hour, min: 45, m: [0, 0, 0], drone: g.drone, roof: 1,
    views: [[VN.front, cx + .1, 1.52, cz + 1.5, cx, .93, cz + .05], [VN.meja, mx - .03, 1.3, mz + .8, mx, .77, mz - .02], [VN.luas, ...g.w]],
    pins: F.map((f, i) => [cx + X[i], CH + .34, cz + .08, sells(id).find((q) => q.id === f).n, f]) };
}
