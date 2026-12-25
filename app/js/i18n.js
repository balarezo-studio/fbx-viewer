// i18n — EN / ES for every visible string (Tool Standard: language flag always visible).
// Static markup is tagged with data-i18n (text), data-i18n-html (trusted markup from this file only),
// data-i18n-aria, data-i18n-ph and data-i18n-title; dynamic text calls t(). Spanish is Peru neutral
// (tú, never voseo); Unreal terms stay as they are.
import { getPref, setPref } from './prefs.js';

const DICT = {
  en: {
    open: 'Open…', clear: 'Clear', rotate: 'Rotate', move: 'Move', local: 'Local', world: 'World',
    resetBone: 'Reset bone', focus: 'Focus', help: 'Controls', lang: 'Language',
    themeToLight: 'Switch to light theme', themeToDark: 'Switch to dark theme',
    gizmoMode: 'Gizmo mode', gizmoSpace: 'Gizmo space',
    hintSpaceLabel: 'About Local / World', hintSpace: 'Local: the gizmo follows the bone’s own axes. World: it uses the scene axes.',
    hintResetLabel: 'About Reset bone', hintReset: 'Puts the selected bone back to its original pose (Backspace). Your files never change.',
    bones: 'Bones', searchBones: 'Search bones…', bonesEmpty: 'Open a file to see its bones.', bonesNone: 'This file has no bones.',
    drop: 'Drop FBX, GLB, glTF or OBJ files',
    emptyTitle: 'Open any FBX', emptyText: 'Model, animations, or both. Drop files here or press <kbd>Ctrl</kbd>+<kbd>O</kbd>.',
    trySample: 'Try the Balarezo Bot', credit: 'A free tool by',
    viewToggles: 'View', mesh: 'Mesh', wire: 'Wire', grid: 'Grid',
    file: 'File', nothingLoaded: 'Nothing loaded', animations: 'Animations', noAnims: 'No animations.',
    selectedBone: 'Selected bone', pickBone: 'Pick a bone in the list',
    model: 'Model', files: 'Files', meshes: 'Meshes', triangles: 'Triangles',
    name: 'Name', parent: 'Parent', location: 'Location', rotation: 'Rotation', edited: 'Edited', yes: 'Yes', no: 'No',
    playPause: 'Play / pause (Space)', timeline: 'Timeline', speed: 'Playback speed', madeBy: 'by',
    camSpeed: 'Camera speed {n}×',
    nothingToOpen: 'Nothing to open', useFormats: 'Use FBX, GLB, glTF or OBJ files.',
    couldNotOpen: 'Could not open {name}', opened1: 'Opened 1 file', openedN: 'Opened {n} files',
    noMesh: 'No mesh found: showing the skeleton.',
    tracksIgnored1: '1 track ignored', tracksIgnoredN: '{n} tracks ignored', tracksMissing: 'Some animated bones are not in this skeleton.',
    sampleFailed: 'Could not load the sample', sampleOpened: 'Balarezo Bot loaded', sampleHint: 'Pick a bone on the left and rotate it.',
    hViewport: 'Viewport (Unreal style)', hBones: 'Bones',
    hRmb: 'Right mouse + drag', hRmbDo: 'Look around',
    hFly: 'Right mouse + <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / <kbd>Q</kbd><kbd>E</kbd>', hFlyDo: 'Fly · down / up · wheel = speed · Shift = faster',
    hLmb: 'Left mouse + drag', hLmbDo: 'Move forward / back and turn',
    hMmb: 'Middle mouse + drag', hMmbDo: 'Pan', hWheel: 'Mouse wheel', hWheelDo: 'Zoom',
    hAlt: '<kbd>Alt</kbd> + Left / Right / Middle', hAltDo: 'Orbit / zoom / pan around the model',
    hFDo: 'Focus the model (or the selected bone)',
    hClick: 'Click a bone in the list', hClickDo: 'Select it and show the gizmo',
    hEWDo: 'Rotate / Move', hBackDo: 'Reset the selected bone', hEscDo: 'Deselect',
    hSpaceDo: 'Play / pause · step one frame',
    hNote: 'Edits are for looking only. Nothing is saved to your files.',
    about: 'Free and open source (MIT)', close: 'Close',
    // Updates: the same words as Dev Clips.
    updates: 'Updates', version: 'Version {v}', checkUpdates: 'Check for updates', autoUpdates: 'Check for updates when the app opens',
    updatesPrivacy: 'Only asks GitHub for the latest version. Your files and data never leave your computer.',
    updateReady: 'Version {v} is available', updateNow: 'Update and restart', whatsNew: 'What’s new',
    checking: 'Checking…', upToDate: 'You have the latest version.', checkFailed: 'Could not check for updates. Check your connection and try again.',
    downloading: 'Downloading… {n} %', verifying: 'Checking the file…', restarting: 'Restarting…',
    updateFailed: 'Could not update. Your version still works.', openDownloadPage: 'Open the download page',
  },
  es: {
    open: 'Abrir…', clear: 'Limpiar', rotate: 'Rotar', move: 'Mover', local: 'Local', world: 'Mundo',
    resetBone: 'Restablecer hueso', focus: 'Encuadrar', help: 'Controles', lang: 'Idioma',
    themeToLight: 'Cambiar a tema claro', themeToDark: 'Cambiar a tema oscuro',
    gizmoMode: 'Modo del gizmo', gizmoSpace: 'Espacio del gizmo',
    hintSpaceLabel: 'Sobre Local / Mundo', hintSpace: 'Local: el gizmo sigue los ejes del propio hueso. Mundo: usa los ejes de la escena.',
    hintResetLabel: 'Sobre Restablecer hueso', hintReset: 'Devuelve el hueso seleccionado a su pose original (Retroceso). Tus archivos nunca cambian.',
    bones: 'Huesos', searchBones: 'Buscar huesos…', bonesEmpty: 'Abre un archivo para ver sus huesos.', bonesNone: 'Este archivo no tiene huesos.',
    drop: 'Suelta archivos FBX, GLB, glTF u OBJ',
    emptyTitle: 'Abre cualquier FBX', emptyText: 'Modelo, animaciones o ambos. Suelta archivos aquí o presiona <kbd>Ctrl</kbd>+<kbd>O</kbd>.',
    trySample: 'Probar con el Balarezo Bot', credit: 'Una herramienta gratuita de',
    viewToggles: 'Vista', mesh: 'Malla', wire: 'Alambre', grid: 'Grilla',
    file: 'Archivo', nothingLoaded: 'Nada cargado', animations: 'Animaciones', noAnims: 'Sin animaciones.',
    selectedBone: 'Hueso seleccionado', pickBone: 'Elige un hueso de la lista',
    model: 'Modelo', files: 'Archivos', meshes: 'Mallas', triangles: 'Triángulos',
    name: 'Nombre', parent: 'Padre', location: 'Posición', rotation: 'Rotación', edited: 'Editado', yes: 'Sí', no: 'No',
    playPause: 'Reproducir / pausar (Espacio)', timeline: 'Línea de tiempo', speed: 'Velocidad de reproducción', madeBy: 'por',
    camSpeed: 'Velocidad de cámara {n}×',
    nothingToOpen: 'Nada que abrir', useFormats: 'Usa archivos FBX, GLB, glTF u OBJ.',
    couldNotOpen: 'No se pudo abrir {name}', opened1: '1 archivo abierto', openedN: '{n} archivos abiertos',
    noMesh: 'No hay malla: se muestra el esqueleto.',
    tracksIgnored1: '1 pista ignorada', tracksIgnoredN: '{n} pistas ignoradas', tracksMissing: 'Algunos huesos animados no están en este esqueleto.',
    sampleFailed: 'No se pudo cargar el ejemplo', sampleOpened: 'Balarezo Bot cargado', sampleHint: 'Elige un hueso a la izquierda y rótalo.',
    hViewport: 'Viewport (estilo Unreal)', hBones: 'Huesos',
    hRmb: 'Clic derecho + arrastrar', hRmbDo: 'Mirar alrededor',
    hFly: 'Clic derecho + <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / <kbd>Q</kbd><kbd>E</kbd>', hFlyDo: 'Volar · bajar / subir · rueda = velocidad · Shift = más rápido',
    hLmb: 'Clic izquierdo + arrastrar', hLmbDo: 'Avanzar / retroceder y girar',
    hMmb: 'Clic central + arrastrar', hMmbDo: 'Desplazar', hWheel: 'Rueda del mouse', hWheelDo: 'Zoom',
    hAlt: '<kbd>Alt</kbd> + izquierdo / derecho / central', hAltDo: 'Orbitar / zoom / desplazar alrededor del modelo',
    hFDo: 'Encuadrar el modelo (o el hueso seleccionado)',
    hClick: 'Clic en un hueso de la lista', hClickDo: 'Lo selecciona y muestra el gizmo',
    hEWDo: 'Rotar / Mover', hBackDo: 'Restablecer el hueso seleccionado', hEscDo: 'Deseleccionar',
    hSpaceDo: 'Reproducir / pausar · avanzar un frame',
    hNote: 'Los cambios son solo para mirar. Nada se guarda en tus archivos.',
    about: 'Gratis y de código abierto (MIT)', close: 'Cerrar',
    updates: 'Actualizaciones', version: 'Versión {v}', checkUpdates: 'Buscar actualizaciones', autoUpdates: 'Buscar actualizaciones al abrir la app',
    updatesPrivacy: 'Solo le pregunta a GitHub cuál es la última versión. Tus archivos y datos nunca salen de tu computadora.',
    updateReady: 'La versión {v} está disponible', updateNow: 'Actualizar y reiniciar', whatsNew: 'Novedades',
    checking: 'Buscando…', upToDate: 'Tienes la última versión.', checkFailed: 'No se pudo buscar actualizaciones. Revisa tu conexión e inténtalo de nuevo.',
    downloading: 'Descargando… {n} %', verifying: 'Revisando el archivo…', restarting: 'Reiniciando…',
    updateFailed: 'No se pudo actualizar. Tu versión sigue funcionando.', openDownloadPage: 'Abrir la página de descarga',
  },
};

function initial() {
  const s = getPref('lang'); if (s === 'en' || s === 'es') return s;
  return /^es\b/i.test(navigator.language || '') ? 'es' : 'en';
}
export let lang = initial();
const listeners = new Set();
export const onLang = fn => listeners.add(fn);

export function t(key, vars = {}) {
  const s = DICT[lang][key] ?? DICT.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}

export function apply(root = document) {
  document.documentElement.lang = lang;
  root.querySelectorAll('[data-i18n]').forEach(el => el.textContent = t(el.dataset.i18n));
  root.querySelectorAll('[data-i18n-html]').forEach(el => el.innerHTML = t(el.dataset.i18nHtml)); // strings from DICT only
  root.querySelectorAll('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  root.querySelectorAll('[data-i18n-ph]').forEach(el => el.placeholder = t(el.dataset.i18nPh));
  root.querySelectorAll('[data-i18n-title]').forEach(el => el.title = t(el.dataset.i18nTitle));
  root.querySelectorAll('[data-lang]').forEach(b => { const on = b.dataset.lang === lang; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
}

export function setLang(l) {
  lang = l === 'es' ? 'es' : 'en';
  setPref('lang', lang);
  apply(); listeners.forEach(fn => fn(lang));
}
