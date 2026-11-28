import { formatMinutes } from './session';
import type { T } from './i18n';

/** La frase que acompaña al anillo del día (popup, panel lateral y Progreso). */
export function dayInsight(minutes: number, goal: number, t: T): string {
  if (goal <= 0) return t('insightNoGoal');
  if (minutes >= goal) return t('insightMet');
  if (minutes < 1) return t('insightStart');
  return t('insightOnTrack', { left: formatMinutes(goal - minutes) });
}
