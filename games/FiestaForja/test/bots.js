'use strict';
// Prueba automática: node test/bots.js  (arranca su propio servidor con relojes acelerados)
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const C = require('../content');
const CUATRO = require('../cuatro');

// Partes en paralelo:  FF_PART=1,2 node test/bots.js   (test/todo.js las corre todas a la vez)
const PARTS = (process.env.FF_PART || '').split(',').filter(Boolean);
const part = n => !PARTS.length || PARTS.includes(String(n));
const PORT = Number(process.env.FF_TEST_PORT) || 5600 + Math.floor(Math.random() * 300);
const DATA = path.join(os.tmpdir(), `ff-test-${process.pid}.json`);
const SCALE = process.env.FF_TIME_SCALE || '0.05';
const BASE = `http://127.0.0.1:${PORT}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
let server, serverLog = '', hostToken = '', tv, checks = 0;
const problems = [];
const ok = (c, msg) => { checks++; if (!c) { problems.push(msg); console.log('  FALLA:', msg); } };

function startServer() {
  server = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT: String(PORT), FF_DATA: DATA, FF_TIME_SCALE: SCALE, FF_NO_OPEN: '1' } });
  server.stdout.on('data', d => { serverLog += d; });
  server.stderr.on('data', d => { serverLog += d; });
  server.on('exit', c => { if (c) { console.log('El servidor se cayó:\n' + serverLog); process.exit(1); } });
  return new Promise(res => { const t = setInterval(() => { if (serverLog.includes('lista')) { clearInterval(t); res(); } }, 50); });
}
async function post(url, body, headers) {
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  return { status: r.status, ...(await r.json()) };
}
const host = data => post('/api/host', data, { 'x-host-token': hostToken });
function sse(url, on) {
  const req = http.get(BASE + url, res => {
    let buf = '';
    res.setEncoding('utf8');
    res.on('data', d => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const block = buf.slice(0, i); buf = buf.slice(i + 2);
        const ev = /^event: (.*)$/m.exec(block), data = /^data: (.*)$/m.exec(block);
        if (ev && data) on(ev[1], JSON.parse(data[1]));
      }
    });
  });
  req.on('error', () => {});
  return { close: () => req.destroy() };
}

/* ---------- Bots ---------- */
let secret = null; // la palabra que ve quien dibuja, para que sus compañeros "adivinen"
const seenHandoff = new Set();
let aloudHits = 0;
const bots = [];
class Bot {
  constructor(name, team) { this.name = name; this.team = team; this.done = new Set(); this.idle = false; this.S = null; this.gone = false; this.errors = 0; }
  async join() {
    const r = await post('/api/join', { name: this.name, emoji: '🦊', team: this.team });
    ok(r.token, `${this.name} no pudo entrar: ${r.error}`);
    this.token = r.token; this.connect(); return this;
  }
  connect() {
    if (this.conn) this.conn.close();
    this.conn = sse('/events?role=phone&t=' + encodeURIComponent(this.token), (ev, s) => {
      if (ev !== 'state') return;
      if (s.gone) { this.gone = true; return; }
      this.S = s;
      this.react().catch(e => problems.push('bot: ' + e.message));
    });
  }
  disconnect() { if (this.conn) this.conn.close(); this.conn = null; }
  act(data) { const t = this.S && this.S.game && this.S.game.turn; return post('/api/act', { token: this.token, as: t ? t.pid : undefined, ...data }); }
  async once(key, fn) {
    if (this.done.has(key)) return;
    this.done.add(key);
    await sleep(10 + Math.random() * 60);
    if (this.conn && !this.idle) await fn();
  }
  async stroke(key) {
    const r = await this.act({ type: 'draw', key, op: 'stroke', i: 1, c: '#e8304f', w: 1, pts: [100, 100, 500, 400, 800, 200] });
    return r.status;
  }
  async react() {
    const S = this.S, g = S.game, me = S.me;
    if (!g || this.idle || S.paused) return;
    const k = [g.id, g.phase, g.ci, g.n, g.k, g.step, g.wn, g.turn && g.turn.pid, g.turn && g.turn.key].join('.');
    if (me.shared) { // celular de equipo: primero "Ya lo tengo", y solo se actúa con turno
      if (g.handoff) { seenHandoff.add(g.type); return this.once(k + '.h', () => this.act({ type: 'ready', key: g.turn.key })); }
      if (!g.turn) return;
    }
    if (g.type === 'telefono' && g.phase === 'work' && g.task && !g.task.done) {
      await this.once(k, async () => {
        const t = g.task;
        if (t.kind === 'draw') { await this.act({ type: 'getCanvas', key: t.key }); await this.stroke(t.key); await this.act({ type: 'submit', key: t.key }); }
        else {
          await this.act({ type: 'draft', key: t.key, text: 'borrador de ' + this.name });
          await this.act({ type: 'submit', key: t.key, text: `Frase de <${this.name}>` });
        }
      });
    } else if (g.type === 'telefono' && g.phase === 'vote' && g.who === 'todos') {
      await this.once(k, () => this.act({ type: 'vote', ci: g.ci, yes: Math.random() < 0.6 }));
    } else if (g.type === 'trazo') {
      if (g.isDrawer && g.phase === 'pick') await this.once(k, () => this.act({ type: 'choose', i: 0 }));
      else if (g.isDrawer && g.phase === 'draw') {
        secret = g.word;
        await this.once(k, async () => {
          await this.stroke(g.key); await this.act({ type: 'draw', key: g.key, op: 'undo' }); await this.stroke(g.key);
        });
      }
      else if (g.judging && g.phase === 'steal') await this.once(k, () => this.act({ type: 'stole', team: g.thieves.length && Math.random() < 0.6 ? g.thieves[0] : null, n: g.n - 1 }));
      else if (g.judging) {
        secret = g.word;
        if (Math.random() < 0.6) await this.once(k, async () => { await sleep(250); if ((await this.act({ type: 'got', n: g.n - 1 })).status === 200) aloudHits++; });
      }
      else if (!g.isDrawer && (g.phase === 'draw' || g.phase === 'steal') && g.who !== 'mira') {
        await this.once(k, async () => {
          await this.act({ type: 'guess', text: 'zzzz' });
          await sleep(100 + Math.random() * 300);
          if (secret && Math.random() < 0.5) await this.act({ type: 'guess', text: secret.toUpperCase() });
        });
      }
    } else if (g.type === 'sabe' && g.phase === 'q' && g.mine === null) {
      await this.once(k, async () => {
        if (g.cards.length && Math.random() < 0.2) await this.act({ type: 'card', card: g.cards[0] });
        const free = [0, 1, 2, 3].filter(i => !(this.S.game.hidden || []).includes(i));
        return this.act({ type: 'answer', n: g.n, i: free[Math.floor(Math.random() * free.length)], dbl: !!(g.dbl && g.dbl.left && Math.random() < 0.3) });
      });
    } else if (g.type === 'robar' || g.type === 'venganza') {
      const mine = g.team === me.team;
      if (g.phase === 'ready' && mine) await this.once(k, () => this.act({ type: 'begin', n: g.n }));
      else if (g.phase === 'choose' && mine) await this.once(k, () => this.act({ type: 'rob', team: g.victims[g.victims.length - 1], n: g.n }));
      else if (g.judging && Math.random() < 0.8) await this.once(k, async () => { await sleep(100); await this.act({ type: 'fallo', ok: Math.random() < 0.6, n: g.n }); });
    } else if (g.type === 'quien' && g.phase === 'clue' && !g.myUsed && !g.solved[me.team]) {
      await this.once(k, () => {
        const item = C.quien.find(q => q.pistas[0] === g.clues[0]);
        const right = item && Math.random() < 0.25 * (g.k + 1);
        return this.act({ type: 'guess', n: g.n, k: g.k, text: right ? item.r.toUpperCase() : 'no sé ' + this.name });
      });
    } else if ((g.type === 'mimica' || g.type === 'director') && (g.isActor || g.judging)) {
      if (g.judging && g.phase === 'steal') return this.once(k, () => this.act({ type: 'stole', team: g.thieves.length ? g.thieves[0] : null, wn: g.wn }));
      if (g.phase === 'ready') await this.once(k, () => this.act({ type: 'begin' }));
      else if (g.judging && g.wn % 5 !== 0) await this.once(k, async () => { await sleep(60); await this.act({ type: Math.random() < 0.7 ? 'got' : 'pass', wn: g.wn }); });
    } else if (g.type === 'cuatro' && g.phase === 'fotos' && !g.solved[me.team]) {
      await this.once(k, async () => {
        await this.act({ type: 'guess', n: g.n, text: 'no sé' });
        await sleep(100 + Math.random() * 400);
        const x = CUATRO.find(y => y.e.join() === g.e.join());
        if (Math.random() < 0.6) await this.act({ type: 'guess', n: g.n, text: x.r.toLowerCase() });
      });
    }
  }
}

/* Un celular para varias personas */
class TeamBot extends Bot {
  constructor(team, names) { super('Equipo ' + team, team); this.names = names; }
  async join() {
    const r = await post('/api/join', { shared: true, team: this.team, names: this.names.map(name => ({ name })) });
    ok(r.token, `celular de equipo ${this.team} no pudo entrar: ${r.error}`);
    this.token = r.token; this.back = r.back; this.connect(); return this;
  }
}

const tvState = () => tv.S;
async function until(fn, ms, label) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (fn()) return true; await sleep(20); }
  ok(false, 'se quedó esperando: ' + label + ' → ' + JSON.stringify(tv.S && tv.S.game && { type: tv.S.game.type, phase: tv.S.game.phase, n: tv.S.game.n, step: tv.S.game.step }));
  return false;
}
function connectTV() {
  if (tv && tv.conn) tv.conn.close();
  tv = { S: null, strokes: 0, seen: new Set(), labels: new Set(), tel: {} };
  const me = tv;
  me.conn = sse('/events?role=tv', (ev, d) => {
    if (ev === 'state') { me.S = d; const tg = d.game; if (tg && tg.type === 'telefono' && tg.phase === 'verdict') { const x = me.tel[tg.id] = me.tel[tg.id] || { chains: tg.chains, rated: new Set() }; x.rated.add(tg.ci); } if (d.game) { me.seen.add(d.game.type + ':' + d.game.phase); if (d.game.who) me.labels.add(d.game.who); } }
    if (ev === 'stroke') me.strokes++;
  });
}
const total = () => tvState().teams.reduce((s, t) => s + t.score, 0);
async function playManual(type, label, extra) {
  const t0 = Date.now();
  const r = await host({ type: 'start', game: type, ...extra });
  ok(r.status === 200, `${label}: no arrancó ${r.error}`);
  await until(() => tvState().game && tvState().game.type === type, 2000, label);
  // en juego manual el álbum avanza con "Siguiente"
  const clicker = setInterval(() => { const g = tvState().game; if (g && g.type === 'telefono' && g.phase === 'reveal') host({ type: 'advance' }); }, 25);
  await until(() => tvState().game && tvState().game.phase === 'end', 120000, label);
  clearInterval(clicker);
  console.log(`  ${label}: ${((Date.now() - t0) / 1000).toFixed(1)}s, puntos [${tvState().teams.map(t => t.score).join(', ')}]`);
  await host({ type: 'lobby' });
}
const GAMES = ['telefono', 'trazo', 'sabe', 'quien', 'mimica', 'cuatro', 'director', 'robar', 'venganza'];

(async () => {
  console.log('Arrancando servidor de prueba en', PORT);
  await startServer();
  const page = await (await fetch(BASE + '/')).text();
  hostToken = /var HOST = '([^']+)'/.exec(page)[1];
  connectTV(); await until(() => tvState(), 2000, 'tv');

  if (part(1)) {
  console.log('1. Seguridad y entradas inválidas');
  ok((await post('/api/host', { type: 'start', game: 'sabe' })).status === 403, 'host sin token aceptado');
  ok((await post('/api/host', { type: 'lobby' }, { 'x-host-token': 'x' })).status === 403, 'token falso aceptado');
  ok((await post('/api/join', '{mal')).status === 400, 'JSON roto');
  ok((await post('/api/join', 'null')).status === 400, 'JSON null');
  ok((await post('/api/join', { name: '   ' })).status === 400, 'nombre vacío');
  await post('/api/join', { name: 'x'.repeat(50000) }).then(r => ok(r.status === 400, 'cuerpo gigante'), () => ok(true));
  ok((await post('/api/act', { token: 'nada', type: 'answer' })).status === 401, 'token de jugador falso');
  ok((await host({ type: 'start', game: 'sabe' })).status === 400, 'arrancó sin jugadores');
  ok((await host({ type: '__proto__' })).status === 400, 'acción rara');
  ok((await host({ type: 'start', game: 'constructor' })).status === 400, 'juego raro');
  ok((await fetch(BASE + '/server.js', { redirect: 'manual' })).status === 302, 'expone server.js');
  ok((await fetch(BASE + '/../fiesta-datos.json', { redirect: 'manual' })).status === 302, 'expone datos');

  console.log('1b. Colores y anulación de trazo');
  {
    const a = await new Bot('Pintor', 0).join(), b = await new Bot('Mirón', 0).join();
    a.idle = b.idle = true;
    await sleep(100);
    await host({ type: 'start', game: 'telefono' }); await host({ type: 'advance' });
    await until(() => a.S.game.task && a.S.game.task.kind === 'draw', 3000, 'turno de dibujo');
    const key = a.S.game.task.key;
    const line = (i, c) => a.act({ type: 'draw', key, op: 'stroke', i, c, w: 1, pts: [1, 1, 9, 9] });
    ok((await line(1, '#A1b2C3')).status === 200, 'rechazó un color hex');
    for (const bad of ['red', '#fff', '#12345g', 3, null, '#000000;x', ['#000000']]) ok((await line(2, bad)).status === 400, 'aceptó color ' + JSON.stringify(bad));
    await line(3, '#000000');
    await a.act({ type: 'draw', key, op: 'cancel', i: 99 });
    ok((await a.act({ type: 'getCanvas', key })).mine.length === 2, 'anular otro id borró trazos');
    await a.act({ type: 'draw', key, op: 'cancel', i: 3 });
    const mine = (await a.act({ type: 'getCanvas', key })).mine;
    ok(mine.length === 1 && mine[0].i === 1, 'no anuló el trazo en curso');
    await host({ type: 'lobby' });
    for (const x of [a, b]) { await host({ type: 'kick', id: x.S.me.id }); x.disconnect(); }
  }
  console.log('1c. Signos, tildes, espacios y artículos no cuentan');
  {
    process.env.FF_DATA = DATA + '.unidad';
    const { judge, nameKey } = require('../server');
    const same = [['¡El pato, Donald!', 'pato donald'], ['Spider-Man', 'spiderman'], ['spider man', 'Spider-Man'], ['  ¿LA   Jirafa?  ', 'jirafa'],
      ['pinguino', 'Pingüino'], ['bunuelo', 'Buñuelo'], ['"Simón" (Bolívar).', 'simon bolivar'], ['elpato', 'El pato'], ['un icornio', 'unicornio'],
      ['árbol de navidad', 'ArbolDeNavidad'], ["oso-perezoso;:'", 'Oso perezoso'], ['las   tijeras!!!', 'tijeras']];
    for (const [a, b] of same) { ok(judge(a, [b]) === 'yes', `debía aceptar ${a} = ${b}`); ok(judge(b, [a]) === 'yes', `debía aceptar ${b} = ${a}`); }
    for (const [a, b] of [['gato', 'pato'], ['¡!¿?', 'pato'], ['', 'pato'], ['el', 'elefante'], ['casa', 'camisa']]) ok(judge(a, [b]) !== 'yes', `no debía aceptar ${a} = ${b}`);
    ok(nameKey('José-María!') === nameKey('jose maria'), 'nombres equivalentes');
    ok(nameKey('⭐') !== nameKey('🎄'), 'nombres de solo símbolos no se mezclan');
    const uno = await new Bot('José María', 0).join(); uno.idle = true; await sleep(100);
    const dos = await new Bot('jose-maria!', 0).join(); dos.idle = true; await sleep(100);
    ok(dos.S.me.name === 'jose-maria! 2', 'nombre repetido sin numerar: ' + dos.S.me.name);
    await host({ type: 'start', game: 'quien', slow: true }); await host({ type: 'advance' });
    await until(() => uno.S.game && uno.S.game.phase === 'clue', 2000, 'pista');
    // varios personajes comparten la primera pista ("Nací en Medellín"): se busca uno que no
    const alike = () => C.quien.filter(q => q.pistas[0] === uno.S.game.clues[0]).length > 1;
    while (alike()) { const n = uno.S.game.n; await host({ type: 'skip' }); await until(() => uno.S.game.n !== n, 2000, 'otro personaje'); }
    const it = C.quien.find(q => q.pistas[0] === uno.S.game.clues[0] && q.cat === uno.S.game.cat);
    ok((await uno.act({ type: 'guess', n: uno.S.game.n, k: uno.S.game.k, text: '¿¡...!?' })).status === 400, 'gastó el intento con solo signos');
    const messy = ('¡' + it.r.toUpperCase().split(' ').join(' - ') + '!').slice(0, 40);
    const rm = await uno.act({ type: 'guess', n: uno.S.game.n, k: uno.S.game.k, text: messy });
    ok(rm.verdict === 'yes', 'rechazó ' + messy + ' ' + (rm.error || ''));
    await host({ type: 'lobby' });
    for (const x of [uno, dos]) { await host({ type: 'kick', id: x.S.me.id }); x.disconnect(); }
    await host({ type: 'resetScores' });
  }
  console.log('1d. Teléfono roto: cadenas, secretos y votación');
  {
    const P = [];
    const team = [0, 0, 0, 0, 0, 0, 1, 1, 2];
    for (let i = 0; i < team.length; i++) { const b = await new Bot('Cad' + i, team[i]).join(); b.idle = true; P.push(b); }
    await sleep(150);
    await host({ type: 'start', game: 'telefono' }); await host({ type: 'advance' });
    const G = b => b.S.game;
    const atStep = s => until(() => tvState().game.phase === 'work' && tvState().game.step === s && P.every(b => G(b) && G(b).step === s), 3000, 'paso ' + s);
    const owner = {}, holds = P.map(() => []); // cadena de cada tarea
    const chainOf = key => key.split('.')[2];
    let mark = 0; const prevDraw = {}, phrase = {};
    await atStep(1);
    for (let s = 1; s <= 6; s++) {
      await atStep(s);
      const busy = P.filter(b => G(b).task);
      ok(busy.length === (s === 1 ? 6 : s === 2 ? 8 : s === 3 ? 8 : 6), `paso ${s}: ${busy.length} personas con tarea`);
      ok(!G(P[8]).task && G(P[8]).alone === true, 'el equipo de una persona debe solo mirar');
      for (const b of busy) {
        const i = P.indexOf(b), t = G(b).task, c = chainOf(t.key);
        ok(!holds[i].includes(c), 'repitió cadena'); holds[i].push(c);
        if (t.kind === 'write') {
          ok(t.ideas.length === 3, 'deben ser 3 frases sugeridas');
          phrase[c] = 'Secreto ' + c; owner[c] = i;
          await b.act({ type: 'submit', key: t.key, text: phrase[c] });
        } else if (t.kind === 'draw') {
          const got = await b.act({ type: 'getCanvas', key: t.key });
          if (prevDraw[c] === undefined) ok(!!t.text, 'el primer dibujante no tiene frase');
          else {
            ok(t.text === null && !JSON.stringify(b.S).includes('Secreto'), 'un copiador vio la frase');
            ok(got.prompt.length === 1 && got.prompt[0].i === prevDraw[c], 'no recibió solo el dibujo anterior');
          }
          const n = ++mark;
          await b.act({ type: 'draw', key: t.key, op: 'stroke', i: n, c: '#000000', w: 1, pts: [n, n, 50, 50] });
          await b.act({ type: 'submit', key: t.key });
          prevDraw[c] = n;
        } else {
          ok(!JSON.stringify(b.S).includes('Secreto ') && owner[c] !== i, 'quien adivina conocía la frase');
          const g2 = await b.act({ type: 'getCanvas', key: t.key });
          ok(g2.prompt.length === 1 && g2.prompt[0].i === prevDraw[c], 'el último no vio el dibujo anterior');
          // parejas: una acierta exacto; del equipo de seis todos fallan
          await b.act({ type: 'submit', key: t.key, text: 'respuesta distinta ' + c });
        }
      }
    }
    // revisión: la frase no aparece hasta el final, y los otros equipos votan
    const click = async () => { const b = tvState().game; await host({ type: 'advance' }); await until(() => { const a = tvState().game; return a.phase !== b.phase || a.si !== b.si || a.ci !== b.ci; }, 2000, 'avanzar'); };
    const verdicts = [];
    for (let ci = 0; ci < 8; ci++) {
      await until(() => tvState().game.phase === 'reveal' && tvState().game.ci === ci, 3000, 'cadena ' + ci);
      while (tvState().game.phase === 'reveal') {
        const g = tvState().game;
        ok(g.si === g.len - 1 ? !!g.original : !g.original && !(g.shown || []).some(x => x.kind === 'write'), 'la frase se vio antes de tiempo');
        await click();
      }
      const g = tvState().game;
      ok(g.phase === 'vote', 'no pidió voto');
      const mine = P.filter((_, i) => team[i] === g.team), others = P.filter((_, i) => team[i] !== g.team);
      await until(() => others.every(b => G(b).phase === 'vote' && G(b).ci === ci), 2000, 'voto en celulares');
      ok((await mine[0].act({ type: 'vote', ci, yes: true })).status === 400, 'votó por su equipo');
      const yes = ci % 3 === 0 ? others.length : ci % 3 === 1 ? Math.floor(others.length / 2) : 0; // todos sí, empate o mitad, todos no
      const before = tvState().teams[g.team].score;
      for (let k = 0; k < others.length; k++) await others[k].act({ type: 'vote', ci, yes: k < yes });
      await until(() => tvState().game.phase === 'verdict', 2000, 'veredicto');
      const r = tvState().game.result;
      ok(r.ok === (yes >= others.length - yes), `veredicto malo: ${yes} de ${others.length} → ${r.ok}`);
      ok(tvState().teams[g.team].score - before === (r.ok ? Math.round(600 / (g.team === 0 ? 6 : 2)) : 0), 'puntos de la frase: ' + r.pts);
      verdicts.push(r.ok);
      await host({ type: 'advance' });
    }
    await until(() => tvState().game.phase === 'end', 3000, 'fin teléfono');
    ok(verdicts.length === 8, 'se calificaron ' + verdicts.length + ' de 8 cadenas');
    ok(verdicts.includes(true) && verdicts.includes(false), 'veredictos variados');
    await host({ type: 'lobby' }); await host({ type: 'resetScores' });
    // respuesta exacta: cuenta sola, sin votar (ignora tildes y signos)
    for (const b of P.splice(2)) { await host({ type: 'kick', id: b.S.me.id }); b.disconnect(); }
    await sleep(100);
    await host({ type: 'start', game: 'telefono' }); await host({ type: 'advance' });
    await until(() => P.every(b => G(b) && G(b).task && G(b).task.kind === 'draw'), 3000, 'pareja: dibuja');
    const sys = P.map(b => G(b).task.text);
    ok(sys[0] && sys[1] && sys[0] !== sys[1], 'pareja sin frase del juego');
    for (const b of P) await b.act({ type: 'submit', key: G(b).task.key });
    await until(() => P.every(b => G(b).task && G(b).task.kind === 'describe'), 3000, 'pareja: adivina');
    ok(P.every(b => G(b).task.text === null), 'la pareja vio frase al adivinar');
    // cada quien adivina la frase que dibujó el otro
    for (let i = 0; i < 2; i++) await P[i].act({ type: 'submit', key: G(P[i]).task.key, text: '¡' + sys[1 - i].toUpperCase() + '!' });
    await until(() => tvState().game.phase === 'reveal', 3000, 'revisión pareja');
    for (let i = 0; i < 3; i++) await click();
    ok(tvState().game.phase === 'verdict' && tvState().game.result.auto === 'exacto', 'respuesta exacta no contó sola');
    await host({ type: 'lobby' });
    for (const b of P) { await host({ type: 'kick', id: b.S.me.id }); b.disconnect(); }
    await host({ type: 'resetScores' });
  }
  console.log('1f. Sabelotodo: racha y multiplicador');
  {
    const P = [];
    for (let i = 0; i < 4; i++) { const b = await new Bot('Racha' + i, i < 3 ? 0 : 1).join(); b.idle = true; P.push(b); }
    await sleep(150);
    const X = [1, 1.5, 2, 3, 3];
    for (let round = 0; round < 2; round++) { // la segunda ronda debe empezar de cero
      await host({ type: 'start', game: 'sabe', slow: true, questions: 8 }); await host({ type: 'advance' });
      // equipo 0: cinco bien (con uno de tres fallando), una mal, y otra bien
      for (let n = 0; n < (round ? 1 : 7); n++) {
        await until(() => tvState().game.phase === 'q' && tvState().game.n === n && P.every(b => b.S.game.n === n && b.S.game.phase === 'q'), 3000, 'pregunta ' + n);
        const q = C.trivia.find(t => t[0] === P[0].S.game.q), right = P[0].S.game.options.indexOf(q[1]), wrong = (right + 1) % 4;
        const before = tvState().teams[0].score;
        for (let i = 0; i < 3; i++) await P[i].act({ type: 'answer', n, i: n === 5 ? (i ? wrong : right) : (i === 2 ? wrong : right) });
        await P[3].act({ type: 'answer', n, i: wrong });
        await until(() => tvState().game.phase === 'r', 3000, 'resultado ' + n);
        const g = tvState().game, run = n < 5 ? n + 1 : n === 5 ? 0 : 1;
        const want = n < 5 ? X[n] : 1;
        ok(g.streak[0] === run && g.mult[0] === want && g.streak[1] === 0, `racha mal en ${n}: ${g.streak} x${g.mult}`);
        const gain = tvState().teams[0].score - before;
        const top = Math.round((n === 5 ? 34 : 67) * want);
        ok(gain === g.gain[0] && gain <= top && gain >= (n === 5 ? 16 : 33) * want, `puntos con racha en ${n}: ${gain} (x${want})`);
        await host({ type: 'advance' });
      }
      await host({ type: 'lobby' });
    }
    for (const b of P) { await host({ type: 'kick', id: b.S.me.id }); b.disconnect(); }
    await host({ type: 'resetScores' });
  }
  console.log('1e. Mímica: juzga el equipo rival, nunca el propio');
  {
    const P = [];
    for (let i = 0; i < 6; i++) { const b = await new Bot('Juez' + i, i % 3).join(); b.idle = true; P.push(b); }
    await sleep(150);
    await host({ type: 'start', game: 'mimica', rounds: 2 }); await host({ type: 'advance' });
    const actor = () => P.find(b => b.S.game && b.S.game.isActor);
    const judges = new Set();
    for (let turn = 0; turn < 3; turn++) {
      await until(() => tvState().game.phase === 'ready' && actor(), 2000, 'turno de mímica');
      const a = actor();
      await a.act({ type: 'begin' });
      await until(() => a.S.game.phase === 'act' && a.S.game.word, 2000, 'actuando');
      const t = a.S.game.team, j = tvState().game.judge;
      judges.add(j);
      ok(j !== t && j !== null, 'juez del mismo equipo');
      const judge = P.find(b => b.team === j), mate = P.find(b => b.team === t && b !== a), third = P.find(b => b.team !== t && b.team !== j);
      await until(() => judge.S.game.judging && judge.S.game.word === a.S.game.word, 2000, 'el juez ve la palabra');
      ok(!mate.S.game.word && !third.S.game.word && !tvState().game.word && !a.S.game.judging, 'la palabra se ve donde no debe');
      for (const b of [a, mate, third]) ok((await b.act({ type: 'got', wn: a.S.game.wn })).status === 400, 'calificó quien no debía');
      const before = tvState().teams[t].score, wn = judge.S.game.wn;
      ok((await judge.act({ type: 'got', wn })).status === 200, 'el juez no pudo aprobar');
      ok((await judge.act({ type: 'got', wn })).status === 400, 'aprobó dos veces la misma');
      await until(() => tvState().teams[t].score === before + 100, 2000, 'puntos de mímica');
      // el celular del juez se bloquea o recarga: al volver sigue siendo el juez
      const squad = P.filter(b => b.team === j); squad.forEach(b => b.disconnect());
      await until(() => tvState().game.hostJudge === true, 2000, 'juez desconectado');
      squad.forEach(b => { b.S = null; b.connect(); });
      await until(() => tvState().game.hostJudge === false && squad.every(b => b.S && b.S.game.judging && b.S.game.word), 2000, 'el juez vuelve con su botón');
      ok(tvState().game.judge === j, 'cambió el juez al desconectarse un momento');
      const thief = P.filter(b => b.team !== t && b.team !== j), mine = () => tvState().teams[third.team].score;
      ok(String(tvState().game.thieves) === String([third.team]), 'quién puede robar: ' + tvState().game.thieves);
      await host({ type: 'advance' }); // se acaba el tiempo
      await until(() => tvState().game.phase === 'steal' && judge.S.game.phase === 'steal' && judge.S.game.judging, 2000, 'robo en mímica');
      ok(!thief[0].S.game.word && !mate.S.game.word && !tvState().game.word, 'la palabra se vio durante el robo');
      ok((await third.act({ type: 'stole', team: third.team, wn: judge.S.game.wn })).status === 400, 'se aprobó su propio robo');
      ok((await judge.act({ type: 'stole', team: t, wn: judge.S.game.wn })).status === 400, 'robó el que actuaba');
      const had = mine();
      ok((await judge.act({ type: 'stole', team: third.team, wn: judge.S.game.wn })).status === 200, 'no pudo marcar el robo');
      await until(() => tvState().game.phase === 'result' && mine() === had + 100, 2000, 'puntos del robo en mímica');
      await host({ type: 'advance' });
    }
    // sin rivales conectados juzga el anfitrión; con 2 equipos no hay robo
    await host({ type: 'lobby' }); await host({ type: 'kick', id: P[2].S.me.id }); await host({ type: 'kick', id: P[5].S.me.id });
    P[2].disconnect(); P[5].disconnect();
    await host({ type: 'teams', n: 2 }); await sleep(100);
    {
      const Q = [P[0], P[1], P[3], P[4]];
      await host({ type: 'start', game: 'mimica' }); await host({ type: 'advance' });
      await until(() => tvState().game.phase === 'ready' && Q.some(b => b.S.game && b.S.game.isActor), 2000, 'turno con dos equipos');
      const a = Q.find(b => b.S.game.isActor), t = a.S.game.team;
      await a.act({ type: 'begin' });
      await until(() => tvState().game.phase === 'act', 2000, 'actuando');
      ok(!tvState().game.thieves.length, 'con 2 equipos no hay robo');
      const off = Q.filter(b => b.team !== t); off.forEach(b => b.disconnect());
      await until(() => tvState().game.hostJudge === true, 2000, 'juzga el anfitrión');
      const before = tvState().teams[t].score;
      ok((await host({ type: 'judge', ok: true })).status === 200, 'el anfitrión no pudo juzgar');
      await until(() => tvState().teams[t].score === before + 100, 2000, 'puntos con juez anfitrión');
      off.forEach(b => b.connect()); await sleep(150);
      await host({ type: 'advance' });
      ok(tvState().game.phase === 'result' || (await until(() => tvState().game.phase === 'result', 1000, 'sin robo')), 'no debía haber robo');
    }
    ok(judges.size > 1, 'el juez no rota');
    await host({ type: 'lobby' });
    for (const b of [P[0], P[1], P[3], P[4]]) { await host({ type: 'kick', id: b.S.me.id }); b.disconnect(); }
    await host({ type: 'teams', n: 4 }); await host({ type: 'resetScores' });
  }
  }
  console.log('2. 16 jugadores, todos los juegos');
  for (let i = 0; i < 16; i++) bots.push(await new Bot('Bot' + i, i % 4).join());
  await until(() => tvState().players.filter(p => p.on).length === 16, 3000, '16 conectados');
  if (part(2)) {
  for (const g of GAMES) await playManual(g, g);
  await playManual('trazo', 'trazo escribiendo', { typing: true });
  ok(total() > 0, 'nadie sumó puntos');
  ok(tv.strokes > 0, 'la TV no recibió trazos en vivo');
  ['todos', 'equipo', 'mira'].forEach(l => ok(tv.labels.has(l), 'nunca apareció la etiqueta ' + l));
  ['telefono:vote', 'telefono:reveal', 'trazo:steal', 'quien:clue', 'mimica:act', 'cuatro:fotos', 'cuatro:r', 'director:act', 'director:result'].forEach(x => ok(tv.seen.has(x) || x === 'trazo:steal', 'fase no vista ' + x));

  }
  if (part(3)) {
  console.log('3. Controles del anfitrión: pausa, +tiempo, saltar, expulsar, reconectar, entrar tarde');
  await host({ type: 'start', game: 'sabe' });
  bots.forEach(b => { b.idle = true; });
  await host({ type: 'advance' });
  await until(() => tvState().game.phase === 'q', 2000, 'pregunta');
  await host({ type: 'pause' });
  await until(() => tvState().paused, 1000, 'pausa');
  const left = tvState().timer.left;
  ok((await bots[0].act({ type: 'answer', n: 0, i: 0 })).status === 400, 'aceptó respuesta en pausa');
  await sleep(1500);
  ok(tvState().game.phase === 'q' && tvState().paused, 'el reloj siguió en pausa');
  await host({ type: 'addtime' });
  await until(() => tvState().timer.left > left, 1000, '+20 s');
  await host({ type: 'pause' });
  await until(() => !tvState().paused && tvState().timer.end, 1000, 'reanudar');
  await host({ type: 'skip' });
  await until(() => tvState().game.n === 1, 1000, 'saltar pregunta');
  const before = tvState().teams[0].score;
  await host({ type: 'score', team: 0, delta: 50 });
  await until(() => tvState().teams[0].score === before + 50, 1000, 'ajustar puntos');
  const late = await new Bot('Tarde', 1).join(); bots.push(late);
  await until(() => late.S && late.S.game && late.S.game.phase === 'q', 2000, 'el que entra tarde ve la pregunta');
  bots[3].disconnect(); await sleep(100); bots[3].S = null; bots[3].connect();
  await until(() => bots[3].S && bots[3].S.me.name === 'Bot3', 2000, 'reconexión con token');
  await host({ type: 'kick', id: bots[5].S.me.id });
  await until(() => bots[5].gone, 2000, 'expulsado');
  ok((await bots[5].act({ type: 'answer', n: 1, i: 0 })).status === 401, 'el expulsado sigue jugando');
  bots[5].disconnect(); bots.splice(5, 1);
  await host({ type: 'lobby' });
  bots.forEach(b => { b.idle = false; });

  }
  if (part(4)) {
  console.log('4. Nadie responde (todo por tiempo)');
  bots.forEach(b => { b.idle = true; });
  for (const g of GAMES) await playManual(g, g + ' sin respuestas');
  bots.forEach(b => { b.idle = false; });

  }
  if (part(5)) {
  console.log('5. Desconexiones en plena partida');
  for (const g of GAMES) {
    await host({ type: 'start', game: g }); await host({ type: 'advance' });
    await sleep(150);
    const off = bots.filter((_, i) => i % 3 === 0);
    off.forEach(b => b.disconnect());
    const clicker = setInterval(() => { const s = tvState().game; if (s && s.type === 'telefono' && s.phase === 'reveal') host({ type: 'advance' }); }, 25);
    await until(() => tvState().game && tvState().game.phase === 'end', 120000, g + ' con desconexiones');
    clearInterval(clicker);
    off.forEach(b => b.connect()); await sleep(100);
    await host({ type: 'lobby' });
    console.log('  ' + g + ': terminó');
  }

  }
  if (part(6)) {
  console.log('6. Equipos disparejos (tamaños 9, 4, 2, 1, 0) y de 1 y 2');
  const ids = () => tvState().players.map(p => p.id);
  await host({ type: 'teams', n: 5 });
  await sleep(50);
  let list = ids();
  for (let i = 0; i < list.length; i++) await host({ type: 'move', id: list[i], team: i < 9 ? 0 : i < 13 ? 1 : i < 15 ? 2 : 3 });
  for (const g of GAMES) await playManual(g, g + ' disparejo', { rounds: 2 });
  const keep = bots.splice(3);
  for (const b of keep) { const p = b.S.me.id; b.disconnect(); await host({ type: 'kick', id: p }); }
  await host({ type: 'teams', n: 2 }); await sleep(50);
  list = ids();
  ok(list.length === 3, 'deberían quedar 3');
  await host({ type: 'move', id: list[0], team: 0 }); await host({ type: 'move', id: list[1], team: 1 }); await host({ type: 'move', id: list[2], team: 1 });
  for (const g of GAMES) await playManual(g, g + ' 1 contra 2');
  bots.splice(1).forEach(b => b.disconnect()); await sleep(200);
  for (const g of GAMES) await playManual(g, g + ' un solo conectado');

  }
  console.log('7. Noche completa automática (sin clics del anfitrión)');
  for (const b of bots) b.disconnect();
  bots.length = 0;
  await host({ type: 'newNight' });
  await host({ type: 'teams', n: 4 });
  for (let i = 0; i < 16; i++) bots.push(await new Bot('Fam' + i, i % 4).join());
  await sleep(100);
  await host({ type: 'balance' });
  for (const minutes of [30, 60, 90].filter(m => part(7) || part('7.' + m))) {
    const t0 = Date.now(), order = [], extras = new Set();
    tv.seen.clear(); tv.tel = {};
    ok((await host({ type: 'night', minutes })).status === 200, 'no arrancó la noche');
    await until(() => { const g = tvState().game; if (g && g.night && g.night.extra) { if (g.phase === 'intro') extras.add(g.id + g.type); } else if (g && g.night && order[g.night.n - 1] !== g.type) order[g.night.n - 1] = g.type; return g && g.phase === 'podium'; }, 400000, 'podio ' + minutes);
    console.log(`  ${minutes} min: ${order.join(' > ')} → podio en ${((Date.now() - t0) / 1000).toFixed(0)}s (acelerado)`);
    ok(order.length === ({ 30: 6, 60: 8, 90: 11 })[minutes] && !order.includes('robar') && !order.includes('venganza'), 'faltaron juegos en ' + minutes);
    console.log('  sorpresas: ' + [...extras].map(x => x.replace(/\d+/, '')).join(', '));
    ok(minutes === 30 || extras.size > 0, 'no salió ninguna sorpresa en ' + minutes); // sin salir llegaría a 100%
    const tel = Object.values(tv.tel);
    ok(tel.length === ({ 30: 1, 60: 1, 90: 2 })[minutes] && tel.every(x => x.chains === 16 && x.rated.size === x.chains), 'no se calificaron todas las cadenas: ' + tel.map(x => x.rated.size + '/' + x.chains).join(' '));
    await host({ type: 'lobby' });
  }

  if (part(8)) {
  console.log('8. Reinicio del servidor a mitad de la noche');
  await host({ type: 'night', minutes: 30 });
  await host({ type: 'skip' });
  await sleep(600);
  const snap = { scores: tvState().teams.map(t => t.score).join(), players: tvState().players.length };
  server.kill('SIGTERM'); await sleep(400);
  serverLog += '\n--- reinicio ---\n';
  const prev = serverLog; serverLog = ''; await startServer(); serverLog = prev + serverLog;
  connectTV(); await until(() => tvState(), 2000, 'tv tras reinicio');
  ok(tvState().players.length === snap.players, 'se perdieron jugadores');
  ok(tvState().teams.map(t => t.score).join() === snap.scores, 'se perdieron puntos');
  ok(tvState().night && tvState().night.i === 1, 'se perdió el avance de la noche');
  bots.forEach(b => b.connect());
  await sleep(300);
  ok((await host({ type: 'resume' })).status === 200, 'no se pudo continuar');
  await until(() => tvState().game && tvState().game.night && tvState().game.night.n === 2, 2000, 'continúa en el juego 2');

  }
  if (part(9))
  {
    console.log('9. Un celular por equipo (equipos mezclados)');
    for (const b of bots) b.disconnect();
    bots.length = 0;
    await host({ type: 'newNight' }); await host({ type: 'lobby' });
    ok((await post('/api/join', { shared: true, team: 0, names: [] })).status === 400, 'celular de equipo sin nombres');
    ok((await post('/api/join', { shared: true, team: 0, names: [{ name: '  ' }] })).status === 400, 'celular de equipo con nombre vacío');
    const A = await new TeamBot(0, ['Rosa', 'Camilo', 'Germán']).join();
    A.idle = true;
    const solo = [];
    for (let i = 0; i < 3; i++) { const b = await new Bot('Solo' + i, 1).join(); b.idle = true; solo.push(b); bots.push(b); }
    bots.push(A);
    await until(() => A.S && A.S.roster && A.S.roster.length === 3, 2000, 'lista del celular');
    await until(() => tvState().players.length === 6 && tvState().players.filter(p => p.dev && p.on).length === 3, 2000, 'integrantes como jugadores conectados');

    // lista: agregar, quitar (celular y TV) y nombres repetidos
    ok((await A.act({ type: 'roster', name: 'rosa' })).status === 200, 'agregar desde el celular');
    await until(() => A.S.roster.length === 4, 2000, 'agregado');
    ok(A.S.roster[3].name === 'rosa 2', 'nombre repetido en el mismo celular: ' + A.S.roster[3].name);
    ok((await A.act({ type: 'roster', remove: solo[0].S.me.id })).status === 400, 'quitó a alguien de otro celular');
    await A.act({ type: 'roster', remove: A.S.roster[3].id });
    const dev = tvState().devices[0].id;
    ok((await host({ type: 'addMember', id: dev, name: 'Desde TV' })).status === 200, 'agregar desde la TV');
    await until(() => A.S.roster.length === 4, 2000, 'agregado desde TV');
    await host({ type: 'kick', id: A.S.roster[3].id });
    await until(() => A.S.roster.length === 3 && !A.gone, 2000, 'quitado desde TV sin sacar el celular');

    // modo para todos, repartir sin separar el celular
    await host({ type: 'sharedMode', on: true });
    ok((await (await fetch(BASE + '/api/info')).json()).shared === true, 'modo para todos no llegó a los celulares');
    await host({ type: 'sharedMode', on: false });
    await host({ type: 'teams', n: 2 }); await host({ type: 'balance' }); await sleep(100);
    ok(new Set(tvState().players.filter(p => p.dev).map(p => p.team)).size === 1, 'repartir separó el celular');
    ok(tvState().devices[0].team === tvState().players.find(p => p.dev).team, 'equipo del celular distinto al de su gente');
    const sizes = [0, 1].map(t => tvState().players.filter(p => p.team === t).length);
    ok(sizes[0] === 3 && sizes[1] === 3, 'reparto disparejo ' + sizes);
    // nombre del equipo: propio, desde el celular; ni vacío, ni repetido, ni en pleno juego
    ok((await A.act({ type: 'teamName', name: '  Los   Primos ' })).status === 200, 'no cambió el nombre');
    await until(() => tvState().teams.some(t => t.name === 'Los Primos'), 1000, 'nombre en la TV');
    ok((await A.act({ type: 'teamName', name: '   ' })).status === 400, 'nombre vacío de equipo');
    ok((await host({ type: 'rename', team: tvState().teams.find(t => t.name !== 'Los Primos').i, name: 'los primos' })).status === 400, 'nombre de equipo repetido');
    ok((await host({ type: 'rename', team: 9, name: 'X' })).status === 400, 'equipo raro');
    await A.act({ type: 'team', team: 0 });
    for (const b of solo) await b.act({ type: 'team', team: 1 });
    await sleep(100);

    // teléfono roto: secreto oculto, turnos seguidos y tiempo multiplicado
    await host({ type: 'start', game: 'telefono' }); await host({ type: 'advance' });
    await until(() => A.S.game && A.S.game.handoff, 2000, 'aviso de pasar el celular');
    ok(tvState().timer.dur > 3000 * 2.5 * Number(SCALE) / 0.05, 'no multiplicó el tiempo: ' + tvState().timer.dur);
    ok(!A.S.game.task && !A.S.game.options, 'el aviso trae datos secretos');
    const first = A.S.game.turn;
    const key0 = `${A.S.game.id}.0.c0-0`;
    ok((await A.act({ type: 'submit', key: first.key, text: 'sin confirmar' })).status === 400, 'actuó sin "Ya lo tengo"');
    ok((await A.act({ type: 'ready', key: key0 + 'x' })).status === 400, 'confirmó un turno que no es');
    const done = [];
    for (let i = 0; i < 3; i++) {
      await until(() => A.S.game.handoff && !done.includes(A.S.game.turn.pid), 2000, 'turno ' + (i + 1));
      const t = A.S.game.turn; done.push(t.pid);
      await A.act({ type: 'ready', key: t.key });
      await until(() => A.S.game.task && A.S.game.turn.pid === t.pid, 2000, 'tarea ' + (i + 1));
      ok(!A.S.game.task.draft, 'el texto de la persona anterior sigue ahí');
      ok((await A.act({ type: 'submit', key: A.S.game.task.key, text: 'x', as: done[i - 1] || 'p0' })).status === 400, 'actuó a nombre de otro');
      await A.act({ type: 'submit', key: A.S.game.task.key, text: 'Frase ' + i });
    }
    for (const b of solo) await b.act({ type: 'submit', key: b.S.game.task.key, text: 'Frase sola' });
    await until(() => tvState().game.step === 2 && A.S.game.handoff, 3000, 'paso de dibujo');
    await A.act({ type: 'ready', key: A.S.game.turn.key });
    await until(() => A.S.game.task && A.S.game.task.kind === 'draw', 2000, 'dibujo');
    ok(!!A.S.game.task.text, 'el segundo paso no recibió la frase');
    const k1 = A.S.game.task.key, p1 = A.S.game.turn.pid;
    await A.stroke(k1); await A.act({ type: 'submit', key: k1 });
    await until(() => A.S.game.handoff && A.S.game.turn.pid !== p1, 2000, 'siguiente dibujante');
    await A.act({ type: 'ready', key: A.S.game.turn.key });
    await until(() => A.S.game.task && A.S.game.task.key !== k1, 2000, 'otro lienzo');
    ok((await A.act({ type: 'getCanvas', key: A.S.game.task.key })).mine.length === 0, 'el lienzo no quedó en blanco');
    // voto: uno solo por el celular, vale por sus 3 personas
    await host({ type: 'advance' }); // último paso: los individuales escriben qué ven
    await until(() => solo.every(b => b.S.game.task && b.S.game.task.kind === 'describe'), 3000, 'último paso');
    for (const b of solo) await b.act({ type: 'submit', key: b.S.game.task.key, text: 'otra cosa' });
    for (let i = 0; i < 60 && tvState().game.phase !== 'vote'; i++) { await host({ type: 'advance' }); await sleep(20); }
    await until(() => tvState().game.phase === 'vote', 2000, 'voto');
    for (let i = 0; i < 10 && tvState().game.team === 0; i++) { await host({ type: 'skip' }); for (let j = 0; j < 8 && tvState().game.phase !== 'vote'; j++) { await host({ type: 'advance' }); await sleep(20); } }
    await until(() => A.S.game.phase === 'vote' && A.S.game.turn, 2000, 'voto del celular');
    ok(!A.S.game.handoff, 'el voto de equipo no necesita aviso');
    await A.act({ type: 'vote', ci: A.S.game.ci, yes: true });
    await until(() => tvState().game.result && tvState().game.result.yes === 3, 2000, 'voto cuenta por 3');
    await host({ type: 'lobby' });

    // trazo: el celular compartido dibuja, adivinan en voz alta
    await host({ type: 'resetScores' });
    let tries = 0;
    do { await host({ type: 'lobby' }); await host({ type: 'start', game: 'trazo' }); await host({ type: 'advance' }); await sleep(120); }
    while (!(A.S.game && A.S.game.handoff) && ++tries < 30);
    ok(A.S.game.handoff && !A.S.game.choices && !A.S.game.word, 'el dibujante compartido ve la palabra antes de confirmar');
    ok((await A.act({ type: 'choose', i: 0 })).status === 400, 'escogió sin confirmar');
    await A.act({ type: 'ready', key: A.S.game.turn.key });
    await until(() => A.S.game.choices, 2000, 'opciones');
    await A.act({ type: 'choose', i: 0 });
    await until(() => A.S.game.phase === 'draw' && A.S.game.word, 2000, 'dibujando');
    ok(A.S.game.aloud === true, 'debía ser en voz alta');
    ok((await A.act({ type: 'got', n: A.S.game.n - 1 })).status === 400, 'el equipo que dibuja se calificó solo');
    await until(() => solo[0].S.game.judging && solo[0].S.game.word === A.S.game.word, 2000, 'juez rival ve la palabra');
    ok((await solo[0].act({ type: 'guess', text: A.S.game.word })).status === 400, 'el juez adivinó');
    ok((await host({ type: 'judge', ok: true })).status === 400, 'el anfitrión juzgó habiendo rival');
    ok((await solo[0].act({ type: 'got', n: solo[0].S.game.n - 1 })).status === 200, 'Adivinaron');
    await until(() => tvState().game.phase === 'result' && tvState().teams[0].score > 0, 2000, 'puntos en voz alta');
    ok(!solo[0].S.game.turn, 'celular individual con turno');
    // robo desde un celular compartido
    tries = 0;
    do { await host({ type: 'lobby' }); await host({ type: 'start', game: 'trazo', typing: true }); await host({ type: 'advance' }); await sleep(120); }
    while (A.S.game.handoff && ++tries < 30);
    await host({ type: 'advance' }); await host({ type: 'advance' }); // escoge y acaba el tiempo de dibujo
    await until(() => tvState().game.phase === 'steal' && A.S.game.turn, 2000, 'robo');
    const drawer = solo.find(b => b.S.game.isDrawer);
    await until(() => drawer.S.game.word, 2000, 'palabra');
    const before = tvState().teams[0].score;
    ok(!A.S.game.handoff && (await A.act({ type: 'guess', text: drawer.S.game.word })).verdict === 'yes', 'el celular compartido no pudo robar');
    await until(() => tvState().teams[0].score === before + 100, 2000, 'puntos del robo');
    await host({ type: 'lobby' }); await host({ type: 'resetScores' });

    // sabelotodo: mismo acierto, mismos puntos; el celular compartido no pierde por pasarlo
    await host({ type: 'start', game: 'sabe' }); await host({ type: 'advance' });
    await until(() => A.S.game && A.S.game.phase === 'q' && A.S.game.turn, 2000, 'pregunta');
    const q = C.trivia.find(t => t[0] === A.S.game.q), right = A.S.game.options.indexOf(q[1]);
    for (const b of solo) await b.act({ type: 'answer', n: 0, i: right });
    await sleep(5000 * Number(SCALE));
    ok((await A.act({ type: 'answer', n: 0, i: right })).status === 200, 'respuesta de equipo');
    ok((await A.act({ type: 'answer', n: 0, i: right })).status === 400, 'el equipo respondió dos veces');
    await until(() => tvState().game.phase === 'r', 3000, 'resultado');
    const g = tvState().game.gain;
    ok(g[0] >= g[1] - 2 && g[0] <= 100, 'puntaje injusto: compartido ' + g[0] + ', individuales ' + g[1]);
    console.log(`  Sabelotodo, mismo acierto: equipo de 1 celular +${g[0]}, equipo individual +${g[1]}`);
    const holder0 = A.S.game.turn.pid;
    await host({ type: 'advance' });
    await until(() => A.S.game.n === 1 && A.S.game.turn, 2000, 'pregunta 2');
    ok(A.S.game.turn.pid !== holder0 && A.S.game.mine === null, 'no rotó quién sostiene el celular');
    await host({ type: 'lobby' }); await host({ type: 'resetScores' });

    // todos los juegos solos: dos equipos con un celular y dos con celulares propios
    for (const b of bots) b.disconnect();
    bots.length = 0;
    await host({ type: 'newNight' }); await host({ type: 'teams', n: 4 });
    const T0 = await new TeamBot(0, ['Ana', 'Beto', 'Caro', 'Dani']).join();
    const T1 = await new TeamBot(1, ['Eva', 'Fabio', 'Gina']).join();
    bots.push(T0, T1);
    for (let i = 0; i < 8; i++) bots.push(await new Bot('Mix' + i, 2 + i % 2).join());
    await sleep(150);
    seenHandoff.clear(); aloudHits = 0;
    for (const game of GAMES) await playManual(game, game + ' mezclado', { rounds: 2 });
    ok(['telefono', 'trazo', 'mimica', 'director'].every(x => seenHandoff.has(x)), 'faltó el aviso en ' + [...seenHandoff]);
    ok(aloudHits > 0, 'nunca se adivinó en voz alta');
    ok(total() > 0, 'sin puntos en mezclado');

    // un celular compartido se desconecta en plena partida y vuelve con su lista
    for (const game of GAMES) {
      await host({ type: 'start', game }); await host({ type: 'advance' }); await sleep(120);
      T0.disconnect();
      const clicker = setInterval(() => { const x = tvState().game; if (x && x.type === 'telefono' && x.phase === 'reveal') host({ type: 'advance' }); }, 25);
      await until(() => tvState().game && tvState().game.phase === 'end', 120000, game + ' sin el celular de un equipo');
      clearInterval(clicker);
      T0.S = null; T0.connect();
      await until(() => T0.S && T0.S.roster && T0.S.roster.length === 4, 2000, 'vuelve con la lista');
      await host({ type: 'lobby' });
    }
    console.log('  desconexión y vuelta del celular de equipo: ok');

    // reinicio del servidor y celular que perdió sus datos
    server.kill('SIGTERM'); await sleep(400);
    const prev = serverLog; serverLog = ''; await startServer(); serverLog = prev + serverLog;
    connectTV(); await until(() => tvState(), 2000, 'tv tras reinicio');
    ok(tvState().players.length === 15 && tvState().devices.length === 2, 'se perdieron los celulares de equipo');
    T1.S = null; T1.connect();
    await until(() => T1.S && T1.S.roster && T1.S.roster.length === 3, 2000, 'lista tras reinicio');
    bots.slice(2).forEach(b => b.connect());
    const again = await new TeamBot(0, ['ana', 'Nuevo']).join(); bots.push(again);
    await until(() => again.S && again.S.roster, 2000, 'recupera');
    ok(again.back && again.S.roster.length === 5, 'no recuperó la lista: ' + again.S.roster.length);
    // noche completa mezclada
    T0.disconnect();
    T1.connect(); again.connect();
    ok((await host({ type: 'night', minutes: 30 })).status === 200, 'noche mezclada no arrancó');
    await until(() => tvState().game && tvState().game.phase === 'podium', 400000, 'podio mezclado');
    console.log(`  noche de 30 min mezclada: podio [${tvState().teams.map(t => t.score).join(', ')}]`);
    await host({ type: 'kickDevice', id: tvState().devices[0].id });
    await until(() => tvState().devices.length === 1 && again.gone, 2000, 'quitar celular completo');
  }

  if (part(12)) {
  console.log('12. Misión secreta');
  for (const b of bots) b.disconnect();
  bots.length = 0;
  await host({ type: 'newNight' }); await host({ type: 'teams', n: 3 });
  const A = new Bot('Uno', 0), B = new Bot('Dos', 1), E = new TeamBot(2, ['Tres', 'Cuatro']);
  const seen = []; // todo lo que les llega a las pantallas
  const all = [A, B, E];
  for (const b of all) { b.react = async () => { seen.push(JSON.stringify(b.S)); }; await b.join(); bots.push(b); }
  await until(() => all.every(b => b.S) && tvState().players.length === 4, 2000, 'entran');
  const extras = require('../extras').misiones;
  const [t3, t4] = E.S.roster.map(p => p.id);
  const see = (b, pid, claim) => post('/api/act', { token: b.token, type: 'mision', pid, claim });
  const state = () => tvState().game || {};
  const phase = p => until(() => state().type === 'mision' && state().phase === p, 3000, 'revisión: ' + p);
  ok((await see(A)).status === 400, 'misión sin repartir');
  await host({ type: 'deal' });
  const m1 = await see(A), m2 = await see(B), m3 = await see(E, t3), m4 = await see(E, t4);
  const texts = [m1, m2, m3, m4].map(x => x.text);
  ok(texts.every(x => extras.includes(x)) && new Set(texts).size === 4, 'reparto con repetidas: ' + texts);
  ok((await see(E)).status === 400 && (await see(E, A.S.me.id)).status === 400, 'el celular compartido vio una misión ajena');
  ok((await see(A, B.S.me.id)).text === m1.text, 'un celular propio vio la de otro');
  ok((await see(A, null, true)).claimed && !(await see(A, null, false)).claimed, 'marcar y deshacer');
  ok((await host({ type: 'review' })).status === 400, 'revisión sin nada marcado');
  await see(A, null, true); await see(E, t4, true);
  await sleep(200);
  const hidden = () => !seen.concat(JSON.stringify(tvState())).some(s => texts.some(x => s.includes(JSON.stringify(x).slice(1, -1))) || /"claimed"/.test(s));
  ok(seen.length > 3 && hidden(), 'una misión viajó en el estado antes de la revisión');

  const reboot = async () => {
    await sleep(500); server.kill('SIGTERM'); await sleep(400);
    const prev = serverLog; serverLog = ''; await startServer(); serverLog = prev + serverLog;
    connectTV(); await until(() => tvState(), 2000, 'tv tras reinicio');
    all.forEach(b => b.connect());
    await until(() => tvState().players.every(p => p.on), 3000, 'vuelven');
  };
  await reboot();
  ok((await see(E, t4)).text === m4.text && (await see(E, t4)).claimed, 'el reinicio perdió la misión');

  await host({ type: 'review' });
  await phase('vote');
  ok((await see(A, null, false)).status === 400, 'deshacer durante la revisión');
  await host({ type: 'pause' });
  ok((await see(A)).status === 200, 'la misión no abre en pausa');
  await host({ type: 'pause' });
  const vote = async yes => { // votan los otros equipos; el compartido pesa 2
    const g = state();
    for (const b of all) {
      await until(() => b.S.game && b.S.game.type === 'mision' && b.S.game.ci === g.ci && (b !== E || b.S.game.who === 'mira' || b.S.game.turn), 2000, 'celular en la revisión');
      const own = b.S.me.team === g.team;
      if (own) { ok((await b.act({ type: 'vote', ci: g.ci, yes: true })).status === 400, 'votó su propio equipo'); continue; }
      if (b === E && b.S.game.handoff) ok(false, 'voto con entrega de celular');
      ok((await b.act({ type: 'vote', ci: g.ci, yes: yes(b) })).status === 200, 'no pudo votar ' + b.name);
    }
    await phase('verdict');
  };
  for (let i = 0; i < 2; i++) {
    const before = tvState().teams.map(t => t.score), team = state().team;
    // contra Uno: Dos dice sí (1) y el compartido no (2) = no. Contra Cuatro: sí
    await vote(b => team !== 0 || b !== E);
    const gain = tvState().teams[team].score - before[team];
    ok(gain === (team === 0 ? 0 : 150), `puntos de la misión del equipo ${team}: ${gain}`);
    if (team === 0) ok(state().result.no === 2 && state().result.yes === 1, 'el compartido no pesa 2');
    await host({ type: 'advance' });
    if (!i) await phase('vote');
  }
  await until(() => !tvState().game, 2000, 'revisión manual termina en la sala');
  ok(!tvState().mis, 'las misiones no se borraron');

  // noche sin nada marcado: directo al podio
  const toEnd = async () => {
    for (let i = 0; i < 40; i++) {
      if (state().phase === 'podium' || state().type === 'mision') return;
      await host({ type: 'skipGame' }); await sleep(60);
    }
  };
  await host({ type: 'night', minutes: 30 });
  await until(() => state().phase === 'intro', 2000, 'noche');
  ok(state().secret === true && tvState().mis, 'falta el aviso de misiones en la primera explicación');
  await toEnd();
  ok(state().phase === 'podium', 'sin marcadas no fue al podio: ' + state().type);
  await host({ type: 'lobby' });

  // noche con una marcada: revisión, reinicio a la mitad y podio; llega alguien tarde
  await host({ type: 'night', minutes: 30 });
  const late = new Bot('Tarde', 1); late.react = A.react; await late.join(); bots.push(late); all.push(late);
  await until(() => late.S, 2000, 'llega tarde');
  const n1 = await see(A, null, true), n5 = await see(late);
  ok(n5.text && n5.text !== n1.text, 'quien llega tarde no tiene misión');
  await toEnd();
  await phase('vote');
  ok(state().text === n1.text, 'la revisión no muestra la misión');
  await host({ type: 'lobby' }); await reboot();
  const score = tvState().teams[0].score;
  await host({ type: 'resume' });
  await phase('vote');
  await host({ type: 'advance' }); // nadie votó: empate = sí
  await until(() => state().phase === 'podium', 3000, 'podio tras la revisión');
  ok(tvState().teams[0].score === score + 150 && !tvState().mis, 'puntos del empate');

  await host({ type: 'lobby' }); await host({ type: 'misOn', on: false });
  await host({ type: 'night', minutes: 30 });
  await until(() => state().phase === 'intro', 2000, 'noche sin misiones');
  ok(!state().secret && !tvState().mis && (await see(A)).status === 400, 'con la casilla apagada no hay misiones');
  await host({ type: 'endNight' }); await host({ type: 'misOn', on: true });
  }

  if (part(11)) {
    console.log('11. Robar puntos, La venganza, Doble o nada y comodines');
    for (const b of bots) b.disconnect();
    bots.length = 0;
    await host({ type: 'newNight' }); await host({ type: 'lobby' }); await host({ type: 'teams', n: 3 });
    const mk = async (n, team) => { const b = await new Bot(n, team).join(); b.idle = true; bots.push(b); return b; };
    const a0 = await mk('Uno', 0), a1 = await mk('Dos', 0), b0 = await mk('Tres', 1), c0 = await mk('Cuatro', 2);
    const P = [a0, a1, b0, c0], G = () => tvState().game, pts = () => tvState().teams.map(t => t.score);
    const of = t => P.find(b => b.team === t);
    const setScores = async list => { await host({ type: 'resetScores' }); for (let i = 0; i < list.length; i++) await host({ type: 'score', team: i, delta: list[i] }); await until(() => list.every((v, i) => pts()[i] === v), 1000, 'poner puntos'); };
    const go = async (type, o) => { await host({ type: 'lobby' }); const r = await host({ type: 'start', game: type, ...o }); await host({ type: 'advance' }); await sleep(60); return r.status; };
    const phase = (x, n) => until(() => G() && G().phase === x && (n === undefined || G().n === n) && P.every(b => !b.conn || (b.S.game && b.S.game.phase === x && (n === undefined || b.S.game.n === n))), 3000, 'fase ' + x + ' ' + n);
    const rule = async (rule, on) => { await host({ type: 'lobby' }); return host({ type: 'rule', rule, on }); };
    const newCards = async () => { await host({ type: 'night', minutes: 30 }); await host({ type: 'lobby' }); await host({ type: 'endNight' }); };
    // un reto completo: empieza el equipo de turno y decide el juez
    const play = async yes => {
      await phase('ready'); const n = G().n, t = G().team, j = G().judge;
      ok(j !== null && j !== t, 'juzga el mismo equipo');
      for (const b of P) if (b.team !== t && b.conn) ok((await b.act({ type: 'begin', n })).status === 400, 'empezó otro equipo');
      ok((await of(t).act({ type: 'begin', n })).status === 200, 'no pudo empezar'); await phase('act', n);
      for (const b of P) if (b.team !== j && b.conn) ok((await b.act({ type: 'fallo', ok: true, n })).status === 400, 'juzgó quien no debía');
      ok((await host({ type: 'judge', ok: true })).status === 400, 'juzgó el anfitrión habiendo rival');
      ok((await of(j).act({ type: 'fallo', ok: yes, n })).status === 200, 'el juez no pudo decidir');
      ok((await of(j).act({ type: 'fallo', ok: yes, n })).status === 400, 'decidió dos veces');
      await sleep(40);
      return t;
    };

    // --- Robar puntos ---
    await rule('comodines', false);
    await setScores([0, 0, 0]); await go('robar');
    ok(G().phase === 'end' && /puntos/.test(G().note), 'robar sin puntos debía terminar con aviso');
    await setScores([1000, 100, 400]); await go('robar');
    const played = [];
    for (let i = 0; i < 3; i++) {
      const before = pts(), t = await play(i !== 2); played.push(t);
      if (i === 2) { await phase('result'); ok(String(pts()) === String(before), 'robó sin lograrlo'); await host({ type: 'advance' }); break; }
      const rivals = [0, 1, 2].filter(x => x !== t && before[x] > 0); // con uno solo el robo es directo
      await phase(rivals.length > 1 ? 'choose' : 'result');
      const v = i ? rivals[0] : rivals.includes(1) ? 1 : rivals[0];
      if (rivals.length > 1) ok((await of(rivals[0]).act({ type: 'rob', team: t, n: G().n })).status === 400, 'robó otro equipo');
      ok((await of(t).act({ type: 'rob', team: t, n: G().n })).status === 400, 'se robó a sí mismo');
      if (i) { if (rivals.length > 1) await host({ type: 'advance' }); } else await of(t).act({ type: 'rob', team: v, n: G().n });
      await phase('result');
      const victim = i ? rivals.sort((x, y) => before[y] - before[x])[0] : v, amt = Math.min(250, before[victim]);
      ok(pts()[t] === before[t] + amt && pts()[victim] === before[victim] - amt, `robo mal: ${before} → ${pts()}`);
      await host({ type: 'advance' });
    }
    ok(new Set(played).size === 3, 'no jugó cada equipo una vez');
    await until(() => G().phase === 'end', 2000, 'fin de robar');
    // tiempo agotado sin juez: no cuenta; si nadie escoge, sale el líder
    await setScores([500, 300, 100]); await go('robar');
    { const before = pts(); await until(() => G().phase === 'result', 8000, 'robar por tiempo'); ok(!G().result.ok && String(pts()) === String(before), 'el tiempo agotado contó como logrado'); }
    await go('robar'); { const before = pts(), t = await play(true); await until(() => G().phase === 'result', 3000, 'escoge solo'); const lead = [0, 1, 2].filter(x => x !== t)[0]; ok(G().result.from === lead && pts()[lead] === before[lead] - 250, 'no robó al líder al agotarse el tiempo'); }
    // pausa y juez desconectado
    await go('robar'); await phase('ready');
    await host({ type: 'pause' }); ok((await of(G().team).act({ type: 'begin', n: G().n })).status === 400, 'empezó en pausa'); await host({ type: 'pause' });
    await of(G().team).act({ type: 'begin', n: G().n }); await phase('act');
    const off = P.filter(b => b.team === G().judge); off.forEach(b => b.disconnect());
    await until(() => G().hostJudge, 2000, 'juez desconectado');
    ok((await host({ type: 'judge', ok: true })).status === 200, 'el anfitrión no pudo juzgar el reto');
    off.forEach(b => { b.S = null; b.connect(); }); await until(() => off.every(b => b.S), 2000, 'vuelve el juez');

    // escudo: salva la mitad y se gasta
    await rule('comodines', true); await newCards(); await setScores([600, 0, 0]);
    let hit = 0;
    for (let i = 0; i < 12 && hit < 2; i++) { // con un solo equipo con puntos, el robo es directo
      await go('robar'); await phase('ready');
      if (G().team === 0) continue;
      await play(true); await phase('result');
      ok(G().result.from === 0, 'robo directo');
      if (!hit) ok(G().result.blocked && pts()[0] === 475 && !tvState().cards[0].escudo, 'el escudo no salvó la mitad');
      else ok(!G().result.blocked && pts()[0] === 225, 'el escudo sirvió dos veces');
      hit++;
    }
    ok(hit === 2, 'no se probó el escudo');

    // --- La venganza ---
    await rule('comodines', false);
    await setScores([0, 0, 0]); await go('venganza'); ok(G().phase === 'end' && G().note, 'venganza sin puntos');
    const duel = async (scores, oks) => { await setScores(scores); await go('venganza'); for (const x of oks) { await play(x); await phase('result'); ok(G().judge === 1, 'debía juzgar el tercer equipo'); await host({ type: 'advance' }); } await until(() => G().phase === 'end', 2000, 'fin venganza'); return String(pts()); };
    ok(await duel([1000, 500, 100], [true, false]) === '500,500,600', 'venganza lograda: ' + pts());
    ok(await duel([1000, 500, 100], [false, true]) === '1000,500,100', 'venganza defendida: ' + pts());
    ok(await duel([1000, 500, 100], [true, true, true, false]) === '500,500,600', 'venganza en desempate: ' + pts());
    ok(await duel([1000, 500, 100], [false, false, true, true]) === '1000,500,100', 'doble empate: ' + pts());
    ok(await duel([120, 50, 0], [true, false]) === '0,50,120', 'venganza quitó más de lo que había: ' + pts());
    await rule('comodines', true); await newCards();
    ok(await duel([1000, 500, 100], [true, false]) === '750,500,350' && !tvState().cards[0].escudo, 'el escudo no sirvió en la venganza');
    await setScores([1000, 500, 100]); await go('venganza'); await phase('ready'); await host({ type: 'skip' });
    await until(() => G().phase === 'end', 2000, 'saltar venganza'); ok(String(pts()) === '1000,500,100', 'saltar cambió puntos');
    // dos equipos: cada uno juzga al otro
    await host({ type: 'lobby' }); await host({ type: 'kick', id: c0.S.me.id }); c0.disconnect(); P.pop(); await host({ type: 'teams', n: 2 });
    await rule('comodines', false); await setScores([400, 100]); await go('venganza');
    ok(await play(true) === 1 && G().judge === 0, 'dos equipos: primero el último'); await host({ type: 'advance' });
    ok(await play(false) === 0 && G().judge === 1, 'dos equipos: juzga el otro'); ok(String(pts()) === '0,500', 'venganza de dos equipos: ' + pts());
    await rule('comodines', true);

    // --- Doble o nada: promedio con dobles y luego la racha ---
    await newCards(); await setScores([500, 0]);
    const start = async o => { await go('sabe', { slow: true, questions: 8, ...o }); await phase('q', 0); };
    const right = () => a0.S.game.options.indexOf(C.trivia.find(t => t[0] === a0.S.game.q)[1]);
    const round = async (n, x0, x1, xb) => { // x = [acierta, doble]
      await phase('q', n); const before = pts(), r = right(), w = (r + 1) % 4;
      for (const [b, x] of [[a0, x0], [a1, x1], [b0, xb]]) if (x) ok((await b.act({ type: 'answer', n, i: x[0] ? r : w, dbl: x[1] })).status === 200, 'respuesta ' + n);
      await until(() => G().phase === 'r', 6000, 'resultado ' + n);
      const gain = G().gain; ok(pts().every((v, i) => v === before[i] + gain[i] && v >= 0), `ganancia distinta a la mostrada ${before} ${gain} ${pts()}`);
      await host({ type: 'advance' }); return gain;
    };
    await start();
    let g = await round(0, [1, 1], [1, 1], [0, 1]);
    ok(g[0] > 150 && g[0] <= 200 && g[1] === 0, 'doble bien / en cero: ' + g); // el equipo 1 tenía 0 puntos
    g = await round(1, [1, 1], [1, 1], [1, 0]);
    ok(g[0] > 225 && g[0] <= 300 && g[1] > 50 && g[1] <= 100, 'doble con racha x1.5: ' + g);
    g = await round(2, [0, 1], [0, 1], [0, 1]);
    ok(g[0] === -50 && g[1] === -50, 'doble mal: ' + g);
    ok(a0.S.game.dbl.left === 0 && (await until(() => a0.S.game.phase === 'q' && a0.S.game.n === 3, 2000, 'q3')), 'no cuenta los usos');
    ok((await a0.act({ type: 'answer', n: 3, i: 0, dbl: true })).status === 400 && a0.S.game.mine === null, 'cuarto doble aceptado');
    g = await round(3, [0, 0], [0, 0], [0, 0]); ok(g[0] === 0 && g[1] === 0, 'fallar sin doble quitó puntos: ' + g);
    await start(); ok(a0.S.game.dbl.left === 3, 'los usos no se renuevan en otro Sabelotodo');
    // acierto y fallo doble en el mismo equipo, con racha: (2x - 50) / 2 da positivo pero no hay mayoría
    g = await round(0, [1, 1], [0, 1], null); ok(g[0] > 50 && g[0] <= 75 && G().mult[0] === 1, 'mezcla de dobles: ' + g);

    // --- 50/50 ---
    await start();
    for (let i = 0; i < 6; i++) {
      await newCards(); await start();
      ok(a0.S.game.cards.includes('cincuenta') && !a0.S.game.hidden, '50/50 no disponible');
      const both = await Promise.all([a0.act({ type: 'card', card: 'cincuenta' }), a1.act({ type: 'card', card: 'cincuenta' })]);
      ok(both.filter(x => x.status === 200).length === 1, '50/50 usado dos veces a la vez');
      await until(() => a0.S.game.hidden && a1.S.game.hidden, 2000, '50/50');
      const hid = a0.S.game.hidden;
      ok(hid.length === 2 && hid[0] !== hid[1] && !hid.includes(right()), '50/50 escondió la correcta');
      ok(!b0.S.game.hidden && !JSON.stringify(G()).includes('hidden') && !a0.S.game.cards.includes('cincuenta') && b0.S.game.cards.includes('cincuenta'), '50/50 se filtró a otros');
      ok((await a0.act({ type: 'answer', n: 0, i: hid[0] })).status === 400, 'aceptó una opción escondida');
    }
    await host({ type: 'advance' }); await host({ type: 'advance' }); await phase('q', 1);
    ok(!a0.S.game.hidden && (await a0.act({ type: 'card', card: 'cincuenta' })).status === 400, '50/50 siguió en la otra pregunta');
    for (const c of ['escudo', 'pista', '__proto__', null]) ok((await a0.act({ type: 'card', card: c })).status === 400, 'comodín fuera de lugar: ' + c);
    // +20 s
    let left = tvState().timer.left; ok((await b0.act({ type: 'card', card: 'tiempo' })).status === 200, '+20 s');
    await until(() => tvState().timer.left > left, 1000, '+20 s se nota');
    ok((await b0.act({ type: 'card', card: 'tiempo' })).status === 400, '+20 s dos veces');
    await go('mimica'); await phase('ready');
    { const t = G().team, other = 1 - t; if (t === 1) { await host({ type: 'skip' }); await phase('ready'); }
      const act = P.find(b => b.S.game.isActor); if (act.team === 0) { ok(!act.S.game.cards.length, 'comodín antes de tiempo'); await act.act({ type: 'begin' }); await phase('act'); ok(a0.S.game.cards.includes('tiempo') && a1.S.game.cards.includes('tiempo') && !b0.S.game.cards.length, '+20 s en mímica'); ok((await b0.act({ type: 'card', card: 'tiempo' })).status === 400, 'rival usó +20 s'); ok((await a1.act({ type: 'card', card: 'tiempo' })).status === 200, '+20 s del equipo que juega'); } else ok(other === 0, 'turno'); }
    // pista extra: solo ese equipo y con los puntos de la pista actual
    await go('quien'); await phase('clue', 0);
    ok((await a0.act({ type: 'card', card: 'pista' })).status === 200, 'pista extra');
    await until(() => a0.S.game.early && a1.S.game.early, 1000, 'pista extra visible');
    const item = C.quien.find(q => q.pistas[0] === a0.S.game.clues[0] && q.pistas[1] === a0.S.game.early);
    ok(!!item && a0.S.game.pts === 500, 'la pista extra no es la siguiente');
    ok(!b0.S.game.early && G().early === undefined && G().clues.length === 1 && b0.S.game.clues.length === 1, 'la pista extra se filtró');
    await host({ type: 'advance' }); await until(() => a0.S.game.k === 1, 1000, 'k1'); ok(!a0.S.game.early && !a0.S.game.cards.length, 'pista extra repetida');

    // reinicio: los comodines gastados y las reglas se guardan; una noche nueva los devuelve
    await host({ type: 'lobby' }); await rule('robar', false); await sleep(500);
    const cards = JSON.stringify(tvState().cards);
    server.kill('SIGTERM'); await sleep(400);
    { const prev = serverLog; serverLog = ''; await startServer(); serverLog = prev + serverLog; }
    connectTV(); await until(() => tvState(), 2000, 'tv tras reinicio');
    ok(JSON.stringify(tvState().cards) === cards && tvState().cards[0].cincuenta === false && tvState().rules.robar === false, 'se perdieron comodines o reglas');
    P.forEach(b => { b.S = null; b.connect(); }); await until(() => P.every(b => b.S), 2000, 'vuelven');

    // todo apagado
    for (const x of ['robar', 'venganza', 'doble', 'comodines']) ok((await rule(x, false)).status === 200, 'apagar ' + x);
    ok((await rule('otra', false)).status === 400, 'regla rara');
    for (const x of ['robar', 'venganza']) ok((await host({ type: 'start', game: x })).status === 400, x + ' apagado arrancó');
    await start(); ok(!a0.S.game.dbl && !a0.S.game.cards.length, 'botones con todo apagado');
    ok((await a0.act({ type: 'answer', n: 0, i: 0, dbl: true })).status === 400 && (await a0.act({ type: 'card', card: 'tiempo' })).status === 400, 'reglas apagadas aceptadas');
    ok((await host({ type: 'rule', rule: 'doble', on: true })).status === 400, 'cambió una regla en pleno juego');
    await host({ type: 'lobby' });
    // noche: lo apagado se salta y la cuenta queda bien
    await rule('venganza', true); await host({ type: 'night', minutes: 60 });
    await until(() => G() && G().night, 1000, 'noche');
    const seen = [];
    for (let i = 0; i < 12 && G().phase !== 'podium'; i++) { seen.push(G().night.n + '/' + G().night.total + G().type); await host({ type: 'skipGame' }); await sleep(40); }
    ok(seen.length === 8 && seen.every((x, i) => x.startsWith(i + 1 + '/8')) && !/robar|venganza/.test(seen.join()), 'cuenta de la noche: ' + seen);
    // sorteo: si no sale sube 15; si sale queda en la mitad; las apagadas ni salen ni suben
    {
      const { drawExtra } = require('../server'), no = () => 0.999, si = () => 0, o = { robar: 25, venganza: 25 };
      ok(drawExtra(o, ['robar'], no) === null && o.robar === 40 && o.venganza === 25, 'no subió 15');
      drawExtra(o, ['robar'], no); ok(o.robar === 55, 'no siguió subiendo');
      ok(drawExtra(o, ['robar'], si) === 'robar' && o.robar === 27.5, 'no bajó a la mitad');
      ok(drawExtra(o, ['robar', 'venganza'], si) === 'robar' && o.robar === 13.75 && o.venganza === 40, 'dos a la vez');
      for (let i = 0; i < 9; i++) drawExtra(o, ['venganza'], () => 1); ok(o.venganza === 100, 'pasó de 100');
      ok(drawExtra(o, [], si) === null, 'salió una apagada');
      let n = 0; for (let i = 0; i < 20000; i++) if (drawExtra({ robar: 40 }, ['robar'])) n++;
      ok(Math.abs(n / 20000 - 0.4) < 0.02, 'el 40% no es 40%: ' + n / 20000);
    }
    ok(tvState().cards.every(c => c.cincuenta && c.escudo), 'la noche no devolvió los comodines');
    await host({ type: 'lobby' }); for (const x of ['robar', 'doble', 'comodines']) await rule(x, true);

    // celulares de equipo, también mezclados y con una sola persona
    for (const b of bots) b.disconnect();
    bots.length = 0;
    await host({ type: 'newNight' }); await host({ type: 'teams', n: 3 });
    const T = await new TeamBot(0, ['Ana', 'Beto']).join(), U = await new TeamBot(1, ['Eva']).join(); bots.push(T, U);
    const V = await new Bot('Solito', 2).join(); bots.push(V);
    await sleep(100); await setScores([300, 200, 100]);
    T.idle = U.idle = V.idle = true;
    await go('sabe', { slow: true }); await until(() => T.S.game && T.S.game.cards && T.S.game.cards.length === 2 && T.S.game.turn, 2000, 'comodines en celular de equipo');
    ok((await T.act({ type: 'card', card: 'cincuenta' })).status === 200, '50/50 en celular de equipo');
    await until(() => T.S.game.hidden, 1000, '50/50 visible'); ok(!U.S.game.hidden && !V.S.game.hidden, '50/50 se filtró a otro celular');
    T.idle = U.idle = V.idle = false;
    for (const x of ['robar', 'venganza', 'sabe', 'mimica', 'trazo', 'quien']) await playManual(x, x + ' con reglas, celulares mezclados');
    ok(tvState().teams.every(t => t.score >= 0), 'puntaje negativo');
  }

  if (part(10)) {
    console.log('10. Cuatro imágenes y El titiritero');
    for (const b of bots) b.disconnect();
    bots.length = 0;
    await host({ type: 'newNight' }); await host({ type: 'teams', n: 3 });
    const A = await new TeamBot(0, ['Nora', 'Iván', 'Luz']).join();
    const s0 = await new Bot('Par0', 1).join(), s1 = await new Bot('Par1', 1).join(), one = await new Bot('Uno', 2).join();
    const P = [A, s0, s1, one]; bots.push(...P);
    P.forEach(b => { b.idle = true; });
    await until(() => P.every(b => b.S), 2000, 'conectados');
    const G = b => b.S.game, tvg = () => tvState().game, sec = 1000 * Number(SCALE);
    const sync = (fn, label) => until(() => tvg() && fn(tvg()) && P.every(b => !b.conn || (G(b) && (G(b).handoff || fn(G(b))))), 3000, label);
    const score = t => tvState().teams[t].score;

    // cuatro imágenes
    ok((await fetch(BASE + '/cuatro.js', { redirect: 'manual' })).status === 302, 'el banco de palabras se puede descargar');
    await host({ type: 'start', game: 'cuatro', slow: true }); await host({ type: 'advance' });
    await sync(g => g.phase === 'fotos' && g.n === 0, 'cuatro imágenes');
    const word = () => CUATRO.find(x => x.e.join() === tvg().e.join() && x.r.split(' ').map(w => Array.from(w).length).join() === tvg().blanks.join());
    const it = word();
    ok(!!it && [tvg(), ...P.map(G)].every(g => g.e.length === 4 && !('word' in g) && !('first' in g) && !JSON.stringify(g).includes('"' + it.r + '"')), 'la palabra se filtró antes de tiempo');
    ok(!!G(A).turn && !G(A).handoff, 'el celular compartido no puede escribir');
    ok((await s0.act({ type: 'guess', n: 0, text: 'qwqwqw' })).verdict === 'no', 'aceptó cualquier cosa');
    ok((await s0.act({ type: 'guess', n: 0, text: it.r })).status === 400, 'no frenó dos intentos en el mismo segundo');
    ok((await s1.act({ type: 'guess', n: 0, text: it.r.toUpperCase() })).verdict === 'yes', 'no aceptó la palabra');
    await sleep(sec * 1.5);
    ok((await s0.act({ type: 'guess', n: 0, text: it.r })).status === 400, 'el equipo que ya adivinó volvió a sumar');
    ok(G(s0).solved[1] && G(s0).who === 'mira' && G(one).who === 'todos' && tvg().phase === 'fotos', 'espera del equipo que ya adivinó');
    ok((await A.act({ type: 'guess', n: 0, text: it.r })).verdict === 'yes', 'celular compartido');
    ok((await one.act({ type: 'guess', n: 0, text: it.r })).verdict === 'yes', 'tercer equipo');
    await sync(g => g.phase === 'r', 'terminar cuando todos adivinan');
    ok([1, 0, 2].map(score).join() === '200,120,80', 'puntos por orden: ' + [1, 0, 2].map(score));
    ok(tvg().word === it.r && G(one).word === it.r, 'el resultado no muestra la palabra');
    const seen = new Set([it.r]);
    await host({ type: 'advance' }); await sync(g => g.phase === 'fotos' && g.n === 1, 'segunda palabra');
    await host({ type: 'pause' }); await sleep(sec * 35);
    ok(!('first' in tvg()), 'la pista salió en pausa');
    await host({ type: 'pause' });
    await until(() => tvg().first, 4000, 'primera letra');
    const second = word(); seen.add(second.r);
    ok(tvg().phase === 'fotos' && tvg().first === Array.from(second.r)[0] && tvState().timer.left <= tvState().timer.dur / 2, 'primera letra mal o a destiempo');
    await until(() => G(one).first === tvg().first, 1000, 'primera letra en el celular');
    await until(() => tvg().phase === 'r', 4000, 'se acaba el tiempo');
    // un equipo desconectado no frena a los demás
    await host({ type: 'advance' }); await sync(g => g.phase === 'fotos' && g.n === 2, 'tercera palabra');
    seen.add(word().r); one.disconnect();
    for (const b of [A, s0]) await b.act({ type: 'guess', n: 2, text: word().r });
    await until(() => tvg().phase === 'r', 1500, 'terminar sin el equipo desconectado');
    one.connect();
    for (let n = 3; n < 6; n++) { await host({ type: 'skip' }); await until(() => tvg().phase === 'fotos' && tvg().n === n, 2000, 'saltar'); seen.add(word().r); }
    ok(seen.size === 6, 'repitió palabra');
    await host({ type: 'skip' }); await until(() => tvg().phase === 'end', 2000, 'fin de cuatro imágenes');
    await host({ type: 'lobby' }); await host({ type: 'resetScores' });

    // titiritero: escena y papeles secretos, según la gente que haya; juez rival; 150 puntos
    await host({ type: 'start', game: 'director', slow: true, rounds: 2 }); await host({ type: 'advance' });
    const ESC = require('../titeres'), dirs = new Set();
    ok(ESC.length > 100 && ESC.every(x => x.w && x.roles.length >= 1 && x.roles.length <= 4 && x.roles.every(Boolean)) && new Set(ESC.map(x => x.w)).size === ESC.length, 'escenas mal escritas');
    for (let turn = 1; turn <= 4; turn++) {
      await sync(g => g.phase === 'ready' && g.n === turn, 'titiritero ' + turn);
      ok(tvg().total === 4 && tvg().team !== 2 && /Natillas/.test(tvg().note), 'el equipo de una persona no se saltó con aviso');
      const t = tvg().team, a = t === 0 ? A : P.find(b => G(b).isActor), j = tvg().judge, size = tvState().players.filter(p => p.on && p.team === t).length;
      dirs.add(tvg().actor.id); ok(j !== t && j !== null, 'juez del mismo equipo');
      const J = P.filter(b => b.team === j), others = P.filter(b => b !== a && b.team !== j);
      if (a === A) { await A.act({ type: 'ready', key: G(A).turn.key }); await until(() => G(A).isActor, 2000, 'titiritero con el celular'); }
      ok((await others[0].act({ type: 'begin' })).status === 400, 'empezó quien no es');
      ok((await a.act({ type: 'begin' })).status === 200, 'no pudo empezar');
      let prev = 0;
      for (let k = 0; k < 6; k++) {
        await until(() => G(a).phase === 'act' && G(a).wn !== prev && J.every(b => G(b).wn === G(a).wn), 2000, 'escena ' + k);
        await until(() => others.every(b => G(b).phase === 'act'), 1000, 'los demás');
        prev = G(a).wn; const e = ESC.find(x => x.w === G(a).word);
        ok(e && String(G(a).roles) === String(e.roles) && e.roles.length <= size - 1, `escena de ${e && e.roles.length} títeres para equipo de ${size}`);
        ok(J.every(b => G(b).word === e.w && !G(b).roles), 'el juez no ve la escena');
        ok([tvg(), ...others.map(G)].every(g => !g.word && !g.roles), 'la escena se ve donde no debe');
        const before = score(t);
        ok((await others[0].act({ type: 'got', wn: prev })).status === 400, 'aprobó quien no debía');
        ok((await J[0].act({ type: k % 2 ? 'pass' : 'got', wn: prev })).status === 200, 'el juez no pudo');
        ok(score(t) - before === (k % 2 ? 0 : 150) || (await sleep(60), score(t) - before === (k % 2 ? 0 : 150)), 'puntos del titiritero');
      }
      await host({ type: 'advance' }); await until(() => tvg().phase !== 'act', 2000, 'sale de la escena');
      if (tvg().phase === 'steal') await host({ type: 'advance' });
      await until(() => tvg().phase === 'result', 2000, 'resultado');
      ok(tvg().got.length === 3 && tvg().passed.length === 3, 'resultado del titiritero');
      await host({ type: 'advance' });
    }
    await until(() => tvg().phase === 'end', 2000, 'fin del titiritero');
    ok(dirs.size === 4, 'no rotó el titiritero: ' + dirs.size);
    ok(/Natillas/.test(tvg().note) && /Natillas/.test(G(one).note), 'falta el aviso al final');
    await host({ type: 'lobby' });
    // nadie tiene a quién dirigir: termina con aviso
    for (const b of [A, s0, s1]) b.disconnect();
    await until(() => tvState().players.filter(p => p.on).length === 1, 2000, 'uno solo');
    await host({ type: 'start', game: 'director' }); await host({ type: 'advance' });
    await until(() => tvg().phase === 'end' && tvg().note, 2000, 'director imposible');
    await host({ type: 'lobby' });
    const usadas = () => JSON.parse(fs.readFileSync(DATA, 'utf8')).used;
    await host({ type: 'start', game: 'sabe' }); await until(() => tvState().game, 2000, 'sabelotodo'); await host({ type: 'advance' }); await sleep(400);
    const antes = (usadas().trivia || []).length; await host({ type: 'newNight' }); await sleep(400);
    ok(antes > 0 && usadas().trivia.length === antes, 'Noche nueva olvidó las preguntas usadas: ' + antes);
  }

  ok(!/ERROR/.test(serverLog), 'el servidor registró errores:\n' + serverLog.split('\n').filter(l => /ERROR|^\s+at /.test(l)).slice(0, 20).join('\n'));
  finish();
})().catch(e => { console.error(e); problems.push(e.message); finish(); });

function finish() {
  server.kill();
  for (const f of [DATA, DATA + '.unidad']) try { fs.unlinkSync(f); } catch (e) { /* ya no está */ }
  console.log(`\n${checks} comprobaciones, ${problems.length} fallas`);
  problems.slice(0, 20).forEach(p => console.log(' - ' + p));
  process.exit(problems.length ? 1 : 0);
}
