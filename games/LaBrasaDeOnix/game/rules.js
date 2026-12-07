/* La Brasa de Ónix — reglas (lógica pura: Node y navegador, sin DOM).
   Azar solo con Forja.rng; decisiones solo por H; estado G = JSON puro. G.winner: null | 'victoria' | 'derrota'. */
let G = null;
const RNG = Forja.rng(() => G);
const SYM = Object.keys(DATA.symbols), FAC = Object.keys(DATA.factions);
const byId = a => Object.fromEntries(a.map(x => [x.id, x]));
const LOC = byId(MAP.LOCATIONS), REG = byId(MAP.REGIONS), HERO = byId(DATA.heroes), EVT = byId(DATA.events), OBJ = byId(DATA.objectives);
const SCARD = byId(DATA.shadowCards), RCARD = byId(DATA.regionCards), NCARD = byId(DATA.nightCards);
const LINE = byId(MAP.LINES);

/* ---------- grafo ---------- */
const ADJ = {}; MAP.LOCATIONS.forEach(l => { ADJ[l.id] = {}; });
function edge(a, b, kind, cost) {
  [[a, b], [b, a]].forEach(([x, y]) => { const e = ADJ[x][y] || (ADJ[x][y] = { to: y, kind, cost: null }); if (kind === 'camino') e.road = true; if (cost) e.cost = cost; if (kind === 'senda') e.special = true; });
}
MAP.LINES.forEach(l => l.path.slice(1).forEach((b, i) => edge(l.path[i], b, 'linea')));
MAP.ROADS.forEach(([a, b]) => edge(a, b, 'camino'));
MAP.SPECIAL.forEach(([a, b, c]) => edge(a, b, 'senda', c));
MAP.TOLLS.forEach(([a, b, c]) => edge(a, b, 'peaje', c));
const RADJ = {}; MAP.REGIONS.forEach(r => { RADJ[r.id] = new Set(); });
MAP.LOCATIONS.forEach(l => Object.keys(ADJ[l.id]).forEach(n => { if (LOC[n].region !== l.region) RADJ[l.region].add(LOC[n].region); }));
function bfs(from, next) { const d = { [from]: 0 }, q = [from]; for (let i = 0; i < q.length; i++) for (const n of next(q[i])) if (d[n] === undefined) { d[n] = d[q[i]] + 1; q.push(n); } return d; }
const RDIST = {}; MAP.REGIONS.forEach(r => { RDIST[r.id] = bfs(r.id, x => RADJ[x]); });
const LDIST = {}; MAP.LOCATIONS.forEach(l => { LDIST[l.id] = bfs(l.id, x => Object.keys(ADJ[x])); });

/* ---------- consultas ---------- */
const P = i => G.players[i];
const T = loc => G.troops[loc];
const friendly = loc => FAC.reduce((s, f) => s + (T(loc)[f] || 0), 0);
const isHaven = id => G.control[id] === 'refugio' || (!!LOC[id].refugio && G.control[id] !== 'bastion');
const isBastion = id => G.control[id] === 'bastion' || (!!LOC[id].bastion && G.control[id] !== 'refugio');
const musterFaction = id => LOC[id].faccion && !isBastion(id) ? LOC[id].faccion : null;
const heroIds = () => Object.keys(G.heroes);
const heroesAt = loc => heroIds().filter(h => G.heroes[h].loc === loc);
const bearerId = 'alda';
const bearerLoc = () => G.heroes[bearerId].loc;
const bearerRegion = () => LOC[bearerLoc()].region;
const has = (loc, h) => !!G.heroes[h] && G.heroes[h].loc === loc;
const owner = h => G.heroes[h].owner;
const nameP = i => P(i).name;
const hn = h => HERO[h].name;
const ln = l => LOC[l].name;
const cardName = c => c[0] === 'r' ? ln(RCARD[c].loc) + ' (' + DATA.symbols[RCARD[c].symbol].name + ')' : c[0] === 'e' ? EVT[c.slice(2)].name : 'Noche Cerrada';
const symCount = (p, s) => (p.tokens[s] || 0) + p.hand.filter(c => c[0] === 'r' && RCARD[c].symbol === s).length;
const costFor = (h, cost) => { if (!cost) return null; const c = Object.assign({}, cost); if (h === 'nerea') { const k = Object.keys(c).find(x => c[x] > 0); if (k) c[k]--; } return Object.values(c).some(v => v > 0) ? c : null; };
const canPay = (p, cost) => !cost || Object.entries(cost).every(([s, n]) => symCount(p, s) >= n);
const addCost = (a, b) => { const c = Object.assign({}, a || {}); Object.entries(b || {}).forEach(([s, n]) => { c[s] = (c[s] || 0) + n; }); return c; };
const costText = c => c ? Object.entries(c).filter(e => e[1]).map(([s, n]) => n + ' ' + DATA.symbols[s].name).join(' + ') : '';

/* ---------- anfitrión: preguntas propias (las estándar choose/multi/confirm vienen del motor) ---------- */
const isInt = Number.isInteger;
Forja.host.ask('action', { seat: a => a[0], validate: (a, v) => isInt(v) && v >= 0 && v < a[1].actions.length, fallback: a => botAction(a[0], a[1].actions) });
Forja.host.ask('troops', { seat: a => a[0], validate: (a, v) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.entries(v).every(([f, n]) => a[1].avail[f] !== undefined && isInt(n) && n >= 0 && n <= a[1].avail[f]) && Object.values(v).reduce((s, n) => s + n, 0) <= (a[1].max == null ? 99 : a[1].max), fallback: a => botTroops(a[1]) });
Forja.host.ask('pay', { seat: a => a[0], validate: (a, v) => Array.isArray(v) && v.length === a[1].n && new Set(v).size === v.length && v.every(k => isInt(k) && k >= 0 && k < a[1].items.length), fallback: a => [...Array(a[1].n).keys()] });
Forja.host.ask('reroll', { seat: a => a[0], validate: (a, v) => isInt(v) && v >= 0 && v < a[1].options.length, fallback: a => botReroll(a[1]) });
const BASE_ASKS = { choose: (seat, o) => o.bot != null ? o.bot : 0, multi: (seat, o) => o.bot || [], confirm: () => true };
const H = Forja.host.makeDefault(['turnStart', 'dice', 'shadowCard', 'night', 'moved', 'victory', 'sync', 'stat', 'log', 'fx']);
Object.keys(BASE_ASKS).forEach(n => { H[n] = async (seat, o) => BASE_ASKS[n](seat, o); });   // por defecto el bot sigue la sugerencia o.bot (no al azar)
['choose', 'multi', 'confirm'].forEach(n => { const base = Forja.host.asks[n]; Forja.host.asks[n] = Object.assign({}, base, { fallback: a => { const v = BASE_ASKS[n](a[0], a[1]); return base.validate(a, v) ? v : base.fallback(a); } }); });
const HOST = () => Forja.game.H;

const GameOver = { over: true };
function log(msg, p) { return Forja.log.add(G, HOST(), msg, p); }
function finish(result, why) { if (G.winner) return; G.winner = result; G.reason = why; G.phase = 'fin'; log((result === 'victoria' ? '¡Victoria! ' : 'Derrota: ') + why); throw GameOver; }
function hope(n, why) {
  const before = G.hope; G.hope = Math.max(0, Math.min(DATA.hope.max, G.hope + n));
  if (G.hope !== before) log((n < 0 ? 'Esperanza −' + (before - G.hope) : 'Esperanza +' + (G.hope - before)) + (why ? ' (' + why + ')' : '') + '.');
  if (G.hope <= 0) finish('derrota', 'la Esperanza se apagó.');
}

/* ---------- tropas ---------- */
function addShadow(loc, n) { const k = Math.min(n, G.supply.sombra); G.supply.sombra -= k; T(loc).sombra += k; if (k < n) hope(-(n - k), 'no quedan Escarchados que colocar'); }
function delShadow(loc, n) { const k = Math.min(n, T(loc).sombra); T(loc).sombra -= k; G.supply.sombra += k; return k; }
function addFriend(loc, f, n) { const k = Math.max(0, Math.min(n, G.supply[f])); G.supply[f] -= k; T(loc)[f] += k; return k; }
function delFriend(loc, f, n) { const k = Math.min(n, T(loc)[f]); T(loc)[f] -= k; G.supply[f] += k; return k; }
function havensFall() {
  MAP.LOCATIONS.forEach(l => { if (isHaven(l.id) && T(l.id).sombra > 0 && friendly(l.id) === 0) { G.control[l.id] = 'bastion'; G.stats.caidos++; log('¡' + l.name + ' cae ante la sombra!'); hope(-3, 'refugio perdido'); } });
}

/* ---------- símbolos ---------- */
async function pay(p, cost) {
  if (!cost) return true; if (!canPay(p, cost)) return false;
  for (const [s, n0] of Object.entries(cost)) {
    let n = n0; if (n <= 0) continue;
    const t = Math.min(n, p.tokens[s] || 0); p.tokens[s] -= t; G.supply.tokens[s] += t; n -= t;
    if (!n) continue;
    const cards = p.hand.filter(c => c[0] === 'r' && RCARD[c].symbol === s).sort((a, b) => cardValue(a) - cardValue(b));
    let pick = cards.slice(0, n);
    if (cards.length > n) { const ks = await HOST().pay(p.i, { n, sym: s, prompt: 'Elige qué cartas gastas (' + DATA.symbols[s].name + ')', items: cards.map(c => ({ id: c, label: cardName(c) })) }); pick = ks.map(k => cards[k]); }
    pick.forEach(c => { p.hand.splice(p.hand.indexOf(c), 1); G.discard.push(c); });
  }
  return true;
}
function gainToken(p, s, n) { const k = Math.min(n, G.supply.tokens[s]); G.supply.tokens[s] -= k; p.tokens[s] += k; return k; }

/* ---------- Luna Roja y Segadores ---------- */
function moveMoon(region, why) { if (G.moon !== region) { G.moon = region; log('La Luna Roja se posa sobre ' + REG[region].name + (why ? ' (' + why + ')' : '') + '.'); } }
function moveRider(from, to) { if (G.riders[from] > 0 && from !== to) { G.riders[from]--; G.riders[to] = (G.riders[to] || 0) + 1; } }
function stepsToward(from, to) { const d = RDIST[to]; return [...RADJ[from]].filter(n => d[n] < d[from]).sort(); }
async function chooseRegion(list, prompt, bot) { if (list.length === 1) return list[0]; const k = await HOST().choose(G.cur, { prompt, options: list.map(r => ({ label: REG[r].name })), bot: bot || 0 }); return list[k < 0 ? 0 : k]; }
async function ridersCloser() {
  const br = bearerRegion(); const picks = [];
  const pool = Object.assign({}, G.riders);
  for (let k = 0; k < 2; k++) {
    const rs = Object.keys(pool).filter(r => r !== br && pool[r] > 0); if (!rs.length) break;
    const m = Math.min(...rs.map(r => RDIST[br][r])); const best = rs.filter(r => RDIST[br][r] === m).sort();
    const r = await chooseRegion(best, '¿Qué Segador se acerca a la Brasa?'); pool[r]--; picks.push(r);
  }
  for (const r of picks) { const ss = stepsToward(r, br); if (!ss.length) continue; const to = await chooseRegion(ss, '¿Por dónde avanza el Segador desde ' + REG[r].name + '?'); moveRider(r, to); log('Un Segador avanza de ' + REG[r].name + ' a ' + REG[to].name + '.'); }
}
async function pack_() {
  const moon = G.moon, lair = MAP.LAIR;
  for (let k = 0; k < 3; k++) {
    const rs = Object.keys(G.riders).filter(r => G.riders[r] > 0 && r !== moon);
    if (moon === lair) { if (!rs.length) break; const m = Math.max(...rs.map(r => G.riders[r])); moveRider(await chooseRegion(rs.filter(r => G.riders[r] === m).sort(), '¿De dónde se retira un Segador?'), lair); }
    else { let from = G.riders[lair] > 0 ? lair : null; if (!from) { if (!rs.length) break; const m = Math.max(...rs.map(r => G.riders[r])); from = await chooseRegion(rs.filter(r => G.riders[r] === m).sort(), '¿De dónde sale un Segador de la jauría?'); } moveRider(from, moon); }
  }
  log(moon === lair ? 'La jauría se repliega a la Cicatriz.' : '¡Jauría! Los Segadores acuden a ' + REG[moon].name + '.');
}

/* ---------- dados ---------- */
const presentSpenders = (loc, sym) => G.players.filter(p => heroesAt(loc).some(h => owner(h) === p.i) && symCount(p, sym) > 0);
const roll = (die, n) => Array.from({ length: n }, () => die[RNG.int(6)]);
async function rerollPhase(kind, loc, faces, ctx) {
  const die = DATA.dice[kind]; const freeUsed = {};
  for (let guard = 0; guard < 40; guard++) {
    const opts = [{ t: 'ok', label: 'Aceptar el resultado' }];
    const bad = kind === 'search' ? f => f !== 'pasar' : f => f === 'arrollo' || f === 'segador' || f === 'intercambio';
    faces.forEach((f, i) => {
      if (!bad(f)) return;
      const free = kind === 'search' ? (has(loc, 'maelis') ? ['maelis'] : []) : [has(loc, 'serain') && T(loc).veladores ? 'serain' : null, has(loc, 'hadrun') && T(loc).canteros ? 'hadrun' : null].filter(Boolean);
      free.filter(h => !freeUsed[h]).slice(0, 1).forEach(h => opts.push({ t: 'free', h, i, f, label: hn(h) + ': repetir gratis «' + DATA.faces[f] + '»' }));
      if (kind === 'search' && (f === 'desgaste' || f === 'descubierta') && has(loc, bearerId)) { const q = P(owner(bearerId)); if (symCount(q, 'lealtad') > 0) opts.push({ t: 'ignore', i, f, seat: q.i, label: q.name + ': 1 Lealtad para anular «' + DATA.faces[f] + '»' }); }
      if (kind === 'battle' && has(loc, 'sibil') && symCount(P(owner('sibil')), 'coraje') > 0) opts.push({ t: 'turn', sym: 'coraje', i, f, seat: owner('sibil'), label: 'Síbil: 1 Coraje convierte «' + DATA.faces[f] + '» en Golpe' });
      if (kind === 'battle' && ctx.scout && symCount(P(owner('nerea')), 'sigilo') > 0) opts.push({ t: 'turn', sym: 'sigilo', i, f, seat: owner('nerea'), label: 'Nerea: 1 Sigilo convierte «' + DATA.faces[f] + '» en Golpe' });
      presentSpenders(loc, 'temple').forEach(p => opts.push({ t: 'temple', i, f, seat: p.i, label: nameP(p.i) + ': 1 Temple para repetir «' + DATA.faces[f] + '»' }));
    });
    if (kind === 'battle' && T(loc).sombra - ctx.pending() > 0) presentSpenders(loc, 'coraje').forEach(p => opts.push({ t: 'coraje', seat: p.i, label: nameP(p.i) + ': 1 Coraje para abatir ' + (has(loc, 'maelis') ? 'hasta 2 Escarchados' : '1 Escarchado') }));
    if (opts.length === 1) return;
    const k = await HOST().reroll(G.cur, { kind, loc, faces: faces.slice(), options: opts, hope: G.hope });
    const o = opts[k]; if (!o || o.t === 'ok') return;
    if (o.t === 'coraje') { await pay(P(o.seat), { coraje: 1 }); const k2 = delShadow(loc, has(loc, 'maelis') ? 2 : 1); G.stats.abatidos += k2; log(nameP(o.seat) + ' muestra Coraje: caen ' + k2 + ' en ' + ln(loc) + '.', o.seat); await HOST().sync(); continue; }
    if (o.t === 'ignore') { await pay(P(o.seat), { lealtad: 1 }); faces[o.i] = 'pasar'; log('La Lealtad los sostiene: se anula «' + DATA.faces[o.f] + '».'); continue; }
    if (o.t === 'turn') { await pay(P(o.seat), { [o.sym]: 1 }); faces[o.i] = 'golpe'; log('Un dado se convierte en Golpe.'); continue; }
    if (o.t === 'temple') await pay(P(o.seat), { temple: 1 }); else freeUsed[o.h] = true;
    faces[o.i] = die[RNG.int(6)]; log('Se repite un dado: sale «' + DATA.faces[faces[o.i]] + '».');
    await HOST().dice({ kind, loc, faces: faces.slice(), reroll: o.i, label: kind === 'search' ? 'Búsqueda' : 'Batalla' });
  }
}
function searchCount(loc, ignoreTroops) { const n = (G.riders[LOC[loc].region] || 0) + (ignoreTroops ? 0 : T(loc).sombra); return Math.max(0, Math.min(7, has(loc, 'ruven') ? n - 3 : n)); }
async function search(o) {
  o = o || {}; const loc = o.loc || bearerLoc(); let n = o.dice != null ? o.dice : searchCount(loc); if (n <= 0) return;
  clearUndo();
  if (o.dice == null && T(loc).sombra > 0 && G.hope > 1) {
    const nr = searchCount(loc, true), q = owner(bearerId);
    if (nr < n) { const k = await HOST().choose(q, { prompt: 'Búsqueda en ' + ln(loc) + ' (' + n + ' dados). ¿Avivar la Brasa?', options: [{ label: 'No: tirar ' + n + ' dados' }, { label: 'Avivar: −1 Esperanza, la Luna acude, tirar ' + nr }], bot: n - nr >= 3 ? 1 : 0 }); if (k === 1) { hope(-1, 'la Brasa se aviva'); moveMoon(LOC[loc].region, 'la Brasa arde'); n = nr; if (n <= 0) return; } }
  }
  G.stats.busquedas++;
  const faces = roll(DATA.dice.search, n);
  await HOST().dice({ kind: 'search', loc, faces: faces.slice(), label: o.label || 'Búsqueda en ' + ln(loc) });
  log('Búsqueda (' + n + ' dados): ' + faces.map(f => DATA.faces[f]).join(', ') + '.');
  await rerollPhase('search', loc, faces, {});
  const region = LOC[loc].region; let lost = 0;
  faces.forEach(f => {
    if (f === 'desgaste') lost++;
    else if (f === 'descubierta') { if (!isHaven(loc)) lost++; }
    else if (f === 'llamada' && region !== MAP.LAIR && G.riders[region] > 0) { moveRider(region, MAP.LAIR); log('Un Segador acude a la llamada y vuelve a la Cicatriz.'); }
  });
  if (lost) hope(-lost, 'búsqueda');
  await HOST().sync();
}
async function battle(loc, byAttack, ctx) {
  let n = Math.min(3, byAttack ? Math.max(1, friendly(loc)) : T(loc).sombra); if (n <= 0) return;
  clearUndo();
  if (byAttack) {
    moveMoon(LOC[loc].region, 'ataque');
    if (n > 1) { const k = await HOST().choose(G.cur, { prompt: '¿Cuántos dados de batalla?', options: Array.from({ length: n }, (_, i) => ({ label: (i + 1) + (i ? ' dados' : ' dado') })), bot: n - 1 }); n = k < 0 ? n : k + 1; }
  }
  G.stats.batallas++;
  const faces = roll(DATA.dice.battle, n);
  await HOST().dice({ kind: 'battle', loc, faces: faces.slice(), label: 'Batalla en ' + ln(loc) });
  log('Batalla en ' + ln(loc) + ': ' + faces.map(f => DATA.faces[f]).join(', ') + '.');
  const pending = () => faces.filter(f => f === 'golpe' || f === 'intercambio').length;
  await rerollPhase('battle', loc, faces, Object.assign({ pending }, ctx));
  let sh = 0, fr = 0;
  faces.forEach(f => {
    if (f === 'golpe') sh++; else if (f === 'intercambio') { sh++; fr++; }
    else if (f === 'arrollo') { if (!isHaven(loc)) fr++; }
    else if (f === 'segador' && G.riders[LOC[loc].region] > 0) { if (has(loc, 'vesna')) { G.riders[LOC[loc].region]--; G.gone++; log('Vesna derriba un Segador: no volverá.'); } else fr += 2; }
  });
  const ks = delShadow(loc, sh); let lost = 0;
  while (fr-- > 0 && friendly(loc) > 0) {
    const fs = FAC.filter(f => T(loc)[f] > 0); let f = fs[0];
    if (fs.length > 1) { const k = await HOST().choose(G.cur, { prompt: '¿Qué facción pierde una tropa en ' + ln(loc) + '?', options: fs.map(x => ({ label: DATA.factions[x].name + ' (' + T(loc)[x] + ')' })), bot: fs.reduce((b, x, i) => G.supply[x] < G.supply[fs[b]] ? i : b, 0) }); f = fs[k < 0 ? 0 : k]; }
    delFriend(loc, f, 1); lost++;
  }
  G.stats.abatidos += ks; log('Resultado: caen ' + ks + ' Escarchados y ' + lost + ' tropas amigas.');
  await HOST().sync();
}

/* ---------- objetivos ---------- */
const pendingObjectives = () => G.objectives.filter(o => !o.done && !OBJ[o.id].final);
function objMet(o) {   // condiciones sin contar el coste
  const n = o.need;
  if (n.capture) return G.control[n.capture] === 'refugio';
  if (n.clear && MAP.LOCATIONS.some(l => n.clear.includes(l.region) && T(l.id).sombra > 0)) return false;
  if (n.troops && friendly(n.at) < n.troops) return false;
  if (n.noRiders && G.riders[LOC[n.at].region] > 0) return false;
  if (n.haven && !isHaven(n.at)) return false;
  if (n.mix && Object.entries(n.mix).some(([f, k]) => T(n.at)[f] < k)) return false;
  return true;
}
function objHeroes(o, h) {   // ¿puede el héroe h cumplirlo desde donde está?
  const n = o.need, l = G.heroes[h].loc;
  if (n.at && l !== n.at) return false;
  if (n.region && LOC[l].region !== n.region) return false;
  if (n.bearer && h !== bearerId) return false;
  if (n.hero && h !== n.hero) return false;
  if (n.heroes && heroesAt(l).length < n.heroes) return false;
  return true;
}
async function reward(o, p) {
  const r = o.reward;
  if (r.havens) MAP.LOCATIONS.filter(l => l.faccion === r.havens && isHaven(l.id)).forEach(l => addFriend(l.id, r.havens, 1));
  if (r.troops) addFriend(r.troops[0], r.troops[1], r.troops[2]);
  if (r.tokens) G.players.forEach(q => gainToken(q, r.tokens, 1));
  if (r.ridersHome) Object.keys(G.riders).forEach(g => { if (g !== MAP.LAIR && (r.ridersHome === true || r.ridersHome === g)) while (G.riders[g] > 0) moveRider(g, MAP.LAIR); });
  if (r.moon) moveMoon(r.moon);
  if (r.purge) for (let k = 0; k < r.purge; k++) { const ls = MAP.LOCATIONS.filter(l => T(l.id).sombra > 0).map(l => l.id); if (!ls.length) break; const b = ls.reduce((m, l, i) => threatAt(l) > threatAt(ls[m]) ? i : m, 0); const j = await HOST().choose(p.i, { prompt: 'Retira un Escarchado (' + (k + 1) + ' de ' + r.purge + ')', options: ls.map(l => ({ label: ln(l) + ' (' + T(l).sombra + ')', loc: l })), bot: b }); delShadow(ls[j < 0 ? b : j], 1); }
  if (r.massing) MAP.LOCATIONS.filter(l => l.region === MAP.LAIR && l.id !== r.massing).forEach(l => { T(r.massing).sombra += T(l.id).sombra; T(l.id).sombra = 0; });
  if (r.tokensSelf) gainToken(p, r.tokensSelf[0], r.tokensSelf[1]);
  if (r.peek) await peekRemove(p, r.peek);
  if (r.hope) hope(r.hope, o.name);
}
async function peekRemove(p, n) {   // mira n cartas de sombra y retira del juego 1 o 2
  refillShadow(); const top = G.sdeck.slice(-n).reverse().filter(c => !SCARD[c].special);
  for (let k = 0; k < top.length; k++) {
    const c = top[k]; const out = k > 0 ? await HOST().confirm(p.i, { prompt: '¿Retirar también del juego «' + shadowText(c) + '»?', secret: true }) : true;
    if (out) { G.sdeck.splice(G.sdeck.indexOf(c), 1); G.sgone.push(c); }
  }
}
async function complete(id, p) { const s = G.objectives.find(x => x.id === id); if (!s || s.done) return; s.done = true; G.stats.objetivos++; log('✔ Objetivo cumplido: ' + OBJ[id].name + '.'); await HOST().fx({ kind: 'objective', id }); await reward(OBJ[id], p); await HOST().sync(); }
async function checkCaptures(p) { for (const s of pendingObjectives()) if (OBJ[s.id].need.capture && objMet(OBJ[s.id])) await complete(s.id, p); }

/* ---------- eventos ---------- */
const reach = (from, steps) => { const d = bfs(from, x => LDIST[from][x] >= steps ? [] : Object.keys(ADJ[x])); return Object.keys(d).filter(x => x !== from && d[x] <= steps); };
function eventUsable(id) {
  if (id === 'alba') return G.hope < DATA.hope.max;
  if (id === 'manto') return bearerRegion() !== MAP.LAIR && G.riders[bearerRegion()] > 0;
  if (id === 'aliento') return G.phase === 'acciones';
  if (id === 'memoria') return G.discard.some(c => c[0] === 'r');
  if (id === 'emboscada') return MAP.LOCATIONS.some(l => T(l.id).sombra > 0 && (friendly(l.id) > 0 || heroesAt(l.id).length));
  if (id === 'cabalgata') return MAP.LOCATIONS.some(l => friendly(l.id) > 0);
  if (id === 'baluarte') return MAP.LOCATIONS.some(l => isHaven(l.id) && T(l.id).sombra > 0);
  if (id === 'leva') return MAP.LOCATIONS.some(l => musterFaction(l.id) && G.supply[musterFaction(l.id)] > 0);
  if (id === 'alijo') return SYM.some(s => G.supply.tokens[s] > 0);
  if (id === 'augurio') return G.sdeck.length + G.sdisc.length > 0;
  return true;
}
async function pickLoc(seat, prompt, locs, score) { const best = locs.reduce((m, l, i) => score(l) > score(locs[m]) ? i : m, 0); const k = await HOST().choose(seat, { prompt, options: locs.map(l => ({ label: ln(l) + (T(l).sombra ? ' · ' + T(l).sombra + ' sombra' : '') + (friendly(l) ? ' · ' + friendly(l) + ' amigas' : ''), loc: l })), bot: best }); return locs[k < 0 ? best : k]; }
async function playEvent(p, card) {
  const id = card.slice(2); p.hand.splice(p.hand.indexOf(card), 1); G.discard.push(card); clearUndo();
  log(p.name + ' juega «' + EVT[id].name + '».', p.i); await HOST().fx({ kind: 'event', id });
  if (id === 'viento') { const hs = heroIds(); const k = await HOST().choose(p.i, { prompt: '¿Qué héroe viaja con el viento?', options: hs.map(h => ({ label: hn(h) + ' — ' + ln(G.heroes[h].loc) })), bot: 0 }); const h = hs[Math.max(0, k)]; const to = await pickLoc(p.i, 'Destino', reach(G.heroes[h].loc, 3), l => h === bearerId ? -danger(l) : -goalDist(h, l)); G.heroes[h].loc = to; await HOST().moved({ heroes: [h], to }); }
  else if (id === 'manto') { const r = bearerRegion(); while (r !== MAP.LAIR && G.riders[r] > 0) moveRider(r, MAP.LAIR); }
  else if (id === 'alba') hope(2, 'Canción del Alba');
  else if (id === 'leva') { const ls = MAP.LOCATIONS.filter(l => musterFaction(l.id) && G.supply[musterFaction(l.id)] > 0).map(l => l.id); const l = await pickLoc(p.i, '¿Dónde llega la leva?', ls, threatAt); addFriend(l, musterFaction(l), 3); }
  else if (id === 'muralla') G.skipShadow += 2;
  else if (id === 'hoguera') { const rs = MAP.REGIONS.map(r => r.id); const far = rs.reduce((m, r, i) => RDIST[bearerRegion()][r] > RDIST[bearerRegion()][rs[m]] ? i : m, 0); const k = await HOST().choose(p.i, { prompt: '¿Dónde encienden la hoguera?', options: rs.map(r => ({ label: REG[r].name })), bot: far }); moveMoon(rs[k < 0 ? far : k], 'hoguera falsa'); }
  else if (id === 'aliento') G.act.extra += 2;
  else if (id === 'alijo') for (let k = 0; k < 2; k++) { const ss = SYM.filter(s => G.supply.tokens[s] > 0); if (!ss.length) break; const b = ss.reduce((m, s, i) => symCount(p, s) < symCount(p, ss[m]) ? i : m, 0); const want = ss.indexOf(wantedSymbol(p)); const j = await HOST().choose(p.i, { prompt: 'Elige una ficha', options: ss.map(s => ({ label: DATA.symbols[s].name })), bot: want >= 0 ? want : b }); gainToken(p, ss[j < 0 ? b : j], 1); }
  else if (id === 'augurio') { refillShadow(); const top = G.sdeck.slice(-5).reverse(); const b = top.reduce((m, c, i) => cardMenace(c) > cardMenace(top[m]) ? i : m, 0); const k = await HOST().choose(p.i, { prompt: 'Augurio: ¿qué carta de sombra envías al descarte?', options: top.map(c => ({ label: shadowText(c) })), bot: b, secret: true }); const c = top[k < 0 ? b : k]; G.sdeck.splice(G.sdeck.indexOf(c), 1); G.sdisc.push(c); }
  else if (id === 'emboscada') { const ls = MAP.LOCATIONS.filter(l => T(l.id).sombra > 0 && (friendly(l.id) > 0 || heroesAt(l.id).length)).map(l => l.id); delShadow(await pickLoc(p.i, 'Emboscada en…', ls, threatAt), 3); }
  else if (id === 'cabalgata') { const ls = MAP.LOCATIONS.filter(l => friendly(l.id) > 0).map(l => l.id); const from = await pickLoc(p.i, '¿Desde dónde cabalgan?', ls, l => friendly(l) - T(l).sombra * 3); const to = await pickLoc(p.i, '¿Hacia dónde?', reach(from, 2), threatAt); const avail = {}; FAC.forEach(f => { if (T(from)[f]) avail[f] = T(from)[f]; }); const m = await HOST().troops(p.i, { avail, max: 6, from, to, prompt: 'Tropas que cabalgan' }); Object.entries(m).forEach(([f, n]) => { T(from)[f] -= n; T(to)[f] += n; }); }
  else if (id === 'memoria') { const cs = G.discard.filter(c => c[0] === 'r'); const want = wantedSymbol(p); const b = Math.max(0, cs.findIndex(c => RCARD[c].symbol === want)); const k = await HOST().choose(p.i, { prompt: 'Recupera una carta', options: cs.map(c => ({ label: cardName(c) })), bot: b }); const c = cs[k < 0 ? b : k]; G.discard.splice(G.discard.indexOf(c), 1); p.hand.push(c); await handLimit(p); }
  else if (id === 'baluarte') MAP.LOCATIONS.filter(l => isHaven(l.id)).forEach(l => delShadow(l.id, 2));
  else if (id === 'pacto') MAP.LOCATIONS.filter(l => isHaven(l.id) && T(l.id).sombra + friendly(l.id) >= 0).forEach(l => addFriend(l.id, LOC[l.id].faccion || 'faro', 1));
  havensFall(); await HOST().sync();
}
async function handLimit(p) {
  while (p.hand.length > DATA.handLimit) {
    const items = p.hand.map(c => ({ c, play: false, label: 'Descartar ' + cardName(c) })).concat(p.hand.filter(c => c[0] === 'e' && eventUsable(c.slice(2))).map(c => ({ c, play: true, label: 'Jugar «' + EVT[c.slice(2)].name + '»' })));
    const ev = items.findIndex(i => i.play); const worst = items.reduce((m, it, i) => !it.play && cardValue(it.c) < cardValue(items[m].c) ? i : m, 0);
    const k = await HOST().choose(p.i, { prompt: p.name + ': tienes ' + p.hand.length + ' cartas (máximo ' + DATA.handLimit + ')', options: items.map(i => ({ label: i.label })), bot: ev >= 0 ? ev : worst });
    const it = items[k < 0 ? worst : k];
    if (it.play) await playEvent(p, it.c); else { p.hand.splice(p.hand.indexOf(it.c), 1); G.discard.push(it.c); clearUndo(); log(p.name + ' descarta ' + cardName(it.c) + '.', p.i); }
  }
}

/* ---------- deshacer ---------- */
function snapshotUndo() { const u = G.undo; G.undo = null; const lg = G.log; G.log = null; const s = JSON.stringify(G); G.undo = u; G.log = lg; u.push({ s, n: lg.length }); if (u.length > 6) u.shift(); }
function clearUndo() { if (G.undo) G.undo.length = 0; }
function undo() { const u = G.undo.pop(); if (!u) return false; const rest = G.undo, lg = G.log; const old = JSON.parse(u.s); Object.keys(old).forEach(k => { if (k !== 'undo' && k !== 'log') G[k] = old[k]; }); G.undo = rest; G.log = lg; return true; }

/* ---------- acciones ---------- */
function heroCanAct(h) {
  const a = G.act; if (G.heroes[h].owner !== G.cur) return false; if (a.closed[h]) return false;
  const used = a.used[h] || 0;
  if (G.solo) { if (h !== a.main && h !== bearerId) return false; return used < (h === a.main ? 4 + a.extra : 1); }
  const other = P(G.cur).heroes.find(x => x !== h); const ou = a.used[other] || 0;
  if (used >= 4 + a.extra) return false;
  return !(used + 1 > 1 && ou > 1);
}
function spendAction(h, free) {
  const a = G.act; if (a.last && a.last !== h) a.closed[a.last] = true; a.last = h; if (!free) a.used[h] = (a.used[h] || 0) + 1;
}
function moveOptions(h) {
  const from = G.heroes[h].loc, p = P(G.cur), out = [];
  Object.values(ADJ[from]).forEach(e => { const cost = costFor(h, e.cost); if (canPay(p, cost)) out.push({ to: e.to, cost, kind: e.cost ? (e.special ? 'senda' : 'peaje') : e.road ? 'camino' : 'linea' }); });
  const dbl = h === 'sibil' ? (e => !e.cost) : h === 'teodra' && T(from).lanceros > 0 ? (e => e.road && !e.cost) : null;
  if (dbl) Object.values(ADJ[from]).filter(dbl).forEach(e => Object.values(ADJ[e.to]).filter(dbl).forEach(f => { if (f.to !== from && !out.some(o => o.to === f.to)) out.push({ to: f.to, via: e.to, cost: null, kind: 'doble' }); }));
  return out;
}
function legalActions() {
  const p = P(G.cur), out = [];
  if (G.phase === 'acciones') p.heroes.concat(G.solo ? [bearerId] : []).filter((h, i, a) => a.indexOf(h) === i).forEach(h => {
    const l = G.heroes[h].loc, free = h === 'brizna' && !G.act.abil.brizna;
    if (heroCanAct(h)) {
      moveOptions(h).forEach(m => out.push(Object.assign({ t: 'viajar', hero: h, label: 'Viajar a ' + ln(m.to) + (m.cost ? ' (' + costText(m.cost) + ')' : '') + (m.kind === 'mar' ? ' por mar' : m.kind === 'doble' ? ' (2 tramos)' : '') }, m)));
      if (!G.solo) heroesAt(l).filter(k => owner(k) !== p.i).forEach(k => {
        const q = P(owner(k)), reg = LOC[l].region;
        p.hand.filter(c => c[0] === 'r' && RCARD[c].region === reg).forEach(c => out.push({ t: 'dar', hero: h, other: k, card: c, label: 'Dar ' + cardName(c) + ' a ' + q.name }));
        if (k !== 'ivo') q.hand.filter(c => c[0] === 'r' && RCARD[c].region === reg).forEach(c => out.push({ t: 'tomar', hero: h, other: k, card: c, label: 'Tomar ' + cardName(c) + ' de ' + q.name }));
      });
      const mf = musterFaction(l), guide = h === 'ruven';
      if (!guide && mf && G.supply[mf] > 0 && (freeMuster(h, mf) || symCount(p, 'lealtad') >= 1)) out.push({ t: 'reclutar', hero: h, label: 'Reclutar ' + DATA.factions[mf].name + (freeMuster(h, mf) ? ' (sin coste)' : ' (1 Lealtad)') });
      if (!guide && friendly(l) > 0 && T(l).sombra > 0) out.push({ t: 'atacar', hero: h, label: 'Atacar en ' + ln(l) });
      if (!guide && isBastion(l) && friendly(l) > 0 && T(l).sombra === 0) {
        const k = h === 'ivo' ? 2 : 3; const syms = pendingObjectives().some(s => OBJ[s.id].need.capture === l && OBJ[s.id].need.stealth) ? ['coraje', 'sigilo'] : ['coraje'];
        syms.forEach(sy => { const cc = { [sy]: k }; if (canPay(p, cc)) out.push({ t: 'tomar_bastion', hero: h, cost: cc, label: 'Tomar el bastión (' + costText(cc) + ')' }); });
      }
      if (h === 'maelis' && !G.act.abil.maelis && T(l).sombra > 0 && G.objectives.some(s => s.done)) out.push({ t: 'hoja', hero: h, label: 'Hoja jurada: retira 1 Escarchado' });
      if (h === 'ruven' && !G.act.abil.ruven) { const c = G.discard.find(c => c[0] === 'r' && RCARD[c].symbol === 'sigilo'); if (c) out.push({ t: 'recuperar', hero: h, card: c, label: 'Escarbar: recupera ' + cardName(c) }); }
      if (h === 'nerea' && !G.act.abil.nerea && isHaven(l)) { const c = G.discard.find(c => c[0] === 'r' && RCARD[c].symbol === 'lealtad' && RCARD[c].region === LOC[l].region); if (c) out.push({ t: 'recuperar', hero: h, card: c, label: 'Exploradores: recupera ' + cardName(c) }); }
      if (h === 'serain' && !G.act.abil.serain && G.deck.length > 1) out.push({ t: 'velas', hero: h, label: 'Velas: mirar y ordenar 4 cartas del mazo' });
      G.objectives.filter(s => !s.done && !OBJ[s.id].need.capture).forEach(s => {
        const o = OBJ[s.id]; if (o.final) { if (h === bearerId && l === o.need.at && !pendingObjectives().length && canPay(p, o.need.cost)) out.push({ t: 'sofocar', hero: h, label: '★ Sofocar la Brasa (' + costText(o.need.cost) + ')' }); return; }
        if (objMet(o) && objHeroes(o, h) && canPay(p, o.need.cost)) out.push({ t: 'cumplir', hero: h, obj: s.id, label: '✔ Cumplir «' + o.name + '»' + (o.need.cost ? ' (' + costText(o.need.cost) + ')' : '') });
      });
      if (h === 'quirin' && !G.act.abil.quirin && isHaven(l) && G.hope < DATA.hope.max && symCount(p, 'lealtad') >= 2) out.push({ t: 'vigilia', hero: h, label: 'Vigilia: 2 Lealtad → +1 Esperanza' });
    }
    if (heroCanAct(h) || free) p.hand.filter(c => c[0] === 'r').forEach(c => {
      const here = RCARD[c].region === LOC[l].region;
      const ok = (h === 'ruven' || isHaven(l)) && (!G.solo || here);
      if (ok && G.supply.tokens[RCARD[c].symbol] > 0) out.push({ t: 'preparar', hero: h, card: c, free, label: 'Preparar: ' + cardName(c) + ' → ficha' + (free ? ' (sin gastar acción)' : '') });
    });
  });
  if (G.heroes.serain && isHaven(G.heroes.serain.loc) && G.reserve.length && symCount(P(owner('serain')), 'sigilo') > 0) out.push({ t: 'vela', seat: owner('serain'), label: 'Serain: 1 Sigilo → un evento al azar' });
  G.players.forEach(q => q.hand.filter(c => c[0] === 'e' && eventUsable(c.slice(2))).forEach(c => out.push({ t: 'evento', seat: q.i, card: c, label: 'Evento: «' + EVT[c.slice(2)].name + '»' + (q.i !== p.i ? ' (de ' + q.name + ')' : '') })));
  if (G.undo.length) out.push({ t: 'deshacer', label: 'Deshacer la última acción' });
  out.push({ t: 'fin', label: G.phase === 'acciones' ? 'Terminar las acciones' : 'Continuar: llega la sombra' });
  return out;
}

const freeMuster = (h, f) => (h === 'hadrun' && f === 'canteros') || ((h === 'teodra' || h === 'vesna') && f === 'lanceros') || (h === 'ivo' && f === 'faro');
function trickCheck(loc) { if (has(loc, 'ruven') && has(loc, bearerId) && friendly(loc) > 0) hope(-1, 'Ruvén no soporta a los soldados'); }
async function travel(p, h, a) {
  const from = G.heroes[h].loc, to = a.to, alone = a.kind === 'doble' && h === 'sibil';
  const others = alone ? [] : heroesAt(from).filter(x => x !== h);
  let company = [];
  if (others.length) {
    const ks = await HOST().multi(p.i, { prompt: '¿Quién acompaña a ' + hn(h) + ' hasta ' + ln(to) + '?', options: others.map(x => ({ label: hn(x) + (owner(x) !== p.i ? ' (' + nameP(owner(x)) + ')' : '') })), min: 0, max: others.length, bot: others.map((x, i) => botCompany(h, x, to) ? i : -1).filter(i => i >= 0) });
    for (const x of ks.map(k => others[k])) if (owner(x) === p.i || await HOST().confirm(owner(x), { prompt: p.name + ' quiere llevar a ' + hn(x) + ' a ' + ln(to) + '. ¿Aceptas?' })) company.push(x);
  }
  let troops = {};
  if (friendly(from) > 0 && h !== 'ruven' && !alone) {
    const avail = {}; FAC.forEach(f => { if (T(from)[f]) avail[f] = T(from)[f]; });
    troops = await HOST().troops(p.i, { avail, from, to, hero: h, prompt: 'Tropas que viajan a ' + ln(to) });
  }
  const group = [h, ...company]; const carries = group.includes(bearerId);
  let mode = null, extra = null;
  if (carries) {
    const opts = []; const sc = costFor(h, { sigilo: 1 });
    const total = addCost(a.cost, sc);
    const raw = (G.riders[LOC[to].region] || 0) + T(to).sombra, n = Math.max(0, Math.min(7, group.includes('ruven') ? raw - 3 : raw));
    if (!sc) opts.push({ m: 'sigilo', label: 'Pasar en silencio (sin búsqueda)' });
    else if (canPay(p, total)) opts.push({ m: 'sigilo', label: 'Gastar 1 Sigilo y pasar inadvertidos' });
    opts.push({ m: 'busca', label: 'Arriesgarse: búsqueda en destino (' + n + ' dados)' });
    let bot = opts.findIndex(o => o.m === 'sigilo');
    if (n === 0 || bot < 0 || (n <= 1 && G.hope > 4)) bot = opts.findIndex(o => o.m === 'busca');
    const k = opts.length > 1 ? await HOST().choose(p.i, { prompt: 'La Brasa viaja a ' + ln(to), options: opts, bot }) : 0;
    mode = opts[k < 0 ? bot : k].m; if (mode === 'sigilo') extra = sc;
  }
  await pay(p, a.cost); if (extra) await pay(p, extra);
  group.forEach(x => { G.heroes[x].loc = to; });
  Object.entries(troops).forEach(([f, n]) => { T(from)[f] -= n; T(to)[f] += n; });
  log(p.name + ': ' + group.map(hn).join(' y ') + ' viaja' + (group.length > 1 ? 'n' : '') + ' a ' + ln(to) + (Object.values(troops).some(n => n) ? ' con ' + Object.values(troops).reduce((s, n) => s + n, 0) + ' tropas' : '') + '.', p.i);
  await HOST().moved({ heroes: group, from, to, troops });
  havensFall(); trickCheck(to);
  if (mode === 'busca') await search({ loc: to });
  if (h === 'nerea' && Object.values(troops).some(n => n) && friendly(to) > 0 && T(to).sombra > 0 && await HOST().confirm(p.i, { prompt: 'Nerea: ¿atacar ahora sin gastar acción?' })) { await battle(to, true, { scout: true }); havensFall(); }
}

async function perform(a) {
  const p = P(G.cur);
  if (a.t === 'vela') { clearUndo(); const q = P(a.seat); await pay(q, { sigilo: 1 }); const c = G.reserve.splice(RNG.int(G.reserve.length), 1)[0]; q.hand.push(c); log('Serain enciende una vela: ' + q.name + ' recibe «' + cardName(c) + '».', q.i); await handLimit(q); return HOST().sync(); }
  if (a.t === 'evento') {
    const q = P(a.seat); if (q.i !== p.i && !await HOST().confirm(q.i, { prompt: '¿Juegas ahora «' + EVT[a.card.slice(2)].name + '»?' })) return;
    return playEvent(q, a.card);
  }
  const h = a.hero, l = G.heroes[h].loc;
  if (a.t !== 'atacar' && a.t !== 'sofocar') snapshotUndo();
  if (a.t === 'viajar') { spendAction(h); await travel(p, h, a); }
  else if (a.t === 'dar' || a.t === 'tomar') {
    const q = P(owner(a.other)); if (!await HOST().confirm(q.i, { prompt: p.name + (a.t === 'dar' ? ' quiere darte ' : ' te pide ') + cardName(a.card) + '. ¿Aceptas?' })) { G.undo.pop(); return; }
    spendAction(h); const src = a.t === 'dar' ? p : q, dst = a.t === 'dar' ? q : p; src.hand.splice(src.hand.indexOf(a.card), 1); dst.hand.push(a.card);
    log(src.name + ' entrega ' + cardName(a.card) + ' a ' + dst.name + '.', p.i); await handLimit(dst);
  } else if (a.t === 'preparar') {
    spendAction(h, a.free); if (a.free) G.act.abil.brizna = true; if (h === 'ruven') clearUndo();
    p.hand.splice(p.hand.indexOf(a.card), 1); G.discard.push(a.card); const s = RCARD[a.card].symbol; const n = gainToken(p, s, h === 'orlo' ? 2 : 1);
    if (h === bearerId && !G.act.abil.alda && isHaven(l) && RCARD[a.card].region === LOC[l].region && gainToken(p, 'lealtad', 1)) { G.act.abil.alda = true; log('La hospitalidad del refugio les da 1 ficha de Lealtad.', p.i); }
    log(p.name + ': ' + hn(h) + ' prepara y obtiene ' + n + ' ficha de ' + DATA.symbols[s].name + '.', p.i);
    if (h === 'ruven' && T(l).sombra > 0) { const ls = Object.keys(ADJ[l]); const score = x => (isHaven(x) ? 10 : 0) + friendly(x); const b = ls.reduce((m, x, i) => score(x) < score(ls[m]) ? i : m, 0); const j = await HOST().choose(p.i, { prompt: '¿Empujar 1 Escarchado a un lugar vecino?', options: ls.map(x => ({ label: ln(x), loc: x })).concat({ label: 'No' }), bot: isHaven(l) ? b : ls.length }); if (j >= 0 && j < ls.length) { T(l).sombra--; T(ls[j]).sombra++; havensFall(); } }
  } else if (a.t === 'reclutar') {
    spendAction(h); const f = musterFaction(l); if (!freeMuster(h, f)) await pay(p, { lealtad: 1 }); const n = addFriend(l, f, h === 'sibil' ? 2 : 1); log(p.name + ': ' + hn(h) + ' recluta ' + n + ' en ' + ln(l) + '.', p.i); trickCheck(l);
  } else if (a.t === 'hoja') { spendAction(h); G.act.abil.maelis = true; delShadow(l, 1); G.stats.abatidos++; }
  else if (a.t === 'recuperar') { spendAction(h); G.act.abil[h] = true; G.discard.splice(G.discard.indexOf(a.card), 1); p.hand.push(a.card); log(hn(h) + ' recupera ' + cardName(a.card) + '.', p.i); await handLimit(p); }
  else if (a.t === 'velas') {
    clearUndo(); spendAction(h); G.act.abil.serain = true; const top = G.deck.splice(-4).reverse(); const order = [];   // order[0] = próxima en robarse
    const val = c => c[0] === 'n' ? -9 : cardValue(c);
    while (top.length) { const b = top.reduce((m, c, i) => val(c) > val(top[m]) ? i : m, 0); const k = top.length > 1 ? await HOST().choose(p.i, { prompt: '¿Qué carta se robará ' + (order.length ? 'después' : 'primero') + '?', options: top.map(c => ({ label: cardName(c) })), bot: b, secret: true }) : 0; order.push(top.splice(k < 0 ? b : k, 1)[0]); }
    G.deck.push(...order.reverse()); log('Serain ordena las cartas por venir.', p.i);
  } else if (a.t === 'atacar') { clearUndo(); spendAction(h); await battle(l, true); havensFall(); }
  else if (a.t === 'tomar_bastion') {
    spendAction(h); await pay(p, a.cost); G.control[l] = 'refugio'; G.stats.tomados++; log('★ ' + p.name + ' toma ' + ln(l) + ': vuelve a haber un refugio.', p.i); moveMoon(LOC[l].region, 'bastión tomado'); hope(2, 'bastión tomado'); await checkCaptures(p);
  } else if (a.t === 'cumplir') { spendAction(h); await pay(p, OBJ[a.obj].need.cost); await complete(a.obj, p); }
  else if (a.t === 'vigilia') { spendAction(h); G.act.abil.quirin = true; await pay(p, { lealtad: 2 }); hope(1, 'vigilia de Quirín'); }
  else if (a.t === 'sofocar') {
    clearUndo(); spendAction(h); await pay(p, OBJ.brasa.need.cost);
    const n = Math.min(7, (G.riders[LOC[l].region] || 0) + T(l).sombra + (DATA.hope.max - G.hope));
    log('★ ' + p.name + ' arroja la Brasa a la Forja Primera. Última búsqueda (' + n + ' dados).', p.i);
    await search({ loc: l, dice: n, label: 'La última prueba' });
    G.objectives.find(o => o.id === 'brasa').done = true; finish('victoria', 'la Brasa de Ónix se ha sofocado.');
  }
  await HOST().sync();
}

/* ---------- robo, Noche Cerrada y sombra ---------- */
function refillShadow() { if (!G.sdeck.length && G.sdisc.length) { G.sdeck = RNG.shuffle(G.sdisc); G.sdisc = []; } }
async function nightFalls(card) {
  const o = NCARD[card].origin; log('🌑 NOCHE CERRADA sobre ' + ln(o) + '.'); await HOST().night({ id: card, origin: o });
  G.threat = Math.min(DATA.threat.length - 1, G.threat + 1);
  if (G.moon === bearerRegion()) hope(-2, 'la Luna Roja los ve'); else moveMoon(bearerRegion(), 'noche cerrada');
  if (G.control[o] !== 'refugio') { addShadow(o, 3); await HOST().sync(); if (friendly(o) > 0) await battle(o, false); havensFall(); }
  RNG.shuffle(G.sdisc); G.sdeck.push(...G.sdisc); G.sdisc = []; G.removed.push(card);
  await HOST().sync();
}
async function drawPhase(p) {
  G.phase = 'robo'; clearUndo(); const nights = [];
  for (let k = 0; k < 2; k++) {
    if (!G.deck.length) { hope(-1, 'no quedan cartas que robar'); continue; }
    const c = G.deck.pop(); if (c[0] === 'n') nights.push(c); else { p.hand.push(c); log(p.name + ' roba ' + cardName(c) + '.', p.i); }
  }
  await HOST().sync();
  for (const c of nights) await nightFalls(c);
  await handLimit(p);
}
const shadowText = c => { const s = SCARD[c]; if (s.special) return s.name; return 'Avanza ' + ln(LINE[s.line].path[0]) + ' → ' + ln(LINE[s.line].path.at(-1)) + ' · o refuerza ' + ln(s.origin); };
async function advanceLine(id) {
  const path = LINE[id].path;
  for (let i = path.length - 2; i >= 0; i--) { const n = T(path[i]).sombra; if (n) { T(path[i]).sombra = 0; T(path[i + 1]).sombra += n; } }
  await HOST().sync();
  for (let i = path.length - 1; i >= 0; i--) if (T(path[i]).sombra > 0 && friendly(path[i]) > 0) await battle(path[i], false);
  havensFall();
}
async function order(kind) {
  if (kind === 'luna') { if (G.moon === bearerRegion()) await search({ label: 'La Luna busca la Brasa' }); else moveMoon(bearerRegion(), 'la Luna busca'); }
  else if (kind === 'segadores') await ridersCloser();
  else await pack_();
}
async function shadowCard() {
  refillShadow(); if (!G.sdeck.length) return;
  const c = G.sdeck.pop(); refillShadow(); const half = G.sdeck.length ? SCARD[G.sdeck.at(-1)].back : 'avance';
  const s = SCARD[c]; G.resolving.push(c); await HOST().shadowCard({ id: c, half });
  if (s.special === 'tambores') {
    const origins = MAP.LINES.map(l => l.path[0]); const m = origins.reduce((b, o) => T(o).sombra > T(b).sombra ? o : b, origins[0]);
    log('Los Tambores del Invierno resuenan en ' + ln(m) + '.'); for (const l of MAP.LINES.filter(l => l.path[0] === m)) await advanceLine(l.id);
  } else if (s.special === 'carambano') {
    log('La Corona de Carámbano brilla.'); const os = [...new Set(DATA.shadowCards.filter(x => x.origin).map(x => x.origin))].filter(o => G.control[o] !== 'refugio').sort((a, b) => T(a).sombra - T(b).sombra).slice(0, 3);
    for (const o of os) { addShadow(o, 1); if (friendly(o) > 0) await battle(o, false); } havensFall(); if (G.moon === bearerRegion()) await search({ label: 'La Corona los encuentra' });
  } else if (half === 'avance') { log('Sombra: los Escarchados avanzan desde ' + ln(LINE[s.line].path[0]) + ' hacia ' + ln(LINE[s.line].path.at(-1)) + '.'); await advanceLine(s.line); }
  else {
    log('Sombra: refuerzos en ' + ln(s.origin) + '.');
    if (G.control[s.origin] !== 'refugio') { addShadow(s.origin, 1); await HOST().sync(); if (friendly(s.origin) > 0) await battle(s.origin, false); havensFall(); }
    await order(s.order);
  }
  await HOST().sync();
}
const eventWindow = () => G.players.some(q => q.hand.some(c => c[0] === 'e' && eventUsable(c.slice(2))));
async function shadowPhase() {
  G.phase = 'sombra'; clearUndo();
  const n = Math.max(0, DATA.threat[G.threat] - G.skipShadow); G.skipShadow = Math.max(0, G.skipShadow - DATA.threat[G.threat]);
  for (let k = 0; k < n; k++) { if (k && eventWindow()) { G.phase = 'ventana'; await actionsPhase(P(G.cur)); G.phase = 'sombra'; clearUndo(); } await shadowCard(); }
  G.sdisc.push(...G.resolving); G.resolving = [];
}

/* ---------- turno ---------- */
async function actionsPhase(p) {
  for (let guard = 0; guard < 200; guard++) {
    const actions = legalActions();
    if (actions.length === 1) return;
    const k = await HOST().action(p.i, { actions, phase: G.phase });
    const a = actions[k]; if (!a || a.t === 'fin') return;
    if (a.t === 'deshacer') { if (undo()) { log(p.name + ' deshace una acción.', p.i); await HOST().sync(); } continue; }
    await perform(a);
  }
}
async function playTurn() {
  if (G.winner) return;
  try {
    const p = P(G.cur); G.tn++; G.phase = 'acciones';
    G.act = { used: {}, closed: {}, last: null, extra: 0, abil: {}, main: G.solo ? p.heroes.filter(h => h !== bearerId)[G.soloMark % 4] : null };
    await HOST().turnStart(p.i);
    await actionsPhase(p);
    await drawPhase(p);
    if (eventWindow()) { G.phase = 'ventana'; await actionsPhase(p); }
    await shadowPhase();
    clearUndo(); G.cur = (G.cur + 1) % G.players.length; if (G.solo) G.soloMark = (G.soloMark + 1) % 4;
    await HOST().sync();
  } catch (e) { if (e !== GameOver) throw e; await HOST().sync(); await HOST().victory(G.winner, G.reason); }
}

/* ---------- partida ---------- */
function newGame(opts) {
  opts = opts || {}; const dif = DATA.difficulties[opts.difficulty] ? opts.difficulty : DATA.defaultDifficulty; const D = DATA.difficulties[dif];
  const np = opts.players.length; const solo = np === 1;
  G = { v: 1, seed: 0, rs: 0, uid: 0, logN: 0, tn: 0, cur: 0, winner: null, reason: '', phase: 'setup', difficulty: dif, solo, soloMark: 0, players: [], heroes: {}, troops: {}, supply: {}, control: {}, riders: {}, moon: MAP.START_MOON,
    hope: DATA.hope.start, threat: 0, skipShadow: 0, gone: 0, sgone: [], reserve: [], deck: [], discard: [], removed: [], sdeck: [], sdisc: [], resolving: [], objectives: [], act: { used: {}, closed: {}, last: null, extra: 0, abil: {} }, undo: [], log: [],
    stats: { busquedas: 0, batallas: 0, abatidos: 0, tomados: 0, caidos: 0, objetivos: 0 } };
  Forja.seedState(G, opts.seed);
  const cap = DATA.objectiveHeroCap[np] || 99; const nh = solo ? 5 : np * 2;
  // objetivos: el final + (N−1) al azar que quepan en los héroes disponibles
  let objs, req;
  for (let guard = 0; guard < 200; guard++) { objs = RNG.shuffle(DATA.objectives.filter(o => !o.final).map(o => o.id)).slice(0, D.objetivos - 1); req = [...new Set(objs.flatMap(id => OBJ[id].heroes || []))]; if (req.length + 1 <= Math.min(cap, nh)) break; }
  G.objectives = [{ id: 'brasa', done: false }, ...objs.map(id => ({ id, done: false }))];
  const extra = RNG.shuffle(DATA.heroes.map(h => h.id).filter(h => h !== bearerId && !req.includes(h))).slice(0, nh - 1 - req.length);
  const chosen = [bearerId, ...req, ...extra];
  opts.players.forEach((pp, i) => { const c = DATA.characters.find(x => x.id === pp.ch) || DATA.characters[i]; G.players.push({ i, name: pp.name || 'Jugador ' + (i + 1), ch: c.id, color: c.color, heroes: [], hand: [], tokens: { lealtad: 0, coraje: 0, sigilo: 0, temple: 0 }, bot: !!pp.bot }); });
  const deal = solo ? [bearerId, ...RNG.shuffle(chosen.slice(1))] : RNG.shuffle(chosen.slice());
  deal.forEach((h, i) => { const o = solo ? 0 : Math.floor(i / 2); P(o).heroes.push(h); G.heroes[h] = { loc: HERO[h].start, owner: o }; });
  MAP.LOCATIONS.forEach(l => { G.troops[l.id] = { sombra: 0, canteros: 0, veladores: 0, lanceros: 0, faro: 0 }; });
  G.supply = { sombra: DATA.shadowTotal, tokens: {} }; FAC.forEach(f => { G.supply[f] = DATA.factions[f].total; }); SYM.forEach(s => { G.supply.tokens[s] = DATA.tokensPerSymbol; });
  MAP.LOCATIONS.forEach(l => { if (l.tropas) addFriend(l.id, l.faccion, l.tropas); if (l.sombra) addShadow(l.id, l.sombra); });
  MAP.REGIONS.forEach(r => { G.riders[r.id] = MAP.RIDERS[r.id] || 0; });
  G.sdisc = DATA.shadowCards.filter(c => c.special).map(c => c.id); G.sdeck = RNG.shuffle(DATA.shadowCards.filter(c => !c.special).map(c => c.id));
  for (let i = 0; i < DATA.setupShadowCards; i++) { const c = G.sdeck.pop(); addShadow(SCARD[c].origin, 1); G.sdisc.push(c); }
  const allEv = RNG.shuffle(DATA.events.map(e => 'e:' + e.id)); const events = allEv.slice(0, DATA.eventsBy[np]); G.reserve = allEv.slice(DATA.eventsBy[np]);
  objs.forEach(id => { const s = OBJ[id].setup; if (s) addShadow(s[0], s[1]); });
  const cards = RNG.shuffle(DATA.regionCards.map(c => c.id).concat(events));
  G.players.forEach(p => { p.hand = cards.splice(0, DATA.handBy[np]); });
  const nights = RNG.shuffle(DATA.nightCards.map(c => c.id)).slice(0, D.noches);
  const piles = nights.map(() => []); cards.forEach((c, i) => piles[i % piles.length].push(c));   // montones grandes arriba
  G.deck = []; for (let i = piles.length - 1; i >= 0; i--) { piles[i].push(nights[i]); G.deck.push(...RNG.shuffle(piles[i])); }   // deck: la cima es el final del arreglo
  const low = p => Math.min(99, ...p.hand.filter(c => c[0] === 'r').map(c => RCARD[c].n));
  G.cur = G.players.reduce((b, p) => low(p) < low(P(b)) ? p.i : b, 0);
  G.phase = 'acciones';
  log('La Brasa de Ónix despierta. Dificultad ' + D.name + '. Empieza ' + nameP(G.cur) + '.');
  return G;
}
function loadGame(g) { G = g; if (!G.undo) G.undo = []; return G; }

function checkInvariants() {
  const e = [];
  const sum = f => MAP.LOCATIONS.reduce((s, l) => s + G.troops[l.id][f], 0);
  if (sum('sombra') + G.supply.sombra !== DATA.shadowTotal) e.push('tropas sombra descuadradas');
  FAC.forEach(f => { if (sum(f) + G.supply[f] !== DATA.factions[f].total) e.push('tropas ' + f + ' descuadradas'); });
  MAP.LOCATIONS.forEach(l => FAC.concat('sombra').forEach(f => { if (G.troops[l.id][f] < 0) e.push('tropas negativas en ' + l.id); }));
  if (Object.values(G.riders).reduce((a, b) => a + b, G.gone) !== 9 || Object.values(G.riders).some(n => n < 0)) e.push('segadores descuadrados');
  SYM.forEach(s => { if (G.supply.tokens[s] < 0 || G.players.reduce((a, p) => a + p.tokens[s], 0) + G.supply.tokens[s] !== DATA.tokensPerSymbol) e.push('fichas descuadradas'); });
  const all = G.deck.concat(G.discard, G.removed, ...G.players.map(p => p.hand));
  if (new Set(all).size !== all.length) e.push('cartas de jugador repetidas');
  const sh = G.sdeck.concat(G.sdisc, G.resolving, G.sgone);
  if (!G.winner && (sh.length !== DATA.shadowCards.length || new Set(sh).size !== sh.length)) e.push('mazo de sombra descuadrado');
  if (G.hope < 0 || G.hope > DATA.hope.max) e.push('esperanza fuera de rango');
  if (!G.winner) G.players.forEach(p => { if (p.hand.length > DATA.handLimit) e.push('mano sobre el límite'); });
  return e;
}

/* ---------- IA de los bots (fallback de cada pregunta) ---------- */
function threatAt(l) { const s = T(l).sombra; let t = s; if (isHaven(l)) t += s * 3; Object.keys(ADJ[l]).forEach(n => { if (isHaven(l) && T(n).sombra) t += T(n).sombra; }); return t; }
function danger(l) { return (G.riders[LOC[l].region] || 0) * 2 + T(l).sombra * 2 + (G.moon === LOC[l].region ? 2 : 0) - (isHaven(l) ? 2 : 0); }
function targetsFor(h) {   // lugares que interesan a este héroe, con peso
  const out = [], p = P(owner(h)), open = pendingObjectives(), at = G.heroes[h].loc, guide = h === 'ruven';
  open.forEach(s => {
    const o = OBJ[s.id], n = o.need; if (n.bearer && h !== bearerId) return; if (n.hero && h !== n.hero) return;
    if (h === bearerId && !n.bearer) return;
    if (n.capture) {
      if (guide) return;
      if (friendly(at) >= 2 || friendly(n.capture) > 0) out.push({ loc: n.capture, w: symCount(p, 'coraje') >= 3 ? 40 : 26, obj: o });
      else MAP.LOCATIONS.filter(l => friendly(l.id) >= 2 || (musterFaction(l.id) && symCount(p, 'lealtad') > 0)).forEach(l => out.push({ loc: l.id, w: 28 - LDIST[l.id][n.capture], obj: o }));
      return;
    }
    const where = n.at ? [n.at] : MAP.LOCATIONS.filter(l => l.region === n.region).map(l => l.id);
    if (n.clear) MAP.LOCATIONS.filter(l => n.clear.includes(l.region) && T(l.id).sombra > 0).forEach(l => out.push({ loc: l.id, w: friendly(l.id) || friendly(at) ? 22 : 6, obj: o }));
    if (n.mix || n.troops) {
      const short = !objMet(o);
      if (short && !guide) { if (friendly(at) >= 2) where.forEach(l => out.push({ loc: l, w: 26, obj: o })); else MAP.LOCATIONS.filter(l => musterFaction(l.id) && (!n.mix || n.mix[l.faccion])).forEach(l => out.push({ loc: l.id, w: symCount(p, 'lealtad') ? 18 : 6, obj: o })); }
    }
    if (objMet(o)) where.forEach(l => out.push({ loc: l, w: canPay(p, n.cost) ? 60 : 15, obj: o }));
  });
  if (h === bearerId) {
    if (!open.length) out.push({ loc: 'forja', w: canPay(p, OBJ.brasa.need.cost) ? 90 : 8 });
    MAP.LOCATIONS.filter(l => isHaven(l.id)).forEach(l => out.push({ loc: l.id, w: Math.max(1, 10 - danger(l.id)) + (l.id === at ? 3 : 0) }));
    return out;
  }
  if (endgame() && !keeper(p) && p.hand.some(c => c[0] === 'r' && RCARD[c].symbol === 'temple' && RCARD[c].region === bearerRegion())) out.push({ loc: bearerLoc(), w: 45 });
  MAP.LOCATIONS.forEach(l => {
    const sh = T(l.id).sombra, fr = friendly(l.id);
    if (!guide && sh > 0 && (fr > 0 || friendly(at) >= 2)) out.push({ loc: l.id, w: 12 + Math.min(4, sh) * 2 + (isHaven(l.id) ? 14 : 0) });
    if (!guide && isBastion(l.id) && symCount(p, 'coraje') >= 3 && sh <= 3 && (fr > 0 || friendly(at) > 0)) out.push({ loc: l.id, w: sh ? 20 : 34 });
    if (!guide && musterFaction(l.id) && symCount(p, 'lealtad') >= 1 && G.supply[musterFaction(l.id)] > 0) out.push({ loc: l.id, w: 8 + Math.min(14, threatAt(l.id)) });
  });
  return out;
}
function bestTarget(h, from, ts) { let best = null, bv = 0; ts.forEach(t => { const v = t.w / (1 + LDIST[from][t.loc] * .3); if (v > bv) { bv = v; best = t; } }); return best; }
function goalDist(h, l) { const t = bestTarget(h, G.heroes[h].loc, targetsFor(h)); return t ? LDIST[l][t.loc] : 0; }
const endgame = () => pendingObjectives().length <= 1;
const keeper = p => G.heroes[bearerId].owner === p.i;
function wantedSymbol(p) {
  if (keeper(p) && endgame() && symCount(p, 'temple') < 5) return 'temple';
  const need = {}; pendingObjectives().forEach(s => { const n = OBJ[s.id].need; Object.entries(n.cost || {}).forEach(([k, v]) => { need[k] = Math.max(need[k] || 0, v - symCount(p, k)); }); if (n.capture) need.coraje = Math.max(need.coraje || 0, 3 - symCount(p, 'coraje')); });
  if (!pendingObjectives().length && p.heroes.includes(bearerId)) need.temple = 5 - symCount(p, 'temple');
  need.sigilo = Math.max(need.sigilo || 0, 2 - symCount(p, 'sigilo'));
  const best = Object.entries(need).filter(e => e[1] > 0).sort((a, b) => b[1] - a[1])[0]; return best ? best[0] : 'temple';
}
function cardValue(c) {
  if (c[0] === 'e') return 6; const s = RCARD[c].symbol; let v = { temple: 3, coraje: 2.5, sigilo: 2, lealtad: 1.8 }[s];
  if (s === 'temple' && G.players.some(p => keeper(p) && p.hand.includes(c))) v += endgame() ? 6 : 2.5;
  pendingObjectives().forEach(o => { const n = OBJ[o.id].need; if ((n.cost && n.cost[s]) || (n.capture && s === 'coraje')) v += 2; });
  return v;
}
function cardMenace(c) { const s = SCARD[c]; if (s.special) return 8; const path = LINE[s.line].path; return path.reduce((a, l, i) => a + T(l).sombra * (i + 1), 0) / 2 + (s.order === 'jauria' ? 3 : 1); }
function botCompany(h, x, to) { if (x === bearerId) return !pendingObjectives().length && to === 'forja'; if (h === bearerId) return danger(to) > 4 || goalDist(x, to) < goalDist(x, G.heroes[x].loc); return goalDist(x, to) < goalDist(x, G.heroes[x].loc); }
function botTroops(o) {
  const out = {}; const from = o.from, to = o.to; const tot = Object.values(o.avail).reduce((s, n) => s + n, 0);
  const t = o.hero ? bestTarget(o.hero, from, targetsFor(o.hero)) : null;
  const wants = !o.hero || T(to).sombra > 0 || (t && (t.obj ? LDIST[to][t.loc] < LDIST[from][t.loc] : T(t.loc).sombra > 0));
  let move = wants ? tot : 0; if (isHaven(from) && Object.keys(ADJ[from]).some(n => T(n).sombra > 0)) move = Math.max(0, tot - (to && isHaven(to) ? 0 : 1)); if (o.max != null) move = Math.min(move, o.max);
  Object.entries(o.avail).forEach(([f, n]) => { const k = Math.min(n, move); if (k) { out[f] = k; move -= k; } });
  return out;
}
function botReroll(o) {
  const i = (t, pred) => o.options.findIndex(x => x.t === t && (!pred || pred(x)));
  const hurts = x => o.kind === 'search' ? (x.f === 'desgaste' || (x.f === 'descubierta' && !isHaven(o.loc))) : (x.f === 'segador' && G.riders[LOC[o.loc].region] > 0) || (x.f === 'arrollo' && !isHaven(o.loc));
  let k = i('free', hurts); if (k >= 0) return k;
  k = i('ignore', x => G.hope <= 4 || symCount(P(x.seat), 'lealtad') > 2); if (k >= 0) return k;
  k = i('turn', x => hurts(x) && symCount(P(x.seat), x.sym) > 2); if (k >= 0) return k;
  const rich = s => symCount(P(s), 'temple') > (keeper(P(s)) ? 5 : 1);
  k = i('temple', x => hurts(x) && (G.hope <= 2 || rich(x.seat)) ); if (k >= 0) return k;
  if (o.kind === 'battle') { k = i('coraje', x => (isHaven(o.loc) || isBastion(o.loc)) && symCount(P(x.seat), 'coraje') > 3); if (k >= 0) return k; }
  return 0;
}
function botAction(seat, actions) {
  const p = P(seat); let best = actions.length - 1, bv = 0.5;
  const take = (i, v) => { if (v > bv) { bv = v; best = i; } };
  const cache = {}; const tg = h => cache[h] || (cache[h] = targetsFor(h));
  const goal = {}; const gl = h => h in goal ? goal[h] : (goal[h] = bestTarget(h, G.heroes[h].loc, tg(h)));
  actions.forEach((a, i) => {
    if (a.t === 'sofocar') take(i, G.hope >= 3 || !G.riders[MAP.LAIR] ? 1000 : 400);
    else if (a.t === 'cumplir') take(i, 500);
    else if (a.t === 'tomar_bastion') take(i, 300);
    else if (a.t === 'hoja') take(i, 20 + threatAt(G.heroes[a.hero].loc));
    else if (a.t === 'recuperar') take(i, p.hand.length < 7 ? 12 : 0);
    else if (a.t === 'velas') take(i, G.tn % 4 === 1 ? 9 : 0);
    else if (a.t === 'vela') take(i, symCount(P(a.seat), 'sigilo') > 3 && P(a.seat).hand.length < 7 ? 6 : 0);
    else if (a.t === 'vigilia') take(i, G.hope <= 6 ? 40 : 8);
    else if (a.t === 'atacar') { const l = G.heroes[a.hero].loc, fr = friendly(l), sh = T(l).sombra; take(i, fr >= 2 || isHaven(l) || fr >= sh ? 18 + Math.min(3, fr) * 4 + Math.min(4, sh) * 2 + (isHaven(l) ? 12 : 0) + (G.supply.sombra < 10 ? 12 : 0) : 3); }
    else if (a.t === 'reclutar') { const l = G.heroes[a.hero].loc; const spare = symCount(p, 'lealtad'); const g = gl(a.hero); const objT = pendingObjectives().some(s => { const n = OBJ[s.id].need; return (n.at === l && ((n.troops && friendly(l) < n.troops) || (n.mix && n.mix[musterFaction(l)] > T(l)[musterFaction(l)]))) || n.capture; }) && friendly(l) < 4; take(i, objT && g && g.obj ? 30 : friendly(l) < 3 && (threatAt(l) > 0 || spare > 2) ? 14 + Math.min(10, threatAt(l)) - friendly(l) * 3 : 0); }
    else if (a.t === 'preparar') { const s = RCARD[a.card].symbol; take(i, a.free ? 50 : s === 'temple' && keeper(p) && endgame() && symCount(p, 'temple') <= 5 ? 14 : s === wantedSymbol(p) && p.hand.length >= 5 ? 5 : p.hand.length >= 7 && !(s === 'temple' && keeper(p)) ? 6 : 0.4); }
    else if (a.t === 'dar') { const q = P(owner(a.other)), sy = RCARD[a.card].symbol; take(i, sy === 'temple' && keeper(q) && symCount(q, 'temple') < 5 ? (endgame() ? 80 : 20) : sy === wantedSymbol(q) && q.hand.length < 7 && !(sy === 'temple' && keeper(p)) ? 11 : 0); }
    else if (a.t === 'tomar') { const sy = RCARD[a.card].symbol, q = P(owner(a.other)); take(i, sy === 'temple' && keeper(p) && symCount(p, 'temple') < 5 ? (endgame() ? 80 : 20) : sy === wantedSymbol(p) && p.hand.length < 7 && !keeper(q) ? 11 : 0); }
    else if (a.t === 'viajar') {
      const from = G.heroes[a.hero].loc, g = gl(a.hero); let v = 0;
      if (g) v = (LDIST[from][g.loc] - LDIST[a.to][g.loc]) * (7 + g.w * .25);
      if (a.cost) v -= Object.values(a.cost).reduce((s, n) => s + n, 0) * 2;
      if (a.hero === bearerId) { const n = searchCount(a.to), free = symCount(p, 'sigilo') > 0; v += (danger(from) - danger(a.to)) * (G.hope <= 3 ? 3 : 1.5); if (!free) v -= n * (G.hope <= 3 ? 8 : 3); else v -= 1; }
      take(i, v);
    } else if (a.t === 'evento') {
      const id = a.card.slice(2); const q = P(a.seat);
      const v = id === 'alba' ? (G.hope <= 5 ? 60 : 0) : id === 'manto' ? (G.riders[bearerRegion()] >= 2 ? 55 : 0) : id === 'baluarte' ? (MAP.LOCATIONS.filter(l => isHaven(l.id) && T(l.id).sombra).length >= 2 ? 55 : 0) : id === 'aliento' ? 20 : id === 'muralla' ? (DATA.threat[G.threat] >= 3 || G.phase === 'ventana' ? 45 : 0) : id === 'viento' ? (!pendingObjectives().length || G.riders[bearerRegion()] > 1 ? 35 : 0) : id === 'hoguera' ? (G.moon === bearerRegion() ? 30 : 0) : q.hand.length >= 6 ? 30 : G.tn % 3 === 0 ? 20 : 0;
      take(i, v);
    }
  });
  return best;
}

Forja.defineGame({
  id: 'brasa-de-onix', name: 'La Brasa de Ónix', players: [1, 5], port: 5530,
  characters: DATA.characters.map(c => ({ id: c.id, name: c.name, color: c.color })),
  lobbyOptions: [{ id: 'difficulty', label: 'Dificultad', type: 'select', default: 'heroica', options: Object.entries(DATA.difficulties).map(([v, d]) => ({ v, value: v, label: d.name + ' (' + d.noches + ' noches, ' + d.objetivos + ' objetivos)' })) }],
  newGame, loadGame, getG: () => G, playTurn, checkInvariants, H, DATA, MAP,
  api: { legalActions, friendly, isHaven, isBastion, objMet, searchCount, symCount, shadowText, cardName, costText, ADJ },
  net: {
    fire: ['stat', 'sync', 'fx'], timed: ['turnStart', 'dice', 'shadowCard', 'night', 'moved', 'victory'], inter: {}, noop: [], actions: {},
    snapshot: (g, seat) => {   // manos públicas (cooperativo); ocultos: orden de mazos, semilla y deshacer
      const o = Object.assign({}, g, { seed: 0, rs: 0, undo: g.undo && g.undo.length ? [1] : [] }); delete o.log;
      o.deck = g.deck.map(() => '?'); o.reserve = g.reserve.map(() => '?'); o.sdeck = g.sdeck.map((c, i) => i === g.sdeck.length - 1 ? '?:' + SCARD[c].back : '?');
      return o;
    },
  },
});
