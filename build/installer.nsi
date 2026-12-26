; Instalador de Juegos Forja (NSIS 3). No se compila solo: usar build/build.sh,
; que define STAGE, GEN y OUTFILE y genera las listas de archivos en ${GEN}.
Unicode true
!include "MUI2.nsh"

!define NOMBRE "Juegos Forja"
!define CLAVE_APP "Software\JuegosForja"
!define CLAVE_DESINSTALAR "Software\Microsoft\Windows\CurrentVersion\Uninstall\JuegosForja"

Name "${NOMBRE}"
OutFile "${OUTFILE}"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\JuegosForja"
SetCompressor /SOLID lzma

!define MUI_ABORTWARNING
; Sin panel de descripción: la lista de juegos queda más ancha.
!define MUI_COMPONENTSPAGE_NODESC
!define MUI_COMPONENTSPAGE_TEXT_TOP "Marca los juegos que quieres instalar. Desmarcar un juego que ya tenías no lo borra."
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_TEXT "Abrir ${NOMBRE}"
!define MUI_FINISHPAGE_RUN_FUNCTION AbrirJuegos

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "Spanish"

; Sección obligatoria y una sección por juego (todas marcadas).
!include "${GEN}/secciones.nsh"

Section "-Accesos directos"
  ; SetOutPath fija la carpeta de trabajo de los accesos directos.
  SetOutPath "$INSTDIR"
  CreateShortcut "$DESKTOP\${NOMBRE}.lnk" "$INSTDIR\Jugar.bat"
  CreateShortcut "$SMPROGRAMS\${NOMBRE}.lnk" "$INSTDIR\Jugar.bat"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  WriteRegStr HKCU "${CLAVE_APP}" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${CLAVE_DESINSTALAR}" "DisplayName" "${NOMBRE}"
  WriteRegStr HKCU "${CLAVE_DESINSTALAR}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${CLAVE_DESINSTALAR}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
  WriteRegDWORD HKCU "${CLAVE_DESINSTALAR}" "NoModify" 1
  WriteRegDWORD HKCU "${CLAVE_DESINSTALAR}" "NoRepair" 1
SectionEnd

Function AbrirJuegos
  SetOutPath "$INSTDIR"
  ExecShell "open" "$INSTDIR\Jugar.bat"
FunctionEnd

Section "Uninstall"
  ; Borra solo los archivos que instalamos y las carpetas que queden vacías
  ; (RMDir sin /r): las partidas en saves\ y los datos de Fiesta Forja se quedan.
  !include "${GEN}/desinstalar.nsh"
  Delete "$INSTDIR\Desinstalar.exe"
  RMDir "$INSTDIR"
  Delete "$DESKTOP\${NOMBRE}.lnk"
  Delete "$SMPROGRAMS\${NOMBRE}.lnk"
  DeleteRegKey HKCU "${CLAVE_DESINSTALAR}"
  DeleteRegKey HKCU "${CLAVE_APP}"
SectionEnd
