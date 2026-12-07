// Manifiesto del juego (lo leen el servidor LAN y el constructor).
module.exports = {
  id: 'trocha-y-riel', name: 'Trocha y Riel', folder: 'TrochaYRiel', port: 5460,
  saveFile: 'partida-red.json',
  keys: { save: 'trocha-y-riel-save-v1', muted: 'trocha-y-riel-muted', net: 'trocha-y-riel-red-asiento-v1' },
  logic: ['data.js', 'rules.js'],        // lógica pura (Node + navegador)
  view: ['view.js'],                      // solo navegador
  audio: { music: 'audio/music.mp3', sfx: ['dice', 'card', 'coin', 'win', 'thunk', 'err', 'step', 'lose', 'build', 'bell', 'whistle'], on: { built: 'build', linked: 'build', develop: 'build', sold: 'coin', loan: 'coin', income: 'coin', market: 'coin', scored: 'bell', eraEnd: 'whistle', scout: 'card', flipped: 'card' } },
  modes: ['mesa','lan','hotseat'], theme: 'madera-dorada', html: 'body.html', css: 'style.css',
  tabs: [['board', 'Mapa'], ['players', 'Jugadores'], ['log', 'Crónica']],   // pestañas del teléfono en vertical
  description: 'Economía y redes en los Andes (1850-1930): dos eras (río y riel), industrias con niveles, mercados de carbón y metal, ventas con aguardiente, préstamos y puntos al cierre de cada era.',
};
