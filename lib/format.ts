/** «45 min», «2 h», «1 h 15 min». Con espacios duros, para que no se parta en dos líneas. */
export function formatMinutes(total: number): string {
  const all = Math.round(total);
  const h = Math.floor(all / 60);
  const m = all % 60;
  if (h === 0) return `${m}\u00a0min`;
  return m ? `${h}\u00a0h\u00a0${m}\u00a0min` : `${h}\u00a0h`;
}
