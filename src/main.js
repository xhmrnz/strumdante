import '@fontsource-variable/bricolage-grotesque';
import './style.css';
import { DEFAULT_SEQUENCE, NOTE_NAMES, SHAPES, bestCapo, fingerMoves, parseSequence, transpose } from './chords.js';
import { Follower } from './follower.js';
import { canShareTab, listenToSong, readSong, startDemo, startMicrophone } from './audio.js';
import { TEXT, currentLanguage, firstLanguage, say, setLanguage, store, stored, t } from './i18n.js';
import { SongPlayer } from './player.js';
import { FINGER_COLORS, Stage } from './stage.js';

const $ = (id) => document.getElementById(id);
const address = new URLSearchParams(location.search);
let sequence = parseSequence(address.get('kunci')) ?? DEFAULT_SEQUENCE; // nama bentuk jari, bukan bunyinya
let capo = Math.min(11, Math.max(0, Math.round(+address.get('capo')) || 0));
let follower = new Follower(sequence);

setLanguage(firstLanguage());
say('message', 'welcome');

await document.fonts.load('800 96px "Bricolage Grotesque Variable"', '1234').catch(() => {});
const stage = new Stage($('stage'));

// --- Deretan kunci ---
const cards = new Map();
let place = 0; // posisi tampilan; terus bertambah walaupun urutannya berulang
let morphTimer = 0;
let liveChords = null; // kunci yang terdengar selama mendengarkan lagu
const chordAt = (p) => (liveChords ? liveChords[p] : sequence[((p % sequence.length) + sequence.length) % sequence.length]);

function miniDiagram(name) {
  const y = (s) => 62 - s * 11;
  const top = Math.max(...SHAPES[name].frets);
  const skip = top > 4 ? top - 4 : 0; // kunci di fret tinggi: gambar mulai dari fret itu
  const px = (f) => 16 + (f - skip - 0.5) * 24;
  const lines = [0, 1, 2, 3, 4, 5].map((s) => `<path d="M16 ${y(s)}H112"/>`).join('');
  const frets = [0, 1, 2, 3, 4].map((f) => `<path d="M${16 + f * 24} 7V62" stroke-width="${f || skip ? 1.4 : 4}"/>`).join('');
  const dots = SHAPES[name].fingers
    .map((f) => `<path d="M${px(f.fret)} ${y(f.from)}V${y(f.to) - 0.01}" stroke="${FINGER_COLORS[f.finger]}" stroke-width="12" stroke-linecap="round"/>`)
    .join('');
  const nut = SHAPES[name].frets
    .map((f, s) =>
      f === 0
        ? `<circle cx="7" cy="${y(s)}" r="3"/>`
        : f === null
          ? `<path d="M4.5 ${y(s) - 2.5}l5 5m0-5l-5 5"/>`
          : '',
    )
    .join('');
  const place = skip ? `<text x="28" y="78" text-anchor="middle" font-size="12" letter-spacing="0" fill="currentColor" stroke="none">${skip + 1}</text>` : '';
  return `<svg viewBox="0 0 116 ${skip ? 80 : 70}" fill="none" stroke="currentColor" stroke-width="1.4">${lines}${frets}${dots}${nut}${place}</svg>`;
}

function layoutCards(instant) {
  for (let p = place - 1; p <= place + 2; p++) {
    if (cards.has(p) || (p < 0 && place === 0) || !chordAt(p)) continue;
    const el = document.createElement('div');
    el.className = 'card';
    el.innerHTML = chordAt(p) + miniDiagram(chordAt(p));
    el.dataset.slot = instant ? p - place : p < place ? '-2' : '2';
    $('rail').append(el);
    el.getBoundingClientRect(); // supaya geser masuknya ikut beranimasi
    cards.set(p, el);
  }
  for (const [p, el] of cards) {
    const slot = p - place;
    if (Math.abs(slot) > 2) {
      el.remove();
      cards.delete(p);
      continue;
    }
    el.dataset.slot = slot;
    el.classList.remove('ringing');
  }
}

function describeMove(from, to) {
  const moves = fingerMoves(from, to);
  const strings = (n) => SHAPES[to].fingers.find((f) => f.finger === n);
  return { ...moves, flatten: moves.flatten.map((finger) => ({ finger, strings: strings(finger).to - strings(finger).from + 1 })) };
}

function showTarget({ instant = false } = {}) {
  clearTimeout(morphTimer);
  morphTimer = 0;
  const from = stage.chord;
  const name = chordAt(place);
  layoutCards(instant);
  stage.setChord(name, { instant });
  if (from && from !== name) say('hint', 'moves', describeMove(from, name));
  else say('hint');
  say('live', 'chord', name);
  showBeats();
}

function showBeats() {
  if (example) return showStrokes();
  const n = Math.min(4, follower.strumsPerChord);
  const box = $('beats');
  while (box.children.length < n) box.append(document.createElement('i'));
  while (box.children.length > n) box.lastChild.remove();
  const done = follower.phase === 'play' ? Math.ceil((follower.strums / follower.strumsPerChord) * n) : 0;
  [...box.children].forEach((el, i) => el.classList.toggle('on', i < done));
}

const ring = (strength) => {
  cards.get(place)?.classList.add('ringing');
  stage.strum(strength);
};

/** Terapkan kejadian dari Follower ke layar. */
function apply(events) {
  for (const e of events) {
    if (e.type === 'hit' || (e.type === 'target' && e.manual)) {
      if (morphTimer) showTarget();
    }
    if (e.type === 'target' && (e.early || e.manual)) {
      place += e.delta ?? 1;
      showTarget();
    } else if (e.type === 'target') {
      // Genjrengan terakhir: biarkan menyala sebentar, baru jari pindah.
      [...$('beats').children].forEach((el) => el.classList.add('on'));
      place += 1;
      morphTimer = setTimeout(showTarget, 220);
    } else if (e.type === 'hit') {
      ring(1);
      showBeats();
    } else if (e.type === 'strum') {
      ring(0.7);
      showBeats();
    } else if (e.type === 'extra') {
      stage.strum(0.35);
    } else if (e.type === 'miss') {
      stage.nudge();
    }
  }
}

function step(delta) {
  if (example) return example.skip(delta);
  if (liveChords || !$('result').hidden) return;
  apply(follower.step(delta).map((e) => ({ ...e, delta })));
}

// --- Mendengarkan ---
let session = null;
let wakeLock = null;
let heardName = null;
let heardFrames = 0;
let quietFrames = 0;
const stats = { strum: 0, delay: null };

/** Dengan capo, bentuk G berbunyi lebih tinggi; skor diganti namanya supaya cocok dengan bentuk jari. */
function byShape(scores) {
  if (!scores || !capo) return scores;
  return Object.fromEntries(Object.keys(scores).map((name) => [name, scores[transpose(name, capo)]]));
}

function onFrame(raw, listener) {
  const frame = { ...raw, scores: byShape(raw.scores) };
  const events = follower.update(frame);
  if (frame.strum) stats.strum = frame.time;
  if (events.some((e) => e.type === 'hit')) stats.delay = Math.round((frame.time - stats.strum) * 1000);
  apply(events);

  $('level').style.transform = `scaleX(${Math.min(1, Math.sqrt(frame.level) * 2.6)})`;
  const ranked = frame.scores && Object.entries(frame.scores).sort((a, b) => b[1] - a[1]);
  const best = ranked && ranked[0][1] > 0.72 ? ranked[0][0] : null;
  heardFrames = best && best === heardName ? heardFrames + 1 : 0;
  heardName = best;
  quietFrames = frame.active ? 0 : quietFrames + 1;
  if (heardFrames === 6) {
    const cents = Math.round(listener.tuningCents);
    say('heard', 'heard', best, Math.abs(cents) > 30 ? cents : 0);
  } else if (quietFrames === 120) {
    say('heard', 'waiting', follower.target);
  }

  if (!$('debug').hidden && Math.round(frame.time * 47) % 4 === 0) {
    const bars = frame.chroma ? NOTE_NAMES.map((n, i) => `${n}${'▁▂▃▄▅▆▇█'[Math.min(7, Math.floor(frame.chroma[i] * 10))]}`).join(' ') : null;
    say('debug', 'debug', {
      bars,
      ranked: ranked ? ranked.slice(0, 4).map(([n, s]) => `${n} ${s.toFixed(2)}`).join('   ') : '-',
      target: follower.target,
      strums: `${follower.strums}/${follower.strumsPerChord}`,
      delay: stats.delay ?? '-',
      cents: listener.tuningCents.toFixed(0),
    });
  }
}

function resetView() {
  clearTimeout(morphTimer);
  morphTimer = 0;
  follower.reset();
  for (const el of cards.values()) el.remove();
  cards.clear();
  place = 0;
  stage.chord = null;
  showTarget({ instant: true });
}

function stop(...message) {
  session?.stop();
  session = null;
  wakeLock?.release().catch(() => {});
  wakeLock = null;
  $('debug').hidden = true;
  $('detail').setAttribute('aria-pressed', 'false');
  showPanel(song ? 'result' : 'start');
  if (message.length) say(song ? 'result-message' : 'message', ...message);
}

function showPanel(id) {
  for (const panel of ['start', 'find', 'listening', 'result', 'example', 'running']) $(panel).hidden = panel !== id;
}

const keepAwake = async () => {
  wakeLock = (await navigator.wakeLock?.request('screen').catch(() => null)) ?? null;
};

/** Teks untuk kesalahan yang dikenal, atau pesan aslinya. */
const explain = (error) => (error.name in TEXT.en ? [error.name] : ['noSound', error.message]);

async function begin(starter) {
  $('play').disabled = $('demo').disabled = $('play-song').disabled = $('play-chords').disabled = true;
  try {
    resetView();
    session = await starter({
      onFrame,
      onEnd: (message) => stop(message),
      sequence,
      capo,
    });
    showPanel('running');
    say('heard', 'waiting', follower.target, capo);
    await keepAwake();
  } catch (error) {
    console.error(error);
    stop(...explain(error));
  } finally {
    $('play').disabled = $('demo').disabled = $('play-song').disabled = $('play-chords').disabled = false;
  }
}

// --- Mencari kunci dari lagu ---
const LONGEST = 12 * 60; // detik
let search = null; // { worker, source }
let song = null; // hasil SongListener; nama kuncinya sesuai bunyi lagu

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function endSearch() {
  search?.source?.stop();
  search?.worker.terminate();
  search = null;
}

function goHome(...message) {
  endSearch();
  song = null;
  liveChords = null;
  wakeLock?.release().catch(() => {});
  wakeLock = null;
  resetView();
  showPanel('start');
  if (message.length) say('message', ...message);
}

function showHeard(name) {
  if (!name || liveChords.at(-1) === name) return;
  liveChords.push(name);
  place = liveChords.length - 1;
  layoutCards(false);
  stage.setChord(name);
  ring(0.8);
  say('live', 'heard', name);
}

/** Unduh dan siapkan pengenal kunci selagi pemain memilih sumber lagunya. */
function prepareWorker() {
  const worker = new Worker(new URL('./song-worker.js', import.meta.url), { type: 'module' });
  let ready = false;
  worker.onmessage = ({ data }) => {
    if (search?.worker !== worker) return;
    if (data.type === 'ready') {
      ready = search.ready = true;
    } else if (data.type === 'heard') {
      if (liveChords) showHeard(data.name);
    } else if (data.type === 'progress') {
      say('song-status', 'working');
      $('song-level').style.transform = `scaleX(${data.part})`;
    } else if (data.type === 'result') {
      showResult(data);
    } else if (data.type === 'error' && !search.started) {
      endSearch(); // dicoba lagi saat sumbernya dipilih
    } else if (data.type === 'error') {
      goHome(...(ready ? ['failed', data.message] : ['noDownload']));
    }
  };
  worker.onerror = () => search?.worker === worker && goHome('noWorker');
  worker.postMessage({ type: 'load', model: new URL(`${import.meta.env.BASE_URL}model/btc.onnx`, document.baseURI).href });
  search = { worker, source: null, ready: false, started: false };
}

function startWorker(sampleRate, live) {
  if (!search) prepareWorker();
  search.started = true;
  search.worker.postMessage({ type: 'start', sampleRate, live });
  return search.worker;
}

/** Kosongkan layar untuk menampilkan kunci lagu yang terdengar. */
function openListening(...status) {
  clearTimeout(morphTimer);
  morphTimer = 0;
  for (const el of cards.values()) el.remove();
  cards.clear();
  liveChords = [];
  place = 0;
  stage.clear();
  $('beats').replaceChildren();
  say('hint');
  $('song-level').style.transform = 'scaleX(0)';
  say('song-status', ...status);
  showPanel('listening');
}

function finishListening() {
  if (!search?.source) return;
  search.source.stop();
  search.source = null;
  $('done').hidden = true;
  say('song-status', search.ready ? 'working' : 'loading');
  search.worker.postMessage({ type: 'finish' });
}

async function hear(from) {
  let seconds = 0;
  let rate = 48000;
  try {
    const source = await listenToSong(from, {
      onStart(sampleRate) {
        rate = sampleRate;
        startWorker(sampleRate, true);
        openListening(...(search.ready ? ['listening', '0:00'] : ['loading']));
        $('done').hidden = false;
      },
      onBlock(samples) {
        if (!search?.source) return;
        let energy = 0;
        for (const v of samples) energy += v * v;
        const level = Math.sqrt(energy / samples.length);
        $('song-level').style.transform = `scaleX(${Math.min(1, Math.sqrt(level) * 1.9)})`;
        seconds += samples.length / rate;
        if (search.ready) say('song-status', 'listening', clock(seconds));
        search.worker.postMessage({ type: 'audio', samples }, [samples.buffer]);
        if (seconds > LONGEST) finishListening();
      },
      onEnd: finishListening,
    });
    if (!search?.started) return source.stop(); // dibatalkan selagi dibuka
    search.source = source;
    await keepAwake();
  } catch (error) {
    if (search?.started) goHome();
    // Menutup jendela pilihan tab bukan kesalahan.
    if (from === 'tab' && error.name === 'NotAllowedError') return;
    console.error(error);
    say('find-message', ...explain(error));
    showPanel('find');
  }
}

async function openFile(file) {
  openListening('opening');
  $('done').hidden = true;
  try {
    const { samples, sampleRate } = await readSong(file);
    if ($('listening').hidden) return; // dibatalkan
    const worker = startWorker(sampleRate, false);
    say('song-status', search.ready ? 'working' : 'loading');
    worker.postMessage({ type: 'audio', samples: samples.slice(0, LONGEST * sampleRate) });
    worker.postMessage({ type: 'finish' });
  } catch (error) {
    console.error(error);
    goHome();
    say('find-message', ...explain(error));
    showPanel('find');
  }
}

/** Pakai lagu hasil pencarian sebagai urutan yang dimainkan. */
function useSong() {
  sequence = song.chords.map((c) => transpose(c.name, -capo));
  follower = new Follower(sequence);
  const query = new URLSearchParams({ kunci: sequence.join(',') });
  if (capo) query.set('capo', capo);
  history.replaceState(null, '', `?${query}`);
}

function showResult({ chords, strums, tuning }) {
  endSearch();
  liveChords = null;
  if (!chords.length) return goHome('nothing');
  song = { chords, strums, tuning };
  capo = bestCapo(chords.map((c) => c.name));
  $('capo').value = capo;
  useSong();
  resetView();
  drawResult();
  showPanel('result');
}

function drawResult() {
  picked = null;
  $('fix').hidden = true;
  const unsure = song.chords.filter((c) => c.sure < 0.7).length;
  say('result-message', 'found', song.chords.length, unsure);
  $('chords').replaceChildren(
    ...song.chords.map((c, i) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.textContent = sequence[i];
      button.classList.toggle('unsure', c.sure < 0.7);
      if (c.sure < 0.7) button.setAttribute('aria-label', t('unsure', sequence[i]));
      button.addEventListener('click', () => pick(i));
      item.append(button);
      return item;
    }),
  );
}

let picked = null; // nomor kunci yang sedang diperiksa

/** Tampilkan satu kunci di leher gitar beserta pilihan penggantinya. */
function pick(i) {
  picked = i;
  follower.jump(i);
  place = i;
  for (const el of cards.values()) el.remove();
  cards.clear();
  showTarget({ instant: true });
  [...$('chords').children].forEach((li, n) => li.firstChild.setAttribute('aria-pressed', String(n === i)));
  const chord = song.chords[i];
  $('fix').replaceChildren(
    t('replace', clock(chord.start)),
    ...chord.options.map((name) => {
      const button = document.createElement('button');
      button.textContent = transpose(name, -capo);
      button.addEventListener('click', () => {
        chord.options = [chord.name, ...chord.options.filter((o) => o !== name)].slice(0, 3);
        chord.name = name;
        chord.sure = 1;
        // Dua kunci yang sama berurutan cukup satu.
        song.chords = song.chords.filter((c, n, all) => n === 0 || c.name !== all[n - 1].name);
        useSong();
        drawResult();
        pick(song.chords.includes(chord) ? song.chords.indexOf(chord) : Math.max(0, i - 1));
      });
      return button;
    }),
  );
  $('fix').hidden = false;
}

// --- Contoh: gitar memainkan lagunya sendiri ---
let example = null; // SongPlayer
const ARROW = '<svg viewBox="0 0 16 22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v17M2.5 13.5L8 19l5.5-5.5"/></svg>';
const AT_ONCE = 8; // arah genjrengan yang ditampilkan sekaligus
let strokes = []; // genjrengan di kunci yang sedang tampil
let strokesDone = 0;

/** Arah tiap genjrengan di kunci ini; yang sudah dibunyikan menyala. */
function showStrokes() {
  const page = Math.floor(Math.max(0, strokesDone - 1) / AT_ONCE) * AT_ONCE;
  $('beats').replaceChildren(
    ...strokes.slice(page, page + AT_ONCE).map((s, i) => {
      const el = document.createElement('b');
      el.innerHTML = ARROW;
      el.classList.toggle('up', s.up);
      el.classList.toggle('on', page + i < strokesDone);
      return el;
    }),
  );
}

function startExample() {
  resetView();
  $('beats').replaceChildren();
  showPanel('example');
  const length = song.chords.at(-1).end;
  $('seek').max = length.toFixed(1);
  $('tempo').value = 1;
  $('repeat').setAttribute('aria-pressed', 'false');
  say('pause', 'pause');
  let shown = '';
  const playing = {
    onChord(i) {
      const moved = i !== place;
      strokes = example.strums.filter((s) => s.chord === i);
      strokesDone = strokes.filter((s) => s.time < example.time - 0.02).length;
      place = i;
      if (moved) showTarget();
      else showStrokes();
    },
    onStrum(s) {
      if (s.chord === place) strokesDone = strokes.indexOf(s) + 1;
      cards.get(place)?.classList.add('ringing');
      stage.strum(0.35 + 0.65 * s.gain, s.up);
      showStrokes();
    },
    onTime(time) {
      if (!seeking) $('seek').value = time;
      const now = clock(Math.min(time, length));
      if (now === shown) return;
      shown = now;
      say('example-time', 'clock', now, clock(length));
    },
    onEnd() {
      stopExample();
      say('result-message', 'yourTurn');
    },
  };
  example = new SongPlayer({ strums: song.strums, chords: song.chords, names: sequence, cents: (capo + song.tuning) * 100 }, playing);
  example.start();
  keepAwake();
}

function stopExample() {
  example?.stop();
  example = null;
  wakeLock?.release().catch(() => {});
  wakeLock = null;
  resetView();
  showPanel('result');
}

async function pauseExample() {
  const paused = !example.paused;
  say('pause', paused ? 'resume' : 'pause');
  await example.setPaused(paused);
}

let seeking = false;
$('play-chords').addEventListener('click', startExample);
$('example-done').addEventListener('click', stopExample);
$('pause').addEventListener('click', pauseExample);
$('tempo').addEventListener('change', () => example.setSpeed(+$('tempo').value));
$('repeat').addEventListener('click', () => {
  const on = $('repeat').getAttribute('aria-pressed') !== 'true';
  $('repeat').setAttribute('aria-pressed', String(on));
  example.repeat(on ? example.chord : null);
});
$('seek').addEventListener('input', () => {
  seeking = true;
  example.seek(+$('seek').value);
  if (example.loop) example.repeat(example.chord);
});
$('seek').addEventListener('change', () => (seeking = false));

for (let n = 0; n <= 11; n++) $('capo').append(new Option('', n));
$('capo').addEventListener('change', () => {
  capo = +$('capo').value;
  useSong();
  resetView();
  drawResult();
});
$('search').addEventListener('click', () => {
  say('find-message', 'source');
  $('from-tab').hidden = !canShareTab();
  showPanel('find');
  if (!search) prepareWorker();
});
$('from-mic').addEventListener('click', () => hear('mic'));
$('from-tab').addEventListener('click', () => hear('tab'));
$('from-file').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', () => {
  const [file] = $('file').files;
  $('file').value = '';
  if (file) openFile(file);
});
$('done').addEventListener('click', finishListening);
$('play-song').addEventListener('click', () => begin(startMicrophone));
for (const button of document.querySelectorAll('[data-home]')) button.addEventListener('click', () => goHome());

// --- Bahasa dan warna ---
function labelPreferences() {
  for (const span of $('language').children) span.classList.toggle('on', span.lang === currentLanguage());
  for (const option of $('capo').options) option.textContent = +option.value ? t('fret', option.value) : t('noCapo');
  const label = t(document.documentElement.dataset.theme === 'dark' ? 'toLight' : 'toDark');
  $('theme').setAttribute('aria-label', label);
  $('theme').title = label;
  $('language').title = t('otherLanguage');
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue('--spruce').trim();
  labelPreferences();
}

$('language').addEventListener('click', () => {
  const next = currentLanguage() === 'id' ? 'en' : 'id';
  store('strumdante-language', next);
  setLanguage(next);
  labelPreferences();
  if (song) {
    const open = picked;
    drawResult();
    if (open !== null && !$('result').hidden) pick(open);
  }
});
let themeChosen = false;
$('theme').addEventListener('click', () => {
  themeChosen = true;
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  store('strumdante-theme', next);
  setTheme(next);
});
// Selama belum dipilih sendiri, warnanya mengikuti pengaturan perangkat.
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
  if (!themeChosen && !stored('strumdante-theme')) setTheme(e.matches ? 'dark' : 'light');
});
setTheme(document.documentElement.dataset.theme);

$('play').addEventListener('click', () => begin(startMicrophone));
$('demo').addEventListener('click', () => begin(startDemo));
$('stop').addEventListener('click', () => stop());
$('detail').addEventListener('click', () => {
  $('debug').hidden = !$('debug').hidden;
  $('detail').setAttribute('aria-pressed', String(!$('debug').hidden));
});
$('stage').addEventListener('click', () => (example ? pauseExample() : step(1)));
addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLButtonElement && (e.key === ' ' || e.key === 'Enter')) return;
  if (e.target.matches?.('input, select')) return;
  if (example && e.key === ' ') {
    e.preventDefault();
    pauseExample();
    return;
  }
  // PageDown dan PageUp adalah tombol yang dikirim pedal Bluetooth pada umumnya.
  const delta = { ' ': 1, ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
  if (!delta) return;
  e.preventDefault();
  step(delta);
});

showTarget({ instant: true });
