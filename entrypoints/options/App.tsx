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

/** La sección que ocupa la parte de arriba de la ventana, para marcarla en el índice. */
function useActiveSection(ids: string[], ready: boolean) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    if (!ready) return;
    const update = () => {
      // Al llegar al final, la última sección cuenta aunque no llegue arriba.
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) {
        setActive(ids[ids.length - 1]);
        return;
      }
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.3) current = id;
      }
      setActive(current);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [ids, ready]);
  return active;
}

const NAV_IDS = NAV.map((n) => n.id);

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
    document.title = `${t('settings')} · MindSharpener`;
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
  const active = useActiveSection(NAV_IDS, ready);

  if (!ready || !settings || !profiles || !schedules || !state || !stats || !history) {
    return <div className="min-h-screen glow-idle" />;
  }
  const locked = state.active;
  const activeIds = state.active ? (state.profileIds ?? []) : [];

  return (
    <div className="min-h-screen glow-idle">
      <div className="max-w-5xl mx-auto px-5 md:px-8 md:grid md:grid-cols-[200px_minmax(0,1fr)] md:gap-14">
        <aside className="md:sticky md:top-0 md:h-screen md:py-12 pt-10 pb-6 flex flex-col gap-8">
          <header className="flex flex-col gap-1.5">
            <span className="text-[17px] font-medium tracking-tight">
              Mind<span className="text-edge">Sharpener</span>
            </span>
            <span className="eyebrow text-muted">{t('settings')}</span>
          </header>

          <nav aria-label={t('navLabel')}>
            <ul className="flex flex-wrap md:flex-col md:flex-nowrap gap-1.5 md:gap-0.5">
              {NAV.map((n) => {
                const current = active === n.id;
                return (
                  <li key={n.id}>
                    <a
                      href={`#${n.id}`}
                      aria-current={current ? 'location' : undefined}
                      className={`flex items-center gap-2.5 h-8 md:h-9 rounded-full px-3 text-[13px] whitespace-nowrap transition-colors ${
                        current
                          ? 'bg-white/[0.08] text-paper'
                          : 'text-soft hover:text-paper hover:bg-white/[0.04]'
                      }`}
                    >
                      <span
                        className={`hidden md:block size-1.5 rounded-full transition-colors ${
                          current ? 'bg-edge' : 'bg-white/15'
                        }`}
                      />
                      {t(n.label)}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          <p className="hidden md:block mt-auto text-xs leading-relaxed text-muted">{t('tagline')}</p>
        </aside>

        <main className="flex flex-col gap-16 pb-24 md:py-12">
          {locked && (
            <div className="-mb-8">
              <Notice>{t('lockedNotice')}</Notice>
            </div>
          )}

          <ProgressPanel
            stats={stats}
            history={history}
            session={rawSession ? normalizeSession(rawSession) : null}
            settings={settings}
            lang={lang}
            t={t}
          />
          <ProfilesSection profiles={profiles} schedules={schedules} activeIds={activeIds} t={t} />
          <Schedules schedules={schedules} profiles={profiles} locked={locked} t={t} />
          <PausePrefs settings={settings} locked={locked} t={t} />
          <FeedPrefs settings={settings} profiles={profiles} locked={locked} t={t} />

          <Section id="sessions" title={t('navSessions')}>
            <div className="flex flex-col gap-10">
              <PomodoroPrefs settings={settings} t={t} />
              <FrictionPrefs settings={settings} locked={locked} t={t} />
              <PassPrefs settings={settings} locked={locked} t={t} />
            </div>
          </Section>

          <Section id="general" title={t('navGeneral')}>
            <div className="flex flex-col gap-10">
              <LanguagePrefs settings={settings} t={t} />
              <Backup locked={locked} t={t} />
            </div>
          </Section>

          <p className="md:hidden text-xs leading-relaxed text-muted">{t('tagline')}</p>
        </main>
      </div>
    </div>
  );
}
