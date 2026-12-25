// Genera el vídeo promocional de la ficha: <salida>/mindsharpener-<idioma>.mp4 (1920×1080, 46 s) y el mismo
// con música, mindsharpener-<idioma>-musica.mp4.
//
//   npm run build
//   node scripts/promo-video.mjs <salida> <carpeta-temporal> [es|en] [montar|carteles]
//
// Graba la extensión real con datos de ejemplo, en un navegador aparte con un perfil temporal.
// Necesita ffmpeg y Brave o Chromium (BROWSER=<ejecutable> para elegirlo). La web que distrae
// es inventada (dominio .example): su contenido se sirve desde aquí, sin salir a internet.
import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';
import { writeMusic } from './promo-music.mjs';

// Con «montar» no graba: rehace el vídeo con lo grabado antes en esa carpeta temporal. Con «carteles» graba solo los carteles.
const [, , OUT, TMP, ONLY, STEP] = process.argv;
if (!OUT || !TMP) throw new Error('Uso: node scripts/promo-video.mjs <salida> <carpeta-temporal> [es|en] [montar|carteles]');
const EXT = path.resolve('.output/chrome-mv3');
const FPS = 30;
const FADE = 0.25;
/** Lo que se ve de cada escena, sin contar el fundido. Múltiplos de 0,5 s: el pulso de la música. */
const SCENES = { reloj: 6.5, marca: 2.5, tarea: 6.5, foco: 3.5, rapido: 3, hecho: 3, progreso: 2.5, pregunta: 2, pausa: 6.5, cinco: 2.5, vuelta: 2.5, final: 5 };
const seconds = (name) => SCENES[name] + (name === 'final' ? 0 : FADE);
/** Las páginas llenan la pantalla, ampliadas para que se lean. */
const FOCUS_ZOOM = 1.45;
const PAUSE_ZOOM = 1.9;
/** Dónde va el popup y el progreso dentro del 1920×1080. */
const POPUP = { x: 1072, y: 0, w: 736, h: 1080, radius: '0' };
const PROGRESS = { x: 850, y: 65, w: 1000, h: 950, radius: '28px' };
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
    clock: { from: 'Solo ibas a mirar una cosa.', to: 'Y se te ha ido la tarde.', five: 'Cinco minutos.', h12: false },
    brand: 'Saca punta a tu atención.',
    fast: 'A cámara rápida',
    again: '¿Seguro que solo una cosa?',
    captions: { tarea: 'Di en qué vas a trabajar', hecho: '¿Lo has terminado?', progreso: 'Cada día, un lápiz' },
    yes: 'Sí, ya está',
    done: 'Sí, hecho',
    end: ['Sin IA.', 'Sin cuentas.', 'Tus datos no salen del navegador.'],
    free: 'Gratis y de código abierto',
  },
  en: {
    host: 'feed.example',
    site: 'Feed',
    posts: ['27 cats who hate Mondays', "You won't believe what came next", 'The video everyone is sharing', 'Quiz: which toast are you?', "Ten hacks you don't need", 'The argument of the day', 'One more video, then stop', 'Most watched today', 'Someone is wrong on the internet'],
    profile: 'General',
    task: 'Finish the thesis draft',
    intention: 'Wish Ana a happy birthday',
    clock: { from: 'You were only checking one thing.', to: 'And there goes your afternoon.', five: 'Five minutes.', h12: true },
    brand: 'Sharpen your attention.',
    fast: 'Sped up',
    again: 'Sure it’s just one thing?',
    captions: { tarea: "Say what you're working on", hecho: 'Did you finish it?', progreso: 'Every day, a pencil' },
    yes: "Yes, I'm done",
    done: 'Yes, done',
    end: ['No AI.', 'No accounts.', 'Your data never leaves your browser.'],
    free: 'Free and open source',
  },
};

// En el vídeo siempre es media tarde, se grabe cuando se grabe.
const west = Math.max(-14, new Date().getUTCHours() - 16);
process.env.TZ = `Etc/GMT${west < 0 ? '-' : '+'}${Math.abs(west)}`;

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
    /** Amplía todo lo que se abra en la pestaña desde el primer fotograma, y deja adelantar el reloj de la extensión. */
    async zoomAll(zoom) {
      if (tab.script) await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: tab.script }, sid);
      tab.zoom = zoom;
      tab.script = (await send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
        const inside = location.protocol === 'chrome-extension:';
        const sheet = new CSSStyleSheet();
        sheet.replaceSync('html{zoom:${zoom}}' + (inside ? 'main{min-height:${1080 / zoom}px !important}' : ''));
        document.adoptedStyleSheets = [sheet];
        if (!inside) return;
        for (const [k, v] of [['innerWidth', ${1920 / zoom}], ['innerHeight', ${1080 / zoom}]]) Object.defineProperty(window, k, { get: () => v });
        let ahead = 0;
        const ticks = [], now = Date.now.bind(Date), every = window.setInterval.bind(window);
        window.setInterval = (fn, ms, ...rest) => { if (ms === 1000) ticks.push(fn); return every(fn, ms, ...rest); };
        Date.now = () => now() + ahead;
        window.adelantar = (at) => { ahead = at - now(); ticks.forEach((fn) => fn()); };
      })()` }, sid)).identifier;
    },
    /** Captura fotograma a fotograma: fluido aunque el equipo vaya cargado. `step(0…1)` da el JS de cada paso; si devuelve lo mismo que antes, se repite la imagen. */
    async recordSteps(name, seconds, step) {
      const dir = path.join(TMP, name);
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(dir, { recursive: true });
      await tab.activate();
      const total = Math.round(seconds * FPS);
      const list = [];
      let file;
      let last;
      for (let i = 0; i < total; i++) {
        const state = await tab.ev(step(i / (total - 1)));
        if (!file || state === undefined || state !== last) {
          file = `${String(i).padStart(5, '0')}.jpg`;
          const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 95 }, sid);
          fs.writeFileSync(path.join(dir, file), Buffer.from(data, 'base64'));
        }
        last = state;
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
const KREON = fs.readFileSync('node_modules/@fontsource-variable/kreon/files/kreon-latin-wght-normal.woff2').toString('base64');
const sitePage = (T) => `<!doctype html><meta charset="utf-8"><title>${T.site}</title><style>
  @font-face{font-family:Kreon;font-weight:300 700;src:url(data:font/woff2;base64,${KREON}) format('woff2-variations')}
  html{scrollbar-width:none}
  body{margin:0;background:#f3f1f6;color:#241f2e;font-family:system-ui,sans-serif}
  header{position:sticky;top:0;background:#fff;padding:18px 48px;font-size:28px;font-weight:800;color:#d6336c;border-bottom:1px solid #ddd;z-index:1}
  main{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;padding:32px 48px}
  a{display:block;background:#fff;border-radius:16px;overflow:hidden;color:inherit;text-decoration:none;font-size:22px;font-weight:600}
  a i{display:flex;height:220px;align-items:center;justify-content:center}
  a i::after{content:'';border:solid transparent;border-width:26px 0 26px 42px;border-left-color:#ffffffd9}
  a span{display:block;padding:18px 20px 22px}
</style><header>${T.site}</header><main>${Array(7).fill(T.posts).flat().map((p, i) => `<a href="/${i}"><i style="background:linear-gradient(135deg,hsl(${(i * 67 + 330) % 360} 80% 62%),hsl(${(i * 67 + 30) % 360} 85% 55%))"></i><span>${p}</span></a>`).join('')}</main>`;

/** Un reloj enorme sobre la web, con una frase. */
const clockOverlay = (zoom) => `(() => {
  document.getElementById('reloj')?.remove();
  const o = document.createElement('div'); o.id = 'reloj';
  o.style.cssText = 'position:fixed;inset:0;zoom:${1 / zoom};z-index:9;color:#eef4f1;font-family:Kreon;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:30px';
  o.innerHTML = '<p style="margin:0;font-size:112px;font-weight:400;line-height:1.1"></p><b style="font-size:400px;font-weight:400;line-height:1;font-variant-numeric:tabular-nums"></b>';
  document.body.append(o);
  return document.fonts.load('400 100px Kreon').then(() => 1);
})()`;
const clockStep = ({ text, minutes, veil, scroll, h12 }) => {
  const m = Math.floor(minutes);
  const hour = Math.floor(m / 60);
  const time = `${h12 ? ((hour + 11) % 12) + 1 : hour}:${String(m % 60).padStart(2, '0')}`;
  return `(() => { const o = document.getElementById('reloj'); scrollTo(0, ${scroll.toFixed(1)}); o.style.background = 'rgba(8,28,22,${veil.toFixed(3)})';
    o.children[0].textContent = ${JSON.stringify(text)}; o.children[1].textContent = '${time}'; return [scrollY, ${veil.toFixed(3)}, ${JSON.stringify(text)}, '${time}'].join(); })()`;
};
/** Avance de 0 a 1 entre dos momentos, con arranque y frenada suaves. */
const ease = (p, from, to) => { const x = Math.min(1, Math.max(0, (p - from) / (to - from))); return x * x * (3 - 2 * x); };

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
async function scene(stage, clip, box, caption) {
  const base = path.join(TMP, `${clip.name}`);
  const pos = `position:absolute;left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px;border-radius:${box.radius}`;
  await still(stage, `${base}-fondo.png`, `<h1 style="position:absolute;left:110px;top:0;bottom:0;width:${box.x - 170}px;display:flex;align-items:center;font-size:132px">${caption}</h1><div style="${pos};box-shadow:0 30px 90px rgba(0,0,0,.5)"></div>`, 'h1{margin:0;font-family:Kreon;font-weight:400;line-height:1.05}');
  await still(stage, `${base}-mascara.png`, `<div style="position:absolute;inset:0;background:#000"></div><div style="position:absolute;left:0;top:0;width:${box.w}px;height:${box.h}px;border-radius:${box.radius};background:#fff"></div>`);
  return encode(clip, [
    '-framerate', String(FPS), '-i', `${base}-fondo.png`,
    '-framerate', String(FPS), '-i', `${base}-mascara.png`,
    '-filter_complex', `[0:v]fps=${FPS},scale=${box.w}:${box.h}:flags=lanczos,setsar=1,format=yuv420p,tpad=stop_mode=clone:stop_duration=2[c];[2:v]crop=${box.w}:${box.h}:0:0,format=gray,${HOLD}[m];[c][m]alphamerge[r];[1:v]format=yuv420p,${HOLD}[f];[f][r]overlay=${box.x}:${box.y}:format=yuv420,setsar=1`,
  ]);
}

/** Un clip que ya ocupa toda la pantalla. */
const full = (clip) => encode(clip, ['-vf', `fps=${FPS},scale=1920:1080:flags=lanczos,setsar=1,format=yuv420p,tpad=stop_mode=clone:stop_duration=2`]);

function encode(clip, args) {
  const file = path.join(TMP, `${clip.name}.mp4`);
  const encoded = ffmpeg(['-f', 'concat', '-i', clip.list, ...args, '-t', String(clip.seconds), '-r', String(FPS), '-c:v', 'libx264', '-crf', '10', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', file]);
  return { file, seconds: clip.seconds, encoded };
}

/** Lápiz tumbado con la punta en el origen, mirando a la izquierda y abajo. El dibujo es el de components/Pencil.tsx. */
const PENCIL = (() => {
  const h = 64, b = 330, tip = b + h * 1.6, cap = h * 0.42, g = b + h * 1.15;
  const y = [0, 0.27 * h, 0.73 * h, h];
  const edge = (v) => h / 2 + (v - h / 2) * 0.28;
  const band = (i, bulge, fill) => `<path fill="${fill}" d="M${cap} ${y[i]}H${b}Q${b + h * bulge} ${(y[i] + y[i + 1]) / 2} ${b} ${y[i + 1]}H${cap}z"/>`;
  return `<g transform="rotate(128) translate(${-tip} ${-h / 2})">
    ${['#b07f49', '#e0b982', '#f3dcb4'].map((c, i) => `<path fill="${c}" d="M${b - 1} ${y[i]}L${tip} ${h / 2}L${b - 1} ${y[i + 1]}z"/>`).join('')}
    <path fill="#4b5954" d="M${g} ${edge(0)}L${tip} ${h / 2}L${g} ${edge(h)}z"/>
    ${band(0, 0.3, '#a56d08')}${band(1, 0.62, '#f0b125')}${band(2, 0.3, '#ffd468')}
    <path fill="#e8707b" d="M${cap} 0H${h * 0.24}Q0 0 0 ${h * 0.24}V${h * 0.76}Q0 ${h} ${h * 0.24} ${h}H${cap}z"/><rect fill="#1c2b25" x="${cap}" width="${h * 0.09}" height="${h}"/></g>`;
})();

/** Un cartel de texto que se anima: las palabras entran una a una. `draw` puede mover algo más con `p` y `s` (segundos). */
async function card(stage, name, length, html, css, draw = '') {
  const file = path.join(TMP, `${name}.html`);
  fs.writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${BASE_CSS}body{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-family:Kreon}.w{display:inline-block;white-space:pre}${css}</style>${html}
    <script>const words = [...document.querySelectorAll('[data-at]')].flatMap((el) => {
      const at = +el.dataset.at, gap = +(el.dataset.gap ?? .1), parts = el.dataset.whole === undefined ? el.textContent.split(/(?<= )/) : null;
      if (!parts) return [[el, at]];
      el.textContent = '';
      return parts.map((t, i) => { const w = document.createElement('span'); w.className = 'w'; w.textContent = t; el.append(w); return [w, at + i * gap]; });
    });
    const soft = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
    function frame(p) { const s = p * ${length}; let state = ''; for (const [w, at] of words) { const k = soft((s - at) / .35); w.style.opacity = k; w.style.transform = 'translateY(' + 40 * (1 - k) + 'px)'; state += k.toFixed(3); } ${draw}; return state; }
    </script>`);
  await stage.activate();
  await stage.go(pathToFileURL(path.resolve(file)).href);
  await stage.waitFor(`window.frame && document.readyState === 'complete'`);
  await stage.ev(`document.fonts.ready.then(() => 1)`);
  await stage.ev('frame(1)');
  await stage.ev(`document.fonts.ready.then(() => 1)`);
  return stage.recordSteps(name, length, (p) => `frame(${p})`);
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
  const minutes = [95, 135, 145, 125, 150, 60, 0, 130, 140, 95, 125, 155, 0, 45, 120, 135, 80, 150, 125, 0, 70, 130, 145, 110, 125, 160, 30, 0, 125, 140];
  minutes.forEach((focus, off) => {
    const d = new Date();
    d.setDate(d.getDate() - off);
    if (focus) history[d.toLocaleDateString('sv')] = { focus, sessions: Math.max(1, Math.round(focus / 45)), blocked: focus % 7 };
  });
  return history;
}
const button = (text) => `[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === ${JSON.stringify(text)})`;

/** Recorre la extensión y graba sus escenas. */
async function recordScenes(lang, T) {
  await evaluate(W, `chrome.storage.local.clear()`);
  await sleep(1000); // el background recrea los valores por defecto; que no pise los de ejemplo
  const settings = {
    friction: 'phrase', waitSeconds: 30, language: lang, dailyGoalMinutes: 120, lastProfileId: 'general',
    pomodoro: { enabled: false, breakMinutes: 5, longBreakMinutes: 15, longBreakEvery: 4, autoStartFocus: false },
    pause: { sites: [T.host], waitSeconds: 2, dailyLimit: 15 },
  };
  await setStorage({
    profiles: [{ id: 'general', name: T.profile, mode: 'blocklist', blocklist: [T.host], allowlist: [] }],
    settings: { ...settings, pause: { ...settings.pause, sites: [] } },
    history: sampleHistory(),
    session: null,
  });
  await sleep(800);
  const clips = {};
  const name = (scene) => `${lang}-${scene}`;
  const web = await openTab();
  const popup = await openTab();
  // El reloj del popup se mira cada segundo y al empezar puede marcar 25:01 un instante; aquí, más a menudo.
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `{ const every = window.setInterval.bind(window); window.setInterval = (fn, ms, ...rest) => every(fn, ms === 1000 ? 50 : ms, ...rest); }` }, popup.sid);
  await web.size(1920, 1080);
  await web.zoomAll(FOCUS_ZOOM);
  await serveSite(web, T);

  // La web que distrae: ibas a mirar una cosa y se ha ido la tarde.
  await web.go(`https://${T.host}/`);
  await web.waitFor(`document.querySelector('main a')`);
  await web.ev(clockOverlay(FOCUS_ZOOM));
  clips.reloj = await web.recordSteps(name('reloj'), seconds('reloj'), (p) => {
    const k = ease(p, 0.24, 0.76);
    return clockStep({ ...T.clock, text: p < 0.78 ? T.clock.from : T.clock.to, minutes: 965 + 87 * k, scroll: 6500 * k, veil: 0.74 + 0.14 * ease(p, 0.72, 0.8) });
  });

  // Escribir la tarea y empezar, en el popup.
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
    // Plano cerrado: fuera la cabecera, del anillo al botón.
    await popup.ev(`document.querySelector('#root header').style.display = 'none'`);
  };
  await openPopup(`document.querySelector('form')`);
  await popup.ev(`document.querySelector('form input').focus()`);
  clips.tarea = await popup.record(name('tarea'), seconds('tarea'), async () => {
    await sleep(600);
    await popup.type(T.task, 2200);
    await sleep(300);
    await popup.click(`document.querySelector('form button[type=submit]')`);
  });

  // Con la sesión en marcha, un clic en esa web lleva a la página de foco.
  await web.ev(`document.getElementById('reloj').remove(); scrollTo(0, 300)`);
  await sleep(300);
  clips.foco = await web.record(name('foco'), seconds('foco'), async () => {
    await sleep(150);
    await web.click(`document.querySelectorAll('main a')[4]`);
    await web.waitFor(`location.protocol === 'chrome-extension:'`);
  });
  // La sesión entera en tres segundos: el lápiz se gasta y la viruta cierra el anillo.
  await web.ev(`chrome.storage.local.get('session').then(({ session }) => { window.fin = session.endsAt; document.getElementById('puntero')?.remove(); })`);
  await web.ev(`(() => { const l = document.createElement('div'); l.textContent = ${JSON.stringify(T.fast)}; l.style.cssText = 'position:fixed;right:32px;bottom:24px;font-size:19px;opacity:.7'; document.body.append(l); })()`);
  clips.rapido = await web.recordSteps(name('rapido'), seconds('rapido'), (p) => `(adelantar(window.fin - ${Math.round(1000 + 1488000 * (1 - ease(p, 0, 0.92)))}), new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))))`);

  // Fin de la sesión y progreso.
  const now = Date.now();
  await setStorage({ session: { kind: 'focus', startedAt: now - 25 * 60000 + 1500, endsAt: now + 1500, task: T.task, cycle: 1, focusMinutes: 25, profileId: 'general' } });
  await sleep(3000);
  await openPopup(button(T.done));
  clips.hecho = await popup.record(name('hecho'), seconds('hecho'), async () => {
    await sleep(700);
    await popup.click(button(T.done));
  });
  await popup.go('about:blank');
  await popup.size(PROGRESS.w, PROGRESS.h);
  await popup.go(`${extension}/options.html#progress`);
  await popup.waitFor(`document.querySelector('section svg')`);
  await popup.ev(`(() => { const s = document.createElement('style'); s.textContent = 'aside, main > p { display: none !important } main { padding: 28px !important } .max-w-5xl { display: block !important; padding: 0 !important }'; document.head.append(s); })()`);
  await popup.scale(1.4);
  await sleep(600);
  clips.progreso = await popup.record(name('progreso'), seconds('progreso'), () => sleep(100));

  // Sin sesión, la pausa consciente: la misma web, pero esta vez dices a qué vienes.
  await setStorage({ session: null, settings });
  await web.go('about:blank');
  await web.zoomAll(PAUSE_ZOOM);
  await sleep(800);
  await web.activate();
  await web.go(`https://${T.host}/`);
  await web.waitFor(`document.querySelector('input')`);
  await sleep(300);
  clips.pausa = await web.record(name('pausa'), seconds('pausa'), async () => {
    await sleep(500);
    await web.type(T.intention, 2300);
    await sleep(500);
    await web.click(`[...document.querySelectorAll('button')].find((b) => !b.disabled && b.textContent.includes('5'))`);
    await web.waitFor(`document.querySelector('main a')`);
  });
  await web.ev(clockOverlay(PAUSE_ZOOM));
  clips.cinco = await web.recordSteps(name('cinco'), seconds('cinco'), (p) => {
    const k = ease(p, 0.12, 0.7);
    return clockStep({ ...T.clock, text: T.clock.five, minutes: 965 + 5 * k, scroll: 260 * k, veil: 0.74 + 0.14 * ease(p, 0.7, 0.85) });
  });
  // Se acaba el tiempo y la extensión pregunta si lo has hecho.
  const at = Date.now();
  await setStorage({ pauses: { day: new Date(at).toLocaleDateString('sv'), used: { [T.host]: 5 }, active: [], ended: [{ domain: T.host, at, intention: T.intention }] } });
  await setStorage({ settings: { ...settings, waitSeconds: 31 } }); // cambiar los ajustes hace que el background vuelva a aplicar las reglas
  await web.go('about:blank');
  await sleep(1000);
  await web.go(`https://${T.host}/`);
  await web.waitFor(button(T.yes));
  await sleep(400);
  clips.vuelta = await web.record(name('vuelta'), seconds('vuelta'), async () => {
    await sleep(500);
    await web.point(button(T.yes));
  });
  return clips;
}

/** Los carteles, que no necesitan la extensión. */
async function recordCards(stage, lang, T) {
  const paper = 'body{background:#eef4f1;color:#12382d}';
  const yellow = 'body{background:#f7bd2a;color:#12382d}';
  return {
    marca: await card(stage, `${lang}-marca`, seconds('marca'),
      `<div data-at="0" data-whole style="position:absolute;top:110px;display:flex;align-items:center;gap:24px;font-size:64px"><img src="${ICON}" width="92">MindSharpener</div>
       <h1 data-at=".25" style="margin:0;font-size:150px;font-weight:400;line-height:1.1">${T.brand}</h1>
       <svg width="1920" height="1080" style="position:absolute;inset:0"><path id="raya" stroke="#12382d" stroke-width="9" stroke-linecap="round"/><g id="lapiz">${PENCIL}</g></svg>`,
      paper,
      `const k = soft((s - .5) / 1.3), x = 200 + 1540 * k, y = 690 + 5 * Math.sin(k * 26); document.getElementById('raya').setAttribute('d', 'M200 690H' + x); document.getElementById('lapiz').setAttribute('transform', 'translate(' + x + ' ' + y + ')'); state += k.toFixed(4)`),
    pregunta: await card(stage, `${lang}-pregunta`, seconds('pregunta'),
      `<h1 data-at="0" data-gap=".12" style="margin:0;max-width:1500px;font-size:190px;font-weight:400;line-height:1.05;text-wrap:balance">${T.again}</h1>`, yellow),
    final: await card(stage, `${lang}-final`, seconds('final'),
      `<img data-at="0" data-whole src="${ICON}" width="210"><div data-at=".1" data-whole style="font-size:136px;line-height:1;margin:30px 0 54px">MindSharpener</div>
       ${T.end.map((line, i) => `<div data-at="${0.7 + i * 0.5}" data-whole style="font-size:68px;line-height:1.3">${line}</div>`).join('')}
       <div data-at="2.4" data-whole style="font:400 40px 'Source Sans 3';color:#b4cbc1;margin-top:48px">${T.free}</div>`, ''),
  };
}

for (const lang of ONLY ? [ONLY] : ['es', 'en']) {
  const T = TEXT[lang];
  console.log(lang);
  const recorded = STEP
    ? Object.fromEntries(Object.keys(SCENES).map((s) => [s, { name: `${lang}-${s}`, seconds: seconds(s), list: path.join(TMP, `${lang}-${s}`, 'list.txt') }]))
    : await recordScenes(lang, T);
  const stage = await openTab();
  await stage.size(1920, 1080);
  if (STEP !== 'montar') Object.assign(recorded, await recordCards(stage, lang, T));

  // Montaje.
  const boxes = { tarea: POPUP, hecho: POPUP, progreso: PROGRESS };
  const clips = [];
  for (const s of Object.keys(SCENES)) clips.push(boxes[s] ? await scene(stage, recorded[s], boxes[s], T.captions[s]) : full(recorded[s]));
  const file = path.join(OUT, `mindsharpener-${lang}.mp4`);
  await join(clips, file);
  console.log(`  ${file}`);

  const lengths = Object.values(SCENES);
  const cuts = lengths.slice(0, -1).map((_, i) => lengths.slice(0, i + 1).reduce((a, b) => a + b));
  const wav = path.join(TMP, `${lang}.wav`);
  writeMusic(wav, cuts, lengths.reduce((a, b) => a + b));
  const loud = file.replace('.mp4', '-musica.mp4');
  await ffmpeg(['-i', file, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', loud]);
  console.log(`  ${loud}`);
}
ws.close();
process.exit(0);
