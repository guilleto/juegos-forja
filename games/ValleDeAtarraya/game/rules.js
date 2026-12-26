/* =====================================================================
   Valle de Atarraya — reglas (lógica pura: Node y navegador, sin DOM)
   · Azar solo con Forja.rng (G.seed/G.rs). Toda decisión pasa por H; el fallback de cada pregunta es el bot.
   · G es JSON puro. Tablero = G.cells (Forja.tiles). Información pública salvo el orden del mazo (G.deck).
   ===================================================================== */
let G = null, T = null;
const RNG = Forja.rng(() => G);
const DEFS = {}; DATA.tiles.concat(DATA.river).forEach(t => { DEFS[t.id] = t; });
const P = i => G.players[i];
const isRiver = id => id[0] === 'q';
const MAXM = DATA.goalVecinos;
const bindT = () => { T = Forja.tiles.create(DEFS, G.cells); };

/* ---------- consultas ---------- */
const featVecinos = f => { const per = {}; (G.vecinos || []).forEach(m => { if (f.nodes.some(n => n.x === m.x && n.y === m.y && n.s === m.seg)) per[m.seat] = (per[m.seat] || 0) + 1; }); return per; };
/** puntos que vale un rasgo hoy (cerrado o a final de partida) */
function worth(f, T_) {
  T_ = T_ || T;
  if (f.t === 'R') return f.tiles;
  if (f.t === 'C') return (T_.closed(f) ? 2 : 1) * f.tiles + (T_.closed(f) ? 2 : 1) * f.pens;
  if (f.t === 'M') { const n = T_.neighbors8(f.nodes[0].x, f.nodes[0].y); return n === 8 ? 9 : 1 + n; }
  if (f.t === 'F') return 3 * T_.adjacent(f, 'C').filter(c => T_.closed(c)).length;
  return 0;
}
/** rasgos afectados por una loseta recién puesta en (x,y): los suyos + ermitas vecinas */
function touched(T_, x, y) {
  const seen = new Set(), out = []; const add = f => { if (f && !seen.has(f.id)) { seen.add(f.id); out.push(f); } };
  T_.featuresOfTile(x, y).forEach(add);
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const c = T_.get(x + dx, y + dy); if (!c) continue; Object.keys(DEFS[c.id].segs).forEach(l => { if (DEFS[c.id].segs[l].t === 'M') add(T_.featureAt(x + dx, y + dy, l)); }); }
  return out;
}
/** ¿toca la loseta de quebrada con su agua un extremo abierto ya puesto? */
function riverOk(id, x, y, rot) {
  if (!T.size()) return true;
  for (let s = 0; s < 4; s++) { const l = T.slotSeg(id, rot, s * 3 + 1); if (DEFS[id].segs[l].t === 'W' && T.get(x + Forja.tiles.DX[s], y + Forja.tiles.DY[s])) return true; }
  return false;
}
const isLegal = (id, x, y, rot) => Number.isInteger(x) && Number.isInteger(y) && [0, 1, 2, 3].includes(rot) && T.canPlace(id, x, y, rot) && (!isRiver(id) || riverOk(id, x, y, rot));
const legal = id => T.legalMoves(id).filter(m => !isRiver(id) || riverOk(id, m.x, m.y, m.rot));
const vecinoOptions = (p, x, y) => { if (p.supply <= 0) return []; const c = T.get(x, y), d = DEFS[c.id]; return Object.keys(d.segs).filter(l => d.segs[l].t !== 'W').map(l => ({ l, f: T.featureAt(x, y, l) })).filter(o => !Object.keys(featVecinos(o.f)).length).map(o => ({ seg: o.l, kind: o.f.t })); };

/* ---------- anfitrión por defecto y bots ---------- */
const pass = '-';
function botTile(a, rnd) {
  const seat = a[0], { tile, moves } = a[1]; let best = moves[0], bs = -1e9; rnd = rnd || Math.random;
  moves.forEach(m => {
    const T2 = Forja.tiles.create(DEFS, Object.assign({}, G.cells)); T2.place(tile, m.x, m.y, m.rot); let s = rnd() * 0.6;
    touched(T2, m.x, m.y).forEach(f => {
      const per = featVecinos(f), mine = per[seat] || 0, top = Math.max(0, ...Object.values(per)), cl = T2.closed(f);
      if (f.t === 'F') return;
      if (cl && top > 0) s += mine === top ? worth(f, T2) : -0.5 * worth(f, T2);
      else if (mine) s += (f.t === 'C' ? 1.2 : 0.8) * Math.min(f.tiles, 6) * 0.3 + (cl ? 0 : 0.5);
      else if (cl) s += 0.4 * f.tiles;
    });
    if (s > bs) { bs = s; best = m; }
  });
  return best ? { x: best.x, y: best.y, rot: best.rot } : null;
}
function botVecino(a, rnd) {
  const seat = a[0], { x, y, options } = a[1], p = P(seat); rnd = rnd || Math.random; let best = pass, bs = 0;
  options.forEach(o => { const f = T.featureAt(x, y, o.seg); let v = o.kind === 'M' ? 5 : o.kind === 'C' ? 2.5 + f.pens + f.tiles * 0.5 : o.kind === 'R' ? 2 + f.tiles * 0.4 : (p.supply >= 5 ? 1.8 : -1);
    if (o.kind === 'F' && !T.adjacent(f, 'C').length) v = p.supply >= 6 ? 0.8 : -1; if (p.supply <= 2 && o.kind === 'F') v = -1; v += rnd() * 1.2; if (v > bs && v > 2) { bs = v; best = o.seg; } });
  return best;
}
Forja.host.ask('placeTile', { seat: a => a[0], validate: (a, v) => !!v && typeof v === 'object' && isLegal(a[1].tile, v.x, v.y, v.rot), fallback: botTile });
Forja.host.ask('placeVecino', { seat: a => a[0], validate: (a, v) => v === pass || a[1].options.some(o => o.seg === v), fallback: botVecino });
const H = Forja.host.makeDefault(['turnStart', 'drawn', 'tilePlaced', 'vecinoPlaced', 'scored', 'returned', 'discarded', 'gameOver', 'stat', 'sync', 'log', 'fx']);

/* ---------- partida ---------- */
function log(msg, p) { return Forja.log.add(G, H, msg, p); }
function newGame(opts) {
  G = { v: 1, seed: 0, rs: 0, logN: 0, tn: 0, cur: 0, ordPos: 0, winner: null, winners: [], phase: 'play', opts: { river: !!opts.river }, players: [], order: [], cells: {}, deck: [], deckN: 0, held: null, last: null, vecinos: [], discarded: 0, total: 0, log: [] };
  Forja.seedState(G, opts.seed);
  opts.players.forEach((pp, i) => { const c = DATA.characters.find(x => x.id === pp.ch) || DATA.characters[i % DATA.characters.length]; G.players.push({ i, name: pp.name || ('Jugador ' + (i + 1)), ch: c.id, color: c.color, score: 0, supply: MAXM, bot: !!pp.bot }); });
  const base = []; DATA.tiles.forEach(t => { for (let k = 0; k < t.count; k++) base.push(t.id); });
  bindT();
  if (G.opts.river) {
    const mid = []; DATA.river.forEach(t => { if (t.id !== 'q0' && t.id !== 'q4') for (let k = 0; k < t.count; k++) mid.push(t.id); }); RNG.shuffle(mid);
    RNG.shuffle(base); G.deck = base.concat(['q4'], mid); T.place('q0', 0, 0, 0); G.total = 72 + 12;
  } else { const i = base.indexOf(DATA.startId); base.splice(i, 1); RNG.shuffle(base); G.deck = base; T.place(DATA.startId, 0, 0, 0); G.total = 72; }
  G.deckN = G.deck.length;
  G.order = G.players.map(p => p.i); G.ordPos = RNG.int(G.order.length); G.cur = G.order[G.ordPos];
  log('¡Se abre el valle! Juegan ' + G.players.map(p => p.name).join(', ') + '. Empieza ' + P(G.cur).name + '.');
  return G;
}
function loadGame(g) { G = g; bindT(); return G; }

function award(f, per, pts, final) {
  const top = Math.max(...Object.values(per)); const win = Object.keys(per).filter(s => per[s] === top).map(Number);
  win.forEach(s => { P(s).score += pts; });
  return win;
}
const KIND = { R: 'camino', C: 'poblado', M: 'ermita', F: 'chacra' };
/** puntúa los rasgos dados (cerrados, o todos si final); devuelve lista de eventos */
async function settle(fs, final) {
  for (const f of fs) {
    const per = featVecinos(f); if (!Object.keys(per).length) continue;
    if (f.t === 'F' ? !final : (!final && !T.closed(f))) continue;
    const pts = worth(f); const win = award(f, per, pts, final);
    log(win.map(s => P(s).name).join(' y ') + ' ' + (win.length > 1 ? 'suman' : 'suma') + ' ' + pts + ' por ' + KIND[f.t] + (final && !(f.t === 'F') && !T.closed(f) ? ' sin cerrar' : '') + (f.t === 'F' ? ' (' + (pts / 3) + ' poblados)' : '') + '.', win[0]);
    const mine = G.vecinos.filter(m => f.nodes.some(n => n.x === m.x && n.y === m.y && n.s === m.seg));
    await H.scored({ seats: win, pts, kind: f.t, nodes: f.nodes, vecinos: mine.map(m => Object.assign({}, m)) });
    G.vecinos = G.vecinos.filter(m => !mine.includes(m)); mine.forEach(m => { P(m.seat).supply++; });
    await H.returned({ vecinos: mine.map(m => Object.assign({}, m)) }); H.stat(); await H.sync();
  }
}
async function finish() {
  G.phase = 'final'; G.held = null;
  const fs = T.features(); const all = Object.values(fs);
  await settle(all.filter(f => f.t !== 'F'), true);
  await settle(Object.values(T.features()).filter(f => f.t === 'F'), true);
  const top = Math.max(...G.players.map(p => p.score)); G.winners = G.players.filter(p => p.score === top).map(p => p.i); G.winner = G.winners[0]; G.phase = 'over';
  log('Fin del valle. ' + (G.winners.length > 1 ? 'Empatan ' + G.winners.map(i => P(i).name).join(' y ') : 'Gana ' + P(G.winner).name) + ' con ' + top + ' puntos.', G.winner);
  await H.gameOver(G.players.map(p => p.score), G.winners);
}

async function playTurn() {
  if (G.winner != null) return;
  const p = P(G.cur); G.tn++;
  await H.turnStart(p.i);
  let id = null, moves = [];
  while (G.deck.length) {
    id = G.deck.pop(); G.deckN = G.deck.length; G.held = id; moves = legal(id); await H.drawn(p.i, id);
    if (moves.length) break;
    G.discarded++; log(p.name + ' roba «' + DEFS[id].name + '», que no cabe en ningún sitio: se descarta.', p.i); G.held = null; await H.discarded(id); id = null;
  }
  if (id == null) { await finish(); return; }
  const pick = await H.placeTile(p.i, { tile: id, moves, river: isRiver(id) });
  T.place(id, pick.x, pick.y, pick.rot); G.held = null; G.last = { x: pick.x, y: pick.y }; log(p.name + ' coloca «' + DEFS[id].name + '».', p.i);
  await H.tilePlaced(p.i, { id, x: pick.x, y: pick.y, rot: pick.rot }); await H.sync();
  const options = vecinoOptions(p, pick.x, pick.y);
  if (options.length) {
    const seg = await H.placeVecino(p.i, { x: pick.x, y: pick.y, options });
    if (seg !== pass) { const o = options.find(q => q.seg === seg); const m = { seat: p.i, x: pick.x, y: pick.y, seg, lying: o.kind === 'F' }; G.vecinos.push(m); p.supply--; log(p.name + ' pone un vecino en ' + (o.kind === 'F' ? 'una chacra' : 'un ' + KIND[o.kind]) + '.', p.i); await H.vecinoPlaced(Object.assign({}, m)); H.stat(); }
  }
  await settle(touched(T, pick.x, pick.y), false);
  if (!G.deck.length) { await finish(); return; }
  G.ordPos = (G.ordPos + 1) % G.order.length; G.cur = G.order[G.ordPos]; await H.sync();
}

function checkInvariants() {
  const errs = [], cells = Object.keys(G.cells), per = {};
  G.players.forEach(p => { per[p.i] = 0; if (p.score < 0) errs.push(p.name + ' con puntos negativos'); if (p.supply < 0 || p.supply > MAXM) errs.push(p.name + ' con reserva inválida'); });
  G.vecinos.forEach(m => { per[m.seat]++; if (!G.cells[m.x + ',' + m.y]) errs.push('vecino sobre casilla vacía'); });
  G.players.forEach(p => { if (per[p.i] + p.supply !== MAXM) errs.push(p.name + ': vecinos ' + per[p.i] + ' + reserva ' + p.supply + ' ≠ ' + MAXM); });
  if (cells.length + G.deck.length + G.discarded + (G.held ? 1 : 0) !== G.total) errs.push('losetas no cuadran: ' + cells.length + '+' + G.deck.length + '+' + G.discarded + '+' + (G.held ? 1 : 0) + ' ≠ ' + G.total);
  cells.forEach(k => { const [x, y] = k.split(',').map(Number), c = G.cells[k]; for (let s = 0; s < 4; s++) { const nb = G.cells[(x + Forja.tiles.DX[s]) + ',' + (y + Forja.tiles.DY[s])]; if (!nb) continue; const o = (s + 2) % 4; for (let j = 0; j < 3; j++) if (DEFS[c.id].segs[T.slotSeg(c.id, c.rot, s * 3 + j)].t !== DEFS[nb.id].segs[T.slotSeg(nb.id, nb.rot, o * 3 + 2 - j)].t) errs.push('borde incoherente en ' + k); } });
  return errs;
}

const API = { settle, finish, DEFS, legal, isLegal, vecinoOptions, worth, touched, featVecinos, getT: () => T, riverOk, botTile, botVecino, KIND, pass };
Forja.defineGame({
  id: 'valle-de-atarraya', name: 'Valle de Atarraya', players: [2, 5], port: 5432,
  characters: DATA.characters,
  lobbyOptions: [{ id: 'river', label: 'Quebrada (río) al inicio', hint: '12 losetas de agua que se colocan primero, del manantial a la laguna' }],
  newGame, loadGame, getG: () => G, playTurn, checkInvariants, H, DATA, API,
  net: {
    fire: ['stat', 'sync', 'fx', 'drawn', 'tilePlaced', 'vecinoPlaced', 'scored', 'returned', 'discarded'], timed: ['turnStart', 'gameOver'],
    inter: { placeTile: a => a[0], placeVecino: a => a[0] }, noop: [], actions: {},
    privacy: { emptyPaths: ['deck'] }
  }
});
