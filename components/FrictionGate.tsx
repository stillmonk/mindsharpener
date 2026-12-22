import { useState } from 'react';
import type { Settings } from '@/lib/storage';
import type { T } from '@/lib/i18n';
import { useNow } from '@/lib/hooks';

const normalizePhrase = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

/** Botón secundario: píldora con borde casi invisible. */
export const ghostBtn =
  'rounded-full border border-white/20 h-11 px-4 text-[15px] text-paper hover:border-paper/70 disabled:opacity-40 disabled:cursor-not-allowed transition-colors';

/** Botón principal: píldora clara sobre el fondo oscuro. */
export const primaryPill =
  'rounded-full bg-paper text-ink font-semibold h-11 px-6 text-[15px] hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors';

/**
 * Pide la fricción elegida en Ajustes (esperar o escribir una frase) antes de
 * dejar hacer algo que relaja el bloqueo. Con fricción «none» solo confirma.
 * El modo estricto lo gestiona quien lo usa (normalmente, ni se muestra).
 */
export function FrictionGate({
  settings,
  purpose,
  confirmLabel,
  confirmClass,
  onConfirm,
  onCancel,
  t,
}: {
  settings: Settings;
  purpose: 'end' | 'continue';
  confirmLabel: string;
  confirmClass: string;
  onConfirm: () => void;
  onCancel: () => void;
  t: T;
}) {
  const [openedAt] = useState(Date.now);
  const [typed, setTyped] = useState('');
  const now = useNow(250);
  const { friction, waitSeconds } = settings;
  const end = purpose === 'end';

  let canConfirm = true;
  let body: React.ReactNode = null;

  if (friction === 'wait') {
    const left = Math.max(0, waitSeconds - Math.floor((now - openedAt) / 1000));
    canConfirm = left === 0;
    body = (
      <p className="text-sm text-soft text-center">
        {canConfirm
          ? t(end ? 'waitDone' : 'waitDoneContinue')
          : t(end ? 'waitToEnd' : 'waitToContinue', { s: left })}
      </p>
    );
  } else if (friction === 'phrase') {
    const phrase = t('phrase');
    canConfirm = normalizePhrase(typed) === normalizePhrase(phrase);
    body = (
      <div className="flex flex-col gap-2 text-center">
        <p className="text-sm text-soft">{t(end ? 'typePhrase' : 'typePhraseContinue')}</p>
        <p className="text-base select-none">“{phrase}”</p>
        <input
          autoFocus
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onPaste={(e) => e.preventDefault()}
          onDrop={(e) => e.preventDefault()}
          autoComplete="off"
          spellCheck={false}
          aria-label={phrase}
          className="bg-transparent border-b border-soft/50 focus:border-paper py-1.5 text-center font-display font-light text-xl outline-none transition-colors"
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 w-full">
      {body}
      <div className="grid grid-cols-2 gap-2">
        <button className={ghostBtn} onClick={onCancel}>
          {t('cancel')}
        </button>
        <button disabled={!canConfirm} onClick={onConfirm} className={confirmClass}>
          {confirmLabel}
        </button>
      </div>
    </div>
  );
}
