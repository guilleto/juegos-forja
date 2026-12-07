@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion
cd /d "%~dp0"
if exist "%~dp0node\node.exe" set "PATH=%~dp0node;%PATH%"
:menu
cls
echo ===== Juegos de mesa Forja =====
echo.
set n=0
for /d %%d in (games\*) do (set /a n+=1& set "g!n!=%%~nxd"& echo   !n!. %%~nxd)
echo   0. Salir
echo.
set "c=" & set /p c=Numero del juego: 
if "%c%"=="0" exit /b
set "sel=" 
set sel=!g%c%!
if not defined sel goto menu
call "games\!sel!\jugar.bat"
goto menu
