/* =====================================================================
   Archipiélago de los Dioses — reglas (lógica pura: corre en Node y en el navegador, sin DOM)
   · Azar solo con Forja.rng (G.seed / G.rs). Decisiones solo por el anfitrión H. Estado G = JSON puro.
   · Mapa = Forja.territory (islas 'land' y mares 'sea'); subasta = Forja.auction.openMulti; oro = Forja.economy;
     criaturas = Forja.cards; dado de batalla 0,0,1,1,2,3.
   · Una "vuelta de playTurn" es un paso: 'start'→'auction'→ un dios por paso ('act') → 'end'. Así el guardado es reanudable.
   · El oro (G.players[i].res.oro) es información PRIVADA: ver net.snapshot al final.
   ===================================================================== */
let G = null;
const RNG = Forja.rng(() => G);
const TR = Forja.territory, ECO = Forja.economy, AUC = Forja.auction;
const CARDS = () => Forja.cards.make(G, RNG);
const FACES = [0, 0, 1, 1, 2, 3];
const MAXU = 8, MARKS = 16;   // sacerdotes sin máximo (solo el stock de cartas)
const CITY = {}; DATA.cities.forEach(c => { CITY[c.id] = c; });
const CRE = {}; DATA.creatures.forEach(c => { CRE[c.id] = c; });
const GODNAME = {}; DATA.gods.forEach(g => { GODNAME[g.id] = g.name; });
const GOD_BUILD = { poseidon: 'puerto', ares: 'fortaleza', zeus: 'templo', atenea: 'universidad' };
const BTYPES = ['puerto', 'fortaleza', 'templo', 'universidad'];
const COST = { troop: [0, 2, 3, 4], fleet: [0, 1, 2, 3], priest: [0, 4], philo: [0, 4], build: 2, move: 1, swap: 1 };
const TRACK_COST = [2, 3, 4];
const Z = id => G.T.zones[id];
const isle = id => { const z = G.T.zones[id]; return !!z && z.kind === 'land'; };
const sea = id => { const z = G.T.zones[id]; return !!z && z.kind === 'sea'; };
const isles = () => Object.values(G.T.zones).filter(z => z.kind === 'land');
const seasAll = () => Object.values(G.T.zones).filter(z => z.kind === 'sea');
const P = i => G.players[i];
const gold = i => G.players[i].res.oro;
const ownIsles = seat => isles().filter(z => z.owner === seat);
const troopsAt = (id, seat) => TR.count(G.T, id, seat, 'tropa');
const fleetsAt = (id, seat) => TR.count(G.T, id, seat, 'flota');
const unitsOnMap = (seat, type) => Object.values(G.T.zones).reduce((a, z) => a + TR.count(G.T, z.id, seat, type), 0);
const reserve = (seat, type) => MAXU - unitsOnMap(seat, type);
const enemyFleetSeat = (id, seat) => TR.seatsIn(G.T, id).find(s => s !== seat && fleetsAt(id, s) > 0);
const figAt = (kind, id) => (G.figs || []).find(f => f.kind === kind && f.at === id);
const blocked = id => !!figAt('blockSea', id);
const petrified = id => !!figAt('petrify', id);
const warded = id => !!figAt('wardIsle', id);
const needMetro = () => G.players.length === 2 ? 3 : 2;
const metroCount = seat => ownIsles(seat).filter(z => z.data.metro).length;
const templeCount = seat => ownIsles(seat).reduce((a, z) => a + z.data.bld.filter(b => b === 'templo').length + (z.data.metro ? 1 : 0), 0);
const priestsOf = seat => P(seat).priests;
const nm = seat => P(seat).name;
const zn = id => (Z(id).data.name || id);
const incomeOf = seat => {
  let n = 0; ownIsles(seat).forEach(z => { n += (z.data.prosp || 0) + (z.data.mark || 0); });
  seasAll().forEach(z => { if (z.data.prosp && fleetsAt(z.id, seat) > 0 && TR.seatsIn(G.T, z.id).length === 1) n += z.data.prosp; });
  return n;
};
const kindOf = m => /invoca a /.test(m) ? 'creature' : /funda una Metr/.test(m) ? 'metro' : /Asalto|conquista|se retira|retira sus|aniquilad|bestia|toma posesi|elimina|hunde|destruye/.test(m) ? 'battle' : 'act';
function log(msg, p) { const e = Forja.log.add(G, H, msg, p); Forja.log.note(G, kindOf(msg), msg, { p: p == null ? -1 : p }); return e; }
const pubSnap = p => ({ isles: ownIsles(p.i).length, metro: metroCount(p.i), bld: ownIsles(p.i).reduce((a, z) => a + z.data.bld.length, 0), troops: unitsOnMap(p.i, 'tropa'), fleets: unitsOnMap(p.i, 'flota'), priests: p.priests, philos: p.philos });
let DIEFN = null;
const rollDie = () => DIEFN ? DIEFN() : FACES[RNG.int(FACES.length)];
const mv = (from, to, seat, n, type) => { TR.remove(G.T, from, seat, n, type); TR.add(G.T, to, seat, n, type); };

/* ---------- anfitrión por defecto (bots): preguntas propias + estándar ---------- */
const H = Forja.host.makeDefault([]);   // se completa abajo (eventos y preguntas)
const EVENTS = ['cycleStart', 'godTurn', 'bidPlaced', 'auctionEnd', 'unitsMoved', 'built', 'creatureUsed', 'apolloMark', 'battleOpen', 'battleRound', 'battleClose', 'cycleSummary', 'victory', 'metroFormed', 'stat', 'sync', 'fx', 'log'];

/* ======================= creación de partida ======================= */
function newGame(opts) {
  const n = opts.players.length;
  const map = opts.map || DATA.maps[String(n)];
  if (!map) throw new Error('no hay mapa para ' + n + ' jugadores');
  G = { v: 1, seed: 0, rs: 0, uid: 0, logN: 0, tn: 0, cycle: 0, cur: 0, phase: 'start', winner: null, tie: null,
    opts: { n, maxCycles: opts.maxCycles || 60 }, players: [], order: [], templeUsed: {}, T: null, figs: [], marks: MARKS, godsHidden: [], godsCarry: null, reshuffle: false,
    gods: [], auc: null, actSeq: [], actIdx: 0, turn: null, nextOrder: null, log: [], lastSummary: null, cycleLog: [], mapName: String(n) };
  Forja.seedState(G, opts.seed);
  const defs = [];
  map.islands.forEach(i => defs.push({ id: i.id, kind: 'land', adj: i.seas, data: { name: i.name, pos: i.pos, radius: i.radius, hexes: i.hexes, slots: i.slots, prosp: i.prosperity || 0, mark: 0, bld: [], metro: false } }));
  map.seas.forEach(s => defs.push({ id: s.id, kind: 'sea', adj: s.adj || [], data: { pos: s.pos, hexes: s.hexes, prosp: s.prosperity || 0 } }));
  G.T = TR.make(defs);
  const cities = DATA.cities.map(c => c.id);
  opts.players.forEach((pp, i) => {
    const c = CITY[pp.ch] || DATA.cities[i % DATA.cities.length];
    G.players.push({ i, name: pp.name || ('Jugador ' + (i + 1)), ch: c.id, color: c.color, res: { oro: opts.gold != null ? opts.gold : 5 }, priests: 0, philos: 0, markers: n === 2 ? 2 : 1 });
  });
  if (map.starts.length < n) throw new Error('el mapa no tiene salidas para ' + n);
  G.players.forEach(p => { const st = map.starts[p.i]; st.islands.forEach(id => { Z(id).owner = p.i; TR.add(G.T, id, p.i, 1, 'tropa'); }); st.fleets.forEach(id => TR.add(G.T, id, p.i, 1, 'flota')); });
  const deck = []; DATA.creatures.forEach(c => deck.push({ id: c.id, count: c.count || 1 }));
  CARDS().build('mit', deck);
  G.track = [null, null, null]; G.track[2] = CARDS().draw('mit');   // ciclo 1: una sola carta, en la casilla de 4
  // orden de ofrendas: un asiento por marcador (1 por jugador; a 2 jugadores se barajan los 4 marcadores)
  const mk = n === 2 ? 2 : 1; const mkr = []; for (let k = 0; k < mk; k++) G.players.forEach(p => mkr.push(p.i)); G.order = RNG.shuffle(mkr); G.cur = G.order[0];
  log('¡Comienza la partida! ' + G.players.map(p => p.name + ' (' + CITY[p.ch].name + ')').join(', ') + '.');
  return G;
}
function loadGame(g) { G = g; return G; }

/* ======================= criaturas: pista ======================= */
function fillTrack() { const c = CARDS(); for (let k = 0; k < 3; k++) if (!G.track[k]) G.track[k] = c.draw('mit'); }
/** Fin de ciclo de criaturas: se descarta la carta de la casilla de 2; las demás se desplazan hacia la de 2 sin dejar huecos
    y se roba en las casillas libres hasta tener `target` cartas (ciclo 1: 1, ciclo 2: 2, después 3). Con menos de 3 cartas ocupan las casillas más caras. */
function shiftTrack(target) {
  const c = CARDS(); target = Math.max(1, Math.min(3, target == null ? (G.cycle || 3) : target));
  if (G.track[0]) c.discard(G.track[0]);
  const keep = [G.track[1], G.track[2]].filter(Boolean).slice(0, target); const nt = [null, null, null]; const start = 3 - target;
  keep.forEach((card, k) => { nt[start + k] = card; });
  for (let k = start + keep.length; k < 3; k++) nt[k] = c.draw('mit');
  G.track = nt;
}
/** descuento de Templos aún disponible: cada Templo (y Metrópolis) rebaja como mucho una vez por ciclo */
const templeLeft = seat => Math.max(0, templeCount(seat) - ((G.templeUsed || {})[seat] || 0));
const invokeCost = (seat, slot) => Math.max(1, TRACK_COST[slot] - templeLeft(seat));
const trackCost = slot => invokeCost(G.turn ? G.turn.seat : G.cur, slot);

/* ======================= dioses del ciclo ======================= */
function pickGods() {
  const n = G.players.length; const all = ['poseidon', 'ares', 'zeus', 'atenea']; let vis, hid;
  if (n >= 5) { vis = RNG.shuffle(all.slice()); hid = []; G.godsCarry = null; }
  else if (n === 3) {
    if (G.godsCarry && G.godsCarry.length === 2 && !G.reshuffle) { vis = RNG.shuffle(G.godsCarry.slice()); hid = []; G.godsCarry = null; }
    else { const s = RNG.shuffle(all.slice()); vis = s.slice(0, 2); hid = s.slice(2); G.godsCarry = hid.slice(); }
  } else {
    if (G.godsCarry && G.godsCarry.length === 1 && !G.reshuffle) { const first = G.godsCarry[0]; const rest = RNG.shuffle(all.filter(x => x !== first)); vis = [first, rest[0], rest[1]]; hid = [rest[2]]; }
    else { const s = RNG.shuffle(all.slice()); vis = s.slice(0, 3); hid = s.slice(3); }
    G.godsCarry = hid.slice();
  }
  G.reshuffle = false; G.godsHidden = hid; G.gods = vis.concat(['apolo']);
}

/* ======================= comprobaciones ======================= */
function connectedChain(seat, from, to) {
  // seas con flota propia (no bloqueadas) conectadas entre sí, desde un mar junto a `from` hasta un mar junto a `to`
  const f = Z(from), t = Z(to); const start = f.adj.filter(s => fleetsAt(s, seat) > 0 && !blocked(s)); const seen = new Set(start); const q = start.slice();
  while (q.length) { const s = q.shift(); if (t.adj.includes(s)) return true; Z(s).adj.forEach(n => { if (!seen.has(n) && sea(n) && fleetsAt(n, seat) > 0 && !blocked(n)) { seen.add(n); q.push(n); } }); }
  return false;
}
function portBonus(seaId, seat) { return Z(seaId).adj.filter(isle).reduce((a, id) => { const z = Z(id); return a + (z.owner === seat ? z.data.bld.filter(b => b === 'puerto').length + (z.data.metro ? 1 : 0) : 0); }, 0); }
function fortBonus(id, seat) { const z = Z(id); if (z.owner !== seat || petrified(id)) return 0; let b = z.data.bld.filter(x => x === 'fortaleza').length + (z.data.metro ? 1 : 0); const g = figAt('guardian', id); if (g && g.seat === seat) b += g.bonus || 0; return b; }
function canAttackIsle(att, id) {
  const z = Z(id); if (warded(id)) return 'una bruma protege la isla';
  if (z.owner != null && z.owner !== att) {
    const mine = ownIsles(z.owner); if (mine.length === 1 && mine[0].id === id) { const after = metroCount(att) + (z.data.metro ? 1 : 0); if (after < needMetro()) return 'es la última isla de ' + nm(z.owner) + ' (solo se puede atacar si te da la victoria)'; }
  }
  return null;
}

/* ======================= validación de acciones ======================= */
/** Devuelve null si la acción es legal, o un texto con el motivo. Sirve a la interfaz y a las pruebas. */
function validateAct(seat, a) {
  if (!a || typeof a.kind !== 'string') return 'acción inválida';
  const T = G.turn; if (!T || T.seat !== seat) return 'no es tu turno';
  const god = T.god, p = P(seat), g = gold(seat);
  const chk = (cost) => cost > g ? 'no tienes oro suficiente (' + cost + ')' : null;
  switch (a.kind) {
    case 'end': return null;
    case 'recruitTroop': { if (god !== 'ares') return 'solo con Ares'; if (T.troops >= 4) return 'máximo 4 tropas por turno'; if (reserve(seat, 'tropa') < 1) return 'no te quedan tropas'; if (!isle(a.island) || Z(a.island).owner !== seat) return 'elige una de tus islas'; return chk(COST.troop[T.troops]); }
    case 'recruitFleet': { if (god !== 'poseidon') return 'solo con Poseidón'; if (T.fleets >= 4) return 'máximo 4 flotas por turno'; if (reserve(seat, 'flota') < 1) return 'no te quedan flotas'; if (!sea(a.sea)) return 'elige un mar'; if (!Z(a.sea).adj.some(id => isle(id) && Z(id).owner === seat)) return 'el mar debe tocar una de tus islas'; if (blocked(a.sea)) return 'un monstruo bloquea ese mar'; if (enemyFleetSeat(a.sea, seat) != null) return 'hay flotas enemigas'; return chk(COST.fleet[T.fleets]); }
    case 'priest': { if (god !== 'zeus') return 'solo con Zeus'; if (T.priest >= 2) return 'máximo 2 sacerdotes por turno'; return chk(COST.priest[T.priest]); }
    case 'philo': { if (god !== 'atenea') return 'solo con Atenea'; if (T.philo >= 2) return 'máximo 2 filósofos por turno'; if (p.philos >= 4) return 'ya tienes 4 filósofos'; return chk(COST.philo[T.philo]); }
    case 'build': {
      const need = GOD_BUILD[god]; if (!need) return 'este dios no construye'; if (a.type !== need) return 'con ' + GODNAME[god] + ' se construye ' + need;
      if (!isle(a.island) || Z(a.island).owner !== seat) return 'elige una de tus islas'; const z = Z(a.island); if (z.data.bld.length >= z.data.slots) return 'la isla no tiene casillas libres'; return chk(COST.build);
    }
    case 'moveFleets': {
      if (god !== 'poseidon') return 'solo con Poseidón'; if (!sea(a.from)) return 'mar de origen inválido'; const n = a.n | 0; if (n < 1 || n > fleetsAt(a.from, seat)) return 'no tienes tantas flotas allí';
      if (!Array.isArray(a.steps) || a.steps.length < 1 || a.steps.length > 3) return 'de 1 a 3 pasos'; if (blocked(a.from)) return 'un monstruo bloquea el mar de origen';
      let cur = a.from, carry = n; const sim = {}; const cnt = id => (id in sim) ? sim[id] : fleetsAt(id, seat); sim[cur] = cnt(cur) - carry;
      for (let k = 0; k < a.steps.length; k++) {
        const st = a.steps[k]; if (!sea(st.to) || !Z(cur).adj.includes(st.to)) return 'el paso ' + (k + 1) + ' no es adyacente'; if (blocked(st.to)) return 'un monstruo bloquea ese mar';
        const en = enemyFleetSeat(st.to, seat); sim[st.to] = cnt(st.to) + carry;
        if (en != null) { if (k !== a.steps.length - 1) return 'entrar donde hay flotas enemigas detiene el movimiento'; break; }
        if (k < a.steps.length - 1) { const nn = st.n == null ? carry : st.n | 0; if (nn < 1 || nn > sim[st.to]) return 'grupo inválido en el paso ' + (k + 1); sim[st.to] -= nn; carry = nn; }
        cur = st.to;
      }
      return chk(COST.move);
    }
    case 'moveTroops': {
      if (god !== 'ares') return 'solo con Ares'; if (!isle(a.from) || !isle(a.to) || a.from === a.to) return 'islas inválidas'; if (Z(a.from).owner !== seat) return 'la isla de origen no es tuya';
      const n = a.n | 0; if (n < 1 || n > troopsAt(a.from, seat)) return 'no tienes tantas tropas allí'; if (petrified(a.from)) return 'una criatura petrificó las tropas de esa isla';
      if (!connectedChain(seat, a.from, a.to)) return 'no hay una cadena de tus flotas entre las islas';
      if (Z(a.to).owner !== seat) { const e = canAttackIsle(seat, a.to); if (e) return e; if (unitsOnMap(seat, 'tropa') < 0) return 'x'; }
      return chk(COST.move);
    }
    case 'swap': { if (god !== 'zeus') return 'solo con Zeus'; if (!(a.slot >= 0 && a.slot <= 2) || !G.track[a.slot]) return 'espacio vacío'; return chk(COST.swap); }
    case 'invoke': {
      const s = a.slot; if (!(s >= 0 && s <= 2) || !G.track[s]) return 'espacio vacío'; const c = CRE[G.track[s].id]; const cost = invokeCost(seat, s); const e = chk(cost); if (e) return e;
      return effectCheck(seat, c, a.p || {});
    }
  }
  return 'acción desconocida';
}

/* ======================= efectos de criaturas ======================= */
const isOther = (seat, x) => Number.isInteger(x) && x >= 0 && x < G.players.length && x !== seat;
function effectCheck(seat, c, p) {
  const e = c.effect, k = e.kind;
  switch (k) {
    case 'killTroops': return isle(p.island) && Z(p.island).owner != null && Z(p.island).owner !== seat && troopsAt(p.island, Z(p.island).owner) > 0 ? null : 'elige una isla con tropas enemigas';
    case 'sinkFleets': return sea(p.sea) && enemyFleetSeat(p.sea, seat) != null ? null : 'elige un mar con flotas enemigas';
    case 'stealGold': return isOther(seat, p.target) ? null : 'elige a otro jugador';
    case 'stealPriest': return isOther(seat, p.target) && P(p.target).priests > 0 ? null : 'elige a un jugador con sacerdotes';
    case 'stealPhilosopher': return isOther(seat, p.target) && P(p.target).philos > 0 ? null : 'elige a un jugador con filósofos';
    case 'destroyBuilding': { if (!isle(p.island) || Z(p.island).owner == null || Z(p.island).owner === seat) return 'elige una isla enemiga con edificios'; return Z(p.island).data.bld.includes(p.type) ? null : 'esa isla no tiene ese edificio'; }
    case 'freeBuilding': { if (!isle(p.island) || Z(p.island).owner !== seat) return 'elige una de tus islas'; if (!BTYPES.includes(p.type)) return 'elige un edificio'; const z = Z(p.island); return z.data.bld.length < z.data.slots ? null : 'sin casillas libres'; }
    case 'airlift': {
      if (!isle(p.from) || Z(p.from).owner !== seat) return 'elige una de tus islas de origen'; if (!isle(p.to) || p.to === p.from) return 'elige la isla de destino'; const n = p.n | 0; if (n < 1 || n > Math.min(e.n || 1, troopsAt(p.from, seat))) return 'cantidad de tropas inválida';
      if (petrified(p.from)) return 'tropas petrificadas'; if (Z(p.to).owner !== seat) { const er = canAttackIsle(seat, p.to); if (er) return er; } return null;
    }
    case 'recruit': {
      const ts = p.troops || [], fs = p.fleets || [];
      if (ts.length > (e.troops || 0) || fs.length > (e.fleets || 0)) return 'demasiadas unidades'; if (!ts.length && !fs.length) return 'elige dónde colocar';
      if (ts.length > reserve(seat, 'tropa') || fs.length > reserve(seat, 'flota')) return 'sin unidades en reserva';
      for (const id of ts) if (!isle(id) || Z(id).owner !== seat) return 'las tropas van a tus islas';
      for (const id of fs) if (!sea(id) || !Z(id).adj.some(x => isle(x) && Z(x).owner === seat) || blocked(id) || enemyFleetSeat(id, seat) != null) return 'las flotas van a mares libres junto a tus islas'; return null;
    }
    case 'convertFleet': return sea(p.sea) && enemyFleetSeat(p.sea, seat) != null && reserve(seat, 'flota') > 0 && !blocked(p.sea) ? null : 'elige un mar con flotas enemigas (y flotas en reserva)';
    case 'reshuffleGods': return null;
    case 'wardIsle': return isle(p.island) ? null : 'elige una isla';
    case 'blockSea': return sea(p.sea) ? null : 'elige un mar';
    case 'guardian': return isle(p.island) && Z(p.island).owner === seat ? null : 'elige una de tus islas';
    case 'seaBeast': return sea(p.sea) ? null : 'elige un mar';
    case 'petrify': return isle(p.island) ? null : 'elige una isla';
  }
  return 'efecto desconocido';
}
async function effectRun(seat, c, p) {
  const e = c.effect, k = e.kind;
  switch (k) {
    case 'killTroops': { const o = Z(p.island).owner; const n = Math.min(e.n, troopsAt(p.island, o)); TR.remove(G.T, p.island, o, n, 'tropa'); log(c.name + ' elimina ' + n + ' tropa(s) de ' + nm(o) + ' en ' + zn(p.island) + '.', seat); await H.fx({ kind: 'kill', at: p.island, n }); break; }
    case 'sinkFleets': { const o = enemyFleetSeat(p.sea, seat); const n = Math.min(e.n, fleetsAt(p.sea, o)); TR.remove(G.T, p.sea, o, n, 'flota'); log(c.name + ' hunde ' + n + ' flota(s) de ' + nm(o) + '.', seat); await H.fx({ kind: 'sink', at: p.sea, n }); break; }
    case 'stealGold': { const n = Math.min(e.n, gold(p.target)); ECO.transfer(P(p.target), P(seat), 'oro', n); log(c.name + ' le roba oro a ' + nm(p.target) + '.', seat); H.stat(seat); H.stat(p.target); break; }
    case 'stealPriest': P(p.target).priests--; P(seat).priests++; log(c.name + ' roba un sacerdote a ' + nm(p.target) + '.', seat); break;
    case 'stealPhilosopher': P(p.target).philos--; P(seat).philos = Math.min(4, P(seat).philos + 1); log(c.name + ' roba un filósofo a ' + nm(p.target) + '.', seat); await checkMetropolis(seat); break;
    case 'destroyBuilding': { const b = Z(p.island).data.bld; b.splice(b.indexOf(p.type), 1); log(c.name + ' destruye ' + p.type + ' en ' + zn(p.island) + '.', seat); await H.fx({ kind: 'destroy', at: p.island }); break; }
    case 'freeBuilding': Z(p.island).data.bld.push(p.type); log(c.name + ' levanta ' + p.type + ' gratis en ' + zn(p.island) + '.', seat); await H.built({ island: p.island, type: p.type, seat }); await checkMetropolis(seat); break;
    case 'airlift': { const n = p.n | 0; await moveGroup(seat, p.from, p.to, n, { air: true }); break; }
    case 'recruit': { (p.troops || []).forEach(id => TR.add(G.T, id, seat, 1, 'tropa')); (p.fleets || []).forEach(id => TR.add(G.T, id, seat, 1, 'flota')); log(c.name + ' aporta ' + ((p.troops || []).length + (p.fleets || []).length) + ' unidad(es) a ' + nm(seat) + '.', seat); await H.fx({ kind: 'recruit', at: (p.troops || p.fleets)[0] }); break; }
    case 'convertFleet': { const o = enemyFleetSeat(p.sea, seat); TR.remove(G.T, p.sea, o, 1, 'flota'); TR.add(G.T, p.sea, seat, 1, 'flota'); log(c.name + ' convierte una flota de ' + nm(o) + '.', seat); await H.fx({ kind: 'convert', at: p.sea });
      if (enemyFleetSeat(p.sea, seat) != null) await navalBattle(seat, o, p.sea, null, { noAttRetreat: true }); break; }
    case 'reshuffleGods': G.reshuffle = true; log(c.name + ': los dioses se barajarán de nuevo el próximo ciclo.', seat); break;
    case 'wardIsle': case 'blockSea': case 'petrify': case 'guardian': case 'seaBeast': {
      const at = p.island || p.sea; G.figs = G.figs.filter(f => !(f.kind === k && f.at === at)); G.figs.push({ u: Forja.uid(G), id: c.id, kind: k, at, seat, bonus: e.bonus || 0, strength: e.strength || 0 });
      log(c.name + ' se alza en ' + zn(at) + '.', seat); await H.fx({ kind: 'figure', at, id: c.id });
      if (k === 'seaBeast') await beastAttack(seat, at); break;
    }
  }
  H.sync();
}

/* ======================= batallas ======================= */
async function beastAttack(seat, seaId) {
  const f = figAt('seaBeast', seaId); const en = enemyFleetSeat(seaId, seat); if (!f || en == null) return;
  const da = rollDie(), db = rollDie(); const fl = fleetsAt(seaId, en);
  const tb = da + f.strength, tf = db + fl; let out = 'empate';
  if (tb > tf) { TR.remove(G.T, seaId, en, 1, 'flota'); out = 'la bestia hunde una flota'; } else if (tf > tb) { f.strength--; out = 'las flotas hieren a la bestia'; if (f.strength <= 0) G.figs = G.figs.filter(x => x !== f); } else { TR.remove(G.T, seaId, en, 1, 'flota'); f.strength--; out = 'ambos pierden'; if (f.strength <= 0) G.figs = G.figs.filter(x => x !== f); }
  log('La bestia marina ataca a ' + nm(en) + ' (' + (da + f.strength) + ' contra ' + tf + '): ' + out + '.', seat); await H.fx({ kind: 'beast', at: seaId });
}
async function beastSkirmish(att, seaId) {   // una flota entra en un mar con bestia ajena
  const f = figAt('seaBeast', seaId); if (!f || f.seat === att || fleetsAt(seaId, att) < 1) return;
  const da = rollDie(), db = rollDie(); const fl = fleetsAt(seaId, att); const tb = db + f.strength, tf = da + fl; let out;
  if (tb > tf) { TR.remove(G.T, seaId, att, 1, 'flota'); out = 'la bestia hunde una flota'; } else if (tf > tb) { f.strength--; out = 'la bestia es herida'; } else { TR.remove(G.T, seaId, att, 1, 'flota'); f.strength--; out = 'ambos pierden'; }
  if (f.strength <= 0) G.figs = G.figs.filter(x => x !== f);
  log('Las flotas de ' + nm(att) + ' se topan con la bestia marina: ' + out + '.', att); await H.fx({ kind: 'beast', at: seaId });
}
async function battleRounds(kind, att, def, where, o) {
  // o: {origin, getA(), getD(), bonusD(), type, remove(seat), retreatDef(), retreatAtt()}
  const B = { kind, at: where, att, def, round: 0, origin: o.origin };
  await H.battleOpen({ kind, at: where, att, def, origin: o.origin || null, aN: o.getA(), dN: o.getD(), bonus: o.bonusD() });
  let result = null; let guard = 0;
  while (guard++ < 300) {
    const aN = o.getA(), dN = o.getD(); const bonus = o.bonusD(); const da = rollDie(), dd = rollDie(); const ta = da + aN, td = dd + dN + bonus; let loser = 'tie';
    if (ta < td) { loser = 'att'; o.remove(att); } else if (td < ta) { loser = 'def'; o.remove(def); } else { o.remove(att); o.remove(def); }
    B.round++; const aN2 = o.getA(), dN2 = o.getD();
    log('Asalto ' + B.round + ' en ' + zn(where) + ': ' + nm(att) + ' ' + ta + ' (' + da + '+' + aN + ') contra ' + nm(def) + ' ' + td + ' (' + dd + '+' + dN + (bonus ? '+' + bonus : '') + ').', att);
    await H.battleRound({ kind, at: where, att, def, round: B.round, da, dd, aN, dN, bonus, ta, td, loser, aN2, dN2 });
    if (aN2 === 0 || dN2 === 0) { result = aN2 > 0 ? 'att' : dN2 > 0 ? 'def' : 'both'; break; }
    const rd = await o.retreatDef(); if (rd) { result = 'defRetreat'; B.dest = rd; break; }
    const ra = o.noAttRetreat ? null : await o.retreatAtt(); if (ra) { result = 'attRetreat'; B.dest = ra; break; }
  }
  return { result: result || 'def', B };
}
async function landBattle(att, def, id, from, o) {
  o = o || {}; const A = () => troopsAt(id, att), D = () => troopsAt(id, def);
  const r = await battleRounds('land', att, def, id, {
    origin: from, getA: A, getD: D, bonusD: () => fortBonus(id, def),
    remove: s => TR.remove(G.T, id, s, 1, 'tropa'),
    retreatDef: async () => {
      const opts = ownIsles(def).filter(z => z.id !== id && connectedChain(def, id, z.id)).map(z => z.id); if (!opts.length || D() < 1) return null;
      const ans = await H.retreat(def, { side: 'def', kind: 'land', at: id, options: opts }); if (ans == null || !opts.includes(ans)) return null;
      const n = D(); mv(id, ans, def, n, 'tropa'); log(nm(def) + ' se retira a ' + zn(ans) + '.', def); await H.unitsMoved({ kind: 'tropa', from: id, to: ans, n, seat: def, retreat: true }); return ans;
    },
    retreatAtt: async () => {
      if (!from || !isle(from) || Z(from).owner !== att) return null; const ans = await H.retreat(att, { side: 'att', kind: 'land', at: id, options: [from] }); if (ans !== from) return null;
      const n = A(); mv(id, from, att, n, 'tropa'); log(nm(att) + ' se retira a ' + zn(from) + '.', att); await H.unitsMoved({ kind: 'tropa', from: id, to: from, n, seat: att, retreat: true }); return from;
    },
  });
  await H.battleClose({ kind: 'land', at: id, result: r.result, att, def });
  if (r.result === 'att' || r.result === 'defRetreat') await conquer(att, id, def);
  else if (r.result === 'both') log('Ambos bandos quedan aniquilados: ' + nm(def) + ' conserva ' + zn(id) + ' con su marcador de territorio.', def);
  return r.result;
}
async function conquer(att, id, def) {
  const z = Z(id); z.owner = att; log(nm(att) + ' conquista ' + zn(id) + (z.data.metro ? ' y su Metrópolis' : '') + '.', att); await H.fx({ kind: 'conquer', at: id, seat: att });
  await checkMetropolis(att);
}
async function navalBattle(att, def, seaId, prevSea, o) {
  o = o || {}; const A = () => fleetsAt(seaId, att), D = () => fleetsAt(seaId, def);
  const r = await battleRounds('naval', att, def, seaId, {
    origin: prevSea, noAttRetreat: o.noAttRetreat, getA: A, getD: D, bonusD: () => portBonus(seaId, def),
    remove: s => TR.remove(G.T, seaId, s, 1, 'flota'),
    retreatDef: async () => {
      const opts = Z(seaId).adj.filter(s => sea(s) && !blocked(s) && (TR.seatsIn(G.T, s).length === 0 || fleetsAt(s, def) > 0 && enemyFleetSeat(s, def) == null)); if (!opts.length || D() < 1) return null;
      const ans = await H.retreat(def, { side: 'def', kind: 'naval', at: seaId, options: opts }); if (ans == null || !opts.includes(ans)) return null;
      const n = D(); mv(seaId, ans, def, n, 'flota'); log(nm(def) + ' retira sus flotas a otro mar.', def); await H.unitsMoved({ kind: 'flota', from: seaId, to: ans, n, seat: def, retreat: true }); return ans;
    },
    retreatAtt: async () => {
      if (!prevSea || blocked(prevSea) || enemyFleetSeat(prevSea, att) != null) return null; const ans = await H.retreat(att, { side: 'att', kind: 'naval', at: seaId, options: [prevSea] }); if (ans !== prevSea) return null;
      const n = A(); mv(seaId, prevSea, att, n, 'flota'); log(nm(att) + ' retira sus flotas.', att); await H.unitsMoved({ kind: 'flota', from: seaId, to: prevSea, n, seat: att, retreat: true }); return prevSea;
    },
  });
  await H.battleClose({ kind: 'naval', at: seaId, result: r.result, att, def });
  return r.result;
}
/** mueve n tropas de `from` a `to` (propia, vacía, ajena → batalla) */
async function moveGroup(seat, from, to, n, o) {
  o = o || {}; const dest = Z(to); const def = dest.owner; mv(from, to, seat, n, 'tropa');
  log(nm(seat) + ' ' + (o.air ? 'transporta por los aires' : 'mueve') + ' ' + n + ' tropa(s) de ' + zn(from) + ' a ' + zn(to) + '.', seat); await H.unitsMoved({ kind: 'tropa', from, to, n, seat, air: !!o.air });
  if (def === seat) return;
  if (def == null) { dest.owner = seat; log(nm(seat) + ' toma posesión de ' + zn(to) + '.', seat); await H.fx({ kind: 'conquer', at: to, seat }); await checkMetropolis(seat); return; }
  if (troopsAt(to, def) === 0) { await conquer(seat, to, def); return; }
  await landBattle(seat, def, to, from);
}

/* ======================= metrópolis ======================= */
async function checkMetropolis(seat) {
  let guard = 0;
  while (guard++ < 4) {
    const p = P(seat); const free = ownIsles(seat).filter(z => !z.data.metro);
    if (!free.length) { if (p.philos >= 4) { p.philos -= 4; log(nm(seat) + ' descarta 4 filósofos: no queda isla libre para otra Metrópolis.', seat); H.sync(); } return; }
    let way = null;
    if (p.philos >= 4) way = 'intelectual';
    else {
      const has = {}; BTYPES.forEach(t => { has[t] = []; }); ownIsles(seat).forEach(z => z.data.bld.forEach((b, k) => { if (has[b]) has[b].push({ island: z.id, k, type: b }); })); if (BTYPES.every(t => has[t].length)) way = 'económica';
    }
    if (!way) return;
    let dest = free[0].id;
    if (free.length > 1) { const ans = await H.pickSpace(seat, { prompt: 'Metrópolis ' + way + ': ¿en qué isla la fundas?', spaces: free.map(z => z.id) }); dest = free.some(z => z.id === ans) ? ans : free[0].id; }
    if (way === 'intelectual') p.philos -= 4;
    else {
      for (const t of BTYPES) {
        const cand = []; ownIsles(seat).forEach(z => z.data.bld.forEach(b => { if (b === t) cand.push(z.id); })); const uniq = [...new Set(cand)]; let from = uniq[0];
        if (uniq.length > 1) { const ans = await H.pickSpace(seat, { prompt: 'Metrópolis económica: ¿de qué isla retiras el ' + t + '?', spaces: uniq }); from = uniq.includes(ans) ? ans : uniq[0]; }
        const b = Z(from).data.bld; b.splice(b.indexOf(t), 1);
      }
    }
    Z(dest).data.metro = true; log('¡' + nm(seat) + ' funda una Metrópolis ' + way + ' en ' + zn(dest) + '!', seat); await H.metroFormed({ island: dest, seat, way }); H.sync();
  }
}

/* ======================= aplicar acción ======================= */
async function applyAct(seat, a) {
  const T = G.turn, p = P(seat);
  switch (a.kind) {
    case 'recruitTroop': { const c = COST.troop[T.troops]; ECO.pay(G, p, { oro: c }); T.troops++; TR.add(G.T, a.island, seat, 1, 'tropa'); log(nm(seat) + ' recluta una tropa en ' + zn(a.island) + (c ? ' (' + c + ' oro)' : '') + '.', seat); await H.unitsMoved({ kind: 'tropa', from: null, to: a.island, n: 1, seat, recruit: true }); break; }
    case 'recruitFleet': { const c = COST.fleet[T.fleets]; ECO.pay(G, p, { oro: c }); T.fleets++; TR.add(G.T, a.sea, seat, 1, 'flota'); log(nm(seat) + ' bota una flota' + (c ? ' (' + c + ' oro)' : '') + '.', seat); await H.unitsMoved({ kind: 'flota', from: null, to: a.sea, n: 1, seat, recruit: true }); break; }
    case 'priest': { const c = COST.priest[T.priest]; ECO.pay(G, p, { oro: c }); T.priest++; p.priests++; log(nm(seat) + ' consagra un sacerdote' + (c ? ' (' + c + ' oro)' : '') + '.', seat); break; }
    case 'philo': { const c = COST.philo[T.philo]; ECO.pay(G, p, { oro: c }); T.philo++; p.philos++; log(nm(seat) + ' recibe un filósofo' + (c ? ' (' + c + ' oro)' : '') + '.', seat); await checkMetropolis(seat); break; }
    case 'build': { ECO.pay(G, p, { oro: COST.build }); Z(a.island).data.bld.push(a.type); log(nm(seat) + ' construye ' + a.type + ' en ' + zn(a.island) + '.', seat); await H.built({ island: a.island, type: a.type, seat }); await checkMetropolis(seat); break; }
    case 'moveFleets': {
      ECO.pay(G, p, { oro: COST.move }); let cur = a.from, carry = a.n | 0; log(nm(seat) + ' mueve ' + carry + ' flota(s).', seat);
      for (let k = 0; k < a.steps.length; k++) {
        const st = a.steps[k], prev = cur; mv(cur, st.to, seat, carry, 'flota'); await H.unitsMoved({ kind: 'flota', from: cur, to: st.to, n: carry, seat });
        const en = enemyFleetSeat(st.to, seat);
        if (en != null) { await navalBattle(seat, en, st.to, prev); break; }
        await beastSkirmish(seat, st.to); if (fleetsAt(st.to, seat) < 1) break;
        if (k < a.steps.length - 1) carry = Math.min(st.n == null ? carry : st.n | 0, fleetsAt(st.to, seat));
        cur = st.to;
      }
      break;
    }
    case 'moveTroops': { ECO.pay(G, p, { oro: COST.move }); await moveGroup(seat, a.from, a.to, a.n | 0); break; }
    case 'swap': { ECO.pay(G, p, { oro: COST.swap }); const c = CARDS(); c.discard(G.track[a.slot]); G.track[a.slot] = c.draw('mit'); log(nm(seat) + ' cambia la criatura del espacio ' + (a.slot + 1) + '.', seat); break; }
    case 'invoke': {
      const card = G.track[a.slot], c = CRE[card.id]; const cost = invokeCost(seat, a.slot); const tUsed = Math.max(0, TRACK_COST[a.slot] - cost); G.templeUsed = G.templeUsed || {}; G.templeUsed[seat] = (G.templeUsed[seat] || 0) + tUsed; ECO.pay(G, p, { oro: cost }); G.track[a.slot] = null; CARDS().discard(card);
      log(nm(seat) + ' invoca a ' + c.name + ' (' + cost + ' oro).', seat); await H.creatureUsed({ id: c.id, seat, p: a.p || {} }); await effectRun(seat, c, a.p || {}); break;
    }
  }
  H.stat(seat); H.sync();
}

/* ======================= subasta de ofrendas (Forja.auction.multi*) ======================= */
const payFor = (seat, amount, lot) => lot === 'apolo' ? 0 : Math.max(1, amount - P(seat).priests);
const aucOpts = () => ({ cost: payFor, budget: s => gold(s), inc: 1 });
const lotMin = lot => AUC.multiMin(G.auc, lot, aucOpts());
const bidError = (seat, lot, amount, lastLost) => { const A = G.auc; const keep = A.lost[seat]; if (lastLost !== undefined) A.lost[seat] = lastLost; const r = AUC.multiError(A, seat, lot, amount, aucOpts()); if (lastLost !== undefined) { if (keep === undefined) delete A.lost[seat]; else A.lost[seat] = keep; } return r; };
const bidOptions = (seat, lastLost) => { const A = G.auc; const keep = A.lost[seat]; if (lastLost !== undefined) { if (lastLost) A.lost[seat] = lastLost; else delete A.lost[seat]; } const r = AUC.multiOptions(A, seat, aucOpts()); if (keep === undefined) delete A.lost[seat]; else A.lost[seat] = keep; return r; };
async function runAuction() {
  const A = G.auc = AUC.multi(G.gods.map(id => ({ id, free: id === 'apolo' })), G.order, G.order.length >= G.players.length * P(0).markers ? { queue: G.order.slice() } : { markers: P(0).markers });
  await AUC.multiRun(A, H, Object.assign(aucOpts(), {
    onTurn: seat => { G.cur = seat; }, extra: seat => ({ gold: gold(seat), priests: P(seat).priests }),
    onPlaced: async e => { log(nm(e.seat) + ' ofrenda ' + (e.lot === 'apolo' ? 'a Apolo (gratis)' : 'a ' + GODNAME[e.lot]) + (e.bumped ? ' y desplaza a ' + nm(e.bumped.seat) : '') + '.', e.seat); await H.bidPlaced(e); },
  }));
  const owners = AUC.multiResolve(A, Object.assign(aucOpts(), { pay: (seat, paid) => ECO.pay(G, P(seat), { oro: paid }) })).map(r => ({ god: r.lot, seat: r.seat, paid: r.paid }));
  G.actSeq = owners.map(o => ({ god: o.god, seat: o.seat })); G.actIdx = 0;
  G.cycAuc = owners.map(o => { const b = A.bids.filter(x => x.lot === o.god && x.seat === o.seat).pop(); if (G.cycPriv && G.cycPriv[o.seat]) G.cycPriv[o.seat].paid += o.paid || 0; return { god: o.god, seat: o.seat, bid: b ? b.amount : 0 }; });
  // orden de ofrendas del ciclo siguiente = INVERSO al orden de acción (quien actúa último ofrece primero; Apolo, al final, abre).
  // Un asiento por marcador (a 2 jugadores, 4 entradas). owners ya lleva a los jugadores de Apolo por orden de llegada.
  const ord = owners.map(o => o.seat).reverse(); const nOff = G.players.length === 2 ? 4 : G.players.length; G.players.forEach(p => { while (ord.filter(s => s === p.i).length < nOff / G.players.length) ord.push(p.i); }); G.nextOrder = ord;
  log('Fin de la subasta. Orden de los dioses: ' + owners.map(o => GODNAME[o.god] + ' (' + nm(o.seat) + ')').join(', ') + '.');
  G.players.forEach(p => H.stat(p.i)); await H.auctionEnd({ owners: G.actSeq.slice(), order: ord });
  G.phase = 'act';
}

/* ======================= turnos de dioses ======================= */
async function apolloTurn(seat, first) {
  const p = P(seat); const n = ownIsles(seat).length; const g = n <= 1 ? 4 : 1; ECO.gain(G, p, 'oro', g); log(nm(seat) + ' recibe la luz de Apolo.', seat); H.stat(seat);
  if (first && G.marks > 0) { const mine = ownIsles(seat); if (mine.length) { const ans = mine.length === 1 ? mine[0].id : await H.pickSpace(seat, { prompt: 'Apolo: coloca un marcador de prosperidad en una de tus islas', spaces: mine.map(z => z.id) }); const id = mine.some(z => z.id === ans) ? ans : mine[0].id; Z(id).data.mark++; G.marks--; log(nm(seat) + ' coloca un marcador de prosperidad en ' + zn(id) + '.', seat); await H.apolloMark({ island: id, seat }); } }
}
async function godTurn(entry, first) {
  Forja.log.begin(G, entry.seat, pubSnap);
  await godTurn0(entry, first);
  const sm = Forja.log.summary(G, pubSnap); G.turnLog = null;
  if (sm) (G.cycleLog = G.cycleLog || []).push({ p: entry.seat, god: entry.god, deltas: sm.deltas, events: sm.events.filter(e => e.k !== 'act' || true).map(e => ({ k: e.k, t: e.t, p: e.p })) });
}
async function godTurn0(entry, first) {
  const seat = entry.seat, god = entry.god; G.cur = seat; G.turn = { seat, god, troops: 0, fleets: 0, priest: 0, philo: 0, built: false, acts: 0 };
  await H.godTurn({ seat, god });
  if (god === 'apolo') { await apolloTurn(seat, first); G.turn = null; return; }
  let guard = 0;
  while (guard++ < 120) {
    const a = await H.act(seat, { god, track: G.track.map(c => c && c.id) });
    if (!a || a.kind === 'end') break; const err = validateAct(seat, a);
    if (err) { await H.fx({ kind: 'error', seat, msg: err }); G.turn.bad = (G.turn.bad || 0) + 1; if (G.turn.bad > 8) break; continue; }
    G.turn.acts++; await applyAct(seat, a);
    if (G.winner != null) break;
  }
  G.turn = null; log(nm(seat) + ' termina el turno de ' + GODNAME[god] + '.', seat);
}

/* ======================= ciclo ======================= */
async function startCycle() {
  G.cycle++; G.figs = []; G.templeUsed = {}; if (G.cycle > 1) shiftTrack(Math.min(3, G.cycle));
  pickGods(); const inc = {}; G.cycPriv = {}; G.players.forEach(p => { const n = incomeOf(p.i); inc[p.i] = n; G.cycPriv[p.i] = { g0: gold(p.i), income: n, paid: 0, g1: 0 }; ECO.gain(G, p, 'oro', n); });
  if (G.nextOrder) { G.order = G.nextOrder.slice(); G.nextOrder = null; }
  log('— Ciclo ' + G.cycle + ' —  Dioses: ' + G.gods.filter(g => g !== 'apolo').map(g => GODNAME[g]).join(', ') + ' y Apolo.');
  G.players.forEach(p => H.stat(p.i)); G.cycleLog = []; G.cycAuc = [];
  await H.cycleStart({ cycle: G.cycle, gods: G.gods.slice(), track: G.track.map(c => c && c.id), income: null, order: G.order.slice() });
  G.phase = 'auction';
}
function victoryCheck() {
  const need = needMetro(); const who = G.players.filter(p => metroCount(p.i) >= need);
  if (who.length) { let best = who[0]; who.forEach(p => { if (gold(p.i) > gold(best.i)) best = p; }); const tied = who.filter(p => gold(p.i) === gold(best.i)); G.tie = tied.length > 1 ? tied.map(p => p.i) : null; return best.i; }
  if (G.cycle >= G.opts.maxCycles) { const sc = p => metroCount(p.i) * 1e6 + ownIsles(p.i).length * 1e3 + gold(p.i); return G.players.slice().sort((a, b) => sc(b) - sc(a))[0].i; }
  return null;
}
function publicSummary() {
  return { cycle: G.cycle, auction: (G.cycAuc || []).map(a => Object.assign({}, a)), turns: (G.cycleLog || []).slice(), players: G.players.map(p => Object.assign({ i: p.i }, pubSnap(p), { metro: metroCount(p.i) })) };
}
async function endCycle() {
  const w = victoryCheck(); G.players.forEach(p => { if (G.cycPriv && G.cycPriv[p.i]) G.cycPriv[p.i].g1 = gold(p.i); }); const sum = publicSummary(); G.lastSummary = sum; await H.cycleSummary(sum);
  if (w != null) {
    G.winner = w; const need = needMetro(); const reason = metroCount(w) >= need ? (G.tie || G.players.filter(p => metroCount(p.i) >= need).length > 1 ? 'tiebreak' : 'metro') : 'cap';
    log('¡' + nm(w) + ' gana la partida' + (reason === 'tiebreak' ? ' (desempate por oro)' : reason === 'cap' ? ' (límite de ciclos)' : '') + '!', w);
    G.winInfo = { reason, need, golds: G.players.map(p => gold(p.i)) }; await H.victory(w, G.winInfo.golds, { reason, need }); return; }
  G.phase = 'start';
}
async function playTurn() {
  G.tn++;
  switch (G.phase) {
    case 'start': return startCycle();
    case 'auction': return runAuction();
    case 'act': {
      if (G.actIdx >= G.actSeq.length) { G.phase = 'end'; return; }
      const e = G.actSeq[G.actIdx]; const first = e.god !== 'apolo' || G.actSeq.findIndex(x => x.god === 'apolo') === G.actIdx; await godTurn(e, first); G.actIdx++; if (G.winner == null && G.actIdx >= G.actSeq.length) G.phase = 'end'; return;
    }
    case 'end': return endCycle();
  }
}

/* ======================= invariantes ======================= */
function checkInvariants(atStart) {
  const errs = []; const n = G.players.length;
  G.players.forEach(p => {
    if (p.res.oro < 0) errs.push(p.name + ' con oro negativo'); if (unitsOnMap(p.i, 'tropa') > MAXU) errs.push(p.name + ' con más de 8 tropas'); if (unitsOnMap(p.i, 'flota') > MAXU) errs.push(p.name + ' con más de 8 flotas');
    if (p.priests < 0) errs.push(p.name + ' sacerdotes fuera de rango'); if (p.philos < 0 || p.philos > 4) errs.push(p.name + ' filósofos fuera de rango');
  });
  errs.push(...TR.check(G.T, n));
  isles().forEach(z => {
    if (z.data.bld.length > z.data.slots) errs.push('edificios por encima de las casillas en ' + z.id); if (z.data.bld.some(b => !BTYPES.includes(b))) errs.push('edificio inválido en ' + z.id);
    const seats = TR.seatsIn(G.T, z.id).filter(s => troopsAt(z.id, s) > 0); if (seats.length > 1) errs.push('tropas de dos jugadores en ' + z.id);
    if (seats.length === 1 && z.owner !== seats[0]) errs.push('dueño inconsistente en ' + z.id); if (z.owner == null && (z.data.bld.length || z.data.metro)) errs.push('isla sin dueño con edificios: ' + z.id);
    if (typeof z.data.metro !== 'boolean') errs.push('metrópolis inválida en ' + z.id);
  });
  seasAll().forEach(z => { const seats = TR.seatsIn(G.T, z.id).filter(s => fleetsAt(z.id, s) > 0); if (seats.length > 1) errs.push('flotas de dos jugadores en ' + z.id); if (TR.seatsIn(G.T, z.id).some(s => troopsAt(z.id, s) > 0)) errs.push('tropas en el mar ' + z.id); });
  const tm = isles().reduce((a, z) => a + (z.data.mark || 0), 0); if (tm + G.marks !== MARKS) errs.push('marcadores de prosperidad no se conservan (' + (tm + G.marks) + ')');
  const cs = CARDS().check([{ name: 'pista', cards: G.track.filter(Boolean) }], DATA.creatures.reduce((a, c) => a + (c.count || 1), 0)); errs.push(...cs);
  return errs;
}

/* ======================= bots: decisiones legales y dirigidas a un fin ======================= */
const rnd = () => Forja.host.rnd();
const pickR = arr => arr[Math.floor(rnd() * arr.length)];
function godValue(seat, god) {
  const p = P(seat); const has = {}; BTYPES.forEach(t => { has[t] = ownIsles(seat).some(z => z.data.bld.includes(t)); });
  const free = ownIsles(seat).some(z => z.data.bld.length < z.data.slots);
  let v = { atenea: 4 + (p.philos >= 2 ? 3 : 0) + (p.philos >= 3 ? 3 : 0) + (!has.universidad && free ? 1 : 0), zeus: 2 + (p.priests < 2 ? 2 : 0) + (!has.templo && free ? 1 : 0), ares: 3 + (ownIsles(seat).some(z => isles().some(t => t.owner != null && t.owner !== seat && connectedChain(seat, z.id, t.id))) ? 3 : 0) + (!has.fortaleza && free ? 1 : 0) + (reserve(seat, 'tropa') > 3 ? 1 : 0), poseidon: 2 + (!has.puerto && free ? 1 : 0), apolo: ownIsles(seat).length <= 1 ? 4 : 1.2 }[god];
  return v + rnd() * 1.5;
}
function botBid(seat, a) {
  const g = a.gold; let best = null;
  a.lots.forEach(o => { const val = godValue(seat, o.id) - (o.id === 'apolo' ? 0 : Math.max(1, o.min - a.priests) * .55) - (o.id === 'apolo' ? 0 : rnd() * .3); if (!best || val > best.val) best = { val, o }; });
  if (!best) return null; const o = best.o; let amount = o.id === 'apolo' ? 0 : o.min; if (o.id !== 'apolo' && g - Math.max(1, amount - a.priests) > 4 && rnd() < .25) amount++;
  if (o.id !== 'apolo' && bidError(seat, o.id, amount, a.lastLost)) amount = o.min; return { lot: o.id, amount };
}
function pathSeas(seat, from, maxStep) {
  // BFS por mares libres/propios hasta maxStep pasos: devuelve caminos [{to, path:[seaIds]}]
  const res = []; const seen = { [from]: [] }; const q = [from];
  while (q.length) { const c = q.shift(); const d = seen[c].length; if (d >= maxStep) continue; Z(c).adj.forEach(n => { if (!sea(n) || n in seen || blocked(n)) return; seen[n] = seen[c].concat([n]); res.push({ to: n, path: seen[n] }); if (enemyFleetSeat(n, seat) == null) q.push(n); }); }
  return res;
}
function candidateInvoke(seat) {
  const out = [];
  for (let s = 0; s < 3; s++) {
    const card = G.track[s]; if (!card) continue; const c = CRE[card.id]; if (invokeCost(seat, s) > gold(seat) - 1) continue; const k = c.effect.kind; const me = ownIsles(seat); const others = G.players.filter(p => p.i !== seat);
    const tryP = p => { if (effectCheck(seat, c, p) === null) out.push({ kind: 'invoke', slot: s, p }); };
    others.forEach(o => {
      if (['stealGold', 'stealPriest', 'stealPhilosopher'].includes(k)) tryP({ target: o.i });
      ownIsles(o.i).forEach(z => { if (k === 'killTroops') tryP({ island: z.id }); if (k === 'destroyBuilding') z.data.bld.forEach(t => tryP({ island: z.id, type: t })); if (k === 'petrify' || k === 'wardIsle') tryP({ island: z.id }); });
      seasAll().forEach(z => { if (['sinkFleets', 'convertFleet'].includes(k) && fleetsAt(z.id, o.i) > 0) tryP({ sea: z.id }); if (k === 'seaBeast' && fleetsAt(z.id, o.i) > 0) tryP({ sea: z.id }); if (k === 'blockSea' && fleetsAt(z.id, o.i) > 0) tryP({ sea: z.id }); });
    });
    me.forEach(z => { if (k === 'freeBuilding') { const need = BTYPES.filter(t => !me.some(m => m.data.bld.includes(t))); (need.length ? need : BTYPES).forEach(t => tryP({ island: z.id, type: t })); } if (k === 'guardian' || k === 'wardIsle') tryP({ island: z.id }); });
    if (k === 'recruit') { const p = {}; if (c.effect.troops) p.troops = me.slice(0, Math.min(c.effect.troops, reserve(seat, 'tropa'))).map(z => z.id); if (c.effect.fleets) p.fleets = seasAll().filter(z => z.adj.some(x => isle(x) && Z(x).owner === seat) && !blocked(z.id) && enemyFleetSeat(z.id, seat) == null).slice(0, c.effect.fleets).map(z => z.id); tryP(p); }
    if (k === 'reshuffleGods' && rnd() < .2) tryP({});
    if (k === 'airlift') me.forEach(f => { if (troopsAt(f.id, seat) < 2) return; isles().forEach(t => { if (t.id !== f.id && (t.owner == null || (t.owner !== seat && troopsAt(t.id, t.owner) < troopsAt(f.id, seat)))) tryP({ from: f.id, to: t.id, n: Math.min(c.effect.n, troopsAt(f.id, seat) - 0) }); }); });
  }
  return out;
}
function chainPlan(seat) {
  // camino de mares (BFS multi-origen) desde una isla propia hasta una isla enemiga o libre: el bot lo va rellenando de flotas
  const me = ownIsles(seat); if (!me.length) return null; const ok = id => sea(id) && !blocked(id) && enemyFleetSeat(id, seat) == null;
  const tg = isles().filter(t => t.owner !== seat && (t.owner == null || canAttackIsle(seat, t.id))); if (!tg.length) return null;
  const goal = new Map(); tg.forEach(t => Z(t.id).adj.forEach(sid => { if (ok(sid)) { const w = (t.owner == null ? 0 : troopsAt(t.id, t.owner) + fortBonus(t.id, t.owner)) + rnd() * 2; if (!goal.has(sid) || goal.get(sid) > w) goal.set(sid, w); } }));
  const prev = {}, q = []; me.forEach(z => Z(z.id).adj.forEach(sid => { if (ok(sid) && !(sid in prev)) { prev[sid] = null; q.push(sid); } }));
  let best = null; const dist = {}; q.forEach(x => { dist[x] = 0; });
  while (q.length) { const c = q.shift(); if (goal.has(c)) { const sc = dist[c] * 2 + goal.get(c); if (!best || sc < best.sc) best = { sc, at: c }; } Z(c).adj.forEach(n => { if (ok(n) && !(n in prev)) { prev[n] = c; dist[n] = dist[c] + 1; q.push(n); } }); }
  if (!best) return null; const path = []; for (let c = best.at; c != null; c = prev[c]) path.unshift(c); return path;
}
function botAct(seat, a) {
  const T = G.turn, god = T.god, p = P(seat), g = gold(seat); const me = ownIsles(seat); const cand = []; const push = (w, act) => { if (validateAct(seat, act) === null) cand.push({ w, act }); };
  const has = {}; BTYPES.forEach(t => { has[t] = me.some(z => z.data.bld.includes(t)); });
  const keep = 2 + (rnd() < .5 ? 1 : 0);  // reserva de oro para la próxima subasta
  const freeIsles = me.filter(z => z.data.bld.length < z.data.slots);
  const buildNeed = GOD_BUILD[god];
  if (buildNeed && g - COST.build >= 1 + (T.botBuilt || 0)) { const hasThis = me.some(z => z.data.bld.includes(buildNeed)); const isl = freeIsles.length ? pickR(freeIsles) : null; if (isl) push(hasThis ? 3 : 9, { kind: 'build', type: buildNeed, island: isl.id }); }
  if (god === 'atenea') { push(10, { kind: 'philo' }); }
  if (god === 'zeus') { push(8, { kind: 'priest' }); if (rnd() < .15) push(2, { kind: 'swap', slot: Math.floor(rnd() * 3) }); }
  if (god === 'ares') {
    if (me.length && reserve(seat, 'tropa') > 0 && g - COST.troop[T.troops] >= Math.max(0, keep - 2)) { const fr = me.filter(z => isles().some(t => t.owner !== seat && t.owner != null && connectedChain(seat, z.id, t.id))); const f = pickR(fr.length ? fr : me); push(9, { kind: 'recruitTroop', island: f.id }); }
    // concentrar tropas en la isla desde la que más enemigos son alcanzables
    const reachEn = z => isles().filter(t => t.owner !== seat && t.owner != null && connectedChain(seat, z.id, t.id)).length;
    me.forEach(f => { const n = troopsAt(f.id, seat); if (n < 1 || petrified(f.id)) return; me.forEach(t => { if (t.id === f.id || !connectedChain(seat, f.id, t.id)) return; if (reachEn(t) > reachEn(f)) push(7, { kind: 'moveTroops', from: f.id, to: t.id, n }); }); });
    me.forEach(f => { if (troopsAt(f.id, seat) < 1 || petrified(f.id)) return; isles().forEach(t => { if (t.id === f.id || !connectedChain(seat, f.id, t.id)) return; const n = troopsAt(f.id, seat); if (t.owner === seat) { if (n > 2 && troopsAt(t.id, seat) === 0 && rnd() < .3) push(1.5, { kind: 'moveTroops', from: f.id, to: t.id, n: 1 }); return; }
      if (t.owner == null || troopsAt(t.id, t.owner) === 0) { push(8, { kind: 'moveTroops', from: f.id, to: t.id, n: 1 }); return; }
      const d = troopsAt(t.id, t.owner) + fortBonus(t.id, t.owner); if (n > d) push(13 + (t.data.metro ? 4 : 0), { kind: 'moveTroops', from: f.id, to: t.id, n }); else if (n >= d && rnd() < .4) push(4, { kind: 'moveTroops', from: f.id, to: t.id, n }); }); });
  }
  if (god === 'poseidon') {
    const P_ = chainPlan(seat);
    if (P_) {
      const miss = P_.map((sid, i) => fleetsAt(sid, seat) === 0 ? i : -1).filter(i => i >= 0);
      if (miss.length) {
        if (fleetsAt(P_[0], seat) === 0) { if (reserve(seat, 'flota') > 0 && g - COST.fleet[T.fleets] >= 0) push(12, { kind: 'recruitFleet', sea: P_[0] }); }
        else { const m = miss[0]; for (let i = m - 1; i >= 0; i--) if (fleetsAt(P_[i], seat) > 1) { push(12, { kind: 'moveFleets', from: P_[i], n: 1, steps: P_.slice(i + 1, Math.min(m, i + 3) + 1).map(to => ({ to })) }); break; }
          if (reserve(seat, 'flota') > 0 && g - COST.fleet[T.fleets] >= 0 && T.fleets < 3) push(10, { kind: 'recruitFleet', sea: P_[0] }); }
      }
    }
    const adjSeas = seasAll().filter(z => z.adj.some(x => isle(x) && Z(x).owner === seat) && !blocked(z.id) && enemyFleetSeat(z.id, seat) == null);
    if (adjSeas.length && reserve(seat, 'flota') > 0 && g - COST.fleet[T.fleets] >= keep && T.fleets < 2) push(5, { kind: 'recruitFleet', sea: pickR(adjSeas).id });
    // extender cadenas de flotas hacia islas libres/enemigas
    seasAll().forEach(z => { const n = fleetsAt(z.id, seat); if (n < 1 || blocked(z.id)) return; const reach = pathSeas(seat, z.id, 3); const targets = isles().filter(t => t.owner !== seat && !me.some(m => connectedChain(seat, m.id, t.id)) && Z(t.id).adj.length); reach.forEach(r => { if (enemyFleetSeat(r.to, seat) != null) return; const gain = targets.filter(t => Z(t.id).adj.includes(r.to)).length; if (gain && (n > 1 || me.some(m => connectedChain(seat, m.id, m.id) || true))) push(4 + gain, { kind: 'moveFleets', from: z.id, n: Math.min(n, 1 + Math.floor(rnd() * n)), steps: r.path.map(to => ({ to })) }); }); });
  }
  // criaturas
  if (rnd() < .5) candidateInvoke(seat).forEach(c => push(c.p && 5 || 5, c));
  if (!cand.length) return { kind: 'end' };
  cand.sort((x, y) => (y.w + rnd() * 2) - (x.w + rnd() * 2)); T.botN = (T.botN || 0) + 1; if (cand[0].act.kind === 'build') T.botBuilt = (T.botBuilt || 0) + 1; if (T.botN > 7 + Math.floor(rnd() * 3)) return { kind: 'end' };
  return cand[0].act;
}

/* ======================= preguntas al anfitrión ======================= */
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
Forja.host.ask('act', { seat: a => a[0], validate: (a, v) => isObj(v) && typeof v.kind === 'string' && v.kind.length < 24, fallback: (a) => botAct(a[0], a[1]) });
Forja.host.ask('bid', { seat: a => a[0], validate: (a, v) => v === null || (isObj(v) && typeof v.lot === 'string' && Number.isInteger(v.amount) && v.amount >= 0 && v.amount < 1000), fallback: a => botBid(a[0], a[1]) });
Forja.host.ask('retreat', { seat: a => a[0], validate: (a, v) => v === null || (typeof v === 'string' && a[1].options.includes(v)), fallback: (a) => { const o = a[1]; if (o.side === 'att') return null; return null; } });
Forja.host.ask('pickSpace', { seat: a => a[0], validate: (a, v) => typeof v === 'string' && a[1].spaces.includes(v), fallback: (a, r) => pickR(a[1].spaces) });
['act', 'bid', 'retreat', 'pickSpace', 'choose', 'pickCard', 'number', 'multi', 'confirm'].forEach(n => { H[n] = async (...a) => Forja.host.decide(n, a, null); });
EVENTS.forEach(n => { H[n] = async () => { }; });

/* ======================= utilidades públicas para la vista y las pruebas ======================= */
const ARCH = { templeLeft, validateAct, effectCheck, connectedChain, incomeOf, templeCount, invokeCost, metroCount, ownIsles, isles, seasAll, troopsAt, fleetsAt, reserve, needMetro, portBonus, fortBonus, canAttackIsle, bidOptions, bidError, lotMin, payFor, pathSeas, candidateInvoke, COST, GOD_BUILD, BTYPES, TRACK_COST, blocked, petrified, warded, unitsOnMap, enemyFleetSeat, figAt, publicSummary, victoryCheck, checkMetropolis, landBattle, navalBattle, moveGroup, applyAct, godTurn, runAuction, startCycle, pickGods, shiftTrack, fillTrack, rollDie, conquer, beastAttack, effectRun, botAct, botBid, setG: g => { G = g; }, setDice: f => { DIEFN = f; } };

Forja.defineGame({
  id: 'archipielago', name: 'Archipiélago de los Dioses', players: [2, 5], port: 5440,
  characters: DATA.cities.map(c => ({ id: c.id, name: c.name, color: c.color, title: c.motto })),
  lobbyOptions: [],
  newGame, loadGame, getG: () => G, playTurn, checkInvariants, H, DATA, ARCH,
  net: {
    fire: ['stat', 'sync', 'fx', 'bidPlaced', 'unitsMoved', 'built', 'creatureUsed', 'apolloMark', 'metroFormed', 'battleRound', 'auctionEnd'],
    timed: ['cycleStart', 'godTurn', 'battleOpen', 'battleClose', 'cycleSummary', 'victory'],
    inter: {}, noop: [], idleAsk: null, replay: { open: 'battleOpen', update: 'battleRound', close: 'battleClose' }, actions: {},
    // el oro de los demás es privado: nadie recibe la semilla, el mazo ni los dioses ocultos
    snapshot(g, seat) {
      const o = Forja.privateView(g, seat, { players: p => Object.assign({}, p, { res: { oro: null } }) });
      const d = g.decks && g.decks.mit; o.decks = d ? { mit: { draw: [], disc: d.disc.map(c => ({ u: c.u, id: c.id, d: c.d })), n: d.draw.length } } : null; o.godsHidden = []; o.godsCarry = null; if (g.cycPriv) { o.cycPriv = {}; if (g.cycPriv[seat]) o.cycPriv[seat] = g.cycPriv[seat]; } if (g.winner == null) o.winInfo = null; o.nextOrder = g.nextOrder ? g.nextOrder.slice() : null;
      if (o.auc) o.auc = Object.assign({}, o.auc, { lost: {} }); return o;
    }
  }
});
