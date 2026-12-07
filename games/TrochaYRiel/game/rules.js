/* =====================================================================
   Trocha y Riel — reglas (lógica pura: Node y navegador, sin DOM)
   · Todo azar sale de Forja.rng (G.seed / G.rs). Toda decisión pasa por el anfitrión H.
   · G es JSON puro. Privado: players[i].hand, players[i].money y G.deck (ver snapshot).
   ===================================================================== */
let G = null;
const RNG = Forja.rng(() => G);
const IND = {}; DATA.industries.forEach(i => { IND[i.id] = i; });
const TILE = {}; DATA.tiles.forEach(t => { (TILE[t.ind] = TILE[t.ind] || {})[t.lvl] = t; });
const NODE = {}; DATA.towns.forEach(t => { NODE[t.id] = { kind: 'town', slots: t.slots, name: t.name }; });
DATA.mercados.forEach(m => { NODE[m.id] = { kind: 'merc', slots: [], name: m.name, bonus: m.bonus }; });
DATA.farms.forEach(f => { NODE[f.id] = { kind: 'farm', slots: f.slots, name: f.name }; });
const CHAR = {}; DATA.characters.forEach(c => { CHAR[c.id] = c; });
const CH = CHAR;   // el cliente de red (sala LAN, «entrar como…») espera este nombre global
const CARD = { WL: { id: 'WL', type: 'wl' }, WI: { id: 'WI', type: 'wi' } }; DATA.cards.forEach(c => { CARD[c.id] = c; });
const EDGES = DATA.edges.map((e, i) => Object.assign({ i }, e));
const INC = {}; EDGES.forEach(e => { (INC[e.a] = INC[e.a] || []).push(e.i); (INC[e.b] = INC[e.b] || []).push(e.i); });
const FARM_EDGE = {}; EDGES.forEach(e => { if (e.viaFarm) FARM_EDGE[e.viaFarm] = e.i; });
const MK = DATA.market, MAXINC = DATA.income.max;
const P = i => G.players[i];
const nm = id => (NODE[id] || { name: id }).name;
const iname = id => IND[id].short;
const level = s => s <= 10 ? s - 10 : s <= 30 ? 1 + Math.floor((s - 11) / 2) : s <= 60 ? 11 + Math.floor((s - 31) / 3) : Math.min(30, 21 + Math.floor((s - 61) / 4));
const highSpace = L => L <= 0 ? L + 10 : L <= 10 ? 10 + 2 * L : L <= 20 ? 30 + 3 * (L - 10) : Math.min(MAXINC, 60 + 4 * (L - 20));
const cardName = id => { const c = CARD[id]; if (!c) return id; if (c.type === 'wl') return 'Comodín de ubicación'; if (c.type === 'wi') return 'Comodín de industria'; return c.type === 'loc' ? nm(c.town) : 'Industria: ' + iname(c.ind); };

/* ---------- preguntas al anfitrión y su respuesta automática ---------- */
const BACK = 'BACK';   // respuesta «atrás» a cualquier decisión (la acción se deshace y se vuelve a la pregunta anterior)
const okIdx = (a, v) => v === BACK || Number.isInteger(v) && v >= -1 && v < a[1].options.length && (v < 0 || !a[1].options[v].disabled);
const idxAsk = name => Forja.host.ask(name, { seat: a => a[0], validate: okIdx, fallback: a => { const ok = a[1].options.map((o, k) => o.disabled ? -1 : k).filter(k => k >= 0); return ok.length ? ok[Math.floor(Math.random() * ok.length)] : -1; } });
const WEIGHT = { build: 6, sell: 7, network: 4, develop: 1.5, loan: 0.7, scout: 0.4, pass: 0.05 };
Forja.host.ask('action', { seat: a => a[0], validate: (a, v) => Number.isInteger(v) && v >= 0 && v < a[1].options.length && !a[1].options[v].disabled, fallback: a => {
  const o = a[1].options, w = o.map(x => x.disabled ? 0 : (WEIGHT[x.k] || 1) * (x.k === 'loan' && P(a[0]).money > 12 ? 0.1 : 1)), tot = w.reduce((s, x) => s + x, 0); let r = Math.random() * tot;
  for (let k = 0; k < o.length; k++) { r -= w[k]; if (r <= 0 && w[k] > 0) return k; } return w.findIndex(x => x > 0);
} });
Forja.host.ask('card', { seat: a => a[0], validate: (a, v) => v === BACK || a[1].cards.includes(v), fallback: a => a[1].cards[Math.floor(Math.random() * a[1].cards.length)] });
const subMulti = (pool, pick) => { const c = {}; pool.forEach(x => { c[x] = (c[x] || 0) + 1; }); return pick.every(x => c[x]-- > 0); };
Forja.host.ask('discardMany', { seat: a => a[0], validate: (a, v) => v === BACK || Array.isArray(v) && v.length === a[1].n && subMulti(a[1].cards, v), fallback: a => a[1].cards.slice(0, a[1].n) });
['indPick', 'linkPick', 'source', 'devPick', 'shortfall'].forEach(idxAsk);
const randIdx = a => { const ok = a[1].options.map((o, k) => o.disabled ? -1 : k).filter(k => k >= 0); return ok.length ? ok[Math.floor(Math.random() * ok.length)] : -1; };
/* bot: construye la ficha que más rinde (puntos + ingreso, menos coste; sobreconstruir es un extra) */
const slotScore = o => { const T = TILE[o.ind] && TILE[o.ind][o.lvl]; return T ? T.vp + 0.6 * T.inc - 0.12 * (o.cost || 0) + (o.over ? 1 : 0) + Math.random() * .5 : 0; };
Forja.host.ask('slot', { seat: a => a[0], validate: okIdx, fallback: a => { let b = -1, bs = -1e9; a[1].options.forEach((o, k) => { if (o.disabled) return; const sc = slotScore(o); if (sc > bs) { bs = sc; b = k; } }); return b; } });
Forja.host.ask('sellPick', { seat: a => a[0], validate: okIdx, fallback: a => a[1].options.findIndex(o => !o.disabled) });
Forja.host.ask('yesNo', { seat: a => a[0], validate: (a, v) => v === BACK || typeof v === 'boolean', fallback: () => true });
const H = Forja.host.makeDefault(['turnStart', 'built', 'linked', 'sold', 'flipped', 'market', 'loan', 'scout', 'develop', 'income', 'eraEnd', 'scored', 'turnOrder', 'won', 'stat', 'sync', 'log', 'fx']);

function log(msg, p) { return Forja.log.add(G, H, msg, p); }

/* ---------- red de enlaces ---------- */
/** Distancias (en enlaces construidos) desde varios nodos; el trapiche de finca intermedio cuelga de ambos extremos de su línea. */
function reachFrom(starts) {
  const dist = {}, q = [];
  const push = (n, d) => { if (!(n in dist)) { dist[n] = d; q.push(n); } };
  starts.forEach(s => push(s, 0));
  for (let h = 0; h < q.length; h++) {
    const u = q[h], d = dist[u];
    if (FARM_EDGE[u] != null && G.links[FARM_EDGE[u]] != null) { const e = EDGES[FARM_EDGE[u]]; push(e.a, d); push(e.b, d); }
    (INC[u] || []).forEach(ei => { if (G.links[ei] == null) return; const e = EDGES[ei]; push(e.a === u ? e.b : e.a, d + 1); if (e.viaFarm) push(e.viaFarm, d); });
  }
  return dist;
}
const hasMerc = dist => Object.keys(dist).some(n => NODE[n].kind === 'merc');
const hasAnything = i => G.links.some(s => s === i) || Object.keys(G.slots).some(n => G.slots[n].some(t => t && t.seat === i));
function inNetwork(i, node) {
  if (G.slots[node] && G.slots[node].some(t => t && t.seat === i)) return true;
  if ((INC[node] || []).some(ei => G.links[ei] === i)) return true;
  return FARM_EDGE[node] != null && G.links[FARM_EDGE[node]] === i;
}
const edgeEnds = e => [e.a, e.b].concat(e.viaFarm ? [e.viaFarm] : []);

/* ---------- mercados de carbón / metal ---------- */
const buyPrice = (kind, k) => k > 0 ? MK[kind].prices[MK[kind].prices.length - k] : MK[kind].empty;
function marketCost(kind, m) { let k = G.mk[kind], c = 0; for (let j = 0; j < m; j++) { c += buyPrice(kind, k); if (k > 0) k--; } return c; }

/* ---------- fuentes de recursos ---------- */
function eachTile(fn) { Object.keys(G.slots).forEach(n => G.slots[n].forEach((t, si) => { if (t) fn(t, n, si); })); }
function coalCands(nodes) {
  const dist = reachFrom(nodes), mines = [];
  Object.keys(dist).forEach(n => (G.slots[n] || []).forEach((t, si) => { if (t && t.ind === 'carbon' && !t.flipped && t.res > 0) mines.push({ node: n, si, t, d: dist[n] }); }));
  mines.sort((a, b) => a.d - b.d); return { mines, merc: hasMerc(dist) };
}
function coalPlan(nodes, n) {
  if (n <= 0) return { market: 0, cost: 0 };
  const c = coalCands(nodes), have = c.mines.reduce((s, m) => s + m.t.res, 0), m = Math.max(0, n - have);
  if (m > 0 && !c.merc) return null; return { market: m, cost: marketCost('carbon', m) };
}
function ironPlan(n) {
  if (n <= 0) return { market: 0, cost: 0 };
  let have = 0; eachTile(t => { if (t.ind === 'metal' && !t.flipped && t.res > 0) have += t.res; });
  const m = Math.max(0, n - have); return { market: m, cost: marketCost('metal', m) };
}
function beerSources(i, nodes, merch) {   // merch = índice de casilla de mercader (solo al vender)
  const out = [], dist = reachFrom(nodes);
  eachTile((t, n, si) => { if (t.ind === 'aguardiente' && !t.flipped && t.res > 0 && (t.seat === i || n in dist)) out.push({ kind: 'brew', node: n, si, t }); });
  if (merch != null && G.ms[merch].beer > 0) out.push({ kind: 'merch', m: merch });
  return out;
}
const beerCount = (i, nodes, merch) => beerSources(i, nodes, merch).reduce((s, x) => s + (x.kind === 'brew' ? x.t.res : 1), 0);

function gainInc(i, n) { const p = P(i); p.inc = Math.min(MAXINC, p.inc + n); }
function pay(p, amt) { p.money -= amt; p.spent += amt; }
async function flipTile(node, si) {
  const t = G.slots[node][si]; t.flipped = true; const T = TILE[t.ind][t.lvl]; gainInc(t.seat, T.inc);
  log(P(t.seat).name + ' voltea ' + iname(t.ind) + ' nv.' + t.lvl + ' en ' + nm(node) + ' (+' + T.inc + ' ingresos).', t.seat); await H.flipped(t.seat, node, si);
}

async function consumeCoal(p, nodes, n) {
  for (let k = 0; k < n; k++) {
    const c = coalCands(nodes);
    if (c.mines.length) {
      const d0 = c.mines[0].d, cand = c.mines.filter(m => m.d === d0); let m = cand[0];
      if (cand.length > 1) m = cand[await H.source(p.i, { kind: 'coal', options: cand.map(x => ({ label: 'Mina de ' + nm(x.node) + ' (' + P(x.t.seat).name + ', quedan ' + x.t.res + ')' })) })] || cand[0];
      m.t.res--; if (m.t.res === 0) await flipTile(m.node, m.si);
    } else { const pr = buyPrice('carbon', G.mk.carbon); if (G.mk.carbon > 0) G.mk.carbon--; pay(p, pr); log(p.name + ' compra 1 carbón del mercado ($' + pr + ').', p.i); await H.market('carbon', G.mk.carbon); }
  }
}
async function consumeIron(p, n) {
  for (let k = 0; k < n; k++) {
    const cand = []; eachTile((t, nd, si) => { if (t.ind === 'metal' && !t.flipped && t.res > 0) cand.push({ node: nd, si, t }); });
    if (cand.length) {
      let m = cand[0]; if (cand.length > 1) m = cand[await H.source(p.i, { kind: 'iron', options: cand.map(x => ({ label: 'Fundición de ' + nm(x.node) + ' (' + P(x.t.seat).name + ', quedan ' + x.t.res + ')' })) })] || cand[0];
      m.t.res--; if (m.t.res === 0) await flipTile(m.node, m.si);
    } else { const pr = buyPrice('metal', G.mk.metal); if (G.mk.metal > 0) G.mk.metal--; pay(p, pr); log(p.name + ' compra 1 hierro del mercado ($' + pr + ').', p.i); await H.market('metal', G.mk.metal); }
  }
}
/** Consume n barriles. Devuelve true si se usó el barril del mercader. */
async function consumeBeer(p, nodes, n, merch) {
  let usedM = false;
  for (let k = 0; k < n; k++) {
    const cand = beerSources(p.i, nodes, merch); let s = cand[0];
    if (cand.length > 1) s = cand[await H.source(p.i, { kind: 'beer', options: cand.map(x => ({ label: x.kind === 'merch' ? 'Barril del mercado de ' + nm(G.ms[x.m].m) + ' (da el bono)' : 'Trapiche de ' + nm(x.node) + ' (' + P(x.t.seat).name + ', quedan ' + x.t.res + ')' })) })] || cand[0];
    if (s.kind === 'merch') { G.ms[s.m].beer = 0; usedM = true; } else { s.t.res--; if (s.t.res === 0) await flipTile(s.node, s.si); }
  }
  return usedM;
}

/* ---------- cartas ---------- */
function discardCard(p, id) {
  const k = p.hand.indexOf(id); if (k < 0) throw new Error('carta no está en la mano: ' + id);
  p.hand.splice(k, 1); if (id === 'WL') G.wild.loc++; else if (id === 'WI') G.wild.ind++; else p.discard.push(id);
}
function refill(p) { while (p.hand.length < DATA.handSize && G.deck.length) p.hand.push(G.deck.shift()); }

/* ---------- construir ---------- */
function uses(card) { return card.type === 'loc' ? { inds: Object.keys(IND), nodes: [card.town] } : card.type === 'ind' ? { inds: [card.ind], nodes: null } : card.type === 'wl' ? { inds: Object.keys(IND), nodes: DATA.towns.map(t => t.id) } : { inds: Object.keys(IND), nodes: null }; }
function buildOpts(p, cid, all) {   // all=true: incluye también las opciones bloqueadas (disabled + why) para mostrarlas en gris
  const card = CARD[cid], u = uses(card), out = [], i = p.i, lone = !hasAnything(i), fixed = u.nodes && u.nodes.length === 1;
  u.inds.forEach(ind => {
    const lv = p.mat[ind][0], stub = (node, why) => { if (all && fixed && NODE[node].slots.some(L => L.includes(ind))) out.push({ node, si: -1, ind, lvl: lv, disabled: true, why, label: nm(node) + ' · ' + iname(ind) + ' — ' + why }); };
    if (lv == null) { u.nodes && u.nodes.forEach(n => stub(n, 'ya no te quedan fichas')); return; } const T = TILE[ind][lv]; if (T.era !== 'ambas' && T.era !== G.era) { u.nodes && u.nodes.forEach(n => stub(n, 'esa ficha no se usa en esta era')); return; }
    const nodes = u.nodes || Object.keys(G.slots).filter(n => NODE[n].kind !== 'merc' && (lone || inNetwork(i, n)));
    nodes.forEach(node => {
      if (NODE[node].kind === 'farm' && (ind !== 'aguardiente' || (card.type !== 'ind' && card.type !== 'wi'))) return;
      const tiles = G.slots[node], mine = tiles.some(t => t && t.seat === i), emp = [], ov = [];
      NODE[node].slots.forEach((L, si) => {
        if (!L.includes(ind)) return; const cur = tiles[si];
        if (!cur) { if (!(G.era === 'rio' && mine)) emp.push({ si, solo: L.length === 1 }); return; }
        if (T.lvl <= cur.lvl || cur.ind !== ind) return;
        if (cur.seat === i) ov.push(si);
        else if ((ind === 'carbon' || ind === 'metal') && !(G.era === 'rio' && mine)) { let any = G.mk[ind] > 0; eachTile(t => { if (t.ind === ind && t.res > 0) any = true; }); if (!any) ov.push(si); }
      });
      const soloE = emp.filter(e => e.solo), useE = soloE.length ? soloE : emp; if (!useE.length && !ov.length) stub(node, 'no hay espacio libre');
      useE.map(e => ({ si: e.si, over: false })).concat(ov.map(si => ({ si, over: true }))).forEach(c => {
        const cp = coalPlan([node], T.coal), ip = ironPlan(T.iron), base = nm(node) + ' · ' + iname(ind) + ' nv.' + lv + (c.over ? ' (sobreconstruir)' : '');
        const no = why => { if (all) out.push({ node, si: c.si, ind, lvl: lv, over: c.over, disabled: true, why, label: base + ' — ' + why }); };
        if (!cp) return no('necesita ' + T.coal + ' carbón y ninguna mina con carbón está en ' + nm(node) + ' ni conectada a él por vías, ni hay un mercado conectado'); if (!ip) return no('no hay hierro suficiente (' + T.iron + ' necesario)');
        const cost = T.cost + cp.cost + ip.cost; if (cost > p.money) return no('no tienes suficiente dinero (cuesta $' + cost + ', tienes $' + p.money + ')');
        out.push({ node, si: c.si, ind, lvl: lv, over: c.over, cost, label: nm(node) + ' · ' + iname(ind) + ' nv.' + lv + (c.over ? ' (sobreconstruir)' : '') + ' · $' + cost });
      });
    });
  });
  return out;
}
async function placeTile(p, o) {
  const T = TILE[o.ind][o.lvl];
  if (o.over) { const old = G.slots[o.node][o.si]; log(p.name + ' sobreconstruye ' + iname(old.ind) + ' nv.' + old.lvl + ' en ' + nm(o.node) + '.', p.i); G.slots[o.node][o.si] = null; }
  p.mat[o.ind].shift(); pay(p, T.cost);
  const t = { seat: p.i, ind: o.ind, lvl: o.lvl, flipped: false, res: 0 }; G.slots[o.node][o.si] = t;
  await consumeCoal(p, [o.node], T.coal); await consumeIron(p, T.iron);
  log(p.name + ' construye ' + IND[o.ind].name + ' nv.' + o.lvl + ' en ' + nm(o.node) + '.', p.i); await H.built(p.i, o.node, o.si);
  if (o.ind === 'aguardiente') t.res = G.era === 'rio' ? 1 : 2;
  else if (o.ind === 'carbon' || o.ind === 'metal') {
    t.res = T.cubes; const kind = o.ind;
    if (kind === 'metal' || hasMerc(reachFrom([o.node]))) {
      const cap = MK[kind].prices.length, m = Math.min(t.res, cap - G.mk[kind]); let gain = 0;
      for (let j = 0; j < m; j++) { gain += MK[kind].prices[cap - G.mk[kind] - 1]; G.mk[kind]++; }
      t.res -= m; p.money += gain; if (m) { log(p.name + ' lleva ' + m + ' ' + (kind === 'carbon' ? 'carbón' : 'hierro') + ' al mercado y cobra $' + gain + '.', p.i); await H.market(kind, G.mk[kind]); }
      if (t.res === 0) await flipTile(o.node, o.si);
    }
  }
  await H.stat(p.i);
}
function whyNot(p, cid) {   // por qué una carta no sirve para construir ahora
  const c = CARD[cid], inds = uses(c).inds;
  if (c.type === 'loc') { const st = buildOpts(p, cid, true).find(o => o.disabled); return st ? st.why : 'no se puede construir nada en ' + nm(c.town); }
  const ind = c.type === 'ind' ? c.ind : null; if (ind) { const lv = p.mat[ind][0]; if (lv == null) return 'ya no te quedan fichas de ' + iname(ind); const T = TILE[ind][lv]; if (T.era !== 'ambas' && T.era !== G.era) return 'esa ficha no se usa en esta era'; }
  const era1 = G.era === 'rio' ? ' En la Era de los Champanes solo puedes tener 1 ficha por pueblo.' : '';
  return 'ningún pueblo de tu red tiene espacio libre que puedas pagar (dinero, carbón o hierro).' + era1;
}
async function actBuild(p) {
  const cards = [...new Set(p.hand)].filter(c => buildOpts(p, c).length);
  const blocked = [...new Set(p.hand)].filter(c => !cards.includes(c)).map(c => ({ name: cardName(c), why: whyNot(p, c) }));
  const card = await H.card(p.i, { cards, blocked, why: 'Construir: elige la carta que descartas' }), opts = buildOpts(p, card, true); discardCard(p, card);
  const k = await H.slot(p.i, { options: opts.map(o => ({ label: o.label, node: o.node, si: o.si, ind: o.ind, disabled: !!o.disabled })) });   // siempre se pregunta, aunque haya una sola opción
  await placeTile(p, opts[k < 0 ? 0 : k]);
}

/* ---------- red ---------- */
function linkOpts(p) {
  const out = [], lone = !hasAnything(p.i);
  EDGES.forEach(e => {
    if (G.links[e.i] != null) return; if (G.era === 'rio' ? e.type === 'riel' : e.type === 'rio') return;
    if (!lone && !edgeEnds(e).some(n => inNetwork(p.i, n))) return;
    let cost = G.era === 'rio' ? 3 : 5;
    if (G.era === 'riel') { G.links[e.i] = -2; const cp = coalPlan([e.a, e.b], 1); G.links[e.i] = null; if (!cp) return; cost += cp.cost; }
    if (cost > p.money) return; out.push({ edge: e.i, cost, label: nm(e.a) + ' — ' + nm(e.b) + ' · $' + cost });
  });
  return out;
}
async function placeLink(p, ei, price) {
  const e = EDGES[ei]; pay(p, price); G.links[ei] = p.i; if (G.era === 'riel') await consumeCoal(p, [e.a, e.b], 1);
  log(p.name + ' tiende ' + (G.era === 'rio' ? 'una vía fluvial' : 'una vía férrea') + ' entre ' + nm(e.a) + ' y ' + nm(e.b) + '.', p.i); await H.linked(p.i, ei); await H.stat(p.i);
}
async function actNetwork(p) {
  const opts = linkOpts(p), k = opts.length > 1 ? await H.linkPick(p.i, { options: opts }) : 0, o = opts[k < 0 ? 0 : k];
  await placeLink(p, o.edge, G.era === 'rio' ? 3 : 5);
  if (G.era === 'riel' && p.money >= 10) {
    const opts2 = linkOpts(p).filter(x => { const e = EDGES[x.edge]; G.links[x.edge] = -2; const ok = beerCount(p.i, [e.a, e.b], null) >= 1; G.links[x.edge] = null; return ok && x.cost + 5 <= p.money; });
    if (opts2.length && await H.yesNo(p.i, { prompt: 'Segunda vía férrea en la misma acción: total $15 + 2 carbón + 1 aguardiente de trapiche (pagas $10 más). ¿Lo tiendes?' })) {
      const k2 = opts2.length > 1 ? await H.linkPick(p.i, { options: opts2 }) : 0, o2 = opts2[k2 < 0 ? 0 : k2], e = EDGES[o2.edge];
      G.links[o2.edge] = -2; await consumeBeer(p, [e.a, e.b], 1, null); G.links[o2.edge] = null; await placeLink(p, o2.edge, 10);
    }
  }
}

/* ---------- desarrollar ---------- */
function devOpts(p, free) {
  const out = []; Object.keys(IND).forEach(ind => { const lv = p.mat[ind][0]; if (lv == null) return; if (TILE[ind][lv].bulb) return; const ip = free ? { cost: 0 } : ironPlan(1); if (ip.cost > p.money) return; out.push({ ind, lvl: lv, label: iname(ind) + ' nv.' + lv + (free ? ' (gratis)' : ' · 1 hierro') }); });
  return out;
}
async function doDevelop(p, free, max) {
  for (let n = 0; n < max; n++) {
    const opts = devOpts(p, free); if (!opts.length) return;
    const k = await H.devPick(p.i, { options: opts, canStop: n > 0 }); if (k < 0 || k >= opts.length) return;
    const o = opts[k]; p.mat[o.ind].shift(); if (!free) await consumeIron(p, 1);
    log(p.name + ' desarrolla: retira ' + iname(o.ind) + ' nv.' + o.lvl + '.', p.i); await H.develop(p.i, o.ind);
  }
}

/* ---------- vender ---------- */
function sellOpts(p) {
  const out = [];
  eachTile((t, node, si) => {
    if (t.seat !== p.i || t.flipped || !IND[t.ind].sell) return; const T = TILE[t.ind][t.lvl], dist = reachFrom([node]);
    G.ms.forEach((s, m) => { if (!s.goods || !s.goods.includes(t.ind) || !(s.m in dist)) return; if (beerCount(p.i, [node], m) < T.beer) return; out.push({ node, si, ms: m, ind: t.ind, label: iname(t.ind) + ' nv.' + t.lvl + ' de ' + nm(node) + ' → mercado de ' + nm(s.m) + (T.beer ? ' (' + T.beer + ' aguardiente)' : '') }); });
  });
  return out;
}
async function applyBonus(p, m) {
  const b = NODE[G.ms[m].m].bonus;
  if (b.type === 'money') { p.money += b.v; log(p.name + ' cobra $' + b.v + ' de bono.', p.i); }
  else if (b.type === 'vp') { p.vp += b.v; log(p.name + ' gana ' + b.v + ' PV de bono.', p.i); }
  else if (b.type === 'income') { gainInc(p.i, b.v); log(p.name + ' avanza ' + b.v + ' espacios de ingresos de bono.', p.i); }
  else { log(p.name + ' obtiene un Desarrollo gratis.', p.i); await doDevelop(p, true, 1); }
}
async function actSell(p) {
  let sold = 0;
  for (;;) {
    const opts = sellOpts(p); if (!opts.length) break;
    const k = await H.sellPick(p.i, { options: opts, canStop: sold > 0 }); if (k < 0 || k >= opts.length) break;
    const o = opts[k], t = G.slots[o.node][o.si], T = TILE[t.ind][t.lvl];
    const usedM = await consumeBeer(p, [o.node], T.beer, o.ms);
    log(p.name + ' vende ' + iname(t.ind) + ' nv.' + t.lvl + ' en el mercado de ' + nm(G.ms[o.ms].m) + '.', p.i); await H.sold(p.i, o.node, o.si, G.ms[o.ms].m);
    await flipTile(o.node, o.si); if (usedM) await applyBonus(p, o.ms); sold++;
  }
}

/* ---------- préstamo, exploración, pasar ---------- */
const canLoan = p => level(p.inc) - DATA.income.loanLevels >= DATA.income.minLevel;
const canScout = p => p.hand.length >= 3 && !p.hand.includes('WL') && !p.hand.includes('WI') && G.wild.loc > 0 && G.wild.ind > 0;

/* ---------- turno ---------- */
/* «Atrás»: cada acción guarda una copia del estado y las respuestas dadas; al pedir atrás se restaura y se repiten las respuestas menos la última (sin animaciones). */
const ASKS = ['action', 'card', 'discardMany', 'slot', 'indPick', 'linkPick', 'source', 'devPick', 'sellPick', 'shortfall', 'yesNo'], EVS = ['built', 'linked', 'sold', 'flipped', 'market', 'loan', 'scout', 'develop', 'income', 'stat', 'sync', 'log', 'fx'], BACKSIG = { back: 1 };
const isObj = x => x && typeof x === 'object';
function restoreInto(dst, src) {   // copia src sobre dst conservando la identidad de los objetos (p, listas…)
  if (Array.isArray(dst)) dst.length = src.length; else Object.keys(dst).forEach(k => { if (!(k in src)) delete dst[k]; });
  Object.keys(src).forEach(k => { const v = src[k]; dst[k] = isObj(v) && isObj(dst[k]) && Array.isArray(v) === Array.isArray(dst[k]) ? restoreInto(dst[k], v) : v; }); return dst;
}
async function doAction(p) {
  const snap = JSON.stringify(G), orig = {}, rec = []; let idx = 0, lim = 0;
  ASKS.concat(EVS).forEach(n => { orig[n] = H[n]; });
  ASKS.forEach(n => { H[n] = async (...a) => {
    if (idx < lim) return rec[idx++];
    for (;;) {
      const v = await orig[n](a[0], Object.assign({}, a[1], { back: idx > 0 }), ...a.slice(2));
      if (v !== BACK) { rec.length = idx; rec[idx++] = v; return v; }
      if (idx > 0) throw BACKSIG;
    }
  }; });
  EVS.forEach(n => { H[n] = (...a) => idx < lim ? Promise.resolve() : orig[n](...a); });
  try {
    for (;;) {
      try { await doActionBody(p); break; }
      catch (e) { if (e !== BACKSIG) throw e; lim = idx - 1; idx = 0; restoreInto(G, JSON.parse(snap)); await orig.sync(); }
    }
  } finally { ASKS.concat(EVS).forEach(n => { H[n] = orig[n]; }); }
}
async function doActionBody(p) {
  const bc = [...new Set(p.hand)].some(c => buildOpts(p, c).length);
  const opts = [
    { k: 'build', label: 'Construir', disabled: !bc }, { k: 'network', label: G.era === 'rio' ? 'Red: tender vía fluvial ($3)' : 'Red: tender vía férrea ($5 + carbón)', disabled: !linkOpts(p).length },
    { k: 'develop', label: 'Desarrollar', disabled: !devOpts(p).length }, { k: 'sell', label: 'Vender', disabled: !sellOpts(p).length },
    { k: 'loan', label: 'Préstamo ($30)', disabled: !canLoan(p) }, { k: 'scout', label: 'Explorar (3 cartas → 2 comodines)', disabled: !canScout(p) }, { k: 'pass', label: 'Pasar la acción' },
  ];
  const k = opts[await H.action(p.i, { options: opts, left: G.left })].k;
  if (k === 'build') await actBuild(p);
  else if (k === 'scout') {
    const c1 = await H.card(p.i, { cards: [...new Set(p.hand)], why: 'Explorar: primera carta' }); discardCard(p, c1);
    const two = await H.discardMany(p.i, { n: 2, cards: p.hand.slice(), why: 'Explorar: descarta 2 cartas más' }); two.forEach(c => discardCard(p, c));
    p.hand.push('WL', 'WI'); G.wild.loc--; G.wild.ind--; log(p.name + ' explora y toma un comodín de ubicación y uno de industria.', p.i); await H.scout(p.i); await H.stat(p.i);
  } else {
    const c = await H.card(p.i, { cards: [...new Set(p.hand)], why: ({ network: 'Red', develop: 'Desarrollar', sell: 'Vender', loan: 'Préstamo', pass: 'Pasar' })[k] + ': elige la carta que descartas' }); discardCard(p, c);
    if (k === 'network') await actNetwork(p);
    else if (k === 'develop') await doDevelop(p, false, 2);
    else if (k === 'sell') await actSell(p);
    else if (k === 'loan') { p.money += 30; p.inc = highSpace(level(p.inc) - DATA.income.loanLevels); log(p.name + ' toma un préstamo de $30 (ingresos a nivel ' + level(p.inc) + ').', p.i); await H.loan(p.i); await H.stat(p.i); }
    else log(p.name + ' pasa una acción.', p.i);
  }
  await H.sync();
}
async function playTurn() {
  if (G.winner != null) return;
  const p = P(G.order[G.ti]); G.tn++; await H.turnStart(p.i);
  G.left = (G.era === 'rio' && G.round === 1) ? 1 : 2;
  while (G.left > 0 && p.hand.length && G.winner == null) { await doAction(p); G.left--; }
  G.left = 0; refill(p); await H.stat(p.i); G.ti++;
  if (G.ti >= G.order.length) await endRound();
}

/* ---------- fin de ronda y de era ---------- */
async function payShortfall(p, need) {
  while (p.money < need) {
    const opts = []; eachTile((t, node, si) => { if (t.seat === p.i) { const v = Math.floor(TILE[t.ind][t.lvl].cost / 2); opts.push({ node, si, v, label: iname(t.ind) + ' nv.' + t.lvl + ' de ' + nm(node) + ' → $' + v }); } });
    if (!opts.length) { const lost = need - p.money; p.vp = Math.max(0, p.vp - lost); log(p.name + ' no puede pagar: pierde ' + lost + ' PV.', p.i); p.money = need; break; }
    const k = await H.shortfall(p.i, { options: opts, need: need - p.money }), o = opts[k < 0 ? 0 : k];
    p.money += o.v; G.slots[o.node][o.si] = null; log(p.name + ' vende una ficha por $' + o.v + ' para cubrir su deuda.', p.i);
  }
  p.money -= need;
}
async function endRound() {
  const old = G.order.slice(); G.order.sort((a, b) => P(a).spent - P(b).spent || old.indexOf(a) - old.indexOf(b)); G.players.forEach(p => { p.spent = 0; }); G.ti = 0; G.round++;
  log('Orden del próximo turno: ' + G.order.map(i => P(i).name).join(', ') + '.'); await H.turnOrder(G.order.slice());
  const eraOver = G.players.every(p => !p.hand.length), last = eraOver && G.era === 'riel';
  if (!last) for (const p of G.players) { const L = level(p.inc); if (L >= 0) p.money += L; else await payShortfall(p, -L); await H.income(p.i, L); }
  await H.sync(); if (eraOver) await endEra();
}
function scoreEra() {
  const gain = G.players.map(() => ({ link: 0, tiles: 0 }));
  EDGES.forEach(e => { const o = G.links[e.i]; if (o == null) return; let s = 0; [e.a, e.b].forEach(n => (G.slots[n] || []).forEach(t => { if (t && t.flipped) s += TILE[t.ind][t.lvl].link; })); gain[o].link += s; });
  eachTile(t => { if (t.flipped) gain[t.seat].tiles += TILE[t.ind][t.lvl].vp; });
  gain.forEach((g, i) => { P(i).vp += g.link + g.tiles; }); return gain;
}
async function endEra() {
  const gain = scoreEra(), era = G.era; G.links.fill(null);
  gain.forEach((g, i) => log(P(i).name + ': +' + g.link + ' PV por enlaces y +' + g.tiles + ' PV por fichas (total ' + P(i).vp + ').', i));
  await H.scored(gain.slice()); await H.eraEnd(era, G.players.map(p => p.vp));
  if (era === 'rio') {
    Object.keys(G.slots).forEach(n => G.slots[n].forEach((t, si) => { if (t && t.lvl === 1) G.slots[n][si] = null; }));
    G.ms.forEach(s => { s.beer = s.goods && s.goods.length ? 1 : 0; });
    let pile = []; G.players.forEach(p => { pile = pile.concat(p.discard); p.discard = []; }); G.deck = RNG.shuffle(pile);
    G.era = 'riel'; G.round = 1; G.players.forEach(p => refill(p)); log('Comienza la Era del Tren.'); await H.sync(); return;
  }
  const top = Math.max(...G.players.map(p => p.vp)); let c = G.players.filter(p => p.vp === top);
  if (c.length > 1) { const m = Math.max(...c.map(p => level(p.inc))); c = c.filter(p => level(p.inc) === m); }
  if (c.length > 1) { const m = Math.max(...c.map(p => p.money)); c = c.filter(p => p.money === m); }
  G.winner = c[0].i; G.tied = c.map(p => p.i); log('¡' + c.map(p => p.name).join(' y ') + (c.length > 1 ? ' comparten la victoria' : ' gana la partida') + ' con ' + top + ' PV!', c[0].i); await H.won(G.winner, G.tied);
}

/* ---------- partida ---------- */
function newGame(opts) {
  const pl = opts.players, n = pl.length; if (n < 2 || n > 4) throw new Error('2 a 4 jugadores');
  G = { v: 1, seed: 0, rs: 0, uid: 0, logN: 0, tn: 0, round: 1, era: 'rio', order: [], ti: 0, left: 0, deck: [], wild: { loc: DATA.wild.loc, ind: DATA.wild.ind }, slots: {}, links: EDGES.map(() => null), mk: { carbon: MK.carbon.start, metal: MK.metal.start }, ms: [], players: [], winner: null, tied: [], log: [] };
  Forja.seedState(G, opts.seed);
  Object.keys(NODE).forEach(id => { G.slots[id] = NODE[id].slots.map(() => null); });
  const used = new Set();
  pl.forEach((pp, i) => {
    let c = CHAR[pp.ch]; if (!c || used.has(c.id)) c = DATA.characters.find(x => !used.has(x.id)); used.add(c.id);
    const mat = {}; DATA.industries.forEach(d => { mat[d.id] = []; DATA.tiles.filter(t => t.ind === d.id).forEach(t => { for (let k = 0; k < t.n; k++) mat[d.id].push(t.lvl); }); });
    G.players.push({ i, name: pp.name || ('Jugador ' + (i + 1)), ch: c.id, color: c.color, money: DATA.startMoney, inc: DATA.income.start, vp: 0, spent: 0, hand: [], discard: [], mat });
  });
  G.deck = RNG.shuffle(DATA.cards.filter(c => c.min <= n).map(c => c.id));
  G.players.forEach(p => { refill(p); p.discard.push(G.deck.shift()); });
  G.order = RNG.shuffle(G.players.map(p => p.i));
  const seats = DATA.mseats.filter(s => s.min <= n), tiles = RNG.shuffle(DATA.mtiles.filter(t => t.min <= n));
  seats.forEach((s, k) => { const t = tiles[k]; G.ms.push({ m: s.m, tile: t.id, goods: t.goods.slice(), beer: t.goods.length ? 1 : 0 }); });
  log('Comienza la Era de los Champanes. Orden de juego: ' + G.order.map(i => P(i).name).join(', ') + '.');
  return G;
}
function loadGame(g) { G = g; return G; }

function checkInvariants(atStart) {
  const e = [], n = G.players.length, total = DATA.cards.filter(c => c.min <= n).length;
  const cards = G.deck.concat(...G.players.map(p => p.hand.filter(c => c !== 'WL' && c !== 'WI').concat(p.discard)));
  if (cards.length !== total || new Set(cards).size !== total) e.push('cartas no conservadas: ' + cards.length + '/' + total);
  const wl = G.players.reduce((s, p) => s + p.hand.filter(c => c === 'WL').length, 0), wi = G.players.reduce((s, p) => s + p.hand.filter(c => c === 'WI').length, 0);
  if (wl + G.wild.loc !== DATA.wild.loc || wi + G.wild.ind !== DATA.wild.ind) e.push('comodines no conservados');
  G.players.forEach(p => {
    if (p.money < 0) e.push(p.name + ' con dinero negativo (' + p.money + ')'); if (p.inc < 0 || p.inc > MAXINC) e.push(p.name + ' ingresos fuera de pista'); if (p.hand.length > DATA.handSize + 2) e.push(p.name + ' con demasiadas cartas');
    Object.keys(p.mat).forEach(ind => { if (p.mat[ind].join() !== p.mat[ind].slice().sort((a, b) => a - b).join()) e.push('fichas desordenadas ' + ind); });
  });
  ['carbon', 'metal'].forEach(k => { if (G.mk[k] < 0 || G.mk[k] > MK[k].prices.length) e.push('mercado fuera de rango: ' + k); });
  eachTile((t, node, si) => {
    const T = TILE[t.ind] && TILE[t.ind][t.lvl]; if (!T) { e.push('ficha inválida en ' + node); return; } if (t.res < 0) e.push('recurso negativo en ' + node);
    if (['carbon', 'metal', 'aguardiente'].includes(t.ind) && t.flipped && t.res !== 0) e.push('ficha volteada con recursos en ' + node);
    if (!NODE[node].slots[si].includes(t.ind)) e.push('ficha en espacio de otro icono: ' + node);
  });
  if (G.era === 'rio') G.players.forEach(p => Object.keys(G.slots).forEach(nd => { if (G.slots[nd].filter(t => t && t.seat === p.i).length > 1) e.push(p.name + ' con 2 fichas en ' + nd + ' en la era del río'); }));
  G.links.forEach((o, i) => { if (o != null && !(o >= 0 && o < n)) e.push('enlace con dueño inválido ' + i); });
  return e;
}

/* vista por asiento: solo tu mano y tu dinero (al final, el dinero de todos); la mesa (seat -1) no ve manos ni dinero */
function snapshot(g, seat) {
  const o = Forja.privateView(g, seat, { players: p => Object.assign({}, p, { hand: [], handN: p.hand.length, money: g.winner != null ? p.money : null }) });
  o.players = o.players.map(p => p.handN == null ? Object.assign({}, p, { handN: p.hand.length }) : p);
  o.deckN = g.deck.length; o.deck = []; return o;
}
const API = { reachFrom, hasMerc, inNetwork, hasAnything, coalCands, coalPlan, ironPlan, beerSources, beerCount, marketCost, buyPrice, buildOpts, linkOpts, devOpts, sellOpts, level, highSpace, snapshot, NODE, TILE, EDGES, CARD, cardName, nm, iname, canLoan, canScout, consumeCoal, consumeIron, consumeBeer, placeTile, flipTile, endEra, endRound, scoreEra, doAction, actSell, actBuild, actNetwork, doDevelop, payShortfall, discardCard, refill, eachTile, gainInc };

Forja.defineGame({
  id: 'trocha-y-riel', name: 'Trocha y Riel', players: [2, 4], port: 5460,
  characters: DATA.characters, lobbyOptions: [],
  newGame, loadGame, getG: () => G, playTurn, checkInvariants, H, DATA, API,
  botBaseline: { slot: (a) => randIdx(a) },   // línea base de tools/bots_bench.js
  net: {
    fire: ['stat', 'sync', 'fx', 'built', 'linked', 'sold', 'flipped', 'market', 'loan', 'scout', 'develop', 'income', 'scored', 'turnOrder'], timed: ['turnStart', 'eraEnd', 'won'],
    inter: {}, noop: [], actions: {}, snapshot
  }
});
