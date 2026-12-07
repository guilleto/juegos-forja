/* systems/territory.js — zonas con dueño, unidades por jugador, adyacencia, mayorías y control; movimiento y batallas por zona.
   Estado JSON: T = { zones: { id: { id, kind:'land'|'sea', adj:[ids], owner:null|seat, units:{ seat: {tipo: n} }, data:{} } } }
   Unidades: se cuentan por tipo con peso (weights) para mayorías: { tropa:1, flota:1, titan:3 }. */
(function (F) {
  const T = F.territory = {};
  T.make = function (defs) { // defs: [{id,kind,adj:[...],data}] (adj se hace simétrica)
    const st = { zones: {} };
    defs.forEach(d => { st.zones[d.id] = { id: d.id, kind: d.kind || 'land', adj: [], owner: null, units: {}, data: Object.assign({}, d.data || {}) }; });
    defs.forEach(d => (d.adj || []).forEach(n => { if (!st.zones[n]) throw new Error('zona desconocida: ' + n); if (!st.zones[d.id].adj.includes(n)) st.zones[d.id].adj.push(n); if (!st.zones[n].adj.includes(d.id)) st.zones[n].adj.push(d.id); }));
    return st;
  };
  const Z = (st, id) => { const z = st.zones[id]; if (!z) throw new Error('zona desconocida: ' + id); return z; };
  T.count = (st, id, seat, type) => { const u = Z(st, id).units[seat]; if (!u) return 0; return type ? (u[type] || 0) : Object.values(u).reduce((a, b) => a + b, 0); };
  /** fuerza ponderada del jugador en la zona */
  T.power = (st, id, seat, weights) => { const u = Z(st, id).units[seat] || {}; return Object.keys(u).reduce((a, t) => a + u[t] * ((weights && weights[t]) != null ? weights[t] : 1), 0); };
  T.add = function (st, id, seat, n, type) { type = type || 'tropa'; const z = Z(st, id); z.units[seat] = z.units[seat] || {}; z.units[seat][type] = (z.units[seat][type] || 0) + n; if (z.units[seat][type] <= 0) delete z.units[seat][type]; if (!Object.keys(z.units[seat]).length) delete z.units[seat]; return z; };
  T.remove = function (st, id, seat, n, type) { const have = T.count(st, id, seat, type); if (n > have) throw new Error('no hay tantas unidades'); T.add(st, id, seat, -n, type || 'tropa'); };
  T.seatsIn = (st, id) => Object.keys(Z(st, id).units).map(Number);
  /** control por mayoría: gana quien tiene más fuerza; empate → conserva el dueño actual si empata con la máxima, si no nadie.
      opts.min = fuerza mínima para controlar. Devuelve el seat o null y actualiza zone.owner si opts.apply. */
  T.control = function (st, id, o) {
    o = o || {}; const z = Z(st, id); const seats = T.seatsIn(st, id); let best = -1, who = []; seats.forEach(s => { const p = T.power(st, id, s, o.weights); if (p > best) { best = p; who = [s]; } else if (p === best) who.push(s); });
    let owner = null; if (best >= (o.min || 1) && seats.length) { if (who.length === 1) owner = who[0]; else if (who.includes(z.owner)) owner = z.owner; }
    if (o.apply !== false) z.owner = owner; return owner;
  };
  T.controlAll = (st, o) => { Object.keys(st.zones).forEach(id => T.control(st, id, o)); };
  /** zonas controladas por seat, filtrables por kind/pred */
  T.owned = (st, seat, pred) => Object.values(st.zones).filter(z => z.owner === seat && (!pred || pred(z))).map(z => z.id);
  /** mayoría global: tabla seat→n zonas (o suma de valor data[key]) */
  T.tally = function (st, key) { const t = {}; Object.values(st.zones).forEach(z => { if (z.owner != null) t[z.owner] = (t[z.owner] || 0) + (key ? (z.data[key] || 0) : 1); }); return t; };
  /** ¿puede moverse de a a b? adyacentes y filtro opcional */
  T.canMove = (st, a, b, seat, o) => { const za = Z(st, a), zb = Z(st, b); if (!za.adj.includes(b)) return false; if (o && o.kinds && !o.kinds.includes(zb.kind)) return false; return T.count(st, a, seat, o && o.type) > 0; };
  /** mueve n unidades de tipo; devuelve la zona destino */
  T.move = function (st, a, b, seat, n, type) { if (!Z(st, a).adj.includes(b)) throw new Error('zonas no adyacentes'); T.remove(st, a, seat, n, type); return T.add(st, b, seat, n, type); };
  /** camino entre zonas por BFS con filtro de tipo */
  T.path = function (st, a, b, kinds) { const prev = { [a]: null }, q = [a]; while (q.length) { const c = q.shift(); if (c === b) { const out = []; for (let x = b; x != null; x = prev[x]) out.unshift(x); return out; } for (const n of Z(st, c).adj) if (!(n in prev) && (!kinds || kinds.includes(Z(st, n).kind) || n === b)) { prev[n] = c; q.push(n); } } return null; };
  /** batalla simple entre dos jugadores en una zona: cada ronda ambos pierden min(fuerzaA,fuerzaB) unidades hasta que uno quede sin ellas.
      Determinista (sin azar) por defecto; opts.roll(seat)→bono permite azar con el rng del juego. Devuelve {winner, losses:{seat:n}}. */
  T.battle = function (st, id, a, b, o) {
    o = o || {}; const losses = { [a]: 0, [b]: 0 };
    let pa = T.count(st, id, a), pb = T.count(st, id, b); if (o.roll) { pa += o.roll(a) || 0; pb += o.roll(b) || 0; }
    const la = Math.min(T.count(st, id, a), Math.max(0, pb)), lb = Math.min(T.count(st, id, b), Math.max(0, pa));
    const kill = (seat, n) => { let left = n; const u = Z(st, id).units[seat] || {}; (o.order || Object.keys(u)).forEach(t => { const k = Math.min(left, u[t] || 0); if (k > 0) { T.add(st, id, seat, -k, t); left -= k; losses[seat] += k; } }); };
    kill(a, la); kill(b, lb);
    const ra = T.count(st, id, a), rb = T.count(st, id, b); const winner = ra > 0 && rb === 0 ? a : rb > 0 && ra === 0 ? b : null;
    T.control(st, id, { apply: true }); return { winner, losses };
  };
  /** invariantes: unidades ≥ 1, dueños válidos, adyacencia simétrica */
  T.check = function (st, nSeats) { const errs = []; Object.values(st.zones).forEach(z => { Object.keys(z.units).forEach(s => { if (+s < 0 || +s >= nSeats) errs.push('unidades de asiento inválido en ' + z.id); Object.values(z.units[s]).forEach(n => { if (!(n > 0)) errs.push('conteo no positivo en ' + z.id); }); }); if (z.owner != null && (z.owner < 0 || z.owner >= nSeats)) errs.push('dueño inválido en ' + z.id); z.adj.forEach(n => { if (!st.zones[n].adj.includes(z.id)) errs.push('adyacencia asimétrica ' + z.id + '-' + n); }); }); return errs; };
})(globalThis.Forja = globalThis.Forja || {});
