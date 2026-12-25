<!-- Balarezo Studio brand header (00_Sistema Claude/rules_marca.md): keep it on every rewrite. -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://balarezostudio.com/t/images/studio/logo-oscuro-placa-roja-480.webp">
  <img src="https://balarezostudio.com/t/images/studio/logo-claro-placa-roja-480.webp" alt="Balarezo Studio" width="160">
</picture>

`BALAREZO STUDIO · TOOLS · README`

# FBX Viewer

A free, lightweight viewer for **FBX, GLB, glTF and OBJ** files, by **Balarezo Studio**. For **Windows** (a macOS build is available as experimental).
Open a model, its animations, or animation-only files, browse the skeleton, and rotate or move any bone with a gizmo.

![FBX Viewer](docs/screenshot.png)

## Features
- Open or drag & drop FBX / GLB / glTF / OBJ — model, animations or both (animation-only files show the skeleton).
- Bone hierarchy with search; select a bone to **rotate or move** it (local / world gizmo). Edits stay on top of the playing animation. Nothing is written to your files.
- **Unreal Engine style navigation**: RMB + WASD/QE to fly, LMB to move/turn, MMB to pan, Alt + mouse to orbit, **F** to center the model.
- Axis gizmo in the corner (X red, Y green, Z blue, Z up like Unreal).
- Timeline, play / pause, speed, frame stepping. Light and dark themes.
- **English and Spanish**: the EN | ES switch is always in the header; it remembers your choice and starts in Spanish when your system is in Spanish.
- **Sample model**: no file at hand? *Try a sample robot* loads the Balarezo Bot, the studio's own test character (UE5 Manny bone names, 87 bones, clay preview) so you can try bones and the gizmo right away. It ships inside the app (`app/samples/balarezo-bot.glb`, ~350 KB, made by Balarezo Studio; the model is CC BY-NC-ND 4.0, not MIT: see [app/samples/LICENSE.md](app/samples/LICENSE.md)).
- **Made to be understood without help**: the first screen only shows how to open a file, the bone tools appear when you pick a bone, and problems are explained in plain words with what to do next.
- Short (i) hints only where a control needs explaining (Local / World, Undo changes). Works maximized, on an ultrawide, at half a screen, small, and with Windows scaled to 125 or 150 %.
- On Windows, an installer (~2 MB) or a portable single executable (~4 MB). Both use the system WebView2.

## Download
Get the latest version from [Releases](https://github.com/balarezo-studio/fbx-viewer/releases/latest).

**Platform: Windows 10 / 11.** The macOS build is **experimental**: it is built automatically with every release, but it is not tested or supported yet.

The Windows files are **not code-signed yet**: signing through SignPath Foundation is in progress (see [CODE_SIGNING.md](CODE_SIGNING.md)). Until then, Windows SmartScreen warns the first time you open the installer or the portable: *More info → Run anyway*.
- **Windows, installer (recommended)**: `FBXViewer-Setup.exe` — choose the folder; it adds the Start menu entry, a desktop icon if you want it, and an uninstaller. It installs for your user only, so it does not ask for administrator rights.
- **Windows, portable**: `FBXViewer.exe` — one file, run it from any folder, nothing to install.
- **macOS (experimental)**: `FBXViewer-macOS.zip` — not tested or supported yet. Unzip, move to Applications. First launch: System Settings → Privacy & Security → *Open Anyway*.

### Updates
Help → *Check for updates*. Only then the app looks for a new version; if there is one, it shows what is new, installs it with a progress bar and asks whether to restart now or later. It works the same installed and portable. Versions up to 1.1.0 do not have the button: install 1.2.0 or later by hand once.

## Build
Releases are built by GitHub Actions from this repository (`.github/workflows/release.yml`). To build locally:

    npm i -g @neutralinojs/neu
    ./build.sh                      # FBXViewer.exe (portable) and the macOS zip
    ./windows/build-installer.sh    # FBXViewer-Setup.exe, needs NSIS

Every pull request builds both and tests them on Windows: install, open, uninstall and the portable (`windows/test.ps1`), and a complete update made from the window of the app (`windows/test-update.mjs`).
To look at the page in a browser, build once and serve `.shell/resources`.
To release: raise `version` in `neutralino.config.json`, write what is new in `RELEASE_NOTES.md` (people read those bullets before they update), merge, and push the tag `vX.Y.Z`. The workflow leaves a **draft** release with every file attached; a person publishes it.

## Code signing & privacy
Code signing (SignPath.io, certificate by SignPath Foundation) is in progress; releases are not signed yet. The policy that will apply is in [CODE_SIGNING.md](CODE_SIGNING.md).
Everything stays on your computer. The app only connects to GitHub, to look for a new version and download it, and only when you press *Check for updates*. The terms and the privacy policy are in the app (Help → Terms and privacy) and in [vendor/updater/legal](vendor/updater/legal).

## License
MIT — see [LICENSE](LICENSE). The Balarezo Bot sample model is CC BY-NC-ND 4.0 ([app/samples/LICENSE.md](app/samples/LICENSE.md)). Third-party components: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

---
<sub>BALAREZO STUDIO S.A.C. · LIMA, PERU · balarezostudio.com</sub>
