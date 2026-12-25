# Tests the two Windows downloads on a clean machine: install, open, update, uninstall, and the portable.
# Usage: windows/test.ps1 <folder with FBXViewer-Setup.exe and FBXViewer.exe> <version> <folder for the captures>
param([string]$Dist, [string]$Version, [string]$Shots)
$ErrorActionPreference = 'Stop'
$folder = 'C:\Apps\FBX Viewer'            # a space on purpose
$app = "$folder\FBXViewer.exe"
$setup = (Resolve-Path "$Dist\FBXViewer-Setup.exe").Path
$portable = (Resolve-Path "$Dist\FBXViewer.exe").Path
$key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\BalarezoStudio.FBXViewer'
$desktop = "$([Environment]::GetFolderPath('Desktop'))\FBX Viewer.lnk"
$menu = "$([Environment]::GetFolderPath('Programs'))\FBX Viewer.lnk"
New-Item -ItemType Directory -Force $Shots | Out-Null
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type 'using System; using System.Runtime.InteropServices; public struct Box { public int L, T, R, B; } public static class Win { [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out Box b); }'

function Check($ok, $what) { if (-not $ok) { throw "FAILED: $what" }; "ok  $what" }
function Capture($name) {
  $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $bmp = New-Object System.Drawing.Bitmap $b.Width, $b.Height
  [System.Drawing.Graphics]::FromImage($bmp).CopyFromScreen($b.Location, [System.Drawing.Point]::Empty, $b.Size)
  $bmp.Save((Join-Path (Resolve-Path $Shots).Path "$name.png"))
}
# Opens a file or shortcut, waits for the window of that exe and leaves it open.
function Open-App($what, $exe, $shot, $crimson = 10) {
  Start-Process $what
  $end = (Get-Date).AddSeconds(60)
  do {
    Start-Sleep 1
    $p = Get-Process FBXViewer -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $exe -and $_.MainWindowTitle -like 'FBX Viewer*' }
  } until ($p -or (Get-Date) -gt $end)
  Start-Sleep 8                            # time for the page to draw
  Capture $shot
  Check $p "$shot shows its window"
  Check (Test-Drawn $p $crimson) "$shot draws its page"
}
# A window whose page did not load is one flat colour. The drawn app has many, and its crimson button.
function Test-Drawn($window, $wanted) {
  $box = New-Object Box
  [Win]::GetWindowRect($window.MainWindowHandle, [ref]$box) | Out-Null
  $bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $x0 = [Math]::Max(0, $box.L) + 12; $y0 = [Math]::Max(0, $box.T) + 40      # inside the frame, under the title bar
  $x1 = [Math]::Min($bounds.Width, $box.R) - 12; $y1 = [Math]::Min($bounds.Height, $box.B) - 12
  $bmp = New-Object System.Drawing.Bitmap ($x1 - $x0), ($y1 - $y0)
  [System.Drawing.Graphics]::FromImage($bmp).CopyFromScreen($x0, $y0, 0, 0, $bmp.Size)
  $colours = @{}; $crimson = 0
  for ($y = 0; $y -lt $bmp.Height; $y += 4) { for ($x = 0; $x -lt $bmp.Width; $x += 4) {
    $c = $bmp.GetPixel($x, $y); $colours[$c.ToArgb()] = 1
    if ($c.R -gt 130 -and $c.G -lt 80 -and $c.B -lt 80) { $crimson++ }
  } }
  Write-Host "    page: $($bmp.Width)x$($bmp.Height), $($colours.Count) colours, $crimson crimson samples"
  $colours.Count -gt 40 -and $crimson -ge $wanted
}
function Close-App { Get-Process FBXViewer -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 2 }
function Run($exe, $arguments) { (Start-Process $exe -ArgumentList $arguments -Wait -PassThru).ExitCode }

# Install
Check ((Run $setup "/S /D=$folder") -eq 0) 'the installer ends well'
Check (Test-Path $app) 'the app is in the chosen folder'
Check ((Get-FileHash $app).Hash -eq (Get-FileHash $portable).Hash) 'installed and portable are the same program'
Check ((Test-Path "$folder\studio-updater.exe") -and (Test-Path "$folder\updater.json")) 'the updater is next to it'
Check (Test-Path $desktop) 'desktop icon'
Check (Test-Path $menu) 'Start menu entry'
$reg = Get-ItemProperty $key
Check ($reg.DisplayVersion -eq $Version -and $reg.InstallLocation -eq $folder) "listed in Windows as $Version"
Check ((Get-Item $app).VersionInfo.FileVersion -like "$Version*") 'the exe carries the version'
Open-App $menu $app 'installed'

# A newer installer by hand: refused while the app is open, and then in the same folder without asking for it
Check ((Run $setup '/S') -eq 2) 'the installer is refused while the app is open'
Check (Test-Path $app) 'the refused installer left the app in place'
Close-App
Check ((Run $setup '/S') -eq 0) 'the second installer ends well'
Check (Test-Path $app) 'it went to the same folder'
Check (-not (Test-Path "$env:LOCALAPPDATA\Programs\FBX Viewer")) 'no second copy'

# Uninstall: only our files go
Set-Content "$folder\mine.txt" 'a file of the person'
Start-Process "$folder\Uninstall.exe" -ArgumentList '/S'
$end = (Get-Date).AddSeconds(30)
while ((Test-Path $key) -and (Get-Date) -lt $end) { Start-Sleep 1 }
Check (-not (Test-Path $key)) 'no longer listed in Windows'
Check (-not ((Test-Path $app) -or (Test-Path $desktop) -or (Test-Path $menu) -or (Test-Path "$folder\licenses") -or (Test-Path "$folder\studio-updater.exe") -or (Test-Path "$folder\updater.json"))) 'nothing of ours is left'
Check (Test-Path "$folder\mine.txt") 'the files of the person stay'

# Portable, with nothing installed. The first time, the terms cover the red button.
Open-App $portable $portable 'portable' 0
Close-App

# The installer window, to look at it
$p = Start-Process $setup -PassThru
Start-Sleep 5
Capture 'installer'
Check (-not $p.HasExited) 'the installer window stays open'
$p | Stop-Process -Force
