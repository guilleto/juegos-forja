@echo off
setlocal enabledelayedexpansion
set PORT=%1
if "%PORT%"=="" set /p PORT=Puerto a liberar (ej. 5420):
set FOUND=0
for /f "tokens=5" %%a in ('netstat -ano ^| findstr /r /c:":%PORT% .*LISTENING"') do (
  if not "%%a"=="0" (
    set FOUND=1
    echo.
    echo Proceso usando el puerto %PORT%:
    tasklist /FI "PID eq %%a"
    choice /M "Cerrar este proceso (PID %%a)"
    if !errorlevel!==1 taskkill /PID %%a /F
  )
)
if %FOUND%==0 echo No hay ningun proceso escuchando en el puerto %PORT%.
pause
