import test from 'node:test';
import assert from 'node:assert/strict';
import { BINS, RATE, Resampler, cqt, findTuning } from '../src/cqt.js';
import { SongListener } from '../src/song.js';
import { band, overlap } from './band.js';
import { run } from './model.js';

const tone = (freq, sampleRate, seconds) =>
  Float32Array.from({ length: sampleRate * seconds }, (_, i) => 0.3 * Math.sin((2 * Math.PI * freq * i) / sampleRate));

test('nada A jatuh di titik yang benar untuk tiap laju sampel, dan penalaannya terbaca', () => {
  for (const sampleRate of [22050, 44100, 48000]) {
    for (const cents of [0, 30]) {
      const resampler = new Resampler(sampleRate);
      const audio = tone(440 * 2 ** (cents / 1200), sampleRate, 3);
      const parts = [];
      for (let i = 0; i < audio.length; i += 1024) parts.push(...resampler.push(audio.subarray(i, i + 1024)));
      const signal = Float32Array.from(parts);
      assert.ok(Math.abs(signal.length / RATE - 3) < 0.01);
      const tuning = findTuning(signal);
      assert.ok(Math.abs(tuning * 100 - cents) < 2, `${sampleRate} Hz: ${tuning * 100}`);
      const row = cqt(signal, { tuning, from: 15, to: 16 });
      assert.equal(row.indexOf(Math.max(...row)), 90); // C1 + 45 nada, dua titik per nada
      assert.equal(row.length, BINS);
    }
  }
});

const POP = [['Am', 4], ['F', 4], ['C', 4], ['G', 4]];
const FOLK = [['G', 4], ['D', 4], ['Em', 4], ['C', 2], ['D', 2]];

for (const [name, song, options] of [
  ['band lengkap dengan vokal', POP, { capo: 3, bpm: 92, seed: 5 }],
  ['speaker HP, sedikit fals', FOLK, { thin: true, noise: 0.004, cents: -30, bpm: 110, seed: 6 }],
  ['sangat pelan', POP, { drums: 0, seed: 7, quiet: 0.01 }],
]) {
  test(`kunci lagu ditemukan: ${name}`, async () => {
    const { audio, truth } = band([...song, ...song], options);
    const listener = new SongListener(44100, run);
    listener.push(audio.map((v) => v * (options.quiet ?? 1)));
    const { chords } = await listener.finish();
    assert.deepEqual(chords.map((c) => c.name), truth.map((c) => c.name));
    assert.ok(overlap(truth, chords) > 0.93);
    assert.ok(chords.every((c) => c.sure > 0.5 && c.options.length === 3 && !c.options.includes(c.name)));
  });
}

test('kunci terbaca langsung selagi lagu berjalan', async () => {
  const { audio, truth } = band([...POP, ...POP], { bpm: 80, seed: 8 });
  const listener = new SongListener(44100, run);
  let right = 0;
  let all = 0;
  for (let i = 0; i + 22050 <= audio.length; i += 22050) {
    listener.push(audio.subarray(i, i + 22050));
    const name = await listener.now();
    const at = listener.seconds - 0.6;
    const real = truth.find((c) => at > c.start + 0.3 && at < c.end - 0.3);
    if (!real) continue;
    all++;
    if (real.name === name) right++;
  }
  assert.ok(right / all > 0.9, `${right} dari ${all}`);
});

test('sunyi dan rekaman yang terlalu pendek tidak menghasilkan kunci', async () => {
  for (const seconds of [0, 0.5, 5]) {
    const listener = new SongListener(48000, run);
    listener.push(new Float32Array(48000 * seconds));
    assert.equal(await listener.now(), null);
    assert.deepEqual((await listener.finish()).chords, []);
  }
});
