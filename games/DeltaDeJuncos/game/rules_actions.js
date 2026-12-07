/* Delta de Juncos — flujos de acción compartidos (mover, batallar, construir en claro). */
async function moveFlow(seat, o) {
  o = o || {}; const f = facOf(seat);
  const froms = DATA.map.clearings.filter(c => warr(f, c.id) > 0 && neighbors(seat, c.id).some(n => canGo(seat, c.id, n)) && (!o.fromIn || o.fromIn.includes(c.id)));
  if (!froms.length) return false;
  const from = await H.pickClearing(seat, { kind: 'from', prompt: o.prompt || 'Mover desde…', options: froms.map(c => ({ id: c.id, bw: warr(f, c.id) * .4 + (enemiesIn(f, c.id).length ? -.5 : 0) })).concat(o.noStop ? [] : [{ id: '__stop', bw: -.3 }]) });
  if (from === '__stop') return false;
  const tos = neighbors(seat, from).filter(n => canGo(seat, from, n));
  const to = await H.pickClearing(seat, { kind: 'to', prompt: 'Destino', options: tos.map(n => ({ id: n, bw: (enemiesIn(f, n).length ? 1 : 0) + (slotsFree(n) > 0 ? .7 : 0) + (rule(n) === f ? -.3 : .4) })) });
  const max = warr(f, from), n = max > 1 ? await H.pickNum(seat, { prompt: 'Cuántos guerreros mover', min: 1, max, bot: 'max' }) : 1;
  await moveW(seat, from, to, n); return true;
}
async function battleFlow(seat, o) {
  o = o || {}; const f = facOf(seat);
  const cls = DATA.map.clearings.filter(c => battleTargets(seat, c.id).length && (!o.only || o.only.includes(c.id)));
  if (!cls.length) return false;
  const cid = cls.length === 1 ? cls[0].id : await H.pickClearing(seat, { kind: 'battle', prompt: 'Batalla en…', options: cls.map(c => ({ id: c.id, bw: warrOf(f, c.id) * .5 - Math.min(...battleTargets(seat, c.id).map(x => warrOf(x, c.id))) * .3 })) });
  const ts = battleTargets(seat, cid), tf = ts.length === 1 ? ts[0] : ts[await H.pickOpt(seat, { prompt: 'Atacar a…', options: ts.map(x => FAC(x).name) })];
  await battle(seat, cid, tf); return true;
}
/** Reclutar/colocar guerreros con tope de reserva; devuelve cuántos. */
const placeLog = (seat, cid, n, why) => { const k = place(facOf(seat), cid, n); if (k) { log(nm(seat) + ' coloca ' + k + ' guerrero(s) en ' + nameC(cid) + (why ? ' (' + why + ')' : '') + '.', seat); H.moved(null, cid, facOf(seat), k); } return k; };
/** Descuento por cartas de bonus: devuelve cuántas cartas comodín de la mano pueden dar acción extra. */
const wildHand = seat => handCards(seat, c => CD[c.id].suit === '*' && CD[c.id].kind !== 'dominio');
