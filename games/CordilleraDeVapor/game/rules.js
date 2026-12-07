/* =====================================================================
   Cordillera de Vapor — reglas (lógica pura: Node y navegador, sin DOM). Ver CONTRACT.md / REGLAS.md.
   · Azar solo con Forja.rng (G.seed/G.rs) · toda decisión por H (pick, combatDial) · G es JSON puro.
   ===================================================================== */
let G = null;
const RNG = Forja.rng(() => G);
const HX = {}; DATA.hexes.forEach(h => { HX[h.id] = h; });
const FAC = {}; DATA.factions.forEach(f => { FAC[f.id] = f; });
const BASE = {}; DATA.bases.forEach(b => { BASE[b.id] = b; });
const RESN = DATA.resources.map(r => r.id);
const MAT = {}; DATA.mats.forEach(m => { MAT[m.id] = m; });
const MIS = {}; DATA.missions.forEach(m => { MIS[m.id] = m; });
const ENC = {}; DATA.encounters.forEach(e => { ENC[e.id] = e; });
const FND = {}; DATA.foundry.forEach(f => { FND[f.id] = f; });
const CV = {}; { let n = 0; Object.keys(DATA.combatCards).forEach(v => { for (let k = 0; k < DATA.combatCards[v]; k++) CV['e' + (n++)] = +v; }); }
const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
const NBR = {}; DATA.hexes.forEach(h => { NBR[h.id] = DIRS.map(([a, b]) => (h.q + a) + ',' + (h.r + b)).filter(i => HX[i]); });
const RIVER = new Set(DATA.rivers.map(r => r.split('|').sort().join('|')));
const rk = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
const isBase = id => !!BASE[id];
const hn = id => BASE[id] ? BASE[id].name : DATA.terrain[HX[id].t].name + ' (' + id + ')';
const STARKEYS = ['upg', 'dep', 'bui', 'enl', 'wrk', 'mis', 'cmb', 'pop', 'pow'];
const END = { end: true };
const sum = a => a.reduce((s, x) => s + x, 0);
const rnd = n => Math.floor(Math.random() * n);

/* ---------- decisiones (anfitrión) ---------- */
const okPick = (a, v) => Number.isInteger(v) && v >= 0 && v < a[1].options.length && !a[1].options[v].disabled;
Forja.host.ask('pick', { seat: a => a[0], validate: okPick, fallback: a => {
  const o = a[1].options; let best = -1, bw = -1e9; o.forEach((x, k) => { if (x.disabled) return; const w = (x.bw == null ? 1 : x.bw) + Math.random() * 0.9; if (w > bw) { bw = w; best = k; } }); return best; } });
Forja.host.ask('combatDial', { seat: a => a[0], validate: (a, v) => !!v && Number.isInteger(v.power) && v.power >= 0 && v.power <= a[1].max && Array.isArray(v.cards) && v.cards.length <= a[1].ncards && new Set(v.cards).size === v.cards.length && v.cards.every(c => a[1].hand.includes(c)),
  fallback: a => { const o = a[1]; const hand = o.hand.slice().sort((x, y) => CV[y] - CV[x]); return { power: Math.min(o.max, Math.floor(Math.random() * (o.max + 1))), cards: hand.slice(0, Math.min(o.ncards, hand.length, Math.floor(Math.random() * 2))) }; } });
const H = Forja.host.makeDefault(['turnStart', 'sync', 'stat', 'log', 'fx', 'moved', 'produced', 'built', 'deployed', 'combat', 'star', 'encounter', 'scored', 'won', 'bonus']);
const S = i => G.seats[i], FA = i => FAC[S(i).faction], MT = i => MAT[S(i).mat];
function log(msg, p) { return Forja.log.add(G, H, msg, p); }
const nm = i => G.seats[i].name;
/** pregunta de lista; con opts.auto y una sola opción habilitada se aplica sin preguntar. Devuelve el índice (-1 si no hay opciones). */
async function ask(seat, kind, prompt, options, opts) {
  const en = options.map((o, k) => o.disabled ? -1 : k).filter(k => k >= 0); if (!en.length) return -1;
  if (en.length === 1 && opts && opts.auto) return en[0];
  return await H.pick(seat, Object.assign({ kind, prompt, options }, opts && opts.extra || {}));
}

/* ---------- estado y utilidades ---------- */
const newHex = () => ({ c: [], m: [], w: {}, r: { madera: 0, alimento: 0, metal: 0, petroleo: 0 }, s: null });
const hxAll = () => Object.keys(G.hexes);
const lands = () => DATA.hexes.map(h => h.id);
function owner(id) { const h = G.hexes[id]; if (h.c.length) return h.c[0]; if (h.m.length) return h.m[0].s; for (const k in h.w) if (h.w[k] > 0) return +k; return h.s ? h.s.s : null; }
const hasCM = (id, s) => { const h = G.hexes[id]; return h.c.includes(s) || h.m.some(x => x.s === s); };
const enemyCM = (id, s) => { const h = G.hexes[id]; if (h.c.some(x => x !== s)) return h.c.find(x => x !== s); const e = h.m.find(x => x.s !== s); return e ? e.s : null; };
const enemyW = (id, s) => { const h = G.hexes[id]; for (const k in h.w) if (+k !== s && h.w[k] > 0) return +k; return null; };
const ctrl = i => lands().filter(id => owner(id) === i);
const workersAt = (id, i) => G.hexes[id].w[i] || 0;
const workerHexes = i => ctrl(i).filter(id => workersAt(id, i) > 0);
const wBoard = i => sum(hxAll().map(id => workersAt(id, i)));
const findChar = i => hxAll().find(id => G.hexes[id].c.includes(i));
const findMech = (i, k) => hxAll().find(id => G.hexes[id].m.some(x => x.s === i && x.i === k));
const mechsUp = i => G.mechs[i].filter(Boolean).length;
const hasMA = (i, id) => { const k = FA(i).mechs.findIndex(m => m.id === id); return k >= 0 && G.mechs[i][k]; };
const structOf = (i, kind) => hxAll().find(id => G.hexes[id].s && G.hexes[id].s.s === i && G.hexes[id].s.k === kind);
const structsOf = i => hxAll().filter(id => G.hexes[id].s && G.hexes[id].s.s === i);
const resAt = id => sum(RESN.map(r => G.hexes[id].r[r]));
const resCtl = (i, r) => sum(ctrl(i).map(id => r ? G.hexes[id].r[r] : resAt(id)));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const left = i => (i + 1) % G.n, right = i => (i + G.n - 1) % G.n;
const starTotal = i => sum(STARKEYS.map(k => G.stars[i][k]));
const greenOn = (i, k) => !G.cubes[i].g[k];           // beneficio revelado (cubo retirado)
const redOn = (i, k) => G.cubes[i].r[k] ? 1 : 0;      // reducción aplicada (cubo puesto)
const costOf = (i, k) => { const b = MT(i).cost[k] - redOn(i, k); return (k === 'bol' || k === 'tra') ? Math.max(0, b) : Math.max(1, b); };
const coinGain = (i, k) => MT(i).gain[k] + ((k === 'upg' || k === 'dep') && greenOn(i, 'cb1') ? 1 : 0) + ((k === 'bui' || k === 'enl') && greenOn(i, 'cb2') ? 1 : 0);
const prodAmt = i => DATA.prodCost[6 - G.workersMat[i]] || 0;

function draw(i, n) { for (let k = 0; k < n; k++) { if (!G.cdeck.length && G.cdisc.length) G.cdeck = RNG.shuffle(G.cdisc.splice(0)); if (!G.cdeck.length) return; G.hand[i].push(G.cdeck.pop()); } }
function gain(i, g) {
  if (g.coin) G.coins[i] += g.coin; if (g.pop) G.pop[i] = clamp(G.pop[i] + g.pop, 0, 18); if (g.power) G.power[i] = clamp(G.power[i] + g.power, 0, 16); if (g.cards) draw(i, g.cards);
  H.stat(i);
}
const canAfford = (i, c) => (!c.coin || G.coins[i] >= c.coin) && (!c.pop || G.pop[i] >= c.pop) && (!c.power || G.power[i] >= c.power);
function spend(i, c) { if (c.coin) G.coins[i] -= c.coin; if (c.pop) G.pop[i] -= c.pop; if (c.power) G.power[i] -= c.power; }
const truequeOk = i => FA(i).ability.id === 'trueque' && !G.trueque && G.hand[i].length > 0;
const canRes = (i, r, n) => resCtl(i, r) + (n - resCtl(i, r) === 1 && truequeOk(i) ? 1 : 0) >= n;
/** gasta n fichas del recurso r de territorios controlados (pregunta de dónde si hay duda) */
async function payRes(i, r, n) {
  let need = n;
  if (resCtl(i, r) < need && need - resCtl(i, r) === 1 && truequeOk(i)) {
    const k = await ask(i, 'trueque', 'Trueque de secretos: gasta 1 estratagema como 1 ' + r, G.hand[i].map(c => ({ label: 'Estratagema de valor ' + CV[c], bw: 3 - CV[c] * .1 })), { auto: false });
    if (k >= 0) { G.cdisc.push(G.hand[i].splice(k, 1)[0]); G.trueque = true; need--; log(nm(i) + ' gasta una estratagema como ' + r + '.', i); }
  }
  while (need > 0) {
    const c = ctrl(i).filter(id => G.hexes[id].r[r] > 0); if (!c.length) return false;
    const tot = sum(c.map(id => G.hexes[id].r[r]));
    let id = c[0]; if (c.length > 1 && tot > need) { const k = await ask(i, 'pay', 'Gastar ' + r + ' de…', c.map(x => ({ label: hn(x) + ' (' + G.hexes[x].r[r] + ')', hex: x, bw: -G.hexes[x].r[r] })), { auto: true }); id = c[k]; }
    G.hexes[id].r[r]--; need--;
  }
  return true;
}

/* ---------- partida ---------- */
function newGame(opts) {
  const pl = opts.players, n = pl.length;
  G = { v: 1, seed: 0, rs: 0, logN: 0, tn: 0, n, turn: 0, winner: null, phase: 'setup', log: [], seats: [], hexes: {}, prev: [], coins: [], pop: [], power: [], hand: [], missions: [], mrev: [], stars: [], cubes: [], workersMat: [], mechs: [], built: [], recruits: [], slots: [], ups: [],
    fcard: [], fvisit: [], enc: {}, cdeck: [], cdisc: [], mdeck: [], edeck: [], fpile: [], bonus: null, trueque: false, mv: null, final: null };
  Forja.seedState(G, opts.seed);
  lands().concat(Object.keys(BASE)).forEach(id => { G.hexes[id] = newHex(); });
  DATA.hexes.forEach(h => { if (h.enc) G.enc[h.id] = true; });
  const used = new Set(), facs = DATA.factions.map(f => f.id), mats = RNG.shuffle(DATA.mats.map(m => m.id));
  pl.forEach((p, i) => { const f = FAC[p.ch] && !used.has(p.ch) ? p.ch : facs.find(x => !used.has(x)); used.add(f); G.seats.push({ seat: i, name: p.name || ('Jugador ' + (i + 1)), faction: f, mat: mats[i], base: FAC[f].base }); });
  G.cdeck = RNG.shuffle(Object.keys(CV)); G.mdeck = RNG.shuffle(DATA.missions.map(m => m.id)); G.edeck = RNG.shuffle(DATA.encounters.map(e => e.id));
  G.fpile = RNG.shuffle(DATA.foundry.map(f => f.id)).slice(0, n + 1); G.bonus = RNG.pick(DATA.bonusTiles).id;
  G.seats.forEach((s, i) => {
    const m = MAT[s.mat], f = FAC[s.faction];
    G.prev.push(-1); G.coins.push(m.start.coins); G.pop.push(m.start.pop); G.power.push(f.power0); G.hand.push([]); G.missions.push([]); G.mrev.push(0);
    G.stars.push(Object.fromEntries(STARKEYS.map(k => [k, 0]))); G.cubes.push({ g: Object.fromEntries(DATA.greens.map(x => [x[0], true])), r: {} });
    G.workersMat.push(6); G.mechs.push([false, false, false, false]); G.built.push([]); G.recruits.push({}); G.slots.push([]); G.ups.push(0); G.fcard.push(null); G.fvisit.push(false);
    draw(i, f.cards0); G.missions[i] = [G.mdeck.pop(), G.mdeck.pop()];
    G.hexes[s.base].c.push(i); BASE[s.base].hexes.forEach(h => { G.hexes[h].w[i] = 1; });
  });
  G.turn = G.seats.reduce((b, s, i) => MAT[s.mat].n < MAT[G.seats[b].mat].n ? i : b, 0);
  log('Comienza la partida en el Valle del Hornero. Empieza ' + nm(G.turn) + '.');
  return G;
}
function loadGame(g) { G = g; return G; }

/* ---------- estandartes y fin ---------- */
function checkStars(i) {
  const st = G.stars[i], add = (k, msg) => { if (st[k]) return; st[k] = 1; log(nm(i) + ' coloca un estandarte: ' + msg + '.', i); H.star(i, k); H.stat(i); if (starTotal(i) >= DATA.maxStars) throw END; };
  if (G.ups[i] >= 6) add('upg', 'las 6 mejoras'); if (mechsUp(i) >= 4) add('dep', 'los 4 gigantes despiertos'); if (G.built[i].length >= 4) add('bui', 'las 4 obras'); if (Object.keys(G.recruits[i]).length >= 4) add('enl', 'los 4 aliados');
  if (G.workersMat[i] === 0) add('wrk', 'los 8 peones en el tablero'); if (G.pop[i] >= 18) add('pop', 'fama 18'); if (G.power[i] >= 16) add('pow', 'fuerza 16');
}
function addStar(i, k) {
  const cap = k === 'cmb' ? (FA(i).id === 'basalto' ? 99 : 2) : (FA(i).id === 'basalto' ? 2 : 1); if (G.stars[i][k] >= cap) return false;
  G.stars[i][k]++; log(nm(i) + ' coloca un estandarte (' + (k === 'cmb' ? 'combate' : 'misión') + ').', i); H.star(i, k); H.stat(i); if (starTotal(i) >= DATA.maxStars) throw END; return true;
}
function popBracket(i) { return DATA.popTable.find(t => G.pop[i] >= t[0] && G.pop[i] <= t[1]) || DATA.popTable[2]; }
function bonusCount(i, tile) {
  const sx = structsOf(i), t = tile || G.bonus; const uniq = f => new Set(sx.flatMap(id => NBR[id].filter(f))).size;
  if (t === 'tuneles_ady') return uniq(h => HX[h].tunnel); if (t === 'lagos_ady') return uniq(h => HX[h].t === 'L'); if (t === 'sucesos_ady') return uniq(h => HX[h].enc);
  if (t === 'tuneles_obra') return sx.filter(id => HX[id].tunnel).length; if (t === 'granjas_tundras') return sx.filter(id => 'FT'.includes(HX[id].t)).length;
  let best = 0; const set = new Set(sx); sx.forEach(id => { DIRS.slice(0, 3).forEach(([a, b]) => { let n = 1, q = HX[id].q + a, r = HX[id].r + b; while (set.has(q + ',' + r)) { n++; q += a; r += b; } best = Math.max(best, n); }); }); return best;
}
function scoreAll() {
  return G.seats.map((s, i) => { const br = popBracket(i), terr = ctrl(i).reduce((n, id) => n + (HX[id].t === 'X' ? 3 : 1), 0), res = resCtl(i), bc = bonusCount(i);
    const t = { seat: i, coins: G.coins[i], stars: starTotal(i), terr, res, bonusN: bc, fStar: starTotal(i) * br[2], fTerr: terr * br[3], fRes: Math.floor(res / 2) * br[4], fBonus: DATA.bonusTable[Math.min(bc, 8)] };
    t.total = t.coins + t.fStar + t.fTerr + t.fRes + t.fBonus; t.tie = [wBoard(i) + mechsUp(i) + G.built[i].length, G.power[i], G.pop[i], res, terr, t.stars]; return t; });
}
function cmpTie(a, b) { if (a.total !== b.total) return b.total - a.total; for (let k = 0; k < 6; k++) if (a.tie[k] !== b.tie[k]) return b.tie[k] - a.tie[k]; return 0; }
function revertPending() { // el juego acaba con combates sin resolver: las unidades que los iniciaron vuelven de donde salieron
  const mv = G.mv; if (!mv) return; const s = G.turn;
  Object.keys(mv.origin).forEach(key => { const from = mv.origin[key];
    if (key === 'c') { const at = findChar(s); if (at && enemyCM(at, s) != null) { G.hexes[at].c.splice(G.hexes[at].c.indexOf(s), 1); G.hexes[from].c.push(s); } }
    else if (key[0] === 'm') { const k = +key.slice(1), at = findMech(s, k); if (at && enemyCM(at, s) != null) { const h = G.hexes[at]; G.hexes[from].m.push(h.m.splice(h.m.findIndex(y => y.s === s && y.i === k), 1)[0]); } } });
}
async function finish() {
  revertPending(); G.mv = null; const sc = scoreAll(); sc.sort(cmpTie); G.final = sc; G.winner = sc[0].seat; G.phase = 'end';
  log('¡Fin de la partida! ' + nm(G.winner) + ' gana con ' + sc[0].total + ' monedas.', G.winner); await H.scored(sc); await H.won(G.winner);
}

/* ---------- misiones ---------- */
function missionOk(i, m) {
  const c = m.cond, cs = ctrl(i), fund = '0,0';
  switch (c.k) {
    case 'terrTipo': return cs.filter(id => HX[id].t === c.t).length >= c.n; case 'tuneles': return cs.filter(id => HX[id].tunnel).length >= c.n; case 'terr': return cs.length >= c.n; case 'recursos': return resCtl(i) >= c.n;
    case 'lagoRing': return DATA.hexes.filter(h => h.t === 'L').some(l => NBR[l.id].filter(id => owner(id) === i).length >= c.n);
    case 'fundicionFuerza': return G.hexes[fund].c.includes(i) && G.power.every(p => p <= G.power[i]);
    case 'recTipoTotal': return RESN.some(r => resCtl(i, r) >= c.n); case 'recEnUno': return cs.some(id => resAt(id) >= c.n && (!c.todos || RESN.every(r => G.hexes[id].r[r] > 0)));
    case 'monedas': return G.coins[i] >= c.n; case 'cartasCombate': return G.hand[i].length >= c.n && G.stars[i].cmb >= 1;
    case 'pacifista': return G.power[i] <= 1 && G.pop[i] >= 14; case 'belicista': return G.pop[i] <= 4 && G.power[i] >= 12 && mechsUp(i) >= 2;
    case 'escudo': return NBR[fund].some(id => workersAt(id, i) >= c.n);
    case 'loboSolo': return cs.some(id => { const h = G.hexes[id]; return h.c.includes(i) && h.m.filter(x => x.s === i).length === 1 && workersAt(id, i) === 1 && resAt(id) >= 4; });
    case 'obrasLejos': return G.built[i].length >= c.n && structsOf(i).every(id => !BASE[S(i).base].hexes.includes(id));
    case 'sinGigantes': return G.built[i].length >= 3 && G.pop[i] >= 6 && mechsUp(i) === 0;
    case 'equilibrio': return wBoard(i) >= 5 && Object.keys(G.recruits[i]).length >= 3;
    case 'diversificar': return 'VFTBM'.split('').every(t => cs.some(id => HX[id].t === t && workersAt(id, i) > 0));
    case 'obrasFila': return bonusCount(i, 'fila_obras') >= c.n;
  } return false;
}
async function missionCheck(i) {
  const cap = FA(i).id === 'basalto' ? 2 : 1; if (G.stars[i].mis >= cap || !G.missions[i].length) return;
  const ok = G.missions[i].filter(id => missionOk(i, MIS[id])); if (!ok.length) return;
  const k = await ask(i, 'mision', 'Tu misión secreta está cumplida: ¿la revelas (estandarte)?', ok.map(id => ({ label: 'Revelar «' + MIS[id].name + '»: ' + MIS[id].text, id, bw: 9 })).concat([{ label: 'No ahora', bw: 0 }]), { auto: false });
  if (k < 0 || k >= ok.length) return;
  const id = ok[k]; log(nm(i) + ' revela su misión «' + MIS[id].name + '».', i);
  const rest = FA(i).id === 'basalto' ? [id] : G.missions[i].slice(); G.missions[i] = G.missions[i].filter(x => !rest.includes(x)); G.mdeck.unshift(...rest); G.mrev[i]++; addStar(i, 'mis'); await H.sync();
}

/* ---------- gigantes, obras, mejoras, reclutas (efectos reutilizables) ---------- */
const deployHexes = i => workerHexes(i).filter(id => HX[id].t !== 'L');
async function doUpgrade(i) {
  const gs = DATA.greens.filter(x => G.cubes[i].g[x[0]]), rs = DATA.reds.filter(x => !G.cubes[i].r[x[0]] && (x[0] === 'bol' || x[0] === 'tra' || MT(i).cost[x[0]] > 1));
  if (!gs.length || !rs.length) return false;
  const a = await ask(i, 'upgG', 'Mejorar: ¿qué beneficio destapas? (retiras un cubo)', gs.map(x => ({ label: x[1], k: x[0], bw: 2 })), { auto: true }), b = await ask(i, 'upgR', 'Mejorar: ¿qué coste reduces? (pones el cubo)', rs.map(x => ({ label: x[1], k: x[0], bw: 2 })), { auto: true });
  G.cubes[i].g[gs[a][0]] = false; G.cubes[i].r[rs[b][0]] = true; G.ups[i]++; log(nm(i) + ' mejora su tablero: ' + gs[a][1] + ' y ' + rs[b][1].toLowerCase() + '.', i); await H.fx('upgrade', i); return true;
}
async function doDeploy(i, hex) {
  const f = FA(i), idx = f.mechs.map((m, k) => G.mechs[i][k] ? -1 : k).filter(k => k >= 0); if (!idx.length) return false;
  const hs = hex ? [hex] : deployHexes(i); if (!hs.length) return false;
  const a = await ask(i, 'mech', 'Despertar un gigante: elige su habilidad', idx.map(k => ({ label: f.mechs[k].name + ' — ' + f.mechs[k].text, k, bw: k === 3 ? 3 : 1 })), { auto: true }); const k = idx[a];
  const h = hs.length === 1 ? hs[0] : hs[await ask(i, 'hex', 'Despertar gigante en…', hs.map(id => ({ label: hn(id), hex: id, bw: 1 })), { auto: true })];
  G.mechs[i][k] = true; G.hexes[h].m.push({ s: i, i: k }); log(nm(i) + ' despierta un gigante (' + f.mechs[k].name + ') en ' + hn(h) + '.', i); await H.deployed(i, h); return true;
}
async function doBuild(i, hex) {
  const avail = DATA.structs.filter(s => !G.built[i].includes(s.id)); if (!avail.length) return false;
  const hs = hex ? ((G.hexes[hex].s || HX[hex].t === 'L') ? [] : [hex]) : deployHexes(i).filter(id => !G.hexes[id].s); if (!hs.length) return false;
  const a = await ask(i, 'obra', 'Edificar: elige la obra', avail.map(s => ({ label: s.name + ' — ' + s.text, id: s.id, bw: 2 })), { auto: true }); const s = avail[a];
  const h = hs.length === 1 ? hs[0] : hs[await ask(i, 'hex', 'Edificar ' + s.name + ' en…', hs.map(id => ({ label: hn(id), hex: id, bw: 1 + (HX[id].tunnel ? 1 : 0) })), { auto: true })];
  G.hexes[h].s = { s: i, k: s.id }; G.built[i].push(s.id); log(nm(i) + ' edifica ' + s.name + ' en ' + hn(h) + '.', i); await H.built(i, h); return true;
}
const bonusTxt = g => Object.keys(g).map(k => '+' + g[k] + ' ' + ({ power: 'fuerza', coin: 'moneda', pop: 'fama', cards: 'estratagema' })[k]).join(' ');
async function doEnlist(i) {
  const kinds = DATA.bottom.filter(k => !G.recruits[i][k]), free = DATA.onetime.filter(o => !G.slots[i].includes(o.id)); if (!kinds.length) return false;
  const a = await ask(i, 'aliado', 'Reclutar: ¿de qué sección sale el aliado? (bono cuando tú o tus vecinos hagáis esa acción)', kinds.map(k => ({ label: DATA.actions[k].name + ' → ' + bonusTxt(DATA.allyBonus[k]), k, bw: 2 })), { auto: true });
  const b = await ask(i, 'bono1', 'Bono único inmediato del aliado', free.map(o => ({ label: o.name, id: o.id, bw: o.id === 'cards' ? 1 : 2 })), { auto: true });
  G.recruits[i][kinds[a]] = true; G.slots[i].push(free[b].id); gain(i, free[b].gain); log(nm(i) + ' recluta un aliado (' + DATA.actions[kinds[a]].name + ') y gana ' + free[b].name + '.', i); await H.fx('ally', i); return true;
}

/* ---------- ganancias de sucesos y oficios ---------- */
async function applyGain(i, g, hex) {
  gain(i, g);
  if (hex) RESN.forEach(r => { if (g[r]) G.hexes[hex].r[r] += g[r]; });
  if (g.peon && hex) { for (let k = 0; k < g.peon && G.workersMat[i] > 0; k++) { G.workersMat[i]--; G.hexes[hex].w[i] = (G.hexes[hex].w[i] || 0) + 1; } }
  if (g.any) {
    let h = hex; if (!h) { const hs = workerHexes(i); if (!hs.length) return; h = hs[hs.length > 1 ? await ask(i, 'hex', 'Coloca los recursos en…', hs.map(id => ({ label: hn(id), hex: id, bw: 1 })), { auto: true }) : 0]; }
    for (let k = 0; k < g.any; k++) { const a = await ask(i, 'recurso', 'Elige un recurso (' + (k + 1) + '/' + g.any + ')', DATA.resources.map(r => ({ label: r.icon + ' ' + r.name, r: r.id, bw: 1 + (r.id === 'metal' ? 1 : 0) })), { auto: false }); G.hexes[h].r[RESN[a]]++; }
  }
  if (g.gigante) await doDeploy(i, hex && HX[hex].t !== 'L' ? hex : null); if (g.obra) await doBuild(i, hex); if (g.mejora) await doUpgrade(i); if (g.aliado) await doEnlist(i);
  checkStars(i);
}
const costTxt = c => Object.keys(c).map(k => c[k] + ' ' + ({ coin: 'moneda(s)', pop: 'fama', power: 'fuerza' })[k]).join(' + ');
const gainTxt = g => Object.keys(g).map(k => (({ coin: '+' + g[k] + ' moneda(s)', pop: '+' + g[k] + ' fama', power: '+' + g[k] + ' fuerza', cards: '+' + g[k] + ' estratagema(s)', peon: g[k] + ' peón', gigante: 'un gigante', obra: 'una obra', mejora: 'una mejora', aliado: 'un aliado', any: g[k] + ' recursos a elegir' })[k]) || ('+' + g[k] + ' ' + k)).join(', ');

/* ---------- sucesos y Fundición ---------- */
async function encounter(i, hex) {
  const id = G.edeck.shift(); G.edeck.push(id); const e = ENC[id]; G.enc[hex] = false; log(nm(i) + ' vive un suceso: «' + e.name + '».', i); await H.encounter(i, id, hex);
  const max = FA(i).ability.id === 'caminos' ? 2 : 1; const taken = [];
  for (let n = 0; n < max; n++) {
    const opts = e.options.map((o, k) => ({ label: o.label + ' [' + (costTxt(o.cost) || 'gratis') + ' → ' + gainTxt(o.gain) + ']', k, disabled: taken.includes(k) || !canAfford(i, o.cost), bw: o.cost.pop ? 1 : 3 + (o.gain.any || 0) * .3 }));
    if (n > 0) opts.push({ label: 'No elegir una segunda opción', bw: 0.5 });
    const k = await ask(i, 'suceso', e.name + ': elige una opción' + (n ? ' (segunda)' : ''), opts, { auto: false, extra: { card: id } }); if (k < 0 || k >= e.options.length) break;
    const o = e.options[k]; taken.push(k); spend(i, o.cost); log(nm(i) + ' elige: ' + o.label + '.', i); await applyGain(i, o.gain, hex);
  }
  await H.sync();
}
async function visitFoundry(i) {
  if (G.fvisit[i] || findChar(i) !== '0,0') return; G.fvisit[i] = true; if (!G.fpile.length) return;
  const k = await ask(i, 'oficio', 'Fundición Madre: elige tu carta de oficio (permanente)', G.fpile.map(id => ({ label: FND[id].name + ' — ' + FND[id].text + ' · Abajo: Marchar 1 unidad hasta 2 veces', id, bw: 2 })), { auto: false });
  const id = G.fpile.splice(k, 1)[0]; G.fcard[i] = id; log(nm(i) + ' toma el oficio «' + FND[id].name + '».', i); await H.fx('foundry', i);
}

/* ---------- movimiento ---------- */
const lakeOK = i => hasMA(i, 'inmersion') || hasMA(i, 'orilla');
function canCross(i, u, from, to) {
  if (!RIVER.has(rk(from, to))) return true; const t = HX[to].t; if (t === 'L') return false;
  if (u.t === 'w') return FA(i).ability.id === 'nadadores';
  return G.mechs[i][0] && FA(i).mechs[0].vado.includes(t);
}
function stepsOf(i, u, from) { // destinos a 1 paso desde `from` (sin reglas de parada)
  const out = new Set(), cm = u.t !== 'w';
  if (isBase(from)) BASE[from].hexes.forEach(h => out.add(h)); else NBR[from].forEach(h => { if (canCross(i, u, from, h)) out.add(h); });
  if (cm && !isBase(from)) {
    const tunnelish = id => HX[id].tunnel || (G.hexes[id].s && G.hexes[id].s.s === i && G.hexes[id].s.k === 'galeria');
    if (tunnelish(from)) DATA.hexes.forEach(h => { if (tunnelish(h.id) && h.id !== from) out.add(h.id); });
    if (hasMA(i, 'socavon')) { const mt = id => HX[id].t === 'M' && owner(id) === i; if (mt(from) || HX[from].tunnel) DATA.hexes.forEach(h => { if ((mt(h.id) || h.tunnel) && h.id !== from) out.add(h.id); }); }
    if (hasMA(i, 'corredor')) { const vt = id => (HX[id].t === 'V' && owner(id) === i) || HX[id].t === 'X'; if (vt(from)) DATA.hexes.forEach(h => { if (vt(h.id) && h.id !== from) out.add(h.id); }); }
  }
  if (cm && hasMA(i, 'travesia')) DATA.bases.forEach(b => { if (b.id !== from && (b.id === S(i).base || !G.seats.some(s => s.base === b.id))) out.add(b.id); });
  return [...out];
}
function enterOK(i, u, to, from) {
  if (isBase(to)) return u.t !== 'w' && hasMA(i, 'travesia');
  const cm = u.t !== 'w'; if (HX[to].t === 'L' && (!cm || !lakeOK(i))) return false;
  if (!cm) { if (enemyCM(to, i) != null || enemyW(to, i) != null) return false; if (!isBase(from) && enemyCM(from, i) != null) return false; }
  return true;
}
const stopsAt = (i, u, to) => !isBase(to) && u.t !== 'w' && (enemyCM(to, i) != null || enemyW(to, i) != null || (u.t === 'c' && !!G.enc[to]));
function reach(i, u, from, range) {
  const out = new Set(), seen = { [from]: range }, q = [[from, range]];
  while (q.length) { const [h, lf] = q.shift(); if (lf <= 0) continue;
    for (const to of stepsOf(i, u, h)) { if (!enterOK(i, u, to, h)) continue; out.add(to); if (stopsAt(i, u, to)) continue; if ((seen[to] == null ? -1 : seen[to]) < lf - 1) { seen[to] = lf - 1; q.push([to, lf - 1]); } } }
  out.delete(from); return [...out];
}
const rangeOf = (i, u, one2) => (one2 ? 2 : 1) + (u.t !== 'w' && hasMA(i, 'zancada') ? 1 : 0);
function listUnits(i, one2) {
  const mv = G.mv, out = [];
  const c = findChar(i); if (c && !mv.done.c) out.push({ t: 'c', at: c, key: 'c' });
  FA(i).mechs.forEach((m, k) => { if (!G.mechs[i][k]) return; const at = findMech(i, k); if (at && !mv.done['m' + k]) out.push({ t: 'm', k, at, key: 'm' + k }); });
  hxAll().forEach(id => { const n = workersAt(id, i) - (mv.wm[id] || 0); if (n > 0) out.push({ t: 'w', at: id, key: 'w@' + id }); });
  return out.map(u => Object.assign(u, { dests: reach(i, u, u.at, rangeOf(i, u, one2)) })).filter(u => u.dests.length);
}
const unitLabel = u => ({ c: 'Enviado', m: 'Gigante', w: 'Peón' })[u.t] + ' en ' + hn(u.at);
async function moveUnit(i, u, to) {
  const from = u.at, A = G.hexes[from], B = G.hexes[to], mv = G.mv; let carryW = 0, carryR = null;
  const canCarry = HX[to] && HX[to].t !== 'L' && !isBase(to);
  if (canCarry && resAt(from) > 0 && !isBase(from)) {
    const o = [{ label: 'No llevar recursos', bw: 2 }, { label: 'Llevar todos los recursos (' + resAt(from) + ')', bw: 1 }].concat(RESN.filter(r => A.r[r] > 0).map(r => ({ label: 'Llevar solo ' + r + ' (' + A.r[r] + ')', r, bw: .5 })));
    const k = await ask(i, 'carga', 'Recursos que lleva la unidad', o, { auto: false }); carryR = k <= 0 ? null : k === 1 ? 'all' : o[k].r;
  }
  if (u.t === 'm' && canCarry && workersAt(from, i) > 0) { const n = workersAt(from, i); const o = Array.from({ length: n + 1 }, (_, k) => ({ label: k ? 'Llevar ' + k + ' peón(es)' : 'No llevar peones', n: k, bw: k === 0 ? 2 : 1 })); const k = await ask(i, 'cargaW', 'Peones que transporta el gigante', o, { auto: false }); carryW = k < 0 ? 0 : k; }
  if (u.t === 'c') { A.c.splice(A.c.indexOf(i), 1); B.c.push(i); } else if (u.t === 'm') { B.m.push(A.m.splice(A.m.findIndex(x => x.s === i && x.i === u.k), 1)[0]); } else { A.w[i]--; B.w[i] = (B.w[i] || 0) + 1; mv.wm[from] = Math.min(mv.wm[from] || 0, A.w[i]); mv.wm[to] = (mv.wm[to] || 0) + 1; }
  if (carryR) RESN.forEach(r => { if (carryR === 'all' || carryR === r) { B.r[r] += A.r[r]; A.r[r] = 0; } });
  if (carryW) { A.w[i] -= carryW; B.w[i] = (B.w[i] || 0) + carryW; mv.wm[from] = Math.min(mv.wm[from] || 0, A.w[i]); }
  if (!mv.origin[u.key]) mv.origin[u.key] = from; mv.done[u.key] = true; if (u.t === 'c') mv.charTo = to;
  log(nm(i) + ' mueve ' + unitLabel(u).toLowerCase() + ' a ' + hn(to) + '.', i); await H.moved(i, u.t, from, to);
  if (u.t !== 'w' && !isBase(to) && enemyCM(to, i) == null) { const ow = enemyW(to, i); if (ow != null) { const n = B.w[ow]; B.w[ow] = 0; G.hexes[S(ow).base].w[ow] = (G.hexes[S(ow).base].w[ow] || 0) + n; G.pop[i] = clamp(G.pop[i] - n, 0, 18); log(nm(i) + ' expulsa a ' + n + ' peón(es) de ' + nm(ow) + ' y pierde ' + n + ' de fama.', i); H.stat(i); } }
}
async function actMove(i, nUnits, one2) {
  G.mv = { done: {}, wm: {}, origin: {}, charTo: null }; let n = 0;
  while (n < nUnits) {
    const us = listUnits(i, one2); if (!us.length) break;
    const o = us.map((u, k) => ({ label: unitLabel(u) + ' (' + u.dests.length + ' destinos)', k, unit: u.t, from: u.at, bw: u.t === 'w' ? 1.5 : 2 })); o.push({ label: n ? 'Terminar de marchar' : 'No mover', bw: n ? 1.2 : .2 });
    if (!n && !one2) o.push({ label: 'Ganar 1 moneda en vez de marchar', coin: true, bw: .9 });
    const a = await ask(i, 'unidad', 'Marchar: elige la unidad ' + (n + 1) + ' de ' + nUnits, o, { auto: false });
    if (a < 0 || a === us.length) break; if (o[a].coin) { gain(i, { coin: 1 }); log(nm(i) + ' gana 1 moneda en vez de marchar.', i); G.mv = null; return; }
    const u = us[a]; const d = await ask(i, 'destino', 'Destino del ' + unitLabel(u).toLowerCase(), u.dests.map(id => ({ label: hn(id) + (enemyCM(id, i) != null ? ' ⚔' : enemyW(id, i) != null ? ' (expulsa peones)' : '') + (G.enc[id] && u.t === 'c' ? ' ✦' : ''), hex: id,
      bw: 1 + (enemyCM(id, i) != null ? -.5 : 0) + (u.t === 'c' && G.enc[id] ? 2 : 0) + (!isBase(id) && HX[id].t === 'X' && u.t === 'c' ? 3 : 0) + (u.t === 'w' && !isBase(id) ? ({ F: 1, M: 1.5, B: 1, T: 1, V: 2, L: 0, X: 0 })[HX[id].t] + (workersAt(id, i) ? -.5 : .5) : 0) })), { auto: false, extra: { unit: u.t, from: u.at } });
    await moveUnit(i, u, u.dests[d]); n++;
  }
  await resolveCombats(i);
  const c = findChar(i); if (G.mv.charTo && c === G.mv.charTo && G.enc[c]) await encounter(i, c);
  await visitFoundry(i); G.mv = null;
}

/* ---------- combate ---------- */
const nUnitsCM = (id, s) => { const h = G.hexes[id]; return (h.c.includes(s) ? 1 : 0) + h.m.filter(x => x.s === s).length; };
async function resolveCombats(i) {
  for (;;) {
    const hs = lands().filter(id => hasCM(id, i) && enemyCM(id, i) != null); if (!hs.length) return;
    let id = hs[0]; if (hs.length > 1) { const k = await ask(i, 'orden', 'Varios combates: elige cuál se resuelve primero', hs.map(x => ({ label: hn(x) + ' contra ' + nm(enemyCM(x, i)), hex: x, bw: 1 })), { auto: true }); id = hs[k]; }
    await combat(id, i, enemyCM(id, i));
  }
}
function sendHome(id, s) {
  const h = G.hexes[id], b = G.hexes[S(s).base]; if (h.c.includes(s)) { h.c.splice(h.c.indexOf(s), 1); b.c.push(s); }
  h.m.filter(x => x.s === s).forEach(x => { h.m.splice(h.m.indexOf(x), 1); b.m.push(x); }); if (h.w[s]) { b.w[s] = (b.w[s] || 0) + h.w[s]; h.w[s] = 0; }
}
async function combat(id, a, d) {
  log('¡Combate en ' + hn(id) + ': ' + nm(a) + ' ataca a ' + nm(d) + '!', a); await H.fx('combatStart', a, d, id);
  const pre = async (x, y) => {
    const tun = HX[id].tunnel || (G.hexes[id].s && G.hexes[id].s.s === x && G.hexes[id].s.k === 'galeria');
    if (hasMA(x, 'desarme') && tun) { G.power[y] = Math.max(0, G.power[y] - 2); log(nm(x) + ' desarma a ' + nm(y) + ': pierde 2 de fuerza.', x); }
    if (hasMA(x, 'artilleria') && G.power[x] >= 1) { const k = await ask(x, 'arti', 'Artillería: ¿pagas 1 fuerza para que ' + nm(y) + ' pierda 2?', [{ label: 'Sí, disparar', bw: G.power[x] >= 4 ? 3 : 0 }, { label: 'No', bw: 1 }], { auto: false }); if (k === 0) { G.power[x]--; G.power[y] = Math.max(0, G.power[y] - 2); log(nm(x) + ' dispara artillería: ' + nm(y) + ' pierde 2 de fuerza.', x); } }
    if (hasMA(x, 'espionaje') && G.hand[y].length) { const c = G.hand[y].splice(rnd(G.hand[y].length), 1)[0]; G.hand[x].push(c); log(nm(x) + ' roba una estratagema a ' + nm(y) + '.', x); }
    H.stat(x); H.stat(y);
  };
  await pre(a, d); await pre(d, a);
  const dial = s => H.combatDial(s, { max: Math.min(7, G.power[s]), ncards: Math.min(nUnitsCM(id, s) + (hasMA(s, 'leva') && workersAt(id, s) > 0 ? 1 : 0), G.hand[s].length), hand: G.hand[s].slice(), hex: id, vs: s === a ? d : a, att: s === a });
  const da = await dial(a), dd = await dial(d);
  const tot = x => x.power + sum(x.cards.map(c => CV[c]));
  const ta = tot(da), td = tot(dd), winner = ta >= td ? a : d, loser = winner === a ? d : a;
  G.power[a] -= da.power; G.power[d] -= dd.power; [[a, da], [d, dd]].forEach(([s, x]) => x.cards.forEach(c => { G.hand[s].splice(G.hand[s].indexOf(c), 1); G.cdisc.push(c); }));
  log('Revelan: ' + nm(a) + ' ' + da.power + (da.cards.length ? '+' + da.cards.map(c => CV[c]).join('+') : '') + ' = ' + ta + ' · ' + nm(d) + ' ' + dd.power + (dd.cards.length ? '+' + dd.cards.map(c => CV[c]).join('+') : '') + ' = ' + td + '. Gana ' + nm(winner) + '.', winner);
  await H.combat({ hex: id, a, d, pa: da.power, pd: dd.power, ca: da.cards.map(c => CV[c]), cd: dd.cards.map(c => CV[c]), ta, td, winner });
  const sh = loser === a ? da : dd, shown = sh.power > 0 || sh.cards.length > 0;
  const lw = workersAt(id, loser); sendHome(id, loser); if (shown) draw(loser, 1);
  if (winner === a && lw && !hasMA(a, 'hermandad')) { G.pop[a] = clamp(G.pop[a] - lw, 0, 18); log(nm(a) + ' pierde ' + lw + ' de fama por los peones expulsados.', a); }
  H.stat(a); H.stat(d); await H.sync();
  addStar(winner, 'cmb'); checkStars(winner);
  if (G.enc[id] && G.hexes[id].c.includes(winner)) await encounter(winner, id);
}

/* ---------- acciones superiores ---------- */
const topKindOf = (i, sec) => sec === 4 ? 'oficio' : MT(i).top[sec];
const botKindOf = (i, sec) => sec === 4 ? 'mov2' : DATA.bottom[sec];
const topName = (i, k) => k === 'oficio' ? FND[G.fcard[i]].name : DATA.actions[k].name;
const topCost = (i, kind) => kind === 'bol' || kind === 'tra' ? { coin: costOf(i, kind) } : kind === 'pro' ? { [MT(i).prodType]: prodAmt(i) } : kind === 'oficio' ? FND[G.fcard[i]].cost : {};
const topPossible = (i, kind) => canAfford(i, topCost(i, kind)) && (kind !== 'tra' || workerHexes(i).length > 0) && (kind !== 'pro' || workerHexes(i).length > 0 || !!structOf(i, 'aserradero'));
async function actBolster(i) {
  const pw = 2 + (greenOn(i, 'bol') ? 1 : 0), cd = 1 + (greenOn(i, 'bol') ? 1 : 0);
  const k = await ask(i, 'bol', 'Reforzar: elige el beneficio', [{ label: '+' + pw + ' fuerza', bw: G.power[i] < 10 ? 3 : 1 }, { label: 'Robar ' + cd + ' estratagema(s)', bw: G.hand[i].length < 3 ? 2.5 : 1 }], { auto: false });
  gain(i, k === 0 ? { power: pw } : { cards: cd }); if (G.built[i].includes('obelisco')) gain(i, { pop: 1 }); log(nm(i) + ' refuerza su posición.', i);
}
async function actTrade(i) {
  const n = 2 + (greenOn(i, 'tra') ? 1 : 0); const k = await ask(i, 'tra', 'Comerciar: elige el beneficio', [{ label: n + ' recursos a elegir', bw: 3 }, { label: '+1 fama', bw: 1 }], { auto: false });
  if (k === 0) { const hs = workerHexes(i); const h = hs[hs.length > 1 ? await ask(i, 'hex', 'Coloca los recursos en…', hs.map(id => ({ label: hn(id), hex: id, bw: 1 })), { auto: true }) : 0]; await applyGain(i, { any: n }, h); } else gain(i, { pop: 1 });
  if (G.built[i].includes('taller')) gain(i, { power: 1 }); log(nm(i) + ' comercia.', i);
}
async function actProduce(i) {
  const nt = 2 + (greenOn(i, 'pro') ? 1 : 0), chosen = [], asr = structOf(i, 'aserradero');
  spend(i, topCost(i, 'pro'));
  for (let k = 0; k < nt; k++) {
    const hs = workerHexes(i).filter(id => !chosen.includes(id) && HX[id].t !== 'X' && HX[id].t !== 'L'); if (!hs.length) break;
    const o = hs.map(id => ({ label: hn(id) + ' — ' + workersAt(id, i) + ' peón(es)' + (id === asr ? ' + Aserradero' : ''), hex: id, bw: workersAt(id, i) + (HX[id].t === 'V' && G.workersMat[i] > 0 ? 2 : 0) })); o.push({ label: 'Listo', bw: k ? .3 : -9 });
    const a = await ask(i, 'prodHex', 'Producir: elige el territorio ' + (k + 1) + ' de ' + nt, o, { auto: false }); if (a < 0 || a === hs.length) break; chosen.push(hs[a]);
  }
  const targets = chosen.slice(); if (asr && HX[asr].t !== 'X' && !targets.includes(asr)) targets.push(asr);
  for (const id of targets) { const t = HX[id].t, n = workersAt(id, i) + (id === asr ? 1 : 0); if (t === 'V') { for (let k = 0; k < n && G.workersMat[i] > 0; k++) { G.workersMat[i]--; G.hexes[id].w[i] = (G.hexes[id].w[i] || 0) + 1; } } else if (DATA.terrain[t].res) G.hexes[id].r[DATA.terrain[t].res] += n; }
  log(nm(i) + ' produce en ' + targets.map(hn).join(' y ') + '.', i); await H.produced(i, targets);
}
async function doTop(i, sec) {
  const kind = topKindOf(i, sec);
  if (kind === 'mov') return actMove(i, 2 + (greenOn(i, 'mov') ? 1 : 0), false);
  if (kind === 'pro') return actProduce(i);
  spend(i, topCost(i, kind));
  if (kind === 'oficio') { const f = FND[G.fcard[i]];
    if (f.opts) { const k = await ask(i, 'ofop', f.name + ': elige la acción', f.opts.map(x => ({ label: DATA.actions[x].name, x, bw: 2 })).concat([{ label: 'Ninguna', bw: 0 }]), { auto: false }); if (k >= 0 && k < f.opts.length) await bottomEffect(i, f.opts[k]); }
    else await applyGain(i, f.gain, null);
    return; }
  if (kind === 'bol') return actBolster(i); if (kind === 'tra') return actTrade(i);
}

/* ---------- acciones inferiores ---------- */
const bottomEffect = (i, k) => k === 'upg' ? doUpgrade(i) : k === 'dep' ? doDeploy(i) : k === 'bui' ? doBuild(i) : doEnlist(i);
const botPay = (i, k) => ({ r: DATA.actions[k].pay, n: costOf(i, k) });
const botOk = (i, k) => { if (k === 'mov2') return true; const p = botPay(i, k); return canRes(i, p.r, p.n); };
async function doBottom(i, sec) {
  const k = botKindOf(i, sec);
  if (k === 'mov2') { await actMove(i, 1, true); return; }
  const p = botPay(i, k); await payRes(i, p.r, p.n); gain(i, { coin: coinGain(i, k) }); log(nm(i) + ' hace «' + DATA.actions[k].name + '».', i);
  await bottomEffect(i, k); await H.fx('bottom', i, k);
  const seq = [i, left(i), right(i)].filter((x, n, arr) => arr.indexOf(x) === n);
  for (const j of seq) { if (G.recruits[j][k]) { gain(j, DATA.allyBonus[k]); log(nm(j) + ' cobra el bono de su aliado (' + bonusTxt(DATA.allyBonus[k]) + ').', j); await H.bonus(j, k); } }
  seq.forEach(j => checkStars(j));
}

/* ---------- turno ---------- */
function secLabel(i, sec) {
  const tk = topKindOf(i, sec), bk = botKindOf(i, sec);
  if (sec === 4) { const f = FND[G.fcard[i]]; return '🏭 ' + f.name + ' (' + (costTxt(f.cost) || 'gratis') + ') / 🥾 Marchar 1 unidad ×2'; }
  const tcs = costTxt(topCost(i, tk));
  return DATA.actions[tk].icon + ' ' + DATA.actions[tk].name + (tcs ? ' (' + tcs + ')' : '') + ' / ' + DATA.actions[bk].icon + ' ' + DATA.actions[bk].name + ' (' + costOf(i, bk) + ' ' + DATA.resources.find(r => r.id === DATA.actions[bk].pay).short + ')';
}
async function playTurn() { try { await turn(); } catch (e) { if (e === END) { await finish(); return; } throw e; } }
async function turn() {
  const i = G.turn; G.tn++; G.phase = 'turn'; G.trueque = false; await H.turnStart(i);
  const secs = [0, 1, 2, 3].concat(G.fcard[i] ? [4] : []);
  const ob = secs.map(s => ({ label: secLabel(i, s), sec: s, disabled: s === G.prev[i] && FA(i).ability.id !== 'sintregua', bw: (topPossible(i, topKindOf(i, s)) ? 2 : 0) + (botOk(i, botKindOf(i, s)) ? 3 : 0) + (s === 4 ? 1 : 0) }));
  const a = await ask(i, 'seccion', 'Tu turno: elige la sección de tu tablero', ob, { auto: false }); const sec = ob[a].sec; G.prev[i] = sec; const tk = topKindOf(i, sec);
  log(nm(i) + ' elige: ' + topName(i, tk) + ' / ' + (sec === 4 ? 'Marchar' : DATA.actions[botKindOf(i, sec)].name) + '.', i);
  if (topPossible(i, tk)) { const k = await ask(i, 'top', 'Acción de arriba: ' + topName(i, tk), [{ label: 'Hacerla', bw: 6 }, { label: 'Omitirla', bw: 0 }], { auto: false }); if (k === 0) await doTop(i, sec); }
  await missionCheck(i); checkStars(i);
  const bk = botKindOf(i, sec);
  if (botOk(i, bk)) { const k = await ask(i, 'bottom', 'Acción de abajo: ' + (bk === 'mov2' ? 'Marchar 1 unidad hasta 2 veces' : DATA.actions[bk].name), [{ label: 'Hacerla', bw: 6 }, { label: 'Omitirla', bw: 0 }], { auto: false }); if (k === 0) await doBottom(i, sec); }
  await missionCheck(i); checkStars(i);
  G.turn = (i + 1) % G.n; await H.sync();
}

/* ---------- invariantes ---------- */
function checkInvariants(atStart) {
  const e = [], seen = new Set();
  G.seats.forEach((s, i) => {
    if (wBoard(i) + G.workersMat[i] !== 8) e.push(nm(i) + ': peones ' + (wBoard(i) + G.workersMat[i]) + ' ≠ 8');
    const ms = hxAll().reduce((n, id) => n + G.hexes[id].m.filter(x => x.s === i).length, 0); if (ms !== mechsUp(i)) e.push(nm(i) + ': gigantes en el mapa ' + ms + ' ≠ despiertos ' + mechsUp(i));
    const ch = hxAll().filter(id => G.hexes[id].c.includes(i)).length; if (ch !== 1) e.push(nm(i) + ': enviados ' + ch);
    if (structsOf(i).length !== G.built[i].length) e.push(nm(i) + ': obras en mapa ≠ construidas');
    if (G.coins[i] < 0 || G.pop[i] < 0 || G.pop[i] > 18 || G.power[i] < 0 || G.power[i] > 16) e.push(nm(i) + ': pista fuera de rango');
    if (starTotal(i) > DATA.maxStars) e.push(nm(i) + ': más de 6 estandartes'); if (G.ups[i] > 6) e.push('mejoras > 6'); if (G.stars[i].cmb > 2 && FA(i).id !== 'basalto') e.push('estandartes de combate > 2');
    G.hand[i].concat(G.missions[i]).forEach(c => { if (seen.has(c)) e.push('carta repetida ' + c); seen.add(c); });
  });
  hxAll().forEach(id => { const h = G.hexes[id]; if (h.s && (HX[id].t === 'L' || isBase(id))) e.push('obra en lago/base ' + id); RESN.forEach(r => { if (h.r[r] < 0) e.push('recurso negativo'); }); if (isBase(id) && resAt(id)) e.push('recursos en base'); });
  const cards = G.cdeck.length + G.cdisc.length + sum(G.hand.map(h => h.length)); if (cards !== 42) e.push('estratagemas ' + cards + ' ≠ 42');
  return e;
}

/* ---------- vista privada (red) ---------- */
function snapshot(g, seat) {
  const o = Forja.privateView(g, seat, {}), own = i => i === seat || g.winner != null;
  o.coins = g.coins.map((c, i) => own(i) ? c : null); o.handN = g.hand.map(h => h.length); o.hand = g.hand.map((h, i) => own(i) ? h : []);
  o.missions = g.missions.map((m, i) => own(i) ? m : []); o.missN = g.missions.map(m => m.length);
  o.deckN = g.cdeck.length; o.cdeck = []; o.mdeck = []; o.edeck = []; o.fpileN = g.fpile.length; o.fpile = []; return o;
}
const API = { owner, ctrl, reach, listUnits, scoreAll, bonusCount, missionOk, popBracket, costOf, topCost, topPossible, botOk, enemyCM, snapshot, HX, NBR, FAC, CV, ENC, MIS, FND, MAT, hn, hasMA, starTotal, structsOf, findChar, findMech, resAt, resCtl, workersAt, wBoard, mechsUp, secLabel, coinGain, prodAmt, canRes, deployHexes, newHex, combat, encounter, doBottom, doTop, checkStars, addStar, gain, sendHome, draw, finish, END, costTxt, gainTxt, topKindOf, botKindOf, greenOn, redOn };
Forja.defineGame({
  id: 'cordillera-de-vapor', name: 'Cordillera de Vapor', players: [2, 5], port: 5470,
  characters: DATA.characters, lobbyOptions: [],
  newGame, loadGame, getG: () => G, playTurn, checkInvariants, H, DATA, API,
  net: { fire: ['stat', 'sync', 'fx', 'moved', 'produced', 'built', 'deployed', 'star', 'encounter', 'bonus', 'scored'], timed: ['turnStart', 'combat', 'won'], inter: {}, noop: [], actions: {}, snapshot }
});
