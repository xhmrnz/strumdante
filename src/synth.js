// Gitar sintetis (Karplus-Strong). Dipakai untuk mode contoh di browser dan untuk pengujian.

import { SHAPES, OPEN_MIDI } from './chords.js';

function mulberry(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tambahkan satu petikan senar ke `out`, berhenti di `until`. */
function pluck(out, sampleRate, start, until, freq, gain, random) {
  const period = sampleRate / freq;
  const size = Math.floor(period - 0.5);
  const frac = period - 0.5 - size;
  const allpass = (1 - frac) / (1 + frac);
  const line = new Float32Array(size);
  const pick = Math.max(1, Math.floor(size * 0.18)); // petik dekat jembatan
  let smooth = 0;
  for (let i = 0; i < size; i++) {
    smooth += ((random() * 2 - 1) - smooth) * 0.55;
    line[i] = smooth;
  }
  const raw = line.slice();
  for (let i = 0; i < size; i++) line[i] = raw[i] - raw[(i + size - pick) % size];
  const decay = 0.9985 ** (110 / freq);
  let pos = 0;
  let prev = 0;
  let apIn = 0;
  let apOut = 0;
  const fade = Math.floor(sampleRate * 0.012);
  const end = Math.min(out.length, until);
  for (let n = start; n < end; n++) {
    const v = line[pos];
    const left = end - n;
    out[n] += v * gain * (left < fade ? left / fade : 1);
    const lp = decay * 0.5 * (v + prev);
    prev = v;
    apOut = allpass * (lp - apOut) + apIn;
    apIn = lp;
    line[pos] = apOut;
    pos = (pos + 1) % size;
  }
}

/**
 * Bunyikan daftar genjrengan menjadi satu rekaman mono.
 * strums: [{ time, chord, up?, gain?, frets? }]; dawai lama teredam saat genjrengan berikutnya datang.
 */
export function renderStrums(strums, { sampleRate = 48000, duration, cents = 0, noise = 0, seed = 1, spread = 0.009 } = {}) {
  const random = mulberry(seed);
  const total = Math.ceil((duration ?? strums.at(-1).time + 2) * sampleRate);
  const out = new Float32Array(total);
  strums.forEach((s, i) => {
    const frets = s.frets ?? SHAPES[s.chord].frets;
    const strings = frets.map((f, n) => [f, n]).filter(([f]) => f !== null);
    if (s.up) strings.reverse();
    strings.forEach(([fret, n], k) => {
      const at = Math.floor((s.time + k * spread) * sampleRate);
      const next = strums[i + 1] ? Math.floor((strums[i + 1].time + k * spread) * sampleRate) : total;
      const freq = 440 * 2 ** ((OPEN_MIDI[n] + fret - 69 + cents / 100) / 12);
      pluck(out, sampleRate, at, next, freq, (s.gain ?? 1) * 0.11 * (0.8 + random() * 0.4), random);
    });
  });
  if (noise) for (let i = 0; i < total; i++) out[i] += (random() * 2 - 1) * noise;
  return out;
}

let plucks = 0;

/** Satu genjrengan sepanjang `seconds`, untuk dibunyikan langsung. */
export function renderStrum({ chord, up, gain, seconds, cents, sampleRate }) {
  return renderStrums([{ chord, up, gain, time: 0 }], { sampleRate, duration: seconds, cents, seed: ++plucks });
}
