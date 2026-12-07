/* systems/stats.js — atributos y recursos con topes, bonos temporales y deltas.
   const S = Forja.stats.make({ life:{max:p=>p.base.life}, gold:{min:0}, … })
   Los valores viven en el jugador (p[k]); los bonos como lista p.mods = [{k,n,src,until}]. */
(function (F) {
  F.stats = {
    make(defs) {
      defs = defs || {};
      const def = k => defs[k] || {};
      const maxOf = (p, k) => { const d = def(k); return typeof d.max === 'function' ? d.max(p) : d.max; };
      const api = {
        defs,
        /** valor base + bonos */
        total(p, k) { return (p[k] || 0) + (p.mods || []).filter(m => m.k === k).reduce((a, m) => a + m.n, 0); },
        /** gana n (puede superar el tope si cap=false). Devuelve el cambio real. */
        gain(p, k, n, o) { const before = p[k] || 0; let v = before + n; const mx = maxOf(p, k); if (mx != null && (o && o.cap)) v = Math.min(v, Math.max(mx, before)); p[k] = v; return v - before; },
        /** curar: sube hasta el tope pero nunca baja un valor que ya lo supera */
        heal(p, k, n) { const mx = maxOf(p, k); const before = p[k] || 0; if (mx == null) { p[k] = before + n; return n; } p[k] = before >= mx ? before : Math.min(mx, before + n); return p[k] - before; },
        /** pierde n sin bajar del mínimo (por defecto 0). Devuelve lo perdido realmente. */
        lose(p, k, n) { const mn = def(k).min != null ? def(k).min : 0; const before = p[k] || 0; p[k] = Math.max(mn, before - n); return before - p[k]; },
        set(p, k, v) { p[k] = v; return v; },
        max: maxOf,
        addMod(p, m) { (p.mods = p.mods || []).push(m); return m; },
        /** quita bonos cuyo `until` coincide (p. ej. 'combate', 'turno') */
        clearMods(p, until) { p.mods = (p.mods || []).filter(m => m.until !== until); },
        snapshot(p, keys) { const o = {}; (keys || Object.keys(defs)).forEach(k => { o[k] = api.total(p, k); }); return o; }
      };
      return api;
    }
  };
})(globalThis.Forja = globalThis.Forja || {});
