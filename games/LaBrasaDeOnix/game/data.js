// Contenido de La Brasa de Ónix (datos puros). El grafo del mundo está en map.js. Todo es contenido propio.
const DATA = (() => {
  const MAPA = typeof MAP !== 'undefined' ? MAP : require('./map.js');
  const symbols = { lealtad: { name: 'Lealtad', color: '#3f8f5a', glyph: '⚑' }, coraje: { name: 'Coraje', color: '#b5432f', glyph: '⚔' }, sigilo: { name: 'Sigilo', color: '#5a6ac8', glyph: '☽' }, temple: { name: 'Temple', color: '#c8912f', glyph: '✦' } };
  const factions = { canteros: { name: 'Canteros de Hulm', color: '#9aa0a8', total: 8 }, veladores: { name: 'Veladores', color: '#3fae6a', total: 9 }, lanceros: { name: 'Lanceros de Cobre', color: '#d08a34', total: 8 }, faro: { name: 'Guardia del Faro', color: '#3a8fd8', total: 10 } };
  const difficulties = { aprendiz: { name: 'Aprendiz', noches: 4, objetivos: 4 }, normal: { name: 'Normal', noches: 5, objetivos: 4 }, heroica: { name: 'Heroica', noches: 5, objetivos: 5 }, epica: { name: 'Épica', noches: 6, objetivos: 5 }, legendaria: { name: 'Legendaria', noches: 6, objetivos: 6 } };

  const SY = Object.keys(symbols);
  // 48 cartas de región: una por lugar, un símbolo, 12 de cada uno
  const regionCards = MAPA.LOCATIONS.map((l, i) => ({ id: 'r:' + l.id, loc: l.id, region: l.region, n: ((i * 29) % 48) + 1, symbol: SY[(i + Math.floor(i / 4)) % 4] }));

  // 48 cartas de sombra + 2 especiales. Mitad superior: avanzar una línea. Mitad inferior: reforzar un origen y una orden.
  const lineCopies = { N1: 3, N2: 2, N3: 3, N4: 3, N5: 2, C1: 3, C2: 2, F1: 3, F2: 2, F3: 3, E1: 3, E2: 2, S1: 3, S2: 3, S3: 3, S4: 3, S5: 2, S6: 3 };
  const originCopies = { colina_ahorcados: 5, mina: 5, torre_astillada: 5, nido: 5, tiendas: 5, puerta: 5, trono: 5, salitrales: 5, puerto_corsario: 4, dunas: 4 };
  const expand = o => Object.entries(o).flatMap(([k, n]) => Array(n).fill(k));
  const lines = expand(lineCopies), origins = expand(originCopies), ORD = ['luna', 'segadores', 'jauria'];
  const shadowCards = lines.map((line, i) => ({ id: 's' + i, line, origin: origins[(i * 17) % 48], order: ORD[i % 3], back: (i + Math.floor(i / 5)) % 2 ? 'avance' : 'refuerzo' }))
    .concat([
      { id: 'sx1', special: 'tambores', name: 'Los Tambores del Invierno', text: 'Avanzan todas las líneas que salen del origen con más Escarchados.', back: 'avance' },
      { id: 'sx2', special: 'carambano', name: 'La Corona de Carámbano', text: '+1 Escarchado en los 3 orígenes más vacíos. Si la Luna Roja está sobre la Brasa, se tira búsqueda.', back: 'refuerzo' }]);
  const nightCards = ['colina_ahorcados', 'mina', 'torre_astillada', 'nido', 'tiendas', 'puerta', 'trono', 'salitrales', 'puerto_corsario', 'dunas', 'puerta', 'trono'].map((origin, i) => ({ id: 'n:' + i, origin }));

  const E = (id, name, text) => ({ id, name, text });
  const events = [
    E('viento', 'Viento Aliado', 'Mueve un héroe hasta 3 tramos (sin tropas ni búsqueda, sin pagar peajes).'),
    E('manto', 'Manto de Niebla', 'Los Segadores de la región de la Brasa vuelven a la Cicatriz.'),
    E('alba', 'Canción del Alba', '+2 de Esperanza.'),
    E('leva', 'Leva Urgente', 'Añade hasta 3 tropas en un lugar de reclutamiento, de su facción.'),
    E('muralla', 'Murallas de Escarcha', 'En la próxima fase de sombra se roban 2 cartas menos.'),
    E('hoguera', 'Hoguera Falsa', 'Mueve la Luna Roja a la región que quieras.'),
    E('aliento', 'Segundo Aliento', 'El jugador en turno gana 2 acciones para su héroe principal.'),
    E('alijo', 'Alijo Escondido', 'Gana 2 fichas de símbolo a tu elección.'),
    E('augurio', 'Augurio', 'Mira las 5 cartas superiores de la sombra y envía una al descarte.'),
    E('emboscada', 'Emboscada', 'Retira hasta 3 Escarchados de un lugar donde haya un héroe o una tropa amiga.'),
    E('cabalgata', 'Cabalgata Nocturna', 'Mueve hasta 6 tropas amigas de un lugar hasta 2 tramos.'),
    E('memoria', 'Memoria del Camino', 'Recupera una carta de región del descarte.'),
    E('baluarte', 'Baluartes Alzados', 'Retira hasta 2 Escarchados de cada refugio.'),
    E('pacto', 'Pacto de los Reinos', 'Añade 1 tropa en cada refugio amigo (de su facción, o la Guardia del Faro).'),
  ];

  // ok: true = mecánica verificada en las referencias del usuario; si no, diseño propio ⚠
  const He = (id, name, start, color, title, text, extra) => Object.assign({ id, name, start, color, title, text }, extra);
  const heroes = [
    He('alda', 'Alda y Corvo', 'lumbre', '#e8b04a', 'La portadora y su sombra', 'Preparar en un refugio de la región de la carta da además 1 ficha de Lealtad (1 vez por turno). En una búsqueda pueden gastar Lealtad: cada una anula 1 Desgaste o Descubierta. Antes de tirar pueden Avivar la Brasa: −1 Esperanza, la Luna acude y los Escarchados no suman dados.', { bearer: true, pair: true, ok: true }),
    He('brizna', 'Brizna y Ortiga', 'lumbre', '#8fcf5a', 'Hojalateras gemelas', 'Una vez por turno, Preparar no gasta acción.', { pair: true }),
    He('maelis', 'Maelis Torv', 'tumulos', '#7a9a6a', 'Rastreadora del páramo', 'Si está en una búsqueda repite 1 dado gratis. En sus batallas cada Coraje abate hasta 2 Escarchados. Acción (1 vez por turno), tras cumplir algún objetivo: retira 1 Escarchado de su lugar.', { ok: true }),
    He('hadrun', 'Hadrún Piedraviva', 'hondacantera', '#a8a4a0', 'Maestro cantero', 'Recluta Canteros sin gastar Lealtad. Con Canteros en su batalla repite 1 dado gratis.'),
    He('serain', 'Serain de las Velas', 'copa', '#5ac89a', 'La dama de las velas', 'En un refugio, en cualquier momento: 1 Sigilo → un evento sin usar al azar. Acción (1 vez por turno): mira las 4 cartas superiores del mazo y ordénalas. Con Veladores en su batalla repite 1 dado gratis.', { ok: true }),
    He('teodra', 'Teodra Vell', 'campamento', '#d8863a', 'Lanza de la estepa', 'Recluta Lanceros sin gastar Lealtad. Viajando con Lanceros puede recorrer 2 tramos de camino.'),
    He('ruven', 'Ruvén Sinbanda', 'mina', '#6a6a8a', 'El guía que nadie quiere', 'No recluta, ataca, toma bastiones ni guía tropas. Si coinciden él, la portadora y tropas amigas: −1 Esperanza. En una búsqueda en la que esté se tiran 3 dados menos. Prepara en cualquier lugar y entonces puede empujar 1 Escarchado a un lugar vecino. Acción (1 vez por turno): recupera una carta de Sigilo del descarte.', { ok: true }),
    He('ivo', 'Ivo Marel', 'faro_blanco', '#4aa0e0', 'Heredero del Faro', 'Recluta Guardia del Faro sin gastar Lealtad. Toma bastiones con 1 Coraje menos. Su orgullo: nadie puede quitarle cartas.', { ok: true }),
    He('nerea', 'Nerea Sal', 'puerto_nacar', '#3ac0c8', 'Capitana de exploradores', 'Al llegar con tropas puede atacar gratis, y cada Sigilo convierte 1 dado en Golpe. Paga 1 símbolo menos en sendas y peajes. Acción (1 vez por turno), en refugio: recupera del descarte una carta de Lealtad de la región.', { ok: true }),
    He('quirin', 'Quirín', 'claustro', '#e0d8b8', 'Ermitaño del claustro', 'Una vez por turno, en refugio: 2 de Lealtad por +1 de Esperanza.'),
    He('vesna', 'Vesna Lobera', 'torre_cobre', '#b0586a', 'La que no teme a los jinetes', 'Recluta Lanceros sin gastar Lealtad. En sus batallas, cada resultado Segador expulsa del juego 1 Segador de la región en vez de herir a tus tropas.', { ok: true }),
    He('orlo', 'Orlo Martillo', 'yunques', '#c06a4a', 'Herrero de campaña', 'Al preparar obtiene 2 fichas.'),
    He('sibil', 'Síbil de las Piedras', 'claro', '#a878d8', 'La augur errante', 'Al reclutar añade 2 tropas. Si viaja sola recorre hasta 2 tramos sin coste. En sus batallas cada Coraje convierte 1 dado en Golpe.', { ok: true }),
  ];

  // objetivos: need {capture} se cumple solo al tomar el bastión; el resto con la acción "Cumplir objetivo".
  const O = (id, name, text, need, reward, extra) => Object.assign({ id, name, text, need, reward }, extra);
  const objectives = [
    O('brasa', 'Sofocar la Brasa', 'La portadora en la Forja Primera, con todo lo demás cumplido, gasta 5 de Temple y resiste la última búsqueda.', { at: 'forja', cost: { temple: 5 } }, {}, { final: true }),
    O('juramento', 'El Estandarte de Quirín', 'Quirín gasta 1 de Lealtad en Faro Blanco, siendo refugio y con al menos 1 tropa de cada facción.', { at: 'faro_blanco', hero: 'quirin', haven: true, mix: { canteros: 1, veladores: 1, lanceros: 1, faro: 1 }, cost: { lealtad: 1 } }, { hope: 1 }, { heroes: ['quirin'] }),
    O('mina', 'Callar la Mina Ciega', 'Toma la Mina Ciega.', { capture: 'mina' }, { ridersHome: 'colmillo', hope: 1 }),
    O('faro', 'Encender el Gran Faro', '4 tropas amigas en Faro Blanco; gasta 2 de Lealtad.', { at: 'faro_blanco', troops: 4, cost: { lealtad: 2 } }, { hope: 2 }),
    O('corsarios', 'Quebrar a los Corsarios', 'Toma Puerto Corsario.', { capture: 'puerto_corsario' }, { tokens: 'temple' }),
    O('estepa', 'Barrer la Estepa', 'Sin Escarchados en la Estepa de Cobre; allí, gasta 3 de Coraje.', { region: 'cobre', clear: ['cobre'], cost: { coraje: 3 } }, { troops: ['torre_cobre', 'lanceros', 3] }, { heroes: ['teodra'] }),
    O('desafio', 'Desafiar al Rey', 'En la Arcada Rota, con 2 Lanceros, 2 Veladores y 3 de la Guardia del Faro. La Luna acude y los Escarchados de la Cicatriz se agolpan en la Puerta del Lamento.', { at: 'arcada', mix: { lanceros: 2, veladores: 2, faro: 3 } }, { moon: 'ribera', massing: 'puerta' }),
    O('piedras', 'El Canto de las Piedras', 'En Piedras Cantoras, gasta 4 de Temple.', { at: 'piedras', cost: { temple: 4 } }, { purge: 3 }, { heroes: ['sibil'] }),
    O('espinas', 'Quemar el Nido de Espinas', 'Toma el Nido de Espinas.', { capture: 'nido' }, { hope: 1, purge: 2 }),
    O('astillada', 'Derribar la Torre Astillada', 'Toma la Torre Astillada.', { capture: 'torre_astillada' }, { troops: ['colinas_viento', 'lanceros', 2] }),
    O('lamento', 'Infiltrarse en la Puerta', 'La Puerta del Lamento empieza con 1 Escarchado más y puede tomarse con 3 de Coraje o 3 de Sigilo.', { capture: 'puerta', stealth: true }, { tokensSelf: ['sigilo', 2], peek: 2 }, { setup: ['puerta', 1] }),
    O('valle', 'El Valle en Paz', 'Sin Escarchados en el Valle ni en la Costa; en Aldea Lumbre, gasta 3 de Lealtad.', { at: 'lumbre', clear: ['valle', 'salmuera'], cost: { lealtad: 3 } }, { hope: 2 }),
    O('claustro', 'Vigilia en el Claustro', '2 héroes en Claustro Alto; gasta 2 de Coraje y 2 de Sigilo.', { at: 'claustro', heroes: 2, cost: { coraje: 2, sigilo: 2 } }, { hope: 1, purge: 2 }),
    O('yunques', 'Reavivar los Yunques', 'En Los Yunques, gasta 2 de Temple y 2 de Coraje.', { at: 'yunques', cost: { temple: 2, coraje: 2 } }, { troops: ['hondacantera', 'canteros', 3] }, { heroes: ['hadrun'] }),
    O('hondas', 'Liberar las Honduras', 'Sin Escarchados en las Honduras; en Hondacantera, gasta 3 de Lealtad.', { at: 'hondacantera', clear: ['hulm'], cost: { lealtad: 3 } }, { hope: 1, havens: 'canteros' }),
    O('fronda', 'Luz en la Fronda', 'En Lago Espejo, gasta 3 de Temple, sin Segadores en la Fronda.', { at: 'lago', noRiders: true, cost: { temple: 3 } }, { hope: 2 }),
    O('reliquia', 'La Reliquia del Claustro', 'La portadora en Claustro Alto gasta 3 de Sigilo.', { at: 'claustro', bearer: true, cost: { sigilo: 3 } }, { tokens: 'sigilo', hope: 1 }),
    O('cadenas', 'Guardar las Cadenas', '3 tropas amigas en el Puente de Cadenas; gasta 2 de Coraje.', { at: 'cadenas', troops: 3, cost: { coraje: 2 } }, { hope: 1, ridersHome: 'hulm' }),
    O('arcada', 'Las Aguas de la Arcada', 'Sin Escarchados en la Ribera; en la Arcada, gasta 2 de Lealtad y 2 de Coraje.', { at: 'arcada', clear: ['ribera'], cost: { lealtad: 2, coraje: 2 } }, { hope: 2 }),
    O('arenas', 'El Pacto de las Arenas', 'En Oasis Amargo, gasta 4 de Lealtad.', { at: 'oasis', cost: { lealtad: 4 } }, { purge: 4 }),
    O('huesos', 'El Rastro de los Huesos', 'En el Llano de Huesos, gasta 4 de Sigilo.', { at: 'huesos', cost: { sigilo: 4 } }, { ridersHome: true }, { heroes: ['ruven'] }),
    O('consejo', 'El Consejo Bajo la Copa', '3 héroes en Copa Antigua; gasta 1 de Temple.', { at: 'copa', heroes: 3, cost: { temple: 1 } }, { hope: 2, tokens: 'lealtad' }),
    O('nacar', 'La Muralla de Nácar', '5 tropas amigas en Puerto Nácar.', { at: 'puerto_nacar', troops: 5 }, { hope: 2 }, { heroes: ['ivo'] }),
    O('hierro', 'Romper la Boca de Hierro', 'Toma la Boca de Hierro.', { capture: 'boca' }, { hope: 2 }),
  ];

  return {
    symbols, factions, difficulties, defaultDifficulty: 'heroica', regionCards, shadowCards, nightCards, events, heroes, objectives,
    threat: [2, 2, 3, 3, 4, 4, 5], hope: { start: 6, max: 8 }, handLimit: 7, tokensPerSymbol: 9, shadowTotal: 48, setupShadowCards: 9,
    dice: { search: ['pasar', 'pasar', 'desgaste', 'desgaste', 'descubierta', 'llamada'], battle: ['golpe', 'golpe', 'intercambio', 'intercambio', 'arrollo', 'segador'] },
    faces: { pasar: 'Pasa de largo', desgaste: 'Desgaste', descubierta: 'Descubierta', llamada: 'Llamada', golpe: 'Golpe', intercambio: 'Intercambio', arrollo: 'Arrollo', segador: 'Segador' },
    eventsBy: { 1: 5, 2: 6, 3: 6, 4: 7, 5: 9 }, handBy: { 1: 4, 2: 4, 3: 3, 4: 2, 5: 2 }, objectiveHeroCap: { 1: 5, 2: 4 },
    // colores de asiento para la sala (cada jugador recibe luego 2 héroes)
    characters: [{ id: 'ambar', name: 'Farol ámbar', color: '#e0a030' }, { id: 'jade', name: 'Farol jade', color: '#3fae7a' }, { id: 'cobalto', name: 'Farol cobalto', color: '#3a78d8' }, { id: 'grana', name: 'Farol grana', color: '#c8453a' }, { id: 'violeta', name: 'Farol violeta', color: '#9a62c8' }],
  };
})();
if (typeof module !== 'undefined') module.exports = DATA;
