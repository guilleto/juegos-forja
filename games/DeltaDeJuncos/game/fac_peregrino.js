/* Peregrino del Cañaveral: objetos que se agotan y dañan, relaciones con las facciones, ayuda, misiones, exploración y golpes. */
const PG = DATA.factions.peregrino, PROF = {}; DATA.profiles.forEach(p => { PROF[p.id] = p; });
const pItems = (seat, it, st) => FS(seat).items.filter(i => (!it || i.it === it) && (!st || i.st === st));
const pReady = (seat, it) => pItems(seat, it, 'ready');
const bagCap = seat => PG.bag + 2 * FS(seat).items.filter(i => i.it === 'cesta' && i.st !== 'damaged').length;
const pExhaust = (seat, it) => { const i = pReady(seat, it)[0]; if (!i) return false; i.st = 'exhausted'; return true; };
const where = seat => FS(seat).at;
const atC = seat => (where(seat).t === 'c' ? where(seat).id : null);
const hostileWarriorsHere = seat => { const c = atC(seat); if (!c) return 0; return ['gremio', 'garzas', 'coro'].filter(f => FS(seat).rel[f] === 'hostil').reduce((s, f) => s + warr(f, c), 0); };
function pMoves(seat) { // destinos posibles {t,id,cost:{zancos,canoa}}
  const w = where(seat), out = [], extra = hostileWarriorsHere(seat);
  if (w.t === 'c') {
    ADJ[w.id].forEach(n => { const r = riverEdge(w.id, n); out.push({ t: 'c', id: n, item: r ? 'canoa' : 'zancos', n: r ? 1 : 1 + extra }); });
    DATA.map.juncales.filter(j => j.clearings.includes(w.id)).forEach(j => out.push({ t: 'j', id: j.id, item: 'zancos', n: 1 + extra }));
  } else { (JUN[w.id].clearings).forEach(c => out.push({ t: 'c', id: c, item: 'zancos', n: 1 })); }
  return out.filter(m => pReady(seat, m.item).length >= m.n);
}
const destId = m => m.t + ':' + m.id;
const placeName = w => (w.t === 'c' ? nameC(w.id) : 'un juncal');
function pRepairable(seat) { return pItems(seat, null, 'damaged'); }
function pTakeVictimFaction(seat) { const c = atC(seat); return c ? enemiesIn('peregrino', c).filter(f => f !== 'peregrino') : []; }
const AIDVP = [1, 2, 2];
R.hooks.pieceUsed = (seat, piece) => { if (piece.id[0] === 'i' && facOf(seat) === 'peregrino') { const i = FS(seat).items[+piece.id.slice(1)]; if (i) i.st = 'exhausted'; } };
R.FR.define({
  id: 'peregrino', name: PG.name,
  setup() { return { profile: null, at: { t: 'j', id: 'j6' }, items: [], rel: { gremio: 0, garzas: 0, coro: 0 } }; },
  craftPieces(G0, seat) { const out = []; G0.fac[seat].items.forEach((it, i) => { if (it.it === 'farol' && it.st === 'ready') out.push({ id: 'i' + i, suit: '*' }); }); return out; },
  phases: {
    async birdsong(G0, H0, seat) {
      const f = FS(seat);
      if (!f.profile) { const i = await H.pickOpt(seat, { prompt: 'Elige tu perfil', options: DATA.profiles.map(p => p.name + ' — ' + p.text) }); f.profile = DATA.profiles[i].id; f.items = PROF[f.profile].items.map(it => ({ it, st: 'ready' })); log(nm(seat) + ' viaja como ' + PROF[f.profile].name + '.', seat); H.fx('profile', { seat, profile: f.profile }); }
      let n = 3 + 2 * f.items.filter(i => i.it === 'infusion' && i.st !== 'damaged').length;
      const order = ['zancos', 'arpon', 'farol', 'cerbatana', 'mazo', 'canoa', 'infusion', 'perla', 'cesta']; f.items.filter(i => i.st === 'exhausted').sort((a, b) => order.indexOf(a.it) - order.indexOf(b.it)).slice(0, n).forEach(i => { i.st = 'ready'; });
      log(nm(seat) + ' descansa y refresca objetos.', seat);
      const ms = pMoves0(seat); if (ms.length) { const pick = await H.pickClearing(seat, { kind: 'slip', prompt: 'Deslizarte gratis a…', options: ms.map(m => ({ id: destId(m), bw: .2 })).concat([{ id: '__stop', bw: .1 }]) }); if (pick !== '__stop') { const m = ms.find(x => destId(x) === pick); f.at = { t: m.t, id: m.id }; log(nm(seat) + ' se desliza a ' + placeName(f.at) + '.', seat); H.moved(null, m.id, 'peregrino', 1); } }
    },
    async daylight(G0, H0, seat) {
      const f = FS(seat); await craftPhase(seat); let hurto = false, repaired = false, missionDone = false;
      for (let guard = 0; guard < 24 && G.winner == null; guard++) {
        const c = atC(seat), ready = f.items.filter(i => i.st === 'ready'), foes = pTakeVictimFaction(seat);
        const aidF = foes.filter(x => f.rel[x] !== 'hostil' && handCards(seat, h => c && suitMatches(h, CL[c].suit)).length);
        const types = new Set(ready.map(i => i.it));
        const L = [
          { k: 'move', label: 'Moverte', bw: 1.5, disabled: !pMoves(seat).length },
          { k: 'battle', label: 'Batalla', bw: 1.5, disabled: !c || !pReady(seat, 'arpon').length || !battleTargets(seat, c).length },
          { k: 'strike', label: 'Golpe (cerbatana)', bw: 1.1, disabled: !c || !pReady(seat, 'cerbatana').length || !foes.length },
          { k: 'explore', label: 'Explorar la ruina (farol)', bw: 2.6, disabled: !c || !G.cl[c].ruin || !pReady(seat, 'farol').length },
          { k: 'aid', label: 'Ayudar: das una carta y subes la relación', bw: 2.7, disabled: !c || !ready.length || !aidF.length },
          { k: 'mission', label: 'Misión: 2 objetos distintos → 2 puntos o 2 cartas', bw: 1.6, disabled: !c || missionDone || types.size < 2 },
          { k: 'repair', label: 'Reparar un objeto (mazo)', bw: 1.8, disabled: !pRepairable(seat).length || (!pReady(seat, 'mazo').length && !(f.profile === 'castor' && !repaired)) },
          { k: 'hurto', label: 'Hurto: tomas una carta al azar de una facción aquí', bw: 1.2, disabled: f.profile !== 'rata' || hurto || !c || !ready.length || !foes.filter(x => P(seatOf(x)).hand.length).length },
          { k: 'end', label: 'Terminar el día', bw: .1 },
        ];
        const k = L[await H.act(seat, { faction: 'peregrino', prompt: 'Objetos listos: ' + ready.length + ' · en ' + placeName(f.at), options: L })].k; if (k === 'end') break;
        if (k === 'move') {
          const ms = pMoves(seat), id = await H.pickClearing(seat, { kind: 'pmove', prompt: 'Moverte a…', options: ms.map(m => ({ id: destId(m), bw: m.t === 'c' ? (G.cl[m.id].ruin ? 1.2 : .6) + enemiesIn('peregrino', m.id).length * .3 : .1 })) }), m = ms.find(x => destId(x) === id);
          for (let i = 0; i < m.n; i++) pExhaust(seat, m.item); f.at = { t: m.t, id: m.id }; log(nm(seat) + ' se mueve a ' + placeName(f.at) + '.', seat); H.moved(null, m.id, 'peregrino', 1);
        } else if (k === 'battle') { pExhaust(seat, 'arpon'); await battleFlow(seat, { only: [c] }); }
        else if (k === 'strike') {
          pExhaust(seat, 'cerbatana'); const tf = foes.length === 1 ? foes[0] : foes[await H.pickOpt(seat, { prompt: 'Golpear a…', options: foes.map(x => FAC(x).name) })];
          if (tf !== 'peregrino' && warr(tf, c) > 0) { await removeW(tf, c, 1, seat); setHostile(seat, tf); } else if (removeNonWarrior(tf, c)) score(seat, 1, 'golpe');
        } else if (k === 'explore') { pExhaust(seat, 'farol'); const it = G.ruinItems[c]; G.cl[c].ruin = false; if (it) f.items.push({ it, st: 'ready' }); score(seat, 1, 'explora'); log(nm(seat) + ' explora ' + nameC(c) + (it ? ' y encuentra ' + DATA.items[it].name : '') + '.', seat); }
        else if (k === 'aid') {
          const fx = aidF.length === 1 ? aidF[0] : aidF[await H.pickOpt(seat, { prompt: 'Ayudar a…', options: aidF.map(x => FAC(x).name) })];
          const cards = handCards(seat, h => suitMatches(h, CL[c].suit)), ix = await H.pickCards(seat, { prompt: 'Carta para ' + FAC(fx).short, cards: cards.map(x => x.c), min: 1, max: 1 }); P(seatOf(fx)).hand.push(P(seat).hand.splice(cards[ix[0]].k, 1)[0]);
          const cheap = ready.slice().sort((a, b) => DATA.items[a.it].vp - DATA.items[b.it].vp)[0]; cheap.st = 'exhausted';
          const r = f.rel[fx] || 0; if (r < 3) { f.rel[fx] = r + 1; score(seat, AIDVP[r], 'ayuda a ' + FAC(fx).short); } else score(seat, 2, 'ayuda a un aliado');
          const objs = P(seatOf(fx)).crafted.filter(x => CD[x.id].kind === 'objeto'); if (objs.length && f.rel[fx] >= 2 && await H.yes(seat, { prompt: 'Tomar un objeto de ' + FAC(fx).short + '?' })) { const o = P(seatOf(fx)).crafted.splice(P(seatOf(fx)).crafted.indexOf(objs[0]), 1)[0]; f.items.push({ it: CD[o.id].item, st: 'ready' }); CARDS.discard(o); log('El Peregrino recibe ' + DATA.items[CD[o.id].item].name + '.', seat); }
          log(nm(seat) + ' ayuda a ' + FAC(fx).short + '.', seat);
        } else if (k === 'mission') {
          const arr = ready.slice(); const a = arr[0]; const b = arr.find(i => i.it !== a.it); a.st = 'exhausted'; b.st = 'exhausted'; missionDone = true;
          const o = await H.pickOpt(seat, { prompt: 'Recompensa de la misión', options: ['2 puntos', 'Robar 2 cartas'] }); if (o === 0) score(seat, 2, 'misión'); else draw(seat, 2); log(nm(seat) + ' cumple una misión.', seat);
        } else if (k === 'repair') { const it = pRepairable(seat)[0]; if (pReady(seat, 'mazo').length) pExhaust(seat, 'mazo'); else repaired = true; it.st = 'ready'; log(nm(seat) + ' repara ' + DATA.items[it.it].name + '.', seat); }
        else if (k === 'hurto') { const tf = foes.filter(x => P(seatOf(x)).hand.length); const fx = tf[0]; const hs = P(seatOf(fx)).hand; P(seat).hand.push(hs.splice(RNG.int(hs.length), 1)[0]); ready[0].st = 'exhausted'; hurto = true; log(nm(seat) + ' hurta una carta a ' + FAC(fx).short + '.', seat); }
        await H.sync();
      }
    },
    async evening(G0, H0, seat) {
      const f = FS(seat); if (where(seat).t === 'j') { f.items.forEach(i => { if (i.st === 'damaged') i.st = 'exhausted'; }); log(nm(seat) + ' duerme en el juncal y repara sus objetos.', seat); } else if (f.profile === 'tortuga') { const d = pRepairable(seat)[0]; if (d) d.st = 'exhausted'; }
      const n = 1 + f.items.filter(i => i.it === 'perla' && i.st !== 'damaged').length + (crafted(seat, 'savingsDraw') ? 1 : 0); draw(seat, n); log(nm(seat) + ' roba ' + n + ' carta(s).', seat); await discardTo(seat);
      while (f.items.filter(i => i.st !== 'ready').length > bagCap(seat)) { const j = f.items.findIndex(i => i.st === 'damaged'); f.items.splice(j >= 0 ? j : f.items.findIndex(i => i.st === 'exhausted'), 1); }
    }
  }
});
function pMoves0(seat) { const w = where(seat), out = []; if (w.t === 'c') { ADJ[w.id].filter(n => !riverEdge(w.id, n)).forEach(n => out.push({ t: 'c', id: n })); DATA.map.juncales.filter(j => j.clearings.includes(w.id)).forEach(j => out.push({ t: 'j', id: j.id })); } else JUN[w.id].clearings.forEach(c => out.push({ t: 'c', id: c })); return out; }
