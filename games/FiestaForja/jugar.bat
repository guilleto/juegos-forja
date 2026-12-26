@echo off
title Fiesta Forja
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo No se encontro Node.js en este computador.
  echo Instalalo desde https://nodejs.org y vuelve a abrir jugar.bat
  pause
  exit /b 1
)
node server.js
if errorlevel 1 (
  echo.
  echo El juego se cerro con un error. Lee el mensaje de arriba.
  pause
)
