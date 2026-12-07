// Manifiesto del juego (lo leen el servidor LAN y el constructor).
module.exports = {
  id: 'delta-de-juncos', name: 'Delta de Juncos', folder: 'DeltaDeJuncos', port: 5490,
  saveFile: 'partida-red.json',
  keys: { save: 'delta-de-juncos-save-v1', muted: 'delta-de-juncos-muted', net: 'delta-de-juncos-red-asiento-v1' },
  logic: ['data.js', 'rules_core.js', 'rules_actions.js', 'fac_gremio.js', 'fac_garzas.js', 'fac_coro.js', 'fac_peregrino.js', 'rules.js'],        // lógica pura (Node + navegador)
  view: ['view_assets.js', 'view_art.js', 'view_scene.js', 'view_2d.js', 'view_ui.js', 'view.js'],                      // solo navegador
  audio: { music: 'audio/music.mp3', sfx: ['dice', 'card', 'coin', 'win', 'thunk', 'err', 'step', 'lose', 'build', 'fight', 'hurt', 'boom'], on: { moved: 'step', built: 'build', crafted: 'build', battleStart: 'fight', removed: 'hurt', scored: 'coin', tumult: 'boom', ambush: 'hurt' } },
  modes: ['hotseat','lan','mesa'], theme: 'cuento-otonal', html: 'body.html', css: 'style.css',
  tabs: [['board', 'Delta'], ['sheet', 'Mi hoja'], ['players', 'Jugadores'], ['log', 'Crónica']],   // pestañas del teléfono en vertical
  description: 'Delta de Juncos (juego nuevo del Motor Forja).',
};
