import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  blockingStateItem,
  finishedTaskItem,
  historyItem,
  panelSideHintSeenItem,
  profilesItem,
  sessionItem,
  updateSettings,
  type DayStats,
  type FinishedTask,
  type FocusSession,
  type Profile,
  type Settings,
} from '@/lib/storage';
import {
  completeTask,
  continueTask,
  focusToday,
  formatClock,
  formatMinutes,
  formatRemaining,
  normalizeSession,
  postponeTask,
  skipBreak,
  startFocus,
  stopSession,
} from '@/lib/session';
import { loadProfiles, profileBlocksSomething, resolveProfile } from '@/lib/profiles';
import { dayKey, streak } from '@/lib/policy';
import { currentTask } from '@/lib/task';
import { useEased, useNow, useSettings, useStorageItem, useT } from '@/lib/hooks';
import type { ResolvedLang, T } from '@/lib/i18n';
import { FrictionGate, ghostBtn, primaryPill } from '@/components/FrictionGate';
import { Digits, FocusDial } from '@/components/FocusDial';
import { Pencil } from '@/components/Pencil';
import { waveCount } from '@/lib/pencil';
import { dayInsight } from '@/lib/insight';

const DURATIONS = [25, 50, 90];
/** Ancho útil del popup: 320 px menos los márgenes. */
const INNER = 276;
const answerBtn =
  'h-9 px-4 rounded-full bg-white/10 text-[15px] text-paper hover:bg-white/20 transition-colors';
/** El anillo de la sesión: caben él y el lápiz entero en el popup. */
const DIAL = { r: 92, width: 15, pencil: { height: 24, room: 154 } };

/** Lo que se ve del día: minutos, objetivo, racha y sesiones. */
interface Day {
  minutes: number;
  goal: number;
  streakDays: number;
  sessions: number;
}

export default function App({ panel = false }: { panel?: boolean }) {
  const { t, lang } = useT();
  const rawSession = useStorageItem(sessionItem);
  const state = useStorageItem(blockingStateItem);
  const profiles = useStorageItem(profilesItem);
  const history = useStorageItem(historyItem);
  const storedTask = useStorageItem(finishedTaskItem);
  const settings = useSettings();
  const now = useNow();
  const [pickedId, setPickedId] = useState<string>();
  useEffect(() => {
    loadProfiles(); // crea el perfil «General» si vienes de la v0.2
  }, []);

  if (rawSession === undefined || !state || !profiles || !history || !settings || storedTask === undefined) {
    return <div className={panel ? 'w-full min-h-screen glow-popup' : 'w-80 h-[560px] glow-popup'} />;
  }

  const session = rawSession ? normalizeSession(rawSession) : null;
  const shownProfile = resolveProfile(
    profiles,
    session ? session.profileId : (pickedId ?? settings.lastProfileId),
  );
  const finished = currentTask(storedTask, now);
  const asking = finished && !finished.later ? finished : null;
  const day: Day = {
    minutes: focusToday(history, session, now),
    goal: settings.dailyGoalMinutes,
    streakDays: streak(history, settings.dailyGoalMinutes, now),
    sessions: todayStats(history, now).sessions,
  };
  // El nombre del perfil solo aporta si hay más de uno.
  const profileLine = [
    profiles.length > 1 && shownProfile ? t('profileNamed', { name: shownProfile.name }) : '',
    shownProfile ? profileSummary(shownProfile, t) : '',
  ]
    .filter(Boolean)
    .join(', ');

  const scheduled =
    state.source === 'schedule' && state.until
      ? t('scheduleUntil', { name: state.scheduleName ?? '', time: formatClock(state.until, lang) })
      : undefined;

  return (
    <div className={`${panel ? 'w-full min-h-screen' : 'w-80'} glow-popup`}>
      <div className={`${panel ? 'max-w-md mx-auto' : ''} px-[22px] py-5 flex flex-col gap-3`}>
        <header className="flex items-center justify-between gap-3">
          {session ? (
            <Heading
              title={session.kind === 'focus' ? t('inFocus') : t('onBreak')}
              detail={
                session.kind === 'break'
                  ? t('thenSession', { n: session.cycle + 1 })
                  : session.cycle > 1
                    ? t('sessionN', { n: session.cycle })
                    : undefined
              }
            />
          ) : asking ? (
            <Heading title={t('sessionOver')} />
          ) : (
            <Greeting now={now} streakDays={day.streakDays} lang={lang} t={t} />
          )}
          <div className="flex items-center gap-1">
            {!panel && <PinButton t={t} />}
            <IconButton label={t('settings')} onClick={() => browser.runtime.openOptionsPage()}>
              <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
              <circle cx="16" cy="7" r="2" />
              <circle cx="10" cy="17" r="2" />
            </IconButton>
          </div>
        </header>

        {session?.kind === 'focus' ? (
          <FocusView
            session={session}
            now={now}
            settings={settings}
            day={day}
            profileLine={scheduled ?? profileLine}
            lang={lang}
            t={t}
          />
        ) : session?.kind === 'break' ? (
          <BreakView session={session} now={now} blocking={state.active} asking={asking} t={t} />
        ) : asking ? (
          <FinishedView
            finished={asking}
            canContinue={profileBlocksSomething(resolveProfile(profiles, asking.profileId))}
            t={t}
          />
        ) : (
          <>
            <StartView
              day={day}
              notice={scheduled}
              profiles={profiles}
              selected={shownProfile}
              onSelect={setPickedId}
              unfinished={finished}
              t={t}
            />
            <footer className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[13px] text-soft">
              <span>{shownProfile ? willBlock(shownProfile, t) : ''}</span>
              <ShortcutHint t={t} />
            </footer>
            {panel && import.meta.env.FIREFOX && <PanelSideHint t={t} />}
          </>
        )}
      </div>
    </div>
  );
}

function todayStats(history: Record<string, DayStats>, now: number): DayStats {
  return history[dayKey(new Date(now))] ?? { focus: 0, sessions: 0, blocked: 0 };
}

function profileSummary(p: Profile, t: T): string {
  if (p.mode === 'allowlist') return t('footerAllow', { n: p.allowlist.length });
  return p.blocklist.length === 1 ? t('footerSitesOne') : t('footerSites', { n: p.blocklist.length });
}

/** Lo mismo, antes de empezar. */
function willBlock(p: Profile, t: T): string {
  if (p.mode === 'allowlist') return profileSummary(p, t);
  return p.blocklist.length === 1 ? t('willBlockOne') : t('willBlock', { n: p.blocklist.length });
}

/** Cabecera: qué pasa ahora y un dato corto debajo. */
function Heading({ title, detail }: { title: string; detail?: string }) {
  return (
    <div className="flex flex-col justify-center min-h-10 leading-tight">
      <span className="text-[17px] font-semibold">{title}</span>
      {detail && <span className="text-[15px] text-soft">{detail}</span>}
    </div>
  );
}

function Greeting({
  now,
  streakDays,
  lang,
  t,
}: {
  now: number;
  streakDays: number;
  lang: ResolvedLang;
  t: T;
}) {
  const date = new Date(now);
  const h = date.getHours();
  const greet = h >= 6 && h < 13 ? 'greetMorning' : h >= 13 && h < 21 ? 'greetAfternoon' : 'greetEvening';
  const detail =
    streakDays === 1
      ? t('streakChipOne')
      : streakDays > 1
        ? t('streakChip', { n: streakDays })
        : date.toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long' });
  return <Heading title={t(greet)} detail={detail[0]!.toUpperCase() + detail.slice(1)} />;
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className="size-9 rounded-full bg-white/8 text-soft hover:text-paper hover:bg-white/15 flex items-center justify-center transition-colors"
    >
      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {children}
      </svg>
    </button>
  );
}

/**
 * El día: la viruta crece hasta cerrar el anillo del objetivo, con una frase que lo explica.
 * El lápiz es la sesión que vas a empezar: cuanto más larga, más largo.
 */
function DayOverview({ day, planned, notice, t }: { day: Day; planned: number; notice?: string; t: T }) {
  const { minutes, goal } = day;
  const wanted = Math.min(1, planned / 90);
  const left = useEased(wanted, { from: wanted, ms: 350, jump: 0.01 });
  return (
    <section className="flex flex-col items-center gap-3">
      <div
        role={goal > 0 ? 'progressbar' : undefined}
        aria-valuemin={goal > 0 ? 0 : undefined}
        aria-valuemax={goal > 0 ? goal : undefined}
        aria-valuenow={goal > 0 ? Math.min(minutes, goal) : undefined}
        aria-label={t('dailyGoal')}
      >
        <FocusDial
          r={78}
          width={13}
          pencil={{ height: 20, room: INNER / 2 + 15, left }}
          progress={goal > 0 ? minutes / goal : 0}
          waves={waveCount(goal)}
        >
          <span className="font-display text-[26px] leading-tight">{formatMinutes(minutes)}</span>
          {goal > 0 && (
            <span className="text-sm text-soft">{t('ofGoalToday', { goal: formatMinutes(goal) })}</span>
          )}
        </FocusDial>
      </div>
      <p className="text-[15px] leading-snug text-center text-soft">
        {notice ? `${t('scheduleActive')}: ${notice}` : dayInsight(minutes, goal, t)}
      </p>
    </section>
  );
}

function StartView({
  day,
  notice,
  profiles,
  selected,
  onSelect,
  unfinished,
  t,
}: {
  day: Day;
  notice?: string;
  profiles: Profile[];
  selected: Profile | undefined;
  onSelect: (id: string) => void;
  /** La tarea que quedó a medias en la sesión anterior: se ofrece ya escrita. */
  unfinished: FinishedTask | null;
  t: T;
}) {
  const [minutes, setMinutes] = useState(DURATIONS.find((d) => d === unfinished?.minutes) ?? 25);
  const [customMode, setCustomMode] = useState(false);
  const [custom, setCustom] = useState('');
  const [task, setTask] = useState(unfinished?.task ?? '');

  // Si la tarea ya viene escrita y es larga, que se vea el principio y no el final.
  const taskInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const input = taskInput.current;
    if (!input?.value) return;
    const frame = requestAnimationFrame(() => {
      input.setSelectionRange(0, input.value.length, 'backward');
      input.scrollLeft = 0;
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const effective = customMode ? Number(custom) : minutes;
  const valid = Number.isFinite(effective) && effective >= 1 && effective <= 600;
  const canStart = profileBlocksSomething(selected);

  const segment = (active: boolean) =>
    `h-10 rounded-full text-[15px] transition-colors ${
      active ? 'bg-white/12 text-paper font-semibold' : 'text-soft hover:text-paper'
    }`;

  return (
    <>
      <DayOverview day={day} planned={valid ? effective : 0} notice={notice} t={t} />
      <form
        className="flex flex-col gap-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid || !canStart || !selected) return;
          updateSettings({ lastProfileId: selected.id });
          startFocus(effective, task, selected.id);
        }}
      >
        <input
          autoFocus
          ref={taskInput}
          value={task}
          onChange={(e) => setTask(e.target.value)}
          placeholder={t('whatWorkOn')}
          aria-label={t('whatWorkOn')}
          maxLength={80}
          className="bg-transparent border-b border-soft/50 focus:border-paper py-1 text-center font-display text-[23px] leading-tight outline-none transition-colors"
        />

        {profiles.length > 1 && (
          <div role="group" aria-label={t('profile')} className="flex flex-wrap gap-1.5">
            {profiles.map((p) => (
              <button
                type="button"
                key={p.id}
                onClick={() => onSelect(p.id)}
                aria-pressed={selected?.id === p.id}
                className={`h-8 px-3.5 rounded-full text-[15px] border transition-colors ${
                  selected?.id === p.id
                    ? 'border-paper/60 bg-white/10 text-paper'
                    : 'border-white/12 text-soft hover:text-paper'
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
        )}

        <div role="group" aria-label={t('duration')} className="grid grid-cols-4 gap-1">
          {DURATIONS.map((d) => (
            <button
              type="button"
              key={d}
              aria-pressed={!customMode && minutes === d}
              onClick={() => {
                setMinutes(d);
                setCustomMode(false);
              }}
              className={segment(!customMode && minutes === d)}
            >
              {d} min
            </button>
          ))}
          {customMode ? (
            <input
              autoFocus
              value={custom}
              onChange={(e) => setCustom(e.target.value.replace(/\D/g, ''))}
              placeholder={t('minutesShort')}
              inputMode="numeric"
              aria-label={t('customMinutes')}
              className="h-10 w-full min-w-0 rounded-full bg-white/12 text-center text-[15px] text-paper outline-none"
            />
          ) : (
            <button type="button" onClick={() => setCustomMode(true)} className={segment(false)}>
              {t('otherDuration')}
            </button>
          )}
        </div>

        <button type="submit" disabled={!valid || !canStart} className={`${primaryPill} h-12`}>
          {t('startFocus')}
        </button>
        {!canStart && <p className="text-sm text-soft text-center">{t('addSitesFirst')}</p>}
      </form>
    </>
  );
}

function FocusView({
  session,
  now,
  settings,
  day,
  profileLine,
  lang,
  t,
}: {
  session: FocusSession;
  now: number;
  settings: Settings;
  day: Day;
  profileLine: string;
  lang: ResolvedLang;
  t: T;
}) {
  const { minutes, goal, streakDays, sessions } = day;
  const [ending, setEnding] = useState(false);
  const total = session.endsAt - session.startedAt;
  const remaining = session.endsAt - now;
  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col items-center gap-4 pt-1">
        <FocusDial
          {...DIAL}
          progress={total > 0 ? 1 - remaining / total : 1}
          waves={waveCount(total / 60_000)}
        >
          <Countdown remaining={remaining} />
          <span className="text-sm text-soft mt-1">
            {t('endsAt', { time: formatClock(session.endsAt, lang) })}
          </span>
        </FocusDial>
        <div className="flex flex-col items-center gap-0.5 text-center max-w-full">
          {session.task && (
            <span className="text-[17px] font-semibold leading-snug [overflow-wrap:anywhere]">{session.task}</span>
          )}
          {profileLine && <span className="text-[15px] text-soft">{profileLine}</span>}
        </div>
      </section>

      {/* Al terminar antes, estos datos dejan sitio a la frase o la espera. */}
      {!ending && (
        <div className="grid grid-cols-2 gap-3 text-center">
          <Figure
            value={formatMinutes(minutes)}
            label={goal > 0 ? t('todayOfGoal', { goal: formatMinutes(goal) }) : t('today').toLowerCase()}
          />
          {streakDays > 0 ? (
            <Figure
              value={streakDays === 1 ? t('streakDay') : t('streakDays', { n: streakDays })}
              label={t('streakLabel')}
            />
          ) : (
            <Figure value={String(sessions)} label={t('statSessions').toLowerCase()} />
          )}
        </div>
      )}

      <EndEarly settings={settings} open={ending} setOpen={setEnding} t={t} />
    </div>
  );
}

function Countdown({ remaining }: { remaining: number }) {
  const value = formatRemaining(remaining);
  return <Digits value={value} className={`font-light ${value.length > 5 ? 'text-[38px]' : 'text-[52px]'}`} />;
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col min-w-0">
      <span className="font-display text-2xl leading-tight">{value}</span>
      <span className="text-sm text-soft">{label}</span>
    </div>
  );
}

/** La sesión ha acabado: el anillo cerrado y la pregunta por la tarea. */
function FinishedView({
  finished,
  canContinue,
  t,
}: {
  finished: FinishedTask;
  canContinue: boolean;
  t: T;
}) {
  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col items-center gap-4 pt-1">
        <FocusDial r={DIAL.r} width={DIAL.width} progress={1} waves={waveCount(finished.minutes)}>
          <span className="font-display text-[32px] leading-tight">{formatMinutes(finished.minutes)}</span>
          <span className="text-sm text-soft">{t('focusedLabel')}</span>
        </FocusDial>
        <div className="flex flex-col items-center gap-1 text-center max-w-full">
          <h1 className="font-display text-[26px] leading-tight">{t('taskAsk')}</h1>
          <p className="text-soft leading-snug [overflow-wrap:anywhere]">{finished.task}</p>
        </div>
      </section>
      <div className="grid grid-cols-1 gap-2.5">
        <button onClick={() => completeTask()} className={`${primaryPill} h-12`}>
          {t('taskDone')}
        </button>
        {canContinue && (
          <button onClick={() => continueTask()} className={ghostBtn}>
            {t('taskContinue')}
          </button>
        )}
        <button
          onClick={() => postponeTask()}
          className="h-9 text-[15px] text-soft hover:text-paper transition-colors"
        >
          {t('taskLater')}
        </button>
      </div>
    </div>
  );
}

/** En el descanso no se afila nada: una línea fina, y el próximo lápiz esperando. */
function BreakView({
  session,
  now,
  blocking,
  asking,
  t,
}: {
  session: FocusSession;
  now: number;
  /** Un horario puede seguir bloqueando durante el descanso. */
  blocking: boolean;
  /** Tarea por la que aún no ha contestado. */
  asking: FinishedTask | null;
  t: T;
}) {
  const total = session.endsAt - session.startedAt;
  const remaining = session.endsAt - now;
  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col items-center gap-4 pt-1">
        <FocusDial r={DIAL.r} width={DIAL.width} progress={total > 0 ? 1 - remaining / total : 1} calm>
          <Countdown remaining={remaining} />
          <span className="text-sm text-soft mt-1">{t('remainingLabel')}</span>
        </FocusDial>
        <Pencil length={INNER} height={20} />
        {asking ? (
          <div className="flex flex-col items-center gap-0.5 text-center max-w-full">
            <span className="text-[17px] font-semibold">{t('taskAsk')}</span>
            <span className="text-[15px] leading-snug text-soft [overflow-wrap:anywhere]">{asking.task}</span>
            <div className="flex gap-2 mt-2.5">
              <button onClick={() => completeTask()} className={answerBtn}>
                {t('taskDone')}
              </button>
              <button onClick={() => postponeTask()} className={answerBtn}>
                {t('taskNotYet')}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-0.5 text-center">
            <span className="text-[17px] font-semibold">{t('breakTitle')}</span>
            <span className="text-[15px] leading-snug text-soft">{t(blocking ? 'breakScheduled' : 'breakDesc')}</span>
          </div>
        )}
      </section>
      <div className="grid grid-cols-1 gap-2.5">
        <button onClick={() => skipBreak()} className={`${primaryPill} h-12`}>
          {t('skipBreak')}
        </button>
        <button onClick={() => stopSession()} className={ghostBtn}>
          {t('stop')}
        </button>
      </div>
    </div>
  );
}

/** Botón de terminar antes de tiempo con la fricción elegida en Ajustes. */
function EndEarly({
  settings,
  open,
  setOpen,
  t,
}: {
  settings: Settings;
  open: boolean;
  setOpen: (v: boolean) => void;
  t: T;
}) {
  if (settings.friction === 'locked') {
    return <p className="text-sm text-soft text-center">{t('strictNoEnd')}</p>;
  }

  if (!open) {
    return (
      <button className={ghostBtn} onClick={() => setOpen(true)}>
        {t('endEarly')}
      </button>
    );
  }

  return (
    <FrictionGate
      settings={settings}
      purpose="end"
      confirmLabel={t('endSession')}
      confirmClass="rounded-full bg-red-700 text-white h-11 px-3 text-[15px] font-semibold hover:bg-red-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      onConfirm={() => stopSession()}
      onCancel={() => setOpen(false)}
      t={t}
    />
  );
}

/**
 * Abre la extensión en el panel lateral para tener el temporizador siempre a la
 * vista. Los dos navegadores exigen que open() se llame dentro del clic, sin
 * esperar antes a otra promesa: por eso la ventana se averigua al montar.
 */
function PinButton({ t }: { t: T }) {
  const [windowId, setWindowId] = useState<number>();
  useEffect(() => {
    browser.windows.getCurrent().then((w) => setWindowId(w.id));
  }, []);

  const firefox = import.meta.env.FIREFOX;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sidebar = (browser as any).sidebarAction as { open(): Promise<void> } | undefined;
  const supported = firefox ? !!sidebar : typeof browser.sidePanel?.open === 'function';
  if (!supported) return null;

  const pin = () => {
    const opened = firefox
      ? sidebar!.open()
      : windowId !== undefined
        ? browser.sidePanel.open({ windowId })
        : Promise.reject();
    opened.then(() => window.close()).catch(() => {});
  };

  return (
    <IconButton label={t('pinPanel')} onClick={pin}>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M15 4v16" />
    </IconButton>
  );
}

/**
 * Firefox decide en qué lado va el panel y no deja que lo cambie una extensión:
 * solo podemos explicar cómo se hace. «Entendido» quita la ayuda para siempre.
 */
function PanelSideHint({ t }: { t: T }) {
  const seen = useStorageItem(panelSideHintSeenItem);
  const [open, setOpen] = useState(false);
  if (seen !== false) return null;
  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="self-start text-[13px] text-soft hover:text-paper transition-colors"
      >
        {t('panelSideAsk')}
      </button>
    );
  }
  return (
    <div role="status" className="flex flex-col items-start gap-2 text-[13px] text-soft">
      <p>{t('panelSideHow')}</p>
      <button className={answerBtn} onClick={() => panelSideHintSeenItem.setValue(true)}>
        {t('panelSideOk')}
      </button>
    </div>
  );
}

/** Muestra el atajo real (el usuario puede haberlo cambiado) o cómo configurarlo. */
function ShortcutHint({ t }: { t: T }) {
  const [keys, setKeys] = useState<string | null>(null);
  useEffect(() => {
    browser.commands
      .getAll()
      .then((cmds) => setKeys(cmds.find((c) => c.name?.startsWith('_execute_'))?.shortcut ?? ''))
      .catch(() => setKeys(''));
  }, []);
  if (keys === null) return null;
  // Firefox no deja abrir su página de atajos por dirección, pero tiene una función propia.
  const commands = browser.commands as typeof browser.commands & { openShortcutSettings?: () => Promise<void> };
  const open = () =>
    commands.openShortcutSettings
      ? commands.openShortcutSettings()
      : browser.tabs.create({ url: 'chrome://extensions/shortcuts' });
  return (
    <button onClick={open} className="shrink-0 hover:text-paper transition-colors" title={t('setShortcut')}>
      {keys || t('setShortcut')}
    </button>
  );
}
