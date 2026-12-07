// Manifiesto del juego (lo leen el servidor LAN y el constructor).
module.exports = {
  id: 'archipielago', name: 'Archipiélago de los Dioses', folder: 'ArchipielagoDeLosDioses', port: 5440,
  saveFile: 'partida-red.json',
  keys: { save: 'archipielago-save-v1', muted: 'archipielago-muted', net: 'archipielago-red-asiento-v1' },
  logic: ['data.js', 'rules.js'],        // lógica pura (Node + navegador)
  view: ['view_scene.js','view_hud.js','view.js'],                    // solo navegador
  audio: { music: 'audio/music.mp3', sfx: ['dice', 'card', 'coin', 'win', 'thunk', 'err', 'step', 'lose', 'build', 'fight', 'hurt', 'bell', 'boom', 'splash', 'conquer'], on: { bidPlaced: 'coin', built: 'build', battleOpen: 'fight', battleRound: 'hurt', cycleStart: 'bell' } },
  modes: ['hotseat','lan','mesa'], theme: 'marmol-egeo', html: 'body.html', css: 'style.css',
  tabs: [['board', 'Mapa'], ['mine', 'Mi panel'], ['players', 'Jugadores'], ['log', 'Crónica']],   // pestañas del teléfono en vertical
  netClients: 5, smokePlayers: '2,3,4,5',
  description: 'Archipiélago de los Dioses Subasta de ofrendas a cinco dioses, islas, flotas y Metrópolis. Oro privado.',
};
