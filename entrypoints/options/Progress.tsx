import { useEffect, useRef, useState } from 'react';
import { updateSettings, type DayStats, type FocusSession, type Settings, type Stats } from '@/lib/storage';
import { focusToday, formatMinutes } from '@/lib/session';
import { lastDays, streak } from '@/lib/policy';
import { useNow } from '@/lib/hooks';
import type { ResolvedLang, T } from '@/lib/i18n';
import { Ring } from '@/components/Ring';
import { dayInsight } from '@/lib/insight';
import { Section, card, selectClass } from './ui';

const RANGES = [7, 30] as const;
type Range = (typeof RANGES)[number];

export function ProgressPanel({
  stats,
  history,
  session,
  settings,
  lang,
  t,
}: {
  stats: Stats;
  history: Record<string, DayStats>;
  session: FocusSession | null;
  settings: Settings;
  lang: ResolvedLang;
  t: T;
}) {
  const now = useNow(30_000);
  const [range, setRange] = useState<Range>(7);
  const goal = settings.dailyGoalMinutes;

  const today = focusToday(history, session, now);
  const days = lastDays(history, range, now).map((d, i, all) =>
    // El día de hoy incluye la sesión en curso.
    i === all.length - 1 ? { ...d, stats: { ...d.stats, focus: today } } : d,
  );
  const week = lastDays(history, 7, now).reduce(
    (sum, d, i) => sum + (i === 6 ? today : d.stats.focus),
    0,
  );
  const streakDays = streak(history, goal, now);
  const hasData = days.some((d) => d.stats.focus > 0);

  const totals = [
    { label: t('statFocus'), value: formatMinutes(stats.focusMinutes) },
    { label: t('statSessions'), value: String(stats.sessionsCompleted) },
    { label: t('statBlocked'), value: String(stats.blockedAttempts) },
  ];

  return (
    <Section id="progress" title={t('navProgress')} desc={t('statsPrivacy')}>
      {/* El día: el mismo anillo que en el popup, con la racha y la semana al lado. */}
      <div className={`${card} p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-8`}>
        <div
          role={goal > 0 ? 'progressbar' : undefined}
          aria-valuemin={goal > 0 ? 0 : undefined}
          aria-valuemax={goal > 0 ? goal : undefined}
          aria-valuenow={goal > 0 ? Math.min(today, goal) : undefined}
          aria-label={t('dailyGoal')}
        >
          <Ring size={176} stroke={5} progress={goal > 0 ? today / goal : 0} color="var(--color-edge)">
            <span className="text-[10px] tracking-[0.16em] uppercase text-muted">{t('focusTodayLabel')}</span>
            <span className="text-[38px] font-light tracking-tight tabular leading-tight">
              {formatMinutes(today)}
            </span>
            {goal > 0 && (
              <span className="text-xs text-muted">{t('ofGoal', { goal: formatMinutes(goal) })}</span>
            )}
          </Ring>
        </div>

        <div className="flex-1 flex flex-col gap-6 w-full">
          <p className="text-[15px] leading-relaxed text-[#c3cad5] text-center sm:text-left">
            {dayInsight(today, goal, t)}
          </p>
          <dl className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <dt className="eyebrow text-muted">{t('statStreak')}</dt>
              <dd className={`text-[28px] font-light tracking-tight tabular ${streakDays > 0 ? 'text-edge' : ''}`}>
                {streakDays === 1 ? t('streakDay') : t('streakDays', { n: streakDays })}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="eyebrow text-muted">{t('thisWeek')}</dt>
              <dd className="text-[28px] font-light tracking-tight tabular">{formatMinutes(week)}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className={`${card} p-5 sm:p-6 flex flex-col gap-4`}>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <h3 className="text-sm font-medium">{t('chartTitle')}</h3>
            {goal > 0 && (
              <span className="flex items-center gap-1.5 text-xs text-muted">
                <svg width="16" height="2" aria-hidden="true">
                  <line x1="0" x2="16" y1="1" y2="1" className="stroke-muted" strokeDasharray="4 3" />
                </svg>
                {t('goalLine', { goal: formatMinutes(goal) })}
              </span>
            )}
          </div>
          <div role="group" className="flex gap-1 p-1 rounded-full bg-white/[0.04] text-xs">
            {RANGES.map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                aria-pressed={range === r}
                className={`h-7 px-3.5 rounded-full whitespace-nowrap transition-colors ${
                  range === r ? 'bg-white/12 text-paper font-medium' : 'text-soft hover:text-paper'
                }`}
              >
                {t('lastNDays', { n: r })}
              </button>
            ))}
          </div>
        </div>

        {hasData ? (
          <FocusChart days={days} goal={goal} lang={lang} t={t} />
        ) : (
          <p className="text-sm text-muted py-12 text-center">{t('noHistory')}</p>
        )}

        <div className="flex items-center justify-between gap-4 flex-wrap border-t border-white/[0.06] pt-4">
          {hasData ? (
            <details className="text-xs text-muted order-2 sm:order-1 w-full sm:w-auto">
              <summary className="cursor-pointer hover:text-paper w-fit">{t('chartTable')}</summary>
              <table className="mt-3 w-full sm:min-w-80 tabular">
                <thead>
                  <tr className="text-left">
                    <th className="font-normal py-1">{t('date')}</th>
                    <th className="font-normal py-1 text-right">{t('statFocus')}</th>
                    <th className="font-normal py-1 text-right">{t('statSessions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {[...days].reverse().map((d) => (
                    <tr key={d.key} className="border-t border-white/[0.06] text-paper">
                      <td className="py-1.5">
                        {d.date.toLocaleDateString(lang, { weekday: 'short', day: 'numeric', month: 'short' })}
                      </td>
                      <td className="py-1.5 text-right">{formatMinutes(d.stats.focus)}</td>
                      <td className="py-1.5 text-right">{d.stats.sessions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          ) : (
            <span />
          )}
          <label className="flex items-center gap-3 order-1 sm:order-2 sm:self-start">
            <span className="text-sm text-soft">{t('dailyGoal')}</span>
            <select
              value={goal}
              onChange={(e) => updateSettings({ dailyGoalMinutes: Number(e.target.value) })}
              className={selectClass}
            >
              {[30, 60, 90, 120, 180, 240, 300, 360].map((m) => (
                <option key={m} value={m}>
                  {formatMinutes(m)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="eyebrow text-muted">{t('allTime')}</h3>
        <dl className={`${card} grid grid-cols-3 divide-x divide-white/[0.06]`}>
          {totals.map((it) => (
            <div key={it.label} className="px-4 sm:px-5 py-4 flex flex-col-reverse gap-1">
              <dt className="text-xs text-muted">{it.label}</dt>
              <dd className="text-[22px] font-light tracking-tight tabular">{it.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}

/** Escala del eje Y: un paso "redondo" que deje como mucho 4 líneas. */
function niceScale(max: number): { top: number; step: number } {
  const step = [15, 30, 60, 120, 180, 240, 360].find((s) => max / s <= 4) ?? 480;
  return { top: Math.max(step, Math.ceil(max / step) * step), step };
}

/** Barra con las esquinas de arriba redondeadas (4px) y apoyada en la base. */
function barPath(x: number, y: number, w: number, h: number, r = 4): string {
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}

function FocusChart({
  days,
  goal,
  lang,
  t,
}: {
  days: { key: string; date: Date; stats: DayStats }[];
  goal: number;
  lang: ResolvedLang;
  t: T;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => entry && setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const height = 200;
  const pad = { top: 16, right: 4, bottom: 22, left: 44 };
  const innerW = Math.max(0, width - pad.left - pad.right);
  const innerH = height - pad.top - pad.bottom;
  const max = Math.max(goal, ...days.map((d) => d.stats.focus));
  const { top, step } = niceScale(max);
  const y = (v: number) => pad.top + innerH - (v / top) * innerH;
  const band = innerW / days.length;
  const barW = Math.max(2, Math.min(36, band * (days.length > 10 ? 0.7 : 0.55)));
  const ticks = Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step);
  const last = days.length - 1;

  const xLabel = (d: Date, i: number) => {
    if (i === last) return t('today');
    if (days.length <= 10) return d.toLocaleDateString(lang, { weekday: 'short' }).replace('.', '');
    return (last - i) % 5 === 0 ? String(d.getDate()) : '';
  };

  const hovered = hover !== null ? days[hover] : null;

  return (
    <div ref={wrap} className="relative" onMouseLeave={() => setHover(null)}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={t('chartAria', { n: days.length })}
        className="block overflow-visible"
      >
        {ticks.map((v) => (
          <g key={v}>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={y(v)}
              y2={y(v)}
              stroke="rgba(255,255,255,0.06)"
              strokeWidth={1}
            />
            <text
              x={pad.left - 8}
              y={y(v)}
              dy="0.32em"
              textAnchor="end"
              className="fill-muted tabular"
              fontSize={11}
            >
              {formatMinutes(v)}
            </text>
          </g>
        ))}

        {days.map((d, i) => {
          const v = d.stats.focus;
          const h = (v / top) * innerH;
          const x = pad.left + band * i + (band - barW) / 2;
          return (
            <g key={d.key}>
              {v > 0 && (
                <path
                  d={barPath(x, y(v), barW, h)}
                  className={hover === i ? 'fill-edge-strong' : 'fill-edge'}
                  opacity={hover === null || hover === i ? 1 : 0.55}
                />
              )}
              <text
                x={pad.left + band * i + band / 2}
                y={height - 6}
                textAnchor="middle"
                className={i === last ? 'fill-paper' : 'fill-muted'}
                fontSize={11}
              >
                {xLabel(d.date, i)}
              </text>
              {/* Zona sensible: toda la columna, más grande que la barra. */}
              <rect
                x={pad.left + band * i}
                y={pad.top}
                width={band}
                height={innerH}
                fill="transparent"
                tabIndex={0}
                aria-label={`${d.date.toLocaleDateString(lang)}: ${formatMinutes(v)}`}
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                className="outline-none"
              />
            </g>
          );
        })}

        {goal > 0 && (
          <g pointerEvents="none">
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={y(goal)}
              y2={y(goal)}
              className="stroke-muted"
              strokeWidth={1}
              strokeDasharray="4 4"
            />
          </g>
        )}
      </svg>

      {hovered && hover !== null && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-xl border border-white/10 bg-ink/95 px-3 py-1.5 text-xs shadow-lg whitespace-nowrap"
          style={{
            left: Math.min(
              Math.max(pad.left + band * hover + band / 2, 70),
              width - 70,
            ),
            top: y(hovered.stats.focus) - 8,
          }}
        >
          <div className="text-muted">
            {hovered.date.toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'short' })}
          </div>
          <div className="font-semibold tabular">
            {formatMinutes(hovered.stats.focus)}
            <span className="font-normal text-muted">
              {' · '}
              {hovered.stats.sessions === 1
                ? t('chartSessionsOne')
                : t('chartSessions', { n: hovered.stats.sessions })}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
