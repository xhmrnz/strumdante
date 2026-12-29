<div align="center">

<img src="assets/icon.svg" width="88" alt="Logo Strumdante">

# Strumdante

**Lagunya menunggu jarimu.**

Karaoke untuk kunci gitar: leher gitar 3D di browser yang mendengarkan permainanmu dan maju saat kuncinya benar.

![Status: prototipe](https://img.shields.io/badge/status-prototipe-b93a16.svg)
[![Lisensi: MIT](https://img.shields.io/badge/lisensi-MIT-blue.svg)](LICENSE)
![three.js r188](https://img.shields.io/badge/three.js-r188-000000.svg?logo=threedotjs&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite-8-646cff.svg?logo=vite&logoColor=white)
![Web Audio API](https://img.shields.io/badge/Web_Audio-AudioWorklet-17a398.svg)

**[Mainkan di browser ↗](https://xhmrnz.me/strumdante/)**

[English](README.md) · **Bahasa Indonesia**

<sub>Dari <i>strum</i> (menggenjreng) dan <i>andante</i>, istilah musik untuk "secepat orang berjalan". Secepat langkahmu.</sub>

</div>

![Strumdante mendengar kunci C, berikutnya G](docs/playing.png)

<sub>Mode contoh dengan gitar sintetis.</sub>

Lembar kunci terus bergulir, siap atau tidak, sementara tanganmu terlalu sibuk untuk menghentikannya. Strumdante
membaliknya: ia menampilkan satu kunci, **menunggu sampai kunci itu terdengar**, lalu menggeser jari ke bentuk berikutnya.

## Keunggulan

- **Sabar.** Kalau kamu berhenti atau memainkan kunci yang salah, layar tetap di tempat. Tanpa skor, tanpa tanda merah.
- **Bebas tangan.** Tidak ada yang perlu digulir atau diketuk. Gitarmu yang jadi pengendalinya.
- **Menyesuaikan.** Mulai dari 4 genjrengan per kunci, lalu mengikuti kebiasaanmu, lebih cepat atau lebih lambat.
- **Jelas.** Jari berwarna dan bernomor bergeser dari satu bentuk ke bentuk lain, dengan petunjuk mana yang tetap dan mana yang pindah.
- **Selangkah lebih awal.** Kunci berikutnya dan diagramnya selalu terlihat.
- **Pemaaf.** Mengoreksi gitar yang sedikit fals, dan memberi tahu kalau selisihnya jauh.
- **Privat.** Suara diolah di dalam browser dan tidak pernah keluar dari perangkatmu.

## Coba

Buka [xhmrnz.me/strumdante](https://xhmrnz.me/strumdante/), klik **Mulai main**, izinkan mikrofon, lalu mainkan Am.
Tidak ada gitar? Klik **Lihat contoh**.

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
| Melihat yang terdengar | **Detail** |
| Berhenti | **Selesai** |

Pedal Bluetooth yang mengirim PageDown dan PageUp semestinya juga bisa dipakai.

### Urutan sendiri

Tambahkan kuncinya di alamat:

```
https://xhmrnz.me/strumdante/?kunci=Em,C,G,D
```

Yang tersedia: `Am` `A` `C` `D` `Dm` `E` `Em` `F` `G`. F memakai bentuk mudah 4 senar.

## Inti sistem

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

- **Memeriksa, bukan menebak.** Urutannya sudah diketahui, jadi pertanyaannya hanya "masih C, atau sudah G?". Itu jauh lebih
  mudah daripada menebak kunci dari nol.
- **Dua jendela waktu.** Yang pendek cepat menangkap genjrengan, yang panjang memisahkan nada dengan teliti.
- **Dengung lama diabaikan.** Sesaat setelah genjrengan, kunci sebelumnya masih terdengar. Kunci baru langsung diterima,
  kunci lama baru dipercaya setelah dengungnya lewat.
- **Nada ikutan dikurangi**, sehingga satu nada nyanyian tidak lolos sebagai kunci.

![Panel Detail dengan nada yang terdengar, skor kemiripan, dan jeda deteksi](docs/detail.png)

<sub>Panel Detail: nada yang terdengar, kunci paling mirip, hitungan genjrengan, jeda deteksi, dan selisih penalaan.</sub>

## Komposisi teknologi

### Framework dan library

| Nama | Versi | Dipakai untuk | Lisensi |
|---|---|---|---|
| [three.js](https://threejs.org) | 0.188 | Leher gitar 3D, cahaya, bayangan, getaran senar | MIT |
| [Vite](https://vite.dev) | 8.4 | Server pengembangan dan pembuatan situs | MIT |
| [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) | lewat Fontsource 6.0 | Huruf | OFL 1.1 |

Hanya itu. Tidak ada framework antarmuka: halamannya HTML, CSS, dan modul JavaScript biasa.

### Teknologi browser

| Teknologi | Dipakai untuk |
|---|---|
| [Web Audio API](https://developer.mozilla.org/docs/Web/API/Web_Audio_API) dan [AudioWorklet](https://developer.mozilla.org/docs/Web/API/AudioWorklet) | Menangkap suara tanpa menghambat halaman |
| [getUserMedia](https://developer.mozilla.org/docs/Web/API/MediaDevices/getUserMedia) | Mikrofon, dengan penyaring gema, derau, dan volume dimatikan karena merusak bunyi gitar |
| [WebGL](https://developer.mozilla.org/docs/Web/API/WebGL_API) | Menggambar leher gitar lewat three.js, dengan shader kecil buatan sendiri untuk senarnya |
| [Screen Wake Lock](https://developer.mozilla.org/docs/Web/API/Screen_Wake_Lock_API) | Menjaga layar tetap menyala saat bermain |

### Ditulis sendiri

| Bagian | Berkas |
|---|---|
| FFT, deteksi genjrengan, kelas nada, koreksi penalaan | [`src/listener.js`](src/listener.js) |
| Pengikut posisi | [`src/follower.js`](src/follower.js) |
| Bentuk kunci, template bunyi, petunjuk jari | [`src/chords.js`](src/chords.js) |
| Gitar sintetis (Karplus-Strong) | [`src/synth.js`](src/synth.js) |

Ujinya memakai penguji bawaan Node.js, jadi tidak perlu library tambahan.

## Seberapa akurat?

**Angka-angka ini berasal dari gitar sintetis.** Gitar, ruangan, dan mikrofon sungguhan lebih berantakan, dan itu belum diukur.

| Pemeriksaan | Hasil |
|---|---|
| Pergantian kunci yang dikenali, dalam empat kondisi: bersih, pelan, gema, dan suara tipis ala HP | 192 dari 192 |
| Jeda dari genjrengan sampai dikenali, 96 pergantian kunci | Median 0,17 detik, terlama 0,22 detik |
| Gitar fals 35 sampai 40 sen | Semua 9 kunci dikenali |
| Kunci salah, dan nada tunggal mirip suara orang | Tidak memajukan layar |
| Jalur lengkap di Chrome, dengan rekaman sebagai mikrofon | Urutan benar, kunci salah diabaikan |

## Riset di baliknya

| Sumber | Yang dipelajari | Yang dilakukan Strumdante |
|---|---|---|
| [Poltronieri dkk., 2025][ace] | Ahli pun bisa berbeda pendapat: pada satu kumpulan 50 lagu, nada dasar kuncinya sama hanya sekitar 76% | Mengikuti urutan yang sudah diketahui, tidak mengaku bisa menebak semua kunci |
| [Audio Degradation Toolbox, 2013][adt] | Suara dari speaker HP menurunkan satu pendeteksi kunci dari 0,84 ke 0,36 karena nada rendahnya hilang | Diuji juga dengan nada rendah dihilangkan |
| [Lerch, 2006][lerch] | Koreksi penalaan menaikkan deteksi nada dasar lagu dari sekitar 71% ke 77% | Mengukur dan mengoreksi selisih penalaan |
| [Transkripsi genjrengan gitar, 2025][strum] | Sekitar 90% untuk kunci mayor dan minor bisa dicapai dengan mikrofon HP dan gitar akustik sungguhan | Mendahulukan kunci mayor dan minor |
| [Kemudahan memainkan kunci, 2023][ease] | Kesulitan bermain bersifat fisik sekaligus mental | Bentuk yang mudah, dan petunjuk jari mana yang pindah |

## Batasan

- Prototipe awal, belum diuji dengan gitar asli.
- Belum bisa mencari kunci sebuah lagu. Urutannya kamu yang memberi.
- Hanya kunci mayor dan minor. Belum ada kunci 7, kunci garis miring, atau capo.
- Dibuat untuk genjrengan, bukan petikan.
- Lagu dari speaker ikut tertangkap mikrofon. Pakai earphone.
- Baru diuji di Chrome. Antarmukanya hanya bahasa Indonesia, dengan tampilan untuk pemain tangan kanan.

## Rencana

- [ ] Menyetel deteksi dengan gitar asli
- [ ] Mencari kunci lagu dari rekamannya, kemungkinan dengan [ChordMini](https://github.com/ptnghia-j/ChordMini)
- [ ] Versi yang lebih mudah dan saran capo
- [ ] Melompat ke bagian lain cukup dengan memainkannya
- [ ] Mode "Ikut lagu", sesuai tempo rekaman
- [ ] Antarmuka bahasa Inggris

## Privasi

- Tanpa akun, tanpa telemetri, tanpa cloud. Halaman ini hanya memuat berkasnya sendiri dan tidak mengirim apa pun.
- Suara diolah di memori, potongan demi potongan, dan tidak pernah direkam atau disimpan.

## Membangun dan berkontribusi

```
npm test
npm run build
```

Hasilnya situs statis di `dist/` yang bisa disajikan host web mana pun. Susunan proyek, cara menambah kunci, dan cara menyetel
deteksi ada di [CONTRIBUTING.id.md](CONTRIBUTING.id.md).

## Lisensi

[MIT](LICENSE) © 2026 xhmrnz. Library dan hurufnya tetap memakai lisensi masing-masing, tercantum di [Komposisi teknologi](#komposisi-teknologi).

[ace]: https://arxiv.org/abs/2509.01588
[adt]: https://archives.ismir.net/ismir2013/paper/000145.pdf
[lerch]: https://archives.ismir.net/ismir2006/paper/000115.pdf
[strum]: https://arxiv.org/abs/2508.07973
[ease]: https://archives.ismir.net/ismir2023/paper/000086.pdf
