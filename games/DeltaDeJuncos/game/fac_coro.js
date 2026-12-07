/* Coro de las Ranas: adeptos, ecos (simpatía), alborotos (revuelta), cantores (oficiales), Alarma y guerra de guerrillas. */
const CO = DATA.factions.coro;
const cEcos = () => countTok('coro', 'eco');
const cCharcaSuit = s => G.cl && DATA.map.clearings.some(c => c.suit === s && hasB('coro', c.id, 'charca'));
const cSupCap = () => (countB('coro', 'charca') ? 99 : CO.supporterCap);
const supCount = (seat, suit) => FS(seat).supporters.filter(c => suitMatches(c, suit)).length;
function spendSup(seat, suit, n) { const f = FS(seat); for (let i = 0; i < n; i++) { let k = f.supporters.findIndex(c => CD[c.id].suit === suit); if (k < 0) k = f.supporters.findIndex(c => CD[c.id].suit === '*'); CARDS.discard(f.supporters.splice(k, 1)[0]); } }
const revoltSpots = seat => DATA.map.clearings.filter(c => hasTok('coro', c.id, 'eco') && !cCharcaSuit(c.suit) && supCount(seat, c.suit) >= 2 && (slotsFree(c.id) > 0 || enemyBuildings(c.id) > 0) && countB('coro', 'charca') < CO.buildings.charca.n);
const enemyBuildings = cid => G.cl[cid].b.filter(b => b.f !== 'coro').length;
const spreadCost = () => CO.track.ecoCost[Math.min(cEcos(), 9)];
const spreadSpots = seat => cEcos() >= CO.tokens.eco ? [] : DATA.map.clearings.filter(c => !hasTok('coro', c.id, 'eco') && supCount(seat, c.suit) >= spreadCost() && (cEcos() === 0 || ADJ[c.id].some(n => hasTok('coro', n, 'eco')))).map(c => c.id);
async function revolt(seat, cid) {
  const c = CL[cid]; spendSup(seat, c.suit, 2); await H.revolt(cid); log('¡Alboroto en ' + nameC(cid) + '!', seat);
  for (const f of ['gremio', 'garzas']) { if (seatOf(f) < 0) continue; await removeW(f, cid, warr(f, cid), seat); while (G.cl[cid].b.some(b => b.f === f)) { removeBuilding(cid, G.cl[cid].b.findIndex(b => b.f === f)); score(seat, 1, 'alboroto'); } while (G.cl[cid].k.some(k => k.f === f)) { removeToken(cid, G.cl[cid].k.findIndex(k => k.f === f)); score(seat, 1, 'alboroto'); } }
  if (slotsFree(cid) > 0) addBuilding('coro', cid, 'charca');
  const n = DATA.map.clearings.filter(x => x.suit === c.suit && hasTok('coro', x.id, 'eco')).length; place('coro', cid, n); FS(seat).officers++; log(nm(seat) + ' coloca la charca, ' + n + ' guerrero(s) y gana un cantor.', seat);
}
async function spread(seat, cid) {
  const idx = Math.min(cEcos(), 9), cost = CO.track.ecoCost[idx]; spendSup(seat, CL[cid].suit, cost); G.cl[cid].k.push({ f: 'coro', t: 'eco' }); H.built(cid, 'coro', 'eco');
  log(nm(seat) + ' extiende su eco a ' + nameC(cid) + '.', seat); score(seat, CO.track.ecoVp[idx], 'ecos'); if (crafted(seat, 'tax') && once(seat, 'tax')) score(seat, 1, 'peaje');
}
R.hooks.onBuildingRemoved = (prev => (b, cid) => { if (prev) prev(b, cid); })(R.hooks.onBuildingRemoved);
R.FR.define({
  id: 'coro', name: CO.name,
  setup() { return { supporters: [], officers: 0 }; },
  craftPieces(G0, seat) { const out = []; DATA.map.clearings.forEach(c => G0.cl[c.id].b.forEach((b, i) => { if (b.f === 'coro' && b.t === 'charca') out.push({ id: 'charca:' + c.id + ':' + i, suit: c.suit }); })); return out; },
  view(G0, seat, viewer) { const f = G0.fac[seat]; return viewer === seat ? Object.assign({}, f, { supN: f.supporters.length }) : Object.assign({}, f, { supporters: [], supN: f.supporters.length }); },
  phases: {
    async birdsong(G0, H0, seat) {
      for (let guard = 0; guard < 10 && G.winner == null; guard++) {
        const rv = revoltSpots(seat), sp = spreadSpots(seat);
        const L = [{ k: 'revolt', label: 'Alboroto (2 adeptos del palo)', bw: 3.2, disabled: !rv.length }, { k: 'spread', label: 'Difundir un eco (' + spreadCost() + ' adepto/s)', bw: 2.4, disabled: !sp.length }, { k: 'end', label: 'Terminar el amanecer', bw: .1 }];
        const k = L[await H.act(seat, { faction: 'coro', prompt: 'Adeptos: ' + FS(seat).supporters.length, options: L })].k; if (k === 'end') break;
        if (k === 'revolt') { const cid = await H.pickClearing(seat, { kind: 'revolt', prompt: 'Alboroto en…', options: rv.map(c => ({ id: c.id, bw: enemiesIn('coro', c.id).length })) }); await revolt(seat, cid); }
        else { const cid = await H.pickClearing(seat, { kind: 'spread', prompt: 'Extender el eco a…', options: sp.map(id => ({ id, bw: 1 + (slotsFree(id) > 0 ? .5 : 0) + (enemiesIn('coro', id).length ? -.3 : .3) })) }); await spread(seat, cid); }
        await H.sync();
      }
    },
    async daylight(G0, H0, seat) {
      const f = FS(seat); await craftPhase(seat);
      for (let guard = 0; guard < 8 && G.winner == null; guard++) {
        const trainSuits = DATA.map.clearings.filter(c => hasB('coro', c.id, 'charca')).map(c => c.suit);
        const L = [{ k: 'mobilize', label: 'Movilizar: una carta de la mano pasa a adeptos', bw: 2.2, disabled: !P(seat).hand.length || f.supporters.length >= cSupCap() },
          { k: 'train', label: 'Entrenar: descarta una carta de un palo con charca → +1 cantor', bw: 1.4, disabled: !trainSuits.length || !handCards(seat, c => trainSuits.some(s => suitMatches(c, s))).length },
          { k: 'end', label: 'Terminar el día', bw: .1 }];
        const k = L[await H.act(seat, { faction: 'coro', prompt: 'Adeptos: ' + f.supporters.length + ' · Cantores: ' + f.officers, options: L })].k; if (k === 'end') break;
        if (k === 'mobilize') { const ix = await H.pickCards(seat, { prompt: 'Carta que pasa a adeptos', cards: P(seat).hand.slice(), min: 1, max: 1 }); coroAddSupporter(P(seat).hand.splice(ix[0], 1)[0]); log(nm(seat) + ' moviliza un adepto.', seat); }
        else { const cards = handCards(seat, c => trainSuits.some(s => suitMatches(c, s))); const ix = await H.pickCards(seat, { prompt: 'Carta a descartar', cards: cards.map(x => x.c), min: 1, max: 1 }); CARDS.discard(P(seat).hand.splice(cards[ix[0]].k, 1)[0]); f.officers++; log(nm(seat) + ' entrena a un cantor.', seat); }
      }
    },
    async evening(G0, H0, seat) {
      const f = FS(seat); let ops = f.officers;
      for (let guard = 0; guard < 12 && ops > 0 && G.winner == null; guard++) {
        const orgSpots = DATA.map.clearings.filter(c => warr('coro', c.id) > 0 && !hasTok('coro', c.id, 'eco') && cEcos() < CO.tokens.eco).map(c => c.id);
        const recSpots = DATA.map.clearings.filter(c => hasB('coro', c.id, 'charca')).map(c => c.id);
        const L = [{ k: 'move', label: 'Marchar', bw: 1.2, disabled: !DATA.map.clearings.some(c => warr('coro', c.id) > 0 && neighbors(seat, c.id).some(n => canGo(seat, c.id, n))) },
          { k: 'battle', label: 'Batalla', bw: 1.6, disabled: !DATA.map.clearings.some(c => battleTargets(seat, c.id).length) },
          { k: 'recruit', label: 'Reclutar en una charca', bw: 2, disabled: !recSpots.length || !G.sup.coro },
          { k: 'organize', label: 'Organizar: un guerrero se vuelve eco', bw: 2.3, disabled: !orgSpots.length },
          { k: 'end', label: 'Terminar la noche', bw: .1 }];
        const k = L[await H.act(seat, { faction: 'coro', prompt: 'Operaciones restantes: ' + ops, options: L })].k; if (k === 'end') break;
        let ok = false;
        if (k === 'move') ok = await moveFlow(seat); else if (k === 'battle') ok = await battleFlow(seat);
        else if (k === 'recruit') { const cid = await H.pickClearing(seat, { kind: 'recruit', prompt: 'Reclutar en…', options: recSpots.map(id => ({ id })) }); placeLog(seat, cid, 1, 'recluta'); ok = true; }
        else if (k === 'organize') { const cid = await H.pickClearing(seat, { kind: 'organize', prompt: 'Organizar en…', options: orgSpots.map(id => ({ id, bw: slotsFree(id) > 0 ? 1 : 0 })) }); const idx = Math.min(cEcos(), 9); await removeW('coro', cid, 1); G.cl[cid].k.push({ f: 'coro', t: 'eco' }); H.built(cid, 'coro', 'eco'); log(nm(seat) + ' organiza un eco en ' + nameC(cid) + '.', seat); score(seat, CO.track.ecoVp[idx], 'ecos'); ok = true; }
        if (ok) { ops--; await H.sync(); }
      }
      const n = 1 + countB('coro', 'charca') + (crafted(seat, 'savingsDraw') ? 1 : 0); draw(seat, n); log(nm(seat) + ' roba ' + n + ' carta(s).', seat); await discardTo(seat);
    }
  }
});
