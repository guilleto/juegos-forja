/* =====================================================================
   El Crimen de la Hacienda Ceiba — reglas (lógica pura: Node y navegador, sin DOM)
   · Todo azar sale de Forja.rng (G.seed / G.rs). Toda decisión pasa por el anfitrión H.
   · G es JSON puro. Información privada: G.env (sobre), players[i].hand y players[i].seen (ver snapshot).
   ===================================================================== */
let G = null;
const RNG = Forja.rng(() => G);
const DICE = Forja.dice.make(RNG);
const WHO = {}; DATA.who.forEach((c, k) => { WHO[c.id] = Object.assign({ k }, c); });
const WEAPON = {}; DATA.weapons.forEach(c => { WEAPON[c.id] = c; });
const ROOM = {}; DATA.rooms.forEach(r => { ROOM[r.id] = r; });
const cardType = id => WHO[id] ? 'who' : WEAPON[id] ? 'weapon' : ROOM[id] ? 'room' : null;
const cardName = id => (WHO[id] || WEAPON[id] || ROOM[id] || { name: id }).name;
const P = i => G.players[i];

/* ---------- grafo: casillas de pasillo "x,y" + arista casilla-puerta ↔ sala; pasajes aparte ---------- */
const ADJ = {}, SECRET = {};
(() => {
  const M = DATA.map, free = (x, y) => /[.1-9]/.test((M[y] || '')[x] || '#'), id = (x, y) => x + ',' + y;
  DATA.rooms.forEach(r => { ADJ[r.id] = []; if (r.secret) SECRET[r.id] = r.secret; });
  for (let y = 0; y < M.length; y++) for (let x = 0; x < M[y].length; x++) if (free(x, y)) { const a = ADJ[id(x, y)] = []; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { if (free(x + dx, y + dy)) a.push(id(x + dx, y + dy)); }); }
  DATA.rooms.forEach(r => r.doors.forEach(([x, y]) => { ADJ[id(x, y)].push(r.id); ADJ[r.id].push(id(x, y)); }));
})();
const isRoom = n => !!ROOM[n];
/** Casillas alcanzables con ≤ steps pasos: no se atraviesan peones ni salas (entrar a una sala termina el movimiento). */
function reach(from, steps, blocked) {
  const dist = { [from]: 0 }, par = {}, q = [from];
  while (q.length) { const u = q.shift(); if (dist[u] >= steps || (isRoom(u) && u !== from)) continue; for (const v of ADJ[u]) if (!(v in dist) && !blocked.has(v)) { dist[v] = dist[u] + 1; par[v] = u; q.push(v); } }
  return { dist, par };
}
const occupied = exceptWho => new Set(Object.keys(G.pos).filter(w => w !== exceptWho).map(w => G.pos[w]).filter(n => !isRoom(n)));
function pathTo(par, from, to) { const p = []; for (let n = to; n !== from; n = par[n]) p.unshift(n); return p; }
function walkDist(a, b) { const d = { [a]: 0 }, q = [a]; while (q.length) { const u = q.shift(); if (u === b) return d[u]; (ADJ[u] || []).concat(SECRET[u] ? [SECRET[u]] : []).forEach(v => { if (!(v in d)) { d[v] = d[u] + 1; q.push(v); } }); } return 99; }

/* ---------- conocimiento (lo usa también el anfitrión automático) ---------- */
const known = p => new Set(p.hand.concat(G.faceUp, p.seen));
const unknownOf = (p, type) => { const e = (p.ded || []).find(c => cardType(c) === type); return e ? [e] : DATA.cards.filter(c => cardType(c) === type && !known(p).has(c)); };   // p.ded: cartas que p deduce que están en el sobre (nadie pudo refutarlas)
const certain = p => ['who', 'weapon', 'room'].every(t => unknownOf(p, t).length === 1);
const solution = p => ({ who: unknownOf(p, 'who')[0], weapon: unknownOf(p, 'weapon')[0], room: unknownOf(p, 'room')[0] });

/* ---------- preguntas al anfitrión y su respuesta automática (un detective sencillo) ---------- */
const okIdx = (a, v) => Number.isInteger(v) && v >= 0 && v < a[1].options.length && !a[1].options[v].disabled;
Forja.host.ask('waitRoll', { seat: a => a[0], validate: (a, v) => v === 'roll' || v === 'back', fallback: () => 'roll' });   // 'back': vuelve al menú de inicio de turno
Forja.host.ask('turnAct', { seat: a => a[0], validate: okIdx, fallback: a => {
  const p = P(a[0]), o = a[1].options, ix = k => o.findIndex(x => x.k === k && !x.disabled), here = G.pos[p.ch];
  const sol = certain(p) ? solution(p) : null;
  if (sol && here === sol.room && ix('accuse') >= 0) return ix('accuse');
  const unkRooms = unknownOf(p, 'room');
  if (a[1].phase === 'move') {
    if (!sol && isRoom(here) && ix('stay') >= 0 && p.botStay !== G.tn - G.order.length && (unkRooms.includes(here) || unknownOf(p, 'who').length > 1 || unknownOf(p, 'weapon').length > 1)) { p.botStay = G.tn; return ix('stay'); }
    if (ix('passage') >= 0 && (sol ? SECRET[here] === sol.room : unkRooms.includes(SECRET[here]))) return ix('passage');
    return ix('roll');
  }
  return ix('suggest') >= 0 ? ix('suggest') : ix('end');
} });
Forja.host.ask('goTo', { seat: a => a[0], validate: (a, v) => typeof v === 'string' && a[1].options.includes(v), fallback: a => {
  const p = P(a[0]), tg = unknownOf(p, 'room'), targets = certain(p) ? [solution(p).room] : tg.length ? tg : DATA.rooms.map(r => r.id);
  let best = null, bd = 1e9; a[1].options.forEach(n => { const d = Math.min(...targets.map(t => walkDist(n, t))) + RNG.rnd() * .5; if (d < bd) { bd = d; best = n; } }); return best;
} });
Forja.host.ask('suggest', { seat: a => a[0], validate: (a, v) => v === null || (!!v && !!WHO[v.who] && !!WEAPON[v.weapon]),   // null = volver atrás
  fallback: a => {
  const p = P(a[0]), pick = (t, all) => { const u = unknownOf(p, t); return RNG.pick(u.length ? u : all); }; return { who: pick('who', DATA.who.map(c => c.id)), weapon: pick('weapon', DATA.weapons.map(c => c.id)) };
} });
Forja.host.ask('refute', { seat: a => a[0], validate: (a, v) => a[1].cards.includes(v), fallback: a => RNG.pick(a[1].cards) });
Forja.host.ask('accuse', { seat: a => a[0], validate: (a, v) => v === null || (!!v && !!WHO[v.who] && !!WEAPON[v.weapon] && v.room === a[1].room),   // null = volver atrás
  fallback: a => {
  const p = P(a[0]); if (certain(p) && solution(p).room === a[1].room) return solution(p); const pick = (t, all) => { const u = unknownOf(p, t); return RNG.pick(u.length ? u : all); };
  return { who: pick('who', DATA.who.map(c => c.id)), weapon: pick('weapon', DATA.weapons.map(c => c.id)), room: a[1].room };
} });
const H = Forja.host.makeDefault(['turnStart', 'dice', 'moved', 'suggestion', 'refuted', 'shown', 'accusation', 'eliminated', 'won', 'stat', 'sync', 'log', 'fx']);

/* ---------- partida ---------- */
function log(msg, p) { return Forja.log.add(G, H, msg, p); }
function newGame(opts) {
  const pl = opts.players, n = pl.length; if (n < 3 || n > 6) throw new Error('3 a 6 jugadores');
  G = { v: 1, seed: 0, rs: 0, uid: 0, logN: 0, tn: 0, cur: 0, ordPos: 0, winner: null, phase: 'setup', players: [], order: [], log: [], pos: {}, wpos: {}, faceUp: [], env: null, last: null };
  Forja.seedState(G, opts.seed);
  const used = new Set();
  pl.forEach((pp, i) => { let c = WHO[pp.ch]; if (!c || used.has(c.id)) c = DATA.who.find(w => !used.has(w.id)); used.add(c.id); G.players.push({ i, name: pp.name || ('Jugador ' + (i + 1)), ch: c.id, color: c.color, out: false, hand: [], seen: [], ded: [] }); });
  G.order = G.players.map(p => p.i).sort((a, b) => WHO[P(a).ch].k - WHO[P(b).ch].k); G.cur = G.order[0];
  const pick = t => RNG.pick(DATA.cards.filter(c => cardType(c) === t));
  G.env = { who: pick('who'), weapon: pick('weapon'), room: pick('room') };
  const rest = RNG.shuffle(DATA.cards.filter(c => c !== G.env.who && c !== G.env.weapon && c !== G.env.room)), each = Math.floor(rest.length / n);
  G.players.forEach(p => { p.hand = rest.splice(0, each); }); G.faceUp = rest.splice(0);
  DATA.who.forEach(w => { G.pos[w.id] = w.start.join(','); });
  RNG.shuffle(DATA.rooms.map(r => r.id)).forEach((r, k) => { if (DATA.weapons[k]) G.wpos[DATA.weapons[k].id] = r; });
  log('Don Aurelio Montoya yace sin vida en La Ceiba. Investigan: ' + G.players.map(p => p.name + ' (' + WHO[p.ch].name + ')').join(', ') + '.');
  if (G.faceUp.length) log('Cartas boca arriba: ' + G.faceUp.map(cardName).join(', ') + '.');
  return G;
}
function loadGame(g) { G = g; return G; }

const nextTurn = () => { do { G.ordPos = (G.ordPos + 1) % G.order.length; G.cur = G.order[G.ordPos]; } while (P(G.cur).out && G.winner == null); };
const alive = () => G.players.filter(p => !p.out);

async function doMove(p, dest, par, from) {
  const path = par ? pathTo(par, from, dest) : [dest]; G.pos[p.ch] = dest;
  log(p.name + ' se mueve a ' + (isRoom(dest) ? ROOM[dest].name : 'un pasillo') + '.', p.i); await H.moved(p.ch, path);
}
async function doSuggest(p) {
  const room = G.pos[p.ch], s = await H.suggest(p.i, { room, who: DATA.who.map(c => c.id), weapons: DATA.weapons.map(c => c.id) });
  if (!s) return false;   // volvió atrás: no se gasta la sugerencia
  G.pos[s.who] = room; G.wpos[s.weapon] = room;
  G.last = { seat: p.i, who: s.who, weapon: s.weapon, room }; log(p.name + ' sugiere: ' + WHO[s.who].name + ', ' + WEAPON[s.weapon].name + ', ' + ROOM[room].name + '.', p.i);
  await H.suggestion(p.i, G.last);
  const ord = G.order, at = ord.indexOf(p.i);
  for (let k = 1; k < ord.length; k++) {
    const q = P(ord[(at + k) % ord.length]), m = [s.who, s.weapon, room].filter(c => q.hand.includes(c));
    if (!m.length) { log(q.name + ' no tiene ninguna de esas cartas.', q.i); continue; }
    const card = m.length === 1 ? m[0] : await H.refute(q.i, { by: p.i, cards: m, suggestion: G.last });
    if (!p.seen.includes(card)) p.seen.push(card);
    log(q.name + ' muestra una carta a ' + p.name + '.', q.i); await H.shown(p.i, card, q.i); await H.refuted(p.i, q.i); return true;
  }
  log('Nadie pudo refutar la sugerencia de ' + p.name + '.', p.i);
  [s.who, s.weapon, room].forEach(c => { if (!p.hand.includes(c) && !G.faceUp.includes(c) && !p.ded.includes(c)) p.ded.push(c); });   // lo que nadie tiene y yo tampoco, está en el sobre
  await H.refuted(p.i, null); return true;
}
async function doAccuse(p) {
  const a = await H.accuse(p.i, { who: DATA.who.map(c => c.id), weapons: DATA.weapons.map(c => c.id), room: G.pos[p.ch] });   // solo se acusa nombrando la sala en la que estás
  if (!a) return false;   // volvió atrás (o no confirmó)
  const ok = a.who === G.env.who && a.weapon === G.env.weapon && a.room === G.env.room;
  log(p.name + ' acusa: ' + WHO[a.who].name + ', ' + WEAPON[a.weapon].name + ', ' + ROOM[a.room].name + '.', p.i); await H.accusation(p.i, a, ok);
  if (ok) { G.winner = p.i; log('¡' + p.name + ' resuelve el caso!', p.i); await H.won(p.i, G.env); return true; }
  p.out = true; log(p.name + ' se equivocó y queda fuera (sigue mostrando cartas).', p.i); await H.eliminated(p.i);
  if (alive().length === 1) { G.winner = alive()[0].i; log(P(G.winner).name + ' gana por descarte: es el único detective en pie.', G.winner); await H.won(G.winner, G.env); }
  return true;
}
const opt = (k, label, disabled) => ({ k, label, disabled: !!disabled });

async function playTurn() {
  if (G.winner != null) return;
  const p = P(G.cur); G.tn++; G.phase = 'move'; await H.turnStart(p.i);
  const here = G.pos[p.ch], inRoom = isRoom(here);
  const mo = [opt('roll', 'Tirar los dados y moverme')];
  if (inRoom && SECRET[here]) mo.push(opt('passage', 'Pasaje secreto a ' + ROOM[SECRET[here]].name));
  if (inRoom) mo.push(opt('stay', 'Quedarme en ' + ROOM[here].name + ' y sugerir'));
  mo.push(opt('accuse', inRoom ? 'Acusar en ' + ROOM[here].name : 'Acusar (solo dentro de una sala)', !inRoom));
  let k;
  for (;;) {   // el jugador puede volver atrás (acusación sin confirmar, dados sin tirar) hasta decidir de verdad
    k = mo[await H.turnAct(p.i, { phase: 'move', options: mo })].k;
    if (k === 'accuse') { if (!(await doAccuse(p))) continue; if (G.winner == null) nextTurn(); return; }
    if (k === 'roll' && (await H.waitRoll(p.i, {})) === 'back') continue;
    break;
  }
  if (k === 'passage') await doMove(p, SECRET[here], null);
  else if (k === 'roll') {
    const vals = DICE.roll(DATA.dice); await H.dice(vals, { seat: p.i, label: 'Movimiento' }); const steps = vals.reduce((a, b) => a + b, 0);
    const { dist, par } = reach(here, steps, occupied(p.ch)), options = Object.keys(dist).filter(n => n !== here);
    if (!options.length) log(p.name + ' no puede moverse (sacó ' + steps + ').', p.i);
    else { const dest = await H.goTo(p.i, { options, steps, from: here }); await doMove(p, dest, par, here); }
  }
  G.phase = 'act'; let can = isRoom(G.pos[p.ch]);
  for (;;) {
    const ao = []; if (can) ao.push(opt('suggest', 'Sugerir en ' + ROOM[G.pos[p.ch]].name)); const at = G.pos[p.ch]; ao.push(opt('accuse', isRoom(at) ? 'Acusar en ' + ROOM[at].name : 'Acusar (solo dentro de una sala)', !isRoom(at)), opt('end', 'Terminar el turno'));
    const kk = ao[await H.turnAct(p.i, { phase: 'act', options: ao })].k;
    if (kk === 'suggest') { if (await doSuggest(p)) { can = false; await H.sync(); } continue; }
    if (kk === 'accuse' && !(await doAccuse(p))) continue;
    break;
  }
  if (G.winner == null) nextTurn();
}

function checkInvariants(atStart) {
  const e = [], all = G.players.flatMap(p => p.hand).concat(G.faceUp, [G.env.who, G.env.weapon, G.env.room]);
  if (all.length !== 21 || new Set(all).size !== 21) e.push('las 21 cartas no están repartidas exactamente una vez');
  G.players.forEach(p => { if (p.seen.some(c => [G.env.who, G.env.weapon, G.env.room].includes(c))) e.push(p.name + ' vio una carta del sobre'); if (p.seen.some(c => p.hand.includes(c))) e.push(p.name + ' vio una carta propia'); if (p.ded.some(c => ![G.env.who, G.env.weapon, G.env.room].includes(c))) e.push(p.name + ' dedujo mal el sobre'); });
  const cells = {}; DATA.who.forEach(w => { const n = G.pos[w.id]; if (!ADJ[n]) e.push('peón fuera del tablero: ' + w.id); else if (!isRoom(n)) { if (cells[n]) e.push('dos peones en ' + n); cells[n] = 1; } });
  DATA.weapons.forEach(w => { if (!ROOM[G.wpos[w.id]]) e.push('arma fuera de sala: ' + w.id); });
  if (G.winner == null && !alive().length) e.push('nadie sigue en juego');
  return e;
}

/* vista por asiento: solo tu mano y lo que te mostraron; el sobre solo al terminar; la mesa (seat -1) no ve cartas */
function snapshot(g, seat) {
  const o = Forja.privateView(g, seat, { dropKeys: ['env'], players: p => Object.assign({}, p, { hand: [], seen: [], ded: [], handN: p.hand.length }) });
  o.players = o.players.map(p => p.handN == null ? Object.assign({}, p, { handN: p.hand.length }) : p);
  if (g.winner != null) o.env = g.env; return o;
}
const API = { reach, pathTo, walkDist, isRoom, cardType, cardName, ADJ, SECRET, WHO, WEAPON, ROOM, known, unknownOf, certain, solution, snapshot };

Forja.defineGame({
  id: 'hacienda-ceiba', name: 'El Crimen de la Hacienda Ceiba', players: [3, 6], port: 5450,
  characters: DATA.characters, lobbyOptions: [], notepad: DATA.notepad,
  newGame, loadGame, getG: () => G, playTurn, checkInvariants, H, DATA, API,
  botSeat: { shown: a => a[0] },   // al bot no se le enseña la carta en pantalla (la anota el propio juego en p.seen)
  net: {
    fire: ['stat', 'sync', 'fx', 'eliminated'], timed: ['turnStart', 'dice', 'moved', 'suggestion', 'refuted', 'accusation', 'won'],
    inter: { shown: a => a[0] }, noop: [], idleAsk: 'waitRoll', actions: {}, snapshot
  }
});
