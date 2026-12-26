/* systems/combat.js — combate "atributo + dado" con modificadores y protecciones. Genérico: el juego decide qué atributo,
   cuántos dados y qué hace el resultado. Duelo = ambos lados con atributo; PvE = enemigo con valor fijo. */
(function (F) {
  F.combat = {
    /** side = {attr:número base, mods:[{n,label}], dice:[valores], fixed:bool (enemigo sin dado)} → total */
    total(side) { return (side.attr || 0) + (side.mods || []).reduce((a, m) => a + m.n, 0) + (side.fixed ? 0 : (side.dice || []).reduce((a, d) => a + d, 0)); },
    /** compara dos lados: {a, b, winner:'a'|'b'|'tie', margin} */
    resolve(a, b) { const ta = F.combat.total(a), tb = F.combat.total(b); return { a: ta, b: tb, winner: ta > tb ? 'a' : tb > ta ? 'b' : 'tie', margin: Math.abs(ta - tb) }; },
    /** desglose para mostrar: [{label, n}] */
    breakdown(side, labels) { const rows = [{ label: (labels && labels.attr) || 'Base', n: side.attr || 0 }]; (side.mods || []).forEach(m => rows.push({ label: m.label || 'Modificador', n: m.n })); if (!side.fixed) (side.dice || []).forEach((d, i) => rows.push({ label: 'Dado ' + (i + 1), n: d })); return rows; },
    /** protección: tira dado ≥ need evita el daño. rolls viene del rng (vals). */
    protect(roll, need) { return roll >= need; },
    /** aplica daño con armadura plana */
    damage(amount, armor) { return Math.max(0, amount - (armor || 0)); }
  };
})(globalThis.Forja = globalThis.Forja || {});
