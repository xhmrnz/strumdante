// Pencari kunci lagu berjalan di sini, terpisah dari halaman, supaya layarnya tetap lancar.

import * as ort from 'onnxruntime-web/wasm';
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { BINS } from './cqt.js';
import { FRAMES, SongListener } from './song.js';

const EVERY = 0.3; // detik lagu di antara dua tebakan langsung

let session = null;
let song = null;
let live = false;
let guessedAt = 0;
let work = Promise.resolve();

async function run(input) {
  const { y } = await session.run({ x: new ort.Tensor('float32', input, [1, FRAMES, BINS]) });
  return y.data;
}

async function load(url) {
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = { wasm: new URL(wasm, self.location.href).href };
  const response = await fetch(url);
  if (!response.ok) throw new Error(`model tidak bisa diunduh (${response.status})`);
  session = await ort.InferenceSession.create(new Uint8Array(await response.arrayBuffer()), { logSeverityLevel: 3 });
}

async function guess() {
  if (!live || song.seconds - guessedAt < EVERY) return;
  guessedAt = song.seconds;
  const name = await song.now();
  if (live) postMessage({ type: 'heard', name });
}

/** Jalankan satu per satu, dan laporkan kalau gagal. */
const queue = (task) => {
  work = work.then(task).catch((error) => postMessage({ type: 'error', message: error.message }));
};

self.onmessage = ({ data }) => {
  if (data.type === 'start') {
    song = new SongListener(data.sampleRate, run);
    live = data.live;
  } else if (data.type === 'load') {
    queue(async () => {
      await load(data.model);
      postMessage({ type: 'ready' });
    });
  } else if (data.type === 'audio') {
    song.push(data.samples);
    queue(guess);
  } else if (data.type === 'finish') {
    live = false;
    queue(async () => postMessage({ type: 'result', ...(await song.finish((part) => postMessage({ type: 'progress', part }))) }));
  }
};
