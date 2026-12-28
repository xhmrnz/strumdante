// Bentuk kunci gitar dan template bunyinya.
// Senar diberi indeks 0 = E rendah ... 5 = e tinggi. Fret 0 = lepas, null = tidak dibunyikan.

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'E'];
export const OPEN_MIDI = [40, 45, 50, 55, 59, 64];

const shape = (frets, fingers) => ({
  frets,
  // [jari, fret, senar awal, senar akhir]; senar akhir berbeda berarti satu jari menekan beberapa senar
  fingers: fingers.map(([finger, fret, from, to = from]) => ({ finger, fret, from, to })),
});

const x = null;
export const SHAPES = {
  Am: shape([x, 0, 2, 2, 1, 0], [[1, 1, 4], [2, 2, 2], [3, 2, 3]]),
  F: shape([x, x, 3, 2, 1, 1], [[1, 1, 4, 5], [2, 2, 3], [3, 3, 2]]),
  C: shape([x, 3, 2, 0, 1, 0], [[1, 1, 4], [2, 2, 2], [3, 3, 1]]),
  G: shape([3, 2, 0, 0, 0, 3], [[1, 2, 1], [2, 3, 0], [3, 3, 5]]),
  Em: shape([0, 2, 2, 0, 0, 0], [[2, 2, 1], [3, 2, 2]]),
  E: shape([0, 2, 2, 1, 0, 0], [[1, 1, 3], [2, 2, 1], [3, 2, 2]]),
  Dm: shape([x, x, 0, 2, 3, 1], [[1, 1, 5], [2, 2, 3], [3, 3, 4]]),
  D: shape([x, x, 0, 2, 3, 2], [[1, 2, 3], [2, 2, 5], [3, 3, 4]]),
  A: shape([x, 0, 2, 2, 2, 0], [[1, 2, 2], [2, 2, 3], [3, 2, 4]]),
};

export const DEFAULT_SEQUENCE = ['Am', 'F', 'C', 'G'];

/** "Am, F, C" -> daftar kunci; mengembalikan null kalau ada kunci yang belum punya bentuk. */
export function parseSequence(text) {
  const names = (text || '').split(/[\s,|-]+/).filter(Boolean);
  return names.length && names.every((n) => Object.hasOwn(SHAPES, n)) ? names : null;
}

export function midiNotes(name) {
  return SHAPES[name].frets.flatMap((f, s) => (f === null ? [] : [OPEN_MIDI[s] + f]));
}

/** Jari mana yang tetap dan mana yang pindah saat berganti kunci. */
export function fingerMoves(from, to) {
  const before = new Map(SHAPES[from].fingers.map((f) => [f.finger, f]));
  const stay = [];
  const move = [];
  const lift = [];
  const flatten = []; // tetap di tempat, tapi rebah menekan senar tambahan
  for (const f of SHAPES[to].fingers) {
    const b = before.get(f.finger);
    if (b && b.fret === f.fret && b.from === f.from) (f.to > b.to ? flatten : stay).push(f.finger);
    else move.push(f.finger);
    before.delete(f.finger);
  }
  lift.push(...before.keys());
  return { stay, flatten, move, lift };
}

// --- Template bunyi: 24 kunci mayor/minor ---
const HARMONIC_DECAY = 0.35;

function triadTemplate(root, minor) {
  const v = new Float32Array(12);
  for (const interval of [0, minor ? 3 : 4, 7]) {
    for (let h = 1; h <= 5; h++) {
      const pc = Math.round(root + interval + 12 * Math.log2(h)) % 12;
      v[pc] += HARMONIC_DECAY ** (h - 1);
    }
  }
  return normalize(v);
}

export function normalize(v) {
  let sum = 0;
  for (const a of v) sum += a * a;
  const n = Math.sqrt(sum) || 1;
  return v.map((a) => a / n);
}

export const TEMPLATES = NOTE_NAMES.flatMap((n, root) => [
  { name: n, vec: triadTemplate(root, false) },
  { name: `${n}m`, vec: triadTemplate(root, true) },
]);

export function scoreChords(chroma) {
  const scores = {};
  for (const { name, vec } of TEMPLATES) {
    let dot = 0;
    for (let i = 0; i < 12; i++) dot += chroma[i] * vec[i];
    scores[name] = dot;
  }
  return scores;
}
