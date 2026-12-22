// Genera los iconos (public/icon/*.png y store/icon-128.png) a partir de store/icon.svg
// y store/icon-16.svg, que es el mismo lápiz con menos piezas para el tamaño más pequeño.
//
//   node scripts/icons.mjs [navegador]      (por defecto, brave)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const PORT = 9341;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ms-icons-'));
const browser = spawn(process.argv[2] ?? 'brave', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let page;
for (let i = 0; i < 50 && !page; i++) {
  await sleep(200);
  page = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => undefined);
}
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); pending.get(d.id)?.(d.result); };
const send = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });

await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
const icons = [16, 32, 48, 96, 128].map((size) => ({ size, margin: 0, out: `public/icon/${size}.png` }));
// El de la tienda lleva 16 px de margen transparente, como pide Google.
icons.push({ size: 128, margin: 16, out: 'store/icon-128.png' });
for (const { size, margin, out } of icons) {
  const svg = fs.readFileSync(size === 16 ? 'store/icon-16.svg' : 'store/icon.svg', 'utf8');
  const side = size - margin * 2;
  const html = `<style>body{margin:${margin}px}svg{display:block;width:${side}px;height:${side}px}</style>${svg}`;
  await send('Emulation.setDeviceMetricsOverride', { width: size, height: size, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `data:text/html;base64,${Buffer.from(html).toString('base64')}` });
  await sleep(300);
  fs.writeFileSync(out, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
}
ws.close();
browser.once('exit', () => { fs.rmSync(profile, { recursive: true, force: true }); process.exit(0); });
browser.kill();
