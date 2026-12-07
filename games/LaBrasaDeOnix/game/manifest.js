// Manifiesto del juego (lo leen el servidor LAN y el constructor).
module.exports = {
  id: 'brasa-de-onix', name: 'La Brasa de Ónix', folder: 'LaBrasaDeOnix', port: 5530,
  saveFile: 'partida-red.json',
  keys: { save: 'brasa-de-onix-save-v1', muted: 'brasa-de-onix-muted', net: 'brasa-de-onix-red-asiento-v1' },
  logic: ['map.js', 'data.js', 'rules.js'],        // lógica pura (Node + navegador)
  view: ['board3d.js', 'view.js'],                      // solo navegador
  audio: { music: 'audio/music.mp3', sfx: ['dice', 'card', 'step', 'roar', 'award', 'spell', 'fanfare', 'lose', 'err', 'thunk', 'whoosh', 'win'] },
  modes: ['hotseat','lan','mesa'], theme: 'madera-dorada', html: 'body.html', css: 'style.css',
  tabs: [['board', 'Mapa'], ['players', 'Grupo'], ['log', 'Crónica']],   // pestañas del teléfono en vertical
  description: 'Cooperativo muy retador: llevad la Brasa de Ónix hasta la Forja Primera antes de que se apague la Esperanza.',
};
