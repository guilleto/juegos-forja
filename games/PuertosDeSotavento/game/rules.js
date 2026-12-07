/* =====================================================================
   Puertos de Sotavento — reglas (lógica pura: corre en Node y en el navegador, sin DOM)
   · Todo azar sale de Forja.rng (G.seed / G.rs). Toda decisión pasa por el anfitrión H (el fallback de cada pregunta es el bot).
   · G es JSON puro. Cartas de distrito = {u,id,d} de Forja.cards. Privado: G.priv, manos, G.deck/G.decks y p.roles.
   · Un «turno» de playTurn() es un paso: la selección de oficios de la ronda, o el turno de UN oficio llamado.
   ===================================================================== */
let G = null;
const RNG = Forja.rng(() => G);
let CARDS = null;
const ROLE = {}; DATA.roles.forEach(r => { ROLE[r.rank] = r; ROLE[r.id] = r; });
const DST = {}; DATA.districts.forEach(d => { DST[d.id] = d; });
const COLORS = Object.keys(DATA.colors);
const P = i => G.players[i];
const dn = c => DST[c.id].name;
const dcost = c => DST[c.id].cost;
const deckOf = () => CARDS.deck('dist');

/* ---------- consultas ---------- */
const hasD = (p, id) => p.city.some(c => c.id === id);
const colorOf = c => DST[c.id].color;
const countColor = (p, color) => p.city.filter(c => colorOf(c) === color).length;
const goalN = () => (G && G.opts && G.opts.goal) || DATA.goal;
const complete = p => p.city.length >= goalN();
const roleOfSeat = (p, rank) => G.priv.rolePick[rank] === p.i;
/** Distritos que el Corsario puede destruir en la ciudad de q (si destruye otro distinto del Arsenal, ignorando=true sin protección). */
function protectedFrom(q, c, ign) {
  if (ign) return false;
  if (complete(q)) return true;
  if (c.id === 'fortin') return true;
  const frayHere = G.priv.rolePick[5] === q.i && G.priv.killed !== 5 && G.revealed[5] === q.i;
  return frayHere;
}
const cashFor = (p, role) => { const r = ROLE[role]; let n = 0; if (r.kind) n += countColor(p, r.kind); if (hasD(p, 'academia') && r.kind) { /* la Academia ya cuenta como del color del oficio */ n += p.city.filter(c => c.id === 'academia').length; } return n; };
function scoreOf(p) {
  let s = p.city.reduce((a, c) => a + dcost(c), 0) + p.city.filter(c => c.id === 'almirantazgo').length * 2;
  const idx = p.city.findIndex(c => c.id === 'bahia-bruma'), others = p.city.filter((c, k) => k !== idx), set = new Set(others.map(colorOf));
  const missing = COLORS.filter(c => !set.has(c)).length, five = idx >= 0 ? missing <= 1 : missing === 0;
  if (five) s += 3;
  if (G.firstFull === p.i) s += 4; else if (complete(p)) s += 2;
  return s;
}

/* ---------- preguntas al anfitrión y respuesta automática (el bot) ---------- */
const isInt = Number.isInteger, enabledIdx = (o, v) => isInt(v) && v >= 0 && v < o.length && !o[v].disabled;
const rankScore = (p, r) => {
  const others = G.players.filter(q => q.i !== p.i), rich = Math.max(...others.map(q => q.city.length)), avgGold = others.reduce((a, q) => a + q.gold, 0) / Math.max(1, others.length);
  const k = ROLE[r].kind, col = k ? countColor(p, k) : 0; let s = RNG.rnd() * .6;
  switch (r) {
    case 1: s += 1.4 + (rich >= 5 ? 1 : 0); break;
    case 2: s += .9 + (avgGold >= 3.5 ? 1 : 0) + (p.gold < 2 ? .3 : 0); break;
    case 3: s += .5 + (p.hand.length <= 1 && others.some(q => q.hand.length >= 3) ? 2.5 : 0); break;
    case 4: s += 1.3 + col + (G.crown === p.i ? .6 : 0); break;
    case 5: s += 1.1 + col + (rich >= 5 ? .8 : 0); break;
    case 6: s += 1.6 + col + (p.gold < 3 ? .7 : 0); break;
    case 7: s += .6 + (p.gold >= 4 ? 1.6 : 0) + (p.hand.length <= 1 ? 1 : 0) + (p.hand.length >= 4 && p.gold >= 6 ? 1 : 0); break;
    case 8: s += .6 + col + (rich >= 6 ? 1.2 : 0); break;
  }
  return s;
};
Forja.host.ask('pickRole', { seat: a => a[0], validate: (a, v) => a[1].options.includes(v), fallback: a => { const p = P(a[0]); let b = a[1].options[0], bs = -1e9; a[1].options.forEach(r => { const s = rankScore(p, r); if (s > bs) { bs = s; b = r; } }); return b; } });
Forja.host.ask('dropRole', { seat: a => a[0], validate: (a, v) => a[1].options.includes(v), fallback: a => RNG.pick(a[1].options) });
Forja.host.ask('pickRank', { seat: a => a[0], validate: (a, v) => a[1].options.includes(v), fallback: a => {
  const o = a[1].options; if (a[1].kind === 'steal') return o.includes(6) && RNG.rnd() < .35 ? 6 : o.includes(4) && RNG.rnd() < .3 ? 4 : RNG.pick(o);
  return RNG.pick(o.filter(r => r >= 3).length ? o.filter(r => r >= 3) : o); } });
Forja.host.ask('pickPlayer', { seat: a => a[0], validate: (a, v) => a[1].options.includes(v), fallback: a => a[1].options.slice().sort((x, y) => P(y).hand.length - P(x).hand.length)[0] });
Forja.host.ask('pickCards', { seat: a => a[0], validate: (a, v) => Array.isArray(v) && v.every(x => isInt(x) && x >= 0 && x < a[1].cards.length) && new Set(v).size === v.length && v.length >= (a[1].min || 0) && v.length <= (a[1].max == null ? a[1].cards.length : a[1].max),
  fallback: a => { const p = P(a[0]), dup = a[1].cards.map((c, k) => (hasD(p, c.id) ? k : -1)).filter(k => k >= 0); const n = a[1].min || 0; return (dup.length ? dup : a[1].cards.map((c, k) => k)).slice(0, Math.max(n, a[1].redraw ? dup.length : 0)); } });
Forja.host.ask('keep', { seat: a => a[0], validate: (a, v) => Array.isArray(v) && v.length === a[1].keep && new Set(v).size === v.length && v.every(x => isInt(x) && x >= 0 && x < a[1].cards.length),
  fallback: a => { const p = P(a[0]); return a[1].cards.map((c, k) => ({ k, s: (hasD(p, c.id) || p.hand.some(h => h.id === c.id) ? -10 : 0) + Math.min(dcost(c), p.gold + 4) + (countColor(p, colorOf(c)) ? 0 : 1) + RNG.rnd() * .5 })).sort((x, y) => y.s - x.s).slice(0, a[1].keep).map(x => x.k); } });
Forja.host.ask('pickDistrict', { seat: a => a[0], validate: (a, v) => isInt(v) && v >= 0 && v < a[1].options.length,
  fallback: a => { const me = a[0]; let b = 0, bs = -1e9; a[1].options.forEach((o, k) => { const q = P(o.seat), s = (o.seat === me ? -50 : 0) + dcost({ id: o.id }) + q.city.length * .8 + RNG.rnd() * .5 - o.cost * .5; if (s > bs) { bs = s; b = k; } }); return b; } });
Forja.host.ask('graveyard', { seat: a => a[0], validate: (a, v) => typeof v === 'boolean', fallback: a => P(a[0]).gold >= 3 });
Forja.host.ask('turnAct', { seat: a => a[0], validate: (a, v) => enabledIdx(a[1].options, v), fallback: a => botAct(a[0], a[1]) });

function botAct(seat, o) {
  const p = P(seat), L = o.options, first = k => L.findIndex(x => x.k === k && !x.disabled), st = o.state;
  const pre = ['kill', 'steal', 'destroyEarly'];
  if (!st.income) {
    for (const k of pre) if (first(k) >= 0) return first(k);
    if (first('swap') >= 0 && p.hand.length <= 1 && G.players.some(q => q.i !== seat && q.hand.length >= 3)) return first('swap');
    if (first('collect') >= 0) return first('collect');
    const cheap = Math.min(...p.hand.map(dcost).concat([99]));
    const cards = p.hand.length === 0 || (p.gold >= cheap && p.hand.length <= 1 && p.gold >= 4) || (p.gold >= 6 && p.hand.length <= 2) || hasD(p, 'archivo') || hasD(p, 'faro') ? 'income_cards' : 'income_gold';
    return first(cards) >= 0 ? first(cards) : first('income_gold');
  }
  if (first('collect') >= 0) return first('collect');
  const builds = L.map((x, k) => ({ x, k })).filter(z => z.x.k === 'build' && !z.x.disabled).sort((a, b) => (dcost({ id: b.x.id }) + (countColor(p, DST[b.x.id].color) ? 0 : 2)) - (dcost({ id: a.x.id }) + (countColor(p, DST[a.x.id].color) ? 0 : 2)));
  if (builds.length && !(builds[0].x.cost > p.gold)) return builds[0].k;
  if (first('destroy') >= 0 && (p.gold >= 3 || G.players.some(q => q.i !== seat && q.city.length >= 6))) return first('destroy');
  if (first('redraw') >= 0 && p.hand.some(c => hasD(p, c.id))) return first('redraw');
  if (first('swap') >= 0 && p.hand.length <= 1 && G.players.some(q => q.i !== seat && q.hand.length >= 3)) return first('swap');
  if (first('arsenal') >= 0 && G.players.some(q => q.i !== seat && q.city.length >= 6)) return first('arsenal');
  if (first('alambique') >= 0 && p.hand.some(c => hasD(p, c.id) || dcost(c) > p.gold + 3)) return first('alambique');
  if (first('astillero') >= 0 && p.gold >= 5) return first('astillero');
  return first('end');
}
const H = Forja.host.makeDefault(['turnStart', 'roundStart', 'rolePicked', 'roleCalled', 'killed', 'stolen', 'swapped', 'built', 'destroyed', 'crown', 'gameOver', 'stat', 'sync', 'log', 'fx']);

/* ---------- partida ---------- */
function log(msg, p) { return Forja.log.add(G, H, msg, p); }
function newGame(opts) {
  const pl = opts.players, n = pl.length; if (n < 2 || n > 7) throw new Error('2 a 7 jugadores');
  G = { v: 1, seed: 0, rs: 0, uid: 0, logN: 0, tn: 0, cur: 0, winner: null, phase: 'pick', round: 0, opts: { goal: opts.goal === 7 ? 7 : DATA.goal }, players: [], crown: 0, firstFull: null, endRound: false, revealed: {}, faceUp: [], queue: [], called: null, scores: null, log: [], priv: { rolePick: {}, killed: null, robbed: null, faceDown: null, down: [] } };
  Forja.seedState(G, opts.seed); CARDS = Forja.cards.make(G, RNG);
  CARDS.build('dist', DATA.districts.map(d => ({ id: d.id, count: d.count })));
  const used = new Set();
  pl.forEach((pp, i) => { let c = DATA.characters.find(x => x.id === pp.ch && !used.has(x.id)) || DATA.characters.find(x => !used.has(x.id)); used.add(c.id); G.players.push({ i, name: pp.name || ('Jugador ' + (i + 1)), ch: c.id, color: c.color, gold: DATA.startGold, hand: CARDS.drawN('dist', DATA.startHand), city: [], roles: [] }); });
  G.crown = RNG.int(n); G.cur = G.crown;
  log('Se abre la bahía de Sotavento: ' + G.players.map(p => p.name).join(', ') + '. La corona es de ' + P(G.crown).name + '.');
  return G;
}
function loadGame(g) { G = g; CARDS = Forja.cards.make(G, RNG); return G; }

const draw = n => CARDS.drawN('dist', n);
const bottom = c => { deckOf().draw.push(c); };
const faceUpCount = { 4: 2, 5: 1, 6: 0, 7: 0 };

/** Selección de oficios de la ronda. Devuelve cuando todos eligieron. */
async function pickPhase() {
  const n = G.players.length; G.round++; G.tn++; G.phase = 'pick'; G.revealed = {}; G.called = null; G.queue = [];
  G.priv = { rolePick: {}, killed: null, robbed: null, faceDown: null, down: [] }; G.players.forEach(p => { p.roles = []; });
  let avail = RNG.shuffle(DATA.roles.map(r => r.rank)); G.priv.faceDown = avail.shift(); G.faceUp = [];
  for (let k = 0; k < (faceUpCount[n] || 0); k++) { const i = avail.findIndex(r => r !== 4); G.faceUp.push(avail.splice(i, 1)[0]); }
  G.faceUp.sort((a, b) => a - b); avail.sort((a, b) => a - b);
  log('Ronda ' + G.round + '. ' + P(G.crown).name + ' lleva la corona.' + (G.faceUp.length ? ' Oficios descartados a la vista: ' + G.faceUp.map(r => ROLE[r].name).join(', ') + '.' : ''));
  await H.roundStart(G.round, G.faceUp.slice());
  const order = G.players.map((_, k) => (G.crown + k) % n), take = async (seat, opt) => {
    G.cur = seat; const r = await H.pickRole(seat, { options: opt.slice(), faceUp: G.faceUp.slice(), second: P(seat).roles.length > 0 });
    P(seat).roles.push(r); G.priv.rolePick[r] = seat; avail.splice(avail.indexOf(r), 1); log(P(seat).name + ' elige un oficio.', seat); await H.rolePicked(seat); };
  if (n >= 4) {
    for (let k = 0; k < n; k++) {
      const seat = order[k]; let opt = avail.slice();
      if (n === 7 && k === 6) { opt = avail.concat([G.priv.faceDown]); }
      const before = avail.slice(); G.cur = seat; const r = await H.pickRole(seat, { options: opt, faceUp: G.faceUp.slice() });
      P(seat).roles.push(r); G.priv.rolePick[r] = seat; if (r === G.priv.faceDown) G.priv.faceDown = before[0]; else avail.splice(avail.indexOf(r), 1);   // el 7.º puede quedarse la carta boca abajo y deja la otra
      log(P(seat).name + ' elige un oficio.', seat); await H.rolePicked(seat);
    }
  } else if (n === 3) {
    for (let k = 0; k < 6; k++) await take(order[k % 3], avail);
  } else {   // 2 jugadores: A elige; B elige y aparta una; A elige y aparta una; B elige y aparta la última
    const A = order[0], B = order[1], drop = async seat => { if (!avail.length) return; const r = avail.length === 1 ? avail[0] : await H.dropRole(seat, { options: avail.slice() }); avail.splice(avail.indexOf(r), 1); G.priv.down.push(r); };
    await take(A, avail); await take(B, avail); await drop(B); await take(A, avail); await drop(A); await take(B, avail); await drop(B);
  }
  G.priv.rolePickDone = true; G.phase = 'turns'; G.queue = DATA.roles.map(r => r.rank).filter(r => G.priv.rolePick[r] != null);
}

/* ---------- turno de un oficio ---------- */
const opt = (k, label, extra) => Object.assign({ k, label }, extra || {});
function buildOptions(p, rank, st) {
  const L = [], r = ROLE[rank];
  if (!st.income) {
    L.push(opt('income_gold', 'Tomar 2 de oro'));
    const need = hasD(p, 'archivo') ? 'quedarte con las 2' : hasD(p, 'faro') ? 'mirar 3 y elegir 1' : 'robar 2 y elegir 1';
    L.push(opt('income_cards', 'Robar cartas: ' + need));
  } else {
    const seen = new Set();
    p.hand.forEach(c => { if (seen.has(c.id)) return; seen.add(c.id); const dis = st.built >= st.maxBuild || hasD(p, c.id) || p.gold < dcost(c); L.push(opt('build', 'Construir ' + dn(c) + ' (' + dcost(c) + ')', { id: c.id, cost: dcost(c), disabled: dis, why: st.built >= st.maxBuild ? 'ya construiste' : hasD(p, c.id) ? 'ya la tienes' : p.gold < dcost(c) ? 'te falta oro' : '' }));  });
  }
  if (r.kind && !st.collected) { const n = cashFor(p, rank); if (n > 0 || !st.income) L.push(opt('collect', 'Cobrar ' + n + ' de oro por distritos ' + r.kind + 's', { disabled: n === 0 })); }
  if (!st.ability) {
    if (rank === 1) L.push(opt('kill', 'Asesinar a un oficio'));
    if (rank === 2) L.push(opt('steal', 'Elegir a quién robar'));
    if (rank === 3) { L.push(opt('swap', 'Cambiar tu mano con otro jugador')); L.push(opt('redraw', 'Descartar cartas y robar otras', { disabled: !p.hand.length })); }
    if (rank === 8) L.push(opt('destroy', 'Destruir un distrito', { disabled: !destroyTargets(p, false).length }));
  }
  if (st.income) {
    if (hasD(p, 'alambique') && !st.alambique) L.push(opt('alambique', 'Alambique: descartar 1 carta y ganar 1 de oro', { disabled: !p.hand.length }));
    if (hasD(p, 'astillero') && !st.astillero) L.push(opt('astillero', 'Astillero: pagar 2 de oro y robar 3 cartas', { disabled: p.gold < 2 }));
    if (hasD(p, 'arsenal')) L.push(opt('arsenal', 'Arsenal: sacrificarlo y destruir un distrito', { disabled: !destroyTargets(p, true).length }));
    L.push(opt('end', 'Terminar el turno'));
  }
  return L;
}
function destroyTargets(p, free) {
  const out = []; G.players.forEach(q => { q.city.forEach(c => { if (protectedFrom(q, c, free)) return; if (free && c.id === 'arsenal') return; const cost = free ? 0 : dcost(c) - 1; if (cost <= p.gold) out.push({ seat: q.i, id: c.id, cost, u: c.u }); }); }); return out;
}
async function destroy(p, free) {
  const t = destroyTargets(p, free); if (!t.length) return false;
  const k = await H.pickDistrict(p.i, { kind: free ? 'arsenal' : 'destroy', options: t }), o = t[k], q = P(o.seat), i = q.city.findIndex(c => c.u === o.u), c = q.city.splice(i, 1)[0];
  p.gold -= o.cost; log(p.name + (free ? ' sacrifica su Arsenal y destruye ' : ' destruye ') + dn(c) + ' de ' + q.name + (o.cost ? ' (paga ' + o.cost + ')' : '') + '.', p.i);
  await H.destroyed(o.seat, c.id);
  if (!free && o.seat !== p.i && hasD(q, 'pecio') && q.gold >= 1 && (await H.graveyard(q.i, { id: c.id, cost: 1 }))) { q.gold -= 1; q.hand.push(c); log(q.name + ' rescata ' + dn(c) + ' con el Pecio Salvado.', q.i); }
  else CARDS.discard(c);
  return true;
}
async function doIncome(p, rank, kind) {
  if (kind === 'gold') { p.gold += 2; log(p.name + ' toma 2 de oro.', p.i); }
  else {
    const both = hasD(p, 'archivo'), look = hasD(p, 'faro') ? 3 : 2;
    const cards = draw(look), k = Math.min(cards.length, both ? 2 : 1);
    if (cards.length) { const idx = cards.length <= k ? cards.map((c, x) => x) : await H.keep(p.i, { cards: cards.slice(), keep: k, prompt: both ? 'Elige cuáles conservar' : 'Elige 1 carta' }); cards.forEach((c, x) => { if (idx.includes(x)) p.hand.push(c); else bottom(c); }); }
    log(p.name + ' roba cartas.', p.i);
  }
  if (rank === 6) { p.gold += 1; log('El Armador gana 1 de oro extra.', p.i); }
  if (rank === 7) { const e = draw(2); e.forEach(c => p.hand.push(c)); log('El Maestro de Obras roba 2 cartas extra.', p.i); }
}
async function playRole(rank) {
  const seat = G.priv.rolePick[rank], r = ROLE[rank], p = P(seat); G.cur = seat; G.called = rank; G.revealed[rank] = seat; G.tn++;
  const killed = G.priv.killed === rank;
  await H.roleCalled(rank, seat, { killed });
  if (killed) { log(r.name + ' (' + p.name + ') fue asesinado: pierde su turno.', seat); await H.killed(rank, seat); if (rank === 4) log(p.name + ' recibirá la corona como heredero.', seat); return; }
  if (rank === 4) { G.crown = seat; log(p.name + ' toma la corona.', seat); await H.crown(seat); }
  if (G.priv.robbed === rank && G.priv.rolePick[2] != null) { const th = P(G.priv.rolePick[2]), n = p.gold; p.gold = 0; th.gold += n; log('El Contrabandista (' + th.name + ') roba ' + n + ' de oro a ' + p.name + '.', th.i); await H.stolen(seat, th.i, n); }
  await H.turnStart(seat, rank);
  const st = { income: false, built: 0, maxBuild: rank === 7 ? 3 : 1, collected: false, ability: false, alambique: false, astillero: false };
  for (let guard = 0; guard < 60 && G.winner == null; guard++) {
    const L = buildOptions(p, rank, st), k = L[await H.turnAct(seat, { rank, options: L, state: Object.assign({}, st) })];
    if (!k) break;
    if (k.k === 'income_gold') { await doIncome(p, rank, 'gold'); st.income = true; }
    else if (k.k === 'income_cards') { await doIncome(p, rank, 'cards'); st.income = true; }
    else if (k.k === 'build') { const i = p.hand.findIndex(c => c.id === k.id), c = p.hand.splice(i, 1)[0]; p.gold -= dcost(c); p.city.push(c); st.built++; log(p.name + ' construye ' + dn(c) + ' (' + dcost(c) + ').', seat); await H.built(seat, c.id); if (complete(p) && G.firstFull == null) { G.firstFull = seat; G.endRound = true; log(p.name + ' completa su puerto: la partida acaba esta ronda.', seat); } }
    else if (k.k === 'collect') { const n = cashFor(p, rank); p.gold += n; st.collected = true; log(p.name + ' cobra ' + n + ' de oro.', seat); }
    else if (k.k === 'kill') { const o = [2, 3, 4, 5, 6, 7, 8]; G.priv.killed = await H.pickRank(seat, { kind: 'kill', options: o }); st.ability = true; log('El Sicario elige a su víctima.', seat); }
    else if (k.k === 'steal') { const o = [3, 4, 5, 6, 7, 8].filter(x => x !== G.priv.killed); G.priv.robbed = await H.pickRank(seat, { kind: 'steal', options: o }); st.ability = true; log('El Contrabandista elige a quién robar.', seat); }
    else if (k.k === 'swap') { const o = G.players.filter(q => q.i !== seat).map(q => q.i), t = await H.pickPlayer(seat, { kind: 'swap', options: o }); [p.hand, P(t).hand] = [P(t).hand, p.hand]; st.ability = true; log(p.name + ' cambia su mano con ' + P(t).name + '.', seat); await H.swapped(seat, t); }
    else if (k.k === 'redraw') { const ix = await H.pickCards(seat, { cards: p.hand.slice(), min: 0, max: p.hand.length, prompt: 'Cartas a descartar', redraw: true }); const out = ix.map(x => p.hand[x]); p.hand = p.hand.filter((c, x) => !ix.includes(x)); out.forEach(bottom); draw(out.length).forEach(c => p.hand.push(c)); st.ability = true; log(p.name + ' renueva ' + out.length + ' cartas.', seat); }
    else if (k.k === 'destroy') { if (await destroy(p, false)) st.ability = true; }
    else if (k.k === 'arsenal') { const i = p.city.findIndex(c => c.id === 'arsenal'), a = p.city.splice(i, 1)[0]; if (!(await destroy(p, true))) p.city.splice(i, 0, a); else CARDS.discard(a); }
    else if (k.k === 'alambique') { const ix = await H.pickCards(seat, { cards: p.hand.slice(), min: 1, max: 1, prompt: 'Carta a descartar' }); CARDS.discard(p.hand.splice(ix[0], 1)[0]); p.gold += 1; st.alambique = true; log(p.name + ' destila: descarta 1 carta y gana 1 de oro.', seat); }
    else if (k.k === 'astillero') { p.gold -= 2; draw(3).forEach(c => p.hand.push(c)); st.astillero = true; log(p.name + ' paga 2 en el Astillero y roba 3 cartas.', seat); }
    else if (k.k === 'end') break;
    await H.sync();
  }
}

function endGame() {
  G.phase = 'over'; G.scores = G.players.map(p => scoreOf(p));
  const best = G.players.slice().sort((a, b) => G.scores[b.i] - G.scores[a.i] || b.gold - a.gold || b.hand.length - a.hand.length)[0];
  G.winner = best.i; log('Fin de la partida. ' + best.name + ' gana con ' + G.scores[best.i] + ' puntos.', best.i);
}
async function playTurn() {
  if (G.winner != null) return;
  if (G.phase === 'pick') { await pickPhase(); return; }
  if (G.queue.length) { const rank = G.queue.shift(); await playRole(rank); }
  if (!G.queue.length && G.winner == null && G.phase === 'turns') {   // fin de ronda
    const k = G.priv.killed; if (k === 4 && G.priv.rolePick[4] != null) { G.crown = G.priv.rolePick[4]; log(P(G.crown).name + ' hereda la corona.', G.crown); await H.crown(G.crown); }
    if (G.endRound || G.round >= 80) { endGame(); await H.gameOver(G.scores.slice()); } else { G.phase = 'pick'; G.cur = G.crown; }
  }
}

function checkInvariants(atStart) {
  const e = [], zones = [{ name: 'manos', cards: G.players.flatMap(p => p.hand) }, { name: 'ciudades', cards: G.players.flatMap(p => p.city) }];
  e.push(...CARDS.check(zones, 65));
  G.players.forEach(p => { if (p.gold < 0) e.push(p.name + ' con oro negativo'); if (new Set(p.city.map(c => c.id)).size !== p.city.length) e.push(p.name + ' con distritos repetidos'); });
  if (G.phase === 'turns') { const ranks = Object.keys(G.priv.rolePick).map(Number); if (new Set(ranks).size !== ranks.length) e.push('oficios repetidos'); const n = G.players.length, per = n === 2 || n === 3 ? 2 : 1; G.players.forEach(p => { if (p.roles.length !== per) e.push(p.name + ' con ' + p.roles.length + ' oficios'); }); }
  return e;
}

/* vista por asiento: solo tu mano y tus oficios; la mesa (seat -1) no ve nada privado */
function snapshot(g, seat) {
  const o = Forja.privateView(g, seat, { dropKeys: ['priv'], players: p => Object.assign({}, p, { hand: [], roles: [], handN: p.hand.length, rolesN: p.roles.length }) });
  o.players = o.players.map(p => p.handN == null ? Object.assign({}, p, { handN: p.hand.length, rolesN: p.roles.length }) : p);
  o.queue = []; o.decks = { dist: { draw: [], disc: [], n: g.decks.dist.draw.length, nd: g.decks.dist.disc.length } };
  return o;
}
const API = { snapshot, scoreOf, ROLE, DST, destroyTargets, protectedFrom, buildOptions, rankScore, countColor, complete, hasD, doIncome, cashFor, getCARDS: () => CARDS };

Forja.defineGame({
  id: 'puertos-de-sotavento', name: 'Puertos de Sotavento', players: [2, 7], port: 5480,
  characters: DATA.characters,
  lobbyOptions: [{ id: 'goal7', label: 'Partida corta (7 distritos)', hint: 'La partida acaba al 7.º distrito en vez del 8.º' }],
  newGame: o => newGame(Object.assign({}, o, { goal: o.goal7 ? 7 : o.goal })), loadGame, getG: () => G, playTurn, checkInvariants, H, DATA, API,
  net: {
    fire: ['stat', 'sync', 'fx', 'rolePicked', 'stolen', 'swapped', 'built', 'destroyed', 'crown'], timed: ['roundStart', 'roleCalled', 'killed', 'gameOver'],
    inter: { pickRole: a => a[0], dropRole: a => a[0], turnAct: a => a[0], pickRank: a => a[0], pickPlayer: a => a[0], pickCards: a => a[0], keep: a => a[0], pickDistrict: a => a[0], graveyard: a => a[0] }, noop: [], actions: {}, snapshot
  }
});
