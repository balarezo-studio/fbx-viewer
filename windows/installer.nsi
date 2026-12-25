; FBX Viewer installer (NSIS). Built by windows/build-installer.sh, on Linux or Windows.
; It installs for the current user only, so it never asks for administrator rights, and it lets
; the person choose the folder. The files are the same FBXViewer.exe that ships as the portable.
Unicode true
!include MUI2.nsh
!include FileFunc.nsh
!include LogicLib.nsh
!include Sections.nsh
!include WinVer.nsh
!include x64.nsh

!ifndef VERSION
  !error "Pass -DVERSION=x.y.z, -DSOURCE=<exe> and -DOUT=<installer> (windows/build-installer.sh does it)"
!endif
!define NAME "FBX Viewer"
!define EXE "FBXViewer.exe"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\BalarezoStudio.FBXViewer"
!define WEBVIEW "Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}"

Name "${NAME}"
OutFile "${OUT}"
RequestExecutionLevel user
SetCompressor /SOLID lzma
ManifestDPIAware true
InstallDir "$LOCALAPPDATA\Programs\FBX Viewer"
; An update goes to the folder chosen the first time.
InstallDirRegKey HKCU "${KEY}" "InstallLocation"

VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=1033 "ProductName" "${NAME}"
VIAddVersionKey /LANG=1033 "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=1033 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1033 "FileDescription" "${NAME} installer"
VIAddVersionKey /LANG=1033 "CompanyName" "Balarezo Studio"
VIAddVersionKey /LANG=1033 "LegalCopyright" "© Balarezo Studio"

!define MUI_ICON "..\icon.ico"
!define MUI_UNICON "..\icon.ico"
!define MUI_ABORTWARNING
BrandingText "Balarezo Studio"

!define MUI_COMPONENTSPAGE_NODESC
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

; The language follows Windows, like the app: Spanish on a Spanish system, English on the rest.
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Spanish"
!insertmacro MUI_LANGUAGE "SpanishInternational"
!macro TEXT ID EN ES
  LangString ${ID} ${LANG_ENGLISH} "${EN}"
  LangString ${ID} ${LANG_SPANISH} "${ES}"
  LangString ${ID} ${LANG_SPANISHINTERNATIONAL} "${ES}"
!macroend
!insertmacro TEXT T_APP "FBX Viewer (required)" "FBX Viewer (obligatorio)"
!insertmacro TEXT T_DESKTOP "Desktop icon" "Icono en el escritorio"
!insertmacro TEXT T_WINDOWS "FBX Viewer needs 64-bit Windows 10 or 11." "FBX Viewer necesita Windows 10 u 11 de 64 bits."
!insertmacro TEXT T_WEBVIEW "FBX Viewer needs Microsoft Edge WebView2, which is missing on this computer. Open its download page?" "FBX Viewer necesita Microsoft Edge WebView2, que falta en este equipo. ¿Abrir su página de descarga?"
!insertmacro TEXT T_RUNNING "Close FBX Viewer and try again." "Cierra FBX Viewer e inténtalo de nuevo."

Var Updated   ; 1 when the app runs it to update itself

; Windows locks the exe of a running program: deleting it is how we know that it is closed.
!macro CLOSED_CHECK
  ClearErrors
  ${If} ${FileExists} "$INSTDIR\${EXE}"
    Delete "$INSTDIR\${EXE}"
    ${If} ${Errors}
      MessageBox MB_ICONEXCLAMATION|MB_OK "$(T_RUNNING)" /SD IDOK
      SetErrorLevel 2
      Quit
    ${EndIf}
  ${EndIf}
!macroend

Section "$(T_APP)" SecApp
  SectionIn RO
  ${If} $Updated = 1
    ; The app that asked for the update may still be closing, or have a second window open. Windows does not let
    ; anyone write over a running exe, but it does let it be renamed. The new version deletes the .old one.
    Delete "$INSTDIR\${EXE}.old"
    ClearErrors
    Rename "$INSTDIR\${EXE}" "$INSTDIR\${EXE}.old"
    ${If} ${Errors}
      Abort
    ${EndIf}
  ${Else}
    !insertmacro CLOSED_CHECK
  ${EndIf}
  SetOutPath "$INSTDIR"
  File "/oname=${EXE}" "${SOURCE}"
  SetOutPath "$INSTDIR\licenses"
  File "/oname=FBXViewer.txt" "..\LICENSE"
  File "..\THIRD_PARTY_NOTICES.md"
  File "/oname=Balarezo-Bot-sample.md" "..\app\samples\LICENSE.md"
  File "..\app\vendor\fonts\LICENSE_Inter.txt"
  ; The working folder of the shortcuts.
  SetOutPath "$INSTDIR"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$SMPROGRAMS\${NAME}.lnk" "$INSTDIR\${EXE}"

  WriteRegStr HKCU "${KEY}" "DisplayName" "${NAME}"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${KEY}" "Publisher" "Balarezo Studio"
  WriteRegStr HKCU "${KEY}" "URLInfoAbout" "https://balarezostudio.com/tools/fbx-viewer/"
  WriteRegStr HKCU "${KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "${KEY}" "QuietUninstallString" '"$INSTDIR\Uninstall.exe" /S'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  IntFmt $0 "0x%08X" $0
  WriteRegDWORD HKCU "${KEY}" "EstimatedSize" "$0"

  ; WebView2 comes with Windows 11 and with almost every Windows 10. Without it the app shows nothing.
  ReadRegStr $0 HKLM "SOFTWARE\WOW6432Node\${WEBVIEW}" "pv"
  ${If} $0 == ""
    ReadRegStr $0 HKCU "Software\${WEBVIEW}" "pv"
  ${EndIf}
  ${If} $0 == ""
  ${OrIf} $0 == "0.0.0.0"
    MessageBox MB_ICONINFORMATION|MB_YESNO "$(T_WEBVIEW)" /SD IDNO IDNO +2
    ExecShell "open" "https://developer.microsoft.com/microsoft-edge/webview2/consumer/"
  ${EndIf}
SectionEnd

Section "$(T_DESKTOP)" SecDesktop
  CreateShortcut "$DESKTOP\${NAME}.lnk" "$INSTDIR\${EXE}"
SectionEnd

; With /UPDATED (the app runs it that way, silently, after "Update and restart") it opens the app at the end.
Function .onInit
  StrCpy $Updated 0
  ${GetParameters} $0
  ClearErrors
  ${GetOptions} $0 "/UPDATED" $1
  ${IfNot} ${Errors}
    StrCpy $Updated 1
  ${EndIf}
  ${IfNot} ${RunningX64}
  ${OrIfNot} ${AtLeastWin10}
    MessageBox MB_ICONSTOP|MB_OK "$(T_WINDOWS)" /SD IDOK
    Abort
  ${EndIf}
  ; An update does not bring back a desktop icon that the person removed.
  ${If} $Updated = 1
    !insertmacro UnselectSection ${SecDesktop}
  ${EndIf}
FunctionEnd

Function .onInstSuccess
  ${If} $Updated = 1
    Exec '"$INSTDIR\${EXE}"'
  ${EndIf}
FunctionEnd

; An update that fails halfway leaves the version that was there, and opens it.
Function .onInstFailed
  ${If} $Updated = 1
    ${If} ${FileExists} "$INSTDIR\${EXE}.old"
      Delete "$INSTDIR\${EXE}"
      Rename "$INSTDIR\${EXE}.old" "$INSTDIR\${EXE}"
    ${EndIf}
    Exec '"$INSTDIR\${EXE}"'
  ${EndIf}
FunctionEnd

; Removes only what the installer wrote: the chosen folder may hold files of the person.
Section "Uninstall"
  !insertmacro CLOSED_CHECK
  Delete "$INSTDIR\${EXE}.old"
  Delete "$INSTDIR\licenses\FBXViewer.txt"
  Delete "$INSTDIR\licenses\THIRD_PARTY_NOTICES.md"
  Delete "$INSTDIR\licenses\Balarezo-Bot-sample.md"
  Delete "$INSTDIR\licenses\LICENSE_Inter.txt"
  RMDir "$INSTDIR\licenses"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  Delete "$SMPROGRAMS\${NAME}.lnk"
  Delete "$DESKTOP\${NAME}.lnk"
  DeleteRegKey HKCU "${KEY}"
SectionEnd
