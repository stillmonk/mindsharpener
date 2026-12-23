/** Geometría del lápiz y la viruta. Solo números: los componentes la pintan. */

/** Largo mínimo de un lápiz, en veces su grosor: la goma, un poco de laca y la punta. */
export const MIN_PENCIL = 2.1;

/** Ondas de la vuelta completa: una por minuto, ajustadas para que haya entre 20 y 60. */
export function waveCount(minutes: number): number {
  const n = Number.isFinite(minutes) ? Math.max(1, Math.round(minutes)) : 1;
  if (n < 20) return n * Math.ceil(20 / n);
  const step = [1, 2, 5, 10, 20, 30].find((s) => n / s <= 60) ?? n / 60;
  return Math.ceil(n / step);
}

/** Largo del lápiz: entero al empezar y un cabo al terminar. */
export function wornLength(room: number, min: number, progress: number): number {
  const p = Math.min(1, Math.max(0, progress));
  return min + Math.max(0, room - min) * (1 - p);
}

/** Grosor de un lápiz de la gráfica. Si el dato es muy corto, se afina para no parecer más alto. */
export function barThickness(length: number, max: number): number {
  return Math.min(max, Math.max(1, Math.floor(length / MIN_PENCIL)));
}

export interface ShavingOptions {
  cx: number;
  cy: number;
  r: number;
  width: number;
  /** De 0 a 1: cuánto se ha enroscado. */
  progress: number;
  /** Ondas de la vuelta completa. */
  waves: number;
}

const SLICES = 5; // tonos de cada onda, de la luz a la sombra
const mix = (a: number[], b: number[], t: number) =>
  `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * t)).join(' ')})`;

/**
 * La viruta nace en lo alto (donde está la punta del lápiz) y gira en el
 * sentido del reloj. Las ondas van pegadas a la punta libre, así que avanza
 * enroscándose. Devuelve un trazo por tono, no uno por onda.
 */
export function shavingPaths({ cx, cy, r, width, progress, waves }: ShavingOptions): { fill: string; d: string }[] {
  const p = Math.min(1, Math.max(0, progress));
  if (!(p > 0)) return [];
  const total = p * waves;
  const step = (2 * Math.PI) / waves;
  const end = -Math.PI / 2 + total * step;
  const inner = r - width / 2;
  const taper = (k: number) => (p === 1 ? 1 : Math.min(1, 0.62 + k * 0.19));
  const outer = (k: number) => taper(k) * (1 + 0.16 * Math.sqrt(Math.abs(Math.sin(Math.PI * k))));
  const at = (radius: number, a: number) =>
    `${(cx + Math.cos(a) * radius).toFixed(2)} ${(cy + Math.sin(a) * radius).toFixed(2)}`;

  const rim = Array<string>(SLICES).fill('');
  const wood = Array<string>(SLICES).fill('');
  for (let k = 0; k < total; k++) {
    for (let j = 0; j < SLICES; j++) {
      const a = k + j / SLICES;
      const b = Math.min(total, k + (j + 1) / SLICES);
      if (a >= total) break;
      const [from, to] = [end - a * step, end - b * step];
      const quad = (oa: number, ob: number) =>
        `M${at(inner, from)}L${at(inner + width * oa, from)}L${at(inner + width * ob, to)}L${at(inner, to)}z`;
      rim[j] += quad(outer(a), outer(b));
      wood[j] += quad(outer(a) - 0.36 * taper(a), outer(b) - 0.36 * taper(b));
    }
  }
  const tone = (light: number[], dark: number[]) => (d: string, j: number) => ({
    fill: mix(light, dark, (j + 0.5) / SLICES),
    d,
  });
  return [
    ...rim.map(tone([250, 196, 58], [232, 166, 24])),
    ...wood.map(tone([247, 226, 190], [222, 184, 132])),
  ].filter((x) => x.d);
}
