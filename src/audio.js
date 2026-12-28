// Sumber suara: mikrofon sungguhan atau gitar contoh. Keduanya melewati jalur analisis yang sama.

import { Listener } from './listener.js';
import { renderStrums } from './synth.js';

async function openAnalyser(onFrame) {
  const context = new AudioContext({ latencyHint: 'interactive' });
  await context.resume();
  await context.audioWorklet.addModule(`${import.meta.env.BASE_URL}capture-worklet.js`);
  const node = new AudioWorkletNode(context, 'capture', { numberOfOutputs: 0 });
  const listener = new Listener(context.sampleRate);
  node.port.onmessage = ({ data }) => onFrame(listener.push(data), listener);
  const close = () => {
    node.port.onmessage = null;
    context.close();
  };
  return { context, node, close };
}

export async function startMicrophone({ onFrame, onEnd }) {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('halaman harus dibuka lewat localhost atau https');
  }
  const stream = await navigator.mediaDevices.getUserMedia({
    // Penyaring untuk suara orang merusak bunyi gitar, jadi semuanya dimatikan.
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  const stopTracks = () => stream.getTracks().forEach((t) => t.stop());
  try {
    const { context, node, close } = await openAnalyser(onFrame);
    context.createMediaStreamSource(stream).connect(node);
    stream.getAudioTracks()[0].addEventListener('ended', () => onEnd('Mikrofon terputus. Sambungkan lagi, lalu mulai ulang.'));
    return {
      stop() {
        stopTracks();
        close();
      },
    };
  } catch (error) {
    stopTracks();
    throw error;
  }
}

/** Contoh: satu putaran biasa, berhenti sebentar sebelum kunci ketiga, lalu satu putaran lebih cepat. */
export async function startDemo({ onFrame, onEnd, sequence }) {
  const { context, node, close } = await openAnalyser(onFrame);
  const strums = [];
  let time = 0.8;
  const play = (chord, count, beat) => {
    for (let i = 0; i < count; i++) {
      strums.push({ chord, time, up: i % 2 === 1, gain: i % 2 ? 0.7 : 1 });
      time += beat;
    }
  };
  sequence.forEach((chord, i) => {
    if (i === 2) time += 2.2;
    play(chord, 4, 0.62);
  });
  sequence.forEach((chord) => play(chord, 2, 0.62));
  play(sequence[0], 1, 1);

  const samples = renderStrums(strums, { sampleRate: context.sampleRate, noise: 0.0006 });
  const buffer = context.createBuffer(1, samples.length, context.sampleRate);
  buffer.copyToChannel(samples, 0);
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(node);
  source.connect(context.destination);
  source.onended = () => onEnd('Contoh selesai. Sekarang giliran gitarmu.');
  source.start();
  return {
    stop() {
      source.onended = null;
      source.stop();
      close();
    },
  };
}
