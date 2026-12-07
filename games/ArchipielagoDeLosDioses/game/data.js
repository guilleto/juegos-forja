// Archipiélago de los Dioses — datos de contenido (original). Script plano.
const DATA = (() => {
  const TAU = Math.PI * 2;
  const r1 = (n) => Math.round(n * 10) / 10;

  // ---------- generador de mapas HEXAGONALES (simétricos por rotación de 60°) ----------
  // Cada casilla de mar = 1 hexágono; cada isla = 1-3 hexágonos contiguos. Coordenadas axiales (q,r), hexágono "pointy-top".
  // 6 sectores en molinillo alrededor de un hexágono central; los jugadores ocupan sectores "de inicio", el resto son neutrales.
  // La adyacencia (isla-mar, mar-mar) se DERIVA de los vecinos hexagonales: las reglas no cambian.
  const HD = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const SQ3 = Math.sqrt(3), r2 = (n) => Math.round(n * 100) / 100;
  const hpos = (q, r) => [r2(SQ3 * (q + r / 2)), r2(1.5 * r)];
  // plantilla de un sector: [anillo, índice, tipo]; tipos: '.' mar, 'a' isla grande (2 hex), 'b' isla pequeña, 'n' isla neutral
  const WEDGE = [[1, 0, '.'], [2, 0, '.'], [2, 1, 'b'], [3, 0, 'a'], [3, 1, '.'], [3, 2, '.'], [4, 0, 'a'], [4, 1, '.'], [4, 2, 'n'], [4, 3, '.']];   // buscada por programa: mares conexos, islas sin contacto entre sí
  function hexMap(o) {
    const cells = new Map(); const put = (q, r, c) => cells.set(q + ',' + r, Object.assign({ q, r }, c));
    const isStart = (k) => o.startSectors.includes(k), has = (k) => !o.sectors || o.sectors.includes(k);
    for (let k = 0; k < 6; k++) {
      const a = HD[k], d = HD[(k + 2) % 6];
      WEDGE.forEach(([ring, j, t]) => {
        if (!has(k) && ring > 1) return; const q = ring * a[0] + j * d[0], r = ring * a[1] + j * d[1];
        if (t === '.' || (t === 'b' && !isStart(k) && o.dropB)) put(q, r, { sea: true }); else put(q, r, { sea: false, grp: t + k });
      });
    }
    if (o.center) put(0, 0, { sea: false, grp: 'c' }); else put(0, 0, { sea: true });
    // nombres y atributos
    const names = o.names; let ni = 0; const nm = () => names[ni++ % names.length];
    const meta = {}, order = [];
    for (let k = 0; k < 6; k++) if (has(k)) ['a', 'b', 'n'].forEach((t) => { const id = t + k; if ([...cells.values()].some((c) => c.grp === id)) order.push(id); });
    if (o.center) order.push('c');
    order.forEach((id) => {
      const t = id[0], k = +id.slice(1), st = isStart(k), P = st ? o.pStart : o.pFree;
      if (t === 'a') meta[id] = { slots: 3, prosperity: P.a };
      else if (t === 'b') meta[id] = { slots: st ? 3 : 2, prosperity: P.b };
      else if (t === 'n') meta[id] = { slots: st ? 2 : 3, prosperity: P.n };
      else meta[id] = { slots: 4, prosperity: o.center.p };
      meta[id].name = nm();
    });
    // zonas
    const seaId = (c) => 'm' + (c.q + 6) + '_' + (c.r + 6); const key = (q, r) => q + ',' + r;
    const zoneOf = (c) => (c.sea ? seaId(c) : c.grp);
    const nb = (c) => HD.map(([dq, dr]) => cells.get(key(c.q + dq, c.r + dr))).filter(Boolean);
    const islands = order.map((id) => ({ id, name: meta[id].name, hexes: [], slots: meta[id].slots, prosperity: meta[id].prosperity, radius: 1.0, pos: [0, 0], seas: [] }));
    const isl = {}; islands.forEach((i) => (isl[i.id] = i));
    const seas = []; const sea = {};
    cells.forEach((c) => {
      if (c.sea) { const s = { id: seaId(c), hexes: [[c.q, c.r]], pos: hpos(c.q, c.r), adj: [] }; seas.push(s); sea[s.id] = s; }
      else if (isl[c.grp]) isl[c.grp].hexes.push([c.q, c.r]);
    });
    islands.forEach((i) => { const m = i.hexes.reduce((a, h) => [a[0] + h[0] / i.hexes.length, a[1] + h[1] / i.hexes.length], [0, 0]); i.pos = hpos(m[0], m[1]); });
    cells.forEach((c) => nb(c).forEach((n) => {
      if (c.sea && n.sea) { const A = sea[zoneOf(c)], B = zoneOf(n); if (!A.adj.includes(B)) A.adj.push(B); }
      else if (!c.sea && n.sea) { const I = isl[c.grp]; if (I && !I.seas.includes(zoneOf(n))) I.seas.push(zoneOf(n)); }
    }));
    islands.forEach((i) => i.seas.sort()); seas.forEach((s) => s.adj.sort());
    // salidas: la isla grande y la pequeña de cada sector de inicio; 2 flotas en mares junto a ellas
    const starts = [];
    o.startSectors.forEach((k) => {
      const A = isl['a' + k], B = isl['b' + k]; const cand = A.seas.slice().sort((x, y) => (B.seas.includes(y) ? 1 : 0) - (B.seas.includes(x) ? 1 : 0) || (x < y ? -1 : 1));
      starts.push({ islands: [A.id, B.id], fleets: cand.slice(0, 2) });
    });
    const startIsl = new Set(starts.flatMap((s) => s.islands));
    return { hex: true, islands, seas, starts, neutral: islands.map((i) => i.id).filter((id) => !startIsl.has(id)) };
  }

  const POOL = ['Amarantis', 'Cerinthe', 'Dorilea', 'Eleussa', 'Fyllora', 'Helikona', 'Ionaris', 'Lethora', 'Mirtalis', 'Naxara',
    'Rhodana', 'Selenia', 'Tiriana', 'Zefiria', 'Anemora', 'Boreyda', 'Kalydra', 'Orestea', 'Palmiria', 'Tessalora',
    'Vasilea', 'Xanthora', 'Yalissa', 'Omiklea', 'Piraxa', 'Delmira', 'Sifnora', 'Karyssa', 'Melianthe', 'Aurelis'];
  const rot = (n) => POOL.slice(n).concat(POOL.slice(0, n));
  const P0 = { a: 1, b: 0, n: 0 };

  const maps = {
    // 2 jugadores: sectores 0 y 3 de inicio (simetría de 180°), 1 y 4 neutrales con riqueza; 2 y 5 vacíos. Prosperidad total 6.
    '2': hexMap({ sectors: [0, 1, 3, 4], startSectors: [0, 3], dropB: true, names: rot(0), pStart: { a: 1, b: 0, n: 0 }, pFree: { a: 1, b: 0, n: 1 }, center: { p: 0 } }),
    // 3 jugadores: inicios en 0, 2 y 4 (simetría de 120°), neutrales 1, 3 y 5. Prosperidad total 7.
    '3': hexMap({ startSectors: [0, 2, 4], dropB: true, names: rot(7), pStart: { a: 1, b: 0, n: 0 }, pFree: { a: 0, b: 0, n: 1 }, center: { p: 1 } }),
    // 4 jugadores: inicios en 0, 1, 3 y 4; sectores 2 y 5 neutrales sin prosperidad. Prosperidad total 9.
    '4': hexMap({ startSectors: [0, 1, 3, 4], dropB: false, names: rot(14), pStart: { a: 1, b: 0, n: 1 }, pFree: { a: 0, b: 0, n: 0 }, center: { p: 1 } }),
    // 5 jugadores: inicios en 0..4, sector 5 neutral, sin isla central (mar abierto). Prosperidad total 10.
    '5': hexMap({ startSectors: [0, 1, 2, 3, 4], dropB: false, names: rot(21), pStart: { a: 1, b: 0, n: 1 }, pFree: { a: 0, b: 0, n: 0 }, center: null })
  };

  const cr = (id, name, count, figure, text, flavor, effect) => ({ id, name, count, figure, text, flavor, effect });
  const CU = 'Cuándo: al invocarla. ';

  return {
    cities: [
      { id: 'halcyra', name: 'Halcyra', color: '#e8453c', motto: 'Donde el viento dicta la ley.' },
      { id: 'meridea', name: 'Meridea', color: '#f5c542', motto: 'Oro al alba, gloria al ocaso.' },
      { id: 'tirsia', name: 'Tirsia', color: '#4fc26b', motto: 'Raíz firme, vela alta.' },
      { id: 'dorisea', name: 'Dorisea', color: '#b46be6', motto: 'Lo que el mar calla, nosotros lo recordamos.' },
      { id: 'lysandra', name: 'Lysandra', color: '#f28a2e', motto: 'La última isla también es un reino.' }
    ],

    gods: [
      { id: 'poseidon', name: 'Poseidón', title: 'Señor de las Mareas',
        text: 'Flota: 1 gratis (la 2.ª cuesta 1 oro, la 3.ª 2 y la 4.ª 3), en mares junto a tus islas. Puerto: construirlo cuesta 2 oro. Mover flotas: 1 oro por movimiento (hasta 3 espacios).' },
      { id: 'ares', name: 'Ares', title: 'Dios de la Guerra',
        text: 'Tropa: 1 gratis (la 2.ª cuesta 2 oro, la 3.ª 3 y la 4.ª 4), en tus islas. Fortaleza: construirla cuesta 2 oro. Mover tropas: 1 oro por movimiento, por cadenas de tus flotas.' },
      { id: 'zeus', name: 'Zeus', title: 'Padre del Rayo',
        text: 'Sacerdote: 1 gratis (un 2.º cuesta 4 oro). Templo: construirlo cuesta 2 oro. Cambiar criatura: 1 oro para descartar una de la pista y reponerla.' },
      { id: 'atenea', name: 'Atenea', title: 'Dama de la Sabiduría',
        text: 'Filósofo: 1 gratis (un 2.º cuesta 4 oro). Universidad: construirla cuesta 2 oro. Con 4 filósofos se funda una Metrópolis.' },
      { id: 'apolo', name: 'Apolo', title: 'Señor de la Luz',
        text: 'Ofrenda gratis y admite a varios jugadores. Ganas 4 oro si tienes 1 sola isla (o ninguna), o 1 oro si tienes más. El primero en llegar pone además 1 marcador de prosperidad en una isla suya.' }
    ],

    maps,

    creatures: [
      cr('cr_minotauro', 'Toro de Bronce del Laberinto', 1, false, CU + 'Objetivo: una isla con tropas enemigas. Efecto: el Toro de Bronce elimina 2 tropas enemigas de esa isla.', 'Nadie ha vuelto de su laberinto para quejarse.', { kind: 'killTroops', n: 2 }),
      cr('cr_centauro', 'Centauro Arquero', 1, false, CU + 'Objetivo: una isla con tropas enemigas. Efecto: elimina 1 tropa enemiga de esa isla.', 'Dispara antes de que oigas el galope.', { kind: 'killTroops', n: 1 }),
      cr('cr_sirenas', 'Sirenas del Cabo Hueco', 1, false, CU + 'Objetivo: un mar con flotas enemigas. Efecto: hunden 2 flotas enemigas de ese mar.', 'Su canto es hermoso. Tu casco, menos.', { kind: 'sinkFleets', n: 2 }),
      cr('cr_harpias', 'Harpías Ladronas', 1, false, CU + 'Objetivo: un jugador rival. Efecto: le robas 3 oro.', 'Vuelan bajo y cuentan monedas mejor que tú.', { kind: 'stealGold', n: 3 }),
      cr('cr_esfinge', 'Esfinge de los Acertijos', 1, false, CU + 'Objetivo: un jugador rival con filósofos. Efecto: le robas 1 filósofo.', 'Quien falla el acertijo se queda sin sabio.', { kind: 'stealPhilosopher' }),
      cr('cr_satiro', 'Sátiro Embaucador', 1, false, CU + 'Objetivo: un jugador rival con sacerdotes. Efecto: le robas 1 sacerdote.', 'Con vino y flauta convence a cualquier oficiante.', { kind: 'stealPriest' }),
      cr('cr_talos', 'Talos de Bronce', 1, false, CU + 'Objetivo: una isla con un edificio (no Metrópolis). Efecto: destruyes 1 edificio de esa isla.', 'Camina la costa y no le importa lo que pisa.', { kind: 'destroyBuilding' }),
      cr('cr_pegaso', 'Pegaso Mensajero', 1, false, CU + 'Objetivo: una isla propia con tropas y cualquier isla de destino. Efecto: mueves hasta 3 tropas por el aire, sin flotas; si hay enemigos, hay batalla.', 'Cruza el mar sin mojarse las alas.', { kind: 'airlift', n: 3 }),
      cr('cr_mirmidones', 'Mirmidones del Alba', 1, false, CU + 'Objetivo: tus islas. Efecto: colocas 2 tropas gratis en tus islas.', 'Salen de las hormigas cuando el sol sube.', { kind: 'recruit', troops: 2 }),
      cr('cr_nereida', 'Nereida Seductora', 1, false, CU + 'Objetivo: un mar con flotas enemigas. Efecto: cambias 1 flota enemiga de ese mar por una tuya.', 'Una sonrisa y el capitán cambia de bandera.', { kind: 'convertFleet' }),
      cr('cr_forjadores', 'Cíclopes Forjadores', 1, false, CU + 'Objetivo: una isla propia con casilla de edificio libre. Efecto: colocas gratis 1 edificio de tu elección.', 'Un solo ojo, mil martillazos, ninguna queja.', { kind: 'freeBuilding' }),
      cr('cr_moiras', 'Las Moiras', 1, false, CU + 'Objetivo: los dioses. Efecto: antes de la próxima subasta, los dioses se barajan de nuevo.', 'Tres hilos, una tijera y mucho humor negro.', { kind: 'reshuffleGods' }),
      cr('cr_hidra', 'Hidra de las Mareas', 1, true, CU + 'Objetivo: un mar. Efecto: la Hidra se queda allí hasta el inicio del siguiente ciclo: ataca las flotas de ese mar y combate con fuerza 3 a quien entre.', 'Cortas una cabeza y el mar te devuelve dos.', { kind: 'seaBeast', strength: 3 }),
      cr('cr_medusa', 'Gorgona de Roca Gris', 1, true, CU + 'Objetivo: una isla. Efecto: hasta el inicio del siguiente ciclo, las tropas de esa isla no pueden moverse ni defender con bonos.', 'No mires. De verdad, no mires.', { kind: 'petrify' }),
      cr('cr_cerbero', 'Cerbero Guardián', 1, true, CU + 'Objetivo: una isla propia. Efecto: hasta el inicio del siguiente ciclo, tienes +2 en defensa terrestre en esa isla.', 'Tres cabezas, un solo mal humor.', { kind: 'guardian', bonus: 2 }),
      cr('cr_circe', 'Bruma de Circe', 1, true, CU + 'Objetivo: una isla. Efecto: hasta el inicio del siguiente ciclo, esa isla no puede ser atacada.', 'Quien desembarca sale convertido en cerdo o en turista.', { kind: 'wardIsle' }),
      cr('cr_escila', 'Escila y Caribdis', 1, true, CU + 'Objetivo: un mar. Efecto: hasta el inicio del siguiente ciclo, ninguna flota puede entrar ni salir de ese mar.', 'A un lado el remolino, al otro la mordida.', { kind: 'blockSea' })
    ],

    buildings: {
      puerto: { name: 'Puerto', text: 'Cuesta 2 oro (Poseidón). Da +1 a tus flotas que defienden en mares junto a esta isla.' },
      fortaleza: { name: 'Fortaleza', text: 'Cuesta 2 oro (Ares). Da +1 a tus tropas que defienden esta isla.' },
      templo: { name: 'Templo', text: 'Cuesta 2 oro (Zeus). Cada Templo que tengas baja en 1 el coste de invocar criaturas (mínimo 1), pero solo una vez por ciclo.' },
      universidad: { name: 'Universidad', text: 'Cuesta 2 oro (Atenea). Con las cuatro clases de edificio puedes fundar una Metrópolis.' },
      metropolis: { name: 'Metrópolis', text: 'Cuenta como los 4 edificios y da +1 de defensa. Tener 2 (3 en partidas de 2) al final de un ciclo gana la partida. Se transfiere al conquistar la isla.' }
    },

    texts: {
      lore: 'Cuando los dioses se cansaron de pelear entre sí, regalaron el mar a los mortales. Cinco ciudades-estado se reparten ahora un archipiélago de brumas y templos. Cada ciclo, sus señores ofrecen oro a los dioses y los dioses responden, a su capricho, con flotas, ejércitos, sabiduría... o con monstruos.',
      howTo: [
        'Objetivo: al final de un ciclo, poseer 2 Metrópolis (3 si son 2 jugadores). Si varios lo logran, gana quien tenga más oro.',
        '1. Criaturas: se repone la pista (coste 2, 3 y 4 oro): 1 carta en el ciclo 1, 2 en el ciclo 2 y 3 desde el ciclo 3.',
        '2. Dioses: se barajan los dioses sobre Apolo; Apolo siempre está disponible.',
        '3. Ingresos: cobras 1 oro por cada marcador de prosperidad de tus islas.',
        '4. Ofrendas: por turnos, pon tu marcador en un dios con una oferta mayor que la actual. A quien desplazas puja otra vez. Puedes superar solo lo que puedes pagar. Los sacerdotes rebajan 1 oro cada uno lo que pagas.',
        '5. Acciones: los dioses actúan en orden. El favorecido construye, recluta y mueve; en cualquier momento puede invocar criaturas pagando su coste (cada Templo resta 1, una vez por ciclo).',
        '6. Fin del ciclo: se comprueba si alguien ganó. El orden de ofrendas del ciclo siguiente se invierte: quien actuó último ofrece primero.',
        'Batalla: dado de 0, 0, 1, 1, 2, 3 más tus unidades más bonos del defensor. Pierde 1 unidad quien saca menos; en empate, ambos. No se puede atacar la última isla de un jugador salvo que esa conquista le dé la victoria a quien ataca.'
      ].join('\n')
    }
  };
})();
if (typeof window !== 'undefined') window.DATA = DATA;
if (typeof module !== 'undefined') module.exports = DATA;
