#!/usr/bin/env bash
# Wraps dist/FBXViewer.exe (build.sh makes it) in dist/FBXViewer-Setup.exe, and prepares the files that the
# installed apps download to update themselves (update.json and part-app.zip). Needs NSIS (makensis).
# Apart from build.sh because the exe is signed first: signing it later would change its fingerprint.
# DIST and VERSION change the folder and the version, for the test of the updates.
set -euo pipefail
cd "$(dirname "$0")/.."
DIST="$(realpath "${DIST:-dist}")"
VERSION="${VERSION:-$(node -p "require('./neutralino.config.json').version")}"
PACK="node vendor/updater/pack.mjs"
# The app as it is installed: an update replaces these same files.
APP="$DIST/app" && rm -rf "$APP" && mkdir -p "$APP/licenses"
cp "$DIST/FBXViewer.exe" "$APP/"
cp LICENSE "$APP/licenses/FBXViewer.txt"
cp app/samples/LICENSE.md "$APP/licenses/Balarezo-Bot-sample.md"
cp THIRD_PARTY_NOTICES.md app/vendor/fonts/LICENSE_Inter.txt "$APP/licenses/"
$PACK state --config update.config.json --version "$VERSION" --folder "$APP"
$PACK legal --config update.config.json --out "$DIST/legal"
makensis -V2 -WX "-DVERSION=$VERSION" "-DSOURCE=$APP" "-DLEGAL=$DIST/legal" "-DOUT=$DIST/FBXViewer-Setup.exe" windows/installer.nsi
$PACK release --config update.config.json --folder "$APP" --portable "$DIST/FBXViewer.exe" --notes RELEASE_NOTES.md --out "$DIST"
echo "Built: $DIST/FBXViewer-Setup.exe ($VERSION)"
