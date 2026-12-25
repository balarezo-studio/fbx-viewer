// native — the few things the page asks Windows for (preferences, update files), through Neutralino's
// local socket. What is allowed is listed in neutralino.config.json: nothing else answers.
// Written here instead of using Neutralino's client library, which replaces the whole page with an error
// if the socket fails: the viewer has to keep working without it, also in a plain browser.
const g = window;
// The token is given once, to the first load. A reload (F5) finds it here.
const token = g.NL_TOKEN || sessionStorage.getItem('NL_TOKEN') || '';
if (g.NL_TOKEN) sessionStorage.setItem('NL_TOKEN', g.NL_TOKEN);

const inApp = !!g.NL_PORT && !!token;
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
// Runs an allowed program with no window and gives back its exit code.
export function run(command, cwd) {
  return new Promise((resolve, reject) => {
    let id = null; const early = new Map();
    const done = code => { listeners.delete(on); resolve(code); };
    const on = (event, d) => { if (event !== 'spawnedProcess' || d.action !== 'exit') return; if (id === null) early.set(d.id, d.data); else if (d.id === id) done(d.data); };
    listeners.add(on);
    call('os.spawnProcess', { command, cwd }).then(p => { id = p.id; if (early.has(id)) done(early.get(id)); }, e => { listeners.delete(on); reject(e); });
  });
}
export async function readFile(path) {
  const text = atob(await call('filesystem.readBinaryFile', { path })), bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return bytes;
}
export const exists = path => call('filesystem.getStats', { path }).then(() => true, () => false);
export function openPage(url) { if (inApp) call('os.open', { url }); else window.open(url, '_blank', 'noopener'); }
