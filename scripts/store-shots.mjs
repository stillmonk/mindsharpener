// Genera las capturas de la Chrome Web Store en store/screenshots/<idioma>/.
//
// 1. npm run build
// 2. Abre un Brave/Chrome aparte, sin tocar tu perfil:
//    brave.exe --headless=new --remote-debugging-port=9333 --user-data-dir=<carpeta-temporal>
//      --load-extension=<ruta>/.output/chrome-mv3 --disable-extensions-except=<ruta>/.output/chrome-mv3
//      --allow-file-access-from-files about:blank
// 3. node scripts/store-shots.mjs store/screenshots <carpeta-temporal-para-intermedios> [es|en]
//
// Usa datos de ejemplo: borra el almacenamiento de la extensión de ESE navegador.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [, , OUT, TMP, ONLY] = process.argv;
const PORT = process.env.PORT ?? 9333;
const ver = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
const ws = new WebSocket(ver.webSocketDebuggerUrl);
let id = 0;
const pend = new Map();
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
};
await new Promise((r) => (ws.onopen = r));
const send = (method, params = {}, sessionId) =>
  new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const font = (family, slug, weight) =>
  `@font-face{font-family:'${family}';font-weight:${weight};src:url('${pathToFileURL(path.resolve(`node_modules/@fontsource-variable/${slug}/files/${slug}-latin-wght-normal.woff2`)).href}') format('woff2-variations')}`;
const FONT_CSS = font('Kreon', 'kreon', '300 700') + font('Source Sans 3', 'source-sans-3', '200 900');
const ICON = pathToFileURL(path.resolve('store/icon.svg')).href;
const evalIn = async (sid, expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sid);
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
  return r.result?.result?.value;
};

const { result: { targetInfos } } = await send('Target.getTargets');
const sw = targetInfos.find((t) => t.type === 'service_worker' && t.url.startsWith('chrome-extension://'));
const extId = new URL(sw.url).host;
const { result: { sessionId: S } } = await send('Target.attachToTarget', { targetId: sw.targetId, flatten: true });
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId: P } } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Page.enable', {}, P);

const viewport = (width, height, dpr = 1) =>
  send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile: false }, P);
const go = async (url, wait = 1800) => { await send('Page.navigate', { url }, P); await sleep(wait); };
// Espera a que la página pinte algo concreto (React carga el almacenamiento de forma asíncrona).
const waitFor = async (expr, ms = 8000) => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(150)) {
    if (await evalIn(P, `!!(${expr})`).catch(() => false)) return;
  }
  throw new Error(`No apareció: ${expr}`);
};
const shot = async (file, clip) => {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!clip, ...(clip ? { clip: { ...clip, scale: 1 } } : {}) }, P);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(r.result.data, 'base64'));
};
// Solo la sección abierta de Ajustes: se esconde el índice y la ventana se ajusta a su alto.
// (Recortar a doble resolución falla en algunas versiones de Chromium.)
const shotSection = async (file) => {
  await evalIn(P, `(() => { const s = document.createElement('style'); s.textContent = 'aside, main > p { display: none !important } main { padding: 28px !important } .max-w-5xl { display: block !important; padding: 0 !important }'; document.head.append(s); })()`);
  await sleep(300);
  await viewport(720, Math.ceil(await evalIn(P, `document.querySelector('main').getBoundingClientRect().height`)), 2);
  await sleep(500);
  await shot(file);
};

const TEXT = {
  es: {
    profiles: ['General', 'Estudio', 'Trabajo'],
    task: 'Terminar el trabajo de fin de grado',
    popup: ['Empieza a concentrarte en un segundo', 'Alt+Mayús+F, escribe tu tarea y pulsa Enter. Las webs que te distraen quedan bloqueadas hasta que acabes.'],
    progress: ['Mira cómo crece tu foco', 'Cada día es un lápiz y cada sesión, una viruta. Solo se guardan totales, nunca qué webs visitas.'],
    profilesShot: ['Un perfil para cada actividad', 'Para estudiar bloqueas unas webs; para trabajar, otras. O permite solo las que necesitas.'],
    intention: 'Felicitar a Ana por su cumple',
    tile: ['Bloquea distracciones.', 'Recupera tu foco.'],
  },
  en: {
    profiles: ['General', 'Study', 'Work'],
    task: 'Finish the thesis draft',
    popup: ['Start focusing in a second', 'Alt+Shift+F, type your task and press Enter. Distracting sites stay blocked until you are done.'],
    progress: ['Watch your focus grow', 'Each day is a pencil and each session a shaving. Only totals are stored, never the sites you visit.'],
    profilesShot: ['A profile for every activity', 'Block some sites while you study and others while you work. Or allow only the ones you need.'],
    intention: 'Wish Ana a happy birthday',
    tile: ['Block distractions.', 'Get your focus back.'],
  },
};

// Historial de ejemplo: 30 días alrededor del objetivo (2 h), determinista.
const history = {};
let seed = 7;
const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
for (let off = 1; off <= 30; off++) {
  const d = new Date(); d.setDate(d.getDate() - off);
  const weekend = [0, 6].includes(d.getDay());
  const focus = weekend && rand() < 0.6 ? 0 : Math.round((60 + rand() * 120) / 5) * 5;
  if (focus) history[d.toLocaleDateString('sv')] = { focus, sessions: Math.max(1, Math.round(focus / 45)), blocked: Math.round(rand() * 9) };
}
history[new Date().toLocaleDateString('sv')] = { focus: 75, sessions: 2, blocked: 3 }; // hoy, para que el popup no salga a cero
for (const off of [1, 2, 3, 4]) { // racha reciente
  const d = new Date(); d.setDate(d.getDate() - off);
  history[d.toLocaleDateString('sv')] = { focus: 125 + off * 10, sessions: 3, blocked: 4 };
}

function compose(file, [title, sub], imgPath, imgWidth) {
  const html = `<!doctype html><meta charset="utf-8"><style>
    ${FONT_CSS}
    html,body{margin:0;width:1280px;height:800px;background:radial-gradient(75% 90% at 72% 50%,#22574a,#13382d 50%,#0a2018);color:#eef4f1;font-family:'Source Sans 3',sans-serif;overflow:hidden}
    .wrap{display:flex;align-items:center;gap:64px;height:100%;padding:0 80px;box-sizing:border-box}
    .text{flex:1;min-width:0}
    .brand{display:flex;align-items:center;gap:12px;font:400 26px Kreon;margin-bottom:36px}.brand img{width:40px}
    h1{font:400 56px/1.06 Kreon;margin:0 0 20px;text-wrap:balance}
    p{font-size:23px;line-height:1.45;color:#b4cbc1;margin:0}
    .shot{flex:none;width:${imgWidth}px;border-radius:18px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.5)}
    .shot img{display:block;width:100%}
  </style><div class="wrap"><div class="text"><div class="brand"><img src="${ICON}">MindSharpener</div><h1>${title}</h1><p>${sub}</p></div>
  <div class="shot"><img src="${pathToFileURL(imgPath)}"></div></div>`;
  fs.writeFileSync(file, html);
}

for (const lang of ONLY ? [ONLY] : ['es', 'en']) {
  const T = TEXT[lang];
  const dir = path.join(OUT, lang);
  const now = Date.now();
  await evalIn(S, `chrome.storage.local.clear()`);
  await sleep(1000); // el background recrea los valores por defecto al vaciarse; que no pise los de ejemplo
  await evalIn(S, `chrome.storage.local.set(${JSON.stringify({
    profiles: [
      { id: 'general', name: T.profiles[0], mode: 'blocklist', blocklist: ['youtube.com', 'instagram.com', 'tiktok.com', 'x.com', 'reddit.com', 'twitch.tv'], allowlist: [] },
      { id: 'study', name: T.profiles[1], mode: 'allowlist', blocklist: [], allowlist: ['wikipedia.org', 'google.com', 'notion.so', 'claude.ai'] },
      { id: 'work', name: T.profiles[2], mode: 'blocklist', blocklist: ['youtube.com', 'reddit.com', 'netflix.com'], allowlist: [] },
    ],
    schedules: [{ id: 's1', name: lang === 'es' ? 'Mañanas' : 'Mornings', days: [1, 2, 3, 4, 5], start: '09:00', end: '13:00', enabled: true, profileId: 'work' }],
    settings: { friction: 'phrase', waitSeconds: 30, language: lang, dailyGoalMinutes: 120, lastProfileId: 'general', pass: { minutes: 5, perDay: 2 },
      pomodoro: { enabled: true, breakMinutes: 5, longBreakMinutes: 15, longBreakEvery: 4, autoStartFocus: false },
      youtube: { shorts: true, home: true, recommendations: true, comments: false, always: true },
      pause: { sites: ['instagram.com', 'x.com'], waitSeconds: 1, dailyLimit: 15 } },
    history,
    stats: { focusMinutes: 3125, sessionsCompleted: 71, blockedAttempts: 214 },
    session: { kind: 'focus', startedAt: now - 22 * 60000 - 17000, endsAt: now + 27 * 60000 + 43000, task: T.task, cycle: 1, focusMinutes: 50, profileId: 'general' },
  })})`);
  await sleep(1500);

  // 1. Página de foco, tal cual.
  await viewport(1280, 800);
  await go('https://www.youtube.com/', 3000);
  await shot(path.join(dir, '1-focus-page.png'));

  // 2. Pausa consciente, con la intención escrita. Solo sin sesión.
  await evalIn(S, `chrome.storage.local.set({ session: null })`);
  await sleep(500);
  await go('https://www.instagram.com/', 2500);
  await waitFor(`document.querySelector('input')`);
  await evalIn(P, `(() => { const i = document.querySelector('input'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, ${JSON.stringify(T.intention)}); i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await sleep(1500);
  await shot(path.join(dir, '2-pause.png'));

  // 3. Popup en reposo (sin sesión) con los perfiles.
  await viewport(320, 600, 2);
  await go(`chrome-extension://${extId}/popup.html`);
  await waitFor(`document.querySelector('form')`);
  await sleep(600);
  // El atajo lo da el navegador en su idioma; en inglés se vería «Shift».
  if (lang === 'en') await evalIn(P, `(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) w.currentNode.nodeValue = w.currentNode.nodeValue.replace('Mayús', 'Shift'); })()`);
  const popupH = await evalIn(P, `document.querySelector('#root').firstElementChild.nextElementSibling.getBoundingClientRect().height`);
  const popupRaw = path.join(TMP, `${lang}-popup.png`);
  await shot(popupRaw, { x: 0, y: 0, width: 320, height: Math.ceil(popupH) });

  // 4 y 5. Ajustes: progreso y perfiles.
  await evalIn(S, `chrome.storage.local.set({ session: ${JSON.stringify({ kind: 'focus', startedAt: now - 30 * 60000, endsAt: now + 20 * 60000, task: T.task, cycle: 1, focusMinutes: 50, profileId: 'general' })} })`);
  await viewport(720, 700, 2);
  await go(`chrome-extension://${extId}/options.html#progress`, 1000);
  await waitFor(`document.querySelector('section svg')`);
  await sleep(1500); // los lápices crecen al abrir
  const progressRaw = path.join(TMP, `${lang}-progress.png`);
  await shotSection(progressRaw);
  // Perfil «Estudio» (lista blanca) seleccionado.
  await go('about:blank', 100);
  await go(`chrome-extension://${extId}/options.html#profiles`, 1000);
  await waitFor(`document.querySelectorAll('section button[aria-pressed]').length >= 3`);
  await evalIn(P, `document.querySelectorAll('section button[aria-pressed]')[1].click()`);
  await sleep(400);
  const profilesRaw = path.join(TMP, `${lang}-profiles.png`);
  await shotSection(profilesRaw);

  // Composiciones 1280x800.
  await viewport(1280, 800, 1);
  for (const [name, text, img, w] of [
    ['3-popup', T.popup, popupRaw, 360],
    ['4-progress', T.progress, progressRaw, 600],
    ['5-profiles', T.profilesShot, profilesRaw, 560],
  ]) {
    const html = path.join(TMP, `${lang}-${name}.html`);
    compose(html, text, img, w);
    await go(pathToFileURL(html).href, 900);
    await shot(path.join(dir, `${name}.png`));
  }

  // Imagen promocional pequeña 440x280.
  const tile = path.join(TMP, `${lang}-tile.html`);
  fs.writeFileSync(tile, `<!doctype html><meta charset="utf-8"><style>
    ${FONT_CSS}
    html,body{margin:0;width:440px;height:280px;background:radial-gradient(90% 100% at 50% 40%,#22574a,#13382d 55%,#0a2018);color:#eef4f1;font-family:'Source Sans 3',sans-serif;overflow:hidden}
    .w{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:12px}
    img{width:84px}.b{font:400 40px/1 Kreon}
    p{margin:0;font-size:21px;line-height:1.35;color:#b4cbc1}
  </style><div class="w"><img src="${ICON}"><div class="b">MindSharpener</div><p>${T.tile[0]}<br>${T.tile[1]}</p></div>`);
  await viewport(440, 280, 1);
  await go(pathToFileURL(tile).href, 600);
  await shot(path.join(dir, 'promo-small-440x280.png'));
  console.log(lang, 'ok');
}
ws.close();
process.exit(0);
