/* =====================================================================
   Delta de Juncos — núcleo de reglas (lógica pura, Node + navegador). Ver CONTRACT.md / REGLAS.md.
   Mapa, dominio, piezas, cartas, fabricación, combate, puntos y preguntas al anfitrión.
   Las facciones viven en fac_*.js y se registran en R.FR (Forja.factions). Todo azar sale de RNG (G.seed/G.rs).
   ===================================================================== */
let G = null;
const RNG = Forja.rng(() => G);
let CARDS = null;
const R = { hooks: {}, FR: Forja.factions.make() };
const CD = {}; DATA.cards.forEach(c => { CD[c.id] = c; });
const CL = {}; DATA.map.clearings.forEach(c => { CL[c.id] = c; });
const ADJ = {}, RIVER = new Set(); DATA.map.clearings.forEach(c => { ADJ[c.id] = []; });
DATA.map.paths.forEach(([a, b]) => { ADJ[a].push(b); ADJ[b].push(a); });
DATA.map.rivers.forEach(([a, b]) => { RIVER.add(a + '|' + b); RIVER.add(b + '|' + a); });
const JUN = {}; DATA.map.juncales.forEach(j => { JUN[j.id] = j; });
const isInt = Number.isInteger;
const P = i => G.players[i];
const FAC = id => DATA.factions[id];
const seatOf = f => { const p = G.players.find(q => q.ch === f); return p ? p.i : -1; };
const facOf = seat => G.players[seat].ch;
const FS = seat => G.fac[seat];
const SUITN = s => (s === '*' ? 'comodín' : DATA.suits[s].name.toLowerCase());
const BUILD_TYPES = f => Object.keys(DATA.factions[f].buildings || {});
const WIN = () => (G && G.opts && G.opts.win) || DATA.win;

/* ---------- registro y crónica ---------- */
function log(msg, seat) { return Forja.log.add(G, H, msg, seat); }
const nm = seat => P(seat).name + ' (' + FAC(P(seat).ch).short + ')';

/* ---------- uso único por turno ---------- */
function once(seat, key) { const u = G.tf.used; const k = seat + ':' + key; if (u[k]) return false; u[k] = 1; return true; }
const usedOnce = (seat, key) => !!G.tf.used[seat + ':' + key];

/* ---------- cartas ---------- */
function draw(seat, n) { const got = CARDS.drawN('main', n); got.forEach(c => P(seat).hand.push(c)); return got.length; }
const crafted = (seat, fx) => P(seat).crafted.some(c => CD[c.id].fx === fx);
const handLimit = seat => (crafted(seat, 'stockpile') ? DATA.handLimit + 1 : DATA.handLimit);
const cardName = c => CD[c.id].name;
function suitMatches(c, suit) { const s = CD[c.id].suit; return s === '*' || s === suit; }
const handCards = (seat, pred) => P(seat).hand.map((c, k) => ({ c, k })).filter(x => !pred || pred(x.c));
async function discardTo(seat) {
  const p = P(seat);
  while (p.hand.length > handLimit(seat)) {
    const n = p.hand.length - handLimit(seat);
    const ix = await H.pickCards(seat, { prompt: 'Descarta ' + n + ' carta(s) hasta tu límite de mano', cards: p.hand.slice(), min: n, max: n });
    ix.slice().sort((a, b) => b - a).forEach(i => CARDS.discard(p.hand.splice(i, 1)[0])); log(p.name + ' descarta ' + n + ' carta(s).', seat);
  }
}

/* ---------- puntos y victoria ---------- */
function score(seat, n, why) {
  if (!n || G.winner != null) return;
  const p = P(seat); p.vp = Math.max(0, p.vp + n); log(nm(seat) + (n > 0 ? ' gana ' : ' pierde ') + Math.abs(n) + ' punto(s)' + (why ? ' (' + why + ')' : '') + '.', seat);
  H.scored(seat, n, why || '');
  if (p.vp >= WIN()) { G.winner = seat; G.endReason = '30'; log(nm(seat) + ' llega a ' + WIN() + ' puntos.', seat); }
}

/* ---------- piezas ---------- */
const warr = (f, cid) => G.cl[cid].w[f] || 0;
const totalW = f => Object.keys(G.cl).reduce((s, c) => s + warr(f, c), 0);
const slotsUsed = cid => G.cl[cid].b.length + (G.cl[cid].ruin ? 1 : 0);
const slotsFree = cid => CL[cid].slots - slotsUsed(cid);
const hasB = (f, cid, t) => G.cl[cid].b.some(b => b.f === f && (!t || b.t === t));
const countB = (f, t) => Object.keys(G.cl).reduce((s, c) => s + G.cl[c].b.filter(b => b.f === f && (!t || b.t === t)).length, 0);
const hasTok = (f, cid, t) => G.cl[cid].k.some(k => k.f === f && (!t || k.t === t));
const countTok = (f, t) => Object.keys(G.cl).reduce((s, c) => s + G.cl[c].k.filter(k => k.f === f && (!t || k.t === t)).length, 0);
const blockedByCasa = (f, cid) => f !== 'gremio' && hasTok('gremio', cid, 'casa');
function place(f, cid, n) {
  if (f === 'peregrino' || blockedByCasa(f, cid)) return 0; n = Math.min(n, G.sup[f]); if (n <= 0) return 0;
  G.sup[f] -= n; G.cl[cid].w[f] = warr(f, cid) + n; return n;
}
async function removeW(f, cid, n, by) {
  const have = warr(f, cid); n = Math.min(n, have); if (n <= 0) return 0;
  G.cl[cid].w[f] = have - n; if (!G.cl[cid].w[f]) delete G.cl[cid].w[f]; G.sup[f] += n; H.removed(cid, f, 'guerrero', n);
  if (R.hooks.afterLoss) await R.hooks.afterLoss(f, cid, n, by); return n;
}
function addBuilding(f, cid, t) { G.cl[cid].b.push({ f, t }); H.built(cid, f, t); }
function removeBuilding(cid, i) { const b = G.cl[cid].b.splice(i, 1)[0]; H.removed(cid, b.f, b.t, 1); if (R.hooks.onBuildingRemoved) R.hooks.onBuildingRemoved(b, cid); return b; }
function removeToken(cid, i) { const k = G.cl[cid].k.splice(i, 1)[0]; H.removed(cid, k.f, k.t, 1); if (R.hooks.onTokenRemoved) R.hooks.onTokenRemoved(k, cid); return k; }
/** Quita una pieza que no es guerrero (edificio o ficha) de la facción f en cid; devuelve true si había. */
function removeNonWarrior(f, cid) {
  const bi = G.cl[cid].b.findIndex(b => b.f === f); if (bi >= 0) { removeBuilding(cid, bi); return true; }
  const ki = G.cl[cid].k.findIndex(k => k.f === f); if (ki >= 0) { removeToken(cid, ki); return true; }
  return false;
}
const piecesOf = (f, cid) => warr(f, cid) + G.cl[cid].b.filter(b => b.f === f).length;
function rule(cid) {
  const cnt = {}; Object.keys(G.cl[cid].w).forEach(f => { cnt[f] = (cnt[f] || 0) + G.cl[cid].w[f]; }); G.cl[cid].b.forEach(b => { cnt[b.f] = (cnt[b.f] || 0) + 1; });
  const fs = Object.keys(cnt).filter(f => f !== 'peregrino' && cnt[f] > 0); if (!fs.length) return null;
  const mx = Math.max(...fs.map(f => cnt[f])), top = fs.filter(f => cnt[f] === mx);
  if (top.length === 1) return top[0]; if (top.includes('garzas') && hasB('garzas', cid, 'nido')) return 'garzas'; return null;
}
const rulesCount = f => DATA.map.clearings.filter(c => rule(c.id) === f).length;
const enemiesIn = (f, cid) => { const out = new Set(); Object.keys(G.cl[cid].w).forEach(x => { if (x !== f) out.add(x); }); G.cl[cid].b.forEach(b => { if (b.f !== f) out.add(b.f); }); G.cl[cid].k.forEach(k => { if (k.f !== f) out.add(k.f); }); if (f !== 'peregrino' && seatOf('peregrino') >= 0 && perAt(cid)) out.add('peregrino'); return [...out].filter(x => seatOf(x) >= 0); };
const perAt = cid => { const s = seatOf('peregrino'); return s >= 0 && FS(s).at && FS(s).at.t === 'c' && FS(s).at.id === cid; };
const nameC = cid => CL[cid].name;

/* ---------- movimiento ---------- */
const riverEdge = (a, b) => RIVER.has(a + '|' + b);
function neighbors(seat, cid) { const f = facOf(seat); return ADJ[cid].filter(n => !riverEdge(cid, n) || crafted(seat, 'ferry') || f === 'peregrino'); }
function canGo(seat, a, b) { const f = facOf(seat); if (rule(a) === f || rule(b) === f) return true; if (f === 'garzas' && FS(seat).leader === 'arquitecta' && (hasB('garzas', a, 'nido') || hasB('garzas', b, 'nido'))) return true; return false; }
/** Mueve n guerreros de a a b (ya validado). Activa Alarma del Coro. */
async function moveW(seat, a, b, n) {
  const f = facOf(seat); n = Math.min(n, warr(f, a)); if (n <= 0) return 0;
  G.cl[a].w[f] -= n; if (!G.cl[a].w[f]) delete G.cl[a].w[f]; G.cl[b].w[f] = warr(f, b) + n; await H.moved(a, b, f, n);
  log(nm(seat) + ' mueve ' + n + ' guerrero(s) de ' + nameC(a) + ' a ' + nameC(b) + '.', seat);
  if (f !== 'coro' && hasTok('coro', b, 'eco')) await alarm(seat, b);
  return n;
}
async function alarm(seat, cid) {
  const cs = seatOf('coro'); if (cs < 0 || seat === cs) return; const p = P(seat);
  const cards = handCards(seat, c => suitMatches(c, CL[cid].suit)); if (!cards.length) { log('Alarma en ' + nameC(cid) + ': ' + p.name + ' no tiene carta del palo.', seat); return; }
  const ix = await H.pickCards(seat, { prompt: 'Alarma del Coro: entrega una carta de ' + SUITN(CL[cid].suit), cards: cards.map(x => x.c), min: 1, max: 1 });
  const c = p.hand.splice(cards[ix[0]].k, 1)[0]; coroAddSupporter(c); log(p.name + ' entrega una carta al Coro (Alarma).', seat);
}
function coroAddSupporter(c) { const s = seatOf('coro'), f = FS(s), cap = countB('coro', 'charca') ? 99 : FAC('coro').supporterCap; if (f.supporters.length >= cap) CARDS.discard(c); else f.supporters.push(c); }

/* ---------- fabricación ---------- */
function payPieces(pieces, cost) {
  const used = [], avail = pieces.map((x, i) => i), need = cost.slice().sort((a, b) => (a === '*') - (b === '*'));
  for (const s of need) {
    let i = null;
    if (s !== '*') { i = avail.find(j => pieces[j].suit === s); if (i == null) i = avail.find(j => pieces[j].suit === '*'); } else i = avail[avail.length - 1];
    if (i == null) return null; used.push(i); avail.splice(avail.indexOf(i), 1);
  }
  return used;
}
const freePieces = seat => (R.FR.def(G, seat).craftPieces ? R.FR.def(G, seat).craftPieces(G, seat) : []).filter(p => !G.tf.used['piece:' + seat + ':' + p.id]);
function craftCost(seat, c) { let cost = CD[c.id].cost.slice(); if (crafted(seat, 'fieldCraft') && cost.length >= 2 && !usedOnce(seat, 'fieldCraft')) cost = cost.slice(1); return cost; }
function craftable(seat) {
  const pieces = freePieces(seat); if (!pieces.length) return [];
  return handCards(seat, c => ['objeto', 'efecto'].includes(CD[c.id].kind)).filter(x => { const cost = craftCost(seat, x.c); return !!payPieces(pieces, cost) && !(CD[x.c.id].kind === 'efecto' && P(seat).crafted.some(y => y.id === x.c.id)); });
}
async function craftCard(seat, k) {
  const p = P(seat), c = p.hand[k], d = CD[c.id], pieces = freePieces(seat), full = d.cost, cost = craftCost(seat, c), used = payPieces(pieces, cost);
  if (!used) return false;
  if (cost.length < full.length) once(seat, 'fieldCraft');
  used.forEach(i => { G.tf.used['piece:' + seat + ':' + pieces[i].id] = 1; if (R.hooks.pieceUsed) R.hooks.pieceUsed(seat, pieces[i]); });
  p.hand.splice(k, 1);
  if (d.kind === 'objeto') {
    let vp = d.vp; if (facOf(seat) === 'garzas') vp = 1; if (crafted(seat, 'tradeRoute')) vp += 1;
    if (facOf(seat) === 'peregrino') { FS(seat).items.push({ it: d.item, st: 'ready' }); CARDS.discard(c); } else p.crafted.push(c);
    score(seat, vp, 'fabrica ' + d.name);
  } else { p.crafted.push(c); }
  log(nm(seat) + ' fabrica ' + d.name + '.', seat); H.crafted(seat, d.id); return true;
}
async function craftPhase(seat) {
  for (let guard = 0; guard < 12 && G.winner == null; guard++) {
    const L = craftable(seat); if (!L.length) return;
    const opts = L.map(x => ({ k: 'craft', label: 'Fabricar ' + CD[x.c.id].name, card: x.c.id, idx: x.k, bw: 2.5 + (CD[x.c.id].vp || 0) * .3 })).concat([{ k: 'done', label: 'No fabricar más', bw: 0 }]);
    const k = await H.act(seat, { faction: facOf(seat), prompt: 'Fabricar', options: opts }); if (opts[k].k === 'done') return;
    await craftCard(seat, opts[k].idx);
  }
}

/* ---------- combate ---------- */
const ambushCards = (seat, cid) => handCards(seat, c => CD[c.id].kind === 'emboscada' && suitMatches(c, CL[cid].suit));
async function offerAmbush(seat, cid, role) {
  const L = ambushCards(seat, cid); if (!L.length) return false;
  const i = await H.ambush(seat, { cid, role, cards: L.map(x => x.c) }); if (i < 0 || i >= L.length) return false;
  CARDS.discard(P(seat).hand.splice(L[i].k, 1)[0]); log(nm(seat) + ' juega una emboscada.', seat); H.fx('ambush', { cid, seat }); return true;
}
const rollDie = () => DATA.dice[RNG.int(DATA.dice.length)];
/** Batalla completa. att: asiento atacante; defF: facción defensora. Devuelve {hitsA, hitsD}. */
async function battle(att, cid, defF) {
  const attF = facOf(att), def = seatOf(defF), A = P(att), D = P(def);
  log(nm(att) + ' ataca a ' + FAC(defF).short + ' en ' + nameC(cid) + '.', att); await H.battleStart(cid, attF, defF);
  const info = { att: warrOf(attF, cid), def: warrOf(defF, cid), killedAtt: 0, killedDef: 0, vpA: 0 };
  /* emboscadas */
  if (!(attF !== 'peregrino' && crafted(att, 'ambushProof'))) {
    if (await offerAmbush(def, cid, 'def')) {
      if (await offerAmbush(att, cid, 'att')) { log('Las emboscadas se anulan.', att); }
      else { const n = attF === 'peregrino' ? 0 : await removeW(attF, cid, 2, def); info.killedAtt += n; if (attF === 'peregrino') { perDamage(att, 2); } if (warrOf(attF, cid) === 0) { log('El atacante se queda sin guerreros: fin de la batalla.', att); return info; } }
    }
  }
  let a = rollDie(), b = rollDie(); let hi = Math.max(a, b), lo = Math.min(a, b);
  let ah = hi, dh = lo; if (defF === 'coro') { ah = lo; dh = hi; }       // Guerra de guerrillas
  if (attF === 'garzas' && FS(att).leader === 'capitana') ah = Math.min(3, ah + 1);
  const aw = warrOf(attF, cid), dw = warrOf(defF, cid);
  let hitsA = Math.min(ah, aw), hitsD = Math.min(dh, dw);
  if (dw === 0) hitsA += 1; if (aw === 0) hitsD += 1;
  if (attF !== 'peregrino' && crafted(att, 'extraRoll') && aw >= 3) hitsA += 1;
  if (crafted(def, 'defenseArmor') && hitsA > 0) hitsA -= 1; if (crafted(att, 'defenseArmor') && hitsD > 0) hitsD -= 1;
  await H.rollDice(a, b, { cid, att: attF, def: defF, hitsA, hitsD, hi, lo });
  log('Dados ' + a + ' y ' + b + ': ' + FAC(attF).short + ' causa ' + hitsA + ' y ' + FAC(defF).short + ' causa ' + hitsD + '.', att);
  /* aplicar impactos: el defensor recibe hitsA, el atacante hitsD */
  const killedD = await applyHits(att, def, cid, defF, hitsA); const killedA = await applyHits(def, att, cid, attF, hitsD);
  info.hitsA = hitsA; info.hitsD = hitsD; info.killedDefWarriors = killedD.w; info.killedAttWarriors = killedA.w;
  if (killedD.w >= 2 && crafted(att, 'bountyHunter')) score(att, 1, 'rastreo');
  if (killedA.w >= 2 && crafted(def, 'bountyHunter')) score(def, 1, 'rastreo');
  if (attF === 'garzas' && FS(att).leader === 'cantora' && killedD.w + killedD.o > 0) score(att, 1, 'La Cantora');
  if (defF === 'garzas' && FS(def).leader === 'cantora' && killedA.w + killedA.o > 0) score(def, 1, 'La Cantora');
  if (defF === 'peregrino' || attF === 'peregrino') { const per = attF === 'peregrino' ? att : def, other = attF === 'peregrino' ? defF : attF; const kw = attF === 'peregrino' ? killedD.w : killedA.w; if (kw > 0) setHostile(per, other); }
  await H.sync(); return info;
}
const warrOf = (f, cid) => (f === 'peregrino' ? (perAt(cid) ? swordsReady(seatOf('peregrino')) : 0) : warr(f, cid));
const swordsReady = seat => FS(seat).items.filter(i => i.it === 'arpon' && i.st !== 'damaged').length;
/** El defensor `victim` (asiento) recibe n impactos de `by`. Devuelve {w, o} = guerreros y otras piezas retiradas. */
async function applyHits(by, victim, cid, vF, n) {
  const out = { w: 0, o: 0 };
  for (let i = 0; i < n; i++) {
    if (vF === 'peregrino') { perDamage(victim, 1); out.w++; continue; }
    if (warr(vF, cid) > 0) { out.w += await removeW(vF, cid, 1, by); continue; }
    if (!(G.cl[cid].b.some(b => b.f === vF) || G.cl[cid].k.some(k => k.f === vF))) break;
    const L = []; G.cl[cid].b.forEach((b, k) => { if (b.f === vF) L.push({ kind: 'b', k, label: FAC(vF).buildings[b.t].name }); }); G.cl[cid].k.forEach((k, j) => { if (k.f === vF) L.push({ kind: 'k', k: j, label: k.t === 'eco' ? 'Eco' : k.t === 'junco' ? 'Junco' : 'Casa Grande' }); });
    const pick = L.length === 1 ? 0 : await H.pickPiece(victim, { cid, options: L.map(x => x.label) }); const t = L[pick];
    if (t.kind === 'b') removeBuilding(cid, t.k); else removeToken(cid, t.k);
    out.o++; score(by, 1, 'retira una pieza');
    if (vF === 'coro' && L[pick].label === 'Eco' && by !== victim) await alarm(by, cid);
  }
  return out;
}
const perDamage = (seat, n) => { const it = FS(seat).items.filter(i => i.st !== 'damaged'); for (let k = 0; k < n && it.length; k++) { it.sort((x, y) => (x.st === 'exhausted' ? 0 : 1) - (y.st === 'exhausted' ? 0 : 1) || DATA.items[x.it].vp - DATA.items[y.it].vp); const i = it.shift(); i.st = 'damaged'; log('Un objeto del Peregrino se daña: ' + DATA.items[i.it].name + '.', seat); } };
function setHostile(per, f) { const r = FS(per).rel; if (r[f] !== 'hostil') { r[f] = 'hostil'; log('El Peregrino se vuelve hostil con ' + FAC(f).short + '.', per); } }
/** Objetivos legales de batalla para `seat` en cid. */
function battleTargets(seat, cid) {
  const f = facOf(seat); if (warrOf(f, cid) <= 0) return [];
  return enemiesIn(f, cid).filter(x => {
    if (x === 'peregrino') return perAt(cid);
    if (crafted(seatOf(x), 'cover') && hasB(x, cid) && rule(cid) === x && warr(x, cid) > warr(f, cid)) return false; return true;
  });
}

/* ---------- preguntas al anfitrión (todas con respuesta del bot) ---------- */
const botNoise = () => RNG.rnd() * .6;
const okOpt = (o, v) => isInt(v) && v >= 0 && v < o.length && !o[v].disabled;
Forja.host.ask('act', { seat: a => a[0], validate: (a, v) => okOpt(a[1].options, v), fallback: a => { let b = -1, bs = -1e9; a[1].options.forEach((o, k) => { if (o.disabled) return; const s = (o.bw == null ? 1 : o.bw) + botNoise(); if (s > bs) { bs = s; b = k; } }); return b; } });
Forja.host.ask('pickClearing', { seat: a => a[0], validate: (a, v) => typeof v === 'string' && a[1].options.some(o => o.id === v), fallback: a => { let b = a[1].options[0].id, bs = -1e9; a[1].options.forEach(o => { const s = (o.bw || 0) + botNoise(); if (s > bs) { bs = s; b = o.id; } }); return b; } });
Forja.host.ask('pickNum', { seat: a => a[0], validate: (a, v) => isInt(v) && v >= a[1].min && v <= a[1].max, fallback: a => (a[1].bot === 'min' ? a[1].min : a[1].max) });
Forja.host.ask('pickCards', { seat: a => a[0], validate: (a, v) => Array.isArray(v) && v.every(x => isInt(x) && x >= 0 && x < a[1].cards.length) && new Set(v).size === v.length && v.length >= (a[1].min || 0) && v.length <= (a[1].max == null ? a[1].cards.length : a[1].max), fallback: a => RNG.shuffle(a[1].cards.map((c, k) => k)).slice(0, a[1].min || 0) });
Forja.host.ask('ambush', { seat: a => a[0], validate: (a, v) => isInt(v) && v >= -1 && v < a[1].cards.length, fallback: a => (RNG.rnd() < .85 ? 0 : -1) });
Forja.host.ask('pickPiece', { seat: a => a[0], validate: (a, v) => isInt(v) && v >= 0 && v < a[1].options.length, fallback: a => RNG.int(a[1].options.length) });
Forja.host.ask('pickOpt', { seat: a => a[0], validate: (a, v) => isInt(v) && v >= 0 && v < a[1].options.length, fallback: a => RNG.int(a[1].options.length) });
Forja.host.ask('yes', { seat: a => a[0], validate: (a, v) => typeof v === 'boolean', fallback: a => a[1].def !== false });
const H = Forja.host.makeDefault(['turnStart', 'moved', 'built', 'removed', 'crafted', 'scored', 'tumult', 'revolt', 'battleStart', 'rollDice', 'log', 'sync', 'fx', 'gameOver', 'stat']);
