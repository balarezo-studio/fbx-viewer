// app — wires the UI to the viewer. FBX Viewer by Balarezo Studio.
import * as THREE from 'three';
import { Viewer } from './viewer.js';
import { loadFile, SUPPORTED } from './loaders.js';
import { BoneEditor } from './bone_editor.js';
import { BoneList } from './bone_list.js';
import { t, apply as applyI18n, setLang, onLang, lang } from './i18n.js';
import { getPref, setPref, loaded } from './prefs.js';
import { startUpdater } from './updater.js';

const $ = s => document.querySelector(s);
const viewer = new Viewer($('#viewport'));
const editor = viewer.editor = new BoneEditor(viewer);
const bones = new BoneList($('#boneTree'), $('#boneSearch'), $('#boneCount'));
const state = { main: null, files: [], clips: [], clip: null };
window.__fv = { viewer, editor, state };

// ---------------------------------------------------------------- toasts
function toast(kind, title, text = '') {
  const t = document.createElement('div'); t.className = `toast glass ${kind}`;
  t.innerHTML = '<b></b><span></span>'; t.firstChild.textContent = title; t.lastChild.textContent = text;
  $('#toasts').append(t); setTimeout(() => t.remove(), 4000);
}

// ---------------------------------------------------------------- open files
async function open(fileList, opts = {}) {
  const files = [...fileList].filter(f => SUPPORTED.includes(f.name.split('.').pop().toLowerCase()));
  if (!files.length) return toast('warn', t('nothingToOpen'), t('useFormats'));
  const loaded = [];
  for (const f of files) { try { loaded.push(await loadFile(f)); } catch (e) { toast('error', t('couldNotOpen', { name: f.name }), e.message || String(e)); } }
  if (!loaded.length) return;
  // The model is the first file with a mesh; if there is none, the first skeleton (animation-only files).
  const main = loaded.find(l => l.meshes) || loaded.find(l => l.bones) || loaded[0];
  viewer.setModel(main.object); editor.setRig(main.object);
  state.main = main; state.files = loaded; state.clips = loaded.flatMap(l => l.clips);
  bones.set(main.object); showFile(main); listClips();
  setEmpty(false);
  if (state.clips.length) pickClip(state.clips[0]); else setTimeline(false);
  if (opts.sample) toast('success', t('sampleOpened'), t('sampleHint'));
  else toast('success', loaded.length > 1 ? t('openedN', { n: loaded.length }) : t('opened1'), main.meshes ? '' : t('noMesh'));
}
// Sample model: the studio's own Balarezo Bot (UE5 Manny skeleton names, textures stripped: the
// viewer shows clay anyway), so a first-time user sees bones and the gizmo without hunting for a file.
async function openSample() {
  const btn = $('#sampleBtn'); btn.disabled = true;
  try {
    const r = await fetch('samples/balarezo-bot.glb'); if (!r.ok) throw new Error(`HTTP ${r.status}`);
    await open([new File([await r.blob()], 'balarezo-bot.glb', { type: 'model/gltf-binary' })], { sample: true });
  } catch (e) { toast('error', t('sampleFailed'), e.message || String(e)); }
  finally { btn.disabled = false; }
}
function clearAll() {
  viewer.clear(); editor.setRig(null); bones.set(null); state.main = null; state.files = []; state.clips = []; state.clip = null;
  showFile(null); listClips(); setTimeline(false); setEmpty(true); showBone();
}
// One primary action per screen (Tool Standard §2): while nothing is loaded the big Open in the
// empty state is the primary; once a file is open the header Open takes that role. Clear only
// makes sense when something is loaded.
function setEmpty(empty) {
  $('#emptyState').hidden = !empty;
  $('#openBtn').classList.toggle('primary', !empty);
  $('#clearBtn').disabled = empty;
}
setEmpty(true);

function kv(dl, rows) { dl.innerHTML = ''; for (const [k, v] of rows) { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; dd.title = v; dl.append(dt, dd); } }
function showFile(f) {
  if (!f) return kv($('#fileInfo'), [[t('nothingLoaded'), '']]);
  kv($('#fileInfo'), [[t('model'), f.name], [t('files'), String(state.files.length)], [t('meshes'), String(f.meshes)], [t('triangles'), f.tris.toLocaleString()], [t('bones'), String(document.querySelectorAll('#boneTree .bone').length)]]);
}
function listClips() {
  const box = $('#animList'); box.innerHTML = '';
  if (!state.clips.length) { const e = document.createElement('div'); e.className = 'empty'; e.textContent = t('noAnims'); box.append(e); return; }
  state.clips.forEach(c => {
    const r = document.createElement('div'); r.className = 'anim'; r.title = c.userData?.file || '';
    r.innerHTML = '<span></span><span class="muted mono"></span>'; r.firstChild.textContent = c.name; r.lastChild.textContent = `${c.duration.toFixed(2)}s`;
    r.onclick = () => pickClip(c); c._row = r; box.append(r);
  });
}
function pickClip(c) {
  state.clip = c; state.clips.forEach(x => x._row?.classList.toggle('sel', x === c));
  const r = viewer.play(c); setTimeline(true); $('#playBtn').textContent = '❚❚';
  if (r?.missing) toast('warn', r.missing > 1 ? t('tracksIgnoredN', { n: r.missing }) : t('tracksIgnored1'), t('tracksMissing'));
}

// ---------------------------------------------------------------- timeline
function setTimeline(on) {
  ['#playBtn', '#timeline'].forEach(s => $(s).disabled = !on);
  if (!on) { $('#frameLabel').textContent = '—'; $('#timeline').max = 0; $('#playBtn').textContent = '▶'; }
}
viewer.onFrame = (f, n) => { $('#timeline').max = n; if (document.activeElement !== $('#timeline')) $('#timeline').value = f; $('#frameLabel').textContent = `${f} / ${n} · ${viewer.fps} fps`; };
const setPlaying = p => { viewer.playing = p; $('#playBtn').textContent = p ? '❚❚' : '▶'; };
$('#playBtn').onclick = () => setPlaying(!viewer.playing);
$('#timeline').oninput = e => { setPlaying(false); viewer.setFrame(+e.target.value); };
$('#speedSel').onchange = e => viewer.speed = +e.target.value;
viewer.pause = () => setPlaying(false);

// ---------------------------------------------------------------- bones
const fmt = v => v.toFixed(2);
function showBone() {
  const b = editor.bone; $('#resetBoneBtn').disabled = !b;
  bones.mark(b, x => editor.isEdited(x));
  if (!b) return kv($('#boneInfo'), [[t('pickBone'), '']]);
  const e = new THREE.Euler().setFromQuaternion(b.quaternion), d = THREE.MathUtils.radToDeg;
  kv($('#boneInfo'), [[t('name'), b.name], [t('parent'), b.parent?.isBone ? b.parent.name : '—'],
    [t('location'), `${fmt(b.position.x)}, ${fmt(b.position.y)}, ${fmt(b.position.z)}`],
    [t('rotation'), `${fmt(d(e.x))}°, ${fmt(d(e.y))}°, ${fmt(d(e.z))}°`], [t('edited'), editor.isEdited(b) ? t('yes') : t('no')]]);
}
bones.onSelect = b => editor.select(b === editor.bone ? null : b);
editor.onChange = () => showBone();
setInterval(() => editor.bone && viewer.playing && showBone(), 250);
document.querySelectorAll('#modeSeg button').forEach(btn => btn.onclick = () => setMode(btn.dataset.mode));
document.querySelectorAll('#spaceSeg button').forEach(btn => btn.onclick = () => {
  document.querySelectorAll('#spaceSeg button').forEach(x => x.classList.toggle('on', x === btn)); editor.setSpace(btn.dataset.space); });
function setMode(m) { document.querySelectorAll('#modeSeg button').forEach(x => x.classList.toggle('on', x.dataset.mode === m)); editor.setMode(m); }
$('#resetBoneBtn').onclick = () => editor.reset();

// ---------------------------------------------------------------- view toggles, focus, theme, help
document.querySelectorAll('[data-toggle]').forEach(b => b.onclick = () => { b.classList.toggle('on'); viewer.setToggle(b.dataset.toggle, b.classList.contains('on')); });
$('#focusBtn').onclick = () => viewer.focus();
// The theme button names the action (the theme you switch to), not the current state.
const syncTheme = () => { const l = t(document.documentElement.dataset.theme === 'light' ? 'themeToDark' : 'themeToLight'); $('#themeBtn').setAttribute('aria-label', l); $('#themeBtn').title = l; };
$('#themeBtn').onclick = () => { const r = document.documentElement; r.dataset.theme = r.dataset.theme === 'light' ? 'dark' : 'light'; setPref('theme', r.dataset.theme); syncTheme(); };
syncTheme();
$('#helpBtn').onclick = () => $('#help').showModal();
$('#helpClose').onclick = () => $('#help').close();
$('#openBtn').onclick = $('#emptyOpenBtn').onclick = () => $('#fileInput').click();
$('#sampleBtn').onclick = openSample;
$('#fileInput').onchange = e => { open(e.target.files); e.target.value = ''; };
$('#clearBtn').onclick = clearAll;

// drag & drop anywhere
let dragDepth = 0;
addEventListener('dragenter', e => { e.preventDefault(); dragDepth++; $('#drop').hidden = false; });
addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; $('#drop').hidden = true; } });
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); dragDepth = 0; $('#drop').hidden = true; open(e.dataTransfer.files); });

// camera speed readout while flying
viewer.controls.onChange = () => {
  const c = viewer.controls; if (!c.flying) return;
  $('#camSpeed').textContent = t('camSpeed', { n: c.speed.toFixed(2) }); $('#camSpeed').hidden = false;
  clearTimeout(viewer._sp); viewer._sp = setTimeout(() => $('#camSpeed').hidden = true, 900);
};

// keyboard
addEventListener('keydown', e => {
  if (e.target.closest('input,select,textarea') && e.key !== 'Escape') return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') { e.preventDefault(); return $('#fileInput').click(); }
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  const map = {
    f: () => viewer.focus(editor.bone || viewer.model), e: () => setMode('rotate'), w: () => setMode('translate'),
    Escape: () => editor.select(null), Backspace: () => editor.reset(), ' ': () => !$('#playBtn').disabled && setPlaying(!viewer.playing),
    ArrowLeft: () => viewer.action && (setPlaying(false), viewer.setFrame(viewer.frame - 1)), ArrowRight: () => viewer.action && (setPlaying(false), viewer.setFrame(viewer.frame + 1)),
    m: () => document.querySelector('[data-toggle=mesh]').click(), b: () => document.querySelector('[data-toggle=bones]').click(), g: () => document.querySelector('[data-toggle=grid]').click(),
  };
  if (map[k]) { e.preventDefault(); map[k](); }
});

// ---------------------------------------------------------------- language (EN | ES, always visible)
document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => setLang(b.dataset.lang));
onLang(() => { syncTheme(); showFile(state.main); if (!state.clips.length) listClips(); showBone(); if (!state.main) bones.set(null); else if (!bones.rows.size) bones.empty(t('bonesNone')); });
applyI18n(); syncTheme(); showFile(null); listClips(); showBone();
// The choices of the last time come from a file, a moment after the page.
loaded.then(() => {
  if (getPref('theme')) { document.documentElement.dataset.theme = getPref('theme'); syncTheme(); }
  if (getPref('lang') && getPref('lang') !== lang) setLang(getPref('lang'));
});
startUpdater();

// ---------------------------------------------------------------- (i) hints: hover / focus show them via CSS, tap toggles
document.querySelectorAll('.hint .bs-info').forEach(b => b.onclick = e => {
  e.stopPropagation(); const h = b.parentElement, was = h.classList.contains('open');
  document.querySelectorAll('.hint.open').forEach(x => x.classList.remove('open')); h.classList.toggle('open', !was);
});
addEventListener('click', () => document.querySelectorAll('.hint.open').forEach(x => x.classList.remove('open')));
