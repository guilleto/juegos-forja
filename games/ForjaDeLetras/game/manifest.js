// Manifiesto del juego (lo leen el servidor LAN y el constructor).
module.exports = {
  id: 'forja-letras', name: 'Forja de Letras', folder: 'ForjaDeLetras', port: 5431,
  saveFile: 'partida-red.json',
  keys: { save: 'forja-letras-save-v1', muted: 'forja-letras-muted', net: 'forja-letras-red-asiento-v1' },
  logic: ['data.js', 'dict.js', 'rules.js'],
  view: ['themes.js', 'view.js'],
  modes: ['hotseat', 'lan', 'mesa'], theme: 'madera-dorada', html: 'body.html', css: 'style.css',
  tabs: [['board', 'Tablero'], ['players', 'Jugadores'], ['log', 'Crónica']],
  netClients: 3, smokePlayers: '2,4',
  description: 'Juego de palabras cruzadas en español, 2 a 4 jugadores (hot-seat, LAN, mesa compartida y bots). Diccionario incluido, sin internet.',
};
