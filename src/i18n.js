// Semua teks yang tampil, dalam bahasa Indonesia dan Inggris.

const join = (list, and) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} ${and} ${list.at(-1)}` : `${list[0]}`);
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export const TEXT = {
  id: {
    about: 'Cari kunci gitar dari lagu yang kamu dengar, lalu mainkan di layar yang menunggu jarimu.',
    neck: 'Leher gitar 3D dengan posisi jari',
    search: 'Cari kunci lagu',
    play: 'Mulai main',
    demo: 'Lihat contoh',
    welcome: 'Cari kunci dari lagu yang kamu dengar, atau langsung mainkan kunci yang tampil. Suaranya tidak dikirim ke mana pun.',
    mic: 'Mikrofon',
    tab: 'Tab browser',
    file: 'Buka file',
    cancel: 'Batal',
    close: 'Tutup',
    done: 'Selesai',
    playChords: 'Mainkan kunci',
    pause: 'Jeda',
    resume: 'Lanjut',
    tempo: 'Tempo',
    repeat: 'Ulangi 4 kunci',
    position: 'Posisi lagu',
    clock: (now, end) => `${now} / ${end}`,
    yourTurn: 'Selesai. Sekarang giliranmu.',
    detail: 'Detail',
    capo: 'Capo',
    noCapo: 'tanpa',
    fret: (n) => `fret ${n}`,
    source: 'Dari mana lagunya?',
    otherLanguage: 'Ganti ke bahasa Inggris',
    toDark: 'Mode gelap',
    toLight: 'Mode terang',

    chord: (name) => `Kunci ${name}`,
    hearing: 'Mendengarkan…',
    waiting: (name, capo) => `Menunggu ${name}${capo ? `, capo di fret ${capo}` : ''}`,
    heard: (name, cents) =>
      `Terdengar ${name}${cents ? `, senar ${cents > 0 ? 'terlalu tinggi' : 'terlalu rendah'} ${Math.abs(cents)} sen` : ''}`,
    moves({ stay, flatten, move, lift }) {
      const say = (fingers, verb) => (fingers.length ? [`jari ${join(fingers, 'dan')} ${verb}`] : []);
      return capital(
        [
          ...say(stay, 'tetap'),
          ...flatten.map((f) => `jari ${f.finger} rebah menekan ${f.strings} senar`),
          ...say(move, 'pindah'),
          ...say(lift, 'angkat'),
        ].join(', '),
      );
    },
    debug: (d) =>
      `Nada    ${d.bars ?? 'sepi'}\nMirip   ${d.ranked}\n` +
      `Sasaran ${d.target}   genjrengan ${d.strums}   jeda deteksi ${d.delay} ms   penalaan ${d.cents} sen`,

    loading: 'Mengunduh pengenal kunci…',
    listening: (time) => `Mendengarkan ${time}`,
    working: 'Menyusun kunci lagunya…',
    opening: 'Membuka file…',
    found: (n, unsure) =>
      unsure
        ? `${n} kunci. Yang bergaris putus belum pasti: ketuk untuk menggantinya.`
        : `${n} kunci. Ketuk kunci yang terasa salah untuk menggantinya.`,
    unsure: (name) => `${name}, belum pasti`,
    replace: (time) => `Detik ${time}. Ganti jadi`,

    demoEnded: 'Contoh selesai. Sekarang giliran gitarmu.',
    micLost: 'Mikrofon terputus. Sambungkan lagi, lalu mulai ulang.',
    nothing: 'Belum ada kunci yang terdengar. Keraskan lagunya atau dekatkan mikrofonnya, lalu coba lagi.',
    noDownload: 'Pengenal kunci tidak bisa diunduh. Periksa internetmu, lalu coba lagi.',
    noWorker: 'Pengenal kunci tidak bisa dijalankan. Perbarui browsermu, lalu coba lagi.',
    failed: (why) => `Kuncinya gagal dicari: ${why}`,
    noSound: (why) => `Suara tidak bisa dibuka: ${why}`,
    NotAllowedError: 'Mikrofon belum diizinkan. Buka izin situs di bilah alamat, izinkan mikrofon, lalu coba lagi.',
    NotFoundError: 'Mikrofon tidak ditemukan. Pasang mikrofon, lalu coba lagi.',
    NotReadableError: 'Mikrofon sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu coba lagi.',
    NotSecure: 'Mikrofon hanya bisa dipakai kalau halaman dibuka lewat https atau localhost.',
    NoTabAudio: 'Suara tabnya belum ikut dibagikan. Coba lagi, pilih tab lagunya, lalu nyalakan "Bagikan juga audio tab".',
    BadFile: 'File ini tidak bisa dibuka. Coba file MP3, M4A, WAV, atau OGG.',
  },

  en: {
    about: 'Find the guitar chords of a song you are hearing, then play them on a screen that waits for your fingers.',
    neck: '3D guitar neck with finger positions',
    search: 'Find song chords',
    play: 'Start playing',
    demo: 'Watch demo',
    welcome: 'Find the chords of a song you are hearing, or just play the chord on the screen. The sound never leaves your device.',
    mic: 'Microphone',
    tab: 'Browser tab',
    file: 'Open file',
    cancel: 'Cancel',
    close: 'Close',
    done: 'Done',
    playChords: 'Play chords',
    pause: 'Pause',
    resume: 'Resume',
    tempo: 'Tempo',
    repeat: 'Repeat 4 chords',
    position: 'Song position',
    clock: (now, end) => `${now} / ${end}`,
    yourTurn: 'That was the song. Now it is your turn.',
    detail: 'Details',
    capo: 'Capo',
    noCapo: 'none',
    fret: (n) => `fret ${n}`,
    source: 'Where is the song playing?',
    otherLanguage: 'Switch to Indonesian',
    toDark: 'Dark mode',
    toLight: 'Light mode',

    chord: (name) => `${name} chord`,
    hearing: 'Listening…',
    waiting: (name, capo) => `Waiting for ${name}${capo ? `, capo on fret ${capo}` : ''}`,
    heard: (name, cents) => `Hearing ${name}${cents ? `, strings ${Math.abs(cents)} cents too ${cents > 0 ? 'high' : 'low'}` : ''}`,
    moves({ stay, flatten, move, lift }) {
      const say = (fingers, one, many) =>
        fingers.length ? [fingers.length > 1 ? `fingers ${join(fingers, 'and')} ${many}` : `finger ${fingers[0]} ${one}`] : [];
      return capital(
        [
          ...say(stay, 'stays', 'stay'),
          ...flatten.map((f) => `finger ${f.finger} lies flat across ${f.strings} strings`),
          ...say(move, 'moves', 'move'),
          ...say(lift, 'lifts', 'lift'),
        ].join(', '),
      );
    },
    debug: (d) =>
      `Notes   ${d.bars ?? 'quiet'}\nMatch   ${d.ranked}\n` +
      `Target ${d.target}   strums ${d.strums}   detection delay ${d.delay} ms   tuning ${d.cents} cents`,

    loading: 'Downloading the chord recogniser…',
    listening: (time) => `Listening ${time}`,
    working: 'Putting the chords together…',
    opening: 'Opening the file…',
    found: (n, unsure) =>
      `${n} ${n === 1 ? 'chord' : 'chords'}. ` +
      (unsure ? 'Dashed ones are uncertain: tap to replace them.' : 'Tap a chord that sounds wrong to replace it.'),
    unsure: (name) => `${name}, uncertain`,
    replace: (time) => `At ${time}. Change to`,

    demoEnded: 'That was the demo. Now it is your turn.',
    micLost: 'The microphone was disconnected. Reconnect it, then start again.',
    nothing: 'No chords heard yet. Turn the song up or move the microphone closer, then try again.',
    noDownload: 'The chord recogniser could not be downloaded. Check your connection, then try again.',
    noWorker: 'The chord recogniser could not run. Update your browser, then try again.',
    failed: (why) => `Finding the chords failed: ${why}`,
    noSound: (why) => `The sound could not be opened: ${why}`,
    NotAllowedError: 'The microphone is not allowed yet. Open the site permissions in the address bar, allow it, then try again.',
    NotFoundError: 'No microphone found. Connect one, then try again.',
    NotReadableError: 'Another app is using the microphone. Close that app, then try again.',
    NotSecure: 'The microphone only works when the page is opened over https or localhost.',
    NoTabAudio: 'The tab was shared without its sound. Try again, pick the tab with the song, then turn on "Also share tab audio".',
    BadFile: 'This file could not be opened. Try an MP3, M4A, WAV, or OGG file.',
  },
};

export const stored = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // penyimpanan bisa diblokir browser
  }
};
export const store = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // pilihan tetap berlaku sampai halaman ditutup
  }
};

let lang = 'en';
const said = new Map(); // teks yang sedang tampil, supaya bisa diganti bahasanya kapan pun

export const t = (key, ...args) => {
  const text = TEXT[lang][key];
  return typeof text === 'function' ? text(...args) : text;
};

/** Tampilkan teks `key` di elemen `id`; tanpa `key`, elemennya dikosongkan. */
export function say(id, key, ...args) {
  said.set(id, [key, args]);
  document.getElementById(id).textContent = key ? t(key, ...args) : '';
}

export const currentLanguage = () => lang;

export function setLanguage(next) {
  lang = next;
  document.documentElement.lang = lang;
  document.querySelector('meta[name="description"]').content = t('about');
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll('[data-label]')) el.setAttribute('aria-label', t(el.dataset.label));
  for (const [id, [key, args]] of said) say(id, key, ...args);
}

/** Pilihan pemain, atau bahasa browsernya. */
export function firstLanguage() {
  const saved = stored('strumdante-language');
  if (saved in TEXT) return saved;
  return /^(id|ms|jv|su)\b/i.test(navigator.language) ? 'id' : 'en';
}
