'use strict';
// Bancos de los juegos nuevos. Puedes agregar más líneas al final de cada bloque.
const lineas = s => s.split('\n').map(x => x.trim()).filter(Boolean);

/* Cuatro imágenes, una palabra:  palabra | 4 dibujos | otras respuestas válidas */
const cuatro = lineas(`
playa|🏖️ 🌊 🐚 👙
navidad|🎄 🎅 🎁 ⭐|diciembre
cumpleaños|🎂 🎈 🎁 🕯️|cumple
lluvia|🌧️ ☂️ 💧 🌈|aguacero,llover
fuego|🔥 🚒 🧯 🕯️|candela,incendio
cocina|🍳 🔪 🥘 👩‍🍳|cocinar
escuela|🏫 📚 ✏️ 🎒|colegio,estudio
hospital|🏥 🚑 💉 🌡️|clínica
fútbol|⚽ 🥅 👟 🏆|futbol
música|🎵 🎸 🎤 🎧
dormir|😴 🛏️ 🌙 💤|sueño
viaje|🧳 ✈️ 🗺️ 📸|vacaciones,paseo,viajar
dinero|💵 💰 🏦 💳|plata,billete
amor|❤️ 💌 💍 🌹|enamorados
boda|💍 👰 🤵 💒|matrimonio,casamiento
bebé|👶 🍼 🧸 🚼|niño
granja|🐄 🐖 🚜 🌽|finca
selva|🌴 🐒 🐍 🦜|jungla
mar|🌊 🐠 ⛵ 🐙|océano
desierto|🐪 🌵 ☀️ 🏜️
frío|❄️ 🧣 ⛄ 🧤|invierno,hielo
calor|☀️ 🥵 🍦 🌡️|verano,sol
noche|🌙 ⭐ 🦉 😴
espacio|🚀 🌌 👨‍🚀 🛰️|universo,cosmos
circo|🎪 🤡 🐘 🤹
piscina|🏊 💦 👙 🤿|nadar,natación
fiesta|🎉 🎊 💃 🎶|rumba,parranda
baile|💃 🕺 🎶 👠|bailar,danza
cine|🎬 🍿 🎟️ 🎥|película
televisión|📺 🛋️ 🎛️ 📡|tele,televisor
teléfono|📱 📞 ☎️ 📲|celular,llamada
internet|💻 📶 🌐 📧|wifi
correo|✉️ 📮 📬 📦|carta
reloj|⌚ ⏰ ⏳ 🕰️|tiempo,hora
lectura|📖 👓 📚 🔖|leer,libro
pintura|🎨 🖌️ 🖼️ 🖍️|pintar,arte
deporte|🏀 🎾 🚴 🏅|deportes
ciclismo|🚴 🚲 ⛰️ 🏅|bicicleta,cicla
pesca|🎣 🐟 🚣 🐛|pescar
camping|⛺ 🔥 🌲 🔦|acampar,campamento
jardín|🌷 🌻 🦋 🌱|flores,jardin
primavera|🌸 🐝 🌷 🦋|flores
bosque|🌲 🌳 🐿️ 🍄
montaña|⛰️ 🧗 🏔️ 🥾|cerro
volcán|🌋 🔥 ⛰️ 💨
río|🏞️ 🛶 🐟 💧
animales|🐶 🐱 🐰 🐹|mascotas
perro|🐕 🦴 🐾 🏠|mascota
gato|🐈 🥛 🐭 🧶
caballo|🐎 🤠 🏇 🥕
vaca|🐄 🥛 🧀 🌿
gallina|🐔 🥚 🐣 🌽|pollo
abeja|🐝 🍯 🌼 🌻|miel
ratón|🐭 🧀 🐈 🕳️|raton
elefante|🐘 🥜 🎪 🌳
mono|🐒 🍌 🌴 🙈|mico
fruta|🍎 🍌 🍇 🍓|frutas
verdura|🥕 🥦 🍅 🥒|verduras,ensalada
desayuno|🍳 🥐 ☕ 🥣
almuerzo|🍲 🍚 🍗 🥗|comida,cena
postre|🍰 🍮 🍨 🍫|dulce
dulces|🍬 🍭 🍫 🍡|golosinas,dulce
helado|🍦 🍨 🍧 🥶
pizza|🍕 🧀 🍅 👨‍🍳
café|☕ 🌱 ⛰️ 🍩|tinto,cafetera
leche|🥛 🐄 🍼 🧀
pan|🍞 🥖 🥯 🌾|panadería
maíz|🌽 🍿 🐔 🌾|mazorca
huevo|🥚 🐔 🍳 🐣
queso|🧀 🐄 🐭 🥛
carne|🥩 🍖 🔥 🐄|asado
sopa|🍲 🥄 🥕 🔥|sancocho,caldo
jugo|🧃 🍊 🥤 🍓|zumo,refresco
agua|💧 🚰 🌊 🚿
chocolate|🍫 ☕ 🍩 🍪
coco|🥥 🌴 🏝️ 🥛
limón|🍋 😖 🥤 🌿|limonada
banano|🍌 🐒 🌴 💛|plátano,banana
piña|🍍 🌴 🥤 🌞
uva|🍇 🍷 🍾 🧺|uvas,vino
fresa|🍓 🍰 🍦 ❤️
tomate|🍅 🥗 🍝 🔴
médico|👨‍⚕️ 😷 💊 🏥|doctor,enfermera
bombero|👨‍🚒 🚒 🔥 🧯
policía|👮 🚓 🚨 ⛓️
maestro|👩‍🏫 🏫 📚 🍎|profesor,profesora,maestra
chef|👨‍🍳 🍳 🔪 🍽️|cocinero
pirata|☠️ 🦜 ⚓ 💰
rey|👑 🏰 🤴 🗡️|reina,corona
princesa|👸 👑 🏰 🐸
superhéroe|🦸 🦇 🕷️ ⚡|heroe
magia|🎩 🐇 🃏 ✨|mago
fantasma|👻 🏚️ 🌙 😱|espanto,miedo
miedo|😱 👻 🕷️ 🌑|susto,terror
brujería|🧙 🧹 🐸 🎃|bruja,halloween
dinosaurio|🦖 🦕 🦴 🌋
robot|🤖 ⚙️ 🔋 💡
extraterrestre|👽 🛸 🌌 👾|alien,marciano
tren|🚂 🛤️ 🚉 🎫
avión|✈️ 🛫 👨‍✈️ ☁️|avion,volar
barco|🚢 ⚓ 🌊 🐠|buque,crucero
carro|🚗 ⛽ 🔧 🚦|auto,coche
moto|🏍️ ⛑️ 🛣️ ⛽|motocicleta
taxi|🚕 💵 🏙️ 🙋
bus|🚌 🚏 🎫 👥|buseta,transporte
ciudad|🏙️ 🚦 🏢 🚕
pueblo|⛪ 🏘️ 🐓 🌳|campo
casa|🏠 🛋️ 🛏️ 🔑|hogar
baño|🚿 🛁 🧼 🚽|ducha,aseo
limpieza|🧹 🧽 🧼 🗑️|aseo,limpiar
ropa|👕 👖 👗 🧦|vestido,moda
zapatos|👟 👞 👠 👢|zapato,calzado
belleza|💄 💅 💇 👛|maquillaje,salón
herramientas|🔨 🔧 🛠️ 🔩|ferretería,arreglar
oficina|💼 🖨️ 📎 🗂️|trabajo
computador|💻 🖱️ ⌨️ 🖥️|computadora,pc
foto|📷 🤳 🖼️ 😁|fotografía,cámara
videojuego|🎮 🕹️ 👾 🏆|juego,consola
suerte|🍀 🎰 🎲 🐞|azar
juego|🎲 ♟️ 🃏 🎯|juegos
ajedrez|♟️ 🐎 🏰 👑
números|1️⃣ 2️⃣ 3️⃣ 🧮|matemáticas
corazón|❤️ 💓 💘 💌
ojo|👁️ 👓 🔍 👀|vista,ojos
boca|👄 🦷 👅 🗣️
oído|👂 🎧 🎵 🔔|oreja,escuchar
mano|✋ 👏 🤝 ✍️|manos
diente|🦷 😁 🍬 👨‍⚕️|dientes,muela
salud|💪 🥦 🏃 🍎|ejercicio
gimnasio|🏋️ 💪 🏃 🥵|ejercicio,gym
silencio|🤫 📚 🔇 😶|callado
risa|😂 🤣 🤡 😁|reír,alegría
tristeza|😢 💔 🌧️ 🥀|triste,llorar
rabia|😡 💢 🌋 👊|enojo,ira,furia
sorpresa|😲 🎁 🎉 😮
victoria|🏆 🥇 🙌 🎉|triunfo,ganar
guerra|⚔️ 🛡️ 💣 🏹|batalla
paz|🕊️ ☮️ 🤝 🌿
justicia|⚖️ 👨‍⚖️ 📜 🏛️|juez,ley
iglesia|⛪ 🙏 🕯️ ✝️|misa,templo
pesebre|👶 🐑 🌟 🐫|nacimiento
novena|🙏 🎶 👨‍👩‍👧 🕯️|rezo,oración
regalo|🎁 🎀 🛍️ 😍|obsequio,aguinaldo
velitas|🕯️ 🌃 👨‍👩‍👧 🏮|velas,alumbrado
pólvora|🎆 🎇 🧨 💥|fuegos artificiales,juegos pirotécnicos
carnaval|🎭 🥁 🎺 🎊|comparsa
vallenato|🎶 🥁 🤠 🎹|acordeón
feria|🎡 🎠 🎢 🍭|parque de diversiones,parque
zoológico|🦁 🦒 🐼 🎟️|zoo
mercado|🛒 🍎 🥩 💵|supermercado,compras,plaza
restaurante|🍽️ 🤵 📋 🍷
hotel|🏨 🛎️ 🛏️ 🧳
banco|🏦 💳 💰 🏧
biblioteca|📚 🤫 👓 🔖|libros
museo|🏛️ 🖼️ 🏺 🗿
castillo|🏰 🐉 👑 🛡️
isla|🏝️ 🥥 🌊 🚣
nieve|❄️ ⛄ 🎿 🛷|hielo
arco iris|🌈 🌧️ ☀️ 🎨|arcoiris
tormenta|⛈️ ⚡ 🌪️ 🌊|rayo,trueno
`);

/* El director de orquesta: movimientos suaves, se pueden hacer sentados */
const movimientos = lineas(`
👏|Aplaude una vez
🙌|Sube las dos manos
🙋|Sube la mano derecha
🤚|Sube la mano izquierda
👋|Saluda con la mano
👍|Pulgares arriba
👎|Pulgares abajo
👉|Señala a la derecha
👈|Señala a la izquierda
☝️|Señala el techo
👆|Tócate la cabeza
👃|Tócate la nariz
👂|Jálate las orejas
👁️|Tápate los ojos
🤫|Dedo en la boca: shhh
🤭|Tápate la boca
💪|Muestra los músculos
🙏|Junta las manos
🤗|Abrázate
👫|Abraza al de al lado
🤝|Dale la mano al de al lado
✌️|Haz la V con los dedos
👌|Haz el círculo de OK
🤙|Haz como si llamaras
✊|Puño en alto
🖐️|Muestra los cinco dedos
🎸|Toca una guitarra
🥁|Toca un tambor
🎺|Toca una trompeta
🎹|Toca el piano
🎶|Toca el acordeón
🎻|Toca el violín
💃|Mueve los hombros bailando
🙂|Sonríe mostrando los dientes
😮|Cara de sorpresa
😉|Guiña un ojo
😗|Manda un beso
🐔|Alas de gallina
🐘|Trompa de elefante
🐰|Orejas de conejo
❤️|Corazón con las manos
🔄|Gira las manos como rueda
🍽️|Haz como si comieras
😴|Haz como si durmieras
🏊|Haz como si nadaras
🚗|Maneja un carro
`).map(l => { const [e, t] = l.split('|'); return { e, t }; });

/* Misiones secretas (familiares, sin contacto brusco) */
const misiones = lineas(`
Logra que alguien de otro equipo diga la palabra "buñuelo".
Logra que alguien de otro equipo diga la palabra "natilla".
Logra que alguien de otro equipo diga "¿en serio?".
Logra que alguien de otro equipo diga la palabra "Navidad".
Logra que alguien de otro equipo te pregunte la hora.
Logra que alguien de otro equipo diga un color.
Logra que alguien de otro equipo cante un pedazo de una canción.
Logra que alguien de otro equipo diga "no sé".
Logra que alguien de otro equipo nombre una comida.
Logra que alguien de otro equipo te dé un abrazo.
Logra que alguien de otro equipo aplauda contigo.
Logra que alguien de otro equipo diga "¡ay, no!".
Logra que alguien de otro equipo diga el nombre de un animal.
Logra que alguien de otro equipo te sirva o te pase algo de tomar.
Logra chocar los cinco con tres personas de otros equipos.
Logra que alguien de otro equipo bostece.
Logra que alguien de otro equipo te cuente una anécdota de otra Navidad.
Logra que alguien de otro equipo diga "salud".
Logra que alguien de otro equipo diga "gracias" dos veces.
Logra que alguien de otro equipo te preste su celular para mirar la hora.
Logra que alguien de otro equipo diga el nombre de una ciudad.
Logra que alguien de otro equipo se levante de su puesto por ti.
Logra que alguien de otro equipo repita una palabra que acabas de decir.
Logra que alguien de otro equipo diga "qué rico".
Logra que alguien de otro equipo te diga un piropo.
Logra que alguien de otro equipo imite un animal.
Logra que alguien de otro equipo hable de fútbol.
Logra que alguien de otro equipo diga "a ver, a ver".
Logra que alguien de otro equipo pregunte quién va ganando.
Logra que alguien de otro equipo te acompañe a la cocina.
Di "eso es muy cierto" cinco veces sin que te descubran.
Usa la palabra "espectacular" cuatro veces sin que te descubran.
Ráscate la oreja cada vez que tu equipo gane puntos (tres veces).
Llama a alguien por un nombre equivocado y que te corrija.
Cuenta un chiste y haz reír a alguien de otro equipo.
Logra que alguien de otro equipo diga "feliz".
Logra que alguien de otro equipo nombre a un cantante.
Logra que alguien de otro equipo diga una grosería suave como "caramba" o "miércoles".
Logra que alguien de otro equipo te pida que repitas lo que dijiste.
Logra que alguien de otro equipo se tome una foto contigo.
Logra que alguien de otro equipo diga "de una".
Logra que alguien de otro equipo diga la palabra "frío" o "calor".
Logra que alguien de otro equipo nombre una novela o película.
Habla como presentador de televisión un rato sin que te reclamen la misión.
Logra que alguien de otro equipo diga "mentiras" o "no le creo".
Logra que alguien de otro equipo cuente hasta tres en voz alta.
Logra que alguien de otro equipo diga el nombre de un familiar que no está.
Logra que alguien de otro equipo te explique cómo se hace una receta.
`);

module.exports = {
  cuatro: cuatro.map(l => { const [w, e, a] = l.split('|'); return { w, e: e.split(/\s+/), alias: a ? a.split(',') : [] }; }),
  movimientos,
  misiones,
};
