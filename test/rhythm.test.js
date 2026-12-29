import test from 'node:test';
import assert from 'node:assert/strict';
import { RATE, Resampler } from '../src/cqt.js';
import { transpose } from '../src/chords.js';
import { readRhythm } from '../src/rhythm.js';
import { SongListener } from '../src/song.js';
import { renderStrum, renderStrums } from '../src/synth.js';
import { band, overlap } from './band.js';
import { run } from './model.js';

const POP = [['Am', 4], ['F', 4], ['C', 4], ['G', 4]];
const low = (audio, rate = 44100) => new Resampler(rate).push(audio);

/** Berapa genjrengan asli yang terbaca, paling jauh 50 ms. */
const found = (real, read) => real.filter((r) => read.some((s) => s.time > r.time - 0.05 && s.time < r.time + 0.08)).length;

for (const [name, options, share] of [
  ['gitar saja', { bass: 0, drums: 0, voice: 0 }, 0.97],
  ['gitar dan vokal', { bass: 0, drums: 0 }, 0.85],
  ['band lengkap', {}, 0.7],
]) {
  test(`genjrengan terbaca: ${name}`, () => {
    const song = band(POP, { ...options, bpm: 96, seed: 4 });
    const read = readRhythm(low(song.audio), song.truth.map((c) => ({ ...c })));
    assert.ok(found(song.strums, read) / song.strums.length >= share, `${found(song.strums, read)} dari ${song.strums.length}`);
    assert.ok(read.length <= song.strums.length * 1.15, `${read.length} terbaca, aslinya ${song.strums.length}`);
    for (const [i, s] of read.entries()) {
      assert.ok(s.gain > 0 && s.gain < 1.2 && s.end > s.time);
      if (i) assert.ok(s.time > read[i - 1].time && read[i - 1].end <= s.time + 1e-9);
    }
  });
}

test('keras pelan, arah, dan senar yang diredam ikut terbaca', () => {
  const strums = Array.from({ length: 24 }, (_, i) => ({ chord: 'G', time: 0.5 + i * 0.3, up: i % 2 === 1, gain: i % 2 ? 0.45 : 1 }));
  const audio = renderStrums(strums, { sampleRate: RATE, duration: 9 });
  const read = readRhythm(audio, [{ name: 'G', start: 0.45, end: 8 }]).filter((s) => s.time < 4.5);
  assert.equal(read.length, 14);
  assert.ok(read.every((s, i) => s.up === (i % 2 === 1)));
  assert.ok(read.every((s, i) => !i || (s.up ? s.gain < read[i - 1].gain * 0.85 : true)));

  const cut = renderStrums([0.5, 1.5, 2.5, 3.5, 4.5].map((time) => ({ chord: 'C', time })), { sampleRate: RATE, duration: 6 });
  cut.fill(0, Math.round(1.9 * RATE), Math.round(2.49 * RATE));
  const [, second, third] = readRhythm(cut, [{ name: 'C', start: 0.4, end: 6 }]);
  assert.ok(Math.abs(second.end - 1.9) < 0.06, `${second.end}`);
  assert.ok(third.end > 3.4);
});

test('kunci tanpa genjrengan tetap dimainkan', () => {
  const quiet = renderStrums([0.5, 1, 1.5, 2].map((time) => ({ chord: 'C', time })), { sampleRate: RATE, duration: 2.4 });
  const signal = new Float32Array(6 * RATE);
  signal.set(quiet);
  const chords = [{ name: 'C', start: 0.45, end: 2.4 }, { name: 'G', start: 2.6, end: 5 }];
  const read = readRhythm(signal, chords);
  assert.ok(read.some((s) => s.time >= chords[1].start && s.time < chords[1].end));
});

test('contoh yang dimainkan punya kunci, nada, dan tempo yang sama dengan rekamannya', async () => {
  const song = band([...POP, ...POP], { bpm: 88, capo: 2, cents: -25, seed: 9 });
  const first = new SongListener(44100, run);
  first.push(song.audio);
  const result = await first.finish();
  const cents = (2 + result.tuning) * 100;
  // Sama seperti pemutar di browser: tiap genjrengan dibuat sendiri, lalu ditaruh di waktunya.
  const audio = new Float32Array(Math.ceil((song.total + 1) * 44100));
  for (const s of result.strums) {
    const chord = transpose(result.chords.findLast((c) => c.start <= s.time + 1e-6).name, -2);
    const part = renderStrum({ chord, up: s.up, gain: s.gain, seconds: s.end - s.time + 0.03, cents, sampleRate: 44100 });
    const at = Math.round(s.time * 44100);
    for (let i = 0; i < part.length && at + i < audio.length; i++) audio[at + i] += part[i];
  }
  const second = new SongListener(44100, run);
  second.push(audio);
  const copy = await second.finish();
  assert.deepEqual(copy.chords.map((c) => c.name), song.truth.map((c) => c.name));
  assert.ok(overlap(song.truth, copy.chords) > 0.93);
  assert.ok(Math.abs(copy.tuning - result.tuning) < 0.06, `${result.tuning} ${copy.tuning}`);
  assert.ok(found(result.strums, copy.strums) / result.strums.length > 0.9);
});
