/* =====================================================================
   Carrera del Anillo — reglas (lógica pura: corre en Node y en el navegador, sin DOM)
   · Todo azar sale de Forja.rng (semilla en G.seed / G.rs).
   · Toda decisión pasa por el anfitrión H (H.waitRoll, H.askReroll, H.choose); los eventos visuales por H.turnStart/dice/move/victory/stat/sync.
   · El estado G es JSON puro.
   ===================================================================== */
let G = null;
const RNG = Forja.rng(() => G);
const DICE = Forja.dice.make(RNG);
const SP = {}; DATA.board.forEach((s, i) => { SP[s.id] = Object.assign({ idx: i }, s); });
const ITEM = {}; DATA.shop.forEach(it => { ITEM[it.id] = it; });
const CHAR = {}; DATA.characters.forEach(c => { CHAR[c.id] = c; });
const P = i => G.players[i];

/* ---------- anfitrión por defecto: decide solo (simulaciones, "Decidir por él") ---------- */
Forja.host.ask('waitRoll', { seat: a => a[0], validate: (a, v) => v === 'roll', fallback: () => 'roll' });
Forja.host.ask('askReroll', { seat: a => a[0], validate: (a, v) => Number.isInteger(v) && v >= -1 && v < a[1].vals.length, fallback: () => -1 });
const H = Forja.host.makeDefault(['turnStart', 'dice', 'move', 'victory', 'stat', 'sync', 'log', 'fx']);

/* ---------- partida ---------- */
function log(msg, p) { return Forja.log.add(G, H, msg, p); }
function newGame(opts) {
  G = { v: 1, seed: 0, rs: 0, uid: 0, logN: 0, tn: 0, cur: 0, ordPos: 0, winner: null, phase: 'setup', opts: { laps: opts.laps || DATA.laps }, players: [], order: [], log: [] };
  Forja.seedState(G, opts.seed);
  opts.players.forEach((pp, i) => {
    const c = CHAR[pp.ch] || DATA.characters[i % DATA.characters.length];
    G.players.push({ i, name: pp.name || ('Jugador ' + (i + 1)), ch: c.id, color: c.color, at: 's0', laps: 0, coins: DATA.startCoins, items: [], shield: false });
  });
  G.order = G.players.map(p => p.i); G.cur = G.order[0];
  log('¡Comienza la carrera! Salen ' + G.players.map(p => p.name).join(', ') + '.');
  return G;
}
function loadGame(g) { G = g; return G; }

const moveBonus = p => p.items.includes('botas') ? 1 : 0;
const diceCount = p => p.items.includes('dado') ? 2 : 1;

async function shop(p) {
  for (;;) {
    const opts = DATA.shop.filter(it => !p.items.includes(it.id) || it.id === 'escudo').map(it => ({ it, label: it.name + ' (' + it.cost + ' monedas) — ' + it.text, disabled: p.coins < it.cost || (it.id !== 'escudo' && p.items.includes(it.id)) || (it.id === 'escudo' && p.shield) }));
    const options = opts.map(o => ({ label: o.label, disabled: o.disabled })).concat([{ label: 'Salir de la tienda' }]);
    const k = await H.choose(p.i, { prompt: 'Tienda: tienes ' + p.coins + ' monedas', options });
    if (k < 0 || k >= opts.length) return;
    const it = opts[k].it; p.coins -= it.cost; if (it.id === 'escudo') p.shield = true; else p.items.push(it.id);
    log(p.name + ' compra ' + it.name + '.', p.i); H.stat(p.i); await H.sync();
  }
}

async function land(p) {
  const sp = SP[p.at];
  if (sp.type === 'coin') { p.coins += 2; log(p.name + ' encuentra 2 monedas en ' + sp.name + '.', p.i); H.stat(p.i); }
  else if (sp.type === 'trap') {
    if (p.shield) { p.shield = false; log('El escudo de ' + p.name + ' lo protege del ' + sp.name + '.', p.i); }
    else { const n = DATA.board.length; const path = [DATA.board[Forja.board.ringStep(sp.idx, 1, n, -1)].id, DATA.board[Forja.board.ringStep(sp.idx, 2, n, -1)].id]; p.at = path[1]; log(p.name + ' cae en ' + sp.name + ' y retrocede 2 espacios.', p.i); await H.move(p.i, path); }
  } else if (sp.type === 'shop') { await shop(p); }
  H.sync();
}

async function playTurn() {
  const p = P(G.cur); G.tn++; G.phase = 'move';
  await H.turnStart(p.i);
  await H.waitRoll(p.i, {});
  let vals = DICE.roll(diceCount(p)); await H.dice(vals, { label: 'Avance', seat: p.i });
  if (p.coins >= 1) { const k = await H.askReroll(p.i, { vals: vals.slice(), label: 'Avance' }); if (k >= 0) { p.coins--; vals[k] = RNG.die(6); log(p.name + ' paga 1 moneda y repite el dado.', p.i); H.stat(p.i); await H.dice([vals[k]], { label: 'Repetición', seat: p.i }); } }
  const steps = Math.max(...vals) + moveBonus(p);
  const n = DATA.board.length; const from = SP[p.at].idx; const path = []; for (let k = 1; k <= steps; k++) path.push(DATA.board[(from + k) % n].id);
  const to = SP[path[path.length - 1]].idx; p.laps += Math.floor((from + steps) / n); p.at = DATA.board[to].id;
  log(p.name + ' avanza ' + steps + ' hasta ' + SP[p.at].name + '.', p.i); await H.move(p.i, path);
  if (p.laps >= G.opts.laps) { G.winner = p.i; log('¡' + p.name + ' gana la carrera!', p.i); await H.victory(p.i); return; }
  await land(p);
  G.ordPos = (G.ordPos + 1) % G.order.length; G.cur = G.order[G.ordPos];
}

function checkInvariants(atStart) {
  const errs = [];
  G.players.forEach(p => { if (!SP[p.at]) errs.push(p.name + ' en espacio inválido'); if (p.coins < 0) errs.push(p.name + ' con monedas negativas'); if (new Set(p.items).size !== p.items.length) errs.push(p.name + ' con objetos repetidos'); if (p.laps < 0 || p.laps > G.opts.laps) errs.push(p.name + ' con vueltas inválidas'); });
  return errs;
}

Forja.defineGame({
  id: 'carrera', name: 'Carrera del Anillo', players: [2, 4], port: 5430,
  characters: DATA.characters.map(c => ({ id: c.id, name: c.name, color: c.color })),
  lobbyOptions: [],
  /* libreta del mando (modo mesa): categorías × columnas con marcas; opcional. Ejemplo de uso del widget genérico */
  notepad: { title: 'Apuntes de la carrera', cols: 'players', marks: ['', '✓', '✗', '?'], categories: [{ name: 'Casillas peligrosas', items: ['Rojas', 'Moradas'] }, { name: 'Quién tiene escudo', items: ['Escudo'] }] },
  newGame, loadGame, getG: () => G, playTurn, checkInvariants, H, DATA,
  net: {
    fire: ['stat', 'sync', 'fx'], timed: ['turnStart', 'dice', 'move', 'victory'], inter: {}, noop: [], idleAsk: 'waitRoll', actions: {},
    privacy: {}      // no hay información privada en este juego: se envía todo menos la semilla y el registro
  }
});
