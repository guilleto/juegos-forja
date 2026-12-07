@echo off
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 (
  echo.
  echo  Para jugar en RED con otros dispositivos, tu direccion en esta red es:
  ipconfig | findstr /i "IPv4"
  echo  Los demas abren http://TU-DIRECCION:5440 en su navegador ^(el puerto puede cambiar si esta ocupado; mira el mensaje de abajo^).
  echo  Si no logran entrar: permite "node.exe" en el Firewall de Windows cuando lo pregunte,
  echo  o ejecuta una vez como administrador:  netsh advfirewall firewall add rule name="Archipiélago de los Dioses" dir=in action=allow protocol=TCP localport=5440
  echo.
  node server.js
  goto :eof
)
where python >nul 2>nul
if %errorlevel%==0 (
  echo Aviso: con Python solo se puede jugar en este equipo. Para jugar en red instala Node.js.
  start "" http://localhost:5440
  python -m http.server 5440
  goto :eof
)
echo No se encontro Node.js ni Python. Instala Node.js (https://nodejs.org) y vuelve a intentarlo.
pause
