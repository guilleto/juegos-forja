// Manifiesto del juego (lo leen el servidor LAN y el constructor).
module.exports = {
  id: 'puertos-de-sotavento', name: 'Puertos de Sotavento', folder: 'PuertosDeSotavento', port: 5480,
  saveFile: 'partida-red.json',
  keys: { save: 'puertos-de-sotavento-save-v1', muted: 'puertos-de-sotavento-muted', net: 'puertos-de-sotavento-red-asiento-v1' },
  logic: ['data.js', 'rules.js'],        // lógica pura (Node + navegador)
  view: ['view.js'],                      // solo navegador
  audio: { music: 'audio/music.mp3', sfx: ['dice', 'card', 'coin', 'win', 'thunk', 'err', 'step', 'lose', 'build', 'cannon', 'hurt', 'conquer', 'bell'], on: { built: 'build', destroyed: 'cannon', killed: 'hurt', stolen: 'err', swapped: 'card', crown: 'conquer', roleCalled: 'bell', rolePicked: 'card', graveyard: 'card' } },
  modes: ['hotseat','lan','mesa'], theme: 'madera-dorada', html: 'body.html', css: 'style.css',
  tabs: [['board', 'Bahía'], ['mine', 'Mi mano'], ['players', 'Jugadores'], ['log', 'Crónica']],   // pestañas del teléfono en vertical
  description: 'Selección secreta de oficios y construcción de puertos en el Caribe de 1690 (2 a 7 jugadores, bots, mesa/LAN/hotseat).', netClients: 4, smokePlayers: '2,3,4,5,7',
};
