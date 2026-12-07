/* =====================================================================
   Expansión opcional «Bárbaros y Caballeros» (lógica pura; se carga junto a rules.js, que la llama solo si G.ck existe).
   · Mercancías (papel, paño, moneda) que dan las ciudades en bosque, pastizal y montaña (1 recurso + 1 mercancía).
   · Mejoras de ciudad en 3 caminos (ciencia, comercio, política): nivel n cuesta n mercancías; el nivel 4 da una metrópolis (+2 PV).
   · Caballeros (3 niveles, activos o inactivos) y bárbaros: el dado de eventos hace avanzar el barco; al llegar atacan.
   · Cartas de progreso (una por color de mejora) con efectos sencillos. La partida se gana con 13 PV.
   ===================================================================== */
const CKD = DATA.CK, COMS = CKD.COM, TRACKS = Object.keys(CKD.TRACKS);
const emptyCom = () => ({ papel: 0, paño: 0, moneda: 0 });
const comOf = p => P(p).com || emptyCom();
const comTot = p => COMS.reduce((s, k) => s + (comOf(p)[k] || 0), 0);
const comBank = () => G && G.big ? DATA.BIG.COM_BANK : CKD.COM_BANK;
const winVP = () => G && G.ck ? CKD.WIN_VP : G && G.war ? DATA.WAR.WIN_VP : LIM.winVP;

/* ---------- preparación ---------- */
function ckInit() {
  G.ck = { barb: 0, attacks: 0, bank: { papel: comBank(), paño: comBank(), moneda: comBank() }, metro: { ciencia: null, comercio: null, politica: null }, deck: {}, ev: null, defender: null };
  G.kn = {};
  TRACKS.forEach(t => {
    const cards = []; CKD.PROGRESS.filter(c => c.track === t).forEach(c => { for (let i = 0; i < (G.big ? Math.ceil(c.copies * 1.5) : c.copies); i++) cards.push(c.id); });
    G.ck.deck[t] = RNG.shuffle(cards);
  });
  G.players.forEach(p => { p.com = emptyCom(); p.imp = { ciencia: 0, comercio: 0, politica: 0 }; p.prog = []; p.bonusVP = 0; });
}
const progInfo = id => CKD.PROGRESS.find(c => c.id === id);

/* ---------- consultas ---------- */
const knightsOf = p => Object.keys(G.kn || {}).filter(v => G.kn[v].p === p).map(Number);
const knightCount = (p, lvl) => knightsOf(p).filter(v => G.kn[v].lvl === lvl).length;
const metroCount = p => Object.keys(G.bld).filter(v => G.bld[v].p === p && G.bld[v].m).length;
const ckVP = p => G.ck ? 2 * metroCount(p) + (P(p).bonusVP || 0) + (G.ck.defender === p ? 1 : 0) : 0;
const knightFreeVerts = p => TOPO.verts.filter(v => !G.bld[v.id] && !G.kn[v.id] && v.edges.some(e => G.roads[e] === p)).map(v => v.id);
const activeStrength = p => knightsOf(p).reduce((s, v) => s + (G.kn[v].active ? G.kn[v].lvl : 0), 0);
const cityCount = () => Object.keys(G.bld).filter(v => G.bld[v].t === 'c').length;
const improveCost = (p, t) => P(p).imp[t] + 1;
const hasCity = p => pieces(p).city > 0;
const comRatio = p => (P(p).imp.comercio >= 3 ? 2 : 4);

/* motivo por el que no se puede hacer algo (null = se puede) */
function kbuildErr(p, v) {
  const need = CKD.KNIGHT.cost;
  if (!canAfford(p, need)) return 'Un escudero cuesta 1 lana + 1 mineral.';
  if (knightCount(p, 1) >= CKD.KNIGHTS_PER_LVL) return 'Ya tienes tus 2 escuderos en el tablero.';
  if (v != null && !knightFreeVerts(p).includes(v)) return 'Debe ser una intersección libre junto a un camino tuyo.';
  if (v == null && !knightFreeVerts(p).length) return 'No hay intersecciones libres junto a tus caminos.';
  return null;
}
function kactErr(p, v) {
  if (!canAfford(p, CKD.KNIGHT.activate)) return 'Activar cuesta 1 trigo.';
  const k = G.kn[v]; if (!k || k.p !== p) return 'Elige un caballero tuyo.'; if (k.active) return 'Ya está activo.'; return null;
}
function kpromoErr(p, v, free) {
  const k = G.kn[v]; if (!k || k.p !== p) return 'Elige un caballero tuyo.';
  if (k.lvl >= 3) return 'Ya es un paladín.';
  if (!free && !canAfford(p, CKD.KNIGHT.cost)) return 'Ascender cuesta 1 lana + 1 mineral.';
  if (knightCount(p, k.lvl + 1) >= CKD.KNIGHTS_PER_LVL) return 'Ya tienes 2 caballeros de ese nivel.';
  if (k.lvl === 2 && !free && P(p).imp.politica < 3) return 'Para formar paladines necesitas Política nivel 3.';
  return null;
}
function kchaseErr(p, v) {
  if (G.ck.attacks < 1) return 'El ladrón aún no ha llegado: espera al primer ataque bárbaro.';
  const k = G.kn[v]; if (!k || k.p !== p || !k.active) return 'Elige un caballero activo tuyo.';
  if (!TOPO.hexes[G.robber].verts.includes(v)) return 'El caballero debe estar junto al ladrón.';
  return null;
}
function impErr(p, t) {
  if (!TRACKS.includes(t)) return 'Mejora inválida.';
  if (P(p).imp[t] >= CKD.MAX_LVL) return 'Ya está al máximo.';
  if (!hasCity(p)) return 'Necesitas al menos una ciudad.';
  const c = CKD.TRACKS[t].com, n = improveCost(p, t); if (comOf(p)[c] < n) return `Te faltan mercancías: ${n} de ${CKD.COM_LABEL[c].toLowerCase()}.`; return null;
}
function progErr(p, a) {
  const c = P(p).prog[a.i]; if (!c) return 'No tienes esa carta.';
  const info = progInfo(c.id), fx = info.fx;
  if (fx === 'road2') { if (pieces(p).roads >= LIM.roads || !legalRoadEdges(p).length) return 'No puedes colocar caminos.'; }
  else if (fx === 'res2') { const ok = k => RES.includes(k); if (!ok(a.a) || (a.b != null && !ok(a.b))) return 'Elige recursos.'; const need = emptyRes(); need[a.a]++; if (a.b != null) need[a.b]++; if (RES.some(k => need[k] > G.bank[k])) return 'El banco no tiene eso.'; }
  else if (fx === 'coms') { const need = emptyCom(); if (!COMS.includes(a.a) || (a.b != null && !COMS.includes(a.b))) return 'Elige mercancías.'; need[a.a]++; if (a.b != null) need[a.b]++; if (COMS.some(k => need[k] > G.ck.bank[k])) return 'El banco no tiene eso.'; }
  else if (fx === 'mono') { if (!RES.includes(a.r)) return 'Elige un recurso.'; }
  else if (fx === 'steal') { if (!isInt(a.q) || a.q === p || !P(a.q) || total(P(a.q).res) <= 0) return 'Elige un rival con cartas.'; }
  else if (fx === 'recruit') { if (knightCount(p, 1) >= CKD.KNIGHTS_PER_LVL) return 'Ya tienes tus 2 escuderos.'; if (!isInt(a.v) || !knightFreeVerts(p).includes(a.v)) return 'Elige una intersección libre junto a tus caminos.'; }
  else if (fx === 'promote') { if (!isInt(a.v)) return 'Elige un caballero.'; const e = kpromoErr(p, a.v, true); if (e) return e; }
  else if (fx === 'activate') { if (!knightsOf(p).some(v => !G.kn[v].active)) return 'No tienes caballeros inactivos.'; }
  return null;
}
/* lo que puede hacer p con la expansión ahora (viaja en H.act → can.ck) */
function ckCan(p) {
  const kb = kbuildErr(p), imp = {}, kact = [], kpromo = [], kchase = [];
  TRACKS.forEach(t => { const e = impErr(p, t); imp[t] = { ok: !e, why: e, lvl: P(p).imp[t], cost: improveCost(p, t), com: CKD.TRACKS[t].com }; });
  knightsOf(p).forEach(v => { if (!kactErr(p, v)) kact.push(v); if (!kpromoErr(p, v)) kpromo.push(v); if (!kchaseErr(p, v)) kchase.push(v); });
  const prog = P(p).prog.map((c, i) => ({ i, id: c.id, ok: progOk(p, i) }));
  return { kbuild: kb ? [] : knightFreeVerts(p), kwhy: kb, kact, kpromo, kchase, imp, prog, barb: G.ck.barb, comRatio: comRatio(p) };
}
function progOk(p, i) {   // ¿tiene sentido jugar esta carta ahora? (los datos se eligen al jugarla)
  switch (progInfo(P(p).prog[i].id).fx) {
    case 'steal': return G.players.some((q, j) => j !== p && total(q.res) > 0);
    case 'recruit': return knightCount(p, 1) < CKD.KNIGHTS_PER_LVL && knightFreeVerts(p).length > 0;
    case 'promote': return knightsOf(p).some(v => !kpromoErr(p, v, true));
    case 'res2': case 'coms': case 'mono': return true;
    default: return !progErr(p, { i });
  }
}

/* ---------- efectos ---------- */
async function ckDrawProgress(p, track) {
  if (P(p).prog.length >= CKD.HAND_PROG) { log(`${nm(p)} ya tiene ${CKD.HAND_PROG} cartas de progreso: no roba.`, p); return; }
  const d = G.ck.deck[track]; if (!d.length) return;
  const id = d.pop(), info = progInfo(id);
  if (info.fx === 'vp') { P(p).bonusVP = (P(p).bonusVP || 0) + 1; log(`${nm(p)} roba «${info.n}» (${CKD.TRACKS[track].n}): +1 punto de victoria.`, p); }
  else { P(p).prog.push({ id, turn: G.turn }); log(`${nm(p)} roba una carta de progreso de ${CKD.TRACKS[track].n}.`, p); }
  await H.ck({ type: 'prog', p, track, id });
}
async function ckEvent(p, ev, red) {
  if (ev === 'ship') {
    G.ck.barb++; log(`⚓ El barco bárbaro avanza (${G.ck.barb}/${CKD.BARB_STEPS}).`); await H.ck({ type: 'barb', barb: G.ck.barb });
    if (G.ck.barb >= CKD.BARB_STEPS) await ckAttack();
  }
}
async function ckProgressDraw(ev, red) {
  if (ev === 'ship') return;
  for (let i = 0; i < G.n; i++) { const q = (G.cur + i) % G.n; if (P(q).imp[ev] >= 1 && red <= P(q).imp[ev] + 1) await ckDrawProgress(q, ev); }
}
async function ckAttack() {
  const barb = cityCount(), def = G.players.map((_, i) => activeStrength(i)), tot = def.reduce((s, x) => s + x, 0);
  log(`⚔ ¡Los bárbaros atacan! Fuerza bárbara ${barb} (ciudades) contra ${tot} de caballeros activos.`);
  const res = { barb, def, win: tot >= barb };
  if (tot >= barb) {
    const best = Math.max(...def);
    if (best > 0) {
      const top = def.map((d, i) => d === best ? i : -1).filter(i => i >= 0);
      if (top.length === 1) { G.ck.defender = top[0]; log(`${nm(top[0])} es el Defensor de la isla: +1 punto de victoria.`, top[0]); }
      else for (const q of top) { const t = TRACKS[RNG.int(TRACKS.length)]; await ckDrawProgress(q, t); }   // empate: cada uno roba una carta de progreso
      res.top = top;
    }
    log('¡La isla resiste el ataque!');
  } else {
    const cand = G.players.map((_, i) => i).filter(i => Object.keys(G.bld).some(v => G.bld[v].p === i && G.bld[v].t === 'c' && !G.bld[v].m));
    if (cand.length) {
      const worst = Math.min(...cand.map(i => def[i])), victims = cand.filter(i => def[i] === worst); res.victims = victims;
      for (const q of victims) {
        const v = Object.keys(G.bld).map(Number).sort((a, b) => a - b).find(v => G.bld[v].p === q && G.bld[v].t === 'c' && !G.bld[v].m);
        if (pieces(q).settle < LIM.settle) { G.bld[v].t = 's'; log(`Los bárbaros saquean una ciudad de ${nm(q)}: vuelve a ser un poblado.`, q); }
        else { delete G.bld[v]; log(`Los bárbaros arrasan una ciudad de ${nm(q)} (sin poblados en reserva).`, q); }
        await H.build({ kind: 's', v, p: q });
      }
    } else log('Los bárbaros no encuentran ciudades que saquear.');
  }
  Object.keys(G.kn).forEach(v => { G.kn[v].active = false; });
  G.ck.barb = 0; G.ck.attacks++; res.attacks = G.ck.attacks;
  await H.ck(Object.assign({ type: 'attack' }, res));
}
async function ckMetro(p, t) {
  const L = P(p).imp[t], cur = G.ck.metro[t]; if (L < CKD.METRO_LVL) return;
  const steal = cur && cur.p !== p && L === CKD.MAX_LVL && P(cur.p).imp[t] < CKD.MAX_LVL;
  if (cur && !steal) return;
  const spots = Object.keys(G.bld).map(Number).filter(v => G.bld[v].p === p && G.bld[v].t === 'c' && !G.bld[v].m); if (!spots.length) return;
  G.sub = 'metro'; await H.sync();
  let v = spots.length === 1 ? spots[0] : await H.pickVertex(p, { spots, why: 'metro', track: t }); if (!spots.includes(v)) v = pickFrom(spots);
  if (cur) { delete G.bld[cur.v].m; log(`${nm(p)} arrebata la metrópolis de ${CKD.TRACKS[t].n} a ${nm(cur.p)}.`, p); }
  G.bld[v].m = t; G.ck.metro[t] = { p, v }; G.sub = 'main';
  log(`${nm(p)} funda la metrópolis de ${CKD.TRACKS[t].n}: +2 puntos de victoria.`, p); await H.ck({ type: 'metro', p, v, track: t }); await H.build({ kind: 'c', v, p });
}
function bankMoveCk(p, a) {   // cambio con el banco que involucra mercancías (4:1, o 2:1 con Comercio 3)
  const isCom = k => COMS.includes(k), r = isCom(a.give) ? comRatio(p) : ratioFor(p, a.give);
  if (isCom(a.give)) { P(p).com[a.give] -= r; G.ck.bank[a.give] += r; } else { P(p).res[a.give] -= r; G.bank[a.give] += r; }
  if (isCom(a.get)) { G.ck.bank[a.get]--; P(p).com[a.get]++; } else { G.bank[a.get]--; P(p).res[a.get]++; }
  return r;
}
function bankErrCk(p, a) {
  if (!G.rolled) return 'Primero tira los dados.';
  const isCom = k => COMS.includes(k), ok = k => RES.includes(k) || isCom(k);
  if (!ok(a.give) || !ok(a.get) || a.give === a.get) return 'Intercambio inválido.';
  const r = isCom(a.give) ? comRatio(p) : ratioFor(p, a.give), have = isCom(a.give) ? comOf(p)[a.give] : P(p).res[a.give];
  if (have < r) return `Necesitas ${r} de ${a.give}.`;
  if ((isCom(a.get) ? G.ck.bank[a.get] : G.bank[a.get]) < 1) return 'El banco no tiene eso.';
  return null;
}
async function ckFreeRoads(p, n) {
  for (let k = 0; k < n; k++) {
    if (pieces(p).roads >= LIM.roads) break; const spots = legalRoadEdges(p); if (!spots.length) break;
    G.sub = 'roadbuilding'; G.freeRoads = n - k; await H.sync();
    let e = await H.pickEdge(p, { spots, why: 'free', n: n - k }); if (!spots.includes(e)) e = pickFrom(spots);
    G.roads[e] = p; log(`${nm(p)} coloca un camino gratis.`, p); await H.build({ kind: 'r', e, p }); await after();
  }
  G.freeRoads = 0; G.sub = 'main';
}
async function ckPlayProgress(p, a) {
  const c = P(p).prog[a.i], info = progInfo(c.id); P(p).prog.splice(a.i, 1);
  log(`${nm(p)} juega «${info.n}».`, p); await H.ck({ type: 'play', p, id: c.id, track: info.track });
  switch (info.fx) {
    case 'road2': await ckFreeRoads(p, 2); break;
    case 'res2': { const need = emptyRes(); need[a.a]++; if (a.b != null) need[a.b]++; RES.forEach(k => { G.bank[k] -= need[k]; P(p).res[k] += need[k]; }); log(`${nm(p)} toma ${resTxt(need)}.`, p); await H.produce({ hexes: [], flows: [], direct: [{ p, res: a.a }].concat(a.b != null ? [{ p, res: a.b }] : []) }); break; }
    case 'coms': { const need = emptyCom(); need[a.a]++; if (a.b != null) need[a.b]++; COMS.forEach(k => { G.ck.bank[k] -= need[k]; P(p).com[k] += need[k]; }); log(`${nm(p)} toma ${COMS.filter(k => need[k]).map(k => need[k] + ' ' + k).join(' y ')}.`, p); break; }
    case 'mono': { let got = 0; G.players.forEach((q, i) => { if (i !== p) { const m = Math.min(2, q.res[a.r]); q.res[a.r] -= m; P(p).res[a.r] += m; got += m; } }); log(`${nm(p)} acapara ${a.r} y recibe ${got}.`, p); break; }
    case 'steal': { const pool = []; RES.forEach(k => { for (let i = 0; i < P(a.q).res[k]; i++) pool.push(k); }); const k = RNG.pick(pool); P(a.q).res[k]--; P(p).res[k]++; log(`${nm(p)} le roba una carta a ${nm(a.q)}.`, p); await H.steal({ from: a.q, to: p }); break; }
    case 'recruit': G.kn[a.v] = { p, lvl: 1, active: false }; log(`${nm(p)} recluta un escudero.`, p); await H.build({ kind: 'k', v: a.v, p }); break;
    case 'promote': G.kn[a.v].lvl++; log(`${nm(p)} asciende a un caballero (${CKD.KNIGHT_NAME[G.kn[a.v].lvl]}).`, p); await H.build({ kind: 'k', v: a.v, p }); break;
    case 'activate': knightsOf(p).forEach(v => { G.kn[v].active = true; }); log(`${nm(p)} activa a todos sus caballeros.`, p); break;
  }
}

/* ---------- acciones (las llama doAct de rules.js) ---------- */
async function ckAct(p, a) {
  switch (a.k) {
    case 'kbuild': pay(p, CKD.KNIGHT.cost); G.kn[a.v] = { p, lvl: 1, active: false }; log(`${nm(p)} recluta un escudero.`, p); await H.build({ kind: 'k', v: a.v, p }); break;
    case 'kact': pay(p, CKD.KNIGHT.activate); G.kn[a.v].active = true; log(`${nm(p)} activa un ${CKD.KNIGHT_NAME[G.kn[a.v].lvl].toLowerCase()}.`, p); await H.build({ kind: 'k', v: a.v, p }); break;
    case 'kpromo': pay(p, CKD.KNIGHT.cost); G.kn[a.v].lvl++; log(`${nm(p)} asciende a un caballero (${CKD.KNIGHT_NAME[G.kn[a.v].lvl]}).`, p); await H.build({ kind: 'k', v: a.v, p }); break;
    case 'kchase': G.kn[a.v].active = false; log(`${nm(p)} usa un caballero para ahuyentar al ladrón.`, p); await H.ck({ type: 'chase', p, v: a.v }); await moveRobber(p); break;
    case 'imp': {
      const t = a.t, c = CKD.TRACKS[t].com, n = improveCost(p, t); P(p).com[c] -= n; G.ck.bank[c] += n; P(p).imp[t]++;
      log(`${nm(p)} mejora ${CKD.TRACKS[t].n} al nivel ${P(p).imp[t]}.`, p); await H.ck({ type: 'imp', p, track: t, lvl: P(p).imp[t] }); await ckMetro(p, t); break;
    }
    case 'prog': await ckPlayProgress(p, a); break;
  }
}
const CK_KINDS = ['kbuild', 'kact', 'kpromo', 'kchase', 'imp', 'prog'];
function ckActCheck(p, a) {   // devuelve texto de error, null si es válida, undefined si no es una acción de la expansión
  if (!CK_KINDS.includes(a.k)) return undefined;
  if (!G.ck) return 'La expansión no está activa.'; if (!G.rolled) return 'Primero tira los dados.';
  switch (a.k) {
    case 'kbuild': return isInt(a.v) ? kbuildErr(p, a.v) : 'Elige una intersección.';
    case 'kact': return isInt(a.v) ? kactErr(p, a.v) : 'Elige un caballero.';
    case 'kpromo': return isInt(a.v) ? kpromoErr(p, a.v) : 'Elige un caballero.';
    case 'kchase': return isInt(a.v) ? kchaseErr(p, a.v) : 'Elige un caballero.';
    case 'imp': return impErr(p, a.t);
    case 'prog': return isInt(a.i) ? progErr(p, a) : 'Elige una carta.';
  }
}

/* ---------- bot de la expansión: devuelve una acción o null ---------- */
function ckBotAct(me, can, R) {
  const c = can.ck; if (!c) return null; const res = P(me).res;
  const active = knightsOf(me).filter(v => G.kn[v].active).length;
  if (c.kact.length && G.ck.barb >= CKD.BARB_STEPS - 3) return { k: 'kact', v: c.kact[0] };
  if (c.kbuild.length && knightsOf(me).length < 2 + pieces(me).city) return { k: 'kbuild', v: bestBy(c.kbuild, v => TOPO.verts[v].hexes.length, R) };
  if (c.kpromo.length && res.lana >= 2 && res.mineral >= 2) return { k: 'kpromo', v: c.kpromo[0] };
  const ti = TRACKS.filter(t => c.imp[t].ok).sort((a, b) => c.imp[a].cost - c.imp[b].cost)[0]; if (ti) return { k: 'imp', t: ti };
  for (const pc of c.prog) {
    const fx = progInfo(pc.id).fx;
    if (fx === 'road2' && can.road.length) return { k: 'prog', i: pc.i };
    if (fx === 'res2') { const need = RES.filter(k => G.bank[k] > 0).sort((a, b) => res[a] - res[b]); return { k: 'prog', i: pc.i, a: need[0], b: need.find((k, j) => j > 0) || need[0] }; }
    if (fx === 'coms') { const need = COMS.filter(k => G.ck.bank[k] > 1).sort((a, b) => comOf(me)[a] - comOf(me)[b]); if (need.length) return { k: 'prog', i: pc.i, a: need[0], b: need[0] }; }
    if (fx === 'mono') return { k: 'prog', i: pc.i, r: RES.slice().sort((a, b) => res[a] - res[b])[0] };
    if (fx === 'steal') { const q = G.players.map((_, i) => i).filter(i => i !== me && total(P(i).res) > 0)[0]; if (q != null) return { k: 'prog', i: pc.i, q }; }
    if (fx === 'recruit' && c.kbuild.length && knightCount(me, 1) < 2) return { k: 'prog', i: pc.i, v: c.kbuild[0] };
    if (fx === 'promote') { const v = knightsOf(me).find(v => !kpromoErr(me, v, true)); if (v != null) return { k: 'prog', i: pc.i, v }; }
    if (fx === 'activate' && knightsOf(me).some(v => !G.kn[v].active)) return { k: 'prog', i: pc.i };
  }
  const give = !G.special && COMS.find(k => comOf(me)[k] >= c.comRatio + 1); if (give) { const want = RES.filter(k => res[k] < 1 && G.bank[k] > 0)[0]; if (want) return { k: 'bank', give, get: want }; }
  return null;
}
Forja.game.CK = { ckInit, ckCan, ckAttack, ckAct, ckActCheck, ckBotAct, knightsOf, activeStrength, cityCount, metroCount, ckVP, progInfo, kbuildErr, kactErr, kpromoErr, impErr, progErr, bankErrCk };
