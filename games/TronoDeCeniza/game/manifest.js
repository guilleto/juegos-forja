// Manifiesto del juego (CommonJS, lo lee el servidor y el constructor).
module.exports = {
  id: 'trono', name: 'El Trono de Ceniza', folder: 'TronoDeCeniza', port: 5420,
  saveFile: 'partida-red.json',                       // compatible con las partidas guardadas de la versión anterior
  keys: { save: 'trono-ceniza-save-v1', muted: 'trono-muted', net: 'trono-red-asiento-v1' },
  logic: ['data.js', 'rules.js'],                      // lógica pura: corre en Node (servidor/pruebas) y en el navegador
  view: ['board3d.js', 'ui.js'],                       // solo navegador, después del motor de interfaz y render
  audio: { music: 'audio/music.mp3', sfx: ['dice', 'card', 'coin', 'win', 'thunk', 'err', 'step', 'lose', 'award', 'fanfare', 'heal', 'hit', 'roar', 'spell', 'whoosh', 'fight'], on: { combatOpen: 'fight', bossIntro: 'roar', sell: 'coin', market: 'coin' } },
  modes: ['hotseat','lan','mesa'], theme: 'ceniza-volcanica', html: 'body.html', css: 'style.css', readme: 'README.paquete.md',
  description: 'Juego de mesa de fantasía 3D por turnos (hot-seat o en red LAN) para 2 a 6 jugadores',
};
