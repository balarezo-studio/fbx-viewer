// The whole path of an update with the real engine and a server that plays the part of GitHub.
// On Windows it is complete. On Linux (mono) it needs binfmt for the parts that open programs.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';

const windows = process.platform === 'win32';
// Linux can open .exe files with mono when binfmt is set up: then only the Windows registry is left out.
const opens = windows || existsSync('/proc/sys/fs/binfmt_misc/CLR');
const dist = join(import.meta.dirname, '..', 'dist'), engine = join(dist, 'studio-updater.exe');
const work = mkdtempSync(join(tmpdir(), 'studio updater ')); // a space on purpose
const app = join(work, 'installed app'), usb = join(work, 'usb'), data = join(work, 'data'), feed = join(work, 'feed');
const env = { ...process.env, FAKE_APP_FOLDER: work, LOCALAPPDATA: data, XDG_DATA_HOME: data };
const config = join(work, 'update.config.json');
const KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\StudioUpdaterTest';
const asked = [];
let server, broken = null;

const compiler = windows ? 'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe' : 'mcs';
function build(folder, version, music) {
  mkdirSync(join(folder, 'music'), { recursive: true });
  const code = join(work, `v${version}.cs`);
  writeFileSync(code, `class VERSION { public const string Text = "${version}"; }`);
  execFileSync(compiler, ['-nologo', '-target:winexe', `-out:${join(folder, 'Fake App.exe')}`, code, join(import.meta.dirname, 'FakeApp.cs')]);
  writeFileSync(join(folder, 'music', 'song.ogg'), music);
  writeFileSync(join(folder, `only-in-${version}.txt`), version);
}
const pack = (...args) => execFileSync(process.execPath, [join(dist, 'pack.mjs'), ...args], { stdio: 'pipe' });

function run(command, args = [], { portable = false, stopAt } = {}) {
  const words = [command, '--state', join(app, 'updater.json'), ...(portable ? ['--file', join(usb, 'My App.exe')] : []), ...args];
  const program = join(app, 'studio-updater.exe');
  const child = windows ? spawn(program, words, { env }) : spawn('mono', [program, ...words], { env });
  const events = [];
  let text = '';
  child.stdout.setEncoding('utf8').on('data', (t) => {
    text += t;
    for (let i; (i = text.indexOf('\n')) >= 0; text = text.slice(i + 1)) { events.push(JSON.parse(text.slice(0, i))); if (stopAt?.(events.at(-1))) child.kill(); }
  });
  // With mono, the copy that waits keeps the output open, so "close" would never come.
  return new Promise((resolve) => child.on(windows ? 'close' : 'exit', () => setTimeout(() => resolve(events), 50)));
}
const last = async (...args) => (await run(...args)).at(-1);
const until = async (ready, what) => { for (let i = 0; i < 200; i++) { if (ready()) return; await new Promise((r) => setTimeout(r, 100)); } assert.fail(`Waited too long: ${what}`); };
const version = () => JSON.parse(readFileSync(join(app, 'updater.json'), 'utf8')).version;
const opened = () => (existsSync(join(work, 'opened.txt')) ? readFileSync(join(work, 'opened.txt'), 'utf8').trim().split(/\r?\n/) : []);
const openApp = (file) => spawn(file, ['wait'], { env });

before(async () => {
  writeFileSync(config, JSON.stringify({ id: 'fbx-viewer', app: 'Fake App', repo: 'balarezo-studio/nothing', exe: 'Fake App.exe', uninstallKey: 'StudioUpdaterTest', parts: [{ id: 'app' }, { id: 'music', match: ['music/'] }] }));
  writeFileSync(join(work, 'notes.md'), '# New\n- **Faster** opening\n- Fix for [saving](https://x.y)\n');
  build(join(work, 'v1'), '1.0.0', 'the same song'); build(join(work, 'v2'), '1.1.0', 'the same song');
  pack('state', '--config', config, '--version', '1.0.0', '--folder', join(work, 'v1'));
  pack('state', '--config', config, '--version', '1.1.0', '--folder', join(work, 'v2'));
  mkdirSync(feed);
  cpSync(join(work, 'v2', 'Fake App.exe'), join(work, 'FakeApp.exe'));
  pack('release', '--config', config, '--folder', join(work, 'v2'), '--portable', join(work, 'FakeApp.exe'), '--notes', join(work, 'notes.md'), '--out', feed);
  cpSync(join(work, 'FakeApp.exe'), join(feed, 'FakeApp.exe'));
  server = createServer((req, res) => {
    asked.push(req.url);
    const path = req.url === '/latest/download/update.json' ? 'update.json' : req.url.replace('/download/v1.1.0/', '');
    if (!existsSync(join(feed, path))) return res.writeHead(404).end();
    let body = readFileSync(join(feed, path));
    if (broken) body = broken(path, body);
    res.end(body);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  env.STUDIO_UPDATER_TEST_PORT = String(server.address().port);
});
after(() => { server.close(); if (windows) try { execFileSync('reg', ['delete', KEY, '/f'], { stdio: 'pipe' }); } catch { /* it was never made */ } });
beforeEach(() => {
  broken = null; asked.length = 0;
  for (const f of [app, usb, data, join(work, 'opened.txt'), join(work, 'close.txt')]) rmSync(f, { recursive: true, force: true, maxRetries: 20, retryDelay: 200 });
  cpSync(join(work, 'v1'), app, { recursive: true });
  mkdirSync(usb); mkdirSync(data);
  cpSync(join(work, 'v1', 'Fake App.exe'), join(usb, 'My App.exe'));
  writeFileSync(join(app, 'file of the person.txt'), 'mine');
  if (windows) execFileSync('reg', ['add', KEY, '/v', 'DisplayVersion', '/d', '1.0.0', '/f'], { stdio: 'pipe' });
});

test('says what is new, and asks for the terms only when they changed', async () => {
  const found = await last('check');
  assert.equal(found.event, 'available'); assert.equal(found.version, '1.1.0');
  assert.deepEqual(found.notes, ['Faster opening', 'Fix for saving']);
  assert.equal(found.legal, null);
  const state = join(app, 'updater.json');
  writeFileSync(state, readFileSync(state, 'utf8').replace(/"legal":"[^"]+"/, '"legal":"2020-01-01"'));
  assert.match((await last('check')).legal.en.terms, /FBX Viewer: terms and conditions/);
});

test('says that this is the latest version', async () => {
  cpSync(join(work, 'v2', 'updater.json'), join(app, 'updater.json'));
  assert.deepEqual(await last('check'), { event: 'latest', version: '1.1.0' });
});

test('downloads only the part that changed', async () => {
  await run('check');
  const events = await run('install');
  assert.deepEqual(events.at(-1), { event: 'ready', version: '1.1.0' });
  const bar = events.filter((e) => e.event === 'progress');
  assert.equal(bar.at(-1).done, bar.at(-1).total);
  assert.deepEqual(asked, ['/latest/download/update.json', '/download/v1.1.0/part-app.zip']);
  assert.equal(version(), '1.0.0', 'nothing changes until the restart');
  assert.equal((await last('check')).event, 'ready', 'it is not downloaded twice');
});

test('a download that was changed on the way is never installed', async () => {
  broken = (path, body) => (path.endsWith('.zip') ? Buffer.concat([body.subarray(0, -1), Buffer.from([1])]) : body);
  await run('check');
  assert.equal((await last('install')).code, 'damaged');
  assert.equal((await last('apply')).code, 'damaged');
  assert.equal(version(), '1.0.0');
});

test('a list that points outside the app is refused', async () => {
  broken = (path, body) => (path === 'update.json' ? Buffer.from(body.toString().replaceAll('music/song.ogg', '../../song.ogg')) : body);
  assert.equal((await last('check')).code, 'damaged');
});

test('without internet it says so', async () => {
  const port = env.STUDIO_UPDATER_TEST_PORT;
  env.STUDIO_UPDATER_TEST_PORT = '1';
  try { assert.equal((await last('check')).code, 'offline'); } finally { env.STUDIO_UPDATER_TEST_PORT = port; }
});

function assertNew() {
  assert.equal(version(), '1.1.0');
  assert.ok(existsSync(join(app, 'only-in-1.1.0.txt')));
  assert.ok(!existsSync(join(app, 'only-in-1.0.0.txt')), 'the old file is gone');
  assert.ok(existsSync(join(app, 'music', 'song.ogg')));
  assert.equal(readFileSync(join(app, 'file of the person.txt'), 'utf8'), 'mine');
}

test('swaps the files, and says so the next time', { skip: windows }, async () => {
  await run('check'); await run('install'); await run('swap');
  assertNew();
  assert.deepEqual(await last('resume'), { event: 'updated', version: '1.1.0' });
  assert.equal((await last('resume')).event, 'none');
  assert.equal((await last('check')).event, 'latest');
});

test('a problem in the middle puts the old version back', async () => {
  await run('check'); await run('install');
  const before = readdirSync(app).sort();
  const folder = join(data, 'Balarezo Studio', 'Updates', 'fbx-viewer');
  const files = join(folder, readdirSync(folder).find((f) => !f.includes('.')), 'files');
  writeFileSync(join(files, 'studio-updater.exe'), 'changed after the check');
  await run('swap');
  assert.deepEqual(readdirSync(app).filter((f) => f !== '.update-old').sort(), before);
  assert.equal(version(), '1.0.0');
  assert.equal((await last('resume')).code, 'damaged');
});

test('installed, restart now: waits for the app to close, changes it and opens it again', { skip: !opens }, async () => {
  const running = openApp(join(app, 'Fake App.exe'));
  await until(() => opened().length === 1, 'the first opening');
  await run('check'); await run('install');
  assert.equal((await last('apply', ['--pid', String(running.pid), '--restart'])).event, 'applying');
  await new Promise((r) => setTimeout(r, 1000));
  assert.equal(version(), '1.0.0', 'the app is still open');
  writeFileSync(join(work, 'close.txt'), '');
  await until(() => opened().length === 2, 'the second opening');
  assert.deepEqual(opened(), ['1.0.0', '1.1.0']);
  assertNew();
  if (windows) assert.match(execFileSync('reg', ['query', KEY, '/v', 'DisplayVersion']).toString(), /1\.1\.0/);
  assert.equal((await last('resume')).event, 'updated');
});

test('installed, later: the change enters when the app closes, and it stays closed', { skip: !opens }, async () => {
  const running = openApp(join(app, 'Fake App.exe'));
  await until(() => opened().length === 1, 'the first opening');
  await run('check'); await run('install'); await run('apply', ['--pid', String(running.pid)]);
  writeFileSync(join(work, 'close.txt'), '');
  await until(() => version() === '1.1.0', 'the change');
  await new Promise((r) => setTimeout(r, 1500));
  assert.deepEqual(opened(), ['1.0.0']);
  assertNew();
});

test('installed, later, and the computer was turned off: it enters at the next opening', { skip: !opens }, async () => {
  const running = openApp(join(app, 'Fake App.exe'));
  await until(() => opened().length === 1, 'the first opening');
  await run('check'); await run('install'); await run('apply', ['--pid', String(running.pid)]);
  if (windows) execFileSync('taskkill', ['/f', '/im', 'studio-updater.exe'], { stdio: 'pipe' }); else execFileSync('pkill', ['-f', 'run/studio-updater.exe']);
  running.kill();
  assert.equal((await last('resume')).event, 'applying');
  await until(() => opened().length === 2, 'the opening of the new version');
  assert.deepEqual(opened(), ['1.0.0', '1.1.0']);
});

test('later, and then now: it changes once and opens again', { skip: !opens }, async () => {
  const running = openApp(join(app, 'Fake App.exe'));
  await until(() => opened().length === 1, 'the first opening');
  await run('check'); await run('install'); await run('apply', ['--pid', String(running.pid)]);
  await run('apply', ['--pid', String(running.pid), '--restart']);
  writeFileSync(join(work, 'close.txt'), '');
  await until(() => opened().length === 2, 'the second opening');
  await new Promise((r) => setTimeout(r, 500));
  assert.deepEqual(opened(), ['1.0.0', '1.1.0']);
});

test('portable: one file, with the name the person gave it', { skip: !opens }, async () => {
  const file = join(usb, 'My App.exe'), running = openApp(file);
  await until(() => opened().length === 1, 'the first opening');
  await run('check', [], { portable: true });
  assert.equal((await last('install', [], { portable: true })).event, 'ready');
  assert.deepEqual(asked, ['/latest/download/update.json', '/download/v1.1.0/FakeApp.exe']);
  await run('apply', ['--pid', String(running.pid), '--restart'], { portable: true });
  writeFileSync(join(work, 'close.txt'), '');
  await until(() => opened().length === 2, 'the second opening');
  assert.deepEqual(opened(), ['1.0.0', '1.1.0']);
  assert.deepEqual(readdirSync(usb), ['My App.exe'], 'nothing is left next to it');
  assert.equal(version(), '1.0.0', 'the installed copy is another one');
});
