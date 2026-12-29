// Mengikuti posisi pemain dalam urutan kunci.
//
// Dua keadaan:
//   wait : kunci sasaran sudah tampil, menunggu pemain membunyikannya.
//   play : kunci sasaran sedang dimainkan, genjrengannya dihitung.
// Setelah genjrengan cukup, sasaran pindah ke kunci berikutnya supaya pemain sempat bersiap.
// Kalau pemain pindah lebih cepat atau lebih lambat, jumlah genjrengan per kunci ikut menyesuaikan.

const MIN_SCORE = 0.72; // di bawah ini dianggap bukan kunci
const RIVAL_SLACK = 0.05; // kunci yang mirip (C dan Am7) masih diterima
const LEAD = 0.05; // sasaran harus jelas lebih cocok daripada kunci sebelumnya
const STABLE_FRAMES = 4; // ~85 ms
const STRUM_TIMEOUT = 0.45;
const OLD_SOUND = 0.22; // selama ini setelah genjrengan, dengung kunci lama masih ikut terdengar

const median = (list) => [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) / 2)];

export class Follower {
  constructor(sequence, { strumsPerChord = 4 } = {}) {
    this.sequence = sequence;
    this.initialStrums = strumsPerChord;
    this.reset();
  }

  reset() {
    this.index = 0;
    this.phase = 'wait';
    this.strums = 0;
    this.history = [this.initialStrums];
    this.previous = null; // kunci yang baru selesai, mungkin masih digenjreng
    this.pending = null; // genjrengan yang kuncinya belum diketahui
    this.lastStrum = -1;
    this.freshStrum = false;
    this.runLabel = null;
    this.runLength = 0;
  }

  get target() {
    return this.sequence[this.index];
  }

  get next() {
    return this.sequence[(this.index + 1) % this.sequence.length];
  }

  get strumsPerChord() {
    return median(this.history);
  }

  /** Mulai dari kunci ke-`index`. */
  jump(index) {
    this.reset();
    this.index = index;
  }

  /** Pindah manual: spasi, ketuk layar, atau pedal. */
  step(delta) {
    const n = this.sequence.length;
    this.index = (((this.index + delta) % n) + n) % n;
    this.phase = 'wait';
    this.strums = 0;
    this.previous = null;
    this.pending = null;
    this.freshStrum = false;
    this.runLabel = null;
    this.runLength = 0;
    return [{ type: 'target', manual: true }];
  }

  /** Olah satu bingkai dari Listener; mengembalikan kejadian: hit, strum, target, miss. */
  update(frame) {
    const events = [];
    if (frame.strum) {
      if (this.pending !== null) this.#resolve(null, events, true);
      this.pending = frame.time;
      this.lastStrum = frame.time;
      this.freshStrum = true;
      this.runLabel = null;
      this.runLength = 0;
    }

    const label = this.#classify(frame.scores);
    this.runLength = label && label === this.runLabel ? this.runLength + 1 : 1;
    this.runLabel = label;
    // Kunci baru boleh langsung diterima; kunci lama baru dipercaya setelah dengungnya lewat.
    const settled = label === this.#ahead || frame.time - this.lastStrum > OLD_SOUND;
    if (label && settled && this.runLength >= STABLE_FRAMES && this.freshStrum) this.#resolve(label, events);

    if (this.pending !== null && frame.time - this.pending > STRUM_TIMEOUT) this.#resolve(null, events);
    return events;
  }

  get #here() {
    return this.phase === 'play' ? this.target : this.previous;
  }

  get #ahead() {
    return this.phase === 'play' ? this.next : this.target;
  }

  /** Kunci mana dari yang mungkin saat ini yang terdengar? */
  #classify(scores) {
    if (!scores) return null;
    const here = this.#here;
    const ahead = this.#ahead;
    const best = Math.max(...Object.values(scores));
    const fits = (name) => name && scores[name] >= MIN_SCORE && scores[name] >= best - RIVAL_SLACK;
    if (ahead === here) return fits(ahead) ? ahead : null;
    if (fits(ahead) && (!here || scores[ahead] > scores[here] + LEAD)) return ahead;
    if (fits(here) && scores[here] > scores[ahead] + LEAD) return here;
    return null;
  }

  #resolve(label, events, superseded = false) {
    const counted = this.pending === null; // sudah dihitung saat batas waktunya habis
    this.pending = null;
    if (this.phase === 'play') {
      if (label === this.next && label !== this.target) {
        this.#learn(counted ? this.strums - 1 : this.strums);
        this.index = (this.index + 1) % this.sequence.length;
        this.#hit(events, true);
        return;
      }
      // Belum dikenali: tetap dihitung, tapi dengungnya masih boleh dikenali sebagai kunci berikutnya.
      this.freshStrum = label === null;
      if (counted) return;
      this.strums++;
      events.push({ type: 'strum', strums: this.strums });
      this.#maybeAdvance(events);
      return;
    }
    if (label === this.target) {
      if (this.previous) this.#learn(this.strums);
      this.#hit(events, false);
      return;
    }
    // Genjrengan yang belum dikenali tetap boleh dikenali belakangan dari dengungnya.
    // Genjrengan cepat yang tersusul genjrengan lain dianggap masih kunci sebelumnya.
    if (label === null && !(superseded && this.previous)) {
      if (!superseded) events.push({ type: 'miss' });
      return;
    }
    this.freshStrum = false;
    this.strums++; // masih menggenjreng kunci sebelumnya
    events.push({ type: 'extra' });
  }

  #hit(events, early) {
    this.phase = 'play';
    this.strums = 1;
    this.previous = null;
    this.freshStrum = false;
    this.runLength = 0;
    if (early) events.push({ type: 'target', early: true });
    events.push({ type: 'hit', chord: this.target });
    this.#maybeAdvance(events);
  }

  #maybeAdvance(events) {
    if (this.strums < this.strumsPerChord) return;
    this.previous = this.target;
    this.index = (this.index + 1) % this.sequence.length;
    this.phase = 'wait';
    events.push({ type: 'target' });
  }

  #learn(strums) {
    this.history = [...this.history.slice(-2), Math.min(16, Math.max(1, strums))];
  }
}
