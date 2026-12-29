import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TEXT } from '../src/i18n.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('kedua bahasa punya teks yang sama lengkapnya', () => {
  assert.deepEqual(Object.keys(TEXT.en), Object.keys(TEXT.id));
  for (const [key, text] of Object.entries(TEXT.id)) {
    assert.equal(typeof TEXT.en[key], typeof text, key);
    if (typeof text === 'function') assert.equal(TEXT.en[key].length, text.length, key);
    else assert.ok(text && TEXT.en[key], key);
  }
});

test('semua teks yang dipakai halaman ada di daftar', () => {
  const html = read('../index.html');
  const code = read('../src/main.js') + read('../src/audio.js');
  const used = [
    ...[...html.matchAll(/data-(?:t|label)="(\w+)"/g)].map((m) => m[1]),
    ...[...code.matchAll(/\bsay\('[\w-]+', '(\w+)'/g)].map((m) => m[1]),
    ...[...code.matchAll(/\b(?:t|goHome|onEnd|fail)\('(\w+)'/g)].map((m) => m[1]),
  ];
  assert.ok(used.length > 30);
  for (const key of used) assert.ok(key in TEXT.en, key);
});

test('petunjuk jari dalam kedua bahasa', () => {
  const moves = { stay: [1], flatten: [], move: [2, 3], lift: [] };
  assert.equal(TEXT.id.moves(moves), 'Jari 1 tetap, jari 2 dan 3 pindah');
  assert.equal(TEXT.en.moves(moves), 'Finger 1 stays, fingers 2 and 3 move');
  const flat = { stay: [], flatten: [{ finger: 1, strings: 2 }], move: [], lift: [4] };
  assert.equal(TEXT.en.moves(flat), 'Finger 1 lies flat across 2 strings, finger 4 lifts');
});
