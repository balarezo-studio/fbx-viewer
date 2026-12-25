// update_core — the decisions of the updater, with no window and no network: tested with `npm test`.

// "v1.2.0" and "1.2.0" are the same version. Anything that is not three numbers is no version.
export function parseVersion(tag) {
  const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(String(tag ?? '').trim());
  return m && m.slice(1).map(Number);
}
export function isNewer(candidate, current) {
  const a = parseVersion(candidate), b = parseVersion(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}

// Reads GitHub's answer. The file is null when it cannot be trusted: another address, or no SHA-256.
export function readRelease(json, fileName, filesUrl) {
  const v = parseVersion(json?.tag_name);
  if (!v) throw new Error('No version in the answer');
  const asset = (json.assets ?? []).find(a => a.name === fileName);
  const sha256 = /^sha256:([0-9a-f]{64})$/.exec(asset?.digest ?? '')?.[1];
  const url = asset?.browser_download_url ?? '';
  const trusted = sha256 && url === `${filesUrl}${json.tag_name}/${fileName}`;
  return { version: v.join('.'), file: trusted ? { url, sha256, size: asset.size } : null };
}

// The app is installed when the installer left its uninstaller next to it; otherwise it is the portable.
export const fileFor = installed => (installed ? 'FBXViewer-Setup.exe' : 'FBXViewer.exe');

// The full path of the running exe, whatever name the person gave to the portable.
export function exePath(arg0, cwd) {
  const p = String(arg0 ?? '').replaceAll('\\', '/');
  if (!p) return null;
  const full = /^([a-z]:\/|\/\/)/i.test(p) ? p : `${String(cwd).replaceAll('\\', '/')}/${p.replace(/^\.\//, '')}`;
  return /\.exe$/i.test(full) ? full : `${full}.exe`;
}
