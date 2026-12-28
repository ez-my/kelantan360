// Jangkaan orang ramai dan trafik. Model, bukan kiraan langsung: cuti, hari, jam, musim dan cuaca.
// Penentukuran: laporan akhbar menyebut pasar utama di Pantai Timur menerima kira kira 800 hingga 1,000 pengunjung pada hari biasa,
// 3,000 hingga 4,000 pada cuti sekolah dan sehingga 5,000 pada cuti umum. Pekali di bawah mengikut nisbah itu.
import { SPOTS } from './food.js';
import { LOOK } from './spots.js';

const d8 = (s) => s.replaceAll('-', '') | 0;
// Cuti umum yang diraikan di Kelantan. t = tertakluk pada anak bulan atau pengumuman
export const HOL = {
  '2027-02-06': [['Tahun Baharu Cina', 'Chinese New Year']], '2027-02-07': [['Tahun Baharu Cina', 'Chinese New Year']], '2027-02-24': [['Nuzul Al Quran', 'Nuzul Al Quran'], 't'],
  '2027-03-10': [['Hari Raya Aidilfitri', 'Hari Raya Aidilfitri'], 't'], '2027-03-11': [['Hari Raya Aidilfitri', 'Hari Raya Aidilfitri'], 't'], '2027-05-01': [['Hari Pekerja', 'Labour Day']],
  '2027-05-16': [['Hari Arafah', 'Arafah Day'], 't'], '2027-05-17': [['Hari Raya Korban', 'Hari Raya Haji'], 't'], '2027-05-18': [['Hari Raya Korban', 'Hari Raya Haji'], 't'], '2027-05-20': [['Hari Wesak', 'Wesak Day']],
  '2027-06-06': [['Awal Muharam', 'Awal Muharram'], 't'], '2027-06-07': [['Hari Keputeraan Agong', "King's Birthday"]], '2027-08-15': [['Maulidur Rasul', "Prophet Muhammad's Birthday"], 't'], '2027-08-31': [['Hari Kebangsaan', 'National Day']],
  '2027-09-16': [['Hari Malaysia', 'Malaysia Day']], '2027-09-29': [['Hari Keputeraan Sultan Kelantan', "Sultan of Kelantan's Birthday"]], '2027-09-30': [['Hari Keputeraan Sultan Kelantan', "Sultan of Kelantan's Birthday"]],
  '2027-10-28': [['Deepavali', 'Deepavali']], '2027-12-25': [['Hari Krismas', 'Christmas Day']],
};
// Cuti sekolah KPM. a = Kelantan, Kedah, Terengganu. b = negeri lain
const SCHOOL = [['2026-12-04', '2026-12-31', 'a'], ['2026-12-05', '2026-12-31', 'b'], ['2027-02-06', '2027-02-11', 'a'], ['2027-02-05', '2027-02-12', 'b'], ['2027-03-05', '2027-03-14', 'a'], ['2027-03-06', '2027-03-14', 'b'], ['2027-05-16', '2027-05-20', 'a'], ['2027-05-17', '2027-05-21', 'b'], ['2027-05-21', '2027-06-05', 'a'], ['2027-05-22', '2027-06-06', 'b'], ['2027-08-27', '2027-09-04', 'a'], ['2027-08-28', '2027-09-05', 'b'], ['2027-10-27', '2027-10-28', 'a'], ['2027-10-27', '2027-10-29', 'b'], ['2027-12-03', '2027-12-31', 'a'], ['2027-12-04', '2027-12-31', 'b']];
const RUSH = [['2027-02-04', '2027-02-08', ['Tahun Baharu Cina', 'Chinese New Year']], ['2027-03-06', '2027-03-15', ['Hari Raya Aidilfitri', 'Hari Raya Aidilfitri']], ['2027-05-14', '2027-05-20', ['Hari Raya Korban', 'Hari Raya Haji']]]; // musim balik kampung
const FAST = ['2027-02-08', '2027-03-09'];
export const COVER = ['2026-12-04', '2027-12-31']; // tarikh yang ada data cuti
const inr = (d, a, b) => { const x = d8(d); return x >= d8(a) && x <= d8(b); };
export const addDays = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);

/** Semua yang istimewa tentang satu hari */
export function dayInfo(date) {
  const w = new Date(date + 'T12:00:00Z').getUTCDay(), mo = +date.slice(5, 7), hol = HOL[date], sch = SCHOOL.filter((s) => inr(date, s[0], s[1])).map((s) => s[2]), rush = RUSH.find((r) => inr(date, r[0], r[1])), fast = inr(date, ...FAST), mons = mo >= 11 || mo <= 2, wk = w === 5 || w === 6, eve = HOL[addDays(date, 1)], known = inr(date, ...COVER);
  const why = []; if (hol) why.push([`Cuti umum: ${hol[0][0]}${hol[1] ? ' (tarikh boleh berubah)' : ''}`, `Public holiday: ${hol[0][1]}${hol[1] ? ' (date may change)' : ''}`]); else if (eve && !rush) why.push([`Esok cuti umum: ${eve[0][0]}`, `Tomorrow is a public holiday: ${eve[0][1]}`]);
  if (rush) why.push([`Musim balik kampung ${rush[2][0]}. Jalan ke Kelantan melalui Gua Musang biasanya sesak.`, `Homecoming period for ${rush[2][1]}. Roads into Kelantan through Gua Musang are usually jammed.`]);
  if (hol && /Aidilfitri|Korban/.test(hol[0][0])) why.push(['Muzium dan banyak gerai mungkin tutup pada hari raya. Sahkan dahulu.', 'Museums and many stalls may close for Raya. Confirm first.']);
  if (sch.length) why.push(sch.length > 1 ? ['Cuti sekolah di semua negeri', 'School holidays in every state'] : sch[0] === 'a' ? ['Cuti sekolah di Kelantan', 'School holidays in Kelantan'] : ['Cuti sekolah di negeri lain', 'School holidays in other states']);
  if (date.endsWith('-01-01')) why.push(['Tahun Baharu cuti di kebanyakan negeri lain, bukan di Kelantan', "New Year's Day is a holiday in most other states, not in Kelantan"]);
  if (wk) why.push(['Hujung minggu Kelantan, Jumaat dan Sabtu', 'Kelantan weekend, Friday and Saturday']); else if (w === 0) why.push(['Ahad ialah hari bekerja di Kelantan', 'Sunday is a working day in Kelantan']);
  if (fast) why.push(['Bulan Ramadan. Kebanyakan gerai makan tutup pada siang hari dan pasar sesak menjelang petang.', 'Ramadan. Most food stalls close in the day and markets fill up in late afternoon.']);
  if (inr(date, '2026-12-12', '2027-03-31')) why.push(['ECRL baru beroperasi sejak 12 Disember 2026, jadi pelawat mungkin lebih ramai daripada biasa', 'The ECRL only opened on 12 December 2026, so there may be more visitors than usual']);
  if (mons) why.push(['Musim monsun. Semak amaran banjir sebelum bergerak.', 'Monsoon season. Check flood warnings before setting off.']); if (!known) why.push(['Tarikh ini belum ada data cuti, jadi jangkaan kurang tepat', 'No holiday data for this date yet, so the forecast is less accurate']);
  return { date, w, wk, hol, sch, rush, fast, mons, why, known };
}

// Keluk jam 0 hingga 23, 1 = waktu puncak
const peak = (...p) => Array.from({ length: 24 }, (_, h) => Math.min(1, p.reduce((s, [c, wd, a = 1]) => s + a * Math.exp(-(((h + .5 - c) / wd) ** 2)), 0)));
const CURVE = { pasar: peak([9.8, 2], [15, 2.2, .55]), muzium: peak([11, 1.6], [15, 1.4, .85]), masjid: peak([13.3, .8], [16.6, .8, .6], [19.5, .9, .8], [10.5, 2, .3]), kuil: peak([10.5, 2], [15.5, 2, .8]), pantai: peak([17.6, 1.5], [8, 1.5, .4], [11, 2.5, .25]), air: peak([12.5, 2.6]), tebing: peak([18, 1.8], [21, 1.6, .7], [9, 2, .25]), kraf: peak([10.8, 1.8], [15, 1.6, .75]), stesen: peak([10, 2.5, .7], [16.5, 2]), pagi: peak([8.6, 1.4], [12.8, 1.2, .6]), tengah: peak([13, 1.3], [10, 1.6, .45], [19.5, 1.5, .35]), petang: peak([17, 1.7], [12.8, 1.3, .3]), malam: peak([20.3, 1.7], [13, 1.2, .3]) };
// [keluk, anggaran orang serentak pada puncak hari biasa, kepekaan cuti, kepekaan hujan]
const BASE = {
  'pasar-siti-khadijah': ['pasar', 180, 1, .1], 'istana-jahar': ['muzium', 25, .8, .1], 'masjid-muhammadi': ['masjid', 150, .3, .1], 'gelanggang-seni': ['stesen', 20, .7, .6], 'tambatan-diraja': ['tebing', 50, .8, .8], 'istana-batu': ['muzium', 20, .8, .1], 'bank-kerapu': ['muzium', 20, .8, .1], 'kampung-kraftangan': ['kraf', 35, .9, .1],
  'wat-photivihan': ['kuil', 40, .8, .5], 'wat-machimmaram': ['kuil', 35, .8, .5], 'wat-mai-suwankhiri': ['kuil', 15, .8, .5], 'pantai-sri-tujuh': ['pantai', 70, .9, .85], 'masjid-beijing': ['masjid', 120, .6, .2], 'masjid-kampung-laut': ['masjid', 60, .7, .2], 'pantai-irama': ['pantai', 150, .9, .85], 'jeram-pasu': ['air', 80, .9, .9],
  'jambatan-guillemard': ['stesen', 10, .6, .8], 'tangga-krai': ['tebing', 12, .5, .8], 'air-terjun-jelawang': ['air', 40, .9, .9], 'gua-musang': ['stesen', 12, .7, .8],
  'gunung-reng': ['petang', 25, .8, .7], 'bukit-bakar': ['air', 60, .9, .9], 'menara-condong': ['kuil', 12, .7, .3], lojing: ['tengah', 60, 1, .6], 'pulau-suri': ['pagi', 120, .9, .8], 'masjid-brunei': ['masjid', 40, .7, .2], 'tok-bali': ['pantai', 60, .9, .85],
};
const SEAT = { pasar: 60, warung: 40, restoran: 55, kopitiam: 60, medan: 110, gerai: 15, pantai: 30, rumah: 10 };
const stallCurve = (x, kind) => { const o = x.o; if (kind === 'pasar') return 'pasar'; if (!o) return kind === 'pantai' || kind === 'gerai' ? 'petang' : 'tengah'; return o[0] >= 900 ? 'malam' : o[0] >= 720 ? 'petang' : o[1] <= 840 ? 'pagi' : 'tengah'; };
export const LEVELS = [['Lengang', 'Quiet'], ['Biasa', 'Normal'], ['Ramai', 'Busy'], ['Sangat ramai', 'Very busy']], ROADS = [['Lancar', 'Clear'], ['Sederhana', 'Moderate'], ['Perlahan', 'Slow'], ['Sesak', 'Jammed']];
const nice = (x) => x < 10 ? Math.max(0, Math.round(x)) : x < 100 ? Math.round(x / 5) * 5 : x < 1000 ? Math.round(x / 50) * 50 : Math.round(x / 100) * 100;

/** Orang ramai di satu tempat. min = minit dalam hari, wet = 0 hingga 1 */
export function crowd(p, date, min, wet = 0, D = dayInfo(date)) {
  const s = p.spot && SPOTS[p.spot], b = s ? [stallCurve(s, p.kind), SEAT[p.kind], .7, p.kind === 'pantai' || p.kind === 'gerai' ? .5 : .15] : p.c || BASE[p.id] || ['kuil', 25, .7, .4], c = CURVE[b[0]], h = Math.min(23.99, Math.max(0, min / 60)) - .5, i = Math.max(0, Math.floor(h)), u = Math.min(1, Math.max(0, h - i));
  let k = c[i] * (1 - u) + c[Math.min(23, i + 1)] * u, f = 1; const out = D.mons && (['pantai', 'air'].includes(b[0]) || !!p.card && !!p.wet);
  if (D.hol) f = Math.max(f, 4.6); if (D.rush) f = Math.max(f, 4.2); if (D.sch.length) f = Math.max(f, D.sch.length > 1 ? 3.4 : 2.4); if (D.wk) f = f > 1 ? f * 1.15 : 1.8; if (D.date.endsWith('-01-01') || D.date.endsWith('-12-31')) f = Math.max(f, 3);
  if (D.fast) { if (s) { k *= min < 960 ? .08 : 1.2; } else if (b[0] === 'pasar') { f = Math.max(f, 2.5); k = Math.max(k * .7, Math.exp(-(((min / 60 - 16.5) / 1.8) ** 2))); } else f *= .7; }
  f = 1 + (f - 1) * b[2]; f *= 1 - wet * b[3]; if (out) f *= .3;
  if (b[0] === 'masjid' && D.w === 5 && min >= 735 && min <= 870) { k = 1; f = Math.max(f, 5); }
  if (p.id === 'gelanggang-seni' && [1, 3, 6].includes(D.w) && !D.mons && min >= 900 && min <= 1050) { k = 1; f *= 4; }
  const o = s?.o || p.o; let shut = false; if (p.shut) shut = true; else if (o) shut = o[2]?.includes(D.w) || !(min >= o[0] && min <= o[1] || min + 1440 <= o[1]); else if (p.closedFri) shut = D.w === 5 || min < 510 || min > 1005; else if (p.id === 'pasar-siti-khadijah') shut = min < 420 || min > 1110; else if (p.id === 'kampung-kraftangan') shut = D.w === 5 || min < 480 || min > 1020; else if (!['masjid', 'tebing', 'pantai'].includes(b[0])) shut = min < 420 || min > 1140;
  const r = shut ? 0 : k * f, n = r * b[1]; return { r, shut, lv: r < .4 ? 0 : r < 1.15 ? 1 : r < 2.6 ? 2 : 3, lo: nice(n * .6), hi: Math.max(5, nice(n * 1.5)), mons: out };
}
/** Trafik di sekitar tempat, 0 hingga 3, dan pekali masa memandu */
export function traffic(p, date, min, wet = 0, D = dayInfo(date)) {
  const h = min / 60, g = (c, w, a) => a * Math.exp(-(((h - c) / w) ** 2)), kb = p.town === 'Kota Bharu', high = /Gua Musang|Kuala Krai|Machang|Tanah Merah|Pasir Puteh|Jeli|Lojing/.test(p.town);
  let v = D.wk || D.hol ? g(11.5, 2, .8) + g(17.5, 2.2, 1) : g(7.6, .8, D.sch.includes('a') ? .7 : 1.15) + g(13, .9, .75) + g(17.6, 1.1, 1.25) + .15; v *= kb ? 1.45 : high ? .75 : .65;
  if (D.w === 5 && h > 11.8 && h < 14.6) v += kb ? .9 : .5; if (D.sch.length) v *= 1.25; if (D.hol && !D.rush) v *= 1.2; if (D.rush) v = v * 1.35 + (high ? 1.1 : .5) * (h > 8 && h < 23 ? 1 : .3); if (D.fast && h > 16 && h < 19) v += .7; v += wet * .35 * (h > 6 && h < 22 ? 1 : 0);
  if (p.id === 'pasar-siti-khadijah' || p.spot === 'pasar') v += g(10, 1.6, .5); const lv = v < .55 ? 0 : v < 1.15 ? 1 : v < 1.9 ? 2 : 3; return { v, lv, k: [1, 1.15, 1.35, 1.7][lv] };
}
/** Jam terbaik: paling lengang ketika buka, antara 7 pagi dan 7 malam */
export function bestHour(p, date, wet = 0, D = dayInfo(date), from = 0) {
  let b = null; for (let m = Math.max(420, from); m <= 1140; m += 30) { const c = crowd(p, date, m, wet, D), e = crowd(p, date, Math.min(1440, m + Math.min(60, p.min)), wet, D); if (c.shut || e.shut) continue; const v = Math.max(c.r, e.r) + traffic(p, date, m, wet, D).v * .25 + (m < 480 ? .25 : 0) + (p.id === 'pasar-siti-khadijah' && m > 660 ? 1.4 : 0); if (!b || v < b.v - .02) b = { v, m }; } return b?.m ?? null;
}
export const EVENTS = [
  [['Persembahan budaya di Gelanggang Seni, Isnin, Rabu dan Sabtu jam 3.30 petang. Mungkin berhenti waktu monsun.', 'Cultural show at Gelanggang Seni, Monday, Wednesday and Saturday at 3.30 pm. May stop in the monsoon.']],
  [['Pasar malam sekitar Pasar Siti Khadijah, malam Jumaat dan Sabtu menurut satu laman tempatan.', 'Night market around Siti Khadijah Market on Friday and Saturday nights, according to a local site.'], 'https://www.kelateh.com/ms/acara/'],
  [['Pesta Wau Antarabangsa, biasanya Mei atau Jun di Pantai Irama. Tarikh 2027 belum ditemui.', 'International Kite Festival, usually May or June at Pantai Irama. No 2027 date found yet.'], 'https://www.kelateh.com/ms/acara/'],
];
export const CROWD_SRC = [['Kalendar KPM 2027', 'https://ecentral.my/wp-content/uploads/2026/10/Kalendar-Akademik-Tahun-2027.pdf'], ['Cuti umum Kelantan', 'https://www.officeholidays.com/countries/malaysia/kelantan/2027'], ['Bilangan pengunjung Pasar Payang (Sinar Harian)', 'https://www.sinarharian.com.my/article/247725/edisi/terengganu/pasar-payang-meriah-dengan-pengunjung']];
