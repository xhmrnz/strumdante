import '@fontsource-variable/bricolage-grotesque';
import './style.css';
import { DEFAULT_SEQUENCE, NOTE_NAMES, SHAPES, fingerMoves, parseSequence } from './chords.js';
import { Follower } from './follower.js';
import { startDemo, startMicrophone } from './audio.js';
import { FINGER_COLORS, Stage } from './stage.js';

const $ = (id) => document.getElementById(id);
const sequence = parseSequence(new URLSearchParams(location.search).get('kunci')) ?? DEFAULT_SEQUENCE;
const follower = new Follower(sequence);

await document.fonts.load('800 96px "Bricolage Grotesque Variable"', '1234').catch(() => {});
const stage = new Stage($('stage'));

// --- Deretan kunci ---
const cards = new Map();
let place = 0; // posisi tampilan; terus bertambah walaupun urutannya berulang
let morphTimer = 0;
const chordAt = (p) => sequence[((p % sequence.length) + sequence.length) % sequence.length];

function miniDiagram(name) {
  const y = (s) => 62 - s * 11;
  const px = (f) => 16 + (f - 0.5) * 24;
  const lines = [0, 1, 2, 3, 4, 5].map((s) => `<path d="M16 ${y(s)}H112"/>`).join('');
  const frets = [0, 1, 2, 3, 4].map((f) => `<path d="M${16 + f * 24} 7V62" stroke-width="${f ? 1.4 : 4}"/>`).join('');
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
  return `<svg viewBox="0 0 116 70" fill="none" stroke="currentColor" stroke-width="1.4">${lines}${frets}${dots}${nut}</svg>`;
}

function layoutCards(instant) {
  for (let p = place - 1; p <= place + 2; p++) {
    if (cards.has(p) || (p < 0 && place === 0)) continue;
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
  const list = (n) => (n.length > 1 ? `${n.slice(0, -1).join(', ')} dan ${n.at(-1)}` : n[0]);
  const { stay, flatten, move, lift } = fingerMoves(from, to);
  const parts = [];
  const add = (fingers, verb) => fingers.length && parts.push(`${parts.length ? 'jari' : 'Jari'} ${list(fingers)} ${verb}`);
  add(stay, 'tetap');
  add(flatten, 'rebah menekan 2 senar');
  add(move, 'pindah');
  add(lift, 'angkat');
  return parts.join(', ');
}

function showTarget({ instant = false } = {}) {
  clearTimeout(morphTimer);
  morphTimer = 0;
  const from = stage.chord;
  const name = chordAt(place);
  layoutCards(instant);
  stage.setChord(name, { instant });
  $('hint').textContent = from && from !== name ? describeMove(from, name) : '';
  $('live').textContent = `Kunci ${name}`;
  showBeats();
}

function showBeats() {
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
  apply(follower.step(delta).map((e) => ({ ...e, delta })));
}

// --- Mendengarkan ---
let session = null;
let wakeLock = null;
let heardName = null;
let heardFrames = 0;
let quietFrames = 0;
const stats = { strum: 0, delay: null };

function onFrame(frame, listener) {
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
    const tuning = Math.abs(cents) > 30 ? `, senar ${cents > 0 ? 'terlalu tinggi' : 'terlalu rendah'} ${Math.abs(cents)} sen` : '';
    $('heard').textContent = `Terdengar ${best}${tuning}`;
  } else if (quietFrames === 120) {
    $('heard').textContent = `Menunggu ${follower.target}`;
  }

  if (!$('debug').hidden && Math.round(frame.time * 47) % 4 === 0) {
    const bars = frame.chroma ? NOTE_NAMES.map((n, i) => `${n}${'▁▂▃▄▅▆▇█'[Math.min(7, Math.floor(frame.chroma[i] * 10))]}`).join(' ') : 'sepi';
    $('debug').textContent =
      `Nada    ${bars}\n` +
      `Mirip   ${ranked ? ranked.slice(0, 4).map(([n, s]) => `${n} ${s.toFixed(2)}`).join('   ') : '-'}\n` +
      `Sasaran ${follower.target}   genjrengan ${follower.strums}/${follower.strumsPerChord}   jeda deteksi ${stats.delay ?? '-'} ms   penalaan ${listener.tuningCents.toFixed(0)} sen`;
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

function stop(message) {
  session?.stop();
  session = null;
  wakeLock?.release().catch(() => {});
  wakeLock = null;
  $('running').hidden = true;
  $('debug').hidden = true;
  $('detail').setAttribute('aria-pressed', 'false');
  $('start').hidden = false;
  if (message) $('message').textContent = message;
}

const MIC_ERRORS = {
  NotAllowedError: 'Mikrofon belum diizinkan. Buka izin situs di bilah alamat, izinkan mikrofon, lalu coba lagi.',
  NotFoundError: 'Mikrofon tidak ditemukan. Pasang mikrofon, lalu coba lagi.',
  NotReadableError: 'Mikrofon sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu coba lagi.',
};

async function begin(starter) {
  $('play').disabled = $('demo').disabled = true;
  try {
    resetView();
    session = await starter({
      onFrame,
      onEnd: (message) => stop(message),
      sequence,
    });
    $('start').hidden = true;
    $('running').hidden = false;
    $('heard').textContent = `Menunggu ${follower.target}`;
    wakeLock = (await navigator.wakeLock?.request('screen').catch(() => null)) ?? null;
  } catch (error) {
    console.error(error);
    stop(MIC_ERRORS[error.name] ?? `Suara tidak bisa dibuka: ${error.message}`);
  } finally {
    $('play').disabled = $('demo').disabled = false;
  }
}

$('play').addEventListener('click', () => begin(startMicrophone));
$('demo').addEventListener('click', () => begin(startDemo));
$('stop').addEventListener('click', () => stop());
$('detail').addEventListener('click', () => {
  $('debug').hidden = !$('debug').hidden;
  $('detail').setAttribute('aria-pressed', String(!$('debug').hidden));
});
$('stage').addEventListener('click', () => step(1));
addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLButtonElement && (e.key === ' ' || e.key === 'Enter')) return;
  // PageDown dan PageUp adalah tombol yang dikirim pedal Bluetooth pada umumnya.
  const delta = { ' ': 1, ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
  if (!delta) return;
  e.preventDefault();
  step(delta);
});

showTarget({ instant: true });
