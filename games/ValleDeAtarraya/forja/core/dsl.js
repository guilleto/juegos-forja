/* core/dsl.js — intérprete de operaciones de contenido: el contenido (data.js) describe efectos como datos
   {op:'gain', stat:'gold', n:2} y el juego registra qué hace cada op. Condiciones {if:{cond:'…'},then:[…],else:[…]}. */
(function (F) {
  F.dsl = {
    create(opts) {
      opts = opts || {}; const ops = Object.assign({}, opts.ops), conds = Object.assign({}, opts.conds);
      const api = {
        registerOp: (n, fn) => { ops[n] = fn; }, registerCond: (n, fn) => { conds[n] = fn; },
        has: n => !!ops[n],
        /** ejecuta una op; fn(op, ctx, api) puede ser async */
        async run(op, ctx) {
          if (op == null) return; if (Array.isArray(op)) return api.runAll(op, ctx);
          if (op.if) { const ok = await api.test(op.if, ctx); return api.runAll(ok ? (op.then || []) : (op.else || []), ctx); }
          const fn = ops[op.op]; if (!fn) throw new Error('op desconocida: ' + op.op); return fn(op, ctx, api);
        },
        async runAll(list, ctx) { for (const o of list) await api.run(o, ctx); },
        async test(c, ctx) {
          if (c == null) return true; if (Array.isArray(c)) { for (const x of c) if (!(await api.test(x, ctx))) return false; return true; }
          if (c.not) return !(await api.test(c.not, ctx)); if (c.any) { for (const x of c.any) if (await api.test(x, ctx)) return true; return false; }
          const fn = conds[c.cond]; if (!fn) throw new Error('condición desconocida: ' + c.cond); return !!(await fn(c, ctx, api));
        },
        /** Valida estáticamente que todas las ops usadas en `list` existan (para validadores de contenido). */
        unknownOps(list, out) { out = out || []; (Array.isArray(list) ? list : [list]).forEach(o => { if (!o) return; if (o.if) { api.unknownOps(o.then || [], out); api.unknownOps(o.else || [], out); } else if (o.op && !ops[o.op]) out.push(o.op); }); return out; }
      };
      return api;
    }
  };
})(globalThis.Forja = globalThis.Forja || {});
