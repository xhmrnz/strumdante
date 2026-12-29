// Memainkan contoh sebuah lagu: genjrengan yang terbaca dari rekaman dibunyikan oleh gitar sintetis.
// Tiap genjrengan dibuat sesaat sebelum waktunya, jadi temponya bisa diubah tanpa mengubah nada.

import { renderStrum } from './synth.js';

const AHEAD = 0.35; // detik; suara disiapkan sejauh ini
const AHEAD_HIDDEN = 1.6; // tab di latar belakang hanya diberi giliran sekali per detik

/** Badan gitar kayu dan sedikit gema ruangan. */
function guitarBody(context) {
  const input = context.createGain();
  input.gain.value = 1.5;
  let last = input;
  for (const [type, frequency, gain, Q] of [['peaking', 105, 4, 1.4], ['peaking', 210, 3, 1.6], ['highshelf', 4800, -5, 1]]) {
    const filter = context.createBiquadFilter();
    Object.assign(filter, { type });
    filter.frequency.value = frequency;
    filter.gain.value = gain;
    filter.Q.value = Q;
    last.connect(filter);
    last = filter;
  }
  const room = context.createConvolver();
  const length = Math.round(context.sampleRate * 0.7);
  room.buffer = context.createBuffer(2, length, context.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = room.buffer.getChannelData(c);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp((-7 * i) / length);
  }
  const wet = context.createGain();
  wet.gain.value = 0.16;
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -8;
  last.connect(limiter);
  last.connect(room).connect(wet).connect(limiter);
  limiter.connect(context.destination);
  return input;
}

export class SongPlayer {
  /**
   * strums: [{ time, end, gain, up }], chords: [{ start, end }], names: bentuk jari tiap kunci,
   * cents: capo dan penalaan rekaman. `onStrum(strum)`, `onChord(nomor)`, `onTime(detik)`, `onEnd()` untuk layar.
   */
  constructor({ strums, chords, names, cents }, handlers) {
    this.chords = chords;
    this.names = names;
    this.cents = cents;
    this.handlers = handlers;
    this.strums = strums
      .filter((s) => s.time >= chords[0].start - 1e-6)
      .map((s) => ({ ...s, chord: chords.findLastIndex((c) => c.start <= s.time + 1e-6) }));
    this.first = Math.max(0, chords[0].start - 0.6);
    this.last = chords.at(-1).end;
    this.speed = 1;
    this.loop = null; // [detik awal, detik akhir]
    this.paused = false;
    this.playing = new Set();
    this.context = new AudioContext();
    this.output = guitarBody(this.context);
    // Jari pindah sedikit sebelum genjrengannya, seperti pemain sungguhan.
    this.moves = chords.map((c, i) => {
      const before = this.strums.findLast((s) => s.time < c.start - 1e-6);
      return i ? c.start - Math.min(0.32, (c.start - (before?.time ?? 0)) * 0.6) : 0;
    });
  }

  start() {
    this.seek(this.first);
    this.timer = setInterval(() => this.#tick(), 20);
  }

  /** Posisi lagu yang sedang dibuat suaranya. */
  get #clock() {
    return this.from + (this.context.currentTime - this.at) * this.speed;
  }

  /** Posisi lagu yang sedang terdengar. */
  get time() {
    return Math.max(this.from, this.#clock - (this.context.outputLatency || 0) * this.speed);
  }

  seek(time) {
    for (const node of this.playing) node.stop();
    this.playing.clear();
    this.from = Math.min(this.last, Math.max(0, time));
    this.at = this.context.currentTime + 0.06;
    this.next = this.strums.findIndex((s) => s.time >= this.from - 1e-3);
    if (this.next < 0) this.next = this.strums.length;
    this.shown = this.next;
    this.chord = null;
    this.#show();
  }

  /** Pindah sekian kunci dari yang sekarang. */
  skip(delta) {
    const i = Math.min(this.chords.length - 1, Math.max(0, (this.chord ?? 0) + delta));
    if (this.loop) this.repeat(i);
    this.seek(this.chords[i].start - 0.05);
  }

  setSpeed(speed) {
    const time = this.time;
    this.speed = speed;
    this.seek(time);
  }

  /** Ulangi empat kunci mulai dari kunci ke-`from`; null = tidak mengulang. */
  repeat(from) {
    this.loop = from === null ? null : [this.chords[from].start - 0.05, this.chords[Math.min(this.chords.length - 1, from + 3)].end - 0.06];
    // Genjrengan setelah batasnya mungkin sudah disiapkan.
    this.seek(this.time);
  }

  async setPaused(paused) {
    this.paused = paused;
    await (paused ? this.context.suspend() : this.context.resume());
  }

  #tick() {
    if (this.paused || this.context.state !== 'running') return;
    const until = this.#clock + (document.hidden ? AHEAD_HIDDEN : AHEAD) * this.speed;
    const limit = this.loop?.[1] ?? Infinity;
    for (; this.next < this.strums.length; this.next++) {
      const s = this.strums[this.next];
      if (s.time > until || s.time >= limit) break;
      this.#schedule(s);
    }
    if (this.loop && this.time >= this.loop[1]) this.seek(this.loop[0]);
    else if (this.time >= this.last + 0.4 * this.speed) this.handlers.onEnd();
    else this.#show();
  }

  #schedule(s) {
    const { context } = this;
    const samples = renderStrum({
      chord: this.names[s.chord],
      up: s.up,
      gain: s.gain,
      seconds: Math.min(6, (s.end - s.time) / this.speed) + 0.03,
      cents: this.cents,
      sampleRate: context.sampleRate,
    });
    const buffer = context.createBuffer(1, samples.length, context.sampleRate);
    buffer.copyToChannel(samples, 0);
    const node = context.createBufferSource();
    node.buffer = buffer;
    node.connect(this.output);
    node.onended = () => this.playing.delete(node);
    this.playing.add(node);
    node.start(Math.max(context.currentTime, this.at + (s.time - this.from) / this.speed));
  }

  /** Samakan layar dengan yang sedang terdengar. */
  #show() {
    const { time } = this;
    let chord = this.moves.findLastIndex((m) => m <= time + 1e-3);
    chord = Math.max(0, chord);
    if (this.loop && time < this.loop[1]) chord = Math.min(chord, this.chords.findLastIndex((c) => c.start < this.loop[1]));
    if (chord !== this.chord) {
      this.chord = chord;
      this.handlers.onChord(chord);
    }
    for (; this.shown < this.next && this.strums[this.shown].time <= time; this.shown++) this.handlers.onStrum(this.strums[this.shown]);
    this.handlers.onTime(time);
  }

  stop() {
    clearInterval(this.timer);
    this.context.close();
  }
}
