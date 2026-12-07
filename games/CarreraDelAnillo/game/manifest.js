// Manifiesto del juego (lo leen el servidor LAN y el constructor).
module.exports = {
  id: 'carrera', name: 'Carrera del Anillo', folder: 'CarreraDelAnillo', port: 5430,
  saveFile: 'partida-red.json',
  keys: { save: 'carrera-save-v1', muted: 'carrera-muted', net: 'carrera-red-asiento-v1' },
  logic: ['data.js', 'rules.js'],        // lógica pura (Node + navegador)
  view: ['view.js'],                      // solo navegador
  modes: ['hotseat','lan','mesa'], theme: 'madera-dorada', html: 'body.html', css: 'style.css',
  tabs: [['board', 'Mapa'], ['players', 'Jugadores'], ['log', 'Crónica']],   // pestañas del teléfono en vertical
  description: 'Ejemplo mínimo del Motor Forja: carrera de dados sobre un anillo con tienda, 2 a 4 jugadores (hot-seat o LAN).',
};
