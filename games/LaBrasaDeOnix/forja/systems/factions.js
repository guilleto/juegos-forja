/* systems/factions.js — facciones asimétricas: registro, preparación por asiento, turno por fases y vista privada por facción.
   Genérico (nada de ningún juego): cada facción declara sus fases y ganchos; el motor las encadena en orden.
   const FR = Forja.factions.make(); FR.define({ id, name, color, setup(G,seat,ctx), phases:{ birdsong(G,H,seat,ctx), … }, view(G,seat,viewer) });
   Estado: G.fac[seat] = estado propio de la facción (JSON puro); G.seatFaction[seat] = id; G.phase / G.active los mantiene runTurn. */
(function (F) {
  F.factions = {
    PHASES: ['birdsong', 'daylight', 'evening'],
    make(phaseNames) {
      const phases = phaseNames || F.factions.PHASES, defs = {};
      const api = {
        phases,
        /** Registra una facción; valida lo mínimo. */
        define(d) {
          if (!d || !d.id) throw new Error('factions.define: falta id');
          if (defs[d.id]) throw new Error('factions.define: facción repetida ' + d.id);
          d.phases = d.phases || {}; Object.keys(d.phases).forEach(k => { if (!phases.includes(k)) throw new Error('fase desconocida ' + k + ' en ' + d.id); });
          defs[d.id] = d; return d;
        },
        get(id) { const d = defs[id]; if (!d) throw new Error('facción desconocida: ' + id); return d; },
        has: id => !!defs[id],
        ids: () => Object.keys(defs),
        /** Prepara G.seatFaction y G.fac para [{seat, faction}]. Rechaza facciones repetidas o desconocidas. */
        setupAll(G, assign, ctx) {
          const used = new Set(); G.seatFaction = {}; G.fac = {};
          assign.forEach(a => { if (used.has(a.faction)) throw new Error('facción repetida ' + a.faction); used.add(a.faction); const d = api.get(a.faction); G.seatFaction[a.seat] = a.faction; G.fac[a.seat] = d.setup ? (d.setup(G, a.seat, ctx) || {}) : {}; });
          return G;
        },
        factionOf: (G, seat) => G.seatFaction[seat],
        def: (G, seat) => api.get(G.seatFaction[seat]),
        /** Ejecuta las fases del turno de un asiento. Cada fase: G.phase=nombre, H.turnStart(seat, fase), gancho de la facción.
            Se detiene si G.winner != null o un gancho devuelve 'stop'. Devuelve las fases ejecutadas. */
        async runTurn(G, H, seat, ctx) {
          const d = api.def(G, seat), done = []; G.active = seat;
          for (const ph of phases) {
            if (G.winner != null) break;
            G.phase = ph; if (H && H.turnStart) await H.turnStart(seat, ph);
            const fn = d.phases[ph]; done.push(ph);
            if (fn) { const r = await fn(G, H, seat, ctx); if (r === 'stop') break; }
          }
          return done;
        },
        /** Vista de un espectador/asiento: cada facción puede ocultar lo suyo (view(G,seat,viewer) → estado propio filtrado). */
        view(G, viewer) {
          const fac = {}; Object.keys(G.fac).forEach(s => { const d = api.def(G, +s); fac[s] = +s === viewer || !d.view ? (d.view && +s === viewer ? d.view(G, +s, viewer) : G.fac[s]) : d.view(G, +s, viewer); });
          return fac;
        },
        /** Orden de turno a partir de un asiento inicial, siguiendo G.seatFaction. */
        order(G, first) { const seats = Object.keys(G.seatFaction).map(Number).sort((a, b) => a - b), i = Math.max(0, seats.indexOf(first)); return seats.slice(i).concat(seats.slice(0, i)); }
      };
      return api;
    }
  };
})(globalThis.Forja = globalThis.Forja || {});
