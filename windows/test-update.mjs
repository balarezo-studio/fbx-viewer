// Updates the real app on Windows, by pressing its buttons, with a server on this computer that plays GitHub's part.
// Usage: node windows/test-update.mjs <folder of this version> <folder of a newer one> <folder for the captures>
// Needs playwright-core, administrator rights and nothing of FBX Viewer installed. It installs, updates and uninstalls the app.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const [now, next, shots] = process.argv.slice(2).map(p => resolve(p));
const DEBUG = 9333, folder = 'C:\\Apps\\FBX Viewer', installed = join(folder, 'FBXViewer.exe');
const usb = 'C:\\Apps\\usb stick', portable = join(usb, 'My Viewer.exe');
const KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\BalarezoStudio.FBXViewer';
const manifest = JSON.parse(readFileSync(join(next, 'update.json'), 'utf8')), wanted = manifest.version;
const current = JSON.parse(readFileSync(join(now, 'update.json'), 'utf8')).version;
let newTerms = false;
mkdirSync(shots, { recursive: true }); mkdirSync(usb, { recursive: true });

const asked = [];
const server = createServer((req, res) => {
  asked.push(req.url);
  if (req.url === '/latest/download/update.json') return res.end(JSON.stringify(newTerms ? { ...manifest, legal: { ...manifest.legal, version: '2099-01-01' } } : manifest));
  const file = join(next, req.url.replace(`/download/v${wanted}/`, ''));
  if (existsSync(file)) res.end(readFileSync(file)); else res.writeHead(404).end();
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const env = { ...process.env, STUDIO_UPDATER_TEST_PORT: String(server.address().port) };
// WebView2 ignores the variable of the environment in a program run as administrator, like everything in GitHub's
// machines, and obeys this policy.
const POLICY = 'HKLM\\SOFTWARE\\Policies\\Microsoft\\Edge\\WebView2\\AdditionalBrowserArguments';
execFileSync('reg', ['add', POLICY, '/v', '*', '/d', `--remote-debugging-port=${DEBUG}`, '/f'], { stdio: 'pipe' });

const wait = ms => new Promise(r => setTimeout(r, ms));
async function until(what, ready, seconds = 60) {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await wait(250)) { const v = await Promise.resolve().then(ready).catch(() => false); if (v) return v; }
  assert.fail(`Waited too long: ${what}`);
}
const hash = f => createHash('sha256').update(readFileSync(f)).digest('hex');
const ok = what => console.log(`ok  ${what}`);
const ids = () => execFileSync('powershell', ['-NoProfile', '-Command', 'Get-Process FBXViewer,"My Viewer" -ErrorAction SilentlyContinue | ForEach-Object Id; exit 0']).toString().trim().split(/\s+/).filter(Boolean).map(Number);
const listed = () => /DisplayVersion\s+REG_SZ\s+(\S+)/.exec(execFileSync('reg', ['query', KEY, '/v', 'DisplayVersion']).toString())[1];
const setup = () => execFileSync(join(now, 'FBXViewer-Setup.exe'), ['/S', `/D=${folder}`], { windowsVerbatimArguments: true });
// Closes a window the way a person does.
const closeWindow = id => execFileSync('taskkill', ['/pid', String(id)], { stdio: 'pipe' });
// Moves the window of a process, and gives back the size that Windows left it with.
const move = (id, w, h) => execFileSync('powershell', ['-NoProfile', '-Command', `Add-Type 'using System; using System.Runtime.InteropServices; public struct R { public int L, T, R2, B; } public static class W { [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c); [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int t, bool r); [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r); }'; $h = (Get-Process -Id ${id}).MainWindowHandle; ${w ? `[W]::ShowWindow($h, 9) | Out-Null; [W]::MoveWindow($h, 40, 30, ${w}, ${h}, $true) | Out-Null; Start-Sleep 1;` : ''} $r = New-Object R; [W]::GetWindowRect($h, [ref]$r) | Out-Null; "$($r.L) $($r.T) $($r.R2 - $r.L) $($r.B - $r.T)"`]).toString().trim();
async function closeAll() { for (const id of ids()) try { execFileSync('taskkill', ['/f', '/t', '/pid', String(id)], { stdio: 'pipe' }); } catch { /* gone */ } await until('everything closed', () => !ids().length); await wait(1500); }

function open(exe) { return spawn(exe, [], { env, cwd: join(exe, '..'), detached: true, stdio: 'ignore' }).pid; }
// The page of the app, once it is ready. With two windows, the one of that process.
async function page(pid) {
  return until(`the window ${pid ?? ''}`, async () => {
    const browser = await chromium.connectOverCDP(`http://127.0.0.1:${DEBUG}`, { timeout: 5000 });
    for (const p of browser.contexts().flatMap(c => c.pages())) {
      if (await p.evaluate(id => (!id || window.NL_PID === id) && !!document.querySelector('#appVersion')?.textContent && !!document.querySelector('#checkBtn').onclick, pid)) return p;
    }
    await browser.close(); return false;
  }, 90);
}
const button = (p, name) => p.getByRole('button', { name, exact: true });
let n = 0; const shot = (p, name) => p.screenshot({ path: join(shots, `update-${++n}-${name}.png`) });
async function download(p) {
  await p.click('#helpBtn'); await p.click('#checkBtn');
  await p.getByRole('heading', { name: `Version ${wanted} is available` }).waitFor({ timeout: 30000 });
}

let failed = null;
try {
  // 1. Installed, restart now. The language and the theme stay.
  setup();
  let pid = open(installed), p = await page(pid);
  assert.equal(await p.textContent('#appVersion'), `Version ${current}`);
  const fits = await until('the window in place', () => p.evaluate(() => (outerWidth <= screen.width + 20 && outerHeight <= screen.height + 20 && screenY > -20) && `${innerWidth}x${innerHeight} at ${devicePixelRatio} on ${screen.width}x${screen.height}`), 15); ok(`the window fits the screen: ${fits}`);
  assert.equal(asked.length, 0); ok('opening the app does not use the internet');
  assert.equal(await p.getByRole('heading', { name: 'Before you start' }).count(), 0); ok('the installed app does not ask for the terms again');
  await download(p); await shot(p, 'available');
  await button(p, 'Install').click();
  await p.getByRole('heading', { name: 'Restart to finish' }).waitFor({ timeout: 60000 }); await shot(p, 'ready');
  assert.deepEqual(asked, ['/latest/download/update.json', `/download/v${wanted}/part-app.zip`]); ok('it downloads only the app');
  assert.equal(hash(installed), hash(join(now, 'FBXViewer.exe'))); ok('nothing changes before the restart');
  await button(p, 'Restart now').click();
  const reopened = await until('the new version open', () => ids().find(i => i !== pid));
  p = await page(reopened);
  await until('the new version on screen', async () => await p.textContent('#appVersion') === `Version ${wanted}`);
  await p.getByText(`FBX Viewer is now version ${wanted}`).waitFor({ timeout: 15000 }); await shot(p, 'updated');
  assert.equal(hash(installed), hash(join(next, 'FBXViewer.exe'))); assert.equal(listed(), wanted);
  assert.deepEqual(ids(), [reopened]); ok(`restart now: closed, changed, opened again, and listed in Windows as ${wanted}`);
  await p.click('#helpBtn'); await p.click('#checkBtn');
  await p.getByRole('heading', { name: 'You have the latest version' }).waitFor({ timeout: 30000 }); ok('then it says that it is the latest');
  await button(p, 'Done').click();
  await p.click('[data-lang=es]'); await p.click('#themeBtn');
  const theme = await p.evaluate(() => document.documentElement.dataset.theme); await wait(1000);
  await closeAll();
  p = await page(open(installed));
  await until('the saved language', async () => (await p.textContent('#helpBtn')) === 'Ayuda');
  assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), theme); ok('the language and the theme are remembered');
  await p.click('[data-lang=en]'); await wait(1000);
  // Its window: how small it can be, that the page follows it, and that the size is remembered.
  pid = ids()[0];
  const small = move(pid, 100, 100).split(' ').map(Number), real = await p.evaluate(() => devicePixelRatio);
  assert.ok(small[2] >= 500 * real && small[2] <= 640 * real + 2, `smallest: ${small}`); ok(`the smallest window is ${small[2]}x${small[3]}`);
  await until('the 3D view following the window', () => p.evaluate(() => Math.abs(document.querySelector('main canvas').getBoundingClientRect().width - document.querySelector('main').getBoundingClientRect().width) < 3 && document.documentElement.scrollWidth <= innerWidth)); await shot(p, 'smallest');
  const left = move(pid, 820, 610); closeWindow(pid); await until('closed', () => !ids().length); await wait(1500);
  pid = open(installed); p = await page(pid); await wait(2000);
  assert.equal(move(pid), left); ok(`the size and the place are remembered: ${left}`);
  assert.ok(!existsSync(join(folder, '.tmp'))); ok('nothing of it is kept in the folder of the app');
  await closeAll();

  // 2. Installed, later, with a second window open.
  setup(); assert.equal(listed(), current);
  pid = open(installed); p = await page(pid);
  const second = open(installed); await page(second);
  await download(p); await button(p, 'Install').click(); await button(p, 'Later').click({ timeout: 60000 });
  await p.getByText('The update enters when you close FBX Viewer').waitFor({ timeout: 15000 }); await shot(p, 'later');
  await wait(2000); assert.equal(listed(), current); ok('later: the old version keeps working');
  closeWindow(pid);
  await until('the change', () => listed() === wanted);
  assert.equal(hash(installed), hash(join(next, 'FBXViewer.exe')));
  await wait(3000); assert.deepEqual(ids(), [second]); ok('later: it changes when the app closes, stays closed, and the second window keeps working');
  await closeAll();
  p = await page(open(installed)); assert.equal(await p.textContent('#appVersion'), `Version ${wanted}`); ok('the next time it opens the new version');
  await closeAll();
  execFileSync(join(folder, 'Uninstall.exe'), ['/S']);
  await until('the uninstaller', () => !existsSync(join(folder, 'Uninstall.exe')));
  // test.ps1 leaves a file of the person there, on purpose.
  await until('nothing of ours left', () => !existsSync(folder) || readdirSync(folder).every(f => f === 'mine.txt'), 15); ok('uninstalling after an update leaves nothing');

  // 3. Portable, with another name, and new terms in the update.
  asked.length = 0; newTerms = true;
  copyFileSync(join(now, 'FBXViewer.exe'), portable);
  pid = open(portable); p = await page(pid);
  await p.getByRole('heading', { name: 'Before you start' }).waitFor({ timeout: 30000 }); await shot(p, 'portable-terms');
  assert.ok(await button(p, 'Accept').isDisabled());
  await p.getByRole('checkbox').check(); await button(p, 'Accept').click(); ok('the portable asks for the terms the first time');
  await download(p); assert.ok(await button(p, 'Install').isDisabled()); await shot(p, 'new-terms');
  await p.getByRole('checkbox').check(); ok('new terms have to be accepted before installing');
  await button(p, 'Install').click();
  await button(p, 'Restart now').click({ timeout: 60000 });
  p = await page(await until('the new portable open', () => ids().find(i => i !== pid)));
  await until('the new portable on screen', async () => await p.textContent('#appVersion') === `Version ${wanted}`);
  assert.equal(hash(portable), hash(join(next, 'FBXViewer.exe')));
  assert.deepEqual(asked, ['/latest/download/update.json', `/download/v${wanted}/FBXViewer.exe`]);
  await until('nothing left next to it', () => readdirSync(usb).join() === 'My Viewer.exe', 15); ok('the portable updates itself and keeps its name');
} catch (e) {
  failed = e; console.error(e);
  const say = (what, cmd) => { try { console.log(what, execFileSync('powershell', ['-NoProfile', '-Command', `${cmd}; exit 0`]).toString().trim()); } catch (x) { console.log(what, String(x)); } };
  say('processes:', 'Get-CimInstance Win32_Process | Where-Object { $_.Name -match "FBXViewer|My Viewer|studio-updater|webview" } | ForEach-Object { "$($_.ProcessId) $($_.ParentProcessId) $($_.CommandLine)".Substring(0, [Math]::Min(900, "$($_.ProcessId) $($_.ParentProcessId) $($_.CommandLine)".Length)) }');
  say('debug port:', 'Get-ChildItem $env:APPDATA -Recurse -Filter DevToolsActivePort -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName; Get-Content $_.FullName }; Get-NetTCPConnection -State Listen | Where-Object LocalPort -gt 9000 | ForEach-Object { "$($_.LocalAddress) $($_.LocalPort) $($_.OwningProcess)" }');
  say('folder:', `Get-ChildItem '${folder}' -Recurse -Force -ErrorAction SilentlyContinue | ForEach-Object FullName`);
  try { console.log(readFileSync(join(process.env.LOCALAPPDATA, 'Balarezo Studio', 'Updates', 'fbx-viewer', 'updates.log'), 'utf8')); } catch { /* no log */ }
  try { const b = await chromium.connectOverCDP(`http://127.0.0.1:${DEBUG}`); for (const p of b.contexts().flatMap(c => c.pages())) console.log(await p.evaluate(() => [window.NL_PID, window.NL_ARGS, window.NL_PATH, document.querySelector('#appVersion')?.textContent, document.activeElement?.shadowRoot?.textContent.slice(-400)])); } catch (x) { console.log(String(x)); }
}
await closeAll().catch(() => {}); rmSync(usb, { recursive: true, force: true });
server.close(); execFileSync('reg', ['delete', POLICY, '/f'], { stdio: 'pipe' });
console.log(failed ? 'FAILED' : 'ALL OK'); process.exit(failed ? 1 : 0);
