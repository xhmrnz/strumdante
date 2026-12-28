# Gitar Karaoke

[English](README.md) · **Bahasa Indonesia**

Karaoke untuk kunci gitar. Halaman ini menampilkan kunci satu per satu di leher gitar 3D, mendengarkan gitarmu, dan baru maju saat kunci yang benar terdengar. Tanpa gulir layar, tanpa perlu menyentuh apa pun.

![Kunci F di leher gitar 3D, berikutnya C](docs/screenshot.png)

> **Status: prototipe awal.** Baru diuji dengan gitar sintetis, belum dengan gitar asli. Aplikasi mengikuti urutan kunci yang kamu berikan dan belum bisa menganalisis lagu.

## Fitur

- **Menunggumu.** Kalau kamu berhenti atau memainkan kunci yang salah, layar tetap di tempat.
- **Menyesuaikan genjrengan.** Mulai dari 4 genjrengan per kunci, lalu mengikuti kebiasaanmu.
- **Menunjukkan tugas tiap jari.** Titik jari bergeser dari satu bentuk ke bentuk berikutnya, dengan petunjuk seperti "Jari 1 dan 2 tetap, jari 3 pindah".
- **Kunci berikutnya tampil lebih awal**, lengkap dengan diagram kecil.
- **Privat.** Suara diolah di browser dan tidak pernah keluar dari perangkatmu.
- **Menoleransi gitar yang sedikit fals**, dan memberi tahu kalau senarnya jelas terlalu tinggi atau terlalu rendah.

## Menjalankan

Perlu [Node.js](https://nodejs.org) 22.12 atau lebih baru.

```
git clone https://github.com/xhmrnz/gitar-karaoke.git
cd gitar-karaoke
npm install
npm run dev
```

Buka http://127.0.0.1:5180. Browser hanya mengizinkan mikrofon lewat `localhost` atau `https`.

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Menjalankan server pengembangan |
| `npm test` | Menjalankan uji |
| `npm run build` | Membuat situs statis di `dist/` |

## Memakai

| Tombol | Arti |
|---|---|
| **Mulai main** | Bermain dengan mikrofon |
| **Lihat contoh** | Melihat contoh dengan gitar sintetis, tanpa mikrofon |
| **Detail** | Nada yang terdengar, skor kemiripan, dan jeda deteksi |
| **Selesai** | Berhenti |

Maju manual dengan spasi, →, PageDown (pedal Bluetooth), atau ketuk leher gitarnya. Mundur dengan ← atau PageUp.

Pilih urutan sendiri di alamat: `http://127.0.0.1:5180/?kunci=Em,C,G,D`
Kunci yang tersedia: Am, F, C, G, Em, E, Dm, D, A.

## Cara kerja

```
mikrofon → capture-worklet.js → listener.js → follower.js → main.js + stage.js
           potongan 1024 sampel  nada, genjrengan  posisi     layar
```

1. **Listener** menjalankan dua FFT untuk tiap potongan suara. Yang pendek (sekitar 21 ms) menangkap genjrengan dari lonjakan spektrum. Yang panjang (sekitar 170 ms) mencari nadanya.
2. Nada ikutan dikurangi, selisih penalaan dikoreksi, lalu nadanya dilipat menjadi 12 kelas nada. Hasilnya dibandingkan dengan template 24 kunci mayor dan minor.
3. **Follower** sudah tahu urutannya, jadi ia hanya bertanya: ini masih kunci sekarang, atau sudah kunci berikutnya? Itu jauh lebih mudah daripada menebak kunci dari nol.
4. Kunci dihitung kalau tetap paling cocok selama 4 potongan berturut-turut (sekitar 85 ms) setelah genjrengan.

### Berkas

| Berkas | Tugas |
|---|---|
| `src/listener.js` | Suara menjadi nada, genjrengan, dan skor kunci |
| `src/follower.js` | Mengikuti posisi pemain dalam urutan |
| `src/chords.js` | Bentuk kunci, template bunyi, petunjuk jari |
| `src/stage.js` | Leher gitar 3D (three.js) |
| `src/audio.js`, `public/capture-worklet.js` | Mikrofon dan mode contoh |
| `src/synth.js` | Gitar sintetis untuk contoh dan uji |
| `src/main.js`, `src/style.css`, `index.html` | Halaman |

### Menyetel deteksi

Buka **Detail** sambil bermain, lalu ubah angka di bagian atas `src/follower.js`:

| Angka | Pengaruh |
|---|---|
| `MIN_SCORE` | Turunkan kalau kunci yang benar diabaikan; naikkan kalau derau ikut diterima |
| `RIVAL_SLACK` | Seberapa jauh kunci yang mirip boleh lebih tinggi dari sasaran |
| `LEAD` | Seberapa jelas kunci baru harus mengalahkan kunci lama |
| `STABLE_FRAMES` | Kecil lebih cepat, besar lebih stabil |

### Menambah kunci

Tambahkan satu baris ke `SHAPES` di `src/chords.js`. Urutan senar dari E rendah ke e tinggi, `x` berarti senar tidak dibunyikan, dan tiap jari ditulis `[jari, fret, senar]` dengan senar dihitung dari 0:

```js
Am: shape([x, 0, 2, 2, 1, 0], [[1, 1, 4], [2, 2, 2], [3, 2, 3]]),
```

Angka keempat membuat satu jari menekan beberapa senar. Untuk sekarang hanya kunci mayor dan minor yang bisa dikenali. `npm test` memeriksa kecocokan nada dan jarinya.

## Uji

Uji memasukkan suara gitar sintetis ke kode yang sama dengan yang dipakai browser: berbagai tempo, senar fals, senar tidak berbunyi, gema, suara tipis ala HP, kunci salah, jeda panjang, dan nada tunggal mirip suara orang. Uji ini tidak membuktikan ketepatan pada gitar asli.

## Belum ada

- Mencari kunci lagu dari rekamannya
- Melompat ke bagian lain
- Permainan petikan
- Bermain bersama lagu dari speaker (pakai earphone)
- Kunci 7, capo, tampilan kidal

## Lisensi

[MIT](LICENSE) © 2026 xhmrnz

Dibuat dengan [three.js](https://threejs.org) (MIT), [Vite](https://vite.dev) (MIT), dan huruf [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) (SIL Open Font License 1.1).
