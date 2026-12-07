/* Gremio del Remanso: presas (junco), telares (fabricar), madrigueras (reclutar). 3 acciones por día. */
const GR = DATA.factions.gremio;
const juncoSupply = () => GR.tokens.junco - countTok('gremio', 'junco');
function connected(cid) { // claros dominados por el Gremio conectados a cid
  if (rule(cid) !== 'gremio') return [];
  const seen = new Set([cid]), q = [cid]; while (q.length) { const c = q.shift(); ADJ[c].forEach(n => { if (!seen.has(n) && rule(n) === 'gremio' && !riverEdge(c, n)) { seen.add(n); q.push(n); } }); } return [...seen];
}
const woodAvail = cid => connected(cid).reduce((s, c) => s + G.cl[c].k.filter(k => k.f === 'gremio' && k.t === 'junco').length, 0);
function payWood(cid, n) { const cs = connected(cid); for (const c of cs) { while (n > 0) { const i = G.cl[c].k.findIndex(k => k.f === 'gremio' && k.t === 'junco'); if (i < 0) break; G.cl[c].k.splice(i, 1); n--; } if (n <= 0) break; } }
const gBuilt = (seat, t) => FS(seat).built[t] || 0;
const gCost = (seat, t) => GR.track.cost[Math.min(gBuilt(seat, t), 5)];
function gBuildSpots(seat, t) { if (gBuilt(seat, t) >= GR.buildings[t].n) return []; const cost = gCost(seat, t); return DATA.map.clearings.filter(c => rule(c.id) === 'gremio' && slotsFree(c.id) > 0 && woodAvail(c.id) >= cost).map(c => c.id); }
async function gBuild(seat, t) {
  const spots = gBuildSpots(seat, t); if (!spots.length) return false;
  const cid = await H.pickClearing(seat, { kind: 'build', prompt: 'Construir ' + GR.buildings[t].name + ' en…', options: spots.map(id => ({ id, bw: (t === 'madriguera' ? 1 : t === 'presa' ? .8 : .6) + (CL[id].corner ? .1 : 0) })) });
  const cost = gCost(seat, t), vp = GR.track.vp[t][Math.min(gBuilt(seat, t), 5)];
  payWood(cid, cost); addBuilding('gremio', cid, t); FS(seat).built[t] = gBuilt(seat, t) + 1;
  log(nm(seat) + ' construye ' + GR.buildings[t].name + ' en ' + nameC(cid) + ' (' + cost + ' de junco).', seat); score(seat, vp, 'construcción'); if (crafted(seat, 'tax') && once(seat, 'tax')) score(seat, 1, 'peaje'); return true;
}
R.hooks.onBuildingRemoved = b => { if (b.f === 'gremio') { const s = seatOf('gremio'); if (s >= 0) FS(s).built[b.t] = Math.max(0, gBuilt(s, b.t) - 1); } };
R.hooks.afterLoss = async (f, cid, n) => {
  if (f !== 'gremio') return; const s = seatOf('gremio'); if (s < 0 || G.winner != null) return;
  const casa = DATA.map.clearings.find(c => hasTok('gremio', c.id, 'casa')); if (!casa) return;
  const cards = handCards(s, c => suitMatches(c, CL[cid].suit)); if (!cards.length) return;
  const ix = await H.pickCards(s, { prompt: 'Balsa de curas: descarta una carta de ' + SUITN(CL[cid].suit) + ' para devolver ' + n + ' guerrero(s) a la Casa Grande (opcional)', cards: cards.map(x => x.c), min: 0, max: 1 });
  if (ix.length) { CARDS.discard(P(s).hand.splice(cards[ix[0]].k, 1)[0]); const k = place('gremio', casa.id, n); log('Balsa de curas: ' + k + ' guerrero(s) vuelven a la Casa Grande.', s); }
};
R.FR.define({
  id: 'gremio', name: GR.name,
  setup(G0, seat) { return { built: { presa: 0, telar: 0, madriguera: 0 }, recruited: false }; },
  craftPieces(G0, seat) { const out = []; G0.cl && DATA.map.clearings.forEach(c => G0.cl[c.id].b.forEach((b, i) => { if (b.f === 'gremio' && b.t === 'telar') out.push({ id: 'telar:' + c.id + ':' + i, suit: c.suit }); })); return out; },
  phases: {
    async birdsong(G0, H0, seat) { DATA.map.clearings.forEach(c => G.cl[c.id].b.forEach(b => { if (b.f === 'gremio' && b.t === 'presa' && juncoSupply() > 0) { G.cl[c.id].k.push({ f: 'gremio', t: 'junco' }); } })); log(nm(seat) + ' recoge junco en sus presas.', seat); },
    async daylight(G0, H0, seat) {
      await craftPhase(seat); let acts = GR.actions, bonus = 0, recruited = false;
      for (let guard = 0; guard < 12 && G.winner == null && acts > 0; guard++) {
        const wood = Object.values(G.cl).reduce((s, c) => s + c.k.filter(k => k.f === 'gremio' && k.t === 'junco').length, 0);
        const L = [
          { k: 'march', label: 'Marchar (2 movimientos)', bw: 1.4, disabled: !DATA.map.clearings.some(c => warr('gremio', c.id) > 0 && neighbors(seat, c.id).some(n => canGo(seat, c.id, n))) },
          { k: 'battle', label: 'Batalla', bw: 1.5 + (G.players.some(p => p.vp > P(seat).vp + 3) ? .5 : 0), disabled: !DATA.map.clearings.some(c => battleTargets(seat, c.id).length) },
          { k: 'recruit', label: 'Reclutar (1 guerrero por madriguera)', bw: 2.6, disabled: recruited || !countB('gremio', 'madriguera') || !G.sup.gremio },
          { k: 'build', label: 'Construir (usa junco)', bw: 3, disabled: !BUILD_TYPES('gremio').some(t => gBuildSpots(seat, t).length) },
          { k: 'overwork', label: 'Sobretrabajar (carta del palo → +1 junco)', bw: .9, disabled: juncoSupply() <= 0 || !DATA.map.clearings.some(c => hasB('gremio', c.id, 'presa') && handCards(seat, x => suitMatches(x, c.suit)).length) },
          { k: 'wild', label: 'Descartar un comodín: +1 acción', bw: .4, disabled: bonus >= 3 || !wildHand(seat).length },
          { k: 'end', label: 'Terminar el día', bw: .1 },
        ];
        const k = L[await H.act(seat, { faction: 'gremio', prompt: 'Acciones restantes: ' + acts + ' · Junco en el mapa: ' + wood, options: L })].k;
        if (k === 'end') break;
        if (k === 'wild') { CARDS.discard(P(seat).hand.splice(wildHand(seat)[0].k, 1)[0]); bonus++; acts++; log(nm(seat) + ' gasta un comodín: acción extra.', seat); continue; }
        let ok = false;
        if (k === 'march') { ok = await moveFlow(seat); if (ok) { if (G.winner == null) await moveFlow(seat); } }
        else if (k === 'battle') ok = await battleFlow(seat);
        else if (k === 'recruit') { DATA.map.clearings.forEach(c => G.cl[c.id].b.forEach(b => { if (b.f === 'gremio' && b.t === 'madriguera') placeLog(seat, c.id, 1, 'madriguera'); })); recruited = true; ok = true; }
        else if (k === 'build') { const ts = BUILD_TYPES('gremio').filter(t => gBuildSpots(seat, t).length), L2 = ts.map(t => ({ k: t, label: GR.buildings[t].name + ' (' + gCost(seat, t) + ' junco, +' + GR.track.vp[t][Math.min(gBuilt(seat, t), 5)] + ' pto)', bw: t === 'madriguera' ? 1 : t === 'presa' ? .8 : .6 })); ok = await gBuild(seat, ts[L2.length === 1 ? 0 : await H.act(seat, { faction: 'gremio', prompt: 'Qué construir', options: L2 })]); }
        else if (k === 'overwork') { const cs = DATA.map.clearings.filter(c => hasB('gremio', c.id, 'presa') && handCards(seat, x => suitMatches(x, c.suit)).length); const cid = await H.pickClearing(seat, { kind: 'overwork', prompt: 'Sobretrabajar en…', options: cs.map(c => ({ id: c.id })) }); const cards = handCards(seat, x => suitMatches(x, CL[cid].suit)); const ix = await H.pickCards(seat, { prompt: 'Carta a descartar', cards: cards.map(x => x.c), min: 1, max: 1 }); CARDS.discard(P(seat).hand.splice(cards[ix[0]].k, 1)[0]); G.cl[cid].k.push({ f: 'gremio', t: 'junco' }); log(nm(seat) + ' sobretrabaja en ' + nameC(cid) + '.', seat); ok = true; }
        if (ok) { acts--; await H.sync(); }
      }
    },
    async evening(G0, H0, seat) { const f = FS(seat); const n = 1 + GR.track.drawBonus[Math.min(gBuilt(seat, 'madriguera'), 5)] + (crafted(seat, 'savingsDraw') ? 1 : 0); draw(seat, n); log(nm(seat) + ' roba ' + n + ' carta(s).', seat); await discardTo(seat); }
  }
});
