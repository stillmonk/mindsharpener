import type { FinishedTask } from './storage';

/** Cuánto se guarda la tarea de una sesión terminada para preguntar por ella. */
export const TASK_WINDOW_MS = 60 * 60_000;

/** La tarea por la que aún tiene sentido preguntar, o null. */
export function currentTask(f: FinishedTask | null | undefined, now: number): FinishedTask | null {
  return f && f.task && now - f.endedAt < TASK_WINDOW_MS ? f : null;
}
