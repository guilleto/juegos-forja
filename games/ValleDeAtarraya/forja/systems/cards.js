/* systems/cards.js — mazos, descartes, mercados y manos con conservación (ninguna carta se crea ni se pierde).
   Carta = {u, id, d} (uid único, id de contenido, d = clave de mazo). El estado es JSON puro: G.decks[d] = {draw:[], disc:[]}. */
(function (F) {
  F.cards = {
    make(G, rng) {
      const decks = () => (G.decks = G.decks || {});
      const api = {
        newCard(d, id) { return { u: ++G.uid, id, d }; },
        /** crea un mazo desde defs [{id,count}] y lo baraja */
        build(d, defs) { const draw = []; defs.forEach(c => { for (let k = 0; k < (c.count || 1); k++) draw.push(api.newCard(d, c.id)); }); decks()[d] = { draw: rng.shuffle(draw), disc: [] }; return decks()[d]; },
        deck: d => decks()[d],
        /** roba 1 carta; si el mazo se acaba, baraja el descarte */
        draw(d) { const dk = decks()[d]; if (!dk.draw.length) { dk.draw = rng.shuffle(dk.disc.splice(0)); } return dk.draw.shift() || null; },
        drawN(d, n) { const out = []; for (let i = 0; i < n; i++) { const c = api.draw(d); if (c) out.push(c); } return out; },
        discard(c) { if (c) decks()[c.d].disc.push(c); },
        /** saca una carta concreta (mazo, descarte o mercado) */
        takeSpecific(d, id, market) { const dk = decks()[d]; for (const arr of [dk.draw, dk.disc, market || []]) { const i = arr.findIndex(c => c.id === id); if (i >= 0) return arr.splice(i, 1)[0]; } return null; },
        /** rellena un mercado (array) hasta n con cartas del mazo */
        refill(market, d, n) { while (market.length < n) { const c = api.draw(d); if (!c) break; market.push(c); } return market; },
        /** mueve una carta entre zonas (arrays) por uid; devuelve la carta */
        move(c, from, to) { const i = from.findIndex(x => x.u === c.u); if (i < 0) return null; to.push(from.splice(i, 1)[0]); return c; },
        /** invariante: cada carta (por uid) aparece exactamente una vez en mazos + zonas dadas */
        check(zones, expectedTotals) {
          const seen = new Map(), errs = []; const see = (c, w) => { if (seen.has(c.u)) errs.push('carta duplicada ' + c.id + ' (' + w + ' y ' + seen.get(c.u) + ')'); seen.set(c.u, w); };
          Object.keys(decks()).forEach(d => { decks()[d].draw.forEach(c => see(c, 'mazo ' + d)); decks()[d].disc.forEach(c => see(c, 'descarte ' + d)); });
          (zones || []).forEach(z => z.cards.forEach(c => see(c, z.name)));
          if (expectedTotals && seen.size !== expectedTotals) errs.push('total de cartas ' + seen.size + ' != ' + expectedTotals);
          return errs;
        },
        count: d => decks()[d].draw.length + decks()[d].disc.length,
        /** vista privada: sustituye las cartas ocultas por marcadores sin id */
        hide(cards) { return cards.map(c => ({ u: 'h' + c.u, id: null, d: c.d })); }
      };
      return api;
    }
  };
})(globalThis.Forja = globalThis.Forja || {});
