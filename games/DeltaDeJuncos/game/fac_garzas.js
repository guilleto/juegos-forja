/* Casa de las Garzas: Mandato (reclutar → mover → batalla → construir), Tumulto, caudillas y nidos. */
const GZ = DATA.factions.garzas, LEADER = {}; DATA.leaders.forEach(l => { LEADER[l.id] = l; });
const VIZ = { arquitecta: ['reclutar', 'mover'], cantora: ['mover', 'batalla'], tirana: ['reclutar', 'construir'], capitana: ['reclutar', 'batalla'] };
const zNidos = () => countB('garzas', 'nido');
const zIdx = () => Math.min(zNidos(), 6);
const mandateSize = f => GZ.columns.reduce((s, c) => s + f.mandate[c].length, 0);
function setViziers(f) { GZ.columns.forEach(c => { f.mandate[c] = f.mandate[c].filter(e => !e.viz); }); (VIZ[f.leader] || []).forEach(c => f.mandate[c].push({ viz: true, suit: '*' })); }
async function chooseLeader(seat) {
  const f = FS(seat), avail = DATA.leaders.filter(l => !f.deposed.includes(l.id)).map(l => l.id);
  const i = avail.length === 1 ? 0 : await H.pickOpt(seat, { prompt: 'Elige una caudilla', options: avail.map(id => LEADER[id].name + ': ' + LEADER[id].text) });
  f.leader = avail[i]; setViziers(f); log(nm(seat) + ' sigue a ' + LEADER[f.leader].name + '.', seat); H.fx('leader', { seat, leader: f.leader });
}
async function turmoil(seat, why) {
  const f = FS(seat); const birds = GZ.columns.reduce((s, c) => s + f.mandate[c].filter(e => e.suit === '*').length, 0);
  log('¡Tumulto en la Casa de las Garzas! ' + why, seat); await H.tumult(seat, why); score(seat, -birds, 'Tumulto');
  GZ.columns.forEach(c => { f.mandate[c].forEach(e => { if (e.card) CARDS.discard(e.card); }); f.mandate[c] = []; });
  f.deposed.push(f.leader); if (f.deposed.length >= DATA.leaders.length) f.deposed = [f.leader];
  f.leader = null; await chooseLeader(seat);
}
const zSuitOk = (e, cid) => e.suit === '*' || CL[cid].suit === e.suit;
async function resolveEntry(seat, col, e) {
  const f = FS(seat);
  if (col === 'reclutar') {
    const cs = DATA.map.clearings.filter(c => hasB('garzas', c.id, 'nido') && zSuitOk(e, c.id)); if (!cs.length) return false; if (!G.sup.garzas) return true;
    const cid = cs.length === 1 ? cs[0].id : await H.pickClearing(seat, { kind: 'recruit', prompt: 'Reclutar en un nido…', options: cs.map(c => ({ id: c.id, bw: enemiesIn('garzas', c.id).length })) }); placeLog(seat, cid, 1, 'Mandato'); return true;
  }
  if (col === 'mover') { const fi = DATA.map.clearings.filter(c => warr('garzas', c.id) > 0 && zSuitOk(e, c.id) && neighbors(seat, c.id).some(n => canGo(seat, c.id, n))).map(c => c.id); if (!fi.length) return false; return await moveFlow(seat, { fromIn: fi, noStop: true, prompt: 'Mandato: mover desde…' }); }
  if (col === 'batalla') { const cs = DATA.map.clearings.filter(c => zSuitOk(e, c.id) && battleTargets(seat, c.id).length).map(c => c.id); if (!cs.length) return false; return await battleFlow(seat, { only: cs }); }
  if (col === 'construir') {
    if (zNidos() >= GZ.buildings.nido.n) return false;
    const cs = DATA.map.clearings.filter(c => zSuitOk(e, c.id) && rule(c.id) === 'garzas' && slotsFree(c.id) > 0 && !hasB('garzas', c.id, 'nido')); if (!cs.length) return false;
    const cid = cs.length === 1 ? cs[0].id : await H.pickClearing(seat, { kind: 'build', prompt: 'Construir un nido en…', options: cs.map(c => ({ id: c.id, bw: 1 })) });
    addBuilding('garzas', cid, 'nido'); log(nm(seat) + ' construye un nido en ' + nameC(cid) + '.', seat); if (f.leader === 'tirana') score(seat, 1, 'La Tirana'); if (crafted(seat, 'tax') && once(seat, 'tax')) score(seat, 1, 'peaje'); return true;
  }
  return false;
}
R.FR.define({
  id: 'garzas', name: GZ.name,
  setup() { return { leader: null, deposed: [], mandate: { reclutar: [], mover: [], batalla: [], construir: [] } }; },
  craftPieces(G0, seat) { const out = []; DATA.map.clearings.forEach(c => G0.cl[c.id].b.forEach((b, i) => { if (b.f === 'garzas' && b.t === 'nido') out.push({ id: 'nido:' + c.id + ':' + i, suit: c.suit }); })); return out; },
  phases: {
    async birdsong(G0, H0, seat) {
      const f = FS(seat); if (!f.leader) await chooseLeader(seat);
      if (!P(seat).hand.length) { draw(seat, 1); log(nm(seat) + ' roba 1 carta (orden de emergencia).', seat); }
      if (zNidos() === 0 && slotsFreeAny()) { const cs = DATA.map.clearings.filter(c => slotsFree(c.id) > 0).sort((a, b) => totalIn(a.id) - totalIn(b.id)); addBuilding('garzas', cs[0].id, 'nido'); place('garzas', cs[0].id, 1); log('Nido de emergencia en ' + nameC(cs[0].id) + '.', seat); }
      const n = 1 + (zNidos() >= 4 ? 1 : 0);
      for (let i = 0; i < n && P(seat).hand.length; i++) {
        const p = P(seat), cards = p.hand.filter(c => CD[c.id].kind !== 'dominio' || true);
        const ix = await H.pickCards(seat, { prompt: 'Añade una carta al Mandato', cards: p.hand.slice(), min: 1, max: 1 }), c = p.hand[ix[0]];
        const cols = GZ.columns.filter(x => LEADER[f.leader].bans !== x);
        const ci = await H.act(seat, { faction: 'garzas', prompt: 'Columna del Mandato para ' + cardName(c), options: cols.map(x => ({ k: x, label: x[0].toUpperCase() + x.slice(1), bw: x === 'mover' ? 1.6 : x === 'reclutar' ? 1.5 : x === 'construir' ? 1.2 : .9 })) });
        p.hand.splice(ix[0], 1); f.mandate[cols[ci]].push({ card: c, suit: CD[c.id].suit }); log(nm(seat) + ' añade una carta a la columna «' + cols[ci] + '».', seat); await H.sync();
      }
    },
    async daylight(G0, H0, seat) {
      const f = FS(seat); await craftPhase(seat); if (G.winner != null) return;
      for (const col of GZ.columns) {
        for (const e of f.mandate[col].slice()) {
          if (G.winner != null) return;
          const ok = await resolveEntry(seat, col, e); await H.sync();
          if (!ok) { await turmoil(seat, 'No se pudo cumplir «' + col + '» (' + (e.viz ? 'consejera' : SUITN(e.suit)) + ').'); return; }
        }
      }
    },
    async evening(G0, H0, seat) { const f = FS(seat), i = zIdx(); score(seat, GZ.track.vp[i], 'nidos'); const n = 1 + GZ.track.draw[i] + (crafted(seat, 'savingsDraw') ? 1 : 0); draw(seat, n); log(nm(seat) + ' roba ' + n + ' carta(s).', seat); await discardTo(seat); }
  }
});
const totalIn = cid => Object.values(G.cl[cid].w).reduce((a, b) => a + b, 0);
const slotsFreeAny = () => DATA.map.clearings.some(c => slotsFree(c.id) > 0);
