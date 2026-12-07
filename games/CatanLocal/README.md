# Isla de Colonos

Juego de mesa digital de comercio y construcción para **3 a 6 jugadores**: tablero 3D de hexágonos, dados, ladrón, cartas de desarrollo, puertos y comercio entre jugadores. Se juega en el mismo equipo (por turnos), en **red LAN** (cada quien en su dispositivo) o en **modo mesa** (el computador muestra el tablero y cada móvil es el mando privado).

## Cómo jugar

1. Instala [Node.js](https://nodejs.org) (solo eso; no hay que instalar nada más).
2. Doble clic en `jugar.bat` (Windows) o `node server.js` en una terminal.
3. Se abre el navegador en http://localhost:5317.

## Jugar en red (LAN)

1. En el computador anfitrión abre `jugar.bat`. La primera vez Windows pregunta por el firewall: permite Node.js en **redes privadas**.
2. En la pantalla inicial elige **Partida en red (LAN)** y luego **Crear sala** (partida normal) o **Crear sala de mesa** (el computador es la pantalla común y los móviles son los mandos).
3. Los demás abren en su navegador `http://IP-DEL-ANFITRION:5317` (la IP aparece en la sala, con un código QR), en la misma red WiFi, y pulsan **Unirme a la sala**.
4. Elijan color y el anfitrión pulsa **Comenzar**.

Qué cambia en red: cada jugador ve solo sus propias cartas de recurso y de desarrollo; los descartes del 7 se hacen a la vez en cada dispositivo; las ofertas de comercio le llegan a cada jugador a su pantalla. Si alguien se desconecta, la partida espera y puede volver al mismo asiento; el servidor guarda la partida en `saves/partida-red.json` y se reanuda al reiniciar.

Si algo falla en iPhone con Brave, prueba Safari o desactiva los Escudos para la IP local.

## Reglas en breve

- Gana quien llegue a **10 puntos de victoria** durante su turno: poblado 1, ciudad 2, Gran Ruta Comercial +2 (camino de 5 o más), Gran Ejército +2 (3 caballeros) y cartas de punto de victoria (ocultas).
- El jugador inicial se elige al azar; la colocación inicial va y vuelve (segundo poblado: 1 recurso por casilla vecina).
- Con un 7: quien tenga más de 7 cartas descarta la mitad, se mueve el ladrón y se roba una carta.
- Comercio con el banco 4:1 (3:1 y 2:1 con puertos) y con los demás jugadores solo en tu turno.
- Opciones al crear la partida: **Tablero de principiantes** (disposición fija para la primera partida; el sorteo normal es al azar) y **Manos abiertas** (variante de la casa, no oficial).
- El panel "Cómo ganar" muestra tu desglose de puntos; "Cómo jugar" (botón `?`) resume el reglamento.

Teclas: Espacio tirar dados · 1 camino · 2 poblado · 3 ciudad · 4 carta · T comerciar · C jugar carta · Enter terminar turno · Esc cancelar · V restablecer vista · M sonido.

## Notas

- La partida local por turnos se guarda sola al terminar cada turno (en el navegador). Las partidas locales de la versión anterior no se pueden continuar.
- Nota sobre el tablero de principiantes: la disposición está reconstruida a partir de la ilustración del reglamento oficial y verificada contra los recuentos oficiales de terrenos y fichas; la asignación exacta de los puertos es aproximada.

## Expansión opcional: Bárbaros y Caballeros
Se activa con la casilla «Expansión» al crear la partida (hot-seat y LAN). Añade mercancías (papel, paño, moneda), mejoras de ciudad en 3 caminos con metrópolis, un dado de eventos con el barco bárbaro, caballeros (activos/inactivos) y cartas de progreso. Se gana con 13 puntos. Piezas 3D hechas con Blender (`tools/blender_colonos.py`).

## 5 y 6 jugadores
Se activa sola con 5 o más (con o sin la expansión): isla de 30 casillas, 2 desiertos, 11 puertos, banco de 24 por recurso y 34 cartas de desarrollo (con la expansión: 18 de cada mercancía y más cartas de progreso). Tras cada turno hay una **fase especial de construcción**: los demás, en orden, pueden construir o comprar, sin comerciar ni jugar cartas; nadie gana durante esa fase. El tablero de principiantes es solo para 3 o 4. Colores nuevos: rosa y cian.

## Expansión opcional: Conquista
Se activa con la casilla «Expansión: Conquista» (hot-seat y LAN); no se combina con Bárbaros y Caballeros (si se marcan ambas, vale la de Bárbaros). Se gana con 10 puntos.
- Desde la ronda 4, un ataque por turno a edificios rivales a 3 caminos o menos.
- **Saqueador** (lana + madera): roba 1 carta; se retira tras 2 saqueos. **Guardia** (madera + mineral): +2 defensa. **Muralla** (2 ladrillo): +1.
- **Ejército** (lana, trigo, madera, 2 mineral): baja una ciudad a poblado; destruye o conquista un poblado (caminos hasta tu red + 2 cartas de cuota; el rival recupera sus caminos cortados).
- Con solo 2 edificios, un poblado queda en ruinas y se reconstruye gratis. **Señor de la Guerra** (+2 PV, 3 combates ganados) reemplaza al Gran Ejército.

El botón «Cuartel» (tecla K) reúne reclutamiento y ataques. Diseño y mediciones: `DISENO_CONQUISTA.md`.
