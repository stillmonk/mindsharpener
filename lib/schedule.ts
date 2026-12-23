import type { Schedule } from './storage';

export function toMinutes(hhmm: string): number {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/**
 * ¿Está el horario activo en `date`?
 * Si `end` < `start` la franja cruza la medianoche (ej. 22:00–02:00) y
 * `days` se refiere al día en que empieza.
 */
export function isScheduleActive(s: Schedule, date: Date): boolean {
  if (!s.enabled) return false;
  const start = toMinutes(s.start);
  const end = toMinutes(s.end);
  if (start === end) return false;

  const day = date.getDay();
  const prevDay = (day + 6) % 7;
  const m = date.getHours() * 60 + date.getMinutes();

  if (start < end) return s.days.includes(day) && m >= start && m < end;
  return (s.days.includes(day) && m >= start) || (s.days.includes(prevDay) && m < end);
}

/** Momento (epoch ms) en que termina la franja activa de `s`. */
export function scheduleEnd(s: Schedule, date: Date): number {
  const start = toMinutes(s.start);
  const end = toMinutes(s.end);
  const m = date.getHours() * 60 + date.getMinutes();
  const d = new Date(date);
  d.setHours(Math.floor(end / 60), end % 60, 0, 0);
  if (start > end && m >= start) d.setDate(d.getDate() + 1);
  return d.getTime();
}

export function findActiveSchedule(list: Schedule[], date: Date): Schedule | undefined {
  return list.find((s) => isScheduleActive(s, date));
}

export function findActiveSchedules(list: Schedule[], date: Date): Schedule[] {
  return list.filter((s) => isScheduleActive(s, date));
}

/** Próximo comienzo (epoch ms) entre lo que queda de hoy y mañana, o null. */
export function nextStart(s: Schedule, date: Date): number | null {
  const start = toMinutes(s.start);
  if (!s.enabled || start === toMinutes(s.end)) return null;
  for (const offset of [0, 1]) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset);
    d.setHours(Math.floor(start / 60), start % 60, 0, 0);
    if (s.days.includes(d.getDay()) && d > date) return d.getTime();
  }
  return null;
}

/** El primer horario que empieza dentro de `minutes`, si hay alguno. */
export function startingSoon(
  list: Schedule[],
  date: Date,
  minutes: number,
): { schedule: Schedule; start: number } | null {
  return (
    list
      .map((schedule) => ({ schedule, start: nextStart(schedule, date) }))
      .filter((x): x is { schedule: Schedule; start: number } => x.start !== null)
      .filter((x) => x.start - date.getTime() <= minutes * 60_000)
      .sort((a, b) => a.start - b.start)[0] ?? null
  );
}
