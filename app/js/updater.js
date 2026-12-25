// updater — connects the app to the updater that every Balarezo Studio app shares (vendor/updater). The steps, the
// words and the window live there; here is only what is particular to this app. build.sh leaves its files in updater/.
import { createUpdates } from '../updater/updates.js';
import { createEngine } from '../updater/neutralino.js';
import { call, exists, inApp, isWindowsApp, kill, onSpawned, openPage, spawn, writeFile } from './native.js';
import { getPref, loaded, setPref } from './prefs.js';
import { t, lang, onLang } from './i18n.js';

const $ = s => document.querySelector(s);
const PAGE = 'https://balarezostudio.com/tools/fbx-viewer/';
const get = name => fetch(`updater/${name}`).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r; });

// The full path of the running exe, whatever name the person gave to the portable.
function exePath() {
  const p = String(window.NL_ARGS?.[0] ?? '').replaceAll('\\', '/');
  const full = /^([a-z]:\/|\/\/)/i.test(p) ? p : `${String(window.NL_CWD).replaceAll('\\', '/')}/${p.replace(/^\.\//, '')}`;
  return /\.exe$/i.test(full) ? full : `${full}.exe`;
}
// The installer leaves the engine next to the app. The portable carries it inside and writes it to a temporary folder.
async function findEngine(version) {
  const exe = exePath(), folder = exe.slice(0, exe.lastIndexOf('/'));
  if (await exists(`${folder}/updater.json`)) return { folder };
  const temp = `${(await call('os.getPath', { name: 'temp' })).replaceAll('\\', '/').replace(/\/$/, '')}/FBXViewer-updater-${version}`;
  await call('filesystem.createDirectory', { path: temp }).catch(() => { /* it is there from another time */ });
  for (const name of ['studio-updater.exe', 'updater.json']) {
    const data = new Uint8Array(await (await get(name)).arrayBuffer());
    // Another window may be running it: then the file that is there is this same one.
    await writeFile(`${temp}/${name}`, data).catch(async e => { if (!await exists(`${temp}/${name}`)) throw e; });
  }
  return { folder: temp, portableFile: exe };
}

export async function startUpdater() {
  const [legal, state] = await Promise.all(['legal.json', 'updater.json'].map(n => get(n).then(r => r.json())));
  await loaded;
  const place = isWindowsApp ? await findEngine(state.version).catch(e => { console.error('updater', e); return null; }) : null;
  const engine = place && createEngine({
    native: { spawn, kill, onSpawned }, program: `${place.folder}/studio-updater.exe`, state: `${place.folder}/updater.json`,
    pid: window.NL_PID, portableFile: place.portableFile,
  });
  const updates = createUpdates({
    app: 'FBX Viewer', version: state.version,
    lang: () => lang, theme: () => document.documentElement.dataset.theme,
    run: (...args) => engine.run(...args),
    quit: () => call('app.exit'),
    onAccept: v => setPref('legal', v),
    openDownloadPage: () => openPage(PAGE),
  });

  const paint = () => { $('#appVersion').textContent = t('version', { v: state.version }); if (!engine) $('#checkBtn').textContent = t('openDownloadPage'); };
  onLang(paint); paint();
  $('#checkBtn').onclick = () => { if (!engine) return openPage(PAGE); $('#help').close(); updates.check(); };
  $('#legalBtn').onclick = () => updates.openLegal(legal);

  if (engine) await updates.start();
  // The installer already asked. The portable, and the macOS app, have no installer.
  if (inApp && !(place && !place.portableFile) && getPref('legal') !== legal.version) await updates.askConsent(legal);
}
