// Manifiesto de Isla de Colonos (lo leen el servidor LAN y el constructor).
module.exports = {
  id: 'colonos', name: 'Isla de Colonos', folder: 'CatanLocal', port: 5317,
  saveFile: 'partida-red.json',
  keys: { save: 'colonos-save-v2', muted: 'colonos-muted', net: 'colonos-red-asiento-v1' },
  logic: ['data.js', 'rules.js', 'rules_ck.js', 'rules_war.js'],
  view: ['models.js', 'view_scene.js', 'view_hud.js', 'view_ck.js', 'view_war.js', 'view.js'],
  audio: { music: 'audio/music.mp3', sfx: ['dice', 'card', 'coin', 'win', 'thunk', 'err', 'step', 'lose', 'build', 'hurt'], on: { build: 'build', robber: 'hurt', steal: 'card', trade: 'coin', tradeEnd: 'coin', produce: 'card', devbuy: 'card', discard: 'err' } },
  modes: ['hotseat', 'lan', 'mesa'], theme: 'madera-dorada', html: 'body.html', css: 'style.css', readme: 'README.md',
  tabs: [['board', 'Tablero'], ['mine', 'Mi mano'], ['players', 'Jugadores'], ['log', 'Registro']],
  netClients: 6, smokePlayers: '3,6',
  description: 'Isla de Colonos: juego de mesa de comercio y construcción en una isla de hexágonos, para 3 a 6 jugadores (mismo equipo, red LAN o mesa compartida con móviles).',
};
