// Genera el vídeo promocional de la ficha: <salida>/mindsharpener-<idioma>.mp4 (1920×1080, 40 s).
//
//   npm run build
//   node scripts/promo-video.mjs <salida> <carpeta-temporal> [es|en] [montar]
//
// Graba la extensión real con datos de ejemplo, en un navegador aparte con un perfil temporal.
// Necesita ffmpeg y Brave o Chromium (BROWSER=<ejecutable> para elegirlo). La web que distrae
// es inventada (dominio .example): su contenido se sirve desde aquí, sin salir a internet.
import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';

// Con «montar» no graba: rehace el vídeo con lo grabado antes en esa carpeta temporal.
const [, , OUT, TMP, ONLY, STEP] = process.argv;
if (!OUT || !TMP) throw new Error('Uso: node scripts/promo-video.mjs <salida> <carpeta-temporal> [es|en] [montar]');
const EXT = path.resolve('.output/chrome-mv3');
const FPS = 30;
const FADE = 0.5;
/** Lo que dura cada escena grabada; la del logo, aparte. Con los fundidos suman 40 s. */
const SECONDS = [4.5, 8.5, 8.5, 8.5, 3.5, 3.5];
const END_SECONDS = 6;
/** Dónde va cada grabación dentro del 1920×1080. */
const BROWSER_BOX = { x: 240, y: 222, w: 1440, h: 810, radius: '0 0 18px 18px' };
const sideBox = (x, w, h) => ({ x, y: (1080 - h) / 2, w, h, radius: '28px' });
const POPUP = sideBox(1150, 608, 980);
const PROGRESS = sideBox(940, 900, 850);
/** Repite una imagen fija sin volver a leerla en cada fotograma. */
const HOLD = 'loop=loop=-1:size=1';

const TEXT = {
  es: {
    host: 'muro.example',
    site: 'Muro',
    posts: ['27 gatos que odian los lunes', 'No creerás lo que pasó después', 'El vídeo que todos comparten', 'Test: ¿qué tostada eres?', 'Diez trucos que no necesitas', 'La discusión del día', 'Otro vídeo más y lo dejas', 'Lo más visto de hoy', 'Alguien se equivoca en internet'],
    profile: 'General',
    task: 'Terminar el trabajo final',
    intention: 'Felicitar a Ana por su cumple',
    captions: ['¿Otra vez aquí?', 'Escribe en qué vas a trabajar', 'Las distracciones, fuera', '¿A qué vienes?', '¿Lo has terminado?'],
    done: 'Sí, hecho',
    end: 'Gratis. Sin cuentas.<br>Tus datos no salen del navegador.',
  },
  en: {
    host: 'feed.example',
    site: 'Feed',
    posts: ['27 cats who hate Mondays', "You won't believe what came next", 'The video everyone is sharing', 'Quiz: which toast are you?', "Ten hacks you don't need", 'The argument of the day', 'One more video, then stop', 'Most watched today', 'Someone is wrong on the internet'],
    profile: 'General',
    task: 'Finish the thesis draft',
    intention: 'Wish Ana a happy birthday',
    captions: ['Here again?', "Type what you're working on", 'Distractions, gone', 'What did you come for?', 'Did you finish it?'],
    done: 'Yes, done',
    end: 'Free. No accounts.<br>Your data never leaves your browser.',
  },
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const run = promisify(execFile);
const ffmpeg = (args) => {
  const job = run('ffmpeg', ['-nostdin', '-y', '-v', 'error', ...args]);
  children.add(job.child);
  return job;
};
const font = (family, slug, weight) =>
  `@font-face{font-family:'${family}';font-weight:${weight};src:url('${pathToFileURL(path.resolve(`node_modules/@fontsource-variable/${slug}/files/${slug}-latin-wght-normal.woff2`)).href}') format('woff2-variations')}`;
const BASE_CSS = `${font('Kreon', 'kreon', '300 700')}${font('Source Sans 3', 'source-sans-3', '200 900')}
  *{box-sizing:border-box}html,body{margin:0;width:1920px;height:1080px;overflow:hidden;color:#eef4f1;font-family:'Source Sans 3',sans-serif;background:radial-gradient(75% 90% at 50% 45%,#22574a,#13382d 50%,#0a2018)}`;
const ICON = pathToFileURL(path.resolve('store/icon.svg')).href;

// ── Navegador ────────────────────────────────────────────────────────────────
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });
const profile = fs.mkdtempSync(path.join(path.resolve(TMP), 'perfil-'));
const browser = spawn(process.env.BROWSER ?? 'brave', [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--hide-scrollbars',
  `--load-extension=${EXT}`, `--disable-extensions-except=${EXT}`, 'about:blank',
], { stdio: 'ignore' });
const children = new Set([browser]);
process.on('exit', () => children.forEach((c) => c.kill()));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(1));

const portFile = path.join(profile, 'DevToolsActivePort');
for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await sleep(100);
await sleep(200);
const [port, wsPath] = fs.readFileSync(portFile, 'utf8').split('\n');
const ws = new WebSocket(`ws://127.0.0.1:${port}${wsPath}`);
await new Promise((r) => (ws.onopen = r));
let lastId = 0;
const pending = new Map();
const listeners = new Set();
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id) { pending.get(d.id)?.(d); pending.delete(d.id); } else for (const l of listeners) l(d);
};
const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const id = ++lastId;
    const late = setTimeout(() => reject(new Error(`${method}: sin respuesta`)), 20000);
    pending.set(id, (d) => (clearTimeout(late), d.error ? reject(new Error(`${method}: ${d.error.message}`)) : resolve(d.result)));
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });

let worker;
for (let i = 0; i < 100 && !worker; i++) {
  await sleep(100);
  worker = (await send('Target.getTargets')).targetInfos.find((t) => t.type === 'service_worker' && t.url.startsWith('chrome-extension://'));
}
if (!worker) throw new Error('No se cargó la extensión: ¿has hecho npm run build?');
const extension = `chrome-extension://${new URL(worker.url).host}`;

const attach = async (targetId) => (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
const evaluate = async (sid, expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sid);
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};
const W = await attach(worker.targetId);
const setStorage = (o) => evaluate(W, `chrome.storage.local.set(${JSON.stringify(o)})`);

/** Una pestaña con lo justo para grabarla. */
async function openTab() {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const sid = await attach(targetId);
  await send('Page.enable', {}, sid);
  await send('Emulation.setFocusEmulationEnabled', { enabled: true }, sid);
  const tab = {
    sid,
    zoom: 1,
    ev: (e) => evaluate(sid, e),
    size: (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }, sid),
    go: (url) => send('Page.navigate', { url }, sid),
    activate: () => send('Target.activateTarget', { targetId }),
    async waitFor(expr, ms = 10000) {
      for (const end = Date.now() + ms; Date.now() < end; await sleep(80)) if (await tab.ev(`!!(${expr})`).catch(() => false)) return;
      throw new Error(`No apareció: ${expr}`);
    },
    async type(text, ms) {
      for (const c of text) { await send('Input.insertText', { text: c }, sid); await sleep(ms / text.length); }
    },
    async png(file) {
      fs.writeFileSync(file, Buffer.from((await send('Page.captureScreenshot', { format: 'png' }, sid)).data, 'base64'));
    },
    /** Pone el puntero dibujado (el de verdad no sale en la grabación) y lo lleva a un elemento. */
    async point(expr, ms = 700) {
      await tab.ev(`(async () => {
        const z = ${tab.zoom}, r = (${expr}).getBoundingClientRect();
        let c = document.getElementById('puntero');
        if (!c) {
          c = document.createElement('div'); c.id = 'puntero';
          c.innerHTML = '<svg width="34" height="34" viewBox="0 0 24 24"><path d="M5 2v17l4.5-4 3 6.5 3-1.4-3-6.3H19z" fill="#fff" stroke="#10261f" stroke-width="1.4" stroke-linejoin="round"/></svg>';
          Object.assign(c.style, { position: 'fixed', zIndex: 2147483647, pointerEvents: 'none', left: innerWidth / z * .8 + 'px', top: innerHeight / z * .92 + 'px', transform: 'scale(' + 1.3 / z + ')', transformOrigin: '0 0' });
          document.documentElement.append(c); c.getBoundingClientRect();
        }
        c.style.transition = 'left ${ms}ms ease-in-out, top ${ms}ms ease-in-out';
        c.style.left = (r.left + r.width * .6) / z + 'px'; c.style.top = (r.top + r.height * .55) / z + 'px';
      })()`);
      await sleep(ms + 120);
    },
    async click(expr) {
      await tab.point(expr);
      await tab.ev(`(${expr}).click()`);
    },
    /** Agranda la página: el popup mide 320 px y en el vídeo tiene que leerse. */
    async scale(zoom) {
      tab.zoom = zoom;
      await tab.ev(`document.documentElement.style.zoom = ${zoom}`);
    },
    /** Captura fotograma a fotograma: fluido aunque el equipo vaya cargado. `step(0…1)` da el JS de cada paso. */
    async recordSteps(name, seconds, step) {
      const dir = path.join(TMP, name);
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(dir, { recursive: true });
      await tab.activate();
      const total = Math.round(seconds * FPS);
      const list = [];
      for (let i = 0; i < total; i++) {
        await tab.ev(step(i / (total - 1)));
        const file = `${String(i).padStart(5, '0')}.jpg`;
        const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 95 }, sid);
        fs.writeFileSync(path.join(dir, file), Buffer.from(data, 'base64'));
        list.push(`file '${file}'\nduration ${(1 / FPS).toFixed(5)}`);
      }
      fs.writeFileSync(path.join(dir, 'list.txt'), `${list.join('\n')}\n`);
      console.log(`  ${name}: ${total} fotogramas`);
      return { name, seconds, list: path.join(dir, 'list.txt') };
    },
    /** Graba lo que pasa durante \`action\` y lo deja en \`seconds\` segundos justos. */
    async record(name, seconds, action) {
      const dir = path.join(TMP, name);
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(dir, { recursive: true });
      const frames = [];
      const save = (data, at) => { const file = `${String(frames.length).padStart(5, '0')}.jpg`; fs.writeFileSync(path.join(dir, file), Buffer.from(data, 'base64')); frames.push({ file, at }); };
      const listen = (d) => {
        if (d.method !== 'Page.screencastFrame' || d.sessionId !== sid) return;
        save(d.params.data, Date.now());
        send('Page.screencastFrameAck', { sessionId: d.params.sessionId }, sid).catch(() => {});
      };
      await tab.activate();
      const begin = Date.now();
      save((await send('Page.captureScreenshot', { format: 'jpeg', quality: 95 }, sid)).data, begin);
      listeners.add(listen);
      await send('Page.startScreencast', { format: 'jpeg', quality: 95, everyNthFrame: 1 }, sid);
      await action();
      const used = (Date.now() - begin) / 1000;
      if (used > seconds) console.warn(`  ${name}: la acción dura ${used.toFixed(1)} s y la escena ${seconds} s; se corta`);
      await sleep(Math.max(0, seconds * 1000 - (Date.now() - begin)));
      listeners.delete(listen);
      await send('Page.stopScreencast', {}, sid);
      const end = Math.max(begin + seconds * 1000, frames.at(-1).at + 1);
      const list = frames.map((f, i) => `file '${f.file}'\nduration ${(((frames[i + 1]?.at ?? end) - f.at) / 1000).toFixed(3)}`);
      fs.writeFileSync(path.join(dir, 'list.txt'), `${list.join('\n')}\nfile '${frames.at(-1).file}'\n`);
      console.log(`  ${name}: ${frames.length} fotogramas`);
      return { name, seconds, list: path.join(dir, 'list.txt') };
    },
  };
  return tab;
}

// ── La web inventada ─────────────────────────────────────────────────────────
const sitePage = (T) => `<!doctype html><meta charset="utf-8"><title>${T.site}</title><style>
  body{margin:0;background:#f3f1f6;color:#241f2e;font-family:system-ui,sans-serif}
  header{position:sticky;top:0;background:#fff;padding:18px 48px;font-size:28px;font-weight:800;color:#d6336c;border-bottom:1px solid #ddd;z-index:1}
  main{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;padding:32px 48px}
  a{display:block;background:#fff;border-radius:16px;overflow:hidden;color:inherit;text-decoration:none;font-size:22px;font-weight:600}
  a i{display:flex;height:220px;align-items:center;justify-content:center}
  a i::after{content:'';border:solid transparent;border-width:26px 0 26px 42px;border-left-color:#ffffffd9}
  a span{display:block;padding:18px 20px 22px}
</style><header>${T.site}</header><main>${[...T.posts, ...T.posts].map((p, i) => `<a href="/${i}"><i style="background:linear-gradient(135deg,hsl(${(i * 67 + 330) % 360} 80% 62%),hsl(${(i * 67 + 30) % 360} 85% 55%))"></i><span>${p}</span></a>`).join('')}</main>`;

async function serveSite(tab, T) {
  await send('Fetch.enable', { patterns: [{ urlPattern: `*://${T.host}/*` }] }, tab.sid);
  const listen = (d) => {
    if (d.method !== 'Fetch.requestPaused' || d.sessionId !== tab.sid) return;
    send('Fetch.fulfillRequest', {
      requestId: d.params.requestId, responseCode: 200,
      responseHeaders: [{ name: 'content-type', value: 'text/html; charset=utf-8' }],
      body: Buffer.from(sitePage(T)).toString('base64'),
    }, tab.sid).catch(() => {});
  };
  listeners.add(listen);
}

// ── Montaje ──────────────────────────────────────────────────────────────────

async function still(stage, file, body, css = '') {
  await stage.activate(); // en segundo plano no se pinta y la captura no llega
  const html = `${file}.html`;
  fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>${BASE_CSS}${css}</style>${body}`);
  await stage.go(pathToFileURL(path.resolve(html)).href);
  await sleep(200);
  await stage.waitFor(`document.readyState === 'complete'`);
  await stage.ev(`document.fonts.ready.then(() => 1)`);
  await sleep(200);
  await stage.png(file);
}

/** Junta grabación, fondo y rótulo en un clip. */
async function scene(stage, clip, box, caption, host) {
  const base = path.join(TMP, `${clip.name}`);
  const pos = `position:absolute;left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px;border-radius:${box.radius}`;
  const words = host
    ? `<h1 style="position:absolute;left:0;right:0;top:44px;text-align:center;font-size:76px">${caption}</h1>
       <div style="position:absolute;left:${box.x}px;top:${box.y - 54}px;width:${box.w}px;height:54px;border-radius:18px 18px 0 0;background:#e9eeeb;display:flex;align-items:center;gap:10px;padding:0 22px">
         ${'<b style="width:14px;height:14px;border-radius:50%;background:#b3c2bb"></b>'.repeat(3)}
         <span style="margin-left:16px;flex:1;background:#fff;border-radius:99px;padding:5px 20px;font-size:20px;color:#3c4d46">${host}</span></div>`
    : `<div style="position:absolute;left:130px;top:0;bottom:0;width:760px;display:flex;flex-direction:column;justify-content:center">
         <div style="display:flex;align-items:center;gap:16px;font:400 36px Kreon;margin-bottom:44px"><img src="${ICON}" width="56">MindSharpener</div>
         <h1 style="font-size:96px">${caption}</h1></div>`;
  await still(stage, `${base}-fondo.png`, `${words}<div style="${pos};box-shadow:0 30px 90px rgba(0,0,0,.5)"></div>`, 'h1{margin:0;font-family:Kreon;font-weight:400;line-height:1.05;text-wrap:balance}');
  await still(stage, `${base}-mascara.png`, `<div style="position:absolute;inset:0;background:#000"></div><div style="position:absolute;left:0;top:0;width:${box.w}px;height:${box.h}px;border-radius:${box.radius};background:#fff"></div>`);
  const encoded = ffmpeg([
    '-framerate', String(FPS), '-i', `${base}-fondo.png`,
    '-f', 'concat', '-i', clip.list,
    '-framerate', String(FPS), '-i', `${base}-mascara.png`,
    '-filter_complex', `[1:v]fps=${FPS},scale=${box.w}:${box.h}:flags=lanczos,setsar=1,format=yuv420p,tpad=stop_mode=clone:stop_duration=2[c];[2:v]crop=${box.w}:${box.h}:0:0,format=gray,${HOLD}[m];[c][m]alphamerge[r];[0:v]format=yuv420p,${HOLD}[f];[f][r]overlay=${box.x}:${box.y}:format=yuv420,setsar=1`,
    '-t', String(clip.seconds), '-r', String(FPS), '-c:v', 'libx264', '-crf', '10', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', `${base}.mp4`,
  ]);
  return { file: `${base}.mp4`, seconds: clip.seconds, encoded };
}

async function join(clips, file) {
  await Promise.all(clips.map((c) => c.encoded));
  let at = 0;
  let prev = '0:v';
  const steps = clips.slice(1).map((_, i) => {
    at += clips[i].seconds - FADE;
    const out = `v${i + 1}`;
    const step = `[${prev}][${i + 1}:v]xfade=transition=fade:duration=${FADE}:offset=${at.toFixed(2)}[${out}]`;
    prev = out;
    return step;
  });
  await ffmpeg([...clips.flatMap((c) => ['-i', c.file]), '-filter_complex', `${steps.join(';')};[${prev}]scale=in_color_matrix=bt601:out_color_matrix=bt709:out_range=tv,format=yuv420p[out]`, '-map', '[out]',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-c:v', 'libx264', '-crf', '17', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file]);
}

// ── Datos de ejemplo ─────────────────────────────────────────────────────────
function sampleHistory() {
  const history = {};
  const minutes = [75, 135, 145, 125, 150, 60, 0, 130, 140, 95, 125, 155, 0, 45, 120, 135, 80, 150, 125, 0, 70, 130, 145, 110, 125, 160, 30, 0, 125, 140];
  minutes.forEach((focus, off) => {
    const d = new Date();
    d.setDate(d.getDate() - off);
    if (focus) history[d.toLocaleDateString('sv')] = { focus, sessions: Math.max(1, Math.round(focus / 45)), blocked: focus % 7 };
  });
  return history;
}
const button = (text) => `[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === ${JSON.stringify(text)})`;

/** Recorre la extensión y graba las seis escenas. */
async function recordScenes(lang, T) {
  await evaluate(W, `chrome.storage.local.clear()`);
  await sleep(1000); // el background recrea los valores por defecto; que no pise los de ejemplo
  const settings = {
    friction: 'phrase', waitSeconds: 30, language: lang, dailyGoalMinutes: 120, lastProfileId: 'general',
    pomodoro: { enabled: false, breakMinutes: 5, longBreakMinutes: 15, longBreakEvery: 4, autoStartFocus: false },
    pause: { sites: [T.host], waitSeconds: 3, dailyLimit: 15 },
  };
  await setStorage({
    profiles: [{ id: 'general', name: T.profile, mode: 'blocklist', blocklist: [T.host], allowlist: [] }],
    settings: { ...settings, pause: { ...settings.pause, sites: [] } },
    history: sampleHistory(),
    session: null,
  });
  await sleep(800);
  const web = await openTab();
  const popup = await openTab();
  await web.size(BROWSER_BOX.w, BROWSER_BOX.h);
  await serveSite(web, T);

  // 1. La web que distrae.
  await web.go(`https://${T.host}/`);
  await web.waitFor(`document.querySelector('main a')`);
  const c1 = await web.recordSteps(`${lang}-1`, SECONDS[0], (p) => `scrollTo(0, ${620 * p * p * (3 - 2 * p)})`);

  // 2. Escribir la tarea y empezar, en el popup.
  const openPopup = async (ready) => {
    await popup.go('about:blank');
    await popup.size(POPUP.w, POPUP.h);
    await popup.go(`${extension}/popup.html`);
    await popup.waitFor(ready);
    await popup.scale(POPUP.w / 320);
    await sleep(1200);
    // El atajo lo da el navegador en su idioma.
    if (lang === 'en') await popup.ev(`(() => {
      const fix = () => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (w.currentNode.nodeValue.includes('Mayús')) w.currentNode.nodeValue = w.currentNode.nodeValue.replace('Mayús', 'Shift'); };
      fix(); new MutationObserver(fix).observe(document.body, { childList: true, subtree: true });
    })()`);
    const height = await popup.ev(`document.querySelector('#root header').parentElement.getBoundingClientRect().height`);
    if (height > POPUP.h) console.warn(`  el popup mide ${Math.round(height)} px y se corta en ${POPUP.h}`);
  };
  await openPopup(`document.querySelector('form')`);
  await popup.ev(`document.querySelector('form input').focus()`);
  const c2 = await popup.record(`${lang}-2`, SECONDS[1], async () => {
    await sleep(900);
    await popup.type(T.task, 2800);
    await sleep(400);
    await popup.click(`document.querySelector('form button[type=submit]')`);
  });

  // 3. Con la sesión en marcha, un clic en esa web lleva a la página de foco.
  await sleep(500);
  const c3 = await web.record(`${lang}-3`, SECONDS[2], async () => {
    await sleep(500);
    await web.click(`document.querySelectorAll('main a')[4]`);
    await web.waitFor(`location.protocol === 'chrome-extension:'`);
  });

  // 4. Sin sesión, la pausa consciente.
  await setStorage({ session: null, settings });
  await web.go('about:blank');
  await sleep(800);
  await web.go(`https://${T.host}/`);
  await web.waitFor(`document.querySelector('input')`);
  await web.scale(1.4);
  await web.ev(`document.querySelector('main').style.minHeight = '${Math.round(BROWSER_BOX.h / 1.4)}px'`);
  const c4 = await web.record(`${lang}-4`, SECONDS[3], async () => {
    await sleep(700);
    await web.type(T.intention, 2600);
    await sleep(700);
    await web.click(`[...document.querySelectorAll('button')].find((b) => !b.disabled && b.textContent.includes('5'))`);
    await web.waitFor(`document.querySelector('main a')`);
  });

  // 5. Fin de la sesión y progreso.
  const now = Date.now();
  await setStorage({ session: { kind: 'focus', startedAt: now - 50 * 60000 + 1500, endsAt: now + 1500, task: T.task, cycle: 1, focusMinutes: 50, profileId: 'general' } });
  await sleep(3000);
  await openPopup(button(T.done));
  const c5 = await popup.record(`${lang}-5`, SECONDS[4], async () => {
    await sleep(1100);
    await popup.click(button(T.done));
  });
  await popup.go('about:blank');
  await popup.size(PROGRESS.w, PROGRESS.h);
  await popup.go(`${extension}/options.html#progress`);
  await popup.waitFor(`document.querySelector('section svg')`);
  await popup.ev(`(() => { const s = document.createElement('style'); s.textContent = 'aside, main > p { display: none !important } main { padding: 28px !important } .max-w-5xl { display: block !important; padding: 0 !important }'; document.head.append(s); })()`);
  await popup.scale(1.25);
  await sleep(600);
  const c6 = await popup.record(`${lang}-6`, SECONDS[5], () => sleep(100));
  return [c1, c2, c3, c4, c5, c6];
}

for (const lang of ONLY ? [ONLY] : ['es', 'en']) {
  const T = TEXT[lang];
  console.log(lang);
  const [c1, c2, c3, c4, c5, c6] = STEP === 'montar'
    ? SECONDS.map((seconds, i) => ({ name: `${lang}-${i + 1}`, seconds, list: path.join(TMP, `${lang}-${i + 1}`, 'list.txt') }))
    : await recordScenes(lang, T);
  const stage = await openTab();
  await stage.size(1920, 1080);
  const clips = [];

  // Montaje.
  clips.push(await scene(stage, c1, BROWSER_BOX, T.captions[0], T.host));
  clips.push(await scene(stage, c2, POPUP, T.captions[1]));
  clips.push(await scene(stage, c3, BROWSER_BOX, T.captions[2], T.host));
  clips.push(await scene(stage, c4, BROWSER_BOX, T.captions[3], T.host));
  clips.push(await scene(stage, c5, POPUP, T.captions[4]));
  clips.push(await scene(stage, c6, PROGRESS, T.captions[4]));
  const end = path.join(TMP, `${lang}-7`);
  await still(stage, `${end}.png`, `<div style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center"><img src="${ICON}" width="250"><div style="font:400 128px/1 Kreon;margin:36px 0 40px">MindSharpener</div><p style="margin:0;font-size:52px;line-height:1.35;color:#b4cbc1">${T.end}</p></div>`);
  const encoded = ffmpeg(['-framerate', String(FPS), '-i', `${end}.png`, '-t', String(END_SECONDS), '-vf', `format=yuv420p,${HOLD},setsar=1`, '-c:v', 'libx264', '-crf', '10', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', `${end}.mp4`]);
  clips.push({ file: `${end}.mp4`, seconds: END_SECONDS, encoded });
  const file = path.join(OUT, `mindsharpener-${lang}.mp4`);
  await join(clips, file);
  console.log(`  ${file}`);
}
ws.close();
process.exit(0);
