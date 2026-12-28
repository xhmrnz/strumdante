import test from 'node:test';
import assert from 'node:assert/strict';
import { NOTE_NAMES, SHAPES, fingerMoves, midiNotes, parseSequence } from '../src/chords.js';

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

test('petunjuk perpindahan jari', () => {
  assert.deepEqual(fingerMoves('Am', 'C'), { stay: [1, 2], flatten: [], move: [3], lift: [] });
  assert.deepEqual(fingerMoves('Am', 'F'), { stay: [], flatten: [1], move: [2, 3], lift: [] });
  assert.deepEqual(fingerMoves('C', 'Em').lift, [1]);
});

test('urutan kunci dari alamat halaman', () => {
  assert.deepEqual(parseSequence('Em,C, G,D'), ['Em', 'C', 'G', 'D']);
  assert.equal(parseSequence('Em,H7'), null);
  assert.equal(parseSequence(''), null);
});
