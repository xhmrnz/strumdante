import test from 'node:test';
import assert from 'node:assert/strict';
import { NOTE_NAMES, SHAPES, bestCapo, fingerMoves, midiNotes, parseSequence, transpose } from '../src/chords.js';

test('tiap bentuk berisi tepat nada kuncinya, dan jari cocok dengan fret', () => {
  for (const [name, { frets, fingers }] of Object.entries(SHAPES)) {
    const minor = name.endsWith('m');
    const root = NOTE_NAMES.indexOf(minor ? name.slice(0, -1) : name);
    const expected = [root, root + (minor ? 3 : 4), root + 7].map((n) => n % 12).sort();
    assert.deepEqual([...new Set(midiNotes(name).map((m) => m % 12))].sort(), expected, name);
    const pressed = Array(6).fill(0);
    for (const f of fingers) for (let s = f.from; s <= f.to; s++) pressed[s] = f.fret;
    assert.deepEqual(pressed, frets.map((f) => f ?? 0), name);
  }
});

test('semua kunci mayor dan minor punya bentuk yang bisa dijangkau', () => {
  for (const n of NOTE_NAMES) {
    for (const name of [n, `${n}m`]) {
      const pressed = SHAPES[name].frets.filter((f) => f);
      assert.ok(Math.max(...pressed) - Math.min(...pressed) <= 3 && Math.max(...pressed) <= 8, name);
    }
  }
});

test('capo membuat kunci sulit menjadi bentuk terbuka', () => {
  const song = ['G#', 'D#', 'Fm', 'C#']; // bunyi yang sama dengan G D Em C di capo 1
  const capo = bestCapo(song);
  assert.equal(capo, 1);
  assert.deepEqual(song.map((c) => transpose(c, -capo)), ['G', 'D', 'Em', 'C']);
  assert.equal(bestCapo(['G', 'D', 'Em', 'C']), 0);
});

test('petunjuk perpindahan jari', () => {
  assert.deepEqual(fingerMoves('Am', 'C'), { stay: [1, 2], flatten: [], move: [3], lift: [] });
  assert.deepEqual(fingerMoves('Am', 'F'), { stay: [], flatten: [1], move: [2, 3], lift: [] });
  assert.deepEqual(fingerMoves('C', 'Em').lift, [1]);
});

test('urutan kunci dari alamat halaman', () => {
  assert.deepEqual(parseSequence('Em,C, G,D'), ['Em', 'C', 'G', 'D']);
  assert.deepEqual(parseSequence('Bb,F#m'), ['A#', 'F#m']);
  assert.equal(parseSequence('Em,H7'), null);
  assert.equal(parseSequence(''), null);
});
