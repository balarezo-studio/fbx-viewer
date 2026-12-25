#!/usr/bin/env bash
# Build FBX Viewer for Windows (dist/FBXViewer.exe, the portable) and macOS (dist/FBXViewer-macOS.zip).
# The Windows installer comes after, with windows/build-installer.sh.
# DIST and VERSION change the folder and the version: the test of the updates needs a newer app.
set -euo pipefail
cd "$(dirname "$0")"
DIST="${DIST:-dist}"
VERSION="${VERSION:-$(node -p "require('./neutralino.config.json').version")}"
command -v neu >/dev/null || npm i -g @neutralinojs/neu
rm -rf "$DIST" && mkdir -p "$DIST"
if [ ! -d .shell ]; then neu create .shell >/dev/null; fi
rm -rf .shell/resources .shell/dist && cp -r app .shell/resources && cp neutralino.config.json .shell/
# The updater that every Balarezo Studio app shares (vendor/updater). The portable carries the engine inside.
UP=.shell/resources/updater && mkdir -p "$UP" .shell/legal
cp vendor/updater/updates.js vendor/updater/adapters/neutralino.js "$UP/"
PACK="node vendor/updater/pack.mjs"
$PACK legal --config update.config.json --out .shell/legal && cp .shell/legal/legal.json "$UP/"
rm -rf .shell/engine && mkdir .shell/engine
$PACK state --config update.config.json --version "$VERSION" --folder .shell/engine && cp .shell/engine/* "$UP/"
# The framework version is the one in neutralino.config.json (cli.binaryVersion), not the newest of the day.
(cd .shell && neu update && neu build --embed-resources)
# Windows: stamp Balarezo Studio icon + version info
(cd tools && npm ci --silent 2>/dev/null || npm i --silent) && node tools/seticon.mjs .shell/dist/FBXViewer/FBXViewer-win_x64.exe icon.ico "$DIST/FBXViewer.exe" "$VERSION"
# macOS: universal .app bundle
APP=$DIST/mac/FBXViewer.app/Contents
mkdir -p "$APP/MacOS" "$APP/Resources"
cp .shell/dist/FBXViewer/FBXViewer-mac_universal "$APP/MacOS/FBXViewer" && chmod +x "$APP/MacOS/FBXViewer"
cp macos/Info.plist "$APP/" && cp macos/AppIcon.icns "$APP/Resources/"
(cd "$DIST/mac" && zip -qry ../FBXViewer-macOS.zip FBXViewer.app) && rm -rf "$DIST/mac"
echo "Built: $DIST/FBXViewer.exe, $DIST/FBXViewer-macOS.zip ($VERSION)"
