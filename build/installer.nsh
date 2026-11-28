; Assisted installer: let people choose a Desktop shortcut. The Start menu remains available.
; Capture an existing shortcut before the prior version is uninstalled, so silent
; in-app updates preserve the user's choice instead of adding a new icon.
!include "nsDialogs.nsh"
!include "LogicLib.nsh"

!ifndef BUILD_UNINSTALLER
Var desktopShortcutCheckbox
Var desktopShortcutChoice

!macro customInit
  StrCpy $desktopShortcutChoice ${BST_UNCHECKED}
  ${If} ${FileExists} "$DESKTOP\LittleWriter.lnk"
    StrCpy $desktopShortcutChoice ${BST_CHECKED}
  ${EndIf}
  ReadEnvStr $R0 PUBLIC
  ${If} $R0 != ""
  ${AndIf} ${FileExists} "$R0\Desktop\LittleWriter.lnk"
    StrCpy $desktopShortcutChoice ${BST_CHECKED}
  ${EndIf}
!macroend

!macro customPageAfterChangeDir
  Page custom DesktopShortcutPage DesktopShortcutPageLeave
!macroend

Function DesktopShortcutPage
  ${If} ${Silent}
    Abort
  ${EndIf}
  nsDialogs::Create 1018
  Pop $0
  ${If} $0 == error
    Abort
  ${EndIf}
  ${NSD_CreateLabel} 0 0 100% 28u "Choose whether to add LittleWriter to your Desktop. The Start menu shortcut is always available."
  Pop $0
  ${NSD_CreateCheckbox} 0 36u 100% 15u "Add a LittleWriter shortcut to my Desktop"
  Pop $desktopShortcutCheckbox
  ${NSD_SetState} $desktopShortcutCheckbox $desktopShortcutChoice
  nsDialogs::Show
FunctionEnd

Function DesktopShortcutPageLeave
  ${NSD_GetState} $desktopShortcutCheckbox $desktopShortcutChoice
FunctionEnd

!macro customInstall
  ${If} $desktopShortcutChoice == ${BST_CHECKED}
    CreateShortCut "$newDesktopLink" "$appExe" "" "$appExe" 0 "" "" "${APP_DESCRIPTION}"
    ClearErrors
    WinShell::SetLnkAUMI "$newDesktopLink" "${APP_ID}"
  ${EndIf}
!macroend

!endif ; BUILD_UNINSTALLER

; The stock uninstaller skips Desktop cleanup when createDesktopShortcut=false,
; so remove only our own optional link on a real uninstall. Keep it on update.
!macro customUnInstall
  ${IfNot} ${isKeepShortcuts}
    WinShell::UninstShortcut "$oldDesktopLink"
    Delete "$oldDesktopLink"
  ${EndIf}
!macroend
