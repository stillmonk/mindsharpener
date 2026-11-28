import { useState } from 'react';
import { schedulesItem, type Profile, type Schedule } from '@/lib/storage';
import { resolveProfile } from '@/lib/profiles';
import { isScheduleActive, toMinutes } from '@/lib/schedule';
import type { T } from '@/lib/i18n';
import { useNow } from '@/lib/hooks';
import { Section, Switch, card, dangerBtn, inputClass, pill, primaryBtn, selectClass } from './ui';

/** Lunes primero en la interfaz; los valores siguen Date.getDay(). */
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function Schedules({
  schedules,
  profiles,
  locked,
  t,
}: {
  schedules: Schedule[];
  profiles: Profile[];
  locked: boolean;
  t: T;
}) {
  const showProfiles = profiles.length > 1;
  const now = useNow(30_000);
  const dayNames = t('days').split(',');
  const save = (next: Schedule[]) => schedulesItem.setValue(next);

  return (
    <Section id="schedules" title={t('schedulesTitle')} desc={t('schedulesDesc')}>
      {schedules.length === 0 ? (
        <p className={`${card} px-5 py-6 text-[13px] text-soft text-center`}>{t('noSchedules')}</p>
      ) : (
        <ul className={`${card} divide-y divide-white/[0.06] overflow-hidden`}>
          {schedules.map((s) => {
            const active = isScheduleActive(s, new Date(now));
            // Con el bloqueo activo, un horario encendido no se puede apagar ni borrar.
            const frozen = locked && s.enabled;
            return (
              <li key={s.id} className="flex items-center gap-4 px-5 py-4">
                <Switch
                  checked={s.enabled}
                  label={t('enabledLabel')}
                  disabled={frozen}
                  onChange={() =>
                    save(schedules.map((x) => (x.id === s.id ? { ...x, enabled: !x.enabled } : x)))
                  }
                />
                <div className="flex-1 min-w-0">
                  <div className="text-sm flex items-center gap-2">
                    <span className="truncate">{s.name}</span>
                    {active && (
                      <span className="text-[10px] uppercase tracking-[0.14em] text-edge bg-edge/10 rounded-full px-2 py-0.5">
                        {t('activeNow')}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted tabular mt-0.5">
                    {DAY_ORDER.filter((d) => s.days.includes(d))
                      .map((d) => dayNames[d])
                      .join(' ')}{' '}
                    · {s.start}–{s.end}
                    {toMinutes(s.end) < toMinutes(s.start) ? ` ${t('overnight')}` : ''}
                    {showProfiles ? ` · ${resolveProfile(profiles, s.profileId)?.name ?? ''}` : ''}
                  </div>
                </div>
                <button
                  disabled={frozen}
                  onClick={() => save(schedules.filter((x) => x.id !== s.id))}
                  className={dangerBtn}
                >
                  {t('delete')}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <NewSchedule
        dayNames={dayNames}
        profiles={profiles}
        onAdd={(s) => save([...schedules, s])}
        t={t}
      />
    </Section>
  );
}

function NewSchedule({
  dayNames,
  profiles,
  onAdd,
  t,
}: {
  dayNames: string[];
  profiles: Profile[];
  onAdd: (s: Schedule) => void;
  t: T;
}) {
  const [profileId, setProfileId] = useState<string>();
  const [name, setName] = useState('');
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [start, setStart] = useState('09:00');
  const [end, setEnd] = useState('13:00');
  const [error, setError] = useState('');

  const toggleDay = (d: number) =>
    setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));

  return (
    <form
      className="flex flex-col gap-4 rounded-3xl border border-dashed border-white/10 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (days.length === 0 || !start || !end || start === end) {
          setError(t('scheduleInvalid'));
          return;
        }
        setError('');
        onAdd({
          id: crypto.randomUUID(),
          name: name.trim() || t('scheduleNamePlaceholder'),
          days: [...days].sort(),
          start,
          end,
          enabled: true,
          profileId: resolveProfile(profiles, profileId)?.id,
        });
        setName('');
      }}
    >
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={`${t('scheduleName')}: ${t('scheduleNamePlaceholder')}`}
        maxLength={40}
        className={inputClass}
      />
      <div className="flex flex-wrap gap-1.5">
        {DAY_ORDER.map((d) => (
          <button
            type="button"
            key={d}
            onClick={() => toggleDay(d)}
            aria-pressed={days.includes(d)}
            className={`${pill(days.includes(d))} justify-center`}
          >
            {dayNames[d]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-xs text-muted">{t('from')}</span>
          <input
            type="time"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className={`${inputClass} [color-scheme:dark] tabular`}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-muted">{t('to')}</span>
          <input
            type="time"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            className={`${inputClass} [color-scheme:dark] tabular`}
          />
        </label>
        {profiles.length > 1 && (
          <label className="flex flex-col gap-1">
            <span className="text-xs text-muted">{t('profile')}</span>
            <select
              value={resolveProfile(profiles, profileId)?.id}
              onChange={(e) => setProfileId(e.target.value)}
              className={selectClass}
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <button className={`${primaryBtn} ml-auto`}>{t('addSchedule')}</button>
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
    </form>
  );
}
