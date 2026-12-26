// Manifiesto del juego (lo leen el servidor LAN y el constructor).
module.exports = {
  id: 'valle-de-atarraya', name: 'Valle de Atarraya', folder: 'ValleDeAtarraya', port: 5432,
  saveFile: 'partida-red.json',
  keys: { save: 'valle-de-atarraya-save-v1', muted: 'valle-de-atarraya-muted', net: 'valle-de-atarraya-red-asiento-v1' },
  logic: ['data.js', 'rules.js'],        // lógica pura (Node + navegador)
  view: ['art.js', 'view.js'],            // solo navegador
  audio: { music: 'audio/music.mp3', sfx: ['card', 'coin', 'win', 'thunk', 'err', 'step', 'lose'], on: { drawn: 'card', tilePlaced: 'thunk', vecinoPlaced: 'step', scored: 'coin', discarded: 'err', gameOver: 'win' } },
  modes: ['hotseat','lan','mesa'], theme: 'madera-dorada', html: 'body.html', css: 'style.css',
  tabs: [['board', 'Valle'], ['players', 'Jugadores'], ['log', 'Crónica']],   // pestañas del teléfono en vertical
  description: 'Colocación de losetas y vecinos en un valle andino (2 a 5 jugadores, bots, mesa/LAN/hotseat).', netClients: 3, smokePlayers: '2,3,4,5',
};
