# Juegos de mesa Forja

Juegos de mesa 3D (hot-seat + LAN). Se juegan en el navegador; un mini servidor local (Node.js) los sirve.

## Instalar (Windows, sin nada previo)
Descarga **JuegosForja-Setup.exe** desde [Releases](../../releases/latest) y ejecútalo. Trae Node.js incluido, crea un acceso directo "Juegos Forja" en el escritorio. (Windows puede avisar "editor desconocido": Más información → Ejecutar de todos modos.)

El instalador deja elegir qué juegos instalar (vienen todos marcados). Para agregar otro después, ejecútalo de nuevo y márcalo; desmarcar un juego no lo borra.

Alternativa sin instalar: descarga `JuegosForja.zip`, descomprime y abre `Jugar.bat`.

## Desde el código
`git clone` y abre `Jugar.bat` (requiere Node.js instalado). Cada juego también tiene su propio `jugar.bat` y `GUIA.html`.

Para jugar en red LAN permite `node.exe` en el Firewall de Windows la primera vez.

Volver a ejecutar el instalador actualiza los juegos y conserva las partidas guardadas. Fiesta Forja es un juego de grupo para TV y celulares (ver games/FiestaForja/LEEME.txt).
