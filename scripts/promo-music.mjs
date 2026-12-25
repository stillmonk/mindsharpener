// Música del vídeo promocional, sintetizada aquí: no lleva muestras ni obras de nadie.
// Un reloj que se acelera mientras te pierdes en el muro y, al cortar, un arpegio tranquilo.
import fs from 'node:fs';

const RATE = 44100;
const BEAT = 0.5;
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** `cuts`: segundos en los que cambia la escena; el primero, el final del reloj. */
export function writeMusic(file, cuts, total) {
  const n = Math.round(total * RATE);
  const dry = new Float32Array(n);
  const add = (at, seconds, fn) => {
    const from = Math.round(at * RATE);
    const to = Math.min(n, from + Math.round(seconds * RATE));
    for (let i = Math.max(0, from); i < to; i++) dry[i] += fn((i - from) / RATE);
  };
  const sin = (f, t) => Math.sin(2 * Math.PI * f * t);
  /** Golpe de madera afinado, tipo marimba. */
  const pluck = (at, midi, gain) => {
    const f = hz(midi);
    add(at, 1.6, (t) => gain * Math.min(1, t / 0.004) * (Math.exp(-t * 4) * sin(f, t) + 0.25 * Math.exp(-t * 14) * sin(f * 4, t)));
  };
  const tick = (at, gain, f) => add(at, 0.05, (t) => gain * Math.exp(-t * 110) * (sin(f, t) + 0.5 * sin(f * 2.7, t)));
  const pad = (at, seconds, midi, gain) => {
    const f = hz(midi);
    add(at, seconds, (t) => gain * Math.min(1, t / 0.5, Math.max(0, (seconds - t) / 0.5)) * (sin(f, t) + sin(f * 1.003, t) + 0.3 * sin(f * 2, t)));
  };
  const thump = (at, gain) => add(at, 0.4, (t) => gain * Math.exp(-t * 11) * Math.sin(2 * Math.PI * (48 * t + 2.5 * (1 - Math.exp(-t * 28)))));

  // El reloj: cada vez más deprisa, y se para un poco antes del corte.
  const start = cuts[0];
  pad(0, start, 50, 0.03);
  for (let at = 0.25, i = 0; at < start - 1.6; i++) {
    tick(at, 0.3, i % 2 ? 1500 : 1900);
    at += at < 1.6 ? 0.5 : Math.max(0.07, 0.5 - (at - 1.6) * 0.17);
  }
  thump(start - 1.5, 0.6);

  const chords = [[50, 57, 62, 66, 69], [47, 54, 62, 66, 69], [43, 55, 59, 62, 69], [45, 57, 61, 64, 71]];
  const order = [1, 3, 2, 4, 3, 2, 4, 3];
  const end = total - 4.5; // el acorde final cae con el logo ya puesto
  for (let at = start, bar = 0; at < end - 0.01; at += 4 * BEAT, bar++) {
    const chord = chords[bar % chords.length];
    const length = Math.min(4 * BEAT, end - at);
    pad(at, length + 0.4, chord[0], 0.05);
    pad(at, length + 0.4, chord[1] + 12, 0.022);
    for (let i = 0; i * BEAT / 2 < length - 0.01; i++) {
      if (bar < 2 && i % 2) continue; // entra poco a poco
      pluck(at + i * BEAT / 2, chord[order[i]] + 12, i % 4 ? 0.12 : 0.18);
    }
    if (bar >= 2) for (let i = 0; i * BEAT < length - 0.01; i += 2) thump(at + i * BEAT, 0.28);
  }
  for (const cut of cuts) thump(cut, 0.4);
  [50, 57, 62, 66, 69, 74].forEach((m, i) => { pluck(end + i * 0.05, m + 12, 0.18); pad(end, 4.3, m, 0.022); });

  // Un poco de sala, volumen y fundido final.
  const wet = Float32Array.from(dry);
  for (const [delay, gain] of [[0.031, 0.3], [0.047, 0.26], [0.071, 0.22], [0.25, 0.14]]) {
    const d = Math.round(delay * RATE);
    const line = new Float32Array(n);
    for (let i = d; i < n; i++) { line[i] = (dry[i - d] + line[i - d] * 0.45) * gain; wet[i] += line[i]; }
  }
  let peak = 0;
  for (const v of wet) peak = Math.max(peak, Math.abs(v));
  const wav = Buffer.alloc(44 + n * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) wav.writeInt16LE(Math.round((wet[i] / peak) * 0.7 * 32767 * Math.min(1, (n - i) / (RATE * 0.8))), 44 + i * 2);
  fs.writeFileSync(file, wav);
}
