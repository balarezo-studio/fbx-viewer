#!/usr/bin/env bash
# Wraps dist/FBXViewer.exe (build.sh makes it) in dist/FBXViewer-Setup.exe. Needs NSIS (makensis).
# Apart from build.sh because the exe is signed before it goes inside the installer.
# DIST and VERSION change the folder and the version, for the test of the updates.
set -euo pipefail
cd "$(dirname "$0")/.."
DIST="$(realpath "${DIST:-dist}")"
VERSION="${VERSION:-$(node -p "require('./neutralino.config.json').version")}"
makensis -V2 -WX "-DVERSION=$VERSION" "-DSOURCE=$DIST/FBXViewer.exe" "-DOUT=$DIST/FBXViewer-Setup.exe" windows/installer.nsi
echo "Built: $DIST/FBXViewer-Setup.exe ($VERSION)"
