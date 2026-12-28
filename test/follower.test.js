import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SEQUENCE as SEQ } from '../src/chords.js';
import { follow, renderStrums, song } from './helpers.js';

const twice = [...SEQ, ...SEQ];
const names = (hits) => hits.map((h) => h.chord).join(' ');

test('mengikuti dua putaran, 1 sampai 8 genjrengan per kunci', () => {
  for (const [per, beat] of [[1, 2.4], [2, 1.0], [4, 0.6], [8, 0.3]]) {
    const { hits } = follow(renderStrums(song(twice, { per, beat, upDown: per === 8 }), { noise: 0.002 }), SEQ);
    assert.equal(names(hits), twice.join(' '), `${per} genjrengan`);
  }
});

test('kunci dikenali kurang dari 0,35 detik setelah digenjreng', () => {
  const strums = song(twice);
  const { hits } = follow(renderStrums(strums, { noise: 0.002 }), SEQ);
  const delays = hits.map((h, i) => h.time - strums[i * 4].time);
  assert.ok(Math.max(...delays) < 0.35, delays.map((d) => d.toFixed(2)).join(' '));
});

test('berhenti lama: layar menunggu', () => {
  const strums = [...song(['Am', 'F']), ...song(['C', 'G'], { start: 12 })];
  const { hits, events } = follow(renderStrums(strums, { noise: 0.002 }), SEQ);
  assert.equal(names(hits), SEQ.join(' '));
  assert.equal(events.filter((e) => e.time > 6.5 && e.time < 11.9).length, 0);
});

test('kunci salah tidak memajukan layar', () => {
  // Setelah Am seharusnya F; pemain malah memainkan Em, D, E.
  const { hits, events } = follow(renderStrums(song(['Am', 'Em', 'D', 'E']), { noise: 0.002 }), SEQ);
  assert.equal(names(hits), 'Am');
  assert.ok(events.some((e) => e.type === 'miss'));
});

test('sasaran berikutnya sudah tampil sebelum dimainkan', () => {
  const strums = song(SEQ);
  const { events } = follow(renderStrums(strums, { noise: 0.002 }), SEQ);
  const target = events.find((e) => e.type === 'target');
  assert.equal(target.index, 1);
  assert.ok(target.time < strums[4].time);
});

test('menyesuaikan diri dengan 2 genjrengan per kunci', () => {
  const { follower } = follow(renderStrums(song(twice, { per: 2, beat: 1 }), { noise: 0.002 }), SEQ);
  assert.equal(follower.strumsPerChord, 2);
});

test('kunci sama berurutan dihitung dari genjrengan', () => {
  const seq = ['C', 'C', 'G', 'Am'];
  const { hits } = follow(renderStrums(song(seq), { noise: 0.002 }), seq);
  assert.equal(names(hits), seq.join(' '));
});

test('satu nada tunggal seperti suara orang tidak memajukan layar', () => {
  const rate = 48000;
  for (const base of [110, 130.8, 174.6, 220, 261.6]) {
    const voice = Float32Array.from({ length: rate * 4 }, (_, i) => {
      const t = i / rate;
      const on = t % 1 < 0.7 && t > 0.5 ? Math.min(1, (t % 1) * 30) : 0;
      const f = base * (1 + 0.006 * Math.sin(2 * Math.PI * 5 * t));
      let v = 0;
      for (let h = 1; h <= 10; h++) v += Math.sin(2 * Math.PI * f * h * t) / h;
      return v * on * 0.08;
    });
    for (const seq of [SEQ, ['F', 'C', 'G', 'Am'], ['C', 'G', 'Am', 'F']]) {
      assert.equal(follow(voice, seq).hits.length, 0, `${base} Hz, ${seq[0]}`);
    }
  }
});

test('pindah manual maju dan mundur', () => {
  const { follower } = follow(new Float32Array(4096), SEQ);
  follower.step(-1);
  assert.equal(follower.target, 'G');
  follower.step(1);
  assert.equal(follower.target, 'Am');
});
