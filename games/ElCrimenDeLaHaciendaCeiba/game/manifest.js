// Manifiesto del juego (lo leen el servidor LAN y el constructor).
module.exports = {
  id: 'hacienda-ceiba', name: 'El Crimen de la Hacienda Ceiba', folder: 'ElCrimenDeLaHaciendaCeiba', port: 5450,
  saveFile: 'partida-red.json',
  keys: { save: 'hacienda-ceiba-save-v1', muted: 'hacienda-ceiba-muted', net: 'hacienda-ceiba-red-asiento-v1' },
  logic: ['data.js', 'rules.js'],        // lógica pura (Node + navegador)
  view: ['view.js'],                      // solo navegador
  audio: { music: 'audio/music.mp3', sfx: ['dice', 'card', 'coin', 'win', 'thunk', 'err', 'step', 'open', 'conquer', 'hurt'], on: { moved: 'step', suggestion: 'open', shown: 'card', refuted: 'err', accusation: 'conquer', eliminated: 'hurt' } },
  modes: ['mesa','lan','hotseat'], theme: 'madera-dorada', html: 'body.html', css: 'style.css',
  tabs: [['board', 'Mapa'], ['mine', 'Mis cartas'], ['players', 'Jugadores'], ['log', 'Crónica']],   // pestañas del teléfono en vertical
  description: 'Misterio de deducción en una hacienda cafetera (1932): sospechosos, armas y salas, con cartas privadas en el móvil.', netClients: 4, smokePlayers: '3,4,6',
};
