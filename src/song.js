// Mencari kunci dari sebuah lagu: suara campuran (vokal, bas, drum, gitar) menjadi daftar kunci berurutan.
//
//   suara -> CQT -> model BTC (jaringan saraf, 170 jenis kunci) -> 24 kunci mayor/minor
//   -> tangga nada lagu -> Viterbi (urutan kunci yang paling masuk akal)
//
// Modelnya dijalankan lewat fungsi `run` dari luar, supaya kode ini bisa dipakai di browser dan di Node.

import { NOTE_NAMES } from './chords.js';
import { BINS, HOP, RATE, Resampler, cqt, findTuning } from './cqt.js';
import { readRhythm } from './rhythm.js';

export const FRAMES = 108; // panjang satu jendela model, ~10 detik
const CLASSES = 170;
const MEAN = -2.369753837585449; // rata-rata dan simpangan data latih model
const STD = 1.9627078771591187;
const QUIETEST = -4.3; // rekaman yang lebih pelan dari ini dikeraskan dulu

const CHANGE = 4; // biaya berganti kunci
const OUTSIDE = 1; // biaya kunci di luar tangga nada lagu
const SILENCE = 24; // nomor untuk "tidak ada kunci"; 0..23 = nada dasar * 2 + minor
const DOUBT = 0.1; // model terlalu sering menjawab "tidak ada kunci"
const SHORTEST = 4; // kunci yang lebih pendek dari ~0,4 detik dianggap nada lewat
export const SECONDS_PER_FRAME = HOP / RATE;

const nameOf = (state) => (state === SILENCE ? null : NOTE_NAMES[state >> 1] + (state & 1 ? 'm' : ''));

// Bagian mayor dari tiap jenis kunci keluaran model:
// min maj dim aug min6 maj6 min7 minmaj7 maj7 7 dim7 hdim7 sus2 sus4
const MAJOR_PART = [0, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 0, 0.6, 0.6];

/** Keluaran model (170 jenis) -> peluang 24 kunci mayor/minor + "tidak ada kunci". */
function toTriads(logits, frames) {
  const out = new Float32Array(frames * 25);
  for (let t = 0; t < frames; t++) {
    const row = logits.subarray(t * CLASSES, (t + 1) * CLASSES);
    const max = row.reduce((a, b) => Math.max(a, b), -Infinity);
    let sum = 0;
    for (const v of row) sum += Math.exp(v - max);
    for (let c = 0; c < 168; c++) {
      const p = Math.exp(row[c] - max) / sum;
      const root = Math.floor(c / 14);
      const major = MAJOR_PART[c % 14];
      out[t * 25 + root * 2] += p * major;
      out[t * 25 + root * 2 + 1] += p * (1 - major);
    }
    out[t * 25 + SILENCE] = ((Math.exp(row[168] - max) + Math.exp(row[169] - max)) / sum) * DOUBT;
  }
  return out;
}

const IN_SCALE = Array.from({ length: 12 }, (_, tonic) =>
  Array.from({ length: 25 }, (_, s) => {
    if (s === SILENCE) return true;
    const step = ((s >> 1) - tonic + 12) % 12;
    return s & 1 ? [2, 4, 9].includes(step) : [0, 4, 5, 7, 10].includes(step);
  }),
);

function findScale(probs, frames) {
  const total = new Float64Array(25);
  for (let t = 0; t < frames; t++) for (let s = 0; s < 25; s++) total[s] += probs[t * 25 + s];
  let best = 0;
  let least = Infinity;
  for (let tonic = 0; tonic < 12; tonic++) {
    let outside = -0.05 * total[tonic * 2];
    for (let s = 0; s < 24; s++) if (!IN_SCALE[tonic][s]) outside += total[s];
    if (outside < least) {
      least = outside;
      best = tonic;
    }
  }
  return best;
}

/** Urutan kunci yang paling masuk akal, satu nomor per bingkai. */
function bestPath(probs, frames) {
  const scale = IN_SCALE[findScale(probs, frames)];
  let score = new Float64Array(25);
  const back = [];
  for (let t = 0; t < frames; t++) {
    let top = 0;
    for (let s = 1; s < 25; s++) if (score[s] > score[top]) top = s;
    const next = new Float64Array(25);
    const from = new Uint8Array(25);
    for (let s = 0; s < 25; s++) {
      const jump = t > 0 && score[top] - CHANGE > score[s];
      from[s] = jump ? top : s;
      next[s] = (jump ? score[top] - CHANGE : score[s]) + Math.log(probs[t * 25 + s] + 1e-4) - (scale[s] ? 0 : OUTSIDE);
    }
    score = next;
    back.push(from);
  }
  const path = new Uint8Array(frames);
  let s = score.indexOf(Math.max(...score));
  for (let t = frames - 1; t >= 0; t--) {
    path[t] = s;
    s = back[t][s];
  }
  return path;
}

/** Potongan kunci { state, from, to } dari jalur; potongan yang terlalu pendek dilebur ke tetangganya. */
function toSegments(path) {
  let list = [];
  path.forEach((state, t) => {
    if (list.at(-1)?.state === state) list.at(-1).to = t + 1;
    else list.push({ state, from: t, to: t + 1 });
  });
  const merged = [];
  for (const s of list) {
    const last = merged.at(-1);
    if (last && (s.to - s.from < SHORTEST || last.state === s.state)) last.to = s.to;
    else merged.push(s);
  }
  return merged;
}

export class SongListener {
  /** `run`: menerima FRAMES x BINS angka, mengembalikan (Promise dari) FRAMES x 170 angka. */
  constructor(sampleRate, run) {
    this.resampler = new Resampler(sampleRate);
    this.run = run;
    this.signal = new Float32Array(RATE * 60);
    this.length = 0;
  }

  get seconds() {
    return this.length / RATE;
  }

  /** Masukkan suara mono, panjangnya bebas. */
  push(samples) {
    const more = this.resampler.push(samples);
    if (this.length + more.length > this.signal.length) {
      const bigger = new Float32Array(Math.max(this.signal.length * 2, this.length + more.length));
      bigger.set(this.signal.subarray(0, this.length));
      this.signal = bigger;
    }
    this.signal.set(more, this.length);
    this.length += more.length;
  }

  /** Jalankan model atas seluruh bingkai dengan jendela yang saling tumpang tindih. */
  async #recognise(features, frames, stride, onProgress) {
    let mean = 0;
    for (const v of features) mean += v;
    mean /= features.length;
    const gain = Math.max(0, QUIETEST - mean);
    const starts = [];
    for (let s = 0; s === 0 || s + FRAMES - stride < frames; s += stride) starts.push(s);
    if (frames > FRAMES) starts[starts.length - 1] = Math.min(starts.at(-1), frames - FRAMES);
    const sum = new Float32Array(frames * CLASSES);
    const weight = new Float32Array(frames);
    for (const [i, start] of starts.entries()) {
      const input = new Float32Array(FRAMES * BINS).fill(-MEAN / STD);
      const count = Math.min(FRAMES, frames - start);
      for (let k = 0; k < count * BINS; k++) input[k] = (features[start * BINS + k] + gain - MEAN) / STD;
      const output = await this.run(input);
      for (let t = 0; t < count; t++) {
        // Tepi jendela kurang tahu konteks, jadi suaranya lebih kecil.
        const w = 0.55 - 0.5 * Math.cos((2 * Math.PI * (t + 1)) / (FRAMES + 1));
        weight[start + t] += w;
        for (let c = 0; c < CLASSES; c++) sum[(start + t) * CLASSES + c] += w * output[t * CLASSES + c];
      }
      onProgress?.((i + 1) / starts.length);
    }
    for (let t = 0; t < frames; t++) for (let c = 0; c < CLASSES; c++) sum[t * CLASSES + c] /= weight[t];
    return toTriads(sum, frames);
  }

  #isSilent(frame, floor) {
    const mid = frame * HOP;
    const part = this.signal.subarray(Math.max(0, mid - HOP), Math.min(this.length, mid + HOP));
    let energy = 0;
    for (const v of part) energy += v * v;
    return Math.sqrt(energy / (part.length || 1)) < floor;
  }

  /** Kunci yang terdengar sekarang selagi lagu berjalan (terlambat sekitar setengah detik), atau null. */
  async now() {
    const last = Math.floor(this.length / HOP);
    if (last < 12) return null;
    const first = Math.max(0, last - FRAMES + 1);
    // Mulai lebih awal supaya nada bas di bingkai pertama terbaca utuh.
    const lead = Math.min(first, 8);
    const part = this.signal.subarray((first - lead) * HOP, this.length);
    this.tuning = findTuning(part);
    const frames = last - first + 1;
    const features = cqt(part, { tuning: this.tuning, from: lead, to: lead + frames });
    if (this.#isSilent(last - 3, 0.0015)) return null;
    const probs = await this.#recognise(features, frames, FRAMES);
    return nameOf(bestPath(probs, frames)[frames - 4]);
  }

  /**
   * Olah seluruh lagu.
   * Hasil: { chords: [{ name, start, end, sure, options }], strums, tuning }; `sure` 0..1, `options` = tebakan lain.
   * `strums`: lihat rhythm.js. `tuning`: selisih dari A=440, dalam setengah nada.
   */
  async finish(onProgress) {
    const signal = this.signal.subarray(0, this.length);
    if (this.seconds < 1) return { chords: [], strums: [], tuning: 0 };
    const tuning = findTuning(signal);
    const frames = Math.floor(signal.length / HOP) + 1;
    const probs = await this.#recognise(cqt(signal, { tuning }), frames, FRAMES / 2, onProgress);

    let energy = 0;
    for (const v of signal) energy += v * v;
    const floor = Math.max(0.0004, Math.sqrt(energy / signal.length) * 0.03);
    for (let t = 0; t < frames; t++) {
      if (!this.#isSilent(t, floor)) continue;
      probs.fill(0, t * 25, t * 25 + 25);
      probs[t * 25 + SILENCE] = 1;
    }

    const chords = [];
    for (const { state, from, to } of toSegments(bestPath(probs, frames))) {
      if (state === SILENCE) continue;
      const mean = new Float64Array(24);
      for (let t = from; t < to; t++) for (let s = 0; s < 24; s++) mean[s] += probs[t * 25 + s] / (to - from);
      const order = [...mean.keys()].sort((a, b) => mean[b] - mean[a]);
      const last = chords.at(-1);
      if (last?.name === nameOf(state)) {
        last.end = to * SECONDS_PER_FRAME;
        continue;
      }
      chords.push({
        name: nameOf(state),
        start: from * SECONDS_PER_FRAME,
        end: to * SECONDS_PER_FRAME,
        sure: mean[state],
        options: order.filter((s) => s !== state).slice(0, 3).map(nameOf),
      });
    }
    return { chords, strums: readRhythm(signal, chords), tuning };
  }
}
