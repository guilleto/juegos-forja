/* Delta de Juncos — partida: preparación, bucle de turnos, dominio, invariantes, vista privada y registro del juego. */
const RUIN_ITEMS = { c2: 'cesta', c5: 'infusion', c8: 'mazo', c10: 'perla' };
function newGame(opts) {
  const pl = opts.players, n = pl.length; if (n < 2 || n > 4) throw new Error('2 a 4 jugadores');
  G = { v: 1, seed: 0, rs: 0, uid: 0, logN: 0, tn: 0, round: 0, cur: 0, winner: null, endReason: null, phase: 'setup', active: 0, opts: { win: opts.win20 ? 20 : DATA.win }, players: [], cl: {}, sup: {}, tf: { used: {} }, ruinItems: {}, log: [] };
  Forja.seedState(G, opts.seed); CARDS = Forja.cards.make(G, RNG); CARDS.build('main', DATA.cards.map(c => ({ id: c.id, count: 1 })));
  DATA.map.clearings.forEach(c => { G.cl[c.id] = { w: {}, b: [], k: [], ruin: c.ruin }; if (c.ruin) G.ruinItems[c.id] = RUIN_ITEMS[c.id]; });
  Object.keys(DATA.factions).forEach(f => { G.sup[f] = DATA.factions[f].warriors; });
  const used = new Set(), assign = [];
  pl.forEach((pp, i) => { const f = DATA.characters.find(x => x.id === pp.ch && !used.has(x.id)) || DATA.characters.find(x => !used.has(x.id)); used.add(f.id); G.players.push({ i, name: pp.name || ('Jugador ' + (i + 1)), ch: f.id, color: f.color, vp: 0, hand: [], crafted: [], dom: null }); assign.push({ seat: i, faction: f.id }); });
  R.FR.setupAll(G, assign);
  G.players.forEach(p => { p.hand = CARDS.drawN('main', DATA.startHand); });
  if (seatOf('gremio') >= 0) {
    DATA.map.clearings.forEach(c => { if (c.id !== 'c12') place('gremio', c.id, 1); });
    G.cl.c1.k.push({ f: 'gremio', t: 'casa' }); ['presa', 'telar'].forEach(t => { addBuilding('gremio', 'c1', t); FS(seatOf('gremio')).built[t] = 1; }); addBuilding('gremio', 'c2', 'madriguera'); FS(seatOf('gremio')).built.madriguera = 1;
  }
  if (seatOf('garzas') >= 0) { addBuilding('garzas', 'c12', 'nido'); place('garzas', 'c12', 6); }
  log('Se abre el Gran Delta: ' + G.players.map(p => p.name + ' (' + FAC(p.ch).short + ')').join(', ') + '.');
  return G;
}
function loadGame(g) { G = g; CARDS = Forja.cards.make(G, RNG); return G; }
function domWins(seat) {
  const p = P(seat); if (!p.dom) return false; const d = CD[p.dom.id], mine = rulesCount(facOf(seat)) >= 3;
  if (d.suit === '*') return mine; return DATA.map.clearings.filter(c => c.suit === d.suit && rule(c.id) === facOf(seat)).length >= 3;
}
async function playTurn() {
  if (G.winner != null) return;
  const seat = G.cur, n = G.players.length, p = P(seat); if (seat === 0) G.round++; G.tn++; G.tf = { seat, used: {} };
  log('Turno de ' + nm(seat) + ' (ronda ' + G.round + ').', seat);
  if (p.dom && domWins(seat)) { G.winner = seat; G.endReason = 'dominio'; log(nm(seat) + ' cumple su Dominio y gana.', seat); }
  else if (!p.dom && facOf(seat) !== 'peregrino' && p.vp >= 10) {
    const L = handCards(seat, c => CD[c.id].kind === 'dominio'); if (L.length && await H.yes(seat, { prompt: 'Activar la carta de Dominio ' + CD[L[0].c.id].name + '? (cuesta quedar a la vista: ganas si dominas 3 claros del palo)', def: p.vp >= 14 })) { p.dom = p.hand.splice(L[0].k, 1)[0]; log(nm(seat) + ' activa ' + CD[p.dom.id].name + '.', seat); }
  }
  if (G.winner == null) await R.FR.runTurn(G, H, seat);
  if (G.winner == null) { G.cur = (seat + 1) % n; if (G.round >= 250 && G.cur === 0) { const best = G.players.slice().sort((a, b) => b.vp - a.vp)[0]; G.winner = best.i; G.endReason = 'limite'; log('Límite de rondas: gana ' + best.name + ' por puntos.'); } }
  if (G.winner != null) { G.phase = 'over'; await H.gameOver(G.players.map(q => q.vp)); }
}
function checkInvariants() {
  const e = [], zones = [{ name: 'manos', cards: G.players.flatMap(p => p.hand) }, { name: 'fabricadas', cards: G.players.flatMap(p => p.crafted) }, { name: 'dominio', cards: G.players.filter(p => p.dom).map(p => p.dom) }];
  const cs = seatOf('coro'); if (cs >= 0) zones.push({ name: 'adeptos', cards: FS(cs).supporters });
  const gs = seatOf('garzas'); if (gs >= 0) zones.push({ name: 'mandato', cards: Object.values(FS(gs).mandate).flat().filter(x => x.card).map(x => x.card) });
  e.push(...CARDS.check(zones, DATA.cards.length));
  Object.keys(G.sup).forEach(f => { const total = DATA.factions[f].warriors; if (seatOf(f) < 0 && f !== 'peregrino') return; const onMap = totalW(f); if (G.sup[f] + onMap !== total) e.push('guerreros de ' + f + ' no cuadran: ' + G.sup[f] + '+' + onMap + '!=' + total); if (G.sup[f] < 0) e.push('reserva negativa ' + f); });
  DATA.map.clearings.forEach(c => { if (slotsUsed(c.id) > CL[c.id].slots) e.push('ranuras excedidas en ' + c.id); });
  ['gremio', 'garzas', 'coro'].forEach(f => BUILD_TYPES(f).forEach(t => { if (countB(f, t) > DATA.factions[f].buildings[t].n) e.push('demasiados ' + t); }));
  if (countTok('coro', 'eco') > 10) e.push('demasiados ecos'); if (countTok('gremio', 'junco') > 8) e.push('demasiado junco');
  G.players.forEach(p => { if (p.vp < 0) e.push(p.name + ' con puntos negativos'); });
  return e;
}
/* vista por asiento: manos y adeptos ocultos; la mesa (-1) no ve nada privado */
function snapshot(g, seat) {
  const o = Forja.privateView(g, seat, { dropKeys: ['tf'], players: p => Object.assign({}, p, { hand: [], handN: p.hand.length }) });
  o.players = o.players.map(p => p.handN == null ? Object.assign({}, p, { handN: p.hand.length }) : p);
  o.fac = R.FR.view(g, seat); o.decks = { main: { draw: [], disc: [], n: g.decks.main.draw.length, nd: g.decks.main.disc.length } };
  return o;
}
const API = { snapshot, rule, rulesCount, battle, craftable, payPieces, neighbors, canGo, place, score, R, getCARDS: () => CARDS, CD, FS, seatOf, warr, piecesOf, domWins };
Forja.defineGame({
  id: 'delta-de-juncos', name: 'Delta de Juncos', players: [2, 4], port: 5490, characters: DATA.characters,
  lobbyOptions: [{ id: 'win20', label: 'Partida corta (20 puntos)', hint: 'Gana quien llegue a 20 puntos en vez de 30' }],
  newGame: o => newGame(o), loadGame, getG: () => G, playTurn, checkInvariants, H, DATA, API,
  net: {
    fire: ['moved', 'built', 'removed', 'crafted', 'scored', 'sync', 'fx', 'stat'], timed: ['turnStart', 'tumult', 'revolt', 'battleStart', 'rollDice', 'gameOver'],
    inter: { act: a => a[0], pickClearing: a => a[0], pickNum: a => a[0], pickCards: a => a[0], ambush: a => a[0], pickPiece: a => a[0], pickOpt: a => a[0], yes: a => a[0] }, noop: [], actions: {}, snapshot
  }
});
