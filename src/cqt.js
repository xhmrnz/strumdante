// Constant-Q Transform: spektrum dengan 24 titik per oktaf, C1 sampai C7, seperti librosa.cqt.
// Model pengenal kunci dilatih dengan bentuk masukan ini, jadi angkanya harus sama dengan librosa.
// Tidak menyentuh API browser, supaya kode yang sama bisa diuji di Node.

import { createFFT } from './listener.js';

export const RATE = 11025;
export const HOP = 1024; // satu bingkai tiap ~93 ms
export const BINS = 144;
const PER_OCTAVE = 24;
const OCTAVES = BINS / PER_OCTAVE;
const C1 = 32.70319566257483;
const STEP = 2 ** (2 / PER_OCTAVE);
const Q = (STEP + 1) / (STEP - 1);

/** Mengubah laju sampel ke 11025 Hz, sepotong demi sepotong. */
export class Resampler {
  constructor(from) {
    this.ratio = from / RATE;
    this.half = Math.ceil(6 * Math.max(1, this.ratio));
    this.phases = 256;
    const cut = 0.36 / Math.max(1, this.ratio);
    this.table = Array.from({ length: this.phases + 1 }, (_, p) => {
      const h = Float32Array.from({ length: 2 * this.half }, (_, i) => {
        const t = i - this.half + 1 - p / this.phases;
        const sinc = Math.abs(t) < 1e-9 ? 2 * cut : Math.sin(2 * Math.PI * cut * t) / (Math.PI * t);
        return Math.abs(t) >= this.half ? 0 : sinc * (0.5 + 0.5 * Math.cos((Math.PI * t) / this.half));
      });
      const sum = h.reduce((a, b) => a + b);
      return h.map((v) => v / sum);
    });
    this.held = new Float32Array(this.half); // sampel sebelum awal dianggap sunyi
    this.at = this.half; // posisi sampel keluaran berikutnya di dalam `held`
  }

  push(samples) {
    const joined = new Float32Array(this.held.length + samples.length);
    joined.set(this.held);
    joined.set(samples, this.held.length);
    const out = [];
    for (; this.at + this.half + 1 < joined.length; this.at += this.ratio) {
      const base = Math.floor(this.at);
      const h = this.table[Math.round((this.at - base) * this.phases)];
      const from = base - this.half + 1;
      let v = 0;
      for (let i = 0; i < h.length; i++) v += joined[from + i] * h[i];
      out.push(v);
    }
    const drop = Math.max(0, Math.floor(this.at) - this.half);
    this.held = joined.slice(drop);
    this.at -= drop;
    return Float32Array.from(out);
  }
}

const HALF = 12;
const HALFBAND = (() => {
  const h = Float32Array.from({ length: 2 * HALF + 1 }, (_, i) => {
    const t = i - HALF;
    const sinc = t === 0 ? 0.5 : Math.sin(Math.PI * 0.5 * t) / (Math.PI * t);
    return sinc * (0.54 + 0.46 * Math.cos((Math.PI * t) / HALF));
  });
  const sum = h.reduce((a, b) => a + b);
  return h.map((v) => v / sum);
})();

function halve(x) {
  const out = new Float32Array(Math.ceil(x.length / 2));
  for (let n = 0; n < out.length; n++) {
    let v = 0;
    for (let k = -HALF; k <= HALF; k++) {
      const i = 2 * n + k;
      if (i >= 0 && i < x.length) v += x[i] * HALFBAND[k + HALF];
    }
    out[n] = v;
  }
  return out;
}

/** Tapis untuk satu oktaf. Tiap oktaf di bawahnya memakai tapis yang sama pada sinyal yang lajunya separuh. */
function filters(tuning) {
  return Array.from({ length: PER_OCTAVE }, (_, b) => {
    const freq = C1 * 2 ** (OCTAVES - 1 + b / PER_OCTAVE + tuning / 12);
    const length = (Q * RATE) / freq;
    const start = Math.floor(-length / 2);
    const n = Math.floor(length / 2) - start;
    const re = new Float32Array(n);
    const im = new Float32Array(n);
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n);
      sum += w;
      re[i] = w * Math.cos((2 * Math.PI * freq * (start + i)) / RATE);
      im[i] = w * Math.sin((2 * Math.PI * freq * (start + i)) / RATE);
    }
    return { start, re, im, scale: Math.sqrt(2 * length) / sum };
  });
}

/**
 * Hitung bingkai [from, to) dari sinyal 11025 Hz. `tuning`: selisih dari A=440 dalam setengah nada.
 * Hasil: logaritma magnitudo, BINS angka per bingkai.
 */
export function cqt(signal, { tuning = 0, from = 0, to = Math.floor(signal.length / HOP) + 1 } = {}) {
  const out = new Float32Array((to - from) * BINS);
  const bank = filters(tuning);
  let x = signal;
  for (let down = 0; down < OCTAVES; down++) {
    if (down) x = halve(x);
    const hop = HOP >> down;
    const row = BINS - PER_OCTAVE * (down + 1);
    const loud = Math.sqrt(2 ** down);
    for (let b = 0; b < PER_OCTAVE; b++) {
      const { start, re, im, scale } = bank[b];
      for (let t = from; t < to; t++) {
        const base = t * hop + start;
        const first = Math.max(0, -base);
        const last = Math.min(re.length, x.length - base);
        let r = 0;
        let i = 0;
        for (let k = first; k < last; k++) {
          const v = x[base + k];
          r += v * re[k];
          i += v * im[k];
        }
        out[(t - from) * BINS + row + b] = Math.log(Math.hypot(r, i) * scale * loud + 1e-6);
      }
    }
  }
  return out;
}

const WINDOW = 4096;
let fft = null;

/** Selisih penalaan lagu dari A=440, dalam setengah nada (-0,5 sampai 0,5). */
export function findTuning(signal) {
  fft ??= createFFT(WINDOW);
  const hop = Math.max(2048, Math.floor(signal.length / 400));
  const binHz = RATE / WINDOW;
  let re = 0;
  let im = 0;
  for (let at = 0; at + WINDOW <= signal.length; at += hop) {
    const mag = fft(signal, at);
    const lo = Math.ceil(120 / binHz);
    const hi = Math.floor(1600 / binHz);
    let max = 0;
    for (let i = lo; i <= hi; i++) if (mag[i] > max) max = mag[i];
    if (max < 1e-4) continue;
    for (let i = lo; i <= hi; i++) {
      if (mag[i] < max * 0.1 || mag[i] <= mag[i - 1] || mag[i] < mag[i + 1]) continue;
      const a = Math.log(mag[i - 1] + 1e-12);
      const b = Math.log(mag[i]);
      const c = Math.log(mag[i + 1] + 1e-12);
      const midi = 12 * Math.log2(((i + (0.5 * (a - c)) / (a - 2 * b + c || 1)) * binHz) / 440);
      const w = Math.sqrt(mag[i]);
      re += w * Math.cos(2 * Math.PI * midi);
      im += w * Math.sin(2 * Math.PI * midi);
    }
  }
  return re || im ? Math.atan2(im, re) / (2 * Math.PI) : 0;
}
