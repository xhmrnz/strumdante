// Lagu tiruan dengan jawaban yang diketahui: gitar, bas, drum, dan melodi mirip vokal.

import { renderStrums } from '../src/synth.js';
import { NOTE_NAMES } from '../src/chords.js';

export function randomizer(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Geser nama kunci sekian setengah nada. */
export const shift = (name, by) => {
  const minor = name.endsWith('m');
  const root = NOTE_NAMES.indexOf(minor ? name.slice(0, -1) : name);
  return NOTE_NAMES[(root + by + 24) % 12] + (minor ? 'm' : '');
};

/** progression: [[kunci bentuk, ketukan], ...]; `capo` menaikkan semuanya. */
export function band(progression, { bpm = 100, capo = 0, cents = 0, bass = 1, drums = 1, voice = 1, thin = false, noise = 0.001, seed = 1, sampleRate = 44100 } = {}) {
  const random = randomizer(seed);
  const beat = 60 / bpm;
  const strums = [];
  const truth = [];
  let t = 0.4;
  for (const [chord, beats] of progression) {
    truth.push({ name: shift(chord, capo), start: t, end: t + beats * beat });
    for (let b = 0; b < beats * 2; b++) {
      if (b % 2 === 1 && random() < 0.4) continue;
      strums.push({ chord, time: t + (b * beat) / 2, up: b % 2 === 1, gain: b % 2 ? 0.6 : 1 });
    }
    t += beats * beat;
  }
  const total = t + 0.6;
  const out = renderStrums(strums, { sampleRate, duration: total, cents: capo * 100 + cents, seed });
  const tone = (start, length, midi, gain, partials, vibrato = 0) => {
    const f = 440 * 2 ** ((midi - 69 + cents / 100) / 12);
    const amps = Array.from({ length: partials }, (_, h) => (0.5 + random()) / (h + 1) ** 1.2);
    let phase = 0;
    const from = Math.floor(start * sampleRate);
    const n = Math.floor(length * sampleRate);
    for (let i = 0; i < n && from + i < out.length; i++) {
      const s = i / sampleRate;
      phase += (2 * Math.PI * f * (1 + vibrato * Math.sin(2 * Math.PI * 5.5 * s))) / sampleRate;
      const env = Math.min(1, s / 0.02, (length - s) / 0.05) * gain;
      let v = 0;
      for (let h = 0; h < partials; h++) v += amps[h] * Math.sin(phase * (h + 1));
      out[from + i] += v * env;
    }
  };
  const hit = (start, length, gain, dull) => {
    let low = 0;
    const from = Math.floor(start * sampleRate);
    for (let i = 0; i < length * sampleRate && from + i < out.length; i++) {
      low += (random() * 2 - 1 - low) * dull;
      out[from + i] += low * gain * Math.exp((-5 * i) / (length * sampleRate));
    }
  };
  for (const c of truth) {
    const minor = c.name.endsWith('m');
    const root = NOTE_NAMES.indexOf(minor ? c.name.slice(0, -1) : c.name);
    const beats = Math.round((c.end - c.start) / beat);
    for (let b = 0; b < beats; b++) {
      const at = c.start + b * beat;
      const low = 28 + ((root - 4 + 12) % 12);
      if (bass) tone(at, beat * 0.9, b % 4 === 3 && random() < 0.5 ? low + 7 : low, 0.16 * bass, 5);
      if (drums) {
        hit(at, 0.12, (b % 2 ? 0.5 : 0.25) * drums, b % 2 ? 0.8 : 0.05);
        hit(at + beat / 2, 0.04, 0.15 * drums, 1);
      }
      if (voice) {
        // Melodi: kebanyakan nada kunci, sisanya nada lewat.
        const steps = random() < 0.65 ? [0, minor ? 3 : 4, 7] : [2, 5, 9, 10];
        tone(at, beat * 0.85, 60 + root + steps[Math.floor(random() * steps.length)] - (root > 6 ? 12 : 0), 0.14 * voice, 8, 0.008);
      }
    }
  }
  if (thin) {
    // Speaker HP: nada rendah hampir hilang.
    for (let pass = 0; pass < 2; pass++) {
      const a = Math.exp((-2 * Math.PI * 350) / sampleRate);
      let x = 0;
      let y = 0;
      for (let i = 0; i < out.length; i++) {
        y = a * (y + out[i] - x);
        x = out[i];
        out[i] = y;
      }
    }
  }
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  for (let i = 0; i < out.length; i++) out[i] = (out[i] / peak) * 0.7 + (random() * 2 - 1) * noise;
  return { audio: out, truth, total, strums };
}

/** Bagian waktu lagu yang kuncinya benar. */
export function overlap(truth, found) {
  let right = 0;
  let all = 0;
  for (const t of truth) {
    all += t.end - t.start;
    for (const f of found) if (f.name === t.name) right += Math.max(0, Math.min(t.end, f.end) - Math.max(t.start, f.start));
  }
  return right / all;
}
