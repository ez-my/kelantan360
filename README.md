# Kelantan 360

Laman langsung: https://ez-my.github.io/kelantan360/

Web app 3D untuk pemandu pelancong yang membawa tetamu ke Kelantan. Pilih tempat pada peta, terbang masuk dengan dron, kemudian berdiri di dalamnya dan pandang 360 darjah.

## Apa yang ada

* **Peta ikut daerah**: Kelantan dipecahkan kepada 11 kepingan 3D, iaitu 10 jajahan dan Lojing. Luncur senarai di bawah peta ke kiri dan kanan, tekan cip daerah, atau tekan kepingan pada peta untuk zum masuk dan melihat hanya tempat serta tempat makan di situ.
* Dua puluh tujuh tempat dalam 3D. Kota Bharu: Pasar Besar Siti Khadijah, Istana Jahar, Masjid Muhammadi, Gelanggang Seni, Tambatan Diraja, Istana Batu, Bank Kerapu, Kampung Kraftangan. Luar bandar: Wat Photivihan, Wat Machimmaram, Wat Mai Suwankhiri, Pantai Sri Tujuh, Masjid Beijing, Masjid Kampung Laut, Pantai Irama, Jeram Pasu, Jambatan Guillemard, Tangga Krai, Air Terjun Jelawang, Gua Musang, Gunung Reng, Bukit Bakar, Menara Condong Pulai Chondong, Tanah Tinggi Lojing, Pasar Terapung Pulau Suri, Masjid Brunei Darussalam dan Tok Bali.
* **Kad panduan**: 49 lagi tempat menarik di semua daerah tanpa 3D, seperti muzium, pantai, kuil, air terjun, taman air, pasar pagi, kolam air panas dan gua. Setiap kad ada status, waktu, bayaran, tip, jangkaan orang ramai dan sumber, serta boleh dimasukkan ke dalam jadual. Tempat yang ditutup turut disenaraikan supaya pemandu tidak tersilap bawa tetamu.
* Mod **Dron** dan **Berdiri 360**, tiga titik berdiri bagi setiap tempat, dengan nota yang boleh ditekan.
* Masa dalam sehari, hujan monsun, dan pilihan ikut waktu serta cuaca Kelantan sekarang (Open Meteo).
* Bunyi latar yang ikut tempat, waktu, hujan dan dron: pasar, kedai makan, kuali, ombak, air terjun, burung, cengkerik dan jalan raya. Bermula selepas sentuhan pertama, dan boleh dimatikan dengan butang bunyi.
* Panduan: status semasa, waktu, bayaran, adab, tip, foto sebenar, arah Google Maps dan Waze.
* **Makan** pada peta 3D yang sama: 26 hidangan dan kuih sebagai model 3D yang boleh dipusing, serta 32 tempat makan. Terbang ke gerai, berdiri 360 di depan kaunter, kemudian tekan hidangan untuk melihatnya dari dekat. Ada waktu, kandungan lazim dan arah Google Maps, dan gerai boleh dimasukkan ke dalam jadual.
* Pautan ke Google Street View, dan ruang untuk foto 360 sebenar bagi setiap tempat. Lihat [Tambah foto 360 sebenar](#tambah-foto-360-sebenar).
* **Homestay**: tab ketiga pada peta yang sama, dengan 8 kluster homestay berdaftar MOTAC di Kelantan dan tanpa hotel. Tetamu mengisi borang, menyemak ringkasan dengan nombor rujukan, kemudian menghantar permintaan melalui WhatsApp platform. Caj tempahan RM10 bagi setiap tempahan dibayar selepas homestay setuju. Tuan rumah lain boleh mendaftar melalui borang yang sama.
* **Rancang percutian**: mula dari stesen ECRL Tunjong atau Pasir Puteh, atau dengan kereta dari kawasan menginap, hotel sendiri atau lokasi semasa. Aplikasi membina jadual satu hingga empat hari mengikut minat, menyusun laluan terbaik, dan mengambil kira waktu buka, solat, makan, orang ramai dan trafik. Boleh disalin atau dihantar melalui WhatsApp.
* **Keadaan dijangka**: anggaran orang ramai dan trafik bagi setiap tempat mengikut cuti umum, cuti sekolah, hari, jam dan hujan, serta amaran cuaca rasmi MET Malaysia dan pautan trafik langsung.
* Bahasa Melayu dan Inggeris.

## Jalankan

Tiada langkah binaan. Hidangkan folder ini dengan mana mana pelayan statik:

```
python3 -m http.server 8000
```

Kemudian buka `http://localhost:8000`. Pautan terus: `/#istana-jahar` untuk tempat, `/#muzium-wau` untuk kad panduan, `/#daerah-tumpat` untuk daerah, `/#makan-daerah-tumpat` untuk tempat makan dalam daerah, `/#makan` untuk peta makanan, `/#homestay` untuk peta homestay, `/#homestay-seterpa` untuk satu homestay, `/#hidangan-kerabu` untuk hidangan dan `/#makan-lieniey` untuk gerai.

## Tambah foto 360 sebenar

Rakam dengan kamera 360 seperti Insta360 atau Ricoh Theta, kemudian eksport sebagai JPG nisbah 2:1 daripada aplikasi kamera itu.

1. Buka satu tempat dalam aplikasi, tekan **Panduan**, kemudian **Tambah foto 360**. Boleh pilih beberapa foto sekali gus.
2. Beri nama pada foto. Jika kompas tidak betul, tekan **Utara**, pandang ke arah utara dalam foto, kemudian tekan **Ini utara**.
3. Pada peringkat ini foto hanya ada dalam peranti anda.

Untuk paparkan kepada semua pengguna:

1. Buka **Kongsi dengan semua pengguna** dalam panduan dan tekan **Muat turun ZIP**.
2. Buka ZIP itu. Di dalamnya ada satu folder bernama `pano`.
3. Di GitHub, buka repo ini, pilih **Add file**, kemudian **Upload files**, dan seret folder `pano` itu ke halaman tersebut. Tekan **Commit changes**.

ZIP itu sudah menggabungkan senarai foto yang sedia ada dalam laman. Jika dua orang menghantar ZIP, muat naik satu dahulu, kemudian orang kedua perlu muat semula aplikasi dan sediakan ZIP baharu supaya senarai pertama tidak hilang.

Boleh juga disunting sendiri dalam `pano/senarai.json`:

```json
"istana-jahar": [
  { "f": "istana-jahar/balai.jpg", "nama": ["Balai utama", "Main hall"], "arah": 90, "oleh": "Nama jurugambar" }
]
```

`f` ialah fail di dalam folder `pano`. `arah` ialah arah kompas di tengah gambar, 0 untuk utara dan 90 untuk timur, atau `null` jika tidak pasti. Lebar 6144 piksel sudah memadai. Gunakan hanya foto milik sendiri atau yang ada kebenaran, dan elakkan wajah orang yang tidak mahu dipaparkan.

## Susunan fail

| Fail | Kandungan |
| --- | --- |
| `js/places.js` | Semua teks panduan, titik berdiri, fakta dan sumber. Kemas kini di sini. |
| `js/more.js` | Kad panduan tempat tanpa 3D: status, waktu, bayaran, tip dan sumber. Kemas kini di sini. |
| `js/food.js` | Hidangan, kuih, gerai, waktu dan sumber. Kemas kini di sini apabila gerai pindah atau tutup. |
| `js/food3d.js`, `img/food/` | Model 3D setiap hidangan, dan gambar kecil yang dihasilkan daripada model itu |
| `js/homestay.js` | Senarai homestay, gambar sebenar, tetapan platform (nombor WhatsApp, caj, buka atau tutup) dan semakan borang |
| `js/spots.js`, `js/stalls.js` | Jenis kedai, sudut pandang dan binaan 3D setiap tempat makan |
| `js/sound.js`, `audio/` | Pemain bunyi dan sepuluh gelung bunyi, dijana oleh `tools/build_sound.py` |
| `js/daerah.js`, `data/daerah.json` | Nama, warna dan sempadan daerah, serta kepingan 3D peta |
| `js/crowd.js` | Cuti, musim, acara, dan model anggaran orang ramai serta trafik. Tambah cuti tahun baharu di sini. |
| `js/planner.js`, `js/starts.js` | Penyusun percutian, stesen ECRL dan kawasan menginap |
| `js/legs.js` | Jarak dan masa memandu antara semua tempat, kad dan gerai |
| `js/photos.js` | Senarai foto, pengarang dan lesen |
| `js/pano.js`, `pano/` | Foto 360 sebenar: simpanan, senarai dan eksport ZIP |
| `js/landmarks.js`, `js/landmarks2.js`, `js/landmarks3.js`, `js/landmarks4.js` | Model 3D setiap mercu tanda |
| `js/world.js`, `js/sky.js`, `js/core.js` | Bandar, langit, cuaca, bahan dan kesan imbasan |
| `js/engine.js` | Kamera, peralihan dan gelung paparan |
| `js/main.js` | Antara muka |
| `data/` | Data peta yang sudah diproses oleh `tools/build_data.py` |

## Ketepatan

Bangunan, jalan, sungai dan rupa bumi mengikut data peta sebenar. Mercu tanda dibina semula berpandukan foto, jadi butiran kecil mungkin berbeza. Ini bukan imej langsung. Fakta disemak pada 28 Disember 2026 dan perlu disahkan semula sebelum membawa tetamu. Waktu gerai datang daripada artikel dan media, bukan daripada gerai sendiri.

Kad panduan yang titik petanya dianggar menyatakan perkara itu di dalam kad. Kedudukan tepat Menara Condong juga anggaran. Bunga Rafflesia dalam 3D diletakkan di sebelah R&R Lojing sebagai model sahaja, kerana bunga sebenar berada di dalam hutan dan perlu pemandu.

Homestay disenaraikan daripada direktori dan laporan statistik awam MOTAC, dan belum tentu menjadi rakan platform. Nombor telefon penyelaras tidak dipaparkan. Kampung yang belum ada titik peta yang disahkan diletak di bandar daerah dan ditanda begitu.

### Gambar homestay

App hanya memaparkan gambar sebenar homestay berkenaan. Tiada gambar contoh atau rekaan. Homestay tanpa gambar menunjukkan "Tiada imej tersedia" dan pautan carian.

Apabila pemilik memberi gambar bersama kebenaran bertulis, letakkan fail dalam `img/inn/` dan tambah `ph` pada homestay itu dalam `js/homestay.js`, contohnya `ph: [{ f: 'img/inn/seterpa1.jpg', n: ['Bilik tidur', 'Bedroom'], by: 'nama jurugambar' }]`.

### Membuka tempahan homestay

Tempahan ditutup secara lalai. Dalam `js/homestay.js`, isi `PLATFORM`: `wa` dengan nombor WhatsApp bermula 60, `co` dan `lic` dengan nama syarikat dan nombor lesen, kemudian tukar `open` kepada `true`. Selagi tertutup, borang boleh dicuba tetapi tiada apa dihantar. Akta Industri Pelancongan 1992 mentakrifkan urusan menyediakan tempat penginapan untuk komisen sebagai perniagaan agensi pelancongan yang memerlukan lesen, jadi sahkan dengan MOTAC sebelum mengenakan caj.

Tempat makan dalam 3D ialah gambaran. Ia dibina mengikut jenis kedai dan hidangan yang dijual, bukan mengikut rupa sebenar premis, dan perkara ini dinyatakan dalam aplikasi. Kedudukan gerai di peta dianggar pada peringkat jalan atau kampung, jadi gunakan Google Maps untuk arah tepat. Foto 360 sebenar boleh ditambah bagi setiap gerai dengan cara yang sama seperti tempat lawatan, menggunakan kunci seperti `makan-lieniey`. Model makanan ialah lukisan 3D, bukan foto.

Bilangan orang dan tahap trafik ialah anggaran model, bukan kiraan langsung. Tiada sumber awam yang mengira orang di tempat tempat ini. Pekali cuti berpandukan laporan akhbar tentang Pasar Payang, dan jumlah asas setiap tempat ialah andaian yang boleh diubah dalam `js/crowd.js`. Data cuti meliputi sehingga 31 Disember 2027, dan tarikh yang bergantung pada anak bulan boleh berubah.

Semua bunyi disintesis dengan kod, bukan dirakam di tempat sebenar. Suara orang ramai tidak mengandungi perkataan sebenar.

## Kredit

* Data peta © OpenStreetMap contributors, ODbL
* Microsoft Global ML Building Footprints, ODbL
* Ketinggian: Terrain Tiles, Mapzen dan AWS Open Data
* Masa memandu: OSRM
* Amaran dan ramalan cuaca: MET Malaysia melalui data.gov.my
* Carian hotel dan sempadan daerah: Nominatim, OpenStreetMap
* Cuaca: Open Meteo, CC BY 4.0
* Foto: Wikimedia Commons, pengarang dan lesen dalam `js/photos.js`
* three.js (MIT) dan fon Red Hat (SIL OFL), lesen dalam `vendor/`
