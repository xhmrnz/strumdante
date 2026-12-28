// Mengubah potongan suara menjadi "bingkai": ada genjrengan atau tidak, dan seberapa mirip dengan tiap kunci.
// Tidak menyentuh API browser, supaya kode yang sama bisa diuji di Node.

import { normalize, scoreChords } from './chords.js';

export const HOP = 1024;
const LONG = 8192; // ~170 ms: cukup teliti untuk membedakan nada
const SHORT = 1024; // ~21 ms: cukup cepat untuk menangkap genjrengan

function hann(n) {
  return Float32Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
}

/** FFT radix-2; mengembalikan magnitudo n/2 bin pertama. */
export function createFFT(n) {
  const cos = Float32Array.from({ length: n / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / n));
  const sin = Float32Array.from({ length: n / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / n));
  const bits = Math.log2(n);
  const rev = Uint32Array.from({ length: n }, (_, i) => {
    let r = 0;
    for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b);
    return r;
  });
  const win = hann(n);
  const re = new Float32Array(n);
  const im = new Float32Array(n);
  const mag = new Float32Array(n / 2);
  return (input, offset = 0) => {
    for (let i = 0; i < n; i++) {
      re[rev[i]] = input[offset + i] * win[i];
      im[i] = 0;
    }
    for (let size = 2; size <= n; size *= 2) {
      const half = size / 2;
      const step = n / size;
      for (let start = 0; start < n; start += size) {
        for (let k = 0; k < half; k++) {
          const c = cos[k * step];
          const s = sin[k * step];
          const a = start + k;
          const b = a + half;
          const tr = re[b] * c + im[b] * s;
          const ti = im[b] * c - re[b] * s;
          re[b] = re[a] - tr;
          im[b] = im[a] - ti;
          re[a] += tr;
          im[a] += ti;
        }
      }
    }
    for (let i = 0; i < n / 2; i++) mag[i] = (Math.hypot(re[i], im[i]) * 4) / n;
    return mag;
  };
}

export class Listener {
  constructor(sampleRate) {
    this.sampleRate = sampleRate;
    this.buffer = new Float32Array(LONG);
    this.longFFT = createFFT(LONG);
    this.shortFFT = createFFT(SHORT);
    this.prevShort = new Float32Array(SHORT / 2);
    this.samples = 0;
    this.noise = 0.0015; // perkiraan derau ruangan
    this.fluxMean = 0;
    this.lastStrum = -1;
    this.tuneRe = 0;
    this.tuneIm = 0;
  }

  /** Selisih penalaan gitar dari A=440, dalam sen. */
  get tuningCents() {
    return Math.hypot(this.tuneRe, this.tuneIm) < 1e-6
      ? 0
      : (Math.atan2(this.tuneIm, this.tuneRe) / (2 * Math.PI)) * 100;
  }

  /** Masukkan tepat HOP sampel, dapat satu bingkai. */
  push(block) {
    this.buffer.copyWithin(0, HOP);
    this.buffer.set(block, LONG - HOP);
    this.samples += HOP;
    const time = this.samples / this.sampleRate;

    let energy = 0;
    for (const s of block) energy += s * s;
    const level = Math.sqrt(energy / HOP);
    // Turun cepat, naik sangat pelan dan terbatas: gitar yang terus berbunyi tidak boleh dianggap derau.
    if (level < this.noise) this.noise += (level - this.noise) * 0.1;
    else this.noise = Math.min(0.01, this.noise * 1.0005);
    const active = level > Math.max(0.002, this.noise * 2.5);

    const strum = this.#detectStrum(time, active);
    let chroma = null;
    let scores = null;
    if (active) {
      chroma = this.#chroma();
      if (chroma) scores = scoreChords(chroma);
    }
    return { time, level, active, strum, chroma, scores };
  }

  #detectStrum(time, active) {
    const mag = this.shortFFT(this.buffer, LONG - SHORT);
    let flux = 0;
    const top = Math.min(mag.length, Math.floor((5000 * SHORT) / this.sampleRate));
    for (let i = 2; i < top; i++) {
      const v = Math.log1p(1000 * mag[i]);
      flux += Math.max(0, v - this.prevShort[i]);
      this.prevShort[i] = v;
    }
    flux /= top - 2;
    const hit = active && flux > Math.max(0.27, this.fluxMean * 2) && time - this.lastStrum > 0.12;
    this.fluxMean += (Math.min(flux, 0.25) - this.fluxMean) * 0.03; // dibatasi supaya genjrengan tidak ikut terhitung
    if (hit) this.lastStrum = time;
    return hit;
  }

  #chroma() {
    const mag = this.longFFT(this.buffer);
    const binHz = this.sampleRate / LONG;
    const lo = Math.ceil(75 / binHz);
    const hi = Math.min(mag.length - 2, Math.floor(1700 / binHz));
    let max = 0;
    for (let i = lo; i <= hi; i++) if (mag[i] > max) max = mag[i];
    if (max < 1e-5) return null;

    const peaks = [];
    for (let i = lo; i <= hi; i++) {
      if (mag[i] < max * 0.025 || mag[i] <= mag[i - 1] || mag[i] < mag[i + 1]) continue;
      const a = Math.log(mag[i - 1] + 1e-12);
      const b = Math.log(mag[i] + 1e-12);
      const c = Math.log(mag[i + 1] + 1e-12);
      const shift = (0.5 * (a - c)) / (a - 2 * b + c || 1);
      peaks.push({ freq: (i + shift) * binHz, mag: mag[i], own: mag[i] });
    }
    // Kurangi bagian yang hanya nada ikutan (harmonik) dari nada lebih rendah,
    // supaya satu nada tunggal, misalnya suara orang, tidak terbaca sebagai kunci.
    for (let i = 0; i < peaks.length; i++) {
      for (let j = i + 1; j < peaks.length; j++) {
        const ratio = peaks[j].freq / peaks[i].freq;
        const n = Math.round(ratio);
        if (n >= 2 && n <= 8 && Math.abs(ratio / n - 1) < 0.012) {
          peaks[j].own -= peaks[i].own * (n === 2 ? 0.5 : 0.8);
        }
      }
      if (peaks[i].own < 0) peaks[i].own = 0;
    }

    let re = 0;
    let im = 0;
    for (const p of peaks) {
      p.midi = 69 + 12 * Math.log2(p.freq / 440);
      const w = Math.sqrt(p.own);
      re += w * Math.cos(2 * Math.PI * p.midi);
      im += w * Math.sin(2 * Math.PI * p.midi);
    }
    this.tuneRe += (re - this.tuneRe) * 0.03;
    this.tuneIm += (im - this.tuneIm) * 0.03;
    const offset = this.tuningCents / 100;

    const chroma = new Float32Array(12);
    for (const p of peaks) {
      const m = p.midi - offset;
      const nearest = Math.round(m);
      const off = m - nearest;
      // Nada dasar kunci gitar ada di bawah ~600 Hz; di atas itu hampir semuanya nada ikutan.
      const weight = 1 / (1 + (p.freq / 550) ** 3);
      chroma[((nearest % 12) + 12) % 12] += weight * Math.sqrt(p.own) * Math.exp(-((off / 0.3) ** 2));
    }
    return normalize(chroma);
  }
}
