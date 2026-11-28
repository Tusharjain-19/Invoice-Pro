; =============================================================================
; InvoicePro NSIS Custom Include Script
; Free & Open Source — MIT License | Created by Tushar Jain (https://Tusharjain.in)
; =============================================================================

!include "MUI2.nsh"

!ifndef BUILD_UNINSTALLER
  !include "nsDialogs.nsh"

  Var ShortcutsPageDialog
  Var DesktopShortcutCheckbox
  Var StartMenuShortcutCheckbox
  Var CreateDesktopShortcut
  Var CreateStartMenuShortcut
  Var ExistingInstallVersion
  Var IsExistingInstall

  !macro customInit
    StrCpy $CreateDesktopShortcut "1"
    StrCpy $CreateStartMenuShortcut "1"
    StrCpy $IsExistingInstall "0"
    StrCpy $ExistingInstallVersion ""

    ReadRegStr $ExistingInstallVersion SHELL_CONTEXT "${UNINSTALL_REGISTRY_KEY}" "DisplayVersion"
    ${If} $ExistingInstallVersion == ""
      ReadRegStr $ExistingInstallVersion HKCU "${UNINSTALL_REGISTRY_KEY}" "DisplayVersion"
    ${EndIf}
    ${If} $ExistingInstallVersion != ""
      StrCpy $IsExistingInstall "1"
      ${IfNot} ${Silent}
        MessageBox MB_OKCANCEL|MB_ICONINFORMATION \
          "Update InvoicePro (Existing v$ExistingInstallVersion detected)$\r$\n$\r$\n\
Setup will update InvoicePro to v${VERSION} on this computer.$\r$\n$\r$\n\
- All invoices, customers, inventory, and settings will be PRESERVED.$\r$\n\
- A pre-update safety backup will be created automatically before updating.$\r$\n$\r$\n\
Click OK to continue with the update, or Cancel to exit." \
          IDCANCEL abortUpdate
        Goto continueInstall
        abortUpdate:
          Quit
        continueInstall:
      ${EndIf}
    ${EndIf}
  !macroend
!endif

; ---------------------------------------------------------------------------
; Custom Welcome Page text (electron-builder creates the page, we set text)
; ---------------------------------------------------------------------------

!ifndef MUI_WELCOMEPAGE_TITLE
  !define MUI_WELCOMEPAGE_TITLE "Welcome to InvoicePro Setup"
!endif

!ifndef MUI_WELCOMEPAGE_TEXT
  !define MUI_WELCOMEPAGE_TEXT "This wizard will install or update InvoicePro on your computer.$\r$\n$\r$\n\
InvoicePro is a free, 100% offline GST invoicing and inventory$\r$\n\
management desktop application created by Tushar Jain (Tusharjain.in).$\r$\n\
No internet connection or account is required.$\r$\n$\r$\n\
Includes:$\r$\n\
  - GST-compliant invoice generation (CGST / SGST / IGST)$\r$\n\
  - Inventory, barcode stickers, and USB/Serial scanner support$\r$\n\
  - Multi-printer routing (Thermal Receipt, Barcode Label, A4)$\r$\n\
  - 24-hour auto-backups and monthly growth reports$\r$\n\
  - Safe in-place updates (preserves all business data)$\r$\n$\r$\n\
Click Next to review the Agreement, Privacy Policy, and MIT License."
!endif

; ---------------------------------------------------------------------------
; Privacy Policy & Offline Data Agreement + Desktop Icon Option
; ---------------------------------------------------------------------------

!macro customPageAfterChangeDir
  !define MUI_PAGE_HEADER_TEXT "Privacy Policy & Offline Data Agreement"
  !define MUI_PAGE_HEADER_SUBTEXT "Please review how InvoicePro stores and protects your data locally."
  !define MUI_LICENSEPAGE_TEXT_TOP "InvoicePro runs 100% offline with zero telemetry. Review the Privacy Policy below:"
  !define MUI_LICENSEPAGE_TEXT_BOTTOM "Accept the Privacy Policy and Offline Data Agreement to continue."
  !define MUI_LICENSEPAGE_CHECKBOX
  !define MUI_LICENSEPAGE_CHECKBOX_TEXT "I have read and accept the Privacy Policy and Offline Data Agreement"
  !insertmacro MUI_PAGE_LICENSE "${BUILD_RESOURCES_DIR}\privacy-policy.txt"

  PageEx custom
    PageCallbacks ShortcutsPageCreate ShortcutsPageLeave
    Caption " "
  PageExEnd

  Function ShortcutsPageCreate
    ${If} ${isUpdated}
      Abort
    ${EndIf}

    !insertmacro MUI_HEADER_TEXT "Shortcuts & Desktop Icon" "Choose where InvoicePro app shortcuts should be created."

    nsDialogs::Create 1018
    Pop $ShortcutsPageDialog
    ${If} $ShortcutsPageDialog == error
      Abort
    ${EndIf}

    ${NSD_CreateLabel} 0u 0u 300u 22u "Select the shortcuts you would like Setup to create for InvoicePro:"
    Pop $0

    ${NSD_CreateCheckbox} 12u 30u 280u 14u "Create a Desktop shortcut icon (InvoicePro)"
    Pop $DesktopShortcutCheckbox
    ${If} $CreateDesktopShortcut == "1"
      ${NSD_Check} $DesktopShortcutCheckbox
    ${EndIf}

    ${NSD_CreateLabel} 26u 46u 266u 18u "Places the InvoicePro desktop app icon directly on your Windows Desktop."
    Pop $0

    ${NSD_CreateCheckbox} 12u 74u 280u 14u "Create a Start Menu shortcut"
    Pop $StartMenuShortcutCheckbox
    ${If} $CreateStartMenuShortcut == "1"
      ${NSD_Check} $StartMenuShortcutCheckbox
    ${EndIf}

    ${NSD_CreateLabel} 26u 90u 266u 18u "Adds InvoicePro to your Windows Start Menu programs folder."
    Pop $0

    nsDialogs::Show
  FunctionEnd

  Function ShortcutsPageLeave
    ${NSD_GetState} $DesktopShortcutCheckbox $CreateDesktopShortcut
    ${NSD_GetState} $StartMenuShortcutCheckbox $CreateStartMenuShortcut
  FunctionEnd
!macroend

!ifndef BUILD_UNINSTALLER
  !macro customInstall
    ; Create pre-update safety backup of local database files if updating an existing install
    ${If} $IsExistingInstall == "1"
      ${If} ${FileExists} "$APPDATA\InvoicePro\IndexedDB\*.*"
        CreateDirectory "$APPDATA\InvoicePro\pre-update-backups\installer-v${VERSION}"
        CopyFiles /SILENT "$APPDATA\InvoicePro\IndexedDB" "$APPDATA\InvoicePro\pre-update-backups\installer-v${VERSION}\IndexedDB"
      ${EndIf}
      ${If} ${FileExists} "$APPDATA\InvoicePro\Local Storage\*.*"
        CreateDirectory "$APPDATA\InvoicePro\pre-update-backups\installer-v${VERSION}"
        CopyFiles /SILENT "$APPDATA\InvoicePro\Local Storage" "$APPDATA\InvoicePro\pre-update-backups\installer-v${VERSION}\Local Storage"
      ${EndIf}
      ${If} ${FileExists} "$DOCUMENTS\InvoicePro\*.*"
        CreateDirectory "$DOCUMENTS\InvoicePro\pre-update-backups\installer-v${VERSION}"
        ${If} ${FileExists} "$APPDATA\InvoicePro\IndexedDB\*.*"
          CopyFiles /SILENT "$APPDATA\InvoicePro\IndexedDB" "$DOCUMENTS\InvoicePro\pre-update-backups\installer-v${VERSION}\IndexedDB"
        ${EndIf}
      ${EndIf}
    ${EndIf}

    ${If} $CreateDesktopShortcut != "1"
      Delete "$newDesktopLink"
      WinShell::UninstShortcut "$newDesktopLink"
      System::Call 'Shell32::SHChangeNotify(i 0x8000000, i 0, i 0, i 0)'
    ${EndIf}
    ${If} $CreateStartMenuShortcut != "1"
      Delete "$newStartMenuLink"
      WinShell::UninstShortcut "$newStartMenuLink"
      !ifdef MENU_FILENAME
        RMDir "$SMPROGRAMS\${MENU_FILENAME}"
      !endif
      StrCpy $launchLink "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
    ${EndIf}
  !macroend
!endif

; ---------------------------------------------------------------------------
; Custom Finish Page text (do NOT redefine MUI_FINISHPAGE_RUN — electron-builder owns it)
; ---------------------------------------------------------------------------

!ifndef MUI_FINISHPAGE_TITLE
  !define MUI_FINISHPAGE_TITLE "InvoicePro Setup Complete"
!endif

!ifndef MUI_FINISHPAGE_TEXT
  !define MUI_FINISHPAGE_TEXT "InvoicePro has been installed/updated on your computer.$\r$\n$\r$\n\
The application runs 100% offline and preserves all your business$\r$\n\
records in your Windows user profile (%APPDATA%\InvoicePro).$\r$\n\
License and Privacy Policy copies are saved in resources\legal.$\r$\n$\r$\n\
Created by Tushar Jain — https://Tusharjain.in"
!endif

!ifndef MUI_FINISHPAGE_LINK
  !define MUI_FINISHPAGE_LINK "Visit Tusharjain.in (Developer Website)"
!endif

!ifndef MUI_FINISHPAGE_LINK_LOCATION
  !define MUI_FINISHPAGE_LINK_LOCATION "https://Tusharjain.in"
!endif

; ---------------------------------------------------------------------------
; Uninstaller — confirm cached runtime cleanup while preserving database
; ---------------------------------------------------------------------------

!macro customUnInstall
  ${IfNot} ${isUpdated}
    MessageBox MB_YESNO|MB_ICONQUESTION \
      "Do you also want to remove InvoicePro cached runtime files?$\r$\n$\r$\n\
This removes temporary runtime files in AppData but PRESERVES your$\r$\n\
business database (invoices, customers, inventory, and settings)." \
      /SD IDNO IDYES removeRuntime IDNO keepData

    removeRuntime:
      RMDir /r "$APPDATA\InvoicePro\runtime"
      RMDir /r "$APPDATA\InvoicePro\logs"
      RMDir /r "$APPDATA\invoicepro-windows"
      Goto doneData

    keepData:
      ; User chose to keep cached runtime files

    doneData:
  ${EndIf}
!macroend
