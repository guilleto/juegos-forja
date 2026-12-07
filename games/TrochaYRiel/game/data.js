// Trocha y Riel — contenido (datos puros). Forma documentada en CONTRACT.md.
const DATA = (() => {
  const IND = [
    { id: 'carbon', name: 'Mina de carbón', short: 'Carbón', icon: 'C', color: '#3a3a3f', sell: false },
    { id: 'metal', name: 'Fundición', short: 'Fundición', icon: 'M', color: '#8a8f99', sell: false },
    { id: 'aguardiente', name: 'Trapiche', short: 'Trapiche', icon: 'A', color: '#d98a2b', sell: false },
    { id: 'cafe', name: 'Trilladora de café', short: 'Café', icon: 'F', color: '#7a4a2a', sell: true },
    { id: 'cuero', name: 'Curtiembre', short: 'Cuero', icon: 'U', color: '#a8643a', sell: true },
    { id: 'vidrio', name: 'Vidriería', short: 'Vidrio', icon: 'V', color: '#4fb0b8', sell: true },
  ];
  // ind, lvl, n, cost, coal, iron, beer(venta), vp, inc, link, cubes, era, bulb
  const T = [
    ['carbon', 1, 1, 5, 0, 0, 0, 1, 4, 2, 2, 'rio'], ['carbon', 2, 2, 7, 0, 0, 0, 2, 7, 1, 3, 'ambas'], ['carbon', 3, 2, 8, 0, 1, 0, 3, 6, 1, 4, 'ambas'], ['carbon', 4, 2, 10, 0, 1, 0, 4, 5, 1, 5, 'ambas'],
    ['metal', 1, 1, 5, 1, 0, 0, 3, 3, 1, 4, 'rio'], ['metal', 2, 1, 7, 1, 0, 0, 5, 3, 1, 4, 'ambas'], ['metal', 3, 1, 9, 1, 0, 0, 7, 2, 1, 5, 'ambas'], ['metal', 4, 1, 12, 1, 0, 0, 9, 1, 1, 6, 'ambas'],
    ['aguardiente', 1, 2, 5, 0, 1, 0, 2, 4, 2, 1, 'rio'], ['aguardiente', 2, 2, 7, 0, 1, 0, 4, 5, 2, 1, 'ambas'], ['aguardiente', 3, 2, 9, 0, 1, 0, 6, 5, 2, 1, 'ambas'], ['aguardiente', 4, 1, 9, 0, 1, 0, 10, 5, 2, 1, 'riel'],
    ['cafe', 1, 3, 12, 0, 0, 0, 5, 5, 1, 0, 'rio'], ['cafe', 2, 2, 14, 1, 0, 1, 5, 4, 2, 0, 'ambas'], ['cafe', 3, 3, 16, 1, 0, 1, 9, 3, 1, 0, 'ambas'], ['cafe', 4, 2, 18, 1, 1, 1, 12, 2, 1, 0, 'riel'],
    ['cuero', 1, 1, 8, 1, 0, 0, 3, 5, 1, 0, 'rio'], ['cuero', 2, 2, 10, 0, 1, 1, 5, 3, 2, 0, 'ambas'], ['cuero', 3, 1, 12, 2, 0, 1, 7, 2, 1, 0, 'ambas'], ['cuero', 4, 2, 14, 1, 1, 2, 9, 1, 1, 0, 'riel'],
    ['vidrio', 1, 1, 17, 0, 1, 1, 10, 5, 1, 0, 'ambas', true], ['vidrio', 2, 1, 14, 1, 0, 1, 4, 1, 1, 0, 'ambas'], ['vidrio', 3, 1, 22, 2, 0, 2, 11, 2, 1, 0, 'ambas', true], ['vidrio', 4, 1, 24, 2, 1, 2, 13, 1, 1, 0, 'riel'],
  ].map(([ind, lvl, n, cost, coal, iron, beer, vp, inc, link, cubes, era, bulb]) => Object.assign({ ind, lvl, n, cost, coal, iron, beer, vp, inc, link, cubes, era }, bulb ? { bulb: true } : {}));
  const K = { C: 'carbon', M: 'metal', A: 'aguardiente', F: 'cafe', U: 'cuero', V: 'vidrio' };
  const town = (id, name, pos, sl) => ({ id, name, pos, slots: sl.split(';').map(s => s.trim().split('+').map(c => K[c])) });   // "C;A;F+U"
  const towns = [
    town('alisal', 'Alisal', [2, 2], 'F;U'), town('cuchilla', 'La Cuchilla', [2, 5], 'C;A;F+U'), town('piedra', 'Piedra Lisa', [4, 2], 'C;V'),
    town('quebrada', 'Quebrada Honda', [4, 5], 'M;C;U'), town('guaduales', 'Los Guaduales', [6, 3], 'A;F'), town('sanisidro', 'San Isidro del Monte', [7, 5], 'U+V;A'),
    town('mirador', 'El Mirador', [5, 7], 'C;M+V;F+U'), town('tres', 'Tres Puentes', [8, 2], 'M;V;F'), town('pozo', 'Pozo Azul', [3, 8], 'C;A+M'),
    town('rincon', 'Rincón del Fraile', [1, 7], 'C;U'), town('chorrera', 'La Chorrera', [9, 4], 'V;F;A'), town('palmarejo', 'Palmarejo', [10, 6], 'C;U+F'),
    town('horcones', 'Los Horcones', [10, 8], 'M;C;A'), town('canaduzal', 'El Cañaduzal', [8, 8], 'F+V;U'),
  ];
  const mercados = [
    { id: 'gaviota', name: 'Puerto Gaviota', pos: [0, 4], bonus: { type: 'money', v: 5 } },
    { id: 'cruce', name: 'Cruce Grande', pos: [5, 0], bonus: { type: 'vp', v: 4 } },
    { id: 'paso', name: 'Paso Seco', pos: [11, 2], bonus: { type: 'vp', v: 3 } },
    { id: 'cumbre', name: 'Cumbre Fría', pos: [12, 6], bonus: { type: 'income', v: 2 } },
    { id: 'valle', name: 'Valle Ancho', pos: [3, 9], bonus: { type: 'develop', v: 1 } },
  ];
  const farms = [
    { id: 'trapviejo', name: 'Trapiche Viejo', pos: [1, 5], slots: [['aguardiente']] },
    { id: 'trapalto', name: 'Trapiche Alto', pos: [10, 7], slots: [['aguardiente']] },
  ];
  const E = 'gaviota-alisal gaviota-cuchilla alisal-cuchilla alisal-piedra cuchilla-trapviejo cuchilla-quebrada piedra-cruce piedra-guaduales quebrada-guaduales quebrada-mirador guaduales-sanisidro:riel guaduales-cruce cruce-tres sanisidro-tres sanisidro-mirador mirador-valle mirador-pozo pozo-valle:rio pozo-rincon tres-paso tres-chorrera sanisidro-chorrera:riel chorrera-paso chorrera-palmarejo palmarejo-cumbre palmarejo-horcones horcones-cumbre horcones-canaduzal canaduzal-cumbre rincon-valle rincon-horcones:riel'.split(' ');
  const edges = E.map(s => { const [ab, t] = s.split(':'); const [a, b] = ab.split('-'); const e = { a, b, type: t || 'ambos' }; if (ab === 'palmarejo-horcones') e.viaFarm = 'trapalto'; return e; });
  const mseats = [['valle', 2], ['valle', 3], ['cumbre', 2], ['cumbre', 4], ['cruce', 2], ['paso', 3], ['paso', 4], ['gaviota', 4], ['gaviota', 4]].map(([m, min]) => ({ m, min }));
  const mtiles = [[['cafe', 'cuero'], 2], [['cuero', 'vidrio'], 2], [['cafe', 'vidrio'], 2], [['cafe', 'cuero', 'vidrio'], 3], [['cafe'], 3], [['vidrio'], 4], [['cuero'], 4], [[], 4], [[], 4]].map(([goods, min], i) => ({ id: 'mt' + i, goods, min }));
  // cartas: ubicación por pueblo e industria por tipo, con jugadores mínimos (acumulado: 40 / 54 / 64)
  const cards = []; const add = (type, key, min, n) => { for (let i = 0; i < n; i++) cards.push(type === 'loc' ? { id: 'L-' + key + '-' + min, type, town: key, min } : { id: 'I-' + key + '-' + min + '-' + i, type, ind: key, min }); };
  towns.forEach(t => add('loc', t.id, 2, 1));
  [['cafe', 5], ['cuero', 5], ['vidrio', 3], ['carbon', 5], ['metal', 3], ['aguardiente', 5]].forEach(([k, n]) => add('ind', k, 2, n));
  ['alisal', 'cuchilla', 'guaduales', 'mirador', 'pozo', 'horcones'].forEach(k => add('loc', k, 3, 1));
  [['cafe', 2], ['cuero', 2], ['vidrio', 1], ['carbon', 1], ['metal', 1], ['aguardiente', 1]].forEach(([k, n]) => add('ind', k, 3, n));
  ['tres', 'chorrera', 'canaduzal', 'palmarejo'].forEach(k => add('loc', k, 4, 1));
  ['cafe', 'cuero', 'vidrio', 'carbon', 'metal', 'aguardiente'].forEach(k => add('ind', k, 4, 1));
  return {
    title: 'Trocha y Riel',
    eras: [{ id: 'rio', name: 'Era de los Champanes', years: '1850–1890' }, { id: 'riel', name: 'Era del Tren', years: '1890–1930' }],
    rounds: { 2: 10, 3: 9, 4: 8 }, startMoney: 17, handSize: 8,
    industries: IND, tiles: T, towns, mercados, farms, mseats, mtiles, edges, cards, wild: { loc: 4, ind: 4 },
    market: { carbon: { prices: [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7], start: 13, empty: 8 }, metal: { prices: [1, 1, 2, 2, 3, 3, 4, 4, 5, 5], start: 8, empty: 6 } },
    income: { max: 99, start: 10, loanLevels: 3, minLevel: -10 },
    characters: [
      { id: 'ceiba', name: 'Casa Ceiba', color: '#b8452e', title: 'Cafeteros de la sierra', motto: 'Lo que se siembra, se cosecha.', origin: 'Altos de Palmarejo' },
      { id: 'cabuya', name: 'Casa Cabuya', color: '#2f6bb5', title: 'Cordeleros del río', motto: 'Lo que ata, sostiene.', origin: 'Vega del Aldaba' },
      { id: 'guadua', name: 'Casa Guadua', color: '#2f8f5b', title: 'Constructores de bambú', motto: 'Flexible, pero no se rompe.', origin: 'Los Guaduales' },
      { id: 'tagua', name: 'Casa Tagua', color: '#d89a1e', title: 'Talladores de marfil vegetal', motto: 'De la semilla, el oficio.', origin: 'Cañaduzal' },
    ],
    guia: [
      ['Objetivo', 'Tener más puntos de victoria (PV) al cerrar la Era del Tren. Los PV salen de tus fichas volteadas y de tus enlaces (por las fichas volteadas en sus extremos).'],
      ['Tu turno', '2 acciones (1 en la primera ronda). Cada acción cuesta 1 carta: Construir (carta de ubicación o de industria), Red (enlace: río $3, vía férrea $5 + 1 carbón; o 2 vías férreas por $15 con aguardiente), Desarrollar (quita fichas bajas y gasta hierro), Vender (voltea café, cuero o vidrio con aguardiente y conexión a un mercado), Préstamo ($30, bajan tus ingresos 3 niveles), Explorar (3 cartas por 2 comodines).'],
      ['Recursos', 'El carbón sale de la mina conectada más cercana (o del mercado de carbón si estás conectado a un mercado de frontera). El hierro, de cualquier fundición o del mercado. El aguardiente, de tus trapiches, de un trapiche ajeno conectado, o del barril junto al mercado al que vendes.'],
      ['Voltear', 'Minas, fundiciones y trapiches se voltean al gastar su último recurso; café, cuero y vidrio, al venderse. Voltear sube tus ingresos y da PV al final de la era.'],
      ['Fin de ronda', 'Juega primero quien menos gastó. Cobras tus ingresos (si son negativos, pagas).'],
      ['Fin de era', 'Se puntúan enlaces y fichas volteadas. Tras la Era de los Champanes se retiran los enlaces y las fichas de nivel 1 del tablero (las de tu reserva siguen). Gana quien más PV tenga al cerrar la Era del Tren (desempate: ingresos, luego dinero).'],
    ],
  };
})();
