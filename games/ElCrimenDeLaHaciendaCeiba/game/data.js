// Contenido de El Crimen de la Hacienda Ceiba (datos puros). Forma documentada en CONTRACT.md.
const DATA = (() => {
  const who = [
    { id: 'casilda', name: 'Doña Casilda Ferro', role: 'la viuda', color: '#a31d3c', start: [1, 6] },
    { id: 'ramiro', name: 'Capitán Ramiro Duque', role: 'militar retirado', color: '#2f6bb5', start: [22, 6] },
    { id: 'teofilo', name: 'Dr. Teófilo Barragán', role: 'médico del pueblo', color: '#2f8f5b', start: [22, 18] },
    { id: 'violeta', name: 'Srta. Violeta Ospina', role: 'institutriz', color: '#8a4fb5', start: [1, 18] },
    { id: 'eulogio', name: 'Don Eulogio Cárdenas', role: 'administrador', color: '#d89a1e', start: [6, 1] },
    { id: 'leonie', name: 'Madame Léonie Valcourt', role: 'modista francesa', color: '#d9d9d9', start: [17, 22] },
  ];
  const weapons = [
    { id: 'machete', name: 'Machete de caña' }, { id: 'lazo', name: 'Lazo de enlazar' }, { id: 'farol', name: 'Farol de bronce' },
    { id: 'barbasco', name: 'Veneno de barbasco' }, { id: 'trabuco', name: 'Trabuco de caza' }, { id: 'hacha', name: 'Hacha de leña' },
  ];
  // Rejilla 3x3 de salas (6x6) separadas por pasillos de 1 casilla; x0,y0 = esquina de la sala; doors = casilla de pasillo junto a la sala
  // slot = [columna, fila] de la rejilla; doors relativas a la esquina de la sala (x0,y0): pasillo pegado a la sala
  const rooms = [
    { id: 'zaguan', name: 'Zaguán', slot: [0, 0], rel: [[2, 6], [6, 2], [-1, 1], [3, -1]], secret: 'fogon' },
    { id: 'capilla', name: 'Capilla', slot: [1, 0], rel: [[3, 6], [-1, 3]], secret: 'caballeriza' },
    { id: 'beneficiadero', name: 'Beneficiadero', slot: [2, 0], rel: [[2, 6], [-1, 1], [5, 6]], secret: null },
    { id: 'archivo', name: 'Archivo', slot: [0, 1], rel: [[1, -1], [6, 3], [2, 6]], secret: null },
    { id: 'galeria', name: 'Galería de Retratos', slot: [1, 1], rel: [[1, -1], [-1, 1], [6, 4], [4, 6]], secret: null },
    { id: 'fogon', name: 'Fogón', slot: [2, 1], rel: [[4, -1], [-1, 2], [3, 6]], secret: 'zaguan' },
    { id: 'caballeriza', name: 'Caballeriza', slot: [0, 2], rel: [[3, -1], [6, 3]], secret: 'capilla' },
    { id: 'despacho', name: 'Despacho del Patrón', slot: [1, 2], rel: [[2, -1], [-1, 1], [6, 4]], secret: null },
    { id: 'ponche', name: 'Sala del Ponche', slot: [2, 2], rel: [[1, -1], [-1, 2]], secret: null },
  ].map((r, i) => { const x0 = 2 + 7 * r.slot[0], y0 = 2 + 7 * r.slot[1]; return { id: r.id, name: r.name, x0, y0, doors: r.rel.map(([a, b]) => [x0 + a, y0 + b]), secret: r.secret, n: i + 1, pos: [x0 + 3, y0 + 3] }; });
  // mapa 24x24: '#' muro/exterior, '.' pasillo, letra a–i = interior de sala, dígito 1–9 = puerta (pasillo junto a la sala n)
  const g = Array.from({ length: 24 }, () => Array(24).fill('#'));
  for (let k = 1; k <= 22; k++) [1, 8, 15, 22].forEach(l => { g[l][k] = '.'; g[k][l] = '.'; });
  rooms.forEach(r => { for (let y = r.y0; y < r.y0 + 6; y++) for (let x = r.x0; x < r.x0 + 6; x++) g[y][x] = String.fromCharCode(96 + r.n); r.doors.forEach(([x, y]) => { g[y][x] = String(r.n); }); });
  const map = g.map(row => row.join(''));
  const cards = who.map(c => c.id).concat(weapons.map(c => c.id), rooms.map(c => c.id));
  return {
    title: 'El Crimen de la Hacienda Ceiba', dice: 2, who, weapons, rooms, map, cards,
    // colores de la sala LAN = sospechosos
    characters: who.map(c => ({ id: c.id, name: c.name, color: c.color })),
    // libreta de deducción (modo mesa): una marca por categoría×jugador
    notepad: { title: 'Libreta del detective', cols: 'players', marks: ['', '✓', '✗', '?'], categories: [
      { name: 'Sospechosos', items: who.map(c => c.name) }, { name: 'Armas', items: weapons.map(c => c.name) }, { name: 'Salas', items: rooms.map(c => c.name) }] },
    // guía "Cómo jugar" (cajón de Ayuda y pestaña Ayuda del mando)
    help: [
      ['Objetivo', 'Descubre quién mató a Don Aurelio, con qué y en qué sala. Esas tres cartas están en el sobre del caso.'],
      ['Tu turno', 'Tira dos dados y camina (sin diagonales; los peones bloquean los pasillos y entrar a una sala termina el movimiento). Si ya estás en una sala puedes quedarte, o usar un pasaje secreto en lugar de tirar. En una sala puedes sugerir un sospechoso y un arma: ambos viajan a esa sala.'],
      ['Refutar', 'Desde tu izquierda, el primero que tenga una de las tres cartas (sospechoso, arma o sala) te muestra una en secreto; si tiene varias, elige cuál. Los demás solo saben quién mostró, no qué.'],
      ['Libreta', 'Anota lo que descartas. Si nadie te muestra una carta que sugeriste y tú tampoco la tienes, nadie la tiene: puede estar en el sobre.'],
      ['Acusar', 'Una vez por partida, en tu turno (antes o después de moverte) y solo estando dentro de una sala, nombra sospechoso y arma: la sala acusada es en la que estás. Si aciertas ganas; si fallas quedas fuera, pero sigues mostrando cartas. Si todos los demás caen, ganas por descarte.'],
    ],
  };
})();
