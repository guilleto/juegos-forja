/* core/host.js — el "anfitrión" H: toda decisión del juego pasa por H.<nombre>(...). La interfaz la reemplaza por una pantalla
   (hot-seat), el servidor LAN por un mensaje a un asiento, y las simulaciones usan los valores por defecto (aleatorios y legales).
   Un juego declara sus preguntas con Forja.host.ask(nombre, {seat, validate, fallback}).  */
(function (F) {
  const host = F.host = { asks: {} };
  const isInt = Number.isInteger;
  /** Registra una pregunta. seat(args)→índice de asiento al que se pregunta; validate(args,valor)→bool; fallback(args, rnd)→valor legal. */
  host.ask = function (name, spec) { host.asks[name] = spec; return spec; };
  host.rnd = Math.random;
  /** Bots (hot-seat): asientos que decide el propio juego con el fallback de cada pregunta (host.decide). */
  host.bots = new Set();
  host.isBot = seat => host.bots.has(seat);
  /** Único asiento humano (o null si hay 0 o varios): con uno solo no hacen falta cortinas de "pasa el equipo". */
  host.soleHuman = n => { const hs = []; for (let i = 0; i < n; i++) if (!host.bots.has(i)) hs.push(i); return hs.length === 1 ? hs[0] : null; };
  const R = (a, rnd) => a[Math.floor((rnd || host.rnd)() * a.length)];
  /* preguntas estándar (convención de argumentos: (seat, {…})) */
  host.ask('choose', { seat: a => a[0], validate: (a, v) => isInt(v) && v >= -1 && v < a[1].options.length && (v < 0 || !a[1].options[v].disabled),
    fallback: (a, rnd) => { const ok = a[1].options.map((o, k) => o.disabled ? -1 : k).filter(k => k >= 0); return ok.length ? R(ok, rnd) : -1; } });
  host.ask('pickSpace', { seat: a => a[0], validate: (a, v) => typeof v === 'string' && a[1].spaces.includes(v), fallback: (a, rnd) => R(a[1].spaces, rnd) });
  host.ask('pickCard', { seat: a => a[0], validate: (a, v) => isInt(v) && v >= -1 && v < a[1].cards.length, fallback: (a, rnd) => a[1].cards.length ? Math.floor((rnd || host.rnd)() * a[1].cards.length) : -1 });
  host.ask('number', { seat: a => a[0], validate: (a, v) => isInt(v) && v >= a[1].min && v <= a[1].max, fallback: (a) => a[1].min });
  host.ask('multi', { seat: a => a[0], validate: (a, v) => Array.isArray(v) && v.every(x => isInt(x) && x >= 0 && x < a[1].options.length) && new Set(v).size === v.length && v.length >= (a[1].min || 0) && v.length <= (a[1].max == null ? a[1].options.length : a[1].max),
    fallback: (a) => { const n = a[1].min || 0; return a[1].options.map((o, k) => k).slice(0, n); } });
  host.ask('confirm', { seat: a => a[0], validate: (a, v) => typeof v === 'boolean', fallback: () => true });
  /** Respuesta legal por defecto para una pregunta registrada. */
  host.decide = function (name, args, rnd) { const s = host.asks[name]; if (!s) throw new Error('pregunta sin registrar: ' + name); return s.fallback(args, rnd); };
  host.valid = function (name, args, v) { const s = host.asks[name]; return !!(s && s.validate(args, v)); };
  /** Crea un H por defecto: cada pregunta registrada se responde sola (aleatorio legal); el resto de eventos visuales son no-op. */
  host.makeDefault = function (events, rnd) {
    const H = { auto: true };
    Object.keys(host.asks).forEach(n => { H[n] = async (...a) => host.decide(n, a, rnd); });
    (events || []).forEach(n => { H[n] = async () => { }; });
    return H;
  };
})(globalThis.Forja = globalThis.Forja || {});
