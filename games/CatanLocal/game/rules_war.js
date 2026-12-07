/* =====================================================================
   Expansión opcional «Conquista» (lógica pura; rules.js la llama solo si G.war existe; no se combina con Bárbaros y Caballeros).
   · Saqueador: roba 1 carta al azar de los recursos que tocan un edificio rival. Guardia y muralla defienden.
   · Ejército: baja ciudad a poblado; destruye o conquista un poblado (conquistar: ruta de caminos + cuota).
   · Nadie pierde un edificio si solo tiene 2: queda en ruinas hasta reconstruirlo. Señor de la Guerra +2 PV; meta 12.
   Diseño y razones: DISENO_CONQUISTA.md
   ===================================================================== */
const WARD = DATA.WAR;
const warP = p => P(p).war;
const bldsOf = p => Object.keys(G.bld).map(Number).filter(v => G.bld[v].p === p);
const ruinVP = p => bldsOf(p).reduce((s, v) => s + (G.bld[v].ruin ? (G.bld[v].t === 'c' ? 2 : 1) : 0), 0);
const warVP = p => G.war && G.war.lord === p ? WARD.LORD_VP : 0;
const guardsAt = v => G.bld[v].g || 0;
const guardCap = v => G.bld[v].t === 'c' ? 2 : 1;
const guardCount = p => bldsOf(p).reduce((s, v) => s + guardsAt(v), 0);
const wallCount = p => bldsOf(p).filter(v => G.bld[v].wall).length;
const defenseOf = v => { const b = G.bld[v]; return (b.t === 'c' ? 2 : 1) + WARD.GUARD_DEF * guardsAt(v) + (b.wall ? 1 : 0); };
const atkStrength = (u, n) => u === 'raider' ? WARD.UNITS.raider.str : n === 2 ? WARD.ARMY2 : WARD.UNITS.army.str;
/* probabilidad exacta de ganar: fuerza + dado contra defensa + dado; el empate es del defensor */
function winOdds(a, d) { let w = 0; for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) if (a + x > d + y) w++; return w / 36; }
const warRound = () => Math.ceil(G.turn / G.n);
const readyUnits = (p, u) => warP(p)[u].filter(x => !x.hurt && x.ready <= warP(p).wt).length;

function warInit() {
  G.war = { attacked: false, lord: null };
  G.players.forEach(p => { p.war = { raider: [], army: [], wins: 0, wt: 0, truce: false }; });
}
function warTurnStart(p) { G.war.attacked = false; warP(p).wt++; warP(p).truce = false; }
/* tras cada tirada se terminan las reconstrucciones pedidas (esa tirada no las cobra) */
async function warRoll() {
  for (const v in G.bld) { const b = G.bld[v]; if (b.ruin === 2) { delete b.ruin; log(`${nm(b.p)} termina de reconstruir un edificio.`, b.p); await H.war({ type: 'rebuilt', p: b.p, v: +v }); } }
}

/* ---------- alcance y objetivos ---------- */
function inRange(p) {   // vértices a RANGE aristas o menos de un edificio propio en pie
  const d = new Map(), q = []; bldsOf(p).filter(v => !G.bld[v].ruin).forEach(v => { d.set(v, 0); q.push(v); });
  while (q.length) { const v = q.shift(); if (d.get(v) >= WARD.RANGE) continue; for (const n of TOPO.verts[v].nbrs) if (!d.has(n)) { d.set(n, d.get(v) + 1); q.push(n); } }
  return d;
}
function targetErr(p, v, u) {
  if (warRound() < WARD.PEACE_ROUNDS) return `Hay paz hasta la ronda ${WARD.PEACE_ROUNDS}.`;
  if (G.war.attacked) return 'Solo un ataque por turno.';
  if (G.special) return 'En la fase especial no se ataca.';
  const b = G.bld[v]; if (!b || b.p === p) return 'Elige un edificio rival.';
  if (b.ruin) return 'Está en ruinas.';
  if (warP(b.p).truce) return nm(b.p) + ' ya fue atacado: tiene tregua hasta su turno.';
  if (!inRange(p).has(+v)) return `Demasiado lejos: máximo ${WARD.RANGE} caminos desde un edificio tuyo.`;
  if (u === 'army' && vpPublic(b.p) <= vpPublic(p) - WARD.WEAK_GAP) return 'No puedes atacar con ejército a quien va 2 o más puntos por debajo.';
  return null;
}
function targets(p, u) {
  if (!readyUnits(p, u)) return [];
  return Object.keys(G.bld).map(Number).filter(v => !targetErr(p, v, u));
}

/* ---------- conquista: caminos que pierde la víctima y ruta mínima del conquistador ---------- */
function conquestPlan(p, v) {
  const victim = G.bld[v].p, roads = Object.assign({}, G.roads), lost = [];
  TOPO.verts[v].edges.forEach(e => { if (roads[e] === victim) { delete roads[e]; lost.push(e); } });
  const keep = new Set(), seen = new Set(), st = bldsOf(victim).filter(w => w !== v);
  while (st.length) { const w = st.pop(); if (seen.has(w) || w === v) continue; seen.add(w); TOPO.verts[w].edges.forEach(e => { if (roads[e] === victim) { keep.add(e); const E = TOPO.edges[e], o = E.a === w ? E.b : E.a, b = G.bld[o]; if (!b || b.p === victim) st.push(o); } }); }
  for (const e in roads) if (roads[e] === victim && !keep.has(+e)) { delete roads[e]; lost.push(+e); }
  /* búsqueda 0/1: caminos propios gratis, libres cuestan 1; no se pasa por edificios ajenos */
  const dist = new Map(), from = new Map(), dq = [];
  TOPO.verts.forEach(x => { const b = G.bld[x.id]; if ((b && b.p === p) || (!b && x.edges.some(e => roads[e] === p))) { dist.set(x.id, 0); dq.push(x.id); } });
  while (dq.length) {
    const w = dq.shift(); if (w === v) break; const b = G.bld[w]; if (b && b.p !== p) continue;
    for (const e of TOPO.verts[w].edges) {
      if (roads[e] !== undefined && roads[e] !== p) continue;
      const E = TOPO.edges[e], o = E.a === w ? E.b : E.a, c = roads[e] === p ? 0 : 1, nd = dist.get(w) + c;
      if (!dist.has(o) || nd < dist.get(o)) { dist.set(o, nd); from.set(o, { w, e, free: c === 1 }); if (c) dq.push(o); else dq.unshift(o); }
    }
  }
  if (!dist.has(v)) return { path: null, lost };
  const path = []; for (let w = v; from.has(w) && dist.get(w) > 0; w = from.get(w).w) { const f = from.get(w); if (f.free) path.unshift(f.e); }
  return { path, lost };
}
function conquestInfo(p, v) {
  const victim = G.bld[v].p, plan = conquestPlan(p, v), res = P(p).res, n = plan.path ? plan.path.length : 0;
  const road = { madera: n, ladrillo: n }, left = RES.reduce((o, k) => (o[k] = res[k] - (road[k] || 0), o), {});
  let why = null;
  if (bldsOf(victim).length <= WARD.MIN_BUILDINGS) why = 'No puede quedar con menos de 2 edificios.';
  else if (pieces(p).settle >= LIM.settle) why = 'No te quedan poblados en reserva.';
  else if (!plan.path) why = 'No hay una ruta de caminos válida hasta tu red.';
  else if (pieces(p).roads + n > LIM.roads) why = 'No te quedan caminos suficientes.';
  else if (RES.some(k => left[k] < 0)) why = `La ruta pide ${n} madera y ${n} ladrillo.`;
  else if (total(left) < WARD.QUOTA) why = `Además de la ruta (${n} caminos) debes pagar ${WARD.QUOTA} cartas de cuota.`;
  return { ok: !why, why, path: plan.path || [], lost: plan.lost, left };
}
const quotaOk = (info, q) => resObj(q) && total(q) === WARD.QUOTA && RES.every(k => (q[k] || 0) <= info.left[k]);
function autoQuota(info) { const left = Object.assign({}, info.left), q = emptyRes(); for (let i = 0; i < WARD.QUOTA; i++) { const k = RES.reduce((a, b) => left[b] > left[a] ? b : a, RES[0]); q[k]++; left[k]--; } return q; }

/* ---------- compras y estado ---------- */
function buyErr(p, u, v) {
  const U = WARD.UNITS[u]; if (!U) return 'Pieza inválida.';
  if (!canAfford(p, U.cost)) return 'Te faltan recursos: ' + resTxt(U.cost) + '.';
  if (u === 'raider' || u === 'army') return warP(p)[u].length >= U.max ? `Ya tienes tus ${U.max}.` : null;
  if ((u === 'guard' ? guardCount(p) : wallCount(p)) >= U.max) return `Ya usaste tus ${U.max}.`;
  const ok = w => { const b = G.bld[w]; return !!b && b.p === p && !b.ruin && (u === 'guard' ? guardsAt(w) < guardCap(w) : !b.wall); };
  if (v != null) return ok(v) ? null : 'Elige un edificio tuyo con espacio.';
  return bldsOf(p).some(ok) ? null : 'No tienes un edificio con espacio.';
}
const buyVerts = (p, u) => buyErr(p, u) ? [] : bldsOf(p).filter(v => !buyErr(p, u, v));
const healErr = p => !warP(p).army.some(a => a.hurt) ? 'No tienes ejércitos heridos.' : !canAfford(p, WARD.HEAL) ? 'Reactivar cuesta 1 trigo.' : null;
const ruinsOf = p => bldsOf(p).filter(v => G.bld[v].ruin === 1);
function warCan(p) {
  const buy = {}; ['raider', 'army', 'guard', 'wall'].forEach(u => { const e = buyErr(p, u); buy[u] = { ok: !e, why: e, spots: u === 'guard' || u === 'wall' ? buyVerts(p, u) : [] }; });
  const raid = targets(p, 'raider'), attack = targets(p, 'army');
  const why = u => warRound() < WARD.PEACE_ROUNDS ? `Hay paz hasta la ronda ${WARD.PEACE_ROUNDS}.` : G.war.attacked ? 'Ya atacaste este turno.' : !warP(p)[u].length ? 'No tienes esa unidad.' : !readyUnits(p, u) ? 'Tus unidades descansan o están heridas.' : 'No hay rivales a tu alcance.';
  return { buy, raid, attack, raidWhy: raid.length ? null : why('raider'), attackWhy: attack.length ? null : why('army'), ready: { raider: readyUnits(p, 'raider'), army: readyUnits(p, 'army') }, heal: !healErr(p), rebuild: ruinsOf(p) };
}

/* ---------- combate ---------- */
async function addWin(p) {
  warP(p).wins++;
  const cur = G.war.lord, w = warP(p).wins;
  if (cur !== p && w >= WARD.LORD_WINS && (cur === null || w > warP(cur).wins)) { G.war.lord = p; log(`${nm(p)} es el Señor de la Guerra (${w} combates ganados): +${WARD.LORD_VP} puntos.`, p); await H.war({ type: 'lord', p }); }
}
async function fight(p, v, str) {
  const q = G.bld[v].p, def = defenseOf(v), da = RNG.die(6), dd = RNG.die(6), win = str + da > def + dd;
  log(`⚔ ${nm(p)} ataca a ${nm(q)}: ${str} + ${da} contra ${def} + ${dd}. ${win ? 'Gana el atacante.' : 'La defensa resiste.'}`, p);
  await H.war({ type: 'fight', p, q, v, str, def, da, dd, win });
  if (win && guardsAt(v)) G.bld[v].g--;
  await addWin(win ? p : q);
  return win;
}
async function loot(p, q, n, types) {
  let got = 0;
  for (let i = 0; i < n; i++) { const pool = []; (types || RES).forEach(k => { for (let j = 0; j < P(q).res[k]; j++) pool.push(k); }); if (!pool.length) break; const k = RNG.pick(pool); P(q).res[k]--; P(p).res[k]++; got++; await H.steal({ from: q, to: p }); }
  if (got) log(`${nm(p)} se lleva ${got} carta(s) de ${nm(q)}.`, p); else log('No había nada que llevarse.', p);
  return got;
}
const adjTypes = v => [...new Set(TOPO.verts[v].hexes.map(h => TERR_RES[G.hexes[h].terrain]).filter(Boolean))];
async function doRaid(p, v) {
  const q = G.bld[v].p, i = warP(p).raider.findIndex(x => x.ready <= warP(p).wt);
  G.war.attacked = true; warP(q).truce = true;
  const guarded = guardsAt(v) > 0;
  if (guarded && !(await fight(p, v, WARD.UNITS.raider.str))) { warP(p).raider.splice(i, 1); log(`El saqueador de ${nm(p)} cae.`, p); return; }
  if (!guarded) { log(`El saqueador de ${nm(p)} entra sin oposición en tierras de ${nm(q)}.`, p); await H.war({ type: 'raid', p, q, v }); }
  const u = warP(p).raider[i]; u.n = (u.n || 0) + 1;
  if (u.n >= WARD.RAID_USES) { warP(p).raider.splice(i, 1); log(`El saqueador de ${nm(p)} se retira con su botín.`, p); } else u.ready = warP(p).wt + 1 + WARD.RAID_REST;   // vuelve cansado
  await loot(p, q, 1, adjTypes(v));
}
async function consolation(q) {
  const spots = bldsOf(q).filter(v => !G.bld[v].ruin && guardsAt(v) < guardCap(v));
  if (!spots.length || guardCount(q) >= WARD.UNITS.guard.max) return;
  const v = bestBy(spots, w => TOPO.verts[w].hexes.reduce((s, h) => s + pipsOf(G.hexes[h].num), 0) + (G.bld[w].t === 'c' ? 10 : 0), () => 0);
  G.bld[v].g = guardsAt(v) + 1; log(`${nm(q)} recibe una guardia de consuelo.`, q); await H.war({ type: 'guard', p: q, v });
}
function ruin(v) { const b = G.bld[v]; b.ruin = 1; delete b.g; delete b.wall; }
async function doAttack(p, v, n) {
  const q = G.bld[v].p, M = warP(p), idx = M.army.map((a, i) => i).filter(i => !M.army[i].hurt && M.army[i].ready <= M.wt).slice(0, n);
  G.war.attacked = true; warP(q).truce = true;
  if (!(await fight(p, v, atkStrength('army', idx.length)))) { idx.reverse().forEach(i => M.army.splice(i, 1)); log(`${nm(p)} pierde ${n === 2 ? 'sus dos ejércitos' : 'su ejército'}.`, p); return; }
  idx.forEach(i => { M.army[i].hurt = true; });
  const b = G.bld[v];
  if (b.t === 'c') {
    if (pieces(q).settle < LIM.settle) { b.t = 's'; delete b.wall; if (guardsAt(v) > 1) b.g = 1; log(`La ciudad de ${nm(q)} queda reducida a poblado.`, q); }
    else { ruin(v); log(`La ciudad de ${nm(q)} queda en ruinas (sin poblados en reserva).`, q); }
    await H.build({ kind: 's', v, p: q }); await loot(p, q, 1); return;
  }
  G.sub = 'conquer'; await H.sync();
  const info = conquestInfo(p, v);
  let c = await H.conquer(p, { v, q, ok: info.ok, why: info.why, path: info.path, lost: info.lost.length, left: info.left, canLoseBuilding: bldsOf(q).length > WARD.MIN_BUILDINGS });
  if (!c || (c.k === 'conquer' && !(info.ok && quotaOk(info, c.pay)))) c = { k: 'destroy' };
  G.sub = 'main';
  if (c.k === 'conquer') {
    info.lost.forEach(e => { delete G.roads[e]; RES.forEach(k => { const m = Math.min(COST.camino[k] || 0, G.bank[k]); G.bank[k] -= m; P(q).res[k] += m; }); });
    const road = { madera: info.path.length, ladrillo: info.path.length }; pay(p, road); pay(p, c.pay);
    info.path.forEach(e => { G.roads[e] = p; }); G.bld[v] = { p, t: 's' };
    log(`${nm(p)} conquista un poblado de ${nm(q)}${info.path.length ? ' tendiendo ' + info.path.length + ' camino(s)' : ''}${info.lost.length ? '; ' + nm(q) + ' recupera el costo de ' + info.lost.length + ' camino(s)' : ''}.`, p);
    await H.war({ type: 'conquer', p, q, v }); for (const e of info.path) await H.build({ kind: 'r', e, p }); await H.build({ kind: 's', v, p });
    await consolation(q);
  } else {
    if (bldsOf(q).length > WARD.MIN_BUILDINGS) { delete G.bld[v]; log(`${nm(p)} destruye un poblado de ${nm(q)}.`, p); await H.war({ type: 'destroy', p, q, v }); await H.build({ kind: 's', v, p: q }); await consolation(q); }
    else { ruin(v); log(`El poblado de ${nm(q)} queda en ruinas.`, q); await H.war({ type: 'ruin', p, q, v }); await H.build({ kind: 's', v, p: q }); }
    await loot(p, q, WARD.LOOT);
  }
}

/* ---------- acciones (las llama doAct de rules.js) ---------- */
const WAR_KINDS = ['wbuy', 'wheal', 'raid', 'attack', 'rebuild'];
function warActCheck(p, a) {   // texto de error, null si es válida, undefined si no es de la expansión
  if (!WAR_KINDS.includes(a.k)) return undefined;
  if (a.k === 'rebuild') return isInt(a.v) && ruinsOf(p).includes(a.v) ? null : 'No hay nada que reconstruir ahí.';
  if (!G.rolled) return 'Primero tira los dados.';
  switch (a.k) {
    case 'wbuy': return (a.u === 'guard' || a.u === 'wall') && !isInt(a.v) ? 'Elige un edificio.' : buyErr(p, a.u, a.u === 'guard' || a.u === 'wall' ? a.v : null);
    case 'wheal': return healErr(p);
    case 'raid': return !isInt(a.v) ? 'Elige un objetivo.' : !readyUnits(p, 'raider') ? 'No tienes un saqueador listo.' : targetErr(p, a.v, 'raider');
    case 'attack': return !isInt(a.v) ? 'Elige un objetivo.' : !(a.n === 1 || a.n === 2) || readyUnits(p, 'army') < a.n ? 'No tienes esos ejércitos listos.' : targetErr(p, a.v, 'army');
  }
}
async function warAct(p, a) {
  switch (a.k) {
    case 'wbuy': {
      pay(p, WARD.UNITS[a.u].cost);
      if (a.u === 'raider' || a.u === 'army') warP(p)[a.u].push({ ready: warP(p).wt + 1 });
      else if (a.u === 'guard') G.bld[a.v].g = guardsAt(a.v) + 1; else G.bld[a.v].wall = true;
      log(`${nm(p)} ${a.u === 'wall' ? 'levanta una muralla' : 'recluta: ' + WARD.UNITS[a.u].n.toLowerCase()}.`, p); await H.war({ type: 'buy', p, u: a.u, v: a.v }); break;
    }
    case 'wheal': pay(p, WARD.HEAL); delete warP(p).army.find(x => x.hurt).hurt; log(`${nm(p)} reactiva un ejército.`, p); await H.war({ type: 'heal', p }); break;
    case 'rebuild': G.bld[a.v].ruin = 2; log(`${nm(p)} empieza a reconstruir: listo tras la próxima tirada.`, p); await H.war({ type: 'rebuild', p, v: a.v }); break;
    case 'raid': await doRaid(p, a.v); break;
    case 'attack': await doAttack(p, a.v, a.n); break;
  }
}
const canWarSpecial = c => Object.values(c.buy).some(b => b.ok) || c.heal || c.rebuild.length > 0;

/* ---------- bot ---------- */
function warBotAct(me, can, R) {
  const c = can.war; if (!c) return null; const M = warP(me), pacifist = !!P(me).pacifist;
  if (c.rebuild.length) return { k: 'rebuild', v: c.rebuild[0] };
  if (!can.rolled) return null;
  const worth = v => TOPO.verts[v].hexes.reduce((s, h) => s + pipsOf(G.hexes[h].num), 0) + vpPublic(G.bld[v].p) * 2;
  if (!pacifist && c.attack.length) {
    const n = c.ready.army >= 2 ? 2 : 1, good = c.attack.filter(v => winOdds(atkStrength('army', n), defenseOf(v)) >= .55);
    if (good.length) return { k: 'attack', n, v: bestBy(good, v => winOdds(atkStrength('army', n), defenseOf(v)) * 20 + worth(v), R) };
  }
  if (!pacifist && c.raid.length) {
    const good = c.raid.filter(v => adjTypes(v).some(k => P(G.bld[v].p).res[k] > 0 || P(G.bld[v].p).res._n) && (!guardsAt(v)));
    if (good.length) return { k: 'raid', v: bestBy(good, worth, R) };
  }
  if (c.heal && !pacifist) return { k: 'wheal' };
  const mine = bldsOf(me).length, threatened = G.players.some((q, i) => i !== me && q.war.army.length + q.war.raider.length > 0);
  const exposed = threatened && c.buy.guard.ok ? c.buy.guard.spots.filter(v => !guardsAt(v) && G.players.some((q, i) => i !== me && inRange(i).has(v))) : [];
  if (exposed.length) return { k: 'wbuy', u: 'guard', v: bestBy(exposed, v => (G.bld[v].t === 'c' ? 20 : 0) + worth(v), R) };
  if (!pacifist && warRound() >= WARD.PEACE_ROUNDS - 1) {
    if (c.buy.army.ok && mine >= 3 && M.army.length < 2) return { k: 'wbuy', u: 'army' };
    if (c.buy.raider.ok && M.raider.length < 1 && total(P(me).res) >= 4) return { k: 'wbuy', u: 'raider' };
  }
  if (c.buy.wall.ok && P(me).res.ladrillo >= 4) return { k: 'wbuy', u: 'wall', v: c.buy.wall.spots[0] };
  return null;
}

/* ---------- invariantes ---------- */
function warInvariants(errs) {
  G.players.forEach((q, p) => {
    ['raider', 'army'].forEach(u => { if (q.war[u].length > WARD.UNITS[u].max) errs.push('demasiadas unidades ' + u); });
    if (guardCount(p) > WARD.UNITS.guard.max) errs.push('demasiadas guardias'); if (wallCount(p) > WARD.UNITS.wall.max) errs.push('demasiadas murallas');
  });
  for (const v in G.bld) if (guardsAt(v) > guardCap(v) || guardsAt(v) < 0) errs.push('guardias de más en un edificio');
  const L = G.war.lord; if (L !== null && (warP(L).wins < WARD.LORD_WINS || G.players.some(q => q.war.wins > warP(L).wins))) errs.push('Señor de la Guerra mal asignado');
  if (L === null && G.players.some(q => q.war.wins >= WARD.LORD_WINS)) errs.push('falta Señor de la Guerra');
}
Forja.game.WAR = { warCan, buyErr, targetErr, targets, conquestPlan, conquestInfo, autoQuota, defenseOf, atkStrength, winOdds, inRange, guardsAt, bldsOf, warAct, warActCheck, warRoll, warTurnStart, readyUnits, adjTypes };
