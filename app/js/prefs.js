// prefs — theme, language and the version of the terms that was accepted, and whether it is the first time. The app opens on a different local port each time, and
// for the browser every port is a new site with an empty localStorage: that is why they also go to a file
// (%APPDATA%\com.balarezostudio.fbxviewer), which the installed app and the portable share.
import { call } from './native.js';

const KEYS = ['theme', 'lang', 'legal', 'opened'];
let saved = {};
try { for (const k of KEYS) { const v = localStorage.getItem(`fv.${k}`); if (v !== null) saved[k] = v; } } catch (e) { /* no storage */ }

export const getPref = k => saved[k];
export function setPref(k, v) {
  saved[k] = v;
  try { localStorage.setItem(`fv.${k}`, v); } catch (e) { /* no storage */ }
  // After the first read, or an early click would write over the file.
  loaded.then(() => call('storage.setData', { key: 'preferences', data: JSON.stringify(saved) })).catch(() => { /* only this session */ });
}
export const loaded = call('storage.getData', { key: 'preferences' })
  .then(text => { const file = JSON.parse(text); for (const k of KEYS) if (typeof file[k] === 'string') saved[k] = file[k]; })
  .catch(() => { /* first run, or a plain browser */ });
