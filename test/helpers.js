import { Listener, HOP } from '../src/listener.js';
import { Follower } from '../src/follower.js';
import { renderStrums } from '../src/synth.js';

export function frames(audio, sampleRate = 48000) {
  const listener = new Listener(sampleRate);
  const out = [];
  for (let i = 0; i + HOP <= audio.length; i += HOP) out.push(listener.push(audio.subarray(i, i + HOP)));
  return { out, listener };
}

export function follow(audio, sequence, { sampleRate = 48000, ...options } = {}) {
  const follower = new Follower(sequence, options);
  const events = [];
  for (const f of frames(audio, sampleRate).out) {
    for (const e of follower.update(f)) events.push({ ...e, time: f.time, index: follower.index });
  }
  return { events, follower, hits: events.filter((e) => e.type === 'hit') };
}

/** Genjrengan rata: `per` kali tiap kunci, `beat` detik sekali. */
export function song(chords, { per = 4, beat = 0.6, start = 0.5, upDown = false } = {}) {
  return chords.flatMap((chord, c) =>
    Array.from({ length: per }, (_, i) => ({
      chord,
      time: start + (c * per + i) * beat,
      up: upDown && i % 2 === 1,
      gain: upDown && i % 2 === 1 ? 0.7 : 1,
    })),
  );
}

export { renderStrums };
