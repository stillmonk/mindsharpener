import { useEffect, useState } from 'react';
import type { Pauses, Settings } from '@/lib/storage';
import {
  MIN_INTENTION,
  currentPauses,
  pauseLeft,
  pauseOptions,
  type PauseResponse,
} from '@/lib/pause';
import { formatMinutes } from '@/lib/session';
import type { T } from '@/lib/i18n';
import { ghostBtn, primaryPill } from '@/components/FrictionGate';
import { Eyebrow } from '@/components/Eyebrow';

const backBtn = `${primaryPill} h-12 px-7 inline-flex items-center`;

/**
 * Página de foco en modo pausa consciente: pregunta a qué vienes, deja entrar
 * unos minutos y, al volver, pregunta si lo hiciste.
 */
export function PauseView({
  domain,
  host,
  url,
  settings,
  stored,
  now,
  onClose,
  onTurnBack,
  t,
}: {
  domain: string;
  host: string;
  url: string;
  settings: Settings;
  stored: Pauses;
  now: number;
  /** Cerrar la pestaña sin más. */
  onClose: () => void;
  /** Cerrar la pestaña contando una distracción evitada. */
  onTurnBack: () => void;
  t: T;
}) {
  const pauses = currentPauses(stored, now);
  const open = pauses.active.some((a) => a.domain === domain);
  const ended = pauses.ended.find((e) => e.domain === domain);
  const left = pauseLeft(pauses, domain, settings.pause.dailyLimit);
  const options = pauseOptions(left);

  // Ya hay una pausa abierta (p. ej. al volver atrás en el historial): adelante.
  useEffect(() => {
    if (open) location.replace(url);
  }, [open, url]);
  if (open) return null;

  const answer = (more: boolean) => {
    browser.runtime
      .sendMessage({ type: 'answer-pause', domain })
      .catch(() => {})
      .then(() => {
        if (!more) onClose();
      });
  };

  let body: React.ReactNode;
  if (ended) {
    body = (
      <>
        <h1 className="text-[40px] font-light leading-tight tracking-tight max-w-lg">{t('pCheckTitle')}</h1>
        {ended.intention && (
          <p className="text-soft">{t('pCheckIntent', { text: ended.intention })}</p>
        )}
        <div className="flex flex-wrap justify-center gap-3">
          <button onClick={() => answer(false)} className={backBtn}>
            {t('pCheckYes')}
          </button>
          <button onClick={() => answer(true)} className={`${ghostBtn} h-12 px-6`}>
            {t('pCheckMore')}
          </button>
        </div>
      </>
    );
  } else if (options.length === 0) {
    body = (
      <>
        <h1 className="text-[40px] font-light leading-tight tracking-tight max-w-lg">
          {t('pLimitTitle', { time: formatMinutes(settings.pause.dailyLimit), host })}
        </h1>
        <p className="text-soft max-w-sm">{t('pLimitDesc')}</p>
        <button onClick={onTurnBack} className={backBtn}>
          {t('backToWork')}
        </button>
      </>
    );
  } else {
    body = <PauseForm {...{ host, url, settings, options, left, now, t }} onClose={onTurnBack} />;
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-12 glow-page">
      <div className="max-w-xl w-full flex flex-col items-center text-center gap-7">
        <Eyebrow color="calm">{t('pEyebrow')}</Eyebrow>
        {body}
      </div>
    </main>
  );
}

function PauseForm({
  host,
  url,
  settings,
  options,
  left,
  now,
  onClose,
  t,
}: {
  host: string;
  url: string;
  settings: Settings;
  options: number[];
  left: number;
  now: number;
  onClose: () => void;
  t: T;
}) {
  const [openedAt] = useState(Date.now);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const waitLeft = Math.max(0, settings.pause.waitSeconds - Math.floor((now - openedAt) / 1000));
  const written = text.trim().length >= MIN_INTENTION;
  const ready = waitLeft === 0 && written && !sending;

  const enter = async (minutes: number) => {
    setSending(true);
    try {
      const res: PauseResponse = await browser.runtime.sendMessage({
        type: 'grant-pause',
        url,
        minutes,
        intention: text,
      });
      if (res?.ok) {
        location.replace(url);
        return;
      }
      setError(res?.reason === 'blocking' ? t('pBlocking') : t('pFailed'));
    } catch {
      setError(t('pFailed'));
    }
    setSending(false);
  };

  return (
    <>
      <h1 className="text-[40px] font-light leading-tight tracking-tight max-w-lg">
        <span className="text-muted">{host}</span> {t('pWhy')}
      </h1>
      <input
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t('pWhyPlaceholder')}
        maxLength={200}
        autoComplete="off"
        aria-label={t('pWhy')}
        className="w-full max-w-md bg-white/[0.04] border border-white/[0.08] rounded-2xl px-5 py-3.5 text-base text-center outline-none focus:border-calm/60 transition-colors"
      />
      <div className="flex flex-col items-center gap-3">
        <p className="text-xs text-muted" aria-live="polite">
          {waitLeft > 0 ? t('pWaitN', { s: waitLeft }) : written ? t('pPick') : t('pWriteFirst')}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {options.map((m) => (
            <button key={m} disabled={!ready} onClick={() => enter(m)} className={`${ghostBtn} px-5 tabular`}>
              {t('pEnter', { n: m })}
            </button>
          ))}
        </div>
        {Number.isFinite(left) && (
          <p className="text-xs text-muted">{t('pLeft', { time: formatMinutes(left) })}</p>
        )}
        {error && <p className="text-xs text-red-400">{error}</p>}
      </div>
      <button onClick={onClose} className={backBtn}>
        {t('pBack')}
      </button>
    </>
  );
}
