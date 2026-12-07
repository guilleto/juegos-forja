// Manifiesto del juego (lo leen el servidor LAN y el constructor).
module.exports = {
  id: 'cordillera-de-vapor', name: 'Cordillera de Vapor', folder: 'CordilleraDeVapor', port: 5470,
  saveFile: 'partida-red.json',
  keys: { save: 'cordillera-de-vapor-save-v1', muted: 'cordillera-de-vapor-muted', net: 'cordillera-de-vapor-red-asiento-v1' },
  logic: ['data.js', 'rules.js'],        // lógica pura (Node + navegador)
  view: ['help.js', 'models.js', 'view.js'],                      // solo navegador
  audio: { music: 'audio/music.mp3', sfx: ['dice', 'card', 'coin', 'win', 'thunk', 'err', 'step', 'lose', 'fight', 'steam', 'conquer'], on: { combat: 'fight', encounter: 'steam', scored: 'coin', star: 'conquer' } },
  modes: ['mesa', 'lan', 'hotseat'], theme: 'madera-dorada', html: 'body.html', css: 'style.css',
  tabs: [['board', 'Mapa'], ['players', 'Jugadores'], ['log', 'Crónica']],   // pestañas del teléfono en vertical
  description: 'Selección de acciones, territorio y combate con fuerza oculta en un valle andino de vapor (2–5 jugadores).', netClients: 3, smokePlayers: '2,3,5',
};
