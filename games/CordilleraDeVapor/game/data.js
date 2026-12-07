// Contenido de Cordillera de Vapor (datos puros, sin lógica; la forma está en CONTRACT.md y la valida tests/validate_data.js).
const DATA = (() => {
  const TERRAIN = {
    M: { id: 'M', name: 'Montaña', res: 'metal', color: '#7d7f86' }, F: { id: 'F', name: 'Granja', res: 'alimento', color: '#d8b84a' },
    T: { id: 'T', name: 'Tundra', res: 'petroleo', color: '#c9c2a8' }, B: { id: 'B', name: 'Bosque', res: 'madera', color: '#4a6b3a' },
    V: { id: 'V', name: 'Pueblo', res: 'peon', color: '#b0623a' }, L: { id: 'L', name: 'Lago', res: null, color: '#2c4a6b' },
    X: { id: 'X', name: 'Fundición Madre', res: null, color: '#8a6a52' },
  };
  const RESOURCES = [
    { id: 'madera', name: 'Madera', short: 'madera', color: '#8a5a2b', icon: '🪵' }, { id: 'alimento', name: 'Maíz', short: 'maíz', color: '#e0b020', icon: '🌽' },
    { id: 'metal', name: 'Metal', short: 'metal', color: '#9aa0aa', icon: '⚙️' }, { id: 'petroleo', name: 'Aceite de roca', short: 'aceite', color: '#2b2b2b', icon: '🛢️' },
  ];
  const ringRows = [
    '0,0:X',
    '1,0:V 1,-1:M 0,-1:F -1,0:T -1,1:L 0,1:B',
    '2,0:M 2,-1:B 2,-2:F 1,-2:T 0,-2:V -1,-1:B -2,0:T -2,1:L -2,2:F -1,2:M 0,2:T 1,1:B',
    '3,0:F 3,-1:B 3,-2:T 3,-3:M 2,-3:V 1,-3:T 0,-3:L -1,-2:M -2,-1:F -3,0:B -3,1:T -3,2:V -3,3:M -2,3:L -1,3:F 0,3:B 1,2:T 2,1:V',
  ];
  const TUNNELS = ['1,-2', '-3,1', '-1,2', '2,0'];
  const ENC = ['2,-2', '2,0', '0,2', '-2,2', '-2,0', '0,-2', '3,-2', '-3,0', '1,2', '2,1', '0,-1'];
  const hexes = [];
  ringRows.forEach((row, ring) => row.split(' ').forEach(s => { const [id, t] = s.split(':'); const [q, r] = id.split(',').map(Number); hexes.push({ id, q, r, t, ring, tunnel: TUNNELS.includes(id), enc: ENC.includes(id) }); }));
  const rivers = ['1,0|2,-1', '1,-1|2,-2', '1,-1|1,-2', '0,-1|0,-2', '0,-1|-1,-1', '-1,0|-1,-1', '-1,0|-2,1', '-1,1|-2,2', '-1,1|-1,2', '0,1|0,2', '0,1|1,1', '1,0|1,1', '2,-3|2,-2', '3,-1|2,-1', '-2,-1|-1,-1', '-3,2|-2,2', '0,3|0,2', '2,1|1,1'];
  const bases = [
    { id: 'b1', name: 'Cumbre del Cóndor', hexes: ['3,0', '3,-1'] }, { id: 'b2', name: 'Pedrera del Basalto', hexes: ['2,-3', '1,-3'] },
    { id: 'b3', name: 'Fragua del Cobre', hexes: ['-1,-2', '-2,-1'] }, { id: 'b4', name: 'Ventisquero del Glaciar', hexes: ['-3,2', '-3,3'] },
    { id: 'b5', name: 'Pampa del Maíz', hexes: ['-1,3', '0,3'] },
  ];
  /* ---- tableros de jugador: 4 secciones; fila inferior fija [upg, dep, bui, enl]; top = permutación ---- */
  const mats = [
    { id: 'm1', n: 1, name: 'Tablero Fragua', top: ['bol', 'pro', 'mov', 'tra'], start: { coins: 4, pop: 2 }, prodType: 'coin', cost: { bol: 1, tra: 1, upg: 3, dep: 3, bui: 3, enl: 3 }, gain: { upg: 2, dep: 2, bui: 2, enl: 2 } },
    { id: 'm2', n: 2, name: 'Tablero Telar', top: ['pro', 'mov', 'tra', 'bol'], start: { coins: 5, pop: 2 }, prodType: 'pop', cost: { bol: 1, tra: 1, upg: 3, dep: 3, bui: 3, enl: 3 }, gain: { upg: 2, dep: 2, bui: 2, enl: 2 } },
    { id: 'm3', n: 3, name: 'Tablero Ancla', top: ['mov', 'tra', 'bol', 'pro'], start: { coins: 6, pop: 3 }, prodType: 'power', cost: { bol: 1, tra: 1, upg: 3, dep: 3, bui: 3, enl: 3 }, gain: { upg: 2, dep: 2, bui: 2, enl: 2 } },
    { id: 'm4', n: 4, name: 'Tablero Brújula', top: ['tra', 'bol', 'pro', 'mov'], start: { coins: 7, pop: 3 }, prodType: 'coin', cost: { bol: 1, tra: 1, upg: 2, dep: 4, bui: 3, enl: 3 }, gain: { upg: 2, dep: 2, bui: 2, enl: 2 } },
    { id: 'm5', n: 5, name: 'Tablero Cántaro', top: ['bol', 'mov', 'pro', 'tra'], start: { coins: 6, pop: 4 }, prodType: 'pop', cost: { bol: 1, tra: 1, upg: 3, dep: 3, bui: 2, enl: 4 }, gain: { upg: 2, dep: 2, bui: 2, enl: 2 } },
  ];
  const ACTIONS = {
    mov: { id: 'mov', name: 'Marchar', row: 'top', icon: '🥾' }, bol: { id: 'bol', name: 'Reforzar', row: 'top', icon: '🛡️' }, tra: { id: 'tra', name: 'Comerciar', row: 'top', icon: '🤝' }, pro: { id: 'pro', name: 'Producir', row: 'top', icon: '⛏️' },
    upg: { id: 'upg', name: 'Mejorar', row: 'bottom', icon: '🔧', pay: 'petroleo' }, dep: { id: 'dep', name: 'Despertar gigante', row: 'bottom', icon: '🤖', pay: 'metal' },
    bui: { id: 'bui', name: 'Edificar', row: 'bottom', icon: '🏛️', pay: 'madera' }, enl: { id: 'enl', name: 'Reclutar aliado', row: 'bottom', icon: '🎖️', pay: 'alimento' },
  };
  const BOTTOM = ['upg', 'dep', 'bui', 'enl'];
  const ALLY_BONUS = { upg: { power: 1 }, dep: { coin: 1 }, bui: { pop: 1 }, enl: { cards: 1 } };
  const ONETIME = [{ id: 'power', name: '+2 fuerza', gain: { power: 2 } }, { id: 'coin', name: '+2 monedas', gain: { coin: 2 } }, { id: 'pop', name: '+2 fama', gain: { pop: 2 } }, { id: 'cards', name: '+2 estratagemas', gain: { cards: 2 } }];
  const GREENS = [['mov', 'Marchar +1 unidad'], ['bol', 'Reforzar +1 fuerza / +1 estratagema'], ['pro', 'Producir +1 territorio'], ['tra', 'Comerciar +1 recurso'], ['cb1', '+1 moneda en Mejorar y Despertar'], ['cb2', '+1 moneda en Edificar y Reclutar']];
  const REDS = [['bol', 'Reforzar cuesta 1 menos'], ['tra', 'Comerciar cuesta 1 menos'], ['upg', 'Mejorar cuesta 1 menos'], ['dep', 'Despertar cuesta 1 menos'], ['bui', 'Edificar cuesta 1 menos'], ['enl', 'Reclutar cuesta 1 menos']];
  const STRUCTS = [
    { id: 'taller', name: 'Taller de armas', top: 'tra', icon: '⚒️', text: '+1 fuerza al Comerciar' }, { id: 'obelisco', name: 'Obelisco', top: 'bol', icon: '🗿', text: '+1 fama al Reforzar' },
    { id: 'aserradero', name: 'Aserradero', top: 'pro', icon: '🪚', text: 'Al Producir, su territorio produce 1 ficha extra' }, { id: 'galeria', name: 'Galería', top: 'mov', icon: '🕳️', text: 'Túnel privado' },
  ];
  /* ---- facciones (= "personajes" de la sala; color = color de la sala) ---- */
  const factions = [
    { id: 'condor', name: 'Liga del Cóndor', color: '#e8e4d8', base: 'b1', leader: 'Inés Quispe', animal: 'su cóndor Wayra', power0: 2, cards0: 3, ability: { id: 'caminos', name: 'Dos caminos', text: 'En un suceso eliges hasta 2 opciones distintas, en el orden que quieras; el beneficio de la primera puede pagar el coste de la segunda.' },
      mechs: [{ id: 'vado', name: 'Vado', text: 'Tu enviado y tus gigantes cruzan ríos hacia pueblos y montañas.', vado: ['V', 'M'] }, { id: 'inmersion', name: 'Inmersión', text: 'Entran y salen de lagos y saltan de lago a lago. Lo que lleven a un lago no se puede dejar allí.' }, { id: 'hermandad', name: 'Hermandad', text: 'No pierdes fama al expulsar peones tras ganar un combate como atacante.' }, { id: 'zancada', name: 'Zancada', text: '+1 territorio por movimiento para el enviado y los gigantes.' }] },
    { id: 'basalto', name: 'Mancomunidad del Basalto', color: '#2b2b33', base: 'b2', leader: 'Teodoro Valdés', animal: 'sus pumas Brasa y Ceniza', power0: 3, cards0: 2, ability: { id: 'imperio', name: 'Imperio', text: 'Puede cumplir sus 2 misiones y ganar estandartes de combate sin límite (si tiene libres, debe colocarlos).' },
      mechs: [{ id: 'vado', name: 'Vado', text: 'Cruzan ríos hacia bosques y montañas.', vado: ['B', 'M'] }, { id: 'socavon', name: 'Socavón', text: 'Las montañas que controlas y todos los túneles son adyacentes entre sí para tu enviado y gigantes.' }, { id: 'desarme', name: 'Sabotaje', text: 'Antes de un combate en un territorio con túnel o con tu Galería, el rival pierde 2 de fuerza (1 vez por combate).' }, { id: 'zancada', name: 'Zancada', text: '+1 territorio por movimiento.' }] },
    { id: 'cobre', name: 'Unión del Cobre', color: '#b8452e', base: 'b3', leader: 'Marina Ccori', animal: 'su llama Pampa', power0: 3, cards0: 2, ability: { id: 'sintregua', name: 'Sin tregua', text: 'Puedes elegir la misma sección que en el turno anterior (también la carta de oficio).' },
      mechs: [{ id: 'vado', name: 'Vado', text: 'Cruzan ríos hacia granjas y pueblos.', vado: ['F', 'V'] }, { id: 'corredor', name: 'Corredor', text: 'Los pueblos que controlas y la Fundición son adyacentes entre sí para enviado y gigantes.' }, { id: 'leva', name: 'Leva', text: 'En un combate con al menos 1 peón tuyo puedes usar 1 estratagema extra.' }, { id: 'zancada', name: 'Zancada', text: '+1 territorio por movimiento.' }] },
    { id: 'glaciar', name: 'Reino del Glaciar', color: '#2f6bb5', base: 'b4', leader: 'Bruno Lindt', animal: 'su yak Escarcha', power0: 4, cards0: 1, ability: { id: 'nadadores', name: 'Nadadores', text: 'Tus peones cruzan ríos hacia cualquier terreno salvo lagos.' },
      mechs: [{ id: 'vado', name: 'Vado', text: 'Cruzan ríos hacia bosques y montañas.', vado: ['B', 'M'] }, { id: 'orilla', name: 'Orilla', text: 'Entran y salen de lagos y retroceden a lagos adyacentes.' }, { id: 'artilleria', name: 'Cañonazo', text: 'Antes de un combate puedes pagar 1 fuerza: el rival pierde 2 (1 vez por combate).' }, { id: 'zancada', name: 'Zancada', text: '+1 territorio por movimiento.' }] },
    { id: 'maiz', name: 'Cacicazgo del Maíz Dorado', color: '#d8a81e', base: 'b5', leader: 'Itzel Ayala', animal: 'su zorra Chaska', power0: 4, cards0: 1, ability: { id: 'trueque', name: 'Trueque de secretos', text: '1 vez por turno puedes gastar 1 estratagema como si fuera 1 recurso cualquiera.' },
      mechs: [{ id: 'vado', name: 'Vado', text: 'Cruzan ríos hacia granjas y tundras.', vado: ['F', 'T'] }, { id: 'travesia', name: 'Travesía', text: 'Van de cualquier territorio o base a una base inactiva o a la tuya, sin importar la distancia.' }, { id: 'espionaje', name: 'Espionaje', text: 'Antes de un combate robas 1 estratagema al azar del rival (1 vez por combate).' }, { id: 'zancada', name: 'Zancada', text: '+1 territorio por movimiento.' }] },
  ];
  /* ---- pistas ---- */
  const popTable = [[0, 6, 3, 2, 1], [7, 12, 4, 3, 2], [13, 18, 5, 4, 3]];   // [desde, hasta, por estandarte, por territorio, por cada 2 recursos]
  const bonusTable = [0, 1, 3, 4, 6, 8, 10, 12, 14];
  const bonusTiles = [
    { id: 'tuneles_ady', name: 'Túneles vecinos', text: 'Túneles adyacentes a tus obras (cada túnel cuenta una vez).' }, { id: 'lagos_ady', name: 'Lagos vecinos', text: 'Lagos adyacentes a tus obras (cada lago una vez).' },
    { id: 'sucesos_ady', name: 'Sucesos vecinos', text: 'Territorios de suceso ✦ adyacentes a tus obras (cada uno una vez; cuentan aunque la ficha ya no esté).' }, { id: 'tuneles_obra', name: 'Obras en túneles', text: 'Tus obras que están sobre un túnel.' },
    { id: 'fila_obras', name: 'Fila de obras', text: 'Tu fila recta más larga de obras contiguas.' }, { id: 'granjas_tundras', name: 'Granjas y tundras', text: 'Tus obras sobre granjas o tundras.' },
  ];
  /* ---- estratagemas: valor → copias (42) ---- */
  const combatCards = { 2: 16, 3: 12, 4: 8, 5: 6 };
  /* ---- misiones secretas (23) ---- */
  const M = (id, name, text, cond) => ({ id, name, text, cond });
  const missions = [
    M('mi01', 'Pie de cordillera', 'Al final de tu turno controlas al menos 4 montañas.', { k: 'terrTipo', t: 'M', n: 4 }),
    M('mi02', 'Granero del valle', 'Controlas al menos 4 granjas.', { k: 'terrTipo', t: 'F', n: 4 }),
    M('mi03', 'Hachero mayor', 'Controlas al menos 4 bosques.', { k: 'terrTipo', t: 'B', n: 4 }),
    M('mi04', 'Tierra helada', 'Controlas al menos 4 tundras.', { k: 'terrTipo', t: 'T', n: 4 }),
    M('mi05', 'Alcalde de aldeas', 'Controlas al menos 3 pueblos.', { k: 'terrTipo', t: 'V', n: 3 }),
    M('mi06', 'Señor de los túneles', 'Controlas al menos 3 túneles.', { k: 'tuneles', n: 3 }),
    M('mi07', 'Costa de lagos', 'Controlas al menos 4 territorios que rodean el mismo lago.', { k: 'lagoRing', n: 4 }),
    M('mi08', 'Corona de la Fundición', 'Tu enviado está en la Fundición Madre y tienes la mayor fuerza (empates valen).', { k: 'fundicionFuerza' }),
    M('mi09', 'Imperio de ladrillo', 'Controlas al menos 9 territorios.', { k: 'terr', n: 9 }),
    M('mi10', 'Alacena', 'Controlas al menos 12 fichas de recurso.', { k: 'recursos', n: 12 }),
    M('mi11', 'Monopolio', 'Controlas al menos 8 fichas del mismo recurso.', { k: 'recTipoTotal', n: 8 }),
    M('mi12', 'Despensa', 'Controlas un territorio con 7 o más recursos, con los 4 tipos presentes.', { k: 'recEnUno', n: 7, todos: true }),
    M('mi13', 'Bolsillo lleno', 'Tienes al menos 18 monedas.', { k: 'monedas', n: 18 }),
    M('mi14', 'Arsenal secreto', 'Tienes 7 o más estratagemas en mano y al menos 1 estandarte de combate.', { k: 'cartasCombate', n: 7 }),
    M('mi15', 'Mano abierta', 'Fuerza 1 o menos, fama 14 o más.', { k: 'pacifista' }),
    M('mi16', 'Sombra de guerra', 'Fama 4 o menos, fuerza 12 o más y al menos 2 gigantes.', { k: 'belicista' }),
    M('mi17', 'Muralla de gente', 'Al menos 4 peones tuyos en un territorio adyacente a la Fundición.', { k: 'escudo', n: 4 }),
    M('mi18', 'Lobo solitario', 'Un territorio con tu enviado, exactamente 1 gigante, exactamente 1 peón y 4 o más recursos.', { k: 'loboSolo' }),
    M('mi19', 'Raíces lejanas', 'Tienes al menos 3 obras y ninguna adyacente a tu base.', { k: 'obrasLejos', n: 3 }),
    M('mi20', 'Paz de ladrillos', 'Tienes 3 obras, fama 6 o más y 0 gigantes despiertos.', { k: 'sinGigantes' }),
    M('mi21', 'Casa y tropa', 'Al menos 5 peones en el tablero y 3 aliados reclutados.', { k: 'equilibrio' }),
    M('mi22', 'Todo terreno', 'Controlas con al menos 1 peón cada uno un pueblo, una granja, una tundra, un bosque y una montaña.', { k: 'diversificar' }),
    M('mi23', 'Línea de obras', 'Tienes 3 obras en línea recta contigua.', { k: 'obrasFila', n: 3 }),
  ];
  /* ---- sucesos (28). Costes: c monedas, p fama · Beneficios: c, p, f fuerza, e estratagemas, W madera, A maíz, M metal, O aceite, w peón, g gigante, b obra, u mejora, a aliado, xN = N recursos a elegir ---- */
  const K = s => { const o = {}; (s || '').split(' ').filter(Boolean).forEach(t => { const k = t[0], n = +t.slice(1); o[({ c: 'coin', p: 'pop', f: 'power', e: 'cards', W: 'madera', A: 'alimento', M: 'metal', O: 'petroleo', w: 'peon', g: 'gigante', b: 'obra', u: 'mejora', a: 'aliado', x: 'any' })[k]] = n; }); return o; };
  const E = (id, name, ...opts) => ({ id, name, options: opts.map(([label, cost, gain]) => ({ label, cost: K(cost), gain: K(gain) })) });
  const encounters = [
    E('su01', 'Arriero en el páramo', ['Guías a un arriero perdido entre la niebla', '', 'c2 p1'], ['Compras sus mulas de carga', 'c2', 'A4'], ['Requisas las mulas con la mano en el cinto', 'p2', 'M4']),
    E('su02', 'Feria de trueque', ['Ayudas a armar los puestos', '', 'A2 p1'], ['Compras un lote de herramientas', 'c2', 'x3'], ['Saqueas la feria al caer la noche', 'p3', 'x5']),
    E('su03', 'Cuadrilla de leñadores', ['Derribas unos troncos con ellos', '', 'W2 p1'], ['Contratas a la cuadrilla un día', 'c3', 'b1'], ['Incendias el aserradero rival', 'p2', 'w1 W3']),
    E('su04', 'Telegrafista', ['Reparas una línea del telégrafo', '', 'c2 p1'], ['Compras el cifrado militar', 'c2', 'f2 e2'], ['Interceptas el parte del enemigo', 'p2', 'f3 e2']),
    E('su05', 'Minero jubilado', ['Escuchas las historias del veterano', '', 'e1 p1'], ['Le pagas un plano de la veta', 'c2', 'M4'], ['Allanas su bocamina', 'p2', 'M2 A2']),
    E('su06', 'Refinería abandonada', ['Limpias los tanques oxidados', '', 'O2 p1'], ['Compras aceite de roca a un contrabandista', 'c2', 'O4'], ['Desmontas la bomba y te la llevas', 'p2', 'O4']),
    E('su07', 'Caravana de tejedoras', ['Escoltas la caravana hasta el desvío', '', 'c2 p1'], ['Compras mantas y bastimentos', 'c2', 'x3'], ['Cobras peaje a punta de lanza', 'p2', 'x3 c1']),
    E('su08', 'Capilla del cerro', ['Rezas por los caminantes', '', 'p2'], ['Encargas una misa de campaña', 'c2', 'p3'], ['Convences al cura de bendecir tu bandera', 'p2', 'a1']),
    E('su09', 'Fonda del camino', ['Sirves platos en la fonda', '', 'c2 p1'], ['Pagas cama y comida a la tropa', 'c3', 'a1'], ['Invitas rondas para ganarte al pueblo', 'c2', 'p3']),
    E('su10', 'Relojero de aldea', ['Ajustas un resorte rebelde', '', 'f2 p1'], ['Compras un mecanismo de precisión', 'c3', 'u1'], ['Copias sus planos a escondidas', 'p2', 'u1 x2']),
    E('su11', 'Mina anegada', ['Achicas agua junto a los mineros', '', 'M2 p1'], ['Pagas una bomba de drenaje', 'c3', 'b1'], ['Desvías el agua para quedarte la veta', 'p2', 'M4']),
    E('su12', 'Mercader de lana', ['Esquilas llamas por una tarde', '', 'A2 p1'], ['Compras vellón al por mayor', 'c2', 'A4'], ['Confiscas su bodega', 'p2', 'A2 M2']),
    E('su13', 'Gigante varado', ['Sacas al gigante del barro', '', 'O2 p1'], ['Pagas a su dueño por la caldera', 'c4', 'g1'], ['Robas la llave de su caldera', 'p3', 'g1']),
    E('su14', 'Fiesta patronal', ['Bailas en la plaza', '', 'c2 p1'], ['Repartes chicha a todos', 'c2', 'p3'], ['Aprovechas el jolgorio para vaciar la bodega', 'p3', 'x5']),
    E('su15', 'Puente colgante', ['Tensas los cables del puente', '', 'f2 p1'], ['Pagas el peaje al puentero', 'c2', 'x3'], ['Tomas el puente y cobras tú', 'p2', 'c3 f1']),
    E('su16', 'Herrero ambulante', ['Sostienes el yunque', '', 'M2 p1'], ['Encargas una reja a medida', 'c2', 'M4'], ['Obligas al herrero a seguirte', 'p2', 'w1 M3']),
    E('su17', 'Juego de soldados', ['Miras a los niños jugar a la guerra', '', 'e1 p1'], ['Das monedas para la escuela', 'c2', 'p3'], ['Reclutas a los mayores', 'p2', 'a1']),
    E('su18', 'Cóndor herido', ['Curas el ala del cóndor', '', 'p2'], ['Pagas a un curandero', 'c2', 'f2 e2'], ['Cazas el cóndor para el museo', 'p2', 'c3']),
    E('su19', 'Viajeros del tren', ['Das buenas noticias a los viajeros', '', 'c2 p1'], ['Compras provisiones del vagón', 'c2', 'A4'], ['Asaltas el vagón de carga', 'p3', 'x5']),
    E('su20', 'Maestro de escuela', ['Escuchas la lección de historia', '', 'e1 p1'], ['Financias el aula', 'c2', 'p3'], ['Confiscas sus mapas', 'p2', 'e2 f3']),
    E('su21', 'Gigante descontrolado', ['Distraes al gigante con silbidos', '', 'p2'], ['Pagas a un mecánico para reducirlo', 'c4', 'g1'], ['Lo desvías hacia tu campamento', 'p2', 'e2 f3']),
    E('su22', 'Poleas de la mina', ['Aconsejas cómo arreglar las poleas', '', 'c2 p1'], ['Compras mineral barato', 'c2', 'M4'], ['Cortas la cuerda sin avisar', 'p2', 'b1']),
    E('su23', 'Citación de leva', ['Falsificas los papeles para no dividir una familia', '', 'c2 p1'], ['Pagas la cuota de reclutamiento', 'c3', 'a1'], ['Obligas a la familia a servir', 'p2', 'w1 A3']),
    E('su24', 'Patrulla en el bosque', ['Trazas un plan con la patrulla', '', 'e1 p1'], ['Alivias a los soldados de su carga', 'c2', 'x3'], ['Emboscas a la patrulla', 'p3', 'x5']),
    E('su25', 'Laboratorio subterráneo', ['Rescatas munición de un depósito secreto', '', 'f2 p1'], ['Compras un arma experimental', 'c2', 'f4'], ['Espías a los investigadores', 'p2', 'u1 x2']),
    E('su26', 'Taberna de la plaza', ['Ganas un pulso al más fuerte del lugar', '', 'f2 p1'], ['Invitas una ronda a todos', 'c2', 'p3'], ['Armas una pelea y te llevas las llaves', 'p2', 'b1']),
    E('su27', 'Estancia en ruinas', ['Encuentras la pieza perdida de una caldera', '', 'c2 p1'], ['Compras chatarra bajo precio', 'c2', 'M4'], ['Despojas la estancia', 'p3', 'w1 A3 M1']),
    E('su28', 'Cruce de caminos', ['Indicas el rumbo a un convoy', '', 'c2 p1'], ['Pagas a un guía de montaña', 'c2', 'x3'], ['Desvías al forastero hacia tu tropa', 'p2', 'a1']),
  ];
  /* ---- oficios de la Fundición Madre (12): arriba = coste + (opts: acción inferior a elegir | gain) · abajo siempre «Marchar 1 unidad hasta 2 veces» ---- */
  const F = (id, name, text, cost, extra) => Object.assign({ id, name, text, cost: K(cost) }, extra);
  const foundry = [
    F('of01', 'Forja de aliados', 'Paga 1 fama: Reclutar aliado o Mejorar.', 'p1', { opts: ['enl', 'upg'] }),
    F('of02', 'Taller de gigantes', 'Paga 1 fama: Despertar gigante o Edificar.', 'p1', { opts: ['dep', 'bui'] }),
    F('of03', 'Polvorín', 'Paga 1 moneda: +3 fuerza.', 'c1', { gain: K('f3') }),
    F('of04', 'Archivo de tácticas', 'Paga 1 moneda: roba 2 estratagemas.', 'c1', { gain: K('e2') }),
    F('of05', 'Caja de fondos', 'Paga 1 fama: +3 monedas.', 'p1', { gain: K('c3') }),
    F('of06', 'Tribuna', 'Paga 1 fuerza: +2 fama.', 'f1', { gain: K('p2') }),
    F('of07', 'Bodega de la Fundición', 'Paga 1 moneda: 2 recursos a elegir en un territorio tuyo con peón.', 'c1', { gain: K('x2') }),
    F('of08', 'Cuartel', 'Gratis: +1 fuerza y roba 1 estratagema.', '', { gain: K('f1 e1') }),
    F('of09', 'Banca del Hornero', 'Paga 2 monedas: +2 fuerza y +2 fama.', 'c2', { gain: K('f2 p2') }),
    F('of10', 'Engranaje maestro', 'Paga 1 fama: Mejorar o Despertar gigante.', 'p1', { opts: ['upg', 'dep'] }),
    F('of11', 'Escuela de oficios', 'Paga 1 fuerza: Edificar o Reclutar aliado.', 'f1', { opts: ['bui', 'enl'] }),
    F('of12', 'Consejo de casas', 'Paga 1 moneda: +1 fama, +1 fuerza y roba 1 estratagema.', 'c1', { gain: K('p1 f1 e1') }),
  ];
  return {
    title: 'Cordillera de Vapor', terrain: TERRAIN, resources: RESOURCES, hexes, rivers, tunnels: TUNNELS, bases, mats, actions: ACTIONS, bottom: BOTTOM, allyBonus: ALLY_BONUS, onetime: ONETIME,
    greens: GREENS, reds: REDS, structs: STRUCTS, factions, popTable, bonusTable, bonusTiles, combatCards, missions, encounters, foundry, maxStars: 6,
    prodCost: [0, 0, 1, 1, 2, 2, 3],   // por peones ya producidos (0..6)
    characters: factions.map(f => ({ id: f.id, name: f.name, color: f.color })),
  };
})();
