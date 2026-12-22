import { useEffect, useState } from 'react';
import {
  blockingStateItem,
  historyItem,
  profilesItem,
  schedulesItem,
  sessionItem,
  statsItem,
} from '@/lib/storage';
import { loadProfiles } from '@/lib/profiles';
import { normalizeSession } from '@/lib/session';
import { useSettings, useStorageItem, useT } from '@/lib/hooks';
import type { Key } from '@/lib/i18n';
import { ProfilesSection } from './Lists';
import { Schedules } from './Schedules';
import {
  FrictionPrefs,
  LanguagePrefs,
  PassPrefs,
  PomodoroPrefs,
  FeedPrefs,
} from './Preferences';
import { Backup } from './Data';
import { PausePrefs } from './Pause';
import { ProgressPanel } from './Progress';
import { Notice, Section } from './ui';

const NAV: { id: string; label: Key }[] = [
  { id: 'progress', label: 'navProgress' },
  { id: 'profiles', label: 'navProfiles' },
  { id: 'schedules', label: 'navSchedules' },
  { id: 'pause', label: 'navPause' },
  { id: 'feeds', label: 'navFeeds' },
  { id: 'sessions', label: 'navSessions' },
  { id: 'general', label: 'navGeneral' },
];

/** La sección abierta va en la dirección (#profiles), así que atrás y recargar funcionan. */
function useOpenSection(): string {
  const read = () => {
    const id = location.hash.slice(1);
    return NAV.some((n) => n.id === id) ? id : NAV[0]!.id;
  };
  const [open, setOpen] = useState(read);
  useEffect(() => {
    const update = () => {
      setOpen(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  return open;
}

export default function App() {
  const { t, lang } = useT();
  const settings = useSettings();
  const profiles = useStorageItem(profilesItem);
  const schedules = useStorageItem(schedulesItem);
  const state = useStorageItem(blockingStateItem);
  const stats = useStorageItem(statsItem);
  const history = useStorageItem(historyItem);
  const rawSession = useStorageItem(sessionItem);

  useEffect(() => {
    loadProfiles(); // crea el perfil «General» si vienes de la v0.2
  }, []);

  useEffect(() => {
    document.title = `${t('settings')} - MindSharpener`;
  }, [t]);

  const ready = !!(
    settings &&
    profiles?.length &&
    schedules &&
    state &&
    stats &&
    history &&
    rawSession !== undefined
  );
  const open = useOpenSection();

  if (!ready || !settings || !profiles || !schedules || !state || !stats || !history) {
    return <div className="min-h-screen" />;
  }
  const locked = state.active;
  const activeIds = state.active ? (state.profileIds ?? []) : [];

  return (
    <div className="min-h-screen glow-settings">
      <div className="max-w-5xl mx-auto px-5 md:px-8 md:grid md:grid-cols-[200px_minmax(0,1fr)] md:gap-14">
        <aside className="md:sticky md:top-0 md:h-screen md:py-12 pt-10 pb-6 flex flex-col gap-8">
          <header className="flex flex-col gap-1.5">
            <span className="flex items-center gap-2.5 font-display text-[22px] leading-none">
              <img src="/icon/48.png" width={28} height={28} alt="" />
              MindSharpener
            </span>
          </header>

          <nav aria-label={t('navLabel')}>
            <ul className="flex flex-wrap md:flex-col md:flex-nowrap gap-1.5 md:gap-0.5">
              {NAV.map((n) => {
                const current = open === n.id;
                return (
                  <li key={n.id}>
                    <a
                      href={`#${n.id}`}
                      aria-current={current ? 'page' : undefined}
                      className={`flex items-center gap-2.5 h-9 rounded-full px-3.5 text-base whitespace-nowrap transition-colors ${
                        current
                          ? 'bg-white/10 text-paper'
                          : 'text-soft hover:text-paper hover:bg-white/[0.04]'
                      }`}
                    >
                      {t(n.label)}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        <main className="flex flex-col gap-10 pb-24 md:py-12">
          {locked && (
            <Notice>{t('lockedNotice')}</Notice>
          )}

          {open === 'progress' && (
            <ProgressPanel
              stats={stats}
              history={history}
              session={rawSession ? normalizeSession(rawSession) : null}
              settings={settings}
              lang={lang}
              t={t}
            />
          )}
          {open === 'profiles' && (
            <ProfilesSection profiles={profiles} schedules={schedules} activeIds={activeIds} t={t} />
          )}
          {open === 'schedules' && (
            <Schedules schedules={schedules} profiles={profiles} settings={settings} locked={locked} t={t} />
          )}
          {open === 'pause' && <PausePrefs settings={settings} locked={locked} t={t} />}
          {open === 'feeds' && <FeedPrefs settings={settings} profiles={profiles} locked={locked} t={t} />}
          {open === 'sessions' && (
            <Section id="sessions" title={t('navSessions')}>
              <div className="flex flex-col gap-11">
                <FrictionPrefs settings={settings} locked={locked} t={t} />
                <PomodoroPrefs settings={settings} t={t} />
                <PassPrefs settings={settings} locked={locked} t={t} />
              </div>
            </Section>
          )}
          {open === 'general' && (
            <Section id="general" title={t('navGeneral')}>
              <div className="flex flex-col gap-11">
                <LanguagePrefs settings={settings} t={t} />
                <Backup locked={locked} t={t} />
              </div>
            </Section>
          )}
        </main>
      </div>
    </div>
  );
}
