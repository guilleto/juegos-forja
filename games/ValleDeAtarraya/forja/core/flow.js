/* core/flow.js — bucle de partida: turnos, rondas y fases con señales de corte.
   Un juego puede usar su propio bucle (como El Trono de Ceniza) o este: Forja.flow.run(game, G, H).  */
(function (F) {
  const SIGNAL_END = { sig: 'END' }; const isSig = (e, s) => !!e && e.sig === (s || SIGNAL_END).sig;
  const flow = F.flow = { SIGNAL_END, isSig };
  /** Termina el turno/fase en curso desde cualquier profundidad: throw Forja.flow.SIGNAL_END */
  flow.endTurn = () => { throw SIGNAL_END; };
  /** Ejecuta fn y absorbe SIGNAL_END (otras excepciones suben). Devuelve true si se cortó. */
  flow.guard = async function (fn) { try { await fn(); return false; } catch (e) { if (isSig(e)) return true; throw e; } };
  /** Siguiente asiento en G.order (orden de turno). */
  flow.next = function (G) { G.ordPos = ((G.ordPos || 0) + 1) % G.order.length; G.cur = G.order[G.ordPos]; return G.cur; };
  /** Bucle: rules.turn(G,H) por turno hasta G.winner != null o tope. rules.roundEnd(G,H) opcional al cerrar cada ronda. */
  flow.run = async function (rules, G, H, opts) {
    opts = opts || {}; let n = 0; G.tn = G.tn || 0;
    while (G.winner == null && (opts.max == null || n < opts.max)) {
      G.tn++; await flow.guard(() => rules.turn(G, H)); n++;
      if (G.winner != null) break;
      const last = (G.ordPos || 0) === G.order.length - 1;
      if (last && rules.roundEnd) { G.round = (G.round || 0) + 1; await flow.guard(() => rules.roundEnd(G, H)); }
      flow.next(G);
    }
    return n;
  };
})(globalThis.Forja = globalThis.Forja || {});
