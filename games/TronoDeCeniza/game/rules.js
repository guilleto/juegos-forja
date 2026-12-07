/* =====================================================================
   MOTOR — El Trono de Ceniza
   Lógica pura (sin DOM). El motor es asíncrono: cada vez que necesita una
   decisión, una tirada animada o una pantalla, espera a H (el "anfitrión"),
   que la interfaz reemplaza. Por defecto H decide al azar (pruebas sin UI).
   ===================================================================== */
let G = null;
const ENG_VERSION = 1;
const SP = {};                       // id -> { id, ring, idx, def }
const RING_DEF = DATA.board;
['outer', 'middle', 'inner'].forEach(r => DATA.board[r].forEach((d, i) => { SP[d.id] = { id: d.id, ring: r, idx: i, def: d }; }));
const byId = a => { const o = {}; a.forEach(x => o[x.id] = x); return o; };
const CH = byId(DATA.characters), ADV = byId(DATA.adventure), SPL = byId(DATA.spells), SHP = byId(DATA.shop), SEL = byId(DATA.sellos);
const GEO = {};
(function () {
  const perim = h => { const o = []; for (let x = -h; x <= h; x++) o.push([x, -h]); for (let z = -h + 1; z <= h; z++) o.push([h, z]); for (let x = h - 1; x >= -h; x--) o.push([x, h]); for (let z = h - 1; z >= -h + 1; z--) o.push([-h, z]); return o; };
  const pO = perim(3), pM = perim(2), CO = 2.0, CM = 1.6;
  DATA.board.outer.forEach((s, k) => { const c = pO[(k + 9) % 24]; GEO[s.id] = { x: c[0] * CO, z: c[1] * CO, y: 0, ring: 'outer', size: CO }; });
  DATA.board.middle.forEach((s, k) => { const c = pM[(k + 10) % 16]; GEO[s.id] = { x: c[0] * CM, z: c[1] * CM, y: 0, ring: 'middle', size: CM }; });
  DATA.board.inner.forEach((s, k) => { const a = Math.PI / 2 + k * 0.92, r = k === 6 ? 0 : 1.75 - k * 0.25; GEO[s.id] = { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.45 + k * 0.52, ring: 'inner', size: 0.9, ang: a }; });
})();
const INNER_IDS = DATA.board.inner.map(s => s.id);
const SIGNAL_END = { sig: 'END' }, SIGNAL_RELOC = { sig: 'RELOC' };
const isSig = (e, s) => e && e.sig === s.sig;
const ALIGN_NAME = { bueno: 'Bueno', neutral: 'Neutral', malvado: 'Malvado' };
const KIND_NAME = { batalla: 'Batalla', psiquico: 'Psíquico' };
const STAT_NAME = { life: 'Vida', str: 'Fuerza', craft: 'Astucia', fate: 'Destino', gold: 'Oro' };
const TYPE_NAME = { animal: 'Animal', monstruo: 'Monstruo', dragon: 'Dragón', espiritu: 'Espíritu', humano: 'Humano' };
const CAT_NAME = { enemigo: 'Enemigo', evento: 'Evento', objeto: 'Objeto', seguidor: 'Seguidor', lugar: 'Lugar', extraño: 'Extraño', hechizo: 'Hechizo', compra: 'Compra' };

/* ---------- anfitrión por defecto (headless, decisiones al azar) ---------- */
const arnd = () => Math.random();
const H = {
  auto: true,
  async ensure(i) { }, async turnStart(i) { }, async dice(vals, o) { }, async askReroll(i, o) { return arnd() < .4 ? 0 : -1; },
  async choose(i, o) { return Forja.host.decide('choose', [i, o]); },   // bot: ver botChoose
  async pickSpace(i, o) { let s = o.spaces; if (o.cands) { const d = o.cands.filter(c => !c.fate && !c.mod); if (d.length && arnd() < .9) s = d.map(c => c.to); } return s[Math.floor(arnd() * s.length)]; },
  async pickCard(i, o) { return Math.floor(arnd() * o.cards.length); },
  async reveal(i, cards, o) { }, async cardShow(i, card, o) { }, async move(i, path) { }, async tele(i, from, to) { },
  log(e) { }, stat(i) { }, sync() { }, fx(name, data) { },
  async waitRoll(i) { return 'roll'; },
  async market(i, o) { const ok = o.items.map((x, k) => k).filter(k => o.items[k].ok); return ok.length && arnd() < .5 ? ok[0] : -1; },
  async sell(i, o) { return o.items.length && arnd() < .5 ? 0 : -1; },
  async buyLives(i, o) { return Math.max(o.min, Math.min(o.max, o.gold)); },
  async combatOpen(v) { }, async combatPrep(v, acts) { const a = acts.filter(x => x.t !== 'fight' && x.t !== 'evade'); if (acts.some(x => x.t === 'evade') && arnd() < .5) return { t: 'evade' }; if (a.length && arnd() < .25) return a[0]; return { t: 'fight' }; },
  async combatRoll(v, vals, o) { }, async combatReroll(v, who) { return arnd() < .3; }, async combatResult(v, res) { }, async combatClose(v) { },
  async bossIntro() { }, async testResult() { }, async turnSummary() { }, async rollResult() { }, async victory(i) { }, async prize(i, o) { return Math.floor(arnd() * o.options.length); }
};

/* ---------- bot sencillo (jugadores 🤖, "Decidir por él", simulaciones): reglas fijas según el tipo de decisión ---------- */
const numsIn = x => (String(x.label).match(/\d+/g) || []).map(Number);
function botChoose(i, o, rnd) {
  const R = rnd || Forja.host.rnd, ok = o.options.map((x, k) => x.disabled ? -1 : k).filter(k => k >= 0); if (!ok.length) return -1;
  switch (o.kind) {
    case 'inner': case 'raft': case 'encounter': case 'duelevade': return ok[0];   // avanzar / cruzar / elegir el espacio / evadir
    case 'gate': { const p = P(i), a = strTotal(p), b = craftTotal(p); return Math.max(a, b) >= 6 ? (a >= b ? 0 : 1) : 2; }   // 2d6 ≤ atributo: solo si hay opciones razonables
    case 'boss': case 'duelkind': { let best = ok[0], bs = -99; ok.forEach(k => { const n = numsIn(o.options[k]); const sc = n.length > 1 ? n[0] - n[1] : (n[0] || 0); if (sc > bs) { bs = sc; best = k; } }); return best; }   // el atributo más fuerte
    case 'counter': return R() < .5 ? 0 : 1;
    case 'spellwin': return -1;
  }
  if (o.cancel && R() < .1) return -1; return ok[Math.floor(R() * ok.length)];
}
Forja.host.asks.choose.fallback = (a, rnd) => botChoose(a[0], a[1], rnd);

/* ---------- utilidades ---------- */
const RNG = Forja.rng(() => G);   // azar con semilla del motor (mismo algoritmo que antes: las partidas guardadas siguen siendo válidas)
const rnd = RNG.rnd;
const d6 = () => 1 + Math.floor(rnd() * 6);
const P = i => G.players[i];
const CUR = () => G.players[G.cur];
const shuffle = RNG.shuffle;
const cd = c => c.d === 'a' ? ADV[c.id] : c.d === 's' ? SHP[c.id] : SPL[c.id];
const cname = c => cd(c).name;
const lname = c => c.d === 'p' ? 'un hechizo' : cname(c);   // nombre para el registro público (no revela hechizos ajenos)
const chr = p => CH[p.ch];
const ringOf = p => SP[p.at].ring;
const isInner = p => ringOf(p) === 'inner';
function newCard(d, id) { return { u: d + (++G.uid), id, d }; }
function log(msg, i) { const e = { n: ++G.logN, t: G.tn, p: i == null ? -1 : i, m: msg }; G.log.push(e); if (G.log.length > 400) G.log.shift(); H.log(e); }
function buildDecks() {
  const a = [], s = [], p = [];
  DATA.adventure.forEach(c => { for (let k = 0; k < (c.count || 1); k++) a.push(newCard('a', c.id)); });
  DATA.shop.forEach(c => { for (let k = 0; k < (c.count || 1); k++) s.push(newCard('s', c.id)); });
  DATA.spells.forEach(c => { for (let k = 0; k < (c.count || 1); k++) p.push(newCard('p', c.id)); });
  G.decks = { a: shuffle(a), ad: [], s: shuffle(s), sd: [], p: shuffle(p), pd: [] };
  G.totals = { a: a.length, s: s.length, p: p.length };
}
function drawFrom(k) { // k: 'a' | 's' | 'p'
  const dk = G.decks;
  if (!dk[k].length) { dk[k] = shuffle(dk[k + 'd'].splice(0)); log('Se baraja de nuevo el mazo de ' + ({ a: 'Aventura', s: 'Compra', p: 'Hechizos' })[k] + '.'); }
  return dk[k].pop() || null;
}
function discard(c) { if (c) G.decks[c.d + 'd'].push(c); }
const DK = { adventure: 'a', shop: 's', spell: 'p' };
function hasSpecific(deck, id) { const k = DK[deck]; return [G.decks[k], G.decks[k + 'd'], deck === 'shop' ? G.market : []].some(arr => arr.some(c => c.id === id)); }
function takeSpecific(deck, id) { // busca una copia concreta en mazo/descarte/mercado
  const k = DK[deck];
  for (const arr of [G.decks[k], G.decks[k + 'd'], deck === 'shop' ? G.market : []]) { const ix = arr.findIndex(c => c.id === id); if (ix >= 0) return arr.splice(ix, 1)[0]; }
  return null;
}

/* ---------- atributos ---------- */
const ownedCards = p => [...p.objects, ...p.followers];
function modSum(p, key) { let s = 0; for (const c of ownedCards(p)) { const m = cd(c).mods; if (m && typeof m[key] === 'number') s += m[key]; } return s; }
function hasMod(p, key) { return ownedCards(p).some(c => { const m = cd(c).mods; return m && m[key]; }) || false; }
function abil(p, hook) { if (p.triton > 0 && hook !== 'immuneTriton') return []; return chr(p).abilities.filter(a => a.hook === hook).map(a => a.params || {}); }
const abilN = (p, hook) => abil(p, hook).reduce((s, a) => s + (a.n || 0), 0);
const hasAbil = (p, hook) => abil(p, hook).length > 0;
const isTriton = p => p.triton > 0;
function strBase(p) { return chr(p).str + p.strC; }
function craftBase(p) { return chr(p).craft + p.craftC; }
function strTotal(p) { return isTriton(p) ? 1 : Math.max(chr(p).str, strBase(p) + modSum(p, 'str')); }   // nunca por debajo del valor inicial (salvo tritón: 1)
function craftTotal(p) { return isTriton(p) ? 1 : Math.max(chr(p).craft, craftBase(p) + modSum(p, 'craft')); }
const lifeMax = p => chr(p).life + modSum(p, 'lifeMax');
const fateMax = p => chr(p).fate;
const carryLimit = p => 4 + modSum(p, 'carry');
function spellCap(p) {
  if (isTriton(p)) return 0;
  const c = craftTotal(p); const base = c >= 6 ? 3 : c >= 4 ? 2 : c >= 3 ? 1 : 0;
  return base + modSum(p, 'spellCap') + abilN(p, 'spellCapBonus');
}
function alignOK(p, d) { return !d.allow || !d.allow.length || d.allow.includes(p.align); }
function ringLen(r) { return DATA.board[r].length; }
const spaceName = id => SP[id].def.name;
const pl = n => n === 1 ? '' : 's';

/* ---------- crear partida ---------- */
function newGame(opts) {
  const seed = (opts.seed != null ? opts.seed : (Math.random() * 4294967296)) >>> 0;
  G = { v: ENG_VERSION, seed, rs: seed, uid: 0, logN: 0, tn: 0, cur: 0, winner: null, phase: 'setup', opts: { triton3: !!opts.triton3, chooseAlign: !!opts.chooseAlign, race: !!opts.race }, goldAt: {}, players: [], order: [], log: [], market: [], space: {}, sellosLeft: DATA.sellos.map(s => s.id), relocs: 0 };
  buildDecks();
  opts.players.forEach((pp, i) => {
    const c = CH[pp.ch];
    G.players.push({ i, name: pp.name || ('Jugador ' + (i + 1)), ch: pp.ch, color: c.color, strC: 0, craftC: 0, life: c.life, fate: c.fate, gold: c.gold, align: c.align, at: c.start, objects: [], followers: [], spells: [], trophies: [], sello: null, triton: 0, tritonFresh: false, miss: 0, dead: false, raft: 0, quest: null, retreat: false, innerPending: false, alignChanged: false, freeUsed: 0, guardUsed: false, otherCast: 0, startSet: [], relocFlag: false, kills: 0, wins: 0, castN: 0 });
  });
  if (opts.boost > 0) G.players.forEach(p => { p.strC += opts.boost; p.craftC += opts.boost; p.life += 3; p.gold += 8; p.fate += 3; });   // solo para simulaciones: jugadores reforzados para que las partidas terminen
  const n = G.players.length; G.order = [n - 1]; for (let i = 0; i < n - 1; i++) G.order.push(i);
  G.cur = G.order[0]; G.ordPos = 0;
  for (let k = 0; k < 4; k++) { const c = drawFrom('s'); if (c) G.market.push(c); }
  G.players.forEach(p => { const k = abilN(p, 'startSpells'); for (let j = 0; j < k; j++) { const c = drawFrom('p'); if (c) p.spells.push(c); } });
  log('¡Comienza la partida! Empieza ' + G.players[G.cur].name + '.');
  return G;
}
function loadGame(g) { G = g; return G; }

/* ---------- tiradas ---------- */
function canReroll(p) { return !isTriton(p) && (p.fate > 0 || (abil(p, 'freeReroll').some(a => (a.perTurn || 1) > p.freeUsed))); }
async function payReroll(p) {
  const fr = abil(p, 'freeReroll').reduce((s, a) => s + (a.perTurn || 1), 0);
  if (p.freeUsed < fr) { p.freeUsed++; log(p.name + ' repite el dado gratis (habilidad).', p.i); return; }
  p.fate--; log(p.name + ' gasta 1 Destino para repetir un dado.', p.i); H.stat(p.i);
}
async function rollDice(p, n, label, o) {
  o = o || {};
  let vals = Array.from({ length: n }, d6);
  await H.ensure(p.i); await H.dice(vals, { p: p.i, label, n });
  if (o.reroll !== false && canReroll(p)) {
    const k = await H.askReroll(p.i, { vals, label });
    if (k >= 0 && k < n) { await payReroll(p); vals = vals.slice(); vals[k] = d6(); await H.dice(vals, { p: p.i, label, n, only: k }); }
  }
  return vals;
}
const sum = a => a.reduce((x, y) => x + y, 0);

/* ---------- vida, muerte ---------- */
async function hurt(p, n, o) {
  o = o || {};
  if (n <= 0) return false;
  if (hasAbil(p, 'followerGuard') && p.followers.length && !p.guardUsed) { p.guardUsed = true; log('El seguidor de ' + p.name + ' absorbe el golpe.', p.i); tl('note', 'Un seguidor absorbió el golpe (sin daño)', { by: p.i }); H.fx('guard', { i: p.i }); return false; }
  if (o.armor) {
    const items = isTriton(p) ? [] : ownedCards(p).filter(c => cd(c).mods && cd(c).mods.armor).sort((x, y) => cd(x).mods.armor - cd(y).mods.armor);
    if (items.length) {
      await H.ensure(p.i);
      const k = await H.prize(p.i, { title: '¡' + p.name + ' pierde el combate!', prompt: 'Puedes usar una protección: tira 1 dado y, si sacas el número indicado o más, no pierdes vida.', options: items.map(c => ({ label: 'Usar ' + cname(c) + ' (necesitas ' + cd(c).mods.armor + ' o más)' })) });
      const it = items[Math.max(0, Math.min(items.length - 1, k))], need = cd(it).mods.armor;
      const v = await rollDice(p, 1, cname(it) + ' (' + need + '+)', { reroll: false }); const ok = v[0] >= need;
      await H.testResult(p.i, { stat: 'life', att: need, dice: v, total: v[0], ok, text: ok ? cname(it) + ' te protege: no pierdes vida' : cname(it) + ' no alcanza: pierdes ' + n + ' vida' + pl(n), armor: true });
      if (ok) { log(p.name + ' evita la herida con ' + cname(it) + ' (' + v[0] + ' ≥ ' + need + ').', p.i); tl('note', cname(it) + ' evitó la herida (sacaste ' + v[0] + ', necesitabas ' + need + ')', { by: p.i }); H.fx('armor', { i: p.i }); return false; }
      log(cname(it) + ' no protege a ' + p.name + ' (sacó ' + v[0] + ', necesitaba ' + need + ').', p.i); tl('note', cname(it) + ' falló (sacaste ' + v[0] + ', necesitabas ' + need + ')', { by: p.i });
    }
  }
  p.life = Math.max(0, p.life - n); log(p.name + ' pierde ' + n + ' vida' + pl(n) + '.', p.i); H.fx('hurt', { i: p.i }); H.stat(p.i);
  if (p.life <= 0) await die(p);
  return true;
}
async function die(p) {
  p.dead = true; p.life = 0; log(p.name + ' ha caído y regresa a la Aldea de Brezo.', p.i);
  p.at = 'aldea'; p.retreat = false; p.innerPending = false; p.raft = 0; p.quest = p.quest; H.sync(); H.fx('death', { i: p.i });
  if (p.i === G.cur) throw SIGNAL_END;
}

/* describe en español el efecto de una lista de operaciones (para los paneles de resultado) */
function describeOps(ops) {
  const out = [];
  (ops || []).forEach(o => {
    switch (o.op) {
      case 'gain': out.push('ganas ' + o.n + ' ' + STAT_NAME[o.stat]); break;
      case 'lose': out.push('pierdes ' + o.n + ' ' + STAT_NAME[o.stat]); break;
      case 'heal': out.push('recuperas ' + o.n + ' vida' + pl(o.n)); break;
      case 'refillFate': out.push('recuperas Destino'); break;
      case 'draw': out.push('robas ' + (o.n || 1) + ' carta' + pl(o.n || 1)); break;
      case 'triton': out.push('te conviertes en tritón'); break;
      case 'missTurn': out.push('pierdes ' + (o.n || 1) + ' turno' + pl(o.n || 1)); break;
      case 'endTurn': out.push('tu turno termina'); break;
      case 'teleport': out.push('viajas a otro espacio'); break;
      case 'gainSello': out.push('obtienes un Sello de Ceniza'); break;
      case 'gainCard': out.push('obtienes una carta'); break;
      case 'fight': out.push('luchas contra ' + o.enemy.name); break;
      case 'loseObject': out.push('pierdes un objeto'); break;
      case 'loseFollower': out.push('pierdes un seguidor'); break;
      case 'loseSpell': out.push('pierdes un hechizo'); break;
      case 'setAlign': out.push('cambias de alineamiento'); break;
      case 'moveSteps': out.push('te mueves ' + Math.abs(o.n) + ' espacio' + pl(Math.abs(o.n))); break;
      case 'log': out.push(o.text); break;
      case 'if': case 'choice': out.push('depende de tu situación'); break;
      case 'test': out.push('nueva prueba'); break;
      default: break;
    }
  });
  const t = out.join(', '); return t ? t[0].toUpperCase() + t.slice(1) : 'Nada ocurre';
}

/* ---------- registro y resumen del turno ---------- */
const rawStr = q => Math.max(chr(q).str, strBase(q) + modSum(q, 'str')), rawCraft = q => Math.max(chr(q).craft, craftBase(q) + modSum(q, 'craft'));
const cref = c => ({ u: c.u, id: c.id, d: c.d });
function snapPlayer(q) { return { life: q.life, gold: q.gold, fate: q.fate, str: rawStr(q), craft: rawCraft(q), obj: q.objects.map(cref), fol: q.followers.map(cref), spl: q.spells.map(cref), tro: q.trophies.map(cref), sello: q.sello || null, triton: q.triton, miss: q.miss, at: q.at, dead: q.dead }; }
function beginTurnLog(p) { G.turnLog = { p: p.i, tn: G.tn, ev: [], snap: G.players.map(snapPlayer) }; }
function tl(k, t, x) { if (!G || !G.turnLog) return; const e = Object.assign({ k, t }, x || {}); G.turnLog.ev.push(e); if (G.turnLog.ev.length > 80) G.turnLog.ev.shift(); }
async function teleH(i, from, to, o) {
  o = o || {}; const q = P(i); const lab = o.bridge ? 'Cruzas el puente' : o.raft ? 'Cruzas el río en balsa' : o.gate ? 'Cruzas la puerta' : o.back ? 'Eres arrojado atrás' : 'Viajas';
  tl('move', lab + ': ' + spaceName(from) + ' → ' + spaceName(to), { by: i }); return H.tele(i, from, to, o);
}
async function moveH(i, path) { tl('move', 'Te mueves a ' + spaceName(path[path.length - 1]), { by: i }); return H.move(i, path); }
const SUM_STAT = { gold: 'Oro', life: 'Vida', fate: 'Destino', str: 'Fuerza', craft: 'Astucia' };
function diffZone(a, b) { const au = new Set(a.map(c => c.u)), bu = new Set(b.map(c => c.u)); return { added: b.filter(c => !au.has(c.u)), removed: a.filter(c => !bu.has(c.u)) }; }
function buildSummary(p) {
  const T = G.turnLog; if (!T || T.p !== p.i) return null;
  const used = new Set(T.ev.filter(e => e.used).map(e => e.used));
  const sm = { p: p.i, name: p.name, ch: p.ch, tn: T.tn, moves: [], enc: [], gained: [], lost: [], others: [], state: [], empty: false };
  T.ev.forEach(e => { if (e.by != null && e.by !== p.i) return; if (e.k === 'move') sm.moves.push({ t: e.t }); else sm.enc.push({ k: e.k, t: e.t, ok: e.ok, cards: e.cards || null, res: e.res }); });
  const s0 = T.snap[p.i], s1 = snapPlayer(p);
  if (!sm.moves.length && s0.at !== s1.at) sm.moves.push({ t: spaceName(s0.at) + ' → ' + spaceName(s1.at) });
  for (const k in SUM_STAT) { const d = s1[k] - s0[k]; if (d > 0) sm.gained.push({ k, n: d }); else if (d < 0) sm.lost.push({ k, n: -d }); }
  const zones = { obj: 'objeto', fol: 'seguidor', spl: 'hechizo', tro: 'trofeo' };
  for (const z in zones) { const df = diffZone(s0[z], s1[z]); df.added.forEach(c => sm.gained.push({ k: zones[z], card: c })); df.removed.forEach(c => { if (!used.has(c.u)) sm.lost.push({ k: zones[z], card: c }); }); }
  if (s1.sello && !s0.sello) sm.gained.push({ k: 'sello', id: s1.sello });
  if (s1.triton > 0 && !s0.triton) sm.lost.push({ k: 'triton' }); else if (!s1.triton && s0.triton) sm.gained.push({ k: 'normal' });
  if (s1.miss > s0.miss) sm.lost.push({ k: 'miss', n: s1.miss - s0.miss });
  if (s1.dead && !s0.dead) sm.lost.push({ k: 'dead' });
  G.players.forEach(q => {
    if (q.i === p.i) return; const a = T.snap[q.i], b = snapPlayer(q); const add = (kind, t) => sm.others.push({ pi: q.i, kind, t: q.name + ' ' + t });
    for (const k in SUM_STAT) { const d = b[k] - a[k]; if (d) add(d > 0 ? 'up' : 'dn', (d > 0 ? '+' : '−') + Math.abs(d) + ' ' + SUM_STAT[k]); }
    for (const z in zones) { const df = diffZone(a[z], b[z]); df.added.forEach(c => add('up', 'obtiene ' + (z === 'spl' ? 'un hechizo' : cname(c)))); df.removed.forEach(c => add('dn', 'pierde ' + (z === 'spl' ? 'un hechizo' : cname(c)))); }
    if (b.triton > 0 && !a.triton) add('dn', 'se convierte en tritón'); if (b.miss > a.miss) add('dn', 'pierde ' + (b.miss - a.miss) + ' turno' + pl(b.miss - a.miss)); if (b.dead && !a.dead) add('dn', 'ha caído'); if (b.at !== a.at) add('dn', 'es llevado a ' + spaceName(b.at));
  });
  T.ev.forEach(e => { if (e.by != null && e.by !== p.i && e.k === 'spell') sm.others.push({ pi: e.by, kind: 'info', t: e.t }); });
  for (const k in SUM_STAT) { const v = k === 'str' ? s1.str : k === 'craft' ? s1.craft : p[k]; sm.state.push({ k, v, d: s1[k] - s0[k], max: k === 'life' ? lifeMax(p) : k === 'fate' ? fateMax(p) : null }); }
  sm.at = spaceName(p.at);
  sm.empty = !sm.moves.length && !sm.enc.length && !sm.gained.length && !sm.lost.length && !sm.others.length;
  return sm;
}
/* ---------- condiciones y operaciones ---------- */
function cond(p, c) {
  if (!c) return true;
  if (c.align && p.align !== c.align) return false;
  if (c.hasMods && !(hasMod(p, c.hasMods) || (c.hasMods === 'raftMaterial' && hasAbil(p, 'raftWithoutAxe')) || (c.hasMods === 'evade' && hasAbil(p, 'evadeAll')))) return false;
  if (c.hasCard === 'sello') { if (!p.sello) return false; } else if (c.hasCard && ![...ownedCards(p), ...p.spells].some(x => x.id === c.hasCard)) return false;
  if (c.statGte) for (const k in c.statGte) { const v = k === 'str' ? strTotal(p) : k === 'craft' ? craftTotal(p) : p[k]; if (!(v >= c.statGte[k])) return false; }
  if (c.isTriton != null && isTriton(p) !== !!c.isTriton) return false;
  return true;
}
const NEG_OPS = new Set(['lose', 'triton', 'missTurn', 'loseObject', 'loseFollower', 'loseSpell', 'endTurn']);
const opsHave = (ops, name) => JSON.stringify(ops || []).includes('"op":"' + name + '"');
function canPay(p, cost) { if (!cost) return true; return (!cost.gold || p.gold >= cost.gold) && (!cost.fate || p.fate >= cost.fate) && (!cost.life || p.life > cost.life); }
function pay(p, cost) { if (!cost) return; if (cost.gold) p.gold -= cost.gold; if (cost.fate) p.fate -= cost.fate; if (cost.life) p.life -= cost.life; H.stat(p.i); }
const costText = c => c ? Object.keys(c).filter(k => c[k]).map(k => c[k] + ' ' + STAT_NAME[k]).join(', ') : '';

async function runOps(ops, ctx) { for (const op of (ops || [])) await runOp(op, ctx); }
function ctxP(ctx) { return P(ctx.p); }
async function gainStat(p, stat, n, ctx) {
  if (ctx && ctx.combat && (stat === 'str' || stat === 'craft')) { ctx.combat.addTemp(ctx.side || 'hero', stat, n, ctx.label || 'Efecto'); return; }
  if (stat === 'gold') { if (isTriton(p)) { log(p.name + ' es un tritón: no puede ganar oro.', p.i); return; } p.gold += n; }
  else if (stat === 'life') p.life += n;
  else if (stat === 'str') { p.strC += n; if (isTriton(p)) p.tritonStr = (p.tritonStr || 0) + n; }          // lo ganado como tritón se pierde al revertir
  else if (stat === 'craft') { p.craftC += n; if (isTriton(p)) p.tritonCraft = (p.tritonCraft || 0) + n; }
  else if (stat === 'fate') { if (isTriton(p)) { log(p.name + ' es un tritón: no puede ganar Destino.', p.i); return; } p.fate += n; }
  log(p.name + ' gana ' + n + ' ' + STAT_NAME[stat] + '.', p.i); H.stat(p.i); H.fx('gain', { i: p.i, stat, n });
}
async function loseStat(p, stat, n, ctx) {
  if (ctx && ctx.combat && (stat === 'str' || stat === 'craft')) { ctx.combat.addTemp(ctx.side || 'hero', stat, -n, ctx.label || 'Efecto'); return; }
  if (stat === 'life') { await hurt(p, n, { armor: false }); return; }
  if (stat === 'gold') p.gold = Math.max(0, p.gold - n);
  else if (stat === 'str') p.strC = Math.max(0, p.strC - n);          // los contadores solo quitan puntos ganados
  else if (stat === 'craft') p.craftC = Math.max(0, p.craftC - n);
  else if (stat === 'fate') p.fate = Math.max(0, p.fate - n);
  log(p.name + ' pierde ' + n + ' ' + STAT_NAME[stat] + '.', p.i); H.stat(p.i); H.fx('lose', { i: p.i, stat, n });
}
async function runOp(op, ctx) {
  const p = ctxP(ctx);
  if (ctx.ignoreNeg && NEG_OPS.has(op.op)) { log(p.name + ' ignora un efecto negativo (' + op.op + ').', p.i); return; }
  if (ctx.ignoreNeg && op.op === 'gain' && false) return;
  switch (op.op) {
    case 'gain': await gainStat(p, op.stat, op.n, ctx); break;
    case 'lose': await loseStat(p, op.stat, op.n, ctx); break;
    case 'heal': { const m = lifeMax(p); const was = p.life; p.life = Math.max(p.life, Math.min(m, p.life + op.n)); if (p.life > was) { log(p.name + ' recupera ' + (p.life - was) + ' vida' + pl(p.life - was) + '.', p.i); H.fx('heal', { i: p.i }); } H.stat(p.i); break; }
    case 'refillFate': { const m = fateMax(p); const was = p.fate; p.fate = Math.max(p.fate, Math.min(m, p.fate + op.n)); if (p.fate > was) log(p.name + ' recupera ' + (p.fate - was) + ' Destino.', p.i); H.stat(p.i); break; }
    case 'draw': await opDraw(op, ctx, p); break;
    case 'roll': await opRoll(op, ctx, p); break;
    case 'test': {
      const att = op.stat === 'str' ? strTotal(p) : craftTotal(p);
      const v = await rollDice(p, op.dice || 1, 'Prueba de ' + STAT_NAME[op.stat] + ' (≤ ' + att + ')');
      const ok = sum(v) <= att; log(p.name + ' saca ' + sum(v) + ' contra ' + STAT_NAME[op.stat] + ' ' + att + ': ' + (ok ? 'éxito' : 'fracaso') + '.', p.i);
      tl('test', 'Prueba de ' + STAT_NAME[op.stat] + ': sacaste ' + sum(v) + ' (tu ' + STAT_NAME[op.stat] + ' es ' + att + ') → ' + (ok ? 'éxito' : 'fallo') + ': ' + describeOps(ok ? op.success : op.fail), { ok, by: p.i });
      await H.testResult(p.i, { stat: op.stat, att, dice: v, total: sum(v), ok, text: describeOps(ok ? op.success : op.fail) });
      await runOps(ok ? op.success : op.fail, ctx); break;
    }
    case 'choice': await opChoice(op, ctx, p); break;
    case 'if': await runOps(cond(p, op.cond) ? op.then : op.else, ctx); break;
    case 'fight': {
      const e = op.enemy; const foe = { name: e.name, kind: e.kind, value: e.value, type: e.type };
      const r = await combat(p, foe, { ctx });
      if (r.res === 'win') { p.kills++; noteKill(p); await onWin(p, foe); await runOps(op.win, ctx); }
      else if (r.res === 'evade') { /* sin efecto */ }
      else if (op.lose && r.res === 'lose') { await runOps(op.lose, ctx); }
      else if (r.res === 'lose') { await hurt(p, 1, { armor: foe.kind === 'batalla' }); if (p.i === G.cur) throw SIGNAL_END; }
      else if (r.res === 'tie' && p.i === G.cur) throw SIGNAL_END;
      break;
    }
    case 'triton': await makeTriton(p, op.turns || 1); break;
    case 'missTurn': p.miss += op.n || 1; log(p.name + ' perderá ' + (op.n || 1) + ' turno' + pl(op.n || 1) + '.', p.i); break;
    case 'endTurn': if (p.i === G.cur) throw SIGNAL_END; break;
    case 'teleport': await opTeleport(op, ctx, p); break;
    case 'gainCard': await opGainCard(op, ctx, p); break;
    case 'loseObject': for (let k = 0; k < (op.n || 1); k++) await loseCardOf(p, 'objects', 'objeto'); break;
    case 'loseFollower': for (let k = 0; k < (op.n || 1); k++) await loseCardOf(p, 'followers', 'seguidor'); break;
    case 'loseSpell': for (let k = 0; k < (op.n || 1); k++) await loseCardOf(p, 'spells', 'hechizo'); break;
    case 'setAlign': await setAlign(p, op.to); break;
    case 'gainSello': await giveSello(p); break;
    case 'quest': {
      if (p.sello) { log(p.name + ' ya porta un Sello.', p.i); break; }
      if (p.quest) { log('La misión de ' + p.name + ' sigue en curso.', p.i); break; }
      p.quest = { need: op.kills, got: 0 }; log(p.name + ' acepta la misión: vencer ' + op.kills + ' enemigo' + pl(op.kills) + ' y volver a la Torre.', p.i); H.stat(p.i); break;
    }
    case 'market': await marketLoop(p); break;
    case 'sell': await sellLoop(p); break;
    case 'buyLives': await buyLivesOp(p, op.price || 1, 0); break;
    case 'everyone': for (const q of G.players) { if (q.dead) continue; await runOps(op.ops, Object.assign({}, ctx, { p: q.i })); } break;
    case 'others': for (const q of G.players) { if (q.dead || q.i === ctx.p) continue; await runOps(op.ops, Object.assign({}, ctx, { p: q.i })); } break;
    case 'moveSteps': await opMoveSteps(op, ctx, p); break;
    case 'log': log(op.text, p.i); break;
    case 'stayCard': ctx.stay = true; break;
    /* extensiones tolerantes (fuera de contrato) */
    case 'evade': if (ctx.combat) ctx.combat.evaded = true; break;
    case 'combatMod': if (ctx.combat) ctx.combat.addTemp(op.side || 'hero', op.stat || 'str', op.n || 0, ctx.label || 'Efecto'); break;
    default: log('(operación desconocida: ' + op.op + ')', p.i);
  }
  H.stat(p.i);
}
function noteKill(p) { if (p.quest) p.quest.got++; }
async function onWin(p, foe) {
  const g = abilN(p, 'goldOnWin'); if (g && !isTriton(p)) await gainStat(p, 'gold', g);
  const hh = abilN(p, 'healOnWin'); if (hh) await runOp({ op: 'heal', n: hh }, { p: p.i });
}
async function makeTriton(p, turns) {
  if (hasAbil(p, 'immuneTriton')) { log(p.name + ' es inmune a la transformación en tritón.', p.i); return; }
  const t = G.opts.triton3 ? Math.max(turns, 3) : turns;
  const was = p.triton > 0; p.triton = Math.max(p.triton, t); p.tritonFresh = (p.i === G.cur);
  if (G.opts.triton3 && !was) await dropAllForToad(p);
  log(p.name + ' se convierte en un tritón por ' + t + ' turno' + pl(t) + '.', p.i); H.fx('triton', { i: p.i }); H.sync();
}
/** Variante Sapo Terrible (Tritón eterno): al transformarse sueltas objetos, seguidores y oro en tu espacio */
async function dropAllForToad(p) {
  const n = p.objects.length + p.followers.length; p.objects.splice(0).forEach(c => dropCard(p, c)); p.followers.splice(0).forEach(c => dropCard(p, c));
  if (p.gold > 0) { G.goldAt = G.goldAt || {}; G.goldAt[p.at] = (G.goldAt[p.at] || 0) + p.gold; log(p.name + ' suelta ' + p.gold + ' oro en ' + spaceName(p.at) + '.', p.i); p.gold = 0; }
  if (n) log(p.name + ' suelta ' + n + ' carta' + pl(n) + ' en ' + spaceName(p.at) + ' al transformarse.', p.i); H.stat(p.i);
}
async function opDraw(op, ctx, p) {
  const n = op.n || 1;
  if (op.deck === 'adventure') { await dealToSpace(p, p.at, n, ctx); }
  else if (op.deck === 'spell') { for (let k = 0; k < n; k++) { const c = drawFrom('p'); if (c) await giveSpell(p, c); } }
  else if (op.deck === 'shop') { for (let k = 0; k < n; k++) { const c = drawFrom('s'); if (c) await giveShop(p, c); } }
}
async function opRoll(op, ctx, p) {
  const n = op.dice || 1; const v = await rollDice(p, n, op.label || 'Tirada');
  let r = sum(v); if (op.minus) { r -= op.minus === 'str' ? strTotal(p) : craftTotal(p); }
  const rows = op.table || []; if (!rows.length) return;
  let row = rows.find(x => r >= x.min && r <= x.max);
  if (!row) row = r < rows[0].min ? rows[0] : rows[rows.length - 1];
  log(p.name + ' obtiene ' + r + '.', p.i);
  if (row) { tl('roll', 'Tirada ' + r + ' → ' + describeOps(row.ops), { by: p.i }); await H.rollResult(p.i, { r, minus: op.minus ? (op.minus === 'str' ? 'Fuerza' : 'Astucia') : null, rows: rows.map(x => ({ min: x.min, max: x.max, text: describeOps(x.ops) })), hit: rows.indexOf(row) }); await runOps(row.ops, ctx); }
}
async function opChoice(op, ctx, p) {
  const opts = op.options.map(o => {
    const okIf = cond(p, o.if), okPay = canPay(p, o.cost), okStock = (o.ops || []).every(x => x.op !== 'gainCard' || hasSpecific(x.deck, x.id));
    return { label: o.label + (o.cost ? ' (' + costText(o.cost) + ')' : '') + (okStock ? '' : ' — agotado'), disabled: !okIf || !okPay || !okStock, why: !okIf ? 'No cumples la condición' : !okPay ? 'No puedes pagarlo' : !okStock ? 'No quedan copias de esa carta' : '', o };
  }).filter(x => !x.o.if || cond(p, x.o.if) || true);
  if (!opts.some(x => !x.disabled)) { log(p.name + ' no puede elegir ninguna opción.', p.i); return; }
  const k = await H.choose(p.i, { title: ctx.title || (ctx.card && cname(ctx.card)) || 'Decisión', prompt: op.prompt, options: opts, card: ctx.card, kind: 'choice' });
  if (k < 0 || opts[k].disabled) return;
  const o = opts[k].o; pay(p, o.cost); await runOps(o.ops, ctx);
}
async function opTeleport(op, ctx, p) {
  if (isInner(p)) { log('Nada puede sacar a ' + p.name + ' del Corazón Ardiente.', p.i); return; }
  let to = op.to;
  if (to === 'choose_outer' || to === 'choose_middle' || to === 'choose_any') {
    const rings = to === 'choose_outer' ? ['outer'] : to === 'choose_middle' ? ['middle'] : ['outer', 'middle'];
    const spaces = []; rings.forEach(r => DATA.board[r].forEach(s => { if (s.id !== p.at) spaces.push(s.id); }));
    to = await H.pickSpace(p.i, { prompt: 'Elige un espacio al que viajar', spaces, kind: 'tele' });
  }
  if (!SP[to]) return;
  const from = p.at; p.at = to; p.raft = 0; log(p.name + ' viaja a ' + spaceName(to) + '.', p.i); await teleH(p.i, from, to); H.sync();
  if (p.i === G.cur) { p.relocFlag = true; throw SIGNAL_RELOC; }
}
async function opMoveSteps(op, ctx, p) {
  if (isInner(p)) return;
  if (ctx.combat) { ctx.combat.evaded = true; ctx.combat.moveAfter = Math.abs(op.n || 1); return; }
  const n = Math.abs(op.n || 1); const r = ringOf(p), L = ringLen(r), i0 = SP[p.at].idx;
  const a = DATA.board[r][(i0 + n) % L].id, b = DATA.board[r][((i0 - n) % L + L) % L].id;
  let to = a;
  if (op.n < 0) to = b; else { to = await H.pickSpace(p.i, { prompt: 'Muévete ' + n + ' espacios: elige dirección', spaces: [a, b], kind: 'dir' }); }
  const path = pathTo(p.at, to, to === a ? 1 : -1);
  p.at = to; log(p.name + ' se mueve ' + n + ' espacios a ' + spaceName(to) + '.', p.i); await moveH(p.i, path);
  if (p.i === G.cur) { p.relocFlag = true; throw SIGNAL_RELOC; }
}
function pathTo(from, to, dir) { // ids intermedios + destino
  const f = SP[from], r = f.ring, L = ringLen(r), out = []; let i = f.idx; let guard = 0;
  while (DATA.board[r][i].id !== to && guard++ < L) { i = ((i + dir) % L + L) % L; out.push(DATA.board[r][i].id); }
  return out;
}
async function loseCardOf(p, zone, what) {
  const arr = p[zone]; if (!arr.length) return;
  let k = 0; if (arr.length > 1) k = await H.pickCard(p.i, { prompt: p.name + ': elige qué ' + what + ' pierdes', cards: arr, kind: 'lose' });
  const c = arr.splice(Math.max(0, k), 1)[0]; discard(c); log(p.name + ' pierde ' + lname(c) + '.', p.i); H.stat(p.i); await enforceCarry(p); await enforceSpellCap(p, true);
}
async function opGainCard(op, ctx, p) {
  const c = takeSpecific(op.deck, op.id); if (!c) { log('(no quedan copias de ' + op.id + ')'); return; }
  if (op.deck === 'spell') await giveSpell(p, c); else if (op.deck === 'shop') await giveShop(p, c); else await giveAdv(p, c, null);
}
async function giveSpell(p, c) {
  if (isTriton(p)) { discard(c); return; }
  p.spells.push(c); log(p.name + ' obtiene un hechizo.', p.i); H.fx('card', { i: p.i });
  await enforceSpellCap(p, true);
}
async function enforceSpellCap(p, interactive) {
  let cap = spellCap(p);
  if (p.triton > 0) return; // los tritones conservan hechizos pero no pueden usarlos
  while (p.spells.length > cap) {
    let k = 0; if (interactive !== false) k = await H.pickCard(p.i, { prompt: p.name + ': superas tu límite de hechizos (' + cap + '). Descarta uno', cards: p.spells, kind: 'discard' });
    const c = p.spells.splice(Math.max(0, k), 1)[0]; discard(c); log(p.name + ' descarta un hechizo.', p.i);
  }
}
async function giveShop(p, c) { if (cd(c).cat === 'seguidor') await giveFollower(p, c, null); else await giveObject(p, c, null); }
async function giveAdv(p, c, sp) { const cat = cd(c).cat; if (cat === 'seguidor') return giveFollower(p, c, sp); return giveObject(p, c, sp); }
async function giveObject(p, c, sp) { // devuelve true si lo toma
  const d = cd(c);
  if (isTriton(p)) { log(p.name + ' es un tritón: no puede tomar objetos.', p.i); if (sp) return false; discard(c); return false; }
  if (!alignOK(p, d)) { log(p.name + ' no puede poseer ' + d.name + ' por su alineamiento.', p.i); if (!sp) discard(c); return false; }
  p.objects.push(c); log(p.name + ' obtiene ' + d.name + '.', p.i); H.fx('card', { i: p.i });
  await enforceCarry(p); return true;
}
async function giveFollower(p, c, sp) {
  const d = cd(c);
  if (isTriton(p)) { log(p.name + ' es un tritón: no puede tener seguidores.', p.i); if (!sp) discard(c); return false; }
  if (!alignOK(p, d)) { log(p.name + ' no puede tener a ' + d.name + ' por su alineamiento.', p.i); if (!sp) discard(c); return false; }
  p.followers.push(c); log(d.name + ' se une a ' + p.name + '.', p.i); H.fx('card', { i: p.i });
  await enforceCarry(p); return true;
}
/** suelta una carta en el espacio del jugador; no podrá recogerla de nuevo ese turno */
function dropCard(p, c) { c.dropBy = p.i; c.dropTn = G.tn; (G.space[p.at] = G.space[p.at] || []).push(c); }
const justDropped = (p, c) => c.dropBy === p.i && c.dropTn === G.tn;
async function enforceCarry(p) {
  while (p.objects.length > carryLimit(p)) {
    const k = await H.pickCard(p.i, { prompt: p.name + ': llevas demasiados objetos (límite ' + carryLimit(p) + '). Suelta uno aquí', cards: p.objects, kind: 'drop' });
    const c = p.objects.splice(Math.max(0, k), 1)[0]; dropCard(p, c); log(p.name + ' deja ' + cname(c) + ' en ' + spaceName(p.at) + '.', p.i);
  }
}
async function setAlign(p, to) {
  if (p.align === to) return;
  if (p.alignChanged) { log(p.name + ' ya cambió de alineamiento este turno.', p.i); return; }
  p.align = to; p.alignChanged = true; log(p.name + ' ahora es ' + ALIGN_NAME[to] + '.', p.i); H.fx('align', { i: p.i });
  for (const zone of ['objects', 'followers']) for (let k = p[zone].length - 1; k >= 0; k--) { const c = p[zone][k]; if (!alignOK(p, cd(c))) { p[zone].splice(k, 1); dropCard(p, c); log(p.name + ' deja ' + cname(c) + ' (no es compatible con su alineamiento).', p.i); } }
  H.sync(); await enforceCarry(p); await enforceSpellCap(p, true);
}
async function giveSello(p) {
  if (p.sello) { log(p.name + ' ya porta un Sello.', p.i); return false; }
  if (!G.sellosLeft.length) { log('No quedan Sellos de Ceniza.'); return false; }
  p.sello = G.sellosLeft.shift(); p.quest = null; log(p.name + ' obtiene el ' + SEL[p.sello].name + '.', p.i); H.fx('sello', { i: p.i }); H.stat(p.i); return true;
}
function priceOf(p, c) { const d = cd(c); return Math.max(1, (d.price || 1) - abilN(p, 'buyDiscount')); }
async function marketLoop(p) {
  if (isTriton(p)) { log(p.name + ' es un tritón: no puede comprar.', p.i); return; }
  for (let guard = 0; guard < 12; guard++) {
    const items = G.market.map(c => { const pr = priceOf(p, c); const d = cd(c); return { c, price: pr, ok: p.gold >= pr && alignOK(p, d), why: !alignOK(p, d) ? 'Tu alineamiento no puede poseerlo' : p.gold < pr ? 'Oro insuficiente' : '' }; });
    if (!items.length) { log('El mercado está vacío.'); return; }
    const k = await H.market(p.i, { items, gold: p.gold });
    if (k < 0 || !items[k] || !items[k].ok) return;
    const it = items[k]; p.gold -= it.price; G.market.splice(k, 1); const nc = drawFrom('s'); if (nc) G.market.push(nc);
    tl('note', 'Compraste ' + cname(it.c) + ' por ' + it.price + ' oro', { by: p.i, cards: [cref(it.c)] }); log(p.name + ' compra ' + cname(it.c) + ' por ' + it.price + ' oro.', p.i); H.fx('buy', { i: p.i }); H.stat(p.i);
    await giveShop(p, it.c);
  }
}
function sellValue(c) { const d = cd(c); return d.sellable != null ? d.sellable : (d.price ? Math.max(1, Math.floor(d.price / 2)) : 1); }
async function sellLoop(p) {
  if (isTriton(p)) { log(p.name + ' es un tritón: no puede vender.', p.i); return; }
  for (let guard = 0; guard < 8 && p.objects.length; guard++) {
    const items = p.objects.map(c => ({ c, price: sellValue(c) }));
    const k = await H.sell(p.i, { items }); if (k < 0 || !items[k]) return;
    const c = p.objects.splice(k, 1)[0]; p.gold += items[k].price; tl('note', 'Vendiste ' + cname(c) + ' por ' + items[k].price + ' oro', { by: p.i }); discard(c); log(p.name + ' vende ' + cname(c) + ' por ' + items[k].price + ' oro.', p.i); H.fx('sell', { i: p.i }); H.stat(p.i); await enforceCarry(p); await enforceSpellCap(p, true);
  }
}
async function buyLivesOp(p, price, min) {
  const max = Math.max(0, lifeMax(p) - p.life); if (!max) { log(p.name + ' ya tiene todas sus vidas.', p.i); return 0; }
  const afford = Math.floor(p.gold / price); const cap = Math.min(max, afford); if (cap < 1 && min < 1) { log(p.name + ' no tiene oro para comprar vidas.', p.i); return 0; }
  const k = await H.buyLives(p.i, { price, max: cap, gold: p.gold, min: Math.min(min, cap), free: false, cur: p.life, lifeMax: lifeMax(p) });
  const n = Math.max(0, Math.min(cap, k)); if (n > 0) { p.gold -= n * price; p.life += n; log(p.name + ' compra ' + n + ' vida' + pl(n) + ' por ' + (n * price) + ' oro.', p.i); H.fx('heal', { i: p.i }); H.stat(p.i); }
  return n;
}

/* ---------- cartas en espacios ---------- */
async function dealToSpace(p, sp, n, ctx) {
  const list = G.space[sp] = G.space[sp] || []; const fresh = [];
  for (let k = 0; k < n; k++) { const c = drawFrom('a'); if (!c) break; list.push(c); fresh.push(c); }
  if (fresh.length) await H.reveal(p.i, fresh, { sp });
  return fresh;
}
function spaceCards(sp) { return G.space[sp] || []; }
function removeFromSpace(sp, c) { const l = G.space[sp] || []; const ix = l.indexOf(c); if (ix >= 0) l.splice(ix, 1); }

async function encounterSpace(p, sp) {
  const def = SP[sp].def; const ctx = { p: p.i, sp, done: new Set(), title: def.name };
  const ig = abil(p, 'ignoreTerrain').some(a => a.terrain === def.terrain); if (ig) ctx.ignoreNeg = true;
  log(p.name + ' encuentra el espacio: ' + def.name + '.', p.i); tl('enc', 'Encuentras el espacio: ' + def.name);
  if (abil(p, 'drawSpellAtSpace').some(a => a.terrain === def.terrain)) { const c = drawFrom('p'); if (c) await giveSpell(p, c); }
  if (sp === 'puerta_runas') { await runeGate(p); return; }
  if (sp === 'torre_oraculo' && p.quest && p.quest.got >= p.quest.need) { log(p.name + ' cumplió la misión del Oráculo.', p.i); await giveSello(p); return; }
  if (sp === 'torre_oraculo' && p.quest) { log('La misión de ' + p.name + ' sigue en curso: ' + p.quest.got + '/' + p.quest.need + ' enemigos vencidos.', p.i); }
  else await runOps(def.ops, ctx);
  if (def.draw > 0) {
    const have = spaceCards(sp).length; const need = Math.max(0, def.draw - have);
    log('Roba ' + def.draw + ': ' + (need ? 'se roban ' + need + ' carta' + pl(need) : 'ya hay suficientes cartas') + '.');
    if (need) { const fresh = await dealToSpace(p, sp, need, ctx); await extraDraw(p, sp, fresh); }
  }
  await resolveSpaceCards(p, sp, ctx);
}
async function extraDraw(p, sp, fresh) {
  if (!hasAbil(p, 'extraDrawChoose') || !fresh.length) return;
  const e = await dealToSpace(p, sp, 1, {}); if (!e.length) return;
  const all = [...fresh, ...e]; const k = await H.pickCard(p.i, { prompt: p.name + ': robas una carta extra. Descarta una sin resolverla', cards: all, kind: 'discard' });
  const c = all[Math.max(0, k)]; removeFromSpace(sp, c); discard(c); log(p.name + ' descarta ' + cname(c) + ' sin resolverla.', p.i);
}
async function resolveSpaceCards(p, sp, ctx) {
  const done = ctx.done || (ctx.done = new Set());
  for (let guard = 0; guard < 40; guard++) {
    const pend = spaceCards(sp).filter(c => !done.has(c.u) && !justDropped(p, c)); if (!pend.length) break;
    const minNum = Math.min(...pend.map(c => cd(c).num || 9));
    const grp = pend.filter(c => (cd(c).num || 9) === minNum);
    const first = grp[0]; const en = grp.filter(c => cd(c).cat === 'enemigo');
    if (en.length) {
      // varios enemigos luchan como uno solo solo si comparten nº de encuentro (grp) Y tipo de ataque; batalla y psíquico nunca se mezclan
      const ek = c => cd(c).enemy.kind; const k = en.some(c => ek(c) === 'batalla') ? 'batalla' : ek(en[0]);
      await fightCards(p, sp, en.filter(c => ek(c) === k), ctx);
    } else { done.add(first.u); await resolveCard(p, sp, first, ctx); }
  }
}
async function fightCards(p, sp, foes, ctx) {
  foes.forEach(c => ctx.done.add(c.u));
  const ds = foes.map(cd);
  const foe = { name: ds.map(d => d.name).join(' + '), kind: ds[0].enemy.kind, value: sum(ds.map(d => d.enemy.value)), type: ds[0].enemy.type, cards: foes, types: ds.map(d => d.enemy.type) };
  const r = await combat(p, foe, { ctx, sp });
  if (r.res === 'win') {
    for (const c of foes) { removeFromSpace(sp, c); p.trophies.push(c); p.kills++; noteKill(p); }
    log(p.name + ' vence a ' + foe.name + ' y guarda ' + (foes.length > 1 ? 'los trofeos' : 'el trofeo') + '.', p.i); H.fx('trophy', { i: p.i }); H.stat(p.i);
    await onWin(p, foe);
  } else if (r.res === 'lose') { await hurt(p, 1, { armor: foe.kind === 'batalla' }); throw SIGNAL_END; }
  else if (r.res === 'tie') { if (abil(p, 'fateOnTie').length) { p.fate++; log(p.name + ' gana 1 Destino por el empate.', p.i); } throw SIGNAL_END; }
}
async function resolveCard(p, sp, c, ctx) {
  const d = cd(c); tl('card', 'Carta: ' + d.name, { cards: [cref(c)], by: p.i }); const cx = Object.assign({}, ctx, { card: c, stay: false, title: d.name });
  switch (d.cat) {
    case 'objeto': case 'seguidor': {
      await H.cardShow(p.i, c, { mode: 'take', sp });
      const ok = d.cat === 'objeto' ? await giveObject(p, c, sp) : await giveFollower(p, c, sp);
      if (ok) removeFromSpace(sp, c); else if (!isTriton(p) && !alignOK(p, d)) { /* queda en el espacio */ }
      break;
    }
    default: {
      await H.cardShow(p.i, c, { mode: 'resolve', sp });
      try { await runOps(d.ops, cx); }
      finally {
        if (!(d.stays || cx.stay)) { removeFromSpace(sp, c); discard(c); }
      }
    }
  }
}

/* ---------- combate ---------- */
function fighterCalc(p, kind, foeType, temp) {
  // devuelve {attr, base, mods:[{l,n}], total}
  const t = isTriton(p); const attr = kind === 'psiquico' ? 'craft' : 'str';
  const base = t ? 1 : (attr === 'str' ? strBase(p) : craftBase(p)); const mods = [];
  if (!t) {
    // un solo arma a la vez: de los OBJETOS con bono de combate (battle/psychic) solo cuenta el mejor; los seguidores suman como habilidades
    let wBest = 0, wName = null;
    for (const c of ownedCards(p)) {
      const m = cd(c).mods; if (!m) continue; const w = kind === 'batalla' ? (m.battle || 0) : (m.psychic || 0);
      if (m[attr]) mods.push({ l: cd(c).name, n: m[attr] });
      if (w) { if (p.objects.includes(c)) { if (w > wBest) { wBest = w; wName = cd(c).name; } } else mods.push({ l: cd(c).name, n: w }); }
    }
    if (wBest) mods.push({ l: wName + ' (arma)', n: wBest });
    const ab = kind === 'batalla' ? abilN(p, 'battleBonus') : abilN(p, 'psychicBonus'); if (ab) mods.push({ l: 'Habilidad', n: ab });
    const bt = abil(p, 'bonusVsType').filter(a => a.type === foeType).reduce((s, a) => s + (a.n || 0), 0); if (bt) mods.push({ l: 'Contra ' + (TYPE_NAME[foeType] || foeType), n: bt });
  }
  (temp || []).forEach(x => { if (x.stat === attr) mods.push({ l: x.l, n: x.n }); });
  return { attr, base, mods, total: base + sum(mods.map(m => m.n)) };
}
function castableNow(p, c, phase, v) { // phase: 'combat'|'idle'|'other'
  if (isTriton(p) || p.dead) return false;
  const d = cd(c);
  if (phase === 'combat') { if (isCounter(c)) return false; if (!(d.when === 'combate' || d.when === 'cualquiera')) return false; if (v && v.mode === 'creature' && v.inner) return false; }
  else if (phase === 'idle') { if (isCounter(c)) return false; if (!(d.when === 'propio' || d.when === 'cualquiera')) return false; }
  else if (phase === 'other') { if (d.when !== 'cualquiera' || isCounter(c)) return false; }
  if (G.cur === p.i && !p.startSet.includes(c.u)) return false;
  if (G.cur !== p.i && p.otherCast >= 1) return false;
  return true;
}
function usableItem(p, c, phase) {
  if (isTriton(p) || p.dead) return false; const u = cd(c).use; if (!u) return false;
  if (phase === 'combat') return u.when === 'combate' || u.when === 'cualquiera';
  return (u.when === 'turno' || u.when === 'cualquiera') && p.i === G.cur;
}
async function combat(p, foe, o) {
  o = o || {}; const inner = isInner(p) || o.inner; const ctx0 = o.ctx || { p: p.i };
  const v = makeView(p, foe, { mode: 'creature', inner });
  await H.ensure(p.i); await H.combatOpen(v);
  let evade = false;
  try {
    // preparación
    for (let guard = 0; guard < 20; guard++) {
      const acts = combatActions(p, v);
      const a = await H.combatPrep(v, acts);
      if (!a || a.t === 'fight') break;
      if (a.t === 'evade') { evade = true; break; }
      if (a.t === 'attr') { v.kind = a.k; recalc(v); await H.combatUpdate && H.combatUpdate(v); continue; }
      if (a.t === 'spell') { const c = p.spells.find(x => x.u === a.u); if (c) await castSpell(p, c, { combat: v, phase: 'combat' }); }
      if (a.t === 'item') { const c = ownedCards(p).find(x => x.u === a.u); if (c) await useItem(p, c, { combat: v }); }
      recalc(v); if (H.combatUpdate) H.combatUpdate(v);
      if (v.evaded) { evade = true; break; }
    }
    if (evade) { log(p.name + ' evade a ' + foe.name + '.', p.i); tl('fight', 'Evadiste a ' + foe.name, { res: 'evade' }); await H.combatResult(v, 'evade'); if (v.moveAfter) { await H.combatClose(v); v.closed = true; await opMoveSteps({ n: v.moveAfter }, { p: p.i }, p); } return { res: 'evade' }; }
    const vals = [d6(), d6()]; await H.combatRoll(v, vals, {});
    if (canReroll(p)) { const yes = await H.combatReroll(v, 'hero'); if (yes) { await payReroll(p); vals[0] = d6(); await H.combatRoll(v, vals, { only: 0 }); } }
    v.dice = vals; const mine = v.hero.total + vals[0], theirs = v.foe.total + vals[1]; v.hero.sumv = mine; v.foe.sumv = theirs;
    const res = mine > theirs ? 'win' : mine < theirs ? 'lose' : 'tie';
    log(p.name + ' (' + mine + ') contra ' + foe.name + ' (' + theirs + '): ' + (res === 'win' ? 'victoria' : res === 'lose' ? 'derrota' : 'empate') + '.', p.i);
    { const tc = foe.cards && foe.cards.length ? foe.cards.map(cref) : null; const cls = tc && res === 'win' ? ' (trofeo de ' + (trophyClass(foe.cards[0]) === 'craft' ? 'Astucia' : 'Fuerza') + ')' : ''; tl('fight', res === 'win' ? 'Venciste a ' + foe.name + ' (' + mine + ' contra ' + theirs + ')' + cls : res === 'lose' ? 'Perdiste contra ' + foe.name + ' (' + mine + ' contra ' + theirs + '): −1 Vida si no te protege la armadura' : 'Empataste con ' + foe.name + ' (' + mine + ' contra ' + theirs + '): tu turno termina', { cards: tc, res }); }
    await H.combatResult(v, res);
    return { res, mine, theirs };
  } finally { if (!v.closed) await H.combatClose(v); }
}
function makeView(p, foe, o) {
  const v = { mode: o.mode, inner: o.inner, p: p.i, kind: foe.kind, foe, temp: [], evaded: false, hero: { i: p.i, name: p.name, ch: p.ch, color: p.color }, foeSide: { name: foe.name } };
  v.foe = { name: foe.name, kind: foe.kind, type: foe.type, value: foe.value, golem: foe.golem, boss: foe.boss, cards: foe.cards || [], types: foe.types, base: foe.value, mods: [], total: foe.value, card: foe.cards && foe.cards[0] || null, char: foe.char != null ? foe.char : null };
  v.addTemp = (side, stat, n, l) => { v.temp.push({ side, stat, n, l }); recalc(v); };
  recalc(v); return v;
}
function recalc(v) {
  const p = P(v.p); const h = fighterCalc(p, v.kind, v.foe.type, v.temp.filter(t => t.side === 'hero'));
  Object.assign(v.hero, { attr: h.attr, base: h.base, mods: h.mods, total: h.total });
  if (v.mode === 'creature') { const ft = v.temp.filter(t => t.side === 'foe'); v.foe.mods = ft.map(t => ({ l: t.l, n: t.n })); v.foe.total = Math.max(0, v.foe.base + sum(v.foe.mods.map(m => m.n))); v.foe.attr = v.kind === 'psiquico' ? 'craft' : 'str'; }
  else { const q = P(v.foe.char); const f = fighterCalc(q, v.kind, 'humano', v.temp.filter(t => t.side === 'foe')); Object.assign(v.foe, { attr: f.attr, base: f.base, mods: f.mods, total: f.total }); }
}
function combatActions(p, v) {
  const acts = [{ t: 'fight' }];
  if (v.mode === 'creature') {
    if (!v.inner && (hasAbil(p, 'evadeAll') || hasMod(p, 'evade'))) acts.push({ t: 'evade' });
    if (hasAbil(p, 'psychicInBattle') && v.foe.kind === 'batalla') acts.push({ t: 'attr', k: v.kind === 'batalla' ? 'psiquico' : 'batalla' });
  }
  p.spells.forEach(c => { if (castableNow(p, c, 'combat', v)) acts.push({ t: 'spell', u: c.u, name: cname(c), text: cd(c).text }); });
  ownedCards(p).forEach(c => { if (usableItem(p, c, 'combat')) acts.push({ t: 'item', u: c.u, name: cname(c), text: cd(c).text }); });
  return acts;
}
async function castSpell(p, c, o) {
  o = o || {}; const d = cd(c); const i = p.spells.indexOf(c); if (i < 0) return false;
  let target = p.i;
  if (d.target === 'otro') {
    const cands = G.players.filter(q => q.i !== p.i && !q.dead);
    if (!cands.length) return false;
    const k = await H.choose(p.i, { title: 'Hechizo: ' + d.name, prompt: 'Elige a quién lanzarlo', options: cands.map(q => ({ label: q.name + ' (' + chr(q).name + ')' })), cancel: true, kind: 'target' });
    if (k < 0) return false; target = cands[k].i;
  }
  p.spells.splice(i, 1); discard(c);
  if (G.cur === p.i) p.castN++; else p.otherCast++;
  if (target !== p.i && await counterSpell(P(target), p, d)) return true;
  tl('spell', (p.i === G.cur ? 'Lanzaste ' : p.name + ' lanzó ') + d.name + (target !== p.i ? ' sobre ' + P(target).name : ''), { by: p.i, used: c.u, cards: [cref(c)] });
  log(p.name + ' lanza ' + d.name + (target !== p.i ? ' sobre ' + P(target).name : '') + '.', p.i); H.fx('spell', { i: p.i, target, name: d.name });
  const ctx = { p: target, caster: p.i, spell: true, label: d.name, title: d.name, side: d.target === 'enemigo' ? 'foe' : 'hero' };
  if (o.combat) { ctx.combat = o.combat; if (d.target === 'enemigo' && o.combat.mode === 'duel') ctx.side = 'foe'; }
  await runOps(d.ops, ctx); H.sync(); return true;
}
const isCounter = c => c.id === 'sp_anulacion';
async function counterSpell(t, caster, d) {
  const cs = t.spells.filter(isCounter); if (!cs.length || isTriton(t) || t.dead) return false;
  await H.ensure(t.i);
  const k = await H.choose(t.i, { title: '¿' + t.name + ' responde?', prompt: caster.name + ' lanza ' + d.name + ' sobre ti. ¿Usas Anulación?', options: [{ label: 'Anular el hechizo' }, { label: 'Dejarlo pasar' }], kind: 'counter' });
  if (k !== 0) return false;
  const c = cs[0]; t.spells.splice(t.spells.indexOf(c), 1); discard(c); log(t.name + ' anula el hechizo ' + d.name + ' de ' + caster.name + '.', t.i); H.fx('spell', { i: t.i, target: t.i, name: 'Anulación' }); return true;
}
async function useItem(p, c, o) {
  o = o || {}; const d = cd(c), u = d.use; if (!u) return false;
  tl('item', 'Usaste ' + d.name, { by: p.i, used: u.once ? c.u : null, cards: [cref(c)] }); log(p.name + ' usa ' + d.name + '.', p.i); H.fx('item', { i: p.i });
  if (u.once) { const z = p.objects.includes(c) ? p.objects : p.followers; z.splice(z.indexOf(c), 1); discard(c); }
  await runOps(u.ops, { p: p.i, label: d.name, title: d.name, combat: o.combat, side: 'hero' }); await enforceCarry(p); H.sync(); return true;
}

/* ---------- cruces: puente, balsa, puerta ---------- */
function crossTarget(fromId, toRing) { // espacio del otro anillo más cercano en la misma dirección
  const g = GEO[fromId]; const k = toRing === 'middle' ? 1.6 / 2.0 : 2.0 / 1.6; let best = null, bd = 1e9;
  DATA.board[toRing].forEach(s => { const q = GEO[s.id]; const d = Math.hypot(q.x - g.x * k, q.z - g.z * k); if (d < bd) { bd = d; best = s.id; } });
  return best;
}
/** Cruzar el puente: solo cuando la tirada te llevaría MÁS ALLÁ del puente (caer justo en su espacio no lo activa).
    `rem` = pasos que sobran de la tirada: tras vencer o evadir al Gólem los avanzas por el Altiplano (eliges dirección) y encuentras el espacio de llegada. */
async function crossBridge(p, rem) {
  if (SP[p.at].ring !== 'outer') return;
  const foe = { name: 'Gólem Vigía', kind: 'batalla', value: 9, type: 'monstruo', golem: true };
  log('El Gólem Vigía custodia el puente.', p.i);
  const r = await combat(p, foe, { bridge: true });
  if (r.res === 'win' || r.res === 'evade') {
    const to = bridgeSpaces().mid; const from = p.at; p.at = to; log(p.name + ' cruza el Puente y llega a ' + spaceName(to) + '.', p.i); await teleH(p.i, from, to, { bridge: true }); H.sync();
    if (r.res === 'win') { p.kills++; noteKill(p); await onWin(p, foe); }
    if (rem > 0) {
      const rg = ringOf(p), L = ringLen(rg), i0 = SP[p.at].idx; const a = DATA.board[rg][(i0 + rem) % L].id, b = DATA.board[rg][((i0 - rem) % L + L) % L].id;
      const to2 = a === b ? a : await H.pickSpace(p.i, { prompt: 'Cruzaste el puente: te quedan ' + rem + ' espacio' + pl(rem) + ' de movimiento. Elige dirección', spaces: [a, b], kind: 'dir' });
      const dir = to2 === b && a !== b ? -1 : 1; const path = pathTo(p.at, to2, dir); p.at = to2; log(p.name + ' sigue su camino ' + rem + ' espacio' + pl(rem) + ' hasta ' + spaceName(to2) + '.', p.i); await moveH(p.i, path); H.sync();
    }
    return;
  } else if (r.res === 'lose') { await hurt(p, 1, { armor: true }); }
  throw SIGNAL_END;
}
async function runeGate(p) {
  const a = strTotal(p), b = craftTotal(p);
  const k = await H.choose(p.i, { title: 'Puerta de las Runas', prompt: 'Tira 2 dados: debes sacar un total igual o menor que tu atributo.', options: [{ label: 'Probar con Fuerza (' + a + ')' }, { label: 'Probar con Astucia (' + b + ')' }, { label: 'No intentarlo' }], kind: 'gate' });
  if (k < 0 || k === 2) return;
  const att = k === 0 ? a : b; const v = await rollDice(p, 2, 'Puerta de las Runas (≤ ' + att + ')'); const s = sum(v);
  if (s <= att) {
    log(p.name + ' saca ' + s + ' y la Puerta de las Runas se abre.', p.i); const from = p.at; p.at = INNER_IDS[0]; p.innerPending = false; p.retreat = false; await teleH(p.i, from, p.at, { gate: true }); H.sync();
  } else log(p.name + ' saca ' + s + ' y la Puerta permanece cerrada.', p.i);
  throw SIGNAL_END;
}
function bridgeSpaces() { return { out: 'puente', mid: SP.orilla_alta ? 'orilla_alta' : crossTarget('puente', 'middle') }; }
function canBuildRaft(p) { return !isTriton(p) && ringOf(p) === 'outer' && SP[p.at].def.terrain === 'bosque' && (hasMod(p, 'raftMaterial') || hasAbil(p, 'raftWithoutAxe')) && p.raft === 0; }

/* ---------- región interior ---------- */
async function innerTurn(p) {
  const idx = SP[p.at].idx;
  if (p.retreat) {
    if (idx === 0) { const to = 'puerta_runas'; const from = p.at; p.at = to; p.retreat = false; p.innerPending = false; log(p.name + ' sale del Corazón Ardiente.', p.i); await teleH(p.i, from, to, { gate: true }); H.sync(); return; }
    const to = INNER_IDS[idx - 1]; const from = p.at; p.at = to; p.innerPending = false; log(p.name + ' retrocede a ' + spaceName(to) + '.', p.i); await moveH(p.i, [to]); H.sync(); return;
  }
  const others = (idx === 0 || idx === 5 || idx === 6) ? G.players.filter(q => q.i !== p.i && q.at === p.at && !q.dead) : [];
  const opts = [], acts = [];
  const pending = p.innerPending;
  const nextName = idx < 6 ? spaceName(INNER_IDS[idx + 1]) : '';
  if (idx === 6) { opts.push({ label: 'Enfrentar al Wyrm Anciano de Ceniza' }); acts.push('act'); }
  else if (pending) { opts.push({ label: 'Reintentar: ' + spaceName(p.at) }); acts.push('act'); }
  else { opts.push({ label: 'Avanzar a ' + nextName }); acts.push('adv'); }
  opts.push({ label: idx === 0 ? 'Salir del Corazón Ardiente' : 'Retroceder hacia la Puerta' }); acts.push('back');
  others.forEach(q => { opts.push({ label: 'Atacar a ' + q.name }); acts.push('atk' + q.i); });
  await H.waitRoll(p.i, { inner: true });
  const k = await H.choose(p.i, { title: 'Corazón Ardiente', prompt: 'Avanzas un espacio por turno. ' + SP[p.at].def.text, options: opts, kind: 'inner' });
  const a = acts[Math.max(0, k)];
  if (a === 'back') { p.retreat = true; await innerTurn(p); return; }
  if (a && a.startsWith('atk')) { await duel(p, P(+a.slice(3))); return; }
  if (a === 'adv') { const from = p.at; p.at = INNER_IDS[idx + 1]; p.innerPending = true; log(p.name + ' avanza a ' + spaceName(p.at) + '.', p.i); await moveH(p.i, [p.at]); H.sync();
    if (G.opts.race && p.at === 'trono') { G.winner = p.i; log('¡' + p.name + ' llega primero al Trono de Ceniza y gana la carrera!', p.i); await H.victory(p.i); return; } }
  await innerEffect(p);
}
async function innerEffect(p) {
  const id = p.at, idx = SP[id].idx; const back = async () => { const from = p.at; p.at = INNER_IDS[0]; p.innerPending = false; log(p.name + ' es arrojado de vuelta a la Llanura de los Ecos.', p.i); await teleH(p.i, from, p.at, { back: true }); H.sync(); };
  switch (id) {
    case 'llanura_ecos': p.innerPending = false; return;
    case 'canon_brasas': p.innerPending = false; return;
    case 'minas': case 'osario': {
      const v = await rollDice(p, 3, id === 'minas' ? 'Minas Susurrantes: 3 dados − Astucia' : 'Osario Hundido: 3 dados − Fuerza');
      const r = sum(v) - (id === 'minas' ? craftTotal(p) : strTotal(p));
      if (r <= 0) { p.innerPending = false; log(p.name + ' (' + r + ') supera ' + spaceName(id) + ' y podrá avanzar.', p.i); }
      else if (r <= 3) { log(p.name + ' (' + r + ') se pierde en ' + spaceName(id) + ' y pierde el turno.', p.i); }
      else await back();
      return;
    }
    case 'guarida_huargo': {
      const v = await rollDice(p, 2, 'Fuerza del Huargo Rúnico (2 dados)', { reroll: false }); const foe = { name: 'Huargo Rúnico', kind: 'batalla', value: sum(v), type: 'monstruo' };
      const r = await combat(p, foe, { inner: true });
      if (r.res === 'win') { p.kills++; noteKill(p); await onWin(p, foe); if (p.sello) { p.innerPending = false; log(p.name + ' vence al Huargo y el Sello le abre el camino.', p.i); } else { log('Sin Sello no puede avanzar.', p.i); await back(); } }
      else if (r.res === 'lose') await hurt(p, 1, { armor: true });
      return;
    }
    case 'fosas': {
      const v = await rollDice(p, 1, 'Fosas de los Sombríos: cuántos acechan'); const n = v[0]; log(n + ' sombrío' + pl(n) + ' acecha' + (n === 1 ? '' : 'n') + ' en las fosas.', p.i);
      for (let k = 1; k <= n; k++) {
        const foe = { name: 'Sombrío ' + k + '/' + n, kind: 'batalla', value: 4, type: 'espiritu' };
        const r = await combat(p, foe, { inner: true });
        if (r.res === 'win') { p.kills++; noteKill(p); await onWin(p, foe); continue; }
        if (r.res === 'lose') await hurt(p, 1, { armor: true });
        return;
      }
      if (p.sello) { p.innerPending = false; log(p.name + ' atraviesa las Fosas con ayuda del Sello.', p.i); } else { log('Sin Sello no puede avanzar.', p.i); await back(); }
      return;
    }
    case 'trono': {
      const k = await H.choose(p.i, { title: 'El Trono de Ceniza', prompt: 'El Wyrm Anciano despierta. ¿Cómo lo enfrentas?', options: [{ label: 'Batalla (Fuerza ' + strTotal(p) + ')' }, { label: 'Psíquico (Astucia ' + craftTotal(p) + ')' }], kind: 'boss' });
      await H.bossIntro(p.i);
      const foe = { name: 'Wyrm Anciano de Ceniza', kind: k === 1 ? 'psiquico' : 'batalla', value: 10, type: 'dragon', boss: true };
      const r = await combat(p, foe, { inner: true });
      if (r.res === 'win') { G.winner = p.i; log('¡' + p.name + ' derrota al Wyrm Anciano y se sienta en el Trono de Ceniza!', p.i); await H.victory(p.i); }
      else if (r.res === 'lose') await hurt(p, 1, { armor: foe.kind === 'batalla' });
      return;
    }
  }
}

/* ---------- combate entre personajes ---------- */
async function duel(a, b) {
  if (isInner(a) && !['llanura_ecos', 'canon_brasas', 'trono'].includes(a.at)) { log('Aquí no se puede combatir contra personajes.'); return; }
  await H.ensure(a.i);
  const k = await H.choose(a.i, { title: 'Combate contra ' + b.name, prompt: 'Elige cómo atacar', options: [{ label: 'Batalla (Fuerza ' + strTotal(a) + ' vs ' + strTotal(b) + ')' }, { label: 'Psíquico (Astucia ' + craftTotal(a) + ' vs ' + craftTotal(b) + ')' }], kind: 'duelkind' });
  const kind = k === 1 ? 'psiquico' : 'batalla';
  if (!isInner(b) && !isTriton(b) && !b.dead && (hasAbil(b, 'evadeAll') || hasMod(b, 'evade'))) {   // el atacado puede evadir si tiene un medio
    await H.ensure(b.i); const ek = await H.choose(b.i, { title: '¿Evades el ataque de ' + a.name + '?', prompt: a.name + ' te ataca (' + KIND_NAME[kind] + '). Puedes evadirlo con tu habilidad u objeto.', options: [{ label: 'Evadir el ataque' }, { label: 'Combatir' }], kind: 'duelevade' });
    if (ek === 0) { log(b.name + ' evade el ataque de ' + a.name + '.', b.i); tl('fight', b.name + ' evadió tu ataque', { res: 'evade', by: a.i }); H.sync(); if (a.i === G.cur) throw SIGNAL_END; return; }
  }
  const v = makeView(a, { name: b.name, kind, value: 0, type: 'humano', char: b.i }, { mode: 'duel', inner: false }); v.foe.char = b.i; recalc(v);
  log(a.name + ' ataca a ' + b.name + ' (' + KIND_NAME[kind] + ').', a.i);
  await H.combatOpen(v);
  try {
    for (const q of [a, b]) {
      for (let guard = 0; guard < 10; guard++) {
        await H.ensure(q.i);
        const acts = [{ t: 'fight' }];
        q.spells.forEach(c => { if (q.i === a.i ? castableNow(q, c, 'combat', v) : (isTriton(q) ? false : (cd(c).when === 'combate' || cd(c).when === 'cualquiera') && q.otherCast < 1)) acts.push({ t: 'spell', u: c.u, name: cname(c), text: cd(c).text }); });
        ownedCards(q).forEach(c => { if (q.i === a.i && usableItem(q, c, 'combat')) acts.push({ t: 'item', u: c.u, name: cname(c), text: cd(c).text }); });
        if (acts.length === 1) break;
        v.actor = q.i; const ac = await H.combatPrep(v, acts);
        if (!ac || ac.t === 'fight') break;
        const side = q.i === a.i ? 'hero' : 'foe';
        if (ac.t === 'spell') { const c = q.spells.find(x => x.u === ac.u); if (c) { v.sideCaster = side; await castSpellDuel(q, c, v, side); } }
        if (ac.t === 'item') { const c = ownedCards(q).find(x => x.u === ac.u); if (c) await useItem(q, c, { combat: v }); }
        recalc(v); if (H.combatUpdate) H.combatUpdate(v);
      }
    }
    v.actor = null; const vals = [d6(), d6()]; await H.combatRoll(v, vals, {});
    if (canReroll(a)) { await H.ensure(a.i); if (await H.combatReroll(v, 'hero')) { await payReroll(a); vals[0] = d6(); await H.combatRoll(v, vals, { only: 0 }); } }
    if (canReroll(b)) { await H.ensure(b.i); if (await H.combatReroll(v, 'foe')) { await payReroll(b); vals[1] = d6(); await H.combatRoll(v, vals, { only: 1 }); } }
    v.dice = vals; const m1 = v.hero.total + vals[0], m2 = v.foe.total + vals[1]; v.hero.sumv = m1; v.foe.sumv = m2;
    const res = m1 > m2 ? 'win' : m1 < m2 ? 'lose' : 'tie';
    tl('fight', res === 'win' ? 'Venciste a ' + b.name + ' en duelo (' + m1 + ' contra ' + m2 + ')' : res === 'lose' ? 'Perdiste el duelo contra ' + b.name + ' (' + m1 + ' contra ' + m2 + ')' : 'Duelo empatado con ' + b.name + ' (' + m1 + ' contra ' + m2 + ')', { res, by: a.i });
    log(a.name + ' (' + m1 + ') contra ' + b.name + ' (' + m2 + '): ' + (res === 'win' ? a.name + ' gana' : res === 'lose' ? b.name + ' gana' : 'empate') + '.', a.i);
    await H.combatResult(v, res);
    if (res !== 'tie') {
      const w = res === 'win' ? a : b, l = res === 'win' ? b : a;
      const popts = [{ label: 'Quitar 1 vida' }]; if (l.objects.length && !isTriton(w)) popts.push({ label: 'Tomar un objeto' }); if (l.gold > 0 && !isTriton(w)) popts.push({ label: 'Tomar 1 oro' });
      await H.combatClose(v);
      await H.ensure(w.i); const pk = await H.prize(w.i, { title: w.name + ' gana el combate', prompt: 'Elige tu botín', options: popts });
      const lab = popts[Math.max(0, pk)].label;
      if (lab === 'Quitar 1 vida') { await hurt(l, 1, { armor: kind === 'batalla' }); }
      else if (lab === 'Tomar un objeto') { const oi = await H.pickCard(w.i, { prompt: 'Elige un objeto de ' + l.name, cards: l.objects, kind: 'steal' }); const c = l.objects.splice(Math.max(0, oi), 1)[0]; await giveObject(w, c, null); }
      else { l.gold--; await gainStat(w, 'gold', 1); }
      if (hasAbil(w, 'stealOnWin') && !isTriton(w) && (l.gold > 0 || l.objects.length)) {
        const so = []; if (l.objects.length) so.push({ label: 'Robar además 1 objeto' }); if (l.gold > 0) so.push({ label: 'Robar además 1 oro' });
        const sk = so.length > 1 ? await H.prize(w.i, { title: 'Habilidad: Robo en las sombras', prompt: 'Tu habilidad te deja robar algo más a ' + l.name, options: so }) : 0;
        if (so[Math.max(0, sk)].label === 'Robar además 1 objeto') { const oi = await H.pickCard(w.i, { prompt: 'Roba otro objeto de ' + l.name, cards: l.objects, kind: 'steal' }); const c = l.objects.splice(Math.max(0, oi), 1)[0]; await giveObject(w, c, null); log(w.name + ' roba además ' + cname(c) + ' (habilidad).', w.i); }
        else { l.gold--; await gainStat(w, 'gold', 1); log(w.name + ' roba además 1 oro (habilidad).', w.i); }
      }
      if (!isTriton(l)) { l.fate++; log(l.name + ' gana 1 Destino por la derrota.', l.i); H.stat(l.i); }
      await onWin(w, null);
    } else if (hasAbil(a, 'fateOnTie')) { a.fate++; }
  } finally { await H.combatClose(v); }
  H.sync();
  if (a.i === G.cur) throw SIGNAL_END;
}
async function castSpellDuel(q, c, v, side) {
  const d = cd(c); const i = q.spells.indexOf(c); if (i < 0) return;
  q.spells.splice(i, 1); discard(c); if (G.cur === q.i) q.castN++; else q.otherCast++;
  tl('spell', (q.i === G.cur ? 'Lanzaste ' : q.name + ' lanzó ') + d.name + ' en el duelo', { by: q.i, used: c.u, cards: [cref(c)] });
  log(q.name + ' lanza ' + d.name + '.', q.i);
  const mine = side; const opp = side === 'hero' ? 'foe' : 'hero';
  const ctxSide = d.target === 'enemigo' ? opp : mine;
  await runOps(d.ops, { p: q.i, caster: q.i, spell: true, label: d.name, title: d.name, combat: v, side: ctxSide });
}

/* ---------- trofeos ---------- */
const trophyClass = c => cd(c).enemy && (cd(c).enemy.type === 'espiritu' || cd(c).enemy.kind === 'psiquico' && cd(c).enemy.type !== 'animal' && cd(c).enemy.type !== 'monstruo' && cd(c).enemy.type !== 'dragon') ? 'craft' : 'str';
const trophyValue = c => (cd(c).enemy && cd(c).enemy.value) || 0;
function tradeInfo(p) {
  const any = hasAbil(p, 'trophyAny');
  const need = { str: strBase(p), craft: craftBase(p) };
  return { need, any, ok: !isTriton(p) };
}
function tradeTrophies(p, stat, uids) {
  if (isTriton(p)) return { ok: false, why: 'Un tritón no puede canjear trofeos.' };
  const info = tradeInfo(p); const sel = p.trophies.filter(c => uids.includes(c.u));
  if (!sel.length) return { ok: false, why: 'Elige trofeos.' };
  if (!info.any && sel.some(c => trophyClass(c) !== stat)) return { ok: false, why: 'Esos trofeos no cuentan para ' + STAT_NAME[stat] + '.' };
  const total = sum(sel.map(trophyValue)); if (total < info.need[stat]) return { ok: false, why: 'Necesitas sumar al menos ' + info.need[stat] + ' (llevas ' + total + ').' };
  sel.forEach(c => { p.trophies.splice(p.trophies.indexOf(c), 1); discard(c); });
  if (stat === 'str') p.strC++; else p.craftC++;
  log(p.name + ' canjea trofeos (' + total + ') y gana +1 ' + STAT_NAME[stat] + '.', p.i); H.stat(p.i); H.fx('level', { i: p.i, stat });
  return { ok: true };
}

/* ---------- turno ---------- */
function startOfTurn(p) {
  p.alignChanged = false; p.freeUsed = 0; p.guardUsed = false; p.castN = 0; p.relocFlag = false; G.relocs = 0;
  p.startSet = p.spells.map(c => c.u); G.players.forEach(q => { q.otherCast = 0; });
}
async function othersSpellWindow(p) {
  for (let k = 1; k < G.players.length; k++) {
    const q = G.players[(p.i + k) % G.players.length]; if (q.dead || isTriton(q)) continue;
    const opts = q.spells.filter(c => cd(c).when === 'cualquiera' && !isCounter(c)); if (!opts.length) continue;
    await H.ensure(q.i);
    const choices = opts.map(c => ({ label: cname(c) + ' — ' + cd(c).text })); choices.push({ label: 'No lanzar nada' });
    const kk = await H.choose(q.i, { title: '¿' + q.name + ' lanza un hechizo?', prompt: 'Es el turno de ' + p.name + '. Puedes lanzar un hechizo "cualquiera" (máximo 1).', options: choices, kind: 'spellwin', cancel: true });
    if (kk >= 0 && kk < opts.length) await castSpell(q, opts[kk], { phase: 'other' });
  }
}
async function respawnTurn(p) {
  log(p.name + ' despierta en la Aldea de Brezo y debe recuperar sus vidas.', p.i);
  if (p.gold <= 0) { p.life = 1; p.gold = 0; log(p.name + ' no tiene oro: recibe 1 vida.', p.i); }
  else {
    const max = Math.max(1, Math.min(lifeMax(p), p.gold));
    const k = await H.buyLives(p.i, { price: 1, max: Math.min(max, lifeMax(p)), gold: p.gold, min: 1, free: false, respawn: true, cur: 0, lifeMax: lifeMax(p) });
    const n = Math.max(1, Math.min(k, max, lifeMax(p))); p.gold -= n; p.life = n; log(p.name + ' compra ' + n + ' vida' + pl(n) + ' por ' + n + ' oro.', p.i);
  }
  p.dead = false; H.stat(p.i); H.sync();
}
async function playTurn() {
  const p = CUR(); G.tn++;
  G.phase = 'start'; startOfTurn(p); beginTurnLog(p);
  try {
    await H.turnStart(p.i);
    if (G.opts.chooseAlign && !p.alignPicked) {   // preparación: cada jugador puede elegir su alineamiento antes de su primer turno
      p.alignPicked = true; const al = ['bueno', 'neutral', 'malvado']; await H.ensure(p.i);
      const ka = await H.choose(p.i, { title: 'Elige tu alineamiento', prompt: 'Tu personaje empieza como ' + ALIGN_NAME[p.align] + ', pero puedes elegir otro alineamiento para empezar.', options: al.map(x => ({ label: ALIGN_NAME[x] + (x === p.align ? ' (el de tu personaje)' : '') })), kind: 'align' });
      const to = al[Math.max(0, Math.min(2, ka))]; if (to !== p.align) { p.align = to; log(p.name + ' elige ser ' + ALIGN_NAME[to] + '.', p.i); H.sync(); }
    }
    if (p.dead) { tl('note', 'Despiertas en la Aldea de Brezo y recompras tus vidas', { by: p.i }); await respawnTurn(p); throw SIGNAL_END; }
    if (p.miss > 0) { tl('note', 'Pierdes este turno', { by: p.i }); p.miss--; log(p.name + ' pierde este turno.', p.i); throw SIGNAL_END; }
    const hh = abil(p, 'healAtTurnStart')[0]; if (hh && p.life < (hh.max || lifeMax(p))) { p.life++; log(p.name + ' recupera 1 vida al comenzar el turno.', p.i); }
    await enforceSpellCap(p, true); await enforceCarry(p);
    p.startSet = p.spells.map(c => c.u);
    await othersSpellWindow(p);
    if (isInner(p)) { G.phase = 'inner'; await innerTurn(p); throw SIGNAL_END; }
    G.phase = 'move';
    if (!p.relocFlag) await movePhase(p);
    for (let guard = 0; guard < 4; guard++) {
      try {
        G.phase = 'encounter'; await encounterPhase(p); break;
      } catch (e) { if (isSig(e, SIGNAL_RELOC)) { p.relocFlag = false; if (++G.relocs > 3) break; log(p.name + ' llega a ' + spaceName(p.at) + '.', p.i); continue; } throw e; }
    }
  } catch (e) { if (!isSig(e, SIGNAL_END)) { if (isSig(e, SIGNAL_RELOC)) { /* fuera de fase */ } else throw e; } }
  await endOfTurn(p);
  if (G.winner == null) { const sm = buildSummary(p); if (sm) { await H.ensure(p.i); await H.turnSummary(p.i, sm); } }
}
async function endOfTurn(p) {
  G.phase = 'end';
  G.players.forEach(q => { while (q.objects.length > carryLimit(q)) { const c = q.objects.pop(); dropCard(q, c); } });
  try { if (!p.dead && !isTriton(p)) await collectLoose(p); } catch (e) { if (!isSig(e, SIGNAL_END) && !isSig(e, SIGNAL_RELOC)) throw e; }
  if (p.triton > 0) { if (p.tritonFresh) p.tritonFresh = false; else { p.triton--; if (p.triton <= 0) { p.triton = 0; const ls = p.tritonStr || 0, lc = p.tritonCraft || 0; if (ls || lc) { p.strC = Math.max(0, p.strC - ls); p.craftC = Math.max(0, p.craftC - lc); p.tritonStr = 0; p.tritonCraft = 0; log(p.name + ' pierde la Fuerza/Astucia ganada como tritón.', p.i); } log(p.name + ' recupera su forma normal.', p.i); H.sync(); } } }
  if (G.winner == null) { G.ordPos = (G.ordPos + 1) % G.order.length; G.cur = G.order[G.ordPos]; }
  H.stat(p.i); H.sync();
}
async function collectLoose(p) { // objetos y seguidores sueltos en el espacio (no los que soltaste este mismo turno)
  if (G.goldAt && G.goldAt[p.at] > 0) { const g = G.goldAt[p.at]; delete G.goldAt[p.at]; p.gold += g; log(p.name + ' recoge ' + g + ' oro suelto en ' + spaceName(p.at) + '.', p.i); H.stat(p.i); }
  const l = spaceCards(p.at); if (!l.length) return;
  for (const c of l.slice()) { if (justDropped(p, c)) continue; const d = cd(c); if (d.cat === 'objeto' || d.cat === 'seguidor') { const ok = d.cat === 'objeto' ? await giveObject(p, c, p.at) : await giveFollower(p, c, p.at); if (ok) removeFromSpace(p.at, c); } }
}
async function movePhase(p) {
  const r = ringOf(p);
  // balsa construida el turno anterior
  if (p.raft === 1 && r === 'outer' && SP[p.at].def.terrain === 'bosque' && !isTriton(p)) {
    if ((await H.waitRoll(p.i, { raft: true })) === 'end') throw SIGNAL_END;
    const k = await H.choose(p.i, { title: 'Balsa', prompt: 'Tu balsa está lista. ¿Cruzas el Río de Niebla?', options: [{ label: 'Cruzar el río en la balsa' }, { label: 'Mover con el dado (abandonar la balsa)' }], kind: 'raft' });
    if (k === 0) { const to = crossTarget(p.at, 'middle'); const from = p.at; p.at = to; p.raft = 0; log(p.name + ' cruza el Río de Niebla en su balsa y llega a ' + spaceName(to) + '.', p.i); await teleH(p.i, from, to, { raft: true }); H.sync(); return; }   // cruzas en lugar de tirar y encuentras el espacio de llegada
    p.raft = 0;
  } else {
    // balsa: se construye AL INICIO del turno, EN LUGAR de tirar el dado (bosque/selva + hacha)
    if (canBuildRaft(p)) {
      const kb = await H.choose(p.i, { title: 'Balsa', prompt: 'Estás en un bosque con un hacha. ¿Construyes una balsa en lugar de tirar el dado? (cruzarás el río el próximo turno)', options: [{ label: 'Construir una balsa (no tiras el dado)' }, { label: 'Tirar el dado' }], kind: 'raftbuild' });
      if (kb === 0) { p.raft = 1; log(p.name + ' construye una balsa con su hacha.', p.i); tl('move', 'Construyes una balsa en lugar de tirar el dado', { by: p.i }); H.fx('raft', { i: p.i }); H.sync(); throw SIGNAL_END; }
    }
    if ((await H.waitRoll(p.i, {})) === 'end') throw SIGNAL_END;
  }
  if (G.winner != null) return;
  if (p.relocFlag) return;
  const L = ringLen(r), i0 = SP[p.at].idx; const cands = [];
  const add = (steps, dir, fate, label, mod) => {
    const to = DATA.board[r][((i0 + dir * steps) % L + L) % L].id;
    if (to === p.at) return;
    const ex = cands.find(c => c.to === to);
    if (ex) { if ((ex.fate && !fate) || (ex.mod && !mod && !fate)) Object.assign(ex, { steps, dir, fate: !!fate, label, mod: !!mod }); return; }
    cands.push({ to, steps, dir, fate: !!fate, label, mod: !!mod });
  };
  if (isTriton(p)) { log(p.name + ' es un tritón y solo puede moverse 1 espacio.', p.i); add(1, 1, false, 'Tritón'); add(1, -1, false, 'Tritón'); }
  else {
    const n = hasAbil(p, 'twoDiceMove') ? 2 : 1;
    const vals = await rollDice(p, n, 'Movimiento'); log(p.name + ' tira ' + vals.join(' y ') + ' para moverse.', p.i);
    const mvs = ownedCards(p).map(c => cd(c).mods && cd(c).mods.move).filter(x => x); const mvT = sum(mvs);
    vals.forEach(v => { add(v, 1, false, 'Dado ' + v); add(v, -1, false, 'Dado ' + v); });
    vals.forEach(v => { mvs.forEach(m => { add(Math.max(1, v + m), 1, false, 'Dado ' + v + ' con bono', true); add(Math.max(1, v + m), -1, false, 'Dado ' + v + ' con bono', true); }); if (mvs.length > 1) { add(Math.max(1, v + mvT), 1, false, 'Dado ' + v + ' con bonos', true); add(Math.max(1, v + mvT), -1, false, 'Dado ' + v + ' con bonos', true); } });
    if (p.fate >= 1) for (let s = 1; s <= 6; s++) { [1, -1].forEach(dr => { const to = DATA.board[r][((i0 + dr * s) % L + L) % L].id; if (!G.players.some(q => q.i !== p.i && q.at === to && !q.dead)) add(s, dr, true, 'Destino'); }); }
  }
  let ch = cands[0];
  if (cands.length > 1) {
    const to = await H.pickSpace(p.i, { prompt: isTriton(p) ? 'Mueve 1 espacio' : 'Elige tu destino', spaces: cands.map(c => c.to), cands, kind: 'move', from: p.at, fate: p.fate >= 1 && !isTriton(p), tritón: isTriton(p) });
    ch = cands.find(c => c.to === to) || cands[0];
  }
  if (!ch) return;
  let crossRem = null;
  if (r === 'outer' && ch.to !== 'puente' && !isTriton(p)) {
    const pth = pathTo(p.at, ch.to, ch.dir); const bi = pth.slice(0, -1).indexOf('puente');
    if (bi >= 0) {
      const k = await H.choose(p.i, { title: 'Puente del Gólem Vigía', prompt: 'Tu tirada te lleva más allá del puente. ¿Te detienes para cruzarlo (combate contra el Gólem) o sigues tu camino?', options: [{ label: 'Detenerme en el puente y cruzar' }, { label: 'Seguir mi camino' }], kind: 'bridge' });
      if (k === 0) { crossRem = ch.steps - (bi + 1); ch = { to: 'puente', steps: bi + 1, dir: ch.dir, fate: ch.fate }; }
    }
  }
  if (ch.fate) { p.fate--; log(p.name + ' gasta 1 Destino para moverse hasta ' + ch.steps + ' espacio' + pl(ch.steps) + '.', p.i); H.stat(p.i); }
  const startAt = p.at; const path = pathTo(p.at, ch.to, ch.dir); p.at = ch.to; p.raft = 0;
  tl('move', 'Te mueves ' + ch.steps + ' espacio' + pl(ch.steps) + ' (' + (ch.fate ? 'Destino, gastas 1 ★' : isTriton(p) ? 'tritón' : ch.mod ? 'dado con bono' : 'dado') + '): ' + spaceName(startAt) + ' → ' + spaceName(ch.to));
  log(p.name + ' se mueve a ' + spaceName(ch.to) + '.', p.i); await H.move(p.i, path); H.sync();
  if (crossRem != null) await crossBridge(p, crossRem);
}
async function encounterPhase(p) {
  const sp = p.at; const opts = [], acts = [];
  const others = G.players.filter(q => q.i !== p.i && q.at === sp && !q.dead);
  const innerLimit = isInner(p) && !['llanura_ecos', 'canon_brasas', 'trono'].includes(sp);
  opts.push({ label: 'Encontrar el espacio: ' + spaceName(sp), sub: SP[sp].def.text }); acts.push('space');
  if (sp === bridgeSpaces().mid && SP[sp].ring === 'middle' && !isInner(p)) { opts.push({ label: 'Volver a las Tierras Bajas por el Puente' }); acts.push('back'); }
  if (!innerLimit) others.forEach(q => { opts.push({ label: 'Atacar a ' + q.name + ' (' + chr(q).name + ')', sub: ALIGN_NAME[q.align] }); acts.push('atk' + q.i); });
  let k = 0;
  if (opts.length > 1) { k = await H.choose(p.i, { title: 'Encuentro', prompt: 'Elige: encontrar el espacio o a un personaje', options: opts, kind: 'encounter' }); if (k < 0) k = 0; }
  const a = acts[k];
  if (a === 'space') { await encounterSpace(p, sp); return; }
  if (a === 'back') { const to = 'puente'; const from = p.at; p.at = to; log(p.name + ' regresa por el Puente.', p.i); await teleH(p.i, from, to, { bridge: true }); H.sync(); throw SIGNAL_END; }
  if (a && a.startsWith('atk')) await duel(p, P(+a.slice(3)));
}

/* ---------- acciones fuera de fase (hoja del personaje) ---------- */
async function castOwn(pi, uid) { const p = P(pi); const c = p.spells.find(x => x.u === uid); if (!c || !castableNow(p, c, 'idle')) return false; try { return await castSpell(p, c, { phase: 'idle' }); } catch (e) { if (isSig(e, SIGNAL_RELOC)) return 'reloc'; if (isSig(e, SIGNAL_END)) return 'end'; throw e; } }
async function useOwn(pi, uid) { const p = P(pi); const c = ownedCards(p).find(x => x.u === uid); if (!c || !usableItem(p, c, 'idle')) return false; try { return await useItem(p, c, {}); } catch (e) { if (isSig(e, SIGNAL_RELOC)) return 'reloc'; if (isSig(e, SIGNAL_END)) return 'end'; throw e; } }

/* ---------- bucle principal ---------- */
async function runGame(maxTurns, stopFn) {
  let n = 0;
  while (G.winner == null && n++ < (maxTurns || 1e9)) { if (stopFn && stopFn()) break; await playTurn(); }
  return G.winner;
}

/* ---------- invariantes (pruebas) ---------- */
function checkInvariants(atTurnStart) {
  const errs = [];
  const cnt = { a: 0, s: 0, p: 0 }; const seen = new Set();
  const see = (c, where) => { if (!c) { errs.push('carta nula en ' + where); return; } if (seen.has(c.u)) errs.push('carta duplicada ' + c.u + ' en ' + where); seen.add(c.u); cnt[c.d]++; };
  ['a', 'ad', 's', 'sd', 'p', 'pd'].forEach(k => G.decks[k].forEach(c => see(c, 'mazo ' + k)));
  G.market.forEach(c => see(c, 'mercado')); for (const s in G.space) G.space[s].forEach(c => see(c, 'espacio ' + s));
  G.players.forEach(p => { ['objects', 'followers', 'spells', 'trophies'].forEach(z => p[z].forEach(c => see(c, p.name + '.' + z))); });
  ['a', 's', 'p'].forEach(k => { if (cnt[k] !== G.totals[k]) errs.push('conservación ' + k + ': ' + cnt[k] + ' != ' + G.totals[k]); });
  let sellos = G.sellosLeft.length; G.players.forEach(p => { if (p.sello) sellos++; }); if (sellos !== DATA.sellos.length) errs.push('Sellos en juego ' + sellos + ' != ' + DATA.sellos.length);
  G.players.forEach(p => {
    if (p.life < 0) errs.push(p.name + ' vidas < 0'); if (p.gold < 0) errs.push(p.name + ' oro < 0'); if (p.fate < 0) errs.push(p.name + ' destino < 0');
    if (p.objects.length > carryLimit(p)) errs.push(p.name + ' objetos ' + p.objects.length + ' > ' + carryLimit(p));
    if (atTurnStart && p.i === G.cur && !isTriton(p) && p.spells.length > spellCap(p) && !p.dead) errs.push(p.name + ' hechizos ' + p.spells.length + ' > ' + spellCap(p));
    if (!SP[p.at]) errs.push(p.name + ' en espacio inválido');
    ownedCards(p).forEach(c => { if (!alignOK(p, cd(c))) errs.push(p.name + ' posee ' + cname(c) + ' con alineamiento no permitido'); });
  });
  return errs;
}


/* ---------- registro en el motor: preguntas al anfitrión, red LAN y descriptor del juego ---------- */
(function () {
  const isInt = Number.isInteger; const ask = Forja.host.ask;
  ask('askReroll', { seat: a => a[0], validate: (a, v) => isInt(v) && v >= -1 && v < a[1].vals.length, fallback: () => -1 });
  ask('market', { seat: a => a[0], validate: (a, v) => isInt(v) && v >= -1 && v < a[1].items.length && (v < 0 || a[1].items[v].ok), fallback: () => -1 });
  ask('sell', { seat: a => a[0], validate: (a, v) => isInt(v) && v >= -1 && v < a[1].items.length, fallback: () => -1 });
  ask('buyLives', { seat: a => a[0], validate: (a, v) => isInt(v) && v >= (a[1].min || 0) && v <= a[1].max, fallback: a => a[1].min || 0 });
  ask('prize', { seat: a => a[0], validate: (a, v) => isInt(v) && v >= 0 && v < a[1].options.length, fallback: () => 0 });
  ask('waitRoll', { seat: a => a[0], validate: (a, v) => v === 'roll' || v === 'end' || v === 'reloc', fallback: () => 'roll' });
  ask('combatPrep', { seat: a => a[0].actor != null ? a[0].actor : a[0].hero.i, validate: (a, v) => !!v && typeof v === 'object' && a[1].some(x => x.t === v.t && x.u === v.u && x.k === v.k), fallback: () => ({ t: 'fight' }) });
  ask('combatReroll', { seat: a => a[1] === 'hero' ? a[0].hero.i : a[0].foe.char, validate: (a, v) => typeof v === 'boolean', fallback: () => false });
  const pubPlayer = (p, seat) => { if (p.i === seat) return p; const q = Object.assign({}, p); q.spells = p.spells.map((c, k) => ({ u: 'h' + p.i + '_' + k, id: null, d: 'p' })); q.startSet = []; return q; };
  Forja.defineGame({
    id: 'trono', name: 'El Trono de Ceniza', players: [2, 6], port: 5420,
    characters: DATA.characters.map(c => ({ id: c.id, name: c.name, title: c.title, color: c.color })),
    lobbyOptions: [{ id: 'triton3', label: 'Tritón eterno (3 turnos)', hint: 'La transformación en tritón dura 3 turnos en lugar de 1; al transformarte sueltas objetos, seguidores y oro.' },
      { id: 'chooseAlign', label: 'Elegir alineamiento al empezar', hint: 'Cada jugador elige su alineamiento (Bueno, Neutral o Malvado) antes de su primer turno.' },
      { id: 'race', label: 'Carrera hasta el Trono (Race to Win)', hint: 'Gana quien llegue primero al Trono de Ceniza, sin combatir al Wyrm.' }],
    newGame, loadGame, getG: () => G, playTurn, checkInvariants, H, DATA,
    botBaseline: { choose: (a, r) => { const ok = a[1].options.map((x, k) => x.disabled ? -1 : k).filter(k => k >= 0); return ok.length ? ok[Math.floor((r || Math.random)() * ok.length)] : -1; } },   // línea base aleatoria de tools/bots_bench.js
    botAuto: { cardShow: a => a[0], combatResult: a => a[0].hero.i, turnSummary: a => a[0], bossIntro: a => a[0], testResult: a => a[0], rollResult: a => a[0] },   // pantallas informativas que se cierran solas en turnos de bot
    botSeat: { askReroll: a => a[0], waitRoll: a => a[0], market: a => a[0], sell: a => a[0], buyLives: a => a[0], prize: a => a[0], combatPrep: a => a[0].actor != null ? a[0].actor : a[0].hero.i, combatReroll: a => a[1] === 'foe' ? a[0].foe.char : a[0].hero.i },   // decisiones que toma un bot (UI hot-seat)
    net: {
      fire: ['stat', 'sync', 'fx', 'combatUpdate'],
      timed: ['turnStart', 'dice', 'reveal', 'move', 'tele', 'combatOpen', 'combatRoll', 'combatClose', 'bossIntro', 'victory', 'testResult', 'rollResult'],
      inter: { cardShow: a => a[0], combatResult: a => a[0].hero.i, turnSummary: a => a[0] },
      noop: ['ensure'], replay: { open: 'combatOpen', update: 'combatUpdate', close: 'combatClose' }, idleAsk: 'waitRoll',
      privacy: { dropKeys: ['turnLog'], emptyPaths: ['decks.a', 'decks.ad', 'decks.s', 'decks.sd', 'decks.p', 'decks.pd'], players: (p) => pubPlayer(p, -1) },
      snapshot: (g, seat) => { const o = Forja.privateView(g, seat, { dropKeys: ['turnLog'], emptyPaths: ['decks.a', 'decks.ad', 'decks.s', 'decks.sd', 'decks.p', 'decks.pd'], players: p => pubPlayer(p, seat) }); return o; },
      actions: {
        cast: (seat, b) => typeof b.uid === 'string' ? castOwn(seat, b.uid) : undefined,
        use: (seat, b) => typeof b.uid === 'string' ? useOwn(seat, b.uid) : undefined,
        trade: (seat, b) => (b.stat === 'str' || b.stat === 'craft') && Array.isArray(b.uids) && b.uids.every(u => typeof u === 'string') ? tradeTrophies(P(seat), b.stat, b.uids) : undefined
      }
    }
  });
})();
