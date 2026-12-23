import {
  blockingStateItem,
  finishedTaskItem,
  getSettings,
  passesItem,
  pausesItem,
  profilesItem,
  schedulesItem,
  sessionItem,
  type BlockingState,
  type FocusSession,
  type Profile,
  type Settings,
} from '@/lib/storage';
import {
  completeTask,
  continueTask,
  formatClock,
  normalizeSession,
  recordFocus,
  startBreak,
  startFocus,
} from '@/lib/session';
import { currentTask } from '@/lib/task';
import { findActiveSchedules, scheduleEnd, startingSoon } from '@/lib/schedule';
import { buildRules } from '@/lib/rules';
import { activeRedirects } from '@/lib/feeds';
import {
  coversHost,
  currentPasses,
  effectivePolicy,
  passDomainFor,
  type PassResponse,
} from '@/lib/policy';
import {
  MIN_INTENTION,
  currentPauses,
  grantPause as addPause,
  pauseDomainFor,
  pauseLeft,
  pauseOptions,
  type PauseResponse,
} from '@/lib/pause';
import { loadProfiles, resolveProfile } from '@/lib/profiles';
import { makeT, resolveLang } from '@/lib/i18n';
import { domainToBlock, menuItems, parseMenuId, type MenuKind } from '@/lib/menus';

const SESSION_END_ALARM = 'session-end';
const PASS_END_ALARM = 'pass-end';
const TICK_ALARM = 'tick'; // cada minuto: horarios e insignia

// Los colores de la laca del lápiz y del descanso (assets/style.css).
const LAC = '#f2b51d';
const CALM = '#9fd0d6';

const TASK_NOTICE = 'task';
/** Antelación del aviso de los horarios. */
const WARN_MINUTES = 5;

/** El icono de la barra: en Firefox (Manifest V2) se llama browserAction. */
const toolbar = (): typeof browser.action =>
  browser.action ?? (browser as unknown as { browserAction: typeof browser.action }).browserAction;

export default defineBackground(() => {
  // Serializamos las sincronizaciones para que dos cambios seguidos no
  // intenten crear reglas con el mismo id a la vez.
  let queue: Promise<unknown> = Promise.resolve();
  let lastRules = '';
  /** Ejecuta `fn` cuando terminen las tareas anteriores. */
  const enqueue = <R>(fn: () => Promise<R>): Promise<R> => {
    const run = queue.then(fn);
    queue = run.catch((err) => console.error('[MindSharpener]', err));
    return run;
  };
  const schedule = () => {
    enqueue(sync);
  };

  /** Perfiles que aplican ahora: el de la sesión de foco y los de los horarios activos. */
  async function activeProfiles(session: FocusSession | null, date: Date) {
    const [profiles, schedules] = await Promise.all([loadProfiles(), schedulesItem.getValue()]);
    const activeSchedules = findActiveSchedules(schedules, date);
    const active = new Map<string, Profile>();
    const add = (id: string | undefined) => {
      const p = resolveProfile(profiles, id);
      if (p) active.set(p.id, p);
    };
    if (session?.kind === 'focus') add(session.profileId);
    for (const s of activeSchedules) add(s.profileId);
    return { profiles: [...active.values()], activeSchedules };
  }

  async function sync() {
    const now = Date.now();
    const raw = await sessionItem.getValue();
    const session = raw ? normalizeSession(raw) : null;

    // Sesión o descanso terminado (también si el navegador estaba cerrado).
    if (session && session.endsAt <= now) {
      await finish(session); // cambia la sesión → watch → sync de nuevo
      return;
    }

    const date = new Date(now);
    const [{ profiles, activeSchedules }, settings, storedPasses, storedPauses] = await Promise.all([
      activeProfiles(session, date),
      getSettings(),
      passesItem.getValue(),
      pausesItem.getValue(),
    ]);
    const policy = effectivePolicy(profiles);
    const focusing = session?.kind === 'focus';
    const firstSchedule = activeSchedules[0];
    const profileIds = profiles.map((p) => p.id);

    const state: BlockingState = focusing
      ? { active: true, source: 'session', until: session.endsAt, profileIds }
      : firstSchedule
        ? {
            active: true,
            source: 'schedule',
            scheduleName: firstSchedule.name,
            until: Math.max(...activeSchedules.map((s) => scheduleEnd(s, date))),
            profileIds,
          }
        : { active: false, source: null };

    // Pases: caducan solos, y sin bloqueo activo no tienen sentido.
    const passes = currentPasses(storedPasses, now);
    if (!policy) passes.active = [];
    const expired = storedPasses.active.filter((a) => !passes.active.some((p) => p.domain === a.domain));
    if (JSON.stringify(passes) !== JSON.stringify(storedPasses)) await passesItem.setValue(passes);

    // Pausas conscientes: las caducadas pasan a «¿lo hiciste?».
    const pauses = currentPauses(storedPauses, now);
    const endedPauses = (storedPauses?.active ?? []).filter(
      (a) => !pauses.active.some((p) => p.domain === a.domain),
    );
    if (JSON.stringify(pauses) !== JSON.stringify(storedPauses)) await pausesItem.setValue(pauses);

    // Reglas de bloqueo (solo se tocan si cambian).
    const rules = buildRules(
      {
        policy,
        passes: passes.active.map((a) => a.domain),
        pause: { sites: settings.pause.sites, open: pauses.active.map((a) => a.domain) },
        feedRedirects: activeRedirects(settings, state.active),
      },
      browser.runtime.getURL('/blocked.html'),
    );
    const signature = JSON.stringify(rules);
    if (signature !== lastRules) {
      const existing = await browser.declarativeNetRequest.getDynamicRules();
      await browser.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: existing.map((r) => r.id),
        addRules: rules,
      });
      lastRules = signature;
    }

    // Al caducar un pase, recargamos las pestañas abiertas en esa web para
    // que vuelva a aparecer la página de foco.
    if (policy && expired.length > 0) await reloadTabs(expired.map((a) => a.domain));
    // Igual al acabar una pausa: la pestaña vuelve a preguntar. Así funciona
    // también en webs que no recargan al navegar (Instagram, X…).
    const pauseSites = settings.pause.sites;
    const relock = endedPauses.map((a) => a.domain).filter((d) => pauseSites.includes(d));
    if (!policy && relock.length > 0) await reloadTabs(relock);

    const prevState = await blockingStateItem.getValue();
    if (JSON.stringify(prevState) !== JSON.stringify(state)) {
      await blockingStateItem.setValue(state);
    }

    if (session) {
      await browser.alarms.create(SESSION_END_ALARM, { when: session.endsAt });
    } else {
      await browser.alarms.clear(SESSION_END_ALARM);
    }
    const untils = [...passes.active, ...pauses.active].map((a) => a.until);
    if (untils.length > 0) {
      await browser.alarms.create(PASS_END_ALARM, { when: Math.min(...untils) });
    } else {
      await browser.alarms.clear(PASS_END_ALARM);
    }

    // El texto de la tarea no se guarda más de lo necesario.
    const finished = await finishedTaskItem.getValue();
    if (finished && !currentTask(finished, now)) await finishedTaskItem.setValue(null);

    await updateBadge(session, state, now);
    if (!state.active && settings.scheduleWarning) await warnSchedule(settings, date);
  }

  /** Avisa una sola vez de que un horario está a punto de empezar. */
  async function warnSchedule(settings: Settings, date: Date) {
    const soon = startingSoon(await schedulesItem.getValue(), date, WARN_MINUTES);
    if (!soon) return;
    const key = `${soon.schedule.id}:${soon.start}`;
    // En storage.session: el service worker se duerme entre un minuto y otro.
    const { warned } = await browser.storage.session.get('warned');
    if (warned === key) return;
    await browser.storage.session.set({ warned: key });
    const lang = resolveLang(settings.language);
    const t = makeT(lang);
    notify(
      t('nSoonTitle', { name: soon.schedule.name, time: formatClock(soon.start, lang) }),
      t('nSoonBody', { n: Math.ceil((soon.start - date.getTime()) / 60_000) }),
    );
  }

  async function reloadTabs(domains: string[]) {
    const tabs = await browser.tabs.query({});
    for (const tab of tabs) {
      if (tab.id === undefined || !tab.url) continue;
      let host: string;
      try {
        host = new URL(tab.url).hostname;
      } catch {
        continue;
      }
      if (domains.some((d) => coversHost(d, host))) browser.tabs.reload(tab.id).catch(() => {});
    }
  }

  // Menú contextual «Bloquear esta web». Se rehace cuando cambian los perfiles
  // o el idioma, solo si cambia lo que muestra. La firma va en storage.session
  // para no rehacerlo cada vez que se despierta el service worker; se borra
  // junto con los menús al actualizar o recargar la extensión.
  async function buildMenus() {
    const [profiles, settings, stored] = await Promise.all([
      loadProfiles(),
      getSettings(),
      browser.storage.session.get('menus'),
    ]);
    const items = menuItems(profiles, makeT(resolveLang(settings.language)));
    const signature = JSON.stringify(items);
    if (signature === stored.menus) return;
    await browser.contextMenus.removeAll();
    await browser.storage.session.set({ menus: signature });
    // En Firefox (MV2) el menú del icono se llama "browser_action".
    const actionContext = import.meta.env.MANIFEST_VERSION === 2 ? 'browser_action' : 'action';
    const webPages = ['http://*/*', 'https://*/*'];
    const contextsFor = (kind: MenuKind) =>
      kind === 'page'
        ? { contexts: ['page'], documentUrlPatterns: webPages }
        : kind === 'link'
          ? // Sin targetUrlPatterns: con ese filtro el elemento no aparecía al
            // pulsar sobre enlaces. Los que no son webs (mailto:, javascript:…)
            // los descarta blockFromMenu con un aviso.
            { contexts: ['link'] }
          : { contexts: [actionContext] };
    for (const item of items) {
      browser.contextMenus.create({
        id: item.id,
        parentId: item.parentId,
        title: item.title,
        ...contextsFor(item.kind),
      } as Parameters<typeof browser.contextMenus.create>[0]);
    }
  }
  const scheduleMenus = () => {
    enqueue(buildMenus);
  };

  async function blockFromMenu(menuId: string | number, url: string | undefined) {
    const target = parseMenuId(menuId);
    if (!target) return;
    const t = makeT(resolveLang((await getSettings()).language));
    const domain = domainToBlock(url);
    if (!domain) {
      notify(t('nCantBlockTitle'), t('nCantBlockBody'));
      return;
    }
    const profiles = await loadProfiles();
    const profile = profiles.find((p) => p.id === target.profileId);
    if (!profile || profile.mode !== 'blocklist') return;

    const covering = profile.blocklist.find((d) => coversHost(d, domain));
    if (covering) {
      notify(t('nAlreadyTitle'), t('nAlreadyBody', { domain: covering, profile: profile.name }));
      return;
    }
    await profilesItem.setValue(
      profiles.map((p) => (p.id === profile.id ? { ...p, blocklist: [...p.blocklist, domain] } : p)),
    );
    await sync(); // reglas al día antes de recargar
    const state = await blockingStateItem.getValue();
    const activeNow = state.active && (state.profileIds ?? []).includes(profile.id);
    if (activeNow) await reloadTabs([domain]);
    notify(
      t('nBlockedTitle', { domain }),
      t(activeNow ? 'nBlockedNow' : 'nBlockedLater', { profile: profile.name }),
    );
  }

  async function grantPass(url: string): Promise<PassResponse> {
    const now = Date.now();
    const raw = await sessionItem.getValue();
    const session = raw ? normalizeSession(raw) : null;
    const [{ profiles }, settings, stored] = await Promise.all([
      activeProfiles(session, new Date(now)),
      getSettings(),
      passesItem.getValue(),
    ]);
    const policy = effectivePolicy(profiles);
    if (!policy) return { ok: false, reason: 'inactive' };
    if (settings.friction === 'locked' || settings.pass.perDay <= 0) {
      return { ok: false, reason: 'disabled' };
    }
    const passes = currentPasses(stored, now);
    if (passes.used >= settings.pass.perDay) return { ok: false, reason: 'none-left' };

    let host: string;
    try {
      host = new URL(url).hostname;
    } catch {
      return { ok: false, reason: 'inactive' };
    }
    const domain = passDomainFor(host, policy);
    await passesItem.setValue({
      ...passes,
      used: passes.used + 1,
      active: [
        ...passes.active.filter((a) => a.domain !== domain),
        { domain, until: now + settings.pass.minutes * 60_000 },
      ],
    });
    await sync(); // las reglas ya permiten la web cuando respondemos
    return { ok: true };
  }

  /** Abre una web con pausa consciente unos minutos, si no hay bloqueo y queda tiempo hoy. */
  async function grantPause(url: string, minutes: number, intention: string): Promise<PauseResponse> {
    const now = Date.now();
    const raw = await sessionItem.getValue();
    const session = raw ? normalizeSession(raw) : null;
    const [{ profiles }, settings, stored] = await Promise.all([
      activeProfiles(session, new Date(now)),
      getSettings(),
      pausesItem.getValue(),
    ]);
    if (effectivePolicy(profiles)) return { ok: false, reason: 'blocking' };
    if (intention.trim().length < MIN_INTENTION) return { ok: false, reason: 'invalid' };
    let host: string;
    try {
      host = new URL(url).hostname;
    } catch {
      return { ok: false, reason: 'invalid' };
    }
    const domain = pauseDomainFor(host, settings.pause.sites);
    if (!domain) return { ok: false, reason: 'not-listed' };
    const pauses = currentPauses(stored, now);
    const left = pauseLeft(pauses, domain, settings.pause.dailyLimit);
    if (!pauseOptions(left).includes(minutes)) {
      return { ok: false, reason: left <= 0 ? 'limit' : 'invalid' };
    }
    await pausesItem.setValue(addPause(pauses, domain, minutes, intention, now));
    await sync(); // la web ya está abierta cuando respondemos
    return { ok: true };
  }

  /** Respuesta a «¿lo hiciste?»: se olvida la pregunta y su texto. */
  async function answerPause(domain: string) {
    const pauses = currentPauses(await pausesItem.getValue(), Date.now());
    await pausesItem.setValue({ ...pauses, ended: pauses.ended.filter((e) => e.domain !== domain) });
  }

  async function finish(session: FocusSession) {
    const settings = await getSettings();
    const t = makeT(resolveLang(settings.language));
    const { pomodoro } = settings;

    if (session.kind === 'focus') {
      await recordFocus(session, true);
      if (session.task) {
        await finishedTaskItem.setValue({
          task: session.task,
          minutes: session.focusMinutes,
          cycle: session.cycle,
          profileId: session.profileId,
          endedAt: session.endsAt,
        });
      }
      if (pomodoro.enabled) {
        const long = session.cycle % pomodoro.longBreakEvery === 0;
        const minutes = long ? pomodoro.longBreakMinutes : pomodoro.breakMinutes;
        await startBreak(session, minutes);
        notify(t('nFocusDone'), t('nBreakStart', { n: minutes }));
      } else {
        await sessionItem.setValue(null);
        if (currentTask(await finishedTaskItem.getValue(), Date.now())) {
          notify(t('nFocusDone'), t('nTaskAsk', { task: session.task }), {
            id: TASK_NOTICE,
            buttons: [t('taskDone'), t('taskContinue')],
          });
        } else {
          notify(t('nFocusDone'), t('nFocusDoneBody'));
        }
      }
      return;
    }

    // Fin del descanso.
    if (pomodoro.enabled && pomodoro.autoStartFocus) {
      await startFocus(session.focusMinutes, session.task, session.profileId, session.cycle + 1);
      notify(t('nBreakDone'), t('nNextStarted', { n: session.cycle + 1 }));
    } else {
      await sessionItem.setValue(null);
      notify(t('nBreakDone'), t('nBreakDoneBody'));
    }
  }

  function notify(title: string, message: string, ask?: { id: string; buttons: string[] }) {
    browser.notifications
      .create(ask?.id ?? '', {
        type: 'basic',
        iconUrl: browser.runtime.getURL('/icon/128.png'),
        title,
        message,
        // Firefox no admite botones y rechaza el aviso entero: allí se contesta en el popup.
        ...(ask && !import.meta.env.FIREFOX && { buttons: ask.buttons.map((b) => ({ title: b })) }),
      })
      .catch(() => {});
  }

  async function updateBadge(session: FocusSession | null, state: BlockingState, now: number) {
    let text = '';
    let color = LAC;
    if (session) {
      const minutes = Math.ceil((session.endsAt - now) / 60_000);
      text = minutes >= 100 ? `${Math.round(minutes / 60)}h` : `${minutes}m`;
      if (session.kind === 'break') color = CALM;
    } else if (state.active) {
      text = 'ON';
    }
    await toolbar().setBadgeText({ text });
    await toolbar().setBadgeBackgroundColor({ color });
  }

  async function ensureTick() {
    if (!(await browser.alarms.get(TICK_ALARM))) {
      await browser.alarms.create(TICK_ALARM, { periodInMinutes: 1 });
    }
  }

  sessionItem.watch(schedule);
  profilesItem.watch(() => {
    schedule();
    scheduleMenus();
  });
  schedulesItem.watch(schedule);
  browser.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && 'settings' in changes) {
      schedule();
      scheduleMenus();
    }
  });
  browser.alarms.onAlarm.addListener((alarm) => {
    if ([SESSION_END_ALARM, PASS_END_ALARM, TICK_ALARM].includes(alarm.name)) schedule();
  });
  browser.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === 'grant-pass' && typeof msg.url === 'string') {
      enqueue(() => grantPass(msg.url)).then(sendResponse, () => sendResponse({ ok: false, reason: 'inactive' }));
      return true; // respuesta asíncrona
    }
    if (
      msg?.type === 'grant-pause' &&
      typeof msg.url === 'string' &&
      typeof msg.minutes === 'number' &&
      typeof msg.intention === 'string'
    ) {
      enqueue(() => grantPause(msg.url, msg.minutes, msg.intention)).then(sendResponse, () =>
        sendResponse({ ok: false, reason: 'invalid' }),
      );
      return true;
    }
    if (msg?.type === 'answer-pause' && typeof msg.domain === 'string') {
      enqueue(() => answerPause(msg.domain)).then(() => sendResponse({ ok: true }));
      return true;
    }
  });
  browser.contextMenus.onClicked.addListener((info, tab) => {
    const kind = parseMenuId(info.menuItemId)?.kind;
    const url = kind === 'link' ? info.linkUrl : (info.pageUrl ?? tab?.url);
    enqueue(() => blockFromMenu(info.menuItemId, url));
  });
  browser.notifications.onButtonClicked?.addListener((id, button) => {
    if (id !== TASK_NOTICE) return;
    browser.notifications.clear(id).catch(() => {});
    enqueue(button === 0 ? completeTask : continueTask);
  });
  browser.runtime.onStartup.addListener(schedule);
  browser.runtime.onInstalled.addListener(schedule);

  ensureTick();
  schedule();
  scheduleMenus();
});
