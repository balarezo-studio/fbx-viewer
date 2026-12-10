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
- **Unreal Engine style navigation**: RMB + WASD/QE to fly, LMB to move/turn, MMB to pan, Alt + mouse to orbit, **F** to focus.
- Axis gizmo in the corner (X red, Y green, Z blue, Z up like Unreal).
- Timeline, play / pause, speed, frame stepping. Light and dark themes.
- **English and Spanish**: the EN | ES switch is always in the header; it remembers your choice and starts in Spanish when your system is in Spanish.
- **Sample model**: no file at hand? *Try the Balarezo Bot* loads the studio's own test character (UE5 Manny bone names, 87 bones, clay preview) so you can try bones and the gizmo right away. It ships inside the app (`app/samples/balarezo-bot.glb`, ~350 KB, made by Balarezo Studio; the model is CC BY-NC-ND 4.0, not MIT: see [app/samples/LICENSE.md](app/samples/LICENSE.md)).
- Short (i) hints only where a control needs explaining (Local / World, Reset bone). Works from a small 800 × 600 window up to 3440 px ultrawide.
- ~4 MB single executable on Windows (uses the system WebView2).

## Download
Get the latest version from [Releases](https://github.com/balarezo-studio/fbx-viewer/releases/latest).

**Platform: Windows 10 / 11.** The macOS build is **experimental**: it is built automatically with every release, but it is not tested or supported yet.

The Windows exe is **not code-signed yet**: signing through SignPath Foundation is in progress (see [CODE_SIGNING.md](CODE_SIGNING.md)). Until then, Windows SmartScreen warns on the first run: *More info → Run anyway*.
- **Windows**: `FBXViewer.exe` — run it, no install needed.
- **macOS (experimental)**: `FBXViewer-macOS.zip` — not tested or supported yet. Unzip, move to Applications. First launch: System Settings → Privacy & Security → *Open Anyway*.

## Build
Releases are built by GitHub Actions from this repository (`.github/workflows/release.yml`). To build locally:

    npm i -g @neutralinojs/neu
    ./build.sh

## Code signing & privacy
Code signing (SignPath.io, certificate by SignPath Foundation) is in progress; releases are not signed yet. The policy that will apply is in [CODE_SIGNING.md](CODE_SIGNING.md).
FBX Viewer works fully offline and never sends your files or any data anywhere.

## License
MIT — see [LICENSE](LICENSE). The Balarezo Bot sample model is CC BY-NC-ND 4.0 ([app/samples/LICENSE.md](app/samples/LICENSE.md)). Third-party components: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

---
<sub>BALAREZO STUDIO S.A.C. · LIMA, PERU · balarezostudio.com</sub>
