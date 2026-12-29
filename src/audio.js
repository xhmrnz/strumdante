// Sumber suara. Untuk bermain: mikrofon atau gitar contoh. Untuk mencari kunci lagu: mikrofon, tab browser, atau file.

import { Listener } from './listener.js';
import { renderStrums } from './synth.js';

async function openCapture(onBlock) {
  const context = new AudioContext({ latencyHint: 'interactive' });
  await context.resume();
  await context.audioWorklet.addModule(`${import.meta.env.BASE_URL}capture-worklet.js`);
  // Satu kanal: suara stereo digabung oleh browser.
  const node = new AudioWorkletNode(context, 'capture', { numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit' });
  node.port.onmessage = ({ data }) => onBlock(data);
  const close = () => {
    node.port.onmessage = null;
    context.close();
  };
  return { context, node, close };
}

/**
 * Buka sumber suara dan perekamnya bersamaan. Kalau berurutan, awal lagu hilang selagi perekamnya disiapkan.
 * `onStart` dipanggil sebelum suara pertama masuk.
 */
async function capture(openStream, { onStart, onBlock, onEnd }) {
  const [source, recorder] = await Promise.allSettled([openStream(), openCapture(onBlock)]);
  const stopTracks = () => source.value?.getTracks().forEach((t) => t.stop());
  const stop = () => {
    stopTracks();
    recorder.value?.close();
  };
  try {
    if (source.reason) throw source.reason;
    if (recorder.reason) throw recorder.reason;
    const { context, node } = recorder.value;
    onStart(context.sampleRate);
    const [track] = source.value.getAudioTracks();
    context.createMediaStreamSource(new MediaStream([track])).connect(node);
    track.addEventListener('ended', onEnd);
    return { stop };
  } catch (error) {
    stop();
    throw error;
  }
}

// Penyaring untuk suara orang merusak bunyi gitar dan musik, jadi semuanya dimatikan.
const RAW = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };

const fail = (name) => Object.assign(new Error(name), { name });

async function openMicrophone() {
  if (!navigator.mediaDevices?.getUserMedia) throw fail('NotSecure');
  return navigator.mediaDevices.getUserMedia({ audio: RAW });
}

export const canShareTab = () => Boolean(navigator.mediaDevices?.getDisplayMedia) && !matchMedia('(pointer: coarse)').matches;

async function openTab() {
  // Browser mewajibkan gambar ikut diminta; gambarnya tidak dipakai.
  const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: RAW, selfBrowserSurface: 'exclude', systemAudio: 'include' });
  if (stream.getAudioTracks().length) return stream;
  stream.getTracks().forEach((t) => t.stop());
  throw fail('NoTabAudio');
}

/** Dengarkan lagu dari mikrofon atau tab browser; tiap potongan suara dikirim ke `onBlock`. */
export const listenToSong = (source, handlers) => capture(source === 'tab' ? openTab : openMicrophone, handlers);

/** Isi sebuah file lagu sebagai suara mono. */
export async function readSong(file) {
  const sampleRate = 22050;
  const context = new OfflineAudioContext(1, 1, sampleRate);
  let audio;
  try {
    audio = await context.decodeAudioData(await file.arrayBuffer());
  } catch {
    throw fail('BadFile');
  }
  const samples = new Float32Array(audio.length);
  for (let c = 0; c < audio.numberOfChannels; c++) {
    const channel = audio.getChannelData(c);
    for (let i = 0; i < samples.length; i++) samples[i] += channel[i] / audio.numberOfChannels;
  }
  return { samples, sampleRate };
}

export function startMicrophone({ onFrame, onEnd }) {
  let listener;
  return capture(openMicrophone, {
    onStart: (sampleRate) => (listener = new Listener(sampleRate)),
    onBlock: (block) => onFrame(listener.push(block), listener),
    onEnd: () => onEnd('micLost'),
  });
}

/** Contoh: satu putaran biasa, berhenti sebentar sebelum kunci ketiga, lalu satu putaran lebih cepat. */
export async function startDemo({ onFrame, onEnd, sequence, capo }) {
  const { context, node, close } = await openCapture((block) => onFrame(listener.push(block), listener));
  const listener = new Listener(context.sampleRate);
  const strums = [];
  let time = 0.8;
  const play = (chord, count, beat) => {
    for (let i = 0; i < count; i++) {
      strums.push({ chord, time, up: i % 2 === 1, gain: i % 2 ? 0.7 : 1 });
      time += beat;
    }
  };
  const part = sequence.slice(0, 16); // lagu panjang cukup dicontohkan awalnya
  part.forEach((chord, i) => {
    if (i === 2) time += 2.2;
    play(chord, 4, 0.62);
  });
  if (part.length === sequence.length) {
    sequence.forEach((chord) => play(chord, 2, 0.62));
    play(sequence[0], 1, 1);
  }

  const samples = renderStrums(strums, { sampleRate: context.sampleRate, noise: 0.0006, cents: capo * 100 });
  const buffer = context.createBuffer(1, samples.length, context.sampleRate);
  buffer.copyToChannel(samples, 0);
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(node);
  source.connect(context.destination);
  source.onended = () => onEnd('demoEnded');
  source.start();
  return {
    stop() {
      source.onended = null;
      source.stop();
      close();
    },
  };
}
