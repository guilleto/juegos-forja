// Contenido de Isla de Colonos (datos puros, sin lógica). Validado por tests/validate_data.js.
const DATA = {
  RES: ['madera', 'ladrillo', 'lana', 'trigo', 'mineral'],
  TERR_RES: { bosque: 'madera', colinas: 'ladrillo', pasto: 'lana', campos: 'trigo', montana: 'mineral', desierto: null },
  TERR_LABEL: { bosque: 'Bosque', colinas: 'Colinas', pasto: 'Pastizal', campos: 'Campos', montana: 'Montañas', desierto: 'Desierto' },
  COST: {
    camino: { madera: 1, ladrillo: 1 },
    poblado: { madera: 1, ladrillo: 1, lana: 1, trigo: 1 },
    ciudad: { trigo: 2, mineral: 3 },
    carta: { lana: 1, trigo: 1, mineral: 1 },
  },
  LIMITS: { roads: 15, settle: 5, city: 4, bankCards: 19, winVP: 10 },
  TERR_COUNT: { bosque: 4, pasto: 4, campos: 4, colinas: 3, montana: 3, desierto: 1 },
  TOKENS: [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12],
  DECK: { knight: 14, vp: 5, road: 2, plenty: 2, monopoly: 2 },
  HARBORS: ['any', 'any', 'any', 'any', 'madera', 'ladrillo', 'lana', 'trigo', 'mineral'],
  /* Ampliación para 5 y 6 jugadores (se activa sola al haber 5 o más): isla de 30 casillas en filas 3-4-5-6-5-4-3, más fichas,
     puertos, cartas y banco. Tras cada turno hay una «fase especial de construcción» para los demás. */
  BIG: {
    TERR_COUNT: { bosque: 6, pasto: 6, campos: 6, colinas: 5, montana: 5, desierto: 2 },
    TOKENS: [2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 8, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 11, 12, 12],
    HARBORS: ['any', 'any', 'any', 'any', 'any', 'madera', 'ladrillo', 'lana', 'lana', 'trigo', 'mineral'],
    DECK: { knight: 20, vp: 5, road: 3, plenty: 3, monopoly: 3 },
    BANK: 24, COM_BANK: 18,
  },
  DEV_INFO: {
    knight: { n: 'Caballero', d: 'Mueve el ladrón y roba una carta a un rival.' },
    vp: { n: 'Punto de victoria', d: 'Vale 1 punto. Permanece oculta hasta ganar.' },
    road: { n: 'Construcción de carreteras', d: 'Coloca 2 caminos gratis.' },
    plenty: { n: 'Año de abundancia', d: 'Toma 2 recursos cualesquiera del banco (1 si solo queda 1 carta).' },
    monopoly: { n: 'Monopolio', d: 'Nombra un recurso: todos tus rivales te dan el que tengan.' },
  },
  /* Expansión opcional «Conquista» (propia): combate entre jugadores. Diseño y balance en DISENO_CONQUISTA.md */
  WAR: {
    UNITS: {
      raider: { n: 'Saqueador', cost: { lana: 1, madera: 1 }, str: 2, max: 2, d: 'Roba 1 carta de los terrenos que tocan un edificio rival. Se retira tras 2 saqueos.' },
      guard: { n: 'Guardia', cost: { madera: 1, mineral: 1 }, max: 3, d: '+2 de defensa al edificio donde se queda.' },
      army: { n: 'Ejército', cost: { lana: 1, trigo: 1, madera: 1, mineral: 2 }, str: 3, max: 2, d: 'Baja ciudades; destruye o conquista poblados.' },
      wall: { n: 'Muralla', cost: { ladrillo: 2 }, max: 3, d: '+1 de defensa permanente.' },
    },
    ARMY2: 5, GUARD_DEF: 2, RANGE: 3, PEACE_ROUNDS: 4, LORD_VP: 2, LORD_WINS: 3, WIN_VP: 10, WEAK_GAP: 2, MIN_BUILDINGS: 2, QUOTA: 2, RAID_REST: 1, RAID_USES: 2, LOOT: 2, HEAL: { trigo: 1 },
  },
  /* Expansión opcional «Bárbaros y Caballeros" (contenido original; mecánica inspirada en la expansión de ciudades y caballeros) */
  CK: {
    COM: ['papel', 'paño', 'moneda'], COM_LABEL: { papel: 'Papel', paño: 'Paño', moneda: 'Moneda' },
    TERR_COM: { bosque: 'papel', pasto: 'paño', montana: 'moneda' },
    TRACKS: { ciencia: { n: 'Ciencia', com: 'papel', color: '#4fae5a' }, comercio: { n: 'Comercio', com: 'paño', color: '#e3b73c' }, politica: { n: 'Política', com: 'moneda', color: '#3a6fd8' } },
    MAX_LVL: 5, METRO_LVL: 4, WIN_VP: 13, BARB_STEPS: 7, COM_BANK: 12, HAND_PROG: 4, KNIGHTS_PER_LVL: 2,
    KNIGHT: { cost: { lana: 1, mineral: 1 }, activate: { trigo: 1 } },
    KNIGHT_NAME: ['', 'Escudero', 'Caballero', 'Paladín'],
    EVENT: ['ship', 'ship', 'ship', 'ciencia', 'comercio', 'politica'],   // caras del dado de eventos
    PROGRESS: [
      { id: 'ing', track: 'ciencia', fx: 'road2', n: 'Ingeniería', d: 'Coloca 2 caminos gratis.', copies: 2 },
      { id: 'cos', track: 'ciencia', fx: 'res2', n: 'Cosecha', d: 'Toma 2 recursos cualesquiera del banco.', copies: 2 },
      { id: 'inv', track: 'ciencia', fx: 'coms', n: 'Taller de inventores', d: 'Toma 2 mercancías cualesquiera del banco.', copies: 1 },
      { id: 'con', track: 'ciencia', fx: 'vp', n: 'Constitución', d: 'Vale 1 punto de victoria (se aplica al robarla).', copies: 1 },
      { id: 'aca', track: 'comercio', fx: 'mono', n: 'Acaparar', d: 'Nombra un recurso: cada rival te da hasta 2 de ese recurso.', copies: 2 },
      { id: 'mer', track: 'comercio', fx: 'coms', n: 'Mercado ambulante', d: 'Toma 2 mercancías cualesquiera del banco.', copies: 2 },
      { id: 'fer', track: 'comercio', fx: 'res2', n: 'Feria', d: 'Toma 2 recursos cualesquiera del banco.', copies: 1 },
      { id: 'sac', track: 'comercio', fx: 'steal', n: 'Saqueo', d: 'Roba 1 carta al azar a un rival.', copies: 1 },
      { id: 'rec', track: 'politica', fx: 'recruit', n: 'Reclutamiento', d: 'Coloca gratis un escudero (caballero básico).', copies: 2 },
      { id: 'asc', track: 'politica', fx: 'promote', n: 'Ascenso', d: 'Asciende gratis a uno de tus caballeros (sin pedir Política 3).', copies: 2 },
      { id: 'mov', track: 'politica', fx: 'activate', n: 'Movilización', d: 'Activa gratis todos tus caballeros.', copies: 1 },
      { id: 'esp', track: 'politica', fx: 'steal', n: 'Espionaje', d: 'Roba 1 carta al azar a un rival.', copies: 1 },
    ],
  },
  // Colores de casa (los elige cada jugador en la sala LAN; los ya tomados se bloquean)
  characters: [
    { id: 'rojo', name: 'Rojo', title: 'Casa Roja', color: '#d64545' },
    { id: 'azul', name: 'Azul', title: 'Casa Azul', color: '#3a6fd8' },
    { id: 'naranja', name: 'Naranja', title: 'Casa Naranja', color: '#e8913a' },
    { id: 'morado', name: 'Morado', title: 'Casa Morada', color: '#9a5fd6' },
    { id: 'rosa', name: 'Rosa', title: 'Casa Rosa', color: '#f06bb0' },
    { id: 'cian', name: 'Cian', title: 'Casa Cian', color: '#35e0e8' },
  ],
  /* Tablero de principiantes: disposición fija (terreno y número por hexágono, filas de arriba a abajo: 3-4-5-4-3).
     Fuente: ilustración "Starting Map for Beginners" (Ilustración A) del reglamento oficial del juego base
     (reglamento del juego base, edición 2020, publicado por el fabricante). La ilustración es una imagen: la lista se reconstruyó con la disposición
     publicada para principiantes y se comprobó que cumple los totales oficiales (4/4/4/3/3/1 terrenos y 18 fichas). */
  beginner: {
    rows: [
      [['montana', 10], ['pasto', 2], ['bosque', 9]],
      [['campos', 12], ['colinas', 6], ['pasto', 4], ['colinas', 10]],
      [['campos', 9], ['bosque', 11], ['desierto', 0], ['bosque', 3], ['montana', 8]],
      [['bosque', 8], ['montana', 3], ['campos', 4], ['pasto', 5]],
      [['colinas', 5], ['campos', 6], ['pasto', 11]],
    ],
    // 9 puertos recorriendo la costa (orden angular del tablero): 4 genéricos 3:1 y uno 2:1 por recurso, repartidos
    harbors: ['madera', 'any', 'trigo', 'any', 'mineral', 'any', 'lana', 'any', 'ladrillo'],
  },
};
