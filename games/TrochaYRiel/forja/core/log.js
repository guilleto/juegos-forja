/* core/log.js — crónica del juego y resumen de turno por diferencias entre instantáneas ("qué pasó en mi turno"). */
(function (F) {
  const L = F.log = {};
  /** Añade una línea a G.log (máx 400) y avisa al host: H.log(e). p = asiento relacionado (color de la línea). */
  L.add = function (G, H, msg, p) { const e = { n: ++G.logN, m: msg, p: p == null ? -1 : p, t: G.tn }; (G.log = G.log || []).push(e); if (G.log.length > 400) G.log.shift(); if (H && H.log) H.log(e); return e; };
  /** Instantánea de estadísticas por jugador con extractor snapFn(p) → {clave: número}. */
  L.snap = (G, snapFn) => G.players.map(p => snapFn(p));
  /** Deltas netos entre dos instantáneas: [{p, k, from, to, d}] solo donde hay cambio. */
  L.deltas = function (before, after) { const out = []; after.forEach((a, i) => { const b = before[i] || {}; Object.keys(a).forEach(k => { if (a[k] !== b[k]) out.push({ p: i, k, from: b[k], to: a[k], d: a[k] - (b[k] || 0) }); }); }); return out; };
  /** Registro de eventos del turno: begin → note... → summary. */
  L.begin = (G, p, snapFn) => { G.turnLog = { p, tn: G.tn, ev: [], snap: L.snap(G, snapFn) }; };
  L.note = (G, kind, text, extra) => { if (G.turnLog) { G.turnLog.ev.push(Object.assign({ k: kind, t: text }, extra || {})); if (G.turnLog.ev.length > 80) G.turnLog.ev.shift(); } };
  L.summary = (G, snapFn) => { const T = G.turnLog; if (!T) return null; return { p: T.p, tn: T.tn, deltas: L.deltas(T.snap, L.snap(G, snapFn)), events: T.ev.slice() }; };
})(globalThis.Forja = globalThis.Forja || {});
