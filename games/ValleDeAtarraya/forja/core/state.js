/* core/state.js — estado serializable, azar con semilla, ids, diferencias y filtrado de información privada.
   Todo azar del juego debe salir de Forja.rng (repetible con semilla). El estado G es JSON puro. */
(function (F) {
  F.version = '1.0';
  /** Generador mulberry32 sobre G[key] (por defecto G.rs). Mismo algoritmo que usaba El Trono de Ceniza (compatibilidad de partidas). */
  F.rng = function (getG, key) {
    key = key || 'rs'; const g = typeof getG === 'function' ? getG : () => getG;
    const rnd = () => { const G = g(); let t = G[key] = (G[key] + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const int = (n) => Math.floor(rnd() * n);            // 0..n-1
    const die = (sides) => 1 + int(sides || 6);
    const pick = (arr) => arr[int(arr.length)];
    const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    return { rnd, int, die, pick, shuffle };
  };
  /** Semilla inicial: [G.seed, G.rs] */
  F.seedState = function (G, seed) { const s = (seed != null ? seed : (Math.random() * 4294967296)) >>> 0; G.seed = s; G.rs = s; return s; };
  /** Generador de ids únicos dentro del estado: G.uid++ */
  F.uid = (G) => ++G.uid;
  F.clone = (o) => JSON.parse(JSON.stringify(o));
  /** Diferencia superficial entre dos objetos planos: { clave: [antes, después] } */
  F.diff = function (a, b) { const d = {}; const ks = new Set(Object.keys(a || {}).concat(Object.keys(b || {}))); ks.forEach(k => { if (JSON.stringify(a && a[k]) !== JSON.stringify(b && b[k])) d[k] = [a && a[k], b && b[k]]; }); return d; };
  /** Vista privada: aplica game.rules.privateView o una especificación declarativa {hidePlayerFields:['hand'], emptyArrays:['decks.a'], dropKeys:['turnLog']}. */
  F.privateView = function (G, seat, spec) {
    const out = Object.assign({}, G); out.seed = 0; out.rs = 0; delete out.log;   // la semilla y la crónica nunca se envían en instantáneas
    (spec.dropKeys || []).forEach(k => { out[k] = null; });
    (spec.emptyPaths || []).forEach(p => { const parts = p.split('.'); let o = out; for (let i = 0; i < parts.length - 1; i++) { o[parts[i]] = Object.assign({}, o[parts[i]]); o = o[parts[i]]; } const last = parts[parts.length - 1]; o[last] = Array.isArray(o[last]) ? [] : o[last] && typeof o[last] === 'object' ? {} : null; });
    if (spec.players && G.players) out.players = G.players.map(p => p.i === seat || p.seat === seat ? p : spec.players(p));
    return out;
  };
  /** Registro de juegos: Forja.defineGame({...}) deja el descriptor en Forja.game (ver docs/core.md). */
  F.defineGame = function (def) {
    const req = ['id', 'name', 'newGame', 'loadGame', 'getG']; req.forEach(k => { if (!(k in def)) throw new Error('defineGame: falta ' + k); });
    def.players = def.players || [2, 4]; def.net = def.net || {}; F.game = def; return def;
  };
})(globalThis.Forja = globalThis.Forja || {});
