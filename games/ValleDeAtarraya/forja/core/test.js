/* core/test.js — utilidades de prueba para juegos (Node o navegador). */
(function (F) {
  const T = F.test = {};
  /** Pruebas con contadores: const t = Forja.test.suite('nombre'); t.ok(c,msg); t.eq(a,b,msg); await t.case('x', async()=>{}); t.done() */
  T.suite = function (name) {
    const s = { pass: 0, fail: 0, name };
    s.ok = (c, m) => { if (c) s.pass++; else { s.fail++; console.log('  FALLA:', m); } };
    s.eq = (a, b, m) => s.ok(a === b, m + ' (esperado ' + b + ', obtenido ' + a + ')');
    s.deep = (a, b, m) => s.ok(JSON.stringify(a) === JSON.stringify(b), m + ' (esperado ' + JSON.stringify(b) + ', obtenido ' + JSON.stringify(a) + ')');
    s.case = async (n, fn) => { console.log('- ' + n); try { await fn(); } catch (e) { s.fail++; console.log('  EXCEPCIÓN', e && e.stack || e); } };
    s.done = () => { console.log(`${name}: ${s.pass} aciertos, ${s.fail} fallos`); return s.fail === 0; };
    return s;
  };
  /** Simula `games` partidas de un juego con el host por defecto. game = Forja.game. Devuelve {games, wins, errors, avgTurns}. */
  T.runGames = async function (game, opts) {
    opts = opts || {}; const res = { games: 0, wins: 0, errors: [], turns: 0 };
    for (let g = 0; g < (opts.games || 10); g++) {
      try {
        game.newGame(Object.assign({ seed: (opts.seed || 1) + g }, opts.setup ? opts.setup(g) : {}));
        let n = 0; while (game.getG().winner == null && n < (opts.maxTurns || 300)) { await game.playTurn(); n++; const e = game.checkInvariants ? game.checkInvariants(false) : []; if (e.length) { res.errors.push({ game: g, turn: n, e }); break; } }
        res.turns += n; res.games++; if (game.getG().winner != null) res.wins++;
      } catch (e) { res.errors.push({ game: g, exc: String(e && e.stack || e) }); }
    }
    res.avgTurns = res.games ? Math.round(res.turns / res.games) : 0; return res;
  };
})(globalThis.Forja = globalThis.Forja || {});
