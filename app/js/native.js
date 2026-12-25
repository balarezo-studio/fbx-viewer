// native — the few things the page asks Windows for (preferences and the updater), through Neutralino's
// local socket. What is allowed is listed in neutralino.config.json: nothing else answers.
// Written here instead of using Neutralino's client library, which replaces the whole page with an error
// if the socket fails: the viewer has to keep working without it, also in a plain browser.
const g = window;
// The token is given once, to the first load. A reload (F5) finds it here.
const token = g.NL_TOKEN || sessionStorage.getItem('NL_TOKEN') || '';
if (g.NL_TOKEN) sessionStorage.setItem('NL_TOKEN', g.NL_TOKEN);

export const inApp = !!g.NL_PORT && !!token;
export const isWindowsApp = inApp && g.NL_OS === 'Windows';
const waiting = new Map(), listeners = new Set();
let socket = null, nextId = 0;

function connect() {
  return socket ??= new Promise((resolve, reject) => {
    if (!inApp) return reject(new Error('Not inside the app'));
    const ws = new WebSocket(`ws://${location.hostname}:${g.NL_PORT}?connectToken=${token.split('.')[1]}`);
    ws.onopen = () => resolve(ws);
    ws.onerror = () => reject(new Error('The app does not answer'));
    ws.onclose = () => { for (const w of waiting.values()) w.reject(new Error('The app closed the connection')); waiting.clear(); };
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.event) return listeners.forEach(fn => fn(m.event, m.data));
      const w = waiting.get(m.id); if (!w) return;
      waiting.delete(m.id);
      if (m.data?.error) w.reject(new Error(`${m.data.error.code}: ${m.data.error.message}`)); else w.resolve(m.data?.returnValue);
    };
  });
}
export async function call(method, data = {}) {
  const ws = await connect(), id = String(++nextId);
  return new Promise((resolve, reject) => { waiting.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, data, accessToken: token })); });
}
// Programs that the app starts: only the updater is allowed.
export const spawn = command => call('os.spawnProcess', { command });
export const kill = id => call('os.updateSpawnedProcess', { id, event: 'exit' }).catch(() => { /* it had already ended */ });
export function onSpawned(fn) {
  const on = (event, detail) => { if (event === 'spawnedProcess') fn(detail); };
  listeners.add(on);
  return () => listeners.delete(on);
}
export function writeFile(path, bytes) {
  let text = ''; for (const b of bytes) text += String.fromCharCode(b);
  return call('filesystem.writeBinaryFile', { path, data: btoa(text) });
}
export const exists = path => call('filesystem.getStats', { path }).then(() => true, () => false);
export function openPage(url) { if (inApp) call('os.open', { url }); else window.open(url, '_blank', 'noopener'); }

// Windows measures the window in real pixels and the page in scaled ones (125 %, 150 %): without this, the smallest
// size would be too small there, and on a small or scaled screen the window would open cut or cramped.
// Neutralino already remembers the size and the place of the last time.
export function fitWindow(firstTime) {
  if (!isWindowsApp || !g.NL_TOKEN) return;              // only when it opens, not when the page reloads
  const real = devicePixelRatio, { availWidth: width, availHeight: height, availLeft: left, availTop: top } = screen;
  const ask = (method, data) => call(method, data).catch(e => console.error('window', e));
  // Never more than half the screen, or it could not sit next to another window.
  ask('window.setSize', { minWidth: Math.floor(Math.min(640, width / 2) * real), minHeight: Math.floor(Math.min(480, height / 2) * real), resizable: true });
  // A maximized window is a few pixels larger than the screen.
  if (outerWidth > width + 20 || outerHeight > height + 20 || (firstTime && innerWidth < 1200)) return ask('window.maximize');
  // The screen where it was may be gone.
  const middle = screenX + outerWidth / 2;
  if (middle < left || middle > left + width || screenY < top - 20 || screenY > top + height - 60) ask('window.center');
}
