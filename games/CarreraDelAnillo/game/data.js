// Contenido del juego (datos puros, sin lógica). Los validadores de tools/validate.js lo revisan.
const DATA = {
  laps: 2,
  startCoins: 3,
  // anillo de 16 espacios: tipo + nombre
  board: [
    ['start', 'Salida'], ['coin', 'Mina'], ['plain', 'Prado'], ['trap', 'Foso'], ['shop', 'Tienda'], ['coin', 'Cofre'], ['plain', 'Sendero'], ['trap', 'Arenas'],
    ['coin', 'Bolsa'], ['shop', 'Bazar'], ['plain', 'Puente'], ['trap', 'Grieta'], ['coin', 'Tesoro'], ['plain', 'Mirador'], ['shop', 'Mercader'], ['plain', 'Recta final'],
  ].map(([type, name], i) => ({ id: 's' + i, type, name })),
  shop: [
    { id: 'botas', name: 'Botas veloces', cost: 3, text: '+1 a cada avance.' },
    { id: 'dado', name: 'Dado extra', cost: 5, text: 'Tiras 2 dados y avanzas con el mayor.' },
    { id: 'escudo', name: 'Escudo', cost: 2, text: 'Ignora la próxima trampa (un uso).' },
  ],
  // "personajes" de la sala = colores de ficha (los elige cada jugador en la sala LAN)
  characters: [
    { id: 'rojo', name: 'Rojo', color: '#d64545' }, { id: 'azul', name: 'Azul', color: '#3a6fd8' },
    { id: 'verde', name: 'Verde', color: '#3fae5a' }, { id: 'dorado', name: 'Dorado', color: '#e0b13e' },
  ],
};
