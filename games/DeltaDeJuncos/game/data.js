// Delta de Juncos — contenido (datos puros). Ver CONTRACT.md. Todo el contenido es original.
const DATA = (() => {
  const SUITS = { L: { id: 'L', name: 'Libélula', color: '#e3b835' }, P: { id: 'P', name: 'Pez', color: '#3f8fbf' }, C: { id: 'C', name: 'Caracol', color: '#d9732b' } };

  /* ---------- mapa: 12 claros, 19 senderos, 3 canales, 8 juncales ---------- */
  const clearings = [
    ['c1', 'Embarcadero', 'C', 2, 10, 10, 0], ['c2', 'Cañada', 'L', 2, 36, 10, 1], ['c3', 'Remanso Alto', 'P', 2, 64, 10, 0], ['c4', 'Atalaya', 'C', 2, 90, 10, 0],
    ['c5', 'Sauzal', 'P', 2, 14, 38, 1], ['c6', 'Isla Larga', 'C', 3, 40, 38, 0], ['c7', 'Pozas', 'L', 2, 66, 38, 0], ['c8', 'Mangle', 'P', 2, 88, 38, 1],
    ['c9', 'Garcero Viejo', 'L', 2, 10, 85, 0], ['c10', 'Charca Honda', 'P', 2, 38, 85, 1], ['c11', 'Ribera Sur', 'C', 2, 64, 85, 0], ['c12', 'Espadaña', 'L', 2, 90, 85, 0],
  ].map(([id, name, suit, slots, x, y, ruin]) => ({ id, name, suit, slots, x, y, ruin: !!ruin, corner: ['c1', 'c4', 'c9', 'c12'].includes(id) }));
  const paths = '1-2 2-3 3-4 1-5 2-6 3-6 3-7 4-8 5-6 6-7 7-8 5-9 6-10 7-10 7-11 8-12 9-10 10-11 11-12'.split(' ').map(s => s.split('-').map(n => 'c' + n));
  const rivers = [['c2', 'c6'], ['c6', 'c10'], ['c10', 'c11']];
  const juncales = [[1, 2, 6, 5], [2, 3, 6], [3, 7, 6], [3, 4, 8, 7], [5, 6, 10, 9], [6, 7, 10], [7, 8, 12, 11], [7, 10, 11]].map((a, i) => ({ id: 'j' + (i + 1), clearings: a.map(n => 'c' + n) }));

  /* ---------- objetos ---------- */
  const items = {
    zancos: { name: 'Zancos de caña', vp: 1, text: 'Permiten cruzar juncales.' }, arpon: { name: 'Arpón de pescador', vp: 2, text: 'Ataca y defiende.' },
    cerbatana: { name: 'Cerbatana', vp: 2, text: 'Golpe a distancia.' }, mazo: { name: 'Mazo de roble', vp: 2, text: 'Repara objetos dañados.' },
    farol: { name: 'Farol de luciérnagas', vp: 2, text: 'Explora ruinas y fabrica.' }, infusion: { name: 'Infusión de menta', vp: 2, text: 'Refresca 2 objetos más al amanecer.' },
    perla: { name: 'Perla de río', vp: 3, text: 'Roba 1 carta más por noche.' }, cesta: { name: 'Cesta trenzada', vp: 1, text: 'Amplía la bolsa en 2 plazas.' },
    canoa: { name: 'Canoa de corteza', vp: 1, text: 'Permite navegar los canales.' },
  };

  /* ---------- cartas (54) ---------- */
  const cards = [];
  const add = c => cards.push(c);
  // emboscadas (8): 2 por palo + 2 comodín
  [['L', 'Zumbido Traidor', 'Nube de Mosquitos'], ['P', 'Remolino Súbito', 'Salto de Lucio'], ['C', 'Lodazal Oculto', 'Concha Trampa']].forEach(([s, a, b]) => {
    [a, b].forEach((n, k) => add({ id: 'E-' + s + '-' + (k + 1), name: n, suit: s, kind: 'emboscada', cost: [], text: 'Al iniciar una batalla en un claro de ' + SUITS[s].name.toLowerCase() + ', el atacante pierde 2 guerreros antes de tirar (a menos que anule con otra emboscada).' }));
  });
  [1, 2].forEach(k => add({ id: 'E-W-' + k, name: 'Niebla Cerrada', suit: '*', kind: 'emboscada', cost: [], text: 'Emboscada en cualquier claro: el atacante pierde 2 guerreros antes de tirar.' }));
  // objetos (15)
  [['zancos', 'L'], ['zancos', 'C'], ['arpon', 'P'], ['arpon', 'L'], ['cerbatana', 'C'], ['mazo', 'P'], ['farol', 'C'], ['farol', 'P'], ['infusion', 'L'], ['infusion', 'P'], ['perla', 'C'], ['perla', 'L'], ['cesta', 'C'], ['canoa', 'L'], ['canoa', 'P']].forEach(([it, s], k) => {
    const n = cards.filter(c => c.item === it).length + 1;
    add({ id: 'O-' + it + '-' + n, name: items[it].name, suit: s, kind: 'objeto', item: it, cost: it === 'perla' || it === 'arpon' ? [s, s] : [s], vp: items[it].vp, text: 'Fabrica: ganas ' + items[it].vp + ' punto(s) y el objeto (' + items[it].name + ').' });
  });
  // efectos (27): 12 de 2 copias + 3 de 1
  const FX = [
    ['extraRoll', 'Alarido de Guerra', 'Carga de Marea', 'Como atacante con 3+ guerreros en el claro causas 1 impacto más.'],
    ['defenseArmor', 'Coraza de Lodo', 'Escudo de Nenúfar', 'Una vez por batalla, ignoras 1 impacto recibido.'],
    ['scoutMove', 'Vía de Tablones', 'Atajo del Barquero', 'En tu fase de día puedes hacer 1 movimiento extra una vez por turno.'],
    ['tradeRoute', 'Ruta de Trueque', 'Feria Flotante', 'Al fabricar un objeto, ganas 1 punto extra.'],
    ['bountyHunter', 'Rastreadora', 'Acechadora', 'Si retiras 2 o más guerreros en una batalla ganas 1 punto.'],
    ['savingsDraw', 'Despensa Honda', 'Hallazgo de Marea', 'En la noche robas 1 carta más.'],
    ['fieldCraft', 'Manos Diestras', 'Taller al Paso', 'Una vez por turno fabricas gastando 1 pieza menos (mínimo 1).'],
    ['ferry', 'Balsero Amigo', 'Remos Largos', 'Tus guerreros cruzan los canales sin canoa.'],
    ['tax', 'Peaje de Juncos', 'Diezmo de Pozas', 'Al construir un edificio o colocar un eco ganas 1 punto una vez por turno.'],
    ['spies', 'Oídos en el Juncal', 'Libélula Espía', 'Una vez por turno miras la mano de otro jugador (en privado).'],
    ['stockpile', 'Alforja Ancha', 'Almacén de Barro', 'Tu límite de mano es 6.'],
    ['sabotage', 'Soplo de Discordia', 'Nido de Avispas', 'Una vez por turno otro jugador con más de 3 cartas descarta 1 al azar.'],
    ['inspire', 'Canto de Reclutas', null, 'Una vez por turno colocas 1 guerrero en un claro que dominas.'],
    ['ambushProof', 'Paso Ligero', null, 'Como atacante ignoras las emboscadas.'],
    ['cover', 'Muro de Carrizo', null, 'Los claros donde tengas un edificio y dominio no pueden ser atacados por quien tenga menos guerreros allí.'],
  ];
  const fxList = []; FX.forEach(([fx, a, b, text]) => { fxList.push([fx, a, text, 1]); if (b) fxList.push([fx, b, text, 2]); });
  const sc = ['L', 'P', 'C'];
  fxList.forEach(([fx, name, text, k], i) => {
    const s = i < 24 ? sc[i % 3] : '*';
    add({ id: 'X-' + fx + '-' + k, name, suit: s, kind: 'efecto', fx, cost: s === '*' ? ['*', '*'] : (i % 2 ? [s] : [s, s]), text });
  });
  // dominio (4)
  [['L', 'Dominio de las Libélulas'], ['P', 'Dominio de los Peces'], ['C', 'Dominio de los Caracoles'], ['*', 'Dominio del Delta']].forEach(([s, n]) => add({ id: 'D-' + (s === '*' ? 'W' : s), name: n, suit: s, kind: 'dominio', cost: [], text: s === '*' ? 'Activar: gasta 10 puntos para ganar la partida si dominas 3 claros cualquiera.' : 'Activar: si dominas 3 claros de ' + SUITS[s].name.toLowerCase() + ', ganas la partida.' }));

  /* ---------- facciones ---------- */
  const factions = {
    gremio: { id: 'gremio', name: 'Gremio del Remanso', short: 'Gremio', species: 'nutrias', color: '#d9822b', ink: '#7a3d0a', piece: 'nutria', warriors: 25,
      blurb: 'Constructoras del delta: levantan presas, telares y madrigueras y acumulan junco.',
      buildings: { presa: { n: 6, name: 'Presa' }, telar: { n: 6, name: 'Telar' }, madriguera: { n: 6, name: 'Madriguera' } }, tokens: { junco: 8, casa: 1 },
      track: { cost: [0, 1, 2, 3, 3, 4], vp: { presa: [0, 1, 2, 3, 4, 5], telar: [0, 2, 2, 3, 4, 5], madriguera: [0, 1, 2, 3, 4, 5] }, drawBonus: [0, 1, 1, 1, 2, 2] }, actions: 3, startClearing: 'c1' },
    garzas: { id: 'garzas', name: 'Casa de las Garzas', short: 'Garzas', species: 'garzas', color: '#3f74b8', ink: '#1d3c66', piece: 'garza', warriors: 20,
      blurb: 'Dinastía que gobierna por Mandato: si falla, cae en Tumulto.',
      buildings: { nido: { n: 7, name: 'Nido' } }, tokens: {}, track: { vp: [0, 0, 1, 2, 3, 4, 5], draw: [0, 1, 1, 1, 2, 2, 3], craft: [0, 1, 1, 2, 2, 3, 3] },
      columns: ['reclutar', 'mover', 'batalla', 'construir'], startClearing: 'c12', consejeras: 2 },
    coro: { id: 'coro', name: 'Coro de las Ranas', short: 'Coro', species: 'ranas', color: '#58a64a', ink: '#24501d', piece: 'rana', warriors: 10,
      blurb: 'Pueblo cantor que crece con ecos de simpatía y estalla en alborotos.',
      buildings: { charca: { n: 3, name: 'Charca' } }, tokens: { eco: 10 }, track: { ecoVp: [0, 0, 0, 1, 1, 1, 2, 2, 3, 4], ecoCost: [1, 1, 1, 2, 2, 2, 3, 3, 3, 3] }, supporterCap: 5 },
    peregrino: { id: 'peregrino', name: 'Peregrino del Cañaveral', short: 'Peregrino', species: 'tortuga', color: '#8a6fb0', ink: '#43305f', piece: 'tortuga', warriors: 0,
      blurb: 'Viajero solitario que ayuda, comercia o ataca según sus relaciones.', bag: 6, relations: ['gremio', 'garzas', 'coro'] },
  };
  const leaders = [
    { id: 'arquitecta', name: 'La Arquitecta', bans: 'batalla', text: 'Gobierna sin batallas; mueve sin pagar al claro de un nido.' },
    { id: 'cantora', name: 'La Cantora', bans: 'reclutar', text: 'No recluta; gana 1 punto cada vez que gana una batalla.' },
    { id: 'tirana', name: 'La Tirana', bans: 'mover', text: 'No mueve; construir da 1 punto extra.' },
    { id: 'capitana', name: 'La Capitana', bans: 'construir', text: 'No construye; como atacante usa el dado mayor +1 (máx. 3).' },
  ];
  const profiles = [
    { id: 'tortuga', name: 'Tortuga barquera', items: ['zancos', 'arpon', 'farol', 'canoa'], skill: 'refugio', text: 'Al dormir en un juncal repara 1 objeto más.' },
    { id: 'rata', name: 'Rata buscavidas', items: ['zancos', 'cerbatana', 'cesta', 'arpon'], skill: 'hurto', text: 'Una vez por turno toma 1 carta al azar de una facción en su claro.' },
    { id: 'castor', name: 'Castor remendón', items: ['zancos', 'mazo', 'farol', 'infusion'], skill: 'remiendo', text: 'Repara objetos sin gastar acción una vez por turno.' },
  ];

  const characters = Object.values(factions).map(f => ({ id: f.id, name: f.name, color: f.color }));
  const help = [
    { t: 'Objetivo', b: 'Llega a 30 puntos antes que los demás, o activa una carta de Dominio. Cada facción puntúa de forma distinta.' },
    { t: 'El mapa', b: 'Doce claros unidos por senderos. Un claro lo domina quien tiene más piezas (guerreros y edificios). Muévete saliendo o entrando a claros que dominas.' },
    { t: 'Combate', b: 'El atacante tira dos dados de 0 a 3 y usa el mayor; el defensor, el menor. Cada impacto retira una pieza. Si el defensor no tiene guerreros, recibe un impacto extra. Puedes jugar emboscadas desde la mano.' },
    { t: 'Cartas', b: 'Fabrica cartas gastando piezas de fabricación de su palo. Los objetos dan puntos; los efectos son permanentes. Límite de mano: 5.' },
    { t: 'Turno', b: 'Amanecer, Día y Noche. Cada facción tiene su propia hoja con las acciones disponibles en cada fase.' },
  ];
  const forbidden = ['root', 'marquise', 'eyrie', 'woodland', 'vagabond', 'corvid', 'riverfolk', 'lizard', 'duchy', 'wehrle', 'ferrin', 'leder', 'ranger', 'thief', 'tinker', 'sawmill', 'workshop', 'recruiter', 'roost', 'vizier', 'decree', 'sympathy', 'supporter', 'outrage', 'satchel', 'fox', 'rabbit', 'mouse', 'zorro', 'conejo', 'ratón', 'raton', 'gato', 'marquesa'];

  return {
    id: 'delta-de-juncos', name: 'Delta de Juncos', win: 30, handLimit: 5, startHand: 3, dice: [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3],
    suits: SUITS, map: { clearings, paths, rivers, juncales }, items, cards, factions, leaders, profiles, characters, help, forbidden,
    leaderAliases: {}, relationSteps: [0, 1, 2, 3],
  };
})();
if (typeof module !== 'undefined') module.exports = DATA;
