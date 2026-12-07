/* systems/economy.js — recursos de jugadores, ingresos por turno, costes y banca con existencias limitadas.
   Estado: p.res = {oro:5,…}; G.bank = {oro: 99} (undefined/null = ilimitado). Un jugador que paga devuelve a la banca. */
(function (F) {
  const E = F.economy = {};
  E.bank = (G, stock) => { G.bank = Object.assign({}, stock); return G.bank; };
  const has = (o, k) => o[k] != null;
  E.get = (p, k) => (p.res && p.res[k]) || 0;
  E.canPay = (p, cost) => Object.keys(cost).every(k => E.get(p, k) >= cost[k]);
  /** Paga coste a la banca. Devuelve false (sin cambios) si no alcanza. */
  E.pay = function (G, p, cost) { if (!E.canPay(p, cost)) return false; Object.keys(cost).forEach(k => { p.res[k] -= cost[k]; if (G.bank && has(G.bank, k)) G.bank[k] += cost[k]; }); return true; };
  /** Recibe de la banca; si hay existencias limitadas entrega solo lo disponible. Devuelve lo entregado. */
  E.gain = function (G, p, k, n) { p.res = p.res || {}; let give = n; if (G.bank && has(G.bank, k)) give = Math.min(n, G.bank[k]); p.res[k] = (p.res[k] || 0) + give; if (G.bank && has(G.bank, k)) G.bank[k] -= give; return give; };
  /** Transferencia jugador→jugador */
  E.transfer = function (from, to, k, n) { if (E.get(from, k) < n) return false; from.res[k] -= n; to.res = to.res || {}; to.res[k] = (to.res[k] || 0) + n; return true; };
  /** Ingresos: fuentes [{k, n | fn(G,p)}] y/o p.income = {k:n}. Aplica a todos o a un jugador. Devuelve {seat:{k:n}} */
  E.collect = function (G, sources, only) {
    const out = {}; G.players.forEach(p => { if (only != null && p.i !== only) return; const got = {}; (sources || []).forEach(s => { const n = typeof s.fn === 'function' ? s.fn(G, p) : s.n; if (n) { const d = E.gain(G, p, s.k, n); if (d) got[s.k] = (got[s.k] || 0) + d; } }); Object.keys(p.income || {}).forEach(k => { const d = E.gain(G, p, k, p.income[k]); if (d) got[k] = (got[k] || 0) + d; }); out[p.i] = got; }); return out;
  };
  /** Conservación: total en jugadores + banca == total (para recursos con banca finita) */
  E.check = function (G, totals) { const errs = []; Object.keys(totals).forEach(k => { const n = G.players.reduce((a, p) => a + E.get(p, k), 0) + (G.bank && has(G.bank, k) ? G.bank[k] : 0); if (n !== totals[k]) errs.push('recurso ' + k + ' no se conserva: ' + n + ' != ' + totals[k]); G.players.forEach(p => { if (E.get(p, k) < 0) errs.push('recurso negativo ' + k + ' en ' + p.name); }); }); return errs; };
})(globalThis.Forja = globalThis.Forja || {});
