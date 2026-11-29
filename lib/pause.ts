import type { Pauses } from './storage';
import { coversHost, dayKey } from './policy.ts';

// Pausa consciente: fuera de las sesiones y horarios, las webs de la lista
// preguntan «¿a qué vienes?» antes de dejarte entrar unos minutos.
// Lógica pura (sin APIs del navegador) para poder probarla con `npm test`.

/** Duraciones que se ofrecen al entrar. */
export const PAUSE_MINUTES = [1, 5, 15];

/** Durante cuánto tiempo, tras acabar una pausa, se pregunta «¿lo hiciste?». */
export const CHECK_WINDOW_MS = 30 * 60_000;

/** Longitud mínima de la respuesta a «¿a qué vienes?». */
export const MIN_INTENTION = 3;

/** Respuesta del background al pedir una pausa. */
export type PauseResponse =
  | { ok: true }
  | { ok: false; reason: 'blocking' | 'not-listed' | 'limit' | 'invalid' };

export const emptyPauses = (): Pauses => ({ day: '', used: {}, active: [], ended: [] });

/** Dominio de la lista que cubre el host (m.youtube.com → youtube.com), o null. */
export function pauseDomainFor(host: string, sites: string[]): string | null {
  return sites.find((d) => coversHost(d, host)) ?? null;
}

/**
 * Pausas al día: cambia de día → se reinician los minutos usados; las que han
 * caducado pasan a `ended` (para preguntar «¿lo hiciste?») y las preguntas
 * antiguas se olvidan, con su texto.
 */
export function currentPauses(p: Pauses | null | undefined, now: number): Pauses {
  const prev = { ...emptyPauses(), ...p };
  const today = dayKey(new Date(now));
  const expired = prev.active.filter((a) => a.until <= now);
  const ended = [
    ...prev.ended.filter((e) => !expired.some((x) => x.domain === e.domain)),
    ...expired.map((a) => ({ domain: a.domain, at: a.until, intention: a.intention })),
  ].filter((e) => now - e.at < CHECK_WINDOW_MS);
  return {
    day: today,
    used: prev.day === today ? prev.used : {},
    active: prev.active.filter((a) => a.until > now),
    ended,
  };
}

/** Minutos que quedan hoy para esa web. Sin límite (0) → Infinity. */
export function pauseLeft(p: Pauses, domain: string, dailyLimit: number): number {
  if (dailyLimit <= 0) return Infinity;
  return Math.max(0, dailyLimit - (p.used[domain] ?? 0));
}

/** Duraciones que se pueden elegir con lo que queda (p. ej. quedan 3 → 1 y 3). */
export function pauseOptions(left: number): number[] {
  const fit = PAUSE_MINUTES.filter((m) => m <= left);
  if (left > 0 && left < PAUSE_MINUTES[PAUSE_MINUTES.length - 1]! && !fit.includes(left)) {
    fit.push(Math.floor(left));
  }
  return fit.filter((m) => m > 0);
}

/** Concede una pausa: suma los minutos al día y abre la web hasta `now + minutes`. */
export function grantPause(
  p: Pauses,
  domain: string,
  minutes: number,
  intention: string,
  now: number,
): Pauses {
  return {
    ...p,
    used: { ...p.used, [domain]: (p.used[domain] ?? 0) + minutes },
    active: [
      ...p.active.filter((a) => a.domain !== domain),
      { domain, until: now + minutes * 60_000, intention: intention.trim().slice(0, 200) },
    ],
    ended: p.ended.filter((e) => e.domain !== domain),
  };
}
