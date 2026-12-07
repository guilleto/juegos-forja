/* systems/auction.js — subastas y selección de acciones.
   1) open  : puja abierta ascendente con DESPLAZAMIENTO (estilo ofrendas): cada lote tiene una fila de pujas; quien es superado
              queda "desplazado" y debe pujar de nuevo en otro lote (o retirarse). Termina cuando nadie está desplazado.
   2) sealed: puja sellada simultánea (primer o segundo precio, desempate configurable).
   3) track : selección de acciones: casillas de acción en una pista; cada jugador elige una libre (o con coste); define orden de turno.
   4) multi : ofrendas con varios marcadores por jugador, lotes libres (Apolo) y desplazamiento inmediato (A.multi*).
   Todos devuelven/actualizan estado JSON puro; los "bucles" async piden las decisiones al host H. */
(function (F) {
  const A = F.auction = {};
  /* ---------- 1) puja abierta con desplazamiento ---------- */
  /** lots: [{id, min?:n}], budget: {seat: n}. o: {increment:1, maxBidsPerLot} */
  A.open = function (lots, budget, o) {
    o = o || {}; const st = { lots: {}, order: lots.map(l => l.id), budget: Object.assign({}, budget), bid: {}, displaced: [], out: [], inc: o.increment || 1, history: [] };
    lots.forEach(l => { st.lots[l.id] = { id: l.id, min: l.min != null ? l.min : 1, top: null }; });
    Object.keys(budget).forEach(s => { st.displaced.push(+s); });   // al principio todos deben pujar
    return st;
  };
  A.minBid = (st, lot) => { const L = st.lots[lot]; return L.top ? L.top.amount + st.inc : L.min; };
  A.canBid = function (st, seat, lot, amount) {
    const L = st.lots[lot]; if (!L) return 'lote desconocido'; if (st.out.includes(seat)) return 'jugador retirado';
    if (st.bid[seat] && !st.displaced.includes(seat)) return 'ya tienes una puja vigente';
    if (!Number.isInteger(amount) || amount < A.minBid(st, lot)) return 'puja insuficiente (mínimo ' + A.minBid(st, lot) + ')';
    if (amount > st.budget[seat]) return 'no tienes tanto'; return null;
  };
  /** Coloca la puja. Si supera a otro, ese jugador queda desplazado. Devuelve {displaced: seat|null} */
  A.bid = function (st, seat, lot, amount) {
    const err = A.canBid(st, seat, lot, amount); if (err) throw new Error(err);
    const L = st.lots[lot]; let bumped = null; if (L.top) { bumped = L.top.seat; delete st.bid[bumped]; if (!st.displaced.includes(bumped)) st.displaced.push(bumped); }
    L.top = { seat, amount }; st.bid[seat] = { lot, amount }; st.displaced = st.displaced.filter(x => x !== seat); st.history.push({ seat, lot, amount }); return { displaced: bumped };
  };
  /** Se retira de la subasta (no pujará más: p. ej. sin presupuesto o sin interés). */
  A.drop = function (st, seat) { if (st.bid[seat]) { const L = st.lots[st.bid[seat].lot]; if (L.top && L.top.seat === seat) L.top = null; delete st.bid[seat]; } st.displaced = st.displaced.filter(x => x !== seat); if (!st.out.includes(seat)) st.out.push(seat); };
  A.done = st => st.displaced.length === 0;
  /** Resultado: {lot: {seat, amount}|null}; cobra a los ganadores si pay=true */
  A.resolve = function (st, pay) { const r = {}; st.order.forEach(id => { const t = st.lots[id].top; r[id] = t ? { seat: t.seat, amount: t.amount } : null; if (t && pay) st.budget[t.seat] -= t.amount; }); return r; };
  /** Bucle completo: pregunta a cada jugador desplazado por turno H.auctionBid(seat,{lots:[{id,min}], budget}) → {lot,amount} | null (retirarse). */
  A.runOpen = async function (st, H, o) {
    o = o || {}; let guard = 0;
    while (!A.done(st) && guard++ < (o.maxSteps || 500)) {
      const seat = st.displaced[0]; const opts = st.order.map(id => ({ id, min: A.minBid(st, id), ok: A.canBid(st, seat, id, A.minBid(st, id)) === null })).filter(x => x.ok);
      if (!opts.length) { A.drop(st, seat); continue; }
      const ans = await H.auctionBid(seat, { lots: opts, budget: st.budget[seat] });
      if (!ans) { A.drop(st, seat); continue; } try { A.bid(st, seat, ans.lot, ans.amount); } catch (e) { A.drop(st, seat); }
    }
    return A.resolve(st, o.pay);
  };
  /* ---------- 2) sellada ---------- */
  /** bids: {seat: amount}; o: {secondPrice:false, tie:'order'|'none', order:[seats]} → {winner, pays, tied:[]} */
  A.sealed = function (bids, o) {
    o = o || {}; const seats = Object.keys(bids).map(Number).filter(s => bids[s] > 0); if (!seats.length) return { winner: null, pays: 0, tied: [] };
    const max = Math.max(...seats.map(s => bids[s])); let tied = seats.filter(s => bids[s] === max); let winner = null;
    if (tied.length === 1) winner = tied[0]; else if (o.tie === 'order') { const ord = o.order || seats.slice().sort((a, b) => a - b); winner = ord.find(s => tied.includes(s)); }
    const rest = seats.filter(s => s !== winner).map(s => bids[s]); const second = rest.length ? Math.max(...rest) : (o.reserve || 0);
    return { winner, pays: o.secondPrice ? second : max, tied: tied.length > 1 ? tied : [] };
  };
  /** Pide una puja sellada a cada asiento (en paralelo): H.number(seat,{min:0,max:budget,label}) */
  A.collectSealed = async function (H, seats, budget, label) { const out = {}; await Promise.all(seats.map(async s => { out[s] = await H.number(s, { min: 0, max: budget[s], label }); })); return out; };
  /* ---------- 3) pista de selección de acciones ---------- */
  /** slots: [{id, cost?:n, cap?:n}] → pista; cada jugador elige una casilla no llena; el orden de la pista da el orden de turno siguiente */
  A.track = slots => ({ slots: slots.map(s => ({ id: s.id, cost: s.cost || 0, cap: s.cap || 1, by: [] })), picked: {} });
  A.trackFree = (tr, seat, budget) => tr.slots.filter(s => s.by.length < s.cap && (budget == null || s.cost <= budget) && !(seat in tr.picked)).map(s => s.id);
  A.trackPick = function (tr, seat, id) { const s = tr.slots.find(x => x.id === id); if (!s) throw new Error('casilla desconocida'); if (seat in tr.picked) throw new Error('ya elegiste'); if (s.by.length >= s.cap) throw new Error('casilla llena'); s.by.push(seat); tr.picked[seat] = id; return s; };
  /** Orden de turno resultante: por posición de casilla en la pista, luego por orden de elección */
  A.trackOrder = tr => { const o = []; tr.slots.forEach(s => s.by.forEach(x => o.push(x))); return o; };
  A.trackReset = tr => { tr.slots.forEach(s => { s.by = []; }); tr.picked = {}; };
  /** Bucle: cada asiento en `order` elige: H.choose(seat,{options}) */
  A.runTrack = async function (tr, H, order, budget) { for (const seat of order) { const free = A.trackFree(tr, seat, budget && budget[seat]); if (!free.length) continue; const k = await H.choose(seat, { prompt: 'Elige una acción', options: free.map(id => ({ label: id })) }); A.trackPick(tr, seat, free[Math.max(0, k)]); } return A.trackOrder(tr); };

  /* ---------- 4) ofrendas con marcadores (estilo ofrendas): varios marcadores por jugador, lotes libres de capacidad ilimitada ----------
     Estado JSON: { lots:[ids], free:[ids sin puja ni desplazamiento], bids:[{seat,lot,amount,n}], queue:[asientos que deben colocar], lost:{seat:lot}, seq }.
     Cada vez que alguien supera una puja, el desplazado vuelve al FRENTE de la cola y debe pujar en OTRO lote.
     o.cost(seat, amount, lot) → coste real de una puja (descuentos); o.budget(seat) → fondos; o.inc = incremento mínimo (1). */
  /** o.markers: marcadores por jugador (la cola repite `order`); o.queue: cola explícita (un asiento por marcador; 2 jugadores con marcadores barajados) */
  A.multi = function (lots, order, o) {
    o = o || {}; const st = { lots: lots.map(l => l.id), free: lots.filter(l => l.free).map(l => l.id), bids: [], queue: [], lost: {}, seq: 0 };
    if (Array.isArray(o.queue)) o.queue.forEach(s => st.queue.push(s));   // cola explícita (un asiento por marcador, en su orden de turno)
    else for (let k = 0; k < (o.markers || 1); k++) order.forEach(s => st.queue.push(s)); return st;
  };
  A.multiMin = (st, lot, o) => { if (st.free.includes(lot)) return 0; const top = st.bids.filter(b => b.lot === lot).reduce((m, b) => Math.max(m, b.amount), 0); return top ? top + ((o && o.inc) || 1) : 1; };
  A.multiError = function (st, seat, lot, amount, o) {
    o = o || {}; if (!st.lots.includes(lot)) return 'lote no disponible'; if (st.lost[seat] === lot) return 'debes pujar por OTRO lote'; if (!Number.isInteger(amount)) return 'puja inválida';
    if (st.free.includes(lot)) return amount === 0 ? null : 'este lote es gratis';
    if (amount < A.multiMin(st, lot, o)) return 'puja insuficiente (mínimo ' + A.multiMin(st, lot, o) + ')';
    const cost = o.cost || ((s, a) => a); const committed = st.bids.filter(b => b.seat === seat && b.lot !== lot).reduce((a, b) => a + cost(seat, b.amount, b.lot), 0);
    if (o.budget && committed + cost(seat, amount, lot) > o.budget(seat)) return 'no puedes pagar esa puja'; return null;
  };
  A.multiOptions = (st, seat, o) => st.lots.map(l => ({ id: l, min: A.multiMin(st, l, o), ok: A.multiError(st, seat, l, A.multiMin(st, l, o), o) === null })).filter(x => x.ok);
  /** coloca la puja de `seat` (ya validada) y devuelve {bumped:{seat,lot,amount}|null}; el desplazado vuelve al frente de la cola */
  A.multiPlace = function (st, seat, lot, amount) {
    let bumped = null; if (!st.free.includes(lot)) { const b = st.bids.find(x => x.lot === lot); if (b) { bumped = { seat: b.seat, lot: b.lot, amount: b.amount }; st.bids = st.bids.filter(x => x !== b); } }
    st.bids.push({ seat, lot, amount, n: ++st.seq }); delete st.lost[seat]; if (bumped) { st.queue.unshift(bumped.seat); st.lost[bumped.seat] = lot; } return { bumped };
  };
  /** bucle: H.bid(seat,{lots:[{id,min}],…}) → {lot,amount}|null. Si la respuesta es ilegal usa la última opción (el lote libre). o.extra(seat)→datos extra para la pregunta; o.onPlaced(e) */
  A.multiRun = async function (st, H, o) {
    o = o || {}; let guard = 0;
    while (st.queue.length && guard++ < (o.maxSteps || 2000)) {
      const seat = st.queue.shift(); if (o.onTurn) o.onTurn(seat); const opts = A.multiOptions(st, seat, o);
      const ans = await H.bid(seat, Object.assign({ lots: opts, lastLost: st.lost[seat] || null }, o.extra ? o.extra(seat) : {}));
      let lot, amount; if (ans && A.multiError(st, seat, ans.lot, ans.amount, o) === null) { lot = ans.lot; amount = ans.amount; } else { const f = opts[opts.length - 1]; lot = f.id; amount = f.min; }
      const r = A.multiPlace(st, seat, lot, amount); if (o.onPlaced) await o.onPlaced({ seat, lot, amount, bumped: r.bumped });
    }
    return st;
  };
  /** resultado por lote en el orden de `lots`: lotes de pago → el ganador; lotes libres → todos por orden de llegada. [{lot,seat,amount,paid}] (cobra con o.pay(seat,paid,lot)) */
  A.multiResolve = function (st, o) {
    o = o || {}; const cost = o.cost || ((s, a) => a); const out = [];
    st.lots.forEach(l => { if (st.free.includes(l)) st.bids.filter(b => b.lot === l).sort((a, b) => a.n - b.n).forEach(b => out.push({ lot: l, seat: b.seat, amount: 0, paid: 0 })); else { const b = st.bids.find(x => x.lot === l); if (b) { const paid = cost(b.seat, b.amount, l); if (o.pay) o.pay(b.seat, paid, l); out.push({ lot: l, seat: b.seat, amount: b.amount, paid }); } } });
    return out;
  };
})(globalThis.Forja = globalThis.Forja || {});
