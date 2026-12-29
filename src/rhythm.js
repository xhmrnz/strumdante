// Membaca genjrengan dari rekaman, supaya gitar di layar bisa memainkannya dengan tempo yang sama.
//
//   suara -> spektrum tiap 10 ms -> lonjakan energi baru -> puncaknya = genjrengan
//   -> keras pelannya, kapan diredam, dan arahnya (dari letaknya di ketukan)
//
// Tidak menyentuh API browser, supaya kode yang sama bisa diuji di Node.

import { RATE } from './cqt.js';
import { createFFT } from './listener.js';

const STEP = 110; // satu bingkai tiap ~10 ms
const WINDOW = 512;
export const STRUM_FRAME = STEP / RATE;
const DELAY = 0.026; // puncak lonjakan muncul sebelum jendelanya penuh

const SNAP = 0.25; // sejauh ini pergantian kunci boleh digeser ke genjrengan, dalam detik
const QUIET = 0.12; // di bawah bagian ini dari puncaknya, senar dianggap diredam
const QUICK = 0.2; // genjrengan serapat ini pasti dimainkan turun naik
const CLEARLY = 0.4;
const BANDS = 60; // pita frekuensi, makin tinggi makin lebar

/** Lonjakan energi per bingkai: hanya bunyi baru yang dihitung, dengung lama tidak. */
export function novelty(signal, { lag = 3, squash = 300 } = {}) {
  const fft = createFFT(WINDOW);
  const frames = Math.max(0, Math.floor((signal.length - WINDOW) / STEP) + 1);
  let peak = 0;
  for (const v of signal) peak = Math.max(peak, Math.abs(v));
  const edges = Float32Array.from({ length: BANDS + 1 }, (_, b) => 3 + b * 0.9 + (WINDOW / 2 - 4 - BANDS * 0.9) * (b / BANDS) ** 2.2);
  const rows = [];
  const flux = new Float32Array(frames);
  for (let t = 0; t < frames; t++) {
    const mag = fft(signal, t * STEP);
    const row = new Float32Array(BANDS);
    for (let b = 0; b < BANDS; b++) {
      const from = Math.floor(edges[b]);
      const to = Math.max(from + 1, Math.floor(edges[b + 1]));
      let v = 0;
      for (let k = from; k < to; k++) v = Math.max(v, mag[k]);
      row[b] = Math.log1p((squash * v) / (peak || 1));
    }
    rows.push(row);
    if (t < lag) continue;
    const old = rows[t - lag];
    let sum = 0;
    for (let b = 0; b < BANDS; b++) {
      // Dibandingkan dengan pita tetangganya juga, supaya getaran nada (vibrato) tidak terbaca sebagai bunyi baru.
      const before = Math.max(old[b], old[b - 1] ?? 0, old[b + 1] ?? 0);
      sum += Math.max(0, row[b] - before);
    }
    flux[t] = sum / BANDS;
  }
  return flux;
}

/** Puncak-puncak yang menonjol dari sekitarnya: [{ frame, height }]. */
export function peaks(flux, { rise = 0.3, floor = 0.02, gap = 7 } = {}) {
  const sorted = Float32Array.from(flux).sort();
  const strong = sorted[Math.floor(sorted.length * 0.97)] || 0;
  const list = [];
  for (let t = 1; t < flux.length - 1; t++) {
    let top = true;
    for (let k = Math.max(0, t - 3); k <= Math.min(flux.length - 1, t + 3); k++) if (flux[k] > flux[t] || (flux[k] === flux[t] && k < t)) top = false;
    if (!top) continue;
    let mean = 0;
    let n = 0;
    for (let k = Math.max(0, t - 25); k <= Math.min(flux.length - 1, t + 10); k++, n++) mean += flux[k];
    if (flux[t] < mean / n + rise * strong * 0.3 || flux[t] < floor + 0.1 * strong) continue;
    const last = list.at(-1);
    if (last && t - last.frame < gap) {
      if (flux[t] > last.height) list[list.length - 1] = { frame: t, height: flux[t] };
      continue;
    }
    list.push({ frame: t, height: flux[t] });
  }
  return list;
}

const quantile = (list, q) => [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) * q)] ?? 0;

/** Jarak ketukan terkecil yang cocok dengan kebanyakan jarak antargenjrengan, dalam detik. */
export function findPulse(times) {
  const gaps = [];
  for (let i = 0; i < times.length; i++) for (let k = i + 1; k < times.length && times[k] - times[i] < 1.6; k++) gaps.push(times[k] - times[i]);
  if (gaps.length < 4) return null;
  const fit = (pulse) => gaps.reduce((sum, g) => sum + Math.cos((2 * Math.PI * g) / pulse), 0) / gaps.length;
  let best = null;
  for (let pulse = 0.1; pulse < 0.5; pulse *= 1.004) {
    const score = fit(pulse) + 0.25 * Math.log2(pulse); // ketukan yang lebih renggang diutamakan
    if (!best || score > best.score) best = { pulse, score };
  }
  return best.pulse;
}

/**
 * Turun di ketukan genap, naik di ketukan ganjil, seperti tangan yang terus berayun. Pada ketukan yang renggang
 * semuanya bisa saja turun, jadi yang ganjil baru dianggap naik kalau bunyinya memang lebih ringan dan cerah.
 */
function setDirections(strums, pulse, changes) {
  const spread = (list) => {
    const mean = list.reduce((a, b) => a + b, 0) / list.length;
    const size = Math.sqrt(list.reduce((a, b) => a + (b - mean) ** 2, 0) / list.length) || 1;
    return list.map((v) => (v - mean) / size);
  };
  const loud = spread(strums.map((s) => Math.log(s.gain)));
  const deep = spread(strums.map((s) => s.deep));
  const lightness = [0, 0];
  const count = [0, 0];
  let step = 0;
  strums.forEach((s, i) => {
    if (i) step += Math.max(1, Math.round((s.time - strums[i - 1].time) / pulse));
    s.up = step % 2 === 1;
    lightness[step % 2] -= loud[i] + deep[i] + (changes.has(s.time) ? 1 : 0);
    count[step % 2]++;
  });
  const lean = count[0] && count[1] ? lightness[1] / count[1] - lightness[0] / count[0] : 0;
  const swing = pulse < QUICK || Math.abs(lean) > CLEARLY;
  for (const s of strums) {
    s.up = swing && s.up === lean >= 0;
    delete s.deep;
  }
}

/**
 * Genjrengan sebuah lagu: [{ time, end, gain, up }], waktunya dalam detik.
 * Awal dan akhir tiap kunci di `chords` ikut digeser ke genjrengan terdekat.
 */
export function readRhythm(signal, chords) {
  if (!chords.length) return [];
  const seconds = signal.length / RATE;
  const loudness = (from, to) => {
    let sum = 0;
    const a = Math.max(0, Math.round(from * RATE));
    const b = Math.min(signal.length, Math.round(to * RATE));
    for (let i = a; i < b; i++) sum += signal[i] * signal[i];
    return Math.sqrt(sum / Math.max(1, b - a));
  };
  const fft = createFFT(1024);
  /** Seberapa banyak bas dibanding nada tinggi, sesaat setelah genjrengan. */
  const depth = (time) => {
    const at = Math.max(0, Math.round((time + 0.055) * RATE) - 512);
    if (at + 1024 > signal.length) return 0;
    const mag = fft(signal, at);
    const energy = (from, to) => mag.subarray(from, to).reduce((sum, v) => sum + v * v, 1e-9);
    return Math.log(energy(6, 16) / energy(93, 418));
  };
  const strums = peaks(novelty(signal)).map(({ frame }) => {
    const time = frame * STRUM_FRAME + DELAY;
    return { time, level: loudness(time + 0.01, time + 0.09) };
  });

  // Pergantian kunci hanya diketahui kira-kira 0,1 detik telitinya; genjrengannya jauh lebih teliti.
  const changes = new Set();
  chords.forEach((c, i) => {
    let near = null;
    for (const s of strums) {
      const far = Math.abs(s.time - c.start);
      if (far < SNAP && s.time > (chords[i - 1]?.start ?? -1) + 0.1 && (!near || far < Math.abs(near.time - c.start))) near = s;
    }
    if (near) changes.add(near.time);
    const start = near?.time ?? c.start;
    if (chords[i - 1] && c.start - chords[i - 1].end < 0.05) chords[i - 1].end = start;
    c.start = start;
  });

  const loud = quantile(strums.map((s) => s.level), 0.9) || 1;
  const typical = quantile(strums.slice(1).map((s, i) => s.time - strums[i].time).filter((g) => g < 1.5), 0.5) || 0.5;
  const list = [];
  chords.forEach((c) => {
    const own = strums.filter((s) => s.time >= c.start - 1e-6 && s.time < c.end - 0.04);
    // Kunci tanpa genjrengan yang jelas tetap dimainkan, mengikuti tempo lagunya.
    if (!own.length) for (let time = c.start; time < c.end - typical / 2; time += typical) own.push({ time, level: loud * 0.5 });
    else if (own[0].time - c.start > typical) own.unshift({ time: c.start, level: own[0].level });
    for (const s of own) list.push({ time: s.time, level: s.level });
  });
  list.forEach((s, i) => {
    const next = Math.min(list[i + 1]?.time ?? seconds, s.time + 6);
    // Diredam: bunyinya hilang jauh sebelum genjrengan berikutnya.
    const top = Math.max(loudness(s.time + 0.015, s.time + 0.045), loudness(s.time + 0.04, s.time + 0.1));
    s.end = next;
    for (let t = s.time + 0.1; t < next - 0.05; t += 0.02) {
      if (loudness(t - 0.015, t + 0.015) >= QUIET * top) continue;
      s.end = t;
      break;
    }
    s.gain = Math.min(1.15, Math.max(0.2, (s.level / loud) ** 0.8));
    s.deep = depth(s.time);
    delete s.level;
  });
  setDirections(list, findPulse(list.map((s) => s.time)) ?? typical, changes);
  return list;
}
