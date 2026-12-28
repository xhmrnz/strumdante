import test from 'node:test';
import assert from 'node:assert/strict';
import { SHAPES } from '../src/chords.js';
import { frames, renderStrums, song } from './helpers.js';

const bestOf = (scores) => Object.entries(scores).sort((a, b) => b[1] - a[1])[0];

for (const cents of [0, -35, 40]) {
  test(`semua kunci dikenali, gitar meleset ${cents} sen`, () => {
    const wrong = [];
    for (const chord of Object.keys(SHAPES)) {
      // Dua genjrengan pemanasan supaya penalaan sempat terbaca.
      const audio = renderStrums(song([chord], { per: 3 }), { cents, noise: 0.002, seed: 7 });
      const f = frames(audio).out.filter((x) => x.time > 1.95 && x.time < 2.3 && x.scores);
      const ok = f.filter((x) => bestOf(x.scores)[0] === chord).length / f.length;
      if (!(ok > 0.8)) wrong.push(`${chord}: ${(ok * 100).toFixed(0)}% (${bestOf(f[5].scores)})`);
    }
    assert.deepEqual(wrong, []);
  });
}

test('genjrengan dihitung tepat, pelan maupun cepat', () => {
  for (const beat of [0.8, 0.5, 0.25]) {
    const strums = song(['Am', 'F', 'C', 'G'], { beat, upDown: true });
    const n = frames(renderStrums(strums, { noise: 0.002 })).out.filter((f) => f.strum).length;
    assert.equal(n, strums.length, `jeda ${beat} detik`);
  }
});

test('ruangan sepi dan derau tidak dianggap genjrengan', () => {
  const noise = Float32Array.from({ length: 48000 * 5 }, () => (Math.random() * 2 - 1) * 0.004);
  const out = frames(noise).out.filter((f) => f.time > 1);
  assert.equal(out.filter((f) => f.strum).length, 0);
});
