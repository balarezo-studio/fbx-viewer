// updater — looks for a new version on GitHub and, only after a click, installs it. The same texts and
// steps as Dev Clips. The file is compared with the SHA-256 that GitHub publishes for it: without code
// signing, that protects from a broken download, not from a stolen GitHub account.
import { VERSION, RELEASE_API, RELEASE_FILES } from './build.js';
import { exePath, fileFor, isNewer, readRelease } from './update_core.js';
import { call, exists, isWindowsApp, openPage, readFile, run } from './native.js';
import { getPref, setPref, loaded } from './prefs.js';
import { t, onLang } from './i18n.js';

const $ = s => document.querySelector(s);
const PAGE = 'https://balarezostudio.com/tools/fbx-viewer/';
const CURL = '"%SystemRoot%\\System32\\curl.exe"';      // comes with Windows 10 and 11
const HTTPS_ONLY = RELEASE_FILES.startsWith('https:') ? '--proto "=https" ' : '';   // a test build uses a local server
let release = null, busy = false, status = null, card = null;   // status and card: [text key, values]

const where = { exe: null, installed: false };
async function locate() {
  if (!isWindowsApp) return;
  where.exe = exePath(window.NL_ARGS?.[0], window.NL_CWD);
  where.installed = await exists(`${window.NL_PATH}/Uninstall.exe`);
}

// ---------------------------------------------------------------- what the person sees
function paint() {
  $('#appVersion').textContent = t('version', { v: VERSION });
  $('#updateStatus').textContent = status ? t(...status) : '';
  $('#checkBtn').disabled = busy;
  $('#updateCard').hidden = !card;
  if (!card) return;
  const failed = card[0] === 'updateFailed', offer = card[0] === 'updateReady';
  const byHand = failed || !isWindowsApp || !release?.file;
  $('#updateText').textContent = t(...card);
  $('#updateBtn').textContent = t(byHand ? 'openDownloadPage' : 'updateNow');
  $('#updateBtn').onclick = byHand ? () => openPage(PAGE) : install;
  $('#updateBtn').hidden = $('#updateClose').hidden = !(failed || offer);
  $('#updateNews').hidden = !offer;
}
const show = (s, c = card) => { status = s; card = c; paint(); };

// ---------------------------------------------------------------- look for it
async function check(byHand) {
  if (busy) return;
  busy = true; if (byHand) show(['checking']);
  try {
    const r = await fetch(RELEASE_API, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    release = readRelease(await r.json(), fileFor(where.installed), RELEASE_FILES);
    busy = false;
    if (isNewer(release.version, VERSION)) { const s = ['updateReady', { v: release.version }]; show(byHand ? s : null, s); } else show(byHand ? ['upToDate'] : null, null);
  } catch (e) { busy = false; if (byHand) show(['checkFailed']); }
}

// ---------------------------------------------------------------- install it
async function install() {
  if (busy) return;
  busy = true;
  const step = s => show(s, s);
  try {
    const temp = `${await call('os.getPath', { name: 'temp' })}/FBXViewer-update`.replaceAll('//', '/');
    const name = fileFor(where.installed), file = `${temp}/${name}`;
    await call('filesystem.remove', { path: temp }).catch(() => {});
    await call('filesystem.createDirectory', { path: temp });

    step(['downloading', { n: 0 }]);
    const progress = setInterval(async () => {
      const s = await call('filesystem.getStats', { path: file }).catch(() => null);
      if (s && card?.[0] === 'downloading') step(['downloading', { n: Math.min(99, Math.floor(100 * s.size / release.file.size)) }]);
    }, 300);
    const code = await run(`${CURL} --fail --location --silent --show-error ${HTTPS_ONLY}--connect-timeout 20 --max-time 900 --output "${name}" "${release.file.url}"`, temp)
      .finally(() => clearInterval(progress));
    if (code !== 0) throw new Error(`Download error ${code}`);

    step(['verifying']);
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', await readFile(file)));
    if ([...hash].map(b => b.toString(16).padStart(2, '0')).join('') !== release.file.sha256) throw new Error('The file is not the published one');

    step(['restarting']);
    if (where.installed) await call('os.execCommand', { command: '".\\FBXViewer-Setup.exe" /S /UPDATED', cwd: temp, background: true });
    else await replacePortable(file);
    await call('app.exit');
  } catch (e) {
    console.error('update', e); busy = false; step(['updateFailed']);
  }
}
// Windows does not let anyone write over a running exe, but it does let it be renamed.
async function replacePortable(file) {
  const old = `${where.exe}.old`;
  await call('filesystem.remove', { path: old }).catch(() => {});
  await call('filesystem.move', { source: where.exe, destination: old });
  try { await call('filesystem.copy', { source: file, destination: where.exe }); }
  catch (e) {
    await call('filesystem.remove', { path: where.exe }).catch(() => {});
    await call('filesystem.move', { source: old, destination: where.exe });
    throw e;
  }
  await call('os.open', { url: where.exe });
}
// What the last update left: the old exe can stay locked for a moment while its window closes.
async function cleanUp() {
  if (!where.exe) return;
  const temp = `${await call('os.getPath', { name: 'temp' })}/FBXViewer-update`.replaceAll('//', '/');
  for (const path of [`${where.exe}.old`, temp]) {
    for (let i = 0; i < 10 && await exists(path); i++) { await call('filesystem.remove', { path }).catch(() => {}); await new Promise(r => setTimeout(r, 1000)); }
  }
}

// ---------------------------------------------------------------- start
export async function startUpdater() {
  $('#checkBtn').onclick = () => check(true);
  $('#updateClose').onclick = () => show(status, null);
  $('#updateNews').onclick = () => openPage(`https://github.com/balarezo-studio/fbx-viewer/releases/tag/v${release.version}`);
  const auto = $('#autoUpdate');
  auto.onchange = () => setPref('autoUpdate', auto.checked ? 'on' : 'off');
  onLang(paint); paint();
  await loaded; auto.checked = getPref('autoUpdate') !== 'off';
  await locate().catch(() => {});
  if (auto.checked) check(false);
  cleanUp().catch(() => {});
}
