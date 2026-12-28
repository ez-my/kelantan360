// Homestay dan tempahan. Setiap teks: [Bahasa Melayu, English].
//
// TETAPAN PLATFORM. Ubah di sini sahaja.
//   open: true untuk mula menerima tempahan sebenar. Selagi false, borang boleh dicuba tetapi tiada apa dihantar.
//   wa:   nombor WhatsApp platform, bermula 60, angka sahaja.
//   fee:  caj tempahan dalam ringgit bagi setiap tempahan.
//   co, lic: nama syarikat dan nombor lesen MOTAC, dipaparkan kepada tetamu jika diisi.
export const PLATFORM = { open: false, wa: '', fee: 10, co: '', lic: '' };
export const ready = (P = PLATFORM) => P.open === true && /^60\d{8,10}$/.test(P.wa);

const DIR = 'https://www.motac.gov.my/wp-content/uploads/2026/07/DIREKTORI-PROGRAM-PENGALAMAN-HOMESTAY-2026.pdf', REP = 'https://www.motac.gov.my/wp-content/uploads/2026/12/10.-Statistics-Report-as-of-October-2026.pdf';
export const INN_SRC = [['Direktori Program Pengalaman Homestay 2026, MOTAC', DIR], ['Laporan statistik homestay, Oktober 2026, MOTAC', REP]];

// fam: keluarga tuan rumah. ks: bilangan kampungstay. town1: kampung belum ada titik yang disahkan, jadi pin diletak di bandar daerah. ap: titik anggaran.
const I = (id, name, town, village, ll, fam, o = {}) => ({ id: 'homestay-' + id, inn: 1, k: 'inap', name: ['Homestay ' + name, name + ' Homestay'], short: [name, name], town, village, ll, fam, q: 'Homestay ' + name + ' ' + town + ' Kelantan', ...o });
export const INNS = [
  I('seterpa', 'Seterpa', 'Kota Bharu', 'Kampung Seterpa', [6.041419, 102.30273], 26, { web: ['visits1malaysia, 2011', 'https://visits1malaysia.blogspot.com/2011/07/homestay-seterpa-kelantan.html'], by: 'Koperasi Desa Lestari Kampung Seterpa Kota Bharu Kelantan', tip: ['Kampung yang paling dekat dengan bandar Kota Bharu dalam senarai ini, sesuai untuk tetamu yang mahu melawat muzium dan pasar.', 'The closest village on this list to Kota Bharu town, handy for guests who want the museums and markets.'] }),
  I('pantai-suri', 'Nelayan Pantai Suri', 'Tumpat', 'Kampung Pantai Suri', [6.211736, 102.22208], 19, { ap: 1, name: ['Homestay Nelayan Pantai Suri', 'Nelayan Pantai Suri Fishermen’s Homestay'], tip: ['Alamat dalam direktori ialah Kompleks Perikanan LKIM Geting di Pengkalan Kubor. Tanya di mana untuk bertemu dan sama ada perlu menaiki bot.', 'The directory lists its address as the LKIM Geting fisheries complex in Pengkalan Kubor. Ask where to meet and whether a boat ride is needed.'] }),
  I('kubang-telaga', 'Kampung Kubang Telaga', 'Bachok', 'Kampung Kubang Telaga Gunung', [5.943654, 102.36319], 21, { ap: 1, ks: 3, short: ['Kubang Telaga', 'Kubang Telaga'], tip: ['Kluster ini juga ada tiga kampungstay, iaitu rumah yang disewa berasingan daripada keluarga tuan rumah. Tanya jika rombongan mahu sebuah rumah sendiri.', 'This cluster also has three kampungstays, houses rented separately from the host family. Ask if your group wants a house to itself.'] }),
  I('kemunchup', 'Kemunchup', 'Machang', 'Kampung Kemunchup', [5.76411, 102.21422], 12, { town1: 1, tip: ['Gabungkan dengan Bukit Bakar dan Menara Condong di Machang.', 'Pair it with Bukit Bakar and the leaning minaret in Machang.'] }),
  I('jelawang', 'Kampung Jelawang', 'Kuala Krai', 'Kampung Jelawang, Dabong', [5.348022, 101.98221], 18, { ks: 1, short: ['Jelawang', 'Jelawang'], by: 'Koperasi Kg. Jelawang, Kuala Krai Berhad', tip: ['Pangkalan yang sesuai untuk Air Terjun Jelawang dan Gunung Stong. Jangan mendaki pada musim monsun, November hingga Februari.', 'A good base for Jelawang Waterfall and Gunung Stong. Do not hike in the monsoon, November to February.'] }),
  I('bukit-jering', 'Bukit Jering', 'Jeli', 'Kampung Bukit Jering, Kuala Balah', [5.478664, 101.90458], 13, { tip: ['Pin ini di Sekolah Kebangsaan Bukit Jering, iaitu alamat homestay dalam direktori.', 'The pin is at Bukit Jering primary school, the homestay’s address in the directory.'] }),
  I('renok-baru', 'Renok Baru', 'Gua Musang', 'RKT Renok Baru', [4.87927, 101.96523], 26, { town1: 1, tip: ['Antara kluster terbesar di Kelantan, jadi tanya di sini untuk rombongan besar.', 'One of the largest clusters in Kelantan, so ask here for a big group.'] }),
  I('batu-papan', 'Kampung Batu Papan', 'Gua Musang', 'Kampung Batu Papan', [4.87927, 101.96523], 6, { town1: 1, short: ['Batu Papan', 'Batu Papan'], tip: ['Kluster kecil dengan enam keluarga sahaja, jadi tanya awal pada musim cuti.', 'A small cluster of only six families, so ask early in the holidays.'] }),
];

// Gambar: hanya gambar sebenar homestay itu sendiri, dengan kebenaran pemilik atau lesen bebas. Jangan guna gambar contoh atau gambar rekaan.
// Tambah pada homestay: ph: [{ f: 'img/inn/seterpa1.jpg', n: ['Bilik tidur', 'Bedroom'], by: 'nama jurugambar' }]. Tanpa ph, app menulis "Tiada imej tersedia".
// web: laman luar yang ada gambar homestay itu. Kita pautkan sahaja, tidak menyalin.
export const imgSearch = (p) => 'https://www.google.com/search?udm=2&q=' + encodeURIComponent(p.q);

/** Tarikh keluar, YYYY MM DD dengan sempang seperti input tarikh */
export const outDate = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
/** Rujukan ringkas untuk mengira caj: K360, tarikh permintaan dan tiga huruf rawak */
export const makeRef = (today, rnd = Math.random) => `K360 ${today.slice(8)}${today.slice(5, 7)}${today.slice(2, 4)} ${Array.from({ length: 3 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(rnd() * 24)]).join('')}`;
/** Semak borang tempahan. Pulangkan senarai [medan, teks]. */
export function checkBook(b, today) {
  const e = [];
  if (!b.name?.trim()) e.push(['name', ['Isi nama anda', 'Enter your name']]);
  if (!/^\d{4}-\d\d-\d\d$/.test(b.date || '') || b.date < today) e.push(['date', ['Pilih tarikh masuk hari ini atau selepasnya', 'Pick a check in date from today onwards']]);
  else if (b.date > outDate(today, 550)) e.push(['date', ['Tarikh terlalu jauh. Pilih dalam masa 18 bulan', 'That date is too far off. Pick one within 18 months']]);
  if (!(Number.isInteger(b.nights) && b.nights >= 1 && b.nights <= 30)) e.push(['nights', ['Malam mesti antara 1 dan 30', 'Nights must be between 1 and 30']]);
  if (!(Number.isInteger(b.adults) && b.adults >= 1 && b.adults <= 100)) e.push(['adults', ['Dewasa mesti antara 1 dan 100', 'Adults must be between 1 and 100']]);
  if (!(Number.isInteger(b.kids) && b.kids >= 0 && b.kids <= 100)) e.push(['kids', ['Kanak kanak mesti antara 0 dan 100', 'Children must be between 0 and 100']]);
  return e;
}
export function checkHost(h) {
  const e = [];
  for (const [k, m] of [['hname', ['Isi nama homestay', 'Enter the homestay name']], ['village', ['Isi nama kampung', 'Enter the village']], ['name', ['Isi nama anda', 'Enter your name']]]) if (!h[k]?.trim()) e.push([k, m]);
  if (!(Number.isInteger(h.rooms) && h.rooms >= 1 && h.rooms <= 200)) e.push(['rooms', ['Bilik mesti antara 1 dan 200', 'Rooms must be between 1 and 200']]);
  if (!(h.price >= 10 && h.price <= 5000)) e.push(['price', ['Harga mesti antara RM10 dan RM5000', 'Price must be between RM10 and RM5000']]);
  return e;
}
export const waLink = (text, P = PLATFORM) => `https://wa.me/${P.wa}?text=${encodeURIComponent(text)}`;
