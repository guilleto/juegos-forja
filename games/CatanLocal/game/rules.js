/* =====================================================================
   Isla de Colonos — reglas (lógica pura: corre en Node y en el navegador, sin DOM)
   · Todo azar sale de Forja.rng (semilla en G.seed / G.rs). Las decisiones de los bots por defecto usan el azar del anfitrión (no tocan G.rs).
   · Toda decisión pasa por el anfitrión H: act (acción principal del turno), pick* (colocación y ladrón), discard (descarte simultáneo),
     tradeReply / tradeWait (comercio nacional en el dispositivo de cada jugador). Los eventos visuales salen por H.roll/produce/build/…
   · El estado G es JSON puro. La información privada (manos y cartas de desarrollo) se filtra con net.snapshot.
   ===================================================================== */
const RES = DATA.RES, TERR_RES = DATA.TERR_RES, TERR_LABEL = DATA.TERR_LABEL, COST = DATA.COST, DEV_INFO = DATA.DEV_INFO, LIM = DATA.LIMITS;
const CHAR = {}; DATA.characters.forEach(c => { CHAR[c.id] = c; });
let G = null;
const RNG = Forja.rng(() => G);
const P = i => G.players[i];
const nm = i => G.players[i].name;
const emptyRes = () => ({ madera: 0, ladrillo: 0, lana: 0, trigo: 0, mineral: 0 });
/* r._n: contador de cartas ocultas (en red, las manos ajenas llegan como solo un número) */
const total = r => RES.reduce((s, k) => s + (r[k] || 0), 0) + (r._n || 0);
const resTxt = c => RES.filter(k => c[k] > 0).map(k => c[k] + ' ' + k).join(', ');
const isInt = Number.isInteger;

/* ---------- Topología: 19 hexágonos (54 vértices, 72 aristas) o, con 5-6 jugadores, 30 hexágonos ---------- */
function buildTopo(big) {
  const hexes = [], verts = [], edges = [], vm = new Map(), em = new Map();
  const R = big ? 3 : 2;
  for (let r = -R; r <= R; r++) { const w = (big ? 6 : 5) - Math.abs(r); for (let j = 0; j < w; j++) hexes.push({ x: Math.sqrt(3) * (j - (w - 1) / 2), z: 1.5 * r, verts: [], edges: [], nbrs: [] }); }
  const key = (x, z) => Math.round(x * 50) + ',' + Math.round(z * 50);
  hexes.forEach((h, hi) => {
    for (let k = 0; k < 6; k++) {
      const a = (60 * k - 30) * Math.PI / 180, x = h.x + Math.cos(a), z = h.z + Math.sin(a), kk = key(x, z);
      let id = vm.get(kk);
      if (id === undefined) { id = verts.length; vm.set(kk, id); verts.push({ id, x, z, hexes: [], nbrs: [], edges: [] }); }
      h.verts.push(id); verts[id].hexes.push(hi);
    }
  });
  hexes.forEach((h, hi) => {
    for (let k = 0; k < 6; k++) {
      const a = h.verts[k], b = h.verts[(k + 1) % 6], kk = a < b ? a + '-' + b : b + '-' + a;
      let id = em.get(kk);
      if (id === undefined) {
        id = edges.length; em.set(kk, id);
        const va = verts[a], vb = verts[b];
        edges.push({ id, a, b, hexes: [], x: (va.x + vb.x) / 2, z: (va.z + vb.z) / 2 });
        va.nbrs.push(b); vb.nbrs.push(a); va.edges.push(id); vb.edges.push(id);
      }
      edges[id].hexes.push(hi); h.edges.push(id);
    }
  });
  hexes.forEach((h, i) => hexes.forEach((o, j) => { if (i !== j && Math.hypot(h.x - o.x, h.z - o.z) < 1.8) h.nbrs.push(j); }));
  const coast = edges.filter(e => e.hexes.length === 1).sort((a, b) => Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x));
  const spots = big ? Array.from({ length: 11 }, (_, k) => Math.floor(k * coast.length / 11)) : [0, 3, 6, 10, 13, 16, 20, 23, 26];
  const harbors = spots.map(i => {
    const e = coast[i], h = hexes[e.hexes[0]];
    let nx = e.x - h.x, nz = e.z - h.z; const l = Math.hypot(nx, nz); nx /= l; nz /= l;
    return { edge: e.id, a: e.a, b: e.b, nx, nz, x: e.x, z: e.z };
  });
  const vharbor = {};
  harbors.forEach((hb, i) => { [hb.a, hb.b].forEach(v => (vharbor[v] = vharbor[v] || []).push(i)); });
  return { big: !!big, hexes, verts, edges, harbors, vharbor, coastCount: coast.length };
}
/* TOPO es un único objeto (la vista lo comparte): useTopo cambia su contenido según el tamaño de la partida */
const TOPO = buildTopo(false);
function useTopo(g) { if (g && !!g.big !== TOPO.big) Object.assign(TOPO, buildTopo(g.big)); }
const setupOf = () => G && G.big ? DATA.BIG : DATA;          // fichas, puertos, mazo según el tamaño
const bankSize = () => G && G.big ? DATA.BIG.BANK : LIM.bankCards;

/* ---------- Anfitrión por defecto (simulaciones, "Decidir por él"): decide solo con jugadas legales ---------- */
const askAny = (name, spec) => Forja.host.ask(name, spec);
const pickFrom = (arr, rnd) => arr[Math.floor((rnd || Forja.host.rnd)() * arr.length)];
const spotAsk = name => askAny(name, { seat: a => a[0], validate: (a, v) => isInt(v) && a[1].spots.includes(v), fallback: (a, rnd) => pickFrom(a[1].spots, rnd) });
const spotAsk2 = (name, f) => askAny(name, { seat: a => a[0], validate: (a, v) => isInt(v) && a[1].spots.includes(v), fallback: (a, rnd) => f(a[0], a[1].spots, rnd) });
spotAsk2('pickVertex', (p, sp, r) => botVertex(p, sp, r)); spotAsk2('pickEdge', (p, sp, r) => botEdge(p, sp, r)); spotAsk2('pickHex', (p, sp, r) => botRobber(p, sp, r));
askAny('pickPlayer', { seat: a => a[0], validate: (a, v) => isInt(v) && a[1].opts.includes(v), fallback: (a, rnd) => bestBy(a[1].opts, q => total(P(q).res) + (vpPublic ? vpPublic(q) : 0), rnd) });
askAny('discard', { seat: a => a[0], validate: (a, v) => !discardErr(a[0], a[1].n, v), fallback: (a, rnd) => botDiscard(a[0], a[1].n) });
askAny('tradeReply', { seat: a => a[0], validate: (a, v) => v === 'no' || (v === 'yes' && !!a[1].offer && canPay(a[0], a[1].offer.get)), fallback: a => botTradeReply(a[0], a[1].offer) });
askAny('tradeWait', { seat: a => a[0], validate: (a, v) => v === 'cancel', fallback: () => null });
askAny('conquer', { seat: a => a[0], validate: (a, x) => { if (!x) return false; if (x.k === 'destroy') return true; const i = conquestInfo(a[0], a[1].v); return x.k === 'conquer' && i.ok && quotaOk(i, x.pay); }, fallback: a => { const i = conquestInfo(a[0], a[1].v); return i.ok ? { k: 'conquer', pay: autoQuota(i) } : { k: 'destroy' }; } });   // expansión «Conquista»
askAny('act', { seat: a => a[0], validate: (a, v) => !actCheck(a[0], v), fallback: (a, rnd) => botAct(a[0], a[1], rnd), force: () => ({ k: 'auto' }) });
const H = Forja.host.makeDefault(['turnStart', 'roll', 'produce', 'build', 'robber', 'steal', 'bank', 'trade', 'tradeEnd', 'devbuy', 'devplay', 'award', 'seven', 'victory', 'stat', 'sync', 'log', 'fx', 'ck', 'war']);

/* ---------- partida ---------- */
function log(msg, p) { return Forja.log.add(G, H, msg, p); }
function tokensValid(hexes) {
  return hexes.every((h, i) => !(h.num === 6 || h.num === 8) || TOPO.hexes[i].nbrs.every(j => !(hexes[j].num === 6 || hexes[j].num === 8)));
}
function newGame(opts) {
  opts = opts || {}; const pl = opts.players || [];
  G = { v: 2, seed: 0, rs: 0, uid: 0, logN: 0, tn: 0, log: [] };
  Forja.seedState(G, opts.seed);
  const n = pl.length; G.big = n >= 5; useTopo(G); const S = setupOf();
  const terr = RNG.shuffle([].concat(...Object.keys(S.TERR_COUNT).map(t => Array(S.TERR_COUNT[t]).fill(t))));
  let hexes, types;
  if (opts.beginner && !G.big) {
    const flat = [].concat(...DATA.beginner.rows); hexes = flat.map(([terrain, num]) => ({ terrain, num })); types = DATA.beginner.harbors.slice();
  } else {
    const toks = S.TOKENS.slice(); let guard = 0;
    do { RNG.shuffle(toks); let t = 0; hexes = terr.map(tr => ({ terrain: tr, num: tr === 'desierto' ? 0 : toks[t++] })); } while (!tokensValid(hexes) && ++guard < 5000);
    types = RNG.shuffle(S.HARBORS.slice());
  }
  const deck = RNG.shuffle([].concat(...Object.keys(S.DECK).map(t => Array(S.DECK[t]).fill(t))));
  const first = RNG.int(n);   // jugador inicial al azar (reglamento: el que saque más en los dados)
  const order = []; for (let i = 0; i < n; i++) order.push((first + i) % n); for (let i = n - 1; i >= 0; i--) order.push((first + i) % n);
  Object.assign(G, {
    n, openHands: !!opts.openHands, beginner: !!opts.beginner && !G.big, special: false, first,
    players: pl.map((p, i) => { const c = CHAR[p.ch] || DATA.characters[i % DATA.characters.length]; return { i, name: p.name || ('Jugador ' + (i + 1)), ch: c.id, color: c.color, res: emptyRes(), dev: [], knights: 0 }; }),
    hexes, harborTypes: types, robber: hexes.findIndex(h => h.terrain === 'desierto'),
    bank: RES.reduce((o, k) => (o[k] = bankSize(), o), {}), devDeck: deck, devUsed: 0, roads: {}, bld: {},
    phase: 'setup', sub: 'setup_settlement', cur: order[0], setupOrder: order, setupStep: 0, setupVertex: null,
    turn: 0, rolled: false, dice: null, devPlayed: false, discarding: [], offer: null,
    longest: { holder: null, len: 0 }, army: { holder: null, size: 0 }, roadLens: Array(n).fill(0), winner: null,
  });
  if (opts.ck) ckInit();   // expansión «Bárbaros y Caballeros» (rules_ck.js)
  else if (opts.war) warInit();   // expansión «Conquista» (rules_war.js); no se combina con la anterior
  log('¡Comienza la partida! ' + nm(first) + ' coloca primero; el orden de la fase inicial va y vuelve.');
  return G;
}
function loadGame(g) { G = g; useTopo(G); return G; }

/* ---------- Consultas ---------- */
function pieces(p) {
  let roads = 0, settle = 0, city = 0;
  for (const e in G.roads) if (G.roads[e] === p) roads++;
  for (const v in G.bld) { const b = G.bld[v]; if (b.p === p) { if (b.t === 's') settle++; else city++; } }
  return { roads, settle, city };
}
function vertexFree(v) { return !G.bld[v] && !(G.kn && G.kn[v]) && TOPO.verts[v].nbrs.every(nb => !G.bld[nb]); }
function canSettle(p, v, setup) { return vertexFree(v) && (setup ? true : TOPO.verts[v].edges.some(e => G.roads[e] === p)); }
function connects(p, v, exceptEdge) {
  const b = G.bld[v]; if (b) return b.p === p;
  return TOPO.verts[v].edges.some(e => e !== exceptEdge && G.roads[e] === p);
}
function canRoad(p, e, setupV) {
  if (G.roads[e] !== undefined) return false;
  const E = TOPO.edges[e];
  if (setupV != null) return E.a === setupV || E.b === setupV;
  return connects(p, E.a, e) || connects(p, E.b, e);
}
const legalSettleVerts = (p, setup) => TOPO.verts.filter(v => canSettle(p, v.id, setup)).map(v => v.id);
const legalRoadEdges = (p, setupV) => TOPO.edges.filter(e => canRoad(p, e.id, setupV)).map(e => e.id);
const legalCityVerts = p => Object.keys(G.bld).filter(v => G.bld[v].p === p && G.bld[v].t === 's' && !G.bld[v].ruin).map(Number);
const canAfford = (p, cost) => RES.every(k => P(p).res[k] >= (cost[k] || 0));
const canPay = (p, give) => RES.every(k => (give[k] || 0) <= P(p).res[k]);
function pay(p, cost) { RES.forEach(k => { const c = cost[k] || 0; P(p).res[k] -= c; G.bank[k] += c; }); }
function ratioFor(p, res) {
  let r = 4;
  for (const v in G.bld) {
    if (G.bld[v].p !== p || G.bld[v].ruin) continue;
    (TOPO.vharbor[v] || []).forEach(hi => { const t = G.harborTypes[hi]; if (t === 'any') r = Math.min(r, 3); else if (t === res) r = Math.min(r, 2); });
  }
  return r;
}
function vpPublic(p) { const pc = pieces(p); return pc.settle + 2 * pc.city + (G.longest.holder === p ? 2 : 0) + (G.army.holder === p ? 2 : 0) + ckVP(p) + warVP(p) - ruinVP(p); }
const vpHidden = p => P(p).dev.filter(d => d.type === 'vp').length;
const vpTotal = p => vpPublic(p) + vpHidden(p);
/* desglose para el widget "Cómo ganar": solo incluye las cartas de PV si `own` es verdadero */
function vpBreakdown(p, own) {
  const pc = pieces(p); return { ck: !!G.ck, war: !!G.war, lord: warVP(p), ruins: ruinVP(p), metro: G.ck ? metroCount(p) : 0, defender: G.ck && G.ck.defender === p ? 1 : 0, bonus: G.ck ? (P(p).bonusVP || 0) : 0, settle: pc.settle, city: pc.city, road: G.longest.holder === p ? 2 : 0, army: G.army.holder === p ? 2 : 0, vp: own ? vpHidden(p) : null, total: vpPublic(p) + (own ? vpHidden(p) : 0), settleVP: pc.settle, cityVP: 2 * pc.city };
}

function longestRoadLen(p) {
  const mine = []; for (const e in G.roads) if (G.roads[e] === p) mine.push(+e);
  if (!mine.length) return 0;
  const used = new Set(); let best = 0;
  function dfs(v, len) {
    if (len > best) best = len;
    for (const e of TOPO.verts[v].edges) {
      if (G.roads[e] !== p || used.has(e)) continue;
      const E = TOPO.edges[e], o = E.a === v ? E.b : E.a;
      used.add(e);
      const b = G.bld[o];
      if ((b && b.p !== p) || (G.kn && G.kn[o] && G.kn[o].p !== p)) { if (len + 1 > best) best = len + 1; } else dfs(o, len + 1);
      used.delete(e);
    }
  }
  const vs = new Set(); mine.forEach(e => { vs.add(TOPO.edges[e].a); vs.add(TOPO.edges[e].b); });
  vs.forEach(v => dfs(v, 0));
  return best;
}
async function updateLongest() {
  const L = G.players.map((_, i) => longestRoadLen(i)); G.roadLens = L;
  const h = G.longest.holder, max = Math.max(...L); let nh;
  if (h !== null && L[h] >= 5 && L[h] >= max) nh = h;   // el titular conserva la carta si sigue empatado en lo más largo
  else if (max < 5) nh = null;
  else { const top = L.map((l, i) => l === max ? i : -1).filter(i => i >= 0); nh = top.length === 1 ? top[0] : null; }
  G.longest.len = nh !== null ? L[nh] : 0;
  if (nh !== h) {
    G.longest.holder = nh;
    if (nh !== null) { log(`${nm(nh)} obtiene la Gran Ruta Comercial (${L[nh]} tramos): +2 puntos de victoria.`, nh); await H.award({ kind: 'road', p: nh }); }
    else log('La Gran Ruta Comercial queda sin dueño.');
  }
}
async function updateArmy() {
  if (G.war) return;   // en «Conquista» el premio es el Señor de la Guerra
  const p = G.cur, k = P(p).knights;
  if (k >= 3 && k > G.army.size && G.army.holder !== p) {
    G.army = { holder: p, size: k };
    log(`${nm(p)} obtiene el Gran Ejército (${k} caballeros): +2 puntos de victoria.`, p); await H.award({ kind: 'army', p });
  } else if (G.army.holder === p) G.army.size = k;
}
function checkWin() {
  if (G.winner !== null || G.phase !== 'main' || G.special) return;   // en la fase especial nadie gana
  if (vpTotal(G.cur) >= winVP()) { G.winner = G.cur; G.sub = 'over'; log(`¡${nm(G.cur)} gana la partida con ${vpTotal(G.cur)} puntos!`, G.cur); }
}
async function after() { await updateLongest(); checkWin(); }

/* ---------- Condiciones de las acciones (también las usa la interfaz para habilitar botones) ---------- */
function canBuild(kind, p) {
  const pc = pieces(p);
  if (kind === 'camino') {
    if (pc.roads >= LIM.roads) return 'Ya usaste tus 15 caminos.';
    if (!canAfford(p, COST.camino)) return 'Te faltan recursos.';
    if (!legalRoadEdges(p).length) return 'No hay lugar disponible.';
  } else if (kind === 'poblado') {
    if (pc.settle >= LIM.settle) return 'Ya usaste tus 5 poblados.';
    if (!canAfford(p, COST.poblado)) return 'Te faltan recursos.';
    if (!legalSettleVerts(p, false).length) return 'No hay lugar disponible (conecta con tus caminos).';
  } else if (kind === 'ciudad') {
    if (pc.city >= LIM.city) return 'Ya usaste tus 4 ciudades.';
    if (!canAfford(p, COST.ciudad)) return 'Te faltan recursos.';
    if (!legalCityVerts(p).length) return 'No tienes poblados para mejorar.';
  } else if (kind === 'carta') {
    if (!G.devDeck.length) return 'El mazo está vacío.';
    if (!canAfford(p, COST.carta)) return 'Te faltan recursos.';
  }
  return null;
}
function canPlayDev(type, p) {
  if (G.devPlayed) return 'Solo una carta de desarrollo por turno.';
  if (type === 'vp') return 'Los puntos de victoria no se juegan.';
  if (!P(p).dev.some(d => d.type === type && d.turn < G.turn)) return 'No tienes una carta jugable de este tipo.';
  if (type === 'road') { if (pieces(p).roads >= LIM.roads || !legalRoadEdges(p).length) return 'No puedes colocar caminos.'; }
  if (type === 'plenty' && RES.every(k => G.bank[k] === 0)) return 'El banco está vacío.';
  return null;
}
/* Lo que puede hacer `p` ahora: listas de casillas legales y motivos por los que un botón está apagado. Viaja en los argumentos de H.act. */
function canInfo(p) {
  const rolled = !!G.rolled, sp = !!G.special, c = { special: sp, rolled, roll: !rolled, end: rolled, road: [], settle: [], city: [], dev: false, play: {}, bank: false, trade: false, why: {}, ratio: {} };
  RES.forEach(k => { c.ratio[k] = ratioFor(p, k); });
  if (rolled) {
    const er = canBuild('camino', p), es = canBuild('poblado', p), ec = canBuild('ciudad', p), ed = canBuild('carta', p);
    if (!er) c.road = legalRoadEdges(p); else c.why.road = er;
    if (!es) c.settle = legalSettleVerts(p, false); else c.why.settle = es;
    if (!ec) c.city = legalCityVerts(p); else c.why.city = ec;
    if (!ed) c.dev = true; else c.why.dev = ed;
    c.bank = RES.some(g => P(p).res[g] >= c.ratio[g]) && RES.some(g => G.bank[g] > 0);
    if (G.ck) { c.ck = ckCan(p); c.bank = c.bank || COMS.some(k => comOf(p)[k] >= c.ck.comRatio); }
    c.trade = total(P(p).res) > 0 && G.n > 1;
    if (sp) { c.bank = c.trade = false; if (c.ck) { c.ck.prog = []; c.ck.kchase = []; } }   // fase especial: solo construir y comprar
  } else { c.why.road = c.why.settle = c.why.city = c.why.dev = 'Primero tira los dados.'; }
  if (G.war) c.war = warCan(p);
  ['knight', 'road', 'plenty', 'monopoly'].forEach(t => { const e = sp ? 'En la fase especial no se juegan cartas.' : canPlayDev(t, p); c.play[t] = !e; if (e) c.why['play_' + t] = e; });
  return c;
}
function bankErr(p, a) {
  if (!G.rolled) return 'Primero tira los dados.';
  if (!RES.includes(a.give) || !RES.includes(a.get) || a.give === a.get) return 'Intercambio inválido.';
  const r = ratioFor(p, a.give);
  if (P(p).res[a.give] < r) return `Necesitas ${r} de ${a.give}.`;
  if (G.bank[a.get] < 1) return 'El banco no tiene ese recurso.';
  return null;
}
const resObj = o => !!o && typeof o === 'object' && Object.keys(o).every(k => RES.includes(k) && isInt(o[k]) && o[k] >= 0 && o[k] <= 99);
function offerErr(p, a) {
  if (!G.rolled) return 'Solo puedes comerciar después de tirar.';
  if (!resObj(a.give) || !resObj(a.get)) return 'Oferta inválida.';
  if (total(a.give) <= 0 || total(a.get) <= 0) return 'No se permite regalar cartas: pide algo a cambio.';
  if (RES.some(k => (a.give[k] || 0) > 0 && (a.get[k] || 0) > 0)) return 'No puedes dar y pedir el mismo recurso.';
  if (!canPay(p, a.give)) return 'No tienes esas cartas.';
  if (a.to !== 'any' && !(isInt(a.to) && a.to >= 0 && a.to < G.n && a.to !== p)) return 'Destinatario inválido.';
  return null;
}
function plentyErr(a) {
  if (!RES.includes(a.a) || (a.b != null && !RES.includes(a.b)) || (a.b == null && total(G.bank) !== 1)) return 'Recursos inválidos.';
  const need = emptyRes(); need[a.a]++; if (a.b != null) need[a.b]++;
  if (RES.some(k => need[k] > G.bank[k])) return 'El banco no tiene esos recursos.';
  return null;
}
const SPECIAL_KINDS = ['auto', 'end', 'road', 'settle', 'city', 'dev', 'kbuild', 'kact', 'kpromo', 'imp', 'wbuy', 'wheal', 'rebuild'];
/* devuelve texto de error o null; `a` viene de la interfaz o de un cliente de red: se valida todo */
function actCheck(p, a) {
  if (!a || typeof a !== 'object' || typeof a.k !== 'string') return 'Acción inválida.';
  if (G.winner !== null || G.phase !== 'main' || p !== G.cur) return 'No es tu turno.';
  if (G.special && !SPECIAL_KINDS.includes(a.k)) return 'En la fase especial solo puedes construir, comprar o pasar.';
  const ce = G.ck ? ckActCheck(p, a) : G.war ? warActCheck(p, a) : undefined; if (ce !== undefined) return ce;
  const can = canInfo(p);
  switch (a.k) {
    case 'auto': return null;
    case 'roll': return can.roll ? null : 'Ya tiraste los dados.';
    case 'end': return can.end ? null : 'Primero tira los dados.';
    case 'road': return isInt(a.e) && can.road.includes(a.e) ? null : (can.why.road || 'Camino inválido.');
    case 'settle': return isInt(a.v) && can.settle.includes(a.v) ? null : (can.why.settle || 'Posición inválida.');
    case 'city': return isInt(a.v) && can.city.includes(a.v) ? null : (can.why.city || 'Debes mejorar un poblado propio.');
    case 'dev': return can.dev ? null : (can.why.dev || 'No puedes comprar.');
    case 'knight': case 'roadb': return can.play[a.k === 'roadb' ? 'road' : 'knight'] ? null : (can.why['play_' + (a.k === 'roadb' ? 'road' : 'knight')] || 'No puedes jugarla.');
    case 'plenty': return !can.play.plenty ? (can.why.play_plenty || 'No puedes jugarla.') : plentyErr(a);
    case 'monopoly': return !can.play.monopoly ? (can.why.play_monopoly || 'No puedes jugarla.') : (RES.includes(a.r) ? null : 'Recurso inválido.');
    case 'bank': return G.ck ? bankErrCk(p, a) : bankErr(p, a);
    case 'trade': return offerErr(p, a);
  }
  return 'Acción desconocida.';
}
function discardErr(p, n, cards) {
  if (!P(p) || !resObj(cards)) return 'Cartas inválidas.';
  let s = 0; for (const k of RES) { const c = cards[k] || 0; if (c > P(p).res[k]) return 'Cartas inválidas.'; s += c; }
  return s === n ? null : `Debes descartar exactamente ${n} cartas.`;
}
function randomDiscard(p, n, rnd) {
  const pool = []; RES.forEach(k => { for (let i = 0; i < P(p).res[k]; i++) pool.push(k); });
  const out = emptyRes(); for (let i = 0; i < n && pool.length; i++) { const j = Math.floor((rnd || Forja.host.rnd)() * pool.length); out[pool[j]]++; pool.splice(j, 1); }
  return out;
}

/* ---------- Bot aleatorio (línea base para medir al bot heurístico en las pruebas) ---------- */
function botActRandom(me, o, rnd) {
  const R = rnd || Forja.host.rnd, ri = n => Math.floor(R() * n), pick = a => a[ri(a.length)];
  const can = (o && o.can) || canInfo(me);
  if (can.roll) return { k: 'roll' };
  const opts = [];
  if (can.city.length) opts.push([{ k: 'city', v: pick(can.city) }, 10]);
  if (can.settle.length) opts.push([{ k: 'settle', v: pick(can.settle) }, 10]);
  if (can.dev) opts.push([{ k: 'dev' }, 5]);
  if (can.road.length) opts.push([{ k: 'road', e: pick(can.road) }, 5]);
  if (can.play.knight) opts.push([{ k: 'knight' }, 3]);
  if (can.play.road) opts.push([{ k: 'roadb' }, 3]);
  if (can.play.plenty) { const av = RES.filter(k => G.bank[k] > 0), a = pick(av), left = total(G.bank); const b = left === 1 ? null : pick(RES.filter(k => G.bank[k] - (k === a ? 1 : 0) > 0)); opts.push([{ k: 'plenty', a, b }, 3]); }
  if (can.play.monopoly) opts.push([{ k: 'monopoly', r: pick(RES) }, 3]);
  const bt = []; RES.forEach(x => { if (P(me).res[x] >= can.ratio[x]) RES.forEach(y => { if (y !== x && G.bank[y] > 0) bt.push([x, y]); }); }); if (bt.length) { const [give, get] = pick(bt); opts.push([{ k: 'bank', give, get }, 3]); }
  const mine = RES.filter(k => P(me).res[k] > 0);
  if (can.trade && mine.length && !G.offer) {
    const give = emptyRes(), get = emptyRes(), gk = pick(mine); give[gk] = 1 + ri(Math.min(2, P(me).res[gk])); get[pick(RES.filter(k => k !== gk))] = 1 + ri(2);
    const others = G.players.map((_, i) => i).filter(i => i !== me); opts.push([{ k: 'trade', give, get, to: R() < .5 ? 'any' : pick(others) }, 4]);
  }
  opts.push([{ k: 'end' }, 4 + (opts.length ? 0 : 30)]);
  let r = R() * opts.reduce((s, x) => s + x[1], 0); for (const x of opts) { if ((r -= x[1]) < 0) return x[0]; } return { k: 'end' };
}

/* ---------- Bot heurístico (simulaciones, "Decidir por él" y jugadores 🤖): reglas sencillas, sin búsqueda ---------- */
const pipsOf = n => n ? 6 - Math.abs(7 - n) : 0;
function vertexScore(p, v) {   // producción esperada (puntos de probabilidad) + variedad de recursos + puerto
  const have = new Set(); for (const w in G.bld) if (G.bld[w].p === p) TOPO.verts[w].hexes.forEach(h => have.add(TERR_RES[G.hexes[h].terrain]));
  let sc = 0; const seen = new Set();
  TOPO.verts[v].hexes.forEach(h => { const r = TERR_RES[G.hexes[h].terrain]; if (!r) return; sc += pipsOf(G.hexes[h].num) * (h === G.robber ? .3 : 1); if (!have.has(r) && !seen.has(r)) sc += 1.5; seen.add(r); });
  if ((TOPO.vharbor[v] || []).length) sc += 1;
  return sc;
}
const bestBy = (arr, f, rnd) => { let b = null, bs = -1e9; arr.forEach(x => { const s = f(x) + (rnd || Forja.host.rnd)() * .5; if (s > bs) { bs = s; b = x; } }); return b; };
function botVertex(p, spots, rnd) { return bestBy(spots, v => vertexScore(p, v), rnd); }
function botEdge(p, spots, rnd) {   // el camino que apunta al mejor vértice libre
  const mine = v => G.bld[v] && G.bld[v].p === p || TOPO.verts[v].edges.some(e => G.roads[e] === p);
  return bestBy(spots, e => { const E = TOPO.edges[e]; return [E.a, E.b].filter(v => !mine(v) || !G.bld[v]).reduce((m, v) => Math.max(m, vertexFree(v) ? vertexScore(p, v) : 0), 0); }, rnd);
}
function botRobber(p, spots, rnd) {   // el hexágono que más daña a los rivales (y a mí lo menos posible)
  return bestBy(spots, h => TOPO.hexes[h].verts.reduce((s, v) => { const b = G.bld[v]; return b ? s + (b.p === p ? -2 : 1) * pipsOf(G.hexes[h].num) * (b.t === 'c' ? 2 : 1) : s; }, 0), rnd);
}
function botDiscard(p, n) { const r = Object.assign({}, P(p).res), out = emptyRes(); for (let i = 0; i < n; i++) { const k = RES.reduce((a, b) => r[b] > r[a] ? b : a, RES[0]); if (r[k] <= 0) break; r[k]--; out[k]++; } return out; }
function botGoal(me) {   // objetivo más cercano (ciudad o poblado): qué le falta y qué le sobra
  const res = P(me).res, goals = [COST.ciudad, COST.poblado].map(c => ({ c, miss: RES.filter(k => res[k] < (c[k] || 0)) })).sort((a, b) => a.miss.length - b.miss.length);
  const g = goals[0], need = {}; RES.forEach(k => { need[k] = g.c[k] || 0; });
  return { miss: g.miss, need, spare: k => res[k] - need[k] };
}
function botTradeReply(me, offer) {   // acepta si recibe algo que necesita, no regala lo que necesita, no sale perdiendo y el que ofrece no va ganando
  if (!offer || !canPay(me, offer.get) || vpPublic(offer.from) >= 8) return 'no';
  const g = botGoal(me), res = P(me).res; let inN = 0, outN = 0;
  for (const k of RES) { inN += offer.give[k] || 0; outN += offer.get[k] || 0; if ((offer.get[k] || 0) > 0 && res[k] - offer.get[k] < g.need[k]) return 'no'; }
  return inN >= outN && RES.some(k => (offer.give[k] || 0) > 0 && g.miss.includes(k)) ? 'yes' : 'no';
}
function botAct(me, o, rnd) {
  const R = rnd || Forja.host.rnd, can = (o && o.can) || canInfo(me), res = P(me).res;
  if (can.roll) return { k: 'roll' };
  const has = c => RES.every(k => res[k] >= (c[k] || 0));
  if (can.play.knight && TOPO.hexes[G.robber].verts.some(v => G.bld[v] && G.bld[v].p === me)) return { k: 'knight' };   // el ladrón me bloquea
  if (can.city.length) return { k: 'city', v: bestBy(can.city, v => vertexScore(me, v), R) };
  if (can.settle.length) return { k: 'settle', v: botVertex(me, can.settle, R) };
  if (G.war) { const x = warBotAct(me, can, R); if (x) return x; }
  if (can.dev) return { k: 'dev' };
  if (G.ck) { const x = ckBotAct(me, can, R); if (x) return x; }
  const bld = Object.values(G.bld).filter(b => b.p === me), roads = Object.values(G.roads).filter(x => x === me).length;
  if (can.road.length && !can.settle.length && roads < 11 && bld.length < 8 && res.madera + res.ladrillo >= 2 && total(res) > 4) return { k: 'road', e: botEdge(me, can.road, R) };
  if (can.play.knight && (G.army.holder === me || P(me).knights >= 1)) return { k: 'knight' };
  if (can.play.plenty) { const need = RES.filter(k => G.bank[k] > 0).sort((a, b) => res[a] - res[b]); return { k: 'plenty', a: need[0], b: need.find((k, i) => i > 0 && G.bank[k] > 0) || need[0] }; }
  if (can.play.monopoly) return { k: 'monopoly', r: RES.slice().sort((a, b) => res[a] - res[b])[0] };
  // comercio con jugadores: pido 1 de lo que me falta (si estoy cerca) a cambio de 1 de lo que me sobra, una vez por turno
  if (can.trade && !G.offer && G.tradedBy !== G.turn + ':' + me) {
    const g = botGoal(me), give = RES.filter(k => g.spare(k) >= 1).sort((a, b) => g.spare(b) - g.spare(a))[0];
    if (g.miss.length === 1 && give && !g.miss.includes(give)) { const gv = emptyRes(), gt = emptyRes(); gv[give] = 1; gt[g.miss[0]] = 1; return { k: 'trade', give: gv, get: gt, to: 'any' }; }
  }
  // banco: cambiar lo que me sobra por lo que me falta para ciudad/poblado
  const goals = [COST.ciudad, COST.poblado].map(c => ({ c, miss: RES.filter(k => res[k] < (c[k] || 0)) })).filter(g => g.miss.length).sort((a, b) => a.miss.length - b.miss.length);
  if (goals.length && can.bank) {
    const g = goals[0], want = g.miss[0];
    const give = RES.filter(k => k !== want && res[k] - (g.c[k] || 0) >= can.ratio[k]).sort((a, b) => res[b] - res[a])[0];
    if (give && G.bank[want] > 0) return { k: 'bank', give, get: want };
  }
  return { k: 'end' };
}

/* ---------- Acciones (asíncronas: esperan las animaciones del anfitrión) ---------- */
async function produce(n) {
  const owed = G.players.map(emptyRes), per = [], comOwed = G.players.map(emptyCom);
  G.hexes.forEach((h, i) => {
    if (h.num !== n || i === G.robber) return;
    const r = TERR_RES[h.terrain];
    const com = G.ck && CKD.TERR_COM[h.terrain];
    TOPO.hexes[i].verts.forEach(v => { const b = G.bld[v]; if (b && !b.ruin) { const c = b.t === 'c' && !com ? 2 : 1; owed[b.p][r] += c; per.push({ hex: i, p: b.p, res: r, n: c }); if (com && b.t === 'c') comOwed[b.p][com]++; } });
  });
  const hexes = [...new Set(per.map(f => f.hex))];
  const granted = G.players.map(emptyRes), flows = [];
  RES.forEach(r => {
    const sum = owed.reduce((s, o) => s + o[r], 0); if (!sum) return;
    if (G.bank[r] >= sum) owed.forEach((o, p) => { granted[p][r] = o[r]; });
    else {
      const claim = owed.map((o, p) => o[r] > 0 ? p : -1).filter(p => p >= 0);
      if (claim.length === 1) granted[claim[0]][r] = G.bank[r];   // solo un jugador con derecho: recibe lo que quede
      else log(`El banco no tiene suficiente ${r}: nadie lo recibe.`);
    }
  });
  const left = granted.map(g => ({ ...g }));
  per.forEach(f => { const c = Math.min(f.n, left[f.p][f.res]); if (c > 0) { left[f.p][f.res] -= c; flows.push({ ...f, n: c }); } });
  let any = false;
  granted.forEach((g, p) => { if (total(g) > 0) { any = true; RES.forEach(r => { P(p).res[r] += g[r]; G.bank[r] -= g[r]; }); log(`${nm(p)} recibe ${resTxt(g)}.`, p); } });
  if (G.ck) G.players.forEach((q, p) => COMS.forEach(k => { const m = Math.min(comOwed[p][k], G.ck.bank[k]); if (m > 0) { any = true; q.com[k] += m; G.ck.bank[k] -= m; log(`${nm(p)} recibe ${m} de ${CKD.COM_LABEL[k].toLowerCase()}.`, p); } }));
  if (!any) log('Nadie recibe recursos.');
  await H.produce({ hexes, flows });
}
async function doDiscards(p) {
  const q = []; for (let i = 0; i < G.n; i++) { const s = (p + i) % G.n, t = total(P(s).res); if (t > 7) q.push({ p: s, n: Math.floor(t / 2) }); }
  if (!q.length) return;
  G.sub = 'discard'; G.discarding = q.map(x => x.p); log('¡Siete! Quien tenga más de 7 cartas descarta la mitad.'); await H.sync();
  // descartes simultáneos: cada jugador decide en su propio dispositivo; el servidor espera a todos
  await Promise.all(q.map(async x => {
    let c = await H.discard(x.p, { n: x.n }); if (discardErr(x.p, x.n, c)) c = randomDiscard(x.p, x.n);
    RES.forEach(k => { const m = c[k] || 0; P(x.p).res[k] -= m; G.bank[k] += m; });
    G.discarding = G.discarding.filter(s => s !== x.p); log(`${nm(x.p)} descarta ${x.n} cartas.`, x.p); H.sync();
  }));
  G.discarding = [];
}
async function moveRobber(p) {
  G.sub = 'robber'; await H.sync();
  const spots = TOPO.hexes.map((_, i) => i).filter(i => i !== G.robber);
  let h = await H.pickHex(p, { spots, why: 'robber' }); if (!spots.includes(h)) h = pickFrom(spots);
  const from = G.robber; G.robber = h;
  log(`${nm(p)} mueve el ladrón a ${TERR_LABEL[G.hexes[h].terrain]}${G.hexes[h].num ? ' (' + G.hexes[h].num + ')' : ''}.`, p);
  await H.robber({ from, to: h });
  const c = [...new Set(TOPO.hexes[h].verts.map(v => G.bld[v]).filter(b => b && b.p !== p && !b.ruin).map(b => b.p))].filter(q => total(P(q).res) > 0);
  let victim = null;
  if (c.length === 1) victim = c[0];
  else if (c.length > 1) { G.sub = 'steal'; await H.sync(); victim = await H.pickPlayer(p, { opts: c, why: 'steal' }); if (!c.includes(victim)) victim = pickFrom(c); }
  if (victim !== null) {
    const pool = []; RES.forEach(k => { for (let i = 0; i < P(victim).res[k]; i++) pool.push(k); });
    const k = RNG.pick(pool); P(victim).res[k]--; P(p).res[k]++;
    log(`${nm(p)} le roba una carta a ${nm(victim)}.`, p); await H.steal({ from: victim, to: p });
  }
  G.sub = 'main';
}
async function doRoll(p) {
  const d1 = RNG.die(6), d2 = RNG.die(6), n = d1 + d2, d3 = G.ck ? RNG.die(6) : 0; G.dice = [d1, d2]; G.rolled = true; G.sub = 'main';
  (G.rolls || (G.rolls = {}))[n] = (G.rolls[n] || 0) + 1;   // historial para las estadísticas de tiradas
  const ev = G.ck ? CKD.EVENT[d3 - 1] : null; if (G.ck) G.ck.ev = ev;
  log(`${nm(p)} sacó ${n} (${d1} + ${d2})${ev ? ' · evento: ' + (ev === 'ship' ? 'barco bárbaro' : CKD.TRACKS[ev].n) : ''}.`, p);
  await H.roll(d1, d2, p, d3);
  if (G.ck) await ckEvent(p, ev, d1);
  if (n === 7) { await H.seven(); await doDiscards(p); if (!G.ck || G.ck.attacks > 0) await moveRobber(p); else log('Los bárbaros aún no han atacado: el ladrón no se mueve.'); } else await produce(n);
  if (G.ck) await ckProgressDraw(ev, d1);
  if (G.war) await warRoll();
  G.sub = 'main';
}
const takeDev = (p, type) => { G.devUsed++; const d = P(p).dev, i = d.findIndex(c => c.type === type && c.turn < G.turn); d.splice(i, 1); G.devPlayed = true; };
async function runTrade(p, a) {
  const give = Object.assign(emptyRes(), a.give), get = Object.assign(emptyRes(), a.get);
  const offer = { id: ++G.uid, from: p, give, get, to: a.to, resp: {} };
  G.tradedBy = G.turn + ':' + p;   // marca de "ya ofreció este turno" (la lee el bot; vive en G para que las instantáneas de red la vean)
  const targets = G.players.map((_, i) => i).filter(i => i !== p && (a.to === 'any' || a.to === i));
  const eligible = []; targets.forEach(t => { if (canPay(t, get)) { eligible.push(t); offer.resp[t] = 'wait'; } else offer.resp[t] = 'no'; });
  G.offer = offer; log(`${nm(p)} ofrece ${resTxt(give)} a cambio de ${resTxt(get)}${a.to === 'any' ? '' : ' a ' + nm(a.to)}.`, p); await H.sync();
  let res = { ok: false };
  if (eligible.length) {
    const asks = []; let done = false;
    res = await new Promise(resolve => {
      const finish = r => { if (done) return; done = true; asks.forEach(x => { try { if (x && x.cancel) x.cancel(); } catch (e) { } }); resolve(r); };
      let waiting = eligible.length;
      eligible.forEach(t => {
        const pr = H.tradeReply(t, { offer: { id: offer.id, from: p, give, get, to: a.to } }); asks.push(pr);
        Promise.resolve(pr).then(v => {
          if (done) return;
          if (v === 'yes' && canPay(t, get) && canPay(p, give)) finish({ ok: true, to: t });
          else { offer.resp[t] = 'no'; H.sync(); if (--waiting <= 0) finish({ ok: false }); }
        }, () => { if (done) return; offer.resp[t] = 'no'; if (--waiting <= 0) finish({ ok: false }); });
      });
      const w = H.tradeWait(p, { offer: { id: offer.id, from: p, give, get, to: a.to } }); asks.push(w);
      Promise.resolve(w).then(v => { if (v === 'cancel') finish({ ok: false, cancelled: true }); }, () => { });
    });
  }
  G.offer = null;
  if (res.ok) {
    RES.forEach(k => { P(p).res[k] += get[k] - give[k]; P(res.to).res[k] += give[k] - get[k]; });
    log(`${nm(p)} y ${nm(res.to)} intercambian: ${resTxt(give)} por ${resTxt(get)}.`, p);
    await H.trade({ from: p, to: res.to, give, get });
  } else log(res.cancelled ? `${nm(p)} retira su oferta.` : 'Nadie aceptó la oferta.', p);
  await H.tradeEnd({ ok: !!res.ok, from: p, to: res.ok ? res.to : null, cancelled: !!res.cancelled });
}
/* ejecuta una acción ya validada */
async function doAct(p, a) {
  if (G.ck && CK_KINDS.includes(a.k)) { await ckAct(p, a); await after(); return; }
  if (G.war && WAR_KINDS.includes(a.k)) { await warAct(p, a); await after(); return; }
  switch (a.k) {
    case 'roll': await doRoll(p); break;
    case 'road': pay(p, COST.camino); G.roads[a.e] = p; log(`${nm(p)} construye un camino.`, p); await H.build({ kind: 'r', e: a.e, p }); break;
    case 'settle': pay(p, COST.poblado); G.bld[a.v] = { p, t: 's' }; log(`${nm(p)} construye un poblado.`, p); await H.build({ kind: 's', v: a.v, p }); break;
    case 'city': pay(p, COST.ciudad); G.bld[a.v].t = 'c'; log(`${nm(p)} mejora un poblado a ciudad.`, p); await H.build({ kind: 'c', v: a.v, p }); break;
    case 'dev': pay(p, COST.carta); P(p).dev.push({ type: G.devDeck.pop(), turn: G.turn }); log(`${nm(p)} compra una carta de desarrollo.`, p); await H.devbuy({ p }); break;
    case 'knight': takeDev(p, 'knight'); P(p).knights++; log(`${nm(p)} juega un Caballero.`, p); await H.devplay({ p, type: 'knight' }); await updateArmy(); await moveRobber(p); break;
    case 'roadb': {
      takeDev(p, 'road'); log(`${nm(p)} juega Construcción de carreteras.`, p); await H.devplay({ p, type: 'road' });
      for (let k = 0; k < 2; k++) {
        if (pieces(p).roads >= LIM.roads) break; const spots = legalRoadEdges(p); if (!spots.length) break;
        G.sub = 'roadbuilding'; G.freeRoads = 2 - k; await H.sync();
        let e = await H.pickEdge(p, { spots, why: 'free', n: 2 - k }); if (!spots.includes(e)) e = pickFrom(spots);
        G.roads[e] = p; log(`${nm(p)} coloca un camino gratis.`, p); await H.build({ kind: 'r', e, p }); await after();
      }
      G.freeRoads = 0; G.sub = 'main'; break;
    }
    case 'plenty': {
      takeDev(p, 'plenty'); const need = emptyRes(); need[a.a]++; if (a.b != null) need[a.b]++;
      RES.forEach(k => { G.bank[k] -= need[k]; P(p).res[k] += need[k]; });
      log(`${nm(p)} juega Año de abundancia y toma ${resTxt(need)}.`, p); await H.devplay({ p, type: 'plenty' }); await H.produce({ hexes: [], flows: [], direct: [{ p, res: a.a }].concat(a.b != null ? [{ p, res: a.b }] : []) }); break;
    }
    case 'monopoly': {
      takeDev(p, 'monopoly'); let got = 0; const moved = [];
      G.players.forEach((q, i) => { if (i !== p && q.res[a.r]) { got += q.res[a.r]; moved.push({ from: i, n: q.res[a.r] }); P(p).res[a.r] += q.res[a.r]; q.res[a.r] = 0; } });
      log(`${nm(p)} juega Monopolio de ${a.r} y recibe ${got}.`, p); await H.devplay({ p, type: 'monopoly' });
      for (const m of moved) await H.steal({ from: m.from, to: p, res: a.r, n: m.n }); break;
    }
    case 'bank': {
      const r = G.ck ? bankMoveCk(p, a) : (() => { const r0 = ratioFor(p, a.give); P(p).res[a.give] -= r0; G.bank[a.give] += r0; G.bank[a.get]--; P(p).res[a.get]++; return r0; })();
      log(`${nm(p)} cambia ${r} ${a.give} por 1 ${a.get} con el banco.`, p); await H.bank({ p, give: a.give, get: a.get, n: r }); break;
    }
    case 'trade': await runTrade(p, a); break;
  }
  await after();
}

/* ---------- Fase inicial (un jugador por llamada a playTurn) ---------- */
async function setupStep() {
  const step = G.setupStep, p = G.setupOrder[step]; G.cur = p; G.sub = 'setup_settlement';
  await H.turnStart(p, { setup: true });
  if (G.setupVertex == null) {
    const spots = legalSettleVerts(p, true); await H.sync();
    let v = await H.pickVertex(p, { spots, why: 'setup' }); if (!spots.includes(v)) v = pickFrom(spots);
    G.bld[v] = { p, t: 's' }; G.setupVertex = v; G.sub = 'setup_road';
    await H.build({ kind: 's', v, p });
    if (step >= G.n) {   // segundo poblado: 1 recurso por hexágono productor adyacente
      const got = emptyRes(), flows = [];
      TOPO.verts[v].hexes.forEach(h => { const r = TERR_RES[G.hexes[h].terrain]; if (r && G.bank[r] > 0) { G.bank[r]--; P(p).res[r]++; got[r]++; flows.push({ hex: h, p, res: r, n: 1 }); } });
      log(`${nm(p)} coloca su segundo poblado y recibe ${resTxt(got) || 'nada'}.`, p); await H.produce({ hexes: [], flows });
    } else log(`${nm(p)} coloca su primer poblado.`, p);
  }
  G.sub = 'setup_road'; await H.sync();
  const edges = legalRoadEdges(p, G.setupVertex);
  let e = await H.pickEdge(p, { spots: edges, why: 'setup' }); if (!edges.includes(e)) e = pickFrom(edges);
  G.roads[e] = p; await H.build({ kind: 'r', e, p });
  G.setupStep++; G.setupVertex = null;
  if (G.setupStep >= G.setupOrder.length) {
    G.phase = 'main'; G.cur = G.first; G.turn = 0; G.sub = 'roll'; G.rolled = false; G.devPlayed = false;
    log('Termina la fase inicial. ¡Empieza el juego!');
  }
  await updateLongest(); await H.sync();
}

/* ---------- Fase especial de construcción (5-6 jugadores): tras cada turno los demás, en orden, pueden construir o comprar ---------- */
const canSpecial = c => c.road.length || c.settle.length || c.city.length || c.dev || (c.war && canWarSpecial(c.war)) || (c.ck && (c.ck.kbuild.length || c.ck.kact.length || c.ck.kpromo.length || Object.values(c.ck.imp).some(i => i.ok)));
async function specialPhase(p) {
  G.special = true; G.rolled = true;
  for (let k = 1; k < G.n; k++) {
    const q = (p + k) % G.n; G.cur = q; G.sub = 'special';
    if (!canSpecial(canInfo(q))) continue;   // sin nada que hacer: no se le interrumpe
    await H.turnStart(q, { special: true });
    for (let n = 0; n < 40 && canSpecial(canInfo(q)); n++) {
      G.sub = 'special'; await H.sync();
      const a = await H.act(q, { can: canInfo(q) });
      if (actCheck(q, a)) continue;
      if (a.k === 'end' || a.k === 'auto') break;
      await doAct(q, a);
    }
  }
  G.special = false; G.cur = p;
}

/* ---------- Turno ---------- */
async function playTurn() {
  if (G.winner !== null) return;
  G.tn++;
  if (G.phase === 'setup') return setupStep();
  const p = G.cur; G.turn++; G.rolled = false; G.devPlayed = false; G.dice = null; G.sub = 'roll'; G.offer = null;
  if (G.war) warTurnStart(p);
  await H.turnStart(p, {});
  checkWin();   // puede haber llegado a la meta fuera de su turno
  let bad = 0;
  while (G.winner === null) {
    G.sub = G.rolled ? 'main' : 'roll'; await H.sync();
    const a = await H.act(p, { can: canInfo(p) });
    const err = actCheck(p, a);
    if (err) { if (++bad > 50) break; continue; }
    if (a.k === 'end') break;
    if (a.k === 'auto') { if (!G.rolled) { await doRoll(p); await after(); } if (G.winner === null) break; }
    else await doAct(p, a);
    if (G.winner !== null) break;
  }
  if (G.winner === null && G.big) await specialPhase(p);
  if (G.winner !== null) { await H.sync(); await H.victory(G.winner); return; }
  G.cur = (G.cur + 1) % G.n; G.sub = 'roll'; G.rolled = false; G.dice = null;
}

/* ---------- Invariantes (pruebas y servidor) ---------- */
const bankConserved = () => RES.every(k => G.bank[k] + G.players.reduce((s, q) => s + q.res[k], 0) === bankSize());
function checkInvariants() {
  const errs = [];
  if (!bankConserved()) errs.push('Banco+manos != ' + bankSize() + ' en algún recurso');
  RES.forEach(k => { if (G.bank[k] < 0) errs.push('banco negativo ' + k); G.players.forEach(p => { if (p.res[k] < 0) errs.push('mano negativa'); }); });
  G.players.forEach((p, i) => {
    const pc = pieces(i); if (pc.roads > LIM.roads || pc.settle > LIM.settle || pc.city > LIM.city) errs.push('límite de piezas excedido ' + JSON.stringify(pc));
    const vp = pc.settle + 2 * pc.city + (G.longest.holder === i ? 2 : 0) + (G.army.holder === i ? 2 : 0) + ckVP(i) + warVP(i) - ruinVP(i) + vpHidden(i);
    if (vp !== vpTotal(i)) errs.push('VP inconsistente');
  });
  for (const v in G.bld) TOPO.verts[v].nbrs.forEach(nb => { if (G.bld[nb]) errs.push('regla de distancia violada'); });
  const kn = G.players.map(p => p.knights), mk = Math.max(...kn);
  if (G.war) warInvariants(errs);
  else if (G.army.holder !== null) { if (kn[G.army.holder] < 3 || kn[G.army.holder] < mk) errs.push('Gran Ejército mal asignado'); }
  else if (mk >= 3) errs.push('Gran Ejército sin dueño con >=3 caballeros');
  const L = G.players.map((_, i) => longestRoadLen(i)), ml = Math.max(...L);
  if (G.longest.holder !== null && (L[G.longest.holder] < 5 || L[G.longest.holder] < ml)) errs.push('Gran Ruta Comercial mal asignada');
  if (G.longest.holder === null && L.filter(x => x === ml).length === 1 && ml >= 5) errs.push('Gran Ruta sin dueño con líder único');
  if (G.devDeck.length + G.players.reduce((s, p) => s + p.dev.length, 0) + G.devUsed !== Object.values(setupOf().DECK).reduce((a, b) => a + b, 0)) errs.push('mazo de desarrollo no se conserva');
  if (G.phase === 'main' && G.hexes[G.robber].terrain === undefined) errs.push('ladrón fuera del tablero');
  if (G.ck) {
    COMS.forEach(k => { if (G.ck.bank[k] + G.players.reduce((s, q) => s + q.com[k], 0) !== comBank()) errs.push('mercancías no se conservan: ' + k); });
    G.players.forEach((q, i) => { [1, 2, 3].forEach(l => { if (knightCount(i, l) > CKD.KNIGHTS_PER_LVL) errs.push('demasiados caballeros nivel ' + l); }); TRACKS.forEach(t => { if (q.imp[t] < 0 || q.imp[t] > CKD.MAX_LVL) errs.push('mejora fuera de rango'); }); if (q.prog.length > CKD.HAND_PROG) errs.push('demasiadas cartas de progreso'); });
    for (const v in G.kn) if (G.bld[v]) errs.push('caballero sobre un edificio');
    TRACKS.forEach(t => { const m = G.ck.metro[t]; if (m && !(G.bld[m.v] && G.bld[m.v].m === t && G.bld[m.v].p === m.p && G.bld[m.v].t === 'c')) errs.push('metrópolis mal registrada ' + t); });
  }
  return errs;
}

/* ---------- Vista por asiento (privacidad): manos y cartas de desarrollo ajenas solo como números ---------- */
function hidePlayer(p) { const r = emptyRes(); r._n = total(p.res); const o = Object.assign({}, p, { res: r, dev: p.dev.map(() => ({ type: '?', turn: -1 })) }); if (p.com) { o.com = emptyCom(); o.com._n = COMS.reduce((s, k) => s + p.com[k], 0); o.prog = p.prog.map(() => ({ id: '?', turn: -1 })); } return o; }
function snapshot(g, seat) {
  const o = Forja.privateView(g, seat, {});
  const open = g.openHands || g.winner !== null;
  o.players = g.players.map(p => (p.i === seat || open) ? p : hidePlayer(p));
  o.devDeck = g.devDeck.map(() => '?');
  if (o.ck) o.ck = Object.assign({}, o.ck, { deck: Object.fromEntries(Object.keys(o.ck.deck).map(t => [t, o.ck.deck[t].map(() => '?')])) });
  return o;
}

Forja.defineGame({
  id: 'colonos', name: 'Isla de Colonos', players: [3, 6], port: 5317,
  characters: DATA.characters.map(c => ({ id: c.id, name: c.name, title: c.title, color: c.color })),
  lobbyOptions: [
    { id: 'openHands', label: 'Manos abiertas', hint: 'Variante de la casa (no oficial): todos ven las cartas de todos.' },
    { id: 'ck', label: 'Expansión: Bárbaros y Caballeros', hint: 'Mercancías, mejoras de ciudad, caballeros que defienden la isla de los bárbaros y cartas de progreso. Se gana con 13 puntos.' },
    { id: 'war', label: 'Expansión: Conquista', hint: 'Saqueadores, guardias, ejércitos y murallas: roba, ataca y conquista poblados. Se gana con 10 puntos. No se combina con Bárbaros y Caballeros.' },
    { id: 'beginner', label: 'Tablero de principiantes', hint: 'Disposición fija del reglamento para la primera partida (solo 3 o 4 jugadores).' },
  ],
  newGame, loadGame, getG: () => G, playTurn, checkInvariants, H, DATA,
  botBaseline: { act: (a, r) => botActRandom(a[0], a[1], r), pickVertex: (a, r) => pickFrom(a[1].spots, r), pickEdge: (a, r) => pickFrom(a[1].spots, r), pickHex: (a, r) => pickFrom(a[1].spots, r), pickPlayer: (a, r) => pickFrom(a[1].opts, r), tradeReply: () => 'no', discard: (a, r) => randomDiscard(a[0], a[1].n, r) },   // bot aleatorio: línea base de tools/bots_bench.js
  /* utilidades para pruebas y clientes simulados (tests/net_pick.js) */
  COL: { botActRandom, t: { produce, doRoll, doAct, moveRobber, runTrade, doDiscards, after, updateLongest, updateArmy, checkWin, setupStep }, setG: loadGame, botAct, canInfo, actCheck, TOPO, vpBreakdown, vpTotal, vpPublic, longestRoadLen, pieces, legalRoadEdges, legalSettleVerts, legalCityVerts, ratioFor, total, resTxt, canPay, canBuild, canPlayDev, discardErr, randomDiscard, offerErr, plentyErr, bankErr },
  net: {
    fire: ['stat', 'sync', 'fx', 'produce', 'build', 'robber', 'steal', 'bank', 'trade', 'tradeEnd', 'devbuy', 'devplay', 'award', 'seven', 'ck', 'war'],
    timed: ['turnStart', 'roll', 'victory'], inter: {}, noop: [], idleAsk: null, actions: {},
    snapshot,
  },
});
