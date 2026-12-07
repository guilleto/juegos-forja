/* =====================================================================
   Forja de Letras — reglas (lógica pura: Node y navegador, sin DOM)
   Ficha = 'A'…'Z', 'CH', 'LL', 'RR', 'Ñ' o '?' (comodín). Casilla del tablero: null | { l: ficha representada, b: ¿comodín? }
   Toda decisión por H: jugada (turno) y reto (modo desafío). El bot es el fallback de esas preguntas.
   ===================================================================== */
let G = null;
const RNG = Forja.rng(() => G);
const N = 15, CENTER = 7 * N + 7;
const PTS = {}, COUNT = {}; DATA.tiles.forEach(([l, n, p]) => { PTS[l] = p; COUNT[l] = n; });
const ORDER = DATA.tiles.map(t => t[0]);
const LETTERS = ORDER.filter(l => l !== '?');
const cellOf = s => (s.charCodeAt(0) - 65) * N + (+s.slice(1) - 1);
const PREM = Array(N * N).fill(''); Object.entries(DATA.premiums).forEach(([k, l]) => l.forEach(s => { PREM[cellOf(s)] = k; }));
const CHAR = {}; DATA.characters.forEach(c => { CHAR[c.id] = c; });

/* ---------- diccionario: lista ordenada + búsqueda binaria (sirve también para prefijos) ---------- */
let WORDS = null;
function lowerBound(s) { if (!WORDS) WORDS = DICT_RAW.split(' '); let a = 0, b = WORDS.length; while (a < b) { const m = (a + b) >> 1; if (WORDS[m] < s) a = m + 1; else b = m; } return a; }
const isWord = s => { const i = lowerBound(s); return WORDS[i] === s; };
const hasPrefix = s => { const i = lowerBound(s); return i < WORDS.length && WORDS[i].startsWith(s); };
/* dos fichas sueltas no pueden formar un dígrafo: C+H, L+L y R+R se juegan con su ficha */
const splitsDigraph = (a, b) => !!a && !a.b && !b.b && ((a.l === 'C' && b.l === 'H') || (a.l === 'L' && b.l === 'L') || (a.l === 'R' && b.l === 'R'));
const badSeq = seq => seq.some((x, i) => i && splitsDigraph(seq[i - 1], x));

/* ---------- análisis de una colocación: geometría, palabras formadas y puntos (no consulta el diccionario) ---------- */
function analyze(board, tiles) {
  const fail = why => ({ ok: false, why });
  if (!Array.isArray(tiles) || !tiles.length) return fail('Coloca al menos una ficha.');
  if (tiles.length > DATA.rack) return fail('Demasiadas fichas.');
  const nw = new Map();
  for (const t of tiles) {
    if (!t || !Number.isInteger(t.r) || !Number.isInteger(t.c) || t.r < 0 || t.r >= N || t.c < 0 || t.c >= N) return fail('Casilla fuera del tablero.');
    const i = t.r * N + t.c; if (board[i] || nw.has(i)) return fail('Casilla ocupada.');
    if (!LETTERS.includes(t.l)) return fail('Falta elegir la letra del comodín.');
    nw.set(i, { l: t.l, b: !!t.b });
  }
  const at = (r, c) => r < 0 || c < 0 || r >= N || c >= N ? null : nw.get(r * N + c) || board[r * N + c];
  const sameR = tiles.every(t => t.r === tiles[0].r), sameC = tiles.every(t => t.c === tiles[0].c);
  if (!sameR && !sameC) return fail('Las fichas deben ir en una sola fila o columna.');
  if (tiles.length > 1) {
    const k = sameR ? 'c' : 'r', lo = Math.min(...tiles.map(t => t[k])), hi = Math.max(...tiles.map(t => t[k]));
    for (let v = lo; v <= hi; v++) if (!at(sameR ? tiles[0].r : v, sameR ? v : tiles[0].c)) return fail('No puede haber huecos en la palabra.');
  }
  if (board.every(x => !x)) { if (!nw.has(CENTER)) return fail('La primera palabra debe pasar por el centro (H8).'); }
  else if (!tiles.some(t => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dr, dc]) => { const r = t.r + dr, c = t.c + dc; return r >= 0 && c >= 0 && r < N && c < N && board[r * N + c]; }))) return fail('La palabra debe tocar fichas ya colocadas.');
  const words = [], seen = new Set();
  for (const t of tiles) for (const [dr, dc] of [[0, 1], [1, 0]]) {
    let r = t.r, c = t.c; while (at(r - dr, c - dc)) { r -= dr; c -= dc; }
    const key = r + ',' + c + ',' + dr; if (seen.has(key)) continue; seen.add(key);
    const cells = [], seq = []; while (at(r, c)) { cells.push(r * N + c); seq.push(at(r, c)); r += dr; c += dc; }
    if (cells.length < 2) continue;
    if (badSeq(seq)) return fail('CH, LL y RR se juegan con su propia ficha.');
    let sum = 0, mult = 1;
    cells.forEach((i, k) => {
      let v = seq[k].b ? 0 : PTS[seq[k].l];
      if (nw.has(i)) { const p = PREM[i]; if (p === 'DL') v *= 2; else if (p === 'TL') v *= 3; else if (p === 'DW') mult *= 2; else if (p === 'TW') mult *= 3; }
      sum += v;
    });
    words.push({ w: seq.map(x => x.l).join(''), cells, pts: sum * mult });
  }
  if (!words.length) return fail('La palabra debe tener al menos 2 fichas.');
  const bonus = tiles.length === DATA.rack ? DATA.bonus : 0;
  return { ok: true, words, bonus, pts: words.reduce((a, w) => a + w.pts, 0) + bonus };
}
const badWords = res => res.words.filter(w => !isWord(w.w.toLowerCase())).map(w => w.w);

/* ---------- acciones ---------- */
/* a = {type:'play', tiles:[{r,c,i,as}]} | {type:'exchange', idx:[…]} | {type:'pass'}  (i = posición en el atril; as = letra del comodín) */
function resolveTiles(rack, tiles) {
  if (!Array.isArray(tiles) || new Set(tiles.map(t => t && t.i)).size !== tiles.length) return null;
  const out = [];
  for (const t of tiles) { if (!t || !Number.isInteger(t.i) || t.i < 0 || t.i >= rack.length) return null; const b = rack[t.i] === '?'; out.push({ r: t.r, c: t.c, i: t.i, b, l: b ? t.as : rack[t.i] }); }
  return out;
}
/** Devuelve null si la acción es legal, o el motivo. */
function whyIllegal(seat, a) {
  const p = G.players[seat]; if (!p || !a || typeof a !== 'object') return 'Acción inválida.';
  if (a.type === 'pass') return null;
  if (a.type === 'exchange') {
    if (G.bag.length < DATA.rack) return 'Solo se cambian fichas si quedan al menos 7 en la bolsa.';
    const x = a.idx; if (!Array.isArray(x) || !x.length || new Set(x).size !== x.length || !x.every(i => Number.isInteger(i) && i >= 0 && i < p.rack.length)) return 'Elige las fichas que quieres cambiar.';
    return null;
  }
  if (a.type !== 'play') return 'Acción inválida.';
  const t = resolveTiles(p.rack, a.tiles); if (!t) return 'Esas fichas no están en tu atril.';
  const res = analyze(G.board, t); if (!res.ok) return res.why;
  if (!G.opts.reto) { const bad = badWords(res); if (bad.length) return 'No está en el diccionario: ' + bad.join(', '); }
  return null;
}

/* ---------- bot: genera todas las jugadas legales ---------- */
function genMoves(board, rack) {
  const first = board.every(x => !x), out = [], keys = new Set();
  const occ = (r, c) => r >= 0 && c >= 0 && r < N && c < N && !!board[r * N + c];
  const anchor = (r, c) => first ? r * N + c === CENTER : occ(r + 1, c) || occ(r - 1, c) || occ(r, c + 1) || occ(r, c - 1);
  for (const [dr, dc] of [[0, 1], [1, 0]]) {
    const cache = new Map();
    const cross = (r, c, x) => {   // palabra perpendicular que forma la ficha x en (r,c): {ok, touches}
      const k = (r * N + c) + x.l + (x.b ? '*' : ''); let v = cache.get(k); if (v) return v;
      const seq = [x]; let rr = r - dc, cc = c - dr; while (occ(rr, cc)) { seq.unshift(board[rr * N + cc]); rr -= dc; cc -= dr; }
      rr = r + dc; cc = c + dr; while (occ(rr, cc)) { seq.push(board[rr * N + cc]); rr += dc; cc += dr; }
      v = seq.length === 1 ? { ok: true, touches: false } : { ok: !badSeq(seq) && isWord(seq.map(y => y.l).join('').toLowerCase()), touches: true };
      cache.set(k, v); return v;
    };
    for (let line = 0; line < N; line++) for (let s = 0; s < N; s++) {
      const R = k => dr ? k : line, C = k => dc ? k : line;
      if (s > 0 && occ(R(s - 1), C(s - 1))) continue;
      let reach = false, free = 0; for (let k = s; k < N && free < rack.length; k++) { if (occ(R(k), C(k))) { reach = true; break; } free++; if (anchor(R(k), C(k))) { reach = true; break; } } if (!reach) continue;
      const used = Array(rack.length).fill(false), placed = [];
      const dfs = (k, word, len, prev, touched) => {
        if (k < N && occ(R(k), C(k))) { const x = board[R(k) * N + C(k)]; if (splitsDigraph(prev, x)) return; const w = word + x.l.toLowerCase(); if (hasPrefix(w)) dfs(k + 1, w, len + 1, x, true); return; }
        if (placed.length && touched && len > 1 && isWord(word)) {
          const key = placed.map(t => (t.r * N + t.c) + t.l + (t.b ? '*' : '')).sort().join();
          if (!keys.has(key)) { keys.add(key); const tiles = placed.map(t => Object.assign({}, t)); const res = analyze(board, tiles); if (res.ok) out.push({ tiles, res }); }
        }
        if (k >= N) return;
        const r = R(k), c = C(k), tried = new Set();
        for (let i = 0; i < rack.length; i++) {
          if (used[i] || tried.has(rack[i])) continue; tried.add(rack[i]);
          const b = rack[i] === '?';
          for (const l of b ? LETTERS : [rack[i]]) {
            const tile = { l, b }; if (splitsDigraph(prev, tile)) continue;
            const w = word + l.toLowerCase(); if (!hasPrefix(w)) continue;
            const x = cross(r, c, tile); if (!x.ok) continue;
            used[i] = true; placed.push({ r, c, i, l, b });
            dfs(k + 1, w, len + 1, tile, touched || x.touches || (first && r * N + c === CENTER));
            placed.pop(); used[i] = false;
          }
        }
      };
      dfs(s, '', 0, null, false);
    }
  }
  return out;
}
function leaveValue(rack, tiles) {   // valor de lo que queda en el atril (nivel experto)
  const used = new Set(tiles.map(t => t.i)), left = rack.filter((l, i) => !used.has(i)); let v = 0;
  left.forEach((l, i) => { if (l === '?') v += 18; else if (l === 'S') v += 5; else if (l === 'Q' && !left.includes('U')) v -= 6; else if (PTS[l] >= 8) v -= 2; if (left.indexOf(l) !== i) v -= 2.5; });
  return v - Math.abs(left.filter(l => /^[AEIOU]$/.test(l)).length - left.length * .45) * 2;
}
function botMove(seat, rnd) {
  const r = rnd || Math.random, p = G.players[seat], level = G.opts.nivel;
  const moves = genMoves(G.board, p.rack);
  if (!moves.length) {
    if (G.bag.length >= DATA.rack && r() < .8) { const idx = p.rack.map((l, i) => i).filter(i => p.rack[i] !== '?' && r() < .7); return { type: 'exchange', idx: idx.length ? idx : [0] }; }
    return { type: 'pass' };
  }
  let pick;
  if (level === 'facil' || level === 'medio') {
    const short = level === 'facil' ? moves.filter(m => m.res.words[0].w.length <= 5) : [];
    const s = (short.length ? short : moves).slice().sort((a, b) => a.res.pts - b.res.pts);
    const [lo, hi] = level === 'facil' ? [0, .4] : [.6, .9]; pick = s[Math.floor((lo + r() * (hi - lo)) * s.length)];
  } else {
    const val = m => m.res.pts + (level === 'experto' && G.bag.length ? leaveValue(p.rack, m.tiles) : 0);
    pick = moves.reduce((a, b) => val(b) > val(a) ? b : a);
  }
  return { type: 'play', tiles: pick.tiles.map(t => ({ r: t.r, c: t.c, i: t.i, as: t.b ? t.l : undefined })) };
}

/* ---------- anfitrión por defecto ---------- */
Forja.host.ask('jugada', { seat: a => a[0], validate: (a, v) => whyIllegal(a[0], v) === null, fallback: (a, rnd) => botMove(a[0], rnd) });
Forja.host.ask('reto', { seat: a => a[0], validate: (a, v) => typeof v === 'boolean', fallback: a => (G.opts.nivel === 'dificil' || G.opts.nivel === 'experto') && a[1].words.some(w => !isWord(w.toLowerCase())) });
const H = Forja.host.makeDefault(['turnStart', 'played', 'victory', 'stat', 'sync', 'log', 'fx']);

/* ---------- partida ---------- */
function log(msg, p) { return Forja.log.add(G, H, msg, p); }
function draw(p) { while (p.rack.length < DATA.rack && G.bag.length) p.rack.push(G.bag.pop()); }
function firstPlayer() {   // letra más baja (el comodín gana a la A); empate: se repite entre los empatados
  let who = G.players.map(p => p.i);
  for (let guard = 0; who.length > 1 && guard < 50; guard++) {
    RNG.shuffle(G.bag); const got = who.map((i, k) => ({ i, l: G.bag[k] }));
    const rank = l => l === '?' ? -1 : ORDER.indexOf(l); const best = Math.min(...got.map(g => rank(g.l)));
    log('Sorteo de salida: ' + got.map(g => G.players[g.i].name + ' saca ' + (g.l === '?' ? 'comodín' : g.l)).join(', ') + '.');
    who = got.filter(g => rank(g.l) === best).map(g => g.i);
  }
  return who[0];
}
function newGame(opts) {
  const nivel = DATA.levels.some(l => l[0] === opts.nivel) ? opts.nivel : opts.botsExpertos ? 'experto' : opts.botsFaciles ? 'facil' : 'dificil';
  G = { v: 1, seed: 0, rs: 0, uid: 0, logN: 0, tn: 0, cur: 0, winner: null, winners: [], opts: { reto: !!opts.reto, reloj: opts.reloj1 ? 60 : opts.reloj === true ? 180 : +opts.reloj || 0, nivel }, players: [], board: Array(N * N).fill(null), bag: [], history: [], log: [] };
  Forja.seedState(G, opts.seed);
  opts.players.forEach((pp, i) => { const c = CHAR[pp.ch] || DATA.characters[i % 4]; G.players.push({ i, name: pp.name || ('Jugador ' + (i + 1)), ch: c.id, color: c.color, score: 0, rack: [], passes: 0, turns: 0 }); });
  DATA.tiles.forEach(([l, n]) => { for (let k = 0; k < n; k++) G.bag.push(l); });
  G.cur = firstPlayer(); RNG.shuffle(G.bag);
  G.players.forEach(draw);
  log('Empieza ' + G.players[G.cur].name + '.', G.cur);
  return G;
}
function loadGame(g) { G = g; return G; }

const rackValue = p => p.rack.reduce((a, l) => a + PTS[l], 0);
async function finish(out) {
  const left = G.players.map(rackValue);
  G.players.forEach((p, i) => { p.score -= left[i]; if (left[i]) log(p.name + ' resta ' + left[i] + ' por las fichas que le quedan.', i); });
  if (out != null) { const sum = left.reduce((a, b) => a + b, 0); G.players[out].score += sum; log(G.players[out].name + ' vació su atril y suma ' + sum + '.', out); }
  const best = Math.max(...G.players.map(p => p.score)); G.winners = G.players.filter(p => p.score === best).map(p => p.i); G.winner = G.winners[0];
  log((G.winners.length > 1 ? '¡Victoria compartida: ' : '¡Gana ') + G.winners.map(i => G.players[i].name).join(' y ') + ' con ' + best + ' puntos!', G.winner);
  await H.sync(); await H.victory(G.winner);
}

async function playTurn() {
  const p = G.players[G.cur]; G.tn++; p.turns++;
  await H.turnStart(p.i);
  let a = await H.jugada(p.i, {});
  if (whyIllegal(p.i, a) !== null) a = { type: 'pass' };
  if (a.type === 'pass') { p.passes++; G.history.push({ p: p.i, type: 'pass' }); log(p.name + ' pasa.', p.i); }
  else if (a.type === 'exchange') {
    const out = a.idx.map(i => p.rack[i]); p.rack = p.rack.filter((l, i) => !a.idx.includes(i)); draw(p); G.bag.push(...out); RNG.shuffle(G.bag); draw(p);
    p.passes = 0; G.history.push({ p: p.i, type: 'exchange', n: out.length }); log(p.name + ' cambia ' + out.length + (out.length === 1 ? ' ficha.' : ' fichas.'), p.i);
  } else await playWord(p, resolveTiles(p.rack, a.tiles));
  await H.sync();
  if (!G.bag.length && !p.rack.length) return finish(p.i);
  if (G.players.every(q => q.passes >= 2)) { log('Todos pasaron dos veces seguidas.'); return finish(null); }
  G.cur = (G.cur + 1) % G.players.length;
}

async function playWord(p, tiles) {
  const res = analyze(G.board, tiles), words = res.words.map(w => w.w);
  const placed = tiles.map(t => ({ r: t.r, c: t.c, l: t.l, b: t.b }));
  const used = new Set(tiles.map(t => t.i)), full = p.rack;
  placed.forEach(t => { G.board[t.r * N + t.c] = { l: t.l, b: t.b }; });
  p.rack = full.filter((l, i) => !used.has(i));
  if (G.opts.reto) {
    log(p.name + ' propone ' + words.join(', ') + '.', p.i);
    /* mientras se decide el reto, las fichas retiradas del atril siguen contando en el tablero */
    await H.sync();
    for (let k = 1; k < G.players.length; k++) {
      const q = G.players[(p.i + k) % G.players.length];
      if (!await H.reto(q.i, { by: p.i, words, pts: res.pts })) continue;
      const bad = badWords(res);
      if (bad.length) { placed.forEach(t => { G.board[t.r * N + t.c] = null; }); p.rack = full; G.history.push({ p: p.i, type: 'invalid', words: bad }); log(q.name + ' reta y acierta: ' + bad.join(', ') + ' no existe. ' + p.name + ' retira sus fichas y pierde el turno.', q.i); return; }
      q.score -= DATA.penalty; log(q.name + ' reta, pero las palabras son válidas: pierde ' + DATA.penalty + ' puntos.', q.i); H.stat(q.i); break;
    }
  }
  p.score += res.pts; G.players.forEach(q => { q.passes = 0; });
  draw(p);
  const entry = { p: p.i, type: 'play', tiles: placed, words: res.words, pts: res.pts, bonus: res.bonus };
  G.history.push(entry);
  log(p.name + ' juega ' + words.join(', ') + ' por ' + res.pts + ' puntos' + (res.bonus ? ' (¡usó las 7 fichas!)' : '') + '.', p.i);
  H.stat(p.i); await H.played(entry);
}

function checkInvariants() {
  const errs = [], have = {};
  const add = l => { have[l] = (have[l] || 0) + 1; };
  G.bag.forEach(add); G.players.forEach(p => { p.rack.forEach(add); if (p.rack.length > DATA.rack) errs.push(p.name + ' con atril de más de 7'); });
  G.board.forEach(x => { if (x) add(x.b ? '?' : x.l); });
  ORDER.forEach(l => { if ((have[l] || 0) !== COUNT[l]) errs.push('conservación de fichas ' + l + ': ' + (have[l] || 0)); });
  return errs;
}

/* vista por asiento: bolsa y atriles ajenos solo como cantidad */
function snapshot(g, seat) {
  const blind = a => a.map(() => '');
  return Object.assign({}, g, { seed: 0, rs: 0, bag: blind(g.bag), players: g.players.map(p => p.i === seat || g.winner != null ? p : Object.assign({}, p, { rack: blind(p.rack) })) });
}

Forja.defineGame({
  id: 'forja-letras', name: 'Forja de Letras', players: [2, 4], port: 5431,
  characters: DATA.characters,
  lobbyOptions: [
    { id: 'reto', label: 'Modo desafío', hint: 'No se revisa el diccionario al jugar: los rivales pueden retar. Reto fallido: −10.' },
    { id: 'reloj', label: 'Reloj de 3 minutos por turno', hint: 'Al agotarse, se pasa el turno.' },
    { id: 'reloj1', label: 'Reloj de 1 minuto por turno (rápido)', hint: 'Tiene prioridad sobre el de 3 minutos.' },
    { id: 'botsFaciles', label: 'Bots fáciles' }, { id: 'botsExpertos', label: 'Bots expertos' },
  ],
  newGame, loadGame, getG: () => G, playTurn, checkInvariants, H, DATA,
  analyze, whyIllegal, genMoves, isWord, resolveTiles, cellOf, PREM, PTS, LETTERS,
  net: {
    fire: ['stat', 'sync', 'fx'], timed: ['turnStart', 'played', 'victory'], inter: {}, noop: [], actions: {},
    snapshot,
  },
});
