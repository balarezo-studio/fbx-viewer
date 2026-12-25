#!/usr/bin/env bash
# Wraps dist/FBXViewer.exe (build.sh makes it) in dist/FBXViewer-Setup.exe. Needs NSIS (makensis).
# Apart from build.sh because the exe is signed before it goes inside the installer.
set -euo pipefail
cd "$(dirname "$0")"
VERSION=$(node -p "require('../neutralino.config.json').version")
makensis -V2 -WX "-DVERSION=$VERSION" installer.nsi
echo "Built: dist/FBXViewer-Setup.exe ($VERSION)"
