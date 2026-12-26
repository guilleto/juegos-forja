// Servidor LAN genérico del Motor Forja (sin dependencias, solo módulos nativos de Node). Carga cualquier juego (manifest.js + lógica).
// Uso: node server.js [puerto] [--no-open]   (puerto por defecto 5420)
// Sirve el juego y, además, una partida en red (LAN) autoritativa: el motor corre aquí (src/data.js + src/engine.js),
// los clientes reciben eventos por SSE (GET /api/stream) y responden por POST (/api/...). Solo módulos integrados de Node.
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { exec } = require('child_process');

function arg(name) { const i = process.argv.indexOf('--' + name); return i >= 0 ? process.argv[i + 1] : null; }
// Paquete: server.js, forja/ (núcleo), game/ (manifest + lógica), index.html. Desarrollo: node motor/net/server.js --game games/<id> --root games/<id>/dist
const PKG = fs.existsSync(path.join(__dirname, 'game', 'manifest.js'));
const FORJA = path.resolve(arg('forja') || (PKG ? path.join(__dirname, 'forja') : path.join(__dirname, '..')));
const GAME_DIR = path.resolve(arg('game') || (PKG ? path.join(__dirname, 'game') : '.'));
const MANIFEST = require(path.join(GAME_DIR, 'manifest.js'));
const ROOT = path.resolve(arg('root') || (PKG ? __dirname : path.join(GAME_DIR, 'dist')));
const PORT = Number(process.argv.slice(2).find(a => /^\d+$/.test(a)) || process.env.PORT || MANIFEST.port || 5420);
const SAVE_DIR = process.env.TRONO_SAVES || process.env.FORJA_SAVES || path.join(PKG ? __dirname : GAME_DIR, 'saves');
const SAVE_FILE = path.join(SAVE_DIR, MANIFEST.saveFile || 'partida-red.json');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg',
};

/* ===================== motor autoritativo ===================== */
let F = null, GAME = null, H0 = null, NET = {};
function loadEngine() {
  F = require(path.join(FORJA, 'index.js')); global.window = global;
  const code = (MANIFEST.logic || []).map(f => fs.readFileSync(path.join(GAME_DIR, f), 'utf8')).join('\n;\n');
  new Function('window', 'Forja', code)(global, F);
  GAME = F.game; if (!GAME) throw new Error('el juego no llamó Forja.defineGame'); NET = GAME.net || {};
  H0 = Object.assign({}, GAME.H || {});
}
const gG = () => GAME.getG();

const newLobby = (phase) => ({ phase: phase || 'none', seats: [], opts: {}, mode: 'lan', table: null });
const MODES = () => (Array.isArray(MANIFEST.modes) && MANIFEST.modes.length ? MANIFEST.modes : ['hotseat', 'lan']).filter(m => ['hotseat', 'lan', 'mesa'].includes(m));
const TABLE = { i: -1, host: true, table: true, name: 'Mesa' };   // la pantalla anfitriona (modo mesa) no es un asiento
let lobby = newLobby();   // phase: none | lobby | playing | finished
let clients = new Set();                                      // { res, seat }
let EV = 0;                                                   // id de eventos
const PEND = new Map();                                       // decisiones pendientes
const WAITS = new Map();                                      // esperas de acuse
let running = false, lastSaveStr = null, COMBAT = null;   // COMBAT: a[0] vivo del combate en curso, para reconexiones

const token = () => crypto.randomBytes(16).toString('hex');
const seatByToken = t => lobby.seats.find(s => s.token === t) || (lobby.table && typeof t === 'string' && lobby.table.token === t ? TABLE : undefined);
const clientsOf = i => [...clients].filter(c => c.seat === i);
const seatClients = i => [...clients].filter(c => c.seat === i);
const connected = i => seatClients(i).length > 0;
function lanUrls() {
  const out = []; const ifs = os.networkInterfaces();
  for (const k in ifs) (ifs[k] || []).forEach(a => { if (a.family === 'IPv4' && !a.internal) out.push('http://' + a.address + ':' + port); });
  return out;
}
const gameInfo = () => ({ id: GAME.id, name: GAME.name, players: GAME.players, choices: GAME.characters || [], options: GAME.lobbyOptions || [] });
const lobbyPublic = () => ({ mode: lobby.mode, modes: MODES(), table: !!lobby.table, tableConnected: connected(-1), phase: lobby.phase, opts: lobby.opts, triton3: !!lobby.opts.triton3, game: gameInfo(), lan: lanUrls(), saved: fs.existsSync(SAVE_FILE), seats: lobby.seats.map(s => ({ i: s.i, name: s.name, ch: s.ch, host: s.host, bot: !!s.bot, connected: s.bot || connected(s.i) })) });

/* ----- SSE ----- */
function send(res, m) { if (!res) return; try { res.write('data: ' + JSON.stringify(m) + '\n\n'); } catch (e) { } }
function snap(seat) {
  const g = gG(); const o = NET.snapshot ? NET.snapshot(g, seat) : F.privateView(g, seat, NET.privacy || {});
  delete o.log; return o;
}
function bcast(msg, o) {
  o = o || {}; const cache = {};
  clients.forEach(c => {
    if (o.seats && !o.seats.includes(c.seat)) return;
    const m = Object.assign({}, msg);
    if (o.st) m.st = cache[c.seat] || (cache[c.seat] = snap(c.seat));
    if (o.redact) m.a = o.redact(c.seat, m.a);
    send(c.res, m);
  });
}
function bcastLobby() { bcast({ t: 'lobby', lobby: lobbyPublic() }); }
function announceWait() {
  const p = [...PEND.values()].filter(x => x.name !== 'waitRoll' || true).pop();
  if (!p) return bcast({ t: 'wait', seat: null });
  const s = lobby.seats[p.seat]; bcast({ t: 'wait', seat: p.seat, name: s ? s.name : '?', conn: connected(p.seat), id: p.id, n: p.name });
}

/* ----- esperas de acuse ----- */
function waitAck(id, seat, ms) {
  return new Promise(res => {
    if (!connected(seat)) return res();
    const w = { seat, res: () => { clearTimeout(w.t); WAITS.delete(id); res(); } }; if (ms) w.t = setTimeout(w.res, ms); WAITS.set(id, w);
  });
}
function releaseSeatWaits(seat) { [...WAITS.values()].filter(w => w.seat === seat).forEach(w => w.res()); }

/* ----- host de red: cada llamada H.* se vuelve evento ----- */
const isInt = Number.isInteger;
const askSpec = n => F.host.asks[n];
function installHost() {
  if (GAME.net && GAME.net.beforeStart) GAME.net.beforeStart();
  const H = GAME.H; const rp = NET.replay || {};   // replay: {open, update, close} = estado visual vivo que se reenvía al reconectar
  H.auto = true;
  (NET.noop || ['ensure']).forEach(n => { H[n] = async () => { }; });
  H.log = e => bcast({ t: 'log', e });
  (NET.fire || []).forEach(n => { H[n] = (...a) => { if (n === rp.update && COMBAT) COMBAT = a[0]; bcast({ t: 'call', n, a }, { st: true }); }; });
  (NET.timed || []).forEach(n => { H[n] = async (...a) => { if (n === rp.open) COMBAT = a[0]; if (n === rp.close) COMBAT = null; const id = ++EV; const seat = lobby.mode === 'mesa' ? -1 : gG().cur; bcast({ t: 'call', n, a, i: id, ackFor: seat }, { st: true }); await waitAck(id, seat, 25000); }; });
  const inter = NET.inter || {};   // solo para su dueño: el servidor espera el acuse (sin límite)
  Object.keys(inter).forEach(n => { H[n] = async (...a) => { const id = ++EV; const seat = inter[n](a); bcast({ t: 'call', n, a, i: id, ackFor: seat, inter: true }, { st: true, seats: [seat] }); await waitAck(id, seat, 0); }; });
  Object.keys(F.host.asks).forEach(n => {
    H[n] = (...a) => {   // la promesa devuelta tiene .cancel(): retira la pregunta pendiente (p. ej. comercio: el primero en aceptar gana y las demás respuestas sobran)
      let pend = null;
      const pr = new Promise(resolve => {
        const seat = askSpec(n).seat(a); const id = ++EV; const p = { id, seat, name: n, a, resolve }; PEND.set(id, p); pend = p;
        if (lobby.seats[seat] && lobby.seats[seat].bot) {   // bot: decide el propio juego (fallback de la pregunta) tras una pausa corta
          setTimeout(() => { if (!PEND.has(id)) return; let v; try { v = F.host.decide(n, a); } catch (e) { v = undefined; } if (!F.host.valid(n, a, v)) return; PEND.delete(id); resolve(v); announceWait(); }, 300);
          return;
        }
        bcast({ t: 'ask', n, a, i: id }, { st: true, seats: [seat] }); announceWait();
      });
      pr.cancel = () => { if (pend && PEND.has(pend.id)) { PEND.delete(pend.id); bcast({ t: 'cancel', i: pend.id, n }, { seats: [pend.seat] }); announceWait(); } };
      return pr;
    };
  });
}
function sendAsksTo(seat) { if (seat < 0) { if (COMBAT && NET.replay) send((clientsOf(seat).pop() || {}).res, { t: 'call', n: NET.replay.open, a: [COMBAT], st: snap(seat) }); return; }
   if (COMBAT && NET.replay) send((clientsOf(seat).pop() || {}).res, { t: 'call', n: NET.replay.open, a: [COMBAT], st: snap(seat) });
   PEND.forEach(p => { if (p.seat === seat) bcast({ t: 'ask', n: p.name, a: p.a, i: p.id }, { st: true, seats: [seat] }); }); }

/* ----- partida ----- */
function saveGame() {
  try {
    fs.mkdirSync(SAVE_DIR, { recursive: true });
    lastSaveStr = JSON.stringify({ v: 1, G: gG(), opts: lobby.opts, triton3: !!lobby.opts.triton3, mode: lobby.mode, table: lobby.table, seats: lobby.seats.map(s => ({ i: s.i, name: s.name, ch: s.ch, token: s.token, host: s.host, bot: !!s.bot, notes: s.notes })) });
    fs.writeFileSync(SAVE_FILE, lastSaveStr);
  } catch (e) { console.error('No se pudo guardar:', e.message); }
}
function fullMsg(seat) { const s = snap(seat); s.log = gG().log.slice(-120); return s; }
const roleOf = seat => seat < 0 ? 'table' : (lobby.mode === 'mesa' ? 'ctl' : 'full');
const startMsg = seat => ({ t: 'start', st: fullMsg(seat), seat, role: roleOf(seat), notes: seat >= 0 && lobby.seats[seat] ? lobby.seats[seat].notes || null : null, lobby: lobbyPublic() });
async function gameLoop() {
  if (running) return; running = true;
  try {
    while (gG().winner == null && lobby.phase === 'playing') {
      await GAME.playTurn(); const errs = GAME.checkInvariants ? GAME.checkInvariants(false) : []; if (errs.length) console.error('INVARIANTES', errs);
      if (gG().winner == null) saveGame();
    }
    if (gG().winner != null) { lobby.phase = 'finished'; try { fs.unlinkSync(SAVE_FILE); } catch (e) { } bcast({ t: 'lobby', lobby: lobbyPublic() }); }
  } catch (e) { console.error('Error del motor:', e && e.stack || e); bcast({ t: 'error', m: String(e && e.message || e) }); }
  running = false;
}
function startGame(players, opts, loaded) {
  installHost();
  if (loaded) GAME.loadGame(loaded); else GAME.newGame(Object.assign({}, opts, { players: players.map(s => ({ name: s.name, ch: s.ch })) }));
  lobby.phase = 'playing'; PEND.clear(); COMBAT = null;
  clients.forEach(c => send(c.res, startMsg(c.seat)));
  saveGame(); gameLoop();
}
function resetAll() {
  PEND.forEach(p => { try { p.resolve(H0[p.name] ? undefined : undefined); } catch (e) { } }); PEND.clear(); WAITS.forEach(w => w.res());
  lobby = newLobby(); running = false; bcast({ t: 'reset' }); clients.forEach(c => { try { c.res.end(); } catch (e) { } }); clients = new Set();
}

/* ===================== HTTP ===================== */
function readBody(req) {
  return new Promise((res, rej) => { let b = ''; req.on('data', d => { b += d; if (b.length > 200000) { rej(new Error('grande')); req.destroy(); } }); req.on('end', () => { try { res(b ? JSON.parse(b) : {}); } catch (e) { rej(e); } }); req.on('error', rej); });
}
const J = (res, code, o) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
const cleanName = n => String(n || '').replace(/[<>&"]/g, '').trim().slice(0, 16);
function addSeat(name, ch, host) {
  const s = { i: lobby.seats.length, name: cleanName(name) || ('Jugador ' + (lobby.seats.length + 1)), ch, token: token(), host: !!host }; lobby.seats.push(s); return s;
}
const charOk = ch => typeof ch === 'string' && (GAME.characters || []).some(c => c.id === ch);
const savedOpts = d => d.opts || (d.triton3 != null ? { triton3: !!d.triton3 } : {});

async function api(req, res, url) {
  const p = url.pathname;
  if (req.method === 'GET' && p === '/api/state') return J(res, 200, Object.assign({ server: true }, lobbyPublic()));
  if (req.method === 'GET' && p === '/api/stream') {
    const s = seatByToken(url.searchParams.get('token')); if (!s) return J(res, 403, { error: 'token' });
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' }); res.write('retry: 2000\n\n');
    const c = { res, seat: s.i }; clients.add(c);
    req.on('close', () => { clients.delete(c); if (!connected(s.i)) { releaseSeatWaits(s.i); } bcastLobby(); if (PEND.size) announceWait();
      if (s.i < 0 && lobby.mode === 'mesa') { const L = lobby; setTimeout(() => { if (lobby === L && !connected(-1)) resetAll(); }, 8000); }   // la mesa se fue (y no volvió en 8 s: recarga/corte de red): se cierra la sesión y los mandos salen
    });
    if (lobby.phase === 'playing' || lobby.phase === 'finished') { send(res, startMsg(s.i)); sendAsksTo(s.i); announceWait(); }
    else send(res, { t: 'hello', seat: s.i, role: roleOf(s.i), lobby: lobbyPublic() });
    bcastLobby(); return;
  }
  if (req.method !== 'POST') return J(res, 404, { error: 'ruta' });
  const b = await readBody(req);
  if (p === '/api/create') {
    if (lobby.phase === 'finished') resetAll();
    if (lobby.phase === 'lobby' && lobby.seats.every(x => !connected(x.i))) resetAll(); // sala abandonada (nadie conectado): se reemplaza
    if (lobby.phase !== 'none') return J(res, 409, { error: 'Ya hay una partida en red en este servidor.' });
    const mode = b.mode === 'mesa' ? 'mesa' : 'lan'; if (!MODES().includes(mode)) return J(res, 400, { error: 'Este juego no admite el modo ' + mode });
    if (mode === 'mesa') { lobby = newLobby('lobby'); lobby.mode = 'mesa'; lobby.table = { token: token() }; return J(res, 200, { token: lobby.table.token, seat: -1, role: 'table' }); }
    if (!charOk(b.ch)) return J(res, 400, { error: 'Personaje inválido' });
    lobby = newLobby('lobby'); const s = addSeat(b.name, b.ch, true); return J(res, 200, { token: s.token, seat: s.i, role: 'full' });
  }
  if (p === '/api/join') {
    if (b.token && typeof b.token === 'string' && !seatByToken(b.token) && lobby.phase === 'none') { // el servidor se reinició: un asiento guardado reanuda la partida solo
      let d = null; try { d = JSON.parse(fs.readFileSync(SAVE_FILE, 'utf8')); } catch (e) { }
      if (d && Array.isArray(d.seats) && (d.seats.some(x => x.token === b.token) || (d.table && d.table.token === b.token))) { lobby = { phase: 'playing', seats: d.seats, opts: savedOpts(d), mode: d.mode || 'lan', table: d.table || null }; startGame(null, lobby.opts, d.G); }
    }
    if (b.token && seatByToken(b.token)) { const s = seatByToken(b.token); return J(res, 200, { token: b.token, seat: s.i, role: roleOf(s.i) }); }
    if (lobby.phase !== 'lobby') return J(res, 409, { error: 'La partida ya comenzó o no existe.' });
    if (lobby.seats.length >= GAME.players[1]) return J(res, 409, { error: 'La sala está llena (' + GAME.players[1] + ' jugadores).' });
    if (!charOk(b.ch)) return J(res, 400, { error: 'Personaje inválido' });
    if (lobby.seats.some(s => s.ch === b.ch)) return J(res, 409, { error: 'Ese personaje ya fue elegido.' });
    const s = addSeat(b.name, b.ch, false); bcastLobby(); return J(res, 200, { token: s.token, seat: s.i, role: roleOf(s.i) });
  }
  if (p === '/api/claim') { // retomar un asiento desconectado de una partida reanudada
    if (b.table) { if (lobby.phase === 'playing' && lobby.mode === 'mesa' && lobby.table && !connected(-1)) return J(res, 200, { token: lobby.table.token, seat: -1, role: 'table' }); return J(res, 409, { error: 'La mesa no está disponible.' }); }   // la pantalla de la mesa retoma su lugar en una partida reanudada
    const s = lobby.seats[b.seat]; if (!s || s.bot || lobby.phase !== 'playing' || connected(s.i)) return J(res, 409, { error: 'Ese asiento no está disponible.' });
    return J(res, 200, { token: s.token, seat: s.i, role: roleOf(s.i) });
  }
  if (p === '/api/resume') {
    if (lobby.phase === 'finished') resetAll();
    if (lobby.phase === 'lobby' && lobby.seats.every(x => !connected(x.i))) resetAll(); // sala abandonada (nadie conectado): se reemplaza
    if (lobby.phase !== 'none') return J(res, 409, { error: 'Ya hay una partida en este servidor.' });
    let d; try { d = JSON.parse(fs.readFileSync(SAVE_FILE, 'utf8')); } catch (e) { return J(res, 404, { error: 'No hay partida guardada.' }); }
    lobby = { phase: 'playing', seats: d.seats, opts: savedOpts(d), mode: d.mode || 'lan', table: d.table || null }; startGame(null, lobby.opts, d.G); return J(res, 200, { ok: true, mode: lobby.mode, tableToken: lobby.table ? lobby.table.token : null, seats: d.seats.map(s => ({ i: s.i, name: s.name, ch: s.ch })) });
  }
  const s = seatByToken(b.token); if (!s) return J(res, 403, { error: 'token' });
  if (p === '/api/addbot' || p === '/api/delbot') {   // el anfitrión añade/quita bots en la sala
    if (!s.host || lobby.phase !== 'lobby') return J(res, 403, { error: 'Solo el anfitrión, en la sala' });
    if (p === '/api/delbot') { const k = lobby.seats.map(x => !!x.bot).lastIndexOf(true); if (k >= 0) { lobby.seats.splice(k, 1); lobby.seats.forEach((x, j) => { x.i = j; }); } bcastLobby(); return J(res, 200, { ok: true }); }
    if (lobby.seats.length >= GAME.players[1]) return J(res, 409, { error: 'La sala está llena (' + GAME.players[1] + ' jugadores).' });
    const free = (GAME.characters || []).find(c => !lobby.seats.some(x => x.ch === c.id)); if (!free) return J(res, 409, { error: 'No quedan personajes libres.' });
    const nb = lobby.seats.filter(x => x.bot).length + 1; const bs = addSeat('🤖 Bot ' + nb, free.id, false); bs.bot = true; bcastLobby(); return J(res, 200, { ok: true });
  }
  if (p === '/api/leave') { if (lobby.phase !== 'lobby') return J(res, 409, { error: 'x' }); if (s.host) { resetAll(); return J(res, 200, { ok: true }); } lobby.seats = lobby.seats.filter(x => x !== s); lobby.seats.forEach((x, k) => { x.i = k; }); bcastLobby(); return J(res, 200, { ok: true }); }
  if (p === '/api/config') { if (!s.host || lobby.phase !== 'lobby') return J(res, 403, { error: 'Solo el anfitrión' }); { const allowed = (GAME.lobbyOptions || []).map(o => o.id); const o = b.opts && typeof b.opts === 'object' ? b.opts : (b.triton3 != null ? { triton3: b.triton3 } : {}); allowed.forEach(k => { if (k in o) lobby.opts[k] = !!o[k]; }); } bcastLobby(); return J(res, 200, { ok: true }); }
  if (p === '/api/notes') { if (s.i < 0) return J(res, 403, { error: 'La mesa no tiene libreta' }); if (typeof b.notes !== 'string' || b.notes.length > 20000) return J(res, 400, { error: 'Notas inválidas' }); s.notes = b.notes; return J(res, 200, { ok: true }); }
  if (p === '/api/start') {
    if (!s.host || lobby.phase !== 'lobby') return J(res, 403, { error: 'Solo el anfitrión' });
    if (lobby.table && lobby.mode === 'mesa' && !connected(-1)) return J(res, 409, { error: 'La pantalla de la mesa no está conectada.' });
    if (lobby.seats.length < GAME.players[0]) return J(res, 409, { error: 'Se necesitan al menos ' + GAME.players[0] + ' jugadores.' });
    startGame(lobby.seats, lobby.opts, null); return J(res, 200, { ok: true });
  }
  if (p === '/api/reset') { if (!s.host) return J(res, 403, { error: 'Solo el anfitrión' }); resetAll(); return J(res, 200, { ok: true }); }
  if (p === '/api/ack') { const w = WAITS.get(b.id); if (w && w.seat === s.i) w.res(); return J(res, 200, { ok: true }); }
  if (p === '/api/answer') {
    const d = PEND.get(b.id); if (!d) return J(res, 409, { error: 'obsoleto' }); if (d.seat !== s.i) return J(res, 403, { error: 'No es tu decisión' });
    if (!F.host.valid(d.name, d.a, b.value)) return J(res, 400, { error: 'Respuesta inválida' });
    PEND.delete(d.id); d.resolve(b.value); announceWait(); return J(res, 200, { ok: true });
  }
  if (p === '/api/force') {
    if (!s.host) return J(res, 403, { error: 'Solo el anfitrión' });
    const d = [...PEND.values()].find(x => x.id === b.id) || [...PEND.values()].pop(); if (!d) return J(res, 409, { error: 'Nada pendiente' });
    let v; try { const sp = askSpec(d.name); v = sp && sp.force ? sp.force(d.a) : (H0[d.name] ? await H0[d.name](...d.a) : undefined); } catch (e) { v = undefined; }   // sp.force: decisión del anfitrión por un ausente (p. ej. terminar el turno)
    if (!F.host.valid(d.name, d.a, v)) v = F.host.decide(d.name, d.a);
    PEND.delete(d.id); d.resolve(v); announceWait(); return J(res, 200, { ok: true });
  }
  if (p === '/api/act') { // acciones fuera de fase (hechizos, objetos, canje) mientras espera la tirada
    if (lobby.phase !== 'playing' || !NET.idleAsk || ![...PEND.values()].some(x => x.seat === s.i && x.name === NET.idleAsk)) return J(res, 409, { error: 'Ahora no puedes hacerlo.' });
    const act = NET.actions && typeof b.kind === 'string' && Object.prototype.hasOwnProperty.call(NET.actions, b.kind) ? NET.actions[b.kind] : null; if (!act) return J(res, 400, { error: 'Acción inválida' });
    if (s.busy) return J(res, 409, { error: 'Ocupado' }); s.busy = true;
    try { const r = await act(s.i, b); if (r === undefined) return J(res, 400, { error: 'Acción inválida' }); return J(res, 200, { r, st: snap(s.i) }); }
    catch (e) { console.error('act:', e && e.stack || e); return J(res, 500, { error: 'Error' }); } finally { s.busy = false; }
  }
  return J(res, 404, { error: 'ruta' });
}

const server = http.createServer((req, res) => {
  let url; try { url = new URL(req.url, 'http://x'); } catch (e) { res.writeHead(400); return res.end(); }
  if (url.pathname.startsWith('/api/')) { api(req, res, url).catch(e => { console.error('api:', e && e.message); try { J(res, 400, { error: 'Solicitud inválida' }); } catch (_) { } }); return; }
  if (url.pathname === '/favicon.ico') { res.writeHead(204); return res.end(); }
  let p; try { p = decodeURIComponent(url.pathname); } catch (e) { res.writeHead(400); return res.end(); }
  if (p.endsWith('/')) p += 'index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT) || file.startsWith(SAVE_DIR)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('No encontrado'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

setInterval(() => { clients.forEach(c => { try { c.res.write(': ping\n\n'); } catch (e) { } }); }, 15000).unref();
process.on('SIGINT', () => { try { if (lastSaveStr) { fs.mkdirSync(SAVE_DIR, { recursive: true }); fs.writeFileSync(SAVE_FILE, lastSaveStr); } } catch (e) { } process.exit(0); });
process.on('uncaughtException', e => { console.error('Excepción no controlada:', e && e.stack || e); });

let port = PORT;
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE' && port < PORT + 20) {
    console.log(`  Puerto ${port} ocupado, probando ${port + 1}...`);
    server.listen(++port);
  } else { console.error(e); process.exit(1); }
});
server.on('listening', () => {
  const url = `http://localhost:${port}`;
  console.log(`\n  ${(GAME && GAME.name) || MANIFEST.name} corriendo en ${url}\n  (Ctrl+C para detener)`);
  const lan = lanUrls(); if (lan.length) console.log('  Para jugar en red (LAN), los demás abren: ' + lan.join('  o  '));
  console.log('');
  console.log('PORT=' + port);
  const open = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open ${url}` : `xdg-open ${url}`;
  if (!process.argv.includes('--no-open') && !process.env.TRONO_NO_OPEN) exec(open, () => { });
});
try { loadEngine(); } catch (e) { console.error('No se pudo cargar el juego (¿falta game/manifest.js?). La partida en red no estará disponible.', e.message); }
server.listen(port);
