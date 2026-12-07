// Puertos de Sotavento — contenido original (ver CONTRACT.md). Datos puros, sin lógica.
const DATA = (() => {
  const colors = { noble: '#e0b13e', religioso: '#3a6fd8', comercio: '#3fae5a', militar: '#d64545', especial: '#8a4fb5' };
  // oficios 1→8 (rank = posición + 1). kind = color de cobro.
  const roles = [
    { id: 'sicario', rank: 1, name: 'Sicario', kind: null, text: 'Nombra un oficio: su jugador pierde el turno.' },
    { id: 'contrabandista', rank: 2, name: 'Contrabandista', kind: null, text: 'Nombra un oficio: cuando lo llamen, le robas todo su oro.' },
    { id: 'boticario', rank: 3, name: 'Boticario', kind: null, text: 'Cambia tu mano con otro jugador, o descarta cartas y roba otras tantas.' },
    { id: 'gobernador', rank: 4, name: 'Gobernador', kind: 'noble', text: 'Cobras 1 de oro por distrito noble y tomas la corona.' },
    { id: 'fray', rank: 5, name: 'Fray', kind: 'religioso', text: 'Cobras 1 de oro por distrito religioso. El Corsario no puede destruir tus distritos.' },
    { id: 'armador', rank: 6, name: 'Armador', kind: 'comercio', text: 'Cobras 1 de oro por distrito de comercio y 1 de oro extra al ingresar.' },
    { id: 'maestro', rank: 7, name: 'Maestro de Obras', kind: null, text: 'Robas 2 cartas extra tras ingresar y puedes construir hasta 3 distritos.' },
    { id: 'corsario', rank: 8, name: 'Corsario', kind: 'militar', text: 'Cobras 1 de oro por distrito militar. Puedes destruir un distrito pagando su coste menos 1.' },
  ];
  const D = (color, list) => list.map(([id, name, cost, count, text]) => ({ id, name, color, cost, count, text: text || '' }));
  const districts = [].concat(
    D('noble', [['hacienda', 'Hacienda', 3, 3], ['solariega', 'Casa Solariega', 4, 3], ['cabildo', 'Casa del Cabildo', 5, 3], ['palacio-gobernador', 'Palacio del Gobernador', 6, 2]]),
    D('religioso', [['ermita', 'Ermita', 1, 3], ['capilla', 'Capilla', 2, 3], ['convento', 'Convento', 3, 3], ['catedral', 'Catedral', 5, 2]]),
    D('comercio', [['tenderete', 'Tenderete', 1, 4], ['almacen', 'Almacén', 2, 4], ['taberna', 'Taberna', 3, 3], ['aduana', 'Aduana', 4, 3], ['lonja', 'Lonja', 5, 2]]),
    D('militar', [['vigia', 'Vigía del Morro', 1, 3], ['garita', 'Garita', 2, 3], ['bateria', 'Batería', 3, 3], ['reducto', 'Reducto', 5, 2]]),
    D('especial', [
      ['fortin', 'Fortín', 3, 2, 'El Corsario no puede destruirlo.'],
      ['alambique', 'Alambique', 5, 3, 'Una vez por turno: descarta 1 carta y gana 1 de oro.'],
      ['astillero', 'Astillero', 5, 3, 'Una vez por turno: paga 2 de oro y roba 3 cartas.'],
      ['faro', 'Faro', 3, 1, 'Al ingresar robando, miras 3 cartas y te quedas con 1.'],
      ['archivo', 'Archivo del Cabildo', 6, 1, 'Al ingresar robando, te quedas con las 2 cartas.'],
      ['pecio', 'Pecio Salvado', 5, 2, 'Si el Corsario destruye un distrito tuyo, puedes pagar 1 de oro y llevarlo a tu mano.'],
      ['arsenal', 'Arsenal', 3, 1, 'Sacrifícalo (en tu turno): destruye un distrito ajeno sin pagar.'],
      ['academia', 'Academia de Pilotos', 6, 1, 'Al cobrar por color, cuenta como el color de tu oficio.'],
      ['bahia-bruma', 'Bahía Brumosa', 2, 1, 'Cuenta como cualquier color para el bono de 5 colores.'],
      ['almirantazgo', 'Almirantazgo', 6, 1, 'Vale 2 puntos más al final.'],
    ]));
  return {
    title: 'Puertos de Sotavento', goal: 8, startGold: 2, startHand: 4, colors, roles, districts,
    // colores de la sala = capitanes (asientos), hasta 7
    characters: [['rojo', 'Capitán Rojo', '#d64545'], ['azul', 'Capitana Azul', '#3a6fd8'], ['verde', 'Capitán Verde', '#3fae5a'], ['dorado', 'Capitana Dorada', '#e0b13e'], ['violeta', 'Capitán Violeta', '#8a4fb5'], ['turquesa', 'Capitana Turquesa', '#2fb3b3'], ['naranja', 'Capitán Naranja', '#e07b2e']].map(([id, name, color]) => ({ id, name, color })),
    help: [
      ['Objetivo', 'Levanta el puerto más valioso. Cada distrito vale su coste en puntos; hay bonos por tener los 5 colores y por completar 8 distritos.'],
      ['La ronda', 'El portador de la corona aparta oficios y elige uno en secreto; el resto elige por turno. Luego se llama a los oficios del 1 al 8 y cada jugador juega con el suyo.'],
      ['Tu turno', 'Primero ingresa: 2 de oro, o roba 2 cartas y quédate con 1. Después puedes construir 1 distrito pagando su coste (no repitas distritos), cobrar por color y usar la habilidad de tu oficio una vez.'],
      ['Oficios', 'Sicario elimina un turno. Contrabandista roba oro. Boticario cambia cartas. Gobernador toma la corona. Fray es inmune al Corsario. Armador gana oro extra. Maestro de Obras roba y construye hasta 3. Corsario destruye distritos.'],
      ['Fin', 'Cuando alguien construye su 8.º distrito, la ronda se termina y se cuentan puntos: costes + 3 (5 colores) + 4 (primero con 8) o +2 (otros con 8).'],
    ],
  };
})();
