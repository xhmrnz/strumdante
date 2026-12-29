import { readFileSync } from 'node:fs';
import { InferenceSession, Tensor, env } from 'onnxruntime-web/wasm';
import { BINS } from '../src/cqt.js';
import { FRAMES } from '../src/song.js';

env.wasm.numThreads = 1;
env.logLevel = 'error';
const session = await InferenceSession.create(readFileSync(new URL('../public/model/btc.onnx', import.meta.url)), { logSeverityLevel: 3 });

/** Model yang sama dengan di browser, dijalankan di Node. */
export async function run(input) {
  const { y } = await session.run({ x: new Tensor('float32', input, [1, FRAMES, BINS]) });
  return y.data;
}
