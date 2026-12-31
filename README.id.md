<div align="center">

<img src="assets/icon.svg" width="88" alt="Logo Strumdante">

# Strumdante

**Lagunya menunggu jarimu.**

Mencari kunci gitar dari lagu yang kamu dengar, lalu mengajakmu memainkannya di leher gitar 3D yang mau menunggu.

![Status: prototipe](https://img.shields.io/badge/status-prototipe-b93a16.svg)
[![Lisensi: MIT](https://img.shields.io/badge/lisensi-MIT-blue.svg)](LICENSE)
![three.js r188](https://img.shields.io/badge/three.js-r188-000000.svg?logo=threedotjs&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite-8-646cff.svg?logo=vite&logoColor=white)
![ONNX Runtime Web](https://img.shields.io/badge/ONNX_Runtime-Web-5a6fb0.svg?logo=onnx&logoColor=white)
![Web Audio API](https://img.shields.io/badge/Web_Audio-AudioWorklet-17a398.svg)

**[Mainkan di browser ↗](https://projects.xhmrnz.me/strumdante/)**

[English](README.md) · **Bahasa Indonesia**

<sub>Dari <i>strum</i> (menggenjreng) dan <i>andante</i>, istilah musik untuk "secepat orang berjalan". Secepat langkahmu.</sub>

</div>

![Strumdante mendengar kunci C, berikutnya G](docs/playing.id.png)

<sub>Mode contoh dengan gitar sintetis.</sub>

Lembar kunci terus bergulir, siap atau tidak, sementara tanganmu terlalu sibuk untuk menghentikannya. Strumdante
membaliknya: ia menampilkan satu kunci, **menunggu sampai kunci itu terdengar**, lalu menggeser jari ke bentuk berikutnya.

![Kunci yang ditemukan dari sebuah lagu, beserta saran capo](docs/song.id.png)

<sub>Kunci sebuah lagu, siap dimainkan, dalam mode gelap. Ketuk salah satu untuk menggantinya.</sub>

![Gitar memainkan lagunya, dengan panah arah, tempo, dan ulangi](docs/example.id.png)

<sub>**Mainkan kunci**: panahnya menunjukkan arah tiap genjrengan di kunci itu.</sub>

## Keunggulan

- **Mencari kuncinya.** Putar lagu di dekat mikrofon, bagikan tab browser, atau buka file. Kuncinya muncul selagi lagu
  berjalan, untuk versi asli maupun akustik.
- **Memainkannya untukmu.** Gitar di layar menggenjreng seluruh lagu dengan waktu, keras pelan, jeda, dan nada seperti di
  rekaman. Perlambat atau ulangi empat kunci sampai jarimu hafal.
- **Menyarankan capo**, supaya kunci yang sulit menjadi bentuk terbuka.
- **Mengaku kalau ragu.** Kunci yang belum pasti bergaris putus, dan penggantinya cukup sekali ketuk.
- **Sabar.** Kalau kamu berhenti atau memainkan kunci yang salah, layar tetap di tempat. Tanpa skor, tanpa tanda merah.
- **Bebas tangan.** Tidak ada yang perlu digulir atau diketuk. Gitarmu yang jadi pengendalinya.
- **Menyesuaikan.** Mulai dari 4 genjrengan per kunci, lalu mengikuti kebiasaanmu, lebih cepat atau lebih lambat.
- **Jelas.** Jari berwarna dan bernomor bergeser dari satu bentuk ke bentuk lain, dengan petunjuk mana yang tetap dan mana yang pindah.
- **Selangkah lebih awal.** Kunci berikutnya dan diagramnya selalu terlihat.
- **Pemaaf.** Mengoreksi gitar yang sedikit fals, dan memberi tahu kalau selisihnya jauh.
- **Dua bahasa, terang dan gelap.** Indonesia dan Inggris. Keduanya mengikuti perangkatmu sampai kamu memilih sendiri.
- **Privat.** Suara diolah di dalam browser dan tidak pernah keluar dari perangkatmu.

## Coba

Buka [projects.xhmrnz.me/strumdante](https://projects.xhmrnz.me/strumdante/).

**Mencari kunci sebuah lagu**

1. Klik **Cari kunci lagu**. Saat pertama kali, pengenal kuncinya diunduh dulu, sekitar 11 MB.
2. Pilih dari mana lagunya:
   - **Mikrofon**: lagu apa pun yang diputar di ruangan.
   - **Tab browser**: lagu yang diputar di tab lain. Nyalakan "Bagikan juga audio tab". Hanya di komputer. Suara
     ruangan tidak ikut masuk.
   - **Buka file**: file lagu di perangkatmu.
3. Klik **Selesai** saat lagunya habis. Periksa kuncinya.
4. Klik **Mainkan kunci** untuk mendengar dan melihat lagunya, atau **Mulai main** saat giliranmu.

**Langsung main:** klik **Mulai main** dan mainkan Am. Tidak ada gitar? Klik **Lihat contoh**.

Untuk menjalankannya di komputer, perlu [Node.js](https://nodejs.org) 22.12 atau lebih baru.

```
git clone https://github.com/xhmrnz/strumdante.git
cd strumdante
npm install
npm run dev
```

Lalu buka http://127.0.0.1:5180.

> Browser hanya mengizinkan mikrofon lewat `localhost` atau `https`. Di HP, pakai versi webnya.

### Kendali

| Tindakan | Cara |
|---|---|
| Kunci berikutnya | Mainkan. Atau tekan spasi, →, PageDown, atau ketuk leher gitarnya |
| Kunci sebelumnya | ← atau PageUp |
| Menjeda **Mainkan kunci** | Spasi, atau ketuk leher gitarnya |
| Melihat yang terdengar | **Detail** |
| Berhenti | **Selesai** |
| Bahasa Indonesia atau Inggris | **ID EN**, kanan atas |
| Terang atau gelap | Gambar bulan atau matahari, kanan atas |

Pedal Bluetooth yang mengirim PageDown dan PageUp semestinya juga bisa dipakai.

### Urutan sendiri

Tambahkan kuncinya di alamat:

```
https://projects.xhmrnz.me/strumdante/?kunci=Em,C,G,D
```

Semua kunci mayor dan minor bisa dipakai, misalnya `F#m` atau `Bb`. Tambahkan `&capo=2` kalau memakai capo: namanya lalu berarti
bentuk jarinya. Setelah mencari lagu, alamatnya berisi kunci lagu itu, jadi bisa disimpan sebagai bookmark.

## Inti sistem

### Mencari kunci lagu

```mermaid
flowchart TB
    A["Lagu<br>mikrofon, tab browser, atau file"] --> R["Diubah ke 11 kHz<br>penalaannya diukur"]
    R --> Q["Constant-Q transform<br>24 titik per oktaf, 6 oktaf"]
    Q --> N["Jaringan saraf BTC<br>170 jenis kunci, jendela 10 detik"]
    N --> T["24 kunci mayor dan minor"]
    T --> V["Tangga nada lagu + Viterbi<br>urutan paling masuk akal"]
    V --> K["Kunci, keraguan, dan capo"]
```

- **Jaringan saraf yang mendengarkan.** BTC adalah transformer yang dilatih proyek [ChordMini](https://github.com/ptnghia-j/ChordMini).
  Ia berjalan di perangkatmu, terpisah dari halaman, lewat WebAssembly.
- **Teori musik yang merapikan.** Kunci di luar tangga nada lagu butuh bukti lebih kuat, dan yang sangat singkat dianggap nada lewat.
- **Cepat dulu, teliti kemudian.** Selagi lagu berjalan yang tampil adalah tebakan cepat. Setelah selesai, seluruh lagu diolah
  ulang dengan jendela yang saling tumpang tindih, dalam beberapa detik.

### Memainkan lagunya untukmu

- **Genjrengan adalah lonjakan bunyi.** Rekaman diperiksa tiap 10 ms untuk mencari energi baru; dengung lama diabaikan.
- **Sifat tiap genjrengan ikut disimpan:** seberapa keras, kapan diredam, dan arah tangannya turun atau naik. Arahnya perkiraan,
  dari letaknya di ketukan dan seberapa ringan bunyinya.
- **Yang membunyikan adalah gitar sintetis**, satu genjrengan demi satu, sesaat sebelum waktunya. Karena itu temponya bisa diubah
  tanpa mengubah nada.

### Mengikuti permainanmu

```mermaid
flowchart TB
    M["Mikrofon<br>penyaring suara orang dimatikan"] --> W["AudioWorklet<br>potongan 1024 sampel"]
    G["Gitar sintetis<br>mode contoh dan uji"] --> W
    W --> S["FFT pendek, 21 ms<br>ada genjrengan?"]
    W --> L["FFT panjang, 170 ms<br>nada apa saja?"]
    L --> C["12 kelas nada<br>nada ikutan dikurangi, penalaan dikoreksi"]
    C --> T["Dibandingkan dengan 24 kunci"]
    S --> F["Pengikut posisi<br>masih kunci ini, atau sudah berikutnya?"]
    T --> F
    F --> U["Leher 3D, nama kunci, hitungan genjrengan"]
```

- **Memeriksa, bukan menebak.** Selama kamu bermain, urutannya sudah diketahui, jadi pertanyaannya hanya "masih C, atau sudah G?". Itu jauh lebih
  mudah daripada menebak kunci dari nol.
- **Dua jendela waktu.** Yang pendek cepat menangkap genjrengan, yang panjang memisahkan nada dengan teliti.
- **Dengung lama diabaikan.** Sesaat setelah genjrengan, kunci sebelumnya masih terdengar. Kunci baru langsung diterima,
  kunci lama baru dipercaya setelah dengungnya lewat.
- **Nada ikutan dikurangi**, sehingga satu nada nyanyian tidak lolos sebagai kunci.

![Panel Detail dengan nada yang terdengar, skor kemiripan, dan jeda deteksi](docs/detail.id.png)

<sub>Panel Detail: nada yang terdengar, kunci paling mirip, hitungan genjrengan, jeda deteksi, dan selisih penalaan.</sub>

## Komposisi teknologi

### Framework dan library

| Nama | Versi | Dipakai untuk | Lisensi |
|---|---|---|---|
| [three.js](https://threejs.org) | 0.188 | Leher gitar 3D, cahaya, bayangan, getaran senar | MIT |
| [Vite](https://vite.dev) | 8.4 | Server pengembangan dan pembuatan situs | MIT |
| [ONNX Runtime Web](https://onnxruntime.ai) | 1.31 | Menjalankan jaringan saraf di browser | MIT |
| [Model kunci BTC](https://github.com/ptnghia-j/ChordMini) dari ChordMini | commit aa6e3a8 | Mengenali kunci dalam lagu, diubah ke 16 bit (7,4 MB) | [MIT](public/model/LICENSE.txt) |
| [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) | lewat Fontsource 6.0 | Huruf | OFL 1.1 |

Hanya itu. Tidak ada framework antarmuka: halamannya HTML, CSS, dan modul JavaScript biasa.

### Teknologi browser

| Teknologi | Dipakai untuk |
|---|---|
| [Web Audio API](https://developer.mozilla.org/docs/Web/API/Web_Audio_API) dan [AudioWorklet](https://developer.mozilla.org/docs/Web/API/AudioWorklet) | Menangkap suara tanpa menghambat halaman |
| [getUserMedia](https://developer.mozilla.org/docs/Web/API/MediaDevices/getUserMedia) | Mikrofon, dengan penyaring gema, derau, dan volume dimatikan karena merusak bunyi gitar |
| [getDisplayMedia](https://developer.mozilla.org/docs/Web/API/MediaDevices/getDisplayMedia) | Suara dari tab browser lain |
| [WebAssembly](https://developer.mozilla.org/docs/WebAssembly) dan [Web Workers](https://developer.mozilla.org/docs/Web/API/Web_Workers_API) | Menjalankan jaringan saraf tanpa memperlambat halaman |
| [WebGL](https://developer.mozilla.org/docs/Web/API/WebGL_API) | Menggambar leher gitar lewat three.js, dengan shader kecil buatan sendiri untuk senarnya |
| [Screen Wake Lock](https://developer.mozilla.org/docs/Web/API/Screen_Wake_Lock_API) | Menjaga layar tetap menyala saat bermain |

### Ditulis sendiri

| Bagian | Berkas |
|---|---|
| Pengubah laju sampel, constant-Q transform, penalaan rekaman | [`src/cqt.js`](src/cqt.js) |
| Lagu menjadi kunci: jendela, tangga nada, Viterbi, keraguan | [`src/song.js`](src/song.js) |
| Genjrengan dari rekaman: waktu, keras pelan, peredaman, arah | [`src/rhythm.js`](src/rhythm.js) |
| Pemutar dengan tempo yang bisa diubah | [`src/player.js`](src/player.js) |
| FFT, deteksi genjrengan, kelas nada, koreksi penalaan | [`src/listener.js`](src/listener.js) |
| Pengikut posisi | [`src/follower.js`](src/follower.js) |
| Teks antarmuka dalam dua bahasa | [`src/i18n.js`](src/i18n.js) |
| Bentuk kunci, pilihan capo, template bunyi, petunjuk jari | [`src/chords.js`](src/chords.js) |
| Gitar sintetis (Karplus-Strong) | [`src/synth.js`](src/synth.js) |

Ujinya memakai penguji bawaan Node.js, jadi tidak perlu library tambahan.

## Seberapa akurat?

### Mencari kunci

Diukur pada **90 rekaman gitar akustik asli** dari enam pemain, dari [GuitarSet](https://zenodo.org/records/3371780) (CC BY 4.0).
Angkanya adalah bagian waktu dengan kunci mayor atau minor yang benar.

| Gaya | Benar |
|---|---:|
| Penyanyi-gitaris | 92% |
| Rock | 87% |
| Bossa nova | 81% |
| Jazz | 77% |
| Funk | 64% |
| **Semua** | **80%** |

- Kunci tanpa tanda benar 89%. Yang diragukan benar sekitar separuhnya, karena itu diberi tanda.
- Tebakan langsung selagi lagu berjalan: sekitar 80% pada 15 dari rekaman ini, terlambat kira-kira 0,3 detik.
- Pada 40 lagu tiruan, dengan dan tanpa band, vokal, dan suara speaker HP: 98%. Lagu sungguhan lebih sulit dari itu.
- Beberapa setelan dipilih memakai 90 rekaman yang sama, jadi untuk lagu baru hasilnya bisa sedikit di bawah ini.
- **Belum diukur:** rekaman komersial dengan band lengkap, dan lagu yang direkam dari seberang ruangan.

### Memainkan lagunya untukmu

Diukur pada 90 rekaman yang sama, yang tiap senarnya dicatat terpisah.

| Pemeriksaan | Hasil |
|---|---:|
| Genjrengan tiga senar atau lebih yang ditemukan | 94% |
| Semua genjrengan dan petikan yang ditemukan | 84% |
| Genjrengan yang dimainkan dan memang ada di rekaman | 86% |
| Selisih waktu, untuk 8 dari 10 genjrengan | Sekitar 0,01 detik atau kurang |
| Arah genjrengan, turun atau naik | 77% |

Pada lagu tiruan dengan drum, bas, dan vokal, sekitar tiga perempat genjrengan gitarnya ditemukan, dan arahnya hanya benar 63%.

### Mengikuti permainanmu

Angka ini berasal dari **gitar sintetis**, kecuali baris terakhir.

| Pemeriksaan | Hasil |
|---|---|
| Pergantian kunci yang dikenali, dalam empat kondisi: bersih, pelan, gema, dan suara tipis ala HP | 192 dari 192 |
| Jeda dari genjrengan sampai dikenali, 96 pergantian kunci | Median 0,17 detik, terlama 0,22 detik |
| Gitar fals 35 sampai 40 sen | Semua 9 kunci dikenali |
| Kunci salah, dan nada tunggal mirip suara orang | Tidak memajukan layar |
| Jalur lengkap di Chrome, dengan rekaman sebagai mikrofon | Urutan benar, kunci salah diabaikan |
| Rekaman rock dan penyanyi-gitaris asli, oleh pemain yang tidak menunggu layar | 204 dari 264 kunci terikuti tepat waktu |

## Riset di baliknya

| Sumber | Yang dipelajari | Yang dilakukan Strumdante |
|---|---|---|
| [Poltronieri dkk., 2025][ace] | Ahli pun bisa berbeda pendapat: pada satu kumpulan 50 lagu, nada dasar kuncinya sama hanya sekitar 76% | Menandai kunci yang meragukan dan membiarkanmu menggantinya |
| [Phan dkk., 2026][mini] | Berlatih dari lagu tanpa label kunci membuat jaringan kecil lebih baik | Memakai jaringan yang mereka rilis |
| [Audio Degradation Toolbox, 2013][adt] | Suara dari speaker HP menurunkan satu pendeteksi kunci dari 0,84 ke 0,36 karena nada rendahnya hilang | Diuji juga dengan nada rendah dihilangkan |
| [Lerch, 2006][lerch] | Koreksi penalaan menaikkan deteksi nada dasar lagu dari sekitar 71% ke 77% | Mengukur dan mengoreksi selisih penalaan |
| [Transkripsi genjrengan gitar, 2025][strum] | Sekitar 90% untuk kunci mayor dan minor bisa dicapai dengan mikrofon HP dan gitar akustik sungguhan | Mendahulukan kunci mayor dan minor |
| [Kemudahan memainkan kunci, 2023][ease] | Kesulitan bermain bersifat fisik sekaligus mental | Bentuk yang mudah, dan petunjuk jari mana yang pindah |

## Batasan

- Prototipe awal. Funk dan jazz cepat masih sering salah, dan kunci bergaris putus perlu diperiksa.
- Hanya kunci mayor dan minor. Kunci 7 atau sus ditampilkan sebagai yang terdekat dari keduanya.
- **Mainkan kunci** menggenjreng kunci utuh. Petikan satu senar menjadi genjrengan pelan, dan bunyinya gitar sintetis, bukan
  tiruan gitar di rekaman. Pada lagu dengan drum, sebagian genjrengan mengikuti drumnya.
- Lagu paling lama 12 menit. Berbagi tab hanya bisa di browser komputer.
- Dibuat untuk genjrengan, bukan petikan.
- Saat bermain mengikuti lagu, suara dari speaker ikut tertangkap mikrofon. Pakai earphone.
- Baru diuji di Chrome. Tampilannya untuk pemain tangan kanan.

## Rencana

- [x] Mencari kunci sebuah lagu
- [x] Saran capo
- [x] Memainkan lagu dengan iramanya sendiri
- [ ] Memainkan petikan senar satu per satu
- [ ] Mengikuti gitar asli dengan lebih andal
- [ ] Kunci 7 dan sus
- [ ] Melompat ke bagian lain cukup dengan memainkannya
- [ ] Mode "Ikut lagu", sesuai tempo rekaman
- [x] Antarmuka bahasa Inggris, mode gelap

## Privasi

- Tanpa akun, tanpa telemetri, tanpa cloud. Halaman ini hanya memuat berkasnya sendiri dan tidak mengirim apa pun.
- Selama kamu bermain, suara diolah potongan demi potongan lalu dibuang. Lagu disimpan di memori sampai kuncinya ditemukan, lalu
  dibuang juga. Yang tersisa hanya kunci dan waktu genjrengannya, sampai halamannya ditutup. Tidak ada yang disimpan ke file.

## Membangun dan berkontribusi

```
npm test
npm run build
```

Hasilnya situs statis di `dist/` yang bisa disajikan host web mana pun. Susunan proyek, cara menambah kunci, dan cara menyetel
deteksi ada di [CONTRIBUTING.id.md](CONTRIBUTING.id.md).

## Lisensi

[MIT](LICENSE) © 2026 xhmrnz. Library dan hurufnya tetap memakai lisensi masing-masing, tercantum di [Komposisi teknologi](#komposisi-teknologi).

[mini]: https://arxiv.org/abs/2602.19778
[ace]: https://arxiv.org/abs/2509.01588
[adt]: https://archives.ismir.net/ismir2013/paper/000145.pdf
[lerch]: https://archives.ismir.net/ismir2006/paper/000115.pdf
[strum]: https://arxiv.org/abs/2508.07973
[ease]: https://archives.ismir.net/ismir2023/paper/000086.pdf
