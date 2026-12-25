# Code signing policy

Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org).

**Status (2026-12-10): in progress.** The SignPath project is not approved yet, so released executables (v1.0.0, v1.0.1) are unsigned. This policy applies from the first signed release.

## Team roles
- Committers and reviewers: [Diego Balarezo](https://github.com/DABS24)
- Approvers: [Diego Balarezo](https://github.com/DABS24)

## What is signed
Only `FBXViewer.exe` (the portable, also inside the installer) and `FBXViewer-Setup.exe` (the installer), built by the `release` GitHub Actions workflow from a tagged commit of this repository.
Every release must be approved by an approver before it is signed.

## Privacy policy
This program will not transfer any information to other networked systems unless specifically requested by the user or the person installing or operating it.
Files are opened locally and never uploaded. The app connects to GitHub only when the person presses *Check for updates* or accepts an update.
