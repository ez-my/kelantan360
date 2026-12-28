// Penyusun percutian: amaran waktu, susunan laluan terbaik dan jadual automatik. Fungsi tulen, tiada DOM.
import { PLACES, leg } from './places.js';
import { SPOTS } from './food.js';
import { MORE } from './more.js';
import { asPlace } from './spots.js';
import { fromStart, between } from './starts.js';
import { dayInfo, crowd, traffic, addDays } from './crowd.js';

const STALLS = Object.keys(SPOTS).map(asPlace), P = new Map([...PLACES, ...STALLS, ...MORE].map((p) => [p.id, p])), key = (id) => id.replace('makan-', '');
const SWIM = ['pantai-irama', 'pantai-sri-tujuh'], FLOOD = ['jambatan-guillemard', 'tangga-krai'];
export const PARK = 5; // minit untuk letak kereta dan berjalan

/** Amaran satu lawatan: [berat, BM, EN]. Berat 3 tutup, 2 masa tidak sesuai, 1 nota */
export function rules(p, at, date) {
  const w = [], d = new Date(date + 'T12:00:00Z'), day = d.getUTCDay(), mo = d.getUTCMonth(), mons = mo >= 10 || mo <= 1, say = (s, a, b) => w.push([s, a, b]), x = p.spot && SPOTS[p.spot], O = x?.o;
  if (O) { if (O[2]?.includes(day)) say(3, `Tutup pada hari ini. ${x.h[0]}.`, `Closed on this day. ${x.h[1]}.`); else if (at < O[0] || at + 30 > O[1]) say(3, `Di luar waktu buka. ${x.h[0]}.`, `Outside opening hours. ${x.h[1]}.`); } else if (x) say(1, 'Sahkan waktu buka dahulu.', 'Confirm opening hours first.');
  if (p.shut) { say(3, p.status[1][0], p.status[1][1]); return w; }
  if (!x && p.o) { const h = p.h || p.facts[0][1]; if (p.o[2]?.includes(day)) say(3, `Tutup pada hari ini. ${h[0]}.`, `Closed on this day. ${h[1]}.`); else if (at < p.o[0] || at + 30 > p.o[1]) say(3, `Di luar waktu buka. ${h[0]}.`, `Outside opening hours. ${h[1]}.`); }
  if (p.closedFri && day === 5) say(3, 'Tutup hari Jumaat.', 'Closed on Fridays.'); if (p.closedFri && (at < 510 || at > 975)) say(3, 'Di luar waktu buka 8.30 pagi hingga 4.45 petang.', 'Outside opening hours, 8.30 am to 4.45 pm.');
  if (p.show) { if (![1, 3, 6].includes(day)) say(2, 'Tiada persembahan hari ini. Hari persembahan ialah Isnin, Rabu dan Sabtu.', 'No show on this day. Shows are on Monday, Wednesday and Saturday.'); else if (at < 885 || at > 1020) say(2, 'Persembahan bermula 3.30 petang.', 'The show starts at 3.30 pm.'); if (mons) say(1, 'Mungkin tutup semasa monsun. Telefon dahulu.', 'May be closed in the monsoon. Call ahead.'); }
  if (p.mosque && day === 5 && at > 700 && at < 870) say(3, 'Waktu solat Jumaat. Ubah masa lawatan.', 'Friday prayers. Change the visit time.'); else if (p.mosque) for (const q of [[785, 825], [990, 1020], [1130, 1165], [1215, 1245]]) if (at >= q[0] && at < q[1]) { say(2, 'Hampir waktu solat. Tetamu mungkin perlu menunggu.', 'Close to a prayer time. Guests may need to wait.'); break; }
  if (p.id === 'pasar-siti-khadijah' && (at < 420 || at > 1005)) say(3, 'Pasar biasanya buka 7.00 pagi hingga 5.30 petang.', 'The market usually opens 7.00 am to 5.30 pm.');
  if (p.id === 'kampung-kraftangan') { if (day === 5) say(3, 'Biasanya tutup hari Jumaat.', 'Usually closed on Fridays.'); else if (at < 480 || at > (day === 4 ? 900 : 990)) say(3, day === 4 ? 'Khamis biasanya tutup 3.30 petang.' : 'Biasanya buka 8 pagi hingga 5 petang.', day === 4 ? 'Usually closes 3.30 pm on Thursdays.' : 'Usually open 8 am to 5 pm.'); else if (at >= 765 && at < 840) say(2, 'Rehat tengah hari 1 hingga 2 petang.', 'Midday break from 1 to 2 pm.'); }
  const sea = p.sea || SWIM.includes(p.id);
  if (sea && (mons || mo === 2)) say(1, 'Musim monsun. Jangan mandi laut.', 'Monsoon season. No swimming.'); if (p.id === 'air-terjun-jelawang' && mons) say(1, 'Jangan mendaki waktu monsun.', 'Do not hike in the monsoon.');
  if (p.id === 'jeram-pasu' && mons) say(1, 'Musim monsun. Risiko kepala air, jangan mandi.', 'Monsoon season. Flash surge risk, no bathing.'); if (p.wet && mons) say(1, p.dock ? 'Musim monsun. Bot mungkin tidak bergerak, telefon jeti dahulu.' : 'Musim monsun. Risiko kepala air dan laluan licin.', p.dock ? 'Monsoon season. Boats may not run, call the jetty first.' : 'Monsoon season. Flash surges and slippery paths are a risk.'); if (FLOOD.includes(p.id) && mons) say(1, 'Musim monsun. Semak amaran banjir Sungai Kelantan.', 'Monsoon season. Check Kelantan River flood warnings.');
  if (!p.spot && !p.mosque && !sea && !(p.o?.[1] > 1200) && p.id !== 'tambatan-diraja' && at + p.min > 1140) say(2, 'Hari sudah gelap sebelum lawatan tamat.', 'It will be dark before the visit ends.');
  return w;
}

const jam = (l, p, date, at, D) => Math.round(l.min * (1 + (traffic(p, date, at, 0, D).k - 1) * Math.min(1, 25 / Math.max(25, l.min)))); // sesak hanya di bahagian bandar
/** Susun masa satu hari. o: { from, to, date, start } dengan from dan to kunci titik mula, hotel sendiri { ll }, atau null */
export function timeline(ids, o, D = dayInfo(o.date)) {
  let c = o.start, km = 0, drive = 0; const S = ids.map((id, i) => {
    const p = P.get(id), l0 = i ? leg(key(ids[i - 1]), key(id)) : o.from ? fromStart(o.from, key(id)) : null; let l = null; if (l0) { const m = jam(l0, p, o.date, c, D); l = { km: l0.km, min: m, free: l0.min, est: l0.est }; c += m + PARK; km += l.km; drive += m; }
    const at = c; c += p.min; return { p, l, at, w: rules(p, at, o.date), c: crowd(p, o.date, at + p.min / 2, 0, D), tr: traffic(p, o.date, at, 0, D) };
  });
  let back = null; if (o.to && ids.length) { const p = P.get(ids.at(-1)), l0 = fromStart(o.to, key(ids.at(-1))), m = jam(l0, p, o.date, c, D); back = { km: l0.km, min: m, free: l0.min, est: l0.est }; c += m; km += l0.km; drive += m; }
  return { S, back, end: c, km, drive };
}
const meal = (at) => at >= 690 && at <= 840 ? 0 : at >= 420 && at <= 600 ? 4 : at >= 1110 ? 6 : 14;
// Kos satu susunan: masa memandu, amaran, kesesakan, waktu makan dan jarak antara dua waktu makan
function cost(ids, o, D) { const t = timeline(ids, o, D); let v = t.drive; for (const s of t.S) { for (const w of s.w) v += [0, 0, 28, 150][w[0]]; if (s.c.lv === 3) v += 9; else if (s.c.lv === 2) v += 3; if (s.p.spot) v += meal(s.at); if (s.p.id.startsWith('pantai')) v += Math.abs(s.at - 1040) / 40; } t.S.filter((s) => s.p.spot).forEach((s, i, a) => { if (i && s.at - a[i - 1].at < 150) v += 60; }); return v + Math.max(0, t.end - 1230) * .5; }

/** Susunan terbaik: cuba semua susunan jika sedikit, jika tidak carian setempat dari beberapa titik mula */
export function optimise(ids, o) {
  const D = dayInfo(o.date), n = ids.length; if (n < 2) return [...ids]; let best = [...ids], bv = cost(best, o, D);
  if (n <= 6) { const go = (a, r) => { if (!r.length) { const v = cost(a, o, D); if (v < bv - .01) { bv = v; best = a; } return; } r.forEach((x, i) => go([...a, x], [...r.slice(0, i), ...r.slice(i + 1)])); }; go([], ids); return best; }
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < 10; k++) {
    let a = [...ids]; if (k) a = a.map((x) => [rnd(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]); let v = cost(a, o, D), up = true;
    while (up) { up = false; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (i === j) continue; const b = [...a], [x] = b.splice(i, 1); b.splice(j, 0, x); let q = cost(b, o, D); if (q < v - .01) { a = b; v = q; up = true; continue; } if (j > i + 1) { const r = [...a.slice(0, i), ...a.slice(i, j + 1).reverse(), ...a.slice(j + 1)]; q = cost(r, o, D); if (q < v - .01) { a = r; v = q; up = true; } } } }
    if (v < bv - .01) { bv = v; best = a; }
  }
  return best;
}

export const LIKES = [['budaya', ['Budaya dan sejarah', 'Culture and history']], ['kuil', ['Kuil dan masjid', 'Temples and mosques']], ['alam', ['Pantai dan alam', 'Beaches and nature']], ['makan', ['Makanan', 'Food']]];
const VALUE = { // [nilai, minat]
  'pasar-siti-khadijah': [100, 'budaya', 'makan'], 'istana-jahar': [74, 'budaya'], 'masjid-muhammadi': [44, 'kuil', 'budaya'], 'gelanggang-seni': [40, 'budaya'], 'tambatan-diraja': [46, 'alam', 'budaya'], 'istana-batu': [44, 'budaya'], 'bank-kerapu': [46, 'budaya'], 'kampung-kraftangan': [62, 'budaya'],
  'wat-photivihan': [84, 'kuil'], 'wat-machimmaram': [72, 'kuil'], 'wat-mai-suwankhiri': [48, 'kuil'], 'pantai-sri-tujuh': [48, 'alam'], 'masjid-beijing': [70, 'kuil'], 'masjid-kampung-laut': [70, 'kuil', 'budaya'], 'pantai-irama': [66, 'alam'], 'jeram-pasu': [62, 'alam'], 'jambatan-guillemard': [46, 'budaya'], 'tangga-krai': [30, 'budaya'], 'air-terjun-jelawang': [80, 'alam'], 'gua-musang': [58, 'alam', 'budaya'],
  'gunung-reng': [52, 'alam', 'budaya'], 'bukit-bakar': [50, 'alam'], 'menara-condong': [46, 'kuil', 'budaya'], lojing: [70, 'alam'], 'pulau-suri': [68, 'makan', 'budaya'], 'masjid-brunei': [60, 'kuil'], 'tok-bali': [50, 'alam'],
};
const RISK = { 'jeram-pasu': 200, 'air-terjun-jelawang': 200, 'pantai-irama': 26, 'pantai-sri-tujuh': 26, 'tangga-krai': 30, 'jambatan-guillemard': 24, 'tambatan-diraja': 12, 'gua-musang': 40, 'bukit-bakar': 200, 'gunung-reng': 40, lojing: 40, 'pulau-suri': 45, 'tok-bali': 26 }; // potongan nilai waktu monsun

/** Titik mula dan akhir hari ke i. trip: { mode, station, stay, days, date, start, back } */
export function ends(trip, i) { const rail = trip.mode === 'ecrl', last = i === trip.days - 1; return { from: rail && !i ? trip.station : trip.stay, to: rail && last ? trip.station : trip.back === false ? null : trip.stay, date: addDays(trip.date, i), start: trip.starts?.[i] ?? (i ? 510 : trip.start) }; }

/** Bina jadual lengkap: tempat paling bernilai yang muat, kemudian makan tengah hari yang buka dan dekat */
export function build(trip, likes = []) {
  const used = new Set(), out = [];
  for (let i = 0; i < trip.days; i++) {
    const o = ends(trip, i), D = dayInfo(o.date), end = i === trip.days - 1 && trip.mode === 'ecrl' ? 1080 : 1110, ok = (ids) => { const t = timeline(ids, o, D); return t.end <= end && t.S.every((s) => s.w.every((w) => w[0] < 3) && (s.p.id !== lunch || s.at >= 675 && s.at <= 850)); }; let ids = [], lunch = null;
    const val = (id) => { const [v, ...k] = VALUE[id]; let q = v; if (likes.length) q *= k.some((x) => likes.includes(x)) ? 1.35 : .5; if (D.mons) q -= RISK[id] || 0; return q; }, best = (list, a, f, win) => { let b = null, bs = 0; const t0 = timeline(a, o, D); for (const id of list) { if (used.has(id) || a.includes(id)) continue; let c = null, cv = 1e9; for (let j = 0; j <= a.length; j++) { const x = [...a.slice(0, j), id, ...a.slice(j)]; if (!ok(x)) continue; if (win) { const h = timeline(x, o, D).S.find((q) => q.p.id === id).at; if (h < win[0] || h > win[1]) continue; } const v = cost(x, o, D); if (v < cv) { cv = v; c = x; } } if (!c) continue; const s = f(id, timeline(c, o, D).drive - t0.drive, cv, c); if (s > bs) { bs = s; b = c; } } return b; };
    const span = end - o.start, max = Math.min(likes.includes('makan') ? 5 : 6, Math.max(1, Math.round(span / 95)));
    const EAT = STALLS.filter((s) => s.spot !== 'pasar').map((s) => s.id), eat = (a, win, far) => best(EAT, a, (id, dr, v, c) => { if (dr > far) return 0; const s = timeline(c, o, D).S.find((q) => q.p.id === id); return 100 - dr * 1.5 - s.c.lv * 3 - (s.w.length ? 25 : 0) + (SPOTS[s.p.spot].o ? 12 : 0); }, win);
    if (likes.includes('makan') && o.start <= 570) ids = eat([], [420, 600], 25) || [];
    for (let k = 0; k < max; k++) { // tambah satu demi satu selagi muat dan berbaloi
      if (!lunch && k >= 1 && o.start < 780) { const m = eat(ids, [690, 835], k < 5 ? 12 : 45); if (m) { lunch = m.find((x) => !ids.includes(x)); ids = m; } }
      const all = PLACES.map((p) => p.id), n = best(all, ids, (id, dr, v, c) => val(id) - dr * (o.to ? .62 : .8) - P.get(id).min * .12 - 45 * timeline(c, o, D).S.find((q) => q.p.id === id).w.filter((w) => w[0] > 1).length) || (!k || timeline(ids, o, D).end < 870) && best(all.filter((id) => !D.mons || !(RISK[id] > 100)), ids, (id, dr) => (k ? 420 : 9000) - dr * 5 + VALUE[id][0] / 2); if (!n) break; ids = optimise(n, o); if (!ok(ids)) ids = n;
    }
    if (lunch || o.start < 780) { const m = eat(ids.filter((x) => x !== lunch), [690, 835], 60); if (m) { ids = m; } } // pilih semula makan tengah hari yang paling dekat dengan laluan akhir
    if (likes.includes('makan')) ids = eat(ids, [900, 1110], 20) || ids;
    ids.forEach((id) => used.add(id)); out.push(ids);
  }
  return out;
}
