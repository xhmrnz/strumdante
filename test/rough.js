// Kondisi yang lebih mirip ruangan sungguhan. Tetap suara sintetis, bukan bukti untuk gitar asli.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SEQUENCE as SEQ, SHAPES } from '../src/chords.js';
import { follow, renderStrums, song } from './helpers.js';

const twice = [...SEQ, ...SEQ];

function highpass(audio, hz, rate) {
  const k = 1 / (1 + (2 * Math.PI * hz) / rate);
  let px = 0;
  let py = 0;
  return audio.map((v) => {
    py = k * (py + v - px);
    px = v;
    return py;
  });
}

function reverb(audio, rate) {
  const out = audio.slice();
  for (const [ms, g] of [[29, 0.45], [47, 0.38], [71, 0.3], [113, 0.22]]) {
    const d = Math.floor((ms / 1000) * rate);
    for (let i = d; i < out.length; i++) out[i] += audio[i - d] * g;
  }
  return out;
}

export const CONDITIONS = {
  bersih: (a) => a,
  'nada rendah hilang seperti mikrofon HP': (a, r) => highpass(a, 250, r),
  gema: reverb,
  pelan: (a) => a.map((v) => v * 0.2),
};

export function roughTest(name) {
  const apply = CONDITIONS[name];
  test(`mengikuti permainan: ${name}`, () => {
    let right = 0;
    let total = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const rate = seed % 2 ? 48000 : 44100;
      const strums = song(twice, { beat: 0.45 + seed * 0.05, upDown: seed > 3 });
      // Sesekali satu senar tidak berbunyi.
      strums.forEach((s, i) => {
        if ((i + seed) % 5) return;
        const frets = [...SHAPES[s.chord].frets];
        frets[1 + ((i + seed) % 4)] = null;
        s.frets = frets;
      });
      const audio = renderStrums(strums, { sampleRate: rate, cents: (seed - 3) * 10, seed, noise: 0.0008 });
      const { hits } = follow(apply(audio, rate), SEQ, { sampleRate: rate });
      twice.forEach((chord, i) => {
        total++;
        const at = strums[i * 4].time;
        if (hits.some((h) => h.chord === chord && h.time > at && h.time < at + 0.45)) right++;
      });
    }
    console.log(`${name}: ${right}/${total}`);
    assert.ok(right / total >= 0.95, `${right}/${total}`);
  });
}
