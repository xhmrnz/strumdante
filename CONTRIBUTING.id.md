# Berkontribusi ke Strumdante

[English](CONTRIBUTING.md) · **Bahasa Indonesia**

Kontribusi paling berguna saat ini adalah laporan dari gitar sungguhan.

## Laporkan hasilnya

Klik **Detail** saat bermain, ambil tangkapan layar ketika ada kunci yang terlewat atau terlambat, lalu buat issue berisi:

- kunci yang kamu mainkan, dan kunci yang terdengar
- gitar akustik atau elektrik, dan mikrofonnya (laptop, HP, headset)
- browser dan perangkat

## Persiapan

```
npm install
npm run dev
npm test
```

## Susunan proyek

| Lokasi | Tugas |
|---|---|
| `index.html`, `src/main.js`, `src/style.css` | Halaman |
| `src/i18n.js` | Semua teks yang tampil, dalam bahasa Indonesia dan Inggris |
| `src/stage.js` | Leher gitar 3D |
| `src/audio.js`, `public/capture-worklet.js` | Mikrofon dan mode contoh |
| `src/song-worker.js` | Menjalankan pencari kunci di samping halaman |
| `src/song.js`, `src/cqt.js` | Lagu menjadi kunci |
| `src/rhythm.js`, `src/player.js` | Membaca genjrengan lagu dan memainkannya |
| `public/model/` | Jaringan saraf BTC dan lisensinya |
| `src/listener.js` | Suara menjadi nada, genjrengan, dan skor kunci |
| `src/follower.js` | Posisi pemain dalam urutan |
| `src/chords.js` | Bentuk kunci, template bunyi, petunjuk jari |
| `src/synth.js` | Gitar sintetis untuk contoh dan uji |
| `test/` | Uji, berjalan paralel per berkas |

`song.js`, `cqt.js`, `rhythm.js`, `listener.js`, `follower.js`, `chords.js`, dan `synth.js` tidak menyentuh browser, jadi uji menjalankan kode aslinya di Node.js.

## Menambah kunci

Semua kunci mayor dan minor sudah ada: bentuk terbuka ditulis satu per satu, sisanya dibuat otomatis sebagai kunci palang. Untuk
memakai bentuk lain, tambahkan satu baris ke `SHAPES` di `src/chords.js`:

```js
Am: shape([x, 0, 2, 2, 1, 0], [[1, 1, 4], [2, 2, 2], [3, 2, 3]]),
```

- Daftar pertama adalah fret tiap senar, dari E rendah ke e tinggi. `0` berarti lepas, `x` berarti tidak dibunyikan.
- Tiap jari ditulis `[jari, fret, senar]`, dengan senar dihitung dari 0.
- Angka keempat membuat satu jari menekan beberapa senar: `[1, 1, 4, 5]`.

Untuk sekarang hanya kunci mayor dan minor yang bisa dikenali. `npm test` memeriksa kecocokan nada dan jarinya.

## Menyetel deteksi

Angkanya ada di bagian atas `src/follower.js`:

| Angka | Pengaruh |
|---|---|
| `MIN_SCORE` | Turunkan kalau kunci yang benar diabaikan; naikkan kalau derau ikut diterima |
| `RIVAL_SLACK` | Seberapa jauh kunci yang mirip boleh lebih tinggi dari sasaran |
| `LEAD` | Seberapa jelas kunci baru harus mengalahkan kunci lama |
| `STABLE_FRAMES` | Kecil lebih cepat, besar lebih stabil. Satu bingkai sekitar 21 ms |
| `OLD_SOUND` | Perkiraan lama dengung kunci sebelumnya, dalam detik |

`CHANGE`, `OUTSIDE`, dan `DOUBT` di bagian atas `src/song.js` mengatur cara lagu dibaca: biaya berganti kunci, biaya kunci di luar
tangga nada, dan seberapa mudah ia menjawab "tidak ada kunci".

## Sebelum pull request

- `npm test` lolos, dan perilaku baru punya uji.
- Teks antarmuka dan dokumentasi diperbarui dalam dua bahasa.
- Tidak ada rekaman atau data yang tidak berhak kamu bagikan.

Dengan berkontribusi, kamu setuju karyamu dirilis dengan [lisensi MIT](LICENSE).
