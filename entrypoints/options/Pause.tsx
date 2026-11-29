import { BLOCK_PRESETS, updateSettings, type Settings } from '@/lib/storage';
import { BLOCK_CATEGORIES } from '@/lib/categories';
import type { T } from '@/lib/i18n';
import { DomainList } from './Lists';
import { Group, Section, Select, card } from './ui';

const WAITS = [3, 5, 10, 20];
const LIMITS = [0, 10, 15, 30, 45, 60, 90];

/** Webs que preguntan «¿a qué vienes?» fuera de las sesiones (ver lib/pause.ts). */
export function PausePrefs({ settings, locked, t }: { settings: Settings; locked: boolean; t: T }) {
  const { pause } = settings;
  const set = (patch: Partial<Settings['pause']>) => updateSettings({ pause: { ...pause, ...patch } });
  // Con el bloqueo activo solo se puede endurecer: más espera, menos minutos.
  const waits = locked ? WAITS.filter((v) => v >= pause.waitSeconds) : WAITS;
  const limits = locked
    ? LIMITS.filter((v) => v > 0 && (pause.dailyLimit === 0 || v <= pause.dailyLimit))
    : LIMITS;
  // Por si el valor guardado no está en la lista (copia importada…).
  const withCurrent = (values: number[], current: number) =>
    values.includes(current) ? values : [...values, current].sort((a, b) => a - b);

  return (
    <Section id="pause" title={t('pauseTitle')} desc={t('pauseDesc')}>
      <div className={`${card} flex flex-col gap-6 p-5 sm:p-6`}>
        <DomainList
          title={t('pauseSites')}
          domains={pause.sites}
          presets={BLOCK_PRESETS}
          categories={BLOCK_CATEGORIES}
          canAdd
          canRemove={!locked}
          onChange={(sites) => set({ sites })}
          t={t}
        />
      </div>
      {pause.sites.length > 0 && (
        <>
          <Group>
            <Select
              label={t('pauseWait')}
              value={pause.waitSeconds}
              options={withCurrent(waits, pause.waitSeconds).map((v) => ({ value: v, label: `${v} s` }))}
              onChange={(v) => set({ waitSeconds: v })}
            />
            <Select
              label={t('pauseLimit')}
              value={pause.dailyLimit}
              options={withCurrent(limits, pause.dailyLimit).map((v) => ({
                value: v,
                label: v === 0 ? t('pauseNoLimit') : `${v} min`,
              }))}
              onChange={(v) => set({ dailyLimit: v })}
            />
          </Group>
          <p className="text-xs text-muted max-w-prose">{t('pauseSessionNote')}</p>
        </>
      )}
    </Section>
  );
}
