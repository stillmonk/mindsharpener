import { useEffect, useRef, useState } from 'react';
import { updateSettings, type DayStats, type FocusSession, type Settings, type Stats } from '@/lib/storage';
import { focusToday, formatMinutes } from '@/lib/session';
import { lastDays, streak } from '@/lib/policy';
import { useNow } from '@/lib/hooks';
import type { ResolvedLang, T } from '@/lib/i18n';
import { Shaving } from '@/components/FocusDial';
import { PencilShape } from '@/components/Pencil';
import { barThickness } from '@/lib/pencil';
import { dayInsight } from '@/lib/insight';
import { Section, selectClass } from './ui';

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
  const thisWeek = lastDays(history, 7, now);
  const week = thisWeek.reduce((sum, d, i) => sum + (i === 6 ? today : d.stats.focus), 0);
  const weekSessions = thisWeek.reduce((sum, d) => sum + d.stats.sessions, 0);
  const streakDays = streak(history, goal, now);
  const hasData = days.some((d) => d.stats.focus > 0);

  const totals = [
    { label: t('statFocus'), value: formatMinutes(stats.focusMinutes) },
    { label: t('statSessions'), value: String(stats.sessionsCompleted) },
    { label: t('statBlocked'), value: String(stats.blockedAttempts) },
  ];

  return (
    <Section id="progress" title={t('navProgress')} desc={t('statsPrivacy')}>
      <div className="flex flex-col gap-5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex flex-col gap-1">
            <h3 className="font-display font-light text-[32px] leading-tight">
              {t('weekTotal', { time: formatMinutes(week) })}
            </h3>
            <p className="text-soft">
              {dayInsight(today, goal, t)}
              {streakDays > 0 && ` ${streakDays === 1 ? t('streakChipOne') : t('streakChip', { n: streakDays })}.`}
            </p>
          </div>
          <div role="group" className="flex gap-1 text-[15px]">
            {RANGES.map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                aria-pressed={range === r}
                className={`h-9 px-3.5 rounded-full whitespace-nowrap transition-colors ${
                  range === r ? 'bg-white/12 text-paper font-semibold' : 'text-soft hover:text-paper'
                }`}
              >
                {t('lastNDays', { n: r })}
              </button>
            ))}
          </div>
        </div>

        {hasData ? (
          <>
            <FocusChart days={days} goal={goal} lang={lang} t={t} />
            <p className="text-[15px] text-soft">{t('chartHint')}</p>
          </>
        ) : (
          <p className="text-soft py-12 text-center">{t('noHistory')}</p>
        )}

        <div className="flex items-center justify-between gap-4 flex-wrap">
          {hasData ? (
            <details className="text-[15px] text-soft order-2 sm:order-1 w-full sm:w-auto">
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
            <span className="text-soft">{t('dailyGoal')}</span>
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

      {weekSessions > 0 && <Shavings count={weekSessions} t={t} />}

      <div className="flex flex-col gap-3">
        <h3 className="text-lg font-semibold">{t('allTime')}</h3>
        <dl className="grid grid-cols-3 gap-4">
          {totals.map((it) => (
            <div key={it.label} className="flex flex-col-reverse justify-end">
              <dt className="text-[15px] text-soft">{it.label}</dt>
              <dd className="font-display font-light text-[28px] leading-tight">{it.value}</dd>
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

/** Virutas que se dibujan como mucho; el total va siempre en el título. */
const MAX_SHAVINGS = 36;

/** Una viruta por sesión terminada esta semana. Todas iguales: no guardamos cuánto duró cada una. */
function Shavings({ count, t }: { count: number; t: T }) {
  const size = 58;
  return (
    <div className="flex flex-col gap-1">
      <h3 className="font-display font-light text-[26px] leading-tight">
        {count === 1 ? t('shavingsTitleOne') : t('shavingsTitle', { n: count })}
      </h3>
      <p className="text-[15px] text-soft">{t('shavingsDesc')}</p>
      <div className="flex flex-wrap gap-2 mt-3" aria-hidden="true">
        {Array.from({ length: Math.min(count, MAX_SHAVINGS) }, (_, i) => (
          <svg key={i} width={size} height={size} viewBox="0 0 58 58" style={{ rotate: `${(i * 83) % 360}deg` }}>
            <Shaving cx={29} cy={29} r={18} width={11} progress={0.86} waves={14} />
          </svg>
        ))}
      </div>
    </div>
  );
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

  const height = 270;
  const pad = { top: 16, right: 4, bottom: 28, left: 52 };
  const innerW = Math.max(0, width - pad.left - pad.right);
  const innerH = height - pad.top - pad.bottom;
  const max = Math.max(goal, ...days.map((d) => d.stats.focus));
  const { top, step } = niceScale(max);
  const y = (v: number) => pad.top + innerH - (v / top) * innerH;
  const band = innerW / days.length;
  const barW = Math.max(4, Math.min(28, band * 0.62));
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
              className="fill-soft tabular"
              fontSize={14}
            >
              {formatMinutes(v)}
            </text>
          </g>
        ))}

        {days.map((d, i) => {
          const v = d.stats.focus;
          const h = (v / top) * innerH;
          const thick = barThickness(h, barW);
          return (
            <g key={d.key}>
              {v > 0 && (
                <g
                  transform={`translate(${pad.left + band * i + (band - thick) / 2} ${y(0)}) rotate(-90)`}
                  opacity={hover === null || hover === i ? 1 : 0.5}
                >
                  <PencilShape length={h} height={thick} />
                </g>
              )}
              <text
                x={pad.left + band * i + band / 2}
                y={height - 6}
                textAnchor="middle"
                className={i === last ? 'fill-paper' : 'fill-soft'}
                fontSize={14}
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
              className="stroke-paper/60"
              strokeWidth={1}
              strokeDasharray="4 4"
            />
          </g>
        )}
      </svg>

      {hovered && hover !== null && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-xl border border-white/10 bg-ink/95 px-3 py-1.5 text-sm shadow-lg whitespace-nowrap"
          style={{
            left: Math.min(
              Math.max(pad.left + band * hover + band / 2, 70),
              width - 70,
            ),
            top: y(hovered.stats.focus) - 8,
          }}
        >
          <div className="text-soft">
            {hovered.date.toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'short' })}
          </div>
          <div className="font-semibold tabular">
            {formatMinutes(hovered.stats.focus)}
            <span className="font-normal text-soft">
              {', '}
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
