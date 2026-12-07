/* systems/dice.js — tiradas con el rng del motor y repeticiones pagadas. */
(function (F) {
  F.dice = {
    make(rng) {
      const roll = (n, sides) => { const r = []; for (let i = 0; i < (n || 1); i++) r.push(rng.die(sides || 6)); return r; };
      return {
        roll, sum: a => a.reduce((x, y) => x + y, 0),
        /** Tirada con repetición: H.askReroll(seat,{vals,label}) → índice del dado a repetir o -1. canReroll(seat)/pay(seat) los da el juego.
            Devuelve {vals, rerolled}. */
        async rollWithReroll(H, seat, n, o) {
          o = o || {}; const sides = o.sides || 6; let vals = roll(n, sides); let rerolled = 0;
          if (H.dice) await H.dice(vals, { seat, label: o.label, sides });
          while (o.canReroll && o.canReroll(seat) && (o.max == null || rerolled < o.max)) {
            const k = await H.askReroll(seat, { vals: vals.slice(), label: o.label }); if (k == null || k < 0) break;
            if (o.pay) o.pay(seat); vals[k] = rng.die(sides); rerolled++; if (H.dice) await H.dice([vals[k]], { seat, label: o.label, sides, reroll: true });
          }
          return { vals, rerolled };
        },
        /** tabla de resultados: rows [{min,max,...}] → fila o null */
        lookup(rows, v) { return rows.find(r => v >= r.min && v <= r.max) || null; }
      };
    }
  };
})(globalThis.Forja = globalThis.Forja || {});
