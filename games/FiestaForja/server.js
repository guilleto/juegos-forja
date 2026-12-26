'use strict';
// Fiesta Forja: servidor autoritativo (HTTP + SSE). Solo módulos nativos de Node.
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const C = require('./content');
const X = require('./extras');

const EXTRAS = X;

const PORT = Number(process.env.PORT || process.env.FF_PORT || 5450);
const SCALE = Math.max(0.001, Number(process.env.FF_TIME_SCALE) || 1);
const DATA = process.env.FF_DATA || path.join(__dirname, 'fiesta-datos.json');
const MAX_PLAYERS = 30;
const EMOJIS = ['🦊','🐼','🐸','🦁','🐯','🐨','🐵','🐶','🐱','🐰','🦄','🐙','🐢','🦉','🐝','🦋','🐳','🐧','🐷','🐮','🐔','🐴','🤖','👻','🎅','🤶','⛄','🎄','⭐','🌮','🍕','🍩'];
const TEAM_BASE = [
  { name: 'Los Renos', color: '#e8304f', icon: '🦌' },
  { name: 'Los Buñuelos', color: '#e08600', icon: '🍩' },
  { name: 'Las Natillas', color: '#149a5c', icon: '🍮' },
  { name: 'Las Velitas', color: '#1683e0', icon: '⭐' },
  { name: 'Los Villancicos', color: '#9445e8', icon: '🔔' },
];
const GAMES = {
  telefono: { title: 'Teléfono roto', icon: '📞', how: ['Cada quien escoge una frase de 2 o 3 palabras; el siguiente del equipo la dibuja.', 'Los demás copian solo el dibujo anterior, y el último escribe qué ve.', 'Los otros equipos votan: ¿la tuvo bien?'] },
  trazo: { title: 'Trazo veloz', icon: '🎨', how: ['Una persona dibuja en su celular y su equipo adivina en voz alta.', 'Un equipo rival ve la palabra y aprueba tocando "Adivinaron".', 'Si se acaba el tiempo, los otros equipos pueden robar (con 3 equipos o más).'] },
  sabe: { title: 'Sabelotodo', icon: '🧠', how: ['Todos responden en el celular.', 'Acertar rápido da más puntos a tu equipo.', '🔥 Racha: 2 seguidas x1.5, 3 x2, 4 o más x3. Fallar la reinicia.'] },
  quien: { title: '¿Quién soy?', icon: '🕵️', how: ['Salen pistas, de la más difícil a la más fácil.', 'Cada equipo tiene un intento por pista.', 'Entre más rápido adivinen, más puntos.'] },
  mimica: { title: 'Mímica', icon: '🎭', how: ['Una persona ve la palabra en su celular.', 'La actúa sin hablar y su equipo adivina en voz alta.', 'Si aciertan, toca "Adivinaron".'] },
  cuatro: { title: 'Cuatro imágenes, una palabra', icon: '🖼️', how: ['Las cuatro imágenes tienen algo en común: ¿qué palabra es?', 'Todos los equipos escriben a la vez, sin límite de intentos.', 'El primero gana 200, luego 120, 80 y 50. A mitad del tiempo sale la primera letra.'] },
  director: { title: 'El titiritero', icon: '🎪', how: ['Una persona lee la escena en su celular y no puede hablar.', 'Mueve a sus compañeros como títeres: ellos se dejan mover con cuidado.', 'Su equipo, títeres incluidos, adivina en voz alta. Un equipo rival aprueba.'] },
};
// Programas de "Noche completa" (minutos aproximados)
const item = (game, o) => Object.assign({ game, rounds: 1, questions: 10 }, o);
const PLANS = {
  30: [item('sabe'), item('mimica'), item('trazo'), item('cuatro'), item('quien'), item('telefono')],
  60: [item('sabe'), item('mimica'), item('trazo'), item('telefono'), item('quien'), item('cuatro'), item('director'), item('sabe')],
  90: [item('sabe', { questions: 12 }), item('trazo', { rounds: 2 }), item('quien'), item('telefono'), item('mimica', { rounds: 2 }), item('sabe', { questions: 12 }),
    item('director'), item('cuatro'), item('telefono'), item('mimica'), item('sabe')],
};
/* Robar puntos y La venganza: en la noche completa salen por sorpresa entre juego y juego (ver drawExtra) */
Object.assign(GAMES, {
  robar: { title: 'Robar puntos', icon: '⚔️', how: ['Cada equipo recibe un reto y lo hace en voz alta antes de que se acabe el tiempo.', 'Un equipo rival decide si lo lograron.', 'Si lo logran, escogen a quién robarle 250 puntos.'] },
  venganza: { title: 'La venganza', icon: '⚔️', how: ['El último lugar reta al primero: cada uno hace un reto.', 'Si el último lo logra y el primero no, le quita hasta 500 puntos.', 'Si empatan, hay una ronda más.'] },
});
/* Reglas especiales: se prenden y apagan en la sala. Comodines: uno de cada uno por equipo y por noche */
const RULES = ['robar', 'venganza', 'doble', 'comodines'];
const CARDS = { cincuenta: '50/50', tiempo: '⏱️ +20 s', pista: '💡 Pista extra', escudo: '🛡️ Escudo' };
const allOn = (keys, old) => Object.fromEntries(keys.map(k => [k, !(old && old[k] === false)]));
const newCards = old => TEAM_BASE.map((_, i) => allOn(Object.keys(CARDS), old && old[i]));
/* Sorpresas: cada una tiene su probabilidad. Al terminar cada juego se sortea: si no sale, sube 15 puntos;
   si sale, para el siguiente sorteo queda en la mitad. Máximo una sorpresa entre dos juegos. */
const EXTRA_GAMES = ['robar', 'venganza'], ODDS_START = 25, ODDS_UP = 15;
const newOdds = old => Object.fromEntries(EXTRA_GAMES.map(k => [k, old && Number.isFinite(old[k]) ? clamp(old[k], 0, 100) : ODDS_START]));
function drawExtra(odds, able, rnd = Math.random) {
  const hits = able.filter(k => rnd() * 100 < odds[k]);
  const out = hits.length ? hits[Math.floor(rnd() * hits.length)] : null;
  for (const k of able) odds[k] = k === out ? odds[k] / 2 : Math.min(100, odds[k] + ODDS_UP);
  return out;
}
const nightPos = n => ({ i: n.i, total: PLANS[n.minutes].length, extra: !!n.extra });

const ms = sec => Math.max(30, Math.round(sec * 1000 * SCALE));
const rid = (n = 9) => crypto.randomBytes(n).toString('base64').replace(/[+/=]/g, 'x');
const rnd = n => crypto.randomInt(n);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const cleanText = (s, max) => Array.from(String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, max).join('').trim();
const log = (...a) => console.log(new Date().toTimeString().slice(0, 8), ...a);

/* ---------- Estado persistente ---------- */
function freshState() {
  return { hostToken: rid(18), players: [], devices: [], shared: false, nTeams: 4, teams: TEAM_BASE.map(t => ({ ...t, score: 0 })), used: {}, ip: null, night: null, misOn: true, mis: null, rules: allOn(RULES), cards: newCards() };
}
let S = freshState();
try {
  const d = JSON.parse(fs.readFileSync(DATA, 'utf8'));
  if (d && Array.isArray(d.players) && Array.isArray(d.teams)) {
    S.hostToken = String(d.hostToken || S.hostToken);
    S.nTeams = clamp(Number(d.nTeams) || 4, 2, 5);
    S.teams = TEAM_BASE.map((t, i) => ({ ...t, name: (d.teams[i] && d.teams[i].name) || t.name, score: Number(d.teams[i] && d.teams[i].score) || 0 }));
    S.shared = !!d.shared;
    S.devices = (Array.isArray(d.devices) ? d.devices : []).filter(x => x && x.id && x.token).map(x => ({ id: x.id, token: x.token, team: clamp(Number(x.team) || 0, 0, S.nTeams - 1) }));
    S.players = d.players.filter(p => p && p.id && (p.token || S.devices.some(x => x.id === p.dev)))
      .map(p => ({ id: p.id, token: p.token || '', name: String(p.name), emoji: p.emoji, team: clamp(Number(p.team) || 0, 0, S.nTeams - 1), ...(p.dev ? { dev: p.dev } : {}) }));
    S.used = d.used && typeof d.used === 'object' ? d.used : {};
    S.ip = d.ip || null;
    S.misOn = d.misOn !== false;
    S.mis = d.mis && typeof d.mis === 'object' ? d.mis : null;
    if (d.night && PLANS[d.night.minutes]) S.night = { minutes: d.night.minutes, i: Number(d.night.i) || 0, slow: !!d.night.slow, odds: newOdds(d.night.odds), extra: EXTRA_GAMES.includes(d.night.extra) ? d.night.extra : null };
    S.rules = allOn(RULES, d.rules); S.cards = newCards(d.cards);
  }
} catch (e) { if (e.code !== 'ENOENT') log('No pude leer los datos guardados, empiezo de cero:', e.message); }

let saveT = null;
function writeData() {
  clearTimeout(saveT); saveT = null;
  const txt = JSON.stringify(S);
  try { fs.writeFileSync(DATA + '.tmp', txt); fs.renameSync(DATA + '.tmp', DATA); }
  catch (e) { try { fs.writeFileSync(DATA, txt); } catch (e2) { log('No pude guardar:', e2.message); } }
}
const save = () => { if (!saveT) saveT = setTimeout(writeData, 300); };

/* Elige elementos sin repetir durante la noche */
function pick(bank, items, n, keyOf) {
  let used = new Set(S.used[bank] || []);
  let free = items.filter(x => !used.has(keyOf(x)));
  if (free.length < n) { used = new Set(); free = items.slice(); } // se agotó: reinicia ese banco
  const out = shuffle(free).slice(0, n);
  out.forEach(x => used.add(keyOf(x)));
  S.used[bank] = [...used]; save();
  return out;
}
/* Igual, pero mezclando generaciones para que ninguna domine la ronda */
function pickMixed(bank, items, n, keyOf) {
  const quota = { todos: 0.4, mayores: 0.2, medios: 0.2, jovenes: 0.2 };
  let used = new Set(S.used[bank] || []);
  const out = [];
  for (const [gen, q] of Object.entries(quota)) {
    const all = items.filter(x => x.gen === gen);
    const want = Math.min(Math.round(n * q), n - out.length);
    let free = all.filter(x => !used.has(keyOf(x)));
    if (free.length < want) { all.forEach(x => used.delete(keyOf(x))); free = all; }
    out.push(...shuffle(free).slice(0, want));
  }
  out.forEach(x => used.add(keyOf(x)));
  if (out.length < n) {
    const rest = shuffle(items.filter(x => !used.has(keyOf(x)))).slice(0, n - out.length);
    rest.forEach(x => used.add(keyOf(x))); out.push(...rest);
  }
  S.used[bank] = [...used]; save();
  return shuffle(out);
}

/* ---------- Jugadores y conexiones ---------- */
const clients = new Set(); // { res, role:'tv'|'phone', pid }
const byId = id => S.players.find(p => p.id === id);
const byToken = t => (typeof t === 'string' && t ? S.players.find(p => p.token === t) : null);
const online = new Map(); // pid -> conexiones abiertas
/* Un jugador de un celular compartido está conectado si ese celular lo está */
const isOn = id => { const p = byId(id); return (online.get((p && p.dev) || id) || 0) > 0; };

/* ---------- Un celular por equipo ----------
   Los integrantes son jugadores normales (cadenas, turnos y puntos igual que todos),
   solo que sin celular propio: actúan desde el "celular de equipo", uno a la vez. */
const devById = id => S.devices.find(d => d.id === id);
const devByToken = t => (typeof t === 'string' && t ? S.devices.find(d => d.token === t) : null);
const roster = d => S.players.filter(p => p.dev === d.id);
const unitOf = p => p.dev || p.id;
/* Unidades de respuesta: cada celular es una. Pesa tantas personas como tenga, así nadie sale perdiendo. */
function units(team) {
  const solo = S.players.filter(p => !p.dev).map(p => ({ id: p.id, pid: p.id, w: 1, team: p.team }));
  const shared = S.devices.map(d => { const m = roster(d); return m.length ? { id: d.id, pid: m[0].id, w: m.length, team: d.team } : null; }).filter(Boolean);
  const all = solo.concat(shared);
  return team === undefined ? all : all.filter(u => u.team === team);
}
/* A quién del celular le toca sostenerlo en la ronda n */
const holder = (d, n) => { const m = roster(d); return m.length ? m[n % m.length] : null; };
/* Turno actual de un celular compartido. hide = hay algo secreto: primero "Pásale el celular a..." */
function turnFor(d) {
  if (!playing()) return null;
  const t = MODES[game.type].turn(game, d);
  return t && byId(t.pid) ? t : null;
}
const members = team => S.players.filter(p => p.team === team);
const teamIds = () => Array.from({ length: S.nTeams }, (_, i) => i);
const smallestTeam = () => teamIds().sort((a, b) => members(a).length - members(b).length)[0];

function addScore(team, pts) { if (S.teams[team]) { S.teams[team].score = Math.max(0, S.teams[team].score + Math.round(pts)); save(); } }

/* ---------- Reloj de fase (uno solo para todos, pausable) ---------- */
let T = null, paused = false;
function setTimer(sec, fn) {
  clearTimer();
  const dur = ms(sec);
  T = { fn, dur, left: dur, end: Date.now() + dur, h: null };
  if (!paused) arm();
}
function arm() {
  const me = T;
  clearTimeout(me.h);
  me.end = Date.now() + me.left;
  me.h = setTimeout(() => { if (T !== me) return; T = null; safe(me.fn); changed(); }, me.left);
}
function clearTimer() { if (T) clearTimeout(T.h); T = null; }
const timeLeft = () => (T ? (paused ? T.left : Math.max(0, T.end - Date.now())) : 0);
const fracLeft = () => (T && T.dur ? clamp(timeLeft() / T.dur, 0, 1) : 0);
function addTime(sec) {
  if (!T) return;
  T.left = timeLeft() + ms(sec); T.dur = Math.max(T.dur, T.left);
  if (!paused) arm();
}
function setPaused(v) {
  if (v === paused) return;
  if (v) { if (T) { T.left = Math.max(30, T.end - Date.now()); clearTimeout(T.h); } paused = true; clearGrace(); }
  else { paused = false; if (T) arm(); presence(); }
}

/* Gracia para desconectados: no bloquean, pero se les dan unos segundos para volver */
let grace = null;
function clearGrace() { if (grace) clearTimeout(grace.h); grace = null; }
function waitFor(pids, done) {
  if (paused) return;
  if (!pids.length) { clearGrace(); done(); return; }
  if (pids.some(isOn)) { clearGrace(); return; }
  if (grace) return;
  const me = grace = {};
  me.h = setTimeout(() => { if (grace !== me) return; grace = null; safe(done); changed(); }, ms(8));
}

function safe(fn) { try { fn(); } catch (e) { log('ERROR', e.stack || e); } }

/* ---------- Envío SSE ---------- */
function send(c, ev, data) {
  try {
    if (c.res.writableLength > 8e6) { c.res.destroy(); return; }
    c.res.write(`event: ${ev}\ndata: ${JSON.stringify(data)}\n\n`);
  } catch (e) { /* la conexión se limpia en 'close' */ }
}
let pendingSend = false;
function changed() {
  if (pendingSend) return;
  pendingSend = true;
  setImmediate(() => { pendingSend = false; clients.forEach(c => safe(() => send(c, 'state', viewFor(c)))); });
}
const toTV = (ev, data) => clients.forEach(c => { if (c.role === 'tv') send(c, ev, data); });
setInterval(() => clients.forEach(c => send(c, 'ping', Date.now())), 8000).unref();

/* ---------- Dibujo ---------- */
const newCanvas = key => ({ key, strokes: [], points: 0 });
function drawOp(cv, m) {
  if (m.op === 'clear') { cv.strokes = []; cv.points = 0; return 'full'; }
  if (m.op === 'undo') { const s = cv.strokes.pop(); if (s) cv.points -= s.p.length / 2; return 'full'; }
  if (m.op === 'cancel') { // un segundo dedo anuló el trazo en curso: solo se quita si es ese
    const s = cv.strokes[cv.strokes.length - 1];
    if (!s || s.i !== m.i) return null;
    cv.strokes.pop(); cv.points -= s.p.length / 2; return 'full';
  }
  if (m.op !== 'stroke' || !Array.isArray(m.pts)) throw bad('Trazo inválido');
  const { i, c, w } = m;
  if (!Number.isInteger(i) || i < 0 || i > 1e9 || typeof c !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(c) || !Number.isInteger(w) || w < 0 || w > 2) throw bad('Trazo inválido');
  if (m.pts.length < 2 || m.pts.length > 800 || m.pts.length % 2) throw bad('Trazo inválido');
  const pts = m.pts.map((v, k) => { if (typeof v !== 'number' || !isFinite(v)) throw bad('Trazo inválido'); return clamp(Math.round(v), 0, k % 2 ? 750 : 1000); });
  let s = cv.strokes[cv.strokes.length - 1];
  if (!s || s.i !== i) {
    if (cv.strokes.length >= 800) return null;
    s = { i, c, w, e: m.e ? 1 : 0, f: m.f ? 1 : 0, p: [] }; cv.strokes.push(s);
  }
  if (cv.points + pts.length / 2 > 30000 || s.p.length + pts.length > 8000) return null;
  for (const v of pts) s.p.push(v);
  cv.points += pts.length / 2;
  return { i: s.i, c: s.c, w: s.w, e: s.e, f: s.f, p: pts };
}

/* ---------- Texto y aciertos ---------- */
/* Un solo normalizador para respuestas, alias y nombres: ignora mayúsculas, tildes, diéresis (ñ = n),
   puntuación, símbolos y espacios de más. */
const norm = s => String(s).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const squash = s => norm(s).replace(/ /g, '');
/* Formas válidas de una respuesta: sin espacios, con y sin el artículo inicial */
const forms = s => { const n = norm(s); return [...new Set([n.replace(/^(el|la|los|las|un|una) /, ''), n].map(x => x.replace(/ /g, '')).filter(Boolean))]; };
const nameKey = s => squash(s) || String(s).toLowerCase(); // nombres hechos solo de símbolos
function lev(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
function judge(guess, answers, lenient) {
  const mine = forms(guess);
  if (!mine.length) return 'no';
  let close = false;
  for (const ans of answers) {
    for (const a of forms(ans)) {
      for (const g of mine) {
        if (g === a || g === a + 's' || g + 's' === a || g === a + 'es') return 'yes';
        const d = lev(g, a);
        if (lenient && a.length >= 6 && d <= 1) return 'yes';
        if ((a.length >= 4 && d <= 1) || (a.length >= 7 && d <= 2) || (g.length >= 4 && (a.includes(g) || g.includes(a)))) close = true;
      }
    }
  }
  return close ? 'close' : 'no';
}

/* ---------- Motor de juegos ---------- */
let game = null, gameSeq = 0;
const bad = msg => Object.assign(new Error(msg), { user: true });
const need = (c, msg) => { if (!c) throw bad(msg || 'Ya no se puede'); };
const playing = () => !!game && !['intro', 'end', 'podium'].includes(game.phase);
const anyOnline = () => S.players.some(p => isOn(p.id));

function startGame(type, opts, night) {
  need(GAMES[type], 'Juego desconocido');
  need(S.rules[type] !== false, 'Está apagado en Reglas especiales');
  stopGame();
  const o = {
    slow: !!opts.slow,
    typing: !night && !!opts.typing, // Trazo veloz: adivinar escribiendo (por defecto, en voz alta)
    rounds: clamp(Number(opts.rounds) || 1, 1, 3),
    level: ['facil', 'medio', 'mixto'].includes(opts.level) ? opts.level : 'mixto',
    questions: clamp(Number(opts.questions) || 10, 5, 15),
    auto: !!night,
  };
  const g = game = { id: ++gameSeq, type, o, phase: 'intro', night: night ? { n: night.i + (night.extra ? 0 : 1), total: nightPos(night).total, extra: !!night.extra } : null };
  setTimer(night ? 20 : 12, () => begin(g));
  changed();
}
function begin(g) {
  if (game !== g || g.phase !== 'intro') return;
  if (!anyOnline()) return setTimer(10, () => begin(g)); // espera a que haya alguien
  clearTimer();
  g.phase = 'go'; g.start = S.teams.map(t => t.score);
  safe(() => MODES[g.type].start(g));
  if (game === g && g.phase === 'go') endGame(g); // no había con quién jugar
}
function stopGame() { clearTimer(); clearGrace(); paused = false; game = null; toTV('canvas', { key: null, strokes: [] }); }
function endGame(g) {
  clearTimer(); clearGrace(); g.phase = 'end';
  g.gained = S.teams.map((t, i) => t.score - g.start[i]);
  if (g.night && S.night) { nightDone(true); setTimer(18, nightNext); }
  changed();
}
function nightStart() {
  const n = S.night;
  const plan = n && PLANS[n.minutes];
  if (n && n.extra && !S.rules[n.extra]) n.extra = null; // la apagaron en la sala
  if (n && n.extra) return startGame(n.extra, { slow: n.slow }, n);
  if (!plan || n.i >= plan.length) return finale();
  startGame(plan[n.i].game, Object.assign({ slow: n.slow }, plan[n.i]), n);
}
function nightNext() {
  if (!S.night) return;
  nightStart();
  changed();
}
/* Cierra el juego actual de la noche. Las sorpresas no gastan puesto en el programa y no salen dos seguidas,
   ni antes de que haya puntos, ni después del último juego */
function nightDone(draw) {
  const n = S.night;
  if (n.extra) n.extra = null;
  else {
    n.i++;
    if (draw && n.i < PLANS[n.minutes].length && S.teams.some(t => t.score > 0)) n.extra = drawExtra(n.odds, EXTRA_GAMES.filter(k => S.rules[k]));
  }
  save();
}
function skipNightGame() { nightDone(false); nightStart(); }
function podium() {
  stopGame(); S.night = null; save();
  game = { id: ++gameSeq, type: 'noche', phase: 'podium', o: {} };
  changed();
}

/* Equipos que pueden tomar turno de dibujar/actuar (idealmente con alguien que adivine) */
function turnTeams() {
  const conn = t => members(t).filter(p => isOn(p.id)).length;
  let ts = teamIds().filter(t => conn(t) >= 2);
  if (!ts.length) ts = teamIds().filter(t => conn(t) >= 1);
  return ts;
}
function nextPerson(g, team) {
  const list = members(team).filter(p => isOn(p.id));
  if (!list.length) return null;
  g.count = g.count || {};
  list.sort((a, b) => (g.count[a.id] || 0) - (g.count[b.id] || 0));
  const p = list[0];
  g.count[p.id] = (g.count[p.id] || 0) + 1;
  return p;
}
function buildTurns(g) {
  const ts = shuffle(turnTeams());
  g.turns = [];
  for (let r = 0; r < g.o.rounds; r++) g.turns.push(...ts);
  g.n = -1;
}
/* Nadie se califica a sí mismo: juzga un equipo rival (van rotando). null = no hay rival conectado y juzga el anfitrión */
function pickJudge(g) {
  let rivals = teamIds().filter(t => t !== g.team && members(t).some(p => isOn(p.id)));
  if (g.pair && rivals.some(t => !g.pair.includes(t))) rivals = rivals.filter(t => !g.pair.includes(t)); // La venganza: mejor un tercero
  return rivals.length ? rivals[(g.jc = (g.jc || 0) + 1) % rivals.length] : null;
}
const hostJudge = g => g.judge === null || !members(g.judge).some(p => isOn(p.id));
/* El juez NO cambia si su celular se bloquea o se recarga un momento (mientras tanto la TV ofrece los botones);
   solo se escoge otro si no había juez o si ese equipo se quedó sin personas */
function checkJudge(g) { if (g.judge === null || !members(g.judge).length) g.judge = pickJudge(g); if (g.judge !== null) g.saw[g.judge] = true; }
/* Pueden robar los rivales que no juzgan y que nunca han visto la palabra (con 2 equipos no hay robo) */
const thieves = g => teamIds().filter(t => t !== g.team && t !== g.judge && !g.saw[t] && members(t).some(p => isOn(p.id)));
function newJudge(g) { g.judge = pickJudge(g); g.saw = {}; if (g.judge !== null) g.saw[g.judge] = true; g.stolen = null; }
const wordPool = (g, list) => (g.o.level === 'mixto' ? list : list.filter(x => x.d === g.o.level));

/* --- 1. Teléfono roto ---
   Cada persona del equipo arranca una cadena y todas corren a la vez: el primero escoge una frase,
   el segundo la dibuja, cada uno de los siguientes copia SOLO el dibujo anterior y el último escribe
   qué ve. Después se muestra cadena por cadena y los otros equipos deciden si "la tuvo bien". */
const same = (a, b) => { const x = forms(a); return forms(b).some(f => x.includes(f)); };
const lastDrawing = (ch, s) => { for (let i = s - 1; i > 0; i--) { const st = ch.steps[i]; if (st && st.strokes && st.strokes.length) return st.strokes; } return []; };
const TEL_SEC = { write: [60, 120], draw: [90, 180], describe: [60, 120] };
/* Frases de 2 o 3 palabras, fáciles de reconocer en un dibujo. Las cortas (el, una, de, con...) no cuentan */
const FILLER = new Set('el la los las lo un una unos unas de del a al en con sin y e o u su sus se que por para mi tu'.split(' '));
const phraseOk = s => { const n = norm(s).split(' ').filter(w => w && !FILLER.has(w)).length; return n >= 2 && n <= 3; };
const FRASES = C.frases.filter(phraseOk);
const TEL = {
  start(g) {
    g.chains = []; g.alone = [];
    for (const t of teamIds()) {
      const L = shuffle(members(t).filter(p => isOn(p.id))).map(p => p.id);
      if (!L.length) continue;
      if (L.length < 2) { g.alone.push(t); continue; }
      const len = L.length === 2 ? 3 : Math.min(L.length, 6);
      // en parejas la frase la pone el juego: así quien adivina no la conoce
      const sys = L.length === 2 ? pick('frases', FRASES, 2, x => x) : null;
      L.forEach((owner, c) => g.chains.push({ id: 'c' + t + '-' + c, team: t, L, c, len, owner, steps: sys ? [{ kind: 'write', name: 'El juego', emoji: '🎲', text: sys[c], system: true }] : [] }));
    }
    if (!g.chains.length) { g.note = 'Teléfono roto necesita equipos de 2 personas o más.'; return; }
    g.max = Math.max(...g.chains.map(ch => ch.len));
    TEL.step(g, 0);
  },
  /* quién hace el paso s de una cadena */
  player(ch, s) { const n = ch.L.length; return ch.L[n === 2 ? (ch.c + s - 1 + n) % n : (ch.c + s) % n]; },
  step(g, s) {
    g.phase = 'work'; g.s = s;
    g.tasks = {};
    for (const ch of g.chains) {
      if (s >= ch.len || ch.steps.length > s) continue; // cadena terminada o frase puesta por el juego
      const pid = TEL.player(ch, s);
      if (!byId(pid)) continue;
      const kind = s === 0 ? 'write' : s === ch.len - 1 ? 'describe' : 'draw';
      const t = { pid, ch, kind, key: `${g.id}.${s}.${ch.id}`, draft: '', done: false, canvas: null, ideas: null };
      if (kind === 'draw') t.canvas = newCanvas(t.key);
      if (kind === 'write') t.ideas = pick('frases', FRASES, 3, x => x);
      g.tasks[pid] = t;
    }
    const list = Object.values(g.tasks);
    g.kind = list.length && list.every(t => t.kind === list[0].kind) ? list[0].kind : 'mixed';
    // un celular compartido hace varios turnos seguidos: más tiempo, con tope x3 para no alargar la noche
    const turns = Math.min(3, Math.max(1, ...S.devices.map(d => roster(d).filter(p => g.tasks[p.id]).length)));
    const sec = Math.max(1, ...list.map(t => TEL_SEC[t.kind][g.o.slow ? 1 : 0])) * turns;
    setTimer(sec, () => TEL.advance(g));
    TEL.check(g);
  },
  check(g) {
    if (g.phase !== 'work') return;
    waitFor(Object.values(g.tasks).filter(t => !t.done && byId(t.pid)).map(t => t.pid), () => TEL.advance(g));
  },
  close(g) {
    for (const t of Object.values(g.tasks)) {
      const who = byId(t.pid) || {};
      const step = { kind: t.kind, name: who.name || '?', emoji: who.emoji || '❔' };
      if (t.kind === 'draw') step.strokes = t.canvas.strokes;
      else if (t.draft && (t.done || t.kind !== 'write' || phraseOk(t.draft))) step.text = t.draft;
      else if (t.kind === 'write') step.text = t.ideas[0];
      else { step.text = '(se quedó sin palabras)'; step.missing = true; }
      t.ch.steps.push(step);
    }
    // cadenas cuyo jugador fue sacado: mantener la secuencia
    for (const ch of g.chains) {
      if (g.s >= ch.len || ch.steps.length > g.s) continue;
      const empty = { name: '—', emoji: '❔' };
      if (g.s === 0) ch.steps.push({ ...empty, kind: 'write', text: pick('frases', FRASES, 1, x => x)[0] });
      else if (g.s === ch.len - 1) ch.steps.push({ ...empty, kind: 'describe', text: '(sin respuesta)', missing: true });
      else ch.steps.push({ ...empty, kind: 'draw', strokes: [] });
    }
    g.tasks = {};
  },
  reveal(g) {
    g.list = shuffle(g.chains).sort((a, b) => a.team - b.team);
    g.results = [];
    TEL.open(g, 0);
  },
  /* muestra la cadena ci desde el primer dibujo */
  open(g, ci) {
    if (ci >= g.list.length) {
      g.hits = teamIds().map(t => ({ team: t, ok: g.results.filter(r => r.team === t && r.ok).length, of: g.results.filter(r => r.team === t).length })).filter(x => x.of);
      return endGame(g);
    }
    g.phase = 'reveal'; g.ci = ci; g.si = 0;
    TEL.show(g);
  },
  show(g) {
    if (!g.o.auto) return clearTimer(); // en juego suelto se avanza con "Siguiente"
    const ch = g.list[g.ci];
    setTimer(g.si === ch.len - 1 ? 5 : 4, () => TEL.advance(g));
  },
  advance(g) {
    if (g.phase === 'work') {
      clearTimer(); clearGrace(); TEL.close(g);
      if (g.s + 1 < g.max) TEL.step(g, g.s + 1);
      else TEL.reveal(g);
    } else if (g.phase === 'reveal') {
      if (g.si + 1 < g.list[g.ci].len) { g.si++; TEL.show(g); } // el último paso destapa la frase original
      else TEL.vote(g);
    } else if (g.phase === 'vote') TEL.score(g);
    else if (g.phase === 'verdict') TEL.open(g, g.ci + 1);
  },
  skip(g) {
    if (g.phase === 'work') TEL.advance(g);
    else TEL.open(g, g.ci + 1);
  },
  ends(ch) { const guess = ch.steps[ch.len - 1]; return { phrase: ch.steps[0].text, guess: guess.text, missing: !!guess.missing }; },
  vote(g) {
    clearTimer(); clearGrace();
    g.votes = {};
    const e = TEL.ends(g.list[g.ci]);
    if (e.missing) return TEL.verdict(g, false, 'sin');
    if (same(e.guess, e.phrase)) return TEL.verdict(g, true, 'exacto');
    g.phase = 'vote';
    setTimer(g.o.slow ? 25 : 15, () => TEL.score(g));
    TEL.checkVote(g);
  },
  /* votan los otros equipos; si no hay nadie más conectado, votan todos */
  voters(g) {
    const all = units(), others = all.filter(u => u.team !== g.list[g.ci].team);
    return others.some(u => isOn(u.pid)) ? others : all;
  },
  checkVote(g) {
    if (g.phase !== 'vote') return;
    waitFor(TEL.voters(g).filter(u => !(u.id in g.votes)).map(u => u.pid), () => TEL.score(g));
  },
  tally(g) {
    let yes = 0, no = 0;
    for (const u of TEL.voters(g)) if (u.id in g.votes) { if (g.votes[u.id]) yes += u.w; else no += u.w; }
    return { yes, no };
  },
  score(g) { const { yes, no } = TEL.tally(g); TEL.verdict(g, yes >= no, null, yes, no); }, // empate = sí
  verdict(g, ok, auto, yes = 0, no = 0) {
    clearTimer(); clearGrace();
    const ch = g.list[g.ci];
    // 600 puntos por equipo repartidos entre sus cadenas: los equipos grandes no salen ganando
    const pts = ok ? Math.round(600 / g.chains.filter(c => c.team === ch.team).length) : 0;
    if (pts) addScore(ch.team, pts);
    g.phase = 'verdict';
    g.result = { team: ch.team, ok, auto, yes, no, pts };
    g.results.push(g.result);
    setTimer(5, () => TEL.open(g, g.ci + 1));
    changed();
  },
  act(g, p, m) {
    if (m.type === 'vote') {
      need(g.phase === 'vote' && m.ci === g.ci, 'La votación ya cerró');
      need(TEL.voters(g).some(u => u.id === unitOf(p)), 'No puedes votar por tu equipo');
      need(typeof m.yes === 'boolean', 'Voto inválido');
      g.votes[unitOf(p)] = m.yes;
      TEL.checkVote(g);
      return {};
    }
    const t = g.phase === 'work' && g.tasks[p.id];
    need(t && t.key === m.key, 'Ese turno ya terminó');
    if (m.type === 'getCanvas') {
      // dibujo de referencia: solo el anterior; la frase nunca viaja por aquí
      return { mine: t.canvas ? t.canvas.strokes : [], prompt: lastDrawing(t.ch, g.s) };
    }
    if (m.type === 'draft') { if (t.kind !== 'draw' && !t.done) t.draft = cleanText(m.text, 100); return { quiet: true }; }
    if (m.type === 'draw') { need(t.kind === 'draw' && !t.done); drawOp(t.canvas, m); return { quiet: true }; }
    if (m.type === 'submit') {
      need(!t.done, 'Ya enviaste');
      if (t.kind !== 'draw') { const x = cleanText(m.text, 100); need(x, 'Escribe algo primero'); need(t.kind !== 'write' || phraseOk(x), 'La frase debe tener 2 o 3 palabras, por ejemplo: perro bailando salsa'); t.draft = x; }
      t.done = true;
      TEL.check(g);
      return {};
    }
    throw bad('Acción desconocida');
  },
  presence(g) { TEL.check(g); TEL.checkVote(g); },
  turn(g, d) {
    if (g.phase === 'work') {
      const next = roster(d).find(p => g.tasks[p.id] && !g.tasks[p.id].done);
      return next ? { pid: next.id, key: g.tasks[next.id].key, hide: true } : null;
    }
    const h = g.phase === 'vote' && TEL.voters(g).some(u => u.id === d.id) && holder(d, g.ci);
    return h ? { pid: h.id, key: `${g.id}.v${g.ci}` } : null;
  },
  who(g, p) {
    if (g.phase === 'work') return !p || g.tasks[p.id] ? 'todos' : 'mira';
    if (g.phase !== 'vote') return 'mira';
    return !p || TEL.voters(g).some(u => u.id === unitOf(p)) ? 'todos' : 'mira';
  },
  view(g, p) {
    const v = {};
    if (g.phase === 'work') {
      v.step = g.s + 1; v.steps = g.max; v.kind = g.kind;
      v.alone = p ? g.alone.includes(p.team) : g.alone;
      if (!p) v.progress = Object.values(g.tasks).map(t => ({ id: t.pid, done: t.done }));
      else {
        const t = g.tasks[p.id];
        if (t) v.task = { key: t.key, kind: t.kind, done: t.done, draft: t.draft, ideas: t.ideas, text: t.kind === 'draw' && g.s === 1 ? t.ch.steps[0].text : null };
      }
    } else if (g.phase === 'end') v.hits = g.hits;
    else {
      const ch = g.list[g.ci];
      v.ci = g.ci; v.chains = g.list.length; v.team = ch.team; v.len = ch.len;
      if (g.phase === 'reveal') {
        v.si = g.si;
        if (!p) {
          v.shown = ch.steps.slice(1, Math.min(g.si + 2, ch.len));
          if (g.si === ch.len - 1) v.original = ch.steps[0];
        }
      } else {
        Object.assign(v, TEL.ends(ch));
        if (g.phase === 'verdict') v.result = g.result;
        else if (p) v.mine = unitOf(p) in g.votes ? g.votes[unitOf(p)] : null;
        else {
          const vs = TEL.voters(g);
          v.voted = vs.reduce((a, u) => a + (u.id in g.votes ? u.w : 0), 0); v.voters = vs.filter(u => isOn(u.pid)).reduce((a, u) => a + u.w, 0);
        }
      }
    }
    return v;
  },
};

/* --- 2. Trazo veloz --- */
const TRA = {
  start(g) { buildTurns(g); TRA.next(g); },
  pickTime(g) { return (g.o.slow ? 25 : 15); },
  next(g) {
    clearTimer(); clearGrace();
    let p = null;
    while (!p && ++g.n < g.turns.length) p = nextPerson(g, g.turns[g.n]);
    if (!p) return endGame(g);
    g.team = g.turns[g.n]; g.drawer = p.id; g.phase = 'pick';
    g.choices = pick('dibujo', wordPool(g, C.palabras), 3, x => x.w);
    g.word = null; g.canvas = newCanvas(`${g.id}.t${g.n}`); g.feed = []; g.result = null; newJudge(g);
    toTV('canvas', g.canvas);
    // con celular compartido se deja tiempo para pasarlo; al tocar "Ya lo tengo" el reloj arranca de nuevo
    setTimer(TRA.pickTime(g) + (p.dev ? 20 : 0), () => TRA.begin(g, rnd(3)));
  },
  ready(g, p) { if (g.phase === 'pick' && p.id === g.drawer) setTimer(TRA.pickTime(g), () => TRA.begin(g, rnd(3))); },
  begin(g, i) {
    g.word = g.choices[i].w; g.phase = 'draw';
    const back = new Set(g.choices.filter((_, k) => k !== i).map(x => x.w)); // las no elegidas vuelven al banco
    S.used.dibujo = (S.used.dibujo || []).filter(w => !back.has(w)); save();
    setTimer(g.o.slow ? 120 : 75, () => TRA.timeout(g));
  },
  // quien juzga ve la palabra; en voz alta el robo se maneja aparte
  others(g) { return S.players.filter(p => p.team !== g.team && !TRA.judges(g, p.team) && isOn(p.id)); },
  judges(g, team) { return TRA.aloud(g) && team === g.judge; },
  judged(g) { TRA.finish(g, { team: g.team, name: S.teams[g.team].name }, Math.round(100 + 200 * fracLeft())); },
  mates(g) { const d = byId(g.drawer); return members(g.team).filter(p => p.id !== g.drawer && isOn(p.id) && !(d && d.dev && p.dev === d.dev)); },
  // en voz alta (lo normal) el equipo dice la respuesta y un rival aprueba. Con "Adivinar escribiendo"
  // solo pasa cuando quien dibuja tiene el celular compartido con compañeros
  aloud(g) {
    const d = byId(g.drawer);
    if (!d || members(g.team).length < 2) return false; // sin compañeros: adivinan todos escribiendo
    return !g.o.typing || !!(d.dev && members(g.team).some(p => p.id !== d.id && p.dev === d.dev));
  },
  open(g) { return !TRA.aloud(g) && TRA.mates(g).length === 0; },
  turn(g, dv) {
    const mine = roster(dv), h = holder(dv, g.n);
    if (!h) return null;
    if (mine.some(p => p.id === g.drawer)) return g.phase === 'pick' || g.phase === 'draw' ? { pid: g.drawer, key: `${g.id}.t${g.n}.${g.drawer}`, hide: true } : null;
    if (g.phase === 'draw' && TRA.judges(g, dv.team)) return { pid: h.id, key: `${g.id}.t${g.n}.j` };
    if (TRA.aloud(g)) return g.phase === 'steal' && dv.team === g.judge ? { pid: h.id, key: `${g.id}.t${g.n}.j` } : null; // los demás no tocan nada
    const guessing = (g.phase === 'draw' && (dv.team === g.team || TRA.open(g))) || (g.phase === 'steal' && dv.team !== g.team && !TRA.judges(g, dv.team));
    return guessing ? { pid: h.id, key: `${g.id}.t${g.n}.g` } : null;
  },
  stolen(g, t) {
    if (t === null || t === undefined) return TRA.finish(g, null);
    need(thieves(g).includes(t), 'Ese equipo no puede robar');
    TRA.finish(g, { team: t, name: S.teams[t].name }, 100);
  },
  timeout(g) {
    if (TRA.aloud(g) ? g.judge !== null && thieves(g).length : TRA.others(g).length) { g.phase = 'steal'; setTimer(TRA.aloud(g) ? 20 : 15, () => TRA.finish(g, null)); }
    else TRA.finish(g, null);
  },
  finish(g, who, pts) {
    clearTimer();
    g.phase = 'result';
    g.result = who ? { team: who.team, name: who.name, pts, steal: who.team !== g.team } : null;
    if (who) addScore(who.team, pts);
    setTimer(7, () => TRA.next(g));
  },
  advance(g) {
    if (g.phase === 'pick') TRA.begin(g, rnd(3));
    else if (g.phase === 'draw') TRA.timeout(g);
    else if (g.phase === 'steal') TRA.finish(g, null);
    else if (g.phase === 'result') TRA.next(g);
  },
  skip(g) { TRA.next(g); },
  act(g, p, m) {
    if (m.type === 'choose') {
      need(g.phase === 'pick' && p.id === g.drawer && [0, 1, 2].includes(m.i));
      TRA.begin(g, m.i); return {};
    }
    if (m.type === 'getCanvas') { need(p.id === g.drawer); return { mine: g.canvas.strokes }; }
    if (m.type === 'draw') {
      need(g.phase === 'draw' && p.id === g.drawer && m.key === g.canvas.key, 'Se acabó el turno');
      const r = drawOp(g.canvas, m);
      if (r === 'full') toTV('canvas', g.canvas); else if (r) toTV('stroke', { key: g.canvas.key, s: r });
      return { quiet: true };
    }
    if (m.type === 'got') { // los del mismo celular adivinaron en voz alta: lo confirma un equipo rival
      need(g.phase === 'draw' && TRA.judges(g, p.team), 'Juzga el otro equipo');
      need(m.n === g.n, 'Se acabó el turno');
      TRA.judged(g);
      return {};
    }
    if (m.type === 'stole') { // el equipo juez dice quién robó (o nadie)
      need(g.phase === 'steal' && TRA.aloud(g) && p.team === g.judge && m.n === g.n, 'Juzga el otro equipo');
      TRA.stolen(g, m.team); return {};
    }
    if (m.type === 'guess') {
      need(!TRA.aloud(g), 'Se adivina en voz alta');
      const open = TRA.open(g); // equipo sin compañeros: adivinan todos
      need(p.id !== g.drawer && !TRA.judges(g, p.team) && ((g.phase === 'draw' && (p.team === g.team || open)) || (g.phase === 'steal' && p.team !== g.team)), 'Ahora no puedes adivinar');
      const text = cleanText(m.text, 40);
      need(norm(text), 'Escribe algo');
      const r = judge(text, [g.word], false);
      g.feed.push({ name: p.name, emoji: p.emoji, team: p.team, text: r === 'yes' ? '¡Adivinó!' : text, ok: r === 'yes' });
      if (g.feed.length > 8) g.feed.shift();
      if (r === 'yes') TRA.finish(g, p, g.phase === 'draw' ? Math.round(100 + 200 * fracLeft()) : 100);
      return { verdict: r };
    }
    throw bad('Acción desconocida');
  },
  presence(g) {
    if (g.phase === 'pick' && !isOn(g.drawer)) {
      const other = members(g.team).find(p => isOn(p.id));
      if (other) g.drawer = other.id;
    }
    if (g.phase === 'pick' || g.phase === 'draw') checkJudge(g);
  },
  who(g, p) {
    const open = TRA.open(g);
    if (p && g.phase === 'draw' && TRA.judges(g, p.team)) return 'equipo';
    if (p && g.phase === 'steal' && TRA.aloud(g)) return p.team === g.judge || thieves(g).includes(p.team) ? 'equipo' : 'mira';
    if (g.phase === 'draw') return !p ? (open ? 'todos' : 'equipo') : p.id === g.drawer ? 'equipo' : p.team === g.team ? 'equipo' : open ? 'todos' : 'mira';
    if (g.phase === 'steal') return !p || p.team !== g.team ? 'equipo' : 'mira';
    return 'mira';
  },
  view(g, p) {
    if (g.phase === 'end') return {};
    const d = byId(g.drawer) || { name: '?', emoji: '❔' };
    const v = { n: g.n + 1, total: g.turns.length, team: g.team, drawer: { id: g.drawer, name: d.name, emoji: d.emoji }, feed: g.feed, open: TRA.open(g), aloud: TRA.aloud(g) };
    if (g.word && (g.phase === 'draw' || g.phase === 'steal')) v.blanks = g.word.split(' ').map(w => Array.from(w).length);
    if (g.phase === 'result') { v.word = g.word; v.result = g.result; }
    if (v.aloud) {
      v.judge = g.judge; v.hostJudge = hostJudge(g); v.thieves = thieves(g);
      if (p && (g.phase === 'draw' || g.phase === 'steal') && p.team === g.judge) { v.judging = true; v.word = g.word; }
    }
    if (p && p.id === g.drawer) {
      v.isDrawer = true; v.key = g.canvas.key;
      if (g.phase === 'pick') v.choices = g.choices.map(c => c.w);
      else if (!((d.dev || v.aloud) && g.phase === 'steal')) v.word = g.word; // en celular compartido no se muestra al robar
    }
    return v;
  },
};

/* --- 3. Sabelotodo --- */
/* Racha: preguntas seguidas en que acierta la mayoría del equipo que respondió */
const STREAK_X = [1, 1, 1.5, 2, 3];
const streakX = n => STREAK_X[Math.min(n, 4)];
const DOUBLES = 3; // usos de Doble o nada por celular en cada Sabelotodo
const SAB = {
  start(g) { g.qs = pickMixed('trivia', C.trivia, g.o.questions, t => t[0]); g.n = -1; g.streak = teamIds().map(() => 0); g.dbl = {}; SAB.next(g); },
  next(g) {
    clearTimer(); clearGrace();
    if (++g.n >= g.qs.length) return endGame(g);
    const q = g.qs[g.n];
    g.options = shuffle(q.slice(1, 5)); g.right = g.options.indexOf(q[1]); g.q = q[0];
    g.ans = {}; g.phase = 'q'; g.half = {};
    setTimer(g.o.slow ? 35 : 22, () => SAB.result(g));
  },
  check(g) {
    if (g.phase !== 'q') return;
    waitFor(units().filter(u => !g.ans[u.id]).map(u => u.pid), () => SAB.result(g));
  },
  turn(g, d) { const h = (g.phase === 'q' || g.phase === 'r') && holder(d, g.n); return h ? { pid: h.id, key: `${g.id}.q${g.n}` } : null; },
  result(g) {
    clearTimer(); clearGrace();
    g.phase = 'r';
    g.gain = teamIds().map(t => {
      const list = units(t).filter(u => isOn(u.pid) || g.ans[u.id]);
      const people = list.reduce((s, u) => s + u.w, 0);
      if (!people) return 0;
      const sum = list.reduce((s, u) => { const a = g.ans[u.id]; return s + (!a ? 0 : a.i === g.right ? u.w * (50 + 50 * a.f) * (a.dbl ? 2 : 1) : a.dbl ? -50 * u.w : 0); }, 0);
      // la racha cuenta solo a quienes respondieron; fallar o no responder la corta
      const said = list.filter(u => g.ans[u.id]);
      const right = said.reduce((s, u) => s + (g.ans[u.id].i === g.right ? u.w : 0), 0);
      g.streak[t] = right * 2 > said.reduce((s, u) => s + u.w, 0) ? g.streak[t] + 1 : 0;
      // Doble o nada: cada celular que lo usó aporta x2 si acierta y -50 si falla. Primero sale el promedio del
      // equipo con esos dobles y después se aplica la racha, solo si dio positivo. Nadie baja de cero.
      const base = Math.round(sum / people);
      return base > 0 ? Math.round(base * streakX(g.streak[t])) : Math.max(base, -S.teams[t].score);
    });
    g.gain.forEach((v, t) => v && addScore(t, v));
    g.counts = [0, 1, 2, 3].map(i => Object.values(g.ans).filter(a => a.i === i).length);
    setTimer(8, () => SAB.next(g));
  },
  advance(g) { if (g.phase === 'q') SAB.result(g); else if (g.phase === 'r') SAB.next(g); },
  skip(g) { SAB.next(g); },
  act(g, p, m) {
    need(m.type === 'answer', 'Acción desconocida');
    need(g.phase === 'q' && m.n === g.n, 'Se acabó el tiempo');
    need([0, 1, 2, 3].includes(m.i));
    need(!g.ans[unitOf(p)], 'Ya respondiste');
    // el celular compartido recibe unos segundos de ventaja en la rapidez: hay que pasarlo y ponerse de acuerdo
    const f = p.dev && T && T.dur ? clamp((timeLeft() + ms(6)) / T.dur, 0, 1) : fracLeft();
    const u = unitOf(p);
    need(!(g.half[p.team] || []).includes(m.i), 'Esa opción ya no está');
    if (m.dbl) { need(S.rules.doble && (g.dbl[u] || 0) < DOUBLES, 'Ya no te queda Doble o nada'); g.dbl[u] = (g.dbl[u] || 0) + 1; }
    g.ans[u] = { i: m.i, f, dbl: !!m.dbl };
    SAB.check(g);
    return {};
  },
  presence(g) { SAB.check(g); },
  who(g) { return g.phase === 'q' ? 'todos' : 'mira'; },
  view(g, p) {
    if (g.phase === 'end') return {};
    const v = { n: g.n, total: g.qs.length, q: g.q, options: g.options, streak: g.streak, mult: g.streak.map(streakX) };
    if (p) {
      const a = g.ans[unitOf(p)];
      v.mine = a ? a.i : null;
      v.hidden = g.half[p.team]; // 50/50: solo lo ve ese equipo
      if (S.rules.doble) v.dbl = { left: DOUBLES - (g.dbl[unitOf(p)] || 0), on: !!(a && a.dbl) };
    }
    else { v.answered = Object.keys(g.ans).length; v.of = units().filter(u => isOn(u.pid)).length; } // celulares
    if (g.phase === 'r') { v.right = g.right; v.gain = g.gain; v.counts = g.counts; }
    return v;
  },
};

/* --- 4. ¿Quién soy? --- */
const CLUE_PTS = [500, 400, 300, 200, 100];
const QUI = {
  start(g) { g.items = pickMixed('quien', C.quien, 5, q => q.r); g.n = -1; QUI.next(g); },
  next(g) {
    clearTimer(); clearGrace();
    if (++g.n >= g.items.length) return endGame(g);
    g.it = g.items[g.n]; g.solved = {}; g.log = []; g.early = {};
    QUI.clue(g, 0);
  },
  clue(g, k) {
    g.phase = 'clue'; g.k = k; g.used = {};
    setTimer(g.o.slow ? 40 : 22, () => QUI.advance(g));
  },
  open(g) { return teamIds().filter(t => !g.solved[t] && !g.used[t] && members(t).length); },
  turn(g, d) { const h = (g.phase === 'clue' || g.phase === 'r') && holder(d, g.n); return h ? { pid: h.id, key: `${g.id}.c${g.n}` } : null; },
  check(g) {
    if (g.phase !== 'clue') return;
    const open = QUI.open(g);
    waitFor(S.players.filter(p => open.includes(p.team)).map(p => p.id), () => QUI.advance(g));
  },
  reveal(g) { clearTimer(); clearGrace(); g.phase = 'r'; setTimer(9, () => QUI.next(g)); },
  advance(g) {
    if (g.phase === 'clue') {
      clearTimer(); clearGrace();
      const allSolved = teamIds().every(t => g.solved[t] || !members(t).some(p => isOn(p.id)));
      if (g.k >= 4 || allSolved) QUI.reveal(g); else QUI.clue(g, g.k + 1);
    } else if (g.phase === 'r') QUI.next(g);
  },
  skip(g) { QUI.next(g); },
  act(g, p, m) {
    need(m.type === 'guess', 'Acción desconocida');
    need(g.phase === 'clue' && m.n === g.n && m.k === g.k, 'Esa pista ya pasó');
    need(!g.solved[p.team], 'Tu equipo ya adivinó');
    need(!g.used[p.team], 'Tu equipo ya usó su intento en esta pista');
    const text = cleanText(m.text, 40);
    need(norm(text), 'Escribe algo');
    const ok = judge(text, [g.it.r, ...g.it.alias], true) === 'yes';
    g.used[p.team] = { name: p.name, text, ok };
    if (ok) { g.solved[p.team] = { pts: CLUE_PTS[g.k], name: p.name, k: g.k }; addScore(p.team, CLUE_PTS[g.k]); }
    else g.log.push({ team: p.team, name: p.name, text });
    if (g.log.length > 8) g.log.shift();
    QUI.check(g);
    return { verdict: ok ? 'yes' : 'no' };
  },
  presence(g) { QUI.check(g); },
  who(g, p) { return g.phase === 'clue' && !(p && g.solved[p.team]) ? 'equipo' : 'mira'; },
  view(g, p) {
    if (g.phase === 'end') return {};
    const v = { n: g.n, total: g.items.length, k: g.k, cat: g.it.cat, clues: g.it.pistas.slice(0, g.k + 1), pts: CLUE_PTS[g.k], solved: g.solved };
    if (!p) { v.used = Object.keys(g.used).map(Number); v.log = g.log; }
    else v.myUsed = g.used[p.team] || null;
    if (p && g.phase === 'clue' && g.early[p.team] === g.k) v.early = g.it.pistas[g.k + 1]; // comodín: solo ese equipo
    if (g.phase === 'r') v.answer = g.it.r;
    return v;
  },
};

/* --- 5. Mímica --- */
const ESCENAS = require('./titeres');
const puppets = (g, t) => (g.type === 'director' ? members(t).filter(p => isOn(p.id)).length - 1 : 1); // compañeros para mover
const hitPts = g => (g.type === 'director' ? 150 : 100);
const MIM = {
  start(g) {
    buildTurns(g);
    g.turns = g.turns.filter(t => puppets(g, t) !== 0);
    const out = teamIds().filter(t => puppets(g, t) === 0); // conectado, pero sin compañeros
    if (out.length) g.note = 'El titiritero necesita equipos de 2 personas o más. No jugaron: ' + out.map(t => S.teams[t].name).join(', ') + '.';
    MIM.next(g);
  },
  next(g) {
    clearTimer(); clearGrace();
    let p = null;
    while (!p && ++g.n < g.turns.length) p = puppets(g, g.turns[g.n]) > 0 ? nextPerson(g, g.turns[g.n]) : null;
    if (!p) return endGame(g);
    g.team = g.turns[g.n]; g.actor = p.id; g.phase = 'ready'; g.hits = []; g.passed = []; g.word = null; g.last = null; newJudge(g);
    setTimer(MIM.readyTime(g) + (p.dev ? 20 : 0), () => MIM.begin(g));
  },
  readyTime(g) { return g.o.slow ? 40 : 25; },
  ready(g, p) { if (g.phase === 'ready' && p.id === g.actor) setTimer(MIM.readyTime(g), () => MIM.begin(g)); },
  turn(g, d) {
    const mine = (g.phase === 'ready' || g.phase === 'act') && roster(d).some(p => p.id === g.actor);
    if (mine) return { pid: g.actor, key: `${g.id}.m${g.n}.${g.actor}`, hide: true };
    const h = (g.phase === 'act' || g.phase === 'steal') && d.team === g.judge && holder(d, g.n);
    return h ? { pid: h.id, key: `${g.id}.m${g.n}.j` } : null;
  },
  draw(g) {
    if (g.type === 'director') { // escenas que alcancen para la gente que hay; una sí y una no, de las que usan más títeres
      g.wn = (g.wn || 0) + 1;
      const max = Math.max(1, puppets(g, g.team)), fit = ESCENAS.filter(x => x.roles.length <= max);
      const big = fit.filter(x => x.roles.length >= Math.min(max, 3));
      const seen = new Set(S.used.titeres || []);
      g.scene = pick('titeres', g.wn % 2 && big.some(x => !seen.has(x.w)) ? big : fit, 1, x => x.w)[0];
      g.word = g.scene.w;
      return;
    }
    const pool = wordPool(g, C.palabras).concat(C.acciones);
    const uniq = [...new Map(pool.map(x => [x.w, x])).values()];
    // mitad acciones, mitad palabras
    const acts = uniq.filter(x => C.acciones.some(a => a.w === x.w));
    g.wn = (g.wn || 0) + 1;
    g.word = pick('mimica', g.wn % 2 ? acts : uniq, 1, x => x.w)[0].w;
  },
  begin(g) { g.phase = 'act'; MIM.draw(g); setTimer((g.o.slow ? 90 : 60) + (g.type === 'director' ? 60 : 0), () => MIM.timeout(g)); },
  timeout(g) { // se acabó el tiempo: la palabra que quedó se puede robar
    clearTimer();
    if (g.judge !== null && thieves(g).length) { g.phase = 'steal'; setTimer(20, () => MIM.result(g)); } else MIM.result(g);
  },
  stolen(g, t) {
    if (t !== null && t !== undefined) {
      need(thieves(g).includes(t), 'Ese equipo no puede robar');
      g.stolen = { team: t, w: g.word }; addScore(t, 100);
    }
    MIM.result(g);
  },
  result(g) { clearTimer(); g.phase = 'result'; setTimer(8, () => MIM.next(g)); },
  advance(g) { if (g.phase === 'ready') MIM.begin(g); else if (g.phase === 'act') MIM.timeout(g); else if (g.phase === 'steal') MIM.result(g); else if (g.phase === 'result') MIM.next(g); },
  skip(g) { MIM.next(g); },
  act(g, p, m) {
    if (m.type === 'begin') { need(p.id === g.actor, 'No es tu turno'); need(g.phase === 'ready'); MIM.begin(g); return {}; }
    if (m.type === 'stole') {
      need(g.phase === 'steal' && p.team === g.judge && m.wn === g.wn, 'Juzga el otro equipo');
      MIM.stolen(g, m.team); return {};
    }
    need(m.type === 'got' || m.type === 'pass', 'Acción desconocida');
    need(p.team === g.judge && p.team !== g.team, 'Juzga el otro equipo');
    need(g.phase === 'act' && m.wn === g.wn, 'Esa palabra ya pasó');
    MIM.judged(g, m.type === 'got');
    return {};
  },
  judged(g, yes) {
    if (yes) { g.hits.push(g.word); addScore(g.team, hitPts(g)); } else g.passed.push(g.word);
    g.last = { w: g.word, ok: yes };
    MIM.draw(g);
  },
  presence(g) {
    if (g.phase === 'ready' && !isOn(g.actor)) {
      const other = members(g.team).find(p => isOn(p.id));
      if (other) g.actor = other.id;
    }
    if (g.phase === 'ready' || g.phase === 'act') checkJudge(g);
  },
  who(g, p) {
    if (g.phase === 'steal') return !p || p.team === g.judge || thieves(g).includes(p.team) ? 'equipo' : 'mira';
    return g.phase === 'act' && (!p || p.team === g.team || p.team === g.judge) ? 'equipo' : 'mira';
  },
  view(g, p) {
    if (g.phase === 'end') return {};
    const a = byId(g.actor) || { name: '?', emoji: '❔' };
    const v = { n: g.n + 1, total: g.turns.length, team: g.team, actor: { id: g.actor, name: a.name, emoji: a.emoji }, hits: g.hits.length, judge: g.judge, hostJudge: hostJudge(g), thieves: thieves(g) };
    if (p && p.id === g.actor) { v.isActor = true; if (g.phase === 'act') { v.word = g.word; v.wn = g.wn; if (g.type === 'director') v.roles = g.scene.roles; } }
    if (g.type === 'director' && g.phase === 'act') v.puppets = g.scene.roles.length; // cuántos, nunca quiénes son
    if (p && (g.phase === 'act' || g.phase === 'steal') && p.team === g.judge) { v.judging = true; v.word = g.word; v.wn = g.wn; }
    if (!p) { v.wn = g.wn; v.last = g.phase === 'act' ? g.last : null; }
    if (g.phase === 'result') { v.got = g.hits; v.passed = g.passed; v.stolen = g.stolen; }
    return v;
  },
};

/* --- 6. Cuatro imágenes, una palabra ---
   Todos los equipos escriben a la vez, sin límite de intentos. El orden de llegada da los puntos. */
const CUATRO = require('./cuatro');
const CUA_PTS = [200, 120, 80, 50];
const CUA = {
  start(g) { g.items = pick('cuatro', wordPool(g, CUATRO), 6, x => x.r); g.n = -1; CUA.next(g); },
  next(g) {
    clearTimer(); clearGrace();
    if (++g.n >= g.items.length) return endGame(g);
    g.it = g.items[g.n]; g.solved = {}; g.tries = {}; g.sent = {}; g.hint = false; g.phase = 'fotos';
    setTimer(g.o.slow ? 60 : 40, () => CUA.reveal(g));
    CUA.hint(g, g.n);
  },
  /* a mitad del tiempo sale la primera letra (respeta la pausa y el +20 s) */
  hint(g, n) {
    if (game !== g || g.phase !== 'fotos' || g.n !== n) return;
    if (!paused && fracLeft() <= 0.5) { g.hint = true; return changed(); }
    setTimeout(() => safe(() => CUA.hint(g, n)), paused || !T ? 300 : Math.max(20, timeLeft() - T.dur / 2));
  },
  check(g) {
    if (g.phase !== 'fotos') return;
    waitFor(S.players.filter(p => !g.solved[p.team]).map(p => p.id), () => CUA.reveal(g));
  },
  turn(g, d) { const h = holder(d, g.n); return h ? { pid: h.id, key: `${g.id}.f${g.n}` } : null; },
  reveal(g) { clearTimer(); clearGrace(); g.phase = 'r'; setTimer(8, () => CUA.next(g)); },
  advance(g) { if (g.phase === 'fotos') CUA.reveal(g); else if (g.phase === 'r') CUA.next(g); },
  skip(g) { CUA.next(g); },
  act(g, p, m) {
    need(m.type === 'guess', 'Acción desconocida');
    need(g.phase === 'fotos' && m.n === g.n, 'Esa palabra ya pasó');
    need(!g.solved[p.team], 'Tu equipo ya adivinó');
    const text = cleanText(m.text, 40), u = unitOf(p), now = Date.now();
    need(norm(text), 'Escribe algo');
    need(now - (g.sent[u] || 0) >= ms(1), 'Espera un segundito y vuelve a enviar');
    g.sent[u] = now;
    const r = judge(text, [g.it.r, ...g.it.alias], true);
    if (r === 'yes') {
      const pts = CUA_PTS[Math.min(Object.keys(g.solved).length, CUA_PTS.length - 1)];
      g.solved[p.team] = { pts, name: p.name }; addScore(p.team, pts);
      CUA.check(g);
    } else g.tries[p.team] = (g.tries[p.team] || 0) + 1;
    return { verdict: r };
  },
  presence(g) { CUA.check(g); },
  who(g, p) { return g.phase === 'fotos' && !(p && g.solved[p.team]) ? 'todos' : 'mira'; },
  view(g, p) {
    if (g.phase === 'end') return {};
    const v = { n: g.n, total: g.items.length, e: g.it.e, blanks: g.it.r.split(' ').map(w => Array.from(w).length), solved: g.solved };
    if (g.hint) v.first = Array.from(g.it.r)[0];
    if (!p) v.tries = g.tries; // solo cuántos: lo que escriben los demás daría pistas
    if (g.phase === 'r') v.word = g.it.r;
    return v;
  },
};

/* --- 7. El titiritero (id 'director') ---
   Es Mímica con otra regla: quien lee la escena no actúa ni habla, mueve a sus compañeros como títeres.
   Turnos, juez, robo y pantallas son los de MIM; aquí solo cambian las escenas (titeres.js). */
const MODES = { telefono: TEL, trazo: TRA, sabe: SAB, quien: QUI, mimica: MIM, cuatro: CUA, director: MIM };

/* --- Misión secreta: corre toda la noche. S.mis = null (no hay) o { pid: { t: texto, c: cumplida, done: ya revisada } }.
   Cada misión se asigna la primera vez que su dueño la abre (así los que llegan tarde también tienen).
   El texto solo viaja en la respuesta a su dueño, nunca en el estado de las pantallas, hasta la revisión. --- */
function secretAct(d, p, m) {
  need(S.mis, 'No hay misiones repartidas');
  const who = d ? roster(d).find(x => x.id === m.pid) : p; // celular compartido: solo su gente, sin importar el turno
  need(who, 'No está en este celular');
  if (!S.mis[who.id]) {
    const taken = new Set(Object.values(S.mis).map(x => x.t));
    const free = X.misiones.filter(x => !taken.has(x));
    S.mis[who.id] = { t: pick('misiones', free.length ? free : X.misiones, 1, x => x)[0], c: false };
    save();
  }
  const e = S.mis[who.id];
  if (typeof m.claim === 'boolean') { need(!(game && game.type === 'mision'), 'Ya empezó la revisión'); e.c = m.claim; save(); }
  return { text: e.t, claimed: !!e.c };
}
const claims = () => S.players.filter(p => S.mis && S.mis[p.id] && S.mis[p.id].c && !S.mis[p.id].done);
function review(final) {
  stopGame();
  const list = shuffle(claims()).map(p => ({ pid: p.id, name: p.name, emoji: p.emoji, team: p.team, text: S.mis[p.id].t }));
  const g = game = { id: ++gameSeq, type: 'mision', phase: 'go', o: {}, final, list };
  MIS.open(g, 0);
}
/* Fin de la noche: primero la revisión (si alguien marcó algo) y después el podio */
function finale() {
  if (S.night) { S.night.i = PLANS[S.night.minutes].length; save(); } // tras un reinicio, "Ver gran final" vuelve aquí
  if (claims().length) return review(true);
  S.mis = null;
  podium();
}
GAMES.mision = { title: 'Misiones secretas', icon: '🤫', how: [] };
const MIS = MODES.mision = {
  open(g, ci) {
    clearTimer(); clearGrace();
    if (ci >= g.list.length) {
      S.mis = null; save();
      if (g.final) podium(); else stopGame();
      return changed();
    }
    g.ci = ci; g.phase = 'vote'; g.votes = {}; g.result = null;
    setTimer(15, () => MIS.score(g));
    changed();
  },
  /* votan los otros equipos; si no hay nadie más conectado, todos menos quien la reclama */
  voters(g) {
    const it = g.list[g.ci], own = byId(it.pid);
    const all = units().filter(u => !own || u.id !== unitOf(own)), others = all.filter(u => u.team !== it.team);
    return others.some(u => isOn(u.pid)) ? others : all;
  },
  check(g) {
    if (g.phase !== 'vote') return;
    waitFor(MIS.voters(g).filter(u => !(u.id in g.votes)).map(u => u.pid), () => MIS.score(g));
  },
  done(g) { const e = S.mis && S.mis[g.list[g.ci].pid]; if (e) { e.done = true; save(); } },
  score(g) {
    clearTimer(); clearGrace();
    let yes = 0, no = 0;
    for (const u of MIS.voters(g)) if (u.id in g.votes) { if (g.votes[u.id]) yes += u.w; else no += u.w; }
    const ok = yes >= no; // empate = sí
    if (ok) addScore(g.list[g.ci].team, 150);
    MIS.done(g);
    g.phase = 'verdict'; g.result = { ok, yes, no, pts: ok ? 150 : 0 };
    setTimer(5, () => MIS.open(g, g.ci + 1));
    changed();
  },
  advance(g) { if (g.phase === 'vote') MIS.score(g); else MIS.open(g, g.ci + 1); },
  skip(g) { MIS.done(g); MIS.open(g, g.ci + 1); },
  act(g, p, m) {
    need(m.type === 'vote', 'Acción desconocida');
    need(g.phase === 'vote' && m.ci === g.ci, 'La votación ya cerró');
    need(MIS.voters(g).some(u => u.id === unitOf(p)), 'No puedes votar por tu equipo');
    need(typeof m.yes === 'boolean', 'Voto inválido');
    g.votes[unitOf(p)] = m.yes;
    MIS.check(g);
    return {};
  },
  presence(g) { MIS.check(g); },
  turn(g, d) {
    const h = g.phase === 'vote' && MIS.voters(g).some(u => u.id === d.id) && holder(d, g.ci);
    return h ? { pid: h.id, key: `${g.id}.v${g.ci}` } : null;
  },
  who(g, p) { return g.phase === 'vote' && (!p || MIS.voters(g).some(u => u.id === unitOf(p))) ? 'todos' : 'mira'; },
  view(g, p) {
    const it = g.list[g.ci];
    const v = { ci: g.ci, total: g.list.length, team: it.team, name: it.name, emoji: it.emoji, text: it.text };
    if (g.phase === 'verdict') v.result = g.result;
    else if (p) v.mine = unitOf(p) in g.votes ? g.votes[unitOf(p)] : null;
    else {
      const vs = MIS.voters(g);
      v.voted = vs.reduce((a, u) => a + (u.id in g.votes ? u.w : 0), 0); v.voters = vs.filter(u => isOn(u.pid)).reduce((a, u) => a + u.w, 0);
    }
    return v;
  },
};

function presence() { if (playing() && !paused) safe(() => MODES[game.type].presence(game)); }

/* --- 6. Robar puntos y La venganza: retos en voz alta ---
   ready (leen el reto) > act (lo hacen) > call (se acabó el tiempo y el juez decide) > choose (a quién roban) > result */
const manyOnly = /compañero|turn|por persona|entre todos|todos juntos|equipo|familia|una ola/i; // retos que no puede hacer una sola persona
const DUE = {
  start(g) {
    const on = shuffle(teamIds().filter(t => members(t).some(p => isOn(p.id))));
    g.n = -1;
    if (g.type === 'robar') {
      if (!teamIds().some(t => S.teams[t].score > 0)) { g.note = 'Todavía no hay puntos para robar.'; return; }
      g.turns = on;
    } else {
      const order = on.sort((a, b) => S.teams[a].score - S.teams[b].score); // empates: al azar
      if (order.length < 2) { g.note = 'La venganza necesita dos equipos conectados.'; return; }
      const last = order[0], first = order[order.length - 1];
      if (!S.teams[first].score) { g.note = 'Todavía no hay puntos para jugar La venganza.'; return; }
      g.pair = [last, first]; g.turns = [last, first, last, first]; g.oks = [];
    }
    DUE.next(g);
  },
  victims(g) { return teamIds().filter(t => t !== g.team && S.teams[t].score > 0).sort((a, b) => S.teams[b].score - S.teams[a].score); },
  next(g) {
    clearTimer(); clearGrace();
    if (g.done) return endGame(g);
    while (++g.n < g.turns.length) {
      g.team = g.turns[g.n];
      if (g.pair || (members(g.team).some(p => isOn(p.id)) && DUE.victims(g).length)) break;
    }
    if (g.n >= g.turns.length) return endGame(g);
    const many = members(g.team).filter(p => isOn(p.id)).length > 1, was = g.judge;
    g.phase = 'ready'; g.result = null;
    g.reto = pick('retos', EXTRAS.retos.filter(x => many || !manyOnly.test(x.t)), 1, x => x.t)[0];
    newJudge(g);
    if (g.pair && Number.isInteger(was) && !g.pair.includes(was) && members(was).some(p => isOn(p.id))) g.judge = was; // el mismo juez para los dos
    setTimer(g.o.slow ? 30 : 18, () => DUE.begin(g));
  },
  secs(g) { return Math.round(g.reto.s * (g.o.slow ? 1.5 : 1)); },
  begin(g) { g.phase = 'act'; setTimer(DUE.secs(g), () => DUE.call(g)); },
  call(g) { g.phase = 'call'; setTimer(15, () => DUE.verdict(g, false)); }, // si nadie decide, no cuenta
  verdict(g, yes) {
    clearTimer();
    g.result = { team: g.team, ok: yes };
    if (g.pair) {
      g.oks.push(yes);
      if (g.oks.length % 2 === 0) {
        const [last, first] = g.oks.slice(-2);
        if (last === first) { g.result.tie = true; g.done = g.oks.length === 4; }
        else { g.done = true; g.result.won = g.pair[last ? 0 : 1]; if (last) Object.assign(g.result, takePoints(g.pair[1], g.pair[0], 500)); }
      }
    } else if (yes) {
      const v = DUE.victims(g);
      if (v.length > 1) { g.phase = 'choose'; return setTimer(15, () => DUE.rob(g, DUE.victims(g)[0])); }
      if (v.length) return DUE.rob(g, v[0]);
    }
    DUE.result(g);
  },
  rob(g, t) { if (t !== undefined) Object.assign(g.result, takePoints(t, g.team, 250)); DUE.result(g); },
  result(g) { clearTimer(); g.phase = 'result'; g.result.done = !!g.done; setTimer(g.done ? 10 : 7, () => DUE.next(g)); },
  advance(g) {
    if (g.phase === 'ready') DUE.begin(g);
    else if (g.phase === 'act') DUE.call(g);
    else if (g.phase === 'call') DUE.verdict(g, false);
    else if (g.phase === 'choose') DUE.rob(g, DUE.victims(g)[0]);
    else if (g.phase === 'result') DUE.next(g);
  },
  skip(g) { if (g.pair) g.done = true; DUE.next(g); }, // en La venganza saltar la termina sin cambios
  act(g, p, m) {
    need(m.n === g.n, 'Ese turno ya pasó');
    if (m.type === 'begin') { need(g.phase === 'ready' && p.team === g.team, 'No es tu turno'); DUE.begin(g); return {}; }
    if (m.type === 'fallo') {
      need(DUE.judging(g) && p.team === g.judge && p.team !== g.team, 'Juzga el otro equipo');
      need(typeof m.ok === 'boolean', 'Voto inválido');
      DUE.verdict(g, m.ok); return {};
    }
    need(m.type === 'rob', 'Acción desconocida');
    need(g.phase === 'choose' && p.team === g.team, 'No es tu turno');
    need(DUE.victims(g).includes(m.team), 'A ese equipo no se le puede robar');
    DUE.rob(g, m.team); return {};
  },
  judging(g) { return g.phase === 'act' || g.phase === 'call'; },
  presence(g) { if (g.phase === 'ready' || DUE.judging(g)) checkJudge(g); },
  turn(g, d) {
    const h = ((g.phase === 'ready' || g.phase === 'choose') && d.team === g.team) || (DUE.judging(g) && d.team === g.judge) ? holder(d, g.n) : null;
    return h ? { pid: h.id, key: `${g.id}.d${g.n}` } : null;
  },
  who(g, p) {
    if (g.phase === 'result') return 'mira';
    return !p || (p.team === g.team && g.phase !== 'call') || (p.team === g.judge && DUE.judging(g)) ? 'equipo' : 'mira';
  },
  view(g, p) {
    if (g.phase === 'end') return {};
    const v = { n: g.n, total: g.pair ? 2 : g.turns.length, team: g.team, reto: g.reto.t, s: DUE.secs(g), judge: g.judge, hostJudge: hostJudge(g), result: g.result };
    if (g.phase !== 'choose' && g.phase !== 'result') v.thieves = []; // muestra quién aprueba
    if (g.phase === 'choose') v.victims = DUE.victims(g);
    if (g.pair) { v.pair = g.pair; v.oks = g.oks; v.stake = Math.min(500, S.teams[g.pair[1]].score); }
    if (p) { v.judging = DUE.judging(g) && p.team === g.judge; v.shield = S.rules.comodines && S.cards[p.team].escudo; }
    return v;
  },
};
Object.assign(MODES, { robar: DUE, venganza: DUE });
/* Pasa puntos de un equipo a otro: nunca más de los que tiene, y el escudo salva la mitad una vez
   (todos tienen escudo: si lo impidiera entero, el robo de la noche casi nunca movería puntos) */
function takePoints(from, to, max) {
  let blocked = false;
  if (S.rules.comodines && S.cards[from].escudo) {
    S.cards[from].escudo = false; save();
    toTV('aviso', { text: `🛡️ El escudo de ${S.teams[from].name} salvó la mitad` });
    max /= 2; blocked = true;
  }
  const amt = Math.min(max, S.teams[from].score);
  addScore(from, -amt); addScore(to, amt);
  return { from, amt, blocked };
}

/* ---------- Comodines ---------- */
/* Los que el equipo de p puede usar en este momento (el escudo actúa solo) */
function cardsFor(g, p) {
  if (!S.rules.comodines) return [];
  let out = [];
  if (g.type === 'sabe' && g.phase === 'q' && !g.ans[unitOf(p)]) out = ['cincuenta', 'tiempo'];
  else if (p.team === g.team && ((g.type === 'trazo' && g.phase === 'draw') || (MODES[g.type] === MIM && g.phase === 'act'))) out = ['tiempo'];
  else if (g.type === 'quien' && g.phase === 'clue' && g.k < 4 && !g.solved[p.team] && !g.used[p.team]) out = ['pista'];
  return out.filter(k => S.cards[p.team][k]);
}
function useCard(g, p, k) {
  need(cardsFor(g, p).includes(k), 'Ese comodín ya no se puede usar');
  if (k === 'cincuenta') g.half[p.team] = shuffle([0, 1, 2, 3].filter(i => i !== g.right)).slice(0, 2);
  if (k === 'pista') g.early[p.team] = g.k;
  if (k === 'tiempo') { const dur = T ? T.dur : 0; addTime(20); if (T) T.dur = Math.max(T.left, dur + ms(20)); } // sin regalar puntos de rapidez
  S.cards[p.team][k] = false; save();
  toTV('aviso', { text: `${S.teams[p.team].name} usaron ${CARDS[k]}` });
}

/* ---------- Vistas ---------- */
function lanIPs() {
  const out = [];
  let nets = {};
  try { nets = os.networkInterfaces(); } catch (e) { return out; }
  for (const [name, list] of Object.entries(nets)) {
    for (const n of list || []) {
      if ((n.family !== 'IPv4' && n.family !== 4) || n.internal || n.address.startsWith('169.254.')) continue;
      const virtual = /virtual|vmware|vbox|vethernet|hyper-v|wsl|docker|tailscale|zerotier|hamachi|vpn|^tap|^tun|bluetooth|^br-|^veth|loopback/i.test(name) || n.address.startsWith('192.168.56.');
      let score = n.address.startsWith('192.168.') ? 30 : n.address.startsWith('10.') ? 20 : /^172\.(1[6-9]|2\d|3[01])\./.test(n.address) ? 15 : 5;
      if (virtual) score -= 100;
      out.push({ ip: n.address, name, virtual, score });
    }
  }
  return out.sort((a, b) => b.score - a.score);
}
const teamsView = () => teamIds().map(i => ({ i, name: S.teams[i].name, color: S.teams[i].color, icon: S.teams[i].icon, score: S.teams[i].score }));
function gameView(p) {
  if (!game) return null;
  const base = { id: game.id, type: game.type, phase: game.phase, night: game.night || null };
  if (game.type === 'noche') return { ...base, title: 'Gran final' };
  const meta = GAMES[game.type];
  Object.assign(base, { title: meta.title, icon: meta.icon, gained: game.gained, note: game.note });
  if (game.phase === 'intro') return { ...base, how: meta.how, who: 'mira', secret: !!(S.mis && game.night && game.night.n === 1) };
  const M = MODES[game.type];
  if (game.phase === 'end') return { ...base, who: 'mira', ...M.view(game, p) };
  if (p) base.cards = cardsFor(game, p);
  return { ...base, who: M.who(game, p), ...M.view(game, p) };
}
/* Vista del celular compartido: la del integrante al que le toca (sin secretos hasta que confirme) */
function deviceView(d) {
  if (!game) return null;
  const mine = roster(d), t = turnFor(d);
  const meta = GAMES[game.type];
  const bare = extra => ({ id: game.id, type: game.type, phase: game.phase, night: game.night || null, title: meta && meta.title, icon: meta && meta.icon, who: 'mira', ...extra });
  if (t) {
    const p = byId(t.pid);
    const turn = { pid: p.id, name: p.name, emoji: p.emoji, key: t.key };
    if (t.hide && d.ack !== t.key) return bare({ who: MODES[game.type].who(game, p), turn, handoff: true });
    return { ...gameView(p), turn };
  }
  if (!playing()) return mine.length ? gameView(mine[0]) : bare({ gained: game.gained, how: meta && meta.how });
  // sin turno: alguien del celular que no tenga nada secreto en pantalla
  const rep = mine.find(p => !(game.type === 'trazo' && p.id === game.drawer) && !(['mimica', 'director'].includes(game.type) && p.id === game.actor)) || mine[0];
  return rep ? gameView(rep) : bare({ empty: true });
}
/* Cambia con cada actualización: las páginas que quedaron abiertas con la versión anterior se recargan solas */
/* Se leen una sola vez: así se pueden copiar archivos nuevos sin dañar la partida abierta */
const PAGES = Object.fromEntries(['tv.html', 'movil.html', 'comun.js', 'comun.css', 'qr.js'].map(f => [f, fs.readFileSync(path.join(__dirname, f))]));
const VERSION = crypto.createHash('sha1').update(Object.values(PAGES).join()).digest('hex').slice(0, 10);
function viewFor(c) {
  const base = {
    v: VERSION,
    now: Date.now(), teams: teamsView(), paused,
    timer: T ? { end: paused ? null : T.end, left: Math.round(timeLeft()), dur: T.dur } : null,
    night: S.night ? { minutes: S.night.minutes, ...nightPos(S.night) } : null,
    mis: !!S.mis, misOn: S.misOn, // solo si hay misiones, nunca cuáles ni quién marcó
  };
  const players = S.players.map(p => ({ id: p.id, name: p.name, emoji: p.emoji, team: p.team, on: isOn(p.id), dev: p.dev }));
  if (c.role === 'tv') {
    const ips = lanIPs();
    const ip = (ips.find(x => x.ip === S.ip) || ips[0] || {}).ip || 'localhost';
    return { ...base, players, ips, ip, url: `http://${ip}:${PORT}/j`, game: gameView(null), rules: S.rules, cards: S.cards, shared: S.shared, devices: S.devices.map(d => ({ id: d.id, team: d.team, on: (online.get(d.id) || 0) > 0 })) };
  }
  const d = devById(c.pid);
  if (d) {
    const me = { id: d.id, shared: true, team: d.team, name: 'Celular de ' + S.teams[d.team].name, emoji: '📱' };
    return { ...base, players, me, roster: roster(d).map(p => ({ id: p.id, name: p.name, emoji: p.emoji })), game: deviceView(d) };
  }
  const p = byId(c.pid);
  if (!p) return { gone: true };
  return { ...base, players, me: { id: p.id, name: p.name, emoji: p.emoji, team: p.team }, game: gameView(p) };
}

/* ---------- Acciones ---------- */
const pickEmoji = e => (EMOJIS.includes(e) ? e : EMOJIS[rnd(EMOJIS.length)]);
function uniqueName(name) {
  let n = name, k = 2;
  while (S.players.some(p => nameKey(p.name) === nameKey(n))) n = `${name} ${k++}`;
  return n;
}
function addMember(d, rawName, emoji) {
  const name = cleanText(rawName, 16);
  need(name, 'Escribe el nombre');
  need(S.players.length < MAX_PLAYERS, 'La sala está llena');
  S.players.push({ id: 'p' + rid(6), token: '', name: uniqueName(name), emoji: pickEmoji(emoji), team: d.team, dev: d.id });
}
function joinShared(m) {
  const names = (Array.isArray(m.names) ? m.names : []).slice(0, MAX_PLAYERS).map(x => ({ name: cleanText(x && x.name, 16), emoji: x && x.emoji })).filter(x => x.name);
  need(names.length, 'Agrega al menos un nombre');
  let team = m.team;
  if (!Number.isInteger(team) || team < 0 || team >= S.nTeams) team = smallestTeam();
  // el celular del equipo se cambió o borró sus datos: recupera la lista que estaba desconectada
  let d = S.devices.find(x => x.team === team && !(online.get(x.id) > 0) && roster(x).some(p => names.some(n => nameKey(n.name) === nameKey(p.name))));
  const back = !!d;
  const fresh = names.filter(n => !d || !roster(d).some(p => nameKey(p.name) === nameKey(n.name)));
  need(S.players.length + fresh.length <= MAX_PLAYERS, 'La sala está llena');
  if (d) d.token = rid(18);
  else { d = { id: 'd' + rid(6), token: rid(18), team }; S.devices.push(d); }
  fresh.forEach(n => addMember(d, n.name, n.emoji));
  save(); changed(); presence();
  return { token: d.token, back };
}
function join(m) {
  if (m.shared) return joinShared(m);
  const name = cleanText(m.name, 16);
  need(name, 'Escribe tu nombre');
  const emoji = EMOJIS.includes(m.emoji) ? m.emoji : EMOJIS[rnd(EMOJIS.length)];
  // alguien con el mismo nombre y desconectado recupera su puesto
  const old = S.players.find(p => !p.dev && !isOn(p.id) && nameKey(p.name) === nameKey(name));
  if (old) { old.token = rid(18); save(); changed(); return { token: old.token, back: true }; }
  need(S.players.length < MAX_PLAYERS, 'La sala está llena');
  const n = uniqueName(name);
  let team = m.team;
  if (!Number.isInteger(team) || team < 0 || team >= S.nTeams) team = smallestTeam();
  const p = { id: 'p' + rid(6), token: rid(18), name: n, emoji, team };
  S.players.push(p); save(); changed();
  return { token: p.token };
}
/* Saca un integrante o jugador y reacomoda lo que dependía de él */
function removePlayer(id) {
  const i = S.players.findIndex(p => p.id === id);
  need(i >= 0);
  const [p] = S.players.splice(i, 1); save();
  clients.forEach(c => { if (c.pid === p.id) send(c, 'state', { gone: true }); });
  presence();
}
function setDeviceTeam(d, team) { d.team = team; roster(d).forEach(p => { p.team = team; }); }
/* Nombre de equipo: lo cambia el anfitrión, o el propio equipo desde su celular en la sala */
function renameTeam(i, name) {
  const n = cleanText(name, 18);
  need(n && S.teams[i], 'Escribe un nombre');
  need(!teamIds().some(t => t !== i && nameKey(S.teams[t].name) === nameKey(n)), 'Otro equipo ya se llama así');
  S.teams[i].name = n; save();
}
function act(m) {
  const d = devByToken(m.token);
  let p = d ? null : byToken(m.token);
  if (!d && !p) throw Object.assign(bad('Vuelve a entrar'), { gone: true });
  if (m.type === 'team') {
    need(!playing(), 'Espera a que termine el juego para cambiar de equipo');
    need(Number.isInteger(m.team) && m.team >= 0 && m.team < S.nTeams, 'Equipo inválido');
    if (d) setDeviceTeam(d, m.team); else p.team = m.team;
    save(); changed(); return {};
  }
  if (m.type === 'teamName') {
    need(!playing(), 'Espera a que termine el juego para cambiar el nombre');
    renameTeam(d ? d.team : p.team, m.name); changed(); return {};
  }
  if (d && m.type === 'roster') {
    if (m.remove !== undefined) { need(roster(d).some(x => x.id === m.remove), 'No está en este celular'); removePlayer(m.remove); }
    else { addMember(d, m.name, m.emoji); save(); presence(); }
    changed(); return {};
  }
  if (m.type === 'mision') return secretAct(d, p, m); // en cualquier momento, sin turno ni cambios en pantalla
  need(playing(), 'El juego ya terminó');
  if (m.type === 'card') { // vale desde cualquier celular del equipo, aunque no tenga el turno
    need(!paused, 'El juego está en pausa');
    const who = d ? roster(d)[0] : p; need(who);
    useCard(game, who, m.card); changed(); return {};
  }
  if (d) { // solo puede actuar quien tiene el turno, y si hay secreto, después de confirmar
    const t = turnFor(d);
    need(t && t.pid === m.as, 'Ya no es ese turno');
    p = byId(t.pid);
    if (m.type === 'ready') {
      need(m.key === t.key, 'Ya no es ese turno');
      if (d.ack !== t.key) { d.ack = t.key; if (!paused && MODES[game.type].ready) MODES[game.type].ready(game, p); }
      changed(); return {};
    }
    need(!t.hide || d.ack === t.key, 'Primero confirmen quién tiene el celular');
  }
  if (paused && m.type !== 'getCanvas' && m.type !== 'draft') throw bad('El juego está en pausa');
  const r = MODES[game.type].act(game, p, m) || {};
  if (!r.quiet && m.type !== 'getCanvas' && m.type !== 'idea') changed();
  return r;
}
function host(m) {
  const active = game && game.phase !== 'podium';
  switch (m.type) {
    case 'start': need(m.game !== 'mision'); need(anyOnline(), 'Todavía no hay jugadores conectados'); startGame(m.game, m); break;
    case 'night': need(PLANS[m.minutes], 'Duración desconocida'); need(anyOnline(), 'Todavía no hay jugadores conectados');
      S.night = { minutes: m.minutes, i: 0, slow: !!m.slow, odds: newOdds(), extra: null }; S.mis = S.misOn ? {} : null; S.cards = newCards(); save(); nightStart(); break;
    case 'resume': need(S.night, 'No hay noche para continuar'); need(anyOnline(), 'Todavía no hay jugadores conectados'); nightStart(); break;
    case 'pause': need(active); setPaused(!paused); break;
    case 'addtime': need(active && T); addTime(20); break;
    case 'advance':
      need(active); if (paused) setPaused(false);
      if (game.phase === 'intro') begin(game);
      else if (game.phase === 'end') { if (game.night) nightNext(); else stopGame(); }
      else MODES[game.type].advance(game);
      break;
    case 'skip':
      need(active); if (paused) setPaused(false);
      if (game.phase === 'intro' && game.night) skipNightGame();
      else if (game.phase === 'end') { if (game.night) nightNext(); else stopGame(); }
      else if (game.phase === 'intro') stopGame();
      else MODES[game.type].skip(game);
      break;
    case 'skipGame': need(active && game.night && S.night); if (paused) setPaused(false); if (game.phase === 'end') nightNext(); else skipNightGame(); break;
    case 'judge': {
      need(active && !paused && playing() && hostJudge(game), 'Juzga el otro equipo');
      if (MODES[game.type] === MIM && game.phase === 'steal') MIM.stolen(game, m.team);
      else if (game.type === 'trazo' && game.phase === 'steal' && TRA.aloud(game)) TRA.stolen(game, m.team);
      else if (MODES[game.type] === DUE && DUE.judging(game)) DUE.verdict(game, !!m.ok);
      else if (MODES[game.type] === MIM && game.phase === 'act') MIM.judged(game, !!m.ok);
      else if (game.type === 'trazo' && game.phase === 'draw' && TRA.aloud(game) && m.ok) TRA.judged(game);
      else throw bad('Ahora no se puede');
      break;
    }
    case 'lobby': stopGame(); break;
    case 'endNight': stopGame(); S.night = null; S.mis = null; save(); break;
    case 'podium': finale(); break;
    case 'misOn': S.misOn = !!m.on; if (!S.misOn) S.mis = null; save(); break;
    case 'deal': need(!game, 'Solo en la sala de espera'); S.mis = {}; save(); break;
    case 'review': need(!game, 'Solo en la sala de espera'); need(claims().length, 'Nadie ha marcado su misión como cumplida'); review(false); break;
    case 'score': need(Number.isInteger(m.team) && S.teams[m.team] && Number.isFinite(m.delta)); addScore(m.team, clamp(m.delta, -10000, 10000)); break;
    case 'resetScores': S.teams.forEach(t => { t.score = 0; }); save(); break;
    case 'newNight':
      S.cards = newCards();
      stopGame(); S.players = []; S.devices = []; S.night = null; /* S.used se queda: así no se repiten preguntas de otra noche */ S.mis = null; S.teams.forEach((t, i) => { t.score = 0; t.name = TEAM_BASE[i].name; }); save();
      clients.forEach(c => { if (c.role === 'phone') send(c, 'state', { gone: true }); }); break;
    case 'kick': removePlayer(m.id); break;
    case 'kickDevice': {
      const d = devById(m.id); need(d);
      S.players = S.players.filter(p => p.dev !== d.id); S.devices = S.devices.filter(x => x !== d); save();
      clients.forEach(c => { if (c.pid === d.id) send(c, 'state', { gone: true }); });
      presence(); break;
    }
    case 'addMember': { const d = devById(m.id); need(d, 'Ese celular ya no está'); addMember(d, m.name, m.emoji); save(); presence(); break; }
    case 'sharedMode': S.shared = !!m.on; save(); break;
    case 'rule': need(!game, 'Solo en la sala de espera'); need(RULES.includes(m.rule), 'Regla desconocida'); S.rules[m.rule] = !!m.on; save(); break;
    case 'move': {
      need(!playing(), 'Solo entre juegos');
      const p = byId(m.id);
      need(p && Number.isInteger(m.team) && m.team >= 0 && m.team < S.nTeams);
      if (p.dev) setDeviceTeam(devById(p.dev), m.team); else p.team = m.team; // los del mismo celular van juntos
      save(); break;
    }
    case 'teams': {
      need(!game, 'Solo en la sala de espera');
      need(Number.isInteger(m.n) && m.n >= 2 && m.n <= 5);
      S.nTeams = m.n;
      S.devices.forEach(d => { if (d.team >= S.nTeams) setDeviceTeam(d, smallestTeam()); });
      S.players.forEach(p => { if (p.team >= S.nTeams) p.team = smallestTeam(); });
      save(); break;
    }
    case 'balance': {
      need(!playing(), 'Solo entre juegos');
      // cada celular compartido se mueve entero; primero los grupos grandes, luego los conectados
      const list = shuffle(units()).sort((a, b) => b.w - a.w || isOn(b.pid) - isOn(a.pid));
      const size = teamIds().map(() => 0);
      list.forEach(u => {
        const t = size.indexOf(Math.min(...size)); size[t] += u.w;
        if (devById(u.id)) setDeviceTeam(devById(u.id), t); else byId(u.id).team = t;
      });
      save(); break;
    }
    case 'rename': need(teamIds().includes(m.team)); renameTeam(m.team, m.name); break;
    case 'ip': need(lanIPs().some(x => x.ip === m.ip)); S.ip = m.ip; save(); break;
    default: throw bad('Acción desconocida');
  }
  changed();
  return {};
}

/* ---------- HTTP ---------- */
const FILES = {
  '/': ['tv.html', 'text/html'], '/tv': ['tv.html', 'text/html'], '/j': ['movil.html', 'text/html'],
  '/comun.js': ['comun.js', 'text/javascript'], '/comun.css': ['comun.css', 'text/css'], '/qr.js': ['qr.js', 'text/javascript'],
};
const isLocal = req => { const a = req.socket.remoteAddress || ''; return a === '::1' || a.startsWith('127.') || a.startsWith('::ffff:127.'); };
function reply(res, code, obj) {
  if (res.headersSent) return res.end();
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function body(req) {
  return new Promise((ok, ko) => {
    let size = 0; const parts = [];
    req.on('data', d => { size += d.length; if (size > 40000) { ko(bad('Demasiado grande')); req.destroy(); } else parts.push(d); });
    req.on('end', () => { try { const j = JSON.parse(Buffer.concat(parts).toString('utf8')); if (!j || typeof j !== 'object') throw 0; ok(j); } catch (e) { ko(bad('Datos inválidos')); } });
    req.on('error', ko);
  });
}
function events(req, res, url) {
  const role = url.searchParams.get('role') === 'tv' ? 'tv' : 'phone';
  const t = url.searchParams.get('t');
  const p = role === 'phone' ? devByToken(t) || byToken(t) : null; // jugador o celular de equipo
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no', Connection: 'keep-alive' });
  res.write('retry: 1500\n\n');
  const c = { res, role, pid: p && p.id };
  if (role === 'phone' && !p) { send(c, 'state', { gone: true }); return res.end(); }
  if (role === 'tv' && !isLocal(req)) { send(c, 'state', { notHost: true }); return res.end(); }
  clients.add(c);
  if (p) online.set(p.id, (online.get(p.id) || 0) + 1);
  res.on('close', () => {
    clients.delete(c);
    if (p) { online.set(p.id, Math.max(0, (online.get(p.id) || 1) - 1)); if (!isOn(p.id)) { presence(); changed(); } }
  });
  send(c, 'state', viewFor(c));
  if (role === 'tv' && game && game.type === 'trazo' && game.canvas) send(c, 'canvas', game.canvas);
  if (p) { presence(); changed(); }
}
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (req.method === 'GET') {
      if (url.pathname === '/events') return events(req, res, url);
      if (url.pathname === '/api/time') return reply(res, 200, { now: Date.now() });
      if (url.pathname === '/api/info') return reply(res, 200, { emojis: EMOJIS, teams: teamsView(), players: S.players.map(p => ({ team: p.team })), shared: S.shared });
      if (url.pathname === '/favicon.ico') { res.writeHead(204); return res.end(); }
      const f = Object.prototype.hasOwnProperty.call(FILES, url.pathname) && FILES[url.pathname];
      if (!f) { res.writeHead(302, { Location: '/j' }); return res.end(); }
      let data = PAGES[f[0]];
      if (f[0] === 'tv.html') data = data.toString('utf8').replace('__HOST_TOKEN__', isLocal(req) ? S.hostToken : '');
      res.writeHead(200, { 'Content-Type': f[1] + '; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      return res.end(data);
    }
    if (req.method === 'POST') {
      const m = await body(req);
      if (url.pathname === '/api/join') return reply(res, 200, join(m));
      if (url.pathname === '/api/act') return reply(res, 200, act(m));
      if (url.pathname === '/api/host') {
        if (!isLocal(req) || req.headers['x-host-token'] !== S.hostToken) return reply(res, 403, { error: 'Solo el computador anfitrión puede controlar el juego' });
        return reply(res, 200, host(m));
      }
    }
    reply(res, 404, { error: 'No existe' });
  } catch (e) {
    if (e.user) return reply(res, e.gone ? 401 : 400, { error: e.message, gone: e.gone });
    log('ERROR', e.stack || e);
    reply(res, 500, { error: 'Algo falló, intenta otra vez' });
  }
});

process.on('uncaughtException', e => log('ERROR no controlado (el juego sigue):', e.stack || e));
process.on('unhandledRejection', e => log('ERROR no controlado (el juego sigue):', (e && e.stack) || e));
['SIGINT', 'SIGTERM', 'SIGHUP'].forEach(s => process.on(s, () => { writeData(); process.exit(0); }));

function openBrowser(u) {
  if (process.env.FF_NO_OPEN) return;
  const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '""', u]] : process.platform === 'darwin' ? ['open', [u]] : ['xdg-open', [u]];
  try { const c = spawn(cmd, args, { stdio: 'ignore', detached: true, windowsVerbatimArguments: process.platform === 'win32' }); c.on('error', () => {}); c.unref(); } catch (e) { /* abrir a mano */ }
}
server.on('error', e => {
  if (e.code === 'EADDRINUSE') console.error(`\nEl puerto ${PORT} ya está en uso. ¿Fiesta Forja ya está abierta en otra ventana?\nSi no, ejecuta:  liberar-puerto.bat ${PORT}\n`);
  else console.error(e);
  process.exit(1);
});
module.exports = { norm, judge, nameKey, drawExtra };
if (require.main === module) server.listen(PORT, '0.0.0.0', () => {
  writeData();
  const ips = lanIPs();
  console.log('\n  FIESTA FORJA lista\n');
  console.log(`  En ESTE computador (la TV):  http://localhost:${PORT}`);
  if (ips.length) ips.forEach(i => console.log(`  Celulares:                   http://${i.ip}:${PORT}/j   (${i.name}${i.virtual ? ', virtual' : ''})`));
  else console.log('  No encontré red WiFi. Conéctate a la red y recarga la TV.');
  console.log('\n  No cierres esta ventana mientras juegan.\n');
  openBrowser(`http://localhost:${PORT}`);
});
