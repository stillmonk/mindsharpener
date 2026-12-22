import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  blockingStateItem,
  historyItem,
  passesItem,
  pausesItem,
  sessionItem,
  type Settings,
} from '@/lib/storage';
import { formatClock, formatRemaining, normalizeSession, recordBlocked } from '@/lib/session';
import { currentPasses, dayKey, type PassResponse } from '@/lib/policy';
import { hostnameOf } from '@/lib/domains';
import { redirectFor } from '@/lib/feeds';
import { useNow, useSettings, useStorageItem, useT, useViewport } from '@/lib/hooks';
import type { Key, T } from '@/lib/i18n';
import { FrictionGate, primaryPill } from '@/components/FrictionGate';
import { Digits, FocusDial } from '@/components/FocusDial';
import { Pencil } from '@/components/Pencil';
import { waveCount } from '@/lib/pencil';
import { pauseDomainFor } from '@/lib/pause';
import { PauseView } from './Pause';
import { titleClass } from './title';

const QUOTES: Key[] = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6'];
const isTopFrame = window.top === window;

export default function App() {
  const { t, lang } = useT();
  const view = useViewport();
  const settings = useSettings();
  const state = useStorageItem(blockingStateItem);
  const rawSession = useStorageItem(sessionItem);
  const history = useStorageItem(historyItem);
  const pauses = useStorageItem(pausesItem);
  const now = useNow();

  // La regla de bloqueo añade la URL original tal cual tras el "#".
  const originalUrl = useMemo(() => location.hash.slice(1), []);
  const host = hostnameOf(originalUrl);
  const quote = useMemo(() => QUOTES[Math.floor(Math.random() * QUOTES.length)]!, []);

  const loaded = !!settings && !!state && rawSession !== undefined && pauses !== undefined;
  // Shorts, Reels…: se bloquean aunque no haya sesión si así se eligió.
  const feed = loaded ? redirectFor(originalUrl, settings, state.active) : null;
  const blocked = loaded && ((state.active && (!state.until || state.until > now)) || feed !== null);
  const pauseDomain = loaded && host ? pauseDomainFor(host, settings.pause.sites) : null;

  // Contamos el intento una sola vez y solo para páginas completas (no iframes).
  // En la pausa consciente no: ahí cuenta si te das la vuelta.
  const recorded = useRef(false);
  useEffect(() => {
    if (!isTopFrame || !blocked || recorded.current) return;
    recorded.current = true;
    recordBlocked();
  }, [blocked]);

  if (!settings || !state || rawSession === undefined || pauses === undefined) return null;

  // Versión compacta si lo bloqueado es un iframe (p. ej. un vídeo incrustado).
  if (!isTopFrame) {
    return (
      <div className="h-screen flex items-center justify-center text-soft p-4 text-center glow-page">
        {t('embedded')}
      </div>
    );
  }

  const session = rawSession ? normalizeSession(rawSession) : null;
  const shortsBlocked = feed !== null;
  const noun = feed?.option.redirect ? t(feed.option.redirect.noun) : '';

  const closeTab = async () => {
    const tab = await browser.tabs.getCurrent();
    if (tab?.id !== undefined) await browser.tabs.remove(tab.id);
  };

  if (!blocked && pauseDomain && host && originalUrl.startsWith('http')) {
    return (
      <PauseView
        domain={pauseDomain}
        host={host}
        url={originalUrl}
        settings={settings}
        stored={pauses}
        now={now}
        onClose={closeTab}
        onTurnBack={() => {
          recordBlocked(); // te has dado la vuelta: una distracción evitada
          closeTab();
        }}
        t={t}
      />
    );
  }

  const btn = `${primaryPill} h-12 px-7 inline-flex items-center`;
  // En ventanas bajas o estrechas, el anillo encoge para que el botón se vea.
  const small = view.width < 620 || view.height < 780;
  const dial = small ? { r: 118, width: 17 } : { r: 142, width: 21 };

  if (!blocked) {
    return (
      <Page>
        <div>
          <h1 className={titleClass}>{t('bDone')}</h1>
          <p className="text-xl text-soft mt-2">{t('bDoneDesc')}</p>
        </div>
        {/* La viruta entera: el anillo se ha cerrado. */}
        <FocusDial {...dial} progress={1}>
          <span className={`font-display font-light ${small ? 'text-[32px]' : 'text-[38px]'}`}>{t('bGoodJob')}</span>
        </FocusDial>
        {originalUrl.startsWith('http') && (
          <a href={originalUrl} className={btn}>
            {t('goTo', { host: host ?? t('theSite') })}
          </a>
        )}
      </Page>
    );
  }

  const byFocus = session?.kind === 'focus';
  const context =
    state.active && state.source === 'schedule'
      ? t('bScheduled')
      : byFocus && session.task
        ? session.task
        : null;

  // Cuánto falta y qué fracción del bloqueo ha pasado (si sabemos cuándo empezó).
  const until = state.active ? state.until : undefined;
  const remaining = until ? until - now : 0;
  const total = session && until === session.endsAt ? session.endsAt - session.startedAt : 0;
  const progress = total > 0 ? 1 - remaining / total : 0;
  const avoided = history?.[dayKey(new Date(now))]?.blocked ?? 0;
  const clock = formatRemaining(remaining);
  const height = small ? 26 : 38;

  return (
    <Page>
      <div>
        <h1 className={titleClass}>
          {shortsBlocked ? t('bShortsTitle', { name: noun }) : host ? `${host} ${t('canWait')}` : t('siteCanWait')}
        </h1>
        {context && <p className="text-xl text-soft mt-2 [overflow-wrap:anywhere]">{context}</p>}
      </div>
      {until ? (
        <FocusDial
          {...dial}
          progress={progress}
          waves={waveCount(total / 60_000)}
          pencil={{ height, room: Math.min(470, view.width / 2 - 12) }}
        >
          <Digits
            value={clock}
            className={`font-extralight ${clock.length > 5 ? (small ? 'text-5xl' : 'text-[58px]') : small ? 'text-[66px]' : 'text-[78px]'}`}
          />
          <span className="text-soft mt-1">
            {total > 0 ? t('remainingLabel') : t('untilTime', { time: formatClock(until, lang) })}
          </span>
        </FocusDial>
      ) : (
        <Pencil length={Math.min(460, view.width - 48)} height={38} className="drop-shadow-xl" />
      )}
      <p className="text-soft max-w-md">
        {until && avoided > 0
          ? avoided === 1
            ? t('bAvoidedOne')
            : t('bAvoided', { n: avoided })
          : t(quote)}
      </p>
      <div className="flex flex-col items-center gap-3 w-full tall:-mt-3">
        <button onClick={closeTab} className={btn}>
          {t('backToWork')}
        </button>
        {state.active && !shortsBlocked && originalUrl.startsWith('http') && (
          <PassRequest settings={settings} url={originalUrl} now={now} t={t} />
        )}
      </div>
    </Page>
  );
}

/** Pantalla centrada en el anillo. */
function Page({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-7 tall:gap-10 px-6 py-8 text-center glow-page text-[17px]">
      {children}
    </main>
  );
}

/** Pase de unos minutos para entrar en la web, con la misma fricción que terminar antes. */
function PassRequest({ settings, url, now, t }: { settings: Settings; url: string; now: number; t: T }) {
  const stored = useStorageItem(passesItem);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const { minutes, perDay } = settings.pass;

  if (!stored || perDay <= 0 || settings.friction === 'locked') return null;
  const left = Math.max(0, perDay - currentPasses(stored, now).used);

  if (left === 0) return <p className="text-[15px] text-soft">{t('noPassesLeft')}</p>;

  const request = async () => {
    try {
      const res: PassResponse = await browser.runtime.sendMessage({ type: 'grant-pass', url });
      if (res?.ok) location.href = url;
      else setError(res?.reason === 'none-left' ? t('noPassesLeft') : t('passFailed'));
    } catch {
      setError(t('passFailed'));
    }
  };

  return (
    <div className="flex flex-col items-center gap-2 w-full max-w-sm">
      {open ? (
        <FrictionGate
          settings={settings}
          purpose="continue"
          confirmLabel={t('enterPass', { n: minutes })}
          confirmClass={primaryPill}
          onConfirm={request}
          onCancel={() => setOpen(false)}
          t={t}
        />
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="text-soft underline underline-offset-4 decoration-white/30 hover:text-paper transition-colors"
        >
          {t('getPass', { n: minutes })}
        </button>
      )}
      <p className="text-[15px] text-soft">
        {left === 1 ? t('passesLeftOne') : t('passesLeft', { n: left })}
      </p>
      {error && <p className="text-sm text-red-300">{error}</p>}
    </div>
  );
}
