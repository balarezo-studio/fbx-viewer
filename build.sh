#!/usr/bin/env bash
# Build FBX Viewer for Windows (dist/FBXViewer.exe, the portable) and macOS (dist/FBXViewer-macOS.zip).
# The Windows installer comes after, with windows/build-installer.sh.
# For the test of the updates only: DIST, VERSION and TEST_FEED (a local server that plays GitHub's part)
# build an older app that looks for its updates there.
set -euo pipefail
cd "$(dirname "$0")"
DIST="${DIST:-dist}"
VERSION="${VERSION:-$(node -p "require('./neutralino.config.json').version")}"
command -v neu >/dev/null || npm i -g @neutralinojs/neu
rm -rf "$DIST" && mkdir -p "$DIST"
if [ ! -d .shell ]; then neu create .shell >/dev/null; fi
rm -rf .shell/resources .shell/dist && cp -r app .shell/resources && cp neutralino.config.json .shell/
JS=.shell/resources/js/build.js
sed -i.bak "s|VERSION = '0.0.0'|VERSION = '$VERSION'|" $JS
if [ -n "${TEST_FEED:-}" ]; then
  sed -i.bak -e "s|https://api.github.com/repos/balarezo-studio/fbx-viewer/releases/latest|$TEST_FEED/latest|" -e "s|https://github.com/balarezo-studio/fbx-viewer/releases/download/|$TEST_FEED/files/|" $JS
  sed -i.bak "s|https://api.github.com|$TEST_FEED|" .shell/resources/index.html
fi
rm -f .shell/resources/js/*.bak .shell/resources/*.bak
grep -q "VERSION = '$VERSION'" $JS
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
