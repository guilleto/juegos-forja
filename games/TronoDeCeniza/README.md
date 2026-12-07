# El Trono de Ceniza (versión local, sin conexión)

Juego de mesa de fantasía en 3D, por turnos y en una sola pantalla (hot-seat), para 2 a 6 jugadores.
Elige tu personaje, cruza las tres regiones del tablero y reclama el Trono de Ceniza venciendo al Wyrm.

## Cómo jugar

1. Instala [Node.js](https://nodejs.org) (o ten Python 3).
2. Haz doble clic en `jugar.bat` (Windows) o ejecuta `node server.js` en una terminal.
3. Se abre el navegador en `http://localhost:5420`. Si ese puerto está ocupado, el servidor prueba con el siguiente libre.
   Para elegir otro puerto: `node server.js 8080`. Para no abrir el navegador: `node server.js --no-open`.
4. Si un puerto se queda atascado, usa `liberar-puerto.bat 5420`.

Todo funciona sin internet: `vendor/` trae Three.js. (Las tipografías de Google Fonts se cargan si hay conexión; si no, se usa una tipografía del sistema.)

## Jugar en red (LAN)

Una sola partida compartida, jugada desde varios dispositivos (computadores, tabletas, celulares) conectados a la misma red Wi-Fi o cable. Necesita Node.js (con solo Python no hay modo red). No se instala nada más.

1. En el computador que hará de servidor, abre `jugar.bat` (o `node server.js`). La consola muestra las direcciones de red, por ejemplo `http://192.168.1.20:5420`.
2. En ese mismo computador, o en cualquier otro, abre la dirección y pulsa **Partida en red (LAN)**. Escribe tu nombre y **Crear sala**: serás el anfitrión. Elige tu personaje.
3. Los demás abren la dirección que muestra la sala (`http://IP:puerto`), pulsan **Partida en red (LAN)**, escriben su nombre y **Unirme a la sala**, y eligen un personaje libre.
4. Cuando estén todos (2 a 6 jugadores), el anfitrión pulsa **Comenzar partida**.
5. Cada quien ve y decide solo en su turno; los demás ven la partida en vivo. Tus hechizos solo los ves tú.
6. Si alguien se queda sin responder o se desconecta, aparece "Esperando la decisión de ..." y el anfitrión puede pulsar **Decidir por él** (decide al azar).

Reconexión y guardado:
- Si un dispositivo se desconecta o recargas la página, vuelve solo a su asiento (queda guardado en el navegador). Si no, usa **Volver a mi asiento**; en una partida en curso también puedes entrar a un asiento libre.
- El servidor guarda la partida en `saves/partida-red.json` al terminar cada turno. Si se cierra el servidor, vuelve a abrirlo y pulsa **Reanudar la partida guardada en el servidor** (o simplemente recarga cualquiera de las pestañas de los jugadores).
- **Terminar la partida para todos** está en el menú del anfitrión.

Si los demás no logran entrar: permite `node.exe` en el Firewall de Windows (aparece un aviso la primera vez) o abre el puerto una vez, como administrador: `netsh advfirewall firewall add rule name="Trono de Ceniza" dir=in action=allow protocol=TCP localport=5420`. Verifica que todos estén en la misma red (no en la red de invitados). La red es de confianza: no hay contraseñas, úsala solo en tu LAN.

## Controles

- Espacio: tirar el dado / continuar. Enter: confirmar. Esc: cerrar o cancelar. V: ver la hoja de personaje.
- Clic en una casilla para elegirla cuando el juego lo pida. Arrastra para girar la cámara, rueda para acercar.
- Cada turno empieza con una cortina: pasa el equipo al jugador indicado. Los hechizos en mano son privados.

## Partida guardada

El juego se guarda solo al inicio de cada turno en el navegador (localStorage). Usa "Continuar partida" en el menú inicial.

## Reconstruir

Si editas algo en `src/`, ejecuta `node build.js` para regenerar `index.html`.
